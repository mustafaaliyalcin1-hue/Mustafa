// ============================================================
//  YAYALAR — Tepetaklak Rampa için gerçekçi, çeşitli insan modelleri (Three.js 0.170)
//  Sokak yayaları ve NPC'ler: polis, trafik polisi, doktor, hemşire, 112, satıcı, aşçı, garson,
//  işçi, kurye, iş insanı, öğrenci, turist, emekli, çocuk, koşucu, görevli...
//  Hepsi kodla kurulur (dış dosya yok), özgündür; hiçbir oyunun karakterinden alınmamıştır.
//
//  SÖZLEŞME (index.html buna güvenir, değiştirme):
//   - createPerson(opts) → THREE.Group. Kişi +x yönüne bakar, y yukarı, ayaklar y=0'a basar, boy ≈1.75 m.
//   - g.userData.arms = [sol, sağ] omuz eklemleri; rotation.z artı = kol öne kalkar (π/2 ileri uzanır).
//   - g.userData.legs = [sol, sağ] kalça eklemleri; rotation.z artı = bacak öne (1.45 oturma).
//   - g.userData.rig  = {hips, spine, head, ua:[2], fa:[2], th:[2], sh:[2]} (dirsek/diz: fa/sh rotation.z).
//   - g.userData.pose(durum, dt, hız) → durum: 'idle' 'walk' 'run' 'phone' 'talk' 'wave' 'sit' 'down' 'cheer'.
//   - Ana karakterler (ayrı thread) aynı eklem düzenini kullanırsa bu animasyonlar onlarda da çalışır.
//   - Telefonda hafif: her kişi ~11 parça, tek ortak malzeme (köşe renkleri), aynı görünüşler geometri paylaşır.
// ============================================================
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const TAU = Math.PI * 2;
// uzak görünüş: tek malzeme (tek çizim). Yakın görünüş: kumaş / deri / saç / parlak (ayakkabı, göz) ayrı malzeme ve doku.
const MAT = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.74, metalness: 0 });
MAT.name = 'YayaMat'; MAT.side = THREE.DoubleSide;
function bumpTex(W, H, height, rep) {
  const h = new Float32Array(W * H);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) h[y * W + x] = height(x / W, y / H);
  const d = new Uint8Array(W * H * 4), at = (x, y) => h[((y + H) % H) * W + ((x + W) % W)];
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const dx = (at(x + 1, y) - at(x - 1, y)), dy = (at(x, y + 1) - at(x, y - 1)), l = Math.hypot(dx, dy, 1), i = (y * W + x) * 4;
    d[i] = (-dx / l * .5 + .5) * 255; d[i + 1] = (-dy / l * .5 + .5) * 255; d[i + 2] = (1 / l * .5 + .5) * 255; d[i + 3] = 255;
  }
  const t = new THREE.DataTexture(d, W, H); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep[0], rep[1]);
  t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.anisotropy = 4; t.needsUpdate = true; return t;
}
const _n = (x, y, f, s) => Math.sin(x * f * TAU + Math.sin(y * 3 * TAU + s) * 1.3) * Math.cos(y * f * TAU * .7 + s * 2);
// kumaş: ince örgü + yumuşak kırışıklar
const CLOTH_N = bumpTex(256, 256, (u, v) => 0.9 * (Math.sin(u * 128 * TAU) * Math.sin(v * 128 * TAU)) * .35 + 1.6 * _n(u, v, 3, 1) * .5 + 1.2 * _n(v, u, 5, 4) * .35 + .8 * (Math.sin((u + v) * 64 * TAU)) * .2, [3, 3]);
// saç: tepeden aşağı inen tutamlar
const HAIR_N = bumpTex(256, 256, (u, v) => 2.2 * (Math.sin(u * 90 * TAU + Math.sin(v * TAU * 2) * 2) * .5 + Math.sin(u * 37 * TAU + 1.7) * .5) + .3 * Math.sin(v * 9 * TAU), [1, 1]);
// deri: hafif gözenek
const SKIN_N = bumpTex(128, 128, (u, v) => .25 * Math.sin(u * 61 * TAU + Math.sin(v * 47 * TAU) * 2) * Math.sin(v * 53 * TAU + Math.sin(u * 29 * TAU)), [4, 4]);
const MATS = [
  new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, normalMap: CLOTH_N, normalScale: new THREE.Vector2(0.45, 0.45), side: THREE.DoubleSide, name: 'YayaKumas' }),
  new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.52, normalMap: SKIN_N, normalScale: new THREE.Vector2(0.15, 0.15), sheen: 0.35, sheenRoughness: 0.6, sheenColor: new THREE.Color(0xff7b6b), name: 'YayaDeri' }),
  new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.46, normalMap: HAIR_N, normalScale: new THREE.Vector2(0.9, 0.9), side: THREE.DoubleSide, name: 'YayaSac' }),
  new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.3, metalness: 0.05, name: 'YayaParlak' }),
];
const COARSE = typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches;
const Q = { near: COARSE ? 16 : 32, shadow: COARSE ? 40 : 75 };
export function setQuality(o) { Object.assign(Q, o); }
export const MATERIALS = MATS;
const _c = new THREE.Color();

export function rng(seed) {
  let s = (seed >>> 0) || 1;
  return () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
const pick = (r, a) => a[Math.floor(r() * a.length) % a.length];
const sstep = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const mix = (a, b, k) => { const A = new THREE.Color(a), B = new THREE.Color(b); return A.lerp(B, k).getHex(); };

// ---------- geometri yardımcıları ----------
function paint(geo, fn, m = 0) {
  geo.userData.m = m;
  if (geo.attributes.uv1) geo.deleteAttribute('uv1');
  const p = geo.attributes.position, n = p.count, col = new Float32Array(n * 3);
  let lastHex = -1;
  for (let i = 0; i < n; i++) {
    const r = fn(p.getX(i), p.getY(i), p.getZ(i));
    let hex, sh = 1;
    if (typeof r === 'number') hex = r; else { hex = r[0]; sh = r[1]; }
    if (hex !== lastHex) { _c.setHex(hex); lastHex = hex; }
    col[i * 3] = _c.r * sh; col[i * 3 + 1] = _c.g * sh; col[i * 3 + 2] = _c.b * sh;
  }
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  return geo;
}
const solid = (geo, hex, sh = 1, m = 0) => paint(geo, () => [hex, sh], m);
function xf(geo, o) {
  if (o.sx || o.sy || o.sz) geo.scale(o.sx || 1, o.sy || 1, o.sz || 1);
  if (o.rx) geo.rotateX(o.rx); if (o.ry) geo.rotateY(o.ry); if (o.rz) geo.rotateZ(o.rz);
  geo.translate(o.x || 0, o.y || 0, o.z || 0);
  return geo;
}
// smooth body of revolution from [radius, y] key points (y may go up or down)
function lathe(pts, seg = 12, step = 0.018, arc = 0) {
  const dense = [];
  for (let i = 0; i < pts.length - 1; i++) {
    const [r0, y0] = pts[i], [r1, y1] = pts[i + 1], n = Math.max(1, Math.ceil(Math.abs(y1 - y0) / step));
    for (let k = 0; k < n; k++) { const t = k / n; dense.push([r0 + (r1 - r0) * t, y0 + (y1 - y0) * t]); }
  }
  dense.push(pts[pts.length - 1]);
  const sm = dense.map((p, i) => (i === 0 || i === dense.length - 1) ? p : [(dense[i - 1][0] + 2 * p[0] + dense[i + 1][0]) / 4, p[1]]);
  // LatheGeometry wants increasing y for outward normals
  if (sm[0][1] > sm[sm.length - 1][1]) sm.reverse();
  return new THREE.LatheGeometry(sm.map(([r, y]) => new THREE.Vector2(Math.max(0.0005, r), y)), seg, arc ? Math.PI / 2 - arc / 2 : 0, arc || TAU);
}
const sph = (w = 12, h = 9, ...a) => new THREE.SphereGeometry(1, w, h, ...a);
const box = (x, y, z) => new THREE.BoxGeometry(x, y, z);
const cyl = (rt, rb, h, s = 12, ...a) => new THREE.CylinderGeometry(rt, rb, h, s, 1, ...a);
// malzemeye göre gruplu birleştirme: grup sırası = malzeme numarası (0 kumaş, 1 deri, 2 saç, 3 parlak)
function merge(list) {
  const ok = list.filter(Boolean).map(g => { if (!g.index) { const n = g.attributes.position.count, idx = []; for (let i = 0; i < n; i++) idx.push(i); g.setIndex(idx); } if (!g.attributes.uv) g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2)); return g; });
  const by = [[], [], [], []]; ok.forEach(g => by[g.userData.m || 0].push(g));
  const subs = [], ids = [];
  by.forEach((a, i) => { if (a.length) { subs.push(a.length > 1 ? mergeGeometries(a, false) : a[0].clone()); ids.push(i); } });
  let m;
  if (subs.length > 1) m = mergeGeometries(subs, true);
  else { m = subs[0]; m.clearGroups(); m.addGroup(0, m.index.count, 0); }
  m.groups.forEach((gr, k) => gr.materialIndex = ids[k]);
  ok.forEach(g => g.dispose()); if (subs.length > 1) subs.forEach(g => g.dispose());
  m.computeBoundingSphere();
  return m;
}

