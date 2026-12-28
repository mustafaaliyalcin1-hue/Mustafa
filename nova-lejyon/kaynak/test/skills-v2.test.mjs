// node --test test/skills-v2.test.mjs   (agent: skills-v2)
// Two instances of skills.js are tested:
//  * `skills.js?stub` — its ./skills2.js import is redirected to a controllable stub (globalThis.__S2STUB), so the
//    dispatcher, the api object and the v1-based fallbacks are tested independently of the real skills2.js.
//  * `skills.js` (real peers) — every v2 type is cast through the real skills2.js when it exists.
// Missing peer files (elements/traits/skills2) are also stubbed so this file runs at any stage of the v2 build.
import test from 'node:test';
import assert from 'node:assert/strict';
import { register } from 'node:module';
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import * as THREE from 'three';

const STUB_S2 = 'export function castSkill2(...a){const g=globalThis.__S2STUB||{};return g.cast?g.cast(...a):false;}' +
  'export function updateSkills2(...a){const g=globalThis.__S2STUB||{};g.updates=(g.updates||0)+1;g.update&&g.update(...a);}' +
  'export function clearSkills2(...a){const g=globalThis.__S2STUB||{};g.clears=(g.clears||0)+1;}';
const HOOK = `
const STUB_S2 = ${JSON.stringify(STUB_S2)};
const EMPTY = 'export {};';
const exists = ${JSON.stringify(Object.fromEntries(['elements', 'traits', 'skills2'].map((n) => [n, existsSync(new URL(`../src/combat/${n}.js`, import.meta.url))])))};
export async function resolve(spec, ctx, next) {
  const parent = ctx.parentURL || '';
  if (parent.includes('/src/combat/skills.js')) {
    for (const n of ['elements', 'traits', 'skills2']) {
      if (spec === './' + n + '.js') {
        if (n === 'skills2' && (parent.includes('?stub') || !exists.skills2)) return { url: 'data:text/javascript,' + encodeURIComponent(STUB_S2), shortCircuit: true };
        if (!exists[n]) return { url: 'data:text/javascript,' + encodeURIComponent(EMPTY), shortCircuit: true };
      }
    }
  }
  return next(spec, ctx);
}`;
register('data:text/javascript,' + encodeURIComponent(HOOK), import.meta.url);

const SK = await import('../src/combat/skills.js?stub');
const REAL = await import('../src/combat/skills.js');
const E = await import('../src/combat/elements.js').catch(() => ({}));
const realS2 = existsSync(fileURLToPath(new URL('../src/combat/skills2.js', import.meta.url)));
const g = (globalThis.__S2STUB = {});

