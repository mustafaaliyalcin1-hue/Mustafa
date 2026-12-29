// Single shared WebGL renderer + post-processing chain. One canvas behind the DOM UI.
//
// v1 API (kept): R, initRender(canvas), show(scene, camera, {bloom}), onFrame(fn(dt,t)) → unsub, setQuality(q), resize().
// v2 (CONTRACT_V2 §7):
//   setPreset('low'|'medium'|'high'|'ultra'|'auto')  (also R.setPreset; setQuality maps to it)
//   auto preset: mobile → medium (≤2 GB RAM mobile → low), desktop → high; a saved settings.quality overrides (applied on 'loaded').
//   Sets globalThis.__NL_QUALITY ('low'|'medium'|'high'|'ultra', read by humanoid/materials/parts) and globalThis.__NL_SHADOWS.
//   R.quality stays the v1 enum ('low'|'medium'|'high'; ultra → 'high') because arenas/fx/battle compare against it. R.preset holds the real preset.
//   Generated PMREM environment (procedural studio/sky scene) → scene.environment in show() unless scene.userData.noEnv
//     (scene.userData.envIntensity overrides the default environmentIntensity 0.55; a scene that already has an environment keeps it).
//   Post chain: RenderPass → [high/ultra: half-res depth AO + depth-aware blur composite (+haze)] → UnrealBloom → OutputPass → color grade + vignette + chromatic aberration → FXAA (medium/high) | SMAA (ultra).
//     (AA runs after OutputPass, on display-referred colors, like the three.js examples; GTAOPass/SSAOPass are not shipped in three r188,
//      so ultra uses the small normal-aware depth AO pass below.)
//     scene.userData.grade = { exposure, saturation, contrast, tint, vignette, ca } is read every frame (exposure → toneMappingExposure).
//   Dynamic resolution: pixel ratio drops stepwise when avg FPS < 45 for 2 s, rises when > 58 for 3 s, bounded per preset.
//   R.stats {fps, dpr, drawCalls, tris, preset}, R.screenshot(type?, quality?) → dataURL|null, WebGL context lost/restored handling,
//   shadow map size by preset. Any composer failure (construction, render error, post shader compile error) falls back to plain render.
// Test mode ?nogl: no WebGL; game logic + DOM UI run, nothing is drawn.
import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js';
import { FXAAPass } from 'three/examples/jsm/postprocessing/FXAAPass.js';
import { SMAAPass } from 'three/examples/jsm/postprocessing/SMAAPass.js';
import { Pass, FullScreenQuad } from 'three/examples/jsm/postprocessing/Pass.js';
import { on, emit } from './events.js';

export const R = {
  renderer: null, scene: null, camera: null, composer: null, bloom: null,
  quality: 'high', preset: 'high', frameFns: new Set(), paused: false, dpr: 1, nogl: false, lost: false,
  stats: { fps: 0, dpr: 1, drawCalls: 0, tris: 0, preset: 'high' },
  dynRes: true, // set false (or R.setDynamicResolution(false)) to pin the pixel ratio
  setPreset: (p) => setPreset(p), setQuality: (q) => setQuality(q), screenshot: (t, q) => screenshot(t, q),
  setDynamicResolution: (b) => { R.dynRes = !!b; if (!b && _dyn) applyDpr(_dyn.max); },
};

// ------------------------------------------------------------------ presets
export const PRESET_IDS = ['low', 'medium', 'high', 'ultra'];
export const PRESETS = {
  //       post   env    shadows  shadowSize  shadowRadius (PCF Vogel-disk softness, texels)  aa  ao (+ samples)  ca (chromatic)  vignette  dpr bounds [min, max]
  low:    { post: false, env: false, shadows: false, shadowSize: 512,  shadowRadius: 1,   aa: null,   ao: false, aoSamples: 0,  ca: 0,      vignette: 0,    dpr: [0.6, 1],    q: 'low' },
  medium: { post: true,  env: true,  shadows: false, shadowSize: 1024, shadowRadius: 1,   aa: 'fxaa', ao: false, aoSamples: 0,  ca: 0,      vignette: 0.24, dpr: [0.6, 1.5],  q: 'medium' },
  high:   { post: true,  env: true,  shadows: true,  shadowSize: 2048, shadowRadius: 2.6, aa: 'fxaa', ao: true,  aoSamples: 10, ca: 0.0012, vignette: 0.28, dpr: [0.75, 2],   q: 'high' },
  ultra:  { post: true,  env: true,  shadows: true,  shadowSize: 4096, shadowRadius: 3.4, aa: 'smaa', ao: true,  aoSamples: 16, ca: 0.0018, vignette: 0.3,  dpr: [0.85, 2],   q: 'high' },
};
export const presetConfig = (p) => PRESETS[p] || PRESETS.high;

/** Device info used for the auto preset (safe in Node). */
export function deviceInfo() {
  const nav = typeof navigator !== 'undefined' ? navigator : {};
  const ua = String(nav.userAgent || '');
  const mobile = !!(nav.userAgentData && nav.userAgentData.mobile) || /Android|iPhone|iPad|iPod|Mobile/i.test(ua) ||
    (/Macintosh/.test(ua) && (nav.maxTouchPoints || 0) > 1); // iPadOS reports a Mac UA
  const pr = typeof window !== 'undefined' ? (window.devicePixelRatio || 1) : 1;
  return { mobile, deviceMemory: nav.deviceMemory || 0, pixelRatio: pr };
}
/** Auto preset: mobile → medium (≤ 2 GB mobile → low), desktop → high. */
export function autoPreset(info = deviceInfo()) {
  if (info.mobile) return info.deviceMemory && info.deviceMemory <= 2 ? 'low' : 'medium';
  return 'high';
}
/** Saved setting wins when it is a real preset; 'auto'/missing/unknown → autoPreset. */
export function resolvePreset(saved, info = deviceInfo()) { return PRESETS[saved] ? saved : autoPreset(info); }
/** Pixel-ratio bounds for a preset on a device. */
export function dprBounds(preset, devicePR = 1) {
  const [lo, hi] = presetConfig(preset).dpr;
  const max = Math.max(0.5, Math.min(hi, devicePR || 1));
  return { min: Math.min(lo, max), max };
}

// ------------------------------------------------------------------ dynamic resolution (pure state machine, node-testable)
/**
 * createDynRes({min, max, start, low=45, high=58, downAfter=2, upAfter=3, stepDown=0.15, stepUp=0.1})
 * sample(dt) → new pixel ratio when it should change, else null. fps is an exponential moving average (τ≈0.5 s);
 * frames longer than 0.25 s (tab switch, hitch) are ignored. After a drop from X, rising back to ≥ X needs 10 s of good FPS
 * (avoids drop/raise ping-pong at the edge), and every change is followed by a 1 s settle time.
 */
