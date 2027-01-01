// NOVA LEJYON — visual effects.
// GPU particle pools (THREE.Points + custom shaders, typed-array CPU sim, zero per-frame allocation in hot loops),
// shader-driven mesh effects (slash arcs, ground rings, pillars, beams, lightning ribbons, explosions, trails, auras,
// telegraphs) and a pooled DOM overlay for damage numbers / floating text / screen flash.
// v2 (same createFX, v1 API unchanged):
//   explosion(pos,{color,radius,big,decal,smoke}) layered: noise-shader fireball core, distortion shock ring, ground ring/wall,
//     debris sparks + chunks, rising smoke column, light flash, scorch decal.
//   status(unit, id, {color,time,scale}) → stop() (also .stop()) looping visuals for every elements.js status (+ 'enrage');
//     returns undefined when the per-quality status budget is full (elements.js then falls back to tinting).
//   reaction(pos|unit, name, color)  weather(kind|null)  flare(pos|Object3D, color, size, {life})  impact(pos, dir, {color, heavy})
//   afterimage(unit, color, count, {interval, life}) → stop()  portal(pos, {color, color2, radius, life, dir}) → stop()
//   decal(pos, {kind:'scorch'|'frost'|'cracks'|'glyph', color, radius, life}), scorch(pos, o), wave(pos, dir, {...}) (= energyWave),
//   shockwave(pos, {color, radius}).  Quality: opts.quality || globalThis.__NL_QUALITY || R.quality ('low'|'medium'|'high'|'ultra').
import * as THREE from 'three';
import { injectCSS } from '../ui/dom.js';
import { R } from '../core/render.js';
import { fmt } from '../core/util.js';

// Per-quality budgets. Pools are allocated once at createFX; caps bound every v2 system (decals, statuses, afterimages, weather).
const QUALITY = {
  low:    { add: 1200, alpha: 300,  mult: 0.4,  maxFx: 24, lights: 0, nums: 20, seg: 12,
            decals: 8,  status: 10, ghostCopies: 3,  ghostMeshes: 16,  ghostCount: 2, weather: 320,  arcs: 1, ico: 2 },
  medium: { add: 2600, alpha: 700,  mult: 0.7,  maxFx: 40, lights: 1, nums: 32, seg: 18,
            decals: 16, status: 20, ghostCopies: 6,  ghostMeshes: 40,  ghostCount: 3, weather: 700,  arcs: 2, ico: 3 },
  high:   { add: 4000, alpha: 1200, mult: 1.0,  maxFx: 64, lights: 2, nums: 48, seg: 24,
            decals: 28, status: 36, ghostCopies: 10, ghostMeshes: 80,  ghostCount: 5, weather: 1300, arcs: 3, ico: 3 },
  ultra:  { add: 5200, alpha: 1600, mult: 1.15, maxFx: 80, lights: 3, nums: 56, seg: 28,
            decals: 40, status: 48, ghostCopies: 14, ghostMeshes: 120, ghostCount: 6, weather: 2000, arcs: 4, ico: 4 },
};
export const FX_QUALITY = QUALITY;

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
const SHAPE = { soft: 0, ember: 0, drop: 0, spark: 1, shard: 2, star: 3, smoke: 4, ring: 5, flame: 6, leaf: 7 };

// ---------------------------------------------------------------- shaders
const NOISE = /* glsl */`
float fxHash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float fxNoise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f);
  return mix(mix(fxHash(i), fxHash(i+vec2(1.0,0.0)), f.x), mix(fxHash(i+vec2(0.0,1.0)), fxHash(i+vec2(1.0,1.0)), f.x), f.y); }
float fxFbm(vec2 p){ float a = 0.5, s = 0.0; for (int i = 0; i < 3; i++) { s += a * fxNoise(p); p *= 2.03; a *= 0.5; } return s; }
`;
// FX_GAIN (additive materials only, set by newMat / the additive particle pool): one shared, per-frame adaptive gain that
// dims additive light when many effects stack on screen, so overlapping hits stay coloured instead of clipping to white.
// On 'low' (plain render, no HDR composer/tone mapping) uFxLdr = 1 adds a per-layer soft knee so bright cores roll off instead
// of clipping flat white. They also blend premultiplied with partial occlusion (src One, dst OneMinusSrcAlpha, alpha scaled by uFxOcc): a glow
// still ADDS its light, but also hides a little of what is behind it, so on bright daylight arenas the element colour
// reads (pure additive over sand turns every colour pastel/white) and N stacked layers converge instead of summing to white.
const OUT = '#ifdef FX_GAIN\n  { float fxM = max(max(gl_FragColor.r, gl_FragColor.g), gl_FragColor.b); gl_FragColor.rgb *= mix(1.0, 1.25 / (1.0 + 0.4 * fxM), uFxLdr); }\n  gl_FragColor.rgb *= gl_FragColor.a * uFxGain;\n  gl_FragColor.a *= uFxOcc;\n#endif\n#include <colorspace_fragment>';
const GAIN_DECL = '#ifdef FX_GAIN\nuniform float uFxGain; uniform float uFxOcc; uniform float uFxLdr;\n#endif\n';
function glowBlend(m) {
  m.blending = THREE.CustomBlending; m.blendEquation = THREE.AddEquation;
  m.blendSrc = THREE.OneFactor; m.blendDst = THREE.OneMinusSrcAlphaFactor;
  m.blendSrcAlpha = THREE.OneFactor; m.blendDstAlpha = THREE.OneMinusSrcAlphaFactor;
  m.premultipliedAlpha = true;
  return m;
}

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
// Particle sprite shader. Shapes: 0 soft glow, 1 spark (teardrop streak, head along velocity), 2 shard, 3 star, 4 smoke (noise billow),
// 5 ring, 6 flame tongue, 7 leaf. FX_HQ (high/ultra) adds fbm detail to smoke/flame; low/medium use one noise octave.
const PFS = GAIN_DECL + /* glsl */`
float fxSq(float x){ return x * x; }
float pHash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float pNoise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f);
  return mix(mix(pHash(i), pHash(i+vec2(1.0,0.0)), f.x), mix(pHash(i+vec2(0.0,1.0)), pHash(i+vec2(1.0,1.0)), f.x), f.y); }
float pFbm(vec2 p){
#ifdef FX_HQ
  return pNoise(p) * 0.55 + pNoise(p * 2.13 + 7.1) * 0.3 + pNoise(p * 4.37 + 3.3) * 0.15;
#else
  return pNoise(p) * 0.7 + pNoise(p * 2.3 + 7.1) * 0.3;
#endif
}
varying vec3 vColor; varying float vAlpha; varying float vRot; varying float vShape; varying float vStretch;
void main(){
  vec2 p0 = vec2(gl_PointCoord.x * 2.0 - 1.0, 1.0 - gl_PointCoord.y * 2.0);
  float c = cos(vRot), s = sin(vRot);
  vec2 p = vec2(c*p0.x + s*p0.y, -s*p0.x + c*p0.y);
  float r2 = dot(p, p); float a = 0.0; float core = 0.0; float shade = 1.0; float whiten = 0.7;
  if (vShape < 0.5) {            // soft glow / ember / droplet: tight hot core, gentle halo, no hard sprite edge
    a = exp(-r2 * 4.5) * (1.0 - smoothstep(0.55, 1.0, r2)); core = exp(-r2 * 30.0) * 0.8;
  } else if (vShape < 1.5) {     // spark: teardrop — bright round head (+x = velocity), tapered tail
    float st = vStretch;
    float hx = p.x - 0.45 * st;
    float w = mix(0.5, mix(0.05, 0.2, smoothstep(-1.0, 0.5, p.x)), st);
    float tail = mix(1.0, smoothstep(-1.0, -0.1, p.x) * 0.8 + 0.2 * step(-0.1, p.x), st);
    a = exp(-fxSq(p.y / w) * 1.6) * exp(-fxSq(hx / mix(0.5, 0.75, st)) * 1.4) * tail * (1.0 - smoothstep(0.75, 1.0, abs(p.x)));
    core = exp(-fxSq(p.y / (w * 0.45))) * exp(-fxSq((p.x - 0.5 * st) / 0.28)); whiten = 0.85;
  } else if (vShape < 2.5) {     // shard (faceted diamond with a lit edge)
    float dd = abs(p.x) * 1.8 + abs(p.y) * 0.95;
    a = 1.0 - smoothstep(0.78, 0.96, dd); shade = p.x > 0.0 ? (p.y > 0.0 ? 1.0 : 0.75) : (p.y > 0.0 ? 0.6 : 0.42);
    core = (1.0 - smoothstep(0.0, 0.08, abs(dd - 0.82))) * 0.6 + (1.0 - smoothstep(0.0, 0.35, dd)) * 0.3;
  } else if (vShape < 3.5) {     // 4-point star glint
    float ray = exp(-abs(p.x) * 16.0) * (1.0 - abs(p.y)) + exp(-abs(p.y) * 16.0) * (1.0 - abs(p.x));
    a = clamp(exp(-r2 * 10.0) * 0.8 + ray, 0.0, 1.0); core = exp(-r2 * 45.0);
  } else if (vShape < 4.5) {     // smoke billow: noise-eroded puff, lit from above, darker self-shadowed underside
    float l = sqrt(r2);
    vec2 q = p0 * 1.7 + vec2(vRot * 1.3, vRot * 0.7 + 5.0);
    float n = pFbm(q);
    float dens = (1.0 - smoothstep(0.22, 0.95, l + (n - 0.5) * 0.7)) * (1.0 - smoothstep(0.62, 0.98, l)); // never reach the sprite square's edge
    a = dens * (0.55 + 0.45 * n) * 0.9;
    shade = 0.5 + 0.38 * (p0.y * 0.5 + 0.5) + (n - 0.5) * 0.45; whiten = 0.0;
  } else if (vShape < 5.5) {     // ring
    float l = sqrt(r2); a = exp(-fxSq((l - 0.72) * 8.0)) + exp(-fxSq((l - 0.6) * 4.0)) * 0.25; core = exp(-fxSq((l - 0.72) * 16.0)) * 0.5;
  } else if (vShape < 6.5) {     // flame tongue: upright teardrop, noise-licked edge, hot base
    vec2 q = p0; q.x += 0.12 * sin(vRot * 2.0 + q.y * 3.0) * (q.y + 1.0) * 0.5;
    float n = pFbm(vec2(q.x * 2.3 + vRot, q.y * 1.6 - vRot * 2.0));
    float wid = mix(0.62, 0.08, smoothstep(-0.7, 0.95, q.y)) * (0.8 + 0.45 * n);
    float body = (1.0 - smoothstep(wid * 0.55, wid, abs(q.x))) * smoothstep(-0.95, -0.55, q.y) * (1.0 - smoothstep(0.55, 1.0, q.y + (n - 0.5) * 0.5));
    a = body * (0.6 + 0.4 * n);
    core = body * (1.0 - smoothstep(-0.7, 0.2, q.y)) * (1.0 - smoothstep(0.0, wid * 0.6, abs(q.x))); whiten = 0.75;
  } else {                       // leaf: pointed ellipse with midrib, two-tone
    float lx = p.x, ly = p.y * 1.9;
    float e = lx * lx + ly * ly * (1.0 + 0.6 * lx);
    a = 1.0 - smoothstep(0.62, 0.8, e);
    float rib = 1.0 - smoothstep(0.0, 0.06, abs(p.y + 0.06 * lx * lx));
    shade = (p.y > 0.0 ? 1.0 : 0.62) * (0.75 + 0.25 * lx) + rib * 0.35; core = rib * 0.12; whiten = 0.4;
  }
  a *= vAlpha;
  if (a < 0.004) discard;
  vec3 col = mix(vColor * shade, vec3(1.0, 0.98, 0.94), clamp(core, 0.0, 1.0) * whiten);
  gl_FragColor = vec4(col, min(a, 1.0));
  ${OUT}
}`;

const GROUND_VS = /* glsl */`varying vec2 vP; void main(){ vP = position.xz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`;

