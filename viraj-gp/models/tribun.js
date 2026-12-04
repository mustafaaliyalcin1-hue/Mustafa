// Viraj GP · MODEL: seyirci tribünü
// SÖZLEŞME (değiştirme): orijin tribünün ön alt kenarının ortası (y=0).
//  Yerel +X pist boyunca (uzunluk len), yerel +Z pistten UZAĞA (tribün bu yöne yükselir), pist -Z tarafında.
//  buildGrandstand(len) → THREE.Group. len 60–160 m. Derinlik ~14–18 m, yükseklik ~10–15 m.
//  Seyirciler doku ile (kanvasla üretilir); tek tek model YOK (performans). Tribün başına ≤ 12 çizim çağrısı,
//  len=160 için ≤ 15000 üçgen. Dokular ve malzemeler modül içinde bir kez üretilir, bütün tribünler paylaşır.
//
// Yapım notları:
//  Kesit (z, pistten uzağa): 0 ön podyum (LED reklam bandı) · 0.12 cam korkuluk · 0–1.8 ön yürüme yolu ·
//  1.8–14.6 on altı sıra oturma basamağı (her blokta ortada giriş tüneli) · 14.6–16.4 arka gezinti yolu, arkada camlı
//  localar · 16.4–16.7 arka duvar; dış cephede gişe/büfe katı, kaplama, cam bant ve dış merdiven(ler) (~18.7'ye kadar).
//  Çatı: öndeki ince kolonlar + arka kolonlar, her kolon hattında çelik makas; altında aşıklar, ışıklar, hoparlörler;
//  ön alnın ortasında asılı skor/zaman ekranı, çatıda hayalî bayraklar, cam korkulukta taraftar pankartları.
//  Koltuk renkleri tribüne göre değişir (alt sıralar ana renk, üst beş sıra ikinci renk).
//  3 çizim: doku atlası (seyirci + reklam/ekran/bayrak/tabela) · köşe renkli gövde · cam. Gölge için kapalı hacimler.
import * as THREE from 'three';

// ---------- ölçüler (m) ----------
const HP = 2.6;              // ön yürüme yolu (podyum) yüksekliği
const Z0 = 1.8;              // ilk basamağın başladığı derinlik
const N = 16;                // oturma sırası sayısı
const D = 0.8;               // basamak derinliği
const R = 0.44;              // basamak yüksekliği
const ZN = Z0 + N * D;       // son sıranın arkası (14.6)
const YC = HP + (N + 1) * R; // arka gezinti yolunun yüksekliği (10.08)
const ZB = ZN + 1.8;         // arka duvar iç yüzü (16.4)
const WT = 0.3;              // arka duvar kalınlığı
const ZE = ZB + WT;          // dış cephe (16.7)
const SW = 0.35;             // yan duvar kalınlığı
const AW = 1.3;              // merdiven (koridor) genişliği
const GH = 1.05;             // cam korkuluk yüksekliği
const ZF = 0.9;              // ön kolonların derinliği
const ZBC = ZE + 0.22;       // arka kolon ekseni
const RF = -0.45, RB = ZE + 0.65; // çatı ön / arka kenarı (z)
const roofU = (z) => 14.3 + ((z - RF) * (13.5 - 14.3)) / (RB - RF); // çatı alt yüzü: öne doğru hafif yükselir
const RT = 0.22;             // çatı kalınlığı
// giriş tüneli (vomitoryum): V0. sıradan başlayıp VK sıra boyunca açıklık
const V0 = 6, VK = 4, VW = 2.2, VT = 0.18, VL = 2.4, VH = 0.9;
const ZGa = Z0 + V0 * D, ZG1 = Z0 + (V0 + VK) * D;
const yRow = (i) => HP + i * R; // i. basamağın alt kotu

// ---------- doku atlası (1024 × 1280, bütün tribünler paylaşır) ----------
// 0–383: seyirci "önden" şeritleri (basamak alın yüzleri) · 384–767: aynı şeritlerin "üstten" görünüşü (basamak yüzleri)
// 768–1279: reklam bandı, çatı alnı, skor ekranı, bayraklar, pankartlar, tabelalar.
// Seyirci şeridi = 32 koltuk = 16 m, yatayda dikişsiz. 4 koltuk rengi × 3 doluluk çeşidi = 12 şerit.
const TW = 1024, CELL = 32, NCOL = 4, NVAR = 3, NSTRIP = NCOL * NVAR;
const AD0 = NSTRIP * CELL * 2, TH = AD0 + 512;
const ATLAS_M = 16;          // seyirci şeridinin bir turu (m)
const AD_M = 17.6;           // podyum reklam bandının bir turu (m)
const SEATC = [ // [ana, koyu, açık]
  ['#2d68bb', '#1c4683', '#6b9be0'], ['#c9382f', '#8c231d', '#ea6f66'],
  ['#12937f', '#0b6356', '#4cc3ae'], ['#e2a31d', '#a7720c', '#f5c85a'],
];
const DENS = [0.95, 0.87, 0.7];
const SCHEMES = [[0, 3], [1, 0], [2, 3], [0, 1], [3, 2], [1, 3]];

const vOf = (y) => 1 - y / TH;
const stripV = (s, top) => { const y0 = (top ? NSTRIP * CELL : 0) + s * CELL; return [vOf(y0 + CELL - 0.5), vOf(y0 + 0.5)]; };
const adR = (x0, y0, w, h) => [(x0 + 0.5) / TW, (x0 + w - 0.5) / TW, vOf(AD0 + y0 + h - 0.5), vOf(AD0 + y0 + 0.5)];
const AD_V = [vOf(AD0 + 59), vOf(AD0 + 1)];        // podyum bandı
const FASCIA_PLAIN = adR(40, 64, 420, 64), FASCIA_TXT = adR(512, 64, 512, 64);
const SCREEN = adR(0, 128, 512, 128);
const FLAG = [0, 1, 2, 3].map((k) => adR(512 + k * 128, 128, 128, 128));
const BANNER = [0, 1, 2, 3].map((k) => adR(k * 256, 256, 256, 64));
const BLOCK = (b) => adR((b % 11) * 64, 320, 64, 64);
const EXIT = adR(704, 320, 160, 64), ENTRY = adR(864, 320, 160, 64);
const BACKSIGN = adR(0, 384, 1024, 64);
const KIOSK = [0, 1, 2, 3].map((k) => adR(k * 256, 448, 256, 64));

