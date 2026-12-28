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
//   Post chain: RenderPass → [ultra: depth AO pass] → UnrealBloom → OutputPass → color grade + vignette + chromatic aberration → FXAA (medium/high) | SMAA (ultra).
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
  //       post   env    shadows  shadowSize  aa       ao     ca (chromatic)  vignette  dpr bounds [min, max] (max also capped by devicePixelRatio)
  low:    { post: false, env: false, shadows: false, shadowSize: 512,  aa: null,   ao: false, ca: 0,      vignette: 0,    dpr: [0.6, 1],    q: 'low' },
  medium: { post: true,  env: true,  shadows: false, shadowSize: 1024, aa: 'fxaa', ao: false, ca: 0,      vignette: 0.24, dpr: [0.6, 1.5],  q: 'medium' },
  high:   { post: true,  env: true,  shadows: true,  shadowSize: 2048, aa: 'fxaa', ao: false, ca: 0.0016, vignette: 0.28, dpr: [0.75, 2],   q: 'high' },
  ultra:  { post: true,  env: true,  shadows: true,  shadowSize: 4096, aa: 'smaa', ao: true,  ca: 0.0022, vignette: 0.3,  dpr: [0.85, 2],   q: 'high' },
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

// ------------------------------------------------------------------ shaders (exported for tests / glslangValidator)
// Each post shader carries a "NL_POST" marker so a compile failure can be traced to us and the chain can fall back.
export const GRADE_SHADER = {
  name: 'NLGradeShader',
  uniforms: {
    tDiffuse: { value: null }, saturation: { value: 1.06 }, contrast: { value: 1.04 }, tint: { value: new THREE.Color(1, 1, 1) },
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
      c = (c - 0.5) * contrast + 0.5;
      float l = dot(c, vec3(0.2126, 0.7152, 0.0722));
      c = mix(vec3(l), c, saturation);
      c *= tint;
      float d = sqrt(r2) * 1.41421;
      c *= 1.0 - vignette * smoothstep(0.42, 1.0, d);
      c += (nlHash(gl_FragCoord.xy) - 0.5) / 255.0; // dither against banding
      gl_FragColor = vec4(max(c, vec3(0.0)), base.a);
    }`,
};

// Small normal-aware screen-space AO (ultra only). Positions are rebuilt from the depth buffer,
// normals from screen-space derivatives; 12 golden-angle samples, cosine-weighted, range falloff.
export const AO_SHADER = {
  name: 'NLAOShader',
  uniforms: {
    tDiffuse: { value: null }, tDepth: { value: null }, resolution: { value: new THREE.Vector2(1, 1) },
    invProj: { value: new THREE.Matrix4() }, projScale: { value: 500 }, radius: { value: 0.7 }, intensity: { value: 0.85 },
  },
  vertexShader: /* glsl */`
    varying vec2 vUv;
    void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
  fragmentShader: /* glsl */`
    // NL_POST ao
    uniform sampler2D tDiffuse;
    uniform sampler2D tDepth;
    uniform vec2 resolution;
    uniform mat4 invProj;
    uniform float projScale;
    uniform float radius;
    uniform float intensity;
    varying vec2 vUv;
    vec3 viewPos(vec2 uv, float d) {
      vec4 p = invProj * vec4(uv * 2.0 - 1.0, d * 2.0 - 1.0, 1.0);
      return p.xyz / p.w;
    }
    void main() {
      vec4 col = texture2D(tDiffuse, vUv);
      float d = texture2D(tDepth, vUv).x;
      vec3 p = viewPos(vUv, d);
      vec3 n = normalize(cross(dFdx(p), dFdy(p)));
      if (d >= 0.99999) { gl_FragColor = col; return; }
      float z = max(0.05, -p.z);
      float rPx = clamp(radius * projScale / z, 2.0, 64.0);
      vec2 fc = floor(mod(gl_FragCoord.xy, 4.0));
      float rot = (fc.x * 4.0 + fc.y) * 0.3926991;
      float occ = 0.0;
      for (int i = 0; i < 12; i++) {
        float fi = float(i);
        float a = rot + fi * 2.3999632;
        float rr = rPx * sqrt((fi + 0.5) / 12.0);
        vec2 suv = vUv + vec2(cos(a), sin(a)) * rr / resolution;
        float sd = texture2D(tDepth, suv).x;
        vec3 v = viewPos(suv, sd) - p;
        float len = length(v);
        float fall = 1.0 - smoothstep(radius * 0.6, radius * 1.6, len);
        occ += max(0.0, dot(v / max(len, 1e-4), n) - 0.12) * fall;
      }
      float ao = clamp(1.0 - intensity * occ / 12.0, 0.4, 1.0);
      gl_FragColor = vec4(col.rgb * ao, col.a);
    }`,
};

