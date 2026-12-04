// Viraj GP · MODEL: şehir silueti (binalar), uzak asma köprü ve İstanbul silueti öğesi (Boğaz Park pisti için)
// SÖZLEŞME (değiştirme):
//  BUILDING_VARIANTS: sayı. buildingGeo(v) → BufferGeometry, BİRİM boyutlu (x,z: -0.5…0.5, y: 0…1), taban y=0,
//   'color' köşe renkli + 'uv' (pencere dokusu için). Oyunda InstancedMesh ile (genişlik, yükseklik, derinlik) ölçeklenir,
//   400–1500 m uzakta durur. Tür başına ≲ 200 üçgen.
//  windowTexture() → CanvasTexture (yinelenebilir). Malzeme: MeshLambertMaterial({ map: windowTexture(), vertexColors: true }).
//  buildBridge() → THREE.Group: uzakta (1.5–3 km) duran hayalî asma köprü, uzunluk ~1500 m, yükseklik ~160 m,
//   orijin köprü ortası zeminde, köprü X ekseni boyunca. ≲ 25 çizim çağrısı.
// EK (isteğe bağlı) export'lar:
//  BUILDING_HINTS[v] = { name, h:[min,max] m, w:[min,max] m, weight } → türe uygun boy aralığı ve dağılım payı
//   (pencere katları bu boylara göre ayarlı; çok farklı boyda da bozulmaz ama kat yüksekliği uzar/kısalır).
//  buildingTint(v, r, out) → örnek başına hafif renk tonu (InstancedMesh.setColorAt; köşe rengiyle çarpılır).
//  buildLandmark() → THREE.Group: genel bir kubbeli yapı + ince minareler (belirli bir binanın kopyası değil),
//   orijin zeminde ortada, ~150 m genişlik, 1 çizim çağrısı, ~3000 üçgen.
//  buildBridge({ hills: false }) → kıyı tepeleri olmadan; { hillColor } ile tepe rengi.
import * as THREE from 'three';

const col = (h) => new THREE.Color(h); // sRGB onaltılı → doğrusal (köşe renkleri doğrusal tutulur)

// küçük, tekrarlanabilir rastgele sayı üreteci
function rng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// ---------------------------------------------------------------------------
// PENCERE DOKUSU: 512×256. Yatayda bölgeler var; her bina yüzü yalnızca kendi bölgesinin u aralığını kullanır
// (yatayda yinelenmez, yüz genişliği kadar bölge gösterilir → bina içinde pencere aralığı sabit kalır),
// düşeyde ise doku yinelenir (bir tekrar = 16 kat, her kat 16 px).
const TW = 512, TH = 256;
const BOLGE = {
  G: [0, 160], // cam giydirme cephe: 10 aks
  O: [160, 288], // ofis: şerit pencere, 8 aks (dükkân katlarında da kullanılır)
  K: [288, 400], // konut: delikli pencere, 7 aks
  S: [400, 432], // düz (çatı, silme, kule tepesi): beyaz, rengi köşe rengi verir
  E: [432, 512], // eski yapı: dar uzun pencere, 8 aks
};
const REG = {};
for (const k in BOLGE) REG[k] = [(BOLGE[k][0] + 1.5) / TW, (BOLGE[k][1] - 1.5) / TW];
const DUZ_U = (BOLGE.S[0] + BOLGE.S[1]) / 2 / TW;
const uu = (b, t) => (b ? REG[b][0] + (REG[b][1] - REG[b][0]) * Math.min(1, Math.max(0, t)) : DUZ_U);

let wt = null;
export function windowTexture() {
  if (wt) return wt;
  const c = document.createElement('canvas'); c.width = TW; c.height = TH;
  const x = c.getContext('2d');
  const R = rng(20251203);
  const gri = (v, a = 1) => { const n = Math.round(Math.max(0, Math.min(1, v)) * 255); return `rgba(${n},${n},${n},${a})`; };
  const renk = (r, g, b) => `rgb(${Math.round(r * 255)},${Math.round(g * 255)},${Math.round(b * 255)})`;
  x.fillStyle = '#fff'; x.fillRect(0, 0, TW, TH);
  // G: cam cephe. Her kat: üstte koyu döşeme bandı, altta camlar (gökyüzü yansıması: üstü açık, altı koyu)
  {
    const [x0] = BOLGE.G;
    for (let r = 0; r < 16; r++) for (let i = 0; i < 10; i++) {
      const px = x0 + i * 16, py = r * 16;
      const L = R() < 0.12 ? 0.5 + R() * 0.1 : 0.68 + R() * 0.2;
      const gr = x.createLinearGradient(0, py + 3, 0, py + 16);
      gr.addColorStop(0, renk(L * 1.02, L * 1.06, L * 1.1)); gr.addColorStop(1, renk(L * 0.84, L * 0.88, L * 0.94));
      x.fillStyle = gr; x.fillRect(px, py + 3, 16, 13);
      x.fillStyle = gri(0.6); x.fillRect(px, py, 16, 3); // döşeme bandı
      x.fillStyle = gri(0.9); x.fillRect(px, py + 3, 1, 13); // dikme
    }
  }
  // O: ofis. Açık parapet + koyu şerit pencere, sık dikmeler
  {
    const [x0] = BOLGE.O;
    for (let r = 0; r < 16; r++) {
      const py = r * 16;
      x.fillStyle = gri(0.95); x.fillRect(x0, py, 128, 6);
      for (let i = 0; i < 16; i++) {
        const L = 0.42 + R() * 0.12;
        x.fillStyle = renk(L * 0.95, L, L * 1.08); x.fillRect(x0 + i * 8, py + 6, 8, 9);
        x.fillStyle = gri(0.78); x.fillRect(x0 + i * 8, py + 6, 1, 9);
      }
      x.fillStyle = gri(1); x.fillRect(x0, py + 15, 128, 1);
    }
  }
  // K: konut. Beyaz duvar, koyu pencere; bazıları perdeli / kepenkli
  {
    const [x0] = BOLGE.K;
    for (let r = 0; r < 16; r++) for (let i = 0; i < 7; i++) {
      const px = x0 + i * 16, py = r * 16, t = R();
      const L = t < 0.15 ? 0.78 : t < 0.35 ? 0.58 + R() * 0.08 : 0.3 + R() * 0.14;
      x.fillStyle = gri(L); x.fillRect(px + 4, py + 4, 8, 9);
      x.fillStyle = gri(0.82); x.fillRect(px + 3, py + 13, 10, 1); // denizlik gölgesi
    }
  }
  // E: eski yapı. Dar uzun pencere, üstte söve
  {
    const [x0] = BOLGE.E;
    for (let r = 0; r < 16; r++) for (let i = 0; i < 8; i++) {
      const px = x0 + i * 10, py = r * 16;
      x.fillStyle = gri(0.84); x.fillRect(px + 2, py + 2, 6, 1);
      x.fillStyle = gri(R() < 0.2 ? 0.55 : 0.26 + R() * 0.12); x.fillRect(px + 3, py + 3, 4, 10);
      x.fillStyle = gri(0.86); x.fillRect(px + 2, py + 13, 6, 1);
    }
  }
  wt = new THREE.CanvasTexture(c);
  wt.colorSpace = THREE.SRGBColorSpace;
  wt.wrapS = wt.wrapT = THREE.RepeatWrapping;
  wt.anisotropy = 4;
  return wt;
}

