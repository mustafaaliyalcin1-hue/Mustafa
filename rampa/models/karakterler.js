// ============================================================
//  TEPETAKLAK · ANA KARAKTERLER — ortak iskelet, yardımcılar, animasyon, kayıt defteri
//
//  SÖZLEŞME (karakter dosyaları ve index.html buna güvenir, değiştirme):
//   - Her karakter dosyası (karakter-<id>.js) şunu dışa verir:
//       export const INFO = { id, ad, yas, meslek, renk }      // renk: arayüz vurgusu (#hex)
//       export function build(THREE, K, g, opt)                 // g: boş THREE.Group, K: bu dosyadaki yardımcılar
//     build() g'nin içine modeli kurar ve K.rig(...) ile iskeleti döndürür/doldurur (aşağıya bak).
//   - Eksenler: karakter +X'e bakar, Y yukarı, +Z sağ el tarafı. Ayaklar y=0'a basar. Birim metre.
//   - g.userData.arms = [sağKolPivotu, solKolPivotu] — omuzda; rotation.z>0 kolu öne kaldırır.
//     El ortası pivotun ~0.6 m altında (silah sağ kolun yerel (0,-0.6,0) noktasına takılır).
//   - g.userData.legs = [sağBacak, solBacak] — kalçada; rotation.z>0 bacağı öne atar.
//   - g.userData.tick(dt, durum) her karede çağrılır: dirsek, diz, ayak bileği, gövde, nefes, baş.
//     durum: { sp: m/s (ileri +), run: bool, armed: bool }  — kol/bacak salınımını index.html verir.
//   - Malzemeler MeshStandard/MeshPhysical; dokular kodla çizilir (dış dosya, fotoğraf yok).
//
//  Dışa verilenler: K (yardımcılar), KARAKTERLER (liste), olustur(THREE, id, opt) → THREE.Group
// ============================================================

import * as THREE_NS from 'three';

const TAU = Math.PI * 2;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const gauss = (x, s) => Math.exp(-(x * x) / (2 * s * s));

// ---------- tekrarlanabilir rastgele ve değer gürültüsü ----------
function rng(seed = 1) { let s = (seed * 9301 + 49297) % 233280 || 1; return () => (s = (s * 16807) % 2147483647) / 2147483647; }
function hash2(x, y, s = 0) { let h = (x * 374761393 + y * 668265263 + s * 2147483647) | 0; h = (h ^ (h >>> 13)) * 1274126177 | 0; return ((h ^ (h >>> 16)) >>> 0) / 4294967295; }
function vnoise(x, y, s = 0) {
  const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
  const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
  const a = hash2(xi, yi, s), b = hash2(xi + 1, yi, s), c = hash2(xi, yi + 1, s), d = hash2(xi + 1, yi + 1, s);
  return lerp(lerp(a, b, u), lerp(c, d, u), v);
}
function fbm(x, y, o = 4, s = 0) { let t = 0, a = .5, f = 1; for (let i = 0; i < o; i++) { t += a * vnoise(x * f, y * f, s + i * 17); f *= 2; a *= .5; } return t; }
// döşenebilir gürültü (periyot p hücre)
function tnoise(x, y, p, s = 0) {
  const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi, m = n => ((n % p) + p) % p;
  const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
  const a = hash2(m(xi), m(yi), s), b = hash2(m(xi + 1), m(yi), s), c = hash2(m(xi), m(yi + 1), s), d = hash2(m(xi + 1), m(yi + 1), s);
  return lerp(lerp(a, b, u), lerp(c, d, u), v);
}
function tfbm(x, y, p, o = 4, s = 0) { let t = 0, a = .5, f = 1; for (let i = 0; i < o; i++) { t += a * tnoise(x * f, y * f, p * f, s + i * 17); f *= 2; a *= .5; } return t; }

// ---------- tuval dokuları ----------
function canvas(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
function tex(THREE, c, o = {}) {
  const t = new THREE.CanvasTexture(c);
  if (o.color !== false) t.colorSpace = THREE.SRGBColorSpace;
  if (o.repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(o.repeat[0], o.repeat[1]); }
  t.anisotropy = 4; t.needsUpdate = true; return t;
}
// yükseklik fonksiyonundan (0..1) normal haritası; döşenebilirse kenarlar sarılır
function normalFromHeight(THREE, W, H, hf, strength = 2, o = {}) {
  const hgt = new Float32Array(W * H);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) hgt[y * W + x] = hf(x, y);
  const c = canvas(W, H), g = c.getContext('2d'), im = g.createImageData(W, H), d = im.data;
  const at = (x, y) => hgt[((y + H) % H) * W + ((x + W) % W)];
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const dx = (at(x + 1, y) - at(x - 1, y)) * strength, dy = (at(x, y + 1) - at(x, y - 1)) * strength;
    const l = Math.hypot(dx, dy, 1), i = (y * W + x) * 4;
    d[i] = (-dx / l * .5 + .5) * 255; d[i + 1] = (dy / l * .5 + .5) * 255; d[i + 2] = (1 / l * .5 + .5) * 255; d[i + 3] = 255;
  }
  g.putImageData(im, 0, 0);
  return tex(THREE, c, { color: false, repeat: o.repeat });
}
const hex = c => '#' + new THREE_NS.Color(c).getHexString();
function shade(c, k) { const C = new THREE_NS.Color(c); C.multiplyScalar(k); return '#' + C.getHexString(); }
function mixc(a, b, t) { return '#' + new THREE_NS.Color(a).lerp(new THREE_NS.Color(b), t).getHexString(); }

