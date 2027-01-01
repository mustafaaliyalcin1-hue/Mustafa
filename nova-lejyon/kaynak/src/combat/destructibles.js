// src/combat/destructibles.js — owner: destruct (CONTRACT_V2.md §6)
// Arena-themed breakable props for battles: wooden / cargo crates, classic / tech / ruined pillars, guardian statues,
// parked hover-cars, tech consoles, crystal clusters, magma rocks, ice spires, explosive barrels and energy cores.
//
//   populate(ctx, arenaId, opts?) → system   (also sets ctx.destruct = system; opts: {quality, count, seed})
//   areaHit(ctx, center, radius, force, opts?) → number of props hit   (force ≈ hit multiplier: 1 = basic hit, 2-3 heavy,
//                                                  skills 2-9; values > 30 are treated as raw damage and divided by 100;
//                                                  opts: {src: Unit} credits the attacker for explosion kills)
//   update(dt)   dispose()                       (module-level: operate on the most recently populated system)
//
//   system = { props, areaHit(center, radius, force, opts), collide(pos, radius) → bool, update(dt), dispose(),
//              hitProp(prop, dmg, src), stats(), root (THREE.Group), quality, arenaId, theme }
//
// Rendering (v3 graphics): every prop kind is ONE merged, vertex-coloured geometry drawn as an InstancedMesh (plus one
// for true emissive parts on some kinds). Per-vertex attributes carry roughness/metalness/self-glow/surface pattern
// (wood planks, metal panels, stone, crystal, magma veins, ice, hazard stripes) and a "part" id: medium+ geometries also
// contain the broken STUMP (jagged stub with hot fracture faces) which the shader swaps in when the prop breaks, so a
// broken prop costs no extra draw call. Damage draws procedural CRACKS (glowing on crystal/magma/energy kinds) before
// the prop breaks. Debris is one pooled InstancedMesh of fractured chunks with an inner-face colour (raw wood, fresh
// stone, molten core...), heat glow that cools, bounce + settle + sink; scorch / rubble / contact-shadow decals share one
// pooled InstancedMesh with a tiny procedural shader. So a whole arena of props costs ~6-12 draw calls; update()
// allocates nothing.
import * as THREE from 'three';
import { ConvexGeometry } from 'three/examples/jsm/geometries/ConvexGeometry.js';
import * as Ev from '../core/events.js';
import * as RenderM from '../core/render.js';