export function createDynRes(o = {}) {
  const st = {
    min: o.min ?? 0.6, max: o.max ?? 1, dpr: 0, fps: 60, avgDt: 1 / 60,
    lowFps: o.low ?? 45, highFps: o.high ?? 58, downAfter: o.downAfter ?? 2, upAfter: o.upAfter ?? 3,
    stepDown: o.stepDown ?? 0.15, stepUp: o.stepUp ?? 0.1, lowT: 0, highT: 0, settle: 0, droppedFrom: Infinity, time: 0, droppedAt: -1e9,
    sample(dt) {
      if (!(dt > 0) || dt > 0.25) return null;
      st.time += dt;
      const a = 1 - Math.exp(-dt / 0.5);
      st.avgDt += (dt - st.avgDt) * a; st.fps = 1 / st.avgDt;
      if (st.settle > 0) { st.settle -= dt; return null; }
      if (st.fps < st.lowFps) { st.lowT += dt; st.highT = 0; } else if (st.fps > st.highFps) { st.highT += dt; st.lowT = 0; } else { st.lowT = 0; st.highT = 0; }
      if (st.lowT >= st.downAfter && st.dpr > st.min + 1e-6) {
        const from = st.dpr; st.dpr = round2(Math.max(st.min, st.dpr - st.stepDown));
        st.droppedFrom = from; st.droppedAt = st.time; st.lowT = 0; st.settle = 1; return st.dpr;
      }
      if (st.dpr < st.max - 1e-6) {
        const next = round2(Math.min(st.max, st.dpr + st.stepUp));
        // the failed level expires after 30 s
        const need = next >= st.droppedFrom - 1e-6 && st.time - st.droppedAt < 30 ? 10 : st.upAfter;
        if (st.highT >= need) { st.dpr = next; st.highT = 0; st.settle = 1; return st.dpr; }
      }
      return null;
    },
    reset(min, max, start) { st.min = min; st.max = max; st.dpr = round2(Math.min(max, Math.max(min, start ?? max))); st.lowT = st.highT = 0; st.settle = 1; st.droppedFrom = Infinity; },
  };
  st.reset(st.min, st.max, o.start);
  st.settle = 0;
  return st;
}
const round2 = (v) => Math.round(v * 100) / 100;
const round3 = (v) => Math.round(v * 1000) / 1000;

