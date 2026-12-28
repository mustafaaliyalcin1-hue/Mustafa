// Shared material / geometry helpers for procedural models.
// - mat(color, opts) returns a cached MeshStandardMaterial. While a rig is being built (beginMatScope/endMatScope,
//   used by humanoid.js), the cache is PER RIG, so per-rig tinting (rig.setTint) never bleeds into other units, while
//   parts of the same rig still share materials. Outside a scope a global cache is used (arenas, fx, props...).
// - geo(key, factory) caches geometries globally; cached geometries are flagged userData.shared = true and must not be
//   disposed by individual rigs.
//
// v2 (model-core-v2): material KINDS + generated detail maps (textures.js) + quality.
// - mat(color, { kind:'suit'|'armor'|'skin'|'metal'|'leather'|'carbon'|'scales'|'fabric'|'hex'|'hair'|'eye'|'visor', ... })
//   picks per-kind metal/roughness/envMapIntensity defaults and, on quality medium/high (and in a browser), tileable
//   color + normal (+ roughness on high) maps. opts.clearcoat on quality high → MeshPhysicalMaterial (visors, eyes).
// - Inside a rig scope (beginMatScope({quality})) materials without a kind created by parts get a kind inferred from
//   their metal/rough preset on 'high' (cloth→fabric, leather→leather, armor/weapon→metal). Pass kind:'none' to opt out.
// - envMapIntensity is always set (scene.environment comes from render.js v2).
import * as THREE from 'three';
import * as TX from './textures.js';

const DEFAULT_COLORS = { primary: '#3a4f9a', secondary: '#c9d2e0', accent: '#ffc640', skin: '#d9a27c', glow: '#66e0ff', hair: '#2a1d16' };

const globalMats = new Map();
let scope = null;            // { map: Map, list: Material[] } while a rig is being built
const scopeStack = [];

/** Normalise a quality value to 'low' | 'medium' | 'high' ('ultra' → 'high'; unknown → global default). */
export function resolveQuality(q) {
  const v = q ?? globalThis.__NL_QUALITY ?? 'high';
  if (v === 'low' || v === 'medium' || v === 'high') return v;
  if (v === 'ultra') return 'high';
  return 'high';
}
/** Start a per-rig material scope. Returns the scope object ({map, list, quality}). opts.quality: see resolveQuality. */
export function beginMatScope(opts = {}) {
  scopeStack.push(scope);
  scope = { map: new Map(), list: [], quality: resolveQuality(opts && opts.quality) };
  return scope;
}
/** Quality of the current material scope (or the global default outside one). */
export function currentQuality() { return scope ? scope.quality : resolveQuality(); }

// Material kinds → shading defaults + texture kind (textures.js) + env reflection strength.
export const MAT_KINDS = {
  suit: { tex: 'fabric', metal: 0.12, rough: 0.62, env: 0.5 },
  fabric: { tex: 'fabric', metal: 0.04, rough: 0.8, env: 0.4 },
  armor: { tex: 'hex', metal: 0.55, rough: 0.38, env: 0.9 },
  hex: { tex: 'hex', metal: 0.45, rough: 0.42, env: 0.85 },
  metal: { tex: 'metal', metal: 0.85, rough: 0.32, env: 1.0 },
  carbon: { tex: 'carbon', metal: 0.3, rough: 0.35, env: 0.9 },
  leather: { tex: 'leather', metal: 0.08, rough: 0.66, env: 0.55 },
  scales: { tex: 'scales', metal: 0.2, rough: 0.5, env: 0.7 },
  skin: { tex: 'skin', metal: 0, rough: 0.6, env: 0.32 },
  hair: { tex: null, metal: 0, rough: 0.78, env: 0.35 },
  eye: { tex: null, metal: 0, rough: 0.12, env: 0.8, clearcoat: 1 },
  visor: { tex: null, metal: 0.3, rough: 0.08, env: 1.2, clearcoat: 1 },
};
// parts.js material presets (metal, rough) → inferred kind (only on quality 'high', inside a rig scope)
const AUTO_KIND = { '0.02|0.82': 'fabric', '0.1|0.7': 'leather', '0.6|0.35': 'metal', '0.7|0.3': 'metal' };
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
 *         flat:bool (flatShading), map, emissiveMap, additive:bool, depthWrite:bool,
 *         v2: kind (MAT_KINDS key or 'none'), quality, clearcoat:0..1, clearcoatRoughness, envMapIntensity, normalScale (multiplier),
 *         noTex:bool (kind defaults without detail maps) }
 * Detail maps exist only in a browser (textures.js returns null in Node); m.userData.texTile = metres per texture repeat.
 */