// ---------- renk paletleri ----------
export const SKINS = [0xffdbc2, 0xf3c9a5, 0xe8b48a, 0xd9a066, 0xc68642, 0xa86b3c, 0x8d5524, 0x5c3a1e];
const HAIRS = [0x1b120c, 0x2b1d14, 0x3b2a1a, 0x5a3a22, 0x7a5230, 0xa87a48, 0xc9a26b, 0x8a3b1c];
const GREYS = [0x9a9a9a, 0xbdbdbd, 0xd9d9d6, 0x7d7d7d];
const TOPS = [0xd62828, 0x2a9d8f, 0xe9c46a, 0x264653, 0x8338ec, 0xe76f51, 0x3a86ff, 0xfb8500, 0x6a994e, 0x9c6644, 0xf1faee, 0x1d3557, 0x6d6875, 0xb5838d, 0x588157, 0xffb4a2, 0x22223b, 0xa8dadc, 0xbc4749, 0x4a4e69];
const PANTS = [0x2b2d42, 0x1d3557, 0x3d5a80, 0x4a5568, 0x22223b, 0x5c677d, 0x6b705c, 0xb7a88a, 0x111111, 0x7f5539];
const SHOES = [0x161616, 0x2a1d14, 0xf2f2f2, 0x5c4033, 0x1d3557, 0x8a8a8a];

// ---------- rastgele sivil ve meslek ön ayarları ----------
export function randomPed(seed) {
  const r = rng(seed * 7919 + 13), age = r() < .08 ? 'cocuk' : r() < .2 ? 'yasli' : r() < .45 ? 'genc' : 'yetiskin';
  const fem = r() < .5, o = { seed, age, fem, skin: pick(r, SKINS), shirt: pick(r, TOPS), pants: pick(r, PANTS), shoes: pick(r, SHOES) };
  o.hair = age === 'yasli' ? pick(r, GREYS) : pick(r, HAIRS);
  o.hairStyle = fem ? pick(r, ['uzun', 'uzun', 'atkuyrugu', 'topuz', 'kisa', 'kivircik', 'basortusu', 'basortusu']) : pick(r, ['kisa', 'kisa', 'kisa', 'kivircik', 'kel', 'yanli']);
  if (age === 'yasli' && !fem) o.hairStyle = pick(r, ['kelyan', 'kisa', 'kel']);
  if (o.hairStyle === 'basortusu') o.scarf = pick(r, [0x6d597a, 0xb56576, 0x355070, 0xe5989b, 0x9a8c98, 0x2a9d8f, 0xe9c46a, 0xf2e9e4]);
  o.top = fem ? pick(r, ['tisort', 'bluz', 'kazak', 'ceket', 'mont', 'elbise', 'gomlek', 'kapusonlu']) : pick(r, ['tisort', 'tisort', 'gomlek', 'kazak', 'ceket', 'mont', 'kapusonlu', 'polo']);
  o.bottom = o.top === 'elbise' ? 'elbise' : fem ? pick(r, ['pantolon', 'pantolon', 'etek', 'kot', 'sort']) : pick(r, ['pantolon', 'kot', 'kot', 'sort', 'esofman']);
  if (o.bottom === 'kot') o.pants = pick(r, [0x3d5a80, 0x2f4b7c, 0x4b6a9b, 0x23395b]);
  if (o.bottom === 'sort' && r() < .5) o.pants = pick(r, [0xb7a88a, 0x6b705c, 0x3d5a80]);
  if (o.hairStyle === 'basortusu') { if (o.bottom === 'sort') o.bottom = 'pantolon'; if (o.top === 'tisort') o.top = 'mont'; if (r() < .5) o.bottom = 'uzunetek'; }
  if (!fem) o.beard = pick(r, ['yok', 'yok', 'yok', 'biyik', 'sakal', 'kirli']);
  if (r() < .18) o.glasses = r() < .4 ? 'gunes' : 'numara';
  const a = r();
  o.item = a < .16 ? 'sirt' : a < .3 ? 'canta' : a < .38 ? 'poset' : a < .44 ? 'evrak' : null;
  if (age === 'cocuk') { o.item = r() < .6 ? 'sirt' : null; o.shirt = pick(r, [0xff595e, 0xffca3a, 0x8ac926, 0x1982c4, 0x6a4c93, 0xff924c]); if (o.hairStyle === 'basortusu') o.hairStyle = 'atkuyrugu'; o.beard = 'yok'; }
  if (age === 'yasli') { if (!fem && r() < .45) o.hat = 'kasket'; if (r() < .35) o.item = 'baston'; o.top = pick(r, ['ceket', 'kazak', 'mont', fem ? 'elbise' : 'gomlek']); if (o.top === 'elbise') o.bottom = 'elbise'; else if (o.bottom === 'sort') o.bottom = 'pantolon'; }
  if (age === 'genc' && r() < .12) o.hat = 'bere';
  o.bulk = age === 'cocuk' ? 1 : .86 + r() * .42;
  o.h = (age === 'cocuk' ? .58 + r() * .12 : age === 'yasli' ? .93 + r() * .06 : .95 + r() * .1) * (fem ? .95 : 1);
  return o;
}
export function rolePed(role, seed = 1) {
  const r = rng(seed * 104729 + role.length * 31);
  const base = randomPed(seed); base.item = null; base.glasses = r() < .12 ? 'numara' : null; base.hat = null;
  if (base.age === 'cocuk' || base.age === 'yasli') { base.age = 'yetiskin'; base.h = (.95 + r() * .1) * (base.fem ? .95 : 1); base.bulk = .9 + r() * .3; }
  if (base.hairStyle === 'basortusu' && /polis|trafik|isci|asci|kurye|sporcu/.test(role)) { base.hairStyle = 'topuz'; base.scarf = null; }
  if (base.hairStyle === 'basortusu') { base.hairStyle = 'basortusu'; }
  const set = (o) => Object.assign(base, o, { role });
  switch (role) {
    case 'polis': return set({ top: 'gomlek', shirt: 0x24324a, pants: 0x1b2433, bottom: 'pantolon', shoes: 0x111111, hat: 'kep', hatColor: 0x1b2433, police: true, beard: base.fem ? 'yok' : pick(r, ['yok', 'biyik']) });
    case 'trafik': return set({ top: 'gomlek', shirt: 0x24324a, pants: 0x1b2433, bottom: 'pantolon', shoes: 0x111111, hat: 'kep', hatColor: 0xf4f4f4, police: true, vest: 0xc6f135 });
    case 'doktor': return set({ top: 'gomlek', shirt: pick(r, [0x8ecae6, 0xffffff, 0x9fd8cb]), pants: pick(r, [0x343a40, 0x2b2d42, 0x4a4e69]), bottom: 'pantolon', shoes: 0x222222, coat: 0xf8f9fa, steth: true, tie: r() < .4 ? 0x1d3557 : null });
    case 'hemsire': return set({ top: 'tisort', shirt: pick(r, [0x48a9a6, 0x6fb6d6, 0x7b9acc]), bottom: 'pantolon', shoes: 0xf2f2f2, steth: r() < .5, scrubs: true, hairStyle: base.hairStyle === 'basortusu' ? 'basortusu' : 'topuz' }) && Object.assign(base, { pants: base.shirt });
    case 'saglik': return set({ top: 'mont', shirt: 0xc1121f, pants: 0x1d3557, bottom: 'pantolon', shoes: 0x111111, reflect: true });
    case 'satici': return set({ top: pick(r, ['gomlek', 'polo', 'kazak']), apron: pick(r, [0xf5f5f0, 0x2a9d8f, 0x6b3e26, 0xd62828]), bottom: 'pantolon', hat: !base.fem && r() < .3 ? 'kasket' : null });
    case 'asci': return set({ top: 'gomlek', shirt: 0xf8f9fa, pants: 0x2b2d42, bottom: 'pantolon', hat: 'asci', hatColor: 0xffffff, apron: 0xf5f5f0, shoes: 0x111111 });
    case 'garson': return set({ top: 'gomlek', shirt: 0xf8f9fa, vestPlain: 0x111111, pants: 0x111111, bottom: 'pantolon', shoes: 0x111111, tie: 0x111111, bow: true, apron: r() < .5 ? 0x111111 : null });
    case 'isci': return set({ top: 'tisort', shirt: pick(r, [0x6c757d, 0x264653, 0x3d405b]), pants: pick(r, [0x3d5a80, 0x495057]), bottom: 'pantolon', shoes: 0x5c4033, hat: 'kask', hatColor: pick(r, [0xffc300, 0xf8f9fa, 0xff8c00]), vest: 0xff7b00 });
    case 'kurye': return set({ top: 'mont', shirt: pick(r, [0xd62828, 0xff6b00, 0x2a9d8f, 0xf4d35e]), pants: 0x22223b, bottom: 'pantolon', shoes: 0x161616, item: 'kutu', itemColor: null });
    case 'is': return set({ top: 'ceket', shirt: pick(r, [0x2b2d42, 0x343a40, 0x1d3557, 0x3c3c3c]), inner: pick(r, [0xffffff, 0xdbe9f6]), tie: base.fem ? null : pick(r, [0x9d0208, 0x1d3557, 0x6a4c93, 0x2a9d8f]), bottom: base.fem && r() < .5 ? 'etek' : 'pantolon', shoes: 0x111111, item: r() < .6 ? 'evrak' : null }) && Object.assign(base, { pants: base.shirt });
    case 'ogrenci': return set({ age: 'genc', top: pick(r, ['tisort', 'kapusonlu']), bottom: 'kot', pants: 0x3d5a80, shoes: 0xf2f2f2, item: 'sirt' });
    case 'turist': return set({ top: pick(r, ['tisort', 'polo']), shirt: pick(r, [0xffd166, 0x06d6a0, 0xef476f, 0x118ab2, 0xffffff]), bottom: 'sort', pants: 0xc2b280, shoes: 0xf2f2f2, hat: 'sapka', hatColor: 0xe9d8a6, glasses: 'gunes', camera: true, item: 'sirt', hairStyle: base.hairStyle === 'basortusu' ? 'kisa' : base.hairStyle, scarf: null });
    case 'sporcu': return set({ top: 'tisort', shirt: pick(r, [0xff006e, 0x3a86ff, 0x8ac926, 0xffbe0b]), bottom: 'sort', pants: 0x111111, shoes: pick(r, [0xffffff, 0xff595e]) });
    case 'emekli': { const o = randomPed(seed * 3 + 1); Object.assign(o, { age: 'yasli', hair: pick(r, GREYS), h: .93 + r() * .06 }); if (!o.fem) { o.hat = r() < .5 ? 'kasket' : null; o.hairStyle = 'kelyan'; } o.top = pick(r, ['ceket', 'kazak']); if (o.bottom === 'sort') o.bottom = 'pantolon'; o.item = r() < .5 ? 'baston' : null; o.role = role; return o; }
    case 'cocuk': { const o = randomPed(seed); Object.assign(o, { age: 'cocuk', h: .58 + r() * .12, item: r() < .6 ? 'sirt' : null, beard: 'yok', hat: null }); if (o.hairStyle === 'basortusu') o.hairStyle = 'atkuyrugu'; o.role = role; return o; }
    case 'muhabir': return set({ top: 'ceket', shirt: pick(r, [0x6c757d, 0x264653, 0x8d99ae]), inner: 0xffffff });
    case 'kacakci': return set({ top: 'mont', shirt: 0x101114, pants: 0x1b1c20, bottom: 'pantolon', shoes: 0x0d0d0d, hat: 'bere', hatColor: 0x0d0d0d, glasses: 'gunes', beard: base.fem ? 'yok' : 'sakal' });
    case 'gorevli': return set({ top: 'gomlek', bottom: 'pantolon', hat: 'kep' });
    case 'hasta': return set({ top: 'tisort', shirt: 0x8ecae6, pants: 0x8ecae6, bottom: 'pantolon', shoes: 0xdddddd });
    default: return base;
  }
}
export const ROLES = ['polis', 'trafik', 'doktor', 'hemsire', 'saglik', 'satici', 'asci', 'garson', 'isci', 'kurye', 'is', 'ogrenci', 'turist', 'sporcu', 'emekli', 'cocuk', 'muhabir', 'gorevli'];

