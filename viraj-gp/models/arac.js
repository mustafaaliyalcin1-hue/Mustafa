// Viraj GP · MODEL: tek kişilik yarış aracı gövdesi
// SÖZLEŞME (değiştirme): burun +Z, yukarı +Y, aracın sağı -X. Zemin y=0. Boy ~5.6 m (z -2.8…+2.8), en ≤ 2.0 m.
//  buildBody(team, helmet) → BufferGeometry: birleşik, 'color' köşe renkli, normalli. Tekerlek İÇERMEZ.
//  buildFlap(team) → BufferGeometry: arka kanat flapı, pivot orijinde (DRS'te X ekseninde döner), FLAP_POS'a konur.
//  WHEELS: tekerlek merkezleri (yarıçap 0.36). team = { c1, c2, c3 } (onaltılık renk).
//  Malzeme dışarıda: MeshStandardMaterial({ vertexColors, roughness .36, metalness .18, envMap }).
//
// Yapım: gövde parçaları kesitlerden "loft" ile örülür. Her kesit renkli açıklıklardan (span) oluşur;
// açıklık sınırlarında nokta kopyalanır: boya çizgileri keskin, gölgelendirme yumuşak kalır.
// Parçalar: ince uzun burun, 4 elemanlı ön kanat (iç bölüm alçak, dışa doğru yükselip uç plakasına kıvrılır),
// kokpit (kask + kask şeridi + vizör, baş dayamaları, direksiyon), halo, aşağı eğimli yan gövdeler (yüksek ağız,
// derin alt kesim, üstte panjur yarıkları), motor kapağı + soğutma çıkışı, hava girişi, yüzgeç, T-kamera, anten,
// pitot, burun kameraları, aynalar, zemin (kenar dudağı, çitler, yan kanatçık), difüzör, kiriş kanat,
// arka kanat (uç plakaları + yağmur ışıkları), ince süspansiyon kolları.
// Boya: c1 ana renk; c2 şerit (burun sırtı → kokpit kenarı, yan gövdede alttan yukarı kıvrılan şerit, motor kapağı
// sırtı, yüzgeç ve uç plakası üstü, flap); c3 ince ayırma çizgisi ve vurgular; alt kısımlar ve aerodinamik
// parçalar karbon. Sonda köşe renklerine sahte ortam gölgesi (AO) işlenir: araç üstten bir yükseklik haritasına
// çizilir, her köşeden birkaç yöne ışın yürütülür; sonuç ilk çağrıda hesaplanıp önbelleğe alınır.
// Yaklaşık 8.5 bin üçgen (gövde), flap ~230.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const col = (c) => (c instanceof THREE.Color ? c : new THREE.Color(c));
const CARBON = col('#1b1d22'), CARBON2 = col('#25282e'), DARK = col('#0a0b0d'), TUB = col('#121317');
const FOAM = col('#26292f'), METAL = col('#8c9299'), GLASS = col('#9fb1c2'), VISOR = col('#0d1219'), LENS = col('#2c3a48');
const RED = new THREE.Color(2.6, 0.1, 0.07); // yağmur ışığı: 1'in üstündeki renk ışıkta "yanıyor" gibi görünür

// ---------- yardımcılar ----------

// indekssiz yap, tek renge boya (normaller korunur, uv vb. atılır)
function paint(geo, c) {
  const g = geo.index ? geo.toNonIndexed() : geo;
  if (!g.attributes.normal) g.computeVertexNormals();
  const n = g.attributes.position.count, a = new Float32Array(n * 3), k = col(c);
  for (let i = 0; i < n; i++) { a[i * 3] = k.r; a[i * 3 + 1] = k.g; a[i * 3 + 2] = k.b; }
  g.setAttribute('color', new THREE.BufferAttribute(a, 3));
  for (const key of Object.keys(g.attributes)) if (key !== 'position' && key !== 'normal' && key !== 'color') g.deleteAttribute(key);
  return g;
}
// yüz başına boya: fn(merkez, yüz normali) → renk (sınırlar üçgen kenarlarında keskin kalır)
function paintFace(geo, fn) {
  const g = paint(geo, DARK), p = g.attributes.position, c = g.attributes.color.array;
  const A = new THREE.Vector3(), B = new THREE.Vector3(), C = new THREE.Vector3(), M = new THREE.Vector3();
  for (let t = 0; t < p.count; t += 3) {
    A.fromBufferAttribute(p, t); B.fromBufferAttribute(p, t + 1); C.fromBufferAttribute(p, t + 2);
    M.copy(A).add(B).add(C).multiplyScalar(1 / 3);
    B.sub(A); C.sub(A); B.cross(C).normalize();
    const k = col(fn(M, B));
    for (let i = 0; i < 3; i++) c.set([k.r, k.g, k.b], (t + i) * 3);
  }
  return g;
}

// X'e göre ayna (indekssiz geometri; sarım yönü düzeltilir)
function mirrorX(g) {
  const m = g.clone();
  m.scale(-1, 1, 1);
  for (const key of Object.keys(m.attributes)) {
    const at = m.attributes[key], s = at.itemSize, ar = at.array;
    for (let i = 0; i < at.count; i += 3) for (let j = 0; j < s; j++) {
      const t = ar[(i + 1) * s + j]; ar[(i + 1) * s + j] = ar[(i + 2) * s + j]; ar[(i + 2) * s + j] = t;
    }
  }
  return m;
}

// monoton kübik ara değer (Fritsch–Carlson); anahtarlar [t, değer]
function curve(keys) {
  const k = keys.slice().sort((a, b) => a[0] - b[0]);
  const n = k.length, t = k.map((e) => e[0]), v = k.map((e) => e[1]), d = [], m = [];
  if (n === 1) return () => v[0];
  for (let i = 0; i < n - 1; i++) d.push((v[i + 1] - v[i]) / (t[i + 1] - t[i]));
  m[0] = d[0]; m[n - 1] = d[n - 2];
  for (let i = 1; i < n - 1; i++) m[i] = d[i - 1] * d[i] <= 0 ? 0 : (d[i - 1] + d[i]) / 2;
  for (let i = 0; i < n - 1; i++) {
    if (d[i] === 0) { m[i] = 0; m[i + 1] = 0; continue; }
    const a = m[i] / d[i], b = m[i + 1] / d[i], s = a * a + b * b;
    if (s > 9) { const q = 3 / Math.sqrt(s); m[i] = q * a * d[i]; m[i + 1] = q * b * d[i]; }
  }
  return (x) => {
    if (x <= t[0]) return v[0];
    if (x >= t[n - 1]) return v[n - 1];
    let i = 0; while (x > t[i + 1]) i++;
    const h = t[i + 1] - t[i], s = (x - t[i]) / h, s2 = s * s, s3 = s2 * s;
    return (2 * s3 - 3 * s2 + 1) * v[i] + (s3 - 2 * s2 + s) * h * m[i] + (-2 * s3 + 3 * s2) * v[i + 1] + (s3 - s2) * h * m[i + 1];
  };
}
const curves = (o) => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, typeof v === 'number' ? () => v : curve(v)]));
const arc = (f, a1, a2, n) => { const o = []; for (let i = 0; i < n; i++) o.push(f(a1 + ((a2 - a1) * i) / (n - 1))); return o; };
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const sstep = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

