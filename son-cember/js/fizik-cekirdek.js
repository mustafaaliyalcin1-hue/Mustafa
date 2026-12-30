// SON CEMBER · fizik cekirdegi (saf JS; THREE ve DOM yok, Node'da da calisir). Yalnizca js/fizik.js ice aktarir.
// API aciklamasi js/fizik.js basinda. Burada: uzamsal izgara, isin (DDA + arazi yuruyusu), kapsul hareketi, sorgular.
// Butun sorgular bellek ayirmaz (modul duzeyi tipli diziler ve paylasilan sonuc nesneleri).

/* ---------- sabitler ---------- */
const HUCRE = 8;                      // izgara hucresi (m)
const YARI = 576;                     // izgara [-576,576]² (harita 1024 + pay); disaridaki nesne kenar hucreye yazilir
const IZ = (2 * YARI) / HUCRE;        // 144
const AR_ADIM = 2;                    // arazi onbellek araligi (m)
const AR_N = (2 * YARI) / AR_ADIM + 1;
const ARAZI_TAVAN = 280;              // bundan yuksekte arazi yok sayilir (isin erken cikar)
const SLOT_BIT = 1048576;             // id = slot + nesil * 2^20
export const BASAMAK = 0.4;           // yerdeyken otomatik cikilan yukseklik
const BASAMAK_HAVA = 0.2;             // havadayken kenara takilan ayagi yukari alan pay
const YAPIS = 0.42;                   // yerdeyken asagi yapisma (merdiven inisi, yokus asagi)
const DIK_NY = Math.cos(50 * Math.PI / 180);   // zemin normali bundan yatiksa: dik yamac (kayma)
const EPS = 1e-3;
const B_MERMI = 1, B_KAMERA = 2, B_HAYALET = 4, B_GORUS = 8;

// Kayan noktali gecici durum tek tipli dizide: modul duzeyi `let` sayilar her yazista bellek ayirir (V8 kutular).
const PX = 0, PY = 1, PZ = 2, VX = 3, VY = 4, VZ = 5, ZY = 6, EX = 7, EZ = 8, IT = 9, INX = 10, INY = 11, INZ = 12, IKAL = 13, GT = 14, GNX = 15, GNY = 16, GNZ = 17, GKAL = 18;
const W = new Float64Array(19);

/* ---------- carpistirici deposu (dizilerin yapisi) ---------- */
let kap = 2048, ust = 1;              // slot 0 kullanilmaz (id 0 = arazi)
let TUR = new Uint8Array(kap);        // 0 bos, 1 kutu, 2 silindir
let BAY = new Uint8Array(kap), MAL = new Uint16Array(kap);
let DAMGA = new Int32Array(kap), NESIL = new Float64Array(kap);
let X = new Float64Array(kap), Y = new Float64Array(kap), Z = new Float64Array(kap);       // merkez
let HX = new Float64Array(kap), HY = new Float64Array(kap), HZ = new Float64Array(kap);    // yari boy (silindirde HX=HZ=r)
let CS = new Float64Array(kap), SN = new Float64Array(kap), DONY = new Float64Array(kap);
let YMIN = new Float64Array(kap), YMAX = new Float64Array(kap);
let AX0 = new Float64Array(kap), AX1 = new Float64Array(kap), AZ0 = new Float64Array(kap), AZ1 = new Float64Array(kap);
const ETIKET = [undefined];
const bosSlot = [];
const hucreler = new Array(IZ * IZ).fill(null);
let sorgu = 1, kutuSay = 0, silSay = 0;

const malAd = ['beton', 'tugla', 'metal', 'ahsap', 'cam', 'toprak', 'cim', 'kum', 'kaya', 'asfalt', 'su', 'kumas', 'et'];
const malNo = new Map(malAd.map((a, i) => [a, i]));
function malzemeNo(ad) {
  if (typeof ad !== 'string' || !ad) return 0;
  let n = malNo.get(ad);
  if (n === undefined) { n = malAd.length; malAd.push(ad); malNo.set(ad, n); }
  return n;
}

function buyut() {
  const y = kap * 2;
  const k = (D, eski) => { const d = new D(y); d.set(eski); return d; };
  TUR = k(Uint8Array, TUR); BAY = k(Uint8Array, BAY); MAL = k(Uint16Array, MAL); DAMGA = k(Int32Array, DAMGA); NESIL = k(Float64Array, NESIL);
  X = k(Float64Array, X); Y = k(Float64Array, Y); Z = k(Float64Array, Z); HX = k(Float64Array, HX); HY = k(Float64Array, HY); HZ = k(Float64Array, HZ);
  CS = k(Float64Array, CS); SN = k(Float64Array, SN); DONY = k(Float64Array, DONY); YMIN = k(Float64Array, YMIN); YMAX = k(Float64Array, YMAX);
  AX0 = k(Float64Array, AX0); AX1 = k(Float64Array, AX1); AZ0 = k(Float64Array, AZ0); AZ1 = k(Float64Array, AZ1);
  kap = y;
}
function hi(v) { const i = Math.floor((v + YARI) / HUCRE); return i < 0 ? 0 : i >= IZ ? IZ - 1 : i; }
function slotAl() {
  if (bosSlot.length) return bosSlot.pop();
  if (ust >= kap) buyut();
  if (ust >= SLOT_BIT) return -1;
  return ust++;
}
function slotBul(id) {                  // gecerli id → slot, degilse 0
  if (!(id >= 1)) return 0;
  const k = id % SLOT_BIT;
  if (k < 1 || k >= ust || TUR[k] === 0 || NESIL[k] !== Math.floor(id / SLOT_BIT)) return 0;
  return k;
}
const kimlik = (k) => k + NESIL[k] * SLOT_BIT;

