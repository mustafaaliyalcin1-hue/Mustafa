/* ============================================================================
   Kaçak Plaka · FİZİK MOTORU (hazır kütüphane yok, baştan yazıldı)

   Ne yapar
   - Oyuncu arabası: 6 serbestlik dereceli katı gövde (kütle, eylemsizlik tensörü, jiroskopik terim),
     4 tekerde ışın izlemeli süspansiyon (yay, ayrı basma/dönüş amortisörü, tampon lastiği, viraj demiri),
     Pacejka "sihirli formül" lastik modeli ve birleşik kayma (sürtünme elipsi), yüke duyarlı tutuş,
     tekerlek açısal hızı (örtük çözüm, kilitlenme/patinaj), motor tork eğrisi, otomatik vites, kavrama,
     sınırlı kaymalı diferansiyel, ABS, çekiş kontrolü, denge kontrolü (ESC), aerodinamik sürükleme/bastırma,
     Ackermann direksiyon geometrisi, el freni, takla/yuvarlanma.
   - Çarpışmalar: kutu-kutu (her iki yönde nokta örnekleme), ardışık itki çözücü, sürtünme, geri sekme,
     binalar, ağaçlar, direkler (sökülüp devrilir), trafik araçları (çarpınca gerçek katı gövdeye dönüşür,
     zincirleme kaza), sokak eşyaları (koni, varil, çöp kutusu, koli, sandık, bariyer).
   - Yayalar: çarpınca Verlet tabanlı bez bebek (15 eklem, uzunluk ve açı sınırları), kaputa çıkar,
     yere düşer; iskelete (yayalar.js / Rocketbox kemikleri) eklem eklem yansıtılır.

   index.html'e dokunan yerler (az tutuldu, başka thread'ler de o dosyada çalışıyor):
     window.__fz köprüsü · stepFree başında FIZIK.arac(...) · ana döngüde FIZIK.kare(...)
     pedTick'te 'ragdoll' durumu · freeTick'te eski çarpışma FIZIK açıkken atlanır
     trafficTick/trafficRender'da a.fz / a.fq · placeCar fizikten bırakır
   Ayarlar: Ayarlar ekranında "Sürüş fiziği" bölümü (localStorage 'kacakplaka.fizik').
   Test: window.FIZIK.durum() · FIZIK.test.* (video/scripts/fizik_*.cjs)
   ============================================================================ */
import * as THREE from 'three';

const V3 = THREE.Vector3, QT = THREE.Quaternion;
const G = 9.81, TAU = Math.PI * 2;
const clamp = (x, a, b) => x < a ? a : x > b ? b : x;
const AX = new V3(1, 0, 0), AY = new V3(0, 1, 0), AZ = new V3(0, 0, 1);
const K = () => window.__fz; // index.html köprüsü

/* ---------------- ayarlar ---------------- */
const AYAR_KEY = 'kacakplaka.fizik';
const AYAR = Object.assign({ gercekci: true, abs: true, cekis: true, esc: true, yardim: true, eşya: true }, (() => { try { return JSON.parse(localStorage.getItem(AYAR_KEY) || '{}'); } catch (_) { return {}; } })());
const ayarKaydet = () => { try { localStorage.setItem(AYAR_KEY, JSON.stringify(AYAR)); } catch (_) {} };

/* ---------------- geçici vektörler (döngülerde yeni nesne üretilmez) ---------------- */
const _a = new V3(), _b = new V3(), _c = new V3(), _d = new V3(), _e = new V3(), _f = new V3(), _g = new V3();
const _r1 = new V3(), _r2 = new V3(), _t1 = new V3(), _t2 = new V3(), _n = new V3(), _p = new V3();
const _q1 = new QT(), _q2 = new QT();

/* ============================================================================
   KATI GÖVDE
   x: ağırlık merkezi (dünya), v: doğrusal hız, q: yönelim, w: açısal hız (dünya)
   h: çarpışma kutusunun yarı boyları, co: kutu merkezinin ağırlık merkezine göre yeri (yerel)
   ============================================================================ */
class Govde {
  constructor(o) {
    this.m = o.m; this.im = o.m > 0 ? 1 / o.m : 0;
    this.h = new V3(o.hx, o.hy, o.hz); this.co = o.co ? o.co.clone() : new V3();
    const I = o.I || new V3(o.m / 12 * (4 * o.hy * o.hy + 4 * o.hz * o.hz), o.m / 12 * (4 * o.hx * o.hx + 4 * o.hz * o.hz), o.m / 12 * (4 * o.hx * o.hx + 4 * o.hy * o.hy));
    this.I = I.clone(); this.iI = o.m > 0 ? new V3(1 / I.x, 1 / I.y, 1 / I.z) : new V3();
    this.x = new V3(); this.v = new V3(); this.q = new QT(); this.w = new V3();
    this.mu = o.mu ?? 0.6; this.e = o.e ?? 0.2;
    this.pts = o.pts || kutuNoktalari(this.h, this.co, o.ek || 0);
    this.rad = this.h.length() + this.co.length();
    this.uyku = 0; this.uyuyor = false; this.tur = o.tur || ''; this.ref = o.ref || null;
  }
  // dünya eksenindeki bir vektöre ters eylemsizlik uygula (out = I⁻¹·vec)
  invI(vec, out) {
    _q1.copy(this.q).conjugate(); out.copy(vec).applyQuaternion(_q1);
    out.x *= this.iI.x; out.y *= this.iI.y; out.z *= this.iI.z; return out.applyQuaternion(this.q);
  }
  hizNokta(r, out) { return out.crossVectors(this.w, r).add(this.v); } // r: ağırlık merkezinden dünya kolu
  itki(J, r) { // J: dünya itkisi, r: kol
    if (!this.im) return; this.v.addScaledVector(J, this.im);
    _t1.crossVectors(r, J); this.invI(_t1, _t2); this.w.add(_t2); this.uyku = 0; this.uyuyor = false;
  }
  noktaDunya(lp, out) { return out.copy(lp).applyQuaternion(this.q).add(this.x); }
  uyandir() { this.uyuyor = false; this.uyku = 0; }
}
// kutu üzerinde örnek noktalar: köşeler, uzun kenarlar boyunca ara noktalar, yüz merkezleri
function kutuNoktalari(h, co, ek) {
  const out = [];
  for (const sx of [-1, 1]) for (const sy of [-1, 1]) for (const sz of [-1, 1]) out.push(new V3(sx * h.x, sy * h.y, sz * h.z).add(co));
  const n = ek || Math.max(0, Math.min(3, Math.round(Math.max(h.x, h.z) / 0.8) - 1));
  for (let k = 1; k <= n; k++) { const u = -1 + 2 * k / (n + 1);
    for (const sy of [-1, 1]) for (const sz of [-1, 1]) out.push(new V3(u * h.x, sy * h.y, sz * h.z).add(co));
    if (h.z > 0.6) for (const sy of [-1, 1]) for (const sx of [-1, 1]) out.push(new V3(sx * h.x, sy * h.y, u * h.z).add(co)); }
  out.push(new V3(h.x, 0, 0).add(co), new V3(-h.x, 0, 0).add(co), new V3(0, 0, h.z).add(co), new V3(0, 0, -h.z).add(co), new V3(0, h.y, 0).add(co), new V3(0, -h.y, 0).add(co));
  return out;
}
// p noktası B gövdesinin kutusunun içinde mi? içindeyse en az batma yüzünün dış normalini ve derinliği döndür
function kutuIci(B, p, nOut, yalnizYan) {
  _q1.copy(B.q).conjugate(); _a.copy(p).sub(B.x).applyQuaternion(_q1).sub(B.co);
  const dx = B.h.x - Math.abs(_a.x), dy = B.h.y - Math.abs(_a.y), dz = B.h.z - Math.abs(_a.z);
  if (dx <= 0 || dy <= 0 || dz <= 0) return -1;
  let pen = dx; nOut.set(Math.sign(_a.x) || 1, 0, 0);
  if (dz < pen) { pen = dz; nOut.set(0, 0, Math.sign(_a.z) || 1); }
  if (!yalnizYan && dy < pen) { pen = dy; nOut.set(0, Math.sign(_a.y) || 1, 0); }
  nOut.applyQuaternion(B.q); return pen;
}

/* ---------------- temas havuzu ve ardışık itki çözücü ---------------- */
const TEMAS = []; let nTemas = 0;
function temasEkle(A, B, p, n, pen, mu, e, vB) { // B=null → durağan; vB: kinematik B'nin hızı
  let t = TEMAS[nTemas]; if (!t) { t = { p: new V3(), n: new V3(), vB: new V3(), A: null, B: null, pen: 0, mu: 0, e: 0, j: 0, kin: false }; TEMAS.push(t); }
  t.A = A; t.B = B; t.p.copy(p); t.n.copy(n); t.pen = pen; t.mu = mu; t.e = e; t.j = 0; t.kin = !!vB; if (vB) t.vB.copy(vB); else t.vB.set(0, 0, 0); nTemas++; return t;
}
function temasCoz(t, ilk) {
  const A = t.A, B = t.B && t.B.im ? t.B : null, n = t.n;
  _r1.copy(t.p).sub(A.x); A.hizNokta(_r1, _a);
  if (B) { _r2.copy(t.p).sub(B.x); B.hizNokta(_r2, _b); _a.sub(_b); } else _a.sub(t.vB);
  const vn = _a.dot(n); if (vn >= 0) return 0;
  // etkin kütle: 1/mA + 1/mB + n·((I⁻¹(r×n))×r)
  _c.crossVectors(_r1, n); A.invI(_c, _d); _e.crossVectors(_d, _r1); let k = A.im + n.dot(_e);
  if (B) { _c.crossVectors(_r2, n); B.invI(_c, _d); _e.crossVectors(_d, _r2); k += B.im + n.dot(_e); }
  const e = ilk && vn < -1.2 ? t.e : 0;
  let j = -(1 + e) * vn / k; const j0 = t.j; t.j = Math.max(0, j0 + j); j = t.j - j0; if (j <= 0) return 0;
  _f.copy(n).multiplyScalar(j); A.itki(_f, _r1); if (B) { _f.negate(); B.itki(_f, _r2); }
  // sürtünme (Coulomb): teğet hızı sıfıra çekmeye çalış, μ·j ile sınırlı
  A.hizNokta(_r1, _a); if (B) { B.hizNokta(_r2, _b); _a.sub(_b); } else _a.sub(t.vB);
  _g.copy(_a).addScaledVector(n, -_a.dot(n)); const vt = _g.length();
  if (vt > 1e-4) {
    _g.multiplyScalar(1 / vt);
    _c.crossVectors(_r1, _g); A.invI(_c, _d); _e.crossVectors(_d, _r1); let kt = A.im + _g.dot(_e);
    if (B) { _c.crossVectors(_r2, _g); B.invI(_c, _d); _e.crossVectors(_d, _r2); kt += B.im + _g.dot(_e); }
    const jt = Math.min(vt / kt, t.mu * j);
    _f.copy(_g).multiplyScalar(-jt); A.itki(_f, _r1); if (B) { _f.negate(); B.itki(_f, _r2); }
  }
  return j;
}
// konum düzeltmesi: batmayı kütle oranına göre paylaştır (yalnız doğrusal)
function temasItele(t) {
  const A = t.A, B = t.B && t.B.im ? t.B : null, pen = t.pen - 0.004; if (pen <= 0) return;
  const s = A.im + (B ? B.im : 0); if (!s) return; const c = Math.min(pen, 0.25) * 0.7 / s;
  A.x.addScaledVector(t.n, c * A.im); if (B) B.x.addScaledVector(t.n, -c * B.im);
}
function cozucu(iter) {
  for (let it = 0; it < iter; it++) for (let i = 0; i < nTemas; i++) temasCoz(TEMAS[i], it === 0);
  for (let i = 0; i < nTemas; i++) temasItele(TEMAS[i]);
}

/* ============================================================================
   DURAĞAN DÜNYA: şehir kutuları (bina, ağaç, korkuluk, su kenarı) için ızgara
   ============================================================================ */
