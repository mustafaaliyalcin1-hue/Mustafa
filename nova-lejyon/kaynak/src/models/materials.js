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
// 'ultra' extras (anisotropic brushed metal, clearcoated leather) ride on top of 'high': explicit quality 'ultra', or
// 'high' while the render preset (globalThis.__NL_QUALITY) is 'ultra'.
const isUltra = (raw, q) => q === 'high' && (raw === 'ultra' || (raw == null && globalThis.__NL_QUALITY === 'ultra') || (raw === 'high' && globalThis.__NL_QUALITY === 'ultra'));
/** Start a per-rig material scope. Returns the scope object ({map, list, quality}). opts.quality: see resolveQuality. */
export function beginMatScope(opts = {}) {
  scopeStack.push(scope);
  const raw = opts && opts.quality;
  const quality = resolveQuality(raw);
  scope = { map: new Map(), list: [], quality, ultra: isUltra(raw, quality) };
  return scope;
}
/** Quality of the current material scope (or the global default outside one). */
export function currentQuality() { return scope ? scope.quality : resolveQuality(); }

// Material kinds → shading defaults + texture kind (textures.js) + env reflection strength.
// v3 (gfx-materials): + rim (fresnel rim-light strength on high), sheen/clearcoat/aniso (MeshPhysicalMaterial on high;
// 'ultra' adds the *U variants), spec (specularIntensity on Physical). New kinds: rubber, brushed, chrome, paint, glass.
export const MAT_KINDS = {
  suit: { tex: 'fabric', metal: 0.06, rough: 0.6, env: 0.5, rim: 0.12, sheen: 0.55, sheenRough: 0.42, sheenMix: 0.45, spec: 0.7, ns: 0.6 },
  fabric: { tex: 'fabric', metal: 0.02, rough: 0.82, env: 0.4, rim: 0.08, sheen: 0.85, sheenRough: 0.7, sheenMix: 0.3, spec: 0.35 },
  armor: { tex: 'hex', metal: 0.5, rough: 0.4, env: 0.9, rim: 0.09, clearcoat: 0.45, ccRough: 0.22 },
  hex: { tex: 'hex', metal: 0.45, rough: 0.42, env: 0.85, rim: 0.09, clearcoat: 0.35, ccRough: 0.25 },
  metal: { tex: 'metal', metal: 0.85, rough: 0.32, env: 1.0, rim: 0.04 },
  brushed: { tex: 'metal', metal: 0.9, rough: 0.36, env: 1.0, rim: 0.04, anisoU: 0.55 },
  chrome: { tex: null, metal: 1, rough: 0.1, env: 1.25, rim: 0.03 },
  paint: { tex: null, metal: 0.25, rough: 0.45, env: 0.8, rim: 0.08, clearcoat: 0.6, ccRough: 0.12 },
  carbon: { tex: 'carbon', metal: 0.3, rough: 0.35, env: 0.9, rim: 0.07, clearcoat: 0.8, ccRough: 0.08 },
  leather: { tex: 'leather', metal: 0.06, rough: 0.6, env: 0.55, rim: 0.08, clearcoatU: 0.28, ccRough: 0.45 },
  scales: { tex: 'scales', metal: 0.15, rough: 0.5, env: 0.7, rim: 0.1, clearcoat: 0.3, ccRough: 0.35 },
  skin: { tex: 'skin', metal: 0, rough: 0.6, env: 0.32, rim: 0.07, sheen: 0.4, sheenRough: 0.5, sheenSkin: true, spec: 0.6, ior: 1.4, sss: 0.07 },
  hair: { tex: null, metal: 0, rough: 0.78, env: 0.35, rim: 0.06, sheen: 0.6, sheenRough: 0.35, sheenMix: 0.35, spec: 0.5 },
  rubber: { tex: null, metal: 0, rough: 0.9, env: 0.25, rim: 0.05 },
  eye: { tex: null, metal: 0, rough: 0.12, env: 0.8, clearcoat: 1, rim: 0 },
  visor: { tex: null, metal: 0.3, rough: 0.08, env: 1.2, clearcoat: 1, rim: 0.12 },
  glass: { tex: null, metal: 0.1, rough: 0.05, env: 1.2, clearcoat: 1, rim: 0.1 },
};
// parts.js material presets (metal, rough) → inferred kind (only on quality 'high', inside a rig scope)
const AUTO_KIND = { '0.02|0.82': 'fabric', '0.02|0.85': 'fabric', '0.1|0.7': 'leather', '0.6|0.35': 'metal', '0.7|0.3': 'metal',
  '0.85|0.3': 'brushed', '0.95|0.18': 'chrome', '0.85|0.22': 'chrome', '0.3|0.45': 'paint' };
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
const lum = (c) => 0.2126 * c.r + 0.7152 * c.g + 0.0722 * c.b;
/** Brightest linear albedo a lit surface may have (fresh snow ≈ 0.8): keeps white suits from going white-hot under the key light. */
export const ALBEDO_MAX = 0.7;
/** Luminance cap for (near-)white glow materials: a little over the HDR bloom threshold (~1.5), so they glow, not flare. */
export const GLOW_WHITE_MAX = 2.0;