function sinirHesapla(k) {
  let ex, ez;
  if (TUR[k] === 1) { const c = Math.abs(CS[k]), s = Math.abs(SN[k]); ex = c * HX[k] + s * HZ[k]; ez = s * HX[k] + c * HZ[k]; }
  else { ex = HX[k]; ez = HX[k]; }
  AX0[k] = X[k] - ex; AX1[k] = X[k] + ex; AZ0[k] = Z[k] - ez; AZ1[k] = Z[k] + ez;
  YMIN[k] = Y[k] - HY[k]; YMAX[k] = Y[k] + HY[k];
}
function yerlestir(k) {
  const x0 = hi(AX0[k]), x1 = hi(AX1[k]), z0 = hi(AZ0[k]), z1 = hi(AZ1[k]);
  for (let iz = z0; iz <= z1; iz++) for (let ix = x0; ix <= x1; ix++) {
    const i = iz * IZ + ix;
    (hucreler[i] || (hucreler[i] = [])).push(k);
  }
}
function kaldir(k) {
  const x0 = hi(AX0[k]), x1 = hi(AX1[k]), z0 = hi(AZ0[k]), z1 = hi(AZ1[k]);
  for (let iz = z0; iz <= z1; iz++) for (let ix = x0; ix <= x1; ix++) {
    const h = hucreler[iz * IZ + ix];
    if (!h) continue;
    const j = h.indexOf(k);
    if (j >= 0) { h[j] = h[h.length - 1]; h.pop(); }
  }
}
const sayi = (v, vars) => (typeof v === 'number' && v === v && Math.abs(v) < 1e9 ? v : vars);
function bayrak(o, mal) {
  return (o.mermiGecer ? B_MERMI : 0) | (o.kameraGecer ? B_KAMERA : 0) | (o.hayalet ? B_HAYALET : 0)
    | ((o.gorusGecer === undefined ? mal === 'cam' : o.gorusGecer) ? B_GORUS : 0);
}

export function kutuEkle(o) {
  if (!o) return -1;
  const x = sayi(o.x, NaN), y = sayi(o.y, NaN), z = sayi(o.z, NaN);
  const gx = Math.abs(sayi(o.gx, NaN)), gy = Math.abs(sayi(o.gy, NaN)), gz = Math.abs(sayi(o.gz, NaN));
  if (!(x === x && y === y && z === z && gx === gx && gy === gy && gz === gz)) return -1;
  const k = slotAl();
  if (k < 0) return -1;
  const don = sayi(o.donY, 0), mal = o.malzeme || 'beton';
  TUR[k] = 1; X[k] = x; Y[k] = y; Z[k] = z;
  HX[k] = Math.max(0.005, gx / 2); HY[k] = Math.max(0.005, gy / 2); HZ[k] = Math.max(0.005, gz / 2);
  DONY[k] = don; CS[k] = Math.cos(don); SN[k] = Math.sin(don);
  MAL[k] = malzemeNo(mal); BAY[k] = bayrak(o, mal); ETIKET[k] = o.etiket; DAMGA[k] = 0;
  sinirHesapla(k); yerlestir(k); kutuSay++;
  return kimlik(k);
}
export function silindirEkle(o) {
  if (!o) return -1;
  const x = sayi(o.x, NaN), y = sayi(o.y, NaN), z = sayi(o.z, NaN), r = Math.abs(sayi(o.r, NaN)), h = Math.abs(sayi(o.h, NaN));
  if (!(x === x && y === y && z === z && r === r && h === h)) return -1;
  const k = slotAl();
  if (k < 0) return -1;
  const mal = o.malzeme || 'ahsap';
  TUR[k] = 2; X[k] = x; Z[k] = z; HY[k] = Math.max(0.005, h / 2); Y[k] = y + HY[k];
  HX[k] = HZ[k] = Math.max(0.005, r); DONY[k] = 0; CS[k] = 1; SN[k] = 0;
  MAL[k] = malzemeNo(mal); BAY[k] = bayrak(o, mal); ETIKET[k] = o.etiket; DAMGA[k] = 0;
  sinirHesapla(k); yerlestir(k); silSay++;
  return kimlik(k);
}
export function sil(id) {
  const k = slotBul(id);
  if (!k) return false;
  kaldir(k);
  if (TUR[k] === 1) kutuSay--; else silSay--;
  TUR[k] = 0; ETIKET[k] = undefined; NESIL[k]++; bosSlot.push(k);
  return true;
}
// Carpistiriciyi yerinden oynat (kapi, asansor, arac govdesi). Verilmeyen (undefined) alan degismez. Silindirde y TABAN.
export function tasi(id, x, y, z, donY) {
  const k = slotBul(id);
  if (!k) return false;
  kaldir(k);
  if (x === x && x !== undefined) X[k] = x;
  if (y === y && y !== undefined) Y[k] = TUR[k] === 2 ? y + HY[k] : y;
  if (z === z && z !== undefined) Z[k] = z;
  if (TUR[k] === 1 && donY === donY && donY !== undefined) { DONY[k] = donY; CS[k] = Math.cos(donY); SN[k] = Math.sin(donY); }
  sinirHesapla(k); yerlestir(k);
  return true;
}
export function temizle() {             // butun carpistiricilar (sinama icin; oyunda dunya bir kez kurulur)
  for (let i = 0; i < hucreler.length; i++) hucreler[i] = null;
  for (let k = 1; k < ust; k++) if (TUR[k]) { TUR[k] = 0; NESIL[k]++; ETIKET[k] = undefined; }
  bosSlot.length = 0;
  for (let k = ust - 1; k >= 1; k--) bosSlot.push(k);
  kutuSay = silSay = 0;
}
export function bilgi() {
  let dolu = 0, enCok = 0;
  for (let i = 0; i < hucreler.length; i++) { const h = hucreler[i]; if (h && h.length) { dolu++; if (h.length > enCok) enCok = h.length; } }
  return { kutu: kutuSay, silindir: silSay, hucre: HUCRE, doluHucre: dolu, hucredeEnCok: enCok };
}

