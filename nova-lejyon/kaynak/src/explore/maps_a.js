// src/explore/maps_a.js — Keşif haritaları A (agent: maps-a, CONTRACT_V2 §8)
//
// export const MAPS = { metropol, yikik }   each { id, name, desc, size, recLevel, bounds, landmarks, build(quality) → BuiltMap }
// export const NPCS_A = { [npcId]: { npcId, poiId, map, name, questId, quests, lines, color, model } }
// export const POI_IDS_A = { metropol:[poiId…], yikik:[poiId…] }
//
// BuiltMap = { scene (sky, fog, lights), colliders:[{min:{x,y,z}, max:{x,y,z}, over?:true}], heightAt(x, z, y?), surfaceAt(x, z, y),
//              spawn:Vector3, spawnYaw, pois:[{id, type, pos:Vector3, data}], bounds:{minX,maxX,minZ,maxZ}, killY, flyCeiling,
//              landmarks:[{name, x, z}], minimap:{rects:[{x0,z0,x1,z1,h}], water:[{x0,z0,x1,z1}]}, stats, update(dt, t), dispose() }
//
// Notes for other modules:
//  - heightAt(x, z) = terrain + walkable tops of solid colliders (roofs, stairs, crates…) at that point. Colliders flagged `over:true`
//    (bridges / ramps / planks with free space underneath) are only counted when a y is given: heightAt(x, z, feetY) returns the
//    highest surface ≤ feetY + 0.5 (so walking under a bridge never snaps you on top). The explore engine adds collider tops itself,
//    which matches these semantics exactly (same 0.5 m step).
//  - Rooftops: every low/mid roof route is climbable with steps ≤ 0.46 m or single jumps ≤ 1.5 m (jump apex 1.73 m); skyscraper
//    roofs / summits need flying (POIs there say so in data.hint and carry data.needsFly).
//  - NPC POI ids are the exact quest giver names from quests.js (the engine matches quest.giver === npc POI id). data also has
//    npcId, questId, quest, quests (all quests of that giver), lines, color, model (ModelSpec).
//  - Draw calls: metropol ≈ 22, yikik ≈ 20 (all three qualities) — everything is merged or instanced. No DOM at import; canvas
//    textures (neon sign atlas) are only built when `document` exists (Node gets plain glowing panels).
//  - Shadows only on quality 'high'; the sun follows the camera via scene.onBeforeRender.
import * as THREE from 'three';
import { getGroundMaps } from '../models/textures.js';

const TAU = Math.PI * 2;
const STEP = 0.5;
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
function resolveQuality(q) {
  q = q || globalThis.__NL_QUALITY || 'high';
  if (q === 'ultra') return 'high';
  return q === 'low' || q === 'medium' || q === 'high' ? q : 'high';
}

// linear-space colour arrays (cached)
const _cc = new Map();
function C(hex, mul = 1) {
  const key = hex + '|' + mul;
  let v = _cc.get(key);
  if (!v) { const c = new THREE.Color(hex); v = [c.r * mul, c.g * mul, c.b * mul]; _cc.set(key, v); }
  return v;
}
const mixC = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const mulC = (a, m) => [a[0] * m, a[1] * m, a[2] * m];

// ─────────────────────────────────────────────── merged geometry builder (vertex colours) ───────────────────────────────────────────────
const _m4 = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _p = new THREE.Vector3(), _s = new THREE.Vector3();
const _n3 = new THREE.Matrix3(), _v = new THREE.Vector3(), _bx = new THREE.Vector3(), _by = new THREE.Vector3(), _bz = new THREE.Vector3();
const TPL = {};
function tpl(name) {
  if (TPL[name]) return TPL[name];
  let g;
  switch (name) {
    case 'box': g = new THREE.BoxGeometry(1, 1, 1); break;
    case 'cyl': g = new THREE.CylinderGeometry(0.5, 0.5, 1, 10, 1); break;
    case 'cyl6': g = new THREE.CylinderGeometry(0.5, 0.5, 1, 6, 1); break;
    case 'cone': g = new THREE.ConeGeometry(0.5, 1, 10, 1); break;
    case 'pyr': g = new THREE.ConeGeometry(0.71, 1, 4, 1).rotateY(Math.PI / 4); break;
    case 'sph': g = new THREE.IcosahedronGeometry(0.5, 1); break;
    case 'sph0': g = new THREE.IcosahedronGeometry(0.5, 0); break;
    case 'disc': g = new THREE.CircleGeometry(0.5, 28).rotateX(-Math.PI / 2); break;
    case 'torus': g = new THREE.TorusGeometry(0.5, 0.06, 6, 28); break;
    default: g = new THREE.BoxGeometry(1, 1, 1);
  }
  TPL[name] = g;
  return g;
}
class Geo {
  constructor() { this.p = []; this.n = []; this.c = []; this.i = []; this.vc = 0; }
  addT(name, m, col) {
    const g = tpl(name), pa = g.attributes.position, na = g.attributes.normal, base = this.vc;
    _n3.getNormalMatrix(m);
    for (let i = 0; i < pa.count; i++) {
      _v.fromBufferAttribute(pa, i).applyMatrix4(m); this.p.push(_v.x, _v.y, _v.z);
      _v.fromBufferAttribute(na, i).applyMatrix3(_n3).normalize(); this.n.push(_v.x, _v.y, _v.z);
      this.c.push(col[0], col[1], col[2]);
    }
    if (g.index) { const ia = g.index.array; for (let i = 0; i < ia.length; i++) this.i.push(base + ia[i]); }
    else for (let i = 0; i < pa.count; i++) this.i.push(base + i);
    this.vc += pa.count;
  }
  /** template centred at (x,y,z) with size (sx,sy,sz), Euler rotation (rx, ry, rz) */
  t(name, x, y, z, sx, sy, sz, col, ry = 0, rx = 0, rz = 0) {
    _e.set(rx, ry, rz, 'YXZ'); _q.setFromEuler(_e); _p.set(x, y, z); _s.set(sx, sy, sz);
    this.addT(name, _m4.compose(_p, _q, _s), col);
  }
  box(x, y, z, sx, sy, sz, col, ry = 0, rx = 0, rz = 0) { this.t('box', x, y, z, sx, sy, sz, col, ry, rx, rz); }
  mm(x0, y0, z0, x1, y1, z1, col) { this.t('box', (x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2, Math.abs(x1 - x0), Math.abs(y1 - y0), Math.abs(z1 - z0), col); }
  /** box whose local Z runs from a to b (centre line of its TOP face), width w, thickness th */
  slab(ax, ay, az, bx, by, bz, w, th, col) {
    _bz.set(bx - ax, by - ay, bz - az); const len = _bz.length(); _bz.normalize();
    _bx.set(0, 1, 0).cross(_bz); if (_bx.lengthSq() < 1e-6) _bx.set(1, 0, 0); _bx.normalize();
    _by.copy(_bz).cross(_bx).normalize();
    _m4.makeBasis(_bx, _by, _bz);
    _p.set((ax + bx) / 2, (ay + by) / 2, (az + bz) / 2).addScaledVector(_by, -th / 2);
    _m4.scale(_s.set(w, th, len)); _m4.setPosition(_p);
    this.addT('box', _m4, col);
  }
  /** raw quad (for terrain decals etc.) */
  quad(a, b, c, d, col) {
    const base = this.vc;
    for (const v of [a, b, c, d]) { this.p.push(v[0], v[1], v[2]); this.n.push(0, 1, 0); this.c.push(col[0], col[1], col[2]); }
    this.i.push(base, base + 1, base + 2, base, base + 2, base + 3); this.vc += 4;
  }
  /** raw quad with one colour per corner (additive gradients: headlight wedges, light pools) */
  quadC(a, b, c, d, ca, cb, cc, cd) {
    const base = this.vc;
    const vs = [a, b, c, d], cs = [ca, cb, cc, cd];
    for (let j = 0; j < 4; j++) { const v = vs[j], q = cs[j]; this.p.push(v[0], v[1], v[2]); this.n.push(0, 1, 0); this.c.push(q[0], q[1], q[2]); }
    this.i.push(base, base + 1, base + 2, base, base + 2, base + 3); this.vc += 4;
  }
  /** flat radial gradient disc (centre colour → black rim): fake light pool for the additive decal mesh */
  radial(x, y, z, r, col, seg = 14, mid = 0.45) {
    const base = this.vc, cm = mulC(col, mid);
    this.p.push(x, y, z); this.n.push(0, 1, 0); this.c.push(col[0], col[1], col[2]);
    for (let s = 0; s < seg; s++) {
      const a = (s / seg) * TAU, ca = Math.cos(a), sa = Math.sin(a);
      this.p.push(x + ca * r * 0.5, y, z + sa * r * 0.5); this.n.push(0, 1, 0); this.c.push(cm[0], cm[1], cm[2]);
      this.p.push(x + ca * r, y, z + sa * r); this.n.push(0, 1, 0); this.c.push(0, 0, 0);
    }
    for (let s = 0; s < seg; s++) {
      const i0 = base + 1 + s * 2, i1 = base + 1 + ((s + 1) % seg) * 2;
      this.i.push(base, i1, i0, i0, i1, i1 + 1, i0, i1 + 1, i0 + 1);
    }
    this.vc += 1 + seg * 2;
  }
  /** open cone shell, top colour → bottom colour (additive light shafts under lamps / beams) */
  coneGrad(x, yTop, z, rTop, rBot, h, cTop, cBot, seg = 12) {
    const base = this.vc;
    for (let s = 0; s <= seg; s++) {
      const a = (s / seg) * TAU, ca = Math.cos(a), sa = Math.sin(a);
      this.p.push(x + ca * rTop, yTop, z + sa * rTop); this.n.push(ca, 0, sa); this.c.push(cTop[0], cTop[1], cTop[2]);
      this.p.push(x + ca * rBot, yTop - h, z + sa * rBot); this.n.push(ca, 0, sa); this.c.push(cBot[0], cBot[1], cBot[2]);
    }
    for (let s = 0; s < seg; s++) { const i = base + s * 2; this.i.push(i, i + 2, i + 1, i + 1, i + 2, i + 3); }
    this.vc += (seg + 1) * 2;
  }
  build() {
    if (!this.vc) return null;
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3));
    g.setIndex(this.vc > 65535 ? new THREE.Uint32BufferAttribute(this.i, 1) : new THREE.Uint16BufferAttribute(this.i, 1));
    g.computeBoundingSphere();
    return g;
  }
}

// ─────────────────────────────────────────────── collision world ───────────────────────────────────────────────
function makeWorld(half, terrain) {
  const CELL = 8, OFF = half + 72, N = Math.ceil((2 * OFF) / CELL);
  const cells = new Array(N * N);
  const list = [];
  const ci = (v) => { const i = Math.floor((v + OFF) / CELL); return i < 0 ? 0 : i >= N ? N - 1 : i; };
  function add(x0, y0, z0, x1, y1, z1, over = false) {
    const c = { min: { x: Math.min(x0, x1), y: Math.min(y0, y1), z: Math.min(z0, z1) }, max: { x: Math.max(x0, x1), y: Math.max(y0, y1), z: Math.max(z0, z1) } };
    if (over) c.over = true;
    const idx = list.push(c) - 1;
    const a0 = ci(c.min.x), a1 = ci(c.max.x), b0 = ci(c.min.z), b1 = ci(c.max.z);
    for (let ix = a0; ix <= a1; ix++) for (let iz = b0; iz <= b1; iz++) { const k = ix * N + iz; (cells[k] || (cells[k] = [])).push(idx); }
    return c;
  }
  /** terrain + walkable collider tops; with y: only surfaces ≤ y + STEP (and overhangs count) */
  function heightAt(x, z, y) {
    if (!Number.isFinite(x) || !Number.isFinite(z)) return 0;
    let h = terrain(x, z);
    const cell = cells[ci(x) * N + ci(z)];
    if (!cell) return h;
    const lim = y == null || !Number.isFinite(y) ? Infinity : y + STEP;
    const solidOnly = lim === Infinity;
    for (let j = 0; j < cell.length; j++) {
      const c = list[cell[j]];
      if (x < c.min.x || x > c.max.x || z < c.min.z || z > c.max.z) continue;
      const t = c.max.y;
      if (t <= h || t > lim || (solidOnly && c.over)) continue;
      h = t;
    }
    return h;
  }
  /** does a body of radius r / height hgt standing with feet at y overlap any collider? */
  function blocked(x, y, z, r = 0.6, hgt = 1.8) {
    const a0 = ci(x - r), a1 = ci(x + r), b0 = ci(z - r), b1 = ci(z + r);
    for (let ix = a0; ix <= a1; ix++) for (let iz = b0; iz <= b1; iz++) {
      const cell = cells[ix * N + iz]; if (!cell) continue;
      for (let j = 0; j < cell.length; j++) {
        const c = list[cell[j]];
        if (c.max.y <= y + 0.05 || c.min.y >= y + hgt) continue;
        const cx = x < c.min.x ? c.min.x : x > c.max.x ? c.max.x : x, cz = z < c.min.z ? c.min.z : z > c.max.z ? c.max.z : z;
        if ((cx - x) * (cx - x) + (cz - z) * (cz - z) < r * r) return true;
      }
    }
    return false;
  }
  function inside(x, y, z, e = 0.01) {
    const cell = cells[ci(x) * N + ci(z)]; if (!cell) return false;
    for (let j = 0; j < cell.length; j++) {
      const c = list[cell[j]];
      if (x > c.min.x + e && x < c.max.x - e && y > c.min.y + e && y < c.max.y - e && z > c.min.z + e && z < c.max.z - e) return true;
    }
    return false;
  }
  return { list, add, heightAt, blocked, inside };
}

// ─────────────────────────────────────────────── shaders ───────────────────────────────────────────────
const BUILD_VS = /* glsl */`
#include <common>
#include <fog_pars_vertex>
varying vec3 vN;
varying vec3 vLN;
varying vec3 vL;
varying vec3 vS;
varying vec3 vCol;
varying vec3 vWP;
varying float vSeed;
void main() {
  mat4 im = mat4(1.0);
#ifdef USE_INSTANCING
  im = instanceMatrix;
#endif
  vec3 sc = vec3(length(im[0].xyz), length(im[1].xyz), length(im[2].xyz));
  vS = sc;
  vL = position * sc;
  vLN = normal;
  vec4 wp = modelMatrix * im * vec4(position, 1.0);
  vWP = wp.xyz;
  vN = normalize(mat3(modelMatrix) * (mat3(im) * (normal / (sc * sc))));
  vCol = vec3(1.0);
#ifdef USE_INSTANCING_COLOR
  vCol = instanceColor;
#endif
  vSeed = fract(sin(dot(im[3].xz, vec2(12.9898, 78.233))) * 43758.5453);
  vec4 mvPosition = viewMatrix * wp;
  gl_Position = projectionMatrix * mvPosition;
#include <fog_vertex>
}`;

// Facades: 4 window styles (glassy / curtain wall / ribbon / dense residential), floor ledges + heavy bands, corner pilasters, cornice,
// lit rooms with ceiling-light gradient, furniture silhouettes, curtains, blinds and TV flicker, reflective unlit glass (fresnel sky),
// shopfronts with awnings, street-level neon bounce, contact AO, grime streaks, roof gravel + parapet rim + helipads, low haze.
// Ruins: soot, cracks, empty window holes, burning rooms with soot plumes above, exposed slab edges, fire light from NL_FIRES sources.
const BUILD_FS = /* glsl */`
#include <common>
#include <fog_pars_fragment>
uniform float uTime;
uniform vec3 uSunDir;
uniform vec3 uSunCol;
uniform vec3 uSkyCol;
uniform vec3 uGndCol;
uniform vec3 uWinA;
uniform vec3 uWinB;
uniform vec3 uShop;
uniform vec3 uBounce;
uniform vec3 uHaze;
uniform float uHazeK;
uniform float uLit;
uniform float uRuin;
uniform float uFlash;
uniform vec2 uCell;
#if NL_FIRES > 0
uniform vec4 uFire[NL_FIRES];
uniform vec3 uFireCol;
#endif
varying vec3 vN;
varying vec3 vLN;
varying vec3 vL;
varying vec3 vS;
varying vec3 vCol;
varying vec3 vWP;
varying float vSeed;
float nlH(vec3 p) { p = fract(p * 0.1031); p += dot(p, p.yzx + 33.33); return fract((p.x + p.y) * p.z); }
float nlN(vec2 p) {
  vec2 i = floor(p); vec2 f = fract(p); f = f * f * (3.0 - 2.0 * f);
  float a = nlH(vec3(i, 1.7)); float b = nlH(vec3(i + vec2(1.0, 0.0), 1.7));
  float c = nlH(vec3(i + vec2(0.0, 1.0), 1.7)); float d = nlH(vec3(i + vec2(1.0, 1.0), 1.7));
  return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
}
void main() {
  vec3 n = normalize(vN);
  vec3 toCam = cameraPosition - vWP;
  float dist = length(toCam);
  vec3 V = toCam / max(dist, 1e-3);
  vec3 amb = mix(uGndCol, uSkyCol, n.y * 0.5 + 0.5);
  vec3 lit = amb * (1.0 + uFlash * 2.5) + uSunCol * max(dot(n, uSunDir), 0.0);
  vec3 base = vCol;
  float ruin = step(0.5, uRuin);
  float style = floor(fract(vSeed * 7.31) * 4.0);
  if (ruin > 0.5) style = mod(style, 2.0) * 3.0;
  if (ruin > 0.5) {
    float soot = nlH(floor(vL * 0.45) + vSeed * 13.0) * 0.3 + smoothstep(vS.y * 0.35, vS.y, vL.y) * 0.45;
    base *= 1.0 - soot;
  }
  // facade coordinates (computed for every fragment so derivatives stay well defined)
  bool xFace = abs(vLN.x) > 0.5;
  float fw = xFace ? vS.z : vS.x;
  float u = (xFace ? vL.z : vL.x) + fw * 0.5;
  float faceId = xFace ? (vLN.x > 0.0 ? 1.0 : 2.0) : (vLN.z > 0.0 ? 3.0 : 4.0);
  float cellW = uCell.x * (style == 1.0 ? 1.45 : style == 3.0 ? 0.78 : 1.0);
  float cols = max(1.0, floor(fw / cellW));
  float cu = u / fw * cols;
  float vy = vL.y - 3.6;
  float cv = vy / uCell.y;
  float aa = max(fwidth(cu), fwidth(cv));
  float farK = smoothstep(0.3, 0.9, aa);
  vec3 col;
  vec3 emi = vec3(0.0);
  float ao = 1.0 - 0.5 * exp(-max(vL.y, 0.0) * 0.6);
  if (abs(vLN.y) > 0.5) {
    vec2 rp = vL.xz;
    float ed = min(vS.x * 0.5 - abs(rp.x), vS.z * 0.5 - abs(rp.y));
#ifdef NL_LOW
    float grav = 0.26;
#else
    float grav = nlN(rp * 2.3) * 0.22 + nlN(rp * 0.37 + vSeed * 20.0) * 0.3;
#endif
    float seam = max(step(0.96, fract(rp.x * 0.25)), step(0.96, fract(rp.y * 0.25)));
    vec3 rc = base * 0.42 * (0.78 + grav) * (1.0 - 0.25 * seam);
    float par = 1.0 - smoothstep(0.32, 0.42, ed);
    rc *= 0.62 + 0.38 * smoothstep(0.4, 2.6, ed);
    rc = mix(rc, base * 1.05, par);
    col = rc * lit;
    if (ruin < 0.5 && vS.y > 50.0 && fract(vSeed * 3.7) > 0.5 && min(vS.x, vS.z) > 9.0) {
      float r = length(rp);
      float ring = 1.0 - smoothstep(0.1, 0.18, abs(r - 3.6));
      vec2 ap = abs(rp);
      float H = step(ap.y, 1.6) * max(step(1.0, ap.x) * step(ap.x, 1.35), step(ap.x, 1.35) * step(ap.y, 0.17));
      col = mix(col, vec3(0.62, 0.6, 0.5) * lit, max(ring, H) * 0.85);
      emi += vec3(1.0, 0.62, 0.25) * 1.2 * step(0.9, fract(atan(rp.y, rp.x) * 1.909 + 0.05)) * (1.0 - smoothstep(0.12, 0.22, abs(r - 4.4)));
    }
  } else {
    float ci = floor(cu);
    float ri = floor(cv);
    float fu = fract(cu);
    float fv = fract(cv);
    float e = min(aa * 1.5, 0.2);
    vec4 wr = style == 1.0 ? vec4(0.03, 0.97, 0.05, 0.95) : style == 2.0 ? vec4(-0.1, 1.1, 0.3, 0.8) : style == 3.0 ? vec4(0.2, 0.8, 0.25, 0.76) : vec4(0.14, 0.86, 0.22, 0.82);
    float wx = smoothstep(wr.x, wr.x + e, fu) * (1.0 - smoothstep(wr.y - e, wr.y, fu));
    float wy = smoothstep(wr.z, wr.z + e, fv) * (1.0 - smoothstep(wr.w - e, wr.w, fv));
    float edgeU = min(u, fw - u);
    float corner = smoothstep(0.55, 0.65, edgeU);
    float topLim = vS.y - 1.6;
    float inRange = step(0.0, vy) * step(vL.y, topLim) * corner;
    float K = 3.0 + floor(fract(vSeed * 13.7) * 4.0);
    float band = (1.0 - step(0.5, mod(ri, K))) * (1.0 - smoothstep(0.15, 0.15 + e, fv)) * step(0.0, vy) * step(vL.y, topLim);
    float cornice = smoothstep(topLim + 0.35, topLim + 0.45, vL.y) * (1.0 - smoothstep(vS.y - 0.4, vS.y - 0.3, vL.y));
    float plinth = (1.0 - step(0.25, vL.y)) + step(3.45, vL.y) * (1.0 - step(3.75, vL.y));
    float glassy = 1.0 - step(0.5, abs(style - 1.0) * abs(style - 2.0));
    float sill = (1.0 - glassy) * wx * inRange * (1.0 - smoothstep(0.0, 0.04 + e, abs(fv - wr.z + 0.035)));
    float win = wx * wy * inRange * (1.0 - band);
    float mull = glassy * (1.0 - smoothstep(0.012, 0.012 + e, min(fu, 1.0 - fu))) * inRange * (1.0 - band);
    float hole = 0.0;
    // lit room or reflective glass
    float h = nlH(vec3(ci + faceId * 37.0, ri, vSeed * 91.0));
    float onW = step(1.0 - uLit, h);
    float tt = floor(uTime * 0.05 + h * 17.0);
    float tog = step(0.975, nlH(vec3(ci * 1.7 + faceId, ri * 1.3, tt + vSeed * 7.0)));
    onW = abs(onW - tog);
    float h2 = nlH(vec3(ri, ci, faceId + vSeed * 53.0));
    float h3 = nlH(vec3(ci * 3.1, ri * 1.7, vSeed * 17.0 + faceId));
    vec3 wc = mix(uWinA, uWinB, step(0.74, h2)) * (0.5 + 0.7 * h2);
    float wv = clamp((fv - wr.z) / (wr.w - wr.z), 0.0, 1.0);
    float wu = clamp((fu - wr.x) / (wr.y - wr.x), 0.0, 1.0);
    float room = 0.55 + 0.6 * wv * wv;
#ifndef NL_LOW
    room *= 1.0 - 0.6 * (1.0 - step(0.26 + 0.1 * h3, wv)) * step(0.45, h3) * step(fract(wu * 2.0 + h3), 0.6);
    room *= 1.0 - 0.65 * step(0.62, h3) * (1.0 - step(0.2, wu) * step(wu, 0.8));
    room *= 1.0 - 0.3 * step(0.3, h3) * step(h3, 0.45) * step(0.5, fract(wv * 8.0));
#endif
    if (h3 > 0.94 && ruin < 0.5) wc = vec3(0.25, 0.45, 1.0) * (0.55 + 0.45 * sin(uTime * 7.0 + h * 40.0) * sin(uTime * 2.3 + h * 9.0));
    if (ruin > 0.5) {
      wc *= 0.65 + 0.45 * sin(uTime * (5.0 + h * 6.0) + h * 30.0);
      room = 0.7 + 0.5 * (1.0 - wv);
      hole = step(0.8, nlH(vec3(ci * 0.7 + faceId, ri * 2.3, vSeed * 5.0))) * inRange;
    }
    win = mix(win, 0.42 * inRange, farK);
    onW = mix(onW, uLit, farK);
    room = mix(room, 0.85, farK);
    vec3 R = reflect(-V, n);
    float fres = pow(1.0 - max(dot(V, n), 0.0), 3.0);
    vec3 skyR = mix(uGndCol * 1.2 + uBounce * 0.35, uSkyCol * 1.35, smoothstep(-0.25, 0.55, R.y));
    vec3 glass = mix(base * 0.07 + vec3(0.006, 0.008, 0.014), skyR, (0.22 + 0.6 * fres) * (style == 1.0 ? 1.25 : 1.0) * (1.0 - ruin * 0.85));
#ifdef NL_LOW
    float grime = 0.96;
#else
    float grime = 0.82 + 0.28 * nlN(vec2(u * 1.1, vL.y * 0.07) + vSeed * 40.0) + 0.08 * nlN(vec2(u, vL.y) * 0.9);
#endif
    vec3 wall = base * lit * ao * grime * (0.93 + 0.07 * glassy * step(0.5, fract(cu)));
    wall = mix(wall, base * 1.3 * lit * ao, max(max(band, cornice), plinth) * 0.85);
    wall *= 1.0 + 0.12 * (1.0 - corner);
    wall = mix(wall, base * 1.45 * lit, sill);
    // fake bevel: bright lip on top of bands, shadow just under the cornice/bands
    float under = (1.0 - smoothstep(0.0, 0.08, fv - 0.15)) * step(0.15, fv) * (1.0 - step(0.5, mod(ri, K))) * step(0.0, vy);
    wall *= 1.0 - 0.35 * under;
#ifndef NL_LOW
    if (ruin > 0.5) {
      float crack = 1.0 - smoothstep(0.0, 0.025, abs(nlN(vec2(u * 0.55, vL.y * 0.55) + vSeed * 9.0) - 0.5));
      wall *= 1.0 - 0.55 * crack * step(nlN(vec2(u, vL.y) * 0.12 + vSeed), 0.55);
      float hb = nlH(vec3(ci + faceId * 37.0, ri - 1.0, vSeed * 91.0));
      float burnBelow = step(1.0 - uLit * 1.6, hb) * step(1.0, ri);
      float plume = burnBelow * max(0.0, 1.0 - abs(fu - 0.5) * (1.6 + fv * 1.5)) * (1.0 - fv * 0.6);
      wall *= 1.0 - 0.75 * plume;
      wall = mix(wall, base * 1.4 * lit, (1.0 - smoothstep(0.06, 0.06 + e, fv)) * step(0.0, vy) * step(vL.y, topLim));
      // plaster blown off in patches → brick courses (running bond 0.62 × 0.3 m); rain/soot streaks run down the walls
      float bFar = smoothstep(0.15, 0.5, fwidth(vL.y / 0.3));
      float pl = smoothstep(0.5, 0.58, nlN(vec2(u * 0.33, vL.y * 0.28) + vSeed * 17.0) * 0.8 + nlN(vec2(u, vL.y) * 1.3) * 0.25);
      float row = floor(vL.y / 0.3);
      float bu = (u + mod(row, 2.0) * 0.31) / 0.62;
      vec2 bq = vec2(fract(bu), fract(vL.y / 0.3));
      float mort = 1.0 - smoothstep(0.03, 0.09, min(min(bq.x, 1.0 - bq.x) * 2.07, min(bq.y, 1.0 - bq.y)));
      vec3 brick = vec3(0.36, 0.16, 0.1) * (0.6 + 0.6 * nlH(vec3(floor(bu), row, vSeed * 7.0)));
      vec3 bc2 = mix(brick, vec3(0.17, 0.15, 0.13), mort * (1.0 - bFar));
      wall = mix(wall, bc2 * lit * ao * (0.55 + 0.45 * grime), pl * (0.4 + 0.6 * (1.0 - bFar)));
      wall *= 1.0 - 0.3 * smoothstep(0.55, 0.9, nlN(vec2(u * 2.4, vL.y * 0.06 + vSeed * 5.0)));
    }
#endif
    vec3 frame = base * 0.3 * lit;
    col = mix(wall, glass, win);
    col = mix(col, frame, mull);
    col = mix(col, vec3(0.004), hole * wx * wy * (1.0 - farK));
    emi = wc * room * win * onW * (1.0 - mull) * (1.0 - hole);
    if (ruin < 0.5 && vL.y < 3.6) {
      float su = fract(u / 4.0);
      float sid = floor(u / 4.0);
      float sh = nlH(vec3(sid, faceId, vSeed * 3.0));
      vec3 hue = 0.5 + 0.5 * cos(6.2831 * (sh * 1.7 + vec3(0.0, 0.33, 0.67)));
      float open = step(0.28, sh) * corner;
      float shop = smoothstep(0.06, 0.1, su) * (1.0 - smoothstep(0.9, 0.94, su)) * step(0.45, vL.y) * step(vL.y, 2.95);
      float sv = clamp((vL.y - 0.45) / 2.5, 0.0, 1.0);
      float shelf = step(0.5, fract(vL.y * 1.6)) * 0.25;
      col = mix(col, base * 0.1, shop);
#ifdef NL_LOW
      const float shopK = 0.55; // no tone-mapping / post on 'low': keep the shop glass from clipping to white
#else
      const float shopK = 1.0;
#endif
      emi += uShop * mix(vec3(1.0), hue, 0.6) * shop * open * (0.3 + 0.55 * sv - shelf * 0.5) * (0.55 + 0.6 * sh) * shopK;
      float door = step(abs(su - 0.5), 0.09) * step(vL.y, 2.3) * step(0.62, sh);
      emi *= 1.0 - door * 0.5;
      float aw = step(3.0, vL.y) * step(vL.y, 3.42) * step(0.04, su) * step(su, 0.96) * open;
      float stripe = step(0.5, fract(u * 1.4));
      col = mix(col, hue * (0.18 + 0.12 * stripe) * (lit + 0.4), aw);
      emi += hue * aw * 0.1 * (1.0 + stripe);
    }
    // light bounced off the street (neon / fires) onto the lower floors
    vec3 bc = 0.5 + 0.5 * cos(6.2831 * (vSeed * 3.0 + vec3(0.0, 0.33, 0.67)));
    col += base * mix(uBounce, bc * length(uBounce), 0.45 * (1.0 - ruin)) * exp(-max(vL.y, 0.0) * 0.14) * 2.2 * (1.0 + ruin * 0.35 * sin(uTime * 7.0 + vSeed * 30.0));
  }
#if NL_FIRES > 0
  float fl = 0.0;
  for (int i = 0; i < NL_FIRES; i++) {
    vec3 d = uFire[i].xyz - vWP;
    float dd = dot(d, d);
    fl += uFire[i].w / (1.0 + dd * 0.025) * (0.25 + 0.75 * max(dot(n, d * inversesqrt(max(dd, 1e-4))), 0.0)) * (0.82 + 0.18 * sin(uTime * 9.0 + float(i) * 2.3));
  }
  col += base * uFireCol * fl;
#endif
  vec3 outc = col + emi;
  float hz = (1.0 - exp(-dist * uHazeK)) * exp(-max(vWP.y, 0.0) * 0.04);
  outc = mix(outc, uHaze, hz * 0.75);
  gl_FragColor = vec4(outc, 1.0);
#include <tonemapping_fragment>
#include <colorspace_fragment>
#include <fog_fragment>
}`;

const SKY_VS = /* glsl */`
varying vec3 vDir;
void main() {
  vDir = position;
  vec4 p = projectionMatrix * vec4(mat3(viewMatrix) * position, 1.0);
  gl_Position = p;
  gl_Position.z = p.w * 0.99999;
}`;
const SKY_FS = /* glsl */`
uniform float uTime;
uniform vec3 uTop;
uniform vec3 uMid;
uniform vec3 uHor;
uniform vec3 uMoonDir;
uniform vec3 uMoonCol;
uniform float uStars;
uniform float uSmoke;
uniform vec3 uSmokeCol;
uniform vec3 uGlow;
uniform float uFlash;
varying vec3 vDir;
float sh31(vec3 p) { p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float sn3(vec3 x) {
  vec3 i = floor(x); vec3 f = fract(x); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(sh31(i), sh31(i + vec3(1.0, 0.0, 0.0)), f.x), mix(sh31(i + vec3(0.0, 1.0, 0.0)), sh31(i + vec3(1.0, 1.0, 0.0)), f.x), f.y),
             mix(mix(sh31(i + vec3(0.0, 0.0, 1.0)), sh31(i + vec3(1.0, 0.0, 1.0)), f.x), mix(sh31(i + vec3(0.0, 1.0, 1.0)), sh31(i + vec3(1.0, 1.0, 1.0)), f.x), f.y), f.z);
}
void main() {
  vec3 d = normalize(vDir);
  float y = d.y;
  vec3 c = mix(uHor, uMid, smoothstep(-0.02, 0.28, y));
  c = mix(c, uTop, smoothstep(0.28, 0.95, y));
  c = mix(c, uHor * 0.35, smoothstep(0.0, -0.35, y));
  c += uGlow * (exp(-abs(y - 0.01) * 14.0) * 0.8 + exp(-abs(y) * 4.0) * 0.25);
  vec3 sd = d * 150.0;
  vec3 cell = floor(sd);
  float s = sh31(cell);
  float star = step(0.986, s) * smoothstep(0.32, 0.0, length(fract(sd) - 0.5)) * smoothstep(0.08, 0.35, y);
  c += vec3(0.9, 0.95, 1.0) * star * uStars * (0.55 + 0.45 * sin(uTime * 1.7 + s * 60.0));
  float md = max(dot(d, uMoonDir), 0.0);
  c += uMoonCol * (smoothstep(0.99935, 0.99965, md) * 1.6 + pow(md, 90.0) * 0.35 + pow(md, 8.0) * 0.06);
  if (uSmoke > 0.0) {
    vec3 q = d * 3.0 + vec3(uTime * 0.012, 0.0, uTime * 0.008);
    float f = sn3(q) * 0.5 + sn3(q * 2.1 + 3.7) * 0.3;
#ifndef NL_LOW
    f += sn3(q * 4.3 + 7.1) * 0.2;
#endif
    float band = smoothstep(-0.05, 0.12, y) * (1.0 - smoothstep(0.55, 0.95, y));
    c = mix(c, uSmokeCol * (0.6 + 0.8 * f), smoothstep(0.42, 0.78, f) * band * uSmoke);
  }
  c += vec3(0.55, 0.5, 0.75) * uFlash * smoothstep(-0.1, 0.6, y) * (0.6 + 0.4 * sn3(d * 4.0));
  gl_FragColor = vec4(c, 1.0);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}`;

