// node --test test/skills.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { basicHit, castSkill, updateSkills, clearSkills, activeSkillEffects, SKILL_TYPES } from '../src/combat/skills.js';
import { on } from '../src/core/events.js';

const TYPES = ['dash', 'leap', 'aoe', 'cone', 'projectile', 'beam', 'storm', 'pull', 'vortex', 'zone', 'summon', 'buff', 'heal', 'shield', 'teleport', 'timestop', 'transform', 'barrage'];
const PARAMS = {
  dash: { dist: 6, width: 1.8 }, leap: { dist: 6, radius: 4 }, aoe: { radius: 4, hits: 3, interval: 0.2 }, cone: { range: 6, arc: 100, hits: 2 },
  projectile: { count: 3, spread: 20, speed: 20, kind: 'orb' }, beam: { length: 12, width: 1.5, duration: 1.5, ticks: 6 },
  storm: { radius: 8, strikes: 8, interval: 0.15 }, pull: { range: 8, radius: 3 }, vortex: { radius: 5, duration: 2, pull: 4 },
  zone: { radius: 4, duration: 2, ticks: 6, slow: 0.5 }, summon: { count: 2, duration: 3, unit: { hp: 0.3, atk: 0.4, kind: 'wolf' } },
  buff: { stat: 'atk', value: 0.3, duration: 3, team: true }, heal: { amount: 0.25, team: true }, shield: { amount: 0.3, duration: 2, team: true },
  teleport: { dist: 6, then: { type: 'aoe', radius: 3 } }, timestop: { radius: 8, duration: 2 }, transform: { duration: 2, atk: 0.3, def: 0.3, scale: 1.4 },
  barrage: { count: 10, radius: 5, interval: 0.1 },
};
const ANIM = { dash: 'dash', leap: 'leap', aoe: 'slam', cone: 'spin', projectile: 'shoot', beam: 'beam', storm: 'cast', pull: 'cast', vortex: 'cast', zone: 'cast', summon: 'summon', buff: 'roar', heal: 'cast', shield: 'cast', teleport: 'cast', timestop: 'cast', transform: 'roar', barrage: 'shoot' };

