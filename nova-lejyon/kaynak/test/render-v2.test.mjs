// render-v2: preset logic, dynamic-resolution state machine (fake timings), globals, shader validity.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execSync } from 'node:child_process';
import * as THREE from 'three';
import * as RM from '../src/core/render.js';

const { R, PRESETS, PRESET_IDS, autoPreset, resolvePreset, dprBounds, createDynRes, setPreset, setQuality, presetConfig } = RM;

test('v1 API still exported', () => {
  for (const k of ['R', 'initRender', 'show', 'onFrame', 'setQuality', 'resize']) assert.ok(k in RM, k);
  assert.equal(typeof R.setPreset, 'function');
  assert.equal(typeof R.screenshot, 'function');
  assert.equal(R.screenshot(), null, 'no renderer → null');
  const un = RM.onFrame(() => {}); assert.equal(R.frameFns.size, 1); un(); assert.equal(R.frameFns.size, 0);
  assert.deepEqual(Object.keys(R.stats).sort(), ['dpr', 'drawCalls', 'fps', 'preset', 'tris']);
});

test('auto preset: mobile → medium, low-memory mobile → low, desktop → high', () => {
  assert.equal(autoPreset({ mobile: true, deviceMemory: 4 }), 'medium');
  assert.equal(autoPreset({ mobile: true, deviceMemory: 0 }), 'medium');
  assert.equal(autoPreset({ mobile: true, deviceMemory: 2 }), 'low');
  assert.equal(autoPreset({ mobile: false, deviceMemory: 8 }), 'high');
  assert.equal(autoPreset({ mobile: false, deviceMemory: 1 }), 'high');
});

test('saved setting overrides auto; auto/unknown fall back', () => {
  const phone = { mobile: true, deviceMemory: 6 }, pc = { mobile: false };
  assert.equal(resolvePreset('ultra', phone), 'ultra');
  assert.equal(resolvePreset('low', pc), 'low');
  assert.equal(resolvePreset('auto', phone), 'medium');
  assert.equal(resolvePreset(undefined, pc), 'high');
  assert.equal(resolvePreset('bogus', pc), 'high');
});

test('presets: shadows/post/AA/AO ladder and dpr bounds', () => {
  assert.deepEqual(PRESET_IDS, ['low', 'medium', 'high', 'ultra']);
  assert.equal(PRESETS.low.post, false); assert.equal(PRESETS.low.shadows, false);
  assert.equal(PRESETS.medium.shadows, false); assert.equal(PRESETS.medium.aa, 'fxaa');
  assert.equal(PRESETS.high.shadows, true); assert.equal(PRESETS.high.aa, 'fxaa');
  assert.equal(PRESETS.ultra.aa, 'smaa'); assert.equal(PRESETS.ultra.ao, true);
  assert.ok(PRESETS.ultra.shadowSize > PRESETS.high.shadowSize);
  for (const p of PRESET_IDS) assert.ok(['low', 'medium', 'high'].includes(PRESETS[p].q), 'R.quality stays v1 enum');
  assert.deepEqual(dprBounds('medium', 3), { min: 0.6, max: 1.5 });
  assert.deepEqual(dprBounds('high', 1), { min: 0.75, max: 1 });
  assert.deepEqual(dprBounds('ultra', 2.5), { min: 0.85, max: 2 });
  assert.deepEqual(dprBounds('low', 3), { min: 0.6, max: 1 });
  assert.equal(presetConfig('nope'), PRESETS.high);
});

test('setPreset sets R + __NL_QUALITY / __NL_SHADOWS (no renderer)', () => {
  const seen = [];
  for (const p of PRESET_IDS) {
    assert.equal(setPreset(p), p);
    assert.equal(R.preset, p); assert.equal(R.stats.preset, p);
    assert.equal(globalThis.__NL_QUALITY, p);
    assert.equal(globalThis.__NL_SHADOWS, PRESETS[p].shadows);
    seen.push(R.quality);
  }
  assert.deepEqual(seen, ['low', 'medium', 'high', 'high']);
  assert.equal(setQuality('medium'), 'medium'); assert.equal(globalThis.__NL_QUALITY, 'medium'); assert.equal(globalThis.__NL_SHADOWS, false);
  const auto = setQuality('auto'); assert.equal(auto, autoPreset()); assert.equal(globalThis.__NL_QUALITY, auto);
  assert.equal(setPreset('garbage'), autoPreset());
});

