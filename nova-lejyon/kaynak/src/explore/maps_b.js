// src/explore/maps_b.js — Keşif haritaları B (owner: maps-b)
//   'istasyon' : Ufuk-9 Uzay İstasyonu (≈236×227 m) — merkez halka, gözlem güvertesi (gezegen manzarası), hangar (özgün gemiler),
//                Sıfır-G kubbesi (düşük yerçekimi, gravityAt), hava kilitleri + dış gövde iskeleleri, laboratuvar, yaşam ve enerji modülleri.
//   'gemi_ic'  : Göksavar dev gemisinin içi (≈208×240 m) — köprü (warp manzarası), makine dairesi (animasyonlu reaktör), kargo bölmeleri,
//                cephanelik, mürettebat kamaraları, revir, atölye, bakım tünelleri.
// build(quality) → { scene, colliders:[{min,max}], heightAt(x,z), gravityAt(x,z), regionAt(x,z), spawn, spawnYaw, pois, bounds, zones,
//                    landmarks, farHint, update(dt, t, focus?), collectPoi(id, opts?), dispose() }
// Static geometry is merged per material (vertex colours) and per chunk, so a whole map costs ~40-110 draw calls.
// update(dt, t, focus): focus (optional Vector3 | {pos} | {x,z}) = player position → automatic doors open, NPCs turn to the player.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

const PI = Math.PI;
const WT = 0.8;   // visual wall thickness
const CT = 1.4;   // collider wall thickness (centred on the wall line)

function rng(seed) {
  let a = seed >>> 0;
  return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
}
function normQ(q) {
  const v = q ?? globalThis.__NL_QUALITY ?? 'high';
  if (v === 'ultra') return 'high';
  return (v === 'low' || v === 'medium' || v === 'high') ? v : 'high';
}
const _sc = new THREE.Color();
function shade(hex, amt) { _sc.set(hex); _sc.multiplyScalar(1 + amt); _sc.r = Math.min(1, _sc.r); _sc.g = Math.min(1, _sc.g); _sc.b = Math.min(1, _sc.b); return _sc.getHex(); }

// ---------------------------------------------------------------------------------------------------------------------
// Procedural textures (DataTexture: works in Node and browser)
// Material maps are generated from a height field H (0..1), an albedo field A (0..1) and a roughness field Rg (0..1):
//   map (sRGB grey, tinted by vertex colours), normalMap (from H, Sobel) and roughnessMap (green channel).
function hash2(x, y, s) { let h = (x * 374761393 + y * 668265263 + s * 2147483647) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); h ^= h >>> 16; return (h >>> 0) / 4294967296; }
const _nt = new Map();
function noiseTable(per, s) { const k = per * 1024 + s; let t = _nt.get(k); if (!t) { t = new Float32Array(per * per); for (let y = 0; y < per; y++) for (let x = 0; x < per; x++) t[y * per + x] = hash2(x, y, s); _nt.set(k, t); } return t; }
function vnoise(x, y, s, per) { // tileable value noise (integer period per)
  per = Math.max(1, Math.round(per));
  const t = noiseTable(per, s), xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi, u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy);
  const x0 = ((xi % per) + per) % per, y0 = ((yi % per) + per) % per, x1 = (x0 + 1) % per, y1 = (y0 + 1) % per;
  const a = t[y0 * per + x0], b = t[y0 * per + x1], c = t[y1 * per + x0], d = t[y1 * per + x1];
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
const FBN = [0, 2, 4 / 3, 8 / 7, 16 / 15, 32 / 31];
function fbm2(x, y, s, per, oct = 4) { let f = 0, amp = 0.5, p = per; for (let o = 0; o < oct; o++) { f += amp * vnoise(x, y, s + o * 17, p); x *= 2; y *= 2; p *= 2; amp *= 0.5; } return f * FBN[oct]; }
// generated pixel data is cached per (kind, size); each build wraps it in fresh textures (they are disposed with the map)
const _texData = new Map();
function cachedData(key, fn) { let d = _texData.get(key); if (!d) { d = fn(); _texData.set(key, d); } return d; }
function dataTex(d, S, srgb, rep = true) {
  const t = new THREE.DataTexture(d, S, S, THREE.RGBAFormat);
  if (rep) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true;
  return t;
}
function bakeMaps(S, H, A, Rg, strength) {
  const map = new Uint8Array(S * S * 4), nrm = new Uint8Array(S * S * 4), rgh = new Uint8Array(S * S * 4);
  const at = (x, y) => H[((y + S) % S) * S + ((x + S) % S)];
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const i = y * S + x, k = i * 4;
    const dx = (at(x + 1, y - 1) + 2 * at(x + 1, y) + at(x + 1, y + 1)) - (at(x - 1, y - 1) + 2 * at(x - 1, y) + at(x - 1, y + 1));
    const dy = (at(x - 1, y + 1) + 2 * at(x, y + 1) + at(x + 1, y + 1)) - (at(x - 1, y - 1) + 2 * at(x, y - 1) + at(x + 1, y - 1));
    let nx = -dx * strength, ny = -dy * strength, nz = 1; const l = Math.hypot(nx, ny, nz); nx /= l; ny /= l; nz /= l;
    // DataTexture row 0 is v=0 (bottom), so +y in the array is +v: green channel = +v slope
    nrm[k] = Math.round((nx * 0.5 + 0.5) * 255); nrm[k + 1] = Math.round((ny * 0.5 + 0.5) * 255); nrm[k + 2] = Math.round((nz * 0.5 + 0.5) * 255); nrm[k + 3] = 255;
    const a = Math.max(0, Math.min(255, Math.round(A[i] * 255))); map[k] = map[k + 1] = map[k + 2] = a; map[k + 3] = 255;
    const r = Math.max(0, Math.min(255, Math.round(Rg[i] * 255))); rgh[k] = rgh[k + 1] = rgh[k + 2] = r; rgh[k + 3] = 255;
  }
  return { S, map, nrm, rgh };
}
function mapsFrom(D) { return { map: dataTex(D.map, D.S, true), normalMap: dataTex(D.nrm, D.S, false), roughnessMap: dataTex(D.rgh, D.S, false) }; }
const smooth01 = (e0, e1, x) => { const t = Math.max(0, Math.min(1, (x - e0) / (e1 - e0))); return t * t * (3 - 2 * t); };
// Deck plates: one texture tile = 4 m × 4 m (2×2 plates of 2 m), bevelled seams, bolts, one tread plate, scuffs and grime.
function floorMaps(S) {
  const H = new Float32Array(S * S), A = new Float32Array(S * S), Rg = new Float32Array(S * S), q = S / 256;
  const hb = S / 2 / q, bolts = [7, 7, hb - 8, 7, 7, hb - 8, hb - 8, hb - 8];
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const i = y * S + x, px = x % (S / 2), py = y % (S / 2), half = S / 2, qx = x < half ? 0 : 1, qy = y < half ? 0 : 1;
    const ex = Math.min(px, half - 1 - px), ey = Math.min(py, half - 1 - py), e = Math.min(ex, ey) / q;
    let h = 0.55 + 0.45 * smooth01(1, 4.5, e), a = 0.80, rg = 0.58;
    if (e < 1.6) { a = 0.30; rg = 0.92; }
    else if (e < 4.5) a = 0.66 + 0.04 * e;
    const n = fbm2(x / (24 * q), y / (24 * q), 3, S / (24 * q), 4), n2 = fbm2(x / (5 * q), y / (5 * q), 9, S / (5 * q), 3);
    a *= 0.9 + 0.16 * n + 0.05 * (n2 - 0.5); rg += 0.12 * (n - 0.5);
    // inner inset line + corner bolts
    const ix = Math.min(ex, ey) / q;
    if (Math.abs(ix - 11) < 0.9) { h -= 0.18; a *= 0.84; }
    for (let bi = 0; bi < 8; bi += 2) {
      const d = Math.hypot(px / q - bolts[bi], py / q - bolts[bi + 1]); if (d >= 2.6) continue;
      if (d < 2.6) { h += 0.25 * smooth01(2.6, 1.2, d); a = d < 1.0 ? 0.55 : a * 1.08; rg = 0.35; }
    }
    if (qx === 0 && qy === 1 && ix > 14) { // diamond tread plate
      const u = (px / q) / 6, v = (py / q) / 6, fu = u - Math.floor(u) - 0.5, fv = v - Math.floor(v) - 0.5;
      const dia = ((Math.floor(u) + Math.floor(v)) & 1) ? Math.abs(fu * 0.9 + fv * 0.4) : Math.abs(fu * 0.4 - fv * 0.9);
      if (dia < 0.12) { h += 0.12; a *= 1.06; rg -= 0.12; }
    } else if (qx === 1 && qy === 0 && ix > 14 && ix < 34 && (px / q) > 20 && (px / q) < half / q - 20) { // vent slots
      const sl = (py / q) % 5; if (ix > 16 && ix < 32 && sl < 2.2) { h -= 0.35; a *= 0.35; rg = 0.95; }
    }
    // scuffs (walk wear): long faint streaks, smoother + lighter
    const sc = fbm2(x / (40 * q), y / (3 * q), 21, S / (40 * q), 3);
    if (sc > 0.62) { a *= 1.08; rg -= 0.18 * (sc - 0.62) / 0.38; }
    H[i] = h; A[i] = Math.min(1, a); Rg[i] = Math.max(0.2, Math.min(1, rg));
  }
  return bakeMaps(S, H, A, Rg, 2.2);
}
// Hull / wall plating: tile = 4 m × 4 m; 2 m wide panels, horizontal seams, inset sub-panels, vents, rivet rows, streaky grime.
function hullMaps(S) {
  const H = new Float32Array(S * S), A = new Float32Array(S * S), Rg = new Float32Array(S * S), q = S / 256;
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const i = y * S + x, X = x / q, Y = y / q;
    const px = X % 128, ex = Math.min(px, 128 - px);
    const rows = [0, 96, 160, 256], ri = Y < 96 ? 0 : Y < 160 ? 1 : 2, ey = Math.min(Y - rows[ri], rows[ri + 1] - Y), e = Math.min(ex, ey);
    let h = 0.5 + 0.5 * smooth01(0.8, 3.5, e), a = 0.82, rg = 0.42;
    if (e < 1.2) { a = 0.28; rg = 0.9; }
    const n = fbm2(x / (30 * q), y / (30 * q), 5, S / (30 * q), 4);
    const streak = fbm2(x / (3 * q), y / (60 * q), 13, S / (3 * q), 3);
    a *= 0.9 + 0.12 * n - 0.1 * Math.max(0, streak - 0.55); rg += 0.15 * (n - 0.5) + 0.1 * Math.max(0, streak - 0.55);
    const inX = ex > 12, inY = ey > 10;
    if (ri === 1 && inX && inY) { // middle band: inset panel with a slotted vent on every other panel
      const d = Math.min(ex - 12, ey - 10);
      h -= 0.22 * smooth01(0, 2, d); a *= 0.93;
      if (Math.floor(X / 128) % 2 === 0 && d > 6 && ex > 30) { const sl = (Y - rows[1]) % 6; if (sl < 2.6) { h -= 0.4; a *= 0.32; rg = 0.95; } }
    } else if (ri === 2 && inX && ey > 16) { // tall panel: raised plate
      const d = Math.min(ex - 12, ey - 16);
      h += 0.12 * smooth01(0, 2.5, d);
      if (d > 2.5 && d < 4) a *= 0.9;
    } else if (ri === 0 && inX && inY) { // kick plate: horizontal ribs
      if (((Y - 10) % 14) < 2.2 && ey > 12) { h += 0.15; rg -= 0.1; }
    }
    // rivet rows along vertical seams
    if (ex > 3.5 && ex < 7.5) { const ry = Y % 16; const d = Math.hypot(ex - 5.5, ry - 8); if (d < 1.6) { h += 0.3 * smooth01(1.6, 0.6, d); a *= 1.1; rg = 0.3; } }
    H[i] = h; A[i] = Math.min(1, a); Rg[i] = Math.max(0.18, Math.min(1, rg));
  }
  return bakeMaps(S, H, A, Rg, 2.0);
}
// Fine grain for matte surfaces (rubber, fabric, painted composite) — tile 2 m.
function matteMaps(S) {
  const H = new Float32Array(S * S), A = new Float32Array(S * S), Rg = new Float32Array(S * S);
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const i = y * S + x, n = fbm2(x / 3, y / 3, 31, S / 3, 3), m = fbm2(x / 20, y / 20, 37, S / 20, 3);
    H[i] = n * 0.6 + m * 0.4; A[i] = 0.86 + 0.1 * m + 0.04 * (n - 0.5); Rg[i] = 0.8 + 0.15 * (m - 0.5);
  }
  return bakeMaps(S, H, A, Rg, 0.9);
}
// Floor grating: tile = 1.2 m; square cells with dark voids beneath and a frame bar every tile.
function grateMaps(S) {
  const H = new Float32Array(S * S), A = new Float32Array(S * S), Rg = new Float32Array(S * S), cells = 10, c = S / cells;
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const i = y * S + x, fx = x % c, fy = y % c, bar = Math.min(fx, c - fx, fy, c - fy);
    const frame = Math.min(x, S - 1 - x, y, S - 1 - y);
    let h, a, rg;
    if (frame < 3) { h = 1; a = 0.75; rg = 0.4; }
    else if (bar < 1.6) { h = 0.85 + 0.1 * smooth01(0, 1.6, 1.6 - bar); a = 0.8; rg = 0.38; }
    else { const d = Math.min(1, (bar - 1.6) / 2.5); h = 0.1; a = 0.06 + 0.05 * (1 - d); rg = 0.95; }
    A[i] = a * (0.92 + 0.08 * hash2(x, y, 3)); H[i] = h; Rg[i] = rg;
  }
  return bakeMaps(S, H, A, Rg, 3.0);
}
// Holographic UI panel (additive): frame, header, line graphs, bars, text rows, radar ring, scanlines. White → tinted per vertex.
function holoTexture(S) {
  const d = new Uint8Array(S * S * 4), q = S / 256;
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const X = x / q, Y = 255 - y / q; let v = 0.06;
    const e = Math.min(X, 255 - X, Y, 255 - Y);
    if (e < 2.5) v = 0.95; else if (e < 6) v = 0.12;
    if (Y > 10 && Y < 30 && X > 10 && X < 246) v = Math.max(v, (X < 90 || (X > 100 && X < 140)) ? 0.75 : 0.18); // header
    if (X > 12 && X < 150 && Y > 42 && Y < 140) { // graph box
      const g1 = 92 + Math.sin(X * 0.09) * 22 + Math.sin(X * 0.31) * 8, g2 = 118 + Math.sin(X * 0.05 + 1.7) * 14;
      if (Math.abs(Y - g1) < 1.6) v = 1; else if (Math.abs(Y - g2) < 1.2) v = Math.max(v, 0.6);
      if ((X - 12) % 23 < 0.9 || (Y - 42) % 20 < 0.9) v = Math.max(v, 0.2);
    }
    if (X > 160 && X < 246 && Y > 42 && Y < 140) { const cx = X - 203, cy = Y - 91, r = Math.hypot(cx, cy); if (Math.abs(r - 40) < 1.5 || Math.abs(r - 24) < 1) v = Math.max(v, 0.8); if (r < 40 && Math.abs(Math.atan2(cy, cx) - 0.7) < 0.35) v = Math.max(v, 0.35 * (1 - r / 40) + 0.2); if (Math.abs(cx) < 0.7 || Math.abs(cy) < 0.7) v = Math.max(v, r < 40 ? 0.3 : v); }
    if (Y > 152 && Y < 245 && X > 12 && X < 120) { // bars
      const b = Math.floor((X - 12) / 12), bx = (X - 12) % 12, hgt = 20 + hash2(b, 1, 5) * 70;
      if (bx > 2 && bx < 10 && (245 - Y) < hgt) v = Math.max(v, 0.55 + 0.4 * ((245 - Y) / hgt));
    }
    if (Y > 152 && Y < 245 && X > 132 && X < 246) { // text rows
      const row = Math.floor((Y - 152) / 9), ry = (Y - 152) % 9, len = 40 + hash2(row, 2, 7) * 70;
      if (ry > 2 && ry < 6 && X - 132 < len && hash2(Math.floor((X - 132) / 5), row, 11) > 0.25) v = Math.max(v, 0.7);
    }
    v *= (y % 3 === 0) ? 0.55 : 1;
    const k = (y * S + x) * 4, c = Math.round(Math.min(1, v) * 255); d[k] = d[k + 1] = d[k + 2] = c; d[k + 3] = 255;
  }
  return d;
}
// Soft round sprite (steam / glow halos), alpha falloff.
function softTexture(S = 64) {
  const d = new Uint8Array(S * S * 4);
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const u = (x + 0.5) / S * 2 - 1, v = (y + 0.5) / S * 2 - 1, r = Math.hypot(u, v), a = Math.max(0, 1 - r);
    const k = (y * S + x) * 4; d[k] = d[k + 1] = d[k + 2] = 255; d[k + 3] = Math.round(a * a * (3 - 2 * a) * 255);
  }
  const t = new THREE.DataTexture(d, S, S, THREE.RGBAFormat); t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearFilter; t.needsUpdate = true; return t;
}
function swirlTexture() {
  const S = 64, d = new Uint8Array(S * S * 4);
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const u = (x + 0.5) / S * 2 - 1, v = (y + 0.5) / S * 2 - 1, r = Math.hypot(u, v), a = Math.atan2(v, u);
    const arm = 0.5 + 0.5 * Math.sin(a * 3 + r * 9);
    const fall = r > 1 ? 0 : Math.pow(1 - r, 0.6);
    const val = Math.max(0, Math.min(1, (0.35 + 0.65 * arm) * fall + (r < 0.25 ? (0.25 - r) * 3 : 0)));
    const i = (y * S + x) * 4; d[i] = d[i + 1] = d[i + 2] = 255; d[i + 3] = Math.round(val * 255);
  }
  const t = new THREE.DataTexture(d, S, S, THREE.RGBAFormat);
  t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearFilter; t.needsUpdate = true;
  return t;
}

// ---------------------------------------------------------------------------------------------------------------------
// Kit: merged static geometry + colliders + height/gravity regions + zones + dynamic helpers
function makeKit(quality, bounds) {
  const q = normQ(quality), lo = q === 'low', hi = q === 'high';
  const seg = lo ? 8 : hi ? 18 : 12;
  const owned = { geos: [], mats: [], texs: [] };
  const own = (x, k = 'geos') => { if (x) owned[k].push(x); return x; };
  const T = {
    box: own(new THREE.BoxGeometry(1, 1, 1)),
    cyl: own(new THREE.CylinderGeometry(0.5, 0.5, 1, seg, 1)),
    cone: own(new THREE.CylinderGeometry(0, 0.5, 1, seg, 1)),
    tube: own(new THREE.CylinderGeometry(0.5, 0.5, 1, lo ? 6 : hi ? 10 : 8, 1, true)),
    sph: own(new THREE.SphereGeometry(0.5, seg, Math.max(6, Math.round(seg * 0.7)))),
    plane: own(new THREE.PlaneGeometry(1, 1)),
    oct: own(new THREE.OctahedronGeometry(0.5, 0)),
  };
  const torusCache = new Map();
  const torusT = (ratio) => {
    // ratio quantised finely enough for big thin rings (a 0.005 step made a 26 m floor ring 0.13 m thick)
    const k = ratio < 0.02 ? Math.max(0.0006, Math.round(ratio * 5000) / 5000) : Math.round(ratio * 200) / 200;
    let g = torusCache.get(k);
    if (!g) { g = own(new THREE.TorusGeometry(1, k, lo ? 4 : 6, seg * 2)); torusCache.set(k, g); }
    return g;
  };
  const TS = lo ? 128 : 256;
  const FM = mapsFrom(cachedData('floor' + TS, () => floorMaps(TS))), HM = mapsFrom(cachedData('hull' + TS, () => hullMaps(TS))), MM = mapsFrom(cachedData('matte', () => matteMaps(128)));
  for (const o of [FM, HM, MM]) for (const k in o) own(o[k], 'texs');
  const swirlTex = own(swirlTexture(), 'texs');
  const softTex = own(softTexture(), 'texs');
  const std = (o) => own(new THREE.MeshStandardMaterial({ vertexColors: true, ...o }), 'mats');
  const basic = (o) => own(new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false, ...o }), 'mats');
  const nS = new THREE.Vector2(1, 1);
  const mats = {
    metal: std({ metalness: lo ? 0.25 : 0.55, roughness: 0.55, map: HM.map, normalMap: HM.normalMap, normalScale: nS.clone().multiplyScalar(0.9), roughnessMap: HM.roughnessMap }),
    matte: std({ metalness: 0.04, roughness: 0.92, map: MM.map, normalMap: MM.normalMap, normalScale: nS.clone().multiplyScalar(0.6), roughnessMap: MM.roughnessMap }),
    floor: std({ metalness: lo ? 0.2 : 0.45, roughness: 0.7, map: FM.map, normalMap: FM.normalMap, normalScale: nS.clone(), roughnessMap: FM.roughnessMap }),
    glow: basic({}),
    pulse: basic({}),
    flick: basic({}),
    glass: std({ metalness: 0.1, roughness: 0.04, transparent: true, opacity: 0.16, depthWrite: false, side: THREE.DoubleSide, envMapIntensity: 1.6 }),
    field: basic({ transparent: true, opacity: 0.3, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }),
  };
  // extra detail materials (not on 'low': remapped to their cheap stand-ins, so low keeps its draw-call count)
  const remap = {};
  if (lo) { remap.grate = 'floor'; remap.holo = 'glow'; }
  else {
    const GM = mapsFrom(cachedData('grate', () => grateMaps(128))); for (const k in GM) own(GM[k], 'texs');
    mats.grate = std({ metalness: 0.6, roughness: 0.5, map: GM.map, normalMap: GM.normalMap, normalScale: nS.clone().multiplyScalar(1.2), roughnessMap: GM.roughnessMap });
    mats.holo = basic({ map: own(dataTex(cachedData('holo', () => holoTexture(256)), 256, true, false), 'texs'), transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
  }

  const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _p = new THREE.Vector3(), _s = new THREE.Vector3(), _c = new THREE.Color();
  // glow intensities above 1 are soft-clipped so true emissive strips bloom a little instead of blowing out
  const glowK = (k) => (k <= 1 ? k : 1 + (k - 1) * 0.38);
  function addTo(store, tpl, mk, color, x, y, z, sx, sy, sz, o) {
    mk = remap[mk] || mk;
    const g = tpl.clone();
    if (o && o.q) _q.copy(o.q); else _q.setFromEuler(_e.set(o?.rx || 0, o?.ry || 0, o?.rz || 0, o?.order || 'XYZ'));
    _m.compose(_p.set(x, y, z), _q, _s.set(sx, sy, sz));
    const lp = g.attributes.position, nV = lp.count;
    // local template y (−0.5..0.5) before the transform, for vertical shading gradients
    let ly = null; if (o && o.ao) { ly = new Float32Array(nV); for (let i = 0; i < nV; i++) ly[i] = lp.getY(i); }
    g.applyMatrix4(_m);
    if (!g.index) { const idx = new Uint32Array(nV); for (let i = 0; i < nV; i++) idx[i] = i; g.setIndex(new THREE.BufferAttribute(idx, 1)); }
    const n = nV, col = new Float32Array(n * 3), pos = g.attributes.position;
    _c.set(color); let k = o?.inten ?? 1;
    if (mk === 'glow' || mk === 'pulse' || mk === 'flick') k = glowK(k);
    const lit = mk === 'metal' || mk === 'matte' || mk === 'floor' || mk === 'grate';
    // cheap baked AO: things standing on the floor get darker towards their base
    let minY = Infinity, maxY = -Infinity; if (lit) for (let i = 0; i < n; i++) { const yy = pos.getY(i); if (yy < minY) minY = yy; if (yy > maxY) maxY = yy; }
    const grounded = lit && mk !== 'floor' && mk !== 'grate' && minY < 0.08 && minY > -1.2 && maxY - minY > 0.35;
    for (let i = 0; i < n; i++) {
      let f = k;
      if (ly) f *= o.ao[0] + (o.ao[1] - o.ao[0]) * (ly[i] + 0.5);
      else if (grounded && pos.getY(i) < minY + 0.01) f *= 0.62;
      col[i * 3] = _c.r * f; col[i * 3 + 1] = _c.g * f; col[i * 3 + 2] = _c.b * f;
    }
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    const uv = g.attributes.uv;
    if (uv && (mk === 'floor' || mk === 'grate')) { const sc = mk === 'grate' ? 1 / 1.2 : 1 / 4; for (let i = 0; i < n; i++) uv.setXY(i, pos.getX(i) * sc, pos.getZ(i) * sc); }
    else if (uv && (mk === 'metal' || mk === 'matte')) {
      const sc = mk === 'matte' ? 1 / 2 : 1 / 4;
      if (tpl === T.box || tpl === T.plane || tpl === T.oct) { // planar by dominant normal, in metres
        const nr = g.attributes.normal;
        for (let i = 0; i < n; i++) {
          const ax = Math.abs(nr.getX(i)), ay = Math.abs(nr.getY(i)), az = Math.abs(nr.getZ(i));
          if (ay >= ax && ay >= az) uv.setXY(i, pos.getX(i) * sc, pos.getZ(i) * sc);
          else if (ax >= az) uv.setXY(i, pos.getZ(i) * sc, pos.getY(i) * sc);
          else uv.setXY(i, pos.getX(i) * sc, pos.getY(i) * sc);
        }
      } else { // curved templates: keep their own parameterisation, scaled to metres
        let su = 1, sv = 1;
        if (tpl === T.sph) { su = PI * Math.max(sx, sz); sv = PI * sy * 0.5; }
        else if (tpl.parameters && tpl.parameters.tube !== undefined) { su = 2 * PI * sx; sv = 2 * PI * tpl.parameters.tube * sx; }
        else { su = PI * Math.max(sx, sz); sv = sy; }
        if (tpl === T.tube) for (let i = 0; i < n; i++) { const u0 = uv.getX(i); uv.setXY(i, uv.getY(i) * sv * sc, u0 * su * sc); } // seams across the pipe
        else for (let i = 0; i < n; i++) uv.setXY(i, uv.getX(i) * su * sc, uv.getY(i) * sv * sc);
      }
    }
    for (const name of Object.keys(g.attributes)) if (name !== 'position' && name !== 'normal' && name !== 'uv' && name !== 'color') g.deleteAttribute(name);
    g.clearGroups();
    store(mk, x, z).push(g);
  }
  // raw quad on the floor with per-corner colour multipliers (baked contact shadow / AO strips). Uses the floor material, so the
  // world-space texture continues seamlessly; corners: [x0z0, x1z0, x1z1, x0z1]
  function quadTo(store, mk, x0, z0, x1, z1, y, color, m4) {
    mk = remap[mk] || mk; _c.set(color);
    // high: subdivided (≤1.25 m cells) so the baked floor field (grime + light pools, see atmosphere) can vary across it
    const nu = hi ? Math.max(1, Math.ceil((x1 - x0) / 1.25)) : 1, nv = hi ? Math.max(1, Math.ceil((z1 - z0) / 1.25)) : 1, nn = (nu + 1) * (nv + 1);
    const g = new THREE.BufferGeometry(), P = new Float32Array(nn * 3), C = new Float32Array(nn * 3), U = new Float32Array(nn * 2), N = new Float32Array(nn * 3), sc = mk === 'grate' ? 1 / 1.2 : 1 / 4;
    for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {
      const v = j * (nu + 1) + i, fu = i / nu, fv = j / nv, x = x0 + (x1 - x0) * fu, z = z0 + (z1 - z0) * fv;
      const m = (m4[0] * (1 - fu) + m4[1] * fu) * (1 - fv) + (m4[3] * (1 - fu) + m4[2] * fu) * fv;
      P[v * 3] = x; P[v * 3 + 1] = y; P[v * 3 + 2] = z; N[v * 3 + 1] = 1; U[v * 2] = x * sc; U[v * 2 + 1] = z * sc;
      C[v * 3] = _c.r * m; C[v * 3 + 1] = _c.g * m; C[v * 3 + 2] = _c.b * m;
    }
    const idx = new Uint32Array(nu * nv * 6); let k = 0;
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * (nu + 1) + i, b = a + 1, c = a + nu + 1, d = c + 1; idx[k++] = a; idx[k++] = c; idx[k++] = d; idx[k++] = a; idx[k++] = d; idx[k++] = b; }
    g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 3));
    g.setAttribute('uv', new THREE.BufferAttribute(U, 2)); g.setAttribute('color', new THREE.BufferAttribute(C, 3));
    g.setIndex(new THREE.BufferAttribute(idx, 1));
    store(mk, (x0 + x1) / 2, (z0 + z1) / 2).push(g);
  }
  const _up = new THREE.Vector3(0, 1, 0), _d = new THREE.Vector3(), _pq = new THREE.Quaternion();
  function shapes(store) {
    const api = {
      box(x, y, z, sx, sy, sz, mk, color, o) { addTo(store, T.box, mk, color, x, y, z, sx, sy, sz, o); return api; },
      span(x0, y0, z0, x1, y1, z1, mk, color, o) { addTo(store, T.box, mk, color, (x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2, Math.abs(x1 - x0), Math.abs(y1 - y0), Math.abs(z1 - z0), o); return api; },
      cyl(x, y, z, r, h, mk, color, o) { addTo(store, T.cyl, mk, color, x, y, z, r * 2, h, (o?.rz2 ?? r) * 2, o); return api; },
      cone(x, y, z, r, h, mk, color, o) { addTo(store, T.cone, mk, color, x, y, z, r * 2, h, r * 2, o); return api; },
      sph(x, y, z, r, mk, color, o) { addTo(store, T.sph, mk, color, x, y, z, r * 2 * (o?.sx ?? 1), r * 2 * (o?.sy ?? 1), r * 2 * (o?.sz ?? 1), o); return api; },
      oct(x, y, z, r, mk, color, o) { addTo(store, T.oct, mk, color, x, y, z, r * 2, r * 2 * (o?.sy ?? 1), r * 2, o); return api; },
      torus(x, y, z, R, tube, mk, color, o) { addTo(store, torusT(tube / R), mk, color, x, y, z, R, R, R, o); return api; },
      plane(x, y, z, w, d, mk, color, o) { addTo(store, T.plane, mk, color, x, y, z, w, d, 1, o); return api; },
      quad(x0, z0, x1, z1, y, mk, color, m4) { quadTo(store, mk, Math.min(x0, x1), Math.min(z0, z1), Math.max(x0, x1), Math.max(z0, z1), y, color, m4); return api; },
      pipe(ax, ay, az, bx, by, bz, r, mk, color, o) {
        _d.set(bx - ax, by - ay, bz - az); const len = _d.length(); if (len < 1e-4) return api;
        _pq.setFromUnitVectors(_up, _d.multiplyScalar(1 / len));
        addTo(store, o?.capped ? T.cyl : T.tube, mk, color, (ax + bx) / 2, (ay + by) / 2, (az + bz) / 2, r * 2, len, r * 2, { ...o, q: _pq });
        return api;
      },
    };
    return api;
  }

  // world buckets (chunked for frustum culling)
  const chunkN = hi ? 3 : 2; // medium uses 2×2 chunks too: it pays for the extra detail materials without more draw calls
  const bw = (bounds.maxX - bounds.minX) / chunkN, bd = (bounds.maxZ - bounds.minZ) / chunkN;
  const buckets = new Map();
  const worldStore = (mk, x, z) => {
    const cx = Math.min(chunkN - 1, Math.max(0, Math.floor((x - bounds.minX) / bw)));
    const cz = Math.min(chunkN - 1, Math.max(0, Math.floor((z - bounds.minZ) / bd)));
    const key = mk + '|' + cx + '|' + cz;
    let l = buckets.get(key); if (!l) { l = []; buckets.set(key, l); } return l;
  };
  function flush(map, parent) {
    for (const [key, list] of map) {
      if (!list.length) continue;
      const mk = key.split('|')[0];
      const g = mergeGeometries(list, false);
      for (const x of list) x.dispose();
      list.length = 0;
      if (!g) continue;
      g.computeBoundingSphere(); own(g);
      const mesh = new THREE.Mesh(g, mats[mk]);
      mesh.name = 'mb_' + key; mesh.matrixAutoUpdate = false; mesh.updateMatrix();
      if (mk === 'glass' || mk === 'field') mesh.renderOrder = 2;
      parent.add(mesh);
    }
  }

  const K = shapes(worldStore);
  Object.assign(K, {
    q, lo, hi, seg, T, mats, own, owned, swirlTex, softTex, has: (mk) => !remap[mk],
    colliders: [], heights: [], gzones: [], zones: [], landmarks: [], lights: [], doors: [], ups: [], rooms: [], fix: [],
    /** high only: every geometry waiting in the world 'floor' / 'grate' buckets (for the baked floor field in atmosphere()) */
    floorGeos() { const out = []; for (const [key, l] of buckets) if (key.startsWith('floor|') || key.startsWith('grate|')) out.push(...l); return out; },
    floorAt(x, z) { for (let i = K.rooms.length - 1; i >= 0; i--) { const r = K.rooms[i]; if (x >= r.x0 && x <= r.x1 && z >= r.z0 && z <= r.z1) return r.floor; } return null; },
    raisedAt(x, z) { for (const r of K.heights) if (x >= r.x0 && x <= r.x1 && z >= r.z0 && z <= r.z1 && Math.max(r.h0, r.h1) > 0.05) return true; return false; },
    /** baked contact shadow: a darkened frame of floor around a footprint standing on the y=0 floor */
    contact(x0, z0, x1, z1, pad = 0.9, dark = 0.42, col) {
      const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, fc = col || K.floorAt(cx, cz);
      if (!fc || K.raisedAt(cx, cz)) return K;
      K._ly = ((K._ly || 0) + 1) % 6;
      const y = 0.007 + K._ly * 0.0016, o = 1, d = dark, X0 = x0 - pad, Z0 = z0 - pad, X1 = x1 + pad, Z1 = z1 + pad;
      // four bands around the footprint (inner edge dark → outer edge plain floor colour)
      K.quad(X0, Z0, X1, z0, y, 'floor', fc, [o, o, d, d]);
      K.quad(X0, z1, X1, Z1, y, 'floor', fc, [d, d, o, o]);
      K.quad(X0, z0, x0, z1, y, 'floor', fc, [o, d, d, o]);
      K.quad(x1, z0, X1, z1, y, 'floor', fc, [d, o, o, d]);
      return K;
    },
    collide(x0, y0, z0, x1, y1, z1) {
      K.colliders.push({ min: new THREE.Vector3(Math.min(x0, x1), Math.min(y0, y1), Math.min(z0, z1)), max: new THREE.Vector3(Math.max(x0, x1), Math.max(y0, y1), Math.max(z0, z1)) });
    },
    solid(x0, z0, x1, z1, y0, y1, mk, color, o) {
      K.span(x0, y0, z0, x1, y1, z1, mk, color, o); K.collide(x0, y0 - 1, z0, x1, y1, z1);
      const w = Math.abs(x1 - x0), d = Math.abs(z1 - z0);
      if (y0 <= 0.05 && y1 > 0.3 && w * d < 900 && !(o && o.noContact)) K.contact(Math.min(x0, x1), Math.min(z0, z1), Math.max(x0, x1), Math.max(z0, z1), Math.min(1.3, 0.35 + 0.12 * Math.min(w, d) + 0.08 * y1), 0.45);
      return K;
    },
    floorRect(x0, z0, x1, z1, y, color) { if (hi) return K.quad(x0, z0, x1, z1, y, 'floor', color, [1, 1, 1, 1]); K.plane((x0 + x1) / 2, y, (z0 + z1) / 2, x1 - x0, z1 - z0, 'floor', color, { rx: -PI / 2 }); },
    ceilRect(x0, z0, x1, z1, y, color) { K.plane((x0 + x1) / 2, y, (z0 + z1) / 2, x1 - x0, z1 - z0, 'metal', color, { rx: PI / 2 }); },
    flat(x0, z0, x1, z1, h) { K.heights.push({ x0, z0, x1, z1, h0: h, h1: h, axis: null }); },
    ramp(x0, z0, x1, z1, hMin, hMax, axis) { K.heights.push({ x0, z0, x1, z1, h0: hMin, h1: hMax, axis }); },
    lowG(spec) { K.gzones.push(spec); },
    zone(name, x0, z0, x1, z1, prio = 0) { K.zones.push({ name, x0, z0, x1, z1, prio }); },
    landmark(name, x, z) { K.landmarks.push({ name, x, z }); },
    light(x, y, z, color, intensity, dist, prio = 0) { K.lights.push({ x, y, z, color, intensity, dist, prio }); },
    part() {
      const m = new Map();
      const store = (mk) => { let l = m.get(mk); if (!l) { l = []; m.set(mk, l); } return l; };
      const P = shapes(store);
      P.build = (name) => { const g = new THREE.Group(); g.name = name || 'mb_part'; flush(m, g); return g; };
      P.geom = (mk) => { const l = m.get(mk) || []; m.delete(mk); if (!l.length) return own(new THREE.BufferGeometry()); const g = mergeGeometries(l, false); for (const x of l) x.dispose(); g.computeBoundingSphere(); return own(g); };
      return P;
    },
    finish(parent) { flush(buckets, parent); },
  });
  return K;
}

