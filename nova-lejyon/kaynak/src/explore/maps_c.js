// src/explore/maps_c.js — Keşif haritaları C (agent: maps-c)
// Three large explorable maps for the "Keşif" mode (CONTRACT_V2 §8):
//   gezegen_x  Zeyra-9 (yabancı gezegen)  280×280 m  noise hills, alien flora, 3 crystal caves, crashed ship, 3 lakes
//   tapinak_k  Solmira Tapınak Kompleksi  220×220 m  stepped ziggurat with stairs, 4 temples, courtyards, deity statues,
//                                                    3 hidden chambers (sunken crypt, sealed room, summit sanctum)
//   kozmik_b   Bulutsu Takımadası          ~240×250 m 10 floating islands joined by light bridges over a nebula void (killY)
//
// export const MAPS = { id: { id, name, desc, size, killY?, build(quality) → MapInstance } }
// MapInstance = { scene, colliders:[{min:Vector3,max:Vector3}], heightAt(x,z) → y, spawn:Vector3, spawnFacing, pois:[Poi],
//                 bounds:{minX,maxX,minZ,maxZ}, size, killY, landmarks:[{name,pos:[x,z]}], update(dt,t,player?),
//                 open(poiId), setCollected(poiId|ids), dispose() }
// Poi = { id, type:'chest'|'secret'|'npc'|'portal'|'lore', pos:Vector3 (on the ground), radius (interact m), obj:Object3D, data }
//   chest  data: { name, rarity:1..3, rewards:{gold,crystals,items?,shards?} }
//   secret data: { name, hint, hidden:true, rewards }            (relic glows faintly; obj hidden by setCollected/open)
//   npc    data: { npcId, name, title, questId:'qc_N', lines:[...], hasModel:true }   (map already builds the figure)
//   portal data: { name, desc, recPower, config:{mode:'explore', title, arena, arenaFallback, waves, enemyLevel, objective}, rewards }
//   lore   data: { title, text }
// Ground model: heightAt() = walkable top surface (terrain, terraces, stairs, islands, bridges). Colliders are solid AABBs with real
// min.y/max.y (vertical sides of terraces/walls/rocks), so the engine should only push the player out when its y-range overlaps.
// kozmik_b: heightAt() returns VOID_Y (-1000) above the void; falling below map.killY (-45) should respawn the player.
// Also exported: NPCS_C (static NPC + suggested quest data for quests.js), POI_IDS_C(mapId), VOID_Y.
// No DOM access at all; everything is procedural three.js (merged / instanced geometry to stay ≤ 220 draw calls high, ≤ 120 low).
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import * as Heroes from '../data/heroes.js';
import * as TX from '../models/textures.js';   // ground detail maps (canvas: browser only, null in Node)

const TAU = Math.PI * 2;
export const VOID_Y = -1000;

// ───────────────────────────────────────── math / noise ─────────────────────────────────────────
function mulberry(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function hash2(ix, iz, seed) {
  let h = Math.imul(ix | 0, 374761393) ^ Math.imul(iz | 0, 668265263) ^ Math.imul(seed | 0, 1442695041);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
function vnoise(x, z, seed) {
  const ix = Math.floor(x), iz = Math.floor(z);
  let fx = x - ix, fz = z - iz;
  fx = fx * fx * (3 - 2 * fx); fz = fz * fz * (3 - 2 * fz);
  const a = hash2(ix, iz, seed), b = hash2(ix + 1, iz, seed), c = hash2(ix, iz + 1, seed), d = hash2(ix + 1, iz + 1, seed);
  return a + (b - a) * fx + (c - a) * fz + (a - b - c + d) * fx * fz;
}
function fbm(x, z, seed, oct = 5) {
  let v = 0, a = 0.5, f = 1, n = 0;
  for (let i = 0; i < oct; i++) { v += a * vnoise(x * f, z * f, seed + i * 31); n += a; a *= 0.5; f *= 2.03; }
  return v / n;
}
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const lerp = (a, b, t) => a + (b - a) * t;
// smoothstep that also works with e0 > e1 (falling edge)
function sstep(e0, e1, x) { const t = clamp((x - e0) / (e1 - e0), 0, 1); return t * t * (3 - 2 * t); }
const dist2 = (x, z, cx, cz) => Math.hypot(x - cx, z - cz);
// distance from point to segment in xz + param t
function segDist(x, z, ax, az, bx, bz) {
  const dx = bx - ax, dz = bz - az, L2 = dx * dx + dz * dz || 1;
  const t = clamp(((x - ax) * dx + (z - az) * dz) / L2, 0, 1);
  return { d: Math.hypot(x - (ax + dx * t), z - (az + dz * t)), t };
}
function flatten(h, x, z, cx, cz, rIn, rOut, target) {
  const d = dist2(x, z, cx, cz);
  if (d >= rOut) return h;
  return lerp(h, target, sstep(rOut, rIn, d));
}
function rectFlatten(h, x, z, x0, x1, z0, z1, blend, target) {
  const dx = Math.max(x0 - x, 0, x - x1), dz = Math.max(z0 - z, 0, z - z1);
  const d = Math.hypot(dx, dz);
  if (d >= blend) return h;
  return lerp(h, target, sstep(blend, 0, d));
}

// Height grid (exact triangle interpolation that matches the rendered terrain mesh).
function makeGrid(size, seg, fn) {
  const n = seg + 1, s = size / seg, half = size / 2, h = new Float32Array(n * n);
  for (let iz = 0; iz < n; iz++) for (let ix = 0; ix < n; ix++) h[iz * n + ix] = fn(-half + ix * s, -half + iz * s);
  function sample(x, z) {
    const gx = clamp((x + half) / s, 0, seg - 1e-6), gz = clamp((z + half) / s, 0, seg - 1e-6);
    const ix = Math.floor(gx), iz = Math.floor(gz), fx = gx - ix, fz = gz - iz;
    const h00 = h[iz * n + ix], h10 = h[iz * n + ix + 1], h01 = h[(iz + 1) * n + ix], h11 = h[(iz + 1) * n + ix + 1];
    if (fx + fz <= 1) return h00 + (h10 - h00) * fx + (h01 - h00) * fz;
    return h11 + (h01 - h11) * (1 - fx) + (h10 - h11) * (1 - fz);
  }
  return { n, s, half, seg, size, h, sample };
}

// ───────────────────────────────────────── geometry helpers ─────────────────────────────────────────
const _m4 = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _v = new THREE.Vector3(), _s = new THREE.Vector3();
const _col = new THREE.Color();
function matOf(p = [0, 0, 0], r = [0, 0, 0], s = 1) {
  _e.set(r[0] || 0, r[1] || 0, r[2] || 0, r[3] || 'XYZ');
  _q.setFromEuler(_e);
  if (typeof s === 'number') _s.set(s, s, s); else _s.set(s[0], s[1], s[2]);
  return _m4.compose(_v.set(p[0], p[1], p[2]), _q, _s);
}
// Allocation-free matrix compose for per-frame instance updates.
function setM(m, x, y, z, rx, ry, rz, sx, sy, sz) {
  _e.set(rx, ry, rz, 'XYZ'); _q.setFromEuler(_e); _v.set(x, y, z); _s.set(sx, sy, sz);
  return m.compose(_v, _q, _s);
}
// Bakes a primitive: non-indexed, position+normal+color only, transformed.
function bake(geo, p, r, s, color) {
  let g = geo.index ? geo.toNonIndexed() : geo.clone();
  for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal') g.deleteAttribute(k);
  if (!g.attributes.normal) g.computeVertexNormals();
  g.applyMatrix4(matOf(p, r, s));
  const n = g.attributes.position.count, arr = new Float32Array(n * 3);
  _col.set(color ?? 0xffffff);
  for (let i = 0; i < n; i++) { arr[i * 3] = _col.r; arr[i * 3 + 1] = _col.g; arr[i * 3 + 2] = _col.b; }
  g.setAttribute('color', new THREE.BufferAttribute(arr, 3));
  return g;
}
// Merges already-baked geometries (all must have position/normal/color, non-indexed), optionally transforming each.
function mergeGeos(list) {
  const ok = list.filter(Boolean);
  const m = ok.length ? mergeGeometries(ok, false) : new THREE.BufferGeometry();
  ok.forEach((g) => g.dispose());
  return m || new THREE.BufferGeometry();
}
// parts: [{g, p, r, s, c}] → one merged geometry with vertex colors
function mergeParts(parts) {
  const list = parts.map((o) => bake(o.g, o.p, o.r, o.s ?? 1, o.c));
  const m = list.length ? mergeGeometries(list, false) : new THREE.BufferGeometry();
  list.forEach((g) => g.dispose());
  return m || new THREE.BufferGeometry();
}
// Shared unit primitives (disposed with the map instance).
function primitives() {
  return {
    box: new THREE.BoxGeometry(1, 1, 1),
    cyl: new THREE.CylinderGeometry(0.5, 0.5, 1, 10),
    cyl6: new THREE.CylinderGeometry(0.5, 0.5, 1, 6),
    cone: new THREE.ConeGeometry(0.5, 1, 8),
    cone5: new THREE.ConeGeometry(0.5, 1, 5),
    sph: new THREE.SphereGeometry(0.5, 12, 8),
    sphLo: new THREE.SphereGeometry(0.5, 7, 5),
    hemi: new THREE.SphereGeometry(0.5, 14, 6, 0, TAU, 0, Math.PI / 2),
    ico: new THREE.IcosahedronGeometry(0.5, 0),
    ico1: new THREE.IcosahedronGeometry(0.5, 1),
    dode: new THREE.DodecahedronGeometry(0.5, 0),
    oct: new THREE.OctahedronGeometry(0.5, 0),
    torus: new THREE.TorusGeometry(0.5, 0.06, 8, 32),
    tet: new THREE.TetrahedronGeometry(0.5, 0),
    torusFat: new THREE.TorusGeometry(0.5, 0.17, 8, 24),
    arc: new THREE.TorusGeometry(0.5, 0.09, 6, 18, Math.PI * 1.25),
    prism: new THREE.CylinderGeometry(0.5, 0.5, 1, 3),
  };
}

// ───────────────────────────────────────── shaders ─────────────────────────────────────────
const SKY_VS = /* glsl */`
varying vec3 vDir;
void main() {
  vDir = normalize(position);
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  float nzc = clamp(gl_Position.z / gl_Position.w, -1.0, 1.0);
  gl_Position.z = (0.9997 + nzc * 0.0001) * gl_Position.w;
}`;
const SKY_FS = /* glsl */`
#ifndef NL_OCT
#define NL_OCT 4
#endif
uniform vec3 uTop; uniform vec3 uHor; uniform vec3 uBot; uniform vec3 uSunDir; uniform vec3 uSunCol;
uniform vec3 uPlanetDir; uniform vec3 uPlanetCol; uniform float uTime; uniform float uNebula; uniform float uPlanet; uniform float uStars;
uniform vec3 uNebA; uniform vec3 uNebB; uniform float uClouds; uniform vec3 uCloudCol; uniform vec3 uCloudShade;
varying vec3 vDir;
float h3(vec3 p) { p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float n3(vec3 x) {
  vec3 i = floor(x); vec3 f = fract(x); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(h3(i), h3(i + vec3(1.0, 0.0, 0.0)), f.x), mix(h3(i + vec3(0.0, 1.0, 0.0)), h3(i + vec3(1.0, 1.0, 0.0)), f.x), f.y),
             mix(mix(h3(i + vec3(0.0, 0.0, 1.0)), h3(i + vec3(1.0, 0.0, 1.0)), f.x), mix(h3(i + vec3(0.0, 1.0, 1.0)), h3(i + vec3(1.0, 1.0, 1.0)), f.x), f.y), f.z);
}
float fbm3(vec3 p) { float v = 0.0; float a = 0.5; for (int i = 0; i < NL_OCT; i++) { v += a * n3(p); p = p * 2.02 + vec3(1.7, 9.2, 3.1); a *= 0.5; } return v * (1.0 + 0.5 / float(NL_OCT)); }
// round point stars: one candidate per cell, soft disc, twinkle
float starL(vec3 d, float k, float thr, float sz) {
  vec3 p = d * k; vec3 c = floor(p); float h = h3(c);
  if (h < thr) return 0.0;
  vec3 o = vec3(h3(c + 11.3), h3(c + 27.1), h3(c + 41.7)) * 0.7 + 0.15;
  float r = length(p - c - o);
  float tw = 0.75 + 0.25 * sin(uTime * (1.5 + h * 4.0) + h * 40.0);
  return smoothstep(sz, 0.0, r) * (h - thr) / (1.0 - thr) * tw;
}
void main() {
  vec3 d = normalize(vDir);
  float y = d.y;
  vec3 col = y > 0.0 ? mix(uHor, uTop, pow(clamp(y, 0.0, 1.0), 0.55)) : mix(uHor, uBot, pow(clamp(-y, 0.0, 1.0), 0.5));
  float sd = max(dot(d, normalize(uSunDir)), 0.0);
  // horizon haze brightens toward the sun
  col += uSunCol * pow(sd, 3.0) * 0.12 * (1.0 - abs(y));
  float band = exp(-pow(dot(d, normalize(vec3(0.35, 1.0, 0.25))) * 2.3, 2.0));
  if (uNebula > 0.0) {
    float w = n3(d * 3.1 + vec3(0.0, uTime * 0.003, 0.0));
    float n = fbm3(d * 2.3 + vec3(w * 0.9, -w * 0.6, w * 0.5));
    float n2 = fbm3(d * 5.2 - 4.0 + n * 1.7);
    float gas = smoothstep(0.34, 0.86, n);
    vec3 neb = mix(uNebA, uNebB, smoothstep(0.32, 0.72, n2)) * gas;
    neb += mix(uNebB, vec3(1.0, 0.75, 0.95), 0.35) * pow(gas, 3.0) * smoothstep(0.45, 0.8, n2) * 1.3;
#ifdef NL_HQ
    float dust = fbm3(d * 8.5 + 11.0 + n * 0.8);
    float far = fbm3(d * 1.2 + 21.0);
    neb *= 1.0 - smoothstep(0.42, 0.7, dust) * 0.8;
    col += mix(uNebA, uNebB, far) * smoothstep(0.4, 0.9, far) * 0.18 * uNebula;
#else
    neb *= 1.0 - smoothstep(0.55, 0.8, n2 * 0.6 + w * 0.5) * 0.6;
#endif
    col += neb * uNebula * (0.35 + 0.95 * band);
  }
  if (uClouds > 0.0 && y > -0.02) {
    vec2 cp = d.xz / (y + 0.16) * 1.3 + vec2(uTime * 0.006, uTime * 0.002);
    float c1 = fbm3(vec3(cp, 0.5));
    float cov = smoothstep(0.5, 0.78, c1) * smoothstep(-0.02, 0.18, y) * uClouds;
    float lit = clamp(0.55 + (n3(vec3(cp * 2.0 + normalize(uSunDir).xz * 0.6, 3.0)) - c1) * 2.2, 0.0, 1.0);
    vec3 cc = mix(uCloudShade, uCloudCol, lit) + uSunCol * pow(sd, 6.0) * 0.5 * cov;
    col = mix(col, cc, cov * 0.85);
  }
  float sv = clamp(y + 0.35, 0.0, 1.0) * uStars;
  vec3 sCol = mix(vec3(0.7, 0.8, 1.0), vec3(1.0, 0.85, 0.7), h3(floor(d * 180.0) + 5.0));
  col += sCol * (starL(d, 180.0, 0.985, 0.3) * 2.6 + starL(d, 420.0, 0.96 - band * 0.06, 0.32) * (0.6 + band)) * sv;
  col += uSunCol * (pow(sd, 700.0) * 5.0 + pow(sd, 10.0) * 0.22);
  if (uPlanet > 0.0) {
    vec3 pd = normalize(uPlanetDir);
    vec3 t1 = normalize(cross(pd, vec3(0.0, 1.0, 0.0)));
    vec3 t2 = cross(t1, pd);
    float u = dot(d, t1); float v = dot(d, t2); float c = dot(d, pd);
    float r = length(vec2(u, v));
    float disc = (c > 0.0) ? smoothstep(0.125, 0.12, r) : 0.0;
    vec3 nrm = normalize(vec3(u, v, sqrt(max(0.0144 - r * r, 0.0))));
    float lit = clamp(dot(nrm, normalize(vec3(-0.6, 0.5, 0.6))), 0.0, 1.0);
    float bands = 0.75 + 0.25 * sin(v * 160.0 + sin(u * 60.0) * 2.0 + n3(vec3(u, v, 0.0) * 40.0) * 2.0);
    float atm = smoothstep(0.09, 0.125, r) * disc;
    vec3 pcol = uPlanetCol * (0.1 + 0.95 * lit) * bands + uPlanetCol * atm * 0.6 * (0.3 + lit);
    float rr = length(vec2(u * 0.9 + v * 0.35, (v - u * 0.35) * 3.2));
    float ring = (c > 0.0) ? smoothstep(0.16, 0.175, rr) * smoothstep(0.26, 0.235, rr) * (0.7 + 0.3 * sin(rr * 260.0)) : 0.0;
    float front = (v * 3.2 - u * 1.1 < 0.0 || r > 0.12) ? 1.0 : 0.0;
    float glowR = (c > 0.0) ? smoothstep(0.2, 0.12, r) * (1.0 - disc) : 0.0;
    col += uPlanetCol * glowR * 0.12 * uPlanet;
    col = mix(col, pcol, disc * uPlanet);
    col += uPlanetCol * ring * front * 0.55 * uPlanet;
  }
  gl_FragColor = vec4(col, 1.0);
}`;
const SWIRL_VS = /* glsl */`
varying vec2 vUv;
void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`;
const SWIRL_FS = /* glsl */`
uniform vec3 uColor; uniform float uTime;
varying vec2 vUv;
void main() {
  vec2 p = vUv * 2.0 - 1.0;
  float r = length(p);
  if (r > 1.0) discard;
  float a = atan(p.y, p.x);
  float s = sin(a * 5.0 + r * 13.0 - uTime * 3.2) * 0.5 + 0.5;
  float s2 = sin(a * 3.0 - r * 7.0 + uTime * 1.7) * 0.5 + 0.5;
  float edge = smoothstep(1.0, 0.8, r);
  float core = pow(smoothstep(0.85, 0.0, r), 3.0);
  vec3 c = uColor * (0.35 + 0.8 * s + 0.35 * s2) * edge + vec3(1.0) * core * 0.7;
  float al = edge * (0.5 + 0.5 * s);
  gl_FragColor = vec4(c * al, al);
}`;
const SMOKE_VS = /* glsl */`
attribute float aSeed;
uniform float uTime; uniform float uSize; uniform float uRise; uniform float uRate;
varying float vA;
void main() {
  float life = fract(uTime * uRate + aSeed);
  vec3 p = position;
  p.y += life * uRise;
  p.x += sin(aSeed * 40.0 + uTime * 0.5) * life * 3.0;
  p.z += cos(aSeed * 23.0 + uTime * 0.4) * life * 3.0;
  vA = (1.0 - life) * smoothstep(0.0, 0.12, life);
  vec4 mv = modelViewMatrix * vec4(p, 1.0);
  gl_PointSize = uSize * (0.6 + life * 1.8) * (300.0 / max(-mv.z, 1.0));
  gl_Position = projectionMatrix * mv;
}`;
const SMOKE_FS = /* glsl */`
uniform vec3 uColor; uniform float uAlpha;
varying float vA;
void main() {
  vec2 c = gl_PointCoord - 0.5;
  float d = length(c);
  if (d > 0.5) discard;
  float a = smoothstep(0.5, 0.0, d) * vA * uAlpha;
  gl_FragColor = vec4(uColor * a, a);
}`;
const SEA_FS = /* glsl */`
uniform vec3 uA; uniform vec3 uB; uniform float uTime;
varying vec2 vUv;
float hh(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float nn(vec2 p) { vec2 i = floor(p); vec2 f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hh(i), hh(i + vec2(1.0, 0.0)), f.x), mix(hh(i + vec2(0.0, 1.0)), hh(i + vec2(1.0, 1.0)), f.x), f.y); }
float fb(vec2 p) { float v = 0.0; float a = 0.5; for (int i = 0; i < 5; i++) { v += a * nn(p); p = p * 2.03 + 3.1; a *= 0.5; } return v; }
void main() {
  vec2 p = vUv * 2.0 - 1.0;
  float r = length(p);
  float a = atan(p.y, p.x);
  vec2 q = vec2(a * 2.0 + uTime * 0.03, r * 6.0 - uTime * 0.05);
  float n = fb(p * 5.0 + vec2(fb(q), fb(q + 5.2)) * 1.6);
  float fade = smoothstep(1.0, 0.55, r);
  vec3 c = mix(uA, uB, n) * (0.25 + n * n * 1.4) * fade;
  gl_FragColor = vec4(c, fade);
}`;

// ───────────────────────────────────────── surface detail (v3 graphics) ─────────────────────────────────────────
// Lit materials on medium/high get a small onBeforeCompile patch: world-space procedural albedo variation, a height field
// turned into a normal perturbation with screen-space derivatives (three's perturbNormalArb, no textures, no extra
// geometry), roughness variation and optional emissive (glowing veins / gills). Low keeps the plain Lambert materials.
// Kinds: terrain · stone (masonry blocks, moss, carved friezes) · rock (strata) · cap (mushroom caps: spots + glowing gills)
//        · sway (vertex wind for grass / tendrils, no fragment work).
const NL_NOISE = /* glsl */`
float nlH3(vec3 p) { p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float nlN3(vec3 x) {
  vec3 i = floor(x); vec3 f = fract(x); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(nlH3(i), nlH3(i + vec3(1.0, 0.0, 0.0)), f.x), mix(nlH3(i + vec3(0.0, 1.0, 0.0)), nlH3(i + vec3(1.0, 1.0, 0.0)), f.x), f.y),
             mix(mix(nlH3(i + vec3(0.0, 0.0, 1.0)), nlH3(i + vec3(1.0, 0.0, 1.0)), f.x), mix(nlH3(i + vec3(0.0, 1.0, 1.0)), nlH3(i + vec3(1.0, 1.0, 1.0)), f.x), f.y), f.z);
}
float nlF3(vec3 p) { float v = 0.0; float a = 0.5; for (int i = 0; i < NL_OCT; i++) { v += a * nlN3(p); p = p * 2.03 + vec3(1.7, 9.2, 3.1); a *= 0.5; } return v * 1.07; }
float nlH2(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
`;
const hexV = (h) => { const c = new THREE.Color(h); return `vec3(${c.r.toFixed(4)}, ${c.g.toFixed(4)}, ${c.b.toFixed(4)})`; };
const fl = (v) => (Number.isInteger(v) ? v.toFixed(1) : String(v));

// GLSL body (runs right after color_fragment): may change diffuseColor, set nlH (height, metres), nlRough, nlEmis.
function surfBody(s) {
  const S = fl(s.scale ?? 1);
  if (s.kind === 'terrain') return `
    float nlA = nlF3(nlW * 0.07 * ${S});
    float nlB = nlN3(nlW * 0.85 * ${S});
    float nlSl = 1.0 - clamp(nlNw.y, 0.0, 1.0);
    vec3 nlC = diffuseColor.rgb * (0.76 + 0.48 * nlA) * (0.9 + 0.2 * nlB);
    float nlSt = smoothstep(0.18, 0.42, nlSl);
    float nlBand = 0.5 + 0.5 * sin(nlW.y * 2.4 + nlA * 7.0);
    nlC = mix(nlC, ${hexV(s.rock ?? 0x6a5a60)} * (0.62 + 0.55 * nlBand) * (0.85 + 0.3 * nlB), nlSt * 0.8);
    ${s.moss != null ? `float nlM = smoothstep(0.52, 0.7, nlA + (1.0 - nlSl) * 0.15) * (1.0 - nlSt); nlC = mix(nlC, ${hexV(s.moss)} * (0.75 + 0.5 * nlB), nlM * 0.55);` : ''}
    diffuseColor.rgb = nlC;
    nlH = (nlB * 0.06 + nlA * 0.12) + nlSt * nlBand * 0.08;
    nlRough = (0.5 - nlB) * 0.18 - nlSt * 0.08;
    ${s.veins != null ? `
    float nlV = 1.0 - abs(nlN3(nlW * vec3(0.16, 0.5, 0.16)) * 2.0 - 1.0);
    float nlVw = fwidth(nlV) * 1.2;
    nlV = smoothstep(0.972 - nlVw, 0.994, nlV) * (1.0 - nlSt) * smoothstep(${fl(s.veinTop ?? 5)}, ${fl((s.veinTop ?? 5) - 4)}, nlW.y);
    nlV *= 0.55 + 0.45 * nlN3(nlW * 0.6);
    nlEmis += ${hexV(s.veins)} * nlV * ${fl(s.veinI ?? 0.45)} * (0.75 + 0.4 * sin(uNlTime * 1.3 + nlW.x * 0.11 + nlW.z * 0.07));
    diffuseColor.rgb = mix(diffuseColor.rgb, ${hexV(s.veins)} * 0.3, nlV * 0.8);` : ''}`;
  if (s.kind === 'stone') return `
    vec3 nlAn = abs(nlNw);
    bool nlTop = nlAn.y > 0.62;
    vec2 nlU = nlTop ? nlW.xz : (nlAn.x > nlAn.z ? nlW.zy : nlW.xy);
    float nlBW = ${fl(s.bw ?? 1.3)}, nlBHt = nlTop ? ${fl(s.bw ?? 1.3)} : ${fl(s.bh ?? 0.55)};
    float nlRow = floor(nlU.y / nlBHt);
    float nlOff = nlTop ? 0.0 : 0.5 * mod(nlRow, 2.0);
    vec2 nlCell = vec2(floor(nlU.x / nlBW + nlOff), nlRow);
    vec2 nlF = vec2(fract(nlU.x / nlBW + nlOff), fract(nlU.y / nlBHt));
    vec2 nlJd = min(nlF, 1.0 - nlF) * vec2(nlBW, nlBHt);
    float nlJ = 1.0 - smoothstep(0.012, 0.045, min(nlJd.x, nlJd.y));
    float nlBh = nlH2(nlCell + (nlTop ? vec2(31.0, 7.0) : (nlAn.x > nlAn.z ? vec2(13.0, 0.0) : vec2(0.0))));
    float nlA = nlF3(nlW * 0.45 * ${S});
    float nlB = nlN3(nlW * 3.1);
    vec3 nlC = diffuseColor.rgb * (0.8 + 0.32 * nlBh) * (0.8 + 0.4 * nlA) * (0.93 + 0.14 * nlB);
    nlC *= 1.0 - nlJ * 0.55;
    // worn arrises: grime toward each block's edges, a soft bevel in the height, hairline cracks on some blocks
    float nlEd = min(nlJd.x, nlJd.y);
    nlC *= 0.8 + 0.2 * smoothstep(0.02, 0.3, nlEd);
    float nlCk = 1.0 - abs(nlN3(nlW * 1.15 + nlBh * 17.0) * 2.0 - 1.0);
    nlCk = smoothstep(0.965, 0.992, nlCk) * step(0.55, fract(nlBh * 7.31));
    nlC *= 1.0 - nlCk * 0.45;
    nlH = (1.0 - nlJ) * 0.03 + nlB * 0.012 + nlBh * 0.01 + smoothstep(0.0, 0.12, nlEd) * 0.012 - nlCk * 0.012;
    ${s.carve ? `
    if (!nlTop) {
      float nlFy = fract((nlW.y + ${fl(s.carveOff ?? 0)}) / ${fl(s.carveStep ?? 3.0)});
      float nlInB = step(0.30, nlFy) * step(nlFy, 0.52);
      float nlBorder = (1.0 - smoothstep(0.0, 0.012, abs(nlFy - 0.30))) + (1.0 - smoothstep(0.0, 0.012, abs(nlFy - 0.52)));
      vec2 nlG = vec2(nlU.x / 0.42, (nlFy - 0.30) / 0.22 * 2.0);
      vec2 nlGi = floor(nlG); vec2 nlGf = fract(nlG);
      float nlGh = nlH2(nlGi + 3.7);
      vec2 nlGd = abs(nlGf - 0.5);
      float nlGlyph = nlGh > 0.55 ? step(max(nlGd.x, nlGd.y), 0.32) * step(0.12, max(nlGd.x, nlGd.y))
                    : (nlGh > 0.25 ? step(length(nlGf - 0.5), 0.33) * step(0.16, length(nlGf - 0.5)) : step(nlGd.x, 0.08) + step(nlGd.y, 0.08) * step(nlGd.x, 0.3));
      nlGlyph = clamp(nlGlyph, 0.0, 1.0) * nlInB;
      nlC *= 1.0 - 0.38 * nlGlyph - 0.3 * nlBorder;
      nlH -= 0.02 * nlGlyph + 0.015 * nlBorder;
    }` : ''}
    ${s.moss != null ? `
    float nlM = smoothstep(0.5, 0.78, nlA * 0.9 + clamp(nlNw.y, 0.0, 1.0) * 0.28 + (1.0 - smoothstep(0.0, 2.2, nlW.y - ${fl(s.base ?? 0)})) * 0.3);
    nlM = max(nlM, nlJ * smoothstep(0.35, 0.6, nlA) * 0.8) * ${fl(s.mossAmt ?? 1)};
    nlC = mix(nlC, ${hexV(s.moss)} * (0.7 + 0.6 * nlB), clamp(nlM, 0.0, 1.0));
    nlH += nlM * 0.015; nlRough += nlM * 0.12;` : ''}
    diffuseColor.rgb = nlC;
    nlRough += (nlB - 0.5) * 0.14 + nlJ * 0.1;`;
  if (s.kind === 'rock') return `
    float nlA = nlF3(nlW * 0.22 * ${S});
    float nlB = nlN3(nlW * 1.9 * ${S});
    float nlBand = 0.5 + 0.5 * sin(nlW.y * ${fl(s.strata ?? 1.6)} + nlA * 6.0);
    vec3 nlC = diffuseColor.rgb * (0.7 + 0.5 * nlA) * (0.86 + 0.28 * nlB) * (0.82 + 0.3 * nlBand);
    ${s.tint != null ? `nlC = mix(nlC, ${hexV(s.tint)} * (0.6 + 0.5 * nlB), smoothstep(0.55, 0.8, nlA) * ${fl(s.tintAmt ?? 0.5)});` : ''}
    ${s.moss != null ? `nlC = mix(nlC, ${hexV(s.moss)} * (0.7 + 0.5 * nlB), smoothstep(0.35, 0.8, nlNw.y + nlA * 0.4 - 0.25) * ${fl(s.mossAmt ?? 0.7)});` : ''}
    diffuseColor.rgb = nlC;
    nlH = nlA * 0.25 + nlB * 0.05 + nlBand * 0.04;
    nlRough = (nlB - 0.5) * 0.15;
    ${s.glow != null ? `nlEmis += ${hexV(s.glow)} * smoothstep(0.93, 0.99, 1.0 - abs(nlN3(nlW * 0.3) * 2.0 - 1.0)) * ${fl(s.glowAmt ?? 1)};` : ''}`;
  if (s.kind === 'cap') return `
    vec3 nlO = normalize(vNlO + vec3(0.0, 0.0001, 0.0));
    float nlGill = smoothstep(0.1, -0.35, vNlON.y);
    float nlAng = atan(vNlO.z, vNlO.x);
    float nlStr = 0.55 + 0.45 * sin(nlAng * 46.0);
    float nlSp = nlN3(nlO * 5.5 + vNlI * 0.37);
    float nlSpot = smoothstep(0.66, 0.72, nlSp) * (1.0 - nlGill) * step(0.05, vNlO.y);
    vec3 nlC = diffuseColor.rgb;
    nlC = mix(nlC, nlC * 0.6 + vec3(0.55, 0.5, 0.48), nlSpot * 0.8);
    nlC *= (0.85 + 0.3 * nlN3(nlO * 14.0)) * mix(1.0, 0.55 + 0.35 * nlStr, nlGill);
    diffuseColor.rgb = nlC;
    nlH = nlSpot * 0.02 + nlGill * nlStr * 0.01;
    float nlPulse = 0.85 + 0.25 * sin(uNlTime * 1.7 + vNlI.x * 0.3 + vNlI.z * 0.2);
    nlEmis += diffuseColor.rgb * (nlGill * nlStr * ${fl(s.gill ?? 1.4)} + nlSpot * 0.35) * nlPulse;`;
  return '';
}

// Applies the patch to a MeshStandardMaterial. s.kind as above; s.sway (number) adds vertex wind.
function patchSurface(m, s, q, T) {
  const hq = q === 'high';
  const body = s.kind ? surfBody(s) : '';
  const key = 'nlmc:' + q + ':' + JSON.stringify(s);
  m.customProgramCacheKey = () => key;
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uNlTime = T;
    const head = `#define NL_OCT ${hq ? 4 : 2}\nuniform float uNlTime;\nvarying vec3 vNlW;\nvarying vec3 vNlN;\nvarying vec3 vNlO;\nvarying vec3 vNlON;\nvarying vec3 vNlI;\n`;
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\n' + head)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        vNlO = transformed; vNlON = objectNormal;
        #ifdef USE_INSTANCING
          vNlI = (modelMatrix * vec4(instanceMatrix[3].xyz, 1.0)).xyz;
        #else
          vNlI = (modelMatrix * vec4(0.0, 0.0, 0.0, 1.0)).xyz;
        #endif
        ${s.sway ? `{ float nlSw = max(transformed.y, 0.0) * ${fl(s.sway)};
          transformed.x += sin(uNlTime * 1.7 + vNlI.x * 0.35 + vNlI.z * 0.21) * nlSw;
          transformed.z += cos(uNlTime * 1.3 + vNlI.z * 0.31 - vNlI.x * 0.17) * nlSw * 0.7; }` : ''}`)
      .replace('#include <project_vertex>', `#include <project_vertex>
        { vec4 nlP = vec4(transformed, 1.0); vec3 nlNn = objectNormal;
          #ifdef USE_INSTANCING
            nlP = instanceMatrix * nlP; nlNn = mat3(instanceMatrix) * nlNn;
          #endif
          vNlW = (modelMatrix * nlP).xyz; vNlN = normalize(mat3(modelMatrix) * nlNn); }`);
    if (!body) return;
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\n' + head + NL_NOISE)
      .replace('#include <color_fragment>', `#include <color_fragment>
        vec3 nlW = vNlW; vec3 nlNw = normalize(vNlN);
        float nlH = 0.0; float nlRough = 0.0; vec3 nlEmis = vec3(0.0);
        ${body}
        nlH *= ${fl(s.bump ?? 1)} * (1.0 - smoothstep(30.0, 70.0, length(vViewPosition)));`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n roughnessFactor = clamp(roughnessFactor + nlRough, 0.04, 1.0);')
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        { vec3 nlSp = -vViewPosition; vec3 nlSx = dFdx(nlSp); vec3 nlSy = dFdy(nlSp);
          vec2 nlD = vec2(dFdx(nlH), dFdy(nlH));
          vec3 nlR1 = cross(nlSy, normal); vec3 nlR2 = cross(normal, nlSx);
          float nlDet = dot(nlSx, nlR1) * faceDirection;
          vec3 nlGr = sign(nlDet) * (nlD.x * nlR1 + nlD.y * nlR2);
          normal = normalize(abs(nlDet) * normal - nlGr); }`)
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance += nlEmis;');
  };
  return m;
}

