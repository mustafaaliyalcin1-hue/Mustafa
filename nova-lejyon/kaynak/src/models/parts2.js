// NOVA LEJYON — v2 procedural hero parts (agent parts-v2b). parts.js delegates every type it doesn't know to addPart2.
// Exports: PART_TYPES_V2 (exactly the v2 list of CONTRACT_V2.md §2) and addPart2(rig, part, colors) → Group | null.
//
// Same conventions as parts.js (v1):
//  - Pieces are modelled in reference units for the ~1.85 m athletic figure and attached to bone pivots through a wrapper
//    group that adapts to rig.dims (body proportions) and part.size. Rigs without a scaler are scaled by rig.height / 1.85.
//  - Everything is modelled for the hero's LEFT side (+X outward); right-side copies get a mirrored wrapper (scale.x = -1).
//    Mirrored bone frames (armL/R, legL/R under a scale.z = -1 node) are detected from the world matrix and compensated.
//  - Static geometry is merged per material and cached per (type, sub-piece, quality); only animated geometry is per rig.
//  - Animated pieces push (dt, t) => {} into rig.updaters; glow materials carry userData.glow (collected into rig.glowMats).
//  - Held weapons go inside rig.bones.weaponR/weaponL (rig.weaponGroups.R/L); shoulder cannon muzzles → rig.muzzles.R/L.
//  - Quality: rig.quality || globalThis.__NL_QUALITY ('low' | 'medium' | 'high' | 'ultra'); low halves segment and particle
//    counts. Budgets: ≤ 3k triangles per part (wings ≤ 5k) on high.
//  - Unknown types → console.warn + null. Nothing here ever throws.
import * as THREE from 'three';
import { conformHead } from './bodymesh.js';
import * as M from './materials.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

const QF = { low: 0.5, medium: 0.75, high: 1 };
const QK = { low: 'l', medium: 'm', high: 'h' };
function qualityOf(rig) {
  let v = (rig && (rig.quality || rig.lod)) || globalThis.__NL_QUALITY || 'high';
  if (v === 'ultra') v = 'high';
  return QF[v] ? v : 'high';
}
const PI = Math.PI, TAU = PI * 2, HALF = PI / 2;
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
const TORSO = [[-0.03, 0.135], [0.04, 0.149], [0.13, 0.197], [0.2, 0.21], [0.255, 0.21], [0.298, 0.185], [0.33, 0.116], [0.36, 0.06]];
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
/** Parametric surface patch f(u,v) → [x,y,z]; oriented so normals point away from `center`. */
function patch(nu, nv, f, center = [0, 0, 0]) {
  const pos = [], uv = [], idx = [];
  for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const p = f(i / nu, j / nv); pos.push(p[0], p[1], p[2]); uv.push(i / nu, j / nv); }
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * (nu + 1) + i, b = a + nu + 1; idx.push(a, a + 1, b, b, a + 1, b + 1); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx); g.computeVertexNormals();
  // orientation check at the middle vertex
  const mid = Math.floor(nv / 2) * (nu + 1) + Math.floor(nu / 2);
  const P = g.attributes.position, Nn = g.attributes.normal;
  const dot = (P.getX(mid) - center[0]) * Nn.getX(mid) + (P.getY(mid) - center[1]) * Nn.getY(mid) + (P.getZ(mid) - center[2]) * Nn.getZ(mid);
  if (dot < 0) { const ia = g.index.array; for (let k = 0; k < ia.length; k += 3) { const t = ia[k + 1]; ia[k + 1] = ia[k + 2]; ia[k + 2] = t; } g.computeVertexNormals(); }
  return g;
}
/** Elongated crystal (octahedron) with its tip pointing along dir. */
const crystal = (p, dir, len = 0.07, w = 0.022) => T(octa(1), p, qdir(...dir), [w, len, w]);
/** Cone whose BASE sits at p and tip points along dir. */
function spike(p, dir, r, h, seg = 5) { const g = cone(r, h, seg); g.translate(0, h / 2, 0); return T(g, p, qdir(...dir)); }

const localGeo = new Map();
function G(key, fn) {
  try { if (typeof M.geo === 'function') return M.geo('part2:' + key, fn); } catch (e) { /* fall back */ }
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
const MO = {
  armor: { metal: 0.6, rough: 0.35 }, cloth: { metal: 0.02, rough: 0.82 }, hair: { metal: 0, rough: 0.85 }, weapon: { metal: 0.7, rough: 0.3 },
  leather: { metal: 0.1, rough: 0.7 }, skin: { metal: 0, rough: 0.62 }, fx: { glow: 2 },
};

// ---------------------------------------------------------------- per-part build context
const FALL = {
  head: ['head', 'neck', 'chest'], neck: ['neck', 'head', 'chest'], chest: ['chest', 'spine', 'hips'], spine: ['spine', 'chest', 'hips'],
  hips: ['hips', 'spine', 'chest'], sh: ['sh*', 'arm*', 'chest'], arm: ['arm*', 'sh*', 'chest'], fore: ['el*', 'arm*', 'hand*'], hand: ['hand*', 'el*'],
  weapon: ['weapon*', 'hand*', 'el*'], thigh: ['leg*', 'hips'], shin: ['kn*', 'leg*'], foot: ['foot*', 'kn*'],
};
const _wv = new THREE.Vector3(), _wq = new THREE.Quaternion();

function makeCtx(rig, part, colors, def, side, type) {
  const q = qualityOf(rig);
  const C = colors || rig.colors || {};
  const d = { ...REF };
  if (rig.dims) for (const k of Object.keys(REF)) if (Number.isFinite(rig.dims[k])) d[k] = rig.dims[k];
  if (!rig.dims) d.headCenter = 0; // plain rigs: head pivot = head center
  if (rig.dims && rig.dims.headWarp && typeof rig.dims.headWarp.delta === 'function') d.headWarp = rig.dims.headWarp; // skinned head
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
  const c = {
    rig, part, type, side, d, size, objs: [], C, mainHex, glowHex, accHex,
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
        case 'pglow': return (matCache[name] = c.own({ color: glowHex, intensity: 2.2 }));
        case 'pmain': return (matCache[name] = c.own({ color: mainHex, intensity: 1.9 }));
        case 'paglow': return (matCache[name] = c.own({ color: accHex, intensity: 1.7 }));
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
      const L = layers(type + ':' + sub + ':' + QK[q], build);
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
      // skinned (realistic) head: conform the piece to the real head (bodymesh.js conformHead, same as parts.js)
      if (where === 'head' && d.headWarp) { try { conformHead(obj, d.headWarp, Math.abs(sy)); } catch (e) { /* keep unwarped */ } }
      w.add(obj);
      parent.add(w);
      c.objs.push(w);
      return w;
    },
    tick(fn) {
      let own = 0, warned = false;
      // pose once at build (dt = 0): a rig that is shown before its first update (portraits, showcase, a paused frame)
      // must already have its wings fanned, particles placed and instanced pieces sized — not a rest/collapsed pose
      try { fn(0, 0); } catch (e) { /* the regular updater reports failures */ }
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
      const fr = rig.faceRig; if (fr) for (const k of ['root', 'group', 'mesh', 'object']) if (fr[k] && fr[k].isObject3D) fr[k].visible = false;
      rig.faceHidden = true;
    },
    /** Quality-scaled segment count (low ×0.5, medium ×0.75). */
    n(v, min = 3) { return Math.max(min, Math.round(v * QF[q])); },
    q, lo: q === 'low', hi: q === 'high',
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
    if (!b || !(dt > 0)) return st; // the build-time pose call (dt = 0) must not seed a bogus start position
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
      pos[i + 2] = zz + (o.wrap ?? 0.05) * xn * xn * (1 - f * 0.7) + Math.sin(t * 2.7 + xn * 3 + f * 4) * 0.014 * f * (1 + lift * 2);
    }
    g.attributes.position.needsUpdate = true;
    g.computeVertexNormals();
  };
  solve(0, null);
  g.computeBoundingSphere();
  if (g.boundingSphere) g.boundingSphere.radius *= 2.2;
  return { geometry: g, update: (dt, t) => solve(t, dt) };
}

// ---------------------------------------------------------------- v2 helpers
const _im = new THREE.Matrix4(), _iq = new THREE.Quaternion(), _ie = new THREE.Euler(), _ip = new THREE.Vector3(), _is = new THREE.Vector3(), _ic = new THREE.Color();
const regOwn = (c, m) => { m.userData.partOwned = true; if (c.rig.materials && !c.rig.materials.includes(m)) c.rig.materials.push(m); if (m.userData.glow && c.rig.glowMats && !c.rig.glowMats.includes(m)) c.rig.glowMats.push(m); return m; };
const wave = (t, f, ph = 0) => Math.sin(t * f + ph);
const fract = (v) => v - Math.floor(v);

/** Held weapon: grip at the weapon node origin (+Z forward with the arm down). */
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
/** Hide the hero's own hand mesh on a side (replaced by a drill / big fist). */
function hideHand(c) {
  const S = c.side || 'R', hand = c.rig.bones && c.rig.bones['hand' + S];
  if (!hand) return;
  for (const ch of hand.children) if (ch.isMesh && /_body$/.test(ch.name || '')) ch.visible = false;
  if (typeof c.rig.hideSkinPart === 'function') c.rig.hideSkinPart('hand' + S); // skinned body: collapse the hand
}
/** Wrap a group in a holder so the wrapper scale stays separate from animated transforms. */
function hold(g, x, y, z) { const h = new THREE.Group(); if (x !== undefined) g.position.set(x, y || 0, z || 0); h.add(g); return h; }
const _ua = new THREE.Vector3(), _um = new THREE.Matrix4();
/**
 * Replace the bone wrapper's non-uniform proportion scale on `obj` (a rigid prop such as a shield or a floating book) by a
 * uniform one: part.size × (mean proportion)^p. Without it a forearm shield on a brute was stretched ~1.7× wide (an oval slab).
 */
function rigidIn(c, w, obj, p = 0.4) {
  if (!w || !obj) return;
  const sx = Math.abs(w.scale.x), sy = Math.abs(w.scale.y), sz = Math.abs(w.scale.z), sz0 = c.size || 1;
  const mean = Math.cbrt((sx * sy * sz) / (sz0 * sz0 * sz0)) || 1, u = sz0 * Math.pow(mean, p);
  _um.makeRotationFromEuler(obj.rotation);
  const out = [];
  for (let i = 0; i < 3; i++) {
    _ua.set(i === 0 ? 1 : 0, i === 1 ? 1 : 0, i === 2 ? 1 : 0).applyMatrix4(_um);
    const along = Math.sqrt(_ua.x * _ua.x * sx * sx + _ua.y * _ua.y * sy * sy + _ua.z * _ua.z * sz * sz) || 1;
    out.push(clamp(u / along, 0.2, 5));
  }
  obj.scale.set(out[0], out[1], out[2]);
}

/**
 * Analytic particle field (Points, additive, vertex-colour brightness fade — no per-frame allocation).
 * fn(i, t, seeds, si, out) writes out[0..2] (position in the attach frame) and returns brightness 0..1.
 */
function pfield(c, count, fn, o = {}) {
  const n = Math.max(4, Math.round(count * (c.lo ? 0.5 : c.q === 'medium' ? 0.75 : 1)));
  const pos = new Float32Array(n * 3), col = new Float32Array(n * 3), seeds = new Float32Array(n * 4);
  const R = rng(o.seed || 7); for (let i = 0; i < seeds.length; i++) seeds[i] = R();
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3).setUsage(THREE.DynamicDrawUsage));
  g.setAttribute('color', new THREE.BufferAttribute(col, 3).setUsage(THREE.DynamicDrawUsage));
  const m = new THREE.PointsMaterial({ size: o.size || 0.05, sizeAttenuation: true, vertexColors: true, transparent: true, depthWrite: false,
    blending: o.normal ? THREE.NormalBlending : THREE.AdditiveBlending, map: sparkTex(), opacity: o.opacity ?? 1 });
  regOwn(c, m);
  const pts = new THREE.Points(g, m); pts.frustumCulled = false; pts.name = c.type + '_points';
  const base = (o.colors && o.colors.length ? o.colors : [c.mainHex]).map(h => new THREE.Color(h));
  const out = [0, 0, 0];
  const update = (t) => {
    for (let i = 0; i < n; i++) {
      out[0] = out[1] = out[2] = 0;
      let k = fn(i, t, seeds, i * 4, out);
      if (!Number.isFinite(k)) k = 0; k = clamp(k, 0, 1);
      const j = i * 3;
      pos[j] = fin(out[0], 0); pos[j + 1] = fin(out[1], 0); pos[j + 2] = fin(out[2], 0);
      const bc = base[i % base.length];
      col[j] = bc.r * k; col[j + 1] = bc.g * k; col[j + 2] = bc.b * k;
    }
    g.attributes.position.needsUpdate = true; g.attributes.color.needsUpdate = true;
  };
  update(0);
  return { pts, m, update, n };
}
/** InstancedMesh (dynamic matrices, no culling). Count is halved on low quality. */
function inst(c, geo, mat, count, minN = 3) {
  const n = Math.max(minN, Math.round(count * (c.lo ? 0.5 : c.q === 'medium' ? 0.75 : 1)));
  const im = new THREE.InstancedMesh(geo, mat, n);
  im.instanceMatrix.setUsage(THREE.DynamicDrawUsage); im.frustumCulled = false; im.name = c.type + '_inst';
  // start collapsed (not identity): an un-ticked unit-size instance would show as a huge slab/crystal until the first update
  for (let i = 0; i < n; i++) { _im.makeScale(1e-4, 1e-4, 1e-4); im.setMatrixAt(i, _im); }
  freeWith(im, mat);
  return im;
}
function setI(im, i, x, y, z, rx, ry, rz, sx, sy = sx, sz = sx) {
  _ip.set(fin(x, 0), fin(y, 0), fin(z, 0)); _iq.setFromEuler(_ie.set(fin(rx, 0), fin(ry, 0), fin(rz, 0), 'YXZ'));
  _is.set(Math.max(1e-4, fin(sx, 1)), Math.max(1e-4, fin(sy, 1)), Math.max(1e-4, fin(sz, 1)));
  _im.compose(_ip, _iq, _is); im.setMatrixAt(i, _im);
}
function colI(im, i, hex, k = 1) { _ic.set(hex); _ic.multiplyScalar(k); im.setColorAt(i, _ic); }
/** Vertex-alpha (RGBA) colour attribute: fade(x,y,z) → alpha. */
function alphaAttr(g, fade) {
  const P = g.attributes.position, col = new Float32Array(P.count * 4);
  for (let i = 0; i < P.count; i++) { col[i * 4] = col[i * 4 + 1] = col[i * 4 + 2] = 1; const a = fade(P.getX(i), P.getY(i), P.getZ(i)); col[i * 4 + 3] = Number.isFinite(a) ? clamp(a, 0, 1) : 0; } // NaN alpha (pow of a negative) punched see-through holes in the frame
  g.setAttribute('color', new THREE.BufferAttribute(col, 4));
  return g;
}
/** Ground ring with alpha falling off outward (root frame, y = 0.02). */
function groundRing(r0, r1, seg, a0 = 0.55) {
  const g = new THREE.RingGeometry(r0, r1, seg, 2); g.rotateX(-HALF); g.translate(0, 0.02, 0);
  return alphaAttr(g, (x, y, z) => { const r = Math.hypot(x, z); return a0 * Math.pow(1 - clamp((r - r0) / (r1 - r0), 0, 1), 1.6) * (r < r0 + 0.01 ? 0.6 : 1); });
}
/** Additive vertex-alpha material owned by this rig. */
function fxMat(c, hex, o = {}) {
  const m = new THREE.MeshBasicMaterial({ color: hex, transparent: true, opacity: o.opacity ?? 1, depthWrite: false, blending: o.normal ? THREE.NormalBlending : THREE.AdditiveBlending,
    side: o.single ? THREE.FrontSide : THREE.DoubleSide, vertexColors: !!o.vc });
  m.toneMapped = false;
  return regOwn(c, m);
}
/**
 * Segmented swaying chain (tails, tentacles). Built along -Z (bone frame), parent group returned + segment list.
 * o: { n, len, r0, r1, bend:(i)→rest rotation.x, seg (radial), mat, tip?:(grp)→void, yaw?: (i)→rest rotation.y, cap?:bool }
 */
function chainOf(c, o) {
  const N = o.n, segs = [], top = new THREE.Group();
  let parent = top;
  for (let i = 0; i < N; i++) {
    const r0 = lerp(o.r0, o.r1, i / N), r1 = lerp(o.r0, o.r1, (i + 1) / N), len = typeof o.len === 'function' ? o.len(i) : o.len;
    const key = `${c.type}:chain:${o.key || ''}:${i}:${QK[c.q]}`;
    const g = G(key, () => {
      const list = [];
      const cy = cyl(r1, r0, len * 1.08, c.n(o.seg || 8)); cy.translate(0, len * 0.54, 0); cy.rotateX(-HALF); list.push(cy);
      if (o.ring) { const k = tor(r0 * 1.02, r0 * 0.18, 3, c.n(o.seg || 8)); list.push(k); }
      if (o.piece) list.push(...o.piece(i, r0, r1, len));
      const m = merge(list); m.computeBoundingSphere(); return m;
    });
    const seg = new THREE.Group(); if (i > 0) seg.position.z = -(typeof o.len === 'function' ? o.len(i - 1) : o.len);
    seg.add(c.mesh(g, o.mat));
    seg.userData.bx = o.bend ? o.bend(i) : 0.15; seg.userData.by = o.yaw ? o.yaw(i) : 0;
    seg.rotation.x = seg.userData.bx; seg.rotation.y = seg.userData.by;
    parent.add(seg); segs.push(seg); parent = seg;
  }
  const tipHolder = new THREE.Group(); tipHolder.position.z = -(typeof o.len === 'function' ? o.len(N - 1) : o.len); parent.add(tipHolder);
  return { top, segs, tip: tipHolder };
}
/** Flap animation for a wing group (pair-sided parts are mirrored by the wrapper, so the same angles work on both sides). */
function flapper(c, grp, o = {}) {
  const ph = (c.side === 'R' ? (o.desync || 0) : 0);
  const track = tracker(c.rig);
  let open = 0;
  c.tick((dt, t) => {
    const m = track(dt);
    const air = clamp(Math.abs(m.up) * 0.25 + Math.abs(m.fwd) * 0.05, 0, 1);
    open += (air - open) * Math.min(1, dt * 3);
    const f = (o.speed || 2) * (1 + open * 1.4), a = (o.amp || 0.2) * (1 + open * 1.5);
    const s = Math.sin(t * f + ph);
    grp.rotation.z = (o.baseZ || 0) + s * a;
    grp.rotation.y = (o.baseY || 0.35) - open * (o.spread || 0.3) + Math.cos(t * f + ph) * a * 0.35;
  });
}
/** Glyph strokes (runes) as thin boxes within a ~0.05 cell. Deterministic per seed. */
function runeGlyph(R, s = 0.05, w = 0.006, d = 0.004) {
  const list = [T(box(w, s, d))];
  const n = 2 + Math.floor(R() * 3);
  for (let k = 0; k < n; k++) {
    const y = (R() - 0.5) * s * 0.8, sg = R() < 0.5 ? -1 : 1, kind = R();
    if (kind < 0.45) list.push(T(box(w, s * 0.5, d), [sg * s * 0.22, y, 0], [0, 0, sg * (0.6 + R() * 0.5)]));
    else if (kind < 0.75) list.push(T(box(s * 0.5, w, d), [sg * s * 0.18, y, 0]));
    else list.push(T(tor(s * 0.16, w * 0.5, 3, 8), [sg * s * 0.18, y, 0]));
  }
  return list;
}
/** Leaf / petal outline (x along the length). */
function leafShape(L, W, tipK = 0.5) { const s = new THREE.Shape(); s.moveTo(0, 0); s.quadraticCurveTo(L * tipK, W, L, 0); s.quadraticCurveTo(L * tipK, -W, 0, 0); return s; }
/** Bent (cupped) shape geometry: z += k·y² for a softer leaf/petal. */
function cupped(shape, k = 4, curve = 4) {
  const g = new THREE.ShapeGeometry(shape, curve); const P = g.attributes.position;
  for (let i = 0; i < P.count; i++) { const y = P.getY(i), x = P.getX(i); P.setZ(i, k * y * y - 0.4 * k * x * x * 0.2); }
  g.computeVertexNormals(); return g;
}
/** Simple boot shell (foot frame): sole, toe cap, heel, ankle cuff. */
function bootShell(n = 1) {
  return {
    dark: [T(box(0.118, 0.026, 0.285), [0, -0.064, 0.05])],
    main: [T(sph(1, Math.round(12 * n), Math.round(8 * n)), [0, -0.033, 0.06], [0, 0, 0], [0.063, 0.047, 0.135]), T(sph(1, Math.round(10 * n), Math.round(8 * n)), [0, -0.028, -0.035], [0, 0, 0], [0.058, 0.055, 0.058]),
      T(cyl(0.062, 0.06, 0.1, Math.round(12 * n), true), [0, 0.03, -0.005])],
  };
}
/** Quaternion of the basis mapping local x→ax, y→ay, z→az. */
function basisQ(ax, ay, az) { const m = new THREE.Matrix4().makeBasis(new THREE.Vector3(...ax), new THREE.Vector3(...ay), new THREE.Vector3(...az)); return new THREE.Quaternion().setFromRotationMatrix(m); }
function bladeShape(L, w, tipL, baseW = w) { return poly([[0, -baseW], [L - tipL, -w], [L, 0], [L - tipL, w], [0, baseW]]); }
const along = (g, z, y = 0) => T(g, [0, y, z], [0, -HALF, 0]); // shape x-length → +Z
const rodZ = (rt, rb, len, z, seg = 8, y = 0) => T(cyl(rt, rb, len, seg), [0, y, z], [HALF, 0, 0]);
/**
 * Attach `inner` at `pos` (wrapper frame, so the mount point follows the body surface) but cancel the wrapper's
 * NON-uniform body scale on the piece itself: wings, tails, rings… keep their shape on heavy/brute/beast bodies instead
 * of being stretched 1.5–1.8× along the body depth (tail_crystal stuck ~1.8 m out of a heavy body).
 * mode 'y' → scale like the wrapper's y axis; otherwise the geometric mean of x/y (a broad body still gets slightly bigger wings).
 * Returns { w, pivot } (pivot sits at the mount point; animate `inner` freely).
 */
function evenMount(c, where, inner, pos = [0, 0, 0], mode = 'xy') {
  const h = new THREE.Group(), pivot = new THREE.Group();
  pivot.add(inner); h.add(pivot);
  const w = c.add(where, h);
  if (!w) return { w: null, pivot };
  const ax = Math.abs(w.scale.x) || 1, ay = Math.abs(w.scale.y) || 1, az = Math.abs(w.scale.z) || 1;
  const k = mode === 'y' ? ay : Math.sqrt(ax * ay);
  h.scale.set(k / ax, k / ay, k / az);
  pivot.position.set(pos[0] * ax / k, pos[1] * ay / k, pos[2] * az / k);
  return { w, pivot };
}
/** Release an InstancedMesh's GPU buffers when its (rig-owned) material is disposed by rig.dispose(). */
function freeWith(im, mat) { try { mat.addEventListener('dispose', () => { try { im.dispose(); } catch (e) { /* ignore */ } }); } catch (e) { /* ignore */ } }

