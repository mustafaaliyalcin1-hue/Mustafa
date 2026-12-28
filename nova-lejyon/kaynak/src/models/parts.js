// NOVA LEJYON — procedural hero parts (helmets, armor, capes, wings, weapons, fx) built from three.js primitives.
// Exports: PART_TYPES (v1 + v2 PartTypes), PART_TYPES_V1, PART_TYPES_V2, addPart(rig, part, colors), ready (Promise),
//          partQuality(rig) → 'low'|'medium'|'high'|'ultra'.
//
// v2 (parts-v2a):
//  - v2 PartTypes (CONTRACT_V2 §2) are built by parts2.js `addPart2(rig, part, colors)` (agent parts-v2b). parts2.js is an
//    optional peer loaded with a guarded dynamic import. Until it is loaded (or if it is missing / returns nothing), a v2
//    type is built as its closest v1 look-alike (cheap 'low' geometry, element-tinted for fx) and, once parts2 arrives,
//    swapped for the real part on the same rig. A missing parts2 is reported once with console.warn.
//  - Quality: rig.quality (humanoid v2) or globalThis.__NL_QUALITY ('low'|'medium'|'high'|'ultra'; 'ultra' only via the
//    global). Segment counts, bevels and small details scale with it; geometry caches are keyed per quality.
//  - The most used v1 parts (helmets, masks, capes, scarf, shoulder pads, chest pieces, wings, bracers/gauntlets/greaves/
//    boots/belt and sword/katana/spear/staff/pistol/rifle/bow) were rebuilt: head pieces conform to the v2 skull shape,
//    bevelled plates, panel grooves, rivets, trims, emissive accents, material kinds from materials.js (metal/fabric/
//    leather/visor detail maps). Capes use the cloth solver below with pleats, hem trim and a shoulder mantle; when
//    secondary.js exposes addCloth(rig, bone, opts) → Object3D it is used instead.
//
// Conventions (matching humanoid.js):
//  - Parts are modelled in "reference units" for the ~1.85 m athletic figure (REF below) and attached to bone pivots.
//    rig.scaler already scales the skeleton, so a wrapper group per part only adapts to body proportions (rig.dims)
//    and to part.size. Rigs without a scaler (plain test rigs) are scaled by rig.height/1.85.
//  - Every piece is modelled for the hero's LEFT side (+X = outward). Right-side pieces get a mirrored wrapper
//    (scale.x = -1); three.js flips face culling for negative determinants. Mirrored bone frames (armL/R, legL/R
//    live under a scale.z=-1 node) are detected from the world matrix and compensated, so pieces use the normal
//    frame (+Y up, +Z forward) everywhere.
//  - Geometry is merged per material and cached (materials.geo → userData.shared). Only animated cloth/ripple
//    geometry is per rig (and disposed by rig.dispose()).
//  - Animated parts push (dt, t) => {} into rig.updaters (the animator calls them). Glow materials get userData.glow.
//  - Held weapons are added inside rig.bones.weaponR/weaponL (the animator rotates that node); the part group is also
//    exposed as rig.weaponGroups.R/L, and an arm cannon's muzzle as rig.muzzles.R/L.
//  - Unknown types → console.warn and return null. Nothing here ever throws.
import * as THREE from 'three';
import * as M from './materials.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

// Optional peers (guarded dynamic imports: a missing file never breaks the build or Node tests).
let P2 = null, SEC = null, p2Loaded = false;
/** Resolves once parts2.js / secondary.js are loaded or known to be missing (v2 parts built before are then upgraded). */
export const ready = Promise.all([
  (async () => { try { P2 = await import('./parts2.js'); } catch (e) { P2 = null; } p2Loaded = true; flushPendingV2(); })(),
  (async () => { try { SEC = await import('./secondary.js'); } catch (e) { SEC = null; } })(),
]).then(() => undefined, () => undefined);

const PI = Math.PI, TAU = PI * 2, HALF = PI / 2;
// quality → segment multiplier
const QK = { low: 0.5, medium: 0.75, high: 1, ultra: 1.2 };
/** Part quality of a rig: rig.quality/lod (humanoid v2) or globalThis.__NL_QUALITY; 'ultra' only when the global says so. */
export function partQuality(rig) {
  const g = globalThis.__NL_QUALITY;
  let q = (rig && (rig._partQ || rig.quality || rig.lod)) || g || 'high';
  if (q === 'high' && g === 'ultra') q = 'ultra';
  return QK[q] ? q : 'high';
}
const BEVSEG = { low: 0, medium: 1, high: 2, ultra: 3 };
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const lerp = (a, b, t) => a + (b - a) * t;
const fin = (v, d) => (Number.isFinite(v) ? v : d);

// Reference body (same numbers as humanoid.js BASE, athletic body).
const REF = {
  headR: 0.115, headCenter: 0.109, chestW: 0.21, chestD: 0.14, chest: 0.32, shoulderW: 0.235, shoulderY: 0.285, delt: 0.072,
  ua: 0.30, fa: 0.27, armR: 0.054, foreR: 0.046, handS: 1, thigh: 0.45, shin: 0.43, ankle: 0.075, legR: 0.085, shinR: 0.062,
  footL: 0.26, footW: 0.052, waistW: 0.135, waistD: 0.095, pelvisW: 0.165, hipW: 0.098, neckR: 0.05,
};
// Torso radius profile in chest-bone coordinates (y → half width); depth ≈ width * 0.667 plus pecs.
// (v2: matched to humanoid v2's chest tube profile)
const TORSO = [[-0.03, 0.133], [0.05, 0.143], [0.12, 0.195], [0.18, 0.208], [0.235, 0.21], [0.275, 0.2], [0.31, 0.165], [0.34, 0.1], [0.36, 0.06]];
function torsoR(y) {
  if (y <= TORSO[0][0]) return TORSO[0][1];
  for (let i = 1; i < TORSO.length; i++) if (y <= TORSO[i][0]) { const [y0, r0] = TORSO[i - 1], [y1, r1] = TORSO[i]; return lerp(r0, r1, (y - y0) / (y1 - y0)); }
  return TORSO[TORSO.length - 1][1];
}
/** Point on (just above) the chest surface. phi: 0 = front, +PI/2 = hero's left. */
function torsoPt(phi, y, off = 0.012) {
  const rx = torsoR(y), pec = 0.03 * Math.exp(-Math.pow((y - 0.215) / 0.075, 2)) * Math.max(0, Math.cos(phi));
  const rz = rx * 0.667 + pec;
  return [(rx + off) * Math.sin(phi), y, (rz + off) * Math.cos(phi)];
}

// ---------------------------------------------------------------- small deterministic RNG
function rng(seed) { let s = seed >>> 0 || 1; return () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

// ---------------------------------------------------------------- geometry helpers
const box = (w, h, d) => new THREE.BoxGeometry(w, h, d);
const cyl = (rt, rb, h, seg = 12, open = false, ts = 0, tl = TAU) => new THREE.CylinderGeometry(rt, rb, h, seg, 1, open, ts, tl);
const cone = (r, h, seg = 8, hs = 1) => new THREE.ConeGeometry(r, h, seg, hs);
const sph = (r, ws = 12, hs = 8, ps = 0, pl = TAU, ts = 0, tl = PI) => new THREE.SphereGeometry(r, ws, hs, ps, pl, ts, tl);
const tor = (R, r, rs = 6, ts = 16, arc = TAU) => new THREE.TorusGeometry(R, r, rs, ts, arc);
const octa = (r) => new THREE.OctahedronGeometry(r, 0);
const lathe = (pts, seg = 16, ps = 0, pl = TAU) => new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(p[0], p[1])), seg, ps, pl);
function poly(pts) { const s = new THREE.Shape(); s.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) s.lineTo(pts[i][0], pts[i][1]); s.closePath(); return s; }
function ext(shape, depth, bev = 0, curveSegments = 6) {
  const g = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: bev > 0, bevelThickness: bev, bevelSize: bev * 0.8, bevelSegments: 1, curveSegments });
  g.translate(0, 0, -depth / 2);
  return g;
}

const _m4 = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _p = new THREE.Vector3(), _s = new THREE.Vector3();
const _Y = new THREE.Vector3(0, 1, 0);
/** Tilt (x, z) first, then yaw y — Euler order YXZ. */
const ya = (x, y, z = 0) => new THREE.Quaternion().setFromEuler(new THREE.Euler(x, y, z, 'YXZ'));
/** Quaternion rotating +Y onto direction d. */
function qdir(x, y, z) { return new THREE.Quaternion().setFromUnitVectors(_Y, new THREE.Vector3(x, y, z).normalize()); }
function flipWinding(g) {
  for (const name of ['position', 'normal', 'uv']) {
    const a = g.attributes[name]; if (!a) continue;
    const n = a.itemSize, arr = a.array;
    for (let i = 0; i + 2 < a.count; i += 3) for (let k = 0; k < n; k++) { const t = arr[(i + 1) * n + k]; arr[(i + 1) * n + k] = arr[(i + 2) * n + k]; arr[(i + 2) * n + k] = t; }
  }
}
/** Transformed, non-indexed copy (position/normal/uv only). r: Euler array or Quaternion; s: number or [x,y,z]. */
function T(g, p = [0, 0, 0], r = [0, 0, 0], s = 1) {
  const c = g.index ? g.toNonIndexed() : g.clone();
  for (const k of Object.keys(c.attributes)) if (k !== 'position' && k !== 'normal' && k !== 'uv') c.deleteAttribute(k);
  if (!c.attributes.normal) c.computeVertexNormals();
  if (!c.attributes.uv) c.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(c.attributes.position.count * 2), 2));
  const q = r && r.isQuaternion ? _q.copy(r) : _q.setFromEuler(_e.set(r[0] || 0, r[1] || 0, r[2] || 0));
  if (typeof s === 'number') _s.set(s, s, s); else _s.set(s[0], s[1], s[2]);
  _m4.compose(_p.set(p[0], p[1], p[2]), q, _s);
  c.applyMatrix4(_m4);
  if (_m4.determinant() < 0) flipWinding(c);
  c.clearGroups(); c.userData = {};
  return c;
}
/** Transform a list of already-T'd geometries again (in place copies). */
const xf = (list, p, r, s) => list.map(g => { const o = T(g, p, r, s); g.dispose(); return o; });
const mirX = (list) => list.map(g => T(g, [0, 0, 0], [0, 0, 0], [-1, 1, 1]));
function merge(list) {
  const arr = list.filter(Boolean).map(g => {
    const extra = Object.keys(g.attributes).some(k => k !== 'position' && k !== 'normal' && k !== 'uv');
    if (g.index || extra || !g.attributes.normal || !g.attributes.uv) { const o = T(g); g.dispose(); return o; }
    return g;
  });
  if (!arr.length) return null;
  if (arr.length === 1) return arr[0];
  const g = mergeGeometries(arr, false);
  for (const a of arr) a.dispose();
  return g;
}
/** Tapered tube swept along a CatmullRom curve. rFn(u) → radius. */
function sweep(pts, segs = 16, radial = 6, rFn = () => 0.02, tension) {
  const curve = pts instanceof THREE.Curve ? pts : new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(p[0], p[1], p[2])), false, tension != null ? 'catmullrom' : 'centripetal', tension ?? 0.5);
  const fr = curve.computeFrenetFrames(segs, false);
  const pos = [], uv = [], idx = [];
  for (let i = 0; i <= segs; i++) {
    const u = i / segs, p = curve.getPointAt(u), r = Math.max(0.0005, rFn(u)), N = fr.normals[i], B = fr.binormals[i];
    for (let j = 0; j <= radial; j++) {
      const a = j / radial * TAU, cx = Math.cos(a), sx = Math.sin(a);
      pos.push(p.x + r * (cx * N.x + sx * B.x), p.y + r * (cx * N.y + sx * B.y), p.z + r * (cx * N.z + sx * B.z));
      uv.push(j / radial, u);
    }
  }
  for (let i = 0; i < segs; i++) for (let j = 0; j < radial; j++) {
    const a = i * (radial + 1) + j, b = a + radial + 1;
    idx.push(a, a + 1, b, b, a + 1, b + 1);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx); g.computeVertexNormals();
  return g;
}
/** Parametric surface patch f(u,v) → [x,y,z]; oriented so normals point away from `center`. skip(u,v) drops quads (holes). */
function patch(nu, nv, f, center = [0, 0, 0], skip = null) {
  const pos = [], uv = [], idx = [];
  for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const p = f(i / nu, j / nv); pos.push(p[0], p[1], p[2]); uv.push(i / nu, j / nv); }
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) {
    if (skip && skip((i + 0.5) / nu, (j + 0.5) / nv)) continue;
    const a = j * (nu + 1) + i, b = a + nu + 1; idx.push(a, a + 1, b, b, a + 1, b + 1);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx); g.computeVertexNormals();
  // orientation: majority vote of (p - center)·n over all vertices
  const P = g.attributes.position, Nn = g.attributes.normal;
  let dot = 0;
  for (let k = 0; k < P.count; k++) dot += (P.getX(k) - center[0]) * Nn.getX(k) + (P.getY(k) - center[1]) * Nn.getY(k) + (P.getZ(k) - center[2]) * Nn.getZ(k);
  if (dot < 0) { const ia = g.index.array; for (let k = 0; k < ia.length; k += 3) { const t = ia[k + 1]; ia[k + 1] = ia[k + 2]; ia[k + 2] = t; } g.computeVertexNormals(); }
  return g;
}
/** Elongated crystal (octahedron) with its tip pointing along dir. */
const crystal = (p, dir, len = 0.07, w = 0.022) => T(octa(1), p, qdir(...dir), [w, len, w]);
/** Cone whose BASE sits at p and tip points along dir. */
function spike(p, dir, r, h, seg = 5) { const g = cone(r, h, seg); g.translate(0, h / 2, 0); return T(g, p, qdir(...dir)); }

/** Extrusion whose bevel / curve resolution follows the part quality (centered on z). */
function extQ(shape, depth, bev, q, curve = 6) {
  const bs = BEVSEG[q] ?? 2;
  const g = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: bev > 0 && bs > 0, bevelThickness: bev, bevelSize: bev * 0.8,
    bevelSegments: Math.max(1, bs), curveSegments: Math.max(2, Math.round(curve * (QK[q] || 1))) });
  g.translate(0, 0, -depth / 2);
  return g;
}
/** Rounded-rectangle Shape (w × h, corner radius r) centered at the origin. */
function rrect(w, h, r) {
  const s = new THREE.Shape(), x = -w / 2, y = -h / 2; r = Math.min(r, w / 2, h / 2);
  s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r); s.lineTo(x + w, y + h - r);
  s.quadraticCurveTo(x + w, y + h, x + w - r, y + h); s.lineTo(x + r, y + h); s.quadraticCurveTo(x, y + h, x, y + h - r);
  s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y);
  return s;
}
/** Thin box from a to b (cross-section w × h; h along `up`-ish). Used for grooves, edge strips, struts. */
function bar(a, b, w, h = w) {
  const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2], L = Math.hypot(dx, dy, dz) || 1e-4;
  return T(box(w, L, h), [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2], qdir(dx, dy, dz));
}
/** Average normals of coincident vertices (UV seams / poles) so curved shells shade without visible seams. */
function smoothSeams(g) {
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
    for (const i of l) { v.x += n.getX(i); v.y += n.getY(i); v.z += n.getZ(i); }
    if (v.lengthSq() < 1e-12) continue;
    v.normalize();
    for (const i of l) n.setXYZ(i, v.x, v.y, v.z);
  }
  n.needsUpdate = true;
  return g;
}

// ---------------------------------------------------------------- v2 skull (mirrors humanoid v2 headShape) for conforming head pieces
// Head-part wrapper space: origin = head center, radius REF.headR (the wrapper scales to the real head).
const HEADP = {
  athletic: { jaw: 1, chin: 0.06, cheek: 0.035, brow: 0.035 }, slim: { jaw: 0.92, chin: 0.05, cheek: 0.04, brow: 0.025 },
  heavy: { jaw: 1.15, chin: 0.05, cheek: 0.03, brow: 0.035 }, brute: { jaw: 1.25, chin: 0.08, cheek: 0.04, brow: 0.06 },
  giant: { jaw: 1.15, chin: 0.07, cheek: 0.035, brow: 0.05 }, cosmic: { jaw: 0.9, chin: 0.04, cheek: 0.05, brow: 0.02 },
  beast: { jaw: 1.3, chin: 0.09, cheek: 0.05, brow: 0.09 }, robot: { jaw: 1, chin: 0, cheek: 0, brow: 0, box: true },
};
const sst = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
/** Unit-head surface point for unit direction (x,y,z). smooth: no sockets/cheekbones (helmet shells). */
function skull(x, y, z, P, smooth) {
  if (P.box) { // humanoid robot head = box 1.7 × 1.9 × 1.8 hr → rounded super-ellipsoid hull
    const k = 1 / Math.pow(Math.pow(Math.abs(x) / 0.97, 6) + Math.pow(Math.abs(y) / 1.07, 6) + Math.pow(Math.abs(z) / 1.02, 6), 1 / 6);
    return [x * k, y * k, z * k];
  }
  let X = x * 0.9, Y = y * 1.04, Z = z * 0.98;
  if (z < 0) { Z *= 1 + 0.07 * -z; Y += 0.04 * -z * Math.max(0, y); }
  const low = sst(0.05, -0.9, y), front = Math.max(0, z);
  X *= 1 - low * (0.3 - 0.14 * (P.jaw - 1)) * (0.55 + 0.45 * front);
  if (z > 0) Z += P.chin * sst(-0.35, -0.95, y) * z * (1 - Math.min(1, Math.abs(x)));
  if (y < -0.5 && z < 0.3) Y *= 1 - 0.16 * sst(0.3, -0.7, z) * sst(-0.5, -1, y);
  if (z > 0.55) Z -= 0.07 * ((z - 0.55) / 0.45) * (1 - Math.min(1, Math.abs(x))) * (1 - low * 0.5);
  let k = 1;
  const g = (cx, cy, cz, wx, wy, wz, h) => h * Math.exp(-(((x - cx) / wx) ** 2 + ((y - cy) / wy) ** 2 + ((z - cz) / wz) ** 2));
  if (!smooth) {
    for (const sx of [1, -1]) { k += g(sx * 0.6, -0.12, 0.78, 0.26, 0.2, 0.3, P.cheek); k += g(sx * 0.36, 0.05, 0.93, 0.17, 0.14, 0.2, -0.045); k += g(sx * 0.92, 0.22, 0.32, 0.25, 0.3, 0.3, -0.025); }
    k += g(0, 0.24, 0.97, 0.55, 0.11, 0.25, P.brow);
    k += g(0, -0.6, 0.85, 0.35, 0.2, 0.3, P.chin * 0.4);
  } else {
    k += g(0, 0.24, 0.97, 0.55, 0.11, 0.25, Math.max(0, P.brow)) + Math.max(0, P.cheek) * 0.6; // hull over brow & cheekbones
  }
  return [X * k, Y * k, Z * k];
}
/** Head-space point toward (x,y,z), `off` above the (REF-sized) skull. */
function headPt(x, y, z, off, P, smooth = false) {
  const l = Math.hypot(x, y, z) || 1; x /= l; y /= l; z /= l;
  const s = skull(x, y, z, P, smooth), R = REF.headR;
  return [s[0] * R + x * off, s[1] * R + y * off, s[2] * R + z * off];
}
/** Direction from azimuth (0 = front/+Z, +HALF = hero's left) and elevation (+ up). */
const dirAE = (az, el) => [Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el)];
/** Conforming head patch over [az0,az1] × [el0,el1]. */
function headPatch(nu, nv, az0, az1, el0, el1, off, P, smooth, skip, offFn) {
  return patch(nu, nv, (u, v) => { const d = dirAE(lerp(az0, az1, u), lerp(el0, el1, v)); return headPt(d[0], d[1], d[2], offFn ? offFn(u, v) : off, P, smooth); }, [0, 0, 0], skip);
}
/** Closed conforming head shell (sphere topology) with offset `off`; shape(x,y,z) may add a design offset. */
function headShell(ws, hs, off, P, smooth = true, extra) {
  const g = new THREE.SphereGeometry(1, ws, hs), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    const r = headPt(x, y, z, off + (extra ? extra(x, y, z) : 0), P, smooth);
    p.setXYZ(i, r[0], r[1], r[2]);
  }
  g.computeVertexNormals();
  return smoothSeams(g);
}
/** Polyline (list of points) as a tapered tube along the head surface (offset `off`). */
function headLine(aes, off, P, r, segs = 12, radial = 5, smooth = true) {
  return sweep(aes.map(([az, el]) => { const d = dirAE(az, el); return headPt(d[0], d[1], d[2], off, P, smooth); }), segs, radial, typeof r === 'function' ? r : () => r);
}

const localGeo = new Map();
function G(key, fn) {
  try { if (typeof M.geo === 'function') return M.geo('part:' + key, fn); } catch (e) { /* fall back */ }
  let g = localGeo.get(key); if (!g) { g = fn(); g.userData.shared = true; localGeo.set(key, g); } return g;
}
const LAYERS = new Map();
/** Cached { materialName: mergedGeometry } for a builder key. */
function layers(key, build) {
  let L = LAYERS.get(key);
  if (!L) {
    L = {};
    const raw = build() || {};
    for (const name of Object.keys(raw)) {
      const g = merge(raw[name]);
      if (!g) continue;
      g.computeBoundingSphere(); g.userData.shared = true; L[name] = g;
    }
    LAYERS.set(key, L);
  }
  return L;
}

// ---------------------------------------------------------------- textures
let _spark;
function sparkTex() {
  if (_spark !== undefined) return _spark;
  _spark = null;
  try {
    if (typeof document !== 'undefined' && document.createElement) {
      const cv = document.createElement('canvas'); cv.width = cv.height = 32;
      const g = cv.getContext('2d');
      if (g) {
        const gr = g.createRadialGradient(16, 16, 0, 16, 16, 16);
        gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.25, 'rgba(255,255,255,0.7)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
        g.fillStyle = gr; g.fillRect(0, 0, 32, 32);
        _spark = new THREE.CanvasTexture(cv); _spark.userData.shared = true;
      }
    }
  } catch (e) { _spark = null; }
  return _spark;
}

// ---------------------------------------------------------------- materials
const FALLBACK_COLORS = { primary: '#3a4f9a', secondary: '#c9d2e0', accent: '#ffc640', skin: '#d9a27c', glow: '#66e0ff', hair: '#2a1d16' };
const fbMats = new Map();
function hexOf(colors, key) {
  try { if (typeof M.colorOf === 'function') return M.colorOf(colors, key); } catch (e) { /* fall back */ }
  if (typeof key === 'string' && key[0] === '#') return key;
  return (colors && colors[key]) || FALLBACK_COLORS[key] || (colors && colors.primary) || FALLBACK_COLORS.primary;
}
function shadeHex(hex, amt) {
  try { if (typeof M.shade === 'function') return M.shade(hex, amt); } catch (e) { /* fall back */ }
  const c = new THREE.Color(hex); if (amt >= 0) c.lerp(new THREE.Color(1, 1, 1), amt); else c.multiplyScalar(1 + amt); return '#' + c.getHexString();
}
function stdMat(hex, o = {}) {
  try { if (typeof M.mat === 'function') return M.mat(hex, o); } catch (e) { /* fall back */ }
  const key = hex + JSON.stringify(o);
  let m = fbMats.get(key);
  if (!m) {
    const g = o.glow === true ? 1.8 : (typeof o.glow === 'number' ? o.glow : 0);
    m = new THREE.MeshStandardMaterial({ color: hex, metalness: o.metal ?? 0.15, roughness: o.rough ?? 0.55, flatShading: !!o.flat });
    if (g) { m.emissive = new THREE.Color(hex); m.emissiveIntensity = g; m.toneMapped = false; m.userData.glow = true; }
    else if (o.emissive) { m.emissive = new THREE.Color(o.emissive); m.emissiveIntensity = o.emissiveIntensity ?? 0.35; }
    if (o.opacity != null && o.opacity < 1) { m.transparent = true; m.opacity = o.opacity; m.depthWrite = false; }
    if (o.side) m.side = o.side === 'double' ? THREE.DoubleSide : o.side === 'back' ? THREE.BackSide : o.side;
    fbMats.set(key, m);
  }
  return m;
}
function glowMatOf(hex, i = 2) {
  try { if (typeof M.glowMat === 'function') return M.glowMat(hex, i); } catch (e) { /* fall back */ }
  return stdMat(hex, { glow: i });
}
// material families (v2: explicit materials.js kinds → detail maps on medium/high; ignored by the fallback material)
const MO = {
  armor: { metal: 0.6, rough: 0.35, kind: 'metal' }, cloth: { metal: 0.02, rough: 0.82, kind: 'fabric' }, hair: { metal: 0, rough: 0.85, kind: 'hair' },
  weapon: { metal: 0.7, rough: 0.3, kind: 'metal' }, leather: { metal: 0.1, rough: 0.7, kind: 'leather' }, skin: { metal: 0, rough: 0.62, kind: 'skin' }, fx: { glow: 2 },
};