const IZ = { boyut: 12, harita: new Map(), kaynak: null, n: 0, damga: 1, liste: [] };
function izgaraKur() {
  const B = K(); const kutular = B.CITY.boxes; if (IZ.kaynak === kutular && IZ.n === kutular.length) return;
  IZ.kaynak = kutular; IZ.n = kutular.length; IZ.harita.clear(); const s = IZ.boyut;
  for (const b of kutular) {
    const i0 = Math.floor(b.x0 / s), i1 = Math.floor(b.x1 / s), j0 = Math.floor(b.z0 / s), j1 = Math.floor(b.z1 / s);
    for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) { const k = i * 1e6 + j; let L = IZ.harita.get(k); if (!L) { L = []; IZ.harita.set(k, L); } L.push(b); }
  }
}
// (x0..x1, z0..z1) alanına değen kutular (tekrarsız)
function kutularBul(x0, x1, z0, z1) {
  const s = IZ.boyut, out = IZ.liste; out.length = 0; const dm = ++IZ.damga;
  const i0 = Math.floor(x0 / s), i1 = Math.floor(x1 / s), j0 = Math.floor(z0 / s), j1 = Math.floor(z1 / s);
  for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) { const L = IZ.harita.get(i * 1e6 + j); if (!L) continue; for (const b of L) if (b._fz !== dm) { b._fz = dm; out.push(b); } }
  const gb = K().GATE && K().GATE.boxes; if (gb) for (const b of gb) if (b.x1 > x0 && b.x0 < x1 && b.z1 > z0 && b.z0 < z1) out.push(b);
  return out;
}
// zemin yüksekliği: üst yüzü bu noktanın biraz altında kalan en yüksek kutu (çatı, kaldırım), yoksa 0
function zemin(x, z, yUst) {
  const s = IZ.boyut, L = IZ.harita.get(Math.floor(x / s) * 1e6 + Math.floor(z / s)); let g = 0;
  if (L) for (const b of L) if (!b.w && b.h > g && b.h <= yUst + 0.3 && x > b.x0 && x < b.x1 && z > b.z0 && z < b.z1) g = b.h;
  return g;
}

/* gövde ↔ durağan kutular, zemin ve direkler: temasları topla */
function dunyaTemaslari(A, mu, sadeceZemin) {
  const B = K(); let carpma = 0, suya = false, cx = NaN, cz = NaN;
  const vur = v => { if (v > carpma) { carpma = v; cx = _p.x; cz = _p.z; } };
  const r = A.rad + 0.3; const ks = sadeceZemin ? null : kutularBul(A.x.x - r, A.x.x + r, A.x.z - r, A.x.z + r);
  for (const lp of A.pts) {
    A.noktaDunya(lp, _p);
    const gy = zemin(_p.x, _p.z, _p.y + 0.4);
    if (_p.y < gy) temasEkle(A, null, _p, AY, gy - _p.y, mu, 0.12);
    if (ks) for (const b of ks) {
      if (_p.y >= b.h || _p.x <= b.x0 || _p.x >= b.x1 || _p.z <= b.z0 || _p.z >= b.z1) continue;
      const p0 = _p.x - b.x0, p1 = b.x1 - _p.x, p2 = _p.z - b.z0, p3 = b.z1 - _p.z, p4 = b.h - _p.y;
      let m = p0; _n.set(-1, 0, 0); if (p1 < m) { m = p1; _n.set(1, 0, 0); } if (p2 < m) { m = p2; _n.set(0, 0, -1); } if (p3 < m) { m = p3; _n.set(0, 0, 1); }
      if (p4 < m && p4 < 0.5) { m = p4; _n.set(0, 1, 0); }
      if (b.w) suya = true;
      const t = temasEkle(A, null, _p, _n, m, 0.35, 0.18); vur(-A.hizNokta(_r1.copy(_p).sub(A.x), _a).dot(_n)); t.duvar = true;
    }
  }
  // kutunun dikey kenarları gövdeye girdi mi? (ince direkler, ağaçlar, bina köşeleri)
  if (ks) for (const b of ks) {
    const ylo = A.x.y - A.h.y + A.co.y + 0.12, yhi = Math.min(b.h - 0.02, A.x.y + A.co.y + A.h.y * 0.6);
    if (yhi <= ylo) continue;
    for (let c = 0; c < 4; c++) { const x = c & 1 ? b.x1 : b.x0, z = c & 2 ? b.z1 : b.z0;
      if (Math.abs(x - A.x.x) > A.rad || Math.abs(z - A.x.z) > A.rad) continue;
      for (const y of [ylo, (ylo + yhi) / 2]) { _p.set(x, y, z); const pen = kutuIci(A, _p, _n, true);
        if (pen > 0) { _n.negate(); temasEkle(A, null, _p, _n, pen, 0.35, 0.18); vur(-A.hizNokta(_r1.copy(_p).sub(A.x), _a).dot(_n)); } } }
  }
  return { carpma, suya, cx, cz };
}
// iki gövde arası: A'nın noktaları B'nin içinde, B'nin noktaları A'nın içinde
function govdeTemaslari(A, B, mu, e, vKin) {
  if (A.x.distanceToSquared(B.x) > (A.rad + B.rad) ** 2) return 0; let n0 = nTemas, derin = 0;
  for (const lp of A.pts) { A.noktaDunya(lp, _p); const pen = kutuIci(B, _p, _n); if (pen > 0) { temasEkle(A, B, _p, _n, pen, mu, e, vKin); derin = Math.max(derin, pen); } }
  for (const lp of B.pts) { B.noktaDunya(lp, _p); const pen = kutuIci(A, _p, _n); if (pen > 0) { _n.negate(); temasEkle(A, B, _p, _n, pen, mu, e, vKin); derin = Math.max(derin, pen); } }
  return nTemas - n0;
}

/* ---------------- tümleşik adım: kuvvet → hız → temas → konum ---------------- */
function hizIntegre(A, F, T, h) {
  A.v.addScaledVector(F, A.im * h);
  // Euler denklemi gövde ekseninde: I·ẇ = τ − ω×(I·ω)
  _q1.copy(A.q).conjugate(); _a.copy(A.w).applyQuaternion(_q1); _b.copy(T).applyQuaternion(_q1);
  _c.set(A.I.x * _a.x, A.I.y * _a.y, A.I.z * _a.z); _d.crossVectors(_a, _c); _b.sub(_d);
  _a.x += _b.x * A.iI.x * h; _a.y += _b.y * A.iI.y * h; _a.z += _b.z * A.iI.z * h; A.w.copy(_a.applyQuaternion(A.q));
}
function konumIntegre(A, h) {
  A.x.addScaledVector(A.v, h); const wl = A.w.length();
  if (wl > 1e-7) { _q2.setFromAxisAngle(_a.copy(A.w).multiplyScalar(1 / wl), wl * h); A.q.premultiply(_q2).normalize(); }
}

/* ============================================================================
   LASTİK: Pacejka sihirli formülü, birleşik kayma
   ρx = κ/κp, ρy = tanα/αp, ρ = |ρ|; F = μ·Fz·f(ρ), f(ρ) = sin(C·atan(Bρ − E(Bρ − atan Bρ)))
   B, tepe noktası ρ=1'e gelecek şekilde seçilir. C=1.35 → kayarken tepe tutuşun ~%85'i kalır.
   ============================================================================ */
const MF = { C: 1.35, E: -0.4 };
MF.B = (() => { let lo = 0.5, hi = 10; for (let i = 0; i < 60; i++) { const m = (lo + hi) / 2, bx = m, a = bx - MF.E * (bx - Math.atan(bx)); if (MF.C * Math.atan(a) < Math.PI / 2) lo = m; else hi = m; } return (lo + hi) / 2; })();
function mfF(r) { const br = MF.B * r; return Math.sin(MF.C * Math.atan(br - MF.E * (br - Math.atan(br)))); }
function mfD(r) { const br = MF.B * r, a = br - MF.E * (br - Math.atan(br)), da = MF.B * (1 - MF.E * (1 - 1 / (1 + br * br))); return Math.cos(MF.C * Math.atan(a)) * MF.C / (1 + a * a) * da; }
const MF_EGIM0 = mfD(0);

/* ============================================================================
   OYUNCU ARACI
   ============================================================================ */
const TORK = [[0, 180], [800, 300], [1500, 390], [2500, 470], [3500, 530], [4500, 560], [5500, 555], [6300, 525], [7000, 470], [7400, 400]];
function motorTork(rpm) { if (rpm <= TORK[0][0]) return TORK[0][1]; for (let i = 1; i < TORK.length; i++) if (rpm < TORK[i][0]) { const [a0, t0] = TORK[i - 1], [a1, t1] = TORK[i]; return t0 + (t1 - t0) * (rpm - a0) / (a1 - a0); } return TORK[TORK.length - 1][1]; }

function aracKur(CAR) {
  // tekerlek yerleri araç modelinin kendi pivotlarından okunur (model değişse de fizik uyar)
  const piv = (CAR.wheels || []).map(w => w.parent).filter(Boolean);
  const T = piv.length >= 4 ? piv.map(p => ({ x: p.position.x, y: p.position.y, z: p.position.z, piv: p, y0: p.position.y })) :
    [[1.42, .86], [1.42, -.86], [-1.36, .86], [-1.36, -.86]].map(([x, z]) => ({ x, y: .37, z, piv: null, y0: .37 }));
  const R = clamp(T[0].y || .37, .28, .62); // tekerin yere değdiği model: merkez yüksekliği = yarıçap
  let xf = -1e9, xr = 1e9, zm = 0; for (const t of T) { xf = Math.max(xf, t.x); xr = Math.min(xr, t.x); zm = Math.max(zm, Math.abs(t.z)); }
  const wb = xf - xr, iz = zm;
  const m = 1450, on = 0.53; // kütle, ön aks yük oranı
  const cg = new V3(xr + on * wb, 0.52, 0);
  const hx = Math.max(2.25, wb / 2 + 0.95), hz = Math.max(0.92, iz + 0.08);
  const Ls = 0.2; // statik yay boyu (tekerlek merkezinden bağlantı noktasına)
  const P = {
    m, cg, wb, iz, R, Ls, Lmax: Ls + 0.15, Lmin: Ls - 0.13,
    k: [38500, 42000], cB: [2100, 1900], cR: [3900, 3500], arb: [13000, 5500], rc: [0.04, 0.1],
    mu: 1.18, kp: 0.11, ap: 0.16, Fz0: m * G / 4, Iw: 1.15, Ieng: 0.17,
    vites: [3.25, 2.12, 1.55, 1.2, 0.98, 0.82], geri: 3.2, son: 3.55 * R / 0.37, verim: 0.88, // büyük tekerde son oran da büyür: performans aynı kalır
    frenT: [2900, 1500], elT: 3200, CdA: 0.63, ClA: [0.12, 0.2], Crr: 0.012,
  };
  const b = new Govde({ m, hx, hy: 0.55, hz, co: new V3(0.02 - (xr + on * wb), 0.25, 0), I: new V3(620, 2750, 2600), mu: 0.4, e: 0.15, tur: 'oyuncu' });
  const wh = T.map((t, i) => ({
    i, W: (CAR.wheels || [])[i] || null, on: t.x > 0, sur: t.x < 0, sol: t.z < 0, x: t.x, z: t.z, piv: t.piv, y0: t.y0,
    L: Ls, Lp: Ls, temas: false, Fz: 0, om: 0, ang: 0, kx: 0, ky: 0, rho: 0, abs: 1, del: 0, cp: new V3(), iz: { x: null, z: 0, y: 0 },
  }));
  return { P, b, wh, CAR, vit: 1, vitT: 0, rpm: 900, tc: 1, del: 0, havaT: 0, ters: 0, son: { x: NaN, y: 0, z: 0, yaw: NaN }, eskiV: new V3(), duvarT: 0, kivT: 0, trafT: 0, yuk: 0, kavrama: 1, gaz: 0, fren: 0, el: 0 };
}

let OY = null; // oyuncu aracı durumu
const _vo = new V3(), _F = new V3(), _T = new V3(), _fw = new V3(), _up = new V3(), _rt = new V3(), _wf = new V3(), _ws = new V3(), _hp = new V3(), _vp = new V3();

function kuvvetNokta(A, f, p) { _F.add(f); _r2.copy(p).sub(A.x); _T.add(_e.crossVectors(_r2, f)); }

