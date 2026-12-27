// Shared material / geometry helpers for procedural models.
// - mat(color, opts) returns a cached MeshStandardMaterial. While a rig is being built (beginMatScope/endMatScope,
//   used by humanoid.js), the cache is PER RIG, so per-rig tinting (rig.setTint) never bleeds into other units, while
//   parts of the same rig still share materials. Outside a scope a global cache is used (arenas, fx, props...).
// - geo(key, factory) caches geometries globally; cached geometries are flagged userData.shared = true and must not be
//   disposed by individual rigs.
import * as THREE from 'three';

const DEFAULT_COLORS = { primary: '#3a4f9a', secondary: '#c9d2e0', accent: '#ffc640', skin: '#d9a27c', glow: '#66e0ff', hair: '#2a1d16' };

const globalMats = new Map();
let scope = null;            // { map: Map, list: Material[] } while a rig is being built
const scopeStack = [];

/** Start a per-rig material scope. Returns the scope object ({map, list}). */
export function beginMatScope() {
  scopeStack.push(scope);
  scope = { map: new Map(), list: [] };
  return scope;
}
/** End the current material scope; returns the list of materials created inside it. */
export function endMatScope() {
  const s = scope;
  scope = scopeStack.pop() || null;
  return s ? s.list : [];
}

function toColor(c) {
  if (c instanceof THREE.Color) return c.clone();
  if (typeof c === 'number') return new THREE.Color(c);
  if (typeof c === 'string' && c) { try { return new THREE.Color(c); } catch (e) { /* fallthrough */ } }
  return new THREE.Color('#888888');
}

/**
 * Cached standard material.
 * opts: { glow:bool|number (emissive self-lit, bright for bloom; number = intensity), metal:0..1, rough:0..1,
 *         emissive:'#hex' (subtle emissive tint), emissiveIntensity, opacity:0..1, side:'double'|'back'|THREE.Side,
 *         flat:bool (flatShading), map, emissiveMap, additive:bool, depthWrite:bool }
 */
export function mat(color, opts = {}) {
  const hex = '#' + toColor(color).getHexString();
  const key = hex + '|' + [opts.glow ?? '', opts.metal ?? '', opts.rough ?? '', opts.emissive ?? '', opts.emissiveIntensity ?? '',
    opts.opacity ?? '', opts.side ?? '', opts.flat ? 1 : '', opts.map ? opts.map.uuid : '', opts.emissiveMap ? opts.emissiveMap.uuid : '',
    opts.additive ? 1 : '', opts.depthWrite ?? ''].join('|');
  const cache = scope ? scope.map : globalMats;
  let m = cache.get(key);
  if (m) return m;
  const glow = opts.glow === true ? 1.8 : (typeof opts.glow === 'number' ? opts.glow : 0);
  m = new THREE.MeshStandardMaterial({
    color: hex,
    metalness: opts.metal ?? (glow ? 0 : 0.15),
    roughness: opts.rough ?? (glow ? 0.4 : 0.55),
    flatShading: !!opts.flat,
  });
  if (glow) {
    m.emissive = toColor(color);
    m.emissiveIntensity = glow;
    m.toneMapped = false;               // keep it above the bloom threshold
    m.userData.glow = true;
  } else if (opts.emissive) {
    m.emissive = toColor(opts.emissive);
    m.emissiveIntensity = opts.emissiveIntensity ?? 0.35;
  }
  if (opts.map) m.map = opts.map;
  if (opts.emissiveMap) { m.emissiveMap = opts.emissiveMap; if (!glow && !opts.emissive) { m.emissive = toColor(color); m.emissiveIntensity = opts.emissiveIntensity ?? 1; } }
  if (opts.opacity != null && opts.opacity < 1) { m.transparent = true; m.opacity = opts.opacity; m.depthWrite = opts.depthWrite ?? false; }
  else if (opts.depthWrite != null) m.depthWrite = opts.depthWrite;
  if (opts.additive) { m.transparent = true; m.blending = THREE.AdditiveBlending; m.depthWrite = false; }
  if (opts.side != null) m.side = opts.side === 'double' ? THREE.DoubleSide : opts.side === 'back' ? THREE.BackSide : opts.side;
  m.userData.cacheKey = key;
  if (scope) { scope.list.push(m); m.userData.rigOwned = true; }
  else m.userData.globalCached = true;
  cache.set(key, m);
  return m;
}

