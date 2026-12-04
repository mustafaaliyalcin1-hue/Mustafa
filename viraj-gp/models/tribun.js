// Viraj GP · MODEL: seyirci tribünü
// SÖZLEŞME (değiştirme): orijin tribünün ön alt kenarının ortası (y=0).
//  Yerel +X pist boyunca (uzunluk len), yerel +Z pistten UZAĞA (tribün bu yöne yükselir), pist -Z tarafında.
//  buildGrandstand(len) → THREE.Group. len 60–160 m. Derinlik ~14–18 m, yükseklik ~10–15 m.
//  Seyirciler doku ile (kanvasla üretilir); tek tek model YOK (performans). Tribün başına ≤ 12 çizim çağrısı,
//  len=160 için ≤ 15000 üçgen. Dokular ve malzemeler modül içinde bir kez üretilir, bütün tribünler paylaşır.
//
// Kesit (pistten uzağa, z): 0 ön podyum yüzü (reklam bandı) · 0.12 cam korkuluk · 0–1.8 ön yürüme yolu ·
//  1.8–14.6 on altı basamaklı oturma sırası · 14.6–16.4 arka gezinti yolu · 16.4 arka duvar · dışta çelik kolonlar.
//  Çatı: öndeki ince çelik kolonlar + arka kolonlar üstünde, öne doğru hafifçe yükselen kanopi.
import * as THREE from 'three';

// ---------- ölçüler (m) ----------
const HP = 2.6;            // ön yürüme yolu (podyum) yüksekliği
const Z0 = 1.8;            // ilk basamağın başladığı derinlik
const N = 16;              // oturma sırası sayısı
const D = 0.8;             // basamak derinliği
const R = 0.44;            // basamak yüksekliği
const ZN = Z0 + N * D;     // son sıranın arkası
const YC = HP + (N + 1) * R; // arka gezinti yolunun yüksekliği
const ZB = ZN + 1.8;       // arka duvar iç yüzü
const WT = 0.3;            // arka duvar kalınlığı
const SW = 0.35;           // yan duvar kalınlığı
const AW = 1.3;            // merdiven (koridor) genişliği
const GH = 1.05;           // cam korkuluk yüksekliği
const ZF = 0.9;            // ön kolonların derinliği
const RF = -0.45, RB = ZB + WT + 0.65; // çatı ön / arka kenarı (z)
const roofU = (z) => 14.3 + ((z - RF) * (13.5 - 14.3)) / (RB - RF); // çatı alt yüzü: öne doğru hafif yükselir
const RT = 0.22;           // çatı kalınlığı
const ATLAS_M = 16;        // seyirci dokusunun yatay bir turu = 16 m = 32 koltuk
const AD_M = 17.6;         // reklam bandı dokusunun bir turu (1.1 m yükseklikte kare piksel)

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

