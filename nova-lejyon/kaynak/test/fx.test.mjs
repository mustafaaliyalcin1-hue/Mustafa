// node --test test/fx.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { createFX } from '../src/fx/fx.js';

const KEYS = ['lightning', 'fire', 'ice', 'energy', 'shadow', 'cosmic', 'nature', 'tech', 'water', 'sound', 'light', 'void', 'time', 'crystal', 'rope', 'chaos', 'physical', 'unknown_key'];

function hasNaN(obj) {
  let bad = false;
  obj.traverse((o) => {
    const e = o.matrixWorld.elements; for (let i = 0; i < 16; i++) if (!Number.isFinite(e[i])) bad = true;
    const p = o.geometry?.attributes?.position?.array; if (p) for (let i = 0; i < p.length; i++) if (!Number.isFinite(p[i])) { bad = true; break; }
  });
  return bad;
}

for (const quality of ['low', 'medium', 'high']) {
  test(`fx all methods (${quality})`, () => {
    const scene = new THREE.Scene();
    const cam = new THREE.PerspectiveCamera(55, 16 / 9, 0.1, 500); cam.position.set(0, 8, 12); cam.lookAt(0, 0, 0);
    scene.add(cam);
    const before = scene.children.length;
    const fx = createFX(scene, cam, { quality });
    assert.equal(scene.children.length, before + 1, 'only one root group added');
    const rootKids = fx.root.children.length;

    const unit = { pos: new THREE.Vector3(1, 0, 1), radius: 0.6, alive: true, rig: { root: new THREE.Group(), height: 2, radius: 0.6 } };
    unit.rig.root.position.copy(unit.pos); scene.add(unit.rig.root);
    const hand = new THREE.Object3D(); unit.rig.root.add(hand); hand.position.set(0.4, 1.2, 0);
    const p = new THREE.Vector3(0, 0, 0);

    const stopA = fx.aura(unit, '#ff00aa');
    const stopT = fx.trail(hand, { color: '#00ffff', life: 0.3 });
    const tele = [fx.telegraph({ shape: 'circle', pos: p, radius: 4, time: 1 }), fx.telegraph({ shape: 'cone', pos: p, dir: 1.2, radius: 6, time: 0.8 }),
      fx.telegraph({ shape: 'line', pos: p, dir: new THREE.Vector3(1, 0, 0), length: 10, width: 2, time: 0.5 })];
    const bm = fx.beam(new THREE.Vector3(0, 1, 0), new THREE.Vector3(5, 1, 3), { color: '#ff0', width: 0.5, life: 2 });

    for (let f = 0; f < 300; f++) {
      const dt = 1 / 60;
      if (f % 3 === 0) {
        const k = KEYS[f % KEYS.length];
        fx.byKey(k, new THREE.Vector3(Math.sin(f) * 5, f % 2 ? 0 : 1.2, Math.cos(f) * 5), { scale: [0.5, 1, 1.6][f % 3], big: f % 30 === 0, to: f % 4 === 0 ? new THREE.Vector3(2, 1, 2) : undefined });
      }
      if (f % 5 === 0) {
        fx.burst(p, { kind: ['spark', 'smoke', 'shard', 'ember', 'star', 'soft', 'ring', 'drop'][f % 8], color: '#88f', count: 30 });
        fx.slash(p, f * 0.1, { color: '#fff', radius: 2, arc: 160 });
        fx.ring(p, { color: '#f80', radius: 3, life: 0.5, thickness: 0.2, style: f % 6 });
        fx.pillar(p, { color: '#0ff', height: 6, radius: 1, life: 0.6 });
        fx.lightning(new THREE.Vector3(0, 8, 0), p, { color: '#9df', branches: 3 });
        fx.explosion(new THREE.Vector3(1, 1, 1), { color: '#f60', radius: 3 });
        fx.number(new THREE.Vector3(0, 0, 0), 1234 + f, { crit: f % 2 === 0 });
        fx.number(new THREE.Vector3(0, 2, 0), 55, { heal: true });
        fx.number(new THREE.Vector3(0, 2, 0), 77, { color: '#f44' });
        fx.text(new THREE.Vector3(0, 2, 0), 'ISKA', '#ccc');
        fx.flash('#fff', 0.4);
      }
      if (f === 100) { stopT(); tele[0].remove(); bm.set(new THREE.Vector3(0, 1, 0), new THREE.Vector3(-3, 1, 2)); }
      if (f === 150) { stopA(); bm.stop(); }
      unit.rig.root.position.x = Math.sin(f * 0.1) * 3; unit.pos.copy(unit.rig.root.position);
      fx.update(dt);
      scene.updateMatrixWorld(true);
    }
    assert.ok(!hasNaN(fx.root), 'no NaN in fx geometry');
    assert.ok(tele[1].progress >= 0 && tele[1].progress <= 1);
    fx.update(NaN); fx.update(5);
    // invalid inputs never throw
    fx.burst(null); fx.slash(null); fx.ring(null); fx.byKey('fire', null); fx.number(p, NaN); fx.trail(null)(); fx.aura(null)();

    fx.clear();
    assert.equal(fx.root.children.length, rootKids, 'clear removes all transient meshes');
    assert.equal(scene.children.length, before + 2, 'scene children unchanged (fx root + test unit)');
    // reuse after clear
    for (const k of KEYS) fx.byKey(k, p, { big: true });
    for (let f = 0; f < 120; f++) fx.update(1 / 60);
    assert.equal(fx.root.children.length, rootKids, 'all effects expire on their own');
    fx.clear();
    fx.dispose();
    assert.equal(scene.children.length, before + 1, 'dispose removes root');
  });
}