// ---------------------------------------------------------------------------------------------------------------------
// Rooms, walls, corridors, platforms
function subtract(a0, a1, holes) {
  const out = []; let cur = a0;
  const hs = (holes || []).slice().sort((p, q) => p[0] - q[0]);
  for (const [a, b] of hs) { if (a > cur + 0.01) out.push([cur, Math.min(a, a1)]); cur = Math.max(cur, b); }
  if (a1 > cur + 0.01) out.push([cur, a1]);
  return out;
}
function sideInfo(r, s) {
  switch (s) {
    case 'N': return { s, a0: r.x0, a1: r.x1, f: r.z1, ax: 'x', ix: 0, iz: -1 };
    case 'S': return { s, a0: r.x0, a1: r.x1, f: r.z0, ax: 'x', ix: 0, iz: 1 };
    case 'E': return { s, a0: r.z0, a1: r.z1, f: r.x1, ax: 'z', ix: -1, iz: 0 };
    default: return { s, a0: r.z0, a1: r.z1, f: r.x0, ax: 'z', ix: 1, iz: 0 };
  }
}
function sideBox(K, si, a, b, y0, y1, th, off, mk, color, o) {
  const m = (a + b) / 2, len = b - a, cy = (y0 + y1) / 2, hh = y1 - y0;
  if (si.ax === 'x') K.box(m, cy, si.f + si.iz * off, len, hh, th, mk, color, o);
  else K.box(si.f + si.ix * off, cy, m, th, hh, len, mk, color, o);
}
function sidePt(si, u, off) { return si.ax === 'x' ? [u, si.f + si.iz * off] : [si.f + si.ix * off, u]; }
function sideCollide(K, si, a, b, y0, y1, th = CT) {
  if (si.ax === 'x') K.collide(a, y0, si.f - th / 2, b, y1, si.f + th / 2);
  else K.collide(si.f - th / 2, y0, a, si.f + th / 2, y1, b);
}
// floor AO strip along the base of a wall (inner side), using the floor material so the plating continues under it
function wallAO(K, si, a, b, fc, w = 1.5, d = 0.4) {
  const off = WT / 2, o = 1;
  if (si.s === 'N') K.quad(a, si.f - off - w, b, si.f - off, 0.006, 'floor', fc, [o, o, d, d]);
  else if (si.s === 'S') K.quad(a, si.f + off, b, si.f + off + w, 0.006, 'floor', fc, [d, d, o, o]);
  else if (si.s === 'E') K.quad(si.f - off - w, a, si.f - off, b, 0.006, 'floor', fc, [o, d, d, o]);
  else K.quad(si.f + off, a, si.f + off + w, b, 0.006, 'floor', fc, [d, o, o, d]);
}
function wallSeg(K, si, a, b, h, r, style) {
  const shaft = style === 'shaft', len = b - a;
  // slab: lower 3 m carry the AO gradient, the rest is plain
  const yb = K.lo ? h : Math.min(h, 3.2);
  sideBox(K, si, a, b, 0, yb, WT, 0, 'metal', r.wall, { ao: [K.lo ? 0.7 : 0.55, 1] });
  if (h > yb + 0.01) sideBox(K, si, a, b, yb, h, WT, 0, 'metal', r.wall, { ao: [1, 0.82] });
  const kick = r.kick || shade(r.wall, -0.42);
  if (!K.lo) sideBox(K, si, a, b, 0, 0.85, 0.12, WT / 2 + 0.06, 'metal', kick, { ao: [0.55, 1] });
  if (!K.lo) sideBox(K, si, a, b, 0.86, 0.94, 0.06, WT / 2 + 0.1, 'metal', shade(r.wall, -0.2));
  sideBox(K, si, a, b, 0.3, 0.36, 0.04, WT / 2 + (K.lo ? 0.03 : 0.13), 'glow', r.trim, { inten: 1.6 });
  if (!shaft && h > 5.5) {
    const y = Math.min(h - 0.8, 4.6);
    sideBox(K, si, a, b, y - 0.12, y + 0.2, 0.14, WT / 2 + 0.07, 'metal', shade(r.wall, -0.3));
    sideBox(K, si, a, b, y, y + 0.07, 0.05, WT / 2 + 0.15, 'glow', r.trim, { inten: 1.3 });
  }
  if (!shaft && !K.lo) { // ceiling cornice + cove light
    sideBox(K, si, a, b, h - 0.55, h, 0.6, WT / 2 + 0.3, 'metal', shade(r.wall, -0.35));
    sideBox(K, si, a, b, h - 0.62, h - 0.55, 0.3, WT / 2 + 0.45, 'glow', r.light || '#e8f4ff', { inten: 1.0 });
  }
  const step = (shaft ? 3 : (r.ribs || 6)) * (K.lo ? 2 : 1);
  const nb = Math.max(1, Math.floor(len / step));
  const rib = r.rib || shade(r.wall, -0.22), rnd = rng(Math.round(a * 13 + si.f * 7 + h * 3) + 99);
  for (let i = 1; i < nb; i++) {
    const u = a + i * (len / nb);
    sideBox(K, si, u - 0.18, u + 0.18, 0, h, 0.45, WT / 2 + 0.2, 'metal', rib, { ao: [0.7, 1] });
    if (K.hi && !shaft) {
      sideBox(K, si, u - 0.3, u + 0.3, 0, 1.1, 0.6, WT / 2 + 0.28, 'metal', shade(rib, -0.25), { ao: [0.55, 1] }); // rib foot
      sideBox(K, si, u - 0.035, u + 0.035, 1.4, h - 1.4, 0.03, WT / 2 + 0.44, 'glow', r.trim, { inten: 1.1 });   // vertical light seam
    }
  }
  if (!shaft && !K.lo) {
    // conduit pipes running along the upper wall, with brackets at the ribs
    const py = Math.max(2.8, Math.min(h - 1.3, 6.2));
    const [ax, az] = sidePt(si, a + 0.2, WT / 2 + 0.34), [bx, bz] = sidePt(si, b - 0.2, WT / 2 + 0.34);
    K.pipe(ax, py, az, bx, py, bz, 0.11, 'metal', '#7b8492');
    const [cx, cz] = sidePt(si, a + 0.2, WT / 2 + 0.6), [dx, dz] = sidePt(si, b - 0.2, WT / 2 + 0.6);
    K.pipe(cx, py - 0.05, cz, dx, py - 0.05, dz, 0.07, 'metal', r.pipe || '#a0743a');
    if (K.hi) for (let i = 0; i <= nb; i++) { const u = Math.min(b - 0.3, Math.max(a + 0.3, a + i * (len / nb))); sideBox(K, si, u - 0.08, u + 0.08, py - 0.2, py + 0.16, 0.7, WT / 2 + 0.35, 'metal', '#3a414c'); }
    // bay greebles between ribs
    for (let i = 0; i < nb; i++) {
      const u0 = a + i * (len / nb) + 0.6, u1 = a + (i + 1) * (len / nb) - 0.6; if (u1 - u0 < 1.4) continue;
      const um = (u0 + u1) / 2, kind = rnd(), top = Math.min(py - 0.45, 3.6);
      sideBox(K, si, u0, u1, 1.15, top, 0.08, WT / 2 + 0.04, 'matte', r.panel || shade(r.wall, -0.12));
      if (kind < 0.22 && K.has('holo') && u1 - u0 > 2.2) { // wall screen
        sideBox(K, si, um - 1.05, um + 1.05, 1.55, 2.85, 0.1, WT / 2 + 0.12, 'metal', '#262b33');
        sideBox(K, si, um - 0.95, um + 0.95, 1.62, 2.78, 0.02, WT / 2 + 0.18, 'holo', r.holo || r.trim, { inten: 0.85 });
      } else if (kind < 0.45 && K.hi) { // vent grille
        sideBox(K, si, um - 0.8, um + 0.8, 1.5, 2.6, 0.12, WT / 2 + 0.1, 'metal', '#2a2f37');
        for (let k = 0; k < 6; k++) sideBox(K, si, um - 0.72, um + 0.72, 1.6 + k * 0.17, 1.66 + k * 0.17, 0.08, WT / 2 + 0.19, 'metal', '#59616d');
      } else if (kind < 0.7 && K.hi) { // junction box with status LEDs + vertical conduit
        sideBox(K, si, um - 0.45, um + 0.45, 1.6, 2.5, 0.3, WT / 2 + 0.18, 'metal', '#4a525e');
        sideBox(K, si, um - 0.3, um - 0.2, 2.3, 2.38, 0.04, WT / 2 + 0.34, 'glow', rnd() > 0.5 ? '#55ff9a' : '#ffb347', { inten: 2 });
        sideBox(K, si, um - 0.1, um, 2.3, 2.38, 0.04, WT / 2 + 0.34, 'glow', r.trim, { inten: 2 });
        const [px, pz] = sidePt(si, um + 0.25, WT / 2 + 0.28); K.cyl(px, (2.5 + py) / 2, pz, 0.05, py - 2.5, 'metal', '#8c96a3');
      } else if (K.hi) { // stencilled hazard plate
        sideBox(K, si, um - 0.6, um + 0.6, 1.25, 1.5, 0.03, WT / 2 + 0.1, 'matte', '#d8a630');
      }
    }
  }
  if (shaft) { // pipes along the shaft wall
    sideBox(K, si, a, b, 2.65, 2.85, 0.2, WT / 2 + 0.25, 'metal', '#6b5a44');
    sideBox(K, si, a, b, 3.0, 3.15, 0.15, WT / 2 + 0.55, 'metal', '#4c5562');
    if (!K.lo) { const [ax, az] = sidePt(si, a + 0.1, WT / 2 + 0.3), [bx, bz] = sidePt(si, b - 0.1, WT / 2 + 0.3); K.pipe(ax, 2.35, az, bx, 2.35, bz, 0.09, 'metal', '#8a5a3a'); }
  }
  if (r.floor && style !== 'exterior') wallAO(K, si, a, b, r.floor, shaft ? 0.9 : 1.6, shaft ? 0.5 : 0.42);
}
function windowSeg(K, si, a, b, h, r) {
  const top = Math.max(2.4, h - 0.9);
  sideBox(K, si, a, b, 0, 1.1, WT, 0, 'metal', r.wall);
  sideBox(K, si, a, b, top, h, WT, 0, 'metal', r.wall);
  sideBox(K, si, a, b, 1.1, top, 0.12, 0, 'glass', '#a8d8ff');
  const n = Math.max(1, Math.round((b - a) / 5));
  for (let i = 0; i <= n; i++) { const u = a + i * (b - a) / n; sideBox(K, si, u - 0.2, u + 0.2, 1.1, top, WT + 0.1, 0, 'metal', shade(r.wall, -0.15)); }
  sideBox(K, si, a, b, 1.05, 1.15, 0.1, WT / 2 + 0.05, 'glow', r.trim, { inten: 1.5 });
  if (!K.lo) sideBox(K, si, a, b, 0.95, 1.08, 0.5, WT / 2 + 0.2, 'metal', shade(r.wall, -0.3));   // sill
  if (!K.lo) sideBox(K, si, a, b, top - 0.12, top, 0.4, WT / 2 + 0.15, 'metal', shade(r.wall, -0.35)); // head
  wallAO(K, si, a, b, r.floor, 1.2, 0.5);
}
function railSeg(K, si, a, b, r) {
  const n = Math.max(1, Math.round((b - a) / 3));
  for (let i = 0; i <= n; i++) { const [px, pz] = sidePt(si, a + i * (b - a) / n, 0); K.cyl(px, 0.6, pz, 0.08, 1.2, 'metal', r.wall); }
  sideBox(K, si, a, b, 1.1, 1.22, 0.14, 0, 'metal', r.wall);
  sideBox(K, si, a, b, 0.55, 0.62, 0.07, 0, 'metal', r.wall);
  sideBox(K, si, a, b, 0.02, 0.12, 0.16, 0, 'glow', r.trim, { inten: 2 });
  if (!K.lo) sideBox(K, si, a, b, 0, 2.4, 0.04, 0, 'field', r.trim, { inten: 0.22 });
}
function doorFrame(K, si, a, b, dh, trim) {
  const fc = '#3a4250';
  sideBox(K, si, a - 0.3, a, 0, dh, WT + 0.25, 0, 'metal', fc);
  sideBox(K, si, b, b + 0.3, 0, dh, WT + 0.25, 0, 'metal', fc);
  sideBox(K, si, a - 0.3, b + 0.3, dh, dh + 0.3, WT + 0.25, 0, 'metal', fc);
  sideBox(K, si, a - 0.06, a, 0, dh, WT + 0.32, 0, 'glow', trim, { inten: 2.2 });
  sideBox(K, si, b, b + 0.06, 0, dh, WT + 0.32, 0, 'glow', trim, { inten: 2.2 });
  sideBox(K, si, a, b, dh, dh + 0.06, WT + 0.32, 0, 'glow', trim, { inten: 2.2 });
}
function buildRoom(K, r) {
  const style = r.style || 'room', h = r.h || 8, dh = Math.min(r.dh ?? (style === 'shaft' ? 2.9 : 5), h - 0.6);
  K.zone(r.name, r.x0, r.z0, r.x1, r.z1, style === 'corridor' || style === 'shaft' ? 0 : 1);
  K.rooms.push({ x0: r.x0, z0: r.z0, x1: r.x1, z1: r.z1, floor: r.floor, h: style === 'exterior' ? 0 : h, light: r.light, corridor: style === 'corridor' || style === 'shaft' });
  K.floorRect(r.x0, r.z0, r.x1, r.z1, 0, r.floor);
  if (style !== 'exterior' && r.ceil !== false) K.ceilRect(r.x0, r.z0, r.x1, r.z1, h, r.ceilColor || shade(r.wall, -0.4));
  for (const s of ['N', 'S', 'E', 'W']) {
    if ((r.open || '').includes(s)) continue;
    const si = sideInfo(r, s), doors = (r.doors && r.doors[s]) || [];
    const segs = subtract(si.a0, si.a1, doors), win = (r.window || '').includes(s);
    if (r.bay === s) { hangarBay(K, si, r); continue; }
    for (const [a, b] of segs) {
      sideCollide(K, si, a, b, -1, style === 'exterior' ? 6 : h + 1);
      if (style === 'exterior') railSeg(K, si, a, b, r);
      else if (win) windowSeg(K, si, a, b, h, r);
      else wallSeg(K, si, a, b, h, r, style);
    }
    if (style === 'exterior') continue;
    for (const [a, b] of doors) {
      if (h - dh > 0.05) sideBox(K, si, a, b, dh, h, WT, 0, 'metal', r.wall);
      doorFrame(K, si, a, b, dh, r.trim);
      const w = b - a, left = segs.find((sg) => Math.abs(sg[1] - a) < 0.02), right = segs.find((sg) => Math.abs(sg[0] - b) < 0.02);
      if (r.autoDoors !== false && w <= 12 && left && right && left[1] - left[0] >= w / 2 + 0.3 && right[1] - right[0] >= w / 2 + 0.3) {
        K.doors.push({ si, a, b, dh, color: r.doorColor || shade(r.wall, -0.1), trim: r.trim, open: 1 });
      }
    }
  }
  if (style === 'corridor' || style === 'shaft') corridorDeco(K, r, h, style);
  else if (style === 'room') roomDeco(K, r, h);
  else if (style === 'exterior') exteriorDeco(K, r);
}
function hangarBay(K, si, r) {
  const h = r.h, a0 = si.a0, a1 = si.a1, oa = r.bayFrom ?? -40, ob = r.bayTo ?? 40, oh = r.bayH ?? 16;
  sideCollide(K, si, a0, a1, -1, h + 1);
  wallSeg(K, si, a0, oa, h, r, 'room'); wallSeg(K, si, ob, a1, h, r, 'room');
  sideBox(K, si, oa, ob, oh, h, WT * 1.5, 0, 'metal', shade(r.wall, -0.2));
  sideBox(K, si, oa, ob, 0, oh, 0.1, 0, 'field', '#5fd0ff', { inten: 0.5 });
  sideBox(K, si, oa - 0.8, oa, 0, oh, WT * 2, 0, 'metal', '#2f3540'); sideBox(K, si, ob, ob + 0.8, 0, oh, WT * 2, 0, 'metal', '#2f3540');
  sideBox(K, si, oa, ob, oh - 0.15, oh, 0.4, 0.3, 'glow', r.trim, { inten: 2.5 });
  sideBox(K, si, oa, ob, 0, 0.06, 0.6, 1.5, 'glow', '#ffb02e', { inten: 1.6 });
  for (let u = oa + 2; u < ob - 1; u += 4) { const [x, z] = sidePt(si, u, 2.6); K.box(x, 0.02, z, si.ax === 'x' ? 1.8 : 1.2, 0.03, si.ax === 'x' ? 1.2 : 1.8, 'matte', '#e8b23a', { ry: 0.6 }); }
}
function roomDeco(K, r, h) {
  const w = r.x1 - r.x0, d = r.z1 - r.z0, sp = K.lo ? 16 : 10;
  const nx = Math.max(1, Math.round(w / sp)), nz = Math.max(1, Math.round(d / sp));
  const lc = r.light || '#e8f4ff', beam = shade(r.wall, -0.45);
  for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) {
    const x = r.x0 + (i + 0.5) * w / nx, z = r.z0 + (j + 0.5) * d / nz;
    if (!K.lo) K.box(x, h - 0.12, z, 3.1, 0.16, 1.3, 'metal', '#2c323b');   // light housing
    K.box(x, h - 0.2, z, 2.6, 0.06, 0.9, 'glow', lc, { inten: 1.15 });
    if (K.hi) K.fix.push({ x, z, y: h - 0.23, col: lc, h, room: r });
  }
  if (!K.lo) {
    for (let i = 1; i < nx; i++) K.box(r.x0 + i * w / nx, h - 0.35, (r.z0 + r.z1) / 2, 0.5, 0.6, d - 1, 'metal', beam);
    for (let j = 1; j < nz; j++) K.box((r.x0 + r.x1) / 2, h - 0.25, r.z0 + j * d / nz, w - 1, 0.4, 0.35, 'metal', beam);
  }
  // floor border band + inner hazard-free walkway inlay
  const bc = r.band || shade(r.floor, -0.35);
  K.box((r.x0 + r.x1) / 2, 0.012, r.z0 + 1.9, w - 3.0, 0.02, 0.5, 'matte', bc);
  K.box((r.x0 + r.x1) / 2, 0.012, r.z1 - 1.9, w - 3.0, 0.02, 0.5, 'matte', bc);
  K.box(r.x0 + 1.9, 0.012, (r.z0 + r.z1) / 2, 0.5, 0.02, d - 3.0, 'matte', bc);
  K.box(r.x1 - 1.9, 0.012, (r.z0 + r.z1) / 2, 0.5, 0.02, d - 3.0, 'matte', bc);
  if (!K.lo) { // thin emissive inlay just inside the band
    K.box((r.x0 + r.x1) / 2, 0.013, r.z0 + 2.3, w - 3.8, 0.02, 0.06, 'glow', r.trim, { inten: 0.9 });
    K.box((r.x0 + r.x1) / 2, 0.013, r.z1 - 2.3, w - 3.8, 0.02, 0.06, 'glow', r.trim, { inten: 0.9 });
  }
}
function corridorDeco(K, r, h, style) {
  const alongX = (r.x1 - r.x0) >= (r.z1 - r.z0);
  const a0 = alongX ? r.x0 : r.z0, a1 = alongX ? r.x1 : r.z1, c0 = alongX ? r.z0 : r.x0, c1 = alongX ? r.z1 : r.x1;
  const step = (style === 'shaft' ? 4 : 5) * (K.lo ? 2 : 1), cm = (c0 + c1) / 2, wid = c1 - c0;
  const doorsA = (alongX ? [...((r.doors && r.doors.N) || []), ...((r.doors && r.doors.S) || [])] : [...((r.doors && r.doors.E) || []), ...((r.doors && r.doors.W) || [])]);
  const arch = shade(r.wall, -0.25), shaft = style === 'shaft';
  const P = (u, c, y, sx, sy, sc, mk, col, o) => alongX ? K.box(u, y, c, sx, sy, sc, mk, col, o) : K.box(c, y, u, sc, sy, sx, mk, col, o);
  const Pp = (ua, ca, ya, ub, cb, yb, rad, mk, col) => alongX ? K.pipe(ua, ya, ca, ub, yb, cb, rad, mk, col) : K.pipe(ca, ya, ua, cb, yb, ub, rad, mk, col);
  const Q = (u0, cA, u1, cB, mk, col, m4) => alongX ? K.quad(u0, cA, u1, cB, 0.008, mk, col, m4) : K.quad(cA, u0, cB, u1, 0.008, mk, col, m4);
  for (let u = a0 + step / 2; u < a1 - 0.5; u += step) {
    if (doorsA.some(([a, b]) => u > a - 1.2 && u < b + 1.2)) continue;
    P(u, c0 + 0.55, h / 2, 0.5, h, 0.35, 'metal', arch, { ao: [0.6, 1] }); P(u, c1 - 0.55, h / 2, 0.5, h, 0.35, 'metal', arch, { ao: [0.6, 1] });
    P(u, cm, h - 0.3, 0.5, 0.6, wid - 0.8, 'metal', arch);
    P(u, c0 + 0.62, 0.9, 0.08, 0.6, 0.06, 'glow', r.trim, { inten: 1.8 }); P(u, c1 - 0.62, 0.9, 0.08, 0.6, 0.06, 'glow', r.trim, { inten: 1.8 });
    if (K.hi) { // arch shoulders (angled braces) + a light in the arch
      const sw = Math.min(1.2, wid * 0.18);
      P(u, c0 + 0.6 + sw / 2, h - 0.6 - sw / 2, 0.42, 0.25, sw * 1.5, 'metal', arch, alongX ? { rx: -PI / 4 } : { rz: PI / 4 });
      P(u, c1 - 0.6 - sw / 2, h - 0.6 - sw / 2, 0.42, 0.25, sw * 1.5, 'metal', arch, alongX ? { rx: PI / 4 } : { rz: -PI / 4 });
      P(u, cm, h - 0.62, 0.3, 0.04, Math.min(2.4, wid - 2), 'glow', r.light || '#dff3ff', { inten: 1.1 });
      K.fix.push({ x: alongX ? u : cm, z: alongX ? cm : u, y: h - 0.64, col: r.light || '#dff3ff', h, room: r, corridor: true });
    }
  }
  const L = a1 - a0, M = (a0 + a1) / 2;
  // ceiling light line
  P(M, cm, h - 0.06, L - 0.4, 0.06, 0.35, shaft ? 'flick' : 'glow', r.light || '#dff3ff', { inten: 1.25 });
  if (!shaft && K.has('grate') && wid >= 5) { // central floor grating with lit edges
    const gw = Math.min(2.6, wid - 3.2);
    Q(a0 + 0.2, cm - gw / 2, a1 - 0.2, cm + gw / 2, 'grate', '#9aa5b3', [1, 1, 1, 1]);
    P(M, cm - gw / 2 - 0.05, 0.013, L - 0.4, 0.02, 0.08, 'glow', r.trim, { inten: 1.1 });
    P(M, cm + gw / 2 + 0.05, 0.013, L - 0.4, 0.02, 0.08, 'glow', r.trim, { inten: 1.1 });
  } else P(M, cm, 0.015, L - 0.4, 0.02, 0.12, 'glow', r.trim, { inten: 1.1 });
  if (!K.lo) { // pipe bundle + cable tray along one upper corner
    const cc = c1 - 0.95, y0 = h - 0.95;
    Pp(a0 + 0.1, cc, y0, a1 - 0.1, cc, y0, 0.14, 'metal', '#7b8492');
    Pp(a0 + 0.1, cc - 0.34, y0 + 0.05, a1 - 0.1, cc - 0.34, y0 + 0.05, 0.1, 'metal', r.pipe || '#a0743a');
    Pp(a0 + 0.1, cc + 0.02, y0 - 0.3, a1 - 0.1, cc + 0.02, y0 - 0.3, 0.07, 'metal', '#3f6a8a');
    P(M, c0 + 1.0, h - 0.9, L - 0.2, 0.08, 0.6, 'metal', '#3a414c');
    if (K.hi) for (let u = a0 + 2; u < a1 - 2; u += 7) { // sagging cables between tray hangers
      const yy = h - 0.95, sag = 0.35;
      Pp(u, c0 + 1.0, yy, u + 1.75, c0 + 1.05, yy - sag, 0.035, 'matte', '#22262c');
      Pp(u + 1.75, c0 + 1.05, yy - sag, u + 3.5, c0 + 1.0, yy, 0.035, 'matte', '#22262c');
    }
  }
}
function exteriorDeco(K, r) {
  // deck plating seams + hazard edge + beacons
  const w = r.x1 - r.x0, d = r.z1 - r.z0;
  K.box((r.x0 + r.x1) / 2, -0.4, (r.z0 + r.z1) / 2, w, 0.8, d, 'metal', '#3c434e');
  for (let x = r.x0 + 4; x < r.x1 - 1; x += 4) K.box(x, 0.012, (r.z0 + r.z1) / 2, 0.08, 0.02, d - 1, 'matte', '#262b33');
  const corners = [[r.x0 + 0.6, r.z0 + 0.6], [r.x1 - 0.6, r.z0 + 0.6], [r.x0 + 0.6, r.z1 - 0.6], [r.x1 - 0.6, r.z1 - 0.6]];
  for (const [x, z] of corners) { K.cyl(x, 1.0, z, 0.15, 2.0, 'metal', '#59616d'); K.sph(x, 2.15, z, 0.22, 'pulse', '#ff5040', { inten: 2.6 }); }
}
/** Raised platform with rails and ramps. o: {floor, side, trim, ramps:[{side,a,b,len}], rails:'NSEW'} */
function platform(K, x0, z0, x1, z1, h, o = {}) {
  K.span(x0, 0, z0, x1, h, z1, 'metal', o.side || '#58606c');
  K.floorRect(x0, z0, x1, z1, h + 0.012, o.floor || '#7b8794');
  K.flat(x0, z0, x1, z1, h);
  const trim = o.trim || '#3fe0ff';
  K.span(x0, h - 0.12, z0 - 0.04, x1, h - 0.04, z0 + 0.02, 'glow', trim, { inten: 2 });
  K.span(x0, h - 0.12, z1 - 0.02, x1, h - 0.04, z1 + 0.04, 'glow', trim, { inten: 2 });
  const holes = { N: [], S: [], E: [], W: [] };
  for (const rp of o.ramps || []) {
    holes[rp.side].push([rp.a, rp.b]);
    const L = rp.len, ang = Math.atan2(h, L), hyp = Math.hypot(L, h), m = (rp.a + rp.b) / 2, wdt = rp.b - rp.a;
    if (rp.side === 'S') { K.box(m, h / 2 - 0.12, z0 - L / 2, wdt, 0.25, hyp, 'metal', o.side || '#58606c', { rx: -ang }); K.ramp(rp.a, z0 - L, rp.b, z0, 0, h, 'z'); }
    if (rp.side === 'N') { K.box(m, h / 2 - 0.12, z1 + L / 2, wdt, 0.25, hyp, 'metal', o.side || '#58606c', { rx: ang }); K.ramp(rp.a, z1, rp.b, z1 + L, h, 0, 'z'); }
    if (rp.side === 'W') { K.box(x0 - L / 2, h / 2 - 0.12, m, hyp, 0.25, wdt, 'metal', o.side || '#58606c', { rz: ang }); K.ramp(x0 - L, rp.a, x0, rp.b, 0, h, 'x'); }
    if (rp.side === 'E') { K.box(x1 + L / 2, h / 2 - 0.12, m, hyp, 0.25, wdt, 'metal', o.side || '#58606c', { rz: -ang }); K.ramp(x1, rp.a, x1 + L, rp.b, h, 0, 'x'); }
    if (rp.rails !== false) { // side rails of the ramp (long edges)
      const rails = rp.side === 'S' ? [[rp.a, z0 - L, rp.a, z0], [rp.b, z0 - L, rp.b, z0]] : rp.side === 'N' ? [[rp.a, z1, rp.a, z1 + L], [rp.b, z1, rp.b, z1 + L]]
        : rp.side === 'W' ? [[x0 - L, rp.a, x0, rp.a], [x0 - L, rp.b, x0, rp.b]] : [[x1, rp.a, x1 + L, rp.a], [x1, rp.b, x1 + L, rp.b]];
      for (const [ax, az, bx, bz] of rails) {
        if (rp.skip && rp.skip.some((p) => Math.abs(p - (ax === bx ? ax : az)) < 0.01)) continue;
        const ex = ax === bx ? 0.2 : 0, ez = az === bz ? 0.2 : 0;
        K.collide(Math.min(ax, bx) - ex, -1, Math.min(az, bz) - ez, Math.max(ax, bx) + ex, h + 1.3, Math.max(az, bz) + ez);
        K.pipe(ax, h * 0.5 + 1.0, az, bx, 1.0 + h * 0.5, bz, 0.05, 'metal', '#8c96a3');
      }
    }
  }
  const rs = o.rails || '';
  const sides = { N: [x0, x1, z1, 'x'], S: [x0, x1, z0, 'x'], E: [z0, z1, x1, 'z'], W: [z0, z1, x0, 'z'] };
  for (const s of rs) {
    const [a0, a1, f, ax] = sides[s];
    for (const [a, b] of subtract(a0, a1, holes[s])) {
      if (ax === 'x') { K.collide(a, -1, f - 0.25, b, h + 1.3, f + 0.25); K.span(a, h + 1.0, f - 0.05, b, h + 1.1, f + 0.05, 'metal', '#8c96a3'); K.span(a, h + 0.02, f - 0.04, b, h + 0.1, f + 0.04, 'glow', trim, { inten: 1.8 }); }
      else { K.collide(f - 0.25, -1, a, f + 0.25, h + 1.3, b); K.span(f - 0.05, h + 1.0, a, f + 0.05, h + 1.1, b, 'metal', '#8c96a3'); K.span(f - 0.04, h + 0.02, a, f + 0.04, h + 0.1, b, 'glow', trim, { inten: 1.8 }); }
      const n = Math.max(1, Math.round((b - a) / 2.5));
      for (let i = 0; i <= n; i++) { const u = a + i * (b - a) / n; if (ax === 'x') K.cyl(u, h + 0.55, f, 0.05, 1.1, 'metal', '#8c96a3'); else K.cyl(f, h + 0.55, u, 0.05, 1.1, 'metal', '#8c96a3'); }
    }
  }
}