// ---------------------------------------------------------------- part builders
const B = {};

// ===== head (head-center frame: +Z face, +Y up, +X hero's left; shell radius ≈ 0.122 × 0.136 × 0.135) =====
B.helmet_knight = (c) => {
  c.hideFace();
  c.add('head', c.mk('a', () => {
    const n = c.n(20);
    const shell = T(lathe([[0, 0.168], [0.07, 0.162], [0.112, 0.138], [0.13, 0.09], [0.134, 0.0], [0.13, -0.09], [0.122, -0.14], [0.118, -0.15]], n), [0, 0, -0.004], [0, 0, 0], [1, 1, 1.06]);
    const holes = [];
    for (let i = 0; i < 4; i++) for (let k = 0; k < 2; k++) holes.push(T(box(0.012, 0.006, 0.012), [(k ? 1 : -1) * (0.03 + i * 0.012), -0.065 - i * 0.012, 0.142 - i * 0.004]));
    const plume = sweep([[0, 0.16, 0.06], [0, 0.205, -0.02], [0, 0.2, -0.12], [0, 0.13, -0.2], [0, 0.04, -0.23]], c.n(14), c.n(6), u => 0.028 * Math.sin(PI * (0.15 + 0.85 * u)) + 0.006);
    return {
      main: [shell],
      acc: [T(box(0.018, 0.2, 0.025), [0, 0.03, 0.142]), T(tor(0.128, 0.008, 4, n), [0, -0.144, -0.004], [HALF, 0, 0], [1, 1.06, 1]),
        T(tor(0.134, 0.007, 4, n, PI), [0, 0.0, -0.004], [0, 0, HALF], [1, 1, 1.06])],
      dark: [T(box(0.2, 0.016, 0.02), [0, 0.012, 0.139]), ...holes],
      glow: [T(box(0.17, 0.005, 0.004), [0, 0.012, 0.148])],
      sec: [plume],
    };
  }));
};
B.helmet_bug = (c) => {
  c.hideFace();
  const grp = c.mk('a', () => {
    const n = c.n(18);
    const eyes = [1, -1].map(s => T(sph(1, c.n(14), c.n(10)), [s * 0.072, 0.025, 0.095], [0, s * 0.5, 0], [0.05, 0.062, 0.045]));
    const mand = [1, -1].map(s => sweep([[s * 0.045, -0.09, 0.1], [s * 0.06, -0.13, 0.15], [s * 0.025, -0.155, 0.19]], c.n(8), c.n(5), u => 0.014 * (1 - u) + 0.003));
    const ridges = [0, 1, 2, 3].map(i => T(tor(0.128 - i * 0.004, 0.006, 3, n, PI), [0, 0.03 - i * 0.04, -0.01], [0, HALF, 0], [1, 1.05, 1.08]));
    return {
      main: [T(sph(1, n, c.n(14)), [0, 0.012, -0.012], [0, 0, 0], [0.13, 0.142, 0.15]), T(cone(0.07, 0.12, c.n(10)), [0, -0.075, 0.105], [1.9, 0, 0], [1, 1, 0.6])],
      main2: ridges,
      glass: eyes,
      acc: mand,
    };
  });
  const ants = [1, -1].map(s => {
    const a = c.mk('ant' + s, () => ({ acc: [sweep([[0, 0, 0], [s * 0.02, 0.08, 0.03], [s * 0.06, 0.16, 0.0], [s * 0.1, 0.2, -0.05]], c.n(10), 4, u => 0.006 * (1 - u) + 0.0015)], glow: [T(sph(0.009, 6, 4), [s * 0.1, 0.2, -0.05])] }));
    a.position.set(s * 0.03, 0.14, 0.06); grp.add(a); return a;
  });
  c.add('head', grp);
  c.tick((dt, t) => { ants[0].rotation.z = wave(t, 3.1) * 0.12; ants[1].rotation.z = wave(t, 2.7, 1) * 0.12; ants[0].rotation.x = wave(t, 5.3) * 0.06; ants[1].rotation.x = wave(t, 4.9, 2) * 0.06; });
};
B.helmet_tech_full = (c) => {
  c.hideFace();
  const grp = c.mk('a', () => {
    const n = c.n(22);
    const panels = [];
    for (const s of [1, -1]) {
      panels.push(T(box(0.04, 0.07, 0.012), [s * 0.126, -0.01, -0.01], [0, s * HALF, 0]), T(cyl(0.035, 0.038, 0.03, c.n(12)), [s * 0.13, 0.0, -0.01], [0, 0, HALF]));
      for (let i = 0; i < 3; i++) panels.push(T(box(0.022, 0.004, 0.012), [s * 0.06, -0.1 - i * 0.012, 0.11 - i * 0.004], [0, s * 0.4, 0]));
    }
    return {
      main: [T(sph(1, n, c.n(16)), [0, 0.008, -0.004], [0, 0, 0], [0.126, 0.14, 0.142]), T(box(0.07, 0.04, 0.05), [0, -0.12, 0.09], [0.35, 0, 0])],
      dark: panels,
      glass: [T(sph(1, c.n(18), c.n(8), HALF - 0.95, 1.9, 0.95, 0.85), [0, 0.012, 0.004], [0, 0, 0], [0.131, 0.145, 0.15])],
      acc: [T(box(0.016, 0.03, 0.26), [0, 0.142, -0.02]), T(tor(0.13, 0.006, 4, n, TAU), [0, -0.135, -0.004], [HALF, 0, 0], [1, 1.08, 1])],
      pglow: [T(tor(0.024, 0.004, 4, 12), [0.147, 0, -0.01], [0, HALF, 0]), T(tor(0.024, 0.004, 4, 12), [-0.147, 0, -0.01], [0, HALF, 0]),
        T(box(0.004, 0.004, 0.2), [0.045, 0.13, -0.02]), T(box(0.004, 0.004, 0.2), [-0.045, 0.13, -0.02])],
    };
  });
  c.add('head', grp);
  const gm = c.mat('pglow');
  c.tick((dt, t) => { if (!c.tinted()) gm.emissiveIntensity = 2 + 0.6 * wave(t, 2.3); });
};
B.mask_oni = (c) => {
  c.hideFace();
  c.add('head', c.mk('a', () => {
    const shell = T(sph(1, c.n(20), c.n(14), HALF - 1.35, 2.7, 0.35, 2.15), [0, 0, 0.006], [0, 0, 0], [0.118, 0.134, 0.13]);
    const brow = [1, -1].map(s => T(box(0.06, 0.016, 0.02), [s * 0.04, 0.042, 0.128], [0.2, 0, -s * 0.45]));
    const fangs = [1, -1].map(s => spike([s * 0.032, -0.07, 0.115], [s * 0.1, -1, 0.15], 0.009, 0.045, 4));
    const horns = [1, -1].map(s => spike([s * 0.06, 0.11, 0.07], [s * 0.35, 1, 0.25], 0.017, 0.085, c.n(6)));
    const teeth = []; for (let i = -3; i <= 3; i++) teeth.push(T(box(0.011, 0.013, 0.008), [i * 0.0125, -0.058, 0.126 - Math.abs(i) * 0.003]));
    return {
      main: [shell, T(sph(0.022, 8, 6), [0, -0.005, 0.135], [0, 0, 0], [1.2, 0.9, 1])],
      main2: brow, white: [...fangs, ...teeth], acc: horns,
      dark: [T(box(0.1, 0.018, 0.01), [0, -0.058, 0.124])],
      glow: [1, -1].map(s => T(sph(0.016, 8, 6), [s * 0.04, 0.018, 0.134], [0, 0, -s * 0.35], [1.5, 0.6, 0.4])),
    };
  }));
};
B.mask_plague = (c) => {
  c.hideFace();
  c.add('head', c.mk('a', () => {
    const beak = T(lathe([[0.048, 0], [0.044, 0.05], [0.034, 0.11], [0.02, 0.17], [0.006, 0.215], [0, 0.22]], c.n(12)), [0, -0.02, 0.1], [HALF + 0.35, 0, 0], [1, 1, 0.85]);
    const straps = [0.03, -0.05].map(y => T(tor(0.125, 0.006, 3, c.n(20), PI * 1.25), [0, y, -0.01], [HALF, 0, -PI * 0.125 + HALF * 0], [1.02, 1.08, 1]));
    return {
      main: [T(sph(1, c.n(18), c.n(12), HALF - 1.3, 2.6, 0.45, 2.0), [0, 0, 0.004], [0, 0, 0], [0.115, 0.13, 0.125]), beak],
      dark: straps,
      acc: [1, -1].map(s => T(tor(0.024, 0.006, 4, 12), [s * 0.042, 0.018, 0.131])),
      glass: [1, -1].map(s => T(sph(0.022, 10, 6, 0, TAU, 0, HALF), [s * 0.042, 0.018, 0.129], [HALF, 0, 0], [1, 0.4, 1])),
    };
  }));
};
B.mask_crystal = (c) => {
  c.hideFace();
  c.add('head', c.mk('a', () => {
    const base = new THREE.IcosahedronGeometry(1, 1);
    const shell = T(base, [0, 0.0, 0.02], [0, 0, 0], [0.118, 0.13, 0.12]);
    // keep only the front half (z > 0) of the faceted shell
    const P = shell.attributes.position, keep = [];
    for (let i = 0; i < P.count; i += 3) { const z = (P.getZ(i) + P.getZ(i + 1) + P.getZ(i + 2)) / 3; if (z > 0.035) for (let k = 0; k < 3; k++) keep.push(P.getX(i + k), P.getY(i + k), P.getZ(i + k)); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(keep, 3)); g.computeVertexNormals();
    const shards = [[0.05, 0.1, 0.09, 0.3, 1, 0.3], [-0.06, 0.11, 0.08, -0.4, 1, 0.2], [0.0, 0.13, 0.1, 0, 1, 0.5], [0.1, 0.04, 0.06, 1, 0.5, 0.1], [-0.1, 0.05, 0.06, -1, 0.5, 0.1]]
      .map(([x, y, z, dx, dy, dz], i) => crystal([x, y, z], [dx, dy, dz], 0.05 + (i % 2) * 0.02, 0.016));
    return { crystal: [g, ...shards], dark: [1, -1].map(s => T(box(0.035, 0.012, 0.01), [s * 0.042, 0.016, 0.136], [0, 0, -s * 0.2])) };
  }));
};
B.visor_band = (c) => {
  const grp = c.mk('a', () => ({
    main: [T(cyl(0.128, 0.128, 0.04, c.n(24), true, -2.1, 4.2), [0, 0.016, 0.004], [0, 0, 0], [1, 1, 1.07])],
    glass: [T(cyl(0.133, 0.133, 0.026, c.n(20), true, -1.15, 2.3), [0, 0.016, 0.004], [0, 0, 0], [1, 1, 1.07])],
    acc: [1, -1].map(s => T(cyl(0.022, 0.022, 0.024, 10), [s * 0.126, 0.016, -0.03], [0, 0, HALF])),
  }));
  const scan = c.mesh(G('visor_band:scan', () => box(0.012, 0.022, 0.004)), c.own({ color: c.glowHex, intensity: 2.6 }));
  grp.add(scan);
  c.add('head', grp);
  c.tick((dt, t) => { const a = Math.sin(t * 1.8) * 0.9; scan.position.set(Math.sin(a) * 0.142, 0.016, Math.cos(a) * 0.152); scan.rotation.y = a; });
};
B.crown_spikes = (c) => {
  c.add('head', c.mk('a', () => {
    const n = c.n(9, 5), sp = [], gems = [];
    for (let i = 0; i < n * 2; i++) {
      const a = i / (n * 2) * TAU, big = i % 2 === 0, h = (big ? 0.11 : 0.06) * (1 + 0.35 * Math.cos(a));
      sp.push(spike([Math.sin(a) * 0.112, 0.07, Math.cos(a) * 0.12], [Math.sin(a) * 0.35, 1, Math.cos(a) * 0.35], big ? 0.018 : 0.012, h, 4));
      if (big) gems.push(T(octa(0.011), [Math.sin(a) * 0.12, 0.09, Math.cos(a) * 0.128]));
    }
    return { acc: [T(cyl(0.114, 0.11, 0.035, c.n(20), true), [0, 0.07, 0], [0, 0, 0], [1, 1, 1.08]), ...sp], glow: gems };
  }));
};
B.crown_halo_double = (c) => {
  const a = c.mk('a', () => ({ main: [T(tor(0.15, 0.008, 5, c.n(36)), [0, 0, 0], [HALF, 0, 0])], acc: Array.from({ length: 8 }, (_, i) => T(octa(0.012), [Math.sin(i / 8 * TAU) * 0.15, 0, Math.cos(i / 8 * TAU) * 0.15])) }));
  const b = c.mk('b', () => ({ main: [T(tor(0.11, 0.005, 4, c.n(32)), [0, 0, 0], [HALF, 0, 0])], glow: Array.from({ length: 12 }, (_, i) => spike([Math.sin(i / 12 * TAU) * 0.11, 0, Math.cos(i / 12 * TAU) * 0.11], [Math.sin(i / 12 * TAU), 0.25, Math.cos(i / 12 * TAU)], 0.005, 0.035, 3)) }));
  const g = new THREE.Group(); g.add(a, b); g.position.set(0, 0.22, -0.02);
  c.add('head', hold(g));
  c.tick((dt, t) => { a.rotation.y = t * 0.7; b.rotation.y = -t * 1.1; a.rotation.x = 0.15 + wave(t, 0.9) * 0.05; b.rotation.z = wave(t, 1.1) * 0.08; g.position.y = 0.22 + wave(t, 1.6) * 0.01; });
};
B.horns_ram = (c) => {
  c.add('head', c.mk('a', () => {
    const pts = [];
    for (let i = 0; i <= 16; i++) { const u = i / 16, a = HALF - 0.4 + u * PI * 1.6, r = 0.085 * (1 - u * 0.55); pts.push([0.075 + u * 0.075, 0.03 + Math.sin(a) * r, -0.02 + Math.cos(a) * r]); }
    const horn = sweep(pts, c.n(28), c.n(8), u => 0.03 * (1 - u * 0.8) + 0.004);
    const ridges = []; for (let i = 1; i < 8; i++) { const p = pts[i * 2]; ridges.push(T(tor(0.03 * (1 - i / 9) + 0.004, 0.0035, 3, 8), p, [0, HALF, 0])); }
    return { main: [horn], main2: ridges };
  }));
};
B.horns_long = (c) => {
  c.add('head', c.mk('a', () => ({
    main: [sweep([[0.06, 0.07, 0.04], [0.09, 0.13, 0.0], [0.12, 0.2, -0.1], [0.13, 0.25, -0.24], [0.12, 0.27, -0.38]], c.n(20), c.n(8), u => 0.026 * Math.pow(1 - u, 0.8) + 0.002)],
    main2: [T(tor(0.026, 0.005, 4, 10), [0.075, 0.095, 0.03], [0.5, 0.6, 0.3])],
  })));
};
B.ears_elf = (c) => {
  c.add('head', c.mk('a', () => {
    const s = new THREE.Shape(); s.moveTo(0, -0.025); s.quadraticCurveTo(0.04, -0.02, 0.1, 0.055); s.quadraticCurveTo(0.03, 0.035, 0, 0.03); s.closePath();
    const ear = T(ext(s, 0.012, 0.004, c.n(6)), [0.108, 0.0, -0.005], [0, 0.35, 0.55]);
    return { main: [ear], main2: [T(ext(s, 0.004, 0, 4), [0.11, 0.002, 0.002], [0, 0.35, 0.55], [0.8, 0.75, 1])] };
  }));
};
B.third_eye = (c) => {
  const grp = c.mk('a', () => ({
    acc: [T(tor(0.02, 0.004, 4, 14), [0, 0, 0], [0, 0, 0], [1, 1.45, 1]), spike([0, 0.03, 0], [0, 1, 0.2], 0.005, 0.02, 3)],
    white: [T(sph(0.016, 10, 8), [0, 0, -0.004], [0, 0, 0], [1, 1.35, 0.5])],
  }));
  const irisM = c.own({ color: c.glowHex, intensity: 2.4 });
  const iris = c.mesh(G('third_eye:iris', () => sph(0.008, 8, 6)), irisM); iris.position.z = 0.004; iris.scale.set(1, 1.3, 0.5);
  const lid = c.mesh(G('third_eye:lid', () => sph(0.0175, 10, 6, 0, TAU, 0, HALF)), c.mat('main')); lid.scale.set(1, 1.4, 0.6);
  grp.add(iris, lid);
  grp.position.set(0, 0.07, 0.122); grp.rotation.x = -0.25;
  c.add('head', hold(grp));
  let next = 2, bl = 0;
  c.tick((dt, t) => {
    if (t > next || t < next - 10) { next = t + 2.5 + (t * 7.13 % 3); bl = 0.25; }
    bl = Math.max(0, bl - dt);
    const k = bl > 0 ? Math.sin((0.25 - bl) / 0.25 * PI) : 0;
    lid.rotation.x = HALF * k;
    lid.visible = k > 0.05;
    iris.position.x = Math.sin(t * 0.7) * 0.004;
    if (!c.tinted()) irisM.emissiveIntensity = 2 + Math.sin(t * 3) * 0.8;
  });
};
B.head_fins = (c) => {
  const grp = c.mk('a', () => {
    const ribs = [], pts = [];
    for (let i = 0; i < 4; i++) { const a = 0.2 + i * 0.32, L = 0.12 - i * 0.012; ribs.push(sweep([[0, 0, 0], [Math.cos(a) * L * 0.5, Math.sin(a) * L * 0.5, -L * 0.25], [Math.cos(a) * L, Math.sin(a) * L, -L * 0.6]], 6, 4, u => 0.004 * (1 - u) + 0.001)); pts.push([Math.cos(a) * L, Math.sin(a) * L, -L * 0.6]); }
    const pos = [0, 0, 0]; for (const p of pts) pos.push(...p);
    const idx = []; for (let i = 1; i < pts.length; i++) idx.push(0, i, i + 1);
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
    return { main2: ribs, mainD: [g] };
  });
  grp.position.set(0.118, 0.0, -0.02); grp.rotation.set(0, -0.3, -0.2);
  c.add('head', hold(grp));
  const ph = c.side === 'R' ? 1.2 : 0;
  c.tick((dt, t) => { grp.rotation.y = -0.3 + wave(t, 2.2, ph) * 0.12; });
};
B.tentacle_crown = (c) => {
  const top = new THREE.Group(); top.position.set(0, 0.06, -0.08);
  const chains = [];
  const n = c.lo ? 4 : 6;
  for (let k = 0; k < n; k++) {
    const a = (k / (n - 1) - 0.5) * 2.2;
    const ch = chainOf(c, { n: c.lo ? 5 : 7, len: 0.05, r0: 0.02, r1: 0.006, seg: 7, mat: c.mat('main'), bend: i => (i === 0 ? 0.6 : -0.22), key: 'tc' });
    const holder = new THREE.Group(); holder.rotation.y = a * 0.55; holder.rotation.z = a * 0.2; holder.position.set(Math.sin(a) * 0.07, Math.cos(a) * 0.04, 0);
    holder.add(ch.top); top.add(holder); chains.push(ch);
  }
  c.add('head', top);
  c.tick((dt, t) => { for (let k = 0; k < chains.length; k++) { const ch = chains[k]; for (let i = 0; i < ch.segs.length; i++) { const s = ch.segs[i]; s.rotation.x = s.userData.bx + wave(t, 1.9, k * 1.3 + i * 0.7) * 0.12; s.rotation.y = wave(t, 1.3, k * 2.1 - i * 0.5) * 0.18; } } });
};
B.skull_helm = (c) => {
  c.hideFace();
  c.add('head', c.mk('a', () => {
    const teeth = []; for (let i = -4; i <= 4; i++) teeth.push(T(box(0.011, 0.02, 0.01), [i * 0.012, -0.085, 0.112 - Math.abs(i) * 0.004]));
    return {
      main: [T(sph(1, c.n(20), c.n(14), 0, TAU, 0, 2.2), [0, 0.01, -0.005], [0, 0, 0], [0.128, 0.142, 0.142]), T(box(0.1, 0.04, 0.07), [0, -0.11, 0.07], [0.2, 0, 0]),
        T(sph(0.03, 10, 8), [0.075, -0.04, 0.09], [0, 0, 0], [1, 1.2, 0.8]), T(sph(0.03, 10, 8), [-0.075, -0.04, 0.09], [0, 0, 0], [1, 1.2, 0.8])],
      white: teeth,
      dark: [1, -1].map(s => T(sph(0.03, 10, 8), [s * 0.042, 0.015, 0.13], [0, 0, 0], [1.1, 1, 0.6])).concat([T(cone(0.016, 0.03, 3), [0, -0.035, 0.14], [PI, 0, 0], [1, 1, 0.5])]),
      glow: [1, -1].map(s => T(sph(0.011, 8, 6), [s * 0.042, 0.015, 0.142])),
      acc: [T(tor(0.13, 0.006, 3, c.n(20), PI), [0, 0.06, -0.005], [0, HALF, 0], [1, 1.05, 1.08])],
    };
  }));
};
B.hat_wizard = (c) => {
  const brim = c.mk('a', () => ({
    mainD: [T(lathe([[0.26, -0.004], [0.2, 0.0], [0.135, 0.01], [0.128, 0.03]], c.n(24)), [0, 0.1, -0.005])],
    acc: [T(cyl(0.131, 0.127, 0.035, c.n(24), true), [0, 0.135, -0.005])],
    aglow: [T(new THREE.ShapeGeometry(poly(Array.from({ length: 10 }, (_, i) => { const a = i / 10 * TAU, r = i % 2 ? 0.01 : 0.026; return [Math.sin(a) * r, Math.cos(a) * r]; }))), [0, 0.135, 0.134])],
  }));
  // cone in three bendable sections
  const sec = (i, r0, r1, h) => c.mk('s' + i, () => ({ main: [T(cyl(r1, r0, h, c.n(18), true), [0, h / 2, 0])] }));
  const s0 = sec(0, 0.125, 0.085, 0.13), s1 = sec(1, 0.085, 0.045, 0.12), s2 = c.mk('s2', () => ({ main: [T(cone(0.045, 0.13, c.n(12)), [0, 0.065, 0])], aglow: [T(sph(0.012, 6, 4), [0, 0.13, 0])] }));
  const j1 = new THREE.Group(); j1.position.y = 0.13; const j2 = new THREE.Group(); j2.position.y = 0.12;
  s0.add(j1); j1.add(s1); s1.add(j2); j2.add(s2);
  s0.position.set(0, 0.15, -0.005);
  brim.add(s0);
  c.add('head', brim);
  const track = tracker(c.rig);
  c.tick((dt, t) => { const m = track(dt); const drag = clamp(m.fwd * 0.05, -0.2, 0.5); s0.rotation.x = -0.08 - drag * 0.3; j1.rotation.x = -0.3 - drag * 0.5 + wave(t, 1.7) * 0.05; j2.rotation.x = -0.55 - drag * 0.6 + wave(t, 2.1, 1) * 0.08; j2.rotation.z = wave(t, 1.3) * 0.06; });
};
B.hood_tech = (c) => {
  c.add('head', c.mk('a', () => {
    const seams = [-1.2, -0.6, 0, 0.6, 1.2].map((a, i) => sweep([0.3, 0.9, 1.5, 2.1].map(v => { const th = v, r = 1; return [Math.sin(PI + a) * 0.137 * Math.sin(th), 0.012 + 0.152 * Math.cos(th) + 0.0, -0.008 + Math.cos(PI + a) * 0.147 * Math.sin(th)]; }), 8, 3, () => 0.0028));
    return {
      mainD: [T(sph(1, c.n(18), c.n(12), HALF + 0.65, TAU - 1.3, 0.55, 1.55), [0, 0.012, -0.008], [0, 0, 0], [0.135, 0.15, 0.145]),
        T(cyl(0.16, 0.25, 0.2, c.n(16), true, 0.8, TAU - 1.6), [0, -0.19, -0.02])],
      pglow: [...seams, T(tor(0.105, 0.003, 3, c.n(20), PI * 1.1), [0, 0.0, 0.02], [0, 0, -HALF - PI * 0.55 + HALF], [1.2, 1.35, 1])],
      acc: [T(cyl(0.028, 0.028, 0.03, 12), [0.13, -0.01, 0.0], [0, 0, HALF]), T(box(0.006, 0.006, 0.08), [0.13, -0.035, 0.05], [0.4, 0, 0])],
      dark: [T(cyl(0.02, 0.02, 0.032, 12), [0.132, -0.01, 0.0], [0, 0, HALF])],
    };
  }));
  const gm = c.mat('pglow');
  c.tick((dt, t) => { if (!c.tinted()) gm.emissiveIntensity = 1.8 + 0.7 * Math.max(0, Math.sin(t * 2.6)); });
};

