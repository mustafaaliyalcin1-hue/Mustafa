// node --test test/traits-a.test.mjs  — traits 1-30 (agent traits-a) with a mock ctx
import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { TRAITS, TRAIT_IDS, TRAIT_IDS_A, attachTraits, fireTrait, detachTraits, traitsOf, traitInfo } from '../src/combat/traits.js';
import * as E from '../src/combat/elements.js';

let uidN = 0;
function unit(side, x = 0, z = 0, o = {}) {
  return {
    id: o.id || (side === 'hero' ? 'h' : 'm_robot'), uid: ++uidN, side, kind: o.kind || (side === 'hero' ? 'hero' : 'minion'),
    pos: new THREE.Vector3(x, 0, z), facing: 0, hp: o.hp ?? 1000, maxHp: o.maxHp ?? 1000, atk: 100, def: 0, crit: 5, spd: 6, shield: 0,
    buffs: [], cds: [0, 0, 0, 0], state: 'idle', alive: true, radius: 0.5, headY: 1.7, dodgeCd: 0, trait: o.trait, color: '#66e0ff',
    def_: null, heroDef: o.heroDef || null,
  };
}
function mockCtx() {
  const ctx = {
    time: 0, dt: 1 / 60, units: [], team: [], calls: { damage: [], heal: [], buff: [], stun: [], slow: [], spawn: [], kill: [], fx: [] },
    scene: new THREE.Scene(),
    fx: new Proxy({}, { get: (_, k) => (...a) => { ctx.calls.fx.push(k); return { stop() {}, remove() {} }; } }),
    audio: { play() {} },
    enemiesOf(u) { return ctx.units.filter((x) => x.side !== u.side && x.alive); },
    alliesOf(u) { return ctx.units.filter((x) => x.side === u.side && x.alive && !x.benched); },
    nearest(u, max = Infinity) { let b = null, bd = max; for (const x of ctx.enemiesOf(u)) { const d = x.pos.distanceTo(u.pos); if (d < bd) { bd = d; b = x; } } return b; },
    damage(src, t, mult, opts = {}) {
      if (!t.alive) return 0;
      const d = Math.max(1, Math.round((src?.atk ?? 100) * mult * (opts.crit ? 1.6 : 1)));
      ctx.calls.damage.push({ src, t, mult, opts, d });
      const abs = Math.min(t.shield, d); t.shield -= abs; t.hp -= d - abs;
      if (t.hp <= 0) ctx.kill(t, src);
      return d;
    },
    heal(u, a) { if (a > 0 && a <= 1) a *= u.maxHp; a = Math.min(a, u.maxHp - u.hp); if (a <= 0) return 0; u.hp += a; ctx.calls.heal.push({ u, a }); return a; },
    addBuff(u, b) {
      const i = u.buffs.findIndex((x) => x.id === b.id);
      if (i >= 0) { const ob = u.buffs[i]; if (ob.stat === 'shield') u.shield -= ob.amt; u.buffs.splice(i, 1); }
      const nb = { ...b, until: ctx.time + b.time };
      if (b.stat === 'shield') { nb.amt = b.value <= 1.5 ? b.value * u.maxHp : b.value; u.shield += nb.amt; }
      u.buffs.push(nb); ctx.calls.buff.push({ u, b }); return nb;
    },
    stun(u, s) { u.stunUntil = ctx.time + s; ctx.calls.stun.push({ u, s }); },
    slow(u, f, s) { ctx.calls.slow.push({ u, f, s }); },
    spawnUnit(d, side, pos) { const s = unit(side, pos.x, pos.z); s.kind = 'summon'; s.owner = d.owner; s.hp = s.maxHp = 200; ctx.units.push(s); ctx.calls.spawn.push({ d, s }); return s; },
    kill(u, src) { u.alive = false; u.hp = 0; u.state = 'dead'; ctx.calls.kill.push({ u, src }); },
    shake() {}, slowmo() {},
  };
  return ctx;
}
function setup(trait, foes = 1, o = {}) {
  const ctx = mockCtx();
  const h = unit('hero', 0, 0, { trait, ...o });
  ctx.units.push(h); ctx.player = h; ctx.team.push(h);
  const es = [];
  for (let i = 0; i < foes; i++) { const e = unit('enemy', 1.2 + i * 0.6, 0.3 * i, o.foe || {}); ctx.units.push(e); es.push(e); }
  attachTraits(ctx, h);
  return { ctx, h, es, t: es[0] };
}
const step = (ctx, u, sec, dt = 0.05) => { for (let s = 0; s < sec - 1e-9; s += dt) { ctx.time += dt; fireTrait(ctx, u, 'tick', dt); } };
const hit = (ctx, u, t, info = {}) => fireTrait(ctx, u, 'onHit', t, { dmg: 100, kind: 'basic', mult: 1, ...info });
const traitDmg = (ctx) => ctx.calls.damage.filter((c) => c.opts.trait);
const realRandom = Math.random;
function withRandom(v, fn) { Math.random = () => v; try { fn(); } finally { Math.random = realRandom; } }

