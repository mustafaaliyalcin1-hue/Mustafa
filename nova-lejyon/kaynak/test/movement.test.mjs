// node --test test/movement.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createMover, groundY, GRAVITY, JUMP_V, FLY_MIN, FLY_MAX, GETUP_TIME } from '../src/combat/movement.js';

function mkUnit(extra = {}) {
  const played = [];
  const anim = { clips: ['idle', 'run', 'fly', 'air_idle', 'fall', 'land_heavy', 'fly_idle', 'fly_move', 'stun'], play(n) { played.push(n); }, isBusy: () => false };
  return Object.assign({ pos: { x: 0, y: 0, z: 0 }, alive: true, busyUntil: 0, invulnUntil: 0, stunUntil: 0, facing: 0, anim, played, color: '#ff0' }, extra);
}
function mkCtx() {
  const c = { time: 0, rings: 0, shakes: 0, trails: 0, stops: 0 };
  c.fx = { ring: () => { c.rings++; }, trail: () => { c.trails++; return () => { c.stops++; }; } };
  c.shake = () => { c.shakes++; };
  return c;
}
const step = (m, ctx, secs, input, dt = 1 / 60) => { const n = Math.round(secs / dt); for (let i = 0; i < n; i++) { ctx.time += dt; m.update(dt, input); } };

test('jump arc timing and apex', () => {
  const u = mkUnit(), ctx = mkCtx(), m = createMover(u, ctx);
  assert.equal(m.state, 'ground');
  assert.ok(m.jump());
  let t = 0, maxY = 0; const dt = 1 / 120;
  while (m.state !== 'ground' && t < 3) { ctx.time += dt; t += dt; m.update(dt, null); maxY = Math.max(maxY, u.pos.y); }
  const T = 2 * JUMP_V / GRAVITY, H = JUMP_V * JUMP_V / (2 * GRAVITY);
  assert.ok(Math.abs(t - T) < 0.03, `air time ${t} vs ${T}`);
  assert.ok(Math.abs(maxY - H) < 0.05, `apex ${maxY} vs ${H}`);
  assert.equal(u.pos.y, 0);
  assert.ok(u.played.includes('air_idle'));
});

test('single jumper cannot double jump; airDash/trait heroes can', () => {
  const ctx = mkCtx();
  const a = createMover(mkUnit(), ctx);
  a.jump(); step(a, ctx, 0.2);
  assert.equal(a.jump(), false);
  const b = createMover(mkUnit({ heroDef: { move: { airDash: true } } }), ctx);
  assert.equal(b.maxJumps, 2);
  b.jump(); step(b, ctx, 0.3);
  const y1 = b.y; assert.ok(b.jump()); assert.equal(b.jump(), false);
  assert.ok(b.airDash({ x: 1, z: 0 }));
  let maxY = 0; for (let i = 0; i < 60; i++) { ctx.time += 1 / 60; b.update(1 / 60); maxY = Math.max(maxY, b.y); }
  assert.ok(maxY > y1 + 1, 'double jump gains height');
  assert.equal(b.dashVel.x, 0, 'dash impulse decays');
  for (let i = 0; i < 300 && b.state !== 'ground'; i++) b.update(1 / 60);
  assert.equal(b.state, 'ground');
  assert.ok(b.jump()); step(b, ctx, 0.1);
  assert.ok(b.airDash({ x: 1, z: 0 }));
  assert.ok(b.dashVel.x > 10);
  assert.equal(b.airDash({ x: 1, z: 0 }), false, 'one air dash per airtime');
  const c = createMover(mkUnit({ heroDef: { trait: 'cift_ziplama_sok' } }), ctx);
  assert.equal(c.maxJumps, 2);
  c.jump(); step(c, ctx, 0.2); const r0 = ctx.rings; assert.ok(c.jump()); assert.ok(ctx.rings > r0, 'shockwave ring');
});

test('air hang slows the fall', () => {
  const ctx = mkCtx();
  const a = createMover(mkUnit(), ctx), b = createMover(mkUnit(), ctx);
  a.jump(); b.jump(); step(a, ctx, 0.35); step(b, ctx, 0.35);
  b.airHang();
  for (let i = 0; i < 30; i++) { a.update(1 / 60); b.update(1 / 60); }
  assert.ok(b.y > a.y + 0.3, `hang ${b.y} vs ${a.y}`);
  assert.ok(b.hanging);
});

test('fly altitude clamp, speed mul, trail', () => {
  const u = mkUnit({ heroDef: { move: { fly: true } } }), ctx = mkCtx(), m = createMover(u, ctx);
  assert.equal(createMover(mkUnit(), ctx).setFly(true), false, 'non-flyer cannot fly');
  m.update(1 / 60, { move: { x: 0, y: 0 }, fly: true });
  assert.equal(m.state, 'fly'); assert.equal(m.speedMul, 1.25); assert.equal(ctx.trails, 1);
  step(m, ctx, 6, { move: { x: 0, y: 1 }, up: true });
  assert.ok(m.y <= FLY_MAX + 0.16 && m.y > FLY_MAX - 0.4, `top ${m.y}`);
  assert.ok(u.played.includes('fly_move'));
  step(m, ctx, 6, { move: { x: 0, y: 0 }, down: true });
  assert.ok(m.y >= FLY_MIN - 0.2 && m.y < FLY_MIN + 0.4, `bottom ${m.y}`);
  assert.ok(u.played.includes('fly_idle'));
  m.update(1 / 60, { fly: true });
  assert.equal(m.state, 'air'); assert.equal(ctx.stops, 1);
  step(m, ctx, 2);
  assert.equal(m.state, 'ground');
});

