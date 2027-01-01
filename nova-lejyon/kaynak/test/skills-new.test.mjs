// node --test test/skills-new.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { castSkill2, updateSkills2, clearSkills2, activeSkills2, SKILL_TYPES2 } from '../src/combat/skills2.js';

const PARAMS = {
  chain: { jumps: 4, range: 6, decay: 0.8 }, ricochet: { bounces: 4, speed: 22 }, clone: { count: 2, duration: 2 },
  blink_strike: { hits: 4, range: 8 }, wall: { length: 8, duration: 2 }, mine: { count: 3, radius: 2.5, arm: 0.3 },
  rain: { radius: 5, count: 12, duration: 1.2 }, orbit: { count: 3, radius: 2.4, duration: 2 }, charge_shot: { charge: 0.6, width: 1.6, length: 14 },
  air_launch: { radius: 4, height: 3 }, ground_spike: { count: 6, length: 8 }, mark: { duration: 1.5, detonate: 0.7 },
  drain: { radius: 5, duration: 1.5, lifesteal: 0.5 }, taunt: { radius: 7, duration: 1.5 }, reflect: { duration: 1.5, frac: 0.5 },
  revive: { hp: 0.4 }, whirl: { radius: 3, duration: 1.5, move: 4 }, shockwave: { length: 10, width: 2.5, speed: 14 },
  portal: { dist: 8, count: 1, duration: 2 }, time_rewind: { seconds: 2 }, fly_dive: { height: 6, radius: 4 },
  beam_sweep: { length: 12, width: 1.4, arc: 120, duration: 1.2 },
};
const NO_DMG_OK = new Set(['clone']); // clones deal damage through their own AI (entry strike only if foes adjacent)

