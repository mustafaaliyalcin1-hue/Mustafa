// src/models/arenas3.js — NOVA LEJYON v2 battle arenas, set 3 (agent: arenas-3)
// Five procedural arenas built only from three.js primitives, GLSL shaders and (in the browser) canvas textures.
// No document access at import time: canvas textures are created lazily and skipped in Node.
//
// export const ARENAS3 = { [id]: { id, name, desc } }      ids: kozmos, kapi, savas, kristalg, karadelik
// export function buildArena3(id, quality='high') → { id, name, scene, bounds:{radius}, spawnPoints, heroSpawn, update(dt,t), dispose() }
//   (same shape as v1 buildArena; unknown id falls back to 'kozmos')
//
// Notes for other modules:
//  - Play area is a disc centred at the origin, ground at y=0, radius bounds.radius (22-28 m). Nothing stands inside it.
//  - The gameplay camera looks toward +Z (hero spawns at -Z), so every landmark (galaxy, gate, black hole, explosions,
//    giant spires) is composed low on the +Z horizon where that camera can actually see it; cut-scene shots see the rest.
//  - Sky/celestial layers use a compressed far-depth trick (never far-clipped); real props reach ~260 m: camera.far ≥ 400.
//  - scene.userData.grade = { exposure, contrast, saturation, tint, vignette, bloom } is an optional colour-grading hint
//    for render.js; scene.userData.arena = id.
import * as THREE from 'three';
import { getGroundMaps, TEXTURE_INFO } from './textures.js';

const TAU = Math.PI * 2;

export const ARENAS3 = {
  kozmos:    { id: 'kozmos',    name: 'Kozmik Bölge',       desc: 'Renkli bir bulutsunun kalbinde süzülen kadim taş platform. Ufukta dev bir sarmal galaksi ağır ağır döner, ay taşları yörüngede dans eder.' },
  kapi:      { id: 'kapi',      name: 'Boyut Kapısı',       desc: 'Dönen devasa bir boyut halkasının önünde asılı kalmış platform. Gerçeklik cam kırıkları gibi titrer, ters dönmüş şehirler boşlukta süzülür.' },
  savas:     { id: 'savas',     name: 'Devasa Savaş Alanı', desc: 'Yanan tank ve dev robot enkazlarıyla dolu, kraterlerle yarılmış bir cephe. Ufukta patlamalar ve izli mermiler hiç dinmez.' },
  kristalg:  { id: 'kristalg',  name: 'Kristal Gezegen',    desc: 'Işığı gökkuşağına bölen dev kristal kulelerin gölgesinde, her adımda renk değiştiren prizmatik bir düzlük.' },
  karadelik: { id: 'karadelik', name: 'Kara Delik Ufku',    desc: 'Olay ufkunun kıyısında süzülen bir obsidyen kaya. Yığılma diski gökyüzünü yakar, enkaz sonsuz yörüngelerde döner, uzay bükülür.' },
};

// ───────────────────────────────────────────── helpers ─────────────────────────────────────────────

const hasDOM = () => typeof document !== 'undefined' && typeof document.createElement === 'function';

