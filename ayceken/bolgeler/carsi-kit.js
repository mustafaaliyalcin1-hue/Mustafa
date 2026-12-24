// AYÇEKEN · Batık Çarşı yapı kiti: pahlı kutu, kubbe, kemer, tente, fener, mercan... Hepsi kovalara (malzeme başına) toplanıp birleştirilir.
import * as THREE from '../vendor/three/three.module.min.js';
import { mergeGeometries } from '../vendor/three/addons/utils/BufferGeometryUtils.js';
import { gurultu, yumusak } from '../js/zemin.js';
const PI = Math.PI, R = new THREE.Color(), R2 = new THREE.Color(), V = new THREE.Vector3(), NM = new THREE.Matrix3();
export function rastgele(s) { return () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
export const mat = (x = 0, y = 0, z = 0, ry = 0, rx = 0, rz = 0, s = 1) => new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz, 'YXZ')), typeof s === 'number' ? new THREE.Vector3(s, s, s) : new THREE.Vector3(...s));
const YOSUN = new THREE.Color(0x2c6a5a), DERIN = new THREE.Color(0x17444f), TUZ = new THREE.Color(0xd9e4d6), SICAK = new THREE.Color(0xffe9c4);

export class Yapi {
  constructor() { this.k = new Map(); }
  // Geometriyi kovaya ekle. o: {duz: yosun/leke yok, renk2: üst renk, sal: rüzgâr payı (sayı ya da f(x,y,z yerel)), boya: f(renk,x,y,z yerel)}
  ekle(kova, g, m, renk = 0xffffff, o = {}) {
    if (o.yuz && g.index) { const u = g.userData; g = g.toNonIndexed(); g.userData = u; }
    if (!g.index) g.setIndex([...Array(g.attributes.position.count).keys()]);
    const p = g.attributes.position, n = g.attributes.normal, N = p.count, c = new Float32Array(N * 3), t = new THREE.Color(renk), t2 = o.renk2 !== undefined ? new THREE.Color(o.renk2) : null; let sal = null;
    if (kova === 'tente' || kova === 'fener' || kova === 'bitki') { sal = new Float32Array(N); for (let i = 0; i < N; i++) sal[i] = typeof o.sal === 'function' ? o.sal(p.getX(i), p.getY(i), p.getZ(i)) : o.sal || 0; }
    if (o.boya || t2) g.computeBoundingBox(); const bb = g.boundingBox?.clone(), yerel = o.boya || t2 ? p.array.slice() : null; if (o.yuz) for (let i = 0; i < N * 3; i += 9) for (let q = 0; q < 3; q++) yerel[i + q] = yerel[i + q + 3] = yerel[i + q + 6] = (yerel[i + q] + yerel[i + q + 3] + yerel[i + q + 6]) / 3;
    if (m) { g.applyMatrix4(m); }
    for (let i = 0; i < N; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i); R.copy(t);
      if (t2) R.lerp(t2, (yerel[i * 3 + 1] - bb.min.y) / (bb.max.y - bb.min.y || 1)); if (o.boya) o.boya(R, yerel[i * 3], yerel[i * 3 + 1], yerel[i * 3 + 2]);
      if (!o.duz) { const g1 = gurultu(x * .55 + z * .4 + 90, y * .7 + z * .33 + 31), g2 = gurultu(x * 1.7 + 11, z * 1.7 + y * 1.3), ny = n.getY(i);
        R.multiplyScalar(.82 + g1 * .3); if (g2 > .62 && Math.abs(ny) < .5) R.lerp(R2.setRGB(.42, .3, .26), (g2 - .62) * .8);     // dökülen sıva
        const yk = yumusak(.5, -2.4, y + (g1 - .5) * 2.4), tz = (1 - Math.min(1, Math.abs(y - .35 - g2 * .5) / .45)) * .35; R.lerp(TUZ, tz); R.lerp(YOSUN, yk * .62); R.lerp(DERIN, yumusak(-1.6, -3.4, y) * .45);
        const st = (1 - Math.min(1, Math.abs(y - 3.7) / .8)) * g2 * .35; R.lerp(YOSUN, st); if (ny > .6) R.lerp(SICAK, .16); if (ny < -.5) R.multiplyScalar(.6); }
      c[i * 3] = R.r; c[i * 3 + 1] = R.g; c[i * 3 + 2] = R.b; }
    g.setAttribute('color', new THREE.BufferAttribute(c, 3)); if (sal) g.setAttribute('sal', new THREE.BufferAttribute(sal, 1));
    for (const a in g.attributes) if (!(a === 'position' || a === 'normal' || a === 'color' || a === 'sal' || a === 'uv' && kova === 'cini')) g.deleteAttribute(a);
    if (kova === 'govde' || kova === 'ince' || kova === 'imetal') { V.setFromMatrixPosition(m || new THREE.Matrix4()); kova += '-' + (V.x < 0 ? 'b' : 'd') + (V.z < -14 ? 0 : V.z < 13 ? 1 : 2); }
    else if (this.bol && /^(bitki|fener)$/.test(kova)) { V.setFromMatrixPosition(m || new THREE.Matrix4()); kova += '-' + (V.z < -14 ? 0 : V.z < 13 ? 1 : 2); }
    if (!this.k.has(kova)) this.k.set(kova, []); this.k.get(kova).push(g); return this; }
  bitir(malz, grup) { const cik = {}; for (const [ad, l] of this.k) { const g = mergeGeometries(l), mz = malz(ad.split('-')[0]), M = new THREE.Mesh(g, mz); M.name = 'carsi-' + ad; g.computeBoundingSphere(); const iri = /govde|kubbe/.test(ad); M.castShadow = iri; M.receiveShadow = iri || ad === 'cini'; grup.add(M); cik[ad] = M; } this.k.clear(); return cik; }
}
// Kenarları yuvarlatılmış kutu; yüzler s metrede bir bölünür (vertex rengi için)
export function pahli(w, h, d, p = .08, s = 99, at = 'a') { p = Math.min(p, w * .45, h * .45, d * .45); const seg = L => Math.max(1, Math.min(9, Math.round((L - 2 * p) / s))) + 2, a = [seg(w), seg(h), seg(d)], g = new THREE.BoxGeometry(w, h, d, ...a), P = g.attributes.position, N = g.attributes.normal, H = [w / 2, h / 2, d / 2];
  const es = (v, k) => { const n = a[k], i = Math.round((v / (2 * H[k]) + .5) * n), ic = H[k] - p; return i === 0 ? -H[k] : i === n ? H[k] : -ic + 2 * ic * (i - 1) / (n - 2); };
  for (let i = 0; i < P.count; i++) { const v = [es(P.getX(i), 0), es(P.getY(i), 1), es(P.getZ(i), 2)], q = v.map((x, k) => Math.max(-H[k] + p, Math.min(H[k] - p, x))), e = v.map((x, k) => x - q[k]), l = Math.hypot(...e) || 1; P.setXYZ(i, q[0] + e[0] / l * p, q[1] + e[1] / l * p, q[2] + e[2] / l * p); N.setXYZ(i, e[0] / l, e[1] / l, e[2] / l); } return at ? yuzAt(g, at) : g; }