test('ids, shape, merge', () => {
  assert.equal(TRAIT_IDS.length, 60);
  assert.equal(new Set(TRAIT_IDS).size, 60);
  assert.equal(TRAIT_IDS_A.length, 30);
  assert.equal(TRAIT_IDS_A[0], 'can_emici');
  assert.equal(TRAIT_IDS_A[29], 'hayalet_klon');
  for (const id of TRAIT_IDS) {
    const t = TRAITS[id];
    assert.ok(t, id);
    assert.ok(t.name && typeof t.name === 'string', id + ' name');
    assert.ok(typeof t.desc === 'string', id + ' desc');
    assert.ok(t.hooks && Object.values(t.hooks).some((f) => typeof f === 'function'), id + ' hooks');
  }
  for (const id of TRAIT_IDS_A) {
    assert.ok(/\d/.test(TRAITS[id].desc), id + ' desc states numbers');
    assert.ok(TRAITS[id].desc.length > 40, id + ' desc length');
    assert.ok(!TRAITS[id].fallback, id);
  }
  assert.equal(new Set(TRAIT_IDS_A.map((i) => TRAITS[i].name)).size, 30, 'unique names');
  assert.deepEqual(traitInfo('infaz').name, 'İnfaz');
});

test('attach / no-trait units are no-ops / heroDef.trait', () => {
  const ctx = mockCtx();
  const plain = unit('enemy');
  fireTrait(ctx, plain, 'onHit', plain, {}); fireTrait(ctx, plain, 'tick', 0.1);
  assert.equal(plain.traitState, undefined);
  const h = unit('hero', 0, 0, { heroDef: { trait: 'kanama' } });
  assert.deepEqual(traitsOf(h), ['kanama']);
  fireTrait(ctx, h, 'tick', 0.1);   // lazy attach
  assert.deepEqual(h.traitState._ids, ['kanama']);
});

test('every hook of every trait runs without throwing', () => {
  for (const id of TRAIT_IDS) {
    const { ctx, h, t } = setup(id, 3);
    const hooks = ['onHit', 'onCrit', 'onKill', 'onDodge', 'onBlock', 'onParry', 'onSkill', 'onUlt', 'onDamaged', 'onLowHp', 'onSwitchIn', 'onJump', 'onLand'];
    for (const k of hooks) fireTrait(ctx, h, k, t, { dmg: 50, kind: 'heavy', crit: true, mult: 1.5 });
    h.hp = 100; step(ctx, h, 6);
    detachTraits(ctx, h);
  }
});

test('can_emici heals from damage dealt', () => {
  const { ctx, h, t } = setup('can_emici'); h.hp = 500;
  hit(ctx, h, t, { dmg: 200 });
  assert.equal(Math.round(ctx.calls.heal[0].a), 16);
  hit(ctx, h, t, { dmg: 200, trait: true });
  assert.equal(ctx.calls.heal.length, 1, 'trait damage does not lifesteal');
});

test('kritik_zincir chains to 2 enemies on crit, with icd', () => {
  const { ctx, h, t, es } = setup('kritik_zincir', 4);
  fireTrait(ctx, h, 'onCrit', t, { dmg: 100, crit: true });
  const d = traitDmg(ctx);
  assert.equal(d.length, 2);
  assert.ok(d.every((c) => c.t !== t && Math.abs(c.mult - 0.35) < 1e-9));
  assert.ok(E.hasStatus(d[0].t, 'shock'));
  fireTrait(ctx, h, 'onCrit', t, { dmg: 100, crit: true });
  assert.equal(traitDmg(ctx).length, 2, 'internal cooldown');
  ctx.time += 0.7; fireTrait(ctx, h, 'onCrit', t, { dmg: 100, crit: true });
  assert.equal(traitDmg(ctx).length, 4);
});

