// node --test test/ai-v2.test.mjs
// ai.js v2 against a mock ctx: difficulty tokens, flyers/swoops, blockers + guard break, healer/buffer roles,
// boss phase scripts with v2 skill types, element statuses, obstacles + line of sight, taunt, enemy-hero assists,
// telegraph dodging, heavy vs blocking target. ai.js is copied to a temp dir next to a stub skills.js (as in ai.test.mjs).
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'ai2-test-'));
fs.copyFileSync(path.join(here, '../src/combat/ai.js'), path.join(dir, 'ai.js'));
fs.writeFileSync(path.join(dir, 'skills.js'), 'export function basicHit(){ throw new Error("stub"); }\nexport function castSkill(){ throw new Error("stub"); }\n');
let seed = Number(process.env.AI_SEED) || 777;
Math.random = () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const { createAI } = await import(pathToFileURL(path.join(dir, 'ai.js')).href);

const v3 = (x = 0, y = 0, z = 0) => ({ x, y, z });
let uidN = 0;
function mkUnit(o) {
  return {
    uid: 'u' + (uidN++), side: 'enemy', kind: 'minion', pos: v3(), vel: v3(), facing: 0, hp: 1000, maxHp: 1000,
    atk: 100, def: 30, crit: 5, spd: 4, buffs: [], cds: [0, 0, 0, 0], state: 'idle', busyUntil: 0, invulnUntil: 0,
    radius: 0.5, alive: true, level: 1, rig: { root: { visible: true, rotation: { y: 0 } }, setTint() {}, height: 2 },
    anim: { plays: [], play(n) { this.plays.push(n); }, setMove(v) { if (!Number.isFinite(v)) throw new Error('setMove NaN'); } },
    ...o,
  };
}
function mkCtx(extra = {}) {
  const counts = { basic: 0, cast: 0, tele: 0, heals: 0, buffs: 0, spawns: [], bigText: 0 };
  const pendingTele = [];
  const ctx = {
    time: 0, dt: 0, units: [], player: null, counts, pendingTele, config: {},
    fx: { text() {}, aura() { return () => {}; }, beam() {}, pillar() {} },
    audio: { play() {} },
    hud: { bigText() { counts.bigText++; } },
    shake() {},
    addBuff(u, b) { counts.buffs++; u.buffs.push({ ...b }); },
    heal(u, a) { counts.heals++; u.hp = Math.min(u.maxHp, u.hp + a); },
    enemiesOf(u) { return this.units.filter((x) => x.side !== u.side && x.alive); },
    telegraph(t) {
      counts.tele++;
      assert.ok(Number.isFinite(t.pos.x) && Number.isFinite(t.dir.x) && Number.isFinite(t.time), 'telegraph finite');
      const rec = { at: ctx.time + t.time, t, res: null };
      const p = new Promise((res) => { rec.res = res; });
      pendingTele.push(rec);
      ctx.onTele?.(rec);
      return p;
    },
    spawnUnit(d, side, pos) { counts.spawns.push({ id: d.id, side, pos }); return null; },
    kill(u) { u.alive = false; u.hp = 0; u.state = 'dead'; },
    ...extra,
  };
  return ctx;
}
const deps = (ctx, hooks = {}) => ({
  basicHit(c, u, hit) { assert.equal(c, ctx); ctx.counts.basic++; hooks.basic?.(u, hit); },
  castSkill(c, u, sk) { ctx.counts.cast++; hooks.cast?.(u, sk); return true; },
});
async function run(ctx, ais, seconds, onFrame) {
  const dt = 1 / 60;
  for (let f = 0; f < seconds * 60; f++) {
    ctx.time += dt; ctx.dt = dt;
    for (let i = ctx.pendingTele.length - 1; i >= 0; i--) if (ctx.pendingTele[i].at <= ctx.time) { ctx.onTeleFire?.(ctx.pendingTele[i]); ctx.pendingTele[i].res(); ctx.pendingTele.splice(i, 1); }
    await Promise.resolve(); await Promise.resolve();
    for (const a of ais) a.update(dt);
    for (const u of ctx.units) {
      u.pos.x += u.vel.x * dt; u.pos.z += u.vel.z * dt;
      if (Number.isFinite(u.vel.y) && u.vel.y) u.pos.y = Math.max(0, u.pos.y + u.vel.y * dt);
      if (u.state === 'stun' && u.stunUntil && ctx.time > u.stunUntil) u.state = 'idle';
    }
    for (const u of ctx.units) for (const k of ['x', 'y', 'z']) {
      assert.ok(Number.isFinite(u.pos[k]), `pos.${k} NaN ${u.uid}`);
      assert.ok(Number.isFinite(u.vel[k] ?? 0), `vel.${k} NaN ${u.uid}`);
    }
    onFrame?.(f);
  }
}
const melee = { dmg: 1, range: 1.8, arc: 90, anim: 'punch' };

