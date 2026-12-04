// Viraj GP · MODEL: doğa nesneleri (ağaçlar, kaya, peri bacası)
// SÖZLEŞME (değiştirme): propGeo(kind) → BufferGeometry, birleşik, 'color' köşe renkli, taban y=0, orijin gövde ortası,
//  gerçek ölçek (metre). InstancedMesh ile yüzlerce/binlerce kez çizilir: tür başına ≲ 250 üçgen.
//  Malzeme dışarıda: MeshLambertMaterial({ vertexColors, flatShading: true }). Örnek rengi (0.8–1.1 gri) ile hafif ton farkı verilir.
//  KINDS listesindeki her tür desteklenmeli; temalar: sehir(round,cypress) kapadokya(poplar,olive,chimney)
//  sahil(cypress,olive) orman(pine) kanyon(pine,rock).
//  Ek tür: 'chimneys' (üç bacalı peri bacası kümesi) — istenirse kapadokya temasında 'chimney' ile karıştırılabilir.
//
// Yaklaşım: her parça (gövde, yaprak kütlesi, kaya...) ayrı kurulur, köşeleri tohumlu rastgeleyle hafifçe bozulur
// (çatlak olmasın diye önce aynı konumdaki köşeler birleştirilir), sonra yüz yüz boyanır: alt kısımlar koyu
// (sahte gölge), üst/güneşe bakan yüzler açık, her yüze küçük ton sapması. En sonda hepsi tek geometride birleşir.
import * as THREE from 'three';
import { mergeGeometries, mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';

export const KINDS = ['round', 'cypress', 'poplar', 'olive', 'pine', 'rock', 'chimney', 'chimneys'];

// ---------------------------------------------------------------------------
// yardımcılar

// tohumlu rastgele (mulberry32) → her çağrıda aynı model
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
const clamp01 = (x) => (x < 0 ? 0 : x > 1 ? 1 : x);
const C = (hex) => new THREE.Color(hex); // sRGB → doğrusal renk
const V = (x, y, z) => new THREE.Vector3(x, y, z);

// hazır three geometrisini bozulabilir hale getir: uv/normal at, aynı konumdaki köşeleri birleştir
function solid(geo) {
  geo.deleteAttribute('uv');
  geo.deleteAttribute('normal');
  return mergeVertices(geo, 1e-4);
}

// köşe başına dönüşüm (birleştirilmiş geometride → dikiş açılmaz)
function warp(geo, fn) {
  const p = geo.attributes.position, v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); fn(v, i); p.setXYZ(i, v.x, v.y, v.z); }
  return geo;
}

// boya: indekssiz geometride her yüz için fn(renk, köşe, yüzMerkezi, yüzNormali, yüzRastgelesi)
const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _c = new THREE.Vector3();
const _cen = new THREE.Vector3(), _nor = new THREE.Vector3(), _e1 = new THREE.Vector3(), _e2 = new THREE.Vector3();
const _col = new THREE.Color();
function paint(geo, seed, fn) {
  const g = geo.index ? geo.toNonIndexed() : geo;
  g.computeVertexNormals();
  const p = g.attributes.position, n = p.count, arr = new Float32Array(n * 3), R = rng(seed);
  const vs = [_a, _b, _c];
  for (let f = 0; f < n; f += 3) {
    _a.fromBufferAttribute(p, f); _b.fromBufferAttribute(p, f + 1); _c.fromBufferAttribute(p, f + 2);
    _cen.copy(_a).add(_b).add(_c).multiplyScalar(1 / 3);
    _nor.crossVectors(_e1.subVectors(_b, _a), _e2.subVectors(_c, _a)).normalize();
    const r = R();
    for (let k = 0; k < 3; k++) {
      fn(_col, vs[k], _cen, _nor, r);
      arr[(f + k) * 3] = _col.r; arr[(f + k) * 3 + 1] = _col.g; arr[(f + k) * 3 + 2] = _col.b;
    }
  }
  g.setAttribute('color', new THREE.BufferAttribute(arr, 3));
  return g;
}

