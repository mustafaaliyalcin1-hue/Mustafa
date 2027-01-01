// Procedural hero figure (v2, model-core-v2): anatomical tube meshes generated from radius profiles with muscle bumps,
// sculpted head, segmented fingers, conforming suit panels, generated detail maps (textures.js via materials.js), LOD.
// Exports: buildHero(heroDef, costumeId='base', {quality}) → Rig, buildFromSpec(spec, {quality}) → Rig,
//          mergeSpec(base, costumeModel) → ModelSpec, BODY_TYPES, QUALITIES, resolveQuality, triCount(root), ready (Promise).
//
// Rig layout (see CONTRACT.md):
//   root (feet at y=0, facing +Z) → scaler (uniform scale = spec.height / natural height) → hips → spine → chest → neck → head
//   chest → shL/shR → [mirror node] → armL/armR → elL/elR → handL/handR (→ weaponL/weaponR)
//   hips → [mirror node] → legL/legR → knL/knR → footL/footR
// Pivot convention (contract): positive X on arm/leg pivots swings the limb FORWARD (+Z), positive X on elbows bends the
// forearm forward, NEGATIVE X on knees bends the shin backward. three.js' native rotation goes the other way for a limb
// hanging down, so the upper arm / thigh pivots sit under a mirror node (scale.z = -1) and elbow / knee pivots mirror back
// (scale.z = -1 on elL/elR/knL/knR). Result: only armL/armR/legL/legR have a mirrored local frame (local +Z = world back);
// shoulders, elbows/forearms, hands, knees/shins, feet, weapons and the whole torso/head use the normal frame
// (+Y up, +Z forward, +X = the hero's left). Spine/chest/neck/head: positive X leans forward.
// All bone-local sizes are in "reference units" (the unscaled ~1.85 m figure); see rig.dims for useful measurements
// (rig.dims.face holds eye/mouth/nose anchors in head-bone space for face.js).
//
// Quality / LOD: opts.quality ('low'|'medium'|'high'|'ultra', default globalThis.__NL_QUALITY || 'high').
//   low ≈ 4-6k tris (mitten hands, no detail maps), medium ≈ 12-15k (2-segment fingers, color+normal maps),
//   high ≈ 22-28k body tris (3-segment fingers + thumb, roughness maps, clearcoat eyes/visors).
// Realistic body (stage 2, BODY_BRIEF.md): every body type but robot renders ONE THREE.SkinnedMesh made in Blender
//   (bodymesh.js + bodydata.js; LODs low ≈4.1k / medium ≈9.5k / high ≈16.4k tris, 4 material groups suit/skin/sec/sole)
//   instead of the procedural tubes. A THREE.Bone sits under every pivot (bound in the manifest's A-pose), so the animator
//   drives it unchanged. rig.skinned / rig.skin / rig.bodyProbe(pivot) / rig.hideSkinPart(pivot); rig.dims.face and
//   rig.headShape come from the Blender head, rig.dims.headR is the effective (smaller) head radius, rig.dims.headWarp lets
//   parts conform head pieces. Procedural body on demand: opts.procedural, globalThis.__NL_PROC_BODY, or missing data.
// Integrations (all optional): face.js buildFace(rig, spec) → when it sets rig.faceRig, the built-in eyes/brows/mouth
// (rig.faceBasic) are removed; secondary.js addHair(rig, style, color) → replaces the built-in fallback hair;
// parts.js addPart(rig, part, colors) for every spec part (v2 part types are delegated by parts.js).
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { mat, glowMat, colorOf, shade, geo, starTexture, beginMatScope, endMatScope, resolveQuality as resolveQ, DEFAULTS, patchRimShader, RIM } from './materials.js';
import * as Parts from './parts.js';
import * as BM from './bodymesh.js';
// face.js / secondary.js are optional peers: loaded through a guarded dynamic import so a missing file never breaks the
// build or Node tests (esbuild bundles them when present; in the bundle they resolve on the first microtask).
let Face = {}, Sec = {};
/** Resolves once the optional peer modules (face.js, secondary.js) are loaded or known to be missing. */
export const ready = Promise.all([
  (async () => { try { Face = await import('./face.js'); } catch (e) { /* optional peer */ } })(),
  (async () => { try { Sec = await import('./secondary.js'); } catch (e) { /* optional peer */ } })(),
]);

// ---------------------------------------------------------------- body proportions (reference units ≈ meters)
const BASE = {
  thigh: 0.45, shin: 0.43, ankle: 0.075, hipDrop: 0.05, hipW: 0.098, pelvisW: 0.165, pelvisH: 0.12,
  spine: 0.14, chest: 0.32, chestW: 0.21, chestD: 0.14, waistW: 0.135, waistD: 0.095, belly: 0,
  shoulderW: 0.235, shoulderY: 0.285, delt: 0.072, traps: 1,
  ua: 0.30, fa: 0.27, armR: 0.054, foreR: 0.046, handS: 1,
  legR: 0.085, kneeR: 0.058, shinR: 0.062, ankleR: 0.042, footL: 0.26, footW: 0.052,
  neck: 0.068, neckR: 0.058, headR: 0.115, muscle: 1, hunch: 0, radius: 0.45, defHeight: 1.85,
};
const BODIES = {
  athletic: {},
  slim: { chestW: 0.18, chestD: 0.122, waistW: 0.118, waistD: 0.085, shoulderW: 0.2, delt: 0.058, traps: 0.6, armR: 0.044, foreR: 0.038,
    legR: 0.074, kneeR: 0.05, shinR: 0.053, ankleR: 0.037, pelvisW: 0.152, hipW: 0.09, neckR: 0.047, headR: 0.112, muscle: 0.45,
    ua: 0.30, fa: 0.27, thigh: 0.47, shin: 0.45, footW: 0.047, footL: 0.24, radius: 0.4, defHeight: 1.78 },
  heavy: { chestW: 0.25, chestD: 0.19, waistW: 0.205, waistD: 0.17, belly: 0.045, shoulderW: 0.27, delt: 0.082, traps: 1.2, armR: 0.066,
    foreR: 0.057, legR: 0.105, kneeR: 0.072, shinR: 0.074, ankleR: 0.05, pelvisW: 0.205, pelvisH: 0.14, hipW: 0.118, neckR: 0.062,
    headR: 0.118, muscle: 0.75, footW: 0.062, footL: 0.28, handS: 1.15, radius: 0.6, defHeight: 1.9 },
  brute: { chestW: 0.27, chestD: 0.185, waistW: 0.168, waistD: 0.125, shoulderW: 0.325, shoulderY: 0.29, delt: 0.11, traps: 1.8,
    armR: 0.088, foreR: 0.08, ua: 0.33, fa: 0.31, handS: 1.55, legR: 0.1, kneeR: 0.068, shinR: 0.074, ankleR: 0.05, pelvisW: 0.19,
    hipW: 0.11, neckR: 0.07, headR: 0.106, muscle: 1.65, footW: 0.064, footL: 0.29, radius: 0.65, defHeight: 2.2 },
  giant: { chestW: 0.255, chestD: 0.175, waistW: 0.17, waistD: 0.125, shoulderW: 0.29, delt: 0.092, traps: 1.4, armR: 0.07, foreR: 0.062,
    handS: 1.25, legR: 0.105, kneeR: 0.074, shinR: 0.078, ankleR: 0.054, pelvisW: 0.2, pelvisH: 0.135, hipW: 0.115, neckR: 0.064,
    headR: 0.112, muscle: 1.3, footW: 0.066, footL: 0.3, radius: 0.75, defHeight: 2.9 },
  cosmic: { chestW: 0.19, chestD: 0.128, waistW: 0.12, waistD: 0.088, shoulderW: 0.215, delt: 0.062, traps: 0.7, armR: 0.046, foreR: 0.04,
    ua: 0.33, fa: 0.3, thigh: 0.5, shin: 0.47, legR: 0.078, kneeR: 0.052, shinR: 0.056, ankleR: 0.038, pelvisW: 0.155, hipW: 0.092,
    neck: 0.09, neckR: 0.044, headR: 0.11, muscle: 0.5, footW: 0.048, radius: 0.45, defHeight: 2.0 },
  beast: { chestW: 0.25, chestD: 0.18, waistW: 0.15, waistD: 0.115, shoulderW: 0.29, delt: 0.095, traps: 2, armR: 0.074, foreR: 0.068,
    ua: 0.34, fa: 0.33, handS: 1.35, legR: 0.095, kneeR: 0.064, shinR: 0.066, ankleR: 0.046, pelvisW: 0.18, hipW: 0.105, neck: 0.07,
    neckR: 0.075, headR: 0.112, muscle: 1.35, hunch: 0.34, footW: 0.06, footL: 0.28, radius: 0.55, defHeight: 2.0 },
  robot: { chestW: 0.22, chestD: 0.15, waistW: 0.12, waistD: 0.1, shoulderW: 0.255, delt: 0.08, armR: 0.052, foreR: 0.05, handS: 1.1,
    legR: 0.08, kneeR: 0.06, shinR: 0.066, ankleR: 0.048, pelvisW: 0.17, neckR: 0.045, headR: 0.112, muscle: 0, footW: 0.058, footL: 0.27,
    radius: 0.55, defHeight: 1.95 },
};
export const BODY_TYPES = Object.keys(BODIES);
export const QUALITIES = ['low', 'medium', 'high'];
/** 'low' | 'medium' | 'high' from any quality value (default globalThis.__NL_QUALITY || 'high'; 'ultra' → 'high'). */
export const resolveQuality = (q) => resolveQ(q);

// Head size multiplier per body (heads read too small on the bulky silhouettes otherwise).
const HEAD_K = { athletic: 1.12, slim: 1.1, heavy: 1.12, brute: 1.17, giant: 1.15, cosmic: 1.1, beast: 1.12, robot: 1.1 };
// Head shape tuning per body (jaw width factor, chin forward, cheekbones, brow ridge).
const HEADP = {
  athletic: { jaw: 1, chin: 0.06, cheek: 0.035, brow: 0.035 }, slim: { jaw: 0.92, chin: 0.05, cheek: 0.04, brow: 0.025 },
  heavy: { jaw: 1.15, chin: 0.05, cheek: 0.03, brow: 0.035 }, brute: { jaw: 1.25, chin: 0.08, cheek: 0.04, brow: 0.06 },
  giant: { jaw: 1.15, chin: 0.07, cheek: 0.035, brow: 0.05 }, cosmic: { jaw: 0.9, chin: 0.04, cheek: 0.05, brow: 0.02 },
  beast: { jaw: 1.3, chin: 0.09, cheek: 0.05, brow: 0.09 }, robot: { jaw: 1, chin: 0, cheek: 0, brow: 0 },
};

// LOD: radial segments of limb tubes, ring density, cap rings, head sphere, sphere density, finger segments (0 = mitten).
const LOD = {
  low: { radial: 8, ring: 0.4, cap: 2, head: [14, 10], sph: 0.5, fseg: 0, fr: 0, torso: 12, rbox: false },
  medium: { radial: 14, ring: 0.7, cap: 3, head: [28, 20], sph: 0.8, fseg: 2, fr: 6, torso: 20, rbox: false },
  high: { radial: 22, ring: 1, cap: 3, head: [36, 26], sph: 1, fseg: 3, fr: 8, torso: 28, rbox: true },
};

// Head part types that replace the default hair (v1 + v2 lists).
const HEAD_COVER = new Set(['helmet_full', 'helmet_visor', 'helmet_wolf', 'helmet_samurai', 'mask_full', 'hood', 'hair_long', 'hair_spiky',
  'hair_bun', 'flame_head', 'crystal_head', 'helmet_knight', 'helmet_bug', 'helmet_tech_full', 'skull_helm', 'hood_tech', 'hat_wizard']);
// spec.surface → material kind of the main suit
const SURFACE = { fabric: 'suit', suit: 'suit', carbon: 'carbon', metal: 'metal', scales: 'scales', leather: 'leather', hex: 'armor', armor: 'armor' };

const DEFAULT_SPEC = { body: 'athletic', height: 1.85, colors: { primary: '#2d4a8a', secondary: '#c8d0dc', accent: '#ffc640', skin: '#d9a27c', glow: '#6ee8ff' }, parts: [] };

// ---------------------------------------------------------------- small math helpers
const TAU = Math.PI * 2;
const f3 = (v) => (Math.round(v * 1000) / 1000).toFixed(3);
const sstep = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
const fin = (v, d) => (Number.isFinite(v) ? v : d);

// ---------------------------------------------------------------- shared geometries
const sph = (w = 14, h = 10) => geo(`sph${w}x${h}`, () => new THREE.SphereGeometry(1, w, h));
const box = () => geo('box1', () => new THREE.BoxGeometry(1, 1, 1));
const rbox = () => geo('rbox1', () => new RoundedBoxGeometry(1, 1, 1, 2, 0.12));
const cyl = (n = 12) => geo(`cyl${n}`, () => new THREE.CylinderGeometry(1, 1, 1, n, 1));
const capHair = (w = 16, h = 8) => geo(`hairCap${w}x${h}`, () => new THREE.SphereGeometry(1, w, h, 0, Math.PI * 2, 0, Math.PI * 0.5));
const lidGeo = (w, h) => geo(`lid${w}x${h}`, () => new THREE.SphereGeometry(1, w, h, 0, Math.PI * 2, 0, Math.PI * 0.42));
const torus = (n = 16, r = 6) => geo(`tor${n}x${r}`, () => new THREE.TorusGeometry(1, 0.12, r, n));
const coneDown = (n = 6) => geo(`coneDown${n}`, () => { const g = new THREE.ConeGeometry(1, 1, n, 1); g.rotateX(Math.PI); g.translate(0, -0.5, 0); return g; });