test('difficulty scales the attack-token cap 3 → 5', async () => {
  for (const [diff, cap] of [[1, 3], [5, 5]]) {
    const ctx = mkCtx(); ctx.config.difficulty = diff;
    const hero = mkUnit({ side: 'hero', kind: 'hero', hp: 9e9, maxHp: 9e9 });
    ctx.player = hero; ctx.units.push(hero);
    const ms = [];
    for (let i = 0; i < 12; i++) { const u = mkUnit({ def: { ai: 'melee', attack: melee }, pos: v3(Math.sin(i) * 9, 0, Math.cos(i) * 9) }); ctx.units.push(u); ms.push(u); }
    const ais = ms.map((u) => (u.ai = createAI(u, ctx, deps(ctx))));
    let max = 0;
    await run(ctx, ais, 15, () => { const n = ms.filter((m) => m.ai.hasToken).length; max = Math.max(max, n); assert.ok(n <= cap, `diff ${diff}: ${n} tokens > ${cap}`); });
    assert.equal(max, cap, `diff ${diff} reaches its cap`);
    assert.equal(ais[0].difficulty, diff);
  }
});

test('flyer hovers at 2-4 m and swoops down to hit', async () => {
  const ctx = mkCtx();
  const hero = mkUnit({ side: 'hero', kind: 'hero', hp: 9e9, maxHp: 9e9 });
  ctx.player = hero; ctx.units.push(hero);
  const bat = mkUnit({ def: { ai: 'melee', fly: true, attack: melee }, pos: v3(0, 0, 12), spd: 5 });
  ctx.units.push(bat);
  let lowHits = 0, highHits = 0;
  const ai = createAI(bat, ctx, deps(ctx, { basic(u) { if (u === bat) (u.pos.y < 1.6 ? lowHits++ : highHits++); } }));
  const hover = [];
  await run(ctx, [ai], 25, (f) => {
    hero.vel.x = Math.cos(ctx.time * 0.3) * 1.5; hero.vel.z = Math.sin(ctx.time * 0.3) * 1.5;
    if (ctx.time > 3 && ai.mode === 'free') hover.push(bat.pos.y);
    assert.ok(bat.pos.y < 4.6, 'never too high');
  });
  hover.sort((a, b) => a - b);
  const med = hover[hover.length >> 1];
  console.log('flyer median hover', med.toFixed(2), 'swoop hits', lowHits, 'high hits', highHits, 'tele', ctx.counts.tele);
  assert.ok(ai.flying);
  assert.ok(med >= 1.9 && med <= 4.1, 'hovers at 2-4 m');
  assert.ok(lowHits >= 2, 'hits by swooping down');
  assert.equal(highHits, 0, 'never melee-hits from the air');
  assert.ok(ctx.counts.tele >= 2, 'swoops are telegraphed');
});