const WATER_VS = /* glsl */`
#include <common>
#include <fog_pars_vertex>
varying vec3 vWP;
void main() {
  vec4 wp = modelMatrix * vec4(position, 1.0);
  vWP = wp.xyz;
  vec4 mvPosition = viewMatrix * wp;
  gl_Position = projectionMatrix * mvPosition;
#include <fog_vertex>
}`;
const WATER_FS = /* glsl */`
#include <common>
#include <fog_pars_fragment>
uniform float uTime;
uniform vec3 uDeep;
uniform vec3 uSky;
uniform vec3 uGlint;
varying vec3 vWP;
float wh2(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float wn2(vec2 p) {
  vec2 i = floor(p); vec2 f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(wh2(i), wh2(i + vec2(1.0, 0.0)), f.x), mix(wh2(i + vec2(0.0, 1.0)), wh2(i + vec2(1.0, 1.0)), f.x), f.y);
}
void main() {
  vec2 p = vWP.xz;
  float w = wn2(p * 0.22 + vec2(uTime * 0.15, uTime * 0.1)) * 0.6 + wn2(p * 0.8 - vec2(uTime * 0.3, -uTime * 0.22)) * 0.4;
  vec3 V = normalize(cameraPosition - vWP);
  float fres = pow(1.0 - clamp(V.y, 0.0, 1.0), 3.0);
  vec3 c = mix(uDeep, uSky, 0.15 + 0.65 * fres);
  c += uGlint * smoothstep(0.7, 0.95, w) * (0.35 + fres);
  gl_FragColor = vec4(c, 0.93);
#include <tonemapping_fragment>
#include <colorspace_fragment>
#include <fog_fragment>
}`;

const PART_VS = /* glsl */`
#include <common>
#include <fog_pars_vertex>
attribute vec4 aSeed;
uniform float uTime;
uniform float uRise;
uniform float uSize;
uniform float uScale;
uniform vec2 uWind;
varying float vT;
varying float vS;
void main() {
  float life = aSeed.y;
  vec3 p = position;
#ifdef NL_FALL
  float t = 0.5;
  p.y = 1.0 + mod(position.y - uTime * uRise * (0.6 + aSeed.x), 46.0);
  p.x += sin(uTime * 0.4 + aSeed.x * 40.0) * aSeed.w + uWind.x * uTime * 0.2;
  p.z += cos(uTime * 0.3 + aSeed.x * 23.0) * aSeed.w;
  p.x = mod(p.x + 130.0, 260.0) - 130.0;
#else
  float t = mod(uTime + aSeed.x * life, life) / life;
  float a = aSeed.x * 6.2831;
  p.x += sin(a + uTime * 0.7) * aSeed.w * t + uWind.x * t * t * life;
  p.z += cos(a * 1.3 + uTime * 0.5) * aSeed.w * t + uWind.y * t * t * life;
  p.y += uRise * life * t;
#endif
  vT = t;
  vS = aSeed.x;
  vec4 mvPosition = modelViewMatrix * vec4(p, 1.0);
  gl_Position = projectionMatrix * mvPosition;
#ifdef NL_FIRE
  float sz = aSeed.z * uSize * (1.0 - 0.75 * t);
#else
  float sz = aSeed.z * uSize * (0.35 + 1.65 * t);
#endif
  gl_PointSize = clamp(sz * uScale / max(-mvPosition.z, 0.5), 0.0, 256.0);
#include <fog_vertex>
}`;
const PART_FS = /* glsl */`
#include <common>
#include <fog_pars_fragment>
uniform vec3 uColA;
uniform vec3 uColB;
uniform float uAlpha;
varying float vT;
varying float vS;
void main() {
  vec2 d = gl_PointCoord - 0.5;
  float r = length(d);
  if (r > 0.5) discard;
  float soft = smoothstep(0.5, 0.0, r);
  float fade = smoothstep(0.0, 0.12, vT) * (1.0 - smoothstep(0.55, 1.0, vT));
  vec3 c = mix(uColA, uColB, vT);
#ifdef NL_FIRE
  c *= 1.0 + soft * 1.5;
#endif
  gl_FragColor = vec4(c, soft * fade * uAlpha);
#include <fog_fragment>
}`;

const SIGN_VS = /* glsl */`
#include <common>
#include <fog_pars_vertex>
attribute vec3 aCol;
attribute float aSeed;
varying vec2 vUv;
varying vec3 vCol;
varying float vSeed;
void main() {
  vUv = uv;
  vCol = aCol;
  vSeed = aSeed;
  vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
  gl_Position = projectionMatrix * mvPosition;
#include <fog_vertex>
}`;
const SIGN_FS = /* glsl */`
#include <common>
#include <fog_pars_fragment>
uniform sampler2D uMap;
uniform float uHasMap;
uniform float uTime;
uniform float uFlicker;
varying vec2 vUv;
varying vec3 vCol;
varying float vSeed;
void main() {
  float s = vSeed;
  float ft = floor(uTime * (2.5 + s * 6.0));
  float n = fract(sin(ft * 12.9898 + s * 78.233) * 43758.5453);
  float flick = (s > 1.0 - uFlicker && n > 0.78) ? 0.12 : 1.0;
  flick *= 0.93 + 0.07 * sin(uTime * 31.0 + s * 40.0);
  vec4 tx = uHasMap > 0.5 ? texture2D(uMap, vUv) : vec4(1.0);
  float a = uHasMap > 0.5 ? tx.a : 1.0;
  if (a < 0.04) discard;
  gl_FragColor = vec4(vCol * tx.rgb * flick * 1.7, a);
#include <fog_fragment>
}`;

const HOLO_VS = /* glsl */`
#include <common>
#include <fog_pars_vertex>
varying vec2 vUv;
void main() {
  vUv = uv;
  vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
  gl_Position = projectionMatrix * mvPosition;
#include <fog_vertex>
}`;
const HOLO_FS = /* glsl */`
#include <common>
#include <fog_pars_fragment>
uniform float uTime;
varying vec2 vUv;
void main() {
  vec2 uv = vUv;
  float scan = 0.85 + 0.15 * sin(uv.y * 240.0 + uTime * 6.0);
  float t = uTime * 0.25;
  vec3 a = 0.5 + 0.5 * cos(6.2831 * (vec3(0.0, 0.33, 0.67) + t + uv.x * 0.6));
  vec2 c = uv - 0.5;
  c.x *= 2.0;
  float ring = smoothstep(0.025, 0.0, abs(length(c) - 0.28 - 0.04 * sin(uTime * 2.0)));
  float star = smoothstep(0.06, 0.0, abs(c.y) * (1.0 + 4.0 * abs(c.x))) * step(length(c), 0.22);
  float bars = step(0.5, fract(uv.x * 12.0 - uTime * 0.8)) * step(uv.y, 0.1);
  float glitch = step(0.96, fract(sin(floor(uTime * 8.0) * 91.7) * 437.5));
  vec3 col = a * (0.3 + ring * 1.6 + star * 1.2 + bars * 0.9) * scan;
  col *= 1.0 - glitch * 0.6;
  float edge = min(step(uv.x, 0.012) + step(0.988, uv.x) + step(uv.y, 0.02) + step(0.98, uv.y), 1.0);
  col += vec3(0.4, 0.9, 1.0) * edge;
  gl_FragColor = vec4(col * 1.4, 0.9);
#include <fog_fragment>
}`;

// tall smoke columns over the ruins ('high'): open instanced cylinders, scrolling 3D value noise, soft view-facing edges,
// fire-lit base. One draw call for all columns.
const PLUME_VS = /* glsl */`
#include <common>
#include <fog_pars_vertex>
varying vec3 vWP;
varying vec3 vNW;
varying float vH;
varying float vSeed;
void main() {
  mat4 im = mat4(1.0);
#ifdef USE_INSTANCING
  im = instanceMatrix;
#endif
  vec4 wp = modelMatrix * im * vec4(position, 1.0);
  vWP = wp.xyz;
  vNW = normalize(mat3(modelMatrix) * mat3(im) * normal);
  vH = uv.y;
  vSeed = fract(sin(dot(im[3].xz, vec2(12.9898, 78.233))) * 43758.5453);
  vec4 mvPosition = viewMatrix * wp;
  gl_Position = projectionMatrix * mvPosition;
#include <fog_vertex>
}`;
const PLUME_FS = /* glsl */`
#include <common>
#include <fog_pars_fragment>
uniform float uTime;
uniform vec3 uCol;
uniform vec3 uFire;
varying vec3 vWP;
varying vec3 vNW;
varying float vH;
varying float vSeed;
float pH(vec3 p) { p = fract(p * 0.1031); p += dot(p, p.yzx + 33.33); return fract((p.x + p.y) * p.z); }
float pN(vec3 p) {
  vec3 i = floor(p); vec3 f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(pH(i), pH(i + vec3(1.0, 0.0, 0.0)), f.x), mix(pH(i + vec3(0.0, 1.0, 0.0)), pH(i + vec3(1.0, 1.0, 0.0)), f.x), f.y),
             mix(mix(pH(i + vec3(0.0, 0.0, 1.0)), pH(i + vec3(1.0, 0.0, 1.0)), f.x), mix(pH(i + vec3(0.0, 1.0, 1.0)), pH(i + vec3(1.0, 1.0, 1.0)), f.x), f.y), f.z);
}
void main() {
  vec3 V = normalize(cameraPosition - vWP);
  float facing = abs(dot(normalize(vNW), V));
  vec3 q = vec3(vWP.x * 0.11, vWP.y * 0.07 - uTime * (0.22 + 0.1 * vSeed), vWP.z * 0.11) + vSeed * 31.0;
  float n = pN(q) * 0.55 + pN(q * 2.3 + 7.0) * 0.3 + pN(q * 5.1 + 3.0) * 0.15;
  float a = smoothstep(0.3, 0.72, n) * pow(facing, 1.6) * smoothstep(0.0, 0.1, vH) * (1.0 - smoothstep(0.55, 1.0, vH));
  vec3 c = uCol * (0.7 + 0.8 * n) + uFire * exp(-vH * 7.0) * (0.75 + 0.25 * sin(uTime * 5.0 + vSeed * 20.0));
  gl_FragColor = vec4(c, a * 0.8);
#include <tonemapping_fragment>
#include <colorspace_fragment>
#include <fog_fragment>
}`;
/** additive materials: fog must fade the light to black instead of adding the fog colour */
function fogToBlack(mat) {
  mat.onBeforeCompile = (sh) => {
    sh.fragmentShader = sh.fragmentShader.replace('#include <fog_fragment>', `#ifdef USE_FOG
  #ifdef FOG_EXP2
    float nlFf = 1.0 - exp(-fogDensity * fogDensity * vFogDepth * vFogDepth);
  #else
    float nlFf = smoothstep(fogNear, fogFar, vFogDepth);
  #endif
  gl_FragColor.rgb *= 1.0 - nlFf;
#endif`);
  };
  mat.customProgramCacheKey = () => 'nlAddFog';
  return mat;
}
function fogU() { return THREE.UniformsUtils.clone(THREE.UniformsLib.fog); }
const v3 = (a) => new THREE.Vector3(a[0], a[1], a[2]);

// ─────────────────────────────────────────────── kit ───────────────────────────────────────────────
function makeKit(id, quality, seed, half, terrain) {
  const k = {
    id, q: quality, rnd: mulberry(seed), T: { value: 0 }, half, terrain,
    shadows: quality === 'high', low: quality === 'low',
    st: new Geo(), gl: new Geo(), ad: new Geo(), wat: new Geo(),
    blds: [], rects: [], waterRects: [], pois: [], ups: [], mats: [], landmarks: [], minGround: -1.2,
    signs: { p: [], uv: [], c: [], s: [], i: [], vc: 0 }, emit: { smoke: [], fire: [], steam: [] }, lights: [],
  };
  k.world = makeWorld(half, terrain);
  k.Q = (l, m, h) => (quality === 'low' ? l : quality === 'medium' ? m : h);
  // decorative randomness has its own stream so props never shift the gameplay layout (buildings, routes, POIs)
  k.dr = mulberry(seed ^ 0x5bd1e995);
  k.d = (a, b) => a + (b - a) * k.dr();
  k.dpick = (arr) => arr[Math.floor(k.dr() * arr.length) % arr.length];
  // template choice for small props: full detail only on 'high' (phones keep today's triangle budget)
  k.cy = quality === 'high' ? 'cyl' : 'cyl6'; k.sp = quality === 'high' ? 'sph' : 'sph0';
  k.r = (a, b) => a + (b - a) * k.rnd();
  k.ri = (a, b) => Math.floor(k.r(a, b + 1));
  k.pick = (arr) => arr[Math.floor(k.rnd() * arr.length) % arr.length];
  k.scene = new THREE.Scene();
  k.scene.name = 'explore_' + id;
  return k;
}

/** visible box + collider (min/max) */
function solid(k, x0, y0, z0, x1, y1, z1, col, over = false) {
  k.st.mm(x0, y0, z0, x1, y1, z1, col);
  return k.world.add(x0, y0, z0, x1, y1, z1, over);
}
/** building instance (window shader) + collider; base at y0 */
function bld(k, x0, z0, x1, z1, h, col, y0 = 0, rect = true) {
  k.blds.push({ x: (x0 + x1) / 2, y: y0, z: (z0 + z1) / 2, sx: x1 - x0, sy: h, sz: z1 - z0, rx: 0, ry: 0, rz: 0, col });
  k.world.add(x0, y0, z0, x1, y0 + h, z1);
  if (rect) k.rects.push({ x0, z0, x1, z1, h: y0 + h });
  return { x0, z0, x1, z1, h: y0 + h };
}
/** stairs: from (x,z) climbing along dir ('+x','-x','+z','-z'), `width` across, n steps of `rise` × `run`; solid down to `floor` */
function stairs(k, x, z, dir, width, n, rise, run, y0 = 0, col = C('#6b6f78'), floor = null) {
  const fl = floor ?? y0 - 0.2;
  const ax = dir[1] === 'x', sg = dir[0] === '+' ? 1 : -1;
  for (let i = 0; i < n; i++) {
    const top = y0 + rise * (i + 1);
    const a = i * run * sg, b = (i + 1) * run * sg;
    if (ax) solid(k, x + Math.min(a, b), fl, z - width / 2, x + Math.max(a, b), top, z + width / 2, col);
    else solid(k, x - width / 2, fl, z + Math.min(a, b), x + width / 2, top, z + Math.max(a, b), col);
  }
  return { x: ax ? x + n * run * sg : x, z: ax ? z : z + n * run * sg, y: y0 + n * rise };
}
/** walkable ramp (tilted slab visual + stepped thin colliders flagged `over`) from (ax,ay,az) to (bx,by,bz) */
function ramp(k, ax, ay, az, bx, by, bz, w, col, th = 0.6, solidBelow = false) {
  k.st.slab(ax, ay, az, bx, by, bz, w, th, col);
  const L = Math.hypot(bx - ax, bz - az), n = Math.max(2, Math.ceil(L / 0.75));
  const dx = (bx - ax) / L, dz = (bz - az) / L, px = -dz, pz = dx;
  for (let i = 0; i < n; i++) {
    const t0 = i / n, t1 = (i + 1) / n;
    const top = ay + (by - ay) * (by >= ay ? t1 : t0);
    const xa = ax + (bx - ax) * t0, za = az + (bz - az) * t0, xb = ax + (bx - ax) * t1, zb = az + (bz - az) * t1;
    const xs = [xa + px * w / 2, xa - px * w / 2, xb + px * w / 2, xb - px * w / 2], zs = [za + pz * w / 2, za - pz * w / 2, zb + pz * w / 2, zb - pz * w / 2];
    k.world.add(Math.min(...xs), solidBelow ? Math.min(ay, by) - 1 : top - 0.55, Math.min(...zs), Math.max(...xs), top, Math.max(...zs), !solidBelow);
  }
}
/** neon sign quad into the sign buffer. n = facing normal (axis aligned or any horizontal), text slot index */
function signQuad(k, cx, cy, cz, rx, ry, rz, ux, uy, uz, w, h, slot, col, seed) {
  const S = k.signs, base = S.vc, cols = 2, rows = 16;
  const u0 = (slot % cols) / cols, u1 = u0 + 1 / cols, row = Math.floor(slot / cols) % rows;
  const v1 = 1 - row / rows, v0 = 1 - (row + 1) / rows;
  const hw = w / 2, hh = h / 2;
  const P = [[-hw, -hh, u0, v0], [hw, -hh, u1, v0], [hw, hh, u1, v1], [-hw, hh, u0, v1]];
  for (const [a, b, u, v] of P) {
    S.p.push(cx + rx * a + ux * b, cy + ry * a + uy * b, cz + rz * a + uz * b);
    S.uv.push(u, v); S.c.push(col[0], col[1], col[2]); S.s.push(seed);
  }
  S.i.push(base, base + 1, base + 2, base, base + 2, base + 3); S.vc += 4;
}
/** flat sign on a facade facing (nx,nz) */
function facadeSign(k, cx, cy, cz, nx, nz, w, slot, col, seed, backing = true) {
  const h = w / 8 * 1.15;
  const rx = nz, rz = -nx;
  signQuad(k, cx + nx * 0.32, cy, cz + nz * 0.32, rx, 0, rz, 0, 1, 0, w, h, slot, col, seed);
  if (backing) k.st.box(cx + nx * 0.15, cy, cz + nz * 0.15, Math.abs(rx) * (w + 0.4) + Math.abs(nx) * 0.28, h + 0.4, Math.abs(rz) * (w + 0.4) + Math.abs(nz) * 0.28, C('#14121c'));
}
/** vertical blade sign sticking out of a facade (text reads top → bottom), visible from both sides */
function bladeSign(k, cx, cy, cz, nx, nz, len, slot, col, seed) {
  const out = 1.2, ox = cx + nx * out, oz = cz + nz * out;
  const tx = nz, tz = -nx; // facade tangent = blade normal
  for (const sg of [1, -1]) {
    // right = down, up = n_side × right
    const bn = [tx * sg, 0, tz * sg];
    const up = [bn[1] * 0 - bn[2] * -1, bn[2] * 0 - bn[0] * 0, bn[0] * -1 - bn[1] * 0];
    signQuad(k, ox + bn[0] * 0.16, cy, oz + bn[2] * 0.16, 0, -1, 0, up[0], up[1], up[2], len, 1.05, slot, col, seed);
  }
  k.st.box(ox, cy, oz, Math.abs(tx) * 0.26 + Math.abs(nx) * 1.5, len + 0.3, Math.abs(tz) * 0.26 + Math.abs(nz) * 1.5, C('#14121c'));
  k.st.box(cx + nx * 0.3, cy + len / 2 - 0.2, cz + nz * 0.3, 0.2 + Math.abs(nx) * 0.6, 0.2, 0.2 + Math.abs(nz) * 0.6, C('#2a2a30'));
}

function signAtlas(texts) {
  if (!hasDOM()) return null;
  try {
    const cv = document.createElement('canvas'); cv.width = 1024; cv.height = 1024;
    const g = cv.getContext && cv.getContext('2d'); if (!g) return null;
    g.clearRect(0, 0, 1024, 1024);
    texts.forEach((t, i) => {
      const x = (i % 2) * 512, y = Math.floor(i / 2) * 64;
      g.save();
      g.shadowColor = '#ffffff'; g.shadowBlur = 8;
      g.strokeStyle = 'rgba(255,255,255,0.92)'; g.lineWidth = 3; g.strokeRect(x + 7, y + 7, 498, 50);
      let fs = 40; g.font = `900 ${fs}px sans-serif`;
      while (g.measureText(t).width > 460 && fs > 14) { fs -= 2; g.font = `900 ${fs}px sans-serif`; }
      g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#ffffff';
      g.fillText(t, x + 256, y + 33);
      g.restore();
    });
    const tex = new THREE.CanvasTexture(cv);
    tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4; tex.generateMipmaps = true;
    return tex;
  } catch (e) { console.warn('[maps_a] sign atlas failed', e); return null; }
}

// particles: list of {x,y,z,life,size,spread}
function particles(k, list, o) {
  if (!list.length) return null;
  const n = list.length, pos = new Float32Array(n * 3), sd = new Float32Array(n * 4);
  list.forEach((p, i) => {
    pos[i * 3] = p.x; pos[i * 3 + 1] = p.y; pos[i * 3 + 2] = p.z;
    sd[i * 4] = k.rnd(); sd[i * 4 + 1] = p.life; sd[i * 4 + 2] = p.size; sd[i * 4 + 3] = p.spread;
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('aSeed', new THREE.BufferAttribute(sd, 4));
  const defines = {};
  if (o.fire) defines.NL_FIRE = 1;
  if (o.fall) defines.NL_FALL = 1;
  const m = new THREE.ShaderMaterial({
    uniforms: { ...fogU(), uTime: k.T, uRise: { value: o.rise ?? 1 }, uSize: { value: o.size ?? 1 }, uScale: k.ptScale,
      uWind: { value: new THREE.Vector2(...(o.wind || [0.3, 0.1])) }, uColA: { value: v3(o.a) }, uColB: { value: v3(o.b) }, uAlpha: { value: o.alpha ?? 0.6 } },
    vertexShader: PART_VS, fragmentShader: PART_FS, defines, fog: true, transparent: true, depthWrite: false,
    blending: o.additive ? THREE.AdditiveBlending : THREE.NormalBlending,
  });
  const pts = new THREE.Points(g, m);
  pts.frustumCulled = false; pts.renderOrder = o.order ?? 5; pts.name = o.name || 'particles';
  k.scene.add(pts);
  return pts;
}

function skyDome(k, u, low) {
  const m = new THREE.ShaderMaterial({
    uniforms: { uTime: k.T, uTop: { value: v3(u.top) }, uMid: { value: v3(u.mid) }, uHor: { value: v3(u.hor) }, uMoonDir: { value: new THREE.Vector3(...u.moonDir).normalize() },
      uMoonCol: { value: v3(u.moonCol) }, uStars: { value: u.stars ?? 1 }, uSmoke: { value: u.smoke ?? 0 }, uSmokeCol: { value: v3(u.smokeCol || [0, 0, 0]) }, uGlow: { value: v3(u.glow || [0, 0, 0]) }, uFlash: k.flash },
    vertexShader: SKY_VS, fragmentShader: SKY_FS, side: THREE.BackSide, depthWrite: false, defines: low ? { NL_LOW: 1 } : {},
  });
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(10, 32, 16), m);
  mesh.frustumCulled = false; mesh.renderOrder = -1000; mesh.name = 'sky';
  k.scene.add(mesh);
  return mesh;
}

function waterMat(k, deep, sky, glint) {
  return new THREE.ShaderMaterial({
    uniforms: { ...fogU(), uTime: k.T, uDeep: { value: v3(deep) }, uSky: { value: v3(sky) }, uGlint: { value: v3(glint) } },
    vertexShader: WATER_VS, fragmentShader: WATER_FS, fog: true, transparent: true, depthWrite: true,
  });
}

function buildingMat(k, o) {
  const nf = o.fires ? o.fires.length : 0;
  const u = {
    ...fogU(), uTime: k.T, uSunDir: { value: new THREE.Vector3(...o.sunDir).normalize() }, uSunCol: { value: v3(o.sunCol) },
    uSkyCol: { value: v3(o.sky) }, uGndCol: { value: v3(o.gnd) }, uWinA: { value: v3(o.winA) }, uWinB: { value: v3(o.winB) },
    uShop: { value: v3(o.shop || [0, 0, 0]) }, uLit: { value: o.lit }, uRuin: { value: o.ruin ? 1 : 0 }, uCell: { value: new THREE.Vector2(3.1, 3.6) },
    uBounce: { value: v3(o.bounce || [0, 0, 0]) }, uHaze: k.hazeCol, uHazeK: k.hazeK, uFlash: k.flash,
  };
  if (nf) { u.uFire = { value: o.fires.map((f) => new THREE.Vector4(f[0], f[1], f[2], f[3])) }; u.uFireCol = { value: v3(o.fireCol || [1, 0.4, 0.1]) }; }
  const defines = { NL_FIRES: nf }; if (k.low) defines.NL_LOW = 1;
  return new THREE.ShaderMaterial({ uniforms: u, defines, vertexShader: BUILD_VS, fragmentShader: BUILD_FS, fog: true });
}

// Metropol street surface (Lambert + injected pattern so it still receives the moon shadow): asphalt grain, tyre wear, lane dashes,
// zebra crossings, the yellow harbour line, wet puddles with fresnel neon/sky reflections; sidewalk pavers with grout + curb band;
// plaza stone rings with brass inlay and a star mosaic. aGR = (u, v, w, d) metres inside the quad, aGT = 0 road, 1 sidewalk, 2 plaza.
const GROUND_FN = /* glsl */`
uniform float uTime;
uniform vec3 uRefA;
uniform vec3 uRefB;
uniform vec3 uRefSky;
varying vec4 vGR;
varying float vGT;
float nlWet = 0.0;
float gH(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float gN(vec2 p) {
  vec2 i = floor(p); vec2 f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(gH(i), gH(i + vec2(1.0, 0.0)), f.x), mix(gH(i + vec2(0.0, 1.0)), gH(i + vec2(1.0, 1.0)), f.x), f.y);
}
void nlGround(vec3 wp, inout vec3 alb, inout vec3 emi) {
  vec2 p = wp.xz;
  vec3 V = normalize(cameraPosition - wp);
  float fw = max(fwidth(p.x), fwidth(p.y));
#ifdef NL_LOW
  float grain = gN(p * 0.9) * 0.9 + 0.1;
#else
  float grain = gN(p * 3.1) * 0.5 + gN(p * 0.9) * 0.3 + gN(p * 0.13) * 0.4;
#endif
  float wet = 0.0;
  if (vGT < 0.5) {
    vec3 c = vec3(0.034, 0.036, 0.044) * (0.72 + 0.45 * grain);
    float sx = abs(mod(p.x + 144.0, 48.0) - 24.0);
    float sz = p.y < 86.0 ? abs(mod(p.y + 144.0, 48.0) - 24.0) : abs(p.y - 100.0);
    float zStreet = step(sx, 4.2) * step(4.2, sz);
    float xStreet = step(sz, 4.2) * step(4.2, sx);
    float aaL = max(fw * 0.7, 0.01);
    // tyre wear along the two lanes (lane centres 2 m off the centre line)
    float wear = zStreet * exp(-pow(sx - 2.0, 2.0) * 2.2) + xStreet * exp(-pow(sz - 2.0, 2.0) * 2.2);
    c *= 1.0 - 0.28 * wear;
    // patched asphalt
    c *= 1.0 - 0.18 * step(0.7, gN(p * 0.21 + 3.0));
    vec3 paint = vec3(0.0);
    float pm = 0.0;
    float dz = zStreet * step(7.8, sz) * (1.0 - smoothstep(0.08, 0.08 + aaL, sx)) * step(fract(p.y / 6.0), 0.5);
    float dx = xStreet * step(7.8, sx) * (1.0 - smoothstep(0.08, 0.08 + aaL, sz)) * step(fract(p.x / 6.0), 0.5);
    float yel = step(86.0, p.y);
    pm = max(dz, dx);
    paint = mix(vec3(0.62, 0.62, 0.55), vec3(0.75, 0.48, 0.05), yel * dx);
    float zeb = step(sx, 3.65) * step(6.2, sz) * step(sz, 7.6) * step(0.18, fract(p.x / 1.1)) * step(fract(p.x / 1.1), 0.82)
              + step(sz, 3.65) * step(6.2, sx) * step(sx, 7.6) * step(0.18, fract(p.y / 1.1)) * step(fract(p.y / 1.1), 0.82);
    float stopL = step(sx, 3.9) * step(7.9, sz) * step(sz, 8.25) * step(0.0, sx - 0.0) + step(sz, 3.9) * step(7.9, sx) * step(sx, 8.25);
    pm = max(pm, max(zeb, stopL) * 0.9);
    paint = mix(paint, vec3(0.6, 0.6, 0.56), max(zeb, stopL));
    float worn = 0.65 + 0.35 * gN(p * 1.7);
    c = mix(c, paint * worn, pm);
    // puddles: gather in the gutters and on worn lanes
    float gut = zStreet * smoothstep(3.0, 4.2, sx) + xStreet * smoothstep(3.0, 4.2, sz);
    wet = smoothstep(0.58, 0.68, gN(p * 0.17) * 0.75 + gN(p * 0.61) * 0.35 + gut * 0.25 + wear * 0.1);
    alb = c;
  } else if (vGT < 1.5) {
    vec2 q = vGR.xy;
    float edge = min(min(q.x, vGR.z - q.x), min(q.y, vGR.w - q.y));
    vec2 t = q / 0.9;
    vec2 tf = fract(t);
    float grout = 1.0 - smoothstep(0.02, 0.02 + fw * 1.6, min(min(tf.x, 1.0 - tf.x), min(tf.y, 1.0 - tf.y)));
    float th = gH(floor(t) + floor(p * 0.01));
    vec3 c = vec3(0.085, 0.087, 0.098) * (0.8 + 0.35 * th) * (0.85 + 0.25 * grain);
    c *= 1.0 - 0.45 * grout;
    float curb = 1.0 - smoothstep(0.32, 0.36, edge);
    c = mix(c, vec3(0.2, 0.2, 0.21) * (0.8 + 0.3 * grain), curb);
    c *= 0.75 + 0.25 * smoothstep(0.0, 0.08, edge);
    wet = smoothstep(0.66, 0.74, gN(p * 0.23) * 0.8 + gN(p * 0.9) * 0.3) * 0.7;
    alb = c;
  } else {
    float r = length(p);
    float ang = atan(p.y, p.x);
    float ringI = floor(r / 1.2);
    float seg = max(6.0, floor(ringI * 5.0));
    float a = ang / 6.2831 * seg + ringI * 0.37;
    float jt = 1.0 - smoothstep(0.03, 0.03 + fw * 1.4 / 1.2, min(fract(r / 1.2), 1.0 - fract(r / 1.2)));
    float js = 1.0 - smoothstep(0.03, 0.08, min(fract(a), 1.0 - fract(a)));
    float th = gH(vec2(ringI, floor(a)));
    vec3 c = mix(vec3(0.075, 0.074, 0.085), vec3(0.125, 0.11, 0.1), step(0.5, mod(ringI, 2.0))) * (0.78 + 0.4 * th) * (0.85 + 0.25 * grain);
    c *= 1.0 - 0.5 * max(jt, js * step(1.0, ringI));
    float brass = (1.0 - smoothstep(0.06, 0.06 + fw * 1.5, abs(mod(r + 2.0, 4.0) - 2.0))) * step(3.0, r);
    c = mix(c, vec3(0.55, 0.38, 0.12), brass);
#ifndef NL_LOW
    // eight inlaid light spokes from the obelisk to the bollard ring (dark glass channel + faint cyan glow, pulsing outwards)
    float a8 = fract(ang / 6.2831 * 8.0 + 0.5);
    float spD = min(a8, 1.0 - a8) * 0.7854 * r;
    float spoke = (1.0 - smoothstep(0.05, 0.05 + fw * 1.5, spD)) * smoothstep(5.6, 6.2, r) * (1.0 - smoothstep(15.2, 15.8, r));
    c = mix(c, vec3(0.03, 0.07, 0.1), spoke);
    emi += vec3(0.25, 0.95, 1.4) * spoke * (0.13 + 0.28 * pow(0.5 + 0.5 * sin(r * 0.9 - uTime * 2.2), 6.0));
#endif
    float star = step(r, 3.6) * step(abs(sin(ang * 4.0)) * r, 0.9 + 0.8 * step(r, 1.0));
    c = mix(c, vec3(0.05, 0.16, 0.24), star * step(r, 3.4) * 0.9);
    emi += vec3(0.2, 0.9, 1.4) * 0.35 * star * (1.0 - smoothstep(3.1, 3.4, r)) * step(2.9, r);
    wet = smoothstep(0.6, 0.72, gN(p * 0.3) * 0.8 + gN(p) * 0.3 + jt * 0.15) * 0.8;
    alb = c;
  }
  nlWet = wet;
#ifndef NL_LOW
  alb *= 1.0 - 0.45 * wet;
#else
  alb *= 1.0 - 0.3 * wet;
#endif
}
// wet sheen: fake reflections of sky + neon, bent by the (normal-mapped) shading normal; puddles are mirror-flat
vec3 nlGroundRefl(vec3 wp, vec3 nW) {
#ifndef NL_LOW
  vec2 p = wp.xz;
  vec3 V = normalize(cameraPosition - wp);
  vec3 N = normalize(mix(nW, vec3(0.0, 1.0, 0.0), smoothstep(0.3, 0.9, nlWet)));
  float fres = pow(1.0 - clamp(dot(V, N), 0.0, 1.0), 4.0);
  vec3 Rd = reflect(-V, N);
  float az = atan(Rd.z, Rd.x);
  float streak = pow(gN(vec2(az * 9.0 + p.x * 0.02, p.y * 0.02)), 3.0) * 2.2;
  vec3 refl = mix(uRefSky, mix(uRefA, uRefB, gN(vec2(az * 5.0, 2.0))), streak * smoothstep(0.55, 0.05, Rd.y));
  float ripple = 0.85 + 0.15 * sin(gN(p * 4.0 + uTime * 0.6) * 6.2831);
  return refl * (0.05 + 0.95 * fres) * (0.12 + 0.88 * nlWet) * ripple * 0.6;
#else
  return vec3(0.0);
#endif
}`;

function groundMat(k) {
  const m = new THREE.MeshLambertMaterial({ color: 0xffffff, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 });
  const low = k.low;
  // 'high': procedural asphalt relief (textures.js) under the painted pattern → grain catches the moon, puddles stay flat
  if (k.q === 'high') { const gm = getGroundMaps('asphalt', { quality: 'high' }); if (gm) { m.normalMap = gm.normalMap; m.normalScale.set(0.85, 0.85); } }
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uTime = k.T; sh.uniforms.uRefA = { value: v3(C('#ff3fb0', 0.55)) }; sh.uniforms.uRefB = { value: v3(C('#2fd8ff', 0.55)) };
    sh.uniforms.uRefSky = { value: v3(C('#3a2c66', 0.5)) };
    sh.vertexShader = 'attribute vec4 aGR;\nattribute float aGT;\nvarying vec4 vGR;\nvarying float vGT;\n' +
      sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n  vGR = aGR; vGT = aGT;');
    sh.fragmentShader = (low ? '#define NL_LOW 1\n' : '') + GROUND_FN + '\n' + sh.fragmentShader
      .replace('#include <color_fragment>', '#include <color_fragment>\n  vec3 nlGE = vec3(0.0);\n  nlGround(vHzWP, diffuseColor.rgb, nlGE);')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n  totalEmissiveRadiance += nlGE + nlGroundRefl(vHzWP, inverseTransformDirection(normal, viewMatrix));');
  };
  m.customProgramCacheKey = () => 'nlground' + (low ? 'L' : 'H') + (m.normalMap ? 'N' : '');
  return m;
}
/** street-surface quads: rect [x0,z0,x1,z1] at height y with type */
function groundGeo(list) {
  const P = [], R = [], T = [], I = [], UV = [];
  let vc = 0;
  for (const [x0, z0, x1, z1, y, t] of list) {
    const w = x1 - x0, d = z1 - z0;
    P.push(x0, y, z0, x1, y, z0, x1, y, z1, x0, y, z1);
    UV.push(x0 / 3.2, z0 / 3.2, x1 / 3.2, z0 / 3.2, x1 / 3.2, z1 / 3.2, x0 / 3.2, z1 / 3.2);
    R.push(0, 0, w, d, w, 0, w, d, w, d, w, d, 0, d, w, d);
    T.push(t, t, t, t);
    I.push(vc, vc + 2, vc + 1, vc, vc + 3, vc + 2); vc += 4;
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  const nrm = new Float32Array(P.length); for (let i = 1; i < nrm.length; i += 3) nrm[i] = 1;
  g.setAttribute('normal', new THREE.BufferAttribute(nrm, 3));
  g.setAttribute('aGR', new THREE.Float32BufferAttribute(R, 4));
  g.setAttribute('aGT', new THREE.Float32BufferAttribute(T, 1));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(UV, 2));
  g.setIndex(I); g.computeBoundingSphere();
  return g;
}

