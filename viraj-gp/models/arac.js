// Viraj GP · MODEL: tek kişilik yarış aracı gövdesi
// SÖZLEŞME (değiştirme): burun +Z, yukarı +Y, aracın sağı -X. Zemin y=0. Boy ~5.6 m (z -2.8…+2.8), en ≤ 2.0 m.
//  buildBody(team, helmet) → BufferGeometry: birleşik, 'color' köşe renkli, normalli. Tekerlek İÇERMEZ.
//  buildFlap(team) → BufferGeometry: arka kanat flapı, pivot orijinde (DRS'te X ekseninde döner), FLAP_POS'a konur.
//  WHEELS: tekerlek merkezleri (yarıçap 0.36). team = { c1, c2, c3 } (onaltılık renk).
//  Malzeme dışarıda: MeshStandardMaterial({ vertexColors, roughness .36, metalness .18, envMap }).
//
// Yapım: gövde parçaları kesitlerden "loft" ile örülür. Her kesit renkli açıklıklardan (span) oluşur;
// açıklık sınırlarında nokta kopyalanır, böylece boya çizgileri keskin kalır, gölgelendirme yumuşak kalır.
// Boya düzeni: ana gövde c1, burun/kokpit kenarı/yan gövde omzu/motor kapağı sırtı c2 şerit,
// alt kısımlar ve aerodinamik parçalar karbon. Yaklaşık 6.5 bin üçgen.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const col = (c) => (c instanceof THREE.Color ? c : new THREE.Color(c));
const CARBON = col('#17181c'), CARBON2 = col('#202227'), DARK = col('#0b0c0f'), TUB = col('#101115');
const METAL = col('#7d858f'), GLASS = col('#b4c0cc'), VISOR = col('#121820');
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
      let zero = true;
      for (let k = first + 1; k <= last; k++) if (!same(first, k)) { zero = false; break; }
      if (zero) for (let k = first + 1; k <= last; k++) join(first, k);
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