function aracAdim(V, c, inp, h, ev) {
  const B = K(), P = V.P, A = V.b, CAR = V.CAR;
  const tk = B.P ? clamp(B.P.power / 590, 0.3, 2.2) : 1, gk = B.P ? clamp(B.P.mu / 1.15, 0.7, 1.4) : 1;
  _fw.copy(AX).applyQuaternion(A.q); _up.copy(AY).applyQuaternion(A.q); _rt.copy(AZ).applyQuaternion(A.q);
  const vx = A.v.dot(_fw), vlat = A.v.dot(_rt), sp = A.v.length();

  /* ---- sürücü girdileri ---- */
  const kb = B.keys || {}, tb = B.touchK || {}, pb = B.padK || {};
  let gaz = clamp(inp.gas || 0, 0, 1), fren = clamp(inp.brake || 0, 0, 1);
  if (inp.retro) { fren = 1; gaz = 0; } // kaza önleme yardımı: acil fren (eski 'ön itici' yerine)
  const el = (inp.hand || kb.lift || tb.lift || pb.lift) && !(B.FOOT && B.FOOT.on) ? 1 : 0; // el freni: Boşluk / EL FRENİ düğmesi / kumanda
  // vites: dururken fren = geri vites, geri giderken gaz = ileri
  if (V.vit > 0 && fren > 0.1 && gaz < 0.1 && vx < 0.8) { V.geriT = (V.geriT || 0) + h; if (V.geriT > 0.18) { V.vit = -1; V.geriT = 0; } } else V.geriT = 0;
  if (V.vit < 0 && gaz > 0.1 && vx > -0.8) V.vit = 1;
  let thr = V.vit < 0 ? fren : gaz, brk = V.vit < 0 ? gaz : fren;
  // otomatik el freni: neredeyse dururken girdi yoksa araç kaymasın
  const tut = Math.abs(vx) < 0.35 && thr < 0.05 && Math.abs(vlat) < 0.5;
  V.gaz += (thr - V.gaz) * Math.min(1, h * 12); V.fren = brk; V.el = el;

  /* ---- direksiyon: hızla azalan açı, kayma yönüne kendiliğinden dönme (caster etkisi) ---- */
  const sIn = clamp(inp.steer || 0, -1, 1);
  const dmax = 0.6 / (1 + (Math.max(0, Math.abs(vx) - 4) / 13) ** 2);
  let hedef = sIn * dmax;
  if (AYAR.yardim && Math.abs(vx) > 3) { const beta = Math.atan2(vlat, Math.abs(vx)); hedef += clamp(beta, -0.45, 0.45) * (1 - Math.abs(sIn) * 0.45) * (vx > 0 ? 1 : -1); }
  hedef = clamp(hedef, -0.62, 0.62);
  const hiz = (2.6 + (Math.abs(hedef) < Math.abs(V.del) ? 2 : 0)) / (1 + Math.abs(vx) / 30);
  V.del += clamp(hedef - V.del, -hiz * h, hiz * h);
  // Ackermann: iç teker daha çok döner
  const td = Math.tan(V.del), Rt = Math.abs(td) > 1e-4 ? P.wb / td : 1e9;

  /* ---- motor ve aktarma ---- */
  const oran = V.vit < 0 ? -P.geri * P.son : P.vites[V.vit - 1] * P.son;
  let omS = 0, nS = 0; for (const w of V.wh) if (w.sur) { omS += w.om; nS++; } omS /= nS || 1;
  const rpmT = Math.abs(omS * oran) * 60 / TAU;
  let Te = 0; V.vitT -= h;
  const kalkis = 1000 + V.gaz * 1700, kav = rpmT < kalkis - 40; // kavrama kalkışta kayar, motor kalkış devrinde kalır
  if (kav) V.rpm += (kalkis - V.rpm) * Math.min(1, h * 10); else V.rpm = rpmT;
  if (V.rpm > 7350) V.kesik = 0.06; if (V.kesik > 0) V.kesik -= h;
  if (V.vitT <= 0 && !(V.kesik > 0)) {
    if (V.gaz > 0.02) Te = motorTork(V.rpm) * V.gaz * tk;
    else if (!kav) Te = -(28 + V.rpm * 0.0085); // motor freni
  }
  // çekiş kontrolü: tekerlerin aktarabileceği en büyük torkla sınırla (ileri besleme) + kaymaya göre ince ayar
  let ks = 0, kap = 0; for (const w of V.wh) if (w.sur) { if (w.temas) ks = Math.max(ks, w.kx * Math.sign(oran || 1)); const D = P.mu * gk * w.Fz * Math.max(0, _up.y); kap += P.R * Math.sqrt(Math.max(0, D * D - (w.Fy || 0) ** 2)); }
  let Tt = Te * oran * P.verim; // tekerlere giden toplam tork
  if (AYAR.cekis && !el && Te > 0 && Math.abs(vx) < 60) {
    const e = 0.09 - ks; V.tc = clamp(V.tc + e * h * (e > 0 ? 25 : 10), 0.4, 1.3);
    const Ieff0 = P.Iw + (kav ? 0 : P.Ieng * oran * oran / 2), ax = Math.max(0, V.ivme ? V.ivme.dot(_fw) : 0);
    const sinir = (kap + 2 * Ieff0 * ax / P.R) * V.tc;
    if (Math.abs(Tt) > sinir) { V.tcAktif = 1; Tt = Math.sign(Tt) * sinir; } else V.tcAktif = 0;
  } else { V.tc = 1; V.tcAktif = 0; }
  // otomatik vites
  // vites kararı yol hızına göre (patinajda vites atlamaz)
  if (V.vit > 0 && V.vitT <= -0.4) {
    const rpmY = Math.max(0, vx) / P.R * P.vites[V.vit - 1] * P.son * 60 / TAU;
    const ust = V.gaz > 0.6 ? 6800 : 5200 - (1 - V.gaz) * 1400;
    if (rpmY > ust && V.vit < P.vites.length) { V.vit++; V.vitT = 0.16; }
    else if (V.vit > 1) { const alt = P.vites[V.vit - 2] / P.vites[V.vit - 1] * rpmY; if (rpmY < (V.gaz > 0.8 ? 3800 : 1900) && alt < 6300) { V.vit--; V.vitT = 0.12; } }
  }
  const Ieff = P.Iw + (kav ? 0 : P.Ieng * oran * oran / 2);

  /* ---- ESC: beklenenden hızlı dönüyorsa dış ön tekeri frenle ---- */
  let escF = -1, escB = 0;
  if (AYAR.esc && !el && vx > 7) {
    const rBek = vx * td / P.wb / (1 + vx * vx / 900), r = -A.w.dot(_up), fark = r - rBek;
    if (Math.abs(r) > 0.15 && Math.sign(fark) === Math.sign(r) && Math.abs(fark) > 0.18) { escF = r > 0 ? 0 : 1; escB = clamp((Math.abs(fark) - 0.18) * 1.5, 0, 0.55); }
  }

  /* ---- kuvvetler ---- */
  _F.set(0, -P.m * G, 0); _T.set(0, 0, 0);
  // aerodinamik: sürükleme hızın karesiyle, bastırma kuvveti iki aksa
  const q = 0.5 * 1.225 * sp; _F.addScaledVector(A.v, -q * P.CdA);
  const vx2 = vx * vx * 0.5 * 1.225;
  for (let a = 0; a < 2; a++) { _a.copy(_up).multiplyScalar(-vx2 * P.ClA[a]); _b.copy(_fw).multiplyScalar(a ? -P.wb * 0.45 : P.wb * 0.45).add(A.x); kuvvetNokta(A, _a, _b); }

  const devrik = _up.y < 0.3;
  let temasN = 0, kayma = 0;
  // süspansiyon boyları (viraj demiri için önce hepsi)
  for (const w of V.wh) {
    _hp.set(w.x, w.y0 + P.Ls, w.z).sub(P.cg); A.noktaDunya(_hp, w.cp); // bağlantı noktası
    w.Lp = w.L; w.temas = false;
    if (devrik) { w.L = P.Lmax; continue; }
    const gy = zemin(w.cp.x, w.cp.z, w.cp.y - (P.Lmax + P.R) * _up.y);
    const d = (w.cp.y - gy) / _up.y - P.R; // yay boyu
    w.gy = gy;
    if (d > P.Lmax) { w.L = P.Lmax; continue; }
    w.L = d; w.temas = true; temasN++;
  }
  for (const w of V.wh) {
    const ax = w.on ? 0 : 1, kk = P.k[ax];
    const s = V.wh.find(o => o !== w && o.on === w.on); // aynı akstaki diğer teker
    if (w.temas) {
      const L0 = P.Ls + (ax ? (1 - 0.53) : 0.53) * P.m * G / 2 / kk; // yük altında statik boya oturacak serbest boy
      const dL = (w.L - w.Lp) / h;
      let Fs = kk * (L0 - w.L) - (dL < 0 ? P.cB[ax] : P.cR[ax]) * dL;
      if (w.L < P.Lmin + 0.04) { const z = P.Lmin + 0.04 - w.L; Fs += 220000 * z + 4e6 * z * z; }   // tampon lastiği
      if (s) Fs += P.arb[ax] * (s.L - w.L);
      w.Fz = clamp(Fs, 0, 9 * P.Fz0);
    } else w.Fz = 0;
  }
  for (const w of V.wh) {
    // tekerin yere göre eksenleri
    const del = w.on ? (Math.abs(Rt) > 1e8 ? 0 : Math.atan(P.wb / (Rt + (w.sol ? P.iz : -P.iz)))) : 0;
    w.del = del;
    _wf.copy(_fw).multiplyScalar(Math.cos(del)).addScaledVector(_rt, Math.sin(del)); _wf.y = 0;
    if (_wf.lengthSq() < 1e-6) _wf.copy(_fw); _wf.normalize(); _ws.set(-_wf.z, 0, _wf.x);
    // tahrik ve fren torkları
    const Td = w.sur ? Tt / 2 : 0;
    let Tb = P.frenT[w.on ? 0 : 1] * V.fren * w.abs;
    if (tut) Tb = Math.max(Tb, 1500);
    if (w.sur && V.el) Tb = Math.max(Tb, P.elT);
    if (w.on && escF >= 0 && (w.sol ? 0 : 1) === escF) Tb += P.frenT[0] * escB;
    w.Fy = 0;
    if (!w.temas) {
      // havada: teker serbest döner, frenle durur
      w.om += Td / Ieff * h; const dB = Tb / P.Iw * h; w.om = Math.abs(w.om) <= dB ? 0 : w.om - Math.sign(w.om) * dB;
      w.kx = w.ky = w.rho = 0; continue;
    }
    // temas noktası (yuvarlanma merkezi yüksekliğinde uygulanır: gerçekçi gövde yatması)
    _p.copy(w.cp).addScaledVector(_up, -(w.L + P.R));
    _r1.copy(_p).sub(A.x); A.hizNokta(_r1, _vp);
    const ux = _vp.dot(_wf), uy = _vp.dot(_ws), vd = Math.max(Math.abs(ux), 3);
    const Fz = w.Fz * Math.max(0, _up.y);
    const mu = P.mu * gk * clamp(1 - 0.1 * (Fz / P.Fz0 - 1), 0.75, 1.12);
    w.kx = (w.om * P.R - ux) / vd; w.ky = uy / vd;
    const rx = w.kx / P.kp, ry = w.ky / P.ap, rho = Math.hypot(rx, ry); w.rho = rho;
    let Fx = 0, Fy = 0, dFx = mu * Fz * MF_EGIM0 / P.kp;
    if (rho > 1e-6) {
      const f = mfF(rho), D = mu * Fz;
      Fx = D * f * rx / rho; Fy = -D * f * ry / rho; w.Fy = Fy;
      const cx = rx / rho; dFx = D / P.kp * (Math.max(0, mfD(rho)) * cx * cx + f / rho * (1 - cx * cx));
    }
    // yuvarlanma direnci
    const Trr = P.Crr * Fz * P.R * Math.tanh(w.om * 2);
    // tekerlek açısal hızı: örtük Euler (sert lastik denklemi kararlı kalsın)
    const Iw = w.sur ? Ieff : P.Iw, den = 1 + h * P.R * P.R * dFx / (Iw * vd);
    w.om += h / Iw * (Td - Trr - P.R * Fx) / den;
    const dB = Tb * h / (Iw * den); w.om = Math.abs(w.om) <= dB ? 0 : w.om - Math.sign(w.om) * dB;
    // ABS: teker kilitlenmeye giderse basıncı bırak, sonra yeniden ver
    if (AYAR.abs && !(V.el && w.sur) && Tb > 0 && Math.abs(ux) > 2) w.abs = clamp(w.abs + (w.kx + 0.1) * h * 90, 0.05, 1); else w.abs = Math.min(1, w.abs + h * 6);
    // kuvveti gövdeye uygula
    _a.copy(_wf).multiplyScalar(Fx).addScaledVector(_ws, Fy);
    _b.copy(_p).addScaledVector(_up, P.rc[w.on ? 0 : 1]);
    kuvvetNokta(A, _a, _b);
    // süspansiyon kuvveti bağlantı noktasından, gövde ekseni boyunca
    _a.copy(_up).multiplyScalar(w.Fz); kuvvetNokta(A, _a, w.cp);
    if (rho > 1.15) kayma = Math.max(kayma, rho);
  }
  // sınırlı kaymalı diferansiyel: arka tekerlerin hız farkını örtük (kararlı) viskoz kilitle azalt
  { let a = null, b = null; for (const w of V.wh) if (w.sur) { if (!a) a = w; else b = w; }
    if (a && b) { const d = a.om - b.om, k = 1 / (1 + 2 * 650 * h / Ieff), d2 = d * k; a.om -= (d - d2) / 2; b.om += (d - d2) / 2; } }
  hizIntegre(A, _F, _T, h);

  /* ---- çarpışmalar ---- */
  nTemas = 0;
  const dt = dunyaTemaslari(A, 0.45, false);
  const nDunya = nTemas;
  direkTemaslari(A, ev);
  trafikTemaslari(A, h);
  for (const D of GOVDELER) if (D !== A && govdeTemaslari(A, D, D.mu, 0.15) && D.uyuyor) D.uyandir();
  yayaCarp(A, ev);
  const vo = _vo.copy(A.v);
  cozucu(6);
  // darbe olayları
  V.duvarT -= h;
  if (dt.carpma > 3 && V.duvarT <= 0) { V.duvarT = 0.35; ev.push({ t: 'wall', v: dt.carpma, x: dt.cx, z: dt.cz }); /* x,z: çarpma noktası (göçük oradan başlar) */ if (dt.suya && B.waterSplash) B.waterSplash(c); }
  const dv = vo.distanceTo(A.v); if (dv > 2.5) V.sarsinti = Math.max(V.sarsinti || 0, dv);
  konumIntegre(A, h);

  /* ---- durum ve oyunun beklediği alanlar ---- */
  const havada = temasN === 0;
  if (havada) {
    if (c.state !== 'freeAir') { c.state = 'freeAir'; c.airT = 0; c.rot.set(0, 0, 0); V.inisVy = 0; }
    c.airT += h; _q1.copy(A.q).conjugate(); _a.copy(A.w).applyQuaternion(_q1); c.rot.addScaledVector(_a, h); V.inisVy = -A.v.y;
  } else if (c.state === 'freeAir') {
    c.state = 'free'; if (c.airT > 0.25) ev.push({ t: 'fland', vy: Math.max(0, V.inisVy), rot: c.rot.clone(), tumble: _up.y < 0.15, airT: c.airT });
  }
  let ka = 0; for (const w of V.wh) if (w.sur && w.temas) ka = Math.max(ka, Math.abs(w.ky) / P.ap); V.arkaKayma = ka;
  c.drift = !havada && sp > 8 && (ka > 1.25 || (V.el && Math.abs(vlat) > 2));
  V.kayma = havada ? 0 : kayma;
  // ters dönmüş ve durmuşsa birkaç saniye sonra araç düzeltilir
  if (_up.y < 0.35 && sp < 1.2) { V.ters += h; if (V.ters > 2.8) { V.ters = 0; duzelt(V); if (B.pop) B.pop('Araç düzeltildi'); } } else V.ters = 0;
  return havada;
}
function duzelt(V) {
  const A = V.b; _fw.copy(AX).applyQuaternion(A.q); _fw.y = 0; if (_fw.lengthSq() < 1e-4) _fw.set(1, 0, 0); _fw.normalize();
  A.q.setFromAxisAngle(AY, -Math.atan2(_fw.z, _fw.x)); A.w.set(0, 0, 0); A.v.set(0, 0, 0); A.x.y += 1.0;
}