/* ---------- arazi ---------- */
let araziFn = null, araziMalFn = null;
const onbellek = new Float32Array(AR_N * AR_N).fill(NaN);
// yFn(x,z)→y (yoksa y=0 duzlem), malFn(x,z)→malzeme adi. Onbellegi sifirlar.
export function araziAyarla(yFn, malFn) {
  araziFn = typeof yFn === 'function' ? yFn : null;
  araziMalFn = typeof malFn === 'function' ? malFn : null;
  onbellek.fill(NaN);
}
// Arazi degismis mi (ornek noktalarla); degistiyse onbellegi sifirlar.
export function araziDogrula() {
  if (!araziFn) return;
  for (let i = 0; i < 24; i++) {
    const ix = (i * 97 + 31) % AR_N, iz = (i * 211 + 57) % AR_N, v = onbellek[iz * AR_N + ix];
    if (v === v && Math.abs(v - AY(ix * AR_ADIM - YARI, iz * AR_ADIM - YARI)) > 1e-3) { onbellek.fill(NaN); return; }
  }
}
function AY(x, z) {                     // kesin arazi yuksekligi
  if (araziFn === null) return 0;
  const h = araziFn(x, z);
  return h === h && h !== undefined && h !== null ? +h : 0;
}
function onb(ix, iz) {
  const i = iz * AR_N + ix;
  let v = onbellek[i];
  if (v !== v) { v = AY(ix * AR_ADIM - YARI, iz * AR_ADIM - YARI); onbellek[i] = v; }
  return v;
}
function AYak(x, z) {                   // yaklasik (2 m izgaradan cift dogrusal); isin yuruyusu ve egim icin
  if (araziFn === null) return 0;
  const fx = (x + YARI) / AR_ADIM, fz = (z + YARI) / AR_ADIM;
  if (!(fx >= 0 && fz >= 0 && fx < AR_N - 1 && fz < AR_N - 1)) return AY(x, z);
  const ix = fx | 0, iz = fz | 0, u = fx - ix, w = fz - iz;
  const a = onb(ix, iz), b = onb(ix + 1, iz), c = onb(ix, iz + 1), d = onb(ix + 1, iz + 1);
  return (a + (b - a) * u) * (1 - w) + (c + (d - c) * u) * w;
}
function egimYak(x, z) { W[EX] = (AYak(x + 0.6, z) - AYak(x - 0.6, z)) / 1.2; W[EZ] = (AYak(x, z + 0.6) - AYak(x, z - 0.6)) / 1.2; }
function araziMal(x, z) {
  if (araziMalFn !== null) { const m = araziMalFn(x, z); if (typeof m === 'string' && m) return m; }
  return 'toprak';
}
export const araziY = AY;

// Isini arazide yurut: yaklasik izgarada adimla, gecisi kesin fonksiyonla ikiye bolerek incelt. → t ya da -1
function araziIsin(ox, oy, oz, dx, dy, dz, tmax) {
  if (araziFn === null) {               // y=0 duzlem
    if (oy < 0 || dy >= 0) return -1;
    const t = -oy / dy;
    return t <= tmax ? t : -1;
  }
  let f = oy - AY(ox, oz);
  if (f < 0) return -1;                 // cikis yer altinda: araziyi yok say
  let t = 0;
  for (let i = 0; i < 4000 && t < tmax; i++) {
    let adim = f * 0.5;
    if (adim < 0.75) adim = 0.75;
    const uz = t * 0.01; if (adim < uz) adim = uz;
    if (adim > 24) adim = 24;
    let t2 = t + adim;
    if (t2 > tmax) t2 = tmax;
    const y2 = oy + dy * t2;
    if (dy >= 0 && y2 > ARAZI_TAVAN) return -1;
    let f2 = y2 - AYak(ox + dx * t2, oz + dz * t2);
    if (f2 < 0.06) {                    // yaklasik izgarada gecis (ya da cok yakin): kesin fonksiyonla bak
      const fk = y2 - AY(ox + dx * t2, oz + dz * t2);
      if (fk < 0) {
        let a = t, b = t2;
        for (let j = 0; j < 14; j++) {
          const m = (a + b) * 0.5;
          if (oy + dy * m - AY(ox + dx * m, oz + dz * m) < 0) b = m; else a = m;
        }
        return a;
      }
      f2 = fk;
    }
    if (t2 >= tmax) return -1;
    t = t2; f = f2 > 0 ? f2 : 0;
  }
  return -1;
}

/* ---------- isin: carpistiricilar ---------- */
let iSlot = 0;                        // en iyi vurusun slotu (W[IT], W[IN*], W[IKAL] ile)