// ---------- küçük yardımcılar ----------
function rng(seed) { // tekrar üretilebilir rastgele (mulberry32)
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const _c = new THREE.Color();
const col = (hex, k = 1) => { _c.set(hex); return [_c.r * k, _c.g * k, _c.b * k]; }; // doğrusal renk uzayında
const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const cl01 = (t) => Math.max(0, Math.min(1, t));
// yüksekliğe göre koyulaşan renk (alt kısımda kir/ortam gölgesi)
const shadeY = (hex, y0, y1, k0 = 0.8, k1 = 1) => { const c = col(hex); return (x, y) => { const k = k0 + (k1 - k0) * cl01((y - y0) / (y1 - y0)); return [c[0] * k, c[1] * k, c[2] * k]; }; };
const UP = [0, 1, 0], DOWN = [0, -1, 0], FWD = [0, 0, -1], BACK = [0, 0, 1];
const WHITE = [1, 1, 1];

// Tek malzemeye ait bütün parçaları tek geometride toplayan yapıcı (çizim çağrısı = malzeme sayısı)
class Geo {
  constructor() { this.p = []; this.n = []; this.c = []; this.t = []; this.i = []; }
  get nv() { return this.p.length / 3; }
  // a,b,c,d: önden bakınca saat yönü tersine. face verilirse normal ona göre çevrilir.
  // cl: [r,g,b] | dört köşe rengi | (x,y,z) → [r,g,b]
  quad(a, b, c, d, cl, uv, face) {
    let cs = typeof cl === 'function' ? null : Array.isArray(cl[0]) ? cl : null;
    const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2];
    const vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
    let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
    if (face && nx * face[0] + ny * face[1] + nz * face[2] < 0) {
      [b, d] = [d, b]; if (uv) uv = [uv[0], uv[3], uv[2], uv[1]];
      if (cs) cs = [cs[0], cs[3], cs[2], cs[1]];
      nx = -nx; ny = -ny; nz = -nz;
    }
    const l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l;
    const base = this.nv, vs = [a, b, c, d];
    for (let k = 0; k < 4; k++) {
      const v = vs[k];
      this.p.push(v[0], v[1], v[2]); this.n.push(nx, ny, nz);
      const cc = cs ? cs[k] : typeof cl === 'function' ? cl(v[0], v[1], v[2]) : cl;
      this.c.push(cc[0], cc[1], cc[2]);
      if (uv) this.t.push(uv[k][0], uv[k][1]); else this.t.push(0, 0);
    }
    this.i.push(base, base + 1, base + 2, base, base + 2, base + 3);
  }
  // sekiz köşeli dışbükey kutu: P[ix + 2·iy + 4·iz]; skip: atlanacak yüzler ('f' -Z, 'k' +Z, 't' üst, 'b' alt, 'l' -X, 'r' +X)
  hexa(P, cl, skip = '') {
    const m = [0, 1, 2].map((a) => P.reduce((s, p) => s + p[a], 0) / 8);
    const F = { f: [1, 0, 2, 3], k: [4, 5, 7, 6], t: [6, 7, 3, 2], b: [0, 1, 5, 4], r: [5, 1, 3, 7], l: [0, 4, 6, 2] };
    for (const key in F) {
      if (skip.includes(key)) continue;
      const q = F[key].map((i) => P[i]);
      const f = [0, 1, 2].map((a) => (q[0][a] + q[1][a] + q[2][a] + q[3][a]) / 4 - m[a]);
      this.quad(q[0], q[1], q[2], q[3], cl, null, f);
    }
  }
  box(x0, x1, y0, y1, z0, z1, cl, skip = '') {
    const P = [];
    for (let i = 0; i < 8; i++) P.push([i & 1 ? x1 : x0, i & 2 ? y1 : y0, i & 4 ? z1 : z0]);
    this.hexa(P, cl, skip);
  }
  // iki nokta arasında dikdörtgen kesitli kiriş (uçlar kapalı değil); dikey kirişte up = [0,0,1]
  beam(p0, p1, w, h, cl, up = UP) {
    const d = new THREE.Vector3(p1[0] - p0[0], p1[1] - p0[1], p1[2] - p0[2]).normalize();
    const s = new THREE.Vector3().crossVectors(d, new THREE.Vector3(...up)).normalize();
    const u = new THREE.Vector3().crossVectors(s, d).normalize();
    const cr = (p, a, b) => [p[0] + s.x * a * w / 2 + u.x * b * h / 2, p[1] + s.y * a * w / 2 + u.y * b * h / 2, p[2] + s.z * a * w / 2 + u.z * b * h / 2];
    for (const [a0, b0, a1, b1, f] of [[-1, 1, 1, 1, u], [1, -1, -1, -1, u.clone().negate()], [1, 1, 1, -1, s], [-1, -1, -1, 1, s.clone().negate()]]) {
      this.quad(cr(p0, a0, b0), cr(p1, a0, b0), cr(p1, a1, b1), cr(p0, a1, b1), cl, null, [f.x, f.y, f.z]);
    }
  }
  // dikey silindir (yalnızca yan yüz, yumuşak normal)
  cyl(x, z, y0, y1, r, cl, seg = 8) {
    const base = this.nv;
    for (let k = 0; k <= seg; k++) {
      const a = (k / seg) * Math.PI * 2, cx = Math.cos(a), sz = Math.sin(a);
      for (const y of [y0, y1]) { this.p.push(x + cx * r, y, z + sz * r); this.n.push(cx, 0, sz); this.c.push(...cl); this.t.push(0, 0); }
    }
    for (let k = 0; k < seg; k++) { const a = base + k * 2; this.i.push(a, a + 1, a + 3, a, a + 3, a + 2); }
  }
  // düz çokgen (yz düzleminde, x sabit); nx: normalin x yönü (+1/-1)
  polyX(x, pts, nx, cl) {
    const tris = THREE.ShapeUtils.triangulateShape(pts.map(([z, y]) => new THREE.Vector2(z, y)), []);
    const base = this.nv;
    for (const [z, y] of pts) {
      this.p.push(x, y, z); this.n.push(nx, 0, 0);
      const cc = typeof cl === 'function' ? cl(x, y, z) : cl; this.c.push(cc[0], cc[1], cc[2]); this.t.push(0, 0);
    }
    for (const [a, b, c] of tris) {
      const [za, ya] = pts[a], [zb, yb] = pts[b], [zc, yc] = pts[c];
      const cross = (zb - za) * (yc - ya) - (yb - ya) * (zc - za); // yz düzleminde; +: normal -X
      if ((cross > 0) === (nx < 0)) this.i.push(base + a, base + b, base + c); else this.i.push(base + a, base + c, base + b);
    }
  }
  // aşağı bakan yüzler (çatı altı, kiriş altları) yarıküre ışığının toprak rengini tam almasın diye normalleri
  // öne (piste, -Z) doğru yatırılır: pistten ve tribünden yansıyan ışığın ucuz taklidi
  liftDown(from = 0, to = this.nv) {
    for (let v = from; v < to; v++) {
      const k = v * 3;
      if (this.n[k + 1] > -0.3) continue;
      const nx = this.n[k] * 0.3, ny = -0.45, nz = this.n[k + 2] - 1, l = Math.hypot(nx, ny, nz);
      this.n[k] = nx / l; this.n[k + 1] = ny / l; this.n[k + 2] = nz / l;
    }
  }
  build() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(this.t, 2));
    g.setIndex(this.i);
    g.computeBoundingSphere();
    return g;
  }
}
// dokulu dikdörtgen levha (z sabit); dir -1: piste (-Z) bakar, +1: +Z'ye bakar. rc = [u0, u1, v0, v1]
function panel(g, xa, xb, ya, yb, z, dir, rc, cl = WHITE) {
  const [u0, u1, v0, v1] = rc, uv = [[u0, v0], [u1, v0], [u1, v1], [u0, v1]];
  if (dir < 0) g.quad([xb, ya, z], [xa, ya, z], [xa, yb, z], [xb, yb, z], cl, uv, FWD);
  else g.quad([xa, ya, z], [xb, ya, z], [xb, yb, z], [xa, yb, z], cl, uv, BACK);
}