test('kombo_patlamasi explodes on 5th hit', () => {
  const { ctx, h, t } = setup('kombo_patlamasi', 2);
  for (let i = 0; i < 4; i++) { ctx.time += 0.2; hit(ctx, h, t); }
  assert.equal(traitDmg(ctx).length, 0);
  ctx.time += 0.2; hit(ctx, h, t);
  assert.equal(traitDmg(ctx).length, 2);
  assert.ok(Math.abs(traitDmg(ctx)[0].mult - 1.2) < 1e-9);
});

test('kacis_yenileme resets dodge on kill and buffs atk on dodge', () => {
  const { ctx, h, t } = setup('kacis_yenileme');
  h.dodgeCd = 1.2; fireTrait(ctx, h, 'onKill', t);
  assert.equal(h.dodgeCd, 0);
  fireTrait(ctx, h, 'onDodge');
  assert.ok(h.buffs.some((b) => b.stat === 'atk' && b.value === 0.25 && b.time === 2));
});

test('kacis_kalkani shields on dodge with cooldown', () => {
  const { ctx, h } = setup('kacis_kalkani');
  fireTrait(ctx, h, 'onDodge');
  assert.equal(h.shield, 120);
  fireTrait(ctx, h, 'onDodge');
  assert.equal(ctx.calls.buff.length, 1);
});

test('olumden_cagri raises a shadow from a kill, max 2, not bosses', () => {
  const { ctx, h, es } = setup('olumden_cagri', 4);
  fireTrait(ctx, h, 'onKill', es[0]);
  assert.equal(ctx.calls.spawn.length, 1);
  assert.equal(ctx.calls.spawn[0].d.lifetime, 8);
  assert.equal(ctx.calls.spawn[0].s.side, 'hero');
  fireTrait(ctx, h, 'onKill', es[1]); assert.equal(ctx.calls.spawn.length, 1, 'cooldown');
  ctx.time += 6; fireTrait(ctx, h, 'onKill', es[1]); assert.equal(ctx.calls.spawn.length, 2);
  ctx.time += 6; fireTrait(ctx, h, 'onKill', es[2]); assert.equal(ctx.calls.spawn.length, 2, 'max 2 alive');
  const boss = unit('enemy', 1, 1, { kind: 'boss' });
  ctx.time += 6; ctx.calls.spawn[0].s.alive = false; fireTrait(ctx, h, 'onKill', boss); assert.equal(ctx.calls.spawn.length, 2, 'no boss shadows');
});

test('yanik_yigini burns and detonates at 5 stacks', () => {
  const { ctx, h, t } = setup('yanik_yigini', 2);
  for (let i = 0; i < 4; i++) hit(ctx, h, t);
  assert.ok(E.hasStatus(t, 'burn'));
  assert.equal(traitDmg(ctx).length, 0);
  hit(ctx, h, t);
  const d = traitDmg(ctx);
  assert.ok(d.some((c) => c.t === t && Math.abs(c.mult - 1.5) < 1e-9));
  assert.ok(d.some((c) => c.t !== t && Math.abs(c.mult - 0.6) < 1e-9));
});

test('buz_kirici chills then shatters', () => {
  const { ctx, h, t } = setup('buz_kirici');
  withRandom(0, () => hit(ctx, h, t));
  assert.ok(E.hasStatus(t, 'chill'));
  assert.equal(traitDmg(ctx).length, 0);
  withRandom(0.99, () => hit(ctx, h, t));
  assert.equal(traitDmg(ctx).length, 1);
  assert.ok(Math.abs(traitDmg(ctx)[0].mult - 0.8) < 1e-9);
  withRandom(0.99, () => hit(ctx, h, t));
  assert.equal(traitDmg(ctx).length, 1, 'per-target cooldown');
});