// low-lying city haze for the stock materials (Lambert static / props / cars / trees): same formula as the facade shader
function hazeMat(k, m) {
  if (!m || m.userData.nlHaze) return m;
  m.userData.nlHaze = true;
  const prev = m.onBeforeCompile;
  m.onBeforeCompile = (sh, r) => {
    if (prev) prev.call(m, sh, r);
    sh.uniforms.uHaze = k.hazeCol; sh.uniforms.uHazeK = k.hazeK;
    if (!/vHzWP/.test(sh.vertexShader)) {
      sh.vertexShader = 'varying vec3 vHzWP;\n' + sh.vertexShader.replace('#include <project_vertex>', `#include <project_vertex>
  vec4 nlHz = vec4(transformed, 1.0);
#ifdef USE_INSTANCING
  nlHz = instanceMatrix * nlHz;
#endif
  vHzWP = (modelMatrix * nlHz).xyz;`);
      sh.fragmentShader = 'varying vec3 vHzWP;\n' + sh.fragmentShader;
    }
    sh.fragmentShader = 'uniform vec3 uHaze;\nuniform float uHazeK;\n' + sh.fragmentShader.replace('#include <tonemapping_fragment>', `{ float nlD = length(cameraPosition - vHzWP);
  float nlK = (1.0 - exp(-nlD * uHazeK)) * exp(-max(vHzWP.y, 0.0) * 0.04);
  gl_FragColor.rgb = mix(gl_FragColor.rgb, uHaze, nlK * 0.75); }
#include <tonemapping_fragment>`);
  };
  const key = m.customProgramCacheKey?.bind(m);
  m.customProgramCacheKey = () => (key ? key() : '') + '|nlhaze';
  return m;
}

/** shared setup: lights, fog, sun-follow, point-size scale */
function setupScene(k, o) {
  const sc = k.scene;
  sc.background = new THREE.Color(o.fog);
  sc.fog = new THREE.FogExp2(o.fog, o.fogDensity);
  const hemi = new THREE.HemisphereLight(o.hemi[0], o.hemi[1], o.hemi[2]); sc.add(hemi);
  const amb = new THREE.AmbientLight(o.amb[0], o.amb[1]); sc.add(amb);
  const sun = new THREE.DirectionalLight(o.sun[0], o.sun[1]);
  const sd = new THREE.Vector3(...o.sunDir).normalize();
  sun.position.copy(sd).multiplyScalar(120); sun.target.position.set(0, 0, 0);
  sc.add(sun, sun.target);
  if (k.shadows) {
    sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
    const cam = sun.shadow.camera; cam.left = -70; cam.right = 70; cam.top = 70; cam.bottom = -70; cam.near = 1; cam.far = 320;
    sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.04;
  }
  k.hazeCol = { value: v3(o.haze || C(o.fog)) }; k.hazeK = { value: o.hazeK ?? 0.008 }; k.flash = { value: 0 }; k.hemi = hemi;
  k.ptScale = { value: 620 };
  sc.onBeforeRender = (renderer, scene, camera) => {
    if (camera?.isPerspectiveCamera) {
      const hgt = renderer?.domElement?.height || 720;
      k.ptScale.value = hgt * 0.5 / Math.tan((camera.fov * Math.PI) / 360);
    }
    if (sun.castShadow && camera) {
      const px = Math.round(camera.position.x / 4) * 4, pz = Math.round(camera.position.z / 4) * 4;
      sun.target.position.set(px, 0, pz); sun.position.set(px + sd.x * 150, sd.y * 150, pz + sd.z * 150);
      sun.target.updateMatrixWorld();
    }
  };
  k.sun = sun; k.sunDir = sd;
}

/** turn all builders into meshes, return draw-call friendly scene */
function finalize(k, o) {
  const sc = k.scene;
  const lam = new THREE.MeshLambertMaterial({ vertexColors: true });
  const g1 = k.st.build();
  if (g1) { const m = new THREE.Mesh(g1, lam); m.name = 'static'; m.receiveShadow = k.shadows; m.castShadow = k.shadows; sc.add(m); }
  const g2 = k.gl.build();
  if (g2) { const m = new THREE.Mesh(g2, new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false })); m.name = 'glow'; sc.add(m); }
  const g3 = k.ad.build();
  if (g3) {
    const m = new THREE.Mesh(g3, new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
    fogToBlack(m.material); // additive light: fog fades it to black (far lamp shafts / pools were reading as pale cones)
    m.name = 'decals'; m.renderOrder = 3; sc.add(m);
  }
  const g4 = k.wat.build();
  if (g4 && o.water) { const m = new THREE.Mesh(g4, waterMat(k, ...o.water)); m.name = 'water'; m.renderOrder = 2; sc.add(m); }
  // buildings (one InstancedMesh, window shader)
  if (k.blds.length) {
    const geo = new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0);
    geo.deleteAttribute('uv');
    const im = new THREE.InstancedMesh(geo, buildingMat(k, o.build), k.blds.length);
    const col = new THREE.Color();
    k.blds.forEach((b, i) => {
      _e.set(b.rx, b.ry, b.rz, 'YXZ'); _q.setFromEuler(_e);
      im.setMatrixAt(i, _m4.compose(_p.set(b.x, b.y, b.z), _q, _s.set(b.sx, b.sy, b.sz)));
      im.setColorAt(i, col.setRGB(b.col[0], b.col[1], b.col[2]));
    });
    im.instanceMatrix.needsUpdate = true; if (im.instanceColor) im.instanceColor.needsUpdate = true;
    im.castShadow = k.shadows; im.name = 'buildings';
    im.computeBoundingSphere?.();
    sc.add(im);
  }
  // neon signs
  const S = k.signs;
  if (S.vc) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(S.p, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(S.uv, 2));
    g.setAttribute('aCol', new THREE.Float32BufferAttribute(S.c, 3));
    g.setAttribute('aSeed', new THREE.Float32BufferAttribute(S.s, 1));
    g.setIndex(S.vc > 65535 ? new THREE.Uint32BufferAttribute(S.i, 1) : new THREE.Uint16BufferAttribute(S.i, 1));
    g.computeBoundingSphere();
    const tex = signAtlas(o.signTexts || []);
    if (tex) k.tex = tex;
    const m = new THREE.ShaderMaterial({
      uniforms: { ...fogU(), uMap: { value: tex }, uHasMap: { value: tex ? 1 : 0 }, uTime: k.T, uFlicker: { value: o.signFlicker ?? 0.25 } },
      vertexShader: SIGN_VS, fragmentShader: SIGN_FS, fog: true, transparent: !!tex, depthWrite: true, side: THREE.DoubleSide,
    });
    const mesh = new THREE.Mesh(g, m); mesh.name = 'signs'; mesh.renderOrder = 4; sc.add(mesh);
  }
  // atmospheric haze on every lit stock material (static, props, cars, trees, debris, ground)
  sc.traverse((o) => { const ms = Array.isArray(o.material) ? o.material : o.material ? [o.material] : []; for (const mt of ms) if (mt.isMeshLambertMaterial || mt.isMeshPhongMaterial) hazeMat(k, mt); });
}

function makeDispose(k) {
  let done = false;
  return () => {
    if (done) return; done = true;
    k.scene.onBeforeRender = () => {};
    const seen = new Set();
    k.scene.traverse((o) => {
      if (o.geometry && !seen.has(o.geometry)) { seen.add(o.geometry); o.geometry.dispose(); }
      const ms = Array.isArray(o.material) ? o.material : o.material ? [o.material] : [];
      for (const m of ms) { if (seen.has(m)) continue; seen.add(m); for (const v of Object.values(m.uniforms || {})) if (v?.value?.isTexture) v.value.dispose(); m.map?.dispose?.(); m.dispose(); }
      if (o.isInstancedMesh && o.dispose && !seen.has(o)) { seen.add(o); try { o.dispose(); } catch { /* already gone */ } }
    });
    k.tex?.dispose?.();
    k.scene.clear();
  };
}

/** find a free standing spot near (x,z). opt.roof = required surface height; opt.deep allows below-ground spots (pits, river bed) */
function findSpot(k, x, z, opt = {}) {
  const r = opt.r ?? 0.75, W = k.world;
  for (let ring = 0; ring < 48; ring++) {
    const rad = ring * 0.7, n = ring === 0 ? 1 : Math.ceil((TAU * rad) / 0.7);
    for (let i = 0; i < n; i++) {
      const a = (i / n) * TAU + ring * 0.37, px = x + Math.cos(a) * rad, pz = z + Math.sin(a) * rad;
      if (Math.abs(px) > k.half - 3 || Math.abs(pz) > k.half - 3) continue;
      const h = opt.roof != null ? W.heightAt(px, pz, opt.roof) : W.heightAt(px, pz), t = k.terrain(px, pz);
      if (opt.roof != null) { if (Math.abs(h - opt.roof) > 0.06) continue; }
      else { if (h - t > 0.3) continue; if (!opt.deep && h < k.minGround) continue; }
      if (W.blocked(px, h, pz, r)) continue;
      // fairly flat around (no ledge right next to it)
      let flat = true;
      for (let j = 0; j < 4 && flat; j++) { const ax = px + Math.cos(j * Math.PI / 2) * r, az = pz + Math.sin(j * Math.PI / 2) * r; if (Math.abs(W.heightAt(ax, az, h) - h) > 0.45) flat = false; }
      if (!flat) continue;
      return { x: px, y: h, z: pz };
    }
  }
  return { x, y: W.heightAt(x, z), z };
}
function poi(k, type, id, x, z, data, opt = {}) {
  const s = findSpot(k, x, z, opt);
  const p = { id, type, pos: new THREE.Vector3(s.x, s.y, s.z), data };
  if (opt.roof != null) data.onRoof = true;
  k.pois.push(p);
  return p;
}

// ─────────────────────────────────────────────── vehicles ───────────────────────────────────────────────
function carGeo(flying, simple) {
  const g = new Geo(), W = [1, 1, 1], D = C('#101218');
  if (!flying && simple) {
    g.box(0, 0.62, 0, 1.9, 0.62, 4.3, W); g.box(0, 1.15, -0.25, 1.6, 0.5, 2.1, W);
    for (const [x, z] of [[-0.88, 1.35], [0.88, 1.35], [-0.88, -1.35], [0.88, -1.35]]) g.t('cyl6', x, 0.36, z, 0.72, 0.28, 0.72, D, 0, 0, Math.PI / 2);
  } else if (!flying) {
    // paint (tinted by instance colour): lower body, hood + trunk slopes, roof, pillars, wheel arches; dark trim/bumpers/tyres
    g.box(0, 0.6, 0, 1.86, 0.5, 4.3, W);
    g.slab(0, 0.9, 1.25, 0, 0.84, 2.12, 1.8, 0.1, W);
    g.slab(0, 0.92, -1.35, 0, 0.88, -2.12, 1.8, 0.1, W);
    g.box(0, 1.43, -0.2, 1.42, 0.07, 1.5, W);
    for (const sx of [-0.71, 0.71]) {
      g.box(sx, 1.12, 0.62, 0.07, 0.6, 0.08, W, 0, -0.6, 0); g.box(sx, 1.12, -0.18, 0.06, 0.58, 0.07, W); g.box(sx, 1.12, -1.02, 0.07, 0.6, 0.08, W, 0, 0.55, 0);
    }
    g.box(0, 0.88, 0, 1.9, 0.04, 4.34, mulC(W, 0.7));
    g.box(0, 0.42, 2.18, 1.9, 0.26, 0.12, mulC(D, 3)); g.box(0, 0.42, -2.18, 1.9, 0.26, 0.12, mulC(D, 3));
    g.box(0, 0.36, 0, 1.9, 0.14, 2.2, mulC(D, 3));
    for (const sx of [-0.98, 0.98]) g.box(sx, 1.0, 0.85, 0.12, 0.08, 0.18, W);
    for (const [x, z] of [[-0.86, 1.35], [0.86, 1.35], [-0.86, -1.35], [0.86, -1.35]]) g.t('cyl', x, 0.34, z, 0.68, 0.26, 0.68, D, 0, 0, Math.PI / 2);
  } else {
    g.box(0, 0, 0, 2.0, 0.55, 4.6, W);
    g.box(0, 0.42, -0.2, 1.5, 0.45, 2.4, mulC(D, 2.5));
    g.box(-1.25, -0.05, -0.9, 0.6, 0.3, 1.6, mulC(W, 0.7)); g.box(1.25, -0.05, -0.9, 0.6, 0.3, 1.6, mulC(W, 0.7));
  }
  return g.build();
}
function carLightGeo(flying, simple) {
  const g = new Geo();
  if (!flying && simple) {
    const GL = C('#0a1220');
    g.box(0, 1.16, -0.25, 1.64, 0.36, 2.0, GL);
    g.box(-0.62, 0.7, 2.16, 0.42, 0.16, 0.04, C('#fff4d6', 3)); g.box(0.62, 0.7, 2.16, 0.42, 0.16, 0.04, C('#fff4d6', 3));
    g.box(-0.66, 0.74, -2.16, 0.4, 0.14, 0.04, C('#ff2030', 2.5)); g.box(0.66, 0.74, -2.16, 0.4, 0.14, 0.04, C('#ff2030', 2.5));
  } else if (!flying) {
    // unlit parts: tinted glass with a sky-sheen strip, hubcaps, head/tail lamps, indicator, plate
    const GL = C('#0a1220'), SH = C('#2a3a58');
    g.slab(0, 1.42, 0.55, 0, 0.92, 1.25, 1.38, 0.05, GL); g.slab(0, 1.4, 0.5, 0, 1.33, 0.62, 1.3, 0.052, SH);
    g.slab(0, 1.42, -0.95, 0, 0.94, -1.45, 1.38, 0.05, GL);
    for (const sx of [-0.715, 0.715]) { g.box(sx, 1.13, -0.2, 0.04, 0.42, 1.55, GL); g.box(sx * 1.003, 1.3, -0.2, 0.042, 0.05, 1.5, SH); }
    for (const [x, z] of [[-0.94, 1.35], [0.94, 1.35], [-0.94, -1.35], [0.94, -1.35]]) g.t('cyl6', x, 0.34, z, 0.38, 0.06, 0.38, C('#5a5e66'), 0, 0, Math.PI / 2);
    g.box(-0.66, 0.68, 2.16, 0.42, 0.14, 0.06, C('#fff4d6', 3)); g.box(0.66, 0.68, 2.16, 0.42, 0.14, 0.06, C('#fff4d6', 3));
    g.box(0, 0.62, 2.17, 0.7, 0.1, 0.04, C('#20242c'));
    g.box(-0.68, 0.72, -2.16, 0.44, 0.12, 0.06, C('#ff2030', 2.4)); g.box(0.68, 0.72, -2.16, 0.44, 0.12, 0.06, C('#ff2030', 2.4));
    g.box(0, 0.72, -2.17, 0.9, 0.04, 0.04, C('#ff2030', 1.2)); g.box(0, 0.5, -2.25, 0.5, 0.14, 0.02, C('#d8d8c8'));
  } else {
    g.box(0, -0.3, 0, 1.4, 0.06, 3.6, C('#3df5ff', 3));
    g.box(-1.25, -0.22, -0.9, 0.4, 0.05, 1.2, C('#ff4fd8', 3)); g.box(1.25, -0.22, -0.9, 0.4, 0.05, 1.2, C('#ff4fd8', 3));
    g.box(0, 0.1, -2.32, 1.6, 0.12, 0.04, C('#ff2030', 2.5));
  }
  return g.build();
}
/** additive headlight wedge + tail glow on the road (instanced with the cars) */
function carBeamGeo() {
  const g = new Geo(), H = C('#fff0d0', 0.42), Hm = C('#fff0d0', 0.12), Z = [0, 0, 0], T = C('#ff2030', 0.35);
  g.quadC([-0.95, 0.09, 2.2], [0.95, 0.09, 2.2], [2.6, 0.09, 11], [-2.6, 0.09, 11], H, H, Z, Z);
  g.quadC([-0.8, 0.095, 2.2], [0.8, 0.095, 2.2], [1.4, 0.095, 6], [-1.4, 0.095, 6], Hm, Hm, Z, Z);
  g.quadC([1.1, 0.09, -2.2], [-1.1, 0.09, -2.2], [-1.6, 0.09, -4.6], [1.6, 0.09, -4.6], T, T, Z, Z);
  return g.build();
}
/** lane loop around a street: straight along +, U-turn, straight along −, U-turn. r = lane offset */
function lanePos(st, s, out) {
  const r = st.r, Ls = st.a1 - st.a0, half = Ls + Math.PI * r;
  let along, lat, da, dl;
  if (s < Ls) { along = st.a0 + s; lat = -r; da = 1; dl = 0; out.dir = 1; }
  else if (s < half) { const f = (s - Ls) / r; along = st.a1 + r * Math.sin(f); lat = -r * Math.cos(f); da = Math.cos(f); dl = Math.sin(f); out.dir = 0; }
  else if (s < half + Ls) { along = st.a1 - (s - half); lat = r; da = -1; dl = 0; out.dir = -1; }
  else { const f = (s - half - Ls) / r; along = st.a0 - r * Math.sin(f); lat = r * Math.cos(f); da = -Math.cos(f); dl = -Math.sin(f); out.dir = 0; }
  out.along = along;
  if (st.axis === 'z') { out.x = st.c + lat; out.z = along; out.dx = dl; out.dz = da; }
  else { out.x = along; out.z = st.c - lat; out.dx = da; out.dz = -dl; }
  return out;
}
function writeMat(arr, i, x, y, z, dx, dz) {
  const o = i * 16, l = Math.hypot(dx, dz) || 1, c = dz / l, s = dx / l;
  arr[o] = c; arr[o + 1] = 0; arr[o + 2] = -s; arr[o + 3] = 0;
  arr[o + 4] = 0; arr[o + 5] = 1; arr[o + 6] = 0; arr[o + 7] = 0;
  arr[o + 8] = s; arr[o + 9] = 0; arr[o + 10] = c; arr[o + 11] = 0;
  arr[o + 12] = x; arr[o + 13] = y; arr[o + 14] = z; arr[o + 15] = 1;
}

/** ground traffic with signals + car-following. streets: [{axis, c, a0, a1, cross:[coords]}] */
function makeTraffic(k, streets, nCars, signals) {
  const lam = k.low ? new THREE.MeshLambertMaterial({ vertexColors: true }) : new THREE.MeshPhongMaterial({ vertexColors: true, shininess: 70, specular: 0x6a7088 });
  const simple = k.q !== 'high';
  const cars = new THREE.InstancedMesh(carGeo(false, simple), lam, nCars);
  const lights = new THREE.InstancedMesh(carLightGeo(false, simple), new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false }), nCars);
  lights.instanceMatrix = cars.instanceMatrix;
  cars.frustumCulled = lights.frustumCulled = false; cars.name = 'cars'; lights.name = 'carLights'; cars.castShadow = k.shadows;
  if (!k.low) {
    const beams = new THREE.InstancedMesh(carBeamGeo(), fogToBlack(new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide })), nCars);
    beams.instanceMatrix = cars.instanceMatrix; beams.frustumCulled = false; beams.name = 'carBeams'; beams.renderOrder = 3;
    k.scene.add(beams); k.carBeams = beams;
  }
  const palette = ['#c8ccd4', '#1f2330', '#b0222c', '#2d5fae', '#e8e2d0', '#f0b429', '#3a8f5a', '#6a3fa0', '#111111', '#d0d6e0', '#ff7a1a'];
  const col = new THREE.Color();
  const list = [];
  const totalLen = streets.reduce((a, s) => a + 2 * (s.a1 - s.a0) + TAU * s.r, 0);
  let made = 0;
  streets.forEach((st, si) => {
    st.L = 2 * (st.a1 - st.a0) + TAU * st.r;
    const n = si === streets.length - 1 ? nCars - made : Math.max(1, Math.round(nCars * st.L / totalLen));
    st.cars = [];
    for (let j = 0; j < n && made < nCars; j++) {
      const c = { st, s: (j / n) * st.L + k.r(0, st.L / n * 0.5), v: k.r(6, 11), cruise: k.r(9, 13.5), idx: made };
      st.cars.push(c); list.push(c);
      cars.setColorAt(made, col.set(k.pick(palette)));
      made++;
    }
    st.cars.sort((a, b) => a.s - b.s);
  });
  cars.count = lights.count = made; if (k.carBeams) k.carBeams.count = made;
  if (cars.instanceColor) cars.instanceColor.needsUpdate = true;
  k.scene.add(cars, lights);
  const tmp = { x: 0, z: 0, dx: 0, dz: 1, along: 0, dir: 1 };
  const arr = cars.instanceMatrix.array;
  function green(axis, t) { const ph = t % 24; return axis === 'x' ? ph < 10 : ph >= 12 && ph < 22; }
  function update(dt, t) {
    for (const st of streets) {
      const g = green(st.axis, t), cs = st.cars, n = cs.length;
      for (let j = 0; j < n; j++) {
        const c = cs[j];
        lanePos(st, c.s, tmp);
        let target = c.cruise;
        if (!g && tmp.dir !== 0) {
          for (let q = 0; q < st.cross.length; q++) {
            const line = st.cross[q] - tmp.dir * 7.5;
            const d = (line - tmp.along) * tmp.dir;
            if (d > 2.5 && d < 22) { target = Math.min(target, Math.max(0, (d - 2.5) * 0.9)); break; }
          }
        }
        if (n > 1) {
          const ld = cs[(j + 1) % n];
          const gap = (ld.s - c.s + st.L) % st.L;
          if (gap < 22) target = Math.min(target, Math.max(0, (gap - 7) * 1.1));
        }
        const dv = target - c.v;
        c.v += dv > 0 ? Math.min(dv, 5 * dt) : Math.max(dv, -14 * dt);
        if (c.v < 0) c.v = 0;
        c.s += c.v * dt; if (c.s >= st.L) c.s -= st.L;
        lanePos(st, c.s, tmp);
        writeMat(arr, c.idx, tmp.x, 0, tmp.z, tmp.dx, tmp.dz);
      }
    }
    cars.instanceMatrix.needsUpdate = true;
    if (signals) signals.update(t, green);
  }
  update(0, 0);
  return { update, cars: list };
}
function makeFlyers(k, ways, n) {
  const mat = new THREE.MeshLambertMaterial({ vertexColors: true });
  const body = new THREE.InstancedMesh(carGeo(true), mat, n);
  const glow = new THREE.InstancedMesh(carLightGeo(true), new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false }), n);
  glow.instanceMatrix = body.instanceMatrix;
  body.frustumCulled = glow.frustumCulled = false; body.name = 'flyCars'; glow.name = 'flyGlow';
  const col = new THREE.Color(), palette = ['#e6e9f0', '#22262f', '#ff3e7a', '#30c8ff', '#f5d142', '#9b5cff'];
  const list = [];
  for (let i = 0; i < n; i++) {
    const w = ways[i % ways.length]; w.r = w.r || 2.2; w.L = 2 * (w.a1 - w.a0) + TAU * w.r;
    list.push({ w, s: k.r(0, w.L), v: k.r(16, 26), ph: k.r(0, TAU) });
    body.setColorAt(i, col.set(k.pick(palette)));
  }
  if (body.instanceColor) body.instanceColor.needsUpdate = true;
  k.scene.add(body, glow);
  const tmp = { x: 0, z: 0, dx: 0, dz: 1, along: 0, dir: 1 }, arr = body.instanceMatrix.array;
  function update(dt, t) {
    for (let i = 0; i < list.length; i++) {
      const c = list[i];
      c.s += c.v * dt; if (c.s >= c.w.L) c.s -= c.w.L;
      lanePos(c.w, c.s, tmp);
      writeMat(arr, i, tmp.x, c.w.y + Math.sin(t * 1.3 + c.ph) * 0.6, tmp.z, tmp.dx, tmp.dz);
    }
    body.instanceMatrix.needsUpdate = true;
  }
  update(0, 0);
  return { update };
}

// ═══════════════════════════════════════════════ METROPOL ═══════════════════════════════════════════════
const SIGN_TEXTS_M = ['NOVA KAFE', 'KUANTUM ÇAY', 'YILDIZ OTEL', 'GECE PAZARI', 'ROBO TAMİR', 'SİBER ERİŞTE', 'MOR ŞİMŞEK', 'IŞIK KULÜBÜ',
  'TURBO DÖNER', 'HOLO SİNEMA', 'ZİRVE KULESİ', 'ATLAS KİTAP', 'NEON BERBER', 'PLAZMA SPOR', 'AY ECZANESİ', 'ORBİT OYUN',
  'LİMAN BALIK', 'GÖKTAŞI BAR', 'DİJİTAL SAAT', 'KRİSTAL OTEL', 'MAVİ KAPSÜL', '24 SAAT AÇIK', 'HIZ KARGO', 'ŞEHİR METROSU',
  'PİKSEL SALONU', 'ELEKTRO MARKET', 'TİTAN SPOR', 'RÜYA OTEL', 'SİS ÇAYHANE', 'KUZEY RADYO', 'ZAMAN KUAFÖR', 'ÇELİK TAMİR'];
const NEON = ['#ff2fa0', '#29e8ff', '#ffe23a', '#7cff4a', '#b04dff', '#ff6a2a', '#3d7bff', '#ff3355'];

const M_HALF = 140;
const M_XS = [-120, -72, -24, 24, 72, 120];
const M_ZS = [-120, -72, -24, 24, 72];
const M_ZH = 100;
const M_BX = [[-114, -78], [-66, -30], [-18, 18], [30, 66], [78, 114]];
const M_BZ = [[-114, -78], [-66, -30], [-18, 18], [30, 66], [78, 94]];
const M_PIERS = [-84, 0, 84];
function terrainM(x, z) {
  if (z > 112) {
    for (let i = 0; i < 3; i++) if (Math.abs(x - M_PIERS[i]) <= 4 && z <= 134) return 0;
    return -2.6;
  }
  const dx = x - 48, dz = z + 48, d2 = dx * dx + dz * dz;
  if (d2 < 49) return -0.75 * (1 - d2 / 49);
  return 0;
}
function mDistrict(i, j) {
  if (i === 2 && j === 2) return 'plaza';
  if (i === 3 && j === 1) return 'park';
  if (i === 1 && j === 3) return 'market';
  if (i === 0 && (j === 3 || j === 4)) return 'oldtown';
  if (i === 4 && j === 4) return 'yard';
  if (j === 4) return 'warehouse';
  if (i === 2 && j === 0) return 'landmark';
  if (i >= 1 && i <= 3 && j <= 2) return 'downtown';
  return 'mid';
}

