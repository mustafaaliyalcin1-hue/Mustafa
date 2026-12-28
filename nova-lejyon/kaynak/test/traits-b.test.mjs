// node --test test/traits-b.test.mjs — traits 31-60 (src/combat/traits2.js) against a mock ctx
import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { TRAITS2, TRAIT_IDS2 } from '../src/combat/traits2.js';

const EXPECTED = ['girdap_cekim', 'elektrik_alani', 'ates_izi', 'buz_izi', 'yildiz_tozu', 'bosluk_yarasi', 'kutsal_isik', 'ruh_emme', 'demir_irade', 'son_nefes',
  'avci_isareti', 'cifte_vurus', 'yankili_yetenek', 'mermi_yagmuru', 'drone_destek', 'taret_kurucu', 'sifaci_ruh', 'kalkan_paylasimi', 'hiz_rüzgari', 'yercekimi_ezme',
  'portal_kacis', 'ikinci_sans', 'ofkeli_ulti', 'sessizlestirici', 'mana_seli', 'cikis_saldirisi', 'giris_patlamasi', 'sert_deri', 'geri_tepme', 'kaos_zarı'];
const HOOKS = ['onHit', 'onCrit', 'onKill', 'onDodge', 'onBlock', 'onParry', 'onSkill', 'onUlt', 'onDamaged', 'onLowHp', 'onSwitchIn', 'tick'];

let uidN = 0;
function unit(side, x, z, o = {}) {
  const root = new THREE.Group(); root.position.set(x, 0, z);
  return {
    id: o.id || side, uid: ++uidN, side, kind: o.kind || (side === 'hero' ? 'hero' : 'minion'),
    rig: { root, height: 1.8, setTint() {} }, anim: { plays: [], play(n) { this.plays.push(n); } },
    get pos() { return root.position; }, get facing() { return root.rotation.y; }, set facing(v) { root.rotation.y = v; },
    hp: o.hp ?? 1000, maxHp: o.maxHp ?? o.hp ?? 1000, atk: 100, crit: 0, spd: 6, shield: 0, buffs: [], cds: o.cds || [5, 5, 5, 20],
    state: 'idle', busyUntil: 0, invulnUntil: 0, stunUntil: 0, radius: 0.5, alive: true, headY: 1.8, benched: false,
  };
}
function mockCtx() {
  const log = { dmg: [], heal: [], buffs: [], stun: [], slow: [], proj: [], spawn: [], fx: [], removed: [] };
  const ctx = {
    THREE, time: 0, units: [], log, arena: { bounds: { radius: 25 } },
    fx: new Proxy({}, { get: (_, k) => (...a) => { log.fx.push(k); return { remove() {} }; } }),
    audio: { play() {} },
    damage(src, t, mult = 1, opts = {}) {
      if (!t || !t.alive) return 0;
      const d = Math.round((src ? src.atk : 100) * mult);
      t.hp -= d; log.dmg.push({ src, t, mult, opts, d });
      if (t.hp <= 0) { t.hp = 0; t.alive = false; t._deadAt = ctx.time; }
      return d;
    },
    heal(u, a) { const v = a <= 1 ? a * u.maxHp : a; const h = Math.min(v, u.maxHp - u.hp); u.hp += h; log.heal.push({ u, a: h }); return h; },
    addBuff(u, b) { const i = u.buffs.findIndex(x => x.id === b.id && x.stat === b.stat); if (i >= 0) u.buffs.splice(i, 1); const nb = { ...b }; u.buffs.push(nb); log.buffs.push({ u, b: nb }); if (b.stat === 'shield') u.shield += b.value <= 1.5 ? b.value * u.maxHp : b.value; return nb; },
    stun(u, s) { log.stun.push({ u, s }); }, slow(u, f, s) { log.slow.push({ u, f, s }); },
    inRadius(c, r, side) { return ctx.units.filter(u => u.alive && !u.benched && (!side || u.side === side) && Math.hypot(u.pos.x - c.x, u.pos.z - c.z) <= r + u.radius); },
    enemiesOf(u) { return ctx.units.filter(x => x.alive && x.side !== u.side); },
    nearest(u, maxD = Infinity) { let b = null, bd = maxD; for (const x of ctx.units) { if (x.side === u.side || !x.alive) continue; const d = Math.hypot(x.pos.x - u.pos.x, x.pos.z - u.pos.z); if (d <= bd) { bd = d; b = x; } } return b; },
    spawnProjectile(o) { log.proj.push(o); const t = ctx.nearest(o.src, o.range || 16); if (t && o.onHit) o.onHit(t, {}); return { kill() {} }; },
    spawnUnit(d, side, pos) { const s = unit(side, pos?.x || 0, pos?.z || 0, { kind: 'summon' }); s.def = d; s.summonKind = d.summonKind; ctx.units.push(s); log.spawn.push(s); return s; },
    removeUnit(u) { u.alive = false; log.removed.push(u); },
    shake() {},
  };
  return ctx;
}
function setup(n = 3, opts = {}) {
  const ctx = mockCtx();
  const h = unit('hero', 0, 0, opts.hero);
  ctx.units.push(h);
  const foes = [];
  for (let i = 0; i < n; i++) { const e = unit('enemy', 1.5 + i * 0.8, 1 + i * 0.5, { hp: 100000 }); ctx.units.push(e); foes.push(e); }
  ctx.player = h;
  return { ctx, h, foes };
}
const H = (id) => TRAITS2[id].hooks;
const dmgTo = (ctx, t) => ctx.log.dmg.filter(x => x.t === t).reduce((a, b) => a + b.d, 0);
const totalDmg = (ctx) => ctx.log.dmg.reduce((a, b) => a + b.d, 0);
function withRandom(v, fn) { const r = Math.random; Math.random = () => v; try { return fn(); } finally { Math.random = r; } }
function run(ctx, u, id, sec, step = 0.05, move) { for (let t = 0; t < sec; t += step) { ctx.time += step; if (move) move(step); H(id).tick?.(ctx, u, step); } }

