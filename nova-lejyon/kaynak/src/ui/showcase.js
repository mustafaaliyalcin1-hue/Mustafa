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
  detail: { land: { k: 0.7, u: 0.3, v: 0.47 }, port: { k: 0.42, u: 0.5, v: 0.7 } },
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

function init() {
  if (st.ready) return showcase;
  st.ready = true;
  if (!st.presetSet) st.preset = detectPreset();
  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(0x050a18, 0.045);
  const camera = new THREE.PerspectiveCamera(FOV, 16 / 9, 0.1, 200);
  camera.position.set(0, 1.4, 6);
  showcase.scene = scene; showcase.camera = camera;

  // --- sky dome (vertical gradient + soft cyan horizon glow + faint stars)
  const skyMat = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: { uTime: { value: 0 } },
    vertexShader: 'varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0); }',
    fragmentShader: `varying vec3 vP; uniform float uTime;
      float hash(vec3 p){ return fract(sin(dot(p, vec3(12.9898,78.233,37.719)))*43758.5453); }
      void main(){
        float y = vP.y;
        vec3 top = vec3(0.012,0.02,0.06), mid = vec3(0.02,0.06,0.14), hor = vec3(0.05,0.22,0.36);
        vec3 c = mix(mid, top, smoothstep(0.0, 0.7, y));
        c = mix(c, hor, exp(-abs(y - 0.02) * 9.0) * 0.85);
        c += vec3(0.25,0.12,0.02) * exp(-abs(y + 0.05) * 14.0) * 0.25 * (0.6 + 0.4 * sin(atan(vP.z, vP.x) * 3.0));
        vec3 q = floor(vP * 180.0); float s = step(0.996, hash(q)) * smoothstep(0.05, 0.5, y);
        c += s * (0.5 + 0.5 * sin(uTime * 2.0 + hash(q) * 30.0)) * 0.8;
        gl_FragColor = vec4(c, 1.0);
      }`,
  });
  const sky = new THREE.Mesh(new THREE.SphereGeometry(90, 32, 16), skyMat);
  scene.add(sky); st.skyMat = skyMat;

  // --- lights
  scene.add(new THREE.HemisphereLight(0x8fb8ff, 0x0b0f1e, 0.9));
  const key = new THREE.DirectionalLight(0xfff1dd, 2.2); key.position.set(3, 6, 5); scene.add(key);
  const rimC = new THREE.DirectionalLight(0x38e1ff, 2.4); rimC.position.set(-4, 3, -4); scene.add(rimC);
  const rimG = new THREE.DirectionalLight(0xffb347, 1.4); rimG.position.set(5, 2, -3); scene.add(rimG);
  const under = new THREE.PointLight(0x38e1ff, 6, 6, 2); under.position.set(0, 0.4, 0.6); scene.add(under);
  st.underLight = under;
  // one moving spotlight follows the lineup focus (always in the scene so shaders never recompile)
  const spot = new THREE.SpotLight(0xdff6ff, 0, 18, 0.42, 0.65, 2);
  spot.position.set(0, 8, 2); scene.add(spot); scene.add(spot.target); st.spot = spot;

  const stage = new THREE.Group(); scene.add(stage); st.stage = stage;

  // --- floor: big disc with radial glow + hex grid texture
  const floorTex = canvasTex(512, 512, (g, w, h) => {
    const grd = g.createRadialGradient(w / 2, h / 2, 10, w / 2, h / 2, w / 2);
    grd.addColorStop(0, 'rgba(40,120,170,0.9)'); grd.addColorStop(0.35, 'rgba(10,40,70,0.7)'); grd.addColorStop(1, 'rgba(3,6,14,0)');
    g.fillStyle = grd; g.fillRect(0, 0, w, h);
    g.strokeStyle = 'rgba(80,200,255,0.25)'; g.lineWidth = 1.2;
    const r = 16, dx = r * 1.5, dy = r * Math.sqrt(3);
    for (let x = 0, i = 0; x < w + r; x += dx, i++) for (let y = (i % 2) * dy / 2; y < h + r; y += dy) {
      const fall = 1 - Math.min(1, Math.hypot(x - w / 2, y - h / 2) / (w / 2));
      g.globalAlpha = fall * fall; g.beginPath();
      for (let k = 0; k < 6; k++) { const a = k * Math.PI / 3; g.lineTo(x + Math.cos(a) * r * 0.92, y + Math.sin(a) * r * 0.92); }
      g.closePath(); g.stroke();
    }
    g.globalAlpha = 1;
  });
  const floor = new THREE.Mesh(new THREE.CircleGeometry(14, 64),
    new THREE.MeshBasicMaterial({ map: floorTex, color: floorTex ? 0xffffff : 0x0a1a2e, transparent: true, depthWrite: false }));
  floor.rotation.x = -Math.PI / 2; floor.position.y = -0.02; stage.add(floor); st.floor = floor;

  // --- hex platform
  const plat = new THREE.Group(); stage.add(plat); st.platform = plat;
  const metal = new THREE.MeshStandardMaterial({ color: 0x111a2c, metalness: 0.85, roughness: 0.35, emissive: 0x020812 });
  const body = new THREE.Mesh(new THREE.CylinderGeometry(1.55, 1.75, 0.26, 6, 1), metal);
  body.position.y = 0.13; body.rotation.y = Math.PI / 6; plat.add(body);
  const top = new THREE.Mesh(new THREE.CylinderGeometry(1.42, 1.42, 0.02, 6, 1),
    new THREE.MeshStandardMaterial({ color: 0x1a2a44, metalness: 0.6, roughness: 0.25, emissive: 0x06223a, emissiveIntensity: 0.8 }));
  top.position.y = 0.27; top.rotation.y = Math.PI / 6; plat.add(top);
  const edgeMat = new THREE.MeshBasicMaterial({ color: 0x38e1ff, transparent: true, opacity: 0.95, blending: THREE.AdditiveBlending, depthWrite: false });
  const edge = new THREE.Mesh(new THREE.RingGeometry(1.44, 1.53, 6, 1), edgeMat);
  edge.rotation.x = -Math.PI / 2; edge.rotation.z = Math.PI / 6; edge.position.y = 0.285; plat.add(edge); st.edgeMat = edgeMat;
  const sideGlow = new THREE.Mesh(new THREE.CylinderGeometry(1.76, 1.76, 0.05, 6, 1, true),
    new THREE.MeshBasicMaterial({ color: 0x38e1ff, transparent: true, opacity: 0.6, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
  sideGlow.position.y = 0.03; sideGlow.rotation.y = Math.PI / 6; plat.add(sideGlow);

  // --- rotating rings (cyan solid, gold dashed, thin outer)
  const dashTex = canvasTex(512, 8, (g, w, h) => {
    g.clearRect(0, 0, w, h); g.fillStyle = '#fff';
    for (let x = 0; x < w; x += 32) g.fillRect(x, 0, 20, h);
  });
  if (dashTex) { dashTex.wrapS = THREE.RepeatWrapping; dashTex.repeat.set(4, 1); }
  const ringDefs = [
    { r0: 1.9, r1: 1.96, color: 0x38e1ff, speed: 0.25, y: 0.05, op: 0.8 },
    { r0: 2.15, r1: 2.25, color: 0xffc94a, speed: -0.15, y: 0.04, op: 0.85, dash: true },
    { r0: 2.7, r1: 2.72, color: 0x38e1ff, speed: 0.08, y: 0.03, op: 0.45 },
    { r0: 3.4, r1: 3.45, color: 0x4f7cff, speed: -0.05, y: 0.02, op: 0.3, dash: true },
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
  const orbit = new THREE.Mesh(new THREE.TorusGeometry(1.25, 0.012, 6, 96),
    new THREE.MeshBasicMaterial({ color: 0x38e1ff, transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false }));
  orbit.position.y = 1.0; orbit.rotation.x = Math.PI / 2 - 0.25; stage.add(orbit); st.orbit = orbit;

  // --- volumetric-looking light cone from above (fresnel-ish fade shader)
  const coneMat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false,
    uniforms: { uColor: { value: new THREE.Color(0x5fd8ff) }, uTime: { value: 0 }, uStrength: { value: 0.55 } },
    vertexShader: `varying vec2 vUv; varying vec3 vN; varying vec3 vV;
      void main(){ vUv = uv; vec4 mv = modelViewMatrix * vec4(position,1.0); vN = normalize(normalMatrix * normal); vV = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }`,
    fragmentShader: `varying vec2 vUv; varying vec3 vN; varying vec3 vV; uniform vec3 uColor; uniform float uTime; uniform float uStrength;
      void main(){ float f = abs(dot(normalize(vN), normalize(vV))); float edge = pow(f, 2.2);
        float h = vUv.y; float a = edge * (1.0 - h) * smoothstep(0.0, 0.25, h + 0.05) * uStrength;
        a *= 0.85 + 0.15 * sin(uTime * 1.7 + h * 12.0);
        gl_FragColor = vec4(uColor * a, a); }`,
  });
  const coneGeo = new THREE.CylinderGeometry(0.35, 2.1, 7, 40, 1, true);
  coneGeo.translate(0, 3.5, 0);
  const cone = new THREE.Mesh(coneGeo, coneMat); cone.position.y = 0.1; stage.add(cone);
  st.cone = cone; st.coneMat = coneMat; st.coneGeo = coneGeo;

  // --- rising motes (spread over the whole lineup area; cyan + some gold)
  const N = 420, mp = new Float32Array(N * 3), mc = new Float32Array(N * 3), seeds = new Float32Array(N);
  const cA = new THREE.Color(0x9be8ff), cB = new THREE.Color(0xffd27a);
  for (let i = 0; i < N; i++) {
    const inner = i < 200;
    const a = Math.random() * Math.PI * 2, r = 0.4 + Math.random() * 4.5;
    mp[i * 3] = inner ? Math.cos(a) * r : (Math.random() * 2 - 1) * 10;
    mp[i * 3 + 1] = Math.random() * 6.5;
    mp[i * 3 + 2] = inner ? Math.sin(a) * r : -7 + Math.random() * 11;
    seeds[i] = Math.random();
    const c = (i % 5 === 0) ? cB : cA; mc[i * 3] = c.r; mc[i * 3 + 1] = c.g; mc[i * 3 + 2] = c.b;
  }
  const mg = new THREE.BufferGeometry();
  mg.setAttribute('position', new THREE.BufferAttribute(mp, 3)); mg.setAttribute('color', new THREE.BufferAttribute(mc, 3));
  const dotTex = canvasTex(64, 64, (g, w) => {
    const grd = g.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2);
    grd.addColorStop(0, 'rgba(255,255,255,1)'); grd.addColorStop(0.3, 'rgba(200,240,255,0.7)'); grd.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = grd; g.fillRect(0, 0, w, w);
  });
  st.dotTex = dotTex;
  const motes = new THREE.Points(mg, new THREE.PointsMaterial({ size: 0.07, map: dotTex, color: 0xffffff, vertexColors: true, transparent: true, opacity: 0.85,
    blending: THREE.AdditiveBlending, depthWrite: false, sizeAttenuation: true }));
  motes.frustumCulled = false; stage.add(motes); st.motes = { pts: motes, seeds, n: N };

  // --- distant backdrop silhouettes (angular pylons) for depth
  const pylonMat = new THREE.MeshStandardMaterial({ color: 0x0b1324, metalness: 0.7, roughness: 0.5, emissive: 0x020610 });
  const stripMat = new THREE.MeshBasicMaterial({ color: 0x38e1ff, transparent: true, opacity: 0.7, blending: THREE.AdditiveBlending, depthWrite: false });
  const pylonGeo = new THREE.BoxGeometry(0.8, 1, 0.8), stripGeo = new THREE.BoxGeometry(0.06, 1, 0.82);
  for (let i = 0; i < 14; i++) {
    const a = -Math.PI * 0.95 + (i / 13) * Math.PI * 0.9 + (i % 2) * 0.05, r = 12 + (i % 3) * 2.5, hgt = 3 + ((i * 7) % 5) * 1.3;
    const p = new THREE.Mesh(pylonGeo, pylonMat); p.scale.set(1 + (i % 2) * 0.6, hgt, 1); p.position.set(Math.cos(a) * r, hgt / 2, Math.sin(a) * r);
    p.lookAt(0, hgt / 2, 0); stage.add(p);
    const s = new THREE.Mesh(stripGeo, stripMat); s.scale.y = hgt * 0.8; s.position.copy(p.position); s.position.y = hgt * 0.45; s.quaternion.copy(p.quaternion);
    s.translateZ(0.02); stage.add(s);
  }

  // --- big volumetric light shafts behind the lineup (additive soft quads)
  const shaftMat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false,
    uniforms: { uColor: { value: new THREE.Color(0x66c8ff) }, uTime: { value: 0 }, uStrength: { value: 0.0 } },
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
    fragmentShader: `varying vec2 vUv; uniform vec3 uColor; uniform float uTime; uniform float uStrength;
      void main(){
        float x = abs(vUv.x - 0.5) * 2.0;
        float edge = 1.0 - smoothstep(0.0, 1.0, x); edge *= edge;
        float fall = smoothstep(0.0, 0.3, vUv.y) * (0.25 + 0.75 * vUv.y);
        float flick = 0.78 + 0.22 * sin(uTime * 0.6 + vUv.y * 5.0 + vUv.x * 3.0);
        float a = edge * fall * flick * uStrength;
        gl_FragColor = vec4(uColor * a, a);
      }`,
  });
  st.shaftMat = shaftMat;
  const shaftGeo = new THREE.PlaneGeometry(1, 1); shaftGeo.translate(0, 0.5, 0);
  const shaftDefs = [[-6.5, -7, 4.2, 20, -0.42], [-1.2, -8, 3.2, 22, -0.3], [4.5, -7.5, 4.8, 21, -0.36], [9, -6, 2.6, 18, -0.5]];
  for (const [x, z, w, hh, tilt] of shaftDefs) {
    const m = new THREE.Mesh(shaftGeo, shaftMat);
    m.scale.set(w, hh, 1); m.position.set(x, -1, z); m.rotation.z = tilt;
    stage.add(m); st.shafts.push(m);
  }

  // --- turntable that holds the heroes (rotated by drag / spin)
  const turntable = new THREE.Group(); turntable.position.y = 0.28; stage.add(turntable); st.turntable = turntable;

  // --- lineup pads (static, reused; slot holders go into lineGroup)
  const lineGroup = new THREE.Group(); stage.add(lineGroup); st.lineGroup = lineGroup; lineGroup.visible = false;
  const padGeo = new THREE.CylinderGeometry(0.82, 0.95, PAD_Y, 6, 1);
  const padRing = new THREE.RingGeometry(0.78, 0.86, 6, 1);
  for (let i = 0; i < LINE_POS.length; i++) {
    const [x, z] = LINE_POS[i];
    const pad = new THREE.Group(); pad.position.set(x, 0, z); pad.visible = false;
    const featured = i >= 3;
    if (i > 0) { // centre hero uses the big platform
      const b = new THREE.Mesh(padGeo, metal); b.position.y = PAD_Y / 2; b.rotation.y = Math.PI / 6; pad.add(b);
      const rm = new THREE.MeshBasicMaterial({ color: featured ? 0xffc94a : 0x38e1ff, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false });
      const r = new THREE.Mesh(padRing, rm); r.rotation.x = -Math.PI / 2; r.rotation.z = Math.PI / 6; r.position.y = PAD_Y + 0.005; pad.add(r);
      pad.userData.ring = rm;
    }
    const cm = coneMat.clone(); cm.uniforms.uColor.value = new THREE.Color(featured ? 0xffc46a : 0x5fd8ff); cm.uniforms.uStrength.value = 0;
    const c = new THREE.Mesh(coneGeo, cm); c.position.y = 0.05; c.scale.set(0.62, 1.05, 0.62); pad.add(c);
    pad.userData.coneMat = cm; pad.userData.k = 0;
    lineGroup.add(pad); st.pads.push(pad);
  }

  st.frameUnsub = onFrame(update);
  attachDrag();
  syncReflector();
  return showcase;
}