function isinKutu(k, ox, oy, oz, dx, dy, dz) {
  const c = CS[k], s = SN[k], rx = ox - X[k], rz = oz - Z[k];
  const lx = rx * c - rz * s, lz = rx * s + rz * c, ly = oy - Y[k];
  const ex = dx * c - dz * s, ez = dx * s + dz * c;
  let t0 = -Infinity, t1 = Infinity, eksen = 0, isaret = 0, a, b, h;
  h = HX[k];
  if (ex > 1e-12 || ex < -1e-12) {
    const inv = 1 / ex; a = (-h - lx) * inv; b = (h - lx) * inv;
    if (a > b) { const g = a; a = b; b = g; }
    if (a > t0) { t0 = a; eksen = 0; isaret = ex > 0 ? -1 : 1; }
    if (b < t1) t1 = b;
  } else if (lx < -h || lx > h) return false;
  h = HY[k];
  if (dy > 1e-12 || dy < -1e-12) {
    const inv = 1 / dy; a = (-h - ly) * inv; b = (h - ly) * inv;
    if (a > b) { const g = a; a = b; b = g; }
    if (a > t0) { t0 = a; eksen = 1; isaret = dy > 0 ? -1 : 1; }
    if (b < t1) t1 = b;
  } else if (ly < -h || ly > h) return false;
  h = HZ[k];
  if (ez > 1e-12 || ez < -1e-12) {
    const inv = 1 / ez; a = (-h - lz) * inv; b = (h - lz) * inv;
    if (a > b) { const g = a; a = b; b = g; }
    if (a > t0) { t0 = a; eksen = 2; isaret = ez > 0 ? -1 : 1; }
    if (b < t1) t1 = b;
  } else if (lz < -h || lz > h) return false;
  if (t0 > t1 || t0 < 0) return false;                // iska ya da cikis icinde (arka yuz sayilmaz)
  W[GT] = t0; W[GKAL] = t1 - t0;
  if (eksen === 1) { W[GNX] = 0; W[GNY] = isaret; W[GNZ] = 0; }
  else if (eksen === 0) { W[GNX] = c * isaret; W[GNY] = 0; W[GNZ] = -s * isaret; }
  else { W[GNX] = s * isaret; W[GNY] = 0; W[GNZ] = c * isaret; }
  return true;
}
function isinSilindir(k, ox, oy, oz, dx, dy, dz) {
  const rx = ox - X[k], rz = oz - Z[k], r = HX[k];
  const a = dx * dx + dz * dz, cc = rx * rx + rz * rz - r * r;
  let s0 = -Infinity, s1 = Infinity;
  if (a > 1e-12) {
    const b = rx * dx + rz * dz, disk = b * b - a * cc;
    if (disk < 0) return false;
    const kk = Math.sqrt(disk); s0 = (-b - kk) / a; s1 = (-b + kk) / a;
  } else if (cc > 0) return false;
  let y0 = -Infinity, y1 = Infinity;
  if (dy > 1e-12 || dy < -1e-12) {
    const inv = 1 / dy; y0 = (YMIN[k] - oy) * inv; y1 = (YMAX[k] - oy) * inv;
    if (y0 > y1) { const g = y0; y0 = y1; y1 = g; }
  } else if (oy < YMIN[k] || oy > YMAX[k]) return false;
  const t0 = s0 > y0 ? s0 : y0, t1 = s1 < y1 ? s1 : y1;
  if (t0 > t1 || t0 < 0) return false;
  W[GT] = t0; W[GKAL] = t1 - t0;
  if (s0 > y0) { W[GNX] = (rx + dx * t0) / r; W[GNY] = 0; W[GNZ] = (rz + dz * t0) / r; }
  else { W[GNX] = 0; W[GNY] = dy > 0 ? -1 : 1; W[GNZ] = 0; }
  return true;
}

// Izgara DDA. atla: bu bayraklardan birini tasiyan sayilmaz. herhangi: ilk vurusta don. → bool (sonuc: W[IT], iSlot, W[IN*], W[IKAL])
function isinHam(ox, oy, oz, dx, dy, dz, tmax, atla, herhangi, haric) {
  W[IT] = tmax; iSlot = 0;
  let t0 = 0, t1 = tmax;
  if (dx > 1e-12 || dx < -1e-12) {
    let a = (-YARI - ox) / dx, b = (YARI - ox) / dx;
    if (a > b) { const g = a; a = b; b = g; }
    if (a > t0) t0 = a; if (b < t1) t1 = b;
  } else if (ox < -YARI || ox > YARI) return false;
  if (dz > 1e-12 || dz < -1e-12) {
    let a = (-YARI - oz) / dz, b = (YARI - oz) / dz;
    if (a > b) { const g = a; a = b; b = g; }
    if (a > t0) t0 = a; if (b < t1) t1 = b;
  } else if (oz < -YARI || oz > YARI) return false;
  if (t0 > t1) return false;
  const no = ++sorgu;
  let cx = hi(ox + dx * t0), cz = hi(oz + dz * t0);
  const sx = dx > 0 ? 1 : -1, sz = dz > 0 ? 1 : -1;
  const adx = dx < 0 ? -dx : dx, adz = dz < 0 ? -dz : dz;
  const tdx = adx > 1e-12 ? HUCRE / adx : Infinity, tdz = adz > 1e-12 ? HUCRE / adz : Infinity;
  let tmx = adx > 1e-12 ? ((cx + (dx > 0 ? 1 : 0)) * HUCRE - YARI - ox) / dx : Infinity;
  let tmz = adz > 1e-12 ? ((cz + (dz > 0 ? 1 : 0)) * HUCRE - YARI - oz) / dz : Infinity;
  for (;;) {
    const h = hucreler[cz * IZ + cx];
    if (h !== null) {
      for (let j = 0, n = h.length; j < n; j++) {
        const k = h[j];
        if (DAMGA[k] === no) continue;
        DAMGA[k] = no;
        if ((BAY[k] & atla) !== 0 || k === haric) continue;
        if (TUR[k] === 1 ? isinKutu(k, ox, oy, oz, dx, dy, dz) : isinSilindir(k, ox, oy, oz, dx, dy, dz)) {
          if (W[GT] < W[IT]) {
            W[IT] = W[GT]; iSlot = k; W[INX] = W[GNX]; W[INY] = W[GNY]; W[INZ] = W[GNZ]; W[IKAL] = W[GKAL];
            if (herhangi) return true;
          }
        }
      }
    }
    const cik = tmx < tmz ? tmx : tmz;
    if (W[IT] <= cik || cik > t1) break;
    if (tmx < tmz) { cx += sx; tmx += tdx; if (cx < 0 || cx >= IZ) break; }
    else { cz += sz; tmz += tdz; if (cz < 0 || cz >= IZ) break; }
  }
  return iSlot !== 0;
}

/* ---------- isin: herkese acik ---------- */
const sonuc = { mesafe: 0, nokta: { x: 0, y: 0, z: 0 }, normal: { x: 0, y: 1, z: 0 }, malzeme: 'beton', id: 0, etiket: undefined, kalinlik: 0 };
// Sonuc nesnesindeki nokta/normal icin kullanilacak vektorler (fizik.js THREE.Vector3 verir).
export function sonucVektorleri(nokta, normal) { sonuc.nokta = nokta; sonuc.normal = normal; }