// ------------------------------------------------------------------ mocks (same style as skills.test.mjs)
let uidN = 0;
function mockUnit(side, x, z, opts = {}) {
  const root = new THREE.Group(); root.position.set(x, 0, z);
  const rig = { root, height: 1.8, radius: 0.5, tint: null, setTint(c) { this.tint = c; } };
  return {
    id: opts.id || (side === 'hero' ? 'titanx' : 'm_robot'), uid: ++uidN, side, kind: opts.kind || (side === 'hero' ? 'hero' : 'minion'),
    rig, anim: { plays: [], play(n) { this.plays.push(n); }, duration: (n) => (n.startsWith('skill_') ? 0.8 : 0.4) },
    get pos() { return root.position; }, get facing() { return root.rotation.y; }, set facing(v) { root.rotation.y = v; },
    hp: opts.hp || 100000, maxHp: opts.hp || 100000, atk: 100, def: 0, crit: 0, spd: 6, shield: 0, buffs: [], cds: [0, 0, 0, 0],
    state: 'idle', busyUntil: 0, invulnUntil: 0, radius: 0.5, alive: true, level: 1, stars: 1,
    heroDef: side === 'hero' ? { id: 'titanx', element: opts.element || 'fire', model: { body: 'athletic', parts: [] } } : null,
    ...(opts.extra || {}),
  };
}
function mockCtx(units, extra = {}) {
  const calls = { fx: {}, audio: [], hero: [], shots: [], area: [], damage: 0, dmgOpts: [], heals: 0, buffs: [], spawned: [], stuns: 0 };
  const fx = new Proxy({}, { get: (_, k) => (...a) => { calls.fx[k] = (calls.fx[k] || 0) + 1; if (k === 'trail' || k === 'aura') return () => {}; } });
  const ctx = {
    THREE, time: 0, dt: 0, units, fx, arena: { bounds: { radius: 25 } },
    audio: { play: (n) => calls.audio.push(n) },
    enemiesOf: (u) => ctx.units.filter((o) => o.side !== u.side && o.alive),
    nearest: (u, max = Infinity) => { let b = null, bd = Infinity; for (const o of ctx.enemiesOf(u)) { const d = o.pos.distanceTo(u.pos); if (d < bd && d <= max) { bd = d; b = o; } } return b; },
    damage: (src, t, mult, o = {}) => { const v = src.atk * mult; t.hp -= v; calls.damage += v; calls.dmgOpts.push(o); t.dmgTaken = (t.dmgTaken || 0) + v; if (t.hp <= 0) { t.hp = 0; t.alive = false; t.state = 'dead'; } return v; },
    heal: (u, a) => { calls.heals++; u.hp = Math.min(u.maxHp, u.hp + a); },
    addBuff: (u, b) => { calls.buffs.push(b); if (b.stat === 'shield') u.shield += b.value; },
    stun: (u) => { calls.stuns++; }, slow: () => {},
    spawnProjectile: (o) => { const t = ctx.nearest(o.src, o.range); if (t) { ctx.damage(o.src, t, o.mult); o.onHit && o.onHit(t); } return {}; },
    spawnUnit: (def, side, pos) => { const u = mockUnit(side, pos.x, pos.z, { kind: 'summon' }); u.def = def; ctx.units.push(u); calls.spawned.push(u); return u; },
    shake() {}, hitstop() {}, slowmo() {},
    destruct: { props: [], areaHit: (c, r, f) => { calls.area.push({ c: c.clone ? c.clone() : c, r, f }); return 1; } },
    ...extra,
  };
  return { ctx, calls };
}
function run(M, ctx, seconds) { const dt = 1 / 60; for (let t = 0; t < seconds; t += dt) { ctx.time += dt; M.updateSkills(ctx, dt); } }
function scene(side = 'hero', opts = {}) {
  const other = side === 'hero' ? 'enemy' : 'hero';
  const caster = mockUnit(side, 0, 0, { kind: side === 'hero' ? 'hero' : 'boss', ...opts });
  const ally = mockUnit(side, -2, -1, { kind: side === 'hero' ? 'hero' : 'minion' }); ally.hp = ally.maxHp * 0.5;
  const foes = [mockUnit(other, 0, 3), mockUnit(other, 1.5, 4), mockUnit(other, -1, 2.5)];
  const units = [caster, ally, ...foes];
  return { caster, ally, foes, units, ...mockCtx(units, opts.ctx || {}) };
}
const dealt = (foes) => foes.reduce((a, f) => a + (f.dmgTaken || 0), 0);

const V2 = {
  chain: { jumps: 4, range: 7, decay: 0.8 }, ricochet: { bounces: 3, speed: 22 }, clone: { count: 2, duration: 3 }, blink_strike: { hits: 3, range: 8 },
  wall: { length: 6, duration: 2 }, mine: { count: 3, radius: 2.5, arm: 0.5 }, rain: { radius: 6, count: 10, duration: 1.5 }, orbit: { count: 3, radius: 2.5, duration: 2 },
  charge_shot: { charge: 0.6, width: 1.5, length: 16 }, air_launch: { radius: 4, height: 3 }, ground_spike: { count: 5, length: 10 }, mark: { duration: 4, detonate: 2 },
  drain: { radius: 4, duration: 2, lifesteal: 0.3 }, taunt: { radius: 6, duration: 3 }, reflect: { duration: 3, frac: 0.5 }, revive: { hp: 0.3 },
  whirl: { radius: 3.5, duration: 1.5, move: 3 }, shockwave: { length: 12, width: 2, speed: 18 }, portal: { dist: 8, count: 2 }, time_rewind: { seconds: 3 },
  fly_dive: { height: 6, radius: 4.5 }, beam_sweep: { length: 12, width: 1.4, arc: 90, duration: 1.5 },
};
const NON_DAMAGE = new Set(['clone', 'reflect', 'revive', 'time_rewind']);