// Kumaş: { map, normalMap, roughness } — tür: 'pamuk' | 'kot' | 'deri' | 'orgu' | 'kanvas' | 'naylon' | 'suet'
// rep: kaç kez tekrar (UV 0..1 boyunca). Ölçek gerçekçi görünsün diye parça boyuna göre seçilir.
const FABCACHE = new Map();
function fabric(THREE, kind, color, rep = [4, 4], o = {}) {
  const key = kind + ':' + color + ':' + rep.join('x') + ':' + JSON.stringify(o);
  if (FABCACHE.has(key)) return FABCACHE.get(key);
  const S = 256, c = canvas(S, S), g = c.getContext('2d'), im = g.createImageData(S, S), d = im.data;
  const base = new THREE.Color(color), hsl = {}; base.getHSL(hsl);
  let hf;
  if (kind === 'kot') {
    // dimi dokuma: çapraz ipler, beyaz atkı ipliği aralardan görünür, hafif soluk lekeler
    hf = (x, y) => { const w = ((x + y) % 4) < 2 ? 1 : 0; return .55 * w + .25 * tnoise(x / 3, y / 24, S / 3, 3) + .2 * tnoise(x / 32, y / 32, S / 32, 9); };
    for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
      const w = ((x + y) % 4) < 2, n = tfbm(x / 32, y / 32, 8, 3, 5), streak = tnoise(x / 2, y / 40, S / 2, 7);
      const fade = clamp((n - .45) * 1.6 + (o.fade || 0), 0, 1) * .55;
      const C = base.clone().lerp(new THREE.Color(0xdde6f0), (w ? .05 : .32) + fade * .5 + streak * .06);
      const i = (y * S + x) * 4; d[i] = C.r * 255; d[i + 1] = C.g * 255; d[i + 2] = C.b * 255; d[i + 3] = 255;
    }
  } else if (kind === 'deri') {
    hf = (x, y) => { const n = tfbm(x / 6, y / 6, S / 6, 3, 2); const cr = Math.abs(tnoise(x / 40, y / 40, S / 40, 11) - .5) < .02 ? -.6 : 0; return n + cr * .5; };
    for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
      const n = tfbm(x / 48, y / 48, S / 48, 3, 4), g2 = tnoise(x / 5, y / 5, S / 5, 6);
      const C = base.clone().multiplyScalar(.82 + n * .35 + g2 * .06);
      const i = (y * S + x) * 4; d[i] = C.r * 255; d[i + 1] = C.g * 255; d[i + 2] = C.b * 255; d[i + 3] = 255;
    }
  } else if (kind === 'orgu') {
    // örgü (kazak/kapüşonlu): V biçimli ilmekler
    hf = (x, y) => { const cx = x % 8, cy = y % 10; const v = Math.abs(cx - 4) / 4; return .5 + .5 * Math.sin((cy / 10 + v * .5) * TAU) * (1 - v * .3); };
    for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
      const n = tfbm(x / 40, y / 40, S / 40, 3, 8), h = hf(x, y);
      const C = base.clone().multiplyScalar(.82 + h * .22 + n * .12);
      const i = (y * S + x) * 4; d[i] = C.r * 255; d[i + 1] = C.g * 255; d[i + 2] = C.b * 255; d[i + 3] = 255;
    }
  } else if (kind === 'naylon') {
    hf = (x, y) => ((x >> 1) + (y >> 1)) % 2 ? .6 : .4;
    for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
      const n = tfbm(x / 50, y / 50, S / 50, 3, 12);
      const C = base.clone().multiplyScalar(.9 + n * .18);
      const i = (y * S + x) * 4; d[i] = C.r * 255; d[i + 1] = C.g * 255; d[i + 2] = C.b * 255; d[i + 3] = 255;
    }
  } else if (kind === 'suet') {
    hf = (x, y) => tfbm(x / 3, y / 3, S / 3, 2, 21);
    for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
      const n = tfbm(x / 20, y / 20, S / 20, 4, 22);
      const C = base.clone().multiplyScalar(.85 + n * .28);
      const i = (y * S + x) * 4; d[i] = C.r * 255; d[i + 1] = C.g * 255; d[i + 2] = C.b * 255; d[i + 3] = 255;
    }
  } else { // pamuk / kanvas: düz dokuma
    const k = kind === 'kanvas' ? 3 : 2;
    hf = (x, y) => .5 + .25 * Math.sin(x / k * Math.PI) * Math.sin(y / k * Math.PI) + .2 * tnoise(x / 4, y / 4, S / 4, 31);
    for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
      const n = tfbm(x / 40, y / 40, S / 40, 3, 30), fib = tnoise(x / 1.5, y / 9, S / 1.5, 33);
      const C = base.clone().multiplyScalar(.9 + n * .14 + fib * .06);
      const i = (y * S + x) * 4; d[i] = C.r * 255; d[i + 1] = C.g * 255; d[i + 2] = C.b * 255; d[i + 3] = 255;
    }
  }
  g.putImageData(im, 0, 0);
  const res = {
    map: tex(THREE, c, { repeat: rep }),
    normalMap: normalFromHeight(THREE, S, S, hf, kind === 'deri' ? 1.6 : kind === 'kot' ? 2.2 : 1.8, { repeat: rep }),
    roughness: { kot: .92, deri: .42, orgu: .95, naylon: .55, suet: .98, kanvas: .9, pamuk: .9 }[kind] || .9,
  };
  FABCACHE.set(key, res); return res;
}
// kumaş malzemesi: sheen ile kumaş tüyü hissi
function clothMat(THREE, kind, color, rep, o = {}) {
  const f = fabric(THREE, kind, color, rep, o.tex);
  const m = new THREE.MeshPhysicalMaterial({
    map: f.map, normalMap: f.normalMap, normalScale: new THREE.Vector2(o.ns || .6, o.ns || .6), roughness: o.roughness ?? f.roughness,
    metalness: 0, sheen: kind === 'deri' || kind === 'naylon' ? 0 : .6, sheenRoughness: .8, sheenColor: new THREE.Color(color).lerp(new THREE.Color(0xffffff), .3),
    clearcoat: kind === 'deri' ? .35 : 0, clearcoatRoughness: .5, side: o.side ?? THREE.FrontSide,
  });
  return m;
}