/** Average normals of coincident vertices (UV seams, poles) so generated surfaces shade without visible seams. */
function smoothCoincident(g) {
  const p = g.attributes.position, n = g.attributes.normal;
  if (!p || !n) return g;
  const map = new Map();
  for (let i = 0; i < p.count; i++) {
    const k = Math.round(p.getX(i) * 1e5) + ',' + Math.round(p.getY(i) * 1e5) + ',' + Math.round(p.getZ(i) * 1e5);
    let l = map.get(k); if (!l) { l = []; map.set(k, l); } l.push(i);
  }
  const v = new THREE.Vector3();
  for (const l of map.values()) {
    if (l.length < 2) continue;
    v.set(0, 0, 0);
    for (const i of l) v.x += n.getX(i), v.y += n.getY(i), v.z += n.getZ(i);
    if (v.lengthSq() < 1e-12) continue;
    v.normalize();
    for (const i of l) n.setXYZ(i, v.x, v.y, v.z);
  }
  n.needsUpdate = true;
  return g;
}

/** Hermite spline through control rows [t, f, b, o, i] (column idx 1..4). */
function spline(ctrl, t, idx) {
  const n = ctrl.length;
  if (n === 1 || t <= ctrl[0][0]) return ctrl[0][idx];
  if (t >= ctrl[n - 1][0]) return ctrl[n - 1][idx];
  let k = 0; while (k < n - 2 && t > ctrl[k + 1][0]) k++;
  const p1 = ctrl[k], p2 = ctrl[k + 1], p0 = ctrl[k - 1] || p1, p3 = ctrl[k + 2] || p2;
  const h = Math.max(1e-6, p2[0] - p1[0]), u = (t - p1[0]) / h;
  const m1 = (p2[idx] - p0[idx]) / Math.max(1e-6, p2[0] - p0[0]) * h;
  const m2 = (p3[idx] - p1[idx]) / Math.max(1e-6, p3[0] - p1[0]) * h;
  const u2 = u * u, u3 = u2 * u;
  return (2 * u3 - 3 * u2 + 1) * p1[idx] + (u3 - 2 * u2 + u) * m1 + (-2 * u3 + 3 * u2) * p2[idx] + (u3 - u2) * m2;
}
/**
 * Tube surface radius at length fraction t (0 = top) and anatomical angle th (0 = front, +π/2 = outward/lateral, ±π = back,
 * -π/2 = inward/medial). Cross-section = 4-quadrant ellipse (front, back, out, in) + gaussian muscle bumps.
 * bump = [angle, t, angularWidth, lengthWidth, height, lengthWidthAbove?]
 */
function tubeR(T, t, th) {
  const s = Math.sin(th), c = Math.cos(th);
  const ax = Math.max(1e-4, spline(T.ctrl, t, s >= 0 ? 3 : 4)), az = Math.max(1e-4, spline(T.ctrl, t, c >= 0 ? 1 : 2));
  let r = 1 / Math.sqrt((s / ax) * (s / ax) + (c / az) * (c / az));
  for (const b of T.bumps) {
    let d = th - b[0]; d = Math.atan2(Math.sin(d), Math.cos(d));
    const l = (t < b[1] && b[5]) ? b[5] : b[3];
    const e = (d / b[2]) * (d / b[2]) + ((t - b[1]) / l) * ((t - b[1]) / l);
    if (e < 12) r += b[4] * Math.exp(-e);
  }
  if (T.fade) for (const f of T.fade) r *= 1 - f[2] * sstep(f[0], f[1], t); // overlap fade: tuck a segment end under its neighbour
  return Math.max(r, 0.002) + (T.inflate || 0);
}
/** Normalised tube description (also the geometry cache key). */
function T_(o) {
  return { len: o.len, radial: Math.max(3, o.radial | 0), rings: Math.max(2, o.rings | 0), ctrl: o.ctrl.map(r => (r.length >= 5 ? r : [r[0], r[1], r[2], r[3], r[3]])), bumps: o.bumps || [], fs: o.fs ?? 1, os: o.os ?? 1,
    capT: o.capT || 0, capB: o.capB || 0, capSeg: Math.max(1, o.capSeg || 3), inflate: o.inflate || 0, t0: o.t0 ?? 0, t1: o.t1 ?? 1,
    arc: o.arc || null, flatB: o.flatB ?? null, fade: o.fade && o.fade.length ? o.fade : null };
}
const tKey = (T) => JSON.stringify(T, (k, v) => (typeof v === 'number' ? Math.round(v * 1e4) / 1e4 : v));
/**
 * Build (cached) the tube mesh along -Y from y = -t0*len to -t1*len (+ rounded caps). fs/os = sign of local Z for "front" and of
 * local X for "outward" (mirrored limb frames). arc = [a0, a1] builds an open conforming panel patch instead (suit stripes).
 */
function tubeGeo(T) {
  return geo('tube:' + tKey(T), () => {
    const R = T.radial, len = T.len, arc = T.arc;
    const rows = [];
    const capT = arc ? 0 : T.capT, capB = arc ? 0 : T.capB, nc = T.capSeg;
    if (capT > 0) for (let j = 0; j < nc; j++) { const a = (Math.PI / 2) * (j / nc); rows.push({ y: -T.t0 * len + capT * Math.cos(a), t: T.t0, k: Math.sin(a) }); }
    for (let j = 0; j <= T.rings; j++) { const t = T.t0 + (T.t1 - T.t0) * j / T.rings; rows.push({ y: -t * len, t, k: 1 }); }
    if (capB > 0) for (let j = 1; j <= nc; j++) { const a = (Math.PI / 2) * (1 - j / nc); rows.push({ y: -T.t1 * len - capB * Math.cos(a), t: T.t1, k: Math.sin(a) }); }
    const cols = R + 1, pos = new Float32Array(rows.length * cols * 3), uv = new Float32Array(rows.length * cols * 2);
    let pi = 0, ui = 0;
    for (let j = 0; j < rows.length; j++) {
      const row = rows[j];
      for (let c = 0; c < cols; c++) {
        const th = arc ? arc[0] + (arc[1] - arc[0]) * c / R : Math.PI + TAU * c / R; // closed tubes start at the back (UV seam hidden)
        const r = tubeR(T, row.t, th) * row.k;
        let fr = Math.cos(th) * r;
        if (T.flatB != null && fr < -T.flatB) fr = -T.flatB;
        pos[pi++] = T.os * Math.sin(th) * r; pos[pi++] = row.y; pos[pi++] = T.fs * fr;
        uv[ui++] = c / R; uv[ui++] = 1 - j / Math.max(1, rows.length - 1);
      }
    }
    const idx = [], flip = T.fs * T.os < 0;
    for (let j = 0; j < rows.length - 1; j++) for (let c = 0; c < R; c++) {
      const a = j * cols + c, b = a + cols;
      if (!flip) idx.push(a, b, a + 1, a + 1, b, b + 1); else idx.push(a, a + 1, b, a + 1, b + 1, b);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    g.setIndex(idx);
    g.computeVertexNormals();
    return smoothCoincident(g);
  });
}
/** Point on a tube surface in the bone frame: [x, y, z] (+ off along the outward radial direction). */
function tubePt(T, t, th, off = 0, y0 = 0) {
  const r = tubeR(T, t, th) + off;
  return [T.os * Math.sin(th) * r, y0 - t * T.len, T.fs * Math.cos(th) * r];
}
const avgR = (T, t) => [(tubeR(T, t, Math.PI / 2) + tubeR(T, t, -Math.PI / 2)) / 2, (tubeR(T, t, 0) + tubeR(T, t, Math.PI)) / 2];

/** Light rounded segment along -Y (fingers): 6 profile points. */
function segGeo(len, r0, r1, radial) {
  return geo(`seg:${f3(len)}:${f3(r0 * 10)}:${f3(r1 * 10)}:${radial}`, () => {
    const pts = [[0, -len - r1 * 0.85], [r1 * 0.72, -len - r1 * 0.55], [r1, -len], [r0, 0], [r0 * 0.72, r0 * 0.55], [0, r0 * 0.85]];
    return smoothCoincident(new THREE.LatheGeometry(pts.map(([x, y]) => new THREE.Vector2(x, y)), radial));
  });
}

/** Sculpted head: unit direction → position (head-radius units, head center at origin). */
function headShape(x, y, z, P) {
  let X = x * 0.9, Y = y * 1.04, Z = z * 0.98;
  if (z < 0) { Z *= 1 + 0.07 * -z; Y += 0.04 * -z * Math.max(0, y); }                    // fuller occiput
  const low = sstep(0.05, -0.9, y), front = Math.max(0, z);
  X *= 1 - low * (0.3 - 0.14 * (P.jaw - 1)) * (0.55 + 0.45 * front);                    // jaw → chin taper
  if (z > 0) Z += P.chin * sstep(-0.35, -0.95, y) * z * (1 - Math.min(1, Math.abs(x)));   // chin forward
  if (y < -0.5 && z < 0.3) Y *= 1 - 0.16 * sstep(0.3, -0.7, z) * sstep(-0.5, -1, y);     // under-skull toward the neck
  if (z > 0.55) Z -= 0.07 * ((z - 0.55) / 0.45) * (1 - Math.min(1, Math.abs(x))) * (1 - low * 0.5); // flatter face plane
  const g = (cx, cy, cz, wx, wy, wz, h) => h * Math.exp(-(((x - cx) / wx) ** 2 + ((y - cy) / wy) ** 2 + ((z - cz) / wz) ** 2));
  let k = 1;
  for (const sx of [1, -1]) {
    k += g(sx * 0.6, -0.12, 0.78, 0.26, 0.2, 0.3, P.cheek);       // cheekbones
    k += g(sx * 0.36, 0.05, 0.93, 0.17, 0.14, 0.2, -0.045);       // eye sockets
    k += g(sx * 0.92, 0.22, 0.32, 0.25, 0.3, 0.3, -0.025);        // temples
  }
  k += g(0, 0.24, 0.97, 0.55, 0.11, 0.25, P.brow);                // brow ridge
  k += g(0, -0.6, 0.85, 0.35, 0.2, 0.3, P.chin * 0.4);            // chin mass
  return [X * k, Y * k, Z * k];
}
function headGeo(bodyType, P, ws, hs) {
  return geo(`head:${bodyType}:${ws}x${hs}`, () => {
    const g = new THREE.SphereGeometry(1, ws, hs);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) { const r = headShape(p.getX(i), p.getY(i), p.getZ(i), P); p.setXYZ(i, r[0], r[1], r[2]); }
    g.computeVertexNormals();
    return smoothCoincident(g);
  });
}
/** Flat sole following the foot tube footprint (extruded downward from y=0 by depth). */
function soleGeo(T, sx, L0, depth, margin) {
  return geo(`sole:${tKey(T)}:${sx}:${f3(L0)}:${f3(depth)}`, () => {
    const pts = [], n = 10, len = T.len;
    const ro = (t) => tubeR(T, t, Math.PI / 2) + margin, ri = (t) => tubeR(T, t, -Math.PI / 2) + margin;
    for (let j = 0; j <= n; j++) { const t = j / n; pts.push([ro(t), -L0 + t * len]); }
    for (let j = 1; j < 6; j++) { const a = (j / 6) * Math.PI; pts.push([Math.cos(a) * (a < Math.PI / 2 ? ro(1) : ri(1)), -L0 + len + Math.sin(a) * (T.capB * 0.95 + margin)]); }
    for (let j = n; j >= 0; j--) { const t = j / n; pts.push([-ri(t), -L0 + t * len]); }
    for (let j = 1; j < 6; j++) { const a = Math.PI + (j / 6) * Math.PI; pts.push([Math.cos(a) * (a > 1.5 * Math.PI ? ro(0) : ri(0)), -L0 + Math.sin(a) * (T.capT * 0.95 + margin)]); }
    const shape = new THREE.Shape(pts.map(([lx, z]) => new THREE.Vector2(sx * lx, z)));
    const g = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false, curveSegments: 2 });
    g.rotateX(Math.PI / 2);
    g.computeVertexNormals();
    return g;
  });
}
/** Hexagonal prism limb (robot) from 0 to -len. */
function prismGeo(len, r0, r1, n = 6) {
  return geo(`prism:${f3(len)}:${f3(r0)}:${f3(r1)}:${n}`, () => { const g = new THREE.CylinderGeometry(r0, r1, len, n, 1); g.translate(0, -len / 2, 0); g.rotateY(Math.PI / n); return g; });
}
/** Original chest emblem: four-point "nova" star inside a hexagonal frame. Unit size, faces +Z. */
function emblemGeo() {
  return geo('emblem', () => {
    const star = new THREE.Shape();
    for (let i = 0; i < 8; i++) { const a = Math.PI / 2 + i * Math.PI / 4, r = i % 2 ? 0.3 : (i % 4 === 0 ? 0.95 : 0.7); const x = Math.cos(a) * r, y = Math.sin(a) * r; i ? star.lineTo(x, y) : star.moveTo(x, y); }
    star.closePath();
    const ring = new THREE.Shape(), hole = new THREE.Path();
    for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3 + Math.PI / 6; const x = Math.cos(a), y = Math.sin(a); i ? ring.lineTo(x * 1.12, y * 1.12) : ring.moveTo(x * 1.12, y * 1.12); }
    ring.closePath();
    for (let i = 5; i >= 0; i--) { const a = i * Math.PI / 3 + Math.PI / 6; const x = Math.cos(a), y = Math.sin(a); i === 5 ? hole.moveTo(x * 0.98, y * 0.98) : hole.lineTo(x * 0.98, y * 0.98); }
    hole.closePath(); ring.holes.push(hole);
    return mergeGeometries([new THREE.ExtrudeGeometry(star, { depth: 0.22, bevelEnabled: false }), new THREE.ExtrudeGeometry(ring, { depth: 0.14, bevelEnabled: false })]);
  });
}

