// node --test test/arenas-3.test.mjs — arenas3.js: 5 v2 arenas × 3 qualities, budgets, clear centre, spawns, shaders (glslangValidator).
import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execSync } from 'node:child_process';

const { ARENAS3, buildArena3 } = await import('../src/models/arenas3.js');
const IDS = ['kozmos', 'kapi', 'savas', 'kristalg', 'karadelik'];
const QS = ['low', 'medium', 'high'];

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
  let calls = 0, tris = 0, shadowCasters = 0;
  scene.traverse((o) => {
    if (!o.visible || !(o.isMesh || o.isPoints || o.isLine)) return;
    calls += Array.isArray(o.material) ? o.material.length : 1;
    if (o.castShadow) shadowCasters++;
    if (o.isMesh) {
      const g = o.geometry, n = g.index ? g.index.count / 3 : g.attributes.position.count / 3;
      const mult = o.isInstancedMesh ? o.count : g.isInstancedBufferGeometry ? g.instanceCount : 1;
      tris += n * mult;
    }
  });
  return { calls, tris: Math.round(tris), shadowCasters };
}

// Every prop vertex must stay out of the play cylinder (r < R-0.6, 0.08 < y < 5).
const SKIP = new Set(['ground', 'groundFx', 'edgeRing', 'edgeWall', 'sky']);
function centreViolations(a) {
  const R = a.bounds.radius, bad = [];
  const m = new THREE.Matrix4(), v = new THREE.Vector3();
  a.scene.updateMatrixWorld(true);
  a.scene.traverse((o) => {
    if (!o.isMesh || SKIP.has(o.name)) return;
    const g = o.geometry;
    if (g.isInstancedBufferGeometry) {
      const b = g.attributes.aBase;
      for (let i = 0; i < g.instanceCount; i++) {
        v.set(b.getX(i), b.getY(i), b.getZ(i)).applyMatrix4(o.matrixWorld);
        if (Math.hypot(v.x, v.z) < R - 0.6 && v.y > 0.08 && v.y < 5) { bad.push(o.name + '#' + i); break; }
      }
      return;
    }
    const pos = g.attributes.position, step = Math.max(1, Math.floor(pos.count / 64));
    const n = o.isInstancedMesh ? o.count : 1;
    for (let i = 0; i < n; i++) {
      if (o.isInstancedMesh) { o.getMatrixAt(i, m); m.premultiply(o.matrixWorld); } else m.copy(o.matrixWorld);
      for (let j = 0; j < pos.count; j += step) {
        v.fromBufferAttribute(pos, j).applyMatrix4(m);
        if (Math.hypot(v.x, v.z) < R - 0.6 && v.y > 0.08 && v.y < 5) { bad.push((o.name || o.geometry.type) + '#' + i); return; }
      }
    }
  });
  return bad;
}

function checkArena(id, q, log) {
  const t0 = performance.now();
  const a = buildArena3(id, q);
  const ms = performance.now() - t0;
  assert.equal(a.id, id);
  assert.equal(a.name, ARENAS3[id].name);
  assert.ok(a.scene.isScene, 'scene');
  assert.ok(a.bounds.radius >= 22 && a.bounds.radius <= 28, 'radius ' + a.bounds.radius);
  assert.ok(a.spawnPoints.length >= 10, 'spawn count');
  for (const p of a.spawnPoints) assert.ok(p.isVector3 && p.length() < a.bounds.radius - 1 && p.y === 0, 'spawn inside');
  assert.ok(a.heroSpawn.isVector3 && a.heroSpawn.length() < a.bounds.radius - 1);
  for (const p of a.spawnPoints) assert.ok(p.distanceTo(a.heroSpawn) > 4, 'spawn too close to hero');
  assert.ok(a.scene.fog && a.scene.fog.isFogExp2, 'fog');
  assert.ok(a.scene.getObjectByName('sky')?.material?.isShaderMaterial, 'shader sky');
  assert.ok(a.scene.getObjectByName('ground'), 'ground');
  const g = a.scene.userData.grade;
  assert.ok(g && typeof g.exposure === 'number' && typeof g.tint === 'string', 'grade');
  let lights = 0, shadowLights = 0;
  a.scene.traverse((o) => { if (o.isLight) { lights++; if (o.castShadow) shadowLights++; } });
  assert.ok(lights >= 3, 'lights');
  assert.equal(shadowLights, q === 'high' ? 1 : 0, 'shadows only on high');
  let t = 0;
  for (let i = 0; i < 40; i++) { t += 1 / 30; a.update(1 / 30, t); }
  a.update(0.016); a.update(NaN); a.update(5, 1e4); // robustness: bad dt and a very long session time
  let nan = false;
  a.scene.traverse((o) => {
    if (!isFinite(o.position.x + o.position.y + o.position.z)) nan = true;
    if (o.isInstancedMesh) for (const x of o.instanceMatrix.array) if (!isFinite(x)) { nan = true; break; }
  });
  assert.ok(!nan, 'NaN in ' + id);
  const s = stats(a.scene);
  log?.(`${id.padEnd(10)} ${q.padEnd(6)} calls=${String(s.calls).padStart(3)} casters=${String(s.shadowCasters).padStart(2)} tris=${String(s.tris).padStart(6)} build=${ms.toFixed(0)}ms`);
  assert.ok(s.calls <= 150, `${id}/${q} draw calls ${s.calls}`);
  assert.ok(s.tris <= 300000, `${id}/${q} tris ${s.tris}`);
  const bad = centreViolations(a);
  assert.deepEqual(bad, [], `${id}/${q} props inside play area`);
  return a;
}