// Water: fresnel sky reflection, sun glint, depth tint from the shore attribute (aEdge 0 centre → 1 shore), foam, manual fog.
// (No cameraPosition / normalMatrix: the camera position is rebuilt from viewMatrix, so the shader compiles stand-alone.)
const WATER_VS = /* glsl */`
attribute float aEdge;
varying vec3 vW; varying vec3 vCam; varying float vEdge; varying float vDist;
void main() {
  vec4 w = modelMatrix * vec4(position, 1.0);
  vW = w.xyz; vEdge = aEdge;
  vCam = -(transpose(mat3(viewMatrix)) * viewMatrix[3].xyz);
  vec4 mv = viewMatrix * w; vDist = -mv.z;
  gl_Position = projectionMatrix * mv;
}`;
const WATER_FS = /* glsl */`
uniform vec3 uDeep; uniform vec3 uShallow; uniform vec3 uSkyHor; uniform vec3 uSkyTop; uniform vec3 uSunDir; uniform vec3 uSunCol;
uniform vec3 uFogCol; uniform vec3 uFoam; uniform vec3 uGlow; uniform float uFogNear; uniform float uFogFar; uniform float uTime; uniform float uOpacity;
varying vec3 vW; varying vec3 vCam; varying float vEdge; varying float vDist;
vec2 wave(vec2 p, vec2 d, float f, float a, float s) { float ph = dot(p, d) * f + uTime * s; return d * (a * f * cos(ph)); }
float wh(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float wn(vec2 p) { vec2 i = floor(p); vec2 f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(wh(i), wh(i + vec2(1.0, 0.0)), f.x), mix(wh(i + vec2(0.0, 1.0)), wh(i + vec2(1.0, 1.0)), f.x), f.y); }
void main() {
  vec2 p = vW.xz;
  vec2 g = wave(p, vec2(0.8, 0.6), 0.55, 0.05, 1.1) + wave(p, vec2(-0.5, 0.86), 0.9, 0.03, 1.6)
         + wave(p, vec2(0.17, -0.98), 1.7, 0.012, 2.3) + wave(p, vec2(-0.93, -0.36), 2.9, 0.006, 3.1);
#ifdef NL_HQ
  g += wave(p, vec2(0.6, -0.8), 5.3, 0.0035, 4.2) + wave(p, vec2(-0.2, 0.98), 8.1, 0.002, 5.0);
#endif
  vec3 N = normalize(vec3(-g.x, 1.0, -g.y));
  vec3 V = normalize(vCam - vW);
  float nv = max(dot(N, V), 0.0);
  float fr = 0.02 + 0.98 * pow(1.0 - nv, 5.0);
  vec3 R = reflect(-V, N);
  vec3 sky = mix(uSkyHor, uSkyTop, pow(clamp(R.y, 0.0, 1.0), 0.55));
  vec3 L = normalize(uSunDir);
  float rl = max(dot(R, L), 0.0);
  float spec = pow(rl, 260.0) * 7.0 + pow(rl, 24.0) * 0.18;
  float depth = smoothstep(1.0, 0.2, vEdge);
  float caus = wn(p * 1.3 + vec2(uTime * 0.3, -uTime * 0.2)) * wn(p * 1.9 - vec2(uTime * 0.25, uTime * 0.31));
  vec3 body = mix(uShallow, uDeep, depth) * (0.85 + 0.5 * caus * (1.0 - depth * 0.6)) + uGlow * (0.6 + 0.4 * caus) * depth;
  vec3 c = mix(body, sky, fr * 0.85) + uSunCol * spec;
  float foamN = wn(p * 2.2 + uTime * 0.15) * 0.6 + wn(p * 5.0 - uTime * 0.2) * 0.4;
  float foam = smoothstep(0.86, 0.98, vEdge + foamN * 0.08) * (0.55 + 0.45 * sin(vEdge * 40.0 - uTime * 1.8));
  c = mix(c, uFoam, clamp(foam, 0.0, 1.0) * 0.7);
  float a = clamp(mix(uOpacity, 1.0, fr) + foam * 0.3, 0.0, 1.0) * smoothstep(1.0, 0.985, vEdge);
  c = mix(c, uFogCol, smoothstep(uFogNear, uFogFar, vDist));
  gl_FragColor = vec4(c, a);
}`;

// Light bridges: energy deck (crisp anti-aliased edge lines, cross bars, travelling pulses) + rail cores (aRail = 1).
const BRIDGE_VS = /* glsl */`
attribute vec2 aB; attribute float aRail;
uniform float uFogNear; uniform float uFogFar;
varying vec2 vB; varying float vRail; varying float vFog;
void main() {
  vB = aB; vRail = aRail;
  vec4 mv = modelViewMatrix * vec4(position, 1.0);
  vFog = smoothstep(uFogNear, uFogFar, -mv.z);
  gl_Position = projectionMatrix * mv;
}`;
const BRIDGE_FS = /* glsl */`
uniform vec3 uCol; uniform vec3 uEdge; uniform float uAlpha; uniform float uTime;
varying vec2 vB; varying float vRail; varying float vFog;
void main() {
  vec3 c;
  if (vRail > 0.5) {
    c = uEdge * (1.25 + 0.25 * sin(vB.y * 0.6 - uTime * 3.0));
  } else {
    float u = abs(vB.x);
    float au = fwidth(u) * 1.5 + 0.004;
    float edge = smoothstep(0.93 - au, 0.93 + au, u);
    float line2 = 1.0 - smoothstep(0.0, au + 0.012, abs(u - 0.7));
    float bv = vB.y / 1.25; float bw = fwidth(bv) * 1.5 + 0.01;
    float fb = fract(bv);
    float bar = (1.0 - smoothstep(0.0, bw + 0.035, min(fb, 1.0 - fb))) * step(u, 0.7);
    float chev = fract(vB.y * 0.18 - u * 0.25 - uTime * 0.45);
    float pulse = smoothstep(0.0, 0.08, chev) * smoothstep(0.32, 0.08, chev) * step(u, 0.68);
    float shimmer = 0.5 + 0.5 * sin(vB.y * 1.7 + uTime * 1.3 + u * 4.0);
    c = uCol * (0.16 + 0.08 * shimmer + bar * 0.32 + pulse * 0.55) * (1.0 - edge) + uEdge * (edge * 1.1 + line2 * 0.35);
  }
  c *= uAlpha * (1.0 - vFog);
  gl_FragColor = vec4(c, 1.0);
}`;

// ───────────────────────────────────────── build kit ─────────────────────────────────────────
// Additive materials must fade to BLACK in fog (adding the fog colour turns far glows into pale cards/triangles).
const FOG_ADD = THREE.ShaderChunk.fog_fragment.replace('gl_FragColor.rgb = mix( gl_FragColor.rgb, fogColor, fogFactor );', 'gl_FragColor.rgb *= 1.0 - fogFactor;');
function additiveFog(m) {
  m.onBeforeCompile = (sh) => { sh.fragmentShader = sh.fragmentShader.replace('#include <fog_fragment>', FOG_ADD); };
  m.customProgramCacheKey = () => 'nlAddFog';
}
function normQ(q) { return q === 'low' ? 'low' : q === 'medium' ? 'medium' : 'high'; }

function makeKit(quality, seed) {
  const q = normQ(quality);
  const scene = new THREE.Scene();
  const k = {
    q, scene, rnd: mulberry(seed), geos: [], mats: [], updaters: [], T: { value: 0 }, P: primitives(), shadows: q === 'high', pools: [], shafts: [],
  };
  for (const g of Object.values(k.P)) k.geos.push(g);
  k.ql = (l, m, h) => (q === 'low' ? l : q === 'medium' ? m : h);
  k.r = (a, b) => a + (b - a) * k.rnd();
  k.geo = (g) => { k.geos.push(g); return g; };
  const cache = new Map();
  // Standard (lit) material, cached by params. Low quality uses Lambert (cheaper on phones).
  k.std = (color, o = {}) => {
    const key = 's' + color + JSON.stringify(o);
    if (cache.has(key)) return cache.get(key);
    const base = { color: o.vc ? 0xffffff : color, vertexColors: !!o.vc, flatShading: !!o.flat, transparent: !!o.transparent,
      opacity: o.opacity ?? 1, side: o.side ?? THREE.FrontSide };
    if (o.emissive != null) { base.emissive = new THREE.Color(o.emissive); base.emissiveIntensity = o.ei ?? 1; }
    let m;
    if (q === 'low' && !o.keepStd) m = new THREE.MeshLambertMaterial(base);
    else m = new THREE.MeshStandardMaterial({ ...base, roughness: o.rough ?? 0.85, metalness: o.metal ?? 0 });
    if (o.transparent) m.depthWrite = o.depthWrite ?? false;
    if (o.surf && q !== 'low') patchSurface(m, o.surf, q, k.T);
    cache.set(key, m); k.mats.push(m); return m;
  };
  // Unlit glow material (bloom picks it up)
  k.glow = (color, o = {}) => {
    const key = 'g' + color + JSON.stringify(o);
    if (cache.has(key)) return cache.get(key);
    const m = new THREE.MeshBasicMaterial({ color, vertexColors: !!o.vc, transparent: !!(o.additive || o.opacity != null),
      opacity: o.opacity ?? 1, blending: o.additive ? THREE.AdditiveBlending : THREE.NormalBlending, depthWrite: !(o.additive || o.opacity != null),
      side: o.side ?? THREE.FrontSide, toneMapped: false, fog: o.fog ?? true });
    if (o.additive) additiveFog(m);
    cache.set(key, m); k.mats.push(m); return m;
  };
  k.add = (o, parent = scene) => { parent.add(o); return o; };
  k.mesh = (geo, mat, o = {}) => {
    const m = new THREE.Mesh(geo, mat);
    if (o.p) m.position.set(o.p[0], o.p[1], o.p[2]);
    if (o.r) m.rotation.set(o.r[0], o.r[1], o.r[2]);
    if (o.s != null) typeof o.s === 'number' ? m.scale.setScalar(o.s) : m.scale.set(o.s[0], o.s[1], o.s[2]);
    if (k.shadows) { m.castShadow = o.cast ?? false; m.receiveShadow = o.recv ?? false; }
    return k.add(m, o.parent || scene);
  };
  // Merged static mesh from parts
  k.merged = (parts, mat, o = {}) => (parts.length ? k.mesh(k.geo(mergeParts(parts)), mat, o) : null);
  // Instanced mesh from [{p, r, s, c}]
  k.inst = (geo, mat, list, o = {}) => {
    if (!list.length) return null;
    const im = new THREE.InstancedMesh(geo, mat, list.length);
    list.forEach((it, i) => {
      im.setMatrixAt(i, matOf(it.p, it.r, it.s ?? 1));
      if (it.c != null) im.setColorAt(i, _col.set(it.c));
    });
    im.instanceMatrix.needsUpdate = true;
    if (im.instanceColor) im.instanceColor.needsUpdate = true;
    im.computeBoundingSphere?.();
    if (k.shadows) { im.castShadow = o.cast ?? false; im.receiveShadow = o.recv ?? false; }
    return k.add(im, o.parent || scene);
  };
  k.shader = (o) => {
    const m = new THREE.ShaderMaterial({
      uniforms: { uTime: k.T, ...o.uniforms }, vertexShader: o.vs, fragmentShader: o.fs,
      transparent: !!(o.transparent || o.additive), blending: o.additive ? THREE.AdditiveBlending : THREE.NormalBlending,
      depthWrite: o.depthWrite ?? !(o.transparent || o.additive), side: o.side ?? THREE.FrontSide, toneMapped: false,
      defines: { ...(o.defines || {}), ...(q === 'high' ? { NL_HQ: 1 } : {}) },
    });
    k.mats.push(m); return m;
  };
  k.points = (positions, o = {}) => {
    const g = k.geo(new THREE.BufferGeometry());
    g.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    if (o.colors) g.setAttribute('color', new THREE.Float32BufferAttribute(o.colors, 3));
    const m = new THREE.PointsMaterial({ size: o.size ?? 0.3, color: o.colors ? 0xffffff : (o.color ?? 0xffffff), vertexColors: !!o.colors,
      sizeAttenuation: o.atten ?? true, transparent: true, opacity: o.opacity ?? 0.9, depthWrite: false,
      blending: THREE.AdditiveBlending, toneMapped: false, fog: o.fog ?? true });
    additiveFog(m); k.mats.push(m);
    const p = new THREE.Points(g, m); p.frustumCulled = false;
    return k.add(p, o.parent || scene);
  };
  return k;
}

function addSky(k, o) {
  const geo = k.geo(new THREE.SphereGeometry(390, 32, 16));
  const mat = k.shader({
    vs: SKY_VS, fs: SKY_FS, side: THREE.BackSide, depthWrite: false, defines: { NL_OCT: k.ql(3, 4, 5) },
    uniforms: {
      uTop: { value: new THREE.Color(o.top) }, uHor: { value: new THREE.Color(o.hor) }, uBot: { value: new THREE.Color(o.bot) },
      uSunDir: { value: new THREE.Vector3(...(o.sunDir || [0.4, 0.5, -0.6])) }, uSunCol: { value: new THREE.Color(o.sunCol ?? 0xffffff) },
      uPlanetDir: { value: new THREE.Vector3(...(o.planetDir || [-0.5, 0.35, -0.8])) }, uPlanetCol: { value: new THREE.Color(o.planetCol ?? 0x88aaff) },
      uNebula: { value: o.nebula ?? 0 }, uPlanet: { value: o.planet ?? 0 }, uStars: { value: o.stars ?? 0 },
      uNebA: { value: new THREE.Color(o.nebA ?? 0x5a1690) }, uNebB: { value: new THREE.Color(o.nebB ?? 0x0b8cb0) },
      uClouds: { value: o.clouds ?? 0 }, uCloudCol: { value: new THREE.Color(o.cloudCol ?? 0xffffff) }, uCloudShade: { value: new THREE.Color(o.cloudShade ?? 0x8890a0) },
    },
  });
  const sky = new THREE.Mesh(geo, mat);
  sky.frustumCulled = false; sky.renderOrder = -10;
  k.add(sky);
  return sky;
}

function addLights(k, o) {
  const hemi = new THREE.HemisphereLight(o.sky, o.ground, o.hemiI ?? 0.9);
  k.add(hemi);
  const dir = new THREE.DirectionalLight(o.sun, o.sunI ?? 1.6);
  dir.position.set(...(o.sunPos || [60, 90, -40]));
  dir.target.position.set(0, 0, 0);
  k.add(dir); k.add(dir.target);
  if (k.shadows) {
    dir.castShadow = true;
    dir.shadow.mapSize.set(2048, 2048);
    const c = dir.shadow.camera; c.left = -70; c.right = 70; c.top = 70; c.bottom = -70; c.near = 1; c.far = 320;
    dir.shadow.bias = -0.0006; dir.shadow.normalBias = 0.04;
  }
  const amb = new THREE.AmbientLight(o.amb ?? 0x222233, o.ambI ?? 0.35);
  k.add(amb);
  // Shadow follows the player when update() gets a player position.
  const off = dir.position.clone();
  k.followShadow = (p) => {
    if (!k.shadows || !p) return;
    dir.target.position.set(Math.round(p.x / 4) * 4, 0, Math.round(p.z / 4) * 4);
    dir.position.copy(dir.target.position).add(off);
  };
  return { hemi, dir, amb };
}

// Terrain mesh from a grid; colorFn(x, z, h, slope) → THREE.Color-compatible hex/number written to `out` Color
function terrainMesh(k, grid, colorFn, mat, tile = 3) {
  const { n, s, half, h, seg } = grid;
  const pos = new Float32Array(n * n * 3), col = new Float32Array(n * n * 3), uv = new Float32Array(n * n * 2);
  const c = new THREE.Color();
  for (let iz = 0; iz < n; iz++) for (let ix = 0; ix < n; ix++) {
    const i = iz * n + ix, x = -half + ix * s, z = -half + iz * s, y = h[i];
    pos[i * 3] = x; pos[i * 3 + 1] = y; pos[i * 3 + 2] = z; uv[i * 2] = x / tile; uv[i * 2 + 1] = z / tile;
    const hx = h[iz * n + Math.min(ix + 1, seg)] - h[iz * n + Math.max(ix - 1, 0)];
    const hz = h[Math.min(iz + 1, seg) * n + ix] - h[Math.max(iz - 1, 0) * n + ix];
    const slope = Math.hypot(hx, hz) / (2 * s);
    colorFn(x, z, y, slope, c);
    col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b;
  }
  const idx = new Uint32Array(seg * seg * 6);
  let o = 0;
  for (let iz = 0; iz < seg; iz++) for (let ix = 0; ix < seg; ix++) {
    const a = iz * n + ix, b = a + 1, cc = a + n, d = cc + 1;
    idx[o++] = a; idx[o++] = cc; idx[o++] = b;   // (00, 01, 10)
    idx[o++] = b; idx[o++] = cc; idx[o++] = d;   // (10, 01, 11)
  }
  const g = k.geo(new THREE.BufferGeometry());
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));   // world metres / tile → ground detail maps (groundDetail)
  g.setIndex(new THREE.BufferAttribute(idx, 1));
  g.computeVertexNormals();
  g.computeBoundingSphere();
  return k.mesh(g, mat, { recv: true });
}

// ───────────────────────────────────────── v3 geometry / material helpers ─────────────────────────────────────────
// Ground detail maps from models/textures.js (normal + optional roughness; albedo stays the vertex colours + shader patch).
// Medium 256 px, high 512 px, shared cached textures (never disposed here). Low and Node (no canvas) keep the plain material.
function groundDetail(k, mat, kind, ns, rough = false) {
  if (k.q === 'low' || !mat || !mat.isMeshStandardMaterial) return mat;
  let maps = null;
  try { maps = TX.getGroundMaps(kind, { quality: k.q }); } catch (e) { maps = null; }
  if (maps) TX.applyMaps(mat, maps, { color: false, rough, normalScale: ns });
  return mat;
}
// Merged meshes lose their UVs (bake keeps position/normal/colour): give one world-planar XZ UVs (metres / tile) so the
// ground detail maps tile across it instead of sampling a single texel. Medium/high only (low has no maps).
function planarUV(k, mesh, tile) {
  if (k.q === 'low' || !mesh) return mesh;
  const g = mesh.geometry, p = g.attributes.position, uv = new Float32Array(p.count * 2);
  for (let i = 0; i < p.count; i++) { uv[i * 2] = p.getX(i) / tile; uv[i * 2 + 1] = p.getZ(i) / tile; }
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  return mesh;
}
// Water surfaces: parts = [{circle:{x,y,z,r}} | {rect:{x,y,z,hx,hz}}] merged into one mesh; aEdge 0 (deep centre) → 1 (shore).
function waterMesh(k, parts, o) {
  const pos = [], edge = [], idx = [];
  for (const pt of parts) {
    const base = pos.length / 3;
    if (pt.circle) {
      const { x, y, z, r } = pt.circle, rings = k.ql(2, 8, 14), segs = k.ql(20, 40, 64);
      pos.push(x, y, z); edge.push(0);
      for (let i = 1; i <= rings; i++) for (let j = 0; j < segs; j++) {
        const f = i / rings, rr = r * f, a = j / segs * TAU; pos.push(x + Math.cos(a) * rr, y, z + Math.sin(a) * rr); edge.push(f);
      }
      for (let j = 0; j < segs; j++) idx.push(base, base + 1 + (j + 1) % segs, base + 1 + j);
      for (let i = 1; i < rings; i++) for (let j = 0; j < segs; j++) {
        const a0 = base + 1 + (i - 1) * segs + j, a1 = base + 1 + (i - 1) * segs + (j + 1) % segs, b0 = a0 + segs, b1 = a1 + segs;
        idx.push(a0, a1, b0, a1, b1, b0);
      }
    } else if (pt.rect) {
      const { x, y, z, hx, hz } = pt.rect, n = k.ql(2, 12, 16);
      for (let i = 0; i <= n; i++) for (let j = 0; j <= n; j++) {
        const u = i / n * 2 - 1, v = j / n * 2 - 1; pos.push(x + u * hx, y, z + v * hz); edge.push(Math.max(Math.abs(u), Math.abs(v)));
      }
      for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const a = base + i * (n + 1) + j, b = a + n + 1; idx.push(a, a + 1, b, a + 1, b + 1, b); }
    }
  }
  const g = k.geo(new THREE.BufferGeometry());
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('aEdge', new THREE.Float32BufferAttribute(edge, 1));
  g.setIndex(idx); g.computeVertexNormals(); g.computeBoundingSphere();
  const fog = k.scene.fog;
  const C = (h) => ({ value: new THREE.Color(h) });
  const mat = k.shader({ vs: WATER_VS, fs: WATER_FS, transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: {
    uDeep: C(o.deep), uShallow: C(o.shallow), uSkyHor: C(o.skyHor), uSkyTop: C(o.skyTop), uSunDir: { value: new THREE.Vector3(...o.sunDir).normalize() },
    uSunCol: C(o.sunCol ?? 0xffffff), uFoam: C(o.foam ?? 0xffffff), uGlow: C(o.glow ?? 0x000000), uOpacity: { value: o.opacity ?? 0.8 },
    uFogCol: { value: fog ? fog.color : new THREE.Color(0) }, uFogNear: { value: fog ? fog.near : 1e4 }, uFogFar: { value: fog ? fog.far : 2e4 } } });
  const m = k.mesh(g, mat); m.renderOrder = 2;
  return m;
}
// Lumpy rock: displaced icosahedron (flat facets). Low keeps the 36-tri dodecahedron.
function rockGeo(k, seed, detail = 1) {
  if (k.q === 'low') return k.P.dode;
  const g = new THREE.IcosahedronGeometry(0.5, detail), p = g.attributes.position, v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    const n = vnoise(v.x * 3 + seed, v.z * 3 + v.y * 2, seed) * 0.55 + vnoise(v.x * 7, v.y * 7 + v.z * 3, seed + 9) * 0.25;
    v.multiplyScalar(0.78 + n * 0.5); v.y *= v.y < 0 ? 0.55 : 1; p.setXYZ(i, v.x, v.y, v.z);
  }
  const ng = g.index ? g.toNonIndexed() : g; if (ng !== g) g.dispose(); ng.computeVertexNormals();
  return k.geo(ng);
}
// Grass tuft from thin tapered blades (1 triangle each, normals bent up so it lights like a lawn, not like paper).
function bladeTuft(k, n, h, w, lean = 0.35) {
  const pos = [], nrm = [], rr = mulberry(n * 31 + 7);
  for (let i = 0; i < n; i++) {
    const a = i / n * TAU + rr() * 0.6, r = 0.05 + rr() * 0.12, x = Math.cos(a) * r, z = Math.sin(a) * r, hh = h * (0.7 + rr() * 0.5);
    const pa = a + Math.PI / 2, dx = Math.cos(pa) * w, dz = Math.sin(pa) * w, tl = lean * (0.5 + rr());
    pos.push(x - dx, 0, z - dz, x + dx, 0, z + dz, x + Math.cos(a) * tl, hh, z + Math.sin(a) * tl);
    for (let j = 0; j < 3; j++) nrm.push(Math.cos(a) * 0.3, 0.95, Math.sin(a) * 0.3);
  }
  const g = k.geo(new THREE.BufferGeometry());
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nrm, 3));
  return g;
}
// Mushroom cap (lathe): dome, rolled lip and a gill underside whose normals face down (the cap patch makes them glow).
function capGeo(k, segs) {
  const pts = [[0.001, 0.5], [0.22, 0.47], [0.38, 0.37], [0.48, 0.2], [0.53, 0.04], [0.49, -0.02], [0.3, 0.02], [0.08, 0.1], [0.001, 0.12]]
    .reverse().map(([x, y]) => new THREE.Vector2(x, y));   // bottom → top so the faces point outward
  return k.geo(new THREE.LatheGeometry(pts, segs));
}

// Light pools: soft additive discs draped over the ground (one merged mesh per map, medium/high). Each pool fades to black
// in fog. k.pools.push({ x, z, r, c, i, y? }) during decorate; flushPools() builds them after the POIs (which add their own).
const POOL_VS = /* glsl */`
attribute vec3 aPool;   // xy = disc coords (-1..1), z = intensity
attribute vec3 aCol;
uniform float uFogNear;
uniform float uFogFar;
varying vec3 vP;
varying vec3 vC;
varying float vFade;
void main() {
  vP = aPool; vC = aCol;
  vec4 mv = modelViewMatrix * vec4(position, 1.0);
  vFade = 1.0 - smoothstep(uFogNear, uFogFar, -mv.z);
  gl_Position = projectionMatrix * mv;
}`;
const POOL_FS = /* glsl */`
uniform float uI;
varying vec3 vP;
varying vec3 vC;
varying float vFade;
void main() {
  float r = length(vP.xy);
  float a = 1.0 - smoothstep(0.0, 1.0, r);
  a = a * a * (0.55 + 0.45 * a);
  gl_FragColor = vec4(vC * (a * vP.z * uI * vFade), 1.0);
}`;
function flushPools(k, heightAt) {
  const list = k.pools; if (k.q === 'low' || !list || !list.length) return null;
  const N = k.q === 'high' ? 10 : 6, pos = [], col = [], ap = [], idx = [], c = new THREE.Color();
  for (const pl of list) {
    const base = pos.length / 3, h0 = pl.y ?? heightAt(pl.x, pl.z);
    c.set(pl.c);
    for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) {
      const u = i / N * 2 - 1, v = j / N * 2 - 1, x = pl.x + u * pl.r, z = pl.z + v * pl.r;
      let y = pl.y ?? heightAt(x, z);
      if (!(y > h0 - 2.5) || !(y < h0 + 2.5)) y = h0;
      pos.push(x, y + (pl.lift ?? 0.07), z); col.push(c.r, c.g, c.b); ap.push(u, v, pl.i ?? 1);
    }
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const a = base + j * (N + 1) + i, b = a + N + 1; idx.push(a, b, a + 1, a + 1, b, b + 1); }
  }
  const g = k.geo(new THREE.BufferGeometry());
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('aCol', new THREE.Float32BufferAttribute(col, 3));
  g.setAttribute('aPool', new THREE.Float32BufferAttribute(ap, 3)); g.setIndex(idx); g.computeBoundingSphere();
  const fog = k.scene.fog;
  const m = k.shader({ vs: POOL_VS, fs: POOL_FS, additive: true, uniforms: { uI: { value: 1 },
    uFogNear: { value: fog ? fog.near * 0.6 : 1e4 }, uFogFar: { value: fog ? fog.far * 0.75 : 2e4 } } });
  m.polygonOffset = true; m.polygonOffsetFactor = -2; m.polygonOffsetUnits = -4;
  const mesh = k.mesh(g, m); mesh.renderOrder = 1;
  return mesh;
}
// Faint light shafts / beams: instanced open cones (additive, ≈0.014 per face, soft silhouette edges, fade to black in fog).
// k.shafts.push({ p:[x,y,z] (base centre), h, r0 (top radius), r1 (base radius), c, i?, tilt?:[rx,rz], yaw? }).
const SHAFT_VS = /* glsl */`
uniform float uFogNear;
uniform float uFogFar;
varying float vH;
varying float vEdge;
varying float vFade;
varying vec3 vC;
void main() {
  vH = position.y;
  vC = vec3(1.0);
  mat4 im = mat4(1.0);
#ifdef USE_INSTANCING
  im = instanceMatrix;
#endif
#ifdef USE_INSTANCING_COLOR
  vC = instanceColor;
#endif
  vec4 mv = modelViewMatrix * im * vec4(position, 1.0);
  vec3 n = normalize(mat3(modelViewMatrix * im) * normal);   // view space (no cameraPosition needed)
  vEdge = abs(dot(n, normalize(-mv.xyz)));
  vFade = 1.0 - smoothstep(uFogNear, uFogFar, -mv.z);
  gl_Position = projectionMatrix * mv;
}`;
const SHAFT_FS = /* glsl */`
uniform float uI;
uniform float uTime;
varying float vH;
varying float vEdge;
varying float vFade;
varying vec3 vC;
void main() {
  float a = vEdge * vEdge * smoothstep(0.0, 0.18, vH) * (1.0 - smoothstep(0.55, 1.0, vH));
  a *= 0.85 + 0.15 * sin(uTime * 0.6 + vH * 5.0);
  gl_FragColor = vec4(vC * (a * uI * vFade), 1.0);
}`;
function flushShafts(k) {
  const list = k.shafts; if (k.q === 'low' || !list || !list.length) return null;
  const geo = k.geo(new THREE.CylinderGeometry(1, 1, 1, k.q === 'high' ? 18 : 12, 1, true));
  geo.translate(0, 0.5, 0);   // base at y = 0 … top at 1 (vH); unit radius at the base, the top ring tapers to 35 %
  const p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) { if (p.getY(i) > 0.5) { p.setX(i, p.getX(i) * 0.35); p.setZ(i, p.getZ(i) * 0.35); } }
  geo.computeVertexNormals();
  const fog = k.scene.fog;
  const m = k.shader({ vs: SHAFT_VS, fs: SHAFT_FS, additive: true, side: THREE.DoubleSide, uniforms: { uI: { value: 1 },
    uFogNear: { value: fog ? fog.near * 0.5 : 1e4 }, uFogFar: { value: fog ? fog.far * 0.7 : 2e4 } } });
  const im = k.inst(geo, m, list.map((s) => ({ p: s.p, r: s.rot || [s.tilt?.[0] || 0, s.yaw || 0, s.tilt?.[1] || 0], s: [s.r, s.h, s.r],
    c: new THREE.Color(s.c).multiplyScalar(s.i ?? 0.014) })));   // float instance colour (a hex would quantise 0.014)
  if (im) { im.renderOrder = 4; im.frustumCulled = false; }
  return im;
}