// ---------------------------------------------------------------- spec helpers
/** Costume color expressions: 'hue:+40' (degrees), 'light:+0.2' / 'light:-0.3', 'sat:+0.2', 'swap:secondary'. Hex passes through. */
function colorExpr(v, baseHex, bc) {
  if (typeof v !== 'string' || v[0] === '#' || !v.includes(':')) return v;
  const i = v.indexOf(':'), op = v.slice(0, i).trim(), arg = v.slice(i + 1).trim();
  const base = baseHex || '#888888';
  try {
    if (op === 'swap') return bc[arg] || DEFAULTS[arg] || base;
    const n = parseFloat(arg); if (!Number.isFinite(n)) return base;
    if (op === 'light') return shade(base, Math.max(-1, Math.min(1, n)));
    const c = new THREE.Color(base), hsl = {}; c.getHSL(hsl);
    if (op === 'hue') c.setHSL((((hsl.h + n / 360) % 1) + 1) % 1, hsl.s, hsl.l);
    else if (op === 'sat') c.setHSL(hsl.h, Math.max(0, Math.min(1, hsl.s + n)), hsl.l);
    else return base;
    return '#' + c.getHexString();
  } catch (e) { return base; }
}
/**
 * Merge a costume's partial model over the base model. `parts` replaces, `addParts` appends, `colors` merges (values may be
 * color expressions, see colorExpr). v2 extras: `removeParts:[type]` drops base parts, `heightMul` scales height, `hair`, `surface`.
 */
export function mergeSpec(base, costumeModel) {
  const b = base || DEFAULT_SPEC, c = costumeModel || {};
  const out = { ...b, ...c };
  const bc = b.colors || {};
  out.colors = { ...bc };
  for (const [k, v] of Object.entries(c.colors || {})) out.colors[k] = colorExpr(v, bc[k] || DEFAULTS[k], bc);
  let parts = (Array.isArray(c.parts) ? c.parts : (b.parts || [])).filter(Boolean).map(p => ({ ...p }));
  if (Array.isArray(c.removeParts) && c.removeParts.length) {
    const rm = new Set(c.removeParts.map(r => (typeof r === 'string' ? r : r && r.type)));
    parts = parts.filter(p => !rm.has(p.type));
  }
  if (Array.isArray(c.addParts)) parts.push(...c.addParts.filter(Boolean).map(p => ({ ...p })));
  out.parts = parts;
  const hm = Number(c.heightMul);
  if (Number.isFinite(hm) && hm > 0) out.height = (Number(c.height ?? b.height) || DEFAULT_SPEC.height) * hm;
  delete out.addParts; delete out.removeParts; delete out.heightMul;
  return out;
}

/** Build the rig for a hero definition and costume id (falls back to base costume / default spec). opts: {quality}. */
export function buildHero(heroDef, costumeId = 'base', opts = {}) {
  if (costumeId && typeof costumeId === 'object') { opts = costumeId; costumeId = 'base'; }
  if (!heroDef || typeof heroDef !== 'object') { console.warn('[humanoid] buildHero: heroDef missing', heroDef); return buildFromSpec(DEFAULT_SPEC, opts); }
  let costume = null;
  try { costume = (heroDef.costumes || []).find(c => c && c.id === costumeId) || null; } catch (e) { costume = null; }
  const baseModel = heroDef.model || DEFAULT_SPEC;
  const spec = costume && costume.model ? mergeSpec(baseModel, costume.model) : mergeSpec(baseModel, null);
  const rig = buildFromSpec(spec, opts);
  rig.heroId = heroDef.id; rig.costumeId = costume ? costume.id : 'base';
  rig.fxColor = costume?.fxColor || spec.colors.glow;
  rig.root.name = 'hero_' + (heroDef.id || 'x');
  return rig;
}

/** Visible triangle count of an object tree. */
export function triCount(root) {
  let n = 0;
  root?.traverse?.(o => { if (o.isMesh && o.visible && o.geometry) { const g = o.geometry; n += (g.index ? g.index.count : (g.attributes.position?.count || 0)) / 3; } });
  return n;
}

// ---------------------------------------------------------------- main builder
const DOWN = new THREE.Vector3(0, -1, 0), UPV = new THREE.Vector3(0, 1, 0);
// finger layout (hand frame, reference units at handS = 1): z offset, length factor, radius, knuckle height offset
const FING = [{ z: 0.026, l: 1.0, r: 0.0095, y: 0.004 }, { z: 0.009, l: 1.08, r: 0.0098, y: 0 }, { z: -0.008, l: 1.0, r: 0.0092, y: 0.002 }, { z: -0.024, l: 0.8, r: 0.0082, y: 0.008 }];
const THUMB = [[-0.012, -0.014, 0.03], [0.006, -0.036, 0.046], [0.028, -0.05, 0.043], [0.044, -0.053, 0.025]];

// ---------------------------------------------------------------- low-quality edge lift for near-black rigs
// On 'low' (Lambert, no environment map, no high-only fresnel) very dark suits (shadow faction: m_golge, e_golge_sovalye,
// e_buyucu...) read as black holes. Rigs whose PRIMARY colour is near-black get a faint fresnel edge (materials.js
// patchRimShader, works on Lambert/Phong/Standard) on their own dark lit materials, tinted by the rig's glow colour.
// Zero geometry / draw-call cost; one shared program variant. Gate: primary AND secondary near-black (whole silhouette
// dark); normal-coloured heroes are untouched. buildFromSpec opts.darkRim: true forces it, false disables it.
export const DARK_RIM = { primaryL: 0.022, secondaryL: 0.05, matL: 0.06, k: 0.2 };
const DARK_RIM_TINT = new THREE.Color(0.8, 0.84, 0.95);
const lumOf = (c) => 0.2126 * c.r + 0.7152 * c.g + 0.0722 * c.b;
function darkRimKey() { return 'nlrim1'; }
function lowDarkRim(rig, colors, force) {
  let pc, sl = 1;
  try { pc = new THREE.Color(colorOf(colors, 'primary')); sl = lumOf(new THREE.Color(colorOf(colors, 'secondary'))); } catch (e) { return; }
  const pl = lumOf(pc);
  // auto: only when the whole silhouette is near-black (primary AND secondary dark); opts.darkRim true/false forces it
  if (!force && !(pl < DARK_RIM.primaryL && sl < DARK_RIM.secondaryL)) return;
  let gc; try { gc = new THREE.Color(colorOf(colors, 'glow')); } catch (e) { gc = new THREE.Color(0.6, 0.6, 0.8); }
  const gl = Math.max(1e-3, Math.max(gc.r, gc.g, gc.b));
  const tint = gc.clone().multiplyScalar(1 / gl).lerp(DARK_RIM_TINT, 0.45);
  const k = DARK_RIM.k * (0.6 + 0.4 * Math.max(0, 1 - pl / DARK_RIM.primaryL));
  let n = 0;
  for (const m of rig.materials) {
    const u = m && m.userData;
    if (!u || u.glow || u.rim != null || u.lowRim != null || m.onBeforeCompile !== THREE.Material.prototype.onBeforeCompile) continue;
    if (!(u.rigOwned || u.partOwned) || u.kind === 'eye' || m.transparent || m.side === THREE.BackSide || !m.color) continue;
    if (!(m.isMeshLambertMaterial || m.isMeshPhongMaterial || m.isMeshStandardMaterial)) continue;
    const ml = lumOf(m.color);
    if (!(ml < DARK_RIM.matL)) continue;
    const uc = { value: tint.clone().multiplyScalar(k * (0.55 + 0.45 * (1 - ml / DARK_RIM.matL))) };
    m.onBeforeCompile = (shader) => {
      shader.uniforms.nlRimColor = uc; shader.uniforms.nlRimK = RIM;
      shader.fragmentShader = patchRimShader(shader.fragmentShader);
    };
    m.customProgramCacheKey = darkRimKey;
    u.lowRim = Math.round(uc.value.r * 1000) / 1000;
    n++;
  }
  rig.lowRim = n;
}

// ---------------------------------------------------------------- skinned body (Blender meshes, bodymesh.js)
const SK_JOINTS = BM.BODY_JOINTS;
// trunk joints for horizontal cuts (belt / collar / emblem): arms hanging beside the hips must not widen the rings
const TRUNK = new Set(['hips', 'spine', 'chest', 'neck', 'head', 'legL', 'legR'].map(j => SK_JOINTS.indexOf(j)).filter(i => i >= 0));
const _skM = new THREE.Matrix4();
/**
 * Puts the shared skinned body of `bodyType` on the rig: one THREE.Bone under each game pivot, skeleton bound in the manifest's
 * A-pose (arms ±45°, legs ±3° about local Z), pivots back at rest afterwards so the animator drives the mesh unchanged. The
 * mesh hangs under the hips pivot (culling follows the body); bindMatrix = identity because the vertex data is in rig space.
 */
