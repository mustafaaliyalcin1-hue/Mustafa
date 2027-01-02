// Eldiven kalıbı: bir elin bütün parçaları tek geometride, her parça kendi kemik yuvasında (YUVA). Ölçü referansı orta boy el; gerçek ele göre kemik matrisi ölçekler.
import { TON } from './plaka.js';
import { Orgu, yuzey, KUMAS as D } from './eldiven-orgu.js';
const { govde: G, acik: A, koyu: K, isik: I, amber: AM } = TON; export const TON_YAY = 5, TON_GOSTERGE = 6; // yayıcı çekirdeği ve gösterge hücresi
// Yuvalar: astar (eli saran koyu iç eldiven) ve üstüne uçup gelen plakalar ayrı
export const YUVA = { el: 0, koruk: 1, kol: 2, astar: 3, plaka: 18, bogum: 33, sirtArka: 37, sirtOrta: 38, sirtOn: 39, avuc: 40, yaprak: 41, halka: 44, kolOn: 45, kolAna: 46, kolAlt: 47, kapakA: 48, kapakB: 49, kilit: 50 }, YUVA_SAYI = 51;
// Parmak bölüm boyları (mm) ve yarı genişlikleri. Sıra: başparmak, işaret, orta, yüzük, serçe; bölüm: kök, orta, uç
export const BOY = [[32.5, 33.8, 24.6], [37.9, 24.3, 22.4], [42.9, 27.5, 25], [39, 26.6, 24.4], [30.7, 20.3, 22]];
const EN = [[12.5, 10.4, 9.8, 8.6], [9.6, 8.6, 7.9, 7.2], [9.7, 8.8, 8.1, 7.4], [9.3, 8.4, 7.7, 7], [8.4, 7.5, 6.9, 6.3]];
export const EL = { en: 61.6, boy: 95.4, yayici: [-5, 0, 60], kanat: [-6.6, 0, 6.6], kapakA: [0, 33, -64], kapakB: [0, 38, -98] }; // referans ölçüler ve menteşeler

// El gövdesi: parmak kökü çizgisi serçeye doğru geride
const egri = (x, z) => -0.0118 * Math.min(0, x) ** 2 * Math.max(0, Math.min(1, z / 95)) ** 2;
export const elY = yuzey([{ z: -6, x: 0, y: 0, g: 28.5, u: 18.5, a: 18, n: 2.4 }, { z: 12, x: 1, y: -1, g: 30, u: 18.5, a: 18 }, { z: 36, x: -1, y: -1.5, g: 34, u: 19, a: 19 }, { z: 66, x: -6, y: 0, g: 39, u: 17.5, a: 17.5 }, { z: 90, x: -8, y: 1, g: 41, u: 15.5, a: 14.5, n: 2.3 }, { z: 104, x: -8, y: 0, g: 38, u: 6, a: 7, n: 2.2 }], egri);
export const kolY = yuzey([{ z: 12, x: 0, y: 0, g: 30, u: 19.5, a: 19, n: 2.4 }, { z: -14, x: 0, y: 0, g: 30.5, u: 20.5, a: 20 }, { z: -56, x: 0, y: 0, g: 35, u: 26, a: 25 }, { z: -104, x: 0, y: 0, g: 40.5, u: 32, a: 31 }, { z: -152, x: 0, y: 0, g: 45, u: 37.5, a: 36 }]);
const duzlem = (o, U, W, N) => ({ cevre: () => 1, normal: () => N, nokta: (s, z, h) => [0, 1, 2].map(e => o[e] + U[e] * s + W[e] * z + N[e] * h) });
const ayna = L => L.concat([...L].reverse().filter(p => p[0] !== 0).map(([k, z]) => [-k, z])); // yarım yoldan simetrik çokgen