// ---------- ölçüler (yetişkin, ölçek 1) ----------
const HIP_Y0 = 0.94, HIP_Y = HIP_Y0, THIGH = 0.44, SHIN = 0.40, SPINE_Y = 0.07, SH_Y = 0.40, UA = 0.28, FA = 0.25, NECK = 0.56;

const GEO = new Map(); // aynı görünüş → aynı geometriler
export function geoCacheSize() { return GEO.size; }

function buildParts(o) {
  const fem = !!o.fem, bulk = o.bulk || 1, kid = o.age === 'cocuk', old = o.age === 'yasli';
  const skin = o.skin ?? 0xe0ac69, top = o.shirt ?? 0x4361ee, pants = o.pants ?? 0x2b2d42, shoes = o.shoes ?? 0x161616;
  const hairC = o.hair ?? 0x2b1d14, inner = o.inner ?? 0xffffff;
  const topT = o.top || 'tisort', bottom = o.bottom || 'pantolon';
  const longSleeve = /gomlek|ceket|mont|kazak|kapusonlu/.test(topT) && !o.shortSleeve && !o.scrubs;
  const skirt = bottom === 'etek' || bottom === 'elbise' || bottom === 'uzunetek';
  const dressC = bottom === 'elbise' ? top : pants;
  const untucked = /tisort|kazak|kapusonlu|bluz|polo|mont/.test(topT) || o.scrubs;
  const coat = o.coat ?? (topT === 'mont' && o.longCoat ? top : null);
  const jacket = topT === 'ceket' || topT === 'mont';
  const W = fem ? .9 : 1, ww = bulk; // width factors
  const skinD = mix(skin, 0x000000, .12), lip = mix(skin, 0x9b3b3b, .38);
  const sockC = o.socks ?? (shoes === 0xf2f2f2 ? 0xffffff : 0x222222);
  const vest = o.vest, refl = 0xdadfe3;
  const P = {};

  // ---- pelvis + kalça (hips grubuna göre) ----
  {
    const r = (fem ? 1.08 : 1) * (0.92 + 0.08 * ww);
    const g = lathe([[0.001, -0.13], [0.1 * r, -0.12], [0.14 * r, -0.07], [0.155 * r, 0], [0.148 * r, 0.06], [0.14 * r * ww, 0.12], [0.001, 0.125]], 12);
    xf(g, { sx: 0.7 * (0.9 + 0.1 * ww) });
    paint(g, (x, y) => {
      if (bottom === 'elbise') return [dressC, 1];
      if (untucked && y > 0.0) return [top, .96];
      if (jacket && y > -0.04) return [top, .94];
      if (y > 0.07 && y < 0.11 && !skirt) return [0x1a1410, 1];
      return [skirt ? dressC : pants, y < -0.09 ? .78 : .95];
    });
    const list = [g];
    if (skirt || coat) {
      const len = bottom === 'uzunetek' ? 0.83 : bottom === 'elbise' ? 0.48 : 0.42, flare = bottom === 'uzunetek' ? 0.25 : 0.22;
      const c = coat && !skirt ? coat : dressC, L = coat ? Math.max(len, 0.52) : len;
      const s = lathe([[0.15 * r, 0.1], [0.165 * r, 0], [0.19 * r, -0.15], [flare, -L]], 14);
      // açık alt uç: içi görünmesin diye iki yüzlü yerine hafif içe kıvrık kenar
      const rim = lathe([[flare, -L], [flare - 0.012, -L + 0.01]], 14);
      xf(s, { sx: coat ? 0.95 : 0.85 }); xf(rim, { sx: coat ? 0.95 : 0.85 });
      const cc = coat && skirt ? coat : c;
      paint(s, (x, y) => [cc, y < -L + 0.03 ? .85 : .97]); solid(rim, cc, .6);
      list.push(s, rim);
    }
    if (o.apron) { const a = paint(lathe([[0.16 * r, 0.11], [0.165 * r, 0], [0.18 * r, -0.2], [0.2, -0.5]], 14, 0.03, Math.PI * 0.55), (x, y) => [o.apron, y < -0.47 ? .85 : .97]); xf(a, { sx: 0.8 }); list.push(a); }
    if (o.police) { const h = solid(box(0.08, 0.12, 0.05), 0x111111); xf(h, { x: -0.02, y: 0.02, z: -0.17 }); list.push(h); }
    P.pelvis = merge(list);
  }

  // ---- bacaklar ----
  {
    const tr = (fem ? 1.06 : 1) * (0.9 + 0.12 * ww);
    const th = lathe([[0.001, 0.05], [0.07 * tr, 0.03], [0.085 * tr, -0.04], [0.078 * tr, -0.18], [0.06 * tr, -0.36], [0.052, -0.43], [0.001, -0.455]], 16);
    xf(th, { sx: 0.95 });
    const legSkin = skirt;
    paint(th, (x, y) => {
      if (bottom === 'sort') return y > -0.24 ? [pants, .95] : [skin, 1];
      if (legSkin) return [o.tights ?? skin, 1];
      return [pants, 0.93 - 0.05 * sstep(-0.1, -0.4, y)];
    });
    P.thigh = th;
    const sh = lathe([[0.001, 0.035], [0.05, 0.02], [0.056, -0.06], [0.058, -0.13], [0.045, -0.27], [0.034, -0.35], [0.032, -SHIN + 0.02], [0.001, -SHIN + 0.005]], 16);
    paint(sh, (x, y) => {
      if (bottom === 'sort' || legSkin) return y < -0.3 ? [legSkin ? (o.tights ?? skin) : sockC, 1] : [o.tights ?? skin, 1];
      if (bottom === 'esofman' && y < -0.33) return [mix(pants, 0x000000, .3), 1];
      return [pants, 0.9];
    });
    // ayakkabı: yuvarlak burunlu üst + taban
    const up = xf(sph(16, 10), { sx: 0.13, sy: 0.055, sz: fem ? 0.046 : 0.052, x: 0.045, y: -SHIN - 0.005 });
    paint(up, (x, y) => [shoes, y < -SHIN - 0.03 ? .8 : 1], 3);
    const sole = solid(box(0.27, 0.022, fem ? 0.088 : 0.1), shoes === 0x161616 || shoes === 0x111111 ? 0x2a2a2a : 0xf0f0f0);
    xf(sole, { x: 0.05, y: -SHIN - 0.048 });
    if (bottom === 'sort' || legSkin) sh.userData.m = 1;
    if (legSkin && !o.tights) th.userData.m = 1;
    sole.userData.m = 3;
    P.thigh = merge([th]);
    P.shin = merge([sh, up, sole]);
  }

  // ---- gövde (spine grubuna göre) ----
  {
    const c = fem ? 0.9 : 1, waist = fem ? 0.122 : 0.138, bel = 0.03 * Math.max(0, ww - 1.05) / 0.3;
    const g = lathe([[0.001, -0.05], [0.142 * c * (0.92 + .08 * ww), -0.04], [waist * (0.9 + .1 * ww) + bel, 0.08], [0.148 * c * (0.92 + .08 * ww), 0.2], [0.172 * c, 0.3], [0.186 * c, 0.36], [0.178 * c, 0.405], [0.13 * c, 0.44], [0.06, 0.465], [0.001, 0.47]], 28);
    xf(g, { sx: 0.6 * (0.92 + 0.1 * ww) });
    { const pa = g.attributes.position, amp = fem && !kid ? 0.03 : 0.01;
      for (let i = 0; i < pa.count; i++) { const x = pa.getX(i), y = pa.getY(i), z = pa.getZ(i); if (x <= 0) continue;
        const nx = x / (Math.hypot(x, z) || 1), f = Math.exp(-(((y - 0.3) / 0.06) ** 2)), side = fem ? Math.exp(-(((Math.abs(z) - 0.06) / 0.05) ** 2)) : 1;
        pa.setX(i, x + amp * f * nx * nx * side); }
      g.computeVertexNormals(); }
    const vNeck = topT === 'bluz' || jacket || coat;
    paint(g, (x, y, z) => {
      const az = Math.abs(z);
      if (bottom === 'elbise' && !coat) return [top, y < 0 ? .93 : 1];
      // yaka ve göğüs açıklığı
      if (coat || jacket) {
        const open = x > 0 && az < 0.008 + Math.max(0, y - 0.2) * 0.24 && y > 0.2;
        const cc = coat || top;
        if (open && topT === 'mont' && !coat) return [mix(top, 0x000000, .35), 1];
        if (topT === 'mont' && !coat && x > 0 && az < 0.006) return [0x222222, 1];
        return [cc, y < 0.02 ? .88 : 1];
      }
      if (vest) { if ((y > 0.1 && y < 0.14) || (y > 0.26 && y < 0.3)) return [refl, 1.1]; if (y > 0.0 && y < 0.42) return [vest, 1]; }
      if (o.vestPlain && y < 0.42 && !(x > 0 && az < 0.03 + Math.max(0, y - .25) * .3)) return [o.vestPlain, 1];
      if (o.reflect && ((y > 0.1 && y < 0.14) || (y > 0.3 && y < 0.33))) return [refl, 1.1];
      if (topT === 'gomlek' || o.police) { if (x > 0 && az < 0.006 && y < 0.43) return [mix(top, 0x000000, .25), 1]; }
      if (topT === 'kapusonlu' && x > 0 && y > 0.02 && y < 0.15 && az < 0.08) return [mix(top, 0x000000, .18), 1];
      if (topT === 'polo' && x > 0 && az < 0.01 && y > 0.33) return [mix(top, 0xffffff, .3), 1];
      if (vNeck && x > 0 && az < 0.04 * (y - 0.36) / 0.1 && y > 0.36) return [skin, 1];
      if (o.scrubs && x > 0 && az < 0.06 * (y - 0.34) / 0.12 && y > 0.34) return [skin, 1];
      return [top, y < 0.02 ? .88 : 0.96 + 0.04 * sstep(0, 0.35, y)];
    });
    const list = [g];
    // ceket / önlük yakası: gömlek görünen V ve kravat ayrı ince parçalar
    const vIns = (rad, y0, y1, arc, col, vShape, m = 0) => {
      const pr = [[0.142 * c * (0.92 + .08 * ww), -0.04], [waist * (0.9 + .1 * ww) + bel, 0.08], [0.148 * c * (0.92 + .08 * ww), 0.2], [0.17 * c, 0.3], [0.182 * c, 0.36], [0.17 * c, 0.41], [0.12 * c, 0.445], [0.07, 0.465]];
      const rAt = y => { for (let i = 0; i < pr.length - 1; i++) if (y >= pr[i][1] && y <= pr[i + 1][1]) { const t = (y - pr[i][1]) / (pr[i + 1][1] - pr[i][1]); return pr[i][0] + (pr[i + 1][0] - pr[i][0]) * t; } return 0.07; };
      const pts = []; for (let y = y0; y <= y1 + 1e-6; y += 0.012) pts.push([rAt(y) + rad, y]);
      const q = lathe(pts, 8, 0.012, arc); const pa = q.attributes.position;
      if (vShape) for (let i = 0; i < pa.count; i++) { const y = pa.getY(i), k = Math.min(1, Math.max(0.03, (y - y0) / (y1 - y0))); pa.setZ(i, pa.getZ(i) * k); }
      q.computeVertexNormals(); xf(q, { sx: 0.6 * (0.92 + 0.1 * ww) }); paint(q, () => [col, 1], m); return q;
    };
    if (coat || jacket) {
      const shirtC = topT === 'mont' && !coat ? null : (o.vestPlain || inner);
      if (shirtC != null) list.push(vIns(0.012, 0.2, 0.452, 0.9, shirtC, true));
      if (o.tie && !o.bow) list.push(vIns(0.02, 0.17, 0.44, 0.13, o.tie, false));
    } else if (o.tie && !o.bow && (topT === 'gomlek' || o.police)) list.push(vIns(0.016, 0.12, 0.44, 0.12, o.tie, false));
    // boyun
    const neck = paint(cyl(0.052, 0.058, 0.12, 16), (x, y) => [skin, y < -0.04 ? .9 : 1], 1); xf(neck, { y: 0.5 });
    list.push(neck);
    if (false) for (const s of [-1, 1]) { const b = xf(sph(10, 8), { sx: 0.024, sy: 0.045, sz: 0.052, x: 0.072 * (0.95 + .05 * ww), y: 0.3, z: s * 0.058 }); paint(b, () => [coat || (vest ? vest : (bottom === 'elbise' ? top : top)), 1]); if (!(jacket || coat)) list.push(b); }
    if (ww > 1.12) { const b = xf(sph(10, 8), { sx: 0.09 * (ww - 0.85), sy: 0.13, sz: 0.12, x: 0.04, y: 0.1 }); solid(b, coat || top, .97); list.push(b); }
    // yaka
    if (topT === 'gomlek' || o.police || topT === 'polo' || jacket || coat) {
      const col = topT === 'gomlek' || o.police || topT === 'polo' ? top : inner;
      for (const s of [-1, 1]) { const k = xf(box(0.05, 0.035, 0.05), { rx: s * 0.5, x: 0.035, y: 0.465, z: s * 0.04 }); solid(k, jacket || coat ? (coat || top) : col, 1.05); list.push(k); }
    }
    if (topT === 'kapusonlu') { const hd = xf(new THREE.TorusGeometry(0.075, 0.03, 6, 14), { rx: Math.PI / 2, sx: 1.1, x: -0.03, y: 0.46 }); solid(hd, top, .92); list.push(hd); }
    if (o.apron) { const c = fem ? 0.9 : 1; const a = paint(lathe([[0.14 * c * (0.92 + .08 * ww) + 0.006, -0.04], [waist * (0.9 + .1 * ww) + bel + 0.006, 0.08], [0.15 * c + 0.006, 0.2], [0.172 * c + 0.006, 0.3], [0.165 * c, 0.37]], 12, 0.03, Math.PI * 0.42), () => [o.apron, .97]); xf(a, { sx: 0.6 * (0.92 + 0.1 * ww) }); list.push(a);
      for (const s of [-1, 1]) { const st = solid(box(0.12, 0.02, 0.02), o.apron, .9); xf(st, { ry: s * 0.0, x: 0.03, y: 0.43, z: s * 0.06, rx: s * 0.4 }); list.push(st); } }
    if (o.bow) { const b = solid(box(0.02, 0.025, 0.06), 0x111111); xf(b, { x: 0.078, y: 0.45 }); list.push(b); }
    if (o.police) {
      const bd = solid(box(0.012, 0.04, 0.03), 0xd4a72c, 1.2); xf(bd, { x: 0.105, y: 0.33, z: 0.07 }); list.push(bd);
      const rd = solid(box(0.03, 0.08, 0.035), 0x111111); xf(rd, { x: 0.1, y: 0.33, z: -0.075 }); list.push(rd);
      for (const s of [-1, 1]) { const ep = solid(box(0.08, 0.012, 0.05), 0x1b2433, .9); xf(ep, { y: 0.415, z: s * 0.15 }); list.push(ep); }
    }
    if (o.steth) {
      const t = xf(new THREE.TorusGeometry(0.075, 0.006, 5, 18, Math.PI), { rz: Math.PI, rx: 0.15, sx: 0.9, x: 0.035, y: 0.47 });
      // ön tarafa sarkan iki uç
      const t1 = xf(cyl(0.006, 0.006, 0.16, 5), { x: 0.1, y: 0.37, z: 0.05 }), t2 = xf(cyl(0.006, 0.006, 0.2, 5), { x: 0.1, y: 0.35, z: -0.06 });
      const head = xf(cyl(0.018, 0.018, 0.012, 10), { rz: Math.PI / 2, x: 0.104, y: 0.25, z: -0.06 });
      list.push(solid(t, 0x222222), solid(t1, 0x222222), solid(t2, 0x222222), solid(head, 0xbfc5cc, 1.1));
    }
    if (o.camera) { const cm = solid(box(0.06, 0.07, 0.11), 0x1b1b1b); xf(cm, { x: 0.12, y: 0.2 }); const ln = solid(cyl(0.026, 0.026, 0.05, 10), 0x333333); xf(ln, { rz: Math.PI / 2, x: 0.16, y: 0.2 }); list.push(cm, ln); }
    if (o.item === 'sirt' || o.item === 'kutu') {
      const big = o.item === 'kutu', bc = big ? (o.itemColor ?? top) : (o.bagColor ?? mix(top, 0x222222, .55));
      const bp = paint(xf(box(big ? 0.3 : 0.14, big ? 0.42 : 0.34, big ? 0.38 : 0.27), { x: big ? -0.27 : -0.17, y: big ? 0.26 : 0.24 }), (x, y) => [bc, y > (big ? .3 : .33) ? 1.05 : .95]);
      list.push(bp);
      for (const s of [-1, 1]) { const st = solid(box(0.03, 0.42, 0.035), 0x222222); xf(st, { rz: -0.08, x: 0.02, y: 0.24, z: s * 0.09 }); list.push(st); }
    }
    if (o.item === 'canta') {
      const bc = o.bagColor ?? pick(rng(o.seed || 3), [0x6b3e26, 0x111111, 0xb56576, 0x9c6644, 0xe5989b]);
      const bg = solid(xf(box(0.2, 0.2, 0.07), { x: 0.0, y: 0.0, z: -0.2 }), bc);
      const st = solid(xf(box(0.025, 0.62, 0.012), { rx: -0.55, x: 0.0, y: 0.23, z: -0.04 }), mix(bc, 0x000000, .3));
      list.push(bg);
      // askı gövdenin önünden ve arkasından geçer
      const st2 = st.clone(); xf(st, { x: 0.105 }); xf(st2, { x: -0.105 }); list.push(st, st2);
    }
    // başörtüsünün omuza dökülen kısmı
    if (o.hairStyle === 'basortusu') { const d = lathe([[0.06, 0.6], [0.07, 0.52], [0.13, 0.45], [0.165, 0.41], [0.15, 0.38]], 14); xf(d, { sx: 0.68 }); solid(d, o.scarf ?? 0x6d597a, .95); list.push(d); }
    P.torso = merge(list);
  }

  // ---- kollar ----
  {
    const ar = (fem ? 0.88 : 1) * (0.9 + 0.12 * ww);
    const sleeveC = coat || top, cuff = jacket || coat ? inner : null;
    const ball = xf(sph(14, 10), { sx: 0.052 * ar, sy: 0.054 * ar, sz: 0.05 * ar, y: -0.025, z: 0 });
    const ua = lathe([[0.001, 0.03], [0.05 * ar, 0.015], [0.052 * ar, -0.05], [0.046 * ar, -0.18], [0.04 * ar, -UA + 0.01], [0.001, -UA - 0.01]], 14);
    const short = !longSleeve && !coat && !(o.vestPlain);
    const armCol = (y) => {
      if (bottom === 'elbise' && !coat && !longSleeve) return y > -0.06 ? [top, 1] : [skin, 1];
      if (short) return y > -0.13 ? [vest && !o.scrubs ? top : sleeveC, .97] : [skin, 1];
      return [sleeveC, .95];
    };
    paint(ball, (x, y) => armCol(0.0)); paint(ua, (x, y) => armCol(y));
    const parts = [ball, ua];
    if (o.reflect && !short) { const b = solid(cyl(0.05 * ar, 0.05 * ar, 0.03, 10), refl, 1.1); xf(b, { y: -0.16 }); parts.push(b); }
    P.upperArm = merge(parts);
    const fa = lathe([[0.001, 0.025], [0.04 * ar, 0.012], [0.043 * ar, -0.06], [0.032 * ar, -0.2], [0.027, -FA + 0.01], [0.001, -FA]], 14);
    paint(fa, (x, y) => {
      if (short) return [skin, 1];
      if (cuff && y < -0.215) return [cuff, 1];
      return [sleeveC, y < -0.2 ? .9 : .95];
    });
    const elb = xf(sph(12, 8), { sx: 0.04 * ar, sy: 0.04 * ar, sz: 0.04 * ar, y: 0.0 }); paint(elb, () => short ? [skin, 1] : [sleeveC, .93], short ? 1 : 0); fa.userData.m = short ? 1 : 0;
    // el: avuç + parmak bloğu + başparmak (avuç gövdeye bakar)
    const palm = xf(sph(10, 8), { sx: 0.042, sy: 0.052, sz: 0.022, y: -FA - 0.04 });
    const fing = xf(sph(10, 8), { sx: 0.036, sy: 0.04, sz: 0.018, x: 0.006, y: -FA - 0.09 });
    const thumb = xf(sph(8, 6), { sx: 0.014, sy: 0.03, sz: 0.014, rz: 0.4, x: 0.035, y: -FA - 0.045 });
    paint(palm, () => [skin, 1], 1); paint(fing, () => [skin, .97], 1); paint(thumb, () => [skin, .97], 1);
    // ayrı parmaklar: hafif kıvrık, uçları açık tonda
    const fg = [];
    for (let k = 0; k < 4; k++) { const L = [0.045, 0.052, 0.05, 0.04][k]; const f = new THREE.CapsuleGeometry(0.0085, L, 3, 8); xf(f, { rz: 0.18 + k * 0.03, x: 0.024 - k * 0.016 + 0.004, y: -FA - 0.085 - L / 2, z: 0 }); paint(f, (x, y) => [skin, .96], 1); fg.push(f); }
    const th2 = new THREE.CapsuleGeometry(0.0095, 0.035, 3, 8); xf(th2, { rz: 0.9, rx: 0.4, x: 0.045, y: -FA - 0.075 }); paint(th2, () => [skin, .95], 1); fg.push(th2);
    xf(fing, { sy: 0.6, y: (-FA - 0.09) * 0.4 + 0.01 });
    if (short) fa.userData.m = 1;
    P.foreArm = merge([fa, elb, palm, fing, ...fg]);
    // sağ el eşyası
    const it = [];
    if (o.item === 'evrak') { it.push(solid(xf(box(0.34, 0.25, 0.08), { x: 0.0, y: -FA - 0.24 }), 0x3b2418), solid(xf(box(0.1, 0.03, 0.02), { y: -FA - 0.1 }), 0x222222)); }
    if (o.item === 'poset') { it.push(paint(xf(box(0.24, 0.3, 0.12), { y: -FA - 0.26 }), (x, y) => [o.bagColor ?? 0xf2f2f2, y > -FA - 0.16 ? .9 : 1])); }
    if (o.item === 'baston') { it.push(solid(xf(cyl(0.012, 0.012, 0.88, 6), { x: 0.06, y: -FA - 0.48 }), 0x4a2f1d), solid(xf(cyl(0.012, 0.012, 0.12, 6), { rz: Math.PI / 2, x: 0.02, y: -FA - 0.05 }), 0x4a2f1d)); }
    if (o.item === 'mikrofon') { it.push(solid(xf(cyl(0.015, 0.012, 0.18, 8), { x: 0.02, y: -FA - 0.08, rz: -1.2 }), 0x222222), solid(xf(sph(8, 6), { sx: 0.03, sy: 0.03, sz: 0.03, x: 0.1, y: -FA - 0.03 }), 0x333333)); }
    P.rightItem = it.length ? merge(it) : null;
  }

  // ---- baş (head grubunun merkezi = kafatası merkezi) ----
  {
    const g = sph(30, 22);
    const pa = g.attributes.position;
    for (let i = 0; i < pa.count; i++) {
      let x = pa.getX(i), y = pa.getY(i), z = pa.getZ(i);
      // çene: alt yarıda yanlar ve arka daralır, ön (yüz) korunur
      if (y < 0) { const k = -y; z *= 1 - 0.3 * k * k; if (x < 0) x *= 1 - 0.45 * k; else x *= 1 - 0.12 * k * k; }
      if (x < 0 && y > -0.2) x *= 1.08; // arka kafa
      if (x > 0.55 && y > 0.1 && y < 0.45) x *= 0.97; // alın / göz çukuru hafif içeri
      pa.setXYZ(i, x * 0.098 * (fem ? .97 : 1), y * 0.118 * (fem ? .97 : 1), z * 0.079 * (fem ? .96 : 1));
    }
    g.computeVertexNormals();
    paint(g, (x, y, z) => {
      const az = Math.abs(z);
      if (x > 0.06 && y < -0.035 && y > -0.068 && az < 0.035 * (1 - Math.abs(y + 0.05) * 10)) return [lip, 1];
      if (x > 0.04 && y > -0.07 && y < 0.0 && az > 0.035 && az < 0.06) return [mix(skin, 0xff8a80, .08), 1];
      if (o.beard === 'kirli' && y < -0.03 && x > -0.02) return [mix(skin, hairC, .35), 1];
      return [skin, y < -0.08 ? .92 : 1];
    }, 1);
    const list = [g];
    const sc = fem ? .97 : 1;
    // kulaklar
    for (const s of [-1, 1]) { const e = xf(sph(8, 6), { sx: 0.014, sy: 0.03, sz: 0.012, x: -0.006, y: 0.0, z: s * 0.077 * sc }); solid(e, skinD, 1, 1); list.push(e); }
    // burun
    const nose = xf(sph(8, 6), { sx: 0.0145, sy: 0.024, sz: 0.012, rz: -0.3, x: 0.092 * sc, y: -0.014 }); paint(nose, (x) => [skin, x > 0.105 ? 1.02 : .95], 1); list.push(nose);
    // ağız
    list.push(solid(xf(sph(10, 6), { sx: 0.008, sy: 0.007, sz: 0.026, x: 0.088 * sc, y: -0.052 }), lip, 1, 1));
    // gözler, kaşlar
    const iris = pick(rng((o.seed || 7) * 3), [0x3b2414, 0x3b2414, 0x2a1a0f, 0x4f6d3a, 0x3a6ea5, 0x6b4f2a]);
    for (const s of [-1, 1]) {
      const w = xf(sph(8, 6), { sx: 0.008, sy: 0.011, sz: 0.016, x: 0.088 * sc, y: 0.02, z: s * 0.033 * sc }); solid(w, 0xf4f1ea, 1, 3);
      const ir = xf(sph(8, 6), { sx: 0.004, sy: 0.0085, sz: 0.0085, x: 0.095 * sc, y: 0.02, z: s * 0.033 * sc }); solid(ir, iris, 1, 3);
      const lid = xf(sph(8, 6, 0, TAU, 0, Math.PI * .3), { sx: 0.0105, sy: 0.012, sz: 0.019, x: 0.088 * sc, y: 0.024, z: s * 0.033 * sc }); solid(lid, skinD, 1, 1);
      const br = xf(box(0.01, 0.007, 0.034), { rx: s * 0.18, x: 0.094 * sc, y: 0.046, z: s * 0.034 * sc }); solid(br, o.hairStyle === 'basortusu' ? (o.hair ?? 0x2b1d14) : hairC, fem ? .9 : 1, 2);
      list.push(w, ir, lid, br);
    }
    // saç
    const hc = hairC;
    const cap = (th = 0.5, tilt = 0.6, s = 1.07) => xf(sph(18, 10, 0, TAU, 0, Math.PI * th), { sx: 0.102 * s, sy: 0.122 * s, sz: 0.083 * s, rz: tilt, y: 0.004 });
    const hs = o.hat === 'kep' || o.hat === 'kask' || o.hat === 'asci' ? (o.hairStyle === 'basortusu' ? 'kisa' : o.hairStyle) : o.hairStyle;
    const H = [];
    if (hs === 'kisa' || hs === 'yanli') { H.push(cap(0.5, 0.62, 1.06)); if (hs === 'yanli') H.push(xf(box(0.06, 0.03, 0.16), { rx: 0.2, rz: -0.3, x: 0.06, y: 0.1, z: 0.02 })); }
    if (hs === 'uzun') { H.push(cap(0.52, 0.55, 1.08)); H.push(xf(sph(12, 8), { sx: 0.07, sy: 0.17, sz: 0.1, x: -0.06, y: -0.08 })); for (const s of [-1, 1]) H.push(xf(box(0.05, 0.2, 0.025), { x: 0.01, y: -0.06, z: s * 0.08 })); }
    if (hs === 'atkuyrugu') { H.push(cap(0.5, 0.58, 1.07)); H.push(xf(sph(10, 8), { sx: 0.035, sy: 0.1, sz: 0.035, rz: -0.5, x: -0.12, y: -0.02 })); }
    if (hs === 'topuz') { H.push(cap(0.5, 0.58, 1.07)); H.push(xf(sph(10, 8), { sx: 0.048, sy: 0.042, sz: 0.048, x: -0.085, y: 0.08 })); }
    if (hs === 'kivircik') { H.push(cap(0.5, 0.6, 1.1)); const rr = rng((o.seed || 5) * 11); for (let k = 0; k < 14; k++) { const a = rr() * TAU, b = rr() * 1.2; H.push(xf(sph(6, 5), { sx: 0.035, sy: 0.035, sz: 0.035, x: Math.cos(a) * Math.sin(b) * 0.1 - 0.02, y: Math.cos(b) * 0.115 + 0.01, z: Math.sin(a) * Math.sin(b) * 0.085 })); } }
    if (hs === 'kelyan') { H.push(xf(sph(18, 6, 0, TAU, Math.PI * .42, Math.PI * .2), { sx: 0.105, sy: 0.122, sz: 0.085, rz: 0.55 })); }
    if (hs === 'basortusu') {
      const sc2 = o.scarf ?? 0x6d597a;
      const s1 = xf(sph(20, 14, Math.PI + 0.62, TAU - 1.24, 0, Math.PI * 0.86), { sx: 0.112, sy: 0.134, sz: 0.094, y: -0.002 });
      list.push(paint(s1, (x, y) => [sc2, y > 0.08 ? 1 : .94]));
    }
    H.forEach(h => paint(h, (x, y) => [hc, y > 0.07 ? 1 : .9], 2));
    list.push(...H);
    // sakal / bıyık
    if (o.beard === 'biyik' || o.beard === 'sakal') list.push(solid(xf(box(0.012, 0.012, 0.05), { x: 0.098 * sc, y: -0.038 }), hc, 1, 2));
    if (o.beard === 'sakal') list.push(solid(xf(sph(16, 8, Math.PI - 1.35, 2.7, Math.PI * .55, Math.PI * .34), { sx: 0.104, sy: 0.122, sz: 0.085 }), hc, .95, 2));
    // gözlük
    if (o.glasses) {
      for (const s of [-1, 1]) {
        if (o.glasses === 'gunes') list.push(solid(xf(cyl(0.021, 0.021, 0.004, 12), { rz: Math.PI / 2, x: 0.097, y: 0.018, z: s * 0.034 }), 0x0d0d0d, 1, 3));
        else list.push(solid(xf(new THREE.TorusGeometry(0.019, 0.003, 4, 14), { ry: Math.PI / 2, x: 0.097, y: 0.018, z: s * 0.034 }), 0x1b1b1b, 1, 3));
        list.push(solid(xf(box(0.004, 0.004, 0.08), { x: 0.05, y: 0.02, z: s * 0.07, ry: Math.PI / 2 * 0 }), 0x1b1b1b));
      }
      list.push(solid(xf(box(0.004, 0.004, 0.026), { x: 0.099, y: 0.022 }), 0x1b1b1b));
    }
    // şapkalar
    const hcC = o.hatColor ?? 0x1b2433;
    if (o.hat === 'kep') {
      list.push(paint(xf(cyl(0.118, 0.104, 0.055, 18), { y: 0.095, x: -0.005 }), (x, y) => [hcC, y > 0.115 ? 1.05 : .95]));
      list.push(solid(xf(cyl(0.106, 0.106, 0.022, 16), { y: 0.072, x: -0.005 }), 0x111111));
      list.push(solid(xf(cyl(0.08, 0.08, 0.008, 12, false, 0, Math.PI), { sx: 1.0, rz: -0.25, x: 0.07, y: 0.07 }), 0x0d0d0d));
      list.push(solid(xf(box(0.01, 0.025, 0.025), { x: 0.112, y: 0.097 }), 0xd4a72c, 1.2, 3));
    }
    if (o.hat === 'kask') {
      list.push(paint(xf(sph(16, 8, 0, TAU, 0, Math.PI / 2), { sx: 0.125, sy: 0.12, sz: 0.11, y: 0.02 }), (x, y) => [hcC, y > 0.12 ? 1.05 : 1]));
      list.push(solid(xf(cyl(0.15, 0.15, 0.012, 16), { sx: 0.95, sz: 0.85, y: 0.025, x: 0.02 }), hcC, .92));
      list.push(solid(xf(box(0.2, 0.02, 0.02), { y: 0.135 }), hcC, .9));
    }
    if (o.hat === 'asci') { list.push(paint(xf(cyl(0.12, 0.1, 0.18, 14), { y: 0.15 }), (x, y) => [0xffffff, y > 0.2 ? 1 : .94])); list.push(solid(xf(sph(12, 8), { sx: 0.13, sy: 0.06, sz: 0.13, y: 0.24 }), 0xfafafa)); }
    if (o.hat === 'bere') list.push(paint(xf(sph(16, 8, 0, TAU, 0, Math.PI * .55), { sx: 0.112, sy: 0.135, sz: 0.092, rz: 0.15, y: 0.01 }), (x, y) => [hcC === 0x1b2433 ? mix(o.shirt ?? 0x333333, 0x000000, .3) : hcC, y < 0.03 ? .85 : 1]));
    if (o.hat === 'kasket') {
      const kc = o.hatColor ?? pick(rng((o.seed || 9) * 5), [0x4a4e69, 0x5c4033, 0x6b705c, 0x3c3c3c]);
      list.push(paint(xf(sph(16, 8, 0, TAU, 0, Math.PI / 2), { sx: 0.13, sy: 0.06, sz: 0.1, rz: -0.12, y: 0.075, x: 0.01 }), () => [kc, 1]));
      list.push(solid(xf(cyl(0.06, 0.06, 0.008, 10, false, 0, Math.PI), { rz: -0.15, x: 0.1, y: 0.07 }), kc, .85));
    }
    if (o.hat === 'sapka') { list.push(solid(xf(cyl(0.09, 0.105, 0.1, 14), { y: 0.11 }), hcC)); list.push(solid(xf(cyl(0.19, 0.19, 0.01, 18), { y: 0.065 }), hcC, .95)); list.push(solid(xf(cyl(0.106, 0.106, 0.02, 14), { y: 0.075 }), 0x5c4033)); }
    P.head = merge(list);
  }

  // telefon (yalnız telefon pozunda görünür)
  P.phone = merge([solid(xf(box(0.012, 0.15, 0.075), { x: 0.0, y: 0 }), 0x111111), solid(xf(box(0.002, 0.13, 0.065), { x: 0.0065 }), 0x2a4a6a, 1.5)]);
  return P;
}