// ===== torso / back (chest-bone frame: y −0.03 … 0.36, front +Z, back −Z; torsoPt(phi, y, off) gives the surface) =====
const plateFrontFn = (off, yb, yt, k) => (u, v) => { const xn = u * 2 - 1, ax = Math.abs(xn); return torsoPt(xn * k, lerp(yb + 0.09 * Math.pow(ax, 1.2), yt - 0.03 * ax - 0.03 * Math.exp(-Math.pow(xn / 0.2, 2)), v), off); };
function plateFront(off, n, yb = -0.03, yt = 0.33, k = 1.15) {
  return patch(n, Math.max(4, Math.round(n * 0.6)), plateFrontFn(off, yb, yt, k), [0, 0.15, 0]);
}
/** Rolled trim along the border of a front plate (top, bottom and both sides): one tube per edge. */
function plateTrim(off, yb, yt, k, r = 0.0065, n = 12, edges = ['t', 'b', 'l', 'r']) {
  const f = plateFrontFn(off + r * 0.6, yb, yt, k), out = [];
  const line = (g) => Array.from({ length: n + 1 }, (_, i) => g(i / n));
  for (const e of edges) {
    const pts = e === 't' ? line(u => f(u, 1)) : e === 'b' ? line(u => f(u, 0)) : e === 'l' ? line(v => f(1, v)) : line(v => f(0, v));
    out.push(sweep(pts, n, 4, () => r));
  }
  return out;
}
function plateBack(off, n, yb = 0.04, yt = 0.31, k = 1.1) {
  return patch(n, Math.max(4, Math.round(n * 0.5)), (u, v) => { const xn = u * 2 - 1, ax = Math.abs(xn); return torsoPt(PI + xn * k, lerp(yb + 0.05 * ax, yt - 0.02 * ax, v), off); }, [0, 0.15, 0]);
}
function pauldron(n, big = 1) { // layered shoulder guard, shoulder frame (outward +X)
  const L = [];
  for (let i = 0; i < 3; i++) L.push(T(sph(0.1 * big - i * 0.008, n, Math.max(4, Math.round(n * 0.5)), 0, TAU, 0, 1.2 - i * 0.12), [0.015 + i * 0.026, 0.03 - i * 0.045, 0], [0, 0, -0.45 - i * 0.18], [1.1, 0.8 - i * 0.08, 1.08]));
  return xf(L, [0.0, 0.0, 0], [0, 0, 0]);
}
B.armor_heavy = (c) => {
  const n = c.n(14, 6);
  c.add('chest', c.mk('a', () => {
    const lames = [0, 1, 2].map(i => { const y0 = -0.035 + i * 0.045, y1 = y0 + 0.045; return T(lathe([[torsoR(y0) + 0.035, y0], [torsoR(y1) + 0.026, y1]], c.n(18)), [0, 0, 0], [0, 0, 0], [1, 1, 0.76]); });
    const rivets = []; for (let i = 0; i < 6; i++) { const a = -0.9 + i * 0.36; const p = torsoPt(a, 0.28, 0.04); rivets.push(T(sph(0.008, 5, 4), p)); }
    // layered breastplate: base plate + raised upper plate with rolled trims, a central keel and a gorget collar
    const keel = sweep(Array.from({ length: 9 }, (_, i) => { const y = lerp(0.12, 0.3, i / 8); return torsoPt(0, y, 0.046 + 0.006 * Math.sin(PI * i / 8)); }), c.n(10), 3, u => 0.008 * (1 - 0.5 * Math.abs(2 * u - 1)) + 0.003);
    return {
      mainD: [plateFront(0.03, n, 0.1, 0.335, 1.2), plateBack(0.026, n, 0.06, 0.32, 1.15)],
      main: c.hi ? [plateFront(0.042, 9, 0.19, 0.325, 0.95)] : [],
      main2: lames,
      acc: [T(lathe([[0.075, 0.31], [0.088, 0.34], [0.082, 0.375]], c.n(16)), [0, 0, -0.005], [0, 0, 0], [1.15, 1, 1.1]), ...rivets,
        ...(c.hi ? [keel, ...plateTrim(0.03, 0.1, 0.335, 1.2, 0.0065, 14, ['t', 'b']), ...plateTrim(0.042, 0.19, 0.325, 0.95, 0.005, 10, ['b'])] : [])],
      dark: [T(box(0.24, 0.012, 0.012), [0, 0.1, torsoPt(0, 0.1, 0.04)[2]]), ...[1, -1].filter(() => c.hi).map(sg => sweep([torsoPt(sg * 1.25, 0.3, 0.032), torsoPt(sg * 1.55, 0.2, 0.03), torsoPt(sg * 1.75, 0.1, 0.028)], 6, 3, () => 0.008))],
    };
  }));
  for (const s of ['L', 'R']) c.add('sh', c.mk('pad', () => ({ main: pauldron(c.n(14, 6), 1.12), acc: [T(tor(0.104, 0.009, 4, c.n(16)), [0.02, 0.05, 0], [HALF, 0, -0.45], [1.1, 1.06, 1])] })), s);
  c.add('hips', c.mk('fauld', () => {
    const panels = [];
    for (const a of [-1.1, -0.45, 0.45, 1.1, PI - 0.5, PI + 0.5]) for (let k = 0; k < 2; k++) panels.push(T(box(0.11, 0.07, 0.016), [Math.sin(a) * (0.17 + k * 0.012), -0.02 - k * 0.06, Math.cos(a) * (0.138 + k * 0.012)], ya(-0.18, a)));
    return { main: panels, acc: [T(lathe([[0.158, 0.03], [0.166, 0.03], [0.166, 0.075], [0.158, 0.075]], c.n(20)), [0, 0, 0], [0, 0, 0], [1, 1, 0.8])] };
  }));
};
B.armor_light = (c) => {
  const n = c.n(12, 6);
  c.add('chest', c.mk('a', () => {
    const strap = sweep([torsoPt(0.65, 0.33, 0.02), torsoPt(0.3, 0.2, 0.026), torsoPt(-0.2, 0.06, 0.026), torsoPt(-0.6, -0.02, 0.02)], c.n(10), 4, () => 0.009);
    return {
      mainD: [patch(n, 6, (u, v) => { const xn = u * 2 - 1; return torsoPt(xn * 0.85, lerp(0.12 + 0.04 * Math.abs(xn), 0.3 - 0.02 * Math.abs(xn), v), 0.02); }, [0, 0.15, 0])],
      dark: [strap, T(lathe([[torsoR(0.0) + 0.02, -0.02], [torsoR(0.04) + 0.02, 0.03]], c.n(18)), [0, 0, 0], [0, 0, 0], [1, 1, 0.74])],
      acc: [T(box(0.03, 0.03, 0.01), torsoPt(0.3, 0.2, 0.035)), T(box(0.035, 0.03, 0.012), torsoPt(0, 0.005, 0.03))],
    };
  }));
  c.add('sh', c.mk('pad', () => ({ main: [T(sph(0.085, c.n(12, 6), 6, 0, TAU, 0, 1.05), [0.02, 0.02, 0], [0, 0, -0.5], [1.05, 0.7, 1.05])], dark: [T(tor(0.082, 0.006, 3, c.n(14)), [0.03, 0.04, 0], [HALF, 0, -0.5])] })), 'L');
};
B.chest_runes = (c) => {
  const grp = c.mk('a', () => {
    const R = rng(4242), list = [];
    const spots = [[0, 0.2, 0.6], [-0.35, 0.24, 0.45], [0.35, 0.24, 0.45], [-0.2, 0.1, 0.4], [0.2, 0.1, 0.4], [0, 0.03, 0.4], [PI, 0.22, 0.7], [PI - 0.4, 0.14, 0.45], [PI + 0.4, 0.14, 0.45]];
    for (const [phi, y, s] of spots) {
      const p = torsoPt(phi, y, 0.006), rot = [0, phi, 0];
      list.push(...xf(runeGlyph(R, 0.07 * s / 0.45, 0.0055, 0.003), p, rot));
    }
    list.push(T(tor(0.05, 0.003, 3, c.n(24)), [0, 0.2, torsoPt(0, 0.2, 0.004)[2]]));
    return { pmain: list };
  });
  c.add('chest', grp);
  const m = c.mat('pmain');
  c.tick((dt, t) => { if (!c.tinted()) m.emissiveIntensity = 1.3 + 0.9 * (0.5 + 0.5 * Math.sin(t * 1.7)) + 0.25 * Math.sin(t * 7.3); });
};
B.chest_core_tri = (c) => {
  const z = torsoPt(0, 0.19, 0.012)[2];
  const tri = (r) => new THREE.CylinderGeometry(r, r, 0.012, 3, 1);
  const frame = c.mk('a', () => ({
    metal: [T(tor(0.062, 0.009, 4, 3), [0, 0, 0], [0, 0, HALF / 3 * 0 + PI / 6 + HALF]), ...[0, 1, 2].map(i => { const a = i / 3 * TAU + HALF; return T(box(0.012, 0.03, 0.014), [Math.cos(a) * 0.072, Math.sin(a) * 0.072, 0], [0, 0, a - HALF]); })],
    dark: [T(tri(0.055), [0, 0, -0.004], [HALF, 0, 0], [1, 1, 1])],
  }));
  const coreM = c.own({ color: c.mainHex, intensity: 2.4 });
  const core = c.mesh(G('core_tri:core', () => T(tri(0.04), [0, 0, 0.004], [HALF, 0, PI / 6])), coreM);
  const innerM = c.own({ color: '#ffffff', intensity: 2.8 });
  const inner = c.mesh(G('core_tri:inner', () => T(tri(0.018), [0, 0, 0.012], [HALF, 0, PI / 6])), innerM);
  const halo = c.mesh(G('core_tri:halo', () => T(new THREE.CircleGeometry(0.09, 18), [0, 0, 0.015])), fxMat(c, c.mainHex, { opacity: 0.25 }));
  frame.add(core, inner, halo);
  frame.position.set(0, 0.19, z);
  c.add('chest', hold(frame));
  c.tick((dt, t) => { inner.rotation.z = -t * 1.6; core.rotation.z = t * 0.4; const p = 0.5 + 0.5 * Math.sin(t * 3.2); if (!c.tinted()) { coreM.emissiveIntensity = 1.8 + p * 1.2; innerM.emissiveIntensity = 2 + p; } halo.material.opacity = 0.15 + 0.2 * p; halo.scale.setScalar(0.9 + 0.2 * p); });
};
B.shoulder_wings = (c) => {
  c.add('sh', c.mk('a', () => {
    const fe = (L, w) => ext(leafShape(L, w, 0.35), 0.008, 0.002, 4);
    const list = [];
    for (let i = 0; i < 5; i++) list.push(T(fe(0.14 + i * 0.02, 0.022), [0.04, 0.05 - i * 0.012, 0.03 - i * 0.02], [0, 0.3 + i * 0.12, 0.55 - i * 0.22]));
    return { main: [T(sph(0.09, c.n(12, 6), 6, 0, TAU, 0, 1.1), [0.015, 0.012, 0], [0, 0, -0.42], [1.05, 0.8, 1.05])], acc: list };
  }));
};
B.shoulder_crystal = (c) => {
  c.add('sh', c.mk('a', () => ({
    crystal: [crystal([0.03, 0.06, 0], [0.35, 1, 0], 0.11, 0.028), crystal([0.06, 0.04, 0.035], [0.7, 0.8, 0.4], 0.075, 0.02), crystal([0.06, 0.045, -0.035], [0.7, 0.8, -0.4], 0.08, 0.02),
      crystal([0.0, 0.07, -0.03], [0, 1, -0.4], 0.06, 0.016), crystal([0.085, 0.0, 0], [1, 0.3, 0], 0.05, 0.015)],
    dark: [T(sph(0.07, 8, 5, 0, TAU, 0, 1.2), [0.02, 0.01, 0], [0, 0, -0.4], [1.1, 0.7, 1.1])],
  })));
  const m = c.crystalMat();
  if (!c.rig._crystalPulse2) { c.rig._crystalPulse2 = true; c.tick((dt, t) => { if (!c.tinted()) m.emissiveIntensity = 0.45 + 0.25 * Math.sin(t * 2.1); }); }
};
function capeClasp(c) {
  return c.mk('clasp', () => ({
    acc: [sweep([[0.165, 0.29, 0.06], [0.13, 0.31, -0.07], [0, 0.315, -0.13], [-0.13, 0.31, -0.07], [-0.165, 0.29, 0.06]], c.n(14), 5, () => 0.015)],
    aglow: [T(sph(0.022, 8, 6), [0.17, 0.285, 0.07]), T(sph(0.022, 8, 6), [-0.17, 0.285, 0.07])],
  }));
}
function addCloth(c, where, at, opt, mats) {
  if (c.lo) { opt = { ...opt, cols: Math.max(2, Math.round((opt.cols || 6) * 0.6)), rows: Math.max(4, Math.round((opt.rows || 10) * 0.6)) }; }
  const cl = cloth(c, opt);
  const g = new THREE.Group(); g.position.set(at[0], at[1], at[2]);
  for (const m of mats) g.add(c.mesh(cl.geometry, m));
  c.add(where, g);
  let acc = 0;
  c.tick((dt, t) => { acc += dt; if (c.lo && acc < 1 / 30) return; acc = 0; cl.update(dt, t); });
  return g;
}
B.cape_tattered = (c) => {
  addCloth(c, 'chest', [0, 0.3, -0.135], {
    w: 0.42, h: 1.05, cols: 12, rows: 10, flare: f => 1 + 0.6 * f, wrap: 0.07, lift: 0.9, wave: 0.07,
    len: xn => 0.68 + 0.32 * fract(Math.sin(xn * 91.7 + 3.1) * 437.5) - 0.12 * xn * xn,
  }, [c.mat('main'), c.mat('lining')]);
  c.add('chest', capeClasp(c));
};
B.cape_long = (c) => {
  addCloth(c, 'chest', [0, 0.31, -0.135], { w: 0.46, h: 1.5, cols: 8, rows: 14, flare: f => 1 + 0.85 * f, wrap: 0.08, lift: 0.75, wave: 0.045, theta0: 0.04 }, [c.mat('main'), c.mat('lining')]);
  c.add('chest', c.mk('collar', () => ({
    main: [T(cyl(0.16, 0.13, 0.12, c.n(16), true, PI - 1.9, 3.8), [0, 0.36, -0.02], [0, 0, 0], [1, 1, 0.9])],
    acc: [sweep([[0.17, 0.3, 0.05], [0.13, 0.31, -0.08], [0, 0.32, -0.135], [-0.13, 0.31, -0.08], [-0.17, 0.3, 0.05]], c.n(14), 5, () => 0.016)],
    aglow: [T(octa(0.022), [0.165, 0.29, 0.07], [0, 0, 0], [1, 1.3, 0.6]), T(octa(0.022), [-0.165, 0.29, 0.07], [0, 0, 0], [1, 1.3, 0.6])],
  })));
};
B.cloak_feather = (c) => {
  addCloth(c, 'chest', [0, 0.29, -0.14], {
    w: 0.44, h: 1.05, cols: 12, rows: 10, flare: f => 1 + 0.7 * f, wrap: 0.08, lift: 0.85, wave: 0.05,
    len: xn => 0.82 + 0.18 * Math.abs(Math.sin(xn * PI * 3)),
  }, [c.mat('main'), c.mat('lining')]);
  c.add('chest', c.mk('mantle', () => {
    const fe = (L, w) => T(new THREE.ShapeGeometry(leafShape(L, w, 0.4), 3), [0, 0, 0], [0, 0, -HALF]);
    const list = [];
    const rows = c.lo ? 2 : 3, per = c.lo ? 10 : 14;
    for (let r = 0; r < rows; r++) for (let i = 0; i < per; i++) {
      const a = -2.0 + 4.0 * i / (per - 1) + (r % 2) * 0.12, y = 0.33 - r * 0.045;
      const rr = torsoR(y) + 0.03 + r * 0.012, p = [Math.sin(PI + a) * -rr * 0 + Math.sin(a + PI) * rr, y, Math.cos(a + PI) * rr * 0.72];
      list.push(T(fe(0.11 + r * 0.02, 0.022), p, ya(-(0.35 + r * 0.1), a + PI)));
    }
    return { mainD: list, main2: [T(tor(0.13, 0.016, 4, c.n(16), PI * 1.2), [0, 0.335, -0.02], [HALF, 0, PI * 0.9 + HALF * 0], [1.2, 0.85, 1])] };
  }));
};
B.sash = (c) => {
  c.add('chest', c.mk('a', () => {
    const pts = []; for (let i = 0; i <= 10; i++) { const u = i / 10; const phi = lerp(0.95, -0.7, u), y = lerp(0.3, -0.02, u); pts.push(torsoPt(phi, y, 0.022)); }
    const back = []; for (let i = 0; i <= 10; i++) { const u = i / 10; const phi = lerp(-0.7 - 0.5, -PI + 0.6, u) , y = lerp(-0.02, 0.3, u); back.push(torsoPt(phi, y, 0.022)); }
    const band = (p) => { const g = sweep(p, c.n(16), 4, () => 0.022); g.scale(1, 1, 1); return g; };
    return { mainD: [band(pts), band(back)], acc: [T(tor(0.026, 0.007, 4, 10), torsoPt(-0.75, 0.0, 0.03), [0, -0.75, 0])] };
  }));
  addCloth(c, 'hips', [-0.12, 0.04, 0.07], { w: 0.07, h: 0.38, cols: 2, rows: 7, wrap: 0, lift: 1.2, wave: 0.12, theta0: 0.05, swayX: 0.3 }, [c.mat('mainD')]);
};
B.harness = (c) => {
  c.add('chest', c.mk('a', () => {
    const strapF = (s) => sweep([torsoPt(s * 0.75, 0.33, 0.018), torsoPt(s * 0.45, 0.24, 0.022), torsoPt(0, 0.17, 0.026), torsoPt(-s * 0.45, 0.08, 0.022), torsoPt(-s * 0.75, -0.01, 0.018)], c.n(12), 4, () => 0.0095);
    const strapB = (s) => sweep([torsoPt(PI - s * 0.6, 0.32, 0.016), torsoPt(PI, 0.2, 0.02), torsoPt(PI + s * 0.7, 0.0, 0.016)], c.n(10), 4, () => 0.0095);
    const rings = [torsoPt(0, 0.17, 0.034), torsoPt(PI, 0.2, 0.026)].map((p, i) => T(tor(0.02, 0.005, 4, 12), p, [0, i ? PI : 0, 0]));
    const buckles = [0.45, -0.45].map(a => T(box(0.024, 0.02, 0.008), torsoPt(a, 0.24, 0.03), [0, a, 0]));
    return { main: [strapF(1), strapF(-1), strapB(1), strapB(-1)], acc: [...rings, ...buckles] };
  }));
  c.add('hips', c.mk('belt', () => ({ main: [T(lathe([[0.152, 0.04], [0.158, 0.04], [0.158, 0.075], [0.152, 0.075]], c.n(20)), [0, 0, 0], [0, 0, 0], [1, 1, 0.8])], acc: [T(box(0.05, 0.04, 0.012), [0, 0.058, 0.128])] })));
};
B.quiver = (c) => {
  const grp = c.mk('a', () => {
    const arrows = [], fl = [];
    for (let i = 0; i < 6; i++) {
      const x = (i % 3 - 1) * 0.022, z = (i < 3 ? 0.01 : -0.012), h = 0.24 + (i % 2) * 0.03;
      arrows.push(T(cyl(0.0035, 0.0035, 0.16, 4), [x, h - 0.05, z]));
      fl.push(T(box(0.002, 0.05, 0.018), [x, h + 0.02, z]), T(box(0.018, 0.05, 0.002), [x, h + 0.02, z]));
    }
    return {
      main: [T(cyl(0.05, 0.042, 0.42, c.n(12)), [0, 0, 0]), T(tor(0.05, 0.007, 4, c.n(12)), [0, 0.2, 0], [HALF, 0, 0])],
      acc: [T(tor(0.047, 0.006, 4, c.n(12)), [0, -0.12, 0], [HALF, 0, 0]), T(box(0.02, 0.3, 0.008), [0, 0, 0.048])],
      dark: arrows, white: fl,
    };
  });
  grp.position.set(0.06, 0.2, -0.2); grp.rotation.set(0.1, 0, -0.42);
  c.add('chest', hold(grp));
  c.add('chest', c.mk('strap', () => ({ dark: [sweep([torsoPt(0.7, 0.33, 0.016), torsoPt(0.2, 0.18, 0.022), torsoPt(-0.4, 0.04, 0.02), torsoPt(-1.2, -0.02, 0.016)], c.n(10), 4, () => 0.009)] })));
};
B.sheath_back = (c) => {
  const grp = c.mk('a', () => ({
    main: [T(box(0.06, 0.78, 0.028), [0, -0.1, 0]), T(cone(0.03, 0.06, 4), [0, -0.52, 0], [PI, PI / 4, 0], [1.4, 1, 0.6])],
    acc: [T(box(0.068, 0.05, 0.034), [0, 0.27, 0]), T(box(0.068, 0.03, 0.034), [0, -0.3, 0]), T(box(0.17, 0.03, 0.04), [0, 0.32, 0])],
    dark: [T(cyl(0.016, 0.018, 0.16, 8), [0, 0.42, 0]), T(sph(0.022, 8, 6), [0, 0.51, 0])],
    steel: [T(box(0.004, 0.6, 0.03), [0.031, -0.08, 0])],
  }));
  grp.position.set(0, 0.17, -0.19); grp.rotation.z = 0.62;
  c.add('chest', hold(grp));
  c.add('chest', c.mk('strap', () => ({ dark: [sweep([torsoPt(-0.75, 0.33, 0.016), torsoPt(-0.2, 0.18, 0.022), torsoPt(0.4, 0.04, 0.02), torsoPt(1.2, -0.02, 0.016)], c.n(10), 4, () => 0.009)] })));
};

