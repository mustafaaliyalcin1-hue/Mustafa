// NOVA LEJYON v2 — secondary motion (owner: secondary). Hair styles, spring/verlet chains (strands, ribbons, tails) and
// verlet cloth (capes) simulated in WORLD space from the bones' world transforms: inertia comes for free from the rig moving
// (root/hips velocity), plus gravity and light wind noise. Everything is pushed into rig.updaters through ONE per-rig manager.
//
// Exports
//   HAIR_STYLES, HAIR_NAMES (Turkish labels)
//   addHair(rig, style, color) → THREE.Group (attached to the head bone; group.secondary = handle)
//   addChain(rig, bone, {segments, length, radius, color, stiffness, damping, gravity, shape:'strand'|'ribbon'|'tail',
//                        offset:[x,y,z], dir:[x,y,z], curl, taper, width, wind, glow, material, collide, static}) → handle
//   addCloth(rig, bone='chest', {width, length, cols, rows, color, material, offset, flare, wrap, stiffness, damping,
//                                gravity, wind, collide, static, doubleSided, zMax, front}) → handle
//     (a back cape on the chest gets a half-space limit so it can never flip through/over the body to the front)
//   stepSecondary(rig, dt, t)  (what the registered updater calls), resetSecondary(rig) (after cutscene cuts/teleports),
//   setWind({x, z, strength}), getWind()
// handle = { kind, object (THREE.Object3D), sims, static, reset(), setEnabled(on), dispose() }
//
// Units: lengths/offsets are in the anchor bone's local "reference units" (humanoid.js: ~metres of an unscaled 1.85 m
// figure); world scale is read from the bone matrices each frame, so scaled rigs/costumes just work.
// Quality (rig.quality || globalThis.__NL_QUALITY): low → hair is static (built in rest pose, no updater), chains/cloth use
// fewer particles and iterations; medium → fewer strands/rings; high → full.
// Robustness: dt is clamped (≤ 0.05 s per frame, ≤ 3 substeps), a frame gap > 0.5 s or any non-finite value resets to the
// rest pose, anchor jumps (teleports) translate the whole sim, and a hard follow-the-leader pass bounds every particle.
// Per-frame code is allocation-free.
import * as THREE from 'three';
import * as MAT from './materials.js';
import { mergeGeometries, mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

export const HAIR_STYLES = ['short', 'long', 'ponytail', 'spiky', 'braid', 'mane', 'tendrils', 'bun', 'mohawk', 'afro', 'bald'];
export const HAIR_NAMES = {
  short: 'Kısa', long: 'Uzun', ponytail: 'At Kuyruğu', spiky: 'Dikenli', braid: 'Örgü', mane: 'Yele', tendrils: 'Dokunaçlar',
  bun: 'Topuz', mohawk: 'Mohikan', afro: 'Afro', bald: 'Kel',
};

const TAU = Math.PI * 2;
const G = 9.8;
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const fin = (v, d) => (typeof v === 'number' && Number.isFinite(v) ? v : d);
const lerp = (a, b, t) => a + (b - a) * t;
const sstep = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

// ---------------------------------------------------------------- quality
const QCFG = {
  low: { sim: false, radial: 4, rings: 0.5, count: 0.55, iters: 2, segMul: 0.5 },
  medium: { sim: true, radial: 5, rings: 0.75, count: 0.75, iters: 3, segMul: 0.75 },
  high: { sim: true, radial: 6, rings: 1, count: 1, iters: 4, segMul: 1 },
};
function qualityOf(rig) {
  const q = (rig && (rig.quality || rig.lod)) || globalThis.__NL_QUALITY || 'high';
  if (q === 'low' || q === 'medium' || q === 'high') return q;
  return q === 'ultra' ? 'high' : 'high';
}

// ---------------------------------------------------------------- wind
const WIND = { x: 0.55, z: 0.25, strength: 1 };
/** Global wind (world xz direction, strength multiplier; 0 disables). */
export function setWind(o = {}) {
  if (Number.isFinite(o.x)) WIND.x = o.x;
  if (Number.isFinite(o.z)) WIND.z = o.z;
  if (Number.isFinite(o.strength)) WIND.strength = clamp(o.strength, 0, 10);
  return getWind();
}
export function getWind() { return { x: WIND.x, z: WIND.z, strength: WIND.strength }; }

// ---------------------------------------------------------------- bone matrices (memoised per frame, allocation-free)
const FR = Symbol('secFrame'), INV = Symbol('secInv'), INVF = Symbol('secInvFrame');
let gFrame = 1;
function updWorld(o) {
  if (!o || o[FR] === gFrame) return;
  if (o.parent) updWorld(o.parent);
  if (o.matrixAutoUpdate) o.updateMatrix();
  if (o.parent) o.matrixWorld.multiplyMatrices(o.parent.matrixWorld, o.matrix); else o.matrixWorld.copy(o.matrix);
  o[FR] = gFrame;
}
function invOf(o) {
  let m = o[INV];
  if (!m) { m = new THREE.Matrix4(); o[INV] = m; o[INVF] = 0; }
  if (o[INVF] !== gFrame) { m.copy(o.matrixWorld).invert(); o[INVF] = gFrame; }
  return m;
}
function scaleOf(m) { const e = m.elements; const s = Math.hypot(e[0], e[1], e[2]); return s > 1e-6 && Number.isFinite(s) ? s : 1; }

// ---------------------------------------------------------------- colliders (body proxies built from rig.dims)
const C_HEAD = 1, C_NECK = 2, C_SHOULDER = 4, C_CHEST = 8, C_HIPS = 16, C_LEGS = 32;
const MASK_HAIR = C_HEAD | C_NECK | C_SHOULDER | C_CHEST;
const MASK_BODY = C_SHOULDER | C_CHEST | C_HIPS | C_LEGS;

function headDims(rig) {
  const d = rig && rig.dims;
  const hr = fin(d && d.headR, 0.115), hc = fin(d && d.headCenter, hr * 0.95);
  return { hr, hc };
}
function buildColliders(rig) {
  const B = (rig && rig.bones) || {}, D = (rig && rig.dims) || {};
  const v = (k, def) => fin(D[k], def);
  const { hr, hc } = headDims(rig);
  const list = [];
  const add = (c) => { c.wc = new Float32Array(3); c.wa = new Float32Array(3); c.wb = new Float32Array(3); c.wr = 0; list.push(c); };
  if (B.head) add({ kind: 'ell', bit: C_HEAD, bone: B.head, c: [0, hc, -0.02 * hr], r: [hr * 1.0, hr * 1.1, hr * 1.08] });
  if (B.neck && B.head) add({ kind: 'cap', bit: C_NECK, a: B.neck, b: B.head, ra: v('neckR', 0.058) * 1.25, ay: 0, by: hc * 0.4 });
  for (const s of ['L', 'R']) if (B['sh' + s]) add({ kind: 'sph', bit: C_SHOULDER, bone: B['sh' + s], c: [0, 0.015, 0], r: v('delt', 0.072) * 1.35 + 0.02 });
  if (B.chest) add({ kind: 'ecyl', bit: C_CHEST, bone: B.chest, c: [0, 0, -0.005], r: [v('chestW', 0.21) * 1.05, 1, v('chestD', 0.14) * 1.12], y0: -0.03, y1: v('chest', 0.32) + 0.02 });
  if (B.hips) add({ kind: 'ecyl', bit: C_HIPS, bone: B.hips, c: [0, 0, 0], r: [v('pelvisW', 0.165) * 1.1, 1, Math.max(v('waistD', 0.095), v('chestD', 0.14) * 0.8) * 1.22], y0: -v('pelvisH', 0.12) * 1.3, y1: 0.05 + v('spine', 0.14) });
  for (const s of ['L', 'R']) {
    if (B['leg' + s] && B['kn' + s]) add({ kind: 'cap', bit: C_LEGS, a: B['leg' + s], b: B['kn' + s], ra: v('legR', 0.085) * 1.15, ay: 0, by: 0 });
    if (B['kn' + s] && B['foot' + s]) add({ kind: 'cap', bit: C_LEGS, a: B['kn' + s], b: B['foot' + s], ra: v('shinR', 0.062) * 1.2, ay: 0, by: 0 });
  }
  return list;
}
const _cv = new THREE.Vector3();
function updateColliders(list, mask) {
  for (let k = 0; k < list.length; k++) {
    const c = list[k];
    if (!(c.bit & mask)) continue;
    if (c.kind === 'cap') {
      updWorld(c.a); updWorld(c.b);
      const ea = c.a.matrixWorld.elements, eb = c.b.matrixWorld.elements;
      // points a (+ay along a's local y) and b (+by along b's local y)
      c.wa[0] = ea[12] + ea[4] * c.ay; c.wa[1] = ea[13] + ea[5] * c.ay; c.wa[2] = ea[14] + ea[6] * c.ay;
      c.wb[0] = eb[12] + eb[4] * c.by; c.wb[1] = eb[13] + eb[5] * c.by; c.wb[2] = eb[14] + eb[6] * c.by;
      c.ws = scaleOf(c.a.matrixWorld);
      c.wr = c.ra * c.ws;
    } else {
      updWorld(c.bone);
      const m = c.bone.matrixWorld;
      c.ws = scaleOf(m);
      _cv.set(c.c[0], c.kind === 'ecyl' ? (c.y0 + c.y1) * 0.5 : c.c[1], c.c[2]).applyMatrix4(m);
      c.wc[0] = _cv.x; c.wc[1] = _cv.y; c.wc[2] = _cv.z;
      const rmax = c.kind === 'sph' ? c.r : Math.max(c.r[0], c.r[2], c.kind === 'ecyl' ? (c.y1 - c.y0) * 0.5 : c.r[1]);
      c.wr = (c.kind === 'ecyl' ? rmax * 1.42 : rmax) * c.ws;
      if (c.kind !== 'sph') { c.inv = invOf(c.bone); c.mw = m; }
    }
  }
}
/** Push world point (P[o..o+2]) out of the colliders selected by mask. pr = particle radius (world). */
function collide(list, mask, P, o, pr) {
  let x = P[o], y = P[o + 1], z = P[o + 2];
  for (let k = 0; k < list.length; k++) {
    const c = list[k];
    if (!(c.bit & mask)) continue;
    if (c.kind === 'cap') {
      const ax = c.wa[0], ay = c.wa[1], az = c.wa[2];
      const dx = c.wb[0] - ax, dy = c.wb[1] - ay, dz = c.wb[2] - az;
      const L2 = dx * dx + dy * dy + dz * dz;
      let t = L2 > 1e-10 ? ((x - ax) * dx + (y - ay) * dy + (z - az) * dz) / L2 : 0;
      t = t < 0 ? 0 : t > 1 ? 1 : t;
      const qx = x - (ax + dx * t), qy = y - (ay + dy * t), qz = z - (az + dz * t);
      const R = c.wr + pr, d2 = qx * qx + qy * qy + qz * qz;
      if (d2 < R * R && d2 > 1e-12) { const f = R / Math.sqrt(d2); x = ax + dx * t + qx * f; y = ay + dy * t + qy * f; z = az + dz * t + qz * f; }
      continue;
    }
    // bounding reject
    const bx = x - c.wc[0], by = y - c.wc[1], bz = z - c.wc[2], BR = c.wr + pr;
    if (bx * bx + by * by + bz * bz > BR * BR) continue;
    if (c.kind === 'sph') {
      const R = c.r * c.ws + pr, d2 = bx * bx + by * by + bz * bz;
      if (d2 < R * R && d2 > 1e-12) { const f = R / Math.sqrt(d2); x = c.wc[0] + bx * f; y = c.wc[1] + by * f; z = c.wc[2] + bz * f; }
      continue;
    }
    // local-space ellipsoid / elliptic cylinder
    const e = c.inv.elements, plr = pr / c.ws;
    let lx = e[0] * x + e[4] * y + e[8] * z + e[12] - c.c[0];
    let ly = e[1] * x + e[5] * y + e[9] * z + e[13] - (c.kind === 'ell' ? c.c[1] : 0);
    let lz = e[2] * x + e[6] * y + e[10] * z + e[14] - c.c[2];
    let hit = false;
    if (c.kind === 'ell') {
      const rx = c.r[0] + plr, ry = c.r[1] + plr, rz = c.r[2] + plr;
      const q = (lx / rx) * (lx / rx) + (ly / ry) * (ly / ry) + (lz / rz) * (lz / rz);
      if (q < 1 && q > 1e-10) { const f = 1 / Math.sqrt(q); lx *= f; ly *= f; lz *= f; hit = true; }
    } else if (ly >= c.y0 && ly <= c.y1) {
      const rx = c.r[0] + plr, rz = c.r[2] + plr;
      const q = (lx / rx) * (lx / rx) + (lz / rz) * (lz / rz);
      if (q < 1 && q > 1e-10) { const f = 1 / Math.sqrt(q); lx *= f; lz *= f; hit = true; }
    }
    if (hit) {
      const m = c.mw.elements;
      lx += c.c[0]; ly += (c.kind === 'ell' ? c.c[1] : 0); lz += c.c[2];
      x = m[0] * lx + m[4] * ly + m[8] * lz + m[12];
      y = m[1] * lx + m[5] * ly + m[9] * lz + m[13];
      z = m[2] * lx + m[6] * ly + m[10] * lz + m[14];
    }
  }
  P[o] = x; P[o + 1] = y; P[o + 2] = z;
}

// ---------------------------------------------------------------- particle system (chains & cloth share it)
class PointSim {
  /**
   * rest: Float32Array(3n) anchor-local rest positions; pinned: boolean[]; cons: [[i,j,weight]] distance constraints;
   * ftl: Int32Array(n) parent for the hard bound pass (-1 = none; parents have lower indices); cfg: {stiffness[], drag,
   * gravity, wind, iters, mask, radius, slack, wave}
   */
  constructor(rig, bone, rest, pinned, cons, ftl, cfg) {
    const n = rest.length / 3;
    this.rig = rig; this.bone = bone; this.n = n; this.rest = rest;
    this.tgt = new Float32Array(3 * n); this.p = new Float32Array(3 * n); this.q = new Float32Array(3 * n);
    this.pin0 = new Float32Array(3 * n); this.loc = new Float32Array(rest);
    this.inv = new Float32Array(n); this.k = new Float32Array(n);
    // stiffness 0..1 (user scale) → per-60Hz-step pull toward the rest pose (quadratic: 0.1 floppy, 0.5 springy, 1 rigid)
    for (let i = 0; i < n; i++) { this.inv[i] = pinned[i] ? 0 : 1; const s = clamp(fin(cfg.stiffness?.[i], 0.3), 0, 1); this.k[i] = 0.3 * s * s; }
    const m = cons.length;
    this.ci = new Int32Array(2 * m); this.cl = new Float32Array(m); this.cw = new Float32Array(m);
    for (let c = 0; c < m; c++) {
      const [i, j, w] = cons[c]; this.ci[2 * c] = i; this.ci[2 * c + 1] = j; this.cw[c] = w ?? 1;
      this.cl[c] = Math.hypot(rest[3 * j] - rest[3 * i], rest[3 * j + 1] - rest[3 * i + 1], rest[3 * j + 2] - rest[3 * i + 2]);
    }
    this.ftl = ftl; this.fl = new Float32Array(n);
    for (let i = 0; i < n; i++) { const j = ftl[i]; this.fl[i] = j >= 0 ? Math.hypot(rest[3 * i] - rest[3 * j], rest[3 * i + 1] - rest[3 * j + 1], rest[3 * i + 2] - rest[3 * j + 2]) : 0; }
    this.drag = clamp(fin(cfg.drag, 0.06), 0, 1);
    this.gravity = fin(cfg.gravity, 1); this.windMul = fin(cfg.wind, 1);
    this.iters = Math.max(1, cfg.iters | 0 || 2); this.mask = cfg.mask | 0; this.radius = Math.max(0, fin(cfg.radius, 0.01));
    this.slack = fin(cfg.slack, 1.03); this.wave = cfg.wave || null;
    // anchor-local half-space z ≤ zMax (zMaxLow below yB, ramping up to zMax above yA): capes never pass to the front
    this.zMax = Number.isFinite(cfg.zMax) ? cfg.zMax : null;
    this.zMaxLow = Number.isFinite(cfg.zMaxLow) ? cfg.zMaxLow : this.zMax; this.zyA = fin(cfg.zyA, 0); this.zyB = fin(cfg.zyB, -1);
    this.anchorIdx = pinned.indexOf(true); if (this.anchorIdx < 0) this.anchorIdx = 0;
    this.hPrev = 1 / 60; this.inited = false; this.enabled = true; this.scale = 1; this.resets = 0;
  }
  computeTargets(t) {
    const e = this.bone.matrixWorld.elements, R = this.rest, T = this.tgt, n = this.n, W = this.wave;
    for (let i = 0; i < n; i++) {
      let x = R[3 * i], y = R[3 * i + 1], z = R[3 * i + 2];
      if (W && this.inv[i] > 0) { const f = W.amp * (i / (n - 1)), a = t * W.speed + W.phase + i * 0.55; x += Math.sin(a) * f; z += Math.cos(a * 0.8) * f * 0.6; y += Math.sin(a * 1.3) * f * 0.25; }
      T[3 * i] = e[0] * x + e[4] * y + e[8] * z + e[12];
      T[3 * i + 1] = e[1] * x + e[5] * y + e[9] * z + e[13];
      T[3 * i + 2] = e[2] * x + e[6] * y + e[10] * z + e[14];
    }
    this.scale = scaleOf(this.bone.matrixWorld);
  }
  reset() {
    this.p.set(this.tgt); this.q.set(this.tgt); this.pin0.set(this.tgt); this.inited = true; this.hPrev = 1 / 60; this.resets++;
  }
  frame(dt, t, steps, mgr) {
    this.computeTargets(t);
    const T = this.tgt, P = this.p, Q = this.q, n = this.n;
    if (!this.inited) { this.reset(); return; }
    // anchor jump (teleport / respawn / cut) → carry the whole sim along, keep its shape
    const a = 3 * this.anchorIdx;
    const jx = T[a] - this.pin0[a], jy = T[a + 1] - this.pin0[a + 1], jz = T[a + 2] - this.pin0[a + 2];
    if (jx * jx + jy * jy + jz * jz > (1.2 + 0.8 * this.scale) * (1.2 + 0.8 * this.scale)) {
      for (let i = 0; i < 3 * n; i += 3) { P[i] += jx; P[i + 1] += jy; P[i + 2] += jz; Q[i] += jx; Q[i + 1] += jy; Q[i + 2] += jz; this.pin0[i] += jx; this.pin0[i + 1] += jy; this.pin0[i + 2] += jz; }
    }
    const h = dt / steps, s = this.scale;
    const keep = Math.pow(1 - this.drag, h * 60);
    const kMul = Math.min(1, h * 60);
    const gy = -G * this.gravity * h * h;
    const ws = WIND.strength * this.windMul * h * h;
    const pr = this.radius * s, list = mgr.colliders, mask = this.mask, ground = mgr.groundY + pr;
    for (let st = 0; st < steps; st++) {
      const alpha = (st + 1) / steps;
      const ratio = clamp(h / this.hPrev, 0.3, 3); this.hPrev = h;
      // integrate
      for (let i = 0; i < n; i++) {
        const o = 3 * i;
        if (this.inv[i] === 0) {
          P[o] = Q[o] = this.pin0[o] + (T[o] - this.pin0[o]) * alpha;
          P[o + 1] = Q[o + 1] = this.pin0[o + 1] + (T[o + 1] - this.pin0[o + 1]) * alpha;
          P[o + 2] = Q[o + 2] = this.pin0[o + 2] + (T[o + 2] - this.pin0[o + 2]) * alpha;
          continue;
        }
        const x = P[o], y = P[o + 1], z = P[o + 2];
        let ax = 0, az = 0;
        if (ws > 0) {
          ax = WIND.x * (0.55 + 0.45 * Math.sin(t * 0.83 + x * 0.37 + z * 0.21)) + 0.35 * Math.sin(t * 2.3 + y * 3.1 + i * 0.7);
          az = WIND.z * (0.55 + 0.45 * Math.sin(t * 0.71 + z * 0.41 - x * 0.17)) + 0.3 * Math.cos(t * 1.9 + y * 2.7 + i * 0.9);
          ax *= ws; az *= ws;
        }
        const k = this.k[i] * kMul;
        let nx = x + (x - Q[o]) * keep * ratio + ax;
        let ny = y + (y - Q[o + 1]) * keep * ratio + gy;
        let nz = z + (z - Q[o + 2]) * keep * ratio + az;
        nx += (T[o] - nx) * k; ny += (T[o + 1] - ny) * k; nz += (T[o + 2] - nz) * k;
        Q[o] = x; Q[o + 1] = y; Q[o + 2] = z;
        P[o] = nx; P[o + 1] = ny; P[o + 2] = nz;
      }
      // distance constraints
      const ci = this.ci, cl = this.cl, cw = this.cw, inv = this.inv, m = cl.length;
      for (let it = 0; it < this.iters; it++) {
        for (let c = 0; c < m; c++) {
          const i = ci[2 * c], j = ci[2 * c + 1], wi = inv[i], wj = inv[j], wsum = wi + wj;
          if (wsum === 0) continue;
          const oi = 3 * i, oj = 3 * j;
          const dx = P[oj] - P[oi], dy = P[oj + 1] - P[oi + 1], dz = P[oj + 2] - P[oi + 2];
          const d = Math.sqrt(dx * dx + dy * dy + dz * dz);
          if (d < 1e-9) continue;
          const f = ((d - cl[c] * s) / d) * cw[c] / wsum;
          P[oi] += dx * f * wi; P[oi + 1] += dy * f * wi; P[oi + 2] += dz * f * wi;
          P[oj] -= dx * f * wj; P[oj + 1] -= dy * f * wj; P[oj + 2] -= dz * f * wj;
        }
      }
      // collisions + ground
      for (let i = 0; i < n; i++) {
        if (inv[i] === 0) continue;
        const o = 3 * i;
        if (mask) collide(list, mask, P, o, pr);
        if (P[o + 1] < ground) P[o + 1] = ground;
      }
      if (this.zMax !== null) this.halfSpace(P);
      // hard bound: follow-the-leader (parents first) → nothing can drift away from its pin
      const ftl = this.ftl, fl = this.fl, sl = this.slack * s;
      for (let i = 0; i < n; i++) {
        const j = ftl[i]; if (j < 0 || inv[i] === 0) continue;
        const o = 3 * i, oj = 3 * j;
        const dx = P[o] - P[oj], dy = P[o + 1] - P[oj + 1], dz = P[o + 2] - P[oj + 2];
        const d2 = dx * dx + dy * dy + dz * dz, L = fl[i] * sl;
        if (d2 > L * L) { const f = L / Math.sqrt(d2); P[o] = P[oj] + dx * f; P[o + 1] = P[oj + 1] + dy * f; P[o + 2] = P[oj + 2] + dz * f; }
      }
    }
    this.pin0.set(T);
    // NaN guard
    for (let i = 0; i < 3 * n; i++) if (!Number.isFinite(P[i])) { this.reset(); break; }
  }
  halfSpace(P) {
    const e = invOf(this.bone).elements, m = this.bone.matrixWorld.elements, zt = this.zMax, zl = this.zMaxLow, ya = this.zyA, yb = this.zyB;
    for (let i = 0; i < this.n; i++) {
      if (this.inv[i] === 0) continue;
      const o = 3 * i, x = P[o], y = P[o + 1], z = P[o + 2];
      const lz = e[2] * x + e[6] * y + e[10] * z + e[14];
      if (lz <= zl && lz <= zt) continue;
      const lx = e[0] * x + e[4] * y + e[8] * z + e[12], ly = e[1] * x + e[5] * y + e[9] * z + e[13];
      const zm = ly >= ya ? zt : ly <= yb ? zl : zl + (zt - zl) * ((ly - yb) / (ya - yb));
      if (lz <= zm) continue;
      P[o] = m[0] * lx + m[4] * ly + m[8] * zm + m[12]; P[o + 1] = m[1] * lx + m[5] * ly + m[9] * zm + m[13]; P[o + 2] = m[2] * lx + m[6] * ly + m[10] * zm + m[14];
    }
  }
  /** world positions → anchor-local (render buffer) */
  toLocal() {
    const e = invOf(this.bone).elements, P = this.p, L = this.loc;
    for (let o = 0; o < P.length; o += 3) {
      const x = P[o], y = P[o + 1], z = P[o + 2];
      L[o] = e[0] * x + e[4] * y + e[8] * z + e[12];
      L[o + 1] = e[1] * x + e[5] * y + e[9] * z + e[13];
      L[o + 2] = e[2] * x + e[6] * y + e[10] * z + e[14];
    }
  }
}

// ---------------------------------------------------------------- per-rig manager (one updater for everything)
function manager(rig) {
  if (rig._secondary) return rig._secondary;
  const M = { rig, sims: [], views: [], colliders: null, mask: 0, groundY: 0, time: 0, fn: null };
  M.fn = (dt, t) => stepSecondary(rig, dt, t);
  if (!Array.isArray(rig.updaters)) rig.updaters = [];
  rig.updaters.push(M.fn);
  rig._secondary = M;
  return M;
}
function register(rig, sims, views) {
  const M = manager(rig);
  if (!M.colliders) M.colliders = buildColliders(rig);
  gFrame++;
  if (rig.root) updWorld(rig.root);
  for (const s of sims) { M.sims.push(s); M.mask |= s.mask; updWorld(s.bone); s.computeTargets(M.time); s.reset(); s.resets = 0; s.inited = false; }
  for (const v of views) M.views.push(v);
  return M;
}
function unregister(rig, sims, views) {
  const M = rig && rig._secondary; if (!M) return;
  for (const s of sims) { const i = M.sims.indexOf(s); if (i >= 0) M.sims.splice(i, 1); }
  for (const v of views) { const i = M.views.indexOf(v); if (i >= 0) M.views.splice(i, 1); }
  M.mask = 0; for (const s of M.sims) M.mask |= s.mask;
  if (!M.sims.length) { const i = rig.updaters ? rig.updaters.indexOf(M.fn) : -1; if (i >= 0) rig.updaters.splice(i, 1); rig._secondary = null; }
}

/** Advance every secondary sim of a rig (registered automatically as a rig updater). */
export function stepSecondary(rig, dt, t) {
  const M = rig && rig._secondary; if (!M || !M.sims.length) return;
  if (!Number.isFinite(dt) || dt <= 0) return;
  M.time = Number.isFinite(t) ? t : M.time + dt;
  // hit-stop / slow motion: accumulate tiny steps (verlet hates wildly varying dt); the meshes ride the bones meanwhile
  M.acc = (M.acc || 0) + dt;
  if (M.acc < 1 / 200) return;
  dt = M.acc; M.acc = 0;
  gFrame++;
  const big = dt > 0.5;
  dt = Math.min(dt, 0.05);
  const steps = Math.min(3, Math.max(1, Math.ceil(dt * 60 - 1e-6)));
  updWorld(rig.root);
  M.groundY = rig.root ? rig.root.matrixWorld.elements[13] : 0;
  if (!Number.isFinite(M.groundY)) M.groundY = -1e9;
  if (M.mask && M.colliders) updateColliders(M.colliders, M.mask);
  for (let i = 0; i < M.sims.length; i++) {
    const s = M.sims[i];
    if (!s.enabled) continue;
    updWorld(s.bone);
    if (big) { s.computeTargets(M.time); s.reset(); } else s.frame(dt, M.time, steps, M);
    s.toLocal();
  }
  for (let i = 0; i < M.views.length; i++) { const v = M.views[i]; if (v.enabled !== false) v.write(); }
}
/** Snap every sim of the rig back to its rest pose (camera cuts, respawn). */
export function resetSecondary(rig) {
  const M = rig && rig._secondary; if (!M) return;
  M.time = 0;
  gFrame++;
  updWorld(rig.root);
  for (const s of M.sims) { updWorld(s.bone); s.computeTargets(M.time); s.reset(); s.toLocal(); }
  for (const v of M.views) v.write();
}

// ---------------------------------------------------------------- render views
const tmpA = new Float32Array(3);
/** Catmull-Rom sample of a polyline (pts: Float32Array 3n) at param u∈[0,1] → out[0..2]. */
function sampleCR(pts, n, u, out) {
  const f = clamp(u, 0, 1) * (n - 1);
  let k = Math.floor(f); if (k >= n - 1) k = n - 2; if (k < 0) k = 0;
  const t = f - k, t2 = t * t, t3 = t2 * t;
  const i0 = Math.max(0, k - 1), i1 = k, i2 = k + 1, i3 = Math.min(n - 1, k + 2);
  for (let c = 0; c < 3; c++) {
    let p0 = pts[3 * i0 + c]; const p1 = pts[3 * i1 + c], p2 = pts[3 * i2 + c]; let p3 = pts[3 * i3 + c];
    if (i0 === i1) p0 = 2 * p1 - p2;
    if (i3 === i2) p3 = 2 * p2 - p1;
    out[c] = 0.5 * ((2 * p1) + (-p0 + p2) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t2 + (-p0 + 3 * p1 - 3 * p2 + p3) * t3);
  }
}

/**
 * Batched deformable tubes / ribbons in ONE geometry (one draw call). desc = { sim, rings, u0, u1, radial (0 = ribbon),
 * rw(u)→width radius, rd(u)→depth radius, side:[x,y,z] (anchor-local width axis), off?:{amp(u), turns, phase}, shade:{fn(u,a)} }
 */
class TubeView {
  constructor(descs, color, opts = {}) {
    this.descs = descs; this.enabled = true;
    let nv = 0, ni = 0;
    for (const d of descs) {
      d.rings = Math.max(2, d.rings | 0);
      d.u0 = d.u0 ?? 0; d.u1 = d.u1 ?? 1;
      d.ring = new Float32Array(3 * d.rings);
      d.rwA = new Float32Array(d.rings); d.rdA = new Float32Array(d.rings); d.offA = new Float32Array(d.rings); d.phA = new Float32Array(d.rings);
      for (let j = 0; j < d.rings; j++) {
        const u = d.rings > 1 ? j / (d.rings - 1) : 0;
        d.rwA[j] = d.rw(u); d.rdA[j] = d.rd(u);
        if (d.off) { d.offA[j] = d.off.amp(u); d.phA[j] = d.off.phase + d.off.turns * TAU * u; }
      }
      d.v0 = nv; d.i0 = ni;
      if (d.radial > 0) { const rv = d.radial + 1; nv += d.rings * rv + 1; ni += (d.rings - 1) * d.radial * 6 + d.radial * 3; }
      else { nv += d.rings * 2; ni += (d.rings - 1) * 6; }
    }
    const pos = new Float32Array(nv * 3), nor = new Float32Array(nv * 3), uv = new Float32Array(nv * 2), col = new Float32Array(nv * 3);
    const idx = nv > 65535 ? new Uint32Array(ni) : new Uint16Array(ni);
    const base = new THREE.Color(color);
    const sheen = base.clone().lerp(new THREE.Color(1, 1, 1), 0.3);
    for (const d of descs) {
      let v = d.v0, ii = d.i0;
      const tint = d.tint ?? 1;
      if (d.radial > 0) {
        const rv = d.radial + 1;
        for (let j = 0; j < d.rings; j++) {
          const u = j / (d.rings - 1);
          for (let a = 0; a < rv; a++) {
            const vi = d.v0 + j * rv + a, ang = (a / d.radial) * TAU;
            uv[2 * vi] = a / d.radial; uv[2 * vi + 1] = u;
            shadeVert(col, vi, base, sheen, d.shade ? d.shade(u, ang) : hairShade(u, ang), tint);
          }
          if (j < d.rings - 1) for (let a = 0; a < d.radial; a++) {
            const p0 = d.v0 + j * rv + a, p1 = p0 + 1, p2 = p0 + rv, p3 = p2 + 1;
            idx[ii++] = p0; idx[ii++] = p2; idx[ii++] = p1; idx[ii++] = p1; idx[ii++] = p2; idx[ii++] = p3;
          }
        }
        const tip = d.v0 + d.rings * rv; uv[2 * tip] = 0.5; uv[2 * tip + 1] = 1;
        shadeVert(col, tip, base, sheen, d.shade ? d.shade(1, 0) : hairShade(1, 0), tint);
        const last = d.v0 + (d.rings - 1) * rv;
        for (let a = 0; a < d.radial; a++) { idx[ii++] = last + a; idx[ii++] = tip; idx[ii++] = last + a + 1; }
        v = tip + 1;
      } else {
        for (let j = 0; j < d.rings; j++) {
          const u = j / (d.rings - 1);
          for (let a = 0; a < 2; a++) { const vi = d.v0 + j * 2 + a; uv[2 * vi] = a; uv[2 * vi + 1] = u; shadeVert(col, vi, base, sheen, d.shade ? d.shade(u, a ? 0 : Math.PI) : hairShade(u, a * 2), tint); }
          if (j < d.rings - 1) { const p0 = d.v0 + j * 2; idx[ii++] = p0; idx[ii++] = p0 + 2; idx[ii++] = p0 + 1; idx[ii++] = p0 + 1; idx[ii++] = p0 + 2; idx[ii++] = p0 + 3; }
        }
      }
    }
    const g = new THREE.BufferGeometry();
    this.pos = new THREE.BufferAttribute(pos, 3); this.pos.setUsage(THREE.DynamicDrawUsage);
    this.nor = new THREE.BufferAttribute(nor, 3); this.nor.setUsage(THREE.DynamicDrawUsage);
    g.setAttribute('position', this.pos); g.setAttribute('normal', this.nor);
    g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    if (opts.vertexColors !== false) g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    g.setIndex(new THREE.BufferAttribute(idx, 1));
    this.geometry = g;
    this.write();
    g.boundingSphere = new THREE.Sphere(new THREE.Vector3().fromArray(opts.center || [0, 0, 0]), opts.boundRadius || 2);
  }
  write() {
    const P = this.pos.array, N = this.nor.array;
    for (const d of this.descs) {
      const pts = d.sim.loc, n = d.sim.n, R = d.ring, m = d.rings;
      for (let j = 0; j < m; j++) { sampleCR(pts, n, lerp(d.u0, d.u1, j / (m - 1)), tmpA); R[3 * j] = tmpA[0]; R[3 * j + 1] = tmpA[1]; R[3 * j + 2] = tmpA[2]; }
      // parallel-transported frame: W (width) starts at the side axis
      let wx = d.side[0], wy = d.side[1], wz = d.side[2];
      const rv = d.radial + 1;
      let tx = 0, ty = -1, tz = 0;
      for (let j = 0; j < m; j++) {
        const jp = j > 0 ? j - 1 : j, jn = j < m - 1 ? j + 1 : j;
        let ux = R[3 * jn] - R[3 * jp], uy = R[3 * jn + 1] - R[3 * jp + 1], uz = R[3 * jn + 2] - R[3 * jp + 2];
        const ul = Math.sqrt(ux * ux + uy * uy + uz * uz);
        if (ul > 1e-9) { tx = ux / ul; ty = uy / ul; tz = uz / ul; }
        const dt = wx * tx + wy * ty + wz * tz;
        let ax = wx - tx * dt, ay = wy - ty * dt, az = wz - tz * dt;
        let al = Math.sqrt(ax * ax + ay * ay + az * az);
        if (al < 1e-6) { // degenerate: any perpendicular
          if (Math.abs(tx) < 0.9) { ax = 0; ay = tz; az = -ty; } else { ax = -tz; ay = 0; az = tx; }
          al = Math.sqrt(ax * ax + ay * ay + az * az) || 1;
        }
        wx = ax / al; wy = ay / al; wz = az / al;
        const bx = ty * wz - tz * wy, by = tz * wx - tx * wz, bz = tx * wy - ty * wx; // depth axis D = T × W
        let cx = R[3 * j], cy = R[3 * j + 1], cz = R[3 * j + 2];
        if (d.off) { const o = d.offA[j], ph = d.phA[j], co = Math.cos(ph) * o, so = Math.sin(ph) * o; cx += wx * co + bx * so; cy += wy * co + by * so; cz += wz * co + bz * so; }
        const rw = d.rwA[j], rd = d.rdA[j];
        if (d.radial > 0) {
          for (let a = 0; a < rv; a++) {
            const ang = (a / d.radial) * TAU, ca = Math.cos(ang), sa = Math.sin(ang);
            const vi = 3 * (d.v0 + j * rv + a);
            P[vi] = cx + wx * ca * rw + bx * sa * rd; P[vi + 1] = cy + wy * ca * rw + by * sa * rd; P[vi + 2] = cz + wz * ca * rw + bz * sa * rd;
            let nx = wx * ca * rd + bx * sa * rw, ny = wy * ca * rd + by * sa * rw, nz = wz * ca * rd + bz * sa * rw;
            const nl = Math.sqrt(nx * nx + ny * ny + nz * nz) || 1;
            N[vi] = nx / nl; N[vi + 1] = ny / nl; N[vi + 2] = nz / nl;
          }
          if (j === m - 1) { // tip cap vertex slightly past the last ring
            const vi = 3 * (d.v0 + m * rv), ext = Math.max(rw, rd) * 0.8;
            P[vi] = cx + tx * ext; P[vi + 1] = cy + ty * ext; P[vi + 2] = cz + tz * ext;
            N[vi] = tx; N[vi + 1] = ty; N[vi + 2] = tz;
          }
        } else {
          for (let a = 0; a < 2; a++) {
            const sgn = a ? 1 : -1, vi = 3 * (d.v0 + j * 2 + a);
            P[vi] = cx + wx * rw * sgn; P[vi + 1] = cy + wy * rw * sgn; P[vi + 2] = cz + wz * rw * sgn;
            N[vi] = bx; N[vi + 1] = by; N[vi + 2] = bz;
          }
        }
      }
    }
    this.pos.needsUpdate = true; this.nor.needsUpdate = true;
  }
}
function hairShade(u, ang) {
  // dark roots, an anisotropic-looking highlight band on the outer side, slightly lighter tips
  const root = lerp(0.58, 1, sstep(0, 0.22, u));
  const band = Math.exp(-Math.pow((u - 0.3) / 0.1, 2)) * (0.55 + 0.45 * Math.cos(ang - Math.PI / 2));
  const band2 = Math.exp(-Math.pow((u - 0.68) / 0.08, 2)) * 0.45 * (0.5 + 0.5 * Math.cos(ang - Math.PI / 2));
  return { b: root * (1 + 0.08 * u), h: band * 0.85 + band2 * 0.5 };
}
function shadeVert(col, vi, base, sheen, s, tint) {
  col[3 * vi] = base.r * s.b * tint + sheen.r * s.h * 0.45;
  col[3 * vi + 1] = base.g * s.b * tint + sheen.g * s.h * 0.45;
  col[3 * vi + 2] = base.b * s.b * tint + sheen.b * s.h * 0.45;
}

/** Cloth grid view: (cols × rows) vertices, normals from neighbours each frame. */
class ClothView {
  constructor(sim, cols, rows, opts = {}) {
    this.sim = sim; this.cols = cols; this.rows = rows; this.enabled = true;
    const nv = cols * rows;
    const pos = new Float32Array(nv * 3), nor = new Float32Array(nv * 3), uv = new Float32Array(nv * 2);
    const idx = new Uint16Array((cols - 1) * (rows - 1) * 6);
    let ii = 0;
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
      const v = r * cols + c; uv[2 * v] = c / (cols - 1); uv[2 * v + 1] = 1 - r / (rows - 1);
      if (r < rows - 1 && c < cols - 1) { const a = v, b = v + 1, d = v + cols, e = d + 1; idx[ii++] = a; idx[ii++] = d; idx[ii++] = b; idx[ii++] = b; idx[ii++] = d; idx[ii++] = e; }
    }
    const g = new THREE.BufferGeometry();
    this.pos = new THREE.BufferAttribute(pos, 3); this.pos.setUsage(THREE.DynamicDrawUsage);
    this.nor = new THREE.BufferAttribute(nor, 3); this.nor.setUsage(THREE.DynamicDrawUsage);
    g.setAttribute('position', this.pos); g.setAttribute('normal', this.nor); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    g.setIndex(new THREE.BufferAttribute(idx, 1));
    this.geometry = g;
    this.write();
    g.boundingSphere = new THREE.Sphere(new THREE.Vector3().fromArray(opts.center || [0, 0, 0]), opts.boundRadius || 2);
  }
  write() {
    const L = this.sim.loc, P = this.pos.array, N = this.nor.array, C = this.cols, Rn = this.rows;
    P.set(L);
    for (let r = 0; r < Rn; r++) for (let c = 0; c < C; c++) {
      const v = r * C + c;
      const l = 3 * (r * C + Math.max(0, c - 1)), ri = 3 * (r * C + Math.min(C - 1, c + 1));
      const u = 3 * (Math.max(0, r - 1) * C + c), d = 3 * (Math.min(Rn - 1, r + 1) * C + c);
      const ax = L[ri] - L[l], ay = L[ri + 1] - L[l + 1], az = L[ri + 2] - L[l + 2];
      const bx = L[d] - L[u], by = L[d + 1] - L[u + 1], bz = L[d + 2] - L[u + 2];
      // across × down → outward (away from the back for a cape hanging behind)
      let nx = ay * bz - az * by, ny = az * bx - ax * bz, nz = ax * by - ay * bx;
      const nl = Math.sqrt(nx * nx + ny * ny + nz * nz);
      if (nl > 1e-12) { nx /= nl; ny /= nl; nz /= nl; } else { nx = 0; ny = 0; nz = -1; }
      N[3 * v] = nx; N[3 * v + 1] = ny; N[3 * v + 2] = nz;
    }
    this.pos.needsUpdate = true; this.nor.needsUpdate = true;
  }
}