test('exports exactly the last 30 TRAIT_IDS with name/desc/hooks', () => {
  assert.deepEqual(TRAIT_IDS2, EXPECTED);
  assert.deepEqual(Object.keys(TRAITS2).sort(), [...EXPECTED].sort());
  const names = new Set();
  for (const id of EXPECTED) {
    const t = TRAITS2[id];
    assert.equal(t.id, id);
    assert.ok(t.name && t.name.length > 2, id + ' name');
    assert.ok(!names.has(t.name), 'duplicate name ' + t.name); names.add(t.name);
    assert.match(t.desc, /\d/, id + ' desc must state numbers');
    assert.ok(t.desc.length > 40, id + ' desc too short');
    assert.ok(Object.keys(t.hooks).length >= 1);
    for (const k of Object.keys(t.hooks)) { assert.ok(HOOKS.includes(k), id + ' unknown hook ' + k); assert.equal(typeof t.hooks[k], 'function'); }
  }
});

test('every hook survives an empty ctx and missing args (never throws)', () => {
  for (const id of EXPECTED) for (const [k, fn] of Object.entries(TRAITS2[id].hooks)) {
    const u = unit('hero', 0, 0);
    assert.doesNotThrow(() => fn({}, u, null, null), id + '.' + k);
    assert.doesNotThrow(() => fn({ time: 3 }, u, unit('enemy', 1, 1), { dmg: 500, kind: 'basic' }, 0.016), id + '.' + k);
  }
});

test('girdap_cekim pulls and damages on skill, bigger on ult, has icd', () => {
  const { ctx, h, foes } = setup(2);
  foes[0].pos.set(6, 0, 0);
  H('girdap_cekim').onSkill(ctx, h, { id: 's' });
  assert.ok(foes[0].pos.x < 6 - 2, 'pulled 2.5m: ' + foes[0].pos.x);
  assert.ok(dmgTo(ctx, foes[0]) === 60);
  H('girdap_cekim').onSkill(ctx, h, { id: 's' });
  assert.equal(dmgTo(ctx, foes[0]), 60, 'icd 6s');
  H('girdap_cekim').onUlt(ctx, h, { ult: true });
  assert.equal(dmgTo(ctx, foes[0]), 160);
});

test('elektrik_alani pulses every 1.5s', () => {
  const { ctx, h, foes } = setup(2);
  run(ctx, h, 'elektrik_alani', 3.1);
  assert.equal(ctx.log.dmg.filter(x => x.t === foes[0]).length, 3); // t≈0.05, 1.55, 3.05
  assert.ok(ctx.log.dmg.every(x => x.mult === 0.25 && x.opts.trait));
});