function mulberry(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const col = (c) => new THREE.Color(c);
const fract = (x) => x - Math.floor(x);
const _d = new THREE.Object3D();
const _c = new THREE.Color();
const _v = new THREE.Vector3();

function canvasTex(w, h, draw, { repeat = null, srgb = true } = {}) {
  if (!hasDOM()) return null;
  try {
    const cv = document.createElement('canvas');
    cv.width = w; cv.height = h;
    const g = cv.getContext && cv.getContext('2d');
    if (!g) return null;
    draw(g, w, h);
    const t = new THREE.CanvasTexture(cv);
    if (srgb) t.colorSpace = THREE.SRGBColorSpace;
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    if (repeat) t.repeat.set(repeat[0], repeat[1]);
    t.anisotropy = 4;
    return t;
  } catch (e) {
    console.warn('[arenas3] canvas texture failed', e);
    return null;
  }
}

function std(color, o = {}) {
  return new THREE.MeshStandardMaterial({
    color, roughness: o.rough ?? 0.8, metalness: o.metal ?? 0.1,
    emissive: o.emissive ?? '#000000', emissiveIntensity: o.ei ?? 1,
    flatShading: !!o.flat, transparent: !!o.transparent, opacity: o.opacity ?? 1,
    side: o.side ?? THREE.FrontSide, map: o.map ?? null, emissiveMap: o.emissiveMap ?? null,
    vertexColors: !!o.vc,
  });
}

function basic(color, o = {}) {
  return new THREE.MeshBasicMaterial({
    color, transparent: !!o.transparent || o.opacity != null || !!o.additive, opacity: o.opacity ?? 1,
    blending: o.additive ? THREE.AdditiveBlending : THREE.NormalBlending, depthWrite: o.depthWrite ?? !o.additive,
    side: o.side ?? THREE.FrontSide, toneMapped: false, fog: o.fog ?? true, map: o.map ?? null,
  });
}

// MeshStandardMaterial whose emissive is multiplied by the per-instance colour (glowing instanced props).
function glowInstMat(o = {}) {
  const m = std('#ffffff', { rough: o.rough ?? 0.25, metal: o.metal ?? 0.1, emissive: '#ffffff', ei: o.ei ?? 0.9, flat: o.flat ?? true, transparent: o.transparent, opacity: o.opacity });
  m.onBeforeCompile = (sh) => {
    sh.fragmentShader = sh.fragmentShader.replace('#include <emissivemap_fragment>',
      '#include <emissivemap_fragment>\n#ifdef USE_COLOR\n totalEmissiveRadiance *= vColor.rgb;\n#endif');
  };
  m.customProgramCacheKey = () => 'arena3InstGlow';
  return m;
}

const GLSL_NOISE = /* glsl */`
float h31(vec3 p){ p = fract(p*0.3183099 + 0.1); p *= 17.0; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }
float h21(vec2 p){ p = fract(p*vec2(0.1031, 0.1030)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x); }
vec2 h22(vec2 p){ vec3 q = fract(vec3(p.xyx) * vec3(0.1031, 0.1030, 0.0973)); q += dot(q, q.yzx + 33.33); return fract((q.xx + q.yz) * q.zy); }
float vnoise(vec3 x){ vec3 i = floor(x); vec3 f = fract(x); f = f*f*(3.0-2.0*f);
  return mix(mix(mix(h31(i), h31(i+vec3(1.,0.,0.)), f.x), mix(h31(i+vec3(0.,1.,0.)), h31(i+vec3(1.,1.,0.)), f.x), f.y),
             mix(mix(h31(i+vec3(0.,0.,1.)), h31(i+vec3(1.,0.,1.)), f.x), mix(h31(i+vec3(0.,1.,1.)), h31(i+vec3(1.,1.,1.)), f.x), f.y), f.z); }
#ifndef FBM_OCT
#define FBM_OCT 4
#endif
float fbm3(vec3 p){ float v = 0.0; float a = 0.5; for(int i=0;i<FBM_OCT;i++){ v += a*vnoise(p); p = p*2.03 + 1.7; a *= 0.5; } return v; }
vec3 hue3(float h){ return clamp(abs(fract(h + vec3(0.0, 2.0/3.0, 1.0/3.0))*6.0 - 3.0) - 1.0, 0.0, 1.0); }
`;

// Pushes a vertex to just in front of the sky dome (keeps relative depth) so celestial props never far-clip.
const GLSL_SKYDEPTH = /* glsl */`
  float nzc = clamp(gl_Position.z / gl_Position.w, -1.0, 1.0);
  gl_Position.z = (0.9997 + nzc * 0.0001) * gl_Position.w;
`;

function shaderMat(k, { uniforms = {}, vertex, fragment, fog = false, transparent = false, additive = false, side = THREE.FrontSide, depthWrite = true }) {
  const u = fog ? { ...THREE.UniformsUtils.clone(THREE.UniformsLib.fog), ...uniforms } : uniforms;
  u.uTime = k.T;
  return new THREE.ShaderMaterial({
    uniforms: u, vertexShader: vertex, fragmentShader: fragment, fog,
    defines: k.quality === 'low' ? { FBM_OCT: 2, QL: 0 } : { QL: k.quality === 'medium' ? 1 : 2 }, // cheaper noise on weak devices
    transparent: transparent || additive, blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending,
    depthWrite: additive ? false : depthWrite, side, toneMapped: false,
  });
}

// Crisp, anti-aliased procedural runes (SDF strokes on a 3×3 lattice, glyph chosen by id). p in [-1,1]² glyph box.
const GLSL_RUNE = /* glsl */`
float sdSeg(vec2 p, vec2 a, vec2 b){ vec2 pa = p - a, ba = b - a; float hh = clamp(dot(pa, ba) / dot(ba, ba), 0.0, 1.0); return length(pa - ba * hh); }
vec2 runePt(float v){ return vec2(floor(v * 3.0) * 0.5 - 0.5, floor(fract(v * 7.31) * 3.0) * 0.85 - 0.85); }
float runeSD(vec2 p, float id){
  float d = 1e3;
  float hs = h21(vec2(id, 3.7));
  if (hs < 0.72) d = sdSeg(p, vec2(0.0, -0.85), vec2(0.0, 0.85));
  for (int i = 0; i < 3; i++) {
    vec2 A = runePt(h21(vec2(id, float(i) * 7.13 + 1.0))), B = runePt(h21(vec2(id, float(i) * 3.31 + 9.0)));
    if (dot(A - B, A - B) > 0.01) d = min(d, sdSeg(p, A, B));
  }
  if (hs > 0.78) d = min(d, abs(length(p - vec2(0.0, 0.25)) - 0.32));
  return d;
}
// Polar rune band on the ground: radius rr (m), n glyphs, glyph half-height gh (m), stroke half-width w (m). Returns coverage + soft glow in .y
vec2 runeRing(vec2 P, float rr, float n, float gh, float w, float spin){
  float r = length(P); float a = atan(P.x, P.y) / 6.2831853 + 0.5 + spin;
  float cell = floor(a * n); float fx = fract(a * n) - 0.5;
  float arc = 6.2831853 * rr / n;
  vec2 q = vec2(fx * arc / (gh * 0.62), (r - rr) / gh);
  if (abs(q.y) > 1.6 || abs(q.x) > 1.6) return vec2(0.0);
  float d = runeSD(q, cell + floor(rr * 3.0)) * gh;
  float aa = max(fwidth(d), 1e-4);
  return vec2(smoothstep(w + aa, w - aa, d), exp(-d / (w * 4.0)) * 0.35);
}
`;

// Smooth normals for non-indexed geometry (e.g. displaced icospheres): average face normals per shared position.
function smoothNormals(g) {
  g.computeVertexNormals();
  const p = g.attributes.position, nr = g.attributes.normal, n = p.count;
  const map = new Map(), ids = new Int32Array(n), acc = [];
  for (let i = 0; i < n; i++) {
    const key = Math.round(p.getX(i) * 1e3) + ',' + Math.round(p.getY(i) * 1e3) + ',' + Math.round(p.getZ(i) * 1e3);
    let id = map.get(key);
    if (id === undefined) { id = acc.length / 3; map.set(key, id); acc.push(0, 0, 0); }
    ids[i] = id; acc[id * 3] += nr.getX(i); acc[id * 3 + 1] += nr.getY(i); acc[id * 3 + 2] += nr.getZ(i);
  }
  for (let i = 0; i < n; i++) {
    const id = ids[i], x = acc[id * 3], y = acc[id * 3 + 1], z = acc[id * 3 + 2], l = Math.hypot(x, y, z) || 1;
    nr.setXYZ(i, x / l, y / l, z / l);
  }
  nr.needsUpdate = true;
  return g;
}

// Surface detail for MeshStandardMaterial (no textures): 3D-noise albedo/roughness variation, derivative bump, optional
// strata bands and glowing veins, fresnel edge light. o.obj → noise in object space (sticks to moving instances).
// Low quality: albedo + rim only (no bump, one noise), so phones pay ~nothing extra.
function surf(k, mat, o = {}) {
  const Q = k.quality === 'low' ? 0 : k.quality === 'medium' ? 1 : 2;
  const U = {
    uSScale: { value: o.scale ?? 0.5 }, uSAmp: { value: (o.amp ?? 0.4) * (Q === 0 ? 0.6 : 1) }, // one value-noise octave on low reads blocky: keep it subtle uSBump: { value: o.bump ?? 0.12 },
    uSRough: { value: o.roughVar ?? 0.25 }, uSTint: { value: col(o.tint ?? '#ffffff') },
    uSRim: { value: col(o.rim ?? '#000000') }, uSRimP: { value: o.rimPow ?? 3.0 },
    uSStrata: { value: o.strata ?? 0 }, uSVein: { value: col(o.vein ?? '#000000') }, uSVeinW: { value: o.veinW ?? 0.03 },
    uSPanel: { value: o.panel ?? 0 }, uSPulse: { value: o.pulse ?? 0 },
  };
  const obj = !!o.obj;
  mat.userData.surf = U;
  mat.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, U); sh.uniforms.uTime = k.T;
    // obj mode on high: rotation-only basis object → view space, so the analytic bump gradient can be brought to view space
    const objBasis = obj && Q > 1;
    sh.vertexShader = 'varying vec3 vSP;\n' + (objBasis ? 'varying vec3 vSB0, vSB1, vSB2;\n' : '') + sh.vertexShader.replace('#include <project_vertex>', `#include <project_vertex>
      ${obj ? `vSP = position;
      ${objBasis ? `mat3 sBm = mat3(modelViewMatrix);
      #ifdef USE_INSTANCING
        sBm = sBm * mat3(instanceMatrix);
      #endif
      vSB0 = normalize(sBm[0]); vSB1 = normalize(sBm[1]); vSB2 = normalize(sBm[2]);` : ''}` : `vec4 sWp = vec4(transformed, 1.0);
      #ifdef USE_INSTANCING
        sWp = instanceMatrix * sWp;
      #endif
      vSP = (modelMatrix * sWp).xyz;`}`);
    sh.fragmentShader = `#define SURF_Q ${Q}
      ${obj ? '#define SURF_OBJ 1' : ''}
      varying vec3 vSP;
      ${objBasis ? 'varying vec3 vSB0, vSB1, vSB2;' : ''}
      uniform float uSScale, uSAmp, uSBump, uSRough, uSRimP, uSStrata, uSVeinW, uSPanel, uSPulse, uTime;
      uniform vec3 uSTint, uSRim, uSVein;
      float sH(vec3 p){ p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
      float sN(vec3 x){ vec3 i = floor(x); vec3 f = fract(x); f = f * f * (3.0 - 2.0 * f);
        return mix(mix(mix(sH(i), sH(i + vec3(1.,0.,0.)), f.x), mix(sH(i + vec3(0.,1.,0.)), sH(i + vec3(1.,1.,0.)), f.x), f.y),
                   mix(mix(sH(i + vec3(0.,0.,1.)), sH(i + vec3(1.,0.,1.)), f.x), mix(sH(i + vec3(0.,1.,1.)), sH(i + vec3(1.,1.,1.)), f.x), f.y), f.z); }
      float sF(vec3 p){
        #if SURF_Q > 0
          return (sN(p) * 0.6 + sN(p * 2.13 + 1.7) * 0.28 + sN(p * 4.37 + 3.1) * 0.12);
        #else
          return sN(p);
        #endif
      }
      ` + sh.fragmentShader
      .replace('#include <color_fragment>', `#include <color_fragment>
        vec3 sp0 = vSP * uSScale;
        float sn = sF(sp0);
        float sMix = smoothstep(0.3, 0.75, sn);
        diffuseColor.rgb *= mix(vec3(1.0), uSTint, sMix) * (1.0 - uSAmp * 0.5 + uSAmp * sn);
        float sPan = 0.0;
        if (uSPanel > 0.0) {
          vec3 pg = abs(fract(vSP * uSPanel + 0.5) - 0.5);
          float seam = min(min(pg.x, pg.y), pg.z);
          sPan = 1.0 - smoothstep(0.0, 0.035, seam);
          diffuseColor.rgb *= 1.0 - sPan * 0.45;
        }
        if (uSStrata > 0.0) {
          float st = 0.5 + 0.5 * sin(vSP.y * uSStrata * 6.2831853 + sn * 5.0);
          diffuseColor.rgb *= 1.0 - 0.22 * smoothstep(0.72, 0.98, st) + 0.08 * smoothstep(0.2, 0.0, st);
        }`)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
        roughnessFactor = clamp(roughnessFactor + (sn - 0.5) * uSRough * 2.0 + sPan * 0.2, 0.04, 1.0);`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        #if SURF_Q > 1
        if (uSBump > 0.0) {
          // analytic (finite-difference) gradient of the height field: smooth per pixel, no 2x2-quad blocks on glossy
          // surfaces; both layers fade out by pixel footprint before they can alias (grazing floors, far rocks).
          float fpS = length(fwidth(sp0));
          float hiW = 0.35 * (1.0 - smoothstep(0.2, 0.55, fpS * 5.3));
          float loW = 1.0 - smoothstep(0.35, 0.9, fpS);
          const float sE = 0.07;
          vec3 hp = sp0 * 5.3 + 7.0;
          float h0 = sN(sp0) + sN(hp) * hiW;
          vec3 G = vec3(sN(sp0 + vec3(sE, 0.0, 0.0)) + sN(hp + vec3(sE * 5.3, 0.0, 0.0)) * hiW,
                        sN(sp0 + vec3(0.0, sE, 0.0)) + sN(hp + vec3(0.0, sE * 5.3, 0.0)) * hiW,
                        sN(sp0 + vec3(0.0, 0.0, sE)) + sN(hp + vec3(0.0, 0.0, sE * 5.3)) * hiW) - h0;
          G *= uSScale / sE * uSBump * loW;
          #ifdef SURF_OBJ
            vec3 Gv = vSB0 * G.x + vSB1 * G.y + vSB2 * G.z;
          #else
            vec3 Gv = mat3(viewMatrix) * G;
          #endif
          normal = normalize(normal - (Gv - normal * dot(Gv, normal)));
        }
        #elif SURF_Q > 0
        if (uSBump > 0.0) {
          // medium: derivative bump of the smooth layer only (cheap; fine layer would block-alias)
          float fpS = length(fwidth(sp0));
          vec3 spv = -vViewPosition; vec3 dpx = dFdx(spv), dpy = dFdy(spv);
          float bw = uSBump * (1.0 - smoothstep(0.3, 0.8, fpS));
          float dhx = dFdx(sn) * bw, dhy = dFdy(sn) * bw;
          vec3 r1 = cross(dpy, normal), r2 = cross(normal, dpx); float det = dot(dpx, r1);
          normal = normalize(abs(det) * normal - sign(det) * (dhx * r1 + dhy * r2));
        }
        #endif`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        float sFr = pow(1.0 - clamp(dot(normal, normalize(vViewPosition)), 0.0, 1.0), uSRimP);
        totalEmissiveRadiance += uSRim * sFr;
        if (uSVeinW > 0.0 && dot(uSVein, uSVein) > 0.0) {
          float vn = sN(sp0 * 0.55 + 11.0) * 0.7 + sn * 0.3;
          float vd = abs(vn - 0.5);
          float vein = 1.0 - smoothstep(uSVeinW * 0.4, uSVeinW, vd);
          totalEmissiveRadiance += uSVein * vein * (1.0 + uSPulse * sin(uTime * 2.0 + vSP.x * 0.3 + vSP.z * 0.2));
        }`);
  };
  mat.customProgramCacheKey = () => 'a3surf' + (obj ? 'o' : 'w') + Q;
  mat.needsUpdate = true;
  return mat;
}

// ───────────────────────────────────────────── kit ─────────────────────────────────────────────

function makeKit(scene, quality, seed, R) {
  const k = {
    scene, quality, R, T: { value: 0 }, rnd: mulberry(seed), updaters: [], textures: [], fogDen: 0,
    shadows: quality === 'high',
  };
  k.q = (l, m, h) => (quality === 'low' ? l : quality === 'medium' ? m : h);
  k.r = (a, b) => a + (b - a) * k.rnd();
  k.ri = (a, b) => Math.floor(k.r(a, b + 1));
  k.pick = (arr) => arr[Math.floor(k.rnd() * arr.length) % arr.length];
  k.tex = (t) => { if (t) k.textures.push(t); return t; };
  k.mesh = (geo, mat, o = {}) => {
    const m = new THREE.Mesh(geo, mat);
    if (o.pos) m.position.set(o.pos[0], o.pos[1], o.pos[2]);
    if (o.rot) m.rotation.set(o.rot[0], o.rot[1], o.rot[2]);
    if (o.scale != null) typeof o.scale === 'number' ? m.scale.setScalar(o.scale) : m.scale.set(o.scale[0], o.scale[1], o.scale[2]);
    m.castShadow = !!o.cast && k.shadows;
    m.receiveShadow = !!o.receive && k.shadows;
    if (o.order != null) m.renderOrder = o.order;
    if (o.noCull) m.frustumCulled = false;
    if (o.name) m.name = o.name;
    (o.parent || scene).add(m);
    return m;
  };
  // InstancedMesh: fill(i, dummy) sets dummy transform and may return a colour.
  k.inst = (geo, mat, n, fill, o = {}) => {
    n = Math.max(1, n | 0);
    const im = new THREE.InstancedMesh(geo, mat, n);
    for (let i = 0; i < n; i++) {
      _d.position.set(0, 0, 0); _d.rotation.set(0, 0, 0); _d.scale.set(1, 1, 1);
      const c = fill(i, _d);
      _d.updateMatrix();
      im.setMatrixAt(i, _d.matrix);
      if (typeof c === 'string' || typeof c === 'number' || (c && c.isColor)) im.setColorAt(i, _c.set(c));
    }
    im.instanceMatrix.needsUpdate = true;
    if (im.instanceColor) im.instanceColor.needsUpdate = true;
    im.castShadow = !!o.cast && k.shadows;
    im.receiveShadow = !!o.receive && k.shadows;
    if (o.dynamic) { im.frustumCulled = false; im.instanceMatrix.setUsage(THREE.DynamicDrawUsage); }
    else im.computeBoundingSphere();
    if (o.name) im.name = o.name;
    if (o.order != null) im.renderOrder = o.order;
    (o.parent || scene).add(im);
    return im;
  };
  k.on = (fn) => k.updaters.push(fn);
  k.fog = (color, density) => { scene.fog = new THREE.FogExp2(color, density); k.fogDen = density; };
  return k;
}

const ringXZ = (r, a) => [Math.sin(a) * r, Math.cos(a) * r];
// Unit vector from azimuth (0 = +Z, toward where the gameplay camera looks) and elevation, both in degrees.
function dirAE(azDeg, elDeg) {
  const a = (azDeg * Math.PI) / 180, e = (elDeg * Math.PI) / 180;
  return new THREE.Vector3(Math.sin(a) * Math.cos(e), Math.sin(e), Math.cos(a) * Math.cos(e));
}

// ───────────────────────────────────────────── geometry utilities ─────────────────────────────────────────────

// Bakes [{geo, pos, rot, scale, color, id}] into one non-indexed geometry with position, normal, color (and uv when
// every part has one; aId float when any part sets id). Source geometries are disposed.
function mergeGeos(parts) {
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), p = new THREE.Vector3(), s = new THREE.Vector3();
  const srcs = new Set();
  const list = parts.map((part) => {
    srcs.add(part.geo);
    const g = part.geo.index ? part.geo.toNonIndexed() : part.geo.clone();
    const r = part.rot || [0, 0, 0];
    e.set(r[0], r[1], r[2], r[3] || 'XYZ'); q.setFromEuler(e);
    const ps = part.pos || [0, 0, 0]; p.set(ps[0], ps[1], ps[2]);
    const sc = part.scale ?? 1; typeof sc === 'number' ? s.setScalar(sc) : s.set(sc[0], sc[1], sc[2]);
    m.compose(p, q, s); g.applyMatrix4(m);
    return { g, color: part.color, id: part.id };
  });
  let n = 0; for (const it of list) n += it.g.attributes.position.count;
  const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), cl = new Float32Array(n * 3);
  const allUv = list.every((it) => it.g.attributes.uv), anyId = list.some((it) => it.id != null);
  const uv = allUv ? new Float32Array(n * 2) : null, ids = anyId ? new Float32Array(n) : null;
  let o = 0;
  for (const it of list) {
    const c = it.g.attributes.position.count;
    pos.set(it.g.attributes.position.array.subarray(0, c * 3), o * 3);
    if (it.g.attributes.normal) nor.set(it.g.attributes.normal.array.subarray(0, c * 3), o * 3);
    if (uv) uv.set(it.g.attributes.uv.array.subarray(0, c * 2), o * 2);
    _c.set(it.color ?? '#ffffff');
    for (let i = 0; i < c; i++) { cl[(o + i) * 3] = _c.r; cl[(o + i) * 3 + 1] = _c.g; cl[(o + i) * 3 + 2] = _c.b; if (ids) ids[o + i] = it.id ?? 0; }
    o += c;
    it.g.dispose();
  }
  for (const g of srcs) g.dispose();
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  out.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  out.setAttribute('color', new THREE.BufferAttribute(cl, 3));
  if (uv) out.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  if (ids) out.setAttribute('aId', new THREE.BufferAttribute(ids, 1));
  out.computeBoundingSphere();
  return out;
}

// Deterministic, crack-free lumpy rock: displacement depends only on vertex position.
function rockGeo(detail = 1, amp = 0.28, sx = 1, sy = 1, sz = 1, ph = 0) {
  const g = new THREE.IcosahedronGeometry(1, detail);
  const a = g.attributes.position;
  for (let i = 0; i < a.count; i++) {
    const x = a.getX(i), y = a.getY(i), z = a.getZ(i);
    const n = Math.sin(x * 3.1 + ph) * Math.cos(y * 2.7 - ph) + Math.sin(z * 3.7 + x * 1.3 + ph * 2) * 0.6 + Math.sin((x + y + z) * 5.3) * 0.25;
    const f = 1 + amp * n * 0.5;
    a.setXYZ(i, x * f * sx, y * f * sy, z * f * sz);
  }
  return smoothNormals(g);
}

// Inverted rock cone hanging under a floating platform (position-based jitter → no seams).
function undersideGeo(k, GR, depth, segs) {
  const g = new THREE.ConeGeometry(GR, depth, segs, 4, true);
  g.rotateX(Math.PI); g.translate(0, -depth / 2, 0);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    if (y < -0.5) {
      const a = Math.atan2(x, z), f = 0.82 + 0.18 * Math.sin(a * 5 + y * 0.3) + 0.1 * Math.sin(a * 13 - y * 0.7);
      p.setXYZ(i, x * f, y * (0.9 + 0.1 * Math.cos(a * 7)), z * f);
    }
  }
  g.computeVertexNormals();
  return g;
}

// ───────────────────────────────────────────── shared pieces ─────────────────────────────────────────────

// Gradient + nebula + stars + sun sky dome. s.decl / s.pre (may bend `d`) / s.post (may add to `c`) inject GLSL.
function makeSky(k, s) {
  const u = {
    uTop: { value: col(s.top) }, uHor: { value: col(s.horizon) }, uBot: { value: col(s.bottom ?? s.horizon) },
    uExp: { value: s.exp ?? 0.6 }, uStars: { value: s.stars ?? 0 }, uStarScale: { value: s.starScale ?? 170 },
    uNebA: { value: col(s.nebA ?? '#000000') }, uNebB: { value: col(s.nebB ?? '#000000') }, uNeb: { value: s.neb ?? 0 },
    uNebScale: { value: s.nebScale ?? 2.6 }, uBelow: { value: s.below ?? 0.35 },
    uSunDir: { value: new THREE.Vector3(...(s.sunDir ?? [0, 1, 0])).normalize() }, uSunCol: { value: col(s.sunColor ?? '#000000') },
    uSunSize: { value: s.sunSize ?? 0.002 }, uGlow: { value: s.sunGlow ?? 0.3 },
    ...(s.uniforms || {}),
  };
  const mat = shaderMat(k, {
    uniforms: u, depthWrite: false, side: THREE.BackSide,
    vertex: /* glsl */`varying vec3 vDir;
      void main(){ vDir = position; vec4 p = projectionMatrix * modelViewMatrix * vec4(position, 1.0); gl_Position = p; gl_Position.z = p.w * 0.99999; }`,
    fragment: /* glsl */`
      uniform vec3 uTop, uHor, uBot, uNebA, uNebB, uSunCol, uSunDir;
      uniform float uExp, uStars, uStarScale, uNeb, uNebScale, uBelow, uSunSize, uGlow, uTime;
      ${s.decl || ''}
      varying vec3 vDir;
      ${GLSL_NOISE}
      // one star layer: cells of size 1/sc on the sky, density dens, core radius sz (cell units); spikes > 0 adds glow + cross
      vec3 starL(vec3 d, float sc, float dens, float sz, float seed, float spikes){
        vec3 sp = d * sc + seed; vec3 cell = floor(sp);
        float r = h31(cell);
        if (r < 1.0 - dens) return vec3(0.0);
        float rk = (r - (1.0 - dens)) / max(dens, 1e-4);
        vec3 off = vec3(h31(cell + 11.1), h31(cell + 23.7), h31(cell + 37.3)) - 0.5;
        vec3 f = fract(sp) - 0.5 - off * mix(0.6, 0.25, spikes);
        float dist = length(f);
        float tw = 0.6 + 0.4 * sin(uTime * (1.0 + r * 3.0) + r * 60.0);
        float tcol = fract(r * 7.0);
        vec3 tc = tcol < 0.3 ? vec3(1.0, 0.78, 0.6) : tcol < 0.75 ? vec3(0.92, 0.95, 1.0) : vec3(0.65, 0.78, 1.0);
        float s = smoothstep(sz, 0.0, dist) * (0.3 + rk * rk * 1.5);
        if (spikes > 0.0) {
          vec3 t1 = normalize(cross(d, vec3(0.0, 1.0, 0.0001))); vec3 t2 = cross(d, t1);
          float fx = abs(dot(f, t1)), fy = abs(dot(f, t2));
          float sp4 = (exp(-fx * 90.0) * exp(-fy * 9.0) + exp(-fy * 90.0) * exp(-fx * 9.0)) * smoothstep(0.48, 0.1, dist);
          s += (exp(-dist * 22.0) * 0.35 + sp4 * 0.55) * (0.4 + rk);
        }
        return tc * s * tw;
      }
      void main(){
        vec3 d = normalize(vDir);
        ${s.pre || ''}
        float h = d.y;
        vec3 c = h > 0.0 ? mix(uHor, uTop, pow(clamp(h, 0.0, 1.0), uExp)) : mix(uHor, uBot, pow(clamp(-h * 3.0, 0.0, 1.0), 0.6));
        float up = mix(uBelow, 1.0, smoothstep(-0.12, 0.25, h));
        float dust = 0.0;
        if (uNeb > 0.0) {
          float n = fbm3(d * uNebScale + vec3(uTime * 0.004, 0.0, 0.0));
          float n2 = fbm3(d * uNebScale * 1.9 + 3.1);
          float m = smoothstep(0.42, 0.86, n) * uNeb;
          vec3 nc = mix(uNebA, uNebB, clamp(n2 * 1.5 - 0.25, 0.0, 1.0));
          #if QL > 0
            float n3 = fbm3(d * uNebScale * 4.3 + vec3(7.0, uTime * 0.006, 2.0));
            float fil = pow(1.0 - abs(n3 * 2.0 - 1.0), 5.0);
            dust = smoothstep(0.52, 0.74, fbm3(d * uNebScale * 2.6 + 11.0)) * smoothstep(0.25, 0.6, n) * min(uNeb, 1.0);
            m *= 1.0 - dust * 0.75;
            c += nc * m * up * (0.65 + 0.9 * fil);
            c += mix(nc, vec3(1.0), 0.4) * fil * smoothstep(0.48, 0.8, n) * 0.4 * uNeb * up * (1.0 - dust);
            c += nc * smoothstep(0.2, 0.7, n) * 0.06 * uNeb * up;
          #else
            c += nc * m * up;
          #endif
        }
        if (uStars > 0.0) {
          vec3 sc = starL(d, uStarScale, uStars, 0.13, 0.0, 0.0);
          #if QL > 0
            sc += starL(d, uStarScale * 0.42, uStars * 0.8, 0.15, 5.3, 0.0) * 1.4;
          #endif
          sc += starL(d, uStarScale * 0.13, uStars * 0.55, 0.06, 17.7, 1.0) * 2.2;
          c += sc * up * (1.0 - dust * 0.85);
        }
        float sd = dot(d, normalize(uSunDir));
        c += uSunCol * (smoothstep(1.0 - uSunSize, 1.0 - uSunSize * 0.5, sd) + pow(max(sd, 0.0), 24.0) * uGlow);
        ${s.post || ''}
        gl_FragColor = vec4(c, 1.0);
        #include <colorspace_fragment>
      }`,
  });
  const sky = k.mesh(new THREE.SphereGeometry(500, 32, 20), mat, { order: -1000, noCull: true, name: 'sky' });
  return sky;
}

function makeLights(k, L) {
  const { scene, R } = k;
  const hemi = new THREE.HemisphereLight(L.hemi[0], L.hemi[1], L.hemi[2]);
  scene.add(hemi);
  const key = new THREE.DirectionalLight(L.key[0], L.key[1]);
  key.position.set(...L.key[2]).normalize().multiplyScalar(60);
  key.target.position.set(0, 0, 0);
  scene.add(key, key.target);
  if (k.shadows) {
    key.castShadow = true;
    const sc = key.shadow.camera, e = R + 6;
    sc.left = -e; sc.right = e; sc.top = e; sc.bottom = -e; sc.near = 1; sc.far = 140;
    sc.updateProjectionMatrix();
    key.shadow.mapSize.set(2048, 2048);
    // grazing key light over wide flat floors: enough slope bias to kill acne stripes (PCF kernel widens the need)
    key.shadow.bias = -0.0008;
    key.shadow.normalBias = 0.06;
  }
  const rim = new THREE.DirectionalLight(L.rim[0], L.rim[1]);
  rim.position.set(...L.rim[2]).normalize().multiplyScalar(50);
  scene.add(rim);
  return { hemi, key, rim };
}

// Ground disc with a canvas texture that maps 1:1 to world XZ (canvas x→world x, canvas y→world z).
function makeGround(k, cfg) {
  const GR = cfg.GR;
  const S = k.q(512, 1024, 2048);
  let map = null, emi = null;
  if (cfg.base) map = k.tex(canvasTex(S, S, (g) => cfg.base(drawCtx(g, S, GR, k))));
  if (cfg.glow) emi = k.tex(canvasTex(S, S, (g) => { g.fillStyle = '#000'; g.fillRect(0, 0, S, S); cfg.glow(drawCtx(g, S, GR, k)); }));
  const mat = std(map ? '#ffffff' : cfg.color, {
    rough: cfg.rough ?? 0.85, metal: cfg.metal ?? 0.05, map, emissiveMap: emi,
    emissive: emi ? '#ffffff' : (cfg.emissive ?? '#000000'), ei: cfg.ei ?? 1,
  });
  if (cfg.nrm) tileNormals(k, mat, cfg.nrm, 2 * GR);
  // shadow-receiving floor (high) is split into rings: a plain fan of 28 m slivers interpolates the shadow coordinate
  // badly and shows scan-line stripes; same uv layout as CircleGeometry.
  const g = k.shadows ? new THREE.RingGeometry(0, GR, 96, 10) : new THREE.CircleGeometry(GR, k.q(48, 72, 96));
  g.rotateX(-Math.PI / 2);
  return k.mesh(g, mat, { receive: true, name: 'ground' });
}

// Mip-mapped tiling normal map (textures.js ground kinds) on a planar-UV surface whose uv 0..1 spans `span` metres.
// medium+ only (low keeps one texture fetch). nrm = { kind, scale (normalScale), tile (metres per repeat) }.
function tileNormals(k, mat, nrm, span) {
  if (k.quality === 'low') return mat;
  const tile = nrm.tile ?? (TEXTURE_INFO[nrm.kind]?.tile || 2);
  const maps = getGroundMaps(nrm.kind, { quality: k.quality === 'high' ? 'high' : 'medium', repeat: span / tile });
  if (!maps || !maps.normalMap) return mat;
  mat.normalMap = k.tex(maps.normalMap);
  mat.normalScale.set(nrm.scale ?? 0.5, nrm.scale ?? 0.5);
  if (nrm.rough && maps.roughnessMap) mat.roughnessMap = k.tex(maps.roughnessMap);
  for (const t of [maps.map, nrm.rough ? null : maps.roughnessMap]) if (t && t !== mat.normalMap) t.dispose?.();
  mat.needsUpdate = true;
  return mat;
}

function drawCtx(g, S, GR, k) {
  const sc = S / (2 * GR);
  return { g, S, GR, R: k.R, rnd: k.rnd, k: sc, c: S / 2, X: (x) => S / 2 + x * sc, m: (v) => v * sc };
}

// canvas drawing utilities ---------------------------------------------------------------
function fillBase(D, color) { D.g.fillStyle = color; D.g.fillRect(0, 0, D.S, D.S); }
function speckle(D, n, colors, sMin, sMax, aMin = 0.04, aMax = 0.22) {
  const { g, S, rnd } = D;
  for (let i = 0; i < n; i++) {
    g.globalAlpha = aMin + (aMax - aMin) * rnd();
    g.fillStyle = colors[(rnd() * colors.length) | 0];
    const s = sMin + (sMax - sMin) * rnd();
    g.fillRect(rnd() * S, rnd() * S, s, s);
  }
  g.globalAlpha = 1;
}
function blotches(D, n, colors, rMinM, rMaxM, alpha) {
  const { g, S, rnd } = D;
  for (let i = 0; i < n; i++) {
    const x = rnd() * S, y = rnd() * S, r = D.m(rMinM + (rMaxM - rMinM) * rnd());
    const gr = g.createRadialGradient(x, y, 0, x, y, r);
    const c = colors[(rnd() * colors.length) | 0];
    gr.addColorStop(0, c); gr.addColorStop(1, 'rgba(0,0,0,0)');
    g.globalAlpha = alpha * (0.5 + 0.5 * rnd());
    g.fillStyle = gr; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill();
  }
  g.globalAlpha = 1;
}
function circleLine(D, rM, wM, color, dash = null) {
  const { g } = D;
  g.strokeStyle = color; g.lineWidth = Math.max(1, D.m(wM));
  if (g.setLineDash) g.setLineDash(dash ? dash.map((v) => D.m(v)) : []);
  g.beginPath(); g.arc(D.c, D.c, D.m(rM), 0, TAU); g.stroke();
  if (g.setLineDash) g.setLineDash([]);
}
function radialTicks(D, n, r0, r1, wM, color, off = 0) {
  const { g } = D;
  g.strokeStyle = color; g.lineWidth = Math.max(1, D.m(wM));
  g.beginPath();
  for (let i = 0; i < n; i++) {
    const a = off + (i / n) * TAU, s = Math.sin(a), c = Math.cos(a);
    g.moveTo(D.X(s * r0), D.X(c * r0)); g.lineTo(D.X(s * r1), D.X(c * r1));
  }
  g.stroke();
}
function hexGrid(D, sizeM, wM, color) {
  const { g, S } = D, s = D.m(sizeM), h = s * Math.sqrt(3);
  g.strokeStyle = color; g.lineWidth = Math.max(1, D.m(wM));
  g.beginPath();
  for (let row = -1; row * h * 0.5 < S + h; row++) {
    for (let colI = -1; colI * s * 3 < S + s * 3; colI++) {
      const cx = colI * s * 3 + (row & 1 ? s * 1.5 : 0), cy = row * h * 0.5;
      for (let i = 0; i <= 6; i++) {
        const a = (i / 6) * TAU, x = cx + Math.cos(a) * s, y = cy + Math.sin(a) * s;
        i ? g.lineTo(x, y) : g.moveTo(x, y);
      }
    }
  }
  g.stroke();
}
function crack(D, x, y, ang, len, w, depth) {
  const { g, rnd } = D;
  let px = x, py = y;
  const steps = 6 + ((rnd() * 6) | 0), seg = len / steps;
  g.lineWidth = w; g.beginPath(); g.moveTo(px, py);
  for (let i = 0; i < steps; i++) {
    ang += (rnd() - 0.5) * 0.9;
    px += Math.cos(ang) * seg; py += Math.sin(ang) * seg;
    g.lineTo(px, py);
    if (depth > 0 && rnd() < 0.22) {
      g.stroke();
      crack(D, px, py, ang + (rnd() < 0.5 ? -1 : 1) * (0.6 + rnd() * 0.6), len * 0.5, w * 0.6, depth - 1);
      g.lineWidth = w; g.beginPath(); g.moveTo(px, py);
    }
  }
  g.stroke();
}
function cracks(D, n, color, wM, lenM, depth = 2, glow = 0) {
  const { g, S, rnd } = D;
  g.strokeStyle = color; g.lineCap = 'round'; g.lineJoin = 'round';
  if (glow) { g.shadowColor = color; g.shadowBlur = glow; }
  for (let i = 0; i < n; i++) crack(D, rnd() * S, rnd() * S, rnd() * TAU, D.m(lenM * (0.5 + rnd())), Math.max(1, D.m(wM)), depth);
  g.shadowBlur = 0;
}
function glowOn(D, color, blur) { D.g.shadowColor = color; D.g.shadowBlur = blur; }
function glowOff(D) { D.g.shadowBlur = 0; }
function starPoly(D, n, rOut, rIn, wM, color, rot = 0) {
  const { g } = D;
  g.strokeStyle = color; g.lineWidth = Math.max(1, D.m(wM));
  g.beginPath();
  for (let i = 0; i <= n * 2; i++) {
    const a = rot + (i / (n * 2)) * TAU, r = i % 2 ? rIn : rOut;
    const x = D.X(Math.sin(a) * r), y = D.X(Math.cos(a) * r);
    i ? g.lineTo(x, y) : g.moveTo(x, y);
  }
  g.stroke();
}
function glyphRing(D, r, n, sizeM, color, wM) {
  const { g, rnd } = D;
  g.strokeStyle = color; g.lineWidth = Math.max(1, D.m(wM));
  for (let i = 0; i < n; i++) {
    const a = (i / n) * TAU, cx = D.X(Math.sin(a) * r), cy = D.X(Math.cos(a) * r), s = D.m(sizeM);
    g.save(); g.translate(cx, cy); g.rotate(-a);
    g.beginPath();
    const strokes = 2 + ((rnd() * 3) | 0);
    for (let j = 0; j < strokes; j++) {
      const x0 = (rnd() - 0.5) * s, y0 = (rnd() - 0.5) * s, x1 = (rnd() - 0.5) * s, y1 = (rnd() - 0.5) * s;
      g.moveTo(x0, y0); g.lineTo(x1, y1);
    }
    if (rnd() < 0.5) { g.moveTo(s * 0.3, 0); g.arc(0, 0, s * 0.3, 0, TAU); }
    g.stroke(); g.restore();
  }
}
// Random constellation: dots joined by thin lines.
function constellations(D, n, color, rMax) {
  const { g, rnd } = D;
  g.strokeStyle = color; g.fillStyle = color; g.lineWidth = Math.max(1, D.m(0.05));
  for (let i = 0; i < n; i++) {
    const a = rnd() * TAU, r = rMax * Math.sqrt(rnd());
    let x = Math.sin(a) * r, z = Math.cos(a) * r;
    const pts = 3 + ((rnd() * 4) | 0);
    g.beginPath(); g.moveTo(D.X(x), D.X(z));
    const dots = [[x, z]];
    for (let j = 0; j < pts; j++) { x += (rnd() - 0.5) * 4; z += (rnd() - 0.5) * 4; g.lineTo(D.X(x), D.X(z)); dots.push([x, z]); }
    g.stroke();
    for (const [dx, dz] of dots) { g.beginPath(); g.arc(D.X(dx), D.X(dz), D.m(0.12 + rnd() * 0.1), 0, TAU); g.fill(); }
  }
}

// Visual boundary: glowing torus at R + markers + soft additive fence fading upwards (optionally a custom fence body).
function makeEdge(k, color, { wall = true, height = 2.2, y = 0.03, markers = true, wallBody = null, op = 0.45 } = {}) {
  const R = k.R;
  const ring = k.mesh(new THREE.TorusGeometry(R, 0.06, 6, k.q(64, 96, 128)), basic(color), { rot: [Math.PI / 2, 0, 0], pos: [0, y + 0.02, 0], name: 'edgeRing' });
  if (markers) {
    const n = k.q(24, 40, 56);
    k.inst(new THREE.BoxGeometry(0.5, 0.04, 0.16), basic(color, { opacity: 0.8 }), n, (i, d) => {
      const a = (i / n) * TAU, [x, z] = ringXZ(R - 0.45, a);
      d.position.set(x, y + 0.01, z); d.rotation.y = a + Math.PI / 2;
    });
  }
  let wallMesh = null;
  if (wall) {
    const g = new THREE.CylinderGeometry(R, R, height, k.q(48, 72, 96), 1, true);
    g.translate(0, height / 2, 0);
    const m = shaderMat(k, {
      uniforms: { uColor: { value: col(color) }, uOp: { value: op } }, additive: true, side: THREE.DoubleSide,
      vertex: /* glsl */`varying vec2 vUv; varying vec3 vWN; varying vec3 vWP;
        void main(){ vUv = uv; vec4 w = modelMatrix * vec4(position, 1.0); vWP = w.xyz; vWN = mat3(modelMatrix) * normal; gl_Position = projectionMatrix * viewMatrix * w; }`,
      fragment: /* glsl */`uniform vec3 uColor; uniform float uTime; uniform float uOp; varying vec2 vUv; varying vec3 vWN; varying vec3 vWP;
        ${GLSL_NOISE}
        void main(){
          // force-field curtain: faint face-on (never hides the fight), bright where seen edge-on; anti-aliased filaments
          float fall = pow(1.0 - vUv.y, 2.2);
          vec3 V = normalize(cameraPosition - vWP);
          float eo = 1.0 - abs(dot(normalize(vWN), V));
          float fres = 0.22 + 0.78 * eo * eo;
          float u = vUv.x * 220.0 + sin(vUv.y * 4.0 + uTime * 0.5 + vUv.x * 6.2831853 * 6.0) * 0.35;
          float fw = fwidth(u);
          float du = abs(fract(u) - 0.5) * 2.0;
          float line = 1.0 - smoothstep(0.1, 0.1 + fw * 2.0 + 1e-3, du);
          line = mix(line, 0.12, smoothstep(0.2, 0.6, fw));
          float band = pow(0.5 + 0.5 * sin(vUv.y * 16.0 - uTime * 2.0 + vUv.x * 6.2831853 * 3.0), 10.0) * fall;
          float flow = 1.0;
          #if QL > 0
            flow = 0.45 + 1.1 * fbm3(vec3(vWP.x * 0.5, vUv.y * 2.5 - uTime * 0.35, vWP.z * 0.5));
          #endif
          float base = exp(-vUv.y * 24.0);
          float pulse = 0.75 + 0.25 * sin(uTime * 1.6 + vUv.x * 6.2831853 * 3.0);
          vec3 c = uColor;
          ${wallBody || ''}
          float a = (fall * flow * (0.3 + 0.7 * line) * 0.8 + band * 0.55 + base * 1.1) * fres * pulse * uOp;
          gl_FragColor = vec4(c, a);
          #include <colorspace_fragment>
        }`,
    });
    wallMesh = k.mesh(g, m, { order: 5, name: 'edgeWall' });
  }
  return { ring, wallMesh };
}

// GPU-animated particles in a wrapping box (no per-frame CPU work).
function particles(k, o) {
  const n = Math.max(1, o.count | 0);
  const [hx, hy, hz] = o.half;
  const pos = new Float32Array(n * 3), seed = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    pos[i * 3] = k.r(-hx, hx); pos[i * 3 + 1] = k.r(0, hy * 2); pos[i * 3 + 2] = k.r(-hz, hz);
    seed[i] = k.rnd();
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('aSeed', new THREE.BufferAttribute(seed, 1));
  const m = shaderMat(k, {
    uniforms: {
      uHalf: { value: new THREE.Vector3(hx, hy, hz) }, uVel: { value: new THREE.Vector3(...(o.vel ?? [0, 0.5, 0])) },
      uSway: { value: o.sway ?? 0.3 }, uSize: { value: o.size ?? 0.15 }, uColor: { value: col(o.color ?? '#ffffff') },
      uColor2: { value: col(o.color2 ?? o.color ?? '#ffffff') }, uOp: { value: o.opacity ?? 1 },
    },
    additive: o.additive !== false, transparent: true, depthWrite: false,
    vertex: /* glsl */`attribute float aSeed; uniform vec3 uHalf; uniform vec3 uVel; uniform float uSway; uniform float uSize; uniform float uTime;
      varying float vA; varying float vS;
      void main(){
        float tt = uTime + aSeed * 37.0;
        vec3 p = position + uVel * tt;
        p.x = mod(p.x + uHalf.x, 2.0 * uHalf.x) - uHalf.x;
        p.y = mod(p.y, 2.0 * uHalf.y);
        p.z = mod(p.z + uHalf.z, 2.0 * uHalf.z) - uHalf.z;
        float fy = p.y / (2.0 * uHalf.y);
        p.x += sin(tt * 0.7 + aSeed * 6.28) * uSway;
        p.z += cos(tt * 0.6 + aSeed * 4.0) * uSway;
        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        gl_PointSize = uSize * (0.6 + 0.8 * fract(aSeed * 13.7)) * 600.0 / max(-mv.z, 0.5);
        gl_Position = projectionMatrix * mv;
        vA = smoothstep(0.0, 0.12, fy) * smoothstep(1.0, 0.82, fy) * (0.65 + 0.35 * sin(uTime * 3.0 + aSeed * 20.0));
        vS = aSeed;
      }`,
    fragment: /* glsl */`uniform vec3 uColor; uniform vec3 uColor2; uniform float uOp; varying float vA; varying float vS;
      void main(){
        float d = length(gl_PointCoord - 0.5);
        float a = smoothstep(0.5, 0.0, d);
        gl_FragColor = vec4(mix(uColor, uColor2, vS), a * a * vA * uOp);
        #include <colorspace_fragment>
      }`,
  });
  const p = new THREE.Points(g, m);
  p.position.set(o.center?.[0] ?? 0, o.y0 ?? 0, o.center?.[2] ?? 0);
  p.frustumCulled = false;
  p.renderOrder = 10;
  p.name = o.name || 'particles';
  k.scene.add(p);
  return p;
}

// Additive procedural decal over the ground disc. `body` writes vec3 c using vP (world xz), uTime, noise helpers.
function groundOverlay(k, radius, body, { uniforms = {}, decl = '', y = 0.02, opacity = 1, inner = 0 } = {}) {
  const g = inner > 0 ? new THREE.RingGeometry(inner, radius, k.q(48, 72, 96), 1) : new THREE.CircleGeometry(radius, k.q(48, 72, 96));
  g.rotateX(-Math.PI / 2);
  const m = shaderMat(k, {
    uniforms: { uOp: { value: opacity }, uFogDen: { value: k.fogDen }, ...uniforms }, additive: true,
    vertex: /* glsl */`varying vec2 vP; varying vec3 vW; varying float vDepth;
      void main(){ vP = position.xz; vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; vec4 mv = viewMatrix * w; vDepth = -mv.z; gl_Position = projectionMatrix * mv; }`,
    fragment: /* glsl */`uniform float uTime; uniform float uOp; uniform float uFogDen; varying vec2 vP; varying vec3 vW; varying float vDepth;
      ${GLSL_NOISE}
      ${decl}
      void main(){
        vec3 c = vec3(0.0);
        ${body}
        float fd = uFogDen * vDepth;
        gl_FragColor = vec4(max(c, vec3(0.0)) * exp(-fd * fd) * uOp, 1.0);
        #include <colorspace_fragment>
      }`,
  });
  m.polygonOffset = true; m.polygonOffsetFactor = -2; m.polygonOffsetUnits = -2;
  return k.mesh(g, m, { pos: [0, y, 0], order: 2, name: 'groundFx' });
}

// GPU camera-facing quads (fire / smoke / distant explosions / glows), one draw call per set, zero CPU per frame.
// place(i) → {x,y,z,s, seed?, speed?, rise?}. Life cycle per quad: fract(uTime*speed + seed*7.31).
const BB_FRAG = {
  fire: /* glsl */`
    vec2 p = vUv;
    float n = fbm3(vec3(p.x * 3.0, p.y * 2.5 - uTime * 2.4, vSeed * 13.0));
    float dx = abs(p.x - 0.5) * 2.0;
    float shape = (1.0 - p.y) * (1.0 - dx * dx * (1.3 + p.y * 2.2)) - (1.0 - n) * 0.6 * p.y - p.y * 0.2;
    float a = smoothstep(0.0, 0.3, shape) * smoothstep(0.0, 0.1, p.y + 0.03);
    vec3 c = mix(uColor2, uColor, smoothstep(0.05, 0.55, shape));
    c += vec3(1.0, 0.95, 0.8) * smoothstep(0.45, 0.8, shape);
    float flick = 0.8 + 0.2 * sin(uTime * 13.0 + vSeed * 50.0);
    gl_FragColor = vec4(c * a * flick * vFog * uOp * 1.5, 1.0);`,
  smoke: /* glsl */`
    vec2 p = vUv - 0.5; float r = length(p) * 2.0;
    float n = fbm3(vec3(vUv * 3.0 + vSeed * 9.0, uTime * 0.12 + vSeed * 3.0));
    float a = smoothstep(1.0, 0.15, r + (n - 0.5) * 0.7);
    a *= smoothstep(0.0, 0.15, vLife) * (1.0 - vLife);
    vec3 c = mix(uColor, uColor2, vLife) * (0.65 + 0.7 * n);
    c = mix(uFogCol, c, vFog);
    gl_FragColor = vec4(c, a * uOp);`,
  boom: /* glsl */`
    vec2 p = vUv - 0.5; float r = length(p) * 2.0;
    float t = clamp(vLife / 0.3, 0.0, 1.0);
    float act = step(vLife, 0.3);
    float n = fbm3(vec3(p * 4.0, vSeed * 7.0 + t * 2.0));
    float ball = smoothstep(t * 0.9 + 0.2, t * 0.5, r + (n - 0.5) * 0.45);
    float core = smoothstep(0.55, 0.0, r) * (1.0 - t);
    vec3 c = mix(uColor2, uColor, core) * ball * (1.0 - t * t) * 2.0 + vec3(1.0, 0.92, 0.75) * core * core * (1.0 - t) * 2.5;
    float ring = smoothstep(0.06, 0.0, abs(r - t * 1.05)) * (1.0 - t) * 0.8;
    c += uColor * ring;
    gl_FragColor = vec4(c * act * vFog * uOp, 1.0);`,
  nebula: /* glsl */`
    vec2 p = vUv - 0.5; float r = length(p) * 2.0;
    float n = fbm3(vec3(vUv * 2.1 + vSeed * 9.0, uTime * 0.008 + vSeed * 3.0));
    float n2 = fbm3(vec3(vUv * 5.2 - vSeed * 4.0, uTime * 0.012 + 1.0));
    float body = smoothstep(0.36, 0.86, n * 0.78 + n2 * 0.38) * smoothstep(1.0, 0.15, r);
    float fil = pow(1.0 - abs(n2 * 2.0 - 1.0), 6.0) * smoothstep(1.0, 0.35, r);
    vec3 c = mix(uColor, uColor2, smoothstep(0.2, 0.8, fract(vSeed * 3.7) * 0.6 + n * 0.5));
    c = c * body * (0.75 + fil * 1.4) + mix(c, vec3(1.0), 0.5) * fil * body * 0.5;
    gl_FragColor = vec4(c * vFog * uOp, 1.0);`,
  glow: /* glsl */`
    vec2 p = vUv - 0.5; float r = length(p) * 2.0;
    float a = pow(smoothstep(1.0, 0.0, r), 2.2);
    float tw = 0.7 + 0.3 * sin(uTime * 2.0 + vSeed * 40.0);
    vec3 c = mix(uColor2, uColor, smoothstep(0.8, 0.0, r)) * a * tw;
    c += vec3(1.0) * smoothstep(0.12, 0.0, r) * tw;
    gl_FragColor = vec4(c * vFog * uOp, 1.0);`,
};
function billboards(k, o) {
  const n = Math.max(1, o.count | 0);
  const plane = new THREE.PlaneGeometry(1, 1);
  const g = new THREE.InstancedBufferGeometry();
  g.index = plane.index;
  g.setAttribute('position', plane.attributes.position);
  g.setAttribute('uv', plane.attributes.uv);
  const aBase = new Float32Array(n * 3), aP = new Float32Array(n * 4);
  for (let i = 0; i < n; i++) {
    const p = o.place(i);
    aBase[i * 3] = p.x; aBase[i * 3 + 1] = p.y; aBase[i * 3 + 2] = p.z;
    aP[i * 4] = p.s; aP[i * 4 + 1] = p.seed ?? k.rnd(); aP[i * 4 + 2] = p.speed ?? o.speed ?? 0; aP[i * 4 + 3] = p.rise ?? o.rise ?? 0;
  }
  g.setAttribute('aBase', new THREE.InstancedBufferAttribute(aBase, 3));
  g.setAttribute('aP', new THREE.InstancedBufferAttribute(aP, 4));
  g.instanceCount = n;
  const kind = o.kind || 'glow';
  const additive = kind !== 'smoke';
  const m = shaderMat(k, {
    additive, transparent: true, depthWrite: false, side: THREE.DoubleSide,
    uniforms: {
      uColor: { value: col(o.color ?? '#ffffff') }, uColor2: { value: col(o.color2 ?? o.color ?? '#ffffff') }, uOp: { value: o.opacity ?? 1 },
      uGrow: { value: new THREE.Vector2(...(o.grow ?? [1, 1])) }, uDrift: { value: o.drift ?? 0 }, uSpin: { value: o.spin ?? 0 },
      uRot: { value: o.rot ?? (kind === 'fire' ? 0 : 1) }, uPivot: { value: new THREE.Vector2(0, kind === 'fire' ? 0.5 : 0) },
      uFogDen: { value: o.fogDen ?? k.fogDen }, uFogCol: { value: col(o.fogColor ?? (k.scene.fog ? k.scene.fog.color : '#000000')) },
      uSky: { value: o.sky ? 1 : 0 },
    },
    vertex: /* glsl */`attribute vec3 aBase; attribute vec4 aP;
      uniform float uTime; uniform vec2 uGrow; uniform float uDrift; uniform float uSpin; uniform float uRot; uniform vec2 uPivot; uniform float uFogDen; uniform float uSky;
      varying vec2 vUv; varying float vLife; varying float vSeed; varying float vFog;
      void main(){
        float life = fract(uTime * aP.z + aP.y * 7.31);
        vec3 c = aBase;
        c.y += life * aP.w;
        c.x += sin(aP.y * 40.0 + uTime * 0.5) * life * uDrift;
        c.z += cos(aP.y * 31.0 + uTime * 0.45) * life * uDrift;
        float s = aP.x * mix(uGrow.x, uGrow.y, life);
        vec4 mv = modelViewMatrix * vec4(c, 1.0);
        float an = (aP.y * 6.2831 + uTime * uSpin * (aP.y - 0.5)) * uRot;
        float ca = cos(an), sa = sin(an);
        vec2 q = vec2(ca * position.x - sa * position.y, sa * position.x + ca * position.y) + uPivot;
        mv.xy += q * s;
        gl_Position = projectionMatrix * mv;
        if (uSky > 0.5) { ${GLSL_SKYDEPTH} }
        vUv = uv; vLife = life; vSeed = aP.y;
        float f = uFogDen * (-mv.z); vFog = exp(-f * f);
      }`,
    fragment: /* glsl */`uniform vec3 uColor; uniform vec3 uColor2; uniform vec3 uFogCol; uniform float uOp; uniform float uTime;
      varying vec2 vUv; varying float vLife; varying float vSeed; varying float vFog;
      ${GLSL_NOISE}
      void main(){
        ${BB_FRAG[kind]}
        #include <colorspace_fragment>
      }`,
  });
  const mesh = new THREE.Mesh(g, m);
  mesh.frustumCulled = false;
  mesh.renderOrder = o.order ?? (additive ? 12 : 11);
  mesh.name = o.name || 'bb_' + kind;
  mesh.userData.params = aP; // CPU side can replay the life cycle (e.g. explosion light flashes)
  k.scene.add(mesh);
  plane.dispose();
  return mesh;
}

// Instanced (or plain) faceted crystal with fake dispersion: fresnel rainbow, inner glow, tip glow, fog.
function crystalMat(k, o = {}) {
  return shaderMat(k, {
    fog: true,
    uniforms: {
      uLight: { value: new THREE.Vector3(...(o.light ?? [0.4, 1, 0.3])).normalize() }, uLightCol: { value: col(o.lightCol ?? '#ffffff') },
      uAmb: { value: col(o.amb ?? '#3a3050') }, uGlow: { value: o.glow ?? 1 }, uDisp: { value: o.disp ?? 1 }, uTint: { value: col(o.tint ?? '#ffffff') },
    },
    vertex: /* glsl */`varying vec3 vN; varying vec3 vW; varying vec3 vO; varying vec3 vCol;
      #include <fog_pars_vertex>
      void main(){
        vec4 lp = vec4(position, 1.0); vec3 ln = normal;
        #ifdef USE_INSTANCING
          mat3 im = mat3(instanceMatrix);
          lp = instanceMatrix * lp;
          ln /= vec3(dot(im[0], im[0]), dot(im[1], im[1]), dot(im[2], im[2]));
          ln = im * ln;
        #endif
        vCol = vec3(1.0);
        #ifdef USE_INSTANCING_COLOR
          vCol = instanceColor;
        #endif
        vec4 wp = modelMatrix * lp; vW = wp.xyz; vN = normalize(mat3(modelMatrix) * ln); vO = position;
        vec4 mvPosition = viewMatrix * wp; gl_Position = projectionMatrix * mvPosition;
        #include <fog_vertex>
      }`,
    fragment: /* glsl */`uniform float uTime; uniform vec3 uLight; uniform vec3 uLightCol; uniform vec3 uAmb; uniform float uGlow; uniform float uDisp; uniform vec3 uTint;
      varying vec3 vN; varying vec3 vW; varying vec3 vO; varying vec3 vCol;
      #include <fog_pars_fragment>
      ${GLSL_NOISE}
      void main(){
        vec3 n0 = normalize(vN); vec3 fn = normalize(cross(dFdx(vW), dFdy(vW)));
        if (dot(fn, n0) < 0.0) fn = -fn;
        vec3 n = normalize(mix(n0, fn, 0.8)); vec3 v = normalize(cameraPosition - vW);
        float nv = clamp(abs(dot(n, v)), 0.0, 1.0);
        float fres = 0.05 + 0.95 * pow(1.0 - nv, 3.5);
        vec3 l = normalize(uLight);
        float dif = clamp(dot(n, l) * 0.5 + 0.5, 0.0, 1.0);
        vec3 tint = vCol * uTint;
        // refracted interior: noise sampled along the refracted view ray → parallax depth, saturated absorption,
        // glowing cores and thin fracture planes inside the stone
        vec3 rd = refract(-v, n, 0.67);
        vec3 p1 = vO * 2.0 + rd * 0.7;
        float i1 = fbm3(vW * 0.3 + p1 + vec3(0.0, uTime * 0.1, 0.0));
        float i2 = i1;
        #if QL > 0
          i2 = fbm3(vW * 0.3 + (vO * 2.0 + rd * 1.6) * 1.3 + 5.0);
        #endif
        float crk = smoothstep(0.035, 0.0, abs(i2 - 0.5)) * smoothstep(0.2, 0.6, nv);
        vec3 deep = tint * tint * (0.16 + 0.55 * i2 * i2);
        vec3 inner = deep * (uAmb * 1.4 + uLightCol * dif * 0.55) + tint * pow(i1, 3.0) * 1.5 * uGlow + mix(tint, vec3(1.0), 0.6) * crk * 0.55 * uGlow;
        // faked environment reflection (sky above, dark below, bright horizon glint) + prismatic dispersion at the rim
        vec3 r = reflect(-v, n);
        vec3 env = mix(uAmb * 0.45, uLightCol * 0.85, smoothstep(-0.2, 0.75, r.y)) + uLightCol * exp(-abs(r.y - 0.06) * 40.0) * 0.5;
        vec3 disp = hue3(vO.y * 0.6 + nv * 1.6 + dot(vW.xz, vec2(0.013, 0.017)) + uTime * 0.04);
        vec3 c = inner * (1.0 - fres) + env * tint * fres * 0.55 + env * fres * 0.35 + disp * fres * 0.7 * uDisp;
        c += uLightCol * pow(clamp(dot(reflect(-l, n), v), 0.0, 1.0), 90.0) * 2.2;
        c += tint * smoothstep(0.6, 1.0, vO.y) * 0.45 * uGlow;
        float edgeF = clamp(length(fwidth(n)) * 2.5, 0.0, 1.0);
        c += mix(tint, vec3(1.0), 0.5) * edgeF * 0.4 * uGlow;
        gl_FragColor = vec4(c, 1.0);
        #include <colorspace_fragment>
        #include <fog_fragment>
      }`,
  });
}

// Hexagonal spire (prism + pyramid tip), unit height, base at y=0, radius 0.5.
function spireGeo(sides = 6) {
  const body = new THREE.CylinderGeometry(0.42, 0.5, 0.78, sides, 1); body.translate(0, 0.39, 0);
  const tip = new THREE.ConeGeometry(0.42, 0.22, sides, 1); tip.translate(0, 0.89, 0);
  const g = mergeGeos([{ geo: body }, { geo: tip }]);
  g.deleteAttribute('color');
  return g;
}

function spawnLayout(R) {
  const pts = [];
  // enemies mostly in front of the hero (+Z), a few on the flanks and two behind
  for (let i = 0; i < 8; i++) {
    const a = -1.75 + (i / 7) * 3.5;
    const r = R * (i % 2 ? 0.62 : 0.78);
    pts.push(new THREE.Vector3(Math.sin(a) * r, 0, Math.cos(a) * r));
  }
  pts.push(new THREE.Vector3(R * 0.7, 0, -R * 0.15), new THREE.Vector3(-R * 0.7, 0, -R * 0.15));
  pts.push(new THREE.Vector3(R * 0.45, 0, -R * 0.62), new THREE.Vector3(-R * 0.45, 0, -R * 0.62));
  return { spawnPoints: pts, heroSpawn: new THREE.Vector3(0, 0, -R * 0.45) };
}

// Planet / far-away body shader (uses the sky-depth trick).
function planetMat(k, o) {
  return shaderMat(k, {
    uniforms: { uA: { value: col(o.a) }, uB: { value: col(o.b) }, uC: { value: col(o.c) }, uAtm: { value: col(o.atm) },
      uLight: { value: new THREE.Vector3(...o.light).normalize() }, uBand: { value: o.band ?? 0.09 } },
    vertex: /* glsl */`varying vec3 vN; varying vec3 vP; varying vec3 vV;
      void main(){ vN = normalize(mat3(modelMatrix) * normal); vP = position; vec4 wp = modelMatrix * vec4(position, 1.0); vV = cameraPosition - wp.xyz;
        vec4 mvPosition = viewMatrix * wp; gl_Position = projectionMatrix * mvPosition; ${GLSL_SKYDEPTH} }`,
    fragment: /* glsl */`uniform vec3 uA, uB, uC, uAtm, uLight; uniform float uBand; uniform float uTime; varying vec3 vN; varying vec3 vP; varying vec3 vV;
      ${GLSL_NOISE}
      void main(){
        vec3 n = normalize(vN);
        float w = fbm3(vP * 0.025 + vec3(0.0, 0.0, uTime * 0.003));
        float band = sin(vP.y * uBand + w * 5.0);
        vec3 c = mix(uA, uB, band * 0.5 + 0.5);
        c = mix(c, uC, smoothstep(0.55, 0.8, fbm3(vP * 0.06 + 4.0)));
        float lit = clamp(dot(n, uLight) * 1.1 + 0.05, 0.0, 1.0);
        c *= 0.05 + lit;
        float fres = pow(1.0 - abs(dot(n, normalize(vV))), 3.0);
        c += uAtm * fres * (0.25 + lit);
        gl_FragColor = vec4(c, 1.0);
        #include <colorspace_fragment>
      }`,
  });
}

// Banded planetary ring (sky layer, additive).
function planetRingMat(k, o) {
  return shaderMat(k, {
    additive: true, side: THREE.DoubleSide,
    uniforms: { uA: { value: col(o.a) }, uB: { value: col(o.b) }, uIn: { value: o.inner }, uOut: { value: o.outer }, uOp: { value: o.opacity ?? 0.8 } },
    vertex: /* glsl */`varying vec3 vP; void main(){ vP = position; vec4 mvPosition = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * mvPosition; ${GLSL_SKYDEPTH} }`,
    fragment: /* glsl */`uniform vec3 uA, uB; uniform float uIn, uOut, uOp, uTime; varying vec3 vP;
      ${GLSL_NOISE}
      void main(){
        float r = (length(vP.xy) - uIn) / (uOut - uIn);
        float b = 0.5 + 0.5 * sin(r * 60.0 + sin(r * 13.0) * 3.0);
        float gap = smoothstep(0.02, 0.05, abs(r - 0.62));
        float a = smoothstep(0.0, 0.06, r) * smoothstep(1.0, 0.9, r) * (0.35 + 0.65 * b) * gap;
        gl_FragColor = vec4(mix(uA, uB, r) * a * uOp, 1.0);
        #include <colorspace_fragment>
      }`,
  });
}

// Large additive sky-layer quad with a custom body (galaxy, black hole, nebula wisps, portal views…).
function skyQuad(k, size, dir, dist, body, { uniforms = {}, order = -900, decl = '', roll = 0, aspect = 1 } = {}) {
  const m = shaderMat(k, {
    transparent: true, depthWrite: false, additive: true, side: THREE.DoubleSide, uniforms: { ...uniforms },
    vertex: /* glsl */`varying vec2 vUv; void main(){ vUv = uv; vec4 mvPosition = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * mvPosition; ${GLSL_SKYDEPTH} }`,
    fragment: /* glsl */`uniform float uTime; varying vec2 vUv;
      ${decl}
      ${GLSL_NOISE}
      void main(){
        vec3 c = vec3(0.0);
        ${body}
        gl_FragColor = vec4(max(c, vec3(0.0)), 1.0);
        #include <colorspace_fragment>
      }`,
  });
  const q = k.mesh(new THREE.PlaneGeometry(size * aspect, size), m, { noCull: true, order });
  q.position.copy(dir).normalize().multiplyScalar(dist);
  q.lookAt(0, 0, 0);
  if (roll) q.rotateZ(roll);
  return q;
}

// Ray-traced planet impostor on one sky-layer quad (2 triangles): perfectly round lit sphere with banded/stormy surface,
// slow spin, terminator scattering, atmosphere rim + outer halo, optional ring with gaps, planet shadow on the ring and
// ring shadow on the planet. Premultiplied alpha so it hides the stars/nebula behind it.
// o: { dir, dist, radius, a, b, c, atm, light:[x,y,z] world, band, spin, seed, halo, ring:{inner,outer,a,b,opacity,rx,ry}, order, name }
function planetImpostor(k, o) {
  const ring = o.ring || null;
  const ext = ring ? (ring.outer / o.radius) * 1.04 : 1.45;
  const mat = shaderMat(k, {
    transparent: true, depthWrite: false, side: THREE.DoubleSide,
    uniforms: {
      uA: { value: col(o.a) }, uB: { value: col(o.b) }, uC: { value: col(o.c) }, uAtm: { value: col(o.atm) },
      uL: { value: new THREE.Vector3() }, uRN: { value: new THREE.Vector3(0, 1, 0) }, uExt: { value: ext },
      uBand: { value: o.band ?? 9 }, uSpin: { value: o.spin ?? 0.01 }, uSeed: { value: o.seed ?? 1 }, uHalo: { value: o.halo ?? 9 },
      uRin: { value: ring ? ring.inner / o.radius : 0 }, uRout: { value: ring ? ring.outer / o.radius : 0 }, uROp: { value: ring?.opacity ?? 0.8 },
      uRA: { value: col(ring?.a ?? '#ffffff') }, uRB: { value: col(ring?.b ?? '#ffffff') }, uNight: { value: col(o.night ?? '#000000') },
    },
    vertex: /* glsl */`varying vec2 vUv; void main(){ vUv = uv; vec4 mvPosition = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * mvPosition; ${GLSL_SKYDEPTH} }`,
    fragment: /* glsl */`uniform float uTime, uExt, uBand, uSpin, uSeed, uHalo, uRin, uRout, uROp;
      uniform vec3 uA, uB, uC, uAtm, uL, uRN, uRA, uRB, uNight;
      varying vec2 vUv;
      ${GLSL_NOISE}
      vec3 rotAx(vec3 v, vec3 ax, float an){ float ca = cos(an), sa = sin(an); return v * ca + cross(ax, v) * sa + ax * dot(ax, v) * (1.0 - ca); }
      void main(){
        vec2 p = (vUv - 0.5) * 2.0 * uExt;
        float r2 = dot(p, p); float r = sqrt(r2);
        vec3 L = normalize(uL); vec3 N = normalize(uRN);
        float aa = max(fwidth(r) * 1.2, 1e-4);
        float disc = smoothstep(1.0 + aa, 1.0 - aa, r);
        vec3 col = vec3(0.0); float alpha = 0.0; float zs = -2.0;
        if (r < 1.0 + aa) {
          vec3 n = vec3(p / max(r, 1.0), sqrt(max(1.0 - r2, 0.0)));
          zs = n.z;
          vec3 s = rotAx(n, N, uTime * uSpin + uSeed);
          float lat = dot(s, N);
          float w = fbm3(s * 2.4 + uSeed);
          float band = sin(lat * uBand + w * 4.5 + fbm3(s * 6.0 - uSeed) * 1.5);
          vec3 c = mix(uA, uB, band * 0.5 + 0.5);
          float storm = fbm3(s * 4.6 + uSeed * 2.0 + vec3(0.0, uTime * 0.004, 0.0));
          c = mix(c, uC, smoothstep(0.56, 0.78, storm));
          #if QL > 1
            c *= 0.88 + 0.24 * fbm3(s * 14.0 + uSeed);
          #endif
          float ndl = dot(n, L);
          float lit = smoothstep(-0.1, 0.55, ndl);
          float rsh = 1.0;
          if (uRout > 0.0) {
            float dn = dot(L, N);
            if (abs(dn) > 1e-3) { float t = -dot(n, N) / dn; if (t > 0.0) { float rr = length(n + L * t); rsh = 1.0 - 0.65 * smoothstep(uRin, uRin + 0.08, rr) * smoothstep(uRout, uRout - 0.12, rr); } }
          }
          c = c * (0.02 + lit * rsh * 1.1) + uAtm * exp(-pow(ndl / 0.2, 2.0)) * 0.22 + uNight * (1.0 - lit) * smoothstep(0.6, 0.75, storm);
          float fres = pow(1.0 - n.z, 2.2);
          c += uAtm * fres * (0.08 + 1.25 * smoothstep(-0.35, 0.6, ndl));
          col = c * disc; alpha = disc;
        }
        if (r > 1.0 - aa) {
          float hz = exp(-(r - 1.0) * uHalo);
          vec2 Ls = L.xy + vec2(1e-4);
          float side = clamp(dot(p / max(r, 1e-3), normalize(Ls)) * length(Ls) + L.z * 0.6 + 0.25, 0.0, 1.0);
          col += uAtm * hz * (0.1 + 0.9 * side) * 0.85 * (1.0 - disc);
        }
        if (uRout > 0.0 && abs(N.z) > 1e-3) {
          float zr = -(p.x * N.x + p.y * N.y) / N.z;
          vec3 P = vec3(p, zr);
          float rr = length(P);
          float x = (rr - uRin) / (uRout - uRin);
          if (x > 0.0 && x < 1.0 && !(r < 1.0 && zr < zs)) {
            float b = 0.5 + 0.5 * sin(x * 58.0 + sin(x * 13.0) * 3.0);
            float b2 = 0.5 + 0.5 * sin(x * 190.0 + uSeed * 3.0);
            float gap = smoothstep(0.015, 0.04, abs(x - 0.62)) * (1.0 - 0.6 * smoothstep(0.03, 0.0, abs(x - 0.3)));
            float ra = smoothstep(0.0, 0.05, x) * smoothstep(1.0, 0.88, x) * (0.28 + 0.52 * b + 0.2 * b2) * gap * uROp;
            float tl = dot(P, L); float d2 = dot(P, P) - tl * tl;
            float sh = (tl < 0.0 && d2 < 1.0) ? 0.1 : 1.0;
            vec3 rc = mix(uRA, uRB, x) * (0.2 + 0.95 * sh) * (0.85 + 0.3 * h21(vec2(floor(x * 400.0), uSeed)));
            col = rc * ra + col * (1.0 - ra);
            alpha = ra + alpha * (1.0 - ra);
          }
        }
        gl_FragColor = vec4(col, alpha);
        #include <colorspace_fragment>
      }`,
  });
  mat.premultipliedAlpha = true;
  const size = 2 * ext * o.radius;
  const q = k.mesh(new THREE.PlaneGeometry(size, size), mat, { noCull: true, order: o.order ?? -880, name: o.name || 'planet' });
  q.position.copy(o.dir).normalize().multiplyScalar(o.dist);
  q.lookAt(0, 0, 0);
  q.updateMatrixWorld();
  const inv = q.quaternion.clone().invert();
  mat.uniforms.uL.value.set(...o.light).normalize().applyQuaternion(inv);
  if (ring) mat.uniforms.uRN.value.set(0, 0, 1).applyEuler(new THREE.Euler(ring.rx ?? 1.2, ring.ry ?? 0.3, 0));
  else mat.uniforms.uRN.value.set(Math.sin(o.tilt ?? 0.3), Math.cos(o.tilt ?? 0.3), 0.15).normalize();
  return q;
}

// GPU comets (head glow + widening striated tail), sky-dome radius dist, zero CPU per frame. defs: [{az, el, sp, ph, len, w}] (deg).
function comets(k, defs, o = {}) {
  const n = defs.length;
  const plane = new THREE.PlaneGeometry(2, 1, 1, 6); plane.translate(0, 0.5, 0);
  const g = new THREE.InstancedBufferGeometry();
  g.index = plane.index; g.setAttribute('position', plane.attributes.position); g.setAttribute('uv', plane.attributes.uv);
  const aC = new Float32Array(n * 4), aL = new Float32Array(n * 4);
  defs.forEach((C, i) => { aC.set([C.az, C.el, C.sp, C.ph], i * 4); aL.set([C.len, C.w ?? 1.4, C.b ?? 1, k.rnd()], i * 4); });
  g.setAttribute('aC', new THREE.InstancedBufferAttribute(aC, 4)); g.setAttribute('aL', new THREE.InstancedBufferAttribute(aL, 4));
  // aBase: mid-arc sky position per comet (unused by the shader; lets generic tools locate the instances)
  const aBase = new Float32Array(n * 3), D = o.dist ?? 220;
  defs.forEach((C, i) => aBase.set(dirAE(C.az, C.el).multiplyScalar(D).toArray(), i * 3));
  g.setAttribute('aBase', new THREE.InstancedBufferAttribute(aBase, 3));
  g.instanceCount = n;
  const m = shaderMat(k, {
    additive: true, side: THREE.DoubleSide,
    uniforms: { uDist: { value: o.dist ?? 220 }, uHead: { value: col(o.head ?? '#eaf4ff') }, uTail: { value: col(o.tail ?? '#6aa8ff') }, uTail2: { value: col(o.tail2 ?? '#c08aff') }, uSweep: { value: o.sweep ?? 70 } },
    vertex: /* glsl */`attribute vec4 aC; attribute vec4 aL; uniform float uTime; uniform float uDist; uniform float uSweep;
      varying vec2 vQ; varying float vS; varying float vVis; varying float vSeed; varying float vW;
      vec3 sph(float az, float el){ return vec3(sin(az) * cos(el), sin(el), cos(az) * cos(el)); }
      void main(){
        float f = fract(uTime * aC.z + aC.w);
        float az = radians(aC.x + (f - 0.5) * uSweep), el = radians(aC.y - f * 10.0);
        float az2 = radians(aC.x + (f - 0.49) * uSweep), el2 = radians(aC.y - (f + 0.01) * 10.0);
        vec3 P = sph(az, el) * uDist, P2 = sph(az2, el2) * uDist;
        vec3 T = normalize(P2 - P);
        vec3 V = normalize(cameraPosition - P);
        vec3 S = normalize(cross(T, V));
        float vis = sin(f * 3.14159265);
        float len = aL.x * uDist * 0.12 * (0.3 + 0.7 * vis);
        float w = aL.y * mix(1.0, 3.2, uv.y);
        float along = uv.y * (len + aL.y * 3.0) - aL.y * 3.0;
        vec3 wp = P - T * along + S * position.x * w;
        vQ = vec2(position.x * w, along) / aL.y; vS = clamp(along / len, 0.0, 1.0); vVis = vis * aL.z; vSeed = aL.w; vW = w / aL.y;
        gl_Position = projectionMatrix * viewMatrix * vec4(wp, 1.0);
      }`,
    fragment: /* glsl */`uniform float uTime; uniform vec3 uHead, uTail, uTail2;
      varying vec2 vQ; varying float vS; varying float vVis; varying float vSeed; varying float vW;
      ${GLSL_NOISE}
      void main(){
        float dh = length(vQ);
        vec3 c = uHead * (exp(-dh * dh * 1.6) * 2.2 + exp(-dh * 0.9) * 0.35);
        float x = vQ.x / max(vW, 1e-3);
        float tail = exp(-x * x * 7.0) * pow(1.0 - vS, 1.6) * smoothstep(-0.02, 0.06, vS);
        float str = 0.6 + 0.4 * sin(x * 22.0 + vSeed * 30.0 + vS * 4.0) * (0.5 + 0.5 * sin(vS * 9.0 - uTime * 1.5));
        c += mix(uTail, uTail2, vS) * tail * str * 1.1;
        float ion = exp(-pow((x + 0.35 * vS) * 9.0, 2.0)) * (1.0 - vS) * smoothstep(0.0, 0.1, vS);
        c += uTail * ion * 0.8;
        gl_FragColor = vec4(c * vVis, 1.0);
        #include <colorspace_fragment>
      }`,
  });
  const mesh = new THREE.Mesh(g, m);
  mesh.frustumCulled = false; mesh.renderOrder = o.order ?? -800; mesh.name = o.name || 'comets';
  k.scene.add(mesh); plane.dispose();
  return mesh;
}

// Instanced rune plates (crisp SDF glyphs per instance, glow halo). Plane geometry, glyph id from instance position.
function runePlateMat(k, o = {}) {
  return shaderMat(k, {
    additive: true, side: THREE.DoubleSide,
    uniforms: { uOp: { value: o.opacity ?? 1 }, uPulse: { value: o.pulse ?? 1 } },
    vertex: /* glsl */`varying vec2 vUv; varying vec3 vCol; varying float vId;
      void main(){
        vUv = uv; vCol = vec3(1.0); vec4 lp = vec4(position, 1.0); vId = 0.0;
        #ifdef USE_INSTANCING
          lp = instanceMatrix * lp; vId = dot(instanceMatrix[3].xyz, vec3(1.37, 2.11, 0.73));
        #endif
        #ifdef USE_INSTANCING_COLOR
          vCol = instanceColor;
        #endif
        gl_Position = projectionMatrix * modelViewMatrix * lp;
      }`,
    fragment: /* glsl */`uniform float uTime; uniform float uOp; uniform float uPulse; varying vec2 vUv; varying vec3 vCol; varying float vId;
      ${GLSL_NOISE}
      ${GLSL_RUNE}
      void main(){
        vec2 p = (vUv - 0.5) * vec2(2.2, 2.3);
        float d = runeSD(p, floor(vId * 3.0));
        float aa = max(fwidth(d), 1e-4);
        float core = smoothstep(0.09 + aa, 0.09 - aa, d);
        float halo = exp(-d * 9.0) * 0.45;
        float pl = 1.0 - uPulse * 0.35 * (0.5 + 0.5 * sin(uTime * 1.6 + vId * 5.0));
        float edge = smoothstep(1.0, 0.85, max(abs(p.x) / 1.1, abs(p.y) / 1.15));
        vec3 c = vCol * (core * 1.6 + halo) * pl + mix(vCol, vec3(1.0), 0.6) * core * 0.6;
        gl_FragColor = vec4(c * edge * uOp, 1.0);
        #include <colorspace_fragment>
      }`,
  });
}

// Floating rocks / debris with per-instance bob + spin (CPU, allocation-free).
function bobbers(k, geo, mat, list, o = {}) {
  const im = k.inst(geo, mat, list.length, (i) => list[i].color ?? null, { dynamic: true, cast: o.cast });
  k.on((dt, t) => {
    for (let i = 0; i < list.length; i++) {
      const F = list[i];
      _d.position.set(F.x, F.y + Math.sin(t * F.sp * 4 + F.ph) * (F.amp ?? 1), F.z);
      _d.rotation.set(F.rx + t * F.sp * (F.spin ?? 1), F.ry + t * F.sp * 0.7 * (F.spin ?? 1), F.rz ?? 0);
      if (F.sx) _d.scale.set(F.s * F.sx, F.s * F.sy, F.s * F.sz); else _d.scale.setScalar(F.s);
      _d.updateMatrix(); im.setMatrixAt(i, _d.matrix);
    }
    im.instanceMatrix.needsUpdate = true;
  });
  return im;
}

// Tilted-orbit movers: list of {r, a, sp, incl, node, y, s, spin, rx}. Positions around `center`.
function orbiters(k, geo, mat, list, o = {}) {
  const im = k.inst(geo, mat, list.length, (i) => list[i].color ?? null, { dynamic: true, cast: o.cast });
  const cx = o.center?.[0] ?? 0, cy = o.center?.[1] ?? 0, cz = o.center?.[2] ?? 0;
  k.on((dt, t) => {
    for (let i = 0; i < list.length; i++) {
      const O = list[i], a = O.a + t * O.sp;
      const x0 = Math.cos(a) * O.r, z0 = Math.sin(a) * O.r;
      const y0 = z0 * Math.sin(O.incl), z1 = z0 * Math.cos(O.incl);
      const cn = Math.cos(O.node), sn = Math.sin(O.node);
      _d.position.set(cx + x0 * cn - z1 * sn, cy + O.y + y0, cz + x0 * sn + z1 * cn);
      _d.rotation.set(O.rx + t * O.spin, t * O.spin * 0.6, O.rz ?? 0);
      if (O.sx) _d.scale.set(O.s * O.sx, O.s * O.sy, O.s * O.sz); else _d.scale.setScalar(O.s);
      _d.updateMatrix(); im.setMatrixAt(i, _d.matrix);
    }
    im.instanceMatrix.needsUpdate = true;
  });
  return im;
}

// ───────────────────────────────────────────── arena builders ─────────────────────────────────────────────

const BUILDERS = {};

// ── Kozmik Bölge: floating star-chart platform inside a nebula, giant spiral galaxy on the horizon ──
BUILDERS.kozmos = {
  R: 24, seed: 3101,
  grade: { exposure: 1.05, contrast: 1.1, saturation: 1.2, tint: '#ece6ff', vignette: 0.38, bloom: 1.0 },
  build(k) {
    const R = k.R, GR = R + 2.6;
    const keyDir = [0.35, 1, -0.45];
    makeSky(k, { top: '#04030f', horizon: '#1a1040', bottom: '#0b0620', exp: 0.55, stars: 0.12, starScale: 210, neb: 1.2, nebScale: 2.2,
      nebA: '#5a1890', nebB: '#1a60c0', below: 0.9, sunDir: [-0.5, 0.25, 0.6], sunColor: '#a0b8ff', sunSize: 0.0, sunGlow: 0.15,
      decl: 'uniform vec3 uNebC;',
      uniforms: { uNebC: { value: col('#ff4aa0') } },
      post: `float pk = smoothstep(0.55, 0.9, fbm3(d * 3.7 + vec3(5.0, uTime * 0.003, 1.0))); c += uNebC * pk * 0.32 * up * (1.0 - dust * 0.6);` });
    k.fog('#0c0822', 0.0055);
    makeLights(k, { hemi: ['#7d8cff', '#1a0f2a', 0.7], key: ['#ebe6ff', 1.5, keyDir], rim: ['#ff6ad8', 1.15, [-0.6, 0.35, 0.75]] });

    // ── ground: polished star-marble with gold inlay; constellations glow (canvas), runes & rings are analytic (crisp)
    const ground = makeGround(k, {
      GR, color: '#22243c', rough: 0.38, metal: 0.35, nrm: { kind: 'stone', scale: 0.32, tile: 3.2 },
      base: (D) => {
        fillBase(D, '#1d1f36');
        blotches(D, 70, ['#121427', '#2c2f50', '#33285a', '#1a2a4a', '#3a2a5e'], 1, 7, 0.55);
        speckle(D, D.S * 10, ['#121426', '#3a3d62', '#4a3f70'], 1, 3, 0.06, 0.3);
        cracks(D, 22, 'rgba(150,140,210,0.16)', 0.04, 5, 2); // pale marble veins
        cracks(D, 16, 'rgba(10,8,20,0.7)', 0.06, 4, 1);
        circleLine(D, R * 0.33, 0.22, '#b08a3a'); circleLine(D, R * 0.62, 0.18, '#b08a3a'); circleLine(D, R * 0.9, 0.3, '#b08a3a');
        circleLine(D, R * 0.33 + 0.4, 0.05, '#7a5e28'); circleLine(D, R * 0.62 - 0.35, 0.05, '#7a5e28');
        radialTicks(D, 72, R * 0.9 - 0.6, R * 0.9 - 0.15, 0.08, '#8a6a2a');
        radialTicks(D, 16, R * 0.33, R * 0.62, 0.05, 'rgba(176,138,58,0.55)', Math.PI / 16);
        starPoly(D, 8, R * 0.33, R * 0.14, 0.12, '#b08a3a', 0.2);
        circleLine(D, GR - 0.4, 0.5, '#2c2a40');
      },
      glow: (D) => {
        glowOn(D, '#8fb0ff', 10);
        constellations(D, 18, 'rgba(160,190,255,0.75)', R * 0.95);
        glowOff(D);
      },
    });
    surf(k, ground.material, { scale: 0.9, amp: 0.12, bump: 0.02, roughVar: 0.3 });
    groundOverlay(k, GR, `
      float r = length(vP); float a = atan(vP.x, vP.y) / 6.2831853;
      float fw = max(fwidth(r), 1e-3);
      float l1 = smoothstep(0.05 + fw, 0.05 - fw, abs(r - uR * 0.33));
      float l2 = smoothstep(0.04 + fw, 0.04 - fw, abs(r - uR * 0.62));
      float l3 = smoothstep(0.035 + fw, 0.035 - fw, abs(r - uR * 0.9 - 0.35));
      float r1 = l1 * (0.35 + 0.65 * step(0.5, fract(a * 6.0 + uTime * 0.03)));
      float r2 = l2 * (0.3 + 0.7 * step(0.4, fract(a * 14.0 - uTime * 0.02)));
      float r3 = l3 * (0.55 + 0.45 * sin(a * 6.2831853 * 24.0 + uTime * 0.7));
      c += uC1 * (r1 * 0.9 + r2 * 0.6) + uGold * r3 * 0.8;
      vec2 rn = runeRing(vP, uR * 0.76, 40.0, 0.42, 0.045, uTime * 0.004);
      float rp = 0.65 + 0.35 * sin(a * 6.2831853 * 3.0 - uTime * 0.8);
      c += uGold * (rn.x * 1.25 + rn.y * 0.5) * rp;
      #if QL > 0
        vec2 rn2 = runeRing(vP, uR * 0.475, 24.0, 0.3, 0.035, -uTime * 0.006);
        c += uC1 * (rn2.x * 0.9 + rn2.y * 0.4);
      #endif
      float pa = fract(uTime * 0.025); vec2 pp = vec2(sin(pa * 6.2831853), cos(pa * 6.2831853)) * uR * 0.62;
      c += uC2 * smoothstep(0.7, 0.0, length(vP - pp)) * 1.2;
      vec2 g = vP * 0.85; vec2 cell = floor(g); float hs = h21(cell);
      float st = smoothstep(0.14, 0.0, length(fract(g) - 0.5 - (h22(cell) - 0.5) * 0.6)) * step(0.87, hs);
      c += mix(uC1, vec3(1.0), 0.5) * st * (0.35 + 0.65 * sin(uTime * (1.0 + hs * 3.0) + hs * 40.0));
      float nb = fbm3(vec3(vP * 0.07, uTime * 0.02));
      c += mix(uC1, uC2, nb) * smoothstep(0.5, 0.85, nb) * 0.14;
      c *= smoothstep(uR + 2.4, uR + 1.0, r);`,
    { uniforms: { uR: { value: R }, uC1: { value: col('#6f8cff') }, uC2: { value: col('#ff9ae0') }, uGold: { value: col('#ffc870') } }, decl: 'uniform float uR; uniform vec3 uC1, uC2, uGold;\n' + GLSL_RUNE, opacity: 0.8 });
    makeEdge(k, '#9ab4ff', { height: 2.6, wallBody: 'c = mix(uColor, vec3(1.0, 0.6, 0.9), 0.5 + 0.5 * sin(vUv.x * 6.2831 * 4.0 + uTime * 0.6));' });

    // ── platform body: carved rim wall, veined underside rock, hanging prism crystals
    const stone = surf(k, std('#2b2c48', { rough: 0.72, metal: 0.15 }), { scale: 0.7, amp: 0.45, bump: 0.1, tint: '#3a2c5a', rim: '#3a4aa0', rimPow: 3.5, strata: 0.0 });
    const rimStone = surf(k, std('#2b2c48', { rough: 0.75, metal: 0.12 }), { scale: 0.6, amp: 0.5, bump: 0.14, tint: '#3c2e5e', rim: '#4a5ac0', rimPow: 3, strata: 1.3, vein: '#6a8cff', veinW: 0.025, pulse: 0.4 });
    const gold = surf(k, std('#c49444', { rough: 0.32, metal: 0.92 }), { scale: 2.5, amp: 0.18, bump: 0.02, roughVar: 0.35, rim: '#5a3a10', rimPow: 2.5 });
    k.mesh(new THREE.CylinderGeometry(GR, GR - 0.4, 1.2, k.q(32, 48, 64), 1, true), rimStone, { pos: [0, -0.6, 0] });
    k.mesh(new THREE.TorusGeometry(GR - 0.05, 0.12, k.q(6, 8, 10), k.q(48, 72, 96)), gold, { rot: [Math.PI / 2, 0, 0], pos: [0, 0.02, 0] });
    const under = surf(k, std('#26233e', { rough: 0.9 }), { scale: 0.22, amp: 0.55, bump: 0.35, tint: '#3a2448', rim: '#2a3a90', rimPow: 2.5, strata: 0.35, vein: '#5a7aff', veinW: 0.03, pulse: 0.6 });
    k.mesh(undersideGeo(k, GR - 0.3, 30, k.q(12, 18, 28)), under, { pos: [0, -1.1, 0] });
    const crystal = crystalMat(k, { light: keyDir, lightCol: '#e8e4ff', amb: '#3a3060', glow: 1.15, disp: 1.2 });
    const hangN = k.q(10, 18, 26);
    k.inst(spireGeo(6), crystal, hangN, (i, d) => {
      const a = (i / hangN) * TAU + k.r(-0.1, 0.1), r = k.r(GR * 0.25, GR * 0.85), [x, z] = ringXZ(r, a), s = k.r(0.6, 1.8);
      d.position.set(x, -1.6 - (1 - r / GR) * 20 * k.r(0.4, 1), z); d.scale.set(s * 0.8, s * 4.2, s * 0.8); d.rotation.set(Math.PI + k.r(-0.15, 0.15), k.r(0, 3), k.r(-0.15, 0.15));
      return i % 3 ? '#7a9cff' : '#ff7ad8';
    });

    // ── edge decor: pedestals with gold caps, bobbing star lanterns, tapered rune obelisks
    const pedN = k.q(12, 16, 20);
    k.inst(new THREE.CylinderGeometry(0.55, 0.7, 1.3, k.q(8, 10, 12)), stone, pedN, (i, d) => {
      const a = (i / pedN) * TAU + Math.PI / pedN, [x, z] = ringXZ(R + 1.25, a); d.position.set(x, 0.65, z);
    }, { cast: true, receive: true });
    k.inst(new THREE.CylinderGeometry(0.66, 0.6, 0.14, k.q(8, 10, 12)), gold, pedN, (i, d) => {
      const a = (i / pedN) * TAU + Math.PI / pedN, [x, z] = ringXZ(R + 1.25, a); d.position.set(x, 1.36, z);
    });
    const lanterns = Array.from({ length: pedN }, (_, i) => {
      const a = (i / pedN) * TAU + Math.PI / pedN, [x, z] = ringXZ(R + 1.25, a);
      return { x, z, y: 2.3, s: 0.38, sx: 1, sy: 1.8, sz: 1, ph: i * 0.9, sp: 0.35, rx: 0, ry: a, amp: 0.25, spin: 1.6, color: i % 2 ? '#9ab4ff' : '#ffb0ea' };
    });
    bobbers(k, new THREE.OctahedronGeometry(1, 0), glowInstMat({ ei: 1.5 }), lanterns, { cast: false });
    billboards(k, { kind: 'glow', count: pedN, color: '#ffffff', color2: '#7a9cff', opacity: 0.5, place: (i) => { const L = lanterns[i]; return { x: L.x, y: 2.3, z: L.z, s: 2.2 }; } });
    const obN = k.q(6, 8, 10);
    const obs = [];
    const obGeo = new THREE.CylinderGeometry(0.707 * 0.74, 0.707, 1, 4, 1); obGeo.rotateY(Math.PI / 4); obGeo.translate(0, 0.5, 0);
    k.inst(obGeo, rimStone, obN, (i, d) => {
      const a = (i / obN) * TAU, [x, z] = ringXZ(R + 3.2 + (i % 2) * 1.5, a), h = 6 + (i % 3) * 1.8;
      d.position.set(x, -0.2, z); d.rotation.set(0, a, 0); d.scale.set(1.3, h, 0.8);
      obs.push({ x, z, h, a });
    }, { cast: true });
    const glyPer = k.q(3, 4, 4);
    k.inst(new THREE.PlaneGeometry(0.62, 0.95), runePlateMat(k, { pulse: 1 }), obN * glyPer, (i, d) => {
      const O = obs[(i / glyPer) | 0], j = i % glyPer, y = 1.0 + j * (O.h - 2.2) / glyPer, t = (y + 0.2) / O.h;
      const half = 0.4 * (1 - 0.26 * t) + 0.03, [ox, oz] = ringXZ(-half, O.a);
      d.position.set(O.x + ox, y, O.z + oz); d.rotation.set(0, O.a + Math.PI, 0); d.rotateX(-0.016); d.scale.setScalar(1 - t * 0.2);
      return j % 2 ? '#ff9ae0' : '#8fb0ff';
    }, { name: 'obeliskRunes' });
    k.inst(new THREE.OctahedronGeometry(1, 0), gold, obN, (i, d) => { const O = obs[i]; d.position.set(O.x, O.h - 0.2 + 0.55, O.z); d.rotation.y = O.a + Math.PI / 4; d.scale.set(0.5, 0.75, 0.5); });

    // ── moonlets on tilted orbits (smooth, cratered, rim-lit) + faint orbit paths
    const orbitDefs = [{ r: R + 9, incl: 0.32, node: 0.4 }, { r: R + 16, incl: -0.22, node: 2.1 }, { r: R + 26, incl: 0.12, node: 4.0 }];
    const pathMat = basic('#8fa8ff', { additive: true, opacity: 0.2 });
    for (const O of orbitDefs) {
      const ring = k.mesh(new THREE.TorusGeometry(O.r, 0.05, 3, k.q(64, 96, 128)), pathMat, { rot: [Math.PI / 2, 0, 0], pos: [0, 2, 0] });
      ring.rotation.set(Math.PI / 2 - O.incl, 0, 0); ring.rotateOnWorldAxis(_v.set(0, 1, 0), -O.node);
    }
    const moonN = k.q(9, 15, 21);
    const moonCols = ['#c7b8ff', '#ffc8a8', '#a8e8ff', '#ffaad8', '#ece4d0'];
    const moons = Array.from({ length: moonN }, (_, i) => {
      const O = orbitDefs[i % 3];
      return { r: O.r, incl: O.incl, node: O.node, y: 2, a: (i / moonN) * TAU * 3 + k.r(0, 0.4), sp: 0.05 + 0.02 * (2 - (i % 3)), s: k.r(0.5, 1.5) * (1 + (i % 3) * 0.4), spin: k.r(0.1, 0.4), rx: k.rnd() * 3, color: k.pick(moonCols) };
    });
    const moonMat = surf(k, std('#ffffff', { rough: 0.88, metal: 0.02 }), { obj: true, scale: 2.2, amp: 0.7, bump: 0.25, tint: '#8a80a8', rim: '#7a9aff', rimPow: 2.2, roughVar: 0.1 });
    orbiters(k, rockGeo(k.q(1, 1, 3), 0.12), moonMat, moons, { cast: true });

    // ── distant floating rocks (smooth, rim-lit by the nebula)
    const fN = k.q(20, 36, 56);
    const rocks = Array.from({ length: fN }, (_, i) => {
      const a = k.rnd() * TAU, r = R + k.r(12, 90), [x, z] = ringXZ(r, a);
      return { x, z, y: k.r(-30, 18), s: k.r(0.6, 2.4) * (1 + (r - R) / 35), ph: k.rnd() * 6, sp: k.r(0.05, 0.2), rx: k.rnd() * 3, ry: k.rnd() * 3 };
    });
    const rockMat = surf(k, std('#2e2a48', { rough: 0.9 }), { obj: true, scale: 1.6, amp: 0.55, bump: 0.3, tint: '#4a3460', rim: '#8a5ad0', rimPow: 2.6 });
    bobbers(k, rockGeo(k.q(0, 0, 1), 0.3, 1, 0.8, 1, 1.3), rockMat, rocks);

    // ── sky layers: galaxy, parallax nebula clouds, ray-traced ringed planet + small moon, comets
    skyQuad(k, 400, dirAE(6, -5), 330, `
      vec2 p = (vUv - 0.5) * 2.0;
      vec2 q = vec2(p.x, p.y / 0.58);
      float rot = uTime * 0.012; float cr = cos(rot), sr = sin(rot);
      q = vec2(cr * q.x - sr * q.y, sr * q.x + cr * q.y);
      float r = length(q); float a = atan(q.y, q.x); float lr = log(max(r, 0.005));
      float spiral = 2.0 * a - lr * 4.2;
      float arm = pow(0.5 + 0.5 * cos(spiral), 2.5) * (0.55 + 0.9 * fbm3(vec3(q * 5.0, 2.0)));
      float disk = exp(-r * 2.6) * smoothstep(1.0, 0.72, r);
      float dust = smoothstep(0.42, 0.72, fbm3(vec3(q * 9.0, 5.0))) * pow(0.5 + 0.5 * cos(spiral + 0.6), 3.0);
      c = mix(uArmA, uArmB, smoothstep(0.1, 0.8, r)) * arm * disk * 2.4;
      c *= 1.0 - dust * 0.85 * smoothstep(0.04, 0.3, r);
      c += uCore * (exp(-r * r * 60.0) * 2.6 + exp(-r * 8.0) * 0.9);
      vec2 sg = q * 64.0; vec2 cell = floor(sg); float hs = h21(cell);
      c += mix(uArmB, vec3(1.0), 0.6) * smoothstep(0.35, 0.0, length(fract(sg) - 0.5)) * step(0.83, hs) * arm * disk * 6.0;
      c += vec3(1.0, 0.35, 0.62) * smoothstep(0.7, 0.9, fbm3(vec3(q * 14.0, 9.0))) * arm * disk * 1.6;
      c += uArmA * exp(-r * 1.4) * 0.12 * smoothstep(1.0, 0.6, r);
      c *= smoothstep(1.0, 0.82, r);`,
    { uniforms: { uCore: { value: col('#fff0d0') }, uArmA: { value: col('#7aa8ff') }, uArmB: { value: col('#c070ff') } }, decl: 'uniform vec3 uCore, uArmA, uArmB;', roll: 0.22, order: -920 });
    // nebula clouds at 70-200 m: real depth, they slide against the sky as the camera moves
    const puffN = k.q(4, 7, 12);
    const puffAz = [-62, 64, 170, -120, 115, -25, 30, -160, 145, -85, 90, 0];
    billboards(k, { kind: 'nebula', count: puffN, color: '#4a2aa0', color2: '#ff5ab0', opacity: k.q(0.55, 0.5, 0.42), spin: 0.02, fogDen: 0.0018,
      place: (i) => { const az = (puffAz[i] + k.r(-12, 12)) * Math.PI / 180, d = k.r(90, 190), el = k.r(-0.12, 0.3); return { x: Math.sin(az) * d, y: Math.sin(el) * d + 4, z: Math.cos(az) * d, s: k.r(70, 120), seed: (i * 0.137 + 0.05) % 1 }; },
      name: 'nebulaClouds', order: -600 });
    planetImpostor(k, { dir: dirAE(-36, 8), dist: 300, radius: 42, a: '#6a4ac0', b: '#2a3a8a', c: '#d8a8ff', atm: '#9ab4ff', light: [0.6, 0.3, -0.6], band: 10, spin: 0.006, seed: 2.0, halo: 7,
      ring: { inner: 55, outer: 92, a: '#d8c4ff', b: '#6a80c0', opacity: 0.85, rx: 1.15, ry: 0.3 }, name: 'planet' });
    planetImpostor(k, { dir: dirAE(48, 24), dist: 310, radius: 11, a: '#ffb48a', b: '#a0506a', c: '#ffe0c0', atm: '#ffa0c0', light: [0.6, 0.3, -0.6], band: 4, spin: 0.01, seed: 7.0, halo: 10, tilt: 0.5, order: -881, name: 'moonFar' });
    const cometN = k.q(2, 3, 4);
    comets(k, Array.from({ length: cometN }, () => ({ az: k.r(-80, 80), el: k.r(8, 30), sp: k.r(0.012, 0.025), ph: k.rnd(), len: k.r(0.6, 1.1), w: k.r(1.0, 1.8) })), { dist: 220 });
    particles(k, { count: k.q(120, 240, 380), half: [R + 10, 9, R + 10], vel: [0.1, 0.25, 0.08], sway: 1.2, size: 0.06, color: '#b0c4ff', color2: '#ffb0ea', opacity: 0.8, y0: -4 });
    particles(k, { count: k.q(40, 80, 120), half: [R + 2, 3, R + 2], vel: [0, 0.15, 0], sway: 0.5, size: 0.09, color: '#ffe0a0', color2: '#ffffff', opacity: 0.6 });
  },
};

// Procedural-window skyscraper shader (instanced islands; windows from object-space position → no textures needed).
function cityMat(k, o) {
  return shaderMat(k, {
    fog: true,
    uniforms: { uBase: { value: col(o.base) }, uWinA: { value: col(o.winA) }, uWinB: { value: col(o.winB) }, uEdge: { value: col(o.edge) } },
    vertex: /* glsl */`attribute float aId; varying vec3 vO; varying vec3 vN; varying float vId;
      #include <fog_pars_vertex>
      void main(){
        vO = position; vN = normal; vId = aId;
        vec4 lp = vec4(position, 1.0);
        #ifdef USE_INSTANCING
          lp = instanceMatrix * lp;
        #endif
        vec4 mvPosition = modelViewMatrix * lp; gl_Position = projectionMatrix * mvPosition;
        #include <fog_vertex>
      }`,
    fragment: /* glsl */`uniform vec3 uBase, uWinA, uWinB, uEdge; uniform float uTime;
      varying vec3 vO; varying vec3 vN; varying float vId;
      #include <fog_pars_fragment>
      ${GLSL_NOISE}
      void main(){
        vec3 n = abs(vN);
        float side = step(n.y, 0.5);
        vec2 w = n.x > 0.5 ? vO.zy : vO.xy;
        vec2 gs = vec2(1.4, 1.9);
        vec2 cell = floor(w / gs); vec2 f = fract(w / gs);
        float win = step(0.22, f.x) * step(f.x, 0.78) * step(0.28, f.y) * step(f.y, 0.72);
        float hs = h21(cell + vId * 91.7);
        float flick = step(0.05, fract(hs * 13.0 + floor(uTime * 0.4 + hs * 7.0) * 0.37));
        float lit = step(0.52, hs) * win * side * flick;
        vec3 c = uBase * (0.45 + 0.55 * clamp(vO.y * 0.035, 0.0, 1.0)) * (0.65 + 0.35 * n.y);
        c += mix(uWinA, uWinB, fract(hs * 7.3)) * lit * 1.4;
        c += uEdge * (1.0 - side) * 0.18;
        gl_FragColor = vec4(c, 1.0);
        #include <colorspace_fragment>
        #include <fog_fragment>
      }`,
  });
}

function cityGeo(k, radius, nB, hMax) {
  const parts = [];
  const box = new THREE.BoxGeometry(1, 1, 1); box.translate(0, 0.5, 0);
  for (let i = 0; i < nB; i++) {
    const a = k.rnd() * TAU, r = radius * Math.sqrt(k.rnd()) * 0.85, [x, z] = ringXZ(r, a);
    const h = (3 + k.rnd() * hMax) * (1 - (r / radius) * 0.6), w = k.r(1.6, 4.2), dd = k.r(1.6, 4.2);
    parts.push({ geo: box.clone(), pos: [x, 0, z], scale: [w, h, dd], id: k.rnd() });
    if (k.rnd() < 0.35) parts.push({ geo: box.clone(), pos: [x, h, z], scale: [w * 0.6, h * 0.25, dd * 0.6], id: k.rnd() });
  }
  for (let i = 0; i < 3; i++) {
    const [x, z] = ringXZ(k.r(0, radius * 0.3), k.rnd() * TAU), h = hMax * k.r(1.1, 1.5);
    const cyl = new THREE.CylinderGeometry(0.9, 1.6, h, 8); cyl.translate(0, h / 2, 0);
    const tip = new THREE.ConeGeometry(0.9, h * 0.3, 8); tip.translate(0, h * 1.15, 0);
    parts.push({ geo: cyl, pos: [x, 0, z], id: k.rnd() }, { geo: tip, pos: [x, 0, z], id: k.rnd() });
  }
  const disc = new THREE.CylinderGeometry(radius, radius * 0.96, 0.8, 24); disc.translate(0, -0.4, 0);
  parts.push({ geo: disc, id: 0.5 });
  box.dispose();
  return mergeGeos(parts);
}

const hashJS = (n) => fract(Math.sin(n * 127.1 + 311.7) * 43758.5453);

// ── Boyut Kapısı: giant rotating dimensional gate ring, glitch shards, mirrored floating cities ──
BUILDERS.kapi = {
  R: 25, seed: 3202,
  grade: { exposure: 1.0, contrast: 1.12, saturation: 1.15, tint: '#f0e6ff', vignette: 0.4, bloom: 1.2 },
  build(k) {
    const R = k.R, GR = R + 2.4;
    makeSky(k, { top: '#04020c', horizon: '#2c0b40', bottom: '#041620', exp: 0.5, stars: 0.08, starScale: 190, neb: 0.9, nebScale: 2.4,
      nebA: '#8a1a9a', nebB: '#0a7a9a', below: 0.85, sunDir: [0, -0.03, 1], sunColor: '#ff5ae0', sunSize: 0.0, sunGlow: 0.6,
      // fractured reality: a faint Voronoi crack web across the sky (chromatic split, glitch-flicker), strongest near the gate
      post: `vec2 sq = vec2(atan(d.x, d.z) * 2.2, d.y * 4.5);
             vec2 sc = floor(sq), sf = fract(sq); float m1 = 8.0, m2 = 8.0;
             for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) {
               vec2 o = vec2(float(i), float(j)); vec2 rr = o + h22(sc + o) - sf; float dd = dot(rr, rr);
               if (dd < m1) { m2 = m1; m1 = dd; } else if (dd < m2) { m2 = dd; } }
             float ce = sqrt(m2) - sqrt(m1);
             float cw = fwidth(ce) + 0.004;
             float crk = smoothstep(cw * 2.0, 0.0, ce) * smoothstep(0.35, 0.7, fbm3(d * 3.0 + 4.0));
             float near = 0.35 + 0.65 * smoothstep(0.2, 0.95, d.z);
             float gfl = 0.75 + 0.25 * step(0.8, h21(vec2(floor(uTime * 6.0), sc.x)));
             c += vec3(0.95, 0.3, 1.0) * crk * 0.16 * near * gfl + vec3(0.2, 0.9, 1.0) * smoothstep(cw * 5.0, 0.0, ce) * crk * 0.05 * near;` });
    k.fog('#120626', 0.0048);
    makeLights(k, { hemi: ['#9a7aff', '#0a1a24', 0.7], key: ['#d8f4ff', 1.35, [-0.4, 1, -0.5]], rim: ['#ff4ae0', 1.3, [0.1, 0.3, 1]] });

    // ── ground: mirror-glass hex tiles
    const kGround = makeGround(k, {
      GR, color: '#1a1430', rough: 0.22, metal: 0.65, nrm: { kind: 'crystal', scale: 0.22, tile: 4.5 },
      base: (D) => {
        fillBase(D, '#16112a');
        blotches(D, 40, ['#0e0a1c', '#241c44', '#102a3a'], 1, 6, 0.5);
        hexGrid(D, 1.6, 0.06, 'rgba(8,6,16,0.9)');
        speckle(D, D.S * 6, ['#2a2450', '#0e0c1c'], 2, 5, 0.06, 0.25);
        cracks(D, 10, 'rgba(240,240,255,0.25)', 0.03, 5, 2);
      },
      glow: (D) => {
        glowOn(D, '#ff4ae0', 12);
        circleLine(D, R * 0.55, 0.09, '#ff4ae0');
        glowOn(D, '#4ae8ff', 12);
        circleLine(D, R * 0.25, 0.12, '#4ae8ff');
        starPoly(D, 6, R * 0.25, R * 0.12, 0.07, 'rgba(74,232,255,0.8)', 0);
        cracks(D, 6, 'rgba(74,232,255,0.6)', 0.05, 5, 2);
        glowOff(D);
      },
    });
    groundOverlay(k, GR, `
      float r = length(vP); float a = atan(vP.x, vP.y) / 6.2831853;
      float ringA = smoothstep(0.12, 0.0, abs(r - uR * 0.55)) * step(0.45, fract(a * 30.0 + uTime * 0.05));
      float ringB = smoothstep(0.06, 0.0, abs(r - uR * 0.6 - 0.12 * sin(uTime * 2.6)));
      float rr = r - uR * 0.92;
      vec3 ch = vec3(smoothstep(0.09, 0.0, abs(rr - 0.14)), smoothstep(0.09, 0.0, abs(rr)), smoothstep(0.09, 0.0, abs(rr + 0.14)));
      c += uC1 * (ringA * 0.75 + ringB * 0.45) + ch * 0.6;
      float tq = floor(uTime * 7.0);
      float bandId = floor(vP.y * 0.9 + tq * 3.1);
      float gb = step(0.965, h21(vec2(bandId, tq)));
      float bfw = fwidth(vP.y) * 2.0 + 0.02; float bandEdge = smoothstep(0.0, bfw, fract(vP.y * 0.9 + tq * 3.1)) * smoothstep(1.0, 1.0 - bfw, fract(vP.y * 0.9 + tq * 3.1));
      c += mix(uC1, uC2, h21(vec2(bandId, 1.7))) * gb * bandEdge * 0.1 * smoothstep(uR + 1.0, uR - 2.0, r);
      vec2 px = floor(vP * 2.4); vec2 pq = fract(vP * 2.4) - 0.5; float pf = step(0.996, h21(px + tq * 0.37));
      c += mix(uC2, uC1, h21(px)) * pf * smoothstep(0.42, 0.3, max(abs(pq.x), abs(pq.y))) * 0.5;
      c += uC1 * smoothstep(-uR, uR * 1.3, vP.y) * 0.06;
      vec2 rn = runeRing(vP, uR * 0.66, 30.0, 0.55, 0.05, uTime * 0.005);
      float gk = step(0.93, h21(vec2(floor(a * 30.0), floor(uTime * 6.0))));
      c += mix(uC1, uC2, gk) * (rn.x * 1.2 + rn.y * 0.5) * (0.75 + 0.25 * sin(uTime * 3.0 + a * 40.0));
      c *= smoothstep(uR + 2.3, uR + 1.0, r);`,
    { uniforms: { uR: { value: R }, uC1: { value: col('#ff4ae0') }, uC2: { value: col('#4ae8ff') } }, decl: 'uniform float uR; uniform vec3 uC1, uC2;\n' + GLSL_RUNE, opacity: 0.75 });
    surf(k, kGround.material, { scale: 0.8, amp: 0.1, bump: 0.03, roughVar: 0.3 });
    makeEdge(k, '#4ae8ff', { height: 2.6, wallBody: 'float gl = step(0.9, h21(vec2(floor(vUv.x * 80.0), floor(uTime * 10.0)))); c = mix(uColor, vec3(1.0, 0.3, 0.9), gl);' });

    // ── platform body + broken rim pieces drifting off toward the gate
    const glassRock = surf(k, std('#1e1834', { rough: 0.5, metal: 0.45, flat: true }), { scale: 0.9, amp: 0.4, bump: 0.08, tint: '#2a1a40', rim: '#7a3aa0', rimPow: 2.6, vein: '#4ae8ff', veinW: 0.02, pulse: 0.5 });
    k.mesh(new THREE.CylinderGeometry(GR, GR - 0.5, 1.4, k.q(32, 48, 64), 1, true), glassRock, { pos: [0, -0.7, 0] });
    k.mesh(undersideGeo(k, GR - 0.4, 26, k.q(12, 16, 20)), surf(k, std('#191428', { rough: 0.85 }), { scale: 0.25, amp: 0.55, bump: 0.3, tint: '#2a1438', rim: '#5a2a90', rimPow: 2.4, strata: 0.4, vein: '#ff4ae0', veinW: 0.025, pulse: 0.7 }), { pos: [0, -1.3, 0] });
    k.mesh(new THREE.TorusGeometry(GR - 0.05, 0.1, 6, k.q(48, 72, 96)), basic('#ff4ae0'), { rot: [Math.PI / 2, 0, 0], pos: [0, 0.03, 0] });
    const chunkN = k.q(14, 22, 32);
    const chunks = Array.from({ length: chunkN }, (_, i) => {
      const a = (i / chunkN) * TAU + k.r(-0.1, 0.1), [x, z] = ringXZ(GR + k.r(1.5, 9), a);
      return { x, z: z + (z > 0 ? k.r(0, 8) : 0), y: k.r(-4, 3), s: k.r(0.5, 1.6), sx: 1.4, sy: 0.6, sz: 1, ph: k.rnd() * 6, sp: k.r(0.08, 0.2), rx: k.rnd() * 3, ry: k.rnd() * 3, amp: 0.7 };
    });
    bobbers(k, rockGeo(0, 0.25), glassRock, chunks, { cast: true });

    // ── pylons that anchor the platform to the gate, with energy tethers
    const pyl = [[-0.62, R + 2.2], [0.62, R + 2.2], [2.3, R + 2.0], [-2.3, R + 2.0]].map(([a, r]) => { const [x, z] = ringXZ(r, a); return { x, z }; });
    k.inst(new THREE.CylinderGeometry(0.35, 0.9, 7, k.q(6, 6, 10)), surf(k, std('#2a2440', { rough: 0.35, metal: 0.85 }), { scale: 1.2, amp: 0.2, bump: 0.03, panel: 0.9, rim: '#ff4ae0', rimPow: 3.5, roughVar: 0.3 }), pyl.length, (i, d) => d.position.set(pyl[i].x, 3.5, pyl[i].z), { cast: true });
    const pylGlow = k.inst(new THREE.OctahedronGeometry(0.8, 0), glowInstMat({ ei: 1.6 }), pyl.length, (i, d) => { d.position.set(pyl[i].x, 7.6, pyl[i].z); return i < 2 ? '#ff4ae0' : '#4ae8ff'; }, { dynamic: true });
    const gateC = new THREE.Vector3(0, -2, 80), gateR = 38;
    const tetherMat = basic('#ff7af0', { additive: true, opacity: 0.35, side: THREE.DoubleSide });
    const tGeo = new THREE.CylinderGeometry(0.12, 0.35, 1, 6, 1, true); tGeo.translate(0, 0.5, 0); tGeo.rotateX(Math.PI / 2);
    for (let i = 0; i < 2; i++) {
      const from = _v.set(pyl[i].x, 7.6, pyl[i].z), to = new THREE.Vector3(gateC.x + (i ? 1 : -1) * gateR * 0.7, gateC.y + gateR * 0.25, gateC.z);
      const m = k.mesh(tGeo, tetherMat, { pos: [from.x, from.y, from.z] });
      m.scale.set(1, 1, from.distanceTo(to)); m.lookAt(to);
    }

    // ── the gate
    const gate = new THREE.Group(); gate.position.copy(gateC); gate.rotation.set(-0.06, Math.PI, 0); k.scene.add(gate);
    const ring1 = new THREE.Group(), ring2 = new THREE.Group(), gyro = new THREE.Group();
    gate.add(ring1, ring2, gyro);
    const segN = k.q(28, 40, 52);
    const darkMetal = surf(k, std('#2a2238', { rough: 0.32, metal: 0.9 }), { scale: 0.6, amp: 0.25, bump: 0.03, panel: 0.42, rim: '#6a3aa0', rimPow: 3, roughVar: 0.3 });
    k.inst(new THREE.BoxGeometry(1, 1, 1), darkMetal, segN, (i, d) => {
      const a = (i / segN) * TAU; d.position.set(Math.cos(a) * gateR, Math.sin(a) * gateR, 0); d.rotation.z = a;
      d.scale.set(i % 4 === 0 ? 4.6 : 3.2, (TAU * gateR) / segN * 0.86, i % 4 === 0 ? 4.2 : 3);
    }, { parent: ring1 });
    k.inst(new THREE.BoxGeometry(1, 1, 1), glowInstMat({ ei: 1.8 }), segN, (i, d) => {
      const a = (i / segN) * TAU; d.position.set(Math.cos(a) * (gateR - 1.7), Math.sin(a) * (gateR - 1.7), 1.6); d.rotation.z = a;
      d.scale.set(0.35, (TAU * gateR) / segN * 0.6, 0.2);
      return i % 2 ? '#ff4ae0' : '#4ae8ff';
    }, { parent: ring1 });
    k.mesh(new THREE.TorusGeometry(gateR - 4.2, 1.0, 10, k.q(64, 96, 128)), surf(k, std('#3a3050', { rough: 0.25, metal: 0.95 }), { obj: true, scale: 0.8, amp: 0.2, bump: 0.02, panel: 0.35, rim: '#4ae8ff', rimPow: 4, roughVar: 0.25 }), { parent: ring2 });
    const glowTorus = k.mesh(new THREE.TorusGeometry(gateR - 5.4, 0.28, 6, k.q(64, 96, 128)), basic('#ff9af5', { additive: true, opacity: 0.9 }), { parent: ring2 });
    const glyN = k.q(18, 24, 36);
    k.inst(new THREE.PlaneGeometry(1.9, 2.6), runePlateMat(k, { pulse: 1 }), glyN, (i, d) => {
      const a = (i / glyN) * TAU; d.position.set(Math.cos(a) * (gateR - 6.8), Math.sin(a) * (gateR - 6.8), 0.4); d.rotation.z = a - Math.PI / 2;
      return i % 3 ? '#4ae8ff' : '#ffffff';
    }, { parent: ring2 });
    k.mesh(new THREE.TorusGeometry(gateR + 4, 0.45, 6, k.q(64, 96, 128)), basic('#4ae8ff', { additive: true, opacity: 0.7 }), { parent: gyro });
    k.mesh(new THREE.TorusGeometry(gateR + 4.8, 0.2, 4, k.q(64, 96, 128)), basic('#ff4ae0', { additive: true, opacity: 0.55 }), { parent: gyro, rot: [Math.PI / 2, 0, 0] });
    const portalMat = shaderMat(k, {
      additive: true, side: THREE.DoubleSide,
      uniforms: { uA: { value: col('#ff4ae0') }, uB: { value: col('#4ae8ff') }, uC: { value: col('#fff4ff') } },
      vertex: /* glsl */`varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
      fragment: /* glsl */`uniform float uTime; uniform vec3 uA, uB, uC; varying vec2 vUv;
        ${GLSL_NOISE}
        float vort(float a, float dep, float t){
          float tw = a + dep * 0.55 + t * 0.35;
          float n = fbm3(vec3(cos(tw) * 1.6, sin(tw) * 1.6, dep * 1.2 - t * 0.9));
          float st = smoothstep(0.6, 1.0, 0.5 + 0.5 * sin(tw * 5.0 + dep * 3.0 - t * 2.0));
          return n * 0.9 + st * 0.45;
        }
        void main(){
          vec2 p = (vUv - 0.5) * 2.0; float r = length(p);
          float a = atan(p.y, p.x);
          float dep = 0.4 / max(r, 0.03);
          vec3 v = vec3(vort(a, dep, uTime), vort(a + 0.05, dep * 1.03, uTime), vort(a + 0.1, dep * 1.06, uTime));
          vec3 c = v * mix(uA, uB, 0.5 + 0.5 * sin(a * 2.0 + uTime * 0.3)) * 1.3;
          c += uC * smoothstep(0.28, 0.0, r) * 1.5;
          float bx = floor((p.x + 2.0) * 14.0);
          float bh = 0.1 + 0.28 * h21(vec2(bx, 7.0));
          float yy = 1.0 - abs(p.y);
          float city = step(yy, bh) * step(0.0, yy);
          vec2 wc = floor(vec2(p.x * 90.0, abs(p.y) * 90.0));
          float wl = step(0.72, h21(wc)) * city;
          c = mix(c, uB * 0.06 + vec3(1.0, 0.8, 0.95) * wl * 0.7, city * 0.85);
          c += uA * smoothstep(0.86, 0.99, r) * 1.6;
          float tq = floor(uTime * 9.0);
          float band = step(0.94, h21(vec2(floor(vUv.y * 48.0), tq)));
          c = mix(c, c.gbr * 1.5, band);
          c *= smoothstep(1.0, 0.97, r);
          gl_FragColor = vec4(c, 1.0);
          #include <colorspace_fragment>
        }`,
    });
    k.mesh(new THREE.CircleGeometry(gateR - 4.4, k.q(48, 64, 96)), portalMat, { parent: gate, order: 3 });
    const arcN = 12;
    const arcs = k.inst(new THREE.BoxGeometry(1, 1, 1), basic('#ffffff', { additive: true, opacity: 0.85 }), arcN, () => null, { dynamic: true, parent: gate });
    if (k.quality !== 'low') {
      const gl = new THREE.PointLight('#ff4ae0', 900, 140, 2);
      gl.position.set(0, 6, 52); k.scene.add(gl);
      k.on((dt, t) => { gl.intensity = 820 + 160 * Math.sin(t * 1.7) + (hashJS(Math.floor(t * 9)) > 0.93 ? 300 : 0); });
    }

    // ── mirrored floating cities: upright islands below, their mirror images hanging upside-down above
    const cGeo = cityGeo(k, 15, k.q(22, 32, 42), 20);
    const isl = [[-62, -30, 70, 1.2, 0.3], [70, -34, 56, 1.0, 1.4], [-18, -44, 140, 1.5, 2.6], [96, -26, 132, 1.1, 0.9]];
    const islN = k.q(3, 4, 4);
    const islands = [];
    for (let i = 0; i < islN; i++) {
      const [x, y, z, s, ry] = isl[i];
      islands.push({ x, y, z, s, ry, flip: 0 }, { x, y: 2 * -4 - y, z, s, ry, flip: 1 });
    }
    const cMat = cityMat(k, { base: '#2a2446', winA: '#ffd0f0', winB: '#8af0ff', edge: '#ff4ae0' });
    const cities = k.inst(cGeo, cMat, islands.length, () => null, { dynamic: true });
    const iRock = k.inst(undersideGeo(k, 15.5, 18, 12), surf(k, std('#1a1626', { rough: 0.92 }), { obj: true, scale: 0.45, amp: 0.6, bump: 0.35, tint: '#30223a', rim: '#7a2a70', rimPow: 4.5, strata: 0.5, vein: '#ff4ae0', veinW: 0.02, pulse: 0.6 }), islands.length, () => null, { dynamic: true });
    k.on((dt, t) => {
      for (let i = 0; i < islands.length; i++) {
        const I = islands[i], yaw = I.ry + t * 0.01, bob = Math.sin(t * 0.25 + i) * 0.8 * (I.flip ? -1 : 1);
        _d.position.set(I.x, I.y + bob, I.z); _d.rotation.set(I.flip ? Math.PI : 0, I.flip ? -yaw : yaw, 0); _d.scale.setScalar(I.s); _d.updateMatrix();
        cities.setMatrixAt(i, _d.matrix);
        _d.position.y += I.flip ? 0.8 * I.s : -0.8 * I.s; _d.updateMatrix();
        iRock.setMatrixAt(i, _d.matrix);
      }
      cities.instanceMatrix.needsUpdate = true; iRock.instanceMatrix.needsUpdate = true;
    });

    // ── glitch shards + flickering pixel blocks around the edge
    const shardN = k.q(24, 40, 60);
    const shardDefs = Array.from({ length: shardN }, (_, i) => {
      const a = k.rnd() * TAU, [x, z] = ringXZ(R + k.r(2, 15), a);
      return { x, z, y: k.r(0.6, 10), s: k.r(0.4, 1.4), ph: k.rnd() * 6, rx: k.rnd() * 3, ry: k.rnd() * 3, sp: k.r(0.2, 0.6) };
    });
    const shardGeo = new THREE.TetrahedronGeometry(1, 0); shardGeo.scale(0.35, 1.6, 1);
    const shards = k.inst(shardGeo, glowInstMat({ ei: 1.3, rough: 0.1, metal: 0.6 }), shardN, (i) => ['#ff4ae0', '#4ae8ff', '#ffffff', '#b07aff'][i % 4], { dynamic: true });
    const pixN = k.q(30, 50, 80);
    const pixDefs = Array.from({ length: pixN }, (_, i) => { const S = shardDefs[i % shardN]; return { x: S.x + k.r(-1.5, 1.5), y: S.y + k.r(-1.2, 1.2), z: S.z + k.r(-1.5, 1.5), s: k.r(0.12, 0.35), h: k.rnd() * 100 }; });
    const pix = k.inst(new THREE.BoxGeometry(1, 1, 1), basic('#ffffff', { additive: true, opacity: 0.9 }), pixN, (i) => (i % 2 ? '#ff6af0' : '#6af0ff'), { dynamic: true });
    k.on((dt, t) => {
      const tq = Math.floor(t * 8);
      for (let i = 0; i < shardN; i++) {
        const S = shardDefs[i], g = hashJS(tq * 0.37 + i * 13.7) > 0.9 ? 1 : 0;
        const jx = g ? (hashJS(tq + i) - 0.5) * 3 : 0, jy = g ? (hashJS(tq * 1.3 + i) - 0.5) * 1.5 : 0;
        _d.position.set(S.x + jx, S.y + Math.sin(t * S.sp + S.ph) * 0.6 + jy, S.z);
        _d.rotation.set(S.rx + t * S.sp * 0.5, S.ry + t * S.sp, 0);
        _d.scale.set(S.s * (g ? 2.5 : 1), S.s * (g ? 0.4 : 1), S.s);
        _d.updateMatrix(); shards.setMatrixAt(i, _d.matrix);
      }
      for (let i = 0; i < pixN; i++) {
        const P = pixDefs[i], on = hashJS(Math.floor(t * 5 + P.h) + i * 3.1) > 0.45 ? 1 : 0;
        _d.position.set(P.x, P.y, P.z); _d.rotation.set(0, 0, 0); _d.scale.setScalar(P.s * on + 0.0001);
        _d.updateMatrix(); pix.setMatrixAt(i, _d.matrix);
      }
      shards.instanceMatrix.needsUpdate = true; pix.instanceMatrix.needsUpdate = true;
      // gate motion
      ring1.rotation.z = t * 0.05; ring2.rotation.z = -t * 0.08; gyro.rotation.y = t * 0.12; gyro.rotation.x = Math.sin(t * 0.07) * 0.3;
      glowTorus.material.opacity = 0.7 + 0.3 * Math.sin(t * 2.3);
      for (let i = 0; i < arcN; i++) {
        const on = hashJS(Math.floor(t * 12) * 0.71 + i * 5.3) > 0.6;
        const a = hashJS(Math.floor(t * 12) + i * 9.1) * TAU, rr = gateR - 8 - hashJS(i + Math.floor(t * 6)) * 10;
        _d.position.set(Math.cos(a) * (rr + 2), Math.sin(a) * (rr + 2), 0.6); _d.rotation.set(0, 0, a);
        _d.scale.set(on ? 6 + rr * 0.1 : 0.0001, 0.12, 0.12); _d.updateMatrix(); arcs.setMatrixAt(i, _d.matrix);
      }
      arcs.instanceMatrix.needsUpdate = true;
      for (let i = 0; i < pyl.length; i++) {
        _d.position.set(pyl[i].x, 7.6 + Math.sin(t * 1.5 + i) * 0.25, pyl[i].z); _d.rotation.set(0, t * 1.2 + i, 0); _d.scale.setScalar(1);
        _d.updateMatrix(); pylGlow.setMatrixAt(i, _d.matrix);
      }
      pylGlow.instanceMatrix.needsUpdate = true;
      tetherMat.opacity = 0.25 + 0.15 * Math.sin(t * 4.0) + (hashJS(tq) > 0.85 ? 0.3 : 0);
    });
    particles(k, { count: k.q(100, 200, 320), half: [R + 10, 8, R + 10], vel: [0, 0.2, 0.6], sway: 0.8, size: 0.06, color: '#ff8af0', color2: '#8af0ff', opacity: 0.8, y0: -3 });
  },
};