// ---------------------------------------------------------------------------
// GEOMETRİ YAZICI: dizinsiz üçgenler (düz gölge), normal + renk (+ uv)
class Cizer {
  constructor(uv = true) { this.P = []; this.N = []; this.C = []; this.U = uv ? [] : null; }
  _v(p, n, c, t) {
    this.P.push(p[0], p[1], p[2]); this.N.push(n[0], n[1], n[2]); this.C.push(c.r, c.g, c.b);
    if (this.U) this.U.push(t ? t[0] : DUZ_U, t ? t[1] : 0.5);
  }
  // düz gölgeli üçgen; 'yon' verilirse normal o yöne bakacak şekilde sıra çevrilir
  tri(a, b, c, renk, ta, tb, tc, yon) {
    const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
    let n = [uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx];
    if (yon && n[0] * yon[0] + n[1] * yon[1] + n[2] * yon[2] < 0) { [b, c] = [c, b]; [tb, tc] = [tc, tb]; n = n.map((k) => -k); }
    const l = Math.hypot(n[0], n[1], n[2]) || 1; n = n.map((k) => k / l);
    this._v(a, n, renk, ta); this._v(b, n, renk, tb); this._v(c, n, renk, tc);
  }
  // dörtgen a-b-c-d (çevre sırasıyla)
  quad(a, b, c, d, renk, t, yon) {
    if (yon) {
      const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = d[0] - a[0], vy = d[1] - a[1], vz = d[2] - a[2];
      const n = [uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx];
      if (n[0] * yon[0] + n[1] * yon[1] + n[2] * yon[2] < 0) { [b, d] = [d, b]; if (t) t = [t[0], t[3], t[2], t[1]]; }
    }
    this.tri(a, b, c, renk, t?.[0], t?.[1], t?.[2]);
    this.tri(a, c, d, renk, t?.[0], t?.[2], t?.[3]);
  }
  // yumuşak normalli üçgen (kubbe, kablo); 'dis' noktasından uzağa bakacak şekilde çevrilir
  triN(a, b, c, na, nb, nc, renk, dis) {
    if (dis) {
      const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
      const n = [uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx];
      const m = [(a[0] + b[0] + c[0]) / 3 - dis[0], (a[1] + b[1] + c[1]) / 3 - dis[1], (a[2] + b[2] + c[2]) / 3 - dis[2]];
      if (n[0] * m[0] + n[1] * m[1] + n[2] * m[2] < 0) { [b, c] = [c, b]; [nb, nc] = [nc, nb]; }
    }
    this._v(a, na, renk); this._v(b, nb, renk); this._v(c, nc, renk);
  }
  // Gövde: alt çokgen (y0) → üst çokgen (y1; sayı ya da (x,z)=>y). Yüzler dışa bakar (ağırlık merkezine göre).
  // bolge: pencere bölgesi (null = düz), vr: birim yükseklik başına düşey doku tekrarı, kapak: üst yüz rengi (null = yok)
  govde(alt, ust, y0, y1, renk, bolge, vr, kapak = renk) {
    ust = ust || alt;
    const n = alt.length, yt = typeof y1 === 'function' ? y1 : () => y1;
    let cx = 0, cz = 0; for (const p of alt) { cx += p[0] / n; cz += p[1] / n; }
    for (let i = 0; i < n; i++) {
      let a = alt[i], b = alt[(i + 1) % n], A = ust[i], B = ust[(i + 1) % n];
      let dx = b[0] - a[0], dz = b[1] - a[1];
      if (-dz * ((a[0] + b[0]) / 2 - cx) + dx * ((a[1] + b[1]) / 2 - cz) < 0) { [a, b] = [b, a]; [A, B] = [B, A]; dx = -dx; dz = -dz; }
      const len = Math.hypot(dx, dz) || 1e-6, tx = dx / len, tz = dz / len;
      const m = ((a[0] + b[0]) / 2) * tx + ((a[1] + b[1]) / 2) * tz + 0.5;
      const u0 = uu(bolge, m - len / 2), u1 = uu(bolge, m + len / 2);
      const ya = yt(A[0], A[1]), yb = yt(B[0], B[1]);
      this.quad([a[0], y0, a[1]], [b[0], y0, b[1]], [B[0], yb, B[1]], [A[0], ya, A[1]], renk,
        [[u0, y0 * vr], [u1, y0 * vr], [u1, yb * vr], [u0, ya * vr]]);
    }
    if (kapak) for (let i = 1; i < n - 1; i++) {
      const p = (q) => [q[0], yt(q[0], q[1]), q[1]];
      this.tri(p(ust[0]), p(ust[i]), p(ust[i + 1]), kapak, null, null, null, [0, 1, 0]);
    }
  }
  // kutu (+ istenirse alt yüz)
  kutu(x0, x1, y0, y1, z0, z1, renk, bolge = null, vr = 0, kapak = renk, alt = false) {
    this.govde(DIK(x0, x1, z0, z1), null, y0, y1, renk, bolge, vr, kapak);
    if (alt) this.quad([x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1], renk, null, [0, -1, 0]);
  }
  // sivri tepe: taban çokgeni (y0) → tepe noktası
  sivri(alt, y0, tepe, renk) {
    const n = alt.length;
    let cx = 0, cz = 0; for (const p of alt) { cx += p[0] / n; cz += p[1] / n; }
    for (let i = 0; i < n; i++) {
      const a = alt[i], b = alt[(i + 1) % n];
      this.tri([a[0], y0, a[1]], [b[0], y0, b[1]], tepe, renk, null, null, null, [(a[0] + b[0]) / 2 - cx, 0.2, (a[1] + b[1]) / 2 - cz]);
    }
  }
  // X boyunca uzatılmış kesit (kesit (z,y) çokgeni, içbükey olabilir), iki uç kapaklı
  xUzat(kesit, x0, x1, renk) {
    let A = 0; const n = kesit.length;
    for (let i = 0; i < n; i++) { const p = kesit[i], q = kesit[(i + 1) % n]; A += p[0] * q[1] - q[0] * p[1]; }
    const s = A > 0 ? 1 : -1;
    for (let i = 0; i < n; i++) {
      const p = kesit[i], q = kesit[(i + 1) % n], dz = q[0] - p[0], dy = q[1] - p[1];
      this.quad([x0, p[1], p[0]], [x1, p[1], p[0]], [x1, q[1], q[0]], [x0, q[1], q[0]], renk, null, [0, -dz * s, dy * s]);
    }
    const tr = THREE.ShapeUtils.triangulateShape(kesit.map((p) => new THREE.Vector2(p[0], p[1])), []);
    for (const [i, j, k] of tr) for (const [x, d] of [[x0, -1], [x1, 1]]) {
      const P = (q) => [x, kesit[q][1], kesit[q][0]];
      this.tri(P(i), P(j), P(k), renk, null, null, null, [d, 0, 0]);
    }
  }
  // kubbe: elipsoidin üst yarısı (yumuşak normal). f0..f1: yatay açı aralığı (yarım kubbe için), kapat: düz yüzü kapat
  kubbe(cx, cy, cz, r, ry, seg, hal, renk, f0 = 0, f1 = Math.PI * 2, kapat = false, rz = r) {
    const nok = (i, j) => {
      const f = f0 + ((f1 - f0) * i) / seg, t = ((Math.PI / 2) * j) / hal, c = Math.cos(t);
      const p = [cx + r * c * Math.cos(f), cy + ry * Math.sin(t), cz + rz * c * Math.sin(f)];
      const n = [(p[0] - cx) / (r * r), (p[1] - cy) / (ry * ry), (p[2] - cz) / (rz * rz)], l = Math.hypot(...n) || 1;
      return [p, n.map((k) => k / l)];
    };
    const O = [cx, cy, cz];
    for (let i = 0; i < seg; i++) for (let j = 0; j < hal; j++) {
      const [a, na] = nok(i, j), [b, nb] = nok(i + 1, j), [c, nc] = nok(i + 1, j + 1), [d, nd] = nok(i, j + 1);
      this.triN(a, b, c, na, nb, nc, renk, O);
      if (j < hal - 1) this.triN(a, c, d, na, nc, nd, renk, O);
    }
    if (kapat) { // yarım kubbenin düz yüzü
      const yon = [-Math.cos((f0 + f1) / 2), 0, -Math.sin((f0 + f1) / 2)];
      for (const i of [0, seg]) for (let j = 0; j < hal; j++) this.tri(O, nok(i, j)[0], nok(i, j + 1)[0], renk, null, null, null, yon);
    }
  }
  geo() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.P, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.N, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.C, 3));
    if (this.U) g.setAttribute('uv', new THREE.Float32BufferAttribute(this.U, 2));
    g.computeBoundingSphere();
    return g;
  }
}