for (const id of ['ates_izi', 'buz_izi']) {
  test(id + ' leaves patches while moving that hurt enemies standing on them', () => {
    const { ctx, h, foes } = setup(1);
    foes[0].pos.set(3, 0, 0);
    run(ctx, h, id, 1.2, 0.05, (dt) => { h.pos.x = Math.min(4, h.pos.x + 6 * dt); });
    assert.ok(h.traitState[id].p.some(p => p.until > ctx.time), 'patch alive');
    h.pos.set(-20, 0, 0);       // leave; enemy stays on the trail
    const before = dmgTo(ctx, foes[0]);
    run(ctx, h, id, 1.6);
    assert.ok(dmgTo(ctx, foes[0]) > before, 'trail damage');
    if (id === 'buz_izi') assert.ok(ctx.log.slow.length > 0);
    run(ctx, h, id, 5);
    const after = dmgTo(ctx, foes[0]);
    run(ctx, h, id, 1);
    assert.equal(dmgTo(ctx, foes[0]), after, 'patches expire');
  });
}

test('yildiz_tozu: 25% basic-hit shard, none from trait damage; ult 5 shards', () => {
  const { ctx, h, foes } = setup(2);
  withRandom(0.1, () => H('yildiz_tozu').onHit(ctx, h, foes[0], { kind: 'basic', dmg: 100 }));
  assert.equal(ctx.log.proj.length, 1); assert.equal(dmgTo(ctx, foes[0]), 50);
  ctx.time += 2;
  withRandom(0.1, () => H('yildiz_tozu').onHit(ctx, h, foes[0], { kind: 'trait', trait: true }));
  withRandom(0.9, () => H('yildiz_tozu').onHit(ctx, h, foes[0], { kind: 'basic' }));
  assert.equal(ctx.log.proj.length, 1);
  H('yildiz_tozu').onUlt(ctx, h, { ult: true });
  assert.equal(ctx.log.proj.length, 6);
});

test('bosluk_yarasi stacks dmgTaken up to 4 × 8%', () => {
  const { ctx, foes, h } = setup(1);
  for (let i = 0; i < 6; i++) { ctx.time += 0.5; H('bosluk_yarasi').onCrit(ctx, h, foes[0], { crit: true }); }
  const b = foes[0].buffs.find(x => x.id === 'bosluk_yarasi');
  assert.ok(Math.abs(b.value - 0.32) < 1e-9 && b.stat === 'dmgTaken');
  ctx.time += 6; H('bosluk_yarasi').onCrit(ctx, h, foes[0], {});
  assert.ok(Math.abs(foes[0].buffs.find(x => x.id === 'bosluk_yarasi').value - 0.08) < 1e-9, 'expired → restart at 1');
});

test('kutsal_isik pillar damages nearest and heals 4%', () => {
  const { ctx, h, foes } = setup(1); h.hp = 500;
  H('kutsal_isik').onSkill(ctx, h, {});
  assert.equal(dmgTo(ctx, foes[0]), 120); assert.equal(h.hp, 540);
  H('kutsal_isik').onSkill(ctx, h, {}); assert.equal(dmgTo(ctx, foes[0]), 120, 'icd');
});

test('ruh_emme heals and stacks atk to 25%', () => {
  const { ctx, h, foes } = setup(1); h.hp = 100;
  for (let i = 0; i < 7; i++) H('ruh_emme').onKill(ctx, h, foes[0]);
  assert.equal(h.hp, 100 + 7 * 60);
  assert.ok(Math.abs(h.buffs.find(b => b.id === 'ruh_emme').value - 0.25) < 1e-9);
});

test('demir_irade: def stacks, shield at 10', () => {
  const { ctx, h, foes } = setup(1);
  for (let i = 0; i < 10; i++) { ctx.time += 0.2; H('demir_irade').onDamaged(ctx, h, foes[0], { dmg: 30 }); }
  assert.ok(h.shield >= 120, 'shield 12%: ' + h.shield);
  assert.equal(h.traitState.demir_irade.stacks, 0);
});