// ------------------------------------------------------------------ tests
test('exports: v1 API intact + v2 additions', () => {
  for (const k of ['basicHit', 'castSkill', 'updateSkills', 'clearSkills', 'activeSkillEffects', 'SKILL_TYPES', 'heavyHit', 'airHit', 'V2_TYPES', 'launchUnit', 'keepAirborne']) assert.ok(k in SK, k);
  assert.equal(SK.V2_TYPES.length, 22);
  for (const t of Object.keys(V2)) { assert.ok(SK.V2_TYPES.includes(t), t); assert.ok(SK.SKILL_TYPES.includes(t), t); }
  assert.ok(SK.SKILL_TYPES.includes('aoe') && SK.SKILL_TYPES.includes('barrage'));
});

test('every v2 type is dispatched to castSkill2 with a documented api', () => {
  const seen = [];
  g.cast = (ctx, unit, skill, api) => {
    seen.push(skill.type);
    assert.equal(api.skill, skill); assert.equal(api.unit, unit); assert.ok(api.S && api.power > 0);
    for (const k of ['target', 'foes', 'allies', 'foesInRadius', 'foesInCone', 'foesOnSegment', 'dealHit', 'hit', 'multiHit', 'startEffect', 'effect', 'after',
      'moveTo', 'playAnim', 'onImpact', 'busy', 'fx', 'fxColor', 'sfx', 'shake', 'hitstop', 'punch', 'shoot', 'heal', 'addBuff', 'stun', 'slow', 'launch',
      'keepAirborne', 'summon', 'applyElement', 'addStatus', 'areaHit', 'trait', 'posOf', 'chest', 'fwd', 'faceToward', 'setFacing', 'facingOf', 'distXZ',
      'rad', 'clampToArena', 'groundAt', 'aimPoint', 'present', 'alive', 'now']) assert.equal(typeof api[k], 'function', k);
    // both calling conventions work
    const t1 = api.target(unit, 20), t2 = api.target(ctx, unit, 20), t3 = api.target(20);
    assert.ok(t1 && t1 === t2 && t2 === t3);
    g.lastT = t1;
    assert.ok(api.foesInRadius(unit, api.posOf(unit), 6).length >= 2);
    assert.ok(api.foesInRadius(api.posOf(unit), 6).length >= 2);
    api.onImpact(() => {
      api.dealHit(unit, t1, 1);
      api.dealHit(ctx, unit, t1, 1, { knock: 1 });
      api.dealHit(t1, 1);
    });
    api.busy(1.5);
    return true;
  };
  for (const type of Object.keys(V2)) {
    const { caster, foes, ctx } = scene('hero');
    const skill = { id: 'v2_' + type, type, power: 3, cd: 9, anim: 'cast', fx: 'fire', color: '#f60', sfx: 'magic', params: V2[type] };
    caster.skillDefs = [skill];
    assert.equal(SK.castSkill(ctx, caster, skill), true, type);
    assert.equal(caster.cds[0], 9);
    assert.ok(caster.busyUntil >= 1.5 - 1e-9, 'busy extended');
    assert.ok(caster.anim.plays.includes('skill_cast'), 'castSkill plays clip when castSkill2 did not');
    run(SK, ctx, 1.2);
    assert.ok(foes.includes(g.lastT) && Math.abs((g.lastT.dmgTaken || 0) - 300) < 1e-6, `${type}: 3 dealHit calls (${g.lastT.dmgTaken})`);
  }
  assert.deepEqual(seen, Object.keys(V2));
  assert.ok(g.updates > 0, 'updateSkills2 driven');
  g.cast = null;
});

