// NOVA LEJYON — procedural hero parts (helmets, armor, capes, wings, weapons, fx) built from three.js primitives.
// Exports: PART_TYPES (every PartType of the contract) and addPart(rig, part, colors).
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
      const L = layers(type + ':' + sub, build);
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
    hideFace() { if (rig.face) rig.face.visible = false; },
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

// ---------------------------------------------------------------- shared builders
const HEAD_SHELL = [0.122, 0.136, 0.135];
function capGeoms(full = 1.0, back = 1.95) { // hair cap: crown + sides/back leaving the face open
  return [
    T(sph(1, 18, 6, 0, TAU, 0, full), [0, 0.008, -0.004], [-0.12, 0, 0], [0.112, 0.13, 0.122]),
    T(sph(1, 16, 10, HALF + 0.95, TAU - 1.9, 0.35, back - 0.35), [0, 0.008, -0.004], [0, 0, 0], [0.112, 0.13, 0.122]),
  ];
}
function padGeoms() { // shoulder pauldron in shoulder-bone coords (outward +X)
  const dome = T(sph(0.095, 14, 8, 0, TAU, 0, 1.25), [0, 0, 0], [0, 0, 0], [1.08, 0.85, 1.05]);
  const rim = T(tor(0.091, 0.011, 4, 16), [0, 0.026, 0], [HALF, 0, 0], [1.08, 1.05, 1]);
  const layer2 = T(sph(0.08, 12, 6, 0, TAU, 0, 1.05), [0.03, -0.04, 0], [0, 0, -0.3], [1.08, 0.7, 1.02]);
  const P = [0.012, 0.016, 0], R = [0, 0, -0.42];
  return { main: xf([dome, layer2], P, R), acc: xf([rim], P, R) };
}
function bladeShape(L, w, tipL, baseW = w) { return poly([[0, -baseW], [L - tipL, -w], [L, 0], [L - tipL, w], [0, baseW]]); }
const along = (g, z, y = 0) => T(g, [0, y, z], [0, -HALF, 0]); // shape x-length → +Z
const rodZ = (rt, rb, len, z, seg = 8, y = 0) => T(cyl(rt, rb, len, seg), [0, y, z], [HALF, 0, 0]);
function spearGeoms() {
  return {
    dark: [rodZ(0.016, 0.017, 1.75, 0.33)],
    steel: [along(ext(new THREE.Shape().moveTo(0, 0).quadraticCurveTo(0.1, -0.055, 0.3, 0).quadraticCurveTo(0.1, 0.055, 0, 0), 0.01, 0.004), 1.22)],
    main: [rodZ(0.023, 0.018, 0.08, 1.19), T(box(0.012, 0.09, 0.012), [0, 0, 1.17]), rodZ(0.022, 0.02, 0.05, -0.53)],
    glow: [T(tor(0.02, 0.004, 4, 10), [0, 0, 1.12])],
  };
}

// ---------------------------------------------------------------- part builders
const B = {};