function parmak(O, f) {
  const bas = f === 0;
  for (let i = 0; i < 3; i++) {
    const L = BOY[f][i], g0 = EN[f][i], g1 = EN[f][i + 1], uc = i === 2, Y = yuzey(uc
      ? [{ z: 0, x: 0, y: -0.6, g: g0, u: g0 * 0.94, a: g0 * 0.98, n: 2.3 }, { z: L * 0.55, x: 0, y: -0.6, g: g0 * 0.99, u: g0 * 0.86, a: g0 * 0.98 }, { z: L * 0.82, x: 0, y: -0.9, g: g0 * 0.86, u: g0 * 0.7, a: g0 * 0.84 }, { z: L * 0.96, x: 0, y: -1.3, g: g0 * 0.58, u: g0 * 0.45, a: g0 * 0.56 }, { z: L * 1.03, x: 0, y: -1.5, g: 0.6, u: 0.5, a: 0.6 }]
      : [{ z: bas && !i ? -30 : 0, x: bas && !i ? 2 : 0, y: bas && !i ? 1 : -0.6, g: bas && !i ? 15 : g0, u: (bas && !i ? 13 : g0 * 0.96), a: bas && !i ? 15 : g0, n: 2.3 }, ...(bas && !i ? [{ z: 2, x: 0, y: 0, g: 14.2, u: 13, a: 14.5, n: 2.3 }] : []), { z: L, x: 0, y: -0.6, g: g1, u: g1 * 0.96, a: g1, n: 2.3 }]);
    // astar: bölümü saran ince iç eldiven + eklemde dişli mafsal
    O.kemik = YUVA.astar + f * 3 + i;
    if (uc) O.boru(Y, [[1, 0.5, D, 0.7], [L * 0.5, 0.5, D, 1], [L * 0.54, 1.3, A, 1], [L * 0.62, 1.3, D, 1], [L * 0.64, 0.5, D, 0.9], [L * 0.82, 0.5], [L * 0.96, 0.5], [L * 1.03, -0.6]], { dilim: 10 });
    else O.boru(Y, bas && !i ? [[-30, 0.5, D, 0.6], [-14, 0.5, D, 0.9], [2, 0.5], [L * 0.5, 0.5], [L - 1, 0.5]] : [[0, 0.4, D, 0.6], [L * 0.3, 0.4, D, 1], [L * 0.7, 0.4, D, 1], [L, 0.4, D, 0.6]], { dilim: 10 });
    if (!(bas && !i)) O.makara(g0 * 0.99 + 0.7, g0 - 1.2, { y: -0.5, pul: i ? 1 : 0 });

    // plaka: sırt kalkanı, yanlara iner; uçlar avuç tarafında geri kesik ki yumrukta birbirine girmesin
    O.kemik = YUVA.plaka + f * 3 + i;
    if (bas && !i) { // başparmak dibi: geniş kalkan + avuç yastığı
      O.plaka(Y, { yol: ayna([[0, -22], [0.2, -19], [0.42, -8], [0.5, 8], [0.42, 22], [0.22, 26], [0, 24]]), h0: 0.6, kal: 2.2, pah: 1.1, ds: 6.2, cizgi: [[0.27, -10, 0.27, 12, 1.3, I, [0.45, 0.6]], [-0.27, -10, -0.27, 12, 1.3, I, [0.45, 0.6]]] });
      O.plaka(Y, { yol: ayna([[0, -13], [0.13, -9], [0.17, 6], [0.1, 17], [0, 18]]), h0: 2.6, kal: 1.3, pah: 0.8, ton: A, ds: 6.2 });
      O.plaka(Y, { yol: [[0.72, -20], [1.1, -22], [1.3, -8], [1.28, 10], [1.1, 18], [0.8, 16], [0.66, 0]], h0: 0.4, kal: 1.3, pah: 1, ds: 5 });
      continue;
    }
    if (i === 0) { // kök boğum
      O.plaka(Y, { yol: ayna([[0, L * 0.3], [0.2, L * 0.24], [0.36, L * 0.36], [0.53, L * 0.56], [0.55, L * 0.78], [0.4, L * 0.89], [0.16, L * 0.91], [0, L * 0.86]]), h0: 0.5, kal: 1.9, pah: 0.85, cizgi: [[0.27, L * 0.42, 0.27, L * 0.78, 1.15, I, [0.72, 0.8]], [-0.27, L * 0.42, -0.27, L * 0.78, 1.15, I, [0.72, 0.8]]] });
      O.plaka(Y, { yol: ayna([[0, L * 0.38], [0.13, L * 0.34], [0.17, L * 0.52], [0.12, L * 0.8], [0, L * 0.77]]), h0: 2.3, kal: 1.1, pah: 0.7, ton: G });
      O.plaka(Y, { yol: [[0.76, L * 0.5], [1, L * 0.46], [1.24, L * 0.5], [1.2, L * 0.74], [0.8, L * 0.74]], h0: 0.3, kal: 0.8, pah: 0.6 });
    } else if (!uc) { // orta boğum
      O.plaka(Y, { yol: ayna([[0, L * 0.13], [0.19, L * 0.17], [0.4, L * 0.3], [0.54, L * 0.45], [0.53, L * 0.68], [0.38, L * 0.84], [0.17, L * 0.88], [0, L * 0.82]]), h0: 0.5, kal: 1.7, pah: 0.8, cizgi: [[0, L * 0.3, 0, L * 0.7, 1.3, I, [0.84, 0.9]]] });
      if (bas) O.plaka(Y, { yol: ayna([[0.1, L * 0.22], [0.26, L * 0.3], [0.3, L * 0.6], [0.2, L * 0.76], [0.1, L * 0.7]]).slice(0, 5), h0: 2.1, kal: 0.9, pah: 0.6, ton: A }).plaka(Y, { yol: [[-0.1, L * 0.22], [-0.26, L * 0.3], [-0.3, L * 0.6], [-0.2, L * 0.76], [-0.1, L * 0.7]], h0: 2.1, kal: 0.9, pah: 0.6, ton: A });
      O.plaka(Y, { yol: [[0.78, L * 0.32], [1.22, L * 0.32], [1.2, L * 0.66], [0.8, L * 0.66]], h0: 0.3, kal: 0.7, pah: 0.6 });
    } else { // uç boğum: ince tırnaklık, parmak ucunun altı açık kalır
      O.plaka(Y, { yol: ayna([[0, L * 0.1], [0.2, L * 0.14], [0.42, L * 0.28], [0.44, L * 0.5], [0.34, L * 0.72], [0.2, L * 0.86], [0, L * 0.9]]), h0: 0.6, kal: 1.2, pah: 0.7, ton: G, cizgi: [[-0.17, L * 0.56, 0.17, L * 0.56, 1.1, I, [0.97, 0.97]]] });
      O.plaka(Y, { yol: ayna([[0, L * 0.18], [0.15, L * 0.2], [0.18, L * 0.42], [0, L * 0.47]]), h0: 1.8, kal: 0.7, pah: 0.5, ton: A });
    }
  }
  if (bas) return;
  // parmak kökü kapağı: yarım dönen kubbe
  const g = EN[f][0]; O.kemik = YUVA.bogum + f - 1; const Y = yuzey([{ z: -16, x: 0, y: 0, g: g + 1, u: 8.5, a: 4, n: 2.6 }, { z: -4, x: 0, y: 0, g: g + 1, u: 11.6, a: 4 }, { z: 5, x: 0, y: 0, g: g + 0.6, u: 11.4, a: 4 }, { z: 15, x: 0, y: 0, g, u: 8.4, a: 4 }]);
  O.plaka(Y, { yol: ayna([[0, -12], [0.22, -11], [0.44, -3], [0.46, 5], [0.27, 12], [0, 14]]), h0: 1.2, kal: 2, pah: 1.1, ton: G, ds: 6, dz: 8 });
  O.plaka(Y, { yol: ayna([[0, -5.5], [0.13, -5], [0.2, 1], [0.1, 7.5], [0, 8]]), h0: 3.1, kal: 0.9, pah: 0.7, ton: A, ds: 6, dz: 8 });
}

