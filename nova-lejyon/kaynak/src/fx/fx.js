// NOVA LEJYON — visual effects.
// GPU particle pools (THREE.Points + custom shaders, typed-array CPU sim, zero per-frame allocation in hot loops),
// shader-driven mesh effects (slash arcs, ground rings, pillars, beams, lightning ribbons, explosions, trails, auras,
// telegraphs) and a pooled DOM overlay for damage numbers / floating text / screen flash.
import * as THREE from 'three';
import { injectCSS } from '../ui/dom.js';
import { R } from '../core/render.js';
import { fmt } from '../core/util.js';

const QUALITY = {
  low:    { add: 1200, alpha: 300,  mult: 0.4,  maxFx: 24, lights: 0, nums: 20, seg: 12 },
  medium: { add: 2600, alpha: 700,  mult: 0.7,  maxFx: 40, lights: 1, nums: 32, seg: 18 },
  high:   { add: 4000, alpha: 1200, mult: 1.0,  maxFx: 64, lights: 2, nums: 48, seg: 24 },
};

// main / secondary color per FxKey
const THEME = {
  lightning: ['#7fd4ff', '#eaf8ff'], fire: ['#ff7a1a', '#ffd36b'], ice: ['#8fe6ff', '#ffffff'],
  energy: ['#4df3ff', '#ffffff'], shadow: ['#9b4dff', '#2a0a3d'], cosmic: ['#c37bff', '#7af0ff'],
  nature: ['#58ff7a', '#d4ff8a'], tech: ['#2ee6ff', '#c8fbff'], water: ['#3aa8ff', '#d2f2ff'],
  sound: ['#ffd84a', '#ffffff'], light: ['#fff1b8', '#ffffff'], void: ['#7a3cff', '#e0c8ff'],
  time: ['#ffc94a', '#fff1c0'], crystal: ['#ff6ad5', '#a8f3ff'], rope: ['#ff3d8b', '#ffd1e6'],
  chaos: ['#ff3dd2', '#3dffe0'], physical: ['#ffffff', '#ffd9a0'],
};
const COSMIC_PAL = ['#c37bff', '#7af0ff', '#ff7ad9', '#ffe27a'];
const RING_STYLE = { shock: 0, hex: 1, clock: 2, rune: 3, frost: 4, ripple: 5 };
const SHAPE = { soft: 0, ember: 0, drop: 0, spark: 1, shard: 2, star: 3, smoke: 4, ring: 5 };

// ---------------------------------------------------------------- shaders
const NOISE = /* glsl */`
float fxHash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float fxNoise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f);
  return mix(mix(fxHash(i), fxHash(i+vec2(1.0,0.0)), f.x), mix(fxHash(i+vec2(0.0,1.0)), fxHash(i+vec2(1.0,1.0)), f.x), f.y); }
float fxFbm(vec2 p){ float a = 0.5, s = 0.0; for (int i = 0; i < 3; i++) { s += a * fxNoise(p); p *= 2.03; a *= 0.5; } return s; }
`;
const OUT = '#include <colorspace_fragment>';

const PVS = /* glsl */`
uniform float uScale; uniform float uAspect;
attribute vec3 aColor; attribute vec3 aVel; attribute float aSize; attribute float aAlpha; attribute float aRot; attribute float aShape;
varying vec3 vColor; varying float vAlpha; varying float vRot; varying float vShape; varying float vStretch;
void main(){
  vec4 mv = modelViewMatrix * vec4(position, 1.0);
  vec4 cp = projectionMatrix * mv;
  gl_Position = cp;
  gl_PointSize = clamp(aSize * uScale / max(0.05, -mv.z), 0.0, 320.0);
  vColor = aColor; vAlpha = aAlpha; vShape = aShape; vRot = aRot; vStretch = 0.0;
  if (aShape > 0.5 && aShape < 1.5) { // sparks: orient streak along screen-space velocity
    vec4 cp2 = projectionMatrix * (modelViewMatrix * vec4(position + aVel * 0.04, 1.0));
    vec2 d = cp2.xy / max(cp2.w, 0.001) - cp.xy / max(cp.w, 0.001);
    d.x *= uAspect;
    vRot = atan(d.y, d.x + 1e-5);
    vStretch = clamp(length(d) * 14.0, 0.0, 1.0);
  }
}`;
const PFS = /* glsl */`
float fxSq(float x){ return x * x; }
varying vec3 vColor; varying float vAlpha; varying float vRot; varying float vShape; varying float vStretch;
void main(){
  vec2 p = vec2(gl_PointCoord.x * 2.0 - 1.0, 1.0 - gl_PointCoord.y * 2.0);
  float c = cos(vRot), s = sin(vRot);
  p = vec2(c*p.x + s*p.y, -s*p.x + c*p.y);
  float r2 = dot(p, p); float a = 0.0; float core = 0.0; float shade = 1.0;
  if (vShape < 0.5) {            // soft glow / ember / droplet
    a = exp(-r2 * 5.0); core = exp(-r2 * 24.0);
  } else if (vShape < 1.5) {     // spark streak
    float k = 2.5 + vStretch * 7.0; vec2 q = vec2(p.x, p.y * k); float l = dot(q, q);
    a = exp(-l * 3.0) * (1.0 - smoothstep(0.7, 1.0, abs(p.x))); core = exp(-l * 10.0);
  } else if (vShape < 2.5) {     // shard (faceted diamond)
    float dd = abs(p.x) * 1.8 + abs(p.y) * 0.95;
    a = 1.0 - smoothstep(0.78, 0.96, dd); shade = p.x > 0.0 ? 1.0 : 0.55; core = (1.0 - smoothstep(0.0, 0.5, dd)) * 0.55;
  } else if (vShape < 3.5) {     // 4-point star
    float ray = exp(-abs(p.x) * 14.0) * (1.0 - abs(p.y)) + exp(-abs(p.y) * 14.0) * (1.0 - abs(p.x));
    a = clamp(exp(-r2 * 9.0) + ray, 0.0, 1.0); core = exp(-r2 * 40.0);
  } else if (vShape < 4.5) {     // smoke puff
    float l = sqrt(r2); float wob = 0.12 * sin(atan(p.y, p.x + 1e-4) * 3.0 + vRot * 5.0);
    a = (1.0 - smoothstep(0.15, 0.92 + wob, l)) * 0.85; shade = 0.7 + 0.3 * (p.y * 0.5 + 0.5);
  } else {                       // ring
    float l = sqrt(r2); a = exp(-fxSq((l - 0.72) * 7.0)); core = a * 0.4;
  }
  a *= vAlpha;
  if (a < 0.004) discard;
  vec3 col = mix(vColor * shade, vec3(1.0), clamp(core, 0.0, 1.0) * 0.85);
  gl_FragColor = vec4(col, a);
  ${OUT}
}`;

const GROUND_VS = /* glsl */`varying vec2 vP; void main(){ vP = position.xz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`;

