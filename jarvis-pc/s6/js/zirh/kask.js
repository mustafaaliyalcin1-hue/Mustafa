// Kask: başa bağlı gerçek parçalar. Önce yan, alın ve çene gelip görüşün çevresine oturur; sonra yüzün üst ve alt yarısı kulak ekseninde dönerek ortada buluşur ve görüşü kapatır.
// Kimse göze 0.5 m'den yakın değildir (çerçeve ~0.56, yüz 0.66–0.7). Derinliği öne sıkıştırılır: gövde ve eldiven kaskın içinden geçmez. Tek çizim, 3 kemik: çerçeve, üst yüz, alt yüz.
import * as THREE from 'three';
import { TON, birlestir, boya } from './plaka.js';
import { ucanMalzeme, ucusYaz } from '../acilis/ucus.js';

const DER = Math.PI / 180;
const kirp = (L, e, x, yon) => { const C = []; for (let i = 0; i < L.length; i++) { const p = L[i], q = L[(i + 1) % L.length], a = (p[e] - x) * yon >= -1e-9, b = (q[e] - x) * yon >= -1e-9; if (a) C.push(p); if (a !== b) { const t = (x - p[e]) / (q[e] - p[e]); C.push([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]); } } return C; };
// Küre üstünde içe (göze) bakan pahlı plaka. yol: [az, el] derece; R dış yüzün, R-kal iç yüzün uzaklığı.
function kabuk({ yol, R, kal = 0.02, pah = 1.2, ton = TON.govde, kenarTon = TON.acik, yanTon = TON.koyu, damar = [], damarTon = TON.isik, kemik = 0, adim = 7 }) {
  const P = [], N = [], T = [], a = new THREE.Vector3(), b = new THREE.Vector3(), n = new THREE.Vector3(), nok = ([az, el], r) => [Math.sin(az * DER) * Math.cos(el * DER) * r, Math.sin(el * DER) * r, -Math.cos(az * DER) * Math.cos(el * DER) * r];
  const ucgen = (A, B, C, ton) => { a.set(B[0] - A[0], B[1] - A[1], B[2] - A[2]); b.set(C[0] - A[0], C[1] - A[1], C[2] - A[2]); n.crossVectors(a, b); if (n.lengthSq() < 1e-16) return; n.normalize(); P.push(...A, ...B, ...C); for (let i = 0; i < 3; i++) { N.push(n.x, n.y, n.z); T.push(ton); } };
  const alan = yol.reduce((t, p, i) => { const q = yol[(i + 1) % yol.length]; return t + p[0] * q[1] - q[0] * p[1]; }, 0); if (alan < 0) yol = [...yol].reverse();
  const mx = yol.reduce((t, p) => t + p[0], 0) / yol.length, my = yol.reduce((t, p) => t + p[1], 0) / yol.length, ic = yol.map(([x, y]) => { const l = Math.hypot(x - mx, y - my) || 1, k = Math.max(0, 1 - pah * 1.3 / l); return [mx + (x - mx) * k, my + (y - my) * k]; });
  const yuz = (L, r, ton) => { const x0 = Math.min(...L.map(p => p[0])), x1 = Math.max(...L.map(p => p[0])), y0 = Math.min(...L.map(p => p[1])), y1 = Math.max(...L.map(p => p[1])), nx = Math.max(1, Math.round((x1 - x0) / adim)), ny = Math.max(1, Math.round((y1 - y0) / (adim * 1.6)));
    for (let i = 0; i < nx; i++) { const S = kirp(kirp(L, 0, x0 + (x1 - x0) * i / nx, 1), 0, x0 + (x1 - x0) * (i + 1) / nx, -1); for (let j = 0; j < ny; j++) { const Q = kirp(kirp(S, 1, y0 + (y1 - y0) * j / ny, 1), 1, y0 + (y1 - y0) * (j + 1) / ny, -1); for (let k = 1; k < Q.length - 1; k++) ucgen(nok(Q[0], r), nok(Q[k], r), nok(Q[k + 1], r), ton); } } };
  const yan = (A, r0, B, r1, ton) => { for (let i = 0; i < A.length; i++) { const j = (i + 1) % A.length, D = Math.max(1, Math.round(Math.hypot(A[j][0] - A[i][0], A[j][1] - A[i][1]) / adim)), L = (K, t) => [K[i][0] + (K[j][0] - K[i][0]) * t, K[i][1] + (K[j][1] - K[i][1]) * t]; for (let d = 0; d < D; d++) { const p = nok(L(A, d / D), r0), q = nok(L(A, (d + 1) / D), r0), r = nok(L(B, (d + 1) / D), r1), s = nok(L(B, d / D), r1); ucgen(p, q, r, ton); ucgen(p, r, s, ton); } } };
  const rp = R - kal + Math.min(kal * 0.7, pah * DER * R); yuz(ic, R - kal, ton); yan(yol, rp, ic, R - kal, kenarTon); yan(yol, R, yol, rp, yanTon);
  for (const [[x0, y0], [x1, y1], g = 0.4] of damar) { const dx = x1 - x0, dy = y1 - y0, l = Math.hypot(dx, dy) || 1, ox = -dy / l * g / 2, oy = dx / l * g / 2; yuz([[x0 - ox, y0 - oy], [x1 - ox, y1 - oy], [x1 + ox, y1 + oy], [x0 + ox, y0 + oy]], R - kal - 0.0012, damarTon); }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); geo.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); geo.setAttribute('aTon', new THREE.Float32BufferAttribute(T, 1)); geo.setAttribute('aKemik', new THREE.Float32BufferAttribute(new Float32Array(T.length).fill(kemik), 1)); geo.userData = { mx, my };
  geo.userData.orta = nok([mx, my], R); return geo;
}