// ---------------------------------------------------------------- helpers
const fin = (v, d) => (typeof v === 'number' && Number.isFinite(v) ? v : d);
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
function hashStr(s) { let h = 2166136261; s = String(s); for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
function mulberry(seed) { let a = seed >>> 0; return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const isPos = (v) => !!v && typeof v === 'object' && typeof v.x === 'number' && typeof v.z === 'number' && !v.scene && !v.units;
function call(obj, fn, ...args) { try { const f = obj?.[fn]; return typeof f === 'function' ? f.apply(obj, args) : undefined; } catch (e) { return undefined; } }
// position hash (shared vertices of a mesh hash identically → displaced meshes stay closed)
const hpos = (x, y, z) => { const v = Math.sin(Math.round(x * 997) * 12.9898 + Math.round(y * 997) * 78.233 + Math.round(z * 997) * 37.719) * 43758.5453; return v - Math.floor(v); };

// scratch objects (shared by every system; JS is single-threaded)
const _m = new THREE.Matrix4(), _p = new THREE.Vector3(), _q = new THREE.Quaternion(), _s = new THREE.Vector3();
const _dq = new THREE.Quaternion(), _ax = new THREE.Vector3(), _c = new THREE.Color(), _c2 = new THREE.Color(), _e = new THREE.Euler();
const _WHITE = new THREE.Color(1, 1, 1);

// ---------------------------------------------------------------- prop kinds
export const PROP_KINDS = {
  crate:    { name: 'Kasa',           hp: 3,  radius: 0.72, height: 1.15, debris: 8,  chunk: 0.22, sound: 'metal', pitch: 0.55, dust: '#b49a76' },
  pillar:   { name: 'Taş Sütun',      hp: 8,  radius: 0.62, height: 3.3,  debris: 12, chunk: 0.3,  sound: 'hit_heavy', pitch: 0.6, dust: '#a7a39a' },
  car:      { name: 'Hover Araba',    hp: 10, radius: 1.45, height: 1.5,  debris: 12, chunk: 0.28, sound: 'metal', pitch: 0.8, dust: '#7c808a',
              explosive: { radius: 4.2, power: 2.6, fuse: 0.35 } },
  console:  { name: 'Teknoloji Konsolu', hp: 5, radius: 0.72, height: 1.3, debris: 9,  chunk: 0.2,  sound: 'metal', pitch: 1.15, dust: '#8a96a8' },
  crystal:  { name: 'Kristal Kümesi', hp: 4,  radius: 0.85, height: 2.2,  debris: 12, chunk: 0.2,  sound: 'crystal', pitch: 1, dust: '#cfe6ff' },
  lavarock: { name: 'Lav Kayası',     hp: 7,  radius: 0.95, height: 1.5,  debris: 10, chunk: 0.3,  sound: 'hit_heavy', pitch: 0.5, dust: '#5a4038' },
  icespire: { name: 'Buz Kulesi',     hp: 5,  radius: 0.66, height: 2.7,  debris: 11, chunk: 0.22, sound: 'crystal', pitch: 0.75, dust: '#e4f6ff' },
  barrel:   { name: 'Patlayıcı Varil', hp: 2, radius: 0.52, height: 1.15, debris: 7,  chunk: 0.2,  sound: 'explosion', pitch: 1, dust: '#6b5a50',
              explosive: { radius: 4.5, power: 2.4, fuse: 0.14 } },
  core:     { name: 'Enerji Çekirdeği', hp: 3, radius: 0.7, height: 1.7, debris: 9,  chunk: 0.2,  sound: 'explosion', pitch: 0.8, dust: '#8fdfff',
              explosive: { radius: 5.5, power: 3.0, fuse: 0.2 } },
  statue:   { name: 'Taş Muhafız Heykeli', hp: 9, radius: 0.72, height: 3.1, debris: 14, chunk: 0.3, sound: 'hit_heavy', pitch: 0.55, dust: '#b0a898' },
};
export const PROP_KIND_IDS = Object.keys(PROP_KINDS);

// default palette per kind; arena themes override some keys
const BASE_COLORS = {
  crate: { a: '#8a5a2b', b: '#4a3018', c: '#c9a24a' },
  pillar: { a: '#9c978c', b: '#6f6a61', c: '#b8b2a5' },
  car: { a: '#2c5f9e', b: '#12161f', c: '#3ff0ff', d: '#ffdf6a', e: '#ff3344' },
  console: { a: '#4a5262', b: '#262b35', c: '#38e8ff', d: '#ff9d2e' },
  crystal: { a: '#4b4f5c', b: '#8fd3ff', c: '#c9a6ff' },
  lavarock: { a: '#2a1f1d', b: '#ff5a12', c: '#ffb040' },
  icespire: { a: '#b8e6ff', b: '#e8f8ff', c: '#7cc4f0' },
  barrel: { a: '#b8281f', b: '#3a2a24', c: '#ffd21a' },
  core: { a: '#3c4350', b: '#1d222b', c: '#5cf2ff' },
  statue: { a: '#a49c8c', b: '#6f685c', c: '#e0b85a' },
};

// ---------------------------------------------------------------- arena themes
// kinds: weighted picks; colors: per-kind palette overrides; variant: per-kind model variant
// (crate: wood|metal, pillar: classic|tech|ruin); snow / moss: tint upward faces; hq: kinds only picked on high/ultra.
const T = (kinds, colors = {}, extra = {}) => ({ kinds, colors, variant: {}, ...extra });
export const THEMES = {
  // v1
  sehir:   T({ crate: 3, car: 3, barrel: 2, console: 2, pillar: 1 }, { car: { a: '#a8233a' }, console: { c: '#ff3ad2' }, pillar: { a: '#5d6370', b: '#3a3f4a', c: '#ff3ad2' } },
    { variant: { pillar: 'tech' } }),
  ussu:    T({ console: 3, crate: 2, core: 2, barrel: 2, pillar: 1 }, { crate: { a: '#5b6472', b: '#2b313b', c: '#ffcc33' }, pillar: { a: '#7d8796', b: '#4a5260', c: '#ffcc33' } },
    { variant: { crate: 'metal', pillar: 'tech' } }),
  buzul:   T({ icespire: 4, crystal: 2, crate: 2, barrel: 1 }, { crystal: { a: '#9fb7c8', b: '#bff0ff', c: '#e6fbff' }, crate: { a: '#7a5634', b: '#3f2c1c' } }, { snow: '#eef7ff' }),
  volkan:  T({ lavarock: 4, pillar: 2, barrel: 2, crystal: 1 }, { pillar: { a: '#3a302c', b: '#24201d', c: '#ff6a1a' }, crystal: { a: '#2a1f1d', b: '#ff4a1a', c: '#ffb347' } },
    { variant: { pillar: 'ruin' } }),
  uzay:    T({ console: 3, core: 2, crate: 2, car: 1, barrel: 1 }, { crate: { a: '#d8dde6', b: '#7a8494', c: '#ff7a1a' }, car: { a: '#e3e7ee', c: '#9d7bff' } },
    { variant: { crate: 'metal' } }),
  orman:   T({ crystal: 4, pillar: 2, crate: 1 }, { pillar: { a: '#6e7d66', b: '#4b5a44', c: '#94a38a' }, crystal: { a: '#3c4a3a', b: '#5effc2', c: '#b07cff' } },
    { variant: { pillar: 'ruin' }, moss: '#4f7f38' }),
  zaman:   T({ pillar: 4, crystal: 2, core: 1, statue: 1 }, { pillar: { a: '#d8c9a3', b: '#a89670', c: '#ffd36a' }, crystal: { b: '#ffd36a', c: '#ffe9a8' }, core: { c: '#ffcf4a' },
    statue: { a: '#d4c39a', b: '#a08c62', c: '#ffd36a' } }, { hq: { statue: 1 } }),
  hiclik:  T({ crystal: 3, core: 2, pillar: 2 }, { pillar: { a: '#2b2440', b: '#1a1628', c: '#a070ff' }, crystal: { a: '#1d1830', b: '#b07cff', c: '#ff7ce0' }, core: { c: '#c48bff' } },
    { variant: { pillar: 'tech' } }),
  kule:    T({ console: 2, core: 2, crate: 2, pillar: 2, barrel: 1 }, { pillar: { a: '#8a93a6', b: '#5d6577', c: '#38e8ff' }, crate: { a: '#6d7686', b: '#363c47', c: '#38e8ff' } },
    { variant: { crate: 'metal', pillar: 'tech' } }),
  arena:   T({ pillar: 4, crate: 3, barrel: 2, statue: 1 }, { pillar: { a: '#c7b28a', b: '#8f7b57', c: '#e0cfa8' }, statue: { a: '#c9b791', b: '#8f7b57', c: '#e8c25a' } },
    { hq: { statue: 1 } }),
  // v2 arenas2
  gemi:    T({ crate: 3, console: 3, core: 2, barrel: 2 }, { crate: { a: '#6a737f', b: '#343a43', c: '#ff8c1a' } }, { variant: { crate: 'metal' } }),
  lab:     T({ console: 4, core: 2, barrel: 2, crate: 1 }, { barrel: { a: '#2fae4a', c: '#e9ff4a' }, console: { c: '#7dff9a' }, crate: { a: '#c9d0d8', b: '#6b7480', c: '#7dff9a' } },
    { variant: { crate: 'metal' } }),
  harabe:  T({ car: 3, pillar: 3, crate: 2, barrel: 2, statue: 1 }, { car: { a: '#6a5a4a', b: '#1c1a18', c: '#ff8a3a' }, pillar: { a: '#8c867a', b: '#5e594f' }, statue: { a: '#8c867a', b: '#5e594f', c: '#ff8a3a' } },
    { variant: { pillar: 'ruin' }, hq: { statue: 1 } }),
  gezegen: T({ crystal: 3, lavarock: 3, core: 1 }, { lavarock: { a: '#3d2a44', b: '#ff4ad8', c: '#ff9ef0' }, crystal: { a: '#3d2a44', b: '#4affd2', c: '#ffef6a' } }),
  tapinak: T({ pillar: 4, crystal: 2, crate: 2, statue: 2 }, { pillar: { a: '#bfa77a', b: '#8a7550', c: '#4ad6a0' }, crate: { a: '#7a5a3a' }, crystal: { b: '#4ad6a0', c: '#a8ffe0' },
    statue: { a: '#b9a274', b: '#8a7550', c: '#4ad6a0' } }, { moss: '#5d8a44', hq: { statue: 1 } }),
  // v2 arenas3
  kozmos:  T({ crystal: 3, core: 3, pillar: 1 }, { crystal: { a: '#1b1d3a', b: '#7c9dff', c: '#ff8af0' }, pillar: { a: '#23264a', b: '#14162e', c: '#7c9dff' } }, { variant: { pillar: 'tech' } }),
  kapi:    T({ core: 3, crystal: 2, pillar: 2, console: 2 }, { core: { c: '#ff4ae0' }, crystal: { b: '#ff4ae0', c: '#4ae0ff' }, pillar: { a: '#4a4f62', b: '#2a2e3c', c: '#ff4ae0' } },
    { variant: { pillar: 'tech' } }),
  savas:   T({ car: 3, barrel: 3, crate: 3, pillar: 1 }, { car: { a: '#4a5a3a', b: '#1d2218', c: '#ffb04a' }, crate: { a: '#5f6338', b: '#33361f', c: '#d8c27a' }, pillar: { a: '#7d7b72', b: '#55534c' } },
    { variant: { crate: 'metal', pillar: 'ruin' } }),
  kristalg: T({ crystal: 5, icespire: 2, core: 1 }, { crystal: { a: '#5a4a78', b: '#ff9ef6', c: '#9ef6ff' }, icespire: { a: '#d6b8ff', b: '#f4e8ff', c: '#b08aff' } }),
  karadelik: T({ core: 3, crystal: 3, pillar: 2 }, { pillar: { a: '#1a1a22', b: '#0c0c12', c: '#ff7a2a' }, crystal: { a: '#141420', b: '#ff8a3a', c: '#ffd0a0' }, core: { c: '#ff9a3a' } },
    { variant: { pillar: 'tech' } }),
  generic: T({ crate: 3, barrel: 2, pillar: 2 }),
};
export const ARENA_IDS = Object.keys(THEMES).filter((k) => k !== 'generic');
export function themeFor(arenaId) { return THEMES[arenaId] || THEMES.generic; }

// ---------------------------------------------------------------- geometry building
// Builders return { solid:[[geometry, colorKey, opts]], glow:[[geometry, colorKey, opts]] } in local space (feet at y=0).
// colorKey: palette key or a literal '#hex'. opts (solid): r roughness, m metalness, e self-glow, t pattern
// (1 wood, 2 metal panels, 3 stone, 4 crystal, 5 magma veins, 6 ice, 7 hazard stripes), part (0 body, 1 stump only,
// 2 always), fr (1 | 'up': fracture faces → fracture colour + heat glow), fc fracture colour, ao (false = no baked AO),
// moss (false = never mossy). opts (glow): spin (rad/s about local Y), t (1 = screen UI pattern).
const PAT = { wood: 1, metal: 2, stone: 3, crystal: 4, magma: 5, ice: 6, hazard: 7 };
const SOLID_ATTRS = [['position', 3], ['normal', 3], ['color', 3], ['aRM', 4], ['aPF', 2]];
const GLOW_ATTRS = [['position', 3], ['normal', 3], ['color', 3], ['aGF', 2]];
const DEBRIS_ATTRS = [['position', 3], ['normal', 3], ['aInner', 1]];
const smooth01 = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

function prep(g) {
  if (g.index) g = g.toNonIndexed();
  if (g.attributes.uv) g.deleteAttribute('uv');
  if (g.attributes.uv1) g.deleteAttribute('uv1');
  if (!g.attributes.normal) g.computeVertexNormals();
  return g;
}
function colorize(g, hex, o = {}, env = {}) {
  g = prep(g);
  const n = g.attributes.position.count, pos = g.attributes.position.array, nor = g.attributes.normal.array;
  const col = new Float32Array(n * 3), rm = new Float32Array(n * 4), pf = new Float32Array(n * 2);
  _c.set(hex);
  const frC = o.fc ? _c2.set(o.fc) : _c2.set(hex).lerp(_WHITE, 0.24);
  const moss = env.moss && o.moss !== false ? new THREE.Color(env.moss) : null;
  const ao = o.ao !== false, r = fin(o.r, 0.7), m = fin(o.m, 0.05), e = fin(o.e, 0), t = fin(o.t, 0), part = fin(o.part, 0);
  const seed = (env.seed || 0) * 0.137;
  for (let tri = 0; tri < n / 3; tri++) {
    const jit = 1 + (hpos(tri * 0.37 + seed, 1.3, seed * 2.1) - 0.5) * 0.09; // per-face tone jitter
    for (let k = 0; k < 3; k++) {
      const i = tri * 3 + k, y = pos[i * 3 + 1], ny = nor[i * 3 + 1];
      const fr = o.fr === 'up' ? (ny > 0.35 ? 1 : 0) : fin(o.fr, 0);
      let cr = fr ? frC.r : _c.r, cg = fr ? frC.g : _c.g, cb = fr ? frC.b : _c.b;
      let k2 = jit * (ny > 0.6 ? 1.06 : ny < -0.5 ? 0.75 : 1);
      if (ao) k2 *= 0.55 + 0.45 * smooth01(0.0, 0.5, y);              // baked contact AO at the feet
      if (moss && ny > 0.4 && !fr) { const w = clamp((ny - 0.4) * 1.8, 0, 0.85) * (0.6 + 0.4 * hpos(pos[i * 3], y, pos[i * 3 + 2])); cr += (moss.r - cr) * w; cg += (moss.g - cg) * w; cb += (moss.b - cb) * w; }
      col[i * 3] = cr * k2; col[i * 3 + 1] = cg * k2; col[i * 3 + 2] = cb * k2;
      rm[i * 4] = fr ? 0.9 : r; rm[i * 4 + 1] = fr ? 0.05 : m; rm[i * 4 + 2] = fr ? 0 : e; rm[i * 4 + 3] = fr ? 0 : t;
      pf[i * 2] = part; pf[i * 2 + 1] = fr;
    }
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  g.setAttribute('aRM', new THREE.BufferAttribute(rm, 4));
  g.setAttribute('aPF', new THREE.BufferAttribute(pf, 2));
  return g;
}
function colorizeGlow(g, hex, o = {}) {
  g = prep(g);
  const n = g.attributes.position.count, col = new Float32Array(n * 3), gf = new Float32Array(n * 2);
  _c.set(hex);
  for (let i = 0; i < n; i++) { col[i * 3] = _c.r; col[i * 3 + 1] = _c.g; col[i * 3 + 2] = _c.b; gf[i * 2] = fin(o.spin, 0); gf[i * 2 + 1] = fin(o.t, 0); }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  g.setAttribute('aGF', new THREE.BufferAttribute(gf, 2));
  return g;
}
function merge(list, attrs) {
  if (!list.length) return null;
  let total = 0; for (const g of list) total += g.attributes.position.count;
  const out = new THREE.BufferGeometry();
  for (const [name, size] of attrs) {
    const arr = new Float32Array(total * size); let o = 0;
    for (const g of list) { const a = g.attributes[name]; if (a) arr.set(a.array, o * size); o += g.attributes.position.count; }
    out.setAttribute(name, new THREE.BufferAttribute(arr, size));
  }
  for (const g of list) g.dispose();
  out.computeBoundingSphere(); out.computeBoundingBox();
  return out;
}
// place a primitive: geometry g, position x,y,z, rotation rx,ry,rz, scale sx,sy,sz
function P(g, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) {
  _e.set(rx, ry, rz); _q.setFromEuler(_e); _p.set(x, y, z); _s.set(sx, sy, sz);
  _m.compose(_p, _q, _s); g.applyMatrix4(_m); return g;
}
const box = (w, h, d, ws = 1, hs = 1, ds = 1) => new THREE.BoxGeometry(w, h, d, ws, hs, ds);
const cyl = (rt, rb, h, seg, open = false, hs = 1) => new THREE.CylinderGeometry(rt, rb, h, seg, hs, open);
const V = (x, y, z) => new THREE.Vector3(x, y, z);
// chamfered box (flat-shaded convex hull of the 24 chamfer points); falls back to a plain box when c <= 0
function cbox(w, h, d, c = 0.04) {
  if (!(c > 0)) return box(w, h, d);
  const x = w / 2, y = h / 2, z = d / 2, pts = [];
  for (const sx of [-1, 1]) for (const sy of [-1, 1]) for (const sz of [-1, 1]) {
    pts.push(V(sx * x, sy * (y - c), sz * (z - c)), V(sx * (x - c), sy * y, sz * (z - c)), V(sx * (x - c), sy * (y - c), sz * z));
  }
  return new ConvexGeometry(pts);
}
const hull = (arr) => new ConvexGeometry(arr.map(([x, y, z]) => V(x, y, z)));
// lumpy rock: icosahedron displaced by a position hash, flat-shaded
function rock(r, detail, seed, amt = 0.22, sy = 1) {
  const g = new THREE.IcosahedronGeometry(r, detail), a = g.attributes.position;
  for (let i = 0; i < a.count; i++) {
    const x = a.getX(i), y = a.getY(i), z = a.getZ(i), k = 1 + (hpos(x + seed, y, z) - 0.5) * 2 * amt;
    a.setXYZ(i, x * k, y * k * sy, z * k);
  }
  g.computeVertexNormals(); return g;
}
// jagged top: vertices at/above yTop are pushed down by up to amt (fractured stub)
function jag(g, yTop, amt, seed = 0) {
  const a = g.attributes.position;
  for (let i = 0; i < a.count; i++) {
    const y = a.getY(i); if (y < yTop - 1e-4) continue;
    const x = a.getX(i), z = a.getZ(i);
    a.setY(i, y - hpos(x * 3.1 + seed, 0.5, z * 3.1 - seed) * amt);
  }
  if (g.index) { g = g.toNonIndexed(); }
  g.computeVertexNormals(); return g;
}
// crystal / ice shard: prism body + pointed tip, standing on y=0
function shard(r, h, seg, tip = 0.32) {
  const bh = h * (1 - tip), th = h * tip;
  const a = prep(cyl(r, r * 1.08, bh, seg, true).translate(0, bh / 2, 0));
  const b = prep(cyl(0, r, th, seg, true).translate(0, bh + th / 2, 0));
  const out = merge([a, b], [['position', 3], ['normal', 3]]);
  return out;
}
// orient a shard: tilt `tilt` radians toward azimuth `az`, then move to (x, y, z)
function tiltTo(g, az, tilt, x, y, z, spinY = 0) {
  g.rotateY(spinY);
  _e.set(Math.cos(az) * tilt, 0, -Math.sin(az) * tilt); _q.setFromEuler(_e); _m.makeRotationFromQuaternion(_q); g.applyMatrix4(_m);
  return g.translate(x, y, z);
}
// lathe (surface of revolution) from [r, y] pairs
const lathe = (pairs, seg) => new THREE.LatheGeometry(pairs.map(([r, y]) => new THREE.Vector2(r, y)), seg);

// material presets
const M_WOOD = { r: 0.86, m: 0, t: PAT.wood }, M_WOOD2 = { r: 0.8, m: 0, t: PAT.wood };
const M_IRON = { r: 0.42, m: 0.8, t: PAT.metal }, M_PANEL = { r: 0.48, m: 0.62, t: PAT.metal };
const M_STONE = { r: 0.9, m: 0, t: PAT.stone }, M_PAINT = { r: 0.34, m: 0.45 }, M_GLASS = { r: 0.08, m: 0.9, ao: false };
const M_RUBBER = { r: 0.75, m: 0.05 };
const glowOpt = (e = 1) => ({ r: 0.4, m: 0.1, e, ao: false, moss: false });

const BUILDERS = {
  crate(q, v, env) {
    const s = [], g = [], metal = v === 'metal';
    if (!metal) {
      const FR = { fr: 'up', fc: '#d9b380' };
      s.push([P(q > 1 ? cbox(1.02, 1.02, 1.02, 0.03) : box(1.04, 1.04, 1.04), 0, 0.56, 0), 'a', M_WOOD]);
      if (q === 0) {
        for (const y of [0.1, 1.0]) s.push([P(box(1.12, 0.14, 1.12), 0, y, 0), 'b', M_WOOD2]);
        s.push([P(box(0.12, 1.3, 0.04), 0, 0.55, 0.55, 0, 0, Math.PI / 4), 'b', M_WOOD2]);
        s.push([P(box(0.04, 1.3, 0.12), 0.55, 0.55, 0, Math.PI / 4, 0, 0), 'b', M_WOOD2]);
      } else {
        for (const [x, z] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) s.push([P(box(0.15, 1.12, 0.15), x * 0.5, 0.56, z * 0.5), 'b', M_WOOD2]);
        s.push([P(box(0.13, 1.16, 0.05), 0, 0.56, 0.535, 0, 0, Math.PI / 4), 'b', M_WOOD2]);
        s.push([P(box(0.05, 1.16, 0.13), 0.535, 0.56, 0, Math.PI / 4, 0, 0), 'b', M_WOOD2]);
        if (q > 1) {
          s.push([P(box(0.13, 1.16, 0.05), 0, 0.56, -0.535, 0, 0, -Math.PI / 4), 'b', M_WOOD2]);
          s.push([P(box(0.05, 1.16, 0.13), -0.535, 0.56, 0, -Math.PI / 4, 0, 0), 'b', M_WOOD2]);
          for (const y of [0.07, 1.05]) {
            s.push([P(box(0.86, 0.12, 0.12), 0, y, 0.5), 'b', M_WOOD2], [P(box(0.86, 0.12, 0.12), 0, y, -0.5), 'b', M_WOOD2]);
            s.push([P(box(0.12, 0.12, 0.86), 0.5, y, 0), 'b', M_WOOD2], [P(box(0.12, 0.12, 0.86), -0.5, y, 0), 'b', M_WOOD2]);
            for (const [x, z] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) s.push([P(box(0.2, 0.07, 0.2), x * 0.5, y + (y > 0.5 ? 0.06 : -0.04), z * 0.5), '#3d3a36', M_IRON]);
          }
        }
        s.push([P(box(0.46, 0.2, 0.02), 0, 0.78, -0.54), 'c', { r: 0.5, m: 0.6 }]); // stencil plate
        // stump: bottom boards + broken corner posts
        s.push([jag(P(box(1.02, 0.3, 1.02, 3, 1, 3), 0, 0.15, 0), 0.3, 0.12, 1), 'a', { ...M_WOOD, ...FR, part: 1 }]);
        const posts = q > 1 ? [[-1, -1, 0.55], [1, -1, 0.32], [1, 1, 0.62], [-1, 1, 0.28]] : [[-1, -1, 0.5], [1, 1, 0.58]];
        for (const [x, z, h] of posts) s.push([jag(P(box(0.15, h, 0.15), x * 0.5, h / 2, z * 0.5), h, 0.14, x + z), 'b', { ...M_WOOD2, ...FR, part: 1 }]);
        if (q > 1) s.push([P(box(0.12, 0.55, 0.04), 0.15, 0.3, 0.53, 0.3, 0, 0.7), 'b', { ...M_WOOD2, part: 1 }]);
      }
      if (env.snow && q > 0) s.push([P(cbox(1.08, 0.07, 1.08, q > 1 ? 0.03 : 0), 0, 1.12, 0), env.snow, { r: 0.95, m: 0, ao: false, moss: false }]);
    } else {
      // sci-fi cargo container: panelled body, dark corner frame, accent light strips (self-lit)
      const FR = { fr: 'up', fc: '#2e3238' };
      s.push([P(q > 1 ? cbox(1.04, 1.0, 1.04, 0.05) : box(1.04, 1.0, 1.04), 0, 0.55, 0), 'a', M_PANEL]);
      if (q === 0) {
        for (const y of [0.08, 1.02]) s.push([P(box(1.12, 0.12, 1.12), 0, y, 0), 'b', M_IRON]);
        s.push([P(box(1.07, 0.06, 1.07), 0, 0.6, 0), 'c', glowOpt(0.9)]);
      } else {
        for (const [x, z] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) s.push([P(q > 1 ? cbox(0.16, 1.1, 0.16, 0.03) : box(0.16, 1.1, 0.16), x * 0.5, 0.55, z * 0.5), 'b', M_IRON]);
        s.push([P(box(1.07, 0.05, 1.07), 0, 0.62, 0), 'c', glowOpt(1)]);
        if (q > 1) {
          for (const y of [0.06, 1.04]) s.push([P(cbox(1.1, 0.1, 1.1, 0.03), 0, y, 0), 'b', M_IRON]);
          for (const sx of [-1, 1]) s.push([P(box(0.04, 0.34, 0.6), sx * 0.535, 0.35, 0), 'b', M_PANEL]); // side hatches
          s.push([P(box(0.5, 0.06, 0.08), 0, 0.92, 0.54), '#2a2d33', M_IRON]); // handle
          s.push([P(box(0.12, 0.12, 0.03), 0.34, 0.86, 0.53), 'c', glowOpt(1.4)]); // status lamp
        }
        s.push([jag(P(box(1.04, 0.34, 1.04, 3, 1, 3), 0, 0.17, 0), 0.34, 0.16, 2), 'a', { ...M_PANEL, ...FR, part: 1 }]);
        for (const [x, z, h] of (q > 1 ? [[-1, -1, 0.5], [1, -1, 0.7], [1, 1, 0.42], [-1, 1, 0.6]] : [[-1, -1, 0.55], [1, 1, 0.45]])) s.push([jag(P(box(0.16, h, 0.16), x * 0.5, h / 2, z * 0.5), h, 0.12, x - z), 'b', { ...M_IRON, ...FR, part: 1 }]);
      }
      if (env.snow && q > 0) s.push([P(box(1.06, 0.06, 1.06), 0, 1.1, 0), env.snow, { r: 0.95, m: 0, ao: false, moss: false }]);
    }
    return { solid: s, glow: g };
  },

  pillar(q, v, env) {
    const s = [], g = [];
    const seg = q === 0 ? 8 : q === 1 ? 12 : 20;
    const FR = { fr: 'up', fc: null };
    if (v === 'tech') {
      // sci-fi pylon: octagonal base, square tapered column with lit edge strips, cap with beacon
      const B = { ...M_IRON, part: q > 0 ? 2 : 0 };
      s.push([P(cyl(0.62, 0.72, 0.32, 8), 0, 0.16, 0), 'b', B]);
      s.push([P(cyl(0.34, 0.46, 2.6, 4, q === 0), 0, 1.62, 0, 0, Math.PI / 4, 0), 'a', M_PANEL]);
      s.push([P(cyl(0.5, 0.4, 0.3, 8), 0, 3.06, 0), 'b', M_IRON]);
      s.push([P(box(0.22, 0.12, 0.22), 0, 3.26, 0), 'c', glowOpt(1.5)]);
      if (q === 0) s.push([P(cyl(0.45, 0.47, 0.1, 8, true), 0, 0.5, 0), 'c', glowOpt(1)]);
      else {
        for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2; s.push([P(box(0.05, 2.3, 0.05), Math.sin(a) * 0.4, 1.6, Math.cos(a) * 0.4, Math.cos(a) * -0.045, 0, Math.sin(a) * 0.045), 'c', glowOpt(1.1)]); }
        s.push([P(cyl(0.5, 0.52, 0.1, 8, true), 0, 0.4, 0), 'c', glowOpt(0.9)]);
        if (q > 1) {
          for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + Math.PI / 4; s.push([P(box(0.32, 0.5, 0.05), Math.sin(a) * 0.36, 1.15, Math.cos(a) * 0.36, 0, a, 0), 'b', M_PANEL], [P(box(0.32, 0.4, 0.05), Math.sin(a) * 0.31, 2.3, Math.cos(a) * 0.31, 0, a, 0), 'b', M_PANEL]); }
          s.push([P(cyl(0.56, 0.62, 0.12, 8), 0, 0.38, 0), 'b', M_IRON]);
        }
        s.push([jag(P(cyl(0.44, 0.46, 0.75, 4, false, 1), 0, 0.32 + 0.375, 0, 0, Math.PI / 4, 0), 1.07, 0.35, 3), 'a', { ...M_PANEL, ...FR, fc: '#2c2f36', part: 1 }]);
      }
      return { solid: s, glow: g };
    }
    const ruin = v === 'ruin';
    const B = { ...M_STONE, part: q > 0 ? 2 : 0 };
    if (q === 0) {
      s.push([P(box(1.15, 0.32, 1.15), 0, 0.16, 0), 'b', B]);
      if (ruin) {
        s.push([jag(P(cyl(0.42, 0.48, 2.7, seg), 0, 1.67, 0), 3.02, 0.6, 5), 'a', M_STONE]);
        s.push([P(rock(0.3, 0, 7, 0.25), 0.62, 0.22, 0.5), 'a', M_STONE]);
      } else {
        s.push([P(cyl(0.42, 0.48, 2.6, seg), 0, 1.62, 0), 'a', M_STONE]);
        s.push([P(cyl(0.5, 0.42, 0.18, seg), 0, 2.98, 0), 'c', M_STONE]);
        s.push([P(box(1.05, 0.26, 1.05), 0, 3.18, 0), 'b', M_STONE]);
      }
      return { solid: s, glow: g };
    }
    const C = (w, h, d) => (q > 1 ? cbox(w, h, d, 0.035) : box(w, h, d));
    s.push([P(C(1.2, 0.18, 1.2), 0, 0.09, 0), 'b', B]);
    s.push([P(C(1.02, 0.16, 1.02), 0, 0.26, 0), 'b', B]);
    s.push([P(cyl(0.5, 0.54, 0.14, seg, q > 1), 0, 0.41, 0), 'c', B]);
    // shaft: fluted on high
    const shaftH = ruin ? 2.55 : 2.5;
    let shaft = cyl(0.41, 0.46, shaftH, q > 1 ? 40 : seg, true, q > 1 ? 4 : 1);
    if (q > 1) {
      const a = shaft.attributes.position;
      for (let i = 0; i < a.count; i++) { const x = a.getX(i), z = a.getZ(i), th = Math.atan2(z, x), k = 1 - 0.06 * Math.pow(Math.abs(Math.sin(th * 10)), 0.6); a.setX(i, x * k); a.setZ(i, z * k); }
      shaft.computeVertexNormals();
    }
    shaft.translate(0, 0.48 + shaftH / 2, 0);
    if (ruin) {
      shaft = jag(cyl(0.41, 0.46, shaftH, q > 1 ? 24 : seg, false, q > 1 ? 3 : 1).translate(0, 0.48 + shaftH / 2, 0), 0.48 + shaftH, 0.75, 9);
      s.push([shaft, 'a', { ...M_STONE, fr: 'up', fc: null }]);
      s.push([P(rock(0.34, 0, 11, 0.25), 0.7, 0.24, 0.45, 0.3, 0.2, 0), 'a', M_STONE]);
      if (q > 1) s.push([P(rock(0.22, 0, 13, 0.3), -0.55, 0.16, 0.62), 'a', M_STONE]);
    } else {
      s.push([shaft, 'a', M_STONE]);
      s.push([P(cyl(0.45, 0.45, 0.08, seg, true), 0, 2.99, 0), 'c', M_STONE]);
      s.push([P(cyl(0.56, 0.43, 0.16, seg, true), 0, 3.08, 0), 'c', M_STONE]);
      s.push([P(C(1.06, 0.18, 1.06), 0, 3.21, 0), 'b', M_STONE]);
    }
    // stump: jagged stub of the shaft
    s.push([jag(cyl(0.42, 0.46, 0.8, q > 1 ? 16 : 10, false, 1).translate(0, 0.48 + 0.4, 0), 1.28, 0.42, 4), 'a', { ...M_STONE, ...FR, part: 1 }]);
    if (q > 1) s.push([P(rock(0.26, 0, 17, 0.3), 0.55, 0.62, -0.35, 0.4, 0, 0.2), 'a', { ...M_STONE, part: 1 }]);
    if (env.snow) s.push([P(C(1.1, 0.06, 1.1), 0, ruin ? 0.37 : 3.33, 0), env.snow, { r: 0.95, m: 0, ao: false, moss: false, part: ruin ? 2 : 0 }]);
    return { solid: s, glow: g };
  },

  statue(q, v, env) {
    // robed stone guardian with a staff on a plinth (original design)
    const s = [], g = [];
    const seg = q === 0 ? 6 : q === 1 ? 10 : 18;
    const B = { ...M_STONE, part: q > 0 ? 2 : 0 };
    const C = (w, h, d) => (q > 1 ? cbox(w, h, d, 0.04) : box(w, h, d));
    s.push([P(C(1.22, 0.46, 1.22), 0, 0.23, 0), 'b', B]);
    s.push([P(C(1.0, 0.12, 1.0), 0, 0.52, 0), 'b', B]);
    s.push([lathe([[0.0, 0.58], [0.44, 0.58], [0.42, 0.9], [0.33, 1.45], [0.3, 1.62], [0.37, 1.95], [0.3, 2.18], [0.13, 2.3], [0.0, 2.32]], seg), 'a', M_STONE]);
    s.push([P(cyl(0.13, 0.13, 0.92, q > 1 ? 10 : 6), 0, 2.12, 0, 0, 0, Math.PI / 2), 'a', M_STONE]);           // shoulders
    for (const sx of [-1, 1]) s.push([P(cyl(0.085, 0.11, 0.78, q > 1 ? 8 : 5), sx * 0.36, 1.78, 0.14, -0.45, 0, sx * 0.12), 'a', M_STONE]); // arms
    s.push([q > 0 ? new THREE.SphereGeometry(0.17, q > 1 ? 14 : 8, q > 1 ? 10 : 6).translate(0, 2.46, 0) : P(new THREE.IcosahedronGeometry(0.17, 0), 0, 2.46, 0), 'a', M_STONE]);
    s.push([P(box(0.06, 0.16, 0.3), 0, 2.6, -0.02), 'b', M_STONE]);                                          // helmet crest
    s.push([P(cyl(0.035, 0.04, 2.3, 6), 0, 1.6, 0.42), 'b', M_STONE]);                                       // staff
    s.push([P(new THREE.OctahedronGeometry(0.1, 0), 0, 2.82, 0.42, 0, 0, 0, 1, 1.5, 1), 'c', glowOpt(1.1)]); // staff gem
    if (q > 1) {
      s.push([P(cyl(0.12, 0.0, 0.28, 8, true), 0, 2.62, 0.42), 'c', { r: 0.35, m: 0.85 }]);                // gem cradle
      s.push([P(new THREE.TorusGeometry(0.4, 0.035, 5, 18), 0, 1.5, 0, Math.PI / 2, 0, 0), 'c', { r: 0.35, m: 0.85 }]); // belt
      for (const sx of [-1, 1]) s.push([P(box(0.06, 0.03, 0.02), sx * 0.06, 2.48, 0.155), 'c', glowOpt(1.2)]); // eyes
    }
    if (q > 0) {
      s.push([jag(lathe([[0.0, 0.58], [0.44, 0.58], [0.42, 0.9], [0.38, 1.15], [0.0, 1.16]], seg), 1.0, 0.45, 6), 'a', { ...M_STONE, fr: 'up', part: 1 }]);
      s.push([P(rock(0.24, 0, 19, 0.3), -0.42, 0.7, 0.35), 'a', { ...M_STONE, part: 1 }]);
    }
    return { solid: s, glow: g };
  },

  car(q, v, env) {
    const s = [], g = [];
    // sleek wedge body (convex hull), glass canopy, hover pods; lights are true emissives
    const body = [[-0.9, 0.42, 1.65], [0.9, 0.42, 1.65], [-0.9, 0.42, -1.7], [0.9, 0.42, -1.7], [-0.98, 0.72, 1.78], [0.98, 0.72, 1.78], [-0.98, 0.76, -1.78], [0.98, 0.76, -1.78],
      [-0.78, 0.6, 1.95], [0.78, 0.6, 1.95], [-0.88, 0.98, 0.85], [0.88, 0.98, 0.85], [-0.9, 1.0, -1.72], [0.9, 1.0, -1.72]];
    s.push([hull(body), 'a', M_PAINT]);
    s.push([hull([[-0.8, 0.96, 0.62], [0.8, 0.96, 0.62], [-0.84, 0.98, -1.3], [0.84, 0.98, -1.3], [-0.6, 1.44, 0.05], [0.6, 1.44, 0.05], [-0.62, 1.42, -0.98], [0.62, 1.42, -0.98]]), 'b', M_GLASS]);
    for (const x of [-1, 1]) for (const z of [-1.1, 1.1]) s.push([P(q > 1 ? cbox(0.4, 0.32, 0.95, 0.06) : box(0.4, 0.32, 0.95), x * 0.98, 0.5, z), '#2b2f37', M_IRON]);
    g.push([P(box(1.7, 0.04, 3.0), 0, 0.36, 0), 'c']);                  // under-glow strip
    g.push([P(box(1.3, 0.08, 0.05), 0, 0.72, 1.92, -0.6, 0, 0), 'd']);   // headlights
    g.push([P(box(1.5, 0.08, 0.05), 0, 0.86, -1.8), 'e']);               // tail-lights
    if (q > 0) for (const x of [-1, 1]) g.push([P(box(0.3, 0.05, 0.85), x * 0.98, 0.33, 1.1), 'c'], [P(box(0.3, 0.05, 0.85), x * 0.98, 0.33, -1.1), 'c']);
    if (q > 1) {
      g.push([P(box(0.04, 0.035, 3.0), 0.965, 0.86, 0), 'c'], [P(box(0.04, 0.035, 3.0), -0.965, 0.86, 0), 'c']);
      s.push([P(box(1.7, 0.06, 0.32), 0, 1.24, -1.62, 0.12, 0, 0), 'a', M_PAINT]);          // spoiler wing
      for (const x of [-0.6, 0.6]) s.push([P(box(0.06, 0.26, 0.12), x, 1.1, -1.6), 'b', M_IRON]);
      s.push([P(box(1.1, 0.12, 0.04), 0, 0.58, 1.93, -0.5, 0, 0), '#14161a', M_IRON]);      // grille
      for (const x of [-1, 1]) s.push([P(box(0.02, 0.3, 1.2), x * 0.985, 0.72, 0.15), '#14161a', M_IRON]); // door seams
      for (const x of [-1, 1]) s.push([P(box(0.18, 0.08, 0.1), x * 0.95, 1.05, 0.5), 'a', M_PAINT]);       // mirrors
    }
    if (q > 0) {
      // stump: burnt, crumpled husk
      s.push([hull([[-0.9, 0.05, 1.6], [0.9, 0.05, 1.6], [-0.9, 0.05, -1.65], [0.9, 0.05, -1.65], [-0.95, 0.42, 1.7], [0.92, 0.36, 1.72], [-0.97, 0.48, -1.7], [0.95, 0.4, -1.74], [-0.55, 0.62, 0.3], [0.6, 0.58, -0.6]]), '#1d1917', { r: 0.9, m: 0.3, fr: 'up', fc: '#2a201b', part: 1 }]);
      for (const x of [-1, 1]) s.push([P(box(0.4, 0.22, 0.9), x * 0.9, 0.14, x * 0.6, 0.1, 0.2, x * 0.3), '#25221f', { ...M_IRON, part: 1 }]);
    }
    return { solid: s, glow: g };
  },

  console(q, v, env) {
    const s = [], g = [];
    s.push([P(q > 1 ? cbox(1.25, 0.9, 0.7, 0.05) : box(1.25, 0.9, 0.7), 0, 0.45, 0), 'a', M_PANEL]);
    s.push([P(q > 1 ? cbox(1.32, 0.1, 0.78, 0.03) : box(1.32, 0.1, 0.78), 0, 0.92, 0), 'b', M_IRON]);
    s.push([P(box(1.15, 0.7, 0.12), 0, 1.15, -0.18, -0.45, 0, 0), 'b', M_IRON]);          // screen frame
    g.push([P(box(1.0, 0.56, 0.03), 0, 1.16, -0.1, -0.45, 0, 0), 'c', { t: 1 }]);           // screen (UI pattern)
    g.push([P(box(0.9, 0.05, 0.02), 0, 0.6, 0.36), 'd']);                                   // status strip
    if (q > 0) for (let i = 0; i < 3; i++) g.push([P(box(0.12, 0.05, 0.14), -0.35 + i * 0.35, 0.99, 0.18), i === 1 ? 'd' : 'c']);
    if (q > 1) {
      for (const sx of [-1, 1]) for (let i = 0; i < 3; i++) s.push([P(box(0.02, 0.05, 0.42), sx * 0.63, 0.3 + i * 0.12, 0), '#15181d', M_IRON]); // vents
      s.push([P(box(1.1, 0.08, 0.6), 0, 0.04, 0), '#1c2027', M_IRON]);                          // plinth
      s.push([P(cyl(0.05, 0.05, 0.9, 6), 0.45, 0.45, -0.4, 0.25, 0, 0), '#20242a', M_RUBBER]);   // cable bundle
      s.push([P(cyl(0.04, 0.04, 0.9, 6), 0.32, 0.45, -0.42, 0.2, 0, 0.1), '#20242a', M_RUBBER]);
      for (let i = 0; i < 5; i++) g.push([P(box(0.08, 0.03, 0.06), -0.5 + i * 0.12, 0.98, 0.32), i % 2 ? 'c' : 'd']);
    }
    if (q > 0) {
      s.push([jag(P(box(1.25, 0.42, 0.7, 3, 1, 2), 0, 0.21, 0), 0.42, 0.18, 8), 'a', { ...M_PANEL, fr: 'up', fc: '#2a2e35', part: 1 }]);
      s.push([P(box(1.0, 0.5, 0.08), 0.2, 0.3, 0.55, 1.15, 0.3, 0.1), 'b', { ...M_IRON, part: 1 }]);     // fallen screen frame
    }
    return { solid: s, glow: g };
  },

  crystal(q, v, env) {
    const s = [], g = [];
    const B = { ...M_STONE, part: q > 0 ? 2 : 0 };
    s.push([q > 1 ? P(rock(0.62, 1, 3, 0.25), 0, 0.2, 0, 0, 0, 0, 1.25, 0.55, 1.15) : P(new THREE.DodecahedronGeometry(0.62, 0), 0, 0.18, 0, 0, 0, 0, 1.25, 0.55, 1.15), 'a', B]);
    const shards = q === 0 ? 4 : q === 1 ? 5 : 7, seg = q === 0 ? 4 : q === 1 ? 5 : 6;
    const SH = { r: 0.14, m: 0.2, e: 0.4, t: PAT.crystal, ao: false, moss: false };
    for (let i = 0; i < shards; i++) {
      const a = i / shards * Math.PI * 2 + i * 0.7, r = i === 0 ? 0 : 0.36 + (i % 2) * 0.14;
      const h = i === 0 ? 2.05 : 0.85 + ((i * 37) % 7) / 10, tilt = i === 0 ? 0.05 : 0.38 + (i % 3) * 0.12;
      const rad = i === 0 ? 0.3 : 0.15 + ((i * 13) % 5) * 0.025;
      const geo = q === 0 ? cyl(0, rad, h, seg, true).translate(0, h / 2, 0) : shard(rad, h, seg, 0.3);
      tiltTo(geo, a, tilt, Math.sin(a) * r, 0.05, Math.cos(a) * r, i * 0.9);
      s.push([geo, i % 3 === 2 ? 'c' : 'b', SH]);
      if (q > 0 && i > 0) s.push([tiltTo(prep(cyl(rad * 1.02, rad * 1.1, 0.55, seg, false)).translate(0, 0.27, 0), a, tilt, Math.sin(a) * r, 0.05, Math.cos(a) * r, i * 0.9), i % 3 === 2 ? 'c' : 'b', { ...SH, fr: 'up', fc: null, part: 1 }]);
    }
    if (q > 0) {
      s.push([tiltTo(prep(cyl(0.31, 0.33, 0.7, seg, false)).translate(0, 0.35, 0), 0, 0.05, 0, 0.05, 0), 'b', { ...SH, fr: 'up', fc: null, part: 1 }]);
      const sparks = q > 1 ? 6 : 3;
      for (let i = 0; i < sparks; i++) { const a = i * 2.4 + 0.3, r = 0.5 + (i % 2) * 0.15; g.push([P(new THREE.OctahedronGeometry(0.06, 0), Math.sin(a) * r, 0.42 + (i % 3) * 0.06, Math.cos(a) * r, 0, a, 0, 1, 1.6, 1), i % 2 ? 'c' : 'b']); }
    }
    if (env.snow && q > 0) s.push([P(new THREE.DodecahedronGeometry(0.5, 0), 0, 0.42, 0, 0, 0.4, 0, 1.3, 0.12, 1.2), env.snow, { r: 0.95, m: 0, ao: false, moss: false, part: 2 }]);
    return { solid: s, glow: g };
  },

  lavarock(q, v, env) {
    // basalt boulder with glowing magma fissures (procedural in the shader → no glow draw call)
    const s = [];
    const LAVA = { r: 0.92, m: 0.02, t: PAT.magma };
    s.push([P(rock(0.9, q > 1 ? 2 : 1, 1, 0.2), 0, 0.62, 0, 0.3, 0.5, 0.1, 1.05, 0.78, 0.95), 'a', LAVA]);
    s.push([P(rock(0.45, q > 1 ? 1 : 0, 2, 0.25), 0.58, 0.28, 0.45, 0.8, 0.2, 0), 'a', LAVA]);
    if (q > 0) s.push([P(rock(0.3, 0, 3, 0.3), -0.62, 0.2, -0.4, 0.2, 1, 0), 'a', LAVA]);
    if (q > 0) s.push([P(rock(0.85, 1, 4, 0.22, 0.4), 0, 0.12, 0, 0, 0.7, 0), 'a', { ...LAVA, t: 0, fr: 'up', fc: null, part: 1 }]);
    return { solid: s, glow: [] };
  },

  icespire(q, v, env) {
    const s = [];
    const seg = q === 0 ? 5 : q === 1 ? 6 : 7;
    const ICE = { r: 0.07, m: 0.15, e: 0.1, t: PAT.ice, ao: false, moss: false };
    const spikes = q === 0 ? [[0, 0, 0.5, 2.7, 0, 0], [0.42, 0.18, 0.3, 1.5, 0, -0.32], [-0.32, -0.3, 0.26, 1.1, 0.3, 0.35]]
      : [[0, 0, 0.5, 2.7, 0, 0], [0.42, 0.18, 0.3, 1.5, 0, -0.32], [-0.32, -0.3, 0.26, 1.1, 0.3, 0.35], [-0.1, 0.45, 0.2, 0.8, -0.45, 0.1]];
    if (q > 1) spikes.push([0.3, -0.42, 0.18, 0.95, 0.4, -0.2], [-0.48, 0.2, 0.15, 0.7, -0.1, 0.45]);
    spikes.forEach(([x, z, r, h, rx, rz], i) => s.push([P(cyl(0, r, h, seg, true), x, h / 2 - 0.05, z, rx, i * 0.7, rz), i === 0 ? 'a' : i % 2 ? 'b' : 'c', ICE]));
    if (q > 0) {
      s.push([P(new THREE.DodecahedronGeometry(0.62, 0), 0, 0.06, 0, 0, 0.3, 0, 1.2, 0.28, 1.15), env.snow || '#f2f8ff', { r: 0.92, m: 0, ao: false, moss: false, part: 2 }]);
      for (const [x, z, r, h] of [[0, 0, 0.42, 0.75], [0.36, 0.16, 0.24, 0.45], [-0.28, -0.26, 0.2, 0.35]]) s.push([jag(cyl(r * 0.85, r, h, seg, false).translate(x, h / 2, z), h, h * 0.45, x * 7), 'a', { ...ICE, fr: 'up', fc: '#f4fbff', part: 1 }]);
    }
    return { solid: s, glow: [] };
  },

  barrel(q, v, env) {
    const seg = q === 0 ? 8 : q === 1 ? 12 : 20;
    const s = [], g = [];
    const body = q > 1 ? lathe([[0.0, 0.02], [0.4, 0.02], [0.43, 0.08], [0.445, 0.3], [0.455, 0.55], [0.445, 0.8], [0.43, 1.02], [0.4, 1.09], [0.0, 1.09]], seg) : cyl(0.42, 0.42, 1.08, seg).translate(0, 0.55, 0);
    s.push([body, 'a', M_PAINT]);
    for (const y of [0.12, 0.98]) s.push([P(cyl(0.455, 0.455, 0.07, seg, true), 0, y, 0), 'b', M_IRON]);
    s.push([P(cyl(0.448, 0.448, 0.2, seg, true), 0, 0.76, 0), 'c', { r: 0.5, m: 0.2, e: 0.12, t: PAT.hazard }]); // hazard band (stripes)
    s.push([P(cyl(0.1, 0.12, 0.08, 8), 0.18, 1.12, 0.1), 'b', M_IRON]);
    g.push([P(cyl(0.452, 0.452, 0.025, seg, true), 0, 0.64, 0), 'c'], [P(cyl(0.452, 0.452, 0.025, seg, true), 0, 0.88, 0), 'c']); // glowing seams (pulse with danger)
    if (q > 1) {
      s.push([P(cyl(0.455, 0.455, 0.07, seg, true), 0, 0.42, 0), 'b', M_IRON]);
      s.push([P(new THREE.TorusGeometry(0.4, 0.025, 4, seg), 0, 1.09, 0, Math.PI / 2, 0, 0), 'b', M_IRON]);   // rolled lid rim
      g.push([P(box(0.08, 0.05, 0.08), -0.16, 1.12, -0.12), 'c']);                                         // warning light
    }
    if (q > 0) {
      s.push([jag(cyl(0.42, 0.43, 0.5, seg, true).translate(0, 0.25, 0), 0.5, 0.3, 12), '#2b2320', { r: 0.8, m: 0.4, part: 1 }]);
      s.push([P(cyl(0.4, 0.4, 0.04, seg), 0, 0.06, 0), '#2b2320', { r: 0.9, m: 0.2, fr: 1, fc: '#3a2a22', part: 1 }]);
    }
    if (env.snow && q > 0) s.push([P(cyl(0.38, 0.4, 0.05, seg), 0, 1.11, 0), env.snow, { r: 0.95, m: 0, ao: false, moss: false }]);
    return { solid: s, glow: g };
  },

  core(q, v, env) {
    const seg = q === 0 ? 8 : 12;
    const s = [], g = [];
    const B = { ...M_PANEL, part: q > 0 ? 2 : 0 };
    s.push([P(cyl(0.62, 0.72, 0.28, 8), 0, 0.14, 0), 'a', B]);
    s.push([P(cyl(0.5, 0.56, 0.14, 8), 0, 1.58, 0), 'a', M_PANEL]);
    for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + 0.4; s.push([P(q > 1 ? cbox(0.11, 1.36, 0.11, 0.025) : box(0.09, 1.32, 0.09), Math.sin(a) * 0.48, 0.9, Math.cos(a) * 0.48, Math.cos(a) * 0.05, 0, -Math.sin(a) * 0.05), 'b', M_IRON]); }
    g.push([P(new THREE.IcosahedronGeometry(0.32, q > 0 ? 1 : 0), 0, 0.9, 0), 'c']);
    g.push([P(new THREE.TorusGeometry(0.42, 0.03, q > 0 ? 5 : 4, q > 0 ? 16 : 12), 0, 0.9, 0, Math.PI / 2 + 0.45, 0, 0), 'c', { spin: 1.4 }]);
    if (q > 0) s.push([P(cyl(0.52, 0.52, 0.06, seg, true), 0, 0.29, 0), 'c', { ...glowOpt(1.2), part: 2 }], [P(cyl(0.44, 0.44, 0.05, seg, true), 0, 1.5, 0), 'c', glowOpt(1.2)]);
    if (q > 1) {
      g.push([P(new THREE.TorusGeometry(0.52, 0.022, 4, 20), 0, 0.9, 0, Math.PI / 2 - 0.6, 0, 0.3), 'c', { spin: -0.9 }]);
      s.push([P(cyl(0.16, 0.24, 0.18, 8), 0, 1.74, 0), 'b', M_IRON], [P(cyl(0.2, 0.28, 0.12, 8), 0, 0.34, 0), 'b', { ...M_IRON, part: 2 }]);
      for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + 0.4; s.push([P(box(0.03, 1.0, 0.02), Math.sin(a) * 0.54, 0.9, Math.cos(a) * 0.54, 0, a, 0), 'c', glowOpt(0.8)]); }
    }
    if (q > 0) for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + 0.4, h = 0.3 + (i % 2) * 0.22; s.push([jag(P(box(0.1, h, 0.1), Math.sin(a) * 0.48, 0.28 + h / 2, Math.cos(a) * 0.48), 0.28 + h, 0.12, i), 'b', { ...M_IRON, fr: 'up', fc: '#30343c', part: 1 }]); }
    return { solid: s, glow: g };
  },
};