function elGovde(O) {
  const Y = elY; O.kemik = YUVA.el; O.boru(Y, [[-6, 0.5, D, 0.5], [24, 0.5], [60, 0.5], [90, 0.5, D, 0.8], [100, 0.5, D, 0.6], [104, 0.5, D, 0.5]], { dilim: 20 });
  // tarak kemikleri: plakaların arasından görünen dört ray ve yanlarında akan damar
  for (const [k0, k1, z1] of [[0.13, 0.25, 90], [0.04, 0.085, 91], [-0.05, -0.085, 90], [-0.13, -0.27, 88]]) { O.plaka(Y, { yol: [[k0 - 0.02, 40], [k0 + 0.02, 40], [k1 + 0.028, z1], [k1 - 0.028, z1]], h0: 0.4, kal: 1.5, pah: 0.6, ton: K, kenarTon: G, ds: 9, dz: 30 }); }

  O.kemik = YUVA.sirtArka; // bileğe yakın geniş kalkan
  O.plaka(Y, { yol: [[-0.2, 11], [0.2, 11], [0.31, 19], [0.37, 32], [0.33, 47], [0.2, 53], [0.1, 41], [0, 36], [-0.1, 41], [-0.22, 53], [-0.35, 47], [-0.38, 32], [-0.31, 19]], h0: 1, kal: 2.4, pah: 1.3, ds: 8.5, cizgi: [[0.26, 22, 0.28, 45, 1.5, I, [0.4, 0.5]], [-0.26, 22, -0.29, 45, 1.5, I, [0.4, 0.5]], [-0.1, 18.5, 0.1, 18.5, 1.6, K]] });
  O.kemik = YUVA.sirtOrta; // yükselen sırt kaması
  O.plaka(Y, { yol: [[0, 27], [0.09, 33], [0.155, 50], [0.24, 66], [0.2, 77], [0.06, 74], [-0.07, 74], [-0.23, 77], [-0.28, 66], [-0.17, 50], [-0.09, 33]], h0: 3.3, kal: 2.2, pah: 1.3, ds: 8.5, kubbe: 1.2, cizgi: [[0.045, 40, 0.15, 68, 1.5, I, [0.5, 0.62]], [-0.045, 40, -0.17, 68, 1.5, I, [0.5, 0.62]]] });
  O.plaka(Y, { yol: [[0, 41], [0.045, 52], [0.075, 65], [0, 69], [-0.09, 65], [-0.05, 52]], h0: 6.2, kal: 1.1, pah: 0.9, ton: A, ds: 8.5 });
  O.kemik = YUVA.sirtOn; // parmak köklerinin önündeki siper ve işaret parmağı yanı
  O.plaka(Y, { yol: [[-0.35, 66], [-0.24, 79.5], [-0.07, 77], [0.06, 77], [0.21, 79.5], [0.3, 66], [0.385, 72], [0.35, 84], [0.24, 87], [0.06, 85], [-0.08, 85], [-0.26, 87], [-0.41, 82], [-0.43, 72]], h0: 1.2, kal: 2, pah: 1, ds: 8.5 });
  O.plaka(Y, { yol: [[0.45, 50], [0.43, 64], [0.46, 84], [0.6, 82], [0.64, 62], [0.58, 48]], h0: 0.6, kal: 1.8, pah: 1, ds: 8.5, cizgi: [[0.525, 56, 0.53, 76, 1.3, I, [0.55, 0.66]]] });

  O.kemik = YUVA.avuc; // avuç: serçe yanı siperi, topuk, parmak dibi yastıkları ve altıgen yayıcının çerçevesi
  O.plaka(Y, { yol: [[-0.45, 22], [-0.47, 56], [-0.5, 74], [-0.63, 76], [-0.7, 58], [-0.68, 26], [-0.58, 14]], h0: 0.6, kal: 1.9, pah: 1.1, ds: 8.5, cizgi: [[-0.57, 28, -0.58, 62, 1.3, I, [0.45, 0.62]]] });
  O.plaka(Y, { yol: [[-0.72, 14], [-0.74, 52], [-0.8, 60], [-0.87, 48], [-0.93, 34], [-0.95, 14], [-0.84, 8]], h0: 0.4, kal: 1.6, pah: 1.1, ds: 9.5 });
  for (const [a, b] of [[0.6, 0.77], [0.8, 0.955], [-0.97, -0.825], [-0.8, -0.67]]) O.plaka(Y, { yol: [[a, 80], [(a + b) / 2, 78], [b, 80], [b, 90], [a, 90]], h0: 0.3, kal: 1.1, pah: 0.8, ds: 9.5 });
  const o = Y.nokta(Y.cevre(60), 60, 0.2); o[0] = EL.yayici[0]; EL.yayici[1] = o[1]; const as = [0, -1, 0];
  O.disk(o, as, 17, 2.4, 6, G, A, { ic: 11.6, pah: 1.1, faz: Math.PI / 6 }); O.disk([o[0], o[1], o[2]], as, 11.8, 0.7, 6, TON_YAY, K, { pah: 0.1, faz: Math.PI / 6 });
  for (let i = 0; i < 3; i++) { const a = (i / 3) * Math.PI * 2, c = Math.cos(a), s = Math.sin(a); O.plaka(duzlem([o[0] + c * 14.3, o[1] - 2.3, o[2] + s * 14.3], [-s, 0, c], [c, 0, s], as), { yol: [[-4, -0.8], [4, -0.8], [3.2, 0.9], [-3.2, 0.9]], kal: 0.5, pah: 0.3, ton: A, ds: 20 }); }
  // panjur: üç kanat altıgeni kapatır, aralarında üç ince ışık yarığı kalır; avuç açılınca kanatlar döner
  for (let i = 0; i < 3; i++) { O.kemik = YUVA.yaprak + i; const e = i - 1, F = duzlem([o[0], o[1] - 1.1, o[2] + EL.kanat[i]], [1, 0, 0], [0, 0, e || 1], as); O.plaka(F, { yol: e ? [[-9.1, -2.5], [9.1, -2.5], [9.1, -0.9], [3.2, 2.7], [-3.2, 2.7], [-9.1, -0.9]] : [[-9.1, -2.6], [9.1, -2.6], [9.1, 2.6], [-9.1, 2.6]], kal: 1.2, pah: 0.6, ds: 30 }); }
}

