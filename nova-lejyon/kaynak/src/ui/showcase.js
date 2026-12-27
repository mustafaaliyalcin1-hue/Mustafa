// NOVA LEJYON — menu 3D showcase scene (agent ui-shell).
// showcase = { init(), setHero(id, costumeId), setTeam(ids), spin(bool), setMode('home'|'detail'|'hidden'), show(), scene, camera }
// - Dark stylized stage: gradient sky dome, glowing hex platform with rotating rings, volumetric-looking light cone, rising motes.
// - Heroes built with buildHero + createAnimator; swaps play a burst and dispose the old rigs.
// - Drag to rotate: pointer drags that start on the WebGL canvas, on an empty screen background (div.nl-screen itself)
//   or on any element with class `nl-drag` rotate the heroes.
// - Node-safe: nothing touches DOM/WebGL at import time; init() works headless (no canvas textures in Node).
import * as THREE from 'three';
import { R, show, onFrame } from '../core/render.js';
import * as HM from '../models/humanoid.js';
import * as AN from '../models/animator.js';
import * as HD from '../data/heroes.js';
import { getS } from '../core/save.js';

const hasDOM = () => typeof document !== 'undefined';
const FOV = 34;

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

const st = {
  ready: false, mode: 'home', spin: false, team: [], single: null, // single: {id, costume}
  slots: [],            // [{ rig, anim, holder, id, costume, appear:0..1, leaving:bool }]
  yaw: 0, yawVel: 0, dragging: false, lastX: 0, idleT: 0,
  cam: { d: 6, cy: 1, fo: 0, k: 0.6 }, // smoothed camera params
  bursts: [], rings: [], motes: null, cone: null, platform: null, floor: null, stage: null, turntable: null,
  frameUnsub: null, t: 0, wantTeam: false,
};

export const showcase = {
  scene: null, camera: null,
  init, setHero, setTeam, spin, setMode, show: activate,
  get mode() { return st.mode; },
  /** ids currently displayed */
  get heroes() { return st.slots.filter(s => !s.leaving).map(s => s.id); },
};

function init() {
  if (st.ready) return showcase;
  st.ready = true;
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
  const body = new THREE.Mesh(new THREE.CylinderGeometry(1.55, 1.75, 0.26, 6, 1),
    new THREE.MeshStandardMaterial({ color: 0x111a2c, metalness: 0.85, roughness: 0.35, emissive: 0x020812 }));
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
  st.cone = cone; st.coneMat = coneMat;

  // --- rising motes
  const N = 260, mp = new Float32Array(N * 3), seeds = new Float32Array(N);
  for (let i = 0; i < N; i++) {
    const a = Math.random() * Math.PI * 2, r = 0.4 + Math.random() * 4.5;
    mp[i * 3] = Math.cos(a) * r; mp[i * 3 + 1] = Math.random() * 6; mp[i * 3 + 2] = Math.sin(a) * r; seeds[i] = Math.random();
  }
  const mg = new THREE.BufferGeometry(); mg.setAttribute('position', new THREE.BufferAttribute(mp, 3));
  const dotTex = canvasTex(64, 64, (g, w) => {
    const grd = g.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2);
    grd.addColorStop(0, 'rgba(255,255,255,1)'); grd.addColorStop(0.3, 'rgba(160,230,255,0.7)'); grd.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = grd; g.fillRect(0, 0, w, w);
  });
  st.dotTex = dotTex;
  const motes = new THREE.Points(mg, new THREE.PointsMaterial({ size: 0.07, map: dotTex, color: 0x9be8ff, transparent: true, opacity: 0.85,
    blending: THREE.AdditiveBlending, depthWrite: false, sizeAttenuation: true }));
  motes.frustumCulled = false; stage.add(motes); st.motes = { pts: motes, seeds };

  // --- distant backdrop silhouettes (angular pylons) for depth
  const pylonMat = new THREE.MeshStandardMaterial({ color: 0x0b1324, metalness: 0.7, roughness: 0.5, emissive: 0x020610 });
  const stripMat = new THREE.MeshBasicMaterial({ color: 0x38e1ff, transparent: true, opacity: 0.7, blending: THREE.AdditiveBlending, depthWrite: false });
  const pylonGeo = new THREE.BoxGeometry(0.8, 1, 0.8), stripGeo = new THREE.BoxGeometry(0.06, 1, 0.82);
  for (let i = 0; i < 14; i++) {
    const a = -Math.PI * 0.95 + (i / 13) * Math.PI * 0.9 + (i % 2) * 0.05, r = 11 + (i % 3) * 2.5, hgt = 3 + ((i * 7) % 5) * 1.3;
    const p = new THREE.Mesh(pylonGeo, pylonMat); p.scale.set(1 + (i % 2) * 0.6, hgt, 1); p.position.set(Math.cos(a) * r, hgt / 2, Math.sin(a) * r);
    p.lookAt(0, hgt / 2, 0); stage.add(p);
    const s = new THREE.Mesh(stripGeo, stripMat); s.scale.y = hgt * 0.8; s.position.copy(p.position); s.position.y = hgt * 0.45; s.quaternion.copy(p.quaternion);
    s.translateZ(0.02); stage.add(s);
  }

  // --- turntable that holds the heroes (rotated by drag / spin)
  const turntable = new THREE.Group(); turntable.position.y = 0.28; stage.add(turntable); st.turntable = turntable;

  st.frameUnsub = onFrame(update);
  attachDrag();
  return showcase;
}

