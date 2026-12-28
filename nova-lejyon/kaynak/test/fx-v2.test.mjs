// node --test test/fx-v2.test.mjs — fx.js v2 (status loops, reactions, weather, decals, afterimages, portals, flares, waves) + GLSL validation
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { execSync } from 'node:child_process';
import * as THREE from 'three';
import { createFX, FX_QUALITY } from '../src/fx/fx.js';
import * as EL from '../src/combat/elements.js';

const STATUS_IDS = Object.keys(EL.STATUSES || {});
const WEATHER = ['rain', 'snow', 'ash', 'embers', 'spores'];

function makeScene() {
  const scene = new THREE.Scene();
  const cam = new THREE.PerspectiveCamera(55, 16 / 9, 0.1, 500); cam.position.set(0, 8, 12); cam.lookAt(0, 0, 0);
  scene.add(cam);
  return { scene, cam };
}
function makeUnit(scene, x = 0, z = 0) {
  const root = new THREE.Group(); root.position.set(x, 0, z);
  const mat = new THREE.MeshStandardMaterial();
  const parts = [[new THREE.BoxGeometry(0.6, 0.8, 0.35), 1.2], [new THREE.SphereGeometry(0.22, 8, 6), 1.8], [new THREE.CylinderGeometry(0.1, 0.1, 0.8, 6), 0.4],
    [new THREE.CylinderGeometry(0.1, 0.1, 0.8, 6), 0.4], [new THREE.BoxGeometry(0.05, 0.05, 0.05), 1.0]];
  parts.forEach(([g, y], i) => { const m = new THREE.Mesh(g, mat); m.position.set((i - 2) * 0.15, y, 0); root.add(m); });
  scene.add(root);
  return { pos: root.position, radius: 0.5, alive: true, side: 'enemy', rig: { root, height: 2, radius: 0.5 } };
}
function hasNaN(obj) {
  let bad = false;
  obj.traverse((o) => {
    const e = o.matrixWorld.elements; for (let i = 0; i < 16; i++) if (!Number.isFinite(e[i])) bad = true;
    const p = o.geometry?.attributes?.position?.array; if (p) for (let i = 0; i < p.length; i++) if (!Number.isFinite(p[i])) { bad = true; break; }
  });
  return bad;
}
const run = (fx, scene, frames, cb) => { for (let f = 0; f < frames; f++) { cb?.(f); fx.update(1 / 60); scene.updateMatrixWorld(true); } };

