// Viraj GP · MODEL: pistten uzaktaki arazi (tepeler, dağlar, kayalıklar, kanyon duvarları; sahilde deniz)
// SÖZLEŞME (değiştirme):
//  buildTerrain(ctx) → THREE.Group
//  ctx = {
//    theme, id ('sehir'|'kapadokya'|'sahil'|'orman'|'kanyon'), quality ('dusuk'|'orta'|'yuksek'), rng() → 0..1 (tohumlu),
//    cx, cz: pist ortası; span: pistin en büyük boyu (m); bounds: { minx, maxx, minz, maxz } (pist merkez çizgisi),
//    distAt(x, z) → pist merkez çizgisine yaklaşık uzaklık (m; ızgara dışında 1e9; ızgara pistin 700 m dışına kadar),
//    seaZ: sahil temasında bu z'nin ötesi deniz (diğerlerinde Infinity), fogNear: 380, fogFar: 3900,
//    groundSize: oyunun düz zemin düzleminin kenarı (m, ortası cx,cz) }
//  Kurallar:
//   - Pistten 250 m içinde (distAt < 250) zemin y=0'da düz kalır, arazi hiçbir şey koymaz (ağaç/tribün/bina oyun tarafında).
//   - Oyun y=0'da düz çim düzlemi çizer (depthWrite kapalı, önce çizilir); arazi bunun üstüne gelir, y ≥ 0 olmalı.
//   - Kamera yere yakın (1–3 m) ve pistte gezer: yakın yamaçlar sivri/çokgen piramit gibi görünmesin.
//   - Uzak siluetler sisle ufuk rengine (theme.fog) karışır. Renkler theme.grass/grass2/hills ile uyumlu.
//   - sahil: seaZ ötesinde deniz (y≈0.04), kıyıda kum; birkaç tekne. Deniz düzlemi depthWrite:false olabilir.
//   - Bütçe: ≲ 8 çizim çağrısı, ≲ 90 bin üçgen ('yuksek'); 'dusuk'ta yarısı. MeshLambert/MeshStandard, sis açık.
//   - Gölge vermez (castShadow false); receiveShadow isteğe bağlı.
//   - group.userData.heightAt(x, z) → y (isteğe bağlı, önerilir): araziniz o noktada ne kadar yüksek. Oyun ağaçları (pistten
//     30–520 m), peri bacalarını (≤ 700 m) ve şehir binalarını (merkezden span*0.45+300…+1200 m) bu yüksekliğe oturtur.
//     distAt < 250 m'de 0 döndürmeli; ucuz olmalı (binlerce kez çağrılır; aynı gürültü fonksiyonunu kullan ya da ızgaradan oku).
//  preview({ THREE, env, q }) → Object3D (models/onizleme.html?m=arazi&pist=<pist id>)
//
// Yapım notları:
//  - Arazi tek bir yükseklik alanı: pist ortasını saran kutupsal (halka) ızgara; halka aralığı uzaklıkla büyür (dr = a + b·r),
//    böylece yakında sık, uzakta seyrek köşe olur. Dış kenar pistin en uzak noktasından ~4.15 km ötede (sis tam kapatır).
//  - Pistin içi (iç saha) kaba ızgarada taşkın doldurmayla bulunur ve düz kalır; dışarıda yükseklik pist uzaklığı D'ye göre
//    zarflanır: D=250 m'de 0'dan yumuşakça başlar; yakında alçak tepeler, ortada sırtlar, uzakta yüksek dağ kütleleri.
//    Gürültü: tohumlu Perlin + fbm + ridged, koordinat bükmeli (domain warp). Tema başına ayrı yükseklik işlevi
//    (kapadokya: basamaklı mesalar + uzak sönmüş yanardağ; kanyon: pisti çeviren basamaklı kanyon duvarları).
//  - Renk köşe rengiyle: eğim, yükseklik, gürültü lekeleri/benekleri, vadi kararması (sahte ortam gölgesi), uzakta pus.
//    Yatay kaya tabakaları 32×512 kanvas dokuyla: u = dikliğe göre tabaka oranı (0 → beyaz), v = yükseklik/150 m.
//  - heightAt ızgaradan, çizilen üçgenle aynı biçimde okur (log + atan2, bir üçgende doğrusal).
//  - Çizimler: arazi (+ kaya çıkıntıları, kum şeridi) 1, deniz 1, tekneler + adalar 1.
import * as THREE from 'three';

const TAU = Math.PI * 2;
const sm = (a, b, x) => { let t = (x - a) / (b - a); t = t < 0 ? 0 : t > 1 ? 1 : t; return t * t * (3 - 2 * t); };
const lin = (hex) => { const c = new THREE.Color(hex); return [c.r, c.g, c.b]; };
const mixTo = (o, b, t) => { o[0] += (b[0] - o[0]) * t; o[1] += (b[1] - o[1]) * t; o[2] += (b[2] - o[2]) * t; return o; };

// ---------------------------------------------------------------------------
// tohumlu gürültü (Perlin 2B, fbm, ridged)
function makeNoise(R) {
  const perm = new Uint8Array(512), gx = new Float32Array(256), gz = new Float32Array(256);
  const p = Array.from({ length: 256 }, (_, i) => i);
  for (let i = 255; i > 0; i--) { const j = Math.floor(R() * (i + 1)); const t = p[i]; p[i] = p[j]; p[j] = t; }
  for (let i = 0; i < 512; i++) perm[i] = p[i & 255];
  for (let i = 0; i < 256; i++) { const a = (i / 256) * TAU + R() * 0.02; gx[i] = Math.cos(a); gz[i] = Math.sin(a); }
  const n2 = (x, z) => {
    const xi = Math.floor(x), zi = Math.floor(z), xf = x - xi, zf = z - zi;
    const X = xi & 255, Z = zi & 255;
    const a = perm[perm[X] + Z], b = perm[perm[X + 1] + Z], c = perm[perm[X] + Z + 1], d = perm[perm[X + 1] + Z + 1];
    const va = gx[a] * xf + gz[a] * zf, vb = gx[b] * (xf - 1) + gz[b] * zf;
    const vc = gx[c] * xf + gz[c] * (zf - 1), vd = gx[d] * (xf - 1) + gz[d] * (zf - 1);
    const u = xf * xf * xf * (xf * (xf * 6 - 15) + 10), v = zf * zf * zf * (zf * (zf * 6 - 15) + 10);
    const top = va + (vb - va) * u, bot = vc + (vd - vc) * u;
    return (top + (bot - top) * v) * 1.5;
  };
  const fbm = (x, z, oct) => {
    let s = 0, a = 1, n = 0;
    for (let o = 0; o < oct; o++) {
      s += n2(x, z) * a; n += a; a *= 0.5;
      const x2 = (x * 0.8 - z * 0.6) * 2.03 + 17.13; z = (x * 0.6 + z * 0.8) * 2.03 - 9.71; x = x2;
    }
    return s / n;
  };
  const ridged = (x, z, oct) => {
    let s = 0, a = 1, n = 0, w = 1;
    for (let o = 0; o < oct; o++) {
      let r = 1 - Math.abs(n2(x, z)); r *= r; r *= w; w = Math.min(1, r * 1.7);
      s += r * a; n += a; a *= 0.5;
      const x2 = (x * 0.8 - z * 0.6) * 2.05 + 31.7; z = (x * 0.6 + z * 0.8) * 2.05 + 5.3; x = x2;
    }
    return s / n;
  };
  return { n2, fbm, ridged };
}