// Cilt: renk + gözenek normal haritası (yüz için ayrı yüz dokusu var)
function skinMat(THREE, tone, o = {}) {
  const S = 256, c = canvas(S, S), g = c.getContext('2d'), im = g.createImageData(S, S), d = im.data, base = new THREE.Color(tone);
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const n = tfbm(x / 40, y / 40, S / 40, 4, 41), r = tfbm(x / 12, y / 12, S / 12, 2, 42);
    const C = base.clone(); C.r *= .95 + n * .1 + r * .03; C.g *= .94 + n * .08; C.b *= .93 + n * .08;
    const i = (y * S + x) * 4; d[i] = clamp(C.r, 0, 1) * 255; d[i + 1] = clamp(C.g, 0, 1) * 255; d[i + 2] = clamp(C.b, 0, 1) * 255; d[i + 3] = 255;
  }
  g.putImageData(im, 0, 0);
  const rep = o.rep || [3, 3];
  return new THREE.MeshPhysicalMaterial({
    map: tex(THREE, c, { repeat: rep }), roughness: o.roughness ?? .52, metalness: 0,
    normalMap: normalFromHeight(THREE, S, S, (x, y) => tnoise(x / 2.2, y / 2.2, S / 2.2, 43) * .7 + tnoise(x / 9, y / 9, S / 9, 44) * .3, 1.4, { repeat: [rep[0] * 2, rep[1] * 2] }),
    normalScale: new THREE.Vector2(.35, .35), sheen: .25, sheenRoughness: .6, sheenColor: new THREE.Color(0xffd5c0),
    clearcoat: .08, clearcoatRoughness: .6,
  });
}

// ---------- geometri: kesitlerden örülen gövde (loft) ----------
// rings: [{ y, w, d, dB?, x?, z?, p?, tw? }]  — y boyunca; w: yarı genişlik (z), d: ön yarı derinlik (+x), dB: arka yarı derinlik,
//   x/z: kesit merkezi kayması, p: süperelips üssü (2 = elips, 3 = köşeli), tw: kesitin y etrafında dönmesi (rad)
// opt: { seg: çevre bölümü, sub: halkalar arası ara adım, cap0, cap1, arc: [a0, a1] (açık kesit; ör. önü açık ceket), flip }
// UV: u çevre (0 arkadan başlar, 0.5 ön), v uzunluk (0 ilk halka).
function loft(THREE, rings, opt = {}) {
  const seg = opt.seg || 28, sub = opt.sub ?? 3;
  // Catmull-Rom ile halkaları sıklaştır
  const keys = ['y', 'w', 'd', 'dB', 'x', 'z', 'p', 'tw'];
  const R = rings.map(r => ({ y: r.y, w: r.w, d: r.d, dB: r.dB ?? r.d, x: r.x || 0, z: r.z || 0, p: r.p || 2, tw: r.tw || 0 }));
  const dense = [];
  for (let i = 0; i < R.length - 1; i++) {
    const p0 = R[Math.max(0, i - 1)], p1 = R[i], p2 = R[i + 1], p3 = R[Math.min(R.length - 1, i + 2)];
    for (let s = 0; s < (sub + 1); s++) {
      const t = s / (sub + 1), t2 = t * t, t3 = t2 * t, o = {};
      for (const k of keys) o[k] = .5 * ((2 * p1[k]) + (-p0[k] + p2[k]) * t + (2 * p0[k] - 5 * p1[k] + 4 * p2[k] - p3[k]) * t2 + (-p0[k] + 3 * p1[k] - 3 * p2[k] + p3[k]) * t3);
      if (k_bad(o)) o.w = Math.max(o.w, 1e-4);
      dense.push(o);
    }
  }
  dense.push(R[R.length - 1]);
  function k_bad(o) { return o.w < 1e-4 || o.d < 1e-4; }
  const a0 = opt.arc ? opt.arc[0] : 0, a1 = opt.arc ? opt.arc[1] : TAU, closed = !opt.arc;
  const cols = closed ? seg + 1 : seg + 1;
  const pos = [], uv = [], idx = [];
  // kümülatif uzunluk (v için)
  let L = [0];
  for (let i = 1; i < dense.length; i++) L.push(L[i - 1] + Math.hypot(dense[i].y - dense[i - 1].y, dense[i].x - dense[i - 1].x, dense[i].z - dense[i - 1].z));
  const total = L[L.length - 1] || 1;
  const pt = (r, a) => {
    // a=0 arka (-x), a=π/2 sağ (+z)... a=π ön (+x)
    const ca = -Math.cos(a), sa = Math.sin(a), pw = 2 / r.p;
    const dd = ca > 0 ? r.d : r.dB;
    let x = Math.sign(ca) * Math.pow(Math.abs(ca), pw) * dd, z = Math.sign(sa) * Math.pow(Math.abs(sa), pw) * r.w;
    if (r.tw) { const c = Math.cos(r.tw), s = Math.sin(r.tw); [x, z] = [x * c - z * s, x * s + z * c]; }
    return [x + r.x, r.y, z + r.z];
  };
  for (let i = 0; i < dense.length; i++) {
    for (let j = 0; j < cols; j++) {
      const a = a0 + (a1 - a0) * j / seg;
      pos.push(...pt(dense[i], a)); uv.push(closed ? j / seg : j / seg, L[i] / total);
    }
  }
  for (let i = 0; i < dense.length - 1; i++) for (let j = 0; j < seg; j++) {
    const A = i * cols + j, B = A + 1, C = A + cols, D = C + 1;
    if (opt.flip) idx.push(A, B, C, B, D, C); else idx.push(A, C, B, B, C, D);
  }
  const addCap = (ri, up) => {
    const r = dense[ri], cIdx = pos.length / 3; pos.push(r.x, r.y, r.z); uv.push(.5, ri ? 1 : 0);
    for (let j = 0; j < seg; j++) {
      const A = ri * cols + j, B = A + 1;
      if (up !== !!opt.flip) idx.push(cIdx, A, B); else idx.push(cIdx, B, A);
    }
  };
  // y artarken kesitler: alt kapak aşağı, üst kapak yukarı bakmalı
  const asc = dense[dense.length - 1].y >= dense[0].y;
  if (opt.cap0 && closed) addCap(0, !asc);
  if (opt.cap1 && closed) addCap(dense.length - 1, asc);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  if (closed) seamFix(geo, dense.length, cols);
  return geo;
}
// kapalı kesitlerde ilk/son sütunun normallerini ortala (dikiş izi kalmasın)
function seamFix(geo, rows, cols) {
  const n = geo.attributes.normal;
  for (let i = 0; i < rows; i++) {
    const a = i * cols, b = i * cols + cols - 1;
    const x = n.getX(a) + n.getX(b), y = n.getY(a) + n.getY(b), z = n.getZ(a) + n.getZ(b), l = Math.hypot(x, y, z) || 1;
    n.setXYZ(a, x / l, y / l, z / l); n.setXYZ(b, x / l, y / l, z / l);
  }
  n.needsUpdate = true;
}