// gövde kesiti: süperelips (üstü daralan), renk şeritleri, isteğe bağlı kokpit oyuğu (cw yarı genişlik, cd derinlik)
// açıklıklar: üst şerit (sol) · yan (sol) · alt (karbon) · yan (sağ) · üst şerit (sağ) · [kokpit içi]
function bodyRing(o) {
  const hh = (o.yt - o.yb) / 2, yc = (o.yt + o.yb) / 2, p = o.p, z = o.z;
  const P = (a) => {
    const s = Math.sin(a), c = Math.cos(a);
    const yn = Math.sign(c) * Math.pow(Math.abs(c), 2 / p);
    const xn = Math.sign(s) * Math.pow(Math.abs(s), 2 / p) * (1 - (o.tap * (1 + yn)) / 2);
    return [o.hw * xn, yc + hh * yn, z];
  };
  const solve = (xt) => {
    if (xt <= 1e-5) return 0;
    let lo = 0, hi = Math.PI / 2;
    for (let i = 0; i < 28; i++) { const m = (lo + hi) / 2; if (P(m)[0] < xt) lo = m; else hi = m; }
    return (lo + hi) / 2;
  };
  const tub = o.cw !== undefined, T = Math.PI * 2;
  const a0 = tub ? solve(o.cw) : 0, ac = Math.PI / 2 + o.cb;
  const ab = Math.min(ac - 0.05, Math.max(a0, solve(o.bw || 0)));
  const k = o.cols, n = o.n || [3, 5, 7], rim = tub && o.cw > 1e-4;
  const spans = [
    { pts: arc(P, a0, ab, n[0]), c: k.band },
    { pts: arc(P, ab, ac, n[1]), c: k.side },
    { pts: arc(P, ac, T - ac, n[2]), c: k.low },
    { pts: arc(P, T - ac, T - ab, n[1]), c: k.side },
    { pts: arc(P, T - ab, T - a0, n[0]), c: k.band, sharp: rim },
  ];
  if (tub) {
    const [xr, yr] = P(a0), d = o.cd;
    spans.push({ pts: [[-xr, yr, z], [-xr, yr - d * 0.5, z], [-xr * 0.8, yr - d, z], [xr * 0.8, yr - d, z], [xr, yr - d * 0.5, z], [xr, yr, z]], c: k.tub, sharp: rim });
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

// kanat profili (hücum kenarı 0 → firar kenarı 1); üst ve alt yüz ayrı renk
const PROF = {
  top: [[0, 0], [0.08, 0.42], [0.35, 0.5], [0.7, 0.32], [1, 0.06]],
  bot: [[1, 0.06], [1, -0.06], [0.7, -0.3], [0.35, -0.5], [0.08, -0.42], [0, 0]],
};
const PROF_L = { // hafif profil (ön kanat, kiriş kanat)
  top: [[0, 0], [0.2, 0.5], [0.62, 0.36], [1, 0.06]],
  bot: [[1, 0.06], [1, -0.06], [0.6, -0.48], [0.15, -0.46], [0, 0]],
};
// st: [{ x, y, z (hücum kenarı), c (veter), a (hücum açısı, + = firar kenarı yukarıda), t (kalınlık) }] X boyunca
function wing(st, prof, cTop, cBot) {
  const secs = st.map((s) => {
    const ca = Math.cos(s.a), sa = Math.sin(s.a);
    const pt = ([u, v]) => [s.x, s.y + u * s.c * sa + v * s.t * ca, s.z - u * s.c * ca + v * s.t * sa];
    return { spans: [{ pts: prof.top.map(pt), c: cTop, sharp: true }, { pts: prof.bot.map(pt), c: cBot }] };
  });
  return loft(secs, { cap0: { c: cBot }, cap1: { c: cBot } });
}
const sym = (xs, mk) => [...xs.slice().reverse().filter((x) => x > 0).map((x) => mk(-x)), ...xs.map((x) => mk(x))];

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
function box(w, h, d, x, y, z, c, rx = 0, ry = 0, rz = 0) {
  const g = new THREE.BoxGeometry(w, h, d);
  if (rx || ry || rz) g.applyMatrix4(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rx, ry, rz)));
  g.translate(x, y, z);
  return paint(g, c);
}
function rod(a, b, r, c, seg = 5) {
  const va = new THREE.Vector3(...a), vb = new THREE.Vector3(...b);
  const g = new THREE.CylinderGeometry(r, r, va.distanceTo(vb), seg, 1, true);
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), vb.clone().sub(va).normalize()));
  g.translate((va.x + vb.x) / 2, (va.y + vb.y) / 2, (va.z + vb.z) / 2);
  return paint(g, c);
}
function tube(pts, r, c, seg = 24, rad = 6) {
  return paint(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p))), seg, r, rad, false), c);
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