// taban çokgenleri (x,z)
const DIK = (x0, x1, z0, z1) => [[x0, z1], [x1, z1], [x1, z0], [x0, z0]];
const PAH = (hx, hz, c, cx = 0, cz = 0) => [
  [cx - hx + c, cz + hz], [cx + hx - c, cz + hz], [cx + hx, cz + hz - c], [cx + hx, cz - hz + c],
  [cx + hx - c, cz - hz], [cx - hx + c, cz - hz], [cx - hx, cz - hz + c], [cx - hx, cz + hz - c]];
const COK = (cx, cz, rx, rz, n, a0 = 0) => Array.from({ length: n }, (_, i) => {
  const a = a0 + (i / n) * Math.PI * 2; return [cx + Math.cos(a) * rx, cz + Math.sin(a) * rz];
});

// ---------------------------------------------------------------------------
// BİNA TÜRLERİ (birim kutu içinde). vr: birim yükseklikte kaç doku tekrarı (×16 kat) → önerilen boyda ~3–4 m kat
const TURLER = [
  { // 0 · kademeli cam kule: pahlı köşeli, kaydırılmış üç kademe, mekanik kat ve ince tepe
    name: 'kademeli cam kule', h: [90, 160], w: [26, 42], weight: 0.12,
    yap(c) {
      const vr = 2.2, m = col('#d3d7db');
      c.govde(PAH(0.49, 0.49, 0.12), null, 0, 0.58, col('#9fb7cc'), 'G', vr, m);
      c.govde(PAH(0.5, 0.5, 0.125), null, 0.58, 0.595, m, null, 0, m); // kademe silmesi
      c.govde(PAH(0.38, 0.41, 0.1, 0.06, -0.04), null, 0.595, 0.8, col('#a8c0d4'), 'G', vr, m);
      c.govde(PAH(0.39, 0.42, 0.105, 0.06, -0.04), null, 0.8, 0.812, m, null, 0, m);
      c.govde(PAH(0.27, 0.3, 0.08, 0.1, -0.07), null, 0.812, 0.92, col('#b3cadb'), 'G', vr, m);
      c.kutu(-0.06, 0.26, 0.92, 0.95, -0.24, 0.1, col('#aab2ba'), 'O', 1.6, m);
      c.sivri(DIK(0.08, 0.12, -0.09, -0.05), 0.95, [0.1, 1, -0.07], m);
    },
  },
  { // 1 · düz çatılı konut bloğu: dükkân katı, cumbalar, parapet, merdiven kulesi, su deposu, anten
    name: 'düz çatılı konut bloğu', h: [24, 55], w: [20, 38], weight: 0.24,
    yap(c) {
      const vr = 0.8, duvar = col('#ece3cf'), cumba = col('#e4d8c0'), silme = col('#f5f1e8'), cati = col('#c5c0b6');
      c.kutu(-0.49, 0.49, 0, 0.075, -0.49, 0.49, col('#cfc6b4'), 'O', 0.83, silme);
      c.kutu(-0.5, 0.5, 0.075, 0.088, -0.5, 0.5, silme); // saçak
      c.kutu(-0.47, 0.47, 0.088, 0.9, -0.46, 0.46, duvar, 'K', vr, cati);
      for (const z of [1, -1]) for (const x of [-0.24, 0.24]) {
        const z0 = z > 0 ? 0.455 : -0.5, z1 = z > 0 ? 0.5 : -0.455;
        c.kutu(x - 0.09, x + 0.09, 0.12, 0.87, z0, z1, cumba, 'K', vr, silme);
      }
      c.kutu(-0.49, 0.49, 0.9, 0.925, -0.48, 0.48, silme, null, 0, cati); // parapet
      c.kutu(-0.16, 0.12, 0.925, 0.972, -0.2, 0.08, duvar, 'K', vr, cati); // merdiven kulesi
      c.kutu(0.24, 0.38, 0.925, 0.962, -0.32, -0.18, col('#e6e6e3')); // su deposu
      c.sivri(DIK(-0.33, -0.31, 0.2, 0.22), 0.925, [-0.32, 1, 0.21], col('#b9bcbf')); // anten
    },
  },
  { // 2 · çatı ayrıntılı ofis: podyum, pahlı gövde, dikey kanatlar, taç bandı, mekanik kat, asansör kulesi, antenler
    name: 'çatı ayrıntılı ofis', h: [45, 110], w: [24, 44], weight: 0.16,
    yap(c) {
      const vr = 1.0, tas = col('#cfd5db'), tac = col('#e4e6e8'), mek = col('#a3abb3');
      c.kutu(-0.5, 0.5, 0, 0.1, -0.5, 0.5, col('#aeb5bc'), 'O', 1.25, tac);
      c.govde(PAH(0.44, 0.42, 0.07), null, 0.1, 0.85, tas, 'O', vr, tac);
      c.kutu(-0.025, 0.025, 0.1, 0.87, 0.415, 0.46, tac); c.kutu(-0.025, 0.025, 0.1, 0.87, -0.46, -0.415, tac);
      c.kutu(0.435, 0.48, 0.1, 0.87, -0.025, 0.025, tac); c.kutu(-0.48, -0.435, 0.1, 0.87, -0.025, 0.025, tac);
      c.govde(PAH(0.45, 0.43, 0.075), null, 0.85, 0.875, tac, null, 0, col('#bfc3c7')); // taç bandı
      c.kutu(-0.3, 0.3, 0.875, 0.93, -0.24, 0.24, mek, 'O', 2.4, col('#b8bec4'));
      c.kutu(-0.1, 0.08, 0.93, 0.965, -0.08, 0.1, tac);
      c.sivri(DIK(0.19, 0.21, -0.14, -0.12), 0.93, [0.2, 1, -0.13], col('#c8ccd0'));
      c.sivri(DIK(-0.23, -0.215, 0.13, 0.145), 0.93, [-0.222, 0.975, 0.137], col('#c8ccd0'));
    },
  },
  { // 3 · alçak eski yapı: dükkân katı, kat silmesi, cumba, saçak silmesi, kırma kiremit çatı, bacalar
    name: 'alçak eski yapı', h: [12, 22], w: [16, 26], weight: 0.18,
    yap(c) {
      const vr = 0.4, duvar = col('#e7d5b1'), silme = col('#f3ede1'), kiremit = col('#b5613d'), baca = col('#ad9a88');
      c.kutu(-0.47, 0.47, 0, 0.17, -0.45, 0.45, col('#d3c19f'), 'O', 0.37, silme);
      c.kutu(-0.49, 0.49, 0.17, 0.19, -0.47, 0.47, silme);
      c.kutu(-0.46, 0.46, 0.19, 0.64, -0.44, 0.44, duvar, 'E', vr, null);
      for (const z of [1, -1]) c.kutu(-0.17, 0.17, 0.24, 0.6, z > 0 ? 0.435 : -0.5, z > 0 ? 0.5 : -0.435, col('#ecdcbc'), 'E', vr, silme);
      c.kutu(-0.49, 0.49, 0.64, 0.67, -0.47, 0.47, silme, null, 0, null);
      // kırma çatı: saçak 0.67, mahya 1.0
      const e = 0.67, t = 1, ax = 0.5, az = 0.48, rx = 0.2;
      c.quad([-ax, e, az], [ax, e, az], [rx, t, 0], [-rx, t, 0], kiremit, null, [0, 1, 1]);
      c.quad([ax, e, -az], [-ax, e, -az], [-rx, t, 0], [rx, t, 0], col('#a9583a'), null, [0, 1, -1]);
      c.tri([ax, e, az], [ax, e, -az], [rx, t, 0], col('#ae5c3b'), null, null, null, [1, 1, 0]);
      c.tri([-ax, e, -az], [-ax, e, az], [-rx, t, 0], col('#ae5c3b'), null, null, null, [-1, 1, 0]);
      c.kutu(-0.34, -0.28, 0.8, 0.97, 0.06, 0.12, baca);
      c.kutu(0.24, 0.3, 0.8, 0.95, -0.15, -0.09, baca);
    },
  },
  { // 4 · yuvarlak cam kule: on dört köşeli gövde, daralan iki kademe, taç halkası ve sivri uç
    name: 'yuvarlak cam kule', h: [80, 150], w: [24, 36], weight: 0.07,
    yap(c) {
      const vr = 2.2, N = 14, m = col('#d3d7da');
      c.govde(COK(0, 0, 0.5, 0.5, N), null, 0, 0.8, col('#a0bfc8'), 'G', vr, null);
      c.govde(COK(0, 0, 0.5, 0.5, N), COK(0, 0, 0.44, 0.44, N), 0.8, 0.88, col('#aac7cf'), 'G', vr, null);
      c.govde(COK(0, 0, 0.44, 0.44, N), COK(0, 0, 0.28, 0.28, N), 0.88, 0.94, col('#b4cfd6'), 'G', vr, m);
      c.govde(COK(0, 0, 0.13, 0.13, 8), null, 0.94, 0.958, m, null, 0, m);
      c.sivri(COK(0, 0, 0.035, 0.035, 6), 0.958, [0, 1, 0], m);
    },
  },
  { // 5 · eğik tepeli kule: podyum, pahlı gövde, öne doğru alçalan eğik cam tepe, ön yüzde dikey kanat
    name: 'eğik tepeli kule', h: [70, 140], w: [22, 36], weight: 0.09,
    yap(c) {
      const vr = 2.0, m = col('#d6dadd');
      const yt = (x, z) => 0.8 + (0.2 * (0.4 - z)) / 0.8;
      c.kutu(-0.5, 0.5, 0, 0.07, -0.5, 0.5, col('#b3b9bf'), 'O', 0.9, m);
      c.govde(PAH(0.42, 0.4, 0.1), null, 0.07, yt, col('#adbccb'), 'G', vr, col('#c3d2df'));
      c.kutu(-0.03, 0.03, 0.07, 0.86, 0.395, 0.45, m);
      c.govde(PAH(0.43, 0.41, 0.105), null, 0.45, 0.462, m, null, 0, null); // orta bant
    },
  },
  { // 6 · iki kütleli konut: alçak kanat + yüksek blok, merdiven çekirdeği şeridi, çatı üniteleri
    name: 'iki kütleli konut', h: [30, 70], w: [28, 48], weight: 0.14,
    yap(c) {
      const vr = 0.8, d1 = col('#efe7d7'), d2 = col('#e2d7c3'), silme = col('#f6f2ea'), cati = col('#c6c1b7');
      c.kutu(-0.49, 0.08, 0, 0.48, -0.49, 0.49, d1, 'K', vr, cati);
      c.kutu(-0.5, 0.08, 0.48, 0.5, -0.5, 0.5, silme, null, 0, cati);
      c.kutu(0.07, 0.49, 0, 0.93, -0.35, 0.35, d2, 'K', vr, cati);
      c.kutu(0.06, 0.5, 0.93, 0.95, -0.36, 0.36, silme, null, 0, cati);
      c.kutu(0.2, 0.32, 0, 0.965, 0.345, 0.4, col('#d6ccba'), null, 0, cati); // merdiven çekirdeği
      c.kutu(0.14, 0.4, 0.95, 0.985, -0.16, 0.1, d2, 'K', vr, cati);
      c.kutu(-0.36, -0.2, 0.5, 0.53, -0.22, -0.06, col('#dcdcda'));
      c.kutu(-0.3, -0.12, 0.5, 0.525, 0.14, 0.3, col('#dcdcda'));
      c.sivri(DIK(0.4, 0.415, 0.2, 0.215), 0.95, [0.407, 1, 0.207], col('#b9bcbf'));
    },
  },
];