// Kask saati (sn): yanlar 0, alın ve çene 0.55; yüz KAPAN[0]'da iner, KAPAN[1]'de kapanır
export const KAPAN = [1.25, 2.4], CERCEVE_KILIT = [0.95, 1.5];
function parcalar() {
  const L = [], G = TON.govde, A = TON.acik, KY = TON.koyu, IS = TON.isik;
  const cev = ([x, y], s) => [x * s, y];
  // çerçeve parçası: bas/orta başın çerçevesinde metre (x sağ, z arka)
  function koy(o, bas, orta, an, sure, aci, ikiz = false) { for (const s of ikiz ? [-1, 1] : [1]) { const g = kabuk({ ...o, yol: o.yol.map(p => cev(p, s)), damar: (o.damar || []).map(([p, q, w]) => [cev(p, s), cev(q, s), w]) }), c = g.userData.orta, u = Math.hypot(...c);
    L.push(ucusYaz(g, { merkez: c, son: c, bas: [bas[0] * s, bas[1], bas[2]], orta: [orta[0] * s, orta[1], orta[2]], dis: [c[0] / u, c[1] / u, c[2] / u], don: [0.3, 1, 0.2 * s, aci * s], an, sure, pay: 0.05 })); } }
  // yanlar: şakak, yanak, kulak; iç kenarları görüşün yan sınırında (~46°) başlar
  koy({ yol: [[45, 15], [52, 4], [74, 4], [74, 34], [56, 38], [47, 28]], R: 0.58, kal: 0.03, ton: G, damar: [[[50.5, 16], [50.5, 26], 0.6], [[50.5, 26], [56, 33.5], 0.6]] }, [0.5, 0.25, 0.85], [1.0, 0.16, 0.0], 0.0, 0.85, 2.2, true);
  koy({ yol: [[47, -3], [53, 2.5], [74, 2.5], [74, -28], [57, -33], [47.5, -20]], R: 0.575, kal: 0.034, ton: G, damar: [[[51.5, -8], [51.5, -19], 0.6]] }, [0.55, -0.35, 0.8], [1.0, -0.2, -0.05], 0.1, 0.85, -2.4, true);
  koy({ yol: [[56, -13], [72, -13], [72, 13], [56, 13], [52.5, 7], [52.5, -7]], R: 0.55, kal: 0.016, pah: 1, ton: A, kenarTon: G, damar: [[[56.5, -3], [56.5, 3], 0.9]], damarTon: TON.amber }, [0.4, 0.0, 0.95], [1.05, 0.05, 0.2], 0.3, 0.8, 3, true);
  // alın: arkadan, başın üstünden gelir
  koy({ yol: [[-17, 34], [17, 34], [22, 42], [17, 58], [-17, 58], [-22, 42]], R: 0.575, kal: 0.035, ton: G, damar: [[[-9, 38.5], [9, 38.5], 0.6]] }, [0, 0.55, 0.9], [0, 1.15, 0.1], 0.5, 0.9, 1.4);
  koy({ yol: [[20, 33], [41, 27], [46, 33], [42, 52], [21, 56], [24.5, 42]], R: 0.585, kal: 0.028, ton: KY, kenarTon: G, damar: [[[27, 36], [40, 32.5], 0.5]] }, [0.5, 0.5, 0.9], [0.55, 1.05, 0.1], 0.6, 0.9, 1.8, true);
  // çene: alttan
  koy({ yol: [[-15, -36], [15, -36], [20, -43], [14, -60], [-14, -60], [-20, -43]], R: 0.575, kal: 0.035, ton: G, damar: [[[-5, -40], [5, -40], 0.7]], damarTon: TON.amber }, [0, -1.0, 0.1], [0, -0.75, -0.75], 0.55, 0.9, -1.4);
  koy({ yol: [[18, -35], [40, -29], [46, -34], [41, -54], [19, -58], [23, -44]], R: 0.585, kal: 0.028, ton: KY, kenarTon: G, damar: [[[25, -38], [38, -34.5], 0.5]] }, [0.5, -0.95, 0.3], [0.7, -0.65, -0.55], 0.62, 0.9, -1.8, true);

  // ---- yüz: s=+1 üst, -1 alt. Kenar sıfır yükseklikte; kapalıyken iki ağız tek çizgide buluşur
  const yuzKoy = (s, o) => { const g = kabuk({ ...o, kemik: s > 0 ? 1 : 2, yol: o.yol.map(([x, y]) => [x, y * s]), damar: (o.damar || []).map(([p, q, w]) => [[p[0], p[1] * s], [q[0], q[1] * s], w]) }); L.push(ucusYaz(g, { merkez: [0, 0, 0], son: [0, 0, 0], bas: [0, 0, 0], orta: [0, 0, 0], dis: [0, 0, 0], an: -1e3, sure: 1 })); };
  const dort = (a, b, c, d) => [[a, c], [b, c], [b, d], [a, d]];
  for (const s of [1, -1]) {
    yuzKoy(s, { yol: dort(-112, 112, 0.25, 88), R: 0.705, kal: 0.006, pah: 0.1, ton: KY, adim: 14 }); // ışık geçirmeyen arka kabuk
    yuzKoy(s, { yol: dort(-112, 112, 0, 0.9), R: 0.7, kal: 0.045, pah: 0.05, ton: IS, kenarTon: IS, yanTon: KY, adim: 6 }); // ağız: iki yarının buluşan ışık kenarı
    for (let i = -2; i <= 2; i++) { const o = i * 30, k = Math.abs(i) === 2 ? 3 : 0; yuzKoy(s, { yol: [[o - 14.6, 1.1], [o + 14.6, 1.1], [o + 14.6, 6.5], [o + 11, 9.2], [o - 11, 9.2], [o - 14.6, 6.5]], R: 0.7, kal: 0.05 - k * 0.004, pah: 1, ton: i ? G : A, kenarTon: i ? A : G, yanTon: KY, damar: i && Math.abs(i) < 2 ? [[[o - 6, 4.6], [o + 6, 4.6], 0.5]] : i ? [] : [[[o - 2, 4.6], [o + 2, 4.6], 0.8]], damarTon: i ? IS : TON.amber }); } // kalın dudak
    for (let i = -2; i <= 2; i++) { const o = i * 27; yuzKoy(s, { yol: [[o - 12.9, 12], [o - 9.5, 10], [o + 9.5, 10], [o + 12.9, 12], [o + 12.9, 27], [o - 12.9, 27]], R: 0.7, kal: 0.03, pah: 1.3, ton: G, damar: i % 2 ? [[[o - 7, 15], [o - 7, 23], 0.45], [[o + 7, 15], [o + 7, 23], 0.45]] : [] });
      if (!(i % 2)) for (let j = 0; j < 3; j++) yuzKoy(s, { yol: [[o - 7.5, 14.6 + j * 3.6], [o + 7.5, 14.6 + j * 3.6], [o + 6.4, 16.6 + j * 3.6], [o - 6.4, 16.6 + j * 3.6]], R: 0.675, kal: 0.012, pah: 0.6, ton: KY, kenarTon: G }); } // soğutma kanatları
    for (let i = -2; i < 2; i++) { const o = i * 30 + 15; yuzKoy(s, { yol: [[o - 14.4, 28.4], [o + 14.4, 28.4], [o + 14.4, 47], [o + 9, 51], [o - 9, 51], [o - 14.4, 47]], R: 0.7, kal: 0.024, pah: 1.4, ton: i % 2 ? KY : G, kenarTon: G, damar: [[[o - 9, 32], [o + 9, 32], 0.45]] }); }
    for (let i = -1; i <= 1; i++) { const o = i * 46; yuzKoy(s, { yol: [[o - 21, 53], [o + 21, 53], [o + 21, 78], [o - 21, 78]], R: 0.7, kal: 0.016, pah: 2, ton: KY, kenarTon: G }); }
  }
  return L;
}