// ---------- seyirci şeritleri ----------
function drawCrowd(x) {
  const r = rng(20261);
  const pick = (a) => a[(r() * a.length) | 0];
  const SKIN = ['#f3cfae', '#ebbd98', '#d9a179', '#c48760', '#a5694a', '#7d4b33', '#f6dcc4', '#dcae88', '#b67a55'];
  const HAIR = ['#1b1512', '#2b1e16', '#3d2a1d', '#5a3d27', '#7a5532', '#a8814f', '#d3b57a', '#8e8a86', '#d8d3cb', '#151515', '#2b1e16'];
  const SHIRT = ['#f4f4f2', '#f4f4f2', '#f2f1ec', '#e9e6df', '#dfe6ee', '#1d1f24', '#262a33', '#30343c', '#d62a2a', '#b31f36', '#1f5fc4',
    '#173a7a', '#2f8fd8', '#ffd23f', '#f2a81d', '#ff7a1a', '#2ba35a', '#0f7f6e', '#7a8794', '#a9b4bf', '#e65c9c', '#7a4bb3', '#9cc93b',
    '#53c2d6', '#8b2c2c', '#c9b48a', '#556b2f'];
  // oyundaki hayalî takımların renkleri (taraftar grupları)
  const FAN = [['#13235b', '#e8b425'], ['#0aa59a', '#f4f4f4'], ['#9d1622', '#f0c23b'], ['#eef1f4', '#d6202f'], ['#5b2a9c', '#ff7a2e'],
    ['#1f3e7a', '#ff8a1f'], ['#202326', '#9be22d'], ['#0f6b3c', '#f4f4f4'], ['#f2c516', '#1a1a1a'], ['#58b7e8', '#164a6e']];
  const PANTS = ['#2e3f5c', '#3b5478', '#23262c', '#4a4a4a', '#b9a57d', '#6b6f59', '#2a3550', '#5c4a3a'];
  const rr = (x0, y0, w, h, rad) => { x.beginPath(); x.roundRect(x0, y0, w, h, rad); x.fill(); };
  const ell = (cx, cy, rx, ry, a0 = 0, a1 = Math.PI * 2) => { x.beginPath(); x.ellipse(cx, cy, rx, ry, 0, a0, a1); x.fill(); };

  const front = (p, cx, y0) => { // önden: hücre üstü = başlar, altı = gövde ve koltuk
    x.fillStyle = p.seat[0]; rr(cx - 12, y0 + 12, 24, 17, 4);
    x.fillStyle = p.seat[2]; x.fillRect(cx - 10, y0 + 13, 20, 2);
    x.fillStyle = p.seat[1]; x.fillRect(cx - 12, y0 + 25, 24, 4);
    x.fillStyle = 'rgba(0,0,0,0.28)'; x.fillRect(cx - 12, y0 + 29, 24, 3);
    if (!p.occ) return;
    const k = p.sc, sw = 22 * k, top = y0 + 15 + p.dy + (1 - k) * 9, bot = y0 + CELL;
    if (p.arms) { // kollar havada
      x.fillStyle = p.shirt; x.fillRect(cx - sw / 2 - 1, top - 11, 4, 13); x.fillRect(cx + sw / 2 - 3, top - 11, 4, 13);
      x.fillStyle = p.skin; x.fillRect(cx - sw / 2 - 1, top - 14, 4, 3); x.fillRect(cx + sw / 2 - 3, top - 14, 4, 3);
    }
    x.fillStyle = p.shirt; rr(cx - sw / 2, top, sw, bot - top + 2, 6 * k);
    if (p.stripe) { x.fillStyle = p.stripe; x.fillRect(cx - sw / 2 + 1, top + 5, sw - 2, 2.5); }
    x.fillStyle = 'rgba(0,0,0,0.2)'; x.fillRect(cx - sw / 2, top + 3, 2.5, bot - top); x.fillRect(cx + sw / 2 - 2.5, top + 3, 2.5, bot - top);
    x.fillStyle = 'rgba(255,255,255,0.15)'; x.fillRect(cx - sw / 2 + 4, top + 1, sw - 8, 2);
    x.fillStyle = p.skin; x.fillRect(cx - 7 * k, y0 + 25, 5 * k, 3); x.fillRect(cx + 2 * k, y0 + 25, 5 * k, 3); // eller
    x.fillStyle = 'rgba(0,0,0,0.26)'; x.fillRect(cx - sw / 2, y0 + 29, sw, 3);
    x.fillStyle = p.skin; x.fillRect(cx - 2.5 * k, top - 3, 5 * k, 4);
    const hy = top - 7 * k, rx = 5.5 * k, ry = 6.5 * k;
    ell(cx, hy, rx, ry);
    x.fillStyle = 'rgba(0,0,0,0.12)'; ell(cx, hy + ry * 0.35, rx, ry * 0.6, 0, Math.PI);
    if (p.cap) {
      x.fillStyle = p.cap; ell(cx, hy - 1.2, rx + 0.6, ry * 0.8, Math.PI, Math.PI * 2); x.fillRect(cx - rx - 1.5, hy - 1.6, rx * 2 + 3, 2);
    } else if (!p.bald) {
      x.fillStyle = p.hair; ell(cx, hy - 1.5, rx + 0.4, ry * 0.78, Math.PI, Math.PI * 2);
      if (p.long) { x.fillRect(cx - rx - 0.6, hy - 1.5, 2.6, 9 * k); x.fillRect(cx + rx - 2, hy - 1.5, 2.6, 9 * k); }
    }
    if (p.glasses) { x.fillStyle = '#121418'; x.fillRect(cx - rx + 1, hy - 0.2, rx * 2 - 2, 1.8); }
    if (p.phone) { x.fillStyle = '#16181c'; x.fillRect(cx + 4, top - 8, 3.5, 5); x.fillStyle = p.skin; x.fillRect(cx + 4, top - 3, 3.5, 2.5); }
    if (p.flag) { // elde küçük bayrak
      x.fillStyle = '#d8d8d8'; x.fillRect(cx + 7, top - 13, 1, 15);
      x.fillStyle = p.flag[0]; x.fillRect(cx + 8, top - 13, 11, 4); x.fillStyle = p.flag[1]; x.fillRect(cx + 8, top - 9, 11, 4);
    }
  };
  const above = (p, cx, y0) => { // üstten: hücre üstü = basamağın arka kenarı (koltuk sırtı), altı = ön kenarı
    x.fillStyle = p.seat[1]; x.fillRect(cx - 12, y0 + 3, 24, 4);
    x.fillStyle = p.seat[0]; rr(cx - 11, y0 + 7, 22, 11, 3);
    x.fillStyle = p.seat[2]; x.fillRect(cx - 9, y0 + 8, 18, 1.5);
    if (!p.occ) return;
    const k = p.sc;
    x.fillStyle = p.pants; x.fillRect(cx - 8 * k, y0 + 14, 7 * k, 14); x.fillRect(cx + 1 * k, y0 + 14, 7 * k, 14);
    x.fillStyle = '#1e1e22'; x.fillRect(cx - 8 * k, y0 + 27, 7 * k, 3); x.fillRect(cx + 1 * k, y0 + 27, 7 * k, 3);
    x.fillStyle = 'rgba(0,0,0,0.25)'; ell(cx, y0 + 15, 11 * k, 4 * k);
    x.fillStyle = p.shirt; ell(cx, y0 + 11, 11.5 * k, 6.5 * k);
    if (p.stripe) { x.fillStyle = p.stripe; x.fillRect(cx - 9 * k, y0 + 9, 18 * k, 2); }
    x.fillStyle = p.skin; x.fillRect(cx - 9 * k, y0 + 15, 3, 4); x.fillRect(cx + 6 * k, y0 + 15, 3, 4);
    x.fillStyle = p.cap || (p.bald ? p.skin : p.hair); ell(cx, y0 + 9.5, 4.8 * k, 4.8 * k);
    if (p.cap) x.fillRect(cx - 2.5, y0 + 13, 5, 2.5);
    if (p.flag) { x.fillStyle = p.flag[0]; x.fillRect(cx + 5, y0 + 1, 9, 4); x.fillStyle = p.flag[1]; x.fillRect(cx + 5, y0 + 5, 9, 3); }
  };

  for (let s = 0; s < NSTRIP; s++) {
    const seat = SEATC[(s / NVAR) | 0], dens = DENS[s % NVAR];
    const fy = s * CELL, ty = NSTRIP * CELL + s * CELL;
    const gF = x.createLinearGradient(0, fy, 0, fy + CELL); gF.addColorStop(0, '#1d2025'); gF.addColorStop(1, '#3b3f46');
    x.fillStyle = gF; x.fillRect(0, fy, TW, CELL);
    x.fillStyle = '#676b72'; x.fillRect(0, ty, TW, CELL);
    x.fillStyle = '#3b3e44'; x.fillRect(0, ty, TW, 2);
    x.fillStyle = '#8d9197'; x.fillRect(0, ty + CELL - 2, TW, 2);
    const seats = [];
    let fan = null, fanLeft = 0, empty = 0;
    for (let k = 0; k < TW / CELL; k++) {
      if (fanLeft <= 0 && r() < 0.07) { fan = pick(FAN); fanLeft = 3 + ((r() * 7) | 0); }
      if (empty <= 0 && r() < (1 - dens) * 0.15) empty = 1 + ((r() * 4) | 0);
      const occ = empty > 0 ? (empty--, false) : r() < dens + 0.04;
      const isFan = fanLeft-- > 0;
      seats.push({
        seat, occ, cx: k * CELL + 16 + (r() - 0.5) * 3, sc: r() < 0.07 ? 0.78 : 0.9 + r() * 0.2, dy: (r() - 0.5) * 3,
        skin: pick(SKIN), hair: pick(HAIR), long: r() < 0.3, bald: r() < 0.06, glasses: r() < 0.14, phone: r() < 0.04,
        cap: isFan && r() < 0.45 ? fan[1] : r() < 0.13 ? pick(SHIRT) : null,
        shirt: isFan ? (r() < 0.8 ? fan[0] : fan[1]) : pick(SHIRT),
        stripe: isFan ? fan[1] : r() < 0.1 ? pick(SHIRT) : null, pants: pick(PANTS), arms: r() < 0.045,
        flag: isFan && r() < 0.18 ? fan : r() < 0.012 ? pick(FAN) : null,
      });
    }
    for (const [y0, fn] of [[fy, front], [ty, above]]) {
      x.save(); x.beginPath(); x.rect(0, y0, TW, CELL); x.clip();
      for (const off of [-TW, 0, TW]) for (const p of seats) fn(p, p.cx + off, y0);
      x.restore();
    }
  }
}

