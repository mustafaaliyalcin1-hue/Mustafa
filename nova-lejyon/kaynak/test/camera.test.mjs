// camera director tests (agent: camera) — node --test test/camera.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { createDirector, SHOT_NAMES } from '../src/combat/camera.js';

function unit(o = {}) {
  const root = new THREE.Object3D();
  root.position.set(o.x || 0, o.y || 0, o.z || 0);
  const u = { side: o.side || 'enemy', alive: true, hidden: false, benched: false, kind: o.kind || 'minion', state: 'idle', vel: new THREE.Vector3(),
    rig: { root, height: o.h || 1.85 }, target: null, anim: { current: 'idle' }, mover: null };
  Object.defineProperty(u, 'pos', { get() { return this.rig.root.position; } });
  Object.defineProperty(u, 'facing', { get() { return this.rig.root.rotation.y; }, set(v) { this.rig.root.rotation.y = v; } });
  return u;
}
function mkCtx(nEnemies = 4) {
  const player = unit({ side: 'hero', z: 10 });
  const units = [player];
  for (let i = 0; i < nEnemies; i++) { const a = i / nEnemies * Math.PI * 2; units.push(unit({ x: Math.sin(a) * 6, z: Math.cos(a) * 6 })); }
  const boss = unit({ kind: 'boss', h: 4.5, z: -4 }); units.push(boss);
  const calls = { letterbox: [], slowmo: [] };
  const ctx = { player, units, boss, team: [player, unit({ side: 'hero', x: 2, z: 10 }), unit({ side: 'hero', x: -2, z: 10 })], combo: 0,
    arena: { bounds: { radius: 24 }, heroSpawn: new THREE.Vector3(0, 0, 10) },
    hud: { letterbox: (b) => calls.letterbox.push(b) }, slowmo: (s, d) => calls.slowmo.push([s, d]) };
  return { ctx, player, boss, calls };
}
const finite = (v) => Number.isFinite(v.x) && Number.isFinite(v.y) && Number.isFinite(v.z);
function check(cam, R = 24 + 2.5 + 0.6) {
  assert.ok(finite(cam.position), 'pos NaN');
  assert.ok(Number.isFinite(cam.quaternion.x + cam.quaternion.y + cam.quaternion.z + cam.quaternion.w), 'quat NaN');
  assert.ok(Number.isFinite(cam.fov) && cam.fov >= 20 && cam.fov <= 100, 'fov ' + cam.fov);
  assert.ok(Math.hypot(cam.position.x, cam.position.z) <= R, 'outside arena ' + Math.hypot(cam.position.x, cam.position.z));
  assert.ok(cam.position.y >= 0.2, 'below floor');
}

test('600 frames of dynamic gameplay: no NaN, stays in arena, lock-on/air/heavy/combos/shake', () => {
  const cam = new THREE.PerspectiveCamera(55, 16 / 9, 0.1, 500);
  const { ctx, player, boss } = mkCtx(6);
  const d = createDirector(cam, ctx);
  assert.equal(d.mode, 'follow');
  for (let i = 0; i < 600; i++) {
    const t = i / 60;
    // run around (also to the arena edge), jump/fly, combos, heavy hits
    player.pos.set(Math.sin(t * 0.7) * 22, i > 200 && i < 260 ? Math.sin((i - 200) / 60 * Math.PI) * 3 : (i > 400 && i < 480 ? 4 : 0), Math.cos(t * 0.7) * 22);
    player.mover = { state: i > 400 && i < 480 ? 'fly' : (player.pos.y > 0.1 ? 'air' : 'ground') };
    player.state = i % 90 < 50 ? 'attack' : 'move';
    ctx.combo = i > 100 && i < 300 ? Math.floor((i - 100) / 10) : 0;
    player.anim.current = i % 150 === 0 ? 'attack_heavy' : 'run';
    player.target = ctx.units[1];
    if (i === 120) d.lockOn(boss);
    if (i === 140) assert.equal(d.mode, 'lockon');
    if (i === 300) d.lockOn(null);
    if (i % 70 === 0) { d.shake(0.6); d.punch(6); }
    if (i === 500) cam.aspect = 9 / 16; // portrait
    d.update(1 / 60);
    check(cam);
    assert.ok(Math.abs(d.forward.length() - 1) < 1e-6 && Math.abs(d.right.length() - 1) < 1e-6);
  }
  assert.equal(d.mode, 'follow');
  // weird dt values
  d.update(NaN); d.update(-1); d.update(5); d.update(0);
  check(cam);
  d.dispose();
});