test('ofke_modu buffs under 30% hp and fires onLowHp once', () => {
  const { ctx, h } = setup('ofke_modu');
  step(ctx, h, 1);
  assert.equal(h.buffs.length, 0);
  h.hp = 200; step(ctx, h, 0.2);
  assert.ok(h.buffs.some((b) => b.stat === 'atk' && Math.abs(b.value - 0.35) < 1e-9));
  assert.ok(h.buffs.some((b) => b.stat === 'spd' && Math.abs(b.value - 0.15) < 1e-9));
  assert.ok(h.buffs.some((b) => b.stat === 'crit' && b.value === 10));
  assert.equal(h.traitState._low, false);
  const texts = ctx.calls.fx.filter((k) => k === 'text').length;
  fireTrait(ctx, h, 'onLowHp');
  assert.equal(ctx.calls.fx.filter((k) => k === 'text').length, texts, 'onLowHp deduped');
});

test('diken_zirh reflects melee damage', () => {
  const { ctx, h, t } = setup('diken_zirh');
  fireTrait(ctx, h, 'onDamaged', t, { dmg: 500 });
  const d = traitDmg(ctx);
  assert.equal(d.length, 1); assert.equal(d[0].t, t); assert.equal(d[0].d, 100);
  const far = unit('enemy', 20, 0); ctx.units.push(far); ctx.time += 1;
  fireTrait(ctx, h, 'onDamaged', far, { dmg: 500 });
  assert.equal(traitDmg(ctx).length, 1, 'no reflect at range');
});

test('infaz executes <15% non-boss, bonus on boss', () => {
  const { ctx, h, t } = setup('infaz');
  t.hp = 100; hit(ctx, h, t);
  assert.equal(ctx.calls.kill.length, 1); assert.equal(t.alive, false);
  const boss = unit('enemy', 1, 0, { kind: 'boss' }); ctx.units.push(boss); boss.hp = 100;
  hit(ctx, h, boss, { mult: 2 });
  assert.equal(boss.alive, true);
  assert.ok(Math.abs(traitDmg(ctx)[0].mult - 0.6) < 1e-9);
  const healthy = unit('enemy', 1, 0); ctx.units.push(healthy); hit(ctx, h, healthy);
  assert.equal(healthy.alive, true);
});

test('sogutma_iadesi reduces cooldowns on kill', () => {
  const { ctx, h, t } = setup('sogutma_iadesi');
  h.cds = [5, 1, 0, 20];
  fireTrait(ctx, h, 'onKill', t);
  assert.deepEqual(h.cds, [3.5, 0, 0, 19.25]);
  fireTrait(ctx, h, 'onKill', unit('enemy', 0, 0, { kind: 'elite' }));
  assert.deepEqual(h.cds, [0, 0, 0, 17.25]);
});

test('takim_sifasi heals allies and bench every 4 s', () => {
  const { ctx, h } = setup('takim_sifasi', 0);
  const ally = unit('hero', 3, 0); ally.hp = 500; ctx.units.push(ally);
  const bench = unit('hero', 0, 0); bench.benched = true; bench.hp = 500; ctx.team.push(bench);
  h.hp = 900;
  step(ctx, h, 4.1);
  assert.equal(ctx.calls.heal.length, 3);
  assert.equal(ally.hp, 530); assert.equal(h.hp, 930); assert.equal(bench.hp, 515);
  step(ctx, h, 2); assert.equal(ctx.calls.heal.length, 3);
});

test('yorunge_bicaklari damages touching enemies, per-target cooldown, meshes', () => {
  const { ctx, h, t } = setup('yorunge_bicaklari');
  t.pos.set(1.8, 0, 0);
  step(ctx, h, 2, 1 / 60);
  const d = traitDmg(ctx).filter((c) => c.t === t);
  assert.ok(d.length >= 2 && d.length <= 5, 'hits ' + d.length);
  assert.ok(Math.abs(d[0].mult - 0.25) < 1e-9);
  const g = ctx.scene.getObjectByName('trait_orbit_blades');
  assert.ok(g && g.children.length === 3);
  detachTraits(ctx, h);
  assert.equal(ctx.scene.getObjectByName('trait_orbit_blades'), undefined);
});

