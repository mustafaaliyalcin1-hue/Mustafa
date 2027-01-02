// Ayrılmış modelin parçaları: adları (tek çizim çağrılık etiketler), tek tek tutulup taşınması, hangi parçanın gösterildiği.
// Parça konumu: T(merkez + ac·patla + kay) · R(don) · T(−merkez); kay/don kullanıcı parçayı taşıyınca değişir, birleşince sıfıra döner.
import * as THREE from 'three';
import { ENCOK } from './gorunum.js';
const V = () => new THREE.Vector3(), Q = () => new THREE.Quaternion(), yari = (dt, s) => 1 - Math.pow(0.5, dt / s);
const AD = { Govde: 'Gövde', Kaput: 'Kaput', Bagaj: 'Bagaj kapağı', Cam: 'Camlar', Far: 'Farlar', Stop: 'Stop lambaları', Direksiyon: 'Direksiyon', Gidon: 'Gidon', Ic: 'İç mekân', Alt: 'Alt taban', Teker_On: 'Ön teker', Teker_Arka: 'Arka teker',
  Gunes: 'Güneş', Merkur: 'Merkür', Venus: 'Venüs', Dunya: 'Dünya', Mars: 'Mars', Jupiter: 'Jüpiter', Saturn: 'Satürn', Uranus: 'Uranüs', Neptun: 'Neptün', Yorunge: '', Kabuk: 'Kabuk ve üst manto', Manto: 'Alt manto', DisCekirdek: 'Dış çekirdek', IcCekirdek: 'İç çekirdek',
  Gezegen0: 'Gezegen dişli', Gezegen1: 'Gezegen dişli', Gezegen2: 'Gezegen dişli', Cember: 'Çember dişli', Tasiyici: 'Taşıyıcı' };
export function parcaAdi(ad, model) {
  if (model === 'disli' && ad === 'Gunes') return 'Güneş dişli'; if (Object.hasOwn(AD, ad)) return AD[ad];
  const m = /^(Kapi|Teker|Fren)_(On|Arka)_(Sol|Sag)$/.exec(ad); if (m) return `${m[2] === 'On' ? 'Ön' : 'Arka'} ${m[3] === 'Sol' ? 'sol' : 'sağ'} ${{ Kapi: 'kapı', Teker: 'teker', Fren: 'fren' }[m[1]]}`; return ad.replace(/_/g, ' ');
}

const KOSE = /* glsl */`
uniform vec4 uM[${ENCOK}]; uniform vec3 uBas; attribute vec3 aK; varying vec2 vUv; varying float vA;
void main(){
  vec4 m = uM[int(aK.z + .5)]; vec3 n = uBas - m.xyz; float u = length(n); vec3 sag = normalize(vec3(n.z, 0., -n.x)), ust = normalize(cross(n, sag));
  float b = u * (.0300 + .0070 * step(1.5, m.w)); vUv = uv; vA = min(m.w, 1.);
  gl_Position = projectionMatrix * viewMatrix * vec4(m.xyz + (sag * aK.x + ust * (aK.y + .75)) * b, 1.);
}`;
const BOYA = /* glsl */`uniform sampler2D uD; uniform float uA; varying vec2 vUv; varying float vA; void main(){ vec4 d = texture2D(uD, vUv); float a = vA * uA; if (d.a * a < .004) discard; gl_FragColor = vec4(d.rgb, d.a) * a; }`;

