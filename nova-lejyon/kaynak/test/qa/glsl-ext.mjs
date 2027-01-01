// QA copy of tools/glsl-check.mjs with wider coverage: every arena in the registry (v1 + arenas2 + arenas3) at 'high',
// all 7 explore maps, battle scenes (destructibles decals, units) from headless sims, fx v2 (all keys + weather/status
// when present), render.js post shaders (GRADE/AO + the pass materials), showcase, and onBeforeCompile-patched
// MeshStandardMaterials (arenas). Prints a JSON summary on the last line.
import * as THREE from 'three';
import fs from 'fs'; import { execSync } from 'child_process';
const quiet = console.warn; console.warn = () => {};
const R = (p) => import(new URL('../../src/' + p, import.meta.url).href);
const AR = await R('models/arenaRegistry.js');
const EX = await R('explore/explore.js');
const { createFX } = await R('fx/fx.js');
const RN = await R('core/render.js');
const found = new Map(); const patched = new Map(); const sources = {};
function collect(root, fog, src) {
  root.traverse(o => {
    const ms = Array.isArray(o.material) ? o.material : o.material ? [o.material] : [];
    for (const m of ms) {
      if (m.isShaderMaterial && !found.has(m.uuid)) { found.set(m.uuid, { m, inst: !!o.isInstancedMesh, fog, name: src + ':' + (o.name || o.type), color: !!o.instanceColor, points: !!o.isPoints }); sources[src] = (sources[src] || 0) + 1; }
      else if (typeof m.onBeforeCompile === 'function' && m.onBeforeCompile.toString().length > 40 && !patched.has(m.uuid) && (m.isMeshStandardMaterial || m.isMeshPhysicalMaterial || m.isMeshBasicMaterial || m.isMeshLambertMaterial)) patched.set(m.uuid, { m, name: src + ':' + (o.name || o.type), inst: !!o.isInstancedMesh, fog });
    }
  });
}
const errs = [];
for (const id of Object.keys(AR.ALL_ARENAS)) { try { const a = AR.buildAnyArena(id, 'high'); a.update?.(0.016, 1); collect(a.scene, !!a.scene.fog, 'arena.' + id); } catch (e) { errs.push('arena ' + id + ': ' + e.message); } }
for (const [id, def] of Object.entries(EX.EXPLORE_MAPS)) { try { const b = def.build('high'); b.update?.(0.016, 1); collect(b.scene, !!b.scene.fog, 'map.' + id); } catch (e) { errs.push('map ' + id + ': ' + e.message); } }
try {
  const B = await R('combat/battle.js');
  for (const arena of ['sehir', 'gemi', 'kozmos', 'lab', 'harabe']) { const h = B.makeSimCtx({ mode: 'story', arena, team: ['vektor'], waves: [{ enemies: [{ id: 'm_robot', level: 1, count: 2 }] }] }); for (let i = 0; i < 10; i++) h.step(1 / 30); collect(h.ctx.scene, !!h.ctx.scene.fog, 'battle.' + arena); h.finish(); }
} catch (e) { errs.push('battle scenes: ' + e.message); }
const sc = new THREE.Scene(); const cam = new THREE.PerspectiveCamera();
const fx = createFX(sc, cam, { quality: 'high' }); const p = new THREE.Vector3(0, 1, 0);
for (const k of ['lightning', 'fire', 'ice', 'energy', 'shadow', 'cosmic', 'nature', 'tech', 'water', 'sound', 'light', 'void', 'time', 'crystal', 'rope', 'chaos', 'physical', 'poison']) try { fx.byKey(k, p, { big: true, to: new THREE.Vector3(3, 1, 3) }); } catch (e) { errs.push('fx.byKey ' + k + ': ' + e.message); }
const dummy = { pos: new THREE.Vector3(), rig: { root: new THREE.Group(), height: 1.8 }, radius: 0.5, alive: true };
for (const [fn, args] of [['weather', ['rain']], ['weather', ['snow']], ['weather', ['ash']], ['status', [dummy, 'burn']], ['status', [dummy, 'freeze']], ['shockwave', [p, {}]], ['decal', [p, {}]], ['flare', [p, {}]], ['energyWave', [p, {}]], ['reaction', [p, 'Buhar Patlaması', '#fff']]]) if (typeof fx[fn] === 'function') try { fx[fn](...args); } catch (e) { errs.push('fx.' + fn + ': ' + e.message); }
fx.slash(p, 0, {}); fx.ring(p, {}); fx.pillar(p, {}); fx.beam(p, new THREE.Vector3(5, 1, 0), {}); fx.lightning(p, new THREE.Vector3(5, 1, 0), {}); fx.explosion(p, {});
fx.telegraph({ shape: 'circle', pos: p, radius: 3, time: 1 }); fx.telegraph({ shape: 'cone', pos: p, dir: 0, radius: 3, time: 1 }); fx.telegraph({ shape: 'line', pos: p, dir: 0, length: 6, width: 2, time: 1 });
for (let i = 0; i < 3; i++) fx.update(0.016); collect(sc, false, 'fx');
for (const k of ['GRADE_SHADER', 'AO_SHADER']) { const s = RN[k]; if (s?.fragmentShader) { const m = new THREE.ShaderMaterial({ uniforms: THREE.UniformsUtils.clone(s.uniforms || {}), vertexShader: s.vertexShader, fragmentShader: s.fragmentShader, defines: s.defines || {} }); found.set(m.uuid, { m, name: 'render.' + k }); sources['render.' + k] = 1; } }
try { const { showcase } = await R('ui/showcase.js'); showcase.init?.(); if (showcase.scene) collect(showcase.scene, !!showcase.scene.fog, 'showcase'); } catch (e) { errs.push('showcase: ' + e.message); }