function mockRig() { const root = new THREE.Group(); return { root, height: 1.8, radius: 0.5 }; }
function mockAnim() {
  return {
    plays: [], play(name, o = {}) { this.plays.push(name); if (o.onHit) this._pending = o.onHit; },
    duration(name) { return name.startsWith('skill_') ? 0.8 : 0.4; },
    tick() { if (this._pending) { const f = this._pending; this._pending = null; f(); } },
  };
}
let uidN = 0;
function mockUnit(side, x, z, o = {}) {
  const rig = mockRig(); rig.root.position.set(x, 0, z);
  const hp = o.hp || 100000;
  return {
    id: o.id || (side === 'hero' ? 'h_test' : 'm_test'), uid: ++uidN, side, kind: o.kind || (side === 'hero' ? 'hero' : 'minion'),
    rig, anim: mockAnim(), get pos() { return rig.root.position; }, get facing() { return rig.root.rotation.y; }, set facing(v) { rig.root.rotation.y = v; },
    hp, maxHp: hp, atk: 100, def: 0, crit: 0, spd: 6, shield: 0, buffs: [], cds: [0, 0, 0, 0], skillDefs: o.skillDefs || [],
    state: 'idle', busyUntil: 0, invulnUntil: 0, radius: 0.5, alive: true, level: 1, stars: 1,
    heroDef: side === 'hero' ? { id: 'h_test', name: 'Test', model: { body: 'athletic', parts: [] }, element: 'fire' } : null,
  };
}
function mockCtx(units) {
  const calls = { fx: {}, audio: [], dmg: new Map(), dmgCalls: 0, heals: 0, buffs: [], spawned: [], stuns: 0, removed: 0, cloneRig: 0 };
  const fx = new Proxy({}, { get: (_, k) => (...a) => { calls.fx[k] = (calls.fx[k] || 0) + 1; if (k === 'trail' || k === 'aura') return () => { calls.fx[k + '_stop'] = (calls.fx[k + '_stop'] || 0) + 1; }; } });
  const scene = new THREE.Scene();
  const ctx = {
    THREE, scene, time: 0, units, fx, arena: { bounds: { radius: 25 } },
    audio: { play: (n) => calls.audio.push(n) },
    enemiesOf: (u) => ctx.units.filter((o) => o.side !== u.side && o.alive),
    damage: (src, t, mult) => {
      if (!t.alive) return 0;
      const v = src.atk * mult; t.hp -= v; calls.dmgCalls++; calls.dmg.set(t, (calls.dmg.get(t) || 0) + v);
      t._lastHitBy = src;
      if (t.hp <= 0) { t.hp = 0; t.alive = false; t.state = 'dead'; }
      return v;
    },
    heal: (u, a) => { calls.heals++; const b = u.hp; u.hp = Math.min(u.maxHp, u.hp + a); return u.hp - b; },
    addBuff: (u, b) => { calls.buffs.push({ u, ...b }); },
    stun: (u) => { calls.stuns++; }, slow: () => {},
    spawnUnit: (def, side, pos) => { const u = mockUnit(side, pos.x, pos.z, { kind: 'summon' }); u.def = def; u.owner = def.owner; ctx.units.push(u); calls.spawned.push(u); return u; },
    removeUnit: (u) => { calls.removed++; u.alive = false; u.state = 'dead'; const i = ctx.units.indexOf(u); if (i >= 0) ctx.units.splice(i, 1); },
    cloneRig: (u) => { calls.cloneRig++; const r = mockRig(); const m = new THREE.Mesh(new THREE.BoxGeometry(), new THREE.MeshStandardMaterial()); r.root.add(m); return r; },
    shake: () => {}, hitstop: () => {}, slowmo: () => {},
  };
  return { ctx, calls, scene };
}
function run(ctx, seconds) {
  const dt = 1 / 60;
  for (let t = 0; t < seconds; t += dt) {
    ctx.time += dt;
    for (const u of ctx.units) u.anim?.tick?.();
    updateSkills2(ctx, dt);
  }
}
function setup(side, type) {
  const other = side === 'hero' ? 'enemy' : 'hero';
  const caster = mockUnit(side, 0, 0, { kind: side === 'hero' ? 'hero' : 'boss' });
  const ally = mockUnit(side, -2, -1.5, { kind: side === 'hero' ? 'hero' : 'minion' });
  ally.hp = ally.maxHp * 0.5;
  const foes = [mockUnit(other, 0, 3), mockUnit(other, 1.5, 4), mockUnit(other, -1.2, 2.8)];
  const units = [caster, ally, ...foes];
  const env = mockCtx(units);
  const skill = { id: 't_' + type, type, power: 3, cd: 8, params: PARAMS[type], color: '#44ccff', element: 'lightning', fx: 'lightning' };
  return { ...env, caster, ally, foes, skill };
}

test('exports all 22 contract types', () => {
  const want = ['chain', 'ricochet', 'clone', 'blink_strike', 'wall', 'mine', 'rain', 'orbit', 'charge_shot', 'air_launch', 'ground_spike', 'mark',
    'drain', 'taunt', 'reflect', 'revive', 'whirl', 'shockwave', 'portal', 'time_rewind', 'fly_dive', 'beam_sweep'];
  assert.deepEqual([...SKILL_TYPES2].sort(), [...want].sort());
  assert.equal(castSkill2({ units: [] }, mockUnit('hero', 0, 0), { type: 'dash' }), false, 'v1 types are not handled here');
});