// Layered backdrop (medium/high): a ring of distant silhouettes (mesas / peaks / floating rocks) between the playable
// edge and the fog far plane, so the horizon reads in 2-3 depth layers instead of one flat fog wall. One merged lit mesh.
function backdrop(k, o) {
  if (k.q === 'low') return null;
  const P = k.P, rr = mulberry(o.seed), parts = [], n = k.ql(0, o.n * 0.7 | 0, o.n);
  for (let i = 0; i < n; i++) {
    const a = (i + rr() * 0.8) / n * TAU, layer = i % 2, R = o.r0 + (o.r1 - o.r0) * (layer ? 0.7 + rr() * 0.3 : rr() * 0.45);
    const x = Math.cos(a) * R, z = Math.sin(a) * R, h = o.h0 + rr() * (o.h1 - o.h0), w = h * (o.wMul ?? 1.1) * (0.7 + rr() * 0.6);
    const c = _col.set(layer ? o.colFar : o.col).offsetHSL(0, 0, (rr() - 0.5) * 0.04).getHex();
    const y = o.y ?? 0;
    if (o.kind === 'float') {   // floating rock: flat top, long jagged underside
      parts.push({ g: P.cyl6, p: [x, y + h, z], r: [0, rr() * 3, 0], s: [w, w * 0.12, w], c });
      parts.push({ g: P.cone5, p: [x, y + h - w * 0.55, z], r: [Math.PI, rr() * 3, 0], s: [w * 0.95, w, w * 0.95], c });
    } else if (o.kind === 'mesa') {
      parts.push({ g: P.cyl6, p: [x, y + h * 0.5, z], r: [0, rr() * 3, 0], s: [w, h, w * (0.6 + rr() * 0.5)], c });
      if (rr() < 0.6) parts.push({ g: P.cone5, p: [x + w * 0.4, y + h * 0.35, z], r: [0, rr() * 3, 0], s: [w * 1.3, h * 0.7, w * 1.2], c });
    } else {   // peaks
      parts.push({ g: P.cone5, p: [x, y + h * 0.5, z], r: [0, rr() * 3, 0], s: [w, h, w * (0.7 + rr() * 0.5)], c });
      parts.push({ g: P.cone5, p: [x + w * 0.45, y + h * 0.32, z + w * 0.2], r: [0, rr() * 3, 0], s: [w * 0.8, h * 0.64, w * 0.7], c });
    }
  }
  const m = k.merged(parts, k.std(0xffffff, { vc: true, flat: true, rough: 1, emissive: o.emissive ?? 0x000000, ei: 1 }));
  if (m) { m.frustumCulled = false; m.renderOrder = -2; }
  return m;
}

// ───────────────────────────────────────── POI visuals ─────────────────────────────────────────
const CHEST_NAMES = ['Sıradan Sandık', 'Nadir Sandık', 'Efsanevi Sandık'];
const CHEST_LOOK = [
  { wood: 0x7a4a26, band: 0xb08a4a, gem: 0xffd27a },
  { wood: 0x2c4f7c, band: 0xc9d6e8, gem: 0x6fd8ff },
  { wood: 0x4b1f6e, band: 0xf2c14e, gem: 0xff7af2 },
];
function poiFactory(k, theme) {
  const P = k.P;
  const chestGeo = {}, chestMat = k.std(0xffffff, { vc: true, rough: 0.55, metal: 0.25 });
  function chestGeos(r) {
    if (chestGeo[r]) return chestGeo[r];
    const L = CHEST_LOOK[r - 1];
    const base = mergeParts([
      { g: P.box, p: [0, 0.32, 0], s: [1.2, 0.64, 0.78], c: L.wood },
      { g: P.box, p: [-0.45, 0.32, 0], s: [0.1, 0.66, 0.8], c: L.band },
      { g: P.box, p: [0.45, 0.32, 0], s: [0.1, 0.66, 0.8], c: L.band },
      { g: P.box, p: [0, 0.06, 0], s: [1.26, 0.12, 0.84], c: L.band },
      { g: P.box, p: [0, 0.5, 0.4], s: [0.18, 0.2, 0.06], c: L.band },
    ]);
    const lid = mergeParts([
      { g: P.cyl, p: [0, 0, -0.39], r: [0, 0, Math.PI / 2], s: [0.78, 1.2, 0.78], c: L.wood },
      { g: P.cyl, p: [-0.45, 0, -0.39], r: [0, 0, Math.PI / 2], s: [0.82, 0.1, 0.82], c: L.band },
      { g: P.cyl, p: [0.45, 0, -0.39], r: [0, 0, Math.PI / 2], s: [0.82, 0.1, 0.82], c: L.band },
      { g: P.oct, p: [0, 0.18, 0.02], s: 0.2, c: L.gem },
    ]);
    k.geos.push(base, lid);
    chestGeo[r] = { base, lid };
    return chestGeo[r];
  }
  const relicMat = k.glow(theme.secret, { additive: true });
  const haloMat = k.glow(theme.secret, { additive: true, opacity: 0.35, side: THREE.DoubleSide });
  const ringMatCache = {};
  const loreStone = k.std(theme.loreStone ?? 0x6d6a72, { flat: true, rough: 0.95 });
  const loreGlow = k.glow(theme.lore ?? 0x7af0ff);
  const loreGeo = k.geo(mergeParts([
    { g: P.box, p: [0, 0.2, 0], s: [1.8, 0.4, 0.9] },
    { g: P.box, p: [0, 1.4, 0], s: [1.3, 2.2, 0.32] },
    { g: P.cone5, p: [0, 2.7, 0], r: [0, 0.6, 0], s: [1.4, 0.5, 0.4] },
  ]));
  const loreRunes = k.geo(mergeParts([
    { g: P.box, p: [0, 1.85, 0.17], s: [0.9, 0.08, 0.02] }, { g: P.box, p: [0, 1.55, 0.17], s: [0.7, 0.06, 0.02] },
    { g: P.box, p: [-0.1, 1.25, 0.17], s: [0.8, 0.06, 0.02] }, { g: P.box, p: [0.05, 0.95, 0.17], s: [0.6, 0.06, 0.02] },
    { g: P.oct, p: [0, 2.25, 0.17], s: [0.22, 0.22, 0.05] },
  ]));
  const portalFrame = k.geo(mergeParts([
    { g: P.torus, p: [0, 2.6, 0], s: [4.6, 4.6, 6] },
    { g: P.box, p: [-2.4, 0.3, 0], s: [1.2, 0.6, 1.4] }, { g: P.box, p: [2.4, 0.3, 0], s: [1.2, 0.6, 1.4] },
    { g: P.cyl6, p: [0, 0.12, 0], s: [6.4, 0.24, 3.2] },
  ]));
  const portalDisc = k.geo(new THREE.CircleGeometry(2.25, 40));
  const swirls = [];

  function place(g, pos, facing) { g.position.copy(pos); g.rotation.y = facing || 0; k.add(g); return g; }

  return {
    swirls,
    chest(poi) {
      const r = poi.data.rarity || 1, G = chestGeos(r);
      const g = new THREE.Group(); g.name = poi.id;
      const base = new THREE.Mesh(G.base, chestMat);
      // lid hinges at the back top edge so it swings open (rotation.x < 0)
      const lidPivot = new THREE.Group(); lidPivot.position.set(0, 0.64, -0.39);
      const lid = new THREE.Mesh(G.lid, chestMat); lid.scale.set(1, 0.55, 1); lid.position.set(0, 0, 0.39);
      lidPivot.add(lid);
      g.add(base, lidPivot);
      if (k.shadows) { base.castShadow = true; lid.castShadow = true; }
      g.userData = { lidPivot, open: 0, target: 0 };
      return place(g, poi.pos, poi.data.facing);
    },
    secret(poi) {
      const g = new THREE.Group(); g.name = poi.id;
      const relic = new THREE.Mesh(P.oct, relicMat); relic.scale.set(0.42, 0.62, 0.42); relic.position.y = 1.0;
      const halo = new THREE.Mesh(P.torus, haloMat); halo.rotation.x = Math.PI / 2; halo.scale.set(1.6, 1.6, 3); halo.position.y = 0.08;
      g.add(relic, halo);
      g.userData = { relic, halo, phase: poi.pos.x * 0.37 + poi.pos.z * 0.11, gone: 0, target: 0 };
      return place(g, poi.pos, 0);
    },
    npc(poi, look) {
      const g = new THREE.Group(); g.name = poi.id;
      const body = new THREE.Mesh(k.geo(npcGeometry(P, look)), k.std(0xffffff, { vc: true, rough: 0.7 }));
      if (k.shadows) body.castShadow = true;
      // the quest marker above the head is drawn by the explore engine (it knows the quest state)
      g.add(body);
      g.userData = { body, phase: poi.pos.x * 0.21, markerY: (look.height || 1.8) + 0.75 };
      return place(g, poi.pos, poi.data.facing);
    },
    portal(poi) {
      const col = poi.data.color || theme.portal;
      const fm = ringMatCache[col] || (ringMatCache[col] = k.std(theme.portalStone ?? 0x3a3446, { emissive: col, ei: 0.55, rough: 0.5, metal: 0.4 }));
      const g = new THREE.Group(); g.name = poi.id;
      const frame = new THREE.Mesh(portalFrame, fm);
      const sm = k.shader({ vs: SWIRL_VS, fs: SWIRL_FS, additive: true, side: THREE.DoubleSide, uniforms: { uColor: { value: new THREE.Color(col) } } });
      const disc = new THREE.Mesh(portalDisc, sm); disc.position.y = 2.6;
      g.add(frame, disc);
      if (k.shadows) frame.castShadow = true;
      g.userData = { disc };
      swirls.push(disc);
      return place(g, poi.pos, poi.data.facing);
    },
    lore(poi) {
      const g = new THREE.Group(); g.name = poi.id;
      const stone = new THREE.Mesh(loreGeo, loreStone);
      const runes = new THREE.Mesh(loreRunes, loreGlow);
      if (k.shadows) stone.castShadow = true;
      g.add(stone, runes);
      return place(g, poi.pos, poi.data.facing);
    },
  };
}

// Stylised NPC figure (one merged mesh). look: {kind, skin, robe, accent, height}
function npcGeometry(P, L) {
  const h = L.height || 1.8, s = h / 1.8, sk = L.skin, rb = L.robe, ac = L.accent;
  const parts = [
    { g: P.cone, p: [0, 0.55 * s, 0], s: [0.9 * s, 1.1 * s, 0.75 * s], c: rb },          // robe skirt
    { g: P.cyl, p: [0, 1.15 * s, 0], s: [0.5 * s, 0.55 * s, 0.38 * s], c: rb },          // torso
    { g: P.box, p: [0, 1.32 * s, 0.13 * s], s: [0.36 * s, 0.12 * s, 0.06 * s], c: ac },  // chest band
    { g: P.cyl, p: [-0.33 * s, 1.05 * s, 0.04 * s], r: [0.2, 0, 0.18], s: [0.14 * s, 0.6 * s, 0.14 * s], c: rb },
    { g: P.cyl, p: [0.33 * s, 1.05 * s, 0.04 * s], r: [0.2, 0, -0.18], s: [0.14 * s, 0.6 * s, 0.14 * s], c: rb },
    { g: P.sph, p: [-0.37 * s, 0.75 * s, 0.1 * s], s: 0.13 * s, c: sk },
    { g: P.sph, p: [0.37 * s, 0.75 * s, 0.1 * s], s: 0.13 * s, c: sk },
    { g: P.cyl, p: [0, 1.47 * s, 0], s: [0.14 * s, 0.14 * s, 0.14 * s], c: sk },
  ];
  const kind = L.kind || 'human';
  if (kind === 'alien') {
    parts.push({ g: P.sph, p: [0, 1.72 * s, 0], s: [0.36 * s, 0.46 * s, 0.36 * s], c: sk });
    parts.push({ g: P.sph, p: [-0.09 * s, 1.75 * s, 0.15 * s], s: [0.1 * s, 0.07 * s, 0.05 * s], c: 0x101018 });
    parts.push({ g: P.sph, p: [0.09 * s, 1.75 * s, 0.15 * s], s: [0.1 * s, 0.07 * s, 0.05 * s], c: 0x101018 });
    parts.push({ g: P.cone, p: [-0.12 * s, 2.02 * s, -0.02 * s], r: [0, 0, 0.4], s: [0.05 * s, 0.32 * s, 0.05 * s], c: ac });
    parts.push({ g: P.cone, p: [0.12 * s, 2.02 * s, -0.02 * s], r: [0, 0, -0.4], s: [0.05 * s, 0.32 * s, 0.05 * s], c: ac });
    parts.push({ g: P.sph, p: [-0.25 * s, 2.15 * s, -0.02 * s], s: 0.06 * s, c: ac });
    parts.push({ g: P.sph, p: [0.25 * s, 2.15 * s, -0.02 * s], s: 0.06 * s, c: ac });
  } else if (kind === 'spirit') {
    parts.push({ g: P.sph, p: [0, 1.7 * s, 0], s: 0.34 * s, c: sk });
    parts.push({ g: P.torus, p: [0, 2.05 * s, 0], r: [Math.PI / 2, 0, 0], s: [0.5 * s, 0.5 * s, 1.2], c: ac });
    parts.push({ g: P.sph, p: [-0.08 * s, 1.73 * s, 0.14 * s], s: [0.07 * s, 0.05 * s, 0.04 * s], c: ac });
    parts.push({ g: P.sph, p: [0.08 * s, 1.73 * s, 0.14 * s], s: [0.07 * s, 0.05 * s, 0.04 * s], c: ac });
  } else if (kind === 'robot') {
    parts.push({ g: P.box, p: [0, 1.72 * s, 0], s: [0.36 * s, 0.34 * s, 0.34 * s], c: sk });
    parts.push({ g: P.box, p: [0, 1.74 * s, 0.17 * s], s: [0.28 * s, 0.08 * s, 0.03 * s], c: ac });
    parts.push({ g: P.cyl, p: [0, 2.0 * s, 0], s: [0.03 * s, 0.24 * s, 0.03 * s], c: sk });
    parts.push({ g: P.sph, p: [0, 2.14 * s, 0], s: 0.08 * s, c: ac });
  } else {
    parts.push({ g: P.sph, p: [0, 1.7 * s, 0], s: [0.32 * s, 0.36 * s, 0.32 * s], c: sk });
    parts.push({ g: P.sph, p: [0, 1.78 * s, -0.04 * s], s: [0.35 * s, 0.3 * s, 0.35 * s], c: L.hair ?? 0x2a1a12 });
    parts.push({ g: P.cone, p: [0, 1.95 * s, -0.05 * s], s: [0.5 * s, 0.25 * s, 0.5 * s], c: ac });   // hood / hat tip
    parts.push({ g: P.sph, p: [-0.07 * s, 1.72 * s, 0.15 * s], s: [0.05 * s, 0.04 * s, 0.03 * s], c: 0x111111 });
    parts.push({ g: P.sph, p: [0.07 * s, 1.72 * s, 0.15 * s], s: [0.05 * s, 0.04 * s, 0.03 * s], c: 0x111111 });
  }
  if (L.staff) {
    parts.push({ g: P.cyl, p: [0.48 * s, 1.0 * s, 0.12 * s], s: [0.05 * s, 2.0 * s, 0.05 * s], c: 0x5a3e2a });
    parts.push({ g: P.oct, p: [0.48 * s, 2.08 * s, 0.12 * s], s: 0.18 * s, c: ac });
  }
  return mergeParts(parts);
}

// ───────────────────────────────────────── rewards / data helpers ─────────────────────────────────────────
// Deterministic class-themed hero shards (resolved at build time, never at import).
function shardFor(cls, seed, n) {
  try {
    const list = Heroes.heroesByClass?.(cls) || [];
    if (!list.length) return null;
    const h = list[Math.floor(hash2(seed, 7, 99) * list.length) % list.length];
    return h?.id ? { [h.id]: n } : null;
  } catch { return null; }
}
function chestRewards(rarity, seed, cls) {
  const r = rarity;
  const out = {
    gold: [600, 1500, 3200][r - 1] + Math.floor(hash2(seed, 1, 5) * 400),
    crystals: [10, 30, 70][r - 1] + Math.floor(hash2(seed, 2, 5) * 15),
    items: r === 1 ? { bio_cip: 3 } : r === 2 ? { bio_cip: 5, beceri_kitabi: 2 } : { beceri_kitabi: 3, kristal_toz: 6, tier_cekirdek: 1 },
  };
  if (r >= 2) { const sh = shardFor(cls, seed, r === 3 ? 8 : 4); if (sh) out.shards = sh; }
  return out;
}
function secretRewards(seed, cls) {
  const out = { crystals: 60 + Math.floor(hash2(seed, 3, 9) * 40), items: { kristal_toz: 4, sandik_kahraman: 1 } };
  const sh = shardFor(cls, seed + 1000, 6); if (sh) out.shards = sh;
  return out;
}

// ═════════════════════════════════════════ DATA: NPCs & quests ═════════════════════════════════════════
// Each NPC: static data used by the map (poiId) and by quests.js (questId + suggested quest using this map's POI ids).
export const NPCS_C = [
  // ── gezegen_x ── (quest givers match src/explore/quests.js qc_1..qc_6; qc_6 is the chain successor of qc_5)
  { npcId: 'npc_c_alp', map: 'gezegen_x', poiId: 'gx_npc_1', name: 'Jeolog Alp', title: 'Lejyon Gezegen Bilimcisi', questId: 'qc_1',
    look: { kind: 'human', skin: 0xc99a74, robe: 0x3c5a6e, accent: 0x7af0ff, hair: 0x5a2a1a },
    lines: ['Hoş geldin Zeyra-9\'a! İniş kulesinin yanındaki taşa ilk günlerimizi kaydettim.',
      'Üç mağaranın kristalleri aynı notada titreşiyor. Kızıl, Mavi ve Dip Mağara… hepsi birbirine bağlı.',
      'Mantarların altında dolaşırken dikkat et; bazıları geceleri parlıyor, bazıları seni izliyor gibi.'] },
  { npcId: 'npc_c_vuura', map: 'gezegen_x', poiId: 'gx_npc_2', name: 'Elçi Vuu-Ra', title: 'Gözcü Taşı Kabilesinin Elçisi', questId: 'qc_2',
    look: { kind: 'alien', skin: 0x7fb59a, robe: 0x4a2f5e, accent: 0xff9a3c, height: 2.1, staff: true },
    lines: ['Vuu! Gözcü Taşı binlerce yıldır gökyüzünü dinler, yabancı.',
      'Geceleri taşın arkasında bir parıltı belirir. Atalarımız ona "Gök Gözü" derdi.',
      'Göl kıyısındaki ruh da bizden biridir. Onunla konuşursan sana güvenir.'] },
  { npcId: 'npc_c_su', map: 'gezegen_x', poiId: 'gx_npc_3', name: 'Botanikçi Su', title: 'Spor Ormanı Araştırmacısı', questId: 'qc_3',
    look: { kind: 'human', skin: 0xe8c4a0, robe: 0x4a7a3a, accent: 0xff8af0, hair: 0x1a1a1a },
    lines: ['Şşş… Dev Mantar uyuyor. Kökleri bütün vadiye uzanıyor, ölçtüm!',
      'Gökyüzünde süzülen şu saydam canlılar mı? Onlara "gök medüzü" diyorum.',
      'Kökün dibinde eski bir tohum saklı olabilir. Görürsen bana haber ver.'] },
  { npcId: 'npc_c_kaya', map: 'gezegen_x', poiId: 'gx_npc_4', name: 'Pilot Kaya', title: '"Ayaz-7" Gemisinin Pilotu', questId: 'qc_4',
    look: { kind: 'human', skin: 0x8d5a3b, robe: 0xd0d4dc, accent: 0xff5a3c, hair: 0x111111 },
    lines: ['Ayaz-7 bir enerji fırtınasına yakalandı ve bu vadiye çakıldık.',
      'Seyir kaydı geminin yanındaki taşta. Kara kutu ise burunda, toprağın içinde bir yerde sinyal veriyor.',
      'Kargo sandıklarını kuyruğa taşıdık. Hâlâ orada olmalılar.'] },
  { npcId: 'npc_c_bora', map: 'gezegen_x', poiId: 'gx_npc_5', name: 'Kâşif Bora', title: 'Mağara Kâşifi', questId: 'qc_5',
    look: { kind: 'robot', skin: 0x8c95a8, robe: 0x2d3a4f, accent: 0x5ad7ff, height: 1.9 },
    lines: ['Mavi Mağara\'nın içinde yer titriyor. Ölçümlerim bir kalp atışı gösteriyor!',
      'Kristal muhafızı mağaraları işgal etti. Onu dağıtmadan derine inemeyiz.',
      'Bu gezegen yaşıyor, eminim. Kristaller onun sinir ağının düğümleri.'] },
  { npcId: 'npc_c_ilma', map: 'gezegen_x', poiId: 'gx_npc_6', name: 'Göl Ruhu Ilma', title: 'Üç Gölün Koruyucusu', questId: null,
    look: { kind: 'spirit', skin: 0x9ff3ff, robe: 0x1f6f8f, accent: 0xffffff, height: 1.9 },
    lines: ['Göllerim kirleniyor, gezgin. Kovanın kraliçesi suları zehirliyor.',
      'Doğudaki İnci Gölü\'nün ortasında küçük bir adacık var. Sular sığdır; yürüyerek geçebilirsin.',
      'Kraliçe yenilirse sular yeniden berraklaşır. Kapısı güneyde, vadinin dibinde.'] },
  // ── tapinak_k ── (qc_7..qc_10; qc_11 is the chain successor of qc_10)
  { npcId: 'npc_c_nilufer', map: 'tapinak_k', poiId: 'tk_npc_1', name: 'Arkeolog Nilüfer', title: 'Kazı Ekibi Başkanı', questId: 'qc_7',
    look: { kind: 'human', skin: 0xd8a67e, robe: 0x9b7b4e, accent: 0xe0c070, hair: 0x2a160a },
    lines: ['Bu kompleks hiçbir haritada yok! Altı tanrının adı her taşa kazınmış.',
      'Solmira, Nevhara, Taruk, Yelvan, Okkara ve Merhun… Hiçbirini daha önce duymamıştım.',
      'Kapının yanındaki kitabeyle başla, sonra bulvar boyunca heykellere bak.'] },
  { npcId: 'npc_c_ormun', map: 'tapinak_k', poiId: 'tk_npc_2', name: 'Taş Muhafız Ormun', title: 'Avlunun Taş Bekçisi', questId: 'qc_8',
    look: { kind: 'robot', skin: 0x9a9080, robe: 0x6a6252, accent: 0xffc24a, height: 2.6 },
    lines: ['BEN ORMUN. BU AVLUYU BİN YILDIR KORURUM.',
      'HAVUZUN DİBİNDE SOLMİRA\'NIN GÖZYAŞI PARLAR. ONA ANCAK SABIRLI OLAN ULAŞIR.',
      'ZİGURATIN KIRK BASAMAĞI KIRK KUŞAKTIR. ZİRVEYE SAYGIYLA ÇIK.'] },
  { npcId: 'npc_c_selvi', map: 'tapinak_k', poiId: 'tk_npc_3', name: 'Rahibe Selvi', title: 'Nevhara\'nın Rahibesi', questId: 'qc_9',
    look: { kind: 'human', skin: 0xe4c2a8, robe: 0x2b3a7a, accent: 0xbfd4ff, hair: 0xd8d8e8 },
    lines: ['Ay Dokumacısı Nevhara bana bir rüya gösterdi: yerin altında mühürlü bir mahzen.',
      'Batı duvarına yakın, çalıların ardında yerin altına inen bir rampa var.',
      'Tapınakların sunaklarındaki adak sandıklarını boş bırakma; tanrılar cömertliği sever.'] },
  { npcId: 'npc_c_halit', map: 'tapinak_k', poiId: 'tk_npc_4', name: 'Bekçi Halit Dede', title: 'Taş Tapınağı\'nın Bekçisi', questId: 'qc_10',
    look: { kind: 'human', skin: 0x9a6a46, robe: 0x5a5a48, accent: 0xd09a50, hair: 0xd0d0d0, staff: true },
    lines: ['Torunum, bu tapınağın bir duvarı boş çınlar. Dedemden duydum.',
      'Tapınağın güneyindeki küçük Taruk heykelinin arkasında dar bir aralık var. Oradan Mühürlü Oda\'ya girilir.',
      'Ziguratın arkasında Kadim Hükümdar\'ın gölgesi dolaşıyor. Hazır olmadan o kapıya yaklaşma.'] },
  { npcId: 'npc_c_ece', map: 'tapinak_k', poiId: 'tk_npc_5', name: 'Gezgin Ece', title: 'Zirve Avcısı', questId: null,
    look: { kind: 'human', skin: 0xf0c8a0, robe: 0x3f7a4a, accent: 0xffe08a, hair: 0xa8501a },
    lines: ['Büyük Zigurat\'ın merdivenini saydım: tam kırk basamak.',
      'Zirvedeki tapınakçığın sunağında bir şey parlıyor ama ben oraya kadar çıkamadım.',
      'İkinci terasın köşesine de bak; oradan bütün kompleks görünüyor.'] },
  // ── kozmik_b ── (qc_12..qc_14; qc_15/qc_16 are the chain successors of qc_14)
  { npcId: 'npc_c_ayla', map: 'kozmik_b', poiId: 'kb_npc_1', name: 'Yıldız Toplayıcısı Ayla', title: 'Işık Köprülerinin Gezgini', questId: 'qc_12',
    look: { kind: 'human', skin: 0xc8a080, robe: 0x2a2f6a, accent: 0x8af7ff, hair: 0xe8e8ff },
    lines: ['Dikkat et; köprülerden düşersen bulutsu seni buraya geri fırlatır… genelde.',
      'Kristal Tepe\'nin ötesinde haritada olmayan bir ada gördüm. Ona giden köprü yalnızca yaklaşınca görünüyor.',
      'Her adada en az bir sandık var. Yıldız tozu onların içinde birikir.'] },
  { npcId: 'npc_c_tan', map: 'kozmik_b', poiId: 'kb_npc_2', name: 'Kozmik Gözcü Tan', title: 'Rasathane Sorumlusu', questId: 'qc_14',
    look: { kind: 'robot', skin: 0xd8dce8, robe: 0x3a2a5a, accent: 0xffb0f0, height: 1.7 },
    lines: ['Teleskobum son günlerde aynı noktaya kilitleniyor: bulutsunun ortasındaki karanlığa.',
      'Rasathanenin içindeki merceği kaybettim; teleskobun dibinde bir yerde olmalı.',
      'Son Işık adasındaki fener titriyor. Bu hiç iyiye işaret değil.'] },
  { npcId: 'npc_c_kor', map: 'kozmik_b', poiId: 'kb_npc_3', name: 'Yıldız Demircisi Kor', title: 'Merkez Çekirdeğin Ustası', questId: null,
    look: { kind: 'alien', skin: 0xff9a6a, robe: 0x3a1a1a, accent: 0xffe14a, height: 2.2 },
    lines: ['Bu ocakta ölen yıldızların son ışığı dövülür.',
      'Ocağın arkasına bir kıvılcım sıçradı; hâlâ sönmedi. İstersen al, ben yaşlandım.',
      'Ocak sönerse köprüler de söner. O yüzden ben hiç uyumam.'] },
  { npcId: 'npc_c_derin', map: 'kozmik_b', poiId: 'kb_npc_4', name: 'Meditasyon Ustası Derin', title: 'Hiçlik Sunağı\'nın Keşişi', questId: 'qc_13',
    look: { kind: 'spirit', skin: 0xc8b8ff, robe: 0x241a3a, accent: 0xa070ff, height: 2.0 },
    lines: ['Sunağın sekiz taşı sekiz yönü bağlar. Otur ve dinle.',
      'Yıldız Bahçesi ile bu sunak arasındaki köprünün ortasında bir yankı asılı kaldı.',
      'Boşluk Kültü yeniden toplanıyor. Kahinlerini dağıtmak cesaret ister.'] },
  { npcId: 'npc_c_sarp', map: 'kozmik_b', poiId: 'kb_npc_5', name: 'Halka Bekçisi Sarp', title: 'Son Işık\'ın Nöbetçisi', questId: null,
    look: { kind: 'alien', skin: 0x6a7aff, robe: 0x101830, accent: 0x8affd8, height: 2.3, staff: true },
    lines: ['Son Işık adasının ötesinde Boşluk Titanı uyanıyor.',
      'Fenerin ışığı sönerse takımada karanlığa gömülür. Titanı durdurmalıyız.',
      'Adanın boşluğa bakan ucunda bir kıvılcım parlıyor. Düşmemeye dikkat et.'] },
];
const NPC_BY_POI = Object.fromEntries(NPCS_C.map((n) => [n.poiId, n]));

// Portal battle config helper
function portal(title, arena, fallback, level, waves, objective, rewards, recPower) {
  return { name: title, recPower, rewards,
    config: { mode: 'explore', title, arena, arenaFallback: fallback, enemyLevel: level, objective, waves } };
}

// ═════════════════════════════════════════ generic map assembly ═════════════════════════════════════════
const facingTo = (x, z, f) => (f ? Math.atan2(f[0] - x, f[1] - z) : 0);
function boxC(cx, cz, hx, hz, y0, y1) { return { min: [cx - hx, y0, cz - hz], max: [cx + hx, y1, cz + hz] }; }
function insideBox(b, x, z, pad = 0) { return x > b.min[0] - pad && x < b.max[0] + pad && z > b.min[2] - pad && z < b.max[2] + pad; }

// Colliders that every POI type brings (portal ring sides, lore slab). Computed in layout so tests can check them.
function poiColliders(p, h) {
  const out = [];
  const f = p.facing || 0, cx = Math.cos(f), sx = -Math.sin(f);
  if (p.type === 'portal') {
    for (const side of [-1, 1]) out.push(boxC(p.x + cx * 2.45 * side, p.z + sx * 2.45 * side, 0.55, 0.55, h - 0.5, h + 5.2));
  } else if (p.type === 'lore') {
    out.push(boxC(p.x, p.z, 0.75, 0.75, h - 0.5, h + 2.9));
  }
  return out;
}

// Finishes a layout: resolves facing, heights, colliders of POIs. pois: [{id,type,x,z,yAbs?,lift?,face?,data}]
function finishLayout(L) {
  for (const p of L.pois) {
    p.facing = p.facing ?? facingTo(p.x, p.z, p.face);
    p.y = p.yAbs ?? (L.heightAt(p.x, p.z) + (p.lift || 0));
    if (p.type === 'npc') { const n = NPC_BY_POI[p.id]; if (n) p.npc = n; }
    for (const c of poiColliders(p, p.y)) L.colliders.push(c);
  }
  return L;
}

function makePoiData(p, mapId, cls) {
  const seed = Math.floor(hashStrN(p.id) * 1e6);
  const d = { ...(p.data || {}) };
  if (p.type === 'chest') { d.rarity = d.rarity || 1; d.tier = ['kucuk', 'buyuk', 'efsanevi'][d.rarity - 1]; d.name = d.name || CHEST_NAMES[d.rarity - 1]; d.rewards = d.rewards || chestRewards(d.rarity, seed, cls); }
  if (p.type === 'secret') { d.hidden = true; d.rewards = d.rewards || secretRewards(seed, cls); }
  if (p.type === 'npc' && p.npc) Object.assign(d, { npcId: p.npc.npcId, name: p.npc.name, title: p.npc.title, questId: p.npc.questId || null,
    lines: p.npc.lines.slice(), hasModel: true });
  d.facing = p.facing; d.map = mapId;
  return d;
}
function hashStrN(s) { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return (h >>> 0) / 4294967296; }

const RADIUS = { chest: 2.2, secret: 2.0, npc: 3.0, portal: 3.4, lore: 2.6 };