// ---------------------------------------------------------------- reflective floor (high/ultra, browser only)
const REFLECT_SHADER = {
  name: 'NLFloorReflect',
  uniforms: { color: { value: null }, tDiffuse: { value: null }, textureMatrix: { value: null }, uStrength: { value: 0.55 } },
  vertexShader: `uniform mat4 textureMatrix; varying vec4 vUv; varying vec2 vPos;
    #include <common>
    #include <logdepthbuf_pars_vertex>
    void main(){ vUv = textureMatrix * vec4(position, 1.0); vPos = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      #include <logdepthbuf_vertex>
    }`,
  fragmentShader: `uniform vec3 color; uniform sampler2D tDiffuse; uniform float uStrength; varying vec4 vUv; varying vec2 vPos;
    #include <logdepthbuf_pars_fragment>
    void main(){
      #include <logdepthbuf_fragment>
      vec4 base = texture2DProj(tDiffuse, vUv);
      float r = length(vPos) / 14.0;
      float fade = 1.0 - smoothstep(0.25, 1.0, r);
      vec3 c = base.rgb * color * fade * uStrength;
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
      const rf = new Reflector(new THREE.CircleGeometry(14, 48), { textureWidth: Math.round(w * dpr * sc), textureHeight: Math.round(h * dpr * sc), color: 0x8fb4d8,
        multisample: 0, clipBias: 0.003, shader: REFLECT_SHADER });
      rf.material.transparent = true; rf.material.blending = THREE.AdditiveBlending; rf.material.depthWrite = false;
      rf.rotation.x = -Math.PI / 2; rf.position.y = -0.012; rf.renderOrder = 1;
      st.stage.add(rf); st.reflector = rf; st.reflScale = sc;
    } catch (e) { console.warn('[showcase] reflector', e); st.reflector = null; }
  }
  if (st.reflector) {
    st.reflector.visible = wantReflector();
    if (st.reflector.visible) resizeReflector();
  }
  if (st.floor) st.floor.material.opacity = st.reflector?.visible ? 0.62 : 1;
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
  if ((force || R.scene !== showcase.scene) && R.renderer) show(showcase.scene, showcase.camera, { bloom: { strength: 0.75, radius: 0.55, threshold: 0.72 } });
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
  _pillarGeo = _pillarGeo || new THREE.CylinderGeometry(0.55, 0.75, 3.2, 24, 1, true);
  const ring = new THREE.Mesh(_ringGeo, new THREE.MeshBasicMaterial({ color: 0x9ff0ff, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
  ring.rotation.x = -Math.PI / 2;
  const pillar = new THREE.Mesh(_pillarGeo,
    new THREE.MeshBasicMaterial({ color: 0x5fd8ff, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
  pillar.position.y = 1.6;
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
  st.bursts.push({ grp, ring, pillar, sparks, vel, t: -delay, life: 0.9, power });
}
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
    b.pillar.material.opacity = Math.sin(Math.min(1, k * 2.2) * Math.PI) * 0.7; b.pillar.scale.set(1 - k * 0.6, 1 + k * 0.5, 1 - k * 0.6);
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
  cam.position.set(sway, st.cam.cy + 0.35 + Math.sin(st.t * 0.3) * 0.04, st.cam.d);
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
    outPos.set(fx + Math.sin(orb) * d, cy + 0.25 + Math.sin(st.t * 0.2) * 0.08, fz + Math.cos(orb) * d);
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
  if (st.coneMat) { st.coneMat.uniforms.uTime.value = st.t; st.coneMat.uniforms.uStrength.value = st.mode === 'hidden' ? 0.3 : lineup ? 0.3 : 0.55; }
  if (st.shaftMat) {
    st.shaftMat.uniforms.uTime.value = st.t;
    const tgt = lineup ? 0.16 : st.mode === 'hidden' ? 0.05 : 0.08;
    st.shaftMat.uniforms.uStrength.value += (tgt - st.shaftMat.uniforms.uStrength.value) * Math.min(1, dt * 2);
  }
  for (const r of st.rings) r.mesh.rotation.z += r.speed * dt;
  if (st.orbit) { st.orbit.rotation.z += dt * 0.6; st.orbit.position.y = 1.0 + Math.sin(st.t * 0.8) * 0.15; }
  if (st.edgeMat) st.edgeMat.opacity = 0.75 + Math.sin(st.t * 2.2) * 0.2;
  if (st.underLight) st.underLight.intensity = 5 + Math.sin(st.t * 1.6) * 1.2;
  if (showcase.scene.fog) { const fd = lineup ? 0.028 : 0.045; showcase.scene.fog.density += (fd - showcase.scene.fog.density) * Math.min(1, dt * 2); }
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
    u.coneMat.uniforms.uStrength.value = u.k * 0.75 * (i === 0 ? 1.1 : 1);
    u.coneMat.uniforms.uTime.value = st.t + i;
    if (u.ring) u.ring.opacity = 0.35 + u.k * 0.6 + Math.sin(st.t * 2 + i) * 0.08;
  }
  // focus spotlight
  if (st.spot) {
    const want = lineup && fSlot ? 60 : 0;
    st.spot.intensity += (want - st.spot.intensity) * Math.min(1, dt * 2.2);
    if (fSlot) {
      _v.copy(fSlot.holder.position);
      st.spot.target.position.lerp(_v, Math.min(1, dt * 2.5));
      _v.y += 7.5; _v.z += 2.2;
      st.spot.position.lerp(_v, Math.min(1, dt * 2.5));
    }
  }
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
}
function easeOutBack(x) { const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2); }

// exposed for tests
export function _tick(dt) { update(dt); }
export function _state() { return st; }