// ---------- reklam / ekran / bayrak / tabela bölgesi (atlasın alt 512 pikseli) ----------
function drawAds(x, font) {
  x.save(); x.translate(0, AD0);
  x.clearRect(0, 0, TW, 512);
  const txt = (s, cx, cy, size, fill, w = 700, align = 'center', sx = 1) => {
    x.fillStyle = fill; x.font = `${w} ${size}px ${font}`; x.textAlign = align; x.textBaseline = 'middle';
    if (sx !== 1) { x.save(); x.translate(cx, cy); x.scale(sx, 1); x.fillText(s, 0, 0); x.restore(); } else x.fillText(s, cx, cy);
  };
  const rr = (x0, y0, w, h, rad) => { x.beginPath(); x.roundRect(x0, y0, w, h, rad); x.fill(); };
  // 1) podyum LED bandı: 4 pano × 256
  const pw = 256;
  x.fillStyle = '#13235b'; x.fillRect(0, 0, pw, 64);
  x.fillStyle = '#ff3d2e'; x.fillRect(0, 54, pw, 6);
  txt('VİRAJ GP', pw / 2, 29, 40, '#ffffff');
  x.fillStyle = '#e8322a'; x.fillRect(pw, 0, pw, 64);
  x.fillStyle = 'rgba(255,255,255,0.92)';
  for (let k = 0; k < 6; k++) {
    const ox = pw + 26 + k * 36; x.beginPath(); x.moveTo(ox, 10); x.lineTo(ox + 14, 10); x.lineTo(ox + 30, 32); x.lineTo(ox + 14, 54); x.lineTo(ox, 54); x.lineTo(ox + 16, 32); x.closePath(); x.fill();
  }
  x.fillStyle = '#f1f3f7'; x.fillRect(pw * 2, 0, pw, 64);
  x.fillStyle = '#13235b'; x.fillRect(pw * 2, 0, 10, 64); x.fillRect(pw * 3 - 10, 0, 10, 64);
  txt('GRAND PRIX', pw * 2.5, 31, 38, '#13235b');
  x.fillStyle = '#1d1f24'; x.fillRect(pw * 3, 0, pw, 64);
  for (let i = 0; i < 12; i++) for (let j = 0; j < 4; j++) if ((i + j) % 2) { x.fillStyle = '#f1f3f7'; x.fillRect(pw * 3 + 20 + i * 9, 14 + j * 9, 9, 9); }
  x.fillStyle = '#ffd23f'; x.fillRect(pw * 3 + 140, 14, 96, 8); x.fillRect(pw * 3 + 140, 30, 72, 8); x.fillRect(pw * 3 + 140, 46, 48, 4);
  x.fillStyle = '#0d0f13'; for (let k = 0; k <= 4; k++) x.fillRect(k * pw - 2, 0, 4, 64);
  x.fillStyle = 'rgba(0,0,0,0.35)'; x.fillRect(0, 60, TW, 4);
  // 2) çatı alnı: sol yarı düz koyu bant, sağ yarı "VİRAJ GP"
  x.fillStyle = '#262a31'; x.fillRect(0, 64, TW, 64);
  x.fillStyle = '#3a3f48'; x.fillRect(0, 66, TW, 3);
  x.fillStyle = '#ff3d2e'; x.fillRect(0, 115, TW, 3);
  x.fillStyle = '#d4d8dd'; x.fillRect(0, 120, TW, 8);
  txt('VİRAJ GP', 768, 92, 42, '#f4f5f7');
  // 3) skor / zaman ekranı (512 × 128)
  {
    const Y0 = 128, W = 512;
    x.fillStyle = '#0a0c11'; x.fillRect(0, Y0, W, 128);
    x.fillStyle = '#c8261f'; x.fillRect(0, Y0, 140, 26);
    txt('VİRAJ GP', 70, Y0 + 14, 22, '#ffffff');
    x.fillStyle = '#171b24'; x.fillRect(140, Y0, W - 140, 26);
    txt('CANLI SIRALAMA', 152, Y0 + 14, 16, '#9aa3b2', 600, 'left');
    txt('TUR 12 / 50', W - 10, Y0 + 14, 20, '#ffd23f', 700, 'right');
    const L = [['AYD', '#e8b425', 'LİDER'], ['ROJ', '#0aa59a', '+1.204'], ['BER', '#c0283a', '+2.871'], ['YIL', '#e8434f', '+4.390'],
      ['SAN', '#8a4fd8', '+6.015'], ['NAV', '#ff8a1f', '+7.442'], ['DEM', '#0aa59a', '+9.108'], ['KAY', '#1fa362', '+11.73']];
    L.forEach(([c, tc, g], i) => {
      const cx0 = i < 4 ? 8 : 262, cy = Y0 + 40 + (i % 4) * 25;
      x.fillStyle = i % 2 ? '#10141b' : '#151a24'; x.fillRect(cx0 - 4, cy - 11, 246, 23);
      txt(String(i + 1), cx0 + 10, cy + 1, 19, '#ffffff');
      x.fillStyle = tc; x.fillRect(cx0 + 24, cy - 8, 5, 17);
      txt(c, cx0 + 36, cy + 1, 19, '#f2f4f7', 700, 'left');
      txt(g, cx0 + 234, cy + 1, 17, i ? '#c9d1dc' : '#7ee08a', 600, 'right');
    });
    x.fillStyle = '#2a2f38'; x.fillRect(0, Y0 + 126, W, 2);
  }
  // 4) bayraklar (128 × 128; dünyada 1.5 × 1.0 m)
  {
    const Y0 = 128;
    let X = 512; // damalı yarış bayrağı
    for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) { x.fillStyle = (i + j) % 2 ? '#f2f2f2' : '#141414'; x.fillRect(X + i * 16, Y0 + j * 16, 16, 16); }
    X = 640; // lacivert / beyaz / turuncu
    x.fillStyle = '#1f3e7a'; x.fillRect(X, Y0, 128, 52); x.fillStyle = '#f4f4f4'; x.fillRect(X, Y0 + 52, 128, 24); x.fillStyle = '#ff8a1f'; x.fillRect(X, Y0 + 76, 128, 52);
    X = 768; // turkuaz, beyaz çapraz şerit
    x.fillStyle = '#0aa59a'; x.fillRect(X, Y0, 128, 128);
    x.fillStyle = '#f4f4f4'; x.beginPath(); x.moveTo(X, Y0 + 128); x.lineTo(X + 34, Y0 + 128); x.lineTo(X + 128, Y0 + 30); x.lineTo(X + 128, Y0); x.lineTo(X + 94, Y0); x.lineTo(X, Y0 + 98); x.closePath(); x.fill();
    X = 896; // VİRAJ GP bayrağı
    x.fillStyle = '#13235b'; x.fillRect(X, Y0, 128, 128);
    x.fillStyle = '#e8322a'; x.fillRect(X, Y0 + 96, 128, 14);
    txt('VİRAJ', X + 64, Y0 + 40, 44, '#ffffff', 700, 'center', 0.67);
    txt('GP', X + 64, Y0 + 76, 36, '#ffd23f', 700, 'center', 0.67);
  }
  // 5) taraftar pankartları (256 × 64; korkuluğa asılı)
  {
    const Y0 = 256;
    x.fillStyle = '#ff7a1a'; x.fillRect(0, Y0, 256, 64);
    x.fillStyle = '#1a1a1a'; for (let k = 0; k < 4; k++) { x.fillRect(4 + k * 9, Y0, 5, 64); x.fillRect(216 + k * 9, Y0, 5, 64); }
    txt('HAYDİ!', 128, Y0 + 34, 44, '#1a1a1a');
    x.fillStyle = '#13235b'; x.fillRect(256, Y0, 256, 64);
    x.strokeStyle = '#e8b425'; x.lineWidth = 4; x.strokeRect(260, Y0 + 4, 248, 56);
    txt('AYD 7', 384, Y0 + 34, 42, '#ffffff');
    x.fillStyle = '#f4f4f4'; x.fillRect(512, Y0, 256, 64); x.fillStyle = '#d6202f'; x.fillRect(512, Y0, 40, 64); x.fillRect(728, Y0, 40, 64);
    txt('YIL 9', 640, Y0 + 34, 42, '#d6202f');
    x.fillStyle = '#0aa59a'; x.fillRect(768, Y0, 256, 64); x.fillStyle = '#f4f4f4'; x.fillRect(768, Y0 + 52, 256, 5);
    txt('DEM 34', 896, Y0 + 31, 40, '#ffffff');
  }
  // 6) tabelalar: blok numaraları (64 × 64), ÇIKIŞ, GİRİŞ
  {
    const Y0 = 320;
    for (let b = 0; b < 11; b++) {
      x.fillStyle = '#e9ecef'; x.fillRect(b * 64, Y0, 64, 64);
      x.fillStyle = '#1b2c5c'; rr(b * 64 + 4, Y0 + 4, 56, 56, 8);
      txt(String(b + 1), b * 64 + 32, Y0 + 34, 40, '#ffffff');
    }
    x.fillStyle = '#0f8a4a'; x.fillRect(704, Y0, 160, 64);
    txt('ÇIKIŞ', 770, Y0 + 34, 38, '#ffffff');
    x.fillStyle = '#ffffff'; x.beginPath(); x.moveTo(826, Y0 + 22); x.lineTo(846, Y0 + 32); x.lineTo(826, Y0 + 42); x.closePath(); x.fill(); x.fillRect(812, Y0 + 29, 16, 6);
    x.fillStyle = '#1f4fa8'; x.fillRect(864, Y0, 160, 64);
    txt('GİRİŞ', 944, Y0 + 34, 40, '#ffffff');
  }
  // 7) arka cephe yazısı (1024 × 64)
  {
    const Y0 = 384;
    x.fillStyle = '#17223d'; x.fillRect(0, Y0, TW, 64);
    x.fillStyle = '#e8322a'; x.fillRect(0, Y0, 18, 64); x.fillRect(TW - 18, Y0, 18, 64);
    txt('VİRAJ GP', 330, Y0 + 34, 50, '#ffffff');
    x.fillStyle = '#ffd23f'; x.fillRect(500, Y0 + 16, 4, 34);
    txt('ANA TRİBÜN', 680, Y0 + 34, 40, '#d6dbe3', 600);
  }
  // 8) büfe tabelaları (256 × 64)
  {
    const Y0 = 448, K = [['BÜFE', '#e5671c'], ['KAFE', '#6b4a32'], ['MAĞAZA', '#1b2c5c'], ['BİLET', '#0b8577']];
    K.forEach(([s, c], k) => {
      x.fillStyle = c; x.fillRect(k * 256, Y0, 256, 64);
      x.fillStyle = 'rgba(255,255,255,0.85)'; x.fillRect(k * 256, Y0 + 58, 256, 3);
      txt(s, k * 256 + 128, Y0 + 32, 40, '#ffffff');
    });
  }
  x.restore();
}

let atlasTex = null;
function atlasTexture() {
  if (atlasTex) return atlasTex;
  const cv = document.createElement('canvas'); cv.width = TW; cv.height = TH;
  const x = cv.getContext('2d');
  drawCrowd(x);
  drawAds(x, '"Arial Narrow", Arial, sans-serif');
  atlasTex = new THREE.CanvasTexture(cv);
  atlasTex.colorSpace = THREE.SRGBColorSpace;
  atlasTex.wrapS = THREE.RepeatWrapping; atlasTex.wrapT = THREE.ClampToEdgeWrapping;
  atlasTex.anisotropy = 4;
  // oyunun başlık yazı tipi (Barlow Condensed) yüklenince yazılı bölgeyi yeniden çiz
  try {
    const base = new URL('../fonts/', import.meta.url).href;
    const faces = [
      new FontFace('VirajTribun', `url(${base}barlow-condensed-latin-700-normal.woff2)`, { weight: '700', unicodeRange: 'U+0000-00FF,U+2000-206F' }),
      new FontFace('VirajTribun', `url(${base}barlow-condensed-latin-ext-700-normal.woff2)`, { weight: '700', unicodeRange: 'U+0100-02AF' }),
      new FontFace('VirajTribun', `url(${base}barlow-condensed-latin-600-normal.woff2)`, { weight: '600', unicodeRange: 'U+0000-00FF,U+2000-206F' }),
      new FontFace('VirajTribun', `url(${base}barlow-condensed-latin-ext-600-normal.woff2)`, { weight: '600', unicodeRange: 'U+0100-02AF' }),
    ];
    Promise.all(faces.map((f) => f.load())).then((fs) => {
      fs.forEach((f) => document.fonts.add(f));
      drawAds(x, 'VirajTribun, "Arial Narrow", Arial, sans-serif'); atlasTex.needsUpdate = true;
    }).catch(() => {});
  } catch (e) { /* yazı tipi yoksa yedek yazı tipiyle kalır */ }
  return atlasTex;
}

