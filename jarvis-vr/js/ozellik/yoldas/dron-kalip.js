// Yardımcı dronun örgüsü: 6 kemik, tek çizim. Avuç içi boyunda, dört çemberli; önünde tek büyük göz. Ön = +z.
import { kabuk, kesit, daire, mil, levha, cemberKabuk, GOZ, TON as T, birlestir, mat4 } from './govde.js';
export const KEMIK_SAYI = 6, GOZM = [0, 0, 0.0235], KOL = [[1, 1], [-1, 1], [1, -1], [-1, -1]].map(([x, z]) => [x * 0.066, 0.006, z * 0.058 - 0.006]), PERVANE_R = 0.0345; // kemik: 0 gövde, 1 göz, 2–5 kollar
const PI = Math.PI;
export function dronKalibi() {
  const L = [], ek = (...g) => L.push(...g), gs = (i, k) => i >= 3 && i <= 5 ? T.acik : i === 7 || i === 0 || i === 6 ? T.koyu : T.govde;
  ek(kabuk([{ z: -0.062, n: kesit(0.034, 0.022, 0.3, 0, 0.006) }, { z: -0.040, n: kesit(0.058, 0.040, 0.3, 0, 0.002, 0.8) }, { z: 0.006, n: kesit(0.074, 0.056, 0.3, 0, 0, 0.78) }, { z: 0.030, n: kesit(0.072, 0.058, 0.32, 0, 0, 0.84) }, { z: 0.040, n: kesit(0.062, 0.050, 0.34) }], { ton: gs, uc: [T.amber, T.koyu] }));
  ek(levha({ yol: [[-0.016, -0.044], [0.016, -0.044], [0.027, -0.010], [0.022, 0.026], [-0.022, 0.026], [-0.027, -0.010]], kal: 0.006, pah: 0.004, ton: T.acik, kenarTon: T.govde, damar: [[[0, -0.036], [0, 0.016], 0.0042]], mat: mat4(0, 0.0265, 0, 0.06) }));
  for (const s of [1, -1]) ek(levha({ yol: [[-0.007, -0.016], [0.007, -0.016], [0.005, 0.010], [-0.005, 0.014]], kal: 0.0036, pah: 0.002, ton: T.govde, kenarTon: T.isik, mat: mat4(s * 0.021, 0.036, -0.022, -PI / 2 + 0.5, 0, 0).multiply(mat4(0, 0, 0, 0, s * 0.25)) }), // kulak gibi iki anten
    kabuk([{ z: 0, n: kesit(0.007, 0.006, 0.3) }, { z: 0.020, n: kesit(0.005, 0.005, 0.3) }], { ton: T.koyu, uc: [T.koyu, T.acik], mat: mat4(s * 0.020, -0.024, 0.008, PI / 2 + 0.12, 0, 0) }), kabuk([{ z: 0, n: kesit(0.007, 0.006, 0.3) }, { z: 0.018, n: kesit(0.005, 0.005, 0.3) }], { ton: T.koyu, uc: [T.koyu, T.acik], mat: mat4(s * 0.016, -0.019, -0.034, PI / 2 - 0.12) })); // iniş ayakları
  ek(mil(0.0315, 0.010, { n: 18, ton: T.govde, uc: [T.koyu, T.acik], mat: mat4(0, 0, 0.041) }), mil(0.0285, 0.003, { n: 18, ton: T.isik, uc: [T.koyu, T.koyu], mat: mat4(0, 0, 0.047) }));
  // göz: küre önü; ekran düz disk, çevresi pah
  ek(kabuk([{ z: 0, n: daire(0.0265, 18) }, { z: 0.011, n: daire(0.0255, 18) }, { z: 0.017, n: daire(0.0215, 18) }], { ton: T.acik, kemik: 1, uc: [T.koyu, null] }), kabuk([{ z: 0.0165, n: daire(0.0216, 18) }, { z: 0.0168, n: daire(0.0216, 18) }], { ton: GOZ, kemik: 1, uc: [GOZ, GOZ] }));
  // kollar: kemik menteşesi gövde yanında; iniş ve kapanmada içe katlanır
  KOL.forEach(([x, y, z], i) => { const k = 2 + i, sx = Math.sign(x), u = Math.hypot(x - sx * 0.026, z - z * 0.4), yon = Math.atan2(-(z * 0.6), x - sx * 0.026); // menteşe: (sx*.026, y, z*.4)
    ek(kabuk([{ z: 0, n: kesit(0.013, 0.010, 0.3) }, { z: u - PERVANE_R, n: kesit(0.010, 0.007, 0.3) }], { ton: (n) => n >= 3 && n <= 5 ? T.acik : T.govde, kemik: k, mat: mat4(0, 0, 0, 0, yon + PI / 2) }), cemberKabuk(PERVANE_R + 0.0025, 0.0045, 0.013, { n: 20, kemik: k, mat: mat4(x - sx * 0.026, 0, z * 0.6) }), mil(0.0062, 0.011, { n: 10, ton: T.koyu, uc: [T.koyu, T.isik], kemik: k, mat: mat4(x - sx * 0.026, 0.001, z * 0.6, -PI / 2) }),
      kabuk([{ z: -PERVANE_R, n: kesit(0.005, 0.0035, 0.3) }, { z: PERVANE_R, n: kesit(0.005, 0.0035, 0.3) }], { ton: T.govde, kemik: k, mat: mat4(x - sx * 0.026, -0.0035, z * 0.6, 0, yon + PI / 2) })); });
  return birlestir(L);
}
export const MENTESE = KOL.map(([x, y, z]) => [Math.sign(x) * 0.026, y, z * 0.4]), UC = KOL.map(([x, , z]) => [x - Math.sign(x) * 0.026, 0.004, z * 0.6]);
