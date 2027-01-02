// Zırh mankeni: girişteki gövde zırhının parçaları ayakta duran bir bedene oturtulur; kask, ön kol ve eller burada eklenir. Tek geometri, ışıksız.
// Çerçeve: yer y = 0, -z ön, tepe ≈ 1.78. aBol: bölge (0 baş, 1 göğüs, 2 sol kol, 3 sağ kol, 4 bel, 5 bacak). aYer: parçanın kendi çerçevesindeki yeri (desen için).
import * as THREE from 'three';
import { levha, YOL, TON, birlestir } from '../../zirh/plaka.js';
import { govdeKur } from '../../zirh/govde.js';
const DER = Math.PI / 180, KEMIK = [[0, 1.4, 0], [0, 0.9, 0], [-0.095, 0.9, 0], [-0.1, 0.49, -0.02], [-0.1, 0.075, 0], [0.095, 0.9, 0], [0.1, 0.49, -0.02], [0.1, 0.075, 0], [-0.185, 1.39, 0.005], [0.185, 1.39, 0.005]], BOLGE = [1, 4, 5, 5, 5, 5, 5, 5, 2, 3];
export const YER = { bas: [0, 1.62, -0.05], gogus: [0, 1.28, -0.16], solKol: [-0.27, 1.0, -0.04], sagKol: [0.27, 1.0, -0.04], bel: [0, 0.98, -0.16], bacak: [0.12, 0.45, -0.1], sirt: [0, 1.3, 0.16], ayak: [0.1, 0.1, -0.1] }, BOY = 1.78;

