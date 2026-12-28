// src/combat/destructibles.js — owner: destruct (CONTRACT_V2.md §6)
// Arena-themed breakable props for battles: crates, stone pillars, parked hover-cars, tech consoles, crystal clusters,
// lava rocks, ice spires, explosive barrels and energy cores.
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
// Rendering: every prop kind is ONE merged, vertex-coloured geometry drawn as an InstancedMesh (plus one for glowing parts),
// debris is a single pooled InstancedMesh, scorch decals a single pooled InstancedMesh with a tiny procedural shader.
// So a whole arena of props costs ~6-14 draw calls. update() allocates nothing.
import * as THREE from 'three';
import * as Ev from '../core/events.js';
import * as RenderM from '../core/render.js';

// ---------------------------------------------------------------- helpers
const fin = (v, d) => (typeof v === 'number' && Number.isFinite(v) ? v : d);
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
function hashStr(s) { let h = 2166136261; s = String(s); for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
function mulberry(seed) { let a = seed >>> 0; return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const isPos = (v) => !!v && typeof v === 'object' && typeof v.x === 'number' && typeof v.z === 'number' && !v.scene && !v.units;
function call(obj, fn, ...args) { try { const f = obj?.[fn]; return typeof f === 'function' ? f.apply(obj, args) : undefined; } catch (e) { return undefined; } }

// scratch objects (shared by every system; JS is single-threaded)
const _m = new THREE.Matrix4(), _p = new THREE.Vector3(), _q = new THREE.Quaternion(), _s = new THREE.Vector3();
const _dq = new THREE.Quaternion(), _ax = new THREE.Vector3(), _c = new THREE.Color(), _e = new THREE.Euler();
const _up = new THREE.Vector3(0, 1, 0);

// ---------------------------------------------------------------- prop kinds
// Each kind: hp, collision radius, height, explosive?, debris colour keys, sound, and a geometry builder that returns
// { solid:[[geometry, colorKey]], glow:[[geometry, colorKey]] } in local space (feet at y=0).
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
};

// ---------------------------------------------------------------- arena themes
// kinds: weighted picks; colors: per-kind palette overrides.
const T = (kinds, colors = {}, extra = {}) => ({ kinds, colors, ...extra });
export const THEMES = {
  // v1
  sehir:   T({ crate: 3, car: 3, barrel: 2, console: 2, pillar: 1 }, { car: { a: '#a8233a' }, console: { c: '#ff3ad2' } }),
  ussu:    T({ console: 3, crate: 2, core: 2, barrel: 2, pillar: 1 }, { crate: { a: '#5b6472', b: '#2b313b', c: '#ffcc33' }, pillar: { a: '#7d8796', b: '#4a5260' } }),
  buzul:   T({ icespire: 4, crystal: 2, crate: 2, barrel: 1 }, { crystal: { a: '#9fb7c8', b: '#bff0ff', c: '#e6fbff' } }),
  volkan:  T({ lavarock: 4, pillar: 2, barrel: 2, crystal: 1 }, { pillar: { a: '#3a302c', b: '#24201d', c: '#ff6a1a' }, crystal: { a: '#2a1f1d', b: '#ff4a1a', c: '#ffb347' } }),
  uzay:    T({ console: 3, core: 2, crate: 2, car: 1, barrel: 1 }, { crate: { a: '#d8dde6', b: '#7a8494', c: '#ff7a1a' }, car: { a: '#e3e7ee', c: '#9d7bff' } }),
  orman:   T({ crystal: 4, pillar: 2, crate: 1 }, { pillar: { a: '#6e7d66', b: '#4b5a44', c: '#94a38a' }, crystal: { a: '#3c4a3a', b: '#5effc2', c: '#b07cff' } }),
  zaman:   T({ pillar: 4, crystal: 2, core: 1 }, { pillar: { a: '#d8c9a3', b: '#a89670', c: '#ffd36a' }, crystal: { b: '#ffd36a', c: '#ffe9a8' }, core: { c: '#ffcf4a' } }),
  hiclik:  T({ crystal: 3, core: 2, pillar: 2 }, { pillar: { a: '#2b2440', b: '#1a1628', c: '#a070ff' }, crystal: { a: '#1d1830', b: '#b07cff', c: '#ff7ce0' }, core: { c: '#c48bff' } }),
  kule:    T({ console: 2, core: 2, crate: 2, pillar: 2, barrel: 1 }, { pillar: { a: '#8a93a6', b: '#5d6577' } }),
  arena:   T({ pillar: 4, crate: 3, barrel: 2 }, { pillar: { a: '#c7b28a', b: '#8f7b57', c: '#e0cfa8' } }),
  // v2 arenas2
  gemi:    T({ crate: 3, console: 3, core: 2, barrel: 2 }, { crate: { a: '#6a737f', b: '#343a43', c: '#ff8c1a' } }),
  lab:     T({ console: 4, core: 2, barrel: 2, crate: 1 }, { barrel: { a: '#2fae4a', c: '#e9ff4a' }, console: { c: '#7dff9a' } }),
  harabe:  T({ car: 3, pillar: 3, crate: 2, barrel: 2 }, { car: { a: '#6a5a4a', b: '#1c1a18', c: '#ff8a3a' }, pillar: { a: '#8c867a', b: '#5e594f' } }),
  gezegen: T({ crystal: 3, lavarock: 3, core: 1 }, { lavarock: { a: '#3d2a44', b: '#ff4ad8', c: '#ff9ef0' }, crystal: { a: '#3d2a44', b: '#4affd2', c: '#ffef6a' } }),
  tapinak: T({ pillar: 4, crystal: 2, crate: 2 }, { pillar: { a: '#bfa77a', b: '#8a7550', c: '#4ad6a0' }, crate: { a: '#7a5a3a' }, crystal: { b: '#4ad6a0', c: '#a8ffe0' } }),
  // v2 arenas3
  kozmos:  T({ crystal: 3, core: 3, pillar: 1 }, { crystal: { a: '#1b1d3a', b: '#7c9dff', c: '#ff8af0' }, pillar: { a: '#23264a', b: '#14162e', c: '#7c9dff' } }),
  kapi:    T({ core: 3, crystal: 2, pillar: 2, console: 2 }, { core: { c: '#ff4ae0' }, crystal: { b: '#ff4ae0', c: '#4ae0ff' } }),
  savas:   T({ car: 3, barrel: 3, crate: 3, pillar: 1 }, { car: { a: '#4a5a3a', b: '#1d2218', c: '#ffb04a' }, crate: { a: '#6a6a3a', b: '#3a3a20' } }),
  kristalg: T({ crystal: 5, icespire: 2, core: 1 }, { crystal: { a: '#5a4a78', b: '#ff9ef6', c: '#9ef6ff' }, icespire: { a: '#d6b8ff', b: '#f4e8ff', c: '#b08aff' } }),
  karadelik: T({ core: 3, crystal: 3, pillar: 2 }, { pillar: { a: '#1a1a22', b: '#0c0c12', c: '#ff7a2a' }, crystal: { a: '#141420', b: '#ff8a3a', c: '#ffd0a0' }, core: { c: '#ff9a3a' } }),
  generic: T({ crate: 3, barrel: 2, pillar: 2 }),
};
export const ARENA_IDS = Object.keys(THEMES).filter((k) => k !== 'generic');
export function themeFor(arenaId) { return THEMES[arenaId] || THEMES.generic; }

// ---------------------------------------------------------------- geometry building
function colorize(g, hex) {
  if (g.index) g = g.toNonIndexed();
  g.deleteAttribute('uv');
  const n = g.attributes.position.count, arr = new Float32Array(n * 3);
  _c.set(hex);
  for (let i = 0; i < n; i++) { arr[i * 3] = _c.r; arr[i * 3 + 1] = _c.g; arr[i * 3 + 2] = _c.b; }
  g.setAttribute('color', new THREE.BufferAttribute(arr, 3));
  return g;
}
function merge(list) {
  if (!list.length) return null;
  let total = 0; for (const g of list) total += g.attributes.position.count;
  const pos = new Float32Array(total * 3), nor = new Float32Array(total * 3), col = new Float32Array(total * 3);
  let o = 0;
  for (const g of list) {
    const c = g.attributes.position.count;
    pos.set(g.attributes.position.array, o * 3); nor.set(g.attributes.normal.array, o * 3); col.set(g.attributes.color.array, o * 3);
    o += c; g.dispose();
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  out.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  out.setAttribute('color', new THREE.BufferAttribute(col, 3));
  out.computeBoundingSphere(); out.computeBoundingBox();
  return out;
}
// place a primitive: geometry g, position x,y,z, rotation rx,ry,rz, scale sx,sy,sz
function P(g, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) {
  _e.set(rx, ry, rz); _q.setFromEuler(_e); _p.set(x, y, z); _s.set(sx, sy, sz);
  _m.compose(_p, _q, _s); g.applyMatrix4(_m); return g;
}
const box = (w, h, d) => new THREE.BoxGeometry(w, h, d);
const cyl = (rt, rb, h, seg) => new THREE.CylinderGeometry(rt, rb, h, seg);

// returns { solid:[[geo, key]], glow:[[geo, key]] }; q = 0 (low) .. 2 (high) controls segment counts
const BUILDERS = {
  crate(q) {
    const s = [], g = [];
    s.push([P(box(1.1, 1.1, 1.1), 0, 0.55, 0), 'a']);
    for (const y of [0.1, 1.0]) s.push([P(box(1.16, 0.14, 1.16), 0, y, 0), 'b']);
    // diagonal braces on two faces
    s.push([P(box(0.12, 1.3, 0.04), 0, 0.55, 0.57, 0, 0, Math.PI / 4), 'b']);
    s.push([P(box(0.04, 1.3, 0.12), 0.57, 0.55, 0, Math.PI / 4, 0, 0), 'b']);
    if (q > 0) s.push([P(box(0.5, 0.08, 0.02), 0, 0.8, -0.56), 'c']); // stencil plate
    return { solid: s, glow: g };
  },
  pillar(q) {
    const seg = q === 0 ? 8 : q === 1 ? 10 : 14;
    const s = [];
    s.push([P(box(1.15, 0.32, 1.15), 0, 0.16, 0), 'b']);
    s.push([P(cyl(0.42, 0.48, 2.6, seg), 0, 1.62, 0), 'a']);
    s.push([P(cyl(0.5, 0.42, 0.18, seg), 0, 2.98, 0), 'c']);
    s.push([P(box(1.05, 0.26, 1.05), 0, 3.18, 0), 'b']);
    if (q > 0) for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + Math.PI / 4; s.push([P(box(0.08, 2.3, 0.08), Math.sin(a) * 0.44, 1.62, Math.cos(a) * 0.44), 'b']); }
    return { solid: s, glow: [] };
  },
  car(q) {
    const s = [], g = [];
    s.push([P(box(1.9, 0.5, 3.6), 0, 0.78, 0), 'a']);
    s.push([P(box(1.95, 0.22, 3.3), 0, 0.5, 0), 'b']);
    s.push([P(box(1.55, 0.46, 1.8), 0, 1.25, -0.25), 'b']);            // cabin glass
    s.push([P(box(1.7, 0.1, 0.9), 0, 1.05, 1.15, -0.25, 0, 0), 'a']);  // hood slope
    for (const x of [-1, 1]) s.push([P(box(0.4, 0.35, 1.0), x * 0.98, 0.6, 1.1), 'b'], [P(box(0.4, 0.35, 1.0), x * 0.98, 0.6, -1.1), 'b']); // hover pods
    g.push([P(box(1.75, 0.05, 3.1), 0, 0.38, 0), 'c']);                // under-glow strip
    g.push([P(box(1.4, 0.1, 0.06), 0, 0.85, 1.82), 'd']);              // headlights
    g.push([P(box(1.4, 0.1, 0.06), 0, 0.85, -1.82), 'e']);             // tail-lights
    if (q > 1) g.push([P(box(0.05, 0.04, 3.2), 0.96, 0.95, 0), 'c'], [P(box(0.05, 0.04, 3.2), -0.96, 0.95, 0), 'c']);
    return { solid: s, glow: g };
  },
  console(q) {
    const s = [], g = [];
    s.push([P(box(1.25, 0.9, 0.7), 0, 0.45, 0), 'a']);
    s.push([P(box(1.3, 0.1, 0.75), 0, 0.92, 0), 'b']);
    s.push([P(box(1.15, 0.7, 0.12), 0, 1.15, -0.18, -0.45, 0, 0), 'b']); // screen frame
    g.push([P(box(1.0, 0.56, 0.03), 0, 1.16, -0.1, -0.45, 0, 0), 'c']);  // screen
    g.push([P(box(0.9, 0.06, 0.02), 0, 0.6, 0.36), 'd']);                // status strip
    if (q > 0) for (let i = 0; i < 3; i++) g.push([P(box(0.12, 0.06, 0.14), -0.35 + i * 0.35, 0.99, 0.18), i === 1 ? 'd' : 'c']);
    return { solid: s, glow: g };
  },
  crystal(q) {
    const s = [], g = [];
    s.push([P(new THREE.DodecahedronGeometry(0.62, 0), 0, 0.18, 0, 0, 0, 0, 1.25, 0.55, 1.15), 'a']);
    const shards = q === 0 ? 4 : q === 1 ? 5 : 7;
    for (let i = 0; i < shards; i++) {
      const a = i / shards * Math.PI * 2 + i * 0.7, r = i === 0 ? 0 : 0.38 + (i % 2) * 0.12;
      const h = i === 0 ? 2.0 : 0.9 + ((i * 37) % 7) / 10;
      const tilt = i === 0 ? 0 : 0.35 + (i % 3) * 0.12;
      const geo = new THREE.OctahedronGeometry(0.28, 0);
      P(geo, 0, 0, 0, 0, a, 0, 1, h / 0.56, 1);
      _e.set(Math.cos(a) * tilt, 0, -Math.sin(a) * tilt); _q.setFromEuler(_e); _m.makeRotationFromQuaternion(_q); geo.applyMatrix4(_m);
      geo.translate(Math.sin(a) * r, h * 0.42, Math.cos(a) * r);
      g.push([geo, i % 3 === 2 ? 'c' : 'b']);
    }
    return { solid: s, glow: g };
  },
  lavarock(q) {
    const s = [], g = [];
    s.push([P(new THREE.DodecahedronGeometry(0.9, q > 1 ? 1 : 0), 0, 0.6, 0, 0.3, 0.5, 0.1, 1.05, 0.78, 0.95), 'a']);
    s.push([P(new THREE.DodecahedronGeometry(0.45, 0), 0.55, 0.3, 0.45, 0.8, 0.2, 0), 'a']);
    for (let i = 0; i < 3; i++) g.push([P(box(1.95, 0.06, 0.09), 0, 0.55 + i * 0.12, 0, 0.2 * i, i * 1.1, 0.35 - i * 0.25), i === 1 ? 'c' : 'b']);
    return { solid: s, glow: g };
  },
  icespire(q) {
    const seg = q === 0 ? 5 : 6;
    const s = [];
    s.push([P(cyl(0.0, 0.5, 2.7, seg), 0, 1.35, 0), 'a']);
    s.push([P(cyl(0.0, 0.3, 1.5, seg), 0.42, 0.7, 0.18, 0, 0, -0.32), 'b']);
    s.push([P(cyl(0.0, 0.26, 1.1, seg), -0.32, 0.5, -0.3, 0.3, 0, 0.35), 'c']);
    if (q > 0) s.push([P(cyl(0.0, 0.2, 0.8, seg), -0.1, 0.38, 0.45, -0.45, 0, 0.1), 'b']);
    return { solid: s, glow: [] };
  },
  barrel(q) {
    const seg = q === 0 ? 8 : q === 1 ? 12 : 16;
    const s = [], g = [];
    s.push([P(cyl(0.42, 0.42, 1.1, seg), 0, 0.55, 0), 'a']);
    for (const y of [0.12, 0.55, 0.98]) s.push([P(cyl(0.445, 0.445, 0.07, seg), 0, y, 0), 'b']);
    s.push([P(cyl(0.12, 0.12, 0.08, 8), 0.18, 1.12, 0.1), 'b']);
    g.push([P(cyl(0.43, 0.43, 0.16, seg), 0, 0.76, 0), 'c']);           // hazard band
    return { solid: s, glow: g };
  },
  core(q) {
    const seg = q === 0 ? 8 : 12;
    const s = [], g = [];
    s.push([P(cyl(0.62, 0.7, 0.3, seg), 0, 0.15, 0), 'a']);
    s.push([P(cyl(0.5, 0.5, 0.12, seg), 0, 1.55, 0), 'a']);
    for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + 0.4; s.push([P(box(0.09, 1.3, 0.09), Math.sin(a) * 0.48, 0.9, Math.cos(a) * 0.48), 'b']); }
    g.push([P(new THREE.IcosahedronGeometry(0.34, q > 0 ? 1 : 0), 0, 0.9, 0), 'c']);
    g.push([P(new THREE.TorusGeometry(0.42, 0.035, 6, seg + 4), 0, 0.9, 0, Math.PI / 2, 0, 0), 'c']);
    return { solid: s, glow: g };
  },
};

