// NOVA LEJYON — menu 3D showcase scene (agent ui-shell / ui-shell-v2).
// showcase = { init(), setHero(id, costumeId), setTeam(ids), spin(bool), setMode('home'|'detail'|'hidden'), show(), scene, camera,
//              v2: setLineup(list), focus(idOrIndex, {hold}), onFocus(fn) → unsub, intro() → ms, skipIntro(), setQuality(preset),
//              get focused, get view, get lineup }
// v1 'turntable' view (setHero/setTeam): one hero or a team of 3 on a hex platform, drag to rotate.
// v2 'lineup' view (home): the player's team + featured heroes stand on their own spotlight pads in an arc; the camera slowly
//   dollies from spotlight to spotlight (and to a wide shot every few moves), volumetric light shafts, motes, a reflective
//   floor on 'high'/'ultra'. Tap a hero to focus it, drag to turn it. setMode('detail'|'hidden') switches back to the
//   turntable (auto-filling it with the focused hero when nobody called setHero).
// Node-safe: nothing touches DOM/WebGL at import time; init() works headless (no canvas textures, no reflector in Node).
import * as THREE from 'three';
import { Reflector } from 'three/examples/jsm/objects/Reflector.js';
import { R, show, onFrame } from '../core/render.js';
import * as HM from '../models/humanoid.js';
import * as AN from '../models/animator.js';
import * as HD from '../data/heroes.js';
import { getS } from '../core/save.js';

const hasDOM = () => typeof document !== 'undefined';
const FOV = 34;
const TAN = Math.tan(THREE.MathUtils.degToRad(FOV / 2));