class NLAOPass extends Pass {
  constructor(camera) {
    super();
    this.camera = camera;
    this.material = new THREE.ShaderMaterial({
      name: AO_SHADER.name, uniforms: THREE.UniformsUtils.clone(AO_SHADER.uniforms),
      vertexShader: AO_SHADER.vertexShader, fragmentShader: AO_SHADER.fragmentShader, depthTest: false, depthWrite: false,
    });
    this.fsQuad = new FullScreenQuad(this.material);
    this._h = 1;
  }
  setSize(w, h) { this.material.uniforms.resolution.value.set(w, h); this._h = h; }
  render(renderer, writeBuffer, readBuffer) {
    const u = this.material.uniforms;
    u.tDiffuse.value = readBuffer.texture; u.tDepth.value = readBuffer.depthTexture;
    u.invProj.value.copy(this.camera.projectionMatrixInverse);
    u.projScale.value = this.camera.projectionMatrix.elements[5] * this._h * 0.5;
    renderer.setRenderTarget(this.renderToScreen ? null : writeBuffer);
    if (this.clear) renderer.clear();
    this.fsQuad.render(renderer);
  }
  dispose() { this.material.dispose(); this.fsQuad.dispose(); }
}

// ------------------------------------------------------------------ state
let _dyn = null;            // dynamic resolution state machine
let _comp = null;           // composer we own (disposed when replaced, even if someone nulled R.composer)
let _grade = null;          // grade ShaderPass of the current composer
let _opts = {};             // last show() options (for rebuilds)
let _env = null;            // PMREM render target
let _postBroken = false;    // composer failed at runtime → plain render until preset changes
let _customBroken = false;  // one of our post shaders failed to compile → build chain without them
let _gradeRef = null, _tintRef = undefined;
const _tint = new THREE.Color(1, 1, 1);
const BASE_EXPOSURE = 1.05;
let _subscribed = false;

function setGlobals(preset) {
  globalThis.__NL_QUALITY = preset;
  globalThis.__NL_SHADOWS = !!presetConfig(preset).shadows;
}

function subscribeSave() {
  if (_subscribed) return; _subscribed = true;
  // A saved settings.quality overrides the auto preset (save.load() runs after initRender in main.js).
  const apply = (S) => { const q = S && S.settings && S.settings.quality; if (PRESETS[q] && q !== R.preset) setPreset(q); };
  on('loaded', apply);
  on('reset', () => { if (R.preset !== autoPreset()) setPreset('auto'); });
}