export const BUILDING_VARIANTS = TURLER.length;
export const BUILDING_HINTS = TURLER.map(({ name, h, w, weight }) => ({ name, h, w, weight }));

export function buildingGeo(v = 0) {
  const t = TURLER[((v % TURLER.length) + TURLER.length) % TURLER.length];
  const c = new Cizer(true);
  t.yap(c);
  return c.geo();
}

// örnek başına renk tonu (beyaza yakın; köşe rengiyle çarpılır). r: 0…1 rastgele sayı
export function buildingTint(v, r = Math.random(), out = new THREE.Color()) {
  const k = (r * 7.31) % 1, l = 0.86 + ((r * 3.17) % 1) * 0.14;
  if (v === 0 || v === 4 || v === 5) return out.setHSL(0.53 + k * 0.08, 0.12 + k * 0.12, l); // cam: mavi, yeşilimsi, gümüş
  if (v === 2) return out.setHSL(0.58, 0.05, l); // ofis: nötr gri
  if (v === 3) return out.setHSL(0.03 + k * 0.1, 0.25 + k * 0.25, l); // eski yapı: hardal, somon, krem
  return out.setHSL(0.05 + k * 0.11, 0.12 + k * 0.22, l); // konut: krem, şeftali, açık sarı
}

// ---------------------------------------------------------------------------
// ASMA KÖPRÜ (hayalî): kuleler x=±400 (ana açıklık 800 m), ankrajlar x≈±600, yaklaşım viyadükleri ±745'e kadar,
// uçlarda kıyı tepeleri. Tabliye ~64–69 m, kule tepesi ~167 m. Çizim: 1 gövde + 2 çizgi (kablo, askılar).
export function buildBridge(opt = {}) {
  const c = new Cizer(false);
  const K = col('#d0d2d3'), K2 = col('#c2c5c8'), BET = col('#bab6ac'), FAS = col('#d5d9dc'), ALT = col('#a8aeb4'),
    ASF = col('#5b5f64'), KAB = col('#e1e4e7'), TEPE = col(opt.hillColor || '#6e8366'), TEPE2 = col(opt.hillColor || '#6e8366').multiplyScalar(0.9);
  const XT = 400, XA = 598, ZK = 17.5, YS = 166.5;
  // tabliye üst kotu (ana açıklıkta hafif kamburluk, viyadükte iniş, tepede düz)
  const yd = (x) => {
    const a = Math.abs(x);
    if (a <= XT) return 66 + 3 * (1 - (a / XT) ** 2);
    if (a <= 615) return 66 - (a - XT) * 0.01;
    return Math.max(57.6, 63.85 - (a - 615) * 0.048);
  };
  // tabliye: kutu kiriş kesiti (z, y-üst kot)
  const kes = [[17.5, 0], [-17.5, 0], [-17.5, -1.4], [-10, -4.5], [10, -4.5], [17.5, -1.4]];
  const kesR = [ASF, FAS, ALT, ALT, ALT, FAS];
  let A = 0; for (let i = 0; i < kes.length; i++) { const p = kes[i], q = kes[(i + 1) % kes.length]; A += p[0] * q[1] - q[0] * p[1]; }
  const sg = A > 0 ? 1 : -1;
  for (let x = -830; x < 830; x += 20) {
    const x1 = x + 20, y0 = yd(x), y1 = yd(x1);
    for (let i = 0; i < kes.length; i++) {
      const p = kes[i], q = kes[(i + 1) % kes.length], dz = q[0] - p[0], dy = q[1] - p[1];
      c.quad([x, y0 + p[1], p[0]], [x1, y1 + p[1], p[0]], [x1, y1 + q[1], q[0]], [x, y0 + q[1], q[0]], kesR[i], null, [0, -dz * sg, dy * sg]);
    }
  }
  // kuleler: eğik iki ayak + üç kiriş (üst ikisi kemerli) + temel + semer başlıkları
  const zc = (y) => 25 - (7.5 * (y - 9)) / 154; // ayak ekseninin z'si
  for (const s of [-1, 1]) {
    const X = s * XT;
    c.kutu(X - 15, X + 15, 0, 9, -36, 36, BET);
    for (const zs of [-1, 1]) {
      c.govde(PAH(6, 4.5, 1.3, X, zs * 25), PAH(3.8, 3, 0.8, X, zs * ZK), 9, 163, K, null, 0, K2);
      c.kutu(X - 4.6, X + 4.6, 163, 167.5, zs * ZK - 3.3, zs * ZK + 3.3, K2);
    }
    c.kutu(X - 3.2, X + 3.2, 54, 60.5, -zc(57), zc(57), K, null, 0, K, true);
    const kemer = (yb, yt, yk, w) => { // alt kenarı kemerli kiriş kesiti
      const z = zc((yb + yt) / 2), k = [[z, yt], [-z, yt]];
      for (let i = 0; i <= 10; i++) { const u = -1 + i / 5; k.push([u * z, yb + (yk - yb) * (1 - u * u)]); }
      c.xUzat(k, X - w, X + w, K);
    };
    kemer(111, 118, 114, 2.8);
    kemer(149, 163, 155, 3.4);
  }
  // ankraj blokları (öne eğik yüzlü) + kablo yuvaları
  for (const s of [-1, 1]) {
    const a = (v) => s * v;
    c.govde(DIK(Math.min(a(576), a(642)), Math.max(a(576), a(642)), -30, 30), DIK(Math.min(a(594), a(642)), Math.max(a(594), a(642)), -28, 28), 0, 59.3, BET, null, 0, K2);
    for (const zs of [-1, 1]) {
      const x0 = Math.min(a(590), a(616)), x1 = Math.max(a(590), a(616));
      c.kutu(x0, x1, 57, 73, zs > 0 ? 15 : -24, zs > 0 ? 24 : -15, BET);
    }
  }
  // yaklaşım viyadüğü ayakları (çift kolon + başlık kirişi)
  for (const s of [-1, 1]) for (const v of [660, 700, 735]) {
    const X = s * v, yb = yd(X) - 4.5;
    for (const z of [-8, 8]) c.kutu(X - 1.8, X + 1.8, 0, yb - 2.4, z - 1.8, z + 1.8, BET);
    c.kutu(X - 2.6, X + 2.6, yb - 2.4, yb, -12.5, 12.5, BET, null, 0, BET, true);
  }
  // ana kablolar: ana açıklıkta zincir eğrisi (cosh), yan açıklıklarda hafif sarkan eğri
  const YL = 71, H = YS - YL;
  let lo = 100, hi = 5000; // a·(cosh(XT/a) − 1) = H
  for (let i = 0; i < 60; i++) { const m = (lo + hi) / 2; if (m * (Math.cosh(XT / m) - 1) > H) lo = m; else hi = m; }
  const ca = (lo + hi) / 2;
  const kabloY = (x) => {
    const a = Math.abs(x);
    if (a <= XT) return YL + ca * (Math.cosh(x / ca) - 1);
    const t = (a - XT) / (XA - XT); return YS + (70 - YS) * t - 4 * 7 * t * (1 - t);
  };
  const xs = [];
  for (let i = 0; i <= 12; i++) xs.push(-XA + ((XA - XT) * i) / 12);
  for (let i = 1; i < 64; i++) xs.push(-XT + (2 * XT * i) / 64);
  for (let i = 0; i <= 12; i++) xs.push(XT + ((XA - XT) * i) / 12);
  const cizgi = [], aski = [];
  const R = 1.15, NS = 6;
  for (const zs of [-1, 1]) {
    const z = zs * ZK, pts = xs.map((x) => [x, kabloY(x), z]);
    const halka = pts.map((p, i) => { // her noktada boru kesiti (kablo düzlemi xy, yan eksen z)
      const q = pts[Math.min(i + 1, pts.length - 1)], o = pts[Math.max(i - 1, 0)];
      let tx = q[0] - o[0], ty = q[1] - o[1]; const l = Math.hypot(tx, ty); tx /= l; ty /= l;
      const N = [-ty, tx, 0], B = [0, 0, 1];
      return Array.from({ length: NS }, (_, k) => {
        const f = (k / NS) * Math.PI * 2, cs = Math.cos(f), sn = Math.sin(f);
        const n = [N[0] * cs + B[0] * sn, N[1] * cs + B[1] * sn, N[2] * cs + B[2] * sn];
        return [[p[0] + n[0] * R, p[1] + n[1] * R, p[2] + n[2] * R], n];
      });
    });
    for (let i = 0; i < pts.length - 1; i++) for (let k = 0; k < NS; k++) {
      const [a, na] = halka[i][k], [b, nb] = halka[i + 1][k], [cc, nc] = halka[i + 1][(k + 1) % NS], [d, nd] = halka[i][(k + 1) % NS];
      const m = [(pts[i][0] + pts[i + 1][0]) / 2, (pts[i][1] + pts[i + 1][1]) / 2, z];
      c.triN(a, b, cc, na, nb, nc, KAB, m); c.triN(a, cc, d, na, nc, nd, KAB, m);
    }
    for (let i = 0; i < pts.length - 1; i++) cizgi.push(...pts[i], ...pts[i + 1]);
    // düşey askı halatları (20 m arayla)
    const ekle = (x) => aski.push(x, kabloY(x) - R, z, x, yd(x), z);
    for (let x = -XT + 20; x <= XT - 20; x += 20) ekle(x);
    for (const s of [-1, 1]) for (let a = XT + 20; a <= XA - 22; a += 20) ekle(s * a);
  }
  // kıyı tepeleri: viyadük bunların omzuna girer (alçak çokgenli, düz gölgeli)
  if (opt.hills !== false) {
    const Rn = rng(77);
    for (const s of [-1, 1]) {
      const cx = s * 890, N = 16;
      const halkalar = [[250, 420, 0], [205, 350, 30], [150, 270, 56]].map(([rx, rz, y], h) => Array.from({ length: N }, (_, i) => {
        const f = (i / N) * Math.PI * 2, dx = Math.cos(f), dz = Math.sin(f);
        const kopruyeBakan = dx * -s > 0.9; // köprüye bakan yüz: tabliye hizası bozulmasın
        const g = kopruyeBakan ? 1 : 1 + (Rn() - 0.5) * 0.22, yy = h === 0 || kopruyeBakan ? y : y + (Rn() - 0.5) * 8;
        return [cx + dx * rx * g, yy, dz * rz * g];
      }));
      for (let h = 0; h < 2; h++) for (let i = 0; i < N; i++) {
        const a = halkalar[h][i], b = halkalar[h][(i + 1) % N], cc = halkalar[h + 1][(i + 1) % N], d = halkalar[h + 1][i];
        const yon = [(a[0] + b[0]) / 2 - cx, 60, (a[2] + b[2]) / 2];
        c.quad(a, b, cc, d, (i + h) % 2 ? TEPE : TEPE2, null, yon);
      }
      const tepe = [cx, 61, 0];
      for (let i = 0; i < N; i++) c.tri(halkalar[2][i], halkalar[2][(i + 1) % N], tepe, i % 2 ? TEPE : TEPE2, null, null, null, [0, 1, 0]);
    }
  }
  const br = new THREE.Group();
  br.name = 'kopru';
  br.add(new THREE.Mesh(c.geo(), new THREE.MeshLambertMaterial({ vertexColors: true })));
  // uzakta boru kablo pikselden ince kalınca kopmasın diye aynı hatta 1 piksellik çizgi
  const lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.Float32BufferAttribute(cizgi, 3));
  br.add(new THREE.LineSegments(lg, new THREE.LineBasicMaterial({ color: '#c3c9cf' })));
  const ag = new THREE.BufferGeometry(); ag.setAttribute('position', new THREE.Float32BufferAttribute(aski, 3));
  br.add(new THREE.LineSegments(ag, new THREE.LineBasicMaterial({ color: '#c6ccd2', transparent: true, opacity: 0.5, depthWrite: false })));
  return br;
}