// per kind: fracture glow colour key (cracks + hot stumps), heat on break, debris style
const KIND_FX = {
  crate:    { crack: null, heat: 0, sh: [2.0, 0.32, 0.5], inner: '#d9b380', rm: [0.85, 0], metalSh: [1.3, 0.18, 1.0], metalInner: '#3a3e45', metalRm: [0.45, 0.7] },
  pillar:   { crack: null, heat: 0, sh: [1.0, 0.8, 1.0], inner: 'light', rm: [0.92, 0], techInner: '#2c2f36', techRm: [0.45, 0.7] },
  statue:   { crack: null, heat: 0, sh: [1.0, 0.85, 1.0], inner: 'light', rm: [0.92, 0] },
  car:      { crack: '#ff7a2a', glow: 0.09, heat: 1, sh: [1.5, 0.2, 1.1], inner: '#2a2522', rm: [0.38, 0.6] },
  console:  { crack: 'c', glow: 0.7, heat: 0.3, sh: [1.3, 0.22, 1.0], inner: '#2a2e35', rm: [0.45, 0.6] },
  crystal:  { crack: 'b', glow: 1.1, heat: 0.9, sh: [0.45, 1.7, 0.45], inner: 'b', rm: [0.12, 0.2] },
  lavarock: { crack: 'b', glow: 1.2, heat: 1.3, sh: [1.0, 0.8, 1.0], inner: 'b', rm: [0.9, 0] },
  icespire: { crack: '#bfefff', glow: 0.45, heat: 0.25, sh: [0.5, 1.6, 0.5], inner: '#f4fbff', rm: [0.08, 0.1] },
  barrel:   { crack: '#ff7a2a', glow: 0.2, heat: 1, sh: [1.3, 0.2, 1.0], inner: '#2b2320', rm: [0.45, 0.5] },
  core:     { crack: 'c', glow: 1, heat: 1.1, sh: [1.2, 0.25, 1.0], inner: 'c', rm: [0.4, 0.7] },
};
// footprint of the soft contact shadow [width, depth] (local, × prop scale)
const FOOT = { crate: [1.6, 1.6], pillar: [1.7, 1.7], statue: [1.8, 1.8], car: [2.5, 4.4], console: [1.7, 1.2], crystal: [2.0, 2.0], lavarock: [2.4, 2.2], icespire: [1.6, 1.6], barrel: [1.2, 1.2], core: [1.7, 1.7] };