function sig(o) {
  const k = ['h0', 'fem', 'age', 'bulk', 'skin', 'shirt', 'pants', 'shoes', 'hair', 'hairStyle', 'scarf', 'top', 'bottom', 'beard', 'glasses', 'item', 'hat', 'hatColor', 'apron', 'coat', 'vest', 'vestPlain', 'tie', 'bow', 'inner', 'police', 'steth', 'reflect', 'camera', 'scrubs', 'bagColor', 'itemColor', 'tights'];
  return k.map(x => { const v = o[x]; return typeof v === 'number' ? Math.round(v * 100) / 100 : v ?? ''; }).join('|');
}

const REG = [];
let FRAME = 0;
// Hazır model sağlayıcısı (rampa/models/yayalar-hazir.js): kodla kurulan kişiyi aynı grupta gerçek modele çevirir
let PROVIDER = null;
export function setProvider(fn) { PROVIDER = fn; for (const g of REG) if (g.userData.yaya && !g.userData.yaya.hazir) try { fn(g); } catch (e) { console.warn('yaya yükseltme', e); } }

// ---------- kişi ----------
export function createPerson(opts = {}) {
  const o = opts.role && !opts._resolved ? Object.assign(rolePed(opts.role, opts.seed || 1), opts, { _resolved: true }) : opts;
  if (o.hairStyle === undefined) o.hairStyle = o.fem ? 'uzun' : 'kisa';
  const key = sig(o);
  let P = GEO.get(key);
  if (!P) { P = buildParts(o); GEO.set(key, P); }
  const g = o.into || new THREE.Group(); if (!o.into) g.name = 'Yaya'; // into: var olan bir gruba kur (ör. oyuncu yer tutucusu phBody)
  const kid = o.age === 'cocuk', old = o.age === 'yasli';
  const meshes = [], mesh = (geo, parent, x = 0, y = 0, z = 0) => { const m = new THREE.Mesh(geo, MAT); m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = false; parent.add(m); meshes.push(m); return m; };

  const hips = new THREE.Group(); hips.position.y = HIP_Y; g.add(hips); mesh(P.pelvis, hips);
  const spine = new THREE.Group(); spine.position.y = SPINE_Y; hips.add(spine); mesh(P.torso, spine);
  const head = new THREE.Group(); head.position.set(0.014, NECK + 0.045, 0); spine.add(head); mesh(P.head, head);
  head.scale.setScalar(kid ? 1.34 : 1.1);
  const shW = (o.fem ? 0.165 : 0.185) * (0.93 + 0.07 * (o.bulk || 1));
  const ua = [], fa = [], th = [], sh = [];
  for (const s of [1, -1]) {
    const u = new THREE.Group(); u.position.set(0, SH_Y, s * shW); spine.add(u); mesh(P.upperArm, u);
    const f = new THREE.Group(); f.position.y = -UA; u.add(f); mesh(P.foreArm, f);
    ua.push(u); fa.push(f);
    const t = new THREE.Group(); t.position.set(0, -0.035, s * (o.fem ? 0.088 : 0.092)); hips.add(t); mesh(P.thigh, t);
    const k = new THREE.Group(); k.position.y = -THIGH; t.add(k); mesh(P.shin, k);
    th.push(t); sh.push(k);
  }
  // eşya sağ elde (dizi[1] = -z tarafı), telefon sol elde
  if (P.rightItem) mesh(P.rightItem, fa[1]);
  const phone = mesh(P.phone, fa[0], 0.03, -FA - 0.07, -0.02); phone.rotation.set(0.0, 0.0, 0.25); phone.visible = false;
  const gs = o.h || 1; if (gs !== 1) g.scale.setScalar(gs);
  const rig = { hips, spine, head, ua, fa, th, sh, phone };
  const walk = old ? 0.75 : kid ? 1.15 : 1;
  g.userData.arms = ua; g.userData.legs = th; g.userData.rig = rig;
  g.userData.yaya = { o, cyc: Math.random() * TAU, ph: Math.random() * 100, walk, old, kid, F: -9, blend: 0, meshes, lod: -1 };
  g.userData.walkSpeed = old ? 0.95 : kid ? 1.2 : 1.25 + Math.random() * 0.35;
  g.userData.pose = (st, dt, sp) => pose(g, st, dt, sp);
  restPose(g);
  if (!REG.includes(g)) REG.push(g);
  if (PROVIDER) try { PROVIDER(g); } catch (e) { console.warn('yaya yükseltme', e); }
  return g;
}