// Kesitlerden yüzey örme.
// secs: [{ spans: [{ pts: [[x,y,z],…], c: Color, sharp?: bool }], orient?: [x,y,z] }]
//  - ardışık açıklıkların uç noktaları aynı yerde (kopya); sharp=false ise normaller ortaklaşır (yumuşak geçiş)
//  - son açıklığın son noktası ilk açıklığın ilk noktasıyla kapanır
//  - orient: o kesitten sonrakine giden şeridin yüzleri bu yöne baksın (ör. hava girişi ağzı)
// opt: { cap0: { c, n? }, cap1: { c, n? } } uç kapakları (yelpaze)
function loft(secs, opt = {}) {
  const S = secs.length, sp0 = secs[0].spans, offs = [];
  let per = 0;
  for (const s of sp0) { offs.push(per); per += s.pts.length; }
  const pos = [], cols = [];
  for (const s of secs) s.spans.forEach((sp, j) => {
    if (sp.pts.length !== sp0[j].pts.length) throw new Error('loft: kesit yapısı uyuşmuyor');
    for (const p of sp.pts) { pos.push(p[0], p[1], p[2]); cols.push(sp.c.r, sp.c.g, sp.c.b); }
  });
  const A = new THREE.Vector3(), B = new THREE.Vector3(), C = new THREE.Vector3(), N = new THREE.Vector3(), M = new THREE.Vector3();
  const fn = (a, b, c) => { A.fromArray(pos, a * 3); B.fromArray(pos, b * 3).sub(A); C.fromArray(pos, c * 3).sub(A); return N.crossVectors(B, C); };
  const ringC = [];
  for (let r = 0; r < S; r++) { const c = new THREE.Vector3(); for (let k = 0; k < per; k++) c.add(A.fromArray(pos, (r * per + k) * 3)); ringC.push(c.multiplyScalar(1 / per)); }
  const faces = [];
  for (let r = 0; r < S - 1; r++) for (let j = 0; j < sp0.length; j++) {
    const L = sp0[j].pts.length;
    for (let k = 0; k < L - 1; k++) {
      const a = r * per + offs[j] + k, b = a + 1, c = a + per, d = b + per;
      if (fn(a, b, c).lengthSq() > 1e-14) faces.push([a, b, c, r]);
      if (fn(b, d, c).lengthSq() > 1e-14) faces.push([b, d, c, r]);
    }
  }
  // yön: yüzler kesit ekseninden dışa baksın
  let sum = 0;
  for (const f of faces) {
    if (secs[f[3]].orient) continue;
    fn(f[0], f[1], f[2]);
    M.fromArray(pos, f[0] * 3).add(A.fromArray(pos, f[1] * 3)).add(A.fromArray(pos, f[2] * 3)).multiplyScalar(1 / 3);
    M.sub(A.copy(ringC[f[3]]).add(ringC[f[3] + 1]).multiplyScalar(0.5));
    sum += N.dot(M);
  }
  for (const f of faces) {
    const o = secs[f[3]].orient;
    let flip = sum < 0;
    if (o) { fn(f[0], f[1], f[2]); flip = N.x * o[0] + N.y * o[1] + N.z * o[2] < 0; }
    if (flip) { const t = f[1]; f[1] = f[2]; f[2] = t; }
  }
  // köşe normalleri (alan ağırlıklı) + yumuşak sınırlarda ortaklaştırma
  const nor = new Float32Array(pos.length);
  for (const f of faces) {
    fn(f[0], f[1], f[2]);
    for (let i = 0; i < 3; i++) { nor[f[i] * 3] += N.x; nor[f[i] * 3 + 1] += N.y; nor[f[i] * 3 + 2] += N.z; }
  }
  const par = new Int32Array(pos.length / 3).map((_, i) => i);
  const find = (i) => { while (par[i] !== i) i = par[i] = par[par[i]]; return i; };
  const join = (a, b) => { a = find(a); b = find(b); if (a !== b) par[b] = a; };
  const same = (a, b) => Math.abs(pos[a * 3] - pos[b * 3]) + Math.abs(pos[a * 3 + 1] - pos[b * 3 + 1]) + Math.abs(pos[a * 3 + 2] - pos[b * 3 + 2]) < 1e-7;
  for (let r = 0; r < S; r++) {
    const sp = secs[r].spans;
    for (let j = 0; j < sp.length; j++) {
      const L = sp[j].pts.length, first = r * per + offs[j], last = first + L - 1;
      const next = r * per + offs[(j + 1) % sp.length];
      if (!sp[j].sharp) join(last, next);
      for (let k = first; k < last; k++) if (same(k, k + 1)) join(k, k + 1); // açıklık içindeki çakışık noktalar
    }
  }
  const acc = new Float32Array(pos.length);
  for (let i = 0; i < pos.length / 3; i++) { const g = find(i); acc[g * 3] += nor[i * 3]; acc[g * 3 + 1] += nor[i * 3 + 1]; acc[g * 3 + 2] += nor[i * 3 + 2]; }
  for (let i = 0; i < pos.length / 3; i++) {
    const g = find(i); N.set(acc[g * 3], acc[g * 3 + 1], acc[g * 3 + 2]);
    if (N.lengthSq() < 1e-20) N.set(nor[i * 3], nor[i * 3 + 1], nor[i * 3 + 2]);
    if (N.lengthSq() < 1e-20) N.set(0, 1, 0);
    N.normalize(); nor[i * 3] = N.x; nor[i * 3 + 1] = N.y; nor[i * 3 + 2] = N.z;
  }
  const P = [], Nn = [], Cc = [];
  for (const f of faces) for (let i = 0; i < 3; i++) {
    const v = f[i]; P.push(pos[v * 3], pos[v * 3 + 1], pos[v * 3 + 2]); Nn.push(nor[v * 3], nor[v * 3 + 1], nor[v * 3 + 2]); Cc.push(cols[v * 3], cols[v * 3 + 1], cols[v * 3 + 2]);
  }
  // uç kapakları
  const cap = (r, o, away) => {
    if (!o) return;
    const c = ringC[r], k = col(o.c), dir = o.n ? new THREE.Vector3(...o.n) : away;
    const tri = [];
    for (let i = 0; i < per; i++) {
      const a = r * per + i, b = r * per + ((i + 1) % per);
      if (same(a, b)) continue;
      A.fromArray(pos, a * 3); B.fromArray(pos, b * 3);
      N.subVectors(A, c).cross(M.subVectors(B, c));
      if (N.lengthSq() < 1e-14) continue;
      tri.push(N.dot(dir) >= 0 ? [c.clone(), A.clone(), B.clone()] : [c.clone(), B.clone(), A.clone()]);
    }
    const n = dir.clone().normalize();
    for (const t of tri) for (const p of t) { P.push(p.x, p.y, p.z); Nn.push(n.x, n.y, n.z); Cc.push(k.r, k.g, k.b); }
  };
  cap(0, opt.cap0, ringC[0].clone().sub(ringC[1]));
  cap(S - 1, opt.cap1, ringC[S - 1].clone().sub(ringC[S - 2]));
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(Nn, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(Cc, 3));
  return g;
}

// süperelips kesit noktası (üstü tap oranında daralır); a=0 üst orta, a=π/2 sol (+X) yan
function sePt(o, a) {
  const hh = (o.yt - o.yb) / 2, yc = (o.yt + o.yb) / 2, s = Math.sin(a), c = Math.cos(a);
  const yn = Math.sign(c) * Math.pow(Math.abs(c), 2 / o.p);
  const xn = Math.sign(s) * Math.pow(Math.abs(s), 2 / o.p) * (1 - (o.tap * (1 + yn)) / 2);
  return [o.hw * xn, yc + hh * yn, o.z];
}
// kesitin y yüksekliğindeki yarı genişliği
function seHalfW(o, y) {
  const hh = (o.yt - o.yb) / 2, yc = (o.yt + o.yb) / 2, yn = clamp((y - yc) / hh, -1, 1);
  const c = Math.pow(Math.abs(yn), o.p / 2), s = Math.sqrt(Math.max(0, 1 - c * c));
  return o.hw * Math.pow(s, 2 / o.p) * (1 - (o.tap * (1 + yn)) / 2);
}