test('elite blocks frontal attacks, heavy breaks the guard, no block from behind', async () => {
  const ctx = mkCtx();
  const hero = mkUnit({ side: 'hero', kind: 'hero', hp: 9e9, maxHp: 9e9, pos: v3(0, 0, 0), facing: 0 });
  ctx.player = hero; ctx.units.push(hero);
  const el = mkUnit({ kind: 'elite', def: { ai: 'melee', attack: melee }, pos: v3(0, 0, 2.2), facing: Math.PI });
  ctx.units.push(el);
  const ai = createAI(el, ctx, deps(ctx));
  let blocked = 0;
  hero.state = 'attack';
  await run(ctx, [ai], 6, () => { el.pos.z = Math.max(el.pos.z, 1.6); if (el.blocking) blocked++; });
  assert.ok(blocked > 10, 'raised guard against a frontal attack');
  // keep attacking until guarding again, then heavy-hit it
  for (let k = 0; k < 600 && !el.blocking; k++) await run(ctx, [ai], 1 / 60);
  assert.ok(el.blocking && ai.mode === 'guard');
  ai.onHit(hero, { heavy: true });
  assert.equal(el.blocking, false, 'heavy broke the guard');
  assert.equal(ai.mode, 'broken');
  await run(ctx, [ai], 0.5, () => assert.equal(el.blocking, false, 'no guard while staggered'));
  // attack from behind: hero faces away from the elite
  await run(ctx, [ai], 2);
  hero.facing = Math.PI; el.pos.z = 2.2; el.pos.x = 0;
  let behind = 0;
  await run(ctx, [ai], 4, () => { hero.facing = Math.atan2(-(el.pos.x - hero.pos.x), -(el.pos.z - hero.pos.z)); if (el.blocking) behind++; });
  assert.equal(behind, 0, 'never blocks a hit it cannot see coming');
});

test('healer heals the wounded and stays back; buffer buffs allies', async () => {
  const ctx = mkCtx();
  const hero = mkUnit({ side: 'hero', kind: 'hero', hp: 9e9, maxHp: 9e9 });
  ctx.player = hero; ctx.units.push(hero);
  const tank = mkUnit({ def: { ai: 'melee', attack: melee }, pos: v3(0, 0, 3), hp: 300, maxHp: 1000 });
  const healer = mkUnit({ def: { ai: 'ranged', role: 'healer', attack: { dmg: 0.6, range: 10, proj: { speed: 14 } } }, pos: v3(2, 0, 11) });
  const buffer = mkUnit({ def: { ai: 'melee', role: 'buffer', attack: melee }, pos: v3(-2, 0, 11) });
  ctx.units.push(tank, healer, buffer);
  const ais = [tank, healer, buffer].map((u) => (u.ai = createAI(u, ctx, deps(ctx))));
  let minD = Infinity;
  await run(ctx, ais, 15, () => {
    tank.hp = Math.max(1, tank.hp - 0.5); // takes steady damage
    if (ctx.time > 3) minD = Math.min(minD, Math.hypot(healer.pos.x - hero.pos.x, healer.pos.z - hero.pos.z));
  });
  console.log('heals', ctx.counts.heals, 'buffs', ctx.counts.buffs, 'tank hp', Math.round(tank.hp), 'healer min dist', minD.toFixed(1));
  assert.equal(healer.ai.brain, 'support'); assert.equal(healer.ai.role, 'healer');
  assert.ok(ctx.counts.heals >= 2, 'healed');
  assert.ok(minD >= 5, 'healer keeps its distance');
  assert.ok(tank.buffs.some((b) => b.id === 'ai_destek' && b.stat === 'atk'), 'buffer buffed the front-liner');
});