// Bir yol boyunca tüp (saç kuyruğu, kemer, kablo, kordon): pts THREE.Vector3[], r(t) yarıçap fonksiyonu
function tube(THREE, pts, r, opt = {}) {
  const curve = new THREE.CatmullRomCurve3(pts);
  const N = opt.n || 40, seg = opt.seg || 14, pos = [], uv = [], idx = [];
  const frames = curve.computeFrenetFrames(N, false);
  for (let i = 0; i <= N; i++) {
    const t = i / N, p = curve.getPointAt(t), rr = typeof r === 'function' ? r(t) : r, N1 = frames.normals[i], B1 = frames.binormals[i];
    const sx = opt.sx || 1;
    for (let j = 0; j <= seg; j++) {
      const a = j / seg * TAU, c = Math.cos(a) * rr * sx, s = Math.sin(a) * rr;
      pos.push(p.x + N1.x * c + B1.x * s, p.y + N1.y * c + B1.y * s, p.z + N1.z * c + B1.z * s); uv.push(j / seg, t);
    }
  }
  for (let i = 0; i < N; i++) for (let j = 0; j < seg; j++) { const A = i * (seg + 1) + j, B = A + 1, C = A + seg + 1, D = C + 1; idx.push(A, B, C, B, D, C); }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); geo.setIndex(idx);
  geo.computeVertexNormals(); seamFix(geo, N + 1, seg + 1); return geo;
}

// ---------- baş: yontulmuş küre ----------
// p: { r (taban yarıçap), w, h, d (eksen ölçekleri), jaw (çene genişliği 0..1), chin, cheek, brow, nose{len,width,tip,bridge,up},
//      lips{full, width}, eyeY, eyeX (göz aralığı yarısı, m), eyeDepth, female (yumuşak hatlar) }
// Döner: { geo, eyes: [{pos}], sample(dir) }   — geo SphereGeometry UV'lerini korur: ön yüz u=0.5, v=0.5 civarı.
function sculptHead(THREE, p) {
  const r = p.r || .1, geo = new THREE.SphereGeometry(r, p.seg || 96, p.rows || 72);
  const pos = geo.attributes.position, v = new THREE.Vector3(), sy = p.h || 1.18;
  const eyeY = p.eyeY ?? .06, eyeX = p.eyeX ?? .3, nose = Object.assign({ len: .22, width: .14, tip: .18, bridge: .07, up: 0 }, p.nose || {}), lips = Object.assign({ full: .05, width: .26 }, p.lips || {});
  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i).divideScalar(r);
    const x = v.x, y = v.y, z = v.z;   // birim küre: x ön, y yukarı, z yan
    // derinlik (x) ve genişlik (z) ölçekleri
    let X = x * (p.dep || 1.08), Y = y * sy, Z = z * (p.wid || .86);
    const front = smooth(-.2, .6, x);   // ön yüz ağırlığı
    // kafatası arkası dolgun, ense daralır
    if (x < 0) { X *= 1 + .06 * smooth(.6, -.2, y); if (y < -.2) X *= 1 - .25 * smooth(-.2, -.9, y); }
    // çene hattı: alt yarıda yanlar daralır; erkekte köşeli
    const low = smooth(-.05, -.75, y);
    Z *= 1 - low * (1 - (p.jaw ?? .78)) * (.6 + .4 * front);
    if (!p.female) { const jawCorner = gauss(y + .5, .15) * smooth(-.3, .2, x) * smooth(.4, .9, Math.abs(z)); Z *= 1 + .05 * jawCorner; }
    // çene ucu öne
    X += (p.chin ?? .06) * gauss(y + .78, .14) * gauss(z, .3) * front;
    // ağız bölgesi hafif öne (dişler/maksilla)
    X += .05 * gauss(y + .42, .2) * gauss(z, .35) * front;
    // elmacık kemikleri
    X += (p.cheek ?? .045) * gauss(y - (eyeY - .2), .14) * gauss(Math.abs(z) - .55, .16) * front;
    Z *= 1 + (p.cheek ?? .045) * .6 * gauss(y - (eyeY - .18), .2) * front;
    // kaş kemeri
    X += (p.brow ?? .05) * gauss(y - (eyeY + .2), .07) * gauss(Math.abs(z) - .3, .3) * front;
    // göz çukurları (içe)
    const ez = Math.abs(z) - eyeX, ey = y - eyeY;
    X -= (p.eyeDepth ?? .09) * gauss(ez, .13) * gauss(ey, .1) * front;
    // alın düzlüğü
    X -= .03 * gauss(y - .55, .2) * front;
    // burun: köprü + sırt + uç + kanatlar
    const nz = Math.abs(z), ny = y;
    const ridge = gauss(nz, nose.bridge) * smooth(eyeY + .1, eyeY - .05, ny) * smooth(-.45 + nose.up, -.18, ny);   // köprüden uca doğru
    const prof = lerp(.05, nose.len, smooth(eyeY + .05, -.25 + nose.up, ny));
    X += prof * ridge * front;
    X += nose.tip * gauss(nz, .09) * gauss(ny + .3 - nose.up, .07) * front;
    X += nose.tip * .45 * gauss(nz - nose.width, .06) * gauss(ny + .32 - nose.up, .06) * front;   // kanatlar
    X -= .03 * gauss(nz - nose.width * .55, .03) * gauss(ny + .38 - nose.up, .03) * front;           // burun deliği gölgesi
    // filtrum oluğu
    X -= .012 * gauss(nz, .03) * gauss(ny + .45, .05) * front;
    // dudaklar
    const lw = lips.width;
    X += lips.full * gauss(ny + .5, .04) * smooth(lw, lw * .4, nz) * front;          // üst dudak
    X += lips.full * 1.15 * gauss(ny + .6, .045) * smooth(lw * .9, lw * .3, nz) * front; // alt dudak
    X -= .02 * gauss(ny + .555, .012) * smooth(lw, lw * .5, nz) * front;              // dudak çizgisi
    X -= .02 * gauss(ny + .72, .04) * gauss(nz, .2) * front;                           // dudak altı çukuru
    // şakaklar içe
    Z -= .04 * gauss(y - .25, .18) * gauss(x - .2, .3);
    if (p.female) { X *= 1 - .02 * low; }
    pos.setXYZ(i, X * r, Y * r, Z * r);
  }
  geo.computeVertexNormals();
  const eyes = [1, -1].map(s => {
    // göz merkezini yüzeyden biraz içeride yerleştir
    const ang = Math.asin(clamp(eyeX * (p.wid || .86) / ((p.dep || 1.08)), -1, 1));
    return { pos: new THREE.Vector3(Math.cos(ang) * r * (p.dep || 1.08) * .86 - (p.eyeDepth ?? .09) * r * .65, eyeY * sy * r, s * eyeX * (p.wid || .86) * r) };
  });
  return { geo, eyes, r, sy };
}
// küre UV'sine (u: yatay açı, v: dikey) boyamak için: yön (x ön, y yukarı, z yan) → tuval pikseli
function headUV(x, y, z, W, H) {
  const l = Math.hypot(x, y, z) || 1; x /= l; y /= l; z /= l;
  let phi = Math.atan2(z, -x); if (phi < 0) phi += TAU;
  const th = Math.acos(clamp(y, -1, 1));
  return [phi / TAU * W, th / Math.PI * H];
}
// açılarla: lon (ön=0, +z sağ +), lat (yukarı +) → piksel
function faceUV(lon, lat, W, H) { return headUV(Math.cos(lat) * Math.cos(lon), Math.sin(lat), Math.cos(lat) * Math.sin(lon), W, H); }