function bilekVeKol(O) {
  O.kemik = YUVA.koruk; const B = yuzey([{ z: -20, x: 0, y: 0, g: 29, u: 19, a: 18.5, n: 2.4 }, { z: 0, x: 0, y: 0, g: 28.5, u: 18.5, a: 18 }, { z: 20, x: 0, y: 0, g: 29, u: 18, a: 17.5 }]), kr = []; for (let z = -16; z <= 16; z += 4) kr.push([z, (z / 4) & 1 ? 1.8 : 0.2, K, (z / 4) & 1 ? 1 : 0.35]); O.boru(B, kr, { dilim: 16, sert: true });
  O.kemik = YUVA.halka; O.boru(B, [[-6.5, 1.5, K, 0.5], [-5.5, 3.6, A], [-4.2, 4.4, G], [-1, 4.4, I, 0.33], [1, 4.4, G], [4.2, 4.4, A], [5.5, 3.6, K, 0.5], [6.5, 1.5]], { dilim: 20, sert: true });
  for (const k of [0.5, -0.5]) O.plaka(B, { yol: [[k - 0.1, -8], [k + 0.1, -8], [k + 0.13, 0], [k + 0.1, 8], [k - 0.1, 8], [k - 0.13, 0]], h0: 3.5, kal: 2.4, pah: 1, ds: 5, cizgi: [[k - 0.05, 0, k + 0.05, 0, 2, AM]] });
  O.plaka(B, { yol: [[-0.1, -7], [0.1, -7], [0.14, 0], [0.1, 7], [-0.1, 7], [-0.14, 0]], h0: 3.8, kal: 1.8, pah: 1, ds: 5, ton: A });

  const Y = kolY; O.kemik = YUVA.kol; O.boru(Y, [[6, 0.4, D, 0.5], [-14, 0.5], [-56, 0.5], [-104, 0.5], [-136, 0.5], [-138, 2.2, G], [-144, 2.2, K, 0.8], [-146, 0.4, K, 0.4]], { dilim: 22 });
  O.kemik = YUVA.kolOn; // bilek siperi: öne çıkan kama
  O.plaka(Y, { yol: ayna([[0, 3], [0.16, 1], [0.34, -9], [0.47, -12], [0.49, -30], [0.36, -42], [0.2, -37], [0.1, -46], [0, -48]]), h0: 5, kal: 2.4, pah: 1.4, ds: 8.5, cizgi: [[0.25, -14, 0.25, -33, 1.6, I, [0.3, 0.2]], [-0.25, -14, -0.25, -33, 1.6, I, [0.3, 0.2]]] });
  O.plaka(Y, { yol: ayna([[0, -4], [0.07, -11], [0.07, -29], [0, -38]]), h0: 7.3, kal: 1.3, pah: 1, ton: A, ds: 8.5 });
  O.kemik = YUVA.kolAna; // ana kabuk + sırt omurgası + gösterge
  O.plaka(Y, { yol: ayna([[0, -40], [0.14, -38], [0.33, -46], [0.49, -56], [0.5, -108], [0.4, -128], [0.24, -134], [0.12, -142], [0, -142]]), h0: 1.6, kal: 2.6, pah: 1.5, ds: 9.5, dz: 30, cizgi: [[0.225, -50, 0.225, -122, 1.6, I, [0.2, 0]], [-0.225, -50, -0.225, -122, 1.6, I, [0.2, 0]], ...[0.35, -0.35].flatMap(k => [[k - 0.055, -74, k + 0.055, -74, 2.2, I, 0.1], [k - 0.055, -80, k + 0.055, -80, 2.2, I, 0.08], [k - 0.05, -106, k + 0.05, -106, 2.2, I, 0.04], [k - 0.05, -112, k + 0.05, -112, 2.2, I, 0.02]])] });
  O.plaka(Y, { yol: ayna([[0, -52], [0.09, -50], [0.165, -60], [0.165, -114], [0.1, -130], [0, -130]]), h0: 4.1, kal: 2, pah: 1.3, ds: 8.5, dz: 30, cizgi: [[0, -60, 0, -118, 6.4, K]] });
  for (let i = 0; i < 6; i++) O.serit(Y, [-1.7, -114.5 + i * 9.1], [1.7, -114.5 + i * 9.1], 6.4, 6.65, TON_GOSTERGE, { ek: (i + 0.5) / 6, ds: 4 });
  O.kemik = YUVA.kolAlt; // alt kabuk: iki yan kiriş, ortada açık yarık
  for (const s of [1, -1]) { O.plaka(Y, { yol: [[0.56, -14], [0.72, -8], [0.93, -14], [0.95, -60], [0.93, -112], [0.8, -126], [0.58, -120], [0.545, -60]].map(([k, z]) => [k * s, z]), h0: 1, kal: 2.2, pah: 1.3, ds: 9.5, dz: 40, cizgi: [[0.75 * s, -22, 0.75 * s, -104, 1.6, K]] }); }
  // açılır kapaklar: ön kenarından menteşeli
  for (const [y, z0, z1, k0, k1] of [[YUVA.kapakA, -64, -92, 0.265, 0.445], [YUVA.kapakB, -98, -122, 0.27, 0.42]]) { O.kemik = y; for (const s of [1, -1]) O.plaka(Y, { yol: [[k0, z0], [k1, z0 - 4], [k1, z1 + 5], [k1 - 0.06, z1], [k0, z1]].map(([k, z]) => [k * s, z]), h0: 4.6, kal: 1.5, pah: 0.9, ds: 8.5, dz: 40, ton: G }); }
  O.kemik = YUVA.kilit; for (const k of [0.3, -0.3]) O.plaka(Y, { yol: [[k - 0.035, -17], [k + 0.035, -17], [k + 0.035, 0], [k + 0.018, 4], [k - 0.018, 4], [k - 0.035, 0]], h0: 6.2, kal: 2.2, pah: 0.9, ds: 9, kenarEk: 1 });
}
// Parça parça örer (her yield'de tarayıcıya nefes): sayfa açılışı takılmasın
export function* elKalibi() { const O = new Orgu(); yield elGovde(O); for (let f = 0; f < 5; f++) yield parmak(O, f); bilekVeKol(O); return O; }