for (const quality of ['low', 'medium', 'high', 'ultra']) {
  test(`status loops for every elements.js status (${quality})`, () => {
    const { scene, cam } = makeScene();
    const fx = createFX(scene, cam, { quality });
    assert.equal(fx.quality, quality);
    const rootKids = fx.root.children.length;
    const cap = FX_QUALITY[quality].status;
    const ids = [...STATUS_IDS, 'enrage', 'bilinmeyen'];
    assert.ok(STATUS_IDS.length >= 14, 'elements exposes statuses');
    const units = ids.map((_, i) => makeUnit(scene, (i % 6) * 2 - 5, Math.floor(i / 6) * 2));
    const handles = ids.map((id, i) => fx.status(units[i], id));
    const live = Math.min(cap, ids.length);
    for (let i = 0; i < ids.length; i++) {
      const h = handles[i];
      if (i < live) { assert.equal(typeof h, 'function', `${ids[i]} returns stop()`); assert.equal(typeof h.stop, 'function'); }
      else assert.equal(h, undefined, 'over budget → undefined (elements.js falls back to tint)');
    }
    // move units, knock one up, hide one (benched) — nothing may break
    run(fx, scene, 120, (f) => { units[0].pos.x = Math.sin(f * 0.1) * 3; units[1].pos.y = Math.max(0, Math.sin(f * 0.05) * 2); units[2].benched = f > 60; });
    assert.ok(!hasNaN(fx.root), 'no NaN');
    assert.equal(fx.stats.statuses, live);
    // freeze builds an ice shell, mark / weaken / armorbreak / silence build billboard icons
    const recs = fx._debug.statusRecs.filter(r => r.on);
    const byId = Object.fromEntries(recs.map(r => [r.id, r]));
    if (byId.freeze) assert.ok(byId.freeze.shell && byId.freeze.shell.scale.x > 0.5, 'freeze ice shell');
    for (const id of ['mark', 'weaken', 'armorbreak', 'silence']) if (byId[id]) assert.ok(byId[id].icon, id + ' icon');
    for (const id of ['slow', 'chill']) if (byId[id]) assert.ok(byId[id].gring, id + ' ground ring');
    for (const h of handles) h?.stop?.();
    handles[0]?.(); // double stop is harmless
    run(fx, scene, 40);
    assert.equal(fx.stats.statuses, 0, 'all statuses faded out');
    assert.equal(fx.root.children.length, rootKids);
    // dead unit auto-stops; time option auto-stops
    const u = makeUnit(scene); const h1 = fx.status(u, 'burn'); fx.status(u, 'stun', { time: 0.3 });
    run(fx, scene, 40); assert.equal(fx.stats.statuses, 1, 'timed status ended');
    u.alive = false; run(fx, scene, 30); assert.equal(fx.stats.statuses, 0, 'dead unit status ended'); h1();
    // invalid input never throws
    fx.status(null, 'burn')(); fx.status({}, 'burn').stop(); fx.status(u, null)();
    fx.dispose();
  });
}

test('status de-dupes per unit+id and keeps showing until every handle stops', () => {
  const { scene, cam } = makeScene();
  const fx = createFX(scene, cam, { quality: 'high' });
  const u = makeUnit(scene);
  const a = fx.status(u, 'poison'), b = fx.status(u, 'poison');
  run(fx, scene, 10); assert.equal(fx.stats.statuses, 1);
  a(); run(fx, scene, 30); assert.equal(fx.stats.statuses, 1, 'still referenced');
  b.stop(); run(fx, scene, 30); assert.equal(fx.stats.statuses, 0);
  // recycled record serves a new unit
  const u2 = makeUnit(scene, 4, 0); const c = fx.status(u2, 'poison'); run(fx, scene, 5);
  assert.equal(fx._debug.statusRecs.filter(r => r.on)[0].unit, u2); c();
  fx.dispose();
});

test('elements.js drives fx.status through addStatus/updateStatuses', () => {
  const { scene, cam } = makeScene();
  const fx = createFX(scene, cam, { quality: 'medium' });
  const u = makeUnit(scene); u.hp = 1000; u.maxHp = 1000; u.def = 50; u.uid = 1;
  const ctx = { THREE, fx, time: 0, units: [u], damage: () => 0, inRadius: () => [], stun() {}, slow() {}, addBuff() {} };
  EL.addStatus(ctx, u, 'burn', { time: 0.5 });
  EL.addStatus(ctx, u, 'mark', { time: 0.5 });
  run(fx, scene, 3);
  assert.equal(fx.stats.statuses, 2, 'elements started both visuals');
  for (let f = 0; f < 60; f++) { ctx.time += 1 / 60; EL.updateStatuses(ctx, 1 / 60); fx.update(1 / 60); }
  run(fx, scene, 30);
  assert.equal(fx.stats.statuses, 0, 'expired statuses stopped their visuals');
  fx.dispose();
});