function mockRig() {
  const root = new THREE.Group();
  return { root, height: 1.8, radius: 0.5, tint: null, setTint(c) { this.tint = c; } };
}
function mockAnim(callOnHit) {
  return {
    plays: [], timeScale: 1,
    play(name, o = {}) { this.plays.push(name); if (callOnHit && o.onHit) this._pending = o.onHit; },
    duration(name) { return name.startsWith('skill_') ? 0.8 : 0.4; },
    tick() { if (this._pending) { const f = this._pending; this._pending = null; f(); } },
  };
}
let uidN = 0;
function mockUnit(side, x, z, opts = {}) {
  const rig = mockRig();
  rig.root.position.set(x, 0, z);
  return {
    id: opts.id || (side === 'hero' ? 'titanx' : 'm_robot'), uid: ++uidN, side, kind: opts.kind || (side === 'hero' ? 'hero' : 'minion'),
    rig, anim: mockAnim(opts.onHit), get pos() { return rig.root.position; }, get facing() { return rig.root.rotation.y; }, set facing(v) { rig.root.rotation.y = v; },
    hp: opts.hp || 100000, maxHp: opts.hp || 100000, atk: 100, def: 0, crit: 0, spd: 6, shield: 0, buffs: [], cds: [0, 0, 0, 0],
    state: 'idle', busyUntil: 0, invulnUntil: 0, radius: 0.5, alive: true, level: 1, stars: 1, heroDef: side === 'hero' ? { id: 'titanx', model: { body: 'athletic', parts: [] } } : null,
  };
}
function mockCtx(units) {
  const calls = { fx: {}, audio: [], damage: 0, dmgCalls: 0, proj: 0, spawned: [], buffs: [], heals: 0, stuns: 0, slows: 0, shakes: 0, slowmo: 0, hitstop: 0 };
  const fx = new Proxy({}, { get: (_, k) => (...a) => { calls.fx[k] = (calls.fx[k] || 0) + 1; if (k === 'trail' || k === 'aura') return () => { calls.fx[k + '_stop'] = (calls.fx[k + '_stop'] || 0) + 1; }; } });
  const ctx = {
    THREE, time: 0, dt: 0, units, fx, arena: { bounds: { radius: 25 } },
    audio: { play: (n) => calls.audio.push(n) },
    enemiesOf: (u) => ctx.units.filter((o) => o.side !== u.side && o.alive),
    nearest: (u, max = Infinity) => { let b = null, bd = Infinity; for (const o of ctx.enemiesOf(u)) { const d = o.pos.distanceTo(u.pos); if (d < bd && d <= max) { bd = d; b = o; } } return b; },
    damage: (src, t, mult) => { const v = src.atk * mult; t.hp -= v; calls.damage += v; calls.dmgCalls++; t.dmgTaken = (t.dmgTaken || 0) + v; if (t.hp <= 0) { t.hp = 0; t.alive = false; t.state = 'dead'; } return v; },
    heal: (u, a) => { calls.heals++; u.hp = Math.min(u.maxHp, u.hp + a); },
    addBuff: (u, b) => { calls.buffs.push(b); if (b.stat === 'shield') u.shield += b.value; },
    stun: (u, s) => { calls.stuns++; u.state = 'stun'; }, slow: () => { calls.slows++; },
    spawnProjectile: (o) => {
      calls.proj++;
      // instant: hit nearest enemy of src in direction
      const t = ctx.nearest(o.src, o.range);
      if (t) { ctx.damage(o.src, t, o.mult); o.onHit && o.onHit(t); }
      return {};
    },
    spawnUnit: (def, side, pos) => { const u = mockUnit(side, pos.x, pos.z, { kind: 'summon' }); u.def = def; ctx.units.push(u); calls.spawned.push(u); return u; },
    shake: () => { calls.shakes++; }, hitstop: () => { calls.hitstop++; }, slowmo: () => { calls.slowmo++; },
  };
  return { ctx, calls };
}
function run(ctx, seconds, units) {
  const dt = 1 / 60;
  for (let t = 0; t < seconds; t += dt) {
    ctx.time += dt;
    for (const u of units) u.anim?.tick?.();
    updateSkills(ctx, dt);
  }
}
function scene(casterSide, onHit) {
  const otherSide = casterSide === 'hero' ? 'enemy' : 'hero';
  const caster = mockUnit(casterSide, 0, 0, { onHit, kind: casterSide === 'hero' ? 'hero' : 'boss' });
  const ally = mockUnit(casterSide, -2, -1, { kind: casterSide === 'hero' ? 'hero' : 'minion' });
  ally.hp = ally.maxHp * 0.5;
  const foes = [mockUnit(otherSide, 0, 3), mockUnit(otherSide, 1.5, 4), mockUnit(otherSide, -1, 2.5)];
  const units = [caster, ally, ...foes];
  return { caster, ally, foes, units, ...mockCtx(units) };
}

test('SKILL_TYPES covers contract', () => {
  for (const t of TYPES) assert.ok(SKILL_TYPES.includes(t), t);
});

for (const side of ['hero', 'enemy']) {
  for (const ult of [false, true]) {
    for (const type of TYPES) {
      test(`${side} ${ult ? 'ULT ' : ''}${type}`, () => {
        const { caster, ally, foes, units, ctx, calls } = scene(side, type.length % 2 === 0);
        const skill = { id: 's_' + type, name: type, type, power: 4, cd: 8, ult, anim: ANIM[type], fx: 'energy', color: '#33ccff', sfx: 'magic', params: PARAMS[type] };
        caster.skillDefs = [skill];
        const used = [];
        const unsub = on('heroUsedSkill', (d) => used.push(d));
        const ok = castSkill(ctx, caster, skill);
        unsub();
        assert.equal(ok, true);
        assert.ok(caster.busyUntil > 0);
        assert.ok(caster.anim.plays.includes('skill_' + ANIM[type]));
        assert.equal(caster.cds[0], 8);
        if (side === 'hero') assert.equal(used.length, 1); else assert.equal(used.length, 0);
        if (ult) assert.ok(calls.slowmo > 0 && calls.fx.flash > 0);
        run(ctx, 5, units);
        const dealt = foes.reduce((a, f) => a + (f.dmgTaken || 0), 0);
        if (['heal'].includes(type) && !ult) assert.ok(calls.heals >= 2 && ally.hp > ally.maxHp * 0.5, 'healed');
        else if (type === 'buff' || type === 'shield') assert.ok(calls.buffs.length >= 2, 'buffed team');
        else if (type === 'summon') assert.equal(calls.spawned.length, 2);
        else assert.ok(dealt > 0, `damage dealt (${dealt})`);
        // damage sanity: no more than ~3.5x power*atk per target on average
        assert.ok(dealt / foes.length <= skill.power * 100 * 3.5, 'damage not absurd: ' + dealt);
        if (['beam', 'aoe', 'cone', 'leap', 'dash'].includes(type)) {
          const tgt = foes[0];
          assert.ok((tgt.dmgTaken || 0) <= skill.power * 100 * 1.25 + 1, `${type} total ≈ power (${tgt.dmgTaken})`);
        }
        assert.equal(activeSkillEffects(ctx), 0, 'effects cleaned');
        if (type === 'summon') assert.ok(calls.spawned.every((u) => !u.alive), 'summons expired');
        if (type === 'transform') assert.ok(Math.abs(caster.rig.root.scale.x - 1) < 1e-6, 'scale restored');
        if (type === 'timestop') assert.ok(foes.every((f) => f.rig.tint === null), 'unfrozen');
        if (type === 'leap') assert.ok(Math.abs(caster.pos.y) < 1e-6, 'landed');
        if (type === 'dash' || type === 'leap') assert.ok(caster.pos.length() > 1, 'moved');
        for (const u of units) { assert.ok(isFinite(u.pos.x) && isFinite(u.pos.z) && isFinite(u.hp)); }
        assert.ok(calls.audio.includes('magic'));
      });
    }
  }
}