test('launch, bounce, knockdown, invulnerable get-up', () => {
  const u = mkUnit({ side: 'enemy' }), ctx = mkCtx(), m = createMover(u, ctx);
  let landed = null; m.onLand = (i) => { landed = i; };
  assert.ok(m.launch(3));
  let maxY = 0, bounced = false, prevVy = m.vy;
  for (let i = 0; i < 240 && m.state === 'air'; i++) {
    ctx.time += 1 / 120; m.update(1 / 120); maxY = Math.max(maxY, m.y);
    if (m.vy > 0 && prevVy < 0) bounced = true; prevVy = m.vy;
  }
  assert.ok(Math.abs(maxY - 3) < 0.1, `launch height ${maxY}`);
  assert.ok(bounced, 'bounces once');
  assert.equal(m.state, 'down'); assert.ok(landed?.launched);
  assert.equal(m.speedMul, 0); assert.equal(m.canAct, false);
  step(m, ctx, 0.5, null, 1 / 120);
  assert.ok(m.getUp); assert.ok(u.invulnUntil > ctx.time, 'invulnerable while getting up');
  assert.ok(u.invulnUntil - ctx.time <= GETUP_TIME + 1e-6);
  step(m, ctx, 1, null, 1 / 120);
  assert.equal(m.state, 'ground'); assert.equal(m.canAct, true);
});

test('heavy landing: slam makes ring + shake + land_heavy', () => {
  const u = mkUnit({ heroDef: { move: { fly: true } } }), ctx = mkCtx(), m = createMover(u, ctx);
  m.setFly(true); step(m, ctx, 2, { up: true });
  m.setFly(false);
  const r0 = ctx.rings, s0 = ctx.shakes;
  assert.ok(m.slam());
  step(m, ctx, 1);
  assert.equal(m.state, 'ground');
  assert.ok(ctx.rings >= r0 + 2 && ctx.shakes > s0);
  assert.ok(u.played.includes('land_heavy'));
});

test('animator fallbacks and missing pieces', () => {
  const played = [];
  const u = { pos: { x: 0, y: 0, z: 0 }, anim: { clips: ['idle', 'run', 'fly'], play(n) { played.push(n); } }, heroDef: { move: { fly: true } } };
  const m = createMover(u, {});
  m.setFly(true); m.update(0.016, { move: { x: 1, y: 0 } });
  assert.ok(played.every((n) => ['idle', 'run', 'fly'].includes(n)), played.join());
  const bare = createMover(null, null);
  bare.jump(); bare.launch(2); bare.update(0.016, null); bare.update(NaN); bare.airDash(); bare.knockdown();
  assert.ok(Number.isFinite(bare.y));
});

test('no NaN under random input; groundY', () => {
  assert.equal(groundY({}, 1, 2), 0);
  assert.equal(groundY({ arena: { heightAt: (x, z) => x + z } }, 1, 2), 3);
  assert.equal(groundY({ arena: { heightAt: () => NaN } }, 1, 2), 0);
  let seed = 7; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const ctx = mkCtx(); ctx.arena = { heightAt: (x, z) => Math.sin(x) * 0.5 + z * 0.01 };
  const u = mkUnit({ heroDef: { move: { fly: true, airDash: true }, trait: 'cift_ziplama_sok' } }), m = createMover(u, ctx);
  for (let i = 0; i < 4000; i++) {
    const r = rnd();
    if (r < 0.01) m.launch(rnd() * 10); else if (r < 0.015) m.airHang(); else if (r < 0.02) m.knockdown();
    u.pos.x = rnd() * 20 - 10; u.pos.z = rnd() * 20 - 10;
    const dt = rnd() < 0.01 ? (rnd() < 0.5 ? NaN : 0.5) : rnd() * 0.05;
    ctx.time += Number.isFinite(dt) ? dt : 0;
    m.update(dt, { move: { x: rnd() * 2 - 1, y: rnd() * 2 - 1 }, jump: rnd() < 0.05, fly: rnd() < 0.01, dash: rnd() < 0.03, up: rnd() < 0.3, down: rnd() < 0.2 });
    assert.ok(Number.isFinite(m.y) && Number.isFinite(m.vy) && Number.isFinite(u.pos.y) && Number.isFinite(m.dashVel.x));
    assert.ok(m.y >= 0 && m.y <= 9.5, `y ${m.y}`);
    if (m.state === 'ground') assert.ok(Math.abs(u.pos.y - ctx.arena.heightAt(u.pos.x, u.pos.z)) < 1e-9);
  }
});