export class Parcalar {
  constructor(J, model, v) {
    this.J = J; this.v = v; this.oynar = !v.canlandir; this.L = v.parcalar.map(p => ({ p, ad: parcaAdi(p.ad, model), kay: V(), don: Q(), orta: V(), cap: p.kutu.getSize(V()).length() / 2, yariY: (p.kutu.max.y - p.kutu.min.y) / 2, az: 0, el: 0, gen: 0, hedef: 0, alfa: 0 }));
    this.oynadi = false; this.siraZ = 0; this.sec = [-1, -1]; this.etiketKur();
  }
  etiketKur() {
    const J = this.J, T = J.tema, c = document.createElement('canvas'); c.width = 1024; c.height = 640; const x = c.getContext('2d'), P = [], U = [], I = []; let n = 0; x.textAlign = 'left'; x.textBaseline = 'middle';
    this.L.forEach((q, i) => { if (!q.ad || i >= ENCOK) return; const sx = (i % 2) * 512, sy = (i >> 1) * 64; x.font = J.yaziTipi('dar', 40); const g = Math.min(504, Math.ceil(x.measureText(q.ad).width) + 36);
      x.fillStyle = 'rgba(4,14,22,.72)'; x.beginPath(); x.roundRect(sx + 2, sy + 3, g, 58, 12); x.fill(); x.fillStyle = T.amber; x.fillRect(sx + 2, sy + 16, 4, 32); x.fillStyle = T.yazi; x.fillText(q.ad, sx + 20, sy + 34);
      const w = (g + 4) / 128; q.gen = w; const u0 = sx / 1024, u1 = (sx + g + 4) / 1024, v1 = 1 - sy / 640, v0 = 1 - (sy + 64) / 640; P.push(-w, -0.5, i, w, -0.5, i, w, 0.5, i, -w, 0.5, i); U.push(u0, v0, u1, v0, u1, v1, u0, v1); I.push(n, n + 1, n + 2, n, n + 2, n + 3); n += 4; });
    const d = new THREE.CanvasTexture(c); d.premultiplyAlpha = true; d.generateMipmaps = true; d.minFilter = THREE.LinearMipmapLinearFilter; d.anisotropy = 4;
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('aK', g.attributes.position); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I);
    this.uM = Array.from({ length: ENCOK }, () => new THREE.Vector4()); this.u = { uM: { value: this.uM }, uBas: { value: V() }, uD: { value: d }, uA: { value: 1 } };
    const m = this.mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: this.u, vertexShader: KOSE, fragmentShader: BOYA, transparent: true, depthTest: false, depthWrite: false, toneMapped: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor }));
    m.name = 'parca-adlari'; m.userData.isinYok = true; m.frustumCulled = false; m.visible = false;
  }
  // parça matrisleri; dt verilirse ve model toparlanıyorsa taşınan parçalar yerine döner
  matris(M, k, dt, toparla) {
    const L = this.L; if (toparla && this.oynadi) { let var_ = false; const y = yari(dt, 0.1); for (const q of L) { q.kay.multiplyScalar(1 - y); q.don.slerp(D0, y); if (q.kay.lengthSq() > 1e-8) var_ = true; else { q.kay.set(0, 0, 0); q.don.identity(); } } this.oynadi = var_; }
    for (let i = 0; i < L.length; i++) { const q = L[i], a = q.p.ac, c = q.p.merkez; if (!this.oynadi) { M[i].makeTranslation(a.x * k, a.y * k, a.z * k); continue; }
      M[i].makeRotationFromQuaternion(q.don); t1.copy(c).applyQuaternion(q.don); M[i].setPosition(c.x + a.x * k + q.kay.x - t1.x, c.y + a.y * k + q.kay.y - t1.y, c.z + a.z * k + q.kay.z - t1.z); }
  }
  // modelin kendi uzayında bir noktaya / ışına en yakın parça; bulunamazsa −1
  noktada(M, yerel, pay) { let s = -1, e = pay; for (let i = 0; i < this.L.length; i++) { const q = this.L[i]; if (q.p.ad === 'Yorunge') continue; yerelde(M[i], yerel, t1); q.p.kutu.clampPoint(t1, t2); const d = t1.distanceTo(t2) + (q.p.ad === 'Govde' ? pay * 0.35 : 0); if (d < e || (d === 0 && s >= 0 && q.cap < this.L[s].cap && e === 0)) { e = d; s = i; } } return s; }
  isinda(M, o, y) { let s = -1, e = 1e9; for (let i = 0; i < this.L.length; i++) { const q = this.L[i]; if (q.p.ad === 'Yorunge') continue; yerelde(M[i], o, ray.origin); dondur(M[i], y, ray.direction); if (!ray.intersectBox(q.p.kutu, t2)) continue; const d = t2.distanceTo(ray.origin) + (q.p.ad === 'Govde' ? q.cap * 0.15 : 0); if (d < e) { e = d; s = i; } } return s; }
  merkez(i, M, kok, hedef) { return hedef.copy(this.L[i].p.merkez).applyMatrix4(M[i]).applyMatrix4(kok.matrixWorld); }
  yaz(i, kok, k, C, W) { const q = this.L[i]; q1.copy(kok.quaternion).invert(); q.don.copy(q1).multiply(W).normalize(); t1.copy(C).sub(kok.position).applyQuaternion(q1).multiplyScalar(1 / kok.scale.x); q.kay.copy(t1).sub(q.p.merkez).addScaledVector(q.p.ac, -k); this.oynadi = true; }
  kutu(M, hedef) { hedef.makeEmpty(); for (let i = 0; i < this.L.length; i++) { const q = this.L[i]; t1.copy(q.p.merkez).applyMatrix4(M[i]); t2.setScalar(q.cap * 0.8); b1.min.copy(t1).sub(t2); b1.max.copy(t1).add(t2); hedef.union(b1); } return hedef; }
  adim(dt, t, m, M, bas, ac, sira) {
    const g = this.mesh, L = this.L; if (!ac && !g.visible) return; let enB = 0; g.renderOrder = sira;
    if (t - this.siraZ > 0.2 || t < this.siraZ) { this.siraZ = t; this.ayikla(M, m.kok, bas, ac); }
    for (let i = 0; i < L.length; i++) { const q = L[i], s = i === this.sec[0] || i === this.sec[1]; if (!q.gen) continue; const h = ac ? (s ? 1 : q.hedef) : 0; q.alfa += (h - q.alfa) * yari(dt, 0.07); if (q.alfa < 0.01 && !h) q.alfa = 0; enB = Math.max(enB, q.alfa);
      this.merkez(i, M, m.kok, t1); this.uM[i].set(t1.x, t1.y + Math.min(q.yariY * m.kok.scale.x, 0.05), t1.z, q.alfa * (s ? 2 : 1)); }
    this.u.uBas.value.copy(bas.konum); this.u.uA.value = m.alfa; g.visible = enB > 0.01;
  }
  // üst üste binen adlardan uzaktakini gizle; gösterilen parça hep yazılır
  ayikla(M, kok, bas, ac) {
    const L = this.L, D = this.dizi ||= L.map((_, i) => i).filter(i => L[i].gen); if (!ac) return;
    for (const i of D) { const q = L[i]; this.merkez(i, M, kok, t1).sub(bas.konum); const u = Math.max(0.05, t1.length()); q.az = Math.atan2(t1.x, -t1.z); q.el = Math.asin(t1.y / u); q.uz = u - (i === this.sec[0] || i === this.sec[1] ? 9 : 0); }
    D.sort((a, b) => L[a].uz - L[b].uz); for (let n = 0; n < D.length; n++) { const q = L[D[n]]; q.hedef = 1; for (let k = 0; k < n; k++) { const o = L[D[k]]; if (!o.hedef) continue; let d = Math.abs(q.az - o.az); if (d > Math.PI) d = 2 * Math.PI - d; if (d < (q.gen + o.gen) * 0.0315 && Math.abs(q.el - o.el) < 0.034) { q.hedef = 0; break; } } }
  }
  birak() { this.mesh.removeFromParent(); this.mesh.geometry.dispose(); this.mesh.material.dispose(); this.u.uD.value.dispose(); }
}
const D0 = Q(), q1 = Q(), t1 = V(), t2 = V(), b1 = new THREE.Box3(), ray = new THREE.Ray();
// katı dönüşümün tersi (ölçeksiz parçalar için): Rᵀ(p − t)
function yerelde(M, p, h) { const e = M.elements, x = p.x - e[12], y = p.y - e[13], z = p.z - e[14], s = 1 / (e[0] * e[0] + e[1] * e[1] + e[2] * e[2]); return h.set((e[0] * x + e[1] * y + e[2] * z) * s, (e[4] * x + e[5] * y + e[6] * z) * s, (e[8] * x + e[9] * y + e[10] * z) * s); }
function dondur(M, d, h) { const e = M.elements; return h.set(e[0] * d.x + e[1] * d.y + e[2] * d.z, e[4] * d.x + e[5] * d.y + e[6] * d.z, e[8] * d.x + e[9] * d.y + e[10] * d.z).normalize(); }