// ---------------------------------------------------------------- per-part build context
const FALL = {
  head: ['head', 'neck', 'chest'], neck: ['neck', 'head', 'chest'], chest: ['chest', 'spine', 'hips'], spine: ['spine', 'chest', 'hips'],
  hips: ['hips', 'spine', 'chest'], sh: ['sh*', 'arm*', 'chest'], arm: ['arm*', 'sh*', 'chest'], fore: ['el*', 'arm*', 'hand*'], hand: ['hand*', 'el*'],
  weapon: ['weapon*', 'hand*', 'el*'], thigh: ['leg*', 'hips'], shin: ['kn*', 'leg*'], foot: ['foot*', 'kn*'],
};
const _wv = new THREE.Vector3(), _wq = new THREE.Quaternion();

function makeCtx(rig, part, colors, def, side, type) {
  const C = colors || rig.colors || {};
  const d = { ...REF };
  if (rig.dims) for (const k of Object.keys(REF)) if (Number.isFinite(rig.dims[k])) d[k] = rig.dims[k];
  if (!rig.dims) d.headCenter = 0; // plain rigs: head pivot = head center
  const size = clamp(fin(Number(part.size), 1), 0.3, 3);
  const rootK = rig.scaler ? 1 : fin((rig.height || 1.85) / 1.85, 1);
  const mainKey = part.color ?? def.col ?? 'primary';
  const mainHex = hexOf(C, mainKey);
  const mo = MO[def.mo] || MO.armor;
  const glowHex = hexOf(C, 'glow'), accHex = hexOf(C, 'accent');
  const matCache = {};
  const regMat = (m) => {
    if (!m) return m;
    if (rig.materials && !rig.materials.includes(m)) rig.materials.push(m);
    if (m.userData && m.userData.glow && rig.glowMats && !rig.glowMats.includes(m)) rig.glowMats.push(m);
    return m;
  };
  const glowOn = part.glow === true || def.mo === 'fx';
  const q = partQuality(rig), qk = QK[q];
  const P = HEADP[rig.body] || HEADP.athletic;
  const c = {
    rig, part, type, side, d, size, objs: [], C, mainHex, glowHex, accHex,
    q, qk, lo: q === 'low', hi: q === 'high' || q === 'ultra', ultra: q === 'ultra', P, body: HEADP[rig.body] ? rig.body : 'athletic',
    /** segment count scaled by quality */
    n: (x, min = 3) => Math.max(min, Math.round(x * qk)),
    hex: (k) => hexOf(C, k),
    mat(name) {
      if (matCache[name]) return matCache[name];
      let m;
      switch (name) {
        case 'main': m = glowOn ? glowMatOf(mainHex, 1.8) : stdMat(mainHex, mo); break;
        case 'mainD': m = glowOn ? stdMat(mainHex, { glow: 1.8, side: 'double' }) : stdMat(mainHex, { ...mo, side: 'double' }); break;
        case 'main2': m = glowOn ? glowMatOf(shadeHex(mainHex, 0.3), 1.6) : stdMat(shadeHex(mainHex, -0.2), mo); break;
        case 'lining': m = stdMat(shadeHex(hexOf(C, part.lining || 'secondary'), -0.35), { metal: 0.02, rough: 0.85, side: 'back' }); break;
        case 'sec': m = stdMat(hexOf(C, 'secondary'), { metal: 0.3, rough: 0.45 }); break;
        case 'secD': m = stdMat(hexOf(C, 'secondary'), { metal: 0.3, rough: 0.45, side: 'double' }); break;
        case 'acc': m = stdMat(accHex, { metal: 0.7, rough: 0.3 }); break;
        case 'glow': m = glowMatOf(glowHex, 2.2); break;
        case 'aglow': m = glowMatOf(accHex, 1.6); break;
        case 'dark': m = stdMat('#1c1f27', { metal: 0.4, rough: 0.5 }); break;
        case 'metal': m = stdMat('#aeb7c4', { metal: 0.85, rough: 0.3 }); break;
        case 'steel': m = part.color ? (glowOn ? glowMatOf(mainHex, 1.8) : stdMat(mainHex, { metal: 0.85, rough: 0.22 })) : stdMat('#d8dee6', { metal: 0.95, rough: 0.18 }); break;
        case 'white': m = stdMat('#f1efe8', { metal: 0, rough: 0.6 }); break;
        case 'voidm': m = stdMat('#15111f', { metal: 0.6, rough: 0.25 }); break;
        case 'glass': m = stdMat(glowHex, { opacity: 0.4, metal: 0.3, rough: 0.05, emissive: glowHex, emissiveIntensity: 0.6 }); break;
        case 'crystal': m = c.crystalMat(); break;
        // v2 slots
        case 'trim': m = stdMat(accHex, { metal: 0.85, rough: 0.24, kind: 'metal' }); break;
        case 'grip': m = stdMat('#2b2321', { metal: 0.1, rough: 0.72, kind: 'leather' }); break;
        case 'panel': m = glowOn ? glowMatOf(shadeHex(mainHex, -0.3), 1.2) : stdMat(shadeHex(mainHex, -0.6), { metal: 0.5, rough: 0.5 }); break;
        case 'visor': m = stdMat(shadeHex(glowHex, -0.55), { kind: 'visor', metal: 0.4, rough: 0.06, opacity: 0.62, emissive: glowHex, emissiveIntensity: 0.55, side: 'double' }); break;
        case 'gun': m = stdMat('#2a2d34', { metal: 0.75, rough: 0.38, kind: 'metal' }); break;
        case 'wood': m = stdMat(shadeHex(mainHex, -0.15), { metal: 0.05, rough: 0.7, kind: 'leather' }); break;
        default: m = stdMat(mainHex, mo);
      }
      return (matCache[name] = regMat(m));
    },
    /** Per-rig crystal material (shared by all crystal parts of this rig). */
    crystalMat() {
      rig._partMats = rig._partMats || {};
      const key = 'crystal:' + mainHex;
      if (!rig._partMats[key]) {
        const m = new THREE.MeshStandardMaterial({ color: mainHex, metalness: 0.1, roughness: 0.12, transparent: true, opacity: 0.85, flatShading: true,
          emissive: new THREE.Color(mainHex), emissiveIntensity: 0.55 });
        m.depthWrite = true; m.userData.glow = true; m.userData.partOwned = true;
        rig._partMats[key] = m;
      }
      return regMat(rig._partMats[key]);
    },
    /** Unique (animated) material for this rig. */
    own(o = {}) {
      const col = o.color || glowHex;
      const m = o.basic ? new THREE.MeshBasicMaterial({ color: col }) : new THREE.MeshStandardMaterial({ color: o.dark ? '#000000' : col, metalness: o.metal ?? 0, roughness: o.rough ?? 0.4 });
      if (!o.basic && (o.glow ?? true)) { m.emissive = new THREE.Color(col); m.emissiveIntensity = o.intensity ?? 1.6; m.toneMapped = false; m.userData.glow = true; }
      if (o.opacity != null) { m.transparent = true; m.opacity = o.opacity; m.depthWrite = false; }
      if (o.additive) { m.transparent = true; m.blending = THREE.AdditiveBlending; m.depthWrite = false; }
      if (o.side) m.side = o.side === 'double' ? THREE.DoubleSide : THREE.BackSide;
      if (o.wire) m.wireframe = true;
      if (o.vertexColors) m.vertexColors = true;
      m.userData.partOwned = true;
      return regMat(m);
    },
    /** Group with one mesh per material layer from a cached builder. */
    mk(sub, build) {
      const L = layers(type + ':' + sub + ':' + q, build);
      const grp = new THREE.Group();
      for (const name of Object.keys(L)) { const mesh = new THREE.Mesh(L[name], c.mat(name)); mesh.name = type + '_' + name; grp.add(mesh); }
      return grp;
    },
    mesh(geom, material) { const m = new THREE.Mesh(geom, material); m.name = type; return m; },
    bone(where, s) {
      const S = s || side || 'L';
      const B = rig.bones || {};
      for (const n of (FALL[where] || [where])) { const b = B[n.replace('*', S)]; if (b) return b; }
      return null;
    },
    /** Attach obj to the bone for `where` inside a wrapper that adapts to body proportions & side. */
    add(where, obj, sideOverride) {
      const S = sideOverride || side;
      const parent = where === 'root' ? (rig.scaler || rig.root) : c.bone(where, S);
      if (!parent) return null;
      const w = new THREE.Group(); w.name = 'part:' + type;
      let sx = 1, sy = 1, sz = 1;
      switch (where) {
        case 'head': { const k = d.headR / REF.headR; sx = sy = sz = k; w.position.y = d.headCenter; break; }
        case 'neck': { const k = d.headR / REF.headR; sx = sy = sz = k; break; }
        case 'chest': sx = d.chestW / REF.chestW; sy = d.chest / REF.chest; sz = d.chestD / REF.chestD; break;
        case 'spine': sx = d.waistW / REF.waistW; sz = d.waistD / REF.waistD; break;
        case 'hips': sx = d.pelvisW / REF.pelvisW; sz = Math.max(d.waistD / REF.waistD, sx * 0.9); break;
        case 'sh': sx = sy = sz = d.delt / REF.delt; break;
        case 'arm': sx = sz = d.armR / REF.armR; sy = d.ua / REF.ua; break;
        case 'fore': sx = sz = d.foreR / REF.foreR; sy = d.fa / REF.fa; break;
        case 'hand': sx = sy = sz = d.handS; break;
        case 'weapon': sx = sy = sz = Math.pow(d.handS, 0.35); break;
        case 'thigh': sx = sz = d.legR / REF.legR; sy = d.thigh / REF.thigh; break;
        case 'shin': sx = sz = d.shinR / REF.shinR; sy = d.shin / REF.shin; break;
        case 'foot': sx = d.footW / REF.footW; sz = d.footL / REF.footL; break;
        case 'root': sx = sy = sz = rootK; break;
        default: break;
      }
      sx = fin(sx, 1) * size; sy = fin(sy, 1) * size; sz = fin(sz, 1) * size;
      if (S === 'R') sx = -sx;
      // compensate mirrored bone frames (humanoid puts upper arms / thighs under a scale.z = -1 node)
      try { parent.updateWorldMatrix(true, false); if (parent.matrixWorld.determinant() < 0) sz = -sz; } catch (e) { /* ignore */ }
      w.scale.set(sx, sy, sz);
      w.add(obj);
      parent.add(w);
      c.objs.push(w);
      return w;
    },
    tick(fn) {
      let own = 0, warned = false;
      rig.updaters.push((dt, t) => {
        dt = Number.isFinite(dt) && dt > 0 ? Math.min(dt, 0.1) : 0.016;
        own += dt;
        const tt = Number.isFinite(t) ? t : own;
        try { fn(dt, tt); } catch (e) { if (!warned) { warned = true; console.warn('[parts] updater failed', type, e && e.message); } }
      });
    },
    tinted: () => !!rig._tinted,
    hideFace() {
      if (rig.face) rig.face.visible = false;
      try { const fr = rig.faceRig; const fg = fr && (fr.group || fr.root || fr.object); if (fg && fg.isObject3D) fg.visible = false; } catch (e) { /* optional */ }
      rig.faceHidden = true;
    },
  };
  return c;
}

/** Smoothed root-local motion of the hips (for cloth & trails): { fwd, lat, up } in m/s (reference units). */
function tracker(rig) {
  const p = new THREE.Vector3(), prev = new THREE.Vector3(), v = new THREE.Vector3(), q = new THREE.Quaternion();
  const st = { fwd: 0, lat: 0, up: 0 };
  let init = false;
  const sc = rig.scaler ? fin(rig.scale || rig.scaler.scale.y, 1) : 1;
  return (dt) => {
    const b = (rig.bones && rig.bones.hips) || rig.root;
    if (!b) return st;
    b.getWorldPosition(p);
    if (init && dt > 1e-4) {
      v.copy(p).sub(prev).divideScalar(dt);
      if (rig.root) { rig.root.getWorldQuaternion(q); q.invert(); v.applyQuaternion(q); }
      const k = Math.min(1, dt * 6);
      if (Number.isFinite(v.x + v.y + v.z)) {
        st.fwd += (clamp(v.z / sc, -20, 20) - st.fwd) * k;
        st.lat += (clamp(v.x / sc, -20, 20) - st.lat) * k;
        st.up += (clamp(v.y / sc, -20, 20) - st.up) * k;
      }
    }
    prev.copy(p); init = true;
    return st;
  };
}

/**
 * Animated cloth strip hanging from (0,0,0) down -Y, outer face toward -Z.
 * o: { w, h, cols, rows, flare(f)→width mult, len(xn)→length mult, wrap (edge curl forward), theta0, lift, wave, swayX }
 */
function cloth(c, o) {
  const cols = o.cols || 6, rows = o.rows || 10;
  const nv = (cols + 1) * (rows + 1);
  const pos = new Float32Array(nv * 3), uv = new Float32Array(nv * 2), idx = [];
  for (let r = 0; r <= rows; r++) for (let k = 0; k <= cols; k++) { const i = r * (cols + 1) + k; uv[i * 2] = k / cols; uv[i * 2 + 1] = 1 - r / rows; }
  for (let r = 0; r < rows; r++) for (let k = 0; k < cols; k++) { const a = r * (cols + 1) + k, b = a + cols + 1; idx.push(a, a + 1, b, a + 1, b + 1, b); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3).setUsage(THREE.DynamicDrawUsage));
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  g.setIndex(idx);
  // v2: hem trim = last `trim` rows as material group 1 (mesh material arrays [body, trim])
  const trimRows = clamp(Math.round(o.trim || 0), 0, rows - 1);
  if (trimRows) { const nb = (rows - trimRows) * cols * 6; g.addGroup(0, nb, 0); g.addGroup(nb, idx.length - nb, 1); }
  const folds = o.folds || 0, foldN = o.foldN || 3;
  const ry = new Float32Array(rows + 1), rz = new Float32Array(rows + 1);
  const lm = new Float32Array(cols + 1);
  for (let k = 0; k <= cols; k++) lm[k] = o.len ? o.len(k / cols * 2 - 1) : 1;
  const track = tracker(c.rig);
  let lift = 0, lat = 0;
  const dl = o.h / rows;
  const solve = (t, dt) => {
    const m = dt != null ? track(dt) : { fwd: 0, lat: 0, up: 0 };
    const target = clamp(m.fwd * 0.12 + Math.abs(m.up) * 0.05, -0.15, 1.1) * (o.lift ?? 1);
    const k = dt != null ? Math.min(1, dt * 3) : 1;
    lift += (target - lift) * k; lat += (clamp(-m.lat * 0.06, -0.35, 0.35) - lat) * k;
    let y = 0, z = 0; ry[0] = 0; rz[0] = 0;
    for (let r = 1; r <= rows; r++) {
      const f = r / rows;
      const th = (o.theta0 ?? 0.06) + lift * f * 1.3 + Math.sin(t * 2.1 + r * 0.55) * (o.wave ?? 0.05) * f * (0.5 + lift);
      y -= Math.cos(th) * dl; z -= Math.sin(th) * dl; ry[r] = y; rz[r] = z;
    }
    for (let r = 0; r <= rows; r++) for (let kk = 0; kk <= cols; kk++) {
      const xn = kk / cols * 2 - 1;
      const fr = r * lm[kk], r0 = Math.min(rows - 1, Math.floor(fr)), a = fr - r0;
      const f = fr / rows;
      const yy = lerp(ry[r0], ry[r0 + 1], a), zz = lerp(rz[r0], rz[r0 + 1], a);
      const hw = o.w * 0.5 * (o.flare ? o.flare(f) : 1);
      const i = (r * (cols + 1) + kk) * 3;
      pos[i] = xn * hw + lat * f * (o.swayX ?? 0.25);
      pos[i + 1] = yy;
      pos[i + 2] = zz + (o.wrap ?? 0.05) * xn * xn * (1 - f * 0.7) + Math.sin(t * 2.7 + xn * 3 + f * 4) * 0.014 * f * (1 + lift * 2)
        - (folds ? folds * (0.25 + 0.75 * f) * (1 - lift * 0.4) * (0.5 + 0.5 * Math.cos(xn * PI * foldN)) : 0);
    }
    g.attributes.position.needsUpdate = true;
    g.computeVertexNormals();
  };
  solve(0, null);
  g.computeBoundingSphere();
  if (g.boundingSphere) g.boundingSphere.radius *= 2.2;
  return { geometry: g, update: (dt, t) => solve(t, dt) };
}

// ---------------------------------------------------------------- shared builders
const HEAD_SHELL = [0.122, 0.136, 0.135];
function capGeoms(full = 1.0, back = 1.95) { // hair cap: crown + sides/back leaving the face open
  return [
    T(sph(1, 18, 6, 0, TAU, 0, full), [0, 0.008, -0.004], [-0.12, 0, 0], [0.112, 0.13, 0.122]),
    T(sph(1, 16, 10, HALF + 0.95, TAU - 1.9, 0.35, back - 0.35), [0, 0.008, -0.004], [0, 0, 0], [0.112, 0.13, 0.122]),
  ];
}
function bladeShape(L, w, tipL, baseW = w) { return poly([[0, -baseW], [L - tipL, -w], [L, 0], [L - tipL, w], [0, baseW]]); }
const along = (g, z, y = 0) => T(g, [0, y, z], [0, -HALF, 0]); // shape x-length → +Z
const rodZ = (rt, rb, len, z, seg = 8, y = 0) => T(cyl(rt, rb, len, seg), [0, y, z], [HALF, 0, 0]);
// ---------------------------------------------------------------- part builders
const B = {};

// ===== head =====
B.hood = (c) => {
  c.add('head', c.mk('a', () => ({
    mainD: [T(sph(1, 18, 12, HALF + 0.62, TAU - 1.24, 0.7, 1.45), [0, 0.012, -0.008], [0, 0, 0], [0.135, 0.15, 0.145]),
      T(sph(1, 18, 4, 0, TAU, 0, 0.75), [0, 0.012, -0.008], [0, 0, 0], [0.135, 0.15, 0.145]),
      T(cyl(0.16, 0.27, 0.22, 16, true, 0.75, TAU - 1.5), [0, -0.2, -0.02]),
      T(cone(0.03, 0.08, 6), [0, 0.1, -0.14], [-2.0, 0, 0])],
  })));
};
B.crown = (c) => {
  c.add('head', c.mk('a', () => {
    const spikes = [];
    for (let i = 0; i < 7; i++) { const a = (i - 3) * 0.55; const h = i === 3 ? 0.075 : 0.05; spikes.push(spike([Math.sin(a) * 0.104, 0.075, Math.cos(a) * 0.113], [Math.sin(a) * 0.25, 1, Math.cos(a) * 0.25], 0.013, h, 4)); }
    for (let i = 0; i < 5; i++) { const a = PI + (i - 2) * 0.5; spikes.push(spike([Math.sin(a) * 0.104, 0.075, Math.cos(a) * 0.113], [Math.sin(a) * 0.25, 1, Math.cos(a) * 0.25], 0.012, 0.04, 4)); }
    return {
      acc: [T(lathe([[0.1, 0.045], [0.108, 0.045], [0.11, 0.08], [0.102, 0.08], [0.1, 0.045]], 18), [0, 0, 0], [0, 0, 0], [1, 1, 1.09]), ...spikes],
      glow: [T(octa(0.013), [0, 0.063, 0.119]), T(octa(0.01), [0.1, 0.063, 0.045]), T(octa(0.01), [-0.1, 0.063, 0.045])],
    };
  }));
};
B.horns = (c) => {
  c.add('head', c.mk('a', () => ({
    main: [sweep([[0.055, 0.06, 0.02], [0.11, 0.1, 0.0], [0.15, 0.17, -0.04], [0.14, 0.25, -0.1]], 12, 7, u => 0.026 * (1 - u) + 0.003)],
    main2: [T(tor(0.03, 0.005, 4, 10), [0.09, 0.077, 0.012], [0.4, 0.9, 0.4])],
  })));
};
B.halo = (c) => {
  const grp = c.mk('a', () => ({ main: [T(tor(0.12, 0.009, 6, 32), [0, 0, 0], [HALF, 0, 0]), T(tor(0.098, 0.003, 4, 32), [0, 0, 0], [HALF, 0, 0])] }));
  grp.position.set(0, 0.2, -0.02); grp.rotation.x = -0.2;
  const pivot = new THREE.Group(); pivot.add(grp);
  c.add('head', pivot);
  c.tick((dt, t) => { grp.rotation.y = t * 0.8; grp.position.y = 0.2 + Math.sin(t * 1.6) * 0.008; });
};
B.clock_halo = (c) => {
  const ring = c.mk('a', () => {
    const ticks = [];
    for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; ticks.push(T(box(i % 3 ? 0.006 : 0.011, i % 3 ? 0.026 : 0.04, 0.005), [Math.sin(a) * 0.15, Math.cos(a) * 0.15, 0], [0, 0, -a])); }
    return { main: [T(tor(0.172, 0.008, 6, 40)), T(tor(0.128, 0.003, 4, 40)), ...ticks], aglow: [T(sph(0.013, 8, 6))] };
  });
  const handGeo = (len, w, key) => G('clockhand:' + key, () => { const g = box(w, len, 0.005); g.translate(0, len / 2, 0.006); return g; });
  const hourHand = c.mesh(handGeo(0.075, 0.011, 'h'), c.mat('aglow'));
  const minHand = c.mesh(handGeo(0.115, 0.006, 'm'), c.mat('aglow'));
  ring.add(hourHand, minHand);
  ring.position.set(0, 0.05, -0.17);
  const holder = new THREE.Group(); holder.add(ring);
  c.add('head', holder);
  c.tick((dt, t) => { minHand.rotation.z = -t * 1.5; hourHand.rotation.z = -t * 0.125; ring.rotation.z = Math.sin(t * 0.5) * 0.05; });
};
B.antenna = (c) => {
  const grp = c.mk('a', () => ({
    metal: [T(cyl(0.004, 0.006, 0.15, 6), [0, 0.075, 0])], acc: [T(cyl(0.015, 0.018, 0.014, 8))], glow: [T(sph(0.014, 8, 6), [0, 0.157, 0])],
  }));
  grp.position.set(0.075, 0.075, -0.01); grp.rotation.z = -0.4;
  const h = new THREE.Group(); h.add(grp); c.add('head', h);
  const ph = c.side === 'R' ? 1.3 : 0;
  c.tick((dt, t) => { grp.rotation.z = -0.4 + Math.sin(t * 3 + ph) * 0.05; });
};
B.fox_ears = (c) => {
  c.add('head', c.mk('a', () => {
    const P = [0.068, 0.12, -0.015], R = [0, 0, -0.32];
    return { main: xf([T(cone(0.042, 0.11, 4), [0, 0.055, 0], [0, 0, 0], [1, 1, 0.42])], P, R), acc: xf([T(cone(0.027, 0.075, 4), [0, 0.042, 0.012], [0, 0, 0], [1, 1, 0.3])], P, R) };
  }));
};
B.hair_long = (c) => {
  c.add('head', c.mk('a', () => {
    const lock = sweep([[0.085, 0.0, 0.06], [0.1, -0.12, 0.07], [0.105, -0.27, 0.06]], 8, 6, u => 0.02 * (1 - u * 0.75));
    return { main: [...capGeoms(1.0, 2.35), lock, ...mirX([lock])], mainD: [T(cyl(0.105, 0.15, 0.4, 12, true, PI - 1.45, 2.9), [0, -0.25, -0.03], [0, 0, 0], [1, 1, 0.85])] };
  }));
};
B.hair_spiky = (c) => {
  c.add('head', c.mk('a', () => {
    const dirs = [[0, 1, 0.1], [0.4, 0.85, 0.2], [-0.4, 0.85, 0.2], [0.25, 0.8, -0.5], [-0.25, 0.8, -0.5], [0, 0.6, -0.8], [0.6, 0.55, -0.3], [-0.6, 0.55, -0.3],
      [0.22, 0.85, 0.5], [-0.22, 0.85, 0.5], [0, 0.8, 0.6], [0.55, 0.3, -0.6], [-0.55, 0.3, -0.6]];
    const spikes = dirs.map(([x, y, z], i) => { const n = Math.hypot(x, y, z); x /= n; y /= n; z /= n; return spike([x * 0.1, y * 0.11 + 0.01, z * 0.11], [x, y + 0.25, z], 0.034, 0.1 + (i % 3) * 0.02, 5); });
    return { main: [...capGeoms(1.2, 1.85), ...spikes] };
  }));
};
B.hair_bun = (c) => {
  c.add('head', c.mk('a', () => ({
    main: [...capGeoms(1.1, 1.75), T(sph(0.05, 12, 8), [0, 0.085, -0.115])],
    acc: [T(tor(0.035, 0.008, 4, 12), [0, 0.07, -0.096], [0.6, 0, 0]), T(cyl(0.004, 0.004, 0.13, 4), [0, 0.09, -0.118], [0, 0, 0.9]), T(cyl(0.004, 0.004, 0.13, 4), [0, 0.09, -0.118], [0, 0, -0.9])],
  })));
};
B.beard = (c) => {
  c.add('head', c.mk('a', () => {
    const must = sweep([[0, -0.032, 0.118], [0.03, -0.036, 0.112], [0.056, -0.062, 0.095]], 8, 5, u => 0.01 * (1 - u * 0.6));
    return {
      main: [T(sph(1, 16, 6, HALF - 1.15, 2.3, 1.75, 0.9), [0, -0.004, 0.008], [0, 0, 0], [0.105, 0.13, 0.118]), T(cone(0.04, 0.07, 6), [0, -0.135, 0.075], [PI, 0, 0], [1, 1, 0.7]),
        must, ...mirX([must]), T(box(0.015, 0.05, 0.03), [0.1, -0.01, 0.0]), T(box(0.015, 0.05, 0.03), [-0.1, -0.01, 0.0])],
    };
  }));
};
B.goggles = (c) => {
  c.add('head', c.mk('a', () => ({
    dark: [T(tor(0.108, 0.009, 4, 24), [0, 0.008, 0], [HALF, 0, 0], [1, 1.06, 1])],
    acc: [T(cyl(0.03, 0.034, 0.025, 14), [0.04, 0.008, 0.11], [HALF, 0, 0]), T(cyl(0.03, 0.034, 0.025, 14), [-0.04, 0.008, 0.11], [HALF, 0, 0]), T(box(0.02, 0.008, 0.008), [0, 0.008, 0.118])],
    glow: [T(cyl(0.026, 0.026, 0.004, 14), [0.04, 0.008, 0.124], [HALF, 0, 0]), T(cyl(0.026, 0.026, 0.004, 14), [-0.04, 0.008, 0.124], [HALF, 0, 0])],
  })));
};
/** Per-rig flicker geometry: vertices above the base wave sideways and stretch. */
function flickerGeo(base, amp = 1) {
  const g = base.clone(); g.userData = {};
  const src = base.attributes.position.array.slice();
  const pos = g.attributes.position; pos.setUsage(THREE.DynamicDrawUsage);
  g.computeBoundingSphere(); if (g.boundingSphere) g.boundingSphere.radius *= 1.5;
  return {
    geometry: g,
    update(t) {
      const a = pos.array;
      for (let i = 0; i < a.length; i += 3) {
        const x = src[i], y = src[i + 1], z = src[i + 2], h = Math.max(0, y);
        const ph = x * 37 + z * 23;
        a[i] = x + Math.sin(t * 9 + ph + y * 14) * 0.03 * h * amp;
        a[i + 1] = y * (1 + 0.18 * Math.sin(t * 13 + ph) * amp);
        a[i + 2] = z + Math.cos(t * 8 + ph + y * 11) * 0.03 * h * amp;
      }
      pos.needsUpdate = true;
    },
  };
}
B.flame_head = (c) => {
  const base = G('flame_head:base', () => {
    const list = [T(cone(0.07, 0.26, 7, 3), [0, 0.12, -0.01])];
    for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; list.push(T(cone(0.045, 0.18, 6, 3), [Math.sin(a) * 0.07, 0.07, Math.cos(a) * 0.065 - 0.01], [Math.cos(a) * 0.35, 0, -Math.sin(a) * 0.35])); }
    const g = merge(list); g.computeBoundingSphere(); return g;
  });
  const outer = flickerGeo(base, 1), inner = flickerGeo(base, 0.7);
  const mo = c.own({ color: c.mainHex, additive: true, opacity: 0.75, intensity: 2.2 });
  const mi = c.own({ color: shadeHex(c.mainHex, 0.6), additive: true, opacity: 0.8, intensity: 2.5 });
  const g = new THREE.Group();
  const m1 = c.mesh(outer.geometry, mo); const m2 = c.mesh(inner.geometry, mi); m2.scale.setScalar(0.62); m2.position.y = 0.01;
  g.add(m1, m2);
  c.add('head', g);
  c.tick((dt, t) => { outer.update(t); inner.update(t * 1.3 + 2); mo.opacity = 0.65 + 0.15 * Math.sin(t * 17); });
};
B.crystal_head = (c) => {
  c.add('head', c.mk('a', () => {
    const dirs = [[0, 1, 0.1], [0.45, 0.8, 0.1], [-0.45, 0.8, 0.1], [0.2, 0.75, -0.6], [-0.25, 0.7, -0.6], [0, 0.4, -0.9], [0.7, 0.45, -0.3], [-0.7, 0.45, -0.3], [0.1, 0.9, 0.45]];
    return { crystal: dirs.map(([x, y, z], i) => { const n = Math.hypot(x, y, z); x /= n; y /= n; z /= n; return crystal([x * 0.1, y * 0.12 + 0.01, z * 0.11], [x, y + 0.2, z], 0.06 + (i % 3) * 0.022, 0.024); }) };
  }));
};