// ===== wings / tails / back pieces =====
const WING_ROOT = [0.065, 0.24, -0.165];
function wingMount(c, grp) { evenMount(c, 'chest', grp, WING_ROOT); return grp; }
B.wings_bat = (c) => {
  const grp = c.mk('a2', () => {
    const bend = (x, y) => -0.16 * x * x - 0.03 * Math.abs(y);
    const P3 = (p) => [p[0], p[1], bend(p[0], p[1])];
    const wrist = [0.42, 0.3], elbow = [0.2, 0.2], root = [0, 0.02], bottom = [0.03, -0.3];
    const tips = [[0.95, 0.42], [0.9, 0.05], [0.72, -0.28], [0.42, -0.42]];
    // membrane: a fan of curved panels around the wrist; trailing edges between finger tips scallop inward and the skin billows
    const spokes = c.hi ? [...tips, bottom, root, elbow] : [...tips, bottom, elbow], sag = [0.3, 0.28, 0.26, 0.2, 0.04, 0, 0];
    const nu = c.hi ? 6 : c.lo ? 1 : 2, nv = c.hi ? 6 : 2, panels = [];
    for (let k = 0; k < spokes.length - 1; k++) {
      const A = spokes[k], Bp = spokes[k + 1], sg = sag[k], bil = k < 4 ? 0.03 : 0.012;
      panels.push(patch(nu, nv, (u, v) => {
        const ex = lerp(A[0], Bp[0], v), ey = lerp(A[1], Bp[1], v);
        const dx = ex - wrist[0], dy = ey - wrist[1], k2 = 1 - sg * Math.sin(PI * v);
        const x = wrist[0] + dx * u * k2, y = wrist[1] + dy * u * k2;
        return [x, y, bend(x, y) - bil * Math.sin(PI * u) * Math.sin(PI * v)];
      }, [0, 0, 1]));
    }
    // finger bones (tapered, slightly bowed) with knuckles, forearm and a hooked thumb claw
    const bones = [sweep([P3(root), P3(elbow), P3(wrist)], c.n(8), c.n(6), u => 0.02 - u * 0.008)];
    const knuckles = c.hi ? [T(sph(0.022, 8, 6), P3(wrist)), T(sph(0.016, 8, 6), P3(elbow))] : [];
    for (const tp of tips) {
      const mid = [lerp(wrist[0], tp[0], 0.5), lerp(wrist[1], tp[1], 0.5) + 0.025];
      bones.push(sweep([P3(wrist), P3(mid), P3(tp)], c.lo ? 3 : c.n(8), c.hi ? 5 : 4, u => 0.01 * (1 - u) + 0.0022));
      if (c.hi) knuckles.push(T(sph(0.009, 6, 4), P3(mid)));
    }
    const claws = [c.hi ? sweep([P3(wrist), [wrist[0] + 0.02, wrist[1] + 0.05, bend(wrist[0], wrist[1]) + 0.01], [wrist[0] + 0.0, wrist[1] + 0.085, bend(wrist[0], wrist[1]) + 0.03]], 5, 4, u => 0.011 * (1 - u) + 0.0015) : spike(P3(wrist), [0.2, 1, 0], 0.01, 0.05, 4),
      ...tips.slice(0, c.hi ? 2 : 1).map(tp => spike(P3(tp), [tp[0] - wrist[0], tp[1] - wrist[1], 0], 0.005, 0.035, 4))];
    return { mainD: panels, main2: [...bones, ...knuckles], white: claws };
  });
  wingMount(c, grp);
  flapper(c, grp, { speed: 2.1, amp: 0.2, baseY: 0.42, baseZ: 0.05, spread: 0.35, desync: 0 });
};
B.wings_crystal = (c) => {
  // crystal-FEATHER wing: a dark armoured arm with three overlapping rows of flat faceted crystal plates
  // (primaries at the tip, secondaries along the forearm, short coverts over the bone) instead of a radial spike burst.
  const grp = c.mk('f2', () => {
    const arm = [[0, 0, 0], [0.14, 0.15, -0.03], [0.32, 0.29, -0.07], [0.55, 0.39, -0.11], [0.76, 0.42, -0.14]];
    const curve = new THREE.CatmullRomCurve3(arm.map(p => new THREE.Vector3(p[0], p[1], p[2])));
    const at = (u) => curve.getPointAt(clamp(u, 0, 1));
    const Z = [0, 0.18, 0.98];
    /** flat faceted plate: base at p, pointing along dir, lying in the wing plane */
    const plate = (p, dir, L, W) => {
      const d = new THREE.Vector3(...dir).normalize(), z = new THREE.Vector3(...Z).normalize(), x = new THREE.Vector3().crossVectors(d, z).normalize(); z.crossVectors(x, d);
      return T(octa(1), [p.x + d.x * L * 0.5, p.y + d.y * L * 0.5, p.z + d.z * L * 0.5], basisQ([x.x, x.y, x.z], [d.x, d.y, d.z], [z.x, z.y, z.z]), [W, L * 0.5, W * 0.28]);
    };
    const crystalL = [], glow = [], tips = [];
    const NP = c.lo ? 4 : c.hi ? 8 : 6, NS = c.lo ? 4 : c.hi ? 7 : 5, NC = c.hi ? 7 : 0; // low/medium stay at the old spike-wing cost
    for (let i = 0; i < NP; i++) { // primaries fan from the hand, longest at the leading edge
      const f = i / (NP - 1), p = at(0.78 + f * 0.22), a = lerp(-0.25, -1.25, f), L = lerp(0.62, 0.38, f * f);
      const d = [Math.cos(a) * 0.9 + 0.25, Math.sin(a), -0.12];
      crystalL.push(plate(p, d, L, 0.068 - f * 0.014));
      if (c.lo ? i === 0 : c.hi ? i % 2 === 0 : i % 3 === 0) { const dn = new THREE.Vector3(...d).normalize(); glow.push(sweep([[p.x, p.y, p.z + 0.006], [p.x + dn.x * L * 0.8, p.y + dn.y * L * 0.8, p.z + dn.z * L * 0.8 + 0.006]], 3, 3, u => 0.0035 * (1 - u) + 0.001)); }
    }
    for (let i = 0; i < NS; i++) { // secondaries hang from the forearm, shorter toward the body
      const f = i / Math.max(1, NS - 1), p = at(lerp(0.74, 0.12, f)), L = lerp(0.42, 0.24, f), a = lerp(-1.3, -1.65, f);
      crystalL.push(plate(p, [Math.cos(a), Math.sin(a), -0.05], L, 0.062));
    }
    for (let i = 0; i < NC; i++) { // coverts: short plates over the bone (break up the row edges)
      const f = i / (NC - 1), p = at(lerp(0.85, 0.15, f)), a = lerp(-0.7, -1.5, f);
      tips.push(plate(new THREE.Vector3(p.x, p.y, p.z + 0.012), [Math.cos(a), Math.sin(a), -0.02], lerp(0.17, 0.12, f), 0.048));
    }
    const bone = sweep(arm, c.hi ? 14 : c.lo ? 5 : 6, c.hi ? 6 : 3, u => 0.024 * (1 - u * 0.75));
    const knuckles = !c.hi ? [] : [0.38, 0.78].map(u => T(sph(0.03, c.n(8, 5), 5), at(u).toArray()));
    return { crystal: [...crystalL, ...tips], glow, metal: [bone, ...knuckles, T(octa(0.045), [0.02, 0, 0], [0, 0, 0], [1.2, 1, 0.8])] };
  });
  wingMount(c, grp);
  flapper(c, grp, { speed: 1.4, amp: 0.1, baseY: 0.42, baseZ: 0.04, spread: 0.25 });
  const m = c.crystalMat();
  if (!c.rig._crystalPulse3) { c.rig._crystalPulse3 = true; c.tick((dt, t) => { if (!c.tinted()) m.emissiveIntensity = 0.5 + 0.3 * Math.sin(t * 1.9); }); }
};
B.wings_butterfly = (c) => {
  const main = new THREE.Color(c.mainHex), edge = new THREE.Color(c.accHex), dark = new THREE.Color('#141018'), spot = new THREE.Color(c.glowHex);
  const lobe = (a0, a1, Rf, nu, nv) => {
    const g = patch(nu, nv, (u, v) => { const a = lerp(a0, a1, u), r = Rf(a) * Math.pow(v, 0.9) + 0.01; return [Math.cos(a) * r, Math.sin(a) * r, -0.05 * r * r]; }, [0, 0, 1]);
    const P = g.attributes.position, col = new Float32Array(P.count * 3);
    for (let i = 0; i < P.count; i++) {
      const x = P.getX(i), y = P.getY(i), r = Math.hypot(x, y), a = Math.atan2(y, x), R = Rf(a), k = r / Math.max(0.01, R);
      const cc = main.clone().lerp(edge, clamp((k - 0.55) / 0.35, 0, 1));
      if (k > 0.9) cc.lerp(dark, 0.75);
      const vein = Math.abs(Math.sin((a - a0) / (a1 - a0) * PI * 5)); if (vein < 0.12 && k > 0.15) cc.lerp(dark, 0.6);
      const ex = Math.cos((a0 + a1) / 2) * R * 0.62, ey = Math.sin((a0 + a1) / 2) * R * 0.62, d = Math.hypot(x - ex, y - ey) / (R * 0.16);
      if (d < 1) cc.lerp(d < 0.5 ? spot : dark, d < 0.5 ? 0.9 : 0.7);
      col[i * 3] = cc.r; col[i * 3 + 1] = cc.g; col[i * 3 + 2] = cc.b;
    }
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    return g;
  };
  const geoW = (() => {
    const nu = c.n(14, 6), nv = c.n(7, 4);
    const up = lobe(-0.05, 1.45, a => 0.62 * (0.55 + 0.45 * Math.sin((a + 0.05) / 1.5 * PI)) * (1 + 0.15 * Math.cos(a * 3)), nu, nv);
    const lo = lobe(-1.5, -0.1, a => 0.46 * (0.5 + 0.5 * Math.sin((a + 1.5) / 1.4 * PI)) * (1 + 0.25 * Math.max(0, -Math.sin(a * 2.2))), nu, nv);
    const g = mergeGeometries([up, lo], false); up.dispose(); lo.dispose(); g.computeBoundingSphere(); return g;
  })();
  const wm = new THREE.MeshStandardMaterial({ color: '#ffffff', vertexColors: true, side: THREE.DoubleSide, transparent: true, opacity: 0.9, depthWrite: true, metalness: 0.1, roughness: 0.45,
    emissive: new THREE.Color(c.glowHex), emissiveIntensity: 0.18 });
  regOwn(c, wm);
  const wing = c.mesh(geoW, wm);
  const grp = new THREE.Group(); grp.add(wing);
  grp.add(c.mk('vein', () => ({ dark: [sweep([[0, 0, 0], [0.25, 0.2, -0.01], [0.45, 0.5, -0.03]], 6, 3, () => 0.004)] })));
  wingMount(c, grp);
  const ph = c.side === 'R' ? 0 : 0;
  c.tick((dt, t) => { const s = Math.sin(t * 3.4 + ph); grp.rotation.y = 0.55 + s * 0.38; grp.rotation.z = 0.08 + Math.sin(t * 3.4 + ph + 0.6) * 0.06; if (!c.tinted()) wm.emissiveIntensity = 0.15 + 0.1 * Math.sin(t * 2); });
};
B.wings_mech2 = (c) => {
  const grp = c.mk('a', () => ({
    metal: [T(cyl(0.045, 0.045, 0.07, c.n(12)), [0, 0, 0], [HALF, 0, 0]), T(box(0.2, 0.04, 0.04), [0.1, 0.02, -0.01], [0, 0, 0.45])],
    dark: [T(cyl(0.028, 0.04, 0.08, c.n(10), true), [0.0, -0.06, -0.03], [0, 0, 0])],
    glow: [T(tor(0.03, 0.005, 4, 10), [0.0, -0.1, -0.03], [HALF, 0, 0])],
  }));
  const blades = [];
  const elbow = new THREE.Group(); elbow.position.set(0.19, 0.11, -0.01); grp.add(elbow);
  for (let i = 0; i < 5; i++) {
    const L = 0.5 + 0.12 * Math.sin(i * 1.1 + 0.5);
    const b = c.mk('blade' + i, () => {
      const sh = poly([[0, -0.035], [L * 0.8, -0.03], [L, 0.0], [L * 0.86, 0.04], [0.02, 0.04]]);
      return { main: [T(ext(sh, 0.014, 0.004, 2))], glow: [T(box(L * 0.62, 0.007, 0.018), [L * 0.42, 0.004, 0.0])], acc: [T(cyl(0.018, 0.018, 0.022, 8), [0, 0, 0], [HALF, 0, 0])] };
    });
    b.position.z = -0.016 * i; b.userData.a0 = 1.15 - i * 0.36; b.rotation.y = 0.1 + i * 0.06; // upward fan, trailing blades swept back
    elbow.add(b); blades.push(b);
  }
  const fm = c.own({ color: c.glowHex, additive: true, opacity: 0.75, intensity: 2.4 });
  const flame = c.mesh(G('wings_mech2:flame', () => { const g = cone(0.026, 0.2, 8); g.rotateX(PI); g.translate(0, -0.1, 0); return g; }), fm);
  flame.position.set(0, -0.1, -0.03); grp.add(flame);
  wingMount(c, grp);
  grp.rotation.y = 0.35;
  const track = tracker(c.rig); let open = 0;
  c.tick((dt, t) => {
    const m = track(dt); const air = clamp(Math.abs(m.up) * 0.25 + Math.abs(m.fwd) * 0.05, 0, 1); open += (air - open) * Math.min(1, dt * 2.5);
    const spread = 0.75 + 0.25 * open + 0.06 * Math.sin(t * 1.3);
    for (let i = 0; i < blades.length; i++) { const b = blades[i]; b.rotation.z = b.userData.a0 * spread + Math.sin(t * 1.3 + i * 0.4) * 0.025; }
    elbow.rotation.z = 0.2 + 0.2 * open + Math.sin(t * 1.1) * 0.04; grp.rotation.y = 0.35 - 0.15 * open;
    flame.scale.set(1, 0.4 + open * 1.1 + 0.2 * Math.sin(t * 37), 1); fm.opacity = 0.5 + 0.25 * Math.sin(t * 29);
  });
};
B.tail_scorpion = (c) => {
  const N = c.lo ? 7 : 10;
  const ch = chainOf(c, {
    n: N, len: 0.095, r0: 0.05, r1: 0.022, seg: 10, mat: c.mat('main'), key: 'sc', ring: true,
    bend: i => (i === 0 ? -0.35 : 0.36), piece: (i, r0) => [T(sph(r0 * 1.05, c.n(8), 5, 0, TAU, 0, HALF), [0, r0 * 0.25, -0.05], [-0.15, 0, 0], [1, 0.55, 1.2])],
  });
  const st = c.mk('stinger', () => ({
    main: [T(sph(0.04, c.n(10), 8), [0, 0, -0.04], [0, 0, 0], [1, 0.9, 1.3])],
    acc: [sweep([[0, 0, -0.07], [0, -0.03, -0.11], [0, -0.08, -0.12], [0, -0.115, -0.09]], c.n(8), 5, u => 0.014 * (1 - u) + 0.001)],
    pglow: [T(sph(0.022, 8, 6), [0, -0.005, -0.05], [0, 0, 0], [1.5, 1.2, 1.5])],
  }));
  ch.tip.add(st);
  evenMount(c, 'hips', ch.top, [0, -0.02, -0.11], 'y');
  const gm = c.mat('pglow');
  const track = tracker(c.rig);
  c.tick((dt, t) => {
    const m = track(dt), lift = clamp(m.fwd * 0.03, -0.1, 0.3);
    for (let i = 0; i < ch.segs.length; i++) { const s = ch.segs[i]; s.rotation.x = s.userData.bx + Math.sin(t * 1.6 - i * 0.5) * 0.035 + (i === 0 ? -lift : 0); s.rotation.y = Math.sin(t * 1.1 - i * 0.45) * 0.07; }
    if (!c.tinted()) gm.emissiveIntensity = 1.8 + Math.sin(t * 4) * 0.8;
  });
};
B.tail_crystal = (c) => {
  const N = c.lo ? 6 : 9;
  const ch = chainOf(c, {
    n: N, len: 0.1, r0: 0.04, r1: 0.012, seg: 8, mat: c.mat('main2'), key: 'cr', bend: i => (i === 0 ? -0.85 : 0.14),
  });
  const cm = c.crystalMat();
  ch.segs.forEach((s, i) => {
    const sz = 1 - i / N * 0.6;
    const g = c.mk('cr' + (i % 3), () => ({ crystal: [crystal([0, 0.03, -0.05], [0, 1, -0.3], 0.07, 0.018), crystal([0.03, 0.01, -0.05], [1, 0.6, -0.2], 0.05, 0.014), crystal([-0.03, 0.01, -0.05], [-1, 0.6, -0.2], 0.05, 0.014)] }));
    g.scale.setScalar(sz); s.add(g);
  });
  ch.tip.add(c.mk('tip', () => ({ crystal: [crystal([0, 0, -0.03], [0, 0.1, -1], 0.1, 0.028)] })));
  evenMount(c, 'hips', ch.top, [0, -0.02, -0.1], 'y');
  const track = tracker(c.rig);
  c.tick((dt, t) => { const m = track(dt); const lift = clamp(m.fwd * 0.04, -0.2, 0.5); for (let i = 0; i < ch.segs.length; i++) { const s = ch.segs[i]; s.rotation.y = Math.sin(t * 2.2 - i * 0.6) * 0.11 * (1 + i * 0.1); s.rotation.x = s.userData.bx + Math.sin(t * 1.5 - i * 0.5) * 0.04 + (i === 0 ? lift : 0); } if (!c.tinted()) cm.emissiveIntensity = 0.5 + 0.25 * Math.sin(t * 2.6); });
};
B.back_ring = (c) => {
  const ring = c.mk('a', () => {
    const orn = [];
    for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; orn.push(i % 3 === 0 ? T(octa(0.03), [Math.cos(a) * 0.4, Math.sin(a) * 0.4, 0], [0, 0, a], [1, 1.6, 0.6]) : T(sph(0.014, 6, 4), [Math.cos(a) * 0.4, Math.sin(a) * 0.4, 0])); }
    return { main: [T(tor(0.4, 0.014, 6, c.n(48))), T(tor(0.33, 0.005, 4, c.n(40)))], pglow: orn };
  });
  const inner = c.mk('b', () => ({ acc: Array.from({ length: 6 }, (_, i) => T(box(0.012, 0.09, 0.006), [Math.cos(i / 6 * TAU) * 0.29, Math.sin(i / 6 * TAU) * 0.29, 0], [0, 0, i / 6 * TAU - HALF])).concat([T(tor(0.27, 0.004, 3, c.n(36)))]) }));
  const g = new THREE.Group(); g.add(ring, inner);
  evenMount(c, 'chest', g, [0, 0.24, -0.3]);
  const gm = c.mat('pglow');
  c.tick((dt, t) => { ring.rotation.z = t * 0.35; inner.rotation.z = -t * 0.6; g.position.y = Math.sin(t * 1.4) * 0.015; if (!c.tinted()) gm.emissiveIntensity = 1.8 + Math.sin(t * 2.2) * 0.6; });
};
B.back_portal = (c) => {
  const g = new THREE.Group();
  const disc = c.mesh(G('back_portal:disc', () => new THREE.CircleGeometry(0.34, 32)), c.mat('voidm'));
  const spiralG = G('back_portal:spiral:' + QK[c.q], () => {
    const arms = [];
    for (let k = 0; k < 4; k++) { const pts = []; for (let i = 0; i <= 18; i++) { const u = i / 18, a = k / 4 * TAU + u * 4.2, r = 0.34 * (1 - u * 0.95); pts.push([Math.cos(a) * r, Math.sin(a) * r, 0.004 + u * 0.01]); } arms.push(sweep(pts, c.n(24), 3, u => 0.016 * (1 - u) + 0.003)); }
    return merge(arms);
  });
  const sm = fxMat(c, c.mainHex, { opacity: 0.85 }), sm2 = fxMat(c, shadeHex(c.mainHex, 0.45), { opacity: 0.55 });
  const s1 = c.mesh(spiralG, sm), s2 = c.mesh(spiralG, sm2); s2.scale.setScalar(0.72); s2.position.z = 0.01;
  const rim = c.mk('rim', () => ({ pmain: [T(tor(0.35, 0.016, 6, c.n(40)))], acc: Array.from({ length: 8 }, (_, i) => T(box(0.03, 0.05, 0.02), [Math.cos(i / 8 * TAU) * 0.37, Math.sin(i / 8 * TAU) * 0.37, 0], [0, 0, i / 8 * TAU - HALF])) }));
  const core = c.mesh(G('back_portal:core', () => new THREE.CircleGeometry(0.08, 16)), fxMat(c, '#ffffff', { opacity: 0.5 })); core.position.z = 0.02;
  const pf = pfield(c, 36, (i, t, S, j, o) => { const life = fract(t * (0.35 + S[j] * 0.3) + S[j + 1]); const a = S[j + 2] * TAU + life * 3; const r = 0.42 * (1 - life); o[0] = Math.cos(a) * r; o[1] = Math.sin(a) * r; o[2] = 0.03; return Math.sin(life * PI); }, { size: 0.035, seed: 61 });
  g.add(disc, s1, s2, rim, core, pf.pts);
  evenMount(c, 'chest', g, [0, 0.22, -0.32]);
  const rm = c.mat('pmain');
  c.tick((dt, t) => { s1.rotation.z = -t * 1.1; s2.rotation.z = -t * 1.9 + 1; sm.opacity = 0.7 + 0.2 * Math.sin(t * 3); core.scale.setScalar(1 + 0.25 * Math.sin(t * 4.3)); pf.update(t); if (!c.tinted()) rm.emissiveIntensity = 1.6 + 0.6 * Math.sin(t * 2.7); });
};
B.spikes_back = (c) => {
  c.add('chest', c.mk('a', () => {
    const list = [];
    for (let i = 0; i < 6; i++) { const y = 0.33 - i * 0.065, p = torsoPt(PI, y, -0.004); list.push(spike(p, [0, 0.55, -1], 0.022 - i * 0.002, 0.11 - i * 0.008, c.n(6, 4))); }
    for (const s of [1, -1]) for (let i = 0; i < 3; i++) { const y = 0.28 - i * 0.06, p = torsoPt(PI + s * 0.55, y, -0.004); list.push(spike(p, [s * 0.5, 0.45, -1], 0.016, 0.08 - i * 0.012, c.n(5, 4))); }
    return { main: list };
  }));
  c.add('hips', c.mk('low', () => ({ main: [0, 1].map(i => spike([0, 0.06 - i * 0.05, -0.115], [0, 0.4, -1], 0.016, 0.07, 5)) })));
};
B.tabard = (c) => {
  c.add('chest', c.mk('top', () => ({
    mainD: [patch(c.n(8, 4), 6, (u, v) => { const xn = u * 2 - 1; return torsoPt(xn * 0.55, lerp(0.0, 0.31, v), 0.026); }, [0, 0.15, 0]),
      patch(c.n(8, 4), 6, (u, v) => { const xn = u * 2 - 1; return torsoPt(PI + xn * 0.55, lerp(0.02, 0.31, v), 0.026); }, [0, 0.15, 0])],
    aglow: [T(new THREE.ShapeGeometry(poly([[0, 0.05], [0.035, 0], [0, -0.05], [-0.035, 0]])), [0, 0.18, torsoPt(0, 0.18, 0.03)[2]]), T(tor(0.045, 0.004, 3, 16), [0, 0.18, torsoPt(0, 0.18, 0.03)[2]])],
  })));
  const fr = addCloth(c, 'hips', [0, 0.05, 0.135], { w: 0.2, h: 0.5, cols: 4, rows: 7, flare: f => 1 + 0.15 * f, wrap: -0.02, lift: -0.4, wave: 0.03, theta0: 0.0 }, [c.mat('mainD')]);
  fr.rotation.y = PI;
  addCloth(c, 'hips', [0, 0.05, -0.125], { w: 0.2, h: 0.52, cols: 4, rows: 7, flare: f => 1 + 0.15 * f, wrap: 0.02, lift: 0.7, wave: 0.04, theta0: 0.02 }, [c.mat('mainD')]);
  c.add('hips', c.mk('belt', () => ({ acc: [T(lathe([[0.152, 0.03], [0.16, 0.03], [0.16, 0.07], [0.152, 0.07]], c.n(20)), [0, 0, 0], [0, 0, 0], [1, 1, 0.8])] })));
};
B.scarf_long = (c) => {
  c.add('chest', c.mk('a', () => ({ main: [T(tor(0.07, 0.03, c.n(7, 4), c.n(18)), [0, 0.33, -0.005], [HALF + 0.12, 0, 0], [1, 1.1, 1]), T(tor(0.062, 0.022, 5, c.n(16)), [0, 0.355, 0.0], [HALF + 0.2, 0, 0.3], [1, 1.1, 1]), T(sph(0.034, 8, 6), [0.025, 0.3, -0.09])] })));
  const m = c.mat('mainD');
  addCloth(c, 'chest', [0.02, 0.3, -0.095], { w: 0.085, h: 0.95, cols: 2, rows: 12, wrap: 0, lift: 1.8, wave: 0.18, theta0: 0.3, swayX: 0.5 }, [m]);
  addCloth(c, 'chest', [0.065, 0.3, -0.085], { w: 0.075, h: 0.8, cols: 2, rows: 11, wrap: 0, lift: 2.0, wave: 0.22, theta0: 0.38, swayX: 0.55 }, [m]);
};
B.tubes_back = (c) => {
  const unitZ = torsoPt(PI, 0.2, 0)[2];
  const curves = [
    [[0.06, 0.28, unitZ - 0.06], [0.14, 0.36, unitZ - 0.02], [0.2, 0.33, -0.04], [0.235, 0.3, 0.02]],
    [[-0.06, 0.28, unitZ - 0.06], [-0.14, 0.36, unitZ - 0.02], [-0.2, 0.33, -0.04], [-0.235, 0.3, 0.02]],
    [[0.05, 0.08, unitZ - 0.06], [0.12, 0.02, unitZ - 0.04], [0.16, -0.02, -0.06], [0.15, -0.03, 0.02]],
    [[-0.05, 0.08, unitZ - 0.06], [-0.12, 0.02, unitZ - 0.04], [-0.16, -0.02, -0.06], [-0.15, -0.03, 0.02]],
  ].map(p => new THREE.CatmullRomCurve3(p.map(q => new THREE.Vector3(q[0], q[1], q[2]))));
  c.add('chest', c.mk('a', () => ({
    main: [T(box(0.2, 0.26, 0.08), [0, 0.18, unitZ - 0.04])],
    dark: curves.map(cv => sweep(cv, c.n(16), c.n(6, 4), () => 0.014)),
    glass: [0, 1, 2].map(i => T(cyl(0.022, 0.022, 0.2, c.n(10)), [-0.06 + i * 0.06, 0.18, unitZ - 0.09])),
    acc: curves.map(cv => { const p = cv.getPoint(1); return T(cyl(0.02, 0.02, 0.025, 8), [p.x, p.y, p.z], [HALF, 0, 0]); }),
  })));
  const im = inst(c, G('tubes_back:blob', () => sph(0.016, 6, 4)), c.own({ color: c.glowHex, intensity: 2.6 }), 12, 4);
  const per = Math.max(1, Math.floor(im.count / curves.length));
  const tmp = new THREE.Vector3();
  const grp = new THREE.Group(); grp.add(im); c.add('chest', grp);
  c.tick((dt, t) => {
    for (let i = 0; i < im.count; i++) {
      const cv = curves[Math.floor(i / per) % curves.length], u = fract(t * 0.45 + (i % per) / per + Math.floor(i / per) * 0.17);
      cv.getPointAt(u, tmp); const s = 0.8 + 0.4 * Math.sin(u * PI);
      setI(im, i, tmp.x, tmp.y, tmp.z, 0, 0, 0, s);
    }
    im.instanceMatrix.needsUpdate = true;
  });
};