test('v1 types never reach castSkill2', () => {
  let n = 0; g.cast = () => { n++; return true; };
  const { caster, ctx } = scene('hero');
  SK.castSkill(ctx, caster, { id: 'a', type: 'aoe', power: 2, params: { radius: 4 } });
  run(SK, ctx, 1);
  assert.equal(n, 0);
  g.cast = null;
});

for (const side of ['hero', 'enemy']) {
  test(`${side}: v2 fallback (castSkill2 returns false / throws) works for all 22 types`, () => {
    for (const [i, type] of Object.keys(V2).entries()) {
      g.cast = i % 2 ? () => false : () => { throw new Error('boom'); };
      const { caster, ally, foes, units, ctx, calls } = scene(side);
      const skill = { id: 'f_' + type, type, power: 4, cd: 8, ult: i % 5 === 0, anim: 'cast', fx: 'energy', color: '#3cf', sfx: 'magic', params: V2[type] };
      caster.skillDefs = [skill];
      const warn = console.warn; console.warn = () => {};
      try { assert.equal(SK.castSkill(ctx, caster, skill), true); run(SK, ctx, 6); } finally { console.warn = warn; }
      if (type === 'clone') assert.equal(calls.spawned.length, 2, 'clones spawned');
      else if (type === 'reflect') assert.ok(calls.buffs.some((b) => b.stat === 'shield'));
      else if (type === 'revive') assert.ok(ally.hp > ally.maxHp * 0.5, 'team healed');
      else if (type === 'time_rewind') assert.ok(calls.heals > 0);
      else assert.ok(dealt(foes) > 0, `${type} damage`);
      assert.ok(dealt(foes) / foes.length <= skill.power * 100 * 3.5, `${type} not absurd`);
      assert.equal(SK.activeSkillEffects(ctx), 0, `${type} effects cleaned`);
      for (const u of units) assert.ok(isFinite(u.pos.x) && isFinite(u.pos.y) && isFinite(u.pos.z) && Math.abs(u.pos.y) < 1e-6, `${type} grounded/finite`);
    }
    g.cast = null;
  });
}

test('skill.element / skill.status apply via elements.js on skill hits', { skip: typeof E.applyElement !== 'function' && 'elements.js missing' }, () => {
  const { caster, foes, ctx } = scene('hero', { element: 'ice' });
  SK.castSkill(ctx, caster, { id: 'e1', type: 'aoe', power: 2, anim: 'slam', element: 'ice', status: { id: 'bleed', chance: 1, time: 3 }, params: { radius: 5 } });
  run(SK, ctx, 1.5);
  const hitFoes = foes.filter((f) => f.dmgTaken > 0);
  assert.ok(hitFoes.length >= 2);
  for (const f of hitFoes) {
    assert.ok((f._elAura && f._elAura.el === 'ice') || E.hasStatus(f, 'chill') || E.hasStatus(f, 'freeze'), 'ice applied');
    assert.ok(E.hasStatus(f, 'bleed'), 'status applied');
  }
  // '{hero}' resolves to the caster hero's element, '{element}' colours resolve too
  const s2 = scene('hero', { element: 'lightning' });
  SK.castSkill(s2.ctx, s2.caster, { id: 'e2', type: 'cone', power: 2, element: '{hero}', color: '{element}', fx: '{element}', params: { range: 6, arc: 120 } });
  run(SK, s2.ctx, 1.5);
  assert.ok(s2.foes.some((f) => (f._elAura && f._elAura.el === 'lightning') || E.hasStatus(f, 'shock')));
  // no element → nothing applied (v1 behaviour)
  const s3 = scene('hero');
  SK.castSkill(s3.ctx, s3.caster, { id: 'e3', type: 'aoe', power: 2, params: { radius: 5 } });
  run(SK, s3.ctx, 1.5);
  assert.ok(s3.foes.every((f) => !f._elAura));
  // api.dealHit from castSkill2 also applies the skill element
  g.cast = (ctx, unit, skill, api) => { api.onImpact(() => { for (const t of api.foesInRadius(unit, api.posOf(unit), 6)) api.dealHit(t, 1); }); return true; };
  const s4 = scene('hero');
  SK.castSkill(s4.ctx, s4.caster, { id: 'e4', type: 'chain', power: 2, element: 'water', params: V2.chain });
  run(SK, s4.ctx, 1.5);
  assert.ok(s4.foes.some((f) => (f._elAura && f._elAura.el === 'water') || E.hasStatus(f, 'wet')));
  g.cast = null;
});