function assemble(def, quality) {
  const L = def.layout();
  const k = makeKit(quality, def.seed);
  const theme = def.theme;
  const F = poiFactory(k, theme);
  const extraUpdate = def.decorate(k, L) || null;

  // POIs
  const pois = [], byId = {};
  for (const p of L.pois) {
    const pos = new THREE.Vector3(p.x, p.y, p.z);
    const data = makePoiData(p, def.id, def.cls);
    const poi = { id: p.id, type: p.type, pos, radius: RADIUS[p.type] || 2.5, data, obj: null };
    poi.obj = p.type === 'npc' ? F.npc(poi, p.npc?.look || { kind: 'human', skin: 0xc0a080, robe: 0x445566, accent: 0xffffff })
      : F[p.type] ? F[p.type](poi) : null;
    if (poi.obj) poi.obj.userData.poiId = p.id;
    pois.push(poi); byId[p.id] = poi;
  }
  // light pools under every POI (theme colour), then all pools / shafts of the map in one draw each (medium/high)
  const POOL_C = { chest: 0xffd27a, secret: theme.secret, npc: 0xffe8c0, portal: theme.portal, lore: theme.lore };
  for (const p of L.pois) {
    if (p.type === 'secret') continue;   // hidden relics must not be given away by a glow on the ground
    k.pools.push({ x: p.x, z: p.z, y: p.y, r: p.type === 'portal' ? 5.5 : p.type === 'npc' ? 2.6 : 2.4, c: POOL_C[p.type] ?? 0xffffff, i: p.type === 'portal' ? 0.45 : 0.28 });
  }
  flushPools(k, L.heightAt); flushShafts(k);
  const colliders = L.colliders.map((c) => ({ min: new THREE.Vector3(...c.min), max: new THREE.Vector3(...c.max) }));
  const spawn = new THREE.Vector3(L.spawn[0], L.heightAt(L.spawn[0], L.spawn[1]), L.spawn[1]);

  const chests = pois.filter((p) => p.type === 'chest'), secrets = pois.filter((p) => p.type === 'secret');
  const npcs = pois.filter((p) => p.type === 'npc');
  let disposed = false;
  const pp = new THREE.Vector3();

  function update(dt = 0.016, t, player) {
    if (disposed) return;
    dt = Math.min(Math.max(+dt || 0, 0), 0.1);
    k.T.value = (t != null && isFinite(t)) ? t : k.T.value + dt;
    const T = k.T.value;
    const P = player?.pos || player?.position || (player?.isVector3 ? player : null);
    if (P && isFinite(P.x)) { pp.set(P.x, P.y || 0, P.z); k.followShadow?.(pp); }
    for (const c of chests) {
      const u = c.obj.userData;
      if (u.open !== u.target) { u.open += Math.sign(u.target - u.open) * Math.min(Math.abs(u.target - u.open), dt * 2.2); u.lidPivot.rotation.x = -1.9 * u.open; }
    }
    for (const s of secrets) {
      const u = s.obj.userData;
      if (!s.obj.visible) continue;
      u.relic.rotation.y = T * 1.6 + u.phase;
      u.relic.position.y = 1.0 + Math.sin(T * 2 + u.phase) * 0.15;
      const pulse = 0.75 + Math.sin(T * 3 + u.phase) * 0.25;
      u.halo.scale.set(1.6 * pulse, 1.6 * pulse, 3);
      if (u.target > 0) {
        u.gone = Math.min(1, u.gone + dt * 2.5);
        const sc = 1 - u.gone; u.relic.scale.set(0.42 * sc + 0.001, 0.62 * sc + 0.001 + u.gone * 0.6, 0.42 * sc + 0.001);
        if (u.gone >= 1) s.obj.visible = false;
      }
    }
    for (const n of npcs) {
      const u = n.obj.userData;
      u.body.position.y = Math.sin(T * 1.4 + u.phase) * 0.03;
      u.body.rotation.z = Math.sin(T * 0.9 + u.phase) * 0.02;
    }
    extraUpdate?.(dt, T, P ? pp : null);
  }

  function open(id) {
    const p = byId[id]; if (!p) return false;
    if (p.type === 'chest') { p.obj.userData.target = 1; return true; }
    if (p.type === 'secret') { p.obj.userData.target = 1; return true; }
    return false;
  }
  function setCollected(ids) {
    for (const id of [].concat(ids || [])) {
      const p = byId[id]; if (!p) continue;
      const u = p.obj?.userData; if (!u) continue;
      if (p.type === 'chest') { u.target = u.open = 1; u.lidPivot.rotation.x = -1.9; }
      else if (p.type === 'secret') { u.target = u.gone = 1; p.obj.visible = false; }
    }
  }
  function dispose() {
    if (disposed) return; disposed = true;
    k.scene.traverse((o) => { if (o.isInstancedMesh) o.dispose?.(); });
    for (const g of k.geos) g.dispose?.();
    for (const m of k.mats) m.dispose?.();
    k.scene.clear();
    k.geos.length = 0; k.mats.length = 0;
  }
  update(0, 0);
  return {
    id: def.id, name: def.name, scene: k.scene, colliders, heightAt: L.heightAt, groundAt: L.heightAt, spawn, spawnFacing: L.spawnFacing || 0,
    pois, bounds: { ...L.bounds }, size: L.size, killY: L.killY ?? def.killY ?? -60, landmarks: L.landmarks.map((l) => ({ ...l, pos: l.pos.slice() })),
    fog: k.scene.fog, quality: k.q, update, open, setCollected, poi: (id) => byId[id] || null, dispose,
  };
}

// Scatter helper: tries random points in bounds, accept(x, z) → bool
function scatter(rnd, n, tries, x0, x1, z0, z1, accept, make) {
  const out = [];
  for (let i = 0; i < tries && out.length < n; i++) {
    const x = x0 + (x1 - x0) * rnd(), z = z0 + (z1 - z0) * rnd();
    if (accept(x, z)) { const it = make(x, z); if (it) out.push(it); }
  }
  return out;
}

// ═════════════════════════════════════════ MAP 1: gezegen_x ═════════════════════════════════════════
const GX = (() => {
  const SIZE = 280, HALF = 140, SEG = 160;
  const SHIP = { x: -55, z: -30, a: 0.6 };
  SHIP.dx = Math.cos(SHIP.a); SHIP.dz = Math.sin(SHIP.a); SHIP.px = -SHIP.dz; SHIP.pz = SHIP.dx;
  const shipAt = (t, side = 0) => [SHIP.x + SHIP.dx * t + SHIP.px * side, SHIP.z + SHIP.dz * t + SHIP.pz * side];
  const CAVES = [
    { x: -95, z: -95, col: 0xff4a6a, name: 'Kızıl Mağara' },
    { x: 98, z: 55, col: 0x4ab8ff, name: 'Mavi Mağara' },
    { x: 15, z: -108, col: 0xa070ff, name: 'Dip Mağara' },
  ].map((c) => ({ ...c, gap: Math.atan2(-c.z, -c.x) }));
  const LAKES = [
    { x: 45, z: 20, r: 20, lv: -1.5, name: 'Ayna Gölü' },
    { x: -85, z: 60, r: 17, lv: -1.0, name: 'Sis Gölü' },
    { x: 85, z: -75, r: 15, lv: -0.5, name: 'İnci Gölü', islet: true },
  ];
  const MONO = { x: -30, z: 15 }, GIANT = { x: 40, z: -40 }, SPAWN = { x: 0, z: 108 };
  const PORTALS = [
    { id: 'gx_portal_1', x: 30, z: 82 }, { id: 'gx_portal_2', x: -112, z: -30 }, { id: 'gx_portal_3', x: 104, z: -18 },
    { id: 'gx_portal_4', x: 0, z: -78 }, { id: 'gx_portal_5', x: -62, z: 104 },
  ];
  const baseH = (x, z) => {
    let h = (fbm(x * 0.0095 + 11, z * 0.0095 - 3, 101) - 0.5) * 30;
    h += (1 - Math.abs(2 * vnoise(x * 0.024, z * 0.024, 7) - 1)) * 4.5;
    h += (fbm(x * 0.06, z * 0.06, 55, 3) - 0.5) * 1.6;
    const d = Math.max(Math.abs(x), Math.abs(z));
    if (d > 110) h += ((d - 110) / 30) ** 2 * 28;
    return h;
  };
  const hs = 0.5;           // ship trench floor
  function rawH(x, z) {
    let h = baseH(x, z);
    h += 7 * Math.exp(-((x - MONO.x) ** 2 + (z - MONO.z) ** 2) / (2 * 15 * 15));
    h = flatten(h, x, z, MONO.x, MONO.z, 5, 10, baseH(MONO.x, MONO.z) + 7);
    h = flatten(h, x, z, SPAWN.x, SPAWN.z, 12, 22, 1.5);
    const sd = segDist(x, z, ...shipAt(-30), ...shipAt(22));
    if (sd.d < 15) h = lerp(h, hs, sstep(15, 7, sd.d));
    const nose = shipAt(26), dn = dist2(x, z, nose[0], nose[1]);
    if (dn < 9) h += 2.6 * (1 - dn / 9) ** 2;
    for (const c of CAVES) h = flatten(h, x, z, c.x, c.z, 12, 20, 2);
    h = flatten(h, x, z, GIANT.x, GIANT.z, 8, 14, baseH(GIANT.x, GIANT.z));
    for (const p of PORTALS) h = flatten(h, x, z, p.x, p.z, 4.5, 8, baseH(p.x, p.z));
    for (const l of LAKES) {
      const d = dist2(x, z, l.x, l.z);
      if (d < l.r * 1.45) h = lerp(h, l.lv + 0.7, sstep(l.r * 1.45, l.r, d));
      if (d < l.r) h = l.lv + 0.7 - (1 - (d / l.r) ** 2) * 3.4;
      if (l.islet && d < 4.5) h = Math.max(h, l.lv + 0.9 - (d / 4.5) ** 2 * 1.6);
    }
    return h;
  }
  let cached = null;
  function layout() {
    if (cached) return cached;
    const grid = makeGrid(SIZE, SEG, rawH);
    const heightAt = (x, z) => {
      let h = grid.sample(x, z);
      for (const l of LAKES) if (dist2(x, z, l.x, l.z) < l.r) h = Math.max(h, l.lv - 0.55);
      return h;
    };
    const colliders = [];
    // map border
    colliders.push({ min: [-HALF - 4, -60, -HALF], max: [-HALF + 2, 120, HALF] }, { min: [HALF - 2, -60, -HALF], max: [HALF + 4, 120, HALF] },
      { min: [-HALF, -60, -HALF - 4], max: [HALF, 120, -HALF + 2] }, { min: [-HALF, -60, HALF - 2], max: [HALF, 120, HALF + 4] });
    // ship hull
    for (const t of [-21, -14, -7, 0, 7, 14, 20]) { const [x, z] = shipAt(t); colliders.push(boxC(x, z, 3.9, 3.9, hs - 1, hs + 8.5 - Math.max(t, 0) * 0.12)); }
    { const [x, z] = shipAt(-4, -9.5); colliders.push(boxC(x, z, 3.4, 3.4, hs - 1, hs + 2.2)); }
    // monolith, giant mushroom, beacon
    colliders.push(boxC(MONO.x, MONO.z, 2.1, 2.1, heightAt(MONO.x, MONO.z) - 1, heightAt(MONO.x, MONO.z) + 19));
    colliders.push(boxC(GIANT.x, GIANT.z, 2.3, 2.3, heightAt(GIANT.x, GIANT.z) - 1, heightAt(GIANT.x, GIANT.z) + 15));
    colliders.push(boxC(SPAWN.x - 9, SPAWN.z + 4, 1.3, 1.3, 0, 12));
    // cave walls: ring of boulders with an entrance gap facing the map centre
    const caveRocks = [];
    for (const [ci, c] of CAVES.entries()) {
      const rr = mulberry(500 + ci);
      for (let a = 0; a < TAU; a += 0.32) {
        let da = Math.atan2(Math.sin(a - c.gap), Math.cos(a - c.gap));
        if (Math.abs(da) < 0.55) continue;
        const R = 13 + rr() * 1.5, rad = 3.2 + rr() * 1.6;
        const x = c.x + Math.cos(a) * R, z = c.z + Math.sin(a) * R, y = heightAt(x, z);
        caveRocks.push({ x, z, y, rad, rot: rr() * TAU, cave: ci });
        colliders.push(boxC(x, z, rad * 0.7, rad * 0.7, y - 1, y + rad * 1.5));
      }
    }
    // POIs
    const pois = [];
    const P = (id, type, x, z, data = {}, o = {}) => pois.push({ id, type, x, z, data, ...o });
    const nose = shipAt(25.5), side = shipAt(1, 8.5), tail = shipAt(-28), logP = shipAt(-15, -8);
    // chests ×10
    P('gx_chest_1', 'chest', CAVES[0].x + 2, CAVES[0].z + 3, { rarity: 2, name: 'Kâşif Erzak Sandığı' }, { face: [0, 0] });
    P('gx_chest_2', 'chest', CAVES[1].x - 2, CAVES[1].z + 2, { rarity: 2 }, { face: [0, 0] });
    P('gx_chest_3', 'chest', CAVES[2].x - 2, CAVES[2].z + 1, { rarity: 3 }, { face: [0, 0] });
    P('gx_chest_4', 'chest', side[0], side[1], { rarity: 1, name: 'Ayaz-7 Kargo Sandığı' }, { face: shipAt(0) });
    P('gx_chest_5', 'chest', tail[0], tail[1], { rarity: 2, name: 'Kuyruk Enkazı Sandığı' }, { face: shipAt(0) });
    P('gx_chest_6', 'chest', 63, 34, { rarity: 1 }, { face: [45, 20] });
    P('gx_chest_7', 'chest', -103, 47, { rarity: 1 }, { face: [-85, 60] });
    P('gx_chest_8', 'chest', MONO.x + 4.5, MONO.z - 3, { rarity: 2 }, { face: [MONO.x, MONO.z] });
    P('gx_chest_9', 'chest', 112, 112, { rarity: 3, name: 'Kuzeydoğu Zirve Sandığı' }, { face: [0, 0] });
    P('gx_chest_10', 'chest', -100, 96, { rarity: 1 }, { face: [0, 0] });
    // secrets ×6
    P('gx_secret_1', 'secret', CAVES[0].x - Math.cos(CAVES[0].gap) * 8, CAVES[0].z - Math.sin(CAVES[0].gap) * 8,
      { name: 'Kızıl Yürek Kristali', hint: 'Kızıl Mağara\'nın en dip köşesinde, girişin tam karşısında kristaller bir şey saklıyor.' });
    P('gx_secret_2', 'secret', nose[0], nose[1], { name: 'Ayaz-7 Kara Kutusu', hint: 'Düşen geminin burnu toprağa gömülmüş; kara kutu o tümseğin üstünde yanıp sönüyor.' });
    P('gx_secret_3', 'secret', LAKES[2].x, LAKES[2].z, { name: 'Su İncisi', hint: 'İnci Gölü\'nün ortasındaki küçük adacığa yürü. Sular sığdır.' });
    P('gx_secret_4', 'secret', GIANT.x + 3.4, GIANT.z - 3.2, { name: 'Kök Tohumu', hint: 'Dev Mantar\'ın gövdesinin dibinde, gölgede kalan tarafta.' });
    P('gx_secret_5', 'secret', MONO.x - 4, MONO.z + 4.5, { name: 'Gök Gözü', hint: 'Gözcü Taşı\'nın arkasında, yamacın batı yüzünde parıldar.' });
    P('gx_secret_6', 'secret', -124, -122, { name: 'Unutulmuş Pusula', hint: 'Haritanın güneybatı ucunda, dağların eteğinde kimsenin gitmediği köşede.' });
    // NPCs ×6
    P('gx_npc_1', 'npc', 8, 100, {}, { face: [0, 115] });
    P('gx_npc_2', 'npc', MONO.x + 6, MONO.z + 7, {}, { face: [0, 60] });
    P('gx_npc_3', 'npc', GIANT.x + 8, GIANT.z + 6, {}, { face: [40, 0] });
    P('gx_npc_4', 'npc', ...shipAt(8, 10), {}, { face: shipAt(30, 30) });
    P('gx_npc_5', 'npc', CAVES[1].x + Math.cos(CAVES[1].gap) * 19, CAVES[1].z + Math.sin(CAVES[1].gap) * 19, {}, { face: [0, 0] });
    P('gx_npc_6', 'npc', -66, 72, {}, { face: [-40, 90] });
    // portals ×5
    const lv = (a) => a;
    P('gx_portal_1', 'portal', PORTALS[0].x, PORTALS[0].z, { color: 0x9aff4a, desc: 'Yerden çıkan böcek sürüleri Gözcü Taşı\'na ilerliyor.',
      ...portal('Böcek Yuvası', 'gezegen', 'orman', lv(24), [
        { enemies: [{ id: 'm_bocek', level: 24, count: 5 }, { id: 'm2_igne_ari', level: 24, count: 2 }] },
        { enemies: [{ id: 'm2_asit_tukuren', level: 25, count: 3 }, { id: 'm2_siskin_kese', level: 25, count: 2 }] }], 'kill',
      { gold: 1800, crystals: 25, items: { bio_cip: 4 } }, 5200) }, { face: [0, 108] });
    P('gx_portal_2', 'portal', PORTALS[1].x, PORTALS[1].z, { color: 0xb070ff, desc: 'Gökyüzündeki yarıktan Boşluk Kültü müritleri iniyor.',
      ...portal('Boşluk Yarığı', 'hiclik', 'hiclik', 30, [
        { enemies: [{ id: 'm2_bosluk_ruhu', level: 30, count: 4 }, { id: 'm2_hiclik_sifacisi', level: 30, count: 1 }] },
        { enemies: [{ id: 'm2_bosluk_ruhu', level: 31, count: 3 }, { id: 'e2_bosluk_kahini', level: 31, count: 1, elite: true }] }], 'kill',
      { gold: 2200, crystals: 30, items: { beceri_kitabi: 1 } }, 6500) }, { face: [0, -30] });
    P('gx_portal_3', 'portal', PORTALS[2].x, PORTALS[2].z, { color: 0x5ad7ff, desc: 'Kristal mağaralarından uyanan dev bir muhafız madeni işgal etti.',
      ...portal('Kristal Muhafız', 'gezegen', 'orman', 34, [
        { enemies: [{ id: 'm_kristal', level: 34, count: 5 }] },
        { enemies: [{ id: 'm_kristal', level: 35, count: 3 }], boss: { id: 'b_kristal_dev', level: 35 } }], 'boss',
      { gold: 3000, crystals: 45, items: { kristal_toz: 5 } }, 7800) }, { face: [0, 0] });
    P('gx_portal_4', 'portal', PORTALS[3].x, PORTALS[3].z, { color: 0xff6a3c, desc: 'Kovanın kalbi: İmparatoriçe ve muhafızları seni bekliyor. Zorlu!',
      ...portal('Kovan Kraliçesinin Tahtı', 'gezegen', 'volkan', 42, [
        { enemies: [{ id: 'm2_igne_ari', level: 42, count: 4 }, { id: 'e2_kovan_muhafizi', level: 42, count: 1, elite: true }] },
        { enemies: [{ id: 'm_bocek', level: 43, count: 4 }], boss: { id: 'b2_kovan_imparatorice', level: 44 } }], 'boss',
      { gold: 5000, crystals: 80, items: { tier_cekirdek: 1 } }, 11000) }, { face: [0, 0] });
    P('gx_portal_5', 'portal', PORTALS[4].x, PORTALS[4].z, { color: 0x5dffc8, desc: 'Spor Ormanı\'nın derinliklerinde mantarları kemiren zararlılar.',
      ...portal('Spor Ormanı', 'orman', 'orman', 27, [
        { enemies: [{ id: 'm_bocek', level: 27, count: 6 }] },
        { enemies: [{ id: 'm2_siskin_kese', level: 28, count: 3 }, { id: 'm2_asit_tukuren', level: 28, count: 2 }] }], 'kill',
      { gold: 2000, crystals: 30, items: { bio_cip: 5 } }, 5800) }, { face: [0, 108] });
    // lore ×4
    P('gx_lore_1', 'lore', -7, 113, { title: 'İniş Kaydı — Gün 1', text: 'Zeyra-9\'a indik. Atmosfer solunabilir ama tatlı bir koku var; Alp bunun mantar sporları olduğunu söylüyor. Gece gökyüzünde halkalı dev bir gezegen yükseliyor. Ekip mağaralardaki kristal sinyallerini araştırmaya gitti.' }, { face: [0, 95] });
    P('gx_lore_2', 'lore', MONO.x - 7, MONO.z - 4, { title: 'Gözcü Taşı Yazıtı', text: 'Bu taşı diken halk yıldızları saymazdı; yıldızları dinlerdi. Taşın titreşimi yükseldiğinde "Kovan uyanır" derlerdi. Son titreşim kayıtlara geçmedi.' }, { face: [0, 30] });
    P('gx_lore_3', 'lore', logP[0], logP[1], { title: 'Ayaz-7 Seyir Kaydı', text: 'Enerji fırtınası tüm sistemleri kapattı. Kaya gemiyi vadiye indirmeyi başardı; burnu toprağa saplandı. Kara kutu burunda. Yardım gelene kadar kargoyu kuyruğa taşıdık.' }, { face: shipAt(-15, -30) });
    P('gx_lore_4', 'lore', CAVES[2].x + Math.cos(CAVES[2].gap) * 16 + 3, CAVES[2].z + Math.sin(CAVES[2].gap) * 16, { title: 'Dip Mağara Rezonansı', text: 'Üç mağaranın kristalleri aynı frekansta titreşiyor. Biri kırılırsa diğer ikisi çatlıyor. Bu gezegenin bir sinir ağı var ve kristaller onun düğümleri.' }, { face: [0, 0] });

    const L = {
      size: SIZE, bounds: { minX: -HALF, maxX: HALF, minZ: -HALF, maxZ: HALF }, grid, heightAt, colliders, pois, caveRocks,
      spawn: [SPAWN.x, SPAWN.z], spawnFacing: Math.PI, killY: -60,
      landmarks: [
        { name: 'İniş Bölgesi', pos: [SPAWN.x, SPAWN.z] }, { name: 'Düşen Gemi Ayaz-7', pos: [SHIP.x, SHIP.z] },
        { name: 'Gözcü Taşı', pos: [MONO.x, MONO.z] }, { name: 'Dev Mantar', pos: [GIANT.x, GIANT.z] },
        ...CAVES.map((c) => ({ name: c.name, pos: [c.x, c.z] })), ...LAKES.map((l) => ({ name: l.name, pos: [l.x, l.z] })),
      ],
      SHIP, shipAt, CAVES, LAKES, MONO, GIANT, SPAWN, hs,
    };
    finishLayout(L);
    // exclusion test for flora (big ones get colliders, so they must avoid every gameplay spot)
    L.free = (x, z, pad = 0) => {
      if (Math.abs(x) > 128 || Math.abs(z) > 128) return false;
      for (const l of LAKES) if (dist2(x, z, l.x, l.z) < l.r + 2 + pad) return false;
      for (const c of CAVES) if (dist2(x, z, c.x, c.z) < 19 + pad) return false;
      if (segDist(x, z, ...shipAt(-34), ...shipAt(30)).d < 10 + pad) return false;
      if (dist2(x, z, SPAWN.x, SPAWN.z) < 17 + pad) return false;
      if (dist2(x, z, MONO.x, MONO.z) < 11 + pad) return false;
      if (dist2(x, z, GIANT.x, GIANT.z) < 12 + pad) return false;
      for (const p of pois) if (dist2(x, z, p.x, p.z) < (p.type === 'portal' ? 7 : 4) + pad) return false;
      return true;
    };
    // big mushrooms + big rocks (with colliders, quality independent)
    const rr = mulberry(777);
    const bm = [];
    L.bigMush = scatter(rr, 46, 2000, -126, 126, -126, 126, (x, z) => L.free(x, z, 1.5) && !bm.some((m) => dist2(x, z, m.x, m.z) < 7), (x, z) => {
      const s = 1.3 + rr() * 1.4, m = { x, z, y: heightAt(x, z), s, hue: rr(), rot: rr() * TAU, tilt: (rr() - 0.5) * 0.2 }; bm.push(m); return m;
    });
    for (const m of L.bigMush) colliders.push(boxC(m.x, m.z, 0.42 * m.s, 0.42 * m.s, m.y - 1, m.y + 5 * m.s));
    L.bigRocks = scatter(rr, 34, 1500, -126, 126, -126, 126, (x, z) => L.free(x, z, 2) && !L.bigMush.some((m) => dist2(x, z, m.x, m.z) < 6), (x, z) => {
      const s = 2 + rr() * 3; return { x, z, y: heightAt(x, z), s, rot: [rr() * 3, rr() * 3, rr() * 3] };
    });
    for (const r of L.bigRocks) colliders.push(boxC(r.x, r.z, 0.38 * r.s, 0.38 * r.s, r.y - 1, r.y + 0.6 * r.s));
    cached = L;
    return L;
  }

  function decorate(k, L) {
    const P = k.P, q = k.q;
    k.scene.background = new THREE.Color(0x8a4a7a);
    k.scene.fog = new THREE.Fog(0xa86688, 70, q === 'low' ? 230 : 300);
    addSky(k, { top: 0x1c0a3e, hor: 0xd8789a, bot: 0x2a1030, sunDir: [0.55, 0.32, -0.6], sunCol: 0xffd0a0, planet: 1,
      planetDir: [-0.55, 0.42, -0.72], planetCol: 0x9ab8ff, stars: 0.5, clouds: k.ql(0, 0.75, 1), cloudCol: 0xffd6e6, cloudShade: 0x8a4a7a });
    k.scene.userData.grade = { saturation: 1.12, contrast: 1.07, haze: { color: 0xb87098, density: 0.006, start: 35 } };
    addLights(k, { sky: 0xffb8d8, ground: 0x3a2a4a, sun: 0xffe0c0, sunI: 1.7, hemiI: 0.85, sunPos: [70, 80, -60], amb: 0x30203a });

    // terrain
    const cA = new THREE.Color(0x4a3460), cB = new THREE.Color(0x2f8a78), cC = new THREE.Color(0xb86a5a), cR = new THREE.Color(0x5a4652), cS = new THREE.Color(0x8a6a50), cWet = new THREE.Color(0x1e3a40);
    terrainMesh(k, L.grid, (x, z, y, slope, out) => {
      const n = vnoise(x * 0.08, z * 0.08, 3);
      out.copy(cA).lerp(cB, clamp(1 - (y + 1) / 4, 0, 1) * 0.85);
      out.lerp(cC, clamp((y - 6) / 10, 0, 1) * 0.8);
      if (segDist(x, z, ...L.shipAt(-30), ...L.shipAt(26)).d < 9) out.lerp(cS, 0.55);
      out.lerp(cR, clamp((slope - 0.45) * 1.6, 0, 0.9));
      // wet dark shore band around the lakes
      for (const l of L.LAKES) { const d = dist2(x, z, l.x, l.z) - l.r; if (d < 6) out.lerp(cWet, sstep(6, 0, d) * 0.6); }
      out.multiplyScalar(0.85 + n * 0.3);
    }, groundDetail(k, k.std(0xffffff, { vc: true, rough: 0.95, surf: { kind: 'terrain', rock: 0x5e4858, moss: 0x2a9a86, veins: 0x4affd8, bump: 1.2 } }), 'grass', 0.42, true), 2.6);
    // layered horizon: near violet mesas, far pale peaks (inside the fog so they read as depth layers)
    backdrop(k, { seed: 9131, n: 26, r0: 165, r1: 235, h0: 18, h1: 46, kind: 'mesa', y: -4, col: 0x5a3a62, colFar: 0x8a5a7a, emissive: 0x1a0818 });

    // lakes (one merged water mesh: fresnel sky reflection, glint, glowing alien depths, foam at the shore)
    const water = waterMesh(k, L.LAKES.map((l) => ({ circle: { x: l.x, y: l.lv, z: l.z, r: l.r + 0.6 } })), {
      deep: 0x06343c, shallow: 0x2ab8a8, glow: 0x0a6a62, skyHor: 0xe08aa8, skyTop: 0x3a1a5e, sunDir: [0.55, 0.32, -0.6], sunCol: 0xffd0a0, foam: 0xd8fff4, opacity: 0.82 });

    // giant mushroom (unique landmark)
    const G = L.GIANT, gy = L.heightAt(G.x, G.z);
    k.merged([
      { g: P.cyl, p: [G.x, gy + 7, G.z], s: [4.2, 14.5, 4.2], c: 0xe8d8c8 },
      { g: P.cyl, p: [G.x, gy + 0.8, G.z], s: [6.2, 1.6, 6.2], c: 0xc8b0a0 },
      { g: P.hemi, p: [G.x, gy + 13.6, G.z], s: [22, 9, 22], c: 0xb040c8 },
      { g: P.cyl, p: [G.x, gy + 13.45, G.z], s: [21.5, 0.4, 21.5], c: 0x6a1a8a },
      ...Array.from({ length: 9 }, (_, i) => ({ g: P.sph, p: [G.x + Math.cos(i * 0.7) * 7, gy + 17 + Math.sin(i) * 1.5, G.z + Math.sin(i * 0.7) * 7], s: 1.4, c: 0xffe8ff })),
    ], k.std(0xffffff, { vc: true, rough: 0.7, emissive: 0x1a0626 }), { cast: true });

    // flora: mushrooms (big from layout + small decor)
    const rr = mulberry(9001);
    const smallMush = scatter(rr, k.ql(50, 110, 170), 3000, -128, 128, -128, 128, (x, z) => L.free(x, z, -1), (x, z) => ({ x, z, y: L.heightAt(x, z), s: 0.5 + rr() * 0.7, hue: rr(), rot: rr() * TAU, tilt: (rr() - 0.5) * 0.4 }));
    const mush = [...L.bigMush, ...smallMush];
    const stemGeo = k.geo(new THREE.CylinderGeometry(0.26, 0.48, 1, 8, k.ql(1, 1, 3)));
    const capCols = [0xff5ab8, 0x5affd2, 0xffa84a, 0x8a7aff, 0xff4a6a];
    const jit = (hex, a) => _col.set(hex).offsetHSL((rr() - 0.5) * 0.04, (rr() - 0.5) * 0.1, (rr() - 0.5) * a).getHex();
    k.inst(stemGeo, k.std(0xffffff, { rough: 0.8, surf: { kind: 'rock', scale: 2.5, strata: 9, bump: 0.5 } }),
      mush.map((m) => ({ p: [m.x, m.y + 2.4 * m.s, m.z], r: [m.tilt, m.rot, 0], s: [m.s, 5 * m.s, m.s], c: jit(0xe8dccc, 0.12) })), { cast: true });
    // caps: lathe dome + lip + gill underside; spots and glowing gills come from the cap shader patch (medium/high)
    k.inst(k.q === 'low' ? P.hemi : capGeo(k, k.ql(10, 10, 14)), k.std(0xffffff, { rough: 0.55, emissive: 0x1a0820, surf: { kind: 'cap', gill: 1.5 } }),
      mush.map((m) => ({ p: [m.x, m.y + 4.8 * m.s - (k.q === 'low' ? 0 : 0.35 * m.s), m.z], r: [m.tilt, m.rot, 0],
        s: k.q === 'low' ? [3.6 * m.s, 1.6 * m.s, 3.6 * m.s] : [3.5 * m.s, 2.2 * m.s, 3.5 * m.s], c: jit(capCols[Math.floor(m.hue * capCols.length)], 0.14) })), { cast: true });
    // glowing bulbs under caps + pods on the ground
    const bulbs = [];
    for (const m of mush) for (let i = 0; i < 3; i++) { const a = m.rot + i * 2.1; bulbs.push({ p: [m.x + Math.cos(a) * 1.1 * m.s, m.y + 4.5 * m.s, m.z + Math.sin(a) * 1.1 * m.s], s: 0.22 * m.s, c: capCols[(Math.floor(m.hue * 5) + 1) % 5] }); }
    const pods = scatter(rr, k.ql(90, 200, 320), 4000, -128, 128, -128, 128, (x, z) => L.free(x, z, -2), (x, z) => ({ p: [x, L.heightAt(x, z) + 0.25, z], s: 0.3 + rr() * 0.4, c: rr() < 0.5 ? 0x7affe0 : 0xff8af0 }));
    k.inst(P.sphLo, k.glow(0xffffff), [...bulbs, ...pods]);
    // coloured light pools under the big mushrooms (their bulbs light the moss)
    for (const m of L.bigMush) k.pools.push({ x: m.x, z: m.z, r: 3.2 * m.s, c: capCols[(Math.floor(m.hue * 5) + 1) % 5], i: 0.22 });
    // tendril spires
    const tendrils = scatter(rr, k.ql(70, 140, 220), 4000, -128, 128, -128, 128, (x, z) => L.free(x, z, -1.5), (x, z) => ({
      p: [x, L.heightAt(x, z) + 1.0, z], r: [(rr() - 0.5) * 0.5, rr() * TAU, (rr() - 0.5) * 0.5], s: [0.35 + rr() * 0.2, 2 + rr() * 2.5, 0.35], c: rr() < 0.5 ? 0x2ab89a : 0xc0408a }));
    k.inst(P.cone5, k.std(0xffffff, { rough: 0.7, flat: true, surf: { sway: 0.05 } }), tendrils);
    // grass tufts
    if (q !== 'low') {
      const tuft = bladeTuft(k, k.ql(0, 5, 7), 0.75, 0.035);
      const grass = scatter(rr, k.ql(0, 1400, 4200), 12000, -130, 130, -130, 130, (x, z) => L.free(x, z, -3.5), (x, z) => {
        const y = L.heightAt(x, z), lowG = y < 1; return { p: [x, y - 0.05, z], r: [0, rr() * TAU, 0], s: 0.8 + rr() * 0.9, c: jit(lowG ? 0x3ac0a0 : (rr() < 0.3 ? 0xc06ab0 : 0x8a5ab0), 0.18) }; });
      k.inst(tuft, k.std(0xffffff, { rough: 0.9, side: THREE.DoubleSide, surf: { sway: 0.09 } }), grass);
    }
    // rocks
    const smallRocks = scatter(rr, k.ql(38, 80, 120), 3000, -130, 130, -130, 130, (x, z) => L.free(x, z, -2), (x, z) => {
      const s = 0.4 + rr() * 1.2; return { x, z, y: L.heightAt(x, z), s, rot: [rr() * 3, rr() * 3, rr() * 3] }; });
    k.inst(rockGeo(k, 3), k.std(0xffffff, { flat: true, rough: 0.95, surf: { kind: 'rock', moss: 0x2a8a78, mossAmt: 0.55, tint: 0x8a5a4a, bump: 1.4 } }),
      [...L.bigRocks, ...smallRocks].map((r) => ({ p: [r.x, r.y + 0.15 * r.s, r.z], r: r.rot, s: [r.s, r.s * 0.75, r.s * 0.9], c: jit(0x6a5468, 0.12) })), { cast: true, recv: true });

    // crystal caves: boulder walls + roof arches (merged) + crystals (instanced) + floor glow
    const caveParts = [];
    for (const r of L.caveRocks) {
      caveParts.push({ g: P.dode, p: [r.x, r.y + r.rad * 0.55, r.z], r: [r.rot, r.rot * 2, 0], s: [r.rad * 2, r.rad * 2.2, r.rad * 2], c: 0x4a3a50 });
    }
    for (const c of L.CAVES) {
      const cy = L.heightAt(c.x, c.z);
      for (let i = 0; i < 7; i++) { const a = c.gap + Math.PI + (i - 3) * 0.42; caveParts.push({ g: P.dode, p: [c.x + Math.cos(a) * 9, cy + 8.5, c.z + Math.sin(a) * 9], r: [i, i * 0.7, 0], s: [7, 3.2, 7], c: 0x3e3046 }); }
      caveParts.push({ g: P.dode, p: [c.x - Math.cos(c.gap) * 3, cy + 10, c.z - Math.sin(c.gap) * 3], r: [0.3, 1, 0], s: [9, 3, 9], c: 0x3a2c42 });
    }
    k.merged(caveParts, k.std(0xffffff, { vc: true, flat: true, rough: 0.95, surf: { kind: 'rock', strata: 2.2, tint: 0x6a4a8a, glow: 0x9a6aff, glowAmt: 0.8, bump: 1.6 } }), { cast: true, recv: true });
    const crystals = [], floor = [];
    for (const [ci, c] of L.CAVES.entries()) {
      const cr = mulberry(1200 + ci), cy = L.heightAt(c.x, c.z);
      for (let i = 0; i < k.ql(16, 26, 36); i++) {
        const a = cr() * TAU, da = Math.atan2(Math.sin(a - c.gap), Math.cos(a - c.gap));
        if (Math.abs(da) < 0.7) continue;
        const R = 7 + cr() * 4.5, x = c.x + Math.cos(a) * R, z = c.z + Math.sin(a) * R;
        if (L.pois.some((p) => dist2(x, z, p.x, p.z) < 2.2)) continue;
        crystals.push({ p: [x, cy + 0.8, z], r: [(cr() - 0.5) * 0.8, cr() * 3, (cr() - 0.5) * 0.8], s: [0.6 + cr() * 0.6, 2 + cr() * 3.5, 0.6 + cr() * 0.6], c: c.col });
      }
      for (let i = 0; i < 6; i++) { const a = c.gap + Math.PI + (i - 2.5) * 0.4; crystals.push({ p: [c.x + Math.cos(a) * 8, cy + 6.6, c.z + Math.sin(a) * 8], r: [Math.PI, 0, (i - 2.5) * 0.2], s: [0.5, 2.4, 0.5], c: c.col }); }
      if (k.q === 'low') floor.push({ g: new THREE.CircleGeometry(9, 32), p: [c.x, cy + 0.06, c.z], r: [-Math.PI / 2, 0, 0], c: new THREE.Color(c.col).multiplyScalar(0.35).getHex() });
      else {
        k.pools.push({ x: c.x, z: c.z, r: 11, c: c.col, i: 0.75 });
        // a faint shaft of light falling through the gap in the cave roof
        k.shafts.push({ p: [c.x - Math.cos(c.gap) * 2, cy, c.z - Math.sin(c.gap) * 2], h: 12, r: 3.2, c: c.col, i: 0.03 });
      }
      if (k.q === 'high') { const pl = new THREE.PointLight(c.col, 30, 26, 2); pl.position.set(c.x, cy + 4, c.z); k.add(pl); }
    }
    k.inst(P.oct, k.glow(0xffffff), crystals);
    if (floor.length) k.merged(floor, k.glow(0xffffff, { vc: true, additive: true }));

    // crashed ship "Ayaz-7"
    const S = L.SHIP, hs = L.hs, A = -S.a + Math.PI / 2;  // rotation.y aligning local +Z with ship dir
    const sp = (t, side = 0, y = 0) => { const [x, z] = L.shipAt(t, side); return [x, hs + y, z]; };
    const hull = [
      { g: P.sph, p: sp(0, 0, 2.6), r: [0.12, A, 0.08, 'YXZ'], s: [8.2, 6.2, 42], c: 0xb8bcc8 },
      { g: P.sph, p: sp(4, 0, 4.6), r: [0.12, A, 0.08, 'YXZ'], s: [5.2, 3.2, 24], c: 0x8a92a4 },
      { g: P.box, p: sp(-4, -9.5, 1.2), r: [0.1, A, -0.3, 'YXZ'], s: [12, 0.6, 7], c: 0x9aa0ae },
      { g: P.box, p: sp(-6, -14, 0.6), r: [0.5, A + 0.3, -0.4, 'YXZ'], s: [3, 0.5, 4], c: 0x6a7080 },
      { g: P.cyl, p: sp(-21, -3, 4.6), r: [Math.PI / 2 + 0.12, A, 0, 'YXZ'], s: [3.6, 7, 3.6], c: 0x5a6070 },
      { g: P.cyl, p: sp(-21, 3, 4.6), r: [Math.PI / 2 + 0.12, A, 0, 'YXZ'], s: [3.6, 7, 3.6], c: 0x5a6070 },
      { g: P.box, p: sp(-17, 0, 6.8), r: [0.12, A, 0, 'YXZ'], s: [0.6, 5, 7], c: 0xa04040 },
      { g: P.box, p: sp(12, 0, 5.6), r: [0.12, A, 0.08, 'YXZ'], s: [3, 1.2, 8], c: 0x2a3040 },
    ];
    k.merged(hull, k.std(0xffffff, { vc: true, rough: 0.4, metal: 0.75, surf: { kind: 'stone', bw: 2.4, bh: 1.1, moss: 0x2a2018, mossAmt: 0.7, base: 0.5, bump: 0.7 } }), { cast: true, recv: true });
    const shipGlow = [
      { g: P.cyl, p: sp(-24.6, -3, 5.0), r: [Math.PI / 2 + 0.12, A, 0, 'YXZ'], s: [2.6, 0.3, 2.6], c: 0xff7a3a },
      { g: P.cyl, p: sp(-24.6, 3, 5.0), r: [Math.PI / 2 + 0.12, A, 0, 'YXZ'], s: [2.6, 0.3, 2.6], c: 0x3a8aff },
      { g: P.box, p: sp(12, 0, 6.25), r: [0.12, A, 0.08, 'YXZ'], s: [2.4, 0.15, 6.4], c: 0x6af0ff },
      ...[-12, -6, 0, 6].map((t) => ({ g: P.box, p: sp(t, 4.05, 2.8 - t * 0.12), r: [0.12, A, 0.5, 'YXZ'], s: [0.15, 0.4, 3], c: 0x6af0ff })),
    ];
    k.merged(shipGlow, k.glow(0xffffff, { vc: true }));
    const dr = mulberry(4242), debris = [];
    for (let i = 0; i < k.ql(18, 30, 44); i++) {
      const t = -34 + dr() * 64, side = (dr() - 0.5) * 22, [x, z] = L.shipAt(t, side);
      if (Math.abs(side) < 5 && t > -26 && t < 24) continue;
      if (L.pois.some((p) => dist2(x, z, p.x, p.z) < 2.5)) continue;
      debris.push({ p: [x, L.heightAt(x, z) + 0.2, z], r: [dr() * 3, dr() * 3, dr() * 3], s: [0.4 + dr() * 1.6, 0.2 + dr() * 0.5, 0.4 + dr() * 2], c: dr() < 0.3 ? 0x3a3f4a : 0x9aa0ae });
    }
    k.inst(P.box, k.std(0xffffff, { rough: 0.5, metal: 0.6 }), debris, { cast: true });
    // smoke column from the engines
    {
      const n = k.ql(60, 110, 180), pos = new Float32Array(n * 3), seeds = new Float32Array(n), [x, , z] = sp(-23, 0, 3);
      const r2 = mulberry(31);
      for (let i = 0; i < n; i++) { pos[i * 3] = x + (r2() - 0.5) * 4; pos[i * 3 + 1] = hs + 6.5; pos[i * 3 + 2] = z + (r2() - 0.5) * 4; seeds[i] = r2(); }
      const g = k.geo(new THREE.BufferGeometry());
      g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('aSeed', new THREE.BufferAttribute(seeds, 1));
      const m = k.shader({ vs: SMOKE_VS, fs: SMOKE_FS, transparent: true, depthWrite: false,
        uniforms: { uSize: { value: 5.5 }, uRise: { value: 26 }, uRate: { value: 0.07 }, uColor: { value: new THREE.Color(0x5a4a5a) }, uAlpha: { value: 0.55 } } });
      const pts = new THREE.Points(g, m); pts.frustumCulled = false; k.add(pts);
      k.pools.push({ x, z, r: 9, c: 0xff7a3a, i: 0.5 });
      if (k.q === 'high') { const fl = new THREE.PointLight(0xff8a3a, 25, 30, 2); fl.position.set(x, hs + 3, z); k.add(fl); k.updaters.push((dt, t) => { fl.intensity = 20 + Math.sin(t * 13) * 4 + Math.sin(t * 7.3) * 4; }); }
    }

    // Gözcü Taşı (monolith) + runes
    const M = L.MONO, my = L.heightAt(M.x, M.z);
    k.merged([
      { g: P.box, p: [M.x, my + 0.6, M.z], s: [6, 1.2, 6], c: 0x3a3442 },
      { g: P.box, p: [M.x, my + 9.5, M.z], r: [0, 0.4, 0], s: [3.2, 18, 3.2], c: 0x24202c },
      { g: P.oct, p: [M.x, my + 19.6, M.z], r: [0, 0.4, 0], s: [3.4, 3.4, 3.4], c: 0x24202c },
    ], k.std(0xffffff, { vc: true, rough: 0.35, metal: 0.5, surf: { kind: 'stone', bw: 1.6, bh: 0.95, carve: true, carveStep: 1.9, carveOff: 0.4 } }), { cast: true });
    const runeParts = [];
    for (let i = 0; i < 8; i++) for (const f of [0, 1, 2, 3]) {
      const a = 0.4 + f * Math.PI / 2, nx = Math.sin(a), nz = Math.cos(a);
      runeParts.push({ g: P.box, p: [M.x + nx * 1.62, my + 3 + i * 1.9, M.z + nz * 1.62], r: [0, a, 0], s: [1.2 - (i % 3) * 0.3, 0.16, 0.05], c: 0x7af0ff });
    }
    runeParts.push({ g: P.sph, p: [M.x, my + 19.6, M.z], s: 1.2, c: 0xbaffff });
    k.merged(runeParts, k.glow(0xffffff, { vc: true }));
    k.pools.push({ x: M.x, z: M.z, r: 7, c: 0x7af0ff, i: 0.35 });
    k.shafts.push({ p: [M.x, my + 19.6, M.z], h: 70, r: 1.4, c: 0x9affff, i: 0.035 });

    // landing beacon at spawn
    const B = [L.SPAWN.x - 9, L.SPAWN.z + 4], by = L.heightAt(B[0], B[1]);
    if (q === 'low') {
      k.merged([
        { g: P.cyl6, p: [B[0], by + 5.5, B[1]], s: [1.4, 11, 1.4], c: 0x8a92a4 }, { g: P.cyl6, p: [B[0], by + 0.3, B[1]], s: [4, 0.6, 4], c: 0x5a6070 },
        { g: P.cyl6, p: [L.SPAWN.x, by + 0.08, L.SPAWN.z], s: [14, 0.16, 14], c: 0x4a5060 },
      ], k.std(0xffffff, { vc: true, metal: 0.6, rough: 0.4 }), { recv: true });
    } else {
      // landing pad: 8 deck-plated wedge panels with darker seams, a raised rim and a beacon mast with struts
      const SX = L.SPAWN.x, SZ = L.SPAWN.z, padParts = [];
      for (let i = 0; i < 8; i++) {
        const a = i / 8 * TAU;
        padParts.push({ g: P.cyl, p: [SX, by + 0.09 + (i % 2) * 0.004, SZ], r: [0, a, 0], s: [13.4, 0.18, 13.4], c: i % 2 ? 0x565c6c : 0x4c5262 });
        padParts.push({ g: P.box, p: [SX + Math.cos(a) * 7.2, by + 0.2, SZ + Math.sin(a) * 7.2], r: [0, -a, 0], s: [12.8, 0.04, 0.16], c: 0x262a34 });
      }
      padParts.push({ g: P.cyl, p: [SX, by + 0.04, SZ], s: [14.2, 0.3, 14.2], c: 0x30343e });
      padParts.push({ g: P.cyl, p: [SX, by + 0.2, SZ], s: [3.2, 0.06, 3.2], c: 0x3a3f4c });
      padParts.push({ g: P.cyl6, p: [B[0], by + 5.5, B[1]], s: [1.4, 11, 1.4], c: 0x8a92a4 }, { g: P.cyl6, p: [B[0], by + 0.3, B[1]], s: [4, 0.6, 4], c: 0x5a6070 });
      for (let i = 0; i < 3; i++) { const a = i / 3 * TAU + 0.3; padParts.push({ g: P.box, p: [B[0] + Math.cos(a) * 1.4, by + 2.6, B[1] + Math.sin(a) * 1.4], r: [0, -a, 0.35], s: [0.18, 5.4, 0.18], c: 0x6a7080 }); }
      for (const h of [4, 8]) padParts.push({ g: P.cyl6, p: [B[0], by + h, B[1]], s: [1.9, 0.25, 1.9], c: 0x5a6070 });
      planarUV(k, k.merged(padParts, groundDetail(k, k.std(0xffffff, { vc: true, metal: 0.55, rough: 0.5 }), 'deck', 0.55, true), { recv: true }), 3.2);
    }
    const padLights = [];
    if (q !== 'low') for (let i = 0; i < 24; i++) { const a = i / 24 * TAU; padLights.push({ g: P.box, p: [L.SPAWN.x + Math.cos(a) * 12.4, by + 0.22, L.SPAWN.z + Math.sin(a) * 12.4], r: [0, -a, 0], s: [0.25, 0.08, 0.7], c: i % 6 ? 0x6af0ff : 0xffb04a }); }
    const beaconGlow = k.merged([{ g: P.sph, p: [B[0], by + 11.6, B[1]], s: 1.3, c: 0x6af0ff },
      { g: P.torus, p: [L.SPAWN.x, by + 0.2, L.SPAWN.z], r: [Math.PI / 2, 0, 0], s: [13, 13, 4], c: 0x6af0ff }, ...padLights], k.glow(0xffffff, { vc: true }));
    k.pools.push({ x: B[0], z: B[1], r: 6, c: 0x6af0ff, i: 0.4 }, { x: L.SPAWN.x, z: L.SPAWN.z, r: 15, c: 0x4ad8e8, i: 0.08, y: by + 0.2, lift: 0.04 });
    k.shafts.push({ p: [B[0], by + 11.6, B[1]], h: 60, r: 0.9, c: 0x6af0ff, i: 0.05 });

    // floating jellies (animated instanced)
    const nJ = k.ql(6, 10, 14), jr = mulberry(66), jel = [];
    for (let i = 0; i < nJ; i++) jel.push({ x: (jr() - 0.5) * 220, z: (jr() - 0.5) * 220, y: 14 + jr() * 18, ph: jr() * TAU, s: 1.5 + jr() * 2, sp: 0.2 + jr() * 0.3 });
    const jm = k.inst(P.hemi, k.glow(0xffffff, { additive: true, opacity: 0.55 }), jel.map((j) => ({ p: [j.x, j.y, j.z], s: j.s, c: jr() < 0.5 ? 0x9a7aff : 0x5affd2 })));
    // floating spores
    const nS = k.ql(250, 450, 700), sp2 = new Float32Array(nS * 3), sr = mulberry(77);
    for (let i = 0; i < nS; i++) { sp2[i * 3] = (sr() - 0.5) * 260; sp2[i * 3 + 1] = 1 + sr() * 18; sp2[i * 3 + 2] = (sr() - 0.5) * 260; }
    const spores = k.points(sp2, { color: 0xc8ffe8, size: 0.35, opacity: 0.8 });

    const jM = new THREE.Matrix4();
    return (dt, t) => {
      for (const u of k.updaters) u(dt, t);
      if (jm) {
        for (let i = 0; i < jel.length; i++) {
          const j = jel[i], pulse = 1 + Math.sin(t * 2 + j.ph) * 0.12;
          j.x += Math.sin(j.ph + t * 0.05) * j.sp * dt; j.z += Math.cos(j.ph + t * 0.05) * j.sp * dt;
          setM(jM, j.x, j.y + Math.sin(t * 0.7 + j.ph) * 1.5, j.z, 0, t * 0.2 + j.ph, 0, j.s * pulse, j.s / pulse, j.s * pulse);
          jm.setMatrixAt(i, jM);
        }
        jm.instanceMatrix.needsUpdate = true;
      }
      spores.rotation.y = t * 0.004; spores.position.y = Math.sin(t * 0.3) * 0.6;
      void water;
      if (beaconGlow) beaconGlow.rotation.y = 0;
    };
  }

  return { layout, decorate };
})();