// ---------------------------------------------------------------- rim / fresnel (quality high, MeshStandard/Physical)
/** Global rim-light multiplier (shared uniform): RIM.value = 0 turns every hero rim off (e.g. a cutscene), 1 = default. */
export const RIM = { value: 1 };
const RIM_TINT = new THREE.Color(0.86, 0.92, 1.0);
const SSS_TINT = new THREE.Color(1.0, 0.42, 0.3);
const RIM_GLSL = `#include <emissivemap_fragment>
	{
		float nlRimF = 1.0 - clamp( dot( normal, normalize( vViewPosition ) ), 0.0, 1.0 );
		nlRimF *= nlRimF * nlRimF;
		totalEmissiveRadiance += nlRimColor * ( nlRimF * nlRimK * ( 0.55 + 0.45 * clamp( normal.y + 0.5, 0.0, 1.0 ) ) );
	}`;
/** The fragment patch used for the rim (exported for tools/tests that validate it with glslangValidator). */
export function patchRimShader(fragmentShader) {
  if (fragmentShader.indexOf('nlRimColor') >= 0 || fragmentShader.indexOf('#include <emissivemap_fragment>') < 0) return fragmentShader;
  return fragmentShader.replace('void main() {', 'uniform vec3 nlRimColor;\nuniform float nlRimK;\nvoid main() {')
    .replace('#include <emissivemap_fragment>', RIM_GLSL);
}
function rimCacheKey() { return 'nlrim1'; }
function addRim(m, albedo, strength) {
  const col = albedo.clone().lerp(RIM_TINT, 0.5).multiplyScalar(strength);
  const u = { value: col };
  m.onBeforeCompile = (shader) => {
    shader.uniforms.nlRimColor = u; shader.uniforms.nlRimK = RIM;
    shader.fragmentShader = patchRimShader(shader.fragmentShader);
  };
  m.customProgramCacheKey = rimCacheKey;
  m.userData.rim = Math.round(strength * 1000) / 1000; // a clone() drops the rim (onBeforeCompile is not copied)
  RIM_UNIFORMS.set(m, u);
}
const RIM_UNIFORMS = new WeakMap();
/** Live rim colour uniform ({value: THREE.Color}) of a material made by mat() on high, or null. */
export function rimUniform(m) { return RIM_UNIFORMS.get(m) || null; }

/**
 * Cached standard material.
 * opts: { glow:bool|number (emissive self-lit, bright for bloom; number = intensity), metal:0..1, rough:0..1,
 *         emissive:'#hex' (subtle emissive tint), emissiveIntensity, opacity:0..1, side:'double'|'back'|THREE.Side,
 *         flat:bool (flatShading), map, emissiveMap, additive:bool, depthWrite:bool,
 *         v2: kind (MAT_KINDS key or 'none'), quality, clearcoat:0..1, clearcoatRoughness, envMapIntensity, normalScale (multiplier),
 *         noTex:bool (kind defaults without detail maps),
 *         v3: sheen:0..1 (fabric sheen on high), rim:number (fresnel rim strength on high; 0 = off), raw:bool (no albedo cap / metal fix) }
 * Detail maps exist only in a browser (textures.js returns null in Node); m.userData.texTile = metres per texture repeat.
 * Shading by quality (v3):
 *   low    → MeshLambertMaterial (MeshPhongMaterial for metals) when the render preset itself is low (no environment map
 *            there, so PBR buys nothing); glossy clearcoat kinds stay a cheap glossy MeshStandardMaterial. Node/tests and
 *            low-quality rigs inside a richer scene (explore NPCs) keep MeshStandardMaterial, as before.
 *   medium → MeshStandardMaterial + color/normal detail maps.
 *   high   → MeshPhysicalMaterial for sheen (skin, suit, fabric, hair) and clearcoat kinds (visor, eye, carbon, armor,
 *            paint, scales), MeshStandardMaterial otherwise; + roughness maps + a small fresnel rim light.
 *   ultra  → high + clearcoated leather + anisotropic brushed metal.
 * Lit (non-glow) albedo is capped at ALBEDO_MAX luminance; very dark metals lose some metalness so they read as dark
 * painted metal instead of a black hole. Glow materials keep their emissive colour but get a dark base colour, so the
 * key light does not wash the hue out to white.
 */