// ---------------------------------------------------------------------------
// İSTANBUL SİLUETİ ÖĞESİ: genel bir kubbeli yapı (merkezî kubbe, yarım kubbeler, köşe kubbeleri, avlu revakları)
// ve dört ince minare. Belirli bir binanın kopyası değil. Uzun eksen X, ~150 m; orijin zeminde ortada.
export function buildLandmark() {
  const c = new Cizer(false);
  const TAS = col('#ddd5c4'), TAS2 = col('#d1c8b5'), KUR = col('#8e979e'), KUR2 = col('#858e96'), ALEM = col('#b4a57e'), TABAN = col('#c4bcab');
  const O = 8, HX = 18 + O; // salon merkezi (bütün ortalansın diye kaydırılmış)
  c.kutu(-76, 76, 0, 2, -44, 44, TABAN); // teras
  // ana salon
  c.kutu(HX - 34, HX + 34, 2, 20, -28, 28, TAS, null, 0, TAS2);
  c.kutu(HX - 18, HX + 18, 20, 28, -18, 18, TAS);
  c.govde(COK(HX, 0, 14.6, 14.6, 16), null, 28, 34, TAS2, null, 0, null); // kasnak
  c.kubbe(HX, 33.5, 0, 15.2, 13, 24, 7, KUR);
  c.govde(COK(HX, 0, 0.5, 0.5, 6), null, 46.4, 49, ALEM, null, 0, null);
  c.sivri(COK(HX, 0, 0.9, 0.9, 6), 49, [HX, 52.5, 0], ALEM);
  for (const s of [-1, 1]) { // yarım kubbeler (±x)
    c.kubbe(HX + s * 18, 20, 0, 14, 12, 12, 5, KUR2, s > 0 ? -Math.PI / 2 : Math.PI / 2, s > 0 ? Math.PI / 2 : Math.PI * 1.5, true);
  }
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    c.kubbe(HX + sx * 27, 20, sz * 21, 6.2, 5.2, 10, 4, KUR2); // köşe kubbeleri
    c.govde(COK(HX + sx * 18, sz * 18, 2.3, 2.3, 8), null, 28, 35, TAS, null, 0, null); // ağırlık kuleleri
    c.sivri(COK(HX + sx * 18, sz * 18, 2.6, 2.6, 8), 35, [HX + sx * 18, 39.5, sz * 18], KUR);
  }
  // avlu: üç kenarda revak, üzerinde küçük kubbeler
  const AX0 = -70 + O, AX1 = HX - 34;
  for (const sz of [-1, 1]) {
    c.kutu(AX0, AX1, 2, 10, sz > 0 ? 21 : -28, sz > 0 ? 28 : -21, TAS, null, 0, TAS2);
    for (let i = 0; i < 5; i++) c.kubbe(AX0 + 7 + i * ((AX1 - AX0 - 10) / 4), 10, sz * 24.5, 3.3, 3, 8, 3, KUR2);
  }
  c.kutu(AX0, AX0 + 7, 2, 10, -21, 21, TAS, null, 0, TAS2);
  for (const z of [-11, 0, 11]) c.kubbe(AX0 + 3.5, 10, z, 3.3, 3, 8, 3, KUR2);
  c.kutu(AX0 - 1, AX0 + 8, 2, 13, -6, 6, TAS2); // taç kapı
  // minareler: kaide, daralan gövde, şerefeler (konsol + balkon), külah, alem
  const minare = (x, z, H, ns) => {
    c.kutu(x - 3.1, x + 3.1, 2, 12, z - 3.1, z + 3.1, TAS2);
    c.govde(COK(x, z, 3, 3, 12), COK(x, z, 2.1, 2.1, 12), 12, 15, TAS, null, 0, null);
    const ust = H - 12;
    c.govde(COK(x, z, 2.1, 2.1, 12), COK(x, z, 1.85, 1.85, 12), 15, ust, TAS, null, 0, null);
    for (let k = 0; k < ns; k++) {
      const y = 15 + ((ust - 15) * (k + 1)) / (ns + 0.4);
      c.govde(COK(x, z, 1.9, 1.9, 12), COK(x, z, 3, 3, 12), y - 1.8, y, TAS2, null, 0, null);
      c.govde(COK(x, z, 3, 3, 12), null, y, y + 0.9, TAS, null, 0, TAS2);
    }
    c.sivri(COK(x, z, 2.15, 2.15, 12), ust, [x, H - 1, z], KUR);
    c.sivri(COK(x, z, 0.3, 0.3, 4), H - 1.3, [x, H + 1.8, z], ALEM);
  };
  for (const sz of [-1, 1]) {
    minare(HX + 37, sz * 31, 74, 3);
    minare(AX0 - 3, sz * 31, 64, 2);
  }
  const g = new THREE.Group();
  g.name = 'simge';
  g.add(new THREE.Mesh(c.geo(), new THREE.MeshLambertMaterial({ vertexColors: true })));
  return g;
}