// Original "Kurt-9" battle tank (merged, vertex-coloured). Faces +Z, ground at y=0, ~6.6 m long.
function tankParts(turretOnly = false) {
  const olive = '#4d5438', dark = '#24241f', worn = '#6a6448';
  const P = [];
  const turret = [
    { geo: new THREE.CylinderGeometry(1.15, 1.45, 0.85, 6), pos: [0, 2.05, -0.3], scale: [1, 1, 1.35], color: olive },
    { geo: new THREE.BoxGeometry(1.8, 0.7, 1.2), pos: [0, 2.05, -1.95], color: worn },
    { geo: new THREE.BoxGeometry(0.9, 0.6, 0.6), pos: [0, 2.05, 1.45], color: olive },
    { geo: new THREE.CylinderGeometry(0.13, 0.17, 4.6, 10), pos: [0, 2.1, 3.9], rot: [Math.PI / 2, 0, 0], color: dark },
    { geo: new THREE.BoxGeometry(0.42, 0.32, 0.6), pos: [0, 2.1, 6.25], color: dark },
    { geo: new THREE.CylinderGeometry(0.4, 0.42, 0.15, 10), pos: [0.35, 2.55, -0.7], color: worn },
    { geo: new THREE.CylinderGeometry(0.035, 0.035, 2.4, 4), pos: [-0.6, 3.6, -1.9], rot: [-0.2, 0, 0], color: dark },
  ];
  if (turretOnly) return turret.map((p) => ({ ...p, pos: [p.pos[0], p.pos[1] - 1.75, p.pos[2]] }));
  const sh = new THREE.Shape();
  sh.moveTo(-3.0, 0.55); sh.lineTo(2.3, 0.55); sh.lineTo(3.15, 1.05); sh.lineTo(2.2, 1.6); sh.lineTo(-2.7, 1.6); sh.lineTo(-3.1, 1.15); sh.closePath();
  const hull = new THREE.ExtrudeGeometry(sh, { depth: 2.9, bevelEnabled: false }); hull.rotateY(-Math.PI / 2); hull.translate(1.45, 0, 0);
  P.push({ geo: hull, color: olive });
  for (const s of [-1, 1]) {
    P.push({ geo: new THREE.BoxGeometry(0.85, 1.0, 6.6), pos: [s * 1.85, 0.55, 0], color: dark });
    P.push({ geo: new THREE.BoxGeometry(0.15, 0.5, 5.6), pos: [s * 2.32, 1.08, 0.1], color: worn });
    for (let i = 0; i < 6; i++) P.push({ geo: new THREE.CylinderGeometry(0.42, 0.42, 0.3, 12), pos: [s * 2.0, 0.45, -2.5 + i], rot: [0, 0, Math.PI / 2], color: '#3a3a32' });
  }
  P.push({ geo: new THREE.BoxGeometry(2.6, 0.3, 0.5), pos: [0, 1.3, -3.0], color: dark });
  return P.concat(turret);
}