test('cift_ziplama_sok: double jump flag, landing shockwave from mover or y', () => {
  const { ctx, h, t } = setup('cift_ziplama_sok', 2);
  assert.equal(h.canDoubleJump, true);
  // fake mover: rises with a double jump, lands
  h.mover = { state: 'air', y: 0.5, vy: 8, jumps: 1 };
  step(ctx, h, 0.1);
  h.mover.jumps = 2; h.mover.y = 1.2; step(ctx, h, 0.1);
  h.mover.state = 'ground'; h.mover.y = 0; h.mover.jumps = 0; step(ctx, h, 0.05);
  const d = traitDmg(ctx);
  assert.equal(d.length, 2);
  assert.ok(Math.abs(d[0].mult - 0.9) < 0.2);
  assert.equal(ctx.calls.stun.length, 2);
  // low single jump → nothing
  ctx.time += 3; h.mover = { state: 'air', y: 0.8, vy: 3, jumps: 1 }; step(ctx, h, 0.1);
  h.mover.state = 'ground'; h.mover.y = 0; step(ctx, h, 0.05);
  assert.equal(traitDmg(ctx).length, 2);
  // no mover: fall from 2 m via pos.y
  delete h.mover; ctx.time += 3; h.pos.y = 2; step(ctx, h, 0.1); h.pos.y = 0; step(ctx, h, 0.05);
  assert.equal(traitDmg(ctx).length, 4);
});

test('gok_gurultusu strikes every 6th hit, stronger on wet', () => {
  const { ctx, h, t } = setup('gok_gurultusu', 2);
  for (let i = 0; i < 5; i++) hit(ctx, h, t);
  assert.equal(traitDmg(ctx).length, 0);
  hit(ctx, h, t);
  assert.ok(traitDmg(ctx).some((c) => c.t === t && Math.abs(c.mult - 1) < 1e-9));
  assert.ok(E.hasStatus(t, 'shock'));
  E.addStatus(ctx, t, 'wet', { time: 6 });
  for (let i = 0; i < 6; i++) hit(ctx, h, t);
  assert.ok(traitDmg(ctx).some((c) => c.t === t && Math.abs(c.mult - 1.5) < 1e-9));
});

test('golge_adim primes a crit after dodge and shortens dodge cd', () => {
  const { ctx, h, t } = setup('golge_adim');
  hit(ctx, h, t); assert.equal(traitDmg(ctx).length, 0);
  h.dodgeCd = 1.2; fireTrait(ctx, h, 'onDodge');
  assert.ok(Math.abs(h.dodgeCd - 0.84) < 1e-9);
  hit(ctx, h, t);
  assert.equal(traitDmg(ctx).length, 1); assert.equal(traitDmg(ctx)[0].opts.crit, true);
  hit(ctx, h, t); assert.equal(traitDmg(ctx).length, 1, 'consumed');
  fireTrait(ctx, h, 'onDodge'); ctx.time += 2.5; hit(ctx, h, t); assert.equal(traitDmg(ctx).length, 1, 'expired');
});

test('isik_kalkani: shield on skill/ult, burst if it expires unbroken', () => {
  const { ctx, h, t } = setup('isik_kalkani');
  fireTrait(ctx, h, 'onSkill', {});
  assert.equal(h.shield, 80);
  fireTrait(ctx, h, 'onUlt', {});
  assert.equal(h.shield, 200);
  step(ctx, h, 4.1);
  assert.ok(traitDmg(ctx).some((c) => c.t === t && Math.abs(c.mult - 0.6) < 1e-9));
  // broken shield → no burst
  const n = traitDmg(ctx).length;
  fireTrait(ctx, h, 'onSkill', {}); h.shield = 0; h.buffs.find((b) => b.id === 'isik_kalkani').amt = 0; step(ctx, h, 4.1);
  assert.equal(traitDmg(ctx).length, n);
});

test('zaman_yankisi echoes 1 s after a skill; ult refunds cds', () => {
  const { ctx, h, t } = setup('zaman_yankisi');
  fireTrait(ctx, h, 'onSkill', {});
  step(ctx, h, 0.5); assert.equal(traitDmg(ctx).length, 0);
  step(ctx, h, 0.6); assert.equal(traitDmg(ctx).length, 1);
  assert.ok(Math.abs(traitDmg(ctx)[0].mult - 0.4) < 1e-9);
  assert.ok(E.hasStatus(t, 'slow'));
  h.cds = [5, 1, 3, 10]; fireTrait(ctx, h, 'onUlt', {});
  assert.deepEqual(h.cds, [3, 0, 1, 10]);
});