// ---------------------------------------------------------------------------
// tema ayarları (renkler sRGB; köşe rengine doğrusal olarak çevrilir)
const PAL = {
  sehir: {
    low: ['#5a8640', '#4b7a38'], dry: '#7f8a4c', veg: ['#2f5a2e', '#25492a'], vegAmt: 0.05, speck: '#2a4c28', speckAmt: 0.4,
    rock: '#8d8b80', rockSlope: [0.6, 1.2], high: '#6f7b6c', highH: [260, 430], haze: '#7d93a3', hazeAmt: 0.55,
    strata: ['#ecebe5', '#dedbd1', '#d2cec2', '#f3f2ee', '#c9c5b8'], strataAmt: 0.45, sand: '#d9cba3',
  },
  kapadokya: {
    low: ['#b39a68', '#a28b5c'], dry: '#c1aa7c', veg: ['#878454', '#77764b'], vegAmt: -0.25, speck: '#83774f', speckAmt: 0.35,
    rock: '#d9c7aa', rockSlope: [0.24, 0.62], high: '#c4b093', highH: [330, 700], haze: '#cbb7a0', hazeAmt: 0.45,
    strata: ['#f0e6d5', '#e8d4bc', '#dcb9a4', '#d2ae8c', '#eadccb', '#cfae96', '#c19f82', '#f5ecdf', '#e2c6a9'], strataAmt: 1, sand: '#d9c39a',
  },
  sahil: {
    low: ['#7b8349', '#8c7d56'], dry: '#a08d62', veg: ['#55683a', '#475b33'], vegAmt: 0.05, speck: '#56653a', speckAmt: 0.55,
    rock: '#c7c0ae', rockSlope: [0.42, 0.95], high: '#8f8d78', highH: [230, 400], haze: '#8ea2ab', hazeAmt: 0.5,
    strata: ['#f3f0e8', '#e4e0d4', '#d8d2c3', '#ece7dc', '#cfc8b7'], strataAmt: 0.85, sand: '#e0d1a8',
  },
  orman: {
    low: ['#41702f', '#4b7836'], dry: '#5f7c3c', veg: ['#2b4c26', '#203d1e'], vegAmt: 0.55, speck: '#1b351a', speckAmt: 0.45,
    rock: '#787a70', rockSlope: [0.75, 1.35], high: '#707669', highH: [520, 820], haze: '#6e8894', hazeAmt: 0.55,
    strata: ['#e8e9e3', '#d8dad2', '#cfd1c8', '#f0f1ec'], strataAmt: 0.5, sand: '#c9bb94',
  },
  kanyon: {
    low: ['#9f8956', '#a99262'], dry: '#b39a68', veg: ['#5c6538', '#4d5830'], vegAmt: -0.15, speck: '#4a5530', speckAmt: 0.5,
    rock: '#b86a40', rockSlope: [0.26, 0.66], high: '#a9764f', highH: [380, 650], haze: '#c49a7a', hazeAmt: 0.42,
    talus: '#a8714a',
    strata: ['#b5562f', '#c46a38', '#d48d58', '#e0b386', '#9a4527', '#c97b47', '#e6c49b', '#a85030', '#8c3f24', '#cf7f4c'], strataAmt: 1, sand: '#c9a77a',
  },
};

// yatay kaya tabakaları: sütun u = tabaka oranı (0 beyaz → 1 tam renk), satır v = yükseklik
function strataTexture(pal, R) {
  if (typeof document === 'undefined') return null;
  const W = 32, H = 512;
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const g = c.getContext('2d'), img = g.createImageData(W, H), d = img.data;
  const rgb = pal.map((h) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)]);
  const rows = [];
  let last = -1;
  while (rows.length < H) {
    let k = Math.floor(R() * rgb.length); if (k === last) k = (k + 1) % rgb.length; last = k;
    const th = 2 + Math.floor(R() * R() * 26);
    const col = rgb[k], sh = 0.94 + R() * 0.1;
    for (let i = 0; i < th && rows.length < H; i++) rows.push([col[0] * sh, col[1] * sh, col[2] * sh]);
  }
  for (let y = 0; y < H; y++) {
    const b = rows[y];
    for (let x = 0; x < W; x++) {
      const t = x / (W - 1), n = 1 + (R() - 0.5) * 0.06 * t, o = (y * W + x) * 4;
      d[o] = Math.min(255, (255 + (b[0] - 255) * t) * n); d[o + 1] = Math.min(255, (255 + (b[1] - 255) * t) * n);
      d[o + 2] = Math.min(255, (255 + (b[2] - 255) * t) * n); d[o + 3] = 255;
    }
  }
  g.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.ClampToEdgeWrapping; tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = 4;
  return tex;
}