/** Bright self-lit material (bloom friendly). */
export function glowMat(color, intensity = 2) {
  return mat(color, { glow: intensity });
}

let toonTex = null;
/** 3-step gradient map for MeshToonMaterial (optional stylized look). Shared, never dispose. */
export function toonGradient() {
  if (toonTex) return toonTex;
  const data = new Uint8Array([70, 70, 70, 255, 160, 160, 160, 255, 255, 255, 255, 255]);
  toonTex = new THREE.DataTexture(data, 3, 1, THREE.RGBAFormat);
  toonTex.minFilter = toonTex.magFilter = THREE.NearestFilter;
  toonTex.generateMipmaps = false;
  toonTex.needsUpdate = true;
  toonTex.userData.shared = true;
  return toonTex;
}

let starTex = null;
/** Procedural star-field texture (DataTexture, works offline & in Node). White dots on black; use as emissiveMap. */
export function starTexture() {
  if (starTex) return starTex;
  const N = 128, d = new Uint8Array(N * N * 4);
  let s = 1234567;
  const rnd = () => ((s = (s * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff);
  for (let i = 0; i < N * N; i++) { const v = 18 + rnd() * 22; d[i * 4] = v * 0.7; d[i * 4 + 1] = v * 0.6; d[i * 4 + 2] = v; d[i * 4 + 3] = 255; }
  for (let k = 0; k < 170; k++) {
    const x = (rnd() * N) | 0, y = (rnd() * N) | 0, b = 150 + rnd() * 105, big = rnd() < 0.18;
    const put = (px, py, f) => { const i = (((py + N) % N) * N + ((px + N) % N)) * 4; d[i] = Math.min(255, d[i] + b * f); d[i + 1] = Math.min(255, d[i + 1] + b * f); d[i + 2] = Math.min(255, d[i + 2] + b * f); };
    put(x, y, 1);
    if (big) { put(x + 1, y, 0.5); put(x - 1, y, 0.5); put(x, y + 1, 0.5); put(x, y - 1, 0.5); }
  }
  starTex = new THREE.DataTexture(d, N, N, THREE.RGBAFormat);
  starTex.wrapS = starTex.wrapT = THREE.RepeatWrapping;
  starTex.magFilter = THREE.LinearFilter;
  starTex.minFilter = THREE.LinearFilter;
  starTex.generateMipmaps = false;
  starTex.colorSpace = THREE.SRGBColorSpace;
  starTex.needsUpdate = true;
  starTex.userData.shared = true;
  return starTex;
}

/**
 * Resolve a color reference against a spec's colors: 'primary'|'secondary'|'accent'|'skin'|'glow'|'hair' or '#hex'
 * (or a number). Returns a '#rrggbb' string. Unknown/missing → colors.primary (or a default).
 */
export function colorOf(colors, key) {
  const c = colors || {};
  if (key == null || key === '') return c.primary || DEFAULT_COLORS.primary;
  if (typeof key === 'number') return '#' + new THREE.Color(key).getHexString();
  if (typeof key === 'string') {
    if (key[0] === '#') return key;
    if (c[key]) return c[key];
        if (DEFAULT_COLORS[key]) return DEFAULT_COLORS[key];
    // a CSS color name?
    try { return '#' + new THREE.Color(key).getHexString(); } catch (e) { /* ignore */ }
  }
  return c.primary || DEFAULT_COLORS.primary;
}

/** Lighten (amt>0) or darken (amt<0) a color. Returns '#rrggbb'. */
export function shade(color, amt) {
  const c = toColor(color);
  if (amt >= 0) c.lerp(new THREE.Color(1, 1, 1), amt); else c.multiplyScalar(1 + amt);
  return '#' + c.getHexString();
}

export const DEFAULTS = DEFAULT_COLORS;

const geos = new Map();
/** Global geometry cache. factory() is called once per key; result flagged userData.shared (do not dispose per rig). */
export function geo(key, factory) {
  let g = geos.get(key);
  if (!g) { g = factory(); g.userData.shared = true; geos.set(key, g); }
  return g;
}
