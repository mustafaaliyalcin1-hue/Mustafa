// node --test test/bosscine.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { bossIntro, phaseShift, finisher, missionBanner, skipCine, isCinematic } from '../src/combat/bosscine.js';

const quiet = console.warn; console.warn = () => {};

function mockCtx(extra = {}) {
  const calls = [];
  const rec = (name) => (...a) => { calls.push(name); return name === 'aura' ? () => calls.push('auraStop') : undefined; };
  const camera = new THREE.PerspectiveCamera(55, 1.6, 0.1, 500);
  camera.position.set(0, 5, -9); camera.lookAt(0, 1, 0);
  const scene = new THREE.Scene();
  const mkUnit = (side, x, z, kind) => ({ side, kind, alive: true, pos: new THREE.Vector3(x, 0, z), _knock: new THREE.Vector3(), busyUntil: 0, invulnUntil: 0, radius: 0.5, anim: { play: (n) => calls.push('anim:' + n) }, rig: { height: 1.8, setTint: rec('tint') } });
  const boss = { ...mkUnit('enemy', 0, 6, 'boss'), def: { id: 'b_test', name: 'Test Devi', bossTitle: 'Demir Çağın Efendisi', intro: 'Diz çökün!' }, color: '#ff4020', rig: { height: 3.2, setTint: rec('tint') } };
  const hero = mkUnit('hero', 0, 3, 'hero');
  const minion = mkUnit('enemy', 3, 8, 'minion');
  const ctx = {
    THREE, scene, camera, time: 10, units: [hero, boss, minion], player: hero,
    fx: { ring: rec('ring'), burst: rec('burst'), explosion: rec('explosion'), flash: rec('flash'), pillar: rec('pillar'), aura: rec('aura') },
    hud: { letterbox: (on) => calls.push('lb:' + on), bigText: rec('bigText') },
    audio: { play: (n) => calls.push('sfx:' + n), music: (n) => calls.push('music:' + n) },
    voice: { say: (who, t) => calls.push('say:' + who + ':' + t) },
    shake: rec('shake'), slowmo: (s, d) => calls.push('slowmo:' + s + ':' + d), hitstop: rec('hitstop'),
    ...extra,
  };
  return { ctx, calls, boss, hero, minion, camera, scene };
}

test('headless ctx resolves immediately with no side effects', async () => {
  const { ctx, calls, boss } = mockCtx({ headless: true });
  const t = Date.now();
  const r = await Promise.all([bossIntro(ctx, boss), phaseShift(ctx, boss, 2), finisher(ctx, boss), missionBanner(ctx, 'GÖREV', 'alt')]);
  assert.ok(Date.now() - t < 50);
  assert.equal(calls.length, 0);
  assert.equal(boss.busyUntil, 0);
  assert.ok(r.every(x => x && x.headless));
});

test('missing ctx / boss / everything never hangs or throws', async () => {
  await bossIntro(null, null); await phaseShift(undefined, {}, 3); await finisher({}, null);
  const t = Date.now();
  await bossIntro({}, { def: {} }, { speed: 20 }); // no fx, no camera, no hud, no units
  await phaseShift({ fx: { ring() { throw new Error('x'); } } }, { def: {} }, 2, { speed: 20 });
  await finisher({ camera: {}, hud: { letterbox: 5 } }, { pos: null }, { speed: 20 });
  assert.ok(Date.now() - t < 2000);
});

test('boss intro: pauses AI, letterbox, anims, fx, audio, voice, camera restored', async () => {
  const { ctx, calls, boss, hero, minion, camera, scene } = mockCtx();
  const p0 = camera.position.clone(), q0 = camera.quaternion.clone(), fov0 = camera.fov;
  const kids0 = scene.children.length;
  const p = bossIntro(ctx, boss, { speed: 8 });
  assert.ok(boss.busyUntil > ctx.time && minion.busyUntil > ctx.time, 'AI paused');
  assert.ok(boss.invulnUntil > ctx.time && hero.invulnUntil > ctx.time, 'invulnerable during shot');
  assert.equal(hero.busyUntil, 0, 'player not frozen');
  assert.ok(isCinematic(ctx));
  const r = await p;
  assert.equal(r.skipped, false);
  for (const c of ['lb:true', 'lb:false', 'anim:intro', 'anim:roar', 'sfx:boss_intro', 'music:boss', 'sfx:roar', 'ring', 'say:b_test:Diz çökün!'])
    assert.ok(calls.includes(c), 'missing ' + c);
  assert.ok(camera.position.distanceTo(p0) < 1e-9 && camera.quaternion.angleTo(q0) < 1e-9 && camera.fov === fov0, 'camera restored');
  assert.equal(scene.children.length, kids0, 'cracks disposed');
  assert.ok(!isCinematic(ctx));
});