function ekler() {
  const L = [], m = new THREE.Matrix4(), r = new THREE.Matrix4(), t = new THREE.Vector3(), d = new THREE.Vector3(), u = new THREE.Vector3(0, 1, 0); let bolge = 0; const U = new THREE.Matrix4();
  const al = g => { const n = g.attributes.position.count; g.setAttribute('aYer', g.attributes.position.clone()); g.applyMatrix4(U); g.setAttribute('aBol', new THREE.BufferAttribute(new Float32Array(n).fill(bolge), 1)); g.deleteAttribute('aKemik'); L.push(g); };
  const koy = ({ f = 0, R, y = 0, x = 0, z = 0, egim = 0, yan = 0, buk = R, ...o }) => { const a = f * DER; d.set(Math.sin(a), 0, -Math.cos(a)); t.crossVectors(d, u); m.makeBasis(t, d, u).setPosition(x + d.x * R, y, z + d.z * R); if (egim) m.multiply(r.makeRotationX(egim * DER)); if (yan) m.multiply(r.makeRotationY(yan * DER)); al(levha({ buk, mat: m, ...o })); };
  const ikiz = o => { for (const s of [-1, 1]) koy({ ...o, f: (o.f || 0) * s, x: (o.x || 0) * s, yan: (o.yan || 0) * s, yol: s > 0 ? o.yol : o.yol.map(([a, b]) => [-a, b]), damar: (o.damar || []).map(([p, q, w]) => s > 0 ? [p, q, w] : [[-p[0], p[1]], [-q[0], q[1]], w]) }); };
  const boru = (H, n = 16) => { const P = [], N = [], T = [], k = (h, i) => { const a = i / n * Math.PI * 2; return [(h[3] || 0) + Math.cos(a) * h[1], h[0], (h[4] || 0) + Math.sin(a) * h[2]]; }, dk = (j, i) => { const a = i / n * Math.PI * 2, A = H[Math.max(0, j - 1)], B = H[Math.min(H.length - 1, j + 1)], e = (A[1] - B[1]) / ((B[0] - A[0]) || 1e-4); t.set(Math.cos(a) / H[j][1], 0, Math.sin(a) / H[j][2]).normalize(); t.y = e; t.normalize(); return [t.x, t.y, t.z]; };
    for (let j = 0; j < H.length - 1; j++) for (let i = 0; i < n; i++) for (const [a, b] of [[j, i], [j + 1, i], [j + 1, i + 1], [j, i], [j + 1, i + 1], [j, i + 1]]) { P.push(...k(H[a], b)); N.push(...dk(a, b)); T.push(TON.koyu); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('aTon', new THREE.Float32BufferAttribute(T, 1)); al(g); };
  const G = TON.govde, A = TON.acik, K = TON.koyu;

  // ---- kask: öne doğru uzayan, köşeli çeneli, tek çizgi vizörlü
  bolge = 0; U.makeScale(1.1, 1.08, 1.1).setPosition(0, 1.59, -0.012);
  boru([[-0.115, 0.05, 0.055, 0, 0.005], [-0.09, 0.066, 0.078, 0, -0.008], [-0.02, 0.079, 0.094, 0, -0.004], [0.045, 0.08, 0.096, 0, 0.0], [0.1, 0.062, 0.078, 0, 0.006], [0.132, 0.03, 0.04, 0, 0.01], [0.14, 0.001, 0.001, 0, 0.01]], 20);
  koy({ R: 0.088, y: 0.012, buk: 0.088, yol: [[-0.078, -0.012], [0, -0.022], [0.078, -0.012], [0.078, 0.014], [0.03, 0.01], [0, 0.002], [-0.03, 0.01], [-0.078, 0.014]], kal: 0.006, pah: 0.002, ton: K, kenarTon: K, damar: [[[0.008, -0.009], [0.07, 0.002], 0.0095], [[-0.008, -0.009], [-0.07, 0.002], 0.0095]] }); // vizör
  koy({ R: 0.086, y: 0.066, egim: 24, buk: 0.088, yol: [[-0.06, -0.028], [-0.024, -0.03], [0, -0.042], [0.024, -0.03], [0.06, -0.028], [0.068, 0.012], [0.04, 0.046], [-0.04, 0.046], [-0.068, 0.012]], kal: 0.011, pah: 0.005, ton: G }); // alın
  koy({ R: 0.085, y: 0.104, egim: 46, buk: 0.1, yol: [[-0.013, -0.05], [0.013, -0.05], [0.02, 0.0], [0.014, 0.055], [-0.014, 0.055], [-0.02, 0.0]], kal: 0.016, pah: 0.006, ton: A, kenarTon: G, damar: [[[0, -0.032], [0, 0.005], 0.004]] }); // tepe sırtı
  koy({ f: 180, R: 0.088, y: 0.1, egim: 42, buk: 0.1, yol: [[-0.014, -0.06], [0.014, -0.06], [0.02, 0.0], [0.014, 0.05], [-0.014, 0.05], [-0.02, 0.0]], kal: 0.016, pah: 0.006, ton: A, kenarTon: G });
  ikiz({ f: 50, R: 0.07, y: 0.096, egim: 40, buk: 0.088, yol: [[-0.032, -0.04], [0.036, -0.046], [0.046, 0.0], [0.026, 0.042], [-0.022, 0.05]], kal: 0.01, pah: 0.005, ton: G });
  ikiz({ f: 130, R: 0.074, y: 0.088, egim: 32, buk: 0.09, yol: [[-0.046, -0.05], [0.04, -0.05], [0.04, 0.02], [0.02, 0.048], [-0.03, 0.044]], kal: 0.01, pah: 0.005, ton: G });
  koy({ R: 0.094, y: -0.052, egim: -9, buk: 0.075, yol: [[-0.026, -0.05], [0.026, -0.05], [0.04, -0.012], [0.05, 0.034], [0.02, 0.026], [-0.02, 0.026], [-0.05, 0.034], [-0.04, -0.012]], kal: 0.012, pah: 0.005, ton: A, kenarTon: G, damar: [[[-0.016, -0.012], [0.016, -0.012], 0.0035], [[-0.013, -0.024], [0.013, -0.024], 0.0035]] }); // ağızlık
  ikiz({ f: 50, R: 0.084, y: -0.048, egim: -7, buk: 0.08, yol: [[-0.044, -0.036], [0.01, -0.05], [0.042, -0.026], [0.045, 0.04], [-0.022, 0.036], [-0.044, 0.02]], kal: 0.012, pah: 0.005, ton: G }); // yanak
  ikiz({ f: 90, R: 0.081, y: -0.002, buk: 0.3, yol: [[-0.024, -0.03], [0.02, -0.034], [0.034, 0.0], [0.02, 0.034], [-0.024, 0.03], [-0.034, 0.0]], kal: 0.017, pah: 0.006, ton: A, kenarTon: G, damar: [[[-0.01, 0], [0.012, 0], 0.005]], damarTon: TON.amber }); // kulak
  ikiz({ f: 128, R: 0.088, y: -0.02, buk: 0.085, yol: YOL.dik(0.056, 0.085, 0.014), kal: 0.009, pah: 0.004, ton: G }); koy({ f: 180, R: 0.094, y: -0.01, buk: 0.085, yol: YOL.yamuk(0.06, 0.085, 0.11), kal: 0.01, pah: 0.005, ton: G, damar: [[[-0.016, -0.02], [0.016, -0.02], 0.004]] });
  koy({ f: 180, R: 0.074, y: -0.088, buk: 0.075, yol: YOL.yamuk(0.09, 0.1, 0.04), kal: 0.009, pah: 0.004, ton: K, kenarTon: G });

  // ---- ön kol ve yumruk
  for (const s of [-1, 1]) { bolge = s < 0 ? 2 : 3; U.makeRotationFromEuler(new THREE.Euler(-0.3, 0, s * 0.1, 'ZXY')).setPosition(s * 0.187, 1.19, 0.008); const ay = L0 => s > 0 ? L0 : L0.map(([a, b]) => [-a, b]), p = o => koy({ ...o, f: (o.f || 0) * s, yol: ay(o.yol), damar: (o.damar || []).map(([a, b, w]) => s > 0 ? [a, b, w] : [[-a[0], a[1]], [-b[0], b[1]], w]) });
    boru([[-0.3, 0.001, 0.001], [-0.298, 0.028, 0.033], [-0.255, 0.029, 0.034], [-0.15, 0.04, 0.043], [-0.05, 0.05, 0.051], [0.0, 0.048, 0.049], [0.035, 0.042, 0.043], [0.045, 0.001, 0.001]], 14);
    p({ f: 180, R: 0.05, y: 0.006, buk: 0.055, yol: [[-0.03, -0.045], [0.03, -0.045], [0.042, 0], [0.026, 0.042], [-0.026, 0.042], [-0.042, 0]], kal: 0.016, pah: 0.007, ton: A, kenarTon: G }); // dirsek
    p({ f: 96, R: 0.05, y: -0.125, egim: 4, buk: 0.052, yol: [[-0.042, -0.108], [0.042, -0.108], [0.062, -0.01], [0.06, 0.07], [0.03, 0.095], [-0.03, 0.095], [-0.06, 0.07], [-0.062, -0.01]], kal: 0.013, pah: 0.006, ton: G, damar: [[[-0.026, -0.085], [-0.03, 0.05], 0.004], [[0.026, -0.085], [0.03, 0.05], 0.004]] }); // dış kabuk
    p({ f: 96, R: 0.063, y: -0.13, egim: 4, buk: 0.065, yol: [[-0.014, -0.07], [0.014, -0.07], [0.02, 0.02], [0, 0.06], [-0.02, 0.02]], kal: 0.008, pah: 0.004, ton: A, damar: [[[-0.006, -0.03], [0.006, -0.03], 0.004]], damarTon: TON.amber });
    p({ f: -84, R: 0.047, y: -0.13, egim: 4, buk: 0.05, yol: YOL.yamuk(0.066, 0.1, 0.18), kal: 0.01, pah: 0.005, ton: K, kenarTon: G });
    for (const y of [-0.245, -0.262]) p({ f: 96, R: 0.034, y, buk: 0.036, yol: YOL.dik(0.15, 0.012, 0.003), kal: 0.007, pah: 0.003, ton: A, kenarTon: G }); // bilezik
    boru([[-0.392, 0.001, 0.001], [-0.39, 0.02, 0.038, 0, -0.006], [-0.37, 0.026, 0.044, 0, -0.006], [-0.325, 0.027, 0.043, 0, -0.005], [-0.295, 0.024, 0.033, 0, 0]], 12);
    p({ f: 92, R: 0.024, y: -0.322, z: -0.004, buk: 0.07, yol: [[-0.036, -0.03], [0.036, -0.03], [0.042, 0.0], [0.028, 0.032], [-0.028, 0.032], [-0.042, 0.0]], kal: 0.01, pah: 0.005, ton: G, damar: [[[-0.014, 0.012], [0.014, 0.012], 0.0035]] }); // elin sırtı
    for (let i = 0; i < 4; i++) p({ f: 92, R: 0.021, y: -0.372, z: -0.034 + i * 0.019, egim: -14, buk: 0.3, yol: YOL.dik(0.0165, 0.036, 0.004), kal: 0.011, pah: 0.004, ton: G, kenarTon: A }); // parmak boğumları
    p({ f: 20, R: 0.042, y: -0.335, buk: 0.04, yol: YOL.dik(0.024, 0.055, 0.006), kal: 0.01, pah: 0.004, ton: G }); }
  return L;
}
let geo = null; // bir kez örülür (~1,2 MB), açık kalan oturum boyunca yeniden kullanılır
export function mankenGeo(J) {
  if (geo) return geo; const k = J.acilis?.govde?.mesh?.geometry || govdeKur(J).mesh.geometry, n = k.attributes.position.count, p = new Float32Array(k.attributes.position.array), kem = k.attributes.aKemik.array, b = new Float32Array(n), g = new THREE.BufferGeometry();
  for (let i = 0; i < n; i++) { const m = kem[i] | 0, K = KEMIK[m]; p[i * 3] += K[0]; p[i * 3 + 1] += K[1]; p[i * 3 + 2] += K[2]; b[i] = BOLGE[m]; }
  g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(k.attributes.normal.array), 3)); g.setAttribute('aTon', new THREE.BufferAttribute(new Float32Array(k.attributes.aTon.array), 1)); g.setAttribute('aYer', new THREE.BufferAttribute(new Float32Array(k.attributes.position.array), 3)); g.setAttribute('aBol', new THREE.BufferAttribute(b, 1));
  geo = birlestir([g, ...ekler()]); geo.computeBoundingSphere(); geo.computeBoundingBox(); return geo;
}