export function mat(color, opts = {}) {
  const hex = '#' + toColor(color).getHexString();
  const q = opts.quality ? resolveQuality(opts.quality) : currentQuality();
  const ultra = opts.quality ? isUltra(opts.quality, q) : (scope ? scope.ultra && q === 'high' : isUltra(undefined, q));
  let kind = opts.kind;
  if (kind === undefined && scope && q === 'high' && !opts.glow && !opts.map && !opts.emissiveMap && !opts.additive && !(opts.opacity < 1)) {
    kind = AUTO_KIND[(opts.metal ?? '') + '|' + (opts.rough ?? '')];
  }
  const K = (kind && MAT_KINDS[kind]) || null;
  const cheap = q === 'low' && globalThis.__NL_QUALITY === 'low';
  const key = hex + '|' + [opts.glow ?? '', opts.metal ?? '', opts.rough ?? '', opts.emissive ?? '', opts.emissiveIntensity ?? '',
    opts.opacity ?? '', opts.side ?? '', opts.flat ? 1 : '', opts.map ? opts.map.uuid : '', opts.emissiveMap ? opts.emissiveMap.uuid : '',
    opts.additive ? 1 : '', opts.depthWrite ?? '', K ? kind : '', opts.clearcoat ?? '', opts.envMapIntensity ?? '', q, opts.noTex ? 1 : '',
    ultra ? 'u' : '', cheap ? 'c' : '', opts.sheen ?? '', opts.rim ?? '', opts.raw ? 1 : '', opts.clearcoatRoughness ?? '', opts.normalScale ?? ''].join('|');
  const cache = scope ? scope.map : globalMats;
  let m = cache.get(key);
  if (m) return m;
  const glow = opts.glow === true ? 1.8 : (typeof opts.glow === 'number' ? opts.glow : 0);
  let metal = opts.metal ?? (K ? K.metal : (glow ? 0 : 0.15));
  const rough = opts.rough ?? (K ? K.rough : (glow ? 0.4 : 0.55));
  const cc = opts.clearcoat ?? (K && (K.clearcoat || (ultra && K.clearcoatU))) ?? 0;
  const lit = !glow && !opts.additive;
  // ---- albedo: physically plausible range for lit surfaces
  const albedo = toColor(color);
  if (lit && !opts.raw && !opts.map && !opts.emissiveMap) {
    const l = lum(albedo);
    if (l > ALBEDO_MAX) albedo.multiplyScalar(ALBEDO_MAX / l);
    if (metal >= 0.5) metal = Math.max(0.3, metal * Math.min(1, 0.4 + 12 * l)); // near-black "metal" → dark painted metal
  }
  const params = { color: glow ? albedo.clone().multiplyScalar(0.18) : albedo, flatShading: !!opts.flat };
  const sheen = opts.sheen ?? (K && K.sheen) ?? 0;
  const aniso = (ultra && K && K.anisoU) || 0;
  if (cheap && !(cc > 0 && !glow)) {
    // ---- low preset: no environment map → Lambert (diffuse) / Phong (metals keep a highlight)
    if (metal >= 0.5 && !glow) {
      const s = Math.max(0, 1 - rough);
      m = new THREE.MeshPhongMaterial({ ...params, shininess: 6 + s * s * 90, specular: albedo.clone().lerp(new THREE.Color(1, 1, 1), 0.25).multiplyScalar(0.55) });
    } else m = new THREE.MeshLambertMaterial(params);
    m.userData.cheap = true;
  } else if (q === 'high' && lit && (cc > 0 || sheen > 0 || aniso > 0)) {
    m = new THREE.MeshPhysicalMaterial({ ...params, metalness: metal, roughness: rough });
    if (cc > 0) { m.clearcoat = Math.min(1, cc); m.clearcoatRoughness = opts.clearcoatRoughness ?? (K && K.ccRough) ?? 0.06; }
    if (sheen > 0) {
      m.sheen = 1;
      m.sheenRoughness = (K && K.sheenRough) ?? 0.5;
      const sc = K && K.sheenSkin ? albedo.clone().lerp(new THREE.Color(1, 0.55, 0.45), 0.55) : albedo.clone().lerp(new THREE.Color(1, 1, 1), (K && K.sheenMix) ?? 0.35);
      m.sheenColor = sc.multiplyScalar(Math.min(1, sheen));
    }
    if (aniso > 0) { m.anisotropy = aniso; m.anisotropyRotation = 0; }
    if (K && K.spec != null) m.specularIntensity = K.spec;
    if (K && K.ior) m.ior = K.ior;
  } else {
    const p = { ...params, metalness: metal, roughness: rough };
    if (cc > 0 && !glow) p.roughness = Math.min(p.roughness, 0.2);
    m = new THREE.MeshStandardMaterial(p);
  }
  m.envMapIntensity = opts.envMapIntensity ?? (K ? K.env : (metal >= 0.5 ? 0.85 : 0.55));
  if (glow) {
    m.emissive = toColor(color);
    // v3: near-white glows bloom by luminance (the bright pass keys grey on luminance, saturated hues on the peak
    // channel), so a white eye/core at 1.8 reads as a blown-out halo. Cap desaturated glows at GLOW_WHITE_MAX luminance;
    // saturated hues (cyan, red, gold) keep their intensity. opts.raw opts out.
    const ec = m.emissive, mx = Math.max(ec.r, ec.g, ec.b), mn = Math.min(ec.r, ec.g, ec.b), sat = mx > 1e-4 ? (mx - mn) / mx : 0;
    const el = lum(ec) * glow, cap = GLOW_WHITE_MAX + (sat * 4) * GLOW_WHITE_MAX;
    m.emissiveIntensity = !opts.raw && sat < 0.25 && el > cap ? Math.round(glow * cap / el * 1000) / 1000 : glow;
    m.userData.glowRequested = glow;
    m.toneMapped = false;               // keep it above the bloom threshold
    m.userData.glow = true;
  } else if (opts.emissive) {
    m.emissive = toColor(opts.emissive);
    m.emissiveIntensity = opts.emissiveIntensity ?? 0.35;
  } else if (K && K.sss && lit && !opts.emissiveMap) {
    // cheap subsurface fake (all qualities, zero cost): a faint red-shifted self-light lifts the shadow side of skin
    // warm instead of grey, so faces read soft and alive rather than like painted plaster.
    m.emissive = albedo.clone().multiply(SSS_TINT);
    m.emissiveIntensity = K.sss;
    m.userData.sss = K.sss;
  }
  if (opts.map) m.map = opts.map;
  if (opts.emissiveMap) { m.emissiveMap = opts.emissiveMap; if (!glow && !opts.emissive) { m.emissive = toColor(color); m.emissiveIntensity = opts.emissiveIntensity ?? 1; } }
  // generated detail maps (browser only; medium = color+normal, high = + roughness)
  if (K && K.tex && !glow && !opts.noTex && q !== 'low') {
    let maps = null;
    try { maps = TX.getMaps?.(K.tex, { size: q === 'high' ? 256 : 128 }) ?? null; } catch (e) { maps = null; }
    if (maps) {
      if (!m.map && maps.map) m.map = maps.map;
      if (maps.normalMap) { m.normalMap = maps.normalMap; const ns = (maps.normalScale ?? 0.5) * (K.ns ?? 1) * (opts.normalScale ?? 1); m.normalScale.set(ns, ns); }
      if (q === 'high' && maps.roughnessMap) m.roughnessMap = maps.roughnessMap;
      m.userData.texTile = maps.tile;
    }
  }
  if (K) m.userData.kind = kind;
  if (opts.opacity != null && opts.opacity < 1) { m.transparent = true; m.opacity = opts.opacity; m.depthWrite = opts.depthWrite ?? false; }
  else if (opts.depthWrite != null) m.depthWrite = opts.depthWrite;
  if (opts.additive) { m.transparent = true; m.blending = THREE.AdditiveBlending; m.depthWrite = false; }
  if (opts.side != null) m.side = opts.side === 'double' ? THREE.DoubleSide : opts.side === 'back' ? THREE.BackSide : opts.side;
  // fresnel rim light (high/ultra, opaque lit surfaces of rigs or explicit kinds; not on back-face linings)
  const rim = opts.rim ?? (K ? K.rim : 0.08);
  if (q === 'high' && lit && rim > 0 && (scope || K) && !m.transparent && m.side !== THREE.BackSide && m.isMeshStandardMaterial) addRim(m, albedo, rim);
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
