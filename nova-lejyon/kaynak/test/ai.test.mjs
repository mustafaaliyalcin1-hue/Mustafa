// node --test test/ai.test.mjs
// Runs ai.js against a mock ctx for 30 s of game time. ai.js is copied into a temp dir next to a stub
// skills.js so the test doesn't depend on the real skills module; basicHit/castSkill are injected via deps.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'ai-test-'));
fs.copyFileSync(path.join(here, '../src/combat/ai.js'), path.join(dir, 'ai.js'));
fs.writeFileSync(path.join(dir, 'skills.js'), 'export function basicHit(){ throw new Error("stub"); }\nexport function castSkill(){ throw new Error("stub"); }\n');
// deterministic randomness
let seed = 12345;
Math.random = () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const { createAI } = await import(pathToFileURL(path.join(dir, 'ai.js')).href);

const v3 = (x = 0, y = 0, z = 0) => ({ x, y, z });
let uidN = 0;
function mkUnit(o) {
  const u = {
    uid: 'u' + (uidN++), side: 'enemy', kind: 'minion', pos: v3(), vel: v3(), facing: 0, hp: 1000, maxHp: 1000,
    atk: 100, def: 30, crit: 5, spd: 4, buffs: [], cds: [0, 0, 0, 0], state: 'idle', busyUntil: 0, invulnUntil: 0,
    radius: 0.5, alive: true, rig: { root: { visible: true, rotation: { y: 0 } }, setTint() {}, height: 2 },
    anim: { plays: [], play(n) { this.plays.push(n); }, setMove(v) { if (!Number.isFinite(v)) throw new Error('setMove NaN'); } },
    ...o,
  };
  return u;
}

function mkCtx() {
  const counts = { basic: 0, cast: 0, tele: 0, castWithoutTele: 0, bigText: 0, kills: 0 };
  const pendingTele = [];
  const ctx = {
    time: 0, dt: 0, units: [], player: null, counts,
    fx: { text() {}, aura() { return () => {}; } },
    audio: { play() {} },
    hud: { bigText() { counts.bigText++; } },
    shake() {}, addBuff() {},
    enemiesOf(u) { return this.units.filter((x) => x.side !== u.side && x.alive); },
    telegraph(t) {
      counts.tele++;
      assert.ok(Number.isFinite(t.pos.x) && Number.isFinite(t.dir.x), 'telegraph pos/dir finite');
      return new Promise((res) => pendingTele.push({ at: ctx.time + t.time, res }));
    },
    kill(u) { u.alive = false; u.hp = 0; u.state = 'dead'; counts.kills++; },
    pendingTele,
  };
  return ctx;
}

const deps = (ctx) => ({
  basicHit(c, u) { assert.equal(c, ctx); ctx.counts.basic++; if (u.side === 'enemy' && u.kind !== 'boss' && u.kind !== 'hero') ctx.counts.minionHits = (ctx.counts.minionHits || 0) + 1; },
  castSkill(c, u, sk) { ctx.counts.cast++; if (u.kind === 'boss' && sk.telegraph && !u.__teleSeen) ctx.counts.castWithoutTele++; u.__teleSeen = false; return true; },
});

async function run(ctx, ais, seconds, onFrame) {
  const dt = 1 / 60;
  for (let f = 0; f < seconds * 60; f++) {
    ctx.time += dt; ctx.dt = dt;
    for (let i = ctx.pendingTele.length - 1; i >= 0; i--) if (ctx.pendingTele[i].at <= ctx.time) { ctx.pendingTele[i].res(); ctx.pendingTele.splice(i, 1); }
    await Promise.resolve(); await Promise.resolve();
    for (const a of ais) a.update(dt);
    for (const u of ctx.units) { u.pos.x += u.vel.x * dt; u.pos.z += u.vel.z * dt; }
    onFrame?.(f);
  }
}

