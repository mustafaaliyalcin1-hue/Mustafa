// Validates every ShaderMaterial in arenas, fx and showcase with glslangValidator (GLSL ES 3.00), using a three.js-like prefix.
import * as THREE from 'three';
import fs from 'fs'; import { execSync } from 'child_process';
import { buildArena, ARENAS } from '../src/models/arenas.js';
import { createFX } from '../src/fx/fx.js';
const found = new Map(); // key -> {mat, inst, fog}
function collect(root, fog) { root.traverse(o => { const ms = Array.isArray(o.material) ? o.material : o.material ? [o.material] : []; for (const m of ms) if (m.isShaderMaterial) { const k = m.uuid; if (!found.has(k)) found.set(k, { m, inst: !!o.isInstancedMesh, fog, name: o.name || o.type, color: !!o.instanceColor }); } }); }
for (const id of Object.keys(ARENAS)) { const a = buildArena(id, 'high'); a.update(0.016, 1); collect(a.scene, !!a.scene.fog); }
const sc = new THREE.Scene(); const cam = new THREE.PerspectiveCamera();
const fx = createFX(sc, cam, { quality: 'high' }); const p = new THREE.Vector3(0, 1, 0);
const keys = ['lightning','fire','ice','energy','shadow','cosmic','nature','tech','water','sound','light','void','time','crystal','rope','chaos','physical'];
for (const k of keys) fx.byKey(k, p, { big: true, to: new THREE.Vector3(3, 1, 3) });
fx.slash(p, 0, {}); fx.ring(p, {}); fx.pillar(p, {}); fx.beam(p, new THREE.Vector3(5,1,0), {}); fx.lightning(p, new THREE.Vector3(5,1,0), {}); fx.explosion(p, {});
fx.trail(new THREE.Object3D(), {}); fx.telegraph({ shape: 'circle', pos: p, radius: 3, time: 1 }); fx.telegraph({ shape: 'cone', pos: p, dir: 0, radius: 3, time: 1 }); fx.telegraph({ shape: 'line', pos: p, dir: 0, length: 6, width: 2, time: 1 });
fx.update(0.016); collect(sc, false);
try { const { showcase } = await import('../src/ui/showcase.js'); showcase.init?.(); if (showcase.scene) collect(showcase.scene, !!showcase.scene.fog); } catch (e) { console.log('showcase skip', e.message); }
const inc = (src) => { let s = src, g = 0; while (/#include <(\w+)>/.test(s) && g++ < 10) s = s.replace(/#include <(\w+)>/g, (_, n) => THREE.ShaderChunk[n] ?? (console.log('missing chunk', n), '')); return s; };
const common = 'precision highp float;\nprecision highp int;\nprecision highp sampler2D;\n';
let fails = 0, n = 0;
for (const { m, inst, fog, name, color } of found.values()) {
  const defs = Object.entries(m.defines || {}).map(([k, v]) => `#define ${k} ${v}`).join('\n') + '\n' + (inst ? '#define USE_INSTANCING\n' : '') + (fog && m.fog ? '#define USE_FOG\n' : '') + (color ? '#define USE_INSTANCING_COLOR\n' : '');
  const glsl3 = m.glslVersion === THREE.GLSL3;
  const vpre = '#version 300 es\n' + (glsl3 ? '' : '#define attribute in\n#define varying out\n#define texture2D texture\n') + common + defs +
    'uniform mat4 modelMatrix;uniform mat4 modelViewMatrix;uniform mat4 projectionMatrix;uniform mat4 viewMatrix;uniform mat3 normalMatrix;uniform vec3 cameraPosition;uniform bool isOrthographic;\n' +
    (inst ? 'in mat4 instanceMatrix;\n' : '') + (color ? 'in vec3 instanceColor;\n' : '') + 'in vec3 position;in vec3 normal;in vec2 uv;\n';
  const fpre = '#version 300 es\n' + (glsl3 ? '' : '#define varying in\nlayout(location = 0) out highp vec4 pc_fragColor;\n#define gl_FragColor pc_fragColor\n#define texture2D texture\n') + common + defs +
    'uniform mat4 viewMatrix;uniform vec3 cameraPosition;uniform bool isOrthographic;\nvec4 linearToOutputTexel(vec4 v){return v;}\nvec3 toneMapping(vec3 c){return c;}\nvec4 LinearTransferOETF(vec4 v){return v;}\nvec4 sRGBTransferOETF(vec4 v){return v;}\n';
  for (const [stage, pre, src] of [['vert', vpre, m.vertexShader], ['frag', fpre, m.fragmentShader]]) {
    n++; const f = `/tmp/sh_${n}.${stage}`; fs.writeFileSync(f, pre + inc(src));
    try { execSync(`glslangValidator ${f}`, { stdio: 'pipe' }); }
    catch (e) { fails++; console.log(`FAIL ${name} ${stage} ${f}\n` + String(e.stdout).split('\n').filter(l => /ERROR/.test(l)).slice(0, 6).join('\n')); }
  }
}
console.log(`checked ${found.size} materials, ${n} shaders, ${fails} failed`);