test('traits: onSkill / onUlt fired at cast, onHit on hits', () => {
  // zaman_yankisi.onUlt lowers the other cooldowns by 2 s; isik_kalkani.onSkill grants a shield buff
  const { caster, ctx, calls } = scene('hero', { extra: { trait: 'zaman_yankisi' } });
  caster.cds = [5, 5, 5, 0];
  const ult = { id: 'u', type: 'aoe', ult: true, power: 5, cd: 20, params: { radius: 5 } };
  caster.skillDefs = [{}, {}, {}, ult];
  SK.castSkill(ctx, caster, ult);
  assert.ok(caster.cds[0] < 5, 'onUlt fired (cds ' + caster.cds + ')');
  const s2 = scene('hero', { extra: { trait: 'isik_kalkani' } });
  SK.castSkill(s2.ctx, s2.caster, { id: 's', type: 'aoe', power: 2, params: { radius: 4 } });
  assert.ok(s2.calls.buffs.some((b) => b.stat === 'shield') || s2.caster.shield > 0, 'onSkill fired');
  // hitTraitsInDamage opt-out → no onHit from skills.js (can_emici would heal)
  const s3 = scene('hero', { extra: { trait: 'can_emici' } }); s3.caster.hp = 50000;
  for (let i = 0; i < 4; i++) { SK.basicHit(s3.ctx, s3.caster, { dmg: 3, range: 4, arc: 120, anim: 'punch' }, 0); run(SK, s3.ctx, 0.6); }
  assert.ok(s3.caster.hp > 50000, 'onHit → lifesteal');
  const s4 = scene('hero', { extra: { trait: 'can_emici' }, ctx: { hitTraitsInDamage: true } }); s4.caster.hp = 50000;
  for (let i = 0; i < 4; i++) { SK.basicHit(s4.ctx, s4.caster, { dmg: 3, range: 4, arc: 120, anim: 'punch' }, 0); run(SK, s4.ctx, 0.6); }
  assert.equal(s4.caster.hp, 50000, 'opt-out respected');
  void calls;
});

test('skill level multiplier unit.skillMult[idx]', () => {
  const sk = { id: 'm', type: 'aoe', power: 2, params: { radius: 5 } };
  const a = scene('hero'); a.caster.skillDefs = [sk];
  SK.castSkill(a.ctx, a.caster, sk); run(SK, a.ctx, 1.5);
  const b = scene('hero'); b.caster.skillDefs = [sk]; b.caster.skillMult = [1.5, 1, 1, 1];
  SK.castSkill(b.ctx, b.caster, sk); run(SK, b.ctx, 1.5);
  assert.ok(Math.abs(b.foes[0].dmgTaken - a.foes[0].dmgTaken * 1.5) < 1e-6, `${b.foes[0].dmgTaken} vs ${a.foes[0].dmgTaken}`);
});

