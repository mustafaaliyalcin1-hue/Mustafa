// AYÇEKEN · Tuzla: teraslı pembe tuz havuzları. İlk bölge; yalnızca çekik/orta gelgit ve tek zıplamayla biter.
// Rota: doğu rampası → düzlük → (1) kuzey kıyısında ay atışı aynası → (2) güney çekik düzlüğü, kapaklı tuz mağarası → (3) kuzey lagününde sallar → batı terasları → çan.
import * as THREE from '../vendor/three/three.module.min.js';
import { mergeGeometries } from '../vendor/three/addons/utils/BufferGeometryUtils.js';
import { MAGARA as MG } from './tuzla.zemin.js';
import { Yigin, yer, arasi, pahli, donel, kristalG, yumru, rasgele, tuzBoya, kristalBoya, tahtaBoya, duzBoya, canlandir, suMalzeme, U, R, TUZ, TAHTA } from './tuzla-yapi.js';
const { PI, sin, cos, hypot, max, min, round } = Math;
const CAN = { x: -33, z: -3, y: 8.2 };
// Su dolu teraslar: [x, z, yarıçap, üst y]
const HAVUZ = {
  duzluk: [[34.5, 3.2, 3.4, 1.4], [21, -10, 3.6, 1.45], [14, 3.2, 4, 1.5], [6.5, 2.5, 3.9, 1.95], [-.5, 5.5, 3.8, 2.4], [-7, 6.8, 3.4, 2.9], [8.5, -9.5, 3.7, 1.6], [-3, -9, 3.3, 2.1]],
  selale: [[12, 14.2, 3, .9], [15, 18, 3, -.1], [11, 20.5, 2.9, -1.1], [15.5, 23, 3, -2.1]],
  merdiven: [[-15, -7, 3.6, 3.2], [-19.6, -10.6, 3.3, 4.2], [-25.2, -10, 4.2, 5.2], [-29.3, -14.8, 3.2, 6.2], [-34.4, -12.2, 3, 7.2], [CAN.x, CAN.z, 6.6, CAN.y]],
  donus: [[-36.5, 5.2, 2.8, 7.2], [-33, 9.6, 3, 6.2], [-27.6, 11.2, 3.1, 5.2], [-22.2, 11.4, 2.9, 4.2], [-17.5, 9.6, 2.6, 3.2]],
  ada: [[-6, -39, 5, 2.4], [-11, -35.8, 2.6, 3.2]],
};
const KURU = [[17, -25, 1.7, 1.9], [35, -24, 2, 4.6], [-29, -28, 1.8, 6.2]];                 // 1. ayna kaidesi · kabarık kırığı · süzülme kırığı
const OLUK = { a: [-19.9, 4.4, 11.3], b: [9.4, 1.3, 12.7] };
const DEGIRMEN = [[28, -14, .9, 8.4], [-7, 16.6, .75, 8.2], [-38.8, -15.2, 1.35, 10.5]];       // x, z, yüz yönü, gövde boyu
const FENER = [[38.5, -6.6], [28.5, -7], [15, -6.6], [4.7, -15.6], [-8.5, -1.6], [-27.6, -7.2, 5.2], [-28.2, -6.4 + 7.6, 8.2]];

export const yerlesim = {
  aynalar: [{ x: 17, z: -25, y: 1.9, yon: 0 }, { x: -16.5, z: 31.4, yon: PI, giris: { x: 3.6, z: MG.tz, ust: 1.6, ic: (x, z) => hypot(x - MG.x, z - MG.z) < 7.2 || x > MG.x && x < 2.4 && Math.abs(z - MG.tz) < 3.2 } }, { x: -11.2, z: -36, y: 3.2, yon: 1.8 }],
  can: { x: CAN.x - .6, z: CAN.z, y: CAN.y, yon: PI / 2 },
  kontroller: [{ id: 'tuzla', x: 37, z: -1.6, yon: -PI / 2 }, { id: 'tuzla-ust', x: -26.6, z: -11.6, y: 5.2, yon: -PI / 2 }],
  dusmanlar: [{ tur: 'tuzcuk', x: 25, z: 9.5 }, { tur: 'tuzcuk', x: 11, z: -3.5, devriye: 4 }, { tur: 'tuzcuk', x: 6, z: -14.5, devriye: 3 }, { tur: 'tuzcuk', x: -9, z: 1.5, devriye: 4 }, { tur: 'tuzcuk', x: -10, z: -9.5, devriye: 3 },
    { tur: 'tuzcuk', x: 8, z: 27, devriye: 5 }, { tur: 'tuzcuk', x: -25, z: 4.5, devriye: 3 }, { tur: 'tuzcuk', x: -22.5, z: -3, devriye: 3 }, { tur: 'cirpi', x: -27, z: -2, y: 11, devriye: 6 }],
  inciler: [[40.5, -4], [33, -4.4], [22, -4.2], [3, -3.4], [-7, -4], [17, -14], [17, -16.2], [25, 6], [27, 11.5], [2, -20.5, 1.7], [2.2, -25.4, 1.2], [.5, -29.8, 1.2], [-1.6, -33.6, 2.2], [-3.2, -36.4, 3.1], [-7.4, -41, 3.1],
    [6, 25.8], [-3, 26], [-13, 24], [-21.4, 26.6, 1.2], [-21.4, 29.2, 1.2], [-15, -7, 3.9], [-19.6, -10.6, 4.9], [-29.3, -14.8, 6.9], [-34.4, -12.2, 7.9], [-33, 9.6, 6.9], [-22.2, 11.4, 4.9], [-12, 11.68, 4.2], [-2, 12.15, 3.2]].map(([x, z, y]) => ({ x, z, y })),
  kiriklar: [{ id: 'tuzla-1', x: 35, z: -24, y: 5.5 }, { id: 'tuzla-2', x: -29, z: -28, y: 7.1 }, { id: 'tuzla-3', x: -21.3, z: 27.9, y: 1.4 }],
  kaplar: [{ x: 31.5, z: -10.6 }, { x: 24.6, z: -14.6 }, { x: 1.2, z: -16.2 }, { x: -11.5, z: 14.6 }, { x: -10.8, z: 15.6 }, { x: -28.4, z: -9.2, y: 5.2 }, { x: -13, z: -2.6 }, { x: 19.5, z: 27.5 }],
};