function roofClutter(k, b, dense = 1) {
  const w = b.x1 - b.x0, d = b.z1 - b.z0;
  if (w < 6 || d < 6) return;
  const n = Math.round(k.r(1, 3.6) * dense);
  for (let i = 0; i < n; i++) {
    const sx = k.r(1.6, 2.8), sz = k.r(1.4, 2.4), hh = k.r(0.9, 1.4);
    const x = k.r(b.x0 + 1.2 + sx / 2, b.x1 - 1.2 - sx / 2), z = k.r(b.z0 + 1.2 + sz / 2, b.z1 - 1.2 - sz / 2);
    solid(k, x - sx / 2, b.h, z - sz / 2, x + sx / 2, b.h + hh, z + sz / 2, C(k.pick(['#7a7f88', '#5c6068', '#8a8a80'])));
    k.st.box(x, b.h + hh + 0.06, z, sx * 0.6, 0.12, sz * 0.6, C('#30343c'));
    if (k.rnd() < 0.25) k.emit.steam.push({ x, y: b.h + hh + 0.2, z, n: 5 });
  }
  if (k.rnd() < 0.35) {
    const x = k.r(b.x0 + 2, b.x1 - 2), z = k.r(b.z0 + 2, b.z1 - 2), hh = k.r(3, 7);
    k.st.box(x, b.h + hh / 2, z, 0.14, hh, 0.14, C('#9aa0aa'));
    k.st.box(x, b.h + hh * 0.7, z, 1.4, 0.06, 0.06, C('#9aa0aa'));
    k.warn.push([x, b.h + hh + 0.15, z]);
  }
  roofExtras(k, b, dense);
}
/** purely visual rooftop props (own random stream): water tanks, AC units with fans, dishes, rooftop billboards */
function roofExtras(k, b, dense) {
  const w = b.x1 - b.x0, dd = b.z1 - b.z0, d = k.d;
  if (w < 7 || dd < 7 || k.low) return;
  const hi = k.q === 'high';
  const cx = (b.x0 + b.x1) / 2, cz = (b.z0 + b.z1) / 2;
  if (hi && b.h < 48 && k.dr() < 0.42 * dense) {
    const x = d(b.x0 + 2.2, b.x1 - 2.2), z = d(b.z0 + 2.2, b.z1 - 2.2), r = d(1.0, 1.5), hy = b.h + 1.6;
    for (const [lx, lz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) k.st.box(x + lx * r * 0.6, b.h + 0.8, z + lz * r * 0.6, 0.12, 1.6, 0.12, C('#3a3028'));
    k.st.t('cyl', x, hy + 1.1, z, r * 2, 2.2, r * 2, C(k.dpick(['#6a4a32', '#5a5a60', '#7a5a3a'])));
    k.st.t('cyl', x, hy + 0.6, z, r * 2.04, 0.08, r * 2.04, C('#2a2420')); k.st.t('cyl', x, hy + 1.6, z, r * 2.04, 0.08, r * 2.04, C('#2a2420'));
    k.st.t('cone', x, hy + 2.6, z, r * 2.1, 0.8, r * 2.1, C('#3a3a40'));
  }
  if (hi) for (let i = 0; i < Math.round(d(1, 3) * dense); i++) {
    const x = d(b.x0 + 1.5, b.x1 - 1.5), z = d(b.z0 + 1.5, b.z1 - 1.5);
    k.st.box(x, b.h + 0.45, z, 1.2, 0.9, 1.0, C('#8a8e96')); k.st.t('cyl', x, b.h + 0.92, z, 0.8, 0.05, 0.8, C('#1a1c20'));
    k.st.box(x, b.h + 0.95, z, 0.7, 0.04, 0.06, C('#4a4e56'), d(0, 3));
  }
  if (hi && k.dr() < 0.3 * dense) {
    const x = d(b.x0 + 1.5, b.x1 - 1.5), z = d(b.z0 + 1.5, b.z1 - 1.5);
    k.st.box(x, b.h + 0.7, z, 0.08, 1.4, 0.08, C('#6a6e78'));
    k.st.t('sph', x, b.h + 1.5, z, 1.2, 1.2, 0.3, C('#c8ccd4'), d(0, 6), -0.5);
  }
  if (k.id === 'metropol' && b.h > 10 && b.h < 46 && k.dr() < (hi ? 0.22 : 0.1)) {
    const side = k.dpick([[1, 0], [-1, 0], [0, 1], [0, -1]]), [nx, nz] = side;
    const fw = nx ? dd : w, bw = Math.min(fw - 2.5, d(7, 11));
    const fx = nx > 0 ? b.x1 - 0.9 : nx < 0 ? b.x0 + 0.9 : cx, fz = nz > 0 ? b.z1 - 0.9 : nz < 0 ? b.z0 + 0.9 : cz;
    const bh = bw / 8 * 1.15, y = b.h + 1.4 + bh / 2;
    facadeSign(k, fx, y, fz, nx, nz, bw, k.ri ? Math.floor(k.dr() * 32) : 0, C(k.dpick(NEON)), k.dr(), true);
    for (const s of [-0.35, 0.35]) k.st.box(fx + (nx ? 0 : s * bw) - nx * 0.4, b.h + 0.7, fz + (nz ? 0 : s * bw) - nz * 0.4, 0.14, 1.4, 0.14, C('#2a2a30'));
    k.gl.box(fx + nx * 0.9, y - bh / 2 - 0.3, fz + nz * 0.9, nx ? 0.08 : bw, 0.06, nx ? bw : 0.08, C('#fff0d0', 1.4));
  }
}

/** sidewalk props for metropol blocks: benches, planters, bins, hydrants, vending machines, kiosks, bus shelters, bollards */
function streetFurniture(k, lampAt) {
  const W = k.world, d = k.d;
  const dens = k.Q(0.3, 0.42, 1), hi = k.q === 'high', CY = k.cy, SP = k.sp;
  const WOOD = C('#6a4a30'), MET = C('#3a3d46'), MET2 = C('#5a5e68'), SOIL = C('#2a2018');
  const near = (x, z, r) => lampAt.some(([lx, lz]) => (lx - x) * (lx - x) + (lz - z) * (lz - z) < r * r);
  const bench = (x, z, nx, nz) => {
    const along = nx ? 'z' : 'x', L = 2.2, sx = along === 'x' ? L : 0.55, sz = along === 'x' ? 0.55 : L;
    k.st.box(x, 0.46, z, sx, 0.08, sz, WOOD);
    k.st.box(x - nx * 0.25, 0.78, z - nz * 0.25, along === 'x' ? L : 0.07, 0.5, along === 'x' ? 0.07 : L, WOOD);
    for (const s of [-0.85, 0.85]) k.st.box(x + (along === 'x' ? s : 0), 0.22, z + (along === 'x' ? 0 : s), along === 'x' ? 0.07 : 0.5, 0.44, along === 'x' ? 0.5 : 0.07, MET);
    W.add(x - sx / 2, 0, z - sz / 2, x + sx / 2, 0.5, z + sz / 2);
  };
  const planter = (x, z) => {
    k.st.box(x, 0.35, z, 1.3, 0.7, 1.3, C('#4a4c55')); k.st.box(x, 0.71, z, 1.1, 0.04, 1.1, SOIL);
    for (let i = 0; i < (hi ? 3 : 2); i++) k.st.t(SP, x + d(-0.3, 0.3), 0.95 + d(0, 0.2), z + d(-0.3, 0.3), d(0.6, 0.9), d(0.5, 0.75), d(0.6, 0.9), C(k.dpick(['#2e6a3a', '#3c7a44', '#285a34'])));
    if (hi && k.dr() < 0.5) for (let i = 0; i < 4; i++) k.st.t('sph0', x + d(-0.45, 0.45), 1.05, z + d(-0.45, 0.45), 0.16, 0.16, 0.16, C(k.dpick(['#ff4f9a', '#ffd23f', '#c86bff', '#ff7a3a'])));
    W.add(x - 0.65, 0, z - 0.65, x + 0.65, 0.7, z + 0.65);
  };
  const bin = (x, z) => { k.st.t(CY, x, 0.45, z, 0.55, 0.9, 0.55, C('#2e4a3a')); if (hi) k.st.t('cyl', x, 0.93, z, 0.6, 0.08, 0.6, MET2); };
  const hydrant = (x, z) => { k.st.t(CY, x, 0.35, z, 0.3, 0.7, 0.3, C('#b0222c')); if (hi) k.st.t('sph', x, 0.72, z, 0.3, 0.22, 0.3, C('#b0222c')); k.st.box(x, 0.45, z, 0.5, 0.1, 0.1, C('#8a1a22')); };
  const vending = (x, z, nx, nz) => {
    const sx = nx ? 0.7 : 1.0, sz = nx ? 1.0 : 0.7;
    k.st.box(x, 0.95, z, sx, 1.9, sz, C(k.dpick(['#b0222c', '#2a5fa0', '#e8e2d0'])));
    k.gl.box(x + nx * (sx / 2 + 0.01), 1.15, z + nz * (sz / 2 + 0.01), nx ? 0.02 : 0.75, 1.1, nx ? 0.75 : 0.02, C(k.dpick(['#9fe8ff', '#ffe9b0', '#ffb0e8']), 1.3));
    W.add(x - sx / 2, 0, z - sz / 2, x + sx / 2, 1.9, z + sz / 2);
  };
  const bollard = (x, z) => { k.st.t(CY, x, 0.45, z, 0.22, 0.9, 0.22, MET); k.gl.t(CY, x, 0.86, z, 0.23, 0.06, 0.23, C('#7af0ff', 1.6)); };
  const kiosk = (x, z, nx, nz) => {
    const sx = nx ? 1.6 : 2.6, sz = nx ? 2.6 : 1.6, hc = C(k.dpick(NEON), 1.6);
    k.st.box(x, 1.2, z, sx, 2.4, sz, C('#2a2c34'));
    k.st.box(x + nx * 0.3, 2.55, z + nz * 0.3, sx + 0.7 * Math.abs(nx), 0.12, sz + 0.7 * Math.abs(nz), C('#3a3e48'));
    k.gl.box(x + nx * (sx / 2 + 0.01), 1.5, z + nz * (sz / 2 + 0.01), nx ? 0.02 : sx * 0.8, 0.9, nx ? sz * 0.8 : 0.02, C('#ffe0a0', 1.2));
    k.gl.box(x, 2.68, z, nx ? 0.1 : sx * 0.9, 0.14, nx ? sz * 0.9 : 0.1, hc);
    k.ad.radial(x + nx * 1.4, 0.09, z + nz * 1.4, 3.2, mulC(hc, 0.18), hi ? 12 : 8, 0.4);
    W.add(x - sx / 2, 0, z - sz / 2, x + sx / 2, 2.6, z + sz / 2);
  };
  const shelter = (x, z, nx, nz) => {
    const along = nx ? 'z' : 'x', L = 3.8, sx = along === 'x' ? L : 1.4, sz = along === 'x' ? 1.4 : L;
    k.st.box(x, 2.45, z, sx + 0.2, 0.1, sz + 0.2, C('#2a2c34'));
    for (const s of [-L / 2, L / 2]) k.st.box(x + (along === 'x' ? s : -nx * 0.6), 1.2, z + (along === 'x' ? -nz * 0.6 : s), 0.08, 2.4, 0.08, MET2);
    k.st.box(x - nx * 0.68, 1.3, z - nz * 0.68, along === 'x' ? L : 0.04, 1.9, along === 'x' ? 0.04 : L, C('#1a2a3a'));
    k.gl.box(x - nx * 0.64 + (along === 'x' ? L * 0.32 : 0), 1.35, z - nz * 0.64 + (along === 'x' ? 0 : L * 0.32), along === 'x' ? 1.0 : 0.03, 1.5, along === 'x' ? 0.03 : 1.0, C(k.dpick(['#ff7ad8', '#7af0ff', '#ffe9a0']), 1.1));
    k.gl.box(x, 2.38, z, along === 'x' ? L * 0.9 : 0.05, 0.03, along === 'x' ? 0.05 : L * 0.9, C('#e8f4ff', 1.4));
    k.st.box(x - nx * 0.3, 0.45, z - nz * 0.3, along === 'x' ? L * 0.8 : 0.4, 0.06, along === 'x' ? 0.4 : L * 0.8, MET2);
    k.ad.radial(x, 0.09, z, 3.0, C('#c8e8ff', 0.12), hi ? 12 : 8, 0.5);
    W.add(x - nx * 0.72 - (along === 'x' ? L / 2 : 0.04), 0, z - nz * 0.72 - (along === 'x' ? 0.04 : L / 2), x - nx * 0.64 + (along === 'x' ? L / 2 : 0.04), 2.4, z - nz * 0.64 + (along === 'x' ? 0.04 : L / 2));
  };
  M_BX.forEach(([bx0, bx1], i) => M_BZ.forEach(([bz0, bz1], j) => {
    const dist = mDistrict(i, j);
    if (dist === 'oldtown' || dist === 'yard' || dist === 'plaza') return;
    // four sides: [line coordinate, along range, normal]
    const sides = [[bx0 - 0.9, bz0, bz1, -1, 0], [bx1 + 0.9, bz0, bz1, 1, 0], [bz0 - 0.9, bx0, bx1, 0, -1], [bz1 + 0.9, bx0, bx1, 0, 1]];
    for (const [c, a0, a1, nx, nz] of sides) {
      if (nz > 0 && bz1 > 90) continue; // quay side
      let kioskDone = false;
      for (let a = a0 + 5; a < a1 - 5; a += d(5.5, 9.5) / dens) {
        const x = nx ? c : a, z = nx ? a : c;
        if (near(x, z, 2.4)) continue;
        const r = k.dr();
        if ((dist === 'downtown' || dist === 'landmark') && !kioskDone && r < 0.16 && a > a0 + 8 && a < a1 - 8) { kioskDone = true; (k.dr() < 0.5 ? kiosk : shelter)(x + nx * 0.15, z + nz * 0.15, nx, nz); a += 3; continue; }
        if (r < 0.32) { bench(x - nx * 0.5, z - nz * 0.5, nx, nz); if (k.dr() < 0.5) bin(x + (nx ? 0 : 1.7), z + (nx ? 1.7 : 0)); }
        else if (r < 0.55) planter(x, z);
        else if (r < 0.64) hydrant(x + nx * 0.6, z + nz * 0.6);
        else if (r < 0.74 && dist !== 'park') vending(x - nx * 0.4, z - nz * 0.4, nx, nz);
        else if (r < 0.86) bin(x, z);
        else bollard(x + nx * 0.6, z + nz * 0.6);
      }
    }
  }));
}

/** 'high' only, purely visual (decor stream, no colliders): real geometry that breaks the flat box silhouettes —
 *  a stone ledge over the shopfronts, a cornice lip under the parapet, AC units hung under windows, vertical neon corner strips. */
function facadeDetail(k) {
  if (k.q !== 'high') return;
  const d = k.d, AC = C('#868a92'), ACD = C('#2a2d33'), list = k.blds.slice();
  let acLeft = 900;
  for (const b of list) {
    if (b.y > 0.01 || b.ry || b.rx || b.rz || b.sy < 7 || b.sx < 5 || b.sz < 5) continue;
    const { x, z, sx, sy, sz } = b, x0 = x - sx / 2, x1 = x + sx / 2, z0 = z - sz / 2, z1 = z + sz / 2;
    const ledge = mulC(b.col, 1.25), lip = mulC(b.col, 0.85);
    // ledge above the awnings (the facade shader draws its plinth band at 3.45..3.75 m)
    k.st.box(x, 3.6, z, sx + 0.36, 0.2, sz + 0.36, ledge);
    k.st.box(x, 3.47, z, sx + 0.2, 0.08, sz + 0.2, mulC(b.col, 0.6));
    // cornice lip just under the roof line
    k.st.box(x, sy - 0.32, z, sx + 0.44, 0.3, sz + 0.44, lip);
    k.st.box(x, sy - 0.12, z, sx + 0.3, 0.1, sz + 0.3, ledge);
    const floors = Math.floor((sy - 5.2) / 3.6);
    for (const [nx, nz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const fw = nx ? sz : sx, fx = nx > 0 ? x1 : nx < 0 ? x0 : x, fz = nz > 0 ? z1 : nz < 0 ? z0 : z;
      const n = Math.min(acLeft, Math.floor(d(0, Math.min(4, fw / 7) + 0.6)));
      for (let i = 0; i < n && floors > 0; i++) {
        const fl = 1 + Math.floor(d(0, Math.min(floors, 6))), y = 3.6 + fl * 3.6 + 0.42, a = d(-fw / 2 + 1, fw / 2 - 1);
        const cx = fx + nx * 0.3 + (nx ? 0 : a), cz = fz + nz * 0.3 + (nz ? 0 : a);
        k.st.box(cx, y, cz, nx ? 0.6 : 0.9, 0.55, nx ? 0.9 : 0.6, AC);
        k.st.box(cx + nx * 0.31, y, cz + nz * 0.31, nx ? 0.02 : 0.6, 0.4, nx ? 0.6 : 0.02, ACD);
        acLeft--;
      }
    }
    if (sy > 14 && k.dr() < 0.2) {
      const cx = k.dr() < 0.5 ? x0 : x1, cz = k.dr() < 0.5 ? z0 : z1, col = C(k.dpick(NEON), 1.35), h = sy - 5;
      k.gl.box(cx + Math.sign(cx - x) * 0.06, 3.9 + h / 2, cz + Math.sign(cz - z) * 0.06, 0.16, h, 0.16, col);
      k.ad.radial(cx, 0.09, cz, 3.0, mulC(col, 0.12), 10, 0.4);
    }
  }
}

/** Nova Meydanı dressing (decor stream; café tables get small colliders): obelisk bands, holo panels + ticker, crown;
 *  café terraces under neon-rimmed umbrellas; 'medium'+ festoon light strands from the obelisk to the plaza lamps. */
function plazaDress(k) {
  if (k.low) return; // phones: today's plaza
  const d = k.d, hi = k.q === 'high', W = k.world, MET = C('#2a2d36'), BR = C('#8a7448');
  // obelisk: alternating brass / dark-metal collars every 4 m, crown cap with a glow seam
  for (let y = 4; y < 27; y += hi ? 4 : 8) k.st.box(0, y, 0, 3.16, 0.16, 3.16, y % 8 === 0 ? BR : MET);
  k.st.box(0, 28.05, 0, 3.5, 0.3, 3.5, BR); if (hi) k.st.box(0, 27.75, 0, 3.3, 0.3, 3.3, MET);
  if (!k.low) {
    k.gl.box(0, 27.88, 0, 3.36, 0.06, 3.36, C('#29e8ff', 2.2));
    k.gl.box(0, 9.2, 0, 3.07, 0.5, 3.07, C('#ff2fa0', 1.4)); // ticker band
    if (hi) for (const [nx, nz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      // dark recessed frame + dim holo panel on every face
      k.st.box(nx * 1.505, 18, nz * 1.505, nx ? 0.02 : 2.1, 7.4, nx ? 2.1 : 0.02, C('#14161c'));
      k.gl.box(nx * 1.52, 18, nz * 1.52, nx ? 0.02 : 1.8, 7.0, nx ? 1.8 : 0.02, C(nz > 0 || nx > 0 ? '#29e8ff' : '#b04dff', 0.32));
      for (let y = 15.2; y < 21; y += 0.9) k.gl.box(nx * 1.53, y, nz * 1.53, nx ? 0.02 : 1.4 * d(0.4, 1), 0.07, nx ? 1.4 * d(0.4, 1) : 0.02, C('#c8f8ff', 1.2));
    }
  }
  // café terraces: round tables + chairs + umbrella with a lamp; warm pools
  const UMB = ['#c0306a', '#2a8ab0', '#d0a020', '#6a3ab0'];
  for (const [x, z] of [[10.5, -3.2], [12.4, 0.8], [-11.6, -3.6], [-12.8, 0.1]]) {
    k.st.t(k.cy, x, 0.76, z, 0.95, 0.05, 0.95, C('#d8d4cc')); k.st.t(hi ? 'cyl6' : 'box', x, 0.38, z, 0.08, 0.76, 0.08, MET); if (hi) k.st.t('cyl6', x, 0.03, z, 0.5, 0.05, 0.5, MET);
    if (hi) for (let c = 0; c < 3; c++) {
      const a = d(0, TAU), ca = Math.cos(a), sa = Math.sin(a), cx = x + ca * 0.85, cz = z + sa * 0.85, ry = Math.atan2(ca, sa);
      k.st.box(cx, 0.46, cz, 0.42, 0.05, 0.42, C('#3a3d46'), ry); k.st.box(cx, 0.22, cz, 0.3, 0.44, 0.3, MET, ry);
      k.st.box(cx + ca * 0.2, 0.72, cz + sa * 0.2, 0.42, 0.5, 0.05, C('#3a3d46'), ry);
    }
    const col = C(k.dpick(UMB), 0.8);
    k.st.t(hi ? 'cyl6' : 'box', x, 1.35, z, 0.05, 2.7, 0.05, MET); k.st.t('cone', x, 2.62, z, 2.7, 0.6, 2.7, col);
    k.gl.t(k.sp, x, 2.18, z, 0.2, 0.2, 0.2, C('#ffe6c0', 2.0));
    if (hi) k.gl.t('torus', x, 2.33, z, 2.62, 2.62, 0.4, C(k.dpick(NEON), 1.6), 0, Math.PI / 2);
    if (hi) k.ad.radial(x, 0.115, z, 2.6, C('#ffcf90', 0.2), 12, 0.45);
    W.add(x - 0.5, 0, z - 0.5, x + 0.5, 0.8, z + 0.5);
  }
  if (k.low) return;
  // festoon strands: obelisk (y 13) → each globe-lamp pole (y 4.9), sagging, bulbs on every segment
  const BUL = ['#ffd27a', '#ff7ad8', '#7af0ff', '#ffe9b0'];
  const seg = hi ? 12 : 6;
  for (const [lx, lz] of hi ? [[-16.8, -1], [16.8, -1], [-8, -16.8], [8, -16.8], [-8, 16.8], [8, 16.8]] : [[-16.8, -1], [16.8, -1], [-8, -16.8], [8, -16.8]]) {
    const L = Math.hypot(lx, lz), ax = (lx / L) * 1.62, az = (lz / L) * 1.62, ay = 13, by = 4.9, sag = 1.6;
    let px = ax, py = ay, pz = az;
    for (let s = 1; s <= seg; s++) {
      const t = s / seg, x = ax + (lx - ax) * t, z = az + (lz - az) * t, y = ay + (by - ay) * t - sag * Math.sin(Math.PI * t);
      if (hi) k.st.slab(px, py, pz, x, y, z, 0.035, 0.035, C('#1a1c22'));
      if (s < seg) k.gl.box(x, y - 0.12, z, 0.17, 0.2, 0.17, C(BUL[s % BUL.length], 2.2));
      px = x; py = y; pz = z;
    }
  }
}

/** 'high' only, purely visual: power cables / festoon strings across the streets between building faces, some with bulbs or lanterns */
function streetCables(k) {
  if (k.q !== 'high') return;
  const d = k.d, WIRE = C('#15161a');
  const hAt = (x, z) => { let h = 0; for (const r of k.rects) if (x > r.x0 && x < r.x1 && z > r.z0 && z < r.z1 && r.h > h) h = r.h; return h; };
  const cable = (ax, az, bx, bz, runX) => {
    const y = d(7.0, 9.8), sag = d(0.4, 1.1), ha = hAt(ax, az), hb = hAt(bx, bz);
    if (ha < y + 1 || hb < y + 1) return;
    k.nCables = (k.nCables || 0) + 1;
    const kind = d(0, 1), n = 12, yb = y + d(-1, 1);
    let px = ax, py = y, pz = az;
    for (let s = 1; s <= n; s++) {
      const t = s / n, x = ax + (bx - ax) * t, z = az + (bz - az) * t, yy = y + (yb - y) * t - sag * Math.sin(Math.PI * t);
      k.st.slab(px, py, pz, x, yy, z, 0.07, 0.07, WIRE);
      if (kind < 0.45 && s < n) k.gl.box(x, yy - 0.12, z, 0.22, 0.26, 0.22, C(k.dpick(['#ffd27a', '#ff7ad8', '#7af0ff', '#ffe9b0']), 2.0));
      else if (kind < 0.6 && (s === 4 || s === 8)) { k.st.box(x, yy - 0.35, z, 0.03, 0.5, 0.03, WIRE); k.gl.t('sph', x, yy - 0.8, z, 0.55, 0.7, 0.55, C(k.dpick(['#ff5a3a', '#ffb347', '#ff3fb0']), 1.6)); }
      px = x; py = yy; pz = z;
    }
    if (kind >= 0.6 && kind < 0.75) { // a second, parallel power line
      const ox = runX ? 0 : 0.35, oz = runX ? 0.35 : 0;
      k.st.slab(ax + ox, y + 0.5, az + oz, (ax + bx) / 2 + ox, (y + yb) / 2 + 0.5 - sag, (az + bz) / 2 + oz, 0.06, 0.06, WIRE);
      k.st.slab((ax + bx) / 2 + ox, (y + yb) / 2 + 0.5 - sag, (az + bz) / 2 + oz, bx + ox, yb + 0.5, bz + oz, 0.06, 0.06, WIRE);
    }
  };
  for (const c of M_XS) for (let z = -128; z < 88; z += d(12, 22)) { if (M_ZS.some((zz) => Math.abs(zz - z) < 10)) continue; cable(c - 8.4, z, c + 8.4, z + d(-2, 2), true); }
  for (const c of M_ZS) for (let x = -128; x < 128; x += d(12, 22)) { if (M_XS.some((xx) => Math.abs(xx - x) < 10)) continue; cable(x, c - 8.4, x + d(-2, 2), c + 8.4, false); }
}

function buildMetropol(quality) {
  const q = resolveQuality(quality);
  const k = makeKit('metropol', q, 0x4d3e7a, M_HALF, terrainM);
  k.warn = [];
  const R = k.r;
  setupScene(k, { fog: '#2a2148', fogDensity: 0.0052, haze: C('#4a3070', 0.85), hazeK: 0.0085, hemi: ['#6a72b8', '#2a2030', 0.85], amb: ['#3a3456', 0.35], sun: ['#aab8ff', 0.9], sunDir: [-0.45, 0.85, 0.32] });
  skyDome(k, { top: C('#03040c'), mid: C('#12123a'), hor: C('#5a3a72'), moonDir: [-0.45, 0.42, 0.62], moonCol: C('#dfe6ff'), stars: 1, glow: C('#ff4fa8', 0.22), smoke: 0.45, smokeCol: C('#2c2048') }, k.low);

  // ── ground, roads, markings
  k.st.mm(-178, -0.4, -178, 178, 0, 112.4, C('#24252c'));
  const SW = C('#4a4c55'), CURB = C('#6a6c75'), MARK = C('#c9c9b8'), YEL = C('#e0b020');
  for (const [x0, x1] of M_BX) for (const [z0, z1] of M_BZ) k.st.mm(x0 - 2, 0, z0 - 2, x1 + 2, 0.06, z1 + 2, SW);
  // edge strips sidewalks
  k.st.mm(-142, 0, -142, -126 + 2, 0.06, 94 + 2, SW); k.st.mm(126 - 2, 0, -142, 142, 0.06, 94 + 2, SW); k.st.mm(-142, 0, -142, 142, 0.06, -126 + 2, SW);
  // quay
  k.st.mm(-142, 0, 104, 142, 0.07, 112.2, C('#55534e'));
  for (let x = -138; x < 140; x += 4) k.st.mm(x, 0.07, 104, x + 0.08, 0.075, 112.2, C('#45433f'));
  // street surface (lane dashes, zebras, puddles, pavers, plaza mosaic are drawn by the ground shader → no marking boxes)
  const gq = [[-142, -142, 142, 104, 0.004, 0]];
  for (const [x0, x1] of M_BX) for (const [z0, z1] of M_BZ) gq.push([x0 - 2, z0 - 2, x1 + 2, z1 + 2, 0.064, 1]);
  gq.push([-142, -142, -124, 96, 0.064, 1], [124, -142, 142, 96, 0.064, 1], [-124, -142, 124, -124, 0.064, 1], [-18, -18, 18, 18, 0.104, 2]);
  { const gm = new THREE.Mesh(groundGeo(gq), groundMat(k)); gm.name = 'street'; gm.receiveShadow = k.shadows; k.scene.add(gm); }

  // ── boundary walls (invisible) + tunnel facades at street ends
  const W = k.world;
  W.add(-M_HALF - 3, -20, -M_HALF - 3, -M_HALF, 400, M_HALF + 3); W.add(M_HALF, -20, -M_HALF - 3, M_HALF + 3, 400, M_HALF + 3);
  W.add(-M_HALF - 3, -20, -M_HALF - 3, M_HALF + 3, 400, -M_HALF); W.add(-M_HALF - 3, -20, M_HALF, M_HALF + 3, 400, M_HALF + 3);
  const TUN = C('#1b1d24'), TGL = C('#ff9d2e', 2.2);
  for (const x of M_XS) { k.st.mm(x - 8, 0, -150, x + 8, 13, -141, TUN); k.st.mm(x - 6, 0, -141.2, x + 6, 7, -141.05, C('#050507')); k.gl.mm(x - 6.3, 7, -141.15, x + 6.3, 7.35, -141.0, TGL); }
  for (const z of [...M_ZS, M_ZH]) for (const sg of [-1, 1]) {
    k.st.mm(sg * 141, 0, z - 8, sg * 150, 13, z + 8, TUN); k.st.mm(sg * 141.05, 0, z - 6, sg * 141.2, 7, z + 6, C('#050507'));
    k.gl.mm(sg * 141.0, 7, z - 6.3, sg * 141.15, 7.35, z + 6.3, TGL);
  }

  // ── blocks
  const DT = ['#26344a', '#2e4660', '#373c50', '#20303e', '#3c4c66', '#2a4250', '#454858', '#1e2a3a'];
  const MID = ['#6a5a50', '#5a5f66', '#7a6a5a', '#4f5560', '#6e6258', '#585068', '#7d7466', '#5e6a6e'];
  const signsOn = [];
  // small neon shop signs above the awnings (decor stream; high: with backing, medium: plain)
  const shopSigns = (b, bx0, bz0, bx1, bz1) => {
    if (k.low) return;
    const sides = [];
    if (b.x0 - bx0 < 3) sides.push([-1, 0]); if (bx1 - b.x1 < 3) sides.push([1, 0]);
    if (b.z0 - bz0 < 3) sides.push([0, -1]); if (bz1 - b.z1 < 3) sides.push([0, 1]);
    for (const [nx, nz] of sides) {
      const fw = nx ? b.z1 - b.z0 : b.x1 - b.x0, n = Math.floor(fw / 4);
      for (let i = 0; i < n; i++) {
        if (k.dr() > k.Q(0, 0.16, 0.34)) continue;
        const off = -fw / 2 + (i + 0.5) * 4, fx = nx > 0 ? b.x1 : nx < 0 ? b.x0 : (b.x0 + b.x1) / 2 + off, fz = nz > 0 ? b.z1 : nz < 0 ? b.z0 : (b.z0 + b.z1) / 2 + off;
        facadeSign(k, nx ? fx : fx, 3.95, nz ? fz : fz, nx, nz, 3.3, Math.floor(k.dr() * SIGN_TEXTS_M.length), C(k.dpick(NEON)), k.dr(), k.q === 'high');
      }
    }
  };
  const addSigns = (b, bx0, bz0, bx1, bz1) => {
    shopSigns(b, bx0, bz0, bx1, bz1);
    const hgt = b.h; if (hgt < 9) return;
    const sides = [];
    if (b.x0 - bx0 < 3) sides.push([-1, 0]); if (bx1 - b.x1 < 3) sides.push([1, 0]);
    if (b.z0 - bz0 < 3) sides.push([0, -1]); if (bz1 - b.z1 < 3) sides.push([0, 1]);
    if (!sides.length || k.rnd() > k.Q(0.45, 0.65, 0.75)) return;
    const [nx, nz] = k.pick(sides), slot = k.ri(0, SIGN_TEXTS_M.length - 1), col = C(k.pick(NEON), 1.0), seed = k.rnd();
    const fw = nx ? b.z1 - b.z0 : b.x1 - b.x0;
    const fx = nx > 0 ? b.x1 : nx < 0 ? b.x0 : (b.x0 + b.x1) / 2, fz = nz > 0 ? b.z1 : nz < 0 ? b.z0 : (b.z0 + b.z1) / 2;
    if (k.rnd() < 0.42 && hgt > 14) {
      const len = Math.min(8, hgt - 6), off = (fw / 2 - 1.2) * (k.rnd() < 0.5 ? -1 : 1);
      bladeSign(k, fx + (nx ? 0 : off), R(5.5, Math.max(6, hgt - len - 1)) + len / 2, fz + (nz ? 0 : off), nx, nz, len, slot, col, seed);
    } else {
      const w = Math.min(fw - 2, R(6, 10));
      facadeSign(k, fx, R(4.2, Math.min(hgt - 3, 18)), fz, nx, nz, w, slot, col, seed);
    }
    signsOn.push(b);
  };
  const tower = (x0, z0, x1, z1, h, col, dt, bx0, bz0, bx1, bz1) => {
    let top;
    if (h > 42 && x1 - x0 > 11 && z1 - z0 > 11 && k.rnd() < 0.72) {
      const h1 = Math.round(h * R(0.5, 0.72)), ins = R(2, 3.2);
      const base = bld(k, x0, z0, x1, z1, h1, col);
      roofClutter(k, { x0, z0, x1, z1, h: h1 }, 0.6);
      top = bld(k, x0 + ins, z0 + ins, x1 - ins, z1 - ins, h - h1, mixC(col, C('#8090a8'), 0.15), h1, false);
      k.rects[k.rects.length - 1].h = h;
      addSigns(base, bx0, bz0, bx1, bz1);
    } else { top = bld(k, x0, z0, x1, z1, h, col); addSigns(top, bx0, bz0, bx1, bz1); }
    if (dt) {
      const gc = C(k.pick(NEON), 2.2), t = top;
      k.gl.mm(t.x0 - 0.05, t.h - 0.35, t.z0 - 0.05, t.x1 + 0.05, t.h - 0.15, t.z0 + 0.12, gc); k.gl.mm(t.x0 - 0.05, t.h - 0.35, t.z1 - 0.12, t.x1 + 0.05, t.h - 0.15, t.z1 + 0.05, gc);
      k.gl.mm(t.x0 - 0.05, t.h - 0.35, t.z0, t.x0 + 0.12, t.h - 0.15, t.z1, gc); k.gl.mm(t.x1 - 0.12, t.h - 0.35, t.z0, t.x1 + 0.05, t.h - 0.15, t.z1, gc);
    }
    if (h > 80 && k.rnd() < 0.5) {
      const cx = (top.x0 + top.x1) / 2, cz = (top.z0 + top.z1) / 2, sh = R(8, 16);
      solid(k, cx - 0.7, top.h, cz - 0.7, cx + 0.7, top.h + sh, cz + 0.7, C('#5a6070'));
      k.gl.box(cx, top.h + sh + 0.4, cz, 0.5, 0.8, 0.5, C('#ff3040', 2));
      k.warn.push([cx, top.h + sh + 1.0, cz]);
    } else roofClutter(k, top, 1);
    return top;
  };
  const lotsOf = (x0, z0, x1, z1) => {
    const w = x1 - x0, d = z1 - z0, rr = k.rnd();
    if (w < 30 || d < 30) {
      if (w >= 30) return rr < 0.6 ? [[x0, z0, x0 + 16, z1], [x1 - 16, z0, x1, z1]] : [[x0, z0, x1, z1]];
      return [[x0, z0, x1, z1]];
    }
    if (rr < 0.6) return [[x0, z0, x0 + 16, z0 + 16], [x1 - 16, z0, x1, z0 + 16], [x0, z1 - 16, x0 + 16, z1], [x1 - 16, z1 - 16, x1, z1]];
    if (rr < 0.85) return [[x0, z0, x1, z0 + 16], [x0, z1 - 16, x1, z1]];
    return [[x0, z0, x1, z1]];
  };

  let zirve = null;
  const oldtown = {};
  M_BX.forEach(([bx0, bx1], i) => M_BZ.forEach(([bz0, bz1], j) => {
    const dist = mDistrict(i, j);
    if (dist === 'downtown' || dist === 'mid') {
      for (const [x0, z0, x1, z1] of lotsOf(bx0, bz0, bx1, bz1)) {
        const ins = R(1.2, 2.2), big = (x1 - x0) * (z1 - z0) > 600;
        const h = dist === 'downtown' ? Math.round(R(42, 112) * (big ? 1.1 : 1)) : Math.round(R(13, 38));
        tower(x0 + ins, z0 + ins, x1 - ins, z1 - ins, h, C(k.pick(dist === 'downtown' ? DT : MID)), dist === 'downtown', bx0, bz0, bx1, bz1);
      }
    } else if (dist === 'landmark') {
      // Zirve Kulesi: the tallest tower with stacked setbacks + spire
      const b1 = bld(k, -12, -108, 12, -84, 72, C('#22324c'));
      roofClutter(k, { x0: -12, z0: -108, x1: 12, z1: -84, h: 72 }, 0.5);
      bld(k, -8, -104, 8, -88, 46, C('#2a3c58'), 72, false);
      const b3 = bld(k, -5, -101, 5, -91, 14, C('#34486a'), 118, false);
      k.rects.push({ x0: -12, z0: -108, x1: 12, z1: -84, h: 132 });
      solid(k, -0.8, 132, -96.8, 0.8, 152, -95.2, C('#8090a0'));
      k.gl.box(0, 152.6, -96, 0.7, 1.2, 0.7, C('#ff3040', 2.5)); k.warn.push([0, 153.4, -96], [-11.5, 72.6, -107.5], [11.5, 72.6, -84.5]);
      for (const [y, a, b] of [[72, 12, 12], [118, 8, 8], [132, 5, 5]]) {
        const gc = C('#29e8ff', 2.4);
        k.gl.mm(-a - 0.06, y - 0.4, -96 - b - 0.06, a + 0.06, y - 0.15, -96 - b + 0.1, gc); k.gl.mm(-a - 0.06, y - 0.4, -96 + b - 0.1, a + 0.06, y - 0.15, -96 + b + 0.06, gc);
        k.gl.mm(-a - 0.06, y - 0.4, -96 - b, -a + 0.1, y - 0.15, -96 + b, gc); k.gl.mm(a - 0.1, y - 0.4, -96 - b, a + 0.06, y - 0.15, -96 + b, gc);
      }
      facadeSign(k, 0, 20, -84, 0, 1, 16, 10, C('#29e8ff'), 0.1);
      // entrance canopy + forecourt planters
      k.st.mm(-6, 4.2, -84, 6, 4.5, -80.5, C('#3a3f4a')); k.gl.mm(-6, 4.15, -80.6, 6, 4.25, -80.4, C('#ffe9b0', 2));
      for (const x of [-16, 16]) solid(k, x - 1, 0, -82, x + 1, 0.7, -80, C('#4a4f58'));
      zirve = { b1, b3 };
      k.landmarks.push({ name: 'Zirve Kulesi', x: 0, z: -96 });
    } else if (dist === 'warehouse') {
      const lots = k.rnd() < 0.5 ? [[bx0, bz0, bx1, bz1]] : [[bx0, bz0, bx0 + 16, bz1], [bx1 - 16, bz0, bx1, bz1]];
      lots.forEach(([x0, z0, x1, z1], li) => {
        const h = i === 2 && li === 0 ? 8.1 : Math.round(R(8, 12));
        const b = bld(k, x0 + 1, z0 + 1, x1 - 1, z1 - 1, h, C(k.pick(['#5a4a3c', '#4c5258', '#6a5240', '#3e4a50'])));
        for (let x = b.x0 + 2; x < b.x1 - 4; x += 6) { k.st.mm(x, 0, b.z1, x + 4, 4.5, b.z1 + 0.15, C('#3a3c42')); k.gl.mm(x, 4.55, b.z1 + 0.02, x + 4, 4.7, b.z1 + 0.2, C('#ffb347', 2)); }
        roofClutter(k, b, 0.7);
        if (i === 2 && li === 0) {
          stairs(k, b.x0 - 0.9, b.z1 - 0.6, '-z', 1.6, 18, 0.45, 0.62); // up to the roof (8.1)
          oldtown.whRoof = b;
        }
      });
    } else if (dist === 'oldtown') {
      if (j === 3) {
        // parkour quarter: four low roofs joined by ramps
        const A = bld(k, -112, 32, -100, 44, 4.5, C('#7a5a48')), B = bld(k, -92, 32, -80, 44, 6.3, C('#6a5c50'));
        const D = bld(k, -92, 52, -80, 64, 9.9, C('#5c5248')), Cc = bld(k, -112, 52, -100, 64, 8.1, C('#76604e'));
        stairs(k, -113, 32.6, '+z', 1.6, 10, 0.45, 0.65);
        ramp(k, -100, 4.5, 38, -92, 6.3, 38, 2.2, C('#6a5038'));
        ramp(k, -86, 6.3, 44, -86, 9.9, 52, 2.2, C('#6a5038'));
        ramp(k, -92, 9.9, 58, -100, 8.1, 58, 2.2, C('#6a5038'));
        // water tower on D (two jumps)
        solid(k, -85.0, 9.9, 59.6, -81.6, 11.3, 63.0, C('#5a3a2a'));
        solid(k, -84.0, 11.3, 60.6, -82.6, 12.8, 62.0, C('#8a5a3a'));
        k.st.mm(-84.1, 12.8, 60.5, -82.5, 12.86, 62.1, C('#6a4a32'));
        for (const b of [A, B, Cc]) roofClutter(k, b, 0.5);
        facadeSign(k, -86, 4.5, 64, 0, 1, 8, 28, C('#7cff4a'), 0.9); facadeSign(k, -106, 3.4, 32, 0, -1, 8, 6, C('#b04dff'), 0.5);
        // string lights between roofs
        for (let t = 0; t <= 1.0001; t += 0.08) k.gl.box(-100 + 8 * t, 7.2 - Math.sin(t * Math.PI) * 0.8, 46, 0.18, 0.18, 0.18, C(k.pick(['#ffd27a', '#ff7ad8', '#7af0ff']), 2.2));
        Object.assign(oldtown, { A, B, Cc, D });
        k.landmarks.push({ name: 'Eski Mahalle', x: -96, z: 48 });
      } else {
        const E = bld(k, -112, 80, -100, 92, 5.4, C('#6a5040')), F = bld(k, -92, 80, -80, 92, 7.2, C('#5a5a54'));
        stairs(k, -98.9, 80.4, '+z', 1.6, 12, 0.45, 0.62);
        ramp(k, -100, 5.4, 90, -92, 7.2, 90, 2.2, C('#6a5038'));
        roofClutter(k, F, 0.6);
        Object.assign(oldtown, { E, F });
      }
    }
  }));

  // edge ring of tall buildings
  const edgeSeg = (ranges) => ranges;
  const XR = edgeSeg([[-140, -126], ...M_BX, [126, 140]]), ZR = edgeSeg([[-140, -126], ...M_BZ]);
  for (const [x0, x1] of XR) tower(x0 + 1, -139, x1 - 1, -127, Math.round(R(20, 64)), C(k.pick(MID)), false, x0, -140, x1, -126);
  for (const sg of [-1, 1]) for (const [z0, z1] of ZR.slice(1)) {
    const x0 = sg < 0 ? -139 : 127, x1 = sg < 0 ? -127 : 139;
    tower(x0, z0 + 1, x1, z1 - 1, Math.round(R(18, 60)), C(k.pick(MID)), false, sg < 0 ? -140 : 126, z0, sg < 0 ? -126 : 140, z1);
  }

  // distant skyline beyond the walls (instanced in the same window-shader mesh, no colliders) + far land strips
  {
    const nSky = k.Q(28, 56, 96);
    for (let n = 0; n < nSky; n++) {
      const side = n % 4, t = k.d(-1, 1), dep = k.d(158, side === 3 ? 330 : 280);
      let x, z;
      if (side === 0) { x = -dep; z = t * 240; } else if (side === 1) { x = dep; z = t * 240; } else if (side === 2) { x = t * 280; z = -dep; } else { x = t * 300; z = k.d(250, 330); }
      if (side !== 3 && z > 100) z = 100 - k.d(0, 40);
      const sx = k.d(10, 26), sz = k.d(10, 26), h = Math.round(k.d(24, 150) * (1 - Math.abs(t) * 0.35));
      k.blds.push({ x, y: 0, z, sx, sy: h, sz, rx: 0, ry: 0, rz: 0, col: C(k.dpick([...DT, ...MID])) });
      if (h > 90 && k.dr() < 0.5) k.gl.box(x, h + 1.5, z, 0.8, 3, 0.8, C('#ff3040', 1.6));
    }
    k.st.mm(-320, -0.6, 225, 320, 0.0, 360, C('#16161c'));
    k.st.mm(-320, -0.6, -320, -178, 0, 112.4, C('#18181e')); k.st.mm(178, -0.6, -320, 320, 0, 112.4, C('#18181e')); k.st.mm(-178, -0.6, -320, 178, 0, -178, C('#18181e'));
  }

  // ── central plaza "Nova Meydanı"
  k.st.mm(-18, 0.06, -18, 18, 0.1, 18, C('#6c6a72'));
  solid(k, -5, 0, -5, 5, 0.6, 5, C('#4a4854')); solid(k, -3.5, 0.6, -3.5, 3.5, 1.2, 3.5, C('#5a5864'));
  k.st.mm(-5.12, 0.49, -5.12, 5.12, 0.59, 5.12, C('#8a7448')); k.st.mm(-3.6, 1.09, -3.6, 3.6, 1.19, 3.6, C('#8a7448'));
  if (!k.low) { k.gl.mm(-5.16, 0.3, -5.16, 5.16, 0.34, 5.16, C('#29e8ff', 1.2)); k.gl.mm(-3.64, 0.9, -3.64, 3.64, 0.93, 3.64, C('#29e8ff', 1.2)); }
  solid(k, -1.5, 1.2, -1.5, 1.5, 28, 1.5, C('#3a3e4c'));
  k.st.t('pyr', 0, 29.5, 0, 3, 3, 3, C('#c8b070'));
  for (const [x, z] of [[-1.55, -1.55], [1.55, -1.55], [-1.55, 1.55], [1.55, 1.55]]) k.gl.box(x, 14.6, z, 0.12, 26.6, 0.12, C('#29e8ff', 2.6));
  for (const fx of [-11, 11]) {
    const c = C('#55535e');
    solid(k, fx - 3.5, 0, 4.5, fx + 3.5, 0.7, 5, c); solid(k, fx - 3.5, 0, 11, fx + 3.5, 0.7, 11.5, c);
    solid(k, fx - 3.5, 0, 5, fx - 3, 0.7, 11, c); solid(k, fx + 3, 0, 5, fx + 3.5, 0.7, 11, c);
    k.wat.mm(fx - 3, 0.45, 5, fx + 3, 0.5, 11, [1, 1, 1]);
    k.st.t('cyl', fx, 1.0, 8, 0.8, 2.0, 0.8, C('#6a6874')); k.gl.t('cyl', fx, 2.4, 8, 0.3, 1.0, 0.3, C('#8ff4ff', 2.0));
    k.emit.steam.push({ x: fx, y: 2.6, z: 8, n: 10, mist: true });
  }
  for (const [x, z, ry] of [[-15, -6, 0], [-15, 6, 0], [15, -6, 0], [15, 6, 0], [-6, -15, Math.PI / 2], [6, -15, Math.PI / 2]]) {
    k.st.box(x, 0.45, z, 0.5, 0.1, 2.4, C('#6a4a30'), ry); k.st.box(x, 0.22, z, 0.4, 0.44, 0.2, C('#3a3a40'), ry);
  }
  // plaza dressing: glowing bollard ring, globe lamps with banners and pools, flower beds, info pillars, obelisk uplight pools
  if (!k.low) for (const sgn of [-1, 1]) for (let a = -16.5; a <= 16.6; a += 3) {
    if (Math.abs(a) < 5) continue;
    for (const [x, z] of [[sgn * 17.5, a], [a, sgn * 17.5]]) { k.st.t(k.cy, x, 0.55, z, 0.24, 0.9, 0.24, C('#3a3d46')); k.gl.t(k.cy, x, 1.02, z, 0.25, 0.06, 0.25, C('#7af0ff', 1.5)); if (k.q === 'high') k.ad.radial(x, 0.11, z, 1.4, C('#3ad8ff', 0.12), 8, 0.4); }
  }
  for (const [x, z, bc] of [[-16.8, -1, '#ff2fa0'], [16.8, -1, '#29e8ff'], [-8, -16.8, '#ffe23a'], [8, -16.8, '#b04dff'], [-8, 16.8, '#29e8ff'], [8, 16.8, '#ff2fa0']]) {
    k.st.t(k.cy, x, 0.3, z, 0.5, 0.6, 0.5, C('#4a4e58')); k.st.t('cyl6', x, 2.6, z, 0.18, 4.6, 0.18, C('#2e3139'));
    k.gl.t(k.sp, x, 5.1, z, 0.7, 0.7, 0.7, C('#ffe6c0', 1.8)); if (!k.low) k.st.t(k.cy, x, 4.75, z, 0.5, 0.08, 0.5, C('#2e3139'));
    k.st.box(x + (Math.abs(x) > 10 ? -Math.sign(x) * 0.42 : 0), 3.2, z + (Math.abs(x) > 10 ? 0 : -Math.sign(z) * 0.42), Math.abs(x) > 10 ? 0.62 : 0.04, 1.8, Math.abs(x) > 10 ? 0.04 : 0.62, C(bc, 0.55));
    k.ad.radial(x, 0.11, z, 5.5, C('#ffcf90', 0.28), k.Q(8, 10, 16), 0.4);
  }
  for (const [x, z] of [[-9, -9], [9, -9]]) {
    k.st.mm(x - 2.2, 0.1, z - 1.0, x + 2.2, 0.45, z + 1.0, C('#5a5862'));
    k.st.mm(x - 2.0, 0.45, z - 0.8, x + 2.0, 0.5, z + 0.8, C('#2a2018'));
    for (let i = 0; i < k.Q(4, 8, 18); i++) k.st.t(k.sp, x + k.d(-1.8, 1.8), 0.62, z + k.d(-0.6, 0.6), 0.32, 0.26, 0.32, C(k.dpick(['#ff4f9a', '#ffd23f', '#c86bff', '#ff7a3a', '#2e7a3c', '#3c8a44'])));
  }
  if (!k.low) for (const [x, z] of [[-12.5, 14.5], [12.5, -13]]) {
    k.st.t(k.cy, x, 1.1, z, 0.7, 2.2, 0.7, C('#2a2c34')); k.gl.t(k.cy, x, 1.5, z, 0.72, 0.9, 0.72, C('#29e8ff', 0.9)); if (k.q === 'high') k.gl.t('torus', x, 2.35, z, 1.1, 1.1, 1.1, C('#ff2fa0', 1.8), 0, Math.PI / 2);
    k.ad.radial(x, 0.11, z, 3.0, C('#29e8ff', 0.16), 8, 0.4);
  }
  for (const [x, z] of [[-6.6, 0], [6.6, 0], [0, -6.6], [0, 6.6]]) k.ad.radial(x, 0.115, z, 3.4, C('#29e8ff', 0.2), k.Q(6, 8, 12), 0.35);
  // holo rings around the obelisk (own meshes, rotated in update)
  const ringMat = new THREE.MeshBasicMaterial({ color: new THREE.Color('#29e8ff').multiplyScalar(2.2), toneMapped: false, transparent: true, opacity: 0.8, blending: THREE.AdditiveBlending, depthWrite: false });
  const ringGeo = new THREE.TorusGeometry(6.2, 0.1, k.q === 'high' ? 6 : 4, k.q === 'high' ? 64 : 40); // thin: 4×40 reads the same on phones
  const ring1 = new THREE.Mesh(ringGeo, ringMat); ring1.position.set(0, 17, 0); ring1.rotation.x = Math.PI / 2;
  const ring2 = new THREE.Mesh(new THREE.TorusGeometry(4.4, 0.08, k.q === 'high' ? 6 : 4, k.q === 'high' ? 48 : 28), ringMat); ring2.position.set(0, 21.5, 0); ring2.rotation.x = Math.PI / 2 + 0.3;
  ring1.name = 'holoRing1'; ring2.name = 'holoRing2';
  k.scene.add(ring1, ring2);
  k.landmarks.push({ name: 'Nova Meydanı', x: 0, z: 0 });
  plazaDress(k);

  // ── park "Işık Parkı"
  k.st.mm(30, 0.06, -66, 66, 0.1, -30, C('#2f5a34'));
  k.st.mm(46.5, 0.1, -66, 49.5, 0.12, -30, C('#7a7064')); k.st.mm(30, 0.1, -49.5, 66, 0.12, -46.5, C('#7a7064'));
  k.wat.t('disc', 48, 0.13, -48, 14, 1, 14, [1, 1, 1]);
  for (let i = 0; i < 18; i++) { const a = (i / 18) * TAU; k.st.box(48 + Math.cos(a) * 7.3, 0.2, -48 + Math.sin(a) * 7.3, 1.4, 0.35, 0.8, C('#7c7a80'), -a); }
  // gazebo
  for (const [x, z] of [[33.5, -39], [38.5, -39], [33.5, -34], [38.5, -34]]) solid(k, x - 0.25, 0, z - 0.25, x + 0.25, 3.3, z + 0.25, C('#d8d0c0'));
  k.st.t('pyr', 36, 4.3, -36.5, 7.6, 2.0, 7.6, C('#6a3a5a')); k.st.mm(32.6, 3.3, -40, 39.4, 3.5, -33, C('#d8d0c0'));
  k.gl.mm(32.7, 3.25, -39.9, 39.3, 3.3, -33.1, C('#ffd9a0', 1.6));
  // statue "Bilinmeyen Kahraman"
  solid(k, 58, 0, -62, 62, 1.6, -58, C('#8a8a90'));
  k.st.box(60, 2.9, -60, 0.9, 2.6, 0.6, C('#b08d57')); k.st.box(60, 4.5, -60, 0.6, 0.6, 0.6, C('#b08d57'));
  k.st.box(59.2, 3.6, -60, 0.3, 1.8, 0.3, C('#b08d57'), 0, 0, 0.5); k.st.box(60.9, 4.3, -60, 0.3, 1.6, 0.3, C('#b08d57'), 0, 0, -0.9);
  k.st.slab(60, 4.2, -60.3, 60, 1.8, -61.6, 1.6, 0.08, C('#7a1f2a'));
  // trees (instanced)
  const trees = [];
  const tryTree = (x, z) => { if (Math.hypot(x - 48, z + 48) < 9.5 || Math.abs(x - 48) < 2.6 || Math.abs(z + 48) < 2.6) return; if (x > 31 && x < 41 && z > -42 && z < -31) return; if (x > 56 && z < -56) return; trees.push([x, z]); };
  for (let n = 0; n < k.Q(30, 44, 56); n++) tryTree(R(31.5, 64.5), R(-64.5, -31.5));
  for (const [x, z] of [[-15, -15], [15, -15], [-15, 15], [15, 15]]) { solid(k, x - 1.2, 0, z - 1.2, x + 1.2, 0.6, z + 1.2, C('#5a5a62')); trees.push([x, z, 0.6]); }
  const trunkM = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.18, 0.28, 1, 6).translate(0, 0.5, 0), new THREE.MeshLambertMaterial(), trees.length);
  const crownG = new THREE.IcosahedronGeometry(1, k.q === 'high' ? 1 : 0);
  if (k.q === 'high') { const pa = crownG.attributes.position; for (let i = 0; i < pa.count; i++) { _v.fromBufferAttribute(pa, i); const f = 0.82 + 0.3 * Math.abs(Math.sin(_v.x * 5.1 + _v.y * 3.7) * Math.cos(_v.z * 4.3 - _v.y * 2.1)); pa.setXYZ(i, _v.x * f, _v.y * f * (_v.y < 0 ? 0.75 : 1), _v.z * f); } crownG.computeVertexNormals(); }
  const crownM = new THREE.InstancedMesh(crownG, new THREE.MeshLambertMaterial({ flatShading: true }), trees.length);
  const tc = new THREE.Color();
  trees.forEach(([x, z, y0 = 0], i) => {
    const s = R(0.8, 1.3), th = 2.4 * s;
    trunkM.setMatrixAt(i, _m4.compose(_p.set(x, y0, z), _q.identity(), _s.set(1, th, 1)));
    trunkM.setColorAt(i, tc.set('#5a3e2a'));
    _e.set(R(0, 1), R(0, 6), 0); _q.setFromEuler(_e);
    crownM.setMatrixAt(i, _m4.compose(_p.set(x, y0 + th + 1.1 * s, z), _q, _s.set(1.9 * s, 1.6 * s, 1.9 * s)));
    crownM.setColorAt(i, tc.set(k.rnd() < 0.18 ? '#d86aa8' : k.pick(['#2e7a3c', '#3c8a44', '#24603a', '#4a9a4a'])));
    W.add(x - 0.3, y0, z - 0.3, x + 0.3, y0 + th, z + 0.3);
  });
  trunkM.castShadow = crownM.castShadow = k.shadows; trunkM.name = 'treeTrunks'; crownM.name = 'treeCrowns';
  k.scene.add(trunkM, crownM);
  k.landmarks.push({ name: 'Işık Parkı', x: 48, z: -48 });

  // ── neon market "Neon Çarşı"
  k.st.mm(-66, 0.06, 30, -30, 0.1, 66, C('#3a3446'));
  for (let x = -64; x < -30; x += 4) for (let z = 32; z < 66; z += 4) if (((x + z) / 4) % 2 === 0) k.st.mm(x, 0.1, z, x + 4, 0.105, z + 4, C('#463e56'));
  const stallCols = ['#ff2fa0', '#29e8ff', '#ffe23a', '#7cff4a', '#ff6a2a', '#b04dff'];
  for (let a = 0; a < 3; a++) for (let b = 0; b < 3; b++) {
    const x = -58 + a * 10, z = 38 + b * 9; if (a === 1 && b === 1) continue;
    solid(k, x - 1.6, 0, z - 0.6, x + 1.6, 1.05, z + 0.6, C('#5a4a3a'));
    k.st.mm(x - 2, 2.6, z - 1.4, x + 2, 2.75, z + 1.4, C(stallCols[(a * 3 + b) % stallCols.length], 0.8));
    for (const [px, pz] of [[-1.9, -1.3], [1.9, -1.3], [-1.9, 1.3], [1.9, 1.3]]) k.st.box(x + px, 1.3, z + pz, 0.1, 2.6, 0.1, C('#2a2a30'));
    k.gl.mm(x - 2, 2.52, z + 1.32, x + 2, 2.6, z + 1.42, C(stallCols[(a + b) % stallCols.length], 2.4));
    if (k.rnd() < 0.5) k.emit.steam.push({ x, y: 1.3, z, n: 6 });
  }
  for (let line = 0; line < 4; line++) {
    const z = 34 + line * 9;
    for (let t = 0; t <= 1.0001; t += k.Q(0.08, 0.05, 0.04)) k.gl.box(-64 + 32 * t, 4.6 - Math.sin(t * Math.PI) * 1.1, z, 0.2, 0.2, 0.2, C(k.pick(['#ffd27a', '#ff7ad8', '#7af0ff', '#b9ff7a']), 2.4));
  }
  // food truck
  solid(k, -38, 0, 52, -32, 2.8, 55, C('#d0a020')); k.st.mm(-37.6, 1.2, 51.9, -33, 2.2, 52, C('#1a1a22'));
  k.gl.mm(-37.6, 2.25, 51.85, -33, 2.4, 51.95, C('#ffe9a0', 2)); k.emit.steam.push({ x: -36, y: 3.0, z: 53.5, n: 10 });
  // holo billboard on pillars
  solid(k, -55.6, 0, 63.6, -54.4, 11.5, 64.8, C('#2a2c34')); solid(k, -41.6, 0, 63.6, -40.4, 11.5, 64.8, C('#2a2c34'));
  k.st.mm(-55.5, 3.6, 64.6, -40.5, 11.4, 65.0, C('#14141a'));
  const holo = new THREE.Mesh(new THREE.PlaneGeometry(14, 7), new THREE.ShaderMaterial({ uniforms: { ...fogU(), uTime: k.T }, vertexShader: HOLO_VS, fragmentShader: HOLO_FS, fog: true, transparent: true, depthWrite: false }));
  holo.position.set(-48, 7.5, 64.5); holo.rotation.y = Math.PI; holo.name = 'holoBillboard'; holo.renderOrder = 4;
  k.scene.add(holo);
  facadeSign(k, -48, 12.4, 64.4, 0, -1, 10, 3, C('#ff2fa0'), 0.95, false);
  k.landmarks.push({ name: 'Neon Çarşı', x: -48, z: 48 });

  // ── container yard
  const CONT = ['#b0302a', '#2a5fa0', '#d08a20', '#3a8a4a', '#6a6a72', '#8a3a7a', '#c0c0b8'];
  const rows = [[79, 81.5], [84.5, 87], [88.5, 91]];
  let yardTop = null;
  rows.forEach(([z0, z1], ri) => [[79, 91], [92.5, 104.5], [106, 113]].forEach(([x0, x1], ci) => {
    const n = ri === 0 && ci === 0 ? 2 : k.ri(1, 3);
    for (let s = 0; s < n; s++) {
      const c = C(k.pick(CONT));
      solid(k, x0, s * 2.6, z0, x1, (s + 1) * 2.6, z1, c);
      for (let x = x0 + 0.5; x < x1 - 0.2; x += 0.8) k.st.mm(x, s * 2.6 + 0.1, z0 - 0.04, x + 0.1, (s + 1) * 2.6 - 0.1, z0, mulC(c, 0.7));
    }
    if (ri === 0 && ci === 0) yardTop = { x0, z0, x1, z1, h: n * 2.6 };
    k.rects.push({ x0, z0, x1, z1, h: n * 2.6 });
  }));
  stairs(k, 79.2, 82.3, '+x', 1.6, 12, 5.2 / 12, 0.6, 0, C('#a08a30'));
  k.landmarks.push({ name: 'Konteyner Sahası', x: 96, z: 86 });

  // ── harbour: sea wall, piers, cranes, ship, lighthouse
  const RAIL = C('#9aa0a8');
  const wallSeg = (x0, x1) => { W.add(x0, 0, 111.9, x1, 4, 112.4); for (let x = x0; x < x1; x += 2) k.st.box(x + 0.1, 0.55, 112.15, 0.12, 1.1, 0.12, RAIL); k.st.mm(x0, 1.0, 112.1, x1, 1.08, 112.2, RAIL); };
  let xs = -M_HALF;
  for (const px of M_PIERS) { wallSeg(xs, px - 4); xs = px + 4; }
  wallSeg(xs, M_HALF);
  const railX = (x, z0, z1) => { W.add(x - 0.2, 0, z0, x + 0.2, 4, z1); for (let z = z0; z < z1; z += 2) k.st.box(x, 0.55, z + 0.1, 0.12, 1.1, 0.12, RAIL); k.st.mm(x - 0.05, 1.0, z0, x + 0.05, 1.08, z1, RAIL); };
  for (const px of M_PIERS) {
    k.st.mm(px - 4, -0.5, 112, px + 4, 0, 134, C('#5a4632'));
    for (let z = 113; z < 134; z += 1.2) k.st.mm(px - 4, 0, z, px + 4, 0.01, z + 0.06, C('#3e3022'));
    for (let z = 114; z < 134; z += 5) for (const sx of [-3.5, 3.5]) k.st.t('cyl', px + sx, -2, z, 0.5, 3.4, 0.5, C('#3a2e22'));
    if (px === 0) { railX(px - 4.1, 112, 134); railX(px + 4.1, 112, 119.6); railX(px + 4.1, 122.4, 134); }
    else { railX(px - 4.1, 112, 134); railX(px + 4.1, 112, 134); }
    W.add(px - 4.3, 0, 133.8, px + 4.3, 4, 134.3); k.st.mm(px - 4.1, 1.0, 134, px + 4.1, 1.08, 134.1, RAIL);
    for (const sx of [-3.4, 3.4]) k.gl.box(px + sx, 1.4, 133.6, 0.25, 0.25, 0.25, C('#ffd27a', 2.4));
  }
  // ship "Kızıl Martı" beside pier 0
  const HULL = C('#7a1f24');
  W.add(10, -3, 114.5, 24, 4.6, 141);
  k.st.mm(10, -3, 114.5, 24, 4.6, 141, HULL);
  k.st.mm(10.2, 4.6, 114.7, 23.8, 4.66, 140.8, C('#6a6460'));
  k.st.mm(9.9, -0.6, 114.4, 24.1, 0.1, 141.1, C('#e8e0d0'));
  solid(k, 13, 4.6, 130, 21, 9.4, 137, C('#e0dcd4'));
  for (let x = 13.5; x < 20.6; x += 1.5) k.gl.mm(x, 7.8, 129.96, x + 1.0, 8.8, 130.0, C('#ffe2a0', 1.8));
  k.st.t('cyl', 16, 12, 134, 1.6, 5.2, 1.6, C('#2a2a30')); k.st.t('cyl', 16, 14.7, 134, 1.7, 0.3, 1.7, C('#c0302a'));
  k.emit.smoke.push({ x: 16, y: 15, z: 134, n: 14 });
  k.st.box(17, 13, 122, 0.2, 17, 0.2, C('#c0c0c0')); k.warn.push([17, 21.6, 122]);
  stairs(k, 4.3, 121, '+x', 1.8, 10, 0.46, 0.57, 0, C('#8a8a90'), -2.6);
  stairs(k, 22, 128, '+z', 1.6, 11, 4.8 / 11, 0.7, 4.6, C('#a0a0a8'), 4.6);
  k.landmarks.push({ name: 'Kızıl Martı', x: 17, z: 126 });
  // lighthouse
  solid(k, 81.8, 0, 127.8, 86.2, 22, 132.2, C('#e8e4dc'));
  k.st.t('cyl', 84, 11, 130, 4.4, 22, 4.4, C('#e8e4dc')); for (const y of [5, 11, 17]) k.st.t('cyl', 84, y, 130, 4.5, 2, 4.5, C('#c0302a'));
  k.gl.t('cyl', 84, 23, 130, 2.4, 2, 2.4, C('#fff0b0', 2.4)); k.st.t('cone', 84, 25, 130, 3.4, 2, 3.4, C('#3a3a40'));
  const beam = new THREE.Mesh(new THREE.ConeGeometry(3.5, 60, 16, 1, true).translate(0, -30, 0).rotateZ(Math.PI / 2),
    new THREE.MeshBasicMaterial({ color: new THREE.Color('#fff2c0').multiplyScalar(0.5), transparent: true, opacity: 0.35, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false }));
  beam.position.set(84, 23, 130); beam.name = 'lighthouseBeam'; beam.renderOrder = 6;
  k.scene.add(beam);
  k.landmarks.push({ name: 'Fener', x: 84, z: 130 });
  // gantry cranes
  for (const cx of [-40, 40]) {
    const CR = C('#d0a020');
    for (const [dx, z] of [[-4, 106.6], [4, 106.6], [-4, 110.8], [4, 110.8]]) solid(k, cx + dx - 0.5, 0, z - 0.5, cx + dx + 0.5, 24, z + 0.5, CR);
    k.st.mm(cx - 4.6, 24, 106, cx + 4.6, 25.4, 111.4, CR);
    k.st.mm(cx - 1, 24.4, 98, cx + 1, 25.4, 132, CR);
    k.st.box(cx, 20, 124, 0.1, 9, 0.1, C('#202020')); k.st.mm(cx - 1.4, 15, 122.6, cx + 1.4, 15.6, 125.4, C('#3a3a40'));
    k.warn.push([cx, 26, 108.7], [cx, 25.8, 131.5]);
  }
  // moored boats
  for (const [bx, bz, ry] of [[-60, 122, 0.1], [-104, 126, -0.2], [50, 128, 0.3], [110, 120, 0]]) {
    k.st.box(bx, -0.6, bz, 3.2, 1.4, 8, C(k.pick(['#e8e0d0', '#2a5fa0', '#3a8a4a'])), ry);
    k.st.box(bx, 0.6, bz - 0.8, 2.2, 1.2, 2.6, C('#d8d4cc'), ry);
  }
  k.wat.mm(-200, -0.9, 112, 200, -0.85, 320, [1, 1, 1]);
  k.waterRects.push({ x0: -M_HALF, z0: 112, x1: M_HALF, z1: M_HALF }, { x0: 41, z0: -55, x1: 55, z1: -41 });

  // ── street lights, signals, manhole steam
  const POLE = C('#2e3139'), POLE2 = C('#454953'), HOUSE = C('#1c1e24'), LAMP = C('#ffd9a0', 2.1);
  const spacing = k.Q(40, 30, 24);
  const lampAt = [];
  const lamp = (x, z, ox, oz) => {
    W.add(x - 0.15, 0, z - 0.15, x + 0.15, 6.5, z + 0.15);
    const ax = Math.abs(ox), az = Math.abs(oz), hx = x + ox * 1.6, hz = z + oz * 1.6;
    lampAt.push([x, z, hx, hz]);
    if (k.q !== 'high') {
      k.st.box(x, 3.25, z, 0.22, 6.5, 0.22, POLE); k.st.box(x + ox * 0.9, 6.4, z + oz * 0.9, 0.18 + ax * 1.6, 0.14, 0.18 + az * 1.6, POLE);
      if (!k.low) k.st.box(hx, 6.42, hz, 0.46 + ax * 0.5, 0.16, 0.46 + az * 0.5, HOUSE);
      k.gl.box(hx, 6.3, hz, 0.38 + ax * 0.42, 0.05, 0.38 + az * 0.42, LAMP);
      return;
    }
    k.st.t('cyl', x, 0.3, z, 0.46, 0.6, 0.46, POLE2); k.st.t('cyl', x, 0.66, z, 0.32, 0.12, 0.32, POLE2);
    k.st.t('cyl6', x, 3.5, z, 0.2, 6.0, 0.2, POLE);
    k.st.box(x + ox * 0.85, 6.42, z + oz * 0.85, 0.12 + ax * 1.7, 0.11, 0.12 + az * 1.7, POLE);
    k.st.box(x + ox * 0.4, 6.05, z + oz * 0.4, 0.08 + ax * 0.75, 0.07, 0.08 + az * 0.75, POLE, 0, -oz * 0.55, ox * 0.55);
    k.st.box(hx, 6.4, hz, 0.46 + ax * 0.5, 0.17, 0.46 + az * 0.5, HOUSE); k.st.box(hx, 6.52, hz, 0.3 + ax * 0.3, 0.08, 0.3 + az * 0.3, HOUSE);
    k.gl.box(hx, 6.3, hz, 0.38 + ax * 0.42, 0.04, 0.38 + az * 0.42, LAMP);
  };
  for (const x of M_XS) for (let z = -132; z < 92; z += spacing) { if (M_ZS.some((zz) => Math.abs(zz - z) < 9)) continue; lamp(x - 5.2, z, 1, 0); lamp(x + 5.2, z + spacing / 2, -1, 0); }
  for (const z of [...M_ZS, M_ZH]) for (let x = -132; x < 132; x += spacing) { if (M_XS.some((xx) => Math.abs(xx - x) < 9)) continue; if (z !== M_ZH) lamp(x, z - 5.2, 0, 1); lamp(x + spacing / 2, z + 5.2, 0, -1); }
  // warm light pools on the wet street (additive decals) + faint light shafts on high
  for (const [, , hx, hz] of lampAt) {
    k.ad.radial(hx, 0.08, hz, 5.2, C('#ffc078', 0.26), k.Q(8, 10, 16), 0.32);
    if (k.q === 'high') k.ad.radial(hx, 0.085, hz, 2.4, C('#ffe2b0', 0.24), 10, 0.55);
    if (k.q === 'high') k.ad.coneGrad(hx, 6.26, hz, 0.24, 2.7, 6.15, C('#ffd2a0', 0.014), [0, 0, 0], 12); // additive linear light: 0.05 read as solid pale cones after sRGB
  }
  // signals: pole + mast arms + 3-lamp housings; lenses are one instanced mesh (lit / dimmed per phase)
  const sigPos = [];
  for (const x of M_XS) for (const z of [...M_ZS, M_ZH]) {
    const px = x + 5.4, pz = z - 5.4;
    W.add(px - 0.15, 0, pz - 0.15, px + 0.15, 5, pz + 0.15);
    if (k.low) {
      k.st.box(px, 2.5, pz, 0.2, 5, 0.2, POLE); k.st.box(px - 1.2, 4.9, pz, 2.4, 0.14, 0.14, POLE); k.st.box(px, 4.9, pz + 1.2, 0.14, 0.14, 2.4, POLE);
      sigPos.push([px - 2.3, 4.6, pz, 'x'], [px, 4.6, pz + 2.3, 'z']);
      continue;
    }
    if (k.q === 'high') k.st.t('cyl', px, 0.25, pz, 0.4, 0.5, 0.4, POLE2);
    k.st.t(k.q === 'high' ? 'cyl6' : 'box', px, 2.6, pz, 0.2, 5.2, 0.2, POLE); k.st.box(px - 1.2, 5.05, pz, 2.4, 0.13, 0.13, POLE); k.st.box(px, 5.05, pz + 1.2, 0.13, 0.13, 2.4, POLE);
    for (const [hx, hz] of [[px - 2.3, pz], [px, pz + 2.3]]) {
      k.st.box(hx, 4.35, hz, 0.44, 1.38, 0.44, HOUSE);
      if (k.q === 'high') { k.st.box(hx, 5.0, hz, 0.12, 0.2, 0.12, POLE); for (const ly of [4.78, 4.35, 3.92]) k.st.box(hx, ly + 0.2, hz, 0.5, 0.05, 0.5, HOUSE); }
    }
    if (k.q === 'high') k.st.box(px, 1.2, pz + 0.14, 0.18, 0.26, 0.12, C('#c8b030'));
    sigPos.push([px - 2.3, 4.35, pz, 'x'], [px, 4.35, pz + 2.3, 'z']);
  }
  const LN = k.low ? 1 : 3;
  const sigMesh = new THREE.InstancedMesh(k.low ? new THREE.BoxGeometry(0.42, 0.42, 0.42) : new THREE.BoxGeometry(0.3, 0.3, 0.3).scale(1.7, 1, 1.7), new THREE.MeshBasicMaterial({ toneMapped: false }), sigPos.length * LN);
  sigPos.forEach(([x, y, z], i) => { for (let l = 0; l < LN; l++) sigMesh.setMatrixAt(i * LN + l, _m4.makeTranslation(x, y + (LN > 1 ? 0.43 - l * 0.43 : 0), z)); });
  sigMesh.name = 'signals';
  const SG = { g: new THREE.Color(0.15, 3, 0.5), y: new THREE.Color(3, 2, 0.2), r: new THREE.Color(3, 0.15, 0.15) };
  const SD = [new THREE.Color(0.09, 0.012, 0.012), new THREE.Color(0.08, 0.055, 0.01), new THREE.Color(0.01, 0.07, 0.025)];
  const SL = ['r', 'y', 'g'];
  let lastState = '';
  const signals = {
    update(t, green) {
      const ph = t % 24, st = (green('x', t) ? 'g' : ph >= 10 && ph < 12 ? 'y' : 'r') + (green('z', t) ? 'g' : ph >= 22 ? 'y' : 'r');
      if (st === lastState) return; lastState = st;
      for (let i = 0; i < sigPos.length; i++) {
        const cur = sigPos[i][3] === 'x' ? st[0] : st[1];
        if (LN === 1) sigMesh.setColorAt(i, SG[cur]);
        else for (let l = 0; l < 3; l++) sigMesh.setColorAt(i * 3 + l, SL[l] === cur ? SG[cur] : SD[l]);
      }
      sigMesh.instanceColor.needsUpdate = true;
    },
  };
  signals.update(0, (a, t) => (a === 'x' ? t % 24 < 10 : t % 24 >= 12 && t % 24 < 22));
  k.scene.add(sigMesh);
  if (!k.low) streetFurniture(k, lampAt);
  streetCables(k);
  for (let n = 0; n < k.Q(6, 10, 14); n++) {
    const onX = k.rnd() < 0.5, c = onX ? k.pick(M_XS) : k.pick(M_ZS), a = R(-120, 90);
    const x = onX ? c + R(-2.5, 2.5) : a, z = onX ? a : c + R(-2.5, 2.5);
    k.st.t('cyl', x, 0.02, z, 1.0, 0.04, 1.0, C('#16161a')); k.emit.steam.push({ x, y: 0.1, z, n: 7 });
  }
  // benches / bins on the quay
  for (let x = -130; x < 130; x += 18) { if (M_PIERS.some((p) => Math.abs(p - x) < 8) || Math.abs(x + 40) < 7 || Math.abs(x - 40) < 7) continue; solid(k, x - 1.2, 0, 109.6, x + 1.2, 0.5, 110.2, C('#6a4a30')); }

  // ── traffic
  const streets = [];
  for (const x of M_XS) streets.push({ axis: 'z', c: x, a0: -158, a1: 96, r: 2, cross: M_ZS });
  for (const z of M_ZS) streets.push({ axis: 'x', c: z, a0: -158, a1: 158, r: 2, cross: M_XS });
  streets.push({ axis: 'x', c: M_ZH, a0: -158, a1: 158, r: 2, cross: M_XS });
  const traffic = makeTraffic(k, streets, k.Q(30, 48, 72), signals);
  const flyers = makeFlyers(k, [
    { axis: 'z', c: -24, y: 38, a0: -150, a1: 150 }, { axis: 'z', c: 72, y: 54, a0: -150, a1: 150 },
    { axis: 'x', c: -72, y: 46, a0: -150, a1: 150 }, { axis: 'x', c: 24, y: 62, a0: -150, a1: 150 }, { axis: 'z', c: -120, y: 30, a0: -150, a1: 150 },
  ], k.Q(12, 20, 28));

  // warning lights (blink)
  const warnMesh = new THREE.InstancedMesh(new THREE.SphereGeometry(0.32, k.q === 'high' ? 8 : 6, k.q === 'high' ? 6 : 4), new THREE.MeshBasicMaterial({ color: new THREE.Color(3, 0.2, 0.2), toneMapped: false }), Math.max(1, k.warn.length));
  k.warn.forEach(([x, y, z], i) => warnMesh.setMatrixAt(i, _m4.makeTranslation(x, y, z)));
  warnMesh.count = k.warn.length; warnMesh.name = 'warnLights';
  k.scene.add(warnMesh);

  // particles
  const steam = [];
  for (const e of k.emit.steam) for (let i = 0; i < k.Q(Math.ceil(e.n / 2), e.n, e.n); i++) steam.push({ x: e.x + R(-0.3, 0.3), y: e.y, z: e.z + R(-0.3, 0.3), life: e.mist ? R(1.2, 2.2) : R(2.5, 4.5), size: e.mist ? R(0.6, 1.0) : R(1.4, 2.4), spread: e.mist ? 0.8 : 1.2 });
  for (const e of k.emit.smoke) for (let i = 0; i < k.Q(6, e.n, e.n); i++) steam.push({ x: e.x, y: e.y, z: e.z, life: R(5, 8), size: R(3, 5), spread: 3 });
  particles(k, steam, { a: C('#b8bccc'), b: C('#5a5a78'), rise: 0.9, size: 1, alpha: 0.32, name: 'steam' });

  facadeDetail(k);
  finalize(k, {
    water: [C('#060a18'), C('#2a2a5a'), C('#ff7ad8', 0.9)],
    build: { sunDir: [-0.45, 0.85, 0.32], sunCol: C('#7080b8', 0.55), sky: C('#4a4c88', 0.6), gnd: C('#201820', 0.6), winA: C('#ffc880', 1.3), winB: C('#a8dcff', 1.05), shop: C('#ffb0e8', 1.1), bounce: C('#b060ff', 0.55), lit: 0.5 },
    signTexts: SIGN_TEXTS_M, signFlicker: 0.22,
  });

  // ── POIs
  const tiers = {
    kucuk: () => ({ gold: k.ri(3, 6) * 100, items: { bio_cip: k.ri(1, 2) } }),
    buyuk: () => ({ gold: k.ri(8, 14) * 100, crystals: k.ri(10, 20), items: { beceri_kitabi: 1, kristal_toz: 1 } }),
    efsanevi: () => ({ gold: 3000, crystals: 60, items: { tier_cekirdek: 1 } }),
  };
  const chest = (id, x, z, tier, name, opt) => poi(k, 'chest', id, x, z, { name, tier, rewards: tiers[tier]() }, opt);
  chest('mt_sandik_1', -15.5, -12, 'kucuk', 'Meydan Sandığı');
  chest('mt_sandik_2', 36, -36.5, 'kucuk', 'Çardak Sandığı');
  chest('mt_sandik_3', -48, 47, 'kucuk', 'Çarşı Sandığı');
  chest('mt_sandik_4', -84, 55, 'buyuk', 'Çatı Sandığı', { roof: 9.9 });
  chest('mt_sandik_5', -86, 86, 'buyuk', 'Eski Mahalle Sandığı', { roof: 7.2 });
  chest('mt_sandik_6', 87, 80.2, 'buyuk', 'Konteyner Sandığı', { roof: yardTop?.h ?? 5.2 });
  chest('mt_sandik_7', -84, 131, 'kucuk', 'İskele Sandığı');
  chest('mt_sandik_8', 16, 119, 'buyuk', 'Güverte Sandığı', { roof: 4.6 });
  chest('mt_sandik_9', -72, -96, 'kucuk', 'Sokak Sandığı');
  chest('mt_sandik_10', 120, -48, 'kucuk', 'Doğu Sokak Sandığı');
  chest('mt_sandik_11', 60, 108.5, 'kucuk', 'Rıhtım Sandığı');
  chest('mt_sandik_12', -40, 108.6, 'kucuk', 'Vinç Sandığı');
  if (oldtown.whRoof) chest('mt_sandik_13', (oldtown.whRoof.x0 + oldtown.whRoof.x1) / 2, (oldtown.whRoof.z0 + oldtown.whRoof.z1) / 2, 'buyuk', 'Depo Çatısı Sandığı', { roof: oldtown.whRoof.h });
  chest('mt_sandik_14', 0, -78, 'kucuk', 'Kule Önü Sandığı');
  const sec = (id, x, z, name, hint, rewards, opt = {}) => poi(k, 'secret', id, x, z, { name, hint, rewards, hidden: true, ...(opt.fly ? { needsFly: true } : {}) }, opt);
  sec('mt_gizli_1', -83.3, 61.3, 'Su Deposundaki Verici', 'Eski Mahalle\'nin en yüksek çatısındaki su deposunun tepesine tırman.', { crystals: 40, items: { kristal_toz: 2 } }, { roof: 12.8, r: 0.55 });
  sec('mt_gizli_2', 17, 133.5, 'Kaptanın Seyir Defteri', 'Kızıl Martı\'nın köprüüstünün çatısına güvertedeki merdivenden çık.', { crystals: 35, gold: 800 }, { roof: 9.4 });
  sec('mt_gizli_3', 0, -94, 'Zirve Kristali', 'Şehrin en yüksek kulesinin zirvesi. Sadece uçabilen bir kahraman ulaşabilir.', { crystals: 80, items: { tier_cekirdek: 1 } }, { roof: 132, fly: true });
  sec('mt_gizli_4', 48, -48, 'Göletteki Madalyon', 'Işık Parkı\'ndaki göletin tam ortasında bir şey parlıyor.', { crystals: 30, items: { beceri_kitabi: 1 } }, { deep: true });
  sec('mt_gizli_5', -48, 67, 'Ekran Arkası Kablosu', 'Çarşıdaki dev hologram ekranın arkasına bak.', { crystals: 25, gold: 600 });
  sec('mt_gizli_6', 84, 130, 'Fenerin Merceği', 'Fenerin tepesine yalnızca uçarak varılır.', { crystals: 60, items: { kristal_toz: 3 } }, { roof: 22, fly: true });
  sec('mt_gizli_7', 92, 92.5, 'Konteyner Arası Kasa', 'Konteyner sahasının arka sırasındaki dar boşluğa göz at.', { crystals: 30, items: { bio_cip: 3 } });
  const npcs = NPC_DEFS.metropol;
  for (const n of npcs) poi(k, 'npc', n.poiId, n.at[0], n.at[1], npcData(n), n.roof != null ? { roof: n.roof } : {});
  for (const p of PORTALS_M) poi(k, 'portal', p.id, p.at[0], p.at[1], { ...p.data }, p.roof != null ? { roof: p.roof, r: 1.4 } : { r: 1.4 });
  for (const l of LORE_M) poi(k, 'lore', l.id, l.at[0], l.at[1], { title: l.title, text: l.text, rewards: { gold: 250 } });

  const spawn = new THREE.Vector3(0, 0, 0);
  const sp = findSpot(k, 0, 15, { r: 0.9 }); spawn.set(sp.x, sp.y, sp.z);

  // decorative portal pads (rings in the ground, part of the glow mesh already built? → add an extra tiny mesh)
  const padGeo = new Geo();
  for (const p of k.pois) if (p.type === 'portal') { padGeo.t('torus', p.pos.x, p.pos.y + 0.05, p.pos.z, 5.2, 5.2, 5.2, C('#ff3080', 2.4), 0, Math.PI / 2); }
  const pg = padGeo.build();
  if (pg) { const m = new THREE.Mesh(pg, new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false })); m.name = 'portalPads'; k.scene.add(m); }

  const update = (dt, t) => {
    dt = Number.isFinite(dt) ? Math.min(Math.max(dt, 0), 0.1) : 0;
    const T = Number.isFinite(t) ? t : k.T.value + dt;
    k.T.value = T;
    traffic.update(dt, T); flyers.update(dt, T);
    ring1.rotation.z = T * 0.4; ring2.rotation.z = -T * 0.6; ring2.position.y = 21.5 + Math.sin(T * 0.8) * 0.6;
    beam.rotation.y = T * 0.9;
    const on = (T % 1.6) < 0.8; warnMesh.material.color.setRGB(on ? 3 : 0.15, on ? 0.2 : 0.02, on ? 0.2 : 0.02);
  };
  return result(k, spawn, Math.PI, update, { killY: -30, flyCeiling: 150 });
}