test('ARENAS3 metadata (Turkish names/descs)', () => {
  assert.deepEqual(Object.keys(ARENAS3).sort(), [...IDS].sort());
  for (const id of IDS) {
    assert.equal(ARENAS3[id].id, id);
    assert.ok(ARENAS3[id].name.length > 3 && ARENAS3[id].desc.length > 30);
  }
  const u = buildArena3('yok-boyle-bir-arena', 'low'); assert.equal(u.id, 'kozmos'); u.dispose();
  const v = buildArena3('kapi', 'ultra'); assert.equal(v.id, 'kapi'); v.dispose();
});

test('build all arenas without DOM', () => {
  for (const id of IDS) for (const q of QS) { const a = checkArena(id, q, console.log); a.dispose(); a.dispose(); a.update(0.1, 1); }
});

test('build all arenas with mock canvas DOM', () => {
  mockDOM();
  try { for (const id of IDS) for (const q of QS) checkArena(id, q).dispose(); }
  finally { delete globalThis.document; }
});

test('deterministic layout', () => {
  for (const id of IDS) {
    const a = buildArena3(id, 'medium'), b = buildArena3(id, 'medium');
    assert.deepEqual(a.spawnPoints.map((p) => p.toArray()), b.spawnPoints.map((p) => p.toArray()));
    const ma = [], mb = [];
    a.scene.traverse((o) => { if (o.isInstancedMesh) ma.push(o.count, o.instanceMatrix.array[12]); });
    b.scene.traverse((o) => { if (o.isInstancedMesh) mb.push(o.count, o.instanceMatrix.array[12]); });
    assert.deepEqual(ma, mb);
    a.dispose(); b.dispose();
  }
});

test('arena registry routes v3 ids here', async () => {
  const reg = await import('../src/models/arenaRegistry.js');
  for (const id of IDS) {
    assert.ok(reg.ALL_ARENAS[id], 'listed ' + id);
    const a = reg.buildAnyArena(id, 'low');
    assert.equal(a.id, id); a.dispose();
  }
});

// ── GLSL ES 3.00 validation of every ShaderMaterial (same prefix approach as tools/glsl-check.mjs)
let hasValidator = false;
try { execSync('glslangValidator --version', { stdio: 'pipe' }); hasValidator = true; } catch { /* not installed */ }

test('shaders compile (glslangValidator)', { skip: !hasValidator && 'glslangValidator not installed' }, () => {
  const found = new Map();
  for (const id of IDS) for (const q of ['low', 'high']) {
    const a = buildArena3(id, q); a.update(0.016, 1);
    const fog = a.scene.fog;
    a.scene.traverse((o) => {
      const ms = Array.isArray(o.material) ? o.material : o.material ? [o.material] : [];
      for (const m of ms) if (m.isShaderMaterial) {
        const key = m.vertexShader + '\n//F\n' + m.fragmentShader + JSON.stringify(m.defines || {}) + (o.isInstancedMesh ? 'I' : '') + (o.instanceColor ? 'C' : '');
        if (!found.has(key)) found.set(key, { m, inst: !!o.isInstancedMesh, color: !!o.instanceColor, fog: !!fog && m.fog, exp2: !!fog?.isFogExp2, name: id + ':' + (o.name || o.type) });
      }
    });
  }
  const inc = (src) => { let s = src, g = 0; while (/#include <(\w+)>/.test(s) && g++ < 10) s = s.replace(/#include <(\w+)>/g, (_, n) => THREE.ShaderChunk[n] ?? ''); return s; };
  const common = 'precision highp float;\nprecision highp int;\nprecision highp sampler2D;\n';
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'a3glsl-'));
  const fails = [];
  let n = 0;
  for (const { m, inst, color, fog, exp2, name } of found.values()) {
    const defs = Object.entries(m.defines || {}).map(([k, v]) => `#define ${k} ${v}`).join('\n') + '\n' +
      (inst ? '#define USE_INSTANCING\n' : '') + (color ? '#define USE_INSTANCING_COLOR\n' : '') + (fog ? '#define USE_FOG\n' + (exp2 ? '#define FOG_EXP2\n' : '') : '');
    const vpre = '#version 300 es\n#define attribute in\n#define varying out\n#define texture2D texture\n' + common + defs +
      'uniform mat4 modelMatrix;uniform mat4 modelViewMatrix;uniform mat4 projectionMatrix;uniform mat4 viewMatrix;uniform mat3 normalMatrix;uniform vec3 cameraPosition;uniform bool isOrthographic;\n' +
      (inst ? 'in mat4 instanceMatrix;\n' : '') + (color ? 'in vec3 instanceColor;\n' : '') + 'in vec3 position;in vec3 normal;in vec2 uv;\n';
    const fpre = '#version 300 es\n#define varying in\nlayout(location = 0) out highp vec4 pc_fragColor;\n#define gl_FragColor pc_fragColor\n#define texture2D texture\n' + common + defs +
      'uniform mat4 viewMatrix;uniform vec3 cameraPosition;uniform bool isOrthographic;\nvec4 linearToOutputTexel(vec4 v){return v;}\nvec4 sRGBTransferOETF(vec4 v){return v;}\n';
    for (const [stage, pre, src] of [['vert', vpre, m.vertexShader], ['frag', fpre, m.fragmentShader]]) {
      const f = path.join(dir, `s${n++}.${stage}`);
      fs.writeFileSync(f, pre + inc(src));
      try { execSync(`glslangValidator "${f}"`, { stdio: 'pipe' }); }
      catch (e) { fails.push(`${name} ${stage}: ` + String(e.stdout).split('\n').filter((l) => /ERROR/.test(l)).slice(0, 4).join(' | ')); }
    }
  }
  fs.rmSync(dir, { recursive: true, force: true });
  console.log(`validated ${found.size} shader materials (${n} stages)`);
  assert.deepEqual(fails, []);
});