for (const side of ['hero', 'enemy']) {
  for (const type of Object.keys(PARAMS)) {
    test(`${type} cast by ${side}`, () => {
      const { ctx, calls, caster, ally, foes, skill, scene } = setup(side, type);
      if (type === 'time_rewind') { caster.skillDefs = [skill]; run(ctx, 2.2); caster.pos.set(3, 0, -3); caster.hp = caster.maxHp * 0.4; }
      const baseChildren = scene.children.length;
      const ok = castSkill2(ctx, caster, skill);
      assert.equal(ok, true);
      assert.ok(caster.busyUntil > ctx.time, 'caster is busy');
      assert.ok(caster.anim.plays.some((n) => n.startsWith('skill_') || n.includes('_')), 'plays a clip');
      // foes walk toward the caster a bit (exercises walls/mines/portals)
      const dt = 1 / 60;
      for (let t = 0; t < 4.5; t += dt) {
        ctx.time += dt;
        for (const u of ctx.units) u.anim?.tick?.();
        for (const f of foes) if (f.alive && type === 'mine') { const p = f.pos; p.x += (0 - p.x) * 0.01; p.z += (4 - p.z) * 0.01; }
        updateSkills2(ctx, dt);
      }
      const foeDmg = foes.reduce((s, f) => s + (calls.dmg.get(f) || 0), 0);
      if (!NO_DMG_OK.has(type) && type !== 'revive') assert.ok(foeDmg > 0, `${type} damages foes (got ${foeDmg})`);
      assert.equal(calls.dmg.get(ally) || 0, 0, 'never damages allies');
      assert.equal(calls.dmg.get(caster) || 0, 0, 'never damages self');
      const capPer = skill.power * caster.atk * 1.16;
      for (const f of foes) assert.ok((calls.dmg.get(f) || 0) <= capPer, `${type}: per-target damage ≤ power×atk (${calls.dmg.get(f)})`);
      run(ctx, 12);
      assert.equal(activeSkills2(ctx), 0, `${type}: all effects finished`);
      assert.equal(scene.children.length, baseChildren, `${type}: meshes cleaned up`);
      assert.ok(caster.pos.y < 0.01, 'caster back on the ground');
      for (const f of foes) assert.ok(f.pos.y < 0.01, 'foes landed');
      if (Array.isArray(ctx.obstacles)) assert.equal(ctx.obstacles.length, 0, 'obstacles removed');
      assert.notEqual(caster.taunt, true);
      assert.ok(!(caster.superArmor), 'super armor restored');
    });
  }
}

test('chain damage decays per jump', () => {
  const { ctx, calls, caster, foes, skill } = setup('hero', 'chain');
  foes[0].pos.set(0, 0, 3); foes[1].pos.set(0, 0, 6); foes[2].pos.set(0, 0, 9);
  castSkill2(ctx, caster, { ...skill, params: { jumps: 4, range: 4, decay: 0.5 } });
  run(ctx, 2);
  const d = foes.map((f) => calls.dmg.get(f) || 0);
  assert.ok(Math.abs(d[0] - 300) < 1 && Math.abs(d[1] - 150) < 1 && Math.abs(d[2] - 75) < 1, d.join(','));
});

test('wall registers an obstacle and blocks foes', () => {
  const { ctx, caster, foes, skill } = setup('hero', 'wall');
  foes[0].pos.set(0, 0, 8);
  for (const f of foes.slice(1)) f.pos.set(20, 0, 0);
  castSkill2(ctx, caster, { ...skill, params: { length: 8, duration: 3 } });
  run(ctx, 1);
  assert.equal(ctx.obstacles.length, 1);
  const w = ctx.obstacles[0];
  assert.equal(w.type, 'wall'); assert.ok(w.collide(new THREE.Vector3((w.a.x + w.b.x) / 2, 0, (w.a.z + w.b.z) / 2)));
  // walk the foe straight through the wall toward the caster
  for (let i = 0; i < 90; i++) { foes[0].pos.z -= 0.1; ctx.time += 1 / 60; updateSkills2(ctx, 1 / 60); }
  assert.ok(foes[0].pos.z > 2.5, 'foe held at the wall, z=' + foes[0].pos.z.toFixed(2));
  run(ctx, 3);
  assert.equal(ctx.obstacles.length, 0);
});

test('mine arms and explodes on contact', () => {
  const { ctx, calls, caster, foes, skill } = setup('hero', 'mine');
  for (const f of foes) f.pos.set(20, 0, 20);
  castSkill2(ctx, caster, { ...skill, params: { count: 1, radius: 2.5, arm: 0.5 } });
  run(ctx, 1.5);
  assert.equal(calls.dmgCalls, 0, 'nothing triggers it while foes are away');
  const t = caster.target || foes[0];
  // the mine sits ~4 m ahead of the caster; step a foe onto it
  const ahead = new THREE.Vector3(Math.sin(caster.facing) * 4, 0, Math.cos(caster.facing) * 4);
  foes[0].pos.copy(ahead);
  run(ctx, 0.3);
  assert.ok((calls.dmg.get(foes[0]) || 0) > 0, 'exploded on the foe ' + t.uid);
});

