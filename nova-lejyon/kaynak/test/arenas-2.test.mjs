// node --test test/arenas-2.test.mjs — v2 arenas (gemi, lab, harabe, gezegen, tapinak): every id × quality, with and without a mock
// canvas DOM, budget checks, NaN checks, and GLSL ES 3.00 validation of every ShaderMaterial with glslangValidator.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import fs from 'fs';
import os from 'os';
import path from 'path';
import { execFileSync } from 'child_process';

const { ARENAS2, buildArena2, ARENA2_IDS } = await import('../src/models/arenas2.js');
const IDS = ['gemi', 'lab', 'harabe', 'gezegen', 'tapinak'];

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

function stats(scene) {
  let calls = 0, tris = 0, shadowCalls = 0, lights = 0;
  scene.traverse((o) => {
    if (o.isLight) lights++;
    if (!o.visible) return;
    if (!(o.isMesh || o.isPoints || o.isLine)) return;
    calls += Array.isArray(o.material) ? o.material.length : 1;
    if (o.castShadow) shadowCalls += 1;
    if (o.isMesh) {
      const g = o.geometry, n = g.index ? g.index.count / 3 : g.attributes.position.count / 3;
      tris += n * (o.isInstancedMesh ? o.count : 1);
    }
  });
  return { calls, tris: Math.round(tris), shadowCalls, lights };
}

function finiteScene(scene) {
  let bad = null;
  const m = new THREE.Matrix4();
  scene.traverse((o) => {
    if (bad) return;
    if (!isFinite(o.position.x + o.position.y + o.position.z)) bad = o.name || o.type;
    if (o.isInstancedMesh) for (let i = 0; i < o.count; i++) { o.getMatrixAt(i, m); if (!m.elements.every(Number.isFinite)) { bad = 'instance of ' + (o.name || o.geometry.type); break; } }
  });
  return bad;
}

function runAll(label) {
  for (const id of IDS) for (const q of ['low', 'medium', 'high']) {
    const a = buildArena2(id, q);
    assert.equal(a.id, id);
    assert.ok(a.scene.isScene, 'scene');
    assert.ok(a.scene.fog, 'fog');
    assert.ok(a.bounds.radius >= 22 && a.bounds.radius <= 28, 'radius ' + a.bounds.radius);
    assert.ok(a.spawnPoints.length >= 10 && a.spawnPoints.every((p) => p.isVector3 && p.length() < a.bounds.radius), 'spawns');
    assert.ok(a.heroSpawn.isVector3 && a.heroSpawn.length() < a.bounds.radius * 0.6, 'heroSpawn');
    const gr = a.scene.userData.grade;
    assert.ok(gr && gr.exposure > 0 && gr.bloom && gr.bloom.strength > 0, 'grade');
    let t = 0;
    for (let i = 0; i < 30; i++) { t += 1 / 30; a.update(1 / 30, t); }
    a.update(0.016); a.update(NaN); a.update(5, 100);
    const bad = finiteScene(a.scene);
    assert.ok(!bad, `NaN in ${id}/${q}: ${bad}`);
    const s = stats(a.scene);
    if (q === 'high' || label === 'nodom') console.log(`${label.padEnd(6)} ${id.padEnd(8)} ${q.padEnd(6)} calls=${String(s.calls).padStart(3)} shadow=${String(s.shadowCalls).padStart(2)} lights=${s.lights} tris=${s.tris}`);
    assert.ok(s.calls <= 150, `${id}/${q} draw calls ${s.calls}`);
    assert.ok(s.tris <= 300000, `${id}/${q} tris ${s.tris}`);
    if (q === 'high') assert.ok(s.shadowCalls > 0, `${id}: shadows on high`);
    else assert.equal(s.shadowCalls, 0, `${id}/${q}: no shadow casters below high`);
    a.dispose(); a.dispose(); a.update(0.016, 1);
  }
}

test('ARENAS2 metadata', () => {
  assert.deepEqual(Object.keys(ARENAS2).sort(), [...IDS].sort());
  assert.deepEqual([...ARENA2_IDS].sort(), [...IDS].sort());
  for (const id of IDS) { assert.equal(ARENAS2[id].id, id); assert.ok(ARENAS2[id].name && ARENAS2[id].desc.length > 30); }
  const u = buildArena2('nope', 'ultra'); assert.equal(u.id, 'gemi'); u.dispose();
});

test('clear centre: nothing solid within the play disc below 11 m (except ground/edge decals)', () => {
  for (const id of IDS) {
    const A = buildArena2(id, 'medium'), R = A.bounds.radius;
    const box = new THREE.Box3(), m = new THREE.Matrix4(), p = new THREE.Vector3();
    A.scene.updateMatrixWorld(true);
    A.scene.traverse((o) => {
      if (!o.isMesh || o.name === 'ground' || o.name === 'sky' || o.name === 'edgeRing') return;
      if (o.material?.blending === THREE.AdditiveBlending) return; // edge fence / glow volumes
      if (o.isInstancedMesh) {
        for (let i = 0; i < o.count; i++) {
          o.getMatrixAt(i, m); p.setFromMatrixPosition(m).applyMatrix4(o.matrixWorld);
          const h = Math.hypot(p.x, p.z);
          if (h < R - 1 && p.y > 0.2 && p.y < 11) assert.fail(`${id}: instance of ${o.geometry.type} at r=${h.toFixed(1)} y=${p.y.toFixed(1)}`);
        }
      } else {
        o.geometry.computeBoundingBox(); box.copy(o.geometry.boundingBox).applyMatrix4(o.matrixWorld);
        const c = box.getCenter(p), h = Math.hypot(c.x, c.z), size = box.getSize(new THREE.Vector3());
        if (size.x < 2 * R && size.z < 2 * R && h < R - 1 && c.y > 0.2 && c.y < 11) assert.fail(`${id}: mesh ${o.geometry.type} at r=${h.toFixed(1)} y=${c.y.toFixed(1)}`);
      }
    });
    A.dispose();
  }
});