// deniz: dalga sırtı ve ışık çizgileri (çarpan dokusu; ortalama ≈ 0.82)
const SEA_MUL = 0.82;
function waveTexture(R) {
  if (typeof document === 'undefined') return null;
  const S = 256;
  const c = document.createElement('canvas'); c.width = S; c.height = S;
  const g = c.getContext('2d');
  g.fillStyle = 'rgb(212,212,212)'; g.fillRect(0, 0, S, S);
  const blot = (n, rx0, rx1, ry0, ry1, fill) => {
    g.fillStyle = fill;
    for (let i = 0; i < n; i++) {
      const x = R() * S, y = R() * S, rx = rx0 + R() * (rx1 - rx0), ry = ry0 + R() * (ry1 - ry0), a = (R() - 0.5) * 0.25;
      for (const ox of [-S, 0, S]) for (const oy of [-S, 0, S]) { g.beginPath(); g.ellipse(x + ox, y + oy, rx, ry, a, 0, TAU); g.fill(); }
    }
  };
  blot(90, 18, 50, 2, 5, 'rgba(150,150,150,0.22)');   // dalga çukurları
  blot(160, 6, 22, 0.8, 1.8, 'rgba(255,255,255,0.45)'); // sırtlarda ışık
  blot(60, 2, 6, 0.5, 1, 'rgba(255,255,255,0.7)');
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = 8;
  return tex;
}