function canvasTex(w, h, draw) {
  if (!hasDOM()) return null;
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

// Layout targets per mode/orientation: k = hero height fraction of view height, u/v = screen position of hero centre (0..1, v from bottom)
const LAYOUT = {
  home:   { land: { k: 0.64, u: 0.6, v: 0.47 }, port: { k: 0.36, u: 0.5, v: 0.63 } },
  detail: { land: { k: 0.7, u: 0.3, v: 0.47 }, port: { k: 0.27, u: 0.5, v: 0.765 } }, // portrait: whole hero above the power chip and costume strip
  hidden: { land: { k: 0.5, u: 0.5, v: 0.5 }, port: { k: 0.4, u: 0.5, v: 0.6 } },
};
// lineup framing (home): hero sits right of the menu in landscape, upper half in portrait
const LINE_LAYOUT = { land: { k: 0.58, u: 0.66, v: 0.53 }, port: { k: 0.34, u: 0.5, v: 0.64 } };
// lineup pads: 0 = centre (main platform), 1-2 team flanks, 3-6 featured further out
const LINE_POS = [[0, 0], [-2.7, -0.9], [2.7, -0.9], [-5.3, -2.5], [5.3, -2.5], [-7.7, -4.7], [7.7, -4.7]];
const PAD_Y = 0.16;
const MAX_BY_PRESET = { low: 3, medium: 5, high: 7, ultra: 7 };
const SHOT_LEN = 7, WIDE_LEN = 5.5, USER_HOLD = 14;

const st = {
  ready: false, mode: 'home', spin: false, team: [], single: null, // single: {id, costume}
  view: 'turntable', autoSingle: false,
  slots: [],            // turntable: [{ rig, anim, holder, id, costume, appear:0..1, leaving:bool }]
  line: [],             // lineup slots (same shape + pad, role)
  lineSpec: [],         // last setLineup list [{id, costume, role}]
  yaw: 0, yawVel: 0, dragging: false, lastX: 0, downX: 0, downY: 0, moved: 0, idleT: 0,
  cam: { d: 6, cy: 1, fo: 0, k: 0.6 }, // smoothed camera params (turntable)
  lc: { pos: new THREE.Vector3(0, 2, 12), look: new THREE.Vector3(0, 1, 0), fo: 0, init: false }, // lineup camera (smoothed)
  shot: { idx: 0, wide: true, t: 0, len: WIDE_LEN, count: 0, hold: 0 }, focusFns: new Set(), lastFocusId: null,
  intro: { t: -1, dur: 4.2 }, preset: 'high',
  bursts: [], rings: [], motes: null, cone: null, platform: null, floor: null, stage: null, turntable: null, lineGroup: null,
  pads: [], shafts: [], reflector: null, spot: null,
  frameUnsub: null, t: 0, wantTeam: false,
};
let firstFrame = true;
const _v = new THREE.Vector3(), _look = new THREE.Vector3(), _pos = new THREE.Vector3();

export const showcase = {
  scene: null, camera: null,
  init, setHero, setTeam, spin, setMode, show: activate,
  setLineup, focus, onFocus, intro, skipIntro, setQuality,
  get mode() { return st.mode; },
  get view() { return st.view; },
  /** ids currently displayed */
  get heroes() { const src = st.view === 'lineup' ? st.line : st.slots; const out = []; for (const s of src) if (!s.leaving) out.push(s.id); return out; },
  /** lineup ids in pad order */
  get lineup() { return st.line.filter(s => !s.leaving).sort((a, b) => a.index - b.index).map(s => s.id); },
  /** id of the hero the lineup camera is on (null on the wide shot) */
  get focused() { return focusedSlot()?.id || null; },
  get preset() { return st.preset; },
};

function detectPreset() {
  let q = 'auto';
  try { q = getS()?.settings?.quality || 'auto'; } catch { /* */ }
  if (q === 'auto') { const mobile = typeof navigator !== 'undefined' && /Android|iPhone|iPad|Mobile/i.test(navigator.userAgent || ''); q = mobile ? 'medium' : 'high'; }
  return MAX_BY_PRESET[q] ? q : 'high';
}

// ---------------------------------------------------------------- scene building helpers (gfx-showcase v3)
const Q_RANK = { low: 0, medium: 1, high: 2, ultra: 3 };
const qRank = () => Q_RANK[st.preset] ?? 2;
function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

// sky: deep space gradient, drifting two-tone nebula, ringed planet, city-glow horizon, twinkling stars (uDetail = fbm octaves by preset)
const SKY_FRAG = `varying vec3 vP; uniform float uTime; uniform float uDetail;
  float hash(vec3 p){ return fract(sin(dot(p, vec3(12.9898,78.233,37.719)))*43758.5453); }
  float h2(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7)))*43758.5453); }
  float n2(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f);
    return mix(mix(h2(i), h2(i+vec2(1.0,0.0)), f.x), mix(h2(i+vec2(0.0,1.0)), h2(i+vec2(1.0,1.0)), f.x), f.y); }
  float fbm(vec2 p){ float a = 0.5, s = 0.0; for (int i = 0; i < 5; i++){ if (float(i) >= uDetail) break; s += a*n2(p); p = p*2.03 + vec2(1.7,9.2); a *= 0.5; } return s; }
  void main(){
    vec3 d = normalize(vP); float y = d.y; float az = atan(d.z, d.x);
    vec3 top = vec3(0.004,0.008,0.03), mid = vec3(0.016,0.03,0.085), hor = vec3(0.06,0.19,0.32);
    vec3 c = mix(mid, top, smoothstep(0.0, 0.75, y));
    vec2 uv = vec2(az*1.7, y*3.4);
    float n = fbm(uv*1.25 + vec2(uTime*0.004, 0.0));
    float band = smoothstep(0.02, 0.3, y) * (1.0 - smoothstep(0.55, 0.95, y));
    float neb = smoothstep(0.42, 0.88, n) * band;
    vec3 nebC = mix(vec3(0.42,0.12,0.62), vec3(0.05,0.5,0.78), smoothstep(0.35, 0.75, fbm(uv*0.6 + 3.1)));
    c += nebC * neb * 0.42 + nebC * pow(neb, 3.0) * 0.5;
    c = mix(c, hor, exp(-abs(y - 0.01) * (y < 0.01 ? 40.0 : 9.0)) * 0.85); // glow sits on the horizon, gone below it (seen through the floor)
    c += vec3(0.4,0.17,0.04) * exp(-abs(y + 0.015) * 20.0) * 0.4;
    c *= mix(0.25, 1.0, smoothstep(-0.12, 0.0, y));
    // planet (lit crescent + atmosphere) and a thin ring
    vec3 pd = normalize(vec3(-0.42, 0.25, -0.87)); float pa = acos(clamp(dot(d, pd), -1.0, 1.0)); float PR = 0.13;
    vec3 L = normalize(vec3(0.85, 0.35, 0.2));
    float lit = smoothstep(-0.05, 0.11, dot(d - pd, L));
    float disk = 1.0 - smoothstep(PR - 0.003, PR, pa);
    vec3 pc = mix(vec3(0.01,0.012,0.03), vec3(0.18,0.42,0.62), lit) * (0.6 + 0.4 * n2(vec2(az, y) * 60.0));
    c = mix(c, pc, disk);
    c += vec3(0.2,0.6,1.0) * exp(-max(pa - PR, 0.0) * 38.0) * (1.0 - disk) * (0.25 + 0.75 * lit) * 0.6;
    vec3 rq = d - pd; float rr = length(vec2(dot(rq, normalize(vec3(1.0, -0.25, -0.45))), dot(rq, vec3(0.0, 1.0, 0.0)) * 3.2));
    float ring = smoothstep(0.012, 0.0, abs(rr - PR * 1.75)) * (1.0 - disk * step(0.0, dot(rq, vec3(0.0,1.0,0.0))));
    c += vec3(0.55,0.75,0.9) * ring * 0.35;
    vec3 q = floor(d * 190.0); float hs = hash(q); float s = step(0.9965, hs) * smoothstep(0.04, 0.45, y) * (1.0 - disk);
    c += s * (0.45 + 0.55 * sin(uTime * 1.7 + hs * 40.0)) * (0.6 + 1.4 * step(0.9993, hs));
    gl_FragColor = vec4(c, 1.0);
  }`;

// procedural skyline strip (canvas), pre-blurred so the far city reads as out of focus (cheap depth-of-field)
function skylineTex(w, h, o) {
  return canvasTex(w, h, (g) => {
    const r = rng(o.seed);
    const off = document.createElement('canvas'); off.width = w; off.height = h; const c = off.getContext('2d');
    const glow = c.createLinearGradient(0, h * 0.35, 0, h);
    glow.addColorStop(0, 'rgba(0,0,0,0)'); glow.addColorStop(1, o.glow);
    c.fillStyle = glow; c.fillRect(0, 0, w, h);
    const drawB = (x, bw, bh, col) => {
      for (const ox of [0, -w, w]) {
        const X = x + ox; if (X > w || X + bw < 0) continue;
        c.fillStyle = col; c.fillRect(X, h - bh, bw, bh);
        if (bh > h * 0.32 && r() < 0.5) { const sw = bw * (0.35 + r() * 0.3); c.fillRect(X + (bw - sw) / 2, h - bh - bh * 0.12, sw, bh * 0.12 + 1); }
      }
    };
    for (const L of o.layers) {
      let x = -20;
      while (x < w) {
        const bw = L.wMin + r() * (L.wMax - L.wMin), bh = h * (L.hMin + Math.pow(r(), 1.6) * (L.hMax - L.hMin));
        drawB(x, bw, bh, L.color);
        // windows
        const ww = Math.max(1, Math.round(bw / 14)), wh = Math.max(1, Math.round(ww * 1.4));
        for (let wy = h - bh + 6; wy < h - 4; wy += wh * 2.2) for (let wx = x + 3; wx < x + bw - 3; wx += ww * 2.4) {
          if (r() > L.win) continue;
          c.fillStyle = r() < 0.18 ? L.winB : L.winA; c.globalAlpha = 0.35 + r() * 0.65;
          c.fillRect(wx, wy, ww, wh); if (wx + w < w * 2) c.fillRect(wx - w, wy, ww, wh);
        }
        c.globalAlpha = 1;
        // spires + beacons on the tall ones
        if (bh > h * L.hMax * 0.75 && r() < 0.7) {
          const sx = x + bw * (0.3 + r() * 0.4); c.fillStyle = L.color; c.fillRect(sx, h - bh - h * 0.08, Math.max(1, bw * 0.04), h * 0.08);
          c.fillStyle = r() < 0.5 ? '#ff4a5a' : '#7ff3ff'; c.beginPath(); c.arc(sx, h - bh - h * 0.08, Math.max(1.5, bw * 0.03), 0, Math.PI * 2); c.fill();
        }
        x += bw + (r() < 0.3 ? r() * L.gap : 0) - 1;
      }
    }
    g.clearRect(0, 0, w, h);
    try { g.filter = `blur(${o.blur}px)`; } catch { /* */ }
    g.drawImage(off, 0, 0);
    try { g.filter = 'none'; } catch { /* */ }
  });
}

function init() {
  if (st.ready) return showcase;
  st.ready = true;
  if (!st.presetSet) st.preset = detectPreset();
  const hiTex = qRank() >= 2;
  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(0x061026, 0.04);
  // render.js reads these: grade (post on medium+), env intensity, shadow focus for the key light (high/ultra)
  st.shadowFocus = new THREE.Vector3(0, 0, 0);
  scene.userData.grade = { saturation: 1.12, contrast: 1.14, vignette: 0.4 };
  scene.userData.envIntensity = 0.36;
  scene.userData.shadowFocus = st.shadowFocus; scene.userData.shadowExtent = 4;
  const camera = new THREE.PerspectiveCamera(FOV, 16 / 9, 0.1, 200);
  camera.position.set(0, 1.4, 6);
  showcase.scene = scene; showcase.camera = camera;

  // --- sky dome
  const skyMat = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: { uTime: { value: 0 }, uDetail: { value: 4 } },
    vertexShader: 'varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0); }',
    fragmentShader: SKY_FRAG,
  });
  const sky = new THREE.Mesh(new THREE.SphereGeometry(90, 32, 16), skyMat);
  sky.renderOrder = -10; scene.add(sky); st.skyMat = skyMat; st.skyMesh = sky;

  // --- lights: warm key (casts the hero shadow on high/ultra), cyan + gold coloured rims, camera fill for faces, platform up-light, focus spot
  const hemi = new THREE.HemisphereLight(0x6f94ff, 0x05070f, 0.36); scene.add(hemi); st.hemi = hemi;
  const key = new THREE.DirectionalLight(0xffe7cc, 2.6); key.position.set(4, 7, 5); scene.add(key); scene.add(key.target);
  key.castShadow = true; // only rendered when the preset enables shadow maps (render.js)
  key.shadow.bias = -0.0005; key.shadow.normalBias = 0.025; key.shadow.camera.near = 0.5; key.shadow.camera.far = 40;
  key.shadow.camera.left = -4; key.shadow.camera.right = 4; key.shadow.camera.top = 4; key.shadow.camera.bottom = -4;
  st.key = key;
  const rimC = new THREE.DirectionalLight(0x38e1ff, 3.4); rimC.position.set(-5, 3.5, -4.5); scene.add(rimC); scene.add(rimC.target); st.rimC = rimC;
  const rimG = new THREE.DirectionalLight(0xffa83a, 2.2); rimG.position.set(5, 2.5, -3.5); scene.add(rimG); scene.add(rimG.target); st.rimG = rimG;
  const fill = new THREE.DirectionalLight(0xcfe2ff, 0.75); fill.position.set(0, 2, 8); scene.add(fill); scene.add(fill.target); st.fill = fill;
  const under = new THREE.PointLight(0x38e1ff, 6, 6, 2); under.position.set(0, 0.95, 1.5); scene.add(under); // low front up-light (kept off the platform top: no hot spot)
  st.underLight = under;
  // one moving spotlight follows the lineup focus / lights the detail turntable (always in the scene so shaders never recompile)
  const spot = new THREE.SpotLight(0xe6f6ff, 0, 20, 0.36, 0.75, 1.6);
  spot.position.set(0, 8, 2); scene.add(spot); scene.add(spot.target); st.spot = spot;

  const stage = new THREE.Group(); scene.add(stage); st.stage = stage;

  // --- backdrop: far + near skyline bands (pre-blurred canvas strips), mid-ground towers (instanced), haze curtain
  const farTex = skylineTex(hiTex ? 2048 : 1024, hiTex ? 512 : 256, { seed: 7, blur: hiTex ? 3.2 : 1.6, glow: 'rgba(40,120,190,0.55)',
    layers: [
      { color: '#14294a', wMin: 30, wMax: 90, hMin: 0.18, hMax: 0.5, win: 0.18, winA: '#6fc8ff', winB: '#ffd27a', gap: 30 },
      { color: '#0e1d38', wMin: 40, wMax: 110, hMin: 0.12, hMax: 0.34, win: 0.25, winA: '#7fd8ff', winB: '#ffc46a', gap: 10 },
    ] });
  const nearTex = skylineTex(hiTex ? 2048 : 1024, hiTex ? 512 : 256, { seed: 23, blur: hiTex ? 1.4 : 0.8, glow: 'rgba(20,70,130,0.45)',
    layers: [
      { color: '#0a1428', wMin: 60, wMax: 160, hMin: 0.2, hMax: 0.72, win: 0.3, winA: '#58c6ff', winB: '#ffb85a', gap: 60 },
      { color: '#060c1a', wMin: 70, wMax: 180, hMin: 0.1, hMax: 0.36, win: 0.35, winA: '#4fb8f0', winB: '#ffcf7a', gap: 20 },
    ] });
  const bandGeo = (r, hh, y0) => { const gg = new THREE.CylinderGeometry(r, r, hh, 72, 1, true); gg.translate(0, y0 + hh / 2, 0); return gg; };
  const mkBand = (tex, r, hh, y0, rep, tint) => {
    if (tex) { tex.wrapS = THREE.RepeatWrapping; tex.repeat.set(rep, 1); }
    const m = new THREE.Mesh(bandGeo(r, hh, y0), new THREE.MeshBasicMaterial({ map: tex, color: tint, transparent: true, depthWrite: false, side: THREE.BackSide, fog: false }));
    m.visible = !!tex; m.renderOrder = -9; stage.add(m); return m;
  };
  st.farBand = mkBand(farTex, 60, 26, -2, 3, 0xbfd6ff);
  st.nearBand = mkBand(nearTex, 40, 19, -1.5, 2, 0xffffff); st.nearBand.renderOrder = -8;
  // haze curtain in front of the skyline: atmospheric perspective + softens the backdrop behind the heroes
  const hazeMat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.BackSide, fog: false,
    uniforms: { uColor: { value: new THREE.Color(0x0e2b4c) }, uStrength: { value: 0.85 } },
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
    fragmentShader: `varying vec2 vUv; uniform vec3 uColor; uniform float uStrength;
      void main(){ float a = (1.0 - smoothstep(0.0, 0.55, vUv.y)) * 0.75 + (1.0 - smoothstep(0.0, 0.12, vUv.y)) * 0.25; a *= uStrength;
        gl_FragColor = vec4(uColor, a); }`,
  });
  const haze = new THREE.Mesh(bandGeo(17.5, 14, -0.5), hazeMat); // in front of the towers: their bases sink into haze haze.renderOrder = -7; stage.add(haze); st.haze = haze; st.hazeMat = hazeMat;

  // mid-ground towers (one instanced draw + one for their light strips): read as a city block around the arena, fade in the fog
  const winTex = canvasTex(64, 256, (g, w, h) => { // window grid (emissive) — stretched per tower, reads as lit floors far away
    g.fillStyle = '#000'; g.fillRect(0, 0, w, h); const r = rng(57);
    for (let y = 6; y < h - 4; y += 7) for (let x = 4; x < w - 4; x += 10) {
      if (r() > 0.42) continue; const warm = r() < 0.22; g.globalAlpha = 0.25 + r() * 0.75;
      g.fillStyle = warm ? '#ffcf86' : '#7fd4ff'; g.fillRect(x, y, 6, 3);
    }
    g.globalAlpha = 1;
  });
  const towerMat = new THREE.MeshStandardMaterial({ color: 0x0b1424, metalness: 0.35, roughness: 0.55, emissive: winTex ? 0xffffff : 0x030812,
    emissiveMap: winTex, emissiveIntensity: winTex ? 0.4 : 1 });
  const stripMat = new THREE.MeshBasicMaterial({ color: 0x38e1ff, transparent: true, opacity: 0.75, blending: THREE.AdditiveBlending, depthWrite: false });
  const TN = 26, tower = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), towerMat, TN), strip = new THREE.InstancedMesh(new THREE.BoxGeometry(0.05, 1, 1.02), stripMat, TN);
  const tr = rng(91), m4 = new THREE.Matrix4(), q4 = new THREE.Quaternion(), s4 = new THREE.Vector3(), p4 = new THREE.Vector3(), e4 = new THREE.Euler();
  const stripCol = new THREE.Color();
  for (let i = 0; i < TN; i++) {
    const a = -Math.PI * 0.98 + (i / (TN - 1)) * Math.PI * 0.96 + (tr() - 0.5) * 0.06;
    const r = 18 + tr() * 10 + (i % 2) * 2.5, hgt = 3 + Math.pow(tr(), 1.3) * 8.5, wd = 1.3 + tr() * 2.4;
    p4.set(Math.cos(a) * r, hgt / 2 - 0.05, Math.sin(a) * r); e4.set(0, Math.atan2(-p4.x, -p4.z), 0); q4.setFromEuler(e4);
    s4.set(wd, hgt, 0.9 + tr() * 1.4); m4.compose(p4, q4, s4); tower.setMatrixAt(i, m4);
    p4.y = hgt * 0.46; s4.set(1, hgt * 0.82, s4.z); m4.compose(p4, q4, s4); strip.setMatrixAt(i, m4);
    strip.setColorAt(i, stripCol.set(tr() < 0.25 ? 0xffc94a : tr() < 0.5 ? 0x7f8bff : 0x38e1ff));
  }
  tower.instanceMatrix.needsUpdate = true; strip.instanceMatrix.needsUpdate = true; if (strip.instanceColor) strip.instanceColor.needsUpdate = true;
  stage.add(tower, strip); st.towers = tower; st.towerStrips = strip;

  // --- floor: glossy dark stage (lit on medium+, so spot pools + shadows land on it), glowing hex grid + light lanes in the emissive map
  const FS = hiTex ? 1024 : 512;
  const floorTex = canvasTex(FS, FS, (g, w, h) => {
    const cx = w / 2, cy = h / 2;
    const grd = g.createRadialGradient(cx, cy, 4, cx, cy, w / 2);
    grd.addColorStop(0, 'rgba(30,44,64,1)'); grd.addColorStop(0.3, 'rgba(14,22,36,1)'); grd.addColorStop(0.75, 'rgba(7,11,20,0.94)'); grd.addColorStop(1, 'rgba(4,7,14,0)');
    g.fillStyle = grd; g.fillRect(0, 0, w, h);
    // concentric panel seams + radial seams
    g.strokeStyle = 'rgba(0,0,0,0.55)'; g.lineWidth = Math.max(1, w / 512);
    for (let k = 1; k <= 7; k++) { g.beginPath(); g.arc(cx, cy, (w / 2) * k / 7.4, 0, Math.PI * 2); g.stroke(); }
    for (let k = 0; k < 24; k++) { const a = k / 24 * Math.PI * 2, r0 = w * 0.07; g.beginPath(); g.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0); g.lineTo(cx + Math.cos(a) * w / 2, cy + Math.sin(a) * w / 2); g.stroke(); }
    const r = rng(5); g.globalAlpha = 0.06;
    for (let k = 0; k < 900; k++) { g.fillStyle = r() < 0.5 ? '#fff' : '#000'; g.fillRect(r() * w, r() * h, 1 + r() * 3, 1 + r() * 3); }
    g.globalAlpha = 1;
  });
  const glowTex = canvasTex(FS, FS, (g, w, h) => {
    const cx = w / 2, cy = h / 2; g.fillStyle = '#000'; g.fillRect(0, 0, w, h);
    const rad = g.createRadialGradient(cx, cy, 0, cx, cy, w * 0.22);
    rad.addColorStop(0, 'rgba(40,150,210,0.55)'); rad.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = rad; g.fillRect(0, 0, w, h);
    const r = w / 32, dx = r * 1.5, dy = r * Math.sqrt(3);
    g.strokeStyle = 'rgba(80,200,255,1)'; g.lineWidth = Math.max(1, w / 420);
    for (let x = 0, i = 0; x < w + r; x += dx, i++) for (let y = (i % 2) * dy / 2; y < h + r; y += dy) {
      const fall = 1 - Math.min(1, Math.hypot(x - cx, y - cy) / (w * 0.42));
      if (fall <= 0) continue;
      g.globalAlpha = fall * fall * 0.55; g.beginPath();
      for (let k = 0; k < 6; k++) { const a = k * Math.PI / 3; g.lineTo(x + Math.cos(a) * r * 0.92, y + Math.sin(a) * r * 0.92); }
      g.closePath(); g.stroke();
    }
    // light lanes toward the pads + thin gold/cyan circles
    g.globalAlpha = 1; g.lineWidth = Math.max(1, w / 300);
    const sc = w / 28; // floor is 28 m across
    for (const [px, pz] of LINE_POS.slice(1)) {
      const lg = g.createLinearGradient(cx, cy, cx + px * sc, cy + pz * sc);
      lg.addColorStop(0, 'rgba(56,225,255,0.0)'); lg.addColorStop(0.5, 'rgba(56,225,255,0.35)'); lg.addColorStop(1, 'rgba(56,225,255,0.0)');
      g.strokeStyle = lg; g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx + px * sc, cy + pz * sc); g.stroke();
    }
    for (const [rr, col] of [[4.4, 'rgba(255,201,74,0.35)'], [6.2, 'rgba(56,225,255,0.25)'], [9.5, 'rgba(79,124,255,0.18)']]) {
      g.strokeStyle = col; g.beginPath(); g.arc(cx, cy, rr * sc, 0, Math.PI * 2); g.stroke();
    }
    g.globalAlpha = 1;
  });
  st.floorBasic = new THREE.MeshBasicMaterial({ map: floorTex, color: floorTex ? 0xffffff : 0x0a1a2e, transparent: true, depthWrite: false });
  st.floorLit = new THREE.MeshStandardMaterial({ map: floorTex, color: floorTex ? 0xffffff : 0x0a1a2e, emissiveMap: glowTex, emissive: glowTex ? 0xffffff : 0x000000,
    emissiveIntensity: 0.85, metalness: 0.12, roughness: 0.32, transparent: true, depthWrite: false });
  // the floor's own env reflection: a dark navy gradient instead of the bright shared studio env (which turned the lacquer
  // into a milky grey sheet at grazing angles); the planar Reflector supplies the real mirror image on high/ultra
  if (hasDOM()) {
    const ed = new Uint8Array([3, 6, 14, 255, 3, 6, 14, 255, 10, 22, 40, 255, 10, 22, 40, 255, 2, 4, 9, 255, 2, 4, 9, 255]);
    const env = new THREE.DataTexture(ed, 2, 3); env.mapping = THREE.EquirectangularReflectionMapping; env.colorSpace = THREE.SRGBColorSpace;
    env.magFilter = THREE.LinearFilter; env.needsUpdate = true; st.floorLit.envMap = env; st.floorLit.envMapIntensity = 1; st.darkEnv = env;
  }
  st.floorGlowBasic = glowTex ? new THREE.MeshBasicMaterial({ map: glowTex, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }) : null;
  const floorGeo = new THREE.CircleGeometry(14, 64);
  const floor = new THREE.Mesh(floorGeo, st.floorLit);
  floor.rotation.x = -Math.PI / 2; floor.position.y = -0.02; floor.receiveShadow = true; stage.add(floor); st.floor = floor;
  // low preset: unlit floor + its glow as a cheap additive overlay
  if (st.floorGlowBasic) { const fg = new THREE.Mesh(floorGeo, st.floorGlowBasic); fg.rotation.x = -Math.PI / 2; fg.position.y = -0.018; fg.visible = false; stage.add(fg); st.floorGlow = fg; }

  // --- hex platform (two tiers, glossy metal, glowing trim)
  const plat = new THREE.Group(); stage.add(plat); st.platform = plat;
  const metal = new THREE.MeshStandardMaterial({ color: 0x141e32, metalness: 0.9, roughness: 0.28, emissive: 0x020812 });
  st.metal = metal;
  const body = new THREE.Mesh(new THREE.CylinderGeometry(1.55, 1.78, 0.26, 6, 1), metal);
  body.position.y = 0.13; body.rotation.y = Math.PI / 6; body.receiveShadow = true; plat.add(body);
  const topMat = new THREE.MeshStandardMaterial({ color: 0x0e1830, metalness: 0.6, roughness: 0.28, emissive: 0x05203a, emissiveIntensity: 0.6 });
  if (st.darkEnv) { topMat.envMap = st.darkEnv; topMat.envMapIntensity = 1.6; } // dark glossy deck: the spot pool reads, no grey slab
  const top = new THREE.Mesh(new THREE.CylinderGeometry(1.42, 1.42, 0.02, 6, 1), topMat);
  top.position.y = 0.27; top.rotation.y = Math.PI / 6; top.receiveShadow = true; plat.add(top);
  const edgeMat = new THREE.MeshBasicMaterial({ color: 0x38e1ff, transparent: true, opacity: 0.95, blending: THREE.AdditiveBlending, depthWrite: false });
  const edge = new THREE.Mesh(new THREE.RingGeometry(1.44, 1.52, 6, 1), edgeMat);
  edge.rotation.x = -Math.PI / 2; edge.rotation.z = Math.PI / 6; edge.position.y = 0.285; plat.add(edge); st.edgeMat = edgeMat;
  const sideGlow = new THREE.Mesh(new THREE.CylinderGeometry(1.79, 1.79, 0.04, 6, 1, true),
    new THREE.MeshBasicMaterial({ color: 0x38e1ff, transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
  sideGlow.position.y = 0.03; sideGlow.rotation.y = Math.PI / 6; plat.add(sideGlow);

  // --- rotating rings (cyan solid, gold dashed, thin outer)
  const dashTex = canvasTex(512, 8, (g, w, h) => {
    g.clearRect(0, 0, w, h); g.fillStyle = '#fff';
    for (let x = 0; x < w; x += 32) g.fillRect(x, 0, 20, h);
  });
  if (dashTex) { dashTex.wrapS = THREE.RepeatWrapping; dashTex.repeat.set(4, 1); }
  const ringDefs = [
    { r0: 1.9, r1: 1.95, color: 0x38e1ff, speed: 0.25, y: 0.05, op: 0.7 },
    { r0: 2.15, r1: 2.24, color: 0xffc94a, speed: -0.15, y: 0.04, op: 0.75, dash: true },
    { r0: 2.7, r1: 2.72, color: 0x38e1ff, speed: 0.08, y: 0.03, op: 0.4 },
    { r0: 3.4, r1: 3.44, color: 0x4f7cff, speed: -0.05, y: 0.02, op: 0.28, dash: true },
  ];
  for (const d of ringDefs) {
    const m = new THREE.MeshBasicMaterial({ color: d.color, transparent: true, opacity: d.op, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide,
      map: d.dash ? dashTex : null });
    const geo = new THREE.RingGeometry(d.r0, d.r1, 96, 1);
    if (d.dash) { // remap uv.x around the ring so the dash texture runs along it
      const pos = geo.attributes.position, uv = geo.attributes.uv;
      for (let i = 0; i < pos.count; i++) { const a = Math.atan2(pos.getY(i), pos.getX(i)); uv.setXY(i, (a / (Math.PI * 2) + 0.5), uv.getY(i)); }
    }
    const ring = new THREE.Mesh(geo, m); ring.rotation.x = -Math.PI / 2; ring.position.y = d.y;
    stage.add(ring); st.rings.push({ mesh: ring, speed: d.speed });
  }
  // floating tilted orbit ring around the hero
  const orbit = new THREE.Mesh(new THREE.TorusGeometry(1.25, 0.01, 6, 96),
    new THREE.MeshBasicMaterial({ color: 0x38e1ff, transparent: true, opacity: 0.3, blending: THREE.AdditiveBlending, depthWrite: false }));
  orbit.position.y = 1.0; orbit.rotation.x = Math.PI / 2 - 0.25; stage.add(orbit); st.orbit = orbit;

  // --- soft volumetric spot cone: brightest near the lamp, thick through the middle, soft silhouette, drifting dust bands
  const coneMat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false,
    uniforms: { uColor: { value: new THREE.Color(0x5fd8ff) }, uTime: { value: 0 }, uStrength: { value: 0.3 } },
    vertexShader: `varying vec2 vUv; varying vec3 vN; varying vec3 vV; varying vec3 vW;
      void main(){ vUv = uv; vec4 wp = modelMatrix * vec4(position,1.0); vW = wp.xyz; vec4 mv = viewMatrix * wp; vN = normalize(normalMatrix * normal); vV = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }`,
    fragmentShader: `varying vec2 vUv; varying vec3 vN; varying vec3 vV; varying vec3 vW; uniform vec3 uColor; uniform float uTime; uniform float uStrength;
      void main(){ float f = abs(dot(normalize(vN), normalize(vV))); float body = pow(f, 2.4);
        float h = vUv.y;
        float vert = (0.12 + 0.88 * h * h * h) * smoothstep(0.0, 0.25, h) * (1.0 - smoothstep(0.86, 1.0, h));
        float dust = 0.78 + 0.22 * sin(vW.y * 2.6 - uTime * 0.7 + vW.x * 1.7) * sin(vW.y * 1.1 + uTime * 0.37 + vW.z * 2.3);
        float a = body * vert * dust * uStrength;
        gl_FragColor = vec4(uColor * a, a); }`,
  });
  const coneGeo = new THREE.CylinderGeometry(0.3, 1.9, 7, 40, 1, true);
  coneGeo.translate(0, 3.5, 0);
  const cone = new THREE.Mesh(coneGeo, coneMat); cone.position.y = 0.1; stage.add(cone);
  st.cone = cone; st.coneMat = coneMat; st.coneGeo = coneGeo;

  // --- rising motes (spread over the whole lineup area; cyan + some gold embers)
  const N = 420, mp = new Float32Array(N * 3), mc = new Float32Array(N * 3), seeds = new Float32Array(N);
  const cA = new THREE.Color(0x9be8ff), cB = new THREE.Color(0xffc56a);
  for (let i = 0; i < N; i++) {
    const inner = i < 200;
    const a = Math.random() * Math.PI * 2, r = 0.4 + Math.random() * 4.5;
    mp[i * 3] = inner ? Math.cos(a) * r : (Math.random() * 2 - 1) * 10;
    mp[i * 3 + 1] = Math.random() * 6.5;
    mp[i * 3 + 2] = inner ? Math.sin(a) * r : -7 + Math.random() * 11;
    seeds[i] = Math.random();
    const c = (i % 4 === 0) ? cB : cA; const k = 0.55 + Math.random() * 0.45; mc[i * 3] = c.r * k; mc[i * 3 + 1] = c.g * k; mc[i * 3 + 2] = c.b * k;
  }
  const mg = new THREE.BufferGeometry();
  mg.setAttribute('position', new THREE.BufferAttribute(mp, 3)); mg.setAttribute('color', new THREE.BufferAttribute(mc, 3));
  const dotTex = canvasTex(64, 64, (g, w) => {
    const grd = g.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2);
    grd.addColorStop(0, 'rgba(255,255,255,1)'); grd.addColorStop(0.3, 'rgba(200,240,255,0.7)'); grd.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = grd; g.fillRect(0, 0, w, w);
  });
  st.dotTex = dotTex;
  // backlight halo: a soft cyan/violet glow just behind the framed hero (detail turntable + focused lineup hero) — separates the
  // silhouette from the backdrop like a studio back light. One sprite, high/ultra only.
  const haloTex = canvasTex(128, 128, (g, w) => {
    const grd = g.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2);
    grd.addColorStop(0, 'rgba(150,230,255,0.9)'); grd.addColorStop(0.35, 'rgba(70,150,255,0.38)'); grd.addColorStop(0.7, 'rgba(90,60,200,0.1)'); grd.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = grd; g.fillRect(0, 0, w, w);
  });
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: haloTex, color: 0xffffff, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
  halo.scale.set(3.4, 4.2, 1); halo.visible = !!haloTex; halo.renderOrder = -1; scene.add(halo); st.halo = halo; st.haloK = 0;
  const motes = new THREE.Points(mg, new THREE.PointsMaterial({ size: 0.06, map: dotTex, color: 0xffffff, vertexColors: true, transparent: true, opacity: 0.8,
    blending: THREE.AdditiveBlending, depthWrite: false, sizeAttenuation: true }));
  motes.frustumCulled = false; stage.add(motes); st.motes = { pts: motes, seeds, n: N };

  // --- bokeh: big soft out-of-focus discs far behind (and a few low in front) — sells a shallow depth of field
  const BN = 46, bp = new Float32Array(BN * 3), bs = new Float32Array(BN), bc = new Float32Array(BN * 3), bseed = new Float32Array(BN);
  const br = rng(33), bcols = [new THREE.Color(0x38e1ff), new THREE.Color(0xffb347), new THREE.Color(0x7f8bff), new THREE.Color(0xff5fa8)];
  for (let i = 0; i < BN; i++) {
    const front = i < 6;
    const a = -Math.PI * 0.95 + br() * Math.PI * 0.9, r = front ? 0 : 11 + br() * 12;
    bp[i * 3] = front ? (br() < 0.5 ? -1 : 1) * (3 + br() * 4) : Math.cos(a) * r;
    bp[i * 3 + 1] = front ? 0.1 + br() * 0.5 : 0.8 + br() * 9;
    bp[i * 3 + 2] = front ? 4 + br() * 3 : Math.sin(a) * r;
    bs[i] = front ? 0.5 + br() * 0.4 : 0.35 + br() * 0.9; bseed[i] = br();
    const c = bcols[i % 4]; bc[i * 3] = c.r; bc[i * 3 + 1] = c.g; bc[i * 3 + 2] = c.b;
  }
  const bg = new THREE.BufferGeometry();
  bg.setAttribute('position', new THREE.BufferAttribute(bp, 3)); bg.setAttribute('aSize', new THREE.BufferAttribute(bs, 1));
  bg.setAttribute('aColor', new THREE.BufferAttribute(bc, 3)); bg.setAttribute('aSeed', new THREE.BufferAttribute(bseed, 1));
  const bokehMat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false,
    uniforms: { uTime: { value: 0 }, uPx: { value: 600 }, uStrength: { value: 0.5 } },
    vertexShader: `attribute float aSize; attribute vec3 aColor; attribute float aSeed; uniform float uTime; uniform float uPx; varying vec3 vC; varying float vA;
      void main(){ vec3 p = position; p.y += sin(uTime * 0.21 + aSeed * 6.283) * 0.35; p.x += cos(uTime * 0.13 + aSeed * 9.0) * 0.25;
        vec4 mv = modelViewMatrix * vec4(p, 1.0); gl_PointSize = clamp(aSize * uPx / max(0.5, -mv.z), 2.0, 180.0);
        vC = aColor; vA = 0.55 + 0.45 * sin(uTime * 0.6 + aSeed * 23.0); gl_Position = projectionMatrix * mv; }`,
    fragmentShader: `varying vec3 vC; varying float vA; uniform float uStrength;
      void main(){ vec2 q = gl_PointCoord * 2.0 - 1.0; float r = length(q); if (r > 1.0) discard;
        float disk = 1.0 - smoothstep(0.82, 1.0, r); float rim = smoothstep(0.55, 0.93, r) * disk;
        float a = (disk * 0.22 + rim * 0.3) * vA * uStrength; gl_FragColor = vec4(vC * a, a); }`,
  });
  const bokeh = new THREE.Points(bg, bokehMat); bokeh.frustumCulled = false; bokeh.renderOrder = 2; stage.add(bokeh);
  st.bokeh = bokeh; st.bokehMat = bokehMat;

  // --- ground mist: two drifting noise layers hugging the floor (one on low)
  const mistMat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, fog: false,
    uniforms: { uTime: { value: 0 }, uColor: { value: new THREE.Color(0x3f74a8) }, uStrength: { value: 0.1 }, uScale: { value: 0.18 }, uSpeed: { value: 0.05 } },
    vertexShader: 'varying vec3 vW; void main(){ vec4 w = modelMatrix * vec4(position,1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: `varying vec3 vW; uniform float uTime; uniform vec3 uColor; uniform float uStrength; uniform float uScale; uniform float uSpeed;
      float h2(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7)))*43758.5453); }
      float n2(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f);
        return mix(mix(h2(i), h2(i+vec2(1.0,0.0)), f.x), mix(h2(i+vec2(0.0,1.0)), h2(i+vec2(1.0,1.0)), f.x), f.y); }
      void main(){ vec2 p = vW.xz * uScale + vec2(uTime * uSpeed, uTime * uSpeed * 0.6);
        float n = n2(p) * 0.6 + n2(p * 2.3 - uTime * uSpeed * 1.3) * 0.4;
        float r = length(vW.xz); float fade = smoothstep(26.0, 10.0, r) * smoothstep(0.8, 3.0, r);
        float a = smoothstep(0.35, 0.9, n) * fade * uStrength;
        gl_FragColor = vec4(uColor, a); }`,
  });
  const mistGeo = new THREE.PlaneGeometry(56, 56); mistGeo.rotateX(-Math.PI / 2);
  st.mist = [];
  for (const [y, sc, sp, s] of [[0.1, 0.16, 0.05, 0.11], [0.42, 0.09, -0.035, 0.055]]) {
    const mm = mistMat.clone(); mm.uniforms.uScale.value = sc; mm.uniforms.uSpeed.value = sp; mm.uniforms.uStrength.value = s;
    const m = new THREE.Mesh(mistGeo, mm); m.position.y = y; m.renderOrder = 3; stage.add(m); st.mist.push(m);
  }

  // --- searchlight shafts sweeping behind the lineup (additive soft quads)
  const shaftMat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false,
    uniforms: { uColor: { value: new THREE.Color(0x66c8ff) }, uTime: { value: 0 }, uStrength: { value: 0.0 } },
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
    fragmentShader: `varying vec2 vUv; uniform vec3 uColor; uniform float uTime; uniform float uStrength;
      void main(){
        float x = abs(vUv.x - 0.5) * 2.0;
        float edge = 1.0 - smoothstep(0.0, 1.0, x); edge *= edge;
        float fall = smoothstep(0.0, 0.25, vUv.y) * (1.0 - smoothstep(0.6, 1.0, vUv.y)) * (0.4 + 0.6 * (1.0 - vUv.y));
        float flick = 0.8 + 0.2 * sin(uTime * 0.6 + vUv.y * 5.0 + vUv.x * 3.0);
        float a = edge * fall * flick * uStrength;
        gl_FragColor = vec4(uColor * a, a);
      }`,
  });
  st.shaftMat = shaftMat;
  const shaftGeo = new THREE.PlaneGeometry(1, 1); shaftGeo.translate(0, 0.5, 0);
  const shaftDefs = [[-9, -14, 2.2, 30, -0.32], [-3.5, -16, 1.8, 32, 0.18], [4.5, -15, 2.4, 30, -0.22], [10, -13, 2.0, 28, 0.36]];
  for (const [x, z, w, hh, tilt] of shaftDefs) {
    const m = new THREE.Mesh(shaftGeo, shaftMat);
    m.scale.set(w, hh, 1); m.position.set(x, 0, z); m.rotation.z = tilt; m.userData.tilt = tilt;
    stage.add(m); st.shafts.push(m);
  }

  // --- turntable that holds the heroes (rotated by drag / spin)
  const turntable = new THREE.Group(); turntable.position.y = 0.28; stage.add(turntable); st.turntable = turntable;

  // contact shadow blob (one shared material; one per hero holder) — grounds every hero on every preset
  st.blobMat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, fog: false,
    uniforms: { uStrength: { value: 0.72 } },
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
    fragmentShader: `varying vec2 vUv; uniform float uStrength;
      void main(){ vec2 q = vUv * 2.0 - 1.0; q.y *= 1.15; float r = length(q);
        float a = (1.0 - smoothstep(0.0, 1.0, r)); a = a * a * 0.85 + (1.0 - smoothstep(0.0, 0.35, r)) * 0.25;
        gl_FragColor = vec4(0.0, 0.0, 0.02, a * uStrength); }`,
  });
  st.blobGeo = new THREE.PlaneGeometry(1.5, 1.5); st.blobGeo.rotateX(-Math.PI / 2);

  // --- lineup pads (static, reused; slot holders go into lineGroup)
  const lineGroup = new THREE.Group(); stage.add(lineGroup); st.lineGroup = lineGroup; lineGroup.visible = false;
  const padGeo = new THREE.CylinderGeometry(0.82, 0.95, PAD_Y, 6, 1);
  const padTopGeo = new THREE.CircleGeometry(0.9, 6);
  const padTopMat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false,
    uniforms: { uColor: { value: new THREE.Color(0x38e1ff) }, uK: { value: 0 }, uTime: { value: 0 } },
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
    fragmentShader: `varying vec2 vUv; uniform vec3 uColor; uniform float uK; uniform float uTime;
      void main(){ vec2 q = vUv * 2.0 - 1.0; vec2 a = abs(q);
        float d = max(a.x * 0.8660254 + a.y * 0.5, a.y) / 0.8660254;
        float band = smoothstep(0.84, 0.88, d) * (1.0 - smoothstep(0.92, 0.96, d));
        float inner = smoothstep(0.55, 0.58, d) * (1.0 - smoothstep(0.6, 0.63, d));
        float sweep = 0.55 + 0.45 * sin(atan(q.y, q.x) * 3.0 - uTime * 1.6);
        float pool = (1.0 - smoothstep(0.0, 0.9, length(q)));
        vec3 c = uColor * (band * (0.45 + 0.75 * uK) + inner * sweep * 0.45 * uK + pool * pool * 0.35 * uK);
        gl_FragColor = vec4(c, 1.0); }`,
  });
  for (let i = 0; i < LINE_POS.length; i++) {
    const [x, z] = LINE_POS[i];
    const pad = new THREE.Group(); pad.position.set(x, 0, z); pad.visible = false;
    const featured = i >= 3;
    if (i > 0) { // centre hero uses the big platform
      const b = new THREE.Mesh(padGeo, metal); b.position.y = PAD_Y / 2; b.rotation.y = Math.PI / 6; b.receiveShadow = true; pad.add(b);
      const rm = padTopMat.clone(); rm.uniforms.uColor.value = new THREE.Color(featured ? 0xffc94a : 0x38e1ff);
      const r = new THREE.Mesh(padTopGeo, rm); r.rotation.x = -Math.PI / 2; r.rotation.z = Math.PI / 6; r.position.y = PAD_Y + 0.004; pad.add(r);
      pad.userData.top = rm;
    }
    const cm = coneMat.clone(); cm.uniforms.uColor.value = new THREE.Color(featured ? 0xffc46a : 0x5fd8ff); cm.uniforms.uStrength.value = 0;
    const c = new THREE.Mesh(coneGeo, cm); c.position.y = 0.05; c.scale.set(0.62, 1.05, 0.62); pad.add(c);
    pad.userData.coneMat = cm; pad.userData.k = 0;
    lineGroup.add(pad); st.pads.push(pad);
  }

  st.frameUnsub = onFrame(update);
  attachDrag();
  applyQualityLook();
  syncReflector();
  return showcase;
}

/** per-preset look: light rig, floor material, mist layers, bokeh, sky detail, tower count (cheaper on low/medium than v2) */
function applyQualityLook() {
  if (!st.ready) return;
  const q = qRank();
  st.skyMat.uniforms.uDetail.value = [2, 3, 4, 5][q];
  st.fill.visible = q >= 1;
  st.underLight.visible = q >= 1;
  st.rimG.visible = q !== 1; // medium: one rim less (phones) → same light count as v2
  const lit = q >= 1;
  st.floor.material = lit ? st.floorLit : st.floorBasic;
  if (st.floorGlow) st.floorGlow.visible = !lit;
  if (st.mist[1]) st.mist[1].visible = q >= 1;
  st.bokeh.visible = q >= 1;
  st.towers.count = st.towerStrips.count = q === 0 ? 14 : q === 1 ? 20 : 26;
  const ud = showcase.scene.userData; ud.__nlShadowLights = undefined; // render.js re-collects shadow lights
}

// ---------------------------------------------------------------- reflective floor (high/ultra, browser only)
const REFLECT_SHADER = {
  name: 'NLFloorReflect',
  uniforms: { color: { value: null }, tDiffuse: { value: null }, textureMatrix: { value: null }, uStrength: { value: 0.5 }, uTime: { value: 0 }, uBlur: { value: 1 } },
  vertexShader: `uniform mat4 textureMatrix; varying vec4 vUv; varying vec2 vPos;
    #include <common>
    #include <logdepthbuf_pars_vertex>
    void main(){ vUv = textureMatrix * vec4(position, 1.0); vPos = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      #include <logdepthbuf_vertex>
    }`,
  // glossy lacquer: 5-tap blur (rougher further out), faint ripple, fades to the floor's rim
  fragmentShader: `uniform vec3 color; uniform sampler2D tDiffuse; uniform float uStrength; uniform float uTime; uniform float uBlur; varying vec4 vUv; varying vec2 vPos;
    #include <logdepthbuf_pars_fragment>
    void main(){
      #include <logdepthbuf_fragment>
      vec2 uv = vUv.xy / vUv.w;
      float r = length(vPos) / 14.0;
      float rip = sin(vPos.x * 1.9 + uTime * 0.35) * sin(vPos.y * 1.4 - uTime * 0.27);
      uv += vec2(rip * 0.0012, rip * 0.0009);
      vec2 px = vec2(0.0018, 0.0026) * uBlur * (1.0 + r * 3.0);
      vec3 base = texture2D(tDiffuse, uv).rgb * 0.36
        + (texture2D(tDiffuse, uv + vec2(px.x, px.y * 0.3)).rgb + texture2D(tDiffuse, uv - vec2(px.x, px.y * 0.3)).rgb
         + texture2D(tDiffuse, uv + vec2(-px.x * 0.3, px.y)).rgb + texture2D(tDiffuse, uv - vec2(-px.x * 0.3, px.y)).rgb) * 0.16;
      float fade = 1.0 - smoothstep(0.18, 0.95, r);
      vec3 c = base * color * fade * uStrength;
      gl_FragColor = vec4(c, 1.0);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`,
};
function wantReflector() { return (st.preset === 'high' || st.preset === 'ultra') && !!R.renderer && !R.nogl; }
function syncReflector() {
  if (!st.ready) return;
  if (wantReflector() && !st.reflector) {
    try {
      const { w, h } = viewSize(); const sc = st.preset === 'ultra' ? 0.75 : 0.5, dpr = Math.min(2, (typeof window !== 'undefined' && window.devicePixelRatio) || 1);
      const rf = new Reflector(new THREE.CircleGeometry(14, 48), { textureWidth: Math.round(w * dpr * sc), textureHeight: Math.round(h * dpr * sc), color: 0x9cc0e4,
        multisample: 0, clipBias: 0.003, shader: REFLECT_SHADER });
      rf.material.transparent = true; rf.material.blending = THREE.AdditiveBlending; rf.material.depthWrite = false;
      rf.rotation.x = -Math.PI / 2; rf.position.y = -0.012; rf.renderOrder = 1;
      if (rf.material.uniforms.uStrength) rf.material.uniforms.uStrength.value = st.preset === 'ultra' ? 0.55 : 0.48;
      // reflect only solid things (heroes, pads, towers, lights): hiding sky, haze, mist, shafts and bokeh in the mirror pass
      // keeps the lacquer floor dark and contrasty instead of a milky copy of the backdrop haze
      const base = rf.onBeforeRender, hide = () => [st.skyMesh, st.haze, st.bokeh, st.motes?.pts, ...st.mist, ...st.shafts].filter(Boolean);
      rf.onBeforeRender = function (...a) {
        const hs = hide(), was = hs.map(o => o.visible); for (const o of hs) o.visible = false;
        try { base.apply(this, a); } finally { hs.forEach((o, i) => { o.visible = was[i]; }); }
      };
      st.stage.add(rf); st.reflector = rf; st.reflScale = sc;
    } catch (e) { console.warn('[showcase] reflector', e); st.reflector = null; }
  }
  if (st.reflector) {
    st.reflector.visible = wantReflector();
    if (st.reflector.visible) resizeReflector();
  }
  if (st.floorLit) st.floorLit.opacity = st.reflector?.visible ? 0.78 : 1;
}
function resizeReflector() {
  const rf = st.reflector; if (!rf) return;
  const { w, h } = viewSize(); const sc = st.preset === 'ultra' ? 0.75 : 0.5, dpr = Math.min(2, (typeof window !== 'undefined' && window.devicePixelRatio) || 1);
  try { rf.getRenderTarget().setSize(Math.max(64, Math.round(w * dpr * sc)), Math.max(64, Math.round(h * dpr * sc))); } catch { /* */ }
}

/** Graphics preset: 'low'|'medium'|'high'|'ultra' ('auto' resolves by device). Changes lineup size, motes and the reflective floor. */
function setQuality(p) {
  st.preset = MAX_BY_PRESET[p] ? p : detectPreset(); st.presetSet = true;
  if (!st.ready) return showcase;
  st.motes.pts.geometry.setDrawRange(0, st.preset === 'low' ? 160 : st.preset === 'medium' ? 300 : st.motes.n);
  applyQualityLook();
  syncReflector();
  if (st.lineSpec.length) applyLineup(st.lineSpec);
  return showcase;
}

// ---------------------------------------------------------------- hero rigs
function heroDefOf(id) { return HD.HERO?.[id] || HD.heroDef?.(id) || null; }

function buildRig(id, costumeId, quality) {
  const def = heroDefOf(id);
  if (!def || typeof HM.buildHero !== 'function') return null;
  let rig = null;
  try { rig = quality ? HM.buildHero(def, costumeId || 'base', { quality }) : HM.buildHero(def, costumeId || 'base'); }
  catch (e) { console.warn('[showcase] buildHero failed', id, e); return null; }
  if (!rig?.root) return null;
  let cos = null; try { cos = def.costumes?.find(c => c.id === costumeId); } catch { cos = null; }
  let anim = null;
  try { anim = typeof AN.createAnimator === 'function' ? AN.createAnimator(rig, cos?.anim || def.anim || 'brawler') : null; } catch (e) { console.warn('[showcase] animator failed', e); }
  return { rig, anim, def };
}

function displayScale(h) { const H = h || 1.8; const disp = 1.8 + (H - 1.8) * 0.45; return disp / H; }

function fillSlot(slot, quality, introClip) {
  const built = buildRig(slot.id, slot.costume, quality);
  slot.rig = built?.rig || null; slot.anim = built?.anim || null;
  if (slot.rig) {
    const s = displayScale(slot.rig.height);
    slot.height = (slot.rig.height || 1.8) * s;
    slot.rig.root.scale.setScalar(s);
    slot.holder.add(slot.rig.root);
    if (st.blobGeo) { // contact shadow under the feet (shared geo/material)
      const b = new THREE.Mesh(st.blobGeo, st.blobMat); const bs = Math.max(0.85, Math.min(1.7, slot.height / 1.8));
      b.position.y = 0.008; b.scale.set(bs, 1, bs); b.renderOrder = 1; slot.holder.add(b); slot.blob = b;
    }
    try { slot.anim?.play(introClip, { onEnd: () => { try { slot.anim?.play('idle', { loop: true }); } catch { /* */ } } }); }
    catch { try { slot.anim?.play('idle', { loop: true }); } catch { /* */ } }
  } else {
    // placeholder silhouette when model modules are missing
    const m = new THREE.Mesh(new THREE.CapsuleGeometry(0.32, 1.1, 4, 12), new THREE.MeshStandardMaterial({ color: 0x1b2b48, emissive: 0x0a2a44, metalness: 0.5, roughness: 0.4 }));
    m.position.y = 0.88; slot.holder.add(m); slot.placeholder = m;
  }
}

function makeSlot(id, costume, index, count) {
  const holder = new THREE.Group();
  const slot = { id, costume, holder, rig: null, anim: null, appear: 0, leaving: false, index, count, height: 1.8, delay: index * 0.12 };
  fillSlot(slot, null, index === 0 ? 'intro' : 'switch_in');
  placeSlot(slot);
  holder.scale.setScalar(0.001);
  st.turntable.add(holder);
  return slot;
}

function placeSlot(slot) {
  const n = slot.count;
  if (n <= 1) slot.holder.position.set(0, 0, 0);
  else {
    const xs = n === 2 ? [-0.7, 0.7] : [0, -1.25, 1.25];
    const zs = n === 2 ? [0, 0] : [0.25, -0.35, -0.35];
    slot.holder.position.set(xs[slot.index] || 0, 0, zs[slot.index] || 0);
    slot.holder.rotation.y = n === 3 ? [0, 0.35, -0.35][slot.index] : 0;
  }
}

function disposeSlot(slot) {
  try { slot.anim?.dispose?.(); } catch { /* */ }
  try { slot.rig?.dispose?.(); } catch (e) { console.warn('[showcase] dispose', e); }
  if (slot.placeholder) { slot.placeholder.geometry.dispose(); slot.placeholder.material.dispose(); }
  slot.holder.parent?.remove(slot.holder);
}

function liveCount(arr) { let n = 0; for (const s of arr) if (!s.leaving) n++; return n; }

function setSlots(list) {
  init();
  st.view = 'turntable';
  const live = st.slots.filter(s => !s.leaving);
  const same = list.length === live.length && list.every((e, i) => live[i] && live[i].id === e.id && live[i].costume === e.costume);
  if (same) return;
  for (const s of st.slots) if (!s.leaving) { s.leaving = true; try { s.anim?.play('dodge'); } catch { /* */ } }
  const fresh = list.map((e, i) => makeSlot(e.id, e.costume, i, list.length));
  st.slots.push(...fresh);
  for (const s of fresh) burst(st.turntable, s.holder.position, s.index === 0 ? 1 : 0.7, s.delay);
  st.yawVel += 3.5; // little whirl on swap
}

function costumeOf(id) {
  try { return getS()?.heroes?.[id]?.costume || 'base'; } catch { return 'base'; }
}

function setHero(id, costumeId) {
  st.wantTeam = false; st.autoSingle = false;
  st.single = id ? { id, costume: costumeId || costumeOf(id) } : null;
  setSlots(st.single ? [st.single] : []);
  return showcase;
}
function setTeam(ids) {
  st.wantTeam = true; st.autoSingle = false;
  st.team = (ids || []).filter(Boolean).slice(0, 3);
  setSlots(st.team.map(id => ({ id, costume: costumeOf(id) })));
  return showcase;
}
function spin(on) { st.spin = !!on; return showcase; }
function setMode(m) {
  init();
  st.mode = LAYOUT[m] ? m : 'home';
  if (st.mode === 'home') {
    if (st.lineSpec.length && (st.view !== 'lineup') && (st.autoSingle || !liveCount(st.slots))) enterLineup();
  } else if (st.view === 'lineup') {
    // detail/hidden screens use the turntable; show the focused hero there unless the screen sets its own
    st.view = 'turntable';
    if (!liveCount(st.slots)) {
      const f = focusedSlot() || st.line.find(s => !s.leaving && s.index === 0);
      if (f) { setHero(f.id, f.costume); st.autoSingle = true; }
    }
  }
  activate();
  return showcase;
}
function activate(force) {
  init();
  if ((force || R.scene !== showcase.scene) && R.renderer) show(showcase.scene, showcase.camera, { bloom: { strength: 0.6, radius: 0.6, threshold: 0.8 } });
  else if (!R.renderer) { R.scene = showcase.scene; R.camera = showcase.camera; }
  return showcase;
}

// ---------------------------------------------------------------- lineup (home)
function normLine(list) {
  const out = [], seen = new Set();
  for (const e of list || []) {
    const o = typeof e === 'string' ? { id: e } : e;
    if (!o?.id || seen.has(o.id) || !heroDefOf(o.id)) continue;
    seen.add(o.id);
    out.push({ id: o.id, costume: o.costume || costumeOf(o.id), role: o.role || (out.length < 3 ? 'team' : 'featured') });
  }
  return out;
}
/**
 * Show a line-up in home mode: list = [id | {id, costume?, role?:'team'|'featured'}] (team first, max 7; trimmed by preset).
 * Unchanged heroes keep their rigs (diff per pad), so calling it on every home refresh is cheap.
 */
function setLineup(list) {
  init();
  st.lineSpec = normLine(list);
  applyLineup(st.lineSpec);
  if (st.mode === 'home' && (st.view !== 'lineup')) enterLineup();
  return showcase;
}
function enterLineup() {
  st.view = 'lineup'; st.autoSingle = false;
  if (firstFrame) snapLineupCam(); // nothing framed yet
  else { st.lc.pos.copy(showcase.camera.position); getLook(showcase.camera, st.lc.look); st.lc.fo = showcase.camera.filmOffset; st.lc.init = true; } // glide from here
}
function getLook(cam, out) { out.set(0, 0, -1).applyQuaternion(cam.quaternion).multiplyScalar(6).add(cam.position); return out; }

function applyLineup(spec) {
  const max = MAX_BY_PRESET[st.preset] || 7;
  const want = spec.slice(0, max);
  const featQ = st.preset === 'ultra' ? null : st.preset === 'high' ? 'medium' : 'low';
  // remove slots that changed or vanished
  for (const s of st.line) {
    if (s.leaving) continue;
    const w = want[s.index];
    if (!w || w.id !== s.id || w.costume !== s.costume) { s.leaving = true; try { s.anim?.play('dodge'); } catch { /* */ } }
  }
  let added = 0;
  for (let i = 0; i < want.length; i++) {
    const w = want[i];
    if (st.line.some(s => !s.leaving && s.index === i)) continue;
    const holder = new THREE.Group();
    const [x, z] = LINE_POS[i];
    const slot = { id: w.id, costume: w.costume, role: w.role, holder, rig: null, anim: null, appear: 0, leaving: false, index: i, count: want.length,
      height: 1.8, delay: added * 0.1, yaw: 0, baseYaw: Math.atan2(-x, 12 - z) * 0.75 };
    fillSlot(slot, i < 3 ? null : featQ, i === 0 ? 'intro' : (i % 2 ? 'victory' : 'switch_in'));
    holder.position.set(x, i === 0 ? 0.28 : PAD_Y, z);
    holder.rotation.y = slot.baseYaw;
    holder.scale.setScalar(0.001);
    st.lineGroup.add(holder);
    st.line.push(slot); added++;
    if (st.view === 'lineup') burst(st.lineGroup, holder.position, i === 0 ? 1 : 0.6, slot.delay);
  }
  if (st.shot.idx >= want.length) { st.shot.idx = 0; }
}

function lineSlotAt(i) { for (const s of st.line) if (!s.leaving && s.index === i) return s; return null; }
function focusedSlot() { return st.shot.wide ? null : lineSlotAt(st.shot.idx); }

/** Focus a lineup hero by id or pad index (null → wide shot). The camera stays there for `hold` seconds (default 14). */
function focus(target, opts = {}) {
  init();
  let idx = -1;
  if (typeof target === 'number') idx = lineSlotAt(target) ? target : -1;
  else if (target) { const s = st.line.find(x => !x.leaving && x.id === target); idx = s ? s.index : -1; }
  if (idx < 0) { st.shot.wide = true; st.shot.idx = 0; }
  else { st.shot.wide = false; st.shot.idx = idx; st.shot.cur = idx; }
  st.shot.t = 0; st.shot.len = opts.hold ?? USER_HOLD; st.shot.hold = 1;
  const s = lineSlotAt(idx); if (s) { try { s.anim?.play(Math.random() < 0.5 ? 'victory' : 'intro', { onEnd: () => { try { s.anim?.play('idle', { loop: true }); } catch { /* */ } } }); } catch { /* */ } }
  notifyFocus();
  return showcase;
}
function onFocus(fn) { st.focusFns.add(fn); return () => st.focusFns.delete(fn); }
function notifyFocus() {
  const id = focusedSlot()?.id || null;
  if (id === st.lastFocusId) return;
  st.lastFocusId = id;
  for (const f of st.focusFns) { try { f(id, focusedSlot()?.role || null); } catch (e) { console.warn('[showcase] focus cb', e); } }
}
function nextShot() {
  const n = liveCount(st.line);
  st.shot.t = 0; st.shot.hold = 0;
  if (!n) { st.shot.wide = true; st.shot.len = WIDE_LEN; return; }
  st.shot.count++;
  if (!st.shot.wide && st.shot.count % 4 === 0 && n > 1) { st.shot.wide = true; st.shot.len = WIDE_LEN; notifyFocus(); return; }
  // visit pads in a pleasant order: 0, 1, 2, 3, 4 ... (skip missing)
  const start = st.shot.wide ? (st.shot.cur ?? -1) : st.shot.idx;
  for (let k = 1; k <= LINE_POS.length; k++) {
    const i = (start + k + LINE_POS.length) % LINE_POS.length;
    if (lineSlotAt(i)) { st.shot.idx = i; st.shot.cur = i; break; }
  }
  st.shot.wide = false; st.shot.len = SHOT_LEN;
  notifyFocus();
}

/** First-open cinematic: camera swoops down from high above, heroes beam in one by one. Returns its length in ms. */
function intro() {
  init();
  st.intro.t = 0;
  const cam = st.lc;
  cam.pos.set(0, 11, 26); cam.look.set(0, 0.5, -3); cam.init = true;
  st.shot.wide = true; st.shot.idx = 0; st.shot.cur = -1; st.shot.t = 0; st.shot.len = st.intro.dur + 1.2; st.shot.hold = 0; st.shot.count = 0;
  let k = 0;
  for (const s of st.line) {
    if (s.leaving) continue;
    s.appear = 0; s.delay = 0.7 + k * 0.28; k++;
    s.holder.scale.setScalar(0.001);
    burst(st.lineGroup, s.holder.position, s.index === 0 ? 1.2 : 0.7, s.delay);
  }
  notifyFocus();
  return Math.round(st.intro.dur * 1000);
}
function skipIntro() {
  if (st.intro.t < 0) return;
  st.intro.t = -1;
  for (const s of st.line) if (!s.leaving) s.delay = Math.min(s.delay, 0.05);
  st.shot.t = Math.max(st.shot.t, st.shot.len - 0.6);
}

// ---------------------------------------------------------------- swap burst fx
let _ringGeo = null, _pillarGeo = null;
function burst(parent, pos, power = 1, delay = 0) {
  if (!parent) return;
  _ringGeo = _ringGeo || new THREE.RingGeometry(0.85, 1, 48, 1);
  _pillarGeo = _pillarGeo || new THREE.CylinderGeometry(0.3, 0.42, 2.6, 24, 1, true);
  const ring = new THREE.Mesh(_ringGeo, new THREE.MeshBasicMaterial({ color: 0x9ff0ff, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
  ring.rotation.x = -Math.PI / 2;
  const pillar = new THREE.Mesh(_pillarGeo,
    new THREE.MeshBasicMaterial({ color: 0x5fd8ff, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
  pillar.position.y = 1.3;
  const n = st.preset === 'low' ? 36 : 70, arr = new Float32Array(n * 3), vel = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2, sp = 1.5 + Math.random() * 3 * power;
    vel[i * 3] = Math.cos(a) * sp; vel[i * 3 + 1] = 1 + Math.random() * 4; vel[i * 3 + 2] = Math.sin(a) * sp;
    arr[i * 3 + 1] = 0.3 + Math.random();
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(arr, 3));
  const sparks = new THREE.Points(g, new THREE.PointsMaterial({ size: 0.09, map: st.dotTex, color: 0xffe3a0, transparent: true, opacity: 0,
    blending: THREE.AdditiveBlending, depthWrite: false }));
  sparks.frustumCulled = false;
  const grp = new THREE.Group(); grp.add(ring, pillar, sparks);
  grp.position.copy(pos); grp.position.y += 0.02;
  parent.add(grp);
  st.bursts.push({ grp, ring, pillar, sparks, vel, t: -delay, life: 0.75, power });
}
// arrival beam: slim and faint (was a wide 0.7-opacity column that filled portrait views)
function updateBursts(dt) {
  for (let i = st.bursts.length - 1; i >= 0; i--) {
    const b = st.bursts[i]; b.t += dt;
    if (b.t < 0) continue;
    const k = b.t / b.life;
    if (k >= 1) {
      b.grp.parent?.remove(b.grp);
      b.ring.material.dispose(); b.pillar.material.dispose(); b.sparks.geometry.dispose(); b.sparks.material.dispose();
      st.bursts.splice(i, 1); continue;
    }
    const s = 0.3 + k * 2.6 * b.power; b.ring.scale.set(s, s, s); b.ring.material.opacity = (1 - k) * 0.9;
    b.pillar.material.opacity = Math.sin(Math.min(1, k * 2.2) * Math.PI) * 0.38; b.pillar.scale.set(1 - k * 0.6, 1 + k * 0.5, 1 - k * 0.6);
    const p = b.sparks.geometry.attributes.position.array;
    for (let j = 0; j < p.length; j += 3) {
      p[j] += b.vel[j] * dt; p[j + 1] += b.vel[j + 1] * dt; p[j + 2] += b.vel[j + 2] * dt; b.vel[j + 1] -= 6 * dt;
      if (p[j + 1] < 0) { p[j + 1] = 0; b.vel[j + 1] *= -0.3; }
    }
    b.sparks.geometry.attributes.position.needsUpdate = true;
    b.sparks.material.opacity = 1 - k;
  }
}

// ---------------------------------------------------------------- drag to rotate / tap to focus
function attachDrag() {
  if (typeof window === 'undefined' || typeof window.addEventListener !== 'function') return;
  const canStart = (t) => {
    if (!t || typeof Element === 'undefined' || !(t instanceof Element)) return false;
    if (t.id === 'gl' || t.tagName === 'CANVAS') return true;
    if (t.classList.contains('nl-screen')) return true;
    return !!t.closest('.nl-drag') && !t.closest('button,a,input,select,textarea,label,.nl-btn,.nl-card,.nl-panel,.nl-scroll');
  };
  window.addEventListener('pointerdown', (e) => {
    if (R.scene !== showcase.scene || st.mode === 'hidden' || !canStart(e.target)) return;
    st.dragging = true; st.lastX = e.clientX; st.downX = e.clientX; st.downY = e.clientY; st.moved = 0; st.dragId = e.pointerId; st.idleT = 0;
  }, { passive: true });
  window.addEventListener('pointermove', (e) => {
    if (!st.dragging || e.pointerId !== st.dragId) return;
    const dx = e.clientX - st.lastX; st.lastX = e.clientX; st.moved += Math.abs(dx);
    const rot = dx * 0.011;
    if (st.view === 'lineup') {
      const f = focusedSlot();
      if (f) { f.yaw += rot; st.yawVel = rot / 0.016 * 0.6; st.shot.t = Math.min(st.shot.t, 2); st.shot.len = Math.max(st.shot.len, USER_HOLD); }
    } else { st.yaw += rot; st.yawVel = rot / 0.016 * 0.6; }
  }, { passive: true });
  const end = (e) => {
    if (e.pointerId !== st.dragId || !st.dragging) return;
    st.dragging = false;
    if (e.type === 'pointerup' && st.view === 'lineup' && st.moved < 8 && Math.hypot(e.clientX - st.downX, e.clientY - st.downY) < 10) {
      if (st.intro.t >= 0) { skipIntro(); return; }
      const id = pickAt(e.clientX, e.clientY);
      if (id) focus(id);
    }
  };
  window.addEventListener('pointerup', end, { passive: true });
  window.addEventListener('pointercancel', end, { passive: true });
  window.addEventListener('resize', () => { if (st.reflector?.visible) resizeReflector(); }, { passive: true });
}
/** id of the lineup hero closest to a screen point (or null) */
export function pickAt(x, y) {
  const cam = showcase.camera; if (!cam) return null;
  const { w, h } = viewSize();
  let best = null, bd = Infinity;
  for (const s of st.line) {
    if (s.leaving || s.appear < 0.5) continue;
    s.holder.getWorldPosition(_v); _v.y += s.height * 0.55; _v.project(cam);
    if (_v.z > 1) continue;
    const sx = (_v.x * 0.5 + 0.5) * w, sy = (1 - (_v.y * 0.5 + 0.5)) * h;
    const d = Math.hypot(sx - x, (sy - y) * 0.55);
    if (d < bd) { bd = d; best = s; }
  }
  return best && bd < Math.min(w, h) * 0.16 ? best.id : null;
}

// ---------------------------------------------------------------- per-frame
function viewSize() {
  if (typeof window !== 'undefined' && window.innerWidth) return { w: window.innerWidth || 1, h: window.innerHeight || 1 };
  return { w: 1280, h: 720 };
}

function frameCamera(dt, snap) {
  const cam = showcase.camera; const { w, h } = viewSize(); const aspect = w / h;
  const portrait = aspect < 1;
  const L = (LAYOUT[st.mode] || LAYOUT.home)[portrait ? 'port' : 'land'];
  let H = 1.8, n = 0;
  for (const s of st.slots) if (!s.leaving) { n++; if (s.height > H) H = s.height; }
  H += 0.35;
  const W = n >= 3 ? 4.0 : n === 2 ? 2.9 : 1.6;
  let k = L.k; if (st.mode === 'hidden') k *= 0.8;
  const viewH = H / k;
  let d = viewH / (2 * TAN);
  const kx = portrait ? 0.92 : (st.mode === 'detail' ? 0.45 : 0.5); // width fraction allowed
  d = Math.max(d, (W / kx) / (2 * TAN * aspect));
  const viewHd = 2 * TAN * d;
  const cy = H * 0.45 - (L.v - 0.5) * viewHd;
  const fo = (0.5 - L.u) * cam.getFilmWidth() * 2 * TAN * aspect; // shift frustum so the hero lands at screen x = u
  const a = snap ? 1 : 1 - Math.exp(-dt * 4);
  st.cam.d += (d - st.cam.d) * a; st.cam.cy += (cy - st.cam.cy) * a; st.cam.fo += (fo - st.cam.fo) * a;
  const sway = st.mode === 'hidden' ? Math.sin(st.t * 0.15) * 1.4 : Math.sin(st.t * 0.25) * 0.12;
  cam.position.set(sway, st.cam.cy + 0.12 + Math.sin(st.t * 0.3) * 0.04, st.cam.d); // near eye level: heroic, faces stay readable
  cam.lookAt(sway * 0.3, st.cam.cy, 0);
  if (Math.abs(cam.aspect - aspect) > 1e-4) cam.aspect = aspect;
  cam.filmOffset = st.cam.fo; cam.updateProjectionMatrix();
}

function snapLineupCam() {
  lineupTarget(_pos, _look);
  st.lc.pos.copy(_pos); st.lc.look.copy(_look); st.lc.init = true;
}
/** desired lineup camera position/look for the current shot */
function lineupTarget(outPos, outLook) {
  const { w, h } = viewSize(); const aspect = w / h, portrait = aspect < 1;
  const L = LINE_LAYOUT[portrait ? 'port' : 'land'];
  const f = focusedSlot();
  if (f) {
    const Hh = f.height + 0.4;
    const d = (Hh / L.k) / (2 * TAN);
    const viewHd = 2 * TAN * d;
    const baseY = f.holder.position.y;
    const cy = baseY + Hh * 0.47 - (L.v - 0.5) * viewHd;
    const orb = f.baseYaw * 0.55 + Math.sin(st.t * 0.11 + f.index) * 0.22;
    const fx = f.holder.position.x, fz = f.holder.position.z;
    outLook.set(fx, cy, fz);
    outPos.set(fx + Math.sin(orb) * d, cy + 0.06 + Math.sin(st.t * 0.2) * 0.07, fz + Math.cos(orb) * d);
    return L.u;
  }
  // wide: frame all pads (portrait: only the team)
  let minX = 0, maxX = 0, minZ = 0, H = 1.8;
  for (const s of st.line) {
    if (s.leaving) continue;
    const x = s.holder.position.x, z = s.holder.position.z;
    if (portrait && Math.abs(x) > 3.5) continue;
    if (x < minX) minX = x; if (x > maxX) maxX = x; if (z < minZ) minZ = z; if (s.height > H) H = s.height;
  }
  const W = (maxX - minX) + 2.4, cx = (minX + maxX) / 2, cz = minZ * 0.45;
  const kx = portrait ? 0.95 : 0.62;
  let d = Math.max((W / kx) / (2 * TAN * aspect), ((H + 0.6) / (portrait ? 0.3 : 0.55)) / (2 * TAN));
  const viewHd = 2 * TAN * d;
  const cy = (H + 0.3) * 0.5 - (L.v - 0.5) * viewHd * 0.85;
  const sway = Math.sin(st.t * 0.07) * 0.18;
  outLook.set(cx, cy, cz);
  outPos.set(cx + Math.sin(sway) * d, cy + 1.2 + d * 0.06, cz + Math.cos(sway) * d);
  return portrait ? 0.5 : 0.6;
}

function frameLineup(dt) {
  const cam = showcase.camera; const { w, h } = viewSize(); const aspect = w / h;
  if (!st.lc.init) snapLineupCam();
  const u = lineupTarget(_pos, _look);
  // slow dolly: low-pass toward the target (slower during the intro swoop)
  const intro = st.intro.t >= 0;
  const rp = intro ? 0.75 : 0.9, rl = intro ? 1.1 : 1.35;
  const ap = 1 - Math.exp(-dt * rp), al = 1 - Math.exp(-dt * rl);
  st.lc.pos.lerp(_pos, ap); st.lc.look.lerp(_look, al);
  if (Math.abs(cam.aspect - aspect) > 1e-4) cam.aspect = aspect;
  const fo = (0.5 - u) * cam.getFilmWidth() * 2 * TAN * aspect;
  st.lc.fo += (fo - st.lc.fo) * (1 - Math.exp(-dt * 2));
  cam.position.copy(st.lc.pos); cam.lookAt(st.lc.look);
  cam.filmOffset = st.lc.fo; cam.updateProjectionMatrix();
}

function updateSlot(s, dt) {
  if (s.delay > 0) { s.delay -= dt; return true; }
  if (s.leaving) {
    s.appear -= dt * 4.5;
    if (s.appear <= 0) return false;
  } else s.appear = Math.min(1, s.appear + dt * 3.2);
  const e = s.leaving ? s.appear : easeOutBack(s.appear);
  s.holder.scale.setScalar(Math.max(0.001, e));
  try { s.anim?.update(dt); } catch (err) { console.warn('[showcase] anim', err); s.anim = null; }
  if (!s.anim && s.rig?.updaters) for (const u of s.rig.updaters) { try { u(dt, st.t); } catch { /* */ } }
  if (s.placeholder) s.placeholder.position.y = 0.88 + Math.sin(st.t * 2) * 0.03;
  return true;
}

function update(dt) {
  if (R.scene !== showcase.scene && R.renderer) return; // not on screen → no work
  st.t += dt;
  const lineup = st.view === 'lineup' && st.mode === 'home';
  if (st.skyMat) st.skyMat.uniforms.uTime.value = st.t;
  if (st.coneMat) { st.coneMat.uniforms.uTime.value = st.t; st.coneMat.uniforms.uStrength.value = st.mode === 'hidden' ? 0.1 : (viewSize().w < viewSize().h ? 0.08 : 0.15); } // portrait detail: the camera sits inside the cone's spread, keep it faint
  if (st.cone) st.cone.visible = !lineup; // the lineup uses the per-pad cones
  if (st.bokehMat) {
    st.bokehMat.uniforms.uTime.value = st.t;
    const pr = R.renderer?.getPixelRatio ? R.renderer.getPixelRatio() : 1;
    st.bokehMat.uniforms.uPx.value = viewSize().h * pr / (2 * TAN);
    st.bokehMat.uniforms.uStrength.value = st.mode === 'hidden' ? 0.3 : 0.55;
  }
  for (const m of st.mist) m.material.uniforms.uTime.value = st.t;
  if (st.reflector?.visible && st.reflector.material.uniforms.uTime) st.reflector.material.uniforms.uTime.value = st.t;
  if (st.shaftMat) {
    st.shaftMat.uniforms.uTime.value = st.t;
    const tgt = lineup ? 0.2 : st.mode === 'hidden' ? 0.07 : 0.12;
    st.shaftMat.uniforms.uStrength.value += (tgt - st.shaftMat.uniforms.uStrength.value) * Math.min(1, dt * 2);
    for (let i = 0; i < st.shafts.length; i++) { const m = st.shafts[i]; m.rotation.z = m.userData.tilt + Math.sin(st.t * 0.11 + i * 1.9) * 0.14; }
  }
  for (const r of st.rings) r.mesh.rotation.z += r.speed * dt;
  if (st.orbit) { st.orbit.rotation.z += dt * 0.6; st.orbit.position.y = 1.0 + Math.sin(st.t * 0.8) * 0.15; }
  if (st.edgeMat) st.edgeMat.opacity = 0.75 + Math.sin(st.t * 2.2) * 0.2;
  if (st.underLight) st.underLight.intensity = 2.6 + Math.sin(st.t * 1.6) * 0.6;
  if (showcase.scene.fog) { const fd = lineup ? 0.03 : st.mode === 'hidden' ? 0.04 : 0.034; showcase.scene.fog.density += (fd - showcase.scene.fog.density) * Math.min(1, dt * 2); }
  // platform grows for team mode (turntable only)
  const tLive = liveCount(st.slots);
  const ps = lineup ? 1 : tLive >= 3 ? 1.75 : tLive === 2 ? 1.4 : 1;
  const cs = st.platform.scale.x + (ps - st.platform.scale.x) * Math.min(1, dt * 5);
  st.platform.scale.set(cs, 1, cs); st.cone.scale.set(cs, 1, cs);
  st.turntable.visible = st.mode !== 'hidden' && !lineup;
  st.lineGroup.visible = lineup;
  st.orbit.visible = st.mode !== 'hidden' && !lineup && tLive <= 1;
  // motes
  const mp = st.motes.pts.geometry.attributes.position.array, seeds = st.motes.seeds;
  for (let i = 0; i < seeds.length; i++) {
    mp[i * 3 + 1] += dt * (0.15 + seeds[i] * 0.45);
    mp[i * 3] += Math.sin(st.t * 0.6 + seeds[i] * 20) * dt * 0.05;
    if (mp[i * 3 + 1] > 6.5) mp[i * 3 + 1] = 0;
  }
  st.motes.pts.geometry.attributes.position.needsUpdate = true;
  // rotation: drag inertia, auto spin, gentle return to front when idle (turntable)
  if (!st.dragging) {
    if (!lineup) st.yaw += st.yawVel * dt;
    else { const f = focusedSlot(); if (f) f.yaw += st.yawVel * dt; }
    st.yawVel *= Math.exp(-dt * 3.5);
    if (st.spin && !lineup) st.yaw += dt * 0.35;
    else if (Math.abs(st.yawVel) < 0.05) {
      st.idleT += dt;
      if (st.idleT > 4) { const target = Math.round(st.yaw / (Math.PI * 2)) * Math.PI * 2; st.yaw += (target - st.yaw) * Math.min(1, dt * 1.5); }
    }
  }
  st.turntable.rotation.y = st.yaw;
  // turntable slots
  for (let i = st.slots.length - 1; i >= 0; i--) {
    const s = st.slots[i];
    if (!updateSlot(s, dt)) { disposeSlot(s); st.slots.splice(i, 1); continue; }
    if (s.leaving) s.holder.position.y = (1 - s.appear) * 0.6;
  }
  // lineup slots + pads
  for (let i = 0; i < st.pads.length; i++) st.pads[i].userData.has = false;
  const fSlot = focusedSlot();
  for (let i = st.line.length - 1; i >= 0; i--) {
    const s = st.line[i];
    if (!lineup && s.delay <= 0 && !s.leaving && s.appear >= 1) { st.pads[s.index].userData.has = true; continue; } // hidden: freeze, no work
    if (!updateSlot(s, dt)) { disposeSlot(s); st.line.splice(i, 1); continue; }
    if (!s.leaving) st.pads[s.index].userData.has = true;
    if (s.yaw && s !== fSlot && !st.dragging) s.yaw *= Math.exp(-dt * 1.2); // unfocused heroes turn back to the camera
    s.holder.rotation.y = s.baseYaw + s.yaw;
    if (s.leaving) s.holder.position.y = (s.index === 0 ? 0.28 : PAD_Y) + (1 - s.appear) * 0.6;
  }
  for (let i = 0; i < st.pads.length; i++) {
    const p = st.pads[i], u = p.userData;
    p.visible = u.has || u.k > 0.02;
    const tk = u.has ? (fSlot && fSlot.index === i ? 1 : 0.35) : 0;
    u.k += (tk - u.k) * Math.min(1, dt * 2.5);
    u.coneMat.uniforms.uStrength.value = u.k * u.k * 0.2; // soft light from above, never a solid tube over the hero
    u.coneMat.uniforms.uTime.value = st.t + i;
    if (u.top) { u.top.uniforms.uK.value = u.k + Math.sin(st.t * 2 + i) * 0.06; u.top.uniforms.uTime.value = st.t + i; }
  }
  // focus spotlight
  if (st.spot) {
    const want = lineup ? (fSlot ? 48 : 0) : st.mode === 'hidden' ? 0 : 26;
    st.spot.intensity += (want - st.spot.intensity) * Math.min(1, dt * 2.2);
    if (fSlot || !lineup) {
      if (fSlot) _v.copy(fSlot.holder.position); else _v.set(0, 0.9, 0);
      st.spot.target.position.lerp(_v, Math.min(1, dt * 2.5));
      _v.y += 7.2; _v.z += 2.4; _v.x += 0.5;
      st.spot.position.lerp(_v, Math.min(1, dt * 2.5));
    }
  }
  // key-light shadow follows what the camera looks at (render.js fits the shadow camera; high/ultra only)
  if (lineup && fSlot) { st.shadowFocus.copy(fSlot.holder.position); showcase.scene.userData.shadowExtent = 3.2; }
  else if (lineup) { st.shadowFocus.set(0, 0, -1.6); showcase.scene.userData.shadowExtent = 9.5; }
  else { st.shadowFocus.set(0, 0, 0); showcase.scene.userData.shadowExtent = tLive >= 2 ? 4.2 : 3; }
  // lineup shot director
  if (lineup) {
    if (st.intro.t >= 0) { st.intro.t += dt; if (st.intro.t > st.intro.dur) st.intro.t = -1; }
    st.shot.t += dt;
    if (st.shot.t >= st.shot.len && !st.dragging) nextShot();
    else if (!st.shot.wide && !lineSlotAt(st.shot.idx)) nextShot();
  }
  updateBursts(dt);
  if (lineup) frameLineup(dt); else frameCamera(dt, firstFrame);
  firstFrame = false;
  if (st.fill) { // soft camera-side fill keeps faces readable against the dramatic rims
    const cam = showcase.camera; getLook(cam, _look);
    st.fill.position.set(cam.position.x * 0.8 + 1.2, cam.position.y + 1.4, cam.position.z * 0.8 + 0.5); st.fill.target.position.copy(_look);
  }
  aimRig(dt);
  if (st.hazeMat) st.hazeMat.uniforms.uStrength.value = lineup ? 0.8 : 0.92;
}
// camera-relative light rig: key from camera-right/above/front, cyan rim from back-left, gold rim from back-right, so every
// framed hero (centre or a side pad, turntable at any yaw) gets the same sculpted three-point look with coloured edge light.
const _fw = new THREE.Vector3(), _rt = new THREE.Vector3(), _sub = new THREE.Vector3();
function aimRig(dt) {
  const cam = showcase.camera; if (!cam || !st.key) return;
  const lineup = st.view === 'lineup' && st.mode === 'home';
  const f = lineup ? focusedSlot() : null;
  if (f) _sub.copy(f.holder.position); else if (lineup) _sub.set(0, 0, -1.6); else _sub.set(0, 0, 0);
  _sub.y += 1;
  _fw.subVectors(_sub, cam.position); _fw.y = 0; if (_fw.lengthSq() < 1e-6) _fw.set(0, 0, -1); _fw.normalize();
  _rt.set(-_fw.z, 0, _fw.x); // camera right on the ground plane
  const k = st.rigInit ? 1 - Math.exp(-dt * 3) : 1; st.rigInit = true; // first call snaps, then eases
  const place = (L, a, b, up) => { _v.copy(_sub).addScaledVector(_fw, a).addScaledVector(_rt, b); _v.y += up; L.position.lerp(_v, k); L.target.position.lerp(_sub, k); };
  place(st.key, -5, 4, 6.5);
  if (st.halo && st.halo.material.map) { // halo behind the subject, fades in only when one hero is framed
    const want = qRank() >= 2 && st.mode !== 'hidden' && (lineup ? !!f : liveCount(st.slots) === 1) ? 1 : 0;
    st.haloK += (want - st.haloK) * (1 - Math.exp(-dt * 2.5));
    st.halo.visible = st.haloK > 0.01; st.halo.material.opacity = st.haloK * 0.32;
    const hh = f ? f.height : (st.slots.find(x => !x.leaving)?.height || 1.8);
    _v.copy(_sub).addScaledVector(_fw, 1.3); _v.y = (f ? f.holder.position.y : 0.28) + hh * 0.58;
    st.halo.position.lerp(_v, k); st.halo.scale.set(hh * 1.9, hh * 2.3, 1);
  }
  place(st.rimC, 4.5, -5, 2.6);
  if (st.rimG.visible) place(st.rimG, 3.8, 5, 1.8);
}
function easeOutBack(x) { const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2); }

// exposed for tests
export function _tick(dt) { update(dt); }
export function _state() { return st; }
