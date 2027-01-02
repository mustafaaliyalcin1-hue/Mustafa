// Eldiven örgüsü: plakalar düz değil, parmağın/elin/kolun gövde yüzeyine oturur. Ölçüler MİLİMETRE; birlestirirken metreye iner.
// Koordinat: +x başparmak yanı (sağ el), +y el sırtı, +z parmak ucuna doğru. Yüzeyde k: çevre oranı (0 sırt ortası, ±0.5 yan, ±1 avuç ortası).
import * as THREE from 'three';
import { TON } from './plaka.js';
export const KUMAS = 7; // iç eldivenin dokusu (eldiven.js gölgelendiricisi)
const H = Math.PI / 2, ORN = 96, us = (x, p) => Math.sign(x) * Math.pow(Math.abs(x), p);
const V = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], cap = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], nk = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const birim = a => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };

// Gövde yüzeyi: z boyunca halkalar {z, x, y: merkez, g: yarı genişlik, u: üst yükseklik, a: alt yükseklik, n: köşelik (2 elips, 3+ yastık)}. egri(x,z) → z kaydırması
export function yuzey(R, egri = null) { R = [...R].sort((a, b) => a.z - b.z);
  const AD = ['x', 'y', 'g', 'u', 'a', 'n'], bel = new Map();
  function al(z) {
    const key = Math.round(z * 200); let r = bel.get(key); if (r) return r;
    let i = 0; while (i < R.length - 2 && z > R[i + 1].z) i++; const A = R[i], B = R[i + 1], t = Math.min(1, Math.max(0, (z - A.z) / (B.z - A.z))), m = t * t * (3 - 2 * t) * 0.5 + t * 0.5;
    r = {}; for (const a of AD) { const v = a === 'n' ? 2.4 : 0, p = A[a] ?? v, q = B[a] ?? v; r[a] = p + (q - p) * m; }
    r.T = new Float64Array(ORN + 1); let o = ust(r, 0); for (let j = 1; j <= ORN; j++) { const p = ust(r, j / ORN * Math.PI); r.T[j] = r.T[j - 1] + Math.hypot(p[0] - o[0], p[1] - o[1]); o = p; }
    bel.set(key, r); return r;
  }
  const ust = (r, t) => { const s = Math.sin(t), c = Math.cos(t), e = 2 / r.n; return [r.g * us(s, e), (c >= 0 ? r.u : r.a) * us(Math.abs(c) < 1e-9 ? 0 : c, e)]; };
  const cevre = z => al(z).T[ORN];
  function kesit(s, z) { // s: sırt ortasından yay boyu (mm) → [x, y, nx, ny]
    const r = al(z), C = r.T[ORN]; s = ((s + C) % (2 * C) + 2 * C) % (2 * C) - C; const y = s < 0 ? -1 : 1, q = Math.abs(s); let i = 0, j = ORN; while (j - i > 1) { const o = i + j >> 1; r.T[o] <= q ? i = o : j = o; }
    const t = (i + (q - r.T[i]) / (r.T[j] - r.T[i] || 1)) / ORN * Math.PI, p = ust(r, t), h = p[1] >= 0 ? r.u : r.a; let nx = us(p[0] / r.g, r.n - 1) / r.g, ny = us(p[1] / h, r.n - 1) / h; const l = Math.hypot(nx, ny) || 1; return [p[0] * y + r.x, p[1] + r.y, nx * y / l, ny / l];
  }
  const ham = (s, z, h) => { const p = kesit(s, z), x = p[0] + p[2] * h; return [x, p[1] + p[3] * h, z + (egri ? egri(x, z) : 0)]; };
  function normal(s, z) { const p = kesit(s, z), k = s / cevre(z), a = ham(k * cevre(z - 0.6), z - 0.6, 0), b = ham(k * cevre(z + 0.6), z + 0.6, 0), t = birim(V(b, a)), n = [p[2], p[3], 0], d = nk(n, t); return birim([n[0] - t[0] * d, n[1] - t[1] * d, -t[2] * d]); }
  return { cevre, nokta: ham, normal, al };
}