test('decals: kinds, cap per quality, de-dupe, fade out', () => {
  for (const quality of ['low', 'high']) {
    const { scene, cam } = makeScene();
    const fx = createFX(scene, cam, { quality });
    const rootKids = fx.root.children.length, cap = FX_QUALITY[quality].decals;
    const kinds = ['scorch', 'frost', 'cracks', 'glyph', 'crack', 'burn'];
    for (let i = 0; i < 60; i++) fx.decal(new THREE.Vector3(i * 3, 0, 0), { kind: kinds[i % kinds.length], radius: 1 + (i % 3), life: 1.5 });
    assert.ok(fx.stats.decals <= cap && fx.stats.decals > 0, `decals capped (${fx.stats.decals} ≤ ${cap})`);
    fx.decal(new THREE.Vector3(500, 0, 0), { kind: 'scorch' }); const n = fx.stats.decals;
    fx.decal(new THREE.Vector3(500.2, 0, 0), { kind: 'scorch' }); fx.scorch(new THREE.Vector3(500.1, 0, 0), { radius: 2 });
    assert.equal(fx.stats.decals, n, 'same spot is refreshed, not stacked');
    assert.equal(fx.root.children.length, rootKids, 'decals live in their own group');
    run(fx, scene, 60);
    assert.ok(!hasNaN(fx.root));
    run(fx, scene, 600);
    assert.equal(fx.stats.decals, 0, 'decals faded out');
    fx.decal(null); fx.decal(new THREE.Vector3(NaN, 0, 0));
    fx.dispose();
  }
});

test('weather follows the camera, stays capped, fades out', () => {
  const { scene, cam } = makeScene();
  const fx = createFX(scene, cam, { quality: 'medium' });
  const max = FX_QUALITY.medium.weather;
  assert.equal(fx.weather('fırtına'), null, 'unknown kind → off');
  for (const k of WEATHER) {
    assert.equal(fx.weather(k), k);
    assert.ok(fx.stats.weatherCount > 0 && fx.stats.weatherCount <= max);
    run(fx, scene, 30, (f) => { cam.position.x = f * 2; cam.updateMatrixWorld(); }); // camera flies 60 m
    const pts = fx.root.getObjectByName('fx-weather-points');
    const arr = pts.geometry.attributes.position.array, n = fx.stats.weatherCount;
    let inside = 0;
    const dir = new THREE.Vector3(); cam.getWorldDirection(dir); dir.y = 0; dir.normalize();
    const cx = cam.position.x + dir.x * 7, cz = cam.position.z + dir.z * 7;
    for (let i = 0; i < n; i++) { const x = arr[i * 3], z = arr[i * 3 + 2]; if (Math.abs(x - cx) <= 16.5 && Math.abs(z - cz) <= 16.5 && Number.isFinite(arr[i * 3 + 1])) inside++; }
    assert.equal(inside, n, `${k}: every particle wraps around the camera`);
  }
  assert.equal(fx.weather('ash'), 'ash'); run(fx, scene, 10);
  fx.clear(); assert.equal(fx.weatherKind, 'ash', 'clear keeps the weather setting');
  fx.weather(null); run(fx, scene, 120);
  assert.equal(fx.weatherKind, null); assert.equal(fx.root.getObjectByName('fx-weather-points').visible, false);
  fx.setQuality('low'); fx.weather('rain'); assert.ok(fx.stats.weatherCount <= FX_QUALITY.low.weather);
  fx.dispose();
});