// ===== torso / back =====
B.shoulder_rockets = (c) => {
  c.add('sh', c.mk('a', () => {
    const tubes = [], tips = [];
    for (const dx of [-1, 1]) for (const dy of [-1, 1]) { tubes.push(T(cyl(0.02, 0.02, 0.05, 10), [0.02 + dx * 0.024, 0.11 + dy * 0.019, 0.09], [HALF, 0, 0])); tips.push(T(cyl(0.014, 0.014, 0.004, 10), [0.02 + dx * 0.024, 0.11 + dy * 0.019, 0.116], [HALF, 0, 0])); }
    return {
      main: [T(box(0.1, 0.08, 0.18), [0.02, 0.11, -0.01])], dark: tubes, glow: tips,
      acc: [T(box(0.005, 0.045, 0.06), [0.072, 0.13, -0.08]), T(box(0.005, 0.045, 0.06), [-0.032, 0.13, -0.08])], metal: [T(cyl(0.03, 0.04, 0.05, 8), [0.01, 0.055, 0])],
    };
  }));
};
/**
 * Hanging cloth on a bone. mats: list of materials (or [body, trim] arrays when opt.trim). With opt.sec and
 * secondary.js present, the cloth is secondary.addCloth's verlet sim (body collision, inertia, wind) rendered with
 * opt.secMat (double-sided); otherwise the analytic solver above.
 */
let secWarned = false;
/** Reference-unit → chest-bone scale of this part (body proportions × size). */
const chestK = (c) => [c.d.chestW / REF.chestW * c.size, c.d.chest / REF.chest * c.size, c.d.chestD / REF.chestD * c.size];
function secHandleObj(h) { const o = h && (h.object || h.mesh || (h.isObject3D ? h : null)); return o && o.isObject3D ? o : null; }
function addCloth(c, where, at, opt, mats) {
  if (opt.sec && SEC && typeof SEC.addCloth === 'function') {
    try {
      const bone = c.bone(where), [sx, sy, sz] = chestK(c);
      const h = bone && SEC.addCloth(c.rig, bone, {
        width: opt.w * sx, length: opt.h * sy, cols: opt.secCols || opt.cols, rows: opt.secRows || opt.rows, offset: [at[0] * sx, at[1] * sy, at[2] * sz],
        flare: opt.secFlare ?? 0.5, wrap: opt.wrap ?? 0.08, material: opt.secMat,
      });
      const obj = secHandleObj(h);
      if (obj) { c.objs.push(obj); (c.rig.secondaryParts = c.rig.secondaryParts || []).push(h); return obj; }
    } catch (e) { if (!secWarned) { secWarned = true; console.warn('[parts] secondary.addCloth failed, using built-in cloth', e && e.message); } }
  }
  const cl = cloth(c, opt);
  const g = new THREE.Group(); g.position.set(at[0], at[1], at[2]);
  for (const m of mats) g.add(c.mesh(cl.geometry, (Array.isArray(m) && !opt.trim) ? m[0] : m));
  c.add(where, g);
  c.tick((dt, t) => cl.update(dt, t));
  return g;
}
B.cape_holo = (c) => {
  const fill = c.own({ color: c.mainHex, additive: true, opacity: 0.26, side: 'double', intensity: 1.2 });
  const wire = c.own({ color: shadeHex(c.mainHex, 0.4), additive: true, opacity: 0.55, wire: true, intensity: 2 });
  addCloth(c, 'chest', [0, 0.3, -0.135], { w: 0.42, h: 1.0, cols: 6, rows: 10, flare: f => 1 + 0.55 * f, wrap: 0.07, lift: 0.9, wave: 0.07 }, [fill, wire]);
  c.add('chest', c.mk('top', () => ({ glow: [sweep([[0.165, 0.29, 0.06], [0.13, 0.31, -0.07], [0, 0.315, -0.13], [-0.13, 0.31, -0.07], [-0.165, 0.29, 0.06]], 14, 5, () => 0.009)] })));
  c.tick((dt, t) => { const gl = Math.sin(t * 23) > 0.96 ? 0.4 : 1; fill.opacity = (0.22 + 0.06 * Math.sin(t * 5)) * gl; wire.opacity = (0.45 + 0.15 * Math.sin(t * 3.3)) * gl; });
};
B.backpack = (c) => {
  c.add('chest', c.mk('a', () => {
    const strap = sweep([[0.1, 0.06, 0.15], [0.11, 0.24, 0.16], [0.11, 0.335, 0.02], [0.1, 0.27, -0.15]], 12, 5, () => 0.011);
    return {
      main: [T(box(0.22, 0.26, 0.1), [0, 0.17, -0.2])], sec: [T(cyl(0.045, 0.045, 0.22, 10), [0, 0.32, -0.2], [0, 0, HALF]), T(box(0.15, 0.09, 0.03), [0, 0.1, -0.262])],
      dark: [strap, ...mirX([strap])], acc: [T(box(0.03, 0.03, 0.012), [0.1, 0.12, 0.162]), T(box(0.03, 0.03, 0.012), [-0.1, 0.12, 0.162])],
    };
  }));
};
B.jetpack = (c) => {
  c.add('chest', c.mk('a', () => ({
    metal: [T(box(0.2, 0.24, 0.04), [0, 0.18, -0.16])],
    main: [T(cyl(0.05, 0.05, 0.3, 12), [0.07, 0.17, -0.215]), T(cyl(0.05, 0.05, 0.3, 12), [-0.07, 0.17, -0.215])],
    acc: [T(sph(0.05, 12, 6, 0, TAU, 0, HALF), [0.07, 0.32, -0.215]), T(sph(0.05, 12, 6, 0, TAU, 0, HALF), [-0.07, 0.32, -0.215])],
    dark: [T(cyl(0.032, 0.05, 0.06, 12, true), [0.07, -0.01, -0.215]), T(cyl(0.032, 0.05, 0.06, 12, true), [-0.07, -0.01, -0.215])],
    glow: [T(tor(0.035, 0.006, 4, 12), [0.07, -0.035, -0.215], [HALF, 0, 0]), T(tor(0.035, 0.006, 4, 12), [-0.07, -0.035, -0.215], [HALF, 0, 0])],
  })));
  const fg = G('jetpack:flame', () => { const a = cone(0.036, 0.24, 8); a.rotateX(PI); a.translate(0, -0.12, 0); return merge([T(a, [0.07, 0, 0]), T(a, [-0.07, 0, 0])]); });
  const fm = c.own({ color: c.glowHex, additive: true, opacity: 0.8, intensity: 2.4 });
  const flame = c.mesh(fg, fm); flame.position.set(0, -0.04, -0.215);
  const h = new THREE.Group(); h.add(flame); c.add('chest', h);
  const track = tracker(c.rig);
  c.tick((dt, t) => { const m = track(dt); const boost = clamp(Math.abs(m.up) * 0.3 + Math.abs(m.fwd) * 0.06, 0, 1.2); flame.scale.set(1, 0.45 + boost + 0.2 * Math.sin(t * 37) + 0.1 * Math.sin(t * 23), 1); fm.opacity = 0.6 + 0.2 * Math.sin(t * 29); });
};
B.tail = (c) => {
  const N = 7, len = 0.12;
  const segs = [];
  let parent = new THREE.Group(); parent.position.set(0, -0.02, -0.1);
  const top = parent;
  const mat = c.mat('main');
  for (let i = 0; i < N; i++) {
    const r0 = lerp(0.045, 0.014, i / N), r1 = lerp(0.045, 0.014, (i + 1) / N);
    const g = G(`tail:${i}`, () => { const q = cyl(r1, r0, len * 1.06, 8); q.translate(0, len * 0.53, 0); q.rotateX(-HALF); return q; });
    const seg = new THREE.Group(); if (i > 0) seg.position.z = -len;
    seg.add(c.mesh(g, mat));
    seg.userData.bx = i === 0 ? -0.75 : 0.17;
    seg.rotation.x = seg.userData.bx;
    parent.add(seg); segs.push(seg); parent = seg;
  }
  const tip = c.mk('tip', () => ({ acc: [T(cone(0.016, 0.07, 6), [0, 0, -0.035], [-HALF, 0, 0])] })); tip.position.z = -len; parent.add(tip);
  c.add('hips', top);
  const track = tracker(c.rig);
  c.tick((dt, t) => { const m = track(dt); const lift = clamp(m.fwd * 0.04, -0.2, 0.5); segs.forEach((s, i) => { s.rotation.y = Math.sin(t * 2.4 - i * 0.6) * 0.12 * (1 + i * 0.12); s.rotation.x = s.userData.bx + Math.sin(t * 1.7 - i * 0.5) * 0.04 + (i === 0 ? lift : 0); }); });
};
B.fur_collar = (c) => {
  c.add('chest', c.mk('a', () => {
    const R = rng(77), list = [];
    for (let i = 0; i < 16; i++) { const a = i / 16 * TAU; const s = 0.04 + R() * 0.018; list.push(T(new THREE.DodecahedronGeometry(1, 0), [Math.sin(a) * 0.16, 0.3 + R() * 0.02, Math.cos(a) * 0.12 - 0.01], [R() * 3, R() * 3, 0], [s, s * 0.8, s])); }
    for (let i = 0; i < 12; i++) { const a = (i + 0.5) / 12 * TAU; const s = 0.042 + R() * 0.016; list.push(T(new THREE.DodecahedronGeometry(1, 0), [Math.sin(a) * 0.2, 0.27, Math.cos(a) * 0.145 - 0.01], [R() * 3, R() * 3, 0], [s, s * 0.75, s])); }
    return { main: list };
  }));
};
B.spine_crystals = (c) => {
  c.add('chest', c.mk('a', () => {
    const list = [];
    for (let i = 0; i < 6; i++) { const y = 0.3 - i * 0.075, z = torsoPt(PI, y, 0)[2]; const x = (i % 2 ? 0.02 : -0.02); list.push(crystal([x, y, z], [x * 4, 0.6, -0.8], 0.09 - i * 0.008, 0.026 - i * 0.002)); }
    return { crystal: list };
  }));
};
const coatTorso = (gap) => patch(18, 6, (u, v) => torsoPt(gap + u * (TAU - gap * 2), lerp(-0.03, 0.335, v), 0.024 + 0.01 * (1 - v)), [0, 0.15, 0]);
B.lab_coat = (c) => {
  c.add('chest', c.mk('a', () => ({
    mainD: [coatTorso(0.32)],
    main2: [T(box(0.05, 0.15, 0.008), [0.055, 0.25, 0.152], [0.1, 0.3, 0.35]), T(box(0.05, 0.15, 0.008), [-0.055, 0.25, 0.152], [0.1, -0.3, -0.35])],
  })));
  const skirt = c.mk('skirt', () => ({
    mainD: [T(lathe([[0.27, -0.62], [0.22, -0.3], [0.19, -0.05], [0.172, 0.2]], 16, 0.4, TAU - 0.8), [0, 0, 0], [0, 0, 0], [1, 1, 0.72])],
    main2: [T(box(0.07, 0.06, 0.01), [0.13, -0.15, 0.158], [0, 0.55, 0]), T(box(0.07, 0.06, 0.01), [-0.13, -0.15, 0.158], [0, -0.55, 0])],
  }));
  const sk = new THREE.Group(); sk.add(skirt); c.add('hips', sk);
  for (const s of ['L', 'R']) {
    c.add('arm', c.mk('sleeve', () => ({ mainD: [T(cyl(0.066, 0.062, 0.27, 10, true), [0, -0.14, 0])] })), s);
    c.add('fore', c.mk('cuff', () => ({ mainD: [T(cyl(0.06, 0.056, 0.22, 10, true), [0, -0.12, 0])], main2: [T(tor(0.056, 0.008, 4, 12), [0, -0.23, 0], [HALF, 0, 0])] })), s);
  }
  const track = tracker(c.rig);
  c.tick((dt, t) => { const m = track(dt); skirt.rotation.x = clamp(-m.fwd * 0.04, -0.3, 0.1) + Math.sin(t * 2) * 0.01; });
};
B.robe = (c) => {
  c.add('chest', c.mk('a', () => ({ mainD: [coatTorso(0)], acc: [T(box(0.03, 0.34, 0.01), [0, 0.15, torsoPt(0, 0.15, 0.03)[2]])] })));
  const skirt = c.mk('skirt', () => ({
    mainD: [T(lathe([[0.3, -0.9], [0.25, -0.5], [0.2, -0.15], [0.175, 0.05], [0.165, 0.2]], 18), [0, 0, 0], [0, 0, 0], [1, 1, 0.75])],
    acc: [T(tor(0.172, 0.018, 4, 18), [0, 0.08, 0], [HALF, 0, 0], [1, 0.76, 1])],
    sec: [T(box(0.12, 0.8, 0.01), [0, -0.45, 0.192], [-0.09, 0, 0])],
  }));
  const sk = new THREE.Group(); sk.add(skirt); c.add('hips', sk);
  for (const s of ['L', 'R']) {
    c.add('arm', c.mk('sleeve', () => ({ mainD: [T(cyl(0.07, 0.068, 0.28, 10, true), [0, -0.14, 0])] })), s);
    c.add('fore', c.mk('cuff', () => ({ mainD: [T(cyl(0.06, 0.105, 0.26, 12, true), [0, -0.13, 0])], acc: [T(tor(0.104, 0.007, 4, 14), [0, -0.26, 0], [HALF, 0, 0])] })), s);
  }
  const track = tracker(c.rig);
  c.tick((dt, t) => { const m = track(dt); skirt.rotation.x = clamp(-m.fwd * 0.035, -0.28, 0.1); skirt.rotation.z = Math.sin(t * 1.7) * 0.012 + clamp(m.lat * 0.02, -0.1, 0.1); });
};
B.samurai_armor = (c) => {
  c.add('chest', c.mk('a', () => {
    const bands = [], laces = [];
    for (let i = 0; i < 4; i++) {
      const y0 = 0.0 + i * 0.078, y1 = y0 + 0.074;
      bands.push(T(lathe([[torsoR(y0) + 0.028, y0], [torsoR(y1) + 0.018, y1]], 18), [0, 0, 0], [0, 0, 0], [1, 1, 0.75]));
      laces.push(T(tor(torsoR(y1) + 0.02, 0.004, 3, 24), [0, y1, 0], [HALF, 0, 0], [1, 0.75, 1]));
    }
    return { mainD: bands, acc: laces };
  }));
  for (const s of ['L', 'R']) c.add('sh', c.mk('sode', () => ({
    mainD: [0, 1, 2].map(i => T(cyl(0.112 + i * 0.008, 0.12 + i * 0.008, 0.07, 8, true, HALF - 0.75, 1.5), [-0.03, -0.01 - i * 0.062, 0])),
    acc: [T(box(0.012, 0.012, 0.16), [0.085, 0.03, 0])],
  })), s);
  c.add('hips', c.mk('kusazuri', () => {
    const panels = [], laces = [];
    for (const a of [-1.5, -0.9, -0.3, 0.3, 0.9, 1.5, 2.5, -2.5, PI]) {
      const p = [Math.sin(a) * 0.175, -0.07, Math.cos(a) * 0.135];
      panels.push(T(box(0.11, 0.18, 0.014), p, ya(-0.16, a)));
      laces.push(T(box(0.1, 0.01, 0.018), [p[0], 0.02, p[2]], [0, a, 0]));
    }
    return { main: panels, acc: laces };
  }));
};
B.plates_orbit = (c) => {
  const grp = c.mk('a', () => {
    const plates = [], cores = [];
    for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; const p = [Math.sin(a) * 0.5, Math.sin(a * 2) * 0.06, Math.cos(a) * 0.5]; plates.push(T(cyl(0.065, 0.065, 0.012, 6), p, ya(HALF, a), 1)); cores.push(T(cyl(0.018, 0.018, 0.004, 6), [Math.sin(a) * 0.508, p[1], Math.cos(a) * 0.508], ya(HALF, a))); }
    return { main: plates, glow: cores };
  });
  grp.position.y = 0.18;
  const h = new THREE.Group(); h.add(grp); c.add('chest', h);
  c.tick((dt, t) => { grp.rotation.y = t * 0.9; grp.rotation.x = Math.sin(t * 0.7) * 0.12; grp.position.y = 0.18 + Math.sin(t * 1.3) * 0.02; });
};
function pointsCloud(c, count, seed, fn, size) {
  const R = rng(seed), arr = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) { const p = fn(R); arr[i * 3] = p[0]; arr[i * 3 + 1] = p[1]; arr[i * 3 + 2] = p[2]; }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(arr, 3));
  const m = new THREE.PointsMaterial({ color: c.mainHex, size, sizeAttenuation: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, map: sparkTex() });
  m.userData.partOwned = true;
  const pts = new THREE.Points(g, m); pts.name = c.type + '_points';
  return { pts, m };
}
B.nebula_body = (c) => {
  const sm = c.own({ color: c.mainHex, additive: true, opacity: 0.2, intensity: 1.2 });
  const ell = G('nebula:ell', () => sph(1, 16, 12));
  const chest = c.mesh(ell, sm); chest.position.set(0, 0.16, 0); chest.scale.set(0.25, 0.22, 0.18);
  const hips = c.mesh(ell, sm); hips.scale.set(0.2, 0.14, 0.15);
  const head = c.mesh(ell, sm); head.scale.set(0.135, 0.15, 0.145);
  const { pts, m } = pointsCloud(c, 70, 5, R => { const a = R() * TAU, r = Math.sqrt(R()); return [Math.sin(a) * r * 0.27, -0.25 + R() * 0.62, Math.cos(a) * r * 0.19]; }, 0.03);
  const gc = new THREE.Group(); gc.add(chest, pts); c.add('chest', gc);
  c.add('hips', hips); c.add('head', head);
  c.tick((dt, t) => { sm.opacity = 0.16 + 0.06 * Math.sin(t * 1.9); pts.rotation.y = t * 0.3; m.size = 0.026 + 0.01 * Math.sin(t * 3); });
};

