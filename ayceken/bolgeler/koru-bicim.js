// AYÇEKEN · Yosun Korusu biçim kiti: her şey parametrik yüzeylerden örülür ve malzemeye göre tek geometride toplanır.
// Köşe öznitelikleri: position, normal, color ve ek = (sallanma m, evre, ışıma, nabız evresi)
import * as THREE from '../vendor/three/three.module.min.js';
const c1 = new THREE.Color(), TAU = Math.PI * 2;
export const renk = h => { c1.setHex(h); return [c1.r, c1.g, c1.b]; };
export const kar = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
export const carp = (a, k) => [a[0] * k, a[1] * k, a[2] * k];
export const yum = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
export const rast = s => () => (s = Math.imul(s ^ s >>> 15, 2246822507) + 0x9e3779b9 | 0, ((s ^ s >>> 13) >>> 0) / 4294967296);
const SIFIR = [0, 0, 0, 0];

export class Yigin {
  p = []; c = []; e = []; n = []; i = [];
  // f(u,v)→[x,y,z]; boya(u,v,p)→[r,g,b]; ek(u,v,p)→[sal,evre,ışı,nabız]. sar: u yönü kapalı halka. ters: yüzü çevir
  yuzey(nu, nv, f, boya, { ek, sar = false, ters = false } = {}) {
    const b = this.p.length / 3, k = sar ? nu : nu + 1, q = [];
    for (let j = 0; j <= nv; j++) for (let i = 0; i < k; i++) { const u = i / nu, v = j / nv, P = f(u, v); q.push(P); this.p.push(P[0], P[1], P[2]); this.c.push(...boya(u, v, P)); this.e.push(...(ek ? ek(u, v, P) : SIFIR)); }
    const n = new Float32Array(q.length * 3), uc = (A, B, C) => { if (ters) [B, C] = [C, B]; const a = q[A], bb = q[B], c = q[C], x1 = bb[0] - a[0], y1 = bb[1] - a[1], z1 = bb[2] - a[2], x2 = c[0] - a[0], y2 = c[1] - a[1], z2 = c[2] - a[2], X = y1 * z2 - z1 * y2, Y = z1 * x2 - x1 * z2, Z = x1 * y2 - y1 * x2; if (X * X + Y * Y + Z * Z < 1e-14) return; for (const t of [A, B, C]) { n[t * 3] += X; n[t * 3 + 1] += Y; n[t * 3 + 2] += Z; } this.i.push(b + A, b + B, b + C); };
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const A = j * k + i, B = j * k + (i + 1) % k, C = A + k, D = B + k; uc(A, C, B); uc(B, C, D); }
    for (let t = 0; t < q.length; t++) { const l = Math.hypot(n[t * 3], n[t * 3 + 1], n[t * 3 + 2]) || 1; this.n.push(n[t * 3] / l, n[t * 3 + 1] / l, n[t * 3 + 2] / l); }
    return this;
  }
  // Noktalardan geçen boru. r(v) yarıçap
  boru(nokta, r, boya, { nu = 6, nv = 12, ek } = {}) {
    const e = new THREE.CatmullRomCurve3(nokta.map(p => new THREE.Vector3(...p))), L = [], T = new THREE.Vector3(), N = new THREE.Vector3(), B = new THREE.Vector3(), y = new THREE.Vector3(0, 1, 0);
    let on = null; for (let j = 0; j <= nv; j++) { const p = e.getPoint(j / nv); e.getTangent(j / nv, T); if (!on) { N.crossVectors(T, Math.abs(T.y) > .9 ? new THREE.Vector3(1, 0, 0) : y).normalize(); on = 1; } else N.addScaledVector(T, -N.dot(T)).normalize(); B.crossVectors(T, N); L.push([p, N.clone(), B.clone()]); }
    return this.yuzey(nu, nv, (u, v) => { const [p, n, b] = L[Math.round(v * nv)], a = u * TAU, R = typeof r === 'function' ? r(v, a) : r, k = Math.cos(a) * R, s = Math.sin(a) * R; return [p.x + n.x * k + b.x * s, p.y + n.y * k + b.y * s, p.z + n.z * k + b.z * s]; }, boya, { ek, sar: true, ters: true });
  }
  top(x, y, z, r, boya, { ek, nu = 8, nv = 6, ry = r } = {}) { return this.yuzey(nu, nv, (u, v) => { const a = -u * TAU, b = v * Math.PI, s = Math.sin(b) * r; return [x + Math.cos(a) * s, y - Math.cos(b) * ry, z + Math.sin(a) * s]; }, typeof boya === 'function' ? boya : () => boya, { ek, sar: true, ters: true }); }
  geo() { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3)); g.setAttribute('ek', new THREE.Float32BufferAttribute(this.e, 4)); g.setIndex(this.i); g.computeBoundingSphere(); return g; }
}