const BOSS_DEF = {
  id: 'b_test', name: 'Deneme Titanı', kind: 'boss', ai: 'boss', base: { hp: 9000, atk: 150, def: 60, spd: 3.5 },
  attack: { dmg: 1.3, range: 3, arc: 120, anim: 'smash' },
  skills: [
    { id: 's1', name: 'Yer Sarsıntısı', type: 'aoe', cd: 6, power: 3, params: { radius: 5 }, telegraph: { shape: 'circle', radius: 5, time: 0.9 } },
    { id: 's2', name: 'Lav Hattı', type: 'beam', cd: 7, power: 3, params: { length: 12, width: 2 }, telegraph: { shape: 'line', length: 12, width: 2, time: 1 } },
    { id: 's3', name: 'Meteor', type: 'storm', cd: 8, power: 4, params: { radius: 6, strikes: 5 }, telegraph: { shape: 'circle', radius: 6, time: 1.2 } },
    { id: 's4', name: 'Kıyamet', type: 'leap', cd: 10, power: 5, params: { dist: 9, radius: 4 }, telegraph: { shape: 'circle', radius: 4, time: 1.1 } },
  ],
};

test('minions respect token cap, boss phases, no NaN over 30 s', async () => {
  const ctx = mkCtx();
  const d = deps(ctx);
  const origTele = ctx.telegraph;
  const hero = mkUnit({ side: 'hero', kind: 'hero', hp: 5000, maxHp: 5000, spd: 6 });
  ctx.player = hero; ctx.units.push(hero);
  const ais = [];
  const minions = [];
  for (let i = 0; i < 10; i++) {
    const ai = i < 6 ? 'melee' : i < 8 ? 'ranged' : 'charger';
    const atk = ai === 'ranged' ? { dmg: 0.9, range: 11, proj: { speed: 14 }, anim: 'shoot' } : { dmg: 1, range: 1.8, arc: 90, anim: 'punch' };
    const u = mkUnit({ kind: i === 0 ? 'elite' : 'minion', def: { id: 'm' + i, ai, attack: atk }, pos: v3(Math.cos(i) * 15, 0, Math.sin(i) * 15) });
    ctx.units.push(u); minions.push(u);
  }
  const boss = mkUnit({ kind: 'boss', def: BOSS_DEF, hp: 9000, maxHp: 9000, spd: 3.5, radius: 1.2, pos: v3(0, 0, 20) });
  ctx.units.push(boss);
  ctx.telegraph = (t) => { boss.__teleSeen = true; return origTele.call(ctx, t); };
  for (const u of ctx.units) if (u !== hero) { const a = createAI(u, ctx, d); u.ai = a; ais.push(a); }
  // the player also has a summoned crystal and wolf
  const wolf = mkUnit({ side: 'hero', kind: 'summon', def: { kind: 'wolf' }, pos: v3(2, 0, 0) });
  ctx.units.push(wolf); ais.push(createAI(wolf, ctx, d));

  let maxTok = 0, everTok = 0;
  const phases = new Set();
  await run(ctx, ais, 30, (f) => {
    // player wanders in a circle; boss takes steady damage
    const t = ctx.time;
    const mv = t < 25 ? 2 : 0; // player stands still for the last 5 s so the ring can settle
    hero.vel.x = Math.cos(t * 0.4) * mv; hero.vel.z = Math.sin(t * 0.4) * mv;
    boss.hp = Math.max(1, boss.maxHp * (1 - t / 28));
    if (f % 120 === 60 && minions[3].alive) { minions[3].state = 'stun'; minions[3].busyUntil = t + 0.8; }
    if (f % 120 === 110 && minions[3].state === 'stun') minions[3].state = 'idle';
    const tok = minions.filter((m) => m.ai.hasToken && m.alive && m.ai.target === hero).length; // cap is per target
    maxTok = Math.max(maxTok, tok); everTok = Math.max(everTok, tok);
    assert.ok(tok <= 3, `tokens ${tok} > 3 at frame ${f}`);
    phases.add(boss.ai.phase);
    for (const u of ctx.units) for (const k of ['x', 'z']) {
      assert.ok(Number.isFinite(u.pos[k]), `pos NaN ${u.uid}`);
      assert.ok(Number.isFinite(u.vel[k]), `vel NaN ${u.uid}`);
    }
    for (const u of ctx.units) assert.ok(Number.isFinite(u.facing), `facing NaN ${u.uid}`);
  });
  const c = ctx.counts;
  console.log('counts', c, 'phases', [...phases], 'maxTok', maxTok);
  assert.ok(everTok >= 1, 'some minion got a token');
  assert.ok(phases.has(2) && phases.has(3), 'boss reached phase 2 and 3');
  assert.ok(c.bigText >= 2, 'enrage text shown');
  assert.ok(c.tele >= 3, 'boss telegraphed skills');
  assert.equal(c.castWithoutTele, 0, 'boss never cast a telegraphed skill without telegraph');
  assert.ok(c.minionHits > 5, 'minions attacked');
  // spread: holders/waiters shouldn't all stand on one spot
  const alive = minions.filter((m) => m.alive && m.def.ai === 'melee');
  let minPair = Infinity, minSlot = Infinity;
  for (let i = 0; i < alive.length; i++) for (let j = i + 1; j < alive.length; j++) {
    minPair = Math.min(minPair, Math.hypot(alive[i].pos.x - alive[j].pos.x, alive[i].pos.z - alive[j].pos.z));
    const a = alive[i].ai, b = alive[j].ai;
    if (a.target === hero && b.target === hero && a.hasToken === b.hasToken) {
      let dA = Math.abs(a.slot - b.slot) % (Math.PI * 2); dA = Math.min(dA, Math.PI * 2 - dA); minSlot = Math.min(minSlot, dA);
    }
  }
  console.log('closest melee pair (no separation in mock):', minPair.toFixed(2), 'min slot gap (rad):', minSlot.toFixed(2));
  assert.ok(minSlot > 0.5, 'surround slots are spread around the target');
});