// gövde kesiti: süperelips, renk şeritleri, isteğe bağlı kokpit oyuğu (cw yarı genişlik, cd derinlik)
// o.marks: [[x sınırı, renk, nokta], …] üst ortadan dışa; ardından yan (o.side), alt karbon (o.low, açı π/2+cb'den)
// açıklıklar: işaretler (sol) · yan (sol) · alt · yan (sağ) · işaretler (sağ) · [kokpit içi]
function bodyRing(o) {
  const P = (a) => sePt(o, a);
  const solve = (xt) => {
    if (xt <= 1e-5) return 0;
    let lo = 0, hi = Math.PI / 2;
    for (let i = 0; i < 28; i++) { const m = (lo + hi) / 2; if (P(m)[0] < xt) lo = m; else hi = m; }
    return (lo + hi) / 2;
  };
  const tub = o.cw !== undefined, T = Math.PI * 2, rim = tub && o.cw > 1e-4;
  const a0 = tub ? solve(o.cw) : 0, ac = Math.PI / 2 + o.cb;
  const bnd = [a0];
  for (const m of o.marks) bnd.push(Math.min(ac - 0.04, Math.max(bnd[bnd.length - 1], solve(m[0]))));
  bnd.push(ac);
  const cs = [...o.marks.map((m) => m[1]), o.side], ns = [...o.marks.map((m) => m[2]), o.ns || 5];
  const left = cs.map((c, i) => ({ pts: arc(P, bnd[i], bnd[i + 1], ns[i]), c }));
  const right = cs.map((c, i) => ({ pts: arc(P, T - bnd[i + 1], T - bnd[i], ns[i]), c })).reverse();
  if (rim) right[right.length - 1].sharp = true;
  const spans = [...left, { pts: arc(P, ac, T - ac, o.nl || 7), c: o.low }, ...right];
  if (tub) {
    const [xr, yr] = P(a0), d = o.cd, z = o.z;
    spans.push({ pts: [[-xr, yr, z], [-xr, yr - d * 0.5, z], [-xr * 0.8, yr - d, z], [xr * 0.8, yr - d, z], [xr, yr - d * 0.5, z], [xr, yr, z]], c: o.tub, sharp: rim });
  }
  return { spans };
}

// tek renkli yuvarlatılmış dikdörtgen / elips kesit
function ellRing(cx, cy, z, hw, hh, p, n, c) {
  return { spans: [{ c, pts: arc((a) => { const s = Math.sin(a), q = Math.cos(a); return [cx + hw * Math.sign(s) * Math.pow(Math.abs(s), 2 / p), cy + hh * Math.sign(q) * Math.pow(Math.abs(q), 2 / p), z]; }, 0, Math.PI * 2, n) }] };
}
// kesiti kendi merkezine doğru küçült (hava girişi ağzı için)
function shrink(sec, f, dz, c) {
  let cx = 0, cy = 0, m = 0;
  for (const sp of sec.spans) for (const p of sp.pts) { cx += p[0]; cy += p[1]; m++; }
  cx /= m; cy /= m;
  return { spans: sec.spans.map((sp) => ({ ...sp, c: c || sp.c, pts: sp.pts.map((p) => [cx + (p[0] - cx) * f, cy + (p[1] - cy) * f, p[2] + dz]) })) };
}
const recolor = (sec, c) => ({ spans: sec.spans.map((sp) => ({ ...sp, c })) });

// çokgen çizgiyi yay uzunluğuna göre örnekle (s0…s1 kesirleri arasında n nokta)
function polyLen(poly) { const L = [0]; for (let i = 1; i < poly.length; i++) L.push(L[i - 1] + Math.hypot(poly[i][0] - poly[i - 1][0], poly[i][1] - poly[i - 1][1])); return L; }
function resample(poly, L, s0, s1, n) {
  const tot = L[L.length - 1], o = [];
  for (let k = 0; k < n; k++) {
    const t = (s0 + ((s1 - s0) * k) / (n - 1)) * tot;
    let i = 1; while (i < L.length - 1 && L[i] < t) i++;
    const f = clamp((t - L[i - 1]) / Math.max(1e-9, L[i] - L[i - 1]), 0, 1);
    o.push([poly[i - 1][0] + (poly[i][0] - poly[i - 1][0]) * f, poly[i - 1][1] + (poly[i][1] - poly[i - 1][1]) * f]);
  }
  return o;
}

// kanat profili (hücum kenarı 0 → firar kenarı 1); üst ve alt yüz ayrı renk
const PROF = {
  top: [[0, 0], [0.05, 0.34], [0.2, 0.5], [0.5, 0.44], [0.78, 0.26], [1, 0.06]],
  bot: [[1, 0.06], [1, -0.06], [0.7, -0.3], [0.35, -0.5], [0.08, -0.42], [0, 0]],
};
const PROF_L = { // hafif profil (ön kanat, kiriş kanat)
  top: [[0, 0], [0.06, 0.38], [0.25, 0.5], [0.66, 0.33], [1, 0.06]],
  bot: [[1, 0.06], [1, -0.06], [0.5, -0.42], [0.1, -0.38], [0, 0]],
};
// üst yüzü u kesirlerinden böl (çizgi/şerit için)
function splitTop(top, cuts) {
  const parts = []; let cur = [top[0]], i = 1;
  for (const u of cuts) {
    while (top[i][0] <= u) { cur.push(top[i]); i++; }
    const a = top[i - 1], b = top[i], f = (u - a[0]) / (b[0] - a[0]), m = [u, a[1] + (b[1] - a[1]) * f];
    if (cur[cur.length - 1][0] < u) cur.push(m);
    parts.push(cur); cur = [m];
  }
  while (i < top.length) cur.push(top[i++]);
  parts.push(cur);
  return parts;
}
// st: [{ x, y, z (hücum kenarı), c (veter), a (hücum açısı, + = firar kenarı yukarıda), t (kalınlık) }] X boyunca
// lines: [[u0, u1, renk], …] üst yüzde çizgiler
function wing(st, prof, cTop, cBot, lines = []) {
  const cuts = lines.flatMap((l) => [l[0], l[1]]), parts = splitTop(prof.top, cuts);
  const pc = parts.map((_, i) => (i % 2 ? lines[(i - 1) / 2][2] : cTop));
  const secs = st.map((s) => {
    const ca = Math.cos(s.a), sa = Math.sin(s.a);
    const pt = ([u, v]) => [s.x, s.y + u * s.c * sa + v * s.t * ca, s.z - u * s.c * ca + v * s.t * sa];
    const spans = parts.map((p, i) => ({ pts: p.map(pt), c: pc[i] }));
    spans[spans.length - 1].sharp = true;
    spans.push({ pts: prof.bot.map(pt), c: cBot });
    return { spans };
  });
  return loft(secs, { cap0: { c: cBot }, cap1: { c: cBot } });
}
const mirrorSt = (st) => [...st.slice().reverse().filter((s) => s.x > 0).map((s) => ({ ...s, x: -s.x })), ...st];

// YZ düzleminde kalın levha, kesitlerle (z sırasıyla [z, yb, yt]); x0 iç yüz, th kalınlık.
// o.paint(z, yb, yt) → [[üst sınır y, renk], …] aşağıdan yukarı (sonuncusu yt); o.inner: iç yüz rengi (yoksa aynı boya)
function vplate(st, x0, th, o) {
  const x1 = x0 + th;
  const secs = st.map(([z, yb, yt]) => {
    const pp = o.paint(z, yb, yt), lv = [yb, ...pp.map((q) => clamp(q[0], yb, yt))];
    lv[lv.length - 1] = yt;
    const spans = [];
    pp.forEach((q, i) => spans.push({ pts: [[x1, lv[i], z], [x1, lv[i + 1], z]], c: q[1] }));
    spans[spans.length - 1].sharp = true;
    spans.push({ pts: [[x1, yt, z], [x0, yt, z]], c: pp[pp.length - 1][1], sharp: true });
    if (o.inner) spans.push({ pts: [[x0, yt, z], [x0, yb, z]], c: o.inner, sharp: true });
    else {
      for (let i = pp.length - 1; i >= 0; i--) spans.push({ pts: [[x0, lv[i + 1], z], [x0, lv[i], z]], c: pp[i][1] });
      spans[spans.length - 1].sharp = true;
    }
    spans.push({ pts: [[x0, yb, z], [x1, yb, z]], c: o.inner || pp[0][1], sharp: true });
    return { spans };
  });
  const ce = o.inner || o.paint(st[0][0], st[0][1], st[0][2])[0][1];
  return loft(secs, { cap0: { c: ce }, cap1: { c: ce } });
}