function attachSkinnedBody(root, B, bodyType, quality, M) {
  const tiles = [M.suit, M.skin, M.sec, M.sole].map(m => (m && m.userData && m.userData.texTile) || 1);
  const info = BM.bodyInfo(bodyType), geo = BM.bodyGeometry(bodyType, quality, tiles);
  if (!info || !geo) return null;
  root.updateMatrixWorld(true);
  const restWorld = {};
  for (const j of SK_JOINTS) restWorld[j] = B[j].matrixWorld.clone();
  const bones = SK_JOINTS.map(j => { const b = new THREE.Bone(); b.name = j + '_bone'; B[j].add(b); return b; });
  const ba = info.bind.arm, bl = info.bind.leg;
  B.armL.rotation.z = ba; B.armR.rotation.z = -ba; B.legL.rotation.z = bl; B.legR.rotation.z = -bl;
  root.updateMatrixWorld(true);
  let dev = 0; // rig ↔ manifest bind matrices (reference units): a big value means the game skeleton changed since the export
  for (let i = 0; i < SK_JOINTS.length; i++) {
    const m = info.bindMatrices[SK_JOINTS[i]]; if (!m) continue;
    const a = bones[i].matrixWorld.elements, b = m.elements;
    for (let k = 0; k < 16; k++) dev = Math.max(dev, Math.abs(a[k] - b[k]));
  }
  const skeleton = new THREE.Skeleton(bones);
  const mesh = new THREE.SkinnedMesh(geo, [M.suit, M.skin, M.sec, M.sole]);
  mesh.name = 'body_skin';
  B.hips.add(mesh);
  mesh.bind(skeleton, new THREE.Matrix4());
  B.armL.rotation.z = 0; B.armR.rotation.z = 0; B.legL.rotation.z = 0; B.legR.rotation.z = 0;
  root.updateMatrixWorld(true);
  // generous hips-space bounds (reference units): feet ≈1 m below, head ≈0.9 m above, arms out ≈0.9 m → no culling pops
  mesh.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, -0.05, 0.05), 1.4);
  // weapons sit in the fist's grip hole
  const g = info.grip;
  if (g) for (const s of ['L', 'R']) { const p = g['hand' + s]; if (p && B['weapon' + s]) B['weapon' + s].position.set(p[0], p[1], p[2]); }
  const probe = BM.bodyProbe(bodyType, restWorld);
  const hp = probe && probe.get('head'), fit = BM.headFit(bodyType, hp ? hp.attributes.position.array : null);
  // rest-pose box (hips space) for Box3.setFromObject users; the culling sphere above stays generous for animated poses
  if (probe) {
    if (!probe.restBox) { const bb = new THREE.Box3(), P = probe.rest.pos, v = new THREE.Vector3(), hi = restWorld.hips.clone().invert();
      for (let i = 0; i < P.length; i += 3) bb.expandByPoint(v.set(P[i], P[i + 1], P[i + 2]).applyMatrix4(hi));
      probe.restBox = bb.expandByScalar(0.004); }
    mesh.boundingBox = probe.restBox.clone();
  }
  const inv = (j) => restWorld[j].clone().invert();
  const SK = { mesh, skeleton, info, restWorld, dev, top: info.top, headCenter: (info.headShape && info.headShape.center[1]) || 0.12,
    hr: fit ? fit.hr : 0.11, warp: fit ? { delta: fit.delta, oldR: fit.oldR, body: bodyType } : null, grip: info.grip, rest: probe && probe.rest,
    probe: (name) => { const gg = probe && probe.get(name); if (!gg) return null; const o = new THREE.Mesh(gg); o.name = name + '_body'; return [o]; },
    /** radii of the whole body cut at height y of pivot j's rest frame */
    ring: (j, y, na, filter) => (probe ? BM.sliceRing(probe.rest.pos, probe.rest.index, inv(j), y, na, filter, probe.rest.owner, TRUNK) : null),
    emblem: null };
  // suit → skin border around the neck (chest frame): the neckline loop (sloped: low in front, high at the back)
  SK.collar = probe ? neckline(bodyType, probe, inv('chest')) : null;
  // emblem on the upper sternum (same height as the procedural one), pushed out to clear the pecs beside it
  const ye = SK.collar ? Math.min(0.275, SK.collar.y[0] - 0.062) : 0.275; // below the (lower, sloped) neckline
  const rC = SK.ring('chest', ye, 48);
  if (rC) { const z = Math.max(rC[0], rC[1] * Math.cos(TAU / 48), rC[47] * Math.cos(TAU / 48), rC[2] * Math.cos(2 * TAU / 48), rC[46] * Math.cos(2 * TAU / 48)); SK.emblem = [0, ye, z, 0]; }
  return SK;
}
const NECKLINE = new Map();
/** Neckline loop of a body type: per azimuth bin (48) the border height y and radius r in the chest rest frame. */
function neckline(bodyType, probe, invChest) {
  if (NECKLINE.has(bodyType)) return NECKLINE.get(bodyType);
  const g = BM.bodyGeometry(bodyType, 'low'), I = probe.rest.index, P = probe.rest.pos, v = new THREE.Vector3();
  const mats = new Map(), key = (i) => `${Math.round(P[i * 3] * 1e4)},${Math.round(P[i * 3 + 1] * 1e4)},${Math.round(P[i * 3 + 2] * 1e4)}`;
  for (const gr of g.groups) if (gr.materialIndex <= 1) for (let t = gr.start; t < gr.start + gr.count; t++) { const k = key(I[t]); mats.set(k, (mats.get(k) || 0) | (1 << gr.materialIndex)); }
  const NA = 48, ys = new Float32Array(NA).fill(NaN), rs = new Float32Array(NA).fill(NaN), seen = new Set();
  for (let t = 0; t < I.length; t++) {
    const i = I[t], k = key(i); if (seen.has(k) || mats.get(k) !== 3) continue; seen.add(k);
    v.set(P[i * 3], P[i * 3 + 1], P[i * 3 + 2]).applyMatrix4(invChest);
    if (Math.hypot(v.x, v.z) > 0.16) continue; // only the neck opening
    const a = Math.round(((Math.atan2(v.x, v.z) / TAU) + 1) * NA) % NA;
    if (!(ys[a] <= v.y)) { ys[a] = v.y; rs[a] = Math.hypot(v.x, v.z); }
  }
  let n = 0; for (const y of ys) if (y === y) n++;
  let out = null;
  if (n >= 6) {
    for (const arr of [ys, rs]) for (let a = 0; a < NA; a++) { // fill gaps by interpolation around the loop
      if (arr[a] === arr[a]) continue;
      let l = 1; while (!(arr[(a - l + NA) % NA] === arr[(a - l + NA) % NA])) l++;
      let r = 1; while (!(arr[(a + r) % NA] === arr[(a + r) % NA])) r++;
      arr[a] = arr[(a - l + NA) % NA] + (arr[(a + r) % NA] - arr[(a - l + NA) % NA]) * l / (l + r);
    }
    out = { y: smoothRing(ys, 2), r: smoothRing(rs, 1) };
  }
  NECKLINE.set(bodyType, out);
  return out;
}
/** Collar band following a sloped neckline: per azimuth (y, r) → 4 rows from just below the border up the neck. */
function collarGeo(key, loop, na) {
  return geo('skcollar:' + key, () => {
    const N = loop.y.length, st = Math.max(1, Math.round(N / na)), pos = [], uv = [], idx = [];
    const rows = [[-0.007, 0.002], [-0.005, 0.0065], [0.016, 0.0055], [0.02, 0.0015]]; // [dy, radial offset]; radius tapers up the neck
    const cols = Math.floor(N / st);
    for (let j = 0; j < rows.length; j++) for (let c = 0; c <= cols; c++) {
      const k = (c * st) % N, a = k / N * TAU, [dy, off] = rows[j], r = loop.r[k] * (1 - 0.6 * Math.max(0, dy)) + off, y = loop.y[k] + dy;
      pos.push(Math.sin(a) * r, y, Math.cos(a) * r); uv.push(c / cols * 4, j / 3);
    }
    for (let j = 0; j < rows.length - 1; j++) for (let c = 0; c < cols; c++) { const a = j * (cols + 1) + c, b = a + cols + 1; idx.push(a, a + 1, b, a + 1, b + 1, b); }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx);
    g.computeVertexNormals();
    return smoothCoincident(g);
  });
}
const _ssM = new THREE.Matrix4(), _ssT = new THREE.Matrix4();
/** CPU skinning of a SkinnedMesh's current pose (linear blend, same math as the shader) into a plain BufferGeometry. */
function skinSnapshot(mesh, out) {
  const g = mesh.geometry, n = g.attributes.position.count, P = g.attributes.position.array, N = g.attributes.normal.array;
  const si = g.attributes.skinIndex, sw = g.attributes.skinWeight, sk = mesh.skeleton;
  if (!out || !out.attributes.position || out.attributes.position.count !== n) {
    out = new THREE.BufferGeometry();
    out.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
    out.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
    out.setIndex(g.index);
    out.userData.shared = false;
  }
  mesh.updateMatrixWorld(true); sk.update();
  const bm = sk.boneMatrices, op = out.attributes.position.array, on = out.attributes.normal.array, inv = mesh.bindMatrixInverse.elements, bind = mesh.bindMatrix.elements;
  const e = _ssM.elements;
  for (let i = 0; i < n; i++) {
    e.fill(0);
    for (let k = 0; k < 4; k++) {
      const w = sw.getComponent(i, k); if (!(w > 0)) continue;
      const o = si.getComponent(i, k) * 16;
      for (let c = 0; c < 16; c++) e[c] += bm[o + c] * w;
    }
    _ssT.multiplyMatrices(_ssM, _ssT.fromArray(bind)); _ssT.premultiply(_ssM.fromArray(inv)); // bindInv · Σ(w·bone) · bind
    const t = _ssT.elements, x = P[i * 3], y = P[i * 3 + 1], z = P[i * 3 + 2], nx = N[i * 3], ny = N[i * 3 + 1], nz = N[i * 3 + 2];
    op[i * 3] = t[0] * x + t[4] * y + t[8] * z + t[12]; op[i * 3 + 1] = t[1] * x + t[5] * y + t[9] * z + t[13]; op[i * 3 + 2] = t[2] * x + t[6] * y + t[10] * z + t[14];
    let ax = t[0] * nx + t[4] * ny + t[8] * nz, ay = t[1] * nx + t[5] * ny + t[9] * nz, az = t[2] * nx + t[6] * ny + t[10] * nz; const l = Math.hypot(ax, ay, az) || 1;
    on[i * 3] = ax / l; on[i * 3 + 1] = ay / l; on[i * 3 + 2] = az / l;
  }
  out.attributes.position.needsUpdate = true; out.attributes.normal.needsUpdate = true;
  out.computeBoundingSphere();
  return out;
}
/** Band mesh hugging ring radii: 4 rows (top inner, top outer, bottom outer, bottom inner), closed around. */
function bandGeo(key, rTop, rBot, yTop, yBot, inflate, lip) {
  return geo('skband:' + key, () => {
    const na = rTop.length, rows = [[yTop, rTop, lip], [yTop - 0.002, rTop, inflate], [yBot + 0.002, rBot, inflate], [yBot, rBot, lip]];
    const pos = [], uv = [], idx = [];
    for (let j = 0; j < rows.length; j++) for (let i = 0; i <= na; i++) {
      const k = i % na, a = k / na * TAU, [y, rr, off] = rows[j], r = rr[k] + off;
      pos.push(Math.sin(a) * r, y, Math.cos(a) * r); uv.push(i / na * 4, j / 3);
    }
    const cols = na + 1;
    for (let j = 0; j < rows.length - 1; j++) for (let i = 0; i < na; i++) { const a = j * cols + i, b = a + cols; idx.push(a, b, a + 1, a + 1, b, b + 1); }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx);
    g.computeVertexNormals();
    return smoothCoincident(g);
  });
}
/** Smooth a ring (circular moving average) so a band does not copy every facet of the low-LOD cut. */
const smoothRing = (r, n = 1) => { let a = r; for (let t = 0; t < n; t++) { const b = new Float32Array(a.length); for (let i = 0; i < a.length; i++) b[i] = Math.max(a[i], (a[(i - 1 + a.length) % a.length] + 2 * a[i] + a[(i + 1) % a.length]) / 4); a = b; } return a; };
/** Costume trims the procedural torso carried, re-made to hug the skinned body: accent belt + glowing buckle, collar band. */
function skinnedTrims(SK, B, M, P, S, quality, sphQ) {
  const na = quality === 'low' ? 16 : quality === 'medium' ? 24 : 32, tag = `${SK.mesh.geometry.userData.body}:${quality}`;
  // belt band (hips frame; same height as the procedural one, just above the hip pivot)
  const yT = 0.058, yB = 0.014;
  const rT = SK.ring('hips', yT, na), rB = SK.ring('hips', yB, na), rM = SK.ring('hips', (yT + yB) / 2, na);
  if (rT && rB && rM) {
    const a = smoothRing(rT.map((v, i) => Math.max(v, rM[i])), 2), b = smoothRing(rB.map((v, i) => Math.max(v, rM[i])), 2);
    P(B.hips, bandGeo('belt:' + tag, a, b, yT, yB, 0.009, 0.003), M.acc);
    const zf = Math.max(a[0], b[0]) + 0.01, yc = (yT + yB) / 2;
    P(B.hips, quality === 'high' ? rbox() : box(), M.acc, 0, yc, zf, 0.072, 0.05, 0.018);
    S(B.hips, M.glow, 0, yc, zf + 0.01, 0.015, 0.015, 0.006, 0, 0, 0, sphQ(9, 7));
  }
  // collar band along the suit → skin neckline (chest frame), hides the material seam like the procedural collar did
  if (SK.collar) P(B.chest, collarGeo('collar:' + tag, SK.collar, na), M.sec);
}
/** Fallback eyes / brows / mouth at the skinned head's own anchors (only shown when face.js is missing). */
function skinnedFaceBasic(SK, faceBasic, M, P, S, spanTo, sphQ, quality, cosmic, beast) {
  const F = SK.info.face, er = F.eyeRadius, A = { eyeL: F.eyeL.slice(), eyeR: F.eyeR.slice(), eyeRadius: er, mouth: F.mouth.slice(), nose: F.nose.slice(), browY: F.browY };
  for (const c of [F.eyeL, F.eyeR]) {
    if (cosmic) { S(faceBasic, M.glow, c[0], c[1], c[2] + er * 0.3, er * 1.1, er * 0.65, er * 0.6, 0, 0, 0, sphQ(10, 8)); continue; }
    S(faceBasic, M.eyeW, c[0], c[1], c[2], er, er, er, 0, 0, 0, sphQ(12, 9));
    S(faceBasic, M.iris, c[0], c[1], c[2] + er * 0.86, er * 0.56, er * 0.58, er * 0.2, 0, 0, 0, sphQ(12, 8));
    if (!beast && quality !== 'low') S(faceBasic, M.pupil, c[0], c[1], c[2] + er * 0.98, er * 0.25, er * 0.27, er * 0.1, 0, 0, 0, sphQ(8, 6));
    const sx = Math.sign(c[0]) || 1;
    spanTo(faceBasic, sphQ(10, 6), M.brow, [c[0] - sx * er * 0.9, F.browY, c[2] + er * 0.5], [c[0] + sx * er * 1.3, F.browY - er * 0.2, c[2] + er * 0.1], er * 0.28, er * 0.32);
  }
  if (!cosmic) P(faceBasic, box(), M.mouth, F.mouth[0], F.mouth[1], F.mouth[2] + 0.002, er * 2.6, er * 0.16, er * 0.3);
  return A;
}