// Original "Demirci" bipedal war-walker (merged), ~9.6 m tall, faces +Z.
function mechParts() {
  const steel = '#5d6168', dark = '#2a2c30', hz = '#8a6a2a';
  const B = (w, h, d) => new THREE.BoxGeometry(w, h, d);
  const P = [];
  for (const s of [-1, 1]) {
    P.push({ geo: B(1.4, 0.5, 2.3), pos: [s * 1.4, 0.25, 0.3], color: dark });
    P.push({ geo: B(0.9, 3.2, 1.1), pos: [s * 1.4, 2.0, -0.2], rot: [0.18, 0, 0], color: steel });
    P.push({ geo: new THREE.DodecahedronGeometry(0.62, 0), pos: [s * 1.4, 3.65, -0.45], color: dark });
    P.push({ geo: B(1.0, 2.6, 1.25), pos: [s * 1.4, 4.85, -0.1], rot: [-0.3, 0, 0], color: steel });
    P.push({ geo: B(1.2, 1.0, 1.4), pos: [s * 2.45, 8.4, 0], color: s > 0 ? hz : steel });
  }
  P.push({ geo: B(3.2, 1.0, 1.6), pos: [0, 6.05, 0], color: dark });
  P.push({ geo: B(3.6, 2.4, 2.6), pos: [0, 7.6, 0], color: steel });
  P.push({ geo: B(3.0, 1.2, 0.4), pos: [0, 7.95, 1.35], rot: [-0.4, 0, 0], color: steel });
  P.push({ geo: B(1.6, 0.35, 0.2), pos: [0, 8.3, 1.62], color: '#101214' });
  P.push({ geo: new THREE.CylinderGeometry(0.36, 0.42, 4.2, 10), pos: [2.6, 7.4, 1.4], rot: [Math.PI / 2, 0, 0], color: dark });
  P.push({ geo: new THREE.CylinderGeometry(0.2, 0.2, 4.6, 8), pos: [3.05, 7.0, 1.6], rot: [Math.PI / 2, 0, 0], color: dark });
  P.push({ geo: B(0.9, 3.0, 0.9), pos: [-2.6, 6.6, 0.2], color: steel });
  P.push({ geo: B(1.1, 1.0, 1.1), pos: [-2.6, 4.8, 0.3], color: dark });
  P.push({ geo: B(1.6, 1.2, 1.4), pos: [-1.0, 9.35, -0.7], color: hz });
  P.push({ geo: new THREE.CylinderGeometry(0.04, 0.04, 2.2, 4), pos: [1.1, 9.9, -1.0], color: dark });
  return P;
}