test('boss phase scripts (add/speed/summon) and v2 skill types with auto telegraphs', async () => {
  const phases = [];
  const ctx = mkCtx({ onBossPhase(u, p, pd) { phases.push(p); return false; } });
  const hero = mkUnit({ side: 'hero', kind: 'hero', hp: 9e9, maxHp: 9e9, spd: 6 });
  ctx.player = hero; ctx.units.push(hero);
  const def = {
    id: 'b2_test', name: 'Deneme', kind: 'boss', ai: 'boss', attack: { dmg: 1.2, range: 3, arc: 120 },
    phases: [{ at: 0.6, add: [2], speed: 1.25, summon: { id: 'm_robot', count: 2 }, text: 'Takviye!' }, { at: 0.3, add: [3], text: 'Son!' }],
    skills: [
      { id: 'a', type: 'aoe', cd: 5, params: { radius: 5 }, telegraph: { shape: 'circle', radius: 5, time: 0.9 } },
      { id: 'b', type: 'shockwave', cd: 5, params: { length: 12, width: 2 } },
      { id: 'c', type: 'rain', cd: 6, params: { radius: 5, count: 8 } },
      { id: 'd', type: 'beam_sweep', cd: 7, params: { length: 10, arc: 90 } },
      { id: 'e', type: 'reflect', cd: 6, params: { duration: 2 } },
    ],
  };
  const boss = mkUnit({ kind: 'boss', def, hp: 9000, maxHp: 9000, spd: 3.5, radius: 1.2, pos: v3(0, 0, 8) });
  ctx.units.push(boss);
  const castLog = [];
  let teleSince = 0, noTele = 0;
  ctx.onTele = () => { teleSince++; };
  const ai = createAI(boss, ctx, deps(ctx, { cast(u, sk) { castLog.push({ id: sk.id, phase: ai.phase }); if (sk.type !== 'reflect') { if (!teleSince) noTele++; } teleSince = 0; } }));
  boss.ai = ai;
  await run(ctx, [ai], 50, () => {
    boss.hp = Math.max(1, boss.maxHp * (1 - ctx.time / 36));
    hero.state = ctx.time % 3 < 1 ? 'attack' : 'idle';
  });
  console.log('boss casts', castLog.map((c) => c.id + c.phase).join(' '), 'phases', phases, 'spawns', ctx.counts.spawns.length);
  assert.deepEqual(phases, [2, 3]);
  assert.equal(boss.phase, 3);
  assert.equal(ctx.counts.spawns.length, 2, 'phase 2 summoned 2 adds');
  assert.ok(ctx.counts.spawns.every((s) => s.id === 'm_robot' && s.side === 'enemy'));
  assert.ok(castLog.every((c) => c.id !== 'c' || c.phase >= 2), 'rain locked until phase 2');
  assert.ok(castLog.every((c) => c.id !== 'd' || c.phase >= 3), 'beam sweep locked until phase 3');
  assert.ok(new Set(castLog.filter((c) => 'bcd'.includes(c.id)).map((c) => c.id)).size >= 2, 'v2 skill types (shockwave / rain / beam sweep) used');
  assert.ok(castLog.some((c) => c.id === 'c' || c.id === 'd'), 'phase-unlocked v2 skills used');
  assert.equal(noTele, 0, 'every damaging boss skill was telegraphed (auto telegraphs for v2 types)');
});

test('statuses: frozen units do nothing, silenced boss uses only basics', async () => {
  const ctx = mkCtx({ statusMods: (u) => (u.__frozen ? { stunned: true, spd: 0 } : u.__sil ? { silenced: true, spd: 1 } : { spd: 1 }) });
  const hero = mkUnit({ side: 'hero', kind: 'hero', hp: 9e9, maxHp: 9e9 });
  ctx.player = hero; ctx.units.push(hero);
  const m = mkUnit({ def: { ai: 'melee', attack: melee }, pos: v3(0, 0, 1.6) });
  const boss = mkUnit({ kind: 'boss', def: { ai: 'boss', attack: { dmg: 1, range: 3 }, skills: [{ id: 's', type: 'aoe', cd: 2, params: { radius: 5 }, telegraph: { shape: 'circle', radius: 5, time: 0.5 } }] }, pos: v3(0, 0, -2.5), hp: 9000, maxHp: 9000, radius: 1 });
  ctx.units.push(m, boss);
  let mHits = 0, bossCasts = 0, bossBasics = 0;
  const d = deps(ctx, { basic(u) { if (u === m) mHits++; if (u === boss) bossBasics++; }, cast(u) { if (u === boss) bossCasts++; } });
  const ais = [createAI(m, ctx, d), createAI(boss, ctx, d)];
  m.__frozen = true; boss.__sil = true;
  await run(ctx, ais, 6, () => { assert.equal(m.vel.x, 0); assert.equal(m.vel.z, 0); });
  assert.equal(mHits, 0, 'frozen minion never attacked');
  assert.equal(bossCasts, 0, 'silenced boss cast nothing');
  assert.ok(bossBasics >= 2, 'silenced boss still attacks');
  m.__frozen = false; boss.__sil = false;
  await run(ctx, ais, 16);
  assert.ok(mHits >= 1 && bossCasts >= 1, 'recovers after the status ends');
});