// ===== arms / legs =====
B.boxing_gloves = (c) => {
  c.add('hand', c.mk('a', () => ({
    main: [T(sph(0.07, 14, 10), [0, -0.06, 0.02], [0, 0, 0], [1, 1.15, 1.25]), T(sph(0.03, 10, 8), [-0.055, -0.045, 0.05], [0.3, 0, 0], [1, 1.4, 1])],
    sec: [T(cyl(0.055, 0.058, 0.07, 12), [0, 0.0, 0])], acc: [T(tor(0.057, 0.008, 4, 14), [0, -0.015, 0], [HALF, 0, 0])],
  })));
};
B.arm_cannon = (c) => {
  const S = c.side || 'R';
  const grp = c.mk('a', () => ({
    main: [T(cyl(0.07, 0.062, 0.26, 14), [0, -0.17, 0])], dark: [T(cyl(0.04, 0.045, 0.12, 12), [0, -0.34, 0])],
    glow: [T(tor(0.042, 0.008, 6, 16), [0, -0.4, 0], [HALF, 0, 0]), T(cyl(0.03, 0.03, 0.005, 12), [0, -0.393, 0])],
    acc: [T(tor(0.072, 0.008, 4, 16), [0, -0.1, 0], [HALF, 0, 0]), T(tor(0.072, 0.008, 4, 16), [0, -0.24, 0], [HALF, 0, 0]), T(box(0.012, 0.14, 0.04), [0, -0.18, 0.07])],
  }));
  const muzzle = new THREE.Object3D(); muzzle.name = 'muzzle' + S; muzzle.position.y = -0.42; grp.add(muzzle);
  c.add('fore', grp);
  const hand = c.rig.bones && c.rig.bones['hand' + S];
  if (hand) for (const ch of hand.children) if (ch.isMesh && ch.name === 'hand' + S + '_body') ch.visible = false;
  c.rig.muzzles = c.rig.muzzles || {}; c.rig.muzzles[S] = muzzle;
  c.rig.weaponGroups = c.rig.weaponGroups || {}; c.rig.weaponGroups[S] = grp;
};
B.rope_launchers = (c) => {
  c.add('fore', c.mk('a', () => ({
    dark: [T(tor(0.047, 0.008, 4, 14), [0, -0.2, 0], [HALF, 0, 0])], main: [T(box(0.03, 0.075, 0.045), [-0.045, -0.19, 0])],
    metal: [T(cyl(0.008, 0.011, 0.03, 8), [-0.045, -0.24, 0]), spike([-0.045, -0.15, 0.022], [0, 1, 0.6], 0.008, 0.03, 4)],
    glow: [T(sph(0.007, 6, 4), [-0.045, -0.257, 0])], acc: [T(cyl(0.012, 0.012, 0.05, 8), [-0.045, -0.18, 0.028])],
  })));
};
B.jet_boots = (c) => {
  const b = c.mk('a', () => { const g = bootGeoms(c.q); return { ...g, metal: [T(cyl(0.025, 0.036, 0.05, 10), [0, -0.085, -0.04])], glow: [T(tor(0.026, 0.005, 4, 10), [0, -0.11, -0.04], [HALF, 0, 0])], acc: [...g.acc, T(box(0.008, 0.04, 0.08), [0.058, -0.02, -0.02]), T(box(0.008, 0.04, 0.08), [-0.058, -0.02, -0.02])] }; });
  const fg = G('jet_boots:flame', () => { const a = cone(0.028, 0.16, 8); a.rotateX(PI); a.translate(0, -0.08, 0); return a; });
  const fm = c.own({ color: c.glowHex, additive: true, opacity: 0.75, intensity: 2.4 });
  const flame = c.mesh(fg, fm); flame.position.set(0, -0.11, -0.04); b.add(flame);
  c.add('foot', b);
  const track = tracker(c.rig); const ph = c.side === 'R' ? 1.7 : 0;
  c.tick((dt, t) => { const m = track(dt); const boost = clamp(Math.abs(m.up) * 0.4 + Math.abs(m.fwd) * 0.05, 0, 1.3); flame.scale.set(1, 0.3 + boost + 0.2 * Math.sin(t * 41 + ph), 1); fm.opacity = 0.55 + 0.2 * Math.sin(t * 31 + ph); });
};
B.knee_spikes = (c) => {
  c.add('shin', c.mk('a', () => ({ metal: [T(sph(0.045, 10, 8), [0, 0, 0.045], [0, 0, 0], [1, 1, 0.6])], acc: [spike([0, 0.01, 0.06], [0, 0.3, 1], 0.025, 0.1, 6)] })));
};
B.hoverboard = (c) => {
  const grp = c.mk('a', () => {
    const s = new THREE.Shape(); const W = 0.17, L = 0.33;
    s.moveTo(-W, -L); s.lineTo(-W, L); s.absarc(0, L, W, PI, 0, true); s.lineTo(W, -L); s.absarc(0, -L, W, 0, PI, true);
    const board = ext(s, 0.035, 0.008, 8); board.rotateX(-HALF);
    return {
      main: [T(board, [0, 0.0, 0])], glow: [T(box(0.18, 0.006, 0.7), [0, -0.026, 0])],
      metal: [T(cyl(0.04, 0.05, 0.04, 10), [0, -0.04, 0.34]), T(cyl(0.04, 0.05, 0.04, 10), [0, -0.04, -0.34])],
      acc: [T(box(0.33, 0.008, 0.04), [0, 0.025, 0.25]), T(box(0.33, 0.008, 0.04), [0, 0.025, -0.25])],
    };
  });
  grp.position.y = 0.045;
  const h = new THREE.Group(); h.add(grp); c.add('root', h);
  const track = tracker(c.rig);
  c.tick((dt, t) => { const m = track(dt); grp.position.y = 0.045 + Math.sin(t * 2.5) * 0.012; grp.rotation.z = clamp(m.lat * 0.03, -0.25, 0.25); grp.rotation.x = clamp(-m.fwd * 0.012, -0.15, 0.15); });
};

// ===== held weapons (weapon node: grip at origin, +Z forward with the arm down) =====
function weapon(c, grp, tilt = 0) {
  const S = c.side || 'R';
  grp.rotation.x = tilt;
  const holder = new THREE.Group(); holder.add(grp);
  const w = c.add('weapon', holder);
  const bones = c.rig.bones || {};
  if (!bones['weapon' + S] && w) bones['weapon' + S] = w;
  c.rig.weaponGroups = c.rig.weaponGroups || {}; c.rig.weaponGroups[S] = grp;
  return grp;
}
B.greatsword = (c) => weapon(c, c.mk('a', () => ({
  steel: [along(ext(bladeShape(1.15, 0.07, 0.2, 0.065), 0.016, 0.006), 0.17)],
  main: [T(box(0.06, 0.32, 0.06), [0, 0, 0.15]), spike([0, 0.16, 0.15], [0, 1, 0.3], 0.025, 0.08, 4), spike([0, -0.16, 0.15], [0, -1, 0.3], 0.025, 0.08, 4), T(octa(0.035), [0, 0, -0.16])],
  dark: [rodZ(0.022, 0.024, 0.28, 0)], glow: [0.38, 0.58, 0.78].map(z => T(box(0.03, 0.008, 0.08), [0, 0, z])),
})), -0.4);
B.void_sword = (c) => {
  const shp = poly([[0, -0.03], [0.25, -0.04], [0.45, -0.028], [0.68, -0.046], [0.86, 0], [0.66, 0.036], [0.42, 0.026], [0.2, 0.04], [0, 0.03]]);
  const grp = c.mk('a', () => ({
    voidm: [along(ext(shp, 0.008, 0.004), 0.1), T(box(0.04, 0.05, 0.04), [0, 0, 0.08]), spike([0, 0.02, 0.08], [0, 1, 0.55], 0.018, 0.12, 5), spike([0, -0.02, 0.08], [0, -1, 0.55], 0.018, 0.12, 5)],
    dark: [rodZ(0.017, 0.019, 0.15, 0)], glow: [T(octa(0.022), [0, 0, -0.09]), T(octa(0.018), [0, 0, 0.08], [0, 0, 0], [1.4, 1, 1])],
  }));
  const eg = G('void_sword:edge', () => along(T(ext(shp, 0.003, 0), [0, 0, 0], [0, 0, 0], [1.04, 1.4, 1]), 0.095));
  const em = c.own({ color: c.mainHex === c.hex('primary') ? c.glowHex : c.mainHex, intensity: 2.2 });
  grp.add(c.mesh(eg, em));
  weapon(c, grp, -0.25);
  c.tick((dt, t) => { if (!c.tinted()) em.emissiveIntensity = 2 + Math.sin(t * 5) * 0.8; });
};
B.axe = (c) => weapon(c, c.mk('a', () => {
  const s = new THREE.Shape(); s.moveTo(-0.06, 0.015); s.lineTo(0.06, 0.015); s.lineTo(0.09, -0.05); s.quadraticCurveTo(0.17, -0.15, 0.12, -0.25);
  s.quadraticCurveTo(0.0, -0.2, -0.13, -0.25); s.quadraticCurveTo(-0.15, -0.13, -0.08, -0.05); s.closePath();
  return {
    dark: [rodZ(0.018, 0.02, 0.78, 0.24)], steel: [along(ext(s, 0.014, 0.004, 8), 0.55), spike([0, 0.02, 0.55], [0, 1, 0.15], 0.018, 0.09, 4)],
    main: [rodZ(0.03, 0.03, 0.12, 0.55), rodZ(0.024, 0.024, 0.12, -0.05), T(sph(0.026, 8, 6), [0, 0, -0.16])],
  };
}), -0.2);
B.glaive = (c) => weapon(c, c.mk('a', () => {
  const s = new THREE.Shape(); s.moveTo(0, -0.03); s.quadraticCurveTo(0.22, -0.06, 0.46, 0.07); s.quadraticCurveTo(0.24, 0.015, 0, 0.035); s.closePath();
  return {
    dark: [rodZ(0.017, 0.017, 1.55, 0.27)], steel: [along(ext(s, 0.008, 0.003, 8), 1.04), spike([0, 0, -0.5], [0, 0, -1], 0.02, 0.1, 5)],
    main: [rodZ(0.026, 0.026, 0.06, 1.03), T(tor(0.026, 0.006, 4, 10), [0, 0, 0.99])], glow: [T(tor(0.02, 0.005, 4, 10), [0, 0, 0.93])],
  };
}), -0.15);
B.banner_spear = (c) => {
  const grp = c.mk('a', () => spearGeoms(c.q));
  const pg = new THREE.PlaneGeometry(0.4, 0.55, 6, 8); pg.rotateY(-HALF); pg.translate(0, -0.295, 0.87);
  const src = pg.attributes.position.array.slice(); pg.attributes.position.setUsage(THREE.DynamicDrawUsage);
  const flag = c.mesh(pg, c.mat('mainD'));
  const emb = c.mk('emb', () => ({ aglow: [T(octa(0.04), [0.004, -0.25, 0.87], [0, 0, 0], [0.3, 1.2, 1]), T(octa(0.04), [-0.004, -0.25, 0.87], [0, 0, 0], [0.3, 1.2, 1])] }));
  grp.add(flag, emb);
  weapon(c, grp, -0.15);
  c.tick((dt, t) => {
    const a = pg.attributes.position.array;
    for (let i = 0; i < a.length; i += 3) { const y = src[i + 1], z = src[i + 2], dd = Math.max(0, -y - 0.02); a[i] = Math.sin(t * 4 + y * 8 + z * 6) * 0.035 * dd * 2.5; }
    pg.attributes.position.needsUpdate = true; pg.computeVertexNormals();
    emb.position.x = Math.sin(t * 4 - 0.25 * 8 + 0.87 * 6) * 0.035 * 0.23 * 2.5;
  });
};
B.time_staff = (c) => {
  const grp = c.mk('a', () => ({
    main: [T(cyl(0.018, 0.021, 1.55, 8), [0, 0.2, 0])],
    acc: [T(cyl(0.05, 0.05, 0.012, 12), [0, 0.98, 0]), T(cyl(0.05, 0.05, 0.012, 12), [0, 1.22, 0]), T(cyl(0.026, 0.026, 0.05, 8), [0, 0.95, 0]),
      ...[0, 1, 2].map(i => T(cyl(0.005, 0.005, 0.24, 4), [Math.sin(i / 3 * TAU) * 0.045, 1.1, Math.cos(i / 3 * TAU) * 0.045])), T(cone(0.02, 0.06, 6), [0, -0.6, 0], [PI, 0, 0])],
    glass: [T(cone(0.042, 0.11, 12), [0, 1.155, 0], [PI, 0, 0]), T(cone(0.042, 0.11, 12), [0, 1.045, 0])],
    aglow: [T(cone(0.026, 0.045, 10), [0, 1.012, 0]), T(cone(0.018, 0.03, 10), [0, 1.18, 0], [PI, 0, 0])],
  }));
  const ring = c.mk('rings', () => ({ glow: [T(tor(0.11, 0.005, 4, 32), [0, 0, 0], [HALF, 0, 0]), T(tor(0.09, 0.004, 4, 32), [0, 0, 0], [0.4, 0.6, 0])] }));
  ring.position.y = 1.1; grp.add(ring);
  weapon(c, grp, 0.05);
  c.tick((dt, t) => { ring.rotation.y = t * 1.2; ring.rotation.x = Math.sin(t * 0.9) * 0.6; });
};
B.daggers = (c) => weapon(c, c.mk('a', () => ({
  steel: [along(ext(bladeShape(0.25, 0.019, 0.07, 0.02), 0.006, 0.003), 0.07)], main: [T(box(0.03, 0.07, 0.02), [0, 0, 0.06]), T(sph(0.017, 8, 6), [0, 0, -0.055])],
  dark: [rodZ(0.014, 0.015, 0.1, 0)], glow: [T(box(0.014, 0.004, 0.17), [0, -0.012, 0.18])],
})), -0.15);
B.whip = (c) => {
  const grp = c.mk('a', () => ({ dark: [rodZ(0.018, 0.022, 0.2, 0.03)], acc: [T(sph(0.025, 8, 6), [0, 0, -0.075])] }));
  const lash = c.mk('lash', () => ({
    main: [sweep([[0, 0, 0.13], [0, -0.05, 0.3], [0, -0.3, 0.48], [0, -0.62, 0.42], [0, -0.75, 0.2], [0, -0.78, -0.05]], 26, 5, u => 0.012 * (1 - u) + 0.0025)],
    glow: [T(sph(0.012, 6, 4), [0, -0.78, -0.05])],
  }));
  grp.add(lash);
  weapon(c, grp, 0);
  c.tick((dt, t) => { lash.rotation.y = Math.sin(t * 2) * 0.15; lash.rotation.x = Math.sin(t * 1.3) * 0.05; });
};
B.chain = (c) => {
  const grp = c.mk('a', () => ({ dark: [rodZ(0.02, 0.02, 0.1, 0)] }));
  const links = c.mk('links', () => {
    const curve = new THREE.CatmullRomCurve3([[0, -0.02, 0.05], [0, -0.25, 0.12], [0, -0.5, 0.2], [0, -0.62, 0.38], [0, -0.64, 0.55]].map(p => new THREE.Vector3(...p)));
    const list = [], N = 18, tan = new THREE.Vector3(), q2 = new THREE.Quaternion().setFromAxisAngle(_Y, HALF);
    for (let i = 0; i < N; i++) { const u = i / (N - 1), p = curve.getPointAt(u); curve.getTangentAt(u, tan); const q = new THREE.Quaternion().setFromUnitVectors(_Y, tan); if (i % 2) q.multiply(q2); list.push(T(tor(0.02, 0.0055, 4, 8), [p.x, p.y, p.z], q, [1, 1.5, 1])); }
    const end = curve.getPointAt(1);
    const spikes = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]].map(d => spike([end.x + d[0] * 0.035, end.y + d[1] * 0.035 - 0.03, end.z + d[2] * 0.035 + 0.02], d, 0.012, 0.045, 4));
    return { metal: list, acc: [T(sph(0.045, 10, 8), [end.x, end.y - 0.03, end.z + 0.02]), ...spikes] };
  });
  grp.add(links);
  weapon(c, grp, 0);
  c.tick((dt, t) => { links.rotation.x = Math.sin(t * 2.2) * 0.1; links.rotation.y = Math.sin(t * 1.4) * 0.12; });
};
B.yoyo = (c) => {
  const grp = new THREE.Group();
  const sg = G('yoyo:string', () => { const g = cyl(0.0018, 0.0018, 0.4, 3); g.translate(0, -0.2, 0); return g; });
  const str = c.mesh(sg, c.mat('white'));
  const yo = c.mk('a', () => ({
    main: [T(cyl(0.055, 0.055, 0.018, 16), [0.014, 0, 0], [0, 0, HALF]), T(cyl(0.055, 0.055, 0.018, 16), [-0.014, 0, 0], [0, 0, HALF])],
    dark: [T(cyl(0.018, 0.018, 0.02, 10), [0, 0, 0], [0, 0, HALF])],
    glow: [T(tor(0.052, 0.005, 4, 16), [0.024, 0, 0], [0, HALF, 0]), T(tor(0.052, 0.005, 4, 16), [-0.024, 0, 0], [0, HALF, 0])],
  }));
  grp.add(str, yo);
  weapon(c, grp, 0);
  c.tick((dt, t) => { const y = 0.42 + Math.sin(t * 2.5) * 0.04; yo.position.y = -y; yo.rotation.x = t * 12; str.scale.y = y / 0.4; });
};
B.disc_shield = (c) => {
  const S = c.side || 'R';
  const sh = c.mk('a', () => {
    const disc = lathe([[0, -0.012], [0.24, -0.012], [0.235, 0.0], [0.19, 0.015], [0.1, 0.03], [0, 0.035]], 8);
    const bars = [0, 1, 2].map(i => { const a = HALF + i / 3 * TAU; return T(box(0.028, 0.13, 0.012), [Math.cos(a) * 0.1, Math.sin(a) * 0.1, 0.032], [0, 0, a - HALF]); });
    return {
      main: [T(disc, [0, 0, 0], [HALF, 0, 0])], acc: [T(tor(0.238, 0.016, 4, 8), [0, 0, 0], [0, 0, PI / 8 * 0]), ...bars],
      glow: [T(octa(0.04), [0, 0, 0.04], [0, 0, 0], [1, 1, 0.5]), T(tor(0.175, 0.005, 4, 8), [0, 0, 0.021])],
    };
  });
  sh.position.set(0.075, -0.15, 0.0); sh.rotation.y = HALF;
  const holder = new THREE.Group(); holder.add(sh);
  c.add('fore', holder);
  c.rig.weaponGroups = c.rig.weaponGroups || {}; c.rig.weaponGroups[S] = sh;
};
B.orb = (c) => {
  const grp = new THREE.Group(); grp.position.set(0, -0.09, 0.09);
  const core = c.mk('a', () => ({ main: [sph(0.05, 16, 12)] }));
  const shm = c.own({ color: c.mainHex, additive: true, opacity: 0.25, intensity: 1.4 });
  const shell = c.mesh(G('orb:shell', () => sph(0.078, 16, 12)), shm);
  const ring = c.mk('ring', () => ({ acc: [tor(0.1, 0.005, 4, 32)] }));
  grp.add(core, shell, ring);
  weapon(c, grp, 0);
  c.tick((dt, t) => { grp.position.y = -0.09 + Math.sin(t * 2) * 0.015; ring.rotation.x = t * 1.5; ring.rotation.y = t * 0.7; shm.opacity = 0.2 + 0.08 * Math.sin(t * 3); });
};
B.book = (c) => weapon(c, c.mk('a', () => ({
  main: [T(box(0.045, 0.25, 0.19), [0, -0.07, 0.075])], white: [T(box(0.034, 0.236, 0.182), [0, -0.07, 0.081])],
  acc: [T(box(0.05, 0.255, 0.02), [0, -0.07, -0.02]), T(box(0.05, 0.03, 0.015), [0, -0.07, 0.17]), ...[[0.05, 0.165], [-0.19, 0.165]].map(([y, z]) => T(box(0.05, 0.02, 0.02), [0, y, z]))],
  glow: [T(tor(0.045, 0.004, 4, 20), [0.0235, -0.07, 0.075], [0, HALF, 0]), T(tor(0.045, 0.004, 4, 20), [-0.0235, -0.07, 0.075], [0, HALF, 0]),
    T(octa(0.02), [0.023, -0.07, 0.075], [0, 0, 0], [0.3, 1, 1]), T(octa(0.02), [-0.023, -0.07, 0.075], [0, 0, 0], [0.3, 1, 1])],
})), 0);
B.scythe = (c) => weapon(c, c.mk('a', () => {
  const s = new THREE.Shape(); s.moveTo(0, 0.035); s.quadraticCurveTo(0.32, 0.11, 0.68, -0.2); s.quadraticCurveTo(0.33, 0.0, 0, -0.035); s.closePath();
  return {
    dark: [T(cyl(0.019, 0.021, 1.7, 8), [0, 0.3, 0])], main: [T(cyl(0.03, 0.03, 0.06, 8), [0, 1.12, 0])],
    steel: [along(ext(s, 0.008, 0.003, 10), 0.0, 1.12), spike([0, 1.12, -0.02], [0, 0, -1], 0.015, 0.08, 4)], glow: [T(octa(0.02), [0, 1.12, 0.03])],
  };
}), 0.05);
B.batons = (c) => weapon(c, c.mk('a', () => ({
  main: [rodZ(0.016, 0.018, 0.52, 0.15)], dark: [rodZ(0.021, 0.021, 0.14, -0.01)],
  acc: [T(tor(0.024, 0.006, 4, 10), [0, 0, 0.075]), T(sph(0.022, 8, 6), [0, 0, -0.11])], glow: [T(sph(0.02, 8, 6), [0, 0, 0.41])],
})), -0.2);

