// Görev ailesinin katı parçaları: kesitlerden örülen pahlı gövdeler, tek çizimlik sürü (dron, ped) ve kemikli robot (antrenör, şutör).
// Malzeme zırhla ortak (js/zirh/plaka.js): koyu grafit, buz mavisi damar, az amber.
import * as THREE from 'three';
import { plakaMalzeme, boya, TON, birlestir } from '../../zirh/plaka.js';
export { TON, boya };
const V = () => new THREE.Vector3(), a = V(), b = V(), c = V(), A = V(), B = V(), C = V(), m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), eu = new THREE.Euler(), BIR = new THREE.Vector3(1, 1, 1);

// L: alttan üste kesitler [y, yarı gen (x), yarı derinlik (z), pah, ton?, ox?, oz?]. Ton, o kesitten yukarı çıkan yüzündür.
export function loft(L, { ton = TON.govde, ust = ton, alt = TON.koyu } = {}) {
  const P = [], N = [], T = [], kose = L.map(([y, x, z, k = 0, , ox = 0, oz = 0]) => { k = Math.min(k, x * 0.95, z * 0.95); return [[x, z - k], [x - k, z], [k - x, z], [-x, z - k], [-x, k - z], [k - x, -z], [x - k, -z], [x, k - z]].map(([u, w]) => [u + ox, y, w + oz]); }), orta = L.map(([y, , , , , ox = 0, oz = 0]) => [ox, y, oz]);
  const ucgen = (p, r, s, ic, t) => { A.fromArray(p); B.fromArray(r); C.fromArray(s); a.subVectors(B, A).cross(b.subVectors(C, A)); if (a.lengthSq() < 1e-16) return; a.normalize(); c.copy(A).add(B).add(C).divideScalar(3).sub(b.fromArray(ic)); const ters = a.dot(c) < 0; if (ters) a.negate(); P.push(...p, ...(ters ? s : r), ...(ters ? r : s)); for (let i = 0; i < 3; i++) { N.push(a.x, a.y, a.z); T.push(t); } };
  for (let i = 0; i < L.length - 1; i++) { const ic = orta[i].map((v, j) => (v + orta[i + 1][j]) / 2), t = L[i][4] ?? ton; for (let j = 0; j < 8; j++) { const k = (j + 1) % 8; ucgen(kose[i][j], kose[i][k], kose[i + 1][k], ic, t); ucgen(kose[i][j], kose[i + 1][k], kose[i + 1][j], ic, t); } }
  for (const [i, t] of [[0, alt], [L.length - 1, ust]]) { const ic = orta[i ? i - 1 : 1]; for (let j = 1; j < 7; j++) ucgen(kose[i][0], kose[i][j], kose[i][j + 1], ic, t); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('aTon', new THREE.Float32BufferAttribute(T, 1)); return g;
}
// pahlı kutu: yarı boylar
export const kutu = (x, y, z, ton = TON.govde, p = Math.min(x, y, z) * 0.35) => loft([[-y, x - p, z - p, p], [p - y, x, z, p], [y - p, x, z, p], [y, x - p, z - p, p]], { ton, ust: ton, alt: ton });
// parçayı yerine koy: k kemik/parça no, p yer, r dönme (rad), s ölçek. Ayna: x
export function koy(g, { k = 0, p = [0, 0, 0], r = [0, 0, 0], s = 1 } = {}) {
  g.applyMatrix4(m4.compose(a.fromArray(p), q.setFromEuler(eu.set(...r)), b.setScalar(s))); const n = g.attributes.position.count; g.computeBoundingBox(); g.boundingBox.getCenter(c); const M = new Float32Array(n * 3); for (let i = 0; i < n; i++) c.toArray(M, i * 3);
  g.setAttribute('aKemik', new THREE.BufferAttribute(new Float32Array(n).fill(k), 1)); g.setAttribute('aMer', new THREE.BufferAttribute(M, 3)); g.boundingBox = null; return g;
}
export const birlesik = L => birlestir(L);
const deg = (s, x, y) => { if (!s.includes(x)) console.warn('[jarvis] görev: plaka gölgelendiricisi değişmiş:', x.slice(0, 40)); return s.replace(x, y); };

// Sürü: aynı kalıptan N tane, tek çizim. Her birinin yeri, duruşu, ışığı, erimesi, dağılması (plakalar merkezden uçar), parlaması ve vurgu rengi ayrı. Parça no 1: kendi ekseninde döner (pervane).
export class Suru {
  constructor(J, geo, N, { ad = 'suru', sira = 61 } = {}) {
    const g = this.geo = new THREE.InstancedBufferGeometry(); for (const k in geo.attributes) g.setAttribute(k, geo.attributes[k]); this.kalip = geo; this.N = N; this.ucgen = geo.attributes.position.count / 3; this.d = new Float32Array(N * 16); this.tampon = new THREE.InstancedInterleavedBuffer(this.d, 16, 1); this.tampon.setUsage(THREE.DynamicDrawUsage); ['iP', 'iQ', 'iE', 'iR'].forEach((k, i) => g.setAttribute(k, new THREE.InterleavedBufferAttribute(this.tampon, 4, i * 4))); g.instanceCount = 0;
    const M = this.mat = plakaMalzeme(J, {}); let v = M.vertexShader, f = M.fragmentShader;
    v = deg(v, 'attribute float aTon;', `attribute float aTon, aKemik; attribute vec3 aMer; attribute vec4 iP, iQ, iE, iR; varying vec3 vIk, vRk; vec3 qd(vec4 q, vec3 p){ return p + 2.0 * cross(q.xyz, cross(q.xyz, p) + q.w * p); } vec3 ed(vec3 e, float t, vec3 p){ float c = cos(t), s = sin(t); return p * c + cross(e, p) * s + e * dot(e, p) * (1.0 - c); }`);
    v = deg(v, 'vY = position;', `vY = position; { vec3 m = aMer, k = yer - m; if (aKemik > 0.5) { float w = iR.w * (aKemik > 1.5 ? -1.0 : 1.0), cw = cos(w), sw = sin(w); k = vec3(k.x * cw + k.z * sw, k.y, k.z * cw - k.x * sw); dik = vec3(dik.x * cw + dik.z * sw, dik.y, dik.z * cw - dik.x * sw); }
        if (iE.z > 0.0) { vec3 e = normalize(m.yzx + vec3(0.03, 0.05, 0.02)); k = ed(e, iE.z * 7.0, k); dik = ed(e, iE.z * 7.0, dik); m *= 1.0 + iE.z * 3.2; k *= 1.0 - smoothstep(0.4, 1.0, iE.z); } yer = iP.xyz + qd(iQ, (m + k) * iP.w); yer.y -= iE.z * iE.z * 0.35 * iP.w; dik = qd(iQ, dik); vIk = iE.xyw; vRk = iR.rgb; }`);
    f = deg(f, 'uniform float uIsi, uGor, uZ;', 'varying vec3 vIk, vRk;\n#define uIsi vIk.x\n#define uGor vIk.y\n'); f = deg(f, 'vTon > 3.5 ? uAmber', 'vTon > 3.5 ? vRk'); f = deg(f, '+ 0.25 * uIsi, uIsi), 1.0)', '+ (vTon > 3.5 ? 0.05 : 0.25) * uIsi, uIsi) + vIk.z * 0.5, 1.0)'); f = deg(f, 'gl_FragColor = vec4(c + uBuz * kn, 1.0); }', 'gl_FragColor = vec4(c + mix(uBuz, vRk, 0.6) * kn + (vRk * 0.6 + 0.3) * vIk.z, 1.0); }');
    f = deg(f, 'vY * 420.0', 'vY * 22.0'); M.vertexShader = v; M.fragmentShader = f; this.mesh = new THREE.Mesh(g, M); this.mesh.name = ad; this.mesh.frustumCulled = false; this.mesh.renderOrder = sira; this.mesh.userData.isinYok = true; this.mesh.visible = false; J.kok.dunya.add(this.mesh); this.n = 0;
  }
  basla() { this.n = 0; }
  // p yer, r ölçek, qt duruş, isi 0..1, gor 0..1 (erime), patla 0..1 (dağılma), flas 0..1, renk [r,g,b], faz pervane açısı
  ekle(p, r, qt, isi, gor, patla, flas, renk, faz) { if (this.n >= this.N) return; const d = this.d, j = this.n++ * 16; d[j] = p.x; d[j + 1] = p.y; d[j + 2] = p.z; d[j + 3] = r; d[j + 4] = qt.x; d[j + 5] = qt.y; d[j + 6] = qt.z; d[j + 7] = qt.w; d[j + 8] = isi; d[j + 9] = gor; d[j + 10] = patla; d[j + 11] = flas; d[j + 12] = renk[0]; d[j + 13] = renk[1]; d[j + 14] = renk[2]; d[j + 15] = faz; }
  bitir() { this.geo.instanceCount = this.n; this.mesh.visible = this.n > 0; if (this.n) this.tampon.needsUpdate = true; }
  tema(t) { boya(this.mat, t); }
  birak() { this.mesh.removeFromParent(); this.geo.dispose(); this.kalip.dispose(); this.mat.dispose(); }
}

// ---------------------------------------------------------------- robot: kemikleri kök çerçevesinde verilir (x sağı, y yukarı, +z yüzü). Uzuv kalıpları kemikten -y'ye uzanır.
export class Robot {
  constructor(J, geo, n, ad) { this.n = n; this.kok = new THREE.Matrix4(); this.mat = plakaMalzeme(J, { kemik: n }); this.K = this.mat.uniforms.uKemik.value; this.geo = geo; this.mesh = new THREE.Mesh(geo, this.mat); this.mesh.name = ad; this.mesh.frustumCulled = false; this.mesh.renderOrder = 60; this.mesh.userData.isinYok = true; this.mesh.visible = false; J.kok.dunya.add(this.mesh); this.gor = 0; this.mat.uniforms.uGor.value = 0; }
  // kökü koy: yer ve bakış (radyan, y ekseni)
  koy(p, aci, s = 1) { this.kok.compose(p, q.setFromEuler(eu.set(0, aci, 0)), b.setScalar(s)); }
  duz(i, x, y, z, rx = 0, ry = 0, rz = 0) { this.K[i].compose(a.set(x, y, z), q.setFromEuler(eu.set(rx, ry, rz, 'YXZ')), BIR).premultiply(this.kok); eu.order = 'XYZ'; }
  // P'den Q'ya uzanan kemik; on: öne bakan yön
  uzat(i, P, Q, on) { b.subVectors(P, Q).normalize(); c.copy(on).addScaledVector(b, -on.dot(b)); if (c.lengthSq() < 1e-6) c.set(b.y, -b.x, 0); c.normalize(); a.crossVectors(b, c); this.K[i].makeBasis(a, b, c).setPosition(P).premultiply(this.kok); }
  // iki kemikli uzuv: P kök, H hedef uç (boy yetmezse kısalır), yon: dirsek/diz nereye kırılır. Eklem yerini E'ye yazar.
  uzuv(i1, i2, P, H, l1, l2, yon, E) { A.subVectors(H, P); let d = A.length(); const en = (l1 + l2) * 0.999; if (d > en) { H.copy(P).addScaledVector(A, en / d); d = en; } A.normalize(); const k = (l1 * l1 - l2 * l2 + d * d) / (2 * d), h = Math.sqrt(Math.max(0, l1 * l1 - k * k)); B.copy(yon).addScaledVector(A, -yon.dot(A)).normalize(); E.copy(P).addScaledVector(A, k).addScaledVector(B, h); this.uzat(i1, P, E, yon); this.uzat(i2, E, H, yon); }
  tick(dt, hedef, hiz = 2.2) { this.gor += Math.sign(hedef - this.gor) * Math.min(Math.abs(hedef - this.gor), dt * hiz); this.mat.uniforms.uGor.value = this.gor; this.mesh.visible = this.gor > 0.01; }
  birak() { this.mesh.removeFromParent(); this.geo.dispose(); this.mat.dispose(); }
}
const { govde: G, acik: AC, koyu: KY, isik: IS, amber: AM } = TON, D = Math.PI / 180;
// ortak parçalar. k: kemik no. yan: -1/+1
export const PARCA = {
  gogus: k => [ koy(loft([[-0.36, 0.1, 0.075, 0.03, KY], [-0.27, 0.115, 0.085, 0.03, G], [-0.15, 0.165, 0.108, 0.045, G], [-0.03, 0.185, 0.112, 0.05, AC], [0.05, 0.11, 0.07, 0.035]], { ust: KY }), { k }),
    ...[-1, 1].flatMap(s => [koy(kutu(0.07, 0.052, 0.014, G), { k, p: [0.078 * s, -0.075, 0.113], r: [-0.06, 0.22 * s, 0.12 * s] }), koy(kutu(0.062, 0.006, 0.004, IS, 0.001), { k, p: [0.066 * s, -0.148, 0.116], r: [0, 0.25 * s, 0.42 * s] }), koy(kutu(0.05, 0.032, 0.01, KY), { k, p: [0.045 * s, -0.215, 0.096], r: [0.18, 0.1 * s, 0] }), koy(kutu(0.02, 0.006, 0.004, AM, 0.001), { k, p: [0.1 * s, -0.045, 0.128], r: [0, 0.22 * s, 0.12 * s] }) ]),
    koy(kutu(0.075, 0.12, 0.03, G), { k, p: [0, -0.12, -0.12] }), koy(kutu(0.006, 0.09, 0.006, IS, 0.001), { k, p: [0, -0.12, -0.152] }) ],
  kafa: k => [ koy(loft([[0, 0.036, 0.036, 0.014, KY], [0.06, 0.045, 0.045, 0.016, KY]]), { k }), koy(loft([[0.045, 0.05, 0.062, 0.022, G], [0.085, 0.074, 0.088, 0.026, G], [0.118, 0.08, 0.096, 0.028, KY], [0.168, 0.084, 0.098, 0.03, G], [0.222, 0.07, 0.082, 0.03, AC], [0.242, 0.042, 0.05, 0.02]], { ust: AC }), { k }),
    koy(kutu(0.066, 0.0085, 0.006, IS, 0.002), { k, p: [0, 0.143, 0.097] }), ...[-1, 1].flatMap(s => [koy(kutu(0.01, 0.034, 0.026, AC), { k, p: [0.084 * s, 0.135, 0] }), koy(kutu(0.004, 0.014, 0.01, AM, 0.001), { k, p: [0.094 * s, 0.14, 0] })]), koy(kutu(0.012, 0.022, 0.06, AC), { k, p: [0, 0.235, -0.01] }) ],
  ustkol: (k, s) => [ koy(loft([[-0.27, 0.03, 0.03, 0.01, KY], [-0.2, 0.038, 0.04, 0.014, G], [-0.06, 0.044, 0.046, 0.016, G]]), { k }), koy(loft([[-0.095, 0.05, 0.062, 0.02, G], [-0.01, 0.066, 0.078, 0.026, AC], [0.05, 0.046, 0.055, 0.022]], { ust: G }), { k, p: [0.014 * s, 0, 0] }), koy(kutu(0.004, 0.035, 0.006, IS, 0.001), { k, p: [0.08 * s, -0.035, 0] }) ],
  onkol: (k, s) => [ koy(loft([[-0.25, 0.028, 0.03, 0.01, KY], [-0.225, 0.036, 0.04, 0.013, G], [-0.11, 0.046, 0.05, 0.016, AC], [-0.05, 0.04, 0.044, 0.014, KY], [0.02, 0.03, 0.03, 0.012]]), { k }), koy(kutu(0.004, 0.055, 0.007, IS, 0.001), { k, p: [0.046 * s, -0.15, 0] }) ],
  el: (k) => [ koy(kutu(0.032, 0.045, 0.02, KY), { k, p: [0, -0.295, 0.004] }), koy(kutu(0.03, 0.024, 0.012, G), { k, p: [0, -0.285, 0.024] }) ],
  kalca: k => [ koy(loft([[-0.09, 0.085, 0.07, 0.03, KY], [-0.03, 0.135, 0.095, 0.035, G], [0.05, 0.13, 0.09, 0.035, AC], [0.085, 0.1, 0.072, 0.03, KY], [0.24, 0.1, 0.072, 0.03]]), { k }), koy(kutu(0.03, 0.006, 0.005, AM, 0.001), { k, p: [0, 0.012, 0.096] }) ],
  uyluk: (k, s) => [ koy(loft([[-0.43, 0.042, 0.045, 0.016, KY], [-0.37, 0.055, 0.058, 0.02, G], [-0.14, 0.072, 0.078, 0.026, G], [0.03, 0.066, 0.07, 0.026]]), { k }), koy(kutu(0.042, 0.11, 0.01, AC), { k, p: [0, -0.2, 0.072], r: [0.05, 0, 0] }), koy(kutu(0.004, 0.08, 0.008, IS, 0.001), { k, p: [0.07 * s, -0.19, 0] }) ],
  baldir: k => [ koy(loft([[-0.42, 0.034, 0.038, 0.013, KY], [-0.36, 0.044, 0.05, 0.016, G], [-0.13, 0.056, 0.066, 0.02, G], [-0.02, 0.05, 0.055, 0.018, KY], [0.04, 0.036, 0.036, 0.014]]), { k }), koy(kutu(0.034, 0.13, 0.01, AC), { k, p: [0, -0.2, 0.06] }), koy(kutu(0.006, 0.1, 0.004, IS, 0.001), { k, p: [0, -0.2, 0.072] }), koy(kutu(0.036, 0.034, 0.016, G), { k, p: [0, 0, 0.05] }) ],
  ayak: k => [ koy(loft([[-0.075, 0.046, 0.12, 0.025, KY], [-0.045, 0.046, 0.115, 0.025, G], [0.01, 0.036, 0.05, 0.02, G, 0, -0.04]], { ust: KY }), { k, p: [0, 0, 0.045] }), koy(kutu(0.03, 0.004, 0.01, AM, 0.001), { k, p: [0, -0.05, 0.155] }) ],
  // odak eldiveni: orta kemikte, yüzü +z. ton: o eli isteyen renk (sol buz, sağ amber)
  pad: (k, ton) => [ koy(loft([[-0.05, 0.045, 0.05, 0.02, KY], [-0.02, 0.092, 0.108, 0.036, G], [0.008, 0.096, 0.112, 0.038, AC], [0.024, 0.08, 0.096, 0.034]], { ust: KY }), { k, r: [90 * D, 0, 0] }), koy(loft([[0.022, 0.05, 0.06, 0.022, ton], [0.027, 0.047, 0.057, 0.021]], { ust: ton }), { k, r: [90 * D, 0, 0] }), koy(loft([[0.0265, 0.036, 0.046, 0.018, KY], [0.03, 0.033, 0.043, 0.017]], { ust: KY }), { k, r: [90 * D, 0, 0] }), koy(loft([[0.029, 0.011, 0.014, 0.005, ton], [0.034, 0.008, 0.011, 0.004]], { ust: ton }), { k, r: [90 * D, 0, 0] }) ],
};