// ---------------------------------------------------------------- scorch decal shader
const DECAL_VS = `
attribute float aAlpha;
attribute float aSeed;
attribute float aGlow;
varying vec2 vUv;
varying float vA;
varying float vS;
varying float vG;
void main() {
  vUv = uv; vA = aAlpha; vS = aSeed; vG = aGlow;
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
float hsh(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7)) + vS * 17.0) * 43758.5453); }
float vnoise(vec2 p) {
  vec2 i = floor(p); vec2 f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hsh(i), hsh(i + vec2(1.0, 0.0)), f.x), mix(hsh(i + vec2(0.0, 1.0)), hsh(i + vec2(1.0, 1.0)), f.x), f.y);
}
void main() {
  vec2 c = vUv * 2.0 - 1.0;
  float r = length(c);
  float ang = atan(c.y, c.x);
  float edge = 0.72 + 0.28 * vnoise(vec2(ang * 2.2 + vS * 7.0, vS * 3.0));
  float m = 1.0 - smoothstep(edge * 0.5, edge, r);
  float speck = vnoise(c * 6.0 + vS * 11.0);
  m *= 0.62 + 0.38 * speck;
  float rays = 0.5 + 0.5 * sin(ang * 9.0 + vS * 20.0);
  m *= mix(1.0, 0.7 + 0.3 * rays, smoothstep(0.2, 0.9, r));
  float a = m * vA;
  if (a < 0.01) discard;
  vec3 col = vec3(0.035, 0.03, 0.028);
  float core = (1.0 - smoothstep(0.0, 0.42, r)) * vG * (0.55 + 0.45 * speck);
  col += vec3(1.0, 0.36, 0.06) * core * 1.6;
  gl_FragColor = vec4(col, a);
}`;