function restPose(g) {
  const R = g.userData.rig, Y = g.userData.yaya;
  for (let i = 0; i < 2; i++) { const s = i ? -1 : 1; R.ua[i].rotation.set(-s * 0.06, 0, 0.05); R.fa[i].rotation.set(0, 0, 0.12); R.th[i].rotation.set(0, 0, 0); R.sh[i].rotation.set(0, 0, 0); }
  R.spine.rotation.set(0, 0, Y.old ? -0.16 : 0); R.head.rotation.set(0, 0, Y.old ? 0.1 : 0); R.hips.position.y = HIP_Y; R.hips.rotation.set(0, 0, 0);
}

// ---------- animasyon ----------
export function pose(g, st, dt = 1 / 60, sp = 1.3) {
  const Y = g.userData.yaya; if (!Y || !g.userData.rig) return;
  poseRaw(g, st, dt, sp); if (Y.after) Y.after(dt, st);
}
function poseRaw(g, st, dt, sp) {
  const R = g.userData.rig, Y = g.userData.yaya; const HIP_Y = Y.hipY ?? HIP_Y0;
  Y.F = FRAME; dt = Math.min(dt, 0.1);
  const t = (Y.ph += dt), [L, Rt] = [0, 1];
  if (R.phone) R.phone.visible = st === 'phone';
  const stoop = Y.old ? -0.16 : 0;
  if (st === 'walk' || st === 'run') {
    const run = st === 'run' || sp > 3;
    const stride = (run ? 2.3 : 1.45) * (Y.kid ? 0.7 : 1) * (Y.old ? 0.8 : 1);
    Y.cyc += dt * TAU * Math.max(0.3, sp) / stride;
    const p = Y.cyc, s = Math.sin(p), c = Math.cos(p);
    const A = run ? 0.75 : Math.min(0.48, 0.24 + sp * 0.14) * (Y.old ? 0.75 : 1);
    for (let i = 0; i < 2; i++) {
      const ph = i ? p + Math.PI : p, si = Math.sin(ph), ci = Math.cos(ph), side = i ? -1 : 1;
      R.th[i].rotation.z = A * si + (run ? 0.12 : 0);
      // diz: bacak öne savrulurken bükülür, basarken hafif
      R.sh[i].rotation.z = -(run ? 0.2 : 0.06) - (run ? 1.5 : 0.75) * Math.pow(Math.max(0, Math.cos(ph - 0.6)), 1.6) * (A / 0.48);
      R.th[i].rotation.x = 0; R.th[i].rotation.y = 0;
      // kollar karşı bacakla
      R.ua[i].rotation.z = -A * (run ? 1.0 : 0.85) * si + (run ? 0.1 : 0.02);
      R.ua[i].rotation.x = -side * (run ? 0.12 : 0.07);
      R.fa[i].rotation.z = run ? 1.35 + 0.25 * si : 0.18 + 0.32 * Math.max(0, -si);
    }
    R.hips.position.y = HIP_Y - (run ? 0.05 : 0.012) + (run ? 0.045 : 0.022) * Math.cos(2 * p);
    R.hips.rotation.set(0.045 * s * (run ? .6 : 1), 0.11 * s, 0);
    R.spine.rotation.set(-0.02 * s, -0.16 * s, (run ? -0.2 : -0.04) + stoop);
    R.head.rotation.set(0.02 * s, 0.12 * s, run ? 0.12 : 0.03 - stoop * 0.6);
    return;
  }
  // duran pozlar: nefes, ağırlık aktarımı, etrafa bakma
  const br = Math.sin(t * 1.7), sway = Math.sin(t * 0.37);
  R.hips.position.y = HIP_Y - 0.004 + 0.002 * br; R.hips.rotation.set(0.025 * sway, 0, 0);
  R.spine.rotation.set(-0.02 * sway, 0, 0.012 * br + stoop);
  for (let i = 0; i < 2; i++) { const side = i ? -1 : 1; R.th[i].rotation.set(0, 0, 0); R.sh[i].rotation.set(0, 0, i === (sway > 0 ? 0 : 1) ? -0.08 : -0.01); R.ua[i].rotation.set(-side * 0.07, 0, 0.04 + 0.01 * br); R.fa[i].rotation.set(0, 0, 0.14); }
  const look = Math.sin(t * 0.23) * 0.5 + Math.sin(t * 0.61) * 0.2;
  R.head.rotation.set(0, look, 0.03 - stoop * 0.6);
  if (st === 'phone') { R.ua[L].rotation.set(-0.25, 0.2, 0.35); R.fa[L].rotation.set(0.2, 0, 1.75); R.head.rotation.set(0, 0.25, -0.38); R.ua[Rt].rotation.z = 0.06; }
  else if (st === 'talk') { const k = Math.sin(t * 2.7), k2 = Math.sin(t * 1.9 + 1); R.ua[Rt].rotation.set(0.15, 0, 0.35 + 0.12 * k); R.fa[Rt].rotation.set(-0.4 * k2, 0, 0.9 + 0.35 * k); R.ua[L].rotation.z = 0.1 + 0.08 * k2; R.fa[L].rotation.z = 0.4 + 0.3 * Math.max(0, k2); R.head.rotation.set(0.05 * k, 0.1 * k2, 0.05 + 0.04 * k); }
  else if (st === 'wave') { R.ua[L].rotation.set(-0.35, 0, 2.75); R.fa[L].rotation.set(0.5 * Math.sin(t * 9), 0, 0.35); R.head.rotation.set(0, 0, 0.12); }
  else if (st === 'cheer') { const k = Math.abs(Math.sin(t * 5)); for (let i = 0; i < 2; i++) { R.ua[i].rotation.set((i ? 1 : -1) * 0.3, 0, 2.6 + 0.3 * k); R.fa[i].rotation.z = 0.3; } R.hips.position.y = HIP_Y + 0.05 * k; }
  else if (st === 'sit') { for (let i = 0; i < 2; i++) { R.th[i].rotation.set(0, 0, 1.45); R.sh[i].rotation.set(0, 0, -1.45); R.ua[i].rotation.z = 0.45; R.fa[i].rotation.z = 0.5; } R.spine.rotation.z = -0.05; R.hips.position.y = HIP_Y; }
  else if (st === 'down') { for (let i = 0; i < 2; i++) { const side = i ? -1 : 1; R.ua[i].rotation.set(-side * 1.1, 0, 0.3); R.fa[i].rotation.z = 0.4; R.th[i].rotation.set(-side * 0.12, 0, i ? 0.25 : -0.05); R.sh[i].rotation.z = i ? -0.5 : -0.1; } R.head.rotation.set(0.3, 0, 0); R.spine.rotation.set(0, 0, 0); R.hips.position.y = HIP_Y; }
  else if (st === 'hands') { for (let i = 0; i < 2; i++) { const side = i ? -1 : 1; R.ua[i].rotation.set(-side * 0.9, 0, 0.3); R.fa[i].rotation.set(0, 0, 1.6); } }
}