/* oyunla senkron: c.pos (yerdeki araç başlangıç noktası), c.q, c.vel ⇄ gövde */
function aracGiris(V, c) {
  const A = V.b, P = V.P, s = V.son;
  const tasindi = !(Math.abs(c.pos.x - s.x) < 1e-6 && Math.abs(c.pos.y - s.y) < 1e-6 && Math.abs(c.pos.z - s.z) < 1e-6);
  const dondu = !(Math.abs(c.yaw - s.yaw) < 1e-6);
  if (tasindi || dondu) {
    const uzak = !(Math.hypot(c.pos.x - s.x, c.pos.z - s.z) < 3) || dondu;
    if (dondu) { // biri yönü elle değiştirdi: düz koy
      if (c.q && Math.abs(_a.copy(AX).applyQuaternion(c.q).y) < 0.2 && Math.abs(Math.atan2(_a.z, _a.x) - c.yaw) < 0.05) A.q.copy(c.q); else A.q.setFromAxisAngle(AY, -c.yaw);
    } else if (uzak && c.q) A.q.copy(c.q);
    A.x.copy(P.cg).applyQuaternion(A.q).add(c.pos);
    if (uzak) { A.w.set(0, 0, 0); const vx = _a.copy(AX).applyQuaternion(A.q).dot(c.vel); for (const w of V.wh) { w.L = w.Lp = P.Ls; w.om = vx / P.R; } V.vit = 1; }
  }
  A.v.copy(c.vel);
}
function aracCikis(V, c) {
  const A = V.b, P = V.P;
  c.q.copy(A.q); c.pos.copy(P.cg).applyQuaternion(A.q).negate().add(A.x); c.vel.copy(A.v);
  _fw.copy(AX).applyQuaternion(A.q); if (_fw.x * _fw.x + _fw.z * _fw.z > 1e-4) c.yaw = Math.atan2(_fw.z, _fw.x);
  c.v = A.v.dot(_fw); c.steer = V.del / 0.6; c.N = G;
  const ac = _a.copy(A.v).sub(V.eskiV).multiplyScalar(240); V.eskiV.copy(A.v);
  V.ivme = V.ivme || new V3(); V.ivme.lerp(ac, 0.05);
  c.aLong = V.ivme.dot(_fw); c.gLoad = Math.hypot(1, Math.hypot(V.ivme.x, V.ivme.z) / G);
  const s = V.son; s.x = c.pos.x; s.y = c.pos.y; s.z = c.pos.z; s.yaw = c.yaw;
}

/* ============================================================================
   DİREKLER: sokak lambaları; yavaşça çarpınca durdurur, hızla çarpınca dibinden kopup devrilir
   ============================================================================ */
const DIREK = { dusen: new Set(), im: null, bas: null, kaynak: null, govde: [] };
const dkey = (x, z) => Math.round(x * 10) + ',' + Math.round(z * 10);
function direkBul() { // şehirdeki lamba direklerinin InstancedMesh'ini bul (index.html'de kapalı bir değişken)
  const C = K().CITY; if (DIREK.im && DIREK.im.parent) return;
  for (const o of C.group.children) if (o.isInstancedMesh && o.geometry.parameters && o.geometry.parameters.height === 6.5) DIREK.im = o;
  for (const o of C.group.children) if (o.isInstancedMesh && o.geometry.type === 'SphereGeometry' && o.geometry.parameters.radius === 0.32) DIREK.bas = o;
}
function direkGizle() { // şehir yeniden kurulunca düşmüş direkleri yine gizle
  const C = K().CITY; if (!C.lamps || DIREK.kaynak === C.lamps) return; DIREK.kaynak = C.lamps; direkBul(); if (!DIREK.im || !DIREK.dusen.size) return;
  const z = new THREE.Matrix4().makeScale(0, 0, 0);
  C.lamps.forEach((p, i) => { if (DIREK.dusen.has(dkey(p[0], p[1]))) { DIREK.im.setMatrixAt(i, z); if (DIREK.bas) DIREK.bas.setMatrixAt(i, z); } });
  DIREK.im.instanceMatrix.needsUpdate = true; if (DIREK.bas) DIREK.bas.instanceMatrix.needsUpdate = true;
}
function direkTemaslari(A, ev) {
  const C = K().CITY, L = C.lamps; if (!L) return;
  for (let i = 0; i < L.length; i++) {
    const p = L[i]; if (Math.abs(p[0] - A.x.x) > 3.5 || Math.abs(p[1] - A.x.z) > 3.5) continue;
    if (DIREK.dusen.has(dkey(p[0], p[1]))) continue;
    for (const y of [0.45, 0.95]) {
      _p.set(p[0], y, p[1]);
      // direği 12 cm yarıçaplı dikey çubuk say: kutuyu o kadar şişirerek test et
      _q1.copy(A.q).conjugate(); _a.copy(_p).sub(A.x).applyQuaternion(_q1).sub(A.co);
      const dx = A.h.x + 0.12 - Math.abs(_a.x), dz = A.h.z + 0.12 - Math.abs(_a.z), dy = A.h.y - Math.abs(_a.y);
      if (dx <= 0 || dz <= 0 || dy <= 0) continue;
      if (dx < dz) _n.set(-Math.sign(_a.x), 0, 0); else _n.set(0, 0, -Math.sign(_a.z));
      _n.applyQuaternion(A.q);
      _r1.copy(_p).sub(A.x); const vn = A.hizNokta(_r1, _b).dot(_n);
      if (vn < -3.2) { direkDevir(i, p, A, _n, -vn); ev.push({ t: 'wall', v: Math.min(-vn * 0.35, 9) }); break; }
      temasEkle(A, null, _p, _n, Math.min(dx, dz), 0.3, 0.1); break;
    }
  }
}
function direkDevir(i, p, A, n, vn) {
  const B = K(); direkBul(); DIREK.dusen.add(dkey(p[0], p[1]));
  const z = new THREE.Matrix4().makeScale(0, 0, 0);
  if (DIREK.im) { DIREK.im.setMatrixAt(i, z); DIREK.im.instanceMatrix.needsUpdate = true; }
  if (DIREK.bas) { DIREK.bas.setMatrixAt(i, z); DIREK.bas.instanceMatrix.needsUpdate = true; }
  const D = new Govde({ m: 140, hx: 0.09, hy: 3.25, hz: 0.09, mu: 0.5, e: 0.1, tur: 'direk', ek: 0 });
  D.pts = []; for (let k = 0; k <= 6; k++) for (const [sx, sz] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) D.pts.push(new V3(sx * 0.09, -3.25 + k * 1.083, sz * 0.09)); D.pts.push(new V3(0.3, 3.2, 0), new V3(-0.3, 3.2, 0)); D.rad = 3.4;
  D.x.set(p[0], 3.25 + 0.02, p[1]);
  // kopma: tabanı arabayla birlikte sürüklenir, üstü geride kalır → devrilir
  _a.copy(A.v).multiplyScalar(0.55); D.v.copy(_a); D.v.y = 0.8;
  _b.crossVectors(AY, A.v).normalize().multiplyScalar(-vn * 0.16); D.w.copy(_b);
  D.mesh = direkMesh(); GOVDELER.push(D);
  if (B.sparks) B.sparks(_p.set(p[0], 0.6, p[1]), 18, 7); if (B.sfx) B.sfx('thud');
  if (B.S) B.S.shake = Math.min(0.6, (B.S.shake || 0) + 0.3);
}
let _direkGeo = null;
function direkMesh() {
  const B = K();
  if (!_direkGeo) _direkGeo = { d: new THREE.BoxGeometry(0.18, 6.5, 0.18), b: new THREE.SphereGeometry(0.32, 12, 8), bm: new THREE.MeshBasicMaterial({ color: 0xfff1d6 }) };
  const g = new THREE.Group(); const d = new THREE.Mesh(_direkGeo.d, B.M && B.M.dark || new THREE.MeshStandardMaterial({ color: 0x222428 })); d.castShadow = true; g.add(d);
  const b = new THREE.Mesh(_direkGeo.b, _direkGeo.bm); b.position.y = 3.25; g.add(b); B.scene.add(g); return g;
}

/* ============================================================================
   TRAFİK: çarpılan araç katı gövdeye döner (yapay zekâ durur), savrulur, başkalarına çarpar
   ============================================================================ */