test('reaction, flare, impact, wave, shockwave, portal, layered explosion, afterimage all play and expire', () => {
  const { scene, cam } = makeScene();
  const fx = createFX(scene, cam, { quality: 'high' });
  const rootKids = fx.root.children.length;
  const u = makeUnit(scene, 2, 1); scene.updateMatrixWorld(true);
  const p = new THREE.Vector3(0, 0, 0);
  fx.reaction(p, 'Buhar Patlaması', '#f0f0f0');
  fx.reaction(u, 'Elektroşok', '#7fd8ff');
  fx.reaction(new THREE.Vector3(1, 1, 1));
  fx.flare(new THREE.Vector3(0, 3, 0), '#ffd', 3); fx.flare(u.rig.root, '#f0f', 2, { life: 0.3 });
  fx.impact(new THREE.Vector3(0, 1, 0), new THREE.Vector3(1, 0, 0), { color: '#fc8', heavy: true });
  fx.impact(new THREE.Vector3(0, 1, 0), 1.2, {}); fx.impact(p, null, { heavy: true });
  fx.wave(p, 0.5, { color: '#7ff', speed: 18, length: 10, width: 4 }); fx.energyWave(p, new THREE.Vector3(0, 0, 1), {});
  fx.shockwave(p, { color: '#fff', radius: 6 });
  const close = fx.portal(new THREE.Vector3(3, 0, 3), { color: '#9b6bff', radius: 1.5, life: 5 });
  fx.portal(new THREE.Vector3(-3, 0, 3), { dir: 1, life: 0.6 });
  fx.explosion(new THREE.Vector3(0, 1, 0), { color: '#f60', radius: 3, big: true });
  fx.explosion(new THREE.Vector3(0, 12, 0), { color: '#0ff', radius: 2 }); // airborne: no ground parts
  const stopG = fx.afterimage(u, '#7fe8ff', 5, { interval: 0.03, life: 0.3 });
  fx.afterimage(u, '#ff0', 99);
  run(fx, scene, 8, (f) => { u.pos.x += 0.2; });
  assert.ok(fx.stats.ghosts >= 2, 'ghost copies spawned over time');
  const ghosts = fx._debug.ghostCopies.filter(c => c.on);
  for (const c of ghosts) assert.ok(c.meshes.filter(m => m.visible).length <= FX_QUALITY.high.ghostMeshes);
  assert.ok(fx._debug.ghostCopies.length <= FX_QUALITY.high.ghostCopies, 'ghost copies capped');
  assert.ok(fx.stats.decals >= 1, 'ground explosion left a scorch decal');
  run(fx, scene, 30);
  assert.ok(!hasNaN(fx.root), 'no NaN');
  close(); close.stop();
  stopG();
  run(fx, scene, 240);
  assert.equal(fx.root.children.length, rootKids, 'every transient v2 effect expired');
  assert.equal(fx.stats.ghosts, 0);
  // bad inputs never throw
  fx.reaction(null, 'x'); fx.flare(null); fx.flare(new THREE.Vector3(NaN, 0, 0)); fx.impact(null); fx.wave(null); fx.shockwave(null);
  fx.portal(null)(); fx.afterimage(null)(); fx.afterimage({ rig: {} })(); fx.explosion(null);
  fx.clear(); fx.dispose();
  assert.ok(!scene.children.includes(fx.root));
});

test('quality from globalThis.__NL_QUALITY', () => {
  const { scene, cam } = makeScene();
  globalThis.__NL_QUALITY = 'low';
  const fx = createFX(scene, cam);
  assert.equal(fx.quality, 'low');
  delete globalThis.__NL_QUALITY;
  fx.dispose();
});