// ---------------------------------------------------------------- hero rigs
function heroDefOf(id) { return HD.HERO?.[id] || HD.heroDef?.(id) || null; }

function buildRig(id, costumeId) {
  const def = heroDefOf(id);
  if (!def || typeof HM.buildHero !== 'function') return null;
  let rig = null;
  try { rig = HM.buildHero(def, costumeId || 'base'); } catch (e) { console.warn('[showcase] buildHero failed', id, e); return null; }
  if (!rig?.root) return null;
  const cos = def.costumes?.find(c => c.id === costumeId);
  let anim = null;
  try { anim = typeof AN.createAnimator === 'function' ? AN.createAnimator(rig, cos?.anim || def.anim || 'brawler') : null; } catch (e) { console.warn('[showcase] animator failed', e); }
  return { rig, anim, def };
}

function displayScale(h) { const H = h || 1.8; const disp = 1.8 + (H - 1.8) * 0.45; return disp / H; }

function makeSlot(id, costume, index, count) {
  const built = buildRig(id, costume);
  const holder = new THREE.Group();
  const slot = { id, costume, holder, rig: built?.rig || null, anim: built?.anim || null, appear: 0, leaving: false, index, count, height: 1.8, delay: index * 0.12 };
  if (slot.rig) {
    const s = displayScale(slot.rig.height);
    slot.height = (slot.rig.height || 1.8) * s;
    slot.rig.root.scale.setScalar(s);
    holder.add(slot.rig.root);
    try { slot.anim?.play(index === 0 ? 'intro' : 'switch_in', { onEnd: () => slot.anim?.play('idle', { loop: true }) }); }
    catch { try { slot.anim?.play('idle', { loop: true }); } catch {} }
  } else {
    // placeholder silhouette when model modules are missing
    const m = new THREE.Mesh(new THREE.CapsuleGeometry(0.32, 1.1, 4, 12), new THREE.MeshStandardMaterial({ color: 0x1b2b48, emissive: 0x0a2a44, metalness: 0.5, roughness: 0.4 }));
    m.position.y = 0.88; holder.add(m); slot.placeholder = m;
  }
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
  try { slot.anim?.dispose?.(); } catch {}
  try { slot.rig?.dispose?.(); } catch (e) { console.warn('[showcase] dispose', e); }
  if (slot.placeholder) { slot.placeholder.geometry.dispose(); slot.placeholder.material.dispose(); }
  slot.holder.parent?.remove(slot.holder);
}

function setSlots(list) {
  init();
  const same = list.length === st.slots.filter(s => !s.leaving).length &&
    list.every((e, i) => { const s = st.slots.filter(x => !x.leaving)[i]; return s && s.id === e.id && s.costume === e.costume; });
  if (same) return;
  for (const s of st.slots) if (!s.leaving) { s.leaving = true; try { s.anim?.play('dodge'); } catch {} }
  const fresh = list.map((e, i) => makeSlot(e.id, e.costume, i, list.length));
  st.slots.push(...fresh);
  for (const s of fresh) burst(s.holder.position, s.index === 0 ? 1 : 0.7, s.delay);
  st.yawVel += 3.5; // little whirl on swap
}

function costumeOf(id) {
  try { return getS()?.heroes?.[id]?.costume || 'base'; } catch { return 'base'; }
}

