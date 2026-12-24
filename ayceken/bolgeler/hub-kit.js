// AYÇEKEN · Fener Köyü yapı kiti: parçaları malzeme yığınlarında toplar (az çizim çağrısı), köşe rengini elle boyanmış gibi verir.
import * as THREE from '../vendor/three/three.module.min.js';
const V = THREE.Vector3, _v = new V(), _n = new V(), _m3 = new THREE.Matrix3(), _c = new THREE.Color(), _M = new THREE.Matrix4();
let tohum = 7; export const rasgele = (a = 0, b = 1) => { tohum = Math.imul(tohum ^ tohum >>> 15, 0x2c1b3c6d) + 0x9e3779b9 | 0; const n = Math.imul(tohum ^ tohum >>> 13, 0x297a2d39); return a + (b - a) * (((n ^ n >>> 16) >>> 0) / 4294967296); };
// İnce parçalarda (ip, halka, küçük küre) köşe sayısını kısar; hub.js köyü kurarken açar, Kabuk Nine için kapatır
export const tutum = { acik: false };
export const sec = l => l[Math.floor(rasgele(0, l.length))];
const lin = new Map(); export const renk = h => { let c = lin.get(h); if (!c) { _c.setHex(h); lin.set(h, c = [_c.r, _c.g, _c.b]); } return c; };
export const kar = (a, b, t) => { a = renk(a); b = renk(b); return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]; };
export function yer(x = 0, y = 0, z = 0, ry = 0, rx = 0, rz = 0, sx = 1, sy = sx, sz = sx) { return new THREE.Matrix4().compose(new V(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz, 'YXZ')), new V(sx, sy, sz)); }