// feed n seconds of frames at a given fps; returns list of changes
function run(dr, fps, seconds) {
  const out = []; const dt = 1 / fps; const n = Math.round(seconds * fps);
  for (let i = 0; i < n; i++) { const v = dr.sample(dt); if (v != null) out.push(v); }
  return out;
}

test('dynamic resolution: drops after ~2 s below 45 fps, stepwise to min', () => {
  const dr = createDynRes({ min: 0.75, max: 2, start: 2 });
  assert.equal(dr.dpr, 2);
  assert.deepEqual(run(dr, 60, 5), [], 'steady 60 fps at max → no change');
  const first = run(dr, 30, 1.5); assert.deepEqual(first, [], 'no drop before 2 s');
  const more = run(dr, 30, 1.0); assert.equal(more.length, 1); assert.equal(more[0], 1.85);
  const all = run(dr, 20, 40);
  assert.ok(all.length >= 5, 'keeps stepping down');
  for (let i = 1; i < all.length; i++) assert.ok(all[i] < all[i - 1]);
  assert.equal(dr.dpr, 0.75, 'clamped at preset min');
  assert.deepEqual(run(dr, 20, 10), [], 'no change below min');
});

test('dynamic resolution: rises when > 58 fps, with hysteresis after a drop', () => {
  const dr = createDynRes({ min: 0.6, max: 1.5, start: 1.0 });
  // 1.0 < max, steady 60 fps → rises after ~3 s per step
  const up = run(dr, 60, 3.6); assert.deepEqual(up, [1.1]);
  run(dr, 60, 20); assert.equal(dr.dpr, 1.5, 'reaches max');
  // drop once, then good fps again: re-raising to the failed level needs 10 s
  run(dr, 30, 2.6); assert.equal(dr.dpr, 1.35);
  const quick = run(dr, 60, 5); assert.deepEqual(quick, [1.45], 'below the failed level: normal 3 s rise');
  assert.deepEqual(run(dr, 60, 6), [], 'back to the failed level (1.5) needs 10 s of good fps');
  assert.deepEqual(run(dr, 60, 6), [1.5]);
});

test('dynamic resolution: middle band holds, long hitches ignored, settle after change', () => {
  const dr = createDynRes({ min: 0.6, max: 2, start: 1.4 });
  assert.deepEqual(run(dr, 50, 10), [], '45..58 fps band → hold');
  for (let i = 0; i < 20; i++) assert.equal(dr.sample(0.5), null, 'tab-switch frames ignored');
  assert.ok(dr.fps > 45, 'ignored frames do not poison the average');
  assert.equal(dr.sample(0), null); assert.equal(dr.sample(NaN), null);
  const dr2 = createDynRes({ min: 0.5, max: 1, start: 1 });
  run(dr2, 10, 2.2); const d1 = dr2.dpr; assert.ok(d1 < 1);
  assert.deepEqual(run(dr2, 10, 0.9), [], '1 s settle after a change');
  dr2.reset(0.6, 1.5, 9); assert.equal(dr2.dpr, 1.5, 'reset clamps start');
});

test('post shaders compile (glslangValidator, GLSL ES 3.00 like three.js)', (t) => {
  try { execSync('glslangValidator --version', { stdio: 'pipe' }); } catch { t.skip('glslangValidator missing'); return; }
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'rv2-'));
  const common = 'precision highp float;\nprecision highp int;\n';
  const vpre = '#version 300 es\n#define attribute in\n#define varying out\n#define texture2D texture\n' + common +
    'uniform mat4 modelViewMatrix;uniform mat4 projectionMatrix;\nin vec3 position;in vec2 uv;\n';
  const fpre = '#version 300 es\n#define varying in\nlayout(location = 0) out highp vec4 pc_fragColor;\n#define gl_FragColor pc_fragColor\n#define texture2D texture\n' + common;
  for (const sh of [RM.GRADE_SHADER, RM.AO_SHADER, RM.AO_COMPOSITE_SHADER, RM.BLOOM_HP_SHADER]) {
    assert.match(sh.fragmentShader, /NL_POST/);
    for (const [stage, pre, src] of [['vert', vpre, sh.vertexShader], ['frag', fpre, sh.fragmentShader]]) {
      const f = path.join(dir, `${sh.name}.${stage}`); fs.writeFileSync(f, pre + src);
      try { execSync(`glslangValidator ${f}`, { stdio: 'pipe' }); }
      catch (e) { assert.fail(`${sh.name} ${stage}:\n${e.stdout}`); }
    }
  }
  fs.rmSync(dir, { recursive: true, force: true });
});