test('obstacles: melee steers around a wall, ranged never shoots through it', async () => {
  const wall = { min: { x: -4, z: 4 }, max: { x: 4, z: 5 } };
  const ctx = mkCtx({ obstacles: [wall, { x: 7, z: -6, r: 1.5 }] });
  const hero = mkUnit({ side: 'hero', kind: 'hero', hp: 9e9, maxHp: 9e9 });
  ctx.player = hero; ctx.units.push(hero);
  const m = mkUnit({ def: { ai: 'melee', attack: melee }, pos: v3(0.3, 0, 12) });
  const r = mkUnit({ def: { ai: 'ranged', attack: { dmg: 0.8, range: 12, proj: { speed: 14 } } }, pos: v3(-0.5, 0, 9.5) });
  ctx.units.push(m, r);
  const blockedSeg = (a, b) => { // same slab test, simple sampling
    for (let k = 0; k <= 40; k++) { const x = a.x + (b.x - a.x) * k / 40, z = a.z + (b.z - a.z) * k / 40; if (x > wall.min.x + 0.15 && x < wall.max.x - 0.15 && z > wall.min.z + 0.15 && z < wall.max.z - 0.15) return true; }
    return false;
  };
  let throughWall = 0, shots = 0, minM = Infinity;
  const d = deps(ctx, { basic(u) { if (u === r) { shots++; if (blockedSeg(r.pos, hero.pos)) throughWall++; } } });
  const ais = [createAI(m, ctx, d), createAI(r, ctx, d)];
  await run(ctx, ais, 20, () => {
    for (const u of [m, r]) {
      const inside = u.pos.x > wall.min.x + 0.05 && u.pos.x < wall.max.x - 0.05 && u.pos.z > wall.min.z + 0.05 && u.pos.z < wall.max.z - 0.05;
      assert.ok(!inside, `${u.uid} walked into the wall at ${u.pos.x.toFixed(2)},${u.pos.z.toFixed(2)}`);
    }
    minM = Math.min(minM, Math.hypot(m.pos.x, m.pos.z));
  });
  console.log('melee closest', minM.toFixed(2), 'ranged shots', shots, 'through wall', throughWall);
  assert.ok(minM < 2.6, 'melee found a way around the wall');
  assert.ok(shots >= 2, 'ranged found a clear line and shot');
  assert.equal(throughWall, 0, 'never shot through the wall');
});

test('taunt: timed taunter and tauntedBy force the target', async () => {
  const ctx = mkCtx();
  const hero = mkUnit({ side: 'hero', kind: 'hero', pos: v3(0, 0, 0) });
  const tank = mkUnit({ side: 'hero', kind: 'summon', def: { kind: 'wolf' }, pos: v3(-6, 0, 6) });
  ctx.player = hero; ctx.units.push(hero, tank);
  const m = mkUnit({ def: { ai: 'melee', attack: melee }, pos: v3(8, 0, 8) });
  const boss = mkUnit({ kind: 'boss', def: { ai: 'boss', attack: melee, skills: [] }, pos: v3(-6, 0, -6), hp: 9000, maxHp: 9000 });
  ctx.units.push(m, boss);
  const d = deps(ctx);
  const ais = [createAI(m, ctx, d), createAI(boss, ctx, d)];
  await run(ctx, ais, 1);
  assert.equal(ais[0].target, hero, 'minion focuses the player');
  tank.taunt = ctx.time + 3; tank.tauntRadius = 15;
  boss.tauntedBy = tank; boss.tauntedUntil = ctx.time + 3;
  await run(ctx, ais, 1);
  assert.equal(ais[0].target, tank, 'timed taunt pulls the minion');
  assert.equal(ais[1].target, tank, 'tauntedBy forces the boss');
  await run(ctx, ais, 3);
  assert.equal(ais[1].target, hero, 'boss returns to the player after the taunt');
});