export function isin(o, d, max, sec) {
  let dx = d.x, dy = d.y, dz = d.z;
  const l2 = dx * dx + dy * dy + dz * dz;
  if (!(l2 > 1e-18)) return null;
  if (l2 > 1.0002 || l2 < 0.9998) { const l = 1 / Math.sqrt(l2); dx *= l; dy *= l; dz *= l; }
  const ox = o.x, oy = o.y, oz = o.z;
  if (!(ox === ox && oy === oy && oz === oz)) return null;
  const tmax = max > 0 ? max : 1000;
  let atla = B_MERMI, su = true, haric = 0;
  if (sec !== undefined && sec !== null) {
    if (sec.hepsi) atla = 0; else if (sec.kamera) atla = B_KAMERA;
    if (sec.su === false) su = false;
    if (sec.haric) haric = slotBul(sec.haric);
  }
  let en = tmax, tur = 0;                             // 1 carpistirici, 2 arazi, 3 su
  if (isinHam(ox, oy, oz, dx, dy, dz, tmax, atla, false, haric)) { en = W[IT]; tur = 1; }
  let tSu = -1;
  if (su && oy > 0 && dy < 0) { const t = -oy / dy; if (t < en) tSu = t; }
  const tA = araziIsin(ox, oy, oz, dx, dy, dz, tSu >= 0 ? tSu : en);
  if (tA >= 0 && tA < en) { en = tA; tur = 2; }
  else if (tSu >= 0 && AY(ox + dx * tSu, oz + dz * tSu) < -0.02) { en = tSu; tur = 3; }
  if (tur === 0) return null;
  const s = sonuc, p = s.nokta, n = s.normal;
  s.mesafe = en; p.x = ox + dx * en; p.y = oy + dy * en; p.z = oz + dz * en;
  if (tur === 1) {
    n.x = W[INX]; n.y = W[INY]; n.z = W[INZ]; s.malzeme = malAd[MAL[iSlot]]; s.id = kimlik(iSlot); s.etiket = ETIKET[iSlot]; s.kalinlik = W[IKAL];
  } else if (tur === 2) {
    const e = 0.4, gx = (AY(p.x + e, p.z) - AY(p.x - e, p.z)) / (2 * e), gz = (AY(p.x, p.z + e) - AY(p.x, p.z - e)) / (2 * e);
    const l = 1 / Math.sqrt(gx * gx + gz * gz + 1);
    n.x = -gx * l; n.y = l; n.z = -gz * l; s.malzeme = araziMal(p.x, p.z); s.id = 0; s.etiket = 'arazi'; s.kalinlik = Infinity;
  } else {
    p.y = 0; n.x = 0; n.y = 1; n.z = 0; s.malzeme = 'su'; s.id = 0; s.etiket = 'su'; s.kalinlik = Infinity;
  }
  return s;
}
// Sinama icin: izgarasiz kaba kuvvet (yalnizca carpistiricilar). → mesafe ya da -1
export function _kabaIsin(o, d, max) {
  let en = max, bulundu = false;
  for (let k = 1; k < ust; k++) {
    if (TUR[k] === 0 || (BAY[k] & B_MERMI)) continue;
    if ((TUR[k] === 1 ? isinKutu(k, o.x, o.y, o.z, d.x, d.y, d.z) : isinSilindir(k, o.x, o.y, o.z, d.x, d.y, d.z)) && W[GT] < en) { en = W[GT]; bulundu = true; }
  }
  return bulundu ? en : -1;
}
export function gorus(a, b) {
  let dx = b.x - a.x, dy = b.y - a.y, dz = b.z - a.z;
  const l = Math.sqrt(dx * dx + dy * dy + dz * dz);
  if (!(l > 0.05)) return true;
  dx /= l; dy /= l; dz /= l;
  const t = l - 0.03;
  if (isinHam(a.x, a.y, a.z, dx, dy, dz, t, B_MERMI | B_GORUS, true, 0)) return false;
  return araziIsin(a.x, a.y, a.z, dx, dy, dz, t) < 0;
}

/* ---------- ortusme yardimcilari ---------- */
// (x,z) merkezli rr yaricapli daire, carpistiricinin yatay izdusumuyle ortusuyor mu
function ortusme(k, x, z, rr) {
  const ddx = x - X[k], ddz = z - Z[k];
  if (TUR[k] === 1) {
    const c = CS[k], s = SN[k], ex = HX[k], ez = HZ[k];
    let lx = ddx * c - ddz * s, lz = ddx * s + ddz * c;
    lx = lx < -ex ? lx + ex : lx > ex ? lx - ex : 0;
    lz = lz < -ez ? lz + ez : lz > ez ? lz - ez : 0;
    return lx * lx + lz * lz <= rr * rr;
  }
  const R = HX[k] + rr;
  return ddx * ddx + ddz * ddz <= R * R;
}
const aday = new Int32Array(768);
let adayN = 0;
// Kutuya (x0..x1, z0..z1, y0..y1) degen carpistiricilari aday listesine topla (hayalet haric)
function topla(x0, x1, z0, z1, y0, y1) {
  adayN = 0;
  const no = ++sorgu;
  const cx0 = hi(x0), cx1 = hi(x1), cz0 = hi(z0), cz1 = hi(z1);
  for (let iz = cz0; iz <= cz1; iz++) for (let ix = cx0; ix <= cx1; ix++) {
    const h = hucreler[iz * IZ + ix];
    if (h === null) continue;
    for (let j = 0, n = h.length; j < n; j++) {
      const k = h[j];
      if (DAMGA[k] === no) continue;
      DAMGA[k] = no;
      if (AX1[k] < x0 || AX0[k] > x1 || AZ1[k] < z0 || AZ0[k] > z1 || YMAX[k] < y0 || YMIN[k] > y1) continue;
      if ((BAY[k] & B_HAYALET) !== 0) continue;
      if (adayN < 768) aday[adayN++] = k;
    }
  }
}

/* ---------- kapsul hareketi ---------- */
let hDuvar = false, zId = 0;