test('basicHit melee + ranged, both sides', () => {
  for (const side of ['hero', 'enemy']) {
    const { caster, foes, units, ctx, calls } = scene(side, true);
    basicHit(ctx, caster, { dmg: 1, range: 4, arc: 120, anim: 'punch', knock: 1 }, 0);
    run(ctx, 0.6, units);
    assert.ok(foes[0].dmgTaken > 0, 'melee hit');
    assert.ok(calls.fx.slash > 0);
    assert.ok(caster.anim.plays.includes('attack_punch'));
    const before = calls.proj;
    basicHit(ctx, caster, { dmg: 1.2, range: 10, anim: 'shoot', proj: { speed: 20, color: '#fff', size: 0.2, kind: 'bullet' } }, 3);
    run(ctx, 0.6, units);
    assert.equal(calls.proj, before + 1);
    assert.equal(activeSkillEffects(ctx), 0);
  }
});

test('basicHit fallback timer works without animator onHit', () => {
  const { caster, foes, units, ctx } = scene('hero', false);
  caster.anim = null;
  basicHit(ctx, caster, { dmg: 1, range: 4, arc: 120, anim: 'slash' }, 1);
  run(ctx, 0.5, units);
  assert.ok(foes[0].dmgTaken > 0);
});

test('caster death cancels channel and clearSkills cleans', () => {
  const { caster, foes, units, ctx } = scene('hero', false);
  castSkill(ctx, caster, { id: 'b', type: 'beam', power: 5, anim: 'beam', params: { length: 12, width: 1.5, duration: 3, ticks: 10 } });
  run(ctx, 0.8, units);
  caster.alive = false; caster.hp = 0;
  run(ctx, 0.1, units);
  const hp = foes[0].hp;
  run(ctx, 2, units);
  assert.equal(foes[0].hp, hp, 'beam stopped');
  caster.alive = true; caster.hp = 100;
  castSkill(ctx, caster, { id: 't', type: 'transform', power: 3, anim: 'roar', params: { duration: 10, scale: 1.5 } });
  run(ctx, 1.5, units);
  assert.ok(caster.rig.root.scale.x > 1.3);
  clearSkills(ctx);
  assert.equal(caster.rig.root.scale.x, 1);
  assert.equal(activeSkillEffects(ctx), 0);
  updateSkills(ctx, 0.016); // no throw after clear
});

test('no spawnProjectile / spawnUnit / damage fallbacks', () => {
  const { caster, foes, units, ctx } = scene('enemy', false);
  delete ctx.spawnProjectile; delete ctx.spawnUnit;
  castSkill(ctx, caster, { id: 'p', type: 'projectile', power: 3, anim: 'shoot', params: { count: 2 } });
  run(ctx, 1.5, units);
  castSkill(ctx, caster, { id: 's', type: 'summon', power: 2, anim: 'summon', params: { count: 1, duration: 3, unit: { kind: 'turret' } } });
  run(ctx, 4, units);
  assert.ok(foes.some((f) => f.dmgTaken > 0));
  assert.equal(activeSkillEffects(ctx), 0);
  // unknown type falls back to aoe, invalid input returns false
  assert.equal(castSkill(ctx, caster, { id: 'x', type: 'weird', power: 2, params: {} }), true);
  assert.equal(castSkill(ctx, caster, null), false);
  run(ctx, 1, units);
});