const GOVDELER = [];     // tüm dinamik gövdeler (enkaz araçlar, direkler, eşyalar)
const TR_BOY = { L: 4.5, W: 1.85, H: 1.45 };
const _kin = new Govde({ m: 0, hx: 2.2, hy: 0.7, hz: 0.9, co: new V3(0, 0.1, 0), tur: 'kin' });
function trafikGovde(a, kin) {
  const G0 = kin ? _kin : new Govde({ m: 1350, hx: 2.2, hy: 0.7, hz: 0.9, co: new V3(0, 0.1, 0), I: new V3(560, 2450, 2300), mu: 0.75, e: 0.15, tur: 'trafik', ref: a });
  G0.q.setFromAxisAngle(AY, -(a.yaw || 0));
  G0.x.set(a.x, (a.y || 0) + 0.6, a.z);
  G0.v.set(Math.cos(a.yaw) * (a.v || 0), 0, Math.sin(a.yaw) * (a.v || 0)); G0.w.set(0, 0, 0);
  return G0;
}
function trafigiDinamikYap(a) {
  let n = 0; for (const D of GOVDELER) if (D.tur === 'trafik') n++;
  if (n >= (K().isTouch ? 5 : 8)) { // en eski, uyuyan enkazı bırak
    const eski = GOVDELER.find(D => D.tur === 'trafik' && D.uyuyor); if (!eski) return null; enkazBirak(eski, true);
  }
  const D = trafikGovde(a, false); a.fz = D; a.v = 0; a.hitT = 3; D.t0 = performance.now(); GOVDELER.push(D); return D;
}
function enkazBirak(D, yeniYer) {
  const B = K(), a = D.ref; const i = GOVDELER.indexOf(D); if (i >= 0) GOVDELER.splice(i, 1);
  if (!a || a.fz !== D) return; a.fz = null; a.fq = null; a.y = 0;
  if (yeniYer && B.placeCar) { const vp = B.viewPos(); B.placeCar(a, vp.x, vp.z, 120, 200); }
}
function trafikTemaslari(A, h) {
  const B = K(), T = B.TRAF; if (!T) return;
  for (const a of T.cars) {
    if (a.fz || a.voltra || (a.y || 0) > 1.2) continue;
    if (Math.abs(a.x - A.x.x) > 7 || Math.abs(a.z - A.x.z) > 7) continue;
    const kin = trafikGovde(a, true);
    const n0 = nTemas; const n = govdeTemaslari(A, kin, 0.5, 0.15, kin.v);
    if (!n) continue;
    nTemas = n0; // kinematik temasları sil, aracı gerçek gövdeye çevirip yeniden topla
    const D = trafigiDinamikYap(a);
    if (D) { govdeTemaslari(A, D, 0.5, 0.15); trafikDarbe(A, D, a); }
    else govdeTemaslari(A, kin, 0.5, 0.15, kin.v);
  }
}
function trafikDarbe(A, D, a) {
  const B = K(); if (!B.S || B.S.mode !== 'serbest' || B.S.menuDemo) return;
  const rel = _a.copy(A.v).sub(D.v); _b.copy(D.x).sub(A.x).normalize(); const vn = rel.dot(_b);
  if (vn < 4) return;
  const F = B.S.free; if (F) { F.hits++; F.combo = 1; }
  if (B.cargoDamage) B.cargoDamage(vn * 2.2, 'Çarpışma');
  if (vn > 6 && B.polWant && B.POL) B.polWant(B.POL.wanted + 1, 'Kaza yaptın');
  B.S.shake = Math.min(0.8, vn / 25); if (B.sparks) B.sparks(_p.copy(A.x).lerp(D.x, 0.5), Math.min(40, vn * 2 | 0), 8);
  if (B.sfx) B.sfx('thud'); if (B.pop) B.pop('ÇARPIŞMA', 'red');
  if (B.carHit) B.carHit(vn * 3.6, a.x, a.z);
  if (vn > 7 && B.injHit) { const mine = Math.abs(_a.copy(A.v).length()) > 2; setTimeout(() => B.injHit(a, Math.round(vn * 3.6), !mine, mine), 0); }
}

/* ============================================================================
   DİNAMİK GÖVDELERİN ADIMI (enkaz, direk, eşya)
   ============================================================================ */
function govdelerAdim(h, oyuncu) {
  const B = K(); if (!GOVDELER.length) return;
  nTemas = 0;
  for (const D of GOVDELER) {
    if (D.uyuyor) continue;
    _F.set(0, -D.m * G, 0); _T.set(0, 0, 0);
    if (D.tur === 'trafik') _F.addScaledVector(D.v, -0.4 * D.v.length()); // hava direnci
    hizIntegre(D, _F, _T, h);
  }
  for (let i = 0; i < GOVDELER.length; i++) {
    const D = GOVDELER[i]; if (D.uyuyor) continue;
    dunyaTemaslari(D, D.mu, false);
    for (let j = 0; j < GOVDELER.length; j++) { if (j === i) continue; const E = GOVDELER[j]; if (!E.uyuyor && j < i) continue;
      if (govdeTemaslari(D, E, Math.min(D.mu, E.mu), Math.min(D.e, E.e))) { if (E.uyuyor && D.v.lengthSq() > 0.5) E.uyandir(); } }
    // hareket eden enkaz trafiğe çarparsa o da enkaza döner (zincirleme), hafif eşyaları trafik iter
    if (B.TRAF && D.v.lengthSq() > 1) for (const a of B.TRAF.cars) {
      if (a.fz || a.voltra || Math.abs(a.x - D.x.x) > 6 || Math.abs(a.z - D.x.z) > 6) continue;
      const kin = trafikGovde(a, true); const n0 = nTemas;
      if (!govdeTemaslari(D, kin, 0.5, 0.15, kin.v)) continue;
      if (D.m > 400) { nTemas = n0; const E = trafigiDinamikYap(a); if (E) govdeTemaslari(D, E, 0.5, 0.15); }
    }
  }
  // kinematik trafik uyuyan hafif eşyalara dokunursa iter
  if (B.TRAF) for (const D of GOVDELER) { if (D.m > 200 || D.tur === 'trafik') continue;
    for (const a of B.TRAF.cars) { if (a.fz || a.v < 0.5 || Math.abs(a.x - D.x.x) > 4 || Math.abs(a.z - D.x.z) > 4) continue;
      const kin = trafikGovde(a, true); if (govdeTemaslari(D, kin, 0.5, 0.2, kin.v)) D.uyandir(); } }
  cozucu(5);
  for (const D of GOVDELER) {
    if (D.uyuyor) continue; konumIntegre(D, h);
    // uyku: bir süre neredeyse hareketsizse hesaplamayı durdur
    if (D.v.lengthSq() < 0.012 && D.w.lengthSq() < 0.02) { D.uyku += h; if (D.uyku > 0.6) { D.uyuyor = true; D.v.set(0, 0, 0); D.w.set(0, 0, 0); } } else D.uyku = 0;
    if (D.x.y < -20) { D.uyuyor = true; }
  }
}

/* ============================================================================
   ÇALIŞMA DÜZENİ
   ============================================================================ */
let karedeAdim = 0, birikim = 0, yayaBirikim = 0;
function aktif() { const B = K(); return !!(B && AYAR.gercekci && B.S && B.S.mode === 'serbest'); }

// index.html stepFree'nin başından çağrılır. true dönerse eski araç fiziği çalışmaz.
function arac(c, inp, h, ev) {
  const B = K(); if (!aktif()) return false;
  const CAR = B.CAR; if (!CAR || CAR.moto || !CAR.wheels || CAR.wheels.length < 4) return false;
  if (c.state !== 'free' && c.state !== 'freeAir') return false;
  izgaraKur();
  if (!OY || OY.CAR !== CAR || OY.wh[0].W !== CAR.wheels[0]) { const eski = OY; OY = aracKur(CAR); OY.son.x = NaN; if (eski && eski.CAR === CAR) { OY.b.w.copy(eski.b.w); OY.b.q.copy(eski.b.q); } }
  aracGiris(OY, c);
  aracAdim(OY, c, inp, h, ev);
  aracCikis(OY, c);
  govdelerAdim(h, OY.b);
  karedeAdim++;
  return true;
}

// ana döngüde her karede (çizimden önce): enkaz/eşya adımı (araba fiziği çalışmadıysa), bez bebekler, görseller
function kare(simDt, dt) {
  const B = K(); if (!B || !B.S) return;
  if (!AYAR.gercekci) return;
  if (B.S.mode !== 'serbest') { karedeAdim = 0; return; }
  izgaraKur(); direkGizle();
  if (!karedeAdim && simDt > 0) { birikim += simDt; let n = 0; while (birikim >= 1 / 120 && n < 8) { birikim -= 1 / 120; govdelerAdim(1 / 120, null); n++; } }
  karedeAdim = 0;
  if (simDt > 0) { yayaBirikim += simDt; let n = 0; while (yayaBirikim >= 1 / 120 && n < 8) { yayaBirikim -= 1 / 120; bezAdim(1 / 120); n++; } }
  bezPoz();
  esyaYonet(dt);
  govdeCiz();
  if (OY && B.CAR === OY.CAR && !B.CAR.moto) tekerCiz(OY, simDt);
  izTick(simDt);
  sesTick();
  gosterge();
  ayarArayuz();
}

/* ---------------- dinamik gövdelerin çizimi ---------------- */
function govdeCiz() {
  const B = K(), vp = B.viewPos ? B.viewPos() : null;
  for (let i = GOVDELER.length - 1; i >= 0; i--) {
    const D = GOVDELER[i];
    if (D.tur === 'trafik') {
      const a = D.ref; if (!a || a.fz !== D) { GOVDELER.splice(i, 1); continue; }
      _a.set(0, 0.6, 0).applyQuaternion(D.q); a.x = D.x.x - _a.x; a.y = D.x.y - _a.y; a.z = D.x.z - _a.z;
      a.fq = a.fq || new QT(); a.fq.copy(D.q); _fw.copy(AX).applyQuaternion(D.q); a.yaw = Math.atan2(_fw.z, _fw.x); a.v = 0;
      // uzaklaşınca ya da uzun süre sonra enkazı kaldır (trafik yeniden akar)
      if (vp && D.uyuyor && Math.hypot(D.x.x - vp.x, D.x.z - vp.z) > 140) enkazBirak(D, true);
    } else if (D.tur === 'direk') {
      D.mesh.position.copy(D.x); D.mesh.quaternion.copy(D.q);
      if (vp && Math.hypot(D.x.x - vp.x, D.x.z - vp.z) > 220) { D.mesh.parent && D.mesh.parent.remove(D.mesh); GOVDELER.splice(i, 1); }
    }
  }
  esyaCiz();
}

/* ---------------- tekerlek görselleri: yay boyu, dönüş, direksiyon ---------------- */
function tekerCiz(V, simDt) {
  const P = V.P;
  for (const w of V.wh) {
    if (!w.piv) continue;
    w.ang += w.om * simDt;
    w.piv.position.y = w.y0 + (P.Ls - w.L);
    w.piv.rotation.y = -w.del;
    const W = w.W; if (!W) continue;
    if (V.CAR.spinX) W.rotation.x = w.ang * 1.07; else W.rotation.z = -w.ang;
  }
}

/* ============================================================================
   LASTİK İZLERİ (fren/patinaj/drift) ve lastik dumanı
   ============================================================================ */