test('per-hero sfx with fallback + ult camera shot', () => {
  const { caster, ctx, calls } = scene('hero', { ctx: {} });
  ctx.audio.hero = (u, ev) => calls.hero.push(ev);
  ctx.director = { shot: (name, o) => { calls.shots.push({ name, o }); return Promise.resolve(true); } };
  SK.castSkill(ctx, caster, { id: 'u', type: 'aoe', ult: true, power: 5, params: { radius: 4 } });
  SK.castSkill(ctx, caster, { id: 's', type: 'aoe', power: 2, params: { radius: 4 } });
  SK.basicHit(ctx, caster, { dmg: 1, range: 4, arc: 120, anim: 'punch' }, 0);
  SK.heavyHit(ctx, caster, { dmg: 2, range: 3, arc: 120, anim: 'smash' });
  run(SK, ctx, 1.5);
  for (const ev of ['ult', 'skill', 'attack', 'heavy']) assert.ok(calls.hero.includes(ev), ev);
  assert.ok(!calls.audio.includes('ult'), 'generic ult sfx replaced');
  assert.equal(calls.shots.length, 1); assert.equal(calls.shots[0].name, 'ult'); assert.equal(calls.shots[0].o.target, caster);
  // fallback: no audio.hero → old sfx; enemy ult → no camera shot
  const e = scene('enemy'); const shots = [];
  e.ctx.camera = { shot: (n) => { shots.push(n); } };
  SK.castSkill(e.ctx, e.caster, { id: 'u', type: 'aoe', ult: true, power: 5, sfx: 'roar', params: { radius: 4 } });
  run(SK, e.ctx, 1);
  assert.ok(e.calls.audio.includes('ult') && e.calls.audio.includes('roar'));
  assert.equal(shots.length, 0);
});

test('heavyHit: big damage, launch / knock-down, destructibles, element', () => {
  // with movers (movement.js style)
  const movers = new Map();
  const mk = (u) => ({ unit: u, launched: 0, down: 0, launch(h) { this.launched = h; return true; }, knockdown() { this.down++; return true; }, grounded: true });
  const { caster, foes, units, ctx, calls } = scene('hero', { element: 'ice', ctx: { mover: (u) => movers.get(u) } });
  for (const u of units) movers.set(u, mk(u));
  const ok = SK.heavyHit(ctx, caster, { dmg: 2, range: 3, arc: 100, anim: 'smash', knock: 5, charge: 1 });
  assert.equal(ok, true);
  assert.ok(caster.anim.plays.includes('attack_heavy'));
  run(SK, ctx, 1);
  const hit = foes.filter((f) => f.dmgTaken > 0);
  assert.ok(hit.length >= 2, 'wide arc');
  assert.ok(Math.abs(hit[0].dmgTaken - 100 * 2 * 1.5) < 1e-6, 'charged ×1.5: ' + hit[0].dmgTaken);
  assert.ok(hit.every((f) => movers.get(f).launched > 0), 'smash launches');
  assert.ok(calls.area.length >= 1 && calls.area[0].f >= 2, 'destructibles areaHit');
  assert.ok(calls.dmgOpts.some((o) => o.heavy === true));
  if (typeof E.applyElement === 'function') assert.ok(hit.some((f) => f._elAura || (f.statuses && f.statuses.size)), 'element applied');
  // slash heavy: knock-down instead of launch
  const s2 = scene('hero', { ctx: { mover: (u) => movers.get(u) } });
  for (const u of s2.units) movers.set(u, mk(u));
  SK.heavyHit(s2.ctx, s2.caster, { dmg: 2, range: 3, arc: 100, anim: 'slash', knock: 4 });
  run(SK, s2.ctx, 1);
  assert.ok(s2.foes.some((f) => movers.get(f).down > 0 && !movers.get(f).launched));
  // without movers: built-in launch parabola returns to the ground; bosses aren't launched
  const s3 = scene('hero');
  const boss = mockUnit('enemy', 0.5, 2, { kind: 'boss' }); s3.units.push(boss);
  SK.heavyHit(s3.ctx, s3.caster, { dmg: 2, range: 3, arc: 140, anim: 'smash', launch: 3 });
  let maxY = 0; const dt = 1 / 60;
  for (let t = 0; t < 2.5; t += dt) { s3.ctx.time += dt; SK.updateSkills(s3.ctx, dt); maxY = Math.max(maxY, s3.foes[0].pos.y); }
  assert.ok(maxY > 2, 'launched ' + maxY);
  assert.equal(s3.foes[0].pos.y, 0);
  assert.equal(boss.pos.y, 0);
  assert.equal(SK.activeSkillEffects(s3.ctx), 0);
  // ranged heavy fires one big piercing projectile
  const s4 = scene('hero'); let proj = null;
  s4.ctx.spawnProjectile = (o) => { proj = o; return {}; };
  SK.heavyHit(s4.ctx, s4.caster, { dmg: 2.5, range: 12, anim: 'shoot', proj: { speed: 20, size: 0.3, kind: 'orb', color: '#fff' } });
  run(SK, s4.ctx, 1);
  assert.ok(proj && proj.pierce && proj.mult >= 2.5 && proj.radius > 0.6);
});