// Czech-hedgehog tank trap.
function hedgehogGeo() {
  const b = () => new THREE.BoxGeometry(0.16, 1.9, 0.16);
  const g = mergeGeos([
    { geo: b(), pos: [0, 0.62, 0], rot: [0.62, 0, 0.62] },
    { geo: b(), pos: [0, 0.62, 0], rot: [-0.62, 0, 0.62] },
    { geo: b(), pos: [0, 0.62, 0], rot: [0, 0, -0.95] },
  ]);
  g.deleteAttribute('color');
  return g;
}

// ── Devasa Savaş Alanı: cratered front line, burning tank & walker wrecks, explosions on the horizon ──
BUILDERS.savas = {
  R: 27, seed: 3303,
  grade: { exposure: 1.0, contrast: 1.15, saturation: 0.9, tint: '#ffe2c4', vignette: 0.45, bloom: 0.95 },
  build(k) {
    const R = k.R, GR = R + 12;
    const sunDir = dirAE(18, 4);
    makeSky(k, { top: '#25262c', horizon: '#9a5230', bottom: '#3a2a20', exp: 0.42, stars: 0, neb: 0,
      sunDir: sunDir.toArray(), sunColor: '#ffb070', sunSize: 0.0012, sunGlow: 0.9,
      post: `float sm = fbm3(vec3(d.x * 3.0 + uTime * 0.01, d.y * 11.0, d.z * 3.0));
             c = mix(c, vec3(0.11, 0.095, 0.085), smoothstep(0.45, 0.8, sm) * smoothstep(-0.05, 0.3, h) * 0.75);
             c += vec3(1.0, 0.35, 0.1) * exp(-abs(h) * 18.0) * 0.35 * (0.5 + 0.6 * fbm3(vec3(d.xz * 6.0, uTime * 0.05)));` });
    k.fog('#5a4232', 0.0072);
    const L = makeLights(k, { hemi: ['#c89a70', '#2a1c14', 0.6], key: ['#ffc890', 1.65, sunDir.toArray().map((v, i) => (i === 1 ? 0.55 : v))], rim: ['#7088a8', 0.55, [-0.5, 0.6, -0.7]] });

    // ── fire sources around the edge (positions reused by fire, smoke, ground light pools)
    const tanks = [], fires = [];
    const tankN = k.q(4, 5, 6);
    for (let i = 0; i < tankN; i++) {
      const a = (i / tankN) * TAU + k.r(-0.25, 0.25) + 0.3, r = R + k.r(7.2, 11), [x, z] = ringXZ(r, a);
      tanks.push({ a, r, x, z, yaw: k.r(0, TAU), pitch: k.r(-0.08, 0.12), roll: k.r(-0.1, 0.1), burn: i % 2 === 0 });
      if (i % 2 === 0 || i === 1) fires.push([x, 1.2, z, 1.6]);
    }
    const mechs = [
      { x: ringXZ(R + 9, 0.75)[0], z: ringXZ(R + 9, 0.75)[1], yaw: 3.5, pitch: 0.06, roll: -0.08, s: 1, y: -0.2 },
      { x: ringXZ(R + 10, -1.0)[0], z: ringXZ(R + 10, -1.0)[1], yaw: 0.8, pitch: -0.04, roll: 0.12, s: 1, y: -0.4 },
      { x: ringXZ(R + 9.5, 2.6)[0], z: ringXZ(R + 9.5, 2.6)[1], yaw: 2.6 + Math.PI, pitch: 0, roll: 1.45, s: 1, y: 1.4 }, // fallen, lying along the rim
      { x: -46, z: 128, yaw: 3.3, pitch: 0.05, roll: 0.1, s: 3.4, y: -1 },
      { x: 92, z: 150, yaw: 2.6, pitch: -0.1, roll: -0.25, s: 3.0, y: -2 },
    ];
    fires.push([mechs[2].x, 2.4, mechs[2].z, 2.2], [mechs[0].x, 7.5, mechs[0].z, 1.2]);
    for (let i = 0; i < k.q(3, 5, 6); i++) { const [x, z] = ringXZ(R + k.r(2.2, 6), k.rnd() * TAU); fires.push([x, 0.1, z, k.r(0.8, 1.4)]); }

    // ── ground: churned mud, tracks, craters, scorch; overlay: ember cracks + fire light pools
    const sGround = makeGround(k, {
      GR, color: '#4a3a2c', rough: 0.95, nrm: { kind: 'sand', scale: 0.9, tile: 2.6 },
      base: (D) => {
        fillBase(D, '#4b3b2d');
        blotches(D, 120, ['#3a2c20', '#5a4634', '#2e2620', '#5c5040'], 1, 6, 0.3);
        blotches(D, 260, ['#43352a', '#54443a', '#3e3226'], 0.3, 1.4, 0.35);
        speckle(D, D.S * 14, ['#2a2018', '#6a5640', '#3c3024'], 1, 4, 0.08, 0.3);
        const { g } = D;
        g.strokeStyle = 'rgba(30,22,16,0.38)';
        for (let i = 0; i < 9; i++) { // tank tracks: paired dashed arcs
          const cx = D.X(D.rnd() * 60 - 30), cy = D.X(D.rnd() * 60 - 30), rr = D.m(10 + D.rnd() * 30), a0 = D.rnd() * TAU;
          for (const off of [0, D.m(2.6)]) {
            g.lineWidth = D.m(0.7); if (g.setLineDash) g.setLineDash([D.m(0.25), D.m(0.18)]);
            g.beginPath(); g.arc(cx, cy, rr + off, a0, a0 + 1.1); g.stroke();
          }
        }
        if (g.setLineDash) g.setLineDash([]);
        for (let i = 0; i < 14; i++) { // craters (kept outside the inner fight zone)
          const a = D.rnd() * TAU, r = R * 0.55 + D.rnd() * (GR - R * 0.55), x = D.X(Math.sin(a) * r), y = D.X(Math.cos(a) * r), cr = D.m(1.5 + D.rnd() * 3.5);
          const gr = g.createRadialGradient(x, y, 0, x, y, cr * 1.4);
          gr.addColorStop(0, 'rgba(18,14,10,0.95)'); gr.addColorStop(0.55, 'rgba(36,28,20,0.85)'); gr.addColorStop(0.75, 'rgba(110,90,66,0.6)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
          g.fillStyle = gr; g.beginPath(); g.arc(x, y, cr * 1.4, 0, TAU); g.fill();
        }
        blotches(D, 30, ['#141010', '#1c1612'], 2, 6, 0.6);
        cracks(D, 22, 'rgba(20,14,10,0.7)', 0.08, 5, 2);
      },
      glow: (D) => { glowOn(D, '#ff6a1a', 8); cracks(D, 10, 'rgba(255,110,30,0.55)', 0.04, 3, 1); glowOff(D); },
    });
    surf(k, sGround.material, { scale: 1.1, amp: 0.25, bump: 0.05, tint: '#6a5038', roughVar: 0.1 });
    const fireU = [];
    for (let i = 0; i < 8; i++) { const f = fires[i % fires.length]; fireU.push(new THREE.Vector3(f[0], f[3], f[2])); }
    groundOverlay(k, GR, `
      float r = length(vP);
      float n = fbm3(vec3(vP * 0.32, 1.0));
      float crack = smoothstep(0.025, 0.0, abs(n - 0.5)) * smoothstep(uR * 0.45, uR * 1.05, r);
      float pulse = 0.55 + 0.45 * sin(uTime * 1.7 + n * 30.0);
      c += uEmber * crack * pulse * 0.6;
      float pools = 0.0;
      for (int i = 0; i < 8; i++) {
        vec3 f = uFires[i];
        float dd = length(vP - f.xz);
        pools += exp(-dd * dd / (9.0 * f.y)) * (0.75 + 0.25 * sin(uTime * (9.0 + float(i)) + float(i) * 1.7));
      }
      c += uEmber * pools * 0.35;
      c *= smoothstep(uGR, uGR - 4.0, r);`,
    { uniforms: { uR: { value: R }, uGR: { value: GR }, uEmber: { value: col('#ff7a2a') }, uFires: { value: fireU } }, decl: 'uniform float uR; uniform float uGR; uniform vec3 uEmber; uniform vec3 uFires[8];', opacity: 0.9 });
    makeEdge(k, '#ffa040', { height: 2.0, op: 0.35 });

    // ── outer terrain to the horizon (vertex-coloured, gently rising hills)
    {
      const g = new THREE.RingGeometry(GR - 0.6, 270, k.q(48, 72, 96), k.q(10, 14, 18)); g.rotateX(-Math.PI / 2);
      const p = g.attributes.position, cl = new Float32Array(p.count * 3);
      for (let i = 0; i < p.count; i++) {
        const x = p.getX(i), z = p.getZ(i), r = Math.hypot(x, z);
        const n = Math.sin(x * 0.07) * Math.cos(z * 0.06) + 0.5 * Math.sin(x * 0.19 + z * 0.13) + 0.25 * Math.sin(z * 0.41 - x * 0.27);
        const hill = Math.max(0, r - 70) * 0.07 * (0.6 + 0.4 * n);
        p.setY(i, (r < GR + 1 ? -0.04 : n * 0.35) + hill);
        _c.set('#4a3a2c').lerp(_c.clone().set(n > 0.4 ? '#2a2018' : '#5c4a36'), Math.min(1, Math.abs(n) * 0.7));
        cl[i * 3] = _c.r; cl[i * 3 + 1] = _c.g; cl[i * 3 + 2] = _c.b;
      }
      g.setAttribute('color', new THREE.BufferAttribute(cl, 3));
      g.computeVertexNormals();
      k.mesh(g, tileNormals(k, surf(k, std('#ffffff', { rough: 0.97, vc: true }), { scale: 0.18, amp: 0.45, bump: 0.5, tint: '#5a4030', roughVar: 0.05 }), { kind: 'sand', scale: 0.8, tile: 4 }, 540), { receive: true, name: 'terrain' });
    }

    // ── wrecks
    const wreckMat = surf(k, std('#ffffff', { rough: 0.7, metal: 0.45, vc: true, flat: true }), { scale: 1.3, amp: 0.55, bump: 0.05, tint: '#6a4026', roughVar: 0.35, rim: '#5a3018', rimPow: 3.5, vein: '#ff5a14', veinW: 0.012, pulse: 0.8 });
    k.inst(mergeGeos(tankParts()), wreckMat, tankN, (i, d) => {
      const T = tanks[i]; d.position.set(T.x, -0.15, T.z); d.rotation.set(T.pitch, T.yaw, T.roll);
      return T.burn ? '#4a4038' : '#9a9a88';
    }, { cast: true, receive: true, name: 'tanks' });
    const loose = [0, 2].map((ti) => { const T = tanks[ti % tankN], [x, z] = ringXZ(T.r + 4, T.a + 0.12); return { x, z, yaw: T.yaw + 2 }; });
    k.inst(mergeGeos(tankParts(true)), wreckMat, loose.length, (i, d) => {
      const T = loose[i]; d.position.set(T.x, 0.25, T.z); d.rotation.set(0.5, T.yaw, 2.6); return '#3a3430';
    }, { cast: true });
    k.inst(mergeGeos(mechParts()), wreckMat, mechs.length, (i, d) => {
      const M = mechs[i]; d.position.set(M.x, M.y, M.z); d.rotation.set(M.pitch, M.yaw, M.roll); d.scale.setScalar(M.s);
      return i === 2 ? '#5a5048' : i > 2 ? '#3a3632' : '#8c8a84';
    }, { cast: true, receive: true, name: 'mechs' });
    // walker eyes still flicker (dying reactors)
    const eyes = k.inst(new THREE.BoxGeometry(1.5, 0.28, 0.1), basic('#ff3a1a'), mechs.length, () => null, { dynamic: true });
    const eyeM = new THREE.Matrix4(), eyeL = new THREE.Matrix4().makeTranslation(0, 8.3, 1.74);

    // ── edge clutter: hedgehogs, sandbag walls, wire coils, crater rims, debris, broken walls, horizon ruins
    const steelDark = surf(k, std('#3a3832', { rough: 0.6, metal: 0.7 }), { scale: 2.0, amp: 0.45, tint: '#6a3a20', roughVar: 0.3, bump: 0.03 });
    const hhN = k.q(14, 20, 28);
    k.inst(hedgehogGeo(), steelDark, hhN, (i, d) => {
      const a = (i / hhN) * TAU + k.r(-0.05, 0.05), [x, z] = ringXZ(R + k.r(1.3, 2.6), a);
      d.position.set(x, 0, z); d.rotation.set(0, k.r(0, TAU), 0); d.scale.setScalar(k.r(0.85, 1.15));
    }, { cast: true });
    const bagGeo = new THREE.CapsuleGeometry(0.24, 0.55, 3, 8); bagGeo.rotateZ(Math.PI / 2); bagGeo.scale(1, 0.75, 1.3);
    const bags = [];
    for (let w = 0; w < k.q(3, 4, 5); w++) {
      const a0 = (w / k.q(3, 4, 5)) * TAU + 0.9, r = R + 3.4;
      for (let row = 0; row < 3; row++) for (let j = 0; j < 9; j++) {
        const a = a0 + (j - 4) * (1.05 / r) + (row % 2) * (0.5 / r), [x, z] = ringXZ(r, a);
        bags.push([x, 0.2 + row * 0.36, z, a]);
      }
    }
    k.inst(bagGeo, surf(k, std('#7a6a4c', { rough: 0.98 }), { scale: 3.5, amp: 0.35, bump: 0.04, tint: '#5a4a34' }), bags.length, (i, d) => {
      const b = bags[i]; d.position.set(b[0], b[1], b[2]); d.rotation.set(0, b[3] + Math.PI / 2 + k.r(-0.1, 0.1), k.r(-0.05, 0.05));
    }, { cast: true, receive: true });
    const coilN = k.q(30, 50, 70);
    k.inst(new THREE.TorusGeometry(0.42, 0.018, 3, 10), steelDark, coilN, (i, d) => {
      const a = (i / coilN) * TAU, [x, z] = ringXZ(R + 5.2 + Math.sin(i * 0.7) * 0.3, a);
      d.position.set(x, 0.42, z); d.rotation.set(0, a + k.r(-0.2, 0.2), 0);
    });
    const craterN = k.q(6, 9, 12);
    k.inst(new THREE.TorusGeometry(1, 0.35, 5, 16), surf(k, std('#3e3024', { rough: 1 }), { scale: 0.9, amp: 0.4, bump: 0.15, tint: '#2a2018' }), craterN, (i, d) => {
      const a = k.rnd() * TAU, [x, z] = ringXZ(R + k.r(6, 26), a), s = k.r(1.6, 3.6);
      d.position.set(x, 0, z); d.rotation.set(Math.PI / 2, 0, 0); d.scale.set(s, s, 0.6);
    }, { receive: true });
    const debN = k.q(30, 50, 80);
    k.inst(new THREE.BoxGeometry(1, 1, 1), surf(k, std('#45403a', { rough: 0.8, metal: 0.4, flat: true }), { scale: 2.2, amp: 0.45, tint: '#6a3a20', roughVar: 0.3 }), debN, (i, d) => {
      const a = k.rnd() * TAU, [x, z] = ringXZ(R + k.r(1, 22), a);
      d.position.set(x, 0.05, z); d.rotation.set(k.r(-0.5, 0.5), k.r(0, TAU), k.r(-0.5, 0.5)); d.scale.set(k.r(0.3, 1.6), k.r(0.06, 0.3), k.r(0.3, 1.2));
    }, { cast: true });
    const wallN = k.q(5, 7, 9);
    k.inst(new THREE.BoxGeometry(1, 1, 1), surf(k, std('#77706a', { rough: 0.95, flat: true }), { scale: 0.9, amp: 0.5, bump: 0.08, tint: '#4a3e34', strata: 2.2, roughVar: 0.1 }), wallN, (i, d) => {
      const a = (i / wallN) * TAU + 0.15, [x, z] = ringXZ(R + k.r(11, 16), a), h = k.r(2, 5.5);
      d.position.set(x, h / 2 - 0.3, z); d.rotation.set(0, a + Math.PI / 2 + k.r(-0.4, 0.4), k.r(-0.12, 0.12)); d.scale.set(k.r(3, 7), h, 0.5);
    }, { cast: true });
    const ruinN = k.q(16, 26, 36);
    // gutted city blocks: stepped, broken skylines with jutting girders; world-space panel seams read as floors/windows
    const ruinGeo = mergeGeos([
      { geo: new THREE.BoxGeometry(1, 1, 1), pos: [0, 0.5, 0], color: '#ffffff' },
    ].concat(k.quality !== 'high' ? [] : [
      { geo: new THREE.BoxGeometry(0.55, 0.22, 0.9), pos: [-0.22, 1.1, 0.02], rot: [0, 0, 0.06], color: '#d8d0c8' },
      { geo: new THREE.BoxGeometry(0.3, 0.12, 0.5), pos: [0.25, 1.05, -0.2], rot: [0.1, 0, -0.12], color: '#c8c0b8' },
      { geo: new THREE.BoxGeometry(0.02, 0.25, 0.02), pos: [0.45, 1.1, 0.3], rot: [0, 0, -0.4], color: '#5a5048' },
      { geo: new THREE.BoxGeometry(0.02, 0.18, 0.02), pos: [-0.05, 1.28, -0.4], rot: [0.5, 0, 0.2], color: '#5a5048' },
      { geo: new THREE.BoxGeometry(0.02, 0.3, 0.02), pos: [-0.4, 1.3, 0.35], rot: [-0.3, 0, 0.5], color: '#5a5048' },
    ]));
    k.inst(ruinGeo, surf(k, std('#ffffff', { rough: 1, vc: true }), { scale: 0.12, amp: 0.5, tint: '#2a201c', strata: 0.25, panel: k.q(0, 0.3, 0.3) }), ruinN, (i, d) => {
      const a = k.rnd() * TAU, [x, z] = ringXZ(k.r(120, 230), a), h = k.r(10, 45);
      d.position.set(x, -2, z); d.rotation.set(k.r(-0.06, 0.06), k.r(0, 3), k.r(-0.1, 0.1)); d.scale.set(k.r(8, 20), h, k.r(8, 18));
      return hashJS(i) > 0.5 ? '#3a2e28' : '#302824';
    }, { name: 'ruins' });

    // ── fire, smoke, distant explosions & horizon smoke columns (GPU billboards)
    const flames = [];
    for (const f of fires) for (let j = 0; j < 3; j++) flames.push({ x: f[0] + k.r(-0.8, 0.8), y: f[1] - 0.2, z: f[2] + k.r(-0.8, 0.8), s: f[3] * k.r(1.2, 2.0) });
    billboards(k, { kind: 'fire', count: flames.length, color: '#ffd27a', color2: '#ff3a0a', opacity: 1, place: (i) => flames[i], name: 'fires' });
    const smokeN = fires.length * k.q(5, 8, 10);
    billboards(k, { kind: 'smoke', count: smokeN, color: '#3a302a', color2: '#7a706a', opacity: 0.75, grow: [0.6, 3.4], drift: 4, spin: 0.4, speed: 0.07,
      place: (i) => { const f = fires[i % fires.length]; return { x: f[0], y: f[1] + 1.5, z: f[2], s: 2.2 + f[3], speed: k.r(0.05, 0.09), rise: k.r(16, 28) }; }, name: 'smoke' });
    const boomN = k.q(8, 12, 16);
    const booms = billboards(k, { kind: 'boom', count: boomN, color: '#ffc060', color2: '#ff4a10', opacity: 1, fogDen: 0.0028,
      place: () => { const az = k.r(-1.3, 1.3) + (k.rnd() < 0.25 ? Math.PI : 0), [x, z] = ringXZ(k.r(95, 220), az); return { x, y: k.r(3, 16), z, s: k.r(16, 34), speed: k.r(0.06, 0.13) }; }, name: 'booms' });
    billboards(k, { kind: 'smoke', count: k.q(10, 16, 24), color: '#2a2220', color2: '#5a4c44', opacity: 0.6, grow: [0.5, 2.2], drift: 10, spin: 0.15, fogDen: 0.0045,
      place: () => { const [x, z] = ringXZ(k.r(110, 210), k.r(-1.4, 1.4)); return { x, y: 2, z, s: k.r(20, 34), speed: k.r(0.012, 0.025), rise: k.r(50, 90) }; }, name: 'horizonSmoke' });

    // ── tracers arcing over the horizon (CPU, allocation-free)
    const trN = k.q(8, 14, 20);
    const trDefs = Array.from({ length: trN }, () => {
      const a0 = k.r(-1.4, 1.4), a1 = a0 + k.r(-0.8, 0.8), [x0, z0] = ringXZ(k.r(80, 160), a0), [x1, z1] = ringXZ(k.r(80, 160), a1);
      return { x0, z0, x1, z1, h: k.r(15, 45), sp: k.r(0.25, 0.6), ph: k.rnd() };
    });
    const tracers = k.inst(new THREE.BoxGeometry(0.25, 0.25, 6), basic('#ffd890', { additive: true, opacity: 0.9, fog: false }), trN, () => null, { dynamic: true });
    // burning-wreck flicker lights (only near-edge, medium/high)
    const fl = [];
    if (k.quality !== 'low') for (let i = 0; i < 2; i++) { const f = fires[i]; const l = new THREE.PointLight('#ff7a2a', 60, 26, 2); l.position.set(f[0] * 0.92, 2.5, f[2] * 0.92); k.scene.add(l); fl.push(l); }
    const bp = booms.userData.params;
    const keyBase = L.key.intensity, hemiBase = L.hemi.intensity;
    k.on((dt, t) => {
      for (let i = 0; i < trN; i++) {
        const T = trDefs[i], f = fract(t * T.sp + T.ph), f2 = Math.min(1, f + 0.02);
        const x = T.x0 + (T.x1 - T.x0) * f, z = T.z0 + (T.z1 - T.z0) * f, y = 4 * T.h * f * (1 - f);
        _d.position.set(x, y, z);
        _d.lookAt(T.x0 + (T.x1 - T.x0) * f2, 4 * T.h * f2 * (1 - f2), T.z0 + (T.z1 - T.z0) * f2);
        _d.scale.setScalar(f < 0.98 ? 1 : 0.0001); _d.updateMatrix(); tracers.setMatrixAt(i, _d.matrix);
      }
      tracers.instanceMatrix.needsUpdate = true;
      let flash = 0;
      for (let i = 0; i < boomN; i++) { const life = fract(t * bp[i * 4 + 2] + bp[i * 4 + 1] * 7.31); if (life < 0.3) { const q = 1 - life / 0.3; flash += q * q * q; } }
      L.key.intensity = keyBase + Math.min(1.2, flash * 0.5);
      L.hemi.intensity = hemiBase + Math.min(0.6, flash * 0.25);
      for (let i = 0; i < fl.length; i++) fl[i].intensity = 50 + 18 * Math.sin(t * 11 + i * 3) + 8 * Math.sin(t * 23 + i);
      for (let i = 0; i < mechs.length; i++) {
        const M = mechs[i], on = i < 3 ? (hashJS(Math.floor(t * 6) + i * 7) > 0.35 ? 1 : 0.0001) : 1;
        _d.position.set(M.x, M.y, M.z); _d.rotation.set(M.pitch, M.yaw, M.roll); _d.scale.setScalar(M.s); _d.updateMatrix();
        eyeM.multiplyMatrices(_d.matrix, eyeL); eyeM.scale(_v.set(on, on, on));
        eyes.setMatrixAt(i, eyeM);
      }
      eyes.instanceMatrix.needsUpdate = true;
    });
    particles(k, { count: k.q(100, 200, 320), half: [R + 10, 7, R + 10], vel: [0.25, -0.35, 0.1], sway: 0.9, size: 0.05, color: '#8a8078', color2: '#c8c0b8', opacity: 0.6, additive: false, name: 'ash' });
    particles(k, { count: k.q(50, 100, 160), half: [R + 8, 5, R + 8], vel: [0.1, 0.9, 0.05], sway: 0.6, size: 0.06, color: '#ffa040', color2: '#ff5a10', opacity: 0.9, name: 'embers' });
  },
};

// Vertex-coloured terrain ring from the arena edge to the horizon, hills rising with distance.
function outerTerrain(k, inner, outer, cA, cB, cC, { hill = 0.07, flatTo = 70, rough = 0.95, metal = 0.05, name = 'terrain', nrm = null } = {}) {
  const g = new THREE.RingGeometry(inner, outer, k.q(48, 72, 96), k.q(10, 14, 18)); g.rotateX(-Math.PI / 2);
  const p = g.attributes.position, cl = new Float32Array(p.count * 3);
  const A = col(cA), B = col(cB), C = col(cC);
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), z = p.getZ(i), r = Math.hypot(x, z);
    const n = Math.sin(x * 0.07) * Math.cos(z * 0.06) + 0.5 * Math.sin(x * 0.19 + z * 0.13) + 0.25 * Math.sin(z * 0.41 - x * 0.27);
    p.setY(i, (r < inner + 1.5 ? -0.04 : n * 0.35) + Math.max(0, r - flatTo) * hill * (0.6 + 0.4 * n));
    _c.copy(A).lerp(n > 0 ? B : C, Math.min(1, Math.abs(n) * 0.7));
    cl[i * 3] = _c.r; cl[i * 3 + 1] = _c.g; cl[i * 3 + 2] = _c.b;
  }
  g.setAttribute('color', new THREE.BufferAttribute(cl, 3));
  g.computeVertexNormals();
  const m = surf(k, std('#ffffff', { rough, metal, vc: true }), { scale: 0.16, amp: 0.4, bump: 0.45, roughVar: 0.15 });
  if (nrm) tileNormals(k, m, nrm, 2 * outer);
  return k.mesh(g, m, { receive: true, name });
}