// Görünmeyen yüzleri atar: a alt, u üst
function yuzAt(g, at) { const I = g.index.array, gr = g.groups, q = []; gr.forEach((r, i) => { if (i === 2 && at.includes('u') || i === 3 && at.includes('a')) return; for (let k = r.start; k < r.start + r.count; k++) q.push(I[k]); }); g.setIndex(q); g.clearGroups(); return g; }
export const sade = (w, h, d) => new THREE.BoxGeometry(w, h, d);
export const torna = (pr, n = 10) => new THREE.LatheGeometry(pr.map(v => new THREE.Vector2(v[0], v[1])), n);
export const sil = (r0, r1, h, n = 8, ac) => new THREE.CylinderGeometry(r1, r0, h, n, 1, !!ac);
// Dilimli kubbe: r yarıçap, h yükseklik, dilim sayısı; sivri: tepe sivriliği
export function kubbeG(r, h, dilim = 12, sivri = .12, n = r < 1.05 ? 3 : r < 3 ? 5 : 9) { const pr = []; for (let i = 0; i <= n; i++) { const a = i / n * PI / 2; pr.push([Math.max(.001, r * Math.cos(a) ** .9 * (1 + .05 * Math.sin(a * 2))), h * (Math.sin(a) + sivri * (i / n) ** 5)]); } const g = torna(pr, r < 1.05 ? 12 : dilim * 2), P = g.attributes.position; for (let i = 0; i < P.count; i++) { const x = P.getX(i), z = P.getZ(i), f = 1 - .035 * Math.abs(Math.cos(Math.atan2(z, x) * dilim / 2)) ** 6; P.setX(i, x * f); P.setZ(i, z * f); } g.computeVertexNormals(); return g; }
export const kubbeProfil = (r, h, y) => r * Math.sqrt(Math.max(0, 1 - (y / h) ** 2));
// Sivri (kaşlı) kemer eğrisi
function kemerYol(s, w, h, y0 = 0) { const a = w / 2, k = h - a * 1.15; s.moveTo(-a, y0); s.lineTo(-a, k); s.bezierCurveTo(-a, k + a * .65, -a * .42, k + a * .82, 0, h); s.bezierCurveTo(a * .42, k + a * .82, a, k + a * .65, a, k); s.lineTo(a, y0); s.lineTo(-a, y0); }
// Dikdörtgen içinde kemer boşluğu (arkası z=0, öne d)
export function kemerG(W, H, w, h, d, uv = .5) { const iri = W > 4.5; const s = new THREE.Shape(); s.moveTo(-W / 2, 0); s.lineTo(-w / 2, 0); const a = w / 2, k = h - a * 1.15; s.lineTo(-a, k); s.bezierCurveTo(-a, k + a * .65, -a * .42, k + a * .82, 0, h); s.bezierCurveTo(a * .42, k + a * .82, a, k + a * .65, a, k); s.lineTo(a, 0); s.lineTo(W / 2, 0); s.lineTo(W / 2, H); s.lineTo(-W / 2, H); s.lineTo(-W / 2, 0);
  const g = new THREE.ExtrudeGeometry(s, { depth: iri ? d - .05 : d, bevelEnabled: iri, bevelSize: .05, bevelThickness: .05, bevelSegments: 1, curveSegments: iri ? 6 : 3 }), u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) * uv, u.getY(i) * uv); if (W <= 4) { const n = g.attributes.normal, q = []; for (let i = 0; i < n.count; i += 3) if (n.getZ(i) > -.9) q.push(i, i + 1, i + 2); g.setIndex(q); } return g; }   // duvara dayalı olanın arka yüzü yok