// ---------------------------------------------------------------------------------------------------------------------
// Space backdrop, planet, ships, NPC figures, portals
function addSpace(K, scene, o = {}) {
  const R = o.radius || 450;
  const sg = K.own(new THREE.SphereGeometry(R, 32, 16));
  const pos = sg.attributes.position, n = pos.count, col = new Float32Array(n * 3), c = new THREE.Color(), base = new THREE.Color(o.base || '#03050c');
  const neb1 = new THREE.Color(o.neb1 || '#2a1450'), neb2 = new THREE.Color(o.neb2 || '#0c3550');
  for (let i = 0; i < n; i++) {
    const x = pos.getX(i) / R, y = pos.getY(i) / R, z = pos.getZ(i) / R;
    const a = Math.max(0, Math.sin(x * 3.1 + z * 1.7) * Math.cos(y * 2.3 - x) * 0.9 + 0.1);
    const b = Math.max(0, Math.sin(z * 2.6 - y * 3.3 + 1.3) * 0.8);
    c.copy(base).lerp(neb1, a * 0.55).lerp(neb2, b * 0.45);
    col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b;
  }
  sg.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const sky = new THREE.Mesh(sg, K.own(new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide, fog: false, depthWrite: false, depthTest: false }), 'mats'));
  sky.renderOrder = -10; sky.name = 'mb_sky'; scene.add(sky);
  const N = K.lo ? 700 : K.hi ? 2200 : 1400, sp = new Float32Array(N * 3), sc = new Float32Array(N * 3), r = rng(o.seed || 7);
  for (let i = 0; i < N; i++) {
    const u = r() * 2 - 1, t = r() * PI * 2, s = Math.sqrt(1 - u * u), rr = R * 0.94;
    sp[i * 3] = Math.cos(t) * s * rr; sp[i * 3 + 1] = u * rr; sp[i * 3 + 2] = Math.sin(t) * s * rr;
    const w = 0.6 + r() * 0.9, tint = r();
    sc[i * 3] = w * (tint > 0.8 ? 1 : 0.85); sc[i * 3 + 1] = w * 0.9; sc[i * 3 + 2] = w * (tint < 0.3 ? 1.1 : 1);
  }
  const stg = K.own(new THREE.BufferGeometry());
  stg.setAttribute('position', new THREE.BufferAttribute(sp, 3)); stg.setAttribute('color', new THREE.BufferAttribute(sc, 3));
  const stars = new THREE.Points(stg, K.own(new THREE.PointsMaterial({ size: K.lo ? 1.6 : 2.2, sizeAttenuation: false, vertexColors: true, fog: false, depthWrite: false, transparent: true }), 'mats'));
  stars.renderOrder = -9; stars.name = 'mb_stars'; scene.add(stars);
  return { sky, stars };
}
// 3D value noise (planet surface; not tileable, sampled on the unit sphere so the equirect map has no seam)
let _n3 = null; // 64³ lattice, built once
function vnoise3(x, y, z, s) {
  if (!_n3) { _n3 = new Float32Array(64 * 64 * 64); for (let i = 0; i < _n3.length; i++) _n3[i] = hash2(i & 4095, i >> 12, 77); }
  x += s * 17.31; y += s * 7.77; z += s * 3.19;
  const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z), fx = x - xi, fy = y - yi, fz = z - zi;
  const u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy), w = fz * fz * (3 - 2 * fz);
  const X0 = xi & 63, Y0 = (yi & 63) << 6, Z0 = (zi & 63) << 12, X1 = (xi + 1) & 63, Y1 = ((yi + 1) & 63) << 6, Z1 = ((zi + 1) & 63) << 12, T = _n3;
  const a = T[X0 + Y0 + Z0], b = T[X1 + Y0 + Z0], c = T[X0 + Y1 + Z0], d = T[X1 + Y1 + Z0], e = T[X0 + Y0 + Z1], f = T[X1 + Y0 + Z1], g = T[X0 + Y1 + Z1], h = T[X1 + Y1 + Z1];
  const x00 = a + (b - a) * u, x10 = c + (d - c) * u, x01 = e + (f - e) * u, x11 = g + (h - g) * u;
  const y0 = x00 + (x10 - x00) * v, y1 = x01 + (x11 - x01) * v;
  return y0 + (y1 - y0) * w;
}
function fbm3(x, y, z, s, oct) { let f = 0, a = 0.5, n = 0; for (let o = 0; o < oct; o++) { f += a * vnoise3(x, y, z, s + o * 13); n += a; x *= 2.03; y *= 2.03; z *= 2.03; a *= 0.5; } return f / n; }
// Equirect planet maps: day RGB + city lights (A); aux: R clouds, G ocean mask.
function planetData(W, o) {
  const Hh = W / 2, day = new Uint8Array(W * Hh * 4), aux = new Uint8Array(W * Hh * 4);
  const deep = new THREE.Color('#0b2a55'), shallow = new THREE.Color('#1f6f9a'), sand = new THREE.Color(o.sand || '#c9a66a'), land = new THREE.Color(o.land || '#4f7a3a'),
    dry = new THREE.Color(o.dry || '#9a6a3a'), rock = new THREE.Color('#6d625a'), ice = new THREE.Color('#eef4ff'), c = new THREE.Color();
  for (let j = 0; j < Hh; j++) {
    const lat = ((j + 0.5) / Hh - 0.5) * PI, cl = Math.cos(lat), sy = Math.sin(lat);
    for (let i = 0; i < W; i++) {
      const lon = ((i + 0.5) / W) * PI * 2, x = Math.cos(lon) * cl, z = Math.sin(lon) * cl, y = sy;
      const warp = fbm3(x * 1.6 + 7, y * 1.6, z * 1.6, 3, 3) - 0.5;
      const e = fbm3(x * 2.2 + warp * 1.5, y * 2.2 + warp, z * 2.2 - warp, 11, 6);
      const k = (j * W + i) * 4, sea = o.sea ?? 0.52;
      let lights = 0, ocean = 0;
      if (e < sea) { c.copy(deep).lerp(shallow, smooth01(sea - 0.12, sea, e)); ocean = 1; }
      else {
        const t = (e - sea) / (1 - sea), moist = fbm3(x * 4 + 3, y * 4, z * 4, 23, 4);
        if (t < 0.04) c.copy(sand); else c.copy(land).lerp(dry, smooth01(0.42, 0.62, moist + Math.abs(y) * -0.3 + 0.1)).lerp(rock, smooth01(0.35, 0.7, t));
        const city = fbm3(x * 18, y * 18, z * 18, 41, 3);
        if (t > 0.02 && t < 0.4 && city > 0.62) lights = Math.min(1, (city - 0.62) * 4.5);
      }
      const pol = Math.abs(y) > 0.75 ? Math.abs(y) + (fbm3(x * 6, y * 6, z * 6, 51, 3) - 0.5) * 0.12 : 0;
      if (pol > 0.88) { c.lerp(ice, smooth01(0.88, 0.93, pol)); lights = 0; }
      day[k] = Math.round(Math.pow(c.r, 1 / 2.2) * 255); day[k + 1] = Math.round(Math.pow(c.g, 1 / 2.2) * 255); day[k + 2] = Math.round(Math.pow(c.b, 1 / 2.2) * 255); day[k + 3] = Math.round(lights * 255);
      const cw = fbm3(x * 3 + 20, y * 7, z * 3, 61, 5), cloud = smooth01(0.5, 0.72, cw + 0.05 * Math.sin(y * 18));
      aux[k] = Math.round(cloud * 255); aux[k + 1] = ocean * 255; aux[k + 2] = 0; aux[k + 3] = 255;
    }
  }
  return { W, H: Hh, day, aux };
}
const PLANET_VS = `varying vec3 vN; varying vec3 vW; varying vec2 vUv;
void main() { vUv = uv; vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; vN = normalize(mat3(modelMatrix) * normal); gl_Position = projectionMatrix * viewMatrix * w; }`;
const PLANET_FS = `uniform sampler2D tDay; uniform sampler2D tAux; uniform vec3 sunDir; uniform vec3 atm; uniform float time; uniform float lightsK;
varying vec3 vN; varying vec3 vW; varying vec2 vUv;
void main() {
  vec3 n = normalize(vN); vec3 v = normalize(cameraPosition - vW);
  float ndl = dot(n, sunDir); float dayK = smoothstep(-0.12, 0.22, ndl);
  vec4 d = texture2D(tDay, vUv); vec3 alb = d.rgb * d.rgb; // stored ~gamma 2 → linear
  float cloud = texture2D(tAux, vUv + vec2(time * 0.0015, 0.0)).r; float ocean = texture2D(tAux, vUv).g;
  float shade = max(ndl, 0.0);
  vec3 col = alb * (0.015 + 1.35 * shade);
  col = mix(col, vec3(0.92, 0.95, 1.0) * (0.02 + 1.3 * shade), cloud * 0.92);
  vec3 h = normalize(sunDir + v); col += vec3(1.0, 0.93, 0.8) * pow(max(dot(n, h), 0.0), 70.0) * ocean * (1.0 - cloud) * dayK * 1.4;
  col += vec3(1.0, 0.68, 0.32) * d.a * (1.0 - dayK) * (1.0 - cloud * 0.85) * lightsK;
  float fr = pow(1.0 - max(dot(n, v), 0.0), 2.6);
  col += atm * fr * (0.08 + 1.3 * smoothstep(-0.35, 0.5, ndl));
  gl_FragColor = vec4(col, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;
const ATM_FS = `uniform vec3 sunDir; uniform vec3 atm; varying vec3 vN; varying vec3 vW; varying vec2 vUv;
void main() {
  vec3 n = normalize(vN); vec3 v = normalize(cameraPosition - vW);
  float rim = 1.0 - abs(dot(n, v)); float a = pow(rim, 5.0) * 1.6 + pow(rim, 1.6) * 0.06;
  float lit = 0.12 + 1.1 * smoothstep(-0.4, 0.6, dot(n, sunDir));
  gl_FragColor = vec4(atm * a * lit, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;
const _planetCache = new Map();
function buildPlanet(K, o) {
  const g = new THREE.Group(); g.name = 'mb_planet';
  const lo = K.lo, W = lo ? 256 : K.hi ? 512 : 384;
  const key = W + '|' + (o.land || '') + (o.sea ?? '');
  let D = _planetCache.get(key); if (!D) { D = planetData(W, o); _planetCache.set(key, D); }
  const mkT = (arr) => { const t = new THREE.DataTexture(arr, D.W, D.H, THREE.RGBAFormat); t.wrapS = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true; return K.own(t, 'texs'); };
  const sunDir = new THREE.Vector3(...(o.sun || [-0.75, 0.3, -0.6])).normalize(), atm = new THREE.Color(o.atm || '#58a8ff');
  const uni = { tDay: { value: mkT(D.day) }, tAux: { value: mkT(D.aux) }, sunDir: { value: sunDir }, atm: { value: atm }, time: { value: 0 }, lightsK: { value: 1.6 } };
  const geo = K.own(new THREE.SphereGeometry(o.r, lo ? 40 : 72, lo ? 24 : 44));
  const body = new THREE.Mesh(geo, K.own(new THREE.ShaderMaterial({ uniforms: uni, vertexShader: PLANET_VS, fragmentShader: PLANET_FS, fog: false }), 'mats'));
  body.name = 'mb_planet_body'; g.add(body);
  const atmM = new THREE.Mesh(K.own(new THREE.SphereGeometry(o.r * 1.035, lo ? 32 : 56, lo ? 20 : 32)), K.own(new THREE.ShaderMaterial({ uniforms: { sunDir: uni.sunDir, atm: uni.atm }, vertexShader: PLANET_VS, fragmentShader: ATM_FS, fog: false, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }), 'mats'));
  atmM.name = 'mb_planet_atm'; g.add(atmM);
  if (o.ring && !lo) {
    const rg = K.own(new THREE.RingGeometry(o.r * 1.35, o.r * 2.05, 128, 3)), rp = rg.attributes.position, rc = new Float32Array(rp.count * 4);
    for (let i = 0; i < rp.count; i++) {
      const dd = Math.hypot(rp.getX(i), rp.getY(i)) / o.r;
      const v = 0.45 + 0.3 * Math.sin(dd * 23) + 0.2 * Math.sin(dd * 61) + 0.1 * Math.sin(dd * 140), gap = Math.abs(dd - 1.72) < 0.03 ? 0.1 : 1;
      rc[i * 4] = 0.9 * v; rc[i * 4 + 1] = 0.8 * v; rc[i * 4 + 2] = 0.68 * v; rc[i * 4 + 3] = Math.max(0, Math.min(1, v * gap * smooth01(1.35, 1.45, dd) * smooth01(2.05, 1.9, dd)));
    }
    rg.setAttribute('color', new THREE.BufferAttribute(rc, 4));
    const ring = new THREE.Mesh(rg, K.own(new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide, transparent: true, opacity: 0.7, depthWrite: false, fog: false }), 'mats'));
    ring.rotation.x = PI / 2 - 0.32; ring.rotation.y = 0.2; ring.name = 'mb_planet_ring'; g.add(ring);
  }
  g.position.set(o.x, o.y, o.z); body.rotation.z = 0.35;
  // the planet's own sun: a glare sprite far behind the viewer's left shoulder of the planet
  const glare = new THREE.Sprite(K.own(new THREE.SpriteMaterial({ map: K.softTex, color: '#fff2d8', blending: THREE.AdditiveBlending, depthWrite: false, fog: false, transparent: true, opacity: 0.9 }), 'mats'));
  glare.scale.setScalar(60); glare.position.copy(sunDir).multiplyScalar(380).add(new THREE.Vector3(0, 40, 0)); glare.name = 'mb_sun_glare';
  return { group: g, body, clouds: null, uni, glare };
}
// Original ship designs (merged per material). Nose points +Z.
function shipSerce(P, c) { // light interceptor
  P.box(0, 0, 0, 1.8, 1.1, 6.6, 'metal', c.hull);
  P.cone(0, 0, 4.4, 0.9, 2.2, 'metal', c.hull, { rx: PI / 2 });
  P.sph(0, 0.55, 1.4, 0.75, 'glass', '#8fd0ff', { sy: 0.55, sz: 1.6 });
  for (const s of [-1, 1]) {
    P.box(s * 2.9, -0.1, -1.0, 4.6, 0.16, 2.8, 'metal', c.wing, { ry: s * 0.38 });
    P.box(s * 5.0, 0.45, -1.9, 0.22, 1.3, 1.5, 'metal', c.accent);
    P.cyl(s * 1.15, 0, -3.6, 0.5, 1.8, 'metal', '#353b45', { rx: PI / 2 });
    P.cyl(s * 1.15, 0, -4.55, 0.38, 0.12, 'glow', c.glow, { rx: PI / 2, inten: 3 });
    P.box(s * 4.2, -0.05, -0.4, 1.4, 0.04, 0.12, 'glow', c.glow, { ry: s * 0.38, inten: 2.2 });
    P.box(s * 0.7, -0.85, 0.5, 0.12, 0.7, 0.12, 'metal', '#2d323a'); P.box(s * 0.7, -1.2, 0.5, 0.5, 0.08, 1.6, 'metal', '#2d323a');
  }
  P.box(0, 0.62, -2.2, 0.15, 1.1, 1.8, 'metal', c.accent);
  P.box(0, 0.05, 2.0, 1.85, 0.06, 0.3, 'glow', c.glow, { inten: 2 });
}
function shipKatir(P, c) { // boxy cargo shuttle
  P.box(0, 1.2, 0, 6.5, 3.6, 12, 'metal', c.hull);
  P.box(0, 1.6, 6.6, 5.2, 2.6, 1.6, 'metal', c.hull);
  P.box(0, 2.2, 7.45, 4.2, 1.1, 0.1, 'glass', '#8fd0ff');
  P.box(0, 3.2, -1, 4.8, 0.6, 9, 'metal', c.accent);
  for (const s of [-1, 1]) {
    P.cyl(s * 4.1, 1.0, -2, 1.0, 7, 'metal', c.wing, { rx: PI / 2 });
    P.cyl(s * 4.1, 1.0, -5.6, 0.75, 0.15, 'glow', c.glow, { rx: PI / 2, inten: 3 });
    for (const zz of [-4, 4]) { P.box(s * 2.6, -1.2, zz, 0.3, 1.6, 0.3, 'metal', '#2d323a'); P.box(s * 2.6, -2.0, zz, 1.0, 0.15, 1.0, 'metal', '#2d323a'); }
    P.box(s * 3.27, 1.2, 0, 0.06, 0.2, 10, 'glow', c.glow, { inten: 2 });
  }
  P.box(0, -0.65, -6.05, 4, 2.6, 0.2, 'metal', '#3c424c');
  for (let i = -2; i <= 2; i++) P.box(i * 1.1, 3.0, 5.2, 0.5, 0.2, 0.5, 'glow', i % 2 ? '#ff5d3b' : '#55ff9a', { inten: 2.5 });
}
function shipTurna(P, c, seg) { // long courier with ring wing
  P.sph(0, 0, 0, 1.3, 'metal', c.hull, { sz: 6.5 });
  P.cone(0, 0, 9.4, 0.55, 3.2, 'metal', c.accent, { rx: PI / 2 });
  P.sph(0, 0.75, 3.6, 0.6, 'glass', '#8fd0ff', { sz: 2.4, sy: 0.6 });
  P.torus(0, 0, -4.5, 3.2, 0.28, 'metal', c.wing);
  P.torus(0, 0, -4.5, 3.2, 0.07, 'glow', c.glow, { inten: 2.4 });
  for (let i = 0; i < 4; i++) { const a = i * PI / 2 + PI / 4; P.box(Math.cos(a) * 1.9, Math.sin(a) * 1.9, -4.5, 0.15, 2.4, 1.4, 'metal', c.wing, { rz: a + PI / 2 }); }
  P.cyl(0, 0, -7.0, 0.9, 1.4, 'metal', '#353b45', { rx: PI / 2 });
  P.cyl(0, 0, -7.75, 0.75, 0.12, 'glow', c.glow, { rx: PI / 2, inten: 3.2 });
  P.box(0, -1.25, 1.5, 0.2, 0.6, 5, 'metal', '#2d323a'); P.box(0, -1.6, 1.5, 1.2, 0.1, 6, 'metal', '#2d323a');
}
function buildNPCFigure(K, spec) {
  const P = K.part(), suit = spec.suit, acc = spec.accent, skin = spec.skin || '#c99a78';
  if (spec.robot) {
    P.cyl(0, 0.35, 0, 0.32, 0.5, 'metal', '#4e5763');
    P.sph(0, 0.12, 0, 0.3, 'metal', '#2c323b', { sy: 0.5 });
    P.box(0, 0.95, 0, 0.6, 0.7, 0.45, 'metal', suit);
    P.box(0, 1.0, 0.24, 0.4, 0.3, 0.04, 'glow', acc, { inten: 1.6 });
    for (const s of [-1, 1]) { P.cyl(s * 0.42, 0.95, 0.05, 0.06, 0.6, 'metal', '#7d8794', { rz: s * 0.3 }); P.box(s * 0.52, 0.63, 0.1, 0.12, 0.12, 0.18, 'metal', '#2c323b'); }
    P.sph(0, 1.48, 0, 0.24, 'metal', '#8e98a6', { sy: 0.8 });
    P.box(0, 1.5, 0.19, 0.3, 0.07, 0.05, 'glow', acc, { inten: 3 });
    P.cyl(0.12, 1.78, 0, 0.015, 0.3, 'metal', '#c0c8d2'); P.sph(0.12, 1.95, 0, 0.04, 'glow', '#ff4040', { inten: 3 });
  } else {
    for (const s of [-1, 1]) {
      P.cyl(s * 0.12, 0.47, 0, 0.095, 0.9, 'matte', suit);
      P.box(s * 0.12, 0.06, 0.04, 0.19, 0.12, 0.3, 'metal', '#262b33');
      P.cyl(s * 0.33, 1.17, 0, 0.07, 0.58, 'matte', suit, { rz: s * 0.12 });
      P.sph(s * 0.36, 0.84, 0.01, 0.07, 'matte', skin);
      P.box(s * 0.25, 1.42, 0, 0.18, 0.1, 0.3, 'metal', spec.pad || '#59616d');
    }
    if (spec.coat) P.cyl(0, 0.98, 0, 0.27, 0.92, 'matte', spec.coat, { rz2: 0.22 });
    if (spec.apron) P.box(0, 0.95, 0.15, 0.34, 0.75, 0.04, 'matte', spec.apron);
    P.cyl(0, 1.2, 0, 0.23, 0.62, 'matte', suit, { rz2: 0.17 });
    P.box(0, 1.3, 0.13, 0.32, 0.26, 0.1, 'metal', spec.plate || shade(suit, -0.3));
    P.cyl(0, 0.92, 0, 0.24, 0.07, 'glow', acc, { inten: 2 });
    P.cyl(0, 1.57, 0, 0.065, 0.1, 'matte', skin);
    P.sph(0, 1.74, 0, 0.15, 'matte', skin, { sy: 1.1 });
    P.sph(-0.05, 1.76, 0.135, 0.02, 'matte', '#15171b'); P.sph(0.05, 1.76, 0.135, 0.02, 'matte', '#15171b');
    if (spec.hat === 'helmet') { P.sph(0, 1.77, 0, 0.2, 'metal', suit, { sy: 1.05 }); P.box(0, 1.76, 0.155, 0.24, 0.08, 0.06, 'glow', acc, { inten: 2.6 }); }
    else if (spec.hat === 'cap') P.sph(0, 1.83, -0.01, 0.16, 'matte', spec.hair || '#2a211c', { sy: 0.6 });
    else if (spec.hat === 'chef') { P.cyl(0, 1.95, 0, 0.13, 0.22, 'matte', '#f4f4f0'); P.sph(0, 2.08, 0, 0.16, 'matte', '#f4f4f0', { sy: 0.55 }); }
    else if (spec.hat === 'hood') P.sph(0, 1.78, -0.03, 0.2, 'matte', spec.hair || '#2a2d33', { sy: 1.15 });
    else P.sph(0, 1.8, -0.02, 0.155, 'matte', spec.hair || '#2a211c', { sy: 0.75 });
    if (spec.prop === 'tablet') P.box(0.36, 0.98, 0.16, 0.18, 0.24, 0.02, 'glow', acc, { rx: -0.7, inten: 1.6 });
    if (spec.prop === 'wrench') P.box(-0.38, 0.75, 0.05, 0.05, 0.45, 0.08, 'metal', '#b8c0ca');
    if (spec.prop === 'scope') P.cyl(0.36, 1.0, 0.1, 0.05, 0.4, 'metal', '#b8c0ca', { rx: 0.5 });
    if (spec.prop === 'blade') P.box(-0.38, 0.85, 0.12, 0.04, 0.9, 0.06, 'glow', acc, { rx: 0.25, inten: 2.2 });
  }
  const g = P.build('mb_npc_' + spec.npcId);
  const s = (spec.h || 1.8) / 1.85; g.scale.setScalar(s);
  return g;
}
function buildPortal(K, color, faceYaw) {
  const P = K.part();
  P.torus(0, 2.4, 0, 2.1, 0.16, 'glow', color, { inten: 2.4 });
  P.torus(0, 2.4, 0, 2.45, 0.09, 'metal', '#3b4352');
  for (const s of [-1, 1]) { P.box(s * 2.55, 1.3, 0, 0.45, 2.6, 0.7, 'metal', '#3b4352'); P.box(s * 2.55, 1.3, 0.36, 0.12, 2.2, 0.04, 'glow', color, { inten: 2.2 }); }
  const g = P.build('mb_portal');
  const mat = K.own(new THREE.MeshBasicMaterial({ map: K.swirlTex, color, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false }), 'mats');
  const disc = new THREE.Mesh(K.discGeo || (K.discGeo = K.own(new THREE.CircleGeometry(2.0, K.lo ? 20 : 36))), mat);
  disc.position.y = 2.4; disc.renderOrder = 3; g.add(disc);
  g.rotation.y = faceYaw || 0;
  return { group: g, disc, mat };
}