// ---------- gövde ----------
export function buildBody(team, helmet = '#ffffff') {
  const c1 = col(team.c1), c2 = col(team.c2), c3 = col(team.c3 || team.c2);
  const L = [], R = []; // L: tek parça / ortada; R: sol tarafta kurulup aynalanacak
  const add = (g) => L.push(g), side = (g) => R.push(g);

  // --- burun + monokok (kokpit oyuğu ile) ---
  const CH = curves({
    hw: [[2.765, 0.042], [2.745, 0.064], [2.71, 0.074], [2.5, 0.097], [2.2, 0.118], [1.9, 0.14], [1.6, 0.168], [1.3, 0.215], [1.0, 0.27], [0.7, 0.325], [0.45, 0.36], [0.1, 0.375], [-0.45, 0.365]],
    yt: [[2.765, 0.19], [2.745, 0.212], [2.71, 0.226], [2.5, 0.283], [2.2, 0.36], [1.9, 0.435], [1.6, 0.505], [1.3, 0.565], [1.0, 0.615], [0.7, 0.655], [0.5, 0.68], [0.2, 0.7], [0.0, 0.722], [-0.45, 0.732]],
    yb: [[2.765, 0.12], [2.745, 0.1], [2.71, 0.094], [2.5, 0.118], [2.2, 0.158], [1.9, 0.192], [1.6, 0.218], [1.38, 0.212], [1.18, 0.16], [0.98, 0.1], [0.78, 0.075], [-0.45, 0.075]],
    p: [[2.7, 2.4], [1.6, 2.6], [0.8, 3.0], [-0.45, 3.3]],
    tap: [[2.7, 0.3], [1.5, 0.27], [0.6, 0.17], [-0.45, 0.13]],
    cw: [[0.575, 0], [0.548, 0.12], [0.5, 0.185], [0.42, 0.22], [0.25, 0.238], [-0.45, 0.24]],
    cd: [[0.575, 0], [0.55, 0.16], [0.5, 0.26], [-0.45, 0.28]],
    bw: [[2.765, 0.06], [2.6, 0.075], [2.3, 0.068], [1.9, 0.05], [1.4, 0.034], [1.0, 0.028], [0.75, 0.036], [0.6, 0.038]],
  });
  const chZ = [2.765, 2.745, 2.71, 2.64, 2.54, 2.42, 2.28, 2.13, 1.98, 1.83, 1.68, 1.53, 1.38, 1.23, 1.08, 0.93, 0.8, 0.69, 0.61, 0.575, 0.555, 0.53, 0.5, 0.46, 0.4, 0.3, 0.15, -0.05, -0.25, -0.45];
  add(loft(chZ.map((z) => {
    const cw = z >= 0.575 ? 0 : CH.cw(z);
    return bodyRing({ z, hw: CH.hw(z), yt: CH.yt(z), yb: CH.yb(z), p: CH.p(z), tap: CH.tap(z), cw, cd: cw > 0 ? CH.cd(z) : 0,
      bw: Math.max(z > 0.55 ? CH.bw(z) : 0, cw > 1e-3 ? cw + 0.036 : 0), cb: 0.32, n: [3, 5, 7],
      cols: { band: c2, side: c1, low: CARBON, tub: TUB } });
  }), { cap0: { c: c2 } }));

  // --- motor kapağı (sırtında c2 şerit, altı karbon) ---
  const EC = curves({
    hw: [[-0.17, 0.25], [-0.35, 0.29], [-0.6, 0.3], [-0.9, 0.29], [-1.2, 0.26], [-1.5, 0.215], [-1.8, 0.17], [-2.05, 0.135], [-2.25, 0.11], [-2.42, 0.085]],
    yt: [[-0.17, 0.86], [-0.35, 0.895], [-0.6, 0.905], [-0.9, 0.872], [-1.2, 0.81], [-1.5, 0.742], [-1.8, 0.677], [-2.05, 0.632], [-2.25, 0.606], [-2.42, 0.59]],
    yb: [[-0.17, 0.5], [-0.4, 0.1], [-1.6, 0.09], [-1.8, 0.13], [-2.05, 0.27], [-2.3, 0.37], [-2.42, 0.42]],
    tap: [[-0.17, 0.55], [-0.6, 0.55], [-1.2, 0.5], [-2.42, 0.36]],
    bw: [[-0.92, 0], [-1.05, 0.04], [-1.6, 0.034], [-2.42, 0.024]],
  });
  const ecZ = [-0.17, -0.25, -0.4, -0.6, -0.85, -1.05, -1.25, -1.45, -1.65, -1.85, -2.05, -2.22, -2.34, -2.42];
  add(loft(ecZ.map((z) => bodyRing({ z, hw: EC.hw(z), yt: EC.yt(z), yb: EC.yb(z), p: 2.6, tap: EC.tap(z), bw: EC.bw(z), cb: 0.5, n: [3, 5, 7],
    cols: { band: c2, side: c1, low: CARBON } })), { cap0: { c: c1 }, cap1: { c: CARBON } }));

  // --- hava girişi (kask arkasında, koyu ağız + gövde rengi dudak) ---
  const AB = curves({
    hw: [[-0.115, 0.105], [-0.25, 0.122], [-0.45, 0.122], [-0.7, 0.1], [-0.95, 0.068], [-1.15, 0.035]],
    yt: [[-0.115, 1.0], [-0.25, 1.006], [-0.45, 0.99], [-0.7, 0.955], [-0.95, 0.912], [-1.15, 0.868]],
    yb: [[-0.115, 0.85], [-0.25, 0.83], [-0.45, 0.81], [-1.15, 0.8]],
  });
  const abSec = (z, c) => bodyRing({ z, hw: AB.hw(z), yt: AB.yt(z), yb: AB.yb(z), p: 2.4, tap: 0.62, bw: 0, cb: 0.4, n: [2, 4, 5], cols: { band: c, side: c, low: c } });
  const ab0 = abSec(-0.115, DARK);
  add(loft([
    { ...shrink(ab0, 0.72, -0.05, DARK), orient: [0, 0, 1] }, ab0, abSec(-0.115, c1),
    ...[-0.2, -0.32, -0.48, -0.66, -0.85, -1.0, -1.15].map((z) => abSec(z, c1)),
  ], { cap0: { c: DARK, n: [0, 0, 1] } }));
  add(box(0.022, 0.12, 0.05, 0, 0.925, -0.15, c1)); // ağız ortasındaki taşıyıcı (roll hoop bıçağı)
  // T-kamera (c3)
  add(box(0.024, 0.04, 0.045, 0, 1.02, -0.24, CARBON));
  add(box(0.15, 0.026, 0.06, 0, 1.046, -0.24, c3));

  // köpek balığı yüzgeci (ince, alçak)
  add(plateYZ([[-0.55, 0.86], [-0.62, 0.975], [-1.0, 0.958], [-1.9, 0.875], [-2.06, 0.64], [-1.95, 0.6], [-1.5, 0.7], [-1.0, 0.78]], -0.006, 0.012, c1));

  // --- yan gövde (sidepod): yüksek ağız, derin alt kesim, omuzda c2 şerit ---
  const SP = curves({
    xi: [[0.5, 0.3], [-0.25, 0.3], [-0.62, 0.28], [-0.98, 0.25], [-1.3, 0.22], [-1.58, 0.18], [-1.78, 0.14]],
    xo: [[0.5, 0.685], [0.44, 0.715], [0.32, 0.74], [0.12, 0.752], [-0.25, 0.745], [-0.62, 0.7], [-0.98, 0.6], [-1.3, 0.48], [-1.58, 0.36], [-1.78, 0.24]],
    yt: [[0.5, 0.655], [0.44, 0.66], [0.32, 0.658], [0.12, 0.647], [-0.25, 0.612], [-0.62, 0.55], [-0.98, 0.475], [-1.3, 0.405], [-1.58, 0.34], [-1.78, 0.3]],
    yb: [[0.5, 0.47], [0.44, 0.34], [0.32, 0.13], [0.12, 0.07], [-1.58, 0.075], [-1.78, 0.1]],
    xu: [[0.5, 0.64], [0.44, 0.6], [0.32, 0.5], [0.12, 0.47], [-0.25, 0.455], [-0.62, 0.43], [-0.98, 0.39], [-1.3, 0.34], [-1.58, 0.27], [-1.78, 0.2]],
  });
  const podSec = (z, cc) => {
    const xi = SP.xi(z), xo = SP.xo(z), yt = SP.yt(z), yb = SP.yb(z), xu = SP.xu(z);
    const r = Math.min(0.075, (yt - yb) * 0.3), ys = yt - 0.02 - r, ym = Math.min(ys, yb + (yt - yb) * 0.58), h = ym - yb;
    const top = [[xi, yt], [xi + (xo - r - xi) * 0.4, yt - 0.006], [xi + (xo - r - xi) * 0.75, yt - 0.013], [xo - r, yt - 0.02]];
    const sh = [90, 60, 30, 0].map((d) => [xo - r + r * Math.cos((d * Math.PI) / 180), ys + r * Math.sin((d * Math.PI) / 180)]);
    const wall = [[xo, ys], [xo, (ys + ym) / 2], [xo, ym]];
    const b = (t) => { // S biçimli alt kesim (kübik Bezier)
      const p0 = [xo, ym], p1 = [xo, ym - h * 0.5], p2 = [xu + (xo - xu) * 0.08, yb + h * 0.42], p3 = [xu, yb], u = 1 - t;
      return [0, 1].map((i) => u * u * u * p0[i] + 3 * u * u * t * p1[i] + 3 * u * t * t * p2[i] + t * t * t * p3[i]);
    };
    const uc = [0, 0.2, 0.4, 0.6, 0.8, 1].map(b);
    const bot = [[xu, yb], [xi, yb], [xi, yt]];
    const Z = (a) => a.map((p) => [p[0], p[1], z]);
    return { spans: [
      { pts: Z(top), c: cc || c1 }, { pts: Z(sh), c: cc || c2 }, { pts: Z(wall), c: cc || c1 },
      { pts: Z(uc), c: cc || c1, sharp: true }, { pts: Z(bot), c: cc || CARBON, sharp: true },
    ] };
  };
  const sp0 = podSec(0.5, DARK);
  side(loft([
    { ...shrink(sp0, 0.8, -0.06, DARK), orient: [0, 0, 1] }, sp0, podSec(0.5),
    ...[0.46, 0.4, 0.32, 0.2, 0.05, -0.2, -0.45, -0.7, -0.95, -1.2, -1.42, -1.62, -1.78].map((z) => podSec(z)),
  ], { cap0: { c: DARK, n: [0, 0, 1] }, cap1: { c: c1 } }));

  // --- kokpit: kask (vizörlü) + halo ---
  const hel = new THREE.SphereGeometry(0.135, 14, 7, 0, Math.PI * 2, 0, Math.PI * 0.62);
  hel.scale(1, 1.04, 1.12); hel.translate(0, 0.815, 0.0);
  add(paint(hel, helmet));
  const vis = new THREE.SphereGeometry(0.1368, 12, 3, Math.PI / 2 - 0.95, 1.9, 0.98, 0.5);
  vis.scale(1, 1.04, 1.12); vis.translate(0, 0.815, 0.0);
  add(paint(vis, VISOR));
  const hp = [[0.255, 0.712, -0.215], [0.266, 0.8, -0.135], [0.262, 0.885, 0.0], [0.228, 0.93, 0.16], [0.135, 0.946, 0.29], [0, 0.95, 0.342]];
  add(tube([...hp, ...hp.slice(0, -1).reverse().map((p) => [-p[0], p[1], p[2]])], 0.025, CARBON, 30, 6));
  add(tube([[0, 0.95, 0.342], [0, 0.885, 0.45], [0, 0.765, 0.56], [0, 0.64, 0.665]], 0.021, CARBON, 8, 6));

  // aynalar (yan gövde ağzının üstünde)
  {
    const m = [ellRing(0.47, 0.752, 0.475, 0.045, 0.022, 4, 11, c1), ellRing(0.47, 0.752, 0.445, 0.077, 0.033, 4, 11, c1), ellRing(0.47, 0.752, 0.405, 0.077, 0.033, 4, 11, c1)];
    side(loft(m, { cap0: { c: c1 }, cap1: { c: GLASS } }));
    side(rod([0.47, 0.645, 0.42], [0.47, 0.725, 0.43], 0.011, CARBON, 4));
    side(rod([0.33, 0.67, 0.47], [0.405, 0.745, 0.44], 0.011, CARBON, 4));
  }

  // --- zemin (floor) + kenar kanatçıkları + ön çitler ---
  {
    const half = [[0.2, 1.22], [0.45, 1.18], [0.62, 1.08], [0.76, 0.88], [0.845, 0.55], [0.87, 0.1], [0.875, -0.7], [0.87, -1.12], [0.84, -1.27], [0.74, -1.36], [0.6, -1.41], [0.53, -1.45]];
    add(plateXZ([...half, ...half.slice().reverse().map(([x, z]) => [-x, z])], 0.04, 0.025, CARBON));
    side(plateYZ([[-0.45, 0.064], [-1.3, 0.064], [-1.3, 0.16], [-1.16, 0.165], [-0.75, 0.1], [-0.45, 0.08]], 0.83, 0.014, CARBON2)); // kenar kanadı
    for (const x of [0.3, 0.43, 0.56]) side(plateYZ([[1.17, 0.045], [0.62, 0.064], [0.62, 0.1], [0.9, 0.16], [1.17, 0.215]], x, 0.01, CARBON2));
  }

  // --- difüzör: yükselen tavan, yan duvarlar, dikey kanatçıklar ---
  {
    const roof = (z) => 0.06 + 0.31 * Math.pow(Math.min(1, Math.max(0, (-1.4 - z) / 0.92)), 1.35);
    const zs = [-1.4, -1.6, -1.8, -1.98, -2.15, -2.32];
    add(loft(zs.map((z) => ({ spans: [{ c: DARK, pts: [[0.53, roof(z), z], [-0.53, roof(z), z], [-0.53, roof(z) + 0.018, z], [0.53, roof(z) + 0.018, z], [0.53, roof(z), z]] }] })), { cap1: { c: CARBON } }));
    side(plateYZ([[-1.4, 0.04], [-2.33, 0.04], [-2.33, 0.4], [-2.15, roof(-2.15) + 0.03], [-1.8, roof(-1.8) + 0.03], [-1.4, 0.09]], 0.528, 0.018, CARBON));
    for (const x of [0.17, 0.35]) side(plateYZ([[-1.55, 0.06], [-2.31, 0.05], [-2.31, roof(-2.31)], [-2.0, roof(-2.0)], [-1.75, roof(-1.75)], [-1.55, roof(-1.55)]], x - 0.005, 0.01, CARBON2));
    // arka fren kanalı levhası (lastiğin iç yanında)
    side(plateYZ([[-1.6, 0.12], [-2.12, 0.12], [-2.17, 0.32], [-2.06, 0.58], [-1.76, 0.6], [-1.6, 0.45]], 0.545, 0.014, CARBON));
  }

  // --- arka: çarpışma kutusu + yağmur ışığı, egzoz, pilon, kiriş kanat ---
  add(loft([ellRing(0, 0.35, -2.2, 0.09, 0.09, 4, 11, CARBON), ellRing(0, 0.355, -2.45, 0.078, 0.078, 4, 11, CARBON), ellRing(0, 0.36, -2.655, 0.062, 0.062, 4, 11, CARBON)], { cap1: { c: CARBON } }));
  add(box(0.085, 0.06, 0.014, 0, 0.36, -2.66, RED));
  {
    const ex = new THREE.LatheGeometry([[0.0, -0.06], [0.04, -0.06], [0.04, 0.07], [0.052, 0.075], [0.056, -0.09]].map(([r, y]) => new THREE.Vector2(r, y)), 10);
    const n = ex.attributes.position.count, cc = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      const x = ex.attributes.position.getX(i), y = ex.attributes.position.getY(i), z = ex.attributes.position.getZ(i);
      const k = Math.hypot(x, z) < 0.045 && y < 0.065 ? DARK : METAL; cc.set([k.r, k.g, k.b], i * 3);
    }
    ex.rotateX(-Math.PI / 2); ex.translate(0, 0.53, -2.395);
    const g = ex.toNonIndexed(); g.computeVertexNormals();
    // renkler (indekssizde yeniden)
    const p = g.attributes.position, c = new Float32Array(p.count * 3);
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i) - 0.53, z = p.getZ(i) + 2.395;
      const k = Math.hypot(x, y) < 0.045 && z < -0.06 ? DARK : METAL; c.set([k.r, k.g, k.b], i * 3);
    }
    g.setAttribute('color', new THREE.BufferAttribute(c, 3)); g.deleteAttribute('uv');
    add(g);
  }
  add(box(0.024, 0.25, 0.13, 0, 0.69, -2.335, CARBON)); // kanat pilonu
  add(box(0.032, 0.05, 0.12, 0, 0.872, -2.41, CARBON)); // DRS eyleyici kaportası
  for (const [y, z, c, a] of [[0.448, -2.5, 0.1, 0.12], [0.492, -2.578, 0.09, 0.34]]) {
    add(wing(sym([0, 0.25, 0.49], (x) => ({ x, y, z, c, a, t: 0.014 })), PROF_L, CARBON, CARBON));
  }

  // --- arka kanat: ana kanat (uçları uç plakasına kıvrılır) + uç plakaları + LED şerit ---
  {
    const xs = [0, 0.25, 0.38, 0.44, 0.47, 0.492], curl = [0, 0, -0.006, -0.02, -0.042, -0.07];
    add(wing(sym(xs, (x) => { const i = xs.indexOf(Math.abs(x)); return { x, y: 0.8 + curl[i], z: -2.235, c: 0.27, a: 0.2, t: 0.032 }; }), PROF, c1, CARBON));
    const ep = [[-2.19, 0.7], [-2.185, 0.84], [-2.21, 0.93], [-2.27, 1.0], [-2.36, 1.045], [-2.48, 1.066], [-2.7, 1.066], [-2.765, 1.05], [-2.795, 1.01], [-2.8, 0.72], [-2.77, 0.6], [-2.71, 0.49], [-2.65, 0.43], [-2.53, 0.43], [-2.5, 0.52], [-2.43, 0.61], [-2.33, 0.67], [-2.25, 0.695]];
    side(plateYZ(ep, 0.492, 0.022, c1));
    side(box(0.012, 0.25, 0.012, 0.503, 0.86, -2.803, RED));
  }

  // --- ön kanat: 4 eleman (dışa doğru yükselir) + uç plakaları ---
  {
    const xs = [0.15, 0.36, 0.56, 0.72, 0.84, 0.93];
    const f = (x) => { const t = Math.max(0, (Math.abs(x) - 0.15) / 0.78); return t * t; };
    const els = [
      { y: 0.072, dy: 0.02, z: 2.8, dz: -0.03, c: 0.27, a: 0.06, da: 0.1, t: 0.022, top: CARBON },
      { y: 0.112, dy: 0.045, z: 2.56, dz: -0.01, c: 0.15, a: 0.28, da: 0.2, t: 0.016, top: c1 },
      { y: 0.158, dy: 0.055, z: 2.45, dz: 0, c: 0.125, a: 0.5, da: 0.18, t: 0.014, top: c1 },
      { y: 0.205, dy: 0.04, z: 2.36, dz: 0, c: 0.11, a: 0.72, da: 0.08, t: 0.012, top: c2 },
    ];
    for (const e of els) add(wing(sym(xs, (x) => ({ x, y: e.y + e.dy * f(x), z: e.z + e.dz * f(x), c: e.c, a: e.a + e.da * f(x), t: e.t })), PROF_L, e.top, CARBON));
    side(plateYZ([[2.835, 0.035], [2.85, 0.11], [2.82, 0.19], [2.73, 0.255], [2.58, 0.305], [2.42, 0.335], [2.3, 0.335], [2.255, 0.29], [2.25, 0.16], [2.27, 0.06], [2.31, 0.035]], 0.928, 0.018, c1));
  }

  // --- süspansiyon: salıncaklar, itme/çekme çubukları, rot ---
  for (const [a, b, r] of [
    // ön
    [[0.13, 0.5, 1.98], [0.69, 0.53, 1.79], 0.016], [[0.15, 0.53, 1.55], [0.69, 0.53, 1.79], 0.016],
    [[0.1, 0.21, 2.02], [0.71, 0.19, 1.78], 0.016], [[0.14, 0.18, 1.45], [0.71, 0.19, 1.78], 0.016],
    [[0.69, 0.21, 1.73], [0.12, 0.47, 1.69], 0.014], [[0.11, 0.33, 1.9], [0.7, 0.35, 1.92], 0.012],
    // arka
    [[0.14, 0.5, -1.55], [0.66, 0.54, -1.83], 0.016], [[0.1, 0.52, -2.05], [0.66, 0.54, -1.83], 0.016],
    [[0.15, 0.17, -1.5], [0.67, 0.17, -1.84], 0.016], [[0.1, 0.27, -2.12], [0.67, 0.17, -1.84], 0.016],
    [[0.65, 0.52, -1.8], [0.12, 0.2, -1.68], 0.014], [[0.1, 0.36, -2.05], [0.66, 0.34, -1.99], 0.012],
  ]) side(rod(a, b, r, CARBON));

  const g = mergeGeometries([...L, ...R, ...R.map(mirrorX)], false);
  g.computeBoundingSphere();
  return g;
}