// ---------------------------------------------------------------- materials
function ownMat(rig, color, opts = {}) {
  let m = null;
  try { m = MAT.mat?.(color, opts)?.clone?.() ?? null; } catch (e) { m = null; }
  if (!m) m = new THREE.MeshStandardMaterial({ color, roughness: opts.rough ?? 0.6, metalness: opts.metal ?? 0.05 });
  if (m.userData) { delete m.userData.globalCached; delete m.userData.cacheKey; m.userData.rigOwned = true; m.userData.secondary = true; }
  if (opts.glow) m.userData.glow = true;
  return m;
}
function hairMaterial(rig, style) {
  const m = new THREE.MeshStandardMaterial({ color: 0xffffff, vertexColors: true, roughness: style === 'tendrils' ? 0.32 : style === 'mane' || style === 'afro' ? 0.78 : 0.5, metalness: 0.03, side: THREE.DoubleSide });
  m.envMapIntensity = style === 'tendrils' ? 0.8 : 0.42;
  m.name = 'hair_' + style;
  m.userData.rigOwned = true; m.userData.secondary = true;
  return m;
}
const shadowsOn = () => !!globalThis.__NL_SHADOWS;

// ---------------------------------------------------------------- static hair geometry helpers (head-bone space)
function withColors(g, base, sheen, fn) {
  const p = g.attributes.position, n = g.attributes.normal, c = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) {
    const s = fn(p.getX(i), p.getY(i), p.getZ(i), n.getX(i), n.getY(i), n.getZ(i), i);
    c[3 * i] = base.r * s.b + sheen.r * s.h * 0.45; c[3 * i + 1] = base.g * s.b + sheen.g * s.h * 0.45; c[3 * i + 2] = base.b * s.b + sheen.b * s.h * 0.45;
  }
  g.setAttribute('color', new THREE.BufferAttribute(c, 3));
  return g;
}
const hash = (i) => { const s = Math.sin(i * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
/** crown "angel ring" highlight + darker underside + per-vertex strand noise */
const capShade = (dark = 1) => (x, y, z, nx, ny, nz, i) => ({
  b: (0.74 + 0.26 * sstep(-0.4, 0.6, ny)) * (0.94 + 0.12 * hash(i)) * dark,
  h: Math.exp(-Math.pow((ny - 0.55) / 0.16, 2)) * (0.6 + 0.4 * sstep(-0.6, 0.4, nz)) * dark,
});
function normalizeGeo(g) {
  // keep only position/normal/uv, indexed (mergeGeometries needs one layout)
  if (!g.index) { g.deleteAttribute('normal'); g.deleteAttribute('uv'); g = mergeVertices(g); g.computeVertexNormals(); }
  if (!g.attributes.uv) g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2));
  for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal' && k !== 'uv') g.deleteAttribute(k);
  return g;
}
const _q = new THREE.Quaternion(), _e = new THREE.Euler(), _s = new THREE.Vector3(), _p = new THREE.Vector3(), _mm = new THREE.Matrix4();
function placed(g, pos, scale, rot = [0, 0, 0], quat = null) {
  g = normalizeGeo(g);
  _p.fromArray(pos); _s.fromArray(scale);
  if (quat) _q.copy(quat); else _q.setFromEuler(_e.set(rot[0], rot[1], rot[2]));
  g.applyMatrix4(_mm.compose(_p, _q, _s));
  return g;
}
const UP = new THREE.Vector3(0, 1, 0);
function coneAlong(base, dir, len, r, radial, flat = 1) {
  const g = new THREE.ConeGeometry(1, 1, radial, 1, true); g.translate(0, 0.5, 0);
  const d = new THREE.Vector3().fromArray(dir).normalize();
  const q = new THREE.Quaternion().setFromUnitVectors(UP, d);
  // flatten across the travel direction (mohawk fins): squash local X
  return placed(g, base, [r * flat, len, r], null, q);
}