export class Yigin {
  constructor() { this.k = {}; this.M = new THREE.Matrix4(); }
  kat(ad) { return this.k[ad] ??= { p: [], n: [], c: [], w: [], uv: [], i: [] }; }
  boya(c, ny, o) { // üstü sıcak-açık, altı soğuk-koyu + parça sapması
    const s = 1 + o.sap, u = ny * .5 + .5, k = (.62 + .46 * u) * s; return [c[0] * k * (1 + .05 * u), c[1] * k, c[2] * k * (1.16 - .16 * u)]; }
  // Geometri ekle: r = hex | [r,g,b] | (yerel x,y,z,nx,ny,nz)→[r,g,b]. o: {sap: renk sapması, w: sallanma ağırlığı fn, duz: gölgelemesiz}
  ekle(kat, g, m, r, o = {}) {
    const K = this.kat(kat), P = g.attributes.position, N = g.attributes.normal, U = g.attributes.uv, b = K.p.length / 3, M = m ? _M.multiplyMatrices(this.M, m) : _M.copy(this.M); _m3.getNormalMatrix(M);
    const oo = { sap: o.sap === 0 ? 0 : rasgele(-1, 1) * (o.sap ?? .1) }, sab = typeof r === 'number' ? renk(r) : Array.isArray(r) ? r : null;
    for (let i = 0; i < P.count; i++) { const x = P.getX(i), y = P.getY(i), z = P.getZ(i), nx = N.getX(i), ny = N.getY(i), nz = N.getZ(i); _v.set(x, y, z).applyMatrix4(M); _n.set(nx, ny, nz).applyMatrix3(_m3).normalize(); const c = sab || r(x, y, z, nx, ny, nz), q = o.duz ? c : this.boya(c, _n.y, oo);
      K.p.push(_v.x, _v.y, _v.z); K.n.push(_n.x, _n.y, _n.z); K.c.push(q[0], q[1], q[2]); K.w.push(o.w ? o.w(x, y, z) : 0); K.uv.push(U ? U.getX(i) : 0, U ? U.getY(i) : 0); }
    const f = M.determinant() < 0; if (g.index) for (let i = 0; i < g.index.count; i += 3) K.i.push(b + g.index.getX(i), b + g.index.getX(i + (f ? 2 : 1)), b + g.index.getX(i + (f ? 1 : 2))); else for (let i = 0; i < P.count; i += 3) K.i.push(b + i, b + i + (f ? 2 : 1), b + i + (f ? 1 : 2));
    return [b, P.count];
  }
  // Düz yüz: a,b,c,d sırayla köşeler; dis = dışarı yön (Vector3 benzeri dizi)
  dort(kat, a, b, c, d, r, dis, sap = 0) {
    const K = this.kat(kat), B = K.p.length / 3; const A = new V(...a).applyMatrix4(this.M), Bb = new V(...b).applyMatrix4(this.M), C = new V(...c).applyMatrix4(this.M), D = new V(...d).applyMatrix4(this.M);
    const n = new V().subVectors(C, A).cross(_v.subVectors(D, Bb)).normalize(), ters = n.dot(_n.set(...dis).transformDirection(this.M)) < 0; if (ters) n.negate(); const q = this.boya(typeof r === 'number' ? renk(r) : r, n.y, { sap });
    for (const X of [A, Bb, C, D]) { K.p.push(X.x, X.y, X.z); K.n.push(n.x, n.y, n.z); K.c.push(...q); K.w.push(0); K.uv.push(0, 0); }
    ters ? K.i.push(B, B + 2, B + 1, B, B + 3, B + 2) : K.i.push(B, B + 1, B + 2, B, B + 2, B + 3);
  }
  geo(kat) { const K = this.k[kat], g = new THREE.BufferGeometry(); if (!K) return g; for (const [a, n, s] of [['position', 'p', 3], ['normal', 'n', 3], ['color', 'c', 3], ['agirlik', 'w', 1], ['uv', 'uv', 2]]) g.setAttribute(a, new THREE.Float32BufferAttribute(K[n], s)); g.setIndex(K.i); g.computeBoundingSphere(); return g; }
}
// Pahlı kutu
const kutular = new Map();
export function kutuG(w, h, d, p = .04) {
  if (tutum.acik && p <= .031) return new THREE.BoxGeometry(w, h, d);
  const k = [w, h, d, p].map(v => v.toFixed(3)).join(); if (kutular.has(k)) return kutular.get(k); p = Math.min(p, w * .4, h * .4, d * .4); const X = w / 2, Y = h / 2, Z = d / 2, P = [], N = [], T = (...v) => { const a = new V(...v[0]), b = new V(...v[1]), c = new V(...v[2]), n = b.clone().sub(a).cross(c.clone().sub(a)).normalize(); let l = [a, b, c]; if (n.dot(a) + n.dot(b) + n.dot(c) < 0) { n.negate(); l = [a, c, b]; } for (const q of l) { P.push(q.x, q.y, q.z); N.push(n.x, n.y, n.z); } }, Q = (a, b, c, d) => { T(a, b, c); T(a, c, d); };
  const x = X - p, y = Y - p, z = Z - p; for (const s of [1, -1]) { Q([s * X, -y, -z], [s * X, y, -z], [s * X, y, z], [s * X, -y, z]); Q([-x, s * Y, -z], [x, s * Y, -z], [x, s * Y, z], [-x, s * Y, z]); Q([-x, -y, s * Z], [x, -y, s * Z], [x, y, s * Z], [-x, y, s * Z]);
    for (const t of [1, -1]) { Q([s * X, t * y, -z], [s * X, t * y, z], [s * x, t * Y, z], [s * x, t * Y, -z]); Q([s * X, -y, t * z], [s * X, y, t * z], [s * x, y, t * Z], [s * x, -y, t * Z]); Q([-x, s * Y, t * z], [x, s * Y, t * z], [x, s * y, t * Z], [-x, s * y, t * Z]); for (const q of [1, -1]) T([s * X, t * y, q * z], [s * x, t * Y, q * z], [s * x, t * y, q * Z]); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); kutular.set(k, g); return g;
}
// Noktalardan boru; r sayı ya da u∈[0,1]→yarıçap
export function boru(nok, r, seg = 10, rad = 6, kapali = false) { if (tutum.acik) { const q = typeof r === 'function' ? Math.max(r(0), r(.5)) : r; if (q < .035) { rad = 3; seg = Math.min(seg, Math.max(2, Math.ceil(seg * .6))); } else if (q < .13) { rad = Math.min(rad, q < .065 ? 4 : 5); seg = Math.max(2, Math.ceil(seg * .6)); } else { rad = Math.min(rad, 8); seg = Math.ceil(seg * .8); } } const e = new THREE.CatmullRomCurve3(nok.map(n => new V(...n)), kapali), g = new THREE.TubeGeometry(e, seg, 1, rad, kapali), P = g.attributes.position, N = g.attributes.normal; for (let i = 0; i <= seg; i++) { const c = e.getPointAt(Math.min(1, i / seg)), q = typeof r === 'function' ? r(i / seg) : r; for (let j = 0; j <= rad; j++) { const k = i * (rad + 1) + j; P.setXYZ(k, c.x + N.getX(k) * q, c.y + N.getY(k) * q, c.z + N.getZ(k) * q); } } return g; }
export const lathe = (l, n = 20) => { const g = new THREE.LatheGeometry(l.map(p => new THREE.Vector2(p[0], p[1])), n); return g; };
export const kure = (r, a = 12, b = 9) => tutum.acik && r < .3 ? new THREE.SphereGeometry(r, r < .12 ? 5 : 7, r < .12 ? 3 : 5) : new THREE.SphereGeometry(r, a, b);
export const silindirG = (a, b, h, n = 10, acik = false) => new THREE.CylinderGeometry(a, b, h, n, 1, acik);
export const halka = (R, r, n = 18, m = 6, yay) => tutum.acik ? new THREE.TorusGeometry(R, r, r < .07 ? 3 : 5, R < .25 ? Math.min(n, 8) : Math.min(n, R < .65 ? 11 : 18), yay) : new THREE.TorusGeometry(R, r, m, n, yay);
export const kaya = (r, d = 1, gu = .25) => { // köşeleri kaynaşık, yüzleri yarı yumuşak kaya
  if (r < .5) d = 0; const g = new THREE.IcosahedronGeometry(r, d), P = g.attributes.position, m = new Map(), Q = [], I = []; for (let i = 0; i < P.count; i++) { const v = [P.getX(i), P.getY(i), P.getZ(i)], k = v.map(q => (q + 10).toFixed(3)).join(); if (!m.has(k)) { const s = 1 + rasgele(-gu, gu); m.set(k, Q.length / 3); Q.push(v[0] * s, v[1] * s, v[2] * s); } I.push(m.get(k)); }
  const o = new THREE.BufferGeometry(); o.setAttribute('position', new THREE.Float32BufferAttribute(Q, 3)); o.setIndex(I); o.computeVertexNormals(); const f = o.toNonIndexed(), a = f.attributes.position, n = f.attributes.normal, A = new V(), B = new V(), C = new V(); for (let i = 0; i < a.count; i += 3) { A.fromBufferAttribute(a, i); B.fromBufferAttribute(a, i + 1); C.fromBufferAttribute(a, i + 2); B.sub(A); C.sub(A); A.crossVectors(B, C).normalize(); for (let k = i; k < i + 3; k++) { B.fromBufferAttribute(n, k).multiplyScalar(1.6).add(A).normalize(); n.setXYZ(k, B.x, B.y, B.z); } } return f; };

// ---- Tekne gövdesi (ters çevrilmiş: omurga yukarıda). t: 0 kıç (+z) → 1 pruva (−z), a: 0..π kesit açısı
export function tekneYuzey({ W, L, H }) {
  const b = t => W / 2 * (t < .35 ? .84 + .16 * Math.sin(t / .35 * Math.PI / 2) : Math.max(.02, Math.pow(1 - Math.pow((t - .35) / .65, 2.3), .72)));
  const h = t => H * (t < .72 ? .93 + .07 * Math.sin(t / .72 * Math.PI) : .93 - .5 * Math.pow((t - .72) / .28, 2.4)), y0 = t => -.55 * t * t * t * (H / 2.6);
  return { b, h, y0, P(t, a, o = 0) { const c = Math.cos(a), s = Math.sin(a); return [(b(t) + o) * Math.sign(c) * Math.pow(Math.abs(c), .8), y0(t) + (h(t) + o) * Math.pow(Math.max(0, s), .82), L / 2 - t * L - .12 * L * t * t * t * (1 - s)]; } };
}
export function tekne(Y, kat, S, renkler, { n = 6, seg = 12, bind = .06, ic = 0 } = {}) { // bindirme tahtalı kabuk
  for (let p = 0; p < 2 * n; p++) { const sag = p < n, a0 = Math.PI * p / (2 * n), a1 = Math.PI * (p + 1) / (2 * n), al = sag ? a0 : a1, au = sag ? a1 : a0, r = sec(renkler), sp = rasgele(-.1, .1); for (let i = 0; i < seg; i++) { const t0 = i / seg, t1 = (i + 1) / seg, A = S.P(t0, al, bind), Bb = S.P(t1, al, bind), C = S.P(t1, au), D = S.P(t0, au), am = (a0 + a1) / 2, isr = ic ? -1 : 1, dis = [Math.cos(am) * isr, Math.sin(am) * isr, -.25 * isr * (t0 > .7 ? 2 : 0)]; Y.dort(kat, A, Bb, C, D, r, dis, sp + rasgele(-.05, .05)); if (!ic) Y.dort(kat, A, Bb, S.P(t1, al, -.02), S.P(t0, al, -.02), kar(0x2a2230, 0x3a2c30, .5), [dis[0] * .2, -1, 0]); } }
}
// Taş örgü: plan(u∈[0,1])→[x,z] kapalı eğri, disa: dışarı yön; bosluk(u,y)→true ise taş konmaz
export function tasDuvar(Y, kat, plan, y0, y1, sira, sut, renkler, { bosluk, pah = .07 } = {}) {
  for (let j = 0; j < sira; j++) for (let i = 0; i < sut; i++) { const k = (j % 2) * .5, u0 = (i + k) / sut, u1 = (i + 1 + k) / sut, a = y0 + (y1 - y0) * j / sira, b = y0 + (y1 - y0) * (j + 1) / sira; if (bosluk?.((u0 + u1) / 2 % 1, (a + b) / 2)) continue;
    const g = .035, A = plan((u0 + g / 9) % 1, a), B = plan((u1 - g / 9) % 1, a), C = plan((u1 - g / 9) % 1, b), D = plan((u0 + g / 9) % 1, b), dx = B[1] - A[1], dz = A[0] - B[0], l = Math.hypot(dx, dz) || 1, nx = dx / l, nz = dz / l, o = pah * rasgele(.7, 1.5), gx = -nz * .07, gz = nx * .07;
    const isr = (nx * (A[0] + B[0]) + nz * (A[1] + B[1])) < 0 ? -1 : 1, q = (p, y, s, on) => [p[0] + (on ? nx * isr * o - (A[0] - B[0]) / l * -s * .06 : 0), y, p[1] + (on ? nz * isr * o - (A[1] - B[1]) / l * -s * .06 : 0)], dis = [nx * isr, .1, nz * isr];
    const e = [q(A, a, 1), q(B, a, -1), q(C, b, -1), q(D, b, 1)], f = [q(A, a + .06, 1, 1), q(B, a + .06, -1, 1), q(C, b - .06, -1, 1), q(D, b - .06, 1, 1)], r = sec(renkler), s = rasgele(-.14, .14) - .22 * (1 - j / Math.max(1, sira - 1)) * .8;
    Y.dort(kat, f[0], f[1], f[2], f[3], r, dis, s); Y.dort(kat, e[3], e[2], f[2], f[3], r, [dis[0] * .3, 1, dis[2] * .3], s - .1); Y.dort(kat, e[0], e[1], f[1], f[0], r, [dis[0] * .3, -1, dis[2] * .3], s - .3); for (const [m, n] of [[0, 3], [1, 2]]) Y.dort(kat, e[m], e[n], f[n], f[m], r, [dis[0] + (m ? -dz : dz) / l * -isr, 0, dis[2] + (m ? dx : -dx) / l * -isr], s - .2); }
}
// Dikey tahta cephe: ust(x)→ tepe yüksekliği
export function cephe(Y, kat, W, y0, ust, z, renkler, tahta = .42) { const n = Math.max(3, Math.round(W / tahta)), g = W / n; for (let i = 0; i < n; i++) { const a = -W / 2 + i * g + .015, b = a + g - .03, d = z + rasgele(0, .07), r = sec(renkler), s = rasgele(-.12, .12), ya = Math.max(y0 + .05, ust(a)), yb = Math.max(y0 + .05, ust(b)); Y.dort(kat, [a, y0, d], [b, y0, d], [b, yb, d], [a, ya, d], r, [0, 0, 1], s); for (const q of [a, b]) Y.dort(kat, [q, y0, d], [q, y0, z - .15], [q, q === a ? ya : yb, z - .15], [q, q === a ? ya : yb, d], r, [q === a ? -1 : 1, 0, 0], s - .3); } }
// İstiridye kabuğu kiremit (menteşe başlangıçta, +z'ye açılır)
export function kabukG(n = 8, w = .42, l = .74, kub = .13) { const P = [], I = []; for (let j = 0; j < 3; j++) for (let i = 0; i <= n; i++) { const a = (i / n - .5) * 2.5, r = [.1, .62, 1][j], d = i % 2 ? .035 : 0; P.push(Math.sin(a) * w * 1.12 * r, (j === 1 ? kub : j === 2 ? .05 : .02) + d * r, Math.cos(a) * l * .62 * r + l * .3 * r); } for (let j = 0; j < 2; j++) for (let i = 0; i < n; i++) { const a = j * (n + 1) + i, b = a + n + 1; I.push(a, b, a + 1, a + 1, b, b + 1); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); return g; }

// ---- Malzemeler: elle boyama fırça izi (boya) ve rüzgârda sallanma (bez/bitki)
const GUR = `float hk3(vec3 p){p=fract(p*.3183+vec3(.1,.17,.13));p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float hk(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(hk3(i),hk3(i+vec3(1,0,0)),f.x),mix(hk3(i+vec3(0,1,0)),hk3(i+vec3(1,1,0)),f.x),f.y),mix(mix(hk3(i+vec3(0,0,1)),hk3(i+vec3(1,0,1)),f.x),mix(hk3(i+vec3(0,1,1)),hk3(i+vec3(1,1,1)),f.x),f.y),f.z);}`;
export function boyaMat(o = {}) { const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: o.puruz ?? .82, metalness: o.metal ?? 0, side: o.cift ? 2 : 0 }), s = (o.olcek ?? 1).toFixed(2); m.onBeforeCompile = h => { h.vertexShader = h.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vHk;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvHk=position;'); h.fragmentShader = h.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vHk;' + GUR).replace('#include <color_fragment>', `#include <color_fragment>\n{vec3 q=vHk*${s};float a=hk(q*vec3(1.6,1.6,1.6)),b=hk(q*vec3(9.,2.6,9.)+a*3.);diffuseColor.rgb*=.8+.24*a+.2*b;diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(1.08,.98,.9),a);}`); }; m.customProgramCacheKey = () => 'hub-boya' + s; return m; }
export function salMat(G, { bitki = false, map = null, buyu } = {}) { const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .9, side: 2, map, alphaTest: map ? .4 : 0 }); m.onBeforeCompile = h => { h.uniforms.uT = G.uniform.t; h.uniforms.uB = buyu || { value: 1 }; h.vertexShader = h.vertexShader.replace('#include <common>', '#include <common>\nuniform float uT,uB;attribute float agirlik;').replace('#include <begin_vertex>', `#include <begin_vertex>\n${bitki ? 'transformed*=uB;' : ''}
#ifdef USE_INSTANCING
vec3 wq=instanceMatrix[3].xyz;
#else
vec3 wq=position;
#endif
{float f=uT*1.7+wq.x*.8+wq.z*.6;float g=sin(f)*.6+sin(f*2.3+wq.y*2.)*.4;transformed.xz+=vec2(g,cos(f*1.3)*.7)*agirlik*.22;}`); }; m.customProgramCacheKey = () => 'hub-sal' + bitki; return m; }