// ===== fx =====
B.eyes_glow = (c) => {
  const g = c.mk('a', () => ({ main: [T(sph(1, 10, 8), [0.041, 0.006, 0.104], [0, 0, 0], [0.022, 0.013, 0.008]), T(sph(1, 10, 8), [-0.041, 0.006, 0.104], [0, 0, 0], [0.022, 0.013, 0.008])] }));
  const hm = c.own({ color: c.mainHex, additive: true, opacity: 0.35, intensity: 1.5 });
  const hg = G('eyes_glow:halo', () => merge([T(sph(1, 10, 8), [0.041, 0.006, 0.106], [0, 0, 0], [0.034, 0.022, 0.012]), T(sph(1, 10, 8), [-0.041, 0.006, 0.106], [0, 0, 0], [0.034, 0.022, 0.012])]));
  g.add(c.mesh(hg, hm));
  c.add('head', g);
  c.tick((dt, t) => { hm.opacity = 0.28 + 0.1 * Math.sin(t * 3.1); });
};
B.glow_lines = (c) => {
  c.add('chest', c.mk('chest', () => {
    const l1 = sweep([torsoPt(-1.0, 0.29, 0.006), torsoPt(-0.5, 0.2, 0.008), torsoPt(0, 0.13, 0.008)], 10, 4, () => 0.0045);
    return { main: [l1, ...mirX([l1]), sweep([torsoPt(0, 0.13, 0.008), torsoPt(0, 0.05, 0.006), torsoPt(0, -0.03, 0.004)], 6, 4, () => 0.0045)] };
  }));
  for (const s of ['L', 'R']) {
    c.add('arm', c.mk('arm', () => ({ main: [T(box(0.007, 0.24, 0.007), [0.055, -0.15, 0])] })), s);
    c.add('fore', c.mk('fore', () => ({ main: [T(box(0.007, 0.2, 0.007), [0.047, -0.13, 0])] })), s);
    c.add('thigh', c.mk('thigh', () => ({ main: [T(box(0.007, 0.34, 0.007), [0, -0.22, 0.083], [0.06, 0, 0])] })), s);
    c.add('shin', c.mk('shin', () => ({ main: [T(box(0.007, 0.3, 0.007), [0.03, -0.22, 0.055], [0.04, 0, 0])] })), s);
  }
};
function alphaCyl(rt, rb, h, seg, hs, fade) {
  const g = cyl(rt, rb, h, seg, true); g.translate(0, h / 2, 0);
  const P = g.attributes.position, col = new Float32Array(P.count * 4);
  for (let i = 0; i < P.count; i++) { col[i * 4] = col[i * 4 + 1] = col[i * 4 + 2] = 1; col[i * 4 + 3] = fade(P.getY(i) / h); }
  g.setAttribute('color', new THREE.BufferAttribute(col, 4));
  return g;
}
B.aura = (c) => {
  const outerG = G('aura:outer', () => alphaCyl(0.55, 0.42, 2.1, 20, 4, f => 0.32 * Math.pow(1 - f, 1.3)));
  const innerG = G('aura:inner', () => alphaCyl(0.42, 0.32, 1.7, 16, 3, f => 0.4 * Math.pow(1 - f, 1.5)));
  const ringG = G('aura:ring', () => {
    const g = new THREE.RingGeometry(0.3, 0.75, 32, 1); g.rotateX(-HALF);
    const P = g.attributes.position, col = new Float32Array(P.count * 4);
    for (let i = 0; i < P.count; i++) { const r = Math.hypot(P.getX(i), P.getZ(i)); col[i * 4] = col[i * 4 + 1] = col[i * 4 + 2] = 1; col[i * 4 + 3] = r < 0.4 ? 0.5 : 0; }
    g.setAttribute('color', new THREE.BufferAttribute(col, 4)); return g;
  });
  const m = c.own({ color: c.mainHex, dark: true, additive: true, opacity: 1, side: 'double', vertexColors: true, intensity: 1.8 });
  const outer = c.mesh(outerG, m), inner = c.mesh(innerG, m), ring = c.mesh(ringG, m); ring.position.y = 0.02;
  const g = new THREE.Group(); g.add(outer, inner, ring);
  const wr = clamp(fin(c.rig.radius, 0.45) / 0.45, 0.8, 2.2); g.scale.set(wr, 1, wr);
  c.add('root', g);
  c.tick((dt, t) => { inner.rotation.y = t * 0.8; outer.rotation.y = -t * 0.5; const p = 1 + 0.04 * Math.sin(t * 5); outer.scale.set(p, 1 + 0.03 * Math.sin(t * 3.3), p); m.opacity = 0.8 + 0.2 * Math.sin(t * 7.3); ring.scale.setScalar(1 + 0.08 * Math.sin(t * 2.4)); });
};
B.runes_orbit = (c) => {
  const grp = c.mk('a', () => {
    const R = rng(31), list = [T(tor(0.55, 0.004, 3, 64), [0, 0, 0], [HALF, 0, 0])];
    for (let i = 0; i < 8; i++) {
      const a = i / 8 * TAU, strokes = [T(box(0.01, 0.11, 0.004))];
      const n = 2 + Math.floor(R() * 2);
      for (let k = 0; k < n; k++) { const y = (R() - 0.5) * 0.08, sgn = R() < 0.5 ? -1 : 1; strokes.push(T(box(0.008, 0.05, 0.004), [sgn * 0.018, y, 0], [0, 0, sgn * (0.5 + R() * 0.6)])); }
      if (R() < 0.5) strokes.push(T(tor(0.02, 0.004, 3, 10), [0, 0.065, 0]));
      list.push(...xf(strokes, [Math.sin(a) * 0.55, 0, Math.cos(a) * 0.55], [0, a, 0]));
    }
    return { main: list };
  });
  grp.position.y = 0.1;
  const h = new THREE.Group(); h.add(grp); c.add('hips', h);
  c.tick((dt, t) => { grp.rotation.y = t * 0.7; grp.rotation.x = Math.sin(t * 0.9) * 0.08; grp.position.y = 0.1 + Math.sin(t * 1.5) * 0.02; });
};
B.orbit_orbs = (c) => {
  const og = G('orbit_orbs:orb', () => sph(0.04, 10, 8));
  const m = c.mat('main');
  const holder = new THREE.Group(); holder.position.y = 0.2;
  const tilts = [[0.3, 0.2], [-0.4, 0.5], [0.9, -0.3], [-0.8, 0.1]], speeds = [1.6, -1.2, 1.0, -1.9];
  const pivots = tilts.map(([x, z], i) => { const tilt = new THREE.Group(); tilt.rotation.set(x, 0, z); const pv = new THREE.Group(); const orb = c.mesh(og, m); orb.position.x = 0.5 + i * 0.03; pv.add(orb); tilt.add(pv); holder.add(tilt); return pv; });
  c.add('chest', holder);
  c.tick((dt, t) => { pivots.forEach((p, i) => { p.rotation.y = t * speeds[i] + i * 1.7; }); });
};
B.electric_arcs = (c) => {
  const ARCS = 4, SEG = 7;
  const pos = new Float32Array(ARCS * SEG * 2 * 3);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3).setUsage(THREE.DynamicDrawUsage));
  const m = new THREE.LineBasicMaterial({ color: c.mainHex, transparent: true, opacity: 0.95, blending: THREE.AdditiveBlending, depthWrite: false });
  m.userData.partOwned = true;
  if (c.rig.materials && !c.rig.materials.includes(m)) c.rig.materials.push(m);
  const lines = new THREE.LineSegments(g, m); lines.frustumCulled = false; lines.name = 'electric_arcs';
  const grp = new THREE.Group(); grp.add(lines);
  const w = c.add('root', grp);
  const names = ['handL', 'handR', 'elL', 'elR', 'chest', 'hips', 'head', 'shL', 'shR', 'kn' + 'L', 'knR'];
  const bones = names.map(n => c.rig.bones && c.rig.bones[n]).filter(Boolean);
  const inv = new THREE.Matrix4(), A = new THREE.Vector3(), Bv = new THREE.Vector3();
  const R = rng(99);
  let next = 0;
  const regen = () => {
    if (!w || bones.length < 2) return;
    w.updateWorldMatrix(true, false); inv.copy(w.matrixWorld).invert();
    let o = 0; const jit = 0.12;
    let visible = 0;
    for (let a = 0; a < ARCS; a++) {
      if (R() < 0.25) { for (let k = 0; k < SEG * 6; k++) pos[o++] = 0; continue; }
      visible++;
      bones[Math.floor(R() * bones.length)].getWorldPosition(A).applyMatrix4(inv);
      bones[Math.floor(R() * bones.length)].getWorldPosition(Bv).applyMatrix4(inv);
      A.x += (R() - 0.5) * 0.2; A.y += (R() - 0.5) * 0.2; A.z += (R() - 0.5) * 0.2;
      if (A.distanceTo(Bv) < 0.15) { Bv.x += 0.25; Bv.y += 0.1; }
      let px = A.x, py = A.y, pz = A.z;
      for (let s = 1; s <= SEG; s++) {
        const f = s / SEG, e = Math.sin(PI * f) * jit;
        const x = lerp(A.x, Bv.x, f) + (s < SEG ? (R() - 0.5) * 2 * e : 0), y = lerp(A.y, Bv.y, f) + (s < SEG ? (R() - 0.5) * 2 * e : 0), z = lerp(A.z, Bv.z, f) + (s < SEG ? (R() - 0.5) * 2 * e : 0);
        pos[o++] = px; pos[o++] = py; pos[o++] = pz; pos[o++] = x; pos[o++] = y; pos[o++] = z; px = x; py = y; pz = z;
      }
    }
    for (let i = 0; i < pos.length; i++) if (!Number.isFinite(pos[i])) pos[i] = 0;
    g.attributes.position.needsUpdate = true;
    m.opacity = visible ? 0.75 + R() * 0.25 : 0;
  };
  regen();
  c.tick((dt, t) => { if (t >= next || t < next - 1) { next = t + 0.05 + R() * 0.07; regen(); } });
};
B.crystal_shards = (c) => {
  for (const s of ['L', 'R']) {
    c.add('sh', c.mk('sh', () => ({ crystal: [crystal([0.02, 0.06, 0], [0.4, 1, 0], 0.08, 0.022), crystal([0.045, 0.045, -0.03], [0.6, 0.8, -0.3], 0.06, 0.018), crystal([0.0, 0.065, 0.03], [0.2, 1, 0.3], 0.055, 0.016)] })), s);
    c.add('fore', c.mk('fore', () => ({ crystal: [crystal([0.045, -0.1, 0], [1, 0.3, 0], 0.05, 0.016), crystal([0.045, -0.17, -0.01], [1, 0.1, -0.4], 0.04, 0.013)] })), s);
  }
  c.add('chest', c.mk('back', () => {
    const z = torsoPt(PI, 0.22, 0)[2];
    return { crystal: [crystal([0, 0.25, z], [0, 0.4, -1], 0.1, 0.026), crystal([0.07, 0.18, z + 0.01], [0.4, 0.3, -1], 0.07, 0.02), crystal([-0.07, 0.18, z + 0.01], [-0.4, 0.3, -1], 0.07, 0.02)] };
  }));
  const m = c.crystalMat();
  if (!c.rig._crystalPulse) { c.rig._crystalPulse = true; c.tick((dt, t) => { if (!c.tinted()) m.emissiveIntensity = 0.45 + 0.2 * Math.sin(t * 2.4); }); }
};
function crack(seed, pts0, n = 5, amp = 0.02) {
  const R = rng(seed);
  const pts = [];
  for (let i = 0; i <= n; i++) { const f = i / n; const a = pts0[0], b = pts0[1]; pts.push([lerp(a[0], b[0], f) + (i && i < n ? (R() - 0.5) * amp : 0), lerp(a[1], b[1], f), lerp(a[2], b[2], f) + (i && i < n ? (R() - 0.5) * amp * 0.3 : 0)]); }
  return sweep(pts, n * 2, 3, u => 0.0055 * (1 - Math.abs(u - 0.5)), 0.05);
}
/** Jagged crack around a vertical limb of radius r (bone coords, from y0 to y1). */
function limbCrack(seed, r, y0, y1, a0) {
  const R = rng(seed), pts = [];
  for (let i = 0; i <= 5; i++) { const f = i / 5, a = a0 + (R() - 0.5) * 0.7 + f * 0.6; pts.push([Math.sin(a) * r, lerp(y0, y1, f), Math.cos(a) * r]); }
  return sweep(pts, 10, 3, u => 0.005 * (1 - Math.abs(u - 0.5)), 0.05);
}
B.lava_cracks = (c) => {
  const m = c.own({ color: c.mainHex, intensity: 2 });
  const mk = (key, build) => { const L = layers('lava_cracks:' + key, build); const g = new THREE.Group(); for (const n of Object.keys(L)) g.add(c.mesh(L[n], m)); return g; };
  c.add('chest', mk('chest', () => {
    const list = [];
    const lines = [[[-0.5, 0.3], [-0.3, 0.2]], [[-0.3, 0.2], [-0.45, 0.08]], [[-0.3, 0.2], [0.05, 0.12]], [[0.05, 0.12], [0.35, 0.02]], [[0.4, 0.28], [0.15, 0.2]], [[PI - 0.4, 0.28], [PI + 0.3, 0.12]]];
    lines.forEach(([a, b], i) => list.push(crack(10 + i, [torsoPt(a[0], a[1], 0.008), torsoPt(b[0], b[1], 0.008)], 5, 0.03)));
    return { m: list };
  }));
  for (const s of ['L', 'R']) {
    c.add('arm', mk('arm', () => ({ m: [limbCrack(1, 0.058, -0.04, -0.26, 1.2)] })), s);
    c.add('fore', mk('fore', () => ({ m: [limbCrack(2, 0.05, -0.03, -0.2, 0.6)] })), s);
    c.add('thigh', mk('thigh', () => ({ m: [limbCrack(3, 0.088, -0.05, -0.4, 0.4)] })), s);
    c.add('shin', mk('shin', () => ({ m: [limbCrack(4, 0.066, -0.05, -0.36, -0.3)] })), s);
  }
  c.tick((dt, t) => { if (!c.tinted()) m.emissiveIntensity = 1.6 + 0.8 * Math.sin(t * 2.2) + 0.3 * Math.sin(t * 7.1); });
};
function rippleGeo(sx, sy, sz, ws = 20, hs = 14) {
  const g = sph(1, ws, hs); g.scale(sx, sy, sz);
  const src = g.attributes.position.array.slice();
  const nrm = g.attributes.normal.array.slice();
  g.attributes.position.setUsage(THREE.DynamicDrawUsage);
  g.computeBoundingSphere(); if (g.boundingSphere) g.boundingSphere.radius *= 1.15;
  return {
    geometry: g,
    update(t) {
      const a = g.attributes.position.array;
      for (let i = 0; i < a.length; i += 3) { const x = src[i], y = src[i + 1], z = src[i + 2]; const d = 0.008 * Math.sin(t * 3 + y * 30 + Math.atan2(x, z) * 3); a[i] = x + nrm[i] * d; a[i + 1] = y + nrm[i + 1] * d; a[i + 2] = z + nrm[i + 2] * d; }
      g.attributes.position.needsUpdate = true; g.computeVertexNormals();
    },
  };
}
B.water_body = (c) => {
  const m = new THREE.MeshStandardMaterial({ color: c.mainHex, metalness: 0.2, roughness: 0.05, transparent: true, opacity: 0.34, depthWrite: false, emissive: new THREE.Color(c.mainHex), emissiveIntensity: 0.25 });
  m.userData.partOwned = true; if (c.rig.materials && !c.rig.materials.includes(m)) c.rig.materials.push(m);
  const chest = rippleGeo(0.24, 0.21, 0.18), hips = rippleGeo(0.2, 0.13, 0.15, 16, 10), head = rippleGeo(0.135, 0.15, 0.14, 16, 12);
  const mc = c.mesh(chest.geometry, m); mc.position.y = 0.16;
  c.add('chest', mc); c.add('hips', c.mesh(hips.geometry, m)); c.add('head', c.mesh(head.geometry, m));
  let acc = 0;
  c.tick((dt, t) => { acc += dt; if (acc < 1 / 30) return; acc = 0; chest.update(t); hips.update(t + 1); head.update(t + 2); m.opacity = 0.3 + 0.05 * Math.sin(t * 1.7); });
};
B.light_prism = (c) => {
  const grp = new THREE.Group(); grp.position.set(0.32, 0.5, -0.12);
  const prism = c.mk('a', () => ({ crystal: [T(cyl(0.05, 0.05, 0.13, 3))], aglow: [T(cyl(0.012, 0.012, 0.14, 6))] }));
  const raysG = G('light_prism:rays', () => {
    const cols = ['#ff4848', '#ffa030', '#fff050', '#50ff8a', '#4a8cff', '#b050ff'];
    const list = cols.map((h, i) => {
      const g = T(spike([0, 0, 0], [1, -0.25 + 0.1 * i, 0.32 * (i - 2.5)], 0.012, 0.5, 4));
      const C = new THREE.Color(h), n = g.attributes.position.count, col = new Float32Array(n * 3);
      for (let k = 0; k < n; k++) { col[k * 3] = C.r; col[k * 3 + 1] = C.g; col[k * 3 + 2] = C.b; }
      g.setAttribute('color', new THREE.BufferAttribute(col, 3)); return g;
    });
    const g = mergeGeometries(list, false); list.forEach(x => x.dispose()); return g;
  });
  const rm = new THREE.MeshBasicMaterial({ color: '#ffffff', vertexColors: true, transparent: true, opacity: 0.6, blending: THREE.AdditiveBlending, depthWrite: false });
  rm.userData.partOwned = true; if (c.rig.materials && !c.rig.materials.includes(rm)) c.rig.materials.push(rm);
  const rays = c.mesh(raysG, rm);
  grp.add(prism, rays);
  c.add('chest', grp);
  c.tick((dt, t) => { prism.rotation.y = t * 1.2; rays.rotation.y = t * 0.4; grp.position.y = 0.5 + Math.sin(t * 1.8) * 0.02; rm.opacity = 0.45 + 0.2 * Math.sin(t * 6.3); });
};
B.stars_sparkle = (c) => {
  const { pts, m } = pointsCloud(c, 50, 17, R => { const a = R() * TAU, r = 0.18 + R() * 0.25; return [Math.sin(a) * r, -0.7 + R() * 1.3, Math.cos(a) * r * 0.8]; }, 0.045);
  const stars = c.mk('a', () => {
    const R = rng(23), list = [];
    const star = poly(Array.from({ length: 8 }, (_, i) => { const a = i / 8 * TAU, r = i % 2 ? 0.009 : 0.035; return [Math.sin(a) * r, Math.cos(a) * r]; }));
    for (let i = 0; i < 7; i++) { const a = i / 7 * TAU + R(); const r = 0.32 + R() * 0.12; list.push(T(new THREE.ShapeGeometry(star), [Math.sin(a) * r, -0.4 + R() * 0.9, Math.cos(a) * r], [0, a, 0], 0.7 + R() * 0.6)); }
    return { main: list };
  });
  stars.traverse(o => { if (o.isMesh) o.material = c.own({ color: c.mainHex, intensity: 2.2, side: 'double' }); });
  const sm = stars.children[0] && stars.children[0].material;
  const g = new THREE.Group(); g.add(pts, stars); c.add('chest', g);
  c.tick((dt, t) => { pts.rotation.y = t * 0.4; m.size = 0.045 * (0.8 + 0.3 * Math.sin(t * 4)); m.opacity = 0.7 + 0.3 * Math.sin(t * 5.3); stars.rotation.y = -t * 0.3; const s = 1 + 0.15 * Math.sin(t * 3); stars.scale.setScalar(s); if (sm && !c.tinted()) sm.emissiveIntensity = 1.8 + Math.sin(t * 6) * 0.7; });
};

// ================================================================ v2 quality builders (parts-v2a)
// Head pieces conform to the v2 skull (skull/headPt above); everything scales its segment counts with c.n().

// ----- helmets -----
B.helmet_full = (c) => {
  c.hideFace();
  const P = c.P;
  c.add('head', c.mk('a:' + c.body, () => {
    const crest = (x, y, z) => 0.005 * Math.exp(-((x / 0.14) ** 2)) * Math.max(0, y) + 0.004 * sst(-0.1, -0.6, y) * Math.max(0, z);
    const slit = patch(c.n(14, 6), 2, (u, v) => {
      const az = lerp(-0.8, 0.8, u), el = 0.05 + 0.07 * Math.abs(az) / 0.8 + v * 0.065, d = dirAE(az, el);
      return headPt(d[0], d[1], d[2], 0.027, P, true);
    }, [0, 0, 0]);
    const vents = [-0.22, 0, 0.22].map(az => { const a = dirAE(az, -0.48), b = dirAE(az, -0.74); return bar(headPt(a[0], a[1], a[2], 0.027, P, true), headPt(b[0], b[1], b[2], 0.027, P, true), 0.018, 0.006); });
    const groove = headLine([[1.05, 0.55], [1.45, 0.22], [1.9, -0.12], [2.3, -0.3]], 0.0168, P, 0.0026, c.n(10, 4), 4);
    const ear = (sx) => { const p = headPt(sx, 0.02, -0.12, 0.016, P, true); return { m: T(cyl(0.033, 0.037, 0.024, c.n(16, 8)), p, [0, 0, HALF]), g: T(tor(0.024, 0.0035, 3, c.n(14, 8)), [p[0] + sx * 0.0125, p[1], p[2]], [0, HALF, 0]) }; };
    const eL = ear(1), eR = ear(-1);
    return {
      main: [headShell(c.n(26, 12), c.n(18, 9), 0.016, P, true, crest)],
      main2: [headPatch(c.n(14, 6), c.n(9, 4), -1.0, 1.0, -0.95, 0.3, 0.023, P, true)],
      glow: [slit, eL.g, eR.g],
      dark: [...vents, T(cyl(0.084, 0.094, 0.05, c.n(18, 8), true), [0, -0.122, -0.012])],
      acc: [headLine([[0, 0.34], [0, 0.85], [0, 1.35], [0, 1.85], [0, 2.4]], 0.02, P, u => 0.0075 - 0.003 * u, c.n(16, 6), 5),
        headLine([[-0.98, 0.31], [-0.5, 0.35], [0, 0.37], [0.5, 0.35], [0.98, 0.31]], 0.025, P, 0.0045, c.n(14, 6), 4)],
      panel: [groove, ...mirX([groove])],
      metal: [eL.m, eR.m],
    };
  }));
};
B.helmet_visor = (c) => {
  const P = c.P;
  c.add('head', c.mk('a:' + c.body, () => {
    const ear = (sx) => { const p = headPt(sx, 0.0, -0.1, 0.016, P, true); return { m: T(cyl(0.034, 0.036, 0.026, c.n(16, 8)), p, [0, 0, HALF]), g: T(tor(0.025, 0.004, 3, c.n(14, 8)), [p[0] + sx * 0.0135, p[1], p[2]], [0, HALF, 0]) }; };
    const eL = ear(1), eR = ear(-1);
    const fin = (() => { const s = poly([[-0.06, 0], [0.05, 0], [0.03, 0.03], [-0.045, 0.012]]); const p = headPt(0, 1, -0.35, 0.012, P, true); return T(extQ(s, 0.008, 0.002, c.q, 4), p, [0.25, -HALF, 0]); })();
    return {
      main: [headPatch(c.n(20, 8), c.n(12, 6), 0.95, TAU - 0.95, -0.85, 1.42, 0.016, P, true), headPatch(c.n(20, 8), c.n(4, 2), -PI, PI, 1.25, HALF, 0.016, P, true),
        headPatch(c.n(12, 6), c.n(4, 2), -1.0, 1.0, 0.44, 1.3, 0.016, P, true)],
      visor: [headPatch(c.n(14, 6), c.n(6, 3), -1.08, 1.08, -0.34, 0.46, 0.034, P, true)],
      acc: [headLine([[-1.08, 0.46], [-0.5, 0.48], [0, 0.49], [0.5, 0.48], [1.08, 0.46]], 0.035, P, 0.005, c.n(14, 6), 4),
        headLine([[-1.08, -0.34], [-0.5, -0.36], [0, -0.37], [0.5, -0.36], [1.08, -0.34]], 0.035, P, 0.004, c.n(14, 6), 4),
        headLine([[0, 0.55], [0, 1.0], [0, 1.6], [0, 2.3]], 0.018, P, 0.0055, c.n(12, 5), 4)],
      metal: [eL.m, eR.m, fin],
      glow: [eL.g, eR.g],
    };
  }));
};
B.helmet_wolf = (c) => {
  c.hideFace();
  const P = c.P;
  c.add('head', c.mk('a:' + c.body, () => {
    const snout = T(lathe([[0.062, 0], [0.059, 0.04], [0.05, 0.08], [0.036, 0.112], [0.016, 0.13], [0, 0.133]], c.n(14, 7)), [0, -0.035, 0.075], [HALF, 0, 0], [1, 1, 0.74]);
    const earS = poly([[-0.036, 0], [0.036, 0], [0.006, 0.115]]), innerS = poly([[-0.022, 0.012], [0.022, 0.012], [0.005, 0.085]]);
    const earAt = headPt(0.5, 0.85, -0.05, 0.004, P, true);
    const ear = T(extQ(earS, 0.016, 0.004, c.q, 3), earAt, [-0.2, 0, -0.32]);
    const inner = T(extQ(innerS, 0.006, 0, c.q, 3), [earAt[0], earAt[1], earAt[2] + 0.012], [-0.2, 0, -0.32]);
    const eye = bar(headPt(0.2, 0.12, 1, 0.024, P, true), headPt(0.55, 0.2, 0.85, 0.024, P, true), 0.009, 0.006);
    const ruff = [];
    for (let i = 0; i < 7; i++) { const az = PI + (i - 3) * 0.32, d = dirAE(az, -0.15 + (i % 2) * 0.12); const p = headPt(d[0], d[1], d[2], 0.01, P, true); ruff.push(spike(p, [d[0] * 0.6, -0.55, d[2] * 0.9 - 0.3], 0.02, 0.07 + (i % 2) * 0.02, c.n(5, 4))); }
    const fang = spike([0.026, -0.072, 0.175], [0, -1, 0.12], 0.007, 0.03, 4);
    return {
      main: [headShell(c.n(24, 12), c.n(16, 8), 0.016, P, true), snout, ear, ...mirX([ear])],
      main2: [headPatch(c.n(12, 5), c.n(4, 2), -0.95, 0.95, 0.22, 0.5, 0.026, P, true), headPatch(c.n(10, 5), c.n(3, 2), -0.8, 0.8, -0.95, -0.52, 0.03, P, true), ...ruff],
      acc: [inner, ...mirX([inner])],
      dark: [T(sph(0.018, c.n(10, 6), c.n(8, 5)), [0, -0.026, 0.204], [0, 0, 0], [1.3, 0.9, 1])],
      white: [fang, ...mirX([fang])],
      glow: [eye, ...mirX([eye])],
    };
  }));
};
B.helmet_samurai = (c) => {
  const P = c.P;
  c.add('head', c.mk('a:' + c.body, () => {
    const crest = new THREE.Shape();
    crest.moveTo(-0.15, 0.13); crest.quadraticCurveTo(-0.1, 0.0, 0, 0); crest.quadraticCurveTo(0.1, 0.0, 0.15, 0.13);
    crest.quadraticCurveTo(0.08, 0.035, 0, 0.032); crest.quadraticCurveTo(-0.08, 0.035, -0.15, 0.13);
    const ribs = [], NR = c.n(12, 8);
    for (let i = 0; i < NR; i++) { const az = i / NR * TAU; ribs.push(headLine([[az, 0.3], [az, 0.75], [az, 1.2], [az, HALF - 0.06]], 0.025, P, 0.0034, c.n(5, 3), 3)); }
    const rimPts = []; for (let i = 0; i <= 24; i++) rimPts.push([-PI + i / 24 * TAU, 0.28]);
    const layers = [], edges = [];
    for (let i = 0; i < 3; i++) {
      const rt = 0.126 + i * 0.016, rb = 0.16 + i * 0.018, y = -0.005 - i * 0.04;
      layers.push(T(cyl(rt, rb, 0.05, c.n(16, 8), true, 0.95, TAU - 1.9), [0, y, -0.005]));
      const pts = []; for (let k = 0; k <= 14; k++) { const th = 0.95 + k / 14 * (TAU - 1.9); pts.push([Math.sin(th) * (rb + 0.002), y - 0.025, Math.cos(th) * (rb + 0.002) - 0.005]); }
      edges.push(sweep(pts, c.n(12, 6), 3, () => 0.0035));
    }
    const flap = (sx) => { const d = dirAE(sx * 1.1, 0.02), p = headPt(d[0], d[1], d[2], 0.03, P, true); return T(extQ(rrect(0.055, 0.065, 0.014), 0.008, 0.002, c.q, 3), p, ya(0, sx * 1.55)); };
    return {
      main: [headPatch(c.n(22, 10), c.n(8, 4), -PI, PI, 0.26, HALF, 0.02, P, true), flap(1), flap(-1)],
      mainD: [...layers, headPatch(c.n(14, 6), 2, -0.95, 0.95, 0.31, 0.2, 0, P, true, null, (u, v) => 0.02 + 0.036 * v)],
      acc: [...ribs, headLine(rimPts, 0.024, P, 0.0065, c.n(22, 10), 4), ...edges, T(extQ(crest, 0.008, 0.002, c.q, 8), [0, 0.07, 0.14], [-0.15, 0, 0])],
      aglow: [T(octa(0.014), [0, 0.078, 0.148])],
    };
  }));
};