test('pulls back when crowded (≤ ~13 m) and lock-on keeps the target in front', () => {
  const dist = (n) => {
    const cam = new THREE.PerspectiveCamera(55, 16 / 9, 0.1, 500);
    const { ctx, player } = mkCtx(n);
    ctx.units = ctx.units.filter(u => u.kind !== 'boss');
    player.pos.set(0, 0, 0);
    for (const u of ctx.units) if (u !== player) u.pos.multiplyScalar(1.6);
    const d = createDirector(cam, ctx);
    for (let i = 0; i < 400; i++) d.update(1 / 60);
    return Math.hypot(cam.position.x - player.pos.x, cam.position.z - player.pos.z);
  };
  const lone = dist(0), crowd = dist(12);
  assert.ok(crowd > lone + 1.5, `crowd ${crowd} vs lone ${lone}`);
  assert.ok(crowd <= 13.5, 'too far ' + crowd);

  const cam = new THREE.PerspectiveCamera(55, 16 / 9, 0.1, 500);
  const { ctx, player, boss } = mkCtx(0);
  player.pos.set(0, 0, 0); boss.pos.set(8, 0, 0); // boss to the side of the default view
  const d = createDirector(cam, ctx);
  d.lockOn(boss);
  for (let i = 0; i < 300; i++) d.update(1 / 60);
  cam.updateMatrixWorld();
  const v = boss.pos.clone().setY(2).project(cam);
  assert.ok(Math.abs(v.x) < 0.8 && Math.abs(v.y) < 0.95 && v.z < 1, 'boss not in frame ' + v.x + ',' + v.y);
  assert.ok(d.forward.x > 0.9, 'camera did not turn toward lock target');
  boss.alive = false; d.update(1 / 60);
  assert.equal(d.mode, 'follow');
});

test('all shots resolve, letterbox + slowmo used, no NaN; interrupt/unknown → false', async () => {
  const cam = new THREE.PerspectiveCamera(55, 16 / 9, 0.1, 500);
  const { ctx, boss, calls } = mkCtx(3);
  const d = createDirector(cam, ctx);
  for (let i = 0; i < 30; i++) d.update(1 / 60);
  for (const name of SHOT_NAMES) {
    let done = null;
    const p = d.shot(name, { target: name === 'ult' || name === 'victory' ? undefined : boss }).then(v => { done = v; });
    assert.equal(d.mode, 'shot'); assert.equal(d.shotName, name);
    for (let i = 0; i < 60 * 6 && done === null; i++) { d.update(1 / 60); check(cam); await null; }
    await p;
    assert.equal(done, true, name + ' did not resolve');
    if (name === 'victory') { assert.equal(d.mode, 'hold'); d.follow(ctx.player); }
    for (let i = 0; i < 60; i++) { d.update(1 / 60); check(cam); }
    assert.equal(d.mode, 'follow');
  }
  assert.ok(calls.letterbox.includes(true) && calls.letterbox[calls.letterbox.length - 1] === false);
  assert.ok(calls.slowmo.length >= 4);
  const a = d.shot('finisher', { target: boss });
  const b = d.shot('ult', { dur: 0.5 });
  assert.equal(await d.shot('nope'), false);
  for (let i = 0; i < 60; i++) d.update(1 / 60);
  assert.equal(await a, false);
  assert.equal(await b, true);
  const c = d.shot('boss_intro', { target: boss }); d.skip(); assert.equal(await c, true);
  const e = d.shot('team_ult'); d.dispose(); assert.equal(await e, false);
  assert.equal(calls.letterbox[calls.letterbox.length - 1], false);
});

test('works with an empty ctx and without camera', () => {
  const d = createDirector(null, {});
  for (let i = 0; i < 120; i++) d.update(1 / 60);
  d.shake(1); d.punch(); d.lowAngle(); d.lockOn(null); d.follow(null);
  for (let i = 0; i < 60; i++) d.update(1 / 60);
  assert.equal(d.mode, 'follow');
});