// ===== head =====
B.helmet_full = (c) => {
  c.hideFace();
  c.add('head', c.mk('a', () => ({
    main: [T(sph(1, 20, 14), [0, 0.006, 0], [0, 0, 0], HEAD_SHELL)],
    glow: [T(sph(1, 16, 3, HALF - 0.8, 1.6, 1.38, 0.24), [0, 0.006, 0], [0, 0, 0], [0.125, 0.139, 0.138])],
    metal: [T(box(0.022, 0.03, 0.24), [0, 0.137, -0.01]), T(box(0.018, 0.08, 0.08), [0.118, -0.06, 0.05], [0, 0.35, 0]),
      T(box(0.018, 0.08, 0.08), [-0.118, -0.06, 0.05], [0, -0.35, 0]), T(box(0.07, 0.03, 0.035), [0, -0.115, 0.1], [0.4, 0, 0]),
      ...[0, 1, 2].map(i => T(box(0.045, 0.005, 0.012), [0, -0.05 - i * 0.013, 0.128 - i * 0.004]))],
    acc: [T(cyl(0.1, 0.108, 0.04, 16, true), [0, -0.135, -0.005])],
  })));
};
B.helmet_visor = (c) => {
  c.add('head', c.mk('a', () => ({
    main: [T(sph(1, 20, 12, HALF + 0.75, TAU - 1.5, 0, 2.0), [0, 0.006, 0], [0, 0, 0], HEAD_SHELL),
      T(sph(1, 20, 5, 0, TAU, 0, 0.95), [0, 0.007, 0], [0, 0, 0], [0.123, 0.137, 0.136])],
    glass: [T(sph(1, 14, 6, HALF - 0.8, 1.6, 0.9, 1.1), [0, 0.006, 0], [0, 0, 0], [0.126, 0.14, 0.142])],
    metal: [T(cyl(0.035, 0.035, 0.025, 12), [0.125, 0, -0.005], [0, 0, HALF]), T(cyl(0.035, 0.035, 0.025, 12), [-0.125, 0, -0.005], [0, 0, HALF]),
      T(box(0.02, 0.025, 0.2), [0, 0.14, -0.02])],
    glow: [T(tor(0.025, 0.005, 4, 12), [0.139, 0, -0.005], [0, HALF, 0]), T(tor(0.025, 0.005, 4, 12), [-0.139, 0, -0.005], [0, HALF, 0])],
  })));
};
B.helmet_wolf = (c) => {
  c.hideFace();
  c.add('head', c.mk('a', () => {
    const ear = (sx) => T(cone(0.036, 0.1, 4), [sx * 0.07, 0.14, -0.02], [0, 0, -sx * 0.3], [1, 1, 0.55]);
    const inner = (sx) => T(cone(0.022, 0.07, 4), [sx * 0.068, 0.13, -0.008], [0, 0, -sx * 0.3], [1, 1, 0.3]);
    return {
      main: [T(sph(1, 20, 14), [0, 0.006, -0.005], [0, 0, 0], [0.122, 0.134, 0.135]), T(cyl(0.04, 0.062, 0.13, 6), [0, -0.035, 0.15], [HALF, 0, 0], [1, 1, 0.75]),
        ear(1), ear(-1), T(box(0.17, 0.022, 0.04), [0, 0.04, 0.12], [-0.25, 0, 0])],
      acc: [inner(1), inner(-1)],
      dark: [T(sph(0.018, 8, 6), [0, -0.02, 0.215])],
      white: [T(cone(0.008, 0.03, 4), [0.028, -0.078, 0.19], [PI, 0, 0]), T(cone(0.008, 0.03, 4), [-0.028, -0.078, 0.19], [PI, 0, 0])],
      glow: [T(box(0.036, 0.009, 0.012), [0.045, 0.015, 0.128], [0, 0, 0.3]), T(box(0.036, 0.009, 0.012), [-0.045, 0.015, 0.128], [0, 0, -0.3])],
    };
  }));
};
B.helmet_samurai = (c) => {
  c.add('head', c.mk('a', () => {
    const crest = new THREE.Shape();
    crest.moveTo(-0.15, 0.13); crest.quadraticCurveTo(-0.1, 0.0, 0, 0); crest.quadraticCurveTo(0.1, 0.0, 0.15, 0.13);
    crest.quadraticCurveTo(0.08, 0.035, 0, 0.032); crest.quadraticCurveTo(-0.08, 0.035, -0.15, 0.13);
    const layers = [0, 1, 2].map(i => T(cyl(0.126 + i * 0.016, 0.16 + i * 0.018, 0.05, 18, true, 0.95, TAU - 1.9), [0, -0.005 - i * 0.04, -0.005]));
    return {
      main: [T(sph(1, 18, 8, 0, TAU, 0, 1.5), [0, 0.012, 0], [0, 0, 0], [0.128, 0.14, 0.138]), T(sph(0.012, 8, 6), [0, 0.152, 0])],
      mainD: layers,
      acc: [T(ext(crest, 0.008, 0.002), [0, 0.07, 0.14], [-0.15, 0, 0]), T(box(0.18, 0.01, 0.05), [0, 0.045, 0.128], [0.3, 0, 0]),
        T(box(0.01, 0.06, 0.05), [0.135, 0.0, 0.07], [0, 0.6, 0]), T(box(0.01, 0.06, 0.05), [-0.135, 0.0, 0.07], [0, -0.6, 0])],
      aglow: [T(octa(0.014), [0, 0.078, 0.146])],
    };
  }));
};
B.mask_eye = (c) => {
  c.add('head', c.mk('a', () => ({
    main: [T(sph(1, 16, 3, HALF - 1.05, 2.1, 1.3, 0.32), [0, 0.004, 0], [0, 0, 0], [0.108, 0.125, 0.121]),
      T(tor(0.106, 0.006, 3, 24), [0, 0.01, 0], [HALF, 0, 0], [1, 1.08, 1]), T(sph(0.018, 8, 6), [0, 0.01, -0.117]),
      T(box(0.012, 0.06, 0.004), [0.012, -0.022, -0.119], [0, 0, 0.25]), T(box(0.012, 0.06, 0.004), [-0.012, -0.022, -0.119], [0, 0, -0.25])],
    glow: [T(sph(0.022, 10, 6), [0.04, 0.008, 0.12], [0, 0, 0.2], [1.35, 0.65, 0.4]), T(sph(0.022, 10, 6), [-0.04, 0.008, 0.12], [0, 0, -0.2], [1.35, 0.65, 0.4])],
  })));
};
const maskShell = () => T(sph(1, 18, 12, HALF - 1.3, 2.6, 0.45, 2.05), [0, 0, 0.002], [0, 0, 0], [0.112, 0.128, 0.122]);
B.mask_full = (c) => {
  c.hideFace();
  c.add('head', c.mk('a', () => ({
    main: [maskShell()],
    glow: [T(sph(0.026, 10, 6), [0.042, 0.012, 0.117], [0, 0, 0.25], [1.4, 0.55, 0.35]), T(sph(0.026, 10, 6), [-0.042, 0.012, 0.117], [0, 0, -0.25], [1.4, 0.55, 0.35])],
    dark: [0, 1, 2].map(i => T(box(0.045, 0.005, 0.008), [0, -0.05 - i * 0.013, 0.118 - i * 0.005])),
    acc: [T(octa(0.012), [0, 0.07, 0.115], [0, 0, 0], [0.7, 1.3, 0.4])],
  })));
};
B.mask_grin = (c) => {
  c.hideFace();
  c.add('head', c.mk('a', () => {
    const teeth = [];
    for (let i = -4; i <= 4; i++) { const a = i * 0.1; teeth.push(T(box(0.012, 0.02, 0.01), [Math.sin(a) * 0.113, -0.06 + 0.0012 * i * i, Math.cos(a) * 0.116], [0, a, 0])); }
    return {
      main: [maskShell()],
      dark: [T(sph(1, 14, 2, HALF - 0.6, 1.2, 1.93, 0.26), [0, 0, 0.003], [0, 0, 0], [0.114, 0.13, 0.124])],
      white: teeth,
      glow: [T(sph(0.026, 10, 6), [0.042, 0.014, 0.117], [0, 0, 0.38], [1.4, 0.5, 0.35]), T(sph(0.026, 10, 6), [-0.042, 0.014, 0.117], [0, 0, -0.38], [1.4, 0.5, 0.35])],
    };
  }));
};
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
B.chest_plate = (c) => {
  c.add('chest', c.mk('a', () => {
    const front = patch(14, 8, (u, v) => {
      const xn = u * 2 - 1, ax = Math.abs(xn);
      const yb = -0.03 + 0.1 * Math.pow(ax, 1.2), yt = 0.33 - 0.025 * ax - 0.035 * Math.exp(-Math.pow(xn / 0.18, 2));
      return torsoPt(xn * 1.15, lerp(yb, yt, v), 0.016);
    }, [0, 0.15, 0]);
    const back = patch(12, 6, (u, v) => { const xn = u * 2 - 1, ax = Math.abs(xn); return torsoPt(PI + xn * 1.05, lerp(0.05 + 0.06 * ax, 0.31 - 0.02 * ax, v), 0.014); }, [0, 0.15, 0]);
    const chev = poly([[-0.06, 0.25], [0, 0.2], [0.06, 0.25], [0.06, 0.22], [0, 0.17], [-0.06, 0.22]]);
    const zf = torsoPt(0, 0.21, 0.02)[2];
    return {
      mainD: [front, back],
      acc: [T(ext(chev, 0.01, 0.002), [0, 0, zf + 0.004]), T(box(0.2, 0.012, 0.03), [0, 0.31, torsoPt(0, 0.31, 0.02)[2] - 0.01])],
      glow: [T(octa(0.018), [0, 0.12, torsoPt(0, 0.12, 0.02)[2] + 0.002], [0, 0, 0], [1, 1.3, 0.5])],
    };
  }));
};
B.chest_gem = (c) => {
  c.add('chest', c.mk('a', () => {
    const z = torsoPt(0, 0.165, 0.004)[2];
    return {
      metal: [T(cyl(0.045, 0.05, 0.022, 6), [0, 0.165, z], [HALF, 0, 0]), ...[0, 1, 2, 3].map(i => T(box(0.008, 0.03, 0.01), [Math.cos(i * HALF + 0.785) * 0.045, 0.165 + Math.sin(i * HALF + 0.785) * 0.045, z + 0.012], [0, 0, i * HALF + 0.785 - HALF]))],
      main: [T(octa(1), [0, 0.165, z + 0.014], [0, 0, 0], [0.03, 0.043, 0.018])],
    };
  }));
};
B.shoulder_pads = (c) => { c.add('sh', c.mk('a', () => padGeoms())); };
B.shoulder_spikes = (c) => {
  c.add('sh', c.mk('a', () => {
    const p = padGeoms();
    const sp = [spike([0.0, 0.09, 0], [0.3, 1, 0], 0.02, 0.11), spike([0.045, 0.07, 0.045], [0.6, 0.8, 0.3], 0.017, 0.085), spike([0.045, 0.07, -0.045], [0.6, 0.8, -0.3], 0.017, 0.085)];
    return { main: p.main, acc: p.acc, metal: xf(sp, [0.012, 0.016, 0], [0, 0, -0.42]) };
  }));
};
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
function capeTop(c) {
  return c.mk('top', () => ({
    acc: [sweep([[0.165, 0.29, 0.06], [0.13, 0.31, -0.07], [0, 0.315, -0.13], [-0.13, 0.31, -0.07], [-0.165, 0.29, 0.06]], 14, 6, () => 0.016)],
    aglow: [T(sph(0.024, 10, 8), [0.17, 0.285, 0.07]), T(sph(0.024, 10, 8), [-0.17, 0.285, 0.07])],
  }));
}
function addCloth(c, where, at, opt, mats) {
  const cl = cloth(c, opt);
  const g = new THREE.Group(); g.position.set(at[0], at[1], at[2]);
  for (const m of mats) g.add(c.mesh(cl.geometry, m));
  c.add(where, g);
  c.tick((dt, t) => cl.update(dt, t));
  return g;
}
B.cape = (c) => {
  addCloth(c, 'chest', [0, 0.3, -0.135], { w: 0.42, h: 1.0, cols: 6, rows: 10, flare: f => 1 + 0.55 * f, wrap: 0.07, lift: 1 }, [c.mat('main'), c.mat('lining')]);
  c.add('chest', capeTop(c));
};
B.cape_holo = (c) => {
  const fill = c.own({ color: c.mainHex, additive: true, opacity: 0.26, side: 'double', intensity: 1.2 });
  const wire = c.own({ color: shadeHex(c.mainHex, 0.4), additive: true, opacity: 0.55, wire: true, intensity: 2 });
  addCloth(c, 'chest', [0, 0.3, -0.135], { w: 0.42, h: 1.0, cols: 6, rows: 10, flare: f => 1 + 0.55 * f, wrap: 0.07, lift: 0.9, wave: 0.07 }, [fill, wire]);
  c.add('chest', c.mk('top', () => ({ glow: [sweep([[0.165, 0.29, 0.06], [0.13, 0.31, -0.07], [0, 0.315, -0.13], [-0.13, 0.31, -0.07], [-0.165, 0.29, 0.06]], 14, 5, () => 0.009)] })));
  c.tick((dt, t) => { const gl = Math.sin(t * 23) > 0.96 ? 0.4 : 1; fill.opacity = (0.22 + 0.06 * Math.sin(t * 5)) * gl; wire.opacity = (0.45 + 0.15 * Math.sin(t * 3.3)) * gl; });
};
B.wing_cape = (c) => {
  addCloth(c, 'chest', [0, 0.3, -0.135], {
    w: 0.44, h: 1.1, cols: 12, rows: 10, flare: f => 1 + 1.5 * Math.pow(f, 0.85), wrap: 0.06, lift: 1.1, wave: 0.06, swayX: 0.3,
    len: xn => (0.8 + 0.2 * Math.abs(Math.cos(xn * PI * 2))) * (1 - 0.32 * xn * xn),
  }, [c.mat('main'), c.mat('lining')]);
  c.add('chest', capeTop(c));
};
B.scarf = (c) => {
  c.add('chest', c.mk('a', () => ({ main: [T(tor(0.065, 0.026, 6, 16), [0, 0.318, -0.005], [HALF + 0.12, 0, 0], [1, 1.1, 1]), T(sph(0.032, 10, 8), [0.03, 0.3, -0.085])] })));
  const m = c.mat('mainD');
  addCloth(c, 'chest', [0.018, 0.29, -0.09], { w: 0.075, h: 0.55, cols: 2, rows: 8, wrap: 0, lift: 1.9, wave: 0.22, theta0: 0.25, swayX: 0.4 }, [m]);
  addCloth(c, 'chest', [0.06, 0.29, -0.085], { w: 0.065, h: 0.45, cols: 2, rows: 8, wrap: 0, lift: 2.1, wave: 0.26, theta0: 0.32, swayX: 0.45 }, [m]);
};
B.belt = (c) => {
  c.add('hips', c.mk('a', () => {
    const pouches = [0.95, 1.6, 2.35, -0.95, -1.6, -2.35].map(a => T(box(0.045, 0.052, 0.034), [Math.sin(a) * 0.158, 0.058, Math.cos(a) * 0.128], [0, a, 0]));
    return {
      main: [T(lathe([[0.148, 0.04], [0.156, 0.04], [0.156, 0.09], [0.148, 0.09], [0.148, 0.04]], 20), [0, 0, 0], [0, 0, 0], [1, 1, 0.8]), ...pouches],
      acc: [T(box(0.065, 0.056, 0.02), [0, 0.065, 0.128])], glow: [T(box(0.03, 0.02, 0.006), [0, 0.065, 0.139])],
    };
  }));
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
B.wings_mech = (c) => {
  const grp = c.mk('a', () => {
    const blades = [], strips = [];
    const Ls = [0.62, 0.72, 0.6, 0.46], As = [0.55, 0.2, -0.12, -0.45];
    for (let i = 0; i < 4; i++) {
      const L = Ls[i];
      const sh = poly([[0, -0.03], [L * 0.85, -0.022], [L, 0.0], [L * 0.9, 0.032], [0, 0.036]]);
      blades.push(T(ext(sh, 0.012, 0.003), [0.02, 0, -0.012 * i], [0, 0.35, As[i]]));
      strips.push(T(box(L * 0.6, 0.006, 0.02), [0.02 + Math.cos(As[i]) * L * 0.45 * Math.cos(0.35), Math.sin(As[i]) * L * 0.45, -0.012 * i - Math.cos(As[i]) * L * 0.45 * Math.sin(0.35)], [0, 0.35, As[i]]));
    }
    return { main: blades, glow: strips, metal: [T(cyl(0.035, 0.035, 0.05, 10), [0, 0, 0], [HALF, 0, 0]), T(box(0.08, 0.03, 0.03), [-0.04, 0, 0.01])] };
  });
  grp.position.set(0.07, 0.24, -0.165);
  const h = new THREE.Group(); h.add(grp); c.add('chest', h);
  const ph = c.side === 'R' ? 0.4 : 0;
  c.tick((dt, t) => { grp.rotation.y = Math.sin(t * 1.4 + ph) * 0.05; grp.rotation.z = Math.sin(t * 1.4 + 1 + ph) * 0.04; });
};
B.wings_feather = (c) => {
  const grp = c.mk('a', () => {
    const curve = new THREE.CatmullRomCurve3([[0, 0, 0], [0.22, 0.12, -0.04], [0.48, 0.2, -0.08], [0.72, 0.12, -0.1], [0.86, 0.0, -0.1]].map(p => new THREE.Vector3(...p)));
    const feather = (L, w) => { const s = new THREE.Shape(); s.moveTo(0, 0); s.quadraticCurveTo(L * 0.5, w, L, 0); s.quadraticCurveTo(L * 0.5, -w * 0.6, 0, 0); return ext(s, 0.005, 0, 5); };
    const prim = [], cov = [];
    for (let i = 0; i < 12; i++) {
      const u = 0.12 + 0.88 * i / 11, p = curve.getPointAt(u);
      prim.push(T(feather(0.28 + 0.32 * u, 0.05), [p.x, p.y, p.z - 0.004 * i - 0.01], [0, 0, -1.75 + 1.25 * u]));
      if (i % 2 === 0) cov.push(T(feather(0.16 + 0.12 * u, 0.045), [p.x, p.y + 0.01, p.z + 0.008], [0, 0, -1.6 + 1.1 * u]));
    }
    return { main: [sweep(curve, 14, 7, u => 0.03 * (1 - u) + 0.01), ...prim], main2: cov };
  });
  grp.position.set(0.06, 0.25, -0.15); grp.scale.setScalar(0.85);
  const h = new THREE.Group(); h.add(grp); c.add('chest', h);
  c.tick((dt, t) => { grp.rotation.y = 0.45 + Math.sin(t * 1.8) * 0.07; grp.rotation.z = Math.sin(t * 1.8) * 0.06; });
};
B.wings_energy = (c) => {
  const geo = G('wings_energy:panels', () => {
    const shapes = [
      poly([[0, 0], [0.3, 0.3], [0.8, 0.45], [0.62, 0.22], [0.9, 0.12], [0.32, -0.04]]),
      poly([[0, -0.02], [0.35, 0.02], [0.78, -0.08], [0.55, -0.12], [0.72, -0.26], [0.25, -0.12]]),
      poly([[0, -0.05], [0.25, -0.15], [0.48, -0.42], [0.3, -0.32], [0.32, -0.5], [0.12, -0.2]]),
    ];
    return merge(shapes.map((s, i) => T(new THREE.ShapeGeometry(s), [0.02, 0, -0.02 * i], [0, 0.4, 0])));
  });
  const fm = c.own({ color: c.mainHex, additive: true, opacity: 0.45, side: 'double', intensity: 2 });
  const panel = c.mesh(geo, fm);
  const spines = c.mk('spine', () => ({ main: [sweep([[0, 0, 0], [0.35, 0.18, -0.12], [0.8, 0.42, -0.3]], 10, 4, u => 0.008 * (1 - u) + 0.002), sweep([[0, 0, 0], [0.4, 0.0, -0.16], [0.72, -0.08, -0.29]], 10, 4, u => 0.007 * (1 - u) + 0.002)] }));
  const grp = new THREE.Group(); grp.add(panel, spines); grp.position.set(0.06, 0.24, -0.16);
  const h = new THREE.Group(); h.add(grp); c.add('chest', h);
  c.tick((dt, t) => { fm.opacity = 0.32 + 0.16 * Math.sin(t * 4); const s = 1 + 0.035 * Math.sin(t * 4); grp.scale.setScalar(s); grp.rotation.y = Math.sin(t * 1.6) * 0.08; });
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
B.gauntlets = (c) => {
  c.add('fore', c.mk('a', () => ({
    main: [lathe([[0.047, -0.258], [0.058, -0.24], [0.061, -0.16], [0.056, -0.1], [0.05, -0.085]], 12)],
    acc: [T(box(0.012, 0.12, 0.022), [0.06, -0.17, 0]), spike([0.062, -0.12, 0], [1, 0.7, 0], 0.011, 0.05, 4)],
    glow: [T(tor(0.06, 0.005, 4, 16), [0, -0.205, 0], [HALF, 0, 0])],
  })));
  c.add('hand', c.mk('k', () => ({ acc: [T(box(0.062, 0.018, 0.075), [0, -0.095, 0.01])], main: [T(box(0.012, 0.06, 0.07), [0.043, -0.05, 0.005])] })));
};
B.boxing_gloves = (c) => {
  c.add('hand', c.mk('a', () => ({
    main: [T(sph(0.07, 14, 10), [0, -0.06, 0.02], [0, 0, 0], [1, 1.15, 1.25]), T(sph(0.03, 10, 8), [-0.055, -0.045, 0.05], [0.3, 0, 0], [1, 1.4, 1])],
    sec: [T(cyl(0.055, 0.058, 0.07, 12), [0, 0.0, 0])], acc: [T(tor(0.057, 0.008, 4, 14), [0, -0.015, 0], [HALF, 0, 0])],
  })));
};
B.bracers = (c) => {
  c.add('fore', c.mk('a', () => ({
    main: [lathe([[0.044, -0.24], [0.054, -0.235], [0.056, -0.13], [0.048, -0.125], [0.044, -0.24]], 12)],
    glow: [T(tor(0.056, 0.004, 4, 16), [0, -0.18, 0], [HALF, 0, 0])], aglow: [T(octa(0.013), [0.058, -0.18, 0])],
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
function bootGeoms() {
  return {
    dark: [T(box(0.12, 0.025, 0.28), [0, -0.064, 0.05])],
    main: [T(sph(1, 12, 8), [0, -0.035, 0.055], [0, 0, 0], [0.062, 0.045, 0.13]), T(sph(1, 10, 8), [0, -0.03, -0.035], [0, 0, 0], [0.056, 0.052, 0.055])],
    acc: [T(sph(1, 12, 8), [0, -0.04, 0.135], [0, 0, 0], [0.063, 0.04, 0.065])],
  };
}
B.boots_armored = (c) => {
  c.add('foot', c.mk('a', bootGeoms));
  c.add('shin', c.mk('shaft', () => ({ main: [T(cyl(0.074, 0.062, 0.2, 10, true, -1.25, 2.5), [0, -0.32, 0])], acc: [T(tor(0.058, 0.01, 4, 14), [0, -0.415, 0], [HALF, 0, 0]), T(box(0.012, 0.16, 0.012), [0, -0.32, 0.072])] })));
};
B.jet_boots = (c) => {
  const b = c.mk('a', () => { const g = bootGeoms(); return { ...g, metal: [T(cyl(0.025, 0.036, 0.05, 10), [0, -0.085, -0.04])], glow: [T(tor(0.026, 0.005, 4, 10), [0, -0.11, -0.04], [HALF, 0, 0])], acc: [...g.acc, T(box(0.008, 0.04, 0.08), [0.058, -0.02, -0.02]), T(box(0.008, 0.04, 0.08), [-0.058, -0.02, -0.02])] }; });
  const fg = G('jet_boots:flame', () => { const a = cone(0.028, 0.16, 8); a.rotateX(PI); a.translate(0, -0.08, 0); return a; });
  const fm = c.own({ color: c.glowHex, additive: true, opacity: 0.75, intensity: 2.4 });
  const flame = c.mesh(fg, fm); flame.position.set(0, -0.11, -0.04); b.add(flame);
  c.add('foot', b);
  const track = tracker(c.rig); const ph = c.side === 'R' ? 1.7 : 0;
  c.tick((dt, t) => { const m = track(dt); const boost = clamp(Math.abs(m.up) * 0.4 + Math.abs(m.fwd) * 0.05, 0, 1.3); flame.scale.set(1, 0.3 + boost + 0.2 * Math.sin(t * 41 + ph), 1); fm.opacity = 0.55 + 0.2 * Math.sin(t * 31 + ph); });
};
B.greaves = (c) => {
  c.add('shin', c.mk('a', () => ({
    mainD: [T(cyl(0.074, 0.058, 0.36, 10, true, -1.25, 2.5), [0, -0.21, 0])],
    acc: [T(sph(0.055, 10, 8, 0, TAU, 0, HALF), [0, 0, 0.04], [HALF, 0, 0]), T(box(0.01, 0.3, 0.012), [0, -0.2, 0.073])],
  })));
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
B.sword = (c) => weapon(c, c.mk('a', () => ({
  steel: [along(ext(bladeShape(0.74, 0.03, 0.12, 0.027), 0.008, 0.004), 0.1)], main: [T(box(0.04, 0.17, 0.035), [0, 0, 0.085]), T(sph(0.026, 8, 6), [0, 0, -0.085])],
  dark: [rodZ(0.017, 0.019, 0.15, 0)], glow: [T(box(0.02, 0.006, 0.45), [0, 0, 0.38])],
})), -0.25);
B.katana = (c) => weapon(c, c.mk('a', () => {
  const s = new THREE.Shape(); s.moveTo(0, -0.016); s.quadraticCurveTo(0.45, -0.012, 0.84, 0.035); s.lineTo(0.9, 0.062); s.quadraticCurveTo(0.45, 0.03, 0, 0.016); s.closePath();
  return {
    steel: [along(ext(s, 0.006, 0.003, 10), 0.14)], main: [T(cyl(0.038, 0.038, 0.007, 12), [0, 0, 0.133], [HALF, 0, 0]), T(sph(0.019, 8, 6), [0, 0, -0.118])],
    acc: [T(box(0.014, 0.03, 0.014), [0, 0, 0.143])], dark: [rodZ(0.016, 0.017, 0.24, 0.01)], sec: [-0.08, -0.03, 0.02, 0.07, 0.11].map(z => T(tor(0.017, 0.003, 3, 8), [0, 0, z])),
  };
}), -0.3);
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
B.spear = (c) => weapon(c, c.mk('a', spearGeoms), -0.15);
B.banner_spear = (c) => {
  const grp = c.mk('a', spearGeoms);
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
B.staff = (c) => {
  const grp = c.mk('a', () => {
    const prongs = [0, 1, 2].map(i => { const a = i / 3 * TAU; return spike([Math.sin(a) * 0.03, 0.99, Math.cos(a) * 0.03], [Math.sin(a) * 0.35, 1, Math.cos(a) * 0.35], 0.01, 0.15, 4); });
    return { main: [T(cyl(0.018, 0.021, 1.55, 8), [0, 0.2, 0])], acc: [T(cyl(0.026, 0.026, 0.05, 8), [0, 0.97, 0]), T(tor(0.065, 0.01, 6, 18), [0, 1.1, 0]), T(cone(0.02, 0.06, 6), [0, -0.6, 0], [PI, 0, 0]), ...prongs] };
  });
  const gem = c.mk('gem', () => ({ glow: [T(octa(0.04), [0, 0, 0], [0, 0, 0], [1, 1.4, 1])] })); gem.position.y = 1.1; grp.add(gem);
  weapon(c, grp, 0.05);
  c.tick((dt, t) => { gem.rotation.y = t * 1.5; gem.position.y = 1.1 + Math.sin(t * 2.2) * 0.012; });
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
B.bow = (c) => weapon(c, c.mk('a', () => {
  const limb = sweep([[0, -0.6, -0.13], [0, -0.42, -0.03], [0, -0.2, 0.04], [0, 0, 0.06], [0, 0.2, 0.04], [0, 0.42, -0.03], [0, 0.6, -0.13]], 24, 6, u => 0.011 + 0.012 * Math.pow(1 - Math.abs(2 * u - 1), 1.5));
  const o = [0, 0, -0.06];
  return {
    main: xf([limb], o), acc: xf([T(sph(0.014, 8, 6), [0, 0.6, -0.13]), T(sph(0.014, 8, 6), [0, -0.6, -0.13])], o),
    white: xf([T(cyl(0.0025, 0.0025, 1.2, 4), [0, 0, -0.132])], o), dark: xf([T(cyl(0.022, 0.022, 0.12, 8), [0, 0, 0.06])], o),
    glow: xf([T(octa(0.012), [0, 0.3, 0.035]), T(octa(0.012), [0, -0.3, 0.035])], o),
  };
}), 0);
B.pistol = (c) => weapon(c, c.mk('a', () => ({
  dark: [T(box(0.028, 0.1, 0.042), [0, -0.025, -0.01], [0.25, 0, 0]), rodZ(0.011, 0.011, 0.05, 0.16, 8, 0.05), T(box(0.006, 0.02, 0.006), [0, 0.015, 0.035])],
  main: [T(box(0.032, 0.04, 0.17), [0, 0.045, 0.055])], metal: [T(box(0.034, 0.025, 0.16), [0, 0.072, 0.06])],
  glow: [T(tor(0.017, 0.004, 4, 10), [0, 0.05, 0.13]), T(tor(0.017, 0.004, 4, 10), [0, 0.05, 0.15])], acc: [T(box(0.008, 0.01, 0.01), [0, 0.09, 0.13])],
})), 0);
B.rifle = (c) => weapon(c, c.mk('a', () => ({
  main: [T(box(0.045, 0.07, 0.42), [0, 0.05, 0.13])],
  dark: [T(box(0.04, 0.075, 0.22), [0, 0.03, -0.17], [-0.08, 0, 0]), rodZ(0.013, 0.015, 0.32, 0.5, 10, 0.055), T(box(0.03, 0.11, 0.055), [0, -0.03, 0.2], [0.2, 0, 0]), T(box(0.028, 0.08, 0.04), [0, -0.01, 0], [0.25, 0, 0])],
  metal: [rodZ(0.022, 0.022, 0.05, 0.665, 8, 0.055), rodZ(0.02, 0.02, 0.15, 0.13, 10, 0.11)],
  glow: [rodZ(0.017, 0.017, 0.004, 0.207, 10, 0.11), T(box(0.047, 0.008, 0.2), [0, 0.065, 0.13])],
})), 0);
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

export const PART_TYPES = Object.keys(DEF);

/**
 * Add one PartSpec to a rig. part = { type, color?, side?: 'L'|'R'|'both', size?: 0.5..2, glow?: bool }.
 * Returns the array of wrapper groups that were attached (or null). Never throws.
 */
export function addPart(rig, part, colors) {
  const type = part && part.type;
  try {
    if (!rig || !rig.bones || !part) return null;
    const def = Object.prototype.hasOwnProperty.call(DEF, type) ? DEF[type] : null;
    if (!def) { console.warn('[parts] unknown part type:', type); return null; }
    if (!Array.isArray(rig.updaters)) rig.updaters = [];
    if (!Array.isArray(rig.glowMats)) rig.glowMats = [];
    if (!Array.isArray(rig.materials)) rig.materials = [];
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
    rig.partGroups = rig.partGroups || [];
    rig.partGroups.push({ type, groups: out });
    return out;
  } catch (e) {
    console.warn('[parts] addPart error', type, e && e.message);
    return null;
  }
}
