// SON CEMBER · harita-zemin: Karasu Adasi'nin SAF matematigi (THREE'siz, DOM'suz; Node'da da calisir).
// Gurultu, kiyi cizgisi ve HAM yukseklik (duzluk/yol duzlemesi oncesi). Yalniz harita.js ve arazi-izgara.js ice aktarir.
// Butun rastgelelik tam sayi karmasindan gelir: her cihazda ayni ada.

/* ---------- uretec (mulberry32) ---------- */
export function uretec(tohum) {
  let a = tohum >>> 0;
  return function () {
    a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/* ---------- yardimcilar ---------- */
export const kis = (v, a, b) => (v < a ? a : v > b ? b : v);
export const kar = (a, b, t) => a + (b - a) * t;
export function yum(a, b, v) {               // smoothstep (a < b)
  let t = (v - a) / (b - a);
  t = t < 0 ? 0 : t > 1 ? 1 : t;
  return t * t * (3 - 2 * t);
}

/* ---------- 2B egim (Perlin) gurultusu: yaklasik -1..1 ---------- */
const GX = [1, -1, 1, -1, 1.4142, -1.4142, 0, 0];
const GZ = [1, 1, -1, -1, 0, 0, 1.4142, -1.4142];
function karma(ix, iz, t) {
  let h = Math.imul(ix, 0x27d4eb2d) ^ Math.imul(iz, 0x165667b1) ^ Math.imul(t + 1, 0x9e3779b1);
  h = Math.imul(h ^ (h >>> 15), 0x85ebca6b);
  h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35);
  return (h ^ (h >>> 16)) >>> 0;
}
export function gurultu(x, z, t) {
  const ix = Math.floor(x), iz = Math.floor(z);
  const fx = x - ix, fz = z - iz;
  const u = fx * fx * fx * (fx * (fx * 6 - 15) + 10);
  const v = fz * fz * fz * (fz * (fz * 6 - 15) + 10);
  const a = karma(ix, iz, t) & 7, b = karma(ix + 1, iz, t) & 7, c = karma(ix, iz + 1, t) & 7, d = karma(ix + 1, iz + 1, t) & 7;
  const n00 = GX[a] * fx + GZ[a] * fz;
  const n10 = GX[b] * (fx - 1) + GZ[b] * fz;
  const n01 = GX[c] * fx + GZ[c] * (fz - 1);
  const n11 = GX[d] * (fx - 1) + GZ[d] * (fz - 1);
  const s = n00 + (n10 - n00) * u, y = n01 + (n11 - n01) * u;
  return (s + (y - s) * v) * 0.72;
}
export function fbm(x, z, oktav, t) {         // yaklasik -1..1
  let top = 0, gen = 1, f = 1, olc = 0;
  for (let i = 0; i < oktav; i++) {
    top += gen * gurultu(x * f, z * f, t + i * 7);
    olc += gen; gen *= 0.5; f *= 2.03;
  }
  return top / olc;
}

/* ---------- ada bicimi ---------- */
const DER = Math.PI / 180;
// kiyi yaricapina yonlu eklemeler: [aci (derece; atan2(z,x)), miktar (m), genislik (derece)]
const CIKINTI = [
  [176, 20, 20],     // maden: batida burun
  [-49, 16, 22],     // us: kuzeydogu yarimadasi
  [-97, 14, 11],     // fener burnu
  [79, -30, 15],     // koy: guneyde koy (girinti)
  [32, 10, 22],      // sanayi kiyisi
  [-140, -10, 16],   // kuzeybati koyu
  [-18, -15, 11],    // dogu koyu
  [113, -13, 9],     // guneybati koyu
];
export const LIMAN = { x: -250, z: 210, dx: -0.7660, dz: 0.6428, rihtim: 60 };   // d*: denize dogru birim yon
export const TEPE = { x: 30, z: -140, r: 94, h: 31 };
const FENER = { x: -40, z: -340 };
const KOY = { x: 60, z: 300 };

// yerlesimlerin cevresinde tepeler yatisir (duzlukler araziye oturur, "kesilmis tabla" gorunmez): [x, z, r, guc]
const SAKIN = [[0, 40, 100, 0.85], [240, 150, 95, 0.85], [200, -220, 95, 0.8], [-220, -120, 80, 0.7], [-322, 22, 60, 0.6], [60, 300, 55, 0.8], [-250, 210, 90, 0.85]];
function sakinlik(x, z) {
  let en = 0;
  for (let i = 0; i < SAKIN.length; i++) {
    const q = SAKIN[i], w = q[3] * (1 - yum(q[2] * 1.05, q[2] * 2.3, Math.hypot(x - q[0], z - q[1])));
    if (w > en) en = w;
  }
  return en;
}

function limanAgirlik(x, z) { return 1 - yum(78, 140, Math.hypot(x - LIMAN.x, z - LIMAN.z)); }

// kiyiya uzaklik (m): + karada, − denizde (yaklasik gercek mesafe)
export function kiyi(x, z) {
  const r = Math.hypot(x, z);
  const th = Math.atan2(z, x);
  let R = 392 + 10 * Math.sin(2 * th + 0.6) + 8 * Math.sin(3 * th + 2.2) + 5 * Math.sin(5 * th + 4.1);
  const derece = th / DER;
  for (let i = 0; i < CIKINTI.length; i++) {
    let fark = derece - CIKINTI[i][0];
    if (fark > 180) fark -= 360; else if (fark < -180) fark += 360;
    const q = fark / CIKINTI[i][2];
    if (q > -3 && q < 3) R += CIKINTI[i][1] * Math.exp(-q * q);
  }
  const wl = limanAgirlik(x, z);
  let d = R - r + (1 - 0.9 * wl) * (14 * gurultu(x / 88, z / 88, 11) + 4.5 * gurultu(x / 31, z / 31, 12));
  if (wl > 0) {                                 // limanda duz rihtim cizgisi
    const dq = LIMAN.rihtim - ((x - LIMAN.x) * LIMAN.dx + (z - LIMAN.z) * LIMAN.dz);
    d = d + (dq - d) * wl;
  }
  return d;
}

// 0 = deniz, 1 = kiyidan ≥40 m iceride
export function adaMaskesi(x, z) { return yum(0, 40, kiyi(x, z)); }

// falez orani 0..1 (kiyida kumsal yerine kayalik yar)
export function falez(x, z) {
  let c = yum(0.02, 0.34, gurultu(x / 210, z / 210, 21) + 0.22 * yum(120, 320, -z));   // kuzey kiyisi daha sarp
  c *= 1 - limanAgirlik(x, z);
  c *= yum(70, 135, Math.hypot(x - KOY.x, z - KOY.z));
  c *= yum(95, 150, Math.hypot(x - 240, z - 150));            // sanayi kiyisi alcak
  const wf = 1 - yum(45, 110, Math.hypot(x - FENER.x, z - FENER.z));
  return c > wf ? c : wf;
}

// HAM yukseklik: kiyi profili + ic kisim yukseltisi + tepeler + radar tepesi (duzluk, cukur ve yol YOK)
export function ham(x, z, dHazir) {
  const d = dHazir !== undefined ? dHazir : kiyi(x, z);
  const wl = limanAgirlik(x, z);
  if (d < -70) return -16 * (1 - Math.exp(d / 45));
  const c = falez(x, z);
  let h;
  if (d < 0) {
    h = -16 * (1 - Math.exp(d / kar(45, 14, c)));               // falez onunde deniz cabuk derinlesir
  } else {
    const bw = kar(26, 4.5, c) * (0.85 + 0.3 * gurultu(x / 60, z / 60, 31));
    const ic = d - bw;
    h = 1.9 * yum(0, 1, d / bw) + 3.2 * yum(0, 45, ic) + 11 * yum(20, 260, ic);
    h += c * 12.5 * yum(1, 12, d);                              // yar
    const inl = yum(25, 155, d);
    if (inl > 0) {
      const n1 = fbm(x / 270, z / 270, 3, 41);
      const a = kis(0.5 + n1 * 0.95, 0, 1);
      const sirt = 1 - Math.abs(fbm(x / 190, z / 190, 2, 51)) * 2.2;      // sirt cizgileri
      h += inl * (1 - sakinlik(x, z)) * (21 * Math.pow(a, 1.6) + 7 * (sirt > 0 ? sirt * sirt : 0)
        + 5.5 * gurultu(x / 97, z / 97, 61) + 2.0 * gurultu(x / 43, z / 43, 62) + 0.55 * gurultu(x / 17, z / 17, 63));
    }
    // radar tepesi
    const tr = Math.hypot(x - TEPE.x, z - TEPE.z) / TEPE.r;
    if (tr < 1) {
      const dg = kis((tr - 0.33) / 0.67, 0, 1);
      const q = 1 - (dg * 0.55 + dg * dg * (3 - 2 * dg) * 0.45);    // tepesi duz (radar istasyonu), yamaclari ~35-40°
      h += TEPE.h * q * (1 + 0.08 * gurultu(x / 38, z / 38, 71) * yum(0.3, 0.6, tr));
    }
    // ic kisimda deniz seviyesinin altinda cukur kalmasin
    if (d > 6) { const alt = 1.1 + 0.6 * yum(6, 30, d); if (h < alt) h = alt; }
  }
  if (wl > 0) {                                                 // liman: duz saha + tas dolgu rihtim + derin su
    const hq = d > 3 ? 2.8 : d < -9 ? kar(-6, -12, yum(9, 40, -d)) : kar(-6, 2.8, (d + 9) / 12);   // tas dolgu sev
    h = h + (hq - h) * wl;
  }
  return h;
}

// duzluk karisimi: p {x,z,r,y,gecis,guc}; d = kiyi uzakligi (suda uygulanmaz)
export function duzlukAgirlik(p, x, z, d) {
  const u = Math.hypot(x - p.x, z - p.z);
  const g = p.gecis || 9;
  if (u >= p.r + g) return 0;
  let w = 1 - yum(p.r, p.r + g, u);
  if (p.guc !== undefined) w *= p.guc;
  if (d < 6) w *= yum(0, 6, d);
  return w;
}

// maden cukuru: basamakli acik ocak. c {x,z,r,derinlik}
export function cukurDerinlik(c, x, z) {
  const u = Math.hypot(x - c.x, z - c.z);
  if (u >= c.r) return 0;
  const f = (1 - u / c.r) * 3.8;                 // 3 basamak + duz taban
  const i = Math.floor(f), fr = f - i;
  const adim = (i + yum(0.5, 0.95, fr)) / 3;
  return c.derinlik * (adim > 1 ? 1 : adim);
}