const inc = (src) => { let s = src, g = 0; while (/#include <(\w+)>/.test(s) && g++ < 12) s = s.replace(/#include <(\w+)>/g, (_, n) => THREE.ShaderChunk[n] ?? (errs.push('missing chunk ' + n), '')); return s.replace(/\baverage\s*\(/g, 'average_qa('); }; // this glslang build reserves `average` (three's common chunk defines it)
const common = 'precision highp float;\nprecision highp int;\nprecision highp sampler2D;\n';
let fails = 0, n = 0; const failures = [];
function check(label, vsrc, fsrc, defs, glsl3, inst, color) {
  const vpre = '#version 300 es\n' + (glsl3 ? '' : '#define attribute in\n#define varying out\n#define texture2D texture\n') + common + defs +
    'uniform mat4 modelMatrix;uniform mat4 modelViewMatrix;uniform mat4 projectionMatrix;uniform mat4 viewMatrix;uniform mat3 normalMatrix;uniform vec3 cameraPosition;uniform bool isOrthographic;\n' +
    (inst ? 'in mat4 instanceMatrix;\n' : '') + (color ? 'in vec3 instanceColor;\n' : '') + 'in vec3 position;in vec3 normal;in vec2 uv;\n';
  const fpre = '#version 300 es\n' + (glsl3 ? '' : '#define varying in\nlayout(location = 0) out highp vec4 pc_fragColor;\n#define gl_FragColor pc_fragColor\n#define texture2D texture\n') + common + defs +
    'uniform mat4 viewMatrix;uniform vec3 cameraPosition;uniform bool isOrthographic;\nvec4 linearToOutputTexel(vec4 v){return v;}\nvec3 toneMapping(vec3 c){return c;}\nvec4 LinearTransferOETF(vec4 v){return v;}\nvec4 sRGBTransferOETF(vec4 v){return v;}\n';
  for (const [stage, pre, src] of [['vert', vpre, vsrc], ['frag', fpre, fsrc]]) {
    n++; const f = `/tmp/qa_sh_${process.pid}_${n}.${stage}`; fs.writeFileSync(f, pre + inc(src));
    try { execSync(`glslangValidator ${f}`, { stdio: 'pipe' }); fs.rmSync(f); }
    catch (e) { fails++; failures.push(`${label} ${stage} (${f}): ` + String(e.stdout).split('\n').filter(l => /ERROR/.test(l)).slice(0, 4).join(' / ')); }
  }
}
for (const { m, inst, fog, name, color } of found.values()) {
  const defs = Object.entries(m.defines || {}).map(([k, v]) => `#define ${k} ${v}`).join('\n') + '\n' + (inst ? '#define USE_INSTANCING\n' : '') + (fog && m.fog ? '#define USE_FOG\n' : '') + (color ? '#define USE_INSTANCING_COLOR\n' : '');
  check(name, m.vertexShader, m.fragmentShader, defs, m.glslVersion === THREE.GLSL3, inst, color);
}
// onBeforeCompile-patched built-in materials: run the patch on the stock shader and compile the result
let patchedChecked = 0; const seenPatch = new Set();
for (const { m, name, inst } of patched.values()) {
  const lib = m.isMeshStandardMaterial ? THREE.ShaderLib.physical : m.isMeshBasicMaterial ? THREE.ShaderLib.basic : THREE.ShaderLib.lambert;
  const sh = { vertexShader: lib.vertexShader, fragmentShader: lib.fragmentShader, uniforms: THREE.UniformsUtils.clone(lib.uniforms), defines: {} };
  try { m.onBeforeCompile(sh, { capabilities: {} }); } catch (e) { failures.push(name + ' onBeforeCompile threw ' + e.message); fails++; continue; }
  const key = sh.vertexShader + '\u0000' + sh.fragmentShader + inst; if (seenPatch.has(key)) continue; seenPatch.add(key);
  const LIGHTS = 'NUM_DIR_LIGHTS 1|NUM_POINT_LIGHTS 1|NUM_SPOT_LIGHTS 0|NUM_SPOT_LIGHT_COORDS 0|NUM_SPOT_LIGHT_MAPS 0|NUM_RECT_AREA_LIGHTS 0|NUM_HEMI_LIGHTS 1|NUM_DIR_LIGHT_SHADOWS 0|NUM_POINT_LIGHT_SHADOWS 0|NUM_SPOT_LIGHT_SHADOWS 0|NUM_SPOT_LIGHT_SHADOWS_WITH_MAPS 0|NUM_CLIPPING_PLANES 0|UNION_CLIPPING_PLANES 0|NUM_LIGHT_PROBES 0|NUM_SUN_LIGHTS 0|NUM_SUN_LIGHT_SHADOWS 0|NUM_LIGHT_PROBE_GRIDS 0'.split('|').map(x => '#define ' + x).join('\n') + '\n';
  const defs = LIGHTS + (m.isMeshStandardMaterial ? '#define STANDARD\n' : '') + (inst ? '#define USE_INSTANCING\n' : '') + Object.entries(sh.defines || {}).map(([k, v]) => `#define ${k} ${v}`).join('\n') + '\n';
  const extraF = 'uniform vec3 diffuse;\n'.repeat(0) + 'uniform mat3 normalMatrix;\nuniform mat4 projectionMatrix;\n';
  check(name + ' (onBeforeCompile)', sh.vertexShader, extraF + sh.fragmentShader, defs, false, inst, false);
  patchedChecked++;
}
console.warn = quiet;
console.log(JSON.stringify({ materials: found.size, patched: patchedChecked, shaders: n, fails, failures: failures.slice(0, 30), sources, errs }));