// fractured debris chunk: jittered box hull; faces pointing up are the old outer surface, the rest are fracture faces
function chunkGeometry() {
  const r = mulberry(0x5eed), pts = [];
  for (const sx of [-1, 1]) for (const sy of [-1, 1]) for (const sz of [-1, 1]) {
    if (sy > 0 && sx > 0 && sz < 0) { pts.push(V(0.18, 0.5, -0.5 + 0.1), V(0.5, 0.12, -0.5)); continue; } // cut corner
    pts.push(V(sx * (0.5 - r() * 0.16), sy * (0.5 - r() * 0.14), sz * (0.5 - r() * 0.16)));
  }
  pts.push(V(0.05, -0.62, 0.08));
  const g = prep(new ConvexGeometry(pts));
  const n = g.attributes.position.count, nor = g.attributes.normal.array, inner = new Float32Array(n);
  for (let i = 0; i < n; i++) inner[i] = nor[i * 3 + 1] > 0.55 ? 0 : 1;
  g.setAttribute('aInner', new THREE.BufferAttribute(inner, 1));
  g.computeBoundingSphere();
  return g;
}

// ---------------------------------------------------------------- shaders
const GLSL_NOISE = /* glsl */`
float dh3(vec3 p) { p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float dn3(vec3 x) {
  vec3 i = floor(x); vec3 f = fract(x); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(dh3(i), dh3(i + vec3(1.0, 0.0, 0.0)), f.x), mix(dh3(i + vec3(0.0, 1.0, 0.0)), dh3(i + vec3(1.0, 1.0, 0.0)), f.x), f.y),
             mix(mix(dh3(i + vec3(0.0, 0.0, 1.0)), dh3(i + vec3(1.0, 0.0, 1.0)), f.x), mix(dh3(i + vec3(0.0, 1.0, 1.0)), dh3(i + vec3(1.0, 1.0, 1.0)), f.x), f.y), f.z);
}
vec2 dh2(vec2 p) { p = vec2(dot(p, vec2(127.1, 311.7)), dot(p, vec2(269.5, 183.3))); return fract(sin(p) * 43758.5453); }
// cellular: x = edge distance (F2 - F1), y = cell random, z = F1
vec3 dvor(vec2 x) {
  vec2 n = floor(x); vec2 f = fract(x); float f1 = 8.0; float f2 = 8.0; float id = 0.0;
  for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) {
    vec2 g = vec2(float(i), float(j)); vec2 o = dh2(n + g); float d = length(g + o - f);
    if (d < f1) { f2 = f1; f1 = d; id = o.x; } else if (d < f2) { f2 = d; }
  }
  return vec3(f2 - f1, id, f1);
}
vec2 dproj(vec3 p, vec3 n) { vec3 a = abs(n); return a.y > max(a.x, a.z) ? p.xz : (a.x > a.z ? p.zy : p.xy); }
`;
const HIDE_VERTEX = /* glsl */`
float dBk = step(1.5, aState);
float dHide = aPF.x < 0.5 ? dBk : (aPF.x < 1.5 ? 1.0 - dBk : 0.0);
if (dHide > 0.5) transformed = vec3(0.0);
`;
const SOLID_FRAG_COLOR = /* glsl */`
vec3 lp = vLp; vec3 ln = normalize(vLn);
vec2 pp = dproj(lp, ln);
float nz = dn3(lp * 6.0);
float tone = 0.9 + 0.2 * nz;
float dEm = 0.0;
float pat = floor(vRM.w + 0.5);
if (pat == 1.0) {            // wood planks + grain
  float py = fract(lp.y * 4.4 + 0.5);
  tone *= 0.68 + 0.32 * smoothstep(0.0, 0.07, py) * smoothstep(1.0, 0.93, py);
  #if DQ > 0
  tone *= 0.88 + 0.12 * sin((pp.x * 5.0 + dn3(lp * vec3(1.5, 8.0, 1.5)) * 2.2) * 6.2831);
  #endif
} else if (pat == 2.0) {     // metal panels with seams + brushed streaks
  vec2 g2 = abs(fract(pp * 1.8 + 0.5) - 0.5);
  tone = (0.92 + 0.12 * nz) * (1.0 - 0.5 * smoothstep(0.462, 0.488, max(g2.x, g2.y)));
  #if DQ > 0
  tone *= 0.95 + 0.07 * dn3(vec3(pp.x * 30.0, pp.y * 1.2, lp.y * 2.0));
  #endif
} else if (pat == 3.0) {     // weathered stone
  tone = 0.78 + 0.32 * dn3(lp * 2.3) + 0.08 * nz;
  #if DQ > 0
  tone *= 0.84 + 0.16 * smoothstep(0.0, 0.06, dvor(pp * 1.6 + 7.3).x);
  #endif
} else if (pat == 4.0) {     // crystal: brighter toward the tips, inner facets
  tone = 0.62 + 0.5 * smoothstep(-0.1, 1.8, lp.y) + 0.22 * nz;
} else if (pat == 5.0) {     // magma veins (emissive)
  vec3 mv = dvor(pp * 1.45 + 2.0);
  float vein = 1.0 - smoothstep(0.012, 0.1, mv.x);
  dEm = vein * (0.7 + 0.3 * sin(uTime * 2.2 + mv.y * 6.2831)) * 1.5;
  tone *= (1.0 - 0.7 * vein) * (0.8 + 0.3 * dn3(lp * 3.0));
} else if (pat == 6.0) {     // ice: streaks + frosty variation
  tone = 0.84 + 0.26 * dn3(lp * vec3(2.5, 7.0, 2.5));
} else if (pat == 7.0) {     // hazard stripes
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.035), 0.88 * step(0.5, fract((lp.x + lp.z) * 2.0 + lp.y * 3.2)));
}
#if DQ > 1
if (pat < 3.5 || pat > 6.5) {  // grime (high/ultra): vertical run-off streaks + dirt pooling low on the prop
  tone *= 0.86 + 0.14 * smoothstep(0.2, 0.8, dn3(lp * vec3(5.0, 0.6, 5.0) + 1.7));
  tone *= 0.9 + 0.1 * smoothstep(0.0, 0.35, lp.y + 0.15 * nz);
}
#endif
diffuseColor.rgb *= tone;
float crack = 0.0;
if (vDmg > 0.02) {
  // crack stages: hairlines appear in patches near the first hits, spread over the prop and widen; heavy damage adds a
  // second, finer network. Lines are broken (only some cell edges crack) and get chipped, lighter rims.
  float st = smoothstep(0.03, 0.22, vDmg);
  vec3 cv = dvor(pp * 3.0 + 3.1);
  float spread = 1.0 - smoothstep(vDmg * 1.25 - 0.06, vDmg * 1.25 + 0.1, dn3(lp * 1.6 + 4.7));
  float m1 = spread * step(cv.y, 0.22 + vDmg * 0.75) * st;
  float cw = 0.014 + 0.03 * vDmg;
  float line = 1.0 - smoothstep(cw * 0.4, cw, cv.x);
  float chip = (1.0 - smoothstep(cw, cw * 2.8, cv.x) - line) * m1;
  crack = line * m1;
  #if DQ > 0
  if (vDmg > 0.45) {
    vec3 cv2 = dvor(pp * 5.3 + 11.0);
    crack = max(crack, (1.0 - smoothstep(0.006, 0.022, cv2.x)) * step(cv2.y, (vDmg - 0.45) * 1.7) * spread * 0.8);
  }
  #endif
  diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * 1.3 + 0.035, clamp(chip, 0.0, 1.0) * 0.55);
  diffuseColor.rgb *= 1.0 - 0.86 * crack;
}
`;
function solidMaterial(DQ, U, crackHex, crackGlow) {
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, metalness: 1 });
  mat.name = 'destruct_solid';
  mat.userData.uCrack = { value: new THREE.Color(crackHex || '#000000') };
  mat.userData.uCrackGlow = { value: fin(+crackGlow, 0) };
  mat.onBeforeCompile = (sh) => {
    sh.uniforms.uTime = U.uTime; sh.uniforms.uCrack = mat.userData.uCrack; sh.uniforms.uCrackGlow = mat.userData.uCrackGlow;
    sh.defines = sh.defines || {}; sh.defines.DQ = DQ;
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nattribute vec4 aRM;\nattribute vec2 aPF;\nattribute float aState;\nvarying vec4 vRM;\nvarying vec3 vLp;\nvarying vec3 vLn;\nvarying float vDmg;\nvarying float vHeat;\nvarying float vFr;\nvarying float vFlash;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvRM = aRM; vLp = position; vLn = normal; vFr = aPF.y;\n#ifdef USE_INSTANCING_COLOR\nvFlash = max(0.0, instanceColor.g - 1.0);\n#else\nvFlash = 0.0;\n#endif\n' + HIDE_VERTEX + 'vDmg = (1.0 - dBk) * aState; vHeat = dBk * (aState - 2.0);');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform float uTime;\nuniform vec3 uCrack;\nuniform float uCrackGlow;\nvarying vec4 vRM;\nvarying vec3 vLp;\nvarying vec3 vLn;\nvarying float vDmg;\nvarying float vHeat;\nvarying float vFr;\nvarying float vFlash;\n' + GLSL_NOISE)
      .replace('#include <color_fragment>', '#include <color_fragment>\n' + SOLID_FRAG_COLOR)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = clamp(vRM.x * (0.82 + 0.36 * nz) + crack * 0.3, 0.04, 1.0);')
      .replace('#include <metalnessmap_fragment>', 'float metalnessFactor = vRM.y;')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb * vRM.z + uCrack * (dEm + crack * uCrackGlow * (0.6 + vDmg) + vFr * vHeat * (0.15 + 2.2 * smoothstep(0.42, 0.78, dn3(vLp * 7.0 + 2.3))));\nif (vFlash > 0.0) { float fRim = 1.0 - abs(dot(normal, normalize(vViewPosition))); totalEmissiveRadiance += vec3(1.0, 0.93, 0.82) * vFlash * (0.22 + 0.5 * fRim * fRim); }');
  };
  mat.customProgramCacheKey = () => 'destruct_solid_v4_' + DQ;
  return mat;
}
function depthMaterial() {
  const mat = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking });
  mat.name = 'destruct_depth';
  mat.onBeforeCompile = (sh) => {
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nattribute vec2 aPF;\nattribute float aState;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\n' + HIDE_VERTEX);
  };
  mat.customProgramCacheKey = () => 'destruct_depth_v3';
  return mat;
}
function glowMaterial(U) {
  const mat = new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false });
  mat.name = 'destruct_glow';
  mat.onBeforeCompile = (sh) => {
    sh.uniforms.uTime = U.uTime;
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nattribute vec2 aGF;\nuniform float uTime;\nvarying vec3 vGlp;\nvarying float vGpat;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvGlp = position; vGpat = aGF.y;\nif (abs(aGF.x) > 0.0) { float sa = aGF.x * uTime; float cs = cos(sa); float sn = sin(sa); transformed.xz = vec2(cs * transformed.x - sn * transformed.z, sn * transformed.x + cs * transformed.z); }');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform float uTime;\nvarying vec3 vGlp;\nvarying float vGpat;')
      .replace('#include <color_fragment>', `#include <color_fragment>
if (vGpat > 0.5) {
  float row = floor(vGlp.y * 18.0);
  float txt = step(0.38, fract(sin(row * 12.9898 + floor((vGlp.x + 1.0) * 7.0) * 4.13) * 43758.5453));
  float line = step(0.35, fract(vGlp.y * 18.0));
  float sweep = 1.0 - smoothstep(0.0, 0.06, abs(fract(vGlp.y * 0.9 - uTime * 0.3) - 0.5));
  diffuseColor.rgb *= 0.3 + 0.55 * txt * line + 0.35 * sweep;
}`);
  };
  mat.customProgramCacheKey = () => 'destruct_glow_v3';
  return mat;
}
function debrisMaterial() {
  const mat = new THREE.MeshStandardMaterial({ roughness: 1, metalness: 1, flatShading: true });
  mat.name = 'destruct_debris';
  mat.onBeforeCompile = (sh) => {
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nattribute float aInner;\nattribute vec3 aInnerCol;\nattribute float aHeat;\nattribute vec2 aDRM;\nvarying float vIn;\nvarying vec3 vInC;\nvarying float vHt;\nvarying vec2 vDRM;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvIn = aInner; vInC = aInnerCol; vHt = aHeat; vDRM = aDRM;');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying float vIn;\nvarying vec3 vInC;\nvarying float vHt;\nvarying vec2 vDRM;')
      .replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb = mix(diffuseColor.rgb, vInC, vIn);')
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = clamp(vDRM.x, 0.04, 1.0);')
      .replace('#include <metalnessmap_fragment>', 'float metalnessFactor = vDRM.y * (1.0 - 0.6 * vIn);')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += vInC * vHt * (0.3 + 0.7 * vIn);');
  };
  mat.customProgramCacheKey = () => 'destruct_debris_v3';
  return mat;
}