test('son_nefes triggers once below 25%', () => {
  const { ctx, h } = setup(0); h.hp = 200;
  H('son_nefes').onLowHp(ctx, h);
  assert.equal(h.hp, 400); assert.ok(h.invulnUntil >= 2.5);
  h.hp = 100; H('son_nefes').tick(ctx, h, 0.016); assert.equal(h.hp, 100, 'once per battle');
});

test('avci_isareti marks, refunds cds on marked kill', () => {
  const { ctx, h, foes } = setup(2); h.cds = [5, 5, 5, 20];
  H('avci_isareti').onHit(ctx, h, foes[0], { kind: 'basic' });
  assert.equal(foes[0].buffs.find(b => b.id === 'avci_isareti').value, 0.2);
  ctx.time += 2; H('avci_isareti').onHit(ctx, h, foes[1], { kind: 'basic' });
  assert.ok(!foes[1].buffs.length, 'only one mark at a time');
  H('avci_isareti').onKill(ctx, h, foes[1]); assert.deepEqual(h.cds, [5, 5, 5, 20]);
  H('avci_isareti').onKill(ctx, h, foes[0]); assert.deepEqual(h.cds, [3, 3, 3, 19]);
});

test('cifte_vurus extra 0.5x hit on proc, not on skill/trait damage', () => {
  const { ctx, h, foes } = setup(1);
  withRandom(0.05, () => { H('cifte_vurus').onHit(ctx, h, foes[0], { kind: 'skill' }); H('cifte_vurus').onHit(ctx, h, foes[0], { kind: 'basic' }); });
  assert.equal(dmgTo(ctx, foes[0]), 50);
});

test('yankili_yetenek echo after 0.8s (queue fallback and ctx.after)', () => {
  const { ctx, h, foes } = setup(1);
  H('yankili_yetenek').onSkill(ctx, h, {});
  assert.equal(dmgTo(ctx, foes[0]), 0);
  run(ctx, h, 'yankili_yetenek', 1);
  assert.equal(dmgTo(ctx, foes[0]), 80);
  const timers = []; ctx.after = (s, fn) => timers.push(fn);
  H('yankili_yetenek').onUlt(ctx, h, { ult: true }); timers.forEach(f => f());
  assert.equal(dmgTo(ctx, foes[0]), 200);
});

test('mermi_yagmuru: 3 bullets every 6th basic hit, 12-ring on ult', () => {
  const { ctx, h, foes } = setup(2);
  for (let i = 0; i < 12; i++) H('mermi_yagmuru').onHit(ctx, h, foes[0], { kind: 'basic' });
  assert.equal(ctx.log.proj.length, 6);
  H('mermi_yagmuru').onUlt(ctx, h, { ult: true });
  assert.equal(ctx.log.proj.length, 18);
});

test('drone_destek spawns a drone, respawns after it dies + 20s; virtual drone fallback', () => {
  const { ctx, h, foes } = setup(1);
  H('drone_destek').onSwitchIn(ctx, h);
  assert.equal(ctx.log.spawn.length, 1); assert.equal(ctx.log.spawn[0].summonKind, 'drone');
  run(ctx, h, 'drone_destek', 1); assert.equal(ctx.log.spawn.length, 1);
  ctx.log.spawn[0].alive = false;
  run(ctx, h, 'drone_destek', 21); assert.equal(ctx.log.spawn.length, 2);
  // no spawnUnit → virtual drone shoots
  const s2 = setup(1); delete s2.ctx.spawnUnit;
  H('drone_destek').onSwitchIn(s2.ctx, s2.h);
  run(s2.ctx, s2.h, 'drone_destek', 3.2);
  assert.ok(dmgTo(s2.ctx, s2.foes[0]) >= 60, 'virtual drone dmg ' + dmgTo(s2.ctx, s2.foes[0]));
});

test('taret_kurucu builds turrets (max 2) with icd', () => {
  const { ctx, h } = setup(1);
  for (let i = 0; i < 3; i++) { H('taret_kurucu').onSkill(ctx, h, {}); ctx.time += 12.1; }
  assert.equal(ctx.log.spawn.length, 3); assert.equal(ctx.log.removed.length, 1);
  assert.ok(ctx.log.spawn.every(s => s.def.stationary && s.summonKind === 'turret'));
  H('taret_kurucu').onSkill(ctx, h, {}); ctx.time += 1; H('taret_kurucu').onSkill(ctx, h, {});
  assert.equal(ctx.log.spawn.length, 4, 'icd 12s');
});