// ═════════════════════════════════════════ MAP 2: tapinak_k ═════════════════════════════════════════
// Invented deities of the complex (original): used by statues, temples and lore.
export const DEITIES_C = {
  solmira: { name: 'Solmira', title: 'Güneş Ana', glow: 0xffc24a },
  nevhara: { name: 'Nevhara', title: 'Ay Dokumacısı', glow: 0xbfd4ff },
  taruk: { name: 'Taruk', title: 'Taş Bekçisi', glow: 0xff9a4a },
  yelvan: { name: 'Yelvan', title: 'Rüzgâr Kanatlısı', glow: 0x9affd8 },
  okkara: { name: 'Okkara', title: 'Bin Gözlü Zaman', glow: 0xd08aff },
  merhun: { name: 'Merhun', title: 'Derin Su Yılanı', glow: 0x5ad0ff },
};

// Statue of a deity, local coords (pedestal base at y=0, facing +Z). Returns { stone, glow } geometries.
function statueGeos(P, deity, sc = 1) {
  const st = [], gl = [], S = 0xa8a090, D = 0x8c8676, G = DEITIES_C[deity]?.glow ?? 0xffffff;
  const ped = sc < 0.9 ? 2.4 : 3, pedH = sc < 0.9 ? 1.2 : 1.5;
  st.push({ g: P.box, p: [0, pedH / 2, 0], s: [ped, pedH, ped], c: D }, { g: P.box, p: [0, pedH + 0.1, 0], s: [ped + 0.3, 0.2, ped + 0.3], c: S });
  const y0 = pedH + 0.2;
  const A = (o) => { o.p = [o.p[0] * sc, y0 + o.p[1] * sc, o.p[2] * sc]; o.s = Array.isArray(o.s) ? o.s.map((v) => v * sc) : o.s * sc; return o; };
  const push = (arr, list) => list.forEach((o) => arr.push(A(o)));
  if (deity === 'solmira') {
    push(st, [{ g: P.cone, p: [0, 1.8, 0], s: [2.6, 3.6, 2.2], c: S }, { g: P.cyl, p: [0, 4.2, 0], s: [1.2, 1.6, 0.9], c: S }, { g: P.sph, p: [0, 5.5, 0], s: 0.95, c: S },
      { g: P.cyl, p: [-0.85, 5.6, 0], r: [0, 0, 0.55], s: [0.28, 1.8, 0.28], c: S }, { g: P.cyl, p: [0.85, 5.6, 0], r: [0, 0, -0.55], s: [0.28, 1.8, 0.28], c: S },
      { g: P.cyl, p: [-0.75, 3.9, 0.5], r: [1.2, 0, 0], s: [0.26, 1.4, 0.26], c: S }, { g: P.cyl, p: [0.75, 3.9, 0.5], r: [1.2, 0, 0], s: [0.26, 1.4, 0.26], c: S },
      { g: P.cyl, p: [0, 7.3, -0.1], r: [Math.PI / 2, 0, 0], s: [2.4, 0.25, 2.4], c: D }]);
    push(gl, [{ g: P.torus, p: [0, 7.3, 0.05], s: [2.9, 2.9, 5], c: G }, { g: P.sph, p: [-0.3, 5.6, 0.42], s: 0.16, c: G }, { g: P.sph, p: [0.3, 5.6, 0.42], s: 0.16, c: G },
      ...Array.from({ length: 10 }, (_, i) => { const a = i / 10 * TAU; return { g: P.cone, p: [Math.cos(a) * 1.9, 7.3 + Math.sin(a) * 1.9, 0], r: [0, 0, a - Math.PI / 2], s: [0.3, 0.9, 0.3], c: G }; })]);
  } else if (deity === 'nevhara') {
    push(st, [{ g: P.cone, p: [0, 2.4, 0], s: [2.2, 4.8, 2], c: S }, { g: P.cyl, p: [0, 5.1, 0], s: [1, 1.4, 0.8], c: S }, { g: P.sph, p: [0, 6.2, 0], s: 0.85, c: S },
      { g: P.box, p: [0, 3.6, -0.75], r: [-0.1, 0, 0], s: [2.6, 4.6, 0.15], c: D }, { g: P.cyl, p: [0.9, 4.4, 0.6], r: [0.3, 0, 0.2], s: [0.2, 1.6, 0.2], c: D },
      { g: P.cyl, p: [-0.6, 4.6, 0.45], r: [1.0, 0, 0.3], s: [0.24, 1.3, 0.24], c: S }]);
    push(gl, [{ g: P.arc, p: [0, 7.1, 0], r: [0, 0, -Math.PI * 0.12], s: [1.8, 1.8, 2], c: G }, { g: P.sph, p: [-0.26, 6.3, 0.38], s: 0.13, c: G },
      { g: P.sph, p: [0.26, 6.3, 0.38], s: 0.13, c: G }, { g: P.oct, p: [0.9, 5.4, 0.75], s: 0.35, c: G }]);
  } else if (deity === 'taruk') {
    push(st, [{ g: P.box, p: [-0.65, 1.1, 0], s: [0.9, 2.2, 0.9], c: S }, { g: P.box, p: [0.65, 1.1, 0], s: [0.9, 2.2, 0.9], c: S },
      { g: P.box, p: [0, 3.3, 0], s: [2.6, 2.2, 1.5], c: S }, { g: P.sph, p: [-1.45, 4.2, 0], s: 1.2, c: D }, { g: P.sph, p: [1.45, 4.2, 0], s: 1.2, c: D },
      { g: P.box, p: [-1.65, 2.9, 0.2], s: [0.7, 2, 0.7], c: S }, { g: P.box, p: [1.65, 2.9, 0.2], s: [0.7, 2, 0.7], c: S }, { g: P.box, p: [0, 5.0, 0], s: [1.1, 1.1, 1.1], c: S },
      { g: P.arc, p: [-0.75, 5.4, 0], r: [0, Math.PI / 2, 0.6], s: [1.2, 1.2, 2.6], c: D }, { g: P.arc, p: [0.75, 5.4, 0], r: [0, Math.PI / 2, 2.0], s: [1.2, 1.2, 2.6], c: D },
      { g: P.cyl, p: [1.65, 2.8, 0.9], s: [0.22, 3.4, 0.22], c: D }, { g: P.box, p: [1.65, 4.6, 0.9], s: [1.5, 0.85, 0.85], c: D }]);
    push(gl, [{ g: P.box, p: [-0.25, 5.1, 0.56], s: [0.22, 0.12, 0.05], c: G }, { g: P.box, p: [0.25, 5.1, 0.56], s: [0.22, 0.12, 0.05], c: G },
      { g: P.oct, p: [0, 3.5, 0.78], s: [0.6, 0.6, 0.15], c: G }]);
  } else if (deity === 'yelvan') {
    push(st, [{ g: P.cone, p: [0, 1.8, 0], s: [1.6, 3.6, 1.4], c: S }, { g: P.cyl, p: [0, 4.3, 0], s: [0.9, 1.6, 0.7], c: S }, { g: P.sph, p: [0, 5.5, 0], s: 0.75, c: S },
      { g: P.cyl, p: [0.9, 3.4, 0.5], s: [0.15, 6.2, 0.15], c: D }]);
    for (const sd of [-1, 1]) for (let i = 0; i < 4; i++) st.push(A({ g: P.box, p: [sd * (0.9 + i * 0.55), 4.9 + i * 0.35, -0.55], r: [0, 0, sd * (0.55 + i * 0.32)], s: [0.45, 3.6 - i * 0.4, 0.12], c: i % 2 ? S : D }));
    push(gl, [{ g: P.cone, p: [0.9, 6.8, 0.5], s: [0.35, 0.9, 0.35], c: G }, { g: P.sph, p: [-0.22, 5.55, 0.33], s: 0.12, c: G }, { g: P.sph, p: [0.22, 5.55, 0.33], s: 0.12, c: G }]);
  } else if (deity === 'okkara') {
    push(st, [{ g: P.cone, p: [0, 1.3, 0], s: [3, 2.6, 2.6], c: S }, { g: P.cyl, p: [0, 3.4, 0], s: [1.4, 1.6, 1.1], c: S }, { g: P.sph, p: [0, 4.9, 0], s: 1.2, c: S },
      { g: P.cyl, p: [-0.8, 3.3, 0.6], r: [1.3, 0, 0.3], s: [0.3, 1.4, 0.3], c: S }, { g: P.cyl, p: [0.8, 3.3, 0.6], r: [1.3, 0, -0.3], s: [0.3, 1.4, 0.3], c: S }]);
    push(gl, [{ g: P.torus, p: [0, 5.3, -0.7], s: [3.6, 3.6, 4], c: G }, { g: P.cone, p: [0, 3.1, 1.1], r: [Math.PI, 0, 0], s: [0.5, 0.5, 0.5], c: G }, { g: P.cone, p: [0, 2.6, 1.1], s: [0.5, 0.5, 0.5], c: G },
      ...Array.from({ length: 9 }, (_, i) => { const a = i / 9 * TAU; return { g: P.sph, p: [Math.cos(a) * 1.8, 5.3 + Math.sin(a) * 1.8, -0.65], s: 0.32, c: G }; }),
      { g: P.sph, p: [0, 5.1, 0.55], s: [0.4, 0.22, 0.1], c: G }]);
  } else if (deity === 'merhun') {
    push(st, [{ g: P.torusFat, p: [0, 0.4, 0], r: [Math.PI / 2, 0, 0], s: [3, 3, 3], c: S }, { g: P.torusFat, p: [0, 1.3, 0], r: [Math.PI / 2, 0, 0.8], s: [2.4, 2.4, 2.6], c: D },
      { g: P.torusFat, p: [0, 2.1, 0], r: [Math.PI / 2, 0, 1.6], s: [1.8, 1.8, 2.2], c: S }, { g: P.cyl, p: [0, 3.9, 0.3], r: [0.3, 0, 0], s: [0.7, 3.2, 0.7], c: S },
      { g: P.sph, p: [0, 5.6, 0.9], s: [1.4, 0.9, 2.2], c: S }, { g: P.cone, p: [-0.75, 5.8, 0.6], r: [0, 0, 1.0], s: [0.3, 1.2, 0.6], c: D }, { g: P.cone, p: [0.75, 5.8, 0.6], r: [0, 0, -1.0], s: [0.3, 1.2, 0.6], c: D }]);
    push(gl, [{ g: P.sph, p: [-0.45, 5.75, 1.6], s: 0.2, c: G }, { g: P.sph, p: [0.45, 5.75, 1.6], s: 0.2, c: G }, { g: P.oct, p: [0, 6.15, 1.2], s: 0.35, c: G }]);
  }
  return { stone: mergeParts(st), glow: mergeParts(gl), pedHalf: ped / 2, pedH, top: y0 + 8 * sc };
}