// ---------------------------------------------------------------------------
// ÖNİZLEME: ?m=sehir (bütün türler, önerilen en küçük/en büyük boy), &v=<tür>, &kopru, &simge,
// &sahne (oyundaki gibi sisli uzak manzara: dağınık binalar + köprü + simgeler)
export async function preview({ q }) {
  if (q.has('kopru')) return buildBridge();
  if (q.has('simge')) return buildLandmark();
  if (q.has('sahne')) return sahne();
  const g = new THREE.Group();
  const mat = new THREE.MeshLambertMaterial({ map: windowTexture(), vertexColors: true });
  const tek = q.get('v'), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), S = new THREE.Vector3(), P = new THREE.Vector3(), C = new THREE.Color();
  let x = 0, z = 0;
  for (let v = 0; v < BUILDING_VARIANTS; v++) {
    if (tek != null && +tek !== v) continue;
    const geo = buildingGeo(v), h = BUILDING_HINTS[v];
    geo.computeBoundingBox();
    const bb = geo.boundingBox;
    if (bb.min.x < -0.5001 || bb.max.x > 0.5001 || bb.min.z < -0.5001 || bb.max.z > 0.5001 || bb.min.y < 0 || bb.max.y > 1.0001) console.warn('birim kutu dışında', v, bb);
    const boy = tek != null ? [0, 0.5, 1] : [0, 1];
    const im = new THREE.InstancedMesh(geo, mat, boy.length);
    boy.forEach((k, i) => {
      const w = h.w[0] + (h.w[1] - h.w[0]) * k, hh = h.h[0] + (h.h[1] - h.h[0]) * k;
      Q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), q.has('don') ? 0.6 : 0);
      S.set(w, hh, w * 0.85); P.set(x + w / 2, 0, z); M.compose(P, Q, S); im.setMatrixAt(i, M);
      im.setColorAt(i, buildingTint(v, (v * 0.37 + i * 0.29) % 1, C));
      x += w + 10;
    });
    g.add(im);
    x += 14;
  }
  return g;
}