export function mat(color, opts = {}) {
  const hex = '#' + toColor(color).getHexString();
  const q = opts.quality ? resolveQuality(opts.quality) : currentQuality();
  let kind = opts.kind;
  if (kind === undefined && scope && q === 'high' && !opts.glow && !opts.map && !opts.emissiveMap && !opts.additive && !(opts.opacity < 1)) {
    kind = AUTO_KIND[(opts.metal ?? '') + '|' + (opts.rough ?? '')];
  }
  const K = (kind && MAT_KINDS[kind]) || null;
  const key = hex + '|' + [opts.glow ?? '', opts.metal ?? '', opts.rough ?? '', opts.emissive ?? '', opts.emissiveIntensity ?? '',
    opts.opacity ?? '', opts.side ?? '', opts.flat ? 1 : '', opts.map ? opts.map.uuid : '', opts.emissiveMap ? opts.emissiveMap.uuid : '',
    opts.additive ? 1 : '', opts.depthWrite ?? '', K ? kind : '', opts.clearcoat ?? '', opts.envMapIntensity ?? '', q, opts.noTex ? 1 : ''].join('|');
  const cache = scope ? scope.map : globalMats;
  let m = cache.get(key);
  if (m) return m;
  const glow = opts.glow === true ? 1.8 : (typeof opts.glow === 'number' ? opts.glow : 0);
  const metal = opts.metal ?? (K ? K.metal : (glow ? 0 : 0.15));
  const rough = opts.rough ?? (K ? K.rough : (glow ? 0.4 : 0.55));
  const cc = opts.clearcoat ?? (K && K.clearcoat) ?? 0;
  const params = { color: hex, metalness: metal, roughness: rough, flatShading: !!opts.flat };
  if (cc > 0 && q === 'high' && !glow) {
    m = new THREE.MeshPhysicalMaterial({ ...params, clearcoat: Math.min(1, cc), clearcoatRoughness: opts.clearcoatRoughness ?? 0.06 });
  } else {
    if (cc > 0) params.roughness = Math.min(params.roughness, 0.2);
    m = new THREE.MeshStandardMaterial(params);
  }
  m.envMapIntensity = opts.envMapIntensity ?? (K ? K.env : (metal >= 0.5 ? 0.85 : 0.55));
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
  // generated detail maps (browser only; medium = color+normal, high = + roughness)
  if (K && K.tex && !glow && !opts.noTex && q !== 'low') {
    let maps = null;
    try { maps = TX.getMaps?.(K.tex, { size: q === 'high' ? 256 : 128 }) ?? null; } catch (e) { maps = null; }
    if (maps) {
      if (!m.map && maps.map) m.map = maps.map;
      if (maps.normalMap) { m.normalMap = maps.normalMap; const ns = (maps.normalScale ?? 0.5) * (opts.normalScale ?? 1); m.normalScale.set(ns, ns); }
      if (q === 'high' && maps.roughnessMap) m.roughnessMap = maps.roughnessMap;
      m.userData.texTile = maps.tile;
    }
  }
  if (K) m.userData.kind = kind;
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

/** Material of a given kind (see MAT_KINDS): kindMat('leather', '#553322', {rough:0.6}). */
export function kindMat(kind, color, opts = {}) { return mat(color, { ...opts, kind }); }
/** Glossy visor / lens: clearcoated MeshPhysicalMaterial on quality high, glossy standard otherwise. */
export function visorMat(color, opts = {}) { return mat(color, { kind: 'visor', ...opts }); }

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