// Göz küresi: sklera + iris + gözbebeği, üstü parlak kornea
function eyeMat(THREE, iris = 0x5a3a1e) {
  const W = 256, H = 128, c = canvas(W, H), g = c.getContext('2d');
  g.fillStyle = '#eee8e0'; g.fillRect(0, 0, W, H);
  // ince damarlar kenarlarda
  const R = rng(7); g.strokeStyle = 'rgba(170,60,60,.25)'; g.lineWidth = 1;
  for (let k = 0; k < 30; k++) { const x = R() * W, y = R() * H; if (Math.abs(x - W / 2) < 40) continue; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + (R() - .5) * 30, y + (R() - .5) * 20, x + (R() - .5) * 40, y + (R() - .5) * 30); g.stroke(); }
  const cx = W / 2, cy = H / 2, ir = 25;
  const col = new THREE.Color(iris);
  const gr = g.createRadialGradient(cx, cy, 2, cx, cy, ir);
  gr.addColorStop(0, '#000'); gr.addColorStop(.32, '#050505'); gr.addColorStop(.36, mixc(iris, 0x000000, .35)); gr.addColorStop(.7, hex(iris)); gr.addColorStop(.93, mixc(iris, 0x000000, .5)); gr.addColorStop(1, 'rgba(40,30,25,1)');
  g.save(); g.translate(cx, cy); g.scale(1, 2); g.translate(-cx, -cy); // equirect: dikeyde 2× sıkışık
  g.fillStyle = gr; g.beginPath(); g.arc(cx, cy, ir, 0, TAU); g.fill();
  // iris lifleri
  g.globalAlpha = .35; for (let k = 0; k < 90; k++) { const a = k / 90 * TAU; g.strokeStyle = k % 2 ? mixc(iris, 0xffffff, .35) : mixc(iris, 0x000000, .4); g.beginPath(); g.moveTo(cx + Math.cos(a) * ir * .38, cy + Math.sin(a) * ir * .38); g.lineTo(cx + Math.cos(a) * ir * .92, cy + Math.sin(a) * ir * .92); g.stroke(); }
  g.globalAlpha = 1; g.fillStyle = '#020202'; g.beginPath(); g.arc(cx, cy, ir * .33, 0, TAU); g.fill(); g.restore();
  // kenarlar hafif gölgeli
  const sh = g.createLinearGradient(0, 0, W, 0); sh.addColorStop(0, 'rgba(120,90,80,.35)'); sh.addColorStop(.3, 'rgba(0,0,0,0)'); sh.addColorStop(.7, 'rgba(0,0,0,0)'); sh.addColorStop(1, 'rgba(120,90,80,.35)');
  g.fillStyle = sh; g.fillRect(0, 0, W, H);
  return new THREE.MeshPhysicalMaterial({ map: tex(THREE, c), roughness: .08, clearcoat: 1, clearcoatRoughness: .02, ior: 1.38 });
}