// YZ düzleminde levha (x0…x0+th); pts: [[z, y], …]
function plateYZ(pts, x0, th, c) {
  const g = new THREE.ExtrudeGeometry(new THREE.Shape(pts.map(([z, y]) => new THREE.Vector2(z, y))), { depth: th, bevelEnabled: false, curveSegments: 3 });
  g.rotateY(-Math.PI / 2); g.translate(x0 + th, 0, 0);
  return paint(g, c);
}
// XZ düzleminde levha (y0…y0+th); pts: [[x, z], …]
function plateXZ(pts, y0, th, c) {
  const g = new THREE.ExtrudeGeometry(new THREE.Shape(pts.map(([x, z]) => new THREE.Vector2(x, z))), { depth: th, bevelEnabled: false, curveSegments: 3 });
  g.rotateX(Math.PI / 2); g.translate(0, y0 + th, 0);
  return paint(g, c);
}
const rotAt = (g, ax, ay, az, [px, py, pz]) => { g.translate(-px, -py, -pz); g.applyMatrix4(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(ax, ay, az))); g.translate(px, py, pz); return g; };
function box(w, h, d, x, y, z, c, rx = 0, ry = 0, rz = 0) {
  const g = new THREE.BoxGeometry(w, h, d);
  if (rx || ry || rz) g.applyMatrix4(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rx, ry, rz)));
  g.translate(x, y, z);
  return paint(g, c);
}
// iki nokta arası ince çubuk; sx: kesit X/Z basıklığı (aerodinamik kol için yassı)
function rod(a, b, r, c, seg = 5, flat = 1) {
  const va = new THREE.Vector3(...a), vb = new THREE.Vector3(...b);
  const g = new THREE.CylinderGeometry(r, r, va.distanceTo(vb), seg, 1, true);
  if (flat !== 1) g.scale(1, 1, flat);
  const d = vb.clone().sub(va).normalize(), q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d);
  if (flat !== 1) { // yassı yüz yatay kalsın
    const zl = new THREE.Vector3(0, 0, 1).applyQuaternion(q), want = new THREE.Vector3(0, 1, 0).cross(d);
    if (want.lengthSq() > 1e-6) { want.normalize(); const ang = Math.atan2(zl.clone().cross(want).dot(d), zl.dot(want)); q.premultiply(new THREE.Quaternion().setFromAxisAngle(d, ang)); }
  }
  g.applyQuaternion(q);
  g.translate((va.x + vb.x) / 2, (va.y + vb.y) / 2, (va.z + vb.z) / 2);
  return paint(g, c);
}
const tubeGeo = (pts, r, seg = 24, rad = 6) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p))), seg, r, rad, false);

// dejenere üçgenleri at, bozuk normalleri yüz normaliyle değiştir
function tidy(g) {
  const p = g.attributes.position.array, n = g.attributes.normal.array, c = g.attributes.color.array;
  const P = [], N = [], C = [];
  for (let t = 0; t < p.length; t += 9) {
    const ux = p[t + 3] - p[t], uy = p[t + 4] - p[t + 1], uz = p[t + 5] - p[t + 2], vx = p[t + 6] - p[t], vy = p[t + 7] - p[t + 1], vz = p[t + 8] - p[t + 2];
    let fx = uy * vz - uz * vy, fy = uz * vx - ux * vz, fz = ux * vy - uy * vx;
    const fl = Math.hypot(fx, fy, fz);
    if (!(fl > 1e-10)) continue;
    fx /= fl; fy /= fl; fz /= fl;
    for (let k = 0; k < 3; k++) {
      const i = t + k * 3;
      let nx = n[i], ny = n[i + 1], nz = n[i + 2], l = Math.hypot(nx, ny, nz);
      if (!(l > 1e-6) || nx * fx + ny * fy + nz * fz < -0.2) { nx = fx; ny = fy; nz = fz; l = 1; }
      P.push(p[i], p[i + 1], p[i + 2]); N.push(nx / l, ny / l, nz / l); C.push(c[i], c[i + 1], c[i + 2]);
    }
  }
  const o = new THREE.BufferGeometry();
  o.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  o.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
  o.setAttribute('color', new THREE.Float32BufferAttribute(C, 3));
  return o;
}

// sahte ortam gölgesi: üstten yükseklik haritası + köşe başına 9 yönde ışın yürüme
let AO_CACHE = null;
function computeAO(p, n) {
  const G = 0.03, X0 = -1.05, Z0 = -2.95, NX = Math.ceil(2.1 / G), NZ = Math.ceil(5.95 / G);
  const H = new Float32Array(NX * NZ).fill(-9);
  const put = (x, z, y) => { const i = Math.floor((x - X0) / G), j = Math.floor((z - Z0) / G); if (i >= 0 && j >= 0 && i < NX && j < NZ && H[j * NX + i] < y) H[j * NX + i] = y; };
  for (let t = 0; t < p.length; t += 9) {
    const ax = p[t], ay = p[t + 1], az = p[t + 2], bx = p[t + 3], by = p[t + 4], bz = p[t + 5], cx = p[t + 6], cy = p[t + 7], cz = p[t + 8];
    put(ax, az, ay); put(bx, bz, by); put(cx, cz, cy);
    const d = (bx - ax) * (cz - az) - (cx - ax) * (bz - az);
    if (Math.abs(d) < 1e-7) continue;
    const i0 = Math.max(0, Math.floor((Math.min(ax, bx, cx) - X0) / G)), i1 = Math.min(NX - 1, Math.floor((Math.max(ax, bx, cx) - X0) / G));
    const j0 = Math.max(0, Math.floor((Math.min(az, bz, cz) - Z0) / G)), j1 = Math.min(NZ - 1, Math.floor((Math.max(az, bz, cz) - Z0) / G));
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
      const x = X0 + (i + 0.5) * G, z = Z0 + (j + 0.5) * G;
      const wa = ((bx - x) * (cz - z) - (cx - x) * (bz - z)) / d, wb = ((x - ax) * (cz - az) - (cx - ax) * (z - az)) / d, wc = 1 - wa - wb;
      if (wa < -1e-3 || wb < -1e-3 || wc < -1e-3) continue;
      const y = wa * ay + wb * by + wc * cy;
      if (H[j * NX + i] < y) H[j * NX + i] = y;
    }
  }
  const dirs = [[0, 1, 0]];
  for (let k = 0; k < 8; k++) { const a = (k * Math.PI) / 4, e = 0.85; dirs.push([Math.cos(a) * Math.cos(e), Math.sin(e), Math.sin(a) * Math.cos(e)]); }
  const T = 0.6, STEPS = 12, out = new Float32Array(p.length / 3);
  for (let v = 0; v < p.length / 3; v++) {
    const nx = n[v * 3], ny = n[v * 3 + 1], nz = n[v * 3 + 2];
    const px = p[v * 3] + nx * 0.035, py = p[v * 3 + 1] + ny * 0.035, pz = p[v * 3 + 2] + nz * 0.035;
    let sw = 0, sv = 0;
    for (const d of dirs) {
      const w = nx * d[0] + ny * d[1] + nz * d[2];
      if (w <= 0.05) continue;
      let hit = T;
      for (let s = 1; s <= STEPS; s++) {
        const t = (s * T) / STEPS, qx = px + d[0] * t, qz = pz + d[2] * t;
        const i = Math.floor((qx - X0) / G), j = Math.floor((qz - Z0) / G);
        if (i < 0 || j < 0 || i >= NX || j >= NZ) break;
        if (H[j * NX + i] > py + d[1] * t) { hit = t; break; }
      }
      sw += w; sv += w * (hit / T);
    }
    const vis = sw > 0 ? sv / sw : 0.42;
    const y = p[v * 3 + 1];
    out[v] = (0.5 + 0.5 * vis) * (0.86 + 0.14 * sstep(0.04, 0.7, y));
  }
  return out;
}
function bakeAO(g) {
  const p = g.attributes.position.array, n = g.attributes.normal.array, c = g.attributes.color.array, V = p.length / 3;
  if (!AO_CACHE || AO_CACHE.length !== V) AO_CACHE = computeAO(p, n);
  for (let i = 0; i < V; i++) {
    if (c[i * 3] > 1.001 || c[i * 3 + 1] > 1.001 || c[i * 3 + 2] > 1.001) continue; // yanan ışık
    const k = AO_CACHE[i]; c[i * 3] *= k; c[i * 3 + 1] *= k; c[i * 3 + 2] *= k;
  }
}

// ---------- ölçüler ----------

// arka kanat flapı: firar kenarı menteşe (FLAP_POS); ön kenarı öne-aşağı uzanır, DRS'te yukarı kalkar
const FLAP = { c: 0.25, a: 0.62, t: 0.026, span: 0.486 };
export const FLAP_POS = [0, 1.02, -2.685];