test('enemy hero uses combo, skills, ult and dodges', async () => {
  const ctx = mkCtx();
  const d = deps(ctx);
  const hero = mkUnit({ side: 'hero', kind: 'hero', hp: 5000, maxHp: 5000 });
  ctx.player = hero; ctx.units.push(hero);
  const heroDef = {
    id: 'h', basic: { combo: [{ dmg: 1, range: 2 }, { dmg: 1.1, range: 2 }, { dmg: 1.6, range: 2.2 }] },
    skills: [
      { id: 'a', type: 'dash', cd: 6, params: { dist: 7 } }, { id: 'b', type: 'aoe', cd: 8, params: { radius: 4 } },
      { id: 'c', type: 'cone', cd: 7, params: { range: 6, arc: 90 } }, { id: 'u', type: 'storm', cd: 20, ult: true, params: {} },
    ],
  };
  const foe = mkUnit({ kind: 'hero', heroDef, def: heroDef, skillDefs: heroDef.skills, pos: v3(0, 0, 12), spd: 6 });
  ctx.units.push(foe);
  const ai = createAI(foe, ctx, d);
  let dodges = 0, prev = 'idle';
  await run(ctx, [ai], 30, (f) => {
    hero.state = (f % 300 > 250) ? 'skill' : 'idle';
    if (foe.state === 'dodge' && prev !== 'dodge') dodges++;
    prev = foe.state;
    assert.ok(Number.isFinite(foe.pos.x) && Number.isFinite(foe.facing));
  });
  console.log('hero counts', ctx.counts, 'dodges', dodges);
  assert.ok(ctx.counts.basic > 10, 'combo hits');
  assert.ok(ctx.counts.cast >= 3, 'skills used');
  assert.ok(dodges >= 1, 'dodged');
});

test('turret summon is stationary and shoots; crystal taunts', async () => {
  const ctx = mkCtx();
  const d = deps(ctx);
  const hero = mkUnit({ side: 'hero', kind: 'hero' });
  const turret = mkUnit({ side: 'hero', kind: 'summon', def: { kind: 'turret' }, pos: v3(1, 0, 0) });
  const crystal = mkUnit({ side: 'hero', kind: 'summon', def: { kind: 'crystal' }, pos: v3(0, 0, 6) });
  const m = mkUnit({ def: { ai: 'melee', attack: { dmg: 1, range: 1.8 } }, pos: v3(0, 0, 10) });
  ctx.player = hero; ctx.units.push(hero, turret, crystal, m);
  const ais = [createAI(turret, ctx, d), createAI(crystal, ctx, d), createAI(m, ctx, d)];
  await run(ctx, ais, 5);
  assert.ok(Math.hypot(turret.pos.x - 1, turret.pos.z) < 0.01, 'turret stayed');
  assert.ok(ctx.counts.basic >= 3, 'turret/minion attacked');
  assert.equal(ais[2].target, crystal, 'minion taunted by crystal');
});