// ---------------------------------------------------------------- decal shader (scorch / rubble / contact shadow)
const DECAL_VS = `
attribute float aAlpha;
attribute float aSeed;
attribute float aGlow;
attribute float aKind;
attribute vec3 aTint;
varying vec2 vUv;
varying float vA;
varying float vS;
varying float vG;
varying float vK;
varying vec3 vT;
void main() {
  vUv = uv; vA = aAlpha; vS = aSeed; vG = aGlow; vK = aKind; vT = aTint;
  vec4 p = vec4(position, 1.0);
  #ifdef USE_INSTANCING
  p = instanceMatrix * p;
  #endif
  gl_Position = projectionMatrix * modelViewMatrix * p;
}`;
const DECAL_FS = `
varying vec2 vUv;
varying float vA;
varying float vS;
varying float vG;
varying float vK;
varying vec3 vT;
float hsh(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7)) + vS * 17.0) * 43758.5453); }
float vnoise(vec2 p) {
  vec2 i = floor(p); vec2 f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hsh(i), hsh(i + vec2(1.0, 0.0)), f.x), mix(hsh(i + vec2(0.0, 1.0)), hsh(i + vec2(1.0, 1.0)), f.x), f.y);
}
void main() {
  vec2 c = vUv * 2.0 - 1.0;
  float r = length(c);
  if (vA < 0.004 || r > 1.0) discard;
  vec3 col; float a;
  if (vK > 1.5) {                      // soft contact shadow
    float m = 1.0 - smoothstep(0.15, 1.0, r);
    a = m * m * vA; col = vec3(0.0);
  } else {
    float ang = atan(c.y, c.x);
    float edge = 0.72 + 0.28 * vnoise(vec2(ang * 2.2 + vS * 7.0, vS * 3.0));
    float m = 1.0 - smoothstep(edge * 0.5, edge, r);
    float speck = vnoise(c * 6.0 + vS * 11.0);
    if (vK > 0.5) {                    // rubble / dust patch with pebbles
      float peb = step(0.74, vnoise(c * 11.0 + vS * 5.0));
      float dust = 0.55 + 0.45 * vnoise(c * 3.0 + vS);
      col = mix(vT * 0.42 * dust, vT * 0.16, peb);
      a = m * vA * (0.5 + 0.5 * peb) * (0.7 + 0.3 * speck);
    } else {                           // scorch with radial streaks and cooling embers
      m *= 0.62 + 0.38 * speck;
      float rays = 0.5 + 0.5 * sin(ang * 9.0 + vS * 20.0);
      m *= mix(1.0, 0.7 + 0.3 * rays, smoothstep(0.2, 0.9, r));
      a = m * vA;
      col = vec3(0.035, 0.03, 0.028);
      float core = (1.0 - smoothstep(0.0, 0.42, r)) * vG * (0.55 + 0.45 * speck);
      col += vec3(1.0, 0.36, 0.06) * core * 1.6;
    }
  }
  if (a < 0.01) discard;
  gl_FragColor = vec4(col, a);
}`;

// ---------------------------------------------------------------- quality presets
const QUALITY = {
  low:    { props: 6,  debris: 40,  debrisMul: 0.45, decals: 8,  seg: 0, life: [2.0, 3.2] },
  medium: { props: 10, debris: 96,  debrisMul: 0.75, decals: 14, seg: 1, life: [2.6, 4.2] },
  high:   { props: 14, debris: 160, debrisMul: 1,    decals: 20, seg: 2, life: [3.0, 4.8] },
  ultra:  { props: 16, debris: 220, debrisMul: 1.2,  decals: 24, seg: 2, life: [3.2, 5.0] },
};
const GRAVITY = 20, DECAL_LIFE = 12, MAX_FUSES = 32, SINK = 0.9;

let current = null;