// ----- masks (conform to the face, non-smooth skull) -----
const EYE_AZ = Math.atan2(0.36, 0.93), EYE_EL = 0.06;
B.mask_eye = (c) => {
  const P = c.P;
  c.add('head', c.mk('a:' + c.body, () => {
    const W = 1.22;
    const el0 = (az) => -0.13 + 0.12 * Math.pow(Math.abs(az) / W, 1.5) - 0.05 * Math.exp(-((az / 0.14) ** 2));
    const el1 = (az) => 0.29 - 0.06 * (Math.abs(az) / W) ** 2 + 0.09 * sst(0.85, W, Math.abs(az));
    const hole = (az, el) => (((Math.abs(az) - EYE_AZ) / 0.19) ** 2 + ((el - EYE_EL - 0.01) / 0.105) ** 2) < 1;
    const f = (u, v) => { const az = lerp(-W, W, u), el = lerp(el0(az), el1(az), v), d = dirAE(az, el); return headPt(d[0], d[1], d[2], 0.0065, P, false); };
    const skip = (u, v) => { const az = lerp(-W, W, u); return hole(az, lerp(el0(az), el1(az), v)); };
    const rim = []; for (let k = 0; k <= 16; k++) { const a = k / 16 * TAU; rim.push([EYE_AZ + Math.cos(a) * 0.19, EYE_EL + 0.01 + Math.sin(a) * 0.105]); }
    const ring = headLine(rim, 0.011, P, 0.0032, c.n(18, 8), 3, false);
    const strap = headLine([[W - 0.05, 0.12], [1.8, 0.14], [PI, 0.16], [TAU - 1.8, 0.14], [TAU - W + 0.05, 0.12]], 0.004, P, 0.006, c.n(14, 6), 4, true);
    return { main: [patch(c.n(30, 12), c.n(8, 4), f, [0, 0, 0], skip), strap], glow: [ring, ...mirX([ring])] };
  }));
};
function faceMaskBase(c, P, withMouth) {
  const vents = withMouth ? [-0.5, -0.56, -0.62].map(el => headLine([[-0.22, el], [0, el - 0.015], [0.22, el]], 0.0125, P, 0.004, c.n(6, 3), 3, false)) : [];
  const lens = patch(c.n(6, 3), 2, (u, v) => { const az = lerp(EYE_AZ - 0.2, EYE_AZ + 0.2, u), el = EYE_EL - 0.02 + 0.06 * u + lerp(0, 0.07 - 0.04 * Math.abs(u - 0.4), v); const d = dirAE(az, el); return headPt(d[0], d[1], d[2], 0.0135, P, false); }, [0, 0, 0]);
  const cheek = headLine([[0.5, -0.12], [0.62, -0.4], [0.7, -0.62]], 0.0115, P, 0.0026, c.n(8, 4), 3, false);
  return {
    main: [headPatch(c.n(22, 10), c.n(16, 7), -1.5, 1.5, -1.0, 0.66, 0.009, P, false)],
    glow: [lens, ...mirX([lens])],
    dark: vents,
    panel: [cheek, ...mirX([cheek])],
    acc: [headLine([[0, 0.64], [0, 0.3], [0, -0.1]], 0.013, P, u => 0.0045 - 0.0015 * u, c.n(8, 4), 4, false)],
  };
}
B.mask_full = (c) => {
  c.hideFace();
  const P = c.P;
  c.add('head', c.mk('a:' + c.body, () => {
    const L = faceMaskBase(c, P, true);
    const g = headPt(0, 0.5, 1, 0.016, P, false);
    L.aglow = [T(octa(0.012), g, [0, 0, 0], [0.75, 1.3, 0.45])];
    return L;
  }));
};
B.mask_grin = (c) => {
  c.hideFace();
  const P = c.P;
  c.add('head', c.mk('a:' + c.body, () => {
    const L = faceMaskBase(c, P, false);
    const W = 0.78, mid = (az) => -0.52 + 0.17 * (Math.abs(az) / W) ** 2;
    L.dark = [patch(c.n(18, 8), 2, (u, v) => { const az = lerp(-W, W, u), h = 0.055 * (1 - 0.6 * (Math.abs(az) / W) ** 2), d = dirAE(az, mid(az) + (v - 0.5) * h); return headPt(d[0], d[1], d[2], 0.0118, P, false); }, [0, 0, 0])];
    const teeth = [];
    for (let i = -5; i <= 5; i++) { const az = i / 5 * (W - 0.08), d = dirAE(az, mid(az) + 0.004), p = headPt(d[0], d[1], d[2], 0.0135, P, false); teeth.push(T(box(0.011, 0.024 * (1 - 0.4 * (Math.abs(i) / 5) ** 2), 0.006), p, ya(0, az))); }
    L.white = teeth;
    return L;
  }));
};

// ----- torso -----
B.chest_plate = (c) => {
  c.add('chest', c.mk('a', () => {
    const yb = (ax) => -0.03 + 0.1 * Math.pow(ax, 1.2), yt = (xn) => 0.33 - 0.025 * Math.abs(xn) - 0.035 * Math.exp(-Math.pow(xn / 0.18, 2));
    const front = patch(c.n(16, 8), c.n(9, 5), (u, v) => { const xn = u * 2 - 1; return torsoPt(xn * 1.15, lerp(yb(Math.abs(xn)), yt(xn), v), 0.016); }, [0, 0.15, 0]);
    const back = patch(c.n(14, 7), c.n(7, 4), (u, v) => { const xn = u * 2 - 1, ax = Math.abs(xn); return torsoPt(PI + xn * 1.05, lerp(0.05 + 0.06 * ax, 0.31 - 0.02 * ax, v), 0.014); }, [0, 0.15, 0]);
    const pec = (s) => patch(c.n(9, 4), c.n(6, 3), (u, v) => torsoPt(s * lerp(0.075, 1.02, u), lerp(0.155 + 0.035 * u, 0.312 - 0.03 * u * u, v), 0.025 + 0.004 * Math.sin(PI * v)), [0, 0.2, 0]);
    const abs = [];
    for (let r = 0; r < 3; r++) for (const s of [1, -1]) {
      const y0 = -0.015 + r * 0.05;
      abs.push(patch(c.n(4, 2), 2, (u, v) => torsoPt(s * lerp(0.06, 0.5 - r * 0.04, u), lerp(y0, y0 + 0.04, v), 0.022), [0, 0.1, 0]));
    }
    const rimT = [], rimB = [];
    for (let i = 0; i <= 12; i++) { const xn = i / 6 - 1; rimT.push(torsoPt(xn * 1.15, yt(xn) - 0.002, 0.02)); rimB.push(torsoPt(xn * 1.15, yb(Math.abs(xn)) + 0.002, 0.02)); }
    const ridge = sweep([torsoPt(0, -0.02, 0.026), torsoPt(0, 0.08, 0.03), torsoPt(0, 0.17, 0.032), torsoPt(0, 0.27, 0.03)], c.n(10, 4), 4, () => 0.0055);
    const groove = sweep([torsoPt(0.95, 0.06, 0.018), torsoPt(0.8, 0.1, 0.0185), torsoPt(0.62, 0.135, 0.019)], c.n(6, 3), 3, () => 0.0028);
    const zc = torsoPt(0, 0.12, 0.03)[2];
    const out = {
      mainD: [front, back],
      main: [pec(1), pec(-1)],
      main2: abs,
      acc: [sweep(rimT, c.n(18, 8), 4, () => 0.0065), sweep(rimB, c.n(18, 8), 4, () => 0.0055), ridge,
        sweep([torsoPt(PI, 0.06, 0.02), torsoPt(PI, 0.18, 0.022), torsoPt(PI, 0.3, 0.02)], c.n(8, 4), 4, () => 0.007)],
      metal: [T(cyl(0.03, 0.034, 0.012, 6), [0, 0.12, zc + 0.002], [HALF, 0, 0])],
      glow: [T(octa(0.017), [0, 0.12, zc + 0.01], [0, 0, 0], [1, 1.25, 0.5])],
      panel: [groove, ...mirX([groove])],
    };
    if (!c.lo) out.glow.push(T(tor(0.036, 0.0028, 3, c.n(12, 6)), [0, 0.12, zc + 0.009], [0, 0, PI / 6]));
    return out;
  }));
};
B.chest_gem = (c) => {
  const grp = c.mk('a', () => {
    const z = torsoPt(0, 0.165, 0.004)[2], N = c.n(8, 6);
    const crown = T(cone(1, 1, N), [0, 0.165, z + 0.02], [HALF, 0, 0], [0.028, 0.018, 0.04]);
    const pav = T(cone(1, 1, N), [0, 0.165, z + 0.004], [-HALF, 0, 0], [0.028, 0.012, 0.04]);
    const prongs = [0, 1, 2, 3].map(i => { const a = i * HALF + 0.785; return bar([Math.cos(a) * 0.046, 0.165 + Math.sin(a) * 0.046, z + 0.004], [Math.cos(a) * 0.03, 0.165 + Math.sin(a) * 0.03, z + 0.024], 0.008, 0.006); });
    return {
      metal: [T(lathe([[0.034, -0.008], [0.05, -0.006], [0.053, 0.004], [0.046, 0.012], [0.036, 0.01]], N), [0, 0.165, z + 0.006], [HALF, 0, 0]), ...prongs],
      main: [crown, pav],
      acc: c.lo ? [] : [T(tor(0.058, 0.003, 3, c.n(20, 8)), [0, 0.165, z + 0.004])],
    };
  });
  const z = torsoPt(0, 0.165, 0.004)[2];
  const hm = c.own({ color: c.mainHex, additive: true, opacity: 0.35, intensity: 1.6, side: 'double' });
  const halo = c.mesh(G('chest_gem:halo', () => new THREE.CircleGeometry(0.06, 16)), hm); halo.position.set(0, 0.165, z + 0.027);
  grp.add(halo);
  c.add('chest', grp);
  c.tick((dt, t) => { const p = 0.5 + 0.5 * Math.sin(t * 2.6); hm.opacity = 0.18 + 0.22 * p; halo.scale.setScalar(0.85 + 0.3 * p); });
};
/** Layered pauldron in shoulder-bone coords (outward +X), tilted like v1. */
function padLayers(c, extra) {
  return c.mk('pad', () => {
    const n = c.n;
    const dome = T(sph(0.095, n(20, 10), n(10, 6), 0, TAU, 0, 1.22), [0, 0, 0], [0, 0, 0], [1.1, 0.84, 1.06]);
    const lames = [], trims = [], rivets = [];
    for (let i = 0; i < (c.lo ? 1 : 2); i++) {
      const r0 = 0.1 + i * 0.007, y = -0.035 - i * 0.034;
      lames.push(T(cyl(r0, r0 + 0.012, 0.04, n(16, 8), true, HALF - 1.25, 2.5), [0.012 + i * 0.008, y, 0], [0, 0, -0.08 * i]));
      const pts = []; for (let k = 0; k <= 10; k++) { const th = HALF - 1.25 + k / 10 * 2.5; pts.push([0.012 + i * 0.008 + Math.sin(th) * (r0 + 0.013), y - 0.02, Math.cos(th) * (r0 + 0.013)]); }
      trims.push(sweep(pts, n(12, 6), 3, () => 0.0042));
    }
    const rimPts = []; for (let k = 0; k <= 16; k++) { const a = k / 16 * TAU; rimPts.push([Math.cos(a) * 0.103, 0.024, Math.sin(a) * 0.099]); }
    trims.push(sweep(rimPts, n(20, 10), 4, () => 0.0085));
    for (let k = 0; k < (c.lo ? 0 : 6); k++) { const a = HALF - 1.1 + k / 5 * 2.2; rivets.push(T(sph(0.0065, 6, 4), [Math.sin(a) * 0.104 + 0.004, 0.03, Math.cos(a) * 0.1])); }
    // emissive strip over the dome crown (front → back)
    const strip = []; for (let k = 0; k <= 8; k++) { const zz = -0.07 + k / 8 * 0.14, yy = 0.0798 * Math.sqrt(Math.max(0, 1 - (0.045 / 0.1045) ** 2 - (zz / 0.1007) ** 2)); strip.push([0.045, yy + 0.003, zz]); }
    const L = { main: [dome], main2: lames, acc: trims, metal: rivets, glow: [sweep(strip, n(10, 4), 3, () => 0.0035)] };
    if (extra) extra(L);
    const Pp = [0.012, 0.016, 0], R = [0, 0, -0.42];
    for (const k of Object.keys(L)) L[k] = xf(L[k], Pp, R);
    return L;
  });
}
B.shoulder_pads = (c) => { c.add('sh', padLayers(c)); };
B.shoulder_spikes = (c) => {
  c.add('sh', padLayers(c, (L) => {
    const s = c.n(6, 4);
    L.steel = [spike([0.0, 0.07, 0], [0.3, 1, 0], 0.022, 0.12, s), spike([0.045, 0.055, 0.045], [0.6, 0.8, 0.3], 0.018, 0.09, s), spike([0.045, 0.055, -0.045], [0.6, 0.8, -0.3], 0.018, 0.09, s)];
    L.metal.push(...[[0.0, 0.07, 0], [0.045, 0.055, 0.045], [0.045, 0.055, -0.045]].map(p => T(tor(0.019, 0.004, 3, c.n(10, 6)), p, [HALF, 0, 0])));
  }));
};

// ----- capes / scarf -----
function capeTop(c, mantle) {
  return c.mk(mantle ? 'top_m' : 'top', () => {
    const clasp = (sx) => [T(tor(0.024, 0.0055, 4, c.n(14, 8)), [sx * 0.17, 0.288, 0.072], [0.25, sx * 0.45, 0]), T(sph(0.019, c.n(10, 6), c.n(8, 5)), [sx * 0.17, 0.288, 0.072], [0.25, sx * 0.45, 0], [1, 1, 0.6])];
    const a = clasp(1), b = clasp(-1);
    const L = {
      acc: [sweep([[0.165, 0.29, 0.06], [0.13, 0.31, -0.07], [0, 0.315, -0.13], [-0.13, 0.31, -0.07], [-0.165, 0.29, 0.06]], c.n(14, 8), 6, () => 0.014)],
      trim: [a[0], b[0]], aglow: [a[1], b[1]],
    };
    if (mantle) {
      L.mainD = [T(lathe([[0.07, 0.362], [0.15, 0.348], [0.25, 0.332], [0.31, 0.302], [0.333, 0.262], [0.338, 0.222]], c.n(22, 10), 0.95, TAU - 1.9), [0, 0, -0.01], [0, 0, 0], [1, 1, 0.62])];
      const hem = []; for (let k = 0; k <= 16; k++) { const ph = 0.95 + k / 16 * (TAU - 1.9); hem.push([Math.sin(ph) * 0.34, 0.222, Math.cos(ph) * 0.34 * 0.62 - 0.01]); }
      L.trim.push(sweep(hem, c.n(20, 10), 4, () => 0.0055));
    }
    return L;
  });
}
const capeOpt = (c, o) => ({ ...o, cols: c.n(o.cols, 4), rows: c.n(o.rows, 6) });
B.cape = (c) => {
  addCloth(c, 'chest', [0, 0.3, -0.135], capeOpt(c, { w: 0.44, h: 1.0, cols: 8, rows: 14, flare: f => 1 + 0.55 * f, wrap: 0.07, lift: 1, folds: 0.014, foldN: 3, trim: 1,
    sec: true, secFlare: 0.55, secCols: 9, secRows: 13, secMat: c.mat('mainD') }),
    [[c.mat('main'), c.mat('trim')], [c.mat('lining'), c.mat('lining')]]);
  c.add('chest', capeTop(c, !c.lo));
};
B.wing_cape = (c) => {
  addCloth(c, 'chest', [0, 0.3, -0.135], capeOpt(c, {
    w: 0.44, h: 1.1, cols: 14, rows: 12, flare: f => 1 + 1.5 * Math.pow(f, 0.85), wrap: 0.06, lift: 1.1, wave: 0.06, swayX: 0.3, folds: 0.008, foldN: 6, trim: 1,
    len: xn => (0.8 + 0.2 * Math.abs(Math.cos(xn * PI * 2))) * (1 - 0.32 * xn * xn),
  }), [[c.mat('main'), c.mat('trim')], [c.mat('lining'), c.mat('lining')]]);
  c.add('chest', capeTop(c, false));
};
B.scarf = (c) => {
  c.add('chest', c.mk('a', () => ({
    main: [T(tor(0.066, 0.027, c.n(8, 5), c.n(18, 10)), [0, 0.318, -0.005], [HALF + 0.12, 0, 0], [1, 1.1, 1]), T(sph(0.033, c.n(12, 6), c.n(9, 5)), [0.03, 0.3, -0.085], [0, 0, 0], [1, 0.85, 1])],
    main2: c.lo ? [] : [T(tor(0.068, 0.006, 3, c.n(18, 10)), [0, 0.296, -0.005], [HALF + 0.12, 0, 0], [1, 1.1, 1]), T(tor(0.068, 0.006, 3, c.n(18, 10)), [0, 0.34, -0.005], [HALF + 0.12, 0, 0], [1, 1.1, 1])],
  })));
  const m = c.mat('mainD');
  const tails = [[[0.018, 0.29, -0.09], 0.075, 0.55, [0.12, -1, -0.45]], [[0.06, 0.29, -0.085], 0.065, 0.45, [0.3, -1, -0.5]]];
  if (SEC && typeof SEC.addChain === 'function') {
    const bone = c.bone('chest'), [sx, sy, sz] = chestK(c), made = [];
    for (const [at, w, h, dir] of tails) {
      try {
        const hd = bone && SEC.addChain(c.rig, bone, { shape: 'ribbon', segments: 7, length: h * sy, width: w * sx, radius: w * sx * 0.4, offset: [at[0] * sx, at[1] * sy, at[2] * sz], dir, material: m, wind: 1.8, taper: 0.8 });
        if (secHandleObj(hd)) made.push(hd); else if (hd && hd.dispose) hd.dispose();
      } catch (e) { if (!secWarned) { secWarned = true; console.warn('[parts] secondary.addChain failed, using built-in scarf', e && e.message); } }
    }
    if (made.length === tails.length) { for (const hd of made) { c.objs.push(secHandleObj(hd)); (c.rig.secondaryParts = c.rig.secondaryParts || []).push(hd); } return; }
    for (const hd of made) { try { hd.dispose && hd.dispose(); } catch (e) { /* ignore */ } }
  }
  addCloth(c, 'chest', tails[0][0], { w: 0.075, h: 0.55, cols: 2, rows: c.n(10, 6), wrap: 0, lift: 1.9, wave: 0.22, theta0: 0.25, swayX: 0.4 }, [m]);
  addCloth(c, 'chest', tails[1][0], { w: 0.065, h: 0.45, cols: 2, rows: c.n(10, 6), wrap: 0, lift: 2.1, wave: 0.26, theta0: 0.32, swayX: 0.45 }, [m]);
};