const TK = (() => {
  const SIZE = 220, HALF = 110, SEG = 128;
  const ZC = -40, TER = [{ h: 22, top: 4 }, { h: 17, top: 8 }, { h: 12, top: 12 }, { h: 7, top: 16 }];
  const STAIR = { hw: 4, z0: -8, z1: -33 };
  const ramp = (z) => clamp(0.2 + 16 * (STAIR.z0 - z) / (STAIR.z0 - STAIR.z1), 0, 16);
  const TEMPLES = [
    { id: 'ay', name: 'Ay Tapınağı', deity: 'nevhara', x: -52, z: 8, rot: Math.PI / 2 },
    { id: 'ruzgar', name: 'Rüzgâr Tapınağı', deity: 'yelvan', x: 52, z: 8, rot: -Math.PI / 2 },
    { id: 'su', name: 'Su Tapınağı', deity: 'merhun', x: -52, z: -70, rot: Math.PI / 2 },
    { id: 'tas', name: 'Taş Tapınağı', deity: 'taruk', x: 52, z: -70, rot: -Math.PI / 2 },
  ];
  const tl = (T, lx, lz) => [T.x + lx * Math.cos(T.rot) + lz * Math.sin(T.rot), T.z - lx * Math.sin(T.rot) + lz * Math.cos(T.rot)];
  const toLocal = (T, x, z) => { const dx = x - T.x, dz = z - T.z, c = Math.cos(T.rot), s = Math.sin(T.rot); return [dx * c - dz * s, dx * s + dz * c]; };
  const tbox = (T, lx0, lx1, lz0, lz1, y0, y1) => {
    const a = tl(T, lx0, lz0), b = tl(T, lx1, lz1);
    return { min: [Math.min(a[0], b[0]), y0, Math.min(a[1], b[1])], max: [Math.max(a[0], b[0]), y1, Math.max(a[1], b[1])] };
  };
  const PLAT = { hx: 6, hz: 8, h: 0.9, band: 1.65 };
  const platH = (T, x, z) => {
    const [lx, lz] = toLocal(T, x, z), e = Math.min(PLAT.hx - Math.abs(lx), PLAT.hz - Math.abs(lz));
    return e <= 0 ? -Infinity : e >= PLAT.band ? PLAT.h : PLAT.h * e / PLAT.band;
  };
  const STATUES = [
    { deity: 'solmira', x: -12, z: 54, face: [0, 54] }, { deity: 'nevhara', x: 12, z: 54, face: [0, 54] },
    { deity: 'taruk', x: -12, z: 40, face: [0, 40] }, { deity: 'yelvan', x: 12, z: 40, face: [0, 40] },
    { deity: 'okkara', x: -18, z: 11, face: [0, 11] }, { deity: 'merhun', x: 18, z: 11, face: [0, 11] },
    { deity: 'taruk', x: 55.5, z: -40, face: [40, -40], sc: 0.65 },
  ].map((s) => ({ ...s, rot: facingTo(s.x, s.z, s.face), sc: s.sc || 1 }));
  const CRYPT = { x0: -64, x1: -52, z0: -46, z1: -34, floor: -5, cx0: -60, cx1: -56, cz0: -34, cz1: -22 };
  const ROOM = { x0: 58, x1: 70, z0: -46, z1: -34, gz0: -41, gz1: -39, t: 1, h: 5.5 };
  const POOL = { x0: -10, x1: 10, z0: 6, z1: 16 };
  const WALL = { x: 72, zN: -90, zS: 63, t: 2, h: 6 };
  const SPAWN = { x: 0, z: 88 };
  const OBELISKS = [33, 47, 58].flatMap((z) => [[-7.8, z], [7.8, z]]);
  const BRAZIERS = [[-6.5, -10], [6.5, -10], [-29, -7], [29, -7], [-29, 29], [29, 29], [-4.5, 61], [4.5, 61],
    ...TEMPLES.flatMap((T) => [tl(T, -3.4, 9.2), tl(T, 3.4, 9.2)])];

  const baseH = (x, z) => {
    let h = (fbm(x * 0.02 + 5, z * 0.02 + 9, 303) - 0.5) * 7 + (fbm(x * 0.09, z * 0.09, 17, 3) - 0.5) * 1.2;
    const d = Math.max(Math.abs(x), Math.abs(z));
    if (d > 90) h += ((d - 90) / 20) ** 2 * 30;
    return h;
  };
  function rawH(x, z) {
    let h = baseH(x, z);
    h = rectFlatten(h, x, z, -WALL.x - 4, WALL.x + 4, WALL.zN - 4, WALL.zS + 4, 9, 0);
    h = rectFlatten(h, x, z, -7, 7, WALL.zS, 100, 7, 0);
    h = flatten(h, x, z, SPAWN.x, SPAWN.z, 10, 18, 0);
    return h;
  }
  let cached = null;
  function layout() {
    if (cached) return cached;
    const grid = makeGrid(SIZE, SEG, rawH);
    function heightAt(x, z) {
      if (x >= CRYPT.x0 && x <= CRYPT.x1 && z >= CRYPT.z0 && z <= CRYPT.z1) return CRYPT.floor;
      if (x >= CRYPT.cx0 && x <= CRYPT.cx1 && z > CRYPT.cz0 && z <= CRYPT.cz1) return CRYPT.floor * (CRYPT.cz1 - z) / (CRYPT.cz1 - CRYPT.cz0);
      if (x >= POOL.x0 && x <= POOL.x1 && z >= POOL.z0 && z <= POOL.z1) return -0.55;
      let h = grid.sample(x, z);
      if (x >= POOL.x0 - 0.5 && x <= POOL.x1 + 0.5 && z >= POOL.z0 - 0.5 && z <= POOL.z1 + 0.5) h = Math.max(h, 0.3);
      const zz = z - ZC;
      for (const t of TER) if (Math.abs(x) <= t.h && Math.abs(zz) <= t.h) h = Math.max(h, t.top);
      if (Math.abs(x) <= STAIR.hw && z <= STAIR.z0 && z >= STAIR.z1 - 0.5) h = Math.max(h, ramp(z));
      for (const T of TEMPLES) { const p = platH(T, x, z); if (p > h) h = p; }
      return h;
    }
    const C = [];
    const add = (b) => C.push(b);
    // border
    add({ min: [-HALF - 4, -60, -HALF], max: [-HALF + 2, 120, HALF] }); add({ min: [HALF - 2, -60, -HALF], max: [HALF + 4, 120, HALF] });
    add({ min: [-HALF, -60, -HALF - 4], max: [HALF, 120, -HALF + 2] }); add({ min: [-HALF, -60, HALF - 2], max: [HALF, 120, HALF + 4] });
    // enclosure walls (gaps: south gate x∈[-7,7], west breach z∈[-20,-12], east breach z∈[-82,-76])
    const W = WALL, wy0 = -1, wy1 = W.h;
    const walls = [
      [-W.x - W.t, -W.x, W.zN - W.t, -20], [-W.x - W.t, -W.x, -12, W.zS + W.t],
      [W.x, W.x + W.t, W.zN - W.t, -82], [W.x, W.x + W.t, -76, W.zS + W.t],
      [-W.x, W.x, W.zN - W.t, W.zN],
      [-W.x, -12, W.zS, W.zS + W.t], [12, W.x, W.zS, W.zS + W.t],
    ];
    for (const w of walls) add({ min: [w[0], wy0, w[2]], max: [w[1], wy1, w[3]] });
    add(boxC(-9.5, 64, 2.5, 2.5, -1, 11)); add(boxC(9.5, 64, 2.5, 2.5, -1, 11));   // gate towers
    // ziggurat terraces (sides solid, tops walkable; stair strip cut out)
    for (const [i, t] of TER.entries()) {
      const zN = ZC - t.h, zS = ZC + t.h, y1 = t.top - 0.05;
      if (i === TER.length - 1) { add({ min: [-t.h, -1, zN], max: [t.h, y1, zS] }); continue; }
      add({ min: [-t.h, -1, zN], max: [-STAIR.hw, y1, zS] }); add({ min: [STAIR.hw, -1, zN], max: [t.h, y1, zS] });
      add({ min: [-STAIR.hw, -1, zN], max: [STAIR.hw, y1, STAIR.z1] });
    }
    // stair cheeks (balustrades) where the stair rises above the courtyard
    for (let z = -18; z < STAIR.z0; z += 2.5) {
      const top = ramp(z) + 0.6;
      add({ min: [-STAIR.hw - 0.6, -1, z], max: [-STAIR.hw, top, z + 2.5] }); add({ min: [STAIR.hw, -1, z], max: [STAIR.hw + 0.6, top, z + 2.5] });
    }
    // summit shrine walls + altar (door on the south side)
    { const y0 = 15.8, y1 = 21; add({ min: [-4.5, y0, -45], max: [4.5, y1, -44.4] }); add({ min: [-4.5, y0, -45], max: [-3.9, y1, -37] }); add({ min: [3.9, y0, -45], max: [4.5, y1, -37] });
      add({ min: [-4.5, y0, -37.6], max: [-1.3, y1, -37] }); add({ min: [1.3, y0, -37.6], max: [4.5, y1, -37] }); add({ min: [-1.2, y0, -44.4], max: [1.2, 17.2, -43.2] }); }
    // temples: cella walls (door toward local +Z), altar, porch pillars
    for (const T of TEMPLES) {
      const y0 = 0.4, y1 = 5.9;
      add(tbox(T, -4.5, 4.5, -7, -6.4, y0, y1)); add(tbox(T, -4.5, -3.9, -7, 1.5, y0, y1)); add(tbox(T, 3.9, 4.5, -7, 1.5, y0, y1));
      add(tbox(T, -4.5, -1.2, 0.9, 1.5, y0, y1)); add(tbox(T, 1.2, 4.5, 0.9, 1.5, y0, y1)); add(tbox(T, -0.8, 0.8, -6.4, -5.0, y0, 1.9));
      for (const lx of [-4.3, -2.4, 2.4, 4.3]) add(tbox(T, lx - 0.45, lx + 0.45, 5.35, 6.25, y0, 6));
    }
    // statues, obelisks, braziers, colonnade
    for (const s of STATUES) { const ph = s.sc < 0.9 ? 1.2 : 1.5; add(boxC(s.x, s.z, s.sc < 0.9 ? 1.2 : 1.5, s.sc < 0.9 ? 1.2 : 1.5, -1, ph + 8 * s.sc)); }
    for (const [x, z] of OBELISKS) add(boxC(x, z, 0.65, 0.65, -1, 9));
    for (const [x, z] of BRAZIERS) add(boxC(x, z, 0.4, 0.4, -1, 1.6));
    const COLS = [];
    for (let z = -4; z <= 26; z += 6) { COLS.push([-27, z, (z === 8 ? 0.5 : 1)]); COLS.push([27, z, (z === 20 ? 0.35 : 1)]); }
    for (const [x, z] of COLS) add(boxC(x, z, 0.55, 0.55, -1, 7));
    // crypt walls (outside the pit/corridor rects, below ground level)
    const cy0 = CRYPT.floor - 0.6, cy1 = -0.05, K = CRYPT;
    add({ min: [K.x0 - 0.6, cy0, K.z0 - 0.6], max: [K.x0, cy1, K.z1 + 0.6] }); add({ min: [K.x1, cy0, K.z0 - 0.6], max: [K.x1 + 0.6, cy1, K.z1 + 0.6] });
    add({ min: [K.x0, cy0, K.z0 - 0.6], max: [K.x1, cy1, K.z0] });
    add({ min: [K.x0, cy0, K.z1], max: [K.cx0 - 0.6, cy1, K.z1 + 0.6] }); add({ min: [K.cx1 + 0.6, cy0, K.z1], max: [K.x1, cy1, K.z1 + 0.6] });
    add({ min: [K.cx0 - 0.6, cy0, K.cz0], max: [K.cx0, cy1, K.cz1] }); add({ min: [K.cx1, cy0, K.cz0], max: [K.cx1 + 0.6, cy1, K.cz1] });
    // sealed room (gap in the west wall z∈[gz0,gz1], hidden behind the small Taruk statue)
    const R = ROOM;
    add({ min: [R.x0, -1, R.z0], max: [R.x1, R.h, R.z0 + R.t] }); add({ min: [R.x0, -1, R.z1 - R.t], max: [R.x1, R.h, R.z1] });
    add({ min: [R.x1 - R.t, -1, R.z0], max: [R.x1, R.h, R.z1] });
    add({ min: [R.x0, -1, R.z0], max: [R.x0 + R.t, R.h, R.gz0] }); add({ min: [R.x0, -1, R.gz1], max: [R.x0 + R.t, R.h, R.z1] });

    // POIs
    const pois = [];
    const P = (id, type, x, z, data = {}, o = {}) => pois.push({ id, type, x, z, data, ...o });
    const TT = Object.fromEntries(TEMPLES.map((T) => [T.id, T]));
    const tp = (id, lx, lz) => tl(TT[id], lx, lz);
    P('tk_chest_1', 'chest', 5.8, -34.6, { rarity: 3, name: 'Zirve Sandığı' }, { face: [0, 0] });
    P('tk_chest_2', 'chest', 15, -25, { rarity: 2 }, { face: [30, 0] });
    P('tk_chest_3', 'chest', -54, -37.5, { rarity: 2, name: 'Mahzen Sandığı' }, { face: [-58, -40] });
    P('tk_chest_4', 'chest', 66, -37.5, { rarity: 3, name: 'Mühürlü Oda Sandığı' }, { face: [64, -40] });
    P('tk_chest_5', 'chest', ...tp('ay', 2.6, -4.4), { rarity: 2, name: 'Nevhara Adak Sandığı' }, { face: tp('ay', 0, 0) });
    P('tk_chest_6', 'chest', ...tp('ruzgar', 2.6, -4.4), { rarity: 1, name: 'Yelvan Adak Sandığı' }, { face: tp('ruzgar', 0, 0) });
    P('tk_chest_7', 'chest', ...tp('su', 2.6, -4.4), { rarity: 1, name: 'Merhun Adak Sandığı' }, { face: tp('su', 0, 0) });
    P('tk_chest_8', 'chest', ...tp('tas', 2.6, -4.4), { rarity: 2, name: 'Taruk Adak Sandığı' }, { face: tp('tas', 0, 0) });
    P('tk_chest_9', 'chest', -9.6, 54, { rarity: 1, name: 'Solmira Kaide Sandığı' }, { face: [0, 54] });
    P('tk_chest_10', 'chest', -86, -8, { rarity: 1, name: 'Orman Sandığı' }, { face: [-73, -16] });
    P('tk_secret_1', 'secret', -62, -44, { name: 'Gömülü Mühür', hint: 'Batı duvarına yakın, sarmaşıklarla gizli bir rampa yerin altına iner. Mahzenin en dip köşesine bak.' });
    P('tk_secret_2', 'secret', 67.5, -43.5, { name: 'Taruk\'un Mührü', hint: 'Doğudaki küçük Taruk heykelinin arkasında, duvarda insan sığacak kadar bir aralık var.' });
    P('tk_secret_3', 'secret', 0, -41.4, { name: 'Göksel Sunak Emaneti', hint: 'Büyük Zigurat\'ın kırk basamağını tırman; zirvedeki tapınakçığın sunağına bak.' });
    P('tk_secret_4', 'secret', 0, 11, { name: 'Solmira\'nın Gözyaşı', hint: 'Büyük Avlu\'daki havuzun tam ortasında, suyun içinde parlıyor.' });
    P('tk_secret_5', 'secret', -21.8, 11, { name: 'Okkara\'nın Kayıp Gözü', hint: 'Bin gözlü Okkara her yöne bakar… ama sırtının arkasını göremez.' });
    P('tk_secret_6', 'secret', 87, -87, { name: 'Unutulmuş Adak', hint: 'Doğu duvarındaki gedikten dışarı çık ve kompleksin kuzeydoğu köşesindeki koruya yürü.' });
    P('tk_npc_1', 'npc', 5, 84, {}, { face: [0, 64] });
    P('tk_npc_2', 'npc', 6, 22, {}, { face: [0, 11] });
    P('tk_npc_3', 'npc', ...tp('ay', 0, 4.0), {}, { face: tp('ay', 0, 20) });
    P('tk_npc_4', 'npc', ...tp('tas', 0, 4.0), {}, { face: tp('tas', 0, 20) });
    P('tk_npc_5', 'npc', 8.5, -5, {}, { face: [0, 10] });
    P('tk_portal_1', 'portal', -40, 40, { color: 0xffd27a, desc: 'Kum saatli muhafızlar zamanı geri sararak tapınağı ele geçirmek istiyor.',
      ...portal('Zaman Muhafızları', 'tapinak', 'zaman', 40, [
        { enemies: [{ id: 'm_zaman', level: 40, count: 5 }, { id: 'm2_kum_okcusu', level: 40, count: 2 }] },
        { enemies: [{ id: 'm2_saat_nobetcisi', level: 41, count: 3 }, { id: 'm2_kum_okcusu', level: 41, count: 2 }] }], 'kill',
      { gold: 3200, crystals: 40, items: { beceri_kitabi: 2 } }, 9000) }, { face: [0, 40] });
    P('tk_portal_2', 'portal', -32, -80, { color: 0x9a5aff, desc: 'Gölge Tarikatı rahipleri mahzenin mühürlerini kırmaya çalışıyor.',
      ...portal('Gölge Ayini', 'zaman', 'zaman', 46, [
        { enemies: [{ id: 'm_golge', level: 46, count: 5 }, { id: 'm2_golge_rahibi', level: 46, count: 1 }] },
        { enemies: [{ id: 'm2_golge_suikastci', level: 47, count: 3 }, { id: 'e2_tarikat_basrahibi', level: 47, count: 1, elite: true }] }], 'kill',
      { gold: 3800, crystals: 55, items: { kristal_toz: 5 } }, 10500) }, { face: [0, -60] });
    P('tk_portal_3', 'portal', 34, -80, { color: 0xff9a4a, desc: 'Çağ Şövalyesi ve Zaman Bekçisi tapınağın geçmişini silmeye geldi.',
      ...portal('Çağların Bekçisi', 'tapinak', 'zaman', 52, [
        { enemies: [{ id: 'm2_saat_nobetcisi', level: 52, count: 4 }, { id: 'e2_cag_sovalyesi', level: 52, count: 1, elite: true }] },
        { enemies: [{ id: 'm_zaman', level: 53, count: 3 }], boss: { id: 'b_zaman_bekcisi', level: 54 } }], 'boss',
      { gold: 5000, crystals: 75, items: { tier_cekirdek: 1 } }, 12500) }, { face: [0, -60] });
    P('tk_portal_4', 'portal', 0, -76, { color: 0xffc24a, desc: 'Ziguratın gölgesinde Kadim Hükümdar tahtını geri istiyor. Çok zorlu!',
      ...portal('Kadim Hükümdarın Dönüşü', 'tapinak', 'arena', 60, [
        { enemies: [{ id: 'e2_cag_sovalyesi', level: 59, count: 1, elite: true }, { id: 'm2_kum_okcusu', level: 59, count: 4 }] },
        { enemies: [{ id: 'm2_saat_nobetcisi', level: 60, count: 3 }], boss: { id: 'b2_kadim_hukumdar', level: 62 } }], 'boss',
      { gold: 8000, crystals: 120, items: { sandik_kozmik: 1 } }, 15500) }, { face: [0, -100] });
    P('tk_portal_5', 'portal', 40, 40, { color: 0xff5a5a, desc: 'Düşmüş bir savaşçının ruhu antik arenada meydan okuyor.',
      ...portal('Düşmüş Savaşçının Sınavı', 'arena', 'arena', 56, [
        { enemies: [{ id: 'm2_cete_kabadayisi', level: 55, count: 4 }, { id: 'm2_cete_tetikcisi', level: 55, count: 2 }] },
        { enemies: [], boss: { id: 'b2_dusmus_savasci', level: 57 } }], 'boss',
      { gold: 6000, crystals: 90, items: { sandik_ekipman: 1 } }, 13500) }, { face: [0, 40] });
    P('tk_lore_1', 'lore', 6.5, 70, { title: 'Bulvar Kitabesi', text: 'Altı tanrının yolu buradan başlar. Solmira günü doğurur, Nevhara geceyi dokur, Taruk dağları taşır, Yelvan sesleri uzağa götürür, Merhun derin suları korur. Okkara ise hepsini izler ve hiçbir anı unutmaz.' }, { face: [0, 90] });
    P('tk_lore_2', 'lore', -14, 2, { title: 'Okkara\'nın Sözü', text: '"Ben gördüğüm her anı bir göze sakladım. Biri kaybolursa zaman da bir parçasını yitirir." — Avlu taşındaki yazıt. Heykelin gözlerinden biri eksik.' }, { face: [0, 10] });
    P('tk_lore_3', 'lore', -54, -44, { title: 'Mahzen Mühür Taşı', text: 'Burada Solmira\'nın rahipleri Kadim Hükümdar\'ın tacını gömdü. Tacın gölgesi zirvedeki sunağa bağlıdır; sunak uyanırsa hükümdar da uyanır.' }, { face: [-58, -40] });
    P('tk_lore_4', 'lore', -5.6, -34.8, { title: 'Zirve Yazıtı', text: 'Güneşin en yakın olduğu yer burasıdır. Kırk basamak, kırk kuşaktır; her biri Solmira\'ya bir adaktır. Sunağa yalnızca kalbi aydınlık olan dokunabilir.' }, { face: [0, 0] });

    const L = {
      size: SIZE, bounds: { minX: -HALF, maxX: HALF, minZ: -HALF, maxZ: HALF }, grid, heightAt, colliders: C, pois,
      spawn: [SPAWN.x, SPAWN.z], spawnFacing: Math.PI, killY: -60,
      landmarks: [
        { name: 'Büyük Zigurat (Güneş Tapınağı)', pos: [0, ZC] }, { name: 'Büyük Avlu', pos: [0, 11] }, { name: 'Altı Tanrı Bulvarı', pos: [0, 47] },
        ...TEMPLES.map((T) => ({ name: T.name, pos: [T.x, T.z] })), { name: 'Ana Kapı', pos: [0, 64] },
      ],
      ZC, TER, STAIR, ramp, TEMPLES, tl, STATUES, CRYPT, ROOM, POOL, WALL, walls, SPAWN, OBELISKS, BRAZIERS, COLS,
    };
    finishLayout(L);
    L.inComplex = (x, z) => Math.abs(x) < WALL.x + 3 && z > WALL.zN - 3 && z < WALL.zS + 3;
    L.free = (x, z, pad = 0) => {
      if (Math.abs(x) > 104 || Math.abs(z) > 104) return false;
      for (const c of C) if (c.max[1] < 100 && insideBox(c, x, z, 1 + pad)) return false;
      if (Math.abs(x) < 26 + pad && z > ZC - 26 - pad && z < -4 + pad) return false;
      if (x > -32 - pad && x < 32 + pad && z > -10 - pad && z < 32 + pad) return false;     // courtyard
      if (Math.abs(x) < 9 + pad && z > 28 - pad && z < 100 + pad) return false;             // avenue + road
      if (x > CRYPT.x0 - 2 - pad && x < CRYPT.x1 + 2 + pad && z > CRYPT.z0 - 2 - pad && z < CRYPT.cz1 + 2 + pad) return false;
      for (const T of TEMPLES) { const [lx, lz] = toLocal(T, x, z); if (Math.abs(lx) < PLAT.hx + 2 + pad && Math.abs(lz) < PLAT.hz + 4 + pad) return false; }
      if (dist2(x, z, SPAWN.x, SPAWN.z) < 14 + pad) return false;
      for (const p of pois) if (dist2(x, z, p.x, p.z) < (p.type === 'portal' ? 7 : 3.5) + pad) return false;
      return true;
    };
    // big jungle trees (with colliders) — outside walls and in the inner gardens
    const rr = mulberry(2024), bt = [];
    L.bigTrees = scatter(rr, 60, 3000, -104, 104, -104, 104, (x, z) => L.free(x, z, 1) && !bt.some((t) => dist2(x, z, t.x, t.z) < 6), (x, z) => {
      const t = { x, z, y: heightAt(x, z), s: 1 + rr() * 0.8, rot: rr() * TAU, lean: (rr() - 0.5) * 0.25 }; bt.push(t); return t; });
    for (const t of L.bigTrees) C.push(boxC(t.x, t.z, 0.4 * t.s, 0.4 * t.s, t.y - 1, t.y + 9 * t.s));
    cached = L;
    return L;
  }

  function decorate(k, L) {
    const P = k.P, q = k.q;
    k.scene.background = new THREE.Color(0xd8b890);
    k.scene.fog = new THREE.Fog(0xd8bc94, 60, q === 'low' ? 200 : 260);
    addSky(k, { top: 0x2f62a8, hor: 0xf2cc92, bot: 0x7a6448, sunDir: [-0.5, 0.22, -0.75], sunCol: 0xffd890, stars: 0,
      clouds: k.ql(0, 0.8, 1), cloudCol: 0xfff4e4, cloudShade: 0xb09a8a });
    k.scene.userData.grade = { saturation: 1.1, contrast: 1.08, haze: { color: 0xe0c49c, density: 0.005, start: 40 } };
    const jr = mulberry(4711);
    const jit = (hex, a) => _col.set(hex).offsetHSL((jr() - 0.5) * 0.03, (jr() - 0.5) * 0.08, (jr() - 0.5) * a).getHex();
    addLights(k, { sky: 0xfff0d8, ground: 0x6a5a3a, sun: 0xffe2b0, sunI: 1.9, hemiI: 0.8, sunPos: [-60, 55, -80], amb: 0x3a3020 });

    const cSand = new THREE.Color(0xc8b080), cGreen = new THREE.Color(0x4a7a30), cDark = new THREE.Color(0x2f5a22), cRock = new THREE.Color(0x7a6a58), cGrout = new THREE.Color(0x4a4030);
    terrainMesh(k, L.grid, (x, z, y, slope, out) => {
      const n = vnoise(x * 0.1, z * 0.1, 5), inC = L.inComplex(x, z) ? 1 : 0;
      out.copy(cGreen).lerp(cDark, n * 0.6);
      if (inC) out.copy(cSand).lerp(cGreen, clamp((n - 0.55) * 1.8, 0, 0.6));
      // dark soil + moss grout under the paving, so tile gaps read as joints instead of bright lawn
      if ((x > -30.5 && x < 30.5 && z > -8.5 && z < 30.5) || (x > -6.5 && x < 6.5 && z > 29 && z < 98.5)) out.copy(cGrout).lerp(cDark, n * 0.5);
      out.lerp(cRock, clamp((slope - 0.5) * 1.5, 0, 0.9));
      out.multiplyScalar(0.88 + n * 0.24);
    }, groundDetail(k, k.std(0xffffff, { vc: true, rough: 0.95, surf: { kind: 'terrain', rock: 0x7a6a58, moss: 0x35602a, bump: 1.1 } }), 'grass', 0.7), 2.4);

    // paving tiles (courtyard + avenue + road)
    const tr = mulberry(55), tiles = [];
    const pave = (x0, x1, z0, z1, sz) => {
      for (let x = x0; x < x1 - 0.01; x += sz) for (let z = z0; z < z1 - 0.01; z += sz) {
        const cx = x + sz / 2, cz = z + sz / 2;
        if (cx > L.POOL.x0 - 0.6 && cx < L.POOL.x1 + 0.6 && cz > L.POOL.z0 - 0.6 && cz < L.POOL.z1 + 0.6) continue;
        if (Math.abs(cx) < L.STAIR.hw + 0.7 && cz < L.STAIR.z0 + 0.1) continue;
        if (tr() < 0.04) continue;     // a few missing tiles
        const v = 0.85 + tr() * 0.2, hv = hash2(Math.round(cx * 2), Math.round(cz * 2), 77);   // hv: extra tint, outside the tr() stream
        const tc = new THREE.Color(0xd8c8a0).lerp(_col.set(hv < 0.3 ? 0xb4ab98 : hv > 0.86 ? 0xa88a62 : 0xe0cca0), hv < 0.3 ? 0.55 : hv > 0.86 ? 0.5 : 0.3);
        tiles.push({ g: P.box, p: [cx, -0.04 + tr() * 0.04, cz], r: [0, (tr() - 0.5) * 0.04, 0], s: [sz * 0.95, 0.16, sz * 0.95], c: tc.multiplyScalar(v).getHex() });
      }
    };
    pave(-30, 30, -8, 30, 2); pave(-6, 6, 30, 64, 2); pave(-6, 6, 64, 98, k.ql(4, 3, 2));
    // dark mortar bed under the paving (around the pool cut-out) so the joints read as grout, not lawn: 5 boxes in the same mesh
    for (const [x0, x1, z0, z1] of [[-30, 30, -8, L.POOL.z0 - 0.6], [-30, 30, L.POOL.z1 + 0.6, 30], [-30, L.POOL.x0 - 0.6, L.POOL.z0 - 0.6, L.POOL.z1 + 0.6],
      [L.POOL.x1 + 0.6, 30, L.POOL.z0 - 0.6, L.POOL.z1 + 0.6], [-6, 6, 30, 98]]) {
      tiles.push({ g: P.box, p: [(x0 + x1) / 2, 0, (z0 + z1) / 2], s: [x1 - x0, 0.05, z1 - z0], c: 0x3e3528 });
    }
    planarUV(k, k.merged(tiles, groundDetail(k, k.std(0xffffff, { vc: true, rough: 0.9, surf: { kind: 'stone', bw: 2, bh: 0.3, moss: 0x4a6a2a, mossAmt: 0.42, base: -2.5, bump: 0.8 } }), 'stone', 0.32, true), { recv: true }), 3);
    // layered horizon: jungle-covered ridges (near) and hazy blue peaks (far)
    backdrop(k, { seed: 9232, n: 30, r0: 150, r1: 215, h0: 22, h1: 52, kind: 'peaks', wMul: 1.4, y: -3, col: 0x3a5a34, colFar: 0x8a9aa0 });

    // pool: basin + curb + water
    const PL = L.POOL;
    k.merged([
      { g: P.box, p: [(PL.x0 + PL.x1) / 2, -0.8, (PL.z0 + PL.z1) / 2], s: [PL.x1 - PL.x0, 0.2, PL.z1 - PL.z0], c: 0x3a5a6a },
      { g: P.box, p: [(PL.x0 + PL.x1) / 2, 0.05, PL.z0 - 0.25], s: [PL.x1 - PL.x0 + 1, 0.5, 0.5], c: 0xb8a888 },
      { g: P.box, p: [(PL.x0 + PL.x1) / 2, 0.05, PL.z1 + 0.25], s: [PL.x1 - PL.x0 + 1, 0.5, 0.5], c: 0xb8a888 },
      { g: P.box, p: [PL.x0 - 0.25, 0.05, (PL.z0 + PL.z1) / 2], s: [0.5, 0.5, PL.z1 - PL.z0], c: 0xb8a888 },
      { g: P.box, p: [PL.x1 + 0.25, 0.05, (PL.z0 + PL.z1) / 2], s: [0.5, 0.5, PL.z1 - PL.z0], c: 0xb8a888 },
    ], k.std(0xffffff, { vc: true, rough: 0.8, surf: { kind: 'stone', bw: 1.1, bh: 0.5, moss: 0x2e5a3a, mossAmt: 0.9, base: 0.4 } }));
    const pool = waterMesh(k, [{ rect: { x: (PL.x0 + PL.x1) / 2, y: -0.15, z: (PL.z0 + PL.z1) / 2, hx: (PL.x1 - PL.x0) / 2, hz: (PL.z1 - PL.z0) / 2 } }], {
      deep: 0x0a4a5a, shallow: 0x3aa8a8, glow: 0x000000, skyHor: 0xf2d8b0, skyTop: 0x3a72b8, sunDir: [-0.5, 0.22, -0.75], sunCol: 0xffe0a0, foam: 0xeaf6f0, opacity: 0.7 });

    // ziggurat + summit shrine
    const ST = 0xc8a878, ST2 = 0xa88a5a, ZP = [];
    for (const [i, t] of L.TER.entries()) {
      const base = i ? L.TER[i - 1].top : 0, hgt = t.top - base + (i ? 0 : 1);
      ZP.push({ g: P.box, p: [0, t.top - hgt / 2, L.ZC], s: [t.h * 2, hgt, t.h * 2], c: i % 2 ? ST2 : ST });
      ZP.push({ g: P.box, p: [0, t.top - 0.15, L.ZC], s: [t.h * 2 + 0.5, 0.3, t.h * 2 + 0.5], c: 0xe0c898 });
    }
    // shrine
    ZP.push({ g: P.box, p: [0, 18.5, -44.7], s: [9, 5, 0.6], c: ST2 }, { g: P.box, p: [-4.2, 18.5, -41], s: [0.6, 5, 8], c: ST2 }, { g: P.box, p: [4.2, 18.5, -41], s: [0.6, 5, 8], c: ST2 },
      { g: P.box, p: [-2.9, 18.5, -37.3], s: [3.2, 5, 0.6], c: ST2 }, { g: P.box, p: [2.9, 18.5, -37.3], s: [3.2, 5, 0.6], c: ST2 }, { g: P.box, p: [0, 20.4, -37.3], s: [2.6, 1.2, 0.6], c: ST2 },
      ...[[-4.2, -44.7], [4.2, -44.7], [-4.2, -37.3], [4.2, -37.3]].map(([x, z]) => ({ g: P.box, p: [x, 21.6, z], s: [1.1, 1.2, 1.1], c: ST })),
      { g: P.box, p: [0, 16.6, -43.8], s: [2.4, 1.2, 1.2], c: 0xe0d0b0 });
    // stair balustrade cheeks
    { const phi = Math.atan2(16, 25); for (const sd of [-1, 1]) ZP.push({ g: P.box, p: [sd * (L.STAIR.hw + 0.3), L.ramp(-13) + 0.1, -13], r: [phi, 0, 0], s: [0.6, 1.4, 10 / Math.cos(phi)], c: ST2 }); }
    k.merged(ZP, k.std(0xffffff, { vc: true, rough: 0.85, flat: true, surf: { kind: 'stone', bw: 1.5, bh: 0.62, carve: true, carveStep: 4, moss: 0x3e6a2a, mossAmt: 0.9, bump: 1.2 } }), { cast: true, recv: true });
    // stairs (instanced steps)
    const steps = [];
    for (let i = 0; i < 40; i++) { const top = 0.4 * (i + 1), z = L.STAIR.z0 - (i + 0.5) * 0.625; steps.push({ p: [0, top / 2, z], s: [L.STAIR.hw * 2, top, 0.625], c: i % 2 ? 0xd8bc88 : 0xc8ac78 }); }
    k.inst(P.box, k.std(0xffffff, { rough: 0.85, surf: { kind: 'stone', bw: 1.25, bh: 0.4, moss: 0x3e6a2a, mossAmt: 0.6 } }), steps, { recv: true });
    // gold trims + sun emblem (glow)
    const ZG = [{ g: P.torus, p: [0, 19.6, -37.0], s: [2.2, 2.2, 4], c: 0xffc24a }, { g: P.sph, p: [0, 19.6, -36.95], s: [1.1, 1.1, 0.2], c: 0xffe08a },
      ...[[-4.2, -44.7], [4.2, -44.7], [-4.2, -37.3], [4.2, -37.3]].map(([x, z]) => ({ g: P.oct, p: [x, 22.9, z], s: [0.8, 1.4, 0.8], c: 0xffd060 })),
      { g: P.oct, p: [0, 17.8, -43.8], s: [0.6, 0.6, 0.6], c: 0xfff0a0 }];
    for (const t of L.TER) for (const sd of [-1, 1]) ZG.push({ g: P.box, p: [sd * (t.h + 0.26), t.top - 0.45, L.ZC], s: [0.05, 0.25, t.h * 2], c: 0xffc24a });
    k.merged(ZG, k.glow(0xffffff, { vc: true }));

    // temples (stone), roofs, emblems
    const TS = [], TR = [], TG = [];
    for (const T of L.TEMPLES) {
      const W = (lx, ly, lz, sx, sy, sz, c, arr = TS, extra = 0) => { const [x, z] = L.tl(T, lx, lz); arr.push({ g: P.box, p: [x, ly, z], r: [0, T.rot + extra, 0], s: [sx, sy, sz], c }); };
      for (let i = 0; i < 3; i++) W(0, 0.15 + i * 0.3, 0, 12 - i * 1.1, 0.3, 16 - i * 1.1, i % 2 ? 0xb8a07a : 0xc8b08a);
      W(0, 3.35, -6.7, 9, 5, 0.6, 0xb8a888); W(-4.2, 3.35, -2.75, 0.6, 5, 8.5, 0xb8a888); W(4.2, 3.35, -2.75, 0.6, 5, 8.5, 0xb8a888);
      W(-2.85, 3.35, 1.2, 3.3, 5, 0.6, 0xb8a888); W(2.85, 3.35, 1.2, 3.3, 5, 0.6, 0xb8a888); W(0, 5.3, 1.2, 2.4, 1.1, 0.6, 0xb8a888);
      W(0, 1.4, -5.7, 1.6, 1.0, 1.4, 0xe0d0b0);   // altar
      W(0, 6.1, 4.6, 11.2, 0.5, 6.4, 0xc8b898);    // porch entablature (cella roof has collapsed: open to the sky)
      W(-4.2, 6.0, -2.75, 0.8, 0.4, 8.5, 0xc8b898); W(4.2, 6.0, -2.75, 0.8, 0.4, 8.5, 0xc8b898);
      W(-1.5, 6.05, -3.2, 0.5, 0.4, 7.5, 0x9a7a5a, TS, 0.35);   // fallen roof beam
      const [rx, rz] = L.tl(T, 0, 4.8);
      TR.push({ g: P.prism, p: [rx, 7.2, rz], r: [-Math.PI / 2, T.rot, 0, 'YXZ'], s: [13.4, 6.6, 3.0], c: 0x8a4a3a });
      const [ex, ez] = L.tl(T, 0, 7.75);
      const gc = DEITIES_C[T.deity].glow;
      TG.push({ g: P.torus, p: [ex, 7.15, ez], r: [0, T.rot, 0], s: [1.3, 1.3, 3], c: gc }, { g: P.oct, p: [ex, 7.15, ez], r: [0, T.rot, 0], s: [0.5, 0.5, 0.15], c: gc });
      const [ix, iz] = L.tl(T, 0, -5.7);
      TG.push({ g: P.oct, p: [ix, 2.5, iz], s: [0.45, 0.8, 0.45], c: gc });
    }
    // colonnade architrave beams share the temple stone material (one draw call less)
    TS.push({ g: P.box, p: [-27, 6.85, 20], s: [1.3, 0.5, 13], c: 0xd8c8a8 }, { g: P.box, p: [27, 6.85, 5], s: [1.3, 0.5, 19], c: 0xd8c8a8 });
    k.merged(TS, k.std(0xffffff, { vc: true, rough: 0.85, surf: { kind: 'stone', bw: 1.2, bh: 0.5, carve: true, carveStep: 2.6, carveOff: 0.9, moss: 0x3e6a2a, mossAmt: 0.85, bump: 1.1 } }), { cast: true, recv: true });
    k.merged(TR, k.std(0xffffff, { vc: true, rough: 0.7, flat: true, surf: { kind: 'stone', bw: 0.45, bh: 0.28, moss: 0x4a6a2a, mossAmt: 0.7, bump: 1.3 } }), { cast: true });
    k.merged(TG, k.glow(0xffffff, { vc: true }));

    // pillars (colonnade + temple porches), with capitals
    const pil = [], cap = [];
    for (const [x, z, f] of L.COLS) { const h = 6.4 * f; pil.push({ p: [x, h / 2, z], s: [0.9, h, 0.9], c: 0xd0c0a0 }); if (f === 1) cap.push({ p: [x, h + 0.2, z], s: [1.4, 0.4, 1.4], c: 0xe0d0b0 }); }
    for (const T of L.TEMPLES) for (const lx of [-4.3, -2.4, 2.4, 4.3]) { const [x, z] = L.tl(T, lx, 5.8); pil.push({ p: [x, 0.9 + 2.45, z], s: [0.8, 4.9, 0.8], c: 0xd8c8a8 }); cap.push({ p: [x, 5.65, z], s: [1.2, 0.35, 1.2], c: 0xe8d8b8 }); }
    for (const p of pil) p.c = jit(p.c, 0.1);
    const pilGeo = k.q === 'low' ? P.cyl : k.geo(new THREE.CylinderGeometry(0.5, 0.5, 1, 14, 1));
    k.inst(pilGeo, k.std(0xffffff, { rough: 0.8, surf: { kind: 'stone', bw: 60, bh: 1.05, moss: 0x3e6a2a, mossAmt: 0.8 } }), pil, { cast: true });
    k.inst(P.box, k.std(0xffffff, { rough: 0.8, surf: { kind: 'stone', bw: 0.6, bh: 0.2, moss: 0x3e6a2a, mossAmt: 0.7 } }), cap, { cast: true });

    // statues
    const sStone = [], sGlow = [];
    for (const s of L.STATUES) {
      const G = statueGeos(P, s.deity, s.sc), M = matOf([s.x, 0, s.z], [0, s.rot, 0], 1).clone();
      G.stone.applyMatrix4(M); G.glow.applyMatrix4(M); sStone.push(G.stone); sGlow.push(G.glow);
    }
    k.mesh(k.geo(mergeGeos(sStone)), k.std(0xffffff, { vc: true, rough: 0.9, flat: true, surf: { kind: 'rock', scale: 1.6, strata: 3, moss: 0x3e6a2a, mossAmt: 0.75, bump: 0.8 } }), { cast: true });
    k.mesh(k.geo(mergeGeos(sGlow)), k.glow(0xffffff, { vc: true }));
    for (const s of L.STATUES) if (s.sc >= 0.9) k.pools.push({ x: s.x, z: s.z, r: 4, c: DEITIES_C[s.deity].glow, i: 0.32 });

    // enclosure walls with merlons, gate
    const WP = [];
    for (const w of L.walls) {
      const sx = w[1] - w[0], sz = w[3] - w[2], cx = (w[0] + w[1]) / 2, cz = (w[2] + w[3]) / 2;
      WP.push({ g: P.box, p: [cx, L.WALL.h / 2 - 0.5, cz], s: [sx, L.WALL.h + 1, sz], c: 0xa89070 });
      const len = Math.max(sx, sz), along = sx > sz;
      for (let d = 1.5; d < len - 1; d += 3) WP.push({ g: P.box, p: [along ? w[0] + d : cx, L.WALL.h + 0.5, along ? cz : w[2] + d], s: [along ? 1.4 : sx, 1, along ? sz : 1.4], c: 0x98805e });
    }
    for (const sd of [-1, 1]) WP.push({ g: P.box, p: [sd * 9.5, 5.5, 64], s: [5, 11, 5], c: 0xb89a70 }, { g: P.cone, p: [sd * 9.5, 12.5, 64], r: [0, Math.PI / 4, 0], s: [6.4, 3, 6.4], c: 0x8a4a3a });
    WP.push({ g: P.box, p: [0, 9.6, 64], s: [14, 2, 3], c: 0xc8aa80 });
    k.merged(WP, k.std(0xffffff, { vc: true, rough: 0.9, surf: { kind: 'stone', bw: 1.7, bh: 0.7, moss: 0x3e6a2a, mossAmt: 1.1, bump: 1.2 } }), { cast: true, recv: true });

    // crypt (sunken) + sealed room
    const K = L.CRYPT, R = L.ROOM, CP = [];
    CP.push({ g: P.box, p: [(K.x0 + K.x1) / 2, K.floor - 0.25, (K.z0 + K.z1) / 2], s: [K.x1 - K.x0, 0.5, K.z1 - K.z0], c: 0x5a5048 });
    const rl = Math.hypot(K.cz1 - K.cz0, -K.floor), ra = Math.atan2(-K.floor, K.cz1 - K.cz0);
    CP.push({ g: P.box, p: [(K.cx0 + K.cx1) / 2, K.floor / 2 - 0.2, (K.cz0 + K.cz1) / 2], r: [-ra, 0, 0], s: [K.cx1 - K.cx0, 0.4, rl], c: 0x6a6056 });
    const cw = (x0, x1, z0, z1) => CP.push({ g: P.box, p: [(x0 + x1) / 2, K.floor / 2 + 0.1, (z0 + z1) / 2], s: [x1 - x0, -K.floor + 0.4, z1 - z0], c: 0x6e645a });
    cw(K.x0 - 0.6, K.x0, K.z0 - 0.6, K.z1 + 0.6); cw(K.x1, K.x1 + 0.6, K.z0 - 0.6, K.z1 + 0.6); cw(K.x0, K.x1, K.z0 - 0.6, K.z0);
    cw(K.x0, K.cx0 - 0.6, K.z1, K.z1 + 0.6); cw(K.cx1 + 0.6, K.x1, K.z1, K.z1 + 0.6); cw(K.cx0 - 0.6, K.cx0, K.cz0, K.cz1); cw(K.cx1, K.cx1 + 0.6, K.cz0, K.cz1);
    CP.push({ g: P.box, p: [-58, -0.4, -42], r: [0.15, 0.3, 0.1], s: [14, 0.6, 0.8], c: 0x5a4a3a }, { g: P.box, p: [-57, -1.2, -38], r: [-0.3, -0.5, 0.2], s: [10, 0.6, 0.8], c: 0x5a4a3a });
    for (const [x, z] of [[-63, -45], [-53, -45], [-63, -35], [-53, -35]]) CP.push({ g: P.cyl, p: [x, -3, z], s: [0.8, 4, 0.8], c: 0x8a8070 });
    // sealed room
    const rw = (x0, x1, z0, z1) => CP.push({ g: P.box, p: [(x0 + x1) / 2, R.h / 2 - 0.5, (z0 + z1) / 2], s: [x1 - x0, R.h + 1, z1 - z0], c: 0x9a8a6a });
    rw(R.x0, R.x1, R.z0, R.z0 + R.t); rw(R.x0, R.x1, R.z1 - R.t, R.z1); rw(R.x1 - R.t, R.x1, R.z0, R.z1); rw(R.x0, R.x0 + R.t, R.z0, R.gz0); rw(R.x0, R.x0 + R.t, R.gz1, R.z1);
    for (const z of [-43, -40, -37]) CP.push({ g: P.box, p: [(R.x0 + R.x1) / 2, R.h + 0.2, z], r: [0, 0, (z + 40) * 0.05], s: [R.x1 - R.x0 + 0.6, 0.5, 0.6], c: 0x7a6a50 });
    k.merged(CP, k.std(0xffffff, { vc: true, rough: 0.95, flat: true, surf: { kind: 'stone', bw: 1.1, bh: 0.5, moss: 0x2e4a26, mossAmt: 1.0, base: -5 } }), { cast: true, recv: true });
    k.merged([{ g: P.oct, p: [-58, K.floor + 1.2, -40], s: [0.5, 0.8, 0.5], c: 0x7af0ff }, { g: P.oct, p: [R.x1 - 1.6, 2.2, -40], s: [0.4, 0.7, 0.4], c: 0xff9a4a },
      ...[[-63, -45], [-53, -45], [-63, -35], [-53, -35]].map(([x, z]) => ({ g: P.sph, p: [x, -0.8, z], s: 0.35, c: 0x7af0ff }))], k.glow(0xffffff, { vc: true }));

    // obelisks, braziers + flames
    k.merged(L.OBELISKS.flatMap(([x, z]) => [{ g: P.box, p: [x, 0.4, z], s: [1.8, 0.8, 1.8], c: 0x8a7a68 }, { g: P.box, p: [x, 4.6, z], s: [1.0, 7.6, 1.0], c: 0x6a5e52 },
      { g: P.cone5, p: [x, 9.0, z], r: [0, Math.PI / 4, 0], s: [1.3, 1.2, 1.3], c: 0xd8b060 }]).concat(
      L.BRAZIERS.flatMap(([x, z]) => [{ g: P.cyl6, p: [x, 0.6, z], s: [0.35, 1.2, 0.35], c: 0x5a4a3a }, { g: P.cone, p: [x, 1.35, z], r: [Math.PI, 0, 0], s: [1.1, 0.5, 1.1], c: 0x8a6a3a }])),
      k.std(0xffffff, { vc: true, rough: 0.55, metal: 0.3, surf: { kind: 'stone', bw: 0.55, bh: 0.5, carve: true, carveStep: 1.5, carveOff: 0.2, moss: 0x3e6a2a, mossAmt: 0.5 } }), { cast: true });
    const flames = k.inst(P.cone, k.glow(0xffffff, { additive: true }), L.BRAZIERS.map(([x, z]) => ({ p: [x, 1.9, z], s: [0.7, 1.2, 0.7], c: 0xff9a3a })));
    if (q === 'high') { const fl = new THREE.PointLight(0xffa050, 40, 30, 2); fl.position.set(0, 3, -10); k.add(fl); }
    // warm light pools + a soft ember glow at every brazier
    for (const [x, z] of L.BRAZIERS) k.pools.push({ x, z, r: 4.2, c: 0xff9a40, i: 0.55 });
    if (q !== 'low') k.inst(P.sphLo, k.glow(0xffffff, { additive: true }), L.BRAZIERS.map(([x, z]) => ({ p: [x, 1.75, z], s: [0.9, 0.5, 0.9], c: 0x6a2a08 })));

    // jungle: big trees (layout) + small trees + bushes + grass
    const rr = mulberry(808);
    const crown = k.geo(mergeParts(Array.from({ length: 7 }, (_, i) => { const a = i / 7 * TAU; return { g: P.cone5, p: [Math.cos(a) * 1.6, -0.3, Math.sin(a) * 1.6], r: [Math.sin(a) * 1.25, 0, -Math.cos(a) * 1.25], s: [0.9, 3.6, 0.25] }; })
      .concat([{ g: P.ico, p: [0, 0, 0], s: 1.6 }])));
    const smallT = scatter(rr, k.ql(40, 80, 130), 3000, -104, 104, -104, 104, (x, z) => L.free(x, z, -1.5) && !L.bigTrees.some((t) => dist2(x, z, t.x, t.z) < 4), (x, z) => ({ x, z, y: L.heightAt(x, z), s: 0.55 + rr() * 0.4, rot: rr() * TAU, lean: (rr() - 0.5) * 0.3 }));
    const trees = [...L.bigTrees, ...smallT];
    const trunkGeo = k.q === 'low' ? P.cyl6 : k.geo(new THREE.CylinderGeometry(0.4, 0.6, 1, 8, 2));
    k.inst(trunkGeo, k.std(0xffffff, { rough: 0.9, surf: { kind: 'rock', scale: 3, strata: 0.01, moss: 0x3a6a2a, mossAmt: 0.5, bump: 1.5 } }),
      trees.map((t) => ({ p: [t.x + Math.sin(t.lean) * 4.5 * t.s, t.y + 4.5 * t.s, t.z], r: [0, 0, -t.lean], s: [0.55 * t.s, 9 * t.s, 0.55 * t.s], c: jit(0x6a4a30, 0.1) })), { cast: true });
    k.inst(crown, k.std(0xffffff, { rough: 0.8, flat: true, surf: { sway: 0.025 } }), trees.map((t) => ({ p: [t.x + Math.sin(t.lean) * 9 * t.s, t.y + 9 * t.s, t.z], r: [0, t.rot, 0], s: 1.2 * t.s, c: jit(rr() < 0.5 ? 0x3a7a2a : 0x4a8a34, 0.14) })), { cast: true });
    // sun shafts slanting through the canopy (faint, warm, along the sun direction) at a few big trees + the courtyard
    if (q !== 'low') {
      const sd = new THREE.Vector3(-0.42, 1, -0.6).normalize(), sq = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), sd), se = new THREE.Euler().setFromQuaternion(sq);
      const sh = mulberry(5151), spots = L.bigTrees.filter((t) => sh() < 0.25).slice(0, k.ql(0, 6, 10)).map((t) => [t.x + 3, t.y, t.z + 3]);
      spots.push([-16, 0, 22], [17, 0, 2], [0, 0, 47]);
      for (const [x, y, z] of spots) k.shafts.push({ p: [x - sd.x * 2, y - 1, z - sd.z * 2], h: 34, r: 2.6 + sh() * 1.6, c: 0xffe2b0, i: 0.016, rot: [se.x, se.y, se.z] });
    }
    const bushes = scatter(rr, k.ql(79, 160, 260), 4000, -106, 106, -106, 106, (x, z) => L.free(x, z, -2.5), (x, z) => ({ p: [x, L.heightAt(x, z) + 0.3, z], s: [1 + rr() * 1.6, 0.8 + rr() * 0.8, 1 + rr() * 1.6], r: [0, rr() * 3, 0], c: jit(rr() < 0.5 ? 0x3a6a28 : 0x507a30, 0.14) }));
    // hide the crypt ramp and sealed-room gap with bushes (they are only visual)
    for (const [x, z] of [[-61.6, -24], [-54.4, -24], [-61.8, -28], [-54.2, -29], [56, -37.2], [56, -43]]) bushes.push({ p: [x, 0.4, z], s: [1.8, 1.4, 1.8], r: [0, 0, 0], c: 0x3a6a28 });
    k.inst(P.ico1, k.std(0xffffff, { rough: 0.9, flat: true, surf: { sway: 0.05 } }), bushes, { cast: true });
    if (q !== 'low') {
      const tuft = bladeTuft(k, k.ql(0, 5, 7), 0.8, 0.04);
      const grass = scatter(rr, k.ql(0, 1300, 3800), 12000, -106, 106, -106, 106, (x, z) => L.free(x, z, -3) && !L.inComplex(x, z) || (L.inComplex(x, z) && L.free(x, z, -2) && rr() < 0.25), (x, z) => ({ p: [x, L.heightAt(x, z) - 0.04, z], r: [0, rr() * TAU, 0], s: 0.8 + rr() * 0.7, c: jit(rr() < 0.5 ? 0x5a8a3a : 0x7a9a48, 0.16) }));
      k.inst(tuft, k.std(0xffffff, { rough: 0.95, side: THREE.DoubleSide, surf: { sway: 0.08 } }), grass);
    }
    // dust motes in sunlight
    const nD = k.ql(200, 350, 550), dp = new Float32Array(nD * 3), dr = mulberry(91);
    for (let i = 0; i < nD; i++) { dp[i * 3] = (dr() - 0.5) * 180; dp[i * 3 + 1] = 0.5 + dr() * 14; dp[i * 3 + 2] = (dr() - 0.5) * 180; }
    const dust = k.points(dp, { color: 0xffe8b0, size: 0.18, opacity: 0.6 });

    const fM = new THREE.Matrix4();
    return (dt, t) => {
      if (flames) {
        for (let i = 0; i < L.BRAZIERS.length; i++) {
          const [x, z] = L.BRAZIERS[i], f = 1 + Math.sin(t * 11 + i * 1.7) * 0.12 + Math.sin(t * 17.3 + i) * 0.08;
          setM(fM, x, 1.85 + f * 0.1, z, 0, t * 2 + i, Math.sin(t * 6 + i) * 0.06, 0.7 / f, 1.2 * f, 0.7 / f); flames.setMatrixAt(i, fM);
        }
        flames.instanceMatrix.needsUpdate = true;
      }
      dust.rotation.y = t * 0.006;
      void pool;
    };
  }
  return { layout, decorate };
})();