function result(k, spawn, yaw, update, extra) {
  update(0, 0);
  // dev screenshots only: globalThis.__NL_MAPA_VIEW = { metropol: [x, z, yaw] } moves the spawn (never set in the game)
  const dv = globalThis.__NL_MAPA_VIEW && globalThis.__NL_MAPA_VIEW[k.id];
  if (Array.isArray(dv) && Number.isFinite(dv[0]) && Number.isFinite(dv[1])) {
    spawn = new THREE.Vector3(dv[0], 0, dv[1]); spawn.y = k.world.heightAt(dv[0], dv[1]); if (Number.isFinite(dv[2])) yaw = dv[2];
  }
  // dev screenshots only: globalThis.__NL_MAPA_HIDE = ['decals', ...] hides meshes by name (A/B checks; never set in the game)
  const hide = globalThis.__NL_MAPA_HIDE;
  if (Array.isArray(hide)) k.scene.traverse((o) => { if (hide.includes(o.name)) o.visible = false; });
  const W = k.world;
  const bounds = { minX: -k.half, maxX: k.half, minZ: -k.half, maxZ: k.half };
  let calls = 0;
  k.scene.traverse((o) => { if (o.isMesh || o.isPoints || o.isLine) calls += Array.isArray(o.material) ? o.material.length : 1; });
  return {
    id: k.id, scene: k.scene, colliders: W.list, heightAt: W.heightAt, surfaceAt: (x, z, y) => W.heightAt(x, z, y ?? 1e9),
    spawn, spawnYaw: yaw, pois: k.pois, bounds, landmarks: k.landmarks, ...extra,
    minimap: { rects: k.rects, water: k.waterRects }, stats: { drawCalls: calls, colliders: W.list.length, buildings: k.blds.length, pois: k.pois.length, quality: k.q, cables: k.nCables || 0 },
    update, dispose: makeDispose(k),
  };
}

