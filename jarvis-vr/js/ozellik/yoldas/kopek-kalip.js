// Robot köpeğin örgüsü: 22 kemik, tek çizim. Ön = +z, sol = +x, metre. Büyük baş, kısa burun, dik kulak: yavru köpek oranı.
import { kabuk, kesit, daire, mil, ekran, levha, YOL, TON as T, birlestir, mat4 } from './govde.js';
export const KEMIK = { govde: 0, kalca: 1, boyun: 2, bas: 3, cene: 4, kulakSol: 5, kulakSag: 6, kuyruk: 7, kuyruk2: 8, bacak: 9, top: 21 }, KEMIK_SAYI = 22;
export const OLCU = { boy: 0.27, yan: 0.068, ust: 0.15, alt: 0.15, pati: 0.014, boyunBoy: 0.062, top: 0.032, goz: [0, 0.0185, 0.0235] };
const PI = Math.PI, oct = (r, n = 8) => daire(r, n);

export function kopekKalibi() {
  const L = [], B = KEMIK, ek = (...g) => L.push(...g), gs = (i, k) => i >= 3 && i <= 5 ? T.acik : i === 7 || i === 0 || i === 6 ? T.koyu : T.govde; // üst yüz açık, karın koyu
  // ---- göğüs
  ek(kabuk([{ z: -0.075, n: kesit(0.098, 0.088, 0.26, 0, 0.004) }, { z: -0.03, n: kesit(0.122, 0.112, 0.26, 0, 0.004, 0.86) }, { z: 0.035, n: kesit(0.130, 0.122, 0.28, 0, 0.002, 0.82) }, { z: 0.085, n: kesit(0.104, 0.100, 0.3, 0, 0.006, 0.8) }, { z: 0.104, n: kesit(0.066, 0.060, 0.3, 0, 0.008, 0.85) }], { ton: gs, kemik: B.govde }));
  ek(levha({ yol: [[-0.038, -0.062], [0.038, -0.062], [0.045, -0.02], [0.034, 0.055], [-0.034, 0.055], [-0.045, -0.02]], kal: 0.009, pah: 0.006, ton: T.acik, kenarTon: T.govde, damar: [[[0, -0.052], [0, 0.046], 0.0052]], kemik: B.govde, mat: mat4(0, 0.061, 0.0, 0.03) }));
  ek(levha({ yol: YOL.yamuk(0.03, 0.05, 0.034), kal: 0.005, pah: 0.003, ton: T.amber, kenarTon: T.govde, kemik: B.govde, mat: mat4(0, -0.008, 0.099, PI / 2 - 0.18) })); // göğüs plakası: amber
  // bel: dolgun körük, üstünde iki eğik yan plaka
  for (let i = 0; i < 5; i++) ek(kabuk([{ z: -0.068 - i * 0.0275, n: kesit(0.096, 0.084, 0.3, 0, 0.002) }, { z: -0.081 - i * 0.0275, n: kesit(0.108, 0.096, 0.3, 0, 0.002) }, { z: -0.0957 - i * 0.0275, n: kesit(0.096, 0.084, 0.3, 0, 0.002) }], { ton: (n, k2) => k2 ? T.koyu : T.govde, kemik: i < 3 ? B.govde : B.kalca, mat: i < 3 ? null : mat4(0, 0, OLCU.boy), uc: [null, null] }));
  ek(levha({ yol: YOL.yamuk(0.050, 0.042, 0.060), kal: 0.007, pah: 0.004, ton: T.govde, kenarTon: T.acik, damar: [[[0, -0.024], [0, 0.024], 0.004]], kemik: B.govde, mat: mat4(0, 0.047, -0.100) }));
  // ---- kalça
  ek(kabuk([{ z: 0.07, n: kesit(0.096, 0.086, 0.26) }, { z: 0.035, n: kesit(0.114, 0.104, 0.26, 0, 0.002, 0.86) }, { z: -0.02, n: kesit(0.118, 0.108, 0.28, 0, 0.002, 0.82) }, { z: -0.062, n: kesit(0.084, 0.080, 0.3, 0, 0.010, 0.8) }], { ton: gs, kemik: B.kalca }));
  ek(levha({ yol: [[-0.030, -0.046], [0.030, -0.046], [0.040, -0.005], [0.034, 0.044], [-0.034, 0.044], [-0.040, -0.005]], kal: 0.008, pah: 0.005, ton: T.acik, kenarTon: T.govde, damar: [[[-0.015, -0.036], [-0.015, 0.034], 0.0036], [[0.015, -0.036], [0.015, 0.034], 0.0036]], kemik: B.kalca, mat: mat4(0, 0.055, 0.004, -0.03) }));
  // ---- boyun + tasma
  ek(kabuk([{ z: -0.012, n: oct(0.034, 10) }, { z: 0.066, n: oct(0.027, 10) }], { ton: (i) => i % 2 ? T.koyu : T.govde, kemik: B.boyun, mat: mat4(0, 0, 0, -PI / 2) }));
  ek(mil(0.0385, 0.011, { n: 14, ton: T.isik, uc: [T.govde, T.govde], kemik: B.boyun, mat: mat4(0, 0.018, 0, -PI / 2) }), mil(0.0095, 0.005, { n: 8, ton: T.acik, uc: [T.koyu, T.amber], kemik: B.boyun, mat: mat4(0, 0.006, 0.041, 0.1) }));
  // ---- baş: kafatası, göz ekranı, burun
  const ks = (i) => i === 3 || i === 4 || i === 5 ? T.acik : i === 7 ? T.koyu : T.govde;
  ek(kabuk([{ z: -0.056, n: kesit(0.082, 0.066, 0.32, 0, 0.026) }, { z: -0.036, n: kesit(0.116, 0.098, 0.3, 0, 0.028, 0.84) }, { z: 0.018, n: kesit(0.126, 0.106, 0.28, 0, 0.026, 0.84) }, { z: 0.046, n: kesit(0.118, 0.092, 0.26, 0, 0.0205, 0.90) }], { ton: ks, kemik: B.bas, uc: [T.koyu, T.koyu] }));
  ek(kabuk([{ z: 0.045, n: kesit(0.116, 0.072, 0.34, 0, 0.0195) }, { z: 0.0535, n: kesit(0.110, 0.066, 0.34, 0, 0.0195) }], { ton: T.acik, kemik: B.bas, uc: [null, T.koyu] }), ekran(0.101, 0.057, { kemik: B.bas, p: 0.36, y0: 0.0195, z: 0.0539 }));
  ek(kabuk([{ z: 0.040, n: kesit(0.060, 0.034, 0.3, 0, -0.026) }, { z: 0.080, n: kesit(0.046, 0.028, 0.34, 0, -0.0245) }, { z: 0.090, n: kesit(0.030, 0.018, 0.34, 0, -0.022) }], { ton: ks, kemik: B.bas }), kabuk([{ z: 0.084, n: kesit(0.022, 0.014, 0.34, 0, -0.0165) }, { z: 0.0955, n: kesit(0.017, 0.010, 0.34, 0, -0.0165) }], { ton: T.koyu, kemik: B.bas })); // burun
  ek(levha({ yol: [[-0.022, -0.034], [0.022, -0.034], [0.030, 0.0], [0.016, 0.034], [-0.016, 0.034], [-0.030, 0.0]], kal: 0.006, pah: 0.004, ton: T.acik, kenarTon: T.govde, damar: [[[0, 0.004], [0, 0.028], 0.0042]], kemik: B.bas, mat: mat4(0, 0.078, -0.010, 0.04) }));
  for (const s of [1, -1]) ek(mil(0.022, 0.008, { n: 12, ton: T.govde, uc: [T.koyu, T.acik], kemik: B.bas, mat: mat4(s * 0.0625, 0.018, -0.012, 0, s * PI / 2) }), mil(0.011, 0.0035, { n: 10, ton: T.isik, uc: [T.koyu, T.isik], kemik: B.bas, mat: mat4(s * 0.068, 0.018, -0.012, 0, s * PI / 2) }));
  ek(kabuk([{ z: 0.0, n: kesit(0.044, 0.010, 0.3, 0, -0.004) }, { z: 0.040, n: kesit(0.036, 0.009, 0.34, 0, -0.003) }, { z: 0.050, n: kesit(0.022, 0.006, 0.34, 0, -0.002) }], { ton: T.koyu, kemik: B.cene }));
  // ---- kulaklar: katlı üçgen plakalar; iç yüzü ışıklı
  for (const [s, k] of [[1, B.kulakSol], [-1, B.kulakSag]]) ek(levha({ yol: [[-0.024, 0], [0.024, 0], [0.021, 0.030], [s * 0.004, 0.072], [-0.021, 0.030]], kal: 0.007, pah: 0.0045, ton: T.govde, kenarTon: T.acik, kemik: k, mat: mat4(0, 0, 0.001, -PI / 2) }), levha({ yol: [[-0.014, 0.008], [0.014, 0.008], [0.011, 0.030], [-s * 0.003, 0.056], [-0.011, 0.030]], kal: 0.002, pah: 0.001, ton: T.isik, kenarTon: T.isik, kemik: k, mat: mat4(0, 0, 0.0005, PI / 2).multiply(mat4(0, 0, 0, 0, PI)) }));
  // ---- kuyruk
  ek(kabuk([{ z: 0, n: oct(0.0145) }, { z: 0.085, n: oct(0.0115) }], { ton: i => i % 2 ? T.govde : T.koyu, kemik: B.kuyruk }), kabuk([{ z: 0, n: oct(0.0115) }, { z: 0.062, n: oct(0.0125) }], { ton: i => i % 2 ? T.govde : T.acik, kemik: B.kuyruk2 }), kabuk([{ z: 0.062, n: oct(0.0125) }, { z: 0.074, n: oct(0.0130) }, { z: 0.094, n: oct(0.0035) }], { ton: T.isik, kemik: B.kuyruk2, uc: [T.koyu, T.isik] }));
  // ---- bacaklar: aşağı −y; dış yüz s yönünde
  for (let i = 0; i < 4; i++) {
    const s = i % 2 ? -1 : 1, on = i < 2, U = B.bacak + i * 3, asagi = mat4(0, 0, 0, PI / 2), u = OLCU.ust, a = OLCU.alt; // kabuk ekseni z → −y
    ek(mil(on ? 0.034 : 0.037, 0.036, { n: 14, ton: T.govde, uc: [s > 0 ? T.koyu : T.acik, s > 0 ? T.acik : T.koyu], kemik: U, mat: mat4(s * 0.004, 0, 0, 0, PI / 2) }), mil(0.017, 0.005, { n: 12, ton: T.koyu, uc: [T.isik, T.isik], kemik: U, mat: mat4(s * 0.0235, 0, 0, 0, PI / 2) }));
    ek(kabuk([{ z: 0.0, n: kesit(0.030, 0.056, 0.3) }, { z: u * 0.45, n: kesit(0.030, on ? 0.046 : 0.056, 0.3) }, { z: u, n: kesit(0.024, 0.030, 0.3) }], { ton: k => k === 1 || k === 5 ? T.acik : T.govde, kemik: U, mat: asagi }));
    ek(levha({ yol: YOL.yamuk(0.040, 0.022, u * 0.62), kal: 0.006, pah: 0.004, ton: T.acik, kenarTon: T.govde, damar: [[[0, -u * 0.22], [0, u * 0.24], 0.004]], kemik: U, mat: mat4(s * 0.0145, -u * 0.50, 0, 0, 0, -s * PI / 2).multiply(mat4(0, 0, 0, 0, s * PI / 2)) }));
    ek(mil(0.0185, 0.032, { n: 12, ton: T.koyu, uc: [T.acik, T.acik], kemik: U + 1, mat: mat4(0, 0, 0, 0, PI / 2) }));
    ek(kabuk([{ z: 0.0, n: kesit(0.022, 0.030, 0.3) }, { z: a * 0.35, n: kesit(0.022, 0.028, 0.3) }, { z: a, n: kesit(0.017, 0.018, 0.3) }], { ton: k => k === 1 || k === 5 ? T.acik : T.govde, kemik: U + 1, mat: asagi }), mil(0.0125, 0.006, { n: 10, ton: T.isik, uc: [T.koyu, T.koyu], kemik: U + 1, mat: mat4(0, -a * 0.80, 0, PI / 2) }));
    ek(kabuk([{ z: -0.018, n: kesit(0.032, 0.022, 0.32, 0, 0.001) }, { z: 0.006, n: kesit(0.040, 0.030, 0.32, 0, 0.003, 0.84) }, { z: 0.030, n: kesit(0.032, 0.018, 0.34, 0, -0.003) }], { ton: k => k === 7 ? T.koyu : k >= 3 && k <= 5 ? T.acik : T.govde, kemik: U + 2 }));
  }
  { const R = OLCU.top, A = [-88, -66, -46, -28, -8, 8, 28, 46, 66, 88].map(a => a * PI / 180); ek(kabuk(A.map(a => ({ z: Math.sin(a) * R, n: daire(Math.cos(a) * R, 18) })), { ton: (i, k) => k === 4 ? T.isik : k === 2 || k === 6 ? T.koyu : T.amber, kemik: B.top, uc: [T.isik, T.isik] })); } // top: amber, ortasında ışık kuşağı
  return birlestir(L);
}