// Tek malzemeye ait bütün parçaları tek geometride toplayan yapıcı (çizim çağrısı = malzeme sayısı)
class Geo {
  constructor() { this.p = []; this.n = []; this.c = []; this.t = []; this.i = []; }
  // a,b,c,d: önden bakınca saat yönü tersine. face verilirse normal ona göre çevrilir.
  quad(a, b, c, d, cl, uv, face) {
    let ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2];
    let vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
    let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
    if (face && nx * face[0] + ny * face[1] + nz * face[2] < 0) {
      [b, d] = [d, b]; if (uv) uv = [uv[0], uv[3], uv[2], uv[1]];
      if (Array.isArray(cl[0])) cl = [cl[0], cl[3], cl[2], cl[1]];
      nx = -nx; ny = -ny; nz = -nz;
    }
    const l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l;
    const base = this.p.length / 3, vs = [a, b, c, d];
    for (let k = 0; k < 4; k++) {
      this.p.push(vs[k][0], vs[k][1], vs[k][2]); this.n.push(nx, ny, nz);
      const cc = Array.isArray(cl[0]) ? cl[k] : cl; this.c.push(cc[0], cc[1], cc[2]);
      if (uv) this.t.push(uv[k][0], uv[k][1]); else this.t.push(0, 0);
    }
    this.i.push(base, base + 1, base + 2, base, base + 2, base + 3);
  }
  // eksene hizalı kutu; skip: atlanacak yüzler ('f' -Z, 'k' +Z, 't' üst, 'b' alt, 'l' -X, 'r' +X)
  box(x0, x1, y0, y1, z0, z1, cl, skip = '') {
    if (!skip.includes('f')) this.quad([x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0], cl);
    if (!skip.includes('k')) this.quad([x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], cl);
    if (!skip.includes('t')) this.quad([x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0], cl);
    if (!skip.includes('b')) this.quad([x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1], cl);
    if (!skip.includes('r')) this.quad([x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1], cl);
    if (!skip.includes('l')) this.quad([x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0], cl);
  }
  // iki nokta arasında dikdörtgen kesitli kiriş (uçlar kapalı değil)
  beam(p0, p1, w, h, cl, up = [0, 1, 0]) {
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
    const base = this.p.length / 3;
    for (let k = 0; k <= seg; k++) {
      const a = (k / seg) * Math.PI * 2, cx = Math.cos(a), sz = Math.sin(a);
      for (const y of [y0, y1]) { this.p.push(x + cx * r, y, z + sz * r); this.n.push(cx, 0, sz); this.c.push(...cl); this.t.push(0, 0); }
    }
    for (let k = 0; k < seg; k++) { const a = base + k * 2; this.i.push(a, a + 1, a + 3, a, a + 3, a + 2); }
  }
  // düz çokgen (yz düzleminde, x sabit); nx: normalin x yönü (+1/-1)
  polyX(x, pts, nx, cl) {
    const tris = THREE.ShapeUtils.triangulateShape(pts.map(([z, y]) => new THREE.Vector2(z, y)), []);
    const base = this.p.length / 3;
    for (const [z, y] of pts) { this.p.push(x, y, z); this.n.push(nx, 0, 0); this.c.push(...cl); this.t.push(0, 0); }
    for (const [a, b, c] of tris) {
      // üçgenin yönünü normale göre ayarla
      const [za, ya] = pts[a], [zb, yb] = pts[b], [zc, yc] = pts[c];
      const cross = (zb - za) * (yc - ya) - (yb - ya) * (zc - za); // yz düzleminde; +: normal -X
      if ((cross > 0) === (nx < 0)) this.i.push(base + a, base + b, base + c); else this.i.push(base + a, base + c, base + b);
    }
  }
  // aşağı bakan yüzler (çatı altı, kiriş altları) yarıküre ışığının toprak rengini tam almasın diye
  // normalleri öne (piste, -Z) doğru yatırılır: tribünden ve pistten yansıyan ışığın ucuz taklidi
  liftDown() {
    for (let k = 0; k < this.n.length; k += 3) {
      if (this.n[k + 1] > -0.3) continue;
      const nx = this.n[k] * 0.3, ny = -0.25, nz = this.n[k + 2] - 1, l = Math.hypot(nx, ny, nz);
      this.n[k] = nx / l; this.n[k + 1] = ny / l; this.n[k + 2] = nz / l;
    }
    return this;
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

// ---------- seyirci dokusu (paylaşılan atlas) ----------
// 1024×512: üst yarı 8 "önden görünüş" şeridi (basamak alın yüzleri: baş + tişört), alt yarı aynı 8 sıranın
// "üstten görünüş" şeridi (basamak yüzleri: koltuk + omuz + baş). Bir şerit = 32 koltuk = 16 m, kenarları dikişsiz.
const CV = 8, CELL = 32, AW_PX = 1024, AH_PX = 512;
let atlas = null;
function crowdAtlas() {
  if (atlas) return atlas;
  const cv = document.createElement('canvas'); cv.width = AW_PX; cv.height = AH_PX;
  const x = cv.getContext('2d');
  const r = rng(20260);
  const pick = (a) => a[(r() * a.length) | 0];
  const SKIN = ['#f3cfae', '#e8b892', '#d9a179', '#c48760', '#a5694a', '#7d4b33', '#f6dcc4', '#dcae88'];
  const HAIR = ['#1b1512', '#2b1e16', '#3d2a1d', '#5a3d27', '#7a5532', '#a8814f', '#d3b57a', '#8e8a86', '#d8d3cb', '#151515'];
  const SHIRT = ['#f4f4f2', '#f4f4f2', '#f4f4f2', '#e9e6df', '#dfe6ee', '#1d1f24', '#262a33', '#d62a2a', '#c21f3a', '#1f5fc4', '#173a7a', '#2f8fd8', '#ffd23f',
    '#f2a81d', '#ff7a1a', '#2ba35a', '#0f7f6e', '#7a8794', '#a9b4bf', '#e65c9c', '#7a4bb3', '#9cc93b', '#53c2d6', '#8b2c2c'];
  const TEAM = ['#ff7a1a', '#d62a2a', '#13a89e', '#1b2e6e', '#ffd23f', '#e8e8e8', '#2b6fd6'];
  const PANTS = ['#2e3f5c', '#3b5478', '#23262c', '#4a4a4a', '#b9a57d', '#6b6f59', '#2a3550'];
  const SEAT = '#557aa8', SEAT_D = '#3d5e88';
  const rr = (x0, y0, w, h, rad) => { x.beginPath(); x.roundRect(x0, y0, w, h, rad); x.fill(); };
  const ell = (cx, cy, rx, ry, a0 = 0, a1 = Math.PI * 2) => { x.beginPath(); x.ellipse(cx, cy, rx, ry, 0, a0, a1); x.fill(); };

  const front = (p, cx, y0) => { // önden: hücre üstü = başlar, altı = gövde
    x.fillStyle = SEAT; rr(cx - 13, y0 + 14, 26, 20, 4);
    x.fillStyle = 'rgba(255,255,255,0.16)'; x.fillRect(cx - 12, y0 + 15, 24, 2);
    if (!p.occ) return;
    const k = p.sc, sw = 26 * k, top = y0 + 15.5 + p.dy;
    if (p.arms) { // kollar havada
      x.fillStyle = p.shirt; x.fillRect(cx - sw / 2, top - 9, 4, 12); x.fillRect(cx + sw / 2 - 4, top - 9, 4, 12);
      x.fillStyle = p.skin; x.fillRect(cx - sw / 2, top - 13, 4, 4); x.fillRect(cx + sw / 2 - 4, top - 13, 4, 4);
    }
    x.fillStyle = p.shirt; rr(cx - sw / 2, top, sw, y0 + CELL - top + 3, 7 * k);
    if (p.stripe) { x.fillStyle = p.stripe; x.fillRect(cx - sw / 2, top + 6, sw, 3); }
    x.fillStyle = 'rgba(0,0,0,0.18)'; x.fillRect(cx - sw / 2, y0 + 27, sw, 5);
    x.fillStyle = 'rgba(255,255,255,0.14)'; x.fillRect(cx - sw / 2 + 4, top + 1, sw - 8, 2);
    x.fillStyle = p.skin; x.fillRect(cx - 2.5, top - 3, 5, 4);
    const hy = top - 7.5 * k, rx = 6 * k, ry = 7 * k;
    ell(cx, hy, rx, ry);
    if (p.cap) {
      x.fillStyle = p.cap; ell(cx, hy - 1, rx + 0.6, ry * 0.85, Math.PI, Math.PI * 2); x.fillRect(cx - rx - 1, hy - 1.5, rx * 2 + 2, 2);
    } else if (!p.bald) {
      x.fillStyle = p.hair; ell(cx, hy - 1.4, rx + 0.4, ry * 0.8, Math.PI, Math.PI * 2);
      if (p.long) { x.fillRect(cx - rx - 0.5, hy - 1.5, 3, 10); x.fillRect(cx + rx - 2.5, hy - 1.5, 3, 10); }
    }
    x.fillStyle = 'rgba(255,255,255,0.18)'; ell(cx - 1.8, hy - 2.8, 2, 1.5);
  };
  const above = (p, cx, y0) => { // üstten: hücre üstü = basamağın arka kenarı, altı = ön kenarı
    x.fillStyle = SEAT_D; x.fillRect(cx - 12, y0 + 2, 24, 5);
    x.fillStyle = SEAT; rr(cx - 11, y0 + 7, 22, 12, 3);
    if (!p.occ) return;
    const k = p.sc;
    x.fillStyle = p.pants; x.fillRect(cx - 8 * k, y0 + 14, 7 * k, 15); x.fillRect(cx + 1 * k, y0 + 14, 7 * k, 15);
    x.fillStyle = '#1e1e22'; x.fillRect(cx - 8 * k, y0 + 28, 7 * k, 3); x.fillRect(cx + 1 * k, y0 + 28, 7 * k, 3);
    x.fillStyle = p.shirt; ell(cx, y0 + 11, 11.5 * k, 6.5 * k);
    x.fillStyle = 'rgba(0,0,0,0.15)'; ell(cx, y0 + 14, 9 * k, 3 * k);
    x.fillStyle = p.cap || (p.bald ? p.skin : p.hair); ell(cx, y0 + 9, 4.8 * k, 4.8 * k);
  };

  for (let v = 0; v < CV; v++) {
    const fy = v * CELL, ty = AH_PX / 2 + v * CELL;
    x.fillStyle = '#2a2e36'; x.fillRect(0, fy, AW_PX, CELL);
    x.fillStyle = '#5a5f67'; x.fillRect(0, ty, AW_PX, CELL);
    const dens = 0.86 + r() * 0.12;
    let team = null, left = 0;
    const seats = [];
    for (let s = 0; s < AW_PX / CELL; s++) {
      if (left <= 0 && r() < 0.08) { team = pick(TEAM); left = 3 + ((r() * 6) | 0); }
      const shirt = left-- > 0 ? team : pick(SHIRT);
      seats.push({
        occ: r() < dens, cx: s * CELL + 16 + (r() - 0.5) * 4, sc: 0.88 + r() * 0.22, dy: (r() - 0.5) * 2.5,
        skin: pick(SKIN), hair: pick(HAIR), long: r() < 0.3, bald: r() < 0.06, cap: r() < 0.15 ? pick(SHIRT) : null,
        shirt, stripe: r() < 0.12 ? pick(SHIRT) : null, pants: pick(PANTS), arms: r() < 0.05,
      });
    }
    for (const [y0, fn] of [[fy, front], [ty, above]]) {
      x.save(); x.beginPath(); x.rect(0, y0, AW_PX, CELL); x.clip();
      for (const off of [-AW_PX, 0, AW_PX]) for (const p of seats) fn(p, p.cx + off, y0);
      x.restore();
    }
  }
  atlas = new THREE.CanvasTexture(cv);
  atlas.colorSpace = THREE.SRGBColorSpace;
  atlas.wrapS = THREE.RepeatWrapping; atlas.wrapT = THREE.ClampToEdgeWrapping;
  atlas.anisotropy = 4;
  return atlas;
}
// şerit v aralığı (yarım piksel içeriden, komşu şerit sızmasın)
const stripV = (v, top) => {
  const y0 = (top ? AH_PX / 2 : 0) + v * CELL;
  return [1 - (y0 + CELL - 0.5) / AH_PX, 1 - (y0 + 0.5) / AH_PX]; // [alt, üst]
};

// ---------- reklam bandı + çatı alnı dokusu (paylaşılan) ----------
// 1024×128: üst 64 piksel podyum bandı (4 pano: renk blokları + "VİRAJ GP"), alt 64 piksel çatı alnı
// (sol yarı düz koyu bant, sağ yarı ortalanmış "VİRAJ GP" yazısı).
let adCv = null, adTex = null;
function drawAd(font) {
  const x = adCv.getContext('2d'), W = 1024;
  x.clearRect(0, 0, W, 128);
  const txt = (s, cx, cy, size, fill) => {
    x.fillStyle = fill; x.font = `700 ${size}px ${font}`; x.textAlign = 'center'; x.textBaseline = 'middle';
    x.fillText(s, cx, cy);
  };
  // podyum bandı: 4 pano × 256 px
  const pw = 256;
  // 1: lacivert, beyaz yazı, kırmızı şerit
  x.fillStyle = '#13235b'; x.fillRect(0, 0, pw, 64);
  x.fillStyle = '#ff3d2e'; x.fillRect(0, 54, pw, 6);
  txt('VİRAJ GP', pw / 2, 29, 40, '#ffffff');
  // 2: kırmızı blok, beyaz oklar
  x.fillStyle = '#e8322a'; x.fillRect(pw, 0, pw, 64);
  x.fillStyle = 'rgba(255,255,255,0.92)';
  for (let k = 0; k < 6; k++) {
    const ox = pw + 26 + k * 36; x.beginPath(); x.moveTo(ox, 10); x.lineTo(ox + 14, 10); x.lineTo(ox + 30, 32); x.lineTo(ox + 14, 54); x.lineTo(ox, 54); x.lineTo(ox + 16, 32); x.closePath(); x.fill();
  }
  // 3: beyaz, lacivert yazı
  x.fillStyle = '#f1f3f7'; x.fillRect(pw * 2, 0, pw, 64);
  x.fillStyle = '#13235b'; x.fillRect(pw * 2, 0, 10, 64); x.fillRect(pw * 3 - 10, 0, 10, 64);
  txt('VİRAJ GP', pw * 2.5, 31, 40, '#13235b');
  // 4: koyu blok, damalı bayrak + sarı şerit
  x.fillStyle = '#1d1f24'; x.fillRect(pw * 3, 0, pw, 64);
  for (let i = 0; i < 12; i++) for (let j = 0; j < 4; j++) if ((i + j) % 2) { x.fillStyle = '#f1f3f7'; x.fillRect(pw * 3 + 20 + i * 9, 14 + j * 9, 9, 9); }
  x.fillStyle = '#ffd23f'; x.fillRect(pw * 3 + 140, 14, 96, 8); x.fillRect(pw * 3 + 140, 30, 72, 8); x.fillRect(pw * 3 + 140, 46, 48, 4);
  // pano araları (ince koyu çerçeve)
  x.fillStyle = '#0d0f13'; for (let k = 0; k <= 4; k++) x.fillRect(k * pw - 2, 0, 4, 64);
  x.fillStyle = 'rgba(0,0,0,0.35)'; x.fillRect(0, 60, W, 4);
  // çatı alnı: koyu bant, altta açık renk pervaz + ince kırmızı çizgi
  x.fillStyle = '#262a31'; x.fillRect(0, 64, W, 64);
  x.fillStyle = '#3a3f48'; x.fillRect(0, 66, W, 3);
  x.fillStyle = '#ff3d2e'; x.fillRect(0, 115, W, 3);
  x.fillStyle = '#d4d8dd'; x.fillRect(0, 120, W, 8);
  txt('VİRAJ GP', W * 0.75, 92, 42, '#f4f5f7');
}
function adTexture() {
  if (adTex) return adTex;
  adCv = document.createElement('canvas'); adCv.width = 1024; adCv.height = 128;
  drawAd('"Arial Narrow", Arial, sans-serif');
  adTex = new THREE.CanvasTexture(adCv);
  adTex.colorSpace = THREE.SRGBColorSpace; adTex.wrapS = THREE.RepeatWrapping; adTex.anisotropy = 4;
  // oyunun başlık yazı tipi (Barlow Condensed) yüklenince yeniden çiz
  try {
    const base = new URL('../fonts/', import.meta.url).href;
    const faces = [
      new FontFace('VirajTribun', `url(${base}barlow-condensed-latin-700-normal.woff2)`, { weight: '700', unicodeRange: 'U+0000-00FF,U+2000-206F' }),
      new FontFace('VirajTribun', `url(${base}barlow-condensed-latin-ext-700-normal.woff2)`, { weight: '700', unicodeRange: 'U+0100-02AF' }),
    ];
    Promise.all(faces.map((f) => f.load())).then((fs) => {
      fs.forEach((f) => document.fonts.add(f));
      drawAd('VirajTribun, "Arial Narrow", Arial, sans-serif'); adTex.needsUpdate = true;
    }).catch(() => {});
  } catch (e) { /* yazı tipi yoksa yedek yazı tipiyle kalır */ }
  return adTex;
}
const AD_V = [1 - 59 / 128, 1 - 1 / 128];      // podyum bandı v aralığı
const FASCIA_V = [1 - 127.5 / 128, 1 - 64.5 / 128]; // çatı alnı v aralığı

// ---------- paylaşılan malzemeler ----------
let mats = null;
function materials() {
  if (mats) return mats;
  mats = {
    crowd: new THREE.MeshLambertMaterial({ map: crowdAtlas(), vertexColors: true }),
    concrete: new THREE.MeshLambertMaterial({ vertexColors: true }),
    steel: new THREE.MeshLambertMaterial({ vertexColors: true }),
    ad: new THREE.MeshLambertMaterial({ map: adTexture(), vertexColors: true }),
    glass: new THREE.MeshLambertMaterial({ color: '#a9cfe0', transparent: true, opacity: 0.26, depthWrite: false, side: THREE.DoubleSide }),
  };
  return mats;
}

let standNo = 0;
export function buildGrandstand(len = 120) {
  len = Math.max(60, Math.min(160, len));
  const M = materials();
  const r = rng(9001 + standNo++ * 7919 + Math.round(len * 10));
  const hl = len / 2, xi0 = -hl + SW, xi1 = hl - SW;
  const crowd = new Geo(), conc = new Geo(), steel = new Geo(), ad = new Geo(), glass = new Geo();

  // renkler
  const C_WALL = col('#c3c6c9'), C_WALL_D = col('#a9adb2'), C_PLINTH = col('#8e9298'), C_WALK = col('#b0b3b7');
  const C_STEP = col('#b8bbbe'), C_NOSE = col('#e2b923'), C_DOOR = col('#30343b'), C_LOUV = col('#4a5058');
  const S_WHITE = col('#e7eaee'), S_RAIL = col('#9aa1aa'), S_DARK = col('#2a2e35'), S_ROOF = col('#b7bdc4'), S_SOFFIT = col('#eceff2');
  const S_LAMP = col('#3a3f47');

  // ---- bloklar ve merdivenler ----
  const nB = Math.max(3, Math.round(len / 15));
  const bw = (xi1 - xi0 - (nB - 1) * AW) / nB;
  const blocks = [], aisles = [];
  for (let b = 0; b < nB; b++) {
    const x0 = xi0 + b * (bw + AW);
    blocks.push([x0, x0 + bw]);
    if (b < nB - 1) aisles.push([x0 + bw, x0 + bw + AW]);
  }
  const yRow = (i) => HP + i * R; // i. basamağın alt kotu

  // ---- seyirciler: basamak alın yüzü (önden) + basamak yüzü (üstten) ----
  for (const [x0, x1] of blocks) {
    const shadeB = 0.94 + r() * 0.08;
    // ilk basamak alnı: beton
    conc.quad([x1, yRow(0), Z0], [x0, yRow(0), Z0], [x0, yRow(1), Z0], [x1, yRow(1), Z0], C_STEP);
    for (let i = 0; i < N; i++) {
      const v = (r() * CV) | 0, u0 = r(), flip = r() < 0.5 ? -1 : 1;
      const U = (xx) => u0 + (flip * (hl - xx)) / ATLAS_M; // ekranda sağ = -X
      // çatı altında arkaya doğru koyulaşan gölge (sabit ortam kapatma)
      const t = i / (N - 1), sh = (1 - 0.24 * t) * shadeB, shT = sh * 0.92;
      const [fa, fb] = stripV(v, false), [ta, tb] = stripV(v, true);
      // alın yüzü: i. sıranın seyircileri (i+1. basamağın dik yüzü)
      const zr = Z0 + (i + 1) * D, ya = yRow(i + 1), yb = yRow(i + 2);
      crowd.quad([x1, ya, zr], [x0, ya, zr], [x0, yb, zr], [x1, yb, zr], [sh, sh, sh],
        [[U(x1), fa], [U(x0), fa], [U(x0), fb], [U(x1), fb]]);
      // basamak yüzü (üstten görünüş)
      const zf = Z0 + i * D, zk = zf + D, yt = yRow(i + 1);
      crowd.quad([x0, yt, zk], [x1, yt, zk], [x1, yt, zf], [x0, yt, zf], [shT, shT, shT],
        [[U(x0), tb], [U(x1), tb], [U(x1), ta], [U(x0), ta]]);
    }
  }

  // ---- merdivenler: her sıra iki yarım basamak, sarı basamak burnu ----
  for (const [x0, x1] of aisles) {
    for (let i = 0; i <= N; i++) {
      const y0 = yRow(i), zf = Z0 + i * D;
      const steps = i < N ? [[zf, y0, y0 + R / 2], [zf + D / 2, y0 + R / 2, y0 + R]] : [[zf, y0, y0 + R]];
      steps.forEach(([z, ya, yb], k) => {
        const yn = yb - 0.05;
        conc.quad([x1, ya, z], [x0, ya, z], [x0, yn, z], [x1, yn, z], C_STEP);
        conc.quad([x1, yn, z], [x0, yn, z], [x0, yb, z], [x1, yb, z], C_NOSE);
        if (i < N) { const z2 = z + D / 2; conc.quad([x0, yb, z2], [x1, yb, z2], [x1, yb, z], [x0, yb, z], C_STEP); }
      });
      if (i < N) { // blok kenarı ile yarım basamak arasındaki küçük yan yüzler
        const za = zf, zb2 = zf + D / 2, ya = y0 + R / 2, yb = y0 + R;
        conc.quad([x0, ya, zb2], [x0, ya, za], [x0, yb, za], [x0, yb, zb2], C_WALL_D, null, [1, 0, 0]);
        conc.quad([x1, ya, za], [x1, ya, zb2], [x1, yb, zb2], [x1, yb, za], C_WALL_D, null, [-1, 0, 0]);
      }
    }
    // orta tırabzan: eğimli boru + direkler
    const xm = (x0 + x1) / 2, hR = 0.95;
    const yA = (z) => HP + R / 2 + ((z - Z0) * R) / D; // yarım basamak burun çizgisi
    steel.beam([xm, yA(Z0 + 0.2) + hR, Z0 + 0.2], [xm, yA(ZN - 0.2) + hR, ZN - 0.2], 0.06, 0.06, S_RAIL);
    for (let i = 0; i < N; i += 3) {
      const z = Z0 + i * D + D * 0.25, yb = yRow(i) + R / 2;
      steel.box(xm - 0.03, xm + 0.03, yb, yA(z) + hR, z - 0.03, z + 0.03, S_RAIL, 'tb');
    }
  }

  // ---- arka gezinti yolu, çıkış kapıları ----
  conc.quad([xi0, YC, ZB], [xi1, YC, ZB], [xi1, YC, ZN], [xi0, YC, ZN], C_WALK);
  const yTopB = roofU(ZB);
  for (const [x0, x1] of aisles) {
    const xm = (x0 + x1) / 2, w = 1.0, zd = ZB - 0.05;
    conc.quad([xm + w, YC, zd], [xm - w, YC, zd], [xm - w, YC + 2.4, zd], [xm + w, YC + 2.4, zd], C_DOOR);
  }

  // ---- ön podyum: yürüme yolu, reklam bandı, cam korkuluk ----
  conc.quad([xi0, HP, Z0], [xi1, HP, Z0], [xi1, HP, 0], [xi0, HP, 0], C_WALK);
  const AY0 = 1.25, AY1 = 2.35;
  conc.quad([xi1, 0, 0], [xi0, 0, 0], [xi0, AY0, 0], [xi1, AY0, 0], C_PLINTH);
  conc.quad([xi1, AY1, 0], [xi0, AY1, 0], [xi0, HP, 0], [xi1, HP, 0], C_WALL);
  { // reklam bandı: öne 10 cm taşan pano
    const zA = -0.1, uA = (xx) => (hl - xx) / AD_M;
    ad.quad([xi1, AY0, zA], [xi0, AY0, zA], [xi0, AY1, zA], [xi1, AY1, zA], [1, 1, 1],
      [[uA(xi1), AD_V[0]], [uA(xi0), AD_V[0]], [uA(xi0), AD_V[1]], [uA(xi1), AD_V[1]]]);
    steel.box(xi0, xi1, AY0, AY1, zA, 0, S_DARK, 'fk');
  }
  glass.quad([xi1, HP, 0.12], [xi0, HP, 0.12], [xi0, HP + GH, 0.12], [xi1, HP + GH, 0.12], [1, 1, 1]);
  steel.box(xi0, xi1, HP + GH, HP + GH + 0.06, 0.08, 0.17, S_RAIL, 'b');
  {
    const n = Math.max(2, Math.round((xi1 - xi0) / 3));
    for (let k = 0; k <= n; k++) { const xx = xi0 + 0.05 + ((xi1 - xi0 - 0.1) * k) / n; steel.box(xx - 0.03, xx + 0.03, HP, HP + GH, 0.09, 0.15, S_RAIL, 'tb'); }
  }

  // ---- yan duvarlar (basamakların üstüne 1 m taşan eğik üst kenar) ----
  const side = [[0, 0], [0, HP + 1.1], [Z0 - 0.3, HP + 1.1], [ZN, YC + 1.0], [ZB, YC + 1.0], [ZB, 0]];
  for (const sg of [-1, 1]) {
    const xo = sg * hl, xi = sg * (hl - SW);
    conc.polyX(xo, side, sg, C_WALL);
    conc.polyX(xi, [[0, HP], [0, HP + 1.1], [Z0 - 0.3, HP + 1.1], [ZN, YC + 1.0], [ZB, YC + 1.0], [ZB, HP]], -sg, C_WALL_D); // iç yüz (podyum üstü)
    for (let k = 0; k < side.length - 1; k++) {
      const [za, ya] = side[k], [zb, yb] = side[k + 1];
      if (k === side.length - 2) break; // arka kenar duvarın içinde
      const dz = zb - za, dy = yb - ya, l = Math.hypot(dz, dy);
      const f = [0, dz / l, -dy / l]; // kenarın dış normali
      conc.quad([xo, ya, za], [xi, ya, za], [xi, yb, zb], [xo, yb, zb], C_WALL, null, f);
    }
  }

  // ---- arka duvar (iç yüz yalnız gezinti yolunun üstünde), dış cephe ----
  conc.quad([hl, YC, ZB], [-hl, YC, ZB], [-hl, yTopB, ZB], [hl, yTopB, ZB], C_WALL_D);
  conc.quad([-hl, 0, ZB + WT], [hl, 0, ZB + WT], [hl, yTopB, ZB + WT], [-hl, yTopB, ZB + WT], C_WALL);
  for (const sg of [-1, 1]) {
    const xx = sg * hl;
    conc.quad([xx, 0, ZB], [xx, 0, ZB + WT], [xx, yTopB, ZB + WT], [xx, yTopB, ZB], C_WALL, null, [sg, 0, 0]);
  }
  // dış cephe: gezinti katı hizasında koyu panjur bandı, zeminde girişler
  conc.box(-hl + 0.4, hl - 0.4, YC + 0.4, YC + 2.4, ZB + WT, ZB + WT + 0.08, C_LOUV, 'fb');

  // ---- kolonlar, kirişler, çatı ----
  const colX = [xi0 + 0.25, ...aisles.map(([a, b]) => (a + b) / 2), xi1 - 0.25];
  const zBC = ZB + WT + 0.22;
  for (const xx of colX) {
    const yBeam = roofU(ZF) - 0.6;
    steel.cyl(xx, ZF, HP, yBeam, 0.15, S_WHITE);                              // ön kolon
    steel.box(xx - 0.22, xx + 0.22, 0, roofU(zBC), zBC - 0.22, zBC + 0.22, S_WHITE, 'tbf'); // arka kolon (dışta)
    steel.beam([xx, roofU(RF + 0.15) - 0.25, RF + 0.15], [xx, roofU(zBC) - 0.35, zBC], 0.26, 0.5, S_WHITE); // çatı kirişi
    steel.beam([xx, yBeam - 1.8, ZF], [xx, roofU(ZF + 2.6) - 0.5, ZF + 2.6], 0.12, 0.12, S_WHITE); // dikme
  }
  // zemin girişleri (arka kolonların arasında)
  for (let k = 0; k < colX.length - 1; k += 2) {
    const xm = (colX[k] + colX[k + 1]) / 2, w = 1.6, zd = ZB + WT + 0.05;
    conc.quad([xm - w, 0, zd], [xm + w, 0, zd], [xm + w, 2.8, zd], [xm - w, 2.8, zd], C_DOOR);
  }
  // ön boyuna kiriş + aşıklar
  steel.beam([xi0, roofU(ZF) - 0.3, ZF], [xi1, roofU(ZF) - 0.3, ZF], 0.3, 0.6, S_WHITE);
  for (const z of [5, 9.5, 14]) steel.beam([xi0, roofU(z) - 0.12, z], [xi1, roofU(z) - 0.12, z], 0.16, 0.24, S_WHITE);
  // çatı levhası (alt yüz açık renk, üst yüz gri)
  const rx0 = -hl - 0.3, rx1 = hl + 0.3;
  steel.quad([rx0, roofU(RF), RF], [rx1, roofU(RF), RF], [rx1, roofU(RB), RB], [rx0, roofU(RB), RB], S_SOFFIT, null, [0, -1, 0]);
  steel.quad([rx0, roofU(RB) + RT, RB], [rx1, roofU(RB) + RT, RB], [rx1, roofU(RF) + RT, RF], [rx0, roofU(RF) + RT, RF], S_ROOF, null, [0, 1, 0]);
  steel.quad([rx1, roofU(RB), RB], [rx0, roofU(RB), RB], [rx0, roofU(RB) + RT, RB], [rx1, roofU(RB) + RT, RB], S_DARK, null, [0, 0, 1]);
  for (const sg of [-1, 1]) { // yan alınlar
    const xx = sg * (hl + 0.3), xo = sg * (hl + 0.36);
    steel.quad([xo, roofU(RF) - 0.3, RF], [xo, roofU(RB) - 0.3, RB], [xo, roofU(RB) + RT + 0.04, RB], [xo, roofU(RF) + RT + 0.04, RF], S_DARK, null, [sg, 0, 0]);
    steel.quad([xx, roofU(RF) - 0.3, RF], [xo, roofU(RF) - 0.3, RF], [xo, roofU(RB) - 0.3, RB], [xx, roofU(RB) - 0.3, RB], S_DARK, null, [0, -1, 0]);
  }
  // ön alın (çatı kenarı): ortada "VİRAJ GP", iki yanda düz koyu bant; altında ince açık pervaz
  {
    const zF = RF - 0.18, yb = roofU(RF) - 0.62, yt = roofU(RF) + RT + 0.16;
    const segs = [[rx0, -4, 0.1, 0.4], [-4, 4, null, null], [4, rx1, 0.1, 0.4]];
    for (const [xa, xb, ua, ub] of segs) {
      const uAt = (xx) => (ua === null ? 0.5 + (4 - xx) / 16 : ua + ((ub - ua) * (xb - xx)) / (xb - xa));
      ad.quad([xb, yb, zF], [xa, yb, zF], [xa, yt, zF], [xb, yt, zF], [1, 1, 1],
        [[uAt(xb), FASCIA_V[0]], [uAt(xa), FASCIA_V[0]], [uAt(xa), FASCIA_V[1]], [uAt(xb), FASCIA_V[1]]]);
    }
    steel.box(rx0, rx1, yb, yt, zF, RF, S_DARK, 'f');
    // alnın altındaki projektörler
    const n = Math.max(4, Math.round(len / 8));
    for (let k = 0; k < n; k++) {
      const xx = rx0 + 1.5 + ((rx1 - rx0 - 3) * (k + 0.5)) / n;
      steel.box(xx - 0.28, xx + 0.28, yb - 0.2, yb, RF + 0.05, RF + 0.4, S_LAMP, 't');
    }
  }

  // ---- ağları oluştur (5 çizim çağrısı) ----
  steel.liftDown();
  const grp = new THREE.Group();
  grp.name = 'tribun';
  for (const [g, m] of [[crowd, M.crowd], [conc, M.concrete], [steel, M.steel], [ad, M.ad], [glass, M.glass]]) {
    if (!g.i.length) continue;
    const mesh = new THREE.Mesh(g.build(), m);
    mesh.matrixAutoUpdate = false;
    grp.add(mesh);
  }
  return grp;
}

export async function preview({ q }) { return buildGrandstand(+(q.get('len') || 80)); }