const IZ_N = 900; let IZM = null, izI = 0;
function izKur() {
  const B = K(); const geo = new THREE.BufferGeometry();
  const pos = new Float32Array(IZ_N * 4 * 3), col = new Float32Array(IZ_N * 4 * 4), idx = new Uint32Array(IZ_N * 6);
  for (let i = 0; i < IZ_N; i++) { const o = i * 4; idx.set([o, o + 1, o + 2, o + 1, o + 3, o + 2], i * 6); }
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3).setUsage(THREE.DynamicDrawUsage));
  geo.setAttribute('color', new THREE.BufferAttribute(col, 4).setUsage(THREE.DynamicDrawUsage)); geo.setIndex(new THREE.BufferAttribute(idx, 1));
  const mat = new THREE.MeshBasicMaterial({ color: 0xffffff, vertexColors: true, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  IZM = new THREE.Mesh(geo, mat); IZM.frustumCulled = false; IZM.renderOrder = 1; B.scene.add(IZM);
}
function izTick(simDt) {
  const B = K(); if (!OY || simDt <= 0) return; if (!IZM) izKur();
  const V = OY, pos = IZM.geometry.attributes.position, col = IZM.geometry.attributes.color; let yaz = false;
  for (const w of V.wh) {
    const iz = w.iz;
    const iz0 = w.temas && (w.rho > 1.05 || (V.el && w.sur && Math.abs(w.kx) > 0.3)) && V.b.v.lengthSq() > 4;
    _p.copy(w.cp).addScaledVector(_up.copy(AY).applyQuaternion(V.b.q), -(w.L + V.P.R)); _p.y = (w.gy || 0) + 0.025;
    if (!iz0) { iz.x = null; continue; }
    const a = clamp((w.rho - 0.9) * 1.1, 0.45, 0.92);
    if (iz.x !== null) {
      const dx = _p.x - iz.x, dz = _p.z - iz.z, d = Math.hypot(dx, dz);
      if (d > 0.25) {
        const nx = -dz / d * 0.13, nz = dx / d * 0.13, o = izI * 4;
        pos.setXYZ(o, iz.x + nx, iz.y, iz.z + nz); pos.setXYZ(o + 1, iz.x - nx, iz.y, iz.z - nz);
        pos.setXYZ(o + 2, _p.x + nx, _p.y, _p.z + nz); pos.setXYZ(o + 3, _p.x - nx, _p.y, _p.z - nz);
        for (let k = 0; k < 4; k++) col.setXYZW(o + k, 0.015, 0.015, 0.018, k < 2 ? iz.a : a);
        izI = (izI + 1) % IZ_N; iz.x = _p.x; iz.y = _p.y; iz.z = _p.z; iz.a = a; yaz = true;
      }
    } else { iz.x = _p.x; iz.y = _p.y; iz.z = _p.z; iz.a = a; }
    // lastik dumanı
    if (B.emit && w.rho > 1.5 && Math.random() < (B.isTouch ? 0.25 : 0.55)) {
      const s = 0.5 + Math.min(1.5, (w.rho - 1.5) * 0.6);
      B.emit(_p.x, 0.2, _p.z, (Math.random() - 0.5) * 1.4, 0.6 + Math.random() * 0.8, (Math.random() - 0.5) * 1.4, 1.6 + Math.random() * 0.9, 0.24, 0.24, 0.26, s, 0, 2.6);
    }
  }
  if (yaz) { pos.needsUpdate = true; col.needsUpdate = true; }
}

/* ============================================================================
   SOKAK EŞYALARI: koni, trafik variii, çöp kutusu, koli, ahşap sandık, bariyer
   Oyuncunun çevresindeki bloklara (hash ile hep aynı yerlere) dizilir, uyurlar; dokununca canlanırlar.
   ============================================================================ */
const ESYA_TUR = {
  koni: { m: 3.5, hx: 0.19, hy: 0.36, hz: 0.19, co: new V3(0, 0.1, 0), mu: 0.55, e: 0.3 },
  varil: { m: 28, hx: 0.29, hy: 0.5, hz: 0.29, co: new V3(0, 0, 0), mu: 0.5, e: 0.25 },
  cop: { m: 22, hx: 0.36, hy: 0.53, hz: 0.3, co: new V3(0, -0.025, 0), mu: 0.5, e: 0.2 },
  koli: { m: 4, hx: 0.25, hy: 0.2, hz: 0.2, co: new V3(), mu: 0.6, e: 0.15 },
  sandik: { m: 32, hx: 0.42, hy: 0.33, hz: 0.42, co: new V3(), mu: 0.6, e: 0.12 },
  bariyer: { m: 45, hx: 0.8, hy: 0.4, hz: 0.2, co: new V3(), mu: 0.55, e: 0.15 },
};
const ESYA = { im: {}, liste: [], blok: new Map(), t: 0, kur: false };
function esyaGeo() {
  const mk = (geo, col) => { const g = geo.index ? geo.toNonIndexed() : geo; const n = g.attributes.position.count, c = new Float32Array(n * 3), p = g.attributes.position;
    for (let i = 0; i < n; i++) { const k = typeof col === 'function' ? col(p.getX(i), p.getY(i), p.getZ(i)) : col; c[i * 3] = k[0]; c[i * 3 + 1] = k[1]; c[i * 3 + 2] = k[2]; }
    g.setAttribute('color', new THREE.BufferAttribute(c, 3)); if (g.attributes.uv) g.deleteAttribute('uv'); return g; };
  const merge = L => { let n = 0; for (const g of L) n += g.attributes.position.count; const P = new Float32Array(n * 3), N = new Float32Array(n * 3), C = new Float32Array(n * 3); let o = 0;
    for (const g of L) { if (!g.attributes.normal) g.computeVertexNormals(); P.set(g.attributes.position.array, o * 3); N.set(g.attributes.normal.array, o * 3); C.set(g.attributes.color.array, o * 3); o += g.attributes.position.count; }
    const out = new THREE.BufferGeometry(); out.setAttribute('position', new THREE.BufferAttribute(P, 3)); out.setAttribute('normal', new THREE.BufferAttribute(N, 3)); out.setAttribute('color', new THREE.BufferAttribute(C, 3)); return out; };
  const S = c => [((c >> 16) & 255) / 255, ((c >> 8) & 255) / 255, (c & 255) / 255].map(v => Math.pow(v, 2.2));
  const turuncu = S(0xf2550f), beyaz = S(0xf2f2ee), siyah = S(0x161616);
  const out = {};
  // koni: döndürme profili, iki yansıtıcı bant, kare taban (ağırlık merkezine göre ortalanır)
  { const prof = [[0.001, 0.72], [0.035, 0.7], [0.15, 0.06], [0.16, 0.04]].map(([r, y]) => new THREE.Vector2(r, y));
    const kon = mk(new THREE.LatheGeometry(prof, 20), (x, y) => (y > 0.42 && y < 0.5) || (y > 0.24 && y < 0.33) ? beyaz : turuncu);
    const taban = mk(new THREE.BoxGeometry(0.38, 0.04, 0.38).translate(0, 0.02, 0), siyah);
    out.koni = merge([kon, taban]).translate(0, -0.26, 0); }
  // trafik variii: şişkin silindir, dört beyaz bant, siyah taban halkası
  { const pr = []; for (let i = 0; i <= 14; i++) { const y = i / 14 * 0.98; pr.push(new THREE.Vector2(0.27 + 0.025 * Math.sin(Math.PI * y / 0.98) - (y > 0.93 ? (y - 0.93) * 2 : 0), y)); } pr.unshift(new THREE.Vector2(0.001, 0)); pr.push(new THREE.Vector2(0.001, 0.98));
    const v = mk(new THREE.LatheGeometry(pr, 22), (x, y) => { const k = Math.floor((y - 0.2) / 0.14); return y > 0.2 && y < 0.82 && k % 2 === 0 ? beyaz : turuncu; });
    const halka = mk(new THREE.CylinderGeometry(0.34, 0.36, 0.06, 22).translate(0, 0.03, 0), siyah);
    out.varil = merge([v, halka]).translate(0, -0.5, 0); }
  // tekerlekli çöp kutusu: gövde, kapak, tutamak, iki teker
  { const yesil = S(0x2d5a3a), koyu = S(0x1c2a20);
    const g = mk(new THREE.BoxGeometry(0.58, 0.95, 0.66, 1, 1, 1).translate(0, 0.48, 0), yesil);
    const k = mk(new THREE.BoxGeometry(0.64, 0.06, 0.72).translate(0, 0.98, 0), koyu);
    const t = mk(new THREE.BoxGeometry(0.06, 0.05, 0.5).translate(-0.33, 0.95, 0), koyu);
    const w1 = mk(new THREE.CylinderGeometry(0.1, 0.1, 0.06, 12).rotateX(Math.PI / 2).translate(-0.27, 0.1, 0.3), siyah), w2 = mk(new THREE.CylinderGeometry(0.1, 0.1, 0.06, 12).rotateX(Math.PI / 2).translate(-0.27, 0.1, -0.3), siyah);
    out.cop = merge([g, k, t, w1, w2]).translate(0, -0.53, 0); }
  // koli: karton rengi, bant şeridi
  { const karton = S(0xb58a57), bant = S(0xd8c59a);
    out.koli = merge([mk(new THREE.BoxGeometry(0.5, 0.4, 0.4), (x, y, z) => y > 0.19 && Math.abs(z) < 0.05 ? bant : karton)]); }
  // ahşap sandık: tahta aralıkları koyu
  { const tahta = S(0x9a6b3c), ara = S(0x5a3c1e);
    const kutu = mk(new THREE.BoxGeometry(0.84, 0.66, 0.84, 1, 4, 1), (x, y) => { const f = ((y + 0.33) / 0.66 * 4) % 1; return f < 0.08 ? ara : tahta; });
    const capraz = mk(new THREE.BoxGeometry(0.86, 0.08, 0.06).rotateZ(0.66).translate(0, 0, 0.43), ara), capraz2 = mk(new THREE.BoxGeometry(0.86, 0.08, 0.06).rotateZ(0.66).translate(0, 0, -0.43), ara);
    out.sandik = merge([kutu, capraz, capraz2]); }
  // plastik yol bariyeri: kırmızı/beyaz su doldurmalı
  { const kirmizi = S(0xc8202a);
    const g = mk(new THREE.BoxGeometry(1.6, 0.7, 0.36, 8, 1, 1).translate(0, 0.35, 0), x => Math.floor((x + 0.8) / 0.4) % 2 ? beyaz : kirmizi);
    const ust = mk(new THREE.BoxGeometry(1.55, 0.1, 0.24).translate(0, 0.75, 0), kirmizi);
    out.bariyer = merge([g, ust]).translate(0, -0.4, 0); }
  return out;
}
function esyaKur() {
  const B = K(); ESYA.kur = true; const geo = esyaGeo(), N = B.isTouch ? 40 : 70;
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.62, metalness: 0 });
  for (const k in ESYA_TUR) { const im = new THREE.InstancedMesh(geo[k], mat, N); im.count = 0; im.castShadow = true; im.receiveShadow = true; im.frustumCulled = false; B.scene.add(im); ESYA.im[k] = im; }
}
function hsh(i, j, k) { let h = (Math.imul(i, 374761393) + Math.imul(j, 668265263) + Math.imul(k, 1442695041)) | 0; h = Math.imul(h ^ h >>> 13, 1274126177); h ^= h >>> 16; return (h >>> 0) / 4294967296; }
// bir blok için eşya yerleri: kaldırımda, bina önlerinde; binaya/suya/parka girmez
function blokEsyalari(i, j) {
  const C = K().CITY, out = []; if (!C.nx) return out;
  if (C.isPark && C.isPark(i, j)) return out; if (C.isHwy && C.isHwy(i, j)) return out; if (C.isRamp && C.isRamp(i, j)) return out;
  const x0 = C.nx(i), z0 = C.nz(j), Bk = C.B, HW = C.HW;
  const ekle = (tur, x, z, yaw) => { if (C.waterAt && C.waterAt(x, z, -2)) return; for (const b of C.boxes) if (x > b.x0 - 0.6 && x < b.x1 + 0.6 && z > b.z0 - 0.6 && z < b.z1 + 0.6) return; out.push({ tur, x, z, yaw }); };
  // blok kenarları: kuzey/güney (x boyunca) ve batı/doğu (z boyunca)
  for (let s = 0; s < 4; s++) {
    const r = hsh(i, j, s * 31 + 7); if (r < 0.25) continue;
    const u = 14 + hsh(i, j, s * 31 + 8) * (Bk - 2 * HW - 28), off = HW + 2.6 + hsh(i, j, s + 90) * 0.5;
    const P = (along, side) => s === 0 ? [x0 + HW + along, z0 + side] : s === 1 ? [x0 + HW + along, z0 + Bk - side] : s === 2 ? [x0 + side, z0 + HW + along] : [x0 + Bk - side, z0 + HW + along];
    const yaw = s < 2 ? 0 : Math.PI / 2, kind = hsh(i, j, s * 31 + 9);
    if (kind < 0.3) { // çöp kutuları
      const [x, z] = P(u, off); ekle('cop', x, z, yaw + Math.PI / 2); const [x2, z2] = P(u + 0.9, off); ekle('cop', x2, z2, yaw + Math.PI / 2);
    } else if (kind < 0.55) { // yol çalışması: bariyer + koniler + varil
      const [x, z] = P(u, off - 0.4); ekle('bariyer', x, z, yaw);
      for (let k = 0; k < 4; k++) { const [cx, cz] = P(u - 2 + k * 1.3, HW + 1.0); ekle('koni', cx, cz, 0); }
      const [vx, vz] = P(u + 2.2, off - 0.2); ekle('varil', vx, vz, 0);
    } else if (kind < 0.8) { // dükkân önü: koliler ve sandık
      const [x, z] = P(u, off + 0.3); ekle('sandik', x, z, yaw + 0.2);
      const [kx, kz] = P(u + 1.0, off + 0.4); ekle('koli', kx, kz, yaw); const [kx2, kz2] = P(u + 1.1, off + 0.4); ekle('koli', kx2 + 0.02, kz2, yaw + 0.4); out[out.length - 1] && (out[out.length - 1].ust = 1);
    } else { // tek koni ve varil
      const [x, z] = P(u, HW + 1.1); ekle('koni', x, z, 0); const [vx, vz] = P(u + 1.5, HW + 1.3); ekle('varil', vx, vz, 0);
    }
  }
  return out;
}
function esyaYonet(dt) {
  const B = K(); if (!AYAR['eşya']) { for (const k in ESYA.im) ESYA.im[k].count = 0; return; }
  if (!ESYA.kur) esyaKur();
  ESYA.t -= dt; if (ESYA.t > 0) return; ESYA.t = 0.6;
  const C = B.CITY, vp = B.viewPos(); if (!C.nx) return;
  const I = Math.floor((vp.x - C.nx(0)) / C.B), J = Math.floor((vp.z - C.nz(0)) / C.B), R = 1;
  const ist = new Set();
  for (let i = I - R; i <= I + R; i++) for (let j = J - R; j <= J + R; j++) ist.add(i + ',' + j);
  // uzaklaşan blokların eşyalarını kaldır
  for (const [k, L] of ESYA.blok) if (!ist.has(k) && k !== 'ozel') { for (const D of L) { const n = GOVDELER.indexOf(D); if (n >= 0) GOVDELER.splice(n, 1); } ESYA.blok.delete(k); }
  for (const k of ist) if (!ESYA.blok.has(k)) {
    const [i, j] = k.split(',').map(Number), L = [];
    for (const e of blokEsyalari(i, j)) {
      const T = ESYA_TUR[e.tur]; const D = new Govde(Object.assign({ tur: 'esya' }, T)); D.esya = e.tur;
      D.q.setFromAxisAngle(AY, e.yaw); D.x.set(e.x, T.hy - T.co.y + (e.ust ? 0.4 : 0) + 0.002, e.z); D.uyuyor = true; L.push(D); GOVDELER.push(D);
    }
    ESYA.blok.set(k, L);
  }
}
// dışarıdan eşya koyma (görev barikatı, çekim): 'ozel' listesinde kalır, temizle() ile kaldırılır
function esyaKoy(tur, x, z, yaw = 0, y = 0) {
  const T = ESYA_TUR[tur]; if (!T) return null; if (!ESYA.kur) esyaKur();
  const D = new Govde(Object.assign({ tur: 'esya' }, T)); D.esya = tur; D.q.setFromAxisAngle(AY, yaw); D.x.set(x, y + T.hy - T.co.y + 0.002, z); D.uyuyor = true;
  let L = ESYA.blok.get('ozel'); if (!L) ESYA.blok.set('ozel', L = []); L.push(D); GOVDELER.push(D); return D;
}
function esyaTemizle() { const L = ESYA.blok.get('ozel'); if (!L) return; for (const D of L) { const n = GOVDELER.indexOf(D); if (n >= 0) GOVDELER.splice(n, 1); } ESYA.blok.delete('ozel'); }
const _m4 = new THREE.Matrix4(), _s1 = new V3(1, 1, 1);
function esyaCiz() {
  if (!ESYA.kur) return; const say = {}; for (const k in ESYA.im) say[k] = 0;
  for (const D of GOVDELER) { if (D.tur !== 'esya') continue; const im = ESYA.im[D.esya]; const n = say[D.esya]; if (n >= im.instanceMatrix.count) continue;
    _m4.compose(D.x, D.q, _s1); im.setMatrixAt(n, _m4); say[D.esya] = n + 1; }
  for (const k in ESYA.im) { const im = ESYA.im[k]; im.count = say[k]; im.instanceMatrix.needsUpdate = true; }
}