// ---------------------------------------------------------------- quality presets
const QUALITY = {
  low:    { props: 6,  debris: 40,  debrisMul: 0.45, decals: 8,  seg: 0 },
  medium: { props: 10, debris: 96,  debrisMul: 0.75, decals: 14, seg: 1 },
  high:   { props: 14, debris: 160, debrisMul: 1,    decals: 20, seg: 2 },
  ultra:  { props: 16, debris: 220, debrisMul: 1.2,  decals: 24, seg: 2 },
};
const GRAVITY = 20, DEBRIS_LIFE = [2.2, 3.6], DECAL_LIFE = 12, MAX_FUSES = 32;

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

  const root = new THREE.Group(); root.name = 'destructibles';
  const parentScene = ctx.scene && ctx.scene.isObject3D ? ctx.scene : null;
  if (parentScene) parentScene.add(root);
  const disposables = [];

  // ---- keep-out points (spawns) so props never sit on a spawn
  const keepOut = [];
  for (const sp of (Array.isArray(ctx.arena?.spawnPoints) ? ctx.arena.spawnPoints : [])) if (sp) keepOut.push(fin(sp.x, 0), fin(sp.z, 0));
  const hs = ctx.arena?.heroSpawn; if (hs) keepOut.push(fin(hs.x, 0), fin(hs.z, 0));

  // ---- pick kinds (weighted), guarantee at least one explosive when the theme has one
  const kindIds = Object.keys(theme.kinds).filter((k) => PROP_KINDS[k]);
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
    const scale = kind === 'pillar' || kind === 'car' ? 0.95 + rnd() * 0.15 : 0.85 + rnd() * 0.3;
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
    };
    p.maxHp = p.hp;
    props.push(p);
    if (K.explosive) lastExplosive = p;
  }

  // ---- materials (shared by all kinds)
  const solidMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.72, metalness: 0.15, flatShading: true });
  const glowMat = new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false });
  solidMat.name = 'destruct_solid'; glowMat.name = 'destruct_glow';
  disposables.push(solidMat, glowMat);

  // ---- per-kind instanced meshes
  const groups = {}; // kind -> {solid, glow, list:[props]}
  const qSeg = Q.seg;
  for (const p of props) (groups[p.kind] ||= { list: [] }).list.push(p);
  for (const kind of Object.keys(groups)) {
    const G = groups[kind];
    const pal = { ...BASE_COLORS[kind], ...(theme.colors[kind] || {}) };
    let built; try { built = BUILDERS[kind](qSeg); } catch (e) { built = { solid: [[box(1, 1, 1).translate(0, 0.5, 0), 'a']], glow: [] }; }
    const solidGeo = merge(built.solid.map(([g, k]) => colorize(g, pal[k] || '#888888')));
    const glowGeo = merge(built.glow.map(([g, k]) => colorize(g, pal[k] || '#ffffff')));
    G.palette = pal;
    const n = G.list.length;
    if (solidGeo) {
      G.solid = new THREE.InstancedMesh(solidGeo, solidMat, n); G.solid.name = 'prop_' + kind;
      G.solid.castShadow = qName === 'high' || qName === 'ultra'; G.solid.receiveShadow = G.solid.castShadow;
      root.add(G.solid); disposables.push(solidGeo);
    }
    if (glowGeo) { G.glow = new THREE.InstancedMesh(glowGeo, glowMat, n); G.glow.name = 'propglow_' + kind; root.add(G.glow); disposables.push(glowGeo); }
    G.list.forEach((p, i) => { p.slot = i; p.group = G; writeProp(p); });
    for (const m of [G.solid, G.glow]) if (m) { m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; m.computeBoundingSphere?.(); }
  }
  // props are static; bounding spheres were computed with full extents, so frustum culling stays correct even while shaking

  // ---- debris pool
  const DN = Q.debris;
  const debrisGeo = new THREE.IcosahedronGeometry(0.5, 0);
  const debrisMat = new THREE.MeshStandardMaterial({ roughness: 0.8, metalness: 0.1, flatShading: true });
  const debris = new THREE.InstancedMesh(debrisGeo, debrisMat, DN); debris.name = 'debris';
  debris.frustumCulled = false;
  disposables.push(debrisGeo, debrisMat);
  const dPos = new Float32Array(DN * 3), dVel = new Float32Array(DN * 3), dQuat = new Float32Array(DN * 4), dAx = new Float32Array(DN * 4);
  const dSize = new Float32Array(DN * 3), dLife = new Float32Array(DN), dMax = new Float32Array(DN), dGlow = new Uint8Array(DN);
  for (let i = 0; i < DN; i++) { debris.setMatrixAt(i, zeroM); debris.setColorAt(i, _c.set(1, 1, 1)); dQuat[i * 4 + 3] = 1; }
  debris.instanceMatrix.needsUpdate = true; debris.instanceColor.needsUpdate = true;
  root.add(debris);
  let dCursor = 0, dActive = 0, debrisDirty = false;

  // ---- scorch decals pool
  const CN = Q.decals;
  const decalGeo = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
  const aAlpha = new THREE.InstancedBufferAttribute(new Float32Array(CN), 1);
  const aSeed = new THREE.InstancedBufferAttribute(new Float32Array(CN), 1);
  const aGlow = new THREE.InstancedBufferAttribute(new Float32Array(CN), 1);
  aAlpha.setUsage(THREE.DynamicDrawUsage); aGlow.setUsage(THREE.DynamicDrawUsage);
  decalGeo.setAttribute('aAlpha', aAlpha); decalGeo.setAttribute('aSeed', aSeed); decalGeo.setAttribute('aGlow', aGlow);
  const decalMat = new THREE.ShaderMaterial({
    vertexShader: DECAL_VS, fragmentShader: DECAL_FS, transparent: true, depthWrite: false,
    polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4, fog: false, toneMapped: false,
  });
  decalMat.name = 'destruct_scorch';
  const decals = new THREE.InstancedMesh(decalGeo, decalMat, CN); decals.name = 'scorch';
  decals.frustumCulled = false; decals.renderOrder = 1;
  for (let i = 0; i < CN; i++) decals.setMatrixAt(i, zeroM);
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

  // ---------------------------------------------------------- per-prop matrix/color
  function writeProp(p) {
    const G = p.group; if (!G) return;
    if (!p.alive) { G.solid?.setMatrixAt(p.slot, zeroM); G.glow?.setMatrixAt(p.slot, zeroM); return; }
    let ox = 0, oz = 0, tilt = 0;
    if (p.shake > 0) { const w = Math.sin(time * 55 + p.phase) * p.shake; ox = w * 0.07; oz = Math.cos(time * 47 + p.phase) * p.shake * 0.05; tilt = w * 0.05; }
    _p.set(p.x + ox, p.y, p.z + oz); _e.set(tilt, p.rotY, -tilt * 0.6); _q.setFromEuler(_e); _s.set(p.scale, p.scale, p.scale);
    _m.compose(_p, _q, _s);
    G.solid?.setMatrixAt(p.slot, _m); G.glow?.setMatrixAt(p.slot, _m);
    const f = p.flash;
    const k = 1 + f * 1.6; // >1 = brighter (instanceColor multiplies vertex colours)
    if (G.solid) G.solid.setColorAt(p.slot, _c.setRGB(k, k * (1 - f * 0.08), k * (1 - f * 0.2)));
    if (G.glow) {
      let g = 1 + f * 1.2;
      if (p.explosive) { const danger = 1 - p.hp / p.maxHp; g *= 0.85 + 0.25 * Math.sin(time * (3 + danger * 14) + p.phase) + danger * 0.5; }
      G.glow.setColorAt(p.slot, _c.setRGB(g, g, g));
    }
  }
  function markDirty(G) {
    if (G.solid) { G.solid.instanceMatrix.needsUpdate = true; if (G.solid.instanceColor) G.solid.instanceColor.needsUpdate = true; }
    if (G.glow) { G.glow.instanceMatrix.needsUpdate = true; if (G.glow.instanceColor) G.glow.instanceColor.needsUpdate = true; }
  }

  // ---------------------------------------------------------- debris
  function spawnDebris(p, count, speed, colorHex, glowHex) {
    const top = p.height;
    for (let n = 0; n < count; n++) {
      // take a free slot if possible (ring cursor otherwise recycles the oldest)
      let i = -1;
      for (let t = 0; t < DN; t++) { const j = (dCursor + t) % DN; if (dLife[j] <= 0) { i = j; break; } }
      if (i < 0) i = dCursor;
      dCursor = (i + 1) % DN;
      if (dLife[i] <= 0) dActive++;
      const a = Math.random() * Math.PI * 2, rr = Math.random() * p.radius * 0.8;
      const i3 = i * 3;
      dPos[i3] = p.x + Math.sin(a) * rr; dPos[i3 + 1] = p.y + 0.2 + Math.random() * top * 0.85; dPos[i3 + 2] = p.z + Math.cos(a) * rr;
      const sp = speed * (0.5 + Math.random() * 0.8);
      dVel[i3] = Math.sin(a) * sp; dVel[i3 + 1] = 3 + Math.random() * speed * 0.9; dVel[i3 + 2] = Math.cos(a) * sp;
      const cs = PROP_KINDS[p.kind].chunk * p.scale * (0.55 + Math.random() * 0.9);
      dSize[i3] = cs * (0.7 + Math.random() * 0.6); dSize[i3 + 1] = cs * (0.5 + Math.random() * 0.7); dSize[i3 + 2] = cs * (0.7 + Math.random() * 0.6);
      _ax.set(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5); if (_ax.lengthSq() < 1e-4) _ax.set(0, 1, 0); _ax.normalize();
      const i4 = i * 4;
      dAx[i4] = _ax.x; dAx[i4 + 1] = _ax.y; dAx[i4 + 2] = _ax.z; dAx[i4 + 3] = 4 + Math.random() * 10;
      _q.setFromAxisAngle(_ax, Math.random() * 6.28); dQuat[i4] = _q.x; dQuat[i4 + 1] = _q.y; dQuat[i4 + 2] = _q.z; dQuat[i4 + 3] = _q.w;
      dLife[i] = dMax[i] = DEBRIS_LIFE[0] + Math.random() * (DEBRIS_LIFE[1] - DEBRIS_LIFE[0]);
      const useGlow = glowHex && n % 3 === 0;
      dGlow[i] = useGlow ? 1 : 0;
      _c.set(useGlow ? glowHex : colorHex);
      if (useGlow) _c.multiplyScalar(1.8); else _c.multiplyScalar(0.85 + Math.random() * 0.3);
      debris.setColorAt(i, _c);
    }
    debris.instanceColor.needsUpdate = true; debrisDirty = true;
  }
  function updateDebris(dt) {
    if (dActive <= 0 && !debrisDirty) return;
    let alive = 0;
    for (let i = 0; i < DN; i++) {
      if (dLife[i] <= 0) continue;
      dLife[i] -= dt;
      const i3 = i * 3, i4 = i * 4;
      if (dLife[i] <= 0) { dLife[i] = 0; debris.setMatrixAt(i, zeroM); continue; }
      alive++;
      // integrate
      dVel[i3 + 1] -= GRAVITY * dt;
      dPos[i3] += dVel[i3] * dt; dPos[i3 + 1] += dVel[i3 + 1] * dt; dPos[i3 + 2] += dVel[i3 + 2] * dt;
      const floor = groundY + dSize[i3 + 1] * 0.5;
      if (dPos[i3 + 1] < floor) {
        dPos[i3 + 1] = floor;
        if (dVel[i3 + 1] < 0) dVel[i3 + 1] = -dVel[i3 + 1] * 0.32;
        if (dVel[i3 + 1] < 0.8) dVel[i3 + 1] = 0;
        dVel[i3] *= 0.72; dVel[i3 + 2] *= 0.72; dAx[i4 + 3] *= 0.7;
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
      // fade = shrink during the last 0.7 s (and sink a little into the ground)
      const fade = dLife[i] < 0.7 ? dLife[i] / 0.7 : 1;
      _p.set(dPos[i3], dPos[i3 + 1] - (1 - fade) * dSize[i3 + 1] * 0.4, dPos[i3 + 2]);
      _s.set(dSize[i3] * fade, dSize[i3 + 1] * fade, dSize[i3 + 2] * fade);
      _m.compose(_p, _q, _s); debris.setMatrixAt(i, _m);
    }
    dActive = alive;
    debris.instanceMatrix.needsUpdate = true;
    debrisDirty = alive > 0;
  }

  // ---------------------------------------------------------- decals
  function spawnDecal(x, z, radius, alpha, glow) {
    let i = -1;
    for (let t = 0; t < CN; t++) { const j = (cCursor + t) % CN; if (cLife[j] <= 0) { i = j; break; } }
    if (i < 0) i = cCursor;
    cCursor = (i + 1) % CN;
    if (cLife[i] <= 0) cActive++;
    cLife[i] = cMax[i] = DECAL_LIFE * (0.8 + Math.random() * 0.4);
    cPeak[i] = alpha; cGlow0[i] = glow;
    aSeed.array[i] = Math.random() * 10;
    aAlpha.array[i] = alpha; aGlow.array[i] = glow;
    _p.set(x, groundY + 0.025 + (i % 8) * 0.002, z); _e.set(0, Math.random() * 6.28, 0); _q.setFromEuler(_e); _s.set(radius * 2, 1, radius * 2);
    _m.compose(_p, _q, _s); decals.setMatrixAt(i, _m);
    decals.instanceMatrix.needsUpdate = true; aSeed.needsUpdate = true; aAlpha.needsUpdate = true; aGlow.needsUpdate = true;
  }
  function updateDecals(dt) {
    if (cActive <= 0) return;
    let alive = 0, matDirty = false;
    for (let i = 0; i < CN; i++) {
      if (cLife[i] <= 0) continue;
      cLife[i] -= dt;
      if (cLife[i] <= 0) { cLife[i] = 0; aAlpha.array[i] = 0; aGlow.array[i] = 0; decals.setMatrixAt(i, zeroM); matDirty = true; continue; }
      alive++;
      const age = cMax[i] - cLife[i];
      aAlpha.array[i] = cPeak[i] * Math.min(1, cLife[i] / 3);           // fade out over the last 3 s
      aGlow.array[i] = cGlow0[i] * Math.max(0, 1 - age / 2.5);           // embers cool in 2.5 s
    }
    cActive = alive;
    aAlpha.needsUpdate = true; aGlow.needsUpdate = true;
    if (matDirty) decals.instanceMatrix.needsUpdate = true;
  }

  // ---------------------------------------------------------- hits / breaking
  function hitProp(p, dmg, src) {
    if (disposed || !p || !p.alive) return false;
    dmg = fin(dmg, 1); if (dmg <= 0) return false;
    p.hp -= dmg;
    if (src && src.side) p.lastSrc = src;
    p.flash = 1; p.shake = Math.min(1, p.shake + 0.6 + dmg * 0.1);
    if (p.hp <= 0) { breakProp(p); return true; }
    if (Math.random() < 0.5) call(ctx.fx, 'burst', p.pos.clone().setY(p.y + p.height * 0.5), { color: PROP_KINDS[p.kind].dust, count: 4, speed: 3, size: 0.12, life: 0.35, kind: 'shard' });
    call(ctx.audio, 'play', p.kind === 'crystal' || p.kind === 'icespire' ? 'crystal' : 'metal', { vol: 0.25, pitch: PROP_KINDS[p.kind].pitch * 1.3 });
    writeProp(p); markDirty(p.group);
    return false;
  }

  function breakProp(p) {
    if (!p.alive) return;
    p.alive = false; p.hp = 0; p.flash = 0; p.shake = 0; broken++;
    const K = PROP_KINDS[p.kind], pal = p.group?.palette || BASE_COLORS[p.kind];
    writeProp(p); markDirty(p.group);
    // obstacle out
    if (p.obstacle) { p.obstacle.alive = false; if (obstacles) { const k = obstacles.indexOf(p.obstacle); if (k >= 0) obstacles.splice(k, 1); } }
    // debris: solid colour + glowing chunks for glowing kinds
    const glowHex = ({ crystal: pal.b, lavarock: pal.b, core: pal.c, console: pal.c, car: pal.c, barrel: pal.c, icespire: null })[p.kind] || null;
    const solidHex = p.kind === 'crystal' ? pal.b : pal.a;
    const cnt = Math.max(2, Math.round(K.debris * Q.debrisMul * (0.8 + p.scale * 0.3)));
    spawnDebris(p, cnt, p.explosive ? 7 : 4.2, solidHex, glowHex);
    // dust burst
    const mid = p.pos.clone().setY(p.y + p.height * 0.4);
    call(ctx.fx, 'burst', mid, { color: K.dust, count: Math.round(14 * Q.debrisMul) + 4, speed: 2.6, size: 0.55, life: 0.9, gravity: -0.4, kind: 'smoke' });
    call(ctx.fx, 'burst', mid.clone(), { color: glowHex || K.dust, count: Math.round(10 * Q.debrisMul) + 2, speed: 6, size: 0.14, life: 0.5, gravity: 9, kind: glowHex ? 'spark' : 'shard' });
    if (p.kind === 'crystal' || p.kind === 'icespire') call(ctx.fx, 'ring', p.pos.clone().setY(p.y + 0.1), { color: glowHex || pal.b, radius: 2.2, life: 0.4, thickness: 0.15 });
    if (p.kind === 'lavarock') call(ctx.fx, 'burst', mid.clone(), { color: '#ff8a2a', count: 10, speed: 3, size: 0.18, life: 1.1, gravity: -1.5, kind: 'ember' });
    // sound
    const snd = K.sound === 'explosion' ? 'metal' : K.sound;
    call(ctx.audio, 'play', snd, { vol: 0.7, pitch: K.pitch * (0.9 + Math.random() * 0.2) });
    if (p.kind === 'pillar' || p.kind === 'lavarock') call(ctx.audio, 'play', 'explosion', { vol: 0.3, pitch: 0.5 });
    // rubble mark for non-explosives (explosives get a scorch when they go off)
    if (!p.explosive) spawnDecal(p.x, p.z, p.radius * 1.5, 0.45, 0);
    call(ctx, 'shake', p.kind === 'pillar' || p.kind === 'car' ? 0.25 : 0.1);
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
    if (ctx.fx && typeof ctx.fx.scorch === 'function') call(ctx.fx, 'scorch', center.clone().setY(p.y), { radius: R * 0.55 });
    call(ctx.audio, 'play', 'explosion', { vol: 1, pitch: (p.kind === 'core' ? 0.8 : 1) * (0.9 + Math.random() * 0.2) });
    if (p.kind === 'core') call(ctx.audio, 'play', 'energy', { vol: 0.6, pitch: 0.7 });
    call(ctx, 'shake', 0.45);
    spawnDecal(p.x, p.z, R * 0.55, 0.9, 1);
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
      hitProp(p, f * fall, src);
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
  function update(dt) {
    if (disposed) return;
    dt = fin(dt, 0); if (dt < 0) dt = 0; if (dt > 0.1) dt = 0.1;
    time += dt;
    // fuses
    for (let i = 0; i < fuseCount;) {
      fuseT[i] -= dt;
      if (fuseT[i] <= 0) {
        const p = fuseProp[i];
        fuseCount--; fuseProp[i] = fuseProp[fuseCount]; fuseT[i] = fuseT[fuseCount]; fuseProp[fuseCount] = null;
        explode(p);
      } else i++;
    }
    // flash / shake / glow pulse
    for (const kind in groups) {
      const G = groups[kind]; let dirty = false;
      for (let i = 0; i < G.list.length; i++) {
        const p = G.list[i]; if (!p.alive) continue;
        if (p.flash > 0 || p.shake > 0) {
          p.flash = Math.max(0, p.flash - dt * 7); p.shake = Math.max(0, p.shake - dt * 4);
          writeProp(p); dirty = true;
        } else if (p.explosive && G.glow) { writeProp(p); dirty = true; }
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