test('kristal_buyume stacks def and bursts at 10, decays', () => {
  const { ctx, h, t } = setup('kristal_buyume');
  for (let i = 0; i < 3; i++) hit(ctx, h, t);
  assert.ok(Math.abs(h.buffs.find((b) => b.id === 'kristal_buyume').value - 0.09) < 1e-9);
  step(ctx, h, 5.2);
  assert.ok(h.traitState.kristal_buyume.n < 3, 'decayed');
  h.traitState.kristal_buyume.n = 9; hit(ctx, h, t);
  assert.ok(traitDmg(ctx).some((c) => Math.abs(c.mult - 1.5) < 1e-9));
  assert.equal(h.traitState.kristal_buyume.n, 0);
});

test('zehirli_darbe poisons and adds bonus on poisoned', () => {
  const { ctx, h, t } = setup('zehirli_darbe');
  withRandom(0, () => hit(ctx, h, t));
  assert.ok(E.hasStatus(t, 'poison'));
  withRandom(0.99, () => hit(ctx, h, t, { mult: 2 }));
  assert.ok(traitDmg(ctx).some((c) => Math.abs(c.mult - 0.3) < 1e-9));
});

test('kanama bleeds on crit/heavy, 3 stacks max, ticks', () => {
  const { ctx, h, t } = setup('kanama');
  hit(ctx, h, t); assert.equal(h.traitState._dots?.length || 0, 0);
  for (let i = 0; i < 5; i++) hit(ctx, h, t, { crit: true });
  assert.equal(h.traitState._dots[0].stacks, 3);
  step(ctx, h, 2.05);
  const d = traitDmg(ctx);
  assert.equal(d.length, 2); assert.ok(Math.abs(d[0].mult - 0.6) < 1e-9);
  step(ctx, h, 3); assert.equal(h.traitState._dots.length, 0, 'expires after 4 s');
});

test('sersemletici_son stuns on finisher/heavy with per-target cd', () => {
  const { ctx, h, t } = setup('sersemletici_son');
  hit(ctx, h, t, { comboIdx: 0, comboLen: 4 }); assert.equal(ctx.calls.stun.length, 0);
  hit(ctx, h, t, { comboIdx: 3, comboLen: 4 }); assert.equal(ctx.calls.stun.length, 1);
  assert.ok(Math.abs(ctx.calls.stun[0].s - 0.8) < 1e-9);
  hit(ctx, h, t, { kind: 'heavy' }); assert.equal(ctx.calls.stun.length, 1, 'cd');
  ctx.time += 4.1; hit(ctx, h, t, { kind: 'heavy' }); assert.equal(ctx.calls.stun.length, 2);
});

test('hizlanan_kombo stacks to 8 and resets', () => {
  const { ctx, h, t } = setup('hizlanan_kombo');
  for (let i = 0; i < 10; i++) { ctx.time += 0.1; hit(ctx, h, t); }
  assert.ok(Math.abs(h.buffs.find((b) => b.id === 'hizlanan_kombo_spd').value - 0.32) < 1e-9);
  assert.ok(Math.abs(h.buffs.find((b) => b.id === 'hizlanan_kombo_atk').value - 0.16) < 1e-9);
  step(ctx, h, 2.2); assert.equal(h.traitState.hizlanan_kombo.n, 0);
});

test('enerji_birikimi releases a wave at 100 energy', () => {
  const { ctx, h, t } = setup('enerji_birikimi', 2);
  h.cds[3] = 10;
  for (let i = 0; i < 12; i++) hit(ctx, h, t);
  assert.equal(traitDmg(ctx).length, 0); assert.equal(h.traitEnergy, 96);
  fireTrait(ctx, h, 'onDamaged', t, { dmg: 30 });
  assert.equal(traitDmg(ctx).length, 2);
  assert.ok(Math.abs(traitDmg(ctx)[0].mult - 1.3) < 1e-9);
  assert.equal(h.cds[3], 7); assert.equal(h.traitEnergy, 0);
});