// ---------- el ----------
// Sağ/sol el; yerel orijin bilek, parmaklar -y yönüne uzanır, avuç içi -x... (kol aşağı sarkarken avuç içi bacağa bakar)
// side: +1 sağ (z+), -1 sol. s: ölçek. curl: parmak bükümü (0 düz, 1 yumruk).
function hand(THREE, mat, side = 1, s = 1, curl = .35, o = {}) {
  const g = new THREE.Group();
  const palm = loft(THREE, [
    { y: 0, w: .026 * s, d: .019 * s, p: 2.2 },
    { y: -.03 * s, w: .038 * s, d: .016 * s, p: 2.6 },
    { y: -.075 * s, w: .043 * s, d: .014 * s, p: 2.6 },
    { y: -.095 * s, w: .04 * s, d: .012 * s, p: 2.4 },
  ], { seg: 20, sub: 2, cap0: true, cap1: true });
  // avuç: genişlik z boyunca (kol yanında sarkarken avuç içi gövdeye: el düzlemi x-y), burada w=z eksenine dik olsun diye döndür
  const pm = new THREE.Mesh(palm, mat); pm.rotation.y = Math.PI / 2; pm.castShadow = true; g.add(pm);
  // parmaklar: işaret→serçe, el düzlemi x boyunca (döndürüldü)
  const F = [[.03, .046, .0095], [.01, .05, .0098], [-.01, .047, .0092], [-.028, .038, .0082]];
  F.forEach(([px, len, rr], k) => {
    let par = new THREE.Group(); par.position.set(px * s, -.092 * s, 0); g.add(par);
    const segs = [len * .45, len * .32, len * .26];
    segs.forEach((L, j) => {
      const jnt = new THREE.Group();
      // bükülme: parmaklar avuç içine doğru (el sarkarken avuç içi gövdeye bakar)
      jnt.rotation.x = side * curl * (j === 0 ? .5 : .8);
      par.add(jnt);
      const r0 = rr * s * (1 - j * .1), geo = new THREE.CapsuleGeometry(r0, L * s - r0 * 2 + .002, 4, 10);
      const m = new THREE.Mesh(geo, mat); m.position.y = -L * s / 2; m.castShadow = true; jnt.add(m);
      if (j === 2 && o.nails !== false) { const nl = new THREE.Mesh(new THREE.SphereGeometry(r0 * .8, 10, 6, 0, TAU, 0, Math.PI / 2), o.nailMat || mat); nl.scale.set(1, 1.4, .35); nl.position.set(0, -L * s * .62, -side * r0 * .55); nl.rotation.x = side * -Math.PI / 2; jnt.add(nl); }
      const nx = new THREE.Group(); nx.position.y = -L * s; jnt.add(nx); par = nx;
    });
  });
  // başparmak
  let th = new THREE.Group(); th.position.set(.024 * s, -.02 * s, -side * .012 * s); th.rotation.set(-side * .7, 0, .5); g.add(th);
  [.032, .028, .024].forEach((L, j) => {
    const r0 = .0108 * s * (1 - j * .1), m = new THREE.Mesh(new THREE.CapsuleGeometry(r0, L * s - r0 * 2 + .002, 4, 10), mat);
    m.position.y = -L * s / 2; m.castShadow = true; th.add(m); const nx = new THREE.Group(); nx.position.y = -L * s; nx.rotation.x = side * curl * .4; th.add(nx); th = nx;
  });
  return g;
}

// ---------- ayakkabı ----------
// ayak boyunca +x (burun), orijin ayak bileğinin altı (topuk ~ -0.3·len). o: { len, w, h, sole (renk), upper (malzeme), toe }
function shoe(THREE, upperMat, soleMat, o = {}) {
  const L = o.len || .28, W = o.w || .05, H = o.h || .1, g = new THREE.Group();
  // taban: kenarlı yassı loft (x boyunca) → loft y'de örülür, sonra döndürülür
  const sole = loft(THREE, [
    { y: -L * .32, w: W * .78, d: .015, dB: .015, p: 3 },
    { y: -L * .2, w: W * .92, d: .015, p: 3 },
    { y: 0, w: W * .82, d: .015, p: 3 },
    { y: L * .3, w: W * 1.02, d: .015, p: 3 },
    { y: L * .55, w: W * .9, d: .015, p: 2.6 },
    { y: L * .66, w: W * .45, d: .013, p: 2.2 },
  ], { seg: 24, sub: 3, cap0: true, cap1: true });
  sole.rotateZ(Math.PI / 2).rotateY(Math.PI); const sm = new THREE.Mesh(sole, soleMat); sm.position.y = .016; sm.castShadow = true; g.add(sm);
  // üst: dikey kesitler topuktan buruna; yükseklik azalır
  const up = loft(THREE, [
    { y: -L * .3, w: W * .62, d: H * .5, dB: H * .5, x: H * .52, p: 2.2 },
    { y: -L * .22, w: W * .82, d: H * .55, x: H * .55, p: 2.4 },
    { y: 0, w: W * .8, d: H * .5, x: H * .5, p: 2.6 },
    { y: L * .22, w: W * .92, d: H * .33, x: H * .34, p: 2.6 },
    { y: L * .45, w: W * .9, d: H * .24, x: H * .25, p: 2.4 },
    { y: L * .6, w: W * .62, d: H * .17, x: H * .19, p: 2.2 },
    { y: L * .65, w: W * .2, d: H * .08, x: H * .14, p: 2 },
  ], { seg: 26, sub: 3, cap0: true, cap1: true });
  up.rotateZ(Math.PI / 2).rotateY(Math.PI); const um = new THREE.Mesh(up, upperMat); um.position.y = .02; um.castShadow = true; g.add(um);
  return g;
}