test('time_rewind restores old position and hp', () => {
  const { ctx, caster, skill } = setup('hero', 'time_rewind');
  caster.skillDefs = [skill];
  caster.pos.set(5, 0, 5);
  run(ctx, 1);
  caster.pos.set(-6, 0, -6); caster.hp = caster.maxHp * 0.3;
  run(ctx, 1.2);
  castSkill2(ctx, caster, { ...skill, params: { seconds: 2 } });
  run(ctx, 1.5);
  assert.ok(caster.pos.distanceTo(new THREE.Vector3(5, 0, 5)) < 0.5, 'back where it was: ' + caster.pos.toArray());
  assert.ok(caster.hp > caster.maxHp * 0.95, 'hp restored');
});

test('revive brings back a dead benched hero (fallback) or uses ctx.reviveHero', () => {
  const { ctx, caster, skill } = setup('hero', 'revive');
  const dead = mockUnit('hero', 0, 0); dead.alive = false; dead.hp = 0; dead.state = 'dead'; dead.benched = true;
  ctx.team = [caster, dead];
  castSkill2(ctx, caster, skill); run(ctx, 1.5);
  assert.equal(dead.alive, true); assert.equal(dead.hp, Math.round(dead.maxHp * 0.4));
  const env2 = setup('hero', 'revive');
  const dead2 = mockUnit('hero', 0, 0); dead2.alive = false; dead2.hp = 0;
  let got = null;
  env2.ctx.team = [env2.caster, dead2];
  env2.ctx.reviveHero = (u, f) => { got = [u, f]; u.alive = true; u.hp = u.maxHp * f; return true; };
  castSkill2(env2.ctx, env2.caster, env2.skill); run(env2.ctx, 1.5);
  assert.deepEqual(got, [dead2, 0.4]);
});

test('taunt forces targets and restores flags', () => {
  const { ctx, caster, foes, skill } = setup('hero', 'taunt');
  castSkill2(ctx, caster, skill); run(ctx, 0.8);
  assert.equal(caster.taunt, true);
  for (const f of foes) { assert.equal(f.target, caster); assert.equal(f.tauntedBy, caster); }
  run(ctx, 3);
  assert.notEqual(caster.taunt, true);
  for (const f of foes) assert.equal(f.tauntedBy, null);
});

test('reflect returns damage to the attacker', () => {
  const { ctx, calls, caster, foes, skill } = setup('hero', 'reflect');
  for (const f of foes) f.pos.set(0, 0, 8); // out of the shatter radius
  castSkill2(ctx, caster, { ...skill, params: { duration: 2, frac: 0.5 } });
  run(ctx, 0.8);
  ctx.damage(foes[0], caster, 10); // 1000 damage taken
  run(ctx, 0.3);
  assert.ok(Math.abs((calls.dmg.get(foes[0]) || 0) - 500) < 1, 'reflected 50%: ' + calls.dmg.get(foes[0]));
});

test('clones copy the rig, fight and vanish; caster death cleans up', () => {
  const { ctx, calls, caster, skill, scene } = setup('hero', 'clone');
  castSkill2(ctx, caster, { ...skill, params: { count: 3, duration: 5 } });
  run(ctx, 1);
  assert.equal(calls.spawned.length, 3); assert.equal(calls.cloneRig, 3);
  for (const u of calls.spawned) { assert.equal(u.isClone, true); assert.equal(u.def.kind, 'summon'); assert.equal(u.def.summonKind, 'clone'); assert.equal(u.owner, caster); }
  caster.alive = false; caster.hp = 0; caster.state = 'dead';
  run(ctx, 0.2);
  assert.equal(calls.removed, 3, 'clones removed when caster dies');
  run(ctx, 2);
  assert.equal(activeSkills2(ctx), 0);
});