export const WHEELS = [
  { x: 0.8, y: 0.36, z: 1.78, front: true, w: 0.37 },
  { x: -0.8, y: 0.36, z: 1.78, front: true, w: 0.37 },
  { x: 0.78, y: 0.36, z: -1.84, front: false, w: 0.41 },
  { x: -0.78, y: 0.36, z: -1.84, front: false, w: 0.41 },
];

// monokok + burun ölçüleri (z'ye göre)
const CH = curves({
  hw: [[2.765, 0.038], [2.745, 0.058], [2.71, 0.068], [2.5, 0.088], [2.2, 0.108], [1.9, 0.132], [1.6, 0.162], [1.3, 0.208], [1.0, 0.262], [0.7, 0.318], [0.45, 0.352], [0.1, 0.368], [-0.45, 0.362]],
  yt: [[2.765, 0.172], [2.745, 0.192], [2.71, 0.206], [2.5, 0.266], [2.2, 0.346], [1.9, 0.425], [1.6, 0.497], [1.3, 0.558], [1.0, 0.61], [0.7, 0.651], [0.5, 0.675], [0.2, 0.698], [0.0, 0.72], [-0.45, 0.73]],
  yb: [[2.765, 0.102], [2.745, 0.088], [2.71, 0.082], [2.5, 0.098], [2.2, 0.138], [1.9, 0.178], [1.6, 0.208], [1.38, 0.205], [1.18, 0.16], [0.98, 0.1], [0.78, 0.075], [-0.45, 0.075]],
  p: [[2.7, 2.4], [1.6, 2.6], [0.8, 3.0], [-0.45, 3.3]],
  tap: [[2.7, 0.3], [1.5, 0.27], [0.6, 0.17], [-0.45, 0.13]],
  cw: [[0.575, 0], [0.548, 0.12], [0.5, 0.185], [0.42, 0.22], [0.25, 0.238], [-0.45, 0.24]],
  cd: [[0.575, 0], [0.55, 0.16], [0.5, 0.26], [-0.45, 0.28]],
  bw: [[2.765, 0.03], [2.6, 0.056], [2.3, 0.06], [1.9, 0.046], [1.4, 0.03], [1.0, 0.024], [0.75, 0.03], [0.6, 0.036]],
});
const chSec = (z) => ({ z, hw: CH.hw(z), yt: CH.yt(z), yb: CH.yb(z), p: CH.p(z), tap: CH.tap(z) });
// monokok yüzeyinde, verilen y'de, yüzeyin d kadar içinde nokta
const chIn = (z, y, d = 0.015) => [Math.max(0.02, seHalfW(chSec(z), y) - d), y, z];

