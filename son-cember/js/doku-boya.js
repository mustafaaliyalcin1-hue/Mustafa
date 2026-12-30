// SON CEMBER · doku-boya: her doku icin piksel basina boya islevi (yalniz doku.js ice aktarir).
// boya(x, y, u, v, o): x,y piksel (tam), u,v 0..1 (v yukari). o'ya yazar: r,g,b (sRGB 0..255), a (0..1), h yukseklik 0..1, p puruz 0..1, m metal 0..1.
// Dosenebilirlik kurali: alanlar yalniz TAM katsayili (a*x + b*y) orneklenir; izgaralar tam sayida hucre; u/v farklari sarilir.
let N = 512, M = 511, S = 9, K, K2, O, O2, I, B, Y, Y2;
export function alanBagla(a) { N = a.N; M = a.M; S = a.S; K = a.K; K2 = a.K2; O = a.O; O2 = a.O2; I = a.I; B = a.B; Y = a.Y; Y2 = a.Y2; }

const TAU = Math.PI * 2, PI = Math.PI;
const q = (F, x, y) => F[((y & M) << S) | (x & M)];                       // alan ornegi (sarmali)
const sm = (a, b, x) => { x = (x - a) / (b - a); x = x < 0 ? 0 : x > 1 ? 1 : x; return x * x * (3 - 2 * x); };
const kar = (a, b, t) => a + (b - a) * t;
const kes = (x) => x - Math.floor(x);
const sar = (d) => d - Math.round(d);                                     // 0..1 farkini −.5..+.5'e sar
const kr = (ix, iy, t) => {                                               // hucre karmasi → 0..1
  let h = (Math.imul(ix, 374761393) + Math.imul(iy, 668265263) + Math.imul(t, 974711)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};
// ince cizgi: bir alanin 0.5 es yukselti egrisi (catlak, cizik). gen = yari genislik (alan biriminde)
const cizgi = (n, gen) => { const d = n - 0.5; return 1 - sm(gen * 0.35, gen, d < 0 ? -d : d); };
// catlak: yumusak alanin es yukselti egrisi + ince titreme; f = 0|1 (hangi alan), ox/oy kaydirma, es = egri duzeyi. Maske ile parcalanir.
const catlak = (f, x, y, ox, oy, es, gen) => {
  const d = q(f ? Y2 : Y, x + ox, y + oy) + (q(O, x + oy, y + ox) - 0.5) * 0.035 + (q(I, x + ox, y + oy) - 0.5) * 0.012 - es;
  return 1 - sm(gen * 0.3, gen, d < 0 ? -d : d);
};

/* ---------- beton: dokme beton, kalip izi, gozenek, catlak, su akintisi ---------- */
function beton(x, y, u, v, o) {
  const k = q(K, x, y), k2 = q(K2, x + 90, y + 40), ort = q(O, x, y), inc = q(I, x, y), tane = q(B, x, y);
  let ton = 140 + (k - 0.5) * 30 + (ort - 0.5) * 26 + (inc - 0.5) * 16 + (tane - 0.5) * 12;
  const gz = q(I, x * 3 + 17, y * 3 + 5), goz = gz > 0.72 ? sm(0.72, 0.80, gz) * sm(0.35, 0.6, q(O2, x * 2, y * 2)) : 0;
  const m1 = sm(0.4, 0.6, q(K2, x + 70, y + 130)), m2 = sm(0.5, 0.7, k) * 0.7;
  const cat = Math.min(1, (m1 > 0 ? catlak(0, x, y, 0, 0, 0.5, 0.006) * m1 : 0) + (m2 > 0 ? catlak(1, x, y, 31, 77, 0.42, 0.004) * m2 : 0));
  const am = sm(0.35, 0.7, q(K, x + 200, y + 90)), ak = am > 0 ? sm(0.55, 0.9, q(O, x * 5 + 91, y + 33)) * am : 0;
  // kalip levhasi derzi (2 m'de bir) ve baglanti delikleri
  const dv = Math.abs(sar(v)), du = Math.abs(sar(u));
  const derz = (1 - sm(0.0015, 0.005, dv)) * 0.7 + (1 - sm(0.0015, 0.004, du)) * 0.5;
  const ex = u - 0.25 - Math.round((u - 0.25) * 2) / 2, ey = v - 0.25 - Math.round((v - 0.25) * 2) / 2, e2 = ex * ex + ey * ey;
  const delik = e2 < 0.000121 ? 1 - sm(0.006, 0.011, Math.sqrt(e2)) : 0;
  const yosun = k2 > 0.66 ? sm(0.66, 0.9, k2) * sm(0.4, 0.7, ort) * 0.3 : 0;
  ton -= goz * 40 + cat * 62 + ak * 26 + derz * 22 + delik * 55;
  o.r = ton - yosun * 14; o.g = ton * 0.99 + yosun * 2; o.b = ton * 0.955 - yosun * 20;
  o.h = 0.55 + (ort - 0.5) * 0.22 + (inc - 0.5) * 0.14 + (tane - 0.5) * 0.05 - goz * 0.3 - cat * 0.45 - derz * 0.18 - delik * 0.4;
  o.p = 0.9 + (inc - 0.5) * 0.12 - ak * 0.12;
}

/* ---------- sivali: boyali siva, dokulmus yerler, kilcal catlak, nem ---------- */
function sivali(x, y, u, v, o) {
  const k = q(K, x + 40, y + 300), k2 = q(K2, x, y), ort = q(O, x + 11, y + 60), inc = q(I, x * 2, y * 2), tane = q(B, x, y);
  const mala = q(O2, x + y, y * 3 + 9);                                     // mala izi
  const dok = sm(0.705, 0.725, k * 0.72 + ort * 0.28);                      // dokulen siva
  const kenar = sm(0.67, 0.705, k * 0.72 + ort * 0.28) * (1 - dok);
  const m1 = sm(0.35, 0.55, q(K2, x + 222, y + 99)), m2 = sm(0.5, 0.7, k) * 0.8;
  const cat = Math.min(1, (m1 > 0 ? catlak(1, x, y, 150, 20, 0.5, 0.005) * m1 : 0) + (m2 > 0 ? catlak(0, x, y, 200, 260, 0.6, 0.004) * m2 : 0));
  const nem = sm(0.55, 0.9, 1 - k2) * 0.55, ak = sm(0.6, 0.92, q(O, x * 6 + 5, y + 71)) * sm(0.3, 0.7, q(K, x + 99, y));
  let ton = 196 + (k2 - 0.5) * 22 + (mala - 0.5) * 12 + (inc - 0.5) * 12 + (tane - 0.5) * 6 - cat * 70 - kenar * 18 - ak * 22;
  let r = ton, g = ton * 0.985, b = ton * 0.94;
  r -= nem * 24; g -= nem * 21; b -= nem * 24;
  if (dok > 0) {                                                            // alttaki kaba siva / harc
    const a = 138 + (inc - 0.5) * 50 + (tane - 0.5) * 30 + (ort - 0.5) * 20;
    r = kar(r, a, dok); g = kar(g, a * 0.97, dok); b = kar(b, a * 0.9, dok);
  }
  o.r = r; o.g = g; o.b = b;
  o.h = 0.6 + (mala - 0.5) * 0.12 + (inc - 0.5) * 0.1 - cat * 0.3 - dok * (0.22 + (inc - 0.5) * 0.25) + kenar * 0.04;
  o.p = 0.86 + dok * 0.1 + (inc - 0.5) * 0.08;
}

/* ---------- tugla: 8×20 orgu (1.6 m), harc derzi, tugla basina ton, yanik/acik tuglalar, tuz kusmasi ---------- */
function tugla(x, y, u, v, o) {
  const inc = q(I, x, y), ort = q(O, x, y), tane = q(B, x, y);
  const fy = v * 20 + (q(O, x + 300, y) - 0.5) * 0.1, sat = Math.floor(fy), ty = fy - sat, sm20 = ((sat % 20) + 20) % 20;
  const fx = u * 8 + (sm20 & 1) * 0.5 + (q(O2, x, y + 44) - 0.5) * 0.04, sut = Math.floor(fx), tx = fx - sut, sm8 = ((sut % 8) + 8) % 8;
  const r1 = kr(sm8, sm20, 1), r2 = kr(sm8, sm20, 2), r3 = kr(sm8, sm20, 3);
  // kenara uzaklik (mm): tugla 200×80 mm
  const e = Math.min(Math.min(tx, 1 - tx) * 200, Math.min(ty, 1 - ty) * 80) + (inc - 0.5) * 5 + (q(I, x * 2 + 9, y * 2) - 0.5) * 2;
  const yuz = sm(5, 8.5, e);                                               // 1 = tugla yuzu, 0 = derz
  // tugla rengi
  let r = kar(150, 124, r1), g = kar(84, 66, r1), b = kar(64, 54, r1);
  if (r2 > 0.86) { r *= 0.62; g *= 0.66; b *= 0.74; } else if (r2 < 0.1) { r = r * 1.1 + 10; g = g * 1.14 + 10; b = b * 1.1 + 6; }
  const yuzG = (q(I, x * 2 + sm8 * 37, y * 2 + sm20 * 91) - 0.5), leke = (ort - 0.5);
  const par = 1 + yuzG * 0.3 + leke * 0.22 + (tane - 0.5) * 0.1 + (r3 - 0.5) * 0.16;
  r *= par; g *= par; b *= par;
  const kp = q(I, x * 2 + 50, y * 2 + 13), kop = kp > 0.78 ? sm(0.78, 0.86, kp) * sm(0.5, 0.7, q(O2, x * 2, y * 2)) : 0;     // kopuk/oyuk
  r -= kop * 30; g -= kop * 18; b -= kop * 12;
  // harc
  const hn = (q(I, x * 3, y * 3 + 7) - 0.5), ht = 146 + hn * 44 + (tane - 0.5) * 22 + (q(K, x, y) - 0.5) * 20;
  r = kar(ht, r, yuz); g = kar(ht * 0.97, g, yuz); b = kar(ht * 0.9, b, yuz);
  // kir (koyu) ve tuz kusmasi (beyaz)
  const kir = sm(0.45, 0.85, q(K, x + 61, y + 200)) * 0.16 + sm(0.5, 0.9, q(O, x * 4 + 3, y + 9)) * 0.1, tuz = sm(0.62, 0.8, q(K2, x, y + 15)) * sm(0.3, 0.6, inc) * 0.42 * yuz;
  r *= 1 - kir; g *= 1 - kir; b *= 1 - kir * 0.9;
  r = kar(r, 196, tuz); g = kar(g, 190, tuz); b = kar(b, 178, tuz);
  o.r = r; o.g = g; o.b = b;
  o.h = kar(0.3 + hn * 0.12, 0.72 + (r3 - 0.5) * 0.14 + yuzG * 0.12 - kop * 0.2, yuz);
  o.p = kar(0.95, 0.84 + yuzG * 0.1, yuz);
}

/* ---------- metal: fircalanmis celik, cizik, parmak/yag izi ---------- */
function metal(x, y, u, v, o) {
  const fir = q(I, x, y * 12 + 3), fir2 = q(I, x * 2 + 60, y * 24 + 11), k = q(K, x + 12, y + 400), tane = q(B, x, y);
  const z1 = sm(0.45, 0.7, q(K2, x, y)), z2 = sm(0.5, 0.7, q(K2, x + 250, y + 99)) * 0.6;
  const czk = (z1 > 0 ? cizgi(q(O, x + 50, y * 4 + 9), 0.006) * z1 : 0) + (z2 > 0 ? cizgi(q(O2, x * 3 + 7, y + 150), 0.005) * z2 : 0);
  const leke = sm(0.5, 0.85, q(K2, x + 77, y + 301));
  const ton = 150 + (fir - 0.5) * 30 + (fir2 - 0.5) * 16 + (k - 0.5) * 18 + (tane - 0.5) * 6 + czk * 34 - leke * 7;
  o.r = ton * 0.985; o.g = ton; o.b = ton * 1.02;
  o.h = 0.5 + (fir - 0.5) * 0.1 + (fir2 - 0.5) * 0.06 + (k - 0.5) * 0.12 - czk * 0.22;
  o.p = 0.38 + (fir - 0.5) * 0.18 + leke * 0.22 + czk * 0.1 + (k - 0.5) * 0.1;
  o.m = 1;
}

/* ---------- pasliMetal: agir pasli sac, pas akintisi, cukurlasma ---------- */
function pasliMetal(x, y, u, v, o) {
  const k = q(K, x, y + 50), ort = q(O, x, y), inc = q(I, x, y), i2 = q(I, x * 2 + 5, y * 2 + 90), tane = q(B, x, y);
  const ak = q(O, x * 7 + 13, y + 9);                                       // dikey akinti
  const pm = k * 0.36 + ort * 0.28 + inc * 0.2 + ak * 0.2 + (i2 - 0.5) * 0.1;
  const pas = sm(0.42, 0.49, pm), derin = sm(0.49, 0.64, pm), taze = pas * (1 - sm(0.47, 0.52, pm));   // kenarda taze turuncu pas
  // kalan celik (koyu, hadde izi)
  const fir = q(I, x, y * 10 + 3);
  const ct = 84 + (fir - 0.5) * 20 + (tane - 0.5) * 8 + (q(K2, x, y) - 0.5) * 16;
  // pas: kizil kahve → koyu kahve, ince benekli
  const pv = i2 * 0.45 + q(O2, x * 2, y * 2) * 0.3 + q(I, x * 3 + 40, y * 3) * 0.25 - 0.5;
  let pr = kar(104, 64, derin) + pv * 60 + taze * 16, pg = kar(66, 44, derin) + pv * 38 + taze * 6, pb = kar(46, 34, derin) + pv * 20 - taze * 2;
  const kav = sm(0.74, 0.8, q(I, x * 2 + 77, y * 2 + 21)) * derin;            // kavlamis koyu pul
  pr = kar(pr, 46, kav * 0.8); pg = kar(pg, 32, kav * 0.8); pb = kar(pb, 26, kav * 0.8);
  const aks = sm(0.5, 0.9, ak) * (1 - pas) * sm(0.3, 0.6, k) * 0.6;          // celik ustune akan pas
  o.r = kar(kar(ct * 0.98, 116, aks), pr, pas); o.g = kar(kar(ct, 74, aks), pg, pas); o.b = kar(kar(ct * 1.04, 46, aks), pb, pas);
  o.h = 0.45 + (fir - 0.5) * 0.05 + pas * (0.1 + pv * 0.3 + (tane - 0.5) * 0.08) + derin * 0.06 + kav * 0.12;
  o.p = kar(0.48 + (fir - 0.5) * 0.14 + aks * 0.3, 0.93, pas);
  o.m = kar(0.95 - aks * 0.5, 0.05, pas);
}

/* ---------- ahsap: 6 tahta (1.2 m), damar, budak, bas derzi, civi, yipranma ---------- */
function ahsap(x, y, u, v, o) {
  const fy = v * 6, pl = Math.floor(fy), ty = fy - pl, r1 = kr(pl, 0, 7), r2 = kr(pl, 1, 7), r3 = kr(pl, 2, 7);
  const xo = (r1 * N) | 0, yo = pl * 53;
  // budak (tahta basina en cok bir tane)
  const bu = sar(u - r3), bv = ty - (0.3 + r2 * 0.4), bd = Math.sqrt(bu * bu * 36 * 22 + bv * bv * 22), budak = r1 > 0.45 ? Math.exp(-bd * bd * 9) : 0;
  const d = q(K2, x + xo, y * 8 + yo) * 0.75 + q(O, x + xo * 2, y * 6 + yo) * 0.25;
  const hs = Math.sin(d * 34 + ty * 5 + budak * 7 + bd * budak * 26), hat = 0.5 + 0.5 * hs * (1.4 - 0.4 * hs * hs);
  const lif = q(I, x + xo, y * 14 + yo), lif2 = q(I, x * 2 + xo, y * 28 + 7);
  const dam = hat * 0.55 + lif * 0.3 + lif2 * 0.15;
  const gri = sm(0.35, 0.8, q(K, x + 10, y + 10)) * 0.55;                    // gunes/yagmur grisi
  let r = kar(162, 96, dam), g = kar(126, 70, dam), b = kar(86, 46, dam);
  const tn = 0.86 + r2 * 0.26 + (lif2 - 0.5) * 0.16;
  r *= tn; g *= tn; b *= tn;
  const gt = (r + g + b) / 3 * 1.02;
  r = kar(r, gt, gri); g = kar(g, gt, gri); b = kar(b, gt * 0.98, gri);
  r = kar(r, 52, budak * 0.85); g = kar(g, 36, budak * 0.85); b = kar(b, 24, budak * 0.85);
  // tahta arasi bosluk ve bas derzi
  const ke = Math.min(ty, 1 - ty), aralik = 1 - sm(0.012, 0.03, ke + (q(I, x * 2, y) - 0.5) * 0.01);
  const ju = Math.abs(sar(u - r1 * 0.77 - 0.11)), basD = 1 - sm(0.0012, 0.003, ju);
  // civiler: bas derzinin iki yaninda, iki sira
  const cu = Math.abs(ju - 0.014), cv = Math.min(Math.abs(ty - 0.25), Math.abs(ty - 0.75)) / 6;
  const c2 = cu * cu + cv * cv, cd = c2 < 0.0002 ? Math.sqrt(c2) : 1, civi = cd < 0.0042 ? 1 - sm(0.0028, 0.0042, cd) : 0, pasH = cd < 0.014 ? (1 - sm(0.004, 0.014, cd)) * 0.5 : 0;
  const ym = sm(0.55, 0.75, q(K2, x + 400, y + xo)), yar = ym > 0 ? cizgi(q(O2, x * 1 + xo, y * 6 + yo), 0.012) * ym * 0.8 : 0;      // lif boyunca yarik
  const koy = Math.max(aralik, basD * 0.9, yar);
  r = kar(r, 26, koy); g = kar(g, 20, koy); b = kar(b, 15, koy);
  r = kar(r, 110, pasH); g = kar(g, 62, pasH); b = kar(b, 34, pasH);
  r = kar(r, 58, civi); g = kar(g, 56, civi); b = kar(b, 56, civi);
  o.r = r; o.g = g; o.b = b;
  o.h = 0.6 + (r2 - 0.5) * 0.1 - dam * 0.1 + (lif2 - 0.5) * 0.08 - koy * 0.5 - budak * 0.08 + civi * 0.1 - sm(0.03, 0.0, ke) * 0.1;
  o.p = 0.8 + (lif - 0.5) * 0.14 + gri * 0.1 - civi * 0.3;
  o.m = civi * 0.8;
}

/* ---------- asfalt: mucir taneli, catlak, katran yamasi, islak cukur ---------- */
function asfalt(x, y, u, v, o) {
  const k = q(K, x + 300, y + 20), k2 = q(K2, x + 5, y + 5), ort = q(O, x, y), inc = q(I, x * 2, y * 2), tane = q(B, x, y), t2 = q(B, x * 3 + 1, y * 5 + 2);
  let ton = 70 + (k - 0.5) * 22 + (ort - 0.5) * 12 + (inc - 0.5) * 14;
  const tas = tane > 0.86 ? (tane - 0.86) * 7 : 0, cukur = tane < 0.1 ? (0.1 - tane) * 8 : 0;
  ton += tas * (30 + t2 * 50) - cukur * 22;
  const m1 = sm(0.4, 0.6, q(K2, x + 9, y + 99)), m2 = sm(0.5, 0.7, k) * 0.8, m3 = sm(0.45, 0.6, q(K2, x + 300, y + 300));
  const cat = Math.min(1, (m1 > 0 ? catlak(0, x, y, 40, 222, 0.45, 0.006) * m1 : 0) + (m2 > 0 ? catlak(1, x, y, 123, 321, 0.55, 0.004) * m2 : 0));
  const katran = m3 > 0 ? catlak(1, x, y, 300, 77, 0.35, 0.008) * m3 : 0;    // katranla kapatilmis catlak
  const islak = sm(0.6, 0.76, 1 - k) * sm(0.35, 0.6, k2);
  const yag = sm(0.8, 0.9, q(O2, x + 9, y + 400) * 0.6 + k2 * 0.4);
  ton = ton * (1 - islak * 0.2 - yag * 0.22) - cat * 34;
  ton = kar(ton, 30, katran * 0.9);
  o.r = ton; o.g = ton * 1.0; o.b = ton * 1.03 + 1;
  o.h = 0.5 + (inc - 0.5) * 0.16 + tas * 0.22 - cukur * 0.22 + (k - 0.5) * 0.1 - cat * 0.45 + katran * 0.06 - islak * 0.05;
  o.p = kar(kar(0.92 + (inc - 0.5) * 0.1, 0.4, katran), 0.34, Math.max(islak * (1 - tas * 0.6), yag * 0.8));
}

/* ---------- toprak: kesekli toprak, cakil, nemli lekeler, kuru ot kirintisi ---------- */
function toprak(x, y, u, v, o) {
  const k = q(K, x + 222, y + 111), ort = q(O, x + 50, y), inc = q(I, x, y), i2 = q(I, x * 2 + 31, y * 2 + 77), tane = q(B, x, y);
  const ts = q(I, x * 2 + 7, y * 2 + 3) * 0.7 + q(O2, x * 4, y * 4) * 0.3, tas = sm(0.66, 0.72, ts), tk = sm(0.66, 0.8, ts);
  const nem = sm(0.45, 0.8, k);
  const par = 1 + (ort - 0.5) * 0.35 + (inc - 0.5) * 0.3 + (tane - 0.5) * 0.18;
  let r = 112 * par, g = 90 * par, b = 66 * par;
  r *= 1 - nem * 0.3; g *= 1 - nem * 0.3; b *= 1 - nem * 0.26;
  const tt = 122 + (i2 - 0.5) * 60 + (q(K2, x * 3, y * 3) - 0.5) * 40;
  r = kar(r, tt, tas); g = kar(g, tt * 0.97, tas); b = kar(b, tt * 0.9, tas);
  const sap = cizgi(q(I, x * 2 + y * 3 + 5, y * 1 - x * 1), 0.03) * sm(0.6, 0.75, q(O2, x + 9, y + 9)) * (1 - tas) * 0.7;   // kuru ot/sap
  r = kar(r, 158, sap); g = kar(g, 140, sap); b = kar(b, 92, sap);
  o.r = r; o.g = g; o.b = b;
  o.h = 0.45 + (ort - 0.5) * 0.3 + (inc - 0.5) * 0.25 + (tane - 0.5) * 0.06 + tk * 0.28 + sap * 0.05;
  o.p = 0.95 - tas * 0.15 - nem * 0.08;
}

/* ---------- cim: ustten gorunen ot, kuru tutamlar, aradan gorunen toprak ---------- */
function cim(x, y, u, v, o) {
  const k = q(K, x + 17, y + 71), k2 = q(K2, x + 120, y + 240), tane = q(B, x, y), ort = q(O, x, y);
  // dort yone yatmis ince yaprak demetleri (uzamis gurultu)
  const b1 = q(I, x * 6 + y * 2, y * 2), b2 = q(I, x * 2 + 40, y * 6 - x * 2 + 90), b3 = q(I, x * 5 - y * 3 + 7, y * 2 + x * 1 + 30), b4 = q(I, x * 1 + y * 2 + 150, x * 4 - y * 5);
  const ot = Math.max(Math.max(b1, b2), Math.max(b3, b4)), alt = Math.min(Math.min(b1, b2), Math.min(b3, b4));
  const kuru = sm(0.55, 0.85, k2 * 0.6 + ort * 0.4), acik = sm(0.25, 0.75, k * 0.7 + q(O2, x + 5, y + 50) * 0.3);
  let r = kar(62, 86, acik), g = kar(84, 102, acik), b = kar(42, 52, acik);
  r = kar(r, 126, kuru * 0.45); g = kar(g, 118, kuru * 0.45); b = kar(b, 72, kuru * 0.45);
  const uc = sm(0.5, 0.95, ot), isik = 0.62 + uc * 0.6 + (tane - 0.5) * 0.12 + (alt - 0.3) * 0.2;
  r *= isik + uc * 0.08; g *= isik; b *= isik - uc * 0.05;                       // yaprak uclari sarimsi
  const top = sm(0.56, 0.47, ot) * sm(0.55, 0.8, q(O2, x * 2 + 3, y * 2 + 5));     // aradan gorunen toprak
  r = kar(r, 74, top); g = kar(g, 62, top); b = kar(b, 44, top);
  const tohum = (tane > 0.993 && ot > 0.6 && k > 0.55) ? 0.5 : 0;                // minik tohum/cicek benegi
  o.r = kar(r, 186, tohum); o.g = kar(g, 182, tohum); o.b = kar(b, 140, tohum);
  o.h = 0.2 + ot * 0.6 + alt * 0.1 + (tane - 0.5) * 0.06 - top * 0.15;
  o.p = 0.9 - uc * 0.12;
}

/* ---------- kum: ruzgar dalgasi, tane, nemli koyu bolge, kabuk/cakil ---------- */
function kum(x, y, u, v, o) {
  const k = q(K, x + 61, y + 9), k2 = q(K2, x, y + 300), ort = q(O, x + 5, y + 5), inc = q(I, x * 2, y * 2), tane = q(B, x, y), t2 = q(B, x * 5 + 3, y * 3 + 1);
  const faz = TAU * 14 * v + (k - 0.5) * 11 + (ort - 0.5) * 3.2 + TAU * u;
  const dl = 0.5 + 0.5 * Math.sin(faz), dalga = dl * dl * (3 - 2 * dl);
  const nem = sm(0.45, 0.9, k2) * 0.32;
  const par = 1 + (dalga - 0.5) * 0.1 + (inc - 0.5) * 0.12 + (tane - 0.5) * 0.2;
  let r = 190 * par, g = 172 * par, b = 134 * par;
  r *= 1 - nem * 0.3; g *= 1 - nem * 0.3; b *= 1 - nem * 0.27;
  const ck = sm(0.80, 0.84, q(I, x * 3 + 11, y * 3 + 7) * 0.75 + q(O2, x * 2, y * 2) * 0.25);
  const ct = t2 > 0.5 ? 205 : 98;                                             // kabuk kirigi ya da koyu cakil
  r = kar(r, ct, ck); g = kar(g, ct * 0.97, ck); b = kar(b, ct * 0.92, ck);
  o.r = r; o.g = g; o.b = b;
  o.h = 0.4 + dalga * 0.3 + (inc - 0.5) * 0.08 + (tane - 0.5) * 0.07 + ck * 0.15 + (k - 0.5) * 0.1;
  o.p = 0.94 - nem * 0.3 - ck * 0.2;
}

/* ---------- kaya: sirtli kaya yuzu, katman cizgisi, catlak, liken ve yosun ---------- */
function kaya(x, y, u, v, o) {
  const k = q(K, x, y), k2 = q(K2, x + 31, y + 13), ort = q(O, x, y), o2 = q(O2, x, y), inc = q(I, x, y), tane = q(B, x, y);
  const s1 = Math.abs(k * 2 - 1), s2 = Math.abs(ort * 2 - 1), s3 = Math.abs(o2 * 2 - 1), s4 = Math.abs(inc * 2 - 1);
  const kat = q(O, x * 1 + y * 1 + 77, y * 4 - x * 1);                          // egik katmanlar
  const h = 0.12 + s1 * 0.34 + s2 * 0.22 + s3 * 0.14 + s4 * 0.1 + (kat - 0.5) * 0.14;
  const cat = (1 - sm(0.0, 0.05, s1)) * 0.9 + (1 - sm(0.0, 0.035, s3)) * sm(0.4, 0.6, k2) * 0.7;
  const sicak = sm(0.3, 0.7, k2);
  const par = 0.72 + h * 0.62 + (tane - 0.5) * 0.12 + (kat - 0.5) * 0.2;
  let r = kar(118, 126, sicak) * par, g = kar(116, 112, sicak) * par, b = kar(112, 94, sicak) * par;
  r -= cat * 52; g -= cat * 50; b -= cat * 46;
  const lk = sm(0.7, 0.76, q(O2, x * 2 + 9, y * 2 + 60) * 0.6 + q(I, x * 2 + 3, y * 2) * 0.4) * sm(0.35, 0.6, k);         // liken
  const lt = q(B, x * 3, y * 7) > 0.5;
  r = kar(r, lt ? 158 : 160, lk * 0.5); g = kar(g, lt ? 160 : 150, lk * 0.5); b = kar(b, lt ? 140 : 104, lk * 0.5);
  const ys = sm(0.42, 0.2, h) * sm(0.5, 0.75, q(K, x + 250, y + 250)) * (0.35 + q(I, x * 2 + 60, y * 2 + 8) * 0.5);                              // cukurda yosun
  r = kar(r, 64 + inc * 26, ys); g = kar(g, 72 + inc * 28, ys); b = kar(b, 46 + inc * 14, ys);
  o.r = r; o.g = g; o.b = b;
  o.h = h - cat * 0.12 + lk * 0.02 + ys * 0.04;
  o.p = 0.86 + (inc - 0.5) * 0.12 + ys * 0.08;
}

/* ---------- kiremit: 6×4 oluklu kiremit (1.2 m), bindirme golgesi, yosun, kirik ton ---------- */
function kiremit(x, y, u, v, o) {
  const inc = q(I, x, y), ort = q(O, x, y), tane = q(B, x, y);
  const fy = v * 4, sat = Math.floor(fy), ty = fy - sat, s4 = sat & 3;
  const fx = u * 6, sut = Math.floor(fx), tx = fx - sut, s6 = ((sut % 6) + 6) % 6;
  const c = Math.abs(tx - 0.5) * 2;                                             // 0 = sirt ortasi, 1 = iki sirtin arasi
  // ust kiremit (sirt): asagi dogru genisler; arasi alt kiremit (oluk)
  const yg = 0.6 + 0.1 * (1 - ty) + (q(O, x + 90, y) - 0.5) * 0.03, sirt = sm(yg + 0.03, yg - 0.03, c);
  const cs = Math.min(1, c / yg), yay = Math.sqrt(1 - cs * cs * 0.92);          // sirtin yarim boru kesiti
  const co = (1 - c) / (1 - yg), olukH = co < 1 ? co * co * 0.25 : 0.25;       // olugun ic bukey kesiti
  const kim = sirt > 0.5 ? 1 : 2, r1 = kr(s6, s4, 11 * kim), r2 = kr(s6, s4, 12 * kim), r3 = kr(s6, s4, 13 * kim);
  // bindirme: her kiremidin alt ucu (ty→0) alttaki siranin ustune biner
  const bin = 1 - ty, dudak = sm(0.0, 0.03, ty), golge = sm(0.86, 1.0, ty);
  let r = kar(170, 136, r1), g = kar(90, 68, r1), b = kar(62, 50, r1);
  if (r2 > 0.85) { r *= 0.72; g *= 0.72; b *= 0.8; } else if (r2 < 0.14) { r = r * 1.08 + 10; g = g * 1.12 + 12; b = b * 1.1 + 10; }
  let par = (0.9 + (inc - 0.5) * 0.3 + (ort - 0.5) * 0.24 + (tane - 0.5) * 0.1) * (1 - golge * 0.5) * (0.82 + 0.18 * dudak);
  par *= kar(0.55 + co * 0.25, 0.8 + 0.2 * yay, sirt);
  r *= par; g *= par; b *= par;
  const kir = sm(0.4, 0.8, q(K, x + 33, y + 66)) * 0.25 + sm(0.5, 0.9, q(O, x * 5 + 7, y + 30)) * 0.12;
  r *= 1 - kir; g *= 1 - kir * 0.92; b *= 1 - kir * 0.85;
  const ys = sm(0.5, 0.75, q(K2, x + 80, y + 10) * 0.55 + q(I, x * 2, y * 2 + 9) * 0.45) * Math.max((1 - sirt) * 0.9, golge * 0.8, 0.08);   // oluklarda yosun
  r = kar(r, 76 + inc * 30, ys * 0.7); g = kar(g, 78 + inc * 30, ys * 0.7); b = kar(b, 50 + inc * 16, ys * 0.7);
  const lk = sm(0.8, 0.85, q(I, x * 2 + 70, y * 2 + 35)) * sm(0.4, 0.7, q(K, x, y + 300)) * 0.6 * sirt;                                  // liken benegi
  r = kar(r, 178, lk); g = kar(g, 176, lk); b = kar(b, 156, lk);
  o.r = r; o.g = g; o.b = b;
  o.h = kar(olukH, 0.3 + yay * 0.42, sirt) + bin * 0.26 * dudak + (r3 - 0.5) * 0.04 + (inc - 0.5) * 0.04;
  o.p = 0.82 + (inc - 0.5) * 0.12 + ys * 0.1;
}

/* ---------- cam: kirli pencere cami (alfa = saydamlik), toz, yagmur izi ---------- */
function cam(x, y, u, v, o) {
  const k = q(K, x + 9, y + 150), k2 = q(K2, x + 200, y), ort = q(O, x, y), inc = q(I, x, y), tane = q(B, x, y);
  const iz = sm(0.5, 0.9, q(O, x * 7 + 3, y + 5)) * sm(0.35, 0.7, k2);          // yagmur akintisi
  const toz = sm(0.38, 0.85, k * 0.6 + ort * 0.25 + inc * 0.15), ben = sm(0.84, 0.9, q(I, x * 2 + 13, y * 2 + 7)) * 0.6;
  const kirli = Math.min(1, toz * 0.6 + iz * 0.35 + ben + (tane > 0.985 ? 0.5 : 0));
  o.r = kar(150, 158, kirli) + (inc - 0.5) * 14; o.g = kar(172, 152, kirli) + (inc - 0.5) * 14; o.b = kar(176, 134, kirli) + (inc - 0.5) * 12;
  o.a = 0.16 + kirli * 0.6;
  o.h = 0.5 + (q(K2, x + 60, y + 60) - 0.5) * 0.25 + kirli * 0.03;
  o.p = 0.03 + kirli * 0.6;
}

/* ---------- dokuma: 1/1 bez ayagi; T = dosemedeki iplik sayisi ---------- */
function dokuma(u, v, T, o2) {
  const fx = u * T, fy = v * T, ix = Math.floor(fx), iy = Math.floor(fy), tx = fx - ix, ty = fy - iy;
  const sx = Math.sin(PI * tx), sy = Math.sin(PI * ty);
  if ((ix + iy) & 1) { o2.h = sy * (0.55 + 0.45 * sx); o2.t = kr(iy % T, 0, 31); } else { o2.h = sx * (0.55 + 0.45 * sy); o2.t = kr(ix % T, 1, 31); }
  return o2;
}
const dk = { h: 0, t: 0 };
function kumas(x, y, u, v, o) {
  const T = N >= 512 ? 64 : 32; dokuma(u, v, T, dk);
  const k = q(K, x + 5, y + 205), ort = q(O, x, y), tane = q(B, x, y);
  const kir = sm(0.3, 0.9, q(K2, x + 99, y + 9)) * 0.07, sol = sm(0.3, 0.9, k) * 0.05;
  const par = (0.72 + dk.h * 0.34) * (0.93 + dk.t * 0.14) * (1 + (ort - 0.5) * 0.12 + (tane - 0.5) * 0.1) * (1 - kir + sol);
  o.r = 168 * par; o.g = 164 * par; o.b = 150 * par;
  o.h = 0.25 + dk.h * 0.6 + (dk.t - 0.5) * 0.08 + (ort - 0.5) * 0.1;
  o.p = 0.94 + (tane - 0.5) * 0.08;
}

/* ---------- kamuflaj: dort renkli orman deseni + kumas dokusu ---------- */
function kamuflaj(x, y, u, v, o) {
  const T = N >= 512 ? 96 : 48; dokuma(u, v, T, dk);
  const n1 = q(K, x + 30, y + 60) * 0.8 + q(O, x, y) * 0.2, n2 = q(K2, x + 170, y + 20) * 0.8 + q(O2, x + 9, y) * 0.2, n3 = q(O2, x + 300, y + 150) * 0.6 + q(K, x * 2 + 70, y * 2 + 300) * 0.4;
  const e = 0.012;
  let r = 142, g = 130, b = 96;                                                // haki zemin
  const a1 = sm(0.52 - e, 0.52 + e, n1); r = kar(r, 78, a1); g = kar(g, 88, a1); b = kar(b, 54, a1);         // zeytin
  const a2 = sm(0.60 - e, 0.60 + e, n2); r = kar(r, 84, a2); g = kar(g, 64, a2); b = kar(b, 46, a2);         // kahve
  const a3 = sm(0.66 - e, 0.66 + e, n3); r = kar(r, 40, a3); g = kar(g, 42, a3); b = kar(b, 36, a3);         // koyu
  const tane = q(B, x, y), sol = sm(0.4, 0.85, q(K2, x + 400, y + 333)) * 0.16, kir = sm(0.55, 0.9, q(O, x + 250, y + 50)) * 0.18;
  const par = (0.74 + dk.h * 0.3) * (0.95 + dk.t * 0.1) * (1 + (tane - 0.5) * 0.1) * (1 - kir);
  r = kar(r, 150, sol) * par; g = kar(g, 146, sol) * par; b = kar(b, 128, sol) * par;
  o.r = r; o.g = g; o.b = b;
  o.h = 0.3 + dk.h * 0.5 + (q(O, x + 77, y + 7) - 0.5) * 0.12;
  o.p = 0.92 + (tane - 0.5) * 0.08;
}

/* ---------- boyaliMetal: boyali sac; dokulen boya, pas, cizik, akinti ---------- */
function boyaliMetal(x, y, u, v, o) {
  const k = q(K, x + 44, y + 144), k2 = q(K2, x + 14, y + 380), ort = q(O, x, y), inc = q(I, x, y), i2 = q(I, x * 2 + 9, y * 2 + 5), tane = q(B, x, y);
  const c = q(O, x * 2 + 3, y * 2 + 7) * 0.5 + inc * 0.28 + k * 0.3;
  const dok = sm(0.66, 0.685, c), hale = sm(0.56, 0.66, c) * (1 - dok);
  const akm = sm(0.45, 0.7, q(K, x + 44, y + 144 + (N >> 3))) * (1 - dok), ak = akm > 0 ? sm(0.55, 0.95, q(O, x * 6 + 5, y + 77)) * akm : 0;   // pulun altina akan pas
  const z1 = sm(0.5, 0.7, k2), z2 = sm(0.6, 0.75, q(K2, x + 250, y + 100)) * 0.7;
  const czk = (z1 > 0 ? cizgi(q(O2, x + 150, y * 3 + 9), 0.006) * z1 : 0) + (z2 > 0 ? cizgi(q(O2, x * 2 + y + 40, y * 2 - x), 0.006) * z2 : 0);
  const kir = sm(0.45, 0.9, k2) * 0.16, sol = (ort - 0.5) * 12 + (q(K2, x, y) - 0.5) * 14;
  let ton = 190 + sol + (tane - 0.5) * 4;
  let r = ton, g = ton, b = ton * 0.985;
  r *= 1 - kir; g *= 1 - kir; b *= 1 - kir * 1.05;
  const pa = Math.min(1, hale * 0.34 + ak * 0.4);                                 // pas lekesi (boya ustunde)
  r = kar(r, 132, pa); g = kar(g, 92, pa); b = kar(b, 62, pa);
  r = kar(r, 92, czk * 0.8); g = kar(g, 90, czk * 0.8); b = kar(b, 90, czk * 0.8);
  if (dok > 0) {
    const pv = i2 * 0.6 + q(O2, x * 3, y * 3) * 0.4, cel = sm(0.62, 0.7, q(I, x * 2 + 90, y * 2 + 60));     // pas icinde ciplak celik adaciklari
    const pr = kar(98 + (pv - 0.5) * 64, 92, cel), pg = kar(58 + (pv - 0.5) * 40, 92, cel), pb = kar(38 + (pv - 0.5) * 20, 94, cel);
    r = kar(r, pr, dok); g = kar(g, pg, dok); b = kar(b, pb, dok);
    o.m = dok * kar(0.15, 0.85, cel);
  } else o.m = czk * 0.5;
  o.r = r; o.g = g; o.b = b;
  const kab = sm(0.63, 0.66, c) * (1 - dok);                                      // pul kenarinda kabaran boya
  o.h = 0.6 + (inc - 0.5) * 0.04 + (k - 0.5) * 0.08 + kab * 0.1 - dok * (0.2 - (i2 - 0.5) * 0.2) - czk * 0.12;
  o.p = kar(0.5 + (i2 - 0.5) * 0.14 + kir * 0.6 + pa * 0.3, 0.88, dok);
}

/* ---------- oluklu: galvanizli oluklu sac (12 oluk/m), bindirme, vida, pas ---------- */
function oluklu(x, y, u, v, o) {
  const k = q(K, x + 9, y + 9), k2 = q(K2, x + 50, y + 150), ort = q(O, x, y), inc = q(I, x, y), tane = q(B, x, y);
  const dalga = 0.5 + 0.5 * Math.cos(TAU * 12 * u);
  // cinko pulu (galvaniz cicegi)
  const pul = q(O2, x * 3 + 5, y * 3 + 90), pk = Math.floor(pul * 7) / 7, pulT = (kr(Math.floor(pul * 7), 3, 5) - 0.5);
  // yatay bindirme (v = 0) ve dikey levha eki (u = 0)
  const dv = v, bind = 1 - sm(0.0, 0.006, dv), bGolge = sm(1 - 0.02, 1, v);       // ustteki levhanin alt kenari golge dusurur
  const du = Math.abs(sar(u)), ek = 1 - sm(0.001, 0.0035, du);
  // vidalar: her 3. sirtta, bindirmenin hemen ustunde ve dosemenin ortasinda
  const si = Math.round(u * 12), su = u - si / 12, vs = v <= 0.04 ? 0.035 : v <= 0.54 ? 0.535 : 1.035, sv = v - vs;
  const v3 = si % 3 === 0, vd = (v3 && sv > -0.012 && sv < 0.012) ? Math.sqrt(su * su + sv * sv) : 1;
  const vida = 1 - sm(0.006, 0.008, vd), pul2 = (1 - sm(0.009, 0.0115, vd)) * (1 - vida);
  // vidadan asagi pas akintisi
  const asagi = -sv, asu = su < 0 ? -su : su, akV = (v3 && sv < 0.004 && asu < 0.03) ? Math.exp(-asagi * 7) * (1 - sm(0.002, 0.012 + asagi * 0.02, asu)) : 0;
  const pm = k * 0.5 + ort * 0.2 + q(O, x * 6 + 7, y + 3) * 0.25 + (1 - sm(0, 0.12, v)) * 0.16 + inc * 0.1;
  const pas = Math.min(1, sm(0.62, 0.72, pm) + akV * 0.8), derin = sm(0.7, 0.82, pm);
  const kir = (1 - dalga) * (0.14 + sm(0.4, 0.8, k2) * 0.2) + sm(0.5, 0.95, q(O, x * 5 + 40, y + 200)) * 0.14;      // oluk dibinde kir
  let ton = 158 + pulT * 26 + (pk - 0.5) * 10 + (tane - 0.5) * 6 + (k2 - 0.5) * 14;
  let r = ton * 0.98, g = ton, b = ton * 1.025;
  r *= 1 - kir; g *= 1 - kir; b *= 1 - kir * 1.04;
  const pv = q(I, x * 2 + 5, y * 2) - 0.5;
  r = kar(r, kar(122, 78, derin) + pv * 56, pas); g = kar(g, kar(74, 48, derin) + pv * 36, pas); b = kar(b, kar(46, 32, derin) + pv * 18, pas);
  const koyu = Math.max(bind * 0.6, ek * 0.5, bGolge * 0.45);
  r *= 1 - koyu; g *= 1 - koyu; b *= 1 - koyu;
  r = kar(r, 176, pul2); g = kar(g, 178, pul2); b = kar(b, 180, pul2);
  r = kar(r, 74, vida); g = kar(g, 70, vida); b = kar(b, 68, vida);
  o.r = r; o.g = g; o.b = b;
  o.h = 0.12 + dalga * 0.62 + (inc - 0.5) * 0.02 + pas * (pv * 0.05) + sm(0.985, 1, v) * 0.1 - ek * 0.1 + pul2 * 0.06 + vida * 0.14;
  o.p = kar(0.42 + pulT * 0.16 + kir * 0.9, 0.92, pas);
  o.m = kar(0.9 - kir * 1.2, 0.08, pas);
}

/* ---------- karo: 4×4 seramik (1 m), derz, pah, sir, kose kiri, catlak karo ---------- */
function karo(x, y, u, v, o) {
  const inc = q(I, x, y), ort = q(O, x, y), tane = q(B, x, y), k = q(K, x + 70, y + 170);
  const fx = u * 4, fy = v * 4, sx = Math.floor(fx), sy = Math.floor(fy), tx = fx - sx, ty = fy - sy;
  const r1 = kr(sx & 3, sy & 3, 21), r2 = kr(sx & 3, sy & 3, 22);
  const e = Math.min(Math.min(tx, 1 - tx), Math.min(ty, 1 - ty)) + (inc - 0.5) * 0.003;
  const yuz = sm(0.012, 0.02, e), pah = sm(0.012, 0.035, e);
  const kose = (1 - sm(0.0, 0.16, e)) * (0.35 + sm(0.4, 0.8, k) * 0.65);           // derz yaninda birikmis kir
  const benek = sm(0.6, 0.8, q(I, x * 2 + 30, y * 2 + 60)) * 0.05;
  let ton = 198 + (r1 - 0.5) * 16 + (ort - 0.5) * 10 + (q(K2, x * 2, y * 2) - 0.5) * 10 - benek * 120;
  const cat = r2 > 0.78 ? catlak(0, x, y, (r1 * N) | 0, (r2 * N) | 0, 0.5, 0.004) * yuz : 0;
  const kirik = r2 < 0.1 ? sm(0.2, 0.12, Math.min(tx, 1 - tx) + Math.min(ty, 1 - ty) + (ort - 0.5) * 0.1) * yuz : 0;    // kirik kose
  const leke = sm(0.55, 0.85, q(K, x + 301, y + 33)) * 0.14;
  ton = ton * (1 - kose * 0.3 - leke) - cat * 80;
  let r = ton, g = ton * 0.975, b = ton * 0.915;
  r = kar(r, 150, kirik); g = kar(g, 132, kirik); b = kar(b, 112, kirik);
  const dz = 92 + (q(I, x * 3 + 5, y * 3) - 0.5) * 50 + (tane - 0.5) * 20;
  r = kar(dz, r, yuz); g = kar(dz * 0.97, g, yuz); b = kar(dz * 0.92, b, yuz);
  o.r = r; o.g = g; o.b = b;
  o.h = kar(0.3 + (inc - 0.5) * 0.1, 0.55 + pah * 0.15 + (r1 - 0.5) * 0.03 + (ort - 0.5) * 0.015 - cat * 0.15 - kirik * (0.14 + inc * 0.1), yuz);
  o.p = kar(0.94, 0.2 + kose * 0.5 + leke * 1.5 + cat * 0.4 + kirik * 0.6 + (k - 0.5) * 0.08, yuz);
}

/* ---------- kontrplak: soyma kaplama damari, lif, su lekesi ---------- */
function kontrplak(x, y, u, v, o) {
  const k = q(K, x + 130, y * 1 + 40), k2 = q(K2, x + 3, y + 250), inc = q(I, x * 12 + 5, y), i2 = q(I, x * 24 + 50, y * 2 + 9), tane = q(B, x, y);
  const faz = TAU * 5 * u + (q(Y, x * 3 + 130, y + 40) - 0.5) * 24 + (k - 0.5) * 5 + (q(O, x * 4 + 9, y) - 0.5) * 1.6;
  const s = 0.5 + 0.5 * Math.sin(faz), dam = s * s * s * s * 0.8 + s * 0.2;                                 // genis, keskin kenarli damar bantlari
  const lif = inc * 0.6 + i2 * 0.4;
  const leke = sm(0.55, 0.8, k2), halka = sm(0.52, 0.56, k2) * (1 - sm(0.56, 0.62, k2));   // su lekesi ve kurumus kenari
  let r = kar(190, 158, dam), g = kar(158, 122, dam), b = kar(110, 78, dam);
  const par = 0.9 + (lif - 0.5) * 0.3 + (tane - 0.5) * 0.06 + (q(K, x + 300, y + 300) - 0.5) * 0.14;
  r *= par; g *= par; b *= par;
  const lk = leke * 0.1 + halka * 0.12;
  r *= 1 - lk; g *= 1 - lk * 1.05; b *= 1 - lk * 1.1;
  const gz = sm(0.8, 0.9, q(I, x * 6 + 3, y + 77)) * 0.5;                            // acik gozenek cizgileri
  r -= gz * 46; g -= gz * 40; b -= gz * 30;
  o.r = r; o.g = g; o.b = b;
  o.h = 0.55 + (lif - 0.5) * 0.14 - dam * 0.05 - gz * 0.12;
  o.p = 0.76 + (lif - 0.5) * 0.12 + leke * 0.1;
}

// metre: bir dosemenin dunyadaki kenari (m) · normal: normal haritasi gucu · oyuk: oyuk golgesi gucu
export const TABLO = {
  beton: { boya: beton, metre: 2, normal: 2.6 },
  sivali: { boya: sivali, metre: 2, normal: 2.6 },
  tugla: { boya: tugla, metre: 1.6, normal: 3.4, oyuk: 1.6 },
  metal: { boya: metal, metre: 1, normal: 1.2, oyuk: 1 },
  pasliMetal: { boya: pasliMetal, metre: 1.5, normal: 3 },
  ahsap: { boya: ahsap, metre: 1.2, normal: 3 },
  asfalt: { boya: asfalt, metre: 3, normal: 3 },
  toprak: { boya: toprak, metre: 2, normal: 3.4 },
  cim: { boya: cim, metre: 2, normal: 3 },
  kum: { boya: kum, metre: 2, normal: 2.6 },
  kaya: { boya: kaya, metre: 3, normal: 4.5 },
  kiremit: { boya: kiremit, metre: 1.2, normal: 4, oyuk: 1.4 },
  cam: { boya: cam, metre: 1, normal: 0.5, oyuk: 0, saydam: true },
  kumas: { boya: kumas, metre: 0.25, normal: 2.2, oyuk: 0.8 },
  kamuflaj: { boya: kamuflaj, metre: 0.6, normal: 1.6, oyuk: 0.6 },
  boyaliMetal: { boya: boyaliMetal, metre: 1.5, normal: 2.4 },
  oluklu: { boya: oluklu, metre: 1, normal: 5, oyuk: 0.8 },
  karo: { boya: karo, metre: 1, normal: 2.6, oyuk: 1.4 },
  kontrplak: { boya: kontrplak, metre: 1.2, normal: 1.6 },
};