// Yatay cozum: govde [y+basamak, y+boy] araligina giren carpistiricilardan daireyi disari it, hizi yuzeye yatir.
// → false: cozulemedi (iki engel arasindaki aralik kapsulden dar); cagiran adimi geri alir.
function cozYatay(r, boy, basamak) {
  const alt = W[PY] + basamak + EPS, ustY = W[PY] + boy - 0.02, r2 = r * r;
  for (let tur = 0; tur < 10; tur++) {
    let itti = 0;
    for (let j = 0; j < adayN; j++) {
      const k = aday[j];
      if (YMAX[k] <= alt || YMIN[k] >= ustY) continue;
      const ddx = W[PX] - X[k], ddz = W[PZ] - Z[k];
      let wx, wz, it;
      if (TUR[k] === 1) {
        const c = CS[k], s = SN[k], ex = HX[k], ez = HZ[k];
        const lx = ddx * c - ddz * s, lz = ddx * s + ddz * c;
        let nx = lx < -ex ? lx + ex : lx > ex ? lx - ex : 0;
        let nz = lz < -ez ? lz + ez : lz > ez ? lz - ez : 0;
        const d2 = nx * nx + nz * nz;
        if (d2 >= r2) continue;
        if (d2 > 1e-12) { const dd = Math.sqrt(d2); nx /= dd; nz /= dd; it = r - dd; }
        else {                                        // merkez kutunun icinde: en yakin yuzden cik
          const ax = ex - (lx < 0 ? -lx : lx), az = ez - (lz < 0 ? -lz : lz);
          if (ax < az) { nx = lx >= 0 ? 1 : -1; nz = 0; it = ax + r; } else { nx = 0; nz = lz >= 0 ? 1 : -1; it = az + r; }
        }
        wx = nx * c + nz * s; wz = -nx * s + nz * c;
      } else {
        const R = HX[k] + r, d2 = ddx * ddx + ddz * ddz;
        if (d2 >= R * R) continue;
        if (d2 > 1e-12) { const dd = Math.sqrt(d2); wx = ddx / dd; wz = ddz / dd; it = R - dd; }
        else { wx = 1; wz = 0; it = R; }
      }
      W[PX] += wx * it; W[PZ] += wz * it;
      const vn = W[VX] * wx + W[VZ] * wz;
      if (vn < 0) { W[VX] -= wx * vn; W[VZ] -= wz * vn; }
      if (it > itti) itti = it;
      hDuvar = true;
    }
    if (itti < 2e-4) return true;
  }
  return false;                                       // yakinsamadi: dar kama (sigmayan aralik)
}
// Ayak altindaki en ust yuzey: arazi + ustu [.., y+basamak] araliginda olan carpistiricilar → W[ZY], zId (0 = arazi)
function zeminAra(r, basamak) {
  W[ZY] = AY(W[PX], W[PZ]); zId = 0;
  const tavan = W[PY] + basamak + EPS, rs = r - 0.02;
  for (let j = 0; j < adayN; j++) {
    const k = aday[j], t = YMAX[k];
    if (t > tavan || t <= W[ZY]) continue;
    if (ortusme(k, W[PX], W[PZ], rs)) { W[ZY] = t; zId = k; }
  }
}
// y yuksekligine cikinca govde bir seye carpar mi (basamak cikisi icin bas payi)
function govdeEngelli(y, r, boy) {
  const alt = y + BASAMAK + EPS, ustY = y + boy - 0.02, rr = r - 0.03;
  for (let j = 0; j < adayN; j++) {
    const k = aday[j];
    if (YMAX[k] <= alt || YMIN[k] >= ustY) continue;
    if (ortusme(k, W[PX], W[PZ], rr)) return true;
  }
  return false;
}