const SH = {
  slash: {
    uniforms: { uColor: { value: new THREE.Color() }, uArc: { value: 2.6 }, uInner: { value: 0.8 }, uOuter: { value: 1.8 },
      uHead: { value: 0 }, uTail: { value: 0.7 }, uAlpha: { value: 1 }, uTime: { value: 0 } },
    vs: /* glsl */`
uniform float uArc; uniform float uInner; uniform float uOuter; varying vec2 vUv;
void main(){
  vUv = uv; float a = (uv.x - 0.5) * uArc; float r = mix(uInner, uOuter, uv.y);
  vec3 p = vec3(sin(a) * r, position.z * 0.0, cos(a) * r);
  gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
}`,
    fs: /* glsl */`
uniform vec3 uColor; uniform float uHead; uniform float uTail; uniform float uAlpha; uniform float uTime; varying vec2 vUv;
void main(){
  float x = vUv.x; float behind = uHead - x;
  if (behind < 0.0) discard;
  float tail = 1.0 - clamp(behind / uTail, 0.0, 1.0);
  float edge = pow(vUv.y, 3.0);
  float body = smoothstep(0.0, 0.3, vUv.y) * (1.0 - smoothstep(0.9, 1.0, vUv.y));
  float streak = 0.75 + 0.25 * sin(vUv.y * 38.0 + x * 14.0 - uTime * 24.0);
  float a = (edge * 1.3 + body * 0.35) * tail * tail * streak;
  a *= smoothstep(0.0, 0.05, x) * (1.0 - smoothstep(0.95, 1.0, x));
  vec3 col = mix(uColor, vec3(1.0), clamp(edge * tail * 1.3 - 0.2, 0.0, 1.0));
  gl_FragColor = vec4(col * 1.6, clamp(a * uAlpha, 0.0, 1.0));
  ${OUT}
}` },
  ground: {
    uniforms: { uColor: { value: new THREE.Color() }, uColor2: { value: new THREE.Color(1, 1, 1) }, uProg: { value: 0 }, uThick: { value: 0.08 },
      uAlpha: { value: 1 }, uTime: { value: 0 }, uStyle: { value: 0 } },
    vs: GROUND_VS,
    fs: /* glsl */`
uniform vec3 uColor; uniform vec3 uColor2; uniform float uProg; uniform float uThick; uniform float uAlpha; uniform float uTime; uniform float uStyle;
varying vec2 vP;
${NOISE}
void main(){
  float d = length(vP); if (d > 1.0) discard;
  float ang = atan(vP.y, vP.x); float R = max(uProg, 0.001); float a = 0.0; float w = 0.0;
  if (uStyle < 0.5) {               // shockwave
    float x = (d - R) / uThick; float band = exp(-x * x);
    float inner = (1.0 - smoothstep(0.0, R, d)) * 0.22;
    a = band + inner * (1.0 - R * 0.6); w = band * band;
  } else if (uStyle < 1.5) {        // hex (tech)
    vec2 q = abs(vP); float hx = max(q.x * 0.866 + q.y * 0.5, q.y);
    float x = (hx - R) / uThick; float band = exp(-x * x);
    vec2 g = vP * 6.0; vec2 rr = vec2(1.0, 1.732); vec2 hh = rr * 0.5;
    vec2 a1 = mod(g, rr) - hh; vec2 b1 = mod(g - hh, rr) - hh;
    vec2 gv = dot(a1, a1) < dot(b1, b1) ? a1 : b1; vec2 gq = abs(gv);
    float cell = max(gq.x * 0.866 + gq.y * 0.5, gq.y);
    float grid = smoothstep(0.40, 0.48, cell) * step(hx, R) * (0.25 + 0.2 * sin(uTime * 8.0 + d * 10.0));
    a = band + grid; w = band * band;
  } else if (uStyle < 2.5) {        // clock (time)
    float x = (d - R * 0.92) / uThick; float band = exp(-x * x);
    float x2 = (d - R * 0.7) / (uThick * 0.6); float band2 = exp(-x2 * x2) * 0.6;
    float tick = step(R * 0.74, d) * step(d, R * 0.88) * smoothstep(0.92, 0.97, cos(ang * 12.0));
    float hand = smoothstep(0.985, 1.0, cos(ang - uTime * 3.0)) * step(d, R * 0.85);
    float hand2 = smoothstep(0.992, 1.0, cos(ang + uTime * 0.8)) * step(d, R * 0.6);
    a = band + band2 + tick * 0.9 + hand + hand2; w = band * 0.5 + tick * 0.5;
  } else if (uStyle < 3.5) {        // rune / aura
    float x = (d - R * 0.9) / uThick; float band = exp(-x * x);
    float x2 = (d - R * 0.62) / (uThick * 0.7); float band2 = exp(-x2 * x2);
    float dash = smoothstep(0.2, 0.6, sin(ang * 14.0 + uTime * 2.0)) * step(R * 0.66, d) * step(d, R * 0.86);
    float glow = (1.0 - smoothstep(0.0, R, d)) * 0.25;
    a = band + band2 * 0.7 + dash * 0.45 + glow; w = band * 0.4;
  } else if (uStyle < 4.5) {        // frost / crystal
    float spikes = fxNoise(vec2(ang * 5.0, 1.7)) * 0.25 + 0.05 * sin(ang * 23.0);
    float edge = R * (0.8 + spikes);
    float x = (d - edge) / uThick; float band = exp(-x * x);
    float fill = step(d, edge) * (0.14 + 0.22 * fxNoise(vP * 9.0));
    a = band + fill; w = band * 0.7;
  } else {                          // ripples (sound / water)
    float rip = pow(0.5 + 0.5 * sin(d * 18.0 - uTime * 14.0), 6.0) * step(d, R) * (1.0 - d);
    float x = (d - R) / uThick; float band = exp(-x * x);
    a = band + rip; w = band * 0.5;
  }
  a *= (1.0 - smoothstep(0.96, 1.0, d)) * uAlpha;
  if (a < 0.003) discard;
  vec3 col = mix(uColor, uColor2, clamp(w, 0.0, 1.0));
  gl_FragColor = vec4(col * 1.5, clamp(a, 0.0, 1.0));
  ${OUT}
}` },
  tele: {
    blending: THREE.NormalBlending,
    uniforms: { uColor: { value: new THREE.Color('#ff2b1f') }, uColor2: { value: new THREE.Color('#ff9a2a') }, uShape: { value: 0 },
      uArc: { value: 0.6 }, uProg: { value: 0 }, uAlpha: { value: 1 }, uTime: { value: 0 }, uFlash: { value: 0 } },
    vs: GROUND_VS,
    fs: /* glsl */`
float fxSq(float x){ return x * x; }
uniform vec3 uColor; uniform vec3 uColor2; uniform float uShape; uniform float uArc; uniform float uProg; uniform float uAlpha; uniform float uTime; uniform float uFlash;
varying vec2 vP;
void main(){
  float edge = 0.0; float fillA = 0.0; float front = 0.0;
  if (uShape < 0.5) {
    float d = length(vP); if (d > 1.0) discard;
    edge = exp(-fxSq((d - 0.965) / 0.03));
    fillA = step(d, uProg); front = exp(-fxSq((d - uProg) / 0.025)) * step(0.02, uProg);
  } else if (uShape < 1.5) {
    float d = length(vP); float ang = atan(vP.x, vP.y);
    if (d > 1.0 || abs(ang) > uArc) discard;
    float ea = (uArc - abs(ang)) * d;
    edge = max(exp(-fxSq((d - 0.965) / 0.03)), exp(-fxSq(ea / 0.025)));
    fillA = step(d, uProg); front = exp(-fxSq((d - uProg) / 0.025)) * step(0.02, uProg);
  } else {
    float ax = abs(vP.x); float ay = vP.y;
    edge = max(exp(-fxSq((ax - 0.94) / 0.05)), exp(-fxSq((ay - 0.985) / 0.012)));
    fillA = step(ay, uProg); front = exp(-fxSq((ay - uProg) / 0.015)) * step(0.01, uProg);
  }
  float stripes = 0.5 + 0.5 * sin((vP.x + vP.y) * 18.0 - uTime * 6.0);
  float pulse = 0.75 + 0.25 * sin(uTime * 10.0);
  float a = (0.14 + 0.08 * stripes) * pulse + fillA * 0.3 + edge * 0.9 + front * 0.9 + uFlash;
  vec3 col = mix(uColor, uColor2, clamp(fillA * 0.6 + front, 0.0, 1.0));
  col = mix(col, vec3(1.0, 0.95, 0.85), clamp(uFlash, 0.0, 1.0));
  gl_FragColor = vec4(col, clamp(a * uAlpha, 0.0, 1.0));
  ${OUT}
}` },
  tube: {
    uniforms: { uColor: { value: new THREE.Color() }, uTime: { value: 0 }, uAlpha: { value: 1 }, uFadeTop: { value: 1 },
      uScroll: { value: 2 }, uCore: { value: 0 }, uNoise: { value: 1 }, uSeed: { value: 0 } },
    vs: /* glsl */`
varying vec2 vUv; varying float vFres;
void main(){ vUv = uv; vec4 mv = modelViewMatrix * vec4(position, 1.0); vec3 n = normalize(normalMatrix * normal);
  vFres = clamp(1.0 - abs(dot(n, normalize(-mv.xyz))), 0.0, 1.0); gl_Position = projectionMatrix * mv; }`,
    fs: /* glsl */`
uniform vec3 uColor; uniform float uTime; uniform float uAlpha; uniform float uFadeTop; uniform float uScroll; uniform float uCore; uniform float uNoise; uniform float uSeed;
varying vec2 vUv; varying float vFres;
${NOISE}
void main(){
  float n = fxFbm(vec2(vUv.x * uNoise * 6.0 + uSeed, vUv.y * uNoise * 2.0 - uTime * uScroll));
  float streak = smoothstep(0.35, 0.85, n);
  float shell = 0.22 + pow(vFres, 1.5) * 0.9;
  float solid = pow(1.0 - vFres, 0.6);
  float a = mix(shell, solid, uCore) * (0.55 + 0.75 * streak);
  float ends = smoothstep(0.0, 0.04, vUv.y) * (1.0 - smoothstep(0.96, 1.0, vUv.y));
  float top = mix(ends, pow(1.0 - vUv.y, 1.3) * smoothstep(0.0, 0.05, vUv.y), uFadeTop);
  a *= top;
  vec3 col = mix(uColor, vec3(1.0), clamp(uCore * 0.8 + streak * 0.25 * (1.0 - uCore), 0.0, 1.0));
  gl_FragColor = vec4(col * 1.4, clamp(a * uAlpha, 0.0, 1.0));
  ${OUT}
}` },
  sphere: {
    side: THREE.FrontSide,
    uniforms: { uColor: { value: new THREE.Color() }, uAlpha: { value: 1 }, uDark: { value: 0 } },
    vs: /* glsl */`
varying float vFres;
void main(){ vec4 mv = modelViewMatrix * vec4(position, 1.0); vec3 n = normalize(normalMatrix * normal);
  vFres = clamp(1.0 - abs(dot(n, normalize(-mv.xyz))), 0.0, 1.0); gl_Position = projectionMatrix * mv; }`,
    fs: /* glsl */`
uniform vec3 uColor; uniform float uAlpha; uniform float uDark; varying float vFres;
void main(){
  if (uDark < 0.5) {
    float a = pow(1.0 - vFres, 1.5) * 0.9 + pow(vFres, 3.0) * 0.35;
    vec3 col = mix(uColor, vec3(1.0), pow(1.0 - vFres, 3.0));
    gl_FragColor = vec4(col * 1.8, clamp(a * uAlpha, 0.0, 1.0));
  } else {
    float a = mix(0.92, 1.0, vFres);
    vec3 col = mix(vec3(0.015, 0.0, 0.03), uColor * 1.6, pow(vFres, 2.5));
    gl_FragColor = vec4(col, clamp(a * uAlpha, 0.0, 1.0));
  }
  ${OUT}
}` },
  ribbon: {
    uniforms: { uColor: { value: new THREE.Color() }, uAlpha: { value: 1 } },
    vs: /* glsl */`attribute float aFade; varying vec2 vUv; varying float vFade;
void main(){ vUv = uv; vFade = aFade; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fs: /* glsl */`
uniform vec3 uColor; uniform float uAlpha; varying vec2 vUv; varying float vFade;
void main(){
  float x = vUv.y * 2.0 - 1.0; float core = exp(-x * x * 14.0); float glow = exp(-x * x * 2.5) * 0.45;
  float a = (core + glow) * vFade * uAlpha;
  if (a < 0.003) discard;
  gl_FragColor = vec4(mix(uColor, vec3(1.0), core * 0.9) * 1.6, clamp(a, 0.0, 1.0));
  ${OUT}
}` },
};

// ---------------------------------------------------------------- DOM overlay CSS
const CSS = `
.fx-layer{position:absolute;inset:0;pointer-events:none;overflow:hidden;z-index:6}
.fx-flash{position:absolute;inset:0;opacity:0;pointer-events:none;background:#fff}
.fxn{position:absolute;left:0;top:0;opacity:0;white-space:nowrap;pointer-events:none;will-change:transform,opacity;
  font:italic 900 22px/1 'Arial Black','Impact','Segoe UI',system-ui,sans-serif;color:#fff;letter-spacing:.5px;
  text-shadow:0 2px 0 #000,1px 1px 0 #000,-1px -1px 0 #000,1px -1px 0 #000,-1px 1px 0 #000,0 0 8px rgba(0,0,0,.7)}
.fxn.crit{font-size:34px;color:#ffd84a;text-shadow:0 2px 0 #5a2a00,1px 1px 0 #5a2a00,-1px -1px 0 #5a2a00,1px -1px 0 #5a2a00,-1px 1px 0 #5a2a00,0 0 14px rgba(255,140,0,.9)}
.fxn.crit::before{content:'KRİTİK';display:block;text-align:center;font-size:12px;letter-spacing:3px;color:#fff3b0;margin-bottom:2px}
.fxn.heal{color:#5dff8a;text-shadow:0 2px 0 #003a12,1px 1px 0 #003a12,-1px -1px 0 #003a12,0 0 10px rgba(40,255,120,.6)}
.fxn.txt{font-size:20px;letter-spacing:1px}
@media (max-width:640px),(max-height:480px){.fxn{font-size:18px}.fxn.crit{font-size:27px}.fxn.txt{font-size:16px}}
`;

// ---------------------------------------------------------------- helpers
const rr = (a) => (Math.random() * 2 - 1) * a;
const easeOut = (k) => 1 - (1 - k) * (1 - k) * (1 - k);
function setCol(c, v, fallback) {
  if (v == null) v = fallback;
  if (v == null) return c;
  if (v.isColor) return c.copy(v);
  try { c.set(v); } catch (e) { c.set('#ffffff'); }
  return c;
}
function cssColor(v) {
  if (v == null) return '';
  if (typeof v === 'string') return v;
  if (typeof v === 'number') return '#' + v.toString(16).padStart(6, '0');
  if (v.isColor) return '#' + v.getHexString();
  return '';
}
function yawOf(dir) {
  if (dir == null) return 0;
  if (typeof dir === 'number') return dir;
  return Math.atan2(dir.x || 0, dir.z || 0);
}

/**
 * createFX(scene, camera, {quality}) → FX
 * All effects live under one Group added to `scene` (removed by dispose()).
 */
export function createFX(scene, camera, opts = {}) {
  let qName = opts.quality || (R && R.quality) || 'high';
  if (!QUALITY[qName]) qName = 'high';
  const Q = { ...QUALITY[qName] };
  const root = new THREE.Group(); root.name = 'fx';
  scene.add(root);
  const time = { t: 0 };

  // scratch (never escape)
  const _cA = new THREE.Color(), _cB = new THREE.Color(), _cC = new THREE.Color();
  const _d = new THREE.Vector3(), _v = new THREE.Vector3(), _w = new THREE.Vector3(), _u = new THREE.Vector3();
  const _p1 = new THREE.Vector3(), _p2 = new THREE.Vector3(), _cam = new THREE.Vector3();
  const _kp = new THREE.Vector3(), _kc = new THREE.Vector3(), _proj = new THREE.Vector3();
  const UP = new THREE.Vector3(0, 1, 0);

  // ============================================================ particles
  function makePool(n, additive) {
    const P = {
      n, cursor: 0, live: false,
      pos: new Float32Array(n * 3), col: new Float32Array(n * 3), vel: new Float32Array(n * 3),
      size: new Float32Array(n), alpha: new Float32Array(n), rot: new Float32Array(n), shape: new Float32Array(n),
      age: new Float32Array(n), life: new Float32Array(n), s0: new Float32Array(n), s1: new Float32Array(n), a0: new Float32Array(n),
      drag: new Float32Array(n), grav: new Float32Array(n), spin: new Float32Array(n), turb: new Float32Array(n), seed: new Float32Array(n),
      c0: new Float32Array(n * 3), c1: new Float32Array(n * 3),
    };
    const geo = new THREE.BufferGeometry();
    const mk = (name, arr, k) => { const a = new THREE.BufferAttribute(arr, k); a.setUsage(THREE.DynamicDrawUsage); geo.setAttribute(name, a); return a; };
    P.attrs = [mk('position', P.pos, 3), mk('aColor', P.col, 3), mk('aVel', P.vel, 3), mk('aSize', P.size, 1),
      mk('aAlpha', P.alpha, 1), mk('aRot', P.rot, 1), mk('aShape', P.shape, 1)];
    geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e4);
    P.geo = geo;
    P.mat = new THREE.ShaderMaterial({
      uniforms: { uScale: { value: 600 }, uAspect: { value: 1.6 } }, vertexShader: PVS, fragmentShader: PFS,
      transparent: true, depthWrite: false, blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending, toneMapped: false,
    });
    P.points = new THREE.Points(geo, P.mat);
    P.points.frustumCulled = false; P.points.renderOrder = additive ? 30 : 26; P.points.name = additive ? 'fx-add' : 'fx-alpha';
    root.add(P.points);
    return P;
  }
  const PA = makePool(Q.add, true);     // additive: sparks, embers, stars, shards
  const PN = makePool(Q.alpha, false);  // normal blend: smoke, dark matter, debris

  function emit(P, x, y, z, vx, vy, vz, life, s0, s1, cA, cB, shape, drag, grav, a0, turb, spin) {
    const i = P.cursor; P.cursor = (i + 1) % P.n; const i3 = i * 3;
    P.pos[i3] = x; P.pos[i3 + 1] = y; P.pos[i3 + 2] = z;
    P.vel[i3] = vx; P.vel[i3 + 1] = vy; P.vel[i3 + 2] = vz;
    P.c0[i3] = cA.r; P.c0[i3 + 1] = cA.g; P.c0[i3 + 2] = cA.b;
    P.c1[i3] = cB.r; P.c1[i3 + 1] = cB.g; P.c1[i3 + 2] = cB.b;
    P.col[i3] = cA.r; P.col[i3 + 1] = cA.g; P.col[i3 + 2] = cA.b;
    P.age[i] = 0; P.life[i] = Math.max(0.02, life); P.s0[i] = s0; P.s1[i] = s1; P.size[i] = s0; P.a0[i] = a0; P.alpha[i] = 0;
    P.shape[i] = shape; P.drag[i] = drag; P.grav[i] = grav; P.turb[i] = turb; P.spin[i] = spin;
    P.rot[i] = Math.random() * 6.2832; P.seed[i] = Math.random() * 100;
    P.live = true;
  }

  function updatePool(P, dt) {
    if (!P.live) return;
    const n = P.n, t = time.t; let lo = -1, hi = -1;
    const pos = P.pos, vel = P.vel, life = P.life, age = P.age;
    for (let i = 0; i < n; i++) {
      const L = life[i]; if (L <= 0) continue;
      if (lo < 0) lo = i; hi = i;
      const a = age[i] + dt; age[i] = a; const k = a / L;
      if (k >= 1) { life[i] = 0; P.alpha[i] = 0; P.size[i] = 0; continue; }
      const i3 = i * 3;
      let vx = vel[i3], vy = vel[i3 + 1] - P.grav[i] * dt, vz = vel[i3 + 2];
      const tb = P.turb[i];
      if (tb !== 0) { const sd = P.seed[i]; vx += Math.sin(t * 2.7 + sd) * tb * dt; vz += Math.cos(t * 2.3 + sd * 1.3) * tb * dt; }
      const dr = Math.max(0, 1 - P.drag[i] * dt); vx *= dr; vy *= dr; vz *= dr;
      let y = pos[i3 + 1] + vy * dt;
      if (y < 0.02 && vy < 0 && P.grav[i] > 0) { y = 0.02; vy *= -0.3; vx *= 0.6; vz *= 0.6; } // ground bounce
      pos[i3] += vx * dt; pos[i3 + 1] = y; pos[i3 + 2] += vz * dt;
      vel[i3] = vx; vel[i3 + 1] = vy; vel[i3 + 2] = vz;
      P.size[i] = P.s0[i] + (P.s1[i] - P.s0[i]) * k;
      let al = P.a0[i] * Math.min(1, k * 10) * (1 - k * k);
      if (P.shape[i] === 3) al *= 0.65 + 0.35 * Math.sin(a * 22 + P.seed[i]);
      P.alpha[i] = al;
      const c0 = P.c0, c1 = P.c1, col = P.col;
      col[i3] = c0[i3] + (c1[i3] - c0[i3]) * k;
      col[i3 + 1] = c0[i3 + 1] + (c1[i3 + 1] - c0[i3 + 1]) * k;
      col[i3 + 2] = c0[i3 + 2] + (c1[i3 + 2] - c0[i3 + 2]) * k;
      P.rot[i] += P.spin[i] * dt;
    }
    if (hi < 0) { P.live = false; return; }
    for (let j = 0; j < P.attrs.length; j++) {
      const at = P.attrs[j]; at.clearUpdateRanges(); at.addUpdateRange(lo * at.itemSize, (hi - lo + 1) * at.itemSize); at.needsUpdate = true;
    }
  }

  function resetPool(P) {
    P.life.fill(0); P.alpha.fill(0); P.size.fill(0); P.live = false; P.cursor = 0;
    for (let j = 0; j < P.attrs.length; j++) { const at = P.attrs[j]; at.clearUpdateRanges(); at.needsUpdate = true; }
  }

  // random direction into _d
  function randDir(spread, dir, angle) {
    let x, y, z, l;
    do { x = rr(1); y = rr(1); z = rr(1); l = x * x + y * y + z * z; } while (l > 1 || l < 1e-4);
    l = Math.sqrt(l); x /= l; y /= l; z /= l;
    if (spread === 'up') { y = Math.abs(y) * 0.8 + 0.25; }
    else if (spread === 'ring') { y = rr(0.12); }
    else if (spread === 'down') { y = -Math.abs(y); }
    else if (spread === 'cone' && dir) { const a = angle ?? 0.45; x = dir.x + x * a; y = dir.y + y * a; z = dir.z + z * a; }
    _d.set(x, y, z).normalize();
    return _d;
  }

  /** burst(pos, {color, color2, count, speed, size, life, gravity, kind, spread, dir, angle, radius, alpha, drag, blend}) */
  function burst(pos, o = {}) {
    if (!pos) return;
    const kind = o.kind || 'spark';
    const n = Math.max(1, Math.round((o.count ?? 20) * Q.mult));
    setCol(_cA, o.color, '#ffffff');
    setCol(_cB, o.color2, kind === 'ember' ? '#ff3a0a' : null); if (o.color2 == null && kind !== 'ember') _cB.copy(_cA);
    let speed = 7, size = 0.18, life = 0.45, grav = 9, drag = 2, s1m = 0.3, a0 = 1, turb = 0, spin = 0;
    switch (kind) {
      case 'smoke': speed = 1.5; size = 1.2; life = 1.2; grav = -0.6; drag = 2.5; s1m = 2.2; a0 = 0.55; turb = 1.5; spin = 0.6; break;
      case 'shard': speed = 6; size = 0.32; life = 0.8; grav = 12; drag = 1; s1m = 0.6; spin = 8; break;
      case 'ember': speed = 2.5; size = 0.16; life = 1.1; grav = -1.8; drag = 1.2; s1m = 0.4; turb = 3; break;
      case 'star': speed = 3; size = 0.35; life = 0.8; grav = 0; drag = 3; s1m = 0.2; spin = 2; break;
      case 'soft': speed = 2; size = 0.5; life = 0.5; grav = 0; drag = 3; s1m = 1.4; a0 = 0.8; break;
      case 'ring': speed = 0.5; size = 1.0; life = 0.5; grav = 0; drag = 2; s1m = 2.5; a0 = 0.8; break;
      case 'drop': speed = 6; size = 0.2; life = 0.8; grav = 14; drag = 0.5; s1m = 0.6; break;
      default: break; // spark
    }
    speed = o.speed ?? speed; size = o.size ?? size; life = o.life ?? life; grav = o.gravity ?? grav;
    drag = o.drag ?? drag; a0 = o.alpha ?? a0; if (o.spin != null) spin = o.spin;
    const shape = SHAPE[kind] ?? 1;
    const P = (o.blend === 'normal' || (kind === 'smoke' && o.blend !== 'add')) ? PN : PA;
    const rad = o.radius ?? 0.1;
    for (let i = 0; i < n; i++) {
      randDir(o.spread || 'sphere', o.dir, o.angle);
      const sp = speed * (0.35 + Math.random() * 0.65), sz = size * (0.6 + Math.random() * 0.8), r0 = rad * Math.random();
      emit(P, pos.x + _d.x * r0, pos.y + _d.y * r0, pos.z + _d.z * r0, _d.x * sp, _d.y * sp, _d.z * sp,
        life * (0.6 + Math.random() * 0.6), sz, sz * s1m, _cA, _cB, shape, drag, grav, a0, turb, spin ? rr(spin) : 0);
    }
  }

  // inward-sucking particles (void / charge)
  function inward(center, color, color2, count, radius, life, size) {
    setCol(_cA, color, '#ffffff'); setCol(_cB, color2, '#ffffff');
    const n = Math.max(1, Math.round(count * Q.mult));
    for (let i = 0; i < n; i++) {
      randDir('sphere');
      const r = radius * (0.8 + Math.random() * 0.8), L = life * (0.7 + Math.random() * 0.5), sp = r / L;
      emit(PA, center.x + _d.x * r, center.y + _d.y * r * 0.7, center.z + _d.z * r, -_d.x * sp, -_d.y * sp * 0.7, -_d.z * sp,
        L, size, size * 0.3, _cA, _cB, Math.random() < 0.3 ? 1 : 0, 0, 0, 1, 0, 0);
    }
  }

  // ============================================================ mesh-effect pooling
  const G = {
    slash: new THREE.PlaneGeometry(1, 1, Q.seg * 2, 1),
    quad: new THREE.PlaneGeometry(2, 2).rotateX(-Math.PI / 2),
    line: new THREE.PlaneGeometry(2, 1).rotateX(-Math.PI / 2).translate(0, 0, 0.5),
    tube: new THREE.CylinderGeometry(1, 1, 1, Q.seg, 1, true).translate(0, 0.5, 0),
    sphere: new THREE.SphereGeometry(1, Q.seg, Math.round(Q.seg * 0.66)),
  };
  const ownGeos = []; // dynamic geometries created per pooled rec
  const allMats = [];
  function newMat(def, extra) {
    const m = new THREE.ShaderMaterial({
      uniforms: THREE.UniformsUtils.clone(def.uniforms), vertexShader: def.vs, fragmentShader: def.fs,
      transparent: true, depthWrite: false, blending: def.blending ?? THREE.AdditiveBlending, side: def.side ?? THREE.DoubleSide,
      toneMapped: false, ...extra,
    });
    allMats.push(m);
    return m;
  }
  function mesh(geo, mat, order) { const m = new THREE.Mesh(geo, mat); m.frustumCulled = false; m.renderOrder = order; return m; }

  const BOLT_SEG = 16 + 6 * 6;
  const TRAIL_K = 24;
  function ribbonGeo(nVerts, nQuadsIndex) {
    const g = new THREE.BufferGeometry();
    const pos = new THREE.BufferAttribute(new Float32Array(nVerts * 3), 3); pos.setUsage(THREE.DynamicDrawUsage);
    const fade = new THREE.BufferAttribute(new Float32Array(nVerts).fill(1), 1); fade.setUsage(THREE.DynamicDrawUsage);
    g.setAttribute('position', pos); g.setAttribute('aFade', fade);
    g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(nVerts * 2), 2));
    g.setIndex(new THREE.BufferAttribute(new Uint16Array(nQuadsIndex * 6), 1));
    g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e4);
    ownGeos.push(g);
    return g;
  }

  function makeRec(type) {
    const rec = { type, gen: 0, t: 0, life: 1, mesh: null, mat: null, u: null, dead: false };
    switch (type) {
      case 'slash': rec.mat = newMat(SH.slash); rec.mesh = mesh(G.slash, rec.mat, 31); rec.mesh.rotation.order = 'YXZ'; break;
      case 'ring': rec.mat = newMat(SH.ground); rec.mesh = mesh(G.quad, rec.mat, 27); break;
      case 'tele': rec.mat = newMat(SH.tele); rec.mesh = mesh(G.quad, rec.mat, 22); break;
      case 'tube': rec.mat = newMat(SH.tube); rec.mesh = mesh(G.tube, rec.mat, 28); break;
      case 'sphere': rec.mat = newMat(SH.sphere); rec.mesh = mesh(G.sphere, rec.mat, 29); break;
      case 'dark': rec.mat = newMat(SH.sphere, { blending: THREE.NormalBlending }); rec.mat.uniforms.uDark.value = 1; rec.mesh = mesh(G.sphere, rec.mat, 25); break;
      case 'beam': {
        rec.mat = newMat(SH.tube); rec.mat2 = newMat(SH.tube);
        rec.mat.uniforms.uFadeTop.value = 0; rec.mat2.uniforms.uFadeTop.value = 0; rec.mat2.uniforms.uCore.value = 1;
        rec.mat.uniforms.uScroll.value = 6; rec.mat2.uniforms.uScroll.value = 9;
        rec.mesh = new THREE.Group(); rec.glow = mesh(G.tube, rec.mat, 28); rec.core = mesh(G.tube, rec.mat2, 29);
        rec.mesh.add(rec.glow, rec.core); rec.from = new THREE.Vector3(); rec.to = new THREE.Vector3(); break;
      }
      case 'bolt': {
        const g = ribbonGeo(BOLT_SEG * 4, BOLT_SEG);
        const uv = g.attributes.uv.array, idx = g.index.array;
        for (let s = 0; s < BOLT_SEG; s++) {
          uv.set([0, 0, 0, 1, 1, 0, 1, 1], s * 8);
          const b = s * 4; idx.set([b, b + 1, b + 2, b + 2, b + 1, b + 3], s * 6);
        }
        rec.mat = newMat(SH.ribbon); rec.mesh = mesh(g, rec.mat, 32); rec.geo = g;
        rec.seg = new Float32Array(BOLT_SEG * 7); // ax,ay,az,bx,by,bz,w
        rec.main = new Float32Array(17 * 3); rec.nseg = 0;
        rec.from = new THREE.Vector3(); rec.to = new THREE.Vector3(); break;
      }
      case 'trail': {
        const g = ribbonGeo(TRAIL_K * 2, TRAIL_K - 1);
        const uv = g.attributes.uv.array, idx = g.index.array;
        for (let i = 0; i < TRAIL_K; i++) { uv[i * 4] = i / (TRAIL_K - 1); uv[i * 4 + 1] = 0; uv[i * 4 + 2] = i / (TRAIL_K - 1); uv[i * 4 + 3] = 1; }
        for (let i = 0; i < TRAIL_K - 1; i++) { const b = i * 2; idx.set([b, b + 1, b + 2, b + 2, b + 1, b + 3], i * 6); }
        rec.mat = newMat(SH.ribbon); rec.mesh = mesh(g, rec.mat, 31); rec.geo = g;
        rec.pts = new Float32Array(TRAIL_K * 3); rec.ts = new Float32Array(TRAIL_K); rec.n = 0; break;
      }
      case 'aura': {
        rec.mat = newMat(SH.ground); rec.mat2 = newMat(SH.tube);
        rec.mat.uniforms.uStyle.value = RING_STYLE.rune; rec.mat.uniforms.uProg.value = 0.95; rec.mat.uniforms.uThick.value = 0.05;
        rec.mat2.uniforms.uScroll.value = 1.2; rec.mat2.uniforms.uNoise.value = 0.8;
        rec.mesh = new THREE.Group(); rec.ring = mesh(G.quad, rec.mat, 27); rec.col = mesh(G.tube, rec.mat2, 28);
        rec.ring.position.y = 0.05; rec.mesh.add(rec.ring, rec.col); break;
      }
      default: break;
    }
    rec.u = rec.mat.uniforms;
    return rec;
  }

  const free = {}; const active = [];
  const PERSIST = { aura: 1, trail: 1, tele: 1 };
  function acquire(type) {
    if (active.length >= Q.maxFx) { // soft cap: retire the oldest transient effect
      for (let i = 0; i < active.length; i++) {
        const r = active[i]; if (!PERSIST[r.type] && !r.dead) { r.dead = true; root.remove(r.mesh); (free[r.type] ||= []).push(r); active.splice(i, 1); break; }
      }
    }
    const list = free[type] || (free[type] = []);
    const rec = list.pop() || makeRec(type);
    rec.gen++; rec.t = 0; rec.dead = false; rec.stopped = false; rec.step = STEP[type];
    rec.mesh.visible = true;
    root.add(rec.mesh); active.push(rec);
    return rec;
  }
  function release(rec) { rec.dead = true; root.remove(rec.mesh); rec.target = null; rec.unit = null; (free[rec.type] ||= []).push(rec); }

  // ------------------------------------------------------------ lights (fixed count → no shader recompiles)
  const lights = [];
  for (let i = 0; i < Q.lights; i++) {
    const L = new THREE.PointLight(0xffffff, 0, 14, 2); L.name = 'fx-light'; root.add(L);
    lights.push({ L, peak: 0, t: 0, life: 1 });
  }
  function glow(pos, color, strength = 1, life = 0.35) {
    if (!lights.length || !pos) return;
    let best = lights[0];
    for (let i = 1; i < lights.length; i++) if (lights[i].L.intensity < best.L.intensity) best = lights[i];
    best.L.position.set(pos.x, pos.y + 0.5, pos.z); setCol(best.L.color, color, '#ffffff');
    best.peak = 40 * strength; best.t = 0; best.life = life; best.L.intensity = best.peak;
  }

  // ------------------------------------------------------------ timers (delayed sub-effects)
  const timers = [];
  function later(sec, fn) { timers.push({ at: time.t + sec, fn }); }

  // ============================================================ step functions (return false when finished)
  const STEP = {
    slash(r) {
      const u = r.u, sw = r.sweep;
      u.uHead.value = Math.min(1, r.t / sw) * (1 + u.uTail.value);
      u.uAlpha.value = r.t < sw ? 1 : Math.max(0, 1 - (r.t - sw) / Math.max(0.01, r.life - sw));
      u.uTime.value = time.t;
      const s = 1 + 0.12 * (r.t / r.life); r.mesh.scale.set(r.flip * s, s, s);
      return r.t < r.life;
    },
    ring(r) {
      const u = r.u, k = Math.min(1, r.t / r.life), st = u.uStyle.value;
      const persistent = st >= 1 && st <= 3;
      const g = persistent ? easeOut(Math.min(1, k * 3)) : easeOut(k);
      u.uProg.value = r.reverse ? Math.max(0.02, 1 - g * 0.95) : Math.max(0.02, g * 0.97);
      u.uAlpha.value = r.a0 * (persistent ? 1 - Math.max(0, (k - 0.6) / 0.4) : Math.pow(1 - k, 1.3));
      u.uTime.value = time.t;
      if (r.spin) r.mesh.rotation.y += r.spin * 0.016;
      return r.t < r.life;
    },
    tube(r, dt) {
      const u = r.u, k = Math.min(1, r.t / r.life); u.uTime.value = time.t;
      if (r.mode === 'pillar') {
        const g = easeOut(Math.min(1, r.t / 0.15)), shrink = 1 - 0.7 * Math.max(0, (k - 0.6) / 0.4);
        r.mesh.scale.set(r.r * shrink, r.h * g, r.r * shrink);
        u.uAlpha.value = Math.min(1, r.t / 0.05) * (1 - Math.max(0, (k - 0.7) / 0.3));
        r.acc += dt * 50 * Q.mult;
        while (r.acc >= 1) {
          r.acc -= 1; const a = Math.random() * 6.283, rad = r.r * Math.random();
          emit(PA, r.mesh.position.x + Math.cos(a) * rad, r.mesh.position.y + 0.1, r.mesh.position.z + Math.sin(a) * rad,
            rr(0.5), 4 + Math.random() * 6, rr(0.5), 0.6 + Math.random() * 0.5, 0.2, 0.05, r.cA, r.cB, 0, 0.5, 0, 1, 1, 0);
        }
      } else { // 'wall' shock cylinder
        const g = easeOut(k), rad = r.r0 + (r.r1 - r.r0) * g;
        r.mesh.scale.set(rad, r.h * (1 - 0.5 * k), rad);
        u.uAlpha.value = Math.pow(1 - k, 1.5);
      }
      return r.t < r.life;
    },
    sphere(r) {
      const k = Math.min(1, r.t / r.life), s = r.s0 + (r.s1 - r.s0) * easeOut(k);
      r.mesh.scale.setScalar(Math.max(0.001, s));
      r.u.uAlpha.value = r.a0 * Math.pow(1 - k, r.pow);
      return r.t < r.life;
    },
    dark(r) { return STEP.sphere(r); },
    beam(r, dt) {
      const k = Math.min(1, r.t / r.life), t = time.t;
      const fl = 0.82 + 0.18 * Math.sin(t * 73 + r.gen) * Math.sin(t * 31);
      const a = Math.min(1, r.t / 0.06) * (k > 0.7 ? 1 - (k - 0.7) / 0.3 : 1) * fl;
      r.u.uAlpha.value = a; r.mat2.uniforms.uAlpha.value = a; r.u.uTime.value = t; r.mat2.uniforms.uTime.value = t;
      const w = r.w * (1 + 0.12 * Math.sin(t * 40));
      r.glow.scale.set(w, r.len, w); r.core.scale.set(r.w * 0.32, r.len, r.w * 0.32);
      r.acc += dt * 40 * Q.mult;
      while (r.acc >= 1) {
        r.acc -= 1; randDir('sphere'); const sp = 3 + Math.random() * 5;
        emit(PA, r.to.x, r.to.y, r.to.z, _d.x * sp, _d.y * sp, _d.z * sp, 0.3 + Math.random() * 0.2, 0.16, 0.04, r.cB, r.cA, 1, 2, 6, 1, 0, 0);
      }
      return r.t < r.life;
    },
    bolt(r, dt) {
      const k = Math.min(1, r.t / r.life);
      r.regen -= dt; if (r.regen <= 0) { genBolt(r); r.regen = 0.045 + Math.random() * 0.03; }
      writeBolt(r);
      r.u.uAlpha.value = (k < 0.15 ? 1 : 1 - (k - 0.15) / 0.85) * (0.6 + 0.4 * Math.random());
      return r.t < r.life;
    },
    trail(r) {
      const tgt = r.target;
      if (!r.stopped && tgt && (tgt.alive === false)) r.stopped = true;
      if (!r.stopped && tgt) {
        const obj = tgt.isObject3D ? tgt : (tgt.rig && tgt.rig.root);
        if (obj) {
          obj.getWorldPosition(_v);
          const p = r.pts;
          if (r.n === 0) { p[0] = _v.x; p[1] = _v.y; p[2] = _v.z; r.ts[0] = time.t; r.n = 1; }
          const dx = _v.x - (r.n > 1 ? p[3] : p[0]), dy = _v.y - (r.n > 1 ? p[4] : p[1]), dz = _v.z - (r.n > 1 ? p[5] : p[2]);
          if (r.n === 1 || dx * dx + dy * dy + dz * dz > 0.02) { // push new sample at head
            p.copyWithin(3, 0, (TRAIL_K - 1) * 3); r.ts.copyWithin(1, 0, TRAIL_K - 1); r.n = Math.min(TRAIL_K, r.n + 1);
          }
          p[0] = _v.x; p[1] = _v.y; p[2] = _v.z; r.ts[0] = time.t;
        }
      }
      while (r.n > 0 && time.t - r.ts[r.n - 1] > r.life) r.n--;
      writeTrail(r);
      return !(r.stopped && r.n < 2);
    },
    aura(r, dt) {
      const un = r.unit;
      if (!r.stopped && (!un || un.alive === false)) r.stopped = true;
      const pos = un && (un.pos || (un.rig && un.rig.root && un.rig.root.position) || un.position);
      const vis = !un || !un.rig || !un.rig.root || un.rig.root.visible !== false;
      if (pos) r.mesh.position.copy(pos);
      r.mesh.visible = vis;
      if (r.stopped) r.fade -= dt / 0.35;
      else r.fade = Math.min(1, r.fade + dt / 0.25);
      const f = Math.max(0, r.fade), t = time.t;
      r.u.uAlpha.value = f * (0.75 + 0.25 * Math.sin(t * 5));
      r.u.uTime.value = t; r.mat2.uniforms.uTime.value = t; r.mat2.uniforms.uAlpha.value = f * 0.22;
      r.ring.rotation.y = t * 0.8;
      if (vis && !r.stopped && pos) {
        r.acc += dt * 26 * Q.mult;
        while (r.acc >= 1) {
          r.acc -= 1; const a = Math.random() * 6.283, rad = r.rad * (0.5 + Math.random() * 0.7);
          emit(PA, pos.x + Math.cos(a) * rad, pos.y + Math.random() * 0.4, pos.z + Math.sin(a) * rad, rr(0.2), 1.4 + Math.random() * 1.8, rr(0.2),
            0.8 + Math.random() * 0.6, 0.12 + Math.random() * 0.14, 0.02, r.cA, r.cB, Math.random() < 0.25 ? 3 : 0, 0.8, 0, 0.9, 1.2, 1);
        }
      }
      return !(r.stopped && r.fade <= 0);
    },
    tele(r, dt) {
      const u = r.u; u.uTime.value = time.t;
      if (r.removing) { r.fadeT += dt; u.uAlpha.value = Math.max(0, 1 - r.fadeT / 0.15); return r.fadeT < 0.15; }
      const k = Math.min(1, r.t / r.time);
      u.uProg.value = k;
      if (k < 1) { u.uAlpha.value = Math.min(1, r.t / 0.12); u.uFlash.value = 0; return true; }
      const after = r.t - r.time; // fired: flash, then fade
      u.uFlash.value = Math.max(0, 0.6 - after * 4);
      u.uAlpha.value = Math.max(0, 1 - after / 0.3);
      return after < 0.3;
    },
  };

  // ------------------------------------------------------------ lightning geometry
  function basis(dx, dy, dz) { // perpendicular basis into _p1/_p2 for direction (normalized)
    _w.set(dx, dy, dz);
    if (Math.abs(dy) > 0.9) _u.set(1, 0, 0); else _u.set(0, 1, 0);
    _p1.crossVectors(_w, _u).normalize(); _p2.crossVectors(_w, _p1).normalize();
  }
  function genBolt(r) {
    const f = r.from, t = r.to; const seg = r.seg; let ns = 0;
    let dx = t.x - f.x, dy = t.y - f.y, dz = t.z - f.z; const len = Math.sqrt(dx * dx + dy * dy + dz * dz) || 0.001;
    dx /= len; dy /= len; dz /= len; basis(dx, dy, dz);
    const N = 16, amp = len * 0.085, m = r.main;
    m[0] = f.x; m[1] = f.y; m[2] = f.z;
    for (let i = 1; i <= N; i++) {
      const k = i / N, env = Math.sin(Math.PI * k), o1 = rr(amp) * env, o2 = rr(amp) * env;
      const x = i === N ? t.x : f.x + dx * len * k + _p1.x * o1 + _p2.x * o2;
      const y = i === N ? t.y : f.y + dy * len * k + _p1.y * o1 + _p2.y * o2;
      const z = i === N ? t.z : f.z + dz * len * k + _p1.z * o1 + _p2.z * o2;
      m[i * 3] = x; m[i * 3 + 1] = y; m[i * 3 + 2] = z;
      const o = ns * 7; seg[o] = m[i * 3 - 3]; seg[o + 1] = m[i * 3 - 2]; seg[o + 2] = m[i * 3 - 1]; seg[o + 3] = x; seg[o + 4] = y; seg[o + 5] = z;
      seg[o + 6] = r.w * (1 - 0.4 * k); ns++;
    }
    const nb = Math.min(6, r.branches);
    for (let b = 0; b < nb; b++) {
      const s = 2 + Math.floor(Math.random() * (N - 5));
      let px = m[s * 3], py = m[s * 3 + 1], pz = m[s * 3 + 2];
      let bx = dx + _p1.x * rr(0.9) + _p2.x * rr(0.9), by = dy + _p1.y * rr(0.9) + _p2.y * rr(0.9), bz = dz + _p1.z * rr(0.9) + _p2.z * rr(0.9);
      const bl = Math.sqrt(bx * bx + by * by + bz * bz) || 1; bx /= bl; by /= bl; bz /= bl;
      const blen = len * (0.15 + Math.random() * 0.2), st = blen / 6;
      for (let j = 0; j < 6 && ns < BOLT_SEG; j++) {
        const nx = px + bx * st + rr(st * 0.6), ny = py + by * st + rr(st * 0.6), nz = pz + bz * st + rr(st * 0.6);
        const o = ns * 7; seg[o] = px; seg[o + 1] = py; seg[o + 2] = pz; seg[o + 3] = nx; seg[o + 4] = ny; seg[o + 5] = nz;
        seg[o + 6] = r.w * 0.5 * (1 - j / 6); ns++; px = nx; py = ny; pz = nz;
      }
    }
    r.nseg = ns;
  }
  function writeBolt(r) {
    const g = r.geo, P = g.attributes.position.array, seg = r.seg; _cam.setFromMatrixPosition(camera.matrixWorld);
    for (let s = 0; s < r.nseg; s++) {
      const o = s * 7, ax = seg[o], ay = seg[o + 1], az = seg[o + 2], bx = seg[o + 3], by = seg[o + 4], bz = seg[o + 5], w = seg[o + 6] * 0.5;
      _v.set(bx - ax, by - ay, bz - az); _w.set(_cam.x - (ax + bx) * 0.5, _cam.y - (ay + by) * 0.5, _cam.z - (az + bz) * 0.5);
      _u.crossVectors(_v, _w); const l = _u.length() || 1; _u.multiplyScalar(w / l);
      const v = s * 12;
      P[v] = ax - _u.x; P[v + 1] = ay - _u.y; P[v + 2] = az - _u.z;
      P[v + 3] = ax + _u.x; P[v + 4] = ay + _u.y; P[v + 5] = az + _u.z;
      P[v + 6] = bx - _u.x; P[v + 7] = by - _u.y; P[v + 8] = bz - _u.z;
      P[v + 9] = bx + _u.x; P[v + 10] = by + _u.y; P[v + 11] = bz + _u.z;
    }
    g.attributes.position.needsUpdate = true; g.setDrawRange(0, r.nseg * 6);
  }
  function writeTrail(r) {
    const g = r.geo, P = g.attributes.position.array, F = g.attributes.aFade.array, p = r.pts, n = r.n;
    _cam.setFromMatrixPosition(camera.matrixWorld);
    for (let i = 0; i < n; i++) {
      const i0 = Math.max(0, i - 1), i1 = Math.min(n - 1, i + 1);
      _v.set(p[i0 * 3] - p[i1 * 3], p[i0 * 3 + 1] - p[i1 * 3 + 1], p[i0 * 3 + 2] - p[i1 * 3 + 2]);
      _w.set(_cam.x - p[i * 3], _cam.y - p[i * 3 + 1], _cam.z - p[i * 3 + 2]);
      _u.crossVectors(_v, _w); const l = _u.length();
      const age = Math.min(1, (time.t - r.ts[i]) / r.life), w = r.w * 0.5 * (1 - age) * (1 - 0.6 * i / TRAIL_K);
      if (l > 1e-6) _u.multiplyScalar(w / l); else _u.set(0, w, 0);
      const v = i * 6;
      P[v] = p[i * 3] - _u.x; P[v + 1] = p[i * 3 + 1] - _u.y; P[v + 2] = p[i * 3 + 2] - _u.z;
      P[v + 3] = p[i * 3] + _u.x; P[v + 4] = p[i * 3 + 1] + _u.y; P[v + 5] = p[i * 3 + 2] + _u.z;
      F[i * 2] = F[i * 2 + 1] = 1 - age;
    }
    g.attributes.position.needsUpdate = true; g.attributes.aFade.needsUpdate = true;
    g.setDrawRange(0, n >= 2 ? (n - 1) * 6 : 0);
  }

  // ============================================================ public effect constructors
  function slash(pos, facing = 0, o = {}) {
    if (!pos) return;
    const r = acquire('slash'), u = r.u, rad = o.radius ?? 1.8, arc = THREE.MathUtils.degToRad(o.arc ?? 150);
    setCol(u.uColor.value, o.color, '#bff6ff');
    u.uArc.value = arc; u.uOuter.value = rad; u.uInner.value = rad * (o.inner ?? 0.45); u.uTail.value = 0.75; u.uHead.value = 0;
    r.mesh.position.set(pos.x, pos.y < 0.3 ? pos.y + 1.0 : pos.y, pos.z);
    r.mesh.rotation.set(rr(0.25) + (o.tilt ?? 0), facing, rr(0.6) + (o.roll ?? 0));
    r.flip = o.flip ?? (Math.random() < 0.5 ? -1 : 1);
    r.sweep = o.sweep ?? 0.13; r.life = o.life ?? 0.34;
    r.mesh.scale.set(r.flip, 1, 1); r.mesh.updateMatrix();
    // sparks flung from the blade tip region
    setCol(_cA, '#ffffff'); setCol(_cB, o.color, '#bff6ff');
    const n = Math.round(8 * Q.mult);
    for (let i = 0; i < n; i++) {
      const a = facing + (Math.random() - 0.5) * arc;
      const x = Math.sin(a) * rad, z = Math.cos(a) * rad;
      emit(PA, r.mesh.position.x + x, r.mesh.position.y + rr(0.3), r.mesh.position.z + z, x * 2.5 + rr(1), rr(1.5) + 1, z * 2.5 + rr(1),
        0.25 + Math.random() * 0.2, 0.15, 0.04, _cA, _cB, 1, 3, 6, 1, 0, 0);
    }
  }

  function ring(pos, o = {}) {
    if (!pos) return;
    const r = acquire('ring'), u = r.u, rad = Math.max(0.1, o.radius ?? 3);
    setCol(u.uColor.value, o.color, '#9fe8ff'); setCol(u.uColor2.value, o.color2, '#ffffff');
    u.uStyle.value = typeof o.style === 'number' ? o.style : (RING_STYLE[o.style] ?? 0);
    u.uThick.value = Math.max(0.015, Math.min(0.4, (o.thickness ?? 0.25) / rad));
    u.uProg.value = 0.02; u.uAlpha.value = 1;
    r.a0 = o.alpha ?? 1; r.reverse = !!o.reverse; r.spin = o.spin || 0; r.life = o.life ?? 0.5;
    r.mesh.position.set(pos.x, (o.y ?? (pos.y < 0.6 ? 0 : pos.y)) + 0.05 + Math.random() * 0.02, pos.z);
    r.mesh.scale.setScalar(rad); r.mesh.rotation.set(0, Math.random() * 6.283, 0);
  }

  function wall(pos, o) {
    const r = acquire('tube'), u = r.u; r.mode = 'wall';
    setCol(u.uColor.value, o.color, '#ffffff'); u.uFadeTop.value = 1; u.uCore.value = 0; u.uScroll.value = 3; u.uNoise.value = 1.4; u.uSeed.value = Math.random() * 10;
    r.r0 = o.r0; r.r1 = o.r1; r.h = o.h; r.life = o.life ?? 0.4;
    r.mesh.position.set(pos.x, (pos.y < 0.6 ? 0 : pos.y) + 0.02, pos.z); r.mesh.quaternion.identity(); r.mesh.scale.set(r.r0, r.h, r.r0);
  }

  function pillar(pos, o = {}) {
    if (!pos) return;
    const r = acquire('tube'), u = r.u; r.mode = 'pillar';
    setCol(u.uColor.value, o.color, '#9fe8ff'); u.uFadeTop.value = 1; u.uCore.value = 0; u.uScroll.value = 2.5; u.uNoise.value = 1; u.uSeed.value = Math.random() * 10;
    r.r = o.radius ?? 1.2; r.h = o.height ?? 8; r.life = o.life ?? 0.9; r.acc = 0;
    r.cA = setCol(r.cA || new THREE.Color(), '#ffffff'); r.cB = setCol(r.cB || new THREE.Color(), o.color, '#9fe8ff');
    const y = pos.y < 0.6 ? 0 : pos.y;
    r.mesh.position.set(pos.x, y, pos.z); r.mesh.quaternion.identity(); r.mesh.scale.set(r.r, 0.01, r.r);
    _kc.set(pos.x, y, pos.z);
    ring(_kc, { color: o.color, radius: r.r * 2.2, life: 0.6, thickness: 0.2 });
    // inner white core pillar
    const c = acquire('tube'); c.mode = 'pillar'; c.u.uCore.value = 1; c.u.uFadeTop.value = 1; c.u.uScroll.value = 4; c.u.uNoise.value = 1.5; c.u.uSeed.value = Math.random() * 10;
    setCol(c.u.uColor.value, '#ffffff'); c.r = r.r * 0.35; c.h = r.h * 1.05; c.life = r.life * 0.85; c.acc = -1e9;
    c.cA = r.cA; c.cB = r.cB; c.mesh.position.copy(r.mesh.position); c.mesh.quaternion.identity(); c.mesh.scale.set(c.r, 0.01, c.r);
    glow(_kc.set(pos.x, y + 1.5, pos.z), o.color, 1.2, r.life * 0.6);
  }

  function orientTube(m, from, to) {
    _v.subVectors(to, from); const len = _v.length() || 0.001; _v.multiplyScalar(1 / len);
    m.position.copy(from); m.quaternion.setFromUnitVectors(UP, _v);
    return len;
  }
  /** beam(from, to, {color, width, life}) → { stop(), set(from,to) } */
  function beam(from, to, o = {}) {
    if (!from || !to) return { stop() {}, set() {} };
    const r = acquire('beam');
    setCol(r.u.uColor.value, o.color, '#7ff3ff'); setCol(r.mat2.uniforms.uColor.value, '#ffffff');
    r.u.uSeed.value = Math.random() * 10;
    r.from.copy(from); r.to.copy(to); r.w = o.width ?? 0.35; r.life = o.life ?? 0.4; r.acc = 0;
    r.cA = setCol(r.cA || new THREE.Color(), o.color, '#7ff3ff'); r.cB = setCol(r.cB || new THREE.Color(), '#ffffff');
    r.len = orientTube(r.mesh, r.from, r.to);
    r.glow.scale.set(r.w, r.len, r.w); r.core.scale.set(r.w * 0.32, r.len, r.w * 0.32);
    const gen = r.gen;
    return {
      stop() { if (r.gen === gen && !r.dead) r.life = Math.min(r.life, r.t + 0.12); },
      set(f, t) { if (r.gen !== gen || r.dead || !f || !t) return; r.from.copy(f); r.to.copy(t); r.len = orientTube(r.mesh, r.from, r.to); },
    };
  }

  function lightning(from, to, o = {}) {
    if (!from || !to) return;
    const r = acquire('bolt');
    setCol(r.u.uColor.value, o.color, '#8fd8ff');
    r.from.copy(from); r.to.copy(to); r.branches = o.branches ?? 2; r.w = o.width ?? 0.14; r.life = o.life ?? 0.32; r.regen = 0;
    genBolt(r); writeBolt(r); r.regen = 0.045;
    setCol(_cA, '#ffffff'); setCol(_cB, o.color, '#8fd8ff');
    emit(PA, to.x, to.y + 0.1, to.z, 0, 0, 0, 0.16, 1.6, 2.2, _cA, _cB, 3, 0, 0, 1, 0, 0);
    burst(to, { kind: 'spark', color: '#ffffff', color2: o.color ?? '#8fd8ff', count: 10, speed: 7, size: 0.14, life: 0.35 });
  }

  function sphere(pos, o, dark) {
    const r = acquire(dark ? 'dark' : 'sphere');
    setCol(r.u.uColor.value, o.color, '#ffffff');
    r.s0 = o.s0; r.s1 = o.s1; r.life = o.life ?? 0.3; r.a0 = o.alpha ?? 1; r.pow = o.pow ?? 2;
    r.mesh.position.copy(pos); r.mesh.scale.setScalar(Math.max(0.001, r.s0));
  }

  function explosion(pos, o = {}) {
    if (!pos) return;
    const rad = o.radius ?? 3, c = o.color ?? '#ff8a2a';
    _kc.copy(pos); const C = _kc;
    sphere(C, { color: c, s0: rad * 0.25, s1: rad * 1.1, life: 0.38, alpha: 1 });
    sphere(C, { color: '#ffffff', s0: rad * 0.2, s1: rad * 0.55, life: 0.14, alpha: 1 });
    if (pos.y < 4) {
      _kp.set(pos.x, 0, pos.z);
      ring(_kp, { color: c, color2: '#ffffff', radius: rad * 1.8, life: 0.45, thickness: rad * 0.12 });
      if (Q.mult > 0.5) wall(_kp, { color: c, r0: rad * 0.3, r1: rad * 1.5, h: rad * 0.55, life: 0.4 });
    }
    burst(C, { kind: 'spark', color: '#fff2c0', color2: c, count: 48, speed: rad * 4.5, size: 0.2, life: 0.6, gravity: 10 });
    burst(C, { kind: 'ember', color: '#ffd36b', color2: '#ff3300', count: 24, speed: rad * 1.4, size: 0.2, life: 1.3, spread: 'up' });
    burst(C, { kind: 'shard', color: '#3a2a20', color2: '#120a08', count: 8, speed: rad * 3, size: 0.25, gravity: 14, blend: 'normal' });
    burst(C, { kind: 'smoke', color: '#4a3c36', color2: '#1a1412', count: 14, speed: rad * 0.9, size: rad * 0.8, life: 1.6, alpha: 0.55, gravity: -0.8, radius: rad * 0.3 });
    glow(C, c, 2, 0.45);
  }

  /** trail(object3D | unit, {color, life, width}) → stop() */
  function trail(obj, o = {}) {
    if (!obj) return () => {};
    const r = acquire('trail');
    setCol(r.u.uColor.value, o.color, '#bff6ff'); r.u.uAlpha.value = o.alpha ?? 1;
    r.target = obj; r.life = o.life ?? 0.3; r.w = o.width ?? 0.4; r.n = 0;
    r.geo.setDrawRange(0, 0);
    const gen = r.gen;
    return () => { if (r.gen === gen) r.stopped = true; };
  }

  /** aura(unit, color) → stop() */
  function aura(unit, color, o = {}) {
    if (!unit) return () => {};
    const r = acquire('aura');
    setCol(r.u.uColor.value, color, '#9fe8ff'); setCol(r.u.uColor2.value, '#ffffff'); setCol(r.mat2.uniforms.uColor.value, color, '#9fe8ff');
    r.cA = setCol(r.cA || new THREE.Color(), color, '#9fe8ff'); r.cB = setCol(r.cB || new THREE.Color(), '#ffffff');
    r.unit = unit; r.fade = 0; r.acc = 0;
    const rad = unit.radius ?? (unit.rig && unit.rig.radius) ?? 0.6, h = (unit.rig && unit.rig.height) ?? unit.height ?? 2;
    r.rad = rad * 1.3 * (o.scale ?? 1);
    r.ring.scale.setScalar(rad * 2.2 * (o.scale ?? 1));
    r.col.scale.set(rad * 1.25, h * 1.15, rad * 1.25);
    const pos = unit.pos || (unit.rig && unit.rig.root && unit.rig.root.position) || unit.position;
    if (pos) r.mesh.position.copy(pos);
    const gen = r.gen;
    return () => { if (r.gen === gen) r.stopped = true; };
  }

  /** telegraph({shape, pos, dir, radius, length, width, arc, time, color}) → { remove(), progress } */
  function telegraph(o = {}) {
    const r = acquire('tele'), u = r.u, pos = o.pos || _kp.set(0, 0, 0);
    const shape = o.shape === 'cone' ? 1 : o.shape === 'line' ? 2 : 0;
    u.uShape.value = shape; setCol(u.uColor.value, o.color, '#ff2b1f'); setCol(u.uColor2.value, o.color2, '#ffa02a');
    u.uProg.value = 0; u.uFlash.value = 0; u.uAlpha.value = 0;
    r.time = Math.max(0.05, o.time ?? 1); r.removing = false; r.fadeT = 0;
    r.mesh.geometry = shape === 2 ? G.line : G.quad;
    r.mesh.position.set(pos.x, (pos.y < 0.6 ? 0 : pos.y) + 0.035, pos.z);
    r.mesh.rotation.set(0, yawOf(o.dir), 0);
    if (shape === 0) r.mesh.scale.setScalar(o.radius ?? 3);
    else if (shape === 1) {
      const rad = o.radius ?? o.length ?? 6; r.mesh.scale.setScalar(rad);
      const arcDeg = o.arc ?? (o.width && o.width > 10 ? o.width : 70); u.uArc.value = THREE.MathUtils.degToRad(arcDeg) / 2;
    } else r.mesh.scale.set((o.width ?? 2) / 2, 1, o.length ?? 8);
    const gen = r.gen;
    return {
      remove() { if (r.gen === gen && !r.dead) r.removing = true; },
      get progress() { return r.gen === gen ? Math.min(1, r.t / r.time) : 1; },
    };
  }

  // ============================================================ DOM overlay: numbers, text, flash
  const dom = { layer: null, flash: null, flashA: 0, W: 1280, H: 720 };
  const nums = [];
  for (let i = 0; i < Q.nums; i++) nums.push({ el: null, on: false, t: 0, life: 1, wp: new THREE.Vector3(), dx: 0, rise: 1, pop: 1.2, crit: false, shown: false });
  const hasDOM = () => typeof document !== 'undefined' && !!document.createElement;
  function ensureLayer() {
    if (!hasDOM()) return null;
    if (!dom.layer) {
      injectCSS(CSS);
      const l = document.createElement('div'); l.className = 'fx-layer';
      const f = document.createElement('div'); f.className = 'fx-flash'; l.appendChild(f); dom.flash = f;
      for (const e of nums) { e.el = document.createElement('div'); e.el.className = 'fxn'; l.appendChild(e.el); }
      dom.layer = l;
    }
    if (!dom.layer.isConnected) (document.getElementById('ui') || document.body).appendChild(dom.layer);
    return dom.layer;
  }
  function takeNum() {
    let best = nums[0], bk = -1;
    for (let i = 0; i < nums.length; i++) {
      const e = nums[i]; if (!e.on) return e;
      const k = e.t / e.life; if (k > bk) { bk = k; best = e; }
    }
    return best;
  }
  function spawnNum(pos, label, cls, color, crit) {
    if (!pos) return;
    ensureLayer();
    const e = takeNum();
    e.wp.set(pos.x, pos.y < 0.3 ? pos.y + 1.9 : pos.y, pos.z);
    e.on = true; e.t = 0; e.crit = crit; e.life = crit ? 1.1 : cls === 'txt' ? 1.25 : 0.85;
    e.dx = rr(34); e.rise = crit ? 1.4 : 1.05; e.pop = crit ? 1.55 : 1.2; e.jy = rr(10);
    if (e.el) {
      e.el.textContent = label; e.el.className = 'fxn' + (cls ? ' ' + cls : '');
      e.el.style.color = cssColor(color); e.el.style.opacity = '0'; e.shown = true;
    }
  }
  function number(pos, amount, o = {}) {
    let label;
    if (typeof amount === 'string') label = amount;
    else { const n = Math.abs(Number(amount)); if (!isFinite(n)) return; label = (o.heal ? '+' : '') + fmt(Math.round(n)); }
    spawnNum(pos, label, o.crit ? 'crit' : o.heal ? 'heal' : '', o.crit || o.heal ? null : o.color, !!o.crit);
  }
  function text(pos, str, color) { spawnNum(pos, String(str ?? ''), 'txt', color, false); }
  function flash(color = '#ffffff', alpha = 0.35) {
    dom.flashA = Math.max(dom.flashA, Math.min(1, alpha));
    if (!ensureLayer() || !dom.flash) return;
    dom.flash.style.background = cssColor(color) || '#ffffff';
    dom.flash.style.opacity = String(dom.flashA);
  }
  function updateDOM(dt) {
    if (typeof window !== 'undefined') { dom.W = window.innerWidth || dom.W; dom.H = window.innerHeight || dom.H; }
    if (dom.flashA > 0) {
      dom.flashA = Math.max(0, dom.flashA - dt * 2.4);
      if (dom.flash) dom.flash.style.opacity = dom.flashA > 0.004 ? dom.flashA.toFixed(3) : '0';
    }
    for (let i = 0; i < nums.length; i++) {
      const e = nums[i]; if (!e.on) continue;
      e.t += dt; const k = e.t / e.life;
      if (k >= 1) { e.on = false; if (e.el) e.el.style.opacity = '0'; continue; }
      _proj.copy(e.wp); _proj.y += e.rise * easeOut(k); _proj.project(camera);
      if (!e.el) continue;
      if (_proj.z > 1 || _proj.z < -1) { e.el.style.opacity = '0'; continue; }
      const x = (_proj.x * 0.5 + 0.5) * dom.W + e.dx * easeOut(k), y = (-_proj.y * 0.5 + 0.5) * dom.H + e.jy;
      const s = e.t < 0.08 ? 0.4 + (e.pop - 0.4) * (e.t / 0.08) : e.t < 0.2 ? e.pop + (1 - e.pop) * ((e.t - 0.08) / 0.12) : 1;
      const op = k < 0.65 ? 1 : 1 - (k - 0.65) / 0.35;
      e.el.style.transform = 'translate3d(' + (x | 0) + 'px,' + (y | 0) + 'px,0) translate(-50%,-50%) scale(' + s.toFixed(2) + ')';
      e.el.style.opacity = op.toFixed(2);
    }
  }

  // ============================================================ themed composite effects
  function impact(C, color, s) { // short star flash at impact point (shared by all keys)
    setCol(_cA, '#ffffff'); setCol(_cB, color, '#ffffff');
    emit(PA, C.x, C.y, C.z, 0, 0, 0, 0.13, 1.3 * s, 2.0 * s, _cA, _cB, 3, 0, 0, 1, 0, 0);
    emit(PA, C.x, C.y, C.z, 0, 0, 0, 0.2, 1.8 * s, 2.6 * s, _cB, _cB, 0, 0, 0, 0.6, 0, 0);
  }

  /**
   * byKey(fxKey, pos, {color, scale, radius, big, to, dir})
   * pos = ground point or hit point (y<0.3 → effect centered ~1m above). scale<0.7 = light hit variant, big = ultimate.
   */
  function byKey(key, pos, o = {}) {
    if (!pos) return;
    const th = THEME[key] || THEME.physical;
    const c = o.color ?? th[0], c2 = th[1];
    const big = !!o.big, s = o.scale ?? (big ? 1.6 : 1), small = s < 0.7;
    const Rr = (o.radius ?? 2.2) * s;
    const P = new THREE.Vector3(pos.x, pos.y < 0.6 ? 0 : pos.y, pos.z);
    const C = new THREE.Vector3(pos.x, pos.y < 0.3 ? pos.y + Math.min(1.3, 0.6 + 0.5 * s) : pos.y, pos.z);
    impact(C, c, Math.min(1.6, 0.5 + 0.5 * s));
    switch (key) {
      case 'lightning': {
        const n = small ? 1 : big ? 5 : 3;
        if (o.to) lightning(C, o.to, { color: c, branches: 3, width: 0.16 * Math.max(0.7, s) });
        else for (let i = 0; i < n; i++) {
          _v.set(P.x + rr(Rr * 0.6), P.y + 7 + Math.random() * 3, P.z + rr(Rr * 0.6));
          _w.set(P.x + rr(Rr * 0.4), P.y + 0.05, P.z + rr(Rr * 0.4));
          lightning(_v, _w.clone(), { color: c, branches: small ? 1 : 2, width: 0.15 * Math.max(0.6, s) });
        }
        burst(C, { kind: 'spark', color: c2, color2: c, count: 30 * s, speed: 9 * s, size: 0.16 });
        burst(C, { kind: 'soft', color: c, count: 6, speed: 1, size: 1.0 * s, life: 0.25 });
        if (!small) ring(P, { color: c, radius: Rr * 1.2, life: 0.35, thickness: 0.3 });
        glow(C, c, 1.2 * s, 0.25);
        break;
      }
      case 'fire': {
        if (small) burst(C, { kind: 'spark', color: '#ffe0a0', color2: c, count: 16, speed: 6, size: 0.15 });
        else explosion(C, { color: c, radius: Rr * 0.85 });
        burst(C, { kind: 'ember', color: c2, color2: '#ff2a00', count: 22 * s, speed: 3 * s, size: 0.18, life: 1.2, spread: 'up' });
        if (small) burst(C, { kind: 'smoke', color: '#3a2a22', count: 3, speed: 1, size: 0.8, life: 0.9, alpha: 0.4 });
        break;
      }
      case 'ice': {
        burst(C, { kind: 'shard', color: c2, color2: c, count: 26 * s, speed: 7 * s, size: 0.35 * Math.max(0.6, s), life: 0.9, gravity: 12, spread: 'up' });
        burst(C, { kind: 'star', color: '#ffffff', color2: c, count: 8 * s, speed: 3, size: 0.4, life: 0.6 });
        burst(P, { kind: 'smoke', color: '#d8f4ff', color2: '#9fdcff', count: 7 * s, speed: 1.6, size: 1.3 * s, life: 1.0, gravity: 0.2, alpha: 0.32, radius: 0.5 });
        if (!small) ring(P, { color: c, color2: '#ffffff', radius: Rr * 1.3, style: 'frost', life: 0.75, thickness: 0.18 });
        break;
      }
      case 'energy': {
        if (!small) sphere(C, { color: c, s0: Rr * 0.2, s1: Rr * 0.8, life: 0.3 });
        burst(C, { kind: 'spark', color: c2, color2: c, count: 28 * s, speed: 8 * s, size: 0.17 });
        burst(C, { kind: 'soft', color: c, count: 10 * s, speed: 2.2 * s, size: 0.45, life: 0.5 });
        if (!small) ring(P, { color: c, radius: Rr * 1.3, life: 0.45, thickness: 0.25 });
        glow(C, c, s, 0.3);
        break;
      }
      case 'shadow': {
        burst(C, { kind: 'smoke', color: '#1a0a2a', color2: '#000000', count: 14 * s, speed: 2.5 * s, size: 1.3 * s, life: 1.1, alpha: 0.75, gravity: -0.4, radius: 0.4 });
        burst(C, { kind: 'ember', color: c, color2: '#3b0066', count: 18 * s, speed: 3 * s, gravity: -1.5 });
        if (!small) {
          sphere(C, { color: c, s0: Rr * 0.8, s1: Rr * 0.15, life: 0.4, alpha: 0.9, pow: 1 }, true);
          ring(P, { color: c, color2: '#e0b0ff', radius: Rr * 1.3, reverse: true, life: 0.45, thickness: 0.25 });
        }
        break;
      }
      case 'cosmic': {
        for (let i = 0; i < COSMIC_PAL.length; i++)
          burst(C, { kind: 'star', color: COSMIC_PAL[i], color2: '#ffffff', count: 9 * s, speed: 4.5 * s, size: 0.3, life: 0.9, drag: 2 });
        burst(C, { kind: 'soft', color: '#8a3cff', color2: '#ff6ad5', count: 6 * s, speed: 1.2, size: 1.8 * s, life: 0.9, alpha: 0.35, radius: 0.6 });
        if (!small) { ring(P, { color: c, color2: '#7af0ff', radius: Rr * 1.3, style: 'rune', life: 0.8, thickness: 0.15 }); sphere(C, { color: c, s0: Rr * 0.2, s1: Rr * 0.7, life: 0.3 }); }
        glow(C, c, s, 0.35);
        break;
      }
      case 'nature': {
        burst(C, { kind: 'shard', color: '#58ff7a', color2: '#1f7a2a', count: 18 * s, speed: 4 * s, gravity: 3, drag: 2, spin: 10, size: 0.3, life: 1.1, spread: 'up' });
        burst(C, { kind: 'ember', color: '#d4ff8a', color2: '#58ff7a', count: 14 * s, speed: 2, gravity: -1.5, size: 0.14 });
        if (!small) ring(P, { color: c, color2: '#e8ffb0', radius: Rr * 1.2, style: 'rune', life: 0.7, thickness: 0.15 });
        break;
      }
      case 'tech': {
        if (!small) ring(P, { color: c, color2: '#ffffff', radius: Rr * 1.25, style: 'hex', life: 0.6, thickness: 0.15 });
        burst(C, { kind: 'spark', color: c2, color2: c, count: 26 * s, speed: 9 * s, size: 0.15 });
        burst(C, { kind: 'shard', color: c, color2: '#0a6a8a', count: 6 * s, speed: 4, size: 0.18, gravity: 8, spin: 14 });
        if (big) { const Pc = P.clone(); later(0.12, () => ring(Pc, { color: c, radius: Rr * 1.7, style: 'hex', life: 0.6, thickness: 0.15 })); }
        glow(C, c, s * 0.8, 0.25);
        break;
      }
      case 'water': {
        burst(C, { kind: 'drop', color: '#9cd8ff', color2: '#ffffff', count: 34 * s, speed: 7 * s, size: 0.22, life: 0.9, spread: 'up' });
        burst(P, { kind: 'smoke', color: '#e0f6ff', color2: '#a8dcff', count: 6 * s, speed: 1.8, size: 1.1 * s, life: 0.8, alpha: 0.3, spread: 'ring', radius: 0.4 });
        if (!small) { ring(P, { color: c, color2: '#ffffff', radius: Rr * 1.4, style: 'ripple', life: 0.8, thickness: 0.15 }); ring(P, { color: '#ffffff', radius: Rr, life: 0.3, thickness: 0.15 }); }
        break;
      }
      case 'sound': {
        const n = small ? 1 : 3, Pc = P.clone();
        for (let i = 0; i < n; i++) {
          const rad = Rr * (1 + i * 0.35);
          if (i === 0) ring(Pc, { color: c, radius: rad, style: 'ripple', life: 0.55, thickness: 0.2 });
          else later(i * 0.1, () => ring(Pc, { color: c, radius: rad, life: 0.5, thickness: 0.2 }));
        }
        burst(C, { kind: 'ring', color: c, color2: '#ffffff', count: 4 * s, speed: 0.6, size: 1.2 * s, life: 0.45 });
        burst(C, { kind: 'spark', color: c2, color2: c, count: 12 * s, speed: 6 * s, size: 0.13 });
        break;
      }
      case 'light': {
        const n = small ? 3 : big ? 9 : 6;
        for (let i = 0; i < n; i++) {
          randDir('up'); const len = Rr * (1.2 + Math.random());
          _cC.setHSL(i / n, 1, 0.75);
          _w.set(C.x + _d.x * len, C.y + _d.y * len, C.z + _d.z * len);
          beam(C, _w, { color: _cC, width: 0.07 * Math.max(0.7, s), life: 0.3 + Math.random() * 0.15 });
        }
        sphere(C, { color: '#fff6d8', s0: Rr * 0.15, s1: Rr * 0.6, life: 0.25 });
        burst(C, { kind: 'star', color: '#ffffff', color2: c, count: 14 * s, speed: 4 * s, size: 0.35 });
        if (big) flash('#fff6d8', 0.25);
        glow(C, c, 1.2 * s, 0.3);
        break;
      }
      case 'void': {
        inward(C, c, '#ffffff', 30 * s, Rr * 1.4, 0.55, 0.2);
        if (!small) {
          sphere(C, { color: c, s0: Rr * 0.15, s1: Rr * 0.6, life: 0.6, alpha: 0.95, pow: 1.5 }, true);
          ring(P, { color: c, color2: '#e0c8ff', radius: Rr * 1.5, reverse: true, life: 0.6, thickness: 0.2 });
        }
        burst(C, { kind: 'smoke', color: '#0c0018', color2: '#000000', count: 6 * s, speed: 1, size: 1.0 * s, life: 0.8, alpha: 0.6 });
        break;
      }
      case 'time': {
        if (!small) ring(P, { color: c, color2: '#ffffff', radius: Rr * 1.3, style: 'clock', life: 0.9, thickness: 0.12 });
        burst(C, { kind: 'star', color: '#ffe9a0', color2: c, count: 14 * s, speed: 2.2 * s, size: 0.3, life: 0.9 });
        burst(C, { kind: 'soft', color: c, count: 5 * s, speed: 1, size: 0.8, life: 0.6, alpha: 0.5 });
        break;
      }
      case 'crystal': {
        burst(C, { kind: 'shard', color: '#ff6ad5', color2: '#8a1a7a', count: 14 * s, speed: 6 * s, size: 0.34, gravity: 10, spread: 'up' });
        burst(C, { kind: 'shard', color: '#a8f3ff', color2: '#2a6aff', count: 14 * s, speed: 6 * s, size: 0.3, gravity: 10, spread: 'up' });
        burst(C, { kind: 'star', color: '#ffffff', color2: c, count: 8 * s, speed: 3, size: 0.45, life: 0.6 });
        if (!small) ring(P, { color: c, color2: '#a8f3ff', radius: Rr * 1.2, style: 'frost', life: 0.7, thickness: 0.16 });
        break;
      }
      case 'rope': {
        const to = o.to || new THREE.Vector3(C.x + rr(3), C.y + 1.2 + Math.random(), C.z + rr(3));
        beam(C, to, { color: c, width: 0.07, life: 0.3 });
        burst(to, { kind: 'spark', color: c2, color2: c, count: 10 * s, speed: 5, size: 0.12 });
        burst(C, { kind: 'soft', color: c, count: 4, speed: 1.5, size: 0.5, life: 0.3 });
        break;
      }
      case 'chaos': {
        const kinds = ['star', 'shard', 'spark'];
        for (let i = 0; i < 5; i++) {
          _cC.setHSL(Math.random(), 1, 0.6);
          burst(C, { kind: kinds[i % 3], color: _cC, color2: '#ffffff', count: 8 * s, speed: 7 * s, gravity: 5, drag: 1.5, spin: 9, size: 0.26, life: 0.9 });
        }
        if (!small) { sphere(C, { color: c, s0: Rr * 0.2, s1: Rr * 0.75, life: 0.28 }); _cC.setHSL(Math.random(), 1, 0.6); ring(P, { color: _cC, radius: Rr * 1.3, life: 0.45, thickness: 0.25 }); }
        glow(C, c, s, 0.3);
        break;
      }
      case 'physical':
      default: {
        burst(P, { kind: 'smoke', color: '#bfae92', color2: '#8a7a66', count: 8 * s, speed: 2.5 * s, spread: 'ring', size: 0.9 * s, life: 0.8, alpha: 0.42, gravity: -0.2, radius: 0.3 });
        burst(C, { kind: 'spark', color: '#ffffff', color2: o.color ?? '#ffd9a0', count: 20 * s, speed: 8 * s, size: 0.15 });
        if (!small) ring(P, { color: o.color ?? '#ffffff', radius: Rr, life: 0.3, thickness: 0.2 });
        break;
      }
    }
    if (big) {
      pillar(P, { color: c, radius: Rr * 0.45, height: 7 + Rr, life: 1.0 });
      flash(c, 0.22);
    }
  }

  // ============================================================ frame update / clear
  function update(dt) {
    if (!(dt > 0)) dt = 0; if (dt > 0.1) dt = 0.1;
    time.t += dt;
    // timers
    for (let i = timers.length - 1; i >= 0; i--) {
      if (timers[i].at <= time.t) { const fn = timers[i].fn; timers[i] = timers[timers.length - 1]; timers.pop(); try { fn(); } catch (e) { console.warn('[fx]', e); } }
    }
    // camera-dependent uniforms
    if (camera.updateMatrixWorld) camera.updateMatrixWorld();
    const pr = (R && R.renderer && R.renderer.getPixelRatio) ? R.renderer.getPixelRatio() : (typeof window !== 'undefined' ? Math.min(2, window.devicePixelRatio || 1) : 1);
    const H = (typeof window !== 'undefined' ? window.innerHeight || 720 : 720) * pr;
    const fov = THREE.MathUtils.degToRad(camera.fov || 60);
    const scale = H / (2 * Math.tan(fov / 2)), aspect = camera.aspect || 1.6;
    PA.mat.uniforms.uScale.value = PN.mat.uniforms.uScale.value = scale;
    PA.mat.uniforms.uAspect.value = PN.mat.uniforms.uAspect.value = aspect;
    updatePool(PA, dt); updatePool(PN, dt);
    // mesh effects (compact in place)
    let w = 0;
    for (let i = 0; i < active.length; i++) {
      const r = active[i];
      if (r.dead) continue;
      r.t += dt;
      let alive = false;
      try { alive = r.step(r, dt); } catch (e) { console.warn('[fx]', e); }
      if (alive) active[w++] = r; else release(r);
    }
    active.length = w;
    // lights
    for (let i = 0; i < lights.length; i++) {
      const l = lights[i]; if (l.L.intensity <= 0) continue;
      l.t += dt; const k = l.t / l.life; l.L.intensity = k >= 1 ? 0 : l.peak * (1 - k) * (1 - k);
    }
    updateDOM(dt);
  }

  function clear() {
    for (let i = 0; i < active.length; i++) if (!active[i].dead) release(active[i]);
    active.length = 0; timers.length = 0;
    resetPool(PA); resetPool(PN);
    for (const l of lights) { l.L.intensity = 0; l.peak = 0; }
    for (const e of nums) { e.on = false; if (e.el) e.el.style.opacity = '0'; }
    dom.flashA = 0; if (dom.flash) dom.flash.style.opacity = '0';
  }

  function dispose() {
    clear();
    scene.remove(root);
    PA.geo.dispose(); PN.geo.dispose(); PA.mat.dispose(); PN.mat.dispose();
    for (const k in G) G[k].dispose();
    for (const g of ownGeos) g.dispose();
    for (const m of allMats) m.dispose();
    for (const l of lights) l.L.dispose?.();
    if (dom.layer && dom.layer.parentNode) dom.layer.parentNode.removeChild(dom.layer);
    dom.layer = null;
  }

  function setQuality(q) { if (QUALITY[q]) { Q.mult = QUALITY[q].mult; Q.maxFx = QUALITY[q].maxFx; } }

  return {
    root, burst, slash, ring, pillar, beam, lightning, explosion, trail, aura, number, text, telegraph, flash, byKey,
    update, clear, dispose, setQuality,
    colorOf: (key) => (THEME[key] || THEME.physical)[0],
    get stats() { return { active: active.length, particles: PA.live || PN.live }; },
  };
}
