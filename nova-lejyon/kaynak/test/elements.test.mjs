// elements.js tests — mock battle ctx (units, damage recorder, stun/slow/addBuff, fx recorder)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../src/combat/elements.js';

function mkUnit(id, side = 'enemy', x = 0, z = 0, extra = {}) {
  const tints = [];
  return {
    id, uid: id, side, kind: 'minion', alive: true, hp: 1e6, maxHp: 1e6, atk: 100, radius: 0.5, headY: 1.8,
    pos: { x, y: 0, z }, vel: { set() {} }, stunUntil: 0, busyUntil: 0, tint: null, buffs: [],
    rig: { height: 1.8, setTint(h) { tints.push(h); } }, tints, ...extra,
  };
}

function mkCtx(units, opts = {}) {
  const ctx = {
    time: 0, units, dmg: [], stuns: [], slows: [], buffs: [], texts: [], fxStatus: [], fxStops: [], rnd: 0,
    random() { return ctx.rnd; },
    damage(src, t, mult, o = {}) {
      ctx.dmg.push({ src, t, mult, o });
      if (ctx.onDamage) ctx.onDamage(src, t, mult, o);
      t.hp -= mult * 10; if (t.hp <= 0) t.alive = false; return mult * 10;
    },
    stun(u, s) { ctx.stuns.push({ u, s }); u.stunUntil = Math.max(u.stunUntil, ctx.time + s); },
    slow(u, f, s) { ctx.slows.push({ u, f, s }); },
    addBuff(u, b) { ctx.buffs.push({ u, ...b }); return b; },
    shake() {},
    fx: opts.noFx ? {} : {
      status(u, id) { ctx.fxStatus.push({ u, id }); return () => ctx.fxStops.push({ u, id }); },
      text(pos, s, c) { ctx.texts.push(s); },
      byKey() {}, ring() {}, burst() {}, lightning() { ctx.lightnings = (ctx.lightnings || 0) + 1; }, flash() {},
    },
  };
  return ctx;
}
function step(ctx, sec, dt = 1 / 60) { const n = Math.round(sec / dt); for (let i = 0; i < n; i++) { ctx.time += dt; E.updateStatuses(ctx, dt); } }
const dmgOf = (ctx, u, kind) => ctx.dmg.filter(d => d.t === u && (!kind || d.o.kind === kind));