// Sahnedeki bütün yayalara (o kare kendisi pozlanmayanlara) hafif nefes ve bakış; uzaktakiler atlanır.
// index.html'deki eski kod kol ve bacak açılarını kendisi ayarlar, burada yalnızca gövde, baş ve kalçaya dokunulur.
// Ayrıca ayrıntı seviyesi: yakındakiler ayrı malzemeli/dokulu, uzaktakiler tek çizim, çok uzaktakiler gölgesiz.
export function setLod(g, lv) {
  const Y = g.userData.yaya; if (!Y || Y.lod === lv) return; Y.lod = lv;
  for (const m of Y.meshes) { m.material = lv === 0 ? MATS : MAT; m.castShadow = lv < 2; }
}
export function idleTick(dt, camPos, maxD = 45) {
  FRAME++;
  const m2 = maxD * maxD, n2 = Q.near * Q.near, s2 = Q.shadow * Q.shadow;
  for (let i = 0; i < REG.length; i++) {
    const g = REG[i]; if (!g.visible || !g.parent) continue;
    const Y = g.userData.yaya, R = g.userData.rig; if (!R) continue;
    const e = g.matrixWorld.elements, dx = e[12] - camPos.x, dy = e[13] - camPos.y, dz = e[14] - camPos.z, d2 = dx * dx + dy * dy + dz * dz;
    if (Y.hazir) { Y.lodTick(d2, s2); if (FRAME - Y.F < 3) continue; if (d2 > m2) { if (d2 < 4 * m2 && (FRAME + i) % 4 === 0) Y.after(dt, null); continue; } }
    else { setLod(g, d2 < n2 ? 0 : d2 < s2 ? 1 : 2); if (FRAME - Y.F < 3 || d2 > m2) continue; }
    const HIP_Y = Y.hipY ?? HIP_Y0;
    const t = (Y.ph += dt), br = Math.sin(t * 1.7), sway = Math.sin(t * 0.37), stoop = Y.old ? -0.16 : 0;
    R.spine.rotation.z = 0.012 * br + stoop; R.spine.rotation.x = -0.015 * sway;
    R.head.rotation.y = Math.sin(t * 0.23) * 0.45 + Math.sin(t * 0.61) * 0.15; R.head.rotation.z = 0.03 - stoop * 0.6;
    R.hips.position.y = HIP_Y - 0.004 + 0.002 * br;
    if (Y.after) Y.after(dt, null);
  }
}
export function people() { return REG; }
export const MATERIAL = MAT;