// ===== arms / legs (fore: elbow → wrist along −Y 0.27; hand: wrist origin, knuckles ≈ y −0.09; foot: ankle origin, sole y −0.075) =====
B.claws_energy = (c) => {
  const grp = c.mk('a', () => ({ acc: [T(box(0.03, 0.03, 0.07), [0.012, -0.085, 0.004]), ...[0.024, 0, -0.024].map(z => T(cyl(0.006, 0.008, 0.02, 6), [0.016, -0.1, z]))] }));
  const bladeG = G('claws_energy:blade', () => { const s = new THREE.Shape(); s.moveTo(0, -0.006); s.quadraticCurveTo(0.12, -0.01, 0.24, 0.03); s.quadraticCurveTo(0.12, 0.012, 0, 0.006); s.closePath(); const g = ext(s, 0.003, 0.0015, 6); g.rotateZ(-HALF); g.rotateY(-HALF); return g; });
  const m = c.own({ color: c.mainHex, additive: true, opacity: 0.9, intensity: 2.6 });
  const core = c.own({ color: '#ffffff', additive: true, opacity: 0.6, intensity: 2 });
  const blades = [0.024, 0, -0.024].map((z, i) => { const b = new THREE.Group(); b.position.set(0.016, -0.105, z); b.rotation.x = 0.18 - i * 0.02; b.add(c.mesh(bladeG, m)); const in2 = c.mesh(bladeG, core); in2.scale.set(0.5, 0.92, 0.5); b.add(in2); grp.add(b); return b; });
  c.add('hand', grp);
  const ph = c.side === 'R' ? 1.7 : 0;
  c.tick((dt, t) => { const f = 0.75 + 0.15 * Math.sin(t * 23 + ph) + 0.1 * Math.sin(t * 37); m.opacity = f; for (let i = 0; i < blades.length; i++) { const b = blades[i]; b.scale.y = 0.94 + 0.08 * Math.sin(t * 17 + i * 2 + ph); } });
};
B.arm_shield = (c) => {
  const S = c.side || 'L';
  const sh = c.mk('a', () => {
    const s = new THREE.Shape(); s.absellipse(0, 0, 0.13, 0.2, 0, TAU, false, 0);
    const face = T(ext(s, 0.018, 0.008, c.n(20)), [0, 0, 0]);
    const inner = new THREE.Shape(); inner.absellipse(0, 0, 0.1, 0.165, 0, TAU, false, 0);
    return {
      main: [face], acc: [T(ext(inner, 0.006, 0.002, c.n(18)), [0, 0, 0.012]), T(sph(0.04, c.n(10), 6, 0, TAU, 0, HALF), [0, 0, 0.016], [HALF, 0, 0], [1, 0.45, 1])],
      glow: [T(box(0.008, 0.26, 0.004), [0, 0, 0.017]), T(box(0.16, 0.008, 0.004), [0, 0.05, 0.017])],
      dark: [T(box(0.05, 0.03, 0.04), [0, 0.06, -0.026]), T(box(0.05, 0.03, 0.04), [0, -0.06, -0.026])],
    };
  });
  sh.position.set(0.085, -0.15, 0.01); sh.rotation.set(0, HALF, 0);
  rigidIn(c, c.add('fore', hold(sh)), sh, 0.45);
  c.rig.weaponGroups = c.rig.weaponGroups || {}; c.rig.weaponGroups[S] = sh;
};
B.arm_drill = (c) => {
  const S = c.side || 'R';
  const base = c.mk('a', () => ({
    main: [T(cyl(0.062, 0.056, 0.17, c.n(14)), [0, -0.2, 0])], acc: [T(tor(0.06, 0.009, 4, c.n(14)), [0, -0.12, 0], [HALF, 0, 0]), T(cyl(0.05, 0.058, 0.04, c.n(14)), [0, -0.3, 0])],
    dark: [T(box(0.014, 0.1, 0.03), [0.06, -0.2, 0])], glow: [T(tor(0.05, 0.004, 4, c.n(14)), [0, -0.32, 0], [HALF, 0, 0])],
  }));
  const bit = c.mk('bit', () => {
    const pts = []; for (let i = 0; i <= 40; i++) { const u = i / 40, a = u * TAU * 4, r = 0.048 * (1 - u) + 0.004; pts.push([Math.cos(a) * r, -u * 0.27, Math.sin(a) * r]); }
    return { steel: [T(cone(0.046, 0.28, c.n(14)), [0, -0.14, 0], [PI, 0, 0])], metal: [sweep(pts, c.n(60), 3, u => 0.007 * (1 - u) + 0.002)] };
  });
  bit.position.y = -0.32; base.add(bit);
  c.add('fore', base);
  hideHand(c);
  c.rig.weaponGroups = c.rig.weaponGroups || {}; c.rig.weaponGroups[S] = base;
  c.rig.muzzles = c.rig.muzzles || {}; const mz = new THREE.Object3D(); mz.name = 'muzzle' + S; mz.position.y = -0.6; base.add(mz); c.rig.muzzles[S] = mz;
  let spin = 0; const track = tracker(c.rig);
  c.tick((dt, t) => { const m = track(dt); spin += dt * (9 + clamp(Math.abs(m.fwd), 0, 6) * 3); bit.rotation.y = spin; });
};
B.gauntlet_big = (c) => {
  c.add('fore', c.mk('a', () => ({
    main: [lathe([[0.06, -0.02], [0.074, -0.04], [0.086, -0.15], [0.094, -0.24], [0.085, -0.285], [0.07, -0.29]], c.n(16))],
    acc: [T(tor(0.088, 0.011, 4, c.n(16)), [0, -0.1, 0], [HALF, 0, 0]), T(tor(0.095, 0.012, 4, c.n(16)), [0, -0.22, 0], [HALF, 0, 0]), spike([0.09, -0.17, 0], [1, 0.5, 0], 0.018, 0.07, 4), spike([0.088, -0.25, 0.03], [1, 0.3, 0.3], 0.014, 0.05, 4)],
    glow: [T(box(0.012, 0.1, 0.006), [0, -0.17, 0.088])],
  })));
  c.add('hand', c.mk('fist', () => {
    const kn = [0.03, 0.01, -0.01, -0.03].map((z, i) => T(sph(0.024, c.n(8), 6), [0.0, -0.125, z * 1.2], [0, 0, 0], [1.1, 1, 0.9]));
    return {
      main: [T(sph(1, c.n(14), c.n(10)), [0, -0.075, 0.004], [0, 0, 0], [0.058, 0.07, 0.068]), T(sph(0.03, c.n(8), 6), [-0.045, -0.06, 0.05], [0.3, 0, 0], [1, 1.4, 1])],
      acc: kn, metal: [T(box(0.07, 0.018, 0.12), [0.03, -0.11, 0])],
    };
  }));
  hideHand(c);
};
B.bracers_rune = (c) => {
  c.add('fore', c.mk('a', () => {
    const R = rng(c.side === 'R' ? 81 : 80), runes = [];
    for (let i = 0; i < 4; i++) { const a = -0.9 + i * 0.6, r = 0.059; runes.push(...xf(runeGlyph(R, 0.035, 0.004, 0.003), [Math.sin(a) * r, -0.18, Math.cos(a) * r], [0, a, 0])); }
    return {
      main: [lathe([[0.046, -0.255], [0.057, -0.25], [0.059, -0.11], [0.05, -0.1], [0.046, -0.255]], c.n(14))],
      acc: [T(tor(0.058, 0.006, 4, c.n(14)), [0, -0.245, 0], [HALF, 0, 0]), T(tor(0.058, 0.006, 4, c.n(14)), [0, -0.115, 0], [HALF, 0, 0])],
      pglow: runes,
    };
  }));
  const m = c.mat('pglow'), ph = c.side === 'R' ? 2 : 0;
  c.tick((dt, t) => { if (!c.tinted()) m.emissiveIntensity = 1.3 + 1.0 * (0.5 + 0.5 * Math.sin(t * 2.2 + ph)); });
};
B.leg_armor = (c) => {
  c.add('thigh', c.mk('a', () => ({
    mainD: [T(cyl(0.098, 0.086, 0.3, c.n(12), true, -1.3, 2.6), [0, -0.2, 0])],
    acc: [T(box(0.012, 0.26, 0.014), [0, -0.2, 0.097]), T(tor(0.097, 0.007, 3, c.n(12), 2.6), [0, -0.06, 0], [HALF, 0, HALF - 1.3])],
  })));
  c.add('shin', c.mk('b', () => ({
    mainD: [T(cyl(0.078, 0.06, 0.34, c.n(12), true, -1.35, 2.7), [0, -0.22, 0])],
    main: [T(sph(0.058, c.n(10), 7, 0, TAU, 0, HALF), [0, 0.0, 0.045], [HALF, 0, 0], [1.1, 1, 1.2]), T(cone(0.04, 0.06, 4), [0, 0.06, 0.07], [0.3, PI / 4, 0], [1, 1, 0.4])],
    acc: [T(box(0.012, 0.3, 0.014), [0, -0.22, 0.077]), T(tor(0.06, 0.007, 3, c.n(12)), [0, -0.38, 0], [HALF, 0, 0])],
  })));
};
B.boots_wing = (c) => {
  const b = c.mk('a', () => bootShell(QF[c.q]));
  const wing = c.mk('wing', () => {
    const list = []; for (let i = 0; i < 4; i++) list.push(T(ext(leafShape(0.09 + i * 0.015, 0.014, 0.35), 0.004, 0.0015, 4), [0, -i * 0.012, -i * 0.012], [0, 0, 0.55 - i * 0.22]));
    return { paglow: list };
  });
  const wp = new THREE.Group(); wp.position.set(0.06, 0.02, -0.03); wp.rotation.y = -0.6; wp.add(wing);
  b.add(wp);
  c.add('foot', b);
  const ph = c.side === 'R' ? 1.1 : 0;
  c.tick((dt, t) => { wing.rotation.y = Math.sin(t * 6 + ph) * 0.35; wing.rotation.z = Math.sin(t * 6 + ph + 1) * 0.1; });
};
B.boots_spike = (c) => {
  c.add('foot', c.mk('a', () => {
    const sh = bootShell(QF[c.q]);
    return { ...sh, acc: [spike([0, -0.03, 0.19], [0, 0.15, 1], 0.02, 0.07, 5), spike([0, -0.02, -0.08], [0, 0.2, -1], 0.018, 0.06, 5), spike([0.06, 0.04, -0.01], [1, 0.3, 0], 0.012, 0.045, 4), spike([-0.06, 0.04, -0.01], [-1, 0.3, 0], 0.012, 0.045, 4)] };
  }));
  c.add('shin', c.mk('b', () => ({ main: [T(cyl(0.072, 0.062, 0.18, c.n(10), true, -1.2, 2.4), [0, -0.33, 0])], acc: [0, 1, 2].map(i => spike([0, -0.26 - i * 0.05, 0.07], [0, 0.4, 1], 0.012, 0.045, 4)) })));
};
B.roller_boots = (c) => {
  const b = c.mk('a', () => {
    const sh = bootShell(QF[c.q]);
    return { ...sh, metal: [T(box(0.03, 0.03, 0.26), [0, -0.07, 0.05])], acc: [T(box(0.12, 0.016, 0.1), [0, 0.06, 0.0])] };
  });
  const wg = G('roller_boots:wheel:' + QK[c.q], () => T(cyl(0.024, 0.024, 0.02, c.n(14)), [0, 0, 0], [0, 0, HALF]));
  const wm = c.mat('glow'), hub = c.mat('dark');
  const wheels = [-0.04, 0.03, 0.1, 0.17].map(z => { const w = new THREE.Group(); w.position.set(0, -0.078, z); w.add(c.mesh(wg, z === 0.03 || z === 0.1 ? wm : hub)); b.add(w); return w; });
  c.add('foot', b);
  const track = tracker(c.rig); let rot = 0;
  c.tick((dt, t) => { const m = track(dt); rot += dt * clamp(m.fwd, -12, 12) / 0.024; for (const w of wheels) w.rotation.x = rot; });
};
B.tentacle_arms = (c) => {
  const N = c.lo ? 7 : 11;
  const ch = chainOf(c, {
    n: N, len: 0.075, r0: 0.04, r1: 0.008, seg: 8, mat: c.mat('main'), key: 'ta', bend: i => (i === 0 ? -0.5 : 0.12),
    piece: (i, r0) => (i % 2 ? [] : [T(sph(r0 * 0.35, 5, 4), [0, -r0 * 0.85, -0.035], [0, 0, 0], [1, 0.5, 1])]),
  });
  const p = torsoPt(PI - 0.45, 0.22, 0);
  ch.top.position.set(p[0], p[1], p[2]); ch.top.rotation.y = -0.65;
  c.add('chest', ch.top);
  const ph = c.side === 'R' ? 2.3 : 0;
  c.tick((dt, t) => { for (let i = 0; i < ch.segs.length; i++) { const s = ch.segs[i]; s.rotation.x = s.userData.bx + Math.sin(t * 1.5 - i * 0.45 + ph) * 0.14; s.rotation.y = Math.sin(t * 1.1 - i * 0.35 + ph) * 0.16; } });
};