// ---------------------------------------------------------------------------
export function buildTerrain(ctx) {
  const { theme: th, rng: R, cx, cz, bounds: B, distAt } = ctx;
  const id = PAL[ctx.id] ? ctx.id : 'sehir';
  const P = PAL[id];
  const q = ctx.quality === 'dusuk' ? 0 : ctx.quality === 'orta' ? 1 : 2;
  const seaZ = ctx.seaZ, sea = Number.isFinite(seaZ);
  const N = makeNoise(R);
  const root = new THREE.Group();
  root.name = 'arazi';

  // ---- 1) pist içi / dışı: kaba ızgarada pist çizgisi engel, kenardan taşkın doldurma
  const C = 16, gx0 = B.minx - 700, gz0 = B.minz - 700;
  const GW = Math.ceil((B.maxx - B.minx + 1400) / C), GH = Math.ceil((B.maxz - B.minz + 1400) / C);
  const cls = new Uint8Array(GW * GH), dd = new Float32Array(GW * GH); // cls: 0 iç saha, 1 pist, 2 dış
  const pts = [], seen = new Set();
  for (let k = 0, iz = 0; iz < GH; iz++) for (let ix = 0; ix < GW; ix++, k++) {
    const x = gx0 + (ix + 0.5) * C, z = gz0 + (iz + 0.5) * C, d = distAt(x, z);
    dd[k] = d;
    if (d < 12) {
      cls[k] = 1;
      const key = Math.floor(x / 48) * 100003 + Math.floor(z / 48);
      if (!seen.has(key)) { seen.add(key); pts.push(x, z); }
    }
  }
  {
    const st = [];
    for (let ix = 0; ix < GW; ix++) st.push(ix, (GH - 1) * GW + ix);
    for (let iz = 0; iz < GH; iz++) st.push(iz * GW, iz * GW + GW - 1);
    while (st.length) {
      const k = st.pop();
      if (cls[k]) continue;
      cls[k] = 2;
      const ix = k % GW, iz = (k / GW) | 0;
      if (ix > 0) st.push(k - 1); if (ix < GW - 1) st.push(k + 1);
      if (iz > 0) st.push(k - GW); if (iz < GH - 1) st.push(k + GW);
    }
  }
  if (!pts.length) pts.push(cx, cz);
  const inside = (x, z) => {
    const ix = Math.floor((x - gx0) / C), iz = Math.floor((z - gz0) / C);
    return ix >= 0 && iz >= 0 && ix < GW && iz < GH && cls[iz * GW + ix] === 0;
  };
  const farD = (x, z) => {
    let m = 1e18;
    for (let i = 0; i < pts.length; i += 2) { const dx = x - pts[i], dz = z - pts[i + 1], e = dx * dx + dz * dz; if (e < m) m = e; }
    return Math.sqrt(m);
  };
  // pist uzaklığı: yakında distAt, ızgara kenarına doğru seyrek pist noktalarına uzaklığa yumuşak geçiş
  const effD = (x, z) => {
    const d = distAt(x, z);
    if (d < 480) return d;
    const f = farD(x, z);
    if (d > 1e8) return f;
    return d + (f - d) * sm(480, 640, d);
  };
  let maxR = 0;
  for (let i = 0; i < pts.length; i += 2) maxR = Math.max(maxR, Math.hypot(pts[i] - cx, pts[i + 1] - cz));
  let minR = 1e9;
  for (let k = 0, iz = 0; iz < GH; iz++) for (let ix = 0; ix < GW; ix++, k++) {
    if (cls[k] === 2 && dd[k] >= 240) minR = Math.min(minR, Math.hypot(gx0 + (ix + 0.5) * C - cx, gz0 + (iz + 0.5) * C - cz));
  }
  if (minR > 1e8) minR = maxR + 240;

  // ---- 2) tema yükseklik işlevleri (D: pist uzaklığı, D < 250 → 0)
  const warp = (x, z, s) => [x + s * N.fbm(x * 4.2e-4 + 3.1, z * 4.2e-4 - 1.7, 3), z + s * N.fbm(x * 4.2e-4 - 5.3, z * 4.2e-4 + 7.9, 3)];
  const terrace = (h, step, a, b) => { const t = h / step, k = Math.floor(t); return (k + sm(a, b, t - k)) * step; };
  let volc = null;
  if (id === 'kapadokya') {
    const a = R() * TAU, r = maxR + 2700;
    volc = { x: cx + Math.cos(a) * r, z: cz + Math.sin(a) * r, H: 950, Rv: 2500 };
  }
  const HF = {
    sehir(x, z, D) {
      const s = D - 250, [wx, wz] = warp(x, z, 320);
      const hills = 0.5 + 0.5 * N.fbm(wx / 430, wz / 430, 4);
      let h = 34 * sm(0, 520, s) * hills * hills;
      h += 125 * sm(250, 1700, s) * N.ridged(wx / 1000 + 5.2, wz / 1000, 4) * (0.4 + 0.6 * hills);
      const mass = sm(-0.35, 0.3, N.fbm(wx / 2600 - 2.2, wz / 2600 + 8.1, 2));
      h += 470 * sm(1000, 3200, s) * N.ridged(wx / 1800 - 3.3, wz / 1800 + 1.1, 5) * (0.35 + 0.65 * mass);
      return h;
    },
    sahil(x, z, D) {
      const s = D - 250, [wx, wz] = warp(x, z, 300);
      const hills = 0.5 + 0.5 * N.fbm(wx / 400, wz / 400, 4);
      let h = 36 * sm(0, 520, s) * hills * hills;
      h += 140 * sm(250, 1700, s) * N.ridged(wx / 950 + 2.1, wz / 950 - 4, 4) * (0.4 + 0.6 * hills);
      const mass = sm(-0.35, 0.3, N.fbm(wx / 2500 + 6.4, wz / 2500 - 3.3, 2));
      h += 400 * sm(1000, 3200, s) * N.ridged(wx / 1700 - 1.9, wz / 1700 + 7.7, 5) * (0.35 + 0.65 * mass);
      if (sea) { const L = 240 + 240 * (0.5 + 0.5 * N.n2(x / 1100, 3.7)); h *= 1 - sm(seaZ - 80 - L, seaZ - 80, z); }
      return h;
    },
    orman(x, z, D) {
      const s = D - 250, [wx, wz] = warp(x, z, 360);
      const hills = 0.5 + 0.5 * N.fbm(wx / 390, wz / 390, 5);
      let h = 62 * sm(0, 650, s) * Math.pow(hills, 1.3);
      h += 250 * sm(200, 1700, s) * N.ridged(wx / 950 - 6.1, wz / 950 + 2.4, 5) * (0.5 + 0.5 * hills);
      const mass = sm(-0.4, 0.3, N.fbm(wx / 2800 + 1.7, wz / 2800 - 9.2, 2));
      h += 860 * sm(900, 3100, s) * N.ridged(wx / 1700 + 4.4, wz / 1700 - 0.6, 6) * (0.45 + 0.55 * mass);
      return h;
    },
    kapadokya(x, z, D) {
      const s = D - 250, [wx, wz] = warp(x, z, 300), eN = sm(0, 600, s);
      const hills = 0.5 + 0.5 * N.fbm(wx / 520, wz / 520, 4);
      let h = 32 * eN * hills;
      h += 85 * sm(300, 1800, s) * (0.5 + 0.5 * N.fbm(wx / 1200 + 4.2, wz / 1200, 3));
      h += 230 * sm(1100, 3300, s) * N.ridged(wx / 1900 - 7.3, wz / 1900 + 3.8, 4);
      h += (terrace(h, 22, 0.5, 0.88) - h) * 0.85 * eN; // tüf mesaları: düz tepeler, dik basamaklar
      if (volc) {
        const dv = Math.hypot(x - volc.x, z - volc.z);
        if (dv < volc.Rv) {
          const t = 1 - dv / volc.Rv;
          h += volc.H * Math.pow(t, 1.9) * (0.82 + 0.3 * N.ridged(x / 650 + 9.1, z / 650 - 2.2, 3));
        }
      }
      return h;
    },
    kanyon(x, z, D) {
      const s = D - 250, [wx, wz] = warp(x, z, 300);
      const amp = 45 + 230 * sm(520, 1500, D);
      const p = D + amp * N.fbm(x / 650 + 1.3, z / 650 - 2.1, 3) + 32 * N.fbm(x / 170 - 4.4, z / 170 + 0.7, 2);
      let h = 50 * sm(390, 455, p) + 64 * sm(720, 800, p) + 95 * sm(1160, 1270, p) + 140 * sm(1820, 1960, p);
      h += 9 * (0.5 + 0.5 * N.fbm(x / 240, z / 240, 3)) * sm(420, 560, p);
      h *= sm(0, 170, s);
      const far = 360 * sm(1500, 3400, s) * N.ridged(wx / 1700 + 2.2, wz / 1700 - 5.5, 5);
      h += terrace(far, 38, 0.45, 0.85) * 0.8 + far * 0.2;
      return h;
    },
  };
  const hFn = HF[id];

  // ---- 3) kutupsal ızgara: dr = a + b·r (b = 2π/Na → hücreler yaklaşık kare)
  const Na = 2 * Math.round(([224, 288, 352][q] * (sea ? 1.22 : 1)) / 2);
  const bR = TAU / Na, aR = [6, 5.5, 5][q], k0 = aR / bR;
  const ra = Math.max(40, minR - 30), rb = maxR + 4150;
  const Nr = Math.ceil(Math.log((rb + k0) / (ra + k0)) / bR) + 1;
  const rr = new Float64Array(Nr);
  for (let i = 0; i < Nr; i++) rr[i] = (ra + k0) * Math.exp(bR * i) - k0;
  const NV = Nr * Na;
  const X = new Float32Array(NV), Z = new Float32Array(NV), Hh = new Float32Array(NV), Dv = new Float32Array(NV);
  const cosT = new Float64Array(Na), sinT = new Float64Array(Na);
  for (let j = 0; j < Na; j++) { cosT[j] = Math.cos(j * bR); sinT[j] = Math.sin(j * bR); }
  const snapZ = sea ? seaZ - 58 : Infinity;
  for (let i = 0, v = 0; i < Nr; i++) {
    const r = rr[i];
    for (let j = 0; j < Na; j++, v++) {
      const x = cx + r * cosT[j], z = cz + r * sinT[j];
      X[v] = x; Z[v] = z;
      if (z > snapZ) { Z[v] = snapZ; Dv[v] = 1e4; continue; }
      if (inside(x, z)) continue;
      const D = effD(x, z);
      Dv[v] = D;
      if (D <= 250) continue;
      Hh[v] = Math.max(0, hFn(x, z, D));
    }
  }
  // sahte ortam gölgesi için yumuşatılmış yükseklik (vadiler: Hb > H)
  const vi = (i, j) => i * Na + ((j + Na) % Na);
  let Hb = Float32Array.from(Hh);
  for (let it = 0; it < 4; it++) {
    const n = new Float32Array(NV);
    for (let i = 0; i < Nr; i++) for (let j = 0; j < Na; j++) {
      const v = vi(i, j), up = i < Nr - 1 ? vi(i + 1, j) : v, dn = i > 0 ? vi(i - 1, j) : v;
      n[v] = (Hb[v] * 2 + Hb[up] + Hb[dn] + Hb[vi(i, j + 1)] + Hb[vi(i, j - 1)]) / 6;
    }
    Hb = n;
  }

  // ---- 4) köşe öznitelikleri: normal, renk, uv (u: tabaka oranı, v: yükseklik)
  const ROCKS = [60, 110, 160][q];
  const NC = [110, 160, 200][q]; // kum şeridi ve deniz sütunları
  const SAND_ROWS = 6;
  const sandV = sea ? (NC + 1) * SAND_ROWS : 0;
  const totalV = NV + ROCKS * 60 + sandV;
  const pos = new Float32Array(totalV * 3), nor = new Float32Array(totalV * 3), col = new Float32Array(totalV * 3), uv = new Float32Array(totalV * 2);
  const L = (k) => lin(k);
  const dk = (a) => a.map((k) => k * 0.72); // zeminin gerçek ortalamasına yakın (zemin dokusu koyu lekeli)
  const cLow0 = dk(L(P.low[0])), cLow1 = dk(L(P.low[1])), cDry = dk(L(P.dry)), cVeg0 = L(P.veg[0]), cVeg1 = L(P.veg[1]), cSpeck = L(P.speck);
  const cRock = L(P.rock), cHigh = L(P.high), cHaze = L(P.haze), cSand = L(P.sand), cTalus = P.talus ? L(P.talus) : null;
  const cGround = L(th.grass).map((k) => k * 0.5); // zemin dokusunun ekranda görünen ortalaması
  const white = [1, 1, 1];
  const strataWhite = P.strataAmt >= 0.95; // tabaka rengini doku verir (köşe rengi beyaza gider)
  const c = [0, 0, 0], tmp = [0, 0, 0];
  for (let i = 0; i < Nr; i++) {
    const r = rr[i], drr = (i < Nr - 1 ? rr[i + 1] : rr[i]) - (i > 0 ? rr[i - 1] : rr[i]);
    for (let j = 0; j < Na; j++) {
      const v = i * Na + j, x = X[v], z = Z[v], h = Hh[v], D = Dv[v];
      pos[v * 3] = x; pos[v * 3 + 1] = h; pos[v * 3 + 2] = z;
      // normal: Tt × Tr
      const vu = i < Nr - 1 ? v + Na : v, vd = i > 0 ? v - Na : v, vl = vi(i, j - 1), vr = vi(i, j + 1);
      const rx = X[vu] - X[vd], ry = Hh[vu] - Hh[vd], rz = Z[vu] - Z[vd];
      const tx = X[vr] - X[vl], ty = Hh[vr] - Hh[vl], tz = Z[vr] - Z[vl];
      let nx = ty * rz - tz * ry, ny = tz * rx - tx * rz, nz = tx * ry - ty * rx;
      let nl = Math.hypot(nx, ny, nz);
      if (!(nl > 1e-6) || ny <= 0) { nx = 0; ny = 1; nz = 0; nl = 1; }
      nor[v * 3] = nx / nl; nor[v * 3 + 1] = ny / nl; nor[v * 3 + 2] = nz / nl;
      // eğim (|∇h|)
      const gr = drr > 0 ? ry / drr : 0, gt = (Hh[vr] - Hh[vl]) / (2 * r * bR);
      const slope = Math.hypot(gr, gt);
      // renk
      const n1 = N.fbm(x / 240, z / 240, 3), n2 = N.n2(x / 38, z / 38), n3 = N.fbm(x / 520 + 7.7, z / 520 - 3.1, 2);
      c[0] = cLow0[0]; c[1] = cLow0[1]; c[2] = cLow0[2];
      mixTo(c, cLow1, sm(-0.35, 0.35, n1));
      mixTo(c, cDry, 0.55 * sm(0.15, 0.45, n3) * (1 - sm(0.1, 0.3, slope)));
      const vegT = P.vegAmt + 0.9 * sm(0.1, 0.42, slope) + 0.55 * n3 + 0.4 * n1 + Math.min(0.3, Math.max(0, (Hb[v] - h) / 60));
      tmp[0] = cVeg0[0]; tmp[1] = cVeg0[1]; tmp[2] = cVeg0[2]; mixTo(tmp, cVeg1, sm(-0.3, 0.3, n2));
      mixTo(c, tmp, sm(0.3, 0.75, vegT));
      mixTo(c, cSpeck, P.speckAmt * sm(0.2, 0.55, n2) * (1 - sm(0.5, 0.9, slope)));
      if (cTalus) mixTo(c, cTalus, 0.7 * sm(0.12, 0.28, slope) * (1 - sm(0.45, 0.7, slope)));
      mixTo(c, cHigh, sm(P.highH[0], P.highH[1], h + 60 * n1));
      const rockT = sm(P.rockSlope[0], P.rockSlope[1], slope + 0.12 * n1);
      mixTo(c, strataWhite ? white : cRock, rockT);
      let u = P.strataAmt * rockT;
      // vadi kararması / sırt aydınlığı
      const val = Hb[v] - h;
      const ao = 1 - 0.3 * sm(0, 45, val) + 0.07 * sm(0, 45, -val);
      c[0] *= ao; c[1] *= ao; c[2] *= ao;
      // kıyıda kum
      if (sea) { const sb = sm(seaZ - 170, seaZ - 85, z); mixTo(c, cSand, sb); u *= 1 - sb; }
      // pist çevresindeki düz zemine geçiş
      const gb = 1 - sm(250, 620, D);
      mixTo(c, cGround, gb); u *= 1 - gb;
      // uzakta pus
      mixTo(c, cHaze, P.hazeAmt * sm(1200, 4300, D));
      col[v * 3] = c[0]; col[v * 3 + 1] = c[1]; col[v * 3 + 2] = c[2];
      uv[v * 2] = u;
      uv[v * 2 + 1] = (h + 5 * N.n2(x / 90, z / 90) + 0.035 * x + 0.02 * z + 9 * n3) / 150;
    }
  }
  // üçgenler (düz/boş olanlar atlanır)
  const idx = [];
  for (let i = 0; i < Nr - 1; i++) for (let j = 0; j < Na; j++) {
    const a = i * Na + j, b = i * Na + ((j + 1) % Na), c2 = a + Na, d = b + Na; // a=00, b=01, c2=10, d=11
    const ha = Hh[a], hb = Hh[b], hc = Hh[c2], hd = Hh[d];
    if (Math.max(ha, hb, hc) > 0.05) idx.push(a, b, c2);
    if (Math.max(hc, hb, hd) > 0.05) idx.push(c2, b, d);
  }

  // ---- 5) kaya çıkıntıları (yamaçlarda, köşe rengiyle; düz yüzlü)
  let vp = NV;
  {
    const ico = new THREE.IcosahedronGeometry(1, 0); // indekssiz, 60 köşe
    const ip = ico.attributes.position.array;
    const cr = L(P.rock), cr2 = mixTo(L(P.rock), L(P.high), 0.5);
    let placed = 0, tries = 0;
    while (placed < ROCKS && tries < ROCKS * 40) {
      tries++;
      const i = Math.floor(R() * Nr), j = Math.floor(R() * Na), v = i * Na + j;
      const D = Dv[v], h = Hh[v];
      if (D < 300 || D > 1700 || h < 3 || (sea && Z[v] > seaZ - 200)) continue;
      const size = 2.5 + R() * R() * 9, sx = size * (0.9 + R() * 0.6), sy = size * (0.45 + R() * 0.35), sz = size * (0.8 + R() * 0.5);
      const ang = R() * TAU, ca = Math.cos(ang), sa = Math.sin(ang), seed = R() * 50;
      const ox = X[v] + (R() - 0.5) * 12, oz = Z[v] + (R() - 0.5) * 12, oy = h - sy * 0.4;
      const base = mixTo([cr[0], cr[1], cr[2]], cr2, R() * 0.6);
      const k = 0.85 + R() * 0.25;
      const P3 = [];
      for (let t = 0; t < 60; t++) {
        const px = ip[t * 3], py = ip[t * 3 + 1], pz = ip[t * 3 + 2];
        const jit = 1 + 0.28 * N.n2(px * 1.9 + seed, pz * 1.9 + py * 2.3 + seed);
        const lx = px * sx * jit, ly = Math.max(py, -0.6) * sy * jit, lz = pz * sz * jit;
        P3.push([ox + lx * ca - lz * sa, oy + ly, oz + lx * sa + lz * ca, py]);
      }
      for (let f = 0; f < 20; f++) {
        const A = P3[f * 3], Bq = P3[f * 3 + 1], Cq = P3[f * 3 + 2];
        const ux = Bq[0] - A[0], uy = Bq[1] - A[1], uz = Bq[2] - A[2], wx = Cq[0] - A[0], wy = Cq[1] - A[1], wz = Cq[2] - A[2];
        let fx = uy * wz - uz * wy, fy = uz * wx - ux * wz, fz = ux * wy - uy * wx;
        const fl = Math.hypot(fx, fy, fz) || 1; fx /= fl; fy /= fl; fz /= fl;
        for (const Q of [A, Bq, Cq]) {
          pos[vp * 3] = Q[0]; pos[vp * 3 + 1] = Q[1]; pos[vp * 3 + 2] = Q[2];
          nor[vp * 3] = fx; nor[vp * 3 + 1] = fy; nor[vp * 3 + 2] = fz;
          const sh = k * (0.62 + 0.38 * (Q[3] + 1) / 2);
          col[vp * 3] = base[0] * sh; col[vp * 3 + 1] = base[1] * sh; col[vp * 3 + 2] = base[2] * sh;
          uv[vp * 2] = 0; uv[vp * 2 + 1] = 0;
          idx.push(vp); vp++;
        }
      }
      placed++;
    }
    ico.dispose();
  }

  // ---- 6) sahil: kum şeridi (arazi örgüsünde) + deniz + tekneler + adalar
  const shoreX = [], shoreZ = [];
  if (sea) {
    const X0 = cx - rb - 900, X1 = cx + rb + 900;
    for (let k = 0; k <= NC; k++) { const x = X0 + ((X1 - X0) * k) / NC; shoreX.push(x); shoreZ.push(seaZ + 8 + 7 * N.n2(x / 170, 7.7)); }
    const rowsOff = (x, r) => [-62 + 10 * N.n2(x / 90, 1.3), -48 + 5 * N.n2(x / 50, 4.1), -28, -11, -3, 0][r];
    const sandCols = [mixTo(L(P.sand), cGround, 0.55), L('#e3d4ab'), L('#dccb9f'), L('#d2c195'), L('#bca981'), L('#a99671')];
    const s0 = vp;
    for (let r = 0; r < SAND_ROWS; r++) for (let k = 0; k <= NC; k++) {
      const x = shoreX[k], n = 1 + 0.05 * N.n2(x / 30, r * 3.1);
      pos[vp * 3] = x; pos[vp * 3 + 1] = 0.05; pos[vp * 3 + 2] = shoreZ[k] + rowsOff(x, r);
      nor[vp * 3 + 1] = 1;
      const sc = sandCols[r];
      col[vp * 3] = sc[0] * n; col[vp * 3 + 1] = sc[1] * n; col[vp * 3 + 2] = sc[2] * n;
      vp++;
    }
    for (let r = 0; r < SAND_ROWS - 1; r++) for (let k = 0; k < NC; k++) {
      const a = s0 + r * (NC + 1) + k, b = a + 1, c2 = a + NC + 1, d = c2 + 1;
      idx.push(a, c2, b, b, c2, d);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos.subarray(0, vp * 3), 3));
  geo.setAttribute('normal', new THREE.BufferAttribute(nor.subarray(0, vp * 3), 3));
  geo.setAttribute('color', new THREE.BufferAttribute(col.subarray(0, vp * 3), 3));
  geo.setAttribute('uv', new THREE.BufferAttribute(uv.subarray(0, vp * 2), 2));
  geo.setIndex(new THREE.BufferAttribute(vp > 65535 ? new Uint32Array(idx) : new Uint16Array(idx), 1));
  geo.computeBoundingSphere();
  const tmat = new THREE.MeshLambertMaterial({ vertexColors: true, map: strataTexture(P.strata, R) });
  const terrain = new THREE.Mesh(geo, tmat);
  terrain.name = 'arazi-yuzey';
  terrain.castShadow = false; terrain.receiveShadow = false;
  root.add(terrain);

  if (sea) {
    // deniz: kıyıdan açığa turkuaz → koyu mavi, dalga/ışık dokusu
    const offs = [0, 5, 16, 40, 100, 240, 520, 1100, 2000, 3400, Math.max(3500, cz + rb + 2600 - seaZ)];
    const pal = ['#a6dcd2', '#6fc6c3', '#45afbb', '#3199b4', '#2885ab', '#21729e', '#1c6191', '#1a5787', '#195280', '#184f7c', '#184f7c'].map(L);
    const cWeed = L('#2b6b80');
    const nr = offs.length, nc = NC + 1;
    const sp = new Float32Array(nr * nc * 3), sc = new Float32Array(nr * nc * 3), su = new Float32Array(nr * nc * 2), sn = new Float32Array(nr * nc * 3);
    for (let r = 0, v = 0; r < nr; r++) for (let k = 0; k < nc; k++, v++) {
      const x = shoreX[k], z = shoreZ[k] + offs[r];
      sp[v * 3] = x; sp[v * 3 + 1] = 0.04; sp[v * 3 + 2] = z; sn[v * 3 + 1] = 1;
      const cc = [pal[r][0], pal[r][1], pal[r][2]];
      if (r >= 2 && r <= 5) mixTo(cc, cWeed, 0.55 * sm(0.1, 0.45, N.fbm(x / 160, z / 160, 2)));
      const n = (1 + 0.06 * N.n2(x / 400, z / 400)) / SEA_MUL;
      sc[v * 3] = cc[0] * n; sc[v * 3 + 1] = cc[1] * n; sc[v * 3 + 2] = cc[2] * n;
      su[v * 2] = x / 55; su[v * 2 + 1] = (z - seaZ) / 38;
    }
    const si = [];
    for (let r = 0; r < nr - 1; r++) for (let k = 0; k < nc - 1; k++) {
      const a = r * nc + k, b = a + 1, c2 = a + nc, d = c2 + 1;
      si.push(a, c2, b, b, c2, d);
    }
    const sg = new THREE.BufferGeometry();
    sg.setAttribute('position', new THREE.BufferAttribute(sp, 3));
    sg.setAttribute('normal', new THREE.BufferAttribute(sn, 3));
    sg.setAttribute('color', new THREE.BufferAttribute(sc, 3));
    sg.setAttribute('uv', new THREE.BufferAttribute(su, 2));
    sg.setIndex(si);
    sg.computeBoundingSphere();
    const seaMesh = new THREE.Mesh(sg, new THREE.MeshLambertMaterial({ vertexColors: true, map: waveTexture(R), depthWrite: false }));
    seaMesh.name = 'arazi-deniz';
    seaMesh.renderOrder = -4;
    root.add(seaMesh);
    const seaCol = (off) => { let r = 0; while (r < offs.length - 2 && offs[r + 1] < off) r++; const t = (off - offs[r]) / (offs[r + 1] - offs[r]); return mixTo([pal[r][0], pal[r][1], pal[r][2]], pal[r + 1], Math.min(1, t)); };
    root.add(boatsAndIslands({ R, N, B, cx, seaZ, q, seaCol, L }));
  }

  // ---- 7) heightAt: çizilen üçgenle aynı biçimde ızgaradan okur
  root.userData.heightAt = (x, z) => {
    const dx = x - cx, dz = z - cz, r = Math.sqrt(dx * dx + dz * dz);
    if (r <= ra || z > snapZ) return 0;
    let fi = Math.log((r + k0) / (ra + k0)) / bR;
    if (fi >= Nr - 1) fi = Nr - 1.0001;
    let fj = Math.atan2(dz, dx) / bR;
    if (fj < 0) fj += Na;
    const i = Math.floor(fi), j = Math.floor(fj) % Na, fu = fi - i, fv = fj - Math.floor(fj), j1 = (j + 1) % Na;
    const h00 = Hh[i * Na + j], h01 = Hh[i * Na + j1], h10 = Hh[(i + 1) * Na + j], h11 = Hh[(i + 1) * Na + j1];
    const h = fu + fv <= 1 ? h00 + fu * (h10 - h00) + fv * (h01 - h00) : h11 + (1 - fu) * (h01 - h11) + (1 - fv) * (h10 - h11);
    if (!(h > 0)) return 0;
    if (h < 0.8 && distAt(x, z) < 250) return 0;
    return h;
  };
  root.userData.tris = idx.length / 3;
  return root;
}