/* ============================================================================
   YAYA BEZ BEBEK (ragdoll): Verlet parçacıkları + uzunluk kısıtları
   0 kalça 1 boyun 2 baş | 3,4,5 omuz-dirsek-el (0) | 6,7,8 (1) | 9,10,11 kalça eklemi-diz-ayak (0) | 12,13,14 (1)
   ============================================================================ */
const BEZ = [];
const BEZ_KIS = [[0, 1], [1, 2], [3, 4], [4, 5], [6, 7], [7, 8], [9, 10], [10, 11], [12, 13], [13, 14],
  [0, 3], [0, 6], [1, 3], [1, 6], [3, 6], [0, 9], [0, 12], [9, 12], [1, 9], [1, 12], [3, 12], [6, 9], [2, 3], [2, 6]];
function yayaCarp(A, ev) {
  const B = K(); if (!B.PEDS) return;
  for (const p of B.PEDS) {
    if (p.st === 'off' || p.st === 'ragdoll' || p.st === 'down' || !p.g.visible) continue;
    const G0 = p.g.position; if (Math.abs(G0.x - A.x.x) > 4 || Math.abs(G0.z - A.x.z) > 4) continue;
    let vur = false;
    for (const y of [0.45, 1.0]) { _p.set(G0.x, G0.y + y, G0.z);
      _q1.copy(A.q).conjugate(); _a.copy(_p).sub(A.x).applyQuaternion(_q1).sub(A.co);
      if (Math.abs(_a.x) < A.h.x + 0.25 && Math.abs(_a.z) < A.h.z + 0.25 && Math.abs(_a.y) < A.h.y + 0.1) { vur = true; break; } }
    if (!vur) continue;
    _r1.copy(_p).sub(A.x); A.hizNokta(_r1, _b);
    const hiz = Math.hypot(_b.x, _b.z);
    if (hiz < 2.2) { _c.set(G0.x - A.x.x, 0, G0.z - A.x.z).normalize(); G0.addScaledVector(_c, 0.05); continue; }
    bezBaslat(p, _b.clone(), A);
    // momentum aktarımı: 75 kg'lık yaya arabayı biraz yavaşlatır
    const J = _c.copy(_b).multiplyScalar(-75 * 0.6); J.y = 0; A.itki(J, _r1);
    B.S.shake = Math.max(B.S.shake || 0, 0.35); if (B.sfx) B.sfx('thud');
  }
}
function bezBaslat(p, vCar, A) {
  const B = K(), G0 = p.g, R = G0.userData.rig; if (!R) { p.st = 'down'; return; }
  G0.updateMatrixWorld(true);
  const wp = o => o.getWorldPosition(new V3());
  const loc = (o, x, y, z) => o.localToWorld(new V3(x, y, z));
  const el = i => R.wrists ? wp(R.wrists[i]) : loc(R.fa[i], 0, R.fa[i].position.y * 0.95, 0);
  const ay = i => R.ankles ? wp(R.ankles[i]) : loc(R.sh[i], 0, R.sh[i].position.y, 0);
  const X = [wp(R.hips), wp(R.head), loc(R.head, 0, 0.2, 0),
    wp(R.ua[0]), wp(R.fa[0]), el(0), wp(R.ua[1]), wp(R.fa[1]), el(1),
    wp(R.th[0]), wp(R.sh[0]), ay(0), wp(R.th[1]), wp(R.sh[1]), ay(1)];
  const L = BEZ_KIS.map(([a, b]) => X[a].distanceTo(X[b]));
  // çarpma: bacaklar tamponla süpürülür, üst gövde geride kalır → kaputa devrilir
  const k = [0.85, 0.45, 0.35, 0.55, 0.6, 0.6, 0.55, 0.6, 0.6, 1.05, 1.15, 1.2, 1.05, 1.15, 1.2];
  const sp = vCar.length(), yuk = Math.min(4.5, 1 + sp * 0.18);
  const h = 1 / 120, O = X.map((x, i) => x.clone().addScaledVector(vCar, -k[i] * h).add(_a.set(0, -(i >= 9 ? yuk * 0.9 : i === 0 ? yuk * 0.6 : yuk * 0.2) * h, 0)).add(_b.set((Math.random() - 0.5) * 0.02, 0, (Math.random() - 0.5) * 0.02)));
  const bez = { p, G: G0, R, X, O, L, t: 0, uyku: 0, kaza: false, hiz: sp,
    gq0: G0.getWorldQuaternion(new QT()), gp0: G0.getWorldPosition(new V3()), t0: govdeCercevesi(X, new THREE.Matrix4()), segs: bezSeg(R), Y: G0.userData.yaya, X0: X[0].clone(), yer: new Uint8Array(15) };
  p.st = 'ragdoll'; p.acc = false; BEZ.push(bez);
  if (BEZ.length > 4) bezBirak(BEZ[0], true);
}
function bezSeg(R) {
  // her segment: eklem, uç noktanın eklem yerel uzayındaki yeri, hedef parçacıklar (kök, uç)
  const S = [], add = (o, end, a, b) => S.push({ o, end, a, b });
  add(R.spine, R.spine.worldToLocal(R.head.getWorldPosition(new V3())), 0, 1);
  add(R.head, new V3(0, 0.2, 0), 1, 2);
  for (let i = 0; i < 2; i++) {
    add(R.ua[i], R.fa[i].position.clone(), 3 + i * 3, 4 + i * 3);
    add(R.fa[i], R.wrists ? R.wrists[i].position.clone() : new V3(0, R.fa[i].position.y * 0.95, 0), 4 + i * 3, 5 + i * 3);
    add(R.th[i], R.sh[i].position.clone(), 9 + i * 3, 10 + i * 3);
    add(R.sh[i], R.ankles ? R.ankles[i].position.clone() : new V3(0, R.sh[i].position.y, 0), 10 + i * 3, 11 + i * 3);
  }
  return S;
}
function govdeCercevesi(X, m) { // kalça-boyun ekseni ve omuz çizgisinden ortonormal çerçeve
  _a.copy(X[1]).sub(X[0]).normalize(); _b.copy(X[6]).sub(X[3]); _b.addScaledVector(_a, -_b.dot(_a)).normalize(); _c.crossVectors(_a, _b);
  return m.makeBasis(_a, _b, _c);
}
function bezAdim(h) {
  const B = K(); if (!BEZ.length) return; const A = OY && OY.b, g = G * h * h;
  for (const z of BEZ) {
    if (z.uyku > 1.2) continue; z.t += h; const X = z.X, O = z.O;
    for (let i = 0; i < 15; i++) { const x = X[i], o = O[i]; const vx = (x.x - o.x) * 0.995, vy = (x.y - o.y) * 0.995, vz = (x.z - o.z) * 0.995; o.copy(x); x.x += vx; x.y += vy - g; x.z += vz; }
    for (let it = 0; it < 8; it++) {
      for (let c = 0; c < BEZ_KIS.length; c++) { const [a, b] = BEZ_KIS[c], pa = X[a], pb = X[b];
        _a.copy(pb).sub(pa); const d = _a.length() || 1e-6, f = (d - z.L[c]) / d * 0.5; pa.addScaledVector(_a, f); pb.addScaledVector(_a, -f); }
      // eklem sınırları: diz/dirsek tam katlanmasın, bacaklar iç içe geçmesin
      for (let i = 0; i < 2; i++) { bezMin(X[9 + i * 3], X[11 + i * 3], (z.L[6 + i * 2] + z.L[7 + i * 2]) * 0.62); bezMin(X[3 + i * 3], X[5 + i * 3], (z.L[2 + i * 2] + z.L[3 + i * 2]) * 0.4); }
      bezMin(X[10], X[13], 0.14); bezMin(X[11], X[14], 0.12); bezMin(X[2], X[0], z.L[0] + z.L[1] * 0.75);
      // zemin, binalar, araba (konum düzeltmesi; hız etkisi döngüden sonra bir kez)
      for (let i = 0; i < 15; i++) { const x = X[i], r = i === 2 ? 0.11 : 0.07;
        const gy = zemin(x.x, x.z, x.y + 0.3) + r;
        if (x.y < gy) { x.y = gy; z.yer[i] = 1; }
        if (it === 7) { const ks = kutularBul(x.x - 0.2, x.x + 0.2, x.z - 0.2, x.z + 0.2);
          for (const b of ks) { if (b.w || x.y > b.h || x.x <= b.x0 || x.x >= b.x1 || x.z <= b.z0 || x.z >= b.z1) continue;
            const p0 = x.x - b.x0, p1 = b.x1 - x.x, p2 = x.z - b.z0, p3 = b.z1 - x.z, m = Math.min(p0, p1, p2, p3);
            if (m === p0) x.x = b.x0; else if (m === p1) x.x = b.x1; else if (m === p2) x.z = b.z0; else x.z = b.z1; } }
        if (A && it >= 5) bezArabaTemas(x, O[i], A, r, h, it === 7);
      }
    }
    // yerdeki parçacıklar: Coulomb sürtünmesi (μ≈0.65) ve az sekme
    for (let i = 0; i < 15; i++) { if (!z.yer[i]) continue; z.yer[i] = 0; const x = X[i], o = O[i];
      const vx = x.x - o.x, vz = x.z - o.z, vh = Math.hypot(vx, vz), dv = 0.65 * G * h * h, k = vh > dv ? (vh - dv) / vh : 0;
      o.x = x.x - vx * k; o.z = x.z - vz * k; const vy = x.y - o.y; if (vy < 0) o.y = x.y + vy * 0.25; }
    let mx = 0; for (let i = 0; i < 15; i++) mx = Math.max(mx, X[i].distanceToSquared(O[i])); mx = Math.sqrt(mx) / h;
    if (mx < 0.18 && z.t > 0.8) z.uyku += h; else z.uyku = 0;
    if (!z.kaza && (z.uyku > 0.4 || z.t > 3.2)) { z.kaza = true; bezKaza(z); }
  }
}
function bezMin(a, b, d) { _a.copy(b).sub(a); const l = _a.length(); if (l >= d || l < 1e-6) return; const f = (l - d) / l * 0.5; a.addScaledVector(_a, f); b.addScaledVector(_a, -f); }
function bezArabaTemas(x, o, A, r, h, hizAl) {
  _q1.copy(A.q).conjugate(); _a.copy(x).sub(A.x).applyQuaternion(_q1).sub(A.co);
  const dx = A.h.x + r - Math.abs(_a.x), dy = A.h.y + r - Math.abs(_a.y), dz = A.h.z + r - Math.abs(_a.z);
  if (dx <= 0 || dy <= 0 || dz <= 0) return;
  if (dy <= dx && dy <= dz) _a.y = Math.sign(_a.y) * (A.h.y + r); else if (dx < dz) _a.x = Math.sign(_a.x) * (A.h.x + r); else _a.z = Math.sign(_a.z) * (A.h.z + r);
  _a.add(A.co).applyQuaternion(A.q).add(A.x);
  // yüzey sürtünmesi: parçacık arabanın o noktadaki hızını kısmen alır
  _r1.copy(_a).sub(A.x); A.hizNokta(_r1, _b);
  const vx = x.x - o.x, vy = x.y - o.y, vz = x.z - o.z; x.copy(_a); o.set(x.x - vx, x.y - vy, x.z - vz);
  if (hizAl) { _c.set(vx, vy, vz).multiplyScalar(1 / h); _c.lerp(_b, 0.5); o.copy(x).addScaledVector(_c, -h); }
}
const _M1 = new THREE.Matrix4(), _M2 = new THREE.Matrix4(), _qw = new QT(), _qp = new QT();
function bezPoz() {
  for (const z of BEZ.slice()) {
    const p = z.p;
    if (p.st !== 'ragdoll') { bezBirak(z, false); continue; } // oyun yayayı yeniden yerleştirdi
    if (z.uyku > 1.5 && z.pozlandi) continue;
    const G0 = z.G, X = z.X;
    // gövde: ilk çerçeveden şimdikine dönüş
    govdeCercevesi(X, _M1); _M2.copy(z.t0).transpose(); _M1.multiply(_M2); _qw.setFromRotationMatrix(_M1);
    _q2.copy(_qw).multiply(z.gq0); _a.copy(z.gp0).sub(z.X0).applyQuaternion(_qw).add(X[0]);
    const par = G0.parent; if (par) { par.updateMatrixWorld(); par.getWorldQuaternion(_qp); _qp.conjugate(); G0.quaternion.copy(_qp).multiply(_q2); G0.position.copy(par.worldToLocal(_a)); } else { G0.quaternion.copy(_q2); G0.position.copy(_a); }
    G0.updateMatrixWorld(true);
    // eklemler: her segmenti hedef yöne çevir (ebeveynden çocuğa)
    for (const s of z.segs) {
      const o = s.o; o.getWorldPosition(_a); _b.copy(s.end); o.localToWorld(_b); _b.sub(_a);
      _c.copy(X[s.b]).sub(_a); if (_b.lengthSq() < 1e-8 || _c.lengthSq() < 1e-8) continue;
      _q1.setFromUnitVectors(_b.normalize(), _c.normalize());
      o.getWorldQuaternion(_qw); _qw.premultiply(_q1); o.parent.getWorldQuaternion(_qp); _qp.conjugate(); o.quaternion.copy(_qp.multiply(_qw));
      o.updateMatrixWorld(true);
    }
    if (z.Y && z.Y.after) try { z.Y.after(0, null); } catch (_) {}
    if (z.Y) z.Y.F = 1e9; // yayalar.js boşta animasyonu bu kişiye dokunmasın
    z.pozlandi = true;
    // çok uzakta kaldıysa bırak
    const vp = K().viewPos(); if (Math.hypot(X[0].x - vp.x, X[0].z - vp.z) > 170) bezBirak(z, true);
  }
}
function bezKaza(z) {
  const B = K(), p = z.p;
  if (B.S.mode === 'serbest' && !B.S.menuDemo && B.accHit) { p.st = 'ragdoll'; try { B.accHit(p, { v: z.hiz }); } catch (e) { console.warn(e); } p.st = 'ragdoll'; }
  else if (B.pedPenalty) B.pedPenalty();
  if (!p.acc) setTimeout(() => { if (p.st === 'ragdoll' && !p.acc) bezBirak(z, true); }, 6000);
}
function bezBirak(z, yerlestir) {
  const B = K(), i = BEZ.indexOf(z); if (i >= 0) BEZ.splice(i, 1);
  if (z.Y) z.Y.F = 0;
  const p = z.p; for (const s of z.segs) s.o.rotation.set(0, 0, 0); z.G.rotation.set(0, z.G.rotation.y, 0);
  if (yerlestir && B.pedPlace) { p.acc = false; B.pedPlace(p); }
}