// Örgü tamponu: dörtgen dört köşe + altı dizin. Sarım yönü, verilen normale göre düzeltilir
export class Orgu {
  constructor() { this.P = []; this.N = []; this.T = []; this.E = []; this.K = []; this.I = []; this.kemik = 0; }
  _kose(p, n, ton, ek) { this.P.push(p[0], p[1], p[2]); this.N.push(n[0], n[1], n[2]); this.T.push(ton); this.E.push(ek); this.K.push(this.kemik); return this.T.length - 1; }
  uc(a, b, c, na, nb, nc, ton, ek = 1) {
    const x1 = b[0] - a[0], y1 = b[1] - a[1], z1 = b[2] - a[2], x2 = c[0] - a[0], y2 = c[1] - a[1], z2 = c[2] - a[2], X = y1 * z2 - z1 * y2, Y = z1 * x2 - x1 * z2, Z = x1 * y2 - y1 * x2; if (X * X + Y * Y + Z * Z < 1e-10) return;
    const e = typeof ek === 'number', i = this._kose(a, na, ton, e ? ek : ek[0]); this._kose(b, nb, ton, e ? ek : ek[1]); this._kose(c, nc, ton, e ? ek : ek[2]); X * (na[0] + nb[0] + nc[0]) + Y * (na[1] + nb[1] + nc[1]) + Z * (na[2] + nb[2] + nc[2]) < 0 ? this.I.push(i, i + 2, i + 1) : this.I.push(i, i + 1, i + 2);
  }
  duz(a, b, c, ton, yon, ek = 1) { let n = birim(cap(V(b, a), V(c, a))); if (yon && nk(n, yon) < 0) n = [-n[0], -n[1], -n[2]]; this.uc(a, b, c, n, n, n, ton, ek); }
  dort(a, b, c, d, na, nb, nc, nd, ton, ek = 1) {
    const g = cap(V(c, a), V(d, b)), s = [na[0] + nc[0], na[1] + nc[1], na[2] + nc[2]]; if (nk(g, g) < 1e-8) return; const e = typeof ek === 'number', i = this._kose(a, na, ton, e ? ek : ek[0]); this._kose(b, nb, ton, e ? ek : ek[1]); this._kose(c, nc, ton, e ? ek : ek[2]); this._kose(d, nd, ton, e ? ek : ek[3]);
    nk(g, s) < 0 ? this.I.push(i, i + 2, i + 1, i, i + 3, i + 2) : this.I.push(i, i + 1, i + 2, i, i + 2, i + 3);
  }