export function kemerDolu(w, h) { const s = new THREE.Shape(); kemerYol(s, w, h); return new THREE.ShapeGeometry(s, 3); }
// Kemerli köprü alnı: L açıklık, üstten kalınlık t, kemer derinliği k, genişlik d
export function kopruG(L, t, k, d) { const s = new THREE.Shape(), a = L / 2; s.moveTo(-a, -t - k); s.lineTo(-a, 0); s.lineTo(a, 0); s.lineTo(a, -t - k); s.bezierCurveTo(a * .9, -t - k * .2, a * .4, -t, 0, -t + .06); s.bezierCurveTo(-a * .4, -t, -a * .9, -t - k * .2, -a, -t - k); const g = new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: true, bevelSize: .05, bevelThickness: .05, bevelSegments: 1, curveSegments: 5 }); g.translate(0, 0, -d / 2); return g; }
// Çizgili bez: genişlik w (x), boy l (z yönünde öne), düşüş; püsküllü ön kenar. Çizgiler keskin: sütunlar ayrı.
export function bezG(w, l, dus, sark = .18, sutun = 8, etek = .28) { const P = [], N = 2, idx = [], sut = []; const nok = (u, v) => [(u - .5) * w, -dus * v - Math.sin(v * PI) * sark - Math.sin(u * PI) * sark * .4, v * l]; for (let c = 0; c < sutun; c++) { const b = P.length / 3; for (let j = 0; j <= N; j++) for (let e = 0; e < 2; e++) { P.push(...nok((c + e) / sutun, j / N)); sut.push(c); } for (let j = 0; j < N; j++) { const q = b + j * 2; idx.push(q, q + 2, q + 1, q + 1, q + 2, q + 3); }
    if (etek) { const f = P.length / 3; for (let e = 0; e < 3; e++) { const v = nok((c + e / 2) / sutun, 1); P.push(...v, v[0], v[1] - (e === 1 ? etek : etek * .45), v[2] + .03); sut.push(c, c); } for (let e = 0; e < 2; e++) idx.push(f + e * 2, f + e * 2 + 1, f + e * 2 + 2, f + e * 2 + 2, f + e * 2 + 1, f + e * 2 + 3); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(idx); g.computeVertexNormals(); g.userData.sutun = sut; return g; }
// Dallanan mercan (birkaç koni)
export function mercanG(rng, boy = 1) { const l = []; const dal = (x, y, z, ax, az, u, r, n) => { const g = new THREE.CylinderGeometry(n ? r * .66 : r * .12, r, u, 3, 1, true); g.translate(0, u / 2, 0); g.applyMatrix4(mat(x, y, z, 0, ax, az)); l.push(g); V.set(0, u, 0).applyMatrix4(mat(x, y, z, 0, ax, az)); const { x: X, y: Y, z: Z } = V; if (n) for (let i = 0; i < 2 + (rng() > .6); i++) dal(X, Y, Z, ax + (rng() - .5) * 1.5, az + (rng() - .5) * 1.5, u * .72, r * .66, n - 1); };
  for (let i = 0; i < 2; i++) dal(0, 0, 0, (i - .5) * .9, (rng() - .5) * .9, .44 * boy, .1 * boy, boy > 1.45 ? 2 : 1); return mergeGeometries(l); }
// Aşağı sarkan sarmaşık: ince sap + çift yapraklar
export function sarmasikG(rng, boy) { const P = [], I = [], n = Math.round(boy * 4); let x = 0, z = .06; for (let i = 0; i < n; i++) { const y = -i / n * boy, s = .2 + rng() * .14; x += (rng() - .5) * .16; const b = P.length / 3, yon = i % 2 ? 1 : -1; P.push(x, y, z, x + yon * s, y + s * .5, z + .07, x + yon * s * 1.5, y - s * .3, z + .1, x + yon * s * .5, y - s * .7, z + .05); yon > 0 ? I.push(b, b + 2, b + 1, b, b + 3, b + 2) : I.push(b, b + 1, b + 2, b, b + 2, b + 3); const k = P.length / 3; P.push(x - .018, y, z, x + .018, y, z, x, y - boy / n * 1.1, z); I.push(k, k + 2, k + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); const N = g.attributes.normal; for (let q = 0; q < N.count; q++) N.setXYZ(q, (q % 7 - 3) * .1, .35, .9); return g; }
// Dalgalanan yosun şeridi (dipten yukarı)
export function seritG(boy, en, rng) { const P = [], I = [], n = 4, f = rng() * 6; for (let i = 0; i <= n; i++) { const t = i / n, w = en * (1 - t * .85) * (.8 + .3 * Math.sin(i * 2.4)); const x = Math.sin(t * 4 + f) * .12 * boy * t; P.push(x - w / 2, t * boy, 0, x + w / 2, t * boy, .04); if (i) { const b = i * 2; I.push(b - 2, b - 1, b, b, b - 1, b + 1); } } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); return g; }

// Özgün çini deseni: köşelerde hilaller, ortada istiridye yelpazesi, aralarda dalga şeridi
export function ciniDoku(THREE_) { const c = document.createElement('canvas'); c.width = c.height = 512; const x = c.getContext('2d'), rng = rastgele(77), S = 256; for (let j = 0; j < 2; j++) for (let i = 0; i < 2; i++) { x.save(); x.translate(i * S, j * S); x.beginPath(); x.rect(0, 0, S, S); x.clip(); const ters = (i + j) % 2;
    x.fillStyle = ters ? '#1d5f86' : '#efe3c8'; x.fillRect(0, 0, S, S); const A = ters ? '#f1e6cc' : '#1b4f8a', B2 = ters ? '#4fd0c0' : '#1fa79c', C = '#e9735f';
    x.strokeStyle = B2; x.lineWidth = 9; for (const q of [0, 1, 2, 3]) { x.save(); x.translate(S / 2, S / 2); x.rotate(q * PI / 2); x.beginPath(); for (let t = 0; t <= 40; t++) x.lineTo((t / 40 - .5) * S, -S / 2 + 20 + Math.sin(t / 40 * PI * 6) * 7); x.stroke(); x.fillStyle = A; x.beginPath(); x.arc(-S / 2 + 52, -S / 2 + 52, 27, 0, 7); x.fill(); x.fillStyle = ters ? '#1d5f86' : '#efe3c8'; x.beginPath(); x.arc(-S / 2 + 63, -S / 2 + 63, 21, 0, 7); x.fill(); x.fillStyle = C; x.beginPath(); x.arc(-S / 2 + 66, -S / 2 + 66, 7, 0, 7); x.fill(); x.fillStyle = B2; x.beginPath(); x.moveTo(0, -92); x.quadraticCurveTo(20, -72, 0, -54); x.quadraticCurveTo(-20, -72, 0, -92); x.fill(); x.restore(); }
    x.translate(S / 2, S / 2 + 26); for (let k = -3; k <= 3; k++) { x.save(); x.rotate(k * .36); x.fillStyle = k % 2 ? C : A; x.beginPath(); x.moveTo(0, 12); x.quadraticCurveTo(-20, -44, 0, -66); x.quadraticCurveTo(20, -44, 0, 12); x.fill(); x.restore(); } x.fillStyle = B2; x.beginPath(); x.arc(0, 12, 13, 0, 7); x.fill(); x.restore();
    x.strokeStyle = 'rgba(20,40,60,.55)'; x.lineWidth = 4; x.strokeRect(i * S + 1, j * S + 1, S - 2, S - 2); }
  for (let k = 0; k < 260; k++) { x.fillStyle = `rgba(${rng() > .5 ? '255,250,235' : '20,50,60'},${rng() * .1})`; x.beginPath(); x.ellipse(rng() * 512, rng() * 512, 6 + rng() * 30, 4 + rng() * 18, rng() * 3, 0, 7); x.fill(); }
  x.strokeStyle = 'rgba(40,50,60,.35)'; x.lineWidth = 1.2; for (let k = 0; k < 14; k++) { let a = rng() * 512, b = rng() * 512; x.beginPath(); x.moveTo(a, b); for (let q = 0; q < 5; q++) x.lineTo(a += (rng() - .5) * 60, b += (rng() - .5) * 60); x.stroke(); }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; }
// Kova malzemesine sallanma ekler (sal özniteliği metre cinsinden)
export function salla(m, G, on = '', onU = {}) { m.onBeforeCompile = s => { s.uniforms.uT = G.uniform.t; Object.assign(s.uniforms, onU); s.vertexShader = 'attribute float sal; uniform float uT;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n{ float f=uT*1.3+position.x*.7+position.z*.5; transformed.x+=sin(f)*sal; transformed.z+=cos(f*.83+1.)*sal*.8; transformed.y+=sin(f*1.7)*sal*.25; }'); if (on) s.fragmentShader = Object.keys(onU).map(k => `uniform float ${k};`).join('') + '\n' + s.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\n' + on); }; return m; }
