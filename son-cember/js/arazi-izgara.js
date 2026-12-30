// SON CEMBER · arazi-izgara: yukseklik izgarasi ve zemin maskesi (SAF hesap; THREE yok, Node'da da calisir).
// Yalniz arazi.js (ve Node sinamalari) ice aktarir. Izgara cozunurlugu SABITTIR (kaliteye bagli degil): fizik ve cevrim ici
// esleme her cihazda ayni yuksekligi gorur; arazi agi da ayni ucgenleri cizer (ayak ile zemin arasinda bosluk kalmaz).
import * as Z from './harita-zemin.js';

export const YARI = 480;                    // izgara [-480,480]² (ada + sig su); disi deniz dibi
export const N = 256;                       // hucre sayisi (kenar basina)
export const HUCRE = (YARI * 2) / N;        // 3.75 m
export const MASKE = 1024;                  // zemin maskesi: 1 px = 1 m, [-512,512]²
const N1 = N + 1;

/* ---------- yukseklik izgarasi ---------- */
export function izgaraKur(harita) {
  const h = new Float32Array(N1 * N1);
  for (let j = 0; j < N1; j++) {
    const z = -YARI + j * HUCRE;
    for (let i = 0; i < N1; i++) h[j * N1 + i] = harita.hamYukseklik(-YARI + i * HUCRE, z);
  }
  // yol duzlemesi: yolun enine kesiti duz olur; boyuna profil yumusatilir ve egimi sinirlanir (yamacta yarma/dolgu, ocakta rampa)
  const topW = new Float32Array(N1 * N1), topH = new Float32Array(N1 * N1), enW = new Float32Array(N1 * N1);
  const ADIM = 2;
  const prof = harita.yollar.map((y) => {
    const o = yolOrnekle(y.noktalar, ADIM, true), n = o.xz.length / 2;
    let hp = new Float32Array(n);
    for (let k = 0; k < n; k++) hp[k] = Math.max(0.9, harita.hamYukseklik(o.xz[k * 2], o.xz[k * 2 + 1]));
    const pen = y.tur === 'asfalt' ? 6 : 5;
    for (let gecis = 0; gecis < 2; gecis++) {
      const yeni = new Float32Array(n);
      for (let k = 0; k < n; k++) {
        let t = 0, c = 0;
        for (let m = -pen; m <= pen; m++) { const q = k + m; if (q >= 0 && q < n) { t += hp[q]; c++; } }
        yeni[k] = t / c;
      }
      hp = yeni;
    }
    const sabit = new Uint8Array(n); sabit[0] = sabit[n - 1] = 1;
    return { y, xz: o.xz, kose: o.kose, n, hp, sabit, sinir: y.tur === 'asfalt' ? 0.15 : 0.2 };
  });
  const egimSinirla = (p) => {              // egimi asan yerlerde yayilim (sabit noktalar oynamaz)
    const { hp, n, sabit } = p, lim = p.sinir * ADIM;
    for (let it = 0; it < 2500; it++) {
      let degisti = false;
      for (let k = 1; k < n - 1; k++) {
        if (sabit[k]) continue;
        if (Math.abs(hp[k] - hp[k - 1]) > lim || Math.abs(hp[k + 1] - hp[k]) > lim) {
          const v = (hp[k - 1] + hp[k + 1]) * 0.5;
          if (Math.abs(v - hp[k]) > 1e-4) { hp[k] = v; degisti = true; }
        }
      }
      if (!degisti) break;
    }
  };
  prof.forEach(egimSinirla);
  // kavsaklar: ortak koselerde yollar ayni kota gelsin
  const kavsak = new Map();
  for (const p of prof) p.y.noktalar.forEach((nk, i) => {
    const a = nk[0] + ',' + nk[1], l = kavsak.get(a) || [];
    l.push(p.hp[p.kose[i]]); kavsak.set(a, l);
  });
  for (const p of prof) {
    let var_ = false;
    p.y.noktalar.forEach((nk, i) => {
      const l = kavsak.get(nk[0] + ',' + nk[1]);
      if (l.length < 2) return;
      let t = 0; for (const v of l) t += v;
      const k = p.kose[i], fark = t / l.length - p.hp[k];
      // kavsak cevresini de ayni miktarda kaydir (ani basamak olmasin), sonra sabitle
      for (let m = -8; m <= 8; m++) { const q = k + m; if (q >= 0 && q < p.n && !p.sabit[q]) p.hp[q] += fark * (1 - Math.abs(m) / 9); }
      p.hp[k] = t / l.length; p.sabit[k] = 1; var_ = true;
    });
    if (var_) egimSinirla(p);
  }
  for (const p of prof) {
    const { y, xz, hp, n } = p;
    const ic = y.gen * 0.5 + 1.0, enDis = y.gen * 0.5 + 4.6 + 13;
    for (let k = 0; k < n - 1; k++) {
      const ax = xz[k * 2], az = xz[k * 2 + 1], bx = xz[k * 2 + 2], bz = xz[k * 2 + 3];
      const dx = bx - ax, dz = bz - az, L2 = dx * dx + dz * dz || 1;
      const i0 = Math.max(0, Math.ceil((Math.min(ax, bx) - enDis + YARI) / HUCRE)), i1 = Math.min(N, Math.floor((Math.max(ax, bx) + enDis + YARI) / HUCRE));
      const j0 = Math.max(0, Math.ceil((Math.min(az, bz) - enDis + YARI) / HUCRE)), j1 = Math.min(N, Math.floor((Math.max(az, bz) + enDis + YARI) / HUCRE));
      for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
        const px = -YARI + i * HUCRE, pz = -YARI + j * HUCRE;
        let t = ((px - ax) * dx + (pz - az) * dz) / L2; t = t < 0 ? 0 : t > 1 ? 1 : t;
        const u = Math.hypot(px - ax - dx * t, pz - az - dz * t);
        if (u >= enDis) continue;
        const q = j * N1 + i, hedef = hp[k] + (hp[k + 1] - hp[k]) * t;
        // salev genisligi yarma/dolgu derinligiyle artar (yol kenarinda duvar olusmasin)
        const dis = ic + 3.6 + Math.min(13, 1.7 * Math.abs(hedef - h[q]));
        if (u >= dis) continue;
        const w = 1 - Z.yum(ic, dis, u);
        const ww = w * w + 1e-4;
        topW[q] += ww; topH[q] += ww * hedef;
        if (w > enW[q]) enW[q] = w;
      }
    }
  }
  // bina ve ikmal duzlukleri yoldan etkilenmez (cekirdek yerlesimlerde yol zaten ayni kottadir)
  for (const d of harita.duzlukler) {
    if (d.bolge) continue;
    const r = d.r;
    for (let j = Math.max(0, Math.ceil((d.z - r + YARI) / HUCRE)); j <= Math.min(N, Math.floor((d.z + r + YARI) / HUCRE)); j++)
      for (let i = Math.max(0, Math.ceil((d.x - r + YARI) / HUCRE)); i <= Math.min(N, Math.floor((d.x + r + YARI) / HUCRE)); i++)
        if (Math.hypot(-YARI + i * HUCRE - d.x, -YARI + j * HUCRE - d.z) <= r) enW[j * N1 + i] = 0;
  }
  for (let q = 0; q < h.length; q++) if (enW[q] > 0) h[q] += (topH[q] / topW[q] - h[q]) * enW[q];
  return h;
}