// yaprak boyası: alttan üste koyu→ana→açık, güneşe bakan (üst) yüzler daha açık, yüz başına hafif sapma
function leafPaint({ dark, base, light, y0, y1, jit = 0.1, sun = 0.35 }) {
  return (out, v, cen, n, r) => {
    const t = clamp01((v.y - y0) / (y1 - y0));
    if (t < 0.5) out.copy(dark).lerp(base, t * 2); else out.copy(base).lerp(light, (t - 0.5) * 2 * 0.6);
    out.lerp(light, Math.max(0, n.y) * sun * (0.4 + 0.6 * t));
    out.multiplyScalar(1 + (r - 0.5) * 2 * jit);
  };
}
// gövde/kabuk boyası: dipte biraz koyu
function barkPaint(col, h, jit = 0.08) {
  return (out, v, cen, n, r) => {
    out.copy(col).multiplyScalar((0.72 + 0.28 * clamp01(v.y / h)) * (1 + (r - 0.5) * 2 * jit));
  };
}

// iki nokta arasında konik dal/gövde (açık uçlu silindir, s kenar)
function limb(from, to, r0, r1, s = 5) {
  const dir = new THREE.Vector3().subVectors(to, from), len = dir.length();
  const g = new THREE.CylinderGeometry(r1, r0, len, s, 1, true);
  g.deleteAttribute('uv');
  g.translate(0, len / 2, 0);
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize()));
  g.translate(from.x, from.y, from.z);
  return g;
}

// bozulmuş ikosahedron kütle (yaprak öbeği, kaya)
function blob(r, detail, { s = [1, 1, 1], at = [0, 0, 0], amp = 0.15, seed = 1, rotY = 0 } = {}) {
  const g = solid(new THREE.IcosahedronGeometry(r, detail));
  const R = rng(seed);
  warp(g, (v) => {
    v.multiplyScalar(1 + (R() - 0.5) * 2 * amp);
    v.set(v.x * s[0], v.y * s[1], v.z * s[2]);
  });
  if (rotY) g.rotateY(rotY);
  g.translate(at[0], at[1], at[2]);
  return g;
}

