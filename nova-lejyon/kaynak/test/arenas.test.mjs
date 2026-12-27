// node test/arenas.test.mjs  — builds every arena at every quality (with and without a mock canvas DOM)
import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';

function mockDOM() {
  const grad = { addColorStop() {} };
  const ctx = new Proxy({}, {
    get(t, k) {
      if (k in t) return t[k];
      if (k === 'createLinearGradient' || k === 'createRadialGradient' || k === 'createPattern') return () => grad;
      if (k === 'measureText') return () => ({ width: 10 });
      if (k === 'getImageData') return () => ({ data: new Uint8ClampedArray(4) });
      return () => {};
    },
    set(t, k, v) { t[k] = v; return true; },
  });
  globalThis.document = { createElement: () => ({ width: 0, height: 0, getContext: () => ctx, style: {} }) };
}

function stats(scene, shadows) {
  let calls = 0, tris = 0, shadowCalls = 0;
  scene.traverse((o) => {
    if (!o.visible) return;
    if (!(o.isMesh || o.isPoints || o.isLine)) return;
    const mats = Array.isArray(o.material) ? o.material.length : 1;
    calls += mats;
    if (shadows && o.castShadow) shadowCalls += 1;
    if (o.isMesh) {
      const g = o.geometry, n = g.index ? g.index.count / 3 : g.attributes.position.count / 3;
      tris += n * (o.isInstancedMesh ? o.count : 1);
    }
  });
  return { calls, tris: Math.round(tris), shadowCalls };
}

const { ARENAS, buildArena } = await import('../src/models/arenas.js');
const IDS = ['sehir', 'ussu', 'buzul', 'volkan', 'uzay', 'orman', 'zaman', 'hiclik', 'kule', 'arena'];

function runAll(label) {
  for (const id of IDS) for (const q of ['low', 'medium', 'high']) {
    const a = buildArena(id, q);
    assert.ok(a.scene.isScene, 'scene');
    assert.ok(a.bounds.radius >= 22 && a.bounds.radius <= 30, 'radius');
    assert.ok(a.spawnPoints.length >= 6 && a.spawnPoints.every((p) => p.isVector3 && p.length() < a.bounds.radius), 'spawns');
    assert.ok(a.heroSpawn.isVector3);
    let t = 0;
    for (let i = 0; i < 30; i++) { t += 1 / 30; a.update(1 / 30, t); }
    a.update(0.016);
    let nan = false;
    a.scene.traverse((o) => { if (!isFinite(o.position.x + o.position.y + o.position.z)) nan = true; });
    assert.ok(!nan, 'NaN position in ' + id);
    const s = stats(a.scene, q === 'high');
    if (q === 'high' || label === 'nodom') console.log(`${label.padEnd(6)} ${id.padEnd(7)} ${q.padEnd(6)} calls=${String(s.calls).padStart(3)} shadow=${String(s.shadowCalls).padStart(2)} tris=${s.tris}`);
    assert.ok(s.calls <= 150, `${id}/${q} draw calls ${s.calls}`);
    assert.ok(s.tris <= 300000, `${id}/${q} tris ${s.tris}`);
    a.dispose(); a.dispose();
  }
}

test('ARENAS metadata', () => {
  for (const id of IDS) { assert.equal(ARENAS[id].id, id); assert.ok(ARENAS[id].name && ARENAS[id].desc); }
  const u = buildArena('nope', 'low'); assert.equal(u.id, 'arena'); u.dispose();
});
test('build without DOM', () => runAll('nodom'));
test('build with mock canvas DOM', () => { mockDOM(); runAll('dom'); delete globalThis.document; });