// ---------- saç ----------
// Saç dokusu: tel tel çizgiler + yoğunluk maskesi (alfa). mask(u,v) → 0..1 (u,v baş UV'si).
function hairTex(THREE, color, maskFn, o = {}) {
  const W = o.W || 1024, H = o.H || 512, c = canvas(W, H), g = c.getContext('2d');
  const base = new THREE.Color(color);
  g.fillStyle = hex(base); g.fillRect(0, 0, W, H);
  const R = rng(o.seed || 3);
  // teller: yön akışı flow(u,v) → açı
  const flow = o.flow || ((u, v) => Math.PI / 2);
  for (let k = 0; k < (o.strands || 9000); k++) {
    let x = R() * W, y = R() * H; const len = (o.len || 22) * (.5 + R());
    const l = .55 + R() * .9; g.strokeStyle = mixc(base, l > 1 ? 0xffffff : 0x000000, Math.abs(l - 1) * (l > 1 ? .5 : .8)); g.globalAlpha = .35 + R() * .45; g.lineWidth = .7 + R() * 1.1;
    g.beginPath(); g.moveTo(x, y);
    for (let s = 0; s < 4; s++) { const a = flow(x / W, y / H) + (R() - .5) * .25; x += Math.cos(a) * len / 4; y += Math.sin(a) * len / 4; g.lineTo(x, y); }
    g.stroke();
  }
  g.globalAlpha = 1;
  // alfa maskesi ayrı tuval (siyah-beyaz)
  const a = canvas(W / 2, H / 2), ga = a.getContext('2d'), im = ga.createImageData(W / 2, H / 2), d = im.data;
  for (let y = 0; y < H / 2; y++) for (let x = 0; x < W / 2; x++) {
    const u = x / (W / 2), v = y / (H / 2), m = clamp(maskFn(u, v), 0, 1);
    const n = hash2(x, y, 5) * .5 + vnoise(x / 1.5, y / 6, 9) * .5;
    const val = clamp((m - (1 - m) * .2) * 1.3 + (n - .5) * (1 - Math.abs(m - .5) * 2) * 1.2, 0, 1);
    const i = (y * W / 2 + x) * 4; d[i] = d[i + 1] = d[i + 2] = val * 255; d[i + 3] = 255;
  }
  ga.putImageData(im, 0, 0);
  const map = tex(THREE, c), alphaMap = tex(THREE, a, { color: false });
  const nrm = normalFromHeight(THREE, 256, 128, (x, y) => vnoise(x / 1, y / 7, 13) * .7 + vnoise(x / 3, y / 2, 14) * .3, 2.5);
  return new THREE.MeshPhysicalMaterial({
    map, alphaMap, alphaTest: o.alphaTest ?? .45, transparent: false, roughness: o.roughness ?? .55, metalness: 0,
    normalMap: nrm, normalScale: new THREE.Vector2(.8, .8), sheen: .9, sheenRoughness: .35, sheenColor: base.clone().lerp(new THREE.Color(0xffffff), .35),
    side: THREE.DoubleSide,
  });
}
// başın yüzeyinden normal boyunca öteleyerek kabuk (saç, sakal, şapka iç yüzü). off(x,y,z) → metre (yön birim küre).
function shell(THREE, headGeo, off) {
  const g = headGeo.clone(), p = g.attributes.position, n = g.attributes.normal, v = new THREE.Vector3(), m = new THREE.Vector3();
  const r = headGeo.parameters ? headGeo.parameters.radius : 1;
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i); m.fromBufferAttribute(n, i);
    const u = v.clone().normalize(), o = off(u.x, u.y, u.z);
    v.addScaledVector(m, o); p.setXYZ(i, v.x, v.y, v.z);
  }
  g.computeVertexNormals(); return g;
}