// ------------------------------------------------------------------ GLSL ES 3.00 validation (same prefix scheme as tools/glsl-check.mjs)
let hasValidator = true;
try { execSync('glslangValidator --version', { stdio: 'pipe' }); } catch (e) { hasValidator = false; }
test('every fx ShaderMaterial compiles as GLSL ES 3.00', { skip: !hasValidator && 'glslangValidator missing' }, () => {
  const { scene, cam } = makeScene();
  const fx = createFX(scene, cam, { quality: 'ultra' });
  const u = makeUnit(scene);
  const p = new THREE.Vector3(0, 0, 0);
  // touch every effect so every material kind exists
  for (const id of [...STATUS_IDS, 'enrage', 'x']) fx.status(makeUnit(scene), id);
  for (const k of ['lightning', 'fire', 'ice', 'energy', 'shadow', 'cosmic', 'nature', 'tech', 'water', 'sound', 'light', 'void', 'time', 'crystal', 'rope', 'chaos', 'physical']) fx.byKey(k, p, { big: true });
  fx.slash(p, 0, {}); fx.ring(p, {}); fx.pillar(p, {}); fx.beam(p, new THREE.Vector3(5, 1, 0), {}); fx.lightning(p, new THREE.Vector3(5, 1, 0), {});
  fx.trail(new THREE.Object3D(), {}); fx.aura(u, '#fff'); fx.telegraph({ shape: 'cone', pos: p, radius: 3, time: 1 });
  fx.reaction(p, 'Rezonans', '#fbf'); fx.flare(p, '#fff', 2); fx.impact(p, 0, { heavy: true }); fx.wave(p, 0, {}); fx.shockwave(p, {});
  fx.portal(p, {}); fx.explosion(p, { big: true }); fx.afterimage(u, '#0ff', 3);
  for (const k of ['scorch', 'frost', 'cracks', 'glyph']) fx.decal(p.clone().setX(Math.random() * 50), { kind: k });
  fx.weather('rain');
  fx.update(1 / 60);
  const mats = new Map();
  const add = (m, inst) => { if (m && m.isShaderMaterial) { const key = m.vertexShader + '\u0000' + m.fragmentShader + JSON.stringify(m.defines || {}) + inst; if (!mats.has(key)) mats.set(key, { m, inst }); } };
  fx.root.traverse(o => { const ms = Array.isArray(o.material) ? o.material : [o.material]; for (const m of ms) add(m, !!o.isInstancedMesh); });
  for (const m of fx._debug.materials) add(m, false);
  assert.ok(mats.size >= 16, `found ${mats.size} distinct shader programs`);
  const inc = (src) => { let s = src, g = 0; while (/#include <(\w+)>/.test(s) && g++ < 10) s = s.replace(/#include <(\w+)>/g, (_, n) => THREE.ShaderChunk[n] ?? ''); return s; };
  const common = 'precision highp float;\nprecision highp int;\nprecision highp sampler2D;\n';
  const fails = []; let n = 0;
  for (const { m, inst } of mats.values()) {
    const defs = Object.entries(m.defines || {}).map(([k, v]) => `#define ${k} ${v}`).join('\n') + '\n' + (inst ? '#define USE_INSTANCING\n' : '');
    const vpre = '#version 300 es\n#define attribute in\n#define varying out\n#define texture2D texture\n' + common + defs +
      'uniform mat4 modelMatrix;uniform mat4 modelViewMatrix;uniform mat4 projectionMatrix;uniform mat4 viewMatrix;uniform mat3 normalMatrix;uniform vec3 cameraPosition;uniform bool isOrthographic;\n' +
      (inst ? 'in mat4 instanceMatrix;\n' : '') + 'in vec3 position;in vec3 normal;in vec2 uv;\n';
    const fpre = '#version 300 es\n#define varying in\nlayout(location = 0) out highp vec4 pc_fragColor;\n#define gl_FragColor pc_fragColor\n#define texture2D texture\n' + common + defs +
      'uniform mat4 viewMatrix;uniform vec3 cameraPosition;uniform bool isOrthographic;\nvec4 linearToOutputTexel(vec4 v){return v;}\nvec4 LinearTransferOETF(vec4 v){return v;}\nvec4 sRGBTransferOETF(vec4 v){return v;}\n';
    for (const [stage, pre, src] of [['vert', vpre, m.vertexShader], ['frag', fpre, m.fragmentShader]]) {
      n++; const f = `/tmp/fxv2_${process.pid}_${n}.${stage}`; fs.writeFileSync(f, pre + inc(src));
      try { execSync(`glslangValidator ${f}`, { stdio: 'pipe' }); fs.unlinkSync(f); }
      catch (e) { fails.push(`${f}: ` + String(e.stdout).split('\n').filter(l => /ERROR/.test(l)).slice(0, 4).join(' | ')); }
    }
  }
  assert.deepEqual(fails, [], 'shader compile errors');
  fx.dispose();
});