// ═══════════════════════════════════════════════ YIKIK ŞEHİR ═══════════════════════════════════════════════
const SIGN_TEXTS_Y = ['TEHLİKE', 'KAPALI', 'SIĞINAK →', 'YARDIM', 'METRO', 'SU VAR', 'GİRİŞ YASAK', 'HASTANE', 'ECZANE', 'KAÇIŞ YOLU',
  'OTEL', 'SİNEMA', 'RADYO EVİ', 'İKMAL', 'DİKKAT ÇÖKÜK', 'KÖPRÜ KAPALI', 'NOVA KAFE', 'YILDIZ OTEL', 'ŞEHİR METROSU', 'İLK YARDIM'];
const Y_HALF = 120;
const Y_XS = [-96, -48, 0, 48, 96];
const Y_ZS = [-96, -48, 0, 56, 96];
const Y_BX = [[-90, -54], [-42, -6], [6, 42], [54, 90]];
const Y_BZ = [[-90, -54], [-42, -6], [6, 22], [62, 90]];
const PIT = { x0: -88, x1: -56, z0: -40, z1: -16, y: -6 };
const CRATERS = [[0, -48, 12, 3.4], [-48, 0, 10, 3.0], [48, -96, 9, 2.6], [96, 0, 11, 3.2], [-96, 80, 9, 2.6], [48, 80, 10, 3.0]];
function yDistrict(i, j) {
  if (i === 0 && j === 1) return 'pit';
  if (i === 2 && j === 0) return 'titan';
  if (i === 1 && j === 3) return 'camp';
  if (i === 2 && j === 1) return 'lean';
  if (i === 0 && j === 0) return 'fallen';
  return 'ruin';
}

/** survivor camp at the spawn crossing (decor stream; small colliders): burning barrels with light pools and smoke,
 *  a sandbag arc, a tarp lean-to over crates, a bent street sign and scattered bricks. */
function survivorCamp(k, ty, fireP, smokeP, emb) {
  if (k.low) return; // phones: today's crossing
  const d = k.d, W = k.world, hi = k.q === 'high', RUST = C('#5a3424'), RUST2 = C('#7a4a2e'), BAG = ['#8a7a5a', '#7a6c50', '#968660'];
  const barrel = (x, z) => {
    const y = ty(x, z);
    k.st.t(k.cy, x, y + 0.45, z, 0.64, 0.9, 0.64, RUST); k.st.t('cyl', x, y + 0.9, z, 0.68, 0.06, 0.68, RUST2);
    if (hi) for (const yy of [0.3, 0.6]) k.st.t('cyl', x, y + yy, z, 0.67, 0.05, 0.67, RUST2);
    k.gl.t(k.cy, x, y + 0.88, z, 0.5, 0.03, 0.5, C('#ff8a30', 2.6));
    for (let j = 0; j < k.Q(5, 8, 12); j++) fireP.push({ x: x + d(-0.2, 0.2), y: y + 0.95, z: z + d(-0.2, 0.2), life: d(0.6, 1.1), size: d(0.7, 1.3), spread: 0.25 });
    for (let j = 0; j < k.Q(1, 2, 4); j++) emb.push({ x, y: y + 1.1, z, life: d(1.5, 3), size: d(0.12, 0.25), spread: 1.5 });
    for (let j = 0; j < k.Q(2, 3, 5); j++) smokeP.push({ x, y: y + 1.6, z, life: d(6, 10), size: d(2.5, 4.5), spread: 1.6 });
    k.ad.radial(x, y + 0.2, z, 6.5, C('#ff6a20', 0.5), k.Q(8, 10, 16), 0.36);
    W.add(x - 0.34, y, z - 0.34, x + 0.34, y + 0.95, z + 0.34);
  };
  barrel(-4.8, 6.2); barrel(7.2, 3.4);
  // sandbag arc (two staggered courses) west of the crossing
  {
    const cx = -6.6, cz = 8.6, n = k.Q(5, 5, 9);
    let y0 = Infinity, x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity;
    for (let row = 0; row < 2; row++) for (let i = 0; i < n - row; i++) {
      const a = -0.9 + (i + row * 0.5) / (n - 1) * 1.8, x = cx + Math.sin(a) * 2.6, z = cz - Math.cos(a) * 0.9 + 0.4, y = ty(x, z);
      k.st.t(k.sp, x, y + 0.17 + row * 0.3, z, 0.72, 0.34, 0.44, C(k.dpick(BAG)), -a + d(-0.1, 0.1));
      y0 = Math.min(y0, y); x0 = Math.min(x0, x - 0.4); x1 = Math.max(x1, x + 0.4); z0 = Math.min(z0, z - 0.3); z1 = Math.max(z1, z + 0.3);
    }
    W.add(x0, y0, z0, x1, y0 + 0.62, z1);
  }
  // tarp lean-to over supply crates (south-east of the spawn)
  {
    const x = 10.4, z = -6.4, y = ty(x, z), TARP = C(k.dpick(['#3a5a6a', '#5a6040', '#6a3a30']), 0.9), POLE = C('#3a3430');
    for (const dx of [-1.6, 1.6]) { k.st.box(x + dx, y + 1.2, z + 1.1, 0.1, 2.4, 0.1, POLE); k.st.box(x + dx, y + 0.5, z - 1.1, 0.1, 1.0, 0.1, POLE); }
    k.st.slab(x, y + 2.42, z + 1.25, x, y + 1.02, z - 1.35, 3.8, 0.04, TARP);
    if (hi) for (const dx of [-1.9, 1.9]) k.st.box(x + dx, y + 1.5, z + 1.25, 0.04, 1.7, 0.04, C('#2a2420'), 0, 0, dx * 0.08);
    const crate = (cx, cz, s, ry) => { const cy = ty(cx, cz); k.st.box(cx, cy + s / 2, cz, s, s, s, C(k.dpick(['#6a5236', '#5a4630', '#7a5e3a'])), ry); if (hi) k.st.box(cx, cy + s / 2, cz, s * 1.02, s * 0.12, s * 1.02, C('#3a2c1e'), ry); };
    crate(x - 0.9, z - 0.3, 0.8, 0.2); crate(x + 0.2, z - 0.4, 0.7, -0.3); crate(x - 0.6, z - 0.3 + 0.05, 0.5, 0.6);
    W.add(x - 1.35, y, z - 0.8, x + 0.6, y + 0.8, z + 0.1);
    k.gl.t('sph0', x + 1.1, y + 0.25, z - 0.2, 0.16, 0.22, 0.16, C('#ffe0a0', 2.2)); // a lantern on the ground
    k.ad.radial(x + 1.1, y + 0.2, z - 0.2, 2.4, C('#ffc070', 0.25), 10, 0.45);
  }
  // bent street sign
  { const x = -3.4, z = -6.8, y = ty(x, z); k.st.box(x, y + 1.3, z, 0.09, 2.7, 0.09, C('#6a6e74'), 0, 0.18, 0.32); k.st.box(x + 0.85, y + 2.45, z + 0.42, 0.9, 0.5, 0.03, C('#2a6a3a'), 0.3, 0.18, 0.32); }
  // scattered bricks / chunks around the crossing
  if (hi) for (let n = 0; n < 70; n++) {
    const a = d(0, TAU), r = d(5, 14), x = 3 + Math.cos(a) * r, z = -2 + Math.sin(a) * r, y = ty(x, z), s = d(0.18, 0.45);
    k.st.box(x, y + s * 0.3, z, s * 1.6, s * 0.6, s, C(k.dpick(['#7a3e2a', '#6a5a4e', '#8a4a32', '#4e4640'])), d(0, TAU), d(-0.3, 0.3), d(-0.3, 0.3));
  }
}