// ---------- paylaşılan malzemeler ----------
let mats = null;
function materials() {
  if (mats) return mats;
  mats = {
    tex: new THREE.MeshLambertMaterial({ map: atlasTexture(), vertexColors: true }),
    solid: new THREE.MeshLambertMaterial({ vertexColors: true }),
    glass: new THREE.MeshLambertMaterial({ color: '#a9cfe0', transparent: true, opacity: 0.26, depthWrite: false, side: THREE.DoubleSide }),
  };
  return mats;
}

let standNo = 0;
export function buildGrandstand(len = 120) {
  len = Math.max(60, Math.min(160, len));
  const M = materials();
  const no = standNo++;
  const r = rng(9001 + no * 7919 + Math.round(len * 10));
  const hl = len / 2, xi0 = -hl + SW, xi1 = hl - SW;
  const tx = new Geo(), so = new Geo(), gl = new Geo();

  // renkler
  const C_WALL = col('#c9cbcd'), C_WALL_D = col('#aeb1b5'), C_WALK = col('#a7aaae'), C_STEP = col('#bcbec1'), C_NOSE = col('#e0b625');
  const C_PARA = col('#b4b7bb'), C_PARA_I = col('#8a8e93'), C_CAP = col('#7f8388'), C_TUN = col('#15171b');
  const S_COL = col('#e4e7ea'), S_TRUSS = col('#d9dde1'), S_RAIL = col('#9aa1aa'), S_DARK = col('#2a2e35'), S_LAMP = col('#3a3f47');
  const S_LENS = col('#f4f0e2', 1.15), S_SPK = col('#2f3237'), S_POLE = col('#c9ced4');
  const sideCol = shadeY('#c9cbcd', 0, 11, 0.8, 1);

  // ---- bloklar ve merdivenler ----
  const nB = Math.max(3, Math.round(len / 15));
  const bw = (xi1 - xi0 - (nB - 1) * AW) / nB;
  const blocks = [], aisles = [];
  for (let b = 0; b < nB; b++) {
    const x0 = xi0 + b * (bw + AW);
    blocks.push([x0, x0 + bw]);
    if (b < nB - 1) aisles.push([x0 + bw, x0 + bw + AW]);
  }
  const [cP, cS] = SCHEMES[no % SCHEMES.length];

  // ---- seyirciler: basamak alın yüzü (önden) + basamak yüzü (üstten); giriş tüneli hizası kesik ----
  blocks.forEach(([x0, x1], b) => {
    const shadeB = 0.95 + r() * 0.07;
    const xc = (x0 + x1) / 2, gx0 = xc - VW / 2 - VT, gx1 = xc + VW / 2 + VT;
    so.quad([x1, yRow(0), Z0], [x0, yRow(0), Z0], [x0, yRow(1), Z0], [x1, yRow(1), Z0], C_STEP); // ilk basamak alnı
    for (let i = 0; i < N; i++) {
      const top = i >= N - 5;
      const vr = i < 5 ? (r() < 0.75 ? 0 : 1) : !top ? (r() < 0.5 ? 0 : 1) : (r() < 0.45 ? 1 : 2);
      const s = (top ? cS : cP) * NVAR + vr;
      const u0 = r(), flip = r() < 0.5 ? -1 : 1;
      const U = (xx) => u0 + (flip * (hl - xx)) / ATLAS_M; // ekranda sağ = -X
      // çatı altında arkaya doğru koyulaşan ortam gölgesi + sıra sıra küçük ton farkı
      const t = i / (N - 1), sh = (1 - 0.16 * t) * shadeB * (0.97 + r() * 0.06), shT = sh * 0.93;
      const [fa, fb] = stripV(s, false), [ta, tb] = stripV(s, true);
      const zr = Z0 + (i + 1) * D, ya = yRow(i + 1), yb = yRow(i + 2);
      const segR = i >= V0 - 1 && i <= V0 + VK - 1 ? [[x0, gx0], [gx1, x1]] : [[x0, x1]];
      for (const [a, c] of segR) {
        tx.quad([c, ya, zr], [a, ya, zr], [a, yb, zr], [c, yb, zr], [sh, sh, sh], [[U(c), fa], [U(a), fa], [U(a), fb], [U(c), fb]]);
      }
      const zf = Z0 + i * D, zk = zf + D, yt = yRow(i + 1);
      const segT = i >= V0 && i <= V0 + VK - 1 ? [[x0, gx0], [gx1, x1]] : [[x0, x1]];
      for (const [a, c] of segT) {
        tx.quad([a, yt, zk], [c, yt, zk], [c, yt, zf], [a, yt, zf], [shT, shT, shT], [[U(a), tb], [U(c), tb], [U(c), ta], [U(a), ta]]);
      }
    }
    vomitory(xc, b);
  });

  // giriş tüneli: yanlarda eğimli beton parapet, arkada lento + blok numarası, içeri doğru kararan tünel
  function vomitory(xc, b) {
    const xa = xc - VW / 2, xb = xc + VW / 2, xA = xa - VT, xB = xb + VT;
    const yF = yRow(V0), yT0 = yRow(V0 + 1) + VH, yCeil = yRow(V0 + VK + 1), yT1 = yCeil + VH;
    const deep = (base, k0) => { const c = col(base); return (x, y, z) => { const k = 1 - (1 - k0) * cl01((z - ZG1) / VL); return [c[0] * k, c[1] * k, c[2] * k]; }; };
    so.quad([xa, yF, ZG1 + VL], [xb, yF, ZG1 + VL], [xb, yF, ZGa], [xa, yF, ZGa], deep('#8d9095', 0.2), null, UP);
    for (const [xo, xi, sg] of [[xA, xa, -1], [xB, xb, 1]]) {
      const prof = [[ZGa, yRow(V0 + 1)]];
      for (let j = 0; j < VK; j++) prof.push([ZGa + (j + 1) * D, yRow(V0 + j + 1)], [ZGa + (j + 1) * D, yRow(V0 + j + 2)]);
      prof.push([ZG1 + VT, yCeil], [ZG1 + VT, yT1], [ZG1, yT1], [ZGa, yT0]);
      so.polyX(xo, prof, sg, C_PARA);
      so.polyX(xi, [[ZGa, yF], [ZG1, yF], [ZG1, yT1], [ZGa, yT0]], -sg, C_PARA_I);
      so.quad([xo, yT0, ZGa], [xi, yT0, ZGa], [xi, yT1, ZG1], [xo, yT1, ZG1], C_CAP, null, UP);
      so.quad([xo, yF, ZGa], [xi, yF, ZGa], [xi, yT0, ZGa], [xo, yT0, ZGa], C_PARA, null, FWD);
    }
    so.quad([xA, yT1, ZG1 + VT], [xB, yT1, ZG1 + VT], [xB, yT1, ZG1], [xA, yT1, ZG1], C_CAP, null, UP);
    so.quad([xA, yCeil, ZG1 + VT], [xB, yCeil, ZG1 + VT], [xB, yT1, ZG1 + VT], [xA, yT1, ZG1 + VT], C_PARA, null, BACK);
    so.quad([xb, yCeil, ZG1], [xa, yCeil, ZG1], [xa, yT1, ZG1], [xb, yT1, ZG1], C_PARA_I, null, FWD);
    panel(tx, xc - 0.3, xc + 0.3, yCeil + 0.18, yCeil + 0.78, ZG1 - 0.02, -1, BLOCK(b), [0.95, 0.95, 0.95]);
    const tw = deep('#6d7279', 0.2);
    so.quad([xa, yF, ZG1], [xa, yF, ZG1 + VL], [xa, yCeil, ZG1 + VL], [xa, yCeil, ZG1], tw, null, [1, 0, 0]);
    so.quad([xb, yF, ZG1], [xb, yF, ZG1 + VL], [xb, yCeil, ZG1 + VL], [xb, yCeil, ZG1], tw, null, [-1, 0, 0]);
    so.quad([xa, yCeil, ZG1], [xb, yCeil, ZG1], [xb, yCeil, ZG1 + VL], [xa, yCeil, ZG1 + VL], deep('#5d6168', 0.2), null, DOWN);
    so.quad([xb, yF, ZG1 + VL], [xa, yF, ZG1 + VL], [xa, yCeil, ZG1 + VL], [xb, yCeil, ZG1 + VL], C_TUN, null, FWD);
  }

  // ---- merdivenler: her sıra iki yarım basamak, sarı basamak burnu, ortada tırabzan ----
  for (const [x0, x1] of aisles) {
    for (let i = 0; i <= N; i++) {
      const y0 = yRow(i), zf = Z0 + i * D;
      const steps = i < N ? [[zf, y0, y0 + R / 2], [zf + D / 2, y0 + R / 2, y0 + R]] : [[zf, y0, y0 + R]];
      for (const [z, ya, yb] of steps) {
        const yn = yb - 0.05;
        so.quad([x1, ya, z], [x0, ya, z], [x0, yn, z], [x1, yn, z], C_STEP);
        so.quad([x1, yn, z], [x0, yn, z], [x0, yb, z], [x1, yb, z], C_NOSE);
        if (i < N) { const z2 = z + D / 2; so.quad([x0, yb, z2], [x1, yb, z2], [x1, yb, z], [x0, yb, z], C_STEP); }
      }
      if (i < N) { // blok kenarı ile yarım basamak arasındaki küçük yan yüzler
        const za = zf, zb2 = zf + D / 2, ya = y0 + R / 2, yb = y0 + R;
        so.quad([x0, ya, zb2], [x0, ya, za], [x0, yb, za], [x0, yb, zb2], C_WALL_D, null, [1, 0, 0]);
        so.quad([x1, ya, za], [x1, ya, zb2], [x1, yb, zb2], [x1, yb, za], C_WALL_D, null, [-1, 0, 0]);
      }
    }
    const xm = (x0 + x1) / 2, hR = 0.95;
    const yA = (z) => HP + R / 2 + ((z - Z0) * R) / D; // yarım basamak burun çizgisi
    so.beam([xm, yA(Z0 + 0.2) + hR, Z0 + 0.2], [xm, yA(ZN - 0.2) + hR, ZN - 0.2], 0.06, 0.06, S_RAIL);
    for (let i = 0; i < N; i += 3) {
      const z = Z0 + i * D + D * 0.25, yb = yRow(i) + R / 2;
      so.box(xm - 0.03, xm + 0.03, yb, yA(z) + hR, z - 0.03, z + 0.03, S_RAIL, 'tb');
    }
  }

  // ---- ön podyum: yürüme yolu, LED reklam bandı, cam korkuluk, pankartlar ----
  so.quad([xi0, HP, Z0], [xi1, HP, Z0], [xi1, HP, 0], [xi0, HP, 0], C_WALK);
  const AY0 = 1.25, AY1 = 2.35;
  so.quad([xi1, 0, 0], [xi0, 0, 0], [xi0, AY0, 0], [xi1, AY0, 0], shadeY('#8e9298', 0, AY0, 0.72, 1));
  so.quad([xi1, AY1, 0], [xi0, AY1, 0], [xi0, HP, 0], [xi1, HP, 0], C_WALL);
  {
    const zA = -0.1, uA = (xx) => (hl - xx) / AD_M;
    tx.quad([xi1, AY0, zA], [xi0, AY0, zA], [xi0, AY1, zA], [xi1, AY1, zA], WHITE,
      [[uA(xi1), AD_V[0]], [uA(xi0), AD_V[0]], [uA(xi0), AD_V[1]], [uA(xi1), AD_V[1]]]);
    so.box(xi0, xi1, AY0, AY1, zA, 0, S_DARK, 'fk');
  }
  gl.quad([xi1, HP, 0.12], [xi0, HP, 0.12], [xi0, HP + GH, 0.12], [xi1, HP + GH, 0.12], WHITE);
  so.box(xi0, xi1, HP + GH, HP + GH + 0.06, 0.07, 0.17, S_RAIL, 'b');
  so.box(xi0, xi1, HP, HP + 0.07, 0.09, 0.15, S_DARK, 'b');
  {
    const n = Math.max(2, Math.round((xi1 - xi0) / 2.4));
    for (let k = 0; k <= n; k++) { const xx = xi0 + 0.05 + ((xi1 - xi0 - 0.1) * k) / n; so.box(xx - 0.03, xx + 0.03, HP, HP + GH, 0.09, 0.15, S_RAIL, 'tb'); }
    const nBan = Math.max(2, Math.round(len / 22)), slot = (xi1 - xi0 - 6) / nBan;
    for (let k = 0; k < nBan; k++) {
      const w = 2.6 + r() * 0.8, xc = xi0 + 3 + slot * (k + 0.5) + (r() - 0.5) * slot * 0.4, yt = HP + GH + 0.05;
      panel(tx, xc - w / 2, xc + w / 2, yt - w / 4, yt, 0.03, -1, BANNER[(r() * 4) | 0], [0.93, 0.93, 0.93]);
    }
  }

  // ---- yan duvarlar (basamakların üstüne 1 m taşan eğik üst kenar) ----
  const side = [[0, 0], [0, HP + 1.1], [Z0 - 0.3, HP + 1.1], [ZN, YC + 1.0], [ZB, YC + 1.0], [ZB, 0]];
  for (const sg of [-1, 1]) {
    const xo = sg * hl, xi = sg * (hl - SW);
    so.polyX(xo, side, sg, sideCol);
    so.polyX(xi, [[0, HP], [0, HP + 1.1], [Z0 - 0.3, HP + 1.1], [ZN, YC + 1.0], [ZB, YC + 1.0], [ZB, HP]], -sg, C_WALL_D);
    for (let k = 0; k < side.length - 2; k++) {
      const [za, ya] = side[k], [zb, yb] = side[k + 1];
      const dz = zb - za, dy = yb - ya, l = Math.hypot(dz, dy);
      so.quad([xo, ya, za], [xi, ya, za], [xi, yb, zb], [xo, yb, zb], k === 0 ? sideCol : C_CAP, null, [0, dz / l, -dy / l]);
    }
  }

  // ---- arka gezinti yolu, localar (camlı arka duvar), çıkış kapıları ----
  const yTopB = roofU(ZB), yRoofE = roofU(ZE);
  so.quad([xi0, YC, ZB], [xi1, YC, ZB], [xi1, YC, ZN], [xi0, YC, ZN], C_WALK);
  const glazing = (z, dir, y0, y1, step, skipAt) => {
    const n = Math.max(1, Math.round((xi1 - xi0) / step)), w = (xi1 - xi0) / n;
    const gA = col('#24303a'), gB = col('#566d7e');
    for (let k = 0; k < n; k++) {
      const xa = xi0 + k * w, xb = xa + w, tint = 0.9 + r() * 0.18;
      const g = (x, y) => { const c = mix(gA, gB, cl01((y - y0) / (y1 - y0))); return [c[0] * tint, c[1] * tint, c[2] * tint]; };
      if (dir < 0) so.quad([xb, y0, z], [xa, y0, z], [xa, y1, z], [xb, y1, z], g, null, FWD);
      else so.quad([xa, y0, z], [xb, y0, z], [xb, y1, z], [xa, y1, z], g, null, BACK);
      if (k > 0 && !skipAt(xa)) { // kayıt (dikme)
        const zz = z + dir * 0.02;
        so.quad([xa - 0.04, y0, zz], [xa + 0.04, y0, zz], [xa + 0.04, y1, zz], [xa - 0.04, y1, zz], col('#b9bec4'), null, [0, 0, dir]);
      }
    }
    const zz = z + dir * 0.02; // yatay kayıt
    so.quad([xi0, y0 + 1.0, zz], [xi1, y0 + 1.0, zz], [xi1, y0 + 1.07, zz], [xi0, y0 + 1.07, zz], col('#b9bec4'), null, [0, 0, dir]);
  };
  const nearAisle = (xx) => aisles.some(([a, b]) => Math.abs(xx - (a + b) / 2) < 1.1);
  so.quad([hl, YC, ZB], [-hl, YC, ZB], [-hl, YC + 0.9, ZB], [hl, YC + 0.9, ZB], C_WALL_D, null, FWD);
  glazing(ZB, -1, YC + 0.9, yTopB - 0.3, 2.0, nearAisle);
  so.quad([hl, yTopB - 0.3, ZB], [-hl, yTopB - 0.3, ZB], [-hl, yTopB, ZB], [hl, yTopB, ZB], S_DARK, null, FWD);
  for (const [a, b] of aisles) {
    const xm = (a + b) / 2, zd = ZB - 0.04;
    so.quad([xm + 0.85, YC, zd], [xm - 0.85, YC, zd], [xm - 0.85, YC + 2.3, zd], [xm + 0.85, YC + 2.3, zd], col('#3a4049'), null, FWD);
    so.quad([xm + 0.05, YC, zd - 0.01], [xm - 0.05, YC, zd - 0.01], [xm - 0.05, YC + 2.3, zd - 0.01], [xm + 0.05, YC + 2.3, zd - 0.01], col('#22262c'), null, FWD);
    panel(tx, xm - 0.45, xm + 0.45, YC + 2.4, YC + 2.76, zd - 0.01, -1, EXIT, [1.05, 1.05, 1.05]);
  }

  // ---- arka duvar: yan uçlar, dış cephe ----
  for (const sg of [-1, 1]) {
    const xx = sg * hl;
    so.quad([xx, 0, ZB], [xx, 0, ZE], [xx, yRoofE, ZE], [xx, yTopB, ZB], sideCol, null, [sg, 0, 0]);
  }
  const colX = [xi0 + 0.3, ...aisles.map(([a, b]) => (a + b) / 2), xi1 - 0.3];
  const GF = 3.4;
  {
    // zemin kat: giriş girintileri (cephe bu açıklıklarda kesilir), büfeler
    const opens = [];
    for (let k = 0; k < colX.length - 1; k++) {
      const xa = colX[k] + 0.5, xb = colX[k + 1] - 0.5, xm = (xa + xb) / 2, wB = Math.min(5, xb - xa - 2);
      if (wB < 2) continue;
      const type = k % 3;
      if (type === 0) {
        const x0 = xm - wB / 2, x1 = xm + wB / 2, h = 2.6, zr = ZE - 0.9;
        opens.push([x0, x1, h]);
        so.quad([x0, 0, zr], [x1, 0, zr], [x1, h, zr], [x0, h, zr], col('#1e2227'), null, BACK);
        so.quad([x0, 0, zr], [x0, 0, ZE], [x0, h, ZE], [x0, h, zr], col('#5e636a'), null, [1, 0, 0]);
        so.quad([x1, 0, ZE], [x1, 0, zr], [x1, h, zr], [x1, h, ZE], col('#5e636a'), null, [-1, 0, 0]);
        so.quad([x0, h, zr], [x1, h, zr], [x1, h, ZE], [x0, h, ZE], col('#4a4e55'), null, DOWN);
        for (let q = 1; q < 4; q++) { const tx0 = x0 + (wB * q) / 4; so.box(tx0 - 0.12, tx0 + 0.12, 0, 1.0, zr + 0.1, zr + 0.7, col('#8c939b'), 'b'); } // turnike
        panel(tx, xm - 0.75, xm + 0.75, h + 0.12, h + 0.72, ZE + 0.03, 1, ENTRY);
      } else {
        const x0 = xm - wB / 2, x1 = xm + wB / 2, kk = (k + no) % 4, tint = ['#e5671c', '#6b4a32', '#1b2c5c', '#0b8577'][kk];
        so.quad([x0, 1.05, ZE + 0.02], [x1, 1.05, ZE + 0.02], [x1, 2.35, ZE + 0.02], [x0, 2.35, ZE + 0.02], shadeY('#6b5640', 1.05, 2.35, 0.7, 1.15), null, BACK);
        so.box(x0, x1, 0, 1.05, ZE, ZE + 0.5, shadeY('#d6d0c4', 0, 1.05, 0.75, 1), 'bf');
        const P = [];
        for (let i = 0; i < 8; i++) { const xx = i & 1 ? x1 + 0.2 : x0 - 0.2, zz = i & 4 ? ZE + 1.0 : ZE, yy = (zz > ZE ? 2.45 : 2.72) + (i & 2 ? 0.08 : 0); P.push([xx, yy, zz]); }
        so.hexa(P, col(tint), '');
        panel(tx, xm - 1.2, xm + 1.2, 2.8, 3.35, ZE + 0.03, 1, KIOSK[kk]);
      }
    }
    const gfc = shadeY('#8f9399', 0, GF, 0.72, 1);
    const gfq = (xa, xb, ya, yb) => { if (xb - xa > 0.01) so.quad([xa, ya, ZE], [xb, ya, ZE], [xb, yb, ZE], [xa, yb, ZE], gfc, null, BACK); };
    let xc = -hl;
    for (const [x0, x1, h] of opens) { gfq(xc, x0, 0, GF); gfq(x0, x1, h, GF); xc = x1; }
    gfq(xc, hl, 0, GF);
  }
  so.quad([-hl, GF, ZE], [hl, GF, ZE], [hl, GF + 0.4, ZE], [-hl, GF + 0.4, ZE], col('#676b72'), null, BACK);
  {
    const nP = Math.max(4, Math.round(len / 2.4)), w = len / nP;
    const cA = shadeY('#d3d6d9', GF, YC, 0.86, 1.02), cB = shadeY('#c2c6cb', GF, YC, 0.86, 1.02);
    for (let k = 0; k < nP; k++) {
      const xa = -hl + k * w, xb = xa + w;
      so.quad([xa, GF + 0.4, ZE], [xb, GF + 0.4, ZE], [xb, YC - 0.2, ZE], [xa, YC - 0.2, ZE], k % 2 ? cA : cB, null, BACK);
    }
    const sw = Math.min(20, len * 0.3), sh = sw / 16, yc = (GF + YC) / 2 + 0.2;
    panel(tx, -sw / 2, sw / 2, yc - sh / 2, yc + sh / 2, ZE + 0.03, 1, BACKSIGN);
  }
  so.quad([-hl, YC - 0.2, ZE], [hl, YC - 0.2, ZE], [hl, YC + 0.6, ZE], [-hl, YC + 0.6, ZE], col('#9a9ea4'), null, BACK);
  glazing(ZE, 1, YC + 0.6, yRoofE - 0.45, 2.4, () => false);
  so.quad([-hl, yRoofE - 0.45, ZE], [hl, yRoofE - 0.45, ZE], [hl, yRoofE, ZE], [-hl, yRoofE, ZE], S_DARK, null, BACK);

  // ---- dış merdiven(ler): cepheye paralel, ara sahanlıklı ----
  const stair = (xs, sx) => {
    const zs0 = ZE + 0.6, zs1 = ZE + 2.0, run = 0.45, nS = 16, h = YC / (2 * nS);
    const C_TR = col('#9fa3a8'), C_RI = col('#7d8187'), C_STR = col('#4b5058');
    const flight = (x0, y0) => {
      for (let j = 0; j < nS; j++) {
        const xa = x0 + sx * j * run, xb = xa + sx * run, ya = y0 + j * h, yb = ya + h;
        so.quad([xa, ya, zs0], [xa, ya, zs1], [xa, yb, zs1], [xa, yb, zs0], C_RI, null, [-sx, 0, 0]);
        so.quad([xa, yb, zs0], [xb, yb, zs0], [xb, yb, zs1], [xa, yb, zs1], C_TR, null, UP);
      }
      const xe = x0 + sx * nS * run, ye = y0 + nS * h;
      so.quad([x0, y0, zs0], [xe, ye - 0.3, zs0], [xe, ye - 0.3, zs1], [x0, y0, zs1], C_STR, null, DOWN);
      for (const z of [zs0 - 0.05, zs1 + 0.05]) {
        so.beam([x0 - sx * 0.1, y0 + 0.12, z], [xe, ye + 0.12, z], 0.1, 0.42, C_STR);
        so.beam([x0 + sx * 0.2, y0 + 1.05, z], [xe, ye + 1.05, z], 0.05, 0.05, S_RAIL);
      }
      return xe;
    };
    const land = (xa, xb, y, z0) => {
      const a = Math.min(xa, xb), b = Math.max(xa, xb);
      so.box(a, b, y - 0.25, y, z0, zs1 + 0.05, C_TR);
      for (const z of [zs0 + 0.1, zs1 - 0.1]) so.box(b * (sx > 0 ? 1 : 0) + a * (sx > 0 ? 0 : 1) - sx * 0.2 - 0.09, b * (sx > 0 ? 1 : 0) + a * (sx > 0 ? 0 : 1) - sx * 0.2 + 0.09, 0, y - 0.25, z - 0.09, z + 0.09, C_STR, 'tb');
      so.beam([a, y + 1.05, zs1 + 0.05], [b, y + 1.05, zs1 + 0.05], 0.05, 0.05, S_RAIL);
    };
    const xe1 = flight(xs, 0);
    land(xe1, xe1 + sx * 1.4, YC / 2, zs0 - 0.05);
    const xe2 = flight(xe1 + sx * 1.4, YC / 2);
    land(xe2, xe2 + sx * 1.6, YC, ZE);
    const da = Math.min(xe2, xe2 + sx * 1.6) + 0.3, db = Math.max(xe2, xe2 + sx * 1.6) - 0.3;
    so.quad([da, YC, ZE + 0.03], [db, YC, ZE + 0.03], [db, YC + 2.2, ZE + 0.03], [da, YC + 2.2, ZE + 0.03], col('#3a4049'), null, BACK);
  };
  stair(-hl + 3, 1);
  if (len >= 110) stair(hl - 3, -1);

  // ---- çatı: kolonlar, makaslar, kirişler, levha, ışıklar, hoparlörler ----
  const roof0 = so.nv;
  const yG0 = roofU(ZF) - 0.8; // ön boyuna kirişin alt kotu
  const tc = (xx, z) => [xx, roofU(z) - 0.16, z];
  const yb0 = yG0 + 0.1, yb1 = roofU(ZBC) - 1.25;
  const bc = (xx, z) => [xx, yb0 + ((z - ZF) / (ZBC - ZF)) * (yb1 - yb0), z];
  for (const xx of colX) {
    so.cyl(xx, ZF, HP, yG0, 0.13, S_COL, 8);                                                   // ön kolon
    so.box(xx - 0.22, xx + 0.22, HP, HP + 0.05, ZF - 0.22, ZF + 0.22, S_DARK, 'b');           // taban plakası
    so.box(xx - 0.2, xx + 0.2, 0, roofU(ZBC), ZBC - 0.2, ZBC + 0.2, S_COL, 'tb');              // arka kolon (dışta)
    so.beam(tc(xx, RF + 0.25), tc(xx, ZBC), 0.22, 0.3, S_TRUSS);                               // üst başlık
    so.beam(bc(xx, ZF), bc(xx, ZBC), 0.16, 0.18, S_TRUSS);                                     // alt başlık
    const nW = 6;
    for (let k = 0; k < nW; k++) {
      const za = ZF + ((ZBC - ZF) * k) / nW, zb = ZF + ((ZBC - ZF) * (k + 1)) / nW;
      if (k % 2) so.beam(tc(xx, za), bc(xx, zb), 0.08, 0.08, S_TRUSS); else so.beam(bc(xx, za), tc(xx, zb), 0.08, 0.08, S_TRUSS);
    }
    so.beam(bc(xx, ZBC), tc(xx, ZBC), 0.1, 0.1, S_TRUSS, BACK);
  }
  so.box(xi0, xi1, yG0, roofU(ZF) - 0.1, ZF - 0.18, ZF + 0.18, S_TRUSS);                        // ön boyuna kiriş
  so.box(xi0, xi1, roofU(ZBC) - 0.6, roofU(ZBC) - 0.1, ZBC - 0.15, ZBC + 0.15, S_TRUSS, 'tb');   // arka boyuna kiriş
  for (const z of [3.4, 6.2, 9.0, 11.8, 14.6]) so.beam([xi0, roofU(z) - 0.1, z], [xi1, roofU(z) - 0.1, z], 0.1, 0.2, S_TRUSS); // aşıklar
  for (const [ka, kb] of [[0, 1], [colX.length - 1, colX.length - 2]]) { // uç açıklıklarda çapraz rüzgâr bağları
    const xa = colX[ka], xb = colX[kb];
    so.beam([xa, roofU(ZF) - 0.3, ZF], [xb, roofU(ZBC - 1) - 0.3, ZBC - 1], 0.05, 0.05, S_RAIL);
    so.beam([xb, roofU(ZF) - 0.3, ZF], [xa, roofU(ZBC - 1) - 0.3, ZBC - 1], 0.05, 0.05, S_RAIL);
  }
  // çatı levhası: panel panel iki ton, alt yüz arkaya doğru koyulaşır
  const rx0 = -hl - 0.3, rx1 = hl + 0.3;
  {
    const nP = Math.max(8, Math.round(len / 3)), pW = (rx1 - rx0) / nP;
    const soff = [col('#d7dbdf'), col('#c9ced3')], topc = [col('#a9b0b8'), col('#9da4ac')];
    for (let k = 0; k < nP; k++) {
      const xa = rx0 + k * pW, xb = xa + pW, c = soff[k % 2], cb = [c[0] * 0.74, c[1] * 0.75, c[2] * 0.77];
      so.quad([xa, roofU(RF), RF], [xb, roofU(RF), RF], [xb, roofU(RB), RB], [xa, roofU(RB), RB], [c, c, cb, cb], null, DOWN);
      so.quad([xa, roofU(RB) + RT, RB], [xb, roofU(RB) + RT, RB], [xb, roofU(RF) + RT, RF], [xa, roofU(RF) + RT, RF], topc[k % 2], null, UP);
    }
  }
  so.box(rx0, rx1, roofU(RB) - 0.12, roofU(RB) + RT + 0.06, RB, RB + 0.25, S_DARK);                 // arka oluk
  for (const sg of [-1, 1]) { // yan alınlar
    const xx = sg * (hl + 0.3), xo = sg * (hl + 0.36);
    so.quad([xo, roofU(RF) - 0.3, RF], [xo, roofU(RB) - 0.3, RB], [xo, roofU(RB) + RT + 0.04, RB], [xo, roofU(RF) + RT + 0.04, RF], S_DARK, null, [sg, 0, 0]);
    so.quad([xx, roofU(RF) - 0.3, RF], [xo, roofU(RF) - 0.3, RF], [xo, roofU(RB) - 0.3, RB], [xx, roofU(RB) - 0.3, RB], S_DARK, null, DOWN);
  }
  // ön alın: "VİRAJ GP" yazıları, ortada asılı skor/zaman ekranı, altında projektörler
  const SWD = Math.min(12, Math.max(7, len * 0.1));
  const zFa = RF - 0.18, yb = roofU(RF) - 0.62, yt = roofU(RF) + RT + 0.16;
  {
    const S1 = SWD / 2 + 1, S2 = Math.min(rx1 - 2, S1 + 14);
    const segs = [[rx0, -S2, FASCIA_PLAIN], [-S2, -S1, FASCIA_TXT], [-S1, S1, FASCIA_PLAIN], [S1, S2, FASCIA_TXT], [S2, rx1, FASCIA_PLAIN]];
    for (const [xa, xb, rc] of segs) if (xb - xa > 0.05) panel(tx, xa, xb, yb, yt, zFa, -1, rc);
    so.box(rx0, rx1, yb, yt, zFa, RF, S_DARK, 'f');
    // skor ekranı
    const yS1 = yb - 0.02, yS0 = yS1 - SWD / 4;
    so.box(-SWD / 2 - 0.15, SWD / 2 + 0.15, yS0 - 0.15, yS1 + 0.02, RF - 0.55, RF - 0.2, S_DARK);
    panel(tx, -SWD / 2, SWD / 2, yS0, yS1 - 0.03, RF - 0.56, -1, SCREEN, [1.55, 1.55, 1.55]);
    // projektörler (ekranın arkasında kalanlar atlanır)
    const nL = Math.max(6, Math.round(len / 7));
    for (let k = 0; k < nL; k++) {
      const xx = rx0 + 1.2 + ((rx1 - rx0 - 2.4) * (k + 0.5)) / nL;
      if (Math.abs(xx) < SWD / 2 + 0.6) continue;
      so.box(xx - 0.3, xx + 0.3, yb - 0.3, yb, RF - 0.1, RF + 0.35, S_LAMP, 'tb');
      so.quad([xx - 0.27, yb - 0.3, RF + 0.32], [xx + 0.27, yb - 0.3, RF + 0.32], [xx + 0.27, yb - 0.3, RF - 0.07], [xx - 0.27, yb - 0.3, RF - 0.07], S_LENS, null, DOWN);
    }
  }
  { // çatı altı ışık sırası
    const nU = Math.max(6, Math.round(len / 6)), zl = 8.0, y = roofU(zl) - 0.02;
    for (let k = 0; k < nU; k++) {
      const xx = xi0 + 1 + ((xi1 - xi0 - 2) * (k + 0.5)) / nU;
      so.box(xx - 0.6, xx + 0.6, y - 0.12, y, zl - 0.13, zl + 0.13, S_LAMP, 'tb');
      so.quad([xx - 0.57, y - 0.12, zl + 0.1], [xx + 0.57, y - 0.12, zl + 0.1], [xx + 0.57, y - 0.12, zl - 0.1], [xx - 0.57, y - 0.12, zl - 0.1], S_LENS, null, DOWN);
    }
  }
  { // hoparlörler: ön kirişe asılı, seyirciye doğru aşağı eğik
    const a = 0.35, ca = Math.cos(a), sa = Math.sin(a), hx = 0.28, hy = 0.45, hz = 0.25;
    for (let k = 0; k < colX.length - 1; k++) {
      const xm = (colX[k] + colX[k + 1]) / 2;
      if (Math.abs(xm) < SWD / 2 + 0.6) continue;
      so.box(xm - 0.03, xm + 0.03, yG0 - 0.3, yG0, ZF - 0.03, ZF + 0.03, S_DARK, 'tb');
      const cy = yG0 - 0.3 - hy, P = [];
      for (let i = 0; i < 8; i++) {
        const lx = (i & 1 ? 1 : -1) * hx, ly = (i & 2 ? 1 : -1) * hy, lz = (i & 4 ? 1 : -1) * hz;
        P.push([xm + lx, cy + ly * ca - lz * sa, ZF + ly * sa + lz * ca]);
      }
      so.hexa(P, S_SPK);
    }
  }
  so.liftDown(roof0);
  // çatı üstü: iklimlendirme kutuları ve bayrak direkleri
  for (const f of [-0.55, 0.15, 0.62]) {
    const xx = f * hl, z = RB - 2.6, y = roofU(z + 0.8) + RT;
    so.box(xx - 0.9, xx + 0.9, y - 0.1, y + 0.95, z - 0.6, z + 0.6, col('#b4b9bf'), 'b');
  }
  {
    const nF = Math.max(2, Math.round(len / 25)), fz = [0, 0.1, -0.06, 0.08];
    for (let k = 0; k < nF; k++) {
      const px = -hl + ((k + 0.5) * len) / nF + 0.75, pz = RF + 0.5, y0 = roofU(pz) + RT;
      so.box(px - 0.04, px + 0.04, y0, y0 + 3.0, pz - 0.04, pz + 0.04, S_POLE, 'b');
      const [u0, u1, v0, v1] = FLAG[(k + no) % 4], fb = y0 + 1.95, ft = y0 + 2.95;
      for (let s = 0; s < 3; s++) {
        const xa = px - 0.5 * s, xb = px - 0.5 * (s + 1), za = pz + fz[s], zb = pz + fz[s + 1];
        const ua = u0 + ((u1 - u0) * s) / 3, ub = u0 + ((u1 - u0) * (s + 1)) / 3, sh = 0.9 + 0.1 * (s % 2);
        tx.quad([xa, fb, za], [xb, fb, zb], [xb, ft, zb], [xa, ft, za], [sh, sh, sh], [[ua, v0], [ub, v0], [ub, v1], [ua, v1]], FWD);
        tx.quad([xb, fb, zb], [xa, fb, za], [xa, ft, za], [xb, ft, zb], [sh, sh, sh], [[ub, v0], [ua, v0], [ua, v1], [ub, v1]], BACK);
      }
    }
  }

  // ---- ağları oluştur (3 çizim çağrısı) ----
  const grp = new THREE.Group();
  grp.name = 'tribun';
  for (const [g, m, noShadow] of [[tx, M.tex, false], [so, M.solid, false], [gl, M.glass, true]]) {
    if (!g.i.length) continue;
    const mesh = new THREE.Mesh(g.build(), m);
    mesh.matrixAutoUpdate = false;
    if (noShadow) mesh.userData.noShadow = true; // saydam cam gölge düşürmez
    grp.add(mesh);
  }
  return grp;
}

export async function preview({ q }) { return buildGrandstand(+(q.get('len') || 80)); }