/** Head-space scalp model for hair placement. */
function scalpModel(hr, hc) {
  const C = [0, hc + 0.05 * hr, -0.05 * hr], S = [1.04 * hr, 1.08 * hr, 1.12 * hr];
  const pt = (yaw, pitch, out = 0) => {
    const cx = Math.cos(pitch) * Math.sin(yaw), cy = Math.sin(pitch), cz = Math.cos(pitch) * Math.cos(yaw);
    const nx = cx / S[0], ny = cy / S[1], nz = cz / S[2], nl = Math.hypot(nx, ny, nz);
    return [C[0] + S[0] * cx + (nx / nl) * out, C[1] + S[1] * cy + (ny / nl) * out, C[2] + S[2] * cz + (nz / nl) * out];
  };
  const normal = (yaw, pitch) => {
    const cx = Math.cos(pitch) * Math.sin(yaw), cy = Math.sin(pitch), cz = Math.cos(pitch) * Math.cos(yaw);
    const nx = cx / S[0], ny = cy / S[1], nz = cz / S[2], nl = Math.hypot(nx, ny, nz);
    return [nx / nl, ny / nl, nz / nl];
  };
  // head collider used for the rest shapes (same as buildColliders' head ellipsoid)
  const HC = [0, hc, -0.02 * hr], HR = [hr * 1.0, hr * 1.1, hr * 1.08];
  const pushOut = (p, pad) => {
    const lx = p[0] - HC[0], ly = p[1] - HC[1], lz = p[2] - HC[2];
    const q = (lx / (HR[0] + pad)) ** 2 + (ly / (HR[1] + pad)) ** 2 + (lz / (HR[2] + pad)) ** 2;
    if (q < 1 && q > 1e-9) { const f = 1 / Math.sqrt(q); p[0] = HC[0] + lx * f; p[1] = HC[1] + ly * f; p[2] = HC[2] + lz * f; }
    return p;
  };
  return { C, S, pt, normal, pushOut };
}
// scalp shell: rim tilted so the hairline sits at the top of the forehead (~27° above the head's equator) and reaches the
// nape at the back (~35° below), just above the ears at the sides.
function capGeo(hr, hc, q, scale = 1, theta = 0.52) {
  const w = q === 'low' ? 12 : q === 'medium' ? 18 : 24, h = q === 'low' ? 6 : q === 'medium' ? 8 : 11;
  const g = new THREE.SphereGeometry(1, w, h, 0, TAU, 0, Math.PI * theta);
  return placed(g, [0, hc + 0.05 * hr, -0.05 * hr], [1.04 * hr * scale, 1.08 * hr * scale, 1.12 * hr * scale], [-0.54, 0, 0]);
}
function sphGeo(q, w, h) { const f = q === 'low' ? 0.5 : q === 'medium' ? 0.75 : 1; return new THREE.SphereGeometry(1, Math.max(6, Math.round(w * f)), Math.max(4, Math.round(h * f))); }
function noisyBlob(detail, r, seed) {
  let g = new THREE.IcosahedronGeometry(1, detail);
  g.deleteAttribute('normal'); g.deleteAttribute('uv');
  g = mergeVertices(g);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    const n = 1 + 0.13 * Math.sin(x * 7.1 + seed) * Math.sin(y * 6.3 + seed * 1.7) * Math.sin(z * 5.9 + seed * 0.6) + 0.06 * (hash(i + seed * 31) - 0.5);
    p.setXYZ(i, x * r * n, y * r * n, z * r * n);
  }
  g.computeVertexNormals();
  return g;
}