let geo = null;
export function kaskKur(J) {
  geo ||= birlestir(parcalar());
  const m = ucanMalzeme(J, 3, { side: THREE.DoubleSide }), mesh = new THREE.Mesh(geo, m); mesh.frustumCulled = false; mesh.name = 'zirh-kask'; mesh.renderOrder = 2;
  m.vertexShader = m.vertexShader.replace('gl_Position = projectionMatrix * p;', 'gl_Position = projectionMatrix * p; gl_Position.z = gl_Position.z * 0.05 - 0.95 * gl_Position.w;');
  const U = m.uniforms, KEM = U.uKemik.value, kok = new THREE.Matrix4(), _r = new THREE.Matrix4(), BIR = new THREE.Vector3(1, 1, 1);
  // kulak ekseninde açı: görüş dışından (95°) 5°'ye yumuşak iner, sonra tok biçimde kapanır. Dünya değil yalnız parça döner.
  const acik = T => { const a = Math.min(1, Math.max(0, (T - KAPAN[0]) / (KAPAN[1] - KAPAN[0] - 0.24))), b = Math.min(1, Math.max(0, (T - KAPAN[1] + 0.24) / 0.24)), e = a * a * (3 - 2 * a); return (1 - e) * 90 + 5 * (1 - b * b * b); };
  const api = { mesh, acik,
    basla() { if (!mesh.parent) J.sahne.add(mesh); mesh.visible = false; U.uIsi.value = 0.55; },
    ayarla(T) { // T: kask saati
      mesh.visible = T > 0; if (!mesh.visible) return; const b = J.bas, a = acik(T) * DER, son = Math.min(1, Math.max(0, (T - KAPAN[1] + 0.35) / 0.5));
      kok.compose(b.konum, b.yon, BIR); U.uKok.value.setFromMatrix4(kok); U.uT.value = T; U.uParla.value = J.durum.kalite ? 0.8 : 0.4;
      KEM[0].copy(kok); KEM[1].multiplyMatrices(kok, _r.makeRotationX(a)); KEM[2].multiplyMatrices(kok, _r.makeRotationX(-a * 1.02)); // üst arkadan öne iner, alt aşağıdan yukarı çıkar
      U.uTon.value.setScalar(1 - 0.72 * son); U.uIsi.value = 0.55 + 0.45 * son; }, // dışarının ışığı kesildikçe iç yüzler kararır, damarlar kalır
    sok() { mesh.removeFromParent(); mesh.visible = false; }, boya: T => boya(m, T) };
  return api;
}