// cizgiyi esit araliklarla ornekle → [x0,z0,x1,z1,...] (koseler korunur)
export function yolOrnekle(noktalar, adim, koseli) {
  const c = [], kose = [];
  for (let i = 0; i < noktalar.length - 1; i++) {
    const a = noktalar[i], b = noktalar[i + 1], L = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const p = Math.max(1, Math.round(L / adim));
    kose.push(c.length / 2);
    for (let k = 0; k < p; k++) c.push(a[0] + (b[0] - a[0]) * k / p, a[1] + (b[1] - a[1]) * k / p);
  }
  const s = noktalar[noktalar.length - 1]; kose.push(c.length / 2); c.push(s[0], s[1]);
  return koseli ? { xz: c, kose } : c;      // kose[i] = i. kosenin ornek sirasi
}

/* ---------- ornekleme: ag ucgenleriyle AYNI (hucre b–c kosegeninden bolunur) ---------- */
export function yukseklikAl(h, x, z) {
  let fx = (x + YARI) / HUCRE, fz = (z + YARI) / HUCRE;
  if (fx < 0) fx = 0; else if (fx > N) fx = N;
  if (fz < 0) fz = 0; else if (fz > N) fz = N;
  let i = fx | 0, j = fz | 0;
  if (i >= N) i = N - 1; if (j >= N) j = N - 1;
  fx -= i; fz -= j;
  const q = j * N1 + i;
  if (fx + fz <= 1) { const a = h[q]; return a + (h[q + 1] - a) * fx + (h[q + N1] - a) * fz; }
  const d = h[q + N1 + 1];
  return d + (h[q + N1] - d) * (1 - fx) + (h[q + 1] - d) * (1 - fz);
}
// yumusatilmis egim vektoru (dh/dx, dh/dz): ±yarim hucre merkezi fark
const egimSon = { x: 0, z: 0 };
export function egimAl(h, x, z) {
  const e = HUCRE * 0.5;
  egimSon.x = (yukseklikAl(h, x + e, z) - yukseklikAl(h, x - e, z)) / (2 * e);
  egimSon.z = (yukseklikAl(h, x, z + e) - yukseklikAl(h, x, z - e)) / (2 * e);
  return egimSon;
}
// isin–arazi kesisimi: mesafe (yoksa −1). o,d: {x,y,z} (d birim)
export function isinAl(h, ox, oy, oz, dx, dy, dz, max) {
  let t = 0, onceki = 0, oncekiFark = oy - yukseklikAl(h, ox, oz);
  if (oncekiFark < 0) return 0;
  const yatay = Math.hypot(dx, dz);
  while (t < max) {
    // adim: yere uzakliga gore (dik inen isinlarda buyuk, siyiranlarda kucuk)
    let adim = oncekiFark * 0.6; if (adim < 0.6) adim = 0.6; else if (adim > 24) adim = 24;
    if (yatay * adim > HUCRE * 0.9) adim = Math.max(0.6, HUCRE * 0.9 / yatay);
    t += adim; if (t > max) t = max;
    const x = ox + dx * t, z = oz + dz * t;
    if (x < -YARI * 1.6 || x > YARI * 1.6 || z < -YARI * 1.6 || z > YARI * 1.6) { if (dy >= 0) return -1; }
    const fark = oy + dy * t - yukseklikAl(h, x, z);
    if (fark <= 0) {
      let a = onceki, b = t;
      for (let k = 0; k < 14; k++) {
        const m = (a + b) * 0.5;
        if (oy + dy * m - yukseklikAl(h, ox + dx * m, oz + dz * m) > 0) a = m; else b = m;
      }
      return (a + b) * 0.5;
    }
    if (t >= max) break;
    onceki = t; oncekiFark = fark;
    if (dy > 0 && oy + dy * t > 130) return -1;       // adanin en yuksek noktasinin ustunde ve yukseliyor
  }
  return -1;
}