// arka kanat flapı (pivot = firar kenarı, orijinde). Üstü c2, altı karbon.
export function buildFlap(team) {
  const c2 = col(team.c2);
  const xs = [0, 0.25, 0.38, 0.44, FLAP.span], curl = [0, 0, -0.004, -0.012, -0.028];
  const ca = Math.cos(FLAP.a), sa = Math.sin(FLAP.a);
  const g = wing(sym(xs, (x) => { const i = xs.indexOf(Math.abs(x)); return { x, y: -FLAP.c * sa + curl[i], z: FLAP.c * ca, c: FLAP.c, a: FLAP.a, t: FLAP.t }; }), PROF, c2, CARBON);
  g.computeBoundingSphere();
  return g;
}


// önizleme sayfası için (models/onizleme.html?m=arac)  &takim=0..9  &drs  &hepsi (10 takım yan yana)
const TAKIMLAR = [
  ['#13235b', '#e8b425', '#f4f4f4'], ['#0aa59a', '#f4f4f4', '#12312f'], ['#9d1622', '#f0c23b', '#1c1c1c'], ['#eef1f4', '#d6202f', '#1b2433'], ['#5b2a9c', '#c9ced6', '#ff7a2e'],
  ['#1f3e7a', '#ff8a1f', '#f4f4f4'], ['#202326', '#9be22d', '#f4f4f4'], ['#0f6b3c', '#f4f4f4', '#c8a24a'], ['#f2c516', '#1a1a1a', '#e23b2e'], ['#58b7e8', '#f6e7c8', '#164a6e'],
];
const KASK = ['#ff3d2e', '#ffffff', '#ffd23f', '#2a6cff', '#f4f4f4', '#ff8a1f', '#e8e8e8', '#ffcc00', '#1f1f1f', '#ffffff'];
export async function preview({ env, q }) {
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.36, metalness: 0.18, envMap: env });
  let T = null;
  try { T = await import('./teker.js'); } catch (e) { console.warn(e); }
  const tyreMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.75, color: '#ffd23f' });
  const rimMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.4, metalness: 0.6, envMap: env });
  const car = (i) => {
    const [c1, c2, c3] = TAKIMLAR[i], team = { c1, c2, c3 };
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
  return car(Math.max(0, Math.min(9, +(q && q.get('takim')) || 1)));
}