test('16 elements with Turkish names, colors, icons; ELEMENT_OF_FX covers every FxKey', () => {
  assert.equal(E.ELEMENT_IDS.length, 16);
  for (const id of E.ELEMENT_IDS) {
    const el = E.ELEMENTS[id];
    assert.ok(el && el.name && /^#[0-9a-f]{6}$/i.test(el.color) && el.icon, id);
    if (el.status) assert.ok(E.STATUSES[el.status], id + ' status');
  }
  for (const k of ['lightning', 'fire', 'ice', 'energy', 'shadow', 'cosmic', 'nature', 'tech', 'water', 'sound', 'light', 'void', 'time', 'crystal', 'rope', 'chaos', 'physical'])
    assert.ok(E.ELEMENTS[E.ELEMENT_OF_FX[k]], k);
  assert.equal(E.elementOfFx('fire'), 'fire');
  assert.equal(E.elementName('ice'), 'Buz');
  for (const id of ['burn', 'chill', 'freeze', 'shock', 'wet', 'poison', 'bleed', 'mark', 'weaken', 'armorbreak', 'slow', 'stun', 'knockup', 'silence'])
    assert.ok(E.STATUSES[id]?.name, id);
  assert.ok(E.REACTIONS.length >= 12);
  assert.equal(new Set(E.REACTIONS.map(r => r.name)).size, E.REACTIONS.length);
});

test('burn: stacks to cap 5, ticks via ctx.damage(kind status, noHitstop, element), expires and stops fx', () => {
  const src = mkUnit('h', 'hero'), u = mkUnit('a'); const ctx = mkCtx([src, u]);
  const r = E.applyElement(ctx, src, u, 'fire', 1);
  assert.equal(r.status, 'burn'); assert.ok(E.hasStatus(u, 'burn'));
  assert.ok(u.statuses instanceof Map);
  assert.equal(ctx.fxStatus.filter(f => f.id === 'burn').length, 1);
  for (let i = 0; i < 9; i++) E.addStatus(ctx, u, 'burn', { src });
  assert.equal(E.statusStacks(u, 'burn'), 5);
  step(ctx, 1.05);
  const ticks = dmgOf(ctx, u, 'status');
  assert.equal(ticks.length, 2);
  assert.equal(ticks[0].o.noHitstop, true); assert.equal(ticks[0].o.element, 'fire'); assert.equal(ticks[0].src, src);
  assert.ok(Math.abs(ticks[0].mult - 0.045 * 5) < 1e-9);
  step(ctx, 4);
  assert.ok(!E.hasStatus(u, 'burn'));
  assert.equal(ctx.fxStops.filter(f => f.id === 'burn').length, 1);
});

test('chill: slows by stacks, 5 stacks → freeze (stun + tint even with fx), immunity window afterwards', () => {
  const u = mkUnit('a'); const ctx = mkCtx([u]);
  E.addStatus(ctx, u, 'chill', { stacks: 2 });
  assert.ok(Math.abs(E.statusMods(u).spd - 0.84) < 1e-9);
  assert.ok(ctx.slows.length >= 1 && ctx.slows.at(-1).f < 1);
  E.addStatus(ctx, u, 'chill', { stacks: 3 });
  assert.ok(!E.hasStatus(u, 'chill')); assert.ok(E.hasStatus(u, 'freeze'));
  assert.ok(ctx.stuns.some(s => s.u === u && s.s >= 2));
  assert.equal(E.statusMods(u).stunned, true); assert.equal(E.statusMods(u).silenced, true);
  assert.equal(u.tint, E.STATUSES.freeze.tint); assert.ok(u.tints.includes(E.STATUSES.freeze.tint));
  step(ctx, 2.1);
  assert.ok(!E.hasStatus(u, 'freeze')); assert.equal(u.tint, null);
  assert.equal(E.statusMods(u).stunned, false);
  E.addStatus(ctx, u, 'chill', { stacks: 5 }); // immune: no refreeze
  assert.ok(!E.hasStatus(u, 'freeze')); assert.equal(E.statusStacks(u, 'chill'), 4);
});

test('shock: periodic micro-stun + damage, chains to nearby wet ally of the target', () => {
  const src = mkUnit('h', 'hero'), a = mkUnit('a', 'enemy', 0, 0), b = mkUnit('b', 'enemy', 2, 0), far = mkUnit('c', 'enemy', 30, 0);
  const ctx = mkCtx([src, a, b, far]);
  E.addStatus(ctx, b, 'wet', {}); E.addStatus(ctx, far, 'wet', {});
  E.addStatus(ctx, a, 'shock', { src });
  step(ctx, 1.25);
  assert.ok(ctx.stuns.some(s => s.u === a && Math.abs(s.s - 0.15) < 1e-9));
  assert.ok(dmgOf(ctx, a, 'status').some(d => d.o.element === 'lightning'));
  assert.ok(E.hasStatus(b, 'shock'), 'chained to wet neighbour');
  assert.ok(!E.hasStatus(far, 'shock'));
  assert.ok(ctx.lightnings >= 1);
});

test('wet: slight slow, douses burn; poison stacks to 8 and ticks', () => {
  const u = mkUnit('a'); const ctx = mkCtx([u]);
  E.addStatus(ctx, u, 'burn', { stacks: 3 });
  E.addStatus(ctx, u, 'wet', {});
  assert.ok(!E.hasStatus(u, 'burn'));
  assert.ok(Math.abs(E.statusMods(u).spd - 0.92) < 1e-9);
  const v = mkUnit('b'); const c2 = mkCtx([v]);
  E.addStatus(c2, v, 'poison', { stacks: 20 });
  assert.equal(E.statusStacks(v, 'poison'), 8);
  step(c2, 1.02);
  const t = dmgOf(c2, v, 'status'); assert.equal(t.length, 1); assert.ok(Math.abs(t[0].mult - 0.24) < 1e-9);
  step(c2, 6); assert.ok(!E.hasStatus(v, 'poison'));
});

test('bleed: no damage standing still, damage per metre moved', () => {
  const u = mkUnit('a'); const ctx = mkCtx([u]);
  E.addStatus(ctx, u, 'bleed', { stacks: 2 });
  step(ctx, 1);
  assert.equal(dmgOf(ctx, u, 'status').length, 0);
  for (let i = 0; i < 30; i++) { u.pos.x += 0.1; ctx.time += 0.016; E.updateStatuses(ctx, 0.016); }
  const n = dmgOf(ctx, u, 'status').length;
  assert.ok(n >= 2 && n <= 3, 'got ' + n);
});

test('mark / weaken / armorbreak: statusMods + routed buffs, removal resets buff', () => {
  const u = mkUnit('a'); const ctx = mkCtx([u]);
  E.addStatus(ctx, u, 'mark', {}); E.addStatus(ctx, u, 'weaken', { stacks: 2 }); E.addStatus(ctx, u, 'armorbreak', { stacks: 9 });
  const m = E.statusMods(u);
  assert.ok(Math.abs(m.dmgTaken - 0.15) < 1e-9); assert.ok(Math.abs(m.atk + 0.2) < 1e-9); assert.ok(Math.abs(m.def + 0.45) < 1e-9);
  const last = (id) => ctx.buffs.filter(b => b.id === 'st_' + id).at(-1);
  assert.equal(last('weaken').stat, 'atk'); assert.ok(Math.abs(last('weaken').value + 0.2) < 1e-9);
  assert.equal(last('armorbreak').stat, 'def'); assert.equal(last('mark').stat, 'dmgTaken');
  step(ctx, 6.1);
  assert.equal(u.statuses.size, 0);
  assert.equal(last('weaken').value, 0); assert.equal(last('mark').value, 0);
  const z = E.statusMods(u); assert.equal(z.atk, 0); assert.equal(z.def, 0); assert.equal(z.dmgTaken, 0);
  // manual mode: no buff routing
  const v = mkUnit('b'); const c2 = mkCtx([v]); c2.statusModsManual = true;
  E.addStatus(c2, v, 'weaken', {}); assert.equal(c2.buffs.length, 0); assert.ok(E.statusMods(v).atk < 0);
});

test('slow / stun / silence / boss CC reduction', () => {
  const u = mkUnit('a'); const ctx = mkCtx([u]);
  E.addStatus(ctx, u, 'slow', { value: 0.5, time: 2 });
  assert.ok(Math.abs(E.statusMods(u).spd - 0.5) < 1e-9);
  step(ctx, 0.5); assert.ok(ctx.slows.some(s => s.u === u && Math.abs(s.f - 0.5) < 1e-9));
  E.addStatus(ctx, u, 'stun', { time: 1 });
  assert.ok(ctx.stuns.some(s => s.u === u && s.s === 1)); assert.ok(E.statusMods(u).stunned);
  E.addStatus(ctx, u, 'silence', { time: 3 });
  assert.equal(u.silenced, true); assert.equal(E.statusMods(u).silenced, true);
  step(ctx, 3.2);
  assert.equal(u.silenced, false); assert.equal(E.statusMods(u).silenced, false); assert.equal(E.statusMods(u).spd, 1);
  const boss = mkUnit('b', 'enemy', 0, 0, { kind: 'boss' }); const c2 = mkCtx([boss]);
  const e = E.addStatus(c2, boss, 'silence', { time: 4 }); assert.equal(e.time, 2);
});

test('knockup: uses unit.mover.launch, ctx.mover.launch(unit,h), else own arc on pos.y', () => {
  const launched = [];
  const u = mkUnit('a', 'enemy', 0, 0, { mover: { launch(h) { launched.push(h); } } }); const ctx = mkCtx([u]);
  E.addStatus(ctx, u, 'knockup', { height: 3 });
  assert.deepEqual(launched, [3]); assert.ok(E.statusMods(u).stunned);
  const v = mkUnit('b'); const c2 = mkCtx([v]); const calls = []; c2.mover = { launch(unit, h) { calls.push([unit, h]); } };
  E.addStatus(c2, v, 'knockup', {}); assert.equal(calls[0][0], v);
  const w = mkUnit('c'); const c3 = mkCtx([w]);
  E.addStatus(c3, w, 'knockup', { height: 2.4 });
  assert.ok(w.vy > 0);
  step(c3, 0.3); assert.ok(w.pos.y > 1, 'airborne ' + w.pos.y);
  step(c3, 0.8); assert.equal(w.pos.y, 0); assert.ok(!E.hasStatus(w, 'knockup'));
});

test('fallback tint when fx.status is missing; clearStatuses restores and stops visuals', () => {
  const u = mkUnit('a'); u.tint = '#123456'; const ctx = mkCtx([u], { noFx: true });
  E.addStatus(ctx, u, 'poison', {}); assert.equal(u.tint, E.STATUSES.poison.tint);
  E.addStatus(ctx, u, 'burn', {}); assert.equal(u.tint, E.STATUSES.burn.tint); // higher priority
  E.clearStatuses(u, ctx);
  assert.equal(u.tint, '#123456'); assert.equal(u.statuses.size, 0);
  const v = mkUnit('b'); const c2 = mkCtx([v]);
  E.addStatus(c2, v, 'burn', {}); E.addStatus(c2, v, 'shock', {});
  assert.equal(v.tint, null, 'fx.status present → no tint for burn');
  E.clearStatuses(v);
  assert.equal(c2.fxStops.length, 2);
  // dead units get cleared by update
  const w = mkUnit('c'); const c3 = mkCtx([w]); E.addStatus(c3, w, 'burn', {}); w.alive = false; step(c3, 0.1); assert.equal(w.statuses.size, 0);
});

// ---- reactions: [id, setup(ctx, src, target, near), element, power, check]
const RX = [
  ['elektrosok', (c, s, t) => E.addStatus(c, t, 'wet', {}), 'lightning', 1, (c, s, t, n) => { assert.ok(c.stuns.some(x => x.u === t && x.s >= 1.2)); assert.ok(c.stuns.some(x => x.u === n)); assert.ok(!E.hasStatus(t, 'wet')); }],
  ['parcalanma', (c, s, t) => E.addStatus(c, t, 'freeze', {}), 'physical', 1.6, (c, s, t) => { assert.ok(!E.hasStatus(t, 'freeze')); assert.ok(dmgOf(c, t, 'reaction').some(d => Math.abs(d.mult - 2.2 * 1.6) < 1e-9)); }],
  ['buhar', (c, s, t) => E.addStatus(c, t, 'chill', { stacks: 2 }), 'fire', 1, (c, s, t, n) => { assert.ok(!E.hasStatus(t, 'chill') && !E.hasStatus(t, 'burn')); assert.ok(dmgOf(c, n, 'reaction').length === 1); }],
  ['orman_yangini', (c, s, t) => { E.applyElement(c, s, t, 'nature'); c.time += 0.5; }, 'fire', 1, (c, s, t, n) => { assert.equal(E.statusStacks(n, 'burn'), 2); assert.ok(E.hasStatus(t, 'burn')); }],
  ['yokolus', (c, s, t) => { E.applyElement(c, s, t, 'light'); c.time += 0.5; }, 'void', 1, (c, s, t) => { assert.ok(dmgOf(c, t, 'reaction').some(d => d.mult === 1.8)); assert.ok(!E.hasStatus(t, 'mark')); }],
  ['zehir_alevi', (c, s, t) => E.addStatus(c, t, 'poison', { stacks: 3 }), 'fire', 1, (c, s, t, n) => { assert.ok(!E.hasStatus(t, 'poison')); assert.ok(E.hasStatus(n, 'burn')); }],
  ['asiri_yuk', (c, s, t) => E.addStatus(c, t, 'shock', {}), 'tech', 1, (c, s, t, n) => { assert.ok(E.hasStatus(t, 'silence')); assert.ok(E.hasStatus(n, 'silence')); }],
  ['kara_yildiz', (c, s, t) => { E.applyElement(c, s, t, 'void'); c.time += 0.5; }, 'cosmic', 1, (c, s, t, n) => { assert.ok(n.pos.x < 2.5, 'pulled ' + n.pos.x); assert.ok(E.statusStacks(n, 'armorbreak') >= 2); }],
  ['rezonans', (c, s, t) => { E.applyElement(c, s, t, 'crystal'); c.time += 0.5; }, 'sound', 1, (c, s, t, n) => { assert.ok(E.hasStatus(n, 'stun')); assert.ok(E.hasStatus(t, 'armorbreak')); }],
  ['super_iletken', (c, s, t) => E.addStatus(c, t, 'chill', {}), 'lightning', 1, (c, s, t) => { assert.equal(E.statusStacks(t, 'armorbreak'), 3); }],
  ['anlik_donma', (c, s, t) => E.addStatus(c, t, 'wet', {}), 'ice', 1, (c, s, t) => { assert.ok(E.hasStatus(t, 'freeze')); assert.ok(!E.hasStatus(t, 'wet')); }],
  ['tutulma', (c, s, t) => { E.applyElement(c, s, t, 'light'); c.time += 0.5; }, 'shadow', 1, (c, s, t) => { assert.ok(E.hasStatus(t, 'silence')); assert.equal(E.statusStacks(t, 'weaken'), 2); }],
  ['gunes_patlamasi', (c, s, t) => { E.applyElement(c, s, t, 'light'); c.time += 0.5; }, 'fire', 1, (c, s, t, n) => { assert.ok(E.hasStatus(n, 'mark')); }],
  ['toksik_bataklik', (c, s, t) => E.addStatus(c, t, 'wet', {}), 'poison', 1, (c, s, t, n) => { assert.ok(E.statusStacks(n, 'poison') >= 3); assert.ok(E.hasStatus(n, 'slow')); }],
  ['zaman_kirigi', (c, s, t) => { E.applyElement(c, s, t, 'time'); E.addStatus(c, t, 'weaken', { time: 3 }); c.time += 0.5; }, 'fire', 1, (c, s, t) => { assert.ok(t.statuses.get('weaken').time > 4.5); assert.ok(Math.abs(E.statusMods(t).spd - 0.4) < 1e-9); }],
  ['kaos_dalgasi', (c, s, t) => E.addStatus(c, t, 'weaken', {}), 'chaos', 1, (c, s, t, n) => { assert.ok(n.statuses && n.statuses.size >= 1); }],
];

test('every reaction triggers with Turkish name text, logs, and applies its extra effect', () => {
  assert.equal(RX.length, E.REACTIONS.length, 'test covers every reaction');
  E.clearReactionLog();
  for (const [id, setup, el, pw, check] of RX) {
    const s = mkUnit('h', 'hero', 0, -3), t = mkUnit('t', 'enemy', 0, 0), n = mkUnit('n', 'enemy', 2.5, 0);
    const c = mkCtx([s, t, n]); c.time = 10;
    const infos = []; c.onReaction = (i) => infos.push(i);
    setup(c, s, t, n);
    const r = E.applyElement(c, s, t, el, pw);
    assert.equal(r.reaction, id, `expected ${id}, got ${r.reaction}`);
    assert.equal(E.reactionLog.at(-1).id, id);
    assert.equal(infos[0]?.id, id);
    const rx = E.REACTION_BY_ID[id];
    assert.ok(c.texts.includes(rx.name + '!'), id + ' text');
    check(c, s, t, n);
  }
  assert.ok(new Set(E.reactionLog.map(r => r.id)).size >= 16);
});

test('reaction cooldown, chaos random status, re-entry guard from ctx.damage', () => {
  const s = mkUnit('h', 'hero'), t = mkUnit('t'); const c = mkCtx([s, t]);
  E.addStatus(c, t, 'wet', {});
  assert.equal(E.applyElement(c, s, t, 'lightning').reaction, 'elektrosok');
  E.addStatus(c, t, 'wet', {});
  assert.equal(E.applyElement(c, s, t, 'lightning').reaction, null, 'cooldown 0.4s');
  const u = mkUnit('u'); const c2 = mkCtx([s, u]); c2.rnd = 0.99;
  const r = E.applyElement(c2, s, u, 'chaos'); assert.ok(r.status === null); // 0.99 >= chance
  c2.rnd = 0.1; const r2 = E.applyElement(c2, s, u, 'chaos'); assert.ok(E.STATUSES[r2.status]);
  // battle calling applyElement from inside damage must not recurse
  const v = mkUnit('v'); const c3 = mkCtx([s, v]); let inner = null;
  c3.onDamage = (src, tg, m, o) => { inner = E.applyElement(c3, src, tg, 'fire'); };
  E.addStatus(c3, v, 'burn', { src: s }); step(c3, 0.55);
  assert.ok(inner && inner.status === null && inner.reaction === null);
  assert.equal(E.statusStacks(v, 'burn'), 1);
  // unknown element / dead target are no-ops
  assert.deepEqual(E.applyElement(c3, s, v, 'banana'), { reaction: null, status: null });
  v.alive = false; assert.equal(E.addStatus(c3, v, 'burn', {}), null);
  // applySkillStatus
  const w = mkUnit('w'); const c4 = mkCtx([s, w]);
  E.applySkillStatus(c4, s, w, { element: 'ice', status: { id: 'mark', chance: 1, time: 2 } });
  assert.ok(E.hasStatus(w, 'chill') && E.hasStatus(w, 'mark'));
});

test('perf: 25 units × 5 statuses, 600 frames stays cheap', () => {
  const us = []; for (let i = 0; i < 25; i++) us.push(mkUnit('u' + i, i % 2 ? 'enemy' : 'hero', i, 0));
  const c = mkCtx(us);
  const t0 = performance.now();
  for (let f = 0; f < 600; f++) {
    if (f % 60 === 0) for (const u of us) for (const id of ['burn', 'chill', 'poison', 'bleed', 'weaken']) E.addStatus(c, u, id, { time: 30 });
    c.time += 1 / 60; E.updateStatuses(c, 1 / 60);
    for (const u of us) E.statusMods(u);
  }
  const ms = performance.now() - t0;
  assert.ok(ms < 400, 'took ' + ms.toFixed(1) + 'ms');
});