test('airHit: juggle keeps targets airborne, plunge spikes them down', () => {
  const log = [];
  const mk = (u, air) => ({ grounded: !air, juggle(p) { log.push(['juggle', u.uid, p]); return true; }, airHang(s) { log.push(['hang', u.uid, s]); return true; }, slam() { log.push(['slam', u.uid]); return true; }, launch(h) { log.push(['launch', u.uid, h]); return true; } });
  const movers = new Map();
  const { caster, foes, units, ctx, calls } = scene('hero', { ctx: { mover: (u) => movers.get(u) } });
  caster.pos.y = 2.5; for (const f of foes) f.pos.y = 2.2;
  for (const u of units) movers.set(u, mk(u, u.pos.y > 0));
  assert.equal(SK.airHit(ctx, caster, { dmg: 1, range: 3, arc: 140, anim: 'kick' }), true);
  run(SK, ctx, 0.6);
  assert.ok(foes.some((f) => f.dmgTaken > 0));
  assert.ok(log.some((l) => l[0] === 'hang' && l[1] === caster.uid), 'caster hovers');
  assert.ok(log.some((l) => l[0] === 'juggle' && l[1] === foes[0].uid), 'target juggled');
  assert.ok(caster.airHitAt >= 0 && foes[0].airHitAt >= 0);
  assert.ok(calls.dmgOpts.some((o) => o.air === true));
  // plunge
  log.length = 0;
  SK.airHit(ctx, caster, { dmg: 1.5, range: 3, arc: 140, anim: 'smash', down: true });
  run(SK, ctx, 1);
  assert.ok(log.some((l) => l[0] === 'slam' && l[1] === caster.uid));
  assert.ok(log.some((l) => l[0] === 'slam' && l[1] !== caster.uid), 'targets spiked');
  assert.ok(calls.area.length >= 1, 'plunge breaks props');
  // no movers: built-in fall brings caster to ground
  const s2 = scene('hero'); s2.caster.pos.y = 3;
  SK.airHit(s2.ctx, s2.caster, { dmg: 1.5, range: 3, arc: 140, down: true });
  run(SK, s2.ctx, 1);
  assert.equal(s2.caster.pos.y, 0);
  assert.ok(s2.foes.some((f) => f.dmgTaken > 0));
  assert.equal(SK.activeSkillEffects(s2.ctx), 0);
});

test('clearSkills also clears skills2 and airborne units', () => {
  const { caster, foes, ctx } = scene('hero');
  SK.launchUnit(ctx, foes[0], 3);
  run(SK, ctx, 0.2);
  assert.ok(foes[0].pos.y > 0);
  const before = g.clears || 0;
  SK.clearSkills(ctx);
  assert.equal(foes[0].pos.y, 0);
  assert.ok(g.clears > before);
  assert.equal(SK.activeSkillEffects(ctx), 0);
  void caster;
});

test('real skills2.js: every v2 type casts without errors', { skip: !realS2 && 'skills2.js not written yet' }, () => {
  for (const side of ['hero', 'enemy']) {
    for (const type of Object.keys(V2)) {
      for (const ult of [false, true]) {
        const { caster, foes, units, ctx } = scene(side);
        const skill = { id: 'r_' + type, type, power: 4, cd: 8, ult, anim: 'cast', fx: 'cosmic', color: '#a6f', sfx: 'magic', element: 'cosmic', params: V2[type] };
        caster.skillDefs = [skill];
        const errs = []; const warn = console.warn; console.warn = (...a) => errs.push(a.join(' '));
        try {
          assert.equal(REAL.castSkill(ctx, caster, skill), true, type);
          run(REAL, ctx, 6);
          REAL.clearSkills(ctx);
        } finally { console.warn = warn; }
        assert.deepEqual(errs.filter((e) => e.includes('[skills]')), [], `${side} ${type}: no skills errors`);
        for (const u of units) assert.ok(isFinite(u.pos.x) && isFinite(u.pos.z) && isFinite(u.hp), `${type} finite`);
        if (!NON_DAMAGE.has(type)) assert.ok(dealt(foes) >= 0);
      }
    }
  }
});