export function hareket(s, dt) {
  const p = s.pos, v = s.hiz;
  W[PX] = p.x; W[PY] = p.y; W[PZ] = p.z; W[VX] = v.x; W[VY] = v.y; W[VZ] = v.z;
  if (!(dt > 0) || !(W[PX] === W[PX] && W[PY] === W[PY] && W[PZ] === W[PZ])) return !!s.yerde;
  if (!(W[VX] === W[VX] && W[VY] === W[VY] && W[VZ] === W[VZ])) { W[VX] = 0; W[VY] = 0; W[VZ] = 0; }
  if (dt > 0.1) dt = 0.1;
  let g = s.g;
  if (g === undefined || g === null) g = s.g = {};
  let f = g.fizik;
  if (f === undefined) f = g.fizik = { duvar: false, tavan: false, dik: false, inisHizi: 0, basamak: 0, zeminId: 0, kayma: 0 };
  const r = s.yaricap > 0 ? s.yaricap : 0.35, boy = s.boy > 0 ? s.boy : 1.8;
  let yerde = !!s.yerde, tavan = false, dik = false, inis = 0, basamak = 0, zemId = 0;
  hDuvar = false;
  const yol = (Math.sqrt(W[VX] * W[VX] + W[VZ] * W[VZ]) + f.kayma) * dt, dusey = (W[VY] < 0 ? -W[VY] : W[VY]) * dt;
  let n = Math.ceil(yol / (r * 0.45)), nd = Math.ceil(dusey);
  if (nd > n) n = nd;
  if (n < 1) n = 1; else if (n > 16) n = 16;
  const h = dt / n, pay = r + yol + 0.4;
  topla(W[PX] - pay, W[PX] + pay, W[PZ] - pay, W[PZ] + pay, W[PY] - dusey - 1.2, W[PY] + boy + dusey + 0.6);

  for (let i = 0; i < n; i++) {
    const bx = W[PX], bz = W[PZ];
    let hx = bx + W[VX] * h, hz = bz + W[VZ] * h;
    let bas = yerde ? BASAMAK : BASAMAK_HAVA;
    let yamacDik = false;
    // asama 0: olagan · 1: basamagi duvar say · 2: yatay adimi geri al (yukselince basa yer yok)
    for (let asama = 0; asama < 3; asama++) {
      W[PX] = hx; W[PZ] = hz;
      if (adayN > 0 && !cozYatay(r, boy, bas) && asama < 2) { asama = 1; hx = bx; hz = bz; W[VX] = 0; W[VZ] = 0; continue; }
      // dik yamaca dogru yurume: yokus yukari bileseni at (yamac duvar gibi davranir)
      yamacDik = false;
      if (araziFn !== null) {
        egimYak(W[PX], W[PZ]);
        const g2 = W[EX] * W[EX] + W[EZ] * W[EZ];
        if (g2 > 1.42) {                                // 1/sqrt(1+g2) < cos50
          yamacDik = true;
          if (AY(W[PX], W[PZ]) > W[PY] + EPS) {
            const gl = Math.sqrt(g2), ux = W[EX] / gl, uz = W[EZ] / gl;
            const bil = (W[PX] - bx) * ux + (W[PZ] - bz) * uz;
            if (bil > 0) {
              W[PX] -= ux * bil; W[PZ] -= uz * bil;
              const vb = W[VX] * ux + W[VZ] * uz;
              if (vb > 0) { W[VX] -= ux * vb; W[VZ] -= uz * vb; }
              if (adayN > 0) cozYatay(r, boy, bas);
              egimYak(W[PX], W[PZ]);
              yamacDik = W[EX] * W[EX] + W[EZ] * W[EZ] > 1.42;
            }
          }
        }
      }
      zeminAra(r, bas);
      // zemin bizi yukseltecek (basamak ya da yokus): ustte govdeye yer var mi
      if (asama < 2 && adayN > 0 && W[ZY] > W[PY] && govdeEngelli(W[ZY], r, boy)) {
        if (asama === 0 && zId !== 0) { bas = 0.02; continue; }
        asama = 1; hx = bx; hz = bz; W[VX] = 0; W[VZ] = 0; hDuvar = true; continue;
      }
      break;
    }
    const yeniY = W[PY] + W[VY] * h;
    if (yeniY <= W[ZY] + 1e-4 || (yerde && W[VY] <= 0 && yeniY - W[ZY] <= YAPIS)) {
      if (zId !== 0 && W[ZY] > W[PY] + 0.02) basamak += W[ZY] - W[PY];
      W[PY] = W[ZY]; zemId = zId;
      if (zId === 0 && yamacDik) {
        // dik yamac: durulmaz. Kendi kayma hizimizla yokus asagi tasiriz (cagiran yatay hizi her kare yeniden yazsa da kayar).
        const g2 = W[EX] * W[EX] + W[EZ] * W[EZ], gl = Math.sqrt(g2), l = 1 / Math.sqrt(g2 + 1), sinT = gl * l;
        const ux = W[EX] / gl, uz = W[EZ] / gl;
        let kay = f.kayma + 16 * sinT * h;
        if (kay > 15) kay = 15;
        f.kayma = kay;
        const vb = W[VX] * ux + W[VZ] * uz;
        if (vb > 0) { W[VX] -= ux * vb; W[VZ] -= uz * vb; }
        W[PX] -= ux * kay * l * h; W[PZ] -= uz * kay * l * h;
        if (adayN > 0) cozYatay(r, boy, BASAMAK_HAVA);
        const a = AY(W[PX], W[PZ]);
        if (a > W[PY] || W[PY] - a < 0.6) W[PY] = a;
        W[VY] = -kay * sinT;
        yerde = false; dik = true;
      } else {
        if (!yerde && W[VY] < inis) inis = W[VY];
        yerde = true; dik = false;
        if (W[VY] < 0) W[VY] = 0;
      }
    } else {
      const eskiBas = W[PY] + boy;
      W[PY] = yeniY; yerde = false; dik = false;
      if (W[VY] > 0 && adayN > 0) {                       // tavan
        const yeniBas = W[PY] + boy, rr = r - 0.03;
        let enAlt = Infinity;
        for (let j = 0; j < adayN; j++) {
          const k = aday[j], a = YMIN[k];
          if (a < eskiBas - 0.02 || a >= yeniBas || a >= enAlt) continue;
          if (ortusme(k, W[PX], W[PZ], rr)) enAlt = a;
        }
        if (enAlt < Infinity) { W[PY] = enAlt - boy; W[VY] = 0; tavan = true; if (W[PY] < W[ZY]) W[PY] = W[ZY]; }
      }
    }
  }
  p.x = W[PX]; p.y = W[PY]; p.z = W[PZ]; v.x = W[VX]; v.y = W[VY]; v.z = W[VZ];
  s.yerde = yerde;
  if (yerde) s.zeminMalzeme = zemId !== 0 ? malAd[MAL[zemId]] : araziMal(W[PX], W[PZ]);
  if (!dik) f.kayma = 0;
  f.duvar = hDuvar; f.tavan = tavan; f.dik = dik; f.inisHizi = inis; f.basamak = basamak; f.zeminId = yerde && zemId !== 0 ? kimlik(zemId) : 0;
  return yerde;
}