// ═════════════════════════════════════════ MAP 3: kozmik_b ═════════════════════════════════════════
const KB = (() => {
  const ISL = [
    { name: 'Varış Adası', x: 0, z: 92, top: 0, r: 17, col: 0x5a4a8a },
    { name: 'Kristal Tepe', x: -68, z: 58, top: 6, r: 18, col: 0x4a5a9a },
    { name: 'Rasathane', x: 66, z: 56, top: 10, r: 17, col: 0x5a3a7a },
    { name: 'Merkez Çekirdek', x: 0, z: 4, top: 14, r: 24, col: 0x6a3a6a },
    { name: 'Yıldız Bahçesi', x: -86, z: -22, top: 8, r: 17, col: 0x2a6a6a },
    { name: 'Kırık Halka', x: 86, z: -26, top: 18, r: 15, col: 0x4a4a6a },
    { name: 'Hiçlik Sunağı', x: -48, z: -84, top: 22, r: 15, col: 0x3a2a4a },
    { name: 'Nebula Kuyusu', x: 52, z: -92, top: 26, r: 14, col: 0x3a4a7a },
    { name: 'Gizli Kaya', x: -112, z: 104, top: 3, r: 8, col: 0x4a3a5a },
    { name: 'Son Işık', x: 2, z: -124, top: 32, r: 12, col: 0x5a5a8a },
  ].map((I, i) => ({ ...I, i, seed: 900 + i * 13 }));
  const BR = [[0, 1], [0, 2], [0, 3], [1, 3], [2, 3], [1, 4], [2, 5], [3, 4], [3, 5], [4, 6], [5, 7], [6, 7], [6, 9], [7, 9], [1, 8, true]];
  const HW = 1.8;  // bridge half width
  const islandH = (I, x, z) => {
    const u = dist2(x, z, I.x, I.z) / I.r, f = Math.max(0, 1 - u * u);
    return I.top + 0.9 * f + (fbm(x * 0.09, z * 0.09, I.seed, 3) - 0.5) * 1.2 * f;
  };
  let cached = null;
  function layout() {
    if (cached) return cached;
    const bridges = BR.map(([a, b, hidden]) => {
      const A = ISL[a], B = ISL[b], dx = B.x - A.x, dz = B.z - A.z, L = Math.hypot(dx, dz), ux = dx / L, uz = dz / L;
      const ax = A.x + ux * (A.r - 1.5), az = A.z + uz * (A.r - 1.5), bx = B.x - ux * (B.r - 1.5), bz = B.z - uz * (B.r - 1.5);
      return { a, b, hidden: !!hidden, ax, az, bx, bz, ay: islandH(A, ax, az), by: islandH(B, bx, bz), ux, uz };
    });
    function heightAt(x, z) {
      let h = VOID_Y;
      for (const I of ISL) { const dx = x - I.x, dz = z - I.z; if (dx * dx + dz * dz < I.r * I.r) { const v = islandH(I, x, z); if (v > h) h = v; } }
      for (const b of bridges) {
        const s = segDist(x, z, b.ax, b.az, b.bx, b.bz);
        if (s.d <= HW) { const v = lerp(b.ay, b.by, s.t); if (v > h) h = v; }
      }
      return h;
    }
    const C = [];
    const I = ISL, at = (i, dx, dz) => [I[i].x + dx, I[i].z + dz];
    const gy = (x, z) => heightAt(x, z);
    // crystal spires on Kristal Tepe
    const spires = [[-9, 8, 9], [-4, 11, 7], [-12, 2, 6], [-7, 3, 11], [-1, 14, 5], [-14, 9, 5], [3, 13, 4.5]].map(([dx, dz, h]) => { const [x, z] = at(1, dx, dz); return { x, z, y: gy(x, z), h }; });
    for (const s of spires) C.push(boxC(s.x, s.z, 0.9, 0.9, s.y - 1, s.y + s.h));
    // observatory ring wall (door faces the arrival island)
    const OBS = { x: 68, z: 60, r: 6.5 }; OBS.y = gy(OBS.x, OBS.z); OBS.door = Math.atan2(92 - OBS.z, 0 - OBS.x);
    const obsSegs = [];
    for (let k = 0; k < 12; k++) {
      const a = OBS.door + (k + 0.5) / 12 * TAU, da = Math.atan2(Math.sin(a - OBS.door), Math.cos(a - OBS.door));
      if (Math.abs(da) < 0.4) continue;
      const x = OBS.x + Math.cos(a) * OBS.r, z = OBS.z + Math.sin(a) * OBS.r;
      obsSegs.push({ x, z, a });
      C.push(boxC(x, z, 1.25, 1.25, OBS.y - 1, OBS.y + 4.6));
    }
    C.push(boxC(OBS.x, OBS.z, 0.8, 0.8, OBS.y - 1, OBS.y + 2.2));    // telescope pedestal
    // star-forge
    const FORGE = { x: 0, z: 0 }; FORGE.y = gy(0, 0);
    C.push(boxC(0, 0, 2.1, 2.1, FORGE.y - 1, FORGE.y + 6.4));
    const pylons = [[9, 9], [-9, 9], [9, -9], [-9, -9]].map(([dx, dz]) => { const [x, z] = at(3, dx, dz); return { x, z, y: gy(x, z) }; });
    for (const p of pylons) C.push(boxC(p.x, p.z, 0.7, 0.7, p.y - 1, p.y + 4.5));
    // nebula trees
    const tr = mulberry(4040), gTrees = [];
    for (let i = 0; i < 40 && gTrees.length < 11; i++) {
      const a = tr() * TAU, R = 3 + tr() * 12, x = I[4].x + Math.cos(a) * R, z = I[4].z + Math.sin(a) * R;
      if (gTrees.some((t) => dist2(x, z, t.x, t.z) < 4.5)) continue;
      gTrees.push({ x, z, y: gy(x, z), s: 0.8 + tr() * 0.7, ph: tr() * TAU });
    }
    // broken ring feet, monolith circle, well stones, beacon
    const RING = { x: I[5].x, z: I[5].z, R: 9.5, cy: 5.5 }; RING.y = gy(RING.x, RING.z);
    const foot = Math.sqrt(RING.R ** 2 - RING.cy ** 2);
    for (const sd of [-1, 1]) C.push(boxC(RING.x + sd * foot, RING.z, 1.3, 1.0, RING.y - 1, RING.y + 3));
    const MONOS = Array.from({ length: 8 }, (_, k) => { const a = k / 8 * TAU + 0.2, x = I[6].x + Math.cos(a) * 8, z = I[6].z + Math.sin(a) * 8; return { x, z, y: gy(x, z), a, h: 4 + (k % 3) * 1.5 }; });
    for (const m of MONOS) C.push(boxC(m.x, m.z, 0.8, 0.8, m.y - 1, m.y + m.h));
    C.push(boxC(I[6].x, I[6].z, 1.6, 1.0, gy(I[6].x, I[6].z) - 1, gy(I[6].x, I[6].z) + 1.1));
    const WELL = Array.from({ length: 6 }, (_, k) => { const a = k / 6 * TAU, x = I[7].x + Math.cos(a) * 8.5, z = I[7].z + Math.sin(a) * 8.5; return { x, z, y: gy(x, z), a }; });
    for (const w of WELL) C.push(boxC(w.x, w.z, 0.9, 0.9, w.y - 1, w.y + 2.6));
    C.push(boxC(I[9].x, I[9].z, 1.3, 1.3, gy(I[9].x, I[9].z) - 1, gy(I[9].x, I[9].z) + 10));
    for (const t of gTrees) C.push(boxC(t.x, t.z, 0.35 * t.s, 0.35 * t.s, t.y - 1, t.y + 5 * t.s));

    const pois = [];
    const P = (id, type, x, z, data = {}, o = {}) => pois.push({ id, type, x, z, data, ...o });
    const obsDoor = (d) => [OBS.x + Math.cos(OBS.door) * d, OBS.z + Math.sin(OBS.door) * d];
    const b46 = bridges.find((b) => b.a === 4 && b.b === 6);
    P('kb_chest_1', 'chest', ...at(0, -8, -4), { rarity: 1 }, { face: at(0, 0, 0) });
    P('kb_chest_2', 'chest', ...at(1, 8, -7), { rarity: 1 }, { face: at(1, 0, 0) });
    P('kb_chest_3', 'chest', ...at(1, -10, 6), { rarity: 2, name: 'Kristal Kalp Sandığı' }, { face: at(1, 0, 0) });
    P('kb_chest_4', 'chest', ...at(2, -6, -10), { rarity: 2 }, { face: at(2, 0, 0) });
    P('kb_chest_5', 'chest', ...at(3, -9, 13), { rarity: 2, name: 'Ocak Sandığı' }, { face: at(3, 0, 0) });
    P('kb_chest_6', 'chest', ...at(4, -5, -5), { rarity: 2, name: 'Yıldız Bahçesi Sandığı' }, { face: at(4, 0, 0) });
    P('kb_chest_7', 'chest', ...at(5, 0, 5), { rarity: 2, name: 'Kırık Halka Sandığı' }, { face: at(5, 0, 0) });
    P('kb_chest_8', 'chest', ...at(6, 6.6, 8.8), { rarity: 2 }, { face: at(6, 0, 0) });
    P('kb_chest_9', 'chest', ...at(7, 5.5, -9.4), { rarity: 3, name: 'Nebula Sandığı' }, { face: at(7, 0, 0) });
    P('kb_chest_10', 'chest', ...at(8, -1.5, 2), { rarity: 3, name: 'Gizli Kaya Sandığı' }, { face: at(8, 3, -3) });
    P('kb_secret_1', 'secret', ...at(8, 2.5, -2.5), { name: 'Unutulmuş Yıldız Haritası', hint: 'Kristal Tepe\'nin kuzeybatı kıyısından neredeyse görünmez bir ışık köprüsü uzanır. Sonundaki küçük kayaya bak.' });
    P('kb_secret_2', 'secret', ...obsDoor(2.4), { name: 'Rasathane Merceği', hint: 'Rasathanenin içinde, büyük teleskobun dibinde.' });
    P('kb_secret_3', 'secret', 0, -5.6, { name: 'Ocak Kıvılcımı', hint: 'Yıldız Ocağı\'nın tam arkasında, varış adasından bakınca görünmeyen tarafta.' });
    P('kb_secret_4', 'secret', gTrees[0].x + 1.6, gTrees[0].z + 1.6, { name: 'Yaşlı Ağacın Tohumu', hint: 'Yıldız Bahçesi\'ndeki ağaçlardan birinin dibinde ışık titreşir.' });
    P('kb_secret_5', 'secret', ...at(9, 9, -4), { name: 'Son Işık Kıvılcımı', hint: 'Takımadanın en yüksek adasının uç kenarında, boşluğa bakan tarafta.' });
    P('kb_secret_6', 'secret', (b46.ax + b46.bx) / 2, (b46.az + b46.bz) / 2, { name: 'Köprü Yankısı', hint: 'Yıldız Bahçesi ile Hiçlik Sunağı arasındaki köprünün tam ortasında havada bir şey asılı.' });
    P('kb_npc_1', 'npc', ...at(0, 6, 1), {}, { face: at(0, 0, 10) });
    P('kb_npc_2', 'npc', ...obsDoor(9.5), {}, { face: obsDoor(20) });
    P('kb_npc_3', 'npc', ...at(3, 7, 9), {}, { face: at(3, 0, 20) });
    P('kb_npc_4', 'npc', ...at(6, 2.5, 2.5), {}, { face: at(6, 10, 10) });
    P('kb_npc_5', 'npc', ...at(9, -6, -4), {}, { face: at(9, -10, 10) });
    P('kb_portal_1', 'portal', ...at(1, 3, -2), { color: 0x8a6aff, desc: 'Boşluğun ruhları kristalleri karartıyor.',
      ...portal('Boşluk Ruhları', 'kozmos', 'hiclik', 62, [
        { enemies: [{ id: 'm2_bosluk_ruhu', level: 62, count: 5 }, { id: 'm_golge', level: 62, count: 2 }] },
        { enemies: [{ id: 'm2_bosluk_ruhu', level: 63, count: 4 }, { id: 'm2_hiclik_sifacisi', level: 63, count: 2 }] }], 'kill',
      { gold: 5000, crystals: 70, items: { kristal_toz: 6 } }, 15000) }, { face: at(0, 0, 0) });
    P('kb_portal_2', 'portal', ...at(2, 8, -6), { color: 0xff6aff, desc: 'Teleskobun kilitlendiği hiçlik yıldızı bir canavara dönüştü.',
      ...portal('Hiçlik Yıldızı', 'hiclik', 'hiclik', 68, [
        { enemies: [{ id: 'm2_bosluk_ruhu', level: 67, count: 4 }] },
        { enemies: [{ id: 'm2_hiclik_sifacisi', level: 68, count: 2 }], boss: { id: 'b_hiclik_yildizi', level: 69 } }], 'boss',
      { gold: 6500, crystals: 95, items: { beceri_kitabi: 3 } }, 17000) }, { face: at(0, 0, 0) });
    P('kb_portal_3', 'portal', ...at(6, -11.5, 0), { color: 0xa070ff, desc: 'Boşluk Kültü kahinleri sunakta karanlık bir ayin yapıyor.',
      ...portal('Kültün Ayini', 'kozmos', 'hiclik', 72, [
        { enemies: [{ id: 'm2_bosluk_ruhu', level: 72, count: 4 }, { id: 'e2_bosluk_kahini', level: 72, count: 1, elite: true }] },
        { enemies: [{ id: 'm2_hiclik_sifacisi', level: 73, count: 2 }, { id: 'e2_bosluk_kahini', level: 73, count: 2, elite: true }] }], 'kill',
      { gold: 7500, crystals: 110, items: { sandik_kahraman: 1 } }, 18500) }, { face: at(6, 0, 0) });
    P('kb_portal_4', 'portal', ...at(9, 0, -8.5), { color: 0xffffff, desc: 'Takımadanın sonu: Boşluk Titanı uyanıyor. En zorlu savaş!',
      ...portal('Boşluk Titanı', 'kozmos', 'hiclik', 85, [
        { enemies: [{ id: 'e2_bosluk_kahini', level: 84, count: 2, elite: true }, { id: 'm2_bosluk_ruhu', level: 84, count: 4 }] },
        { enemies: [{ id: 'm2_hiclik_sifacisi', level: 85, count: 2 }], boss: { id: 'b2_bosluk_titani', level: 87 } }], 'boss',
      { gold: 12000, crystals: 200, items: { sandik_kozmik: 2 } }, 24000) }, { face: at(9, 0, 0) });
    P('kb_portal_5', 'portal', ...at(3, 13, -9), { color: 0x7affff, desc: 'Ocağın ateşine çekilen kristal ejder kulenin tepesinde bekliyor.',
      ...portal('Kristal Ejder', 'kule', 'kule', 78, [
        { enemies: [{ id: 'm_kristal', level: 77, count: 5 }] },
        { enemies: [{ id: 'm_kristal', level: 78, count: 2 }], boss: { id: 'b2_kristal_ejder', level: 80 } }], 'boss',
      { gold: 9000, crystals: 140, items: { tier_cekirdek: 1 } }, 21000) }, { face: at(3, 0, 0) });
    P('kb_lore_1', 'lore', ...at(0, -5, 6), { title: 'Varış Kitabesi', text: 'Bu adalar bir zamanlar tek bir gezegendi. Kozmik Savaş onu parçaladı; ışık köprülerini ise geride kalanlar ördü. Köprüler yalnızca yürüyene görünür; bazıları ise yalnızca arayana.' }, { face: at(0, 0, 20) });
    P('kb_lore_2', 'lore', -6.5, -9, { title: 'Yıldız Ocağı', text: 'Ocak, ölen yıldızların son ışığını toplar. Demirciler bu ışıkla kahramanların zırhlarını döverdi. Ocak sönerse köprüler de söner.' }, { face: [0, 20] });
    P('kb_lore_3', 'lore', ...at(6, -3.5, -3.5), { title: 'Hiçlik Sunağı', text: 'Sekiz taş, sekiz yönü bağlar. Boşluk Kültü bu taşlarla Titan\'ı uyutmuştu; şimdi aynı taşlarla onu uyandırmak istiyorlar.' }, { face: at(6, 0, 0) });
    P('kb_lore_4', 'lore', ...at(9, 6, -4.5), { title: 'Son Işık', text: 'Buradan ötesi yalnızca bulutsu. Fenerin ışığı söndüğünde Titan uyanacak. Fener titriyor…' }, { face: at(9, 0, 0) });

    const L = {
      size: 250, bounds: { minX: -122, maxX: 104, minZ: -138, maxZ: 112 }, heightAt, colliders: C, pois, killY: -45,
      spawn: [0, 97], spawnFacing: Math.PI, ISL, bridges, islandH, HW, spires, OBS, obsSegs, FORGE, pylons, gTrees, RING, MONOS, WELL,
      landmarks: ISL.filter((x) => x.i !== 8).map((x) => ({ name: x.name, pos: [x.x, x.z] })),
    };
    finishLayout(L);
    cached = L;
    return L;
  }

  // Island top (polar grid) + underside (jagged cone) with vertex colours, non-indexed for merging.
  function islandGeos(I, H, segs, tint, K = 6) {
    const nr = Math.max(4, Math.ceil(I.r / 1.6)), pos = [], col = [], c = new THREE.Color(), base = new THREE.Color(I.col);
    const V = (rr, a) => { const x = I.x + Math.cos(a) * rr, z = I.z + Math.sin(a) * rr; return [x, H(x, z), z]; };
    const pushV = (v, cc) => { pos.push(v[0], v[1], v[2]); col.push(cc.r, cc.g, cc.b); };
    // height/radius colouring: dark slate rock, glowing-moss patches (tint), pale crystal dust toward the rim, fine mottling
    const cRock = new THREE.Color(0x2a2644), cRim = new THREE.Color(0x8ab4d8);
    const colAt = (v, rr) => {
      const n = vnoise(v[0] * 0.2, v[2] * 0.2, I.seed), n2 = vnoise(v[0] * 0.75, v[2] * 0.75, I.seed + 5), e = rr / I.r;
      c.copy(base).lerp(cRock, 0.4).lerp(tint, sstep(0.42, 0.72, n) * 0.6).lerp(cRim, sstep(0.72, 1, e) * 0.45 + sstep(0.75, 0.95, n2) * 0.15);
      return c.multiplyScalar(0.78 + n * 0.3 + n2 * 0.16);
    };
    for (let k = 0; k < nr; k++) {
      const r0 = I.r * k / nr, r1 = I.r * (k + 1) / nr;
      for (let j = 0; j < segs; j++) {
        const a0 = j / segs * TAU, a1 = (j + 1) / segs * TAU;
        const A = V(r0, a0), B = V(r1, a0), Cc = V(r1, a1), D = V(r0, a1);
        if (k === 0) { pushV(A, colAt(A, r0)); pushV(Cc, colAt(Cc, r1)); pushV(B, colAt(B, r1)); continue; }
        pushV(A, colAt(A, r0)); pushV(Cc, colAt(Cc, r1)); pushV(B, colAt(B, r1));
        pushV(A, colAt(A, r0)); pushV(D, colAt(D, r0)); pushV(Cc, colAt(Cc, r1));
      }
    }
    const top = new THREE.BufferGeometry(), uvs = [];
    for (let i = 0; i < pos.length; i += 3) uvs.push(pos[i] / 3, pos[i + 2] / 3);
    top.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); top.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    top.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2)); top.computeVertexNormals();
    // underside
    const depth = I.r * 1.1 + 6, up = [], uc = [], rk = mulberry(I.seed), ring = [];
    const cTop = new THREE.Color(0x3a2e4a), cTip = new THREE.Color(I.col).lerp(new THREE.Color(0xff7af2), 0.5);
    for (let k = 0; k <= K; k++) {
      const f = k / K, rr = k === K ? 0 : I.r * (1 - Math.pow(f, 1.25)), y = I.top - 0.2 - depth * Math.pow(f, 0.85), row = [];
      for (let j = 0; j < segs; j++) {
        const a = j / segs * TAU, jit = k === 0 ? 1 : 0.8 + rk() * 0.4, rrr = k === 0 ? I.r : rr * jit;
        // ledges: every other ring juts out a little so the underside reads as layered rock, not a smooth cone
        const ledge = k > 0 && k < K ? (k % 2 ? 1.06 : 0.94) + (vnoise(a * 3, k * 1.7, I.seed) - 0.5) * 0.25 : 1;
        row.push([I.x + Math.cos(a) * rrr * ledge, k === 0 ? H(I.x + Math.cos(a) * I.r * 0.999, I.z + Math.sin(a) * I.r * 0.999) - 0.05 : y + (rk() - 0.5) * (6 / K) * 1.5, I.z + Math.sin(a) * rrr * ledge]);
      }
      ring.push(row);
    }
    for (let k = 0; k < K; k++) for (let j = 0; j < segs; j++) {
      const j1 = (j + 1) % segs, A = ring[k][j], B = ring[k][j1], Cc = ring[k + 1][j], D = ring[k + 1][j1];
      const ca = cTop.clone().lerp(cTip, k / K).multiplyScalar(k % 2 ? 0.82 : 1.08), cb = cTop.clone().lerp(cTip, (k + 1) / K).multiplyScalar((k + 1) % 2 ? 0.82 : 1.08);
      for (const [v, cc] of [[A, ca], [B, ca], [Cc, cb], [B, ca], [D, cb], [Cc, cb]]) { up.push(v[0], v[1], v[2]); uc.push(cc.r, cc.g, cc.b); }
    }
    const under = new THREE.BufferGeometry();
    under.setAttribute('position', new THREE.Float32BufferAttribute(up, 3)); under.setAttribute('color', new THREE.Float32BufferAttribute(uc, 3)); under.computeVertexNormals();
    return { top, under, tipY: I.top - depth };
  }

  function decorate(k, L) {
    const P = k.P, q = k.q;
    k.scene.background = new THREE.Color(0x0a0618);
    k.scene.fog = new THREE.Fog(0x140a26, 90, q === 'low' ? 280 : 340);
    addSky(k, { top: 0x05030e, hor: 0x2a1240, bot: 0x0a0418, sunDir: [0.3, 0.6, -0.7], sunCol: 0xd8c8ff, nebula: 1, stars: 1, nebA: 0x6a1aa0, nebB: 0x0a90b8 });
    addLights(k, { sky: 0x8a7aff, ground: 0x2a0a3a, sun: 0xe8d8ff, sunI: 1.5, hemiI: 0.55, sunPos: [40, 120, -50], amb: 0x2a1a4a, ambI: 0.3 });
    k.scene.userData.grade = { exposure: 0.92, saturation: 1.15, contrast: 1.1, haze: { color: 0x2a1446, density: 0.004, start: 60 } };

    const segs = k.ql(28, 40, 52), tint = new THREE.Color(0x1f7a86), tops = [], unders = [], tips = [];
    for (const I of L.ISL) {
      const G = islandGeos(I, (x, z) => L.islandH(I, x, z), segs, tint, k.ql(6, 6, 10));
      tops.push(G.top); unders.push(G.under);
      tips.push({ g: P.oct, p: [I.x, G.tipY - 1.5, I.z], s: [2.4, 5, 2.4], c: 0xff7af2 });
      for (let j = 0; j < 4; j++) { const a = I.seed + j * 1.7; tips.push({ g: P.oct, p: [I.x + Math.cos(a) * I.r * 0.45, I.top - I.r * 0.55, I.z + Math.sin(a) * I.r * 0.45], s: [1.2, 3, 1.2], c: 0x8af0ff }); }
    }
    k.mesh(k.geo(mergeGeos(tops)), groundDetail(k, k.std(0xffffff, { vc: true, rough: 0.85, surf: { kind: 'terrain', scale: 1.4, rock: 0x4a3c5e, moss: 0x1f6a7a, veins: 0x7ae8ff, veinTop: 60, bump: 1.1 } }), 'crystal', 0.35), { recv: true });
    k.mesh(k.geo(mergeGeos(unders)), k.std(0xffffff, { vc: true, rough: 0.9, flat: true, emissive: 0x140820,
      surf: { kind: 'rock', strata: 1.1, tint: 0x6a3a8a, tintAmt: 0.6, glow: 0xb07aff, glowAmt: 1.2, bump: 2 } }), { cast: false });

    // light bridges: deck + bright edges (additive), hidden bridge separate & faint; pylons at the ends
    const deck = [], hidden = [], pyl = [], pylG = [];
    for (const b of L.bridges) {
      const dx = b.bx - b.ax, dz = b.bz - b.az, dy = b.by - b.ay, Lh = Math.hypot(dx, dz), len = Math.hypot(Lh, dy);
      const yaw = Math.atan2(dx, dz), pitch = Math.asin(dy / len), mid = [(b.ax + b.bx) / 2, (b.ay + b.by) / 2 - 0.12, (b.az + b.bz) / 2];
      const arr = b.hidden ? hidden : deck, px = Math.cos(yaw), pz = -Math.sin(yaw);
      void arr; void mid; void pitch;
      if (!b.hidden) {
        for (const [x, y, z] of [[b.ax, b.ay, b.az], [b.bx, b.by, b.bz]]) for (const sd of [-1, 1]) {
          const X = x + px * sd * (L.HW + 0.5), Z = z + pz * sd * (L.HW + 0.5);
          pyl.push({ g: P.box, p: [X, y + 1.1, Z], r: [0, yaw, 0], s: [0.5, 2.2, 0.5], c: 0x4a4a6a }); pylG.push({ g: P.oct, p: [X, y + 2.6, Z], s: [0.45, 0.8, 0.45], c: 0x9af8ff });
        }
      }
    }
    // decks: one shader mesh for the visible bridges, one for the hidden one (deck quad + rail cores, aB = across/along metres)
    const fog = k.scene.fog;
    const bridgeMesh = (list, o) => {
      if (!list.length) return null;
      const pos = [], ab = [], rail = [];
      for (const b of list) {
        const dx = b.bx - b.ax, dz = b.bz - b.az, dy = b.by - b.ay, Lh = Math.hypot(dx, dz), len = Math.hypot(Lh, dy);
        const px = dz / Lh, pz = -dx / Lh, HW = L.HW, y0 = -0.05;
        const V = (t, u, up = 0) => [b.ax + dx * t + px * u * HW, b.ay + dy * t + y0 + up, b.az + dz * t + pz * u * HW];
        const quad = (A, B, C, D, ua, ub, uc, ud, isR) => {
          for (const [P, uv] of [[A, ua], [B, ub], [C, uc], [A, ua], [C, uc], [D, ud]]) { pos.push(...P); ab.push(...uv); rail.push(isR); }
        };
        quad(V(0, -1), V(0, 1), V(1, 1), V(1, -1), [-1, 0], [1, 0], [1, len], [-1, len], 0);
        for (const sd of [-1, 1]) {   // rail core: thin square tube at the deck edges
          const w = 0.055 / HW, h0 = 0.14, h1 = 0.25;
          const c = [[sd - w, h0], [sd + w, h0], [sd + w, h1], [sd - w, h1]];
          for (let i = 0; i < 4; i++) { const [u0, a0] = c[i], [u1, a1] = c[(i + 1) % 4]; quad(V(0, u0, a0), V(0, u1, a1), V(1, u1, a1), V(1, u0, a0), [sd, 0], [sd, 0], [sd, len], [sd, len], 1); }
        }
      }
      const g = k.geo(new THREE.BufferGeometry());
      g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('aB', new THREE.Float32BufferAttribute(ab, 2)); g.setAttribute('aRail', new THREE.Float32BufferAttribute(rail, 1));
      g.computeBoundingSphere();
      const m = k.shader({ vs: BRIDGE_VS, fs: BRIDGE_FS, additive: true, side: THREE.DoubleSide, uniforms: {
        uCol: { value: new THREE.Color(o.col) }, uEdge: { value: new THREE.Color(o.edge) }, uAlpha: { value: o.alpha ?? 1 },
        uFogNear: { value: fog.near }, uFogFar: { value: fog.far * 1.3 } } });
      const mesh = k.mesh(g, m); mesh.renderOrder = 3; return mesh;
    };
    const deckMesh = bridgeMesh(L.bridges.filter((b) => !b.hidden), { col: 0x2a9ad8, edge: 0x8af4ff });
    const hidMesh = bridgeMesh(L.bridges.filter((b) => b.hidden), { col: 0x1a6a8a, edge: 0x4ac8e0, alpha: 0.5 });
    void deck; void hidden;
    k.merged(pyl, k.std(0xffffff, { vc: true, metal: 0.6, rough: 0.35, surf: { kind: 'stone', bw: 0.5, bh: 0.45, bump: 0.8 } }));

    // crystal spires (Kristal Tepe) + small crystals everywhere
    const cr = mulberry(313), cry = L.spires.map((s) => ({ p: [s.x, s.y + s.h / 2 - 0.3, s.z], r: [(cr() - 0.5) * 0.2, cr() * 3, (cr() - 0.5) * 0.2], s: [1.8, s.h + 0.6, 1.8], c: cr() < 0.5 ? 0x7ab8ff : 0xc08aff }));
    for (const I of L.ISL) for (let j = 0; j < k.ql(3, 5, 8); j++) {
      const a = cr() * TAU, R = I.r * (0.55 + cr() * 0.35), x = I.x + Math.cos(a) * R, z = I.z + Math.sin(a) * R;
      if (L.pois.some((p) => dist2(x, z, p.x, p.z) < 3) || L.bridges.some((b) => segDist(x, z, b.ax, b.az, b.bx, b.bz).d < 3.5)) continue;
      if (I.i === 3 && dist2(x, z, 0, 0) < 13) continue;
      cry.push({ p: [x, L.heightAt(x, z) + 0.5, z], r: [(cr() - 0.5) * 0.6, cr() * 3, (cr() - 0.5) * 0.6], s: [0.5, 1 + cr() * 1.5, 0.5], c: cr() < 0.5 ? 0x8af0ff : 0xff8af0 });
    }
    k.inst(P.oct, k.glow(0xffffff), [...cry, ...pylG.map((g) => ({ p: g.p, s: g.s, c: g.c }))]);

    // island flora (medium/high): glowing star-grass, bulb pods and mossy boulders, kept off POIs, bridges, structures
    if (q !== 'low') {
      const fr0 = mulberry(2626);
      const clear = (I, x, z, pad) => {
        const d = dist2(x, z, I.x, I.z);
        if (d > I.r - 1.2 - pad * 0.3) return false;
        if (I.i === 3 && d < 5.5) return false;
        if (I.i === 7 && d < 6.2) return false;
        if (I.i === 9 && d < 3.6) return false;
        if (I.i === 0 && dist2(x, z, I.x, I.z + 5) < (pad > 0 ? 10 : 3.5)) return false;
        if (L.pois.some((p) => dist2(x, z, p.x, p.z) < 2.6 + pad)) return false;
        if (L.bridges.some((b) => segDist(x, z, b.ax, b.az, b.bx, b.bz).d < L.HW + 1.2)) return false;
        for (const c of L.colliders) {
          const mn = c.min, mx = c.max, x0 = mn.x ?? mn[0], x1 = mx.x ?? mx[0], z0 = mn.z ?? mn[2], z1 = mx.z ?? mx[2];
          if (x1 - x0 > 60) continue;
          if (x > x0 - 0.6 - pad && x < x1 + 0.6 + pad && z > z0 - 0.6 - pad && z < z1 + 0.6 + pad) return false;
        }
        return true;
      };
      const isl = L.ISL, pick = () => { let a = fr0() * isl.reduce((t, I) => t + I.r * I.r, 0); for (const I of isl) { a -= I.r * I.r; if (a <= 0) return I; } return isl[0]; };
      const grassL = [], podL = [], rockL = [];
      const fCols = [0x1fb0b0, 0x2a8ad8, 0x7a4ad8, 0x18c890];
      for (let i = 0, n = k.ql(0, 900, 2600); i < n * 3 && grassL.length < n; i++) {
        const I = pick(), a = fr0() * TAU, R = Math.sqrt(fr0()) * I.r, x = I.x + Math.cos(a) * R, z = I.z + Math.sin(a) * R;
        if (!clear(I, x, z, 0)) continue;
        // clumps: grass grows thicker on the moss patches (same noise as the island colour)
        if (vnoise(x * 0.2, z * 0.2, I.seed) < 0.38 && fr0() < 0.7) continue;
        grassL.push({ p: [x, L.heightAt(x, z) - 0.04, z], r: [0, fr0() * TAU, 0], s: 0.5 + fr0() * 0.6, c: _col.set(fCols[(I.i + (fr0() < 0.3 ? 1 : 0)) % 4]).multiplyScalar(0.28 + fr0() * 0.3).getHex() });
        if (fr0() < 0.06) podL.push({ p: [x + 0.15, L.heightAt(x, z) + 0.5 + fr0() * 0.4, z], s: 0.09 + fr0() * 0.08, c: fr0() < 0.5 ? 0xaafcff : 0xff9af4 });
      }
      for (let i = 0, n = k.ql(0, 26, 46); i < n * 6 && rockL.length < n; i++) {
        const I = pick(), a = fr0() * TAU, R = Math.sqrt(fr0()) * I.r, x = I.x + Math.cos(a) * R, z = I.z + Math.sin(a) * R;
        if (!clear(I, x, z, 0.8)) continue;
        const sc = 0.35 + fr0() * 0.7;
        rockL.push({ p: [x, L.heightAt(x, z) + 0.08 * sc, z], r: [fr0() * 3, fr0() * 3, fr0() * 3], s: [sc, sc * 0.7, sc * 0.9], c: _col.set(0x4a4262).offsetHSL(0, 0, (fr0() - 0.5) * 0.08).getHex() });
      }
      if (grassL.length) k.inst(bladeTuft(k, k.ql(0, 5, 7), 0.7, 0.032, 0.25), k.glow(0xffffff, { side: THREE.DoubleSide }), grassL);
      if (podL.length) k.inst(P.sphLo, k.glow(0xffffff), podL);
      if (rockL.length) k.inst(rockGeo(k, 17), k.std(0xffffff, { flat: true, rough: 0.9, surf: { kind: 'rock', strata: 2.5, moss: 0x1f6a7a, mossAmt: 0.6, glow: 0x7ae8ff, glowAmt: 0.5, bump: 1.2 } }), rockL, { cast: true, recv: true });
    }
    // observatory (open rib dome), star forge, garden, broken ring, altar, well, beacon
    const O = L.OBS, ST = [], GL = [];
    for (const s of L.obsSegs) ST.push({ g: P.box, p: [s.x, O.y + 2.2, s.z], r: [0, -s.a + Math.PI / 2, 0], s: [3.4, 4.4, 0.8], c: 0x8a86a0 });
    for (let j = 0; j < 4; j++) GL.push({ g: P.arc, p: [O.x, O.y + 4.4, O.z], r: [0, j * Math.PI / 4, 0, 'YXZ'], s: [13, 13, 5], c: 0xc8d8ff });
    GL.push({ g: P.torus, p: [O.x, O.y + 4.45, O.z], r: [Math.PI / 2, 0, 0], s: [13.4, 13.4, 6], c: 0xc8d8ff });
    ST.push({ g: P.cyl, p: [O.x, O.y + 1.1, O.z], s: [1.4, 2.2, 1.4], c: 0x6a6a80 }, { g: P.cyl, p: [O.x + 1.6, O.y + 5.2, O.z - 1.0], r: [0.9, 0.6, 0], s: [1.3, 9, 1.3], c: 0xa8a8c0 });
    GL.push({ g: P.cyl, p: [O.x + 3.6, O.y + 8.4, O.z - 2.6], r: [0.9, 0.6, 0], s: [1.1, 0.2, 1.1], c: 0xffb0f0 });
    const F = L.FORGE;
    ST.push({ g: P.cyl6, p: [0, F.y + 3.2, 0], s: [4.2, 6.4, 4.2], c: 0x4a3a4a }, { g: P.cyl6, p: [0, F.y + 0.3, 0], s: [8, 0.6, 8], c: 0x3a2e3a });
    for (const p of L.pylons) { ST.push({ g: P.box, p: [p.x, p.y + 2.2, p.z], s: [1.2, 4.4, 1.2], c: 0x5a4a6a }); GL.push({ g: P.oct, p: [p.x, p.y + 5.2, p.z], s: [0.9, 1.6, 0.9], c: 0xffc24a }); }
    for (const t of L.gTrees) ST.push({ g: P.cyl6, p: [t.x, t.y + 2.5 * t.s, t.z], r: [0.08, t.ph, 0.05], s: [0.6 * t.s, 5 * t.s, 0.6 * t.s], c: 0x3a2a4a });
    const RG = L.RING, ringA = Math.PI / 2 - 1.625 * Math.PI;
    ST.push({ g: P.arc, p: [RG.x, RG.y + RG.cy, RG.z], r: [0, 0, ringA], s: [RG.R * 2, RG.R * 2, 9], c: 0x8a8aa8 });
    GL.push({ g: P.arc, p: [RG.x, RG.y + RG.cy, RG.z + 0.75], r: [0, 0, ringA], s: [RG.R * 2 - 1.2, RG.R * 2 - 1.2, 2], c: 0x9af8ff });
    for (const m of L.MONOS) { ST.push({ g: P.box, p: [m.x, m.y + m.h / 2, m.z], r: [0, -m.a, 0.05], s: [1.4, m.h, 0.8], c: 0x2a2234 }); GL.push({ g: P.box, p: [m.x, m.y + m.h - 0.6, m.z], r: [0, -m.a, 0], s: [1.45, 0.15, 0.85], c: 0xa070ff }); }
    { const ay = L.heightAt(L.ISL[6].x, L.ISL[6].z); ST.push({ g: P.box, p: [L.ISL[6].x, ay + 0.55, L.ISL[6].z], s: [3.2, 1.1, 2], c: 0x3a3040 }); GL.push({ g: P.sph, p: [L.ISL[6].x, ay + 2.0, L.ISL[6].z], s: 0.9, c: 0xa070ff }); }
    for (const w of L.WELL) ST.push({ g: P.dode, p: [w.x, w.y + 1.2, w.z], r: [w.a, w.a * 2, 0], s: [1.8, 2.8, 1.8], c: 0x4a4a6a });
    { const I9 = L.ISL[9], y = L.heightAt(I9.x, I9.z); ST.push({ g: P.cyl6, p: [I9.x, y + 5, I9.z], s: [2.2, 10, 2.2], c: 0x8a8aa8 }, { g: P.cyl6, p: [I9.x, y + 0.4, I9.z], s: [5, 0.8, 5], c: 0x5a5a78 });
      GL.push({ g: P.oct, p: [I9.x, y + 12.2, I9.z], s: [2.2, 3.6, 2.2], c: 0xffffff }); }
    // arrival platform ring
    { const I0 = L.ISL[0]; GL.push({ g: P.torus, p: [I0.x, L.heightAt(I0.x, I0.z + 5) + 0.15, I0.z + 5], r: [Math.PI / 2, 0, 0], s: [9, 9, 2.2], c: 0x5ab8d0 }); }
    k.merged(ST, k.std(0xffffff, { vc: true, rough: 0.6, metal: 0.35, surf: { kind: 'stone', bw: 1.1, bh: 0.55, carve: true, carveStep: 2.2, carveOff: 0.3, moss: 0x2a5a7a, mossAmt: 0.55, base: 14 } }), { cast: true, recv: true });
    k.merged([...GL, ...tips], k.glow(0xffffff, { vc: true }));
    k.inst(P.ico1, k.glow(0xffffff, { additive: true }), L.gTrees.map((t) => ({ p: [t.x, t.y + 5.6 * t.s, t.z], s: 3.2 * t.s, c: [0x8a4aff, 0x4af0d8, 0xff6ad8][Math.floor(t.ph) % 3] })));
    // forge core + rotating rings
    const core = k.mesh(P.sph, k.glow(0xffd27a), { p: [0, F.y + 9.5, 0], s: 2.6 });
    const rings = [0, 1, 2].map((i) => k.mesh(P.torus, k.glow([0xffc24a, 0xff7a3a, 0x9af8ff][i]), { p: [0, F.y + 9.5, 0], s: [6 + i * 1.6, 6 + i * 1.6, 5] }));
    // nebula well vortex
    const I7 = L.ISL[7], wy = L.heightAt(I7.x, I7.z);
    const well = k.mesh(k.geo(new THREE.CircleGeometry(5.2, 40)), k.shader({ vs: SWIRL_VS, fs: SWIRL_FS, additive: true, side: THREE.DoubleSide, uniforms: { uColor: { value: new THREE.Color(0x8a6aff) } } }),
      { p: [I7.x, wy + 0.3, I7.z], r: [-Math.PI / 2, 0, 0] });
    if (q === 'high') { const fl = new THREE.PointLight(0xffc27a, 60, 40, 2); fl.position.set(0, F.y + 9.5, 0); k.add(fl); }
    // light pools: forge, pylons, monoliths, well, arrival ring, bridge-end pylons; beams from the beacon and the forge
    k.pools.push({ x: 0, z: 0, r: 12, c: 0xffb04a, i: 0.45, y: F.y + 0.62, lift: 0.03 });
    for (const p of L.pylons) k.pools.push({ x: p.x, z: p.z, r: 4.5, c: 0xffc24a, i: 0.35 });
    for (const m of L.MONOS) k.pools.push({ x: m.x, z: m.z, r: 3.5, c: 0xa070ff, i: 0.35 });
    k.pools.push({ x: I7.x, z: I7.z, r: 8, c: 0x8a6aff, i: 0.5 });
    { const I0 = L.ISL[0]; k.pools.push({ x: I0.x, z: I0.z + 5, r: 11, c: 0x5ab8d0, i: 0.3 }); }
    for (const g of pylG) k.pools.push({ x: g.p[0], z: g.p[2], r: 2.2, c: 0x9af8ff, i: 0.3 });
    { const I9 = L.ISL[9], y = L.heightAt(I9.x, I9.z); k.shafts.push({ p: [I9.x, y + 12.2, I9.z], h: 110, r: 1.6, c: 0xbfefff, i: 0.045 }); k.pools.push({ x: I9.x, z: I9.z, r: 7, c: 0xbfefff, i: 0.35 }); }
    k.shafts.push({ p: [0, F.y + 9.5, 0], h: 90, r: 2.4, c: 0xffc27a, i: 0.03 });
    // layered horizon: far floating islands drifting in the nebula
    backdrop(k, { seed: 9333, n: 22, r0: 200, r1: 270, h0: -30, h1: 40, kind: 'float', wMul: 0.5, col: 0x2a2040, colFar: 0x3a2a58, emissive: 0x0c0418 });

    // floating rocks (static) + far debris ring (rotating), nebula sea, stars
    const fr = mulberry(1717);
    const rocks = scatter(fr, k.ql(30, 55, 80), 3000, -150, 140, -160, 140, (x, z) => !L.ISL.some((I) => dist2(x, z, I.x, I.z) < I.r + 6) && !L.bridges.some((b) => segDist(x, z, b.ax, b.az, b.bx, b.bz).d < 8),
      (x, z) => ({ p: [x, -25 + fr() * 70, z], r: [fr() * 3, fr() * 3, fr() * 3], s: 1 + fr() * 4, c: fr() < 0.6 ? 0x4a3a5a : 0x6a4a7a }));
    const fRock = rockGeo(k, 11, k.ql(0, 0, 1));
    k.inst(fRock, k.std(0xffffff, { flat: true, rough: 0.9, surf: { kind: 'rock', strata: 2, tint: 0x7a4a9a, glow: 0x9a7aff, glowAmt: 0.7 } }), rocks);
    const ringGroup = new THREE.Group(); k.add(ringGroup);
    const deb = [];
    for (let i = 0; i < k.ql(40, 70, 110); i++) { const a = fr() * TAU, R = 190 + fr() * 40; deb.push({ p: [Math.cos(a) * R, -10 + (fr() - 0.5) * 30, Math.sin(a) * R], r: [fr() * 3, fr() * 3, 0], s: 2 + fr() * 6, c: 0x5a4a6a }); }
    k.inst(P.dode, k.std(0xffffff, { flat: true, rough: 0.9 }), deb, { parent: ringGroup });
    const sea = k.mesh(k.geo(new THREE.CircleGeometry(420, 48)), k.shader({ vs: SWIRL_VS, fs: SEA_FS, additive: true, depthWrite: false, side: THREE.DoubleSide,
      uniforms: { uA: { value: new THREE.Color(0x6a1aa0) }, uB: { value: new THREE.Color(0x0aa0c8) } } }), { p: [0, -75, 0], r: [-Math.PI / 2, 0, 0] });
    sea.renderOrder = -5;
    const nStars = k.ql(700, 1200, 2000), spos = new Float32Array(nStars * 3), scol = new Float32Array(nStars * 3), sr = mulberry(5151), sc = new THREE.Color();
    for (let i = 0; i < nStars; i++) {
      const u = sr() * 2 - 1, a = sr() * TAU, s = Math.sqrt(1 - u * u), R = 300;
      spos[i * 3] = Math.cos(a) * s * R; spos[i * 3 + 1] = u * R; spos[i * 3 + 2] = Math.sin(a) * s * R;
      sc.setHSL(0.55 + sr() * 0.35, 0.6, 0.7 + sr() * 0.3); scol[i * 3] = sc.r; scol[i * 3 + 1] = sc.g; scol[i * 3 + 2] = sc.b;
    }
    const stars = k.points(spos, { colors: scol, size: 1.6, atten: false, opacity: 0.95, fog: false });
    const nD = k.ql(200, 350, 500), dp = new Float32Array(nD * 3), dr = mulberry(808);
    for (let i = 0; i < nD; i++) { dp[i * 3] = (dr() - 0.5) * 240; dp[i * 3 + 1] = -10 + dr() * 50; dp[i * 3 + 2] = (dr() - 0.5) * 250; }
    const motes = k.points(dp, { color: 0xc8b8ff, size: 0.4, opacity: 0.7 });

    const hidB = L.bridges.find((x) => x.hidden);
    return (dt, t, player) => {
      core.scale.setScalar(2.6 + Math.sin(t * 2.2) * 0.25);
      rings[0].rotation.set(t * 0.6, t * 0.3, 0); rings[1].rotation.set(-t * 0.4, 0, t * 0.5); rings[2].rotation.set(Math.PI / 2, t * 0.7, t * 0.2);
      ringGroup.rotation.y = t * 0.01;
      stars.rotation.y = t * 0.002; motes.rotation.y = -t * 0.004;
      if (deckMesh) deckMesh.material.uniforms.uAlpha.value = 0.9 + Math.sin(t * 1.5) * 0.1;
      if (hidMesh) {
        // the hidden bridge only shimmers into view when the player is close to it
        let near = 0;
        if (player) {
          const b = hidB, dx = b.bx - b.ax, dz = b.bz - b.az, tt = clamp(((player.x - b.ax) * dx + (player.z - b.az) * dz) / (dx * dx + dz * dz), 0, 1);
          const d = Math.hypot(player.x - (b.ax + dx * tt), player.z - (b.az + dz * tt)); near = clamp(1 - (d - 4) / 22, 0, 1);
        }
        hidMesh.material.uniforms.uAlpha.value = 0.12 + near * 0.6 + Math.sin(t * 3) * 0.05;
      }
      void well; void sea;
    };
  }
  return { layout, decorate };
})();