test('enemy hero team uses assists; ally NPC hero dodges boss telegraphs; heavy vs blocking target', async () => {
  const calls = [];
  const ctx = mkCtx({ team: { enemyAssist(slot, u, t) { calls.push(slot); assert.ok(u && t); return true; } } });
  const hero = mkUnit({ side: 'hero', kind: 'hero', hp: 9e9, maxHp: 9e9, blocking: true });
  ctx.player = hero; ctx.units.push(hero);
  const heroDef = {
    id: 'h', basic: { combo: [{ dmg: 1, range: 2 }, { dmg: 1.1, range: 2 }, { dmg: 1.6, range: 2.2 }] }, heavy: { dmg: 2.2, range: 2.4, anim: 'smash' },
    skills: [{ id: 'a', type: 'dash', cd: 6, params: { dist: 7 } }, { id: 'b', type: 'aoe', cd: 8, params: { radius: 4 } }, { id: 'c', type: 'cone', cd: 7, params: { range: 6 } }, { id: 'u', type: 'storm', cd: 20, ult: true, params: {} }],
  };
  const foe = mkUnit({ kind: 'hero', heroDef, def: heroDef, skillDefs: heroDef.skills, pos: v3(0, 0, 10), spd: 6 });
  ctx.units.push(foe);
  let heavies = 0;
  const ai = createAI(foe, ctx, deps(ctx, { basic(u, hit) { if (hit.heavy) heavies++; } }));
  await run(ctx, [ai], 60);
  console.log('assist calls', calls, 'heavies', heavies);
  assert.ok(calls.length >= 2, 'used assists');
  assert.ok(calls.includes(0) && calls.includes(1), 'alternates assist slots');
  assert.ok(heavies >= 1, 'heavy attack against a blocking target');

  // ally NPC hero vs a boss slamming the ground around itself
  const ctx2 = mkCtx();
  const player = mkUnit({ side: 'hero', kind: 'hero', pos: v3(30, 0, 30), hidden: true });
  const npc = mkUnit({ side: 'hero', kind: 'hero', heroDef, def: heroDef, skillDefs: heroDef.skills, pos: v3(0, 0, 4), spd: 6, hp: 9e9, maxHp: 9e9 });
  const boss = mkUnit({ kind: 'boss', def: { ai: 'boss', attack: { dmg: 1, range: 2.5 }, skills: [{ id: 'slam', type: 'aoe', cd: 3, weight: 50, params: { radius: 5 }, telegraph: { shape: 'circle', radius: 5, time: 1.2 } }] }, pos: v3(0, 0, 0), hp: 9e9, maxHp: 9e9, radius: 1.2, spd: 2 });
  ctx2.player = player; ctx2.units.push(player, npc, boss);
  let fired = 0, caught = 0;
  ctx2.onTeleFire = (rec) => { fired++; if (Math.hypot(npc.pos.x - rec.t.pos.x, npc.pos.z - rec.t.pos.z) < 5 + npc.radius) caught++; };
  const ais2 = [createAI(npc, ctx2, deps(ctx2)), createAI(boss, ctx2, deps(ctx2))];
  await run(ctx2, ais2, 30);
  console.log('slams', fired, 'npc caught', caught);
  assert.ok(fired >= 4, 'boss slammed');
  assert.ok(caught <= Math.floor(fired * 0.25), 'npc hero dodged out of most telegraphs');
});