test('yikici_agir shockwave + armorbreak on heavy only', () => {
  const { ctx, h, t } = setup('yikici_agir', 2);
  hit(ctx, h, t); assert.equal(traitDmg(ctx).length, 0);
  hit(ctx, h, t, { kind: 'heavy' });
  assert.equal(traitDmg(ctx).length, 2);
  assert.ok(E.hasStatus(t, 'armorbreak'));
  assert.equal(traitDmg(ctx)[0].opts.knock, 4);
});

test('savunma_durusu reduces damage taken while blocking and heals per block', () => {
  const { ctx, h, t } = setup('savunma_durusu'); h.hp = 500;
  fireTrait(ctx, h, 'onBlock', t, { dmg: 30 });
  assert.ok(h.buffs.some((b) => b.stat === 'dmgTaken' && Math.abs(b.value + 0.2) < 1e-9));
  assert.equal(h.hp, 520);
  fireTrait(ctx, h, 'onBlock', t, { dmg: 30 }); assert.equal(h.hp, 520, 'heal cd');
  h.buffs.length = 0; h.blocking = true; step(ctx, h, 0.1);
  assert.ok(h.buffs.some((b) => b.stat === 'dmgTaken'));
});

test('mukemmel_savusturma counter-blast on parry', () => {
  const { ctx, h, t } = setup('mukemmel_savusturma', 2);
  fireTrait(ctx, h, 'onParry', t);
  assert.equal(traitDmg(ctx).length, 2);
  assert.ok(Math.abs(traitDmg(ctx)[0].mult - 1.5) < 1e-9);
  assert.equal(ctx.calls.slow.length, 2);
  assert.ok(h.buffs.some((b) => b.stat === 'crit' && b.value === 30));
});

test('karsi_saldiri counters by chance, guaranteed after block/dodge', () => {
  const { ctx, h, t } = setup('karsi_saldiri');
  withRandom(0.99, () => fireTrait(ctx, h, 'onDamaged', t, { dmg: 50 }));
  assert.equal(traitDmg(ctx).length, 0);
  withRandom(0.1, () => fireTrait(ctx, h, 'onDamaged', t, { dmg: 50 }));
  assert.equal(traitDmg(ctx).length, 1); assert.ok(Math.abs(traitDmg(ctx)[0].mult - 0.8) < 1e-9);
  ctx.time += 2.1; fireTrait(ctx, h, 'onBlock', t, {});
  withRandom(0.99, () => fireTrait(ctx, h, 'onDamaged', t, { dmg: 50 }));
  assert.equal(traitDmg(ctx).length, 2, 'guaranteed after block');
});

test('hayalet_klon leaves a clone on dodge that bursts on expiry', () => {
  const { ctx, h, t } = setup('hayalet_klon');
  fireTrait(ctx, h, 'onDodge');
  assert.equal(ctx.calls.spawn.length, 1);
  assert.equal(ctx.calls.spawn[0].d.lifetime, 5);
  assert.equal(ctx.calls.spawn[0].d.summonKind, 'clone');
  fireTrait(ctx, h, 'onDodge'); assert.equal(ctx.calls.spawn.length, 1, 'cd 8 s');
  ctx.calls.spawn[0].s.pos.set(1, 0, 0);
  step(ctx, h, 5);
  assert.ok(traitDmg(ctx).some((c) => c.t === t && Math.abs(c.mult - 0.5) < 1e-9));
});

test('traitPower scales numbers; re-entrancy guard', () => {
  const { ctx, h, t } = setup('kombo_patlamasi', 1);
  h.traitPower = 2;
  for (let i = 0; i < 5; i++) hit(ctx, h, t);
  assert.ok(Math.abs(traitDmg(ctx)[0].mult - 2.4) < 1e-9);
  // a damage fn that fires onHit back (like battle.js might) must not loop
  const s2 = setup('gok_gurultusu', 1);
  const orig = s2.ctx.damage;
  s2.ctx.damage = (src, tg, m, o) => { const d = orig(src, tg, m, o); fireTrait(s2.ctx, src, 'onHit', tg, { dmg: d, kind: o.kind, trait: o.trait }); return d; };
  for (let i = 0; i < 30; i++) hit(s2.ctx, s2.h, s2.t);
  assert.equal(traitDmg(s2.ctx).length, 5, 'one strike per 6 real hits');
});