// ----- wings -----
B.wings_mech = (c) => {
  const blades = (from, to) => c.mk('bl' + from, () => {
    const main = [], inset = [], glow = [];
    const Ls = [0.62, 0.74, 0.64, 0.5, 0.4], As = [0.58, 0.24, -0.08, -0.38, -0.66];
    for (let i = from; i < to; i++) {
      const L = Ls[i];
      const sh = poly([[0, -0.03], [L * 0.55, -0.026], [L * 0.62, -0.012], [L * 0.86, -0.02], [L, 0.004], [L * 0.92, 0.03], [L * 0.32, 0.04], [0, 0.036]]);
      main.push(T(extQ(sh, 0.012, 0.003, c.q, 2), [0.02, 0, -0.013 * i], [0, 0.35, As[i]]));
      if (!c.lo) inset.push(T(extQ(poly([[L * 0.12, -0.012], [L * 0.5, -0.012], [L * 0.7, 0.002], [L * 0.3, 0.02], [L * 0.12, 0.018]]), 0.004, 0, c.q, 2), [0.02, 0, -0.013 * i - 0.009], [0, 0.35, As[i]]));
      glow.push(T(T(box(L * 0.62, 0.006, 0.02), [L * 0.52, 0.034, 0]), [0.02, 0, -0.013 * i], [0, 0.35, As[i]]));
    }
    return { main, main2: inset, glow };
  });
  const hub = c.mk('hub', () => ({
    metal: [T(cyl(0.036, 0.036, 0.055, c.n(14, 8)), [0, 0, 0], [HALF, 0, 0]), T(box(0.08, 0.03, 0.03), [-0.04, 0, 0.01])],
    acc: [T(tor(0.038, 0.006, 4, c.n(14, 8)), [0, 0, 0.012]), T(tor(0.038, 0.006, 4, c.n(14, 8)), [0, 0, -0.016])],
    dark: [T(cyl(0.02, 0.03, 0.04, c.n(12, 6), true), [0, -0.02, -0.04], [HALF + 0.5, 0, 0])],
    glow: [T(cyl(0.017, 0.017, 0.004, c.n(12, 6)), [0, -0.033, -0.055], [HALF + 0.5, 0, 0])],
  }));
  const up = blades(0, 2), lo = blades(2, c.lo ? 4 : 5);
  const grp = new THREE.Group(); grp.add(up, lo, hub); grp.position.set(0.07, 0.24, -0.165);
  const h = new THREE.Group(); h.add(grp); c.add('chest', h);
  const ph = c.side === 'R' ? 0.4 : 0, track = tracker(c.rig);
  let spread = 0;
  c.tick((dt, t) => {
    const m = track(dt);
    spread += (clamp(Math.abs(m.fwd) * 0.06 + Math.abs(m.up) * 0.12, 0, 0.45) - spread) * Math.min(1, dt * 4);
    grp.rotation.y = Math.sin(t * 1.4 + ph) * 0.05 - spread * 0.5; grp.rotation.z = Math.sin(t * 1.4 + 1 + ph) * 0.04;
    up.rotation.z = spread * 0.35 + Math.sin(t * 1.9 + ph) * 0.02; lo.rotation.z = -spread * 0.3 - Math.sin(t * 1.9 + ph) * 0.02;
  });
};
B.wings_feather = (c) => {
  const grp = c.mk('a', () => {
    const curve = new THREE.CatmullRomCurve3([[0, 0, 0], [0.22, 0.12, -0.04], [0.48, 0.2, -0.08], [0.72, 0.12, -0.1], [0.86, 0.0, -0.1]].map(p => new THREE.Vector3(...p)));
    const feather = (L, w) => { const s = new THREE.Shape(); s.moveTo(0, 0); s.quadraticCurveTo(L * 0.45, w, L, w * 0.15); s.quadraticCurveTo(L * 0.55, -w * 0.55, 0, 0); return extQ(s, 0.004, 0, c.q, 5); };
    const prim = [], sec = [], cov = [], shafts = [];
    const NP = c.n(14, 8), NS = c.n(10, 5), NC = c.lo ? 0 : c.n(10, 6);
    for (let i = 0; i < NP; i++) {
      const u = 0.5 + 0.5 * i / (NP - 1), p = curve.getPointAt(u), L = 0.34 + 0.3 * (u - 0.5) * 2, a = -1.95 + 1.45 * (u - 0.5) * 2;
      prim.push(T(feather(L, 0.05), [p.x, p.y, p.z - 0.004 * i - 0.012], [0, 0, a]));
      if (c.hi) shafts.push(T(T(box(L * 0.85, 0.0035, 0.006), [L * 0.42, 0.004, 0]), [p.x, p.y, p.z - 0.004 * i - 0.009], [0, 0, a]));
    }
    for (let i = 0; i < NS; i++) { const u = 0.08 + 0.42 * i / Math.max(1, NS - 1), p = curve.getPointAt(u); sec.push(T(feather(0.26 + 0.12 * u, 0.048), [p.x, p.y, p.z - 0.003 * i - 0.006], [0, 0, -1.75 + 0.5 * u])); }
    for (let i = 0; i < NC; i++) { const u = 0.08 + 0.85 * i / Math.max(1, NC - 1), p = curve.getPointAt(u); cov.push(T(feather(0.12 + 0.1 * u, 0.042), [p.x, p.y + 0.012, p.z + 0.008], [0, 0, -1.55 + 1.05 * u])); }
    return { main: [sweep(curve, c.n(14, 6), c.n(7, 4), u => 0.03 * (1 - u) + 0.01), ...prim, ...sec], main2: cov, white: shafts };
  });
  grp.position.set(0.06, 0.25, -0.15); grp.scale.setScalar(0.85);
  const h = new THREE.Group(); h.add(grp); c.add('chest', h);
  const track = tracker(c.rig); let air = 0, ph = 0;
  c.tick((dt, t) => {
    const m = track(dt);
    air += (clamp(Math.abs(m.up) * 0.25 + Math.abs(m.fwd) * 0.05, 0, 1) - air) * Math.min(1, dt * 3);
    ph += dt * (1.8 + air * 4.5);
    grp.rotation.y = 0.45 - air * 0.25 + Math.sin(ph) * (0.07 + air * 0.25); grp.rotation.z = Math.sin(ph) * (0.06 + air * 0.22);
  });
};
B.wings_energy = (c) => {
  const shapes = [
    [[0, 0], [0.3, 0.3], [0.8, 0.45], [0.62, 0.22], [0.9, 0.12], [0.32, -0.04]],
    [[0, -0.02], [0.35, 0.02], [0.78, -0.08], [0.55, -0.12], [0.72, -0.26], [0.25, -0.12]],
    [[0, -0.05], [0.25, -0.15], [0.48, -0.42], [0.3, -0.32], [0.32, -0.5], [0.12, -0.2]],
  ];
  const geo = G('wings_energy:panels', () => merge(shapes.map((s, i) => T(new THREE.ShapeGeometry(poly(s)), [0.02, 0, -0.02 * i], [0, 0.4, 0]))));
  const fm = c.own({ color: c.mainHex, additive: true, opacity: 0.42, side: 'double', intensity: 2 });
  const panel = c.mesh(geo, fm);
  const edges = c.mk('edges', () => {
    const list = [];
    shapes.forEach((s, i) => { for (let k = 0; k < s.length; k++) { const a = s[k], b = s[(k + 1) % s.length]; list.push(T(bar([a[0], a[1], 0], [b[0], b[1], 0], 0.007, 0.004), [0.02, 0, -0.02 * i], [0, 0.4, 0])); } });
    return { main: list };
  });
  const spines = c.mk('spine', () => ({ main: [sweep([[0, 0, 0], [0.35, 0.18, -0.12], [0.8, 0.42, -0.3]], c.n(10, 5), 4, u => 0.008 * (1 - u) + 0.002), sweep([[0, 0, 0], [0.4, 0.0, -0.16], [0.72, -0.08, -0.29]], c.n(10, 5), 4, u => 0.007 * (1 - u) + 0.002)],
    acc: [T(sph(0.026, c.n(10, 6), c.n(8, 5)))] }));
  const grp = new THREE.Group(); grp.add(panel, edges, spines); grp.position.set(0.06, 0.24, -0.16);
  const h = new THREE.Group(); h.add(grp); c.add('chest', h);
  c.tick((dt, t) => { fm.opacity = 0.3 + 0.16 * Math.sin(t * 4); const s = 1 + 0.035 * Math.sin(t * 4); grp.scale.setScalar(s); grp.rotation.y = Math.sin(t * 1.6) * 0.08; });
};

// ----- arms / legs -----
B.gauntlets = (c) => {
  c.add('fore', c.mk('a', () => {
    const n = c.n;
    const plates = [0, 1, 2].slice(0, c.lo ? 1 : 3).map(i => T(cyl(0.063 + i * 0.002, 0.066 + i * 0.002, 0.045, n(12, 6), true, HALF - 1.05, 2.1), [0, -0.12 - i * 0.04, 0]));
    const rivets = c.lo ? [] : [-0.12, -0.16, -0.2].map(y => T(sph(0.006, 6, 4), [0.069, y - 0.012, 0.03]));
    return {
      main: [lathe([[0.047, -0.262], [0.059, -0.25], [0.062, -0.2], [0.059, -0.14], [0.054, -0.1], [0.064, -0.088], [0.062, -0.076], [0.05, -0.076]], n(14, 8))],
      main2: plates,
      acc: [bar([0.067, -0.25, 0], [0.067, -0.1, 0], 0.012, 0.022), spike([0.066, -0.12, 0], [1, 0.7, 0], 0.011, 0.05, n(5, 4))],
      metal: rivets,
      glow: [T(tor(0.061, 0.0045, 3, n(16, 8)), [0, -0.214, 0], [HALF, 0, 0]), ...(c.lo ? [] : [bar([0.069, -0.235, -0.028], [0.069, -0.15, -0.028], 0.004, 0.006)])],
    };
  }));
  c.add('hand', c.mk('k', () => ({
    acc: [T(extQ(rrect(0.075, 0.064, 0.012), 0.018, 0.004, c.q, 3), [0, -0.095, 0.01], [HALF, 0, HALF])],
    main: [T(extQ(rrect(0.07, 0.065, 0.016), 0.012, 0.003, c.q, 3), [0.043, -0.05, 0.005], [0, HALF, 0])],
    glow: c.lo ? [] : [T(sph(0.008, 6, 4), [0.05, -0.05, 0.005])],
  })));
};
B.bracers = (c) => {
  c.add('fore', c.mk('a', () => {
    const n = c.n, runes = [];
    if (!c.lo) for (let k = 0; k < 5; k++) { const a = HALF - 0.8 + k * 0.4, r = 0.0575; runes.push(bar([Math.sin(a) * r, -0.15, Math.cos(a) * r], [Math.sin(a + 0.12) * r, -0.21 + (k % 2) * 0.02, Math.cos(a + 0.12) * r], 0.003, 0.003)); }
    return {
      main: [lathe([[0.044, -0.242], [0.055, -0.236], [0.057, -0.2], [0.056, -0.15], [0.058, -0.13], [0.049, -0.125]], n(14, 8))],
      acc: [T(tor(0.0565, 0.0035, 3, n(16, 8)), [0, -0.234, 0], [HALF, 0, 0]), T(tor(0.0575, 0.0035, 3, n(16, 8)), [0, -0.132, 0], [HALF, 0, 0])],
      glow: [T(tor(0.0572, 0.003, 3, n(16, 8)), [0, -0.18, 0], [HALF, 0, 0]), ...runes],
      metal: [T(cyl(0.017, 0.019, 0.008, n(8, 6)), [0.058, -0.18, 0], [0, 0, HALF])],
      aglow: [T(octa(0.012), [0.066, -0.18, 0], [0, 0, 0], [0.6, 1, 1])],
    };
  }));
};
B.greaves = (c) => {
  c.add('shin', c.mk('a', () => {
    const n = c.n;
    return {
      mainD: [lathe([[0.066, -0.04], [0.075, -0.1], [0.077, -0.2], [0.068, -0.3], [0.06, -0.37], [0.064, -0.395]], n(14, 7), -1.3, 2.6)],
      main: [T(sph(0.056, n(12, 6), n(8, 4), 0, TAU, 0, HALF), [0, 0, 0.04], [HALF, 0, 0]), T(cyl(0.05, 0.055, 0.02, n(10, 6), true, -1.1, 2.2), [0, -0.05, 0.02], [0.4, 0, 0])],
      acc: [bar([0, -0.06, 0.079], [0, -0.36, 0.064], 0.01, 0.012), T(tor(0.056, 0.0045, 3, n(14, 8), PI), [0, 0.0, 0.04], [0, 0, 0])],
      glow: c.lo ? [] : [bar([0.05, -0.12, 0.058], [0.044, -0.3, 0.05], 0.004, 0.005)],
      metal: c.lo ? [] : [-0.1, -0.2, -0.3].map(y => T(sph(0.0055, 6, 4), [-0.05, y, 0.054])),
    };
  }));
};
function bootGeoms(q = 'high') {
  const k = QK[q] || 1, n = (x, m = 3) => Math.max(m, Math.round(x * k));
  const sole = T(extQ(rrect(0.12, 0.28, 0.05), 0.024, 0.005, q, 4), [0, -0.064, 0.05], [HALF, 0, 0]);
  return {
    dark: [sole],
    main: [T(sph(1, n(14, 8), n(9, 5)), [0, -0.035, 0.055], [0, 0, 0], [0.062, 0.045, 0.13]), T(sph(1, n(12, 6), n(8, 5)), [0, -0.03, -0.035], [0, 0, 0], [0.056, 0.052, 0.055])],
    acc: [T(sph(1, n(12, 6), n(8, 5), 0, TAU, 0, HALF * 1.2), [0, -0.045, 0.135], [0, 0, 0], [0.064, 0.042, 0.066])],
  };
}
B.boots_armored = (c) => {
  c.add('foot', c.mk('a', () => {
    const g = bootGeoms(c.q);
    g.main2 = c.lo ? [] : [T(extQ(rrect(0.06, 0.09, 0.015), 0.01, 0.003, c.q, 3), [0, 0.008, 0.08], [HALF + 0.45, 0, 0])];
    g.glow = c.lo ? [] : [bar([0.063, -0.045, -0.02], [0.063, -0.045, 0.12], 0.004, 0.006)];
    return g;
  }));
  c.add('shin', c.mk('shaft', () => ({
    main: [lathe([[0.062, -0.42], [0.066, -0.39], [0.07, -0.32], [0.076, -0.24], [0.078, -0.225]], c.n(14, 7), -1.35, 2.7)],
    acc: [T(tor(0.06, 0.009, 4, c.n(16, 8)), [0, -0.415, 0], [HALF, 0, 0]), bar([0, -0.4, 0.075], [0, -0.24, 0.08], 0.012, 0.012), T(tor(0.077, 0.004, 3, c.n(16, 8), 2.7), [0, -0.23, 0], [HALF, 0, HALF - 1.35])],
  })));
};
B.belt = (c) => {
  c.add('hips', c.mk('a', () => {
    const n = c.n;
    const pouches = [0.95, 1.6, 2.35, -0.95, -1.6, -2.35].map(a => T(extQ(rrect(0.046, 0.052, 0.01), 0.032, 0.004, c.q, 2), [Math.sin(a) * 0.158, 0.058, Math.cos(a) * 0.128], [0, a, 0]));
    const flaps = c.lo ? [] : [0.95, 1.6, 2.35, -0.95, -1.6, -2.35].map(a => T(box(0.05, 0.016, 0.006), [Math.sin(a) * 0.176, 0.076, Math.cos(a) * 0.146], [0, a, 0]));
    return {
      main: [T(lathe([[0.148, 0.04], [0.156, 0.042], [0.157, 0.088], [0.148, 0.09], [0.148, 0.04]], n(24, 12)), [0, 0, 0], [0, 0, 0], [1, 1, 0.8]), ...pouches],
      main2: flaps,
      trim: [T(extQ(rrect(0.07, 0.058, 0.014), 0.018, 0.004, c.q, 3), [0, 0.065, 0.128])],
      glow: [T(cyl(0.014, 0.014, 0.005, n(12, 6)), [0, 0.065, 0.142], [HALF, 0, 0])],
    };
  }));
};

// ----- held weapons -----
B.sword = (c) => weapon(c, c.mk('a', () => {
  const n = c.n;
  const guard = sweep([[0, -0.1, 0.125], [0, -0.06, 0.1], [0, 0, 0.094], [0, 0.06, 0.1], [0, 0.1, 0.125]], n(12, 6), n(6, 4), u => 0.006 + 0.01 * (1 - Math.abs(2 * u - 1)));
  const rings = c.lo ? [] : [-0.045, -0.015, 0.015, 0.045].map(z => T(tor(0.0178, 0.0026, 3, n(10, 6)), [0, 0, z]));
  return {
    steel: [along(extQ(bladeShape(0.74, 0.03, 0.12, 0.028), 0.008, 0.004, c.q, 4), 0.11)],
    main: [guard, T(extQ(rrect(0.03, 0.055, 0.01), 0.034, 0.004, c.q, 3), [0, 0, 0.094], [0, HALF, 0]), T(lathe([[0, 0], [0.022, 0.005], [0.026, 0.018], [0.02, 0.032], [0, 0.036]], n(12, 6)), [0, 0, -0.07], [-HALF, 0, 0])],
    grip: [rodZ(0.016, 0.018, 0.15, 0, n(10, 6))],
    acc: rings,
    dark: [T(box(0.0022, 0.009, 0.5), [0.0085, 0, 0.42]), T(box(0.0022, 0.009, 0.5), [-0.0085, 0, 0.42])],
    glow: [T(box(0.003, 0.0035, 0.36), [0.0098, 0, 0.42]), T(box(0.003, 0.0035, 0.36), [-0.0098, 0, 0.42])],
    aglow: [T(octa(0.011), [0, 0, -0.108], [0, 0, 0], [1, 1, 1.3]), T(sph(0.007, 6, 4), [0, 0.1, 0.126]), T(sph(0.007, 6, 4), [0, -0.1, 0.126])],
  };
}), -0.25);
B.katana = (c) => weapon(c, c.mk('a', () => {
  const n = c.n;
  const s = new THREE.Shape(); s.moveTo(0, -0.016); s.quadraticCurveTo(0.45, -0.012, 0.84, 0.035); s.lineTo(0.9, 0.062); s.quadraticCurveTo(0.45, 0.03, 0, 0.016); s.closePath();
  const qb = (t) => { const a = 1 - t; return [2 * a * t * 0.45 + t * t * 0.9, a * a * 0.016 + 2 * a * t * 0.03 + t * t * 0.062]; };
  const hi = []; for (let k = 0; k <= 8; k++) { const p = qb(0.04 + k / 8 * 0.7); hi.push([0, p[1] - 0.009, 0.14 + p[0]]); }
  const bohi = sweep(hi.map(p => [0.0062, p[1], p[2]]), n(10, 5), 3, () => 0.0016);
  const wraps = [];
  if (!c.lo) for (let i = 0; i < 7; i++) wraps.push(T(tor(0.0172, 0.0028, 3, n(8, 6)), [0, 0, -0.085 + i * 0.027], [(i % 2 ? 1 : -1) * 0.38, 0, 0]));
  const holes = [0, 1, 2, 3].map(i => { const a = i * HALF + 0.78; return T(cyl(0.007, 0.007, 0.009, 6), [Math.cos(a) * 0.026, Math.sin(a) * 0.026, 0.133], [HALF, 0, 0]); });
  return {
    steel: [along(extQ(s, 0.006, 0.003, c.q, 10), 0.14)],
    main: [T(cyl(0.04, 0.04, 0.007, n(16, 8)), [0, 0, 0.133], [HALF, 0, 0]), T(lathe([[0, 0], [0.018, 0.002], [0.019, 0.012], [0.012, 0.02], [0, 0.021]], n(10, 6)), [0, 0, -0.112], [-HALF, 0, 0])],
    acc: [T(box(0.014, 0.03, 0.016), [0, 0.004, 0.144]), T(cyl(0.03, 0.03, 0.003, n(14, 8)), [0, 0, 0.128], [HALF, 0, 0]), T(cyl(0.03, 0.03, 0.003, n(14, 8)), [0, 0, 0.138], [HALF, 0, 0]),
      ...(c.lo ? [] : [T(box(0.006, 0.01, 0.022), [0.0175, 0, -0.01]), T(box(0.006, 0.01, 0.022), [-0.0175, 0, 0.03])])],
    dark: [rodZ(0.0158, 0.017, 0.24, 0.01, n(10, 6)), ...holes, bohi, ...mirX([bohi])],
    sec: wraps,
  };
}), -0.3);
function spearGeoms(q = 'high') {
  const k = QK[q] || 1, n = (x, m = 3) => Math.max(m, Math.round(x * k));
  const leaf = new THREE.Shape().moveTo(0, 0).quadraticCurveTo(0.09, -0.06, 0.3, 0).quadraticCurveTo(0.09, 0.06, 0, 0);
  const wraps = q === 'low' ? [] : [-0.1, -0.06, -0.02, 0.02, 0.06, 0.1].map(z => T(tor(0.0185, 0.0028, 3, n(10, 6)), [0, 0, z]));
  return {
    dark: [rodZ(0.016, 0.017, 1.75, 0.33, n(10, 6))],
    steel: [along(extQ(leaf, 0.008, 0.004, q, 6), 1.22), T(box(0.02, 0.006, 0.2), [0, 0, 1.33])],
    main: [T(lathe([[0.017, 0], [0.024, 0.01], [0.022, 0.05], [0.016, 0.085], [0.011, 0.1]], n(12, 6)), [0, 0, 1.12], [HALF, 0, 0]), rodZ(0.022, 0.02, 0.05, -0.53, n(10, 6)),
      spike([0, 0, -0.555], [0, 0, -1], 0.018, 0.07, n(6, 4))],
    acc: [T(tor(0.0235, 0.0035, 3, n(12, 6)), [0, 0, 1.135]), T(tor(0.019, 0.003, 3, n(12, 6)), [0, 0, 1.19]), ...wraps],
    glow: [T(tor(0.02, 0.004, 4, n(10, 6)), [0, 0, 1.105]), T(box(0.004, 0.004, 0.12), [0.0105, 0, 1.33]), T(box(0.004, 0.004, 0.12), [-0.0105, 0, 1.33])],
  };
}
B.spear = (c) => weapon(c, c.mk('a', () => spearGeoms(c.q)), -0.15);
B.staff = (c) => {
  const grp = c.mk('a', () => {
    const n = c.n;
    const prof = []; for (let i = 0; i <= 16; i++) { const y = -0.62 + i / 16 * 1.6, bump = (i % 4 === 0 && i > 0 && i < 16) ? 0.004 : 0; prof.push([0.017 + 0.004 * (i / 16) + bump, y]); }
    const cres = new THREE.Shape(); cres.moveTo(0.02, 0); cres.quadraticCurveTo(0.11, 0.06, 0.06, 0.2); cres.quadraticCurveTo(0.07, 0.07, 0.018, 0.03); cres.closePath();
    const claw = extQ(cres, 0.01, 0.003, c.q, 6);
    const claws = [0, 1, 2].map(i => T(claw, [0, 0.98, 0], [0, i / 3 * TAU, 0]));
    claw.dispose();
    return {
      wood: [lathe(prof, n(10, 6))],
      acc: [T(lathe([[0.022, 0], [0.03, 0.01], [0.03, 0.04], [0.024, 0.05]], n(12, 6)), [0, 0.94, 0]), ...claws, T(cone(0.022, 0.07, n(8, 5)), [0, -0.655, 0], [PI, 0, 0]),
        ...(c.lo ? [] : [0.4, -0.2].map(y => T(tor(0.025, 0.004, 3, n(12, 6)), [0, y, 0], [HALF, 0, 0])))],
      grip: [T(cyl(0.024, 0.024, 0.16, n(10, 6)), [0, 0.02, 0])],
    };
  });
  const gem = c.mk('gem', () => ({ glow: [T(octa(0.04), [0, 0, 0], [0, 0, 0], [1, 1.45, 1])], aglow: c.lo ? [] : [T(tor(0.07, 0.003, 3, c.n(24, 10)), [0, 0, 0], [HALF, 0, 0])] }));
  gem.position.y = 1.11; grp.add(gem);
  weapon(c, grp, 0.05);
  const ring = gem.children.find(m => m.name.endsWith('_aglow'));
  c.tick((dt, t) => { gem.rotation.y = t * 1.5; gem.position.y = 1.11 + Math.sin(t * 2.2) * 0.012; if (ring) { ring.rotation.x = Math.sin(t * 0.9) * 0.5; ring.rotation.z = t * 0.7; } });
};
B.pistol = (c) => weapon(c, c.mk('a', () => {
  const n = c.n;
  const grip = poly([[-0.032, 0.03], [0.022, 0.03], [0.008, -0.075], [-0.04, -0.082], [-0.046, -0.07]]);
  const guard = sweep([[0, 0.026, 0.045], [0, 0.0, 0.048], [0, -0.012, 0.03], [0, -0.008, 0.0], [0, 0.02, -0.004]], n(10, 5), 3, () => 0.0032);
  const cells = c.lo ? [] : [0.03, 0.06, 0.09].map(z => T(box(0.003, 0.008, 0.016), [0.0185, 0.072, z]));
  return {
    gun: [T(extQ(rrect(0.034, 0.03, 0.007), 0.18, 0.003, c.q, 3), [0, 0.072, 0.06]), along(extQ(grip, 0.028, 0.004, c.q, 3), 0, 0), guard],
    main: [T(box(0.03, 0.03, 0.15), [0, 0.045, 0.06]), ...(c.lo ? [] : [T(box(0.0035, 0.05, 0.034), [0.0158, -0.025, -0.012], [0.25, 0, 0]), T(box(0.0035, 0.05, 0.034), [-0.0158, -0.025, -0.012], [0.25, 0, 0])])],
    dark: [rodZ(0.008, 0.008, 0.01, 0.155, n(8, 6), 0.072), T(box(0.005, 0.02, 0.006), [0, 0.012, 0.03])],
    acc: [T(box(0.007, 0.009, 0.008), [0, 0.09, 0.14]), T(box(0.016, 0.008, 0.008), [0, 0.09, -0.02])],
    glow: [T(tor(0.0165, 0.0035, 3, n(10, 6)), [0, 0.072, 0.152]), ...cells, ...cells.map(g => T(g, [0, 0, 0], [0, 0, 0], [-1, 1, 1]))],
  };
}), 0);
B.rifle = (c) => weapon(c, c.mk('a', () => {
  const n = c.n;
  const stock = poly([[0, 0.035], [-0.22, 0.03], [-0.25, 0.0], [-0.24, -0.06], [-0.2, -0.065], [-0.08, -0.01], [0, -0.01]]);
  const rail = c.hi ? [0, 1, 2, 3, 4, 5].map(i => T(box(0.02, 0.006, 0.012), [0, 0.09, -0.02 + i * 0.024])) : [];
  const vents = c.lo ? [] : [0, 1, 2, 3].map(i => T(box(0.003, 0.012, 0.03), [0.0235, 0.05, 0.33 + i * 0.045]));
  return {
    main: [T(extQ(rrect(0.046, 0.07, 0.012), 0.3, 0.004, c.q, 3), [0, 0.05, 0.08]), along(extQ(stock, 0.036, 0.005, c.q, 3), -0.06, 0.04)],
    gun: [T(cyl(0.024, 0.024, 0.2, n(8, 6)), [0, 0.05, 0.4], [HALF, 0, 0]), T(box(0.028, 0.11, 0.05), [0, -0.035, 0.18], [0.22, 0, 0]),
      T(cyl(0.02, 0.02, 0.17, n(12, 6)), [0, 0.112, 0.08], [HALF, 0, 0]), T(box(0.012, 0.02, 0.02), [0, 0.092, 0.03]), T(box(0.012, 0.02, 0.02), [0, 0.092, 0.13])],
    grip: [T(box(0.028, 0.08, 0.036), [0, -0.012, 0.0], [0.3, 0, 0])],
    metal: [rodZ(0.012, 0.013, 0.3, 0.6, n(10, 6), 0.055), rodZ(0.019, 0.019, 0.055, 0.755, n(10, 6), 0.055), ...rail],
    visor: [T(cyl(0.017, 0.017, 0.003, n(12, 6)), [0, 0.112, 0.166], [HALF, 0, 0]), T(cyl(0.017, 0.017, 0.003, n(12, 6)), [0, 0.112, -0.006], [HALF, 0, 0])],
    dark: [...vents, ...vents.map(g => T(g, [0, 0, 0], [0, 0, 0], [-1, 1, 1])), T(box(0.008, 0.016, 0.016), [0, 0.055, 0.785])],
    glow: [T(box(0.048, 0.006, 0.22), [0, 0.068, 0.1]), rodZ(0.016, 0.016, 0.004, 0.27, n(10, 6), 0.11)],
  };
}), 0);
B.bow = (c) => weapon(c, c.mk('a', () => {
  const n = c.n;
  const limb = sweep([[0, -0.64, -0.06], [0, -0.6, -0.125], [0, -0.42, -0.045], [0, -0.2, 0.035], [0, 0, 0.058], [0, 0.2, 0.035], [0, 0.42, -0.045], [0, 0.6, -0.125], [0, 0.64, -0.06]],
    n(28, 14), n(7, 4), u => 0.009 + 0.013 * Math.pow(1 - Math.abs(2 * u - 1), 1.4));
  const riser = poly([[-0.17, 0.0], [-0.06, 0.03], [0.06, 0.03], [0.17, 0.0], [0.06, 0.012], [0.02, -0.012], [-0.02, -0.012], [-0.06, 0.012]]);
  const o = [0, 0, -0.06];
  return {
    main: xf([limb], o),
    wood: xf([T(extQ(riser, 0.03, 0.005, c.q, 3), [0, 0, 0.06], [0, HALF, HALF])], o),
    acc: xf([T(sph(0.013, n(8, 5), n(6, 4)), [0, 0.64, -0.06]), T(sph(0.013, n(8, 5), n(6, 4)), [0, -0.64, -0.06]), T(box(0.012, 0.012, 0.02), [0.016, 0.03, 0.075])], o),
    white: xf([bar([0, -0.6, -0.129], [0, 0.6, -0.129], 0.0044), bar([0, 0.6, -0.129], [0, 0.64, -0.066], 0.004), bar([0, -0.6, -0.129], [0, -0.64, -0.066], 0.004)], o),
    grip: xf([T(cyl(0.021, 0.021, 0.1, n(10, 6)), [0, 0, 0.07])], o),
    glow: xf([T(octa(0.012), [0, 0.3, 0.032]), T(octa(0.012), [0, -0.3, 0.032]), ...(c.lo ? [] : [T(octa(0.008), [0, 0.5, -0.07]), T(octa(0.008), [0, -0.5, -0.07])])], o),
  };
}), 0);