test('sifaci_ruh heals most wounded ally every 5s', () => {
  const { ctx, h } = setup(0);
  const ally = unit('hero', 3, 0); ally.hp = 300; ctx.units.push(ally); h.hp = 900;
  run(ctx, h, 'sifaci_ruh', 5.2);
  assert.equal(ally.hp, 400); assert.equal(h.hp, 900);
});

test('kalkan_paylasimi shields nearby allies with 8% of own maxHp', () => {
  const { ctx, h } = setup(0);
  const ally = unit('hero', 3, 0, { hp: 5000 }); const far = unit('hero', 30, 0); ctx.units.push(ally, far);
  H('kalkan_paylasimi').onSkill(ctx, h, {});
  assert.equal(ally.shield, 80); assert.equal(h.shield, 80); assert.equal(far.shield, 0);
});

test('hiz_rüzgari buffs on dodge and kill', () => {
  const { ctx, h } = setup(0);
  H('hiz_rüzgari').onDodge(ctx, h); H('hiz_rüzgari').onKill(ctx, h, null);
  const ids = h.buffs.map(b => b.id).sort();
  assert.deepEqual(ids, ['hiz_ruzgari_atk', 'hiz_ruzgari_kill', 'hiz_ruzgari_spd']);
});

test('yercekimi_ezme on heavy hits and ult', () => {
  const { ctx, h, foes } = setup(2);
  H('yercekimi_ezme').onHit(ctx, h, foes[0], { kind: 'basic', mult: 1 });
  assert.equal(totalDmg(ctx), 0);
  H('yercekimi_ezme').onHit(ctx, h, foes[0], { kind: 'heavy', mult: 2.5 });
  assert.ok(dmgTo(ctx, foes[0]) === 70 && ctx.log.slow.length === 2);
  H('yercekimi_ezme').onUlt(ctx, h, { ult: true });
  assert.equal(dmgTo(ctx, foes[0]), 190);
});

test('portal_kacis teleports away on big hit, leaves damaging portal', () => {
  const { ctx, h, foes } = setup(1);
  foes[0].pos.set(1, 0, 0);
  H('portal_kacis').onDamaged(ctx, h, foes[0], { dmg: 50 });
  assert.equal(h.pos.x, 0, 'small hit: nothing');
  H('portal_kacis').onDamaged(ctx, h, foes[0], { dmg: 150 });
  assert.ok(Math.abs(h.pos.x + 6) < 1e-6, 'moved 6m away: ' + h.pos.x);
  assert.ok(h.invulnUntil >= 0.8); assert.equal(dmgTo(ctx, foes[0]), 60);
});

test('ikinci_sans revives once at 35%', () => {
  const { ctx, h, foes } = setup(1);
  ctx.damage(foes[0], h, 100);
  assert.equal(h.alive, false);
  H('ikinci_sans').onDamaged(ctx, h, foes[0], { dmg: 10000 });
  assert.equal(h.alive, true); assert.equal(h.hp, 350); assert.ok(h.invulnUntil >= 2);
  ctx.damage(foes[0], h, 100); H('ikinci_sans').tick(ctx, h, 0.016);
  assert.equal(h.alive, false, 'once');
});

test('ofkeli_ulti charges ult on damage and buffs atk on ult', () => {
  const { ctx, h, foes } = setup(1);
  for (let i = 0; i < 4; i++) { ctx.time += 0.6; H('ofkeli_ulti').onDamaged(ctx, h, foes[0], { dmg: 10 }); }
  assert.ok(Math.abs(h.cds[3] - 18.4) < 1e-9);
  H('ofkeli_ulti').onUlt(ctx, h, {}); assert.equal(h.buffs.find(b => b.id === 'ofkeli_ulti').value, 0.3);
});

test('sessizlestirici locks enemy skill cooldowns', () => {
  const { ctx, h, foes } = setup(1); foes[0].cds = [0, 0, 0, 0];
  withRandom(0.05, () => H('sessizlestirici').onHit(ctx, h, foes[0], { kind: 'basic' }));
  assert.deepEqual(foes[0].cds, [2.5, 2.5, 2.5, 2.5]);
  assert.ok(foes[0].statuses?.has?.('silence') ?? true);
});