test('boss intro uses camera director when present and is skippable after 0.6 s', async () => {
  const shots = [];
  const { ctx, calls, boss, minion } = mockCtx();
  ctx.camera = { shot: (name, o) => { shots.push([name, o.target]); return new Promise(() => {}); }, punch() {} };
  const p = bossIntro(ctx, boss, { speed: 4 });
  assert.equal(p.skip(), false, 'not skippable yet');
  await new Promise(r => setTimeout(r, 200)); // 0.8 s cine-time
  ctx.time = 10.2;
  assert.equal(skipCine(ctx), true);
  const r = await p;
  assert.equal(r.skipped, true);
  assert.deepEqual(shots[0], ['boss_intro', boss]);
  assert.ok(calls.includes('lb:false'));
  assert.ok(minion.busyUntil <= 10.2 + 1e-9 && boss.busyUntil <= 10.2 + 1e-9, 'AI released on skip');
});

test('phase shift: aura swap, shockwave pushes heroes, slowmo, restores fov', async () => {
  const { ctx, calls, boss, hero, camera } = mockCtx();
  const fov0 = camera.fov;
  await phaseShift(ctx, boss, 2, { speed: 6 });
  assert.ok(calls.includes('aura') && calls.some(c => c.startsWith('slowmo:')) && calls.includes('anim:roar'));
  assert.ok(hero._knock.z < -5, 'hero pushed away from boss');
  assert.equal(camera.fov, fov0);
  await phaseShift(ctx, boss, 3, { speed: 6 });
  assert.ok(calls.includes('auraStop'), 'previous aura stopped');
});

test('finisher: slowmo 0.25/1.2, multi explosions, flash, camera restored', async () => {
  const { ctx, calls, boss, camera } = mockCtx();
  const p0 = camera.position.clone();
  await finisher(ctx, boss, { speed: 6 });
  assert.ok(calls.some(c => c.startsWith('slowmo:0.25:') && Math.abs(parseFloat(c.split(':')[2]) - 1.2 / 6) < 1e-9));
  assert.ok(calls.filter(c => c === 'explosion').length >= 5);
  assert.ok(calls.includes('flash') && calls.includes('lb:true') && calls.includes('lb:false'));
  assert.ok(camera.position.distanceTo(p0) < 1e-9);
});

test('new cinematic finishes the previous one', async () => {
  const { ctx, boss } = mockCtx();
  const a = bossIntro(ctx, boss, { speed: 1 });
  const b = finisher(ctx, boss, { speed: 10 });
  const ra = await a; await b;
  assert.equal(ra.name, 'boss_intro');
  console.warn = quiet;
});

// Minimal fake DOM to exercise the overlay code paths (name card, tap-to-skip, phase text, banner).
function fakeDOM() {
  const mkEl = (tag) => {
    const e = { tagName: tag, children: [], parentNode: null, className: '', textContent: '', style: { setProperty() {} }, listeners: {},
      appendChild(c) { c.parentNode = e; e.children.push(c); return c; },
      removeChild(c) { e.children = e.children.filter(x => x !== c); c.parentNode = null; },
      addEventListener(n, f) { (e.listeners[n] ||= []).push(f); }, removeEventListener() {},
      classList: { add: (c) => { if (!e.className.split(' ').includes(c)) e.className += ' ' + c; }, remove: (c) => { e.className = e.className.split(' ').filter(x => x !== c).join(' '); } } };
    return e;
  };
  const ui = mkEl('div');
  const doc = { body: mkEl('body'), head: mkEl('head'), createElement: mkEl, getElementById: (id) => (id === 'ui' ? ui : null) };
  const text = (e) => e.textContent + e.children.map(text).join('|');
  return { doc, ui, text };
}

test('DOM overlay: name card, skip by tap, phase text, mission banner', async () => {
  const { doc, ui, text } = fakeDOM();
  globalThis.document = doc;
  globalThis.window = { addEventListener() {}, removeEventListener() {} };
  try {
    const { ctx, boss } = mockCtx();
    const p = bossIntro(ctx, boss, { speed: 4 });
    assert.equal(ui.children.length, 1);
    const t = text(ui.children[0]);
    assert.ok(t.includes('Test Devi') && t.includes('Demir Çağın Efendisi') && t.includes('BÖLÜM BOSSU'));
    await new Promise(r => setTimeout(r, 200));
    ui.children[0].listeners.pointerdown[0]({ preventDefault() {}, stopPropagation() {} });
    assert.equal((await p).skipped, true);
    await new Promise(r => setTimeout(r, 360));
    assert.equal(ui.children.length, 0, 'overlay removed');
    const q = phaseShift(ctx, boss, 2, { speed: 6, total: 3 });
    assert.ok(text(ui.children[0]).includes('AŞAMA 2/3'));
    await q;
    const b = missionBanner(ctx, 'GÖREV', 'Kuleyi savun', { speed: 10 });
    await b;
    await new Promise(r => setTimeout(r, 360));
    assert.equal(ui.children.length, 0);
  } finally { delete globalThis.document; delete globalThis.window; }
});