function buildYikik(quality) {
  const q = resolveQuality(quality);
  const mounds = [];
  // terrain grid filled after the layout pass (mounds are decided first)
  const GS = q === 'high' ? 2 : 4, NG = Math.round((2 * Y_HALF) / GS) + 1;
  const hg = new Float32Array(NG * NG);
  let gridReady = false;
  function terrainBase(x, z) {
    let h = 0;
    for (let i = 0; i < CRATERS.length; i++) {
      const [cx, cz, r, d] = CRATERS[i], dd = Math.hypot(x - cx, z - cz);
      if (dd < r) h -= d * (1 - (dd / r) * (dd / r));
      if (dd < r + 6) h += 0.9 * Math.exp(-((dd - r) * (dd - r)) / 4.8);
    }
    for (let i = 0; i < mounds.length; i++) {
      const [mx, mz, r, mh] = mounds[i], dx = x - mx, dz = z - mz, d2 = dx * dx + dz * dz;
      if (d2 < 4 * r * r) h += mh * Math.exp(-d2 / (r * r));
    }
    // river channel (z 28..44, banks 22..28 & 44..50)
    if (z > 22 && z < 50) {
      const t = z < 28 ? (z - 22) / 6 : z > 44 ? (50 - z) / 6 : 1;
      const s = t * t * (3 - 2 * t);
      h = h * (1 - s) - 3.5 * s;
    }
    return h;
  }
  function terrainY(x, z) {
    if (x > PIT.x0 && x < PIT.x1 && z > PIT.z0 && z < PIT.z1) return PIT.y;
    if (!gridReady) return terrainBase(x, z);
    const fx = (x + Y_HALF) / GS, fz = (z + Y_HALF) / GS;
    let ix = Math.floor(fx), iz = Math.floor(fz);
    if (ix < 0) ix = 0; if (iz < 0) iz = 0; if (ix > NG - 2) ix = NG - 2; if (iz > NG - 2) iz = NG - 2;
    const u = Math.min(1, Math.max(0, fx - ix)), v = Math.min(1, Math.max(0, fz - iz));
    const h00 = hg[iz * NG + ix], h10 = hg[iz * NG + ix + 1], h01 = hg[(iz + 1) * NG + ix], h11 = hg[(iz + 1) * NG + ix + 1];
    return v >= u ? h00 + (h11 - h01) * u + (h01 - h00) * v : h00 + (h10 - h00) * u + (h11 - h10) * v;
  }
  const k = makeKit('yikik', q, 0x9a2e17, Y_HALF, terrainY);
  k.minGround = -40;
  k.warn = [];
  const R = k.r, W = k.world;
  setupScene(k, { fog: '#5e3a2e', fogDensity: 0.0085, haze: C('#8a4a26', 0.8), hazeK: 0.011, hemi: ['#b07860', '#2a1810', 0.85], amb: ['#4a3028', 0.35], sun: ['#ffa468', 1.5], sunDir: [0.62, 0.22, -0.5] });
  skyDome(k, { top: C('#22141c'), mid: C('#6a3424'), hor: C('#c8683a'), moonDir: [0.62, 0.22, -0.5], moonCol: C('#ff9a50'), stars: 0.15, smoke: 0.9, smokeCol: C('#3a2420'), glow: C('#ff6a20', 0.3) }, k.low);

  // ── layout pass (decides mounds before terrain is sampled)
  const lots = [];
  const crater = (x0, z0, x1, z1) => CRATERS.some(([cx, cz, r]) => {
    const nx = Math.max(x0, Math.min(cx, x1)), nz = Math.max(z0, Math.min(cz, z1)); return Math.hypot(nx - cx, nz - cz) < r + 4;
  });
  const quarter = (bx0, bz0, bx1, bz1) => {
    const w = bx1 - bx0, d = bz1 - bz0;
    if (d < 30) return [[bx0, bz0, bx0 + 16, bz1], [bx1 - 16, bz0, bx1, bz1]];
    return [[bx0, bz0, bx0 + 16, bz0 + 16], [bx1 - 16, bz0, bx1, bz0 + 16], [bx0, bz1 - 16, bx0 + 16, bz1], [bx1 - 16, bz1 - 16, bx1, bz1]].filter(() => w > 0);
  };
  Y_BX.forEach(([bx0, bx1], i) => Y_BZ.forEach(([bz0, bz1], j) => {
    const dist = yDistrict(i, j);
    if (dist !== 'ruin') return;
    for (const [x0, z0, x1, z1] of quarter(bx0, bz0, bx1, bz1)) {
      if (crater(x0, z0, x1, z1)) { mounds.push([(x0 + x1) / 2, (z0 + z1) / 2, 5, R(0.8, 1.6)]); continue; }
      const rr = k.rnd();
      const kind = rr < 0.56 ? 'tower' : rr < 0.8 ? 'rubble' : 'shell';
      if (kind === 'rubble') mounds.push([(x0 + x1) / 2 + R(-2, 2), (z0 + z1) / 2 + R(-2, 2), R(5, 7.5), R(2, 3.8)]);
      lots.push({ x0, z0, x1, z1, kind });
    }
  }));
  // edge ring lots
  const ER = [[-120, -102], ...Y_BX, [102, 120]];
  for (const [x0, x1] of ER) { lots.push({ x0, z0: -120, x1, z1: -102, kind: 'edge' }); lots.push({ x0, z0: 102, x1, z1: 120, kind: 'edge' }); }
  for (const [z0, z1] of Y_BZ) { lots.push({ x0: -120, z0, x1: -102, z1, kind: 'edge' }); lots.push({ x0: 102, z0, x1: 120, z1, kind: 'edge' }); }
  // street rubble + mounds near the titan / fallen tower
  for (let n = 0; n < 10; n++) {
    const onX = k.rnd() < 0.5, c = onX ? k.pick(Y_XS) : k.pick([-96, -48, 0, 96]), a = R(-110, 110);
    const x = onX ? c + R(-3, 3) : a, z = onX ? a : c + R(-3, 3);
    if (z > 18 && z < 54) continue;
    if (x > PIT.x0 - 4 && x < PIT.x1 + 4 && z > PIT.z0 - 4 && z < PIT.z1 + 4) continue;
    if (Math.hypot(x, z) < 14 || Math.abs(x) < 8 && z > 6 && z < 64) continue;
    mounds.push([x, z, R(2.5, 4), R(0.6, 1.3)]);
  }
  mounds.push([18, -62, 4, 1.2], [36, -86, 4, 1.0], [-62, -88, 3.5, 0.9], [-90, -62, 4, 1.3]);

  // ── terrain grid + ground mesh
  for (let iz = 0; iz < NG; iz++) for (let ix = 0; ix < NG; ix++) hg[iz * NG + ix] = terrainBase(-Y_HALF + ix * GS, -Y_HALF + iz * GS);
  gridReady = true;
  {
    const g = new THREE.BufferGeometry(), pos = new Float32Array(NG * NG * 3), col = new Float32Array(NG * NG * 3), idx = [];
    const ash = C('#4a4038'), dirt = C('#5c4a3a'), burnt = C('#1e1814'), mud = C('#3a3226');
    for (let iz = 0; iz < NG; iz++) for (let ix = 0; ix < NG; ix++) {
      const i = iz * NG + ix, x = -Y_HALF + ix * GS, z = -Y_HALF + iz * GS, h = hg[i];
      pos[i * 3] = x; pos[i * 3 + 1] = h; pos[i * 3 + 2] = z;
      const n = (Math.sin(x * 0.37 + z * 0.11) * Math.cos(z * 0.29 - x * 0.07) + 1) * 0.5;
      let c = mixC(ash, dirt, n);
      let sc = 0; for (const [cx, cz, r] of CRATERS) { const d = Math.hypot(x - cx, z - cz); if (d < r * 1.9) sc = Math.max(sc, 1 - d / (r * 1.9)); }
      c = mixC(c, burnt, Math.min(1, sc * 1.4));
      if (h < -1.2) c = mixC(c, mud, Math.min(1, (-h - 1.2) / 2));
      const onStreet = Y_XS.some((sx) => Math.abs(x - sx) < 4.5) || Y_ZS.some((sz) => Math.abs(z - sz) < 4.5);
      if (onStreet && h > -1) c = mixC(c, C('#2a2a2e'), 0.6);
      col[i * 3] = c[0]; col[i * 3 + 1] = c[1]; col[i * 3 + 2] = c[2];
    }
    for (let iz = 0; iz < NG - 1; iz++) for (let ix = 0; ix < NG - 1; ix++) {
      const cx = -Y_HALF + (ix + 0.5) * GS, cz = -Y_HALF + (iz + 0.5) * GS;
      if (cx > PIT.x0 && cx < PIT.x1 && cz > PIT.z0 && cz < PIT.z1) continue;
      const a = iz * NG + ix, b = a + 1, c2 = a + NG, d = a + NG + 1;
      idx.push(a, c2, d, a, d, b);
    }
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    g.setIndex(idx); g.computeVertexNormals(); g.computeBoundingSphere();
    const tm = new THREE.MeshLambertMaterial({ vertexColors: true });
    if (q === 'high') {
      const gm = getGroundMaps('stone', { quality: 'high' });
      if (gm) {
        const uv = new Float32Array(NG * NG * 2);
        for (let i = 0; i < NG * NG; i++) { uv[i * 2] = pos[i * 3] / 4.5; uv[i * 2 + 1] = pos[i * 3 + 2] / 4.5; }
        g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
        tm.normalMap = gm.normalMap; tm.normalScale.set(0.7, 0.7);
      }
    }
    tm.onBeforeCompile = (sh) => {
      sh.fragmentShader = `float tH(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float tN(vec2 p) { vec2 i = floor(p); vec2 f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(tH(i), tH(i + vec2(1.0, 0.0)), f.x), mix(tH(i + vec2(0.0, 1.0)), tH(i + vec2(1.0, 1.0)), f.x), f.y); }
` + sh.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
  { vec2 tp = vHzWP.xz;
    float tg = tN(tp * 1.7) * 0.35 + tN(tp * 0.31) * 0.45 + tN(tp * 6.0) * 0.2;
    // hairline cracks (width follows the pixel footprint, fade out with distance instead of turning into black ribbons)
    float cn = abs(tN(tp * 0.45 + 7.0) - 0.5) + abs(tN(tp * 1.9 + 3.0) - 0.5) * 0.35;
    float cw = fwidth(cn);
    float tc = (1.0 - smoothstep(0.0, 0.02 + cw * 1.2, cn)) * (1.0 - smoothstep(0.08, 0.3, cw)) * smoothstep(0.25, 0.5, tN(tp * 0.09 + 5.0));
    diffuseColor.rgb *= (0.7 + 0.55 * tg) * (1.0 - 0.6 * tc);
    // rubble: scattered broken concrete chips + brick crumbs (cell scatter), soot patches, ash drifts
    vec2 rc = floor(tp * 1.3); vec2 rf = fract(tp * 1.3) - 0.5;
    float rh = tH(rc + 11.0), ra = tH(rc + 5.3) * 6.2831;
    vec2 ro = rf - (vec2(tH(rc + 3.1), tH(rc + 7.7)) - 0.5) * 0.45;
    vec2 rr = mat2(cos(ra), -sin(ra), sin(ra), cos(ra)) * ro;
    float csz = 0.07 + 0.12 * tH(rc + 1.3);
    float cd = max(abs(rr.x) * (0.8 + 0.6 * tH(rc + 2.1)), abs(rr.y) + rr.x * 0.4);
    float rfar = 1.0 - smoothstep(0.06, 0.2, fwidth(tp.x * 1.3));
    float chip = (1.0 - smoothstep(csz, csz + 0.02, cd)) * step(0.62, rh) * rfar;
    float chipSh = (1.0 - smoothstep(csz, csz + 0.08, max(abs(rr.x - 0.03), abs(rr.y + 0.04)))) * step(0.62, rh) * rfar;
    vec3 chipC = mix(diffuseColor.rgb * 1.45 + vec3(0.02), vec3(0.2, 0.09, 0.06), step(0.9, rh));
    diffuseColor.rgb *= 1.0 - 0.45 * chipSh * (1.0 - chip);
    diffuseColor.rgb = mix(diffuseColor.rgb, chipC * (0.75 + 0.35 * (rr.y + 0.5)), chip * 0.8);
    diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.05, 0.045, 0.04), smoothstep(0.62, 0.7, tN(tp * 0.13 + 2.0)) * 0.6);
    diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.34, 0.31, 0.28), smoothstep(0.66, 0.8, tN(tp * 0.21 + 9.0)) * 0.35); }`);
    };
    tm.customProgramCacheKey = () => 'nlyterrain' + (tm.normalMap ? 'N' : '');
    const m = new THREE.Mesh(g, tm);
    m.name = 'terrain'; m.receiveShadow = k.shadows;
    k.scene.add(m);
    // skirt far ground beyond the map edge
    k.st.mm(-260, -0.6, -260, 260, -0.05, -Y_HALF, C('#3a3028')); k.st.mm(-260, -0.6, Y_HALF, 260, -0.05, 260, C('#3a3028'));
    k.st.mm(-260, -0.6, -Y_HALF, -Y_HALF, -0.05, Y_HALF, C('#3a3028')); k.st.mm(Y_HALF, -0.6, -Y_HALF, 260, -0.05, Y_HALF, C('#3a3028'));
  }
  // boundary walls
  W.add(-Y_HALF - 3, -50, -Y_HALF - 3, -Y_HALF, 400, Y_HALF + 3); W.add(Y_HALF, -50, -Y_HALF - 3, Y_HALF + 3, 400, Y_HALF + 3);
  W.add(-Y_HALF - 3, -50, -Y_HALF - 3, Y_HALF + 3, 400, -Y_HALF); W.add(-Y_HALF - 3, -50, Y_HALF, Y_HALF + 3, 400, Y_HALF + 3);

  const RUIN = ['#6a625a', '#5a5450', '#7a6a5a', '#4a4a4e', '#605448', '#525a5e', '#6e6052'];
  const CONC = C('#6a645c'), REBAR = C('#3a2a22'), DARK = C('#2a2624');
  const fires = [];
  const debris = [];
  const signAt = (b) => {
    if (b.h < 9 || k.rnd() > 0.35) return;
    const nx = k.rnd() < 0.5 ? (k.rnd() < 0.5 ? -1 : 1) : 0, nz = nx ? 0 : (k.rnd() < 0.5 ? -1 : 1);
    const fx = nx > 0 ? b.x1 : nx < 0 ? b.x0 : (b.x0 + b.x1) / 2, fz = nz > 0 ? b.z1 : nz < 0 ? b.z0 : (b.z0 + b.z1) / 2;
    const fw = nx ? b.z1 - b.z0 : b.x1 - b.x0;
    facadeSign(k, fx, R(4, Math.min(b.h - 2.5, 12)), fz, nx, nz, Math.min(fw - 2, R(5, 8)), k.ri(0, SIGN_TEXTS_Y.length - 1), C(k.pick(['#ff3355', '#29e8ff', '#ffe23a', '#ff6a2a', '#7cff4a'])), 0.4 + k.rnd() * 0.6);
  };
  const ruinTower = (x0, z0, x1, z1, h, col) => {
    const b = bld(k, x0, z0, x1, z1, h, col);
    const pieces = k.ri(2, 4);
    for (let p = 0; p < pieces; p++) {
      const w = (x1 - x0) * R(0.25, 0.55), d = (z1 - z0) * R(0.25, 0.55);
      const px = R(x0, x1 - w), pz = R(z0, z1 - d), ph = R(1.2, 4.5);
      bld(k, px, pz, px + w, pz + d, ph, mulC(col, 0.85), h, false);
    }
    for (let r = 0; r < k.Q(3, 5, 7); r++) { const rx = R(x0 + 0.5, x1 - 0.5), rz = R(z0 + 0.5, z1 - 0.5); k.st.box(rx, h + 0.9, rz, 0.08, 1.8, 0.08, REBAR, 0, R(-0.4, 0.4), R(-0.4, 0.4)); }
    if (k.rnd() < 0.3) fires.push({ x: (x0 + x1) / 2 + R(-2, 2), y: R(3, h - 1), z: k.rnd() < 0.5 ? z0 - 0.3 : z1 + 0.3, s: 0.8 });
    signAt(b);
    return b;
  };
  const shell = (x0, z0, x1, z1) => {
    const t = 0.6, col = C(k.pick(RUIN));
    const seg = (ax, az, bx, bz) => {
      const L = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.round(L / 3));
      for (let s = 0; s < n; s++) {
        if (k.rnd() < 0.18) continue;
        const t0 = s / n, t1 = (s + 1) / n, h = R(2.2, 6.5);
        const xa = ax + (bx - ax) * t0, za = az + (bz - az) * t0, xb = ax + (bx - ax) * t1, zb = az + (bz - az) * t1;
        solid(k, Math.min(xa, xb) - (ax === bx ? t / 2 : 0), 0, Math.min(za, zb) - (az === bz ? t / 2 : 0), Math.max(xa, xb) + (ax === bx ? t / 2 : 0), h, Math.max(za, zb) + (az === bz ? t / 2 : 0), mulC(col, R(0.85, 1.05)));
      }
    };
    seg(x0, z0, x1, z0); seg(x1, z0, x1, z1); seg(x0, z1, x0 + (x1 - x0) * 0.4, z1); seg(x0, z0, x0, z1);
    for (let d = 0; d < 6; d++) debris.push([R(x0 + 1, x1 - 1), R(z0 + 1, z1 - 1), R(0.4, 1.0)]);
    if (k.rnd() < 0.5) fires.push({ x: (x0 + x1) / 2, y: 0.3, z: (z0 + z1) / 2, s: 1.0 });
    k.rects.push({ x0, z0, x1, z1, h: 4 });
  };

  for (const L of lots) {
    const ins = R(1.2, 2.4);
    if (L.kind === 'tower') ruinTower(L.x0 + ins, L.z0 + ins, L.x1 - ins, L.z1 - ins, Math.round(R(L.z1 - L.z0 < 20 && L.z0 > 0 && L.z0 < 30 ? 6 : 10, 46)), C(k.pick(RUIN)));
    else if (L.kind === 'shell') shell(L.x0 + 1.5, L.z0 + 1.5, L.x1 - 1.5, L.z1 - 1.5);
    else if (L.kind === 'rubble') { for (let d = 0; d < k.Q(6, 10, 14); d++) debris.push([R(L.x0 + 2, L.x1 - 2), R(L.z0 + 2, L.z1 - 2), R(0.5, 1.6)]); if (k.rnd() < 0.4) fires.push({ x: (L.x0 + L.x1) / 2, y: terrainY((L.x0 + L.x1) / 2, (L.z0 + L.z1) / 2) + 0.5, z: (L.z0 + L.z1) / 2, s: 1.2 }); }
    else if (L.kind === 'edge') { if (L.x1 - L.x0 > 2 && L.z1 - L.z0 > 2) ruinTower(L.x0 + 1, L.z0 + 1, L.x1 - 1, L.z1 - 1, Math.round(R(14, 52)), C(k.pick(RUIN))); }
  }

  // ── leaning tower composition (block 2,1): climbable collapsed slab onto a roof
  {
    const A = bld(k, 24, -40, 40, -26, 10, C('#6a5a4c'));
    ruinTower(8, -40, 20, -26, 22, C('#5a5450'));
    ramp(k, 32, 0, -3, 32, 10, -26.2, 7, C('#7a7268'), 1.4, true);
    for (let i = 0; i < 9; i++) { const t = (i + 0.5) / 9; k.st.box(28.2, 0.8 + 10 * t, -3 - 23.2 * t, 0.3, 0.6, 1.2, DARK); k.st.box(35.8, 0.8 + 10 * t, -3 - 23.2 * t, 0.3, 0.6, 1.2, DARK); }
    roofClutter(k, A, 0.4);
    k.lean = A;
    k.landmarks.push({ name: 'Yaslanan Kule', x: 32, z: -20 });
  }
  // ── fallen tower lying on its side (block 0,0) with rubble stairs
  {
    // a 30 m tower of footprint 10×8 lying on its side: rotation z=+90° maps local +y → world −x and local x (±5) → world y (0..10)
    k.blds.push({ x: -58, y: 5, z: -75, sx: 10, sy: 30, sz: 8, rx: 0, ry: 0, rz: Math.PI / 2, col: C('#5a5a60') });
    k.world.add(-88, 0, -79, -58, 10, -71);
    k.rects.push({ x0: -88, z0: -79, x1: -58, z1: -71, h: 10 });
    stairs(k, -48.3, -75, '-x', 3.0, 22, 10 / 22, 0.44, 0, C('#6a6058'));
    for (let i = 0; i < 18; i++) debris.push([R(-58, -46), R(-79, -71), R(0.4, 0.9)]);
    k.fallen = { x0: -88, z0: -79, x1: -58, z1: -71, h: 10 };
    k.landmarks.push({ name: 'Devrik Kule', x: -73, z: -75 });
    ruinTower(-88, -66, -76, -56, 12, C('#605448'));
    ruinTower(-70, -66, -58, -56, 18, C('#525a5e'));
  }
  // ── fallen titan (block 2,0)
  {
    const MET = C('#3a3e48'), MET2 = C('#2a2c34'), GL = C('#ff3a20', 2.6);
    solid(k, 19, 0, -80, 29, 7.6, -64, MET);
    k.st.mm(20, 7.6, -78, 28, 7.64, -66, MET2);
    k.gl.t('sph', 24, 7.5, -72, 2.8, 1.4, 2.8, C('#ffb060', 3));
    solid(k, 20.5, 0, -87, 27.5, 5.5, -80.5, MET2);
    k.gl.mm(21.5, 3.2, -87.08, 23.6, 4.0, -87.0, GL); k.gl.mm(24.4, 3.2, -87.08, 26.5, 4.0, -87.0, GL);
    solid(k, 29, 0, -78, 42, 3.5, -74, MET); solid(k, 29, 0, -70, 41, 3.5, -66, MET);
    k.st.mm(40, 0, -79, 44, 5, -73, MET2); k.st.mm(39, 0, -71, 43, 5, -65, MET2);
    ramp(k, 24, 0, -49, 24, 7.6, -64.2, 3.6, MET, 1.2, true);
    for (let f = 0; f < 4; f++) k.st.box(22.6 + f * 0.95, 0.4, -47.8, 0.5, 0.8, 2.0, MET2);
    solid(k, 14.8, 0, -75.2, 17.2, 24, -72.8, MET);
    k.st.box(16, 25.2, -74, 3.2, 2.4, 3.2, MET2); for (let f = 0; f < 3; f++) k.st.box(15 + f, 27.4, -74, 0.5, 2.2, 0.6, MET2);
    k.gl.mm(17.25, 4, -74.4, 17.35, 22, -73.6, C('#ff5a20', 1.6));
    fires.push({ x: 27.5, y: 7.7, z: -79, s: 1.0 }, { x: 33, y: 3.6, z: -76, s: 1.0 });
    k.titan = true;
    k.landmarks.push({ name: 'Düşmüş Titan', x: 26, z: -72 });
  }
  // ── survivor camp "Sığınak" (block 1,3)
  {
    const SB = C('#7a6a48'), TENT = ['#5a6a3a', '#7a5a3a', '#3a5a6a', '#6a4a5a'];
    const bag = (x0, z0, x1, z1) => solid(k, x0, terrainY((x0 + x1) / 2, (z0 + z1) / 2) - 0.2, z0, x1, 1.2, z1, SB);
    bag(-42, 62, -27, 63); bag(-21, 62, -6, 63); bag(-42, 89, -6, 90); bag(-42, 63, -41, 89); bag(-7, 63, -6, 72); bag(-7, 78, -6, 89);
    for (const [x, z] of [[-36, 68], [-30, 68], [-36, 84], [-26, 86], [-14, 70]]) {
      solid(k, x - 2, 0, z - 1.6, x + 2, 1.6, z + 1.6, C(k.pick(TENT)));
      k.st.t('pyr', x, 2.4, z, 4.4, 1.6, 3.4, C(k.pick(TENT)));
    }
    // campfire
    k.st.t('cyl', -24, 0.15, 76, 2.2, 0.3, 2.2, C('#3a3430'));
    fires.push({ x: -24, y: 0.4, z: 76, s: 1.1, light: true });
    // water tank + radio mast + generator
    solid(k, -13, 0, 82, -9, 2.2, 86, C('#4a5a6a')); solid(k, -14.4, 0, 83, -13, 1.1, 84.6, C('#6a4a2a')); solid(k, -12.2, 2.2, 82.8, -9.8, 3.6, 85.2, C('#5a6a7a'));
    k.st.box(-16, 9, 87, 0.3, 18, 0.3, C('#8a8a90')); k.st.box(-16, 17, 87, 3, 0.1, 0.1, C('#8a8a90')); k.warn.push([-16, 18.3, 87]);
    solid(k, -32, 0, 86, -29, 1.4, 88, C('#6a6a3a')); k.gl.box(-30.5, 1.6, 86, 0.2, 0.2, 0.2, C('#7cff4a', 2.5));
    for (const [x, z] of [[-38, 76], [-20, 66], [-10, 76]]) solid(k, x - 0.6, 0, z - 0.6, x + 0.6, 1.1, z + 0.6, C('#6a4a2a'));
    facadeSign(k, -24, 2.6, 62, 0, -1, 6, 2, C('#7cff4a'), 0.1, true);
    k.landmarks.push({ name: 'Sığınak', x: -24, z: 76 });
  }
  // ── metro pit "Yıkık Metro Girişi"
  {
    const P = PIT, WALL = C('#5a5650'), TILE = C('#8a8478');
    k.st.mm(P.x0, P.y - 0.4, P.z0, P.x1, P.y, P.z1, TILE);
    for (let x = P.x0 + 1; x < P.x1; x += 2) k.st.mm(x, P.y, P.z0, x + 0.06, P.y + 0.01, P.z1, C('#6a6458'));
    k.st.mm(P.x0, P.y, P.z0 + 6, P.x1, P.y + 0.02, P.z0 + 6.6, C('#e0b020'));
    for (const z of [P.z0 + 2, P.z0 + 4]) k.st.mm(P.x0, P.y, z - 0.1, P.x1, P.y + 0.15, z + 0.1, C('#5a4a40'));
    // walls + guard rails (one collider each: from pit floor to rail top)
    solid(k, P.x0 - 0.4, P.y, P.z0 - 0.4, P.x1 + 0.4, 1.1, P.z0, WALL);
    solid(k, P.x0 - 0.4, P.y, P.z0, P.x0, 1.1, P.z1 + 0.4, WALL);
    solid(k, P.x1, P.y, P.z0, P.x1 + 0.4, 1.1, P.z1 + 0.4, WALL);
    solid(k, P.x0, P.y, P.z1, -76, 1.1, P.z1 + 0.4, WALL);
    solid(k, -70, P.y, P.z1, P.x1, 1.1, P.z1 + 0.4, WALL);
    stairs(k, -73, P.z1 - 13 * 0.8, '+z', 6, 13, 6 / 13, 0.8, P.y, C('#7a7468'), P.y);
    // tunnel mouth on the west wall
    k.st.mm(P.x0 + 0.01, P.y, -34, P.x0 + 0.03, P.y + 4.6, -26, C('#050506'));
    k.gl.mm(P.x0 + 0.02, P.y + 4.6, -34.3, P.x0 + 0.12, P.y + 4.9, -25.7, C('#ff8a30', 2));
    k.gl.mm(P.x0 + 0.02, P.y, -34.3, P.x0 + 0.12, P.y + 4.9, -34.0, C('#ff8a30', 2)); k.gl.mm(P.x0 + 0.02, P.y, -26.0, P.x0 + 0.12, P.y + 4.9, -25.7, C('#ff8a30', 2));
    // derailed train car (climb via crates)
    k.blds.push({ x: -64, y: P.y, z: -31, sx: 14, sy: 3.4, sz: 3.2, rx: 0, ry: 0.12, rz: 0.06, col: C('#8a8a40') });
    k.world.add(-71, P.y, -33, -57, P.y + 3.4, -29);
    solid(k, -72.6, P.y, -32.6, -71.0, P.y + 1.3, -31.0, C('#6a4a2a')); solid(k, -72.6, P.y, -31.0, -71.0, P.y + 2.4, -29.4, C('#7a5a34'));
    // entrance canopy with sign
    for (const x of [-76.4, -69.6]) k.st.box(x, 1.6, -15.2, 0.25, 3.2, 0.25, C('#3a3a40'));
    k.st.mm(-77, 3.2, -16.2, -69, 3.45, -14.2, C('#3a3a40'));
    facadeSign(k, -73, 3.9, -15.2, 0, 1, 6, 4, C('#29e8ff'), 0.85, true);
    fires.push({ x: -60, y: P.y + 0.3, z: -20, s: 0.8 });
    k.landmarks.push({ name: 'Metro Girişi', x: -72, z: -28 });
  }
  // ── river: bridges
  k.wat.mm(-140, -2.25, 22, 140, -2.2, 50, [1, 1, 1]);
  k.waterRects.push({ x0: -Y_HALF, z0: 24, x1: Y_HALF, z1: 48 });
  {
    const BR = C('#7a746a');
    stairs(k, 0, 12, '+z', 10, 8, 3 / 8, 1.0, 0, BR, -0.5);
    k.st.mm(-5, 2.2, 20, 5, 3.0, 34.9, BR); W.add(-5, 2.2, 20, 5, 3.0, 34.9, true);
    k.st.mm(-5, 2.2, 37.1, 5, 3.0, 52, BR); W.add(-5, 2.2, 37.1, 5, 3.0, 52, true);
    for (let z = 52; z < 60; z += 1) { const top = 3 - ((z - 52) + 1) * 3 / 8; solid(k, -5, -0.5, z, 5, top, z + 1, BR); }
    // railings with gaps
    for (const sx of [-5.2, 5.2]) for (const [z0, z1] of [[20, 27], [29, 34], [38, 45], [47, 52]]) { k.st.mm(sx - 0.2, 3.0, z0, sx + 0.2, 4.0, z1, BR); W.add(sx - 0.2, 3.0, z0, sx + 0.2, 4.0, z1, true); }
    for (const z of [28, 44]) for (const sx of [-3, 3]) solid(k, sx - 0.7, -3.6, z - 0.7, sx + 0.7, 2.2, z + 0.7, C('#5a5650'));
    k.st.slab(0, 2.6, 34.9, 0, -3.0, 37.0, 9, 0.8, BR);
    for (let r = 0; r < 6; r++) k.st.box(R(-4, 4), 2.6, 34.9, 0.08, 1.2, 0.08, REBAR, 0, R(-0.5, 0.5), 0);
    // collapsed bridge at x=-48
    for (const z of [30, 42]) solid(k, -50, -3.6, z - 0.8, -46, z === 30 ? 1.0 : -0.8, z + 0.8, C('#5a5650'));
    k.st.slab(-48, 0, 21, -48, -2.6, 31, 8, 0.8, BR); ramp(k, -48, 0, 21.2, -48, -2.6, 30.4, 7, BR, 0.1, true);
    k.st.slab(-48, -1, 38, -48, -3.2, 46, 8, 0.8, mulC(BR, 0.9));
    // rail bridge at x=60 with hanging carriage
    for (const z of [30, 42]) solid(k, 58, -3.6, z - 1, 62, 4, z + 1, C('#4a4a50'));
    k.st.mm(57.5, 4, 22, 62.5, 4.6, 33, C('#5a3a2a')); k.st.slab(60, 4.6, 33, 60, -1.5, 40, 5, 0.6, C('#5a3a2a'));
    k.blds.push({ x: 60, y: -2.4, z: 41, sx: 3, sy: 3.2, sz: 13, rx: -0.42, ry: 0.05, rz: 0, col: C('#6a7a50') });
    k.landmarks.push({ name: 'Yıkık Köprü', x: 0, z: 36 });
  }
  // ── burnt cars, barricades
  const carG = new Geo();
  for (let n = 0; n < k.Q(14, 18, 24); n++) {
    const onX = k.rnd() < 0.5, c = onX ? k.pick(Y_XS) : k.pick([-96, -48, 0, 96]), a = R(-110, 110);
    let x = onX ? c + R(-3, 3) : a, z = onX ? a : c + R(-3, 3);
    if (z > 10 && z < 62 && Math.abs(x) < 7) continue;
    if (z > 18 && z < 52) continue;
    if (Math.hypot(x - 3, z + 3) < 8) continue;
    const ry = onX ? (k.rnd() < 0.5 ? 0 : Math.PI) + R(-0.5, 0.5) : Math.PI / 2 + R(-0.5, 0.5), flip = k.rnd() < 0.2;
    const y = terrainY(x, z), col = C(k.pick(['#3a2a24', '#2a2420', '#4a3a30', '#5a3424']));
    carG.box(x, y + (flip ? 1.0 : 0.6), z, 1.9, 0.62, 4.3, col, ry, 0, flip ? Math.PI : 0);
    carG.box(x, y + (flip ? 0.4 : 1.15), z, 1.7, 0.55, 2.2, mulC(col, 0.6), ry);
    const ex = Math.abs(Math.sin(ry)) * 2.2 + Math.abs(Math.cos(ry)) * 1.0, ez = Math.abs(Math.cos(ry)) * 2.2 + Math.abs(Math.sin(ry)) * 1.0;
    W.add(x - ex, y - 0.2, z - ez, x + ex, y + 1.4, z + ez);
    if (k.rnd() < 0.3) fires.push({ x, y: y + 1.2, z, s: 0.7 });
  }
  { const g = carG.build(); if (g) { const m = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ vertexColors: true })); m.name = 'burntCars'; m.castShadow = k.shadows; k.scene.add(m); } }
  for (const [x, z, ry] of [[-8, 10, 0], [8, 10, 0], [-24, 58, 0], [-3, 64, Math.PI / 2], [-50, -12, Math.PI / 2], [90, 54, 0.3]]) {
    const ex = ry ? 0.35 : 1.5, ez = ry ? 1.5 : 0.35, y = terrainY(x, z);
    k.st.box(x, y + 0.45, z, 3, 0.9, 0.6, C('#8a8478'), ry); W.add(x - ex, y - 0.2, z - ez, x + ex, y + 0.9, z + ez);
  }
  // ── debris chunks (instanced) + crater decals
  for (let n = 0; n < k.Q(60, 100, 150); n++) {
    const x = R(-112, 112), z = R(-112, 112);
    if (z > 20 && z < 52) continue;
    if (x > PIT.x0 - 1 && x < PIT.x1 + 1 && z > PIT.z0 - 1 && z < PIT.z1 + 1) continue;
    if (W.heightAt(x, z) - terrainY(x, z) > 0.2) continue;
    debris.push([x, z, R(0.25, 0.8)]);
  }
  for (const [mx, mz, r] of mounds) for (let d = 0; d < k.Q(2, 3, 5); d++) { const a = R(0, TAU), rr = R(0, r); debris.push([mx + Math.cos(a) * rr, mz + Math.sin(a) * rr, R(0.4, 1.3)]); }
  {
    // 'medium' drops every 12th chunk to pay for the survivor camp (same RNG stream, so the layout is unchanged)
    const okD = debris.filter(([x, z], i) => !(x > PIT.x0 - 0.5 && x < PIT.x1 + 0.5 && z > PIT.z0 - 0.5 && z < PIT.z1 + 0.5) && !(k.q === 'medium' && i % 12 === 11));
    const im = new THREE.InstancedMesh(new THREE.DodecahedronGeometry(1, 0), new THREE.MeshLambertMaterial({ flatShading: true }), Math.max(1, okD.length));
    const c = new THREE.Color();
    okD.forEach(([x, z, s], i) => {
      const y = W.heightAt(x, z);
      _e.set(R(0, 3), R(0, 6), R(0, 3)); _q.setFromEuler(_e);
      im.setMatrixAt(i, _m4.compose(_p.set(x, y + s * 0.25, z), _q, _s.set(s * R(0.8, 1.4), s * R(0.5, 0.9), s * R(0.8, 1.4))));
      im.setColorAt(i, c.set(k.pick(['#6a645c', '#5a544c', '#7a7064', '#4a4440', '#3a3430'])));
      if (s > 1.05) W.add(x - s * 0.6, y - 0.2, z - s * 0.6, x + s * 0.6, y + s * 0.6, z + s * 0.6);
    });
    im.count = okD.length; im.name = 'debris'; im.castShadow = k.shadows;
    k.scene.add(im);
  }
  for (const [cx, cz, r, d] of CRATERS) {
    const seg = k.Q(18, 18, 20), rr = r * 0.42;
    for (let s = 0; s < seg; s++) {
      const a0 = (s / seg) * TAU, a1 = ((s + 1) / seg) * TAU;
      const p = (a, rad) => [cx + Math.cos(a) * rad, terrainY(cx + Math.cos(a) * rad, cz + Math.sin(a) * rad) + 0.07, cz + Math.sin(a) * rad];
      k.ad.quad(p(a0, 0.01), p(a1, 0.01), p(a1, rr), p(a0, rr), C('#ff4a10', 0.9));
    }
    k.ad.t('disc', cx, terrainY(cx, cz) + 0.09, cz, rr * 1.0, 1, rr * 1.0, C('#ffa040', 0.7));
    k.emit.smoke.push({ x: cx, y: terrainY(cx, cz) + 0.5, z: cz, n: 10 });
    fires.push({ x: cx + R(-1, 1), y: terrainY(cx, cz) + 0.3, z: cz + R(-1, 1), s: 1.0, light: d > 3.1 });
    k.landmarks.push({ name: 'Krater', x: cx, z: cz });
  }

  // rubble detail (visual only): broken floor slabs with rebar, rusted girders, puddles reflecting the burning sky
  {
    const nSl = k.Q(0, 0, 140), SLAB = ['#6a645c', '#5a554e', '#77706a', '#4e4a46'], RUST = C('#5a3424');
    const spots = [...mounds.map(([x, z, r]) => [x, z, r]), ...debris.filter((_, i) => i % 4 === 0).map(([x, z]) => [x, z, 1.5])];
    for (let n = 0; n < nSl && spots.length; n++) {
      const [mx, mz, mr] = spots[Math.floor(k.dr() * spots.length) % spots.length];
      const a = k.d(0, TAU), rr = k.d(0, mr), x = mx + Math.cos(a) * rr, z = mz + Math.sin(a) * rr;
      if (x > PIT.x0 - 1 && x < PIT.x1 + 1 && z > PIT.z0 - 1 && z < PIT.z1 + 1) continue;
      if (z > 21 && z < 51) continue;
      const y = terrainY(x, z), ry = k.d(0, TAU);
      if (k.dr() < 0.72) {
        const sx = k.d(1.6, 3.6), sz = k.d(1.2, 2.8), rx = k.d(-0.6, 0.6), rz = k.d(-0.5, 0.5);
        k.st.box(x, y + 0.25, z, sx, k.d(0.18, 0.3), sz, C(k.dpick(SLAB)), ry, rx, rz);
        if (k.q === 'high') for (let r = 0; r < 3; r++) k.st.box(x + Math.cos(ry) * sx * 0.5, y + 0.35, z - Math.sin(ry) * sx * 0.5 + k.d(-0.6, 0.6), 0.05, k.d(0.6, 1.4), 0.05, REBAR, ry, k.d(-0.9, 0.9), k.d(-0.9, 0.9));
      } else {
        const L = k.d(3, 7);
        k.st.box(x, y + 0.4, z, 0.32, 0.34, L, RUST, ry, k.d(-0.35, 0.1), 0);
        if (k.q === 'high') k.st.box(x, y + 0.4, z, 0.06, 0.3, L * 0.98, mulC(RUST, 0.7), ry, k.d(-0.35, 0.1), 0);
      }
    }
    const nPd = k.Q(0, 0, 24);
    for (let n = 0, tries = 0; n < nPd && tries < 200; tries++) {
      const onX = k.dr() < 0.5, c = onX ? k.dpick(Y_XS) : k.dpick([-96, -48, 0, 96]), a = k.d(-110, 110);
      const x = onX ? c + k.d(-3, 3) : a, z = onX ? a : c + k.d(-3, 3);
      if (z > 18 && z < 54) continue;
      if (x > PIT.x0 - 3 && x < PIT.x1 + 3 && z > PIT.z0 - 3 && z < PIT.z1 + 3) continue;
      const y = terrainY(x, z), r = k.d(1.0, 2.6);
      if (Math.abs(terrainY(x + r, z) - y) > 0.08 || Math.abs(terrainY(x - r, z) - y) > 0.08 || Math.abs(terrainY(x, z + r) - y) > 0.08 || Math.abs(terrainY(x, z - r) - y) > 0.08) continue;
      if (W.heightAt(x, z) - y > 0.1) continue;
      k.wat.t('disc', x, y + 0.035, z, r * 2, 1, r * k.d(1.2, 2), [1, 1, 1], k.d(0, 3)); n++;
    }
  }
  // fire light pools (additive decals) under every fire
  const poolFires = k.q === 'high' ? fires : [...fires].sort((a, b) => (b.light ? 1 : 0) - (a.light ? 1 : 0) || b.s - a.s).slice(0, 5);
  for (const f of poolFires) {
    const gy = terrainY(f.x, f.z), onGround = f.y - gy < 2;
    k.ad.radial(f.x, gy + 0.22, f.z, (onGround ? 5.5 : 4) * f.s + 1.5, C('#ff6a20', onGround ? 0.42 : 0.2), k.Q(6, 6, 14), 0.38);
  }

  // fires: particles + flickering lights
  const fireP = [], smokeP = [], emb = [];
  const nL = k.Q(0, 3, 6);
  fires.sort((a, b) => (b.light ? 1 : 0) - (a.light ? 1 : 0) || b.s - a.s);
  fires.forEach((f, i) => {
    const nf = Math.round(k.Q(6, 10, 14) * f.s);
    for (let j = 0; j < nf; j++) fireP.push({ x: f.x + R(-0.6, 0.6) * f.s, y: f.y, z: f.z + R(-0.6, 0.6) * f.s, life: R(0.7, 1.3), size: R(1.2, 2.2) * f.s, spread: 0.4 * f.s });
    for (let j = 0; j < Math.round(k.Q(2, 4, 6) * f.s); j++) smokeP.push({ x: f.x, y: f.y + 1.5, z: f.z, life: R(6, 10), size: R(4, 7) * f.s, spread: 3 });
    for (let j = 0; j < k.Q(2, 3, 5); j++) emb.push({ x: f.x, y: f.y + 0.5, z: f.z, life: R(1.5, 3), size: R(0.15, 0.3), spread: 2.5 });
    if (i < nL) { const L = new THREE.PointLight('#ff7a30', 18, 26, 1.6); L.position.set(f.x, f.y + 1.6, f.z); k.scene.add(L); k.lights.push({ L, base: 18, ph: R(0, TAU) }); }
  });
  fires.slice(0, k.Q(3, 6, 9)).forEach((f) => { for (let j = 0; j < k.Q(5, 10, 16); j++) smokeP.push({ x: f.x + R(-1, 1), y: f.y + 2, z: f.z + R(-1, 1), life: R(12, 19), size: R(7, 13) * Math.max(0.8, f.s), spread: 4 }); });
  for (const e of k.emit.smoke) for (let j = 0; j < k.Q(4, 7, e.n); j++) smokeP.push({ x: e.x + R(-2, 2), y: e.y, z: e.z + R(-2, 2), life: R(8, 13), size: R(6, 10), spread: 5 });
  survivorCamp(k, terrainY, fireP, smokeP, emb);
  particles(k, smokeP, { a: C('#3a302c'), b: C('#1a1614'), rise: 2.2, size: 1, alpha: 0.42, wind: [0.9, 0.3], name: 'smoke', order: 6 });
  particles(k, fireP, { a: C('#ffd070', 1.6), b: C('#ff3a10', 1.2), rise: 2.0, size: 1, alpha: 0.85, additive: true, fire: true, name: 'fire', order: 7 });
  particles(k, emb, { a: C('#ffb050', 2), b: C('#ff4010', 1.5), rise: 3.5, size: 1, alpha: 0.9, additive: true, fire: true, name: 'embers', order: 7 });
  const ash = [];
  for (let n = 0; n < k.Q(500, 1200, 2200); n++) ash.push({ x: R(-130, 130), y: R(0, 46), z: R(-130, 130), life: 1, size: R(0.12, 0.24), spread: 1.2 });
  particles(k, ash, { a: C('#c8bcb0'), b: C('#c8bcb0'), rise: 0.9, size: 1, alpha: 0.55, fall: true, name: 'ash', order: 8 });

  if (k.q === 'high') {
    // towering smoke columns over the craters + the biggest fires (skyline drama)
    const spots = CRATERS.map(([x, z, r]) => [x, z, r * 0.35]).concat(fires.filter((f) => f.s >= 1).slice(0, 3).map((f) => [f.x, f.z, 1.6]));
    const pg = new THREE.CylinderGeometry(1, 0.22, 1, 18, 6, true).translate(0, 0.5, 0);
    const pm = new THREE.ShaderMaterial({ uniforms: { ...fogU(), uTime: k.T, uCol: { value: v3(C('#2a221e', 0.9)) }, uFire: { value: v3(C('#ff6a20', 0.9)) } },
      vertexShader: PLUME_VS, fragmentShader: PLUME_FS, fog: true, transparent: true, depthWrite: false, side: THREE.DoubleSide });
    const plumes = new THREE.InstancedMesh(pg, pm, spots.length);
    spots.forEach(([x, z, r], i) => {
      const h = k.d(55, 85), w = k.d(13, 19);
      _e.set(k.d(-0.08, 0.08), k.d(0, TAU), k.d(0.04, 0.12), 'YXZ'); _q.setFromEuler(_e);
      plumes.setMatrixAt(i, _m4.compose(_p.set(x, terrainY(x, z) - 0.5, z), _q, _s.set(w, h, w * k.d(0.8, 1.1))));
    });
    plumes.instanceMatrix.needsUpdate = true; plumes.computeBoundingSphere?.();
    plumes.name = 'plumes'; plumes.renderOrder = 5; plumes.frustumCulled = false;
    k.scene.add(plumes);
  }
  const warnMesh = new THREE.InstancedMesh(new THREE.SphereGeometry(0.3, k.q === 'high' ? 8 : 6, k.q === 'high' ? 6 : 4), new THREE.MeshBasicMaterial({ color: new THREE.Color(3, 0.2, 0.2), toneMapped: false }), Math.max(1, k.warn.length));
  k.warn.forEach(([x, y, z], i) => warnMesh.setMatrixAt(i, _m4.makeTranslation(x, y, z)));
  warnMesh.count = k.warn.length; warnMesh.name = 'warnLights';
  k.scene.add(warnMesh);

  finalize(k, {
    water: [C('#1a1410'), C('#5a3a2a'), C('#ff8a30', 0.9)],
    build: { sunDir: [0.62, 0.22, -0.5], sunCol: C('#ff9a60', 0.75), sky: C('#8a5a48', 0.5), gnd: C('#20140e', 0.6), winA: C('#ff7a20', 1.6), winB: C('#ffb040', 1.4), lit: 0.1, ruin: true, bounce: C('#ff6a20', 0.17),
      fires: fires.slice(0, k.Q(0, 4, 8)).map((f) => [f.x, f.y + 1.2, f.z, 2.2 + f.s * 1.6]), fireCol: C('#ff7a30', 1.0) },
    signTexts: SIGN_TEXTS_Y, signFlicker: 0.75,
  });

  // ── POIs
  const tiers = {
    kucuk: () => ({ gold: k.ri(4, 7) * 100, items: { bio_cip: k.ri(1, 3) } }),
    buyuk: () => ({ gold: k.ri(10, 16) * 100, crystals: k.ri(15, 25), items: { beceri_kitabi: 1, kristal_toz: 2 } }),
    efsanevi: () => ({ gold: 4000, crystals: 80, items: { tier_cekirdek: 1, sandik_kahraman: 1 } }),
  };
  const chest = (id, x, z, tier, name, opt) => poi(k, 'chest', id, x, z, { name, tier, rewards: tiers[tier]() }, opt);
  chest('yk_sandik_1', -32, 72, 'kucuk', 'İkmal Sandığı');
  chest('yk_sandik_2', -18, 84, 'kucuk', 'Sığınak Erzağı');
  chest('yk_sandik_3', 0, 24, 'buyuk', 'Köprü Sandığı', { roof: 3.0 });
  chest('yk_sandik_4', 36, -30, 'buyuk', 'Kule Çatısı Sandığı', { roof: 10 });
  chest('yk_sandik_5', -66, -75, 'buyuk', 'Devrik Kule Sandığı', { roof: 10 });
  chest('yk_sandik_6', -60, -36, 'buyuk', 'Metro Sandığı', { deep: true });
  chest('yk_sandik_7', 0, -60.5, 'kucuk', 'Krater Kıyısı Sandığı');
  chest('yk_sandik_8', 40, 14, 'kucuk', 'Nehir Kıyısı Sandığı');
  chest('yk_sandik_9', 96, -66, 'kucuk', 'Hurda Sandığı');
  chest('yk_sandik_10', 36, -76, 'kucuk', 'Titan Bacağı Sandığı', { roof: 3.5 });
  chest('yk_sandik_11', -80, 56, 'kucuk', 'Kuzey Yolu Sandığı');
  chest('yk_sandik_12', 60, 96, 'kucuk', 'Kenar Mahalle Sandığı');
  chest('yk_sandik_13', -20, 36, 'buyuk', 'Batık Sandık', { deep: true });
  chest('yk_sandik_14', 24, -67, 'efsanevi', 'Titan Çekirdeği Sandığı', { roof: 7.6 });
  const sec = (id, x, z, name, hint, rewards, opt = {}) => poi(k, 'secret', id, x, z, { name, hint, rewards, hidden: true, ...(opt.fly ? { needsFly: true } : {}) }, opt);
  sec('yk_gizli_1', 24, -77, 'Titanın Kara Kutusu', 'Düşmüş Titan\'ın göğsüne uzanan kolundan yukarı yürü.', { crystals: 45, items: { kristal_toz: 2 } }, { roof: 7.6 });
  sec('yk_gizli_2', -64, -31, 'Vagondaki Kaset', 'Metro çukurundaki raydan çıkmış vagonun tepesine sandıklardan tırman.', { crystals: 40, gold: 900 }, { roof: -6 + 3.4, r: 0.55 });
  sec('yk_gizli_3', -86, -37, 'Tünel Ağzındaki Pusula', 'Metro tünelinin karanlık ağzının hemen önüne bak.', { crystals: 30, items: { bio_cip: 3 } }, { deep: true });
  sec('yk_gizli_4', 2, 40, 'Köprü Altındaki Anahtar', 'Kırık köprünün altına, nehrin dibine in.', { crystals: 35, items: { beceri_kitabi: 1 } }, { deep: true });
  sec('yk_gizli_5', 14, -33, 'Kule Tepesindeki Bayrak', 'Yaslanan kulenin yanındaki yüksek harabenin çatısı. Uçmadan ulaşılmaz.', { crystals: 70, items: { tier_cekirdek: 1 } }, { roof: 22, fly: true });
  sec('yk_gizli_6', 48, -96, 'Krater Kalbi Taşı', 'Güney krateri hâlâ sıcak; tam ortasına in.', { crystals: 35, gold: 1000 }, { deep: true });
  sec('yk_gizli_7', -11, 84, 'Su Deposu Vanası', 'Sığınaktaki su deposunun üstüne çık.', { crystals: 30, items: { kristal_toz: 2 } }, { roof: 3.6, r: 0.55 });
  for (const n of NPC_DEFS.yikik) poi(k, 'npc', n.poiId, n.at[0], n.at[1], npcData(n), n.roof != null ? { roof: n.roof } : n.deep ? { deep: true } : {});
  for (const p of PORTALS_Y) poi(k, 'portal', p.id, p.at[0], p.at[1], { ...p.data }, { r: 1.4, ...(p.deep ? { deep: true } : {}) });
  for (const l of LORE_Y) poi(k, 'lore', l.id, l.at[0], l.at[1], { title: l.title, text: l.text, rewards: { gold: 300 } }, l.deep ? { deep: true } : {});

  const padGeo = new Geo();
  for (const p of k.pois) if (p.type === 'portal') padGeo.t('torus', p.pos.x, p.pos.y + 0.06, p.pos.z, 5.2, 5.2, 5.2, C('#ff5a20', 2.4), 0, Math.PI / 2);
  const pg = padGeo.build();
  if (pg) { const m = new THREE.Mesh(pg, new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false })); m.name = 'portalPads'; k.scene.add(m); }

  const sp = findSpot(k, 3, -2, { r: 0.9 });
  const spawn = new THREE.Vector3(sp.x, sp.y, sp.z);
  const update = (dt, t) => {
    dt = Number.isFinite(dt) ? Math.min(Math.max(dt, 0), 0.1) : 0;
    const T = Number.isFinite(t) ? t : k.T.value + dt;
    k.T.value = T;
    for (let i = 0; i < k.lights.length; i++) { const o = k.lights[i]; o.L.intensity = o.base * (0.72 + 0.18 * Math.sin(T * 9 + o.ph) + 0.1 * Math.sin(T * 23.7 + o.ph * 2)); }
    const on = (T % 2) < 0.9; warnMesh.material.color.setRGB(on ? 3 : 0.15, on ? 0.2 : 0.02, on ? 0.2 : 0.02);
    // distant dry lightning behind the smoke: a double flicker every ~13 s
    const ph = T % 13.3, fl = ph < 0.09 ? 1 : ph > 0.17 && ph < 0.3 ? 0.7 * (1 - (ph - 0.17) / 0.13) : 0;
    k.flash.value = fl * 0.55; k.hemi.intensity = 0.85 * (1 + fl * 1.4);
  };
  return result(k, spawn, 0, update, { killY: -30, flyCeiling: 110 });
}

// ═══════════════════════════════════════════════ data: NPCs, portals, lore ═══════════════════════════════════════════════
const NPC_DEFS = {
  metropol: [
    { npcId: 'mt_selin', poiId: 'Kurye Selin', name: 'Kurye Selin', quests: ['qa_1'], at: [6, 16], color: '#f97316', title: 'Uçan Kurye',
      body: 'slim', parts: ['goggles', 'backpack', 'belt'], lines: ['Paket, adres, teslim… Şehir hiç uyumaz, ben de öyle.', 'Dronum rüzgâra kapılmasa hayat güzel olurdu.', 'Kuleler arasında kestirme yolu bilen tek kişi benim, sor bakalım!'] },
    { npcId: 'mt_baran', poiId: 'Teknisyen Baran', name: 'Teknisyen Baran', quests: ['qa_2'], at: [-110, 27], color: '#22d3ee', title: 'Anten Ustası',
      body: 'athletic', parts: ['helmet_visor', 'belt', 'gauntlets'], lines: ['Eski Mahalle\'nin çatıları birbirine bağlı, bilen için tek bir sokak gibi.', 'Merdivenden çık, rampaları takip et; şehrin en güzel manzarası oradan görünür.', 'Bu frekans… Konsey\'in imzası olabilir mi?'] },
    { npcId: 'mt_husnu', poiId: 'Hüsnü Usta', name: 'Hüsnü Usta', quests: ['qa_3'], at: [-35, 57.5], color: '#facc15', title: 'Dönerci',
      body: 'heavy', parts: ['beard', 'belt'], lines: ['Kırk yıldır aynı köşedeyim, şehir değişti ben değişmedim.', 'Neon Çarşı\'da en iyi döner bende, gerisi laf!', 'Gece yarısı kapıdan çıkan sesleri duyuyor musun? Ben duyuyorum.'] },
    { npcId: 'mt_mira', poiId: 'Gezgin Mira', name: 'Gezgin Mira', quests: ['qa_4'], at: [40, -55], color: '#a78bfa', title: 'Turist',
      body: 'slim', parts: ['hair_long', 'scarf', 'backpack'], lines: ['Bu park gece bile ışıl ışıl, inanılmaz!', 'Yazıtlar şehrin hafızası; her birinde başka bir hikâye var.', 'Fenerin oradan liman muhteşem görünüyormuş, gitmem lazım.'] },
    { npcId: 'mt_nuri', poiId: 'Bekçi Nuri', name: 'Bekçi Nuri', quests: ['qa_5'], at: [27, -132], color: '#64748b', title: 'Gece Bekçisi',
      body: 'athletic', parts: ['hood', 'belt'], lines: ['Tünellerden gelen ışığı ilk ben gördüm, kimse inanmadı.', 'Gece vardiyası uzun, ama şehir güvende olsun yeter.', 'Kahraman mısın? O zaman tam zamanında geldin.'] },
    { npcId: 'mt_deniz', poiId: 'Radyocu Deniz', name: 'Radyocu Deniz', quests: ['qa_6', 'qa_7', 'qa_8'], at: [-10, 109], color: '#f472b6', title: 'Korsan Radyocu',
      body: 'slim', parts: ['hair_bun', 'antenna', 'backpack'], lines: ['Frekans 87.7, Liman Radyosu… Sesimi duyan var mı?', 'Dalgaların sesi bile bu fısıltıyı bastıramıyor.', 'Radyo, şehrin kalp atışıdır. Dinlersen her şeyi duyarsın.'] },
    { npcId: 'mt_riza', poiId: 'Liman Ustası Rıza', name: 'Liman Ustası Rıza', quests: [], at: [-2, 116], color: '#38bdf8', title: 'Liman Ustası',
      body: 'heavy', parts: ['beard', 'scarf'], lines: ['Kızıl Martı otuz yıldır bu iskeleye yanaşır.', 'Güvertesine merdivenden çıkabilirsin, kaptan kızmaz… Pek.', 'Fener söndüğü gece şehre bir şey indi, ben gördüm.'] },
    { npcId: 'mt_melis', poiId: 'Satıcı Melis', name: 'Satıcı Melis', quests: [], at: [-44, 36], color: '#34d399', title: 'Seyyar Satıcı',
      body: 'slim', parts: ['hair_long', 'belt'], lines: ['Holo-bilet, sıcak erişte, yedek batarya! Hepsi burada!', 'Ekranın arkasında bir şeyler parlıyor ama ben bakmaya korkuyorum.', 'Gece Pazarı açılınca bütün şehir buraya akar.'] },
  ],
  yikik: [
    { npcId: 'yk_ece', poiId: 'Kurtarıcı Ece', name: 'Kurtarıcı Ece', quests: ['qa_9'], at: [-27, 70.5], color: '#ef4444', title: 'Arama Kurtarma',
      body: 'athletic', parts: ['helmet_visor', 'backpack', 'gauntlets'], lines: ['Her enkazın altında bir umut olabilir, aramayı bırakmayız.', 'Sığınak küçük ama sıcak. Herkese yer var.', 'Köprü yarıdan kırık, atlarken dikkat et.'] },
    { npcId: 'yk_kadir', poiId: 'Yaşlı Kadir', name: 'Yaşlı Kadir', quests: ['qa_10'], at: [-21, 79.5], color: '#a16207', title: 'Sığınağın Bilgesi',
      body: 'slim', parts: ['beard', 'robe'], lines: ['Bu şehir doğduğumda yemyeşildi evlat.', 'Su, hayattır. Gerisi bekleyebilir.', 'Gençler kahraman bekliyor; ben sadece yağmur.'] },
    { npcId: 'yk_lale', poiId: 'Fotoğrafçı Lale', name: 'Fotoğrafçı Lale', quests: ['qa_11'], at: [9, 9], color: '#e879f9', title: 'Belgeci',
      body: 'slim', parts: ['hair_bun', 'scarf'], lines: ['Bir fotoğraf bin yazıttan fazlasını anlatır… Ama yazıtlar da güzel.', 'Köprünün üstünden kraterler bambaşka görünüyor.', 'Yıkımı değil, direnmeyi çekiyorum.'] },
    { npcId: 'yk_tamer', poiId: 'Muhafız Tamer', name: 'Muhafız Tamer', quests: ['qa_12'], at: [-24, 59], color: '#78716c', title: 'Kapı Muhafızı',
      body: 'heavy', parts: ['helmet_full', 'shoulder_pads', 'belt'], lines: ['Sığınağın kapısı benden sorulur.', 'Yağmacılar her gece biraz daha yaklaşıyor.', 'Silahını hazır tut, harabelerde yalnız değilsin.'] },
    { npcId: 'yk_yolcu', poiId: 'Gizemli Yolcu', name: 'Gizemli Yolcu', quests: ['qa_13'], at: [-80, -75], roof: 10, color: '#6366f1', title: '???',
      body: 'slim', parts: ['hood', 'robe', 'eyes_glow'], lines: ['Buraya kadar tırmanan ender kişilerdensin.', 'Bu kule düşmeden önce zaman bir an durdu. Kimse fark etmedi.', 'Gerçek, yazıtlarla kanıtların kesiştiği yerde saklı.'] },
    { npcId: 'yk_nermin', poiId: 'Spiker Nermin', name: 'Spiker Nermin', quests: ['qa_14', 'qa_15', 'qa_16'], at: [-14, 80], color: '#fb7185', title: 'Son Spiker',
      body: 'slim', parts: ['hair_long', 'scarf'], lines: ['"İyi akşamlar…" Bunu yeniden söyleyebilmek istiyorum.', 'Radyo direği hâlâ ayakta; vericiyi onarırsak sesimiz tüm şehre ulaşır.', 'Haber, korkuya karşı en güçlü silahtır.'] },
    { npcId: 'yk_haluk', poiId: 'Metro Bekçisi Haluk', name: 'Metro Bekçisi Haluk', quests: [], at: [-80, -12], color: '#0ea5e9', title: 'Eski Metro Görevlisi',
      body: 'athletic', parts: ['hood', 'belt'], lines: ['Metro tüneli artık başka bir yere açılıyor, oradan yaratıklar geliyor.', 'Merdivenden in, ama tünelin ağzına çok yaklaşma.', 'Son tren hiç istasyona varmadı…'] },
    { npcId: 'yk_zeki', poiId: 'Hurdacı Zeki', name: 'Hurdacı Zeki', quests: [], at: [70, 10], color: '#84cc16', title: 'Hurdacı',
      body: 'heavy', parts: ['goggles', 'backpack', 'gauntlets'], lines: ['Bir titanın parçası kaç para eder, biliyor musun?', 'Yanık arabalardan hâlâ işe yarar devreler çıkıyor.', 'Titanın kolu tam bir rampa, yürüyerek göğsüne çıkabilirsin.'] },
  ],
};
function npcData(n) {
  return {
    npcId: n.npcId, name: n.name, title: n.title, questId: n.quests[0] || null, quest: n.quests[0] || undefined, quests: n.quests.slice(),
    lines: n.lines.slice(), color: n.color,
    model: { body: n.body, height: n.body === 'heavy' ? 1.85 : 1.75, colors: { primary: n.color, secondary: '#2a2f3a', accent: '#e5e7eb', skin: '#d9a77a', glow: n.color, hair: '#2b2118' },
      parts: n.parts.map((type) => ({ type })) },
  };
}
const wave = (list, boss) => (boss ? { enemies: list.map(([id, count]) => ({ id, count })), boss: { id: boss } } : { enemies: list.map(([id, count]) => ({ id, count })) });
const PORTALS_M = [
  { id: 'mt_kapi_1', at: [-106, 58], roof: 8.1, data: { title: 'Çatı Baskını', desc: 'Demir Lejyon dronları Eski Mahalle çatılarına konuşlanmış.', arena: 'sehir', enemyLevel: 10, objective: 'kill', mode: 'explore',
    waves: [wave([['m_robot', 4], ['m_drone', 3]]), wave([['m2_kalkan_birimi', 2], ['m2_tamir_dronu', 2], ['m2_kivilcim_topcusu', 2]], 'e_komutan')], rewards: { gold: 1500, crystals: 20, items: { bio_cip: 3 } } } },
  { id: 'mt_kapi_2', at: [84, 120], data: { title: 'Liman Kaçakçıları', desc: 'Kızıl Çete iskelede yasa dışı boyut kristalleri taşıyor.', arena: 'gemi', enemyLevel: 14, objective: 'boss', mode: 'explore',
    waves: [wave([['m2_cete_kabadayisi', 4], ['m2_cete_tetikcisi', 3]]), wave([['m2_patlayici_kurye', 3], ['e2_hurda_mekanik', 1]]), wave([['m2_cete_tetikcisi', 2]], 'b2_firtina_devi')], rewards: { gold: 2200, crystals: 30, items: { kristal_toz: 2 } } } },
  { id: 'mt_kapi_3', at: [62, -34], data: { title: 'Gölge Ayini', desc: 'Parkın karanlık köşesinde Gölge Tarikatı bir ayin başlatmış.', arena: 'lab', enemyLevel: 18, objective: 'kill', mode: 'explore',
    waves: [wave([['m_golge', 5], ['m2_golge_rahibi', 2]]), wave([['m2_golge_suikastci', 3], ['m2_kara_kuzgun', 3]], 'e2_tarikat_basrahibi')], rewards: { gold: 2600, crystals: 35, items: { beceri_kitabi: 2 } } } },
  { id: 'mt_kapi_4', at: [-72, -132], data: { title: 'Kovan Salgını', desc: 'Metro tünelinden böcek kovanı şehre taşıyor.', arena: 'orman', enemyLevel: 22, objective: 'boss', mode: 'explore',
    waves: [wave([['m_bocek', 6], ['m2_igne_ari', 3]]), wave([['m2_asit_tukuren', 3], ['m2_siskin_kese', 2], ['e2_kovan_muhafizi', 1]]), wave([['m_bocek', 4]], 'b_bocek_kralice')], rewards: { gold: 3200, crystals: 45, items: { tier_cekirdek: 1 } } } },
  { id: 'mt_kapi_5', at: [0, -12], data: { title: 'Demir Lejyon Kulesi', desc: 'Obeliskin dibinde açılan kapı, Demir Lejyon\'un dev makinesine çıkıyor.', arena: 'kule', enemyLevel: 28, objective: 'boss', mode: 'explore',
    waves: [wave([['m_robot', 5], ['m2_kalkan_birimi', 2], ['m2_kivilcim_topcusu', 2]]), wave([['e2_demir_yargic', 1], ['e2_simsek_muhafizi', 1], ['m_drone', 4]]), wave([['m2_tamir_dronu', 3]], 'b2_dunya_yiyen')], rewards: { gold: 4500, crystals: 70, items: { sandik_kahraman: 1 } } } },
];
const PORTALS_Y = [
  { id: 'yk_kapi_1', at: [-96, 20], data: { title: 'Harabe Devriyesi', desc: 'Demir Lejyon devriyesi harabeleri tarıyor.', arena: 'harabe', enemyLevel: 24, objective: 'kill', mode: 'explore',
    waves: [wave([['m_robot', 6], ['m_drone', 3]]), wave([['m2_kalkan_birimi', 3], ['m2_kivilcim_topcusu', 3]], 'e_dev_robot')], rewards: { gold: 2600, crystals: 30, items: { bio_cip: 4 } } } },
  { id: 'yk_kapi_2', at: [-83.5, -30], deep: true, data: { title: 'Metro Tüneli', desc: 'Tünelin öbür ucu Boşluk Kültü\'nün tapınağına açılıyor.', arena: 'lab', enemyLevel: 34, objective: 'boss', mode: 'explore',
    waves: [wave([['m2_bosluk_ruhu', 5], ['m2_hiclik_sifacisi', 2]]), wave([['e2_bosluk_kahini', 1], ['m2_bosluk_ruhu', 4]]), wave([['m2_hiclik_sifacisi', 2]], 'b2_bosluk_titani')], rewards: { gold: 4200, crystals: 60, items: { tier_cekirdek: 1 } } } },
  { id: 'yk_kapi_3', at: [96, 0], deep: true, data: { title: 'Krater Kalbi', desc: 'Doğu kraterinin dibindeki magma yarığından lav yaratıkları çıkıyor.', arena: 'volkan', enemyLevel: 30, objective: 'boss', mode: 'explore',
    waves: [wave([['m_lav', 6], ['m_kristal', 3]]), wave([['e_dev_robot', 1], ['m_lav', 4]], 'b_lav_titan')], rewards: { gold: 3600, crystals: 50, items: { kristal_toz: 3 } } } },
  { id: 'yk_kapi_4', at: [30, 54], data: { title: 'Zaman Kırığı', desc: 'Nehrin kuzey kıyısında zaman çatlamış; Zaman Muhafızları geçişi kapatmak istiyor.', arena: 'zaman', enemyLevel: 38, objective: 'boss', mode: 'explore',
    waves: [wave([['m_zaman', 5], ['m2_saat_nobetcisi', 3]]), wave([['m2_kum_okcusu', 4], ['e2_cag_sovalyesi', 1]]), wave([['m2_saat_nobetcisi', 2]], 'b2_zaman_yilani')], rewards: { gold: 5000, crystals: 75, items: { sandik_kahraman: 1 } } } },
  { id: 'yk_kapi_5', at: [10, -50], data: { title: 'Düşmüş Titan', desc: 'Titanın kalbinde son bir savaşçı uyanıyor.', arena: 'savas', enemyLevel: 45, objective: 'boss', mode: 'explore',
    waves: [wave([['e2_kizil_patron', 1], ['m2_cete_kabadayisi', 4], ['m2_cete_tetikcisi', 3]]), wave([['e2_demir_yargic', 1], ['e2_bosluk_kahini', 1]]), wave([['m2_golge_suikastci', 3]], 'b2_dusmus_savasci')], rewards: { gold: 6500, crystals: 100, items: { sandik_kozmik: 1 } } } },
];
const LORE_M = [
  { id: 'mt_yazit_1', at: [-7, 0], title: 'Nova Meydanı Yazıtı', text: ['Bu obelisk, Kırılma Günü\'nde şehri koruyan ilk Nova Lejyonu kahramanlarının anısına dikildi.', 'Halkaları gece boyunca döner; her dönüş, kurtarılan bir evrenin hatırasıdır.'] },
  { id: 'mt_yazit_2', at: [57, -56], title: 'Bilinmeyen Kahraman', text: ['Adını kimse bilmiyor. Bir gece metro tünelinden çıkan yaratıkları tek başına durdurdu ve kayboldu.', 'Pelerini taştan, cesareti şehrin kendisinden.'] },
  { id: 'mt_yazit_3', at: [84, 125.5], title: 'Fenerin Kitabesi', text: ['Bu fener, boyut fırtınalarında yolunu kaybeden gemiler için yanar.', 'Işığı, gökyüzü yarıldığında bile hiç sönmedi.'] },
  { id: 'mt_yazit_4', at: [-48, 58], title: 'Gece Pazarı Tüzüğü', text: ['Neon Çarşı\'da alınan her şey adil fiyata satılır, her tartışma dönerle çözülür.', 'Konsey ajanlarının çarşıya girmesi yasaktır.'] },
  { id: 'mt_yazit_5', at: [6, -75.5], title: 'Zirve Kulesi Temel Taşı', text: ['Şehrin en yüksek yapısı; tepesindeki kristal, tüm kuleleri tek bir kalkan ağına bağlar.', 'Söylentiye göre zirveye yalnızca uçabilenler varabilir.'] },
];
const LORE_Y = [
  { id: 'yk_yazit_1', at: [38, -50], title: 'Titanın Plakası', text: ['Model: Koruyucu Titan, Seri 7. Görev: şehri korumak.', 'Kırılma Günü kendi şehrine döndürüldü. Kim kontrolü ele geçirdi, kimse bilmiyor.'] },
  { id: 'yk_yazit_2', at: [-7, 12], title: 'Köprü Anıtı', text: ['Bu köprüde son tahliye konvoyu geçerken gökyüzü yarıldı.', 'Ortası çöktü, ama kimse geri dönmedi; herkes karşıya atladı.'] },
  { id: 'yk_yazit_3', at: [-66, -20], deep: true, title: 'Metro Duyurusu', text: ['"Sayın yolcularımız, Merkez hattında sefer yapılamamaktadır."', 'Altına biri elle yazmış: "Tünel artık başka bir şehre çıkıyor."'] },
  { id: 'yk_yazit_4', at: [-34, 82], title: 'Sığınak Duvarı', text: ['Burada kalan herkes adını duvara yazar. Duvar her gün biraz daha doluyor.', 'En altta küçük bir not: "Kahramanlar geri dönecek."'] },
  { id: 'yk_yazit_5', at: [0, -62], title: 'Krater Kayıtları', text: ['Kraterlerin hepsi aynı anda oluştu; deprem değil, gökten inen boyut mızrakları.', 'Hâlâ sıcaklar. Hâlâ bir şey bekliyorlar.'] },
];

export const NPCS_A = {};
for (const map of ['metropol', 'yikik']) for (const n of NPC_DEFS[map]) NPCS_A[n.npcId] = { npcId: n.npcId, poiId: n.poiId, map, ...npcData(n), at: n.at.slice() };

export const POI_IDS_A = {
  metropol: [...Array.from({ length: 14 }, (_, i) => 'mt_sandik_' + (i + 1)), ...Array.from({ length: 7 }, (_, i) => 'mt_gizli_' + (i + 1)),
    ...NPC_DEFS.metropol.map((n) => n.poiId), ...PORTALS_M.map((p) => p.id), ...LORE_M.map((l) => l.id)],
  yikik: [...Array.from({ length: 14 }, (_, i) => 'yk_sandik_' + (i + 1)), ...Array.from({ length: 7 }, (_, i) => 'yk_gizli_' + (i + 1)),
    ...NPC_DEFS.yikik.map((n) => n.poiId), ...PORTALS_Y.map((p) => p.id), ...LORE_Y.map((l) => l.id)],
};

export const MAPS = {
  metropol: {
    id: 'metropol', name: 'Neon Metropol', recLevel: 10, size: { w: 280, d: 280 },
    desc: 'Gökdelenlerin neon ışıklarıyla yandığı dev şehir: trafik, uçan arabalar, Nova Meydanı, Işık Parkı, Neon Çarşı ve liman. Çatılara tırman, sırları bul.',
    bounds: { minX: -M_HALF, maxX: M_HALF, minZ: -M_HALF, maxZ: M_HALF },
    landmarks: ['Nova Meydanı', 'Zirve Kulesi', 'Işık Parkı', 'Neon Çarşı', 'Eski Mahalle', 'Konteyner Sahası', 'Kızıl Martı', 'Fener'],
    build: (quality) => buildMetropol(quality),
  },
  yikik: {
    id: 'yikik', name: 'Yıkık Şehir', recLevel: 25, size: { w: 240, d: 240 },
    desc: 'Kırılma Günü\'nden geriye kalan harabeler: devrik kuleler, kraterler, yanan enkaz, kırık köprü, düşmüş bir titan ve yer altına inen metro girişi.',
    bounds: { minX: -Y_HALF, maxX: Y_HALF, minZ: -Y_HALF, maxZ: Y_HALF },
    landmarks: ['Düşmüş Titan', 'Yaslanan Kule', 'Devrik Kule', 'Metro Girişi', 'Yıkık Köprü', 'Sığınak', 'Krater'],
    build: (quality) => buildYikik(quality),
  },
};