// ===== held weapons (weapon node: grip at origin, +Z forward with the arm down; vertical poles run along +Y) =====
B.hammer = (c) => {
  const grp = c.mk('a', () => {
    const n = c.n(10, 6);
    return {
      dark: [rodZ(0.019, 0.022, 0.78, 0.22, n)],
      main: [T(box(0.12, 0.2, 0.13), [0, 0, 0.63]), T(cyl(0.078, 0.078, 0.06, 8), [0, 0.12, 0.63], [0, PI / 8, 0]), T(cyl(0.078, 0.078, 0.06, 8), [0, -0.12, 0.63], [0, PI / 8, 0])],
      acc: [T(box(0.13, 0.025, 0.14), [0, 0.06, 0.63]), T(box(0.13, 0.025, 0.14), [0, -0.06, 0.63]), spike([0, 0, 0.695], [0, 0, 1], 0.025, 0.09, 4), rodZ(0.028, 0.028, 0.06, 0.53, n), T(sph(0.028, 8, 6), [0, 0, -0.18])],
      pglow: [T(box(0.006, 0.12, 0.132), [0.062, 0, 0.63]), T(box(0.006, 0.12, 0.132), [-0.062, 0, 0.63])],
    };
  });
  weapon(c, grp, -0.2);
  const gm = c.mat('pglow');
  c.tick((dt, t) => { if (!c.tinted()) gm.emissiveIntensity = 1.6 + 0.7 * Math.sin(t * 2.4); });
};
B.mace = (c) => weapon(c, c.mk('a', () => {
  const fl = [];
  for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; fl.push(T(box(0.012, 0.1, 0.07), [Math.cos(a) * 0.055, Math.sin(a) * 0.055, 0.47], [0, 0, a - HALF])); }
  return {
    dark: [rodZ(0.017, 0.02, 0.52, 0.13, c.n(8, 5))], main: [T(sph(0.05, c.n(12), c.n(8)), [0, 0, 0.47])], steel: fl,
    acc: [spike([0, 0, 0.52], [0, 0, 1], 0.02, 0.07, 5), rodZ(0.026, 0.026, 0.04, 0.38, 8), T(sph(0.024, 8, 6), [0, 0, -0.13])],
  };
}), -0.2);
B.halberd = (c) => weapon(c, c.mk('a', () => {
  const ax = new THREE.Shape(); ax.moveTo(0, 0.02); ax.lineTo(0.0, 0.2); ax.quadraticCurveTo(0.12, 0.25, 0.2, 0.17); ax.quadraticCurveTo(0.11, 0.1, 0.17, 0.02); ax.closePath();
  return {
    dark: [rodZ(0.017, 0.018, 1.75, 0.35, c.n(8, 5))],
    steel: [T(ext(ax, 0.01, 0.003, c.n(8, 4)), [0, 0, 1.0], basisQ([0, 1, 0], [0, 0, 1], [1, 0, 0])), spike([0, -0.03, 1.08], [0, -1, 0.35], 0.012, 0.13, 4),
      along(ext(bladeShape(0.3, 0.03, 0.1, 0.02), 0.01, 0.003), 1.14)],
    main: [rodZ(0.024, 0.024, 0.16, 1.07, 8), T(tor(0.024, 0.006, 4, 10), [0, 0, 0.98])], acc: [rodZ(0.022, 0.02, 0.06, -0.52, 8)],
  };
}), -0.15);
B.trident = (c) => weapon(c, c.mk('a', () => {
  const prong = (s) => sweep([[0, 0, 1.06], [0, s * 0.08, 1.1], [0, s * 0.085, 1.22], [0, s * 0.075, 1.32]], c.n(8), 5, u => 0.01 * (1 - u * 0.5));
  return {
    dark: [rodZ(0.016, 0.018, 1.6, 0.28, c.n(8, 5))],
    steel: [prong(1), prong(-1), rodZ(0.011, 0.011, 0.36, 1.2, 6), spike([0, 0, 1.37], [0, 0, 1], 0.014, 0.08, 4), spike([0, 0.075, 1.32], [0, 0.1, 1], 0.012, 0.06, 4), spike([0, -0.075, 1.32], [0, -0.1, 1], 0.012, 0.06, 4),
      spike([0, 0.02, 1.3], [0, -1, -1], 0.006, 0.03, 3), spike([0, -0.02, 1.3], [0, 1, -1], 0.006, 0.03, 3)],
    main: [T(box(0.02, 0.2, 0.03), [0, 0, 1.06]), rodZ(0.024, 0.022, 0.07, 1.01, 8)], pglow: [T(octa(0.02), [0, 0, 1.06], [0, 0, 0], [1.2, 1, 1])],
  };
}), -0.15);
B.chakram = (c) => {
  const ring = c.mk('a', () => {
    const N = 10, outer = [], R1 = 0.17, R2 = 0.13;
    for (let i = 0; i < N * 2; i++) { const a = i / (N * 2) * TAU, r = i % 2 ? R1 * 0.88 : R1 + 0.03; outer.push([Math.cos(a) * r, Math.sin(a) * r]); }
    const s = new THREE.Shape(); s.moveTo(outer[0][0], outer[0][1]); for (const p of outer.slice(1)) s.lineTo(p[0], p[1]); s.closePath();
    const hole = new THREE.Path(); hole.absarc(0, 0, R2, 0, TAU, true); s.holes.push(hole);
    return { steel: [T(ext(s, 0.008, 0.003, c.n(16)), [0, 0, 0], [0, HALF, 0])], main: [T(tor(R2, 0.012, 5, c.n(24)), [0, 0, 0], [0, HALF, 0])], pglow: [T(tor(0.15, 0.003, 3, c.n(24)), [0, 0, 0], [0, HALF, 0])] };
  });
  const grip = c.mk('grip', () => ({ dark: [T(box(0.02, 0.02, 0.1), [0, 0, 0.0])] }));
  const g = new THREE.Group(); ring.position.set(0, 0, 0.13); g.add(ring, grip);
  weapon(c, g, 0);
  const gm = c.mat('pglow'), ph = c.side === 'L' ? 1 : 0;
  c.tick((dt, t) => { ring.rotation.x = t * 0.9 + ph; if (!c.tinted()) gm.emissiveIntensity = 1.8 + 0.6 * Math.sin(t * 3 + ph); });
};
B.twin_blades = (c) => weapon(c, c.mk('a', () => {
  const s = new THREE.Shape(); s.moveTo(0, -0.02); s.quadraticCurveTo(0.3, -0.03, 0.55, 0.05); s.lineTo(0.6, 0.075); s.quadraticCurveTo(0.32, 0.03, 0, 0.022); s.closePath();
  return {
    steel: [along(ext(s, 0.007, 0.003, c.n(10)), 0.09)], main: [T(box(0.03, 0.11, 0.022), [0, 0, 0.08]), T(sph(0.018, 8, 6), [0, 0, -0.09])],
    dark: [rodZ(0.015, 0.016, 0.16, 0.0, 8)], glow: [sweep([[0, 0.0, 0.14], [0, 0.0, 0.4], [0, 0.04, 0.6]], 8, 3, () => 0.003)],
  };
}), -0.2);
B.energy_bow = (c) => {
  const limbs = c.mk('a', () => ({
    pmain: [sweep([[0, -0.62, -0.16], [0, -0.44, -0.04], [0, -0.2, 0.04], [0, 0, 0.06], [0, 0.2, 0.04], [0, 0.44, -0.04], [0, 0.62, -0.16]], c.n(28), c.n(6, 4), u => 0.008 + 0.01 * Math.pow(1 - Math.abs(2 * u - 1), 1.5))],
    dark: [T(cyl(0.022, 0.022, 0.13, 8), [0, 0, 0.06])], acc: [T(tor(0.03, 0.006, 4, 12), [0, 0.08, 0.06], [HALF, 0, 0]), T(tor(0.03, 0.006, 4, 12), [0, -0.08, 0.06], [HALF, 0, 0])],
  }));
  const sm = fxMat(c, c.mainHex, { opacity: 0.85 });
  const str = c.mesh(G('energy_bow:string', () => T(cyl(0.003, 0.003, 1.26, 4), [0, 0, -0.16])), sm);
  const am = fxMat(c, shadeHex(c.mainHex, 0.4), { opacity: 0.8 });
  const arrow = c.mesh(G('energy_bow:arrow', () => merge([rodZ(0.005, 0.005, 0.62, 0.15, 5), spike([0, 0, 0.46], [0, 0, 1], 0.016, 0.07, 4)])), am);
  const halo = c.mesh(G('energy_bow:halo', () => T(sph(0.05, 10, 8), [0, 0, 0.06])), fxMat(c, c.mainHex, { opacity: 0.25 }));
  limbs.add(str, arrow, halo);
  const g = new THREE.Group(); g.add(limbs); g.position.z = 0.0;
  weapon(c, g, 0);
  const lm = c.mat('pmain');
  c.tick((dt, t) => { const p = 0.5 + 0.5 * Math.sin(t * 3.1); sm.opacity = 0.55 + 0.35 * p; am.opacity = 0.45 + 0.4 * (0.5 + 0.5 * Math.sin(t * 5.3)); halo.scale.setScalar(0.9 + 0.3 * p); if (!c.tinted()) lm.emissiveIntensity = 1.6 + p; });
};
B.sniper = (c) => weapon(c, c.mk('a', () => ({
  main: [T(box(0.05, 0.075, 0.42), [0, 0.05, 0.12]), T(box(0.045, 0.1, 0.26), [0, 0.03, -0.2], [-0.06, 0, 0])],
  dark: [rodZ(0.012, 0.014, 0.62, 0.62, c.n(10), 0.065), T(box(0.03, 0.11, 0.05), [0, -0.03, 0.04], [0.25, 0, 0]), T(box(0.028, 0.08, 0.04), [0, -0.035, 0.18], [0.1, 0, 0]),
    T(cyl(0.004, 0.004, 0.2, 4), [0.02, -0.03, 0.78], [0.4, 0, 0.3]), T(cyl(0.004, 0.004, 0.2, 4), [-0.02, -0.03, 0.78], [0.4, 0, -0.3])],
  metal: [rodZ(0.024, 0.02, 0.26, 0.15, c.n(12), 0.125), rodZ(0.02, 0.02, 0.06, 0.95, 8, 0.065), T(box(0.012, 0.03, 0.03), [0, 0.1, 0.06]), T(box(0.012, 0.03, 0.03), [0, 0.1, 0.22])],
  glass: [rodZ(0.019, 0.019, 0.004, 0.282, c.n(12), 0.125)], glow: [T(box(0.052, 0.006, 0.16), [0, 0.09, 0.1])],
})), 0);
B.gatling = (c) => {
  const body = c.mk('a', () => ({
    main: [T(box(0.11, 0.12, 0.3), [0, 0.06, 0.08])], dark: [T(box(0.035, 0.1, 0.05), [0, -0.03, 0.0], [0.2, 0, 0]), T(cyl(0.07, 0.07, 0.08, c.n(14)), [-0.09, 0.04, 0.05], [0, 0, HALF])],
    acc: [T(box(0.03, 0.03, 0.18), [0, 0.135, 0.1]), rodZ(0.06, 0.06, 0.03, 0.26, c.n(14), 0.07)], glow: [T(box(0.112, 0.008, 0.12), [0, 0.11, 0.08])],
  }));
  const barrels = c.mk('barrels', () => {
    const list = []; for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; list.push(rodZ(0.011, 0.011, 0.42, 0.21, c.n(8, 5), 0)); list[list.length - 1].translate(Math.cos(a) * 0.035, Math.sin(a) * 0.035, 0); }
    return { metal: list, dark: [rodZ(0.05, 0.05, 0.02, 0.36, c.n(12)), rodZ(0.05, 0.05, 0.02, 0.05, c.n(12)), rodZ(0.015, 0.015, 0.4, 0.2, 6)] };
  });
  barrels.position.set(0, 0.07, 0.26); body.add(barrels);
  const S = c.side || 'R';
  const mz = new THREE.Object3D(); mz.position.set(0, 0.07, 0.72); body.add(mz);
  weapon(c, body, 0);
  c.rig.muzzles = c.rig.muzzles || {}; if (!c.rig.muzzles[S]) c.rig.muzzles[S] = mz;
  let spin = 0;
  c.tick((dt, t) => { spin += dt * (2 + 6 * Math.max(0, Math.sin(t * 0.7))); barrels.rotation.z = spin; });
};
B.cannon_shoulder = (c) => {
  const S = c.side || 'R';
  const grp = c.mk('a', () => ({
    metal: [T(box(0.1, 0.04, 0.12), [0.02, 0.1, 0]), T(cyl(0.03, 0.03, 0.11, 10), [0.02, 0.14, 0], [0, 0, HALF])],
    main: [rodZ(0.05, 0.055, 0.34, 0.1, c.n(14), 0.21), T(box(0.07, 0.06, 0.14), [0.02, 0.21, -0.08])],
    dark: [rodZ(0.03, 0.03, 0.06, 0.28, c.n(12), 0.21), T(box(0.012, 0.04, 0.1), [0.08, 0.21, -0.06])],
    acc: [T(tor(0.056, 0.009, 4, c.n(14)), [0, 0.21, 0.03]), T(tor(0.056, 0.009, 4, c.n(14)), [0, 0.21, 0.16])],
  }));
  const gm = c.own({ color: c.glowHex, intensity: 2.4 });
  const ring = c.mesh(G('cannon_shoulder:ring', () => T(tor(0.035, 0.007, 4, 14), [0, 0.21, 0.31])), gm);
  grp.add(ring);
  const mz = new THREE.Object3D(); mz.name = 'muzzle' + S; mz.position.set(0, 0.21, 0.34); grp.add(mz);
  const barrel = new THREE.Group(); barrel.add(grp);
  c.add('sh', barrel);
  c.rig.muzzles = c.rig.muzzles || {}; c.rig.muzzles[S] = mz;
  c.tick((dt, t) => { grp.rotation.y = Math.sin(t * 0.6) * 0.06; grp.rotation.x = Math.sin(t * 0.9) * 0.03; if (!c.tinted()) gm.emissiveIntensity = 1.8 + 0.8 * Math.sin(t * 2.6); });
};
B.wand = (c) => {
  const grp = c.mk('a', () => ({
    main: [rodZ(0.008, 0.013, 0.32, 0.1, c.n(8, 5))], acc: [T(tor(0.014, 0.004, 4, 10), [0, 0, 0.02]), T(tor(0.012, 0.004, 4, 10), [0, 0, 0.2]), T(sph(0.014, 8, 6), [0, 0, -0.065])],
    dark: [rodZ(0.016, 0.016, 0.08, -0.02, 8)],
  }));
  const gem = c.mk('gem', () => ({ pglow: [T(octa(0.02), [0, 0, 0], [0, 0, 0], [1, 1, 1.6])] })); gem.position.z = 0.28; grp.add(gem);
  const pf = pfield(c, 14, (i, t, S, j, o) => { const life = fract(t * (0.6 + S[j] * 0.5) + S[j + 1]); const a = S[j + 2] * TAU + t * 2; const r = 0.02 + life * 0.05; o[0] = Math.cos(a) * r; o[1] = Math.sin(a) * r + life * 0.03; o[2] = 0.28 + (S[j + 3] - 0.5) * 0.04; return Math.sin(life * PI); }, { size: 0.025, seed: 9, colors: [c.glowHex, '#ffffff'] });
  grp.add(pf.pts);
  weapon(c, grp, -0.1);
  const gm = c.mat('pglow');
  c.tick((dt, t) => { gem.rotation.z = t * 2; if (!c.tinted()) gm.emissiveIntensity = 2 + Math.sin(t * 4) * 0.7; pf.update(t); });
};
B.tome_floating = (c) => {
  const book = c.mk('a', () => {
    const cover = (s) => T(box(0.14, 0.2, 0.012), [s * 0.072, 0, 0], [0, s * 0.35, 0]);
    const pages = (s) => T(box(0.13, 0.186, 0.016), [s * 0.066, 0, 0.011], [0, s * 0.33, 0]);
    return { main: [cover(1), cover(-1)], white: [pages(1), pages(-1)], acc: [T(cyl(0.012, 0.012, 0.2, 8), [0, 0, -0.004]), T(box(0.03, 0.03, 0.006), [0.12, 0.07, -0.028], [0, 0.35, 0]), T(box(0.03, 0.03, 0.006), [-0.12, 0.07, -0.028], [0, -0.35, 0])] };
  });
  const page = c.mesh(G('tome:page', () => { const g = new THREE.PlaneGeometry(0.125, 0.18, 2, 1); g.translate(0.0625, 0, 0); return g; }), c.own({ color: '#f4efe0', glow: false, side: 'double', rough: 0.8 }));
  const pg = new THREE.Group(); pg.position.z = 0.022; pg.add(page); book.add(pg);
  const runes = c.mk('runes', () => { const R = rng(55), list = []; for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; list.push(...xf(runeGlyph(R, 0.035, 0.004, 0.002), [Math.cos(a) * 0.17, Math.sin(a) * 0.17, 0], [0, 0, a - HALF])); } return { pglow: list }; });
  book.add(runes);
  book.rotation.x = -0.9;
  const g = new THREE.Group(); g.add(book); g.position.set(0.2, -0.05, 0.2);
  rigidIn(c, c.add('sh', hold(g)), g, 0.3);
  c.tick((dt, t) => {
    g.position.y = -0.05 + Math.sin(t * 1.5) * 0.025; book.rotation.z = Math.sin(t * 0.8) * 0.08;
    const f = fract(t * 0.35); pg.rotation.y = f < 0.4 ? -(f / 0.4) * (PI - 0.7) + 0.35 : 0.35; pg.visible = f < 0.42;
    runes.rotation.z = t * 0.6;
  });
};
B.lantern = (c) => {
  const top = c.mk('a', () => ({ dark: [T(tor(0.03, 0.006, 4, 12), [0, -0.02, 0.0], [0, HALF, 0])], metal: Array.from({ length: 4 }, (_, i) => T(tor(0.012, 0.0035, 3, 8), [0, -0.055 - i * 0.022, 0], [0, i % 2 ? HALF : 0, 0])) }));
  const body = c.mk('body', () => ({
    metal: [T(cone(0.06, 0.05, c.n(8, 6)), [0, 0.0, 0]), T(cyl(0.055, 0.05, 0.02, c.n(8, 6)), [0, -0.17, 0]), T(tor(0.012, 0.004, 3, 8), [0, 0.03, 0])],
    acc: Array.from({ length: 6 }, (_, i) => { const a = i / 6 * TAU; return T(box(0.006, 0.15, 0.006), [Math.cos(a) * 0.052, -0.09, Math.sin(a) * 0.052]); }),
    glass: [T(cyl(0.048, 0.048, 0.14, c.n(8, 6), true), [0, -0.09, 0])],
  }));
  const coreM = c.own({ color: c.mainHex, intensity: 2.8 });
  const core = c.mesh(G('lantern:core', () => sph(0.028, 10, 8)), coreM); core.position.y = -0.09;
  const halo = c.mesh(G('lantern:halo', () => sph(0.12, 12, 8)), fxMat(c, c.mainHex, { opacity: 0.18, single: true })); halo.position.y = -0.09;
  body.add(core, halo);
  const swing = new THREE.Group(); swing.position.y = -0.14; swing.add(body);
  top.add(swing);
  weapon(c, top, 0);
  const pf = pfield(c, 10, (i, t, S, j, o) => { const life = fract(t * (0.4 + S[j] * 0.4) + S[j + 1]); o[0] = (S[j + 2] - 0.5) * 0.05; o[1] = -0.09 + life * 0.12; o[2] = (S[j + 3] - 0.5) * 0.05; return Math.sin(life * PI) * 0.9; }, { size: 0.02, seed: 13, colors: [c.mainHex, '#ffe9a8'] });
  body.add(pf.pts);
  const track = tracker(c.rig);
  c.tick((dt, t) => { const m = track(dt); swing.rotation.x = clamp(-m.fwd * 0.05, -0.5, 0.5) + Math.sin(t * 2.2) * 0.08; swing.rotation.z = Math.sin(t * 1.7) * 0.06 + clamp(m.lat * 0.04, -0.3, 0.3); const fl = 0.75 + 0.15 * Math.sin(t * 11) + 0.1 * Math.sin(t * 23); if (!c.tinted()) coreM.emissiveIntensity = 2.2 * fl + 0.6; halo.material.opacity = 0.12 + 0.1 * fl; halo.scale.setScalar(0.9 + 0.2 * fl); pf.update(t); });
};
B.fan_blades = (c) => weapon(c, c.mk('a', () => {
  const N = c.lo ? 7 : 11, ribs = [], leaves = [], tips = [];
  for (let i = 0; i < N; i++) {
    const a = lerp(-1.15, 1.15, i / (N - 1));
    ribs.push(T(box(0.006, 0.006, 0.34), [0, Math.sin(a) * 0.17, Math.cos(a) * 0.17], [-a, 0, 0]));
    tips.push(T(ext(bladeShape(0.07, 0.014, 0.04, 0.008), 0.003, 0.001), [0, Math.sin(a) * 0.36, Math.cos(a) * 0.36], [-a, -HALF, 0]));
  }
  const s = new THREE.Shape(); s.absarc(0, 0, 0.33, -1.15, 1.15, false); s.lineTo(Math.cos(1.15) * 0.08, Math.sin(1.15) * 0.08); s.absarc(0, 0, 0.08, 1.15, -1.15, true); s.closePath();
  leaves.push(T(new THREE.ShapeGeometry(s, c.n(16)), [0, 0, 0], [0, -HALF, 0]));
  return { mainD: leaves, dark: ribs, steel: tips, acc: [T(cyl(0.014, 0.014, 0.03, 8), [0, 0, 0], [0, 0, HALF])] };
}), 0);
B.scythe_double = (c) => weapon(c, c.mk('a', () => {
  const s = new THREE.Shape(); s.moveTo(0, 0.035); s.quadraticCurveTo(0.3, 0.1, 0.6, -0.17); s.quadraticCurveTo(0.3, 0.0, 0, -0.035); s.closePath();
  const blade = ext(s, 0.008, 0.003, c.n(10));
  return {
    dark: [T(cyl(0.019, 0.021, 1.75, c.n(8, 5)), [0, 0.28, 0])], main: [T(cyl(0.03, 0.03, 0.06, 8), [0, 1.13, 0]), T(cyl(0.03, 0.03, 0.06, 8), [0, -0.57, 0]), T(tor(0.025, 0.006, 4, 10), [0, 0.3, 0], [HALF, 0, 0])],
    steel: [along(blade, 0.0, 1.13), T(along(ext(s, 0.008, 0.003, c.n(10)), 0.0, 0), [0, -0.57, 0], [0, PI, PI])],
    pglow: [T(octa(0.02), [0, 1.13, 0.03]), T(octa(0.02), [0, -0.57, -0.03])],
  };
}), 0.05);
B.gun_blade = (c) => weapon(c, c.mk('a', () => ({
  steel: [along(ext(bladeShape(0.7, 0.034, 0.14, 0.03), 0.008, 0.004), 0.17)],
  main: [T(box(0.05, 0.08, 0.16), [0, 0.012, 0.08]), T(cyl(0.03, 0.03, 0.05, c.n(8, 6)), [0, 0.02, 0.06], [HALF, 0, 0])],
  dark: [T(box(0.028, 0.11, 0.04), [0, -0.05, -0.03], [-0.35, 0, 0]), rodZ(0.009, 0.009, 0.3, 0.3, 8, -0.025), T(tor(0.022, 0.005, 3, 10, PI), [0, -0.035, 0.03], [0, HALF, 0])],
  acc: [T(box(0.06, 0.012, 0.02), [0, 0.04, 0.165]), ...[0, 1, 2, 3, 4, 5].map(i => { const a = i / 6 * TAU, g = rodZ(0.006, 0.006, 0.052, 0.06, 5, 0.02 + Math.sin(a) * 0.018); g.translate(Math.cos(a) * 0.018, 0, 0); return g; })],
  glow: [T(box(0.012, 0.005, 0.46), [0, 0, 0.42])],
})), -0.2);
B.shield_tower = (c) => {
  const S = c.side || 'L';
  const sh = c.mk('a', () => {
    const face = T(cyl(0.42, 0.42, 0.9, c.n(10, 6), true, -0.55, 1.1), [0, 0, -0.38]);
    const back = T(cyl(0.41, 0.41, 0.88, c.n(10, 6), true, -0.55, 1.1), [0, 0, -0.39]);
    flipWinding(back); back.computeVertexNormals();
    const xs = Math.sin(0.55) * 0.42;
    return {
      main: [face], dark: [back],
      acc: [T(box(0.03, 0.92, 0.03), [xs, 0, Math.cos(0.55) * 0.42 - 0.38]), T(box(0.03, 0.92, 0.03), [-xs, 0, Math.cos(0.55) * 0.42 - 0.38]),
        T(cyl(0.425, 0.425, 0.03, c.n(10, 6), true, -0.55, 1.1), [0, 0.445, -0.38]), T(cyl(0.425, 0.425, 0.03, c.n(10, 6), true, -0.55, 1.1), [0, -0.445, -0.38]),
        T(sph(0.07, c.n(10), 6, 0, TAU, 0, HALF), [0, 0.05, 0.038], [HALF, 0, 0], [1, 0.5, 1])],
      aglow: [T(new THREE.ShapeGeometry(poly([[0, 0.16], [0.09, 0.02], [0.05, -0.18], [0, -0.1], [-0.05, -0.18], [-0.09, 0.02]])), [0, 0.12, 0.046])],
    };
  });
  sh.position.set(0.11, -0.16, 0.02); sh.rotation.set(0, HALF, 0);
  rigidIn(c, c.add('fore', hold(sh)), sh, 0.45);
  c.rig.weaponGroups = c.rig.weaponGroups || {}; c.rig.weaponGroups[S] = sh;
};
B.shield_energy = (c) => {
  const S = c.side || 'L';
  const emitter = c.mk('a', () => ({ main: [lathe([[0.048, -0.24], [0.06, -0.23], [0.062, -0.12], [0.05, -0.11]], c.n(14))], pglow: [T(tor(0.062, 0.006, 4, c.n(14)), [0, -0.175, 0], [HALF, 0, 0]), T(sph(0.016, 8, 6), [0.064, -0.175, 0])] }));
  const panel = new THREE.Group(); panel.position.set(0.13, -0.17, 0.02); panel.rotation.y = HALF;
  const fm = fxMat(c, c.mainHex, { opacity: 0.22 });
  const hex = c.mesh(G('shield_energy:hex', () => new THREE.CircleGeometry(0.34, 6)), fm); hex.rotation.z = HALF;
  const grid = c.mesh(G('shield_energy:grid', () => {
    const list = []; const r = 0.06, h = r * Math.sqrt(3);
    for (let q = -3; q <= 3; q++) for (let k = -3; k <= 3; k++) { const x = q * r * 1.5, y = k * h + (q % 2 ? h / 2 : 0); if (Math.hypot(x, y) < 0.28) list.push(T(tor(r * 0.92, 0.0035, 2, 6), [x, y, 0.002], [0, 0, PI / 6])); }
    list.push(T(tor(0.34, 0.008, 3, 6), [0, 0, 0.003], [0, 0, HALF]));
    return merge(list);
  }), fxMat(c, shadeHex(c.mainHex, 0.3), { opacity: 0.7 }));
  panel.add(hex, grid);
  emitter.add(panel);
  rigidIn(c, c.add('fore', emitter), panel, 0.45);
  const ps = panel.scale.clone();
  c.rig.weaponGroups = c.rig.weaponGroups || {}; c.rig.weaponGroups[S] = panel;
  const gm = c.mat('pglow');
  c.tick((dt, t) => { const p = 0.5 + 0.5 * Math.sin(t * 2.7); fm.opacity = 0.14 + 0.12 * p; grid.material.opacity = 0.45 + 0.35 * (0.5 + 0.5 * Math.sin(t * 5.1)); const s = 1 + 0.03 * Math.sin(t * 3.3); panel.scale.set(ps.x * s, ps.y * s, ps.z); if (!c.tinted()) gm.emissiveIntensity = 1.8 + p; });
};

