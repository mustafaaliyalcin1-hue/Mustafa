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
    this.pz = new Float32Array(3); this.pzOk = false;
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
    // anchor snapped round (cut / instant facing change: > ~100° in one frame) → rest pose instead of a whiplash
    { const e = this.bone.matrixWorld.elements, il = 1 / (Math.hypot(e[8], e[9], e[10]) || 1), zx = e[8] * il, zy = e[9] * il, zz = e[10] * il;
      const jump = this.pzOk && zx * this.pz[0] + zy * this.pz[1] + zz * this.pz[2] < -0.2;
      this.pz[0] = zx; this.pz[1] = zy; this.pz[2] = zz; this.pzOk = true;
      if (jump) { this.reset(); return; } }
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
      if (d.radial > 0 && d.half) { const rv = d.radial + 1; nv += d.rings * rv; ni += (d.rings - 1) * d.radial * 6; }
      else if (d.radial > 0) { const rv = d.radial + 1; nv += d.rings * rv + 1; ni += (d.rings - 1) * d.radial * 6 + d.radial * 3; }
      else { nv += d.rings * 2; ni += (d.rings - 1) * 6; }
    }
    const pos = new Float32Array(nv * 3), nor = new Float32Array(nv * 3), uv = new Float32Array(nv * 2), col = new Float32Array(nv * 3);
    const idx = nv > 65535 ? new Uint32Array(ni) : new Uint16Array(ni);
    const base = new THREE.Color(color);
    const sheen = base.clone().lerp(new THREE.Color(1, 1, 1), 0.3);
    const uvS = opts.uvScale || 1, hl = opts.hiMul ?? 1;
    for (const d of descs) {
      let v = d.v0, ii = d.i0;
      const tint = d.tint ?? 1;
      if (d.radial > 0) {
        const rv = d.radial + 1, arc = d.half ? Math.PI : TAU;
        for (let j = 0; j < d.rings; j++) {
          const u = j / (d.rings - 1);
          for (let a = 0; a < rv; a++) {
            const vi = d.v0 + j * rv + a, ang = (a / d.radial) * arc;
            uv[2 * vi] = (a / d.radial) * uvS; uv[2 * vi + 1] = u;
            shadeVert(col, vi, base, sheen, d.shade ? d.shade(u, ang) : hairShade(u, ang), tint, hl);
          }
          if (j < d.rings - 1) for (let a = 0; a < d.radial; a++) {
            const p0 = d.v0 + j * rv + a, p1 = p0 + 1, p2 = p0 + rv, p3 = p2 + 1;
            idx[ii++] = p0; idx[ii++] = p1; idx[ii++] = p2; idx[ii++] = p1; idx[ii++] = p3; idx[ii++] = p2;
          }
        }
        if (!d.half) {
          const tip = d.v0 + d.rings * rv; uv[2 * tip] = 0.5; uv[2 * tip + 1] = 1;
          shadeVert(col, tip, base, sheen, d.shade ? d.shade(1, 0) : hairShade(1, 0), tint, hl);
          const last = d.v0 + (d.rings - 1) * rv;
          for (let a = 0; a < d.radial; a++) { idx[ii++] = last + a; idx[ii++] = last + a + 1; idx[ii++] = tip; }
          v = tip + 1;
        } else v = d.v0 + d.rings * rv;
      } else {
        for (let j = 0; j < d.rings; j++) {
          const u = j / (d.rings - 1);
          for (let a = 0; a < 2; a++) { const vi = d.v0 + j * 2 + a; uv[2 * vi] = a * uvS; uv[2 * vi + 1] = u; shadeVert(col, vi, base, sheen, d.shade ? d.shade(u, a ? 0 : Math.PI) : hairShade(u, a * 2), tint, hl); }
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
    // hair tangent (xyz, anchor space) + anisotropic strength (w) for the hair shader; rewritten with the positions
    this.ht = null;
    if (opts.hairT) {
      this.ht = new THREE.BufferAttribute(new Float32Array(nv * 4), 4); this.ht.setUsage(THREE.DynamicDrawUsage);
      for (const d of descs) { const k = d.aniso ?? 1, nvd = d.radial > 0 ? d.rings * (d.radial + 1) + (d.half ? 0 : 1) : d.rings * 2; for (let v = 0; v < nvd; v++) this.ht.array[4 * (d.v0 + v) + 3] = k; }
      g.setAttribute('hairT', this.ht);
    }
    g.setIndex(new THREE.BufferAttribute(idx, 1));
    this.geometry = g;
    this.write();
    g.boundingSphere = new THREE.Sphere(new THREE.Vector3().fromArray(opts.center || [0, 0, 0]), opts.boundRadius || 2);
  }
  write() {
    const P = this.pos.array, N = this.nor.array, HT = this.ht ? this.ht.array : null;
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
          const arc = d.half ? Math.PI : TAU;
          for (let a = 0; a < rv; a++) {
            const ang = (a / d.radial) * arc, ca = Math.cos(ang), sa = Math.sin(ang);
            const vi = 3 * (d.v0 + j * rv + a);
            P[vi] = cx + wx * ca * rw + bx * sa * rd; P[vi + 1] = cy + wy * ca * rw + by * sa * rd; P[vi + 2] = cz + wz * ca * rw + bz * sa * rd;
            let nx = wx * ca * rd + bx * sa * rw, ny = wy * ca * rd + by * sa * rw, nz = wz * ca * rd + bz * sa * rw;
            const nl = Math.sqrt(nx * nx + ny * ny + nz * nz) || 1;
            N[vi] = nx / nl; N[vi + 1] = ny / nl; N[vi + 2] = nz / nl;
            if (HT) { const h = 4 * (d.v0 + j * rv + a); HT[h] = tx; HT[h + 1] = ty; HT[h + 2] = tz; }
          }
          if (j === m - 1 && !d.half) { // tip cap vertex slightly past the last ring
            const vi = 3 * (d.v0 + m * rv), ext = Math.max(rw, rd) * 0.8;
            P[vi] = cx + tx * ext; P[vi + 1] = cy + ty * ext; P[vi + 2] = cz + tz * ext;
            N[vi] = tx; N[vi + 1] = ty; N[vi + 2] = tz;
            if (HT) { const h = 4 * (d.v0 + m * rv); HT[h] = tx; HT[h + 1] = ty; HT[h + 2] = tz; }
          }
        } else {
          for (let a = 0; a < 2; a++) {
            const sgn = a ? 1 : -1, vi = 3 * (d.v0 + j * 2 + a);
            P[vi] = cx + wx * rw * sgn; P[vi + 1] = cy + wy * rw * sgn; P[vi + 2] = cz + wz * rw * sgn;
            N[vi] = bx; N[vi + 1] = by; N[vi + 2] = bz;
            if (HT) { const h = 4 * (d.v0 + j * 2 + a); HT[h] = tx; HT[h + 1] = ty; HT[h + 2] = tz; }
          }
        }
      }
    }
    this.pos.needsUpdate = true; this.nor.needsUpdate = true; if (this.ht) this.ht.needsUpdate = true;
  }
}
function hairShade(u, ang) {
  // dark roots, an anisotropic-looking highlight band on the outer side, slightly lighter tips
  const root = lerp(0.58, 1, sstep(0, 0.22, u));
  const band = Math.exp(-Math.pow((u - 0.3) / 0.1, 2)) * (0.55 + 0.45 * Math.cos(ang - Math.PI / 2));
  const band2 = Math.exp(-Math.pow((u - 0.68) / 0.08, 2)) * 0.45 * (0.5 + 0.5 * Math.cos(ang - Math.PI / 2));
  return { b: root * (1 + 0.08 * u), h: band * 0.85 + band2 * 0.5 };
}
function shadeVert(col, vi, base, sheen, s, tint, hl = 1) {
  const h = s.h * 0.45 * hl;
  col[3 * vi] = base.r * s.b * tint + sheen.r * h;
  col[3 * vi + 1] = base.g * s.b * tint + sheen.g * h;
  col[3 * vi + 2] = base.b * s.b * tint + sheen.b * h;
}

/**
 * Cloth view. The sim grid (cols × rows) is up-sampled (Catmull-Rom, separable) by `up` into the render grid, gets
 * render-only vertical folds (amplitude grows toward the hem) and, with `edge`, a hem/side binding band that gives the
 * fabric a visible thickness. Winding matches the normals (front face = outside of a back cape; `flip` for cloth that
 * hangs in front), so DoubleSide shading is correct on both faces and the shader can tint the inner face (lining).
 * Static per-vertex colours carry the AO (under the collar, fold valleys, edges). One draw call. Allocation-free write().
 */