const R = { ot: renk(0x86b93f), acik: renk(0xd3e27a), koyu: renk(0x1d5a48), dip: renk(0x12303a), kenar: renk(0xf08a86), zar: renk(0x2f7f63), damar: renk(0x9dffb0) };
// Üstünde durulan geniş yaprak: hafif çukur, kalkık mercan rengi kenar, ışıyan damar çizgileri. Üst yüzü ortada y'de.
export function yaprakTabla(Y, x, y, z, r, { yon = 0, kalin = .3, yarik = .1, evre = 0, isi = 1, nu = 40 } = {}) {
  const kal = (a, v) => (1 + .045 * Math.sin(a * 5 + evre) + .03 * Math.sin(a * 9 + evre * 2)) * (1 - yarik * 2.2 * Math.exp(-Math.pow((((a + Math.PI) % TAU) - Math.PI) * 3.4, 2)) * v);
  const ust = (a, v) => y + (v > .82 ? (v - .82) * (v - .82) * 9 : 0) - .05 * v * (1 - v) + .025 * Math.cos(a * 10) * v * (v < .9 ? 1 : 0);
  Y.yuzey(nu, 5, (u, v) => { const w = Math.pow(v, .8), a = u * TAU, R_ = r * w * kal(a, w); return [x + Math.cos(a + yon) * R_, ust(a, w), z + Math.sin(a + yon) * R_]; },
    (u, v) => { const w = Math.pow(v, .8), d = Math.pow(Math.abs(Math.cos(u * TAU * 5)), 10); let k = kar(kar(R.acik, R.ot, yum(0, .55, w)), R.koyu, yum(.45, .95, w) * .55); k = kar(k, R.damar, d * .35 * (1 - w * .5)); return w > .9 ? kar(k, R.kenar, yum(.86, .98, w)) : k; },
    { sar: true, ek: (u, v) => { const w = Math.pow(v, .8), d = Math.pow(Math.abs(Math.cos(u * TAU * 5)), 10); return [0, evre, isi * (w > .96 ? .55 : d * .32 * w + .03), w * 3]; }, ters: true });
  Y.yuzey(nu >> 1, 2, (u, v) => { const a = u * TAU, R_ = r * v * kal(a, v) * .995; return [x + Math.cos(a + yon) * R_, ust(a, v) - .02 - kalin * (1 - v * v), z + Math.sin(a + yon) * R_]; }, (u, v) => kar(R.dip, R.zar, v), { sar: true, ek: (u, v) => [0, evre, .06 * isi * Math.pow(Math.abs(Math.cos(u * TAU * 5)), 6), v * 3] });
}
// yaprak tonları: [dip, gövde, sıcak uç] — zeytin, deniz yeşili, erik-mercan
const TONLAR = [[0x1f5a34, 0x86b540, 0xf0b848], [0x15505a, 0x3fae8c, 0xb8d860], [0x3c2350, 0xa8506e, 0xffa662]].map(a => a.map(renk));
// Sarkan şerit yaprak: (x,y,z)'den yon doğrultusunda fırlar, boy kadar gidip dus kadar iner. Kenarı kıvır kıvır.
export function serit(Y, x, y, z, yon, boy, en, { kalk = 1, dus = 6, evre = 0, sal = .5, nv = 11, sicak = 0, isi = .1, ton = 0 } = {}) {
  const s = Math.sin(yon), k = Math.cos(yon), t = TONLAR[ton], a0 = t[0], a1 = kar(t[1], t[2], sicak);
  Y.yuzey(boy > 5 ? 4 : 2, nv, (u, v) => { const w = u * 2 - 1, g = en * (Math.sin(Math.PI * Math.pow(v, .62)) * .92 + .08) * (1 - v * .25), yol = boy * Math.sin(v * 1.45), alt = kalk * Math.sin(Math.min(1, v * 2.2) * Math.PI * .5) * 1.2 - dus * v * v, kiv = Math.sin(v * 21 + evre * 3 + w) * .11 * en * Math.abs(w); const yan = w * g * .5; return [x + s * yol + k * yan, y + alt - Math.abs(w) * g * .16 + kiv, z + k * yol - s * yan]; },
    (u, v) => { const w = Math.abs(u * 2 - 1); return carp(kar(kar(a0, a1, yum(.05, .85, v) * .85 + w * .15), R.acik, w < .1 ? .4 : 0), .86 + .22 * Math.sin(v * 21 + evre * 3 + w)); },
    { ek: (u, v) => [sal * v * v, evre + v * 2.2, isi * (Math.abs(u - .5) < .1 ? 1.8 : .35 * v), v * 6 + evre] });
}
// Gövde yüzeyi yarıçapı: dipte kök yelpazesi, boyunca burulan kaburgalar
export const govdeR = (T, a, y) => { if (T.R) return T.R(a, y); const h = y - T.y0, v = Math.min(1, Math.max(0, h / T.boy)), f = Math.exp(-Math.max(0, h) / (T.r * .9 + .6)); return T.r * (1 - v * .7) * (1 + .085 * Math.sin(a * T.kab + y * .32 + T.ev) + .03 * Math.sin(a * 13 - y * .9)) + T.r * 1.15 * f * (.45 + .55 * Math.pow(.5 + .5 * Math.cos(a * 5 + T.ev), 1.5)); };
export const govdeX = (T, y) => { const v = Math.max(0, (y - T.y0) / T.boy); return [T.x + Math.sin(v * 3 + T.ev) * v * T.eg, T.z + Math.cos(v * 2.4 + T.ev * 2) * v * T.eg]; };
const G1 = renk(0x3a5a49), G2 = renk(0x8c8a52), G3 = renk(0x182d3a), G4 = renk(0xb98a5a);
export const govdeBoya = (T, a, y) => { const k = .5 + .5 * Math.sin(a * T.kab + y * .32 + T.ev), v = Math.min(1, Math.max(0, (y - T.y0) / T.boy)); let c = kar(kar(G3, G1, yum(0, .25, v) * .7 + .3), G2, k * .62 * (.4 + v * .6)); c = kar(c, G4, Math.pow(k, 6) * .35); return carp(c, (.5 + .5 * k) * (.72 + .4 * v)); };
// Dev yosun ağacı. YG: gövde yığını, YY: yaprak yığını
export function agac(YG, YY, T, rnd) {
  T.kab ??= 7; T.ev ??= rnd() * 6; T.eg ??= .5; const nv = T.nv ?? 13, y1 = T.y0 + T.boy, bas = T.bas ?? T.y0;
  YG.yuzey(T.nu ?? 21, nv, (u, v) => { const y = bas + (y1 - bas) * Math.pow(v, bas === T.y0 ? 1.5 : 1), a = -u * TAU, r = govdeR(T, a, y) * (v > .985 ? .3 : 1), [x, z] = govdeX(T, y); return [x + Math.cos(a) * r, y, z + Math.sin(a) * r]; }, (u, v, p) => govdeBoya(T, -u * TAU, p[1]), { sar: true, ters: true });
  damarlar(YG, T, T.damar ?? 5, bas + .3, y1 - .5, rnd);
  // gövdeye tutunmuş raf mantarları
  for (let i = 0; i < 6; i++) { const y = Math.max(bas + 1, -2.4) + i * .5 + (i > 2 ? 5 + i * .8 : 0), a = T.ev * 3 + i * .35 + (i > 2 ? 2.4 : 0), r = govdeR(T, a, y) * .9, [x, z] = govdeX(T, y), q = .4 + rnd() * .45; if (T.yasak?.(x + Math.cos(a) * 2, y, z + Math.sin(a) * 2)) continue; raf(YG, x + Math.cos(a) * r, y, z + Math.sin(a) * r, a, q, i > 2 ? 0xffb35c : 0xd87aa0, i); }
  // gövde boyunca küçük yapraklar ve gaz keseleri
  const ara = T.ara ?? 7; for (let i = 0; i < ara; i++) { const y = Math.max(bas, 5.4) + (y1 - Math.max(bas, 5.4)) * (i + .4) / ara, a = i * 2.4 + T.ev, r = govdeR(T, a, y), [x, z] = govdeX(T, y), X = x + Math.cos(a) * r, Z = z + Math.sin(a) * r, yon = Math.PI / 2 - a; if (T.yasak?.(X + Math.cos(a) * 2, y, Z + Math.sin(a) * 2)) continue;
    kese(YG, X + Math.cos(a) * .25, y + .05, Z + Math.sin(a) * .25, .22 + rnd() * .16, rnd() * 6); serit(YY, X, y, Z, yon, 2.4 + rnd() * 1.8, .9 + rnd() * .4, { kalk: .5, dus: 2.4 + rnd() * 2, evre: rnd() * 6, sal: .3, nv: 6, sicak: rnd() * .5, ton: T.ton ?? 0 }); }
  // tepe tacı: üç katlı, uzun sarkan şeritler; en üstte göğe uzanan sürgünler
  const n = T.tac ?? 15, L = T.tacBoy ?? 7; for (let i = 0; i < n; i++) { const kat = i % 3, y = y1 - .3 - (2 - kat) * T.boy * .085 - rnd() * .7, [x, z] = govdeX(T, y), yon = i * 2.399 + T.ev, l = L * (.7 + rnd() * .45) * [1, .9, .8][kat]; if (T.yasak?.(x + Math.sin(yon) * 3, y - 4, z + Math.cos(yon) * 3)) continue; serit(YY, x + Math.sin(yon) * T.r * .25, y, z + Math.cos(yon) * T.r * .25, yon, l, (T.tacEn ?? 2.3) * (.8 + rnd() * .5) * (kat === 2 ? .75 : 1), { kalk: [1.2, 1.9, 3.4][kat], dus: [1.5, 1, .55][kat] * l * (.8 + rnd() * .5), evre: rnd() * 6, sal: .75, nv: 10, sicak: rnd() * .8, ton: T.ton ?? 0 }); }
  const [tx, tz] = govdeX(T, y1);
  for (let i = 0; i < 4; i++) { const a = i * 1.7 + T.ev; kese(YG, tx + Math.cos(a) * T.r * .55, y1 + .1, tz + Math.sin(a) * T.r * .55, .34 + rnd() * .22, rnd() * 6); }
}
export function damarlar(YG, T, n, y0, y1, rnd, kapi) {
  for (let i = 0; i < n; i++) { const a0 = i / n * TAU + T.ev, dv = (rnd() - .5) * .16 + (i % 2 ? .1 : -.1), P = []; for (let j = 0; j <= 11; j++) { const y = y0 + (y1 - y0) * j / 11, a = a0 + (y - y0) * dv + Math.sin(j * 1.3 + i) * .14, r = govdeR(T, a, y) + .015, [x, z] = govdeX(T, y); if (kapi?.(a, y)) { if (P.length > 2) damar(YG, P, .06); P.length = 0; continue; } P.push([x + Math.cos(a) * r, y, z + Math.sin(a) * r]); } if (P.length > 2) damar(YG, P, .045 + T.r * .012); }
}
const D1 = renk(0x4fffc0), D2 = renk(0xc8ff6a);
export function damar(YG, P, r, isi = 1.5) { const y0 = P[0][1]; YG.boru(P, v => r * (1.15 - v * .7), (u, v) => kar(D1, D2, v), { nu: 3, nv: P.length - 1, ek: (u, v, p) => [0, 0, isi, (p[1] - y0) * 1.1 + v * 2] }); }
const K1 = renk(0x3a7d4e), K2 = renk(0xffd98a);
export function kese(YG, x, y, z, r, evre = 0, isi = .9) { YG.top(x, y, z, r, (u, v) => kar(K1, K2, yum(.2, .8, v)), { nu: 7, nv: 4, ry: r * 1.25, ek: (u, v) => [0, evre, isi * yum(.25, .9, v), evre] }); }
// Asılı spor feneri: ip + süzme petekli çan gövde + içteki ışık
const F1 = renk(0x5a3f5c), F2 = renk(0xffc46a), F3 = renk(0xffefb0);
export function fener(YG, x, y, z, ip, r = .36, evre = 0) {
  const s = v => .22 * v * v; YG.boru([[x, y + ip, z], [x + .05, y + ip * .5, z], [x, y + r, z]], .025, () => F1, { nu: 3, nv: 4, ek: (u, v) => [s(v), evre, 0, 0] });
  YG.top(x, y, z, r * .72, () => F3, { nu: 7, nv: 4, ry: r * .85, ek: () => [.22, evre, 1.6, evre] });
  YG.yuzey(12, 4, (u, v) => { const a = -u * TAU, R_ = r * (.25 + .9 * Math.sin(v * 1.9)) * (1 + .06 * Math.cos(a * 6)); return [x + Math.cos(a) * R_, y + r * 1.15 - v * r * 1.25, z + Math.sin(a) * R_]; }, (u, v) => kar(F1, F2, v * v * .8), { sar: true, ek: (u, v) => [.22, evre, .5 * v * v, evre] });
  for (let i = 0; i < 4; i++) { const a = i * TAU / 4 + evre; YG.boru([[x + Math.cos(a) * r * .8, y - r * .1, z + Math.sin(a) * r * .8], [x + Math.cos(a) * r, y - r * 1.2, z + Math.sin(a) * r], [x + Math.cos(a) * r * .7, y - r * 2.2, z + Math.sin(a) * r * .7]], v => .035 * (1 - v * .7), (u, v) => kar(F2, D1, v), { nu: 3, nv: 4, ek: (u, v) => [.22 + v * .12, evre + v, .5 + v, evre] }); }
}
// Gövdeden yana çıkan yarım daire raf mantarı
export function raf(YG, x, y, z, a, s, ton, evre = 0) { const c = renk(ton), n = (u, v) => { const b = a + (u - .5) * 3, r = s * (.35 + v * .75); return [x + Math.cos(b) * r, z + Math.sin(b) * r]; };
  YG.yuzey(7, 2, (u, v) => { const [X, Z] = n(u, v); return [X, y + .1 * s * Math.sin(v * 3) + (v > .9 ? -.06 * s : .02), Z]; }, (u, v) => kar(carp(c, .35), kar(c, [1, .95, .8], .35), Math.pow(v, 1.5) * (.75 + .25 * Math.sin(v * 16))), { ters: true, ek: (u, v) => [0, evre, v > .9 ? .5 : 0, evre] });
  YG.yuzey(7, 1, (u, v) => { const [X, Z] = n(u, v); return [X, y - (1 - v) * .3 * s - .05 * s, Z]; }, (u, v) => kar(carp(c, .3), D2, .15 + .2 * v), { ek: (u, v) => [0, evre, .7 * v, evre + u * 3] }); }