function sahne() {
  const g = new THREE.Group();
  // önizleme sahnesine oyundaki sisi ekle (sahne nesnesine üst zincirden ulaşılır)
  const sis = () => { let s = g; while (s.parent) s = s.parent; if (s.isScene) { s.fog = new THREE.Fog('#d2e1ee', 380, 3900); } else requestAnimationFrame(sis); };
  requestAnimationFrame(sis);
  const zemin = new THREE.Mesh(new THREE.PlaneGeometry(12000, 12000), new THREE.MeshLambertMaterial({ color: '#4f7f3b' }));
  zemin.rotation.x = -Math.PI / 2; zemin.position.y = 0.3; g.add(zemin);
  const R = rng(5), mat = new THREE.MeshLambertMaterial({ map: windowTexture(), vertexColors: true });
  const top = BUILDING_HINTS.reduce((a, h) => a + h.weight, 0), say = BUILDING_HINTS.map(() => []);
  for (let n = 0; n < 260; n++) {
    let r = R() * top, v = 0; while (r > BUILDING_HINTS[v].weight) { r -= BUILDING_HINTS[v].weight; v++; }
    const a = -Math.PI / 2 + (R() - 0.5) * 2.4, d = 450 + R() * 1050;
    say[v].push([Math.cos(a) * d, Math.sin(a) * d, R(), R(), R()]);
  }
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), S = new THREE.Vector3(), P = new THREE.Vector3(), Y = new THREE.Vector3(0, 1, 0), C = new THREE.Color();
  say.forEach((l, v) => {
    const h = BUILDING_HINTS[v], im = new THREE.InstancedMesh(buildingGeo(v), mat, l.length);
    l.forEach(([x, z, r1, r2, r3], i) => {
      const w = h.w[0] + (h.w[1] - h.w[0]) * r1, hh = h.h[0] + (h.h[1] - h.h[0]) * r2 ** 1.5;
      Q.setFromAxisAngle(Y, r3 * Math.PI); S.set(w, hh, w * (0.7 + r2 * 0.6)); P.set(x, 0, z);
      M.compose(P, Q, S); im.setMatrixAt(i, M); im.setColorAt(i, buildingTint(v, r3, C));
    });
    g.add(im);
  });
  const br = buildBridge(); br.position.set(250, 0, -2200); br.rotation.y = 0.12; g.add(br);
  const s1 = buildLandmark(); s1.position.set(-520, 0, -1150); s1.rotation.y = 0.3; g.add(s1);
  const s2 = buildLandmark(); s2.position.set(820, 0, -1500); s2.rotation.y = -0.5; s2.scale.setScalar(0.85); g.add(s2);
  return g;
}