// dönel gövde (kendi torna geometrimiz): prof = [[y, r], ...] alttan üste; r = 0 → kutup noktası.
// Her halka yarım dilim kaydırılır (twist) → üçgenler zikzak dizilir, daha doğal yüzey. jr/jy: yarıçap/yükseklik sapması.
// bend(y) → [dx, dz]: gövdeyi eğmek için; wob: halka merkezini yarıçapla orantılı rastgele kaydırır (tırtıklı siluet). Sonuç indekssiz, dışa bakan üçgenler.
function lathe(prof, seg, { twist = 0.5, jr = 0, jy = 0, seed = 1, phase = 0, bend = null, wob = 0 } = {}) {
  const R = rng(seed);
  const rings = prof.map(([y, r], i) => {
    const off = bend ? bend(y) : [0, 0];
    if (wob && r) { off[0] += (R() - 0.5) * 2 * wob * r; off[1] += (R() - 0.5) * 2 * wob * r; }
    if (r === 0) return [new THREE.Vector3(off[0], y, off[1])];
    const pts = [];
    for (let j = 0; j < seg; j++) {
      const th = ((j + twist * i + phase) / seg) * Math.PI * 2;
      const rr = r * (1 + (R() - 0.5) * 2 * jr), yy = y + (R() - 0.5) * 2 * jy;
      pts.push(new THREE.Vector3(Math.sin(th) * rr + off[0], yy, Math.cos(th) * rr + off[1]));
    }
    return pts;
  });
  const pos = [];
  const tri = (p, q, s) => pos.push(p.x, p.y, p.z, q.x, q.y, q.z, s.x, s.y, s.z);
  for (let i = 0; i < rings.length - 1; i++) {
    const A = rings[i], B = rings[i + 1];
    if (A.length === 1) { for (let j = 0; j < seg; j++) tri(A[0], B[(j + 1) % seg], B[j]); continue; }
    if (B.length === 1) { for (let j = 0; j < seg; j++) tri(A[j], A[(j + 1) % seg], B[0]); continue; }
    for (let j = 0; j < seg; j++) {
      const j1 = (j + 1) % seg;
      tri(A[j], A[j1], B[j]);
      tri(B[j], A[j1], B[j1]);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  return g;
}

// çam katı: üstte sivri uç, altta sarkık yıldız kenar (uç dallar aşağıda, aralar yukarıda), altı içbükey kapalı
function tier(yb, h, r, N, seed, phase) {
  const R = rng(seed), top = V((R() - 0.5) * 0.15, yb + h, (R() - 0.5) * 0.15), under = V(0, yb + h * 0.32, 0);
  const E = [];
  for (let j = 0; j < N; j++) {
    const th = ((j + phase) / N) * Math.PI * 2, tip = j % 2 === 0;
    const rr = r * (tip ? 1 + (R() - 0.5) * 0.16 : 0.74 + (R() - 0.5) * 0.1);
    E.push(V(Math.sin(th) * rr, yb + (tip ? (R() - 0.5) * 0.2 : h * 0.16), Math.cos(th) * rr));
  }
  const pos = [];
  const tri = (p, q, s) => pos.push(p.x, p.y, p.z, q.x, q.y, q.z, s.x, s.y, s.z);
  for (let j = 0; j < N; j++) {
    const j1 = (j + 1) % N;
    tri(E[j], E[j1], top); // dış yüz
    tri(under, E[j1], E[j]); // alt yüz (aşağıdan görünür)
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  return g;
}

// ---------------------------------------------------------------------------
// türler

// yuvarlak taçlı yapraklı ağaç (çınar/ıhlamur), ~10 m
function roundTree() {
  const P = [], bark = C('#5d4330');
  const trunk = limb(V(0, 0, 0), V(0.1, 3.8, 0), 0.42, 0.28, 6);
  const b1 = limb(V(0.05, 2.9, 0), V(1.5, 5.0, 0.4), 0.2, 0.1, 4);
  const b2 = limb(V(0.05, 3.2, 0), V(-1.2, 5.2, -0.7), 0.18, 0.09, 4);
  for (const g of [trunk, b1, b2]) P.push(paint(g, 11, barkPaint(bark, 5)));
  const leaf = leafPaint({ dark: C('#24461d'), base: C('#3f7430'), light: C('#86b04e'), y0: 4.0, y1: 9.6, jit: 0.1 });
  P.push(paint(blob(3.0, 1, { s: [1.05, 0.86, 1], at: [0.1, 6.7, 0], amp: 0.13, seed: 3 }), 21, leaf));
  const lumps = [[2.1, 6.0, 0.7, 1.75], [-1.9, 6.2, -0.9, 1.85], [0.4, 8.5, -0.3, 1.65], [-0.3, 5.7, 2.0, 1.55]];
  lumps.forEach(([x, y, z, r], i) => P.push(paint(blob(r, 0, { at: [x, y, z], amp: 0.12, seed: 30 + i, rotY: i }), 40 + i, leaf)));
  return P;
}

// servi: dar, sivri alev biçimli sütun, koyu yeşil, ~12 m
function cypress() {
  const P = [];
  P.push(paint(limb(V(0, 0, 0), V(0, 1.4, 0), 0.26, 0.2, 5), 12, barkPaint(C('#4e3a2a'), 1.4)));
  const prof = [[0.7, 0], [0.9, 0.75], [2.2, 1.25], [4.2, 1.38], [6.4, 1.2], [8.5, 0.9], [10.3, 0.55], [11.5, 0.25], [12.3, 0]];
  const g = lathe(prof, 8, { jr: 0.13, jy: 0.15, wob: 0.06, seed: 7, bend: (y) => [Math.pow(y / 12.3, 3) * 0.45, 0] });
  P.push(paint(g, 22, leafPaint({ dark: C('#173419'), base: C('#29582c'), light: C('#5a8a42'), y0: 0.8, y1: 12, jit: 0.12, sun: 0.3 })));
  return P;
}

// kavak: uzun, dolgun sütun, sarımsı açık yeşil, gövdesi dipte görünür, ~13.5 m
function poplar() {
  const P = [];
  P.push(paint(limb(V(0, 0, 0), V(0, 2.8, 0), 0.3, 0.22, 6), 13, barkPaint(C('#857565'), 2.8)));
  // halkalar sırayla biraz şişip daralır ve merkezleri kayar → yapraklı, tırtıklı siluet
  const prof = [[1.5, 0], [1.8, 1.0], [3.0, 1.75], [4.6, 1.85], [6.2, 2.05], [7.9, 1.8], [9.6, 1.75], [11.2, 1.25], [12.6, 0.7], [13.7, 0]];
  const g = lathe(prof, 8, { jr: 0.16, jy: 0.22, wob: 0.09, seed: 9, phase: 0.3 });
  P.push(paint(g, 23, leafPaint({ dark: C('#3d5b21'), base: C('#6f9234'), light: C('#b6c95a'), y0: 1.8, y1: 13.4, jit: 0.13 })));
  return P;
}

// zeytin: kısa, kalın, çatallı gümüşi-kahve gövde; alçak, yuvarlakça, öbek öbek gümüşi yeşil taç, ~6 m
function olive() {
  const P = [], bark = barkPaint(C('#665a4c'), 2.6, 0.1);
  P.push(paint(limb(V(0, 0, 0), V(0.15, 1.0, 0.05), 0.6, 0.4, 6), 14, bark));
  // dallar taç öbeklerinin içinde biter (uçları görünmesin)
  const stems = [[V(0.15, 0.85, 0.05), V(1.35, 3.0, 0.45), 0.32], [V(0.1, 0.9, 0), V(-1.2, 3.1, -0.55), 0.3], [V(0.15, 0.9, 0.1), V(0.1, 3.4, 1.0), 0.22]];
  stems.forEach(([a, b, r], i) => P.push(paint(limb(a, b, r, r * 0.55, 5), 15 + i, bark)));
  const leaf = leafPaint({ dark: C('#38452f'), base: C('#66785a'), light: C('#adb99c'), y0: 2.0, y1: 5.4, jit: 0.12, sun: 0.45 });
  // taç: alt halkada 6, üstte 2 öbek → yuvarlakça kubbe, kenarlarda aralıklı
  const R = rng(77), clumps = [[0.3, 4.4, 0.2, 1.25], [-0.6, 4.1, -0.6, 1.1]];
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + R() * 0.45, d = 1.55 + R() * 0.55;
    clumps.push([Math.sin(a) * d, 3.0 + R() * 0.7, Math.cos(a) * d, 1.15 + R() * 0.3]);
  }
  clumps.forEach(([x, y, z, r], i) => P.push(paint(blob(r, 0, { s: [1.15, 0.86, 1.15], at: [x, y, z], amp: 0.16, seed: 70 + i, rotY: i * 1.3 }), 80 + i, leaf)));
  P.forEach((g) => g.scale(1.13, 1.13, 1.13)); // ~6 m
  return P;
}

// çam/ladin: altı katlı sarkık dallı koni, koyu mavimsi yeşil, ~12.5 m (orman temasında 1500 örnek → ucuz tutuldu)
function pine() {
  const P = [];
  P.push(paint(limb(V(0, 0, 0), V(0, 3.2, 0), 0.32, 0.22, 6), 16, barkPaint(C('#5a3b29'), 2.2)));
  const tiers = [[1.9, 4.0, 3.3], [3.7, 3.7, 2.8], [5.4, 3.3, 2.3], [7.0, 3.0, 1.8], [8.5, 2.7, 1.3], [9.8, 2.7, 0.8]];
  const dark = C('#132a1a'), base = C('#21472c'), light = C('#3f6d43');
  tiers.forEach(([yb, h, r], k) => {
    const g = tier(yb, h, r, 10, 100 + k, k * 0.37);
    P.push(paint(g, 120 + k, (out, v, cen, n, rr) => {
      if (n.y < -0.05) { out.copy(dark).multiplyScalar(0.8 + rr * 0.2); return; } // katın altı: gölgede
      const t = clamp01((v.y - yb) / h); // kat içinde: kenar koyu, uç açık
      out.copy(dark).lerp(base, 0.35 + 0.65 * t).lerp(light, (k / 5) * 0.35 + Math.max(0, n.y) * 0.25);
      out.multiplyScalar(1 + (rr - 0.5) * 0.18);
    }));
  });
  return P;
}

// kanyon kayası kümesi: kızıl-kahve, katmanlı kumtaşı bloklar (yatay halkalar = tabakalar, aralarda çıkıntı/basamak),
// düz tepeli; dibine dökülmüş iki küçük taş. Ana blok ~4.5 m genişlik, ~2.6 m yükseklik
function rockCluster() {
  const P = [];
  const bands = [C('#8f4327'), C('#c77a46'), C('#a24f2c'), C('#cf9058')], top = C('#d8a676');
  // basamaklı profil [y, r] (birim); tabakalar halka halka boyanır
  const slab = (prof, seg, w, h, at, rotY, seed) => {
    const ys = prof.map((p) => p[0] * h);
    const g = lathe(prof.map(([y, r]) => [y * h, r * w]), seg, { twist: 0, jr: 0.15, jy: 0.03, wob: 0.05, seed, phase: (seed % 7) / 7 });
    g.scale(1.25, 1, 0.88); g.rotateZ(0.07); g.rotateY(rotY); // tabakalar hafif eğik
    warp(g, (v) => { v.y -= 0.12; if (v.y < 0) v.y = 0; }); // tabanı zemine oturt
    g.translate(at[0], 0, at[1]);
    return paint(g, seed + 1, (out, v, cen, n, r) => {
      let i = 0;
      while (i < ys.length - 2 && cen.y > ys[i + 1]) i++;
      out.copy(bands[((i >> 1) + seed) & 3]); // tek sıradaki ince halkalar basamak yüzleri
      if (n.y > 0.6) out.lerp(top, 0.6); // basamak ve tepe yüzeyleri tozlu açık
      out.multiplyScalar((0.75 + 0.25 * clamp01(cen.y / ys[ys.length - 1])) * (1 + (r - 0.5) * 0.14));
    });
  };
  const big = [[0, 1], [0.32, 0.97], [0.36, 0.84], [0.7, 0.8], [0.74, 0.64], [0.98, 0.56], [1, 0]];
  const mid = [[0, 1], [0.45, 0.9], [0.5, 0.72], [0.96, 0.62], [1, 0]];
  P.push(slab(big, 7, 1.75, 2.7, [0, 0], 0.3, 201));
  P.push(slab(mid, 6, 1.1, 1.55, [2.35, 1.1], 1.1, 206));
  // dökülmüş taşlar
  const stone = (r, s, at, seed) => {
    const g = blob(r, 0, { s, amp: 0.2, seed, rotY: seed });
    warp(g, (v) => { v.y += r * s[1] * 0.7; if (v.y < 0) v.y = 0; });
    g.translate(at[0], 0, at[1]);
    return paint(g, seed + 1, (out, v, cen, n, rr) => {
      out.copy(bands[seed & 3]).lerp(top, Math.max(0, n.y) * 0.4);
      out.multiplyScalar(0.8 + rr * 0.25);
    });
  };
  P.push(stone(0.7, [1.3, 0.75, 1.0], [-2.3, 0.9], 211));
  P.push(stone(0.5, [1.0, 0.8, 1.2], [0.8, -2.0], 214));
  return P;
}

// tek peri bacası (gövde + bazalt şapka). h: gövde boyu, s: gövde kenar sayısı
function fairyChimney(P, { x = 0, z = 0, h = 12.6, r = 3.4, s = 8, seed = 1, cap = 1, lean = [0, 0] }) {
  const k = h / 12.6;
  const bend = (y) => [x + lean[0] * Math.pow(y / h, 2), z + lean[1] * Math.pow(y / h, 2)];
  // içbükey profil: geniş etek → ince sütun → dar boyun (y/h, r/r0)
  const pr = s >= 8
    ? [[0, 1], [0.06, 0.76], [0.18, 0.55], [0.4, 0.42], [0.68, 0.35], [0.88, 0.3], [1, 0.23]]
    : [[0, 1], [0.08, 0.7], [0.3, 0.45], [0.7, 0.33], [1, 0.24]];
  const prof = pr.map(([a, b]) => [a * h, b * r]);
  const body = lathe(prof, s, { jr: 0.09, jy: 0.12 * k, seed, bend });
  const tuff = [C('#e8d6b4'), C('#dcc29a'), C('#e3caa4')], foot = C('#c9a47c');
  P.push(paint(body, seed + 1, (out, v, cen, n, rr) => {
    const t = clamp01(v.y / h);
    out.copy(tuff[Math.floor(cen.y / (1.6 * k) + rr * 0.4) % 3]); // tüf katmanları
    out.lerp(foot, (1 - t) * (1 - t) * 0.7); // dipte pembemsi-turuncu, erozyon tozu
    out.multiplyScalar(1 + (rr - 0.5) * 0.08);
  }));
  if (!cap) return;
  // mantar şapka: boyundan geniş, alttan hafif dışbükey, üstü yuvarlakça
  const cr = r * 0.56 * cap, ch = 2.1 * cap, y0 = h - 0.2 * k;
  const cp = s >= 8
    ? [[y0, 0], [y0 + 0.3 * cap, cr], [y0 + ch * 0.5, cr * 0.84], [y0 + ch * 0.85, cr * 0.42], [y0 + ch, 0]]
    : [[y0, 0], [y0 + 0.3 * cap, cr], [y0 + ch * 0.6, cr * 0.7], [y0 + ch, 0]];
  const top = bend(h);
  const g = lathe(cp, s, { jr: 0.14, jy: 0.12, seed: seed + 5, phase: 0.25 });
  // şapkayı hafif yatık oturt
  g.translate(0, -y0, 0); g.rotateX(0.12 * (seed % 3 - 1)); g.rotateZ(0.1); g.translate(top[0], y0, top[1]);
  const basalt = C('#4b403a'), basalt2 = C('#64554a');
  P.push(paint(g, seed + 6, (out, v, cen, n, rr) => {
    out.copy(basalt).lerp(basalt2, rr * 0.8);
    if (n.y < -0.1) out.multiplyScalar(0.7);
  }));
}

// peri bacası: büyük şapkalı baca + yanında daha kısa şapkalı ikinci baca + aralarında tüf tepeciği, ~15 m
function chimneyTwin() {
  const P = [];
  fairyChimney(P, { h: 13.2, r: 3.4, s: 8, seed: 301, lean: [0, 0.3] });
  fairyChimney(P, { x: 3.7, z: 1.6, h: 8.6, r: 2.3, s: 6, seed: 311, cap: 0.8, lean: [0.5, 0.2] });
  // ortak tüf tepeciği (iki gövdeyi tabanda bağlar)
  const mound = lathe([[0, 3.9], [1.5, 2.6], [2.8, 0]], 7, { jr: 0.08, jy: 0.1, seed: 321 });
  mound.translate(1.8, 0, 0.8);
  const tc = C('#cfab82');
  P.push(paint(mound, 322, (out, v, cen, n, rr) => out.copy(tc).multiplyScalar(0.92 + rr * 0.14)));
  return P;
}

// üç bacalı küme (ek tür): uzun + orta + şapkası düşmüş kısa koni
function chimneyTrio() {
  const P = [];
  fairyChimney(P, { h: 14.5, r: 3.2, s: 7, seed: 401, lean: [0.2, 0.3] });
  fairyChimney(P, { x: 3.9, z: -1.6, h: 10.2, r: 2.5, s: 6, seed: 411, cap: 0.9, lean: [0.5, -0.2] });
  fairyChimney(P, { x: -1.6, z: 3.6, h: 6.4, r: 2.1, s: 6, seed: 421, cap: 0 });
  return P;
}

const BUILD = { round: roundTree, cypress, poplar, olive, pine, rock: rockCluster, chimney: chimneyTwin, chimneys: chimneyTrio };
const cache = new Map();

// tür → birleşik, köşe renkli BufferGeometry (position, normal, color; indekssiz)
export function propGeo(kind) {
  const make = BUILD[kind] || BUILD.round;
  const g = mergeGeometries(make(), false);
  // sapma/eğim yüzünden zeminin altına taşan köşeleri tabana çek (taban tam y=0)
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) if (p.getY(i) < 0) p.setY(i, 0);
  g.computeVertexNormals();
  g.computeBoundingBox(); g.computeBoundingSphere();
  return g;
}

// önizleme: bütün türler yan yana; &tur=pine tek tür; &orman=pine ile oyundaki gibi rastgele döndürülmüş/ölçeklenmiş örnekler
export async function preview({ q }) {
  const g = new THREE.Group();
  const mat = new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true });
  const forest = q.get('orman');
  if (forest) {
    const geo = propGeo(forest), n = +(q.get('n') || 60), R = rng(5);
    const im = new THREE.InstancedMesh(geo, mat, n);
    const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), S = new THREE.Vector3(), Pv = new THREE.Vector3(), Y = new THREE.Vector3(0, 1, 0), col = new THREE.Color();
    const side = Math.ceil(Math.sqrt(n)), gap = geo.boundingSphere.radius * 1.6;
    for (let i = 0; i < n; i++) {
      const sc = 0.9 + R() * 0.6;
      Q.setFromAxisAngle(Y, R() * Math.PI * 2);
      S.set(sc * (0.85 + R() * 0.3), sc, sc * (0.85 + R() * 0.3));
      Pv.set(((i % side) - side / 2 + R() * 0.6) * gap, 0, (Math.floor(i / side) - side / 2 + R() * 0.6) * gap);
      M.compose(Pv, Q, S); im.setMatrixAt(i, M);
      im.setColorAt(i, col.setHSL(0, 0, 0.82 + R() * 0.3));
    }
    g.add(im);
    return g;
  }
  const only = q.get('tur');
  const list = only ? [only] : KINDS;
  let x = 0;
  list.forEach((k) => {
    const geo = propGeo(k), bb = geo.boundingBox, m = new THREE.Mesh(geo, mat);
    x += -bb.min.x; m.position.x = x; x += bb.max.x + 3;
    g.add(m);
  });
  g.children.forEach((m) => (m.position.x -= x / 2));
  return g;
}