test('battle.js v2 integration: mover-driven flyer, segment walls with side, _heavyAreaAt guard break, _st statuses', async () => {
  // a tiny stand-in for movement.js: fly state hovers at 3 m, otherwise gravity
  const mkMover = (u) => {
    let state = 'ground', vy = 0;
    return {
      get state() { return state; },
      setFly(on) { if (on) { state = 'fly'; } else if (state === 'fly') state = 'air'; return true; },
      update(dt) {
        if (state === 'fly') { u.pos.y += (3 - u.pos.y) * Math.min(1, dt * 4); vy = 0; return; }
        vy -= 26 * dt; u.pos.y += vy * dt; if (u.pos.y <= 0) { u.pos.y = 0; vy = 0; state = 'ground'; }
      },
    };
  };
  const ctx = mkCtx({ obstacles: [{ a: { x: -4, z: 5 }, b: { x: 4, z: 5 }, width: 0.8 }, { a: { x: -9, z: -6 }, b: { x: 9, z: -6 }, width: 0.8, side: 'enemy' }] });
  ctx.mover = (u) => (u.mover ||= mkMover(u));
  const hero = mkUnit({ side: 'hero', kind: 'hero', hp: 9e9, maxHp: 9e9 });
  ctx.player = hero; ctx.units.push(hero);
  const bat = mkUnit({ def: { ai: 'melee', fly: true, attack: melee }, pos: v3(6, 0, -12), spd: 5 });
  const walker = mkUnit({ def: { ai: 'melee', attack: melee }, pos: v3(0.2, 0, 11) });
  const guard = mkUnit({ kind: 'elite', def: { ai: 'melee', attack: melee }, pos: v3(-1.5, 0, -2), _st: { stunned: false, silenced: false } });
  ctx.units.push(bat, walker, guard);
  let lowHits = 0, maxY = 0, crossed = 0, guardHits = 0;
  const d = deps(ctx, { basic(u) { if (u === bat && u.pos.y < 1.6) lowHits++; if (u === guard) guardHits++; } });
  const ais = [bat, walker, guard].map((u) => (u.ai = createAI(u, ctx, d)));
  let prevZ = walker.pos.z;
  await run(ctx, ais, 20, () => {
    bat.mover?.update(1 / 60); maxY = Math.max(maxY, bat.pos.y);
    // the enemy-side wall at z=-6 doesn't block enemies; the neutral wall at z=5 must never be crossed through its span
    if ((prevZ - 5) * (walker.pos.z - 5) < 0 && Math.abs(walker.pos.x) < 4) crossed++;
    prevZ = walker.pos.z;
  });
  console.log('mover flyer maxY', maxY.toFixed(2), 'swoop hits', lowHits, 'wall crossings', crossed);
  assert.ok(bat.mover, 'flyer asked ctx.mover for its mover');
  assert.ok(maxY > 2.5, 'mover hovered');
  assert.ok(lowHits >= 1, 'dove through the mover (setFly(false)) and hit');
  assert.equal(crossed, 0, 'walked around the wall segment');
  // guard break by polling the attacker's heavy impact
  hero.state = 'attack'; hero.facing = Math.atan2(guard.pos.x, guard.pos.z);
  for (let k = 0; k < 900 && !guard.blocking; k++) { hero.facing = Math.atan2(guard.pos.x - hero.pos.x, guard.pos.z - hero.pos.z); await run(ctx, [guard.ai], 1 / 60); }
  assert.ok(guard.blocking, 'elite guarded');
  hero._heavyAreaAt = ctx.time; guard.hp -= 50;
  await run(ctx, [guard.ai], 1 / 60);
  assert.equal(guard.ai.mode, 'broken', 'heavy impact broke the guard');
  // folded statuses: silenced/stunned flags from battle (_st)
  hero.state = 'idle';
  await run(ctx, [guard.ai], 2);
  guard._st.stunned = true;
  const before = guardHits;
  await run(ctx, [guard.ai], 3, () => { assert.equal(guard.vel.x, 0); });
  assert.equal(guardHits, before, 'stunned via _st: no attacks');
});