/* ============================================================================
   SES: motor sesi devirle (vites geçişleri duyulur), lastik ötmesi kaymayla
   Oyunun kendi ses zinciri (TT.AU) kullanılır; ayrı bir ses bağlamı açılmaz.
   ============================================================================ */
const SES = { kur: false };
function sesTick() {
  const T = window.TT, AU = T && T.AU, B = K(); if (!AU || !AU.ctx || !OY || !B.CAR || B.CAR.moto) return;
  const ctx = AU.ctx, t = ctx.currentTime, V = OY, S = B.S;
  const canli = !(B.SET && B.SET.mute) && !S.menuDemo && S.mode === 'serbest' && !(B.FOOT && B.FOOT.on) && (B.car.state === 'free' || B.car.state === 'freeAir');
  if (!SES.kur && AU.buf && AU.m) {
    SES.kur = true; const n = ctx.createBufferSource(); n.buffer = AU.buf; n.loop = true;
    const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 1700; bp.Q.value = 7;
    const o = ctx.createOscillator(); o.type = 'triangle'; o.frequency.value = 1050; const og = ctx.createGain(); og.gain.value = 0.25;
    const g = ctx.createGain(); g.gain.value = 0; n.connect(bp); bp.connect(g); o.connect(og); og.connect(g); g.connect(AU.m); n.start(); o.start();
    Object.assign(SES, { bp, o, g });
  }
  if (canli && AU.o1) { // V8: ateşleme frekansı = devir/60 × 4
    const f = Math.max(600, V.rpm) / 60 * 4, yuk = V.gaz;
    AU.o1.frequency.setTargetAtTime(f / 2, t, 0.03); AU.o2.frequency.setTargetAtTime(f, t, 0.03); AU.lp.frequency.setTargetAtTime(500 + yuk * 1800 + V.rpm * 0.12, t, 0.05);
  }
  if (SES.g) {
    let k = 0; for (const w of V.wh) if (w.temas) k = Math.max(k, w.rho);
    const sp = V.b.v.length(), hed = canli && sp > 3 ? clamp((k - 1.05) * 0.18, 0, 0.11) : 0;
    SES.g.gain.setTargetAtTime(hed, t, 0.05); SES.bp.frequency.setTargetAtTime(1400 + Math.min(900, sp * 12) + Math.sin(t * 23) * 60, t, 0.05); SES.o.frequency.setTargetAtTime(950 + Math.min(400, sp * 6), t, 0.08);
  }
}

/* ---------------- gösterge: vites ve devir (hız kutusunun içinde, küçük) ---------------- */
let VG = null, vgS = '';
function gosterge() {
  const B = K(); if (!VG) { const tv = document.getElementById('tV'); if (!tv || !tv.parentNode) return;
    VG = document.createElement('i'); VG.id = 'fzVit'; VG.style.cssText = 'display:block;font:600 11px/1.2 system-ui,sans-serif;font-style:normal;opacity:.75;letter-spacing:.04em;margin-top:2px;white-space:nowrap';
    tv.parentNode.appendChild(VG); }
  const on = OY && aktif() && B.CAR && !B.CAR.moto && !(B.FOOT && B.FOOT.on) && (B.car.state === 'free' || B.car.state === 'freeAir');
  const t = on ? (OY.vit < 0 ? 'R' : OY.vit) + ' · ' + (Math.round(OY.rpm / 100) / 10).toFixed(1).replace('.', ',') + 'k dev/dk' : '';
  if (t !== vgS) { vgS = t; VG.textContent = t; VG.style.display = t ? 'block' : 'none'; }
}

/* ============================================================================
   AYARLAR EKRANI: "Sürüş fiziği" bölümü (Ayarlar kartına eklenir)
   ============================================================================ */
let ayarEklendi = false;
function ayarArayuz() {
  if (ayarEklendi) return; const kart = document.querySelector('#settings .toggles'); if (!kart) return; ayarEklendi = true;
  const satir = (id, ad, alt) => { const l = document.createElement('label'); l.className = 'tg'; l.innerHTML = `<span>${ad}<small>${alt}</small></span><input type="checkbox">`; const i = l.querySelector('input'); i.checked = !!AYAR[id];
    i.addEventListener('change', () => { AYAR[id] = i.checked; ayarKaydet(); if (id === 'gercekci' && OY) OY.son.x = NaN; }); kart.appendChild(l); };
  satir('gercekci', 'Gerçekçi sürüş fiziği', 'Süspansiyon, lastik kayması, ağırlık aktarımı, vites, çarpışmada savrulma');
  satir('abs', 'ABS', 'Sert frende tekerlek kilitlenmez, direksiyon çalışır');
  satir('cekis', 'Çekiş kontrolü', 'Gaza yüklenince arka tekerler patinaj yapmaz (el freni ile kapanır)');
  satir('esc', 'Denge kontrolü (ESC)', 'Araç savrulmaya başlayınca tek tekere fren yapar');
  satir('yardim', 'Direksiyon yardımı', 'Kayarken tekerler kendiliğinden kayma yönüne döner (karşı direksiyon)');
  satir('eşya', 'Sokak eşyaları', 'Koni, varil, çöp kutusu, sandık: çarpınca savrulur');
}

/* ============================================================================
   DIŞA AÇILAN ARAYÜZ
   ============================================================================ */
const FIZIK = {
  get on() { return aktif(); },
  ayar: AYAR, ayarKaydet, arac, kare,
  govdeler: GOVDELER, bez: BEZ,
  durum() { if (!OY) return null; const V = OY; return { hiz: V.b.v.length() * 3.6, vites: V.vit, rpm: Math.round(V.rpm), tc: V.tc, del: V.del, teker: V.wh.map(w => ({ L: +w.L.toFixed(3), Fz: Math.round(w.Fz), kx: +w.kx.toFixed(3), ky: +w.ky.toFixed(3), om: +w.om.toFixed(1), abs: +w.abs.toFixed(2) })) }; },
  get arac_() { return OY; },
  esyaKoy, esyaTemizle,
  enkazTemizle() { for (const D of GOVDELER.filter(D => D.tur === 'trafik')) enkazBirak(D, true); },
  test: { Govde, MF, mfF, mfD, motorTork, aracKur, aracAdim, aracGiris, aracCikis, govdelerAdim, zemin, izgaraKur, IZ, esyaYonet, ESYA, BEZ, trafigiDinamikYap, direkTemaslari, DIREK },
};
window.FIZIK = FIZIK;
export default FIZIK;