test('show() without renderer keeps v1 behavior (no throw, scene/camera set)', () => {
  const sc = new THREE.Scene(), cam = new THREE.PerspectiveCamera();
  RM.show(sc, cam, { bloom: { strength: 1 } });
  assert.equal(R.scene, sc); assert.equal(R.camera, cam); assert.equal(R.composer, null);
  R.scene = null; R.camera = null;
});

test('post shaders: names, NL_POST markers, AO composite shares the AO vertex stage', () => {
  const names = [RM.GRADE_SHADER, RM.AO_SHADER, RM.AO_COMPOSITE_SHADER, RM.BLOOM_HP_SHADER].map(s => s.name);
  assert.equal(new Set(names).size, 4);
  assert.equal(RM.AO_COMPOSITE_SHADER.vertexShader, RM.AO_SHADER.vertexShader);
  for (const k of ['tDiffuse', 'tDepth', 'tAO', 'aoTexel', 'invProj', 'aoStrength', 'hazeDensity']) assert.ok(k in RM.AO_COMPOSITE_SHADER.uniforms, k);
  for (const k of ['tDiffuse', 'luminosityThreshold', 'smoothWidth']) assert.ok(k in RM.BLOOM_HP_SHADER.uniforms, k);
  // AO reads depth at full-res texel centres (no row flips) → needs the depth size
  assert.ok('depthRes' in RM.AO_SHADER.uniforms);
  assert.match(RM.AO_SHADER.fragmentShader, /snapUV/);
});

test('bloom: grade.bloom number scales, object overrides / caps radius, caller kept otherwise', () => {
  const caller = { strength: 0.65, radius: 0.45, threshold: 0.82 };
  const base = RM.resolveBloom(caller, undefined);
  assert.deepEqual(base, RM.bloomParams(caller));
  assert.deepEqual(RM.resolveBloom(caller, true), base);
  // number: strength scale only (as before)
  const n = RM.resolveBloom(caller, 1.2);
  assert.equal(n.radius, base.radius); assert.equal(n.threshold, base.threshold);
  assert.ok(Math.abs(n.strength - base.strength * 1.2) < 0.011);
  assert.deepEqual(RM.resolveBloom(caller, NaN), base);
  // object: v1-domain values replace the caller's (arenas2 style)
  const o = RM.resolveBloom(caller, { strength: 0.8, radius: 0.55, threshold: 0.8 });
  assert.deepEqual(o, RM.bloomParams({ strength: 0.8, radius: 0.55, threshold: 0.8 }));
  // object with a lower radius (+ scale): tighter halo, same threshold
  const k = RM.resolveBloom(caller, { scale: 0.95, radius: 0.15 });
  assert.ok(k.radius < base.radius); assert.equal(k.threshold, base.threshold);
  assert.ok(k.strength < base.strength);
  // maxRadius caps, never raises; threshold override
  const c = RM.resolveBloom(caller, { maxRadius: 0.1, threshold: 0.9 });
  assert.ok(c.radius < base.radius); assert.ok(c.threshold > base.threshold);
  assert.equal(RM.resolveBloom(caller, { maxRadius: 2 }).radius, base.radius);
  // unknown keys ignored; caller object not mutated
  RM.resolveBloom(caller, { foo: 1, radius: 0.1 }); assert.equal(caller.radius, 0.45);
});

test('shadow normal bias grows with the window texel, keeps the scene floor, is capped', () => {
  const nb = RM.shadowNormalBias;
  const small = nb(24 / 2048, 2.6, 0.7, 0.03, -0.0004, 139), big = nb(72 / 2048, 2.6, 0.7, 0.03, -0.0004, 139);
  assert.equal(small, 0.03, 'tight window: scene value is enough');
  assert.ok(big > 0.03 && big <= 0.2, 'wide window: raised');
  assert.ok(nb(0.04, 2.6, 0.7, 0, 0, 0) > nb(0.04, 2.6, 0.7, 0, -0.0008, 139), 'a depth bias covers part of it');
  assert.ok(nb(0.04, 3.4, 0.9) > nb(0.04, 1, 0.9), 'wider PCF needs more');
  assert.equal(nb(1, 3, 1), 0.2, 'cap');
  assert.equal(nb(0.01, 2, 0.7, 0.06), 0.06, 'never below the scene value');
  assert.ok(Number.isFinite(nb(NaN, NaN, NaN)));
});