test('mana_seli reduces cooldowns per hit with icd', () => {
  const { ctx, h, foes } = setup(1);
  H('mana_seli').onHit(ctx, h, foes[0], {}); H('mana_seli').onHit(ctx, h, foes[0], {});
  assert.deepEqual(h.cds, [4.75, 4.75, 4.75, 19.9]);
});

test('cikis_saldirisi: dodge afterimage and switch-out blast', () => {
  const { ctx, h, foes } = setup(1);
  H('cikis_saldirisi').onDodge(ctx, h);
  run(ctx, h, 'cikis_saldirisi', 0.7);
  assert.equal(dmgTo(ctx, foes[0]), 90);
  h.benched = true; ctx.time += 6; H('cikis_saldirisi').tick(ctx, h, 0.016);
  assert.equal(dmgTo(ctx, foes[0]), 210);
});

test('giris_patlamasi blasts, knocks and stuns on switch-in', () => {
  const { ctx, h, foes } = setup(2);
  H('giris_patlamasi').onSwitchIn(ctx, h);
  assert.equal(dmgTo(ctx, foes[0]), 150);
  assert.ok(ctx.log.dmg.every(x => x.opts.knock === 4 && x.opts.stun === 0.6));
  H('giris_patlamasi').onSwitchIn(ctx, h); assert.equal(dmgTo(ctx, foes[0]), 150, 'icd');
});

test('sert_deri: permanent def buff and big-hit refund', () => {
  const { ctx, h, foes } = setup(1);
  H('sert_deri').tick(ctx, h, 0.016); H('sert_deri').tick(ctx, h, 0.016);
  assert.equal(h.buffs.filter(b => b.id === 'sert_deri').length, 1);
  h.hp = 500; H('sert_deri').onDamaged(ctx, h, foes[0], { dmg: 300 });
  assert.equal(h.hp, 580); // (300-100)*0.4
});

test('geri_tepme retaliates on melee attackers only', () => {
  const { ctx, h, foes } = setup(1);
  foes[0].pos.set(10, 0, 0); H('geri_tepme').onDamaged(ctx, h, foes[0], { dmg: 10 });
  assert.equal(totalDmg(ctx), 0);
  foes[0].pos.set(2, 0, 0); H('geri_tepme').onDamaged(ctx, h, foes[0], { dmg: 10 });
  assert.equal(dmgTo(ctx, foes[0]), 35); assert.equal(ctx.log.dmg[0].opts.knock, 6);
});

test('kaos_zarı: all 6 faces do something', () => {
  for (let face = 1; face <= 6; face++) {
    const { ctx, h } = setup(2); h.hp = 500;
    withRandom((face - 1) / 6 + 0.01, () => H('kaos_zarı').onSkill(ctx, h, {}));
    assert.equal(h.traitState['kaos_zarı'].last, face);
    const did = { 1: h.hp > 500, 2: h.buffs.some(b => b.stat === 'atk'), 3: ctx.log.dmg.length === 2, 4: h.shield > 0, 5: ctx.log.stun.length === 2, 6: h.buffs.some(b => b.stat === 'crit') }[face];
    assert.ok(did, 'face ' + face);
  }
});

test('no infinite proc chain: trait damage from inside an onHit loop does not re-trigger', () => {
  const { ctx, h, foes } = setup(1);
  // ctx.damage that fires onHit hooks of all proc traits (like traits.js would)
  const inner = ctx.damage;
  let calls = 0;
  ctx.damage = (s, t, m, o) => { calls++; const d = inner(s, t, m, o); for (const id of ['cifte_vurus', 'yildiz_tozu', 'mermi_yagmuru', 'mana_seli', 'sessizlestirici', 'avci_isareti', 'yercekimi_ezme']) H(id).onHit(ctx, s, t, { kind: o?.kind || 'basic', trait: o?.trait, dmg: d, mult: m }); return d; };
  withRandom(0.01, () => { for (let i = 0; i < 20; i++) { ctx.time += 1; ctx.damage(h, foes[0], 1, { kind: 'basic' }); } });
  assert.ok(calls < 200, 'bounded: ' + calls);
});