// rising steam puffs (soft sprites, per-particle alpha fade); vents: [[x, y, z, height]]
function addSteam(K, scene, vents, o = {}) {
  const PER = K.lo ? 6 : K.hi ? 16 : 12, N = vents.length * PER, sp = new Float32Array(N * 3), col = new Float32Array(N * 4), life = new Float32Array(N), sg = K.own(new THREE.BufferGeometry());
  const c = new THREE.Color(o.color || '#cfd8e2');
  for (let i = 0; i < N; i++) { life[i] = ((i % PER) + hash2(i, 3, 5) * 0.6) / PER; col[i * 4] = c.r; col[i * 4 + 1] = c.g; col[i * 4 + 2] = c.b; }
  sg.setAttribute('position', new THREE.BufferAttribute(sp, 3)); sg.setAttribute('color', new THREE.BufferAttribute(col, 4));
  const steam = new THREE.Points(sg, K.own(new THREE.PointsMaterial({ map: K.softTex, vertexColors: true, size: o.size || 1.5, transparent: true, depthWrite: false, sizeAttenuation: true }), 'mats'));
  steam.frustumCulled = false; steam.name = 'mb_steam'; steam.renderOrder = 2; scene.add(steam);
  const peak = o.alpha || 0.3, speed = o.speed || 0.42;
  K.ups.push((dt, t) => {
    for (let i = 0; i < N; i++) {
      let l = life[i] + dt * speed; if (l > 1) l -= 1; life[i] = l;
      const v = vents[(i / PER) | 0], ph = i * 2.39996, sway = Math.sin(t * 0.9 + ph) * 0.25 * l;
      sp[i * 3] = v[0] + Math.sin(ph) * (0.2 + l * 0.9) + sway; sp[i * 3 + 1] = v[1] + l * (v[3] ?? o.rise ?? 3); sp[i * 3 + 2] = v[2] + Math.cos(ph) * (0.2 + l * 0.9);
      col[i * 4 + 3] = peak * Math.min(1, l * 6) * (1 - l) * (1 - l);
    }
    sg.attributes.position.needsUpdate = true; sg.attributes.color.needsUpdate = true;
  });
  return steam;
}