// ---------------------------------------------------------------- registry
// sided: 'pair' (default both sides), 'hand' (default right; 'both' for pairs), 'pairR' (hand-held pair default both)
// col: default color key; mo: material family for 'main'.
const DEF = {
  // head
  helmet_full: { fn: B.helmet_full, col: 'primary', mo: 'armor' }, helmet_visor: { fn: B.helmet_visor, col: 'primary', mo: 'armor' },
  helmet_wolf: { fn: B.helmet_wolf, col: 'primary', mo: 'armor' }, helmet_samurai: { fn: B.helmet_samurai, col: 'primary', mo: 'armor' },
  mask_eye: { fn: B.mask_eye, col: 'secondary', mo: 'leather' }, mask_full: { fn: B.mask_full, col: 'primary', mo: 'armor' },
  mask_grin: { fn: B.mask_grin, col: 'secondary', mo: 'armor' }, hood: { fn: B.hood, col: 'secondary', mo: 'cloth' },
  crown: { fn: B.crown, col: 'accent', mo: 'armor' }, horns: { fn: B.horns, col: 'secondary', mo: 'armor', sided: 'pair' },
  halo: { fn: B.halo, col: 'glow', mo: 'fx' }, clock_halo: { fn: B.clock_halo, col: 'glow', mo: 'fx' },
  antenna: { fn: B.antenna, col: 'glow', mo: 'armor', sided: 'pair' }, fox_ears: { fn: B.fox_ears, col: 'hair', mo: 'hair', sided: 'pair' },
  hair_long: { fn: B.hair_long, col: 'hair', mo: 'hair' }, hair_spiky: { fn: B.hair_spiky, col: 'hair', mo: 'hair' }, hair_bun: { fn: B.hair_bun, col: 'hair', mo: 'hair' },
  beard: { fn: B.beard, col: 'hair', mo: 'hair' }, goggles: { fn: B.goggles, col: 'accent', mo: 'armor' },
  flame_head: { fn: B.flame_head, col: 'glow', mo: 'fx' }, crystal_head: { fn: B.crystal_head, col: 'glow', mo: 'armor' },
  // torso / back
  chest_plate: { fn: B.chest_plate, col: 'secondary', mo: 'armor' }, chest_gem: { fn: B.chest_gem, col: 'glow', mo: 'fx' },
  shoulder_pads: { fn: B.shoulder_pads, col: 'secondary', mo: 'armor', sided: 'pair' }, shoulder_spikes: { fn: B.shoulder_spikes, col: 'secondary', mo: 'armor', sided: 'pair' },
  shoulder_rockets: { fn: B.shoulder_rockets, col: 'secondary', mo: 'armor', sided: 'pair' },
  cape: { fn: B.cape, col: 'primary', mo: 'cloth' }, cape_holo: { fn: B.cape_holo, col: 'glow', mo: 'cloth' }, wing_cape: { fn: B.wing_cape, col: 'primary', mo: 'cloth' },
  scarf: { fn: B.scarf, col: 'accent', mo: 'cloth' }, belt: { fn: B.belt, col: 'secondary', mo: 'leather' }, backpack: { fn: B.backpack, col: 'secondary', mo: 'leather' },
  jetpack: { fn: B.jetpack, col: 'secondary', mo: 'armor' },
  wings_mech: { fn: B.wings_mech, col: 'secondary', mo: 'armor', sided: 'pair' }, wings_feather: { fn: B.wings_feather, col: 'secondary', mo: 'cloth', sided: 'pair' },
  wings_energy: { fn: B.wings_energy, col: 'glow', mo: 'fx', sided: 'pair' },
  tail: { fn: B.tail, col: 'primary', mo: 'leather' }, fur_collar: { fn: B.fur_collar, col: 'secondary', mo: 'hair' },
  spine_crystals: { fn: B.spine_crystals, col: 'glow', mo: 'armor' }, lab_coat: { fn: B.lab_coat, col: '#e9eef2', mo: 'cloth' },
  robe: { fn: B.robe, col: 'primary', mo: 'cloth' }, samurai_armor: { fn: B.samurai_armor, col: 'primary', mo: 'armor' },
  plates_orbit: { fn: B.plates_orbit, col: 'secondary', mo: 'armor' }, nebula_body: { fn: B.nebula_body, col: 'glow', mo: 'fx' },
  // arms / legs
  gauntlets: { fn: B.gauntlets, col: 'secondary', mo: 'armor', sided: 'pair' }, boxing_gloves: { fn: B.boxing_gloves, col: 'primary', mo: 'leather', sided: 'pair' },
  bracers: { fn: B.bracers, col: 'accent', mo: 'armor', sided: 'pair' }, arm_cannon: { fn: B.arm_cannon, col: 'secondary', mo: 'armor', sided: 'hand' },
  rope_launchers: { fn: B.rope_launchers, col: 'secondary', mo: 'armor', sided: 'pair' },
  boots_armored: { fn: B.boots_armored, col: 'secondary', mo: 'armor', sided: 'pair' }, jet_boots: { fn: B.jet_boots, col: 'secondary', mo: 'armor', sided: 'pair' },
  greaves: { fn: B.greaves, col: 'secondary', mo: 'armor', sided: 'pair' }, knee_spikes: { fn: B.knee_spikes, col: 'secondary', mo: 'armor', sided: 'pair' },
  hoverboard: { fn: B.hoverboard, col: 'secondary', mo: 'armor' },
  // held weapons
  sword: { fn: B.sword, col: 'accent', mo: 'weapon', sided: 'hand' }, katana: { fn: B.katana, col: 'accent', mo: 'weapon', sided: 'hand' },
  greatsword: { fn: B.greatsword, col: 'accent', mo: 'weapon', sided: 'hand' }, void_sword: { fn: B.void_sword, col: 'glow', mo: 'weapon', sided: 'hand' },
  axe: { fn: B.axe, col: 'accent', mo: 'weapon', sided: 'hand' }, glaive: { fn: B.glaive, col: 'accent', mo: 'weapon', sided: 'hand' },
  spear: { fn: B.spear, col: 'accent', mo: 'weapon', sided: 'hand' }, banner_spear: { fn: B.banner_spear, col: 'primary', mo: 'cloth', sided: 'hand' },
  staff: { fn: B.staff, col: 'secondary', mo: 'weapon', sided: 'hand' }, time_staff: { fn: B.time_staff, col: 'secondary', mo: 'weapon', sided: 'hand' },
  bow: { fn: B.bow, col: 'secondary', mo: 'weapon', sided: 'hand' }, pistol: { fn: B.pistol, col: 'secondary', mo: 'weapon', sided: 'hand' },
  rifle: { fn: B.rifle, col: 'secondary', mo: 'weapon', sided: 'hand' }, daggers: { fn: B.daggers, col: 'accent', mo: 'weapon', sided: 'pairR' },
  whip: { fn: B.whip, col: 'secondary', mo: 'leather', sided: 'hand' }, chain: { fn: B.chain, col: 'accent', mo: 'weapon', sided: 'hand' },
  yoyo: { fn: B.yoyo, col: 'primary', mo: 'armor', sided: 'hand' }, disc_shield: { fn: B.disc_shield, col: 'primary', mo: 'armor', sided: 'hand' },
  orb: { fn: B.orb, col: 'glow', mo: 'fx', sided: 'hand' }, book: { fn: B.book, col: 'primary', mo: 'leather', sided: 'hand' },
  scythe: { fn: B.scythe, col: 'accent', mo: 'weapon', sided: 'hand' }, batons: { fn: B.batons, col: 'secondary', mo: 'weapon', sided: 'pairR' },
  // fx
  eyes_glow: { fn: B.eyes_glow, col: 'glow', mo: 'fx' }, glow_lines: { fn: B.glow_lines, col: 'glow', mo: 'fx' }, aura: { fn: B.aura, col: 'glow', mo: 'fx' },
  runes_orbit: { fn: B.runes_orbit, col: 'glow', mo: 'fx' }, orbit_orbs: { fn: B.orbit_orbs, col: 'glow', mo: 'fx' }, electric_arcs: { fn: B.electric_arcs, col: 'glow', mo: 'fx' },
  crystal_shards: { fn: B.crystal_shards, col: 'glow', mo: 'armor' }, lava_cracks: { fn: B.lava_cracks, col: 'glow', mo: 'fx' },
  water_body: { fn: B.water_body, col: 'glow', mo: 'fx' }, light_prism: { fn: B.light_prism, col: 'glow', mo: 'fx' }, stars_sparkle: { fn: B.stars_sparkle, col: 'glow', mo: 'fx' },
};

/** v1 PartTypes (implemented in this file). */
export const PART_TYPES_V1 = Object.keys(DEF);
/** v2 PartTypes (CONTRACT_V2 §2) — built by parts2.js addPart2 (look-alike v1 fallback until/unless it is available). */
export const PART_TYPES_V2 = `helmet_knight helmet_bug helmet_tech_full mask_oni mask_plague mask_crystal visor_band crown_spikes crown_halo_double horns_ram horns_long
ears_elf third_eye head_fins tentacle_crown skull_helm hat_wizard hood_tech
armor_heavy armor_light chest_runes chest_core_tri shoulder_wings shoulder_crystal cape_tattered cape_long cloak_feather sash harness quiver sheath_back
wings_bat wings_crystal wings_butterfly wings_mech2 tail_scorpion tail_crystal back_ring back_portal spikes_back tabard scarf_long tubes_back
claws_energy arm_shield arm_drill gauntlet_big bracers_rune leg_armor boots_wing boots_spike roller_boots tentacle_arms
hammer mace halberd trident chakram twin_blades energy_bow sniper gatling cannon_shoulder wand tome_floating lantern fan_blades scythe_double gun_blade
shield_tower shield_energy
fx_fire_aura fx_ice_aura fx_void_aura fx_light_rays fx_leaves fx_bubbles fx_glitch fx_sparks fx_smoke_trail fx_rings fx_petals fx_code_rain fx_ember_float fx_star_crown`
  .split(/\s+/).filter(Boolean).filter(t => !Object.prototype.hasOwnProperty.call(DEF, t));
const V2SET = new Set(PART_TYPES_V2);
/** Every PartType (v1 first, then v2). */
export const PART_TYPES = [...PART_TYPES_V1, ...PART_TYPES_V2];

// v2 → closest v1 look-alike [type, default color when the spec gives none]; used only when parts2 can't build the part.
const ALIAS = {
  helmet_knight: ['helmet_full'], helmet_bug: ['helmet_visor'], helmet_tech_full: ['helmet_full'], mask_oni: ['mask_grin', '#c8323c'], mask_plague: ['mask_full'],
  mask_crystal: ['mask_full'], visor_band: ['goggles'], crown_spikes: ['crown'], crown_halo_double: ['halo'], horns_ram: ['horns'], horns_long: ['horns'],
  ears_elf: ['fox_ears', 'skin'], third_eye: ['eyes_glow'], head_fins: ['antenna'], tentacle_crown: ['horns'], skull_helm: ['mask_grin', '#e8e2d2'],
  hat_wizard: ['hood'], hood_tech: ['hood'],
  armor_heavy: ['chest_plate'], armor_light: ['chest_plate'], chest_runes: ['glow_lines'], chest_core_tri: ['chest_gem'], shoulder_wings: ['shoulder_spikes'],
  shoulder_crystal: ['crystal_shards'], cape_tattered: ['cape'], cape_long: ['cape'], cloak_feather: ['wing_cape'], sash: ['belt'], harness: ['belt'],
  quiver: ['backpack'], sheath_back: ['backpack'], wings_bat: ['wings_mech'], wings_crystal: ['wings_energy'], wings_butterfly: ['wings_energy'],
  wings_mech2: ['wings_mech'], tail_scorpion: ['tail'], tail_crystal: ['tail'], back_ring: ['plates_orbit'], back_portal: ['runes_orbit'],
  spikes_back: ['spine_crystals'], tabard: ['chest_plate'], scarf_long: ['scarf'], tubes_back: ['jetpack'],
  claws_energy: ['gauntlets'], arm_shield: ['disc_shield'], arm_drill: ['arm_cannon'], gauntlet_big: ['gauntlets'], bracers_rune: ['bracers'],
  leg_armor: ['greaves'], boots_wing: ['jet_boots'], boots_spike: ['boots_armored'], roller_boots: ['boots_armored'], tentacle_arms: ['whip'],
  hammer: ['axe'], mace: ['axe'], halberd: ['glaive'], trident: ['spear'], chakram: ['disc_shield'], twin_blades: ['daggers'], energy_bow: ['bow'],
  sniper: ['rifle'], gatling: ['rifle'], cannon_shoulder: ['shoulder_rockets'], wand: ['batons'], tome_floating: ['book'], lantern: ['orb'],
  fan_blades: ['daggers'], scythe_double: ['scythe'], gun_blade: ['sword'], shield_tower: ['disc_shield'], shield_energy: ['disc_shield'],
  fx_fire_aura: ['aura', '#ff7a2a'], fx_ice_aura: ['aura', '#a8ecff'], fx_void_aura: ['aura', '#7b3cff'], fx_light_rays: ['light_prism'],
  fx_leaves: ['stars_sparkle', '#5fd45a'], fx_bubbles: ['orbit_orbs', '#7fd8ff'], fx_glitch: ['electric_arcs', '#ff3cf0'], fx_sparks: ['electric_arcs', '#ffd24a'],
  fx_smoke_trail: ['aura', '#8a8f99'], fx_rings: ['runes_orbit'], fx_petals: ['stars_sparkle', '#ff9ad0'], fx_code_rain: ['stars_sparkle', '#3dff7a'],
  fx_ember_float: ['stars_sparkle', '#ff8a3a'], fx_star_crown: ['halo', '#ffe27a'],
};

function ensureRig(rig) {
  if (!Array.isArray(rig.updaters)) rig.updaters = [];
  if (!Array.isArray(rig.glowMats)) rig.glowMats = [];
  if (!Array.isArray(rig.materials)) rig.materials = [];
  rig.partGroups = rig.partGroups || [];
}
/** Build a v1 part definition on a rig (one context per side). */
function buildV1(rig, part, colors, def, type) {
  const sp = part.side;
  let sides = [null];
  if (def.sided === 'pair') sides = sp === 'L' ? ['L'] : sp === 'R' ? ['R'] : ['L', 'R'];
  else if (def.sided === 'hand') sides = sp === 'both' ? ['R', 'L'] : sp === 'L' ? ['L'] : ['R'];
  else if (def.sided === 'pairR') sides = sp === 'L' ? ['L'] : sp === 'R' ? ['R'] : ['R', 'L'];
  const out = [];
  for (const s of sides) {
    const c = makeCtx(rig, part, colors, def, s, type);
    try { def.fn(c); } catch (e) { console.warn('[parts] failed to build', type, e && e.message); }
    out.push(...c.objs);
  }
  return out;
}
/** parts2 returns the first wrapper (all wrappers in userData.partGroups); arrays are accepted too. */
function asGroups(res) {
  if (Array.isArray(res)) return res.filter(o => o && o.isObject3D);
  if (!res || !res.isObject3D) return [];
  const all = res.userData && Array.isArray(res.userData.partGroups) ? res.userData.partGroups.filter(o => o && o.isObject3D) : [];
  return all.length ? all : [res];
}
/** Index of a rig.partGroups entry (other than `skip`) that already lists group g (parts2 records its own). */
const entryOf = (rig, g, skip) => rig.partGroups.findIndex(e => e !== skip && e && Array.isArray(e.groups) && e.groups.includes(g));
function registerMats(rig, groups) {
  for (const g of groups) g.traverse(o => {
    if (!o.material) return;
    for (const m of (Array.isArray(o.material) ? o.material : [o.material])) {
      if (!m) continue;
      if (!rig.materials.includes(m)) rig.materials.push(m);
      if (m.userData && m.userData.glow && !rig.glowMats.includes(m)) rig.glowMats.push(m);
    }
  });
}
const warnedV2 = new Set();
function warnOnce(key, msg) { if (warnedV2.has(key)) return; warnedV2.add(key); console.warn(msg); }
function p2fn() { return P2 && typeof P2.addPart2 === 'function' ? P2.addPart2 : null; }
function callP2(fn, rig, part, colors) {
  try { return asGroups(fn(rig, part, colors)); } catch (e) { warnOnce('err:' + part.type, '[parts] parts2.addPart2 failed for ' + part.type + ': ' + (e && e.message)); return []; }
}
/** v1 look-alike of a v2 part (cheap 'low' geometry). Returns { groups, upd } or null. */
function buildAlias(rig, part, colors) {
  const a = ALIAS[part.type];
  const def = a && DEF[a[0]];
  if (!def) return null;
  const p = { ...part, type: a[0] };
  if (a[1] && part.color == null) p.color = a[1];
  const before = rig.updaters.length, prevQ = rig._partQ;
  rig._partQ = 'low';
  let groups;
  try { groups = buildV1(rig, p, colors, def, a[0]); } finally { rig._partQ = prevQ; }
  return { groups, upd: rig.updaters.slice(before) };
}
const pendingV2 = [];
function addV2(rig, part, colors) {
  const type = part.type, fn = p2fn();
  if (fn) {
    const res = callP2(fn, rig, part, colors);
    if (res.length) {
      registerMats(rig, res);
      const k = entryOf(rig, res[0]);
      if (k >= 0) rig.partGroups[k].v2 = true; else rig.partGroups.push({ type, groups: res, v2: true });
      return res;
    }
    warnOnce('none:' + type, '[parts] parts2 built nothing for ' + type + ' — using a v1 look-alike');
  } else if (p2Loaded) warnOnce('missing', '[parts] parts2.js (addPart2) not available — v2 part types use v1 look-alikes');
  const al = buildAlias(rig, part, colors);
  if (!al) { console.warn('[parts] unknown part type:', type); return null; }
  const entry = { type, groups: al.groups, alias: ALIAS[type][0], v2: true };
  rig.partGroups.push(entry);
  if (!p2Loaded) pendingV2.push({ rig, part: { ...part }, colors, entry, upd: al.upd });
  return al.groups;
}
function disposeOwn(rig, root) {
  root.traverse(o => {
    if (o.geometry && !(o.geometry.userData && o.geometry.userData.shared)) o.geometry.dispose();
    if (o.material) for (const m of (Array.isArray(o.material) ? o.material : [o.material])) {
      if (!m || !(m.userData && m.userData.partOwned)) continue;
      const i = rig.materials.indexOf(m); if (i >= 0) rig.materials.splice(i, 1);
      const j = rig.glowMats.indexOf(m); if (j >= 0) rig.glowMats.splice(j, 1);
      m.dispose();
    }
  });
}
const inside = (o, root) => { for (let p = o; p; p = p.parent) if (p === root) return true; return false; };
/** parts2.js arrived: replace look-alikes built before it loaded with the real v2 parts (same rigs). */
function flushPendingV2() {
  const list = pendingV2.splice(0, pendingV2.length);
  const fn = p2fn();
  if (!fn) { if (list.length) warnOnce('missing', '[parts] parts2.js (addPart2) not available — v2 part types use v1 look-alikes'); return; }
  for (const e of list) {
    const { rig } = e;
    if (!rig || !rig.root || rig._disposed) continue;
    const res = callP2(fn, rig, e.part, e.colors);
    if (!res.length) continue;
    for (const g of e.entry.groups) {
      for (const k of ['weaponGroups', 'muzzles']) { const map = rig[k]; if (map) for (const s of ['L', 'R']) if (map[s] && inside(map[s], g)) delete map[s]; }
      if (g.parent) g.parent.remove(g);
      disposeOwn(rig, g);
    }
    for (const u of e.upd) { const i = rig.updaters.indexOf(u); if (i >= 0) rig.updaters.splice(i, 1); }
    registerMats(rig, res);
    e.entry.groups = res; e.entry.alias = null;
    const k = entryOf(rig, res[0], e.entry);
    if (k >= 0) { rig.partGroups[k].v2 = true; const mine = rig.partGroups.indexOf(e.entry); if (mine >= 0) rig.partGroups.splice(mine, 1); }
  }
}

/**
 * Add one PartSpec to a rig. part = { type, color?, side?: 'L'|'R'|'both', size?: 0.5..2, glow?: bool }.
 * v1 types are built here, v2 types by parts2.addPart2 (look-alike fallback). Returns the array of attached
 * wrapper groups (or null). Never throws.
 */
export function addPart(rig, part, colors) {
  const type = part && part.type;
  try {
    if (!rig || !rig.bones || !part) return null;
    ensureRig(rig);
    if (V2SET.has(type)) return addV2(rig, part, colors);
    const def = Object.prototype.hasOwnProperty.call(DEF, type) ? DEF[type] : null;
    if (!def) { console.warn('[parts] unknown part type:', type); return null; }
    const out = buildV1(rig, part, colors, def, type);
    rig.partGroups.push({ type, groups: out });
    return out;
  } catch (e) {
    console.warn('[parts] addPart error', type, e && e.message);
    return null;
  }
}

/** Test hook (node tests only): override the parts2 peer ({ parts2, loaded }); when loaded, pending look-alikes are upgraded. */
export function _setPeersForTest({ parts2, loaded } = {}) {
  if (parts2 !== undefined) P2 = parts2;
  if (loaded !== undefined) p2Loaded = !!loaded;
  if (p2Loaded) flushPendingV2();
  return { parts2: P2, loaded: p2Loaded };
}