/* ---------- zemin maskesi (RGBA, 1 m/px) ----------
   R: asfalt yol uzaklik alani (0.5 = yol kenari, ±4 m → 0..1)      G: toprak yol uzaklik alani (ayni)
   B: ciplak toprak orani (yerlesim avlulari, sanayi sahasi, surulmus tarla, ocak)   A: kuru ot / ekin orani */
const BOLGE_TOPRAK = { kasaba: 0.34, liman: 0.74, sanayi: 0.8, us: 0.56, koy: 0.4, maden: 0.97, tepe: 0.72, fener: 0.3, ciftlik: 0.3 };
export function maskeKur(harita) {
  const M = MASKE, veri = new Uint8Array(M * M * 4);
  const yaz = (i, j, k, v) => { const q = (j * M + i) * 4 + k; if (v > veri[q]) veri[q] = v; };
  // B ve A: genis alanlar
  const duz = harita.duzlukler.filter((p) => p.bolge);
  for (let j = 0; j < M; j++) {
    const z = j - 511.5;
    for (let i = 0; i < M; i++) {
      const x = i - 511.5;
      if (x * x + z * z > 470 * 470) continue;
      let b = 0;
      for (let k = 0; k < duz.length; k++) {
        const p = duz[k], u = Math.hypot(x - p.x, z - p.z);
        if (u > p.r * 1.12) continue;
        const v = (p.avlu ? 0.62 : BOLGE_TOPRAK[p.bolge] || 0.3) * (1 - Z.yum(p.r * 0.84, p.r * 1.12, u));
        if (v > b) b = v;
      }
      const q = (j * M + i) * 4;
      // lekeli: ciplak alanin icinde ot adaciklari, kenari duzensiz
      if (b > 0) b *= Z.kis(0.62 + 1.25 * Z.fbm(x / 34, z / 34, 3, 95) + (b > 0.7 ? 0.3 : 0), 0, 1.15);
      veri[q + 2] = Z.kis(b, 0, 1) * 255;
      // kuru ot: genis lekeler (alcak ve kiyiya yakin yerlerde biraz fazla)
      const kuru = Z.yum(0.05, 0.5, Z.fbm(x / 165, z / 165, 2, 91)) * 0.62;
      veri[q + 3] = kuru * 255;
    }
  }
  const disk = (cx, cz, r, kanal, deger, yumusak) => {
    for (let j = Math.max(0, Math.floor(cz - r + 511.5)); j <= Math.min(M - 1, Math.ceil(cz + r + 511.5)); j++)
      for (let i = Math.max(0, Math.floor(cx - r + 511.5)); i <= Math.min(M - 1, Math.ceil(cx + r + 511.5)); i++) {
        const u = Math.hypot(i - 511.5 - cx, j - 511.5 - cz);
        if (u < r) yaz(i, j, kanal, deger * (yumusak ? (1 - Z.yum(r * 0.5, r, u)) * Z.kis(0.72 + 1.1 * Z.fbm(i / 11, j / 11, 2, 97), 0.2, 1.25) : 1) * 255);
      }
  };
  for (const b of harita.binalar) disk(b.x, b.z, Math.hypot(b.gx, b.gz) * 0.5 + 4, 2, 0.7, true);
  for (const n of harita.ikmalNoktalari) disk(n.x, n.z, 7, 2, 0.85, true);
  for (const c of harita.cukurlar) disk(c.x, c.z, c.r + 6, 2, 1, true);
  for (const t of harita.tarlalar) {
    const c = Math.cos(t.donY), s = Math.sin(t.donY), hd = Math.hypot(t.gx, t.gz) * 0.5 + 2;
    for (let j = Math.max(0, Math.floor(t.z - hd + 511.5)); j <= Math.min(M - 1, Math.ceil(t.z + hd + 511.5)); j++)
      for (let i = Math.max(0, Math.floor(t.x - hd + 511.5)); i <= Math.min(M - 1, Math.ceil(t.x + hd + 511.5)); i++) {
        const dx = i - 511.5 - t.x, dz = j - 511.5 - t.z;
        const lx = Math.abs(dx * c - dz * s), lz = Math.abs(dx * s + dz * c);
        // kenar yumusak (cift dogrusal okumada basamak gorunmesin)
        const f = Z.kis(Math.min(t.gx * 0.5 - lx, t.gz * 0.5 - lz) / 1.6 + 0.5, 0, 1);
        if (f <= 0) continue;
        const q = (j * M + i) * 4;
        const hb = t.tur === 'surulmus' ? 235 : t.tur === 'ekin' ? Math.min(veri[q + 2], 60) : 135;
        const ha = t.tur === 'surulmus' ? 30 : t.tur === 'ekin' ? 255 : 190;
        veri[q + 2] += (hb - veri[q + 2]) * f; veri[q + 3] += (ha - veri[q + 3]) * f;
      }
  }
  // R ve G: yollar
  for (const y of harita.yollar) {
    const kanal = y.tur === 'asfalt' ? 0 : 1, yari = y.gen * 0.5, R = yari + 4;
    const o = yolOrnekle(y.noktalar, 1.5), n = o.length / 2;
    for (let k = 0; k < n - 1; k++) {
      const ax = o[k * 2], az = o[k * 2 + 1], dx = o[k * 2 + 2] - ax, dz = o[k * 2 + 3] - az, L2 = dx * dx + dz * dz || 1;
      const i0 = Math.max(0, Math.floor(Math.min(ax, ax + dx) - R + 511.5)), i1 = Math.min(M - 1, Math.ceil(Math.max(ax, ax + dx) + R + 511.5));
      const j0 = Math.max(0, Math.floor(Math.min(az, az + dz) - R + 511.5)), j1 = Math.min(M - 1, Math.ceil(Math.max(az, az + dz) + R + 511.5));
      for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
        const px = i - 511.5, pz = j - 511.5;
        let t = ((px - ax) * dx + (pz - az) * dz) / L2; t = t < 0 ? 0 : t > 1 ? 1 : t;
        const u = Math.hypot(px - ax - dx * t, pz - az - dz * t);
        if (u < R) yaz(i, j, kanal, Z.kis(0.5 + (yari - u) / 8, 0, 1) * 255);
      }
    }
  }
  return veri;
}
// maskeyi cift dogrusal oku (0..1): kanal 0..3
export function maskeAl(veri, x, z, kanal) {
  let fx = x + 511.5, fz = z + 511.5;
  if (fx < 0) fx = 0; else if (fx > MASKE - 1.001) fx = MASKE - 1.001;
  if (fz < 0) fz = 0; else if (fz > MASKE - 1.001) fz = MASKE - 1.001;
  const i = fx | 0, j = fz | 0, a = fx - i, b = fz - j, q = (j * MASKE + i) * 4 + kanal;
  const ust = veri[q] + (veri[q + 4] - veri[q]) * a, alt = veri[q + MASKE * 4] + (veri[q + MASKE * 4 + 4] - veri[q + MASKE * 4]) * a;
  return (ust + (alt - ust) * b) / 255;
}