// ===== fx (mostly root frame: feet at y = 0, natural body height ≈ 1.85 reference units) =====
const bodyH = (c) => { const r = c.rig; const h = r.scaler ? fin(r.height / (r.scale || r.scaler.scale.y || 1), 1.85) : 1.85; return clamp(h, 1.2, 3.5); };
const bodyW = (c) => clamp(fin(c.rig.radius, 0.45) / 0.45, 0.8, 2.2) / Math.max(0.6, c.rig.scaler ? fin(c.rig.scale || c.rig.scaler.scale.y, 1) : fin((c.rig.height || 1.85) / 1.85, 1));
/** Per-rig flicker copy of a flame geometry (vertices above y = 0 wave and stretch). */
function flicker(base, amp = 1) {
  const g = base.clone(); g.userData = {};
  const src = base.attributes.position.array.slice();
  const pos = g.attributes.position; pos.setUsage(THREE.DynamicDrawUsage);
  g.computeBoundingSphere(); if (g.boundingSphere) g.boundingSphere.radius *= 1.6;
  return {
    geometry: g,
    update(t) {
      const a = pos.array;
      for (let i = 0; i < a.length; i += 3) {
        const x = src[i], y = src[i + 1], z = src[i + 2], h = Math.max(0, y), ph = x * 31 + z * 17;
        a[i] = x + Math.sin(t * 8 + ph + y * 9) * 0.045 * h * amp;
        a[i + 1] = y * (1 + 0.22 * Math.sin(t * 11 + ph) * amp);
        a[i + 2] = z + Math.cos(t * 7 + ph + y * 8) * 0.045 * h * amp;
      }
      pos.needsUpdate = true;
    },
  };
}
B.fx_fire_aura = (c) => {
  const H = bodyH(c), W = bodyW(c), N = c.lo ? 7 : 12;
  // low flame tongues licking around the feet (no full-body glow column: the hero must stay readable)
  const base = G('fx_fire:tongues2:' + N, () => {
    const list = [];
    for (let i = 0; i < N; i++) { const a = i / N * TAU, h = 0.16 + 0.16 * fract(Math.sin(i * 12.9) * 43758), r = 0.34 + 0.06 * fract(Math.sin(i * 7.3) * 9137); const g = cone(0.06, h, 6, 3); g.translate(0, h / 2, 0); list.push(alphaAttr(T(g, [Math.sin(a) * r, 0, Math.cos(a) * r], [Math.cos(a) * 0.22, 0, -Math.sin(a) * 0.22]), (x, y) => 0.7 * Math.pow(1 - clamp(y / h, 0, 1), 1.4))); }
    const m = mergeGeometries(list, false); list.forEach(g => g.dispose()); return m;
  });
  const fl = flicker(base, 1);
  const fm = fxMat(c, c.mainHex, { vc: true, opacity: 0.75 }), fm2 = fxMat(c, shadeHex(c.mainHex, 0.55), { vc: true, opacity: 0.6 });
  const outer = c.mesh(fl.geometry, fm), inner = c.mesh(fl.geometry, fm2); inner.scale.set(0.8, 0.6, 0.8); inner.rotation.y = 0.4;
  const ring = c.mesh(G('fx_fire:ring2', () => groundRing(0.2, 0.62, 32, 0.42)), fxMat(c, c.mainHex, { vc: true }));
  // embers: rise from the flames and fade out by chest height, outside the silhouette
  const pf = pfield(c, 34, (i, t, S, j, o) => { const life = fract(t * (0.3 + S[j] * 0.3) + S[j + 1]); const a = S[j + 2] * TAU + life * 2.2; const r = 0.3 + S[j + 3] * 0.22 + life * 0.08; o[0] = Math.sin(a) * r; o[1] = 0.05 + life * H * 0.8; o[2] = Math.cos(a) * r; return Math.sin(life * PI) * (1 - life * 0.5) * (0.55 + 0.45 * Math.sin(t * 17 + i)); },
    { size: 0.032, seed: 21, colors: [c.mainHex, '#ffd27a', '#ff6a2a'] });
  const g = new THREE.Group(); g.add(outer, inner, ring, pf.pts); g.scale.set(W, 1, W);
  c.add('root', g);
  let acc = 0;
  c.tick((dt, t) => { acc += dt; if (!c.lo || acc > 1 / 30) { acc = 0; fl.update(t); } inner.rotation.y = 0.4 - t * 0.6; fm.opacity = 0.62 + 0.13 * Math.sin(t * 13); ring.scale.setScalar(1 + 0.06 * Math.sin(t * 6)); pf.update(t); });
};
B.fx_ice_aura = (c) => {
  const H = bodyH(c), W = bodyW(c);
  const shardM = c.own({ color: c.mainHex, intensity: 0.9, opacity: 0.85, rough: 0.1, metal: 0.2 }); shardM.depthWrite = true; shardM.flatShading = true;
  const im = inst(c, G('fx_ice:shard', () => T(octa(1), [0, 0, 0], [0, 0, 0], [0.022, 0.07, 0.022])), shardM, 15, 6);
  const frost = c.mk('frost', () => {
    const list = []; const R = rng(5);
    for (let i = 0; i < (c.lo ? 8 : 14); i++) { const a = i / (c.lo ? 8 : 14) * TAU + R() * 0.3, r = 0.42 + R() * 0.2; list.push(crystal([Math.sin(a) * r, 0.02, Math.cos(a) * r], [Math.sin(a) * 0.5, 1, Math.cos(a) * 0.5], 0.05 + R() * 0.06, 0.016)); }
    return { crystal: list };
  });
  const ring = c.mesh(G('fx_ice:ring', () => groundRing(0.2, 0.8, 32, 0.5)), fxMat(c, shadeHex(c.mainHex, 0.4), { vc: true }));
  // ground-hugging frost haze only (a tall mist cylinder used to veil the whole hero)
  const mist = c.mesh(G('fx_ice:mist2', () => alphaAttr(T(cyl(0.5, 0.58, 1, 16, true), [0, 0.5, 0]), (x, y) => 0.12 * Math.pow(1 - y, 2.5))), fxMat(c, shadeHex(c.mainHex, 0.6), { vc: true }));
  mist.scale.set(1, 0.22, 1);
  const pf = pfield(c, 30, (i, t, S, j, o) => { const life = fract(t * (0.12 + S[j] * 0.1) + S[j + 1]); const a = S[j + 2] * TAU + t * 0.3; const r = 0.25 + S[j + 3] * 0.5; o[0] = Math.sin(a) * r + Math.sin(t * 1.3 + i) * 0.03; o[1] = (1 - life) * H * 1.1; o[2] = Math.cos(a) * r; return Math.sin(life * PI); }, { size: 0.03, seed: 33, colors: ['#ffffff', shadeHex(c.mainHex, 0.5)] });
  const g = new THREE.Group(); g.add(im, frost, ring, mist, pf.pts); g.scale.set(W, 1, W);
  c.add('root', g);
  const n = im.count;
  c.tick((dt, t) => {
    for (let i = 0; i < n; i++) { const layer = i % 3, a = i / n * TAU + t * (0.6 + layer * 0.25) * (layer === 1 ? -1 : 1), r = 0.52 + layer * 0.07, y = H * (0.14 + layer * 0.2) + Math.sin(t * 1.7 + i) * 0.04; setI(im, i, Math.sin(a) * r, y, Math.cos(a) * r, Math.sin(t + i) * 0.4, a, 0.3, 0.8 + 0.2 * Math.sin(i * 3.1)); }
    im.instanceMatrix.needsUpdate = true; pf.update(t); if (!c.tinted()) shardM.emissiveIntensity = 0.8 + 0.3 * Math.sin(t * 2);
  });
};
B.fx_void_aura = (c) => {
  const H = bodyH(c), W = bodyW(c);
  const disc = c.mesh(G('fx_void:disc2', () => alphaAttr(T(new THREE.CircleGeometry(0.72, 32, 0, TAU), [0, 0.015, 0], [-HALF, 0, 0]), (x, y, z) => 0.7 * (1 - Math.pow(Math.hypot(x, z) / 0.72, 2)))), fxMat(c, '#05010a', { vc: true, normal: true }));
  const rim = c.mesh(G('fx_void:rim2', () => groundRing(0.46, 0.76, 32, 0.6)), fxMat(c, c.mainHex, { vc: true }));
  const rings = [0, 1, 2].map(i => { const r = c.mesh(G('fx_void:tor' + i, () => tor(0.48 + i * 0.07, 0.006, 3, c.n(40))), fxMat(c, i === 1 ? shadeHex(c.mainHex, 0.4) : c.mainHex, { opacity: 0.26 })); const h = new THREE.Group(); h.position.y = H * (0.2 + i * 0.2); h.rotation.set(0.3 - i * 0.22, 0, 0.18 * (i - 1)); h.add(r); return h; });
  const tendrils = c.mesh(G('fx_void:tendrils2:' + QK[c.q], () => { const list = []; for (let k = 0; k < 5; k++) { const pts = []; for (let i = 0; i <= 10; i++) { const u = i / 10, a = k / 5 * TAU + u * 2.4; pts.push([Math.sin(a) * (0.58 - u * 0.12), u * 0.9, Math.cos(a) * (0.58 - u * 0.12)]); } list.push(alphaAttr(sweep(pts, c.n(16), 3, u => 0.012 * (1 - u) + 0.002), (x, y) => 0.38 * Math.pow(Math.max(0, 1 - y / 0.9), 1.6))); } const nl = list.map(g => { const o = g.toNonIndexed(); g.dispose(); return o; }); const m = mergeGeometries(nl, false); nl.forEach(g => g.dispose()); return m; }), fxMat(c, c.mainHex, { vc: true }));
  tendrils.scale.y = H / 1.85;
  const pf = pfield(c, 36, (i, t, S, j, o) => { const life = fract(t * (0.3 + S[j] * 0.3) + S[j + 1]); const a = S[j + 2] * TAU + life * 5; const r = 0.72 * (1 - life) + 0.08; o[0] = Math.sin(a) * r; o[1] = 0.05 + life * H * (0.3 + S[j + 3] * 0.5); o[2] = Math.cos(a) * r; return Math.sin(life * PI); }, { size: 0.04, seed: 77, colors: [c.mainHex, '#ffffff', shadeHex(c.mainHex, -0.3)] });
  const g = new THREE.Group(); g.add(disc, rim, tendrils, pf.pts, ...rings); g.scale.set(W, 1, W);
  c.add('root', g);
  c.tick((dt, t) => { for (let i = 0; i < rings.length; i++) { const r = rings[i]; r.rotation.y = t * (0.8 + i * 0.35) * (i % 2 ? -1 : 1); } tendrils.rotation.y = -t * 0.9; rim.scale.setScalar(1 + 0.05 * Math.sin(t * 3.3)); disc.rotation.y = t * 0.2; pf.update(t); });
};
B.fx_light_rays = (c) => {
  const H = bodyH(c), W = bodyW(c);
  const N = c.lo ? 8 : 14;
  const raysG = G('fx_rays:burst2:' + N, () => {
    const pos = [], col = [];
    for (let i = 0; i < N; i++) {
      const a = i / N * TAU, L = (i % 2 ? 0.4 : 0.6), w = 0.03;
      const ax = Math.cos(a), ay = Math.sin(a), px = -ay, py = ax;
      pos.push(px * w * 0.3, py * w * 0.3, 0, ax * L + px * w, ay * L + py * w, 0, ax * L - px * w, ay * L - py * w, 0);
      col.push(1, 1, 1, 0.9, 1, 1, 1, 0, 1, 1, 1, 0);
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 4)); g.computeVertexNormals(); return g;
  });
  const rm = fxMat(c, c.mainHex, { vc: true, opacity: 0.55 });
  const burst = c.mesh(raysG, rm), burst2 = c.mesh(raysG, fxMat(c, shadeHex(c.mainHex, 0.5), { vc: true, opacity: 0.35 })); burst2.scale.setScalar(0.7); burst2.rotation.z = PI / N;
  const glow = c.mesh(G('fx_rays:core', () => alphaAttr(new THREE.CircleGeometry(0.22, 20), (x, y) => 0.3 * Math.pow(1 - Math.hypot(x, y) / 0.22, 1.5))), fxMat(c, shadeHex(c.mainHex, 0.6), { vc: true }));
  const sun = new THREE.Group(); sun.add(burst, burst2, glow); sun.rotation.y = PI;
  evenMount(c, 'chest', sun, [0, 0.22, -0.2], 'y');
  // a soft light pool on the ground instead of a full-height glow pillar (that hid the hero)
  const pillar = c.mesh(G('fx_rays:pool:' + QK[c.q], () => groundRing(0.05, 0.7, c.hi ? 28 : 9, 0.32)), fxMat(c, c.mainHex, { vc: true }));
  pillar.scale.set(W, 1, W);
  const pf = pfield(c, 24, (i, t, S, j, o) => { const life = fract(t * (0.18 + S[j] * 0.2) + S[j + 1]); const a = S[j + 2] * TAU; const r = 0.15 + S[j + 3] * 0.4; o[0] = Math.sin(a) * r * W; o[1] = life * H * 1.15; o[2] = Math.cos(a) * r * W; return Math.sin(life * PI) * (0.6 + 0.4 * Math.sin(t * 5 + i)); }, { size: 0.035, seed: 101, colors: ['#ffffff', c.mainHex] });
  const g = new THREE.Group(); g.add(pillar, pf.pts); c.add('root', g);
  c.tick((dt, t) => { burst.rotation.z = t * 0.25; burst2.rotation.z = PI / N - t * 0.4; const p = 0.5 + 0.5 * Math.sin(t * 2.1); rm.opacity = 0.38 + 0.2 * p; sun.scale.setScalar(0.92 + 0.12 * p); pillar.material.opacity = 0.7 + 0.3 * Math.sin(t * 1.3); pf.update(t); });
};
B.fx_leaves = (c) => {
  const H = bodyH(c), W = bodyW(c);
  const lm = new THREE.MeshStandardMaterial({ color: '#ffffff', side: THREE.DoubleSide, roughness: 0.6, metalness: 0, emissive: new THREE.Color(c.mainHex), emissiveIntensity: 0.25 }); regOwn(c, lm);
  const im = inst(c, G('fx_leaves:leaf', () => { const g = cupped(leafShape(0.07, 0.024, 0.45), 6); g.translate(-0.035, 0, 0); const v = T(box(0.07, 0.0025, 0.002)); return merge([T(g), v]); }), lm, 16, 6);
  const pal = [c.mainHex, '#5fae3e', shadeHex(c.mainHex, -0.3), '#8bc34a', shadeHex(c.mainHex, 0.25), '#3f8f3a'];
  for (let i = 0; i < im.count; i++) colI(im, i, pal[i % pal.length], 1);
  const g = new THREE.Group(); g.add(im); g.scale.set(W, 1, W); c.add('root', g);
  const n = im.count, S = new Float32Array(n * 3); const R = rng(17); for (let i = 0; i < S.length; i++) S[i] = R();
  c.tick((dt, t) => {
    for (let i = 0; i < n; i++) {
      const s0 = S[i * 3], s1 = S[i * 3 + 1], s2 = S[i * 3 + 2], life = fract(t * (0.09 + s0 * 0.06) + s1);
      const a = s2 * TAU + t * (0.9 + s0 * 0.5), r = 0.42 + 0.18 * Math.sin(life * PI * 2 + s0 * 6), y = H * (0.05 + 1.0 * life) + Math.sin(t * 2 + i) * 0.04;
      const sc = Math.min(1, Math.sin(life * PI) * 3);
      setI(im, i, Math.sin(a) * r, y, Math.cos(a) * r, Math.sin(t * 3.1 + i) * 1.2, a + HALF, Math.cos(t * 2.3 + i * 2) * 0.9, sc);
    }
    im.instanceMatrix.needsUpdate = true;
  });
};
B.fx_bubbles = (c) => {
  const H = bodyH(c), W = bodyW(c);
  const bm = new THREE.MeshStandardMaterial({ color: c.mainHex, transparent: true, opacity: 0.32, roughness: 0.05, metalness: 0.3, depthWrite: false, emissive: new THREE.Color(c.mainHex), emissiveIntensity: 0.35 }); regOwn(c, bm);
  const im = inst(c, G('fx_bubbles:b:' + QK[c.q], () => sph(0.04, c.n(10, 6), c.n(7, 4))), bm, 18, 6);
  const hm = fxMat(c, '#ffffff', { opacity: 0.7 });
  const hi = inst(c, G('fx_bubbles:hi', () => sph(0.009, 4, 3)), hm, 18, 6);
  const g = new THREE.Group(); g.add(im, hi); g.scale.set(W, 1, W); c.add('root', g);
  const n = Math.min(im.count, hi.count), S = new Float32Array(n * 3); const R = rng(29); for (let i = 0; i < S.length; i++) S[i] = R();
  c.tick((dt, t) => {
    for (let i = 0; i < n; i++) {
      const life = fract(t * (0.12 + S[i * 3] * 0.12) + S[i * 3 + 1]), a = S[i * 3 + 2] * TAU, r = 0.3 + S[i * 3] * 0.35;
      const x = Math.sin(a) * r + Math.sin(t * 2.4 + i) * 0.04, z = Math.cos(a) * r + Math.cos(t * 2.1 + i) * 0.04, y = 0.1 + life * H * 1.1;
      const s = (0.4 + 0.9 * life) * (life > 0.92 ? Math.max(0, 1 - (life - 0.92) * 14) * 1.3 : 1) * (0.6 + S[i * 3 + 1] * 0.7);
      setI(im, i, x, y, z, 0, 0, 0, s, s * (1 + 0.08 * Math.sin(t * 9 + i)), s);
      setI(hi, i, x - 0.015 * s, y + 0.018 * s, z + 0.018 * s, 0, 0, 0, s);
    }
    for (let i = n; i < im.count; i++) setI(im, i, 0, -10, 0, 0, 0, 0, 0.001);
    for (let i = n; i < hi.count; i++) setI(hi, i, 0, -10, 0, 0, 0, 0, 0.001);
    im.instanceMatrix.needsUpdate = true; hi.instanceMatrix.needsUpdate = true;
  });
};
B.fx_glitch = (c) => {
  const H = bodyH(c), W = bodyW(c);
  const gm = new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }); gm.toneMapped = false; regOwn(c, gm);
  const im = inst(c, G('fx_glitch:bar', () => new THREE.PlaneGeometry(1, 1)), gm, 18, 6);
  const pal = [c.mainHex, '#ff2bd6', '#2bf3ff', '#ffffff'];
  for (let i = 0; i < im.count; i++) colI(im, i, pal[i % pal.length], 1);
  const scan = c.mesh(G('fx_glitch:scan', () => tor(0.48, 0.004, 2, 32)), fxMat(c, c.mainHex, { opacity: 0.8 })); scan.rotation.x = HALF;
  const g = new THREE.Group(); g.add(im, scan); g.scale.set(W, 1, W); c.add('root', g);
  const n = im.count;
  const h = (k) => fract(Math.sin(k * 127.1 + 311.7) * 43758.5453);
  let step = -1;
  c.tick((dt, t) => {
    const st = Math.floor(t * 14);
    if (st !== step) {
      step = st;
      const burst = h(Math.floor(t * 2.5)) > 0.55;
      for (let i = 0; i < n; i++) {
        const k = st * 31 + i * 7, on = h(k) < (burst ? 0.55 : 0.2);
        if (!on) { setI(im, i, 0, -10, 0, 0, 0, 0, 0.001); continue; }
        const a = h(k + 1) * TAU, r = 0.4 + h(k + 2) * 0.22, y = H * (0.1 + h(k + 3) * 0.85);
        setI(im, i, Math.sin(a) * r, y, Math.cos(a) * r, 0, a, 0, 0.05 + h(k + 4) * 0.3, 0.008 + h(k + 5) * 0.05, 1);
      }
      im.instanceMatrix.needsUpdate = true;
      gm.opacity = burst ? 0.7 : 0.4;
    }
    scan.position.y = H * (0.5 + 0.48 * Math.sin(t * 1.9)); scan.visible = h(st + 99) > 0.25;
  });
};
B.fx_sparks = (c) => {
  const H = bodyH(c), W = bodyW(c), N = c.lo ? 12 : 26;
  const pos = new Float32Array(N * 6), col = new Float32Array(N * 6), S = new Float32Array(N * 6);
  const R = rng(41); for (let i = 0; i < S.length; i++) S[i] = R();
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3).setUsage(THREE.DynamicDrawUsage));
  g.setAttribute('color', new THREE.BufferAttribute(col, 3).setUsage(THREE.DynamicDrawUsage));
  const m = new THREE.LineBasicMaterial({ vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }); m.toneMapped = false; regOwn(c, m);
  const lines = new THREE.LineSegments(g, m); lines.frustumCulled = false; lines.name = 'fx_sparks';
  const base = new THREE.Color(c.mainHex), hot = new THREE.Color('#fff4c8');
  const pf = pfield(c, 10, (i, t, S2, j, o) => { const a = S2[j] * TAU + t * 0.5; o[0] = Math.sin(a) * 0.35; o[1] = H * (0.35 + S2[j + 1] * 0.4); o[2] = Math.cos(a) * 0.35; return Math.max(0, Math.sin(t * (9 + S2[j + 2] * 9) + i)); }, { size: 0.05, seed: 43 });
  const grp = new THREE.Group(); grp.add(lines, pf.pts); grp.scale.set(W, 1, W); c.add('root', grp);
  const upd = (t) => {
    for (let i = 0; i < N; i++) {
      const s = i * 6, per = 0.45 + S[s] * 0.45, life = fract(t / per + S[s + 1]), tau = life * per;
      const a = S[s + 2] * TAU, ex = Math.sin(a) * 0.25, ez = Math.cos(a) * 0.25, ey = H * (0.3 + S[s + 3] * 0.5);
      const sp = 0.5 + S[s + 4] * 0.9, vx = Math.sin(a + (S[s + 5] - 0.5)) * sp, vz = Math.cos(a + (S[s + 5] - 0.5)) * sp, v0 = 0.6 + S[s + 4] * 1.3, vy = v0 - 9 * tau;
      const x = ex + vx * tau, y = ey + v0 * tau - 4.5 * tau * tau, z = ez + vz * tau;
      const k = 0.04;
      pos[s] = x; pos[s + 1] = y; pos[s + 2] = z; pos[s + 3] = x - vx * k; pos[s + 4] = y - vy * k; pos[s + 5] = z - vz * k;
      const b = y < 0.02 ? 0 : (1 - life);
      _ic.copy(hot).lerp(base, life); col[s] = _ic.r * b; col[s + 1] = _ic.g * b; col[s + 2] = _ic.b * b; col[s + 3] = base.r * b * 0.4; col[s + 4] = base.g * b * 0.4; col[s + 5] = base.b * b * 0.4;
    }
    for (let i = 0; i < pos.length; i++) if (!Number.isFinite(pos[i])) pos[i] = 0;
    g.attributes.position.needsUpdate = true; g.attributes.color.needsUpdate = true;
  };
  upd(0);
  c.tick((dt, t) => { upd(t); pf.update(t); });
};
B.fx_smoke_trail = (c) => {
  const H = bodyH(c), W = bodyW(c);
  const sm = new THREE.MeshStandardMaterial({ color: '#' + new THREE.Color(c.mainHex).lerp(new THREE.Color('#4a4d55'), 0.6).getHexString(), transparent: true, opacity: 0.3, roughness: 1, metalness: 0, depthWrite: false }); regOwn(c, sm);
  // soft, smooth-shaded puffs (flat-shaded icosahedra read as floating crystals, not smoke)
  const im = inst(c, G('fx_smoke:puff2:' + (c.hi ? 1 : 0), () => new THREE.IcosahedronGeometry(1, c.hi ? 1 : 0)), sm, 16, 6);
  const g = new THREE.Group(); g.add(im); g.scale.set(W, 1, W); c.add('root', g);
  const n = im.count, S = new Float32Array(n * 3); const R = rng(53); for (let i = 0; i < S.length; i++) S[i] = R();
  const track = tracker(c.rig); let drift = 0;
  c.tick((dt, t) => {
    const m = track(dt); drift += (clamp(m.fwd, -10, 10) - drift) * Math.min(1, dt * 2);
    for (let i = 0; i < n; i++) {
      const life = fract(t * (0.35 + S[i * 3] * 0.2) + S[i * 3 + 1]);
      const sx = (S[i * 3 + 2] - 0.5) * 0.3, sy = H * (0.45 + S[i * 3] * 0.3);
      const back = -life * (0.25 + Math.abs(drift) * 0.18) * Math.sign(drift || 1);
      const s = 0.05 + life * 0.16 * (life > 0.75 ? (1 - life) * 4 : 1);
      setI(im, i, sx + Math.sin(t + i) * 0.04 * life, sy + life * 0.55, -0.14 + back, t * 0.5 + i, i, 0, s);
    }
    im.instanceMatrix.needsUpdate = true;
  });
};
B.fx_rings = (c) => {
  const H = bodyH(c), W = bodyW(c);
  const rings = [0, 1, 2].map(i => {
    const r = c.mesh(G('fx_rings:t' + i + QK[c.q], () => merge([T(tor(0.5 - i * 0.06, 0.008, 4, c.n(48)), [0, 0, 0], [HALF, 0, 0]), ...Array.from({ length: 4 }, (_, k) => T(octa(0.018), [Math.sin(k / 4 * TAU) * (0.5 - i * 0.06), 0, Math.cos(k / 4 * TAU) * (0.5 - i * 0.06)]))])),
      c.own({ color: i === 1 ? c.accHex : c.mainHex, intensity: 1.4 }));
    const h = new THREE.Group(); h.position.y = H * (0.25 + i * 0.25); h.rotation.set(0.25 * (i - 1), 0, 0.2 * (1 - i)); h.add(r); return h;
  });
  const shockM = fxMat(c, c.mainHex, { vc: true });
  const shock = c.mesh(G('fx_rings:shock', () => groundRing(0.4, 0.5, 40, 0.9)), shockM);
  const g = new THREE.Group(); g.add(shock, ...rings); g.scale.set(W, 1, W); c.add('root', g);
  c.tick((dt, t) => {
    for (let i = 0; i < rings.length; i++) { const h = rings[i]; h.children[0].rotation.y = t * (1 + i * 0.4) * (i % 2 ? -1 : 1); h.position.y = H * (0.25 + i * 0.25) + Math.sin(t * 1.5 + i * 2) * 0.05; }
    const f = fract(t / 1.6); shock.scale.setScalar(0.5 + f * 1.6); shockM.opacity = 1 - f;
  });
};
B.fx_petals = (c) => {
  const H = bodyH(c), W = bodyW(c);
  const pm = new THREE.MeshStandardMaterial({ color: '#ffffff', side: THREE.DoubleSide, roughness: 0.55, metalness: 0, emissive: new THREE.Color(c.mainHex), emissiveIntensity: 0.3 }); regOwn(c, pm);
  const im = inst(c, G('fx_petals:p', () => { const s = new THREE.Shape(); s.moveTo(0, 0); s.bezierCurveTo(0.02, 0.012, 0.04, 0.03, 0.03, 0.045); s.lineTo(0.0, 0.038); s.lineTo(-0.03, 0.045); s.bezierCurveTo(-0.04, 0.03, -0.02, 0.012, 0, 0); return cupped(s, 7, 4); }), pm, 22, 8);
  const pal = [c.mainHex, shadeHex(c.mainHex, 0.35), shadeHex(c.mainHex, -0.15), '#ffffff'];
  for (let i = 0; i < im.count; i++) colI(im, i, pal[i % pal.length], 1);
  const g = new THREE.Group(); g.add(im); g.scale.set(W, 1, W); c.add('root', g);
  const n = im.count, S = new Float32Array(n * 3); const R = rng(67); for (let i = 0; i < S.length; i++) S[i] = R();
  c.tick((dt, t) => {
    for (let i = 0; i < n; i++) {
      const life = fract(t * (0.08 + S[i * 3] * 0.06) + S[i * 3 + 1]), a = S[i * 3 + 2] * TAU + t * 0.5 + life * 3, r = 0.3 + 0.35 * S[i * 3] + 0.1 * Math.sin(t + i);
      const y = H * 1.25 * (1 - life), sc = life > 0.94 ? (1 - life) * 16 : 1;
      setI(im, i, Math.sin(a) * r, y, Math.cos(a) * r, Math.sin(t * 2.7 + i) * 1.4 + 0.6, a, Math.cos(t * 3.3 + i) * 1.2, sc);
    }
    im.instanceMatrix.needsUpdate = true;
  });
};
B.fx_code_rain = (c) => {
  const H = bodyH(c), W = bodyW(c);
  const COLS = c.lo ? 5 : 8, CELLS = c.lo ? 5 : 7; // sparse columns outside the silhouette: a dense glyph cage hid the hero
  const cm = new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }); cm.toneMapped = false; regOwn(c, cm);
  const pl = (w, h, x, y) => T(new THREE.PlaneGeometry(w, h), [x, y, 0]);
  const glyph = G('fx_code:glyph', () => merge([pl(0.014, 0.003, 0, 0.012), pl(0.003, 0.026, -0.006, 0), pl(0.012, 0.003, 0.001, -0.002), pl(0.003, 0.012, 0.006, -0.008)]));
  const im = new THREE.InstancedMesh(glyph, cm, COLS * CELLS); im.instanceMatrix.setUsage(THREE.DynamicDrawUsage); im.frustumCulled = false; im.name = 'fx_code_rain'; freeWith(im, cm);
  const head = new THREE.Color('#e9ffe9').multiplyScalar(0.8), body = new THREE.Color(c.mainHex).multiplyScalar(0.75);
  const S = new Float32Array(COLS * 3); const R = rng(73); for (let i = 0; i < S.length; i++) S[i] = R();
  for (let col = 0; col < COLS; col++) { const a = col / COLS * TAU + S[col * 3] * 0.3, r = 0.52 + S[col * 3 + 1] * 0.14; for (let k = 0; k < CELLS; k++) { setI(im, col * CELLS + k, Math.sin(a) * r, 0, Math.cos(a) * r, 0, a, 0, 1.4); im.setColorAt(col * CELLS + k, body); } }
  const g = new THREE.Group(); g.add(im); g.scale.set(W, 1, W); c.add('root', g);
  const span = H * 0.95, cell = 0.05;
  c.tick((dt, t) => {
    for (let col = 0; col < COLS; col++) {
      const a = col / COLS * TAU + S[col * 3] * 0.3 + t * 0.05, r = 0.52 + S[col * 3 + 1] * 0.14, sp = 0.5 + S[col * 3 + 2] * 0.6;
      const headY = span * (1 - fract(t * sp / span * 1.4 + S[col * 3])) + cell * CELLS * 0.5;
      for (let k = 0; k < CELLS; k++) {
        const i = col * CELLS + k, y = headY + k * cell, b = k === 0 ? 1 : Math.pow(1 - k / CELLS, 1.4) * (0.6 + 0.4 * Math.sin(t * 20 + i * 3.7));
        const flip = Math.sin(t * 6 + i * 1.7) > 0 ? 1 : -1;
        setI(im, i, Math.sin(a) * r, y > span ? -10 : y, Math.cos(a) * r, 0, a, 0, 1.4 * flip, 1.4, 1);
        _ic.copy(k === 0 ? head : body).multiplyScalar(clamp(b, 0, 1) * (y > span ? 0 : 1)); im.setColorAt(i, _ic);
      }
    }
    im.instanceMatrix.needsUpdate = true; if (im.instanceColor) im.instanceColor.needsUpdate = true;
  });
};
B.fx_ember_float = (c) => {
  const H = bodyH(c), W = bodyW(c);
  const pf = pfield(c, 44, (i, t, S, j, o) => {
    const life = fract(t * (0.08 + S[j] * 0.08) + S[j + 1]), a = S[j + 2] * TAU + Math.sin(t * 0.3 + i) * 0.6, r = 0.25 + S[j + 3] * 0.6;
    o[0] = Math.sin(a) * r + Math.sin(t * 1.1 + i * 2.3) * 0.08; o[1] = H * (0.02 + life * 1.3); o[2] = Math.cos(a) * r + Math.cos(t * 0.9 + i) * 0.08;
    return Math.sin(life * PI) * (0.55 + 0.45 * Math.sin(t * (6 + S[j] * 8) + i));
  }, { size: 0.04, seed: 83, colors: [c.mainHex, '#ffb347', '#ffe08a', '#ff5a1f'] });
  const heat = c.mesh(G('fx_ember:ring', () => groundRing(0.15, 0.7, 28, 0.35)), fxMat(c, c.mainHex, { vc: true }));
  const g = new THREE.Group(); g.add(pf.pts, heat); g.scale.set(W, 1, W); c.add('root', g);
  c.tick((dt, t) => { pf.update(t); heat.material.opacity = 0.6 + 0.4 * Math.sin(t * 1.7); });
};
B.fx_star_crown = (c) => {
  const starG = G('fx_star:star', () => { const s = poly(Array.from({ length: 10 }, (_, i) => { const a = i / 10 * TAU, r = i % 2 ? 0.011 : 0.028; return [Math.sin(a) * r, Math.cos(a) * r]; })); return ext(s, 0.006, 0.002, 1); });
  const sm = c.own({ color: c.mainHex, intensity: 2.4 });
  const im = inst(c, starG, sm, 7, 5);
  const ring = c.mesh(G('fx_star:ring', () => tor(0.15, 0.003, 3, 40)), fxMat(c, c.mainHex, { opacity: 0.6 })); ring.rotation.x = HALF;
  const pf = pfield(c, 18, (i, t, S, j, o) => { const a = S[j] * TAU + t * (0.8 + S[j + 1]); const r = 0.12 + S[j + 2] * 0.08; o[0] = Math.sin(a) * r; o[1] = (S[j + 3] - 0.5) * 0.08 + Math.sin(t * 2 + i) * 0.02; o[2] = Math.cos(a) * r; return 0.5 + 0.5 * Math.sin(t * (5 + S[j] * 6) + i * 2); }, { size: 0.022, seed: 91, colors: ['#ffffff', c.mainHex] });
  const g = new THREE.Group(); g.add(im, ring, pf.pts); g.position.set(0, 0.23, -0.01);
  c.add('head', hold(g));
  const n = im.count;
  c.tick((dt, t) => {
    for (let i = 0; i < n; i++) { const a = i / n * TAU + t * 0.6, tw = 1 + 0.3 * Math.sin(t * 4 + i * 1.9); setI(im, i, Math.sin(a) * 0.15, 0.015 * Math.sin(t * 2 + i), Math.cos(a) * 0.15, 0, a, t * 1.5 + i, tw * (i === 0 ? 1.3 : 1)); }
    im.instanceMatrix.needsUpdate = true; g.position.y = 0.23 + Math.sin(t * 1.4) * 0.01; pf.update(t);
    if (!c.tinted()) sm.emissiveIntensity = 2 + 0.6 * Math.sin(t * 3);
  });
};