// Mantar-mercan (örnekli çizim için birim boy ~1 m)
export function mantar(YG, x, y, z, s, ton, evre = 0, eg = 0, nu = 12) {
  const a = renk(ton), sap = renk(0xcdb79c); YG.boru([[x, y - .2 * s, z], [x + eg * .15 * s, y + .4 * s, z], [x + eg * .3 * s, y + .8 * s, z]], v => s * (.13 - v * .05), (u, v) => carp(sap, .35 + v * .6), { nu: 5, nv: 2 }); const X = x + eg * .3 * s;
  YG.yuzey(nu, 4, (u, v) => { const b = -u * TAU, r = s * .56 * Math.sin(v * 1.62) * (1 + .05 * Math.cos(b * 7)); return [X + Math.cos(b) * r, y + s * (.98 - .34 * Math.pow(v, 2.4)), z + Math.sin(b) * r]; }, (u, v) => kar(kar(a, [1, .93, .8], (1 - v) * .5), carp(a, .4), Math.pow(v, 4) * .5), { sar: true, ek: (u, v) => [0, evre, .1 + (v > .85 ? .7 : Math.sin(u * TAU * 5) * Math.sin(v * 12) > .55 ? .5 : 0), evre] });
  YG.yuzey(nu, 1, (u, v) => { const b = -u * TAU, r = s * (.54 * (1 - v) + .07); return [X + Math.cos(b) * r, y + s * (.65 + v * .12), z + Math.sin(b) * r]; }, (u, v) => kar(a, D2, .3 + .3 * Math.cos(u * TAU * 14)), { sar: true, ek: (u, v) => [0, evre, .8 * (1 - v), evre] });
}
export { TAU };
