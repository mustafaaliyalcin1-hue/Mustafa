// Gövde zırhı: baldır, uyluk, bel, göğüs-sırt, omuz. Tek çizim: 10 kemik, plakalar yerden kalkıp bedene oturur (yörünge gölgelendiricide, bkz. acilis/ucus.js).
// Beden yalnız baştan kestirilir: boyun başın altında, gövde yönü başın yatay yönünü ağırca izler, bacaklar boya göre bükülür (oturana diz kırılır).
import * as THREE from 'three';
import { levha, YOL, TON, birlestir, boya } from './plaka.js';
import { ucanMalzeme, ucusYaz } from '../acilis/ucus.js';

const DER = Math.PI / 180, K = { govde: 0, kalca: 1, uyluk: [2, 5], baldir: [3, 6], ayak: [4, 7], omuz: [8, 9] }; // ikililer: [sol, sağ]
// 1.60 göz yüksekliğinde ayakta duran bedenin kemik yerleri (kök çerçevesi: yer y=0, -z ön). Yalnız uçuş başlangıçları bununla hesaplanır.
const SHOULDER = 1.4, HIP = 0.9, DUR = { 0: [0, SHOULDER, 0], 1: [0, HIP, 0], 2: [-0.095, HIP, 0], 3: [-0.1, 0.49, -0.02], 4: [-0.1, 0.075, 0], 5: [0.095, HIP, 0], 6: [0.1, 0.49, -0.02], 7: [0.1, 0.075, 0], 8: [-0.185, SHOULDER - 0.01, 0.005], 9: [0.185, SHOULDER - 0.01, 0.005] };
// Gruplar: [başlangıç, grup içi yayılma, uçuş süresi]. Kilit anı = başlangıç + yayılma + süre.
export const GRUP = { baldir: [0, 0.5, 1.0], uyluk: [0.75, 0.5, 1.05], bel: [1.5, 0.45, 1.1], gogus: [2.25, 0.5, 1.15], omuz: [3.1, 0.35, 1.05] };
export const KILIT = Object.fromEntries(Object.entries(GRUP).map(([k, [a, b, c]]) => [k, a + b + c])), GOVDE_SON = KILIT.omuz;