// ---------------------------------------------------------------- lock (strand chain) construction
/**
 * Build a chain sim from a rest polyline. pts: Array<[x,y,z]> in anchor space (pts[0] pinned).
 */
function chainSim(rig, bone, pts, cfg) {
  const n = pts.length, rest = new Float32Array(3 * n);
  for (let i = 0; i < n; i++) { rest[3 * i] = pts[i][0]; rest[3 * i + 1] = pts[i][1]; rest[3 * i + 2] = pts[i][2]; }
  const pinned = pts.map((_, i) => i < (cfg.pinCount || 1));
  const cons = [];
  for (let i = 1; i < n; i++) cons.push([i - 1, i, 1]);
  if (cfg.bend !== false) for (let i = 2; i < n; i++) cons.push([i - 2, i, cfg.bend ?? 0.25]);
  const ftl = new Int32Array(n); for (let i = 0; i < n; i++) ftl[i] = i - 1;
  const base = clamp(fin(cfg.stiffness, 0.15), 0, 1), stiff = [];
  for (let i = 0; i < n; i++) stiff.push(base * (1 - 0.55 * (i / Math.max(1, n - 1))));
  return new PointSim(rig, bone, rest, pinned, cons, ftl, { ...cfg, stiffness: stiff });
}
/** rest polyline from a root: direction blends from d0 to d1 (optionally curling around `axis`), pushed out of the head. */
function lockPoints(root, d0, d1, len, n, opt = {}) {
  const pts = [root.slice()], seg = len / (n - 1);
  const a = new THREE.Vector3(), b = new THREE.Vector3().fromArray(d1).normalize(), v = new THREE.Vector3(), ax = opt.axis ? new THREE.Vector3().fromArray(opt.axis).normalize() : null;
  a.fromArray(d0).normalize();
  for (let i = 1; i < n; i++) {
    const t = Math.pow(i / (n - 1), opt.bendPow ?? 0.8);
    v.copy(a).lerp(b, t).normalize();
    if (ax && opt.curl) v.applyAxisAngle(ax, opt.curl * (i / (n - 1)));
    const p = pts[i - 1];
    const np = [p[0] + v.x * seg, p[1] + v.y * seg, p[2] + v.z * seg];
    if (opt.push) opt.push(np, opt.pad ?? 0);
    pts.push(np);
  }
  return pts;
}