// ---------------------------------------------------------------- registry
// sided: 'pair' (both sides by default), 'hand' (right by default, 'both' → both), 'handL' (left by default: shields),
//        'pairR' (hand-held pair, both by default). col: default colour key; mo: material family of 'main'.
const D2 = (fn, col, mo, sided) => ({ fn, col, mo, sided });
const DEF = {
  // head
  helmet_knight: D2(B.helmet_knight, 'secondary', 'armor'), helmet_bug: D2(B.helmet_bug, 'primary', 'armor'), helmet_tech_full: D2(B.helmet_tech_full, 'primary', 'armor'),
  mask_oni: D2(B.mask_oni, 'primary', 'armor'), mask_plague: D2(B.mask_plague, 'secondary', 'leather'), mask_crystal: D2(B.mask_crystal, 'glow', 'armor'),
  visor_band: D2(B.visor_band, 'secondary', 'armor'), crown_spikes: D2(B.crown_spikes, 'accent', 'armor'), crown_halo_double: D2(B.crown_halo_double, 'glow', 'fx'),
  horns_ram: D2(B.horns_ram, 'secondary', 'armor', 'pair'), horns_long: D2(B.horns_long, 'secondary', 'armor', 'pair'), ears_elf: D2(B.ears_elf, 'skin', 'skin', 'pair'),
  third_eye: D2(B.third_eye, 'skin', 'skin'), head_fins: D2(B.head_fins, 'secondary', 'cloth', 'pair'), tentacle_crown: D2(B.tentacle_crown, 'primary', 'skin'),
  skull_helm: D2(B.skull_helm, '#e6dfcc', 'armor'), hat_wizard: D2(B.hat_wizard, 'primary', 'cloth'), hood_tech: D2(B.hood_tech, 'secondary', 'cloth'),
  // torso / back
  armor_heavy: D2(B.armor_heavy, 'secondary', 'armor'), armor_light: D2(B.armor_light, 'secondary', 'leather'), chest_runes: D2(B.chest_runes, 'glow', 'fx'),
  chest_core_tri: D2(B.chest_core_tri, 'glow', 'fx'), shoulder_wings: D2(B.shoulder_wings, 'secondary', 'armor', 'pair'), shoulder_crystal: D2(B.shoulder_crystal, 'glow', 'armor', 'pair'),
  cape_tattered: D2(B.cape_tattered, 'primary', 'cloth'), cape_long: D2(B.cape_long, 'primary', 'cloth'), cloak_feather: D2(B.cloak_feather, 'secondary', 'cloth'),
  sash: D2(B.sash, 'accent', 'cloth'), harness: D2(B.harness, 'secondary', 'leather'), quiver: D2(B.quiver, 'secondary', 'leather'), sheath_back: D2(B.sheath_back, 'secondary', 'leather'),
  wings_bat: D2(B.wings_bat, 'primary', 'leather', 'pair'), wings_crystal: D2(B.wings_crystal, 'glow', 'armor', 'pair'), wings_butterfly: D2(B.wings_butterfly, 'primary', 'cloth', 'pair'),
  wings_mech2: D2(B.wings_mech2, 'secondary', 'armor', 'pair'), tail_scorpion: D2(B.tail_scorpion, 'primary', 'armor'), tail_crystal: D2(B.tail_crystal, 'primary', 'armor'),
  back_ring: D2(B.back_ring, 'accent', 'armor'), back_portal: D2(B.back_portal, 'glow', 'fx'), spikes_back: D2(B.spikes_back, 'secondary', 'armor'),
  tabard: D2(B.tabard, 'primary', 'cloth'), scarf_long: D2(B.scarf_long, 'accent', 'cloth'), tubes_back: D2(B.tubes_back, 'secondary', 'armor'),
  // arms / legs
  claws_energy: D2(B.claws_energy, 'glow', 'fx', 'pair'), arm_shield: D2(B.arm_shield, 'secondary', 'armor', 'handL'), arm_drill: D2(B.arm_drill, 'secondary', 'armor', 'hand'),
  gauntlet_big: D2(B.gauntlet_big, 'secondary', 'armor', 'hand'), bracers_rune: D2(B.bracers_rune, 'accent', 'armor', 'pair'), leg_armor: D2(B.leg_armor, 'secondary', 'armor', 'pair'),
  boots_wing: D2(B.boots_wing, 'secondary', 'leather', 'pair'), boots_spike: D2(B.boots_spike, 'secondary', 'armor', 'pair'), roller_boots: D2(B.roller_boots, 'secondary', 'armor', 'pair'),
  tentacle_arms: D2(B.tentacle_arms, 'primary', 'skin', 'pair'),
  // held weapons
  hammer: D2(B.hammer, 'secondary', 'weapon', 'hand'), mace: D2(B.mace, 'secondary', 'weapon', 'hand'), halberd: D2(B.halberd, 'accent', 'weapon', 'hand'),
  trident: D2(B.trident, 'accent', 'weapon', 'hand'), chakram: D2(B.chakram, 'accent', 'weapon', 'hand'), twin_blades: D2(B.twin_blades, 'accent', 'weapon', 'pairR'),
  energy_bow: D2(B.energy_bow, 'glow', 'fx', 'hand'), sniper: D2(B.sniper, 'secondary', 'weapon', 'hand'), gatling: D2(B.gatling, 'secondary', 'weapon', 'hand'),
  cannon_shoulder: D2(B.cannon_shoulder, 'secondary', 'armor', 'hand'), wand: D2(B.wand, 'accent', 'weapon', 'hand'), tome_floating: D2(B.tome_floating, 'primary', 'leather', 'hand'),
  lantern: D2(B.lantern, 'glow', 'weapon', 'hand'), fan_blades: D2(B.fan_blades, 'accent', 'cloth', 'pairR'), scythe_double: D2(B.scythe_double, 'accent', 'weapon', 'hand'),
  gun_blade: D2(B.gun_blade, 'secondary', 'weapon', 'hand'), shield_tower: D2(B.shield_tower, 'secondary', 'armor', 'handL'), shield_energy: D2(B.shield_energy, 'glow', 'fx', 'handL'),
  // fx
  fx_fire_aura: D2(B.fx_fire_aura, 'glow', 'fx'), fx_ice_aura: D2(B.fx_ice_aura, 'glow', 'fx'), fx_void_aura: D2(B.fx_void_aura, 'glow', 'fx'),
  fx_light_rays: D2(B.fx_light_rays, 'glow', 'fx'), fx_leaves: D2(B.fx_leaves, 'glow', 'fx'), fx_bubbles: D2(B.fx_bubbles, 'glow', 'fx'),
  fx_glitch: D2(B.fx_glitch, 'glow', 'fx'), fx_sparks: D2(B.fx_sparks, 'glow', 'fx'), fx_smoke_trail: D2(B.fx_smoke_trail, '#6b6f78', 'fx'),
  fx_rings: D2(B.fx_rings, 'glow', 'fx'), fx_petals: D2(B.fx_petals, '#f7a6c8', 'fx'), fx_code_rain: D2(B.fx_code_rain, 'glow', 'fx'),
  fx_ember_float: D2(B.fx_ember_float, 'glow', 'fx'), fx_star_crown: D2(B.fx_star_crown, 'glow', 'fx'),
};

/** Every v2 PartType (CONTRACT_V2.md §2), in contract order. */
export const PART_TYPES_V2 = Object.freeze(Object.keys(DEF));
/** Wings may use up to 5k triangles, every other part 3k (high quality). */
export const PART_TRI_BUDGET = (type) => (/^wings_/.test(type) ? 5000 : 3000);

/**
 * Add one v2 PartSpec to a rig. part = { type, color?, side?: 'L'|'R'|'both', size?: 0.3..3, glow?: bool }.
 * Returns the first attached wrapper group (all wrappers of the part in group.userData.partGroups), or null.
 * Never throws; unknown types → console.warn + null.
 */
export function addPart2(rig, part, colors) {
  const type = part && part.type;
  let scoped = false;
  try {
    if (!rig || !rig.bones || !part || typeof type !== 'string') return null;
    const def = Object.prototype.hasOwnProperty.call(DEF, type) ? DEF[type] : null;
    if (!def) { console.warn('[parts2] unknown part type:', type); return null; }
    if (!Array.isArray(rig.updaters)) rig.updaters = [];
    if (!Array.isArray(rig.glowMats)) rig.glowMats = [];
    if (!Array.isArray(rig.materials)) rig.materials = [];
    const sp = part.side;
    let sides = [null];
    if (def.sided === 'pair') sides = sp === 'L' ? ['L'] : sp === 'R' ? ['R'] : ['L', 'R'];
    else if (def.sided === 'hand') sides = sp === 'both' ? ['R', 'L'] : sp === 'L' ? ['L'] : ['R'];
    else if (def.sided === 'handL') sides = sp === 'both' ? ['L', 'R'] : sp === 'R' ? ['R'] : ['L'];
    else if (def.sided === 'pairR') sides = sp === 'L' ? ['L'] : sp === 'R' ? ['R'] : ['R', 'L'];
    // own material scope: cached materials stay per rig even when called after the hero was built (tint never bleeds)
    try { if (typeof M.beginMatScope === 'function') { M.beginMatScope({ quality: qualityOf(rig) }); scoped = true; } } catch (e) { scoped = false; }
    const out = [];
    for (const s of sides) {
      const c = makeCtx(rig, part, colors, def, s, type);
      const before = rig.updaters.length;
      try { def.fn(c); } catch (e) {
        console.warn('[parts2] failed to build', type, e && e.message);
        for (const o of c.objs) o.parent && o.parent.remove(o);   // never leave half a part behind
        rig.updaters.length = Math.min(rig.updaters.length, before);
        c.objs.length = 0;
      }
      out.push(...c.objs);
    }
    if (!out.length) return null;
    rig.partGroups = rig.partGroups || [];
    rig.partGroups.push({ type, groups: out });
    out[0].userData.partGroups = out;
    out[0].userData.partType = type;
    return out[0];
  } catch (e) {
    console.warn('[parts2] addPart2 error', type, e && e.message);
    return null;
  } finally {
    if (scoped) { try { M.endMatScope(); } catch (e) { /* ignore */ } }
  }
}