function plakalar() {
  const L = [], _m = new THREE.Matrix4(), _r = new THREE.Matrix4(), _t = new THREE.Vector3(), _d = new THREE.Vector3(), _u = new THREE.Vector3(0, 1, 0), _p = new THREE.Vector3(), _n = new THREE.Vector3();
  const sayac = {};
  // φ: öne göre açı (+ sağa), R: eksenden uzaklık, merkez [x,z] eksenin yeri, y: kemikten yükseklik, egim +: üstü içe yatar, don: yüzeyinde dönme
  function koy(grup, kemik, { f = 0, R, y = 0, x = 0, z = 0, egim = 0, yan = 0, yol, buk = R, sira = 0.5, ince = false, ...o }) {
    const a = f * DER; _d.set(Math.sin(a), 0, -Math.cos(a)); _t.crossVectors(_d, _u); _m.makeBasis(_t, _d, _u).setPosition(x + _d.x * R, y, z + _d.z * R);
    if (egim) _m.multiply(_r.makeRotationX(egim * DER)); if (yan) _m.multiply(_r.makeRotationY(yan * DER));
    const g = levha({ yol, buk, kemik, mat: _m, ...o }); g.computeBoundingBox(); g.boundingBox.getCenter(_p); _n.set(0, 1, 0).transformDirection(_m);
    const [an, yay, sure] = GRUP[grup], B = DUR[kemik], son = [_p.x + B[0], _p.y + B[1], _p.z + B[2]], n = sayac[grup] = (sayac[grup] || 0) + 1;
    // halkadan kalkış: son yerine göre 40–75° geriden, aynı yöne dönerek; kavis görüşün alt/yan kenarından geçsin
    let th = Math.atan2(son[0], -son[2] + 1e-4); const yon = (Math.abs(son[0]) > 0.02 ? son[0] : n & 1 ? 1 : -1) > 0 ? 1 : -1, r1 = (n * 0.618) % 1, r2 = (n * 0.381) % 1, arka = Math.abs(th) > 1.9, ust = grup === 'gogus' || grup === 'omuz';
    const t0 = yon * (arka ? 1.9 : 0.85 + r1 * 0.9), R0 = 0.7 + r2 * 0.1, tm = yon * (arka ? 1.0 + r1 * 0.5 : 0.42 + r1 * 0.5), Rm = ust ? 0.92 + r2 * 0.2 : 0.95 + r2 * 0.25, ym = ust ? (grup === 'omuz' ? 1.3 : 1.14) + r1 * 0.18 : grup === 'bel' ? 1.05 + r2 * 0.25 : 0.86 + r2 * 0.3; // kavisin orta noktası: düz bakanın görüş alanının alt/yan kenarı
    const bas = [Math.sin(t0) * R0, -0.04, -Math.cos(t0) * R0], orta = [Math.sin(tm) * Rm, ym, -Math.cos(tm) * Rm].map((m, i) => 2 * m - 0.5 * (bas[i] + son[i]));
    ucusYaz(g, { merkez: _p.toArray(), son, bas, orta, dis: _n.toArray(), don: [0.5 - r1, 0.6 + r2, r1 - 0.3, yon * (2.2 + r1 * 2.2)], an: an + yay * Math.min(1, Math.max(0, sira)) * (0.75 + 0.25 * r2), sure, pay: 0.035 + r1 * 0.015 });
    g.userData.ince = ince; L.push(g);
  }
  // iki yana aynı plaka: kemik [sol, sağ] ikilisi ya da tek kemik
  const ikiz = (grup, kemik, o) => { for (const s of [-1, 1]) koy(grup, Array.isArray(kemik) ? kemik[s > 0 ? 1 : 0] : kemik, { ...o, f: (o.f || 0) * s, x: (o.x || 0) * s, yan: (o.yan || 0) * s, yol: s > 0 ? o.yol : o.yol.map(([a, b]) => [-a, b]), damar: (o.damar || []).map(([p, q, w]) => s > 0 ? [p, q, w] : [[-p[0], p[1]], [-q[0], q[1]], w]) }); };
  const G = TON.govde, A = TON.acik, KY = TON.koyu;

  // ---- ayak ve baldır (diz kemiği: 0 diz, -0.415 bilek)
  ikiz('baldir', K.ayak, { R: 0.045, z: -0.07, y: -0.034, egim: 80, buk: 0.055, yol: [[-0.032, -0.07], [0.036, -0.07], [0.056, -0.03], [0.054, 0.03], [0.036, 0.065], [-0.034, 0.065], [-0.052, 0.03], [-0.052, -0.035]], kal: 0.012, pah: 0.006, ton: G, sira: 0, damar: [[[-0.022, 0.05], [0.026, 0.05], 0.004]] });
  ikiz('baldir', K.ayak, { R: 0.05, z: -0.012, y: 0.012, egim: 62, buk: 0.062, yol: YOL.yamuk(0.092, 0.07, 0.07), kal: 0.01, pah: 0.005, ton: KY, kenarTon: G, sira: 0.1 });
  ikiz('baldir', K.ayak, { f: 180, R: 0.055, z: 0.0, y: 0.0, yol: YOL.dik(0.1, 0.085, 0.02), kal: 0.01, pah: 0.005, ton: G, sira: 0.15 });
  ikiz('baldir', K.baldir, { R: 0.066, y: -0.235, egim: 3, yol: [[-0.042, -0.15], [0.042, -0.15], [0.062, -0.02], [0.056, 0.105], [0.028, 0.14], [-0.028, 0.14], [-0.056, 0.105], [-0.062, -0.02]], kal: 0.014, pah: 0.007, ton: G, sira: 0.35, damar: [[[0, -0.12], [0, 0.05], 0.004], [[0, 0.05], [0.03, 0.095], 0.004], [[0, 0.05], [-0.03, 0.095], 0.004]] });
  ikiz('baldir', K.baldir, { f: 82, R: 0.07, y: -0.215, yol: [[-0.036, -0.14], [0.03, -0.14], [0.045, 0.03], [0.03, 0.13], [-0.034, 0.1]], kal: 0.01, pah: 0.005, ton: KY, kenarTon: A, sira: 0.5 });
  ikiz('baldir', K.baldir, { f: -82, R: 0.066, y: -0.225, yol: [[-0.03, -0.13], [0.036, -0.13], [0.034, 0.09], [-0.03, 0.115]], kal: 0.009, pah: 0.005, ton: KY, kenarTon: G, sira: 0.55 });
  ikiz('baldir', K.baldir, { f: 180, R: 0.078, z: 0.002, y: -0.16, egim: -3, yol: [[-0.03, -0.17], [0.03, -0.17], [0.066, -0.02], [0.056, 0.1], [-0.056, 0.1], [-0.066, -0.02]], kal: 0.013, pah: 0.007, ton: G, sira: 0.6 });
  ikiz('baldir', K.baldir, { R: 0.074, y: 0.0, z: -0.004, yol: YOL.dik(0.1, 0.105, 0.032), kal: 0.022, pah: 0.012, ton: A, kenarTon: G, sira: 0.9, damar: [[[-0.018, -0.008], [0.018, -0.008], 0.005]], damarTon: TON.amber });

  // ---- uyluk (kalça kemiği: 0 kalça, -0.41 diz)
  ikiz('uyluk', K.uyluk, { f: 6, R: 0.092, y: -0.215, egim: -3, yol: [[-0.05, -0.135], [0.058, -0.15], [0.088, -0.02], [0.084, 0.11], [0.03, 0.155], [-0.05, 0.12], [-0.072, 0.02]], kal: 0.016, pah: 0.008, ton: G, sira: 0.3, damar: [[[-0.03, -0.1], [-0.045, 0.03], 0.004], [[-0.045, 0.03], [0.012, 0.11], 0.004]] });
  ikiz('uyluk', K.uyluk, { f: 84, R: 0.094, y: -0.2, yol: [[-0.03, -0.16], [0.045, -0.13], [0.06, 0.03], [0.035, 0.14], [-0.04, 0.12], [-0.048, -0.02]], kal: 0.015, pah: 0.008, ton: A, kenarTon: G, sira: 0.6, damar: [[[0.004, -0.11], [0.014, 0.06], 0.004]] });
  ikiz('uyluk', K.uyluk, { f: -70, R: 0.083, y: -0.25, yol: YOL.dik(0.085, 0.19, 0.02), kal: 0.008, pah: 0.004, ton: KY, kenarTon: G, sira: 0.4 });
  ikiz('uyluk', K.uyluk, { f: 180, R: 0.094, y: -0.215, yol: [[-0.06, -0.15], [0.06, -0.15], [0.08, 0], [0.06, 0.14], [-0.06, 0.14], [-0.08, 0]], kal: 0.013, pah: 0.007, ton: G, sira: 0.8 });
  ikiz('uyluk', K.uyluk, { f: 0, R: 0.083, y: -0.365, yol: YOL.dik(0.125, 0.036, 0.01), kal: 0.014, pah: 0.006, ton: KY, kenarTon: A, sira: 1 });

  // ---- bel (kalça kemiği): kemer, yan etekler, karın sıraları
  koy('bel', K.kalca, { R: 0.16, z: 0.035, y: 0.075, yol: [[-0.045, -0.055], [0.045, -0.055], [0.062, 0.0], [0.05, 0.042], [-0.05, 0.042], [-0.062, 0.0]], kal: 0.022, pah: 0.01, ton: A, kenarTon: G, sira: 0.1, damar: [[[-0.022, 0.006], [0.022, 0.006], 0.006]], damarTon: TON.amber });
  ikiz('bel', K.kalca, { f: 42, R: 0.16, x: 0.008, z: 0.035, y: 0.075, yol: YOL.dik(0.125, 0.062, 0.014), kal: 0.015, pah: 0.007, ton: G, sira: 0.25, damar: [[[-0.045, 0.014], [0.04, 0.014], 0.003]] });
  ikiz('bel', K.kalca, { f: 92, R: 0.165, x: 0.0, z: 0.02, y: 0.075, yol: YOL.dik(0.13, 0.066, 0.014), kal: 0.014, pah: 0.007, ton: KY, kenarTon: G, sira: 0.4 });
  ikiz('bel', K.kalca, { f: 145, R: 0.15, x: 0.02, z: 0.0, y: 0.075, yol: YOL.dik(0.14, 0.066, 0.014), kal: 0.014, pah: 0.007, ton: G, sira: 0.5 });
  ikiz('bel', K.kalca, { f: 62, R: 0.172, x: 0.01, z: 0.02, y: -0.02, egim: 8, yol: [[-0.055, 0.06], [-0.05, -0.05], [0.01, -0.095], [0.06, -0.07], [0.065, 0.05]], kal: 0.014, pah: 0.007, ton: G, sira: 0.6, damar: [[[-0.03, -0.035], [0.01, -0.065], 0.004], [[-0.03, -0.035], [-0.033, 0.03], 0.004]] });
  for (let i = 0; i < 3; i++) { const y = 0.14 + i * 0.056, d = i * 0.004;
    koy('bel', K.kalca, { R: 0.17 + d, z: 0.05, y, egim: -5, yol: [[-0.052, -0.03], [0.052, -0.03], [0.064, 0.0], [0.056, 0.032], [-0.056, 0.032], [-0.064, 0.0]], kal: 0.014, pah: 0.007, ton: i === 1 ? A : G, kenarTon: i === 1 ? G : A, sira: 0.6 + i * 0.15 });
    ikiz('bel', K.kalca, { f: 42, R: 0.165 + d, z: 0.043, y: y + 0.006, egim: -4, yol: YOL.dik(0.105, 0.05, 0.012), kal: 0.01, pah: 0.005, ton: KY, kenarTon: G, sira: 0.65 + i * 0.13 }); }
  ikiz('bel', K.kalca, { f: 95, R: 0.155, z: 0.015, y: 0.2, yol: YOL.dik(0.14, 0.17, 0.03), kal: 0.01, pah: 0.006, ton: KY, kenarTon: G, sira: 0.9 });
  for (let i = 0; i < 3; i++) koy('bel', K.kalca, { f: 180, R: 0.13, y: 0.14 + i * 0.058, yol: YOL.yamuk(0.13 + i * 0.012, 0.15 + i * 0.012, 0.05), kal: 0.014, pah: 0.007, ton: i & 1 ? KY : G, sira: 0.7 + i * 0.12 });

  // ---- göğüs ve sırt (omuz çizgisi kemiği: aşağı -y). Göğüs üstü içe yatar: aşağı bakan kendi göğsünü görür
  ikiz('gogus', K.govde, { f: 33, R: 0.185, x: 0.006, z: 0.052, y: -0.135, egim: 15, yol: [[-0.082, -0.07], [-0.04, -0.098], [0.05, -0.088], [0.094, -0.03], [0.09, 0.055], [0.045, 0.1], [-0.05, 0.088], [-0.084, 0.05]], kal: 0.022, pah: 0.009, ton: G, kenarTon: G, sira: 0.25, damar: [[[-0.062, -0.045], [-0.03, -0.07], 0.005], [[-0.03, -0.07], [0.045, -0.062], 0.005], [[-0.062, -0.045], [-0.062, 0.03], 0.005]] });
  koy('gogus', K.govde, { R: 0.18, z: 0.05, y: -0.13, egim: 15, yol: [[-0.014, -0.11], [0.014, -0.11], [0.022, 0.02], [0.034, 0.085], [-0.034, 0.085], [-0.022, 0.02]], kal: 0.026, pah: 0.007, ton: KY, kenarTon: G, sira: 0.6, damar: [[[0, -0.085], [0, 0.02], 0.007], [[-0.016, 0.05], [0, 0.02], 0.004], [[0.016, 0.05], [0, 0.02], 0.004]] });
  ikiz('gogus', K.govde, { f: 36, R: 0.135, x: 0.03, z: 0.04, y: -0.025, egim: 52, yol: [[-0.07, -0.035], [0.06, -0.04], [0.078, 0.012], [0.03, 0.05], [-0.055, 0.04]], kal: 0.014, pah: 0.006, ton: G, kenarTon: G, sira: 0.8 }); // köprücük
  ikiz('gogus', K.govde, { f: 88, R: 0.165, x: 0.006, z: 0.02, y: -0.2, yol: [[-0.07, -0.08], [0.06, -0.09], [0.07, 0.05], [0.02, 0.085], [-0.065, 0.06]], kal: 0.013, pah: 0.007, ton: KY, kenarTon: G, sira: 0.5, damar: [[[-0.035, -0.03], [0.03, -0.035], 0.004], [[-0.035, 0], [0.03, -0.005], 0.004]] });
  ikiz('gogus', K.govde, { f: 148, R: 0.16, x: 0.016, z: 0.0, y: -0.12, egim: 6, yol: [[-0.085, -0.1], [0.06, -0.13], [0.082, 0.06], [0.03, 0.11], [-0.075, 0.075]], kal: 0.02, pah: 0.01, ton: G, sira: 0.7 });
  for (let i = 0; i < 4; i++) koy('gogus', K.govde, { f: 180, R: 0.15, y: -0.03 - i * 0.068, yol: YOL.dik(0.05 + (i === 1 ? 0.01 : 0), 0.058, 0.012), kal: 0.026, pah: 0.011, ton: i & 1 ? KY : A, kenarTon: G, sira: 0.55 + i * 0.12, damar: [[[-0.008, 0], [0.008, 0], 0.005]] });
  // boyunluk: görüşün altında kalan halka
  ikiz('gogus', K.govde, { f: 40, R: 0.085, y: 0.03, z: 0.0, egim: -12, yol: [[-0.06, -0.03], [0.058, -0.03], [0.062, 0.03], [-0.05, 0.014]], kal: 0.012, pah: 0.005, ton: KY, kenarTon: G, sira: 0.95 });
  ikiz('gogus', K.govde, { f: 128, R: 0.088, y: 0.035, egim: -8, yol: YOL.dik(0.135, 0.07, 0.014), kal: 0.012, pah: 0.006, ton: G, sira: 1 });

  // ---- omuz (omuz başı kemiği): üstten dışa üç kat
  ikiz('omuz', K.omuz, { f: 90, R: 0.07, x: 0.0, y: 0.005, egim: 58, buk: 0.09, yol: [[-0.082, -0.05], [0.082, -0.05], [0.09, 0.02], [0.055, 0.07], [-0.055, 0.07], [-0.09, 0.02]], kal: 0.024, pah: 0.012, ton: G, sira: 0.1, damar: [[[-0.05, -0.018], [0.05, -0.018], 0.005]] });
  ikiz('omuz', K.omuz, { f: 90, R: 0.082, x: 0.0, y: -0.07, egim: 20, buk: 0.088, yol: [[-0.074, -0.042], [0.074, -0.042], [0.092, 0.01], [0.08, 0.042], [-0.08, 0.042], [-0.092, 0.01]], kal: 0.018, pah: 0.009, ton: A, kenarTon: G, sira: 0.5 });
  ikiz('omuz', K.omuz, { f: 90, R: 0.074, x: -0.002, y: -0.15, egim: 6, buk: 0.08, yol: [[-0.045, -0.055], [0.045, -0.055], [0.076, 0.02], [0.066, 0.042], [-0.066, 0.042], [-0.076, 0.02]], kal: 0.015, pah: 0.008, ton: G, sira: 0.8, damar: [[[0, -0.03], [0, 0.015], 0.004]] });
  ikiz('omuz', K.omuz, { f: 8, R: 0.07, x: 0.01, y: -0.06, egim: 14, buk: 0.07, yol: YOL.dik(0.075, 0.09, 0.02), kal: 0.01, pah: 0.006, ton: KY, kenarTon: G, sira: 0.9 });
  ikiz('omuz', K.omuz, { f: 172, R: 0.07, x: 0.01, y: -0.06, egim: 14, buk: 0.07, yol: YOL.dik(0.075, 0.09, 0.02), kal: 0.01, pah: 0.006, ton: KY, kenarTon: G, sira: 0.95 });
  // kasık ve kalça boşluğu
  koy('bel', K.kalca, { R: 0.13, z: 0.03, y: -0.03, egim: -10, yol: [[-0.03, -0.075], [0.03, -0.075], [0.055, 0.045], [-0.055, 0.045]], kal: 0.014, pah: 0.007, ton: G, sira: 0.55, damar: [[[0, -0.045], [0, 0.01], 0.004]] });
  ikiz('bel', K.kalca, { f: 158, R: 0.135, x: 0.03, z: 0.0, y: -0.02, egim: 6, yol: [[-0.07, 0.055], [-0.05, -0.07], [0.05, -0.08], [0.075, 0.055]], kal: 0.014, pah: 0.007, ton: KY, kenarTon: G, sira: 0.65 });
  return L;
}
// İç giysi: plakaların altındaki koyu doku. Halkayla birlikte aşağıdan yukarı örülür (yukKes), aralıkları kapatır ve arkadaki plakaların gövdenin içinden görünmesini önler.
const GIYSI = 2.2; // plaka.js'te 'koyu' sayılır, buradaki ek gölgelendirme ayırt eder
function boru(kemik, H, n = 14) { // H: [y, rx, rz, cx, cz] halkaları; son halkanın yarıçapı küçükse kendiliğinden kapanır
  const P = [], N = [], nok = (h, i) => { const a = i / n * Math.PI * 2; return [h[3] + Math.cos(a) * h[1], h[0], h[4] + Math.sin(a) * h[2]]; }, dik = (j, i) => { const a = i / n * Math.PI * 2, A = H[Math.max(0, j - 1)], B = H[Math.min(H.length - 1, j + 1)], e = ((A[1] + A[2]) - (B[1] + B[2])) / 2 / ((B[0] - A[0]) || 1e-4), h = H[j], x = Math.cos(a) / Math.max(h[1], 0.01), z = Math.sin(a) / Math.max(h[2], 0.01), u = Math.hypot(x, z), v = Math.hypot(1, e); return [x / u / v, e / v, z / u / v]; };
  for (let j = 0; j < H.length - 1; j++) for (let i = 0; i < n; i++) for (const [a, b] of [[j, i], [j + 1, i], [j + 1, i + 1], [j, i], [j + 1, i + 1], [j, i + 1]]) { P.push(...nok(H[a], b)); N.push(...dik(a, b)); }
  const g = new THREE.BufferGeometry(), c = P.length / 3; g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('aTon', new THREE.BufferAttribute(new Float32Array(c).fill(GIYSI), 1)); g.setAttribute('aKemik', new THREE.BufferAttribute(new Float32Array(c).fill(kemik), 1));
  return ucusYaz(g, { merkez: [0, 0, 0], son: [0, 0, 0], bas: [0, 0, 0], orta: [0, 0, 0], dis: [0, 0, 0], don: [0, 1, 0, 0], an: -1e3, sure: 1 });
}
function giysi() {
  const L = [boru(K.kalca, [[-0.09, 0.02, 0.02, 0, 0], [-0.085, 0.1, 0.075, 0, 0], [-0.02, 0.158, 0.105, 0, 0.005], [0.08, 0.148, 0.103, 0, 0.005], [0.19, 0.135, 0.1, 0, 0.005], [0.27, 0.142, 0.106, 0, 0.005]], 18),
    boru(K.govde, [[-0.235, 0.142, 0.106, 0, 0.005], [-0.12, 0.155, 0.115, 0, 0.005], [-0.04, 0.16, 0.1, 0, 0.005], [0.0, 0.135, 0.08, 0, 0.005], [0.03, 0.075, 0.062, 0, 0.002], [0.055, 0.054, 0.056, 0, -0.004], [0.085, 0.05, 0.053, 0, -0.012], [0.086, 0.001, 0.001, 0, -0.012]], 18)];
  for (let s = 0; s < 2; s++) L.push(
    boru(K.uyluk[s], [[-0.42, 0.055, 0.056, 0, 0], [-0.34, 0.062, 0.066, 0, 0], [-0.18, 0.078, 0.082, 0, 0], [-0.04, 0.086, 0.088, 0, 0], [0.04, 0.05, 0.06, 0, 0]]),
    boru(K.baldir[s], [[-0.43, 0.036, 0.042, 0, 0.004], [-0.3, 0.044, 0.05, 0, 0.006], [-0.14, 0.058, 0.064, 0, 0.01], [0.0, 0.056, 0.058, 0, 0], [0.04, 0.04, 0.045, 0, 0]]),
    boru(K.ayak[s], [[-0.07, 0.042, 0.115, 0, -0.055], [-0.045, 0.044, 0.118, 0, -0.055], [-0.012, 0.036, 0.085, 0, -0.03], [0.03, 0.03, 0.04, 0, 0]]),
    boru(K.omuz[s], [[-0.2, 0.001, 0.001, 0, 0], [-0.195, 0.046, 0.046, 0, 0], [-0.09, 0.055, 0.055, 0, 0], [-0.02, 0.062, 0.062, 0, 0], [0.03, 0.045, 0.05, s ? -0.01 : 0.01, 0], [0.045, 0.001, 0.001, s ? -0.015 : 0.015, 0]]));
  return L;
}