test('build without DOM', () => runAll('nodom'));
test('build with mock canvas DOM', () => { mockDOM(); try { runAll('dom'); } finally { delete globalThis.document; } });

test('deterministic layout', () => {
  for (const id of IDS) {
    const a = buildArena2(id, 'medium'), b = buildArena2(id, 'medium');
    const ca = [], cb = [];
    a.scene.traverse((o) => ca.push(o.type + (o.isInstancedMesh ? o.count : '')));
    b.scene.traverse((o) => cb.push(o.type + (o.isInstancedMesh ? o.count : '')));
    assert.deepEqual(ca, cb);
    a.dispose(); b.dispose();
  }
});

// ---- GLSL validation (same prefix approach as tools/glsl-check.mjs) ----
let hasGlslang = true;
try { execFileSync('glslangValidator', ['--version'], { stdio: 'pipe' }); } catch { hasGlslang = false; }

test('every ShaderMaterial compiles as GLSL ES 3.00', { skip: !hasGlslang && 'glslangValidator not installed' }, () => {
  const found = new Map();
  for (const id of IDS) {
    const a = buildArena2(id, 'high'); a.update(0.016, 1);
    const fogExp2 = !!a.scene.fog?.isFogExp2;
    a.scene.traverse((o) => {
      const ms = Array.isArray(o.material) ? o.material : o.material ? [o.material] : [];
      for (const m of ms) if (m.isShaderMaterial) {
        const key = m.uuid + (o.isInstancedMesh ? 'i' : '');
        if (!found.has(key)) found.set(key, { m, inst: !!o.isInstancedMesh, color: !!o.instanceColor, fog: !!a.scene.fog, fogExp2, name: `${id}:${o.name || o.type}`, points: !!o.isPoints });
      }
    });
  }
  const inc = (src) => { let s = src, g = 0; while (/#include <(\w+)>/.test(s) && g++ < 10) s = s.replace(/#include <(\w+)>/g, (_, n) => { assert.ok(n in THREE.ShaderChunk, 'missing chunk ' + n); return THREE.ShaderChunk[n]; }); return s; };
  const common = 'precision highp float;\nprecision highp int;\nprecision highp sampler2D;\n';
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'arenas2-glsl-'));
  const fails = [];
  let n = 0;
  try {
    for (const { m, inst, color, fog, fogExp2, name } of found.values()) {
      const variants = fog && m.fog ? [false, true] : [false]; // linear + exp2 fog paths
      for (const exp2 of variants) {
        if (exp2 && !fogExp2) continue;
        const defs = Object.entries(m.defines || {}).map(([k, v]) => `#define ${k} ${v}`).join('\n') + '\n' + (inst ? '#define USE_INSTANCING\n' : '') +
          (fog && m.fog ? '#define USE_FOG\n' : '') + (exp2 ? '#define FOG_EXP2\n' : '') + (color ? '#define USE_INSTANCING_COLOR\n' : '');
        const vpre = '#version 300 es\n#define attribute in\n#define varying out\n#define texture2D texture\n' + common + defs +
          'uniform mat4 modelMatrix;uniform mat4 modelViewMatrix;uniform mat4 projectionMatrix;uniform mat4 viewMatrix;uniform mat3 normalMatrix;uniform vec3 cameraPosition;uniform bool isOrthographic;\n' +
          (inst ? 'in mat4 instanceMatrix;\n' : '') + (color ? 'in vec3 instanceColor;\n' : '') + 'in vec3 position;in vec3 normal;in vec2 uv;\n';
        const fpre = '#version 300 es\n#define varying in\nlayout(location = 0) out highp vec4 pc_fragColor;\n#define gl_FragColor pc_fragColor\n#define texture2D texture\n' + common + defs +
          'uniform mat4 viewMatrix;uniform vec3 cameraPosition;uniform bool isOrthographic;\nvec4 linearToOutputTexel(vec4 v){return v;}\nvec3 toneMapping(vec3 c){return c;}\nvec4 LinearTransferOETF(vec4 v){return v;}\nvec4 sRGBTransferOETF(vec4 v){return v;}\n';
        for (const [stage, pre, src] of [['vert', vpre, m.vertexShader], ['frag', fpre, m.fragmentShader]]) {
          n++;
          const f = path.join(dir, `sh_${n}.${stage}`);
          fs.writeFileSync(f, pre + inc(src));
          try { execFileSync('glslangValidator', [f], { stdio: 'pipe' }); }
          catch (e) { fails.push(`${name} ${stage}${exp2 ? ' (exp2)' : ''}:\n` + String(e.stdout).split('\n').filter((l) => /ERROR/.test(l)).slice(0, 5).join('\n')); }
        }
      }
    }
  } finally { fs.rmSync(dir, { recursive: true, force: true }); }
  console.log(`glsl: ${found.size} material uses, ${n} shader stages, ${fails.length} failed`);
  assert.ok(found.size >= 30, 'expected many shader materials, got ' + found.size);
  assert.deepEqual(fails, []);
});

test('arena registry routes v2 ids here', async () => {
  const reg = await import('../src/models/arenaRegistry.js');
  for (const id of IDS) {
    assert.equal(reg.ALL_ARENAS[id]?.name, ARENAS2[id].name);
    const a = reg.buildAnyArena(id, 'low');
    assert.equal(a.id, id); a.dispose();
  }
});