// ---------- gövde ----------
export function buildBody(team, helmet = '#ffffff') {
  const c1 = col(team.c1), c2 = col(team.c2), c3 = col(team.c3 || team.c2);
  const L = [], R = []; // L: tek parça / ortada; R: sol tarafta kurulup aynalanacak
  const add = (g) => L.push(g), side = (g) => R.push(g);

  // --- burun + monokok (kokpit oyuğu ile): sırtta c2 şerit + c3 çizgi, kokpit kenarı c2 ---
  const chZ = [2.765, 2.745, 2.71, 2.64, 2.54, 2.42, 2.28, 2.13, 1.98, 1.83, 1.68, 1.53, 1.38, 1.23, 1.08, 0.93, 0.8, 0.69, 0.61, 0.575, 0.555, 0.53, 0.5, 0.46, 0.4, 0.3, 0.15, -0.05, -0.25, -0.45];
  add(loft(chZ.map((z) => {
    const cw = z >= 0.575 ? 0 : CH.cw(z);
    const bw = Math.max(z > 0.55 ? CH.bw(z) : 0, cw > 1e-3 ? cw + 0.034 : 0);
    return bodyRing({ ...chSec(z), cw, cd: cw > 0 ? CH.cd(z) : 0, cb: 0.32, marks: [[bw, c2, 3], [bw + 0.011, c3, 2]],
      side: c1, ns: 5, low: CARBON, nl: 7, tub: TUB });
  }), { cap0: { c: c2 }, cap1: { c: c1 } }));
  // pitot borusu ve burun kameraları
  add(paint(new THREE.CylinderGeometry(0.0045, 0.006, 0.085, 5, 1, false).rotateX(Math.PI / 2).translate(0, 0.14, 2.8), METAL));
  for (const sx of [1, -1]) {
    const z = 1.12, o = chSec(z), y = o.yt - 0.05, x = seHalfW(o, y) - 0.004;
    add(loft([ellRing(sx * x, y, z + 0.06, 0.008, 0.008, 2.5, 7, DARK), ellRing(sx * x, y, z + 0.035, 0.022, 0.02, 2.5, 7, DARK), ellRing(sx * x, y, z - 0.04, 0.024, 0.022, 2.5, 7, DARK), ellRing(sx * x, y, z - 0.07, 0.01, 0.01, 2.5, 7, DARK)], { cap0: { c: LENS }, cap1: { c: DARK } }));
  }
  // anten (burun sırtında, öne bakan kokpit kenarının önünde)
  add(rod([0.05, CH.yt(0.86) - 0.01, 0.86], [0.05, CH.yt(0.86) + 0.1, 0.83], 0.0035, DARK, 4));

  // --- motor kapağı (sırtta arkaya doğru genişleyen c2 şerit, altı karbon) + soğutma çıkışı ---
  const EC = curves({
    hw: [[-0.17, 0.25], [-0.35, 0.29], [-0.6, 0.3], [-0.9, 0.29], [-1.2, 0.26], [-1.5, 0.215], [-1.8, 0.17], [-2.05, 0.135], [-2.25, 0.11], [-2.42, 0.088]],
    yt: [[-0.17, 0.86], [-0.35, 0.895], [-0.6, 0.905], [-0.9, 0.872], [-1.2, 0.81], [-1.5, 0.742], [-1.8, 0.677], [-2.05, 0.632], [-2.25, 0.606], [-2.42, 0.59]],
    yb: [[-0.17, 0.5], [-0.4, 0.1], [-1.6, 0.09], [-1.8, 0.13], [-2.05, 0.27], [-2.3, 0.37], [-2.42, 0.42]],
    tap: [[-0.17, 0.55], [-0.6, 0.55], [-1.2, 0.5], [-2.42, 0.36]],
    bw: [[-1.0, 0], [-1.15, 0.026], [-1.6, 0.042], [-2.0, 0.056], [-2.42, 0.066]],
  });
  const ecSec = (z, k) => {
    const bw = EC.bw(z);
    return bodyRing({ z, hw: EC.hw(z), yt: EC.yt(z), yb: EC.yb(z), p: 2.6, tap: EC.tap(z), cb: 0.5,
      marks: [[bw, k || c2, 3], [bw + Math.min(0.011, bw * 0.4), k || c3, 2]], side: k || c1, ns: 5, low: k || CARBON, nl: 7 });
  };
  const ecZ = [-0.17, -0.25, -0.4, -0.6, -0.85, -1.05, -1.25, -1.45, -1.65, -1.85, -2.05, -2.22, -2.34, -2.42];
  const ecEnd = ecSec(-2.42, DARK);
  add(loft([...ecZ.map((z) => ecSec(z)), { ...ecEnd, orient: [0, 0, -1] }, shrink(ecEnd, 0.72, 0.05, DARK)], { cap0: { c: c1 }, cap1: { c: DARK, n: [0, 0, -1] } }));

  // --- hava girişi (kask arkasında, koyu ağız + gövde rengi dudak), arkada kapağa iner ---
  const AB = curves({
    hw: [[-0.17, 0.1], [-0.3, 0.12], [-0.5, 0.12], [-0.72, 0.1], [-0.95, 0.068], [-1.15, 0.036], [-1.32, 0.012]],
    yt: [[-0.17, 0.995], [-0.3, 1.002], [-0.5, 0.986], [-0.72, 0.952], [-0.95, 0.91], [-1.15, 0.862], [-1.32, 0.79]],
    yb: [[-0.17, 0.85], [-0.3, 0.83], [-0.5, 0.81], [-1.32, 0.74]],
  });
  const abSec = (z, c) => bodyRing({ z, hw: AB.hw(z), yt: AB.yt(z), yb: AB.yb(z), p: 2.4, tap: 0.62, cb: 0.4, marks: [], side: c, ns: 6, low: c, nl: 5 });
  const ab0 = abSec(-0.17, DARK);
  add(loft([
    { ...shrink(ab0, 0.7, -0.06, DARK), orient: [0, 0, 1] }, ab0, abSec(-0.17, c1),
    ...[-0.22, -0.32, -0.48, -0.66, -0.85, -1.02, -1.17, -1.32].map((z) => abSec(z, c1)),
  ], { cap0: { c: DARK, n: [0, 0, 1] }, cap1: { c: c1 } }));
  add(box(0.02, 0.12, 0.05, 0, 0.92, -0.2, c1)); // ağız ortasındaki taşıyıcı bıçak
  // T-kamera (c3) ve kapak üstü anten
  add(box(0.022, 0.035, 0.04, 0, 1.015, -0.3, CARBON));
  add(loft([ellRing(0, 1.044, -0.265, 0.07, 0.013, 3, 10, c3), ellRing(0, 1.046, -0.285, 0.075, 0.015, 3, 10, c3), ellRing(0, 1.044, -0.33, 0.07, 0.013, 3, 10, c3)], { cap0: { c: DARK }, cap1: { c: c3 } }));
  add(rod([0.06, EC.yt(-2.18) - 0.03, -2.18], [0.06, EC.yt(-2.18) + 0.07, -2.22], 0.003, DARK, 4));

  // yüzgeç (ince; üstü c2, c3 çizgi)
  add(vplate([[-0.56, 0.87, 0.88], [-0.62, 0.85, 0.975], [-0.8, 0.82, 0.973], [-1.0, 0.78, 0.958], [-1.3, 0.74, 0.932], [-1.6, 0.7, 0.905], [-1.88, 0.63, 0.878], [-1.97, 0.615, 0.84], [-2.03, 0.612, 0.76], [-2.065, 0.618, 0.66]], -0.006, 0.012,
    { paint: (z, yb, yt) => [[yt - 0.075, c1], [yt - 0.064, c3], [yt, c2]] }));

  // --- yan gövde (sidepod): yüksek ağız, derin alt kesim; alttan arkaya yukarı kıvrılan c2 şerit ---
  const SP = curves({
    xi: [[0.5, 0.3], [-0.25, 0.3], [-0.62, 0.28], [-0.98, 0.25], [-1.3, 0.22], [-1.58, 0.18], [-1.78, 0.14]],
    xo: [[0.5, 0.685], [0.44, 0.715], [0.32, 0.74], [0.12, 0.752], [-0.25, 0.745], [-0.62, 0.7], [-0.98, 0.6], [-1.3, 0.48], [-1.58, 0.36], [-1.78, 0.24]],
    yt: [[0.5, 0.655], [0.44, 0.66], [0.32, 0.658], [0.12, 0.647], [-0.25, 0.612], [-0.62, 0.55], [-0.98, 0.475], [-1.3, 0.405], [-1.58, 0.34], [-1.78, 0.3]],
    yb: [[0.5, 0.47], [0.44, 0.34], [0.32, 0.13], [0.12, 0.07], [-1.58, 0.075], [-1.78, 0.1]],
    xu: [[0.5, 0.64], [0.44, 0.6], [0.32, 0.5], [0.12, 0.47], [-0.25, 0.455], [-0.62, 0.43], [-0.98, 0.39], [-1.3, 0.34], [-1.58, 0.27], [-1.78, 0.2]],
    sc: [[0.5, 0.56], [0.2, 0.55], [-0.25, 0.49], [-0.7, 0.37], [-1.2, 0.24], [-1.78, 0.12]], // şerit ortası (profil kesri)
  });
  const podSec = (z, cc) => {
    const xi = SP.xi(z), xo = SP.xo(z), yt = SP.yt(z), yb = SP.yb(z), xu = SP.xu(z);
    const r = Math.min(0.075, (yt - yb) * 0.3), ys = yt - 0.02 - r, ym = Math.min(ys, yb + (yt - yb) * 0.58), h = ym - yb;
    const poly = [];
    for (let k = 0; k <= 6; k++) { const u = k / 6; poly.push([xi + (xo - r - xi) * u, yt - 0.02 * u * u]); }
    for (let d = 75; d >= 0; d -= 15) poly.push([xo - r + r * Math.cos((d * Math.PI) / 180), ys + r * Math.sin((d * Math.PI) / 180)]);
    if (ys - ym > 1e-4) poly.push([xo, ym]);
    const p0 = [xo, ym], p1 = [xo, ym - h * 0.5], p2 = [xu + (xo - xu) * 0.08, yb + h * 0.42], p3 = [xu, yb];
    for (let k = 1; k <= 10; k++) { const t = k / 10, u = 1 - t; poly.push([0, 1].map((i) => u * u * u * p0[i] + 3 * u * u * t * p1[i] + 3 * u * t * t * p2[i] + t * t * t * p3[i])); }
    const Lp = polyLen(poly), tot = Lp[Lp.length - 1], sc = SP.sc(z), hb = 0.05 / tot, pw = 0.012 / tot;
    const s2 = clamp(sc + hb, 0.1, 0.97), s1 = clamp(sc - hb, 0.04, s2), s0 = clamp(s1 - pw, 0.02, s1);
    const Z = (a) => a.map((p) => [p[0], p[1], z]);
    return { spans: [
      { pts: Z(resample(poly, Lp, 0, s0, 7)), c: cc || c1 }, { pts: Z(resample(poly, Lp, s0, s1, 2)), c: cc || c3 },
      { pts: Z(resample(poly, Lp, s1, s2, 4)), c: cc || c2 }, { pts: Z(resample(poly, Lp, s2, 1, 12)), c: cc || c1, sharp: true },
      { pts: Z([[xu, yb], [xi, yb], [xi, yt]]), c: cc || CARBON, sharp: true },
    ] };
  };
  const sp0 = podSec(0.5, DARK);
  side(loft([
    { ...shrink(sp0, 0.8, -0.06, DARK), orient: [0, 0, 1] }, sp0, podSec(0.5),
    ...[0.46, 0.4, 0.32, 0.2, 0.05, -0.2, -0.45, -0.7, -0.95, -1.2, -1.42, -1.62, -1.78].map((z) => podSec(z)),
  ], { cap0: { c: DARK, n: [0, 0, 1] }, cap1: { c: c1 } }));
  // üstte soğutma panjurları (ince koyu yarıklar)
  for (const z of [-0.66, -0.74, -0.82, -0.9, -0.98]) {
    const sl = (SP.yt(z + 0.04) - SP.yt(z - 0.04)) / 0.08, xi = SP.xi(z), xo = SP.xo(z);
    const xa = xi + 0.1, xb = xo - 0.12, w = xb - xa;
    side(box(w, 0.006, 0.016, (xa + xb) / 2, SP.yt(z) - 0.0105, z, DARK, -Math.atan(sl), 0, 0));
  }

  // --- kokpit: kask (vizör + şerit), baş dayamaları, direksiyon, halo ---
  {
    const hc = col(helmet), dist = (k) => Math.hypot(k.r - hc.r, k.g - hc.g, k.b - hc.b);
    const hs = [c1, c2, c3].reduce((b, k) => (dist(k) > dist(b) ? k : b));
    const S = (g) => { g.scale(1, 1.04, 1.12); g.translate(0, 0.815, 0.0); return g; };
    add(paint(S(new THREE.SphereGeometry(0.135, 16, 8, 0, Math.PI * 2, 0, Math.PI * 0.6)), hc));
    add(paint(S(new THREE.SphereGeometry(0.1372, 12, 3, Math.PI / 2 - 0.95, 1.9, 0.98, 0.5)), VISOR));
    const st = new THREE.SphereGeometry(0.1372, 14, 2, 2.24, 2.78, Math.PI / 2 - 0.19, 0.38); st.rotateZ(Math.PI / 2);
    add(paint(S(st), hs));
    // baş dayamaları (kaskın iki yanında)
    for (const sx of [1, -1]) add(loft([-0.17, -0.1, 0.05, 0.18, 0.24].map((z, i) => ellRing(sx * 0.198, 0.742 - (i === 4 ? 0.02 : 0), z, i === 4 ? 0.03 : 0.048, i === 4 ? 0.022 : 0.04, 3, 10, FOAM)), { cap0: { c: FOAM }, cap1: { c: FOAM } }));
    // direksiyon
    add(box(0.2, 0.075, 0.03, 0, 0.738, 0.4, DARK, -0.45));
    for (const sx of [1, -1]) add(box(0.04, 0.1, 0.04, sx * 0.12, 0.735, 0.402, CARBON2, -0.45));
    add(box(0.07, 0.04, 0.006, 0, 0.745, 0.383, LENS, -0.45));
    // halo: üstü gövde rengi, altı koyu
    const hp = [[0.255, 0.712, -0.215], [0.266, 0.8, -0.135], [0.262, 0.885, 0.0], [0.228, 0.93, 0.16], [0.135, 0.946, 0.29], [0, 0.95, 0.342]];
    const haloC = (m, nn) => (nn.y < -0.3 ? CARBON : c1);
    add(paintFace(tubeGeo([...hp, ...hp.slice(0, -1).reverse().map((p) => [-p[0], p[1], p[2]])], 0.026, 30, 8), haloC));
    add(paintFace(tubeGeo([[0, 0.95, 0.342], [0, 0.885, 0.45], [0, 0.765, 0.56], [0, 0.64, 0.665]], 0.022, 8, 8), haloC));
  }

  // aynalar (yan gövde ağzının üstünde): gövde rengi kabuk, cam, ince ayaklar
  {
    const m = [ellRing(0.47, 0.752, 0.48, 0.04, 0.019, 4, 11, c1), ellRing(0.47, 0.752, 0.452, 0.078, 0.034, 4, 11, c1), ellRing(0.47, 0.752, 0.408, 0.078, 0.034, 4, 11, c1), ellRing(0.47, 0.752, 0.408, 0.07, 0.027, 4, 11, GLASS), ellRing(0.47, 0.752, 0.415, 0.064, 0.022, 4, 11, GLASS)];
    side(loft(m, { cap0: { c: c1 }, cap1: { c: GLASS } }));
    side(rod([0.47, 0.645, 0.42], [0.47, 0.72, 0.432], 0.012, CARBON, 4, 0.4));
    side(rod(chIn(0.47, 0.64, 0.01), [0.42, 0.74, 0.44], 0.011, CARBON, 4, 0.4));
  }

  // --- zemin (floor) + kenar dudağı + kenar kanatçığı + ön çitler + yan kanatçık (bargeboard) ---
  {
    const half = [[0.2, 1.22], [0.45, 1.18], [0.62, 1.08], [0.76, 0.88], [0.845, 0.55], [0.87, 0.1], [0.875, -0.7], [0.87, -1.12], [0.84, -1.27], [0.74, -1.36], [0.6, -1.41], [0.53, -1.45]];
    add(plateXZ([...half, ...half.slice().reverse().map(([x, z]) => [-x, z])], 0.04, 0.025, CARBON));
    side(vplate([[0.5, 0.064, 0.066], [0.4, 0.064, 0.084], [0.0, 0.064, 0.09], [-0.7, 0.064, 0.09], [-1.05, 0.064, 0.08], [-1.12, 0.064, 0.066]], 0.856, 0.01, { paint: () => [[1, CARBON2]] }));
    side(plateYZ([[-0.45, 0.064], [-1.3, 0.064], [-1.3, 0.16], [-1.16, 0.165], [-0.75, 0.1], [-0.45, 0.08]], 0.82, 0.012, CARBON2)); // kenar kanadı
    [0.3, 0.42, 0.54].forEach((x, i) => side(rotAt(plateYZ([[1.17, 0.045], [0.62, 0.064], [0.62, 0.1], [0.9, 0.165], [1.17, 0.22]], x, 0.008, CARBON2), 0, -0.05 - i * 0.03, 0, [x, 0, 1.17])));
    // yan kanatçık: zemin kenarında, yan gövdenin önünde; üst kenarı c3 çizgili
    side(vplate([[1.06, 0.065, 0.12], [0.98, 0.065, 0.2], [0.86, 0.065, 0.26], [0.72, 0.065, 0.3], [0.6, 0.065, 0.315], [0.52, 0.065, 0.3]], 0.775, 0.01,
      { paint: (z, yb, yt) => [[yt - 0.014, CARBON2], [yt, c3]] }));
    side(rotAt(plateXZ([[0.62, 0.9], [0.79, 0.86], [0.79, 0.62], [0.62, 0.68]], 0.3, 0.008, CARBON2), 0, 0, -0.12, [0.78, 0.3, 0.8]));
  }

  // --- difüzör: yükselen tavan, yan duvarlar, dikey kanatçıklar ---
  {
    const roof = (z) => 0.06 + 0.31 * Math.pow(Math.min(1, Math.max(0, (-1.4 - z) / 0.92)), 1.35);
    const zs = [-1.4, -1.6, -1.8, -1.98, -2.15, -2.32];
    add(loft(zs.map((z) => ({ spans: [{ c: DARK, pts: [[0.53, roof(z), z], [-0.53, roof(z), z], [-0.53, roof(z) + 0.018, z], [0.53, roof(z) + 0.018, z], [0.53, roof(z), z]] }] })), { cap1: { c: CARBON } }));
    side(plateYZ([[-1.4, 0.04], [-2.33, 0.04], [-2.33, 0.4], [-2.15, roof(-2.15) + 0.03], [-1.8, roof(-1.8) + 0.03], [-1.4, 0.09]], 0.528, 0.016, CARBON));
    for (const x of [0.16, 0.34]) side(plateYZ([[-1.6, 0.06], [-2.31, 0.05], [-2.31, roof(-2.31)], [-2.0, roof(-2.0)], [-1.75, roof(-1.75)], [-1.6, roof(-1.6)]], x - 0.004, 0.008, CARBON2));
    // arka fren kanalı levhası (lastiğin iç yanında)
    side(plateYZ([[-1.6, 0.12], [-2.12, 0.12], [-2.17, 0.32], [-2.06, 0.58], [-1.76, 0.6], [-1.6, 0.45]], 0.545, 0.012, CARBON));
  }

  // --- arka: çarpışma kutusu + yağmur ışığı, egzoz, pilon, kiriş kanat ---
  add(loft([ellRing(0, 0.35, -2.2, 0.09, 0.09, 4, 11, CARBON), ellRing(0, 0.355, -2.45, 0.078, 0.078, 4, 11, CARBON), ellRing(0, 0.36, -2.655, 0.062, 0.062, 4, 11, CARBON)], { cap1: { c: CARBON } }));
  add(box(0.085, 0.06, 0.014, 0, 0.36, -2.662, RED));
  {
    const ex = new THREE.LatheGeometry([[0.001, -0.06], [0.04, -0.06], [0.04, 0.07], [0.052, 0.075], [0.056, -0.09]].map(([r, y]) => new THREE.Vector2(r, y)), 10);
    ex.rotateX(-Math.PI / 2); ex.translate(0, 0.53, -2.395);
    add(paintFace(ex, (m) => (Math.hypot(m.x, m.y - 0.53) < 0.046 && m.z < -2.33 ? DARK : METAL)));
  }
  add(plateYZ([[-2.26, 0.8], [-2.42, 0.8], [-2.5, 0.62], [-2.52, 0.4], [-2.4, 0.4], [-2.38, 0.55]], -0.011, 0.022, CARBON)); // kanat pilonu
  add(box(0.032, 0.05, 0.12, 0, 0.872, -2.41, CARBON)); // DRS eyleyici kaportası
  for (const [y, z, c, a] of [[0.448, -2.5, 0.1, 0.12], [0.494, -2.585, 0.09, 0.36]]) {
    add(wing(mirrorSt([0, 0.25, 0.49].map((x) => ({ x, y, z, c, a, t: 0.014 }))), PROF_L, CARBON, CARBON));
  }

  // --- arka kanat: ana kanat (uçları uç plakasına kıvrılır) + uç plakaları + yağmur ışığı şeritleri ---
  {
    const xs = [0, 0.25, 0.38, 0.44, 0.47, 0.492], curl = [0, 0, -0.006, -0.02, -0.042, -0.07];
    add(wing(mirrorSt(xs.map((x, i) => ({ x, y: 0.8 + curl[i], z: -2.235, c: 0.27, a: 0.2, t: 0.032 }))), PROF, c1, CARBON));
    const ep = [[-2.185, 0.74, 0.8], [-2.2, 0.69, 0.89], [-2.23, 0.645, 0.955], [-2.28, 0.6, 1.005], [-2.36, 0.53, 1.042], [-2.48, 0.445, 1.064], [-2.6, 0.43, 1.068], [-2.7, 0.43, 1.066], [-2.765, 0.45, 1.05], [-2.795, 0.5, 1.01], [-2.806, 0.56, 0.95]];
    side(vplate(ep, 0.49, 0.02, { paint: (z, yb, yt) => [[yt - 0.082, c1], [yt - 0.071, c3], [yt, c2]], inner: CARBON2 }));
    side(box(0.012, 0.19, 0.012, 0.5, 0.85, -2.809, RED));
  }

  // --- ön kanat: 4 eleman (iç bölüm alçak; dışa doğru yükselip uç plakasına kıvrılır) + ince çizgiler + uç plakaları ---
  {
    const xs = [0.06, 0.22, 0.4, 0.57, 0.71, 0.82, 0.89, 0.935];
    const f = (x) => Math.pow(clamp((x - 0.22) / 0.715, 0, 1), 1.5);
    const E = [
      { c: 0.27, a: 0.04, da: 0.12, t: 0.02, top: CARBON, lines: [[0.56, 0.6, c3]] },
      { c: 0.15, a: 0.18, da: 0.22, t: 0.015, top: c1, lines: [[0.5, 0.56, c3]] },
      { c: 0.125, a: 0.3, da: 0.28, t: 0.013, top: c1, lines: [[0.5, 0.56, c3]] },
      { c: 0.105, a: 0.42, da: 0.3, t: 0.011, top: c2, lines: [[0.84, 0.92, c3]] },
    ];
    let te = null;
    for (const e of E) {
      const st = xs.map((x, i) => {
        const k = f(x), a = e.a + e.da * k, c = e.c * (1 - 0.25 * k);
        const y = te ? te[i].y + 0.012 + 0.008 * k : 0.07 + 0.01 * k;
        const z = te ? te[i].z + 0.04 : 2.815 - 0.04 * k;
        return { x, y, z, c, a, t: e.t };
      });
      te = st.map((s) => ({ y: s.y + s.c * Math.sin(s.a), z: s.z - s.c * Math.cos(s.a) }));
      add(wing(mirrorSt(st), PROF_L, e.top, CARBON, e.lines));
    }
    side(vplate([[2.852, 0.062, 0.1], [2.84, 0.04, 0.15], [2.8, 0.036, 0.205], [2.73, 0.035, 0.258], [2.58, 0.035, 0.31], [2.45, 0.036, 0.345], [2.36, 0.04, 0.362], [2.3, 0.05, 0.352], [2.265, 0.07, 0.31], [2.25, 0.1, 0.25]], 0.928, 0.018,
      { paint: (z, yb, yt) => [[yb + 0.045, c2], [yb + 0.056, c3], [yt, c1]], inner: CARBON2 }));
  }

  // --- süspansiyon: yassı salıncaklar, itme/çekme çubukları, rot (dış uçlar tekerlek içindeki taşıyıcıya) ---
  {
    const F = [0.69, 0.53, 1.79], Fl = [0.71, 0.19, 1.78], Rr = [0.66, 0.54, -1.83], Rl = [0.67, 0.17, -1.84];
    for (const [a, b, r, fl] of [
      // ön
      [chIn(1.98, 0.36), F, 0.017, 0.45], [chIn(1.55, 0.48), F, 0.017, 0.45],
      [chIn(2.02, 0.2), Fl, 0.017, 0.45], [chIn(1.45, 0.2), Fl, 0.017, 0.45],
      [[0.69, 0.21, 1.73], chIn(1.69, 0.44, 0.03), 0.013, 1], [chIn(1.9, 0.3), [0.7, 0.33, 1.92], 0.012, 0.6],
      // arka
      [[0.14, 0.5, -1.55], Rr, 0.017, 0.45], [[0.1, 0.52, -2.05], Rr, 0.017, 0.45],
      [[0.15, 0.17, -1.5], Rl, 0.017, 0.45], [[0.1, 0.27, -2.12], Rl, 0.017, 0.45],
      [[0.65, 0.52, -1.8], [0.12, 0.2, -1.68], 0.013, 1], [[0.1, 0.36, -2.05], [0.66, 0.34, -1.99], 0.012, 0.6],
    ]) side(rod(a, b, r, CARBON, 6, fl));
  }

  const g = tidy(mergeGeometries([...L, ...R, ...R.map(mirrorX)], false));
  bakeAO(g);
  g.computeBoundingSphere();
  return g;
}