// yükselen halkanın yerden yüksekliği (1.60 göz boyunda): her grubun bölgesine plakalarından biraz önce varır
const YOLU = [[0, 0], [0.9, 0.5], [1.7, 0.95], [2.5, 1.2], [3.5, 1.5], [4.2, 1.62]];
export function halkaYuk(T) { if (T <= 0) return 0; for (let i = 1; i < YOLU.length; i++) if (T < YOLU[i][0]) { const [a, b] = YOLU[i - 1], [c, d] = YOLU[i]; return b + (d - b) * (T - a) / (c - a); } return 1.62; }

let geo = null; // bir kez örülür, oturumlar arasında kalır (~1 MB)
export function govdeKur(J) {
  geo ||= birlestir([...giysi(), ...plakalar()]);
  const m = ucanMalzeme(J, 10, { side: THREE.DoubleSide }); m.uniforms.uYuk = { value: 3 };
  m.vertexShader = m.vertexShader.replace('varying float vPar, vUcus;', 'varying float vPar, vUcus, vYuk;').replace('vG = -p.xyz;', 'vG = -p.xyz; vYuk = (uKemik[int(aKemik + 0.5)] * vec4(yer, 1.0)).y;');
  m.fragmentShader = m.fragmentShader.replace('varying float vTon, vPar, vUcus;', 'uniform float uYuk; varying float vTon, vPar, vUcus, vYuk;').replace('vec3 n = normalize(vN)', 'bool ig = vTon > 2.1 && vTon < 2.4; if (ig && vYuk > uYuk) discard; vec3 n = normalize(vN)')
    .replace(/\}\s*$/, ` if (ig && !gl_FrontFacing) { gl_FragColor.rgb = mix(uAna, uBuz, 0.5) * (uYuk > 8.0 ? 0.02 : 0.42); } /* örülürken kesit ışır */ else if (ig) { float s = vYuk * 90.0, w = fwidth(s), rib = mix(smoothstep(0.0, 0.25 + w, abs(fract(s) - 0.5) * 2.0), 0.8, smoothstep(0.35, 0.9, w)); gl_FragColor.rgb *= 0.55 + 0.45 * rib; gl_FragColor.rgb += uBuz * 0.9 * smoothstep(0.035, 0.0, uYuk - vYuk); } }`);
  const mesh = new THREE.Mesh(geo, m); mesh.frustumCulled = false; mesh.name = 'zirh-govde';
  const U = m.uniforms, KEM = U.uKemik.value, kok = new THREE.Matrix4(), _m = new THREE.Matrix4(), _r = new THREE.Matrix4(), v = new THREE.Vector3(), ileri = new THREE.Vector3(), DON = new THREE.Vector3(1, 1, 1), _q = new THREE.Quaternion(), YUK = new THREE.Vector3(0, 1, 0);
  const D = { x: 0, z: 0, omuz: SHOULDER, yaw: 0, bacak: 1, var: false }; // süzülmüş beden durumu
  const noktalar = {}; for (const k of Object.keys(GRUP)) noktalar[k] = new THREE.Vector3();
  const aci = (d, h) => { let f = (h - d) % (2 * Math.PI); if (f > Math.PI) f -= 2 * Math.PI; if (f < -Math.PI) f += 2 * Math.PI; return f; };
  const kem = (i, x, y, z, rx) => { _r.makeRotationX(rx).setPosition(x, y, z); KEM[i].multiplyMatrices(kok, _r); };
  function beden(dt) {
    const b = J.bas; // başın yatay yönü; dik aşağı/yukarı bakarken başın tepesi yönü söyler
    ileri.copy(b.ileri); if (Math.abs(ileri.y) > 0.8) { v.set(0, 1, 0).applyQuaternion(b.yon); if (ileri.y > 0) v.negate(); const w = Math.min(1, (Math.abs(ileri.y) - 0.8) / 0.15); ileri.lerp(v, w); }
    const hy = Math.atan2(-ileri.x, -ileri.z);
    v.set(0, -0.12, 0.09).applyQuaternion(b.yon).add(b.konum); const om = Math.max(0.5, v.y - 0.08);
    if (!D.var) { D.var = true; D.x = v.x; D.z = v.z; D.omuz = om; D.yaw = hy; }
    const e = 1 - Math.exp(-dt / 0.07); D.x += (v.x - D.x) * e; D.z += (v.z - D.z) * e; D.omuz += (om - D.omuz) * e;
    const f = aci(D.yaw, hy), a = Math.abs(f), hiz = a < 0.2 ? 0.25 : a < 0.7 ? 0.9 : 3.2; D.yaw += f * (1 - Math.exp(-dt * hiz)); // başını azıcık çeviren gövdesini çevirmez
    const kal = D.omuz - 0.5, ot = 1 - Math.min(1, Math.max(0, (kal - 0.45) / 0.25)), yuru = ot * ot * (3 - 2 * ot); // oturma payı
    D.bacak = ot < 0.5 ? Math.min(1.22, Math.max(0.82, (kal - 0.075) / 0.822)) : 1;
    _q.setFromAxisAngle(YUK, D.yaw); kok.compose(v.set(D.x, 0, D.z), _q, DON); U.uKok.value.setFromMatrix4(kok);
    kem(0, 0, D.omuz, 0, 0); kem(1, 0, kal, 0, 0); kem(8, -0.185, D.omuz - 0.01, 0.005, 0); kem(9, 0.185, D.omuz - 0.01, 0.005, 0);
    const l = 0.411 * D.bacak, ay = Math.min(0.075, kal - 0.1), az = -0.44 * yuru, dy = kal - ay, d = Math.min(2 * l - 0.0005, Math.hypot(dy, az)), yon = Math.atan2(-az, dy), di = Math.acos(d / (2 * l));
    const ust = yon + di, altA = yon - di, dz = -Math.sin(ust) * l, dyy = kal - Math.cos(ust) * l;
    for (let s = 0; s < 2; s++) { const x = s ? 0.095 : -0.095, x2 = x * (1 + 0.5 * yuru); kem(K.uyluk[s], x, kal, 0, ust); kem(K.baldir[s], x2, dyy, dz, altA); kem(K.ayak[s], x2, dyy - Math.cos(altA) * l, dz - Math.sin(altA) * l, 0); if (D.bacak !== 1) { _m.makeScale(1, D.bacak, 1); KEM[K.uyluk[s]].multiply(_m); KEM[K.baldir[s]].multiply(_m); } }
  }
  let t = 0, eri = 0;
  const api = { mesh, kilitNokta(ad) { const y = { baldir: 0.3, uyluk: 0.68, bel: 1.02, gogus: 1.28, omuz: 1.42 }[ad] * D.omuz / SHOULDER; return noktalar[ad].set(0, y, -0.15).applyMatrix4(kok); }, kok, D,
    basla() { D.var = false; t = 0; eri = 0; U.uGor.value = 1; U.uIsi.value = 0.25; if (!mesh.parent) J.sahne.add(mesh); mesh.visible = false; beden(0.016); },
    // T: gövde saati (0 = ilk plaka kalkar)
    ayarla(T, dt) { t = T; U.uT.value = T; U.uYuk.value = T >= GOVDE_SON ? 9 : Math.max(-0.02, halkaYuk(T) * D.omuz / SHOULDER); U.uParla.value = J.durum.kalite ? 1 : 0.5; mesh.visible = T > 0 && U.uGor.value > 0.01; if (mesh.visible || T < 0) beden(dt); U.uIsi.value = T >= GOVDE_SON ? Math.min(1, U.uIsi.value + dt * 1.6) : 0.25; },
    erit(k) { U.uGor.value = 1 - k; },
    sok() { mesh.removeFromParent(); mesh.visible = false; }, get acik() { return !!mesh.parent; }, boya: T => boya(m, T) };
  return api;
}