// ------------------------------------------------------------------ init
export function initRender(canvas) {
  subscribeSave();
  if (typeof location !== 'undefined' && /[?&]nogl/.test(location.search)) return initNoGL();
  const info = deviceInfo();
  const r = new THREE.WebGLRenderer({ canvas, antialias: !info.mobile, powerPreference: 'high-performance' });
  r.outputColorSpace = THREE.SRGBColorSpace;
  r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = BASE_EXPOSURE;
  r.shadowMap.type = THREE.PCFShadowMap; // PCFSoftShadowMap was removed in r18x (falls back with a warning)
  r.info.autoReset = false; // composer = several render calls per frame; we reset once per frame for R.stats
  r.debug.onShaderError = onShaderError;
  R.renderer = r;
  _dyn = createDynRes({});
  setPreset('auto');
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
  if (R.renderer) R.renderer.toneMappingExposure = BASE_EXPOSURE * exp;
  if (!_grade) return;
  const u = _grade.material.uniforms;
  u.saturation.value = g && Number.isFinite(g.saturation) ? g.saturation : 1.06;
  u.contrast.value = g && Number.isFinite(g.contrast) ? g.contrast : 1.04;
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
  // Dome: cool sky above, warm-grey horizon, dark ground (vertex colors, HDR-ish values).
  const dome = new THREE.SphereGeometry(40, 32, 16);
  const pos = dome.attributes.position, cols = new Float32Array(pos.count * 3);
  const top = new THREE.Color(0.34, 0.42, 0.62), hor = new THREE.Color(0.5, 0.46, 0.42), gnd = new THREE.Color(0.05, 0.05, 0.06), c = new THREE.Color();
  for (let i = 0; i < pos.count; i++) {
    const y = pos.getY(i) / 40;
    if (y >= 0) c.copy(hor).lerp(top, Math.pow(y, 0.6)); else c.copy(hor).lerp(gnd, Math.min(1, -y * 3));
    cols[i * 3] = c.r; cols[i * 3 + 1] = c.g; cols[i * 3 + 2] = c.b;
  }
  dome.setAttribute('color', new THREE.BufferAttribute(cols, 3));
  sc.add(new THREE.Mesh(dome, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide })));
  // Light panels (studio softboxes) give metals and visors crisp highlights.
  const panel = (w, h, x, y, z, rgb, k) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(rgb[0] * k, rgb[1] * k, rgb[2] * k), side: THREE.DoubleSide }));
    m.position.set(x, y, z); m.lookAt(0, 0, 0); sc.add(m);
  };
  panel(16, 10, 0, 22, 6, [1, 0.97, 0.92], 5);     // key: big soft top light
  panel(4, 14, -18, 6, -4, [0.45, 0.85, 1.0], 4);  // cyan rim (game accent)
  panel(4, 12, 18, 5, -6, [1.0, 0.72, 0.4], 3.5);  // warm gold rim
  panel(10, 3, 0, 3, 20, [0.9, 0.92, 1.0], 1.6);   // front fill strip
  panel(8, 2, 0, -6, -18, [0.3, 0.35, 0.5], 1.2);  // low back bounce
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
    scene.environmentIntensity = Number.isFinite(ud.envIntensity) ? ud.envIntensity : 0.55;
  } else if (ours) { scene.environment = null; ud.__nlEnv = false; }
}

// ------------------------------------------------------------------ shadows
function applyShadows(scene) {
  if (!scene) return;
  const cfg = presetConfig(R.preset);
  scene.traverse(o => {
    if (!o.isLight || !o.castShadow || !o.shadow) return;
    const size = o.isDirectionalLight ? cfg.shadowSize : Math.min(1024, cfg.shadowSize / 2);
    if (o.shadow.mapSize.x !== size || o.shadow.mapSize.y !== size) {
      o.shadow.mapSize.set(size, size);
      if (o.shadow.map) { o.shadow.map.dispose(); o.shadow.map = null; }
    }
  });
}
function invalidateMaterials(scene) {
  scene?.traverse?.(o => { const ms = Array.isArray(o.material) ? o.material : o.material ? [o.material] : []; for (const m of ms) m.needsUpdate = true; });
}

// ------------------------------------------------------------------ post chain
function dropComposer() {
  if (_comp) {
    try { for (const p of _comp.passes) p.dispose?.(); _comp.renderTarget1?.dispose?.(); _comp.renderTarget2?.dispose?.(); _comp.renderTarget1?.depthTexture?.dispose?.(); _comp.renderTarget2?.depthTexture?.dispose?.(); } catch {}
  }
  _comp = null; _grade = null; R.composer = null; R.bloom = null;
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
    if (useAO) { try { c.addPass(new NLAOPass(camera)); } catch (e) { console.warn('[render] AO pass skipped', e); } }
    if (opts.bloom !== false) {
      const b = opts.bloom || {};
      R.bloom = new UnrealBloomPass(new THREE.Vector2(w, h), b.strength ?? 0.7, b.radius ?? 0.5, b.threshold ?? 0.82);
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
  const preset = p === 'auto' || !PRESETS[p] ? autoPreset() : p;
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
export function setQuality(q) { return setPreset(q); }

/** Renders a fresh frame and returns it as a data URL (null without WebGL). */
export function screenshot(type = 'image/png', quality) {
  if (!R.renderer || R.lost) return null;
  try { renderFrame(0); return R.renderer.domElement.toDataURL(type, quality); }
  catch (e) { console.warn('[render] screenshot failed', e); return null; }
}