// ---------- iskelet ----------
// ölçüler: { hipY, hipW (kalça eklemi yanal), thigh, shin, ankleY?, shoulderY, shoulderW, upper, fore, neckY, headY }
// Parçalar karakter dosyasında bu grupların içine eklenir.
function rig(THREE, g, m) {
  const R = {};
  R.pelvis = new THREE.Group(); R.pelvis.position.set(0, m.hipY, 0); g.add(R.pelvis);
  R.spine = new THREE.Group(); R.spine.position.set(0, .06, 0); R.pelvis.add(R.spine);       // bel
  R.chest = new THREE.Group(); R.chest.position.set(0, m.shoulderY - m.hipY - .06 - .2, 0); R.spine.add(R.chest);  // göğüs (omuzların 0.2 altı)
  R.neck = new THREE.Group(); R.neck.position.set(0, m.neckY - (m.shoulderY - .2), 0); R.chest.add(R.neck);
  R.head = new THREE.Group(); R.head.position.set(0, m.headY - m.neckY, 0); R.neck.add(R.head);
  // kollar: index.html bunları (arms) döndürür — gövdeyle beraber eğilsinler diye göğüse bağlı
  R.arms = []; R.elbows = []; R.wrists = [];
  for (const s of [1, -1]) {
    const sh = new THREE.Group(); sh.position.set(0, .2, s * m.shoulderW); R.chest.add(sh);
    const el = new THREE.Group(); el.position.set(0, -m.upper, 0); sh.add(el);
    const wr = new THREE.Group(); wr.position.set(0, -m.fore, 0); el.add(wr);
    R.arms.push(sh); R.elbows.push(el); R.wrists.push(wr);
  }
  R.legs = []; R.knees = []; R.ankles = [];
  for (const s of [1, -1]) {
    const hp = new THREE.Group(); hp.position.set(0, m.hipY, s * m.hipW); g.add(hp);
    const kn = new THREE.Group(); kn.position.set(0, -m.thigh, 0); hp.add(kn);
    const an = new THREE.Group(); an.position.set(0, -m.shin, 0); kn.add(an);
    R.legs.push(hp); R.knees.push(kn); R.ankles.push(an);
  }
  g.userData.arms = R.arms; g.userData.legs = R.legs; g.userData.rig = R;
  // animasyon durumu
  const A = { t: Math.random() * 10, prev: [0, 0], swing: [0, 0], bob: 0, blink: 2 + Math.random() * 3, blinkT: 0 };
  g.userData.tick = (dt, st = {}) => {
    dt = Math.min(dt || 1 / 60, .1); A.t += dt;
    const sp = Math.abs(st.sp || 0), run = !!st.run && sp > 3, moving = sp > .1;
    // dizler: bacak öne doğru giderken (salınım evresi) bük, geri giderken (basma evresi) hafif bük
    for (let k = 0; k < 2; k++) {
      const a = R.legs[k].rotation.z, da = (a - A.prev[k]) / dt; A.prev[k] = a;
      let bend;
      if (a > 1.1) bend = 1.5;                       // oturma
      else if (!moving) bend = .04;
      else {
        const amp = run ? .55 : .4, x = clamp(a / amp, -1, 1);
        bend = da > 0 ? (run ? 1.35 : .75) * (1 - x * x) * .9 + .12 : .1 + (run ? .2 : .08) * Math.max(0, x);
      }
      A.swing[k] = lerp(A.swing[k], bend, 1 - Math.exp(-dt * 22));
      R.knees[k].rotation.z = -A.swing[k];
      // ayak bileği: zemine paralel kalmaya çalış
      R.ankles[k].rotation.z = a > 1.1 ? -0 : clamp(-(a - A.swing[k]) * .7, -.6, .6);
    }
    // dirsekler: yürürken hafif, koşarken 90°, silah tutarken düz
    const elb = st.armed ? 0 : moving ? (run ? 1.45 : .3 + .15 * Math.abs(Math.sin(A.t * 4))) : .14;
    for (let k = 0; k < 2; k++) {
      const armUp = R.arms[k].rotation.z;
      const want = st.armed && k === 0 ? 0 : st.armed ? .2 : elb + Math.max(0, armUp) * .35;
      R.elbows[k].rotation.z = lerp(R.elbows[k].rotation.z, want, 1 - Math.exp(-dt * 14));
    }
    // gövde: koşarken öne eğil, kalça hafif döner (karşı bacakla), nefes
    const lean = run ? .16 : moving ? .04 : 0, hipTw = moving ? (R.legs[0].rotation.z - R.legs[1].rotation.z) * .12 : 0;
    R.spine.rotation.z = lerp(R.spine.rotation.z, -lean, 1 - Math.exp(-dt * 6));
    R.pelvis.rotation.y = hipTw;
    R.chest.rotation.y = -hipTw * 1.6;
    const breath = Math.sin(A.t * (run ? 5 : moving ? 2.6 : 1.6));
    R.chest.scale.set(1 + breath * .012, 1, 1 + breath * .006);
    // kalça yanal salınımı (ağırlık aktarımı)
    R.pelvis.rotation.x = moving ? Math.sin(A.t * (run ? 9 : 6)) * .02 : Math.sin(A.t * .7) * .008;
    // baş: dengeleyici, boşta etrafa bakar
    R.head.rotation.y = moving ? hipTw * .8 : Math.sin(A.t * .45) * .25 * smooth(.3, .9, Math.sin(A.t * .13));
    R.neck.rotation.z = lean * .6 + (moving ? 0 : Math.sin(A.t * .3) * .03);
    // göz kırpma
    if (R.lids) {
      A.blink -= dt; if (A.blink < 0) { A.blinkT = .14; A.blink = 2.2 + Math.random() * 4; }
      A.blinkT = Math.max(0, A.blinkT - dt); const c = A.blinkT > 0 ? Math.sin((1 - A.blinkT / .14) * Math.PI) : 0;
      for (const l of R.lids) l.rotation.z = lerp(l.userData.open, l.userData.closed, c);
    }
  };
  return R;
}

// Kapanabilir göz kapağı (üst): göz merkezinde dönen yarım küre kabuğu
function lid(THREE, mat, er, open = -.25, closed = .95) {
  const p = new THREE.Group();
  const m = new THREE.Mesh(new THREE.SphereGeometry(er * 1.12, 24, 12, 0, TAU, 0, Math.PI * .5), mat);
  // kabuk +y yarısı; döndürülünce öne iner
  p.add(m); p.userData.open = open; p.userData.closed = closed; p.rotation.z = open; return p;
}

// Basit mesh ekleme kısayolu
function add(THREE, parent, geo, mat, x = 0, y = 0, z = 0, o = {}) {
  const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = o.shadow !== false; m.receiveShadow = !!o.receive;
  if (o.rot) m.rotation.set(o.rot[0], o.rot[1], o.rot[2]); if (o.scale) m.scale.set(...o.scale); parent.add(m); return m;
}

export const K = {
  TAU, clamp, lerp, smooth, gauss, rng, hash2, vnoise, fbm, tnoise, tfbm,
  canvas, tex, normalFromHeight, hex, shade, mixc,
  fabric, clothMat, skinMat, eyeMat, hairTex,
  loft, tube, sculptHead, headUV, faceUV, shell, hand, shoe, lid, rig, add,
};

// ---------- kayıt defteri ----------
import * as KEREM from './karakter-kerem.js';
import * as ZEYNEP from './karakter-zeynep.js';
export const KARAKTERLER = [KEREM, ZEYNEP].map(m => ({ ...m.INFO, build: m.build }));

export function olustur(THREE, id, opt = {}, g) {
  const C = KARAKTERLER.find(c => c.id === id) || KARAKTERLER[0];
  g = g || new THREE.Group();
  C.build(THREE || THREE_NS, K, g, opt);
  g.userData.karakter = C.id;
  g.traverse(o => { if (o.isMesh) { o.castShadow = true; } });
  return g;
}