// ---------------------------------------------------------------- hair
/**
 * Build the hair for a style on rig.bones.head. Returns a THREE.Group (head-bone child) or null when there is no head.
 * Dynamic strands for long / ponytail / braid / mane / tendrils (static on low quality).
 */
export function addHair(rig, style, color) {
  const head = rig && rig.bones && rig.bones.head;
  if (!head) return null;
  if (!HAIR_STYLES.includes(style)) style = 'short';
  const q = qualityOf(rig), QC = QCFG[q];
  const { hr, hc } = headDims(rig);
  const hex = (typeof color === 'string' && color) || (rig.colors && rig.colors.hair) || '#2a1d16';
  const group = new THREE.Group(); group.name = 'hair_' + style;
  head.add(group);
  if (style === 'bald') { group.secondary = { kind: 'hair', style, object: group, sims: [], static: true, reset() {}, setEnabled() {}, dispose() { group.parent && group.parent.remove(group); } }; return group; }

  let base;
  try { base = new THREE.Color(hex); } catch (e) { base = new THREE.Color('#2a1d16'); }
  const sheen = base.clone().lerp(new THREE.Color(1, 1, 1), 0.3);
  const mat = hairMaterial(rig, style);
  const SC = scalpModel(hr, hc);
  const statics = [];
  const add = (g, shade = capShade()) => statics.push(withColors(g, base, sheen, shade));
  const cnt = (n) => Math.max(2, Math.round(n * QC.count));
  const radial = QC.radial;
  const locks = []; // { pts, w, d, taper, side, stiffness, drag, rings, off?, profile?, tint }
  const H = hr;
  const pushHead = (p, pad) => SC.pushOut(p, pad);

  switch (style) {
    case 'short': {
      add(capGeo(H, hc, q));
      add(placed(sphGeo(q, 14, 9), [0, hc + H * 0.86, H * 0.36], [H * 0.62, H * 0.24, H * 0.48], [-0.35, 0, 0]));
      add(placed(sphGeo(q, 14, 9), [0, hc + H * 0.05, -H * 0.5], [H * 0.88, H * 0.7, H * 0.56]));
      for (const sx of [1, -1]) {
        add(placed(sphGeo(q, 10, 7), [sx * H * 0.8, hc + H * 0.15, -H * 0.12], [H * 0.2, H * 0.42, H * 0.5]));
        if (q !== 'low') add(placed(sphGeo(q, 10, 7), [sx * H * 0.34, hc + H * 0.78, H * 0.42], [H * 0.32, H * 0.16, H * 0.32], [-0.5, 0, sx * 0.4]));
      }
      if (q === 'high') for (let i = 0; i < 7; i++) { // textured tufts on the crown, swept back
        const yaw = -1.2 + (i / 6) * 2.4, pitch = 0.75 + 0.2 * Math.sin(i * 2.1);
        const b = SC.pt(yaw, pitch, -0.02 * H), nrm = SC.normal(yaw, pitch);
        add(coneAlong(b, [nrm[0] * 0.6, nrm[1] * 0.6 + 0.2, nrm[2] * 0.6 - 0.75], H * 0.42, H * 0.16, 5, 0.6));
      }
      break;
    }
    case 'spiky': {
      add(capGeo(H, hc, q, 1.01));
      const N = q === 'high' ? 16 : q === 'medium' ? 11 : 7;
      for (let i = 0; i < N; i++) {
        const f = (i + 0.5) / N;
        let yaw = i * 2.39996, pitch = 0.3 + 1.05 * Math.sqrt(1 - f);
        const fy = Math.atan2(Math.sin(yaw), Math.cos(yaw));
        if (Math.abs(fy) < 0.75 && pitch < 0.7) pitch = 0.7 + 0.1 * (i % 3);
        const nrm = SC.normal(yaw, pitch), b = SC.pt(yaw, pitch, -0.05 * H);
        const front = Math.abs(fy) < 0.9;
        const dir = front ? [nrm[0] * 0.7, nrm[1] * 0.7 + 0.45, nrm[2] * 0.7 + 0.25] : [nrm[0] * 0.8, nrm[1] * 0.8 + 0.5, nrm[2] * 0.8 - 0.35];
        add(coneAlong(b, dir, H * (0.48 + 0.22 * hash(i * 3.3)), H * (0.2 + 0.05 * hash(i)), q === 'low' ? 4 : 5), capShade(1.05));
      }
      break;
    }
    case 'mohawk': {
      add(capGeo(H, hc, q, 0.985), capShade(0.45)); // shaved sides (stubble)
      const N = q === 'high' ? 10 : q === 'medium' ? 8 : 6;
      for (let i = 0; i < N; i++) {
        const s = i / (N - 1), th = lerp(0.55, 2.85, s);
        const dir = [0, Math.sin(th), Math.cos(th)];
        const b = [SC.C[0], SC.C[1] + dir[1] * SC.S[1] * 0.97, SC.C[2] + dir[2] * SC.S[2] * 0.97];
        const len = H * (0.42 + 0.5 * Math.pow(Math.sin(Math.PI * s), 0.7));
        add(coneAlong(b, [0, dir[1] + 0.35, dir[2] - 0.55], len, H * 0.26, q === 'low' ? 4 : 6, 0.3), capShade(1.1));
      }
      break;
    }
    case 'afro': {
      add(capGeo(H, hc, q, 1.02));
      const det = q === 'low' ? 0 : 1;
      add(placed(noisyBlob(det + (q === 'high' ? 1 : 0), 1, 3.1), [0, hc + H * 0.45, -H * 0.35], [H * 1.08, H * 1.0, H * 1.02]), capShade(1));
      const N = q === 'high' ? 13 : q === 'medium' ? 9 : 6;
      let k = 0;
      for (let i = 0; i < 40 && k < N; i++) {
        const f = (i + 0.5) / 40, pitch = Math.asin(1 - 1.6 * f), yaw = i * 2.39996;
        const fy = Math.atan2(Math.sin(yaw), Math.cos(yaw));
        if (pitch < -0.25) continue;
        if (Math.abs(fy) < 1.0 && pitch < 0.62) continue; // keep the face clear
        const c = SC.pt(yaw, pitch, H * 0.18);
        add(placed(noisyBlob(det, 1, i * 1.37), c, [H * 0.62, H * 0.58, H * 0.62]), capShade(0.95 + 0.1 * hash(i)));
        k++;
      }
      break;
    }
    case 'bun': {
      add(capGeo(H, hc, q, 1.0));
      const pitch = 0.72, yaw = Math.PI, nrm = SC.normal(yaw, pitch);
      const c = SC.pt(yaw, pitch, H * 0.32);
      const qn = new THREE.Quaternion().setFromUnitVectors(UP, new THREE.Vector3().fromArray(nrm));
      add(placed(sphGeo(q, 16, 12), c, [H * 0.44, H * 0.38, H * 0.42], null, qn), capShade(1.05));
      const tq = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), new THREE.Vector3().fromArray(nrm));
      const bandC = SC.pt(yaw, pitch, H * 0.06);
      add(placed(new THREE.TorusGeometry(1, 0.22, q === 'low' ? 4 : 6, q === 'low' ? 10 : 16), bandC, [H * 0.3, H * 0.3, H * 0.3], null, tq), capShade(0.55));
      if (q === 'high') for (let i = 0; i < 2; i++) {
        const tq2 = tq.clone().multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(0.5 + i * 0.6, i * 1.3, 0)));
        add(placed(new THREE.TorusGeometry(1, 0.08, 5, 18), SC.pt(yaw, pitch, H * 0.32), [H * 0.4, H * 0.4, H * 0.4], null, tq2), capShade(0.9));
      }
      break;
    }
    case 'long': {
      add(capGeo(H, hc, q));
      add(placed(sphGeo(q, 14, 10), [0, hc - H * 0.05, -H * 0.55], [H * 0.95, H * 0.85, H * 0.55]));
      add(placed(sphGeo(q, 14, 9), [0, hc + H * 0.84, H * 0.38], [H * 0.66, H * 0.22, H * 0.46], [-0.4, 0, 0])); // fringe
      const N = q === 'high' ? 11 : q === 'medium' ? 8 : 6;
      const n = q === 'high' ? 7 : q === 'medium' ? 6 : 5;
      for (let i = 0; i < N; i++) {
        const f = i / (N - 1), yaw = Math.PI + lerp(-2.0, 2.0, f), side = Math.abs(f - 0.5) * 2;
        const pitch = lerp(0.18, 0.42, side);
        const root = SC.pt(yaw, pitch, -0.04 * H), nrm = SC.normal(yaw, pitch);
        const len = H * lerp(4.1, 2.9, side * side) * (0.94 + 0.12 * hash(i));
        const d0 = [nrm[0] * 0.9, -0.5, nrm[2] * 0.9], d1 = [nrm[0] * 0.12, -1, nrm[2] * 0.12 - 0.05];
        locks.push({ pts: lockPoints(root, d0, d1, len, n, { push: pushHead, pad: H * 0.08 }), w: H * 0.5, d: H * 0.13, taper: 0.3,
          side: [Math.cos(yaw), 0, -Math.sin(yaw)], stiffness: 0.36, drag: 0.04, tint: 0.92 + 0.16 * hash(i + 7) });
      }
      break;
    }
    case 'ponytail': {
      add(capGeo(H, hc, q, 0.99));
      const yaw = Math.PI, pitch = 0.42, nrm = SC.normal(yaw, pitch);
      const root = SC.pt(yaw, pitch, H * 0.08);
      const tq = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), new THREE.Vector3().fromArray(nrm));
      add(placed(new THREE.TorusGeometry(1, 0.32, q === 'low' ? 4 : 6, q === 'low' ? 10 : 14), SC.pt(yaw, pitch, H * 0.04), [H * 0.2, H * 0.2, H * 0.2], null, tq), capShade(0.5));
      const n = q === 'high' ? 8 : q === 'medium' ? 6 : 5;
      const pts = lockPoints(root, [0, 0.15, -1], [0, -1, -0.18], H * 3.8, n, { push: pushHead, pad: H * 0.12, bendPow: 0.6 });
      const prof = (u) => (u < 0.18 ? lerp(0.62, 1.15, u / 0.18) : lerp(1.15, 0.22, Math.pow((u - 0.18) / 0.82, 0.9)));
      if (q === 'high') {
        for (let k = 0; k < 3; k++) locks.push({ pts, shared: k > 0, w: H * 0.24, d: H * 0.2, prof, side: [1, 0, 0], stiffness: 0.3, drag: 0.035,
          off: { amp: (u) => H * 0.11 * (1 - 0.6 * u), turns: 0.18, phase: k * TAU / 3 }, tint: 0.92 + 0.08 * k });
      } else locks.push({ pts, w: H * 0.36, d: H * 0.28, prof, side: [1, 0, 0], stiffness: 0.3, drag: 0.035 });
      break;
    }
    case 'braid': {
      add(capGeo(H, hc, q, 0.99));
      add(placed(sphGeo(q, 12, 8), [0, hc - H * 0.25, -H * 0.82], [H * 0.42, H * 0.4, H * 0.3]));
      const yaw = Math.PI, pitch = -0.32;
      const root = SC.pt(yaw, pitch, H * 0.02);
      const n = q === 'high' ? 9 : q === 'medium' ? 7 : 5;
      const pts = lockPoints(root, [0, -0.6, -0.8], [0, -1, -0.1], H * 4.4, n, { push: pushHead, pad: H * 0.12 });
      const rings = Math.round((q === 'high' ? 30 : q === 'medium' ? 22 : 14));
      const amp = (u) => (u > 0.84 ? 0 : H * 0.085 * (1 - 0.35 * u));
      for (let k = 0; k < 3; k++) locks.push({ pts, shared: k > 0, w: H * 0.12, d: H * 0.12, prof: (u) => (u > 0.84 ? 0.5 : 1 - 0.3 * u), side: [1, 0, 0],
        stiffness: 0.33, drag: 0.035, rings, u1: 0.86, off: { amp, turns: 3.6, phase: k * TAU / 3 }, tint: 0.95 + 0.05 * k });
      // tie + tassel at the end
      locks.push({ pts, shared: true, w: H * 0.16, d: H * 0.16, u0: 0.8, u1: 1, rings: q === 'low' ? 5 : 8, side: [1, 0, 0],
        prof: (u) => (u < 0.3 ? 0.72 : u < 0.45 ? 1.05 : lerp(1.15, 0.3, (u - 0.45) / 0.55)), shade: (u, a) => (u < 0.42 && u > 0.25 ? { b: 0.45, h: 0.1 } : hairShade(u, a)) });
      break;
    }
    case 'mane': {
      add(capGeo(H, hc, q, 1.03));
      add(placed(sphGeo(q, 14, 10), [0, hc - H * 0.25, -H * 0.5], [H * 1.2, H * 1.0, H * 0.72]), capShade(0.9));
      const N = q === 'high' ? 18 : q === 'medium' ? 12 : 8;
      const n = q === 'high' ? 5 : 4;
      const rows = [0.7, 0.2, -0.3];
      for (let i = 0; i < N; i++) {
        const row = rows[i % 3], span = row < 0 ? 2.25 : 2.35;
        const f = (i + 0.5) / N;
        const yaw = Math.PI + lerp(-span, span, (f * 7.0) % 1);
        const root = SC.pt(yaw, row, -0.04 * H), nrm = SC.normal(yaw, row);
        const len = H * (row > 0.5 ? 1.7 : row > 0 ? 2.3 : 2.0) * (0.9 + 0.2 * hash(i));
        const d0 = [nrm[0] + 0, nrm[1] + 0.25, nrm[2]], d1 = [nrm[0] * 0.65, -0.85, nrm[2] * 0.65 - 0.3];
        locks.push({ pts: lockPoints(root, d0, d1, len, n, { push: pushHead, pad: H * 0.1 }), w: H * 0.42, d: H * 0.16, taper: 0.22,
          side: [Math.cos(yaw), 0, -Math.sin(yaw)], stiffness: 0.5, drag: 0.06, tint: 0.88 + 0.2 * hash(i + 3) });
      }
      break;
    }
    case 'tendrils': {
      add(capGeo(H, hc, q, 1.0, 0.49), (x, y, z, nx, ny, nz, i) => ({ b: 0.7 + 0.3 * sstep(-0.3, 0.8, ny), h: Math.exp(-Math.pow((ny - 0.6) / 0.2, 2)) * 1.2 }));
      const N = q === 'high' ? 6 : q === 'medium' ? 5 : 4;
      const n = q === 'high' ? 7 : 5;
      for (let i = 0; i < N; i++) {
        const f = N > 1 ? i / (N - 1) : 0.5, yaw = Math.PI + lerp(-1.25, 1.25, f), pitch = 0.35 + 0.35 * Math.sin(f * Math.PI);
        const root = SC.pt(yaw, pitch, -0.06 * H), nrm = SC.normal(yaw, pitch);
        const side = [Math.cos(yaw), 0, -Math.sin(yaw)];
        const len = H * (3.0 + 1.4 * Math.sin(f * Math.PI)) * (0.92 + 0.16 * hash(i));
        locks.push({ pts: lockPoints(root, [nrm[0], nrm[1] + 0.3, nrm[2] - 0.4], [nrm[0] * 0.3, -1, nrm[2] * 0.3 - 0.35], len, n, { push: pushHead, pad: H * 0.2, axis: side, curl: 0.5 * (i % 2 ? 1 : -1) }),
          w: H * 0.22, d: H * 0.2, taper: 0.12, side, stiffness: 0.4, drag: 0.04, wave: { amp: H * 0.55, speed: 1.2 + 0.2 * i, phase: i * 1.7 },
          shade: (u, a) => ({ b: lerp(0.75, 1.15, u), h: Math.exp(-Math.pow((u - 0.15) / 0.12, 2)) * 0.6 + (u > 0.85 ? (u - 0.85) * 4 : 0) }), tint: 0.95 + 0.1 * hash(i) });
      }
      break;
    }
  }

  // ---- static part: one merged mesh
  if (statics.length) {
    let g = null;
    try { g = mergeGeometries(statics, false); } catch (e) { g = null; }
    if (g) { const mesh = new THREE.Mesh(g, mat); mesh.name = 'hair_static'; mesh.castShadow = shadowsOn(); group.add(mesh); }
    for (const s of statics) if (s !== g) s.dispose();
  }

  // ---- dynamic strands
  const sims = [], descs = [];
  const simMap = new Map();
  let maxLen = 0;
  for (const L of locks) {
    let sim = L.shared ? simMap.get(L.pts) : null;
    if (!sim) {
      sim = chainSim(rig, head, L.pts, { stiffness: L.stiffness, drag: L.drag, gravity: 1, wind: 0.8, iters: QC.iters, mask: MASK_HAIR, radius: H * 0.05, wave: L.wave || null });
      simMap.set(L.pts, sim); sims.push(sim);
      let len = 0; for (let i = 1; i < L.pts.length; i++) len += Math.hypot(L.pts[i][0] - L.pts[i - 1][0], L.pts[i][1] - L.pts[i - 1][1], L.pts[i][2] - L.pts[i - 1][2]);
      maxLen = Math.max(maxLen, len);
    }
    const taper = L.taper ?? 0.3, prof = L.prof || ((u) => lerp(1, taper, Math.pow(u, 1.15)) * (u < 0.12 ? lerp(0.7, 1, u / 0.12) : 1));
    descs.push({ sim, radial: L.radial ?? radial, rings: L.rings ? Math.max(4, Math.round(L.rings * (q === 'low' ? 0.6 : 1))) : Math.max(4, Math.round((L.pts.length * 2 - 1) * QC.rings * 1.1)),
      u0: L.u0, u1: L.u1, rw: (u) => L.w * prof(u), rd: (u) => L.d * prof(u), side: L.side || [1, 0, 0], off: L.off || null, shade: L.shade || null, tint: L.tint ?? 1 });
  }
  let view = null;
  if (descs.length) {
    view = new TubeView(descs, base, { center: [0, hc, -H * 0.3], boundRadius: maxLen * 1.1 + H * 2 });
    const mesh = new THREE.Mesh(view.geometry, mat); mesh.name = 'hair_strands'; mesh.castShadow = shadowsOn();
    group.add(mesh);
  }
  const dynamic = QC.sim && sims.length > 0;
  if (dynamic) register(rig, sims, view ? [view] : []);
  const handle = {
    kind: 'hair', style, object: group, sims, static: !dynamic,
    reset() { if (dynamic) resetSecondary(rig); },
    setEnabled(on) { for (const s of sims) s.enabled = !!on; if (view) view.enabled = !!on; },
    dispose() {
      if (dynamic) unregister(rig, sims, view ? [view] : []);
      group.traverse(o => { if (o.geometry) o.geometry.dispose(); });
      mat.dispose(); group.parent && group.parent.remove(group);
    },
  };
  group.secondary = handle;
  rig.hairStyle = style;
  return group;
}