// ---------------------------------------------------------------------------------------------------------------------
// POI system: chests (instanced, opening lids), secrets (instanced crystals), lore tablets (instanced holo panels),
// NPCs (figure groups + instanced quest markers), portals (groups).
// ---------------------------------------------------------------------------------------------------------------------
// Atmosphere (high only): baked floor field (grime + tinted light pools under every ceiling fixture and practical light), very
// faint additive light shafts in the tall rooms, drifting dust motes. Additive layers fade to BLACK in fog (fog colour would turn
// them into pale cones / sheets in the distance). Costs 2 draw calls (shafts + motes); the field lives in the floor vertex colours.
function fogToBlack(mat, extraVS) {
  mat.onBeforeCompile = (sh) => {
    if (extraVS) extraVS(sh);
    sh.fragmentShader = sh.fragmentShader.replace('#include <fog_fragment>', `#ifdef USE_FOG
  #ifdef FOG_EXP2
    float mbFf = 1.0 - exp(-fogDensity * fogDensity * vFogDepth * vFogDepth);
  #else
    float mbFf = smoothstep(fogNear, fogFar, vFogDepth);
  #endif
  gl_FragColor.rgb *= 1.0 - mbFf;
#endif`);
  };
  mat.customProgramCacheKey = () => 'mbAddFog' + (extraVS ? 'D' : '');
  return mat;
}
function roomOf(K, x, z) { for (let i = K.rooms.length - 1; i >= 0; i--) { const r = K.rooms[i]; if (x >= r.x0 && x <= r.x1 && z >= r.z0 && z <= r.z1) return r; } return null; }
function atmosphere(K, scene, o = {}) {
  if (!K.hi) return;
  const rnd = rng(o.seed || 5151), c = new THREE.Color();
  // 1) baked floor field on every y≈0 floor vertex (floors / contact + wall-AO strips / grates are subdivided on high):
  //    low-frequency grime & wear × light pools under the ceiling fixtures and practical lights (tinted, kept inside their room)
  const pools = [];
  const addPool = (x, z, rad, col, boost) => { const rm = roomOf(K, x, z); if (!rm || rad < 0.6) return; c.set(col); const mx = Math.max(c.r, c.g, c.b, 1e-3); pools.push({ x, z, rad, r2: rad * rad, rm, k: boost, tr: c.r / mx, tg: c.g / mx, tb: c.b / mx }); };
  for (const f of K.fix) addPool(f.x, f.z, f.corridor ? Math.min(2.4, (Math.min(f.room.x1 - f.room.x0, f.room.z1 - f.room.z0)) / 2) : Math.max(2.4, Math.min(4.4, 0.22 * f.h + 1.4)), f.col, f.corridor ? 0.6 : 0.9);
  for (const l of K.lights) addPool(l.x, l.z, Math.min(14, l.dist * 0.26), l.color, 0.3);
  for (const p of o.pools || []) addPool(p[0], p[1], p[2], p[3], p[4] ?? 0.5);
  const byRoom = new Map(); for (const p of pools) { let l = byRoom.get(p.rm); if (!l) byRoom.set(p.rm, l = []); l.push(p); }
  const gs = o.grimeSeed || 3, stains = [...(K.stains || []), ...(o.stains || [])];
  for (const g of K.floorGeos()) {
    const P = g.attributes.position, C = g.attributes.color, Nr = g.attributes.normal; if (!C) continue;
    for (let i = 0; i < P.count; i++) {
      const y = P.getY(i); if (y < -0.01 || y > 0.035 || Nr.getY(i) < 0.9) continue;
      const x = P.getX(i), z = P.getZ(i);
      // grime: broad blotches + finer scuffs (≈0.64 … 1.06, mean ≈0.85)
      let m = 0.66 + 0.36 * fbm2(x / 11 + 0.37, z / 11 + 0.71, gs, 64, 3) + 0.08 * (vnoise(x / 2.3, z / 2.3, gs + 5, 256) - 0.5);
      for (const st of stains) { const dx = x - st[0], dz = z - st[1], d2 = (dx * dx + dz * dz) / (st[2] * st[2]); if (d2 < 1) { const q = 1 - d2; m *= 1 - st[3] * q * q * (0.75 + 0.5 * vnoise(x * 1.7, z * 1.7, gs + 9, 256)); } }
      let fr = 0, fg = 0, fb = 0;
      const pl = byRoom.get(roomOf(K, x, z));
      if (pl) for (const p of pl) { const dx = x - p.x, dz = z - p.z, d2 = dx * dx + dz * dz; if (d2 >= p.r2) continue; const q = 1 - d2 / p.r2, f = q * q * p.k; fr += f * p.tr; fg += f * p.tg; fb += f * p.tb; }
      C.setXYZ(i, C.getX(i) * m * (1 + fr), C.getY(i) * m * (1 + fg), C.getZ(i) * m * (1 + fb));
    }
  }
  // 2) light shafts: open cone shells, lamp colour at the top → black at the floor (additive linear light: keep it ≈0.014)
  const SEG = 14, sp = [], sc = [], si = [];
  const shaft = (x, yT, z, rT, rB, col, a) => {
    c.set(col); const base = sp.length / 3, rings = [[yT, rT, a], [yT * 0.5, (rT + rB) / 2, a * 0.5], [0.05, rB, a * 0.08]];
    for (const [y, rr, k] of rings) for (let i = 0; i < SEG; i++) { const t = i / SEG * PI * 2; sp.push(x + Math.cos(t) * rr, y, z + Math.sin(t) * rr); sc.push(c.r * k, c.g * k, c.b * k); }
    for (let ring = 0; ring < 2; ring++) for (let i = 0; i < SEG; i++) { const a0 = base + ring * SEG + i, a1 = base + ring * SEG + (i + 1) % SEG, b0 = a0 + SEG, b1 = a1 + SEG; si.push(a0, b0, b1, a0, b1, a1); }
  };
  for (const f of K.fix) if (!f.corridor && !f.noShaft && f.h >= 8.5 && rnd() < (o.shaftChance ?? 0.75)) shaft(f.x, f.y, f.z, 0.9, Math.min(3.4, 0.9 + f.h * 0.16), f.col, o.shaftK ?? 0.014);
  for (const sh of o.shafts || []) shaft(...sh);
  if (si.length) {
    const g = K.own(new THREE.BufferGeometry());
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(sp), 3)); g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(sc), 3));
    g.setIndex(new THREE.BufferAttribute(new Uint32Array(si), 1)); g.computeBoundingSphere();
    const m = new THREE.Mesh(g, K.own(fogToBlack(new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide })), 'mats'));
    m.name = 'mb_shafts'; m.renderOrder = 3; m.matrixAutoUpdate = false; scene.add(m);
  }
  // 3) dust motes drifting in the big rooms (one Points cloud, displaced in the vertex shader)
  const mp = [], mc = [];
  for (const r of K.rooms) {
    const h = r.h || 0, w = r.x1 - r.x0, d = r.z1 - r.z0; if (h < 9 || r.corridor) continue;
    const n = Math.min(170, Math.round(w * d / 26)); c.set(r.light || '#dfefff');
    for (let i = 0; i < n; i++) { mp.push(r.x0 + 1 + rnd() * (w - 2), 0.4 + rnd() * (h - 1.2), r.z0 + 1 + rnd() * (d - 2)); const k = 0.25 + rnd() * 0.5; mc.push(c.r * k, c.g * k, c.b * k); }
  }
  if (mp.length) {
    const g = K.own(new THREE.BufferGeometry());
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(mp), 3)); g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(mc), 3)); g.computeBoundingSphere();
    const uT = { value: 0 };
    const mat = K.own(fogToBlack(new THREE.PointsMaterial({ size: 0.09, map: K.softTex, vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }), (sh) => {
      sh.uniforms.uT = uT;
      sh.vertexShader = 'uniform float uT;\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
  transformed += vec3(sin(uT * 0.31 + position.y * 1.3 + position.z * 0.7), sin(uT * 0.23 + position.x * 0.9) * 0.6, cos(uT * 0.27 + position.z * 1.1 + position.x * 0.5)) * 0.45;`);
    }), 'mats');
    const pts = new THREE.Points(g, mat); pts.name = 'mb_motes'; pts.renderOrder = 3; pts.matrixAutoUpdate = false; scene.add(pts);
    K.ups.push((dt, t) => { uT.value = t; });
  }
}

// ---------------------------------------------------------------------------------------------------------------------
// Set dressing (high only). Everything here is floor paint, ceiling-hung or wall-flush detail merged into the world buckets
// (no draw calls, no colliders — gameplay and layout stay identical on every quality). Own random stream (never the layout one).
function pendant(K, x, z, ceil, y, col, room, o = {}) { // hanging lamp: cable, shade, glowing lens; registers a floor pool
  K.cyl(x, (ceil + y) / 2 + 0.3, z, 0.025, ceil - y - 0.6, 'metal', '#2a2e35');
  K.cone(x, y + 0.32, z, o.r || 0.55, 0.55, 'metal', o.shade || '#3a3f48');
  K.cyl(x, y + 0.06, z, (o.r || 0.55) * 0.82, 0.04, 'glow', col, { inten: o.inten || 1.6 });
  K.fix.push({ x, z, y, col, h: ceil, room, noShaft: true });
}
function hazardBand(K, x0, z0, x1, z1, alongX, y = 0.011, step = 0.6) { // painted yellow / black piano-key band on the floor
  const L = alongX ? x1 - x0 : z1 - z0, n = Math.max(1, Math.round(L / step)), d = L / n;
  for (let i = 0; i < n; i++) {
    const a = (alongX ? x0 : z0) + (i + 0.5) * d, col = i % 2 ? '#1c1e22' : '#d9a12e';
    if (alongX) K.box(a, y, (z0 + z1) / 2, d, 0.012, z1 - z0, 'matte', col); else K.box((x0 + x1) / 2, y, a, x1 - x0, 0.012, d, 'matte', col);
  }
}
function doorBands(K, rooms) { // hazard bands on the floor at every room door (inside the room)
  for (const r of rooms) {
    if ((r.style || 'room') !== 'room' || !r.doors) continue;
    for (const s of Object.keys(r.doors)) {
      const si = sideInfo(r, s);
      for (const [a, b] of r.doors[s]) {
        const o0 = WT / 2 + 0.15, o1 = o0 + 0.55;
        const [px0, pz0] = sidePt(si, a + 0.3, o0), [px1, pz1] = sidePt(si, b - 0.3, o1);
        hazardBand(K, Math.min(px0, px1), Math.min(pz0, pz1), Math.max(px0, px1), Math.max(pz0, pz1), si.ax === 'x');
      }
    }
  }
}
function ceilingDucts(K, rooms) { // service ducts + cable trays hung below the ceiling of the big halls
  for (const r of rooms) {
    if ((r.style || 'room') !== 'room' || r.bay || (r.h || 8) < 9) continue;
    const h = r.h, alongX = r.x1 - r.x0 >= r.z1 - r.z0, a0 = (alongX ? r.x0 : r.z0) + 1.2, a1 = (alongX ? r.x1 : r.z1) - 1.2;
    const c0 = alongX ? r.z0 : r.x0, c1 = alongX ? r.z1 : r.x1, y = h - 1.45, dcol = shade(r.wall, -0.32);
    for (const [c, rad] of [[c0 + 3.2, 0.42], [c1 - 3.6, 0.3]]) {
      if (alongX) K.pipe(a0, y, c, a1, y, c, rad, 'metal', dcol); else K.pipe(c, y, a0, c, y, a1, rad, 'metal', dcol);
      for (let u = a0 + 2; u < a1 - 1; u += 6) {
        if (alongX) { K.box(u, y + (h - y) / 2, c, 0.08, h - y, 0.08, 'metal', '#2a2e35'); K.cyl(u, y, c, rad + 0.05, 0.14, 'metal', '#3a414c', { rz: PI / 2 }); }
        else { K.box(c, y + (h - y) / 2, u, 0.08, h - y, 0.08, 'metal', '#2a2e35'); K.cyl(c, y, u, rad + 0.05, 0.14, 'metal', '#3a414c', { rx: PI / 2 }); }
      }
    }
    // cable tray with a status light line under it
    const ct = c0 + 5.2, ty = h - 0.95;
    if (alongX) { K.box((a0 + a1) / 2, ty, ct, a1 - a0, 0.08, 0.7, 'metal', '#2f343c'); K.box((a0 + a1) / 2, ty + 0.1, ct, a1 - a0, 0.12, 0.5, 'matte', '#1d2026'); }
    else { K.box(ct, ty, (a0 + a1) / 2, 0.7, 0.08, a1 - a0, 'metal', '#2f343c'); K.box(ct, ty + 0.1, (a0 + a1) / 2, 0.5, 0.12, a1 - a0, 'matte', '#1d2026'); }
  }
}
function dressIstasyon(K) {
  if (!K.hi) return;
  const d = rng(8181);
  doorBands(K, ISTASYON_ROOMS); ceilingDucts(K, ISTASYON_ROOMS);
  // Merkez Halka: four dark walkway lanes from the dais to the gates (lit edges) + a groove ring
  for (let i = 0; i < 4; i++) {
    const ax = [0, 1, 0, -1][i], az = [1, 0, -1, 0][i], w = 3.2, r0 = 7.4, r1 = 20.4, m = (r0 + r1) / 2, L = r1 - r0;
    const bx = ax * m, bz = az * m, sx = ax ? L : w, sz = ax ? w : L;
    K.box(bx, 0.009, bz, sx, 0.01, sz, 'matte', '#3a434f');
    for (const e of [-1, 1]) K.box(bx + (ax ? 0 : e * (w / 2 + 0.06)), 0.012, bz + (ax ? e * (w / 2 + 0.06) : 0), ax ? L : 0.07, 0.012, ax ? 0.07 : L, 'glow', '#3fe0ff', { inten: 0.7 });
    for (let k = 0; k < 4; k++) { const u = r0 + 2 + k * 3; for (const e of [-1, 1]) K.box(ax * u + (ax ? 0 : e * 0.45), 0.013, az * u + (ax ? e * 0.45 : 0), ax ? 0.18 : 0.75, 0.012, ax ? 0.75 : 0.18, 'glow', '#2a8aa0', { inten: 0.5 + 0.12 * k, ry: e * (ax ? -0.7 : 0.7) * (ax || az) }); }
  }
  K.torus(0, 0.01, 0, 7.0, 0.07, 'matte', '#22272e', { rx: PI / 2 });
  K.torus(0, 0.01, 0, 6.4, 0.025, 'glow', '#3fe0ff', { rx: PI / 2, inten: 0.8 });
  // Gözlem Güvertesi: lounge rugs in front of the benches
  for (const x of [-25, -12, 12, 25]) K.box(x, 0.01, 75.4, 5.6, 0.012, 3.4, 'matte', '#2c3a52');
  // Ana Hangar: taxi lines from the bay to the pads, fuel hoses, wheel chocks, oil stains
  for (const [x, z] of [[-32, -85], [0, -95], [32, -85]]) {
    for (let zz = -113; zz < z - 8; zz += 2.2) K.box(x, 0.011, zz, 0.35, 0.012, 1.2, 'matte', '#e8b23a');
    for (const e of [-1, 1]) K.box(x + e * 8.6, 0.011, z, 0.5, 0.012, 10, 'matte', '#e8b23a');
    for (let k = 0; k < 3; k++) { const a = d() * PI * 2; K.box(x + Math.cos(a) * 5.2, 0.12, z + Math.sin(a) * 5.2, 0.5, 0.24, 0.3, 'matte', '#c9a23a', { ry: a }); }
  }
  for (const [x0, z0, x1, z1] of [[-59, -80, -38.5, -84], [59, -80, 38.5, -84], [-6, -51, -4.2, -88]]) { // hoses lying on the floor
    const mx = (x0 + x1) / 2 + (d() - 0.5) * 3, mz = (z0 + z1) / 2 + (d() - 0.5) * 3;
    K.pipe(x0, 0.08, z0, mx, 0.08, mz, 0.08, 'matte', '#1b1d21'); K.pipe(mx, 0.08, mz, x1, 0.08, z1, 0.08, 'matte', '#1b1d21');
    K.torus(x0, 0.09, z0, 0.55, 0.08, 'matte', '#1b1d21', { rx: PI / 2 });
  }
  K.stains = [[-32, -85, 4.5, 0.32], [0, -95, 5.2, 0.3], [32, -85, 4.2, 0.34], [-20, -70, 2.2, 0.25], [18, -104, 2.6, 0.28], [44, -64, 1.8, 0.25], [-46, -98, 2.4, 0.3],
    [-82.5, 86, 3, 0.25], [-97, 70, 2, 0.22], [-66, 92, 2.4, 0.22], [104, -60, 2, 0.2], [-104, -88, 2.2, 0.2], [0, 0, 9, 0.1]];
  // Yaşam Modülü: warm deck walkway to the tree + pendant lamps over the planters
  K.box(-67.5, 0.01, 0, 27, 0.012, 3.0, 'matte', '#6e5640');
  for (const e of [-1, 1]) K.box(-67.5, 0.012, e * 1.6, 27, 0.012, 0.12, 'glow', '#ffcf8a', { inten: 0.6 });
  const hab = ISTASYON_ROOMS.find((q) => q.name === 'Yaşam Modülü');
  for (const [x, z] of [[-95, -16], [-95, 16], [-73, -16], [-73, 16], [-61, -6], [-61, 6], [-103, -5], [-103, 5]]) pendant(K, x, z, hab.h, 5.4, '#ffd9a0', hab);
  // Enerji Modülü: hazard circles round the generator columns + floor cable runs to the console
  for (const [x, z] of [[-100, 70], [-100, 85], [-100, 100], [-90, 100], [-66, 100], [-66, 88]]) {
    K.torus(x, 0.012, z, 2.75, 0.09, 'matte', '#d9a12e', { rx: PI / 2 });
    const tx = -80 + (x > -80 ? 2 : -2), tz = 84;
    K.pipe(x + Math.sign(tx - x) * 2, 0.1, z, tx, 0.1, tz, 0.1, 'matte', '#1a1c20');
  }
  // Biyo-Laboratuvar: clean-room lanes
  for (const z of [99.5, 100.5]) K.box(82, 0.011, z, 40, 0.012, 0.12, 'glow', '#b78cff', { inten: 0.6 });
}
function dressGemi(K) {
  if (!K.hi) return;
  const d = rng(9191);
  doorBands(K, GEMI_ROOMS); ceilingDucts(K, GEMI_ROOMS);
  // Kargo bölmeleri: loading-lane edge lines in front of the stacks, tie-down rings
  for (const [x0, x1] of [[-93, -17], [17, 93]]) for (const z of [-16.6, 16.6]) {
    for (let x = x0; x < x1; x += 1.5) K.box(x + 0.5, 0.011, z, 1.0, 0.012, 0.22, 'matte', '#e3b53a');
  }
  for (const [x0, x1] of [[-90, -20], [20, 34]]) for (let x = x0; x <= x1; x += 7) for (const z of [-10, 10]) K.torus(x, 0.04, z, 0.22, 0.04, 'metal', '#8c96a3', { rx: PI / 2 });
  hazardBand(K, 36, -16.4, 38, 16.4, false); // low-g boundary in bay B
  // Mürettebat: rugs along the bunk rows, pendant lamps over the mess tables
  const crew = GEMI_ROOMS.find((q) => q.name === 'Mürettebat Kamaraları');
  for (const z of [47.6, 77.4]) K.box(-55, 0.01, z, 70, 0.012, 2.2, 'matte', '#4a3a3a');
  for (const [x, z] of [[-45, 56], [-45, 68], [-30, 56], [-30, 68]]) pendant(K, x, z, crew.h, 4.2, '#ffd8a0', crew, { r: 0.45 });
  // Makine Dairesi: heat-warning ring, overhead pipe runs, scorch marks
  K.torus(0, 0.012, -100, 8.4, 0.12, 'matte', '#d9a12e', { rx: PI / 2 }); K.torus(0, 0.013, -100, 8.9, 0.05, 'glow', '#ff6a2a', { rx: PI / 2, inten: 0.9 });
  for (const [z, y, rad, col] of [[-84.5, 15.2, 0.55, '#6b5a44'], [-86, 14.4, 0.35, '#4a4f58'], [-116, 15.0, 0.5, '#5a4a3a']]) {
    K.pipe(-49, y, z, 49, y, z, rad, 'metal', col);
    for (let x = -42; x <= 42; x += 12) K.box(x, (y + 18) / 2, z, 0.1, 18 - y, 0.1, 'metal', '#2a2e35');
  }
  // Revir: green cross on the floor, Bakım Atölyesi: work-zone bands
  K.box(-55, 0.011, -58, 6, 0.012, 1.6, 'glow', '#2f9a5a', { inten: 0.55 }); K.box(-55, 0.011, -58, 1.6, 0.012, 6, 'glow', '#2f9a5a', { inten: 0.55 });
  for (const [x0, z0, x1, z1] of [[24, -48, 38, -47.4], [44, -48, 58, -47.4], [24, -68.6, 38, -68], [64, -68.6, 78, -68]]) hazardBand(K, x0, z0, x1, z1, true);
  K.stains = [[0, -100, 10, 0.22], [-30, -95, 3, 0.25], [28, -110, 2.6, 0.25], [81, -46, 2.4, 0.3], [31, -57, 3.2, 0.28], [60, -62, 2.4, 0.25],
    [-55, 0, 6, 0.12], [55, 0, 6, 0.1], [-80, -2, 2.2, 0.2], [70, 6, 2, 0.2]];
  for (let i = 0; i < 10; i++) K.stains.push([-90 + d() * 180, -110 + d() * 220, 1 + d() * 2, 0.12 + d() * 0.1]);
}

// Istasyon backdrop (high only): an asteroid belt and a distant sister station beyond the windows / exterior docks (fog-free).
function stationBackdrop(K, scene) {
  if (!K.hi) return;
  const r = rng(6061), N = 150;
  const ag = K.own(new THREE.IcosahedronGeometry(1, 1)), ap = ag.attributes.position;
  for (let i = 0; i < ap.count; i++) { const x = ap.getX(i), y = ap.getY(i), z = ap.getZ(i), k = 0.78 + 0.4 * hash2(Math.round(x * 50), Math.round(y * 50) + Math.round(z * 31), 5); ap.setXYZ(i, x * k, y * k * 0.8, z * k); }
  ag.computeVertexNormals();
  const ast = new THREE.InstancedMesh(ag, K.own(new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.95, metalness: 0.05, flatShading: true, fog: false }), 'mats'), N);
  const dm = new THREE.Object3D(), cc = new THREE.Color();
  for (let i = 0; i < N; i++) {
    const a = r() * PI * 2, rad = 330 + r() * 85, y = -35 + Math.sin(a * 2 + 1) * 28 + (r() - 0.5) * 30;
    dm.position.set(Math.cos(a) * rad, y, Math.sin(a) * rad); dm.rotation.set(r() * 6, r() * 6, r() * 6);
    const sz = 1.2 + Math.pow(r(), 3) * 9; dm.scale.set(sz * (0.8 + r() * 0.6), sz, sz * (0.8 + r() * 0.5)); dm.updateMatrix(); ast.setMatrixAt(i, dm.matrix);
    ast.setColorAt(i, cc.set(['#5d574f', '#6e675d', '#4b4744', '#7a6a58'][i % 4]));
  }
  ast.name = 'mb_asteroids'; ast.frustumCulled = false; scene.add(ast);
  // sister station: torus habitat ring, hub, spokes, docking spine; window lights
  const P = K.part();
  P.torus(0, 0, 0, 34, 3.2, 'metal', '#7d8794');
  for (let i = 0; i < 6; i++) { const a = i * PI / 3; P.pipe(0, 0, 0, Math.cos(a) * 33, Math.sin(a) * 33, 0, 1.1, 'metal', '#6b7584', { capped: true }); }
  P.sph(0, 0, 0, 7, 'metal', '#8c96a3'); P.cyl(0, 0, 0, 2.4, 60, 'metal', '#59616d', { rx: PI / 2 });
  for (const z of [-26, 26]) P.box(0, 0, z, 14, 1.2, 4, 'metal', '#3e4652');
  for (let i = 0; i < 48; i++) { const a = i * PI / 24; P.box(Math.cos(a) * 34, Math.sin(a) * 34, 3.35, 1.6, 0.6, 0.3, 'glow', i % 5 ? '#ffd9a0' : '#7fd8ff', { rz: a, inten: 1.4 }); }
  for (const z of [-30, 30]) P.sph(0, 0, z, 0.9, 'pulse', '#ff5040', { inten: 3 });
  const st = P.build('mb_sister_station');
  st.traverse((m) => { if (m.isMesh) { m.material = K.own(m.material.clone(), 'mats'); m.material.fog = false; m.frustumCulled = false; } });
  st.position.set(-205, 80, 300); st.rotation.set(0.35, -0.6, 0.2); scene.add(st);
  K.ups.push((dt, t) => { ast.rotation.y = t * 0.003; st.rotation.z = 0.2 + t * 0.02; });
}

const TIER = { bronz: { col: '#c07a3c', glow: '#ffae5c', name: 'Bronz Sandık' }, gumus: { col: '#c8d2dc', glow: '#9fe8ff', name: 'Gümüş Sandık' }, altin: { col: '#ffcc33', glow: '#fff07a', name: 'Altın Sandık' } };
function chestRewards(tier, i) {
  if (tier === 'altin') return { crystals: 40 + (i * 7) % 40, gold: 1500 + i * 50, items: { [i % 2 ? 'beceri_kitabi' : 'tier_cekirdek']: 1 + (i % 2) } };
  if (tier === 'gumus') return { gold: 1000 + i * 60, crystals: 10 + (i * 3) % 15, items: { [i % 3 === 0 ? 'kristal_toz' : 'bio_cip']: 2 + (i % 3) } };
  return { gold: 400 + i * 45, items: { bio_cip: 1 + (i % 3) } };
}
function buildPois(K, scene, defs, prefix) {
  const pois = [], byId = new Map(), dummy = new THREE.Object3D(), tmpC = new THREE.Color();
  const H = (x, z) => K.heightAt ? K.heightAt(x, z) : 0;
  const mk = (type, i, x, z, data, extra = {}) => {
    const y = extra.y ?? H(x, z);
    const p = { id: `${prefix}_${type}_${i + 1}`, type, pos: new THREE.Vector3(x, y, z), radius: extra.radius ?? (type === 'portal' ? 3 : 2.2), data, collected: false, collect: () => {} };
    if (type === 'secret') p.hidden = true;
    pois.push(p); byId.set(p.id, p); return p;
  };
  // --- chests
  const chests = defs.chests.map((c, i) => mk('chest', i, c[0], c[1], { name: TIER[c[2]].name, tier: c[2], rewards: chestRewards(c[2], i + (prefix === 'gic' ? 20 : 0)) }));
  const nC = chests.length;
  const cb = K.part();
  cb.box(0, 0.28, 0, 1.0, 0.56, 0.65, 'metal', '#ffffff'); cb.box(0, 0.3, 0, 1.04, 0.1, 0.69, 'metal', '#4a4a4a');
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) cb.box(sx * 0.48, 0.29, sz * 0.3, 0.08, 0.6, 0.08, 'metal', '#5a5a5a');
  const bodyGeo = cb.geom('metal');
  const cl = K.part();
  cl.box(0, 0.11, 0.325, 1.0, 0.22, 0.65, 'metal', '#ffffff'); cl.cyl(0, 0.2, 0.325, 0.3, 1.0, 'metal', '#ffffff', { rz: PI / 2, rz2: 0.3, sy: 0.5 });
  cl.box(0, 0.12, 0.325, 1.04, 0.08, 0.69, 'metal', '#4a4a4a');
  const lidGeo = cl.geom('metal');
  const cg = K.part(); cg.box(0, 0.47, 0.335, 0.16, 0.18, 0.04, 'glow', '#ffffff', { inten: 2.2 }); cg.box(0, 0.6, 0, 1.06, 0.03, 0.71, 'glow', '#ffffff', { inten: 1.4 });
  const glowGeo = cg.geom('glow');
  const bodies = new THREE.InstancedMesh(bodyGeo, K.mats.metal, nC), lids = new THREE.InstancedMesh(lidGeo, K.mats.metal, nC), cglow = new THREE.InstancedMesh(glowGeo, K.mats.glow, nC);
  bodies.name = 'mb_chests'; lids.name = 'mb_chest_lids'; cglow.name = 'mb_chest_glow';
  let beams = null;
  if (!K.lo) { const bg = K.part(); bg.cyl(0, 3.2, 0, 0.22, 6, 'field', '#ffffff', { inten: 0.7 }); beams = new THREE.InstancedMesh(bg.geom('field'), K.mats.field, nC); beams.name = 'mb_chest_beams'; beams.renderOrder = 2; }
  const chestState = chests.map((p, i) => ({ yaw: defs.chests[i][3] ?? 0, open: 0, target: 0, t: 0 }));
  function setChest(i) {
    const p = chests[i], st = chestState[i];
    dummy.position.copy(p.pos); dummy.rotation.set(0, st.yaw, 0); dummy.scale.setScalar(1); dummy.updateMatrix();
    bodies.setMatrixAt(i, dummy.matrix);
    dummy.position.set(p.pos.x - Math.sin(st.yaw) * 0.325, p.pos.y + 0.56, p.pos.z - Math.cos(st.yaw) * 0.325);
    dummy.rotation.set(-st.open * 1.9, st.yaw, 0, 'YXZ'); dummy.updateMatrix(); lids.setMatrixAt(i, dummy.matrix);
    dummy.position.copy(p.pos); dummy.rotation.set(0, st.yaw, 0); dummy.scale.setScalar(st.open > 0.05 ? 0 : 1); dummy.updateMatrix();
    cglow.setMatrixAt(i, dummy.matrix); if (beams) beams.setMatrixAt(i, dummy.matrix);
    dummy.scale.setScalar(1);
  }
  chests.forEach((p, i) => {
    const t = TIER[p.data.tier];
    bodies.setColorAt(i, tmpC.set(t.col)); lids.setColorAt(i, tmpC.set(t.col)); cglow.setColorAt(i, tmpC.set(t.glow)); if (beams) beams.setColorAt(i, tmpC.set(t.glow));
    setChest(i);
    p.collect = (o = {}) => { if (p.collected) return false; p.collected = true; chestState[i].target = 1; if (o.instant) { chestState[i].open = 1; setChest(i); markInst(); } return true; };
  });
  const markInst = () => { bodies.instanceMatrix.needsUpdate = true; lids.instanceMatrix.needsUpdate = true; cglow.instanceMatrix.needsUpdate = true; if (beams) beams.instanceMatrix.needsUpdate = true; };
  scene.add(bodies, lids, cglow); if (beams) scene.add(beams);
  for (const m of [bodies, lids, cglow, beams]) if (m) { m.frustumCulled = false; }

  // --- secrets
  const secrets = defs.secrets.map((s, i) => mk('secret', i, s.x, s.z, { name: s.name, hint: s.hint, hidden: true, rewards: s.rewards || { crystals: 30 + i * 5, gold: 800 } }, { radius: 1.6 }));
  const sg = K.part(); sg.oct(0, 0, 0, 0.22, 'glow', '#ffffff', { sy: 1.6, inten: 1.6 }); sg.oct(0, 0, 0, 0.12, 'glow', '#ffffff', { ry: 0.8, sy: 2.2, inten: 2.4 });
  const sMesh = new THREE.InstancedMesh(sg.geom('glow'), K.mats.glow, Math.max(1, secrets.length)); sMesh.name = 'mb_secrets'; sMesh.frustumCulled = false;
  const sState = secrets.map(() => ({ s: 1, target: 1 }));
  secrets.forEach((p, i) => { sMesh.setColorAt(i, tmpC.set(defs.secretColor || '#7ff0ff')); p.collect = (o = {}) => { if (p.collected) return false; p.collected = true; sState[i].target = 0; if (o.instant) sState[i].s = 0; return true; }; });
  if (!secrets.length) sMesh.count = 0;
  scene.add(sMesh);

  // --- lore tablets (pedestal static, panel instanced)
  const lore = defs.lore.map((l, i) => {
    const y = H(l.x, l.z);
    K.box(l.x, y + 0.5, l.z, 0.55, 1.0, 0.35, 'metal', '#39414d', { ry: l.yaw || 0 });
    K.box(l.x, y + 1.02, l.z, 0.75, 0.06, 0.5, 'metal', '#2a3038', { ry: l.yaw || 0 });
    K.cyl(l.x, y + 0.03, l.z, 0.6, 0.06, 'glow', '#ffb547', { inten: 1.4 });
    return mk('lore', i, l.x, l.z, { title: l.title, text: l.text });
  });
  const lk = K.has('holo') ? 'holo' : 'glow', lg = K.part(); lg.box(0, 0, 0, 0.9, 0.6, 0.02, lk, '#ffffff', { inten: 1.1 }); lg.box(0, 0.33, 0, 0.9, 0.03, 0.03, lk, '#ffffff', { inten: 1.6 });
  const lMesh = new THREE.InstancedMesh(lg.geom(lk), K.mats[lk], Math.max(1, lore.length)); lMesh.name = 'mb_lore'; lMesh.frustumCulled = false;
  lore.forEach((p, i) => { lMesh.setColorAt(i, tmpC.set('#ffb547')); p.collect = () => { if (p.collected) return false; p.collected = true; lMesh.setColorAt(i, tmpC.set('#7a6a52')); lMesh.instanceColor.needsUpdate = true; return true; }; });
  scene.add(lMesh);

  // --- NPCs
  const npcH = defs.npcs.map((n) => n.h || 1.8);
  const npcs = defs.npcs.map((n, i) => {
    const p = mk('npc', i, n.x, n.z, { npcId: n.npcId, name: n.name, title: n.title, questId: n.questId, lines: n.lines, quest: n.quest });
    const fig = buildNPCFigure(K, n);
    fig.position.copy(p.pos); fig.rotation.y = n.yaw || 0; scene.add(fig);
    p.object = fig;
    p.collect = () => false;
    return { p, fig, yaw: n.yaw || 0, phase: i * 1.7 };
  });
  const mg = K.part(); mg.oct(0, 0, 0, 0.16, 'glow', '#ffffff', { sy: 1.8, inten: 2.6 });
  const nMesh = new THREE.InstancedMesh(mg.geom('glow'), K.mats.glow, Math.max(1, npcs.length)); nMesh.name = 'mb_npc_markers'; nMesh.frustumCulled = false;
  npcs.forEach((n, i) => nMesh.setColorAt(i, tmpC.set('#ffd84a')));
  scene.add(nMesh);

  // --- portals
  const portals = defs.portals.map((d, i) => {
    const p = mk('portal', i, d.x, d.z, { name: d.name, desc: d.desc, level: d.level, rewards: d.rewards, battle: d.battle, config: d.battle });
    const y = p.pos.y;
    K.cyl(d.x, y + 0.06, d.z, 3.0, 0.12, 'metal', '#2c323d'); K.torus(d.x, y + 0.13, d.z, 2.7, 0.06, 'glow', d.color, { rx: PI / 2, inten: 2 });
    const pt = buildPortal(K, d.color, d.yaw || 0); pt.group.position.copy(p.pos); scene.add(pt.group);
    p.object = pt.group;
    p.collect = () => { if (p.collected) return false; p.collected = true; pt.mat.opacity = 0.35; return true; };
    return pt;
  });

  // animation state & update (allocation-free)
  function update(dt, t, fx, fz, hasF) {
    let dirty = false;
    for (let i = 0; i < nC; i++) {
      const st = chestState[i];
      if (st.open !== st.target) { st.open = Math.min(st.target, st.open + dt * 1.8); setChest(i); dirty = true; }
    }
    if (dirty) markInst();
    for (let i = 0; i < secrets.length; i++) {
      const st = sState[i], p = secrets[i];
      if (st.s !== st.target) st.s = Math.max(0, st.s - dt * 2.5);
      dummy.position.set(p.pos.x, p.pos.y + 0.75 + Math.sin(t * 2 + i) * 0.12, p.pos.z);
      dummy.rotation.set(0, t * 1.5 + i, 0); dummy.scale.setScalar(st.s * (0.85 + 0.15 * Math.sin(t * 4 + i * 2))); dummy.updateMatrix();
      sMesh.setMatrixAt(i, dummy.matrix);
    }
    if (secrets.length) sMesh.instanceMatrix.needsUpdate = true;
    for (let i = 0; i < lore.length; i++) {
      const p = lore[i], yaw = defs.lore[i].yaw || 0;
      dummy.position.set(p.pos.x, p.pos.y + 1.55 + Math.sin(t * 1.3 + i) * 0.05, p.pos.z); dummy.rotation.set(-0.25, yaw, 0, 'YXZ'); dummy.scale.setScalar(1); dummy.updateMatrix();
      lMesh.setMatrixAt(i, dummy.matrix);
    }
    if (lore.length) lMesh.instanceMatrix.needsUpdate = true;
    for (let i = 0; i < npcs.length; i++) {
      const n = npcs[i], f = n.fig;
      f.scale.y = f.scale.x * (1 + Math.sin(t * 1.6 + n.phase) * 0.012);
      let target = n.yaw;
      if (hasF) { const dx = fx - n.p.pos.x, dz = fz - n.p.pos.z; if (dx * dx + dz * dz < 64) target = Math.atan2(dx, dz); }
      let d = target - f.rotation.y; d = Math.atan2(Math.sin(d), Math.cos(d)); f.rotation.y += d * Math.min(1, dt * 4);
      dummy.position.set(n.p.pos.x, n.p.pos.y + npcH[i] + 0.55 + Math.sin(t * 2.2 + n.phase) * 0.1, n.p.pos.z); dummy.rotation.set(0, t * 2, 0); dummy.scale.setScalar(1); dummy.updateMatrix();
      nMesh.setMatrixAt(i, dummy.matrix);
    }
    if (npcs.length) nMesh.instanceMatrix.needsUpdate = true;
    for (let i = 0; i < portals.length; i++) { const pt = portals[i]; pt.disc.rotation.z = -t * (1.2 + i * 0.1); pt.disc.scale.setScalar(1 + Math.sin(t * 3 + i) * 0.03); }
  }
  update(0, 0, 0, 0, false);
  return { pois, byId, update };
}

// automatic sliding doors (instanced leaves)
function buildDoors(K, scene) {
  const list = K.doors; if (!list.length) return null;
  const dg = K.part(); dg.box(0, 0.5, 0, 1, 1, 1, 'metal', '#ffffff'); dg.box(0, 0.5, 0, 0.08, 0.96, 1.08, 'metal', '#3a3f48');
  const mesh = new THREE.InstancedMesh(dg.geom('metal'), K.mats.metal, list.length * 2); mesh.name = 'mb_doors'; mesh.frustumCulled = false;
  // lit band across each leaf + a bright edge where the leaves meet (shares the leaf matrices)
  const bg = K.part(); bg.box(0, 0.62, 0, 1.03, 0.025, 1.06, 'glow', '#ffffff', { inten: 1.3 }); bg.box(0, 0.3, 0, 1.03, 0.012, 1.06, 'glow', '#ffffff', { inten: 0.8 });
  const bandGeo = bg.geom('glow');
  const band = new THREE.InstancedMesh(bandGeo, K.mats.glow, list.length * 2); band.name = 'mb_door_bands'; band.frustumCulled = false;
  const dummy = new THREE.Object3D(), c = new THREE.Color();
  function place(i) {
    const d = list[i], w = (d.b - d.a) / 2, slide = d.open * (w - 0.15);
    for (let k = 0; k < 2; k++) {
      const s = k ? 1 : -1, mid = (d.a + d.b) / 2, u = mid + s * (w / 2 + slide);
      if (d.si.ax === 'x') { dummy.position.set(u, 0, d.si.f); dummy.scale.set(w, d.dh, 0.3); }
      else { dummy.position.set(d.si.f, 0, u); dummy.scale.set(0.3, d.dh, w); }
      dummy.rotation.set(0, 0, 0); dummy.updateMatrix(); mesh.setMatrixAt(i * 2 + k, dummy.matrix); band.setMatrixAt(i * 2 + k, dummy.matrix);
    }
  }
  list.forEach((d, i) => { c.set(d.color); mesh.setColorAt(i * 2, c); mesh.setColorAt(i * 2 + 1, c); c.set(d.trim || '#3fe0ff'); band.setColorAt(i * 2, c); band.setColorAt(i * 2 + 1, c); d.cx = d.si.ax === 'x' ? (d.a + d.b) / 2 : d.si.f; d.cz = d.si.ax === 'x' ? d.si.f : (d.a + d.b) / 2; place(i); });
  scene.add(mesh); if (!K.lo) scene.add(band);
  return {
    mesh,
    update(dt, fx, fz, hasF) {
      let dirty = false;
      for (let i = 0; i < list.length; i++) {
        const d = list[i];
        const target = hasF ? (((fx - d.cx) ** 2 + (fz - d.cz) ** 2) < 81 ? 1 : 0) : 1;
        if (d.open !== target) { d.open = target > d.open ? Math.min(1, d.open + dt * 2.2) : Math.max(0, d.open - dt * 1.4); place(i); dirty = true; }
      }
      if (dirty) { mesh.instanceMatrix.needsUpdate = true; band.instanceMatrix.needsUpdate = true; }
    },
  };
}

// ---------------------------------------------------------------------------------------------------------------------
// Assemble: shared tail of both builders
function assemble(K, scene, defs, prefix, extra) {
  // height / gravity / region functions (bound before POIs so they can sample floor height)
  const H = K.heights, G = K.gzones, Z = K.zones.slice().sort((a, b) => b.prio - a.prio);
  K.heightAt = (x, z) => {
    let h = 0;
    for (let i = 0; i < H.length; i++) {
      const r = H[i]; if (x < r.x0 || x > r.x1 || z < r.z0 || z > r.z1) continue;
      const v = r.axis === 'x' ? r.h0 + (r.h1 - r.h0) * ((x - r.x0) / (r.x1 - r.x0)) : r.axis === 'z' ? r.h0 + (r.h1 - r.h0) * ((z - r.z0) / (r.z1 - r.z0)) : r.h0;
      if (v > h) h = v;
    }
    return h;
  };
  const gravityAt = (x, z) => {
    let g = 1;
    for (let i = 0; i < G.length; i++) {
      const zn = G[i];
      const d = zn.r ? zn.r - Math.hypot(x - zn.x, z - zn.z) : Math.min(x - zn.x0, zn.x1 - x, z - zn.z0, zn.z1 - z);
      if (d <= 0) continue;
      const v = 1 + (zn.g - 1) * (d >= 3 ? 1 : d / 3);
      if (v < g) g = v;
    }
    return g;
  };
  const regionAt = (x, z) => { for (const zn of Z) if (x >= zn.x0 && x <= zn.x1 && z >= zn.z0 && z <= zn.z1) return zn.name; return extra.outside || 'Uzay'; };

  const P = buildPois(K, scene, defs, prefix);
  K.finish(scene);
  const doors = buildDoors(K, scene);

  // lights by quality budget (first = most important)
  const maxL = K.lo ? 1 : K.hi ? 7 : 3;
  const lights = [];
  K.lights.slice().sort((a, b) => b.prio - a.prio).slice(0, maxL).forEach((l) => { const pl = new THREE.PointLight(l.color, l.intensity, l.dist, 2); pl.position.set(l.x, l.y, l.z); scene.add(pl); lights.push(pl); });

  let time = 0;
  const focus = { x: 0, z: 0 };
  function update(dt, t, f) {
    dt = Number.isFinite(dt) ? Math.min(Math.max(dt, 0), 0.1) : 0.016;
    time = Number.isFinite(t) ? t : time + dt;
    let hasF = false;
    if (f) { const p = f.isVector3 ? f : (f.pos || f.position || f); if (p && Number.isFinite(p.x) && Number.isFinite(p.z)) { focus.x = p.x; focus.z = p.z; hasF = true; } }
    // animated material pulses (shared materials)
    const pv = 0.65 + 0.35 * Math.sin(time * 2.4); K.mats.pulse.color.setScalar(pv);
    const fv = (Math.sin(time * 37) > 0.92 || Math.sin(time * 5.3) > 0.97) ? 0.25 : 1; K.mats.flick.color.setScalar(fv);
    K.mats.field.opacity = 0.24 + 0.08 * Math.sin(time * 3.1);
    for (let i = 0; i < K.ups.length; i++) K.ups[i](dt, time, focus.x, focus.z, hasF);
    P.update(dt, time, focus.x, focus.z, hasF);
    doors?.update(dt, focus.x, focus.z, hasF);
  }
  let disposed = false;
  function dispose() {
    if (disposed) return; disposed = true;
    scene.traverse((o) => { if (o.isInstancedMesh) o.dispose?.(); });
    for (const g of K.owned.geos) g.dispose?.();
    for (const m of K.owned.mats) m.dispose?.();
    for (const t of K.owned.texs) t.dispose?.();
    for (const l of lights) l.dispose?.();
    scene.clear();
  }
  function collectPoi(id, o) { const p = P.byId.get(id); return p ? p.collect(o || {}) : false; }
  update(0, 0, null);
  return {
    scene, colliders: K.colliders, heightAt: K.heightAt, gravityAt, regionAt, spawn: extra.spawn, spawnYaw: extra.spawnYaw || 0,
    // dev screenshots only: globalThis.__NL_MAPB_VIEW = { ist: [x, z, yaw], gic: [...] } moves the spawn (never set in the game)
    ...((dv) => dv ? { spawn: new THREE.Vector3(dv[0], 0, dv[1]), spawnYaw: dv[2] || 0 } : {})(globalThis.__NL_MAPB_VIEW && globalThis.__NL_MAPB_VIEW[prefix]),
    pois: P.pois, bounds: extra.bounds, zones: K.zones.map((z) => ({ name: z.name, x0: z.x0, z0: z.z0, x1: z.x1, z1: z.z1 })), landmarks: K.landmarks,
    farHint: extra.farHint || 500, quality: K.q, update, collectPoi, dispose,
  };
}
function baseScene(bg, fogColor, near, far) {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(bg);
  scene.fog = new THREE.Fog(fogColor, near, far);
  return scene;
}

// =====================================================================================================================
// ISTASYON — Ufuk-9 Uzay İstasyonu
// =====================================================================================================================
const ST = { wall: '#b9c4d1', floor: '#6f7a87', trim: '#3fe0ff' };
const ISTASYON_ROOMS = [
  { name: 'Merkez Halka', x0: -22, z0: -22, x1: 22, z1: 22, h: 14, doors: { N: [[-4, 4]], S: [[-5, 5]], E: [[-4, 4]], W: [[-4, 4]] }, light: '#d8f6ff', wall: '#9eaab9', floor: '#5a6572' },
  { name: 'Kuzey Geçidi', x0: -4, z0: 22, x1: 4, z1: 50, h: 6, open: 'NS', style: 'corridor' },
  { name: 'Gözlem Güvertesi', x0: -45, z0: 50, x1: 45, z1: 105, h: 12, doors: { S: [[-4, 4]], E: [[70, 80]], W: [[70, 80]] }, window: 'N', wall: '#a9b4c3', floor: '#5e6876', trim: '#7fd8ff' },
  { name: 'Laboratuvar Geçidi', x0: 45, z0: 70, x1: 55, z1: 80, h: 6, open: 'EW', style: 'corridor', trim: '#b78cff' },
  { name: 'Biyo-Laboratuvar', x0: 55, z0: 55, x1: 110, z1: 110, h: 9, doors: { W: [[70, 80]], S: [[78, 86]] }, wall: '#dfe6ee', floor: '#8a95a2', trim: '#b78cff', light: '#f3ecff' },
  { name: 'Laboratuvar Bağlantısı', x0: 78, z0: 35, x1: 86, z1: 55, h: 6, open: 'NS', style: 'corridor', trim: '#b78cff' },
  { name: 'Sıfır-G Kubbesi', x0: 52, z0: -35, x1: 115, z1: 35, h: 16, doors: { W: [[-4, 4]], N: [[78, 86]], S: [[78, 86]] }, wall: '#3e4a63', floor: '#4a5468', trim: '#66b3ff', light: '#bcdcff' },
  { name: 'Doğu Geçidi', x0: 22, z0: -4, x1: 52, z1: 4, h: 6, open: 'EW', style: 'corridor', window: 'NS' },
  { name: 'Kilit Geçidi A', x0: 78, z0: -55, x1: 86, z1: -35, h: 6, open: 'NS', style: 'corridor', trim: '#ffb347' },
  { name: 'Hava Kilidi A', x0: 68, z0: -85, x1: 95, z1: -55, h: 8, doors: { N: [[78, 86]], W: [[-74, -66]], E: [[-74, -66]] }, wall: '#8e98a5', trim: '#ffb347', doorColor: '#d9a23a' },
  { name: 'Dış Gövde İskelesi', x0: 95, z0: -112, x1: 118, z1: -40, style: 'exterior', doors: { W: [[-74, -66]] }, wall: '#8c96a3', floor: '#4d5562', trim: '#ffb347' },
  { name: 'Hangar Doğu Geçidi', x0: 60, z0: -74, x1: 68, z1: -66, h: 6, open: 'EW', style: 'corridor', trim: '#ffb347' },
  { name: 'Ana Hangar', x0: -60, z0: -115, x1: 60, z1: -50, h: 22, doors: { N: [[-5, 5]], E: [[-74, -66]], W: [[-74, -66]] }, bay: 'S', wall: '#66707d', floor: '#555e6a', trim: '#ffb347', light: '#fff1d6', ribs: 8 },
  { name: 'Güney Geçidi', x0: -5, z0: -50, x1: 5, z1: -22, h: 7, open: 'NS', style: 'corridor', trim: '#ffb347' },
  { name: 'Batı Geçidi', x0: -52, z0: -4, x1: -22, z1: 4, h: 6, open: 'EW', style: 'corridor', window: 'NS', trim: '#7dffb0' },
  { name: 'Yaşam Modülü', x0: -115, z0: -35, x1: -52, z1: 35, h: 10, doors: { E: [[-4, 4]], N: [[-86, -78]], S: [[-86, -78]] }, wall: '#e2ddd0', floor: '#7d7566', trim: '#7dffb0', light: '#fff4dc' },
  { name: 'Enerji Bağlantısı', x0: -86, z0: 35, x1: -78, z1: 55, h: 6, open: 'NS', style: 'corridor', trim: '#ff7a2f' },
  { name: 'Enerji Modülü', x0: -110, z0: 55, x1: -55, z1: 110, h: 12, doors: { S: [[-86, -78]], E: [[70, 80]] }, wall: '#4a505b', floor: '#3f4550', trim: '#ff7a2f', light: '#ffe1c8' },
  { name: 'Enerji Geçidi', x0: -55, z0: 70, x1: -45, z1: 80, h: 6, open: 'EW', style: 'corridor', trim: '#ff7a2f' },
  { name: 'Kilit Geçidi B', x0: -86, z0: -55, x1: -78, z1: -35, h: 6, open: 'NS', style: 'corridor', trim: '#ffb347' },
  { name: 'Hava Kilidi B', x0: -95, z0: -85, x1: -68, z1: -55, h: 8, doors: { N: [[-86, -78]], E: [[-74, -66]], W: [[-74, -66]] }, wall: '#8e98a5', trim: '#ffb347', doorColor: '#d9a23a' },
  { name: 'Hangar Batı Geçidi', x0: -68, z0: -74, x1: -60, z1: -66, h: 6, open: 'EW', style: 'corridor', trim: '#ffb347' },
  { name: 'Kapsül İskelesi', x0: -118, z0: -112, x1: -95, z1: -40, style: 'exterior', doors: { E: [[-74, -66]] }, wall: '#8c96a3', floor: '#4d5562', trim: '#ffb347' },
];

const ISTASYON_NPCS = [
  { npcId: 'ist_selvi', name: 'Selvi Aras', title: 'Komutan Yardımcısı', questId: 'qb_1', x: 6, z: 8, yaw: PI, suit: '#2f4f7a', accent: '#3fe0ff', hat: 'cap', hair: '#3b2a20', prop: 'tablet',
    lines: ['Ufuk-9\'a hoş geldin. Burası Merkez Halka; bütün modüller buraya bağlanır.', 'Hangardan gelen alarmlar susmuyor. Demir Lejyon\'un keşif birlikleri içeri sızmış olabilir.', 'Hangar kapısındaki portalı kullan ve onları temizle. Döndüğünde rapor bekliyorum.'],
    quest: { title: 'Güvenlik Taraması', desc: 'Hangara sızan Demir Lejyon birliğini temizle.', steps: [{ type: 'go', poi: 'ist_portal_1', text: 'Hangardaki ihlal portalına git' }, { type: 'defeat', poi: 'ist_portal_1', text: 'Sızan robotları yok et' }, { type: 'talk', poi: 'ist_npc_1', text: 'Selvi Aras\'a rapor ver' }] } },
  { npcId: 'ist_doruk', name: 'Doruk Tan', title: 'Enerji Mühendisi', questId: 'qb_2', x: -80, z: 76, yaw: 0, suit: '#7a4a2a', accent: '#ff7a2f', hat: 'helmet', prop: 'wrench',
    lines: ['Kondansatör kolonları dengesiz çalışıyor; iki yedek enerji hücresi kayıp.', 'Biri bu modülde, diğeri Hava Kilidi B\'deki dolapların oraya bırakılmış olmalı.', 'Hücreleri bulursan istasyonun ışıkları bir daha titremez.'],
    quest: { title: 'Kayıp Enerji Hücreleri', desc: 'İki yedek enerji hücresinin bulunduğu sandıkları aç.', steps: [{ type: 'collect', poi: 'ist_chest_12', text: 'Enerji Modülündeki sandığı aç' }, { type: 'collect', poi: 'ist_chest_14', text: 'Hava Kilidi B\'deki sandığı aç' }, { type: 'talk', poi: 'ist_npc_2', text: 'Doruk Tan\'a hücreleri götür' }] } },
  { npcId: 'ist_ilgaz', name: 'Ilgaz Mor', title: 'Gökbilimci', questId: 'qb_3', x: -10, z: 97, yaw: PI, suit: '#3a2f5a', accent: '#c59bff', hat: 'none', hair: '#c9c2b8', prop: 'scope',
    lines: ['Şu gezegene bak... Telvara. Halkaları her gece başka bir renge bürünür.', 'Eski bir yıldız haritası kayboldu. Teleskopların arkasına düşürmüş olabilirim.', 'Haritayı ve güvertedeki kayıt tabletini bulursan bir sonraki tutulmayı hesaplayabilirim.'],
    quest: { title: 'Kayıp Yıldız Haritası', desc: 'Gözlem güvertesindeki gizli yıldız haritasını ve kayıt tabletini bul.', steps: [{ type: 'collect', poi: 'ist_secret_1', text: 'Kayıp yıldız haritasını bul' }, { type: 'go', poi: 'ist_lore_2', text: 'Gözlem kaydını oku' }, { type: 'talk', poi: 'ist_npc_3', text: 'Ilgaz Mor\'a dön' }] } },
  { npcId: 'ist_erkin', name: 'Erkin Sarp', title: 'Hangar Pilotu', questId: 'qb_4', x: -20, z: -70, yaw: PI / 2, suit: '#6a2a2a', accent: '#ffb347', hat: 'helmet', prop: 'none',
    lines: ['Serçe benim gözbebeğim, ama sol motoru öksürüyor.', 'Yedek parçalar hangar sandıklarında. İki tanesi yeter.', 'Bir gün seni de yörünge turuna çıkaracağım, söz.'],
    quest: { title: 'Serçe\'nin Parçaları', desc: 'Hangardaki iki sandıktan motor parçalarını topla.', steps: [{ type: 'collect', poi: 'ist_chest_9', text: 'Batı istifindeki sandığı aç' }, { type: 'collect', poi: 'ist_chest_10', text: 'Doğu kapısındaki sandığı aç' }, { type: 'talk', poi: 'ist_npc_4', text: 'Parçaları Erkin Sarp\'a ver' }] } },
  { npcId: 'ist_nehir', name: 'Nehir Ece', title: 'Bahçe Sorumlusu', questId: 'qb_5', x: -64, z: 6, yaw: -PI / 2, suit: '#3f6a3a', accent: '#7dffb0', hat: 'cap', hair: '#6a3a1e', apron: '#8a6a3a', prop: 'none',
    lines: ['Bu bahçe tüm istasyonun oksijeninin üçte birini üretiyor.', 'Nadir tohum kapsüllerimden biri yuvarlanıp kayboldu. Saksıların dibine bakmayı unutma.', 'Bir de batı kamarasının yanındaki sandıkta gübre kartuşları vardı.'],
    quest: { title: 'Kayıp Tohumlar', desc: 'Kayıp tohum kapsülünü ve gübre kartuşlarını bul.', steps: [{ type: 'collect', poi: 'ist_secret_5', text: 'Tohum kapsülünü bul' }, { type: 'collect', poi: 'ist_chest_11', text: 'Kamara yanındaki sandığı aç' }, { type: 'talk', poi: 'ist_npc_5', text: 'Nehir Ece\'ye geri dön' }] } },
  { npcId: 'ist_lale', name: 'Dr. Lale Kıvanç', title: 'Biyolog', questId: 'qb_6', x: 70, z: 78, yaw: -PI / 2, suit: '#d8dee6', accent: '#b78cff', coat: '#f2f5f8', hat: 'none', hair: '#1e1a18', prop: 'tablet',
    lines: ['Kovan örneği tankını kırdı ve bir boyut çatlağından kaçtı!', 'Laboratuvardaki portal onun izini taşıyor. Önce onu durdur.', 'Sonra sunucu raflarının arkasına düşen veri çekirdeğimi bulmam lazım.'],
    quest: { title: 'Kaçan Örnek', desc: 'Kaçan kovan örneğini yakala ve kayıp veri çekirdeğini bul.', steps: [{ type: 'defeat', poi: 'ist_portal_2', text: 'Kovan sızıntısını durdur' }, { type: 'collect', poi: 'ist_secret_2', text: 'Veri çekirdeğini bul' }, { type: 'talk', poi: 'ist_npc_6', text: 'Dr. Lale Kıvanç\'a haber ver' }] } },
  { npcId: 'ist_bora', name: 'Bora Işık', title: 'Hava Kilidi Görevlisi', questId: 'qb_7', x: 88, z: -62, yaw: PI, suit: '#c9a23a', accent: '#ffb347', hat: 'helmet', prop: 'wrench',
    lines: ['Dış gövdeye çıkmadan önce kalkanın yeşil yandığından emin ol.', 'Dışarıda yerçekimi yarı yarıya; zıplarken dikkatli ol.', 'Anten çanağının yanında hasar kaydı var. Onu oku, sonra uç sandıktaki onarım kitini getir.'],
    quest: { title: 'Dış Gövde Onarımı', desc: 'Dış gövde iskelesindeki hasar kaydını oku ve onarım kitini al.', steps: [{ type: 'go', poi: 'ist_lore_4', text: 'Dış gövdedeki hasar kaydını oku' }, { type: 'collect', poi: 'ist_chest_8', text: 'Onarım kiti sandığını aç' }, { type: 'talk', poi: 'ist_npc_7', text: 'Bora Işık\'a dön' }] } },
  { npcId: 'ist_mira', name: 'Mira Toprak', title: 'Sıfır-G Eğitmeni', questId: 'qb_8', x: 60, z: 8, yaw: PI / 2, suit: '#2a5a7a', accent: '#66b3ff', hat: 'none', hair: '#d0a060', prop: 'none',
    lines: ['Kubbede yerçekimi normalin üçte biri. Bir zıplayışta tavana yaklaşırsın!', 'Güneybatıdaki basamak sütunlarının tepesine çık, orada bir eğitim nişanı sakladım.', 'Sonra kubbedeki boşluk fısıltısını sustur; o yankılar öğrencilerimi korkutuyor.'],
    quest: { title: 'Sıfır-G Eğitimi', desc: 'Basamak sütunlarının tepesindeki nişanı al ve boşluk portalını kapat.', steps: [{ type: 'collect', poi: 'ist_secret_7', text: 'Sütunların tepesindeki nişanı al' }, { type: 'defeat', poi: 'ist_portal_3', text: 'Boşluk Fısıltısı portalını kapat' }, { type: 'talk', poi: 'ist_npc_8', text: 'Mira Toprak\'a dön' }] } },
];

function wave(list, lvl) { return { enemies: list.map(([id, c, el]) => ({ id, level: lvl, count: c, ...(el ? { elite: true } : {}) })) }; }
const ISTASYON_PORTALS = [
  { name: 'Hangar İhlali', desc: 'Demir Lejyon keşif birliği hangara sızdı.', x: 20, z: -106, yaw: 0, color: '#ff8a3a', level: 14, rewards: { gold: 1200, crystals: 20, items: { bio_cip: 3 } },
    battle: { mode: 'explore', title: 'Hangar İhlali', arena: 'uzay', enemyLevel: 14, objective: 'kill', waves: [wave([['m_robot', 4], ['m_drone', 2]], 14), wave([['m2_kalkan_birimi', 2], ['m_robot', 3]], 15), wave([['e_komutan', 1, true], ['m_drone', 2]], 16)] } },
  { name: 'Kovan Sızıntısı', desc: 'Kaçan kovan örneği yuvasını büyütüyor.', x: 96, z: 66, yaw: -PI / 2, color: '#9dff5a', level: 18, rewards: { gold: 1500, crystals: 25, items: { kristal_toz: 2 } },
    battle: { mode: 'explore', title: 'Kovan Sızıntısı', arena: 'lab', enemyLevel: 18, objective: 'kill', waves: [wave([['m_bocek', 5]], 18), wave([['m2_igne_ari', 3], ['m2_asit_tukuren', 2]], 19), wave([['e2_kovan_muhafizi', 1, true], ['m2_siskin_kese', 2]], 20)] } },
  { name: 'Boşluk Fısıltısı', desc: 'Sıfır-G kubbesinde boşluktan yankılar geliyor.', x: 108, z: 0, yaw: -PI / 2, color: '#b07bff', level: 22, rewards: { gold: 1800, crystals: 30, items: { beceri_kitabi: 1 } },
    battle: { mode: 'explore', title: 'Boşluk Fısıltısı', arena: 'uzay', enemyLevel: 22, objective: 'kill', modifiers: { enemyAtk: 1.1 }, waves: [wave([['m2_bosluk_ruhu', 4]], 22), wave([['m2_bosluk_ruhu', 3], ['m2_hiclik_sifacisi', 2]], 23), wave([['e2_bosluk_kahini', 1, true], ['m2_bosluk_ruhu', 2]], 24)] } },
  { name: 'Demir İmparatorun Gölgesi', desc: 'Hangarın derinliklerinde dev bir imza beliriyor. Boss savaşı!', x: -20, z: -108, yaw: 0, color: '#ff3b3b', level: 28, rewards: { gold: 3500, crystals: 60, items: { tier_cekirdek: 1 } },
    battle: { mode: 'explore', title: 'Demir İmparatorun Gölgesi', arena: 'uzay', enemyLevel: 28, objective: 'boss', waves: [wave([['m_robot', 4], ['m2_tamir_dronu', 2]], 27), { enemies: [{ id: 'm_drone', level: 28, count: 2 }], boss: { id: 'b_robot_imparator', level: 30 } }] } },
  { name: 'Kovan İmparatoriçesi', desc: 'Enerji modülünün kablolarında kovanın kraliçesi uyanıyor. Boss savaşı!', x: -62, z: 62, yaw: PI / 2, color: '#e0ff3a', level: 32, rewards: { gold: 4200, crystals: 80, items: { tier_cekirdek: 1, beceri_kitabi: 1 } },
    battle: { mode: 'explore', title: 'Kovan İmparatoriçesi', arena: 'lab', enemyLevel: 32, objective: 'boss', waves: [wave([['m2_igne_ari', 4], ['m_bocek', 3]], 31), { enemies: [{ id: 'm2_asit_tukuren', level: 32, count: 2 }], boss: { id: 'b2_kovan_imparatorice', level: 34 } }] } },
];

const ISTASYON_DEFS = {
  chests: [ // [x, z, tier, yaw]
    [-18, -14, 'bronz', 0.6], [27, 101, 'altin', PI], [38, 56, 'bronz', -PI / 2], [104, 95, 'gumus', -PI / 2], [108, 28, 'gumus', PI], [100, -28, 'bronz', 0],
    [72, -80, 'bronz', 0], [114, -46, 'altin', PI], [-50, -95, 'gumus', PI / 2], [48, -70, 'bronz', -PI / 2], [-106, 28, 'bronz', PI / 2], [-106, 58, 'gumus', 0],
    [-112, -50, 'altin', PI / 2], [-90, -80, 'bronz', 0],
  ],
  secrets: [
    { x: -27, z: 102.5, name: 'Kayıp Yıldız Haritası', hint: 'Gökyüzünü izleyen merceklerin ardında, camın dibinde bir parıltı var.' },
    { x: 106.5, z: 79, name: 'Veri Çekirdeği', hint: 'Laboratuvarın uğuldayan sunucularının bittiği yerde bir şey düşmüş.' },
    { x: 114, z: -108, name: 'Göktaşı Parçası', hint: 'Dış gövdenin en uç köşesine, çanağın gölgesinin ötesine bak.' },
    { x: -55, z: -112.8, name: 'Kaçakçı Zulası', hint: 'Hangarın güneybatısında, kasaların arkasındaki dar boşluk.' },
    { x: -95, z: -10.5, name: 'Nadir Tohum Kapsülü', hint: 'Yaşam modülünde toprağın kenarına yuvarlanmış küçük bir kapsül.' },
    { x: -106, z: 106, name: 'Eski Sigorta Anahtarı', hint: 'Enerji modülünün en karanlık köşesi, kolonların arkası.' },
    { x: 71.5, z: -24.5, name: 'Sıfır-G Nişanı', hint: 'Kubbede basamak sütunlarının en yükseğine zıpla. Düşük yerçekimi yardımcın.', y: 4.2 },
  ],
  lore: [
    { x: 9, z: -16, yaw: 0, title: 'Ufuk-9 Kuruluş Plaketi', text: 'Ufuk-9, Telvara gezegeninin yörüngesinde kurulan ilk sivil-araştırma istasyonudur. Merkez Halka\'dan çıkan altı kol, istasyonu bir yıldız çiçeği gibi açar.' },
    { x: -36, z: 60, yaw: 0, title: 'Gözlem Kaydı #212', text: 'Telvara\'nın halkalarındaki renk değişimi düzenli değil. Ölçümlere göre halkalar, gezegenin derinliklerinden yayılan bir ritimle titreşiyor. Bu doğal bir olay olamaz.' },
    { x: 60, z: 100, yaw: PI / 2, title: 'Kovan Örneği Raporu', text: 'Örnek K-7 tankın camını üç kez yokladı. Hücreleri boyut çatlaklarına tepki veriyor. Konteyner güvenliği iki kat artırılmalı. — Dr. L. Kıvanç' },
    { x: 99, z: -90, yaw: PI / 2, title: 'Dış Gövde Hasar Kaydı', text: 'Mikro göktaşı yağmuru doğu iskelesindeki anten çanağını sıyırdı. Yedek onarım kiti iskelenin kuzey ucundaki altın sandıkta.' },
    { x: -60, z: -28, yaw: 0, title: 'Bahçe Günlüğü', text: 'İstasyonun ilk ağacı yıllar önce tek bir tohumdan büyüdü. Mürettebat ona "Sabır" adını verdi. Gölgesinde kimse kavga etmez.' },
    { x: -100, z: -60, yaw: -PI / 2, title: 'Kaçış Kapsülü Talimatı', text: 'Tehlike anında kapsüle bin, kemerini bağla, kırmızı kolu çek. Kapsül seni Telvara yörüngesindeki en yakın kurtarma şamandırasına götürür.' },
  ],
  npcs: ISTASYON_NPCS,
  portals: ISTASYON_PORTALS,
};

function buildIstasyon(quality) {
  const bounds = { minX: -120, maxX: 120, minZ: -120, maxZ: 120 };
  const K = makeKit(quality, bounds);
  const scene = baseScene('#02040a', '#08101c', 70, 280);
  scene.add(new THREE.HemisphereLight('#a9c4ec', '#161a22', K.lo ? 1.05 : 0.62));
  const sun = new THREE.DirectionalLight('#fff0dc', K.lo ? 1.2 : 0.95); sun.position.set(-120, 160, 220); scene.add(sun);
  const fill = new THREE.DirectionalLight('#6a8cc8', 0.35); fill.position.set(140, 60, -180); scene.add(fill);
  scene.userData.grade = { exposure: 1.0, contrast: 1.1, saturation: 1.1, vignette: 0.32 }; scene.userData.envIntensity = 0.42;
  addSpace(K, scene, { seed: 91, neb1: '#2a1650', neb2: '#0b3a55' });

  for (const r of ISTASYON_ROOMS) buildRoom(K, { wall: ST.wall, floor: ST.floor, trim: ST.trim, ...r });
  const r = rng(4242);

  // ---- Merkez Halka
  // central dais: stepped plinth, dark emitter plate with concentric light rings, hologram projector
  K.solid(-4.5, -4.5, 4.5, 4.5, 0, 1.2, 'metal', '#3d4552');
  K.box(0, 0.25, 0, 10.2, 0.5, 10.2, 'metal', '#2f3640');
  K.cyl(0, 1.22, 0, 4.1, 0.05, 'metal', '#1f252d');
  for (const [rr, k] of [[3.9, 1.2], [2.9, 0.8], [1.8, 1.0]]) K.torus(0, 1.26, 0, rr, 0.035, 'glow', '#3fe0ff', { rx: PI / 2, inten: k });
  K.cyl(0, 1.5, 0, 0.9, 0.5, 'metal', '#59616d'); K.cyl(0, 1.78, 0, 0.55, 0.08, 'glow', '#9ff7ff', { inten: 1.4 });
  for (let i = 0; i < 4; i++) { const a = i * PI / 2 + PI / 4; K.box(Math.cos(a) * 4.6, 0.62, Math.sin(a) * 4.6, 0.5, 0.06, 0.5, 'pulse', '#3fe0ff', { ry: a, inten: 1.6 }); }
  K.torus(0, 13.2, 0, 15, 0.5, 'metal', '#8792a0', { rx: PI / 2 });
  K.torus(0, 12.9, 0, 15, 0.1, 'glow', '#3fe0ff', { rx: PI / 2, inten: 1.5 });
  if (!K.lo) for (let i = 0; i < 16; i++) { const a = i * PI / 8; K.box(Math.cos(a) * 15, 12.55, Math.sin(a) * 15, 0.5, 0.5, 1.4, 'metal', '#5a6472', { ry: -a }); }
  for (let i = 0; i < 8; i++) { const a = i * PI / 4; K.pipe(Math.cos(a) * 15, 13.2, Math.sin(a) * 15, Math.cos(a) * 21.4, 13.8, Math.sin(a) * 21.4, 0.3, 'metal', '#7c8796'); }
  for (const [x, z] of [[-13, -9], [13, -9], [-13, 9], [13, 9]]) { K.solid(x - 2, z - 0.6, x + 2, z + 0.6, 0, 0.5, 'matte', '#46505e'); K.box(x, 0.85, z + (z > 0 ? 0.5 : -0.5), 4, 0.7, 0.15, 'matte', '#46505e'); K.box(x, 0.52, z, 3.8, 0.06, 1.1, 'matte', '#2b4a6a'); }
  for (const [x, z] of [[-17, -17], [17, -17], [-17, 17], [17, 17]]) {
    K.solid(x - 1.6, z - 1.6, x + 1.6, z + 1.6, 0, 0.9, 'metal', '#5a6472'); K.box(x, 0.95, z, 2.9, 0.1, 2.9, 'matte', '#3e2f22');
    K.box(x, 0.86, z - 1.62, 3.0, 0.05, 0.04, 'glow', '#7dffb0', { inten: 1.2 });
    K.cone(x, 2.2, z, 1.0, 2.6, 'matte', '#3f8a4a'); K.sph(x + 0.5, 1.5, z - 0.4, 0.6, 'matte', '#4fa35a'); K.sph(x - 0.6, 1.35, z + 0.5, 0.45, 'matte', '#5aa84a');
  }
  // wayfinding screens over the four gates
  for (const [x, z, ry] of [[0, 21.2, 0], [0, -21.2, 0], [21.2, 0, PI / 2], [-21.2, 0, PI / 2]]) { K.box(x, 7.2, z, 5.4, 1.4, 0.3, 'metal', '#262b33', { ry }); K.box(x, 7.2, z, 5, 1.0, 0.36, 'holo', '#3fe0ff', { ry, inten: 0.9 }); }
  K.landmark('Merkez Halka', 0, 0);
  K.light(0, 9, 0, '#bfefff', K.lo ? 260 : 210, 55, 10);
  // hub hologram (dynamic): wire globe of the station, orbit rings and orbiting data panels
  {
    const P = K.part();
    P.sph(0, 0, 0, 0.55, 'glow', '#bff8ff', { inten: 1.2 });
    for (let i = 0; i < 3; i++) P.torus(0, 0, 0, 1.9, 0.025, 'glow', '#7feeff', { ry: i * PI / 3, inten: 1.1 });
    P.torus(0, 0, 0, 1.9, 0.025, 'glow', '#7feeff', { rx: PI / 2, inten: 1.1 });
    P.torus(0, 0, 0, 3.4, 0.04, 'glow', '#9ff7ff', { rx: PI / 2 - 0.3, inten: 1.3 });
    P.torus(0, 0, 0, 4.0, 0.03, 'glow', '#3fe0ff', { rx: PI / 2 + 0.4, inten: 1.0 });
    for (let i = 0; i < 6; i++) { const a = i * PI / 3; P.box(Math.cos(a) * 3.0, Math.sin(a * 2) * 0.5, Math.sin(a) * 3.0, 1.3, 0.8, 0.02, 'holo', '#9ff7ff', { ry: PI / 2 - a, inten: 1 }); }
    const holo = P.build('mb_holo'); holo.position.set(0, 5.0, 0);
    holo.traverse((o) => { if (o.isMesh && o.material === K.mats.glow) { o.material = K.own(o.material.clone(), 'mats'); o.material.transparent = true; o.material.opacity = 0.7; o.material.blending = THREE.AdditiveBlending; o.material.depthWrite = false; } });
    scene.add(holo);
    // projector cone of light
    const cone = new THREE.Mesh(K.own(new THREE.CylinderGeometry(3.6, 0.5, 3.3, K.lo ? 12 : 24, 1, true)), K.own(new THREE.MeshBasicMaterial({ color: '#3fbfff', transparent: true, opacity: 0.08, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false }), 'mats'));
    cone.position.set(0, 3.45, 0); cone.name = 'mb_holo_cone'; cone.visible = !K.lo; scene.add(cone);
    K.ups.push((dt, t) => { holo.rotation.y = t * 0.35; holo.position.y = 5.0 + Math.sin(t * 0.8) * 0.2; cone.material.opacity = 0.07 + 0.02 * Math.sin(t * 6.3); });
  }

  // ---- Gözlem Güvertesi
  platform(K, -30, 90, 30, 104.4, 1.6, { floor: '#5a6676', side: '#434b57', trim: '#7fd8ff', ramps: [{ side: 'S', a: -5, b: 5, len: 6 }], rails: 'SEW' });
  for (const [x, z] of [[-20, 99], [20, 99]]) {
    const y = 1.6; K.cyl(x, y + 0.6, z, 0.12, 1.2, 'metal', '#8c96a3'); K.cyl(x, y + 1.35, z + 0.25, 0.22, 1.5, 'metal', '#d8dee6', { rx: -1.1 }); K.cyl(x, y + 1.7, z + 0.85, 0.24, 0.05, 'glow', '#7fd8ff', { rx: -1.1, inten: 2 });
  }
  for (const x of [-25, -12, 12, 25]) { K.solid(x - 2.5, 77.5, x + 2.5, 78.5, 0, 0.5, 'matte', '#3c4553'); K.box(x, 0.9, 78.9, 5, 0.8, 0.15, 'matte', '#3c4553'); }
  K.solid(-2, 63, 2, 67, 0, 1.0, 'metal', '#3a414d'); K.box(0, 1.04, 65, 3.6, 0.04, 3.6, 'glow', '#7fd8ff', { inten: 1.2 });
  K.sph(0, 2.0, 65, 0.8, 'glow', '#5fb0ff', { inten: 1.2 }); K.torus(0, 2.0, 65, 1.3, 0.03, 'glow', '#ffffff', { rx: PI / 2 - 0.3, inten: 1.5 });
  K.landmark('Gözlem Güvertesi', 0, 85);
  K.light(0, 9, 80, '#cfe6ff', 160, 50, 8);
  const planet = buildPlanet(K, { x: 30, y: -10, z: 280, r: 115, atm: '#5aa8ff', ring: true, sun: [-0.8, 0.32, -0.5] });
  scene.add(planet.group); scene.add(planet.glare);
  const moonG = new THREE.Group(); moonG.position.copy(planet.group.position);
  const moon = new THREE.Mesh(K.own(new THREE.IcosahedronGeometry(16, K.lo ? 1 : 3)), K.own(new THREE.MeshStandardMaterial({ color: '#a7a39c', roughness: 0.95, fog: false, flatShading: true }), 'mats'));
  moon.position.set(190, 50, 0); moonG.add(moon); scene.add(moonG);
  // passing freighter beyond the window
  const fr = K.part(); shipKatir(fr, { hull: '#7a838f', wing: '#59616d', accent: '#9aa4b0', glow: '#7fd8ff' });
  const freighter = fr.build('mb_freighter'); freighter.scale.setScalar(2.2); freighter.rotation.y = PI / 2; freighter.position.set(-300, 25, 170); freighter.traverse((o) => { if (o.isMesh) o.frustumCulled = false; });
  scene.add(freighter);
  K.ups.push((dt, t) => {
    planet.body.rotation.y = t * 0.01; planet.uni.time.value = t;
    moonG.rotation.y = t * 0.02;
    freighter.position.x = -300 + ((t * 6) % 600); freighter.position.y = 25 + Math.sin(t * 0.2) * 3;
  });

  // ---- Biyo-Laboratuvar
  for (const x of [65, 75, 85, 95]) {
    K.collide(x - 2.2, -1, 103.3, x + 2.2, 6, 107.7); K.contact(x - 2.2, 103.3, x + 2.2, 107.7, 1.0, 0.45);
    K.cyl(x, 0.3, 105.5, 2.2, 0.6, 'metal', '#5e6876'); K.cyl(x, 5.6, 105.5, 2.2, 0.6, 'metal', '#5e6876');
    if (x !== 95) { K.cyl(x, 3.0, 105.5, 2.0, 4.6, 'glass', '#a8f0ff'); K.cyl(x, 2.4, 105.5, 1.8, 3.6, 'pulse', '#6a3aff', { inten: 0.9 }); K.sph(x, 3, 105.5, 0.7, 'matte', '#3a5a2a'); }
    else { K.cyl(x, 1.0, 105.5, 2.0, 1.4, 'glass', '#a8f0ff'); for (let i = 0; i < 6; i++) K.box(x - 2 + r() * 4, 0.1, 102.5 - r() * 3, 0.4 + r() * 0.5, 0.05, 0.3, 'glass', '#cdf6ff', { ry: r() * 3 }); K.box(x, 0.02, 101, 3, 0.02, 2, 'glow', '#6a3aff', { inten: 0.8 }); }
  }
  K.solid(62, 85, 72, 88, 0, 1.0, 'metal', '#c9d1db'); K.solid(92, 85, 102, 88, 0, 1.0, 'metal', '#c9d1db'); K.solid(76, 90, 90, 94, 0, 1.0, 'metal', '#c9d1db');
  for (const [x, z] of [[66, 86.5], [97, 86.5], [83, 92]]) { K.box(x, 1.5, z - 0.03, 1.55, 1.05, 0.05, 'metal', '#2a2f37', { rx: -0.3 }); K.box(x, 1.5, z, 1.4, 0.9, 0.06, 'holo', '#c9a8ff', { inten: 1.0, rx: -0.3 }); K.cyl(x + 2.5, 1.25, z, 0.25, 0.5, 'glass', '#c8ffd8'); }
  K.solid(105, 60, 108.6, 75, 0, 3.4, 'metal', '#2f3540');
  for (let z = 61; z < 75; z += 2) K.box(104.95, 1.7, z, 0.04, 2.6, 0.12, 'flick', '#55ff9a', { inten: 2 });
  K.landmark('Biyo-Laboratuvar', 82, 82);
  K.light(82, 7, 82, '#e2d4ff', 120, 45);

  // ---- Sıfır-G Kubbesi
  K.lowG({ x: 83, z: 0, r: 27, g: 0.35 });
  K.solid(81, -2, 85, 2, 0, 3, 'metal', '#2e3647');
  K.cyl(83, 3.2, 0, 1.4, 0.4, 'glow', '#66b3ff', { inten: 2 });
  for (const [x0, x1, h] of [[64, 67, 1.4], [67, 70, 2.8], [70, 73, 4.2]]) { K.span(x0, 0, -26, x1, h, -23, 'metal', '#45506a'); K.floorRect(x0, -26, x1, -23, h + 0.012, '#6d7a94'); K.flat(x0, -26, x1, -23, h); K.span(x0, h - 0.1, -26.03, x1, h - 0.02, -25.97, 'glow', '#66b3ff', { inten: 2 }); }
  for (let i = 0; i < 5; i++) { const a = i * 1.3; K.torus(83 + Math.cos(a) * 16, 6 + i * 1.6, Math.sin(a) * 16, 2.2, 0.12, 'glow', '#66b3ff', { ry: a, inten: 1.8 }); }
  K.torus(83, 15.6, 0, 22, 0.4, 'metal', '#58637a', { rx: PI / 2 }); K.torus(83, 15.3, 0, 22, 0.1, 'glow', '#66b3ff', { rx: PI / 2, inten: 2 });
  if (K.lo) K.cyl(83, 0.02, 0, 26.5, 0.02, 'glow', '#1d3a66', { inten: 1 });
  else {
    K.cyl(83, 0.02, 0, 26.5, 0.02, 'floor', '#2c4466');
    if (K.hi) {
      for (const [rr, k, t] of [[26.2, 0.6, 0.022], [20, 0.7, 0.035], [14, 0.7, 0.035], [8, 1.0, 0.035]]) K.torus(83, 0.03, 0, rr, t, 'glow', '#4f9cff', { rx: PI / 2, inten: k });
      for (let i = 0; i < 12; i++) { const a = i * PI / 6; K.box(83 + Math.cos(a) * 17, 0.033, Math.sin(a) * 17, 18, 0.01, 0.07, 'glow', '#2f6ad0', { ry: -a, inten: 0.8 }); }
    }
  }
  K.landmark('Sıfır-G Kubbesi', 83, 0);
  K.light(83, 12, 0, '#9fd0ff', 160, 50, 7);
  {
    const P = K.part();
    P.torus(0, 0, 0, 2.4, 0.18, 'metal', '#8592aa'); P.torus(0, 0, 0, 2.4, 0.05, 'glow', '#66b3ff', { inten: 2.6 });
    const ringA = P.build('mb_gen_ring_a'); ringA.position.set(83, 8, 0); scene.add(ringA);
    const P2 = K.part(); P2.torus(0, 0, 0, 3.4, 0.14, 'metal', '#8592aa'); P2.torus(0, 0, 0, 3.4, 0.05, 'glow', '#b0d8ff', { inten: 2.2 }); P2.sph(0, 0, 0, 0.9, 'glow', '#cfe8ff', { inten: 2.5 });
    const ringB = P2.build('mb_gen_ring_b'); ringB.position.set(83, 8, 0); scene.add(ringB);
    const nD = K.lo ? 12 : K.hi ? 40 : 24, dg = K.part(); dg.box(0, 0, 0, 1, 1, 1, 'metal', '#ffffff'); dg.box(0, 0, 0, 1.04, 0.15, 1.04, 'metal', '#666666');
    const deb = new THREE.InstancedMesh(dg.geom('metal'), K.mats.metal, nD); deb.name = 'mb_lowg_debris'; deb.frustumCulled = false;
    const dd = new Float32Array(nD * 6), cc = new THREE.Color(), dm = new THREE.Object3D();
    for (let i = 0; i < nD; i++) { dd[i * 6] = r() * PI * 2; dd[i * 6 + 1] = 6 + r() * 17; dd[i * 6 + 2] = 3 + r() * 9; dd[i * 6 + 3] = 0.4 + r() * 1.3; dd[i * 6 + 4] = r() * 10; dd[i * 6 + 5] = (r() - 0.5) * 0.08; deb.setColorAt(i, cc.set(['#8a6a3a', '#6d7a94', '#a8b2c0', '#b5523a'][i % 4])); }
    scene.add(deb);
    K.ups.push((dt, t) => {
      ringA.rotation.x = t * 0.9; ringA.rotation.y = t * 0.4; ringB.rotation.z = t * 0.6; ringB.rotation.x = -t * 0.3;
      for (let i = 0; i < nD; i++) {
        const a = dd[i * 6] + t * dd[i * 6 + 5], rad = dd[i * 6 + 1], s = dd[i * 6 + 3], ph = dd[i * 6 + 4];
        dm.position.set(83 + Math.cos(a) * rad, dd[i * 6 + 2] + Math.sin(t * 0.5 + ph) * 0.8, Math.sin(a) * rad);
        dm.rotation.set(t * 0.2 + ph, t * 0.13 + ph, 0); dm.scale.setScalar(s); dm.updateMatrix(); deb.setMatrixAt(i, dm.matrix);
      }
      deb.instanceMatrix.needsUpdate = true;
    });
  }

  // ---- Hava kilitleri + dış iskeleler
  for (const s of [1, -1]) {
    const xx = (v) => v * s;  // mirror helper
    const lx0 = Math.min(xx(72), xx(90)), lx1 = Math.max(xx(72), xx(90));
    K.solid(lx0, -84.3, lx1, -82.5, 0, 2.4, 'metal', '#6b7584');
    for (let x = lx0 + 1; x < lx1; x += 2) { K.box(x, 1.2, -82.45, 0.05, 2.2, 0.04, 'matte', '#2a3038'); K.box(x + 0.5, 2.1, -82.45, 0.5, 0.15, 0.04, 'glow', '#ffb347', { inten: 1.8 }); }
    const bx0 = Math.min(xx(69.5), xx(71)), bx1 = Math.max(xx(69.5), xx(71));
    K.solid(bx0, -62, bx1, -57, 0, 0.5, 'matte', '#46505e');
    // outer airlock: double frame + atmosphere field
    const fx = xx(95);
    for (const off of [-0.9, 0.9]) { K.box(fx + off, 2.5, -74.6, 0.6, 5, 0.6, 'metal', '#2f3540'); K.box(fx + off, 2.5, -65.4, 0.6, 5, 0.6, 'metal', '#2f3540'); K.box(fx + off, 5.2, -70, 0.6, 0.5, 9.8, 'metal', '#2f3540'); }
    K.box(fx, 2.5, -70, 0.06, 5, 8, 'field', '#5fd0ff', { inten: 0.6 });
    K.box(fx + 0.9 * s, 0.02, -70, 2.0, 0.02, 8, 'matte', '#e8b23a');
    K.sph(fx - 1.5 * s, 5.8, -75.2, 0.25, 'pulse', '#ffb347', { inten: 3 }); K.sph(fx - 1.5 * s, 5.8, -64.8, 0.25, 'pulse', '#ffb347', { inten: 3 });
    K.lowG({ x0: Math.min(xx(95), xx(118)), x1: Math.max(xx(95), xx(118)), z0: -112, z1: -40, g: 0.5 });
  }
  // east exterior: antenna dish + containers + solar wings
  K.solid(107, -103, 113, -97, 0, 1.2, 'metal', '#59616d');
  K.cyl(110, 3.0, -100, 0.4, 3.6, 'metal', '#8c96a3');
  K.sph(110, 6.2, -100, 3.2, 'metal', '#c9d1db', { sy: 0.35, rx: -0.6 }); K.cyl(110, 6.8, -99.2, 0.12, 2.2, 'metal', '#8c96a3', { rx: -0.6 }); K.sph(110, 7.8, -98.6, 0.25, 'pulse', '#ff5040', { inten: 3 });
  K.solid(100, -50, 104, -44, 0, 2.6, 'metal', '#a0522d'); K.box(102, 2.62, -47, 3.8, 0.04, 5.8, 'matte', '#7a3d22');
  for (let i = 0; i < 4; i++) { const z = -105 + i * 17; K.box(140, 0, z, 36, 0.2, 12, 'metal', '#1d2a4a', { rz: 0.15 }); K.box(140, 0.15, z, 35, 0.05, 0.3, 'glow', '#3a6aff', { rz: 0.15, inten: 1 }); K.pipe(118.5, 0, z, 122, 0.5, z, 0.3, 'metal', '#8c96a3'); }
  // west exterior: escape pods
  for (const z of [-97, -57]) { K.solid(-117, z - 3, -112, z + 3, 0, 3.2, 'metal', '#d8dee6'); K.sph(-114.5, 3.2, z, 2.3, 'metal', '#d8dee6', { sy: 0.6 }); K.box(-111.95, 1.6, z, 0.05, 1.4, 1.4, 'glow', '#ff5d3b', { inten: 2 }); }
  for (let i = 0; i < 3; i++) K.cyl(-135, 0, -100 + i * 25, 6, 1.2, 'metal', '#4a525e', { rz: PI / 2 });
  K.landmark('Hava Kilidi A', 81, -70); K.landmark('Dış Gövde İskelesi', 106, -76); K.landmark('Kapsül İskelesi', -106, -76); K.landmark('Hava Kilidi B', -81, -70);

  // ---- Ana Hangar
  const pads = [[-32, -85], [0, -95], [32, -85]];
  for (const [x, z] of pads) {
    K.cyl(x, 0.05, z, 7.5, 0.1, 'metal', '#3a414c'); K.torus(x, 0.12, z, 7.0, 0.1, 'glow', '#ffb347', { rx: PI / 2, inten: 2 });
    for (let i = 0; i < 8; i++) { const a = i * PI / 4; K.box(x + Math.cos(a) * 7.6, 0.15, z + Math.sin(a) * 7.6, 0.4, 0.1, 0.4, 'pulse', '#ffd84a', { inten: 2.6 }); }
    K.box(x, 0.11, z, 5, 0.02, 0.4, 'matte', '#e8b23a'); K.box(x, 0.11, z, 0.4, 0.02, 5, 'matte', '#e8b23a');
  }
  K.collide(-38, -1, -92, -26, 4.2, -78); K.collide(-9, -1, -104, 9, 7, -86); K.collide(26, -1, -96, 38, 4.4, -74);
  for (const [x0, z0, x1, z1] of [[-58, -58, -50, -51], [50, -58, 58, -51], [-58, -110, -52, -100], [52, -110, 58, -100]]) {
    K.solid(x0, z0, x1, z1, 0, 2.4, 'metal', '#7a5a3a');
    K.span(x0 + 0.5, 2.4, z0 + 0.5, x1 - 0.5, 4.6, z1 - 0.5, 'metal', '#5a6a3a'); K.collide(x0 + 0.5, 2.4, z0 + 0.5, x1 - 0.5, 4.6, z1 - 0.5);
    K.span(x0 - 0.02, 1.1, z0 - 0.02, x1 + 0.02, 1.25, z1 + 0.02, 'matte', '#2a2f36');
  }
  for (let x = -50; x <= 50; x += 20) { K.box(x, 20.5, -82.5, 1.2, 1.6, 64, 'metal', '#4c5562'); }
  K.box(0, 19.5, -82.5, 118, 1.2, 1.4, 'metal', '#4c5562');
  for (let i = 0; i < 4; i++) K.cyl(-56 + i * 3.2, 3, -78, 1.3, 6, 'metal', i % 2 ? '#b5523a' : '#c9d1db');
  K.landmark('Ana Hangar', 0, -82);
  K.light(0, 16, -82, '#ffe8c8', 300, 70, 9);
  {
    const ships = [];
    const spec = [
      { f: shipSerce, c: { hull: '#c9d1db', wing: '#8a1f2a', accent: '#ff4a3a', glow: '#ff9a3a' }, x: -32, z: -85, y: 2.0, yaw: 0.5, s: 1.15, amp: 1.2 },
      { f: shipKatir, c: { hull: '#c2a24a', wing: '#6b5a2e', accent: '#3a414c', glow: '#7fd8ff' }, x: 0, z: -95, y: 2.4, yaw: PI, s: 1.0, amp: 0.12 },
      { f: shipTurna, c: { hull: '#e8edf2', wing: '#2a6aa8', accent: '#1a3a6a', glow: '#5ff0ff' }, x: 32, z: -85, y: 2.2, yaw: -0.3, s: 1.0, amp: 0.25 },
    ];
    for (const sp of spec) { const P = K.part(); sp.f(P, sp.c, K.seg); const g = P.build('mb_ship'); g.scale.setScalar(sp.s); g.position.set(sp.x, sp.y, sp.z); g.rotation.y = sp.yaw; scene.add(g); ships.push({ g, sp }); }
    K.ups.push((dt, t) => {
      for (let i = 0; i < ships.length; i++) {
        const { g, sp } = ships[i];
        if (i === 0) { const c = (Math.sin(t * 0.25) + 1) * 0.5; g.position.y = sp.y + c * c * 2.2; g.rotation.z = Math.sin(t * 0.7) * 0.03 * c; }
        else g.position.y = sp.y + Math.sin(t * 0.9 + i) * sp.amp;
      }
    });
  }

  // ---- Yaşam Modülü
  for (const [x0, z0, x1, z1] of [[-100, -20, -90, -12], [-100, 12, -90, 20], [-78, -20, -68, -12], [-78, 12, -68, 20]]) {
    K.solid(x0, z0, x1, z1, 0, 0.9, 'metal', '#8a7c66'); K.box((x0 + x1) / 2, 0.92, (z0 + z1) / 2, x1 - x0 - 0.4, 0.06, z1 - z0 - 0.4, 'matte', '#3e2f22');
    for (let i = 0; i < (K.lo ? 4 : 9); i++) { const px = x0 + 1 + r() * (x1 - x0 - 2), pz = z0 + 1 + r() * (z1 - z0 - 2), hh = 0.6 + r() * 1.2; if (r() > 0.5) K.cone(px, 0.95 + hh / 2, pz, 0.35 + r() * 0.3, hh, 'matte', r() > 0.5 ? '#3f8a4a' : '#5aa84a'); else K.sph(px, 1.2, pz, 0.35 + r() * 0.3, 'matte', r() > 0.5 ? '#4fa35a' : '#7cc05a'); }
    K.box((x0 + x1) / 2, 9.85, (z0 + z1) / 2, x1 - x0, 0.1, 1.0, 'pulse', '#ff7ae0', { inten: 1.6 });
  }
  K.solid(-86, -2, -82, 2, 0, 1.0, 'metal', '#8a7c66');
  K.cyl(-84, 3.2, 0, 0.45, 5, 'matte', '#5a3a22'); K.sph(-84, 6.6, 0, 3.2, 'matte', '#3f8a4a', { sy: 0.75 }); K.sph(-82.5, 6.0, 1.2, 2.0, 'matte', '#4fa35a'); K.sph(-85.6, 5.8, -1.0, 1.8, 'matte', '#5aa84a');
  K.solid(-110, -8, -103, 8, 0, 0.45, 'metal', '#8a7c66'); K.box(-106.5, 0.4, 0, 6.2, 0.05, 15.2, 'glass', '#3aa0ff'); K.box(-106.5, 0.38, 0, 6.0, 0.04, 15, 'glow', '#0a4a8a', { inten: 1 });
  for (const [z0, z1] of [[-34, -22], [22, 34]]) {
    K.solid(-114.3, z0, -110, z1, 0, 3.0, 'matte', '#cfc8b8');
    for (let z = z0 + 2; z < z1; z += 4) { K.box(-109.95, 1.2, z, 0.05, 2.2, 1.2, 'matte', '#6a5a46'); K.box(-109.93, 2.5, z, 0.05, 0.12, 1.0, 'glow', '#7dffb0', { inten: 2 }); }
  }
  K.landmark('Yaşam Modülü', -84, 0);
  K.light(-84, 8, 0, '#fff0d0', 140, 50);

  // ---- Enerji Modülü
  for (const [x, z] of [[-100, 70], [-100, 85], [-100, 100], [-90, 100], [-66, 100], [-66, 88]]) {
    K.collide(x - 1.8, -1, z - 1.8, x + 1.8, 11, z + 1.8); K.contact(x - 1.8, z - 1.8, x + 1.8, z + 1.8, 1.2, 0.4);
    K.cyl(x, 0.4, z, 1.8, 0.8, 'metal', '#2e333c'); K.cyl(x, 5.5, z, 1.2, 10, 'metal', '#5a606b');
    if (!K.lo) for (let i = 0; i < 6; i++) { const a = i * PI / 3; K.box(x + Math.cos(a) * 1.25, 5.5, z + Math.sin(a) * 1.25, 0.16, 9.4, 0.16, 'metal', '#3a404b', { ry: -a }); }
    for (let i = 0; i < 4; i++) K.cyl(x, 2 + i * 2.2, z, 1.32, 0.3, 'pulse', '#ff7a2f', { inten: 2.4 });
    K.cyl(x, 11.4, z, 1.6, 0.6, 'metal', '#2e333c');
  }
  K.solid(-84, 84, -76, 88, 0, 1.1, 'metal', '#3a404b');
  for (let i = 0; i < 4; i++) K.box(-82.5 + i * 2, 1.5, 85.2, 1.6, 0.8, 0.05, 'holo', i % 2 ? '#ff9a4f' : '#ffd84a', { rx: -0.35, inten: 1.0 });
  for (const z of [62, 92]) { K.pipe(-108, 0.4, z, -57, 0.4, z, 0.35, 'metal', '#7a5a3a'); K.box(-82.5, 0.8, z, 51, 0.05, 0.08, 'pulse', '#ff7a2f', { inten: 2 }); }
  addSteam(K, scene, [[-97.2, 0.1, 70], [-97.2, 0.1, 85], [-68.8, 0.1, 88], [-92, 0.1, 97.2]], { size: 1.3, alpha: 0.22 });
  for (const [x, z] of [[-97.2, 70], [-97.2, 85], [-68.8, 88], [-92, 97.2]]) { K.box(x, 0.02, z, 1.2, 0.04, 1.2, 'metal', '#2a2e35'); for (let i = -1; i <= 1; i++) K.box(x + i * 0.32, 0.045, z, 0.1, 0.02, 1.0, 'matte', '#15181c'); }
  K.landmark('Enerji Modülü', -82, 82);
  K.light(-82, 9, 82, '#ffb070', 140, 45);

  dressIstasyon(K);
  stationBackdrop(K, scene);
  atmosphere(K, scene, { seed: 919 });
  return assemble(K, scene, ISTASYON_DEFS, 'ist', { spawn: new THREE.Vector3(0, 0, -14), spawnYaw: 0, bounds, farHint: 500 });
}

// =====================================================================================================================
// GEMI_IC — Göksavar dev gemisinin içi
// =====================================================================================================================
const SH = { wall: '#5d6672', floor: '#4f5763', trim: '#ff9a3a' };
function shaftRooms(s) {
  const X = (a, b) => s > 0 ? [a, b] : [-b, -a];
  const [sx0, sx1] = X(100, 104), [cx0, cx1] = X(95, 100), [tx0, tx1] = X(50, 100);
  const side = s > 0 ? 'W' : 'E';
  return [
    { name: s > 0 ? 'Doğu Bakım Tüneli' : 'Batı Bakım Tüneli', x0: sx0, z0: -102, x1: sx1, z1: 85, h: 3.6, style: 'shaft', doors: { [side]: [[60, 64], [-2, 2], [-60, -56], [-102, -98]] }, wall: '#4a4f56', floor: '#3a3f46', trim: '#ffcf3a', light: '#ffe9b0' },
    { name: 'Bakım Bağlantısı', x0: cx0, z0: 60, x1: cx1, z1: 64, h: 3.6, style: 'shaft', open: 'EW', wall: '#4a4f56', floor: '#3a3f46', trim: '#ffcf3a' },
    { name: 'Bakım Bağlantısı', x0: cx0, z0: -2, x1: cx1, z1: 2, h: 3.6, style: 'shaft', open: 'EW', wall: '#4a4f56', floor: '#3a3f46', trim: '#ffcf3a' },
    { name: 'Bakım Bağlantısı', x0: cx0, z0: -60, x1: cx1, z1: -56, h: 3.6, style: 'shaft', open: 'EW', wall: '#4a4f56', floor: '#3a3f46', trim: '#ffcf3a' },
    { name: 'Alt Bakım Tüneli', x0: tx0, z0: -102, x1: tx1, z1: -98, h: 3.6, style: 'shaft', open: 'EW', wall: '#4a4f56', floor: '#3a3f46', trim: '#ffcf3a', light: '#ffe9b0' },
  ];
}
const GEMI_ROOMS = [
  { name: 'Köprü', x0: -40, z0: 90, x1: 40, z1: 120, h: 10, doors: { S: [[-5, 5]] }, window: 'N', wall: '#3e4756', floor: '#36404d', trim: '#4fd8ff', light: '#cfefff' },
  { name: 'Ana Omurga Koridoru', x0: -5, z0: -80, x1: 5, z1: 90, h: 8, open: 'NS', style: 'corridor', doors: { W: [[58, 66], [-4, 4], [-62, -54]], E: [[58, 66], [-4, 4], [-62, -54]] }, trim: '#ff9a3a' },
  { name: 'Kamara Geçidi', x0: -15, z0: 58, x1: -5, z1: 66, h: 6, open: 'EW', style: 'corridor' },
  { name: 'Mürettebat Kamaraları', x0: -95, z0: 40, x1: -15, z1: 85, h: 8, doors: { E: [[58, 66]], W: [[60, 64]] }, wall: '#8a7f70', floor: '#5a5048', trim: '#ffd27a', light: '#fff0d6' },
  { name: 'Cephanelik Geçidi', x0: 5, z0: 58, x1: 15, z1: 66, h: 6, open: 'EW', style: 'corridor', trim: '#ff4a3a' },
  { name: 'Cephanelik', x0: 15, z0: 40, x1: 95, z1: 85, h: 9, doors: { W: [[58, 66]], E: [[60, 64]] }, wall: '#4a4248', floor: '#3e3a40', trim: '#ff4a3a', light: '#ffd8d0' },
  { name: 'Kargo Geçidi A', x0: -15, z0: -4, x1: -5, z1: 4, h: 6, open: 'EW', style: 'corridor' },
  { name: 'Kargo Bölmesi A', x0: -95, z0: -30, x1: -15, z1: 30, h: 16, doors: { E: [[-4, 4]], W: [[-2, 2]] }, wall: '#6a6450', floor: '#4e4a3e', trim: '#ffcf3a', light: '#fff4d8', ribs: 8 },
  { name: 'Kargo Geçidi B', x0: 5, z0: -4, x1: 15, z1: 4, h: 6, open: 'EW', style: 'corridor' },
  { name: 'Kargo Bölmesi B', x0: 15, z0: -30, x1: 95, z1: 30, h: 16, doors: { W: [[-4, 4]], E: [[-2, 2]] }, wall: '#506a64', floor: '#3e4e4a', trim: '#5affd8', light: '#e0fff8', ribs: 8 },
  { name: 'Revir Geçidi', x0: -15, z0: -62, x1: -5, z1: -54, h: 6, open: 'EW', style: 'corridor', trim: '#5aff8a' },
  { name: 'Revir', x0: -95, z0: -75, x1: -15, z1: -40, h: 8, doors: { E: [[-62, -54]], W: [[-60, -56]] }, wall: '#cfd8dc', floor: '#7c8a90', trim: '#5aff8a', light: '#ecfff2' },
  { name: 'Atölye Geçidi', x0: 5, z0: -62, x1: 15, z1: -54, h: 6, open: 'EW', style: 'corridor' },
  { name: 'Bakım Atölyesi', x0: 15, z0: -75, x1: 95, z1: -40, h: 8, doors: { W: [[-62, -54]], E: [[-60, -56]] }, wall: '#6a5d50', floor: '#4a4038', trim: '#ffb02e', light: '#fff0dc' },
  { name: 'Makine Dairesi', x0: -50, z0: -120, x1: 50, z1: -80, h: 18, doors: { N: [[-5, 5]], W: [[-102, -98]], E: [[-102, -98]] }, wall: '#3a3f48', floor: '#30353d', trim: '#ff6a2a', light: '#ffd0b0', ribs: 7 },
  ...shaftRooms(-1), ...shaftRooms(1),
];

const GEMI_NPCS = [
  { npcId: 'gic_arven', name: 'Kaptan Arven Duru', title: 'Göksavar Kaptanı', questId: 'qb_9', x: 4, z: 108, yaw: PI, suit: '#1f2f4a', accent: '#4fd8ff', pad: '#c9a23a', hat: 'cap', hair: '#d8d8d8', prop: 'none', h: 1.88,
    lines: ['Göksavar\'a hoş geldin. Şu anda iki galaksi arasında warp hızındayız.', 'Seyir kayıtlarında bir sapma var; biri rotayı değiştirmeye çalışıyor.', 'Kayıt tabletini incele, sonra kargo bölmesine sızan korsanları temizle.'],
    quest: { title: 'Rota Düzeltmesi', desc: 'Seyir kaydını incele ve Kızıl Çete korsanlarını püskürt.', steps: [{ type: 'go', poi: 'gic_lore_1', text: 'Köprüdeki seyir kaydını oku' }, { type: 'defeat', poi: 'gic_portal_1', text: 'Korsan baskınını püskürt' }, { type: 'talk', poi: 'gic_npc_1', text: 'Kaptan Arven\'e rapor ver' }] } },
  { npcId: 'gic_tunc', name: 'Tunç Kaya', title: 'Baş Mühendis', questId: 'qb_10', x: -14, z: -88, yaw: PI, suit: '#5a3a1a', accent: '#ff6a2a', hat: 'helmet', prop: 'wrench',
    lines: ['Reaktör "Kor" bu gemide kalbin ta kendisi. Ama ritmi bozuldu.', 'Bekçi droidleri arızalandı ve reaktörün çevresinde devriye geziyorlar.', 'Onları sustur, sonra üst yürüme yolundaki sandıktan yedek odak kristalini getir.'],
    quest: { title: 'Reaktörü Dengele', desc: 'Arızalı muhafızları durdur ve yedek odak kristalini getir.', steps: [{ type: 'defeat', poi: 'gic_portal_2', text: 'Reaktör muhafızlarını durdur' }, { type: 'collect', poi: 'gic_chest_11', text: 'Yürüme yolundaki sandığı aç' }, { type: 'talk', poi: 'gic_npc_2', text: 'Tunç Kaya\'ya kristali ver' }] } },
  { npcId: 'gic_ayaz', name: 'Ayaz Demirel', title: 'Kargo Sorumlusu', questId: 'qb_11', x: -30, z: 6, yaw: -PI / 2, suit: '#6a5a2a', accent: '#ffcf3a', hat: 'cap', hair: '#2a211c', prop: 'tablet',
    lines: ['Manifestoda iki konteyner fazla, iki konteyner eksik görünüyor.', 'Biri bu bölmenin batı köşesinde, diğeri yerçekimi arızalı B bölmesinde, kasaların tepesinde.', 'B bölmesinde zıplarken uçup gitme, yerçekimi neredeyse yok.'],
    quest: { title: 'Kayıp Konteyner', desc: 'Kargo bölmelerindeki kayıp konteyner sandıklarını bul.', steps: [{ type: 'collect', poi: 'gic_chest_6', text: 'A bölmesindeki sandığı aç' }, { type: 'collect', poi: 'gic_chest_8', text: 'B bölmesindeki kasaların tepesine çık' }, { type: 'talk', poi: 'gic_npc_3', text: 'Ayaz Demirel\'e dön' }] } },
  { npcId: 'gic_kora', name: 'Kora Yalın', title: 'Silah Ustası', questId: 'qb_12', x: 40, z: 70, yaw: PI / 2, suit: '#4a1f24', accent: '#ff4a3a', pad: '#8c96a3', hat: 'none', hair: '#c04a2a', prop: 'blade',
    lines: ['Cephanelikte her şeyin bir yeri vardır. Ve şu an bir sandık yerinde değil.', 'Bir de atış poligonunun gölgesinde Dünya Yiyen\'in izini sürdüm. Dev bir makine!', 'Sandığı bul, sonra o canavarı parçala. Ödülün benden.'],
    quest: { title: 'Cephane Envanteri', desc: 'Kayıp cephane sandığını bul ve Dünya Yiyen\'i yen.', steps: [{ type: 'collect', poi: 'gic_chest_5', text: 'Poligon yanındaki sandığı aç' }, { type: 'defeat', poi: 'gic_portal_5', text: 'Dünya Yiyen\'i yen' }, { type: 'talk', poi: 'gic_npc_4', text: 'Kora Yalın\'a dön' }] } },
  { npcId: 'gic_bilge', name: 'Bilge Mert', title: 'Gemi Aşçısı', questId: 'qb_13', x: -84, z: 52, yaw: PI / 2, suit: '#e8e2d8', accent: '#ffd27a', apron: '#d8d0c4', hat: 'chef', prop: 'none',
    lines: ['Uzayda en çok neyi özlersin biliyor musun? Taze baharatı!', 'Son baharat kavanozumu biri ranzaların arasına saklamış. Muzip mürettebat...', 'Bir de kamaradaki sandıkta kurutulmuş meyveler vardı. İkisini de getirirsen ziyafet var.'],
    quest: { title: 'Kayıp Baharat', desc: 'Saklanan baharat kavanozunu ve kuru meyve sandığını bul.', steps: [{ type: 'collect', poi: 'gic_secret_2', text: 'Ranzaların arasındaki kavanozu bul' }, { type: 'collect', poi: 'gic_chest_4', text: 'Kamaradaki sandığı aç' }, { type: 'talk', poi: 'gic_npc_5', text: 'Bilge Mert\'e götür' }] } },
  { npcId: 'gic_seren', name: 'Dr. Seren Ay', title: 'Gemi Doktoru', questId: 'qb_14', x: -45, z: -48, yaw: PI, suit: '#2a6a5a', accent: '#5aff8a', coat: '#f2f5f8', hat: 'none', hair: '#3a2a1a', prop: 'tablet',
    lines: ['Mürettebattan üç kişi zaman kayması hastalığına yakalandı: bir anı iki kez yaşıyorlar.', 'Kaynağı reviredeki portalın ardındaki Zaman Muhafızları. Onları durdur.', 'Atölyeye yakın sandıkta stabilizatör ampulleri var; onlar da lazım.'],
    quest: { title: 'Zaman Hastalığı', desc: 'Zaman Muhafızlarını durdur ve stabilizatör ampullerini getir.', steps: [{ type: 'defeat', poi: 'gic_portal_3', text: 'Zaman kaymasını durdur' }, { type: 'collect', poi: 'gic_chest_9', text: 'Revir sandığını aç' }, { type: 'talk', poi: 'gic_npc_6', text: 'Dr. Seren Ay\'a dön' }] } },
  { npcId: 'gic_vida', name: 'Vida-7', title: 'Bakım Robotu', questId: 'qb_15', x: -102, z: 20, yaw: 0, robot: true, suit: '#c9a23a', accent: '#5affd8', h: 1.6,
    lines: ['Bip. Bakım protokolü 7 etkin. Merhaba, organik.', 'Alt tünellerde iki anomali tespit edildi. Benim paletlerim oraya sığmıyor.', 'Batı alt tünelindeki sandığı ve doğu tünelindeki parlak nesneyi getir. Bip-bop.'],
    quest: { title: 'Tünel Taraması', desc: 'Alt bakım tünellerindeki iki anomaliyi bul.', steps: [{ type: 'collect', poi: 'gic_chest_13', text: 'Batı alt tünelindeki sandığı aç' }, { type: 'collect', poi: 'gic_secret_7', text: 'Doğu alt tünelindeki parıltıyı bul' }, { type: 'talk', poi: 'gic_npc_7', text: 'Vida-7\'ye dön' }] } },
  { npcId: 'gic_fisilti', name: 'Fısıltı', title: 'Kaçak Yolcu', questId: 'qb_16', x: -45, z: 24, yaw: PI, suit: '#2a2d33', accent: '#b07bff', hat: 'hood', hair: '#1a1c20', prop: 'none', h: 1.7,
    lines: ['Şşş! Beni görmedin, tamam mı? Kızıl Çete\'den kaçıyorum.', 'Peşimdeki Fırtına Devi bu bölmede bir geçit açtı. Onu durdurursan ortaya çıkabilirim.', 'Ha, bir de konteynerlerin arasına bir şey sakladım. Bulursan senin olsun.'],
    quest: { title: 'Kaçak Yolcu', desc: 'Fısıltı\'nın zulasını bul ve peşindeki Fırtına Devi\'ni yen.', steps: [{ type: 'collect', poi: 'gic_secret_3', text: 'Konteynerlerin arasındaki zulayı bul' }, { type: 'defeat', poi: 'gic_portal_4', text: 'Fırtına Devi\'ni yen' }, { type: 'talk', poi: 'gic_npc_8', text: 'Fısıltı ile konuş' }] } },
];
const GEMI_PORTALS = [
  { name: 'Korsan Baskını', desc: 'Kızıl Çete korsanları kargo bölmesine çıkarma yaptı.', x: 80, z: 8, yaw: -PI / 2, color: '#ff4a3a', level: 26, rewards: { gold: 2200, crystals: 35, items: { bio_cip: 4 } },
    battle: { mode: 'explore', title: 'Korsan Baskını', arena: 'gemi', enemyLevel: 26, objective: 'kill', waves: [wave([['m2_cete_kabadayisi', 3], ['m2_cete_tetikcisi', 2]], 26), wave([['m2_patlayici_kurye', 3], ['m_nisanci', 2]], 27), wave([['e2_kizil_patron', 1, true], ['m2_cete_tetikcisi', 2]], 28)] } },
  { name: 'Reaktör Muhafızları', desc: 'Arızalı bekçi droidleri reaktörün etrafını sardı.', x: 24, z: -90, yaw: PI, color: '#ffb02e', level: 30, rewards: { gold: 2600, crystals: 40, items: { kristal_toz: 3 } },
    battle: { mode: 'explore', title: 'Reaktör Muhafızları', arena: 'gemi', enemyLevel: 30, objective: 'kill', waves: [wave([['m2_tamir_dronu', 3], ['m_drone', 3]], 30), wave([['m2_kivilcim_topcusu', 3], ['m2_kalkan_birimi', 2]], 31), wave([['e2_simsek_muhafizi', 1, true], ['e2_hurda_mekanik', 1, true]], 32)] } },
  { name: 'Zaman Kayması', desc: 'Revirdeki yarıktan Zaman Muhafızları sızıyor.', x: -60, z: -62, yaw: 0, color: '#5affd8', level: 34, rewards: { gold: 3000, crystals: 45, items: { beceri_kitabi: 1 } },
    battle: { mode: 'explore', title: 'Zaman Kayması', arena: 'lab', enemyLevel: 34, objective: 'kill', modifiers: { enemyHp: 1.1 }, waves: [wave([['m2_saat_nobetcisi', 3], ['m_zaman', 3]], 34), wave([['m2_kum_okcusu', 4]], 35), wave([['e2_cag_sovalyesi', 1, true], ['m2_saat_nobetcisi', 2]], 36)] } },
  { name: 'Fırtına Devi', desc: 'Kaçak yolcunun peşindeki dev, kargo bölmesinde bir geçit açtı. Boss savaşı!', x: -60, z: 0, yaw: PI / 2, color: '#4fa8ff', level: 40, rewards: { gold: 5000, crystals: 90, items: { tier_cekirdek: 1 } },
    battle: { mode: 'explore', title: 'Fırtına Devi', arena: 'gemi', enemyLevel: 40, objective: 'boss', waves: [wave([['m2_cete_kabadayisi', 4], ['m2_cete_tetikcisi', 2]], 39), { enemies: [{ id: 'm2_patlayici_kurye', level: 40, count: 2 }], boss: { id: 'b2_firtina_devi', level: 42 } }] } },
  { name: 'Dünya Yiyen', desc: 'Atış poligonunun ardında devasa bir yok edici makine uyanıyor. Boss savaşı!', x: 66, z: 50, yaw: 0, color: '#ff3b8a', level: 45, rewards: { gold: 6500, crystals: 120, items: { tier_cekirdek: 2 } },
    battle: { mode: 'explore', title: 'Dünya Yiyen', arena: 'gemi', enemyLevel: 45, objective: 'boss', waves: [wave([['m_robot', 4], ['m2_kivilcim_topcusu', 2]], 44), wave([['e2_demir_yargic', 1, true], ['m2_kalkan_birimi', 2]], 45), { enemies: [{ id: 'm2_tamir_dronu', level: 45, count: 2 }], boss: { id: 'b2_dunya_yiyen', level: 47 } }] } },
];
const GEMI_DEFS = {
  chests: [
    [-36, 94, 'bronz', PI / 2], [3, 20, 'bronz', -PI / 2], [-20, 48, 'bronz', 0], [-78, 74, 'gumus', PI], [85, 82, 'gumus', PI], [-92.5, -28, 'gumus', PI / 2], [90, -14, 'bronz', -PI / 2],
    [51.5, -15.5, 'altin', 0], [-20, -72, 'gumus', 0], [88, -72, 'bronz', 0], [30, -115, 'altin', 0], [102, 80, 'gumus', PI], [-75, -100, 'altin', PI / 2],
  ],
  secrets: [
    { x: -12, z: 110.5, name: 'Eski Seyir Pusulası', hint: 'Kaptan kürsüsünün arkasında, pencereye en yakın köşede.' },
    { x: -62, z: 82, name: 'Baharat Kavanozu', hint: 'Kamaralarda iki ranza sırasının arasındaki dar boşluğa bak.' },
    { x: -69, z: -22, name: 'Fısıltı\'nın Zulası', hint: 'A bölmesinde güney konteyner sıralarının arasındaki aralık.' },
    { x: 60, z: -73, name: 'Kayıp Kalibrasyon Çipi', hint: 'Atölyede iki tezgâhın arasında, duvarın dibinde.' },
    { x: -34, z: -118.5, name: 'Kor Kristali Parçası', hint: 'Makine dairesinde üst yürüme yolunun batı ucunun köşesi.', y: 3 },
    { x: -102, z: 83, name: 'Kayıp Mürettebat Künyesi', hint: 'Batı bakım tünelinin kuzeydeki çıkmaz ucu.' },
    { x: 75, z: -100, name: 'Parlayan Anomali', hint: 'Doğu alt bakım tünelinin ortasında bir şey ışıldıyor.' },
  ],
  lore: [
    { x: -12, z: 93, yaw: 0, title: 'Seyir Kaydı — Gün 417', text: 'Rota ikinci kez kendiliğinden değişti. Kimse dümene dokunmadı. Kayıtlarda tanımadığım bir yetki kodu var: "KÇ-0". Kızıl Çete mi?' },
    { x: -3.5, z: 40, yaw: PI / 2, title: 'Göksavar Teknik Özeti', text: 'Uzunluk 2,4 km. Mürettebat 340. Ana güç: "Kor" sınıfı yıldız çekirdeği reaktörü. Omurga koridoru köprüyü makine dairesine bağlar.' },
    { x: -55, z: 74, yaw: 0, title: 'Kamara Duyurusu', text: 'Ranzalarda yemek yemek yasaktır. Aşçı Bilge Mert\'in baharatlarını saklamak da. Bunu yapanı Bilge mutlaka bulur.' },
    { x: -91, z: -52, yaw: PI / 2, title: 'Revir Notları', text: 'Zaman kayması hastalığı: hasta aynı anı iki kez yaşar, sonra ikisini de hatırlamaz. Kaynağı geminin dışında değil, içinde.' },
    { x: 40, z: -58, yaw: 0, title: 'Atölye Panosu', text: 'Vida-7\'nin paletleri yenilendi. Lütfen tünellerde ona yol verin; kendisi hâlâ "organik" kelimesini iltifat sanıyor.' },
    { x: -30, z: -86, yaw: 0, title: 'Kor Reaktörü Uyarısı', text: 'Halkalar dönmeyi bırakırsa hemen makine dairesini boşaltın. Halkalar dönüyorsa: her şey yolunda, kahveni iç.' },
  ],
  npcs: GEMI_NPCS,
  portals: GEMI_PORTALS,
  secretColor: '#ffe07f',
};

function buildGemiIc(quality) {
  const bounds = { minX: -110, maxX: 110, minZ: -122, maxZ: 122 };
  const K = makeKit(quality, bounds);
  const scene = baseScene('#04030a', '#0b0910', 60, 260);
  scene.add(new THREE.HemisphereLight('#b8c4ec', '#1c1816', K.lo ? 1.0 : 0.58));
  const key = new THREE.DirectionalLight('#ffe2c4', K.lo ? 1.0 : 0.8); key.position.set(60, 140, 40); scene.add(key);
  const fill = new THREE.DirectionalLight('#7a8cff', 0.3); fill.position.set(-120, 50, -60); scene.add(fill);
  scene.userData.grade = { exposure: 1.0, contrast: 1.12, saturation: 1.08, vignette: 0.34 }; scene.userData.envIntensity = 0.4;
  addSpace(K, scene, { seed: 17, neb1: '#4a1648', neb2: '#123a66', base: '#05030c' });
  for (const rr of GEMI_ROOMS) buildRoom(K, { wall: SH.wall, floor: SH.floor, trim: SH.trim, ...rr });
  const r = rng(777);

  // ---- Köprü
  platform(K, -14, 100, 14, 112, 1.2, { floor: '#3a4656', side: '#2a313c', trim: '#4fd8ff', ramps: [{ side: 'S', a: -4, b: 4, len: 5 }], rails: 'NSEW' });
  K.collide(-0.8, 0, 106.2, 0.8, 2.6, 107.8);
  K.box(0, 1.6, 107, 1.4, 0.8, 1.4, 'matte', '#262b33'); K.box(0, 2.4, 107.6, 1.4, 1.4, 0.3, 'matte', '#262b33');
  for (const s of [-1, 1]) K.box(s * 0.8, 2.0, 107, 0.2, 0.2, 1.4, 'glow', '#4fd8ff', { inten: 2 });
  for (const [x0, z0, x1, z1] of [[-30, 96, -20, 98], [20, 96, 30, 98], [-36, 104, -32, 112], [32, 104, 36, 112]]) {
    K.solid(x0, z0, x1, z1, 0, 1.0, 'metal', '#2a313c');
    if (x1 - x0 > z1 - z0) K.box((x0 + x1) / 2, 1.35, z1 - 0.3, x1 - x0 - 0.4, 0.6, 0.05, 'holo', '#6fe0ff', { rx: 0.4, inten: 1.0 });
    else K.box(x0 < 0 ? x1 - 0.3 : x0 + 0.3, 1.35, (z0 + z1) / 2, 0.05, 0.6, z1 - z0 - 0.4, 'glow', '#ffb02e', { inten: 1.5 });
  }
  K.solid(19, 105, 25, 111, 0, 1.0, 'metal', '#2a313c'); K.box(22, 1.03, 108, 5.6, 0.04, 5.6, 'holo', '#2a7aba', { inten: 0.8 });
  K.landmark('Köprü', 0, 105);
  K.light(0, 8, 104, '#a8dcff', 160, 50, 10);
  {
    const P = K.part(); P.sph(0, 0, 0, 1.4, 'glow', '#4fd8ff', { inten: 0.8 }); P.torus(0, 0, 0, 2.0, 0.03, 'glow', '#ffffff', { rx: PI / 2, inten: 1.8 }); P.sph(1.9, 0.2, 0, 0.18, 'glow', '#ff6a3a', { inten: 2.5 });
    const tac = P.build('mb_tactical'); tac.position.set(22, 2.6, 108);
    tac.traverse((o) => { if (o.isMesh) { o.material = K.own(o.material.clone(), 'mats'); o.material.transparent = true; o.material.opacity = 0.6; o.material.blending = THREE.AdditiveBlending; o.material.depthWrite = false; } });
    scene.add(tac);
    // warp streaks beyond the bridge window
    const N = K.lo ? 120 : K.hi ? 420 : 240, pos = new Float32Array(N * 6), colA = new Float32Array(N * 6), seed = new Float32Array(N * 3);
    for (let i = 0; i < N; i++) { seed[i * 3] = (r() - 0.5) * 260; seed[i * 3 + 1] = -50 + r() * 120; seed[i * 3 + 2] = 130 + r() * 300; const b = 0.6 + r() * 0.8; colA[i * 6] = 0.7 * b; colA[i * 6 + 1] = 0.85 * b; colA[i * 6 + 2] = 1.2 * b; colA[i * 6 + 3] = 0.1; colA[i * 6 + 4] = 0.15; colA[i * 6 + 5] = 0.3; }
    const lg = K.own(new THREE.BufferGeometry()); lg.setAttribute('position', new THREE.BufferAttribute(pos, 3)); lg.setAttribute('color', new THREE.BufferAttribute(colA, 3));
    const streaks = new THREE.LineSegments(lg, K.own(new THREE.LineBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.85, fog: false, toneMapped: false, depthWrite: false }), 'mats'));
    streaks.frustumCulled = false; streaks.name = 'mb_warp'; scene.add(streaks);
    { // warp tunnel glow + vanishing point
      const tg = K.own(new THREE.CylinderGeometry(150, 45, 320, K.lo ? 16 : 32, 6, true)); tg.rotateX(PI / 2);
      const tp = tg.attributes.position, tc = new Float32Array(tp.count * 3), c1 = new THREE.Color('#2a3a9a'), c2 = new THREE.Color('#7a4ad8'), cc = new THREE.Color();
      for (let i = 0; i < tp.count; i++) { const f = (tp.getZ(i) + 160) / 320, ang = Math.atan2(tp.getY(i), tp.getX(i)); cc.copy(c1).lerp(c2, 0.5 + 0.5 * Math.sin(ang * 3)); const k = 0.12 + 0.55 * f * f; tc[i * 3] = cc.r * k; tc[i * 3 + 1] = cc.g * k; tc[i * 3 + 2] = cc.b * k; }
      tg.setAttribute('color', new THREE.BufferAttribute(tc, 3));
      const tun = new THREE.Mesh(tg, K.own(new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.BackSide, fog: false, toneMapped: false }), 'mats'));
      tun.position.set(0, 10, 290); tun.name = 'mb_warp_tunnel'; scene.add(tun);
      const vp = new THREE.Sprite(K.own(new THREE.SpriteMaterial({ map: K.softTex, color: '#cfe0ff', blending: THREE.AdditiveBlending, depthWrite: false, fog: false, transparent: true, opacity: 0.9, toneMapped: false }), 'mats'));
      vp.scale.setScalar(70); vp.position.set(0, 10, 440); vp.name = 'mb_warp_core'; scene.add(vp);
      K.ups.push((dt, t) => { tun.rotation.z = t * 0.15; vp.material.opacity = 0.75 + 0.15 * Math.sin(t * 2.1); });
    }
    K.ups.push((dt, t) => {
      tac.rotation.y = t * 0.5;
      for (let i = 0; i < N; i++) {
        let z = seed[i * 3 + 2] - dt * 140; if (z < 125) z += 300; seed[i * 3 + 2] = z;
        const x = seed[i * 3], y = seed[i * 3 + 1], len = 6 + (430 - z) * 0.05;
        pos[i * 6] = x; pos[i * 6 + 1] = y; pos[i * 6 + 2] = z; pos[i * 6 + 3] = x; pos[i * 6 + 4] = y; pos[i * 6 + 5] = z + len;
      }
      lg.attributes.position.needsUpdate = true;
    });
  }

  // ---- Mürettebat Kamaraları
  for (const [x0, x1] of [[-92, -80], [-76, -64], [-60, -48], [-44, -32], [-28, -18]]) {
    for (const [z0, z1] of [[80, 84.2], [40.8, 45]]) {
      K.solid(x0, z0, x1, z1, 0, 2.6, 'matte', '#7a6a58');
      for (const y of [0.6, 1.9]) K.box((x0 + x1) / 2, y, z0 < 60 ? z1 + 0.02 : z0 - 0.02, x1 - x0 - 0.6, 0.35, 0.06, 'matte', '#3a4a6a');
      K.box((x0 + x1) / 2, 2.62, (z0 + z1) / 2, x1 - x0, 0.05, z1 - z0, 'glow', '#ffd27a', { inten: 0.8 });
    }
  }
  for (const [x0, z0, x1, z1] of [[-50, 55, -40, 57], [-50, 67, -40, 69], [-35, 55, -25, 57], [-35, 67, -25, 69]]) {
    K.solid(x0, z0, x1, z1, 0, 0.9, 'metal', '#9a8a74');
    for (let x = x0 + 1; x < x1; x += 2) { K.box(x, 0.45, z0 - 0.7, 0.6, 0.5, 0.6, 'matte', '#5a4a3a'); K.box(x, 0.45, z1 + 0.7, 0.6, 0.5, 0.6, 'matte', '#5a4a3a'); }
  }
  K.solid(-92, 48, -86, 56, 0, 1.1, 'metal', '#b8b0a4'); K.box(-89, 1.2, 50, 1.2, 0.2, 1.2, 'glow', '#ff6a2a', { inten: 1.6 }); K.box(-89, 1.2, 54, 1.2, 0.2, 1.2, 'glow', '#ff6a2a', { inten: 1.6 });
  K.landmark('Mürettebat Kamaraları', -55, 62);
  K.light(-55, 6.5, 62, '#ffe4c0', 120, 45);

  // ---- Cephanelik
  for (const [x0, z0, x1, z1] of [[20, 81, 50, 84.3], [56, 81, 76, 84.3], [20, 40.7, 50, 44]]) {
    K.solid(x0, z0, x1, z1, 0, 3.0, 'metal', '#2e2a30');
    const inner = z0 > 60 ? z0 - 0.05 : z1 + 0.05;
    for (let x = x0 + 1; x < x1 - 0.5; x += 1.5) { K.box(x, 1.6, inner, 0.18, 1.6, 0.12, 'metal', '#8c96a3'); K.box(x, 2.0, inner, 0.12, 0.5, 0.14, 'glow', '#ff4a3a', { inten: 1.8 }); }
  }
  K.solid(52, 59, 58, 65, 0, 1.0, 'metal', '#2e2a30'); K.box(55, 1.03, 62, 5.4, 0.04, 5.4, 'holo', '#8a2a2a', { inten: 0.8 });
  for (const [z0, z1] of [[44, 47], [50, 53], [70, 73], [76, 79]]) { K.solid(90, z0, 92, z1, 0, 2.2, 'metal', '#6a5a4a'); K.cyl(89.95, 1.4, (z0 + z1) / 2, 0.8, 0.06, 'glow', '#ff4a3a', { rz: PI / 2, inten: 2 }); K.cyl(89.9, 1.4, (z0 + z1) / 2, 0.4, 0.07, 'glow', '#ffffff', { rz: PI / 2, inten: 2 }); }
  for (const z of [48.5, 74.5]) K.box(80, 0.02, z, 18, 0.02, 0.2, 'glow', '#ff4a3a', { inten: 1.4 });
  K.landmark('Cephanelik', 55, 62);
  K.light(55, 7.5, 62, '#ffb0a0', 110, 45);
  {
    const P = K.part(); P.box(0, 0, 0, 2.4, 0.3, 0.35, 'glow', '#ff6a5a', { inten: 1.4 }); P.box(-0.6, -0.4, 0, 0.3, 0.6, 0.25, 'glow', '#ff6a5a', { inten: 1.4 }); P.box(1.4, 0.05, 0, 0.8, 0.12, 0.12, 'glow', '#ffffff', { inten: 2 }); P.torus(0, 0, 0, 1.8, 0.03, 'glow', '#ff4a3a', { rx: PI / 2, inten: 2 });
    const holo = P.build('mb_weapon_holo'); holo.position.set(55, 2.6, 62); scene.add(holo);
    K.ups.push((dt, t) => { holo.rotation.y = t * 0.8; holo.position.y = 2.6 + Math.sin(t * 1.4) * 0.12; });
  }

  // ---- Kargo Bölmeleri
  const contColors = ['#a0522d', '#2a6aa8', '#5a8a3a', '#c9a23a', '#7a3a6a', '#3a7a7a'];
  const containerStack = (x0, z0, x1, z1, layers) => {
    K.collide(x0, -1, z0, x1, layers * 2.7, z1); K.contact(x0, z0, x1, z1, 1.3, 0.38);
    for (let l = 0; l < layers; l++) {
      for (let x = x0; x < x1 - 0.5; x += 6) {
        const xe = Math.min(x1, x + 6), col = contColors[Math.floor(r() * contColors.length)];
        K.span(x + 0.05, l * 2.7, z0, xe - 0.05, l * 2.7 + 2.65, z1, 'metal', col);
        if (!K.lo) for (let rx = x + 0.6; rx < xe - 0.3; rx += 0.9) { K.span(rx - 0.06, l * 2.7 + 0.1, z0 - 0.06, rx + 0.06, l * 2.7 + 2.55, z0, 'metal', shade(col, -0.2)); K.span(rx - 0.06, l * 2.7 + 0.1, z1, rx + 0.06, l * 2.7 + 2.55, z1 + 0.06, 'metal', shade(col, -0.2)); }
      }
    }
  };
  for (const [x0, x1] of [[-90, -72], [-66, -48], [-42, -24]]) { containerStack(x0, -26, x1, -18, 2); containerStack(x0, 18, x1, 26, x0 === -66 ? 3 : 2); }
  for (const [x0, x1] of [[20, 38], [44, 62], [68, 90]]) { containerStack(x0, -26, x1, -18, x0 === 44 ? 1 : 2); containerStack(x0, 18, x1, 26, 2); }
  for (const z of [-29.2, 29.2]) K.box(-55, 13, z, 80, 0.6, 0.6, 'metal', '#5a5448');
  for (const [x0, x1, h] of [[44, 47, 1.4], [47, 50, 2.8], [50, 53, 4.2]]) { K.span(x0 + 0.05, 0, -17, x1 - 0.05, h, -14, 'metal', '#7a5a3a'); K.floorRect(x0, -17, x1, -14, h + 0.012, '#8a6a46'); K.flat(x0, -17, x1, -14, h); K.span(x0, h - 0.1, -14.03, x1, h - 0.02, -13.97, 'glow', '#5affd8', { inten: 2 }); }
  K.lowG({ x: 55, z: 0, r: 18, g: 0.4 });
  if (K.lo) K.cyl(55, 0.02, 0, 17.5, 0.02, 'glow', '#0a4a44', { inten: 1 });
  else {
    K.cyl(55, 0.02, 0, 17.5, 0.02, 'floor', '#2c5450');
    if (K.hi) for (const [rr, k] of [[17.2, 1.3], [12, 0.8], [6.5, 0.9]]) K.torus(55, 0.035, 0, rr, 0.06, 'glow', '#5affd8', { rx: PI / 2, inten: k });
  }
  K.solid(53, -2, 57, 2, 0, 1.2, 'metal', '#2e3a38'); K.cyl(55, 1.3, 0, 1.6, 0.2, 'flick', '#5affd8', { inten: 2.4 });
  for (let i = 0; i < 6; i++) K.box(55 + Math.cos(i) * 2.2, 0.7, Math.sin(i) * 2.2, 0.6, 0.05, 0.1, 'glow', '#ff4a3a', { ry: i, inten: 2 });
  K.landmark('Kargo Bölmesi A', -55, 0); K.landmark('Kargo Bölmesi B', 55, 0);
  K.light(-55, 12, 0, '#fff0d0', 170, 55, 8); K.light(55, 12, 0, '#c8fff0', 150, 55, 7);
  {
    // gantry crane (cargo A)
    const P = K.part();
    P.box(0, 0, 0, 2.0, 1.0, 58, 'metal', '#c9a23a'); P.box(0, -0.55, 0, 1.6, 0.1, 57, 'glow', '#ffcf3a', { inten: 1.2 });
    for (const s of [-1, 1]) P.box(0, 0.2, s * 29.2, 3.0, 1.4, 1.2, 'metal', '#3a3f48');
    const crane = P.build('mb_crane'); crane.position.set(-55, 13, 0); scene.add(crane);
    const T2 = K.part(); T2.box(0, 0, 0, 2.6, 1.2, 2.6, 'metal', '#3a3f48'); T2.cyl(0, -3.5, 0, 0.05, 6, 'metal', '#9aa4b0'); T2.box(0, -6.8, 0, 1.2, 0.6, 1.2, 'metal', '#c9a23a'); T2.box(0, -6.4, 0, 0.3, 0.2, 0.3, 'pulse', '#ff4a3a', { inten: 3 });
    const trolley = T2.build('mb_trolley'); trolley.position.y = -1.1; crane.add(trolley);
    K.ups.push((dt, t) => { crane.position.x = -55 + Math.sin(t * 0.12) * 32; trolley.position.z = Math.sin(t * 0.31) * 20; });
    // floating containers in cargo B low-g zone
    const nF = K.lo ? 6 : 12, cg = K.part(); cg.box(0, 0, 0, 1, 1, 1, 'metal', '#ffffff'); cg.box(0, 0, 0.51, 0.9, 0.9, 0.02, 'metal', '#999999'); cg.box(0, 0, -0.51, 0.9, 0.9, 0.02, 'metal', '#999999');
    const fl = new THREE.InstancedMesh(cg.geom('metal'), K.mats.metal, nF); fl.name = 'mb_float_containers'; fl.frustumCulled = false;
    const fd = new Float32Array(nF * 5), dm = new THREE.Object3D(), cc = new THREE.Color();
    for (let i = 0; i < nF; i++) { fd[i * 5] = r() * PI * 2; fd[i * 5 + 1] = 5 + r() * 9; fd[i * 5 + 2] = 4 + r() * 8; fd[i * 5 + 3] = r() * 10; fd[i * 5 + 4] = 1 + r() * 1.4; fl.setColorAt(i, cc.set(contColors[i % contColors.length])); }
    scene.add(fl);
    K.ups.push((dt, t) => {
      for (let i = 0; i < nF; i++) {
        const a = fd[i * 5] + t * 0.04, rad = fd[i * 5 + 1], ph = fd[i * 5 + 3], s = fd[i * 5 + 4];
        dm.position.set(55 + Math.cos(a) * rad, fd[i * 5 + 2] + Math.sin(t * 0.45 + ph) * 1.0, Math.sin(a) * rad); dm.rotation.set(t * 0.1 + ph, t * 0.07, ph); dm.scale.set(s * 2.2, s, s); dm.updateMatrix(); fl.setMatrixAt(i, dm.matrix);
      }
      fl.instanceMatrix.needsUpdate = true;
    });
  }

  // ---- Revir
  for (const x of [-86, -76, -66, -56]) { K.solid(x - 2, -46, x + 2, -41, 0, 0.8, 'matte', '#e8eef2'); K.box(x, 0.85, -42, 3.6, 0.15, 1.2, 'matte', '#ffffff'); K.box(x, 2.4, -40.78, 1.6, 1.0, 0.04, 'metal', '#3a414c'); K.box(x, 2.4, -40.75, 1.4, 0.8, 0.05, 'holo', '#7aff9a', { inten: 1.0 }); }
  for (const x of [-85, -75, -65]) { K.collide(x - 1.6, -1, -72.6, x + 1.6, 4, -69.4); K.contact(x - 1.6, -72.6, x + 1.6, -69.4, 0.9, 0.5); K.cyl(x, 0.3, -71, 1.6, 0.6, 'metal', '#8c96a3'); K.cyl(x, 2.4, -71, 1.4, 3.6, 'glass', '#c8ffe0'); K.cyl(x, 2.0, -71, 1.25, 2.8, 'pulse', '#2aff8a', { inten: 0.8 }); K.cyl(x, 4.4, -71, 1.6, 0.5, 'metal', '#8c96a3'); }
  for (const z of [-63.5, -52.5]) K.solid(-35.5, z - 0.5, -34.5, z + 0.5, 0, 4.4, 'metal', '#c9d1db');
  K.box(-35, 4.6, -58, 1.2, 0.4, 12, 'metal', '#c9d1db'); K.box(-35, 4.35, -58, 0.3, 0.06, 10, 'flick', '#5aff8a', { inten: 2.5 });
  K.landmark('Revir', -55, -58);
  K.light(-55, 6.5, -58, '#d8ffe4', 100, 40);

  // ---- Bakım Atölyesi
  for (const [x0, z0, x1, z1] of [[25, -46, 37, -43], [45, -46, 57, -43], [25, -72, 37, -69], [65, -72, 77, -69]]) {
    K.solid(x0, z0, x1, z1, 0, 1.0, 'metal', '#6a5d50');
    for (let i = 0; i < (K.lo ? 2 : 5); i++) K.box(x0 + 1 + r() * (x1 - x0 - 2), 1.1 + r() * 0.2, (z0 + z1) / 2 + (r() - 0.5), 0.3 + r() * 0.6, 0.2 + r() * 0.3, 0.3 + r() * 0.5, 'metal', ['#8c96a3', '#c9a23a', '#3a3f48'][i % 3], { ry: r() * 3 });
  }
  K.solid(78, -48, 84, -44, 0, 0.5, 'metal', '#3a3f48'); K.box(81, 2.2, -46, 1.6, 2.4, 1.0, 'metal', '#c9a23a'); K.sph(81, 3.8, -46, 0.6, 'metal', '#8c96a3'); K.box(81, 3.85, -45.5, 0.6, 0.12, 0.1, 'glow', '#5affd8', { inten: 2.4 });
  K.landmark('Bakım Atölyesi', 55, -58);
  K.light(55, 6.5, -58, '#ffe0b8', 100, 40);

  // ---- Makine Dairesi
  platform(K, -36, -119.3, 36, -110, 3, { floor: '#3a3f46', side: '#2a2e35', trim: '#ff6a2a', ramps: [{ side: 'W', a: -119.3, b: -112, len: 8 }, { side: 'E', a: -119.3, b: -112, len: 8 }], rails: 'NEW' });
  K.collide(-7, -1, -107, 7, 18, -93); K.contact(-6.5, -106.5, 6.5, -93.5, 1.6, 0.35);
  K.cyl(0, 1.0, -100, 6.5, 2.0, 'metal', '#2a2e35'); K.torus(0, 2.05, -100, 6.0, 0.15, 'glow', '#ff6a2a', { rx: PI / 2, inten: 2.4 });
  for (let i = 0; i < 4; i++) { const a = i * PI / 2 + PI / 4, px = Math.cos(a) * 5.4, pz = -100 + Math.sin(a) * 5.4; K.cyl(px, 7.5, pz, 0.6, 11, 'metal', '#4a4f58'); K.sph(px, 13.2, pz, 0.8, 'pulse', '#ffb02e', { inten: 2.4 }); }
  K.cyl(0, 16.5, -100, 3.2, 1.6, 'metal', '#2a2e35'); K.cyl(0, 15.6, -100, 2.6, 0.3, 'glow', '#ff6a2a', { inten: 2 });
  for (const [x, z] of [[0, -93], [0, -107], [7, -100], [-7, -100]]) { const tx = x === 0 ? 0 : Math.sign(x) * 49, tz = x === 0 ? (z > -100 ? -80.8 : -119) : z; const cx = (x + tx) / 2, cz = (z + tz) / 2, lx = Math.abs(tx - x), lz = Math.abs(tz - z), w = K.hi ? 0.32 : 1.0;
    if (K.hi) { K.box(cx, 0.016, cz, x === 0 ? 1.1 : lx, 0.03, x === 0 ? lz : 1.1, 'metal', '#22262c'); for (const e of [-0.42, 0.42]) K.box(cx + (x === 0 ? e : 0), 0.035, cz + (x === 0 ? 0 : e), x === 0 ? 0.1 : lx, 0.04, x === 0 ? lz : 0.1, 'metal', '#4a4f58'); } // recessed conduit (high)
    K.box(cx, 0.02 + (K.hi ? 0.006 : 0), cz, x === 0 ? w : lx, 0.03, x === 0 ? lz : w, 'pulse', '#ff6a2a', { inten: 1.6 }); }
  for (const s of [-1, 1]) {
    {
      const z0 = -92, z1 = -84, x0 = s > 0 ? 42 : -48.6, x1 = s > 0 ? 48.6 : -42;
      K.solid(x0, z0, x1, z1, 0, 6, 'metal', '#4a4f58');
      K.cyl((x0 + x1) / 2, 3, (z0 + z1) / 2, 3.0, 6.2, 'metal', '#5a606b');
      K.cyl((x0 + x1) / 2, 3, (z0 + z1) / 2, 3.08, 0.3, 'pulse', '#ff6a2a', { inten: 2 });
    }
    K.pipe(s * 45, 6, -88, s * 8, 14, -100, 0.5, 'metal', '#6b5a44');
  }
  K.landmark('Makine Dairesi', 0, -100);
  K.light(0, 10, -100, '#ff9a5a', 320, 60, 9);
  {
    const P = K.part(); P.sph(0, 0, 0, 2.6, 'glow', '#ffd08a', { inten: 2.6 }); P.sph(0, 0, 0, 3.2, 'field', '#ff6a2a', { inten: 0.8 });
    const core = P.build('mb_reactor_core'); core.position.set(0, 7.5, -100); scene.add(core);
    // containment: glass cylinder with metal hoops, plus a soft halo sprite that breathes with the core
    K.cyl(0, 7.5, -100, 3.7, 10.6, 'glass', '#ffd0a0');
    for (const y of [2.4, 5.0, 10.0, 12.6]) K.torus(0, y, -100, 3.75, 0.12, 'metal', '#5a606b', { rx: PI / 2 });
    for (let i = 0; i < 8; i++) { const a = i * PI / 4; K.box(Math.cos(a) * 3.75, 7.5, -100 + Math.sin(a) * 3.75, 0.22, 10.4, 0.22, 'metal', '#4a4f58', { ry: -a }); }
    const halo = new THREE.Sprite(K.own(new THREE.SpriteMaterial({ map: K.softTex, color: '#ff8a3a', blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0.55, toneMapped: false }), 'mats'));
    halo.scale.setScalar(16); halo.position.set(0, 7.5, -100); halo.name = 'mb_reactor_halo'; scene.add(halo);
    K.ups.push((dt, t) => { halo.material.opacity = 0.42 + 0.12 * Math.sin(t * 3.2) + 0.05 * Math.sin(t * 7.7); });
    const rings = [];
    for (let i = 0; i < 3; i++) { const R = K.part(); R.torus(0, 0, 0, 4.2 + i * 0.9, 0.18, 'metal', '#8c96a3'); R.torus(0, 0, 0, 4.2 + i * 0.9, 0.07, 'glow', i === 1 ? '#ffb02e' : '#ff6a2a', { inten: 2.4 }); const g = R.build('mb_reactor_ring'); g.position.set(0, 7.5, -100); scene.add(g); rings.push(g); }
    const beamM = new THREE.Mesh(K.own(new THREE.CylinderGeometry(0.9, 0.9, 13, K.seg, 1, true)), K.own(new THREE.MeshBasicMaterial({ color: '#ff8a3a', transparent: true, opacity: 0.35, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false }), 'mats'));
    beamM.position.set(0, 8.5, -100); scene.add(beamM);
    const NA = 4, SEG = K.lo ? 5 : 8, ap = new Float32Array(NA * SEG * 6), ag = K.own(new THREE.BufferGeometry());
    ag.setAttribute('position', new THREE.BufferAttribute(ap, 3));
    const arcs = new THREE.LineSegments(ag, K.own(new THREE.LineBasicMaterial({ color: '#ffe0a0', transparent: true, opacity: 0.9, toneMapped: false }), 'mats'));
    arcs.frustumCulled = false; scene.add(arcs);
    const tops = []; for (let i = 0; i < 4; i++) { const a = i * PI / 2 + PI / 4; tops.push(Math.cos(a) * 5.4, 13.2, -100 + Math.sin(a) * 5.4); }
    const lightRef = { pl: null };
    K.ups.push((dt, t) => {
      const pulse = 1 + Math.sin(t * 3.2) * 0.06 + Math.sin(t * 7.7) * 0.03; core.scale.setScalar(pulse);
      rings[0].rotation.set(t * 0.7, 0, t * 0.2); rings[1].rotation.set(PI / 2, t * 0.5, 0); rings[2].rotation.set(t * -0.4, t * 0.3, PI / 3);
      beamM.material.opacity = 0.25 + 0.12 * Math.sin(t * 5);
      const arcOn = Math.sin(t * 9) > -0.2;
      let k = 0;
      for (let a = 0; a < NA; a++) {
        let px = 0, py = 7.5, pz = -100;
        for (let s = 1; s <= SEG; s++) {
          const f = s / SEG, j = s < SEG ? 0.6 : 0;
          const nx = tops[a * 3] * f + (Math.random() - 0.5) * j, ny = 7.5 + (tops[a * 3 + 1] - 7.5) * f + (Math.random() - 0.5) * j, nz = -100 + (tops[a * 3 + 2] + 100) * f + (Math.random() - 0.5) * j;
          ap[k++] = px; ap[k++] = py; ap[k++] = pz; ap[k++] = arcOn ? nx : px; ap[k++] = arcOn ? ny : py; ap[k++] = arcOn ? nz : pz;
          px = nx; py = ny; pz = nz;
        }
      }
      ag.attributes.position.needsUpdate = true;
      if (lightRef.pl === null) { lightRef.pl = false; scene.traverse((o) => { if (o.isPointLight && Math.abs(o.position.z + 100) < 0.1 && Math.abs(o.position.x) < 0.1) lightRef.pl = o; }); }
      if (lightRef.pl) lightRef.pl.intensity = 320 * (0.85 + 0.15 * Math.sin(t * 11) * Math.sin(t * 3.7));
    });
  }

  // ---- Bakım tünelleri: steam vents
  {
    const vents = [[-102, -40], [-102, 40], [102, -30], [102, 50], [-75, -100], [75, -100], [-102, -80], [102, -80], [-9.5, -93], [9.5, -93], [-12, -86], [12, -86]];
    for (const [x, z] of vents) { K.box(x, 0.02, z, 1.6, 0.04, 1.6, 'metal', '#2a2e35'); for (let i = -2; i <= 2; i++) K.box(x + i * 0.3, 0.05, z, 0.08, 0.02, 1.4, 'matte', '#15181c'); }
    addSteam(K, scene, vents.map(([x, z]) => [x, 0.1, z, 3.4]));
    K.landmark('Batı Bakım Tüneli', -102, 0); K.landmark('Doğu Bakım Tüneli', 102, 0);
  }
  dressGemi(K);
  atmosphere(K, scene, { seed: 717, shafts: [[0, 17.6, -100, 3.0, 5.2, '#ff9a5a', 0.012]] });
  return assemble(K, scene, GEMI_DEFS, 'gic', { spawn: new THREE.Vector3(0, 0, 75), spawnYaw: 0, bounds, farHint: 500, outside: 'Gemi Gövdesi' });
}

// =====================================================================================================================
export const MAPS = {
  istasyon: {
    id: 'istasyon', name: 'Ufuk-9 Uzay İstasyonu',
    desc: 'Telvara gezegeninin yörüngesindeki dev istasyon: gözlem güvertesinden halkalı gezegen manzarası, gemilerle dolu ana hangar, düşük yerçekimli Sıfır-G kubbesi, hava kilitleri ve dış gövde iskeleleri.',
    size: [236, 227], arenas: ['uzay', 'lab'], music: 'explore', theme: 'uzay',
    build: (quality) => buildIstasyon(quality),
  },
  gemi_ic: {
    id: 'gemi_ic', name: 'Göksavar — Dev Gemi İçi',
    desc: 'Warp hızında ilerleyen dev gemi Göksavar\'ın içi: köprü, nabız gibi atan Kor reaktörlü makine dairesi, kargo bölmeleri, cephanelik, mürettebat kamaraları, revir ve dar bakım tünelleri.',
    size: [208, 240], arenas: ['gemi', 'lab'], music: 'explore', theme: 'gemi',
    build: (quality) => buildGemiIc(quality),
  },
};

const mapNpc = (list, map, prefix) => list.map((n, i) => ({ npcId: n.npcId, name: n.name, title: n.title, map, poiId: `${prefix}_npc_${i + 1}`, questId: n.questId, lines: n.lines.slice(), quest: n.quest }));
/** All NPCs of maps B with their quest hooks (quest.steps reference POI ids of the same map). */
export const NPCS_B = [...mapNpc(ISTASYON_NPCS, 'istasyon', 'ist'), ...mapNpc(GEMI_NPCS, 'gemi_ic', 'gic')];
export const QUEST_IDS_B = NPCS_B.map((n) => n.questId);