function crTable(nIn, nOut) {
  // per output sample: 4 (index, weight) pairs; end segments extrapolate (p0 = 2p1 - p2) folded into the weights
  const I = new Int32Array(nOut * 4), W = new Float32Array(nOut * 4);
  for (let o = 0; o < nOut; o++) {
    const f = nOut > 1 ? (o / (nOut - 1)) * (nIn - 1) : 0;
    let k = Math.floor(f); if (k >= nIn - 1) k = nIn - 2; if (k < 0) k = 0;
    const t = f - k, t2 = t * t, t3 = t2 * t;
    const w = [0.5 * (-t + 2 * t2 - t3), 0.5 * (2 - 5 * t2 + 3 * t3), 0.5 * (t + 4 * t2 - 3 * t3), 0.5 * (-t2 + t3)];
    const ix = [k - 1, k, k + 1, k + 2];
    const acc = new Map();
    const put = (i, v) => acc.set(i, (acc.get(i) || 0) + v);
    for (let q = 0; q < 4; q++) {
      const i = ix[q];
      if (nIn < 2) { put(0, w[q]); continue; }
      if (i < 0) { put(0, 2 * w[q]); put(1, -w[q]); } else if (i > nIn - 1) { put(nIn - 1, 2 * w[q]); put(nIn - 2, -w[q]); } else put(i, w[q]);
    }
    let q = 0;
    for (const [i, v] of acc) { if (q < 4) { I[o * 4 + q] = i; W[o * 4 + q] = v; q++; } }
    for (; q < 4; q++) { I[o * 4 + q] = 0; W[o * 4 + q] = 0; }
  }
  return { I, W };
}
class ClothView {
  constructor(sim, cols, rows, opts = {}) {
    this.sim = sim; this.cols = cols; this.rows = rows; this.enabled = true;
    const up = Math.max(1, opts.up | 0 || 1);
    const RC = (cols - 1) * up + 1, RR = (rows - 1) * up + 1;
    this.up = up; this.RC = RC; this.RR = RR; this.flip = !!opts.flip;
    this.fold = opts.fold || null; // { amp (bone units), n (waves across), phase }
    this.edge = opts.edge > 0 ? opts.edge : 0; // band half-thickness (bone units)
    const ns = RC * RR, ne = this.edge ? 2 * (2 * RR + RC) : 0, nv = ns + ne;
    this.ns = ns; this.nv = nv;
    const pos = new Float32Array(nv * 3), nor = new Float32Array(nv * 3), uv = new Float32Array(nv * 2), col = new Float32Array(nv * 3);
    const nq = (RC - 1) * (RR - 1) + (this.edge ? 2 * (RR - 1) + (RC - 1) : 0);
    const idx = nv > 65535 ? new Uint32Array(nq * 6) : new Uint16Array(nq * 6);
    let ii = 0;
    const F = this.flip;
    const quad = (a, b, d, e) => { // a=(r,c) b=(r,c+1) d=(r+1,c) e=(r+1,c+1); front = across × down (outward)
      if (!F) { idx[ii++] = a; idx[ii++] = b; idx[ii++] = d; idx[ii++] = b; idx[ii++] = e; idx[ii++] = d; }
      else { idx[ii++] = a; idx[ii++] = d; idx[ii++] = b; idx[ii++] = b; idx[ii++] = d; idx[ii++] = e; }
    };
    const ao = opts.ao !== false;
    for (let r = 0; r < RR; r++) for (let c = 0; c < RC; c++) {
      const v = r * RC + c, un = c / (RC - 1), vn = r / (RR - 1);
      uv[2 * v] = un; uv[2 * v + 1] = 1 - vn;
      // AO: shadowed under the collar/shoulders, a touch darker at the side edges, lighter mid-back
      const xn = un * 2 - 1;
      const k = ao ? (0.72 + 0.28 * sstep(0, 0.16, vn)) * (1 - 0.1 * xn * xn * xn * xn) * (0.97 + 0.05 * sstep(0.3, 1, vn)) : 1;
      col[3 * v] = col[3 * v + 1] = col[3 * v + 2] = k;
      if (r < RR - 1 && c < RC - 1) quad(v, v + 1, v + RC, v + RC + 1);
    }
    if (this.edge) {
      // band strips: left side (top→hem), hem (left→right), right side (hem→top); 2 vertices (± along the normal) each
      const strips = [];
      for (let r = 0; r < RR; r++) strips.push([0, r * RC, r * RC + 1]);
      const s1 = [];
      for (let c = 0; c < RC; c++) s1.push([1, (RR - 1) * RC + c, (RR - 2) * RC + c]);
      const s2 = [];
      for (let r = RR - 1; r >= 0; r--) s2.push([2, r * RC + RC - 1, r * RC + RC - 2]);
      this.band = [strips, s1, s2];
      let v = ns;
      this.bandV = [];
      for (const st of this.band) {
        const v0 = v;
        for (let q = 0; q < st.length; q++) {
          const src = st[q][1];
          uv[2 * v] = uv[2 * src]; uv[2 * v + 1] = uv[2 * src + 1]; uv[2 * v + 2] = uv[2 * src]; uv[2 * v + 3] = uv[2 * src + 1];
          for (let ch = 0; ch < 6; ch++) col[3 * v + ch] = Math.min(1.15, col[3 * src + (ch % 3)] * 1.12);
          if (q < st.length - 1) { // quad (v, v+1) → (v+2, v+3); orientation chosen at runtime-independent rest: fixed below
            const A = v, B = v + 1, C = v + 2, D = v + 3;
            idx[ii++] = A; idx[ii++] = C; idx[ii++] = B; idx[ii++] = B; idx[ii++] = C; idx[ii++] = D;
          }
          v += 2;
        }
        this.bandV.push(v0);
      }
    }
    this.nIdx = ii;
    // separable Catmull-Rom tables + scratch (rows of the sim up-sampled along columns)
    this.tc = crTable(cols, RC); this.tr = crTable(rows, RR);
    this.tmp = new Float32Array(rows * RC * 3);
    this.ph = new Float32Array(RC * RR); this.fa = new Float32Array(RC * RR);
    if (this.fold) {
      const fd = this.fold;
      for (let r = 0; r < RR; r++) for (let c = 0; c < RC; c++) {
        const un = c / (RC - 1), vn = r / (RR - 1), v = r * RC + c;
        this.ph[v] = un * fd.n * TAU + (fd.phase || 0) + Math.sin(vn * 3.3 + un * 4.1) * 0.9;
        this.fa[v] = fd.amp * sstep(0.04, 0.75, vn) * (0.55 + 0.45 * Math.sin(un * 7.3 + vn * 2.1 + 1.3) ** 2);
        // fold valleys darker
        if (ao) { const s = 1 - 0.34 * sstep(0.05, 0.6, vn) * (0.5 - 0.5 * Math.sin(this.ph[v])); col[3 * v] *= s; col[3 * v + 1] *= s; col[3 * v + 2] *= s; }
      }
    }
    const g = new THREE.BufferGeometry();
    this.pos = new THREE.BufferAttribute(pos, 3); this.pos.setUsage(THREE.DynamicDrawUsage);
    this.nor = new THREE.BufferAttribute(nor, 3); this.nor.setUsage(THREE.DynamicDrawUsage);
    g.setAttribute('position', this.pos); g.setAttribute('normal', this.nor); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    g.setIndex(new THREE.BufferAttribute(idx, 1));
    this.geometry = g;
    this.write();
    if (this.edge) this.orientBand();
    g.boundingSphere = new THREE.Sphere(new THREE.Vector3().fromArray(opts.center || [0, 0, 0]), opts.boundRadius || 2);
  }
  /** pick each band strip's winding so its front face matches its (outward) normals (done once, on the rest pose). */
  orientBand() {
    const P = this.pos.array, N = this.nor.array, idx = this.geometry.index.array;
    let i0 = (this.RC - 1) * (this.RR - 1) * 6;
    for (let s = 0; s < this.band.length; s++) {
      const n = this.band[s].length - 1, v0 = this.bandV[s];
      // test the first quad's first triangle
      const A = v0, B = v0 + 1, C = v0 + 2;
      const ex = P[3 * C] - P[3 * A], ey = P[3 * C + 1] - P[3 * A + 1], ez = P[3 * C + 2] - P[3 * A + 2];
      const fx = P[3 * B] - P[3 * A], fy = P[3 * B + 1] - P[3 * A + 1], fz = P[3 * B + 2] - P[3 * A + 2];
      const cx = ey * fz - ez * fy, cy = ez * fx - ex * fz, cz = ex * fy - ey * fx;
      if (cx * N[3 * A] + cy * N[3 * A + 1] + cz * N[3 * A + 2] < 0) {
        for (let q = 0; q < n; q++) { const o = i0 + q * 6; let t = idx[o + 1]; idx[o + 1] = idx[o + 2]; idx[o + 2] = t; t = idx[o + 4]; idx[o + 4] = idx[o + 5]; idx[o + 5] = t; }
        this.geometry.index.needsUpdate = true;
      }
      i0 += n * 6;
    }
  }
  write() {
    const L = this.sim.loc, P = this.pos.array, N = this.nor.array, C = this.cols, Rn = this.rows, RC = this.RC, RR = this.RR;
    // 1) up-sample (or copy)
    if (this.up === 1) P.set(L.subarray(0, RC * RR * 3), 0);
    else {
      const T = this.tmp, tc = this.tc, tr = this.tr;
      for (let r = 0; r < Rn; r++) for (let c = 0; c < RC; c++) {
        let x = 0, y = 0, z = 0;
        for (let q = 0; q < 4; q++) { const w = tc.W[c * 4 + q]; if (w === 0) continue; const o = 3 * (r * C + tc.I[c * 4 + q]); x += L[o] * w; y += L[o + 1] * w; z += L[o + 2] * w; }
        const o = 3 * (r * RC + c); T[o] = x; T[o + 1] = y; T[o + 2] = z;
      }
      for (let r = 0; r < RR; r++) for (let c = 0; c < RC; c++) {
        let x = 0, y = 0, z = 0;
        for (let q = 0; q < 4; q++) { const w = tr.W[r * 4 + q]; if (w === 0) continue; const o = 3 * (tr.I[r * 4 + q] * RC + c); x += T[o] * w; y += T[o + 1] * w; z += T[o + 2] * w; }
        const o = 3 * (r * RC + c); P[o] = x; P[o + 1] = y; P[o + 2] = z;
      }
    }
    // 2) normals, 3) folds along the normal + normals again
    this.normals(P, N);
    if (this.fold) {
      const ph = this.ph, fa = this.fa;
      for (let v = 0; v < RC * RR; v++) { const h = Math.sin(ph[v]) * fa[v]; P[3 * v] += N[3 * v] * h; P[3 * v + 1] += N[3 * v + 1] * h; P[3 * v + 2] += N[3 * v + 2] * h; }
      this.normals(P, N);
    }
    // 4) thickness band
    if (this.edge) {
      const e = this.edge;
      for (let s = 0; s < this.band.length; s++) {
        const st = this.band[s]; let v = this.bandV[s];
        for (let q = 0; q < st.length; q++) {
          const a = 3 * st[q][1], b = 3 * st[q][2];
          const nx = N[a], ny = N[a + 1], nz = N[a + 2];
          // outward in the sheet plane: (edge - inner neighbour) minus its normal component
          let ox = P[a] - P[b], oy = P[a + 1] - P[b + 1], oz = P[a + 2] - P[b + 2];
          const dn = ox * nx + oy * ny + oz * nz; ox -= nx * dn; oy -= ny * dn; oz -= nz * dn;
          const ol = Math.sqrt(ox * ox + oy * oy + oz * oz) || 1; ox /= ol; oy /= ol; oz /= ol;
          const px = P[a] + ox * e * 0.35, py = P[a + 1] + oy * e * 0.35, pz = P[a + 2] + oz * e * 0.35;
          const o = 3 * v;
          P[o] = px + nx * e; P[o + 1] = py + ny * e; P[o + 2] = pz + nz * e;
          P[o + 3] = px - nx * e; P[o + 4] = py - ny * e; P[o + 5] = pz - nz * e;
          N[o] = ox; N[o + 1] = oy; N[o + 2] = oz; N[o + 3] = ox; N[o + 4] = oy; N[o + 5] = oz;
          v += 2;
        }
      }
    }
    this.pos.needsUpdate = true; this.nor.needsUpdate = true;
  }
  normals(P, N) {
    const RC = this.RC, RR = this.RR, sg = this.flip ? -1 : 1;
    for (let r = 0; r < RR; r++) for (let c = 0; c < RC; c++) {
      const v = r * RC + c;
      const l = 3 * (r * RC + Math.max(0, c - 1)), ri = 3 * (r * RC + Math.min(RC - 1, c + 1));
      const u = 3 * (Math.max(0, r - 1) * RC + c), d = 3 * (Math.min(RR - 1, r + 1) * RC + c);
      const ax = P[ri] - P[l], ay = P[ri + 1] - P[l + 1], az = P[ri + 2] - P[l + 2];
      const bx = P[d] - P[u], by = P[d + 1] - P[u + 1], bz = P[d + 2] - P[u + 2];
      // across × down → outward (away from the back for a cape hanging behind)
      let nx = ay * bz - az * by, ny = az * bx - ax * bz, nz = ax * by - ay * bx;
      const nl = Math.sqrt(nx * nx + ny * ny + nz * nz);
      if (nl > 1e-12) { nx /= nl; ny /= nl; nz /= nl; } else { nx = 0; ny = 0; nz = -1; }
      N[3 * v] = nx * sg; N[3 * v + 1] = ny * sg; N[3 * v + 2] = nz * sg;
    }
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
// Hair shader (medium/high): per-vertex flow tangent `hairT` (xyz, w = strength) → two shifted Kajiya-Kay style highlight
// lobes from the key (first directional) light, plus fine strand striation along the uv. Low quality: vertex colours only.
const HAIR_VS_PARS = 'attribute vec4 hairT;\nvarying vec4 vHairT;\nvarying vec2 vHairUv;\n';
const HAIR_VS = 'vHairUv = uv;\nvHairT = vec4( normalMatrix * hairT.xyz, hairT.w );\n';
const HAIR_FS_PARS = 'varying vec4 vHairT;\nvarying vec2 vHairUv;\nuniform vec4 hairSpec;\n';
const HAIR_FS_COLOR = `
	{
		float hStr = 0.5 + 0.5 * sin( ( vHairUv.x + sin( vHairUv.y * 19.0 + vHairUv.x * 3.1 ) * 0.07 ) * 6.2831853 );
		float hFine = 0.5 + 0.5 * sin( ( vHairUv.x * 2.7 + vHairUv.y * 0.6 ) * 6.2831853 );
		diffuseColor.rgb *= mix( 1.0, 0.8 + 0.2 * hStr + 0.08 * hFine, hairSpec.z * clamp( vHairT.w, 0.0, 1.0 ) * ( 1.0 - 0.6 * smoothstep( 0.8, 1.0, vHairUv.y ) ) );
	}
`;
const HAIR_FS_SPEC = `
	{
		reflectedLight.directSpecular *= hairSpec.w; reflectedLight.indirectSpecular *= hairSpec.w;
		vec3 hT = vHairT.xyz; float hLen = length( hT );
		if ( hLen > 1e-6 && vHairT.w > 0.001 ) {
			hT /= hLen;
			vec3 hV = normalize( vViewPosition );
			#if NUM_DIR_LIGHTS > 0
				vec3 hL = directionalLights[ 0 ].direction; vec3 hC = directionalLights[ 0 ].color;
			#else
				vec3 hL = normalize( vec3( 0.3, 0.9, 0.35 ) ); vec3 hC = vec3( 1.0 );
			#endif
			float hJ = sin( vHairUv.x * 12.566 + vHairUv.y * 9.0 ) * 0.05;
			vec3 hH = normalize( hL + hV );
			vec3 hT1 = normalize( hT + normal * ( 0.08 + hJ ) );
			vec3 hT2 = normalize( hT - normal * ( 0.2 - hJ ) );
			float hD1 = dot( hT1, hH ), hD2 = dot( hT2, hH );
			float hS1 = pow( clamp( 1.0 - hD1 * hD1, 0.0, 1.0 ), 70.0 );
			float hS2 = pow( clamp( 1.0 - hD2 * hD2, 0.0, 1.0 ), 18.0 );
			float hW = clamp( dot( normal, hL ) * 0.55 + 0.45, 0.0, 1.0 ) * clamp( vHairT.w, 0.0, 1.0 );
			reflectedLight.directSpecular += hC * hW * ( hS1 * hairSpec.x + hS2 * hairSpec.y * min( diffuseColor.rgb * 2.2 + 0.08, vec3( 1.0 ) ) );
		}
	}
`;
function hairMaterial(rig, style, q = 'high') {
  const m = new THREE.MeshStandardMaterial({ color: 0xffffff, vertexColors: true, roughness: style === 'tendrils' ? 0.38 : style === 'afro' ? 0.9 : style === 'mane' ? 0.74 : 0.66, metalness: 0.0, side: THREE.DoubleSide });
  m.envMapIntensity = style === 'tendrils' ? 0.6 : q === 'low' ? 0.18 : 0.25;
  m.name = 'hair_' + style;
  m.userData.rigOwned = true; m.userData.secondary = true;
  if (q !== 'low') {
    const sp = style === 'tendrils' ? [0.34, 0.2, 0.15] : style === 'afro' ? [0.035, 0.05, 0.35] : style === 'mohawk' ? [0.14, 0.1, 0.7] : style === 'mane' ? [0.1, 0.1, 1] : [0.15, 0.11, 1];
    // w: share of the standard (white, plastic-looking) specular kept; the anisotropic lobes carry the sheen
    const U = { hairSpec: { value: new THREE.Vector4(sp[0], sp[1], sp[2], style === 'tendrils' ? 0.8 : 0.35) } };
    m.userData.hairUniforms = U;
    m.onBeforeCompile = (sh) => {
      Object.assign(sh.uniforms, U);
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\n' + HAIR_VS_PARS).replace('#include <uv_vertex>', '#include <uv_vertex>\n' + HAIR_VS);
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\n' + HAIR_FS_PARS)
        .replace('#include <color_fragment>', '#include <color_fragment>\n' + HAIR_FS_COLOR)
        .replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\n' + HAIR_FS_SPEC);
    };
    m.customProgramCacheKey = () => 'nlHair2';
  }
  return m;
}
// Cloth shader patch (on a rig-owned clone): folds as a uv-driven normal ripple (derivative tangent frame, medium/high),
// fold-valley darkening, vertex-colour AO, and a darker lining on the inner (back) face.
const CLOTH_VS_PARS = 'varying vec2 vClothUv;\n';
const CLOTH_FS_PARS = 'varying vec2 vClothUv;\nuniform vec3 clothLining;\nuniform vec3 clothFold;\n';
const CLOTH_FS = (lo) => `
	{
		${lo ? '' : `float cU = vClothUv.x, cV = 1.0 - vClothUv.y;
		float cPh = cU * clothFold.y * 6.2831853 + sin( cV * 3.7 + cU * 8.0 ) * 0.9 + sin( cU * 21.0 + cV * 2.0 ) * 0.3;
		float cA = clothFold.x * ( 0.3 + 0.7 * smoothstep( 0.0, 0.7, cV ) );
		vec3 cQ0 = dFdx( - vViewPosition ), cQ1 = dFdy( - vViewPosition );
		vec2 cS0 = dFdx( vClothUv ), cS1 = dFdy( vClothUv );
		vec3 cQ1p = cross( cQ1, normal ), cQ0p = cross( normal, cQ0 );
		vec3 cTu = cQ1p * cS0.x + cQ0p * cS1.x;
		float cTl = length( cTu );
		if ( cTl > 1e-12 ) normal = normalize( normal - ( cTu / cTl ) * cos( cPh ) * cA );
		diffuseColor.rgb *= 1.0 - clothFold.z * cA * ( 0.5 - 0.5 * sin( cPh ) );`}
		if ( ! gl_FrontFacing ) diffuseColor.rgb *= clothLining;
	}
`;
const _protoOBC = THREE.Material.prototype.onBeforeCompile, _protoKey = THREE.Material.prototype.customProgramCacheKey;
/** Make a cloth material from a source (shared) material or a colour: own clone + fabric patch. Additive/transparent → as is. */
function clothMaterial(rig, src, q, o = {}) {
  if (!src || !src.isMeshStandardMaterial || src.transparent || src.blending !== THREE.NormalBlending) return { m: src, own: false };
  let m;
  try { m = src.clone(); } catch (e) { return { m: src, own: false }; }
  if (m.userData) { delete m.userData.globalCached; delete m.userData.cacheKey; m.userData.rigOwned = true; m.userData.secondary = true; }
  m.name = (src.name || 'cloth') + '_sec';
  m.side = o.doubleSided === false ? THREE.FrontSide : THREE.DoubleSide;
  m.vertexColors = true;
  const lin = new THREE.Color(0.58, 0.56, 0.6);
  if (o.lining) { try { const lc = new THREE.Color(o.lining), bc = src.color || new THREE.Color(1, 1, 1); lin.setRGB(clamp(lc.r / Math.max(0.03, bc.r), 0.2, 3), clamp(lc.g / Math.max(0.03, bc.g), 0.2, 3), clamp(lc.b / Math.max(0.03, bc.b), 0.2, 3)); } catch (e) { /* keep default */ } }
  const lo = q === 'low';
  const U = { clothLining: { value: lin }, clothFold: { value: new THREE.Vector3(fin(o.foldAmp, q === 'high' ? 0.28 : 0.55), fin(o.foldN, q === 'high' ? 9 : 4.5), 0.75) } };
  m.userData.clothUniforms = U;
  const prev = src.onBeforeCompile !== _protoOBC ? src.onBeforeCompile : null;
  const prevKey = src.customProgramCacheKey !== _protoKey ? src.customProgramCacheKey : null;
  m.onBeforeCompile = function (sh, r) {
    if (prev) prev.call(this, sh, r);
    Object.assign(sh.uniforms, U);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\n' + CLOTH_VS_PARS).replace('#include <uv_vertex>', '#include <uv_vertex>\nvClothUv = uv;\n');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\n' + CLOTH_FS_PARS).replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n' + CLOTH_FS(lo));
  };
  m.customProgramCacheKey = function () { return (prevKey ? prevKey.call(this) : '') + '|nlCloth1' + (lo ? 'lo' : ''); };
  return { m, own: true };
}
const shadowsOn = () => !!globalThis.__NL_SHADOWS;

// ---------------------------------------------------------------- static hair geometry helpers (head-bone space)
function withColors(g, base, sheen, fn, hl = 1) {
  const p = g.attributes.position, n = g.attributes.normal, c = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) {
    const s = fn(p.getX(i), p.getY(i), p.getZ(i), n.getX(i), n.getY(i), n.getZ(i), i), h = s.h * 0.45 * hl;
    c[3 * i] = base.r * s.b + sheen.r * h; c[3 * i + 1] = base.g * s.b + sheen.g * h; c[3 * i + 2] = base.b * s.b + sheen.b * h;
  }
  g.setAttribute('color', new THREE.BufferAttribute(c, 3));
  return g;
}
/** hairT for primitive pieces: flow = away from the crown, projected on the surface (w = strength) */
function withFlow(g, hc, hr, k = 0.3) {
  const p = g.attributes.position, n = g.attributes.normal, t = new Float32Array(p.count * 4);
  for (let i = 0; i < p.count; i++) {
    let fx = p.getX(i), fy = p.getY(i) - (hc + hr * 1.1), fz = p.getZ(i) + hr * 0.3;
    const nx = n.getX(i), ny = n.getY(i), nz = n.getZ(i), dn = fx * nx + fy * ny + fz * nz;
    fx -= nx * dn; fy -= ny * dn; fz -= nz * dn;
    const l = Math.hypot(fx, fy, fz) || 1;
    t[4 * i] = fx / l; t[4 * i + 1] = fy / l; t[4 * i + 2] = fz / l; t[4 * i + 3] = k;
  }
  g.setAttribute('hairT', new THREE.BufferAttribute(t, 4));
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

// ---------------------------------------------------------------- head surface (hairline-accurate scalp)
// Mirror of humanoid.js headShape (sculpted head; unit direction → position in head-radius units, centre at origin).
// When humanoid provides its own (rig.headShape or rig.dims.headShape, same signature) that one wins, so the hair keeps
// hugging the real head when the body module reshapes it.
const HEADP = {
  athletic: { jaw: 1, chin: 0.06, cheek: 0.035, brow: 0.035 }, slim: { jaw: 0.92, chin: 0.05, cheek: 0.04, brow: 0.025 },
  heavy: { jaw: 1.15, chin: 0.05, cheek: 0.03, brow: 0.035 }, brute: { jaw: 1.25, chin: 0.08, cheek: 0.04, brow: 0.06 },
  giant: { jaw: 1.15, chin: 0.07, cheek: 0.035, brow: 0.05 }, cosmic: { jaw: 0.9, chin: 0.04, cheek: 0.05, brow: 0.02 },
  beast: { jaw: 1.3, chin: 0.09, cheek: 0.05, brow: 0.09 }, robot: { jaw: 1, chin: 0, cheek: 0, brow: 0 },
};
function headShapeLocal(x, y, z, P) {
  let X = x * 0.9, Y = y * 1.04, Z = z * 0.98;
  if (z < 0) { Z *= 1 + 0.07 * -z; Y += 0.04 * -z * Math.max(0, y); }
  const low = sstep(0.05, -0.9, y), front = Math.max(0, z);
  X *= 1 - low * (0.3 - 0.14 * (P.jaw - 1)) * (0.55 + 0.45 * front);
  if (z > 0) Z += P.chin * sstep(-0.35, -0.95, y) * z * (1 - Math.min(1, Math.abs(x)));
  if (y < -0.5 && z < 0.3) Y *= 1 - 0.16 * sstep(0.3, -0.7, z) * sstep(-0.5, -1, y);
  if (z > 0.55) Z -= 0.07 * ((z - 0.55) / 0.45) * (1 - Math.min(1, Math.abs(x))) * (1 - low * 0.5);
  const g = (cx, cy, cz, wx, wy, wz, h) => h * Math.exp(-(((x - cx) / wx) ** 2 + ((y - cy) / wy) ** 2 + ((z - cz) / wz) ** 2));
  let k = 1;
  for (const sx of [1, -1]) {
    k += g(sx * 0.6, -0.12, 0.78, 0.26, 0.2, 0.3, P.cheek);
    k += g(sx * 0.36, 0.05, 0.93, 0.17, 0.14, 0.2, -0.045);
    k += g(sx * 0.92, 0.22, 0.32, 0.25, 0.3, 0.3, -0.025);
  }
  k += g(0, 0.24, 0.97, 0.55, 0.11, 0.25, P.brow);
  k += g(0, -0.6, 0.85, 0.35, 0.2, 0.3, P.chin * 0.4);
  return [X * k, Y * k, Z * k];
}
const n3 = (v) => { const l = Math.hypot(v[0], v[1], v[2]) || 1; return [v[0] / l, v[1] / l, v[2] / l]; };
const cross3 = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const dot3 = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const sub3 = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const madd3 = (a, b, s) => [a[0] + b[0] * s, a[1] + b[1] * s, a[2] + b[2] * s];
/** direction from yaw (0 = face/+z, +π/2 = +x side) and elevation (rad above the head's equator) */
const dirYE = (yaw, el) => [Math.cos(el) * Math.sin(yaw), Math.sin(el), Math.cos(el) * Math.cos(yaw)];
function slerp3(a, b, t) {
  const d = clamp(dot3(a, b), -1, 1), th = Math.acos(d);
  if (th < 1e-4) return n3([lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)]);
  const s = Math.sin(th), wa = Math.sin((1 - t) * th) / s, wb = Math.sin(t * th) / s;
  return [a[0] * wa + b[0] * wb, a[1] * wa + b[1] * wb, a[2] * wa + b[2] * wb];
}
// hairline elevation by |yaw|: forehead → temple recess → sideburn (in front of the ear) → over the ear → nape
const HL = [[0, 0.6], [0.42, 0.57], [0.82, 0.42], [1.1, 0.24], [1.28, 0.0], [1.4, 0.04], [1.6, 0.27], [1.88, 0.24], [2.18, 0.0], [2.6, -0.36], [Math.PI, -0.5]];
function hairlineEl(yaw, lift = 0) {
  const a = Math.abs(Math.atan2(Math.sin(yaw), Math.cos(yaw)));
  for (let i = 1; i < HL.length; i++) if (a <= HL[i][0]) { const [a0, e0] = HL[i - 1], [a1, e1] = HL[i]; return lerp(e0, e1, sstep(0, 1, (a - a0) / (a1 - a0))) + lift; }
  return HL[HL.length - 1][1] + lift;
}
function headSurface(rig) {
  const { hr, hc } = headDims(rig);
  const D = rig && rig.dims;
  const ext = (rig && typeof rig.headShape === 'function' && rig.headShape) || (D && typeof D.headShape === 'function' && D.headShape) || null;
  const P = HEADP[rig && rig.body] || HEADP.athletic;
  const raw = (d) => {
    let s = null;
    if (ext) { try { s = ext(d[0], d[1], d[2]); if (!s || !Number.isFinite(s[0]) || !Number.isFinite(s[1]) || !Number.isFinite(s[2])) s = null; } catch (e) { s = null; } }
    if (!s) s = headShapeLocal(d[0], d[1], d[2], P);
    return [s[0] * hr, hc + s[1] * hr, s[2] * hr];
  };
  /** surface point toward direction d, offset along the surface normal by off (head radii) → { p, n } (head-bone space) */
  const at = (d, off = 0) => {
    d = n3(d);
    const p0 = raw(d);
    const e1 = n3(cross3(Math.abs(d[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0], d)), e2 = cross3(d, e1);
    const p1 = raw(n3(madd3(d, e1, 0.02))), p2 = raw(n3(madd3(d, e2, 0.02)));
    let n = n3(cross3(sub3(p1, p0), sub3(p2, p0)));
    if (dot3(n, d) < 0.2) n = d; // degenerate → radial
    return { p: madd3(p0, n, off * hr), n };
  };
  return { hr, hc, at };
}
/** per-style scalp thickness (head radii): rim (at the hairline, slightly into the skin), feathered up to pad (+top/back) */
function padFnOf(cfg) {
  return (d) => {
    const yaw = Math.atan2(d[0], d[2]), el = Math.asin(clamp(d[1], -1, 1));
    const h = hairlineEl(yaw, cfg.lift || 0), t = (el - h) / Math.max(0.25, Math.PI / 2 - h), tc = clamp(t, 0, 1);
    const f = sstep(0, cfg.feather, t);
    return cfg.rim + (cfg.pad * (1 + (cfg.top || 0) * tc * tc + (cfg.back || 0) * Math.max(0, -d[2]) * (1 - tc)) - cfg.rim) * f;
  };
}
const SHELL = {
  short: { pad: 0.07, rim: -0.012, feather: 0.3, top: 0.5, back: 0.15 },
  long: { pad: 0.065, rim: -0.012, feather: 0.28, top: 0.35, back: 0.5 },
  ponytail: { pad: 0.045, rim: -0.012, feather: 0.22, top: 0.25, back: 0 },
  braid: { pad: 0.045, rim: -0.012, feather: 0.22, top: 0.25, back: 0 },
  bun: { pad: 0.045, rim: -0.012, feather: 0.22, top: 0.2, back: 0 },
  spiky: { pad: 0.05, rim: -0.012, feather: 0.25, top: 0.3, back: 0.1 },
  mane: { pad: 0.09, rim: -0.012, feather: 0.35, top: 0.4, back: 0.5 },
  tendrils: { pad: 0.05, rim: -0.012, feather: 0.25, top: 0.2, back: 0.1, lift: 0.1 },
  mohawk: { pad: 0.012, rim: -0.006, feather: 0.12, top: 0, back: 0 },
  afro: { pad: 0.05, rim: -0.012, feather: 0.22, top: 0.2, back: 0.1 },
};
/**
 * Scalp shell from the hairline up to the crown on the real head surface (no gap, no ledge at the hairline). Attributes:
 * position/normal/uv/color/hairT (flow toward the hairline). uv.x carries `stripes` strand stripes around the head.
 */
function shellGeo(SF, cfg, padFn, q, base, sheen, opt = {}) {
  const W = opt.cols || (q === 'low' ? 12 : q === 'medium' ? 14 : 24), R = opt.rows || (q === 'low' ? 4 : q === 'medium' ? 5 : 9);
  const C1 = W + 1, nv = C1 * R + 1, pole = C1 * R;
  const pos = new Float32Array(nv * 3), nor = new Float32Array(nv * 3), uv = new Float32Array(nv * 2), col = new Float32Array(nv * 3), ht = new Float32Array(nv * 4);
  const tA = new Float32Array(nv), hd = [];
  for (let j = 0; j < R; j++) for (let c = 0; c < C1; c++) {
    const yaw = Math.PI + ((c % W) / W) * TAU, h = hairlineEl(yaw, cfg.lift || 0), t = j / R;
    const d = dirYE(yaw, h + (Math.PI / 2 - h) * Math.pow(t, 0.85));
    const { p, n } = SF.at(d, j === 0 ? cfg.rim : padFn(d));
    const v = j * C1 + c; pos.set(p, 3 * v); hd[v] = n; tA[v] = t;
    uv[2 * v] = (c / W) * (opt.stripes ?? 44); uv[2 * v + 1] = t;
  }
  { const d = [0, 1, -0.05], { p, n } = SF.at(d, padFn(n3(d))); pos.set(p, 3 * pole); hd[pole] = n; tA[pole] = 1; uv[2 * pole] = 0; uv[2 * pole + 1] = 1; }
  const P = (v) => [pos[3 * v], pos[3 * v + 1], pos[3 * v + 2]];
  const at = (j, c) => (j >= R ? pole : j * C1 + ((c + W) % W));
  const hl = q === 'low' ? 1 : 0.35, dark = opt.dark ?? 1;
  for (let v = 0; v < nv; v++) {
    let n = hd[v];
    if (v !== pole) {
      const j = Math.floor(v / C1), c = v % C1;
      const a = sub3(P(at(j, c + 1)), P(at(j, c - 1))), b = sub3(P(at(Math.min(R, j + 1), c)), P(at(Math.max(0, j - 1), c)));
      const nn = n3(cross3(a, b));
      if (dot3(nn, n) > 0.1) n = nn;
      const fl = n3(sub3(P(at(Math.max(0, j - 1), c)), P(at(Math.min(R, j + 1), c)))); // toward the hairline
      ht[4 * v] = fl[0]; ht[4 * v + 1] = fl[1]; ht[4 * v + 2] = fl[2]; ht[4 * v + 3] = opt.aniso ?? 1;
    }
    nor.set(n, 3 * v);
    const t = tA[v], cc = v === pole ? 0 : v % C1;
    const b = (0.78 + 0.22 * sstep(0, 0.28, t)) * (0.93 + 0.1 * hash(cc * 7.31 + 3)) * (0.86 + 0.14 * sstep(-0.5, 0.5, n[1])) * dark;
    const hh = Math.exp(-Math.pow((n[1] - 0.6) / 0.17, 2)) * (0.6 + 0.4 * sstep(-0.6, 0.4, n[2])) * dark * hl;
    col[3 * v] = base.r * b + sheen.r * hh * 0.45; col[3 * v + 1] = base.g * b + sheen.g * hh * 0.45; col[3 * v + 2] = base.b * b + sheen.b * hh * 0.45;
  }
  const idx = [];
  for (let j = 0; j < R; j++) for (let c = 0; c < W; c++) {
    const a = j * C1 + c, b = a + 1;
    if (j < R - 1) { const d = a + C1, e = d + 1; idx.push(a, b, d, b, e, d); }
    else idx.push(a, b, pole);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.setAttribute('hairT', new THREE.BufferAttribute(ht, 4));
  g.setIndex(idx);
  return g;
}
/**
 * One hair clump ("card" with thickness): a flattened half tube (or full tube for spikes/fins) along pts. refs = per-point
 * reference for the depth axis (the scalp normal: clumps lie flat on the head). prof(u) → width/depth multiplier.
 */
function clumpGeo(pts, refs, o, base, sheen, hl) {
  const n = pts.length, k = Math.max(2, o.k | 0), rv = k + 1, nv = n * rv, full = !!o.full;
  const pos = new Float32Array(nv * 3), nor = new Float32Array(nv * 3), uv = new Float32Array(nv * 2), col = new Float32Array(nv * 3), ht = new Float32Array(nv * 4);
  const tint = o.tint ?? 1, uvx = o.uvx ?? 3, an = o.aniso ?? 1, prof = o.prof || ((u) => lerp(1, o.tip ?? 0.25, Math.pow(u, 1.2)) * (u < 0.15 ? lerp(0.7, 1, u / 0.15) : 1));
  let W = null;
  for (let i = 0; i < n; i++) {
    const u = n > 1 ? i / (n - 1) : 0;
    const T = n3(sub3(pts[Math.min(n - 1, i + 1)], pts[Math.max(0, i - 1)]));
    const r = refs[i] || refs[0];
    let D = sub3(r, [T[0] * dot3(r, T), T[1] * dot3(r, T), T[2] * dot3(r, T)]);
    if (Math.hypot(D[0], D[1], D[2]) < 1e-5) D = W ? cross3(T, W) : n3(cross3(T, Math.abs(T[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0]));
    D = n3(D); W = n3(cross3(D, T));
    const sc = prof(u), rw = o.w * sc, rd = o.d * sc, c = pts[i];
    for (let a = 0; a < rv; a++) {
      const ang = full ? (a / k) * TAU : (a / k) * Math.PI, ca = Math.cos(ang), sa = Math.sin(ang), v = i * rv + a;
      pos[3 * v] = c[0] + W[0] * ca * rw + D[0] * sa * rd; pos[3 * v + 1] = c[1] + W[1] * ca * rw + D[1] * sa * rd; pos[3 * v + 2] = c[2] + W[2] * ca * rw + D[2] * sa * rd;
      const nn = n3([W[0] * ca * rd + D[0] * sa * rw, W[1] * ca * rd + D[1] * sa * rw, W[2] * ca * rd + D[2] * sa * rw]);
      nor.set(nn, 3 * v);
      uv[2 * v] = (a / k) * uvx; uv[2 * v + 1] = u;
      ht[4 * v] = T[0]; ht[4 * v + 1] = T[1]; ht[4 * v + 2] = T[2]; ht[4 * v + 3] = an;
      const s = o.shade ? o.shade(u, ang) : { b: lerp(0.7, 1, sstep(0, 0.3, u)) * (1 + 0.07 * u), h: Math.exp(-Math.pow((u - 0.4) / 0.16, 2)) * 0.8 };
      const side = full ? 1 : 0.72 + 0.28 * sa;
      const b = s.b * tint * side, h = s.h * hl * 0.45 * (full ? 1 : sa);
      col[3 * v] = base.r * b + sheen.r * h; col[3 * v + 1] = base.g * b + sheen.g * h; col[3 * v + 2] = base.b * b + sheen.b * h;
    }
  }
  const idx = [];
  for (let i = 0; i < n - 1; i++) for (let a = 0; a < k; a++) {
    const p0 = i * rv + a, p1 = p0 + 1, p2 = p0 + rv, p3 = p2 + 1;
    idx.push(p0, p1, p2, p1, p3, p2);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.setAttribute('hairT', new THREE.BufferAttribute(ht, 4));
  g.setIndex(idx);
  return g;
}
/** path over the scalp from direction d0 to d1 (great circle), centre offset = scalp pad + rel (head radii) */
function scalpPath(SF, padFn, d0, d1, n, o = {}) {
  const pts = [], refs = [];
  d0 = n3(d0); d1 = n3(d1);
  for (let i = 0; i < n; i++) {
    const t = n > 1 ? i / (n - 1) : 0, te = o.ease ? Math.pow(t, o.ease) : t;
    let d = slerp3(d0, d1, te);
    if (o.sway) d = n3(madd3(d, o.sway, Math.sin(Math.PI * t)));
    const rel = lerp(o.r0 ?? -0.02, o.r1 ?? -0.02, t) + (o.lift || 0) * Math.pow(Math.sin(Math.PI * Math.min(1, t * (o.liftK || 1))), 0.8);
    const { p, n: nn } = SF.at(d, padFn(d) + rel);
    pts.push(p); refs.push(nn);
  }
  if (o.ext > 0 && n > 1) { // continue past the end: along the last tangent, bending toward extDir
    const m = Math.max(1, o.extN || 2), seg = o.ext * SF.hr / m;
    let dir = n3(sub3(pts[n - 1], pts[n - 2]));
    for (let e = 1; e <= m; e++) {
      dir = n3(madd3(dir, o.extDir || [0, -1, 0], o.extBend ?? 0.45));
      pts.push(madd3(pts[pts.length - 1], dir, seg)); refs.push(refs[refs.length - 1]);
    }
  }
  return { pts, refs };
}
/** a lock that stands off the head: root on the scalp, direction blends from the scalp normal to dirEnd */
function spikePath(SF, padFn, d, dirEnd, len, n, o = {}) {
  const { p, n: nn } = SF.at(d, padFn(n3(d)) + (o.r0 ?? -0.04));
  const pts = [p], refs = [o.ref || nn], seg = (len * SF.hr) / (n - 1), de = n3(dirEnd);
  let q = p;
  for (let i = 1; i < n; i++) {
    const v = n3([lerp(nn[0], de[0], Math.pow(i / (n - 1), o.bend ?? 0.7)), lerp(nn[1], de[1], Math.pow(i / (n - 1), o.bend ?? 0.7)), lerp(nn[2], de[2], Math.pow(i / (n - 1), o.bend ?? 0.7))]);
    q = madd3(q, v, seg); pts.push(q); refs.push(o.ref || nn);
  }
  return { pts, refs };
}

/** Afro volume: a sphere-ish shell of curl clusters around the crown; anything that would cover the face is pulled onto
 * the scalp at the hairline (so the face stays clear and the edge sits on the skin, no gap). */
function afroGeo(SF, pad, hc, H, q, base, sheen, hl) {
  let g = new THREE.IcosahedronGeometry(1, q === 'high' ? 5 : q === 'medium' ? 3 : 2); // 720 / 320 / 180 tris
  g.deleteAttribute('normal'); g.deleteAttribute('uv'); g = mergeVertices(g);
  const p = g.attributes.position, C = [0, hc + H * 0.42, -H * 0.32], Sx = H * 1.46, Sy = H * 1.24, Sz = H * 1.38;
  const curl = (x, y, z) => { // bumpy "cauliflower" curl clusters at two scales
    const a = Math.abs(Math.sin(x * 9.1 + 1.3) * Math.sin(y * 8.3 + 0.7) * Math.sin(z * 8.9 + 2.1)) * 1.3;
    const b = Math.abs(Math.sin(x * 17.3 + 0.4) * Math.sin(y * 15.7 + 1.9) * Math.sin(z * 16.1 + 0.2));
    return 0.06 * Math.sqrt(a) + 0.035 * Math.sqrt(b) + 0.05 * Math.sin(x * 3.1 + 0.5) * Math.sin(y * 2.7) * Math.sin(z * 2.9 + 1.1);
  };
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = 1 + curl(x, y, z) - 0.06;
    let px = C[0] + x * Sx * k, py = C[1] + y * Sy * k, pz = C[2] + z * Sz * k;
    // face/neck clearance: below the hairline + margin → onto the scalp
    let dx = px, dy = py - hc, dz = pz; const dl = Math.hypot(dx, dy, dz) || 1; dx /= dl; dy /= dl; dz /= dl;
    const yaw = Math.atan2(dx, dz), el = Math.asin(clamp(dy, -1, 1)), h = hairlineEl(yaw);
    const w = sstep(h + 0.42, h - 0.02, el) * (Math.cos(yaw) > -0.2 ? 1 : sstep(-0.9, -0.2, Math.cos(yaw)));
    if (w > 0) { // slide down to the hairline (never onto the face): below it everything collapses onto the rim line
      const dd = dirYE(yaw, Math.max(el, h - 0.01));
      const t = SF.at(dd, pad(dd) + 0.015 + 0.2 * sstep(h - 0.02, h + 0.42, el)).p;
      px = lerp(px, t[0], w); py = lerp(py, t[1], w); pz = lerp(pz, t[2], w);
    }
    p.setXYZ(i, px, py, pz);
  }
  g.computeVertexNormals();
  g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(p.count * 2), 2));
  withColors(g, base, sheen, (x, y, z, nx, ny, nz, i) => {
    const c = curl((x - C[0]) / Sx, (y - C[1]) / Sy, (z - C[2]) / Sz); // curl crests lighter, valleys darker (fake AO)
    return { b: (0.6 + 0.34 * sstep(-0.5, 0.7, ny) + 2.4 * (c - 0.04)) * (0.94 + 0.12 * hash(i)), h: Math.exp(-Math.pow((ny - 0.6) / 0.25, 2)) * 0.4 };
  }, hl);
  return withFlow(g, hc, H, 0.25);
}

// ---------------------------------------------------------------- hair
/** lock width profile: narrower at the root, holds its width, then a pointed (not blunt) tip */
const lockProf = (tip = 0.2, hold = 0.68) => (u) => (u < 0.12 ? lerp(0.72, 1, u / 0.12) : 1) * (u < hold ? 1 - 0.14 * u : lerp(1 - 0.14 * hold, tip, Math.pow((u - hold) / (1 - hold), 0.8)));
/**
 * Build the hair for a style on rig.bones.head. Returns a THREE.Group (head-bone child) or null when there is no head.
 * Layers: a scalp shell on the real head surface (hairline feathered into the skin) + flattened strand clumps that follow
 * the scalp (static, merged: one draw call) + dynamic locks for long / ponytail / braid / mane / tendrils (static on low).
 * Hair shader (medium/high): anisotropic highlights along the strand flow + strand striation (see hairMaterial).
 * Tri budget per hair (athletic, measured): low ≤ ~460, medium ≤ ~1240, high ≤ ~3600 (tests: 1500 / 4000 / 6500).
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
  const mat = hairMaterial(rig, style, q);
  const SC = scalpModel(hr, hc);           // collider-matched model (dynamic lock rest shapes)
  const SF = headSurface(rig);              // real head surface (shell, clumps)
  const cfg = SHELL[style] || SHELL.short, pad = padFnOf(cfg);
  const hl = q === 'low' ? 1 : 0.35;       // baked highlight (the shader adds the view-dependent one)
  const statics = [];
  const addRaw = (g, shade = capShade(), aniso = 0.3) => statics.push(withFlow(withColors(normalizeGeo(g), base, sheen, shade, hl), hc, hr, aniso));
  const pick = (h, m, l) => (q === 'high' ? h : q === 'medium' ? m : l);
  const NP = pick(6, 5, 4), KH = pick(4, 2, 2);
  const radial = QC.radial;
  const locks = []; // { pts, w, d, taper, side, stiffness, drag, rings, off?, prof?, tint, radial? }
  const H = hr;
  const pushHead = (p, padd) => SC.pushOut(p, padd);
  const clump = (path, o) => statics.push(clumpGeo(path.pts, path.refs, { k: KH, ...o, w: o.w * H, d: o.d * H }, base, sheen, hl));
  const tintOf = (i) => 0.86 + 0.2 * hash(i * 3.71 + 1.3);
  const shell = (o = {}) => statics.push(shellGeo(SF, cfg, pad, q, base, sheen, o));
  /** pulled-back look: clumps from the hairline converge on a tie point */
  const pulledBack = (tie, N, o = {}) => {
    for (let i = 0; i < N; i++) {
      const f = N > 1 ? i / (N - 1) : 0.5, yaw = lerp(-2.45, 2.45, f) + 0.06 * (hash(i) - 0.5);
      const d0 = dirYE(yaw, hairlineEl(yaw) + 0.05), d1 = slerp3(tie, d0, 0.1 + 0.06 * hash(i + 9));
      clump(scalpPath(SF, pad, d0, d1, NP, { r0: -0.03, r1: o.r1 ?? 0.0, lift: 0.025 }), { w: 0.4, d: 0.075, tip: 0.45, tint: tintOf(i), prof: (u) => lerp(0.75, 1, sstep(0, 0.2, u)) * lerp(1, 0.5, u) });
    }
  };

  switch (style) {
    case 'short': {
      shell();
      const NF = pick(8, 6, 4), NS = pick(3, 2, 1), NB = pick(5, 4, 3), NC = pick(3, 2, 0);
      for (let i = 0; i < NF; i++) { // top/front: swept forward and to one side, with volume
        const f = (i + 0.5) / NF, yaw = lerp(-0.9, 0.9, f);
        const d0 = n3([Math.sin(yaw) * 0.45, 1, -0.3]), d1 = dirYE(yaw + 0.28, hairlineEl(yaw + 0.28) + 0.04);
        clump(scalpPath(SF, pad, d0, d1, NP, { r0: -0.03, r1: -0.01, lift: 0.07 + 0.03 * hash(i) }), { w: 0.36, d: 0.09, tip: 0.3, tint: tintOf(i) });
      }
      for (const sx of [1, -1]) for (let k = 0; k < NS; k++) { // sides: down and back, tight above the ears
        const ye = sx * (1.2 + 0.32 * k);
        const d0 = dirYE(sx * (0.95 + 0.4 * k), 1.05), d1 = dirYE(ye + sx * 0.22, hairlineEl(ye + sx * 0.22) + 0.04);
        clump(scalpPath(SF, pad, d0, d1, NP, { r0: -0.03, r1: -0.02, lift: 0.03 }), { w: 0.34, d: 0.07, tip: 0.35, tint: tintOf(k + (sx > 0 ? 20 : 30)) });
      }
      for (let i = 0; i < NB; i++) { // back: crown → nape
        const f = NB > 1 ? i / (NB - 1) : 0.5, yaw = Math.PI + lerp(-0.95, 0.95, f);
        clump(scalpPath(SF, pad, dirYE(Math.PI + lerp(-0.5, 0.5, f), 1.18), dirYE(yaw, hairlineEl(yaw) + 0.05), NP, { r0: -0.03, r1: -0.02, lift: 0.04 }), { w: 0.4, d: 0.08, tip: 0.35, tint: tintOf(i + 40) });
      }
      for (let i = 0; i < NC; i++) { // crown whorl
        const a = Math.PI + 2.1 * i;
        clump(scalpPath(SF, pad, [0, 1, -0.35], dirYE(a, 0.95), Math.max(3, NP - 2), { r0: -0.02, r1: -0.01, lift: 0.03 }), { w: 0.3, d: 0.07, tip: 0.35, tint: tintOf(i + 50) });
      }
      break;
    }
    case 'spiky': {
      shell();
      const N = pick(18, 11, 6), ns = pick(4, 3, 3);
      for (let i = 0; i < N; i++) {
        const f = (i + 0.5) / N;
        const yaw = i * 2.39996;
        let el = 0.35 + 1.0 * Math.sqrt(1 - f);
        const fy = Math.atan2(Math.sin(yaw), Math.cos(yaw));
        if (Math.abs(fy) < 0.8 && el < 0.75) el = 0.75 + 0.08 * (i % 3);
        el = Math.max(el, hairlineEl(yaw) + 0.18);
        const d = dirYE(yaw, el), nrm = SF.at(d).n;
        const frontS = Math.abs(fy) < 0.9;
        const de = frontS ? [nrm[0] * 0.6, nrm[1] * 0.6 + 0.55, nrm[2] * 0.6 + 0.3] : [nrm[0] * 0.75, nrm[1] * 0.75 + 0.45, nrm[2] * 0.75 - 0.4];
        const len = 0.5 + 0.28 * hash(i * 3.3) + 0.12 * (1 - f);
        const sp = spikePath(SF, pad, d, de, len, ns, { r0: -0.05, bend: 0.6 });
        clump(sp, { full: true, k: pick(5, 4, 3), w: 0.2 + 0.05 * hash(i), d: 0.12, tint: tintOf(i), uvx: 2,
          prof: (u) => lerp(1, 0.03, Math.pow(u, 0.9)) * (u < 0.12 ? lerp(0.8, 1, u / 0.12) : 1),
          shade: (u) => ({ b: lerp(0.68, 1.06, sstep(0, 0.55, u)), h: Math.exp(-Math.pow((u - 0.45) / 0.2, 2)) * 0.8 }) });
      }
      break;
    }
    case 'mohawk': {
      shell({ dark: 0.5, aniso: 0.15, stripes: 90 }); // shaved sides (stubble)
      const N = pick(12, 8, 5), ns = pick(4, 3, 3);
      for (let i = 0; i < N; i++) {
        const s = N > 1 ? i / (N - 1) : 0.5, th = lerp(0.62, 2.8, s);
        const d = [0.02 * (i % 2 ? 1 : -1), Math.sin(th), Math.cos(th)], nrm = SF.at(d).n;
        const len = 0.45 + 0.55 * Math.pow(Math.sin(Math.PI * s), 0.7);
        const sp = spikePath(SF, pad, d, [0, nrm[1] + 0.35, nrm[2] - 0.6], len, ns, { r0: -0.02, ref: [1, 0, 0], bend: 0.8 });
        clump(sp, { full: true, k: pick(6, 4, 3), w: 0.26, d: 0.07, tint: tintOf(i) * 1.05, uvx: 3,
          prof: (u) => lerp(1, 0.05, Math.pow(u, 1.3)), shade: (u) => ({ b: lerp(0.7, 1.08, sstep(0, 0.5, u)), h: Math.exp(-Math.pow((u - 0.5) / 0.2, 2)) * 0.8 }) });
      }
      break;
    }
    case 'afro': {
      shell(q === 'high' ? { aniso: 0.3 } : q === 'medium' ? { aniso: 0.3, rows: 3 } : { aniso: 0.3, rows: 3, cols: 8 });
      // one big rounded volume of tight curls (multi-octave bumps) that hugs the forehead/temples at the hairline
      statics.push(afroGeo(SF, pad, hc, H, q, base, sheen, hl));
      break;
    }
    case 'bun': {
      shell();
      const tie = dirYE(Math.PI, 0.74);
      pulledBack(tie, pick(12, 6, 4));
      const { p: bc, n: nrm } = SF.at(tie, pad(tie) + 0.3);
      const tq = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), new THREE.Vector3().fromArray(nrm));
      // the bun: a coiled lock (spiral of 2.2 turns around the bun axis, wound inward/outward) over a small core
      const Nn = new THREE.Vector3().fromArray(nrm), Ax = new THREE.Vector3().crossVectors(Nn, new THREE.Vector3(1, 0, 0)).normalize(), Ay = new THREE.Vector3().crossVectors(Nn, Ax);
      const turns = 2.2, ncoil = pick(22, 14, 9), coil = [], cref = [];
      for (let i = 0; i < ncoil; i++) {
        const t = i / (ncoil - 1), a = t * turns * TAU, r = H * lerp(0.34, 0.12, t), hgt = H * lerp(-0.12, 0.18, t);
        coil.push([bc[0] + (Ax.x * Math.cos(a) + Ay.x * Math.sin(a)) * r + Nn.x * hgt, bc[1] + (Ax.y * Math.cos(a) + Ay.y * Math.sin(a)) * r + Nn.y * hgt, bc[2] + (Ax.z * Math.cos(a) + Ay.z * Math.sin(a)) * r + Nn.z * hgt]);
        cref.push(n3([Ax.x * Math.cos(a) + Ay.x * Math.sin(a) + Nn.x * 0.6, Ax.y * Math.cos(a) + Ay.y * Math.sin(a) + Nn.y * 0.6, Ax.z * Math.cos(a) + Ay.z * Math.sin(a) + Nn.z * 0.6]));
      }
      statics.push(clumpGeo(coil, cref, { full: true, k: pick(6, 4, 3), w: H * 0.17, d: H * 0.13, uvx: 3, prof: (u) => lerp(1, 0.55, u), shade: (u) => ({ b: 0.86 + 0.18 * u, h: 0.5 }) }, base, sheen, hl));
      if (q === 'high') addRaw(placed(sphGeo(q, 12, 9), SF.at(tie, pad(tie) + 0.22).p, [H * 0.3, H * 0.27, H * 0.3], null, new THREE.Quaternion().setFromUnitVectors(UP, Nn)), capShade(0.8), 0.6);
      addRaw(placed(new THREE.TorusGeometry(1, 0.22, pick(6, 3, 3), pick(16, 8, 8)), SF.at(tie, pad(tie) + 0.06).p, [H * 0.3, H * 0.3, H * 0.3], null, tq), capShade(0.5), 0);
      if (q === 'high') for (let i = 0; i < 2; i++) { // pins
        const tq2 = tq.clone().multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(0.5 + i * 0.6, i * 1.3, 0)));
        addRaw(placed(new THREE.CylinderGeometry(H * 0.018, H * 0.018, H * 0.9, 5, 1), madd3(bc, nrm, H * 0.05), [1, 1, 1], null, tq2.multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(Math.PI / 2, 0, 0)))), () => ({ b: 0.35, h: 0.6 }), 0);
      }
      break;
    }
    case 'long': {
      shell();
      const NPt = pick(7, 4, 3), NBg = pick(4, 1, 1);
      for (const sx of [1, -1]) {
        for (let i = 0; i < NPt; i++) { // centre part → down the sides, over the tops of the ears
          const f = NPt > 1 ? i / (NPt - 1) : 0.5, th = lerp(0.95, 2.35, f);
          const d0 = n3([sx * 0.05, Math.sin(th), Math.cos(th)]);
          const ye = sx * lerp(1.25, 2.55, f), de = dirYE(ye, lerp(0.08, -0.25, f));
          clump(scalpPath(SF, pad, d0, de, NP, { r0: -0.03, r1: lerp(0.12, 0.06, f), lift: 0.05, ease: 0.9 }), { w: 0.42, d: 0.085, tip: 0.6, tint: tintOf(i + (sx > 0 ? 0 : 17)), prof: (u) => lerp(0.7, 1, sstep(0, 0.2, u)) * lerp(1, 0.7, u) });
        }
        for (let k = 0; k < NBg; k++) { // curtain bangs onto the forehead/temples
          const d0 = n3([sx * 0.05, Math.sin(0.92 + 0.12 * k), Math.cos(0.92 + 0.12 * k)]);
          const de = dirYE(sx * lerp(0.42, 0.85, NBg > 1 ? k / (NBg - 1) : 0.5), 0.34 - 0.08 * k);
          clump(scalpPath(SF, pad, d0, de, NP, { r0: -0.02, r1: 0.06, lift: 0.07 }), { w: 0.3, d: 0.07, tip: 0.2, tint: tintOf(k + 60) });
        }
      }
      // dynamic locks: outer layer + darker inner layer (volume) around the back half
      const NO = pick(10, 5, 4), NI = pick(6, 2, 2), n = q === 'high' ? 7 : q === 'medium' ? 6 : 5;
      for (let L = 0; L < 2; L++) {
        const N = L ? NI : NO;
        for (let i = 0; i < N; i++) {
          const f = N > 1 ? i / (N - 1) : 0.5, span = L ? 1.6 : 2.05, yaw = Math.PI + lerp(-span, span, f), side = Math.abs(f - 0.5) * 2;
          const el = L ? lerp(-0.15, 0.05, side) : lerp(0.18, 0.32, side);
          const d = dirYE(yaw, el), sp = SF.at(d, pad(d) + (L ? -0.02 : 0.02)), nrm = sp.n;
          const len = H * (L ? lerp(3.4, 2.8, side) : lerp(4.0, 2.9, side * side)) * (0.9 + 0.2 * hash(i + L * 13));
          const d0 = [nrm[0] * 0.9, -0.5, nrm[2] * 0.9], d1 = [nrm[0] * 0.12, -1, nrm[2] * 0.12 - 0.05];
          locks.push({ pts: lockPoints(sp.p, d0, d1, len, n, { push: pushHead, pad: H * (L ? 0.05 : 0.1) }), w: H * (L ? 0.46 : 0.42) * (q === 'medium' ? 1.15 : 1), d: H * 0.09, prof: lockProf(0.2), radial: pick(4, 2, 3), half: q === 'medium', rings: q === 'medium' ? 6 : 0,
            side: [Math.cos(yaw), 0, -Math.sin(yaw)], stiffness: 0.36, drag: 0.04, tint: L ? 0.74 : 0.9 + 0.16 * hash(i + 7) });
        }
      }
      break;
    }
    case 'ponytail': {
      shell();
      const tie = dirYE(Math.PI, 0.44);
      pulledBack(tie, pick(14, 6, 5));
      const tp = SF.at(tie, pad(tie) + 0.06), nrm = tp.n;
      const tq = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), new THREE.Vector3().fromArray(nrm));
      addRaw(placed(new THREE.TorusGeometry(1, 0.32, pick(6, 3, 3), pick(14, 8, 8)), tp.p, [H * 0.2, H * 0.2, H * 0.2], null, tq), capShade(0.5), 0);
      const n = q === 'high' ? 8 : q === 'medium' ? 6 : 5;
      const root = SF.at(tie, pad(tie) + 0.1).p;
      const pts = lockPoints(root, [0, 0.15, -1], [0, -1, -0.18], H * 3.8, n, { push: pushHead, pad: H * 0.12, bendPow: 0.6 });
      const prof = (u) => (u < 0.18 ? lerp(0.62, 1.15, u / 0.18) : lerp(1.15, 0.22, Math.pow((u - 0.18) / 0.82, 0.9)));
      if (q === 'high') {
        for (let k = 0; k < 3; k++) locks.push({ pts, shared: k > 0, w: H * 0.24, d: H * 0.2, prof, side: [1, 0, 0], stiffness: 0.3, drag: 0.035,
          off: { amp: (u) => H * 0.11 * (1 - 0.6 * u), turns: 0.18, phase: k * TAU / 3 }, tint: 0.92 + 0.08 * k });
      } else locks.push({ pts, w: H * 0.36, d: H * 0.28, prof, side: [1, 0, 0], stiffness: 0.3, drag: 0.035 });
      break;
    }
    case 'braid': {
      shell();
      const tie = dirYE(Math.PI, -0.3);
      pulledBack(tie, pick(12, 5, 4), { r1: 0.04 });
      const root = SF.at(tie, pad(tie) + 0.04).p;
      const n = q === 'high' ? 9 : q === 'medium' ? 7 : 5;
      const pts = lockPoints(root, [0, -0.6, -0.8], [0, -1, -0.1], H * 4.4, n, { push: pushHead, pad: H * 0.12 });
      const rings = q === 'high' ? 30 : q === 'medium' ? 10 : 14, br = pick(0, 3, 0);
      const amp = (u) => (u > 0.84 ? 0 : H * 0.085 * (1 - 0.35 * u));
      for (let k = 0; k < 3; k++) locks.push({ pts, shared: k > 0, w: H * 0.12, d: H * 0.12, prof: (u) => (u > 0.84 ? 0.5 : 1 - 0.3 * u), side: [1, 0, 0], radial: br || undefined,
        stiffness: 0.33, drag: 0.035, rings, u1: 0.86, off: { amp, turns: 3.6, phase: k * TAU / 3 }, tint: 0.95 + 0.05 * k });
      locks.push({ pts, shared: true, w: H * 0.16, d: H * 0.16, u0: 0.8, u1: 1, rings: q === 'low' ? 5 : q === 'medium' ? 6 : 8, side: [1, 0, 0], radial: br || undefined,
        prof: (u) => (u < 0.3 ? 0.72 : u < 0.45 ? 1.05 : lerp(1.15, 0.3, (u - 0.45) / 0.55)), shade: (u, a) => (u < 0.42 && u > 0.25 ? { b: 0.45, h: 0.1 } : hairShade(u, a)), aniso: 0.5 });
      break;
    }
    case 'mane': {
      shell();
      const NR = pick(16, 7, 6);
      for (let i = 0; i < NR; i++) { // crown → outward-flicking clumps all around
        const f = (i + 0.5) / NR, yaw = Math.PI + lerp(-2.5, 2.5, f);
        const d0 = n3([Math.sin(yaw) * 0.3, 1, -0.25 + Math.cos(yaw) * 0.25]), d1 = dirYE(yaw, hairlineEl(yaw) + 0.12);
        clump(scalpPath(SF, pad, d0, d1, NP, { r0: -0.03, r1: 0.04, lift: 0.12, ext: 0.3, extN: pick(2, 1, 1), extDir: [Math.sin(yaw) * 0.35, -0.8, Math.cos(yaw) * 0.35 - 0.3], extBend: 0.55 }),
          { w: 0.46, d: 0.1, tip: 0.18, tint: tintOf(i) });
      }
      const N = q === 'high' ? 18 : q === 'medium' ? 7 : 8;
      const n = q === 'high' ? 5 : 4;
      const rows = [0.62, 0.2, -0.25];
      for (let i = 0; i < N; i++) {
        const row = rows[i % 3], span = row < 0 ? 2.25 : 2.35;
        const f = (i + 0.5) / N;
        const yaw = Math.PI + lerp(-span, span, (f * 7.0) % 1);
        const d = dirYE(yaw, row), sp = SF.at(d, pad(d)), nrm = sp.n;
        const len = H * (row > 0.5 ? 2.0 : row > 0 ? 2.6 : 2.4) * (0.88 + 0.24 * hash(i));
        // out and back first (volume), then down the back/shoulders: a swept mane, not a ring of tentacles
        const d0 = [nrm[0] * 0.7, 0.08 - 0.1 * Math.max(0, nrm[1]), nrm[2] * 0.7 - 0.35], d1 = [nrm[0] * 0.35, -1, nrm[2] * 0.35 - 0.3];
        locks.push({ pts: lockPoints(sp.p, d0, d1, len, n, { push: pushHead, pad: H * 0.12 }), w: H * 0.5, d: H * 0.1, prof: lockProf(0.15, 0.55), radial: pick(4, 2, 3), half: q === 'medium', rings: q === 'medium' ? 6 : 0,
          side: [Math.cos(yaw), 0, -Math.sin(yaw)], stiffness: 0.5, drag: 0.06, tint: 0.84 + 0.22 * hash(i + 3) });
      }
      break;
    }
    case 'tendrils': {
      shell({ aniso: 0.6 });
      const N = q === 'high' ? 6 : q === 'medium' ? 5 : 4;
      const n = q === 'high' ? 7 : 5;
      for (let i = 0; i < N; i++) {
        const f = N > 1 ? i / (N - 1) : 0.5, yaw = Math.PI + lerp(-1.25, 1.25, f), pitch = 0.35 + 0.35 * Math.sin(f * Math.PI);
        const d = dirYE(yaw, pitch), sp = SF.at(d, pad(d) - 0.03), nrm = sp.n;
        const side = [Math.cos(yaw), 0, -Math.sin(yaw)];
        const len = H * (3.0 + 1.4 * Math.sin(f * Math.PI)) * (0.92 + 0.16 * hash(i));
        locks.push({ pts: lockPoints(sp.p, [nrm[0], nrm[1] + 0.3, nrm[2] - 0.4], [nrm[0] * 0.3, -1, nrm[2] * 0.3 - 0.35], len, n, { push: pushHead, pad: H * 0.2, axis: side, curl: 0.5 * (i % 2 ? 1 : -1) }),
          w: H * 0.22, d: H * 0.2, taper: 0.12, side, radial: pick(0, 4, 0) || undefined, stiffness: 0.4, drag: 0.04, wave: { amp: H * 0.55, speed: 1.2 + 0.2 * i, phase: i * 1.7 }, aniso: 0.8,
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
    descs.push({ sim, radial: L.radial ?? radial, half: !!L.half, rings: L.rings ? Math.max(4, Math.round(L.rings * (q === 'low' ? 0.6 : 1))) : Math.max(4, Math.round((L.pts.length * 2 - 1) * QC.rings * 1.1)),
      u0: L.u0, u1: L.u1, rw: (u) => L.w * prof(u), rd: (u) => L.d * prof(u), side: L.side || [1, 0, 0], off: L.off || null, shade: L.shade || null, tint: L.tint ?? 1, aniso: L.aniso ?? 1 });
  }
  let view = null;
  if (descs.length) {
    view = new TubeView(descs, base, { center: [0, hc, -H * 0.3], boundRadius: maxLen * 1.1 + H * 2, hairT: true, uvScale: 2, hiMul: hl });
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
  const front = off[2] > 0 || opts.front === true;
  // a gentle horizontal arc along the whole length (edges come around the body a little): fabric, not a board
  const arc = fin(opts.arc, isChest && !front ? 0.05 * Math.min(1.5, width / 0.44) : 0) * (front ? -1 : 1);
  const n = cols * rows, rest = new Float32Array(3 * n), pinned = [];
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
    const i = r * cols + c, xn = cols > 1 ? (c / (cols - 1)) * 2 - 1 : 0, v = r / (rows - 1);
    rest[3 * i] = off[0] + xn * width * 0.5 * (1 + flare * v);
    rest[3 * i + 1] = off[1] - v * length;
    rest[3 * i + 2] = off[2] + wrap * xn * xn * (1 - v) * (1 - v) - 0.07 * Math.sin(v * Math.PI * 0.5) * Math.min(1, length) + arc * xn * xn * sstep(0, 0.35, v) * (1 - 0.4 * v);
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
  // render: high = 2× up-sampled grid with geometric folds + a thickness band at the sides/hem; medium/low = sim grid
  // (folds come from the shader). Size-relative fold amplitude / band thickness (bone units).
  const hi = q === 'high' && opts.detail !== false;
  const sz = Math.min(width, length);
  const view = new ClothView(sim, cols, rows, {
    center: off, boundRadius: Math.hypot(width * (1 + flare), length) * 1.2 + 0.1, flip: front,
    up: hi ? 2 : 1, fold: hi && width > 0.12 ? { amp: fin(opts.foldAmp, 0.03) * Math.min(1.6, sz / 0.44), n: fin(opts.folds, 4.5) * Math.min(1.5, Math.max(0.5, width / 0.44)), phase: 0.6 } : null,
    edge: hi && width > 0.08 ? fin(opts.thickness, 0.0085) * Math.min(1.5, Math.max(0.5, sz / 0.44)) : 0,
  });
  let m = opts.material, own = false;
  if (!(m && m.isMaterial)) {
    const color = opts.color || (rig && rig.colors && rig.colors.primary) || '#7a2230';
    const kind = typeof m === 'string' && MAT.MAT_KINDS?.[m] ? m : 'fabric';
    if (m === 'holo') { m = ownMat(rig, color, { additive: true, opacity: 0.35, side: 'double' }); }
    else m = ownMat(rig, color, { kind, side: 'double' });
    m.side = opts.doubleSided === false ? THREE.FrontSide : THREE.DoubleSide;
    own = true;
  }
  if (opts.fabric !== false) {
    const cm = clothMaterial(rig, m, q, { lining: opts.lining, doubleSided: opts.doubleSided, foldAmp: opts.shaderFold, foldN: opts.shaderFolds });
    if (cm.own) { if (own) m.dispose(); m = cm.m; own = true; }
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