// ── Kristal Gezegen: crystal spires refracting light into rainbows over a prismatic plain ──
BUILDERS.kristalg = {
  R: 23, seed: 3404,
  grade: { exposure: 0.9, contrast: 1.24, saturation: 1.22, tint: '#fbf2ff', vignette: 0.4, bloom: 1.1 },
  build(k) {
    const R = k.R, GR = R + 4;
    const sun = dirAE(-24, 11);
    makeSky(k, { top: '#101848', horizon: '#c094d8', bottom: '#4a3a70', exp: 0.42, stars: 0.05, starScale: 160, neb: 0.35, nebScale: 1.6,
      nebA: '#7af0ff', nebB: '#ff9ef6', sunDir: sun.toArray(), sunColor: '#fff0f8', sunSize: 0.0022, sunGlow: 0.7,
      post: `float sa = acos(clamp(dot(d, normalize(uSunDir)), -1.0, 1.0));
             c += hue3(sa * 2.6 + 0.1) * exp(-pow((sa - 0.38) / 0.028, 2.0)) * 0.3;
             float au = smoothstep(0.55, 0.9, fbm3(vec3(atan(d.x, d.z) * 2.0, d.y * 4.0 + uTime * 0.02, 3.0))) * smoothstep(0.1, 0.5, h);
             c += hue3(atan(d.x, d.z) * 0.3 + uTime * 0.01) * au * 0.18;` });
    k.fog('#6e5ea4', 0.0038);
    makeLights(k, { hemi: ['#b8a8f0', '#1e1838', 0.55], key: ['#fff4fa', 1.9, [sun.x, 0.8, sun.z]], rim: ['#7af0ff', 0.85, [0.6, 0.4, 0.7]] });

    const cGround = makeGround(k, {
      GR, color: '#a894c8', rough: 0.3, metal: 0.25, nrm: { kind: 'crystal', scale: 0.55, tile: 3.4 },
      base: (D) => {
        fillBase(D, '#4e4080');
        const { g, S, rnd } = D;
        const pal = ['#7e6cb4', '#3e3270', '#5a90ac', '#9a72b8', '#4e4290', '#a898d8'];
        for (let i = 0; i < 900; i++) {
          const x = rnd() * S, y = rnd() * S, s = D.m(0.6 + rnd() * 2.6);
          g.globalAlpha = 0.12 + rnd() * 0.22; g.fillStyle = pal[(rnd() * pal.length) | 0];
          g.beginPath(); g.moveTo(x, y); g.lineTo(x + (rnd() - 0.5) * s * 2, y + (rnd() - 0.5) * s * 2); g.lineTo(x + (rnd() - 0.5) * s * 2, y + (rnd() - 0.5) * s * 2); g.closePath(); g.fill();
        }
        g.globalAlpha = 1;
        speckle(D, D.S * 8, ['#ffffff', '#f0e0ff', '#e0ffff'], 1, 2, 0.1, 0.5);
        cracks(D, 18, 'rgba(255,255,255,0.35)', 0.03, 4, 2);
        circleLine(D, R * 0.5, 0.06, 'rgba(255,255,255,0.4)');
      },
      glow: (D) => {
        const cols = ['#ff6ad8', '#ffb04a', '#fff06a', '#6aff9a', '#6ad8ff', '#a06aff'];
        cols.forEach((c, i) => { glowOn(D, c, 6); circleLine(D, R + 0.7 + i * 0.12, 0.07, c); });
        glowOff(D);
      },
    });
    surf(k, cGround.material, { scale: 1.4, amp: 0.12, bump: 0.04, roughVar: 0.25 });
    groundOverlay(k, GR, `
      vec3 V = normalize(cameraPosition - vW);
      vec2 q = vP * 0.45;
      vec2 n0 = floor(q), f0 = fract(q); float md = 8.0, md2 = 8.0; vec2 mc = vec2(0.0);
      for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) {
        vec2 gg = vec2(float(i), float(j)); vec2 rr = gg + h22(n0 + gg) - f0; float dd = dot(rr, rr);
        if (dd < md) { md2 = md; md = dd; mc = n0 + gg; } else if (dd < md2) { md2 = dd; }
      }
      float edge = 1.0 - smoothstep(0.0, 0.08, sqrt(md2) - sqrt(md));
      float cid = h21(mc);
      vec3 irid = hue3(cid * 2.0 + V.y * 1.6 + dot(V.xz, vec2(0.7, 0.4)) + uTime * 0.03);
      float glint = smoothstep(0.6, 1.0, h21(mc + floor(uTime * 0.25 + cid * 3.0)));
      c += irid * (0.03 + glint * 0.16);
      c += mix(vec3(1.0), irid, 0.6) * edge * 0.13;
      vec2 cp = vP * 0.22; vec2 ii = cp; float cs = 0.0;
      for (int n = 0; n < 3; n++) {
        float tt = uTime * 0.35 * (1.0 - 3.5 / float(n + 1));
        ii = cp + vec2(cos(tt - ii.x) + sin(tt + ii.y), sin(tt - ii.y) + cos(tt + ii.x));
        cs += 1.0 / max(length(vec2(cp.x / (sin(ii.x + tt) / 0.006), cp.y / (cos(ii.y + tt) / 0.006))), 0.001);
      }
      cs /= 3.0; cs = 1.17 - pow(cs, 1.4);
      c += hue3(dot(vP, vec2(0.02, 0.03)) + uTime * 0.02) * clamp(pow(abs(cs), 7.0), 0.0, 2.0) * 0.16;
      float r = length(vP); float a = atan(vP.x, vP.y);
      c += hue3(r * 0.18 - uTime * 0.05 + a) * smoothstep(0.6, 1.0, sin(a * 7.0 + uTime * 0.1)) * smoothstep(uR * 0.7, uR, r) * 0.22;
      c *= smoothstep(uGR, uGR - 2.0, r);`,
    { uniforms: { uR: { value: R }, uGR: { value: GR } }, decl: 'uniform float uR; uniform float uGR;', opacity: k.q(0.45, 0.7, 0.85) }); // no grade/bloom on low: less additive
    makeEdge(k, '#c8f4ff', { height: 2.4, op: 0.4, wallBody: 'c = hue3(vUv.x * 3.0 + uTime * 0.05) * 0.8 + 0.2;' });
    outerTerrain(k, GR - 0.6, 270, '#6a5a98', '#8a76b8', '#4a8aa0', { hill: 0.09, rough: 0.55, metal: 0.2, nrm: { kind: 'crystal', scale: 0.5, tile: 5 } });

    // ── crystal spires: clusters at the edge + giants on the horizon (one instanced draw)
    const pal = ['#ff9ef6', '#9ef6ff', '#c8a8ff', '#fff0a0', '#a0ffd0', '#ffc0e0'];
    const spires = [];
    const clN = k.q(14, 20, 26);
    for (let c = 0; c < clN; c++) {
      const a = (c / clN) * TAU + k.r(-0.08, 0.08), r = R + k.r(2.2, 9), [x, z] = ringXZ(r, a), tint = pal[c % pal.length];
      const n = k.ri(3, 5);
      for (let j = 0; j < n; j++) {
        const main = j === 0, h = main ? k.r(5, 14) * (1 + (r - R) / 12) : k.r(1.5, 5), w = main ? h * k.r(0.16, 0.24) : h * k.r(0.22, 0.32);
        const ta = a + k.r(-1.1, 1.1), od = main ? 0 : k.r(0.6, 1.6), tm = k.r(0.25, 0.55); // small spires lean away from the arena
        spires.push({ x: x + Math.sin(ta) * od, z: z + Math.cos(ta) * od, h, w, tx: main ? k.r(-0.08, 0.08) : Math.cos(ta) * tm, tz: main ? k.r(-0.08, 0.08) : -Math.sin(ta) * tm, ry: k.rnd() * 3, tint });
      }
    }
    const giantN = k.q(16, 26, 36);
    for (let i = 0; i < giantN; i++) {
      const a = k.rnd() * TAU, r = k.r(60, 230), [x, z] = ringXZ(r, a), h = k.r(28, 120) * (0.6 + r / 300);
      spires.push({ x, z, h, w: h * k.r(0.1, 0.18), tx: k.r(-0.12, 0.12), tz: k.r(-0.12, 0.12), ry: k.rnd() * 3, tint: k.pick(pal), y: -2 });
    }
    const crMat = crystalMat(k, { light: [sun.x, 0.8, sun.z], lightCol: '#fff4fa', amb: '#5a4a80', glow: 1, disp: 1.1 });
    k.inst(spireGeo(6), crMat, spires.length, (i, d) => {
      const S = spires[i]; d.position.set(S.x, S.y ?? -0.3, S.z); d.rotation.set(S.tx, S.ry, S.tz, 'XZY'); d.scale.set(S.w, S.h, S.w);
      return S.tint;
    }, { cast: true, name: 'spires' });
    _d.rotation.order = 'XYZ';
    const pebN = k.q(30, 50, 80);
    k.inst(new THREE.OctahedronGeometry(1, 0), crMat, pebN, (i, d) => {
      const a = k.rnd() * TAU, [x, z] = ringXZ(R + k.r(0.8, 12), a), s = k.r(0.15, 0.6);
      d.position.set(x, s * 0.4, z); d.rotation.set(k.rnd() * 3, k.rnd() * 3, 0); d.scale.set(s, s * 1.8, s);
      return k.pick(pal);
    }, { name: 'pebbles' });
    // floating shards slowly orbiting the plain
    const flN = k.q(12, 20, 28);
    const fls = Array.from({ length: flN }, (_, i) => ({ r: R + k.r(3, 16), a: k.rnd() * TAU, sp: k.r(0.03, 0.08) * (i % 2 ? 1 : -1), incl: k.r(-0.12, 0.12), node: k.rnd() * TAU, y: k.r(5, 14), s: k.r(0.4, 1.3), sx: 0.5, sy: 1.6, sz: 0.5, spin: k.r(0.2, 0.6), rx: 0, color: k.pick(pal) }));
    orbiters(k, new THREE.OctahedronGeometry(1, 0), crMat, fls);

    // ── rainbow light shafts refracted from the crystal canopy (one merged additive draw)
    const beamParts = [], up = new THREE.Vector3(0, 1, 0), qd = new THREE.Quaternion();
    const beamN = k.q(5, 7, 9), spots = [];
    for (let i = 0; i < beamN; i++) {
      const a = (i / beamN) * TAU + k.r(-0.2, 0.2), [x, z] = ringXZ(R + k.r(4.5, 9), a), Lb = k.r(40, 70);
      spots.push([x, z]);
      const dir = new THREE.Vector3(Math.sin(a) * 0.45 + sun.x * 0.6, 1, Math.cos(a) * 0.45 + sun.z * 0.6).normalize();
      const g = new THREE.CylinderGeometry(0.35, k.r(2.2, 3.6), Lb, 16, 1, true); g.translate(0, Lb / 2, 0);
      qd.setFromUnitVectors(up, dir); g.applyQuaternion(qd); g.translate(x, 0, z);
      beamParts.push({ geo: g });
    }
    const beamMat = shaderMat(k, {
      additive: true, side: THREE.DoubleSide, uniforms: { uOp: { value: 0.32 } },
      vertex: /* glsl */`varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
      fragment: /* glsl */`uniform float uTime; uniform float uOp; varying vec2 vUv;
        ${GLSL_NOISE}
        void main(){
          vec3 c = hue3(vUv.x * 3.0 + uTime * 0.05);
          float along = smoothstep(0.0, 0.08, vUv.y) * smoothstep(1.0, 0.45, vUv.y);
          float shim = 0.65 + 0.35 * sin(vUv.y * 24.0 - uTime * 1.8 + vUv.x * 31.4);
          gl_FragColor = vec4(c * along * shim * uOp, 1.0);
          #include <colorspace_fragment>
        }`,
    });
    k.mesh(mergeGeos(beamParts), beamMat, { order: 8, name: 'lightShafts' });
    billboards(k, { kind: 'glow', count: beamN, color: '#ffffff', color2: '#ff9ef6', opacity: 0.35, place: (i) => ({ x: spots[i][0], y: 0.6, z: spots[i][1], s: 7 }), name: 'shaftSpots' });

    // ── sky bodies: ringed moon + small moon
    planetImpostor(k, { dir: dirAE(38, 15), dist: 300, radius: 30, a: '#e8d0ff', b: '#a0c8ff', c: '#ffffff', atm: '#ffd0f0', light: [sun.x, sun.y, sun.z], band: 14, spin: 0.008, seed: 3.0, halo: 8,
      ring: { inner: 40, outer: 66, a: '#fff0ff', b: '#a0f0ff', opacity: 0.75, rx: 1.25, ry: -0.35 }, name: 'moon' });
    planetImpostor(k, { dir: dirAE(-62, 22), dist: 300, radius: 9, a: '#a0f0e0', b: '#6ab0c0', c: '#e0fff8', atm: '#c0ffff', light: [sun.x, sun.y, sun.z], band: 6, spin: 0.015, seed: 5.0, halo: 11, tilt: -0.4, order: -881, name: 'moon2' });
    const pls = [];
    if (k.quality !== 'low') {
      for (const [a, c] of [[0.7, '#ff7ae8'], [-0.9, '#7ae8ff']]) { const [x, z] = ringXZ(R + 4, a); const l = new THREE.PointLight(c, 40, 22, 2); l.position.set(x, 3, z); k.scene.add(l); pls.push(l); }
    }
    k.on((dt, t) => {
      beamMat.uniforms.uOp.value = 0.28 + 0.06 * Math.sin(t * 0.9);
      for (let i = 0; i < pls.length; i++) pls[i].intensity = 34 + 10 * Math.sin(t * 1.3 + i * 2);
    });
    particles(k, { count: k.q(100, 200, 320), half: [R + 8, 6, R + 8], vel: [0.05, 0.12, 0.03], sway: 0.9, size: 0.05, color: '#ffffff', color2: '#ffb0f0', opacity: 0.9, name: 'glitter' });
    particles(k, { count: k.q(40, 80, 120), half: [R + 14, 10, R + 14], vel: [0.3, 0.05, 0.2], sway: 2, size: 0.09, color: '#9ef6ff', color2: '#fff0a0', opacity: 0.6, name: 'prismDust' });
  },
};

// Wrecked frigate drifting in orbit (merged, vertex-coloured), ~26 m long: flattened hex hull with a pointed prow,
// bridge tower, armour skirts, an exposed rib cage where the stern broke off, engine pods (one torn away) and masts.
function hulkGeo(lite = false) {
  const hullC = '#4a4a54', plate = '#5c5a62', dark = '#18181e', rust = '#6a3e2a', burnt = '#2a2220';
  const P = [
    { geo: new THREE.CylinderGeometry(2.3, 2.7, 15, 6), pos: [0, 0, 1.5], rot: [Math.PI / 2, 0, 0], scale: [1, 1, 0.62], color: hullC },
    { geo: new THREE.ConeGeometry(2.3, 7, 6), pos: [0, 0, 12.5], rot: [Math.PI / 2, 0, 0], scale: [1, 1, 0.62], color: plate },
    { geo: new THREE.BoxGeometry(0.35, 1.5, 11), pos: [2.45, -0.15, 2], rot: [0, 0.03, 0], color: plate },
    { geo: new THREE.BoxGeometry(0.35, 1.5, 8), pos: [-2.45, -0.15, 3.5], rot: [0, -0.03, 0.1], color: rust },
    { geo: new THREE.BoxGeometry(1.8, 1.6, 4), pos: [0, 1.9, 2.5], color: plate },
    { geo: new THREE.BoxGeometry(3.2, 0.45, 1.6), pos: [0, 2.9, 3.2], color: hullC },
    { geo: new THREE.BoxGeometry(2.6, 0.18, 0.5), pos: [0, 2.55, 4.1], color: '#8aa0b0' }, // bridge glass strip
    { geo: new THREE.BoxGeometry(0.12, 4.5, 0.12), pos: [0.5, 5, 2], rot: [0.15, 0, -0.2], color: dark },
    { geo: new THREE.BoxGeometry(0.1, 3, 0.1), pos: [-0.6, 4.2, 1.2], rot: [-0.3, 0, 0.35], color: dark },
    { geo: new THREE.BoxGeometry(5.5, 0.3, 2.4), pos: [0, -0.2, -3], rot: [0, 0, 0.05], color: dark },
    { geo: new THREE.BoxGeometry(0.5, 0.5, 14), pos: [0, -1.5, 0], color: dark }, // keel
    { geo: new THREE.CylinderGeometry(1.0, 1.3, 3.6, 10), pos: [2.6, -0.2, -5.5], rot: [Math.PI / 2, 0, 0], color: burnt },
    { geo: new THREE.CylinderGeometry(0.7, 1.0, 0.6, 10, 1, true), pos: [2.6, -0.2, -7.6], rot: [Math.PI / 2, 0, 0], color: dark },
    { geo: new THREE.CylinderGeometry(1.0, 1.3, 2.2, 10), pos: [-2.6, -0.2, -4.8], rot: [Math.PI / 2 + 0.3, 0.2, 0], color: rust },
  ];
  if (lite) return mergeGeos(P.filter((_, i) => i < 6 || i === 10 || i === 11).map((q) => (q.geo.type === 'CylinderGeometry' && q.geo.parameters.radialSegments === 10 ? { ...q, geo: (q.geo.dispose(), new THREE.CylinderGeometry(1.0, 1.3, 3.6, 6)) } : q)));
  // exposed rib cage + spine where the stern tore off
  for (let i = 0; i < 4; i++) {
    P.push({ geo: new THREE.TorusGeometry(2.25 - i * 0.12, 0.12, 4, 10, Math.PI * (1.25 - i * 0.18)), pos: [0, 0, -6.4 - i * 1.5], rot: [0, 0, -0.3 + i * 0.5], scale: [1, 0.66, 1], color: i % 2 ? rust : dark });
  }
  P.push({ geo: new THREE.BoxGeometry(0.4, 0.4, 6), pos: [0.6, 1.1, -8.5], rot: [0.08, 0, 0], color: dark });
  P.push({ geo: new THREE.BoxGeometry(2.2, 0.15, 2.6), pos: [-0.8, -0.9, -10.8], rot: [0.4, 0.5, 0.2], color: burnt }); // hanging plate
  return mergeGeos(P);
}

// ── Kara Delik Ufku: obsidian rock at the edge of an event horizon, accretion disk, orbiting debris, bent space ──
BUILDERS.karadelik = {
  R: 24, seed: 3505,
  grade: { exposure: 1.02, contrast: 1.26, saturation: 1.08, tint: '#ffe8d8', vignette: 0.5, bloom: { scale: 0.95, maxRadius: 0.2 } },
  build(k) {
    const R = k.R, GR = R + 2.2;
    const bh = dirAE(4, 4);
    const thE = 0.14; // Einstein-ring angle of the sky lensing (rad)
    makeSky(k, { top: '#020208', horizon: '#120818', bottom: '#030206', exp: 0.6, stars: 0.16, starScale: 230, neb: 0.55, nebScale: 2.0,
      nebA: '#5a2a10', nebB: '#3a1a6a', below: 0.95, sunDir: bh.toArray(), sunColor: '#000000', sunSize: 0.0, sunGlow: 0,
      decl: 'uniform vec3 uBh; uniform float uLens; uniform float uRingA; uniform vec3 uGlowCol;',
      uniforms: { uBh: { value: bh.clone() }, uLens: { value: thE * thE }, uRingA: { value: thE }, uGlowCol: { value: col('#ff9a50') } },
      pre: `vec3 d0 = d;
            float th = acos(clamp(dot(d, uBh), -1.0, 1.0));
            vec3 ax = cross(uBh, d); float axl = length(ax);
            if (axl > 1e-4) { ax /= axl; float al = min(uLens / max(th, 0.03), 1.4); d = normalize(d * cos(al) + cross(ax, d) * sin(al)); }`,
      post: `float th0 = acos(clamp(dot(d0, uBh), -1.0, 1.0));
             c += uGlowCol * (exp(-th0 * 3.2) * 0.13 + exp(-pow((th0 - uRingA) / 0.012, 2.0)) * 0.4);
             c += vec3(0.5, 0.3, 1.0) * exp(-th0 * 7.0) * 0.12;` });
    k.fog('#0a0610', 0.0045);
    const L = makeLights(k, { hemi: ['#5a4a8a', '#08060c', 0.55], key: ['#ffd0a0', 1.75, [bh.x, 0.55, bh.z]], rim: ['#8a6aff', 0.95, [-0.3, 0.5, -1]] });

    // ── black hole + accretion disk (premultiplied: shadow occludes the sky, disk emits)
    const bhMat = shaderMat(k, {
      transparent: true, depthWrite: false, side: THREE.DoubleSide,
      uniforms: { uHot: { value: col('#fff2e0') }, uMid: { value: col('#ff9a3a') }, uCool: { value: col('#a0203a') } },
      vertex: /* glsl */`varying vec2 vUv; void main(){ vUv = uv; vec4 mvPosition = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * mvPosition; ${GLSL_SKYDEPTH} }`,
      fragment: /* glsl */`uniform float uTime; uniform vec3 uHot, uMid, uCool; varying vec2 vUv;
        ${GLSL_NOISE}
        float diskTex(float rd, float ang){
          float w = 0.9 / pow(max(rd, 0.2), 1.5);
          float aa = ang + mod(uTime * w, 6.2831853);
          float n = fbm3(vec3(cos(aa) * rd * 5.0, sin(aa) * rd * 5.0, rd * 9.0));
          float streak = 0.5 + 0.5 * sin(rd * 70.0 + n * 6.0);
          return (0.35 + 0.85 * n) * (0.7 + 0.3 * streak);
        }
        vec3 diskCol(float rd){
          float x = clamp((rd - 0.24) / 0.7, 0.0, 1.0);
          return mix(mix(uHot, uMid, smoothstep(0.0, 0.3, x)), uCool, smoothstep(0.35, 1.0, x));
        }
        void main(){
          vec2 p = (vUv - 0.5) * 2.0;
          float r = length(p);
          const float RS = 0.14; const float INC = 0.2; const float RIN = 0.24; const float ROUT = 0.95;
          vec2 q = vec2(p.x, p.y / INC);
          float rd = length(q);
          float inDisk = smoothstep(RIN, RIN + 0.04, rd) * smoothstep(ROUT, ROUT - 0.3, rd);
          float dopp = 1.0 + 0.65 * (-q.x / max(rd, 0.001));
          vec3 dc = diskCol(rd) * diskTex(rd, atan(q.y, q.x)) * dopp * inDisk * 1.4 * (0.35 + 0.65 * smoothstep(0.95, 0.3, rd));
          float front = step(p.y, 0.0);
          float shadow = 1.0 - smoothstep(RS * 0.98, RS * 1.02, r);
          float lr = (r - RS * 1.05) / 0.22;
          float lensed = smoothstep(0.0, 0.08, lr) * smoothstep(1.0, 0.3, lr);
          float la = atan(p.y, p.x);
          float arcw = pow(abs(sin(la)), 0.6);
          vec3 lc = diskCol(RIN + lr * 0.5) * diskTex(RIN + lr * 0.5, la + 1.3) * lensed * arcw * 1.3 * (1.0 + 0.5 * (-p.x / max(r, 0.001)));
          float ring = exp(-pow((r - RS * 1.06) / 0.006, 2.0)) * 2.2 + exp(-pow((r - RS * 1.06) / 0.03, 2.0)) * 0.5;
          vec3 c = (dc * (1.0 - front) + lc + uHot * ring) * (1.0 - shadow) + dc * front;
          c += uMid * exp(-r * 3.5) * 0.3 * (1.0 - shadow);
          float jet = exp(-abs(p.x) * 45.0) * smoothstep(RS, RS * 2.2, abs(p.y)) * exp(-abs(p.y) * 2.2) * 0.45;
          c += vec3(0.6, 0.7, 1.0) * jet * (0.8 + 0.2 * sin(uTime * 3.0 + p.y * 20.0));
          float fade = smoothstep(1.0, 0.82, r);
          float a = max(shadow, inDisk * front * 0.35) * fade;
          gl_FragColor = vec4(c * fade, a);
          #include <colorspace_fragment>
        }`,
    });
    bhMat.premultipliedAlpha = true;
    const bhQ = k.mesh(new THREE.PlaneGeometry(480, 480), bhMat, { noCull: true, order: -850, name: 'blackHole' });
    bhQ.position.copy(bh).multiplyScalar(330); bhQ.lookAt(0, 0, 0); bhQ.rotateZ(0.18);

    // ── ground: obsidian with disk-lit cracks; overlay: inward gravity ripples + faint spiral
    const bGround = makeGround(k, {
      GR, color: '#141018', rough: 0.25, metal: 0.5, nrm: { kind: 'stone', scale: 0.4, tile: 2.8 },
      base: (D) => {
        fillBase(D, '#120e16');
        blotches(D, 60, ['#08060a', '#221a28', '#1a1420', '#2a1e1a'], 1, 6, 0.6);
        speckle(D, D.S * 8, ['#050406', '#302838', '#3a2a24'], 1, 3, 0.06, 0.3);
        cracks(D, 26, 'rgba(4,2,6,0.9)', 0.1, 6, 2);
        circleLine(D, R * 0.35, 0.3, '#1e1824'); circleLine(D, R * 0.7, 0.3, '#1e1824');
      },
      glow: (D) => {
        glowOn(D, '#ff7a2a', 14); cracks(D, 14, 'rgba(255,122,42,0.75)', 0.06, 5, 2);
        glowOn(D, '#a070ff', 10); circleLine(D, R * 0.94, 0.08, 'rgba(160,112,255,0.8)');
        glowOff(D);
      },
    });
    surf(k, bGround.material, { scale: 0.9, amp: 0.15, bump: 0.05, roughVar: 0.3, rim: '#3a1a10', rimPow: 4 });
    groundOverlay(k, GR, `
      float r = length(vP); float a = atan(vP.x, vP.y);
      float rip = pow(0.5 + 0.5 * sin(r * 1.5 + uTime * 2.2), 14.0) * smoothstep(1.5, 5.0, r);
      float rip2 = pow(0.5 + 0.5 * sin(r * 0.7 + uTime * 1.1 + 1.0), 10.0);
      float sp = pow(0.5 + 0.5 * sin(a * 2.0 + log(max(r, 0.5)) * 4.0 - uTime * 0.4), 6.0) * smoothstep(2.0, uR, r);
      c += uC1 * rip * 0.4 + uC2 * rip2 * 0.18 + mix(uC1, uC2, 0.5) * sp * 0.12;
      float n = fbm3(vec3(vP * 0.3, 2.0));
      float crack = smoothstep(0.02, 0.0, abs(n - 0.5));
      c += uC1 * crack * (0.25 + 0.75 * pow(0.5 + 0.5 * sin(r * 1.5 + uTime * 2.2), 4.0)) * 0.6;
      c += uC1 * smoothstep(-uR, uR * 1.4, vP.y) * 0.05;
      c *= smoothstep(uR + 2.1, uR + 0.8, r);`,
    { uniforms: { uR: { value: R }, uC1: { value: col('#ff8a3a') }, uC2: { value: col('#9a6aff') } }, decl: 'uniform float uR; uniform vec3 uC1, uC2;', opacity: 0.85 });
    makeEdge(k, '#b088ff', { height: 3, op: 0.5, wallBody: 'float wv = sin(vUv.x * 6.2831 * 12.0 + uTime * 1.5 + sin(vUv.y * 10.0 - uTime * 3.0) * 2.0); c = mix(uColor, vec3(1.0, 0.55, 0.25), 0.5 + 0.5 * wv);' });

    // ── platform body
    const obsid = surf(k, std('#17121c', { rough: 0.3, metal: 0.45, flat: true }), { scale: 0.8, amp: 0.4, bump: 0.06, tint: '#2a1a24', roughVar: 0.35, rim: '#ff7a2a', rimPow: 4.5, vein: '#ff6a1a', veinW: 0.018, pulse: 0.9 });
    k.mesh(new THREE.CylinderGeometry(GR, GR - 0.6, 1.6, k.q(24, 36, 48), 1, true), obsid, { pos: [0, -0.8, 0] });
    k.mesh(undersideGeo(k, GR - 0.5, 32, k.q(12, 16, 22)), surf(k, std('#110d14', { rough: 0.85 }), { scale: 0.22, amp: 0.5, bump: 0.35, tint: '#241418', rim: '#ff6a2a', rimPow: 3, strata: 0.3, vein: '#ff7a2a', veinW: 0.025, pulse: 0.8 }), { pos: [0, -1.5, 0] });
    const spikeN = k.q(14, 22, 30);
    k.inst(new THREE.ConeGeometry(0.6, 1, 5), obsid, spikeN, (i, d) => {
      const a = (i / spikeN) * TAU + k.r(-0.08, 0.08), [x, z] = ringXZ(GR - 0.4 + k.r(0, 1.2), a), h = k.r(1.5, 5);
      d.position.set(x, h / 2 - 0.4, z); d.rotation.set(Math.cos(a) * 0.35, 0, -Math.sin(a) * 0.35); d.scale.set(k.r(0.7, 1.4), h, k.r(0.7, 1.4));
    }, { cast: true });
    const veins = k.inst(new THREE.BoxGeometry(1, 1, 1), glowInstMat({ ei: 1.4 }), spikeN, (i, d) => {
      const a = (i / spikeN) * TAU + 0.11, [x, z] = ringXZ(GR + 0.05, a);
      d.position.set(x, -0.5, z); d.rotation.y = a; d.scale.set(0.12, 1.2, 0.06); return i % 3 ? '#ff7a2a' : '#a070ff';
    });

    // ── orbiting debris (rocks + hull plates), drifting frigate hulks
    const rockN = k.q(24, 40, 56), plateN = k.q(12, 20, 30);
    const rocks = Array.from({ length: rockN }, (_, i) => ({ r: R + k.r(5, 40), a: k.rnd() * TAU, sp: k.r(0.02, 0.07) * (1 - i / rockN * 0.4), incl: k.r(-0.35, 0.35), node: k.rnd() * TAU, y: k.r(-3, 6), s: k.r(0.4, 2.2), spin: k.r(0.1, 0.5), rx: k.rnd() * 3 }));
    orbiters(k, rockGeo(k.q(0, 0, 2), 0.32), surf(k, std('#2a2228', { rough: 0.85 }), { obj: true, scale: 1.8, amp: 0.55, bump: 0.3, tint: '#3a2820', rim: '#ff8a3a', rimPow: 3.6 }), rocks, { cast: true });
    const plates = Array.from({ length: plateN }, () => ({ r: R + k.r(6, 30), a: k.rnd() * TAU, sp: k.r(0.03, 0.08), incl: k.r(-0.4, 0.4), node: k.rnd() * TAU, y: k.r(-2, 8), s: k.r(0.8, 2.2), sx: 1.6, sy: 0.08, sz: 1, spin: k.r(0.2, 0.7), rx: k.rnd() * 3 }));
    orbiters(k, new THREE.BoxGeometry(1, 1, 1), surf(k, std('#4a4a52', { rough: 0.45, metal: 0.8, flat: true }), { obj: true, scale: 3, amp: 0.4, panel: 2.0, tint: '#6a4a3a', roughVar: 0.3, rim: '#ff9a50', rimPow: 3 }), plates);
    const hulks = Array.from({ length: k.q(2, 3, 3) }, (_, i) => ({ r: 80 + i * 22, a: i * 2.1 + 0.5, sp: 0.008 + i * 0.002, incl: 0.15 - i * 0.12, node: i * 1.3, y: -6 + i * 8, s: 1 + i * 0.25, spin: 0.02, rx: 0.4, color: i === 1 ? '#8a7a70' : '#ffffff' }));
    orbiters(k, hulkGeo(k.quality !== 'high'), surf(k, std('#ffffff', { rough: 0.6, metal: 0.6, vc: true, flat: true }), { obj: true, scale: 0.8, amp: 0.45, panel: 0.6, tint: '#6a4030', roughVar: 0.3, rim: '#ff8a3a', rimPow: 3 }), hulks);

    // ── spaghettified stream: rock fragments torn off the rim, spiralling toward the hole
    const bhFar = bh.clone().multiplyScalar(170);
    const strN = k.q(16, 28, 40);
    const strDefs = Array.from({ length: strN }, (_, i) => { const a = k.r(-0.7, 0.7), [x, z] = ringXZ(GR + k.r(0.5, 3), a); return { x, z, ph: i / strN, sp: k.r(0.025, 0.045), s: k.r(0.3, 0.9), sw: k.r(4, 9), rot: k.rnd() * TAU }; });
    const stream = k.inst(rockGeo(0, 0.3, 1, 1, 1, 2.0), surf(k, std('#3a2a26', { rough: 0.8, emissive: '#ff5a1a', ei: 0.25 }), { obj: true, scale: 2.5, amp: 0.5, rim: '#ffb070', rimPow: 2 }), strN, () => null, { dynamic: true });
    // ── warp streaks: light bent and pulled toward the horizon
    const wN = k.q(24, 40, 60);
    const wDefs = Array.from({ length: wN }, () => { const a = k.rnd() * TAU, e = k.r(-0.4, 0.6), r = k.r(70, 150); return { x: Math.sin(a) * Math.cos(e) * r, y: Math.sin(e) * r, z: Math.cos(a) * Math.cos(e) * r, ph: k.rnd(), sp: k.r(0.04, 0.09) }; });
    const streaks = k.inst(new THREE.BoxGeometry(0.07, 0.07, 1), basic('#ffd8b0', { additive: true, opacity: 0.42, fog: false }), wN, () => null, { dynamic: true, order: -700 });
    const tmpA = new THREE.Vector3(), tmpB = new THREE.Vector3();
    const keyBase = L.key.intensity;
    let accent = null;
    if (k.quality !== 'low') { accent = new THREE.PointLight('#ff8a3a', 70, 40, 2); accent.position.set(bh.x * (R - 2), 3, bh.z * (R - 2)); k.scene.add(accent); }
    k.on((dt, t) => {
      for (let i = 0; i < strN; i++) {
        const S = strDefs[i], f = fract(t * S.sp + S.ph), e = f * f * (1.6 - 0.6 * f);
        tmpA.set(S.x, -0.5, S.z).lerp(bhFar, e);
        const sw = S.sw * (1 - f) * Math.min(1, Math.max(0, f - 0.2) * 5), an = S.rot + f * 9;
        _d.position.set(tmpA.x + Math.cos(an) * sw, tmpA.y + Math.sin(an) * sw * 0.6 + f * 6, tmpA.z);
        tmpB.copy(bhFar);
        _d.lookAt(tmpB);
        const st = 1 + f * 5;
        _d.scale.set(S.s * (1 - f * 0.8), S.s * (1 - f * 0.8), S.s * st * (1 - f * 0.5));
        _d.updateMatrix(); stream.setMatrixAt(i, _d.matrix);
      }
      stream.instanceMatrix.needsUpdate = true;
      for (let i = 0; i < wN; i++) {
        const W = wDefs[i], f = fract(t * W.sp + W.ph), e = f * f;
        tmpA.set(W.x, W.y, W.z).lerp(bhFar, e);
        _d.position.copy(tmpA); _d.lookAt(bhFar);
        const len = 2 + e * 40;
        _d.scale.set(1 + f, 1 + f, len * Math.min(1, (1 - f) * 8)); _d.updateMatrix(); streaks.setMatrixAt(i, _d.matrix);
      }
      streaks.instanceMatrix.needsUpdate = true;
      _d.rotation.set(0, 0, 0);
      L.key.intensity = keyBase + 0.12 * Math.sin(t * 0.9) + 0.06 * Math.sin(t * 2.3);
      veins.material.emissiveIntensity = 1.1 + 0.4 * Math.sin(t * 2.2);
      if (accent) accent.intensity = 60 + 15 * Math.sin(t * 1.4);
    });
    particles(k, { count: k.q(100, 200, 320), half: [R + 10, 8, R + 10], vel: [0.05, 0.3, 0.45], sway: 1.0, size: 0.06, color: '#ffb070', color2: '#b090ff', opacity: 0.8, y0: -4 });
    particles(k, { count: k.q(30, 60, 90), half: [R + 2, 2.5, R + 2], vel: [0, 0.6, 0.1], sway: 0.3, size: 0.08, color: '#ff8a3a', color2: '#ffe0b0', opacity: 0.7, name: 'liftDust' });
  },
};


// ───────────────────────────────────────────── public API ─────────────────────────────────────────────

export function buildArena3(id, quality = 'high') {
  if (quality !== 'low' && quality !== 'medium' && quality !== 'high') quality = 'high';
  const key = BUILDERS[id] ? id : 'kozmos';
  const B = BUILDERS[key];
  const scene = new THREE.Scene();
  scene.name = 'arena:' + key;
  const k = makeKit(scene, quality, B.seed, B.R);
  B.build(k);
  if (scene.fog) scene.background = scene.fog.color.clone();
  scene.userData.arena = key;
  if (B.grade) scene.userData.grade = { ...B.grade };
  for (const fn of k.updaters) { fn(0, 0); fn(0, 0); }
  const { spawnPoints, heroSpawn } = spawnLayout(B.R);
  let disposed = false;
  return {
    id: key,
    name: ARENAS3[key].name,
    scene,
    bounds: { radius: B.R },
    spawnPoints,
    heroSpawn,
    update(dt = 0, t) {
      if (disposed) return;
      if (!(dt >= 0) || dt > 1) dt = Math.min(Math.max(dt || 0, 0), 0.1);
      const time = t != null && isFinite(t) ? t : k.T.value + dt;
      k.T.value = time;
      for (const fn of k.updaters) fn(dt, time);
    },
    dispose() {
      if (disposed) return;
      disposed = true;
      const mats = new Set(), geos = new Set(), texs = new Set(k.textures);
      scene.traverse((o) => {
        if (o.geometry) geos.add(o.geometry);
        if (o.material) (Array.isArray(o.material) ? o.material : [o.material]).forEach((m) => mats.add(m));
        if (o.isInstancedMesh && o.dispose) o.dispose();
        if (o.isLight && o.shadow && o.shadow.map) o.shadow.map.dispose();
      });
      for (const m of mats) {
        for (const v of Object.values(m)) if (v && v.isTexture) texs.add(v);
        if (m.uniforms) for (const u of Object.values(m.uniforms)) if (u && u.value && u.value.isTexture) texs.add(u.value);
        m.dispose();
      }
      for (const g of geos) g.dispose();
      for (const t of texs) t.dispose();
      scene.clear();
      k.updaters.length = 0;
    },
  };
}