/** Build a Rig from a ModelSpec. Never throws on bad data (falls back to defaults). opts: {quality}. */
export function buildFromSpec(specIn, opts = {}) {
  const spec = mergeSpec(DEFAULT_SPEC, specIn || {});
  const quality = resolveQ(opts && opts.quality);
  const L = LOD[quality] || LOD.high;
  const bodyType = BODIES[spec.body] ? spec.body : 'athletic';
  if (!BODIES[spec.body]) console.warn('[humanoid] unknown body type', spec.body);
  const D = { ...BASE, ...BODIES[bodyType] };
  // stylized-realistic proportions (gfx v3): ~12% larger heads (brute/giant a bit more), slightly larger hands & necks
  D.headR *= HEAD_K[bodyType] || 1.12; D.handS *= 1.06; D.neckR *= 1.04;
  const robot = bodyType === 'robot', cosmic = bodyType === 'cosmic', beast = bodyType === 'beast';
  const armored = bodyType === 'heavy' || bodyType === 'brute' || bodyType === 'giant';
  let height = Number(spec.height); if (!isFinite(height) || height <= 0) height = D.defHeight;
  height = Math.min(4.5, Math.max(1.0, height));
  const C = spec.colors;
  const col = (k) => colorOf(C, k);
  const R = L.radial, CS = L.cap, rr = (n) => Math.max(2, Math.round(n * L.ring));
  const sphQ = (w, h) => sph(Math.max(5, Math.round(w * L.sph)), Math.max(4, Math.round(h * L.sph)));
  const bx = () => (L.rbox ? rbox() : box());

  const scope = beginMatScope({ quality });
  let rig;
  try {
    // ---------------- materials (per-rig scope; kinds pick detail maps in materials.js)
    const M = {};
    const suitKind = SURFACE[spec.surface] || (beast ? 'leather' : 'suit');
    const secKind = robot ? 'carbon' : beast ? 'scales' : armored ? 'armor' : 'leather';
    if (cosmic) {
      M.suit = mat(col('primary'), { emissive: '#ffffff', emissiveMap: starTexture(), emissiveIntensity: 2.2, opacity: 0.84, depthWrite: true, rough: 0.3, metal: 0.1 });
      M.suit2 = mat(shade(col('primary'), 0.12), { emissive: col('glow'), emissiveIntensity: 0.35, opacity: 0.84, depthWrite: true, rough: 0.3 });
      M.skin = mat(col('skin'), { emissive: col('glow'), emissiveIntensity: 0.45, rough: 0.35, kind: 'skin' });
    } else if (robot) {
      M.suit = mat(col('primary'), { kind: SURFACE[spec.surface] || 'metal', metal: 0.75, rough: 0.35, flat: true });
      M.suit2 = mat(shade(col('primary'), 0.1), { kind: 'metal', metal: 0.75, rough: 0.3, flat: true });
      M.skin = mat(col('skin'), { kind: 'metal', metal: 0.6, rough: 0.35, flat: true });
    } else {
      M.suit = mat(col('primary'), { kind: suitKind });
      M.suit2 = mat(shade(col('primary'), 0.07), { kind: suitKind });
      M.skin = mat(col('skin'), { kind: 'skin' });
    }
    M.sec = mat(col('secondary'), robot ? { kind: secKind, metal: 0.8, rough: 0.3, flat: true } : { kind: secKind });
    M.acc = mat(col('accent'), { kind: 'metal', metal: 0.7, rough: 0.3 });
    M.emblem = glowMat(col('accent'), 1.5);
    M.glow = glowMat(col('glow'), 2.2);
    // robot visor screen: lit glossy glass with a moderate self-light (tone-mapped), not a 2.2 bloom slab that whites out;
    // face.js puts the two eye cores on top of it (it only re-dims glow materials, so this one is left as is)
    M.visor = mat(shade(col('glow'), -0.62), { kind: 'visor', emissive: col('glow'), emissiveIntensity: 0.72, metal: 0.35, rough: 0.08 });
    M.visor.userData.visor = true;
    M.sole = mat(shade(col('secondary'), -0.65), { kind: 'leather', rough: 0.8 });
    M.joint = mat(shade(col('secondary'), -0.45), { kind: 'metal', metal: 0.85, rough: 0.35 });
    M.hair = mat(col('hair'), { kind: 'hair', side: 'double' });
    M.eyeW = mat('#f6f4ef', { kind: 'eye' });
    M.iris = beast ? glowMat(col('glow'), 1.6) : mat(C.eye || '#3a2a1f', { kind: 'eye', rough: 0.2 });
    M.pupil = mat('#08080a', { kind: 'eye', rough: 0.1 });
    M.mouth = mat(shade(col('skin'), -0.55), { rough: 0.7 });
    M.lip = mat('#' + new THREE.Color(col('skin')).lerp(new THREE.Color('#a8504a'), 0.28).getHexString(), { kind: 'skin', rough: 0.42 });
    M.brow = mat(shade(col('hair'), -0.1), { kind: 'hair' });
    M.claw = mat('#e9e2cf', { rough: 0.3, metal: 0.1 });

    // ---------------- skeleton
    const root = new THREE.Group(); root.name = 'rig';
    const scaler = new THREE.Group(); scaler.name = 'scaler'; root.add(scaler);
    const node = (name, parent, x = 0, y = 0, z = 0) => { const o = new THREE.Object3D(); o.name = name; o.position.set(x, y, z); parent.add(o); return o; };
    const B = {};
    const hipsY = D.hipDrop + D.thigh + D.shin + D.ankle;
    B.hips = node('hips', scaler, 0, hipsY, 0);
    B.spine = node('spine', B.hips, 0, 0.05, 0);
    const chestBase = node('chestBase', B.spine, 0, D.spine, 0); chestBase.rotation.x = D.hunch;
    B.chest = node('chest', chestBase);
    const neckBase = node('neckBase', B.chest, 0, D.chest, beast ? 0.02 : 0); neckBase.rotation.x = -D.hunch * 0.85;
    B.neck = node('neck', neckBase);
    B.head = node('head', B.neck, 0, D.neck, beast ? 0.025 : 0);
    const legMirror = node('legMirror', B.hips); legMirror.scale.z = -1;
    for (const [s, sx] of [['L', 1], ['R', -1]]) {
      B['sh' + s] = node('sh' + s, B.chest, sx * D.shoulderW, D.shoulderY, -0.005);
      const am = node('armMirror' + s, B['sh' + s]); am.scale.z = -1;
      B['arm' + s] = node('arm' + s, am);
      B['el' + s] = node('el' + s, B['arm' + s], 0, -D.ua, 0); B['el' + s].scale.z = -1;
      B['hand' + s] = node('hand' + s, B['el' + s], 0, -D.fa, 0);
      B['weapon' + s] = node('weapon' + s, B['hand' + s], 0, -0.05 * D.handS, 0.005);
      B['leg' + s] = node('leg' + s, legMirror, sx * D.hipW, -D.hipDrop, 0);
      B['kn' + s] = node('kn' + s, B['leg' + s], 0, -D.thigh, 0); B['kn' + s].scale.z = -1;
      B['foot' + s] = node('foot' + s, B['kn' + s], 0, -D.shin, 0);
    }

    // ---------------- realistic skinned body (Blender, bodymesh.js) — every body type but robot; procedural fallback kept
    const skinned = !robot && BM.hasBody(bodyType) && !(opts && opts.procedural) && !globalThis.__NL_PROC_BODY;
    const SK = skinned ? attachSkinnedBody(root, B, bodyType, quality, M) : null;

    // ---------------- mesh collection (merged per bone per material → few draw calls)
    let pending = [];
    const P = (bone, g, m, x = 0, y = 0, z = 0, sx = 1, sy = 1, sz = 1, rx = 0, ry = 0, rz = 0) => pending.push({ bone, g, m, x, y, z, sx, sy, sz, rx, ry, rz });
    const S = (bone, m, x, y, z, sx, sy, sz, rx = 0, ry = 0, rz = 0, seg) => P(bone, seg || sphQ(14, 10), m, x, y, z, sx, sy, sz, rx, ry, rz);
    const tube = (bone, m, T, x = 0, y = 0, z = 0) => P(bone, tubeGeo(T), m, x, y, z);
    const vdir = new THREE.Vector3();
    /** rounded segment from a to b (bone space). */
    const segTo = (bone, m, a, b, r0, r1, radial) => {
      vdir.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]); const len = vdir.length(); if (len < 1e-5) return; vdir.multiplyScalar(1 / len);
      pending.push({ bone, g: segGeo(len, r0, r1, radial), m, x: a[0], y: a[1], z: a[2], sx: 1, sy: 1, sz: 1, q: new THREE.Quaternion().setFromUnitVectors(DOWN, vdir) });
    };
    /** primitive (unit sphere/box/cone…) stretched between a and b: local Y along a→b, cross-section (r1 → X, r2 → Z). */
    const spanTo = (bone, g, m, a, b, r1, r2, atStart = false) => {
      vdir.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]); const len = vdir.length(); if (len < 1e-5) return; vdir.multiplyScalar(1 / len);
      const q = new THREE.Quaternion().setFromUnitVectors(atStart ? DOWN : UPV, vdir);
      const c = atStart ? a : [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2];
      pending.push({ bone, g, m, x: c[0], y: c[1], z: c[2], sx: r1, sy: atStart ? len : len / 2, sz: r2, q });
    };
    const mu = D.muscle, m1 = Math.min(2, Math.max(0, mu)), m2 = 0.5 + 0.5 * mu;

    // ================================================================ TORSO
    const cw = D.chestW, cd = D.chestD, ch = D.chest, ww = D.waistW, wd = D.waistD, bw = D.belly;
    const rowsY = (ytop, len, rows) => rows.map(([y, f, b, o, i]) => [(ytop - y) / len, f, b, o, i ?? o]);
    const bumpsY = (ytop, len, bs) => bs.map(([a, y, w, ly, h, lyUp]) => [a, (ytop - y) / len, w, ly / len, h, lyUp ? lyUp / len : 0]);
    const TR = L.torso;
    let chestT = null, abdT = null, pelT = null;
    if (robot) {
      P(B.hips, bx(), M.suit, 0, -0.01, 0, D.pelvisW * 2, D.pelvisH * 1.5, D.waistD * 2.1);
      P(B.hips, bx(), M.sec, 0, -0.03, D.waistD * 1.05, D.pelvisW * 0.9, D.pelvisH * 1.2, 0.03, 0.12);
      P(B.hips, cyl(8), M.joint, 0, -0.06, 0, D.hipW * 2.6, 0.08, 0.08, 0, 0, Math.PI / 2);
      P(B.hips, cyl(16), M.acc, 0, 0.065, 0, D.waistW * 1.07, 0.04, D.waistD * 1.18);
      P(B.spine, prismGeo(D.spine + 0.06, D.waistW * 0.85, D.waistW * 0.95, 8), M.joint, 0, D.spine + 0.03, 0, 1, 1, wd / ww);
      for (let i = 0; i < 3; i++) P(B.spine, bx(), M.suit2, 0, 0.01 + i * 0.045, D.waistD * 0.95, D.waistW * 1.25, 0.034, 0.03);
      // pistons on the abdomen sides
      for (const sx of [1, -1]) { P(B.spine, cyl(8), M.acc, sx * ww * 0.88, D.spine * 0.5, -0.01, 0.012, D.spine + 0.04, 0.012); P(B.spine, cyl(8), M.joint, sx * ww * 0.88, D.spine * 0.2, -0.01, 0.019, 0.06, 0.019); }
      P(B.chest, bx(), M.suit, 0, ch * 0.55, 0, cw * 2, ch * 0.9, cd * 2);
      P(B.chest, bx(), M.suit2, 0, ch * 0.62, cd + 0.012, cw * 1.5, ch * 0.55, 0.04, -0.08);
      P(B.chest, bx(), M.sec, 0, ch * 0.18, cd * 0.85, cw * 1.3, 0.05, 0.05);
      for (const sx of [1, -1]) {
        P(B.chest, bx(), M.sec, sx * cw * 1.02, ch * 0.52, 0, 0.03, ch * 0.7, cd * 1.5);
        for (let i = 0; i < 3; i++) P(B.chest, box(), M.joint, sx * cw * 0.6, ch * (0.4 + i * 0.12), -cd - 0.006, cw * 0.5, 0.018, 0.02); // back vents
      }
      P(B.chest, bx(), M.joint, 0, ch * 0.98, -0.01, cw * 1.2, 0.05, cd * 1.3);
      P(B.chest, cyl(12), M.glow, 0, ch * 0.62, cd + 0.034, 0.03, 0.008, 0.03, Math.PI / 2); // reactor core
    } else if (SK) {
      // skinned body: the procedural torso is gone; keep the costume details that sat on it (belt + buckle, collar band)
      skinnedTrims(SK, B, M, P, S, quality, sphQ);
    } else {
      // ---- one continuous torso surface (heights Ys in the spine frame), cut into three rigid segments (hips / spine /
      // chest). Every segment samples the SAME profile + muscle bumps, so where two meet the surfaces coincide; the outer
      // end then fades a few % under its neighbour (crossings under the belt and under the ribcage). Result: no lip, ring
      // or lump in the rest pose and no gap when the spine / chest bend. Muscles are gentle bumps of that one surface.
      const sp = D.spine, pW = D.pelvisW, pd = wd * 1.05 + bw * 0.3, HO = 0.05; // HO = spine pivot height above the hips pivot
      const mix = (a, b, k) => a + (b - a) * k;
      const yTop = sp + ch, yBot = -0.165, tlen = yTop - yBot, ty = (y) => (yTop - y) / tlen;
      const prof = [ // [Ys, front, back, side]
        [sp + ch, cd * 0.6, cd * 0.7, cw * 0.84],                                  // shoulder yoke (top cap rounds to the neck)
        [sp + ch * 0.93, cd * 0.86, cd * 0.92, cw * 0.97],
        [sp + ch * 0.8, cd * 0.98, cd * 0.98, cw * 1.0],                           // armpits / upper chest
        [sp + 0.2, cd * 1.0, cd * 0.97, cw * 0.99],
        [sp + 0.13, cd * 0.93, cd * 0.93, cw * 0.94],                              // lower ribcage
        [sp + 0.06, mix(cd * 0.93, wd * 1.08 + bw * 0.4, 0.45), mix(cd * 0.93, wd, 0.45), mix(cw * 0.94, ww * 1.02 + bw * 0.2, 0.5)],
        [sp - 0.02, wd * 1.08 + bw * 0.55, wd * 1.0, ww * 1.03 + bw * 0.25],
        [0.07, wd * 1.04 + bw * 0.9, wd * 0.97, ww * 1.0 + bw * 0.45],           // waist
        [0.01, wd * 1.03 + bw, wd * 0.99, ww * 1.03 + bw * 0.5],
        [-0.05, pd * 1.03, pd * 1.07, mix(ww, pW, 0.55)],                          // iliac crest
        [-0.09, pd * 0.98, pd * 1.14, pW * 0.98],                                  // hips / glutes (widest)
        [-0.13, pd * 0.85, pd * 1.06, pW * 0.9],
        [yBot, pd * 0.62, pd * 0.76, pW * 0.7],                                    // crotch (bottom cap)
      ];
      const qd = quality === 'low' ? 0 : quality === 'medium' ? 0.6 : 1;             // fine-detail weight (ring density)
      const abW = (mu > 0.3 && bw < 0.02) ? qd : 0;
      const PI = Math.PI, sb = [];
      const sym = (a, y, w, l, h, lu) => { sb.push([a, y, w, l, h, lu], [-a, y, w, l, h, lu]); };
      sym(0.48, sp + 0.22, 0.52, 0.045, 0.018 + 0.016 * mu, 0.09);                // pectorals
      if (qd) sym(0.5, sp + 0.158, 0.55, 0.022, -0.0045 * Math.min(1.5, mu) * qd);  // crease under the pecs
      sb.push([0, sp + 0.2, 0.1, 0.07, -0.005 * m2]);                               // sternum valley
      sym(1.85, sp + 0.16, 0.45, 0.08, 0.011 * mu, 0.1);                            // lats (V-taper)
      sym(PI - 0.55, sp + 0.23, 0.42, 0.06, 0.009 * m2);                            // scapulae
      sb.push([PI, sp * 0.8, 0.13, 0.22, -0.006 * m2]);                             // spine groove
      sym(PI - 0.62, sp + ch * 0.93, 0.6, 0.04, 0.008 * Math.min(2, D.traps));     // trapezius
      sym(PI - 0.55, -0.1, 0.55, 0.05, 0.02 * (0.6 + 0.4 * mu));                  // glutes
      sym(0.78, -0.025, 0.16, 0.035, -0.004 * Math.min(1.5, mu));                  // iliac furrow (V-line)
      if (abW) {
        for (const ay of [0.05, 0.12, 0.19, 0.255]) sym(0.19, ay, 0.17, 0.026, 0.0058 * Math.min(1.5, mu) * abW);
        sb.push([0, 0.15, 0.05, 0.14, -0.003 * mu * abW]);                          // linea alba
      }
      const TQ = TR + (quality === 'high' ? 2 : 0), dens = quality === 'high' ? 70 : quality === 'medium' ? 48 : 22;
      const TB = T_({ len: tlen, radial: TQ, rings: 4, ctrl: prof.map(([y, f, b, o]) => [ty(y), f, b, o, o]), bumps: bumpsY(yTop, tlen, sb) });
      const X1 = 0.0, X2 = sp + 0.02, FK = 0.06, FL = 0.05;                        // crossings (under the belt / ribcage)
      const seg = (t0, t1, capT, capB, fade) => ({ ...TB, t0, t1, capT, capB, capSeg: capT > 0.02 || capB > 0.02 ? CS : 2, rings: Math.max(3, Math.round(dens * tlen * (t1 - t0))), fade });
      pelT = seg(ty(X1 + 0.06), 1, 0.012, 0.045, [[ty(X1), ty(X1 + FL), FK]]);
      abdT = seg(ty(X2 + 0.07), ty(X1 - 0.06), 0.012, 0.012, [[ty(X1), ty(X1 - FL), FK], [ty(X2), ty(X2 + FL), FK]]);
      chestT = seg(0, ty(X2 - 0.07), 0.045, 0.012, [[ty(X2), ty(X2 - FL), FK]]);
      const yH = yTop + HO, yS = yTop, yC = yTop - sp;                              // segment placement per bone frame
      pelT.capB = 0.04;
      tube(B.hips, M.suit, pelT, 0, yH, 0);
      tube(B.spine, M.suit, abdT, 0, yS, 0);
      tube(B.chest, M.suit, chestT, 0, yC, 0);
      for (const sx of [1, -1]) S(B.hips, M.suit, sx * D.hipW * 0.95, -0.05, 0, D.legR * 1.03, D.legR * 1.0, D.legR * 1.02, 0, 0, 0, sphQ(12, 8)); // hip joints
      // belt band hugging the surface (hides the hips/spine crossing) + buckle with glowing core
      const bY0 = 0.008, bY1 = -0.038, beltT = { ...TB, t0: ty(bY0), t1: ty(bY1), inflate: 0.008, capT: 0.006, capB: 0.006, capSeg: 1, rings: 3, bumps: [], fade: null };
      tube(B.hips, M.acc, beltT, 0, yH, 0);
      const bf = tubePt(beltT, ty((bY0 + bY1) / 2), 0, 0.004, yH);
      P(B.hips, bx(), M.acc, 0, bf[1], bf[2], 0.075, 0.052, 0.02);
      S(B.hips, M.glow, 0, bf[1], bf[2] + 0.011, 0.016, 0.016, 0.007, 0, 0, 0, sphQ(9, 7));
      // side panels (secondary): one continuous stripe over the waist and ribcage (meets exactly at the crossing)
      const arcs = [[1.42, 1.82], [-1.82, -1.42]], pr = Math.max(3, Math.round(TQ / 8));
      for (const a of arcs) {
        tube(B.spine, M.sec, { ...abdT, arc: a, t0: ty(X2), t1: ty(bY0 + 0.004), inflate: 0.0025, radial: pr, rings: Math.max(3, Math.round(dens * (X2 - bY0))), fade: null }, 0, yS, 0);
        tube(B.chest, M.sec, { ...chestT, arc: a, t0: ty(sp + 0.27), t1: ty(X2), inflate: 0.0025, radial: pr, rings: Math.max(3, Math.round(dens * 0.25)), fade: null }, 0, yC, 0);
      }
      // soft collar band around the neck base (secondary)
      const nr0 = D.neckR, colT = T_({ len: 0.04, radial: Math.max(10, TR - 4), rings: 2, capT: 0.008, capB: 0.004, capSeg: 2,
        ctrl: [[0, nr0 * 1.2, nr0 * 1.28, nr0 * 1.24], [1, nr0 * 1.36, nr0 * 1.5, nr0 * 1.44]] });
      tube(B.chest, M.sec, colT, 0, ch + 0.062, -0.006);
      if (D.traps > 1.2) S(B.chest, M.suit, 0, ch * 0.92, -cd * 0.5, cw * 0.55, 0.045 * Math.min(1.7, 0.7 + 0.3 * D.traps), cd * 0.36); // bull neck hump
    }
    // emblem (accent glow, original nova-star design)
    if (robot) P(B.chest, emblemGeo(), M.emblem, 0, ch * 0.62, cd + 0.035, 0.048, 0.048, 0.08);
    else if (SK) { const e = SK.emblem; if (e) P(B.chest, emblemGeo(), M.emblem, 0, e[1], e[2] + 0.002, 0.048, 0.048, 0.06, -0.1 + e[3]); }
    else { // emblem sits on the upper chest, pushed out to clear the pecs around it
      const yC = D.chest, te = (D.spine + D.chest - (D.spine + 0.275)) / chestT.len, p = tubePt(chestT, te, 0, 0, yC);
      const z = Math.max(p[2], ...[0.3, -0.3].map(a => tubePt(chestT, te, a, 0, yC)[2]));
      P(B.chest, emblemGeo(), M.emblem, 0, p[1], z + 0.002, 0.048, 0.048, 0.06, -0.1);
    }

    // ================================================================ NECK & HEAD
    const nr = D.neckR;
    if (robot) {
      P(B.neck, cyl(8), M.joint, 0, 0.04, 0, nr, 0.1, nr);
      for (let i = 0; i < 3; i++) P(B.neck, cyl(8), M.sec, 0, 0.0 + i * 0.03, 0, nr * 1.22, 0.012, nr * 1.22);
    } else if (!SK) {
      const neckT = T_({ len: 0.16, radial: R, rings: rr(6), capT: 0.02, capB: 0.02, capSeg: 2,
        ctrl: [[0, nr * 0.92, nr * 0.98, nr * 0.95], [0.45, nr * 0.95, nr * 1.0, nr * 1.0], [1, nr * 1.1, nr * 1.25, nr * 1.15]],
        bumps: [[0.6, 0.5, 0.35, 0.3, nr * 0.1], [-0.6, 0.5, 0.35, 0.3, nr * 0.1]] });
      tube(B.neck, cosmic ? M.suit2 : M.skin, neckT, 0, 0.13, 0.004);
      if (beast) S(B.neck, M.suit, 0, 0.0, -0.04, nr * 1.4, 0.07, nr * 1.1);
    }
    const hr = D.headR, hc = SK ? SK.headCenter : hr * 0.95; // head center height above head pivot
    const HP = HEADP[bodyType] || HEADP.athletic;
    const face = new THREE.Group(); face.name = 'face'; B.head.add(face);
    const faceBasic = new THREE.Group(); faceBasic.name = 'faceBasic'; face.add(faceBasic);
    /** point on the sculpted head surface toward direction (x,y,z), offset outward by off (head-bone space). */
    const surfH = (x, y, z, off = 0) => {
      const l = Math.hypot(x, y, z) || 1; const d = [x / l, y / l, z / l]; const s = headShape(d[0], d[1], d[2], HP);
      return [s[0] * hr + d[0] * off, hc + s[1] * hr + d[1] * off, s[2] * hr + d[2] * off];
    };
    let faceAnchors = null;
    if (robot) {
      P(B.head, bx(), M.skin, 0, hc, 0, hr * 1.7, hr * 1.9, hr * 1.8);
      P(B.head, bx(), M.sec, 0, hc + hr * 0.95, -0.005, hr * 1.4, hr * 0.12, hr * 1.5);
      P(B.head, bx(), M.joint, 0, hc - hr * 0.55, hr * 0.85, hr * 1.2, hr * 0.5, hr * 0.2);
      for (let i = 0; i < 4; i++) P(B.head, box(), M.sec, (i - 1.5) * hr * 0.28, hc - hr * 0.55, hr * 0.96, hr * 0.12, hr * 0.32, hr * 0.04); // grille
      for (const sx of [1, -1]) P(B.head, cyl(10), M.sec, sx * hr * 0.88, hc, 0, hr * 0.35, 0.03, hr * 0.35, 0, 0, Math.PI / 2);
      P(B.head, cyl(6), M.joint, hr * 0.55, hc + hr * 1.1, -hr * 0.3, 0.006, hr * 0.5, 0.006); // antenna stub
      P(faceBasic, bx(), M.visor, 0, hc + hr * 0.12, hr * 0.9, hr * 1.4, hr * 0.28, hr * 0.12);
      faceAnchors = { eyeL: [hr * 0.35, hc + hr * 0.12, hr * 0.96], eyeR: [-hr * 0.35, hc + hr * 0.12, hr * 0.96], eyeRadius: hr * 0.12, mouth: [0, hc - hr * 0.55, hr * 0.96], nose: [0, hc - hr * 0.2, hr * 0.92], browY: hc + hr * 0.35 };
    } else if (SK) {
      faceAnchors = skinnedFaceBasic(SK, faceBasic, M, P, S, spanTo, sphQ, quality, cosmic, beast);
    } else {
      P(B.head, headGeo(bodyType, HP, L.head[0], L.head[1]), M.skin, 0, hc, 0, hr, hr, hr);
      // ears: outer shell + helix rim + lobe
      for (const sx of [1, -1]) {
        const e = surfH(sx, -0.06, -0.08, -0.01 * hr);
        S(B.head, M.skin, e[0] + sx * hr * 0.035, e[1], e[2], hr * 0.065, hr * 0.24, hr * 0.15, -0.12, sx * 0.3, sx * 0.06, sphQ(10, 8));
        if (quality !== 'low') {
          S(B.head, M.skin, e[0] + sx * hr * 0.075, e[1] + hr * 0.03, e[2] - hr * 0.07, hr * 0.04, hr * 0.2, hr * 0.06, -0.15, sx * 0.3, 0, sphQ(8, 6)); // helix fold
          S(B.head, M.skin, e[0] + sx * hr * 0.05, e[1] - hr * 0.19, e[2] + hr * 0.01, hr * 0.045, hr * 0.065, hr * 0.055, 0, 0, 0, sphQ(8, 6)); // lobe
        }
      }
      // nose (in `face`, hidden by masks): bridge + tip + alae
      const eyeD = [0.36, 0.06, 0.93];
      if (!cosmic) {
        const nb = surfH(0, 0.04, 1, -0.03 * hr), nt = surfH(0, -0.24, 1, 0.06 * hr);
        spanTo(face, sphQ(10, 8), M.skin, nb, nt, hr * 0.05, hr * 0.06);                                       // bridge (sunk into the face)
        S(face, M.skin, nt[0], nt[1] + hr * 0.005, nt[2] + hr * 0.005, hr * 0.07, hr * 0.065, hr * 0.065, 0, 0, 0, sphQ(10, 8)); // tip
        for (const sx of [1, -1]) { const a = surfH(sx * 0.1, -0.28, 0.96, 0.012 * hr); S(face, M.skin, a[0], a[1], a[2], hr * 0.05, hr * 0.045, hr * 0.05, 0, 0, sx * 0.3, sphQ(8, 6)); }
        // nostrils (medium/high, human faces): two small flattened dark dimples tucked under the tip, angled down-forward,
        // so the nose reads from below / three-quarter views instead of as a smooth skin lump
        if (!beast && quality !== 'low') for (const sx of [1, -1]) {
          S(face, M.mouth, nt[0] + sx * hr * 0.036, nt[1] - hr * 0.046, nt[2] - hr * 0.004, hr * 0.02, hr * 0.011, hr * 0.03, 0.55, sx * -0.35, 0, sphQ(7, 5));
        }
      }
      // eyes, lids, brows, mouth (faceBasic: replaced by face.js when present)
      const er = hr * 0.125;
      const eyes = {};
      for (const sx of [1, -1]) {
        const s = surfH(sx * eyeD[0], eyeD[1], eyeD[2]);
        const n = new THREE.Vector3(sx * eyeD[0], eyeD[1], eyeD[2]).normalize();
        const c = [s[0] - n.x * er * 0.55, s[1] - n.y * er * 0.55, s[2] - n.z * er * 0.5];
        eyes[sx] = c;
        if (cosmic) { S(faceBasic, M.glow, c[0], c[1], c[2] + er * 0.3, er * 1.15, er * 0.7, er * 0.7, 0, 0, 0, sphQ(10, 8)); continue; }
        S(faceBasic, M.eyeW, c[0], c[1], c[2], er, er, er, 0, 0, 0, sphQ(12, 9));
        S(faceBasic, M.iris, c[0], c[1], c[2] + er * 0.86, er * 0.56, er * 0.58, er * 0.2, 0, 0, 0, sphQ(12, 8));
        if (!beast && quality !== 'low') S(faceBasic, M.pupil, c[0], c[1], c[2] + er * 0.98, er * 0.25, er * 0.27, er * 0.1, 0, 0, 0, sphQ(8, 6));
        if (quality !== 'low') P(faceBasic, lidGeo(Math.max(8, Math.round(14 * L.sph)), Math.max(3, Math.round(5 * L.sph))), M.skin, c[0], c[1], c[2], er * 1.08, er * 1.08, er * 1.08, beast ? 0.75 : 0.42, 0, 0);
        // brow: two ellipsoids following the brow ridge
        const bi = surfH(sx * 0.16, 0.25, 0.97, 0.012 * hr), bm = surfH(sx * 0.36, 0.29, 0.9, 0.014 * hr), bo = surfH(sx * 0.56, 0.24, 0.78, 0.01 * hr);
        const tilt = beast ? 0.06 * hr : 0;
        if (quality === 'low') spanTo(faceBasic, sphQ(10, 6), M.brow, [bi[0], bi[1] - tilt, bi[2]], bo, hr * 0.035, hr * 0.04);
        else {
          spanTo(faceBasic, sphQ(10, 6), M.brow, [bi[0], bi[1] - tilt, bi[2]], bm, hr * 0.035, hr * 0.04);
          spanTo(faceBasic, sphQ(10, 6), M.brow, bm, bo, hr * 0.03, hr * 0.035);
        }
      }
      if (!cosmic) {
        const ul = surfH(0, -0.46, 0.92, 0.012 * hr), ll = surfH(0, -0.55, 0.9, 0.012 * hr);
        S(faceBasic, M.lip, ul[0], ul[1], ul[2], hr * 0.19, hr * 0.038, hr * 0.045, -0.1, 0, 0, sphQ(12, 6));
        S(faceBasic, M.lip, ll[0], ll[1], ll[2], hr * 0.16, hr * 0.045, hr * 0.05, 0.15, 0, 0, sphQ(12, 6));
        const mm = surfH(0, -0.505, 0.93, 0.02 * hr);
        P(faceBasic, box(), M.mouth, mm[0], mm[1], mm[2], hr * 0.3, hr * 0.012, hr * 0.03);
      }
      const mo = surfH(0, -0.5, 0.92), no = surfH(0, -0.24, 1, 0.1 * hr);
      faceAnchors = { eyeL: eyes[1], eyeR: eyes[-1], eyeRadius: er, mouth: mo, nose: no, browY: surfH(0.36, 0.29, 0.9)[1] };
    }

    // ================================================================ ARMS
    for (const [s, sx] of [['L', 1], ['R', -1]]) {
      const sh = B['sh' + s], arm = B['arm' + s], el = B['el' + s], hand = B['hand' + s];
      const ar = D.armR, fr = D.foreR, ua = D.ua, fa = D.fa, hs = D.handS;
      if (robot) {
        P(sh, sphQ(12, 8), M.sec, 0, 0, 0, D.delt * 1.15, D.delt, D.delt * 1.1);
        P(sh, bx(), M.suit2, sx * D.delt * 0.4, D.delt * 0.45, 0, D.delt * 1.6, D.delt * 0.5, D.delt * 1.9, 0, 0, -sx * 0.35);
        P(arm, prismGeo(ua * 0.85, ar, ar * 0.9), M.suit, 0, -ua * 0.08, 0);
        P(arm, bx(), M.suit2, 0, -ua * 0.45, -ar * 0.8, ar * 1.5, ua * 0.5, 0.025);
        P(arm, cyl(8), M.acc, sx * ar * 0.95, -ua * 0.45, 0, 0.008, ua * 0.6, 0.008); // hydraulic line
        P(el, sphQ(9, 7), M.joint, 0, 0, 0, fr * 1.15, fr * 1.15, fr * 1.15);
        P(el, prismGeo(fa * 0.8, fr * 1.05, fr * 0.95), M.suit, 0, -fa * 0.08, 0);
        P(el, prismGeo(fa * 0.45, fr * 1.2, fr * 1.12), M.sec, 0, -fa * 0.5, 0);
        P(el, box(), M.glow, sx * fr * 1.15, -fa * 0.55, 0, 0.006, fa * 0.25, 0.012);
      } else if (!SK) {
        // upper arm: deltoid cap, biceps (front), triceps (back) in one surface
        const uaT = T_({ len: ua, radial: R, rings: rr(14), fs: -1, os: sx, capT: ar * 1.15, capB: fr * 0.75, capSeg: CS,
          ctrl: [[0, ar * 1.02, ar * 1.02, ar * 1.16, ar * 0.92], [0.18, ar * 1.0, ar * 1.02, ar * 1.1, ar * 0.9], [0.55, ar * 0.96, ar * 0.98, ar * 0.98, ar * 0.92],
            [0.88, fr * 1.1, fr * 1.08, fr * 1.08, fr * 1.02], [1, fr * 1.04, fr * 1.04, fr * 1.02, fr * 1.0]],
          bumps: [[Math.PI / 2, 0.07, 1.25, 0.2, ar * 0.3 * (0.45 + 0.55 * m1), 0.12], [0.5, 0.1, 0.7, 0.16, ar * 0.12 * m1], [-0.6, 0.1, 0.6, 0.15, ar * 0.06 * m1],
            [0, 0.5, 0.75, 0.2, ar * 0.22 * m1], [Math.PI, 0.36, 0.85, 0.26, ar * 0.17 * m1], [2.3, 0.28, 0.5, 0.16, ar * 0.08 * m1]] });
        tube(arm, M.suit, uaT, 0, -0.005, 0);
        // shoulder panel: hugs the deltoid and melts into the sleeve (lower edge fades under the arm surface, no lip)
        tube(arm, M.sec, { ...uaT, t1: 0.3, inflate: 0.003, capB: ar * 0.1, rings: rr(7), capSeg: 2, fade: [[0.17, 0.3, 0.08]] }, 0, -0.005, 0);
        S(sh, M.suit, sx * 0.004, -0.01, 0, D.delt * 0.82, D.delt * 0.8, D.delt * 0.85);                  // joint filler
        S(el, M.suit, 0, 0, 0, fr * 1.02, fr * 1.02, fr * 1.02, 0, 0, 0, sphQ(12, 8));                        // elbow
        // forearm: brachioradialis / flexor mass near the elbow, flattened wrist
        const faT = T_({ len: fa, radial: R, rings: rr(12), fs: 1, os: sx, capT: fr * 0.8, capB: fr * 0.45, capSeg: CS,
          ctrl: [[0, fr * 1.02, fr * 1.02, fr * 1.08, fr * 1.04], [0.22, fr * 1.1, fr * 1.0, fr * 1.16, fr * 1.08], [0.62, fr * 0.86, fr * 0.8, fr * 0.94, fr * 0.9], [1, fr * 0.64, fr * 0.58, fr * 0.8, fr * 0.76]],
          bumps: [[0.9, 0.18, 0.7, 0.18, fr * 0.16 * m1], [-1.7, 0.22, 0.8, 0.2, fr * 0.11 * m1]] });
        tube(el, M.suit, faT);
        // glove cuff (secondary) + rim
        tube(el, M.sec, { ...faT, t0: 0.5, inflate: 0.0045, capT: fr * 0.25, capB: fr * 0.42, rings: rr(6), capSeg: 2 });
      }
      if (!SK) buildHand(hand, sx, hs);
    }

    // ---- hands: palm + segmented fingers & thumb (high/medium), mitten fist (low); robot: boxy segments
    function buildHand(hb, sx, hs) {
      const at = (xin, y, z) => [-sx * xin * hs, y * hs, z * hs]; // xin: toward the body (palm side)
      const mG = M.sec; // gloves use the secondary color
      if (robot) {
        P(hb, bx(), M.sec, 0, -0.036 * hs, 0.004, 0.05 * hs, 0.07 * hs, 0.082 * hs);
        P(hb, box(), M.joint, 0, -0.008 * hs, 0, 0.06 * hs, 0.022 * hs, 0.07 * hs);
      } else {
        if (L.fseg) { // palm / back of hand: rounded slab (wide along Z, thin along X)
          const pT = T_({ len: 0.072 * hs, radial: Math.max(10, R - 6), rings: 4, os: sx, capT: 0.01 * hs, capB: 0.014 * hs, capSeg: 2,
            ctrl: [[0, 0.033 * hs, 0.033 * hs, 0.016 * hs, 0.015 * hs], [0.6, 0.041 * hs, 0.041 * hs, 0.018 * hs, 0.017 * hs], [1, 0.039 * hs, 0.039 * hs, 0.016 * hs, 0.015 * hs]] });
          P(hb, tubeGeo(pT), mG, sx * 0.014 * hs, -0.006 * hs, 0.002 * hs, 1, 1, 1, 0, 0, sx * 0.05);
        }
        else S(hb, mG, sx * 0.016 * hs, -0.042 * hs, 0.002 * hs, 0.021 * hs, 0.046 * hs, 0.044 * hs, 0, 0, 0, sphQ(12, 9));
        S(hb, mG, sx * 0.004 * hs, -0.08 * hs, 0, 0.014 * hs, 0.012 * hs, 0.042 * hs, 0, 0, 0, sphQ(10, 6)); // knuckle ridge
        if (L.fseg) S(hb, mG, -sx * 0.012 * hs, -0.062 * hs, 0.004 * hs, 0.011 * hs, 0.014 * hs, 0.034 * hs, 0, 0, 0, sphQ(10, 6)); // finger pads inside the curl
      }
      if (L.fseg === 0) { // mitten
        const fm = at(0.014, -0.074, 0.0), tm = at(0.02, -0.042, 0.04);
        if (robot) P(hb, box(), M.joint, fm[0], fm[1], fm[2], 0.045 * hs, 0.045 * hs, 0.085 * hs);
        else S(hb, mG, fm[0], fm[1], fm[2], 0.026 * hs, 0.028 * hs, 0.046 * hs);
        S(hb, mG, tm[0], tm[1], tm[2], 0.015 * hs, 0.026 * hs, 0.016 * hs, 0.3, 0, 0);
        return;
      }
      const segs = L.fseg >= 3 ? [[0.036, 85], [0.024, 175], [0.019, 245]] : [[0.036, 85], [0.04, 205]];
      for (const f of FING) {
        let p = [-0.004, -0.08 + f.y, f.z], r = f.r, last = null;
        for (const [len0, deg] of segs) {
          const len = len0 * f.l, a = deg * Math.PI / 180;
          const q = [p[0] + Math.sin(a) * len, p[1] - Math.cos(a) * len, p[2]];
          if (robot) spanTo(hb, box(), M.joint, at(...p), at(...q), r * 2.1 * hs, r * 2.1 * hs);
          else segTo(hb, mG, at(...p), at(...q), r * hs, r * 0.92 * hs, L.fr);
          last = [p, q]; p = q; r *= 0.92;
        }
        if (beast && last) { // claws continue the last phalanx
          const [a0, a1] = last, d = [a1[0] - a0[0], a1[1] - a0[1], a1[2] - a0[2]], dl = Math.hypot(...d) || 1;
          const tip = [a1[0] + d[0] / dl * 0.024, a1[1] + d[1] / dl * 0.024, a1[2] + d[2] / dl * 0.024];
          spanTo(hb, coneDown(6), M.claw, at(...a1), at(...tip), r * 0.85 * hs, r * 0.6 * hs, true);
        }
      }
      for (let i = 0; i < THUMB.length - 1; i++) {
        const a = at(...THUMB[i]), b = at(...THUMB[i + 1]), r0 = (0.0125 - i * 0.0013) * hs;
        if (robot) spanTo(hb, box(), M.joint, a, b, r0 * 2.1, r0 * 2.1); else segTo(hb, mG, a, b, r0, r0 * 0.92, L.fr);
      }
    }

    // ================================================================ LEGS (legX is mirrored: local -Z = world front)
    for (const [s, sx] of [['L', 1], ['R', -1]]) {
      const leg = B['leg' + s], kn = B['kn' + s], foot = B['foot' + s];
      const lr = D.legR, kr = D.kneeR, sr = D.shinR, ar = D.ankleR, th = D.thigh, sn = D.shin;
      if (robot) {
        P(leg, sphQ(9, 7), M.joint, 0, 0, 0, lr * 0.9, lr * 0.9, lr * 0.9);
        P(leg, prismGeo(th * 0.85, lr, kr * 1.05), M.suit, 0, -th * 0.06, 0);
        P(leg, bx(), M.suit2, 0, -th * 0.45, -lr * 0.85, lr * 1.3, th * 0.55, 0.03);
        P(kn, sphQ(9, 7), M.joint, 0, 0, 0, kr * 1.05, kr * 1.05, kr * 1.05);
        P(kn, bx(), M.sec, 0, -0.01, kr * 0.9, kr * 1.4, kr * 1.3, 0.04);
        P(kn, prismGeo(sn * 0.55, sr, sr * 0.95), M.suit, 0, -sn * 0.05, 0);
        P(kn, prismGeo(sn * 0.48, sr * 1.15, ar * 1.25), M.sec, 0, -sn * 0.52, 0);
        P(kn, cyl(8), M.acc, 0, -sn * 0.3, -sr * 0.95, 0.009, sn * 0.45, 0.009); // calf piston
        P(foot, bx(), M.sec, 0, -D.ankle * 0.45, D.footL * 0.22, D.footW * 2.1, D.ankle * 0.9, D.footL);
        P(foot, box(), M.sole, 0, -D.ankle + 0.012, D.footL * 0.22, D.footW * 2.2, 0.024, D.footL * 1.04);
        continue;
      }
      if (SK) continue;
      // thigh: quads front (rectus + vastus lateralis/medialis teardrop), hamstrings back
      const thT = T_({ len: th, radial: R, rings: rr(14), fs: -1, os: sx, capT: lr * 0.9, capB: kr * 0.85, capSeg: CS,
        ctrl: [[0, lr * 1.0, lr * 1.06, lr * 1.08, lr * 0.96], [0.28, lr * 0.98, lr * 0.98, lr * 1.02, lr * 0.92], [0.7, kr * 1.32, kr * 1.16, kr * 1.2, kr * 1.22], [1, kr * 1.1, kr * 1.02, kr * 1.08, kr * 1.08]],
        bumps: [[0, 0.45, 0.8, 0.3, lr * 0.12 * m1], [0.95, 0.48, 0.6, 0.28, lr * 0.09 * m1], [-0.8, 0.8, 0.5, 0.11, lr * 0.12 * m1, 0.14],
          [Math.PI, 0.42, 1.0, 0.3, lr * 0.06 * m1], [-1.6, 0.15, 0.6, 0.18, lr * 0.04]] });
      tube(leg, M.suit, thT);
      tube(leg, M.sec, { ...thT, arc: [Math.PI / 2 - 0.2, Math.PI / 2 + 0.2], t0: 0.06, t1: 0.9, inflate: 0.003, rings: rr(10), radial: 3 }); // outer stripe
      S(kn, M.suit, 0, 0, 0, kr * 1.05, kr * 1.05, kr * 1.05, 0, 0, 0, sphQ(12, 8));                       // knee joint filler (hidden transition)
      S(kn, M.suit, 0, -0.012, kr * 0.5, kr * 0.62, kr * 0.68, kr * 0.5, 0, 0, 0, sphQ(10, 8));              // knee cap
      // shin: gastrocnemius heads at the back, tibialis front
      const snT = T_({ len: sn, radial: R, rings: rr(14), fs: 1, os: sx, capT: kr * 0.8, capB: ar * 0.6, capSeg: CS,
        ctrl: [[0, kr * 1.08, kr * 1.02, kr * 1.06, kr * 1.06], [0.3, sr * 0.9, sr * 1.08, sr * 1.0, sr * 1.04], [0.72, ar * 1.3, ar * 1.25, ar * 1.18, ar * 1.22], [1, ar * 1.0, ar * 1.05, ar * 1.0, ar * 1.02]],
        bumps: [[-2.62, 0.3, 0.6, 0.17, sr * 0.26 * m2, 0.13], [2.62, 0.26, 0.55, 0.15, sr * 0.2 * m2, 0.12], [0.45, 0.3, 0.5, 0.3, sr * 0.05]] });
      tube(kn, M.suit, snT);
      // boot shaft (secondary) + rim
      tube(kn, M.sec, { ...snT, t0: 0.5, inflate: 0.005, capT: sr * 0.3, capB: ar * 0.65, rings: rr(7), capSeg: 2 });
      // foot: heel → arch → ball → toe, flat sole
      const fl = D.footL, fw = D.footW, ak = D.ankle, L0 = 0.055 * (fl / 0.26), flen = fl * 0.72 + L0, soleT = 0.02;
      const ftT = T_({ len: flen, radial: R, rings: rr(8), fs: 1, os: sx, capT: ak * 0.45, capB: fw * 0.7, capSeg: CS, flatB: ak * 0.5 - soleT,
        ctrl: [[0, ak * 0.62, ak * 0.5, fw * 0.78, fw * 0.74], [0.28, ak * 0.82, ak * 0.5, fw * 0.86, fw * 0.84], [0.62, ak * 0.5, ak * 0.5, fw * 1.02, fw * 0.96], [1, ak * 0.34, ak * 0.5, fw * 0.82, fw * 0.76]] });
      P(foot, tubeGeo(ftT), M.sec, 0, -ak * 0.5, -L0, 1, 1, 1, -Math.PI / 2, 0, 0);
      P(foot, soleGeo(ftT, sx, L0, soleT + 0.002, 0.003), M.sole, 0, -ak + soleT + 0.002, 0);
      S(foot, M.sec, 0, -ak * 0.1, -0.005, ar * 1.15, ar * 1.0, ar * 1.2, 0, 0, 0, sphQ(10, 8)); // ankle
    }

    // ---- merge pending meshes: one Mesh per (bone, material)
    const m4 = new THREE.Matrix4(), qq = new THREE.Quaternion(), e = new THREE.Euler(), v = new THREE.Vector3(), sc = new THREE.Vector3(), bb = new THREE.Box3(), bs = new THREE.Vector3();
    const flush = (list) => {
      const byBone = new Map();
      for (const p of list) {
        if (!byBone.has(p.bone)) byBone.set(p.bone, new Map());
        const mm = byBone.get(p.bone); if (!mm.has(p.m)) mm.set(p.m, []); mm.get(p.m).push(p);
      }
      for (const [bone, mm] of byBone) {
        for (const [m, items] of mm) {
          const tile = m.userData && m.userData.texTile;
          const gs = items.map(p => {
            const g = p.g.index ? p.g.clone() : p.g.clone().setIndex([...Array(p.g.attributes.position.count).keys()]);
            g.userData = {};
            for (const name of Object.keys(g.attributes)) if (name !== 'position' && name !== 'normal' && name !== 'uv') g.deleteAttribute(name);
            if (!g.attributes.uv) g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2));
            if (!g.attributes.normal) g.computeVertexNormals();
            g.clearGroups();
            m4.compose(v.set(p.x, p.y, p.z), p.q || qq.setFromEuler(e.set(p.rx, p.ry, p.rz)), sc.set(p.sx, p.sy, p.sz));
            g.applyMatrix4(m4);
            if (tile) { // constant texel density: scale UVs to the primitive's size (integer wraps keep lathe seams seamless)
              bb.setFromBufferAttribute(g.attributes.position); bb.getSize(bs);
              const U = Math.max(1, Math.round(Math.PI * (bs.x + bs.z) / 2 / tile)), V = Math.max(0.25, bs.y / tile);
              const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * U, uv.getY(i) * V);
            }
            return g;
          });
          let merged = gs.length === 1 ? gs[0] : mergeGeometries(gs, false);
          if (!merged) { for (const g of gs) bone.add(new THREE.Mesh(g, m)); continue; }
          if (merged !== gs[0]) for (const g of gs) g.dispose();
          merged.userData = { shared: false };
          merged.computeBoundingSphere();
          const mesh = new THREE.Mesh(merged, m); mesh.name = bone.name + '_body';
          bone.add(mesh);
        }
      }
    };
    flush(pending); pending = [];

    // ---------------- rig object
    const updaters = [];
    root.updateMatrixWorld(true);
    // natural head top (unscaled) → uniform scale to requested height
    const headTop = new THREE.Vector3(0, hc + hr * 1.06, 0); B.head.localToWorld(headTop);
    if (SK) headTop.y = SK.top; // real top of the skinned head (bind pose = rest pose for the head)
    const s = height / Math.max(0.5, headTop.y);
    scaler.scale.setScalar(s);
    root.updateMatrixWorld(true);
    const headC = new THREE.Vector3(0, hc, 0); B.head.localToWorld(headC);

    rig = {
      root, bones: B, scaler, face, faceBasic, hair: null,
      body: bodyType, spec, colors: C, quality, lod: quality,
      height, scale: s, headY: height, headCenterY: headC.y,
      radius: Math.min(1.3, Math.max(0.35, D.radius * Math.pow(height / D.defHeight, 0.9))),
      dims: SK ? { ...D, headR: SK.hr, headRProc: D.headR, headWarp: SK.warp, headCenter: hc, hipsY, face: faceAnchors, grip: SK.grip }
        : { ...D, headCenter: hc, hipsY, face: faceAnchors },
      // sculpted head surface (unit direction → head-radius units, centre at origin) so hair/headgear can hug the real head
      headShape: robot ? null : SK ? BM.headShapeFn(bodyType, SK.hr) : (x, y, z) => headShape(x, y, z, HP),
      skinned: !!SK, skin: SK ? SK.mesh : null, skinBindDev: SK ? SK.dev : 0,
      // rest-frame body triangles per pivot (skinned bodies have no '<bone>_body' meshes): parts.js / face.js fit against these
      bodyProbe: SK ? (name) => SK.probe(name) : null,
      /** skinned body: current pose baked into a plain geometry (position + normal, local to rig.skin, i.e. draw it with
       *  rig.skin.matrixWorld) for effects that copy meshes (afterimages); pass the previous result to reuse its buffers. */
      skinSnapshot: SK ? (out) => skinSnapshot(SK.mesh, out) : null,
      /** skinned body: hide the part skinned to pivot `name` (e.g. 'handR' under an arm cannon) by collapsing its bone */
      hideSkinPart: SK ? (name) => { const b = SK.skeleton.bones.find(o => o.parent === B[name]); if (b) b.scale.setScalar(1e-3); return !!b; } : () => false,
      materials: scope.list, glowMats: [], updaters,
      setTint: null, dispose: null,
    };
    root.userData.rig = rig;

    // cosmic twinkle
    if (cosmic) {
      const sm = M.suit, base = sm.emissiveIntensity;
      updaters.push((dt, t) => { if (!rig._tinted) sm.emissiveIntensity = base + Math.sin(t * 2.3) * 0.5; if (sm.emissiveMap) sm.emissiveMap.offset.y = (t * 0.01) % 1; });
    }

    // ---------------- face (face.js): replaces the built-in eyes/brows/mouth when it provides a faceRig
    if (typeof Face.buildFace === 'function') {
      try {
        const fr = Face.buildFace(rig, spec);
        // robots attach rig.faceRig on the next microtask; faceBuilt tells parts (eyes_glow) that face.js draws the eyes
        rig.faceBuilt = !!(rig.faceRig || (fr && typeof fr === 'object'));
        if (rig.faceRig) { face.remove(faceBasic); faceBasic.traverse(o => { if (o.geometry && !o.geometry.userData?.shared) o.geometry.dispose(); }); rig.faceBasic = null; }
      } catch (err) { console.warn('[humanoid] buildFace failed', err && err.message); }
    }

    // ---------------- hair: secondary.js addHair when available, built-in cap otherwise
    const covered = spec.parts.some(p => p && HEAD_COVER.has(p.type));
    const style = typeof spec.hair === 'string' ? spec.hair : (robot || cosmic ? null : 'short');
    if (!covered && style && style !== 'bald' && !robot) {
      let done = false;
      if (typeof Sec.addHair === 'function') {
        try { const h = Sec.addHair(rig, style, col('hair')); done = true; if (h && h.isObject3D) rig.hair = h; } catch (err) { console.warn('[humanoid] addHair failed', err && err.message); }
      }
      if (!done) {
        const hair = new THREE.Group(); hair.name = 'hair'; B.head.add(hair); rig.hair = hair;
        const hm = (g, x, y, z, sx, sy, sz, rx = 0, rz = 0) => P(hair, g, M.hair, x, y, z, sx, sy, sz, rx, 0, rz);
        const cw2 = Math.round(20 * L.sph), chh = Math.round(9 * L.sph);
        hm(capHair(Math.max(10, cw2), Math.max(5, chh)), 0, hc + hr * 0.1, -hr * 0.05, hr * 0.99, hr * 1.04, hr * 1.1, -0.42);
        hm(sphQ(14, 9), 0, hc + hr * 0.86, hr * 0.36, hr * 0.62, hr * 0.24, hr * 0.48, -0.35);   // front swoop
        hm(sphQ(14, 9), 0, hc + hr * 0.05, -hr * 0.5, hr * 0.88, hr * 0.7, hr * 0.56);            // back volume
        for (const sx of [1, -1]) {
          hm(sphQ(10, 7), sx * hr * 0.8, hc + hr * 0.15, -hr * 0.12, hr * 0.2, hr * 0.42, hr * 0.5);  // sides
          if (quality !== 'low') hm(sphQ(10, 7), sx * hr * 0.34, hc + hr * 0.78, hr * 0.42, hr * 0.32, hr * 0.16, hr * 0.32, -0.5, sx * 0.4); // fringe tufts
        }
        flush(pending); pending = [];
      }
    }

    // ---------------- parts (another module); guarded so a broken part never breaks the hero
    for (const part of spec.parts) {
      if (!part || !part.type) continue;
      try {
        if (typeof Parts.addPart === 'function') Parts.addPart(rig, part, C);
      } catch (err) { console.warn('[humanoid] part failed', part.type, err && err.message); }
    }
  } finally {
    endMatScope();
  }

  // collect materials (incl. ones parts created themselves) + glow list, shadows
  const shadows = !!globalThis.__NL_SHADOWS;
  const mats = new Set(rig.materials);
  rig.root.traverse(o => {
    if (!o.isMesh && !o.isPoints && !o.isLine && !o.isSprite) return;
    o.castShadow = shadows && o.isMesh; o.receiveShadow = false;
    for (const m of (Array.isArray(o.material) ? o.material : [o.material])) if (m) mats.add(m);
  });
  rig.materials = [...mats];
  rig.glowMats = rig.materials.filter(m => m.userData && m.userData.glow);
  if (quality === 'low' && !(opts && opts.darkRim === false)) lowDarkRim(rig, spec.colors, !!(opts && opts.darkRim === true));
  rig.tris = triCount(rig.root);

  // ---------------- tint (hit flash / freeze) & dispose
  const saved = new Map();
  rig.setTint = (hex) => {
    if (hex == null || hex === false) {
      for (const [m, o] of saved) { if (o.emissive) { m.emissive.copy(o.emissive); m.emissiveIntensity = o.ei; } else if (o.color) m.color.copy(o.color); }
      saved.clear(); rig._tinted = false; return;
    }
    const c = new THREE.Color(hex);
    // pick up materials added after build (e.g. parts creating materials lazily)
    rig.root.traverse(o => { if (o.material) for (const m of (Array.isArray(o.material) ? o.material : [o.material])) if (m && !rig.materials.includes(m)) rig.materials.push(m); });
    for (const m of rig.materials) {
      if (!saved.has(m)) saved.set(m, m.emissive ? { emissive: m.emissive.clone(), ei: m.emissiveIntensity } : (m.color ? { color: m.color.clone() } : {}));
      const o = saved.get(m);
      if (m.emissive) { m.emissive.copy(c); m.emissiveIntensity = 0.9; }
      else if (m.color && o.color) m.color.copy(o.color).lerp(c, 0.6);
    }
    rig._tinted = true;
  };
  rig.dispose = () => {
    rig.updaters.length = 0;
    if (rig.skin && rig.skin.skeleton) { try { rig.skin.skeleton.dispose(); } catch (e) { /* ignore */ } }
    const done = new Set();
    rig.root.traverse(o => {
      if (o.geometry && !(o.geometry.userData && o.geometry.userData.shared) && !done.has(o.geometry)) { done.add(o.geometry); o.geometry.dispose(); }
      if (o.material) for (const m of (Array.isArray(o.material) ? o.material : [o.material])) {
        if (!m || done.has(m) || (m.userData && m.userData.globalCached)) continue;
        done.add(m);
        for (const k of ['map', 'emissiveMap', 'alphaMap', 'normalMap', 'roughnessMap', 'metalnessMap', 'bumpMap']) { const t = m[k]; if (t && !(t.userData && t.userData.shared) && !done.has(t)) { done.add(t); t.dispose(); } }
        m.dispose();
      }
    });
    rig.root.parent && rig.root.parent.remove(rig.root);
  };
  return rig;
}