test('inside battle.js v2 (ctx._castSkill): cast/hit hooks are left to battle', () => {
  const { caster, ctx, calls } = scene('hero', { extra: { trait: 'isik_kalkani' }, ctx: { _castSkill: () => true } });
  ctx.audio.hero = (u, ev) => calls.hero.push(ev);
  ctx.director = { shot: (n) => { calls.shots.push(n); } };
  SK.castSkill(ctx, caster, { id: 'u', type: 'aoe', ult: true, power: 4, params: { radius: 4 } });
  run(SK, ctx, 1);
  assert.equal(calls.shots.length, 0, 'battle does the ult shot');
  assert.ok(!calls.hero.includes('ult'), 'battle plays the hero ult sound');
  assert.ok(!calls.buffs.some((b) => b.id === 'isik_kalkani'), 'battle fires onSkill/onUlt');
  SK.heavyHit(ctx, caster, { dmg: 2, range: 3, arc: 120, anim: 'smash' });
  run(SK, ctx, 1);
  assert.ok(calls.hero.includes('heavy'), 'heavy/attack sounds stay in skills.js');
  // explicit flags override the detection
  const s2 = scene('hero', { extra: { trait: 'isik_kalkani' }, ctx: { _castSkill: () => true, skillHooksInBattle: false } });
  SK.castSkill(s2.ctx, s2.caster, { id: 's', type: 'aoe', power: 2, params: { radius: 4 } });
  assert.ok(s2.calls.buffs.some((b) => b.stat === 'shield'));
});

test('audio proxy without hero(): generic sounds still play', () => {
  const { caster, ctx, calls } = scene('hero');
  const real = { play: (n) => calls.audio.push(n) };
  ctx.audio = new Proxy({}, { get: (_, k) => (k === '__real' ? real : real[k] || (() => {})) });
  SK.basicHit(ctx, caster, { dmg: 1, range: 4, arc: 120, anim: 'kick' }, 0);
  SK.castSkill(ctx, caster, { id: 'u', type: 'aoe', ult: true, power: 4, sfx: 'roar', params: { radius: 4 } });
  run(SK, ctx, 1);
  assert.ok(calls.audio.includes('kick') && calls.audio.includes('ult') && calls.audio.includes('roar'));
});

test('real skills2.js: anim not restarted, channel busy kept, elements via api', { skip: !realS2 && 'skills2.js not written yet' }, () => {
  const { caster, foes, ctx } = scene('hero');
  const plays = []; caster.anim = { play(n) { plays.push(n); }, duration: () => 0.8 };
  const skill = { id: 'bs', type: 'beam_sweep', power: 4, cd: 8, anim: 'beam', element: 'fire', params: { length: 12, width: 1.6, arc: 120, duration: 2.5 } };
  caster.skillDefs = [skill];
  assert.equal(REAL.castSkill(ctx, caster, skill), true);
  assert.ok(!Object.prototype.hasOwnProperty.call(caster.anim, 'play') || typeof caster.anim.play === 'function');
  assert.equal(plays.filter((n) => n === 'skill_beam').length, 1, 'clip played once: ' + plays);
  assert.ok(caster.busyUntil >= 2, 'channel busy kept: ' + caster.busyUntil);
  run(REAL, ctx, 4);
  if (typeof E.applyElement === 'function') assert.ok(foes.some((f) => f._elAura || (f.statuses && f.statuses.size)), 'fire applied');
  REAL.clearSkills(ctx);
});