// arka kanat flapı (pivot = firar kenarı, orijinde). Üstü c2 + firar kenarında c3 çizgi, altı karbon.
export function buildFlap(team) {
  const c2 = col(team.c2), c3 = col(team.c3 || team.c2);
  const xs = [0, 0.25, 0.38, 0.44, FLAP.span], curl = [0, 0, -0.004, -0.012, -0.028];
  const ca = Math.cos(FLAP.a), sa = Math.sin(FLAP.a);
  const g = wing(mirrorSt(xs.map((x, i) => ({ x, y: -FLAP.c * sa + curl[i], z: FLAP.c * ca, c: FLAP.c, a: FLAP.a, t: FLAP.t }))), PROF, c2, CARBON, [[0.86, 0.93, c3]]);
  g.computeBoundingSphere();
  return g;
}


// önizleme sayfası için (models/onizleme.html?m=arac)  &takim=0..9 ya da takım kimliği (atlas, volta…)  &drs  &hepsi (10 takım yan yana)
const TAKIMLAR = [
  ['atlas', '#13235b', '#e8b425', '#f4f4f4'], ['volta', '#0aa59a', '#f4f4f4', '#12312f'], ['anka', '#9d1622', '#f0c23b', '#1c1c1c'], ['kuzey', '#eef1f4', '#d6202f', '#1b2433'], ['nova', '#5b2a9c', '#c9ced6', '#ff7a2e'],
  ['orion', '#1f3e7a', '#ff8a1f', '#f4f4f4'], ['tayfun', '#202326', '#9be22d', '#f4f4f4'], ['pusula', '#0f6b3c', '#f4f4f4', '#c8a24a'], ['delta', '#f2c516', '#1a1a1a', '#e23b2e'], ['ege', '#58b7e8', '#f6e7c8', '#164a6e'],
];
const KASK = ['#e8b425', '#0aa59a', '#f0c23b', '#d6202f', '#ff7a2e', '#ff8a1f', '#9be22d', '#f4f4f4', '#e23b2e', '#ffffff'];
export async function preview({ env, q }) {
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.36, metalness: 0.18, envMap: env });
  let T = null;
  try { T = await import('./teker.js'); } catch (e) { console.warn(e); }
  const tyreMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.75, color: '#ffd23f' });
  const rimMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.4, metalness: 0.6, envMap: env });
  const car = (i) => {
    const [, c1, c2, c3] = TAKIMLAR[i], team = { c1, c2, c3 };
    const g = new THREE.Group();
    g.add(new THREE.Mesh(buildBody(team, KASK[i]), mat));
    const flap = new THREE.Mesh(buildFlap(team), mat); flap.position.set(...FLAP_POS);
    if (q && q.has('drs')) flap.rotation.x = -0.75;
    g.add(flap);
    if (T) for (const w of WHEELS) {
      const t = new THREE.Mesh(T.buildTyre(w.w), tyreMat), r = new THREE.Mesh(T.buildRim(w.w), rimMat);
      t.position.set(w.x, w.y, w.z); r.position.copy(t.position); g.add(t, r);
    }
    return g;
  };
  if (q && q.has('hepsi')) {
    const all = new THREE.Group();
    for (let i = 0; i < 10; i++) { const c = car(i); c.position.set((i % 5 - 2) * 2.6, 0, Math.floor(i / 5) * -6.4); all.add(c); }
    return all;
  }
  const s = q && q.get('takim');
  let i = s === null || s === undefined || s === '' ? 1 : TAKIMLAR.findIndex((t) => t[0] === s);
  if (i < 0) i = clamp(Math.round(+s) || 0, 0, 9);
  return car(i);
}