// ---------------------------------------------------------------------------
// tekneler (yelkenli, motorlu) ve açıktaki adalar: tek örgü, tek çizim
function boatsAndIslands({ R, N, B, cx, seaZ, q, seaCol, L }) {
  const P = [], Cc = [];
  const tri = (a, b, c, k) => { P.push(a[0], a[1], a[2], b[0], b[1], b[2], c[0], c[1], c[2]); for (let i = 0; i < 3; i++) Cc.push(k[0], k[1], k[2]); };
  const quad = (a, b, c, d, k) => { tri(a, b, c, k); tri(a, c, d, k); };
  const box = (T, x0, y0, z0, x1, y1, z1, k, kt) => {
    const p = (x, y, z) => T(x, y, z);
    const a = p(x0, y0, z0), b = p(x1, y0, z0), c = p(x1, y0, z1), d = p(x0, y0, z1);
    const e = p(x0, y1, z0), f = p(x1, y1, z0), g = p(x1, y1, z1), h = p(x0, y1, z1);
    quad(e, h, g, f, kt || k); quad(a, b, f, e, k); quad(b, c, g, f, k); quad(c, d, h, g, k); quad(d, a, e, h, k);
  };
  const white = L('#f4f5f3'), deck = L('#e2dccd'), mast = L('#c4c8cc'), sail = L('#fbfbf7'), jib = L('#eeeee8');
  const navy = L('#22385a'), blue = L('#2f6aa3'), red = L('#a8432f'), glass = L('#2a3440'), foam = L('#d9eeee');
  const nBoat = [5, 7, 9][q];
  for (let n = 0; n < nBoat; n++) {
    const motor = n % 4 === 3;
    const bx = B.minx - 500 + R() * (B.maxx - B.minx + 1000), off = 140 + Math.pow(R(), 1.4) * 1700, bz = seaZ + 16 + off;
    const ang = R() * TAU, ca = Math.cos(ang), sa = Math.sin(ang);
    const heel = motor ? 0 : (R() - 0.5) * 0.22, ch = Math.cos(heel), shl = Math.sin(heel);
    const s = motor ? 0.75 + R() * 0.2 : 0.85 + R() * 0.35;
    const T = (x, y, z) => { x *= s; y *= s; z *= s; const x2 = x * ch - y * shl, y2 = x * shl + y * ch; return [bx + x2 * ca + z * sa, Math.max(0.06, y2 + 0.04), bz - x2 * sa + z * ca]; };
    const hullC = motor ? white : [white, white, navy, blue, white][n % 5];
    // gövde: güverte ve omurga çizgisi, sivri baş
    const dk = motor ? 1.2 : 1.0, bt = -0.35;
    const D0 = T(0, dk, 5.6), DR = T(1.7, dk, 1.4), DSR = T(1.45, dk, -5.1), DSL = T(-1.45, dk, -5.1), DL = T(-1.7, dk, 1.4);
    const K0 = T(0, bt, 4.7), KR = T(1.05, bt, 1.2), KSR = T(0.85, bt, -4.8), KSL = T(-0.85, bt, -4.8), KL = T(-1.05, bt, 1.2);
    tri(D0, DR, DL, deck); quad(DL, DR, DSR, DSL, deck);
    quad(D0, K0, KR, DR, hullC); quad(DR, KR, KSR, DSR, hullC);
    quad(D0, DL, KL, K0, hullC); quad(DL, DSL, KSL, KL, hullC);
    quad(DSR, KSR, KSL, DSL, hullC);
    // su hattı köpüğü (gövde çevresinde ince açık şerit)
    const W0 = T(0, 0.02, 6.2), WR = T(2.1, 0.02, 1.4), WSR = T(1.8, 0.02, -5.6), WSL = T(-1.8, 0.02, -5.6), WL = T(-2.1, 0.02, 1.4);
    const sc0 = seaCol(off), fm = mixTo([foam[0], foam[1], foam[2]], sc0, 0.45);
    tri(W0, WR, WL, fm); quad(WL, WR, WSR, WSL, fm);
    if (motor) {
      box(T, -1.05, dk, -2.6, 1.05, dk + 1.25, 1.2, white, L('#e9ebec'));
      box(T, -1.0, dk + 0.55, 1.2, 1.0, dk + 1.15, 1.35, glass);
      // iz: kıçtan açılan iki açık şerit, uçta deniz rengine döner
      for (const sg of [-1, 1]) {
        const a = T(sg * 1.2, 0.03, -5.0), b = T(sg * 0.4, 0.03, -5.0), c = T(sg * 7, 0.03, -34), d = T(sg * 5.6, 0.03, -34);
        P.push(...a, ...b, ...c, ...a, ...c, ...d);
        for (const k of [foam, foam, sc0, foam, sc0, sc0]) Cc.push(k[0], k[1], k[2]);
      }
    } else {
      box(T, -0.85, dk, -2.4, 0.85, dk + 0.55, 0.9, white, L('#ececea'));
      box(T, -0.09, dk, 1.0, 0.09, dk + 14, 1.18, mast);
      box(T, -0.07, dk + 1.6, -3.8, 0.07, dk + 1.75, 1.1, mast);
      tri(T(0, dk + 1.9, 0.95), T(0, dk + 13.6, 0.95), T(0, dk + 1.9, -3.7), sail);
      tri(T(0, dk + 12.6, 1.25), T(0, dk + 1.5, 1.25), T(0, dk + 0.4, 5.3), jib);
      if (n % 3 === 1) box(T, -0.06, dk + 13.9, 1.05, 0.06, dk + 14.6, 1.12, red);
    }
  }
  // adalar: açıkta sisle silikleşen alçak tepeler
  const nIsl = [2, 3, 3][q];
  const cI0 = L('#7d7e57'), cI1 = L('#8f8565'), cI2 = L('#5f6a40');
  for (let n = 0; n < nIsl; n++) {
    const ix = cx + (n - (nIsl - 1) / 2) * 2600 + (R() - 0.5) * 1400, iz = seaZ + 1700 + R() * 1700;
    const Rx = 420 + R() * 480, Rz = Rx * (0.45 + R() * 0.35), H = 70 + R() * 120, rot = R() * 0.6 - 0.3;
    const NA = 26, NRr = 6, ring = [];
    for (let i = 0; i <= NRr; i++) {
      const row = [];
      for (let j = 0; j < NA; j++) {
        const a = (j / NA) * TAU, t = i / NRr, w = 1 + 0.18 * N.n2(Math.cos(a) * 2 + n * 7, Math.sin(a) * 2);
        const lx = Math.cos(a) * Rx * t * w, lz = Math.sin(a) * Rz * t * w;
        const x = ix + lx * Math.cos(rot) - lz * Math.sin(rot), z = iz + lx * Math.sin(rot) + lz * Math.cos(rot);
        const y = i === NRr ? 0 : H * Math.pow(1 - t * t, 1.4) * (0.75 + 0.4 * N.ridged(x / 300 + n, z / 300, 3));
        row.push([x, y, z, t]);
      }
      ring.push(row);
    }
    for (let i = 0; i < NRr; i++) for (let j = 0; j < NA; j++) {
      const j1 = (j + 1) % NA, a = ring[i][j], b = ring[i][j1], c = ring[i + 1][j], d = ring[i + 1][j1];
      const k = mixTo(mixTo([cI2[0], cI2[1], cI2[2]], cI0, a[3]), cI1, 0.5 + 0.5 * N.n2(a[0] / 200, a[2] / 200));
      tri(a, c, b, k); tri(b, c, d, k);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(Cc, 3));
  g.computeVertexNormals();
  g.computeBoundingSphere();
  const m = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }));
  m.name = 'arazi-tekneler';
  return m;
}

// ---------------------------------------------------------------------------
export async function preview({ q }) {
  const { TRACKS, buildTrack } = await import('../js/track.js');
  const { worldCtx } = await import('../js/world.js');
  const def = TRACKS.find((x) => x.id === q.get('pist')) || TRACKS[0];
  const ctx = worldCtx(buildTrack(def), q.get('kalite') || 'yuksek');
  const g = buildTerrain(ctx);
  // önizleme sahnesinin gri zemini derinlik yazdığı için: çim düzlemi ve deniz onun üstüne, arazi en sona
  const grass = new THREE.Mesh(new THREE.PlaneGeometry(ctx.groundSize, ctx.groundSize), new THREE.MeshLambertMaterial({ color: ctx.theme.grass, depthTest: false, depthWrite: false }));
  grass.rotation.x = -Math.PI / 2; grass.position.set(ctx.cx, 0, ctx.cz); grass.renderOrder = 1;
  g.add(grass);
  g.traverse((o) => {
    if (!o.isMesh || o === grass) return;
    if (o.name === 'arazi-deniz') { o.renderOrder = 2; o.material.depthTest = false; } else o.renderOrder = 3;
  });
  return g;
}