// ═════════════════════════════════════════ exports ═════════════════════════════════════════
const DEFS = {
  gezegen_x: { id: 'gezegen_x', name: 'Zeyra-9: Yabancı Gezegen', seed: 9101, cls: 'uzayli', killY: -60,
    desc: 'Pembe gökyüzü ve halkalı dev bir gezegenin altında ışıldayan mantar ormanları, üç kristal mağara, üç göl ve vadiye çakılmış "Ayaz-7" gemisi. 280×280 m tepeli bir yabancı dünya.',
    theme: { secret: 0x9affea, portal: 0x9aff4a, lore: 0x7af0ff, loreStone: 0x5a4a62, portalStone: 0x3a3446 }, ...GX },
  tapinak_k: { id: 'tapinak_k', name: 'Solmira Tapınak Kompleksi', seed: 9202, cls: 'tanrisal', killY: -60,
    desc: 'Orman ortasında unutulmuş antik kompleks: kırk basamaklı Büyük Zigurat, dört tapınak, avlular, altı uydurma tanrının dev heykelleri ve üç gizli oda. 220×220 m.',
    theme: { secret: 0xffe08a, portal: 0xffd27a, lore: 0xffc24a, loreStone: 0x9a8a70, portalStone: 0x6a5a48 }, ...TK },
  kozmik_b: { id: 'kozmik_b', name: 'Bulutsu Takımadası', seed: 9303, cls: 'kozmik', killY: -45,
    desc: 'Bulutsu boşluğun üstünde süzülen on ada ve onları bağlayan ışık köprüleri. Düşersen boşluk seni başlangıca geri atar. Bazı köprüler yalnızca yakından görünür.',
    theme: { secret: 0xff9af8, portal: 0x8a6aff, lore: 0x9af8ff, loreStone: 0x3a3450, portalStone: 0x2a2440 }, ...KB },
};

export const MAPS = Object.fromEntries(Object.values(DEFS).map((d) => [d.id, {
  id: d.id, name: d.name, desc: d.desc, killY: d.killY, size: d.id === 'gezegen_x' ? 280 : d.id === 'tapinak_k' ? 220 : 250,
  build(quality = 'high') { return assemble(d, quality); },
}]));

// Static POI listing (ids/types/positions, no scene). Builds the (cached) layout on first call — cheap, no three.js objects.
export function POI_IDS_C(mapId) {
  const d = DEFS[mapId]; if (!d) return [];
  return d.layout().pois.map((p) => ({ id: p.id, type: p.type, pos: [p.x, p.y, p.z], questId: p.npc?.questId || null }));
}