function setHero(id, costumeId) {
  st.wantTeam = false;
  st.single = id ? { id, costume: costumeId || costumeOf(id) } : null;
  setSlots(st.single ? [st.single] : []);
  return showcase;
}
function setTeam(ids) {
  st.wantTeam = true;
  st.team = (ids || []).filter(Boolean).slice(0, 3);
  setSlots(st.team.map(id => ({ id, costume: costumeOf(id) })));
  return showcase;
}
function spin(on) { st.spin = !!on; return showcase; }
function setMode(m) {
  init();
  st.mode = LAYOUT[m] ? m : 'home';
  activate();
  return showcase;
}
function activate(force) {
  init();
  if ((force || R.scene !== showcase.scene) && R.renderer) show(showcase.scene, showcase.camera, { bloom: { strength: 0.75, radius: 0.55, threshold: 0.72 } });
  else if (!R.renderer) { R.scene = showcase.scene; R.camera = showcase.camera; }
  return showcase;
}

// ---------------------------------------------------------------- swap burst fx
const burstGeoRing = () => new THREE.RingGeometry(0.85, 1, 48, 1);
function burst(pos, power = 1, delay = 0) {
  if (!st.stage) return;
  const ring = new THREE.Mesh(burstGeoRing(), new THREE.MeshBasicMaterial({ color: 0x9ff0ff, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
  ring.rotation.x = -Math.PI / 2;
  const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.75, 3.2, 24, 1, true),
    new THREE.MeshBasicMaterial({ color: 0x5fd8ff, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
  pillar.position.y = 1.6;
  const n = 70, arr = new Float32Array(n * 3), vel = new Float32Array(n * 3);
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
  grp.position.copy(pos); grp.position.y += 0.28;
  st.turntable.add(grp);
  st.bursts.push({ grp, ring, pillar, sparks, vel, t: -delay, life: 0.9, power });
}
function updateBursts(dt) {
  for (let i = st.bursts.length - 1; i >= 0; i--) {
    const b = st.bursts[i]; b.t += dt;
    if (b.t < 0) continue;
    const k = b.t / b.life;
    if (k >= 1) {
      b.grp.parent?.remove(b.grp);
      for (const o of [b.ring, b.pillar, b.sparks]) { o.geometry.dispose(); o.material.dispose(); }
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

// ---------------------------------------------------------------- drag to rotate
function attachDrag() {
  if (typeof window === 'undefined') return;
  const canStart = (t) => {
    if (!t || !(t instanceof Element)) return false;
    if (t.id === 'gl' || t.tagName === 'CANVAS') return true;
    if (t.classList.contains('nl-screen')) return true;
    return !!t.closest('.nl-drag') && !t.closest('button,a,input,select,textarea,label,.nl-btn,.nl-card,.nl-panel,.nl-scroll');
  };
  window.addEventListener('pointerdown', (e) => {
    if (R.scene !== showcase.scene || st.mode === 'hidden' || !canStart(e.target)) return;
    st.dragging = true; st.lastX = e.clientX; st.dragId = e.pointerId; st.idleT = 0;
  }, { passive: true });
  window.addEventListener('pointermove', (e) => {
    if (!st.dragging || e.pointerId !== st.dragId) return;
    const dx = e.clientX - st.lastX; st.lastX = e.clientX;
    const rot = dx * 0.011; st.yaw += rot; st.yawVel = rot / 0.016 * 0.6;
  }, { passive: true });
  const end = (e) => { if (e.pointerId === st.dragId) st.dragging = false; };
  window.addEventListener('pointerup', end, { passive: true });
  window.addEventListener('pointercancel', end, { passive: true });
}

// ---------------------------------------------------------------- per-frame
function viewSize() {
  if (typeof window !== 'undefined') return { w: window.innerWidth || 1, h: window.innerHeight || 1 };
  return { w: 1280, h: 720 };
}

function frameCamera(dt, snap) {
  const cam = showcase.camera; const { w, h } = viewSize(); const aspect = w / h;
  const portrait = aspect < 1;
  const L = (LAYOUT[st.mode] || LAYOUT.home)[portrait ? 'port' : 'land'];
  const live = st.slots.filter(s => !s.leaving);
  const H = Math.max(1.8, ...live.map(s => s.height)) + 0.35;
  const W = live.length >= 3 ? 4.0 : live.length === 2 ? 2.9 : 1.6;
  const tan = Math.tan(THREE.MathUtils.degToRad(FOV / 2));
  let k = L.k; if (st.mode === 'hidden') k *= 0.8;
  const viewH = H / k;
  let d = viewH / (2 * tan);
  const kx = portrait ? 0.92 : (st.mode === 'detail' ? 0.45 : 0.5); // width fraction allowed
  d = Math.max(d, (W / kx) / (2 * tan * aspect));
  const viewHd = 2 * tan * d;
  const cy = H * 0.45 - (L.v - 0.5) * viewHd;
  const fo = (0.5 - L.u) * cam.getFilmWidth() * 2 * tan * aspect; // shift frustum so the hero lands at screen x = u
  const a = snap ? 1 : 1 - Math.exp(-dt * 4);
  st.cam.d += (d - st.cam.d) * a; st.cam.cy += (cy - st.cam.cy) * a; st.cam.fo += (fo - st.cam.fo) * a;
  const sway = st.mode === 'hidden' ? Math.sin(st.t * 0.15) * 1.4 : Math.sin(st.t * 0.25) * 0.12;
  cam.position.set(sway, st.cam.cy + 0.35 + Math.sin(st.t * 0.3) * 0.04, st.cam.d);
  cam.lookAt(sway * 0.3, st.cam.cy, 0);
  if (Math.abs(cam.aspect - aspect) > 1e-4) cam.aspect = aspect;
  cam.filmOffset = st.cam.fo; cam.updateProjectionMatrix();
}

let firstFrame = true;
function update(dt, t) {
  if (R.scene !== showcase.scene && R.renderer) return; // not on screen → no work
  st.t += dt;
  if (st.skyMat) st.skyMat.uniforms.uTime.value = st.t;
  if (st.coneMat) { st.coneMat.uniforms.uTime.value = st.t; st.coneMat.uniforms.uStrength.value = st.mode === 'hidden' ? 0.3 : 0.55; }
  for (const r of st.rings) r.mesh.rotation.z += r.speed * dt;
  if (st.orbit) { st.orbit.rotation.z += dt * 0.6; st.orbit.position.y = 1.0 + Math.sin(st.t * 0.8) * 0.15; }
  if (st.edgeMat) st.edgeMat.opacity = 0.75 + Math.sin(st.t * 2.2) * 0.2;
  if (st.underLight) st.underLight.intensity = 5 + Math.sin(st.t * 1.6) * 1.2;
  // platform grows for team mode
  const live = st.slots.filter(s => !s.leaving);
  const ps = live.length >= 3 ? 1.75 : live.length === 2 ? 1.4 : 1;
  const cs = st.platform.scale.x + (ps - st.platform.scale.x) * Math.min(1, dt * 5);
  st.platform.scale.set(cs, 1, cs); st.cone.scale.set(cs, 1, cs);
  st.turntable.visible = st.mode !== 'hidden'; st.orbit.visible = st.mode !== 'hidden' && live.length <= 1;
  // motes
  const mp = st.motes.pts.geometry.attributes.position.array, seeds = st.motes.seeds;
  for (let i = 0; i < seeds.length; i++) {
    mp[i * 3 + 1] += dt * (0.15 + seeds[i] * 0.45);
    mp[i * 3] += Math.sin(st.t * 0.6 + seeds[i] * 20) * dt * 0.05;
    if (mp[i * 3 + 1] > 6) mp[i * 3 + 1] = 0;
  }
  st.motes.pts.geometry.attributes.position.needsUpdate = true;
  // rotation: drag inertia, auto spin, gentle return to front when idle
  if (!st.dragging) {
    st.yaw += st.yawVel * dt; st.yawVel *= Math.exp(-dt * 3.5);
    if (st.spin) st.yaw += dt * 0.35;
    else if (Math.abs(st.yawVel) < 0.05) {
      st.idleT += dt;
      if (st.idleT > 4) { const target = Math.round(st.yaw / (Math.PI * 2)) * Math.PI * 2; st.yaw += (target - st.yaw) * Math.min(1, dt * 1.5); }
    }
  }
  st.turntable.rotation.y = st.yaw;
  // slots: appear / leave scale animation, animator update
  for (let i = st.slots.length - 1; i >= 0; i--) {
    const s = st.slots[i];
    if (s.delay > 0) { s.delay -= dt; continue; }
    if (s.leaving) {
      s.appear -= dt * 4.5;
      if (s.appear <= 0) { disposeSlot(s); st.slots.splice(i, 1); continue; }
    } else s.appear = Math.min(1, s.appear + dt * 3.2);
    const e = s.leaving ? s.appear : easeOutBack(s.appear);
    s.holder.scale.setScalar(Math.max(0.001, e));
    if (s.leaving) s.holder.position.y = (1 - s.appear) * 0.6;
    try { s.anim?.update(dt); } catch (err) { console.warn('[showcase] anim', err); s.anim = null; }
    if (!s.anim && s.rig?.updaters) for (const u of s.rig.updaters) { try { u(dt, st.t); } catch {} }
    if (s.placeholder) s.placeholder.position.y = 0.88 + Math.sin(st.t * 2) * 0.03;
  }
  updateBursts(dt);
  frameCamera(dt, firstFrame); firstFrame = false;
}
function easeOutBack(x) { const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2); }

// exposed for tests
export function _tick(dt) { update(dt, st.t + dt); }