// ---------------------------------------------------------------- generic chains
function resolveBone(rig, bone) {
  if (bone && bone.isObject3D) return bone;
  if (typeof bone === 'string' && rig && rig.bones && rig.bones[bone]) return rig.bones[bone];
  return (rig && rig.bones && (rig.bones.chest || rig.bones.hips)) || (rig && rig.root) || null;
}
function matFor(rig, opts, fallbackKind) {
  const m = opts.material;
  if (m && m.isMaterial) return { m, own: false };
  const color = opts.color || (rig && rig.colors && rig.colors.primary) || '#556677';
  if (opts.glow || m === 'glow') return { m: ownMat(rig, color, { glow: typeof opts.glow === 'number' ? opts.glow : 2, side: 'double' }), own: true };
  const kind = typeof m === 'string' && MAT.MAT_KINDS?.[m] ? m : fallbackKind;
  return { m: ownMat(rig, color, { kind, side: 'double' }), own: true };
}
/**
 * Spring chain attached to a bone (string name or Object3D). Simulated in world space; rendered as a tapered tube
 * ('strand' | 'tail') or a flat double-sided ribbon ('ribbon').
 */
export function addChain(rig, bone, opts = {}) {
  const b = resolveBone(rig, bone);
  if (!b) return null;
  const q = qualityOf(rig), QC = QCFG[q];
  const shape = opts.shape === 'ribbon' || opts.shape === 'tail' ? opts.shape : 'strand';
  const segs = clamp(Math.round(fin(opts.segments, shape === 'tail' ? 8 : 6) * QC.segMul), 2, 24);
  const n = segs + 1;
  const length = clamp(fin(opts.length, shape === 'tail' ? 0.8 : 0.5), 0.02, 10);
  const radius = clamp(fin(opts.radius, shape === 'tail' ? 0.05 : shape === 'ribbon' ? 0.04 : 0.015), 0.001, 2);
  const off = Array.isArray(opts.offset) ? opts.offset.map((v) => fin(v, 0)) : (shape === 'tail' ? [0, -0.02, -0.1] : [0, 0, 0]);
  const dir = Array.isArray(opts.dir) ? opts.dir.map((v) => fin(v, 0)) : (shape === 'tail' ? [0, -0.45, -1] : [0, -1, 0]);
  const curl = fin(opts.curl, shape === 'tail' ? 0.9 : 0);
  const side = Array.isArray(opts.side) ? opts.side.map((v) => fin(v, 0)) : [1, 0, 0];
  const pts = lockPoints(off, dir, dir, length, n, { axis: side, curl, bendPow: 1 });
  const staticMode = opts.static === true;
  const mask = opts.collide === false ? 0 : (b === rig?.bones?.head ? MASK_HAIR : MASK_BODY);
  const sim = chainSim(rig, b, pts, {
    stiffness: fin(opts.stiffness, shape === 'tail' ? 0.4 : shape === 'ribbon' ? 0.15 : 0.25), drag: fin(opts.damping, 0.04), gravity: fin(opts.gravity, 1),
    wind: fin(opts.wind, shape === 'ribbon' ? 1.6 : 1), iters: QC.iters, mask, radius: radius * 0.8, bend: shape === 'ribbon' ? 0.1 : 0.3,
  });
  const taper = fin(opts.taper, shape === 'tail' ? 0.15 : shape === 'ribbon' ? 0.85 : 0.3);
  const prof = (u) => lerp(1, taper, Math.pow(u, shape === 'tail' ? 0.85 : 1));
  const rings = Math.max(4, Math.round(n * 2 * QC.rings));
  const width = fin(opts.width, radius * 2.5);
  const desc = shape === 'ribbon'
    ? { sim, radial: 0, rings, rw: (u) => width * 0.5 * prof(u), rd: () => 0, side, shade: () => ({ b: 1, h: 0 }) }
    : { sim, radial: q === 'low' ? 5 : shape === 'tail' ? (q === 'high' ? 10 : 8) : QC.radial, rings, rw: (u) => radius * prof(u), rd: (u) => radius * prof(u) * (shape === 'tail' ? 0.92 : 1), side,
        shade: shape === 'tail' ? (u, a) => ({ b: 0.85 + 0.25 * u, h: 0.15 * Math.max(0, Math.cos(a - Math.PI / 2)) }) : (u, a) => ({ b: 1, h: 0 }) };
  const view = new TubeView([desc], '#ffffff', { vertexColors: false, center: off, boundRadius: length * 1.15 + radius * 2 + 0.05 });
  const { m, own } = matFor(rig, opts, shape === 'ribbon' ? 'fabric' : shape === 'tail' ? 'leather' : 'hair');
  const mesh = new THREE.Mesh(view.geometry, m); mesh.name = 'chain_' + shape; mesh.castShadow = shadowsOn();
  b.add(mesh);
  const dynamic = !staticMode;
  if (dynamic) register(rig, [sim], [view]);
  return {
    kind: 'chain', shape, object: mesh, mesh, sims: [sim], sim, static: !dynamic,
    reset() { if (dynamic) resetSecondary(rig); },
    setEnabled(on) { sim.enabled = !!on; view.enabled = !!on; },
    dispose() { if (dynamic) unregister(rig, [sim], [view]); view.geometry.dispose(); if (own) m.dispose(); mesh.parent && mesh.parent.remove(mesh); },
  };
}