/* ---------- sorgular ---------- */
const zeminSonuc = { y: 0, malzeme: 'toprak', id: 0 };
export function zemin(x, z, yUst) {
  const tavan = (yUst === undefined || yUst !== yUst ? 1e3 : yUst) + EPS;
  let y = AY(x, z), id = 0;
  const h = hucreler[hi(z) * IZ + hi(x)];
  if (h !== null) {
    for (let j = 0, n = h.length; j < n; j++) {
      const k = h[j], t = YMAX[k];
      if (t > tavan || t <= y || (BAY[k] & B_HAYALET) !== 0) continue;
      if (x < AX0[k] || x > AX1[k] || z < AZ0[k] || z > AZ1[k]) continue;
      if (ortusme(k, x, z, 0)) { y = t; id = k; }
    }
  }
  zeminSonuc.y = y; zeminSonuc.id = id ? kimlik(id) : 0;
  zeminSonuc.malzeme = id ? malAd[MAL[id]] : araziMal(x, z);
  return zeminSonuc;
}
export function bosMu(x, y, z, r, boy) {
  r = r > 0 ? r : 0.35; boy = boy > 0 ? boy : 1.8;
  if (AY(x, z) > y + 0.3) return false;
  topla(x - r, x + r, z - r, z + r, y, y + boy);
  const alt = y + 0.02, ustY = y + boy - 0.02, rr = r - 0.01;
  for (let j = 0; j < adayN; j++) {
    const k = aday[j];
    if (YMAX[k] <= alt || YMIN[k] >= ustY) continue;
    if (ortusme(k, x, z, rr)) return false;
  }
  return true;
}
const yakinHavuz = [], yakinDizi = [];
export function yakin(x, z, r, hedef) {
  const dizi = hedef || yakinDizi;
  dizi.length = 0;
  const no = ++sorgu, cx0 = hi(x - r), cx1 = hi(x + r), cz0 = hi(z - r), cz1 = hi(z + r);
  let adet = 0;
  for (let iz = cz0; iz <= cz1; iz++) for (let ix = cx0; ix <= cx1; ix++) {
    const h = hucreler[iz * IZ + ix];
    if (h === null) continue;
    for (let j = 0, n = h.length; j < n; j++) {
      const k = h[j];
      if (DAMGA[k] === no) continue;
      DAMGA[k] = no;
      if (!ortusme(k, x, z, r)) continue;
      let o = yakinHavuz[adet];
      if (o === undefined) o = yakinHavuz[adet] = { id: 0, tur: 'kutu', x: 0, y: 0, z: 0, gx: 0, gy: 0, gz: 0, donY: 0, r: 0, malzeme: '', etiket: undefined, mermiGecer: false };
      adet++;
      o.id = kimlik(k); o.tur = TUR[k] === 1 ? 'kutu' : 'silindir'; o.x = X[k]; o.y = Y[k]; o.z = Z[k];
      o.gx = HX[k] * 2; o.gy = HY[k] * 2; o.gz = HZ[k] * 2; o.donY = DONY[k]; o.r = TUR[k] === 2 ? HX[k] : 0;
      o.malzeme = malAd[MAL[k]]; o.etiket = ETIKET[k]; o.mermiGecer = (BAY[k] & B_MERMI) !== 0;
      dizi.push(o);
    }
  }
  return dizi;
}
// Yurume hatti (x1,z1)→(x2,z2) kapali mi: govde yuksekligindeki (y+0.45 .. y+1.7) carpistiricilar, 0.3 m payla.
// y verilmezse ya da baslangictaki araziye yakinsa (±0.6) hat araziyi izler; degilse (ust kat) y sabit kalir.
export function engel(x1, z1, x2, z2, y) {
  const PAY = 0.3;
  const a1 = AY(x1, z1);
  const araziIzle = y === undefined || y !== y || Math.abs(y - a1) < 0.6;
  if (araziIzle) y = a1;
  const dx = x2 - x1, dz = z2 - z1, l2 = dx * dx + dz * dz;
  const no = ++sorgu;
  const cx0 = hi(Math.min(x1, x2) - PAY), cx1 = hi(Math.max(x1, x2) + PAY), cz0 = hi(Math.min(z1, z2) - PAY), cz1 = hi(Math.max(z1, z2) + PAY);
  for (let iz = cz0; iz <= cz1; iz++) for (let ix = cx0; ix <= cx1; ix++) {
    const h = hucreler[iz * IZ + ix];
    if (h === null) continue;
    for (let j = 0, n = h.length; j < n; j++) {
      const k = h[j];
      if (DAMGA[k] === no) continue;
      DAMGA[k] = no;
      if ((BAY[k] & B_HAYALET) !== 0) continue;
      // hattin kutu uzayindaki dilim sinamasi (yari boy + pay)
      const c = CS[k], s = SN[k], rx = x1 - X[k], rz = z1 - Z[k];
      const lx = rx * c - rz * s, lz = rx * s + rz * c, ex = dx * c - dz * s, ez = dx * s + dz * c;
      const bx = HX[k] + PAY, bz = HZ[k] + PAY;
      let t0 = 0, t1 = 1;
      if (ex > 1e-9 || ex < -1e-9) {
        let a = (-bx - lx) / ex, b = (bx - lx) / ex;
        if (a > b) { const g = a; a = b; b = g; }
        if (a > t0) t0 = a; if (b < t1) t1 = b;
      } else if (lx < -bx || lx > bx) continue;
      if (ez > 1e-9 || ez < -1e-9) {
        let a = (-bz - lz) / ez, b = (bz - lz) / ez;
        if (a > b) { const g = a; a = b; b = g; }
        if (a > t0) t0 = a; if (b < t1) t1 = b;
      } else if (lz < -bz || lz > bz) continue;
      if (t0 > t1) continue;
      let taban = y;
      if (araziIzle && l2 > 0) { const tm = (t0 + t1) * 0.5; taban = AY(x1 + dx * tm, z1 + dz * tm); }
      if (YMAX[k] <= taban + 0.45 || YMIN[k] >= taban + 1.7) continue;
      return true;
    }
  }
  return false;
}

/* ---------- delme ---------- */
// malzeme → [anma carpani (tipik kalinlik), merminin tamamen durdugu kalinlik (m)]
const DELME = {
  ahsap: [0.6, 0.6], cam: [0.9, 0.5], kumas: [0.9, 1.2], metal: [0.35, 0.14], tugla: [0.3, 0.42], beton: [0.15, 0.32], et: [0.7, 0.9],
  toprak: [0, 0], cim: [0, 0], kum: [0, 0], kaya: [0, 0], asfalt: [0, 0], su: [0, 0],
};
// delme(malzeme) → anma carpani 0..1 (0 = gecmez). delme(malzeme, kalinlik) → o kalinlik icin carpan (isin sonucundaki `kalinlik`).
export function delme(malzeme, kalinlik) {
  const d = DELME[malzeme];
  if (d === undefined) return 0;
  if (kalinlik === undefined || kalinlik !== kalinlik) return d[0];
  if (d[1] <= 0 || kalinlik >= d[1]) return 0;
  const c = 1 - kalinlik / d[1];
  return c > 0.97 ? 0.97 : c;
}
export const malzemeler = malAd;