  // Pahlı plaka. yol: [[k, z]…] (içbükey olabilir). h0: gövdeden yükseklik, kal: kalınlık, pah: eğik kenar. cizgi: [[k0,z0,k1,z1,genişlik,ton,ek?]…] yüz üstünde damar/oluk
  plaka(Y, { yol, h0 = 0, kal = 2, pah = 0.9, ton = TON.govde, kenarTon = TON.acik, yanTon = TON.koyu, kenarEk = 0.6, cizgi = [], ds = 5.4, dz = 18, kubbe = 0 }) {
    let M = yol.map(([k, z]) => [k * Y.cevre(z), z]); const alan = M.reduce((t, p, i) => { const q = M[(i + 1) % M.length]; return t + p[0] * q[1] - q[0] * p[1]; }, 0); if (alan < 0) M = M.reverse();
    const n = M.length, ic = M.map((p, i) => { const a = M[(i + n - 1) % n], b = M[(i + 1) % n], e = [p[0] - a[0], p[1] - a[1]], f = [b[0] - p[0], b[1] - p[1]], le = Math.hypot(...e) || 1, lf = Math.hypot(...f) || 1, n1 = [-e[1] / le, e[0] / le], n2 = [-f[1] / lf, f[0] / lf], t = Math.max(0.35, 1 + n1[0] * n2[0] + n1[1] * n2[1]); return [p[0] + (n1[0] + n2[0]) * pah / t, p[1] + (n1[1] + n2[1]) * pah / t]; });
    const s0 = Math.min(...M.map(p => p[0])), s1 = Math.max(...M.map(p => p[0])), z0 = Math.min(...M.map(p => p[1])), z1 = Math.max(...M.map(p => p[1])), so = (s0 + s1) / 2, zo = (z0 + z1) / 2;
    const kb = kubbe ? (s, z) => kubbe * Math.max(0, 1 - ((s - so) / (s1 - s0) * 2) ** 2) * Math.max(0, 1 - ((z - zo) / (z1 - z0) * 2) ** 2) : () => 0;
    const nok = (p, h) => Y.nokta(p[0], p[1], h + kb(p[0], p[1])), nor = p => { if (!kubbe) return Y.normal(p[0], p[1]); const e = 0.5, t = birim(cap(V(nok([p[0], p[1] + e], 0), nok([p[0], p[1] - e], 0)), V(nok([p[0] + e, p[1]], 0), nok([p[0] - e, p[1]], 0)))); return nk(t, Y.normal(p[0], p[1])) < 0 ? [-t[0], -t[1], -t[2]] : t; };
    const gs = Math.max(1, Math.ceil((s1 - s0) / ds)), gz = Math.max(1, Math.ceil((z1 - z0) / dz)), SX = Array.from({ length: gs - 1 }, (_, i) => s0 + (s1 - s0) * (i + 1) / gs), SZ = Array.from({ length: gz - 1 }, (_, i) => z0 + (z1 - z0) * (i + 1) / gz);
    for (const t of THREE.ShapeUtils.triangulateShape(ic.map(p => new THREE.Vector2(...p)), [])) this._ser(t.map(i => ic[i]), SX, SZ, L => { const q = L.map(p => nok(p, h0 + kal)), r = L.map(nor); for (let i = 1; i < L.length - 1; i++) this.uc(q[0], q[i], q[i + 1], r[0], r[i], r[i + 1], ton); });
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n, A = ic[i], B = ic[j], C = M[i], D = M[j], T = [0, 1]; for (const s of SX) { const t = (s - A[0]) / (B[0] - A[0]); if (t > 0.01 && t < 0.99) T.push(t); } for (const z of SZ) { const t = (z - A[1]) / (B[1] - A[1]); if (t > 0.01 && t < 0.99) T.push(t); } T.sort((a, b) => a - b);
      const l = Math.hypot(D[0] - C[0], D[1] - C[1]) || 1, dis = [(D[1] - C[1]) / l, -(D[0] - C[0]) / l];
      const kar = (K, L, t) => [K[0] + (L[0] - K[0]) * t, K[1] + (L[1] - K[1]) * t], bil = t => { const p = kar(A, B, t), q = kar(C, D, t), N = nor(p), o = V(nok([q[0] + dis[0], q[1] + dis[1]], h0), nok(q, h0)), O = birim(o); return { i: nok(p, h0 + kal), d: nok(q, h0 + kal - pah), a: nok(q, h0 - 0.4), e: birim([N[0] + O[0], N[1] + O[1], N[2] + O[2]]), O }; };
      let p = bil(T[0]); for (let q = 1; q < T.length; q++) { const r = bil(T[q]); this.dort(p.i, r.i, r.d, p.d, p.e, r.e, r.e, p.e, kenarTon, ton === TON.acik ? 1 : kenarEk); this.dort(p.d, r.d, r.a, p.a, p.O, r.O, r.O, p.O, yanTon, [0.9, 0.9, 0.35, 0.35]); p = r; }
    }
    for (const [k0, a0, k1, a1, g, t = TON.isik, ek = 1] of cizgi) this.serit(Y, [k0 * Y.cevre(a0), a0], [k1 * Y.cevre(a1), a1], g, h0 + kal + 0.3, t, { nok, nor, SX, SZ, ek, ds });
    return this;
  }
  // yüzeye yapışık ince şerit (damar, oluk, gösterge hücresi)
  serit(Y, a, b, g, h, ton, { nok = (p, h) => Y.nokta(p[0], p[1], h), nor = p => Y.normal(p[0], p[1]), ek = 1, ds = 3 } = {}) {
    const d = [b[0] - a[0], b[1] - a[1]], l = Math.hypot(...d) || 1, o = [-d[1] / l * g / 2, d[0] / l * g / 2], n = Math.max(1, Math.ceil(Math.abs(d[0]) / ds), Math.ceil(Math.abs(d[1]) / 8)), al = Math.max(1, Math.ceil(g / ds));
    for (let i = 0; i < n; i++) for (let j = 0; j < al; j++) { const L = [[i, j], [i + 1, j], [i + 1, j + 1], [i, j + 1]].map(([x, y]) => [a[0] + d[0] * x / n + o[0] * (1 - 2 * y / al), a[1] + d[1] * x / n + o[1] * (1 - 2 * y / al)]); const q = L.map(p => nok(p, h)), r = L.map(nor); const e = Array.isArray(ek) ? [i, i + 1, i + 1, i].map(x => ek[0] + (ek[1] - ek[0]) * x / n) : ek; this.dort(...q, ...r, ton, e); }
    return this;
  }
  _ser(U, SX, SZ, fn) { let L = [U]; for (const [S, e] of [[SX, 0], [SZ, 1]]) for (const s of S) { const Y = []; for (const c of L) { const a = kirp(c, s, e, 1), b = kirp(c, s, e, -1); if (a.length > 2) Y.push(a); if (b.length > 2) Y.push(b); } L = Y; } L.forEach(fn); }

  // Kapalı boru (iç astar). profil: [[z, h, ton, ek]…]; sert: bantlar arası kırık (körük) görünür
  boru(Y, profil, { dilim = 14, sert = false, k0 = -1, k1 = 1 } = {}) {
    for (let i = 0; i < profil.length - 1; i++) { const [za, ha, ton = KUMAS, ea = 1] = profil[i], [zb, hb, , eb = 1] = profil[i + 1];
      for (let j = 0; j < dilim; j++) { const k = [k0 + (k1 - k0) * j / dilim, k0 + (k1 - k0) * (j + 1) / dilim], c = [[k[0], za, ha], [k[1], za, ha], [k[1], zb, hb], [k[0], zb, hb]].map(([q, z, h]) => [q * Y.cevre(z), z, h]), q = c.map(x => Y.nokta(...x)); let r = c.map(x => Y.normal(x[0], x[1]));
        if (sert || Math.abs(hb - ha) > 0.4) { let d = birim(cap(V(q[2], q[0]), V(q[3], q[1]))); if (nk(d, r[0]) < 0) d = d.map(x => -x); r = r.map(x => birim([d[0] * 0.7 + x[0] * 0.3, d[1] * 0.7 + x[1] * 0.3, d[2] * 0.7 + x[2] * 0.3])); }
        this.dort(...q, ...r, ton, [ea, ea, eb, eb]); } }
    return this;
  }
  // Mafsal: x ekseni çevresinde dişli makara. r yarıçap, w yarı genişlik; parmak bükülünce dişler döner. yan: uç yüzleri de ör
  makara(r, w, { n = 10, dis = 0.8, ton = TON.koyu, y = 0, pul = 0 } = {}) {
    const p = (a, x, R) => [x, y + Math.cos(a) * R, Math.sin(a) * R], ad = 4 * H / n;
    for (let i = 0; i < n; i++) { const a = i * ad, b = a + ad * 0.56, c = a + ad, o = a + ad * 0.78, na = [0, Math.cos(a), Math.sin(a)], nb = [0, Math.cos(b), Math.sin(b)], nc = [0, Math.cos(c), Math.sin(c)], no = [0, Math.cos(o), Math.sin(o)], i0 = r - dis;
      this.dort(p(a, -w, r), p(a, w, r), p(b, w, r), p(b, -w, r), na, na, nb, nb, ton); this.dort(p(b, -w, r), p(b, w, r), p(o, w, i0), p(o, -w, i0), nc, nc, nc, nc, ton, [1, 1, 0.3, 0.3]); this.dort(p(o, -w, i0), p(o, w, i0), p(c, w, r), p(c, -w, r), na, na, no, no, ton, [0.3, 0.3, 1, 1]);
      if (pul) for (const s of [-1, 1]) { const e = birim([s * 0.8, nb[1], nb[2]]); this.dort(p(a, s * w, r), p(c, s * w, r), p(c, s * (w + 1), r * 0.7), p(a, s * (w + 1), r * 0.7), e, e, e, e, ton, 0.8); } }
    if (pul) for (const s of [-1, 1]) this.disk([s * (w + 0.9), y, 0], [s, 0, 0], r * 0.76, 0.9, 6, TON.govde, TON.acik, { ek: 0.9 });
    return this;
  }
  // Kalın çokgen pul/halka: n köşe, normal yönünde kal kadar. ic > 0 ise ortası delik (altıgen çerçeve)
  disk(o, yon, r, kal, n, ton, kenarTon, { ic = 0, faz = 0, pah = 0.5, ek = 1 } = {}) {
    const N = birim(yon), U = birim(cap(Math.abs(N[2]) > 0.9 ? [1, 0, 0] : [0, 0, 1], N)), W = cap(N, U), p = (i, R, h) => { const a = (i / n) * 4 * H + faz; return [0, 1, 2].map(e => o[e] + (U[e] * Math.cos(a) + W[e] * Math.sin(a)) * R + N[e] * h); };
    for (let i = 0; i < n; i++) { const a = ((i + 0.5) / n) * 4 * H + faz, D = [0, 1, 2].map(e => U[e] * Math.cos(a) + W[e] * Math.sin(a)), E = birim([D[0] + N[0], D[1] + N[1], D[2] + N[2]]), iE = birim([N[0] - D[0], N[1] - D[1], N[2] - D[2]]), q = (R, h, R2, h2, t, m, e = ek) => this.dort(p(i, R, h), p(i + 1, R, h), p(i + 1, R2, h2), p(i, R2, h2), m, m, m, m, t, e);
      q(r, 0, r, kal - pah, TON.koyu, D, 0.6); q(r, kal - pah, r - pah, kal, kenarTon, E);
      if (ic) { q(r - pah, kal, ic + pah, kal, ton, N); q(ic + pah, kal, ic, kal - pah, kenarTon, iE); q(ic, kal - pah, ic, 0, TON.koyu, D.map(x => -x), 0.5); } else this.uc(p(i, r - pah, kal), p(i + 1, r - pah, kal), p(0, 0, kal), N, N, N, ton, ek); }
    return this;
  }
  geo(ayna) { // metreye indir; sol el x'te aynalanır. Yuva ortaları uçuş dönüşü için userData'da
    const n = this.T.length, P = new Float32Array(this.P), N = new Float32Array(this.N), I = new Uint16Array(this.I); for (let i = 0; i < P.length; i++) P[i] *= 0.001;
    if (ayna) { for (let i = 0; i < n; i++) { P[i * 3] *= -1; N[i * 3] *= -1; } for (let i = 0; i < I.length; i += 3) { const x = I[i + 1]; I[i + 1] = I[i + 2]; I[i + 2] = x; } }
    const g = new THREE.BufferGeometry(), ek = (ad, A, k) => g.setAttribute(ad, new THREE.BufferAttribute(A, k)); ek('position', P, 3); ek('normal', N, 3); ek('aTon', new Float32Array(this.T), 1); ek('aEk', new Float32Array(this.E), 1); ek('aKemik', new Float32Array(this.K), 1); g.setIndex(new THREE.BufferAttribute(I, 1));
    const O = []; for (let i = 0; i < n; i++) { const o = O[this.K[i]] ||= [1, 1, 1, -1, -1, -1]; for (let e = 0; e < 3; e++) { const v = P[i * 3 + e]; if (v < o[e]) o[e] = v; if (v > o[e + 3]) o[e + 3] = v; } } g.userData.orta = O.map(o => new THREE.Vector3((o[0] + o[3]) / 2, (o[1] + o[4]) / 2, (o[2] + o[5]) / 2)); return g;
  }
}
function kirp(L, s, e, yon) { const C = []; for (let i = 0; i < L.length; i++) { const p = L[i], q = L[(i + 1) % L.length], a = (p[e] - s) * yon >= -1e-9, b = (q[e] - s) * yon >= -1e-9; if (a) C.push(p); if (a !== b) { const t = (s - p[e]) / (q[e] - p[e]); C.push([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]); } } return C; }