// ---------------------------------------------------------------- populate
export function populate(ctx, arenaId, opts = {}) {
  ctx = ctx || {};
  if (ctx.destruct) call(ctx.destruct, 'dispose'); // re-populating the same battle replaces the old props
  let time = 0, disposed = false;
  const zeroM = new THREE.Matrix4().makeScale(0, 0, 0);

  const qName = (opts.quality || ctx.quality || RenderM.R?.quality || 'medium');
  const Q = QUALITY[qName] || QUALITY.medium;
  const id = String(arenaId ?? ctx.config?.arena ?? ctx.arena?.id ?? 'generic');
  const theme = themeFor(id);
  const rnd = mulberry(hashStr('destruct:' + id) ^ (fin(opts.seed, 0) >>> 0));
  const arenaR = clamp(fin(ctx.arena?.bounds?.radius, 24), 12, 80);
  const groundY = fin(ctx.arena?.groundY, 0);
  const rMin = 8, rMax = Math.max(rMin + 1.5, arenaR - 2);
  // area scaling: bigger arenas get a few more props
  const wanted = Math.max(0, Math.round(fin(opts.count, Q.props * clamp(arenaR / 24, 0.8, 1.4))));
  const qSeg = Q.seg;

  const root = new THREE.Group(); root.name = 'destructibles';
  const parentScene = ctx.scene && ctx.scene.isObject3D ? ctx.scene : null;
  if (parentScene) parentScene.add(root);
  const disposables = [];

  // ---- keep-out points (spawns) so props never sit on a spawn
  const keepOut = [];
  for (const sp of (Array.isArray(ctx.arena?.spawnPoints) ? ctx.arena.spawnPoints : [])) if (sp) keepOut.push(fin(sp.x, 0), fin(sp.z, 0));
  const hs = ctx.arena?.heroSpawn; if (hs) keepOut.push(fin(hs.x, 0), fin(hs.z, 0));

  // ---- pick kinds (weighted), guarantee at least one explosive when the theme has one
  const kindIds = Object.keys(theme.kinds).filter((k) => PROP_KINDS[k] && (!theme.hq?.[k] || qSeg >= 2));
  let wsum = 0; for (const k of kindIds) wsum += theme.kinds[k];
  const pickKind = () => { let x = rnd() * wsum; for (const k of kindIds) { x -= theme.kinds[k]; if (x <= 0) return k; } return kindIds[0]; };
  const kinds = [];
  for (let i = 0; i < wanted; i++) kinds.push(pickKind());
  const explosiveKinds = kindIds.filter((k) => PROP_KINDS[k].explosive);
  if (wanted >= 3 && explosiveKinds.length && !kinds.some((k) => PROP_KINDS[k].explosive)) kinds[1] = explosiveKinds[0];
  // explosives near each other make chain reactions possible: place barrels/cores in clusters of 2
  const props = [];
  const placed = []; // x,z,r
  const fits = (x, z, r) => {
    const d0 = Math.hypot(x, z); if (d0 < rMin || d0 > rMax) return false;
    for (let i = 0; i < placed.length; i += 3) { const dx = x - placed[i], dz = z - placed[i + 1]; if (dx * dx + dz * dz < (r + placed[i + 2] + 0.6) ** 2) return false; }
    for (let i = 0; i < keepOut.length; i += 2) { const dx = x - keepOut[i], dz = z - keepOut[i + 1]; if (dx * dx + dz * dz < (r + 1.6) ** 2) return false; }
    return true;
  };
  let lastExplosive = null;
  for (let i = 0; i < kinds.length; i++) {
    const kind = kinds[i], K = PROP_KINDS[kind];
    const scale = kind === 'pillar' || kind === 'car' || kind === 'statue' ? 0.95 + rnd() * 0.15 : 0.85 + rnd() * 0.3;
    const r = K.radius * scale;
    let x = 0, z = 0, ok = false;
    // cluster explosives next to the previous explosive (chain reactions)
    if (K.explosive && lastExplosive && rnd() < 0.7) {
      for (let t = 0; t < 10 && !ok; t++) {
        const a = rnd() * Math.PI * 2, d = lastExplosive.radius + r + 0.9 + rnd() * 1.6;
        x = lastExplosive.x + Math.sin(a) * d; z = lastExplosive.z + Math.cos(a) * d; ok = fits(x, z, r);
      }
    }
    for (let t = 0; t < 40 && !ok; t++) {
      const a = rnd() * Math.PI * 2, d = rMin + Math.sqrt(rnd()) * (rMax - rMin);
      x = Math.sin(a) * d; z = Math.cos(a) * d; ok = fits(x, z, r);
    }
    if (!ok) continue;
    placed.push(x, z, r);
    const p = {
      index: props.length, kind, name: K.name, x, z, y: groundY, rotY: rnd() * Math.PI * 2, scale, radius: r, height: K.height * scale,
      hp: K.hp * (0.85 + scale * 0.15), maxHp: 0, alive: true, explosive: K.explosive || null,
      flash: 0, shake: 0, phase: rnd() * 6.28, lastSrc: null, slot: -1, pos: new THREE.Vector3(x, groundY, z), obstacle: null,
      heat: 0, smokeT: 0,
    };
    p.maxHp = p.hp;
    props.push(p);
    if (K.explosive) lastExplosive = p;
  }

  // dev / tooling hook: rearrange or drop props before meshes are built (showcases, tests)
  if (typeof opts.place === 'function') { try { opts.place(props); } catch (e) { /* ignore */ } props.forEach((p, i) => { p.index = i; p.pos.set(p.x, p.y, p.z); }); }

  // ---- materials
  const U = { uTime: { value: 0 } };
  const glowMat = glowMaterial(U);
  const shadows = qName === 'high' || qName === 'ultra';
  const depthMat = shadows ? depthMaterial() : null;
  disposables.push(glowMat); if (depthMat) disposables.push(depthMat);

  // ---- per-kind instanced meshes (solid + optional true-emissive glow)
  const groups = {}; // kind -> {solid, glow, list:[props], palette, state, hasStump, fx}
  for (const p of props) (groups[p.kind] ||= { list: [] }).list.push(p);
  for (const kind of Object.keys(groups)) {
    const G = groups[kind];
    const pal = { ...BASE_COLORS[kind], ...(theme.colors[kind] || {}) };
    const variant = theme.variant?.[kind] || '';
    const env = { snow: theme.snow, moss: theme.moss, seed: hashStr(kind + id) % 1000 };
    let built; try { built = BUILDERS[kind](qSeg, variant, env); } catch (e) { built = { solid: [[box(1, 1, 1).translate(0, 0.5, 0), 'a', {}]], glow: [] }; }
    const hex = (k, d) => (typeof k === 'string' && k[0] === '#' ? k : pal[k] || d);
    let solidList = built.solid;
    if (qSeg === 0) solidList = solidList.filter(([, , o]) => fin(o?.part, 0) !== 1).map(([g, k, o]) => [g, k, { ...(o || {}), part: 0 }]);
    const dropped = built.solid.filter((e) => !solidList.some((x) => x[0] === e[0])); for (const [g] of dropped) g.dispose?.();
    const solidGeo = merge(solidList.map(([g, k, o]) => colorize(g, hex(k, '#888888'), o || {}, env)), SOLID_ATTRS);
    const glowGeo = merge(built.glow.map(([g, k, o]) => colorizeGlow(g, hex(k, '#ffffff'), o || {})), GLOW_ATTRS);
    G.palette = pal; G.variant = variant;
    G.hasStump = qSeg > 0 && solidList.some(([, , o]) => fin(o?.part, 0) === 1);
    // per-kind fx: fracture glow, debris style
    const KF = KIND_FX[kind] || KIND_FX.crate;
    const tech = kind === 'pillar' && variant === 'tech', metalCrate = kind === 'crate' && variant === 'metal';
    const crackKey = tech ? 'c' : KF.crack;
    const lighten = (h, t) => '#' + _c.set(h).lerp(_WHITE, t).getHexString();
    const innerKey = tech ? KF.techInner : metalCrate ? KF.metalInner : KF.inner;
    G.fx = {
      crack: crackKey ? hex(crackKey, '#ff7a2a') : null,
      glow: crackKey ? (tech ? 0.8 : fin(KF.glow, 1)) : 0,
      metal: metalCrate || tech || kind === 'car' || kind === 'console' || kind === 'barrel' || kind === 'core',
      heat: tech ? 0.3 : KF.heat,
      sh: metalCrate ? KF.metalSh : KF.sh,
      inner: innerKey === 'light' ? lighten(pal.a, 0.28) : hex(innerKey, '#808080'),
      rm: tech ? KF.techRm : metalCrate ? KF.metalRm : KF.rm,
      outer: kind === 'crystal' ? [pal.b, pal.c, pal.a] : kind === 'car' ? [pal.a, pal.a, pal.b, '#2b2f37'] : [pal.a, pal.a, pal.b],
    };
    const n = G.list.length;
    if (solidGeo) {
      G.state = new THREE.InstancedBufferAttribute(new Float32Array(n), 1); G.state.setUsage(THREE.DynamicDrawUsage);
      solidGeo.setAttribute('aState', G.state);
      const mat = solidMaterial(qSeg, U, G.fx.crack, G.fx.glow);
      G.solid = new THREE.InstancedMesh(solidGeo, mat, n); G.solid.name = 'prop_' + kind;
      G.solid.castShadow = shadows; G.solid.receiveShadow = shadows;
      if (depthMat) G.solid.customDepthMaterial = depthMat;
      root.add(G.solid); disposables.push(solidGeo, mat);
    }
    if (glowGeo) { G.glow = new THREE.InstancedMesh(glowGeo, glowMat, n); G.glow.name = 'propglow_' + kind; root.add(G.glow); disposables.push(glowGeo); }
    G.list.forEach((p, i) => { p.slot = i; p.group = G; writeProp(p); });
    for (const m of [G.solid, G.glow]) if (m) { m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; m.computeBoundingSphere?.(); }
  }
  // props are static; bounding spheres were computed with full extents, so frustum culling stays correct even while shaking

  // ---- debris pool: fractured chunks (outer colour = instance colour, fracture faces = aInnerCol, heat glow cools)
  const DN = Q.debris;
  const debrisGeo = chunkGeometry();
  const aInnerCol = new THREE.InstancedBufferAttribute(new Float32Array(DN * 3), 3);
  const aHeat = new THREE.InstancedBufferAttribute(new Float32Array(DN), 1); aHeat.setUsage(THREE.DynamicDrawUsage);
  const aDRM = new THREE.InstancedBufferAttribute(new Float32Array(DN * 2), 2);
  debrisGeo.setAttribute('aInnerCol', aInnerCol); debrisGeo.setAttribute('aHeat', aHeat); debrisGeo.setAttribute('aDRM', aDRM);
  const debrisMat = debrisMaterial();
  const debris = new THREE.InstancedMesh(debrisGeo, debrisMat, DN); debris.name = 'debris';
  debris.frustumCulled = false; debris.castShadow = shadows;
  disposables.push(debrisGeo, debrisMat);
  const dPos = new Float32Array(DN * 3), dVel = new Float32Array(DN * 3), dQuat = new Float32Array(DN * 4), dAx = new Float32Array(DN * 4);
  const dSize = new Float32Array(DN * 3), dLife = new Float32Array(DN), dMax = new Float32Array(DN), dH0 = new Float32Array(DN);
  for (let i = 0; i < DN; i++) { debris.setMatrixAt(i, zeroM); debris.setColorAt(i, _c.set(1, 1, 1)); dQuat[i * 4 + 3] = 1; }
  debris.instanceMatrix.needsUpdate = true; debris.instanceColor.needsUpdate = true;
  debris.count = 0; debris.visible = false; // only the used instance range is drawn (no draw call at rest)
  root.add(debris);
  let dCursor = 0, dActive = 0, debrisDirty = false;

  // ---- decal pool: [0, NP) static contact shadows under props, [NP, NP + CN) scorch / rubble marks
  const NP = props.length, CN = Q.decals, DT = NP + CN;
  const decalGeo = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
  const aAlpha = new THREE.InstancedBufferAttribute(new Float32Array(DT), 1);
  const aSeed = new THREE.InstancedBufferAttribute(new Float32Array(DT), 1);
  const aGlow = new THREE.InstancedBufferAttribute(new Float32Array(DT), 1);
  const aKind = new THREE.InstancedBufferAttribute(new Float32Array(DT), 1);
  const aTint = new THREE.InstancedBufferAttribute(new Float32Array(DT * 3), 3);
  aAlpha.setUsage(THREE.DynamicDrawUsage); aGlow.setUsage(THREE.DynamicDrawUsage);
  decalGeo.setAttribute('aAlpha', aAlpha); decalGeo.setAttribute('aSeed', aSeed); decalGeo.setAttribute('aGlow', aGlow);
  decalGeo.setAttribute('aKind', aKind); decalGeo.setAttribute('aTint', aTint);
  const decalMat = new THREE.ShaderMaterial({
    vertexShader: DECAL_VS, fragmentShader: DECAL_FS, transparent: true, depthWrite: false,
    polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4, fog: false, toneMapped: false,
  });
  decalMat.name = 'destruct_scorch';
  const decals = new THREE.InstancedMesh(decalGeo, decalMat, Math.max(1, DT)); decals.name = 'scorch';
  decals.frustumCulled = false; decals.renderOrder = 1;
  for (let i = 0; i < Math.max(1, DT); i++) decals.setMatrixAt(i, zeroM);
  for (let k = 0; k < NP; k++) {
    const p = props[k], F = FOOT[p.kind] || [1.6, 1.6];
    aKind.array[k] = 2; aAlpha.array[k] = 0.55; aSeed.array[k] = k;
    _p.set(p.x, groundY + 0.012, p.z); _e.set(0, p.rotY, 0); _q.setFromEuler(_e); _s.set(F[0] * p.scale, 1, F[1] * p.scale);
    _m.compose(_p, _q, _s); decals.setMatrixAt(k, _m);
  }
  decals.instanceMatrix.needsUpdate = true;
  root.add(decals);
  disposables.push(decalGeo, decalMat);
  const cLife = new Float32Array(CN), cMax = new Float32Array(CN), cPeak = new Float32Array(CN), cGlow0 = new Float32Array(CN);
  let cCursor = 0, cActive = 0;

  // ---- fuse queue (pending explosions)
  const fuseProp = new Array(MAX_FUSES).fill(null), fuseT = new Float32Array(MAX_FUSES);
  let fuseCount = 0;

  // ---- obstacles bridge
  const obstacles = Array.isArray(ctx.obstacles) ? ctx.obstacles : null;
  for (const p of props) {
    p.obstacle = { id: 'prop' + p.index, kind: p.kind, x: p.x, z: p.z, r: p.radius, radius: p.radius, height: p.height, pos: p.pos, alive: true, destructible: true, prop: p };
    if (obstacles) obstacles.push(p.obstacle);
  }

  let broken = 0, exploded = 0;
  const atkDefault = 60 + 8 * clamp(fin(ctx.config?.enemyLevel, 1), 1, 150);

  // ---------------------------------------------------------- per-prop matrix/color/state
  function writeProp(p) {
    const G = p.group; if (!G) return;
    if (!p.alive) {
      G.glow?.setMatrixAt(p.slot, zeroM);
      if (G.hasStump && G.solid) {
        _p.set(p.x, p.y, p.z); _e.set(0, p.rotY, 0); _q.setFromEuler(_e); _s.set(p.scale, p.scale, p.scale);
        _m.compose(_p, _q, _s); G.solid.setMatrixAt(p.slot, _m);
        G.solid.setColorAt(p.slot, _c.setRGB(1, 1, 1));
        G.state.array[p.slot] = 2 + Math.max(0, p.heat);
      } else G.solid?.setMatrixAt(p.slot, zeroM);
      return;
    }
    const dmg = p.maxHp > 0 ? clamp(1 - p.hp / p.maxHp, 0, 0.999) : 0;
    let ox = 0, oz = 0, tilt = 0;
    if (p.shake > 0) { const w = Math.sin(time * 55 + p.phase) * p.shake; ox = w * 0.07; oz = Math.cos(time * 47 + p.phase) * p.shake * 0.05; tilt = w * 0.05; }
    const lean = p.height > 2 ? dmg * dmg * 0.045 : 0; // tall props start to lean as they crack
    _p.set(p.x + ox, p.y, p.z + oz); _e.set(tilt + lean * Math.cos(p.phase), p.rotY, -tilt * 0.6 + lean * Math.sin(p.phase)); _q.setFromEuler(_e); _s.set(p.scale, p.scale, p.scale);
    _m.compose(_p, _q, _s);
    G.solid?.setMatrixAt(p.slot, _m); G.glow?.setMatrixAt(p.slot, _m);
    if (G.state) G.state.array[p.slot] = dmg;
    const f = p.flash;
    const k = 1 + f * 1.4; // >1 = brighter (instanceColor multiplies vertex colours)
    if (G.solid) G.solid.setColorAt(p.slot, _c.setRGB(k, k * (1 - f * 0.08), k * (1 - f * 0.2)));
    if (G.glow) {
      let g = 1 + f * 0.8;
      if (p.explosive) { g *= 0.85 + 0.25 * Math.sin(time * (3 + dmg * 14) + p.phase) + dmg * 0.5; }
      else g *= 1 - dmg * 0.35 * (0.5 + 0.5 * Math.sin(time * 23 + p.phase)); // damaged electronics flicker
      G.glow.setColorAt(p.slot, _c.setRGB(g, g, g));
    }
  }
  function markDirty(G) {
    if (G.solid) { G.solid.instanceMatrix.needsUpdate = true; if (G.solid.instanceColor) G.solid.instanceColor.needsUpdate = true; if (G.state) G.state.needsUpdate = true; }
    if (G.glow) { G.glow.instanceMatrix.needsUpdate = true; if (G.glow.instanceColor) G.glow.instanceColor.needsUpdate = true; }
  }

  // ---------------------------------------------------------- debris
  // spawn `count` chunks from prop p. at: optional hit point (chips); sizeMul scales chunk size
  function spawnDebris(p, count, speed, at = null, sizeMul = 1, heatMul = 1) {
    const G = p.group, S = G?.fx || { sh: [1, 1, 1], inner: '#888888', rm: [0.8, 0], heat: 0, outer: ['#888888'] };
    const top = p.height, K = PROP_KINDS[p.kind];
    _c2.set(S.inner); const ir = _c2.r, ig = _c2.g, ib = _c2.b;
    const glowKind = p.kind === 'crystal' || p.kind === 'lavarock' || p.kind === 'core' || p.kind === 'icespire';
    for (let n = 0; n < count; n++) {
      // take a free slot if possible (ring cursor otherwise recycles the oldest)
      // lowest free slot keeps the drawn instance range short; when full, recycle round-robin (oldest-ish)
      let i = -1;
      for (let j = 0; j < DN; j++) if (dLife[j] <= 0) { i = j; break; }
      if (i < 0) { i = dCursor; dCursor = (dCursor + 1) % DN; }
      if (dLife[i] <= 0) dActive++;
      if (i + 1 > debris.count) debris.count = i + 1;
      debris.visible = true;
      const a = Math.random() * Math.PI * 2, rr = Math.random() * p.radius * 0.8;
      const i3 = i * 3;
      if (at) { dPos[i3] = at.x + (Math.random() - 0.5) * 0.3; dPos[i3 + 1] = clamp(at.y, p.y + 0.2, p.y + top) + (Math.random() - 0.5) * 0.3; dPos[i3 + 2] = at.z + (Math.random() - 0.5) * 0.3; }
      else { dPos[i3] = p.x + Math.sin(a) * rr; dPos[i3 + 1] = p.y + 0.2 + Math.random() * top * 0.85; dPos[i3 + 2] = p.z + Math.cos(a) * rr; }
      const sp = speed * (0.5 + Math.random() * 0.8);
      dVel[i3] = Math.sin(a) * sp; dVel[i3 + 1] = 2.5 + Math.random() * speed * 0.9; dVel[i3 + 2] = Math.cos(a) * sp;
      const cs = K.chunk * p.scale * (0.55 + Math.random() * 0.9) * sizeMul;
      dSize[i3] = cs * S.sh[0] * (0.7 + Math.random() * 0.6); dSize[i3 + 1] = cs * S.sh[1] * (0.6 + Math.random() * 0.7); dSize[i3 + 2] = cs * S.sh[2] * (0.7 + Math.random() * 0.6);
      _ax.set(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5); if (_ax.lengthSq() < 1e-4) _ax.set(0, 1, 0); _ax.normalize();
      const i4 = i * 4;
      dAx[i4] = _ax.x; dAx[i4 + 1] = _ax.y; dAx[i4 + 2] = _ax.z; dAx[i4 + 3] = 4 + Math.random() * 10;
      _q.setFromAxisAngle(_ax, Math.random() * 6.28); dQuat[i4] = _q.x; dQuat[i4 + 1] = _q.y; dQuat[i4 + 2] = _q.z; dQuat[i4 + 3] = _q.w;
      dLife[i] = dMax[i] = (Q.life[0] + Math.random() * (Q.life[1] - Q.life[0])) * (sizeMul < 0.8 ? 0.6 : 1);
      const hot = S.heat * heatMul * (n % 3 === 0 ? 1 : glowKind ? 0.3 : 0);
      dH0[i] = hot; aHeat.array[i] = hot;
      aInnerCol.array[i3] = ir; aInnerCol.array[i3 + 1] = ig; aInnerCol.array[i3 + 2] = ib;
      aDRM.array[i * 2] = S.rm[0]; aDRM.array[i * 2 + 1] = S.rm[1];
      _c.set(S.outer[(n * 7 + (Math.random() * 3 | 0)) % S.outer.length]).multiplyScalar(0.85 + Math.random() * 0.3);
      debris.setColorAt(i, _c);
    }
    debris.instanceColor.needsUpdate = true; aInnerCol.needsUpdate = true; aDRM.needsUpdate = true; aHeat.needsUpdate = true; debrisDirty = true;
  }
  // explosions shove nearby debris
  function kickDebris(x, z, R, power) {
    for (let i = 0; i < debris.count; i++) {
      if (dLife[i] <= 0) continue;
      const i3 = i * 3, dx = dPos[i3] - x, dz = dPos[i3 + 2] - z, d = Math.sqrt(dx * dx + dz * dz);
      if (d > R || d < 1e-3) continue;
      const k = power * (1 - d / R);
      dVel[i3] += dx / d * k; dVel[i3 + 2] += dz / d * k; dVel[i3 + 1] += k * 0.8; dAx[i * 4 + 3] += k * 2;
    }
  }
  function updateDebris(dt) {
    if (dActive <= 0 && !debrisDirty) return;
    let alive = 0, hotLeft = false, top = 0;
    const N = debris.count;
    for (let i = 0; i < N; i++) {
      if (dLife[i] <= 0) continue;
      dLife[i] -= dt;
      const i3 = i * 3, i4 = i * 4;
      if (dLife[i] <= 0) { dLife[i] = 0; debris.setMatrixAt(i, zeroM); if (aHeat.array[i] !== 0) { aHeat.array[i] = 0; hotLeft = true; } continue; }
      alive++; top = i + 1;
      // integrate
      dVel[i3 + 1] -= GRAVITY * dt;
      dPos[i3] += dVel[i3] * dt; dPos[i3 + 1] += dVel[i3 + 1] * dt; dPos[i3 + 2] += dVel[i3 + 2] * dt;
      const floor = groundY + dSize[i3 + 1] * 0.45;
      if (dPos[i3 + 1] < floor) {
        dPos[i3 + 1] = floor;
        if (dVel[i3 + 1] < 0) dVel[i3 + 1] = -dVel[i3 + 1] * 0.3;
        if (dVel[i3 + 1] < 0.8) dVel[i3 + 1] = 0;
        dVel[i3] *= 0.7; dVel[i3 + 2] *= 0.7; dAx[i4 + 3] *= 0.62;   // friction: chunks tumble to rest
      }
      // keep debris inside the arena
      const rr = dPos[i3] * dPos[i3] + dPos[i3 + 2] * dPos[i3 + 2];
      if (rr > arenaR * arenaR) { const k = arenaR / Math.sqrt(rr); dPos[i3] *= k; dPos[i3 + 2] *= k; dVel[i3] *= -0.3; dVel[i3 + 2] *= -0.3; }
      // spin
      if (dAx[i4 + 3] > 0.05) {
        _ax.set(dAx[i4], dAx[i4 + 1], dAx[i4 + 2]); _dq.setFromAxisAngle(_ax, dAx[i4 + 3] * dt);
        _q.set(dQuat[i4], dQuat[i4 + 1], dQuat[i4 + 2], dQuat[i4 + 3]).premultiply(_dq).normalize();
        dQuat[i4] = _q.x; dQuat[i4 + 1] = _q.y; dQuat[i4 + 2] = _q.z; dQuat[i4 + 3] = _q.w;
      } else _q.set(dQuat[i4], dQuat[i4 + 1], dQuat[i4 + 2], dQuat[i4 + 3]);
      // heat cools over ~2 s
      if (dH0[i] > 0) { const h = dH0[i] * Math.max(0, 1 - (dMax[i] - dLife[i]) / 2.2); aHeat.array[i] = h; hotLeft = true; }
      // settled chunks sink into the ground during the last SINK seconds
      const fade = dLife[i] < SINK ? dLife[i] / SINK : 1;
      _p.set(dPos[i3], dPos[i3 + 1] - (1 - fade) * dSize[i3 + 1] * 0.9, dPos[i3 + 2]);
      const sc = 0.45 + 0.55 * fade;
      _s.set(dSize[i3] * sc, dSize[i3 + 1] * sc, dSize[i3 + 2] * sc);
      _m.compose(_p, _q, _s); debris.setMatrixAt(i, _m);
    }
    dActive = alive;
    debris.count = top; debris.visible = top > 0;
    debris.instanceMatrix.needsUpdate = true;
    if (hotLeft) aHeat.needsUpdate = true;
    debrisDirty = alive > 0;
  }

  // ---------------------------------------------------------- decals
  // kind: 0 scorch (glow = embers), 1 rubble/dust patch tinted `tint`
  function spawnDecal(x, z, radius, alpha, glow, kind = 0, tint = '#8a8070') {
    if (CN <= 0) return;
    let i = -1;
    for (let t = 0; t < CN; t++) { const j = (cCursor + t) % CN; if (cLife[j] <= 0) { i = j; break; } }
    if (i < 0) i = cCursor;
    cCursor = (i + 1) % CN;
    if (cLife[i] <= 0) cActive++;
    cLife[i] = cMax[i] = DECAL_LIFE * (0.8 + Math.random() * 0.4);
    cPeak[i] = alpha; cGlow0[i] = glow;
    const k = NP + i;
    aSeed.array[k] = Math.random() * 10; aKind.array[k] = kind;
    _c.set(tint); aTint.array[k * 3] = _c.r; aTint.array[k * 3 + 1] = _c.g; aTint.array[k * 3 + 2] = _c.b;
    aAlpha.array[k] = alpha; aGlow.array[k] = glow;
    _p.set(x, groundY + 0.025 + (i % 8) * 0.002, z); _e.set(0, Math.random() * 6.28, 0); _q.setFromEuler(_e); _s.set(radius * 2, 1, radius * 2);
    _m.compose(_p, _q, _s); decals.setMatrixAt(k, _m);
    decals.instanceMatrix.needsUpdate = true; aSeed.needsUpdate = true; aAlpha.needsUpdate = true; aGlow.needsUpdate = true; aKind.needsUpdate = true; aTint.needsUpdate = true;
  }
  function updateDecals(dt) {
    if (cActive <= 0) return;
    let alive = 0, matDirty = false;
    for (let i = 0; i < CN; i++) {
      if (cLife[i] <= 0) continue;
      const k = NP + i;
      cLife[i] -= dt;
      if (cLife[i] <= 0) { cLife[i] = 0; aAlpha.array[k] = 0; aGlow.array[k] = 0; decals.setMatrixAt(k, zeroM); matDirty = true; continue; }
      alive++;
      const age = cMax[i] - cLife[i];
      aAlpha.array[k] = cPeak[i] * Math.min(1, cLife[i] / 3);           // fade out over the last 3 s
      aGlow.array[k] = cGlow0[i] * Math.max(0, 1 - age / 2.5);           // embers cool in 2.5 s
    }
    cActive = alive;
    aAlpha.needsUpdate = true; aGlow.needsUpdate = true;
    if (matDirty) decals.instanceMatrix.needsUpdate = true;
  }

  // ---------------------------------------------------------- hits / breaking
  const _hitAt = new THREE.Vector3();
  function hitProp(p, dmg, src, at = null) {
    if (disposed || !p || !p.alive) return false;
    dmg = fin(dmg, 1); if (dmg <= 0) return false;
    p.hp -= dmg;
    if (src && src.side) p.lastSrc = src;
    p.flash = 1; p.shake = Math.min(1, p.shake + 0.6 + dmg * 0.1);
    if (p.hp <= 0) { breakProp(p); return true; }
    // chips fly off the side facing the hit
    if (at) { const dx = at.x - p.x, dz = at.z - p.z, d = Math.hypot(dx, dz) || 1; _hitAt.set(p.x + dx / d * p.radius * 0.8, fin(at.y, p.y + p.height * 0.5), p.z + dz / d * p.radius * 0.8); }
    else _hitAt.set(p.x + Math.sin(p.phase + time * 3) * p.radius * 0.8, p.y + p.height * (0.3 + Math.random() * 0.5), p.z + Math.cos(p.phase + time * 3) * p.radius * 0.8);
    if (Q.seg > 0) spawnDebris(p, Q.seg > 1 ? 3 : 2, 3, _hitAt, 0.45, 0.6);
    const hfx = p.group?.fx, sparkHit = !!(hfx?.crack || hfx?.metal) && Math.random() < 0.5;
    // metal props without crack glow: on low/medium the spark burst replaces the dust chips (same particle budget)
    if (Math.random() < 0.6 && !(sparkHit && !hfx.crack && Q.seg < 2)) call(ctx.fx, 'burst', _hitAt.clone(), { color: PROP_KINDS[p.kind].dust, count: 5, speed: 3, size: 0.12, life: 0.35, kind: 'shard' });
    if (sparkHit) call(ctx.fx, 'burst', _hitAt.clone(), { kind: 'spark', color: '#ffffff', color2: hfx.metal ? '#ffc35a' : hfx.crack, count: 5, speed: 5, size: 0.1, life: 0.3 });
    call(ctx.audio, 'play', p.kind === 'crystal' || p.kind === 'icespire' ? 'crystal' : 'metal', { vol: 0.25, pitch: PROP_KINDS[p.kind].pitch * 1.3 });
    writeProp(p); markDirty(p.group);
    return false;
  }

  function breakProp(p) {
    if (!p.alive) return;
    p.alive = false; p.hp = 0; p.flash = 0; p.shake = 0; broken++;
    const K = PROP_KINDS[p.kind], G = p.group, pal = G?.palette || BASE_COLORS[p.kind];
    p.heat = G?.fx?.heat || 0;
    writeProp(p); markDirty(G || {});
    // contact shadow: keep a faint one under the stump, none otherwise
    if (p.index < NP) {
      if (G?.hasStump) aAlpha.array[p.index] = 0.32; else { aAlpha.array[p.index] = 0; decals.setMatrixAt(p.index, zeroM); decals.instanceMatrix.needsUpdate = true; }
      aAlpha.needsUpdate = true;
    }
    // obstacle out
    if (p.obstacle) { p.obstacle.alive = false; if (obstacles) { const k = obstacles.indexOf(p.obstacle); if (k >= 0) obstacles.splice(k, 1); } }
    // debris: fractured chunks; glowing kinds throw hot ones
    const cnt = Math.max(2, Math.round(K.debris * Q.debrisMul * (0.8 + p.scale * 0.3)));
    spawnDebris(p, cnt, p.explosive ? 8 : 4.2);
    const crack = G?.fx?.crack || null;
    // dust: a rising cloud + a ground-hugging ring, then sparks / splinters / shards
    const mid = p.pos.clone().setY(p.y + p.height * 0.4);
    call(ctx.fx, 'burst', mid, { color: K.dust, count: Math.round(12 * Q.debrisMul) + 4, speed: 2.4, size: 0.6, life: 1.0, gravity: -0.4, kind: 'smoke', radius: p.radius * 0.6 });
    call(ctx.fx, 'burst', p.pos.clone().setY(p.y + 0.25), { color: K.dust, count: Math.round(10 * Q.debrisMul) + 3, speed: 3.2, size: 0.7, life: 1.2, gravity: -0.05, kind: 'smoke', spread: 'ring', radius: p.radius, alpha: 0.4 });
    if (crack) call(ctx.fx, 'burst', mid.clone(), { color: '#ffffff', color2: crack, count: Math.round(14 * Q.debrisMul) + 3, speed: 7, size: 0.13, life: 0.5, gravity: 9, kind: 'spark' });
    const metalFx = !!G?.fx?.metal && (!crack || Q.seg > 1); // low/medium: metal sparks replace (never add to) the other burst
    if (metalFx) call(ctx.fx, 'burst', mid.clone(), { color: '#fff4d0', color2: '#ffae3a', count: Math.round(10 * Q.debrisMul) + 3, speed: 8, size: 0.09, life: 0.45, gravity: 14, kind: 'spark' });
    if (!crack && !(metalFx && Q.seg < 2)) call(ctx.fx, 'burst', mid.clone(), { color: G?.fx?.inner || K.dust, color2: K.dust, count: Math.round(10 * Q.debrisMul) + 2, speed: 6, size: 0.18, life: 0.6, gravity: 12, kind: 'shard' });
    if (p.kind === 'crystal' || p.kind === 'icespire') {
      call(ctx.fx, 'ring', p.pos.clone().setY(p.y + 0.1), { color: crack || pal.b, radius: 2.2, life: 0.4, thickness: 0.15 });
      call(ctx.fx, 'burst', mid.clone(), { kind: 'star', color: '#ffffff', color2: crack || pal.b, count: 6, speed: 3, size: 0.3, life: 0.5 });
      call(ctx.fx, 'decal', p.pos.clone(), { kind: 'frost', color: crack || pal.b, radius: p.radius * 1.6, life: 8 });
    }
    if (p.kind === 'pillar' || p.kind === 'statue' || p.kind === 'lavarock') call(ctx.fx, 'decal', p.pos.clone(), { kind: 'cracks', radius: p.radius * 1.8, life: 8 });
    if (p.kind === 'lavarock') call(ctx.fx, 'burst', mid.clone(), { color: '#ff8a2a', count: 12, speed: 3, size: 0.18, life: 1.2, gravity: -1.5, kind: 'ember' });
    // sound
    const snd = K.sound === 'explosion' ? 'metal' : K.sound;
    call(ctx.audio, 'play', snd, { vol: 0.7, pitch: K.pitch * (0.9 + Math.random() * 0.2) });
    if (p.kind === 'pillar' || p.kind === 'lavarock' || p.kind === 'statue') call(ctx.audio, 'play', 'explosion', { vol: 0.3, pitch: 0.5 });
    // rubble mark for non-explosives (explosives get a scorch when they go off)
    if (!p.explosive) spawnDecal(p.x, p.z, p.radius * 1.6, 0.6, 0, 1, K.dust);
    call(ctx, 'shake', p.kind === 'pillar' || p.kind === 'car' || p.kind === 'statue' ? 0.25 : 0.1);
    try { Ev.emit?.('propBroken', { kind: p.kind, arena: id, explosive: !!p.explosive, byHero: p.lastSrc?.side === 'hero' }); } catch (e) { /* ignore */ }
    // explosives: arm the fuse
    if (p.explosive) {
      if (fuseCount < MAX_FUSES) { fuseProp[fuseCount] = p; fuseT[fuseCount] = p.explosive.fuse * (0.8 + Math.random() * 0.4); fuseCount++; }
      else explode(p);
    }
  }

  function explode(p) {
    if (disposed) return;
    exploded++;
    const E = p.explosive, R = E.radius * (0.85 + p.scale * 0.15);
    const pal = p.group?.palette || BASE_COLORS[p.kind];
    const center = p.pos.clone().setY(p.y + 0.6);
    const col = p.kind === 'core' ? pal.c : '#ff7a2a';
    call(ctx.fx, 'explosion', center, { color: col, radius: R * 0.8 });
    call(ctx.fx, 'ring', center.clone().setY(p.y + 0.15), { color: col, radius: R, life: 0.45, thickness: 0.35 });
    call(ctx.fx, 'burst', center.clone(), { color: '#2a2420', count: Math.round(16 * Q.debrisMul) + 4, speed: 3.2, size: 0.8, life: 1.4, gravity: -1.2, kind: 'smoke' });
    call(ctx.fx, 'burst', center.clone(), { color: '#ffd9a0', color2: col, count: Math.round(14 * Q.debrisMul) + 4, speed: 4, size: 0.16, life: 1.3, gravity: -1.2, kind: 'ember', spread: 'up' });
    if (ctx.fx && typeof ctx.fx.scorch === 'function') call(ctx.fx, 'scorch', center.clone().setY(p.y), { radius: R * 0.55 });
    call(ctx.audio, 'play', 'explosion', { vol: 1, pitch: (p.kind === 'core' ? 0.8 : 1) * (0.9 + Math.random() * 0.2) });
    if (p.kind === 'core') call(ctx.audio, 'play', 'energy', { vol: 0.6, pitch: 0.7 });
    call(ctx, 'shake', 0.45);
    spawnDecal(p.x, p.z, R * 0.55, 0.9, 1);
    kickDebris(p.x, p.z, R, 7);
    // the wreck flares up again
    p.heat = Math.max(p.heat, 1.2); if (p.group?.hasStump) { writeProp(p); markDirty(p.group); }
    // damage units: enemies full, heroes ×0.3
    const src = p.lastSrc && p.lastSrc.alive !== false ? p.lastSrc : null;
    const atk = fin(src?.atk, atkDefault);
    const victims = gatherUnits(center, R);
    for (let i = 0; i < victims.length; i++) {
      const u = victims[i];
      if (!u || u.alive === false || u.benched || u.hidden) continue;
      const dx = u.pos.x - p.x, dz = u.pos.z - p.z, d = Math.sqrt(dx * dx + dz * dz);
      const fall = 1 - 0.5 * clamp(d / R, 0, 1);
      if (u.side === 'hero') {
        call(ctx, 'damage', null, u, E.power * 0.3 * fall, { atk, kind: 'skill', fx: 'fire', knock: 3, from: p.pos, crit: false, element: 'fire' });
      } else {
        const heroSrc = src && src.side === 'hero' ? src : null;
        call(ctx, 'damage', heroSrc, u, E.power * fall, heroSrc ? { kind: 'skill', fx: 'fire', knock: 5, from: p.pos, element: 'fire' } : { atk, kind: 'skill', fx: 'fire', knock: 5, from: p.pos, element: 'fire' });
      }
    }
    // chain reaction: shove other props (explosives go off after their own fuse)
    areaHitImpl(center, R, 6, src);
  }

  const _victims = [];
  function gatherUnits(center, r) {
    _victims.length = 0;
    if (typeof ctx.inRadius === 'function') {
      for (const side of ['enemy', 'hero']) { const got = call(ctx, 'inRadius', center, r, side); if (Array.isArray(got)) for (const u of got) if (u && !_victims.includes(u)) _victims.push(u); }
      return _victims;
    }
    for (const u of (Array.isArray(ctx.units) ? ctx.units : [])) {
      if (!u || !u.pos || u.alive === false) continue;
      const dx = u.pos.x - center.x, dz = u.pos.z - center.z;
      if (dx * dx + dz * dz <= (r + fin(u.radius, 0.5)) ** 2) _victims.push(u);
    }
    return _victims;
  }

  function areaHitImpl(center, radius, force, src) {
    if (disposed || !center) return 0;
    const cx = fin(center.x, 0), cz = fin(center.z, 0), cy = fin(center.y, groundY);
    radius = Math.max(0.1, fin(radius, 2));
    let f = fin(force, 1); if (f > 30) f /= 100; if (f <= 0) return 0;
    let hits = 0;
    for (let i = 0; i < props.length; i++) {
      const p = props[i]; if (!p.alive) continue;
      if (cy > p.y + p.height + radius) continue; // way above the prop
      const dx = p.x - cx, dz = p.z - cz, d = Math.sqrt(dx * dx + dz * dz) - p.radius;
      if (d > radius) continue;
      const fall = 1 - 0.5 * clamp(d / radius, 0, 1);
      hitProp(p, f * fall, src, center);
      hits++;
    }
    return hits;
  }

  // push a position (Vector3 / {x,z}) out of every standing prop. returns true if moved.
  function collide(pos, radius = 0.5) {
    if (disposed || !pos) return false;
    const r = fin(radius, 0.5);
    let moved = false;
    for (let i = 0; i < props.length; i++) {
      const p = props[i]; if (!p.alive) continue;
      if (fin(pos.y, groundY) > p.y + p.height) continue; // flying over it
      const dx = pos.x - p.x, dz = pos.z - p.z, min = r + p.radius, d2 = dx * dx + dz * dz;
      if (d2 >= min * min) continue;
      const d = Math.sqrt(d2);
      if (d < 1e-4) { pos.x = p.x + min; }
      else { const k = min / d; pos.x = p.x + dx * k; pos.z = p.z + dz * k; }
      moved = true;
    }
    return moved;
  }

  // ---------------------------------------------------------- update
  const _smokeAt = new THREE.Vector3();
  function update(dt) {
    if (disposed) return;
    dt = fin(dt, 0); if (dt < 0) dt = 0; if (dt > 0.1) dt = 0.1;
    time += dt; U.uTime.value = time;
    // fuses
    for (let i = 0; i < fuseCount;) {
      fuseT[i] -= dt;
      if (fuseT[i] <= 0) {
        const p = fuseProp[i];
        fuseCount--; fuseProp[i] = fuseProp[fuseCount]; fuseT[i] = fuseT[fuseCount]; fuseProp[fuseCount] = null;
        explode(p);
      } else i++;
    }
    // flash / shake / glow pulse / cooling wrecks
    for (const kind in groups) {
      const G = groups[kind]; let dirty = false;
      for (let i = 0; i < G.list.length; i++) {
        const p = G.list[i];
        if (!p.alive) {
          if (p.heat > 0) {
            p.heat = Math.max(0, p.heat - dt * 0.2);
            if (G.hasStump) { G.state.array[p.slot] = 2 + p.heat; dirty = true; }
            // burning wrecks keep smoking for a while
            if ((p.kind === 'car' || p.kind === 'barrel' || p.kind === 'lavarock' || p.kind === 'console') && p.heat > 0.3 && qSeg > 0) {
              p.smokeT -= dt;
              if (p.smokeT <= 0) {
                p.smokeT = 0.3 + Math.random() * 0.25;
                _smokeAt.set(p.x + (Math.random() - 0.5) * p.radius, p.y + 0.4, p.z + (Math.random() - 0.5) * p.radius);
                if (p.kind === 'lavarock') call(ctx.fx, 'burst', _smokeAt, { kind: 'ember', color: '#ffb060', count: 2, speed: 1.2, size: 0.12, life: 1.0, gravity: -1.5 });
                else call(ctx.fx, 'burst', _smokeAt, { kind: 'smoke', color: '#2a2622', count: 2, speed: 0.8, size: 0.9, life: 1.6, gravity: -1.4, alpha: 0.35 * Math.min(1, p.heat) });
              }
            }
          }
          continue;
        }
        if (p.flash > 0 || p.shake > 0) {
          p.flash = Math.max(0, p.flash - dt * 7); p.shake = Math.max(0, p.shake - dt * 4);
          writeProp(p); dirty = true;
        } else if (G.glow && (p.explosive || p.hp < p.maxHp)) { writeProp(p); dirty = true; }
      }
      if (dirty) markDirty(G);
    }
    updateDebris(dt);
    updateDecals(dt);
    // keep units out of standing props (battle may also call collide() itself; pushing out twice is harmless)
    if (sys.autoCollide && Array.isArray(ctx.units)) {
      for (let i = 0; i < ctx.units.length; i++) {
        const u = ctx.units[i];
        if (!u || u.alive === false || u.benched || u.hidden || !u.pos) continue;
        collide(u.pos, fin(u.radius, 0.5));
      }
    }
  }

  function dispose() {
    if (disposed) return;
    disposed = true;
    if (obstacles) for (const p of props) { const k = obstacles.indexOf(p.obstacle); if (k >= 0) obstacles.splice(k, 1); }
    for (const p of props) { if (p.obstacle) p.obstacle.alive = false; p.group = null; }
    root.parent?.remove(root);
    for (const m of [...root.children]) { root.remove(m); m.dispose?.(); }
    for (const d of disposables) d.dispose?.();
    disposables.length = 0;
    fuseCount = 0; fuseProp.fill(null);
    if (ctx.destruct === sys) ctx.destruct = null;
    if (current === sys) current = null;
  }

  const sys = {
    arenaId: id, theme, quality: qName, root, props, autoCollide: true,
    // accepts (center, radius, force, opts) and the ctx-first form (ctx, center, radius, force, opts) used by skills.js
    areaHit(a, b, c, d, e) {
      if (!isPos(a) && isPos(b)) { a = b; b = c; c = d; d = e; }
      return areaHitImpl(a, b, c, d?.src ?? (d && d.side ? d : null));
    },
    hitProp: (p, dmg, src) => hitProp(typeof p === 'number' ? props[p] : p, dmg, src),
    collide: (a, b, c) => (!isPos(a) && isPos(b) ? collide(b, c) : collide(a, b)),
    update, dispose,
    get disposed() { return disposed; },
    stats: () => ({ props: props.length, alive: props.filter((p) => p.alive).length, broken, exploded, debris: dActive, decals: cActive, fuses: fuseCount, drawCalls: root.children.length }),
  };
  ctx.destruct = sys;
  current = sys;
  return sys;
}

// ---------------------------------------------------------------- module-level API (contract)
export function areaHit(ctx, center, radius, force, opts) {
  const sys = ctx?.destruct || current;
  if (!sys || sys.disposed) return 0;
  return sys.areaHit(center, radius, force, opts);
}
export function collide(ctxOrPos, posOrRadius, maybeRadius) {
  // collide(pos, radius) on the current system, or collide(ctx, pos, radius)
  if (!isPos(ctxOrPos) && isPos(posOrRadius)) return (ctxOrPos?.destruct || current)?.collide(posOrRadius, maybeRadius) ?? false;
  return current?.collide(ctxOrPos, posOrRadius) ?? false;
}
export function update(dt) { current?.update(dt); }
export function dispose() { current?.dispose(); }
export function system() { return current; }

// dev hook for screenshot tooling (tools/shot.mjs); harmless in normal play
if (typeof window !== 'undefined') window.__nlDestruct = { populate, PROP_KINDS, THEMES, system: () => current };