const SH = {
  slash: {
    uniforms: { uColor: { value: new THREE.Color() }, uArc: { value: 2.6 }, uInner: { value: 0.8 }, uOuter: { value: 1.8 },
      uHead: { value: 0 }, uTail: { value: 0.7 }, uAlpha: { value: 1 }, uTime: { value: 0 }, uLift: { value: 0 } },
    // curved crescent ribbon: bright cutting rim on the outer edge, noisy energy body, tapers toward the tail
    vs: /* glsl */`
uniform float uArc; uniform float uInner; uniform float uOuter; uniform float uLift; varying vec2 vUv;
void main(){
  // driven by the plane's own position (PlaneGeometry(1,1): xy in [-0.5, 0.5]); a shader that never reads position
  // lets the compiler drop attribute 0, and some GL backends (SwiftShader/ANGLE) then draw nothing at all
  vec2 q = position.xy + 0.5; vUv = q;
  float a = (q.x - 0.5) * uArc; float r = mix(uInner, uOuter, q.y);
  float lift = uLift * r * sin((q.x - 0.5) * 3.1416) + uLift * 0.25 * (q.y - 0.5) * r;
  vec3 p = vec3(sin(a) * r, lift, cos(a) * r);
  gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
}`,
    fs: /* glsl */`
uniform vec3 uColor; uniform float uHead; uniform float uTail; uniform float uAlpha; uniform float uTime; varying vec2 vUv;
${NOISE}
float fxSq(float x){ return x * x; }
void main(){
  float x = vUv.x; float behind = uHead - x;
  if (behind < 0.0) discard;
  float tail = 1.0 - clamp(behind / uTail, 0.0, 1.0);
  float ends = smoothstep(0.0, 0.08, x) * (1.0 - smoothstep(0.92, 1.0, x));
  float inside = 1.0 - vUv.y;                                   // 0 at the cutting edge, 1 at the inner radius
  float width = mix(0.16, 1.0, tail) * ends;
  float band = 1.0 - smoothstep(width * 0.35, width + 0.001, inside);
  float rim = exp(-fxSq(inside / (0.018 + 0.035 * tail)));      // razor-thin white-hot cutting edge
  float glowE = exp(-inside / (0.06 + 0.12 * tail));            // element-coloured glow hugging the edge
  float n = fxNoise(vec2(x * 7.0 - uTime * 2.0, inside * 26.0)); // fine streaks running along the arc
  float n2 = fxNoise(vec2(x * 16.0 + 3.0, inside * 9.0 - uTime));
  float streak = smoothstep(0.35, 0.9, n) * 0.7 + n2 * 0.3;
  float head = exp(-fxSq(behind / 0.045)) * band;
  float tp = pow(tail, 1.1);
  float a = (rim * 1.1 * ends + glowE * 0.75 * band + band * (0.24 + 0.46 * streak) * (1.0 - inside * 0.55)) * tp + head * 0.8;
  vec3 deep = uColor * uColor;                                  // saturated body (linear colour squared)
  vec3 col = mix(deep, uColor, clamp(glowE + streak * 0.4, 0.0, 1.0));
  col = mix(col, vec3(1.0, 0.98, 0.94), clamp(rim * tail * 0.9 + head * 0.6, 0.0, 1.0));
  gl_FragColor = vec4(col * 1.2, clamp(a * uAlpha, 0.0, 1.0));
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
  vec3 col = mix(uColor, uColor2, clamp(w * 0.75, 0.0, 1.0));
  gl_FragColor = vec4(col * 1.25, clamp(a * 0.85, 0.0, 1.0));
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
    // soft volumetric energy ball: dense toward the centre, a faint band just inside the silhouette, and NO hard edge
    // (the old bright fresnel rim read as a glass dome)
    float c = 1.0 - vFres;
    float a = pow(c, 2.2) * 0.62 + vFres * vFres * c * 0.55;
    vec3 col = mix(uColor, vec3(1.0, 0.98, 0.95), pow(c, 7.0) * 0.5);
    gl_FragColor = vec4(col * 1.1, clamp(a * uAlpha, 0.0, 1.0));
  } else {
    float a = mix(0.92, 1.0, vFres);
    vec3 col = mix(vec3(0.015, 0.0, 0.03), uColor * 1.6, pow(vFres, 2.5));
    gl_FragColor = vec4(col, clamp(a * uAlpha, 0.0, 1.0));
  }
  ${OUT}
}` },
  ribbon: {
    uniforms: { uColor: { value: new THREE.Color() }, uAlpha: { value: 1 }, uCore: { value: 18 }, uHalo: { value: 3 } },
    vs: /* glsl */`attribute float aFade; varying vec2 vUv; varying float vFade;
void main(){ vUv = uv; vFade = aFade; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fs: /* glsl */`
uniform vec3 uColor; uniform float uAlpha; uniform float uCore; uniform float uHalo; varying vec2 vUv; varying float vFade;
void main(){
  // white-hot core + coloured halo; bolts use a wide quad (uCore high, uHalo high) so the glow reads around a thin core
  float x = vUv.y * 2.0 - 1.0; float core = exp(-x * x * uCore);
  float glow = (exp(-x * x * uHalo) * 0.42 + exp(-x * x * uHalo * 4.0) * 0.3) * (1.0 - smoothstep(0.7, 1.0, abs(x)));
  float a = (core + glow) * vFade * uAlpha;
  if (a < 0.003) discard;
  gl_FragColor = vec4(mix(uColor, vec3(1.0, 0.99, 0.96), core * 0.85) * 1.25, clamp(a, 0.0, 1.0));
  ${OUT}
}` },
};

// ---------------------------------------------------------------- v2 shaders
const NOISE3 = /* glsl */`
float fxHash3(vec3 p){ p = fract(p * 0.3183099 + vec3(0.1, 0.2, 0.3)); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float fxNoise3(vec3 x){ vec3 i = floor(x), f = fract(x); f = f*f*(3.0-2.0*f);
  return mix(mix(mix(fxHash3(i), fxHash3(i+vec3(1.0,0.0,0.0)), f.x), mix(fxHash3(i+vec3(0.0,1.0,0.0)), fxHash3(i+vec3(1.0,1.0,0.0)), f.x), f.y),
             mix(mix(fxHash3(i+vec3(0.0,0.0,1.0)), fxHash3(i+vec3(1.0,0.0,1.0)), f.x), mix(fxHash3(i+vec3(0.0,1.0,1.0)), fxHash3(i+vec3(1.0,1.0,1.0)), f.x), f.y), f.z); }
float fxFbm3(vec3 p){ float a = 0.5, s = 0.0; for (int i = 0; i < 4; i++) { s += a * fxNoise3(p); p = p * 2.02 + vec3(1.7, 9.2, 3.1); a *= 0.5; } return s; }
`;
const SQ = 'float fxSq(float x){ return x * x; }\n';
// camera-facing quads (PlaneGeometry(2,2) in XY): vUv = position.xy in [-1,1]
const BB_VS = /* glsl */`varying vec2 vUv; void main(){ vUv = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`;
const FRES_VS = /* glsl */`
varying float vFres; varying vec3 vPos;
void main(){ vPos = position; vec4 mv = modelViewMatrix * vec4(position, 1.0);
  vec3 n = normalMatrix * normal; float l = length(n); n = l > 1e-4 ? n / l : vec3(0.0, 0.0, 1.0);
  vFres = clamp(1.0 - abs(dot(n, normalize(-mv.xyz))), 0.0, 1.0); gl_Position = projectionMatrix * mv; }`;

Object.assign(SH, {
  // energy beam layer (open cylinder, many length segments): uLayer 0 = outer haze, 1 = glow body, 2 = white-hot core.
  // Vertex noise makes the body writhe (scaled by world length so long beams don't stretch the pattern); travelling pulses.
  beam: {
    uniforms: { uColor: { value: new THREE.Color() }, uColor2: { value: new THREE.Color(1, 1, 1) }, uTime: { value: 0 }, uAlpha: { value: 1 },
      uLen: { value: 5 }, uLayer: { value: 1 }, uWob: { value: 0.35 }, uSeed: { value: 0 } },
    vs: /* glsl */`
uniform float uTime; uniform float uLen; uniform float uWob; uniform float uSeed; uniform float uLayer;
varying vec2 vUv; varying float vFres; varying float vN;
${NOISE}
void main(){
  vUv = uv; float y = uv.y * uLen;
  float n = fxNoise(vec2(y * 0.9 - uTime * 9.0, uSeed)) - 0.5;
  float n2 = fxNoise(vec2(y * 2.3 + uTime * 5.0, uSeed + 3.7)) - 0.5;
  vN = n;
  float pinch = smoothstep(0.0, min(0.5, 0.35 / max(uLen, 0.1)), uv.y);
  float wob = uWob * (uLayer < 1.5 ? 1.0 : 0.35);
  vec3 p = position;
  p.xz *= max(0.05, (1.0 + wob * (n * 1.4 + n2 * 0.6)) * (0.55 + 0.45 * pinch));
  p.x += wob * 0.35 * sin(y * 1.7 - uTime * 23.0 + uSeed) * (uLayer < 1.5 ? 1.0 : 0.3);
  vec4 mv = modelViewMatrix * vec4(p, 1.0); vec3 nn = normalize(normalMatrix * normal);
  vFres = clamp(1.0 - abs(dot(nn, normalize(-mv.xyz))), 0.0, 1.0); gl_Position = projectionMatrix * mv;
}`,
    fs: /* glsl */`
uniform vec3 uColor; uniform vec3 uColor2; uniform float uTime; uniform float uAlpha; uniform float uLen; uniform float uLayer; uniform float uSeed;
varying vec2 vUv; varying float vFres; varying float vN;
${NOISE}
void main(){
  float y = vUv.y * uLen;
  float ends = smoothstep(0.0, min(0.3, 0.12 / max(uLen, 0.1)), vUv.y) * (1.0 - smoothstep(1.0 - min(0.3, 0.2 / max(uLen, 0.1)), 1.0, vUv.y));
  float body = pow(1.0 - vFres, 1.4);                       // brightest along the axis, soft toward the silhouette
  float streak = fxFbm(vec2(vUv.x * 5.0 + uSeed, y * 1.2 - uTime * 14.0));
  float pulse = pow(0.5 + 0.5 * sin(y * 1.6 - uTime * 32.0), 6.0);
  float a; vec3 col;
  if (uLayer < 0.5) {        // haze
    a = body * 0.2 * (0.5 + 0.7 * streak);
    col = uColor * uColor;
  } else if (uLayer < 1.5) { // glow body: colored, noisy, pulses
    float edge = smoothstep(0.25, 0.75, streak + vN * 0.6);
    a = (body * 0.55 + pow(vFres, 2.5) * 0.12) * (0.45 + 0.75 * edge) + pulse * body * 0.35;
    col = mix(uColor * (0.75 + 0.25 * uColor), uColor2, clamp(body * body * 0.4 + pulse * 0.35, 0.0, 1.0));
  } else {                   // core
    a = (0.75 + 0.25 * body) * (0.85 + 0.15 * sin(uTime * 60.0 + y));
    col = mix(uColor2, vec3(1.0), 0.6 + 0.4 * body);
  }
  a *= ends * uAlpha;
  if (a < 0.003) discard;
  gl_FragColor = vec4(col, clamp(a, 0.0, 1.0));
  ${OUT}
}` },
  // noise-displaced, self-dissolving fireball core (additive)
  fireball: {
    side: THREE.FrontSide,
    uniforms: { uColor: { value: new THREE.Color() }, uProg: { value: 0 }, uAlpha: { value: 1 }, uTime: { value: 0 }, uDisp: { value: 0.55 }, uSeed: { value: 0 } },
    vs: /* glsl */`
uniform float uTime; uniform float uDisp; uniform float uSeed;
varying float vN; varying float vFres; varying vec3 vObj;
${NOISE3}
void main(){
  vec3 p = position;
  float n = fxFbm3(p * 1.7 + vec3(uSeed, uSeed * 0.7 - uTime * 1.6, uSeed * 1.3));
  vN = n;
  vec3 dp = p * (1.0 + uDisp * (n - 0.35));
  vObj = dp;
  vec4 mv = modelViewMatrix * vec4(dp, 1.0);
  vec3 nn = normalMatrix * normal; float l = length(nn); nn = l > 1e-4 ? nn / l : vec3(0.0, 0.0, 1.0);
  vFres = clamp(1.0 - abs(dot(nn, normalize(-mv.xyz))), 0.0, 1.0);
  gl_Position = projectionMatrix * mv;
}`,
    fs: /* glsl */`
uniform vec3 uColor; uniform float uProg; uniform float uAlpha; uniform float uTime; uniform float uSeed;
varying float vN; varying float vFres; varying vec3 vObj;
${NOISE3}
void main(){
  // per-pixel turbulence (fine noise on top of the coarse vertex displacement) so the ball reads as licking flame
  // pockets with gaps, not a faceted solid; temperature ramp ember red, element colour, yellow, white-hot centre;
  // the silhouette is feathered away and it burns out from the edges as uProg rises
  float c = 1.0 - vFres;
  vec3 q = vObj * 2.4 + vec3(uSeed, uSeed * 0.7 - uTime * 2.4, uSeed * 1.3);
#ifdef FX_HQ
  float n = fxFbm3(q);
#else
  float n = fxNoise3(q) * 0.65 + fxNoise3(q * 2.1 + 3.1) * 0.35;
#endif
  float t = n * 0.65 + vN * 0.55;
  float heat = clamp(t * 1.6 + c * 0.55 - 0.5 - uProg * 1.1, 0.0, 1.0);
  float cut = t + c * 0.35 - 0.18 - uProg * 0.9;
  if (cut < 0.0) discard;
  float edge = smoothstep(0.0, 0.18, cut) * smoothstep(0.0, 0.5, c);
  vec3 ember = uColor * vec3(0.5, 0.22, 0.12);
  vec3 hot = mix(uColor, vec3(1.0, 0.82, 0.42), 0.6);
  vec3 col = mix(ember, uColor, smoothstep(0.1, 0.45, heat));
  col = mix(col, hot, smoothstep(0.45, 0.75, heat));
  col = mix(col, vec3(1.0, 0.96, 0.85) * 1.4, smoothstep(0.86, 1.0, heat));
  float a = edge * (0.22 + 0.78 * heat) * uAlpha;
  gl_FragColor = vec4(col, clamp(a, 0.0, 1.0));
  ${OUT}
}` },
  // camera-facing chromatic shock ring with refraction-like ripples ("distortion")
  shock: {
    uniforms: { uColor: { value: new THREE.Color() }, uProg: { value: 0 }, uAlpha: { value: 1 }, uThick: { value: 0.05 }, uSeed: { value: 0 } },
    vs: BB_VS,
    fs: /* glsl */`
uniform vec3 uColor; uniform float uProg; uniform float uAlpha; uniform float uThick; uniform float uSeed;
varying vec2 vUv;
${NOISE}
${SQ}
void main(){
  float d = length(vUv); if (d > 1.0) discard;
  float ang = atan(vUv.y, vUv.x);
  float wob = (fxNoise(vec2(ang * 3.0 + uSeed, uProg * 4.0)) - 0.5) * 0.06;
  float R = uProg + wob; float t = uThick;
  float r = exp(-fxSq((d - R) / t));
  float g = exp(-fxSq((d - R + t * 0.9) / t));
  float b = exp(-fxSq((d - R + t * 1.8) / t));
  float haze = smoothstep(R - t * 6.0, R, d) * step(d, R) * 0.18;
  float rip = (0.5 + 0.5 * sin((d - R) * 90.0)) * haze;
  vec3 col = vec3(r, g, b) * 0.35 + uColor * (g * 0.9 + rip) + vec3(pow(g, 4.0) * 0.35);
  float a = (max(max(r, g), b) * 0.6 + haze + rip) * (1.0 - smoothstep(0.92, 1.0, d)) * uAlpha;
  if (a < 0.003) discard;
  gl_FragColor = vec4(col * 1.3, clamp(a, 0.0, 1.0));
  ${OUT}
}` },
  // travelling vertical crescent (energy wave)
  wave: {
    uniforms: { uColor: { value: new THREE.Color() }, uAlpha: { value: 1 }, uTime: { value: 0 }, uArc: { value: 1.2 }, uR: { value: 2 }, uH: { value: 1.6 } },
    vs: /* glsl */`
uniform float uArc; uniform float uR; uniform float uH; varying vec2 vUv;
void main(){
  vec2 q = position.xy + 0.5; vUv = q;   // see slash: read position, not only uv
  float sx = abs(q.x - 0.5) * 2.0; float a = (q.x - 0.5) * uArc;
  float h = (q.y - 0.5) * uH * (1.0 - 0.55 * sx * sx);
  vec3 p = vec3(sin(a) * uR, h, cos(a) * uR - uR);
  gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
}`,
    fs: /* glsl */`
uniform vec3 uColor; uniform float uAlpha; uniform float uTime; varying vec2 vUv;
${NOISE}
void main(){
  float x = abs(vUv.x - 0.5) * 2.0; float y = abs(vUv.y - 0.5) * 2.0;
  float core = exp(-y * y * 18.0); float body = exp(-y * y * 3.0);
  float n = fxFbm(vec2(vUv.x * 8.0, vUv.y * 3.0 - uTime * 6.0));
  float side = 1.0 - smoothstep(0.6, 1.0, x);
  float a = (core * 1.2 + body * 0.5 * (0.5 + n)) * side * uAlpha;
  if (a < 0.003) discard;
  vec3 col = mix(uColor, vec3(1.0), clamp(core * 0.9, 0.0, 1.0));
  gl_FragColor = vec4(col * 1.6, clamp(a, 0.0, 1.0));
  ${OUT}
}` },
  // lens-flare-ish sprite: core, anamorphic streak, rays, faint chromatic halo
  flare: {
    uniforms: { uColor: { value: new THREE.Color() }, uAlpha: { value: 1 }, uSeed: { value: 0 } },
    vs: BB_VS,
    fs: /* glsl */`
uniform vec3 uColor; uniform float uAlpha; uniform float uSeed; varying vec2 vUv;
${SQ}
void main(){
  vec2 p = vUv; float r = length(p); if (r > 1.0) discard;
  float core = exp(-r * r * 60.0) * 1.6;
  float glow = exp(-r * r * 9.0) * 0.6;
  float streak = exp(-abs(p.y) * 70.0) * exp(-abs(p.x) * 2.2) * 1.2;
  float streak2 = exp(-abs(p.x) * 90.0) * exp(-abs(p.y) * 5.0) * 0.4;
  float ang = atan(p.y, p.x);
  float rays = pow(max(0.0, cos(ang * 6.0 + uSeed)), 24.0) * exp(-r * 4.0) * 0.6;
  float halo = exp(-fxSq((r - 0.62) / 0.035)) * 0.25;
  vec3 col = uColor * (glow + streak * 0.8 + streak2 + rays + halo * 1.5) + vec3(core + streak * 0.5) + vec3(halo * 0.6, halo * 0.2, halo);
  float a = clamp((core + glow + streak + streak2 + rays + halo) * uAlpha, 0.0, 1.0);
  if (a < 0.003) discard;
  gl_FragColor = vec4(col, a);
  ${OUT}
}` },
  // swirling vertical portal disc; uDark=1 → the dark inner void layer (normal blending)
  portal: {
    uniforms: { uColor: { value: new THREE.Color() }, uColor2: { value: new THREE.Color() }, uAlpha: { value: 1 }, uTime: { value: 0 },
      uOpen: { value: 0 }, uSeed: { value: 0 }, uDark: { value: 0 } },
    vs: BB_VS,
    fs: /* glsl */`
uniform vec3 uColor; uniform vec3 uColor2; uniform float uAlpha; uniform float uTime; uniform float uOpen; uniform float uSeed; uniform float uDark;
varying vec2 vUv;
${NOISE}
${SQ}
void main(){
  float r = length(vUv); if (r > 1.0) discard;
  float R = max(0.001, uOpen);
  float ang = atan(vUv.y, vUv.x);
  float sw = ang + r * 5.0 - uTime * 2.4;
  float n = fxFbm(vec2(cos(sw), sin(sw)) * 1.6 + vec2(r * 3.0 - uTime * 0.8, uSeed));
  float arms = 0.5 + 0.5 * sin(sw * 3.0 + n * 4.0);
  float inside = 1.0 - smoothstep(R * 0.85, R * 0.95, r);
  if (uDark > 0.5) {
    float a = inside * (0.9 - 0.5 * smoothstep(0.0, R * 0.9, r)) * uAlpha;
    if (a < 0.003) discard;
    gl_FragColor = vec4(uColor * (0.05 + 0.25 * arms * n * smoothstep(0.2 * R, R, r)), clamp(a, 0.0, 1.0));
  } else {
    float rim = exp(-fxSq((r - R * 0.92) / 0.05));
    float swirl = inside * (0.25 + 0.75 * arms * n) * smoothstep(0.0, R * 0.9, r);
    vec3 col = mix(uColor, uColor2, arms * n) * swirl * 1.6 + uColor2 * rim * 1.8 + vec3(pow(rim, 3.0));
    float a = (swirl * 0.9 + rim) * uAlpha;
    if (a < 0.003) discard;
    gl_FragColor = vec4(col, clamp(a, 0.0, 1.0));
  }
  ${OUT}
}` },
  // ground decals: 0 scorch, 1 frost, 2 cracks, 3 glyph (normal blending, polygon offset)
  decal: {
    blending: THREE.NormalBlending,
    uniforms: { uColor: { value: new THREE.Color() }, uKind: { value: 0 }, uAlpha: { value: 1 }, uHeat: { value: 1 }, uTime: { value: 0 }, uSeed: { value: 0 } },
    vs: GROUND_VS,
    fs: /* glsl */`
uniform vec3 uColor; uniform float uKind; uniform float uAlpha; uniform float uHeat; uniform float uTime; uniform float uSeed;
varying vec2 vP;
${NOISE}
${SQ}
void main(){
  float d = length(vP); if (d > 1.0) discard;
  float ang = atan(vP.y, vP.x);
  float n = fxFbm(vP * 3.0 + vec2(uSeed, uSeed * 1.7)); float n2 = fxNoise(vP * 11.0 + uSeed);
  vec3 col = vec3(0.0); float a = 0.0;
  if (uKind < 0.5) {
    float dd = d + (n - 0.5) * 0.45;
    float soot = 1.0 - smoothstep(0.35, 0.95, dd);
    float ember = smoothstep(0.55, 0.8, n2 * n * 1.8) * soot;
    float rim = exp(-fxSq((dd - 0.62) / 0.12)) * 0.6;
    col = mix(vec3(0.03, 0.025, 0.02), uColor * 2.2, clamp((ember + rim * 0.5) * uHeat, 0.0, 1.0));
    a = soot * (0.82 - 0.25 * n2) + (ember + rim) * uHeat * 0.5;
  } else if (uKind < 1.5) {
    float spikes = fxNoise(vec2(ang * 6.0 + uSeed, 3.1)) * 0.3 + 0.08 * sin(ang * 31.0 + uSeed);
    float edge = 0.7 + spikes;
    float fill = 1.0 - smoothstep(edge - 0.15, edge, d);
    float vein = 1.0 - smoothstep(0.0, 0.06, abs(fxFbm(vP * 4.0 + uSeed) - 0.45));
    float sparkle = step(0.985, fxHash(floor(vP * 40.0) + floor(uTime * 3.0))) * fill;
    col = mix(uColor * 0.9, vec3(0.92, 0.98, 1.0), clamp(vein + sparkle, 0.0, 1.0)) * 1.2;
    a = fill * (0.45 + 0.25 * n) + vein * fill * 0.5 + sparkle;
  } else if (uKind < 2.5) {
    float sectors = 7.0;
    float sa = ang / 6.2832 * sectors + fxNoise(vec2(d * 4.0, uSeed)) * 0.8;
    float bd = 0.5 - abs(fract(sa) - 0.5);
    float arcLen = bd * 6.2832 / sectors * d;
    float w = 0.03 * (1.0 - d * 0.6);
    float crack = (1.0 - smoothstep(w * 0.5, w, arcLen)) * step(0.06, d);
    float ringc = (1.0 - smoothstep(0.0, 0.025, abs(d - 0.45 - (n - 0.5) * 0.15))) * step(0.5, fxNoise(vec2(ang * 4.0, uSeed + 7.0)));
    float c = max(crack, ringc) * (1.0 - smoothstep(0.75, 1.0, d));
    float dust = (1.0 - smoothstep(0.2, 1.0, d)) * 0.25 * n;
    col = mix(vec3(0.05, 0.04, 0.035), uColor * 2.4, uHeat * c);
    a = c * 0.95 + dust;
  } else {
    float r1 = exp(-fxSq((d - 0.92) / 0.025)); float r2 = exp(-fxSq((d - 0.74) / 0.02));
    float ra = ang + uTime * 0.6;
    float ticks = step(0.76, d) * step(d, 0.9) * smoothstep(0.6, 0.95, sin(ra * 18.0)) * 0.8;
    float star = 0.0;
    for (int i = 0; i < 6; i++) {
      float th = float(i) * 1.0472 - uTime * 0.3;
      star = max(star, 1.0 - smoothstep(0.0, 0.02, abs(dot(vP, vec2(cos(th), sin(th))) - 0.36)));
    }
    star *= step(d, 0.73);
    float inner = exp(-fxSq((d - 0.3) / 0.02));
    float g = r1 + r2 * 0.8 + ticks + star * 0.85 + inner * 0.7;
    col = mix(uColor, vec3(1.0), clamp(g - 0.8, 0.0, 1.0)) * 1.6;
    a = clamp(g, 0.0, 1.0) + (1.0 - smoothstep(0.0, 0.95, d)) * 0.12;
  }
  a *= (1.0 - smoothstep(0.93, 1.0, d)) * uAlpha;
  if (a < 0.003) discard;
  gl_FragColor = vec4(col, clamp(a, 0.0, 1.0));
  ${OUT}
}` },
  // faceted translucent ice shell (freeze)
  ice: {
    blending: THREE.NormalBlending,
    uniforms: { uColor: { value: new THREE.Color('#bff4ff') }, uAlpha: { value: 1 }, uTime: { value: 0 } },
    vs: FRES_VS,
    fs: /* glsl */`
uniform vec3 uColor; uniform float uAlpha; uniform float uTime; varying float vFres; varying vec3 vPos;
void main(){
  float facet = fract(sin(dot(floor(vPos * 3.0), vec3(12.9898, 78.233, 37.719))) * 43758.5453);
  float glint = smoothstep(0.92, 1.0, sin(vPos.y * 6.0 + vPos.x * 4.0 - uTime * 2.0 + facet * 6.0));
  float a = 0.18 + pow(vFres, 1.6) * 0.6 + facet * 0.12 + glint * 0.4;
  vec3 col = mix(uColor, vec3(1.0), clamp(pow(vFres, 2.0) + glint, 0.0, 1.0)) * (0.8 + facet * 0.4);
  gl_FragColor = vec4(col * 1.2, clamp(a * uAlpha, 0.0, 1.0));
  ${OUT}
}` },
  // status icons (billboard): 0 reticle, 1 broken shield, 2 silence, 3 weaken chevrons
  icon: {
    uniforms: { uColor: { value: new THREE.Color() }, uAlpha: { value: 1 }, uTime: { value: 0 }, uKind: { value: 0 } },
    vs: BB_VS,
    fs: /* glsl */`
uniform vec3 uColor; uniform float uAlpha; uniform float uTime; uniform float uKind; varying vec2 vUv;
${SQ}
float band(float x, float w){ return exp(-fxSq(x / w)); }
void main(){
  vec2 p = vUv; float r = length(p); float ang = atan(p.y, p.x); float g = 0.0;
  if (uKind < 0.5) {
    float ra = ang + uTime * 1.2;
    float arcs = band(r - 0.78, 0.045) * step(0.3, abs(sin(ra * 2.0)));
    float inner = band(r - 0.42, 0.03) * step(0.0, sin(ra * 3.0 - uTime * 3.0));
    float tick = band(min(abs(p.x), abs(p.y)), 0.03) * step(0.5, r) * step(r, 0.98);
    g = arcs + inner * 0.7 + tick * 0.9 + exp(-r * r * 120.0);
  } else if (uKind < 1.5) {
    float body = max(abs(p.x) + max(0.0, -p.y) * 0.62 - 0.58, p.y - 0.62);
    float crackX = p.x - 0.12 * sin(p.y * 11.0) - 0.04;
    float inside = step(body, 0.0);
    g = band(body, 0.035) + inside * (0.3 + 0.2 * step(0.0, crackX));
    g *= 1.0 - band(crackX, 0.05) * step(body, 0.02) * 0.9;
  } else if (uKind < 2.5) {
    float ring = band(r - 0.8, 0.05);
    float slash = band(dot(p, vec2(0.7071, 0.7071)), 0.05) * step(r, 0.8);
    vec2 q = p - vec2(-0.32, 0.0); float qr = length(q); float qa = abs(atan(q.y, q.x));
    float waves = band(qr - 0.25, 0.035) * step(qa, 0.75) + band(qr - 0.45, 0.035) * step(qa, 0.65);
    float spk = step(abs(p.y), 0.14) * step(abs(p.x + 0.42), 0.1);
    g = ring + slash + (waves + spk) * 0.8;
  } else {
    float s = fract(uTime * 0.8);
    for (int i = 0; i < 2; i++) {
      float c = 0.55 - float(i) * 0.4 - s * 0.4;
      g += band(p.y - abs(p.x) * 0.9 - c + 0.5, 0.06) * step(abs(p.x), 0.6);
    }
    g *= 1.0 - smoothstep(0.7, 1.0, r);
  }
  float a = clamp(g, 0.0, 1.0) * (1.0 - smoothstep(0.96, 1.0, r)) * uAlpha;
  if (a < 0.003) discard;
  gl_FragColor = vec4(mix(uColor, vec3(1.0), clamp(g - 0.7, 0.0, 1.0)) * 1.4, a);
  ${OUT}
}` },
  // afterimage ghost: fresnel rim + scanlines on a snapshot of the unit's meshes
  ghost: {
    side: THREE.FrontSide,
    uniforms: { uColor: { value: new THREE.Color() }, uAlpha: { value: 1 }, uTime: { value: 0 } },
    vs: FRES_VS,
    fs: /* glsl */`
uniform vec3 uColor; uniform float uAlpha; uniform float uTime; varying float vFres; varying vec3 vPos;
void main(){
  float scan = 0.75 + 0.25 * sin(gl_FragCoord.y * 0.9 + uTime * 20.0);
  float a = (0.18 + pow(vFres, 2.0) * 0.82) * scan * uAlpha;
  if (a < 0.003) discard;
  gl_FragColor = vec4(uColor * (0.5 + pow(vFres, 2.0) * 1.5), clamp(a, 0.0, 1.0));
  ${OUT}
}` },
});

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
.fxn.rx{font-size:34px;letter-spacing:2px;text-transform:uppercase;color:#fff;
  text-shadow:0 2px 0 #000,1px 1px 0 #000,-1px -1px 0 #000,0 0 12px currentColor,0 0 26px currentColor}
.fxn.rx::after{content:'REAKSİYON';display:block;text-align:center;font-size:11px;letter-spacing:4px;color:#fff;opacity:.85;margin-top:3px;text-shadow:0 1px 0 #000}
@media (max-width:640px),(max-height:480px){.fxn{font-size:18px}.fxn.crit{font-size:27px}.fxn.txt{font-size:16px}.fxn.rx{font-size:25px}}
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

// jittered icosahedron: faceted ice shell for the freeze status
function iceShellGeo() {
  const g = new THREE.IcosahedronGeometry(1, 1);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    const h = Math.abs(Math.sin(x * 12.9898 + y * 78.233 + z * 37.719) * 43758.5453) % 1;
    const k = 0.86 + h * 0.34; p.setXYZ(i, x * k, y * k, z * k);
  }
  g.computeVertexNormals();
  return g;
}
const noopStop = () => {}; noopStop.stop = noopStop; noopStop.remove = noopStop;

/**
 * createFX(scene, camera, {quality}) → FX
 * All effects live under one Group added to `scene` (removed by dispose()).
 */
export function createFX(scene, camera, opts = {}) {
  let qName = opts.quality || globalThis.__NL_QUALITY || (R && R.quality) || 'high';
  if (!QUALITY[qName]) qName = 'high';
  const Q = { ...QUALITY[qName] };
  const root = new THREE.Group(); root.name = 'fx';
  scene.add(root);
  // persistent sub-groups (v2): long-lived content lives here so root.children only holds transient effects
  const decalG = new THREE.Group(); decalG.name = 'fx-decals';
  const statusG = new THREE.Group(); statusG.name = 'fx-status';
  const ghostG = new THREE.Group(); ghostG.name = 'fx-ghosts';
  const weatherG = new THREE.Group(); weatherG.name = 'fx-weather';
  root.add(decalG, statusG, ghostG, weatherG);
  const time = { t: 0 };
  const GAIN = { value: 1 };   // shared by every additive material of this instance (see FX_GAIN)
  const OCC = { value: 0.42 };  // how much of the background a glow hides (0 = pure additive)
  const LDR = { value: qName === 'low' ? 1 : 0 };  // low renders without the HDR composer: soft-knee each glow layer
  const LOAD_W = { sphere: 1.0, fireball: 0.9, shock: 0.45, flare: 0.7, beam: 1.1, tube: 0.55, ring: 0.2, slash: 0.3, bolt: 0.25,
    wave: 0.6, portal: 0.7, aura: 0.25, trail: 0.15 };
  let liveAdd = 0;
  const HQ = qName === 'high' || qName === 'ultra';
  const PDEF = HQ ? { FX_HQ: 1 } : {};

  // scratch (never escape)
  const _cA = new THREE.Color(), _cB = new THREE.Color(), _cC = new THREE.Color();
  const _d = new THREE.Vector3(), _v = new THREE.Vector3(), _w = new THREE.Vector3(), _u = new THREE.Vector3();
  const _p1 = new THREE.Vector3(), _p2 = new THREE.Vector3(), _cam = new THREE.Vector3();
  const _kp = new THREE.Vector3(), _kc = new THREE.Vector3(), _proj = new THREE.Vector3();
  const UP = new THREE.Vector3(0, 1, 0);
  const _camQ = new THREE.Quaternion(), _fwd = new THREE.Vector3(), _id = new THREE.Vector3();
  const _sa = new THREE.Vector3(), _sb = new THREE.Vector3(), _sc = new THREE.Vector3();
  const K = { smoke0: new THREE.Color('#2a2220'), smoke1: new THREE.Color('#121010'), pois0: new THREE.Color('#5a8a2a'), pois1: new THREE.Color('#2a4a10'),
    weak0: new THREE.Color('#3a2a5a'), weak1: new THREE.Color('#120a20'), rain0: new THREE.Color('#dbe8ff'), rain1: new THREE.Color('#7fa8ff') };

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
      uniforms: { uScale: { value: 600 }, uAspect: { value: 1.6 }, uFxGain: GAIN, uFxOcc: OCC, uFxLdr: LDR }, vertexShader: PVS, fragmentShader: PFS,
      defines: additive ? { ...PDEF, FX_GAIN: 1 } : { ...PDEF },
      transparent: true, depthWrite: false, blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending, toneMapped: false,
    });
    if (additive) glowBlend(P.mat);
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
    if (!P.live) { if (P === PA) liveAdd = 0; return; }
    const n = P.n, t = time.t; let lo = -1, hi = -1, live = 0;
    const pos = P.pos, vel = P.vel, life = P.life, age = P.age;
    for (let i = 0; i < n; i++) {
      const L = life[i]; if (L <= 0) continue;
      if (lo < 0) lo = i; hi = i;
      const a = age[i] + dt; age[i] = a; const k = a / L;
      if (k >= 1) { life[i] = 0; P.alpha[i] = 0; P.size[i] = 0; continue; }
      live++;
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
    if (P === PA) liveAdd = live;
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
      case 'flame': speed = 1.6; size = 0.75; life = 0.5; grav = -4; drag = 3; s1m = 0.35; a0 = 0.85; turb = 2.5; break;
      case 'leaf': speed = 3.5; size = 0.3; life = 1.4; grav = 1.4; drag = 2.6; s1m = 0.85; turb = 3; spin = 7; break;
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
    beam: new THREE.CylinderGeometry(1, 1, 1, Math.max(8, Q.seg >> 1), Math.round(Q.seg * 1.5), true).translate(0, 0.5, 0),
    sphere: new THREE.SphereGeometry(1, Q.seg, Math.round(Q.seg * 0.66)),
    bb: new THREE.PlaneGeometry(2, 2),                       // billboards / vertical discs (XY)
    wave: new THREE.PlaneGeometry(1, 1, Q.seg, 4),
    fireball: new THREE.IcosahedronGeometry(1, Q.ico),
    ice: iceShellGeo(),
  };
  const ownGeos = []; // dynamic geometries created per pooled rec
  const allMats = [];
  function newMat(def, extra) {
    const blend = (extra && extra.blending) ?? def.blending ?? THREE.AdditiveBlending;
    const add = blend === THREE.AdditiveBlending;
    const m = new THREE.ShaderMaterial({
      uniforms: THREE.UniformsUtils.clone(def.uniforms), vertexShader: def.vs, fragmentShader: GAIN_DECL + def.fs,
      transparent: true, depthWrite: false, blending: def.blending ?? THREE.AdditiveBlending, side: def.side ?? THREE.DoubleSide,
      toneMapped: false, ...extra,
    });
    if (HQ) m.defines = { ...(m.defines || {}), FX_HQ: 1 };
    if (add) { m.defines = { ...(m.defines || {}), FX_GAIN: 1 }; m.uniforms.uFxGain = GAIN; m.uniforms.uFxOcc = OCC; m.uniforms.uFxLdr = LDR; glowBlend(m); }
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
        // glow body + white core (+ outer haze on high/ultra) + muzzle/impact flare caps
        rec.mat = newMat(SH.beam); rec.mat2 = newMat(SH.beam); rec.mat.uniforms.uLayer.value = 1; rec.mat2.uniforms.uLayer.value = 2;
        rec.mesh = new THREE.Group(); rec.glow = mesh(G.beam, rec.mat, 28); rec.core = mesh(G.beam, rec.mat2, 29);
        rec.mesh.add(rec.glow, rec.core);
        if (HQ) { rec.matH = newMat(SH.beam); rec.matH.uniforms.uLayer.value = 0; rec.haze = mesh(G.beam, rec.matH, 27); rec.mesh.add(rec.haze); }
        rec.matC = newMat(SH.flare, { depthTest: false }); rec.cap0 = mesh(G.bb, rec.matC, 34); rec.cap1 = mesh(G.bb, rec.matC, 34);
        rec.mesh.add(rec.cap0, rec.cap1);
        rec.from = new THREE.Vector3(); rec.to = new THREE.Vector3(); rec.q = new THREE.Quaternion(); break;
      }
      case 'bolt': {
        const g = ribbonGeo(BOLT_SEG * 4, BOLT_SEG);
        const uv = g.attributes.uv.array, idx = g.index.array;
        for (let s = 0; s < BOLT_SEG; s++) {
          uv.set([0, 0, 0, 1, 1, 0, 1, 1], s * 8);
          const b = s * 4; idx.set([b, b + 1, b + 2, b + 2, b + 1, b + 3], s * 6);
        }
        rec.mat = newMat(SH.ribbon); rec.mat.uniforms.uCore.value = 110; rec.mat.uniforms.uHalo.value = 4;
        rec.mesh = mesh(g, rec.mat, 32); rec.geo = g;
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
      case 'fireball': rec.mat = newMat(SH.fireball); rec.mesh = mesh(G.fireball, rec.mat, 30); break;
      case 'shock': rec.mat = newMat(SH.shock); rec.mesh = mesh(G.bb, rec.mat, 33); break;
      case 'wave': rec.mat = newMat(SH.wave); rec.mesh = mesh(G.wave, rec.mat, 31); break;
      case 'flare': rec.mat = newMat(SH.flare, { depthTest: false }); rec.mesh = mesh(G.bb, rec.mat, 40); break;
      case 'portal': {
        rec.mat = newMat(SH.portal); rec.mat2 = newMat(SH.portal, { blending: THREE.NormalBlending }); rec.mat2.uniforms.uDark.value = 1;
        rec.mat3 = newMat(SH.ground); rec.mat3.uniforms.uStyle.value = RING_STYLE.rune; rec.mat3.uniforms.uThick.value = 0.05;
        rec.mesh = new THREE.Group(); rec.disc = mesh(G.bb, rec.mat, 30); rec.dark = mesh(G.bb, rec.mat2, 24); rec.gring = mesh(G.quad, rec.mat3, 27);
        rec.dark.position.z = -0.02; rec.mesh.add(rec.dark, rec.disc, rec.gring); break;
      }
      default: break;
    }
    rec.u = rec.mat.uniforms;
    return rec;
  }

  const free = {}; const active = [];
  const PERSIST = { aura: 1, trail: 1, tele: 1, portal: 1 };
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
    // gentle: a point light 0.5 m off the floor at 40+ cd washed the arena floor to white; colour, not wattage, sells the hit
    best.peak = Math.min(30, 13 * strength); best.t = 0; best.life = life; best.L.intensity = best.peak;
  }

  // ------------------------------------------------------------ timers (delayed sub-effects)
  const timers = [];
  function later(sec, fn) { timers.push({ at: time.t + sec, fn }); }

  // ============================================================ step functions (return false when finished)
  const STEP = {
    slash(r) {
      const u = r.u, sw = r.sweep;
      // the blade sweeps to the end of the arc with half its tail still on it, then the tail drains out while fading
      const tl = u.uTail.value, post = Math.min(1, Math.max(0, r.t - sw) / Math.max(0.01, r.life - sw));
      u.uHead.value = r.t < sw ? easeOut(r.t / sw) * (1 + tl * 0.5) : 1 + tl * (0.5 + 0.5 * post);
      u.uAlpha.value = r.t < sw ? 1 : Math.max(0, 1 - post * post);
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
      const fl = 0.86 + 0.14 * Math.sin(t * 73 + r.gen) * Math.sin(t * 31);
      const a = Math.min(1, r.t / 0.05) * (k > 0.7 ? 1 - (k - 0.7) / 0.3 : 1) * fl;
      // width: snaps open thick, settles, thins out as it ends
      const open = r.t < 0.08 ? 1.35 - 0.35 * (r.t / 0.08) : 1, close = k > 0.7 ? 1 - 0.6 * (k - 0.7) / 0.3 : 1;
      const w = r.w * open * close * (1 + 0.06 * Math.sin(t * 40));
      const u1 = r.u, u2 = r.mat2.uniforms;
      u1.uAlpha.value = a; u2.uAlpha.value = a; u1.uTime.value = u2.uTime.value = t; u1.uLen.value = u2.uLen.value = r.len;
      r.glow.scale.set(w, r.len, w); r.core.scale.set(w * 0.3, r.len, w * 0.3);
      if (r.haze) { const uh = r.matH.uniforms; uh.uAlpha.value = a; uh.uTime.value = t; uh.uLen.value = r.len; r.haze.scale.set(w * 2.3, r.len, w * 2.3); }
      // caps: camera-facing flares at both ends (local frame of the oriented group)
      r.q.copy(r.mesh.quaternion).invert().multiply(_camQ);
      r.cap0.quaternion.copy(r.q); r.cap1.quaternion.copy(r.q);
      r.cap0.position.set(0, 0, 0); r.cap1.position.set(0, r.len, 0);
      const cs = (0.45 + w * 1.7) * (1 + 0.12 * Math.sin(t * 50 + r.gen)), ce = (0.55 + w * 2.1) * (1 + 0.18 * Math.sin(t * 37));
      r.cap0.scale.set(cs * 1.3, cs, cs); r.cap1.scale.set(ce * 1.3, ce, ce); r.cap0.visible = r.caps; r.cap1.visible = r.caps;
      r.matC.uniforms.uAlpha.value = a * 0.6;
      r.acc += dt * 40 * Q.mult;
      while (r.acc >= 1) {
        r.acc -= 1; randDir('sphere'); const sp = 3 + Math.random() * 5;
        emit(PA, r.to.x, r.to.y, r.to.z, _d.x * sp, _d.y * sp, _d.z * sp, 0.3 + Math.random() * 0.2, 0.16, 0.04, r.cB, r.cA, 1, 2, 6, 1, 0, 0);
      }
      if (r.caps) { // energy motes shed along the beam
        r.acc2 = (r.acc2 || 0) + dt * Math.min(40, 5 * r.len) * Q.mult;
        while (r.acc2 >= 1) {
          r.acc2 -= 1; const f = Math.random(); randDir('sphere'); const sp = 0.6 + Math.random() * 1.2;
          emit(PA, r.from.x + (r.to.x - r.from.x) * f + _d.x * w * 0.4, r.from.y + (r.to.y - r.from.y) * f + _d.y * w * 0.4, r.from.z + (r.to.z - r.from.z) * f + _d.z * w * 0.4,
            _d.x * sp, _d.y * sp + 0.4, _d.z * sp, 0.35 + Math.random() * 0.3, w * 0.55, 0.02, r.cB, r.cA, 0, 1.5, 0, 0.8, 1, 0);
        }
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
    // ---- v2 transient types
    fireball(r, dt) {
      const k = Math.min(1, r.t / r.life), u = r.u;
      const g = easeOut(Math.min(1, k * 2.2));
      r.mesh.scale.setScalar(Math.max(0.001, r.rad * (0.35 + 0.75 * g)));
      r.mesh.position.y += dt * r.rise; r.mesh.rotation.y += dt * 0.8;
      u.uProg.value = Math.pow(k, 1.2); u.uAlpha.value = Math.min(1, r.t / 0.04) * r.a0; u.uTime.value = time.t + r.seed;
      return r.t < r.life;
    },
    shock(r) {
      const k = Math.min(1, r.t / r.life), u = r.u;
      if (r.follow) r.mesh.quaternion.copy(_camQ);
      u.uProg.value = Math.max(0.02, easeOut(k) * 0.95); u.uAlpha.value = r.a0 * Math.pow(1 - k, 1.2);
      return r.t < r.life;
    },
    wave(r, dt) {
      const k = Math.min(1, r.t / r.life), u = r.u, m = r.mesh;
      m.position.x += r.dx * r.speed * dt; m.position.z += r.dz * r.speed * dt;
      u.uAlpha.value = Math.min(1, r.t / 0.06) * (k > 0.75 ? 1 - (k - 0.75) / 0.25 : 1); u.uTime.value = time.t;
      r.acc += dt * 60 * Q.mult;
      while (r.acc >= 1) {
        r.acc -= 1; const side = rr(1) * r.half;
        const x = m.position.x + r.dz * side - r.dx * Math.abs(side) * 0.3, z = m.position.z - r.dx * side - r.dz * Math.abs(side) * 0.3;
        emit(PA, x, 0.1 + Math.random() * r.h * 0.6, z, rr(1) - r.dx * 2, 1 + Math.random() * 2, rr(1) - r.dz * 2, 0.3 + Math.random() * 0.3,
          0.16, 0.03, r.cA, r.cB, Math.random() < 0.5 ? 1 : 0, 2, 3, 1, 0, 0);
      }
      return r.t < r.life;
    },
    flare(r) {
      const k = Math.min(1, r.t / r.life), u = r.u;
      if (r.target) { if (r.target.isObject3D) r.target.getWorldPosition(r.mesh.position); else if (r.target.pos) r.mesh.position.copy(r.target.pos); }
      r.mesh.quaternion.copy(_camQ);
      const s = r.size * (k < 0.15 ? 0.6 + 0.4 * (k / 0.15) : 1 - 0.25 * (k - 0.15));
      r.mesh.scale.set(s * 1.6, s, s);
      u.uAlpha.value = (k < 0.1 ? k / 0.1 : 1 - (k - 0.1) / 0.9) * (0.9 + 0.1 * Math.sin(time.t * 40));
      return r.t < r.life;
    },
    portal(r, dt) {
      const u = r.u, u2 = r.mat2.uniforms, u3 = r.mat3.uniforms, t = time.t;
      if (!r.closing && r.t >= r.life) { r.closing = true; r.ct = 0; }
      let open;
      if (r.closing) { r.ct += dt; open = Math.max(0, 1 - r.ct / 0.35); }
      else open = easeOut(Math.min(1, r.t / 0.3));
      u.uOpen.value = u2.uOpen.value = 0.15 + 0.85 * open;
      u.uTime.value = u2.uTime.value = u3.uTime.value = t;
      u.uAlpha.value = u2.uAlpha.value = Math.min(1, open * 1.5);
      u3.uAlpha.value = open * 0.8; u3.uProg.value = 0.9;
      const s = 0.2 + 0.8 * open;
      r.disc.scale.set(r.rad * s, r.rad * 1.25 * s, 1); r.dark.scale.copy(r.disc.scale);
      r.disc.position.y = r.dark.position.y = r.rad * 1.25 + 0.15;
      r.gring.scale.setScalar(r.rad * 1.3); r.gring.rotation.y = -t * 0.6;
      if (r.yawCam) { _v.setFromMatrixPosition(camera.matrixWorld); r.mesh.rotation.y = Math.atan2(_v.x - r.mesh.position.x, _v.z - r.mesh.position.z); }
      if (!r.closing) {
        r.acc += dt * 30 * Q.mult;
        const cy = r.mesh.position.y + r.disc.position.y, sy = Math.sin(r.mesh.rotation.y), cy2 = Math.cos(r.mesh.rotation.y);
        while (r.acc >= 1) {
          r.acc -= 1; const a = Math.random() * 6.283, rad = r.rad * (1.1 + Math.random() * 0.6), L = 0.5 + Math.random() * 0.3;
          const lx = Math.cos(a) * rad, ly = Math.sin(a) * rad * 1.25;
          const x = r.mesh.position.x + lx * cy2, z = r.mesh.position.z - lx * sy, y = cy + ly;
          emit(PA, x, y, z, -lx * cy2 / L, -ly / L, lx * sy / L, L, 0.14, 0.04, r.cA, r.cB, Math.random() < 0.3 ? 1 : 0, 0, 0, 1, 0, 0);
        }
      }
      return !(r.closing && r.ct >= 0.35);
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
      const o = s * 7, ax = seg[o], ay = seg[o + 1], az = seg[o + 2], bx = seg[o + 3], by = seg[o + 4], bz = seg[o + 5], w = seg[o + 6] * 1.6; // wide quad: halo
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
    u.uLift.value = o.lift ?? rr(0.22);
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
    setCol(r.u.uColor.value, o.color, '#7ff3ff');
    // secondary (hot) tint: toward white but keeps a hint of the element color so the core doesn't read as flat white
    r.u.uColor2.value.copy(r.u.uColor.value).lerp(_cA.set(1, 1, 1), 0.42);
    r.mat2.uniforms.uColor.value.copy(r.u.uColor.value); r.mat2.uniforms.uColor2.value.copy(r.u.uColor2.value);
    r.u.uSeed.value = Math.random() * 10; r.mat2.uniforms.uSeed.value = r.u.uSeed.value + 1.3;
    r.w = o.width ?? 0.35; r.u.uWob.value = Math.min(0.5, 0.18 + r.w * 0.5) * (o.wobble ?? 1); r.mat2.uniforms.uWob.value = r.u.uWob.value;
    if (r.haze) { r.matH.uniforms.uColor.value.copy(r.u.uColor.value); r.matH.uniforms.uSeed.value = r.u.uSeed.value + 5; r.matH.uniforms.uWob.value = r.u.uWob.value; }
    setCol(r.matC.uniforms.uColor.value, o.color, '#7ff3ff'); r.matC.uniforms.uSeed.value = Math.random() * 6;
    r.caps = o.caps !== false && r.w >= 0.12;
    r.from.copy(from); r.to.copy(to); r.life = o.life ?? 0.4; r.acc = 0;
    r.cA = setCol(r.cA || new THREE.Color(), o.color, '#7ff3ff'); r.cB = setCol(r.cB || new THREE.Color(), '#ffffff');
    r.len = orientTube(r.mesh, r.from, r.to);
    r.glow.scale.set(r.w, r.len, r.w); r.core.scale.set(r.w * 0.3, r.len, r.w * 0.3);
    if (r.haze) r.haze.scale.set(r.w * 2.3, r.len, r.w * 2.3);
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
    // a glowing ball is a hit core, not the area of effect (the ground ring shows that): big AoE/ultimate radii used to grow it
    // past 4-8 m, so the camera ended up inside a coloured dome that washed half the screen; cap it and thin it out
    const SMAX = 2.4;
    if (!dark && r.s1 > SMAX) { r.a0 *= Math.max(0.45, SMAX / r.s1); r.s1 = SMAX + (r.s1 - SMAX) * 0.2; r.s0 = Math.min(r.s0, r.s1 * 0.3); }
    r.mesh.position.copy(pos); r.mesh.scale.setScalar(Math.max(0.001, r.s0));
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
    const rx = cls === 'rx';
    e.on = true; e.t = 0; e.crit = crit; e.life = rx ? 1.6 : crit ? 1.1 : cls === 'txt' ? 1.25 : 0.85;
    e.dx = rx ? 0 : rr(34); e.rise = rx ? 1.3 : crit ? 1.4 : 1.05; e.pop = rx ? 1.8 : crit ? 1.55 : 1.2; e.jy = rx ? 0 : rr(10);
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
  function impactFlash(C, color, s) { // crisp, short impact flash (shared by all keys): glint + tinted bloom + expanding ring
    setCol(_cA, '#ffffff'); setCol(_cB, color, '#ffffff');
    _cC.copy(_cB).lerp(_cA, 0.35);
    // small white-hot glint, a wider element-tinted bloom (that's what reads at a distance) and a thin expanding ring
    emit(PA, C.x, C.y, C.z, 0, 0, 0, 0.09, 0.6 * s, 0.95 * s, _cA, _cC, 3, 0, 0, 0.85, 0, 0);
    emit(PA, C.x, C.y, C.z, 0, 0, 0, 0.18, 1.1 * s, 1.7 * s, _cC, _cB, 0, 0, 0, 0.34, 0, 0);
    emit(PA, C.x, C.y, C.z, 0, 0, 0, 0.22, 0.5 * s, 2.1 * s, _cB, _cB, 5, 0, 0, 0.45, 0, 0);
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
    impactFlash(C, c, Math.min(1.6, 0.5 + 0.5 * s));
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
        else explosion(C, { color: c, radius: Rr * 0.85, big });
        burst(C, { kind: 'flame', color: '#ffc46b', color2: '#ff2a00', count: (small ? 7 : 14) * s, speed: 2 * s, size: 0.75 * Math.max(0.7, s), life: 0.5, spread: 'up', radius: 0.4 * s });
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
        burst(C, { kind: 'leaf', color: '#8dff6a', color2: '#2f9a34', count: 18 * s, speed: 4.5 * s, size: 0.32, life: 1.4, spread: 'up', blend: 'normal' });
        burst(C, { kind: 'leaf', color: '#d8ff7a', color2: '#58c83a', count: 6 * s, speed: 3 * s, size: 0.26, life: 1.2, spread: 'up' });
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
    // v2 ground marks (fire leaves its scorch through explosion())
    if (!small && P.y < 0.6) {
      if (key === 'ice' || key === 'crystal') decal(P, { kind: 'frost', color: c, radius: Rr * 0.9, life: 5 });
      else if (key === 'lightning') decal(P, { kind: 'scorch', color: c, radius: Rr * 0.45, life: 4 });
      else if (big && (key === 'physical' || key === 'sound' || key === 'nature')) decal(P, { kind: 'cracks', color: c, radius: Rr * 1.1, life: 6 });
      else if (big && (key === 'cosmic' || key === 'time' || key === 'void' || key === 'light' || key === 'shadow' || key === 'chaos')) decal(P, { kind: 'glyph', color: c, radius: Rr * 1.1, life: 3 });
    }
    if (big) {
      pillar(P, { color: c, radius: Rr * 0.45, height: 7 + Rr, life: 1.0 });
      flash(c, 0.22);
      if (key !== 'fire') shock(C, { color: c, radius: Rr * 2, life: 0.45, thickness: Rr * 0.1 });
    }
  }

  // ============================================================ v2: layered explosions, waves, flares, portals
  const unitPos = (u) => u && (u.pos || (u.rig && u.rig.root && u.rig.root.position) || (u.isVector3 ? u : u.position));
  const unitH = (u) => Math.max(0.8, (u && ((u.rig && u.rig.height) ?? u.height)) || 2);
  const unitR = (u) => Math.max(0.25, (u && (u.radius ?? (u.rig && u.rig.radius))) || 0.6);
  const finite = (v) => !!v && Number.isFinite(v.x) && Number.isFinite(v.y) && Number.isFinite(v.z);

  function fireball(C, color, rad, o = {}) {
    const r = acquire('fireball'), u = r.u;
    setCol(u.uColor.value, color, '#ff8a2a'); u.uSeed.value = Math.random() * 50; u.uDisp.value = o.disp ?? 0.55; u.uProg.value = 0;
    r.rad = rad; r.life = o.life ?? 0.75; r.rise = o.rise ?? rad * 0.5; r.a0 = o.alpha ?? 1; r.seed = Math.random() * 10;
    r.mesh.position.copy(C); r.mesh.scale.setScalar(rad * 0.35);
  }

  /** shockwave(pos, {color, radius, life, thickness}) — camera-facing chromatic distortion ring + ground ripple */
  function shock(C, o = {}) {
    const r = acquire('shock'), u = r.u, rad = Math.max(0.3, o.radius ?? 3);
    setCol(u.uColor.value, o.color, '#bfe8ff'); u.uSeed.value = Math.random() * 20; u.uProg.value = 0.02;
    u.uThick.value = Math.max(0.012, Math.min(0.12, (o.thickness ?? 0.2) / rad));
    r.life = o.life ?? 0.45; r.a0 = o.alpha ?? 1; r.follow = true;
    r.mesh.position.copy(C); r.mesh.scale.setScalar(rad); r.mesh.quaternion.copy(_camQ);
  }
  function shockwave(pos, o = {}) {
    if (!finite(pos)) return;
    const rad = Math.max(0.5, o.radius ?? 5), c = o.color ?? '#bfe8ff';
    _sc.set(pos.x, pos.y < 0.3 ? pos.y + 1 : pos.y, pos.z);
    shock(_sc, { color: c, radius: rad * 0.8, life: o.life ?? 0.5, thickness: o.thickness ?? rad * 0.05 });
    if (pos.y < 3) {
      _sc.set(pos.x, 0, pos.z);
      ring(_sc, { color: c, color2: '#ffffff', radius: rad, life: (o.life ?? 0.5) * 1.1, thickness: rad * 0.06 });
      ring(_sc, { color: '#ffffff', radius: rad * 0.7, style: 'ripple', life: 0.6, thickness: 0.15, alpha: 0.5 });
      burst(_sc, { kind: 'smoke', color: '#b8aa98', color2: '#6a5e52', count: 10, speed: rad * 1.2, spread: 'ring', size: 0.9, life: 0.8, alpha: 0.35, gravity: -0.2, radius: rad * 0.2 });
    }
  }

  /** v2 explosion: noise fireball core, smoke column, debris sparks, distortion shock ring, ground ring/wall, light flash, scorch decal */
  function explosion(pos, o = {}) {
    if (!finite(pos)) return;
    const rad = Math.max(0.3, o.radius ?? 3), c = o.color ?? '#ff8a2a', big = !!o.big;
    _kc.copy(pos); const C = _kc;
    const ground = pos.y < Math.max(4, rad + 1.5);
    fireball(C, c, rad * 0.8, { life: big ? 0.95 : 0.75 });
    sphere(C, { color: '#fff4dc', s0: rad * 0.2, s1: rad * 0.5, life: 0.11, alpha: 0.6 });
    // light bloom of the blast as soft sprites (no geometric dome)
    setCol(_cA, c); _cC.copy(_cA).lerp(_cB.setRGB(1, 0.95, 0.85), 0.45);
    emit(PA, C.x, C.y, C.z, 0, 0, 0, 0.3, rad * 2.0, rad * 3.4, _cC, _cA, 0, 0, 0, 0.42, 0, 0);
    emit(PA, C.x, C.y + rad * 0.1, C.z, 0, rad * 0.4, 0, 0.55, rad * 1.4, rad * 2.6, _cA, _cA, 0, 1, 0, 0.22, 0, 0);
    burst(C, { kind: 'flame', color: '#ffd27a', color2: '#ff3000', count: 16, speed: rad * 1.6, size: rad * 0.55, life: 0.55, radius: rad * 0.3 });
    shock(C, { color: c, radius: rad * 1.8, life: 0.42, thickness: rad * 0.12 });
    if (ground) {
      _kp.set(pos.x, 0, pos.z);
      ring(_kp, { color: c, color2: '#ffffff', radius: rad * 1.8, life: 0.45, thickness: rad * 0.12 });
      if (Q.mult > 0.5) wall(_kp, { color: c, r0: rad * 0.3, r1: rad * 1.5, h: rad * 0.55, life: 0.4 });
      if (o.decal !== false) decal(_kp, { kind: 'scorch', color: c, radius: rad * 0.9, life: o.decalLife ?? 9 });
    }
    // debris: hot sparks, long gravity streaks, dark chunks
    burst(C, { kind: 'spark', color: '#fff2c0', color2: c, count: 48, speed: rad * 4.5, size: 0.2, life: 0.6, gravity: 10 });
    burst(C, { kind: 'spark', color: '#ffe6a0', color2: '#ff3300', count: 14, speed: rad * 3.2, size: 0.24, life: 1.1, gravity: 14, drag: 0.6, spread: 'up' });
    burst(C, { kind: 'ember', color: '#ffd36b', color2: '#ff3300', count: 24, speed: rad * 1.4, size: 0.2, life: 1.3, spread: 'up' });
    burst(C, { kind: 'shard', color: '#3a2a20', color2: '#120a08', count: 10, speed: rad * 3, size: 0.25, gravity: 14, blend: 'normal' });
    // smoke column: base puff + rising billows (staggered)
    burst(C, { kind: 'smoke', color: '#4a3c36', color2: '#1a1412', count: 12, speed: rad * 0.9, size: rad * 0.8, life: 1.6, alpha: 0.55, gravity: -0.8, radius: rad * 0.3 });
    if (o.smoke !== false && ground) {
      const n = Q.mult > 0.5 ? 3 : 2, x = pos.x, y = pos.y, z = pos.z;
      for (let i = 1; i <= n; i++) later(0.08 * i, () => {
        _sa.set(x + rr(rad * 0.2), y + rad * 0.35 * i, z + rr(rad * 0.2));
        burst(_sa, { kind: 'smoke', color: i === 1 ? '#5a4a40' : '#3a322e', color2: '#141010', count: 7, speed: rad * 0.35, size: rad * (0.7 + 0.2 * i),
          life: 2.2 + i * 0.3, alpha: 0.5, gravity: -1.6 - i * 0.3, spread: 'up', radius: rad * 0.35 });
      });
    }
    glow(C, c, big ? 3 : 2, big ? 0.6 : 0.45);
    if (big) flash(c, 0.3);
  }

  /** wave(pos, dir, {color, speed, length, width, height}) — energy crescent travelling along the ground */
  function wave(pos, dir, o = {}) {
    if (!finite(pos)) return;
    const r = acquire('wave'), u = r.u, yaw = yawOf(dir);
    const width = Math.max(0.5, o.width ?? 3), h = Math.max(0.3, o.height ?? 1.6), speed = Math.max(1, o.speed ?? 16), len = Math.max(1, o.length ?? 12);
    setCol(u.uColor.value, o.color, '#7ff3ff');
    u.uR.value = width * 0.9; u.uArc.value = Math.min(2.6, width / u.uR.value); u.uH.value = h;
    r.dx = Math.sin(yaw); r.dz = Math.cos(yaw); r.speed = speed; r.life = len / speed; r.half = width * 0.5; r.h = h; r.acc = 0;
    r.cA = setCol(r.cA || new THREE.Color(), '#ffffff'); r.cB = setCol(r.cB || new THREE.Color(), o.color, '#7ff3ff');
    r.mesh.position.set(pos.x, (pos.y < 0.6 ? 0 : pos.y) + h * 0.5, pos.z); r.mesh.rotation.set(0, yaw, 0);
    _kp.set(pos.x, 0, pos.z); ring(_kp, { color: o.color ?? '#7ff3ff', radius: width * 0.6, life: 0.3, thickness: 0.2 });
  }

  /** flare(pos | Object3D, color, size, {life}) — lens-flare-ish sprite */
  function flare(pos, color, size = 2.5, o = {}) {
    if (!pos) return;
    const follow = pos.isObject3D ? pos : null;
    if (!follow && !finite(pos)) return;
    const r = acquire('flare');
    setCol(r.u.uColor.value, color, '#fff1c8'); r.u.uSeed.value = Math.random() * 6;
    r.size = Math.max(0.1, Number(size) || 2.5); r.life = o.life ?? 0.55; r.target = follow;
    if (follow) follow.getWorldPosition(r.mesh.position); else r.mesh.position.copy(pos);
    r.mesh.quaternion.copy(_camQ); r.mesh.scale.setScalar(r.size * 0.6);
  }

  /** impact(pos, dir, {color, heavy}) — directional sparks thrown along `dir` (Vector3 or yaw) */
  function impactFx(pos, dir, o = {}) {
    if (!finite(pos)) return;
    const heavy = !!o.heavy, c = o.color ?? '#ffe6b0';
    if (dir == null) _id.set(0, 1, 0);
    else if (typeof dir === 'number') _id.set(Math.sin(dir), 0.18, Math.cos(dir));
    else _id.set(dir.x || 0, (dir.y || 0) + 0.12, dir.z || 0);
    if (_id.lengthSq() < 1e-6) _id.set(0, 1, 0); _id.normalize();
    _sb.copy(pos); if (_sb.y < 0.3) _sb.y += 1.1;
    impactFlash(_sb, c, heavy ? 1.3 : 0.75);
    burst(_sb, { kind: 'spark', color: '#ffffff', color2: c, count: heavy ? 34 : 16, speed: heavy ? 15 : 10, size: heavy ? 0.18 : 0.14, life: heavy ? 0.45 : 0.3,
      gravity: 12, drag: 2.5, spread: 'cone', dir: _id, angle: heavy ? 0.6 : 0.45 });
    if (heavy) {
      burst(_sb, { kind: 'shard', color: c, color2: '#6a5040', count: 8, speed: 7, size: 0.2, gravity: 14, spread: 'cone', dir: _id, angle: 0.8 });
      shock(_sb, { color: c, radius: 1.5, life: 0.26, thickness: 0.2, alpha: 0.55 });
      if (pos.y < 2.5) { _kp.set(pos.x, 0, pos.z); ring(_kp, { color: c, radius: 1.8, life: 0.3, thickness: 0.13, alpha: 0.6 }); }
      glow(_sb, c, 1.2, 0.2);
    } else burst(_sb, { kind: 'soft', color: c, count: 3, speed: 1, size: 0.5, life: 0.18 });
  }

  /** portal(pos, {color, color2, radius, life, dir}) → {stop()} — swirling vertical rift (faces camera unless dir given) */
  function portal(pos, o = {}) {
    if (!finite(pos)) return noopStop;
    const r = acquire('portal'), c = o.color ?? '#9b6bff', rad = Math.max(0.4, o.radius ?? 1.4);
    setCol(r.u.uColor.value, c); setCol(r.u.uColor2.value, o.color2, '#e8d8ff'); setCol(r.mat2.uniforms.uColor.value, c); setCol(r.mat3.uniforms.uColor.value, c);
    setCol(r.mat3.uniforms.uColor2.value, '#ffffff');
    r.u.uSeed.value = r.mat2.uniforms.uSeed.value = Math.random() * 30;
    r.rad = rad; r.life = o.life ?? 2.5; r.closing = false; r.ct = 0; r.acc = 0; r.yawCam = o.dir == null;
    r.cA = setCol(r.cA || new THREE.Color(), '#ffffff'); r.cB = setCol(r.cB || new THREE.Color(), c);
    r.mesh.position.set(pos.x, pos.y < 0.6 ? 0 : pos.y, pos.z); r.mesh.rotation.set(0, r.yawCam ? 0 : yawOf(o.dir), 0);
    r.gring.position.y = 0.04;
    _sa.set(pos.x, (pos.y < 0.6 ? 0 : pos.y) + rad * 1.25, pos.z);
    burst(_sa, { kind: 'star', color: '#ffffff', color2: c, count: 14, speed: 4, size: 0.3, life: 0.5 });
    glow(_sa, c, 1.2, 0.5);
    const gen = r.gen;
    const h = () => { if (r.gen === gen && !r.dead && !r.closing) { r.closing = true; r.ct = 0; } };
    h.stop = h; h.close = h; h.remove = h;
    return h;
  }

  /** reaction(pos | unit, name, color) — big elemental reaction burst with Turkish name text */
  function reaction(pos, name, color) {
    const up = pos && !pos.isVector3 && pos.rig ? pos : null;
    const p = up ? unitPos(up) : pos;
    if (!finite(p)) return;
    const c = color ?? '#ffe27a';
    const C = _sc.set(p.x, up ? p.y + unitH(up) * 0.6 : (p.y < 0.3 ? p.y + 1.2 : p.y), p.z);
    shock(C, { color: c, radius: 4.5, life: 0.5, thickness: 0.45 });
    sphere(C, { color: c, s0: 0.4, s1: 2.6, life: 0.32, alpha: 0.9 });
    sphere(C, { color: '#ffffff', s0: 0.2, s1: 1.2, life: 0.12 });
    burst(C, { kind: 'star', color: '#ffffff', color2: c, count: 34, speed: 7, size: 0.4, life: 0.8, drag: 2.5 });
    burst(C, { kind: 'spark', color: '#ffffff', color2: c, count: 46, speed: 13, size: 0.18, life: 0.5, gravity: 6 });
    burst(C, { kind: 'soft', color: c, count: 8, speed: 2, size: 1.4, life: 0.5, alpha: 0.5 });
    flare(C, c, 4.2, { life: 0.5 });
    glow(C, c, 2.5, 0.5);
    _kp.set(p.x, 0, p.z);
    ring(_kp, { color: c, color2: '#ffffff', radius: 4.2, life: 0.55, thickness: 0.35 });
    ring(_kp, { color: c, radius: 2.6, style: 'rune', life: 0.9, thickness: 0.12, spin: 2 });
    if (p.y < 3) decal(_kp, { kind: 'glyph', color: c, radius: 2.4, life: 2.6 });
    flash(c, 0.16);
    let label = String(name ?? 'Reaksiyon').trim() || 'Reaksiyon';
    if (!/[!?]$/.test(label)) label += '!';
    _sb.set(C.x, C.y + 0.9, C.z);
    spawnNum(_sb, label, 'rx', c, false);
  }

  // ============================================================ v2: ground decals (own pool, cap per quality)
  const DECAL_KIND = { scorch: 0, burn: 0, frost: 1, ice: 1, crack: 2, cracks: 2, glyph: 3, rune: 3 };
  const DECAL_LIFE = [9, 6, 7, 5];
  const decals = []; let decalSeq = 0;
  /** decal(pos, {kind:'scorch'|'frost'|'cracks'|'glyph', color, radius, life, rot}) — flat ground mark that fades out */
  function decal(pos, o = {}) {
    if (!finite(pos) || Q.decals <= 0) return;
    const kind = typeof o.kind === 'number' ? Math.max(0, Math.min(3, o.kind | 0)) : (DECAL_KIND[o.kind] ?? 0);
    const rad = Math.max(0.3, Math.min(30, o.radius ?? 2));
    // de-dupe: a fresh decal of the same kind at the same spot is refreshed instead of stacked
    for (let i = 0; i < decals.length; i++) {
      const d = decals[i];
      if (d.on && d.kind === kind && d.t < 0.6 && Math.abs(d.x - pos.x) < rad * 0.6 && Math.abs(d.z - pos.z) < rad * 0.6) {
        d.t = Math.min(d.t, 0.1); d.rad = Math.max(d.rad, rad); d.mesh.scale.setScalar(d.rad); return;
      }
    }
    let d = null;
    for (let i = 0; i < decals.length; i++) if (!decals[i].on) { d = decals[i]; break; }
    if (!d && decals.length < Q.decals) {
      const mat = newMat(SH.decal, { polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
      d = { mesh: mesh(G.quad, mat, 21), u: mat.uniforms, on: false, t: 0, life: 1, kind: 0, x: 0, z: 0, rad: 1 };
      decals.push(d);
    }
    if (!d) { // cap reached: recycle the oldest (by relative age)
      let bk = -1;
      for (let i = 0; i < decals.length; i++) { const e = decals[i]; const k = e.t / e.life; if (k > bk) { bk = k; d = e; } }
    }
    d.on = true; d.t = 0; d.kind = kind; d.life = Math.max(0.5, o.life ?? DECAL_LIFE[kind]); d.x = pos.x; d.z = pos.z; d.rad = rad;
    const u = d.u; u.uKind.value = kind; u.uSeed.value = Math.random() * 40; u.uAlpha.value = 0; u.uHeat.value = 1;
    setCol(u.uColor.value, o.color, kind === 0 ? '#ff7a2a' : kind === 1 ? '#bfeeff' : kind === 2 ? '#ff6a2a' : '#c37bff');
    decalSeq = (decalSeq + 1) % 8;
    d.mesh.position.set(pos.x, 0.025 + decalSeq * 0.004, pos.z); d.mesh.rotation.set(0, o.rot ?? Math.random() * 6.283, 0); d.mesh.scale.setScalar(rad);
    if (!d.mesh.parent) decalG.add(d.mesh);
  }
  function updateDecals(dt) {
    for (let i = 0; i < decals.length; i++) {
      const d = decals[i]; if (!d.on) continue;
      d.t += dt; const u = d.u;
      if (d.t >= d.life) { d.on = false; decalG.remove(d.mesh); continue; }
      const fadeT = Math.min(1.5, d.life * 0.35);
      u.uAlpha.value = Math.min(1, d.t / 0.12) * Math.min(1, (d.life - d.t) / fadeT);
      u.uHeat.value = d.kind === 3 ? 1 : Math.max(0, 1 - d.t / (d.life * 0.35));
      u.uTime.value = time.t;
    }
  }

  // ============================================================ v2: looping status visuals
  // id → [main color, secondary color, icon kind (-1 none), ground ring style (-1 none)]
  const ST = {
    burn: ['#ffd36b', '#ff3a0a', -1, -1], chill: ['#bfeeff', '#6fc8ff', -1, RING_STYLE.frost], freeze: ['#dff8ff', '#7fd8ff', -1, RING_STYLE.frost],
    shock: ['#fff6b0', '#ffe14a', -1, -1], wet: ['#cfeaff', '#3aa8ff', -1, -1], poison: ['#c8ff6a', '#5aa82a', -1, -1],
    bleed: ['#ff4a5a', '#7a0010', -1, -1], mark: ['#fff2b0', '#ffd84a', 0, -1], weaken: ['#b9a6ff', '#3a2a5a', 3, -1],
    armorbreak: ['#d0a8ff', '#8a4dff', 1, -1], slow: ['#c0ccff', '#8090ff', -1, RING_STYLE.clock], stun: ['#fff4a0', '#ffd23a', -1, -1],
    knockup: ['#e8c8ff', '#c77dff', -1, -1], silence: ['#b0fff0', '#4dffd2', 2, -1], enrage: ['#ff8a4a', '#ff1a1a', -1, RING_STYLE.rune],
  };
  const statusRecs = [];
  const statusFree = {};
  let arcBudget = 0;
  function statusHandle(rec) {
    const gen = rec.gen; let done = false;
    const h = () => { if (done) return; done = true; if (rec.gen === gen && rec.on && --rec.refs <= 0) rec.stopping = true; };
    h.stop = h; h.remove = h;
    return h;
  }
  function makeStatusRec(id, def) {
    const rec = { id, def, gen: 0, on: false, unit: null, refs: 0, stopping: false, fade: 0, t: 0, until: Infinity, k: 0,
      acc: new Float32Array(4), arcT: 0, group: new THREE.Group(), shell: null, icon: null, gring: null,
      cA: new THREE.Color(), cB: new THREE.Color(), cC: new THREE.Color(), cD: new THREE.Color() };
    rec.group.name = 'fx-status-' + id;
    if (def[2] >= 0) {
      const m = newMat(SH.icon, { depthTest: id !== 'mark' ? true : false }); m.uniforms.uKind.value = def[2];
      rec.icon = mesh(G.bb, m, 34); rec.group.add(rec.icon);
    }
    if (def[3] >= 0) {
      const m = newMat(SH.ground); m.uniforms.uStyle.value = def[3]; m.uniforms.uThick.value = 0.06; m.uniforms.uProg.value = 0.9;
      rec.gring = mesh(G.quad, m, 26); rec.gring.position.y = 0.045; rec.group.add(rec.gring);
    }
    if (id === 'freeze') { rec.shell = mesh(G.ice, newMat(SH.ice, { side: THREE.DoubleSide }), 29); rec.group.add(rec.shell); }
    return rec;
  }
  /** status(unit, statusId, {color, time, scale}) → stop()  (the returned function also has .stop()) */
  function status(unit, id, o = {}) {
    if (!unit || !id || !unitPos(unit)) return noopStop;
    for (let i = 0; i < statusRecs.length; i++) {
      const r = statusRecs[i];
      if (r.on && r.unit === unit && r.id === id && !r.stopping) {
        r.refs++; if (o.time > 0) r.until = Math.max(r.until === Infinity ? 0 : r.until, time.t + o.time);
        return statusHandle(r);
      }
    }
    let live = 0; for (let i = 0; i < statusRecs.length; i++) if (statusRecs[i].on) live++;
    if (live >= Q.status) return undefined; // over budget: caller falls back (elements.js tints)
    const key = ST[id] ? id : '_generic';
    const def = ST[id] || ['#ffffff', o.color ?? '#9fe8ff', -1, -1];
    const list = statusFree[key] || (statusFree[key] = []);
    const rec = list.pop() || makeStatusRec(key === '_generic' ? 'generic' : id, def);
    rec.id = id; rec.def = def; rec.gen++; rec.on = true; rec.unit = unit; rec.refs = 1; rec.stopping = false; rec.fade = 0; rec.t = 0; rec.k = 0;
    rec.acc.fill(0); rec.arcT = 0; rec.key = key;
    rec.until = o.time > 0 ? time.t + o.time : id === 'enrage' ? time.t + 4 : Infinity;
    setCol(rec.cA, def[0]); setCol(rec.cB, o.color ?? def[1]); rec.cC.copy(rec.cB).multiplyScalar(0.35); rec.cD.set('#ffffff');
    rec.sc = Math.max(0.7, Math.min(3, unitR(unit) / 0.5)) * (o.scale ?? 1);
    if (rec.icon) setCol(rec.icon.material.uniforms.uColor.value, rec.cB);
    if (rec.gring) { setCol(rec.gring.material.uniforms.uColor.value, rec.cB); setCol(rec.gring.material.uniforms.uColor2.value, rec.cA); }
    if (rec.shell) setCol(rec.shell.material.uniforms.uColor.value, rec.cA);
    const p = unitPos(unit); rec.group.position.copy(p); rec.group.visible = true;
    statusG.add(rec.group);
    if (statusRecs.indexOf(rec) < 0) statusRecs.push(rec);
    // one-shot start accents
    const h = unitH(unit), rad = unitR(unit);
    if (id === 'freeze') { _sa.set(p.x, 0, p.z); decal(_sa, { kind: 'frost', radius: rad * 2.4, life: 3.5 }); burst(_sa.set(p.x, p.y + h * 0.5, p.z), { kind: 'shard', color: '#ffffff', color2: '#8fe6ff', count: 10, speed: 3, size: 0.22, gravity: 6 }); }
    else if (id === 'knockup') { _sa.set(p.x, 0, p.z); ring(_sa, { color: def[1], radius: rad * 3, life: 0.4, thickness: 0.2 }); }
    else if (id === 'stun') burst(_sa.set(p.x, p.y + h + 0.2, p.z), { kind: 'star', color: '#ffffff', color2: def[1], count: 8, speed: 2.5, size: 0.3, life: 0.4 });
    else if (id === 'mark') flare(_sa.set(p.x, p.y + h * 0.55, p.z), def[1], 1.6, { life: 0.3 });
    return statusHandle(rec);
  }
  function endStatus(rec) {
    rec.on = false; rec.unit = null; statusG.remove(rec.group);
    (statusFree[rec.key] || (statusFree[rec.key] = [])).push(rec);
  }
  // particles emitted this frame for rate/s (fractional accumulator per channel)
  function rate(rec, ch, perSec, dt) { const a = rec.acc[ch] + perSec * Q.mult * dt; const n = a | 0; rec.acc[ch] = a - n; return n; }
  function bodyPoint(px, py, pz, rad, h, y0, y1, out) {
    const a = Math.random() * 6.283, r0 = rad * (0.45 + Math.random() * 0.5);
    return out.set(px + Math.cos(a) * r0, py + h * (y0 + Math.random() * (y1 - y0)), pz + Math.sin(a) * r0);
  }
  function arc(ax, ay, az, bx, by, bz, color, width, life) {
    const r = acquire('bolt');
    setCol(r.u.uColor.value, color, '#ffe14a');
    r.from.set(ax, ay, az); r.to.set(bx, by, bz); r.branches = 1; r.w = width; r.life = life; r.regen = 0;
    genBolt(r); writeBolt(r); r.regen = 0.04;
  }
  function updateStatuses(dt) {
    for (let i = 0; i < statusRecs.length; i++) {
      const r = statusRecs[i]; if (!r.on) continue;
      const un = r.unit;
      r.t += dt;
      if (!r.stopping && (un.alive === false || time.t >= r.until)) r.stopping = true;
      const vis = un.benched !== true && !(un.rig && un.rig.root && un.rig.root.visible === false);
      r.fade = r.stopping ? r.fade - dt / 0.3 : Math.min(1, r.fade + dt / 0.2);
      if (r.fade <= 0 && r.stopping) {
        if (r.id === 'freeze' && un.alive !== false && vis) { // shatter
          const p = unitPos(un), h = unitH(un);
          _sa.set(p.x, p.y + h * 0.5, p.z);
          burst(_sa, { kind: 'shard', color: '#ffffff', color2: '#8fe6ff', count: 26, speed: 6.5, size: 0.3, life: 0.9, gravity: 12 });
          burst(_sa, { kind: 'star', color: '#ffffff', color2: '#bff4ff', count: 6, speed: 2, size: 0.4, life: 0.4 });
          _sa.y = 0; ring(_sa, { color: '#bff4ff', radius: unitR(un) * 2.6, style: 'frost', life: 0.5, thickness: 0.15 });
        }
        endStatus(r); continue;
      }
      const p = unitPos(un); if (!p) { endStatus(r); continue; }
      r.group.position.copy(p); r.group.visible = vis;
      if (!vis) continue;
      const f = Math.max(0, r.fade), h = unitH(un), rad = unitR(un), sc = r.sc, px = p.x, py = p.y, pz = p.z, t = time.t;
      const emitOn = !r.stopping;
      if (r.icon) {
        const iu = r.icon.material.uniforms; iu.uTime.value = t; r.icon.quaternion.copy(_camQ);
        if (r.id === 'mark') { r.icon.position.y = h * 0.55; r.icon.scale.setScalar(Math.max(0.9, rad * 1.8) * (1 + 0.06 * Math.sin(t * 6))); iu.uAlpha.value = f * 0.9; }
        else { r.icon.position.y = h + 0.45 * sc; r.icon.scale.setScalar(0.38 * sc * (1 + 0.05 * Math.sin(t * 5))); iu.uAlpha.value = f * (r.id === 'armorbreak' ? 0.75 + 0.25 * Math.sin(t * 17) : 0.95); }
      }
      if (r.gring) {
        const gu = r.gring.material.uniforms; gu.uTime.value = t; gu.uAlpha.value = f * (r.id === 'slow' ? 0.75 : 0.55);
        r.gring.position.y = 0.045 - py; r.gring.scale.setScalar(rad * (r.id === 'slow' ? 2.6 : 2.2)); r.gring.rotation.y = r.id === 'slow' ? -t * 0.4 : t * 0.3;
      }
      if (r.shell) {
        const su = r.shell.material.uniforms; su.uTime.value = t; su.uAlpha.value = f;
        const g = Math.min(1, r.t / 0.15);
        r.shell.position.y = h * 0.5; r.shell.scale.set(rad * 1.7 * g, h * 0.62 * g, rad * 1.7 * g);
      }
      if (!emitOn) continue;
      let n;
      switch (r.id) {
        case 'burn': case 'enrage': {
          const fire = r.id === 'burn';
          n = rate(r, 0, (fire ? 30 : 34) * sc, dt);
          for (let j = 0; j < n; j++) { bodyPoint(px, py, pz, rad, h, 0.12, 0.85, _sa);
            emit(PA, _sa.x, _sa.y, _sa.z, rr(0.3), 1.8 + Math.random() * 1.6, rr(0.3), 0.45 + Math.random() * 0.25, 0.34 * Math.sqrt(sc), 0.06, r.cA, r.cB, 0, 1, -1, 0.85, 2, 0); }
          n = rate(r, 1, 6 * sc, dt);
          for (let j = 0; j < n; j++) { bodyPoint(px, py, pz, rad, h, 0.3, 0.9, _sa);
            emit(PA, _sa.x, _sa.y, _sa.z, rr(0.6), 1 + Math.random(), rr(0.6), 1 + Math.random() * 0.4, 0.09, 0.03, r.cD, r.cB, 0, 1, -1.5, 1, 3, 0); }
          n = rate(r, 2, fire ? 3 : 1.5, dt);
          for (let j = 0; j < n; j++) emit(PN, px + rr(rad * 0.4), py + h * 0.95, pz + rr(rad * 0.4), rr(0.3), 0.6, rr(0.3), 1.3, 0.6 * sc, 1.5 * sc, K.smoke0, K.smoke1, 4, 1, -1.2, 0.32, 1, 0.6);
          break;
        }
        case 'chill': case 'freeze': {
          n = rate(r, 0, r.id === 'freeze' ? 7 : 10, dt);
          for (let j = 0; j < n; j++) { bodyPoint(px, py, pz, rad * 1.2, h, 0.1, 0.9, _sa);
            emit(PA, _sa.x, _sa.y, _sa.z, rr(0.3), -0.25, rr(0.3), 1 + Math.random() * 0.5, 0.5 * sc, 1.1 * sc, r.cA, r.cB, 0, 1, 0, 0.22, 0.6, 0); }
          n = rate(r, 1, 3, dt);
          for (let j = 0; j < n; j++) { bodyPoint(px, py, pz, rad * 1.1, h, 0.2, 1, _sa);
            emit(PA, _sa.x, _sa.y, _sa.z, 0, 0.1, 0, 0.5, 0.22, 0.05, r.cD, r.cB, 3, 0, 0, 1, 0, 1); }
          break;
        }
        case 'shock': {
          n = rate(r, 0, 10, dt);
          for (let j = 0; j < n; j++) { bodyPoint(px, py, pz, rad, h, 0.2, 0.95, _sa); randDir('sphere'); const sp = 3 + Math.random() * 3;
            emit(PA, _sa.x, _sa.y, _sa.z, _d.x * sp, _d.y * sp, _d.z * sp, 0.2, 0.12, 0.03, r.cA, r.cB, 1, 3, 4, 1, 0, 0); }
          r.arcT -= dt;
          if (r.arcT <= 0 && arcBudget > 0) {
            arcBudget--; r.arcT = 0.1 + Math.random() * 0.14;
            bodyPoint(px, py, pz, rad * 1.1, h, 0.15, 0.95, _sa); bodyPoint(px, py, pz, rad * 1.1, h, 0.15, 0.95, _sb);
            arc(_sa.x, _sa.y, _sa.z, _sb.x, _sb.y, _sb.z, r.cB, 0.05 * Math.sqrt(sc), 0.12);
          }
          break;
        }
        case 'wet': {
          n = rate(r, 0, 11, dt);
          for (let j = 0; j < n; j++) { bodyPoint(px, py, pz, rad * 0.9, h, 0.3, 0.95, _sa);
            emit(PA, _sa.x, _sa.y, _sa.z, rr(0.2), -0.4, rr(0.2), 0.7, 0.09, 0.07, r.cA, r.cB, 0, 0.3, 12, 0.9, 0, 0); }
          n = rate(r, 1, 3, dt);
          for (let j = 0; j < n; j++) { bodyPoint(px, py, pz, rad, h, 0.2, 0.9, _sa);
            emit(PA, _sa.x, _sa.y, _sa.z, 0, 0, 0, 0.6, 0.3 * sc, 0.5 * sc, r.cB, r.cB, 0, 0, 0, 0.18, 0, 0); }
          break;
        }
        case 'poison': {
          n = rate(r, 0, 9, dt);
          for (let j = 0; j < n; j++) { bodyPoint(px, py, pz, rad, h, 0.1, 0.8, _sa);
            emit(PA, _sa.x, _sa.y, _sa.z, rr(0.2), 0.8 + Math.random() * 0.6, rr(0.2), 0.9, 0.12, 0.24, r.cA, r.cB, 5, 1, 0, 0.85, 1.5, 0); }
          n = rate(r, 1, 4, dt);
          for (let j = 0; j < n; j++) { bodyPoint(px, py, pz, rad, h, 0.1, 0.6, _sa);
            emit(PN, _sa.x, _sa.y, _sa.z, rr(0.2), 0.2, rr(0.2), 1.3, 0.6 * sc, 1.3 * sc, K.pois0, K.pois1, 4, 1, -0.3, 0.3, 0.8, 0.5); }
          break;
        }
        case 'bleed': {
          n = rate(r, 0, 7, dt);
          for (let j = 0; j < n; j++) { bodyPoint(px, py, pz, rad * 0.9, h, 0.4, 0.8, _sa);
            emit(PN, _sa.x, _sa.y, _sa.z, rr(0.4), 0.3, rr(0.4), 0.8, 0.11, 0.08, r.cA, r.cB, 0, 0.4, 13, 1, 0, 0); }
          if (((t * 1.25) | 0) !== r.k) { r.k = (t * 1.25) | 0; bodyPoint(px, py, pz, rad, h, 0.4, 0.75, _sa);
            burst(_sa, { kind: 'spark', color: '#ff6a6a', color2: '#7a0010', count: 4, speed: 3, size: 0.1, life: 0.3, gravity: 10 }); }
          break;
        }
        case 'mark': {
          n = rate(r, 0, 4, dt);
          for (let j = 0; j < n; j++) { bodyPoint(px, py, pz, rad, h, 0.3, 0.9, _sa); emit(PA, _sa.x, _sa.y, _sa.z, 0, 0.4, 0, 0.5, 0.18, 0.04, r.cD, r.cB, 3, 0, 0, 0.8, 0, 1); }
          break;
        }
        case 'weaken': {
          n = rate(r, 0, 7, dt);
          for (let j = 0; j < n; j++) { bodyPoint(px, py, pz, rad, h, 0.4, 1, _sa);
            emit(PN, _sa.x, _sa.y, _sa.z, rr(0.2), -0.3, rr(0.2), 1.1, 0.5 * sc, 1.1 * sc, K.weak0, K.weak1, 4, 1, 0.3, 0.42, 0.6, 0.5); }
          break;
        }
        case 'armorbreak': {
          n = rate(r, 0, 4, dt);
          for (let j = 0; j < n; j++) { bodyPoint(px, py, pz, rad, h, 0.35, 0.8, _sa);
            emit(PA, _sa.x, _sa.y, _sa.z, rr(1), 0.8, rr(1), 0.7, 0.15, 0.08, r.cA, r.cB, 2, 1, 9, 1, 0, 8); }
          break;
        }
        case 'slow': {
          n = rate(r, 0, 5, dt);
          for (let j = 0; j < n; j++) { bodyPoint(px, py, pz, rad * 1.4, h, 0.05, 0.9, _sa);
            emit(PA, _sa.x, _sa.y, _sa.z, rr(0.1), 0.15, rr(0.1), 1.4, 0.2, 0.05, r.cA, r.cB, Math.random() < 0.5 ? 3 : 0, 3, 0, 0.8, 0, 0.4); }
          break;
        }
        case 'stun': {
          n = rate(r, 0, 130, dt);
          const orb = rad * 0.8 + 0.25, hy = py + h + 0.22 * sc;
          for (let j = 0; j < n; j++) { r.k = (r.k + 1) % 3; const a = t * 5 + r.k * 2.094;
            emit(PA, px + Math.cos(a) * orb, hy + Math.sin(a * 2 + r.k) * 0.06, pz + Math.sin(a) * orb, 0, 0, 0, 0.2, 0.26 * Math.sqrt(sc), 0.08, r.cA, r.cB, 3, 0, 0, 1, 0, 0); }
          break;
        }
        case 'knockup': {
          n = rate(r, 0, 22, dt);
          for (let j = 0; j < n; j++) { bodyPoint(px, py, pz, rad * 1.1, h, 0, 0.8, _sa);
            emit(PA, _sa.x, _sa.y, _sa.z, 0, 7 + Math.random() * 3, 0, 0.22, 0.16, 0.04, r.cD, r.cB, 1, 1, 0, 0.9, 0, 0); }
          n = rate(r, 1, 6, dt);
          for (let j = 0; j < n; j++) emit(PA, px + rr(rad * 0.5), py, pz + rr(rad * 0.5), 0, -1, 0, 0.4, 0.6 * sc, 1.2 * sc, r.cB, r.cB, 0, 1, 0, 0.3, 0, 0);
          break;
        }
        case 'silence': {
          n = rate(r, 0, 3, dt);
          for (let j = 0; j < n; j++) { bodyPoint(px, py, pz, rad, h, 0.6, 1, _sa); emit(PA, _sa.x, _sa.y, _sa.z, 0, 0.5, 0, 0.6, 0.12, 0.03, r.cA, r.cB, 0, 1, 0, 0.8, 0.6, 0); }
          break;
        }
        default: {
          n = rate(r, 0, 8, dt);
          for (let j = 0; j < n; j++) { bodyPoint(px, py, pz, rad, h, 0.1, 0.9, _sa);
            emit(PA, _sa.x, _sa.y, _sa.z, rr(0.2), 1, rr(0.2), 0.7, 0.2, 0.05, r.cA, r.cB, 0, 1, 0, 0.8, 1, 0); }
        }
      }
    }
  }

  // ============================================================ v2: afterimages (pose snapshots of a unit's meshes)
  const ghostCopies = [];   // {group, meshes:[], mat, on, t, life}
  const spawners = [];      // {on, unit, srcs:[], n, left, nextAt, interval, life, color}
  const _gScore = new Float32Array(1024), _gList = [], _gStack = [];
  function selectGhostSources(rootObj, out) {
    out.length = 0; _gList.length = 0; _gStack.length = 0; _gStack.push(rootObj);
    while (_gStack.length && _gList.length < 1024) {
      const o = _gStack.pop();
      if (o.visible === false) continue;
      if (o.isMesh && !o.isSkinnedMesh && !o.isInstancedMesh && o.geometry && o.geometry.attributes && o.geometry.attributes.position) {
        const g = o.geometry; if (!g.boundingSphere) g.computeBoundingSphere();
        _gScore[_gList.length] = (g.boundingSphere ? g.boundingSphere.radius : 0.1) * o.matrixWorld.getMaxScaleOnAxis();
        _gList.push(o);
      }
      const ch = o.children; for (let i = 0; i < ch.length; i++) _gStack.push(ch[i]);
    }
    const budget = Math.min(Q.ghostMeshes, _gList.length);
    for (let k = 0; k < budget; k++) { // partial selection sort: largest pieces first
      let bi = k; for (let i = k + 1; i < _gList.length; i++) if (_gScore[i] > _gScore[bi]) bi = i;
      if (bi !== k) { const tm = _gList[k]; _gList[k] = _gList[bi]; _gList[bi] = tm; const ts = _gScore[k]; _gScore[k] = _gScore[bi]; _gScore[bi] = ts; }
      out.push(_gList[k]);
    }
    _gList.length = 0;
    return out;
  }
  function takeCopy() {
    for (let i = 0; i < ghostCopies.length; i++) if (!ghostCopies[i].on) return ghostCopies[i];
    if (ghostCopies.length < Q.ghostCopies) {
      const c = { group: new THREE.Group(), meshes: [], mat: newMat(SH.ghost), on: false, t: 0, life: 1 };
      c.group.name = 'fx-ghost'; c.group.matrixAutoUpdate = false; ghostCopies.push(c); return c;
    }
    let best = null, bk = -1; // steal the most faded one
    for (let i = 0; i < ghostCopies.length; i++) { const c = ghostCopies[i]; if (c.t / c.life > bk) { bk = c.t / c.life; best = c; } }
    return best;
  }
  function snapshot(sp) {
    const c = takeCopy(); if (!c) return;
    const srcs = sp.srcs;
    for (let j = 0; j < srcs.length; j++) {
      const s = srcs[j];
      let m = c.meshes[j];
      if (!m) { m = new THREE.Mesh(s.geometry, c.mat); m.matrixAutoUpdate = false; m.frustumCulled = false; m.renderOrder = 23; c.meshes.push(m); c.group.add(m); }
      m.geometry = s.geometry; m.matrix.copy(s.matrixWorld); m.matrixWorldNeedsUpdate = true; m.visible = s.visible !== false;
    }
    for (let j = srcs.length; j < c.meshes.length; j++) c.meshes[j].visible = false;
    // skinned body (Blender bodies): bake the current pose on the CPU into this copy's own geometry
    if (c.skinM) c.skinM.visible = false;
    if (sp.skinFn && sp.skinMesh) {
      try {
        const g = sp.skinFn(c.skinG && c.skinG.attributes.position.count === sp.skinMesh.geometry.attributes.position.count ? c.skinG : null);
        if (g) {
          c.skinG = g;
          if (!c.skinM) { c.skinM = new THREE.Mesh(g, c.mat); c.skinM.matrixAutoUpdate = false; c.skinM.frustumCulled = false; c.skinM.renderOrder = 23; c.group.add(c.skinM); }
          c.skinM.geometry = g; c.skinM.matrix.copy(sp.skinMesh.matrixWorld); c.skinM.matrixWorldNeedsUpdate = true; c.skinM.visible = sp.skinMesh.visible !== false;
        }
      } catch (e) { /* ghost without the body is fine */ }
    }
    setCol(c.mat.uniforms.uColor.value, sp.color); c.mat.uniforms.uAlpha.value = 0.85;
    c.on = true; c.t = 0; c.life = sp.life;
    if (!c.group.parent) ghostG.add(c.group);
  }
  /** afterimage(unit, color, count, {interval, life}) → stop() — fading ghost copies of the unit's current pose */
  function afterimage(unit, color, count = 4, o = {}) {
    const rig = unit && (unit.rig || (unit.isObject3D ? { root: unit } : null));
    if (!rig || !rig.root || !rig.root.isObject3D) return noopStop;
    let sp = null;
    for (let i = 0; i < spawners.length; i++) if (!spawners[i].on || spawners[i].unit === unit) { sp = spawners[i]; break; }
    if (!sp) { if (spawners.length >= Math.max(2, Q.ghostCopies >> 1)) return noopStop; sp = { on: false, unit: null, srcs: [], left: 0, nextAt: 0, interval: 0.05, life: 0.35, color: new THREE.Color() }; spawners.push(sp); }
    rig.root.updateWorldMatrix(true, true);
    selectGhostSources(rig.root, sp.srcs);
    sp.skinMesh = null; sp.skinFn = typeof rig.skinSnapshot === 'function' ? rig.skinSnapshot : null;
    if (sp.skinFn) rig.root.traverse(o => { if (!sp.skinMesh && o.isSkinnedMesh && o.visible !== false) sp.skinMesh = o; });
    if (!sp.skinMesh) sp.skinFn = null;
    if (!sp.srcs.length && !sp.skinFn) { sp.on = false; return noopStop; }
    sp.on = true; sp.unit = unit; sp.left = Math.max(1, Math.min(Q.ghostCount, Math.round(Number(count) || 4)));
    sp.interval = Math.max(0.016, o.interval ?? 0.05); sp.life = Math.max(0.05, o.life ?? 0.35); sp.nextAt = time.t;
    setCol(sp.color, color, '#7fe8ff');
    snapshot(sp); sp.left--; sp.nextAt = time.t + sp.interval; if (sp.left <= 0) sp.on = false;
    return () => { if (sp.unit === unit) { sp.on = false; sp.left = 0; } };
  }
  function updateGhosts(dt) {
    for (let i = 0; i < spawners.length; i++) {
      const sp = spawners[i]; if (!sp.on) continue;
      const u = sp.unit;
      if (!u || u.alive === false) { sp.on = false; continue; }
      if (time.t >= sp.nextAt) {
        const root0 = u.rig ? u.rig.root : u; if (root0 && root0.updateWorldMatrix) root0.updateWorldMatrix(true, true);
        snapshot(sp); sp.left--; sp.nextAt = time.t + sp.interval; if (sp.left <= 0) sp.on = false;
      }
    }
    for (let i = 0; i < ghostCopies.length; i++) {
      const c = ghostCopies[i]; if (!c.on) continue;
      c.t += dt; const k = c.t / c.life;
      if (k >= 1) { c.on = false; ghostG.remove(c.group); continue; }
      c.mat.uniforms.uAlpha.value = 0.85 * Math.pow(1 - k, 1.5); c.mat.uniforms.uTime.value = time.t;
    }
  }

  // ============================================================ v2: weather (camera-following particle volume)
  const WX_CFG = {
    rain:   { shape: 1, c0: '#a8c8ff', c1: '#e0ecff', size: [0.05, 0.08], vy: [-22, -17], wind: 2.5, sway: 0,   alpha: 0.5,  blend: 'add',    count: 1,   flick: 0 },
    snow:   { shape: 0, c0: '#ffffff', c1: '#dcecff', size: [0.08, 0.17], vy: [-1.6, -0.9], wind: 0.4, sway: 0.9, alpha: 0.85, blend: 'add',  count: 0.8, flick: 0 },
    ash:    { shape: 2, c0: '#6a625c', c1: '#2a2624', size: [0.07, 0.15], vy: [-1.0, -0.4], wind: 0.8, sway: 1.1, alpha: 0.8,  blend: 'normal', count: 0.7, flick: 0 },
    embers: { shape: 0, c0: '#ffd36b', c1: '#ff4a0a', size: [0.06, 0.12], vy: [0.6, 1.7],  wind: 0.6, sway: 1.3, alpha: 1,    blend: 'add',    count: 0.45, flick: 1 },
    spores: { shape: 0, c0: '#d4ff8a', c1: '#7affd0', size: [0.07, 0.15], vy: [-0.25, 0.3], wind: 0.2, sway: 0.7, alpha: 0.75, blend: 'add',   count: 0.4, flick: 1 },
  };
  const WX_B = 16, WX_Y0 = -5, WX_Y1 = 15;
  const WX = { P: null, kind: null, cfg: null, n: 0, fade: 0, target: 0, splash: 0, seed: null, cx: 0, cz: 0, cy: 0 };
  function wxCenter() {
    camera.getWorldPosition(_sc); camera.getWorldDirection(_fwd); _fwd.y = 0;
    if (_fwd.lengthSq() < 1e-6) _fwd.set(0, 0, -1); _fwd.normalize();
    WX.cx = _sc.x + _fwd.x * 7; WX.cz = _sc.z + _fwd.z * 7; WX.cy = _sc.y;
  }
  function wxInit() {
    const cfg = WX.cfg, P = WX.P, n = WX.n;
    setCol(_cA, cfg.c0); setCol(_cB, cfg.c1);
    wxCenter();
    const ylo = Math.max(0, WX.cy + WX_Y0), yhi = WX.cy + WX_Y1;
    for (let i = 0; i < n; i++) {
      const i3 = i * 3, m = Math.random();
      P.pos[i3] = WX.cx + rr(WX_B); P.pos[i3 + 1] = ylo + Math.random() * (yhi - ylo); P.pos[i3 + 2] = WX.cz + rr(WX_B);
      P.vel[i3] = cfg.wind * (0.6 + Math.random() * 0.4); P.vel[i3 + 1] = cfg.vy[0] + Math.random() * (cfg.vy[1] - cfg.vy[0]); P.vel[i3 + 2] = cfg.wind * 0.35 * rr(1);
      P.col[i3] = _cA.r + (_cB.r - _cA.r) * m; P.col[i3 + 1] = _cA.g + (_cB.g - _cA.g) * m; P.col[i3 + 2] = _cA.b + (_cB.b - _cA.b) * m;
      P.size[i] = cfg.size[0] + Math.random() * (cfg.size[1] - cfg.size[0]); P.shape[i] = (WX.kind === 'spores' && Math.random() < 0.25) ? 3 : cfg.shape;
      P.rot[i] = Math.random() * 6.283; P.alpha[i] = 0; WX.seed[i] = Math.random() * 100;
    }
    for (let j = 0; j < P.attrs.length; j++) { const at = P.attrs[j]; at.clearUpdateRanges(); at.needsUpdate = true; }
    P.geo.setDrawRange(0, n);
    P.mat.blending = cfg.blend === 'normal' ? THREE.NormalBlending : THREE.AdditiveBlending; P.mat.needsUpdate = true;
  }
  /** weather('rain'|'snow'|'ash'|'embers'|'spores'|null) → current kind */
  function weather(kind) {
    if (kind && !WX_CFG[kind]) kind = null;
    if (!kind) { WX.target = 0; if (!WX.P) WX.kind = null; return null; }
    if (kind === WX.kind && WX.target === 1) return kind;
    if (!WX.P) {
      const N = Math.max(16, Q.weather);
      const P = { n: N, pos: new Float32Array(N * 3), col: new Float32Array(N * 3), vel: new Float32Array(N * 3), size: new Float32Array(N),
        alpha: new Float32Array(N), rot: new Float32Array(N), shape: new Float32Array(N) };
      const geo = new THREE.BufferGeometry();
      const mk = (name, arr, k, dyn) => { const a = new THREE.BufferAttribute(arr, k); if (dyn) a.setUsage(THREE.DynamicDrawUsage); geo.setAttribute(name, a); return a; };
      P.attrs = [mk('position', P.pos, 3, true), mk('aColor', P.col, 3), mk('aVel', P.vel, 3), mk('aSize', P.size, 1), mk('aAlpha', P.alpha, 1, true), mk('aRot', P.rot, 1, true), mk('aShape', P.shape, 1)];
      geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e4);
      P.geo = geo; ownGeos.push(geo);
      P.mat = new THREE.ShaderMaterial({ uniforms: { uScale: { value: 600 }, uAspect: { value: 1.6 } }, vertexShader: PVS, fragmentShader: PFS, defines: { ...PDEF },
        transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false });
      allMats.push(P.mat);
      P.points = new THREE.Points(geo, P.mat); P.points.frustumCulled = false; P.points.renderOrder = 24; P.points.name = 'fx-weather-points';
      WX.P = P; WX.seed = new Float32Array(N); weatherG.add(P.points);
    }
    WX.kind = kind; WX.cfg = WX_CFG[kind]; WX.n = Math.max(8, Math.min(WX.P.n, Math.round(Q.weather * WX.cfg.count)));
    WX.fade = 0; WX.target = 1; WX.P.points.visible = true;
    wxInit();
    return kind;
  }
  function updateWeather(dt) {
    if (!WX.P || !WX.kind) return;
    WX.fade += (WX.target - WX.fade) * Math.min(1, dt * (WX.target ? 1.2 : 2.5));
    if (WX.target === 0 && WX.fade < 0.01) { WX.kind = null; WX.cfg = null; WX.P.points.visible = false; return; }
    const P = WX.P, cfg = WX.cfg, n = WX.n, t = time.t, seed = WX.seed;
    P.mat.uniforms.uScale.value = PA.mat.uniforms.uScale.value; P.mat.uniforms.uAspect.value = PA.mat.uniforms.uAspect.value;
    wxCenter();
    const cx = WX.cx, cz = WX.cz, ylo = Math.max(0, WX.cy + WX_Y0), yhi = WX.cy + WX_Y1, span = Math.max(1, yhi - ylo), B2 = WX_B * 2;
    const rising = cfg.vy[0] > 0, rain = WX.kind === 'rain';
    const pos = P.pos, vel = P.vel, al = P.alpha;
    for (let i = 0; i < n; i++) {
      const i3 = i * 3, sd = seed[i];
      let x = pos[i3] + vel[i3] * dt, y = pos[i3 + 1] + vel[i3 + 1] * dt, z = pos[i3 + 2] + vel[i3 + 2] * dt;
      if (cfg.sway) { x += Math.sin(t * 1.3 + sd) * cfg.sway * dt; z += Math.cos(t * 1.1 + sd * 1.7) * cfg.sway * dt; }
      let dx = x - cx, dz = z - cz;
      if (dx > WX_B || dx < -WX_B) { dx = ((dx + WX_B) % B2 + B2) % B2 - WX_B; x = cx + dx; }
      if (dz > WX_B || dz < -WX_B) { dz = ((dz + WX_B) % B2 + B2) % B2 - WX_B; z = cz + dz; }
      if (!rising && y < ylo) y += span * (1 + Math.floor((ylo - y) / span));
      else if (rising && y > yhi) y -= span * (1 + Math.floor((y - yhi) / span));
      else if (y > yhi + span || y < ylo - span) y = ylo + Math.random() * span;
      pos[i3] = x; pos[i3 + 1] = y; pos[i3 + 2] = z;
      const edge = Math.min(1, (WX_B - Math.max(Math.abs(dx), Math.abs(dz))) / 3) * Math.min(1, (y - ylo + 0.5) / 2, (yhi - y) / 3);
      let a = cfg.alpha * WX.fade * Math.max(0, edge);
      if (cfg.flick) a *= 0.55 + 0.45 * Math.sin(t * 6 + sd * 3);
      al[i] = a;
      if (cfg.shape === 2) P.rot[i] += dt * (1.5 + (sd % 3));
    }
    P.attrs[0].needsUpdate = true; P.attrs[4].needsUpdate = true; P.attrs[5].needsUpdate = true;
    for (let j = 0; j < P.attrs.length; j++) P.attrs[j].clearUpdateRanges();
    if (rain && WX.cy < 40 && WX.fade > 0.2) { // splashes on the ground near the camera
      WX.splash += dt * 70 * Q.mult * WX.fade;
      while (WX.splash >= 1) {
        WX.splash -= 1; const x = cx + rr(WX_B * 0.7), z = cz + rr(WX_B * 0.7);
        emit(PA, x, 0.04, z, 0, 0.3, 0, 0.22, 0.08, 0.3, K.rain0, K.rain1, 5, 0, 0, 0.5, 0, 0);
        if (Math.random() < 0.4) emit(PA, x, 0.05, z, rr(0.8), 1.6 + Math.random(), rr(0.8), 0.25, 0.05, 0.03, K.rain0, K.rain1, 0, 0, 12, 0.7, 0, 0);
      }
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
    if (camera.getWorldQuaternion) camera.getWorldQuaternion(_camQ);
    arcBudget = Q.arcs;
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
    // adaptive additive gain: the more glowing layers are alive at once, the less each adds (fast attack, slow release)
    let load = liveAdd / 260;
    for (let i = 0; i < w; i++) load += LOAD_W[active[i].type] || 0;
    const gT = Math.max(0.42, Math.min(1, 1 / (1 + 0.085 * Math.max(0, load - 3.5))));
    GAIN.value += (gT - GAIN.value) * Math.min(1, dt * (gT < GAIN.value ? 18 : 2.5));
    updateStatuses(dt); updateDecals(dt); updateGhosts(dt); updateWeather(dt);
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
    for (let i = 0; i < statusRecs.length; i++) if (statusRecs[i].on) endStatus(statusRecs[i]);
    for (let i = 0; i < decals.length; i++) if (decals[i].on) { decals[i].on = false; decalG.remove(decals[i].mesh); }
    for (let i = 0; i < spawners.length; i++) spawners[i].on = false;
    for (let i = 0; i < ghostCopies.length; i++) if (ghostCopies[i].on) { ghostCopies[i].on = false; ghostG.remove(ghostCopies[i].group); }
    // weather is an environment setting: it survives clear() (use weather(null) / dispose())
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

  function setQuality(q) {
    const N = QUALITY[q]; if (!N) return;
    // pools stay allocated; only budgets change (weather count is clamped to the buffer allocated earlier)
    for (const k of ['mult', 'maxFx', 'decals', 'status', 'ghostCopies', 'ghostMeshes', 'ghostCount', 'weather', 'arcs']) Q[k] = N[k];
    LDR.value = q === 'low' ? 1 : 0;
    if (WX.kind) { const k = WX.kind; WX.kind = null; weather(k); }
  }

  const api = {
    root, burst, slash, ring, pillar, beam, lightning, explosion, trail, aura, number, text, telegraph, flash, byKey,
    update, clear, dispose, setQuality,
    // v2
    status, reaction, weather, flare, impact: impactFx, afterimage, portal, decal, wave, shockwave,
    scorch: (pos, o = {}) => decal(pos, { ...o, kind: 'scorch' }), energyWave: wave,
    get quality() { return qName; },
    get weatherKind() { return WX.kind; },
    _debug: { materials: allMats, statusRecs, decals, ghostCopies, Q },
    colorOf: (key) => (THEME[key] || THEME.physical)[0],
    get stats() {
      let st = 0, dc = 0, gh = 0;
      for (let i = 0; i < statusRecs.length; i++) if (statusRecs[i].on) st++;
      for (let i = 0; i < decals.length; i++) if (decals[i].on) dc++;
      for (let i = 0; i < ghostCopies.length; i++) if (ghostCopies[i].on) gh++;
      return { active: active.length, particles: PA.live || PN.live, statuses: st, decals: dc, ghosts: gh, weather: WX.kind, weatherCount: WX.kind ? WX.n : 0,
        gain: Math.round(GAIN.value * 100) / 100, liveAdd };
    },
  };
  // dev harness hook (?dev screenshots): the most recently created FX instance
  if (globalThis.__nlDev) globalThis.__nlDev.fx = api;
  return api;
}
// dev harness (?dev screenshots only): lets a screenshot expr build an FX instance on any scene
if (typeof location !== 'undefined' && /[?&]dev\b/.test(location.search || '')) globalThis.__NL_createFX = createFX;