// ---------------------------------------------------------------- cloth (capes)
/**
 * Verlet cloth grid hanging from a bone (default chest, across the upper back). Top row pinned; structural + bend
 * constraints; collides with the torso (elliptic capsules), shoulders and legs; gravity, inertia and wind.
 */
export function addCloth(rig, bone = 'chest', opts = {}) {
  const b = resolveBone(rig, bone);
  if (!b) return null;
  const q = qualityOf(rig), QC = QCFG[q];
  const D = (rig && rig.dims) || {};
  const width = clamp(fin(opts.width, 0.42), 0.02, 6), length = clamp(fin(opts.length, 1.0), 0.02, 10);
  const colsIn = fin(opts.cols, q === 'high' ? 9 : q === 'medium' ? 7 : 5), rowsIn = fin(opts.rows, q === 'high' ? 13 : q === 'medium' ? 10 : 7);
  const cols = clamp(Math.round(q === 'high' ? colsIn : q === 'medium' ? Math.min(colsIn, Math.max(4, colsIn * 0.8)) : Math.min(colsIn, Math.max(3, colsIn * 0.6))), 2, 24);
  const rows = clamp(Math.round(q === 'high' ? rowsIn : q === 'medium' ? Math.min(rowsIn, Math.max(5, rowsIn * 0.8)) : Math.min(rowsIn, Math.max(4, rowsIn * 0.6))), 2, 32);
  const isChest = b === rig?.bones?.chest;
  const off = Array.isArray(opts.offset) ? opts.offset.map((v) => fin(v, 0))
    : (isChest ? [0, fin(D.chest, 0.32) * 0.94, -fin(D.chestD, 0.14) * 0.97] : [0, 0, 0]);
  const flare = fin(opts.flare, 0.5), wrap = fin(opts.wrap, isChest ? 0.08 : 0);
  const n = cols * rows, rest = new Float32Array(3 * n), pinned = [];
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
    const i = r * cols + c, xn = cols > 1 ? (c / (cols - 1)) * 2 - 1 : 0, v = r / (rows - 1);
    rest[3 * i] = off[0] + xn * width * 0.5 * (1 + flare * v);
    rest[3 * i + 1] = off[1] - v * length;
    rest[3 * i + 2] = off[2] + wrap * xn * xn * (1 - v) * (1 - v) - 0.07 * Math.sin(v * Math.PI * 0.5) * Math.min(1, length);
    pinned.push(r === 0);
  }
  const cons = [];
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
    const i = r * cols + c;
    if (c < cols - 1) cons.push([i, i + 1, 1]);
    if (r < rows - 1) cons.push([i, i + cols, 1]);
    if (q !== 'low' && r < rows - 1 && c < cols - 1) { cons.push([i, i + cols + 1, 0.5]); cons.push([i + 1, i + cols, 0.5]); }
    if (r < rows - 2) cons.push([i, i + 2 * cols, 0.3]);
  }
  const ftl = new Int32Array(n); for (let i = 0; i < n; i++) ftl[i] = i >= cols ? i - cols : -1;
  const stiff = []; const sb = clamp(fin(opts.stiffness, 0.12), 0, 1);
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) stiff.push(sb * (1 - 0.6 * (r / Math.max(1, rows - 1))));
  const sim = new PointSim(rig, b, rest, pinned, cons, ftl, {
    stiffness: stiff, drag: fin(opts.damping, 0.025), gravity: fin(opts.gravity, 1), wind: fin(opts.wind, 1.3),
    iters: QC.iters, mask: opts.collide === false ? 0 : MASK_BODY, radius: 0.018, slack: 1 + 0.08 + flare * 0.05,
    zMax: Number.isFinite(opts.zMax) ? opts.zMax : (isChest && off[2] < 0 && opts.front !== true ? fin(D.chestD, 0.14) * 0.3 : null),
    zMaxLow: -fin(D.legR, 0.085) * 0.9, zyA: 0, zyB: -(fin(D.spine, 0.14) + 0.05),
  });
  const view = new ClothView(sim, cols, rows, { center: off, boundRadius: Math.hypot(width * (1 + flare), length) * 1.2 + 0.1 });
  let m = opts.material, own = false;
  if (!(m && m.isMaterial)) {
    const color = opts.color || (rig && rig.colors && rig.colors.primary) || '#7a2230';
    const kind = typeof m === 'string' && MAT.MAT_KINDS?.[m] ? m : 'fabric';
    if (m === 'holo') { m = ownMat(rig, color, { additive: true, opacity: 0.35, side: 'double' }); }
    else m = ownMat(rig, color, { kind, side: 'double' });
    m.side = opts.doubleSided === false ? THREE.FrontSide : THREE.DoubleSide;
    own = true;
  }
  const mesh = new THREE.Mesh(view.geometry, m); mesh.name = 'cloth'; mesh.castShadow = shadowsOn();
  b.add(mesh);
  const dynamic = opts.static !== true;
  if (dynamic) register(rig, [sim], [view]);
  return {
    kind: 'cloth', object: mesh, mesh, sims: [sim], sim, cols, rows, static: !dynamic,
    reset() { if (dynamic) resetSecondary(rig); },
    setEnabled(on) { sim.enabled = !!on; view.enabled = !!on; },
    dispose() { if (dynamic) unregister(rig, [sim], [view]); view.geometry.dispose(); if (own) m.dispose(); mesh.parent && mesh.parent.remove(mesh); },
  };
}