export function kur(G, B) {
  const M = G.malzeme, F = G.fizik, r = rasgele(20), W = (x, z) => [B.dx(x), B.dz(z)], g = B.grup;
  const tuz = new Yigin(), kris = new Yigin(), tah = new Yigin(), kap = new Yigin();     // yumuşak tuz · kristal · ahşap · boyalı (araba, değirmen)
  const kutu = (x, y, z, hx, hy, hz, o = {}) => F.kutu({ x: B.dx(x), y, z: B.dz(z), hx, hy, hz, tur: 'tuz', ...o }), sil = (x, z, r, y0, y1, tur = 'tuz', o) => F.silindir({ x: B.dx(x), z: B.dz(z), r, y0, y1, tur, ...o });
  const enAlt = (x, z, r) => { let y = B.y(x, z); for (let i = 0; i < 10; i++) y = min(y, B.y(x + cos(i * PI / 5) * r, z + sin(i * PI / 5) * r)); return y; };
  // --- havuzlar --------------------------------------------------------------
  const sp = [], sb = [], si = [];
  const suEkle = (x, y, z, n, f, ton) => { const b = sp.length / 3; sp.push(x, y, z); sb.push(0, ton); for (const k of [.72, 1]) for (let i = 0; i < n; i++) { const t = i / n * PI * 2, q = f(t) * k; sp.push(x + cos(t) * q, y, z + sin(t) * q); sb.push(k, ton); }
    for (let i = 0; i < n; i++) { const a = b + 1 + i, c = b + 1 + (i + 1) % n; si.push(b, c, a); for (let k = 0; k < 1; k++) { const p = a + k * n, q = c + k * n; si.push(p, q, p + n, q, q + n, p + n); } } };
  function havuz(x, z, rr, y, { su = true, taban = enAlt(x, z, rr + .5) - .3, carp = true, y0 = -9 } = {}) {
    const s = x * 1.7 + z, n = max(18, min(46, round(rr * 6.6))), lob = t => 1 + .03 * sin(t * 3 + s) + .022 * sin(t * 7 - s * 2), H = y - taban, bant = max(1, round(H / .95)), m = round(rr * 3), oluk = t => .13 * Math.abs(sin(t * m * .5 + sin(t * 3) * .8)), kat = [];
    kat.push([taban, t => rr * lob(t) + .55 + oluk(t) * 1.6]);
    for (let i = 0; i < bant; i++) { const a = taban + H * (i + .32) / bant, b = taban + H * (i + .86) / bant, e = (1 - (i + 1) / bant) * .3; kat.push([a, t => rr * lob(t) + .02 + e + oluk(t)]); if (i < bant - 1) kat.push([b, t => rr * lob(t) + .17 + e + oluk(t) * 1.5]); }
    kat.push([y - .06, t => rr * lob(t) + .2 + oluk(t) * .9], [y + .13, t => rr * lob(t) + .1 + oluk(t) * .4], [y + .16, t => rr * lob(t) - .08], [y - .03, t => rr * lob(t) - .36]);
    tuz.ekle(donel(kat, n, su ? undefined : y + .02), yer(x, 0, z), tuzBoya(taban, y)); if (su) suEkle(x, y + .075, z, n, t => rr * lob(t) - .2, r()); if (carp) sil(x, z, rr, y0, y); }
  for (const k in HAVUZ) for (const [x, z, q, y] of HAVUZ[k]) havuz(x, z, q, y); for (const [x, z, q, y] of KURU) havuz(x, z, q, y, { su: false });
  havuz(MG.x, MG.z, 8, 3.4, { taban: 2.3, y0: 2.5 });
  // --- kristaller ------------------------------------------------------------
  const kristal = (x, y, z, q, h, eg = 0, yn = 0) => kris.ekle(kristalG(q, h, .3 + r() * .3), yer(x, y, z, yn, eg, 0), kristalBoya);
  function kume(x, z, q, h, n = 5, y = enAlt(x, z, q) - .4, carp = true) { kristal(x, y, z, q * .62, h, .05, r() * 6); for (let i = 0; i < n; i++) { const a = i / n * PI * 2 + r(), u = q * (.55 + r() * .35), hh = h * (.25 + r() * .42); kristal(x + sin(a) * u, y, z + cos(a) * u, q * (.2 + r() * .2), hh, .18 + r() * .3, a); } if (carp) sil(x, z, q * .82, -9, y + h * .85, 'tuz', { kameraGecer: h < 3 }); }
  [[39.5, 9.5, 2.3, 11], [30.5, 17.5, 1.7, 7], [40, -15, 2, 9], [23.4, -20.6, 1.5, 6], [-10.5, -21.5, 2, 9.5], [-23, -20.6, 1.7, 8], [-28, 20.5, 2.3, 10], [-10, 37.5, 2, 9], [24, 33.5, 2.4, 10.5], [36, 25, 1.7, 7], [3.5, 34.5, 1.6, 6], [-3.6, -14.6, 1.1, 4], [12, -31, 1.8, 7], [-20, -36, 2, 8.5], [28, -33, 1.5, 5.5], [-1.2, 21.4, 1.3, 5.5], [-1, 31.6, 1.5, 7]].forEach(a => kume(...a));
  for (let i = 0; i < 9; i++) { const a = PI * (.62 + i * .095) , q = 5.75, h = 3.2 + sin(i / 8 * PI) * 6.5; kristal(CAN.x + sin(a + PI / 2) * q * -1 * -1, CAN.y - .3, CAN.z + cos(a + PI / 2) * q, .55 + h * .055, h, .14, a + PI / 2); sil(CAN.x + sin(a + PI / 2) * q, CAN.z + cos(a + PI / 2) * q, .62, 0, CAN.y + h * .8); }   // çanın arkasındaki kristal taç (batı yarısı)
  kume(-7.6, -34.7, 1.1, 5, 5, 2.2); kume(-8.4, -32, 1.5, 9);   // aynayı sallardan gizleyen siper; terasa çıkınca önü açık
  kristal(-10.3, 2.2, -40.6, .5, 2.4, .2, 4); kristal(-2.6, 2.2, -41.4, .45, 1.9, .25, 2);
  for (let i = 0; i < 36; i++) { const a = r() * PI * 2, d = 12 + r() * 31, x = cos(a) * d, z = sin(a) * d, y = B.y(x, z); if (y < -3.9 || (Math.abs(z + 4) < 3.5 && x > -14) || kapali(x, z, .8)) continue; const h = .4 + r() * 1.1; for (let k = 0; k < 3; k++) kristal(x + r() * .5, y - .15, z + r() * .5, h * .2, h * (.5 + r() * .5), r() * .5, r() * 6); }
  function kapali(x, z, pay) { for (const k in HAVUZ) for (const [a, b, q] of HAVUZ[k]) if (hypot(x - a, z - b) < q + pay) return true; if (hypot(x - MG.x, z - MG.z) < 9 || (x > -12 && x < 6 && Math.abs(z - 26) < 5)) return true; for (const [a, b] of DEGIRMEN) if (hypot(x - a, z - b) < 3) return true; return hypot(x - 3, z + 19) < 5 || (Math.abs(z - 12) < 1.6 && x > -20 && x < 10); }
  // --- mağara: tünel + oda. Tavan altı −.5 → orta denizde ağzı batık; odada hava cebi ve orta denizde yüzülüp çıkılan raf var
  const [mx, mz] = [MG.x, MG.z];
  kutu(-4.2, 1.25, 26, 6.2, 1.75, 3.7); for (const s of [-1, 1]) kutu(-3.85, -.75, 26 + s * 3.1, 6.35, 3.65, .6);
  for (let i = 0; i < 14; i++) { const a = (15 + (i + .5) * 311 / 14) / 180 * PI, x = mx + cos(a) * 7, z = mz + sin(a) * 7; kutu(x, -1, z, .6, 3.5, 1.42, { ry: -a }); kris.ekle(yumru(1.25, 1, 2.2, .35, i), yer(x + cos(a) * .35, -2.7 + (i % 3) * .5, z + sin(a) * .35, a), tuzBoya(-3.6, 2)); }
  kutu(-21.2, -1.75, 28, 1.3, 2.25, 1.7); tuz.ekle(donel([[-3.8, 2], [-2, 1.75], [-.6, 1.95], [.3, 1.9], [.5, 1.7]], 18, .5), yer(-21.3, 0, 28), tuzBoya(-3.5, .5));
  tuz.ekle(tersle(donel([[2.6, 8], [2.35, 5.5], [2.5, 3], [2.3, 1.2]], 24, 2.4)), yer(mx, 0, mz), tuzBoya(1.5, 6));
  tuz.ekle(tersle(new THREE.CylinderGeometry(6.7, 7, 6.8, 22, 4, true, 105 / 180 * PI, 311 / 180 * PI)), yer(mx, -.6, mz), tuzBoya(-4.5, 5));
  for (let i = 0; i < 16; i++) { const a = r() * 6.3, d = 1.5 + r() * 4.5, h = .5 + r() * 1.3; kris.ekle(kristalG(.13 + r() * .16, h), yer(mx + cos(a) * d, 2.6, mz + sin(a) * d, 0, PI), kristalBoya); }
  for (const [x, z, q, h, e, a] of [[-19.6, 23, .5, 2.6, .3, .8], [-20.6, 23.8, .35, 1.7, .4, 1.4], [-12.2, 31.4, .5, 2.3, .3, 4], [-13, 32, .3, 1.5, .5, 3.4], [-19.4, 31.7, .42, 2.1, .3, 2.6]]) { kristal(x, -3.5, z, q, h, e, a); sil(x, z, q, -6, -3.5 + h * .7); }
  for (let i = 0; i < 4; i++) tuz.ekle(yumru(2.6, 2, .84, .22, i * 3), yer(-9 + i * 3.4, 1.72, 26, 0, 0, 0).scale(new THREE.Vector3(.92, .82, 1.72)), tuzBoya(-.5, 3.2));
  kris.ekle(pahli(12.4, 1.1, 7.6, .2), yer(-4.2, .06, 26), tuzBoya(-1.4, 1.6)); for (const s of [-1, 1]) { kristal(3, -3.6, 26 + s * 4, .75, 6.2, .1, s > 0 ? .4 : 2.7); kristal(3.9, -3.6, 26 + s * 4.6, .45, 3.4, .25, s > 0 ? .5 : 2.6); sil(3.1, 26 + s * 4.1, .8, -6, 2.2); }
  // --- değirmenler -----------------------------------------------------------
  const kanatlar = []; for (const [x, z, yn, h] of DEGIRMEN) { const y = B.y(x, z), T = (a, b, c, ry = 0) => yer(x, y, z, yn).multiply(yer(a, b, c, ry)), q = t => 1 + .035 * sin(t * 8), ust = 1.35;
    kap.ekle(donel([[-.6, t => 2.75 * q(t)], [.5, t => 2.3 * q(t)], [h * .3, t => 2 * q(t)], [h * .62, t => 1.68 * q(t)], [h * .9, t => ust * q(t)], [h, t => (ust + .16) * q(t)], [h + .2, t => (ust + .1) * q(t)]], 16), T(0, 0, 0), (p, n, c, d, t) => { const k = Math.min(1, t * 1.3), s = .5 + .5 * sin(p.y * 7 + p.x * 2); c.copy(TUZ.gul).lerp(TUZ.ak, .35 + .6 * k * (.7 + .3 * s)).multiplyScalar(.7 + .3 * k); d.setRGB(.78, .66, .52).multiplyScalar(.6 + .4 * k); if (t > .84 || (t > .26 && t < .33)) d.copy(TUZ.deniz).multiplyScalar(.7); });
    tuz.ekle(donel([[-.5, t => 3.3 + .4 * sin(t * 5 + x)], [.25, t => 2.75 + .3 * sin(t * 5 + x)], [.9, t => 2.3 + .14 * sin(t * 7)], [1.3 , 2.02]], 20), T(0, 0, 0), tuzBoya(y - .8, y + 1.3));
    kap.ekle(donel([[h + .12, 1.85], [h + .5, 1.72], [h + 1.3, 1.1], [h + 1.9, .42]], 12, h + 2.3), T(0, 0, 0), duzBoya(0xd9a4a6, 0xb2503f, .35)); tuz.ekle(yumru(1.05, 1, .5, .4, x), T(.3, h + 1.35, -.3), tuzBoya(y + h, y + h + 1.6));
    tah.ekle(pahli(1.15, 2.2, .3, .06), T(0, 1.1, 2.18), tahtaBoya(.6)); tah.ekle(pahli(1.6, .24, .5, .06), T(0, 2.3, 2.15), tahtaBoya(.9)); for (const [b, e] of [[h * .5, .4], [h * .74, .1]]) { tah.ekle(pahli(.75, .95, .25, .05), T(0, b, 1.72 - e * .2), tahtaBoya(.7, .6)); tah.ekle(pahli(1, .14, .34, .04), T(0, b - .52, 1.78 - e * .2), tahtaBoya(1)); }
    tah.ekle(pahli(.4, .4, 3, .08), T(0, h + .75, .9), tahtaBoya(.3)); sil(x, z, 2.25, -5, y + h, 'tas'); kanatlar.push({ x: x + sin(yn) * 2.45, y: y + h + .75, z: z + cos(yn) * 2.45, yn, a: x }); }
  const kn = new Yigin(); for (let i = 0; i < 6; i++) { const T = m => yer(0, 0, 0, 0, 0, i * PI / 3).multiply(m); kn.ekle(pahli(.17, 4.7, .17, .04, .6), T(yer(0, 2.4, 0)), tahtaBoya(.5)); for (let k = 0; k < 5; k++) kn.ekle(pahli(1.05 - k * .07, .07, .07, .02), T(yer(.42 - k * .03, 1.2 + k * .8, .02, 0, 0, .05)), tahtaBoya(.6)); kn.ekle(pahli(.07, 3.5, .07, .02), T(yer(.85, 2.85, .02, 0, 0, .06)), tahtaBoya(.5));
    const bz = pahli(.8, i % 3 === 1 ? 1.5 : 3.1, .05, .02, .8), P = bz.attributes.position; for (let k = 0; k < P.count; k++) P.setZ(k, P.getZ(k) + .1 + P.getX(k) * .2); kn.ekle(bz, T(yer(.42, i % 3 === 1 ? 2 : 2.8, .02, 0, 0, .05)), duzBoya(0xf2cfd0, i % 2 ? 0xe2604f : 0xf4e2bd, .3)); }
  kn.ekle(donel([[-.25, .42], [.1, .46], [.3, .3]], 10, .42), yer(0, 0, 0, 0, PI / 2), tahtaBoya(.3));
  // --- ahşap: yürüme yolu, iskele, oluk, küfeler --------------------------------
  const yol = (P, en = 1.7) => { for (let i = 0; i < P.length - 1; i++) { const [ax, az] = P[i], [bx, bz] = P[i + 1], L = hypot(bx - ax, bz - az), n = round(L / .64), a = Math.atan2(bx - ax, bz - az); for (let k = 0; k < n; k++) { if (r() < .07) continue; const t = (k + .5) / n, x = ax + (bx - ax) * t + (r() - .5) * .16, z = az + (bz - az) * t, e = .4, y0 = B.y(x - sin(a) * e, z - cos(a) * e), y1 = B.y(x + sin(a) * e, z + cos(a) * e), yn = [B.y(x + cos(a) * .8, z - sin(a) * .8), B.y(x - cos(a) * .8, z + sin(a) * .8)];
        tah.ekle(new THREE.BoxGeometry(en + r() * .4, .09, .55), yer(x, max((y0 + y1) / 2, (yn[0] + yn[1]) / 2) + .05, z, a + (r() - .5) * .09, -Math.atan2(y1 - y0, e * 2), Math.atan2(yn[0] - yn[1], 1.6)), tahtaBoya(.45 + r() * .35, .8 + r() * .35)); } } };
  yol([[45.5, -4], [39, -4.2], [28, -4.7], [18, -3.7], [8, -3.5], [-3, -3.4], [-10.5, -5]]); yol([[4.4, -5], [3.6, -11], [3, -16.8]], 1.4); yol([[17.6, -5], [17, -13.4]], 1.2); yol([[20, 1.5], [20.4, 9], [20.2, 16], [20, 23], [14.5, 27.6], [6, 26]], 1.3);
  const kazik = (x, z, h, y = B.y(x, z)) => { const e = (r() - .5) * .16; tah.ekle(pahli(.2, h, .2, .05), yer(x, y + h / 2 - .3, z, r() * 3, e, e), tahtaBoya(.7)); tuz.ekle(yumru(.17, 0, .7, .3, x), yer(x + e * h * .4, y + h - .28, z + e * h * .5), tuzBoya(y, y + h)); };
  const ip = (a, b) => { let o = a; for (let k = 1; k <= 3; k++) { const t = k / 3, q = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - sin(t * PI) * .28, a[2] + (b[2] - a[2]) * t]; tah.ekle(new THREE.CylinderGeometry(.028, .028, hypot(q[0] - o[0], q[1] - o[1], q[2] - o[2]), 3, 1, true).rotateX(PI / 2), arasi(o, q), duzBoya(0xe8d3c4, 0xc7a46f)); o = q; } };
  { let o = null; for (let x = 43; x > 16; x -= 4.4) { const z = -6.1 - (x < 30 ? .3 : 0), y = B.y(x, z); kazik(x, z, 1.35); const u = [x, y + .85, z]; if (o) ip(o, u); o = u; } }
  // iskele
  for (let k = 0; k < 11; k++) tah.ekle(pahli(2.6 + r() * .25, .12, .46, .03), yer(3 + (r() - .5) * .1, .84, -17.1 - k * .515, (r() - .5) * .05), tahtaBoya(.5 + r() * .3, .85 + r() * .3)); kutu(3, .7, -19.75, 1.3, .2, 2.8, { tur: 'ahsap' });
  for (const z of [-18.2, -20.3, -22.3]) for (const s of [-1, 1]) { const x = 3 + s * 1.2, y = B.y(x, z); tah.ekle(pahli(.24, 2.1 - y, .24, .05), yer(x, (y + 1.5) / 2, z, .2), tahtaBoya(.6)); tuz.ekle(yumru(.2, 0, .6, .3, z), yer(x, 1.6, z), tuzBoya(1, 1.7)); }
  for (const s of [-1, 1]) { ip([3 + s * 1.2, 1.35, -18.2], [3 + s * 1.2, 1.35, -20.3]); ip([3 + s * 1.2, 1.35, -20.3], [3 + s * 1.2, 1.35, -22.3]); }
  // oluk (üstünde yürünür)
  { const { a, b } = OLUK, L = hypot(a[0] - b[0], a[2] - b[2]), eg = (a[1] - b[1]) / L, ry = Math.atan2(a[0] - b[0], a[2] - b[2]), m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2], n = 8, tx = cos(ry) * .62, tz = -sin(ry) * .62; kutu(m[0], m[1] - .15, m[2], .6, .15, L / 2, { ry, egim: eg, tur: 'ahsap', kameraGecer: true });
    for (let i = 0; i < n; i++) { const P = t => [b[0] + (a[0] - b[0]) * t, b[1] + (a[1] - b[1]) * t, b[2] + (a[2] - b[2]) * t], p = P(i / n), q = P((i + 1) / n), l = hypot(L, a[1] - b[1]) / n; tah.ekle(pahli(1.3, .12, l - .04, .03), arasi(p, q).multiply(yer(0, -.1, 0)), tahtaBoya(.35, .8)); for (const s of [-1, 1]) tah.ekle(pahli(.1, .42, l - .06, .03), arasi(p, q).multiply(yer(s * .64, .06, 0, 0, 0, s * -.08)), tahtaBoya(.7));
      const x = p[0], z = p[2], y = B.y(x, z), h = p[1] - y - .15; if (h > .2) for (const s of [-1, 1]) { const u = [x + tx * s * 1.5, y - .3, z + tz * s * 1.5], w = [x + tx * s, p[1] - .1, z + tz * s]; tah.ekle(pahli(.17, .17, hypot(w[0] - u[0], w[1] - u[1], w[2] - u[2]), .04), arasi(u, w), tahtaBoya(.6)); } if (h > .2) tah.ekle(pahli(1.9, .16, .2, .04), yer(x, p[1] - .24, z, ry), tahtaBoya(.8));
      const k = sp.length / 3; for (const [e, w] of [[p, i / n], [q, (i + 1) / n]]) for (const s of [-1, 1]) { sp.push(e[0] + tx * s * .92, e[1] + .045, e[2] + tz * s * .92); sb.push(.35, .2); } si.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); } }
  const kufe = (x, z, y = B.y(x, z), s = 1) => { const f = t => 1 + .05 * sin(t * 9); tah.ekle(donel([[0, .34], [.18, t => .42 * f(t)], [.38, t => .43 * f(t + .35)], [.58, t => .5 * f(t)], [.66, .55], [.62, .46]], 18), yer(x, y - .03, z, r() * 6, 0, (r() - .5) * .1, s), tahtaBoya(.35, 1.15)); tuz.ekle(yumru(.47, 1, .75, .3, x), yer(x, y + .6 * s, z, 0, 0, 0, s), tuzBoya(y - .3, y + .8)); sil(x, z, .46 * s, y - 2, y + .75 * s, 'ahsap', { kameraGecer: true }); };
  [[33.2, -10.2], [25, -12.8], [25.7, -11.7], [5.4, -16], [-10.8, 18.6], [-10.2, 14.2], [-13.4, -1.6], [34, -.9], [18.6, 25.8], [22.6, -6.8]].forEach(a => kufe(...a)); kufe(-26.2, -13.2, 5.2); kufe(-36.6, 8.2 - 1.6, 7.2, .9);
  for (const [x, z, q] of [[24, -16.6, 1.5], [36, -12, 1.3], [-12.4, 18.6, 1.4], [27, 24, 1.7], [31, 29, 1.3], [-15.5, 3.6, 1.6], [-19, 1, 1.1], [0, -13, 1.1], [-29, 4.6, 1.3]]) { const y = B.y(x, z); tuz.ekle(donel([[-.6, t => q * (1.12 + .06 * sin(t * 4 + x))], [q * .3, t => q * (.72 + .05 * sin(t * 5))], [q * .75, q * .3]], 14, q * .95), yer(x, y, z), tuzBoya(y - 1, y + q)); sil(x, z, q * .72, y - 4, y + q * .7, 'tuz', { kameraGecer: true }); }
  // --- tuz tutmuş arabalar ----------------------------------------------------
  function araba(x, z, ry, renk, tip) { const y = B.y(x, z), n = F.normal(B.dx(x), B.dz(z)), T = new THREE.Matrix4().compose(new THREE.Vector3(x, y - .1, z), new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(n.x, n.y, n.z)).multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(0, ry, .05))), new THREE.Vector3(1, 1, 1)), K = (g, m, b) => kap.ekle(g, T.clone().multiply(m), b), bo = duzBoya(0xf0cdd0, renk, .4), ca = duzBoya(0xb890a8, 0x24465c, .3), si = duzBoya(0x8f6d86, 0x2a2630, .3), kr = duzBoya(0xfbe9e4, 0xc9b9a0, .3);
    K(pahli(1.85, .55, 4.2, .16), yer(0, .68, 0), bo); if (tip) { K(pahli(1.72, .8, 1.35, .14, .84, .8), yer(0, 1.28, .35), bo); K(pahli(1.76, .46, 1.15, .06, .86, .8), yer(0, 1.32, .35), ca); for (const s of [-1, 1]) K(pahli(.12, .42, 1.75, .04), yer(s * .84, 1.1, -1.15), bo); K(pahli(1.75, .42, .12, .04), yer(0, 1.1, -2.02), bo); tuz.ekle(yumru(.85, 1, .55, .35, x), T.clone().multiply(yer(0, 1.05, -1.15)), tuzBoya(y, y + 1.4)); }
    else { K(pahli(1.7, .72, 2.3, .16, .8, .72), yer(0, 1.24, -.2), bo); K(pahli(1.75, .4, 2.05, .06, .84, .76), yer(0, 1.24, -.2), ca); K(pahli(1.55, .42, 2.42, .06, .84, .76), yer(0, 1.24, -.2), ca); K(pahli(1.3, .3, .5, .06), yer(.05, 1.72, -.4), duzBoya(0xf3dcda, 0xb98a55)); }
    for (const sx of [-1, 1]) for (const sz of [-1.32, 1.32]) { K(new THREE.CylinderGeometry(.4, .4, .26, 12).rotateZ(PI / 2), yer(sx * .82, .4, sz), si); K(new THREE.CylinderGeometry(.2, .22, .28, 8).rotateZ(PI / 2), yer(sx * .84, .4, sz), kr); K(pahli(.26, .14, 1.05, .05), yer(sx * .88, .86, sz), bo); }
    for (const s of [-1, 1]) { K(pahli(1.92, .18, .24, .06), yer(0, .5, s * 2.1), kr); for (const q of [-.62, .62]) K(new THREE.CylinderGeometry(.16, .18, .12, 10).rotateX(PI / 2), yer(q, .78, s * 2.1), s > 0 ? duzBoya(0xffece0, 0xffe2a8, .1) : duzBoya(0xe59aa0, 0xc23a34, .1)); }
    for (let i = 0; i < 7; i++) tuz.ekle(yumru(.3 + r() * .3, 0, .42, .35, i + x), T.clone().multiply(yer((r() - .5) * 1.5, i < 3 ? (tip ? 1.62 : 1.62) : .98, i < 3 ? (r() - .4) * 1.1 : 1.2 + r() * .8)), tuzBoya(y - .4, y + 1.5)); for (let i = 0; i < 8; i++) { const a = i / 8 * PI * 2; tuz.ekle(yumru(.5 + r() * .25, 0, .55, .35, i), T.clone().multiply(yer(sin(a) * 1.05, .05, cos(a) * 2.1)), tuzBoya(y - .6, y + .8)); } for (let i = 0; i < 4; i++) kris.ekle(kristalG(.09, .3 + r() * .4), T.clone().multiply(yer((r() - .5) * 1.3, .9, 1 + r(), r() * 6, .3)), kristalBoya);
    kutu(x, y + .55, z, .98, .55, 2.2, { ry, kameraGecer: true }); kutu(x + sin(ry) * (tip ? .35 : -.2), y + .8, z + cos(ry) * (tip ? .35 : -.2), .8, .85, tip ? .65 : 1.1, { ry, kameraGecer: true }); }
  araba(32.2, -8.6, 1.15, 0xd8573f, 1); araba(25.5, 27.5, .55, 0x3f8f94, 0); araba(-6.6, -14.4, 1.9, 0xe0a63c, 0); araba(9.2, 30.6, 2.5, 0x8a4f7d, 1);
  // --- fenerler --------------------------------------------------------------
  const camG = [], isik = []; const lamba = M.parlak(0xffb765, 1).clone(); lamba.emissiveIntensity = .35;
  for (const [x, z, yy] of FENER) { const y = yy ?? B.y(x, z), a = Math.atan2(-x, -4 - z), dx = sin(a) * .55, dz = cos(a) * .55; tah.ekle(pahli(.2, 3, .2, .05, .7), yer(x, y + 1.4, z, a), tahtaBoya(.6)); tah.ekle(pahli(.12, .12, .95, .03), yer(x + dx * .6, y + 2.75, z + dz * .6, a, -.12), tahtaBoya(.8)); tuz.ekle(yumru(.36, 1, .6, .35, x), yer(x, y + .05, z), tuzBoya(y - .3, y + .5));
    const fy = y + 2.25; kap.ekle(donel([[.24, .27], [.32, .2], [.42, .07]], 8, .46), yer(x + dx, fy, z + dz), duzBoya(0xe9b9b4, 0x8a5a34)); kap.ekle(donel([[-.3, .12], [-.26, .22], [-.2, .2]], 8), yer(x + dx, fy, z + dz), duzBoya(0xe9b9b4, 0x8a5a34)); camG.push(donel([[-.22, .15], [0, .21], [.24, .17]], 8, .25).applyMatrix4(yer(x + dx, fy, z + dz))); sil(x, z, .14, y - 2, y + 2.8, 'ahsap', { kameraGecer: true }); const [wx, wz] = W(x + dx, z + dz); isik.push(G.gok.isik?.({ x: wx, y: fy, z: wz, renk: 0xffb765, guc: .3, menzil: 9, titre: .5 }) || {}); }
  // renkli köşesiz ışıklar: mağara kristalleri, çan önü
  const [cx, cz] = W(mx + 2, mz + 1); G.gok.isik?.({ x: cx, y: -.6, z: cz, renk: 0xff9ec0, guc: 1.1, menzil: 13, hale: 0 }); { const [x, z] = W(-1.5, 26); G.gok.isik?.({ x, y: -1.4, z, renk: 0x86e6e0, guc: .6, menzil: 8, hale: 0 }); } const [bx, bz] = W(CAN.x + 1.5, CAN.z); const canIsik = G.gok.isik?.({ x: bx, y: CAN.y + 2.6, z: bz, renk: 0xffb0b8, guc: .7, menzil: 14, hale: 0 }) || {};
  // --- birleştir --------------------------------------------------------------
  const ekle = (geo, mat, golge) => { const m = new THREE.Mesh(geo, mat); m.castShadow = !!golge; m.receiveShadow = true; g.add(m); return m; };
  const mt = canlandir(M.al('tuz', { vc: 1, leke: .25 }), { oz: .07 }), mk = canlandir(M.al('tuz', { vc: 1, duz: 1, leke: .15, puruz: .3 }), { oz: .16 }), ma = canlandir(M.al('ahsap', { vc: 1, duz: 1, renk: 0xffffff, leke: .3 })), mb = canlandir(M.al('boya', { vc: 1, duz: 1, leke: .2 }), { oz: .04 }), mkn = canlandir(M.al('boya', { vc: 1, duz: 1, leke: 0 }), { oz: .05 });
  ekle(tuz.bitir(), mt, 1); ekle(kris.bitir(), mk, 1); ekle(kap.bitir(), mb, 1); ekle(tah.bitir(), ma, 1); ekle(mergeGeometries(camG.map(q => { q.deleteAttribute('uv'); return q; })), lamba);
  { const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(sp, 3)); q.setAttribute('bilgi', new THREE.Float32BufferAttribute(sb, 2)); q.setIndex(si); g.add(new THREE.Mesh(q, suMalzeme(G))); }
  const pervane = new THREE.InstancedMesh(kn.bitir(), mkn, 3); pervane.frustumCulled = false; pervane.castShadow = true; g.add(pervane);
  // --- sallar: çekikte lagün dibine oturur, orta denizde basamak olur
  const salG = yuksek => { const s = new Yigin(), e = yuksek ? 1.3 : 1.5; for (let k = 0; k < 6; k++) s.ekle(pahli(e * 2, .16, e * .32, .04), yer((k % 2 - .5) * .1, -.09, -e + e * (k + .5) / 3), tahtaBoya(.35 + (k % 3) * .15, 1.1)); for (const q of [-1, 1]) { s.ekle(new THREE.CylinderGeometry(.27, .27, e * 1.9, 10).rotateX(PI / 2), yer(q * (e - .35), -.42, 0), duzBoya(0xc98a86, 0xb5553c, .5)); s.ekle(pahli(e * 2.05, .1, .14, .03), yer(0, .0, q * (e - .25)), tahtaBoya(.9)); s.ekle(pahli(.16, .34, .16, .04), yer(q * (e - .12), .1, -e + .15), tahtaBoya(.6)); }
    if (yuksek) { s.ekle(pahli(e * 2.05, .14, e * 2.05, .03), yer(0, -1.55, 0), tahtaBoya(.3)); for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) s.ekle(pahli(e * .92, .98, e * .92, .06), yer(a * e * .47, -.98 + .32, b * e * .47, a * .04), (a + b) ? tahtaBoya(.5, 1) : duzBoya(0xe6b4b2, 0x3f8f94, .4)); } return s.bitir(); };
  const s1 = salG(false), s2 = salG(true), dip = min(B.y(2, -25.4), B.y(.5, -29.8), B.y(-1.6, -33.6)) + .1;
  const SAL = [[2, -25.4, 1.5, .35, .35, s1], [.5, -29.8, 1.5, .35, .35, s1], [-1.6, -33.6, 1.3, .85, 1.35, s2]].map(([x, z, h, hy, bord, geo]) => { const m = ekle(geo, mb, 1), c = F.yuzen({ x: B.dx(x), y: 0, z: B.dz(z), hx: h, hy, hz: h, bord, altMin: dip + hy, tur: 'ahsap', kameraGecer: true }); return { m, c, x, z }; });
  // --- mağara kapağı: deniz inince ağırlığı boşalır, zincirle yukarı kalkar (yalnız görsel; asıl engel ağzın su altında kalması)
  const kp = new Yigin(); for (let i = 0; i < 6; i++) kp.ekle(pahli(.16, 2.8 + (i % 2) * .16, .76, .04), yer(0, 0, -2 + i * .8), tahtaBoya(.55, .75 + (i % 3) * .14)); for (const y of [-.9, .9]) kp.ekle(pahli(.14, .2, 4.8, .04), yer(.14, y, 0), duzBoya(0xc79a98, 0x9a6b3c)); const kapak = ekle(kp.bitir(), mb, 1); kapak.position.set(2.5, 0, 26);
  const cv = new Yigin(); cv.ekle(new THREE.TorusGeometry(.75, .09, 6, 18), yer(0, 0, 0, PI / 2), tahtaBoya(.5)); for (let i = 0; i < 4; i++) cv.ekle(pahli(.09, 1.9, .09, .02), yer(0, 0, 0, PI / 2, 0, i * PI / 4), tahtaBoya(.5)); const cark = ekle(cv.bitir(), mb, 1); cark.position.set(2.75, 3.95, 27.2);
  { const s = new Yigin(); for (const z of [23.3, 28.7]) s.ekle(pahli(.42, 8.2, .42, .08), yer(2.75, .4, z), tahtaBoya(.6)); s.ekle(pahli(.5, .45, 6.6, .08), yer(2.75, 4.3, 26), tahtaBoya(.8)); s.ekle(pahli(.3, .3, 5.4, .06), yer(2.75, -.05, 26), tahtaBoya(.6)); ekle(s.bitir(), mb, 1); for (const z of [23.3, 28.7]) sil(2.75, z, .3, -6, 4.5, 'ahsap', { kameraGecer: true }); }
  // --- canlanınca çıkan deniz börülcesi (tuzcul bitki)
  const ot = new Yigin(); for (let i = 0; i < 5; i++) { const a = i * 2.4, e = .15 + (i % 3) * .14; ot.ekle(donel([[0, .03], [.2 + (i % 3) * .08, .055]], 3, .42 + (i % 3) * .09), yer(sin(a) * .1, 0, cos(a) * .1, a, e), duzBoya(0x8fd39a, i % 3 ? 0x63c98f : 0xe0566e, .5)); }
  const otlar = new THREE.InstancedMesh(ot.bitir(), canlandir(M.al('boya', { vc: 1, leke: 0 }), { oz: .12, buyu: true }), 110); { let n = 0; const m = new THREE.Matrix4(); for (let i = 0; i < 1400 && n < 110; i++) { const a = r() * 6.283, d = 6 + r() * 36, x = cos(a) * d, z = sin(a) * d, y = B.y(x, z); if (y < -.6 || y > 4.6 || kapali(x, z, .4) || (Math.abs(z + 4.1) < 1.3 && x > -12)) continue; otlar.setMatrixAt(n++, m.copy(yer(x, y - .03, z, r() * 6, 0, 0, .8 + r() * 1.3))); } otlar.count = n; } otlar.frustumCulled = false; g.add(otlar);
  // --- canlanma ---------------------------------------------------------------
  U.m.value.set(B.dx(CAN.x), 0, B.dz(CAN.z)); let can = 0, dalga = false, hiz = .22; const Mt = new THREE.Matrix4();
  const uygula = k => { can = k; lamba.emissiveIntensity = .35 + 3 * k; isik.forEach((i, n) => i.guc = .3 + 1.1 * min(1, max(0, k * 2 - n * .12))); canIsik.guc = .7 + .8 * k; };
  G.on('can', e => { if (e?.bolge === 'tuzla') { dalga = true; U.r.value = 0; } });
  G.on('basla', () => { dalga = false; const k = G.durum.canlar?.tuzla ? 1 : 0; U.r.value = k ? 300 : -10; otlar.visible = !!k; uygula(k); hiz = k ? 1.05 : .22; });
  otlar.visible = false; uygula(0);
  return { SAL, guncelle(dt, t) {
    if (dalga) { otlar.visible = true; U.r.value += dt * (6 + U.r.value * .28); uygula(min(1, U.r.value / 80)); if (U.r.value > 130) { U.r.value = 300; dalga = false; } }
    hiz += ((can > .3 ? 1.05 : .22) - hiz) * min(1, dt * .6); for (let i = 0; i < 3; i++) { const k = kanatlar[i]; k.a += hiz * dt * (1 + i * .13); Mt.makeRotationFromEuler(E.set(-.06, k.yn, 0, 'YXZ')).multiply(Rz.makeRotationZ(k.a)).setPosition(k.x, k.y, k.z); pervane.setMatrixAt(i, Mt); } pervane.instanceMatrix.needsUpdate = true;
    for (const { m, c, x, z } of SAL) { m.position.set(x, c.y + c.hy, z); const y = c.y > c.altMin + .02 ? 1 : 0; m.rotation.set(sin(t * .9 + x) * .025 * y, 0, cos(t * .8 + z) * .025 * y); }
    const ac = min(1, max(0, -G.gelgit.seviye / 4)); kapak.position.y = -1.9 + ac * 2.95; cark.rotation.x = ac * 7; } };
}
// Aynalayıp içe bakan yüzey yapar (mağara içi)
const tersle = g => { g.scale(1, 1, -1).computeVertexNormals(); return g; };
const E = new THREE.Euler(), Rz = new THREE.Matrix4();