// ------------------------------------------------------------------ shaders (exported for tests / glslangValidator)
// Each post shader carries a "NL_POST" marker so a compile failure can be traced to us and the chain can fall back.
export const GRADE_SHADER = {
  name: 'NLGradeShader',
  uniforms: {
    tDiffuse: { value: null }, saturation: { value: 1.1 }, contrast: { value: 1.08 }, tint: { value: new THREE.Color(1, 1, 1) },
    vignette: { value: 0.28 }, ca: { value: 0.0 },
  },
  vertexShader: /* glsl */`
    varying vec2 vUv;
    void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
  fragmentShader: /* glsl */`
    // NL_POST grade
    uniform sampler2D tDiffuse;
    uniform float saturation;
    uniform float contrast;
    uniform vec3 tint;
    uniform float vignette;
    uniform float ca;
    varying vec2 vUv;
    float nlHash(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
    void main() {
      vec2 dc = vUv - 0.5;
      float r2 = dot(dc, dc);
      vec4 base = texture2D(tDiffuse, vUv);
      vec3 c = base.rgb;
      if (ca > 0.0) {
        // radial chromatic aberration, grows toward the corners (zero in the middle)
        vec2 o = dc * (ca * 2.8284 * sqrt(r2));
        c.r = texture2D(tDiffuse, vUv + o).r;
        c.b = texture2D(tDiffuse, vUv - o).b;
      }
      c = clamp(c, 0.0, 1.0);
      // filmic S-curve contrast: black and white stay put (no crushed shadows / clipped highlights),
      // mid-tones get the punch. contrast 1 = identity, 1.1 = gentle, < 1 flattens.
      vec3 sc = c * c * (3.0 - 2.0 * c);
      c = mix(c, sc, (contrast - 1.0) * 2.2);
      // saturation as vibrance: boosts muted colours more than already-saturated ones (skin and emissives do not go neon)
      float l = dot(c, vec3(0.2126, 0.7152, 0.0722));
      float mx = max(c.r, max(c.g, c.b)), mn = min(c.r, min(c.g, c.b));
      float sat = (mx - mn) / max(mx, 1e-4);
      float sAmt = saturation >= 1.0 ? 1.0 + (saturation - 1.0) * (1.4 - sat) : saturation;
      c = mix(vec3(l), c, sAmt);
      c *= tint;
      float d = sqrt(r2) * 1.41421;
      c *= 1.0 - vignette * smoothstep(0.38, 1.05, d);
      c += (nlHash(gl_FragCoord.xy) - 0.5) / 255.0; // dither against banding
      gl_FragColor = vec4(max(c, vec3(0.0)), base.a);
    }`,
};

// Bloom bright-pass that replaces UnrealBloomPass's luminosity high pass (same uniform names, so the pass drives it).
// Two fixes over the stock one: (1) a soft knee that SUBTRACTS the threshold (energy-conserving), so a surface just over
// the threshold glows a little instead of passing its full colour — white armour under a strong key light no longer
// turns into a halo; (2) the key is luminance for grey/white pixels but the peak channel for saturated ones, so a red or
// blue emissive (low luminance, bright channel) still blooms while lit white cloth of the same brightness does not.
export const BLOOM_HP_SHADER = {
  name: 'NLBloomHighPass',
  uniforms: {
    tDiffuse: { value: null }, luminosityThreshold: { value: 1.4 }, smoothWidth: { value: 0.5 },
    defaultColor: { value: new THREE.Color(0, 0, 0) }, defaultOpacity: { value: 0 },
  },
  vertexShader: /* glsl */`
    varying vec2 vUv;
    void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
  fragmentShader: /* glsl */`
    // NL_POST bloom
    uniform sampler2D tDiffuse;
    uniform float luminosityThreshold;
    uniform float smoothWidth;
    varying vec2 vUv;
    void main() {
      vec3 c = clamp(texture2D(tDiffuse, vUv).rgb, 0.0, 65504.0);
      float mx = max(c.r, max(c.g, c.b));
      float mn = min(c.r, min(c.g, c.b));
      float sat = (mx - mn) / max(mx, 1e-4);
      float lum = dot(c, vec3(0.2126, 0.7152, 0.0722));
      float key = mix(lum, mx, sat);
      float knee = max(smoothWidth, 1e-3);
      float soft = clamp(key - luminosityThreshold + knee, 0.0, 2.0 * knee);
      soft = soft * soft / (4.0 * knee);
      float w = max(soft, key - luminosityThreshold) / max(key, 1e-4);
      gl_FragColor = vec4(c * clamp(w, 0.0, 1.0), 1.0);
    }`,
};

// Normal-aware screen-space AO, computed at HALF resolution (high: 10 samples, ultra: 16) into its own small target.
// Positions are rebuilt from the FULL-res depth buffer at exact texel centres (a half-res pixel centre sits on a full-res
// texel corner; nearest-filtered depth there flips between rows → regular horizontal bands on grazing floors), normals from
// the flatter of the left/right and up/down depth neighbours (exact on planes, no halos at silhouettes), a view-distance
// bias that covers depth quantisation, golden-angle spiral with a 4x4 rotation + radius jitter pattern (the composite's
// 4x4 blur averages it out), range falloff. Output: r = AO (1 = open), cleared to 1 on the sky.
export const AO_SHADER = {
  name: 'NLAOShader',
  uniforms: {
    tDepth: { value: null }, resolution: { value: new THREE.Vector2(1, 1) }, depthRes: { value: new THREE.Vector2(1, 1) },
    invProj: { value: new THREE.Matrix4() }, projScale: { value: 250 }, radius: { value: 0.8 }, intensity: { value: 4.2 },
  },
  vertexShader: /* glsl */`
    varying vec2 vUv;
    void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
  fragmentShader: /* glsl */`
    // NL_POST ao
    #ifndef NL_AO_SAMPLES
    #define NL_AO_SAMPLES 12
    #endif
    uniform sampler2D tDepth;
    uniform vec2 resolution;
    uniform vec2 depthRes;
    uniform mat4 invProj;
    uniform float projScale;
    uniform float radius;
    uniform float intensity;
    varying vec2 vUv;
    vec3 viewPos(vec2 uv, float d) {
      vec4 p = invProj * vec4(uv * 2.0 - 1.0, d * 2.0 - 1.0, 1.0);
      return p.xyz / p.w;
    }
    vec2 snapUV(vec2 uv) { return (floor(uv * depthRes - 0.25) + 0.5) / depthRes; } // -0.25: a texel corner always picks the same side
    vec3 posAt(vec2 uv) { return viewPos(uv, texture2D(tDepth, uv).x); }
    void main() {
      vec2 uv0 = snapUV(vUv);
      float d = texture2D(tDepth, uv0).x;
      if (d >= 0.99999) { gl_FragColor = vec4(1.0); return; }
      vec3 p = viewPos(uv0, d);
      vec2 tx = vec2(1.0 / depthRes.x, 0.0), ty = vec2(0.0, 1.0 / depthRes.y);
      vec3 dl = p - posAt(uv0 - tx), dr = posAt(uv0 + tx) - p;
      vec3 dd = p - posAt(uv0 - ty), du = posAt(uv0 + ty) - p;
      vec3 ex = abs(dl.z) < abs(dr.z) ? dl : dr;
      vec3 ey = abs(dd.z) < abs(du.z) ? dd : du;
      vec3 n = normalize(cross(ex, ey));
      if (dot(n, p) > 0.0) n = -n; // face the camera
      float z = max(0.05, -p.z);
      // quantisation-proof bias (m): ~1.5 mm per metre of distance + a floor; occluders this close to the plane do not count
      float bias = 0.004 + 0.0016 * z;
      float rPx = clamp(radius * projScale / z, 3.0, 48.0);
      vec2 fc = floor(mod(gl_FragCoord.xy, 4.0));
      float idx = fc.x * 4.0 + fc.y;
      float rot = idx * 0.3926991 + fc.y * 0.11;
      float jit = fract(idx * 0.6180340 + 0.25);
      float occ = 0.0;
      const float NS = float(NL_AO_SAMPLES);
      for (int i = 0; i < NL_AO_SAMPLES; i++) {
        float fi = float(i);
        float a = rot + fi * 2.3999632;
        float rr = max(1.25, rPx * sqrt((fi + jit) / NS));
        vec2 suv = snapUV(vUv + vec2(cos(a), sin(a)) * rr / resolution);
        float sd = texture2D(tDepth, suv).x;
        vec3 v = viewPos(suv, sd) - p;
        float len = length(v);
        float fall = 1.0 - smoothstep(radius * 0.8, radius * 2.4, len);
        occ += max(0.0, (dot(v, n) - bias) / max(len, 1e-3) - 0.05) * fall;
      }
      float ao = clamp(1.0 - intensity * occ / NS, 0.0, 1.0);
      ao = ao * ao * (3.0 - 2.0 * ao) * 0.35 + ao * 0.65; // a touch of contrast: creases read, flats stay clean
      ao = mix(1.0, ao, 1.0 - smoothstep(40.0, 120.0, z)); // fade far away (no dark halos on the skyline)
      gl_FragColor = vec4(ao, ao, ao, 1.0);
    }`,
};

// Full-resolution composite: depth-aware 4x4 blur of the half-res AO (removes the rotation noise without bleeding across
// silhouettes), AO applied to the HDR colour, plus the optional depth haze of scene.userData.grade.haze (the only pass with depth).
// The blur weight compares each tap with the depth the centre's PLANE predicts there (screen-space depth gradient), so on a
// grazing floor, whose depth changes fast from row to row, every row still gets blurred (a plain depth compare rejected the
// rows above/below there and left the 4x4 pattern as stripes); at silhouettes (gradient jump) it falls back to a flat compare.
export const AO_COMPOSITE_SHADER = {
  name: 'NLAOComposite',
  uniforms: {
    tDiffuse: { value: null }, tDepth: { value: null }, tAO: { value: null }, aoTexel: { value: new THREE.Vector2(1, 1) },
    invProj: { value: new THREE.Matrix4() }, aoStrength: { value: 1 }, aoDebug: { value: 0 },
    hazeColor: { value: new THREE.Color(0.6, 0.66, 0.75) }, hazeDensity: { value: 0 }, hazeStart: { value: 12 },
  },
  vertexShader: AO_SHADER.vertexShader,
  fragmentShader: /* glsl */`
    // NL_POST aocomp
    uniform sampler2D tDiffuse;
    uniform sampler2D tDepth;
    uniform sampler2D tAO;
    uniform vec2 aoTexel;
    uniform mat4 invProj;
    uniform float aoStrength;
    uniform float aoDebug;
    uniform vec3 hazeColor;
    uniform float hazeDensity;
    uniform float hazeStart;
    varying vec2 vUv;
    float viewZ(float d) { vec4 p = invProj * vec4(0.0, 0.0, d * 2.0 - 1.0, 1.0); return -p.z / p.w; }
    void main() {
      vec4 col = texture2D(tDiffuse, vUv);
      float d0 = texture2D(tDepth, vUv).x;
      float z0 = viewZ(d0);
      // per-pixel depth slope (full-res px); a jump bigger than ~8% of the distance is an edge, not a slope
      vec2 g = vec2(dFdx(z0), dFdy(z0));
      float edge = 0.08 * z0 + 0.05;
      if (abs(g.x) > edge) g.x = 0.0;
      if (abs(g.y) > edge) g.y = 0.0;
      if (d0 >= 0.99999) { gl_FragColor = col; return; }
      float tol = 0.025 * z0 + 0.03;
      float sum = 0.0, wsum = 0.0;
      for (int j = 0; j < 4; j++) {
        for (int i = 0; i < 4; i++) {
          vec2 o = vec2(float(i), float(j)) - 1.5;
          vec2 uv = vUv + o * aoTexel;
          float zp = z0 + dot(o * 2.0, g); // a half-res tap = 2 full-res px
          float w = max(0.0, 1.0 - abs(viewZ(texture2D(tDepth, uv).x) - zp) / tol);
          sum += texture2D(tAO, uv).r * w; wsum += w;
        }
      }
      float ao = wsum > 1e-3 ? sum / wsum : texture2D(tAO, vUv).r;
      ao = mix(1.0, ao, aoStrength);
      if (aoDebug > 0.5) { gl_FragColor = vec4(vec3(ao), 1.0); return; } // globalThis.__NL_AO_DEBUG = true → AO only
      vec3 c = col.rgb * ao;
      if (hazeDensity > 0.0) {
        float h = 1.0 - exp(-max(0.0, z0 - hazeStart) * hazeDensity);
        c = mix(c, hazeColor, clamp(h, 0.0, 0.85));
      }
      gl_FragColor = vec4(c, col.a);
    }`,
};

class NLAOPass extends Pass {
  constructor(camera, samples = 12) {
    super();
    this.camera = camera;
    this.aoMaterial = new THREE.ShaderMaterial({
      name: AO_SHADER.name, uniforms: THREE.UniformsUtils.clone(AO_SHADER.uniforms), defines: { NL_AO_SAMPLES: Math.max(4, samples | 0) },
      vertexShader: AO_SHADER.vertexShader, fragmentShader: AO_SHADER.fragmentShader, depthTest: false, depthWrite: false,
    });
    // `material` is the composite (haze uniforms live there; updateHaze reads _ao.material)
    this.material = new THREE.ShaderMaterial({
      name: AO_COMPOSITE_SHADER.name, uniforms: THREE.UniformsUtils.clone(AO_COMPOSITE_SHADER.uniforms),
      vertexShader: AO_COMPOSITE_SHADER.vertexShader, fragmentShader: AO_COMPOSITE_SHADER.fragmentShader, depthTest: false, depthWrite: false,
    });
    this.aoRT = new THREE.WebGLRenderTarget(1, 1, { depthBuffer: false, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter });
    this.aoRT.texture.name = 'NL.ao';
    this.aoQuad = new FullScreenQuad(this.aoMaterial);
    this.fsQuad = new FullScreenQuad(this.material);
    this._h = 1;
  }
  setSize(w, h) {
    const hw = Math.max(1, Math.round(w / 2)), hh = Math.max(1, Math.round(h / 2));
    this.aoRT.setSize(hw, hh);
    this.aoMaterial.uniforms.resolution.value.set(hw, hh);
    this.aoMaterial.uniforms.depthRes.value.set(Math.max(1, w), Math.max(1, h));
    this.material.uniforms.aoTexel.value.set(1 / hw, 1 / hh);
    this._h = hh;
  }
  render(renderer, writeBuffer, readBuffer) {
    const ua = this.aoMaterial.uniforms, uc = this.material.uniforms;
    const depth = readBuffer.depthTexture;
    ua.tDepth.value = depth; ua.invProj.value.copy(this.camera.projectionMatrixInverse);
    ua.projScale.value = this.camera.projectionMatrix.elements[5] * this._h * 0.5;
    renderer.setRenderTarget(this.aoRT);
    this.aoQuad.render(renderer);
    uc.tDiffuse.value = readBuffer.texture; uc.tDepth.value = depth; uc.tAO.value = this.aoRT.texture;
    uc.invProj.value.copy(ua.invProj.value);
    uc.aoDebug.value = globalThis.__NL_AO_DEBUG ? 1 : 0;
    renderer.setRenderTarget(this.renderToScreen ? null : writeBuffer);
    if (this.clear) renderer.clear();
    this.fsQuad.render(renderer);
  }
  dispose() { this.material.dispose(); this.aoMaterial.dispose(); this.aoRT.dispose(); this.fsQuad.dispose(); this.aoQuad.dispose(); }
}

// ------------------------------------------------------------------ state
let _dyn = null;            // dynamic resolution state machine
let _comp = null;           // composer we own (disposed when replaced, even if someone nulled R.composer)
let _grade = null;          // grade ShaderPass of the current composer
let _ao = null;             // AO (+haze) pass of the current composer
let _hazeRef = undefined;
const _shadowFocus = new THREE.Vector3(), _sfTmp = new THREE.Vector3(), _sfDir = new THREE.Vector3(), _ORIGIN = new THREE.Vector3();
let _opts = {};             // last show() options (for rebuilds)
let _env = null;            // PMREM render target
let _postBroken = false;    // composer failed at runtime → plain render until preset changes
let _customBroken = false;  // one of our post shaders failed to compile → build chain without them
let _gradeRef = null, _tintRef = undefined;
const _tint = new THREE.Color(1, 1, 1);
let _subscribed = false;
let _urlPreset = null;      // ?quality=low|medium|high|ultra (dev/QA) wins over the saved setting

// ------------------------------------------------------------------ colour pipeline
// Linear HDR lighting → (bloom on HDR) → tone map + sRGB in OutputPass → display-referred grade → AA.
// AgX keeps bright whites from clipping into flat blobs and rolls saturated emissives off toward white the way film does;
// ACES (the v1 look) is more contrasty but hue-shifts and clips white armour. Scenes can pick one with
// scene.userData.grade.toneMapping = 'agx' | 'aces' | 'neutral'. Exposure is per curve so they all sit at a similar mid-grey.
export const TONE_MAPS = {
  agx: { id: THREE.AgXToneMapping, exposure: 1.4 },
  aces: { id: THREE.ACESFilmicToneMapping, exposure: 1.0 },
  neutral: { id: THREE.NeutralToneMapping, exposure: 1.05 },
};
export const DEFAULT_TONE = 'agx';
const BASE_EXPOSURE = TONE_MAPS[DEFAULT_TONE].exposure; // kept for callers reading it in the module; real value is per curve
// default grade on medium+ (scene.userData.grade overrides each)
export const GRADE_DEFAULTS = { saturation: 1.1, contrast: 1.12 };

/**
 * Bloom parameters a scene asked for → the ones we run. Callers were tuned for the v1 hard-threshold LDR-ish bright pass
 * (thresholds 0.7–0.85 made every lit white surface glow). In this pipeline the bright pass sees linear HDR before exposure:
 * lit white cloth/armour sits around 0.6–1.6, sharp env/specular highlights ~2, real emissives (glowMat 1.6–2.4 × a bright
 * hue, toneMapped:false) 1.8–3+. So v1 thresholds ≥ 0.5 map to ~1.9–2.1 (0.82 → 1.9) with a narrow knee and ~half the
 * strength: emissives keep a tasteful halo, white bodies stay crisp. A deliberately low threshold (< 0.5, e.g. a portal)
 * is kept as an explicit artistic choice. b.hdr === true passes the values through untouched.
 * b.scale (or a numeric scene.userData.grade.bloom, see buildComposer) multiplies the final strength (clamped 0..2).
 */
export function bloomParams(b = {}) {
  const src = (b && typeof b === 'object') ? b : {};
  const strength0 = Number.isFinite(src.strength) ? src.strength : 0.7;
  const radius0 = Number.isFinite(src.radius) ? src.radius : 0.5;
  const thr0 = Number.isFinite(src.threshold) ? src.threshold : 0.82;
  const k = Number.isFinite(src.scale) ? Math.max(0, Math.min(2, src.scale)) : 1;
  if (src.hdr) return { strength: round2(strength0 * k), radius: radius0, threshold: thr0, knee: Number.isFinite(src.knee) ? src.knee : thr0 * 0.4 };
  const hi = thr0 >= 0.5;
  const threshold = hi ? round2(1.0 + (Math.min(thr0, 1) - 0.5) * 2.8 + Math.max(0, thr0 - 1)) : thr0;
  const strength = round2(strength0 * (hi ? 0.55 : 0.8) * k);
  const radius = round2(Math.min(0.8, radius0 * 0.85 + 0.06));
  return { strength, radius, threshold, knee: round2(Math.max(0.08, threshold * (hi ? 0.22 : 0.35))) };
}
/**
 * The bloom a scene runs: the caller's show() opts.bloom ({strength, radius, threshold} or true) with the scene's own
 * scene.userData.grade.bloom on top, then bloomParams().
 *  - grade.bloom = number (e.g. 1.2): scales the caller's strength (as before).
 *  - grade.bloom = object: any of
 *      strength, radius, threshold  v1-domain values (like show()'s), each replaces the caller's;
 *      scale                        strength multiplier (0..2);
 *      maxRadius                    caps the caller's/own radius (v1 domain): a tight glow without retuning the rest,
 *                                   e.g. { scale: 0.95, radius: 0.18 } or { maxRadius: 0.2, threshold: 0.9 } so a bright
 *                                   ring does not spill its halo into a dark centre (arena karadelik).
 *  Anything else (true/null/undefined) keeps the caller's values.
 */
export function resolveBloom(callerBloom, gradeBloom) {
  const raw = { ...(callerBloom && typeof callerBloom === 'object' ? callerBloom : {}) };
  const gb = gradeBloom;
  if (typeof gb === 'number') { if (Number.isFinite(gb)) raw.scale = gb; }
  else if (gb && typeof gb === 'object') {
    for (const k of ['strength', 'radius', 'threshold', 'scale', 'knee']) if (Number.isFinite(gb[k])) raw[k] = gb[k];
    if (gb.hdr === true) raw.hdr = true;
    if (Number.isFinite(gb.maxRadius)) raw.radius = Math.min(Number.isFinite(raw.radius) ? raw.radius : 0.5, Math.max(0, gb.maxRadius));
  }
  return bloomParams(raw);
}
function toneOf(g) { const k = g && typeof g.toneMapping === 'string' ? g.toneMapping.toLowerCase() : DEFAULT_TONE; return TONE_MAPS[k] || TONE_MAPS[DEFAULT_TONE]; }

function setGlobals(preset) {
  globalThis.__NL_QUALITY = preset;
  globalThis.__NL_SHADOWS = !!presetConfig(preset).shadows;
}

function subscribeSave() {
  if (_subscribed) return; _subscribed = true;
  // A saved settings.quality overrides the auto preset (save.load() runs after initRender in main.js).
  const apply = (S) => { if (_urlPreset) return; const q = S && S.settings && S.settings.quality; if (PRESETS[q] && q !== R.preset) setPreset(q); };
  on('loaded', apply);
  on('reset', () => { if (!_urlPreset && R.preset !== autoPreset()) setPreset('auto'); });
}

// ------------------------------------------------------------------ init
export function initRender(canvas) {
  subscribeSave();
  if (typeof location !== 'undefined' && /[?&]nogl/.test(location.search)) return initNoGL();
  const info = deviceInfo();
  const r = new THREE.WebGLRenderer({ canvas, antialias: !info.mobile, powerPreference: 'high-performance' });
  r.outputColorSpace = THREE.SRGBColorSpace;
  r.toneMapping = TONE_MAPS[DEFAULT_TONE].id; r.toneMappingExposure = BASE_EXPOSURE;
  // PCFSoftShadowMap was removed in r18x; r188's PCF is a 5-tap Vogel disk × hardware 2x2 (≈20 taps) whose width follows
  // light.shadow.radius, so soft shadows = PCF + a per-preset radius (applyShadows).
  r.shadowMap.type = THREE.PCFShadowMap;
  r.info.autoReset = false; // composer = several render calls per frame; we reset once per frame for R.stats
  r.debug.onShaderError = onShaderError;
  R.renderer = r;
  _dyn = createDynRes({});
  try { const m = /[?&]quality=(low|medium|high|ultra)\b/.exec(location.search); _urlPreset = m ? m[1] : null; } catch { _urlPreset = null; }
  setPreset(_urlPreset || 'auto');
  canvas.addEventListener('webglcontextlost', onContextLost, false);
  canvas.addEventListener('webglcontextrestored', onContextRestored, false);
  window.addEventListener('resize', resize); resize();
  let last = performance.now();
  const loop = (now) => {
    requestAnimationFrame(loop);
    const raw = (now - last) / 1000; last = now;
    const dt = Math.min(0.05, raw);
    for (const fn of R.frameFns) { try { fn(dt, now / 1000); } catch (e) { console.error('[frame]', e); } }
    renderFrame(dt);
    if (R.dynRes && _dyn && R.scene && !R.lost && !(typeof document !== 'undefined' && document.hidden)) {
      const next = _dyn.sample(raw);
      if (next != null) applyDpr(next);
      R.stats.fps = Math.round(_dyn.fps);
    } else if (_dyn && raw > 0 && raw < 0.25) { _dyn.avgDt += (raw - _dyn.avgDt) * 0.1; R.stats.fps = Math.round(1 / _dyn.avgDt); }
  };
  requestAnimationFrame(loop);
  return r;
}
// Test mode without WebGL: game logic + DOM UI run, nothing is drawn.
function initNoGL() {
  R.nogl = true; R.quality = 'low'; R.preset = 'low'; R.stats.preset = 'low'; setGlobals('low');
  let last = performance.now();
  const loop = (now) => { requestAnimationFrame(loop); const dt = Math.min(0.05, (now - last) / 1000); last = now; for (const fn of R.frameFns) { try { fn(dt, now / 1000); } catch (e) { console.error('[frame]', e); } } };
  requestAnimationFrame(loop); return null;
}

function renderFrame(dt) {
  const r = R.renderer;
  if (!r || R.lost || !R.scene || !R.camera) return;
  applyGrade(R.scene);
  if (r.shadowMap.enabled) followShadowFocus(R.scene);
  r.info.reset();
  if (R.composer && R.quality !== 'low' && !_postBroken) {
    try { R.composer.render(dt); }
    catch (e) { console.error('[render] post chain failed, plain render from now on', e); _postBroken = true; dropComposer(); r.render(R.scene, R.camera); }
  } else r.render(R.scene, R.camera);
  const s = R.stats; s.drawCalls = r.info.render.calls; s.tris = r.info.render.triangles; s.dpr = R.dpr;
}

// Per-frame grade: exposure is applied through the renderer (works without post too); the rest feeds the grade pass.
function applyGrade(scene) {
  const g = (scene.userData && scene.userData.grade) || null;
  const cfg = presetConfig(R.preset);
  const exp = g && Number.isFinite(g.exposure) ? g.exposure : 1;
  const tm = toneOf(g);
  if (R.renderer) {
    if (R.renderer.toneMapping !== tm.id) R.renderer.toneMapping = tm.id; // OutputPass / material programs follow it
    R.renderer.toneMappingExposure = tm.exposure * exp;
  }
  if (_ao) updateHaze(g);
  if (!_grade) return;
  const u = _grade.material.uniforms;
  u.saturation.value = g && Number.isFinite(g.saturation) ? g.saturation : GRADE_DEFAULTS.saturation;
  u.contrast.value = g && Number.isFinite(g.contrast) ? g.contrast : GRADE_DEFAULTS.contrast;
  u.vignette.value = g && Number.isFinite(g.vignette) ? g.vignette : cfg.vignette;
  u.ca.value = g && Number.isFinite(g.ca) ? (cfg.ca > 0 ? g.ca : 0) : cfg.ca;
  const t = g ? g.tint : undefined;
  if (g !== _gradeRef || t !== _tintRef) {
    _gradeRef = g; _tintRef = t;
    try {
      if (t == null) _tint.setRGB(1, 1, 1);
      else if (Array.isArray(t)) _tint.setRGB(+t[0] || 0, +t[1] || 0, +t[2] || 0);
      else _tint.set(t);
    } catch { _tint.setRGB(1, 1, 1); }
    u.tint.value.copy(_tint);
  }
}

// grade.haze = { color:'#hex'|[r,g,b], density (per metre, ~0.004–0.02), start (metres) } or a bare density number.
// Needs the depth buffer, so it only shows where the AO pass runs (high/ultra); scene fog still covers low/medium.
function updateHaze(g) {
  const h = g ? g.haze : undefined;
  if (h === _hazeRef) return;
  _hazeRef = h;
  const u = _ao.material.uniforms;
  const o = typeof h === 'number' ? { density: h } : (h && typeof h === 'object' ? h : null);
  u.hazeDensity.value = o && Number.isFinite(o.density) ? Math.max(0, o.density) : 0;
  u.hazeStart.value = o && Number.isFinite(o.start) ? o.start : 12;
  try {
    const c = o ? o.color : null;
    if (c == null) { const fc = R.scene && R.scene.fog && R.scene.fog.color; if (fc) u.hazeColor.value.copy(fc); else u.hazeColor.value.setRGB(0.6, 0.66, 0.75); }
    else if (Array.isArray(c)) u.hazeColor.value.setRGB(+c[0] || 0, +c[1] || 0, +c[2] || 0);
    else u.hazeColor.value.set(c);
  } catch { u.hazeColor.value.setRGB(0.6, 0.66, 0.75); }
}

function applyDpr(v) {
  if (!R.renderer) return;
  R.dpr = v; R.stats.dpr = v;
  R.renderer.setPixelRatio(v);
  if (R.composer) { try { R.composer.setPixelRatio(v); } catch (e) { console.warn('[render] composer resize', e); } }
}

export function resize() {
  if (typeof window === 'undefined') return;
  if (!R.renderer) { if (R.camera && R.camera.isPerspectiveCamera) { R.camera.aspect = window.innerWidth / window.innerHeight; R.camera.updateProjectionMatrix(); } return; }
  const w = window.innerWidth, h = window.innerHeight;
  R.renderer.setSize(w, h, false); R.renderer.domElement.style.width = w + 'px'; R.renderer.domElement.style.height = h + 'px';
  if (R.camera && R.camera.isPerspectiveCamera) { R.camera.aspect = w / h; R.camera.updateProjectionMatrix(); }
  if (R.composer) R.composer.setSize(w, h);
}

// ------------------------------------------------------------------ environment
function buildEnvScene() {
  const sc = new THREE.Scene();
  // Neutral studio dome (vertex colours, HDR-ish values), shaped for contrast: a BRIGHT warm-grey horizon band (±25°) that
  // vertical metal/visor surfaces reflect, a dim cool zenith and a mid-grey ground. Up-facing floors integrate mostly the
  // zenith, so the environment's diffuse fill stays low and cast shadows keep their depth (v2's bright zenith + one huge
  // top softbox filled shadows to ~60 % of the lit floor), while chrome still has a horizon and crisp panels to mirror.
  const dome = new THREE.SphereGeometry(40, 32, 16);
  const pos = dome.attributes.position, cols = new Float32Array(pos.count * 3);
  const top = new THREE.Color(0.3, 0.34, 0.42), hor = new THREE.Color(0.95, 0.92, 0.88), gnd = new THREE.Color(0.22, 0.21, 0.2), c = new THREE.Color();
  for (let i = 0; i < pos.count; i++) {
    const y = pos.getY(i) / 40;
    if (y >= 0) { const t = Math.min(1, y / 0.45); c.copy(hor).lerp(top, t * t * (3 - 2 * t)); } else c.copy(hor).lerp(gnd, Math.min(1, -y * 2.6));
    cols[i * 3] = c.r; cols[i * 3 + 1] = c.g; cols[i * 3 + 2] = c.b;
  }
  dome.setAttribute('color', new THREE.BufferAttribute(cols, 3));
  sc.add(new THREE.Mesh(dome, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide })));
  // Light panels (studio softboxes) give metals and visors crisp, readable highlights; small and bright so they add
  // little diffuse fill. Rims stay near-neutral so the environment does not tint every hero.
  const panel = (w, h, x, y, z, rgb, k) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(rgb[0] * k, rgb[1] * k, rgb[2] * k), side: THREE.DoubleSide }));
    m.position.set(x, y, z); m.lookAt(0, 0, 0); sc.add(m);
  };
  panel(10, 6, 4, 21, 8, [1, 0.98, 0.95], 5.5);     // key: soft top-front light (smaller than v2's 18x11, brighter)
  panel(3, 14, -18, 6, -4, [0.72, 0.88, 1.0], 3.4); // cool rim
  panel(3, 12, 18, 5, -6, [1.0, 0.86, 0.68], 3.2);  // warm rim
  panel(12, 3, 0, 4, 20, [0.95, 0.96, 1.0], 2.0);   // front fill strip (faces / visors)
  panel(8, 1.6, -12, 1.5, 14, [1, 1, 1], 1.8);      // small side kicker (eye/visor catchlight)
  panel(26, 0.8, 0, 2.5, -24, [1, 0.97, 0.92], 2.4); // thin back horizon strip: a clean line across chrome
  panel(10, 2.5, 0, -6, -18, [0.5, 0.5, 0.55], 1.0); // low back bounce
  return sc;
}
function ensureEnv() {
  if (_env || !R.renderer) return _env ? _env.texture : null;
  try {
    const pm = new THREE.PMREMGenerator(R.renderer);
    const sc = buildEnvScene();
    _env = pm.fromScene(sc, 0.04);
    _env.texture.name = 'NL.env';
    sc.traverse(o => { o.geometry?.dispose?.(); o.material?.dispose?.(); });
    pm.dispose();
  } catch (e) { console.warn('[render] environment failed', e); _env = null; }
  return _env ? _env.texture : null;
}
function applyEnv(scene) {
  if (!scene) return;
  const ud = scene.userData || (scene.userData = {});
  const ours = !!ud.__nlEnv;
  const want = presetConfig(R.preset).env && !ud.noEnv && !!R.renderer;
  if (want) {
    if (scene.environment && !ours) return; // the scene brought its own environment
    const tex = ensureEnv(); if (!tex) return;
    scene.environment = tex; ud.__nlEnv = true;
    scene.environmentIntensity = Number.isFinite(ud.envIntensity) ? ud.envIntensity : 0.6;
  } else if (ours) { scene.environment = null; ud.__nlEnv = false; }
}

// ------------------------------------------------------------------ shadows
function applyShadows(scene) {
  if (!scene) return;
  const cfg = presetConfig(R.preset);
  scene.traverse(o => {
    if (!o.isLight || !o.castShadow || !o.shadow) return;
    const sh = o.shadow, ud = o.userData || (o.userData = {});
    const size = o.isDirectionalLight ? cfg.shadowSize : Math.min(1024, cfg.shadowSize / 2);
    if (sh.mapSize.x !== size || sh.mapSize.y !== size) {
      sh.mapSize.set(size, size);
      if (sh.map) { sh.map.dispose(); sh.map = null; }
    }
    // Softness: a light that kept three's default radius (1) gets the preset's; one tuned by its scene keeps its own.
    if (ud.__nlShadowRadius === undefined) ud.__nlShadowRadius = sh.radius === 1 ? null : sh.radius;
    sh.radius = ud.__nlShadowRadius == null ? cfg.shadowRadius : ud.__nlShadowRadius;
    // Acne / peter-panning: only lights that left bias at 0 get sane defaults (a wider PCF kernel needs a bit more normal bias).
    if (ud.__nlShadowBias === undefined) ud.__nlShadowBias = sh.bias === 0 && sh.normalBias === 0;
    if (ud.__nlShadowBias) { sh.bias = -0.00035; sh.normalBias = o.isDirectionalLight ? 0.028 : 0.015; }
    if (ud.__nlNormalBias0 === undefined) ud.__nlNormalBias0 = sh.normalBias;
    if (o.isDirectionalLight && sh.camera && sh.camera.isOrthographicCamera && ud.__nlShadowExtent === undefined) {
      const c = sh.camera; ud.__nlShadowExtent = Math.max(Math.abs(c.left), Math.abs(c.right), Math.abs(c.top), Math.abs(c.bottom));
    }
    fitNormalBias(o);
  });
}
/**
 * Minimum normal bias (m) for a directional shadow so flat floors do not show acne stripes: the PCF disk (radius texels,
 * plus the hardware 2x2 tap) reads the map up to (radius + 1) texels away, and on a floor that the light sees at angle θ
 * from the vertical the stored depth there is closer by that distance × tanθ. The scene's (negative) depth bias already
 * covers |bias| × depth range of it; a normal offset b lifts the test point b / cosθ along the ray, so
 *   b ≥ (radius + 1) · texel · sinθ − |bias| · range · cosθ + texel / 2.
 * The texel follows the CURRENT window (the camera-fitted window changes it), so this re-runs when the window changes.
 * The scene's own normalBias is the floor (never lowered); capped at 0.2 m.
 */
export function shadowNormalBias(texel, radius, sinT, base = 0, depthBias = 0, range = 0) {
  const t = Number.isFinite(texel) && texel > 0 ? texel : 0;
  const r = Number.isFinite(radius) && radius > 0 ? radius : 1;
  const s = Math.max(0.2, Math.min(1, Number.isFinite(sinT) ? sinT : 0.7));
  const cover = Number.isFinite(depthBias) && depthBias < 0 && Number.isFinite(range) && range > 0 ? -depthBias * range * Math.sqrt(1 - s * s) : 0;
  const need = Math.max(0, (r + 1) * t * s - cover) + t * 0.5;
  return round3(Math.max(base || 0, Math.min(0.2, need)));
}
const _nbDir = new THREE.Vector3();
function fitNormalBias(l) {
  const sh = l.shadow, c = sh && sh.camera, ud = l.userData;
  if (!l.isDirectionalLight || !c || !c.isOrthographicCamera || !(sh.mapSize.x > 0)) return;
  const texel = (c.right - c.left) / sh.mapSize.x;
  const dy = _nbDir.subVectors(l.position, l.target.position).normalize().y;
  sh.normalBias = shadowNormalBias(texel, sh.radius, Math.sqrt(Math.max(0, 1 - dy * dy)), ud.__nlNormalBias0 || 0, sh.bias, c.far - c.near);
}
/**
 * Moving shadow window. scene.userData.shadowFocus = Object3D | Vector3 (e.g. the player) makes every shadow-casting
 * directional light keep its direction but re-centre on that point each frame, snapped to whole shadow-map texels
 * (no shimmering). scene.userData.shadowExtent (metres, half-size) optionally tightens the window, e.g. 30 instead of a
 * map-wide 70 → 2.3× sharper shadows for the same map size.
 * Without a focus, a light whose own window is big (half-size > 18 m, i.e. a whole arena/map) is FITTED to the camera:
 * the window centres a little in front of where the camera looks at the ground and shrinks with the camera distance
 * (12 m .. its own size, in 4 m steps with hysteresis so the texel size does not flicker). Opt out with
 * scene.userData.shadowFit = false.
 */
function followShadowFocus(scene) {
  const ud = scene.userData; const f = ud && ud.shadowFocus;
  let ext = null;
  if (f) {
    if (f.isObject3D) f.getWorldPosition(_shadowFocus); else if (f.isVector3) _shadowFocus.copy(f); else return;
    ext = Number.isFinite(ud.shadowExtent) && ud.shadowExtent > 2 ? ud.shadowExtent : null;
  } else if (!ud || ud.shadowFit === false || !fitToCamera(R.camera)) return;
  const lights = ud.__nlShadowLights || (ud.__nlShadowLights = collectShadowDirLights(scene));
  for (const l of lights) {
    const c = l.shadow.camera, lu = l.userData;
    let e = ext;
    if (!f) {
      const base = lu.__nlShadowExtent;
      if (!(base > 18)) continue; // small, hand-fitted windows stay as their scene set them
      const want = Math.min(base, Math.max(12, Math.ceil((_fitDist * 0.85 + 7) / 4) * 4));
      const cur = lu.__nlFitExt || base;
      e = (want > cur || want < cur - 4) ? want : cur; // hysteresis: shrink only after a full extra step
      lu.__nlFitExt = e;
    }
    if (e && Math.abs(c.right - e) > 1e-3) { c.left = -e; c.right = e; c.top = e; c.bottom = -e; c.updateProjectionMatrix(); fitNormalBias(l); }
    const ldist = lu.__nlFocusDist || (lu.__nlFocusDist = Math.max(10, l.position.distanceTo(l.target.position)));
    _sfDir.subVectors(l.position, l.target.position).normalize();
    // texel snap in the light's view plane
    const texel = (c.right - c.left) / Math.max(1, l.shadow.mapSize.x);
    _sfTmp.copy(_shadowFocus);
    const q = lu.__nlQ || (lu.__nlQ = new THREE.Quaternion());
    const m4 = lu.__nlM || (lu.__nlM = new THREE.Matrix4());
    m4.lookAt(_sfDir, _ORIGIN, THREE.Object3D.DEFAULT_UP); q.setFromRotationMatrix(m4);
    _sfTmp.applyQuaternion(q.invert());
    _sfTmp.x = Math.round(_sfTmp.x / texel) * texel; _sfTmp.y = Math.round(_sfTmp.y / texel) * texel;
    _sfTmp.applyQuaternion(q.invert());
    l.target.position.copy(_sfTmp); l.position.copy(_sfTmp).addScaledVector(_sfDir, ldist);
    if (!l.target.parent) l.target.updateMatrixWorld(); // a target outside the graph is not updated by the renderer
  }
}
let _fitDist = 0;
const _fitFwd = new THREE.Vector3();
/** Camera → ground focus for the fitted shadow window (_shadowFocus, _fitDist). False when there is no usable camera. */
function fitToCamera(cam) {
  if (!cam || !cam.isPerspectiveCamera) return false;
  cam.getWorldDirection(_fitFwd);
  const p = cam.getWorldPosition(_sfTmp);
  let d = _fitFwd.y < -0.05 ? p.y / -_fitFwd.y : 24; // distance to the y=0 ground along the view ray
  if (!(d > 0)) d = 24;
  d = Math.min(d, 40);
  _fitDist = d;
  _shadowFocus.copy(p).addScaledVector(_fitFwd, d);
  // pull the window back toward the camera: near ground covers most of the screen
  const fx = _fitFwd.x, fz = _fitFwd.z, fl = Math.hypot(fx, fz) || 1;
  _shadowFocus.x -= fx / fl * d * 0.18; _shadowFocus.z -= fz / fl * d * 0.18; _shadowFocus.y = 0;
  return true;
}
function collectShadowDirLights(scene) {
  const out = []; scene.traverse(o => { if (o.isDirectionalLight && o.castShadow && o.shadow && o.shadow.camera && o.shadow.camera.isOrthographicCamera) out.push(o); });
  return out;
}
function invalidateMaterials(scene) {
  scene?.traverse?.(o => { const ms = Array.isArray(o.material) ? o.material : o.material ? [o.material] : []; for (const m of ms) m.needsUpdate = true; });
}

// ------------------------------------------------------------------ post chain
function dropComposer() {
  if (_comp) {
    try { for (const p of _comp.passes) p.dispose?.(); _comp.renderTarget1?.dispose?.(); _comp.renderTarget2?.dispose?.(); _comp.renderTarget1?.depthTexture?.dispose?.(); _comp.renderTarget2?.depthTexture?.dispose?.(); } catch {}
  }
  _comp = null; _grade = null; _ao = null; _hazeRef = undefined; R.composer = null; R.bloom = null;
}
function buildComposer(scene, camera, opts) {
  const cfg = presetConfig(R.preset);
  const r = R.renderer;
  if (!r || !cfg.post || _postBroken) return null;
  const w = window.innerWidth, h = window.innerHeight;
  try {
    let rt;
    const useAO = cfg.ao && !_customBroken && camera && camera.isPerspectiveCamera && opts.ao !== false;
    if (useAO) {
      rt = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType });
      rt.texture.name = 'EffectComposer.rt1';
      rt.depthTexture = new THREE.DepthTexture(1, 1);
    }
    const c = new EffectComposer(r, rt);
    c.addPass(new RenderPass(scene, camera));
    if (useAO) { try { _ao = new NLAOPass(camera, cfg.aoSamples || 12); c.addPass(_ao); } catch (e) { _ao = null; console.warn('[render] AO pass skipped', e); } }
    if (opts.bloom !== false) {
      // an arena's own grade.bloom (tuned per arena) wins over the caller's generic values
      // (a bare number there, e.g. grade.bloom: 1.2 in arenas3, scales the strength instead)
      const b = resolveBloom(opts.bloom, scene && scene.userData && scene.userData.grade && scene.userData.grade.bloom);
      R.bloom = new UnrealBloomPass(new THREE.Vector2(w, h), b.strength, b.radius, b.threshold);
      if (!_customBroken) {
        try {
          const hp = R.bloom.highPassUniforms;
          if (hp && hp.luminosityThreshold && hp.smoothWidth) {
            hp.smoothWidth.value = b.knee;
            const old = R.bloom.materialHighPassFilter;
            R.bloom.materialHighPassFilter = new THREE.ShaderMaterial({ name: BLOOM_HP_SHADER.name, uniforms: hp, vertexShader: BLOOM_HP_SHADER.vertexShader, fragmentShader: BLOOM_HP_SHADER.fragmentShader, depthTest: false, depthWrite: false });
            old?.dispose?.();
          }
        } catch (e) { console.warn('[render] bloom bright-pass kept stock', e); }
      }
      c.addPass(R.bloom);
    }
    c.addPass(new OutputPass());
    if (!_customBroken && opts.grade !== false) {
      try { _grade = new ShaderPass(GRADE_SHADER); _grade.material.name = GRADE_SHADER.name; c.addPass(_grade); } catch (e) { _grade = null; console.warn('[render] grade pass skipped', e); }
    }
    if (cfg.aa === 'smaa') {
      try { c.addPass(new SMAAPass()); } catch (e) { console.warn('[render] SMAA failed, using FXAA', e); try { c.addPass(new FXAAPass()); } catch {} }
    } else if (cfg.aa === 'fxaa') { try { c.addPass(new FXAAPass()); } catch (e) { console.warn('[render] FXAA skipped', e); } }
    c.setPixelRatio(R.dpr);
    c.setSize(w, h);
    return c;
  } catch (e) {
    console.warn('[render] post chain unavailable, plain render', e);
    R.bloom = null; _grade = null; return null;
  }
}

function onShaderError(gl, program, vs, fs) {
  let src = '';
  try { src = gl.getShaderSource(fs) || ''; } catch {}
  let log = '';
  try { log = (gl.getProgramInfoLog(program) || '') + '\n' + (gl.getShaderInfoLog(vs) || '') + '\n' + (gl.getShaderInfoLog(fs) || ''); } catch {}
  console.error('[render] shader error\n' + log.trim());
  if (/NL_POST/.test(src) && !_customBroken) {
    _customBroken = true; // rebuild without our custom passes on the next frame
    console.warn('[render] custom post shader failed → chain rebuilt without it');
    setTimeout(() => { if (R.scene && R.camera) show(R.scene, R.camera, _opts); }, 0);
  }
}

// ------------------------------------------------------------------ context loss
function onContextLost(e) {
  e.preventDefault(); // allow restoration
  R.lost = true;
  emit('renderLost', {});
}
function onContextRestored() {
  R.lost = false;
  // GPU contents are gone: regenerate the environment and rebuild the composer.
  const old = _env ? _env.texture : null;
  if (_env) { try { _env.dispose(); } catch {} _env = null; }
  if (R.scene && R.scene.environment === old) { R.scene.environment = null; R.scene.userData.__nlEnv = false; }
  if (R.scene && R.camera) show(R.scene, R.camera, _opts);
  emit('renderRestored', {});
}

// ------------------------------------------------------------------ public
/** Show a scene. opts.bloom: {strength, radius, threshold} or false (no bloom; grade/AA still run on medium+). opts.ao:false / opts.grade:false skip those passes. */
export function show(scene, camera, opts = {}) {
  R.scene = scene; R.camera = camera; _opts = opts || {}; resize();
  dropComposer();
  if (!R.renderer || !scene) return;
  applyEnv(scene);
  applyShadows(scene);
  if (R.quality !== 'low') R.composer = _comp = buildComposer(scene, camera, _opts);
  _gradeRef = null; _tintRef = undefined;
}
export function onFrame(fn) { R.frameFns.add(fn); return () => R.frameFns.delete(fn); }

/** Switch graphics preset ('auto' resolves by device). Returns the applied preset. */
export function setPreset(p) {
  const prev = R.preset;
  // 'auto' under a dev/QA ?quality= URL override resolves to the override (shell applies the saved 'auto' at start)
  const preset = p === 'auto' || !PRESETS[p] ? (_urlPreset || autoPreset()) : p;
  const cfg = PRESETS[preset];
  R.preset = preset; R.quality = cfg.q; R.stats.preset = preset;
  setGlobals(preset);
  _postBroken = false;
  const r = R.renderer;
  if (r) {
    const shadowsChanged = r.shadowMap.enabled !== cfg.shadows;
    r.shadowMap.enabled = cfg.shadows; r.shadowMap.needsUpdate = true;
    const b = dprBounds(preset, typeof window !== 'undefined' ? window.devicePixelRatio || 1 : 1);
    if (!_dyn) _dyn = createDynRes({});
    _dyn.reset(b.min, b.max, b.max);
    R.dpr = _dyn.dpr; R.stats.dpr = R.dpr;
    r.setPixelRatio(R.dpr);
    if (shadowsChanged) invalidateMaterials(R.scene);
    if (R.scene && R.camera) show(R.scene, R.camera, _opts); else resize();
  }
  if (prev !== preset) emit('renderPreset', { preset, quality: R.quality });
  return preset;
}
/** v1: setQuality('low'|'medium'|'high') — now also 'ultra' and 'auto'; maps to setPreset. */
// A dev/QA ?quality= URL override also wins over main.js applying the saved setting through this v1 call at boot
// (the settings screen goes through setPreset and still switches).
export function setQuality(q) { return _urlPreset ? R.preset : setPreset(q); }

/** Renders a fresh frame and returns it as a data URL (null without WebGL). */
export function screenshot(type = 'image/png', quality) {
  if (!R.renderer || R.lost) return null;
  try { renderFrame(0); return R.renderer.domElement.toDataURL(type, quality); }
  catch (e) { console.warn('[render] screenshot failed', e); return null; }
}