test('portal teleports the caster and allies', () => {
  const { ctx, caster, ally, foes, skill } = setup('hero', 'portal');
  for (const f of foes) f.pos.set(0, 0, 9);
  castSkill2(ctx, caster, { ...skill, params: { dist: 8, count: 1, duration: 3 } });
  run(ctx, 1);
  assert.ok(caster.pos.z > 7, 'caster went through: ' + caster.pos.z.toFixed(2));
  ally.pos.set(Math.sin(0) * 0.9, 0, 0.9); // walk into the entrance (≈0.9 m ahead of the old position)
  run(ctx, 0.1);
  assert.ok(ally.pos.z > 7, 'ally travelled: ' + ally.pos.z.toFixed(2));
});

test('drain heals the caster and mark detonates', () => {
  const a = setup('hero', 'drain'); a.caster.hp = a.caster.maxHp * 0.5;
  castSkill2(a.ctx, a.caster, a.skill); run(a.ctx, 3);
  assert.ok(a.caster.hp > a.caster.maxHp * 0.5, 'drained');
  const b = setup('enemy', 'mark');
  castSkill2(b.ctx, b.caster, b.skill); run(b.ctx, 0.9);
  const before = b.foes.reduce((s, f) => s + (b.calls.dmg.get(f) || 0), 0);
  assert.ok(b.calls.buffs.some((x) => x.stat === 'dmgTaken'));
  run(b.ctx, 2);
  const afterD = b.foes.reduce((s, f) => s + (b.calls.dmg.get(f) || 0), 0);
  assert.ok(afterD > before * 2, 'detonation dealt the bulk');
});

test('clearSkills2 / ctx.ended cancel everything and remove meshes/obstacles', () => {
  const { ctx, caster, skill, scene } = setup('hero', 'orbit');
  castSkill2(ctx, caster, skill); castSkill2(ctx, caster, { ...skill, type: 'wall', params: PARAMS.wall });
  castSkill2(ctx, caster, { ...skill, type: 'portal', params: PARAMS.portal });
  run(ctx, 0.9);
  assert.ok(activeSkills2(ctx) > 0); assert.ok(scene.children.length > 0);
  ctx.ended = true; updateSkills2(ctx, 1 / 60);
  assert.equal(activeSkills2(ctx), 0); assert.equal(scene.children.length, 0); assert.equal(ctx.obstacles.length, 0);
  clearSkills2(ctx); // idempotent
});

test('uses the dispatcher api when given (dealHit, busy, playAnim, launch)', () => {
  const { ctx, calls, caster, foes, skill } = setup('hero', 'air_launch');
  const log = { hit: 0, busy: 0, anim: 0, launch: 0 };
  const api = {
    power: 4, color: '#ff00aa', element: 'ice', fxKey: 'ice',
    dealHit: (src, t, m, o) => { log.hit++; return ctx.damage(src, t, m, o); },
    busy: (s) => { log.busy = s; }, playAnim: (u, n, f, o) => { log.anim++; u.anim.play(n, o); return true; },
    launch: (t, h) => { log.launch++; return true; },
  };
  assert.equal(castSkill2(ctx, caster, skill, api), true);
  run(ctx, 3);
  assert.ok(log.hit > 0 && log.busy > 0 && log.anim === 1 && log.launch > 0, JSON.stringify(log));
  for (const f of foes) assert.ok((calls.dmg.get(f) || 0) <= 4 * 100 * 1.16);
});

test('integrates with the skills.js dispatcher', async () => {
  const SK = await import('../src/combat/skills.js');
  for (const type of ['chain', 'wall', 'beam_sweep', 'time_rewind']) {
    const { ctx, calls, caster, foes, skill } = setup('hero', type);
    assert.equal(SK.castSkill(ctx, caster, skill), true);
    for (let t = 0; t < 4; t += 1 / 60) { ctx.time += 1 / 60; for (const u of ctx.units) u.anim?.tick?.(); SK.updateSkills(ctx, 1 / 60); }
    if (type !== 'time_rewind') assert.ok(foes.some((f) => (calls.dmg.get(f) || 0) > 0), type + ' dealt damage via dispatcher');
    SK.clearSkills(ctx);
    assert.equal(activeSkills2(ctx), 0);
  }
});
