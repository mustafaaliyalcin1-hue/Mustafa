import * as THREE from 'three';
import { mergeGeometries, toCreasedNormals } from 'three/addons/utils/BufferGeometryUtils.js';
import { BASE, baseAt, rowTable, uFromLength, lengthFromU, locateUD } from './curve.js';
import * as TX from './textures.js';

// ---------------------------------------------------------------------------
// Ölçüler (metre). d = taban eğrisinden dışa uzaklık, y = yükseklik
// ---------------------------------------------------------------------------
export const TIER = {
  lower: { key: 'lower', rows: 24, d0: 0.4, depth: 0.8, K: 28, num: 100, aisle: 1.2, bands: 3, y: (i) => 1.25 + i * 0.36 + 0.0045 * i * i },
  upper: { key: 'upper', rows: 28, d0: 23.0, depth: 0.8, K: 32, num: 200, aisle: 1.2, bands: 4, y: (j) => 19.6 + j * 0.5 + 0.0042 * j * j },
};
export const VIP = { dA: 19.6, dB: 20.8, dC: 22.0, glassD: 22.4, backD: 28.0, yA: 12.4, yB: 12.85, ceilY: 16.2, boxW: 6.6 };
const UP_FRONT_D = 22.3;
const ROOF = { outD: 46.8, outY: 39.5, inD: 3.5, inY: 43.2, th: 0.7 };
const FACADE_D = 47.6;
const SEAT_PITCH = 0.5;
const SEAT_OFFSET = 0.55; // sıra önünden koltuk noktasına

export const CATS = {
  1: { name: 'Kategori 1', price: 1450, color: '#F2C14E' },
  2: { name: 'Kategori 2', price: 980, color: '#F07B5A' },
  3: { name: 'Kategori 3', price: 620, color: '#35BFA6' },
  4: { name: 'Kategori 4', price: 340, color: '#5E8BF7' },
  5: { name: 'Loca', price: 4800, color: '#C58BFF' },
};

const Y = new THREE.Vector3(0, 1, 0);
const tmpM = new THREE.Matrix4();

// Radyal çerçeve: x = teğet, y = yukarı, z = dışa normal. scale ve ek dönüş opsiyonel
function radialMatrix(u, d, y, out = new THREE.Matrix4(), sx = 1, sy = 1, sz = 1, face = 1) {
  const b = baseAt(u);
  const tx = b.nz * face, tz = -b.nx * face, nx = b.nx * face, nz = b.nz * face;
  out.set(
    tx * sx, 0, nx * sz, b.x + b.nx * d,
    0, sy, 0, y,
    tz * sx, 0, nz * sz, b.z + b.nz * d,
    0, 0, 0, 1,
  );
  return out;
}

// ---------------------------------------------------------------------------
// Süpürme: (d,y) profilini halka boyunca döndür
// ---------------------------------------------------------------------------
const tabCache = new Map();
function tab(d) { const k = d.toFixed(3); let t = tabCache.get(k); if (!t) { t = rowTable(d); tabCache.set(k, t); } return t; }
function arcLen(d, u) { const t = tab(d); const fl = Math.floor(u); return lengthFromU(t, u - fl) + fl * t[BASE.M]; }

export function sweep(profile, { closed = false, S = 1024, u0 = 0, u1 = 1, uScale = 1, vScale = 1 } = {}) {
  if (closed) { // dış normaller için saat yönünde olmalı
    let a = 0; for (let i = 0; i < profile.length; i++) { const p = profile[i], q = profile[(i + 1) % profile.length]; a += p[0] * q[1] - q[0] * p[1]; }
    if (a > 0) profile = [...profile].reverse();
  }
  const n = profile.length;
  const segs = closed ? n : n - 1;
  const pos = [], nor = [], uv = [], idx = [];
  let vacc = 0;
  const bs = [];
  for (let k = 0; k <= S; k++) bs.push(baseAt(u0 + (u1 - u0) * (k / S)));
  for (let s = 0; s < segs; s++) {
    const A = profile[s], B = profile[(s + 1) % n];
    const dd = B[0] - A[0], dy = B[1] - A[1];
    const len = Math.hypot(dd, dy);
    if (len < 1e-6) continue;
    const nd = -dy / len, ny = dd / len;
    const vA = vacc / vScale, vB = (vacc + len) / vScale;
    vacc += len;
    const start = pos.length / 3;
    for (let k = 0; k <= S; k++) {
      const b = bs[k];
      const u = u0 + (u1 - u0) * (k / S);
      for (const [E, v] of [[A, vA], [B, vB]]) {
        pos.push(b.x + b.nx * E[0], E[1], b.z + b.nz * E[0]);
        nor.push(b.nx * nd, ny, b.nz * nd);
        uv.push(arcLen(E[0], u) / uScale, v);
      }
    }
    // yön kontrolü
    const a = start, k0 = Math.floor(S / 2);
    const p = (i) => new THREE.Vector3(pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2]);
    const pa = p(a + k0 * 2), pb = p(a + k0 * 2 + 1), pc = p(a + k0 * 2 + 2);
    const cr = new THREE.Vector3().crossVectors(pb.clone().sub(pa), pc.clone().sub(pa));
    const nn = new THREE.Vector3(nor[(a + k0 * 2) * 3], nor[(a + k0 * 2) * 3 + 1], nor[(a + k0 * 2) * 3 + 2]);
    const flip = cr.dot(nn) < 0;
    for (let k = 0; k < S; k++) {
      const i0 = start + k * 2, i1 = i0 + 1, i2 = i0 + 2, i3 = i0 + 3;
      if (!flip) idx.push(i0, i1, i2, i1, i3, i2); else idx.push(i0, i2, i1, i1, i2, i3);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeBoundingSphere();
  return g;
}

// ---------------------------------------------------------------------------
// Koltuk geometrileri
// ---------------------------------------------------------------------------
function seatShellGeometry(detail = 1) {
  const pts = [[0.40, 0.425], [0.375, 0.448], [0.25, 0.452], [0.12, 0.442], [0.03, 0.452], [-0.025, 0.495], [-0.05, 0.60], [-0.068, 0.72], [-0.08, 0.82], [-0.086, 0.865]];
  const curve = new THREE.SplineCurve(pts.map((p) => new THREE.Vector2(p[0], p[1])));
  const cl = curve.getSpacedPoints(detail ? 18 : 8);
  const th = 0.034;
  const top = [], bot = [];
  for (let i = 0; i < cl.length; i++) {
    const a = cl[Math.max(0, i - 1)], b = cl[Math.min(cl.length - 1, i + 1)];
    const t = new THREE.Vector2(b.x - a.x, b.y - a.y).normalize();
    const nrm = new THREE.Vector2(-t.y, t.x); // sola (üst/ön yüz)
    top.push(new THREE.Vector2(cl[i].x + nrm.x * th / 2, cl[i].y + nrm.y * th / 2));
    bot.push(new THREE.Vector2(cl[i].x - nrm.x * th / 2, cl[i].y - nrm.y * th / 2));
  }
  const shape = new THREE.Shape([...top, ...bot.reverse()]);
  const W = 0.44, bev = 0.012;
  const g = new THREE.ExtrudeGeometry(shape, { depth: W - bev * 2, bevelEnabled: true, bevelThickness: bev, bevelSize: bev * 0.9, bevelSegments: detail ? 2 : 1, curveSegments: 4 });
  g.rotateY(-Math.PI / 2);
  g.translate((W - bev * 2) / 2, 0, 0);
  g.deleteAttribute('uv');
  return toCreasedNormals(g, 0.9);
}
function seatLoGeometry() {
  const pan = new THREE.BoxGeometry(0.44, 0.05, 0.38); pan.translate(0, 0.445, 0.2);
  const back = new THREE.BoxGeometry(0.44, 0.38, 0.04); back.rotateX(-0.12); back.translate(0, 0.665, -0.06);
  const g = mergeGeometries([pan, back].map((x) => x.toNonIndexed()));
  g.deleteAttribute('uv');
  return g;
}
function bracketGeometry() {
  const post = new THREE.BoxGeometry(0.05, 0.42, 0.05); post.translate(0, 0.21, 0.17);
  const arm = new THREE.BoxGeometry(0.04, 0.035, 0.34); arm.translate(0, 0.41, 0.19);
  const foot = new THREE.BoxGeometry(0.14, 0.015, 0.12); foot.translate(0, 0.008, 0.17);
  const g = mergeGeometries([post, arm, foot].map((x) => x.toNonIndexed()));
  g.deleteAttribute('uv');
  return g;
}
function roundedBox(w, h, d, r, seg = 3) {
  const s = new THREE.Shape();
  const x = -w / 2 + r, y = -h / 2 + r, ww = w - 2 * r, hh = h - 2 * r;
  s.moveTo(x, y - r); s.lineTo(x + ww, y - r); s.quadraticCurveTo(x + ww + r, y - r, x + ww + r, y);
  s.lineTo(x + ww + r, y + hh); s.quadraticCurveTo(x + ww + r, y + hh + r, x + ww, y + hh + r);
  s.lineTo(x, y + hh + r); s.quadraticCurveTo(x - r, y + hh + r, x - r, y + hh); s.lineTo(x - r, y); s.quadraticCurveTo(x - r, y - r, x, y - r);
  const g = new THREE.ExtrudeGeometry(s, { depth: d - 2 * r, bevelEnabled: true, bevelThickness: r, bevelSize: r * 0.98, bevelSegments: seg, curveSegments: seg });
  g.translate(0, 0, -(d - 2 * r) / 2);
  g.deleteAttribute('uv');
  return g;
}
// Loca terası deri koltuğu: yerel z öne
export function premiumSeatGeometry(detail = 1) {
  const seg = detail ? 3 : 1;
  const cush = roundedBox(0.50, 0.13, 0.50, 0.05, seg); cush.translate(0, 0.44, 0.22);
  const back = roundedBox(0.50, 0.56, 0.14, 0.06, seg); back.rotateX(-0.16); back.translate(0, 0.80, -0.05);
  const armL = roundedBox(0.075, 0.20, 0.52, 0.03, seg); armL.translate(-0.30, 0.56, 0.17);
  const armR = armL.clone(); armR.translate(0.60, 0, 0);
  const g = mergeGeometries([cush, back, armL, armR].map((x) => (x.index ? x.toNonIndexed() : x)));
  return toCreasedNormals(g, 0.7);
}
function premiumBaseGeometry() {
  const ped = new THREE.CylinderGeometry(0.05, 0.07, 0.38, 12); ped.translate(0, 0.19, 0.15);
  const plate = new THREE.BoxGeometry(0.46, 0.04, 0.42); plate.translate(0, 0.37, 0.2);
  const foot = new THREE.CylinderGeometry(0.16, 0.17, 0.02, 20); foot.translate(0, 0.01, 0.15);
  const g = mergeGeometries([ped, plate, foot].map((x) => x.toNonIndexed()));
  g.deleteAttribute('uv');
  return g;
}

// Örnek başına parıltı (aGlow) için geometri sarmalayıcı
function instGeom(base, n) {
  const g = new THREE.BufferGeometry();
  for (const k of Object.keys(base.attributes)) g.setAttribute(k, base.attributes[k]);
  if (base.index) g.setIndex(base.index);
  g.setAttribute('aGlow', new THREE.InstancedBufferAttribute(new Float32Array(n), 1));
  g.boundingBox = base.boundingBox;
  return g;
}
// Malzemeye örnek başına parıltı ekle
export function addGlow(mat, uniforms) {
  mat.onBeforeCompile = (sh) => {
    sh.uniforms.uGlowMul = uniforms.uGlowMul;
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nattribute float aGlow;\nvarying float vGlow;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvGlow = aGlow;');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying float vGlow;\nuniform float uGlowMul;')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n#if defined( USE_INSTANCING_COLOR ) || defined( USE_COLOR )\ntotalEmissiveRadiance += vColor.rgb * vGlow * uGlowMul;\n#endif');
  };
  mat.customProgramCacheKey = () => 'glow';
  return mat;
}

// ---------------------------------------------------------------------------
// Yardımcı dokular
// ---------------------------------------------------------------------------
function cnv(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; }
function asTex(c, repeat = true, srgb = true) {
  const t = new THREE.CanvasTexture(c);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 8;
  return t;
}
function roofPanelTexture() {
  const [c, g] = cnv(512, 512);
  g.fillStyle = '#b9bdc4'; g.fillRect(0, 0, 512, 512);
  const r = TX.rng(8);
  for (let i = 0; i < 8; i++) { g.fillStyle = `rgba(${r() > 0.5 ? 255 : 0},${r() > 0.5 ? 255 : 0},${r() > 0.5 ? 255 : 0},0.025)`; g.fillRect(i * 64, 0, 64, 512); }
  g.fillStyle = 'rgba(40,44,52,0.55)';
  for (let x = 0; x < 512; x += 64) g.fillRect(x, 0, 3, 512);
  g.fillStyle = 'rgba(40,44,52,0.35)';
  for (let y = 0; y < 512; y += 128) g.fillRect(0, y, 512, 2);
  return asTex(c);
}
function facadeGlowTexture() {
  const [c, g] = cnv(512, 1024);
  const grd = g.createLinearGradient(0, 1024, 0, 0);
  grd.addColorStop(0, '#ffb35c'); grd.addColorStop(0.25, '#ff7a3d'); grd.addColorStop(0.55, '#7a2d55'); grd.addColorStop(0.8, '#1d2a6b'); grd.addColorStop(1, '#0d1430');
  g.fillStyle = grd; g.fillRect(0, 0, 512, 1024);
  g.fillStyle = 'rgba(0,0,0,0.55)';
  for (const y of [0.18, 0.36, 0.52, 0.7, 0.86]) g.fillRect(0, 1024 * (1 - y), 512, 18);
  const r = TX.rng(21);
  for (let i = 0; i < 260; i++) { g.fillStyle = `rgba(255,236,200,${0.25 + r() * 0.5})`; g.fillRect(r() * 512, 1024 * (0.45 + r() * 0.53), 6, 10); }
  return asTex(c);
}
function boxCeilingTexture() {
  const [c, g] = cnv(256, 256);
  g.fillStyle = '#2a2420'; g.fillRect(0, 0, 256, 256);
  for (let x = 32; x < 256; x += 64) for (let y = 64; y < 256; y += 128) {
    const rg = g.createRadialGradient(x, y, 0, x, y, 26);
    rg.addColorStop(0, '#fff2dc'); rg.addColorStop(0.35, '#ffd9a8'); rg.addColorStop(1, 'rgba(255,200,140,0)');
    g.fillStyle = rg; g.fillRect(x - 30, y - 30, 60, 60);
  }
  return asTex(c);
}
function frontWallTexture() {
  const [c, g] = cnv(1024, 64);
  g.fillStyle = '#0d2238'; g.fillRect(0, 0, 1024, 64);
  g.fillStyle = 'rgba(255,255,255,0.08)'; g.fillRect(0, 50, 1024, 3);
  g.fillStyle = 'rgba(232,198,106,0.75)'; g.font = '600 30px "Barlow Condensed", sans-serif'; g.textBaseline = 'middle';
  g.fillText('ARENA 2030', 40, 28); g.fillText('FİNAL 2030', 560, 28);
  return asTex(c);
}
function pavingTexture() {
  const [c, g] = cnv(512, 512);
  g.fillStyle = '#3a3c42'; g.fillRect(0, 0, 512, 512);
  const r = TX.rng(31);
  for (let y = 0; y < 512; y += 32) for (let x = 0; x < 512; x += 64) {
    const k = 0.85 + r() * 0.3; const v = 58 * k | 0;
    g.fillStyle = `rgb(${v},${v + 2},${v + 6})`; g.fillRect(x + ((y / 32) % 2) * 32 + 1, y + 1, 62, 30);
  }
  return asTex(c);
}

// ---------------------------------------------------------------------------
// ANA KURULUM
// ---------------------------------------------------------------------------
export function buildStadium(scene, { quality = 'high' } = {}) {
  const hiQ = quality === 'high';
  const root = new THREE.Group();
  root.name = 'stadium';
  scene.add(root);
  const glowU = { uGlowMul: { value: 1 } };
  const animated = []; // {update(t)}

  // ---------------- MALZEMELER ----------------
  const concreteMap = TX.concreteTexture(5, 0.74);
  concreteMap.repeat.set(1, 1);
  const M = {
    concrete: new THREE.MeshStandardMaterial({ color: 0xd9d6d0, map: concreteMap, roughness: 0.86 }),
    concreteDark: new THREE.MeshStandardMaterial({ color: 0x8c8f96, map: concreteMap, roughness: 0.9 }),
    frontWall: new THREE.MeshStandardMaterial({ map: frontWallTexture(), roughness: 0.6 }),
    seat: addGlow(new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.4, metalness: 0, clearcoat: 0.15, clearcoatRoughness: 0.4 }), glowU),
    seatLo: addGlow(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.45 }), glowU),
    bracket: new THREE.MeshStandardMaterial({ color: 0x3a3d44, roughness: 0.45, metalness: 0.7 }),
    leather: addGlow(new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.5, sheen: 0.25, sheenRoughness: 0.55, sheenColor: new THREE.Color(0x7a3b1c), clearcoat: 0.3, clearcoatRoughness: 0.35 }), glowU),
    stairs: new THREE.MeshStandardMaterial({ color: 0xffffff, map: concreteMap, roughness: 0.8, emissive: 0xffffff, emissiveIntensity: 0 }),
    glass: new THREE.MeshPhysicalMaterial({ color: 0x9fb6c6, roughness: 0.05, metalness: 0.0, transparent: true, opacity: 0.1, envMapIntensity: 0.55, depthWrite: false, side: THREE.DoubleSide }),
    mullion: new THREE.MeshStandardMaterial({ color: 0x1b1d22, roughness: 0.4, metalness: 0.8 }),
    steel: new THREE.MeshStandardMaterial({ color: 0xe6e8ec, roughness: 0.35, metalness: 0.75 }),
    roofUnder: new THREE.MeshStandardMaterial({ color: 0xffffff, map: roofPanelTexture(), roughness: 0.55, metalness: 0.2, side: THREE.DoubleSide, transparent: true, opacity: 1 }),
    roofTop: new THREE.MeshStandardMaterial({ color: 0x5d6168, roughness: 0.45, metalness: 0.6, transparent: true, opacity: 1 }),
    flood: new THREE.MeshStandardMaterial({ color: 0x1a1a1a, emissive: 0xfff3e2, emissiveIntensity: 9, roughness: 0.5 }),
    floodBody: new THREE.MeshStandardMaterial({ color: 0x2b2e34, roughness: 0.5, metalness: 0.6 }),
    fin: new THREE.MeshStandardMaterial({ color: 0x4a3f36, roughness: 0.42, metalness: 0.65 }),
    facadeGlow: new THREE.MeshStandardMaterial({ color: 0x000000, emissive: 0xffffff, emissiveMap: facadeGlowTexture(), emissiveIntensity: 1.7, roughness: 1 }),
    boxBack: new THREE.MeshStandardMaterial({ color: 0x000000, emissive: 0xffffff, emissiveMap: TX.boxInteriorTexture(), emissiveIntensity: 0.9 }),
    boxCeil: new THREE.MeshStandardMaterial({ color: 0x000000, emissive: 0xffffff, emissiveMap: boxCeilingTexture(), emissiveIntensity: 1.0 }),
    boxFloor: new THREE.MeshStandardMaterial({ map: TX.woodTexture(3, [92, 60, 40], 10), roughness: 0.55 }),
    partition: new THREE.MeshStandardMaterial({ color: 0x2c2420, roughness: 0.6 }),
    dark: new THREE.MeshStandardMaterial({ color: 0x0a0b0e, roughness: 0.9 }),
  };
  M.stairs.userData.baseEmissive = 0;

  // ---------------- TRİBÜN BETONU ----------------
  const L = TIER.lower, U = TIER.upper;
  const S = hiQ ? 1024 : 512;
  // alt tribün ön duvarı
  const y0 = L.y(0);
  const fw = sweep([[0, 0], [0, y0 + 0.95], [L.d0, y0 + 0.95], [L.d0, y0]], { S, uScale: 30, vScale: 2.2 });
  // ön duvar dokusu sadece saha yüzü için anlamlı; diğerleri koyu kalır
  const frontWall = new THREE.Mesh(fw, M.frontWall);
  frontWall.receiveShadow = true;
  root.add(frontWall);

  const lowerProf = [];
  for (let i = 0; i < L.rows; i++) {
    const df = L.d0 + i * L.depth, db = df + L.depth, yy = L.y(i);
    lowerProf.push([df, yy], [db, yy]);
  }
  lowerProf.push([VIP.dA, VIP.yA], [VIP.dB, VIP.yA], [VIP.dB, VIP.yB], [VIP.glassD, VIP.yB]);
  const lowerGeo = sweep(lowerProf, { S, uScale: 3, vScale: 3 });
  const lower = new THREE.Mesh(lowerGeo, M.concrete);
  lower.receiveShadow = true; lower.castShadow = true; lower.name = 'tier-lower';
  root.add(lower);

  const upperProf = [[UP_FRONT_D, VIP.ceilY], [UP_FRONT_D, U.y(0)]];
  for (let j = 0; j < U.rows; j++) {
    const df = U.d0 + j * U.depth, db = df + U.depth, yy = U.y(j);
    if (j === 0) upperProf.push([db, yy]); else upperProf.push([df, yy], [db, yy]);
  }
  const backD = U.d0 + U.rows * U.depth, topY = U.y(U.rows - 1) + 2.6;
  upperProf.push([backD, topY], [backD + 0.8, topY]);
  const upperGeo = sweep(upperProf, { S, uScale: 3, vScale: 3 });
  const upper = new THREE.Mesh(upperGeo, M.concrete);
  upper.receiveShadow = true; upper.castShadow = true; upper.name = 'tier-upper';
  root.add(upper);
  const soffit = new THREE.Mesh(sweep([[backD + 0.8, topY - 4], [UP_FRONT_D, VIP.ceilY]], { S: S / 2, uScale: 6, vScale: 6 }), M.concreteDark);
  soffit.castShadow = true; soffit.receiveShadow = true;
  root.add(soffit);

  // Loca bandı
  const boxFloor = new THREE.Mesh(sweep([[VIP.glassD, VIP.yB + 0.01], [VIP.backD, VIP.yB + 0.01]], { S, uScale: 4, vScale: 4 }), M.boxFloor);
  boxFloor.receiveShadow = true; root.add(boxFloor);
  const boxBack = new THREE.Mesh(sweep([[VIP.backD - 0.1, VIP.yB], [VIP.backD - 0.1, VIP.ceilY]], { S, uScale: VIP.boxW, vScale: VIP.ceilY - VIP.yB }), M.boxBack);
  root.add(boxBack);
  // arka duvar ters yön (−d'ye bakmalı): normal kontrolü sweep içinde; yüz doğru tarafa bakmıyorsa DoubleSide
  M.boxBack.side = THREE.DoubleSide;
  const boxCeil = new THREE.Mesh(sweep([[VIP.backD, VIP.ceilY], [VIP.glassD - 0.1, VIP.ceilY]], { S, uScale: 4, vScale: 4 }), M.boxCeil);
  root.add(boxCeil);
  const glassFront = new THREE.Mesh(sweep([[VIP.glassD, VIP.yB], [VIP.glassD, VIP.ceilY]], { S, uScale: 4, vScale: 4 }), M.glass);
  glassFront.renderOrder = 2; root.add(glassFront);
  const terraceGlass = new THREE.Mesh(sweep([[VIP.dA + 0.05, VIP.yA], [VIP.dA + 0.05, VIP.yA + 0.95]], { S, uScale: 4, vScale: 4 }), M.glass);
  terraceGlass.renderOrder = 2; root.add(terraceGlass);
  const upperGlass = new THREE.Mesh(sweep([[UP_FRONT_D + 0.12, U.y(0)], [UP_FRONT_D + 0.12, U.y(0) + 1.0]], { S, uScale: 4, vScale: 4 }), M.glass);
  upperGlass.renderOrder = 2; root.add(upperGlass);
  // cam korkuluk üst profili
  const railTop = new THREE.Mesh(sweep([[VIP.dA - 0.02, VIP.yA + 0.95], [VIP.dA + 0.12, VIP.yA + 0.95], [VIP.dA + 0.12, VIP.yA + 1.0], [VIP.dA - 0.02, VIP.yA + 1.0]], { closed: true, S: S / 2 }), M.steel);
  root.add(railTop);
  const railTop2 = new THREE.Mesh(sweep([[UP_FRONT_D + 0.05, U.y(0) + 1.0], [UP_FRONT_D + 0.19, U.y(0) + 1.0], [UP_FRONT_D + 0.19, U.y(0) + 1.05], [UP_FRONT_D + 0.05, U.y(0) + 1.05]], { closed: true, S: S / 2 }), M.steel);
  root.add(railTop2);

  // LED kuşak (üst tribün ön yüzü)
  const ribbonTex = TX.ledStrip(['FİNAL 2030', 'ARENA 2030', '19 · 07 · 2030', 'KOLTUĞUNU SEÇ', 'İYİ SEYİRLER', 'KONSEPT DEMO'], { h: 128 });
  const ribbonMat = new THREE.MeshStandardMaterial({ color: 0x000000, emissive: 0xffffff, emissiveMap: ribbonTex, emissiveIntensity: 1.35, roughness: 0.6 });
  const ribbonLen = 1.25 * 32; // doku 32:1 → 1.25 m yükseklikte 40 m
  const ribbon = new THREE.Mesh(sweep([[UP_FRONT_D - 0.04, VIP.ceilY + 0.35], [UP_FRONT_D - 0.04, VIP.ceilY + 0.35 + 1.25]], { S, uScale: ribbonLen, vScale: 1.25 }), ribbonMat);
  root.add(ribbon);
  animated.push((t) => { ribbonTex.offset.x = -t * 0.035; });

  // ---------------- KOLTUKLAR ----------------
  const geoHi = seatShellGeometry(hiQ ? 1 : 0), geoLo = seatLoGeometry(), geoBr = bracketGeometry();
  const geoPrem = premiumSeatGeometry(hiQ ? 1 : 0), geoPremLo = premiumSeatGeometry(0), geoPremBase = premiumBaseGeometry();
  geoHi.computeBoundingBox(); geoLo.computeBoundingBox();

  const sections = [];
  const seatsTmp = []; // {x,y,z,yaw,sec,row,num,band}
  const mosaic = TX.mosaicMask('2030');
  const hash = (a, b, c) => { let h = (a * 374761393 + b * 668265263 + c * 2147483647) >>> 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };

  function catFor(tierKey, b) {
    const ang = Math.atan2(Math.abs(b.nz), Math.abs(b.nx)) * 180 / Math.PI;
    let c;
    if (ang > 62) c = Math.abs(b.x) < 22 ? 1 : 2;
    else if (ang > 24) c = 3;
    else c = 4;
    if (tierKey === 'upper') c = Math.min(4, c + 1);
    return c;
  }

  function genTier(T) {
    const secStart = sections.length;
    for (let k = 0; k < T.K; k++) {
      const u = k / T.K;
      const b = baseAt(u);
      const cat = catFor(T.key, b);
      sections.push({ idx: sections.length, id: String(T.num + k + 1), tier: T.key, k, u, cat, price: CATS[cat].price, seats: [], chunks: new Set(), rows: T.rows, vomitory: T.key === 'lower' && k % 2 === 0 });
    }
    for (let i = 0; i < T.rows; i++) {
      const df = T.d0 + i * T.depth, dS = df + SEAT_OFFSET, yy = T.y(i);
      const tb = tab(dS), total = tb[BASE.M];
      for (let k = 0; k < T.K; k++) {
        const sec = sections[secStart + k];
        const LA = lengthFromU(tb, ((k - 0.5) / T.K + 1) % 1);
        let LB = lengthFromU(tb, (k + 0.5) / T.K % 1);
        if (LB <= LA) LB += total;
        const usable = LB - LA - T.aisle;
        const n = Math.floor(usable / SEAT_PITCH);
        const sp = usable / n;
        // numara yönü: sahaya bakan kişinin sağı
        const ua = uFromLength(tb, LA + T.aisle / 2 + 0.5 * sp), ub = uFromLength(tb, LA + T.aisle / 2 + 1.5 * sp);
        const pa = baseAt(ua), pb = baseAt(ub);
        const tx = (pb.x + pb.nx * dS) - (pa.x + pa.nx * dS), tz = (pb.z + pb.nz * dS) - (pa.z + pa.nz * dS);
        const rx = pa.nz, rz = -pa.nx; // F=-N için sağ = (-F.z, F.x) = (N.z, -N.x)
        const dir = tx * rx + tz * rz > 0 ? 1 : -1;
        for (let j = 0; j < n; j++) {
          if (sec.vomitory && i >= 8 && i <= 11 && Math.abs(j - (n - 1) / 2) < 4.2) continue;
          const uu = uFromLength(tb, LA + T.aisle / 2 + (j + 0.5) * sp);
          const bb = baseAt(uu);
          const x = bb.x + bb.nx * dS, z = bb.z + bb.nz * dS;
          const num = dir > 0 ? j + 1 : n - j;
          // gerçek renk
          let col = T.key === 'lower' ? [0.028, 0.08, 0.3] : [0.032, 0.09, 0.33];
          if (T.key === 'upper' && bb.z < 0 && Math.abs(bb.x) < 46) {
            const m = mosaic((bb.x + 46) / 92, 1 - (i + 0.5) / T.rows);
            if (m > 0.5) col = [0.92, 0.92, 0.9];
          }
          if (T.key === 'upper' && bb.z > 0 && Math.abs(bb.x) < 46 && (i === T.rows - 1 || i === T.rows - 2)) col = [0.85, 0.66, 0.2];
          const v = 0.94 + hash(k, i, j) * 0.1;
          const soldRate = { 1: 0.86, 2: 0.78, 3: 0.7, 4: 0.62 }[sec.cat];
          const sold = hash(sec.idx * 7 + 1, i, j >> 1) < soldRate ? 1 : 0;
          seatsTmp.push({ x, y: yy, z, yaw: Math.atan2(-bb.nx, -bb.nz), sec: sec.idx, row: i + 1, num, band: Math.floor(i / Math.ceil(T.rows / T.bands)), col: col.map((c) => c * v), sold, prem: 0 });
        }
      }
    }
  }
  genTier(L);
  genTier(U);

  // Loca bölümleri
  const boxTab = tab(VIP.glassD), boxTotal = boxTab[BASE.M];
  const nBoxes = Math.round(boxTotal / VIP.boxW / 4) * 4;
  const boxW = boxTotal / nBoxes;
  const L025 = lengthFromU(boxTab, 0.25);
  const vipStart = sections.length;
  for (let k = 0; k < nBoxes; k++) {
    const Lc = L025 + (k - 0) * boxW;
    const uc = uFromLength(boxTab, Lc), ua = uFromLength(boxTab, Lc - boxW / 2), ub = uFromLength(boxTab, Lc + boxW / 2);
    const num = ((k + Math.floor(nBoxes * 0.75)) % nBoxes) + 1;
    sections.push({ idx: sections.length, id: 'L' + String(num).padStart(2, '0'), tier: 'vip', k, u: uc, ua, ub, cat: 5, price: CATS[5].price, seats: [], chunks: new Set(), rows: 2, featured: k === 0 });
  }
  for (const [ri, dRow, yRow] of [[0, VIP.dA, VIP.yA], [1, VIP.dB, VIP.yB]]) {
    const dS = dRow + 0.62;
    const tb = tab(dS), total = tb[BASE.M];
    for (let k = 0; k < nBoxes; k++) {
      const sec = sections[vipStart + k];
      let LA = lengthFromU(tb, sec.ua), LB = lengthFromU(tb, sec.ub);
      if (LB <= LA) LB += total;
      const usable = LB - LA - 0.5;
      const n = Math.floor(usable / 0.64);
      const sp = usable / n;
      for (let j = 0; j < n; j++) {
        const uu = uFromLength(tb, LA + 0.25 + (j + 0.5) * sp);
        const bb = baseAt(uu);
        const v = 0.95 + hash(k, ri, j) * 0.08;
        seatsTmp.push({ x: bb.x + bb.nx * dS, y: yRow, z: bb.z + bb.nz * dS, yaw: Math.atan2(-bb.nx, -bb.nz), sec: sec.idx, row: ri + 1, num: j + 1, band: 0, col: [0.30 * v, 0.072 * v, 0.022 * v], sold: hash(k, ri, j) < 0.55 ? 1 : 0, prem: 1 });
      }
    }
  }

  // Global koltuk dizileri
  const N = seatsTmp.length;
  const seat = {
    count: N,
    pos: new Float32Array(N * 3), yaw: new Float32Array(N), sec: new Int16Array(N), row: new Uint8Array(N), num: new Uint16Array(N),
    sold: new Uint8Array(N), base: new Float32Array(N * 3), chunk: new Int32Array(N), local: new Int32Array(N),
  };
  seatsTmp.forEach((s, i) => {
    seat.pos[i * 3] = s.x; seat.pos[i * 3 + 1] = s.y; seat.pos[i * 3 + 2] = s.z;
    seat.yaw[i] = s.yaw; seat.sec[i] = s.sec; seat.row[i] = s.row; seat.num[i] = s.num; seat.sold[i] = s.sold;
    seat.base.set(s.col, i * 3);
    sections[s.sec].seats.push(i);
  });

  // Parçalar (bölüm × bant; localar 4'erli)
  const chunkMap = new Map();
  seatsTmp.forEach((s, i) => {
    const sec = sections[s.sec];
    const key = sec.tier === 'vip' ? 'v' + Math.floor(sec.k / 4) : sec.idx + ':' + s.band;
    let c = chunkMap.get(key);
    if (!c) { c = { key, prem: s.prem, seats: [] }; chunkMap.set(key, c); }
    c.seats.push(i);
  });
  const chunks = [];
  const seatGroup = new THREE.Group(); seatGroup.name = 'seats'; root.add(seatGroup);
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), p3 = new THREE.Vector3(), s3 = new THREE.Vector3(1, 1, 1);
  for (const c of chunkMap.values()) {
    const n = c.seats.length;
    const mk = (geo, mat, colors) => {
      const g = instGeom(geo, n);
      const im = new THREE.InstancedMesh(g, mat, n);
      if (colors) im.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(n * 3), 3);
      im.castShadow = true; im.receiveShadow = true;
      return im;
    };
    const hi = mk(c.prem ? geoPrem : geoHi, c.prem ? M.leather : M.seat, true);
    const lo = mk(c.prem ? geoPremLo : geoLo, c.prem ? M.leather : M.seatLo, true);
    const br = mk(c.prem ? geoPremBase : geoBr, M.bracket, false);
    lo.castShadow = true; br.castShadow = false;
    const ctr = new THREE.Vector3();
    c.seats.forEach((si, li) => {
      p3.set(seat.pos[si * 3], seat.pos[si * 3 + 1], seat.pos[si * 3 + 2]);
      q.setFromAxisAngle(Y, seat.yaw[si]);
      m4.compose(p3, q, s3);
      hi.setMatrixAt(li, m4); lo.setMatrixAt(li, m4); br.setMatrixAt(li, m4);
      seat.chunk[si] = chunks.length; seat.local[si] = li;
      ctr.add(p3);
      sections[seat.sec[si]].chunks.add(chunks.length);
    });
    ctr.divideScalar(n);
    for (const im of [hi, lo, br]) { im.computeBoundingSphere(); im.frustumCulled = true; }
    let rad = 0; c.seats.forEach((si) => { rad = Math.max(rad, Math.hypot(seat.pos[si * 3] - ctr.x, seat.pos[si * 3 + 1] - ctr.y, seat.pos[si * 3 + 2] - ctr.z)); });
    hi.visible = false; br.visible = false;
    seatGroup.add(hi, lo, br);
    chunks.push({ ...c, hi, lo, br, center: ctr, radius: rad, forceHi: false, dirty: true });
  }
  // bölüm merkezleri
  for (const s of sections) {
    const c = new THREE.Vector3();
    for (const si of s.seats) c.x += seat.pos[si * 3], c.y += seat.pos[si * 3 + 1], c.z += seat.pos[si * 3 + 2];
    c.divideScalar(Math.max(1, s.seats.length));
    s.center = c;
    s.available = s.seats.reduce((a, si) => a + (seat.sold[si] ? 0 : 1), 0);
    s.chunks = [...s.chunks];
    const b = baseAt(s.u);
    s.normal = new THREE.Vector3(b.nx, 0, b.nz);
  }

  function setSeatColor(si, r, g, b, glow = 0) {
    const c = chunks[seat.chunk[si]], li = seat.local[si];
    for (const im of [c.hi, c.lo]) {
      im.instanceColor.array[li * 3] = r; im.instanceColor.array[li * 3 + 1] = g; im.instanceColor.array[li * 3 + 2] = b;
      im.geometry.attributes.aGlow.array[li] = glow;
    }
    c.dirty = true;
  }
  function flushColors() {
    for (const c of chunks) if (c.dirty) {
      for (const im of [c.hi, c.lo]) { im.instanceColor.needsUpdate = true; im.geometry.attributes.aGlow.needsUpdate = true; }
      c.dirty = false;
    }
  }
  const hiDistSq = (hiQ ? 34 : 22) ** 2;
  function updateLOD(camPos) {
    for (const c of chunks) {
      const d = Math.max(0, c.center.distanceTo(camPos) - c.radius);
      const useHi = c.forceHi || d * d < hiDistSq;
      c.hi.visible = useHi; c.br.visible = useHi; c.lo.visible = !useHi;
    }
  }

  // ---------------- MERDİVENLER ----------------
  const stairBoxes = [];
  for (const T of [L, U]) {
    for (let k = 0; k < T.K; k++) {
      const ub = (k + 0.5) / T.K;
      for (let i = 0; i < T.rows; i++) {
        const df = T.d0 + i * T.depth, yy = T.y(i);
        const yn = i < T.rows - 1 ? T.y(i + 1) : yy + 0.4;
        const rise = yn - yy;
        // tam basamak (sıra zemini üstüne ince kaplama) + ara basamak
        stairBoxes.push({ u: ub, d: df + T.depth * 0.5, y: yy + 0.01, w: T.aisle - 0.06, h: 0.02, dz: T.depth, col: 0 });
        stairBoxes.push({ u: ub, d: df + T.depth * 0.75, y: yy + rise / 4, w: T.aisle - 0.06, h: rise / 2, dz: T.depth / 2, col: 0 });
        stairBoxes.push({ u: ub, d: df + T.depth * 0.5 + 0.03, y: yy + rise / 2 + 0.006, w: T.aisle - 0.06, h: 0.012, dz: 0.06, col: 1 });
        stairBoxes.push({ u: ub, d: df + 0.03, y: yy + 0.026, w: T.aisle - 0.06, h: 0.012, dz: 0.06, col: 1 });
      }
    }
  }
  const stairGeo = new THREE.BoxGeometry(1, 1, 1);
  const stairs = new THREE.InstancedMesh(stairGeo, M.stairs, stairBoxes.length);
  stairs.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(stairBoxes.length * 3), 3);
  stairBoxes.forEach((s, i) => {
    radialMatrix(s.u, s.d, s.y, tmpM, s.w, s.h, s.dz);
    stairs.setMatrixAt(i, tmpM);
    const c = s.col ? [0.95, 0.75, 0.15] : [0.92, 0.9, 0.87];
    stairs.instanceColor.setXYZ(i, ...c);
  });
  stairs.receiveShadow = true; stairs.castShadow = false;
  stairs.computeBoundingSphere();
  root.add(stairs);

  // ---------------- TÜNEL AĞIZLARI (vomitory) ----------------
  const voms = sections.filter((s) => s.vomitory);
  const vomHood = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), M.concrete, voms.length * 3);
  const vomMouth = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), M.dark, voms.length);
  const vomGlass = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), M.glass, voms.length * 3);
  const vomRail = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), M.steel, voms.length * 3);
  voms.forEach((s, vi) => {
    const dF = L.d0 + 8 * L.depth, dB = L.d0 + 12 * L.depth, yTop = L.y(12), yBot = L.y(8);
    const w = 4.1, dd = dB - dF;
    const b = baseAt(s.u);
    const tx = b.nz, tz = -b.nx;
    const shift = (m, off) => { m.elements[12] += tx * off; m.elements[14] += tz * off; return m; };
    vomHood.setMatrixAt(vi * 3, radialMatrix(s.u, (dF + dB) / 2, yTop - 0.15, new THREE.Matrix4(), w + 0.3, 0.3, dd));
    for (const side of [-1, 1]) {
      const off = side * (w / 2 + 0.08);
      vomHood.setMatrixAt(vi * 3 + (side < 0 ? 1 : 2), shift(radialMatrix(s.u, (dF + dB) / 2, (yTop + yBot) / 2 - 0.2, new THREE.Matrix4(), 0.16, yTop - yBot + 0.4, dd), off));
      vomGlass.setMatrixAt(vi * 3 + (side < 0 ? 1 : 2), shift(radialMatrix(s.u, (dF + dB) / 2 + 0.2, yTop + 0.5, new THREE.Matrix4(), 0.03, 1.0, dd - 0.4), off));
      vomRail.setMatrixAt(vi * 3 + (side < 0 ? 1 : 2), shift(radialMatrix(s.u, (dF + dB) / 2 + 0.2, yTop + 1.02, new THREE.Matrix4(), 0.06, 0.05, dd - 0.4), off));
    }
    vomGlass.setMatrixAt(vi * 3, radialMatrix(s.u, dF + 0.08, yTop + 0.5, new THREE.Matrix4(), w + 0.3, 1.0, 0.03));
    vomRail.setMatrixAt(vi * 3, radialMatrix(s.u, dF + 0.08, yTop + 1.02, new THREE.Matrix4(), w + 0.34, 0.05, 0.06));
    vomMouth.setMatrixAt(vi, radialMatrix(s.u, dF - 0.01, (yTop + yBot) / 2 - 0.15, new THREE.Matrix4(), w, yTop - yBot - 0.3, 1, -1));
  });
  vomHood.castShadow = true; vomHood.receiveShadow = true;
  for (const im of [vomHood, vomMouth, vomGlass, vomRail]) { im.computeBoundingSphere(); root.add(im); }
  vomGlass.renderOrder = 2;

  // ---------------- LOCA BÖLMELERİ, KAYITLAR ----------------
  const parts = [];
  const vipSecs = sections.filter((s) => s.tier === 'vip');
  for (const s of vipSecs) parts.push(s.ua);
  const partIM = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), M.partition, parts.length * 2);
  parts.forEach((u, i) => {
    partIM.setMatrixAt(i * 2, radialMatrix(u, (VIP.glassD + VIP.backD) / 2, (VIP.yB + VIP.ceilY) / 2, tmpM, 0.18, VIP.ceilY - VIP.yB, VIP.backD - VIP.glassD));
    partIM.setMatrixAt(i * 2 + 1, radialMatrix(u, (VIP.dA + VIP.glassD) / 2, VIP.yB + 0.5, new THREE.Matrix4(), 0.05, 1.0, VIP.glassD - VIP.dA - 0.2));
  });
  partIM.computeBoundingSphere(); root.add(partIM);
  const mulTab = tab(VIP.glassD), mulTotal = mulTab[BASE.M];
  const nMul = Math.floor(mulTotal / 1.65);
  const mulIM = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), M.mullion, nMul);
  for (let i = 0; i < nMul; i++) {
    const u = uFromLength(mulTab, (i / nMul) * mulTotal);
    mulIM.setMatrixAt(i, radialMatrix(u, VIP.glassD, (VIP.yB + VIP.ceilY) / 2, tmpM, 0.06, VIP.ceilY - VIP.yB, 0.08));
  }
  mulIM.computeBoundingSphere(); root.add(mulIM);

  // ---------------- ÇATI ----------------
  const roofGroup = new THREE.Group(); roofGroup.name = 'roof'; root.add(roofGroup);
  const roofUnder = new THREE.Mesh(sweep([[ROOF.outD, ROOF.outY], [ROOF.inD, ROOF.inY]], { S, uScale: 12, vScale: 18 }), M.roofUnder);
  const roofTop = new THREE.Mesh(sweep([[ROOF.inD, ROOF.inY], [ROOF.inD, ROOF.inY + ROOF.th], [ROOF.outD, ROOF.outY + ROOF.th], [ROOF.outD, ROOF.outY]], { S }), M.roofTop);
  roofGroup.add(roofUnder, roofTop);
  const roofY = (d) => ROOF.outY + (ROOF.outD - d) / (ROOF.outD - ROOF.inD) * (ROOF.inY - ROOF.outY);
  // makas: alt başlık + dikmeler + çaprazlar (radyal çerçevede yerel: x teğet, y, z=d)
  const trussParts = [];
  const chord = (d) => roofY(d) - (1.0 + (d - ROOF.inD) / (ROOF.outD - ROOF.inD) * 2.6);
  const beam = (d1, y1, d2, y2, t = 0.22) => {
    const len = Math.hypot(d2 - d1, y2 - y1);
    const g = new THREE.BoxGeometry(t, t, len);
    g.rotateX(-Math.atan2(y2 - y1, d2 - d1));
    g.translate(0, (y1 + y2) / 2, (d1 + d2) / 2);
    trussParts.push(g);
  };
  const dA0 = ROOF.inD + 1.5, dB0 = ROOF.outD - 1.0;
  beam(dA0, chord(dA0), dB0, chord(dB0), 0.32);
  const nWeb = 10;
  for (let w = 0; w <= nWeb; w++) {
    const d = dA0 + (dB0 - dA0) * (w / nWeb);
    beam(d, chord(d), d, roofY(d), 0.16);
    if (w < nWeb) { const d2 = dA0 + (dB0 - dA0) * ((w + 1) / nWeb); beam(d, chord(d), d2, roofY(d2), 0.13); }
  }
  // arka kolon
  beam(ROOF.outD - 0.6, topY - 2, ROOF.outD - 0.6, ROOF.outY, 0.5);
  const trussGeo = mergeGeometries(trussParts.map((g) => g.toNonIndexed()));
  trussGeo.deleteAttribute('uv');
  const roofTab = tab(ROOF.inD), roofTotal = roofTab[BASE.M];
  const nTruss = hiQ ? 120 : 72;
  const truss = new THREE.InstancedMesh(trussGeo, M.steel, nTruss);
  for (let i = 0; i < nTruss; i++) {
    const u = uFromLength(roofTab, (i / nTruss) * roofTotal);
    radialMatrix(u, 0, 0, tmpM);
    truss.setMatrixAt(i, tmpM);
  }
  truss.computeBoundingSphere(); roofGroup.add(truss);
  // çatı üstü kaburgalar
  {
    const len = Math.hypot(ROOF.outD - ROOF.inD, ROOF.outY - ROOF.inY);
    const rg = new THREE.BoxGeometry(0.5, 0.35, len);
    rg.rotateX(-Math.atan2(ROOF.outY - ROOF.inY, ROOF.outD - ROOF.inD));
    rg.translate(0, (ROOF.outY + ROOF.inY) / 2 + ROOF.th + 0.12, (ROOF.outD + ROOF.inD) / 2);
    const nR = Math.floor(nTruss / 2);
    const ribs = new THREE.InstancedMesh(rg, M.steel, nR);
    for (let i = 0; i < nR; i++) ribs.setMatrixAt(i, radialMatrix(uFromLength(roofTab, (i / nR) * roofTotal), 0, 0, tmpM));
    ribs.computeBoundingSphere(); roofGroup.add(ribs);
    const edgeMat = new THREE.MeshStandardMaterial({ color: 0, emissive: 0xfff1dc, emissiveIntensity: 2.2 });
    roofGroup.add(new THREE.Mesh(sweep([[ROOF.inD - 0.02, ROOF.inY + 0.15], [ROOF.inD - 0.02, ROOF.inY + 0.45]], { S: S / 2 }), edgeMat));
  }
  // iç halka makası (iki boru)
  const ringTube = (d, y, r) => sweep([[d - r, y - r], [d + r, y - r], [d + r, y + r], [d - r, y + r]], { closed: true, S: S / 2 });
  roofGroup.add(new THREE.Mesh(ringTube(dA0, chord(dA0), 0.35), M.steel));
  roofGroup.add(new THREE.Mesh(ringTube(ROOF.inD + 0.2, ROOF.inY - 0.25, 0.3), M.steel));
  // projektör halkası
  const nFlood = hiQ ? 260 : 160;
  const floodLamp = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.62, 0.42), M.flood, nFlood * 2);
  const floodBody = new THREE.InstancedMesh(new THREE.BoxGeometry(0.75, 0.55, 0.45), M.floodBody, nFlood * 2);
  const ftab = tab(ROOF.inD + 1.2), ftot = ftab[BASE.M];
  for (let i = 0; i < nFlood; i++) {
    for (let r = 0; r < 2; r++) {
      const u = uFromLength(ftab, ((i + r * 0.5) / nFlood) * ftot);
      const d = ROOF.inD + 1.0 + r * 0.9, yy = chord(dA0) - 0.55 - r * 0.15;
      const mb = radialMatrix(u, d, yy, new THREE.Matrix4());
      const tilt = new THREE.Matrix4().makeRotationX(-0.95);
      mb.multiply(tilt);
      floodBody.setMatrixAt(i * 2 + r, mb);
      const ml = mb.clone().multiply(new THREE.Matrix4().makeTranslation(0, 0, -0.231)).multiply(new THREE.Matrix4().makeRotationY(Math.PI));
      floodLamp.setMatrixAt(i * 2 + r, ml);
    }
  }
  floodLamp.computeBoundingSphere(); floodBody.computeBoundingSphere();
  roofGroup.add(floodLamp, floodBody);

  // ---------------- CEPHE ----------------
  const facade = new THREE.Group(); facade.name = 'facade'; root.add(facade);
  const glowSkin = new THREE.Mesh(sweep([[FACADE_D - 0.9, 0], [FACADE_D - 0.9, ROOF.outY]], { S: S / 2, uScale: 60, vScale: ROOF.outY }), M.facadeGlow);
  M.facadeGlow.side = THREE.DoubleSide;
  facade.add(glowSkin);
  const finTab = tab(FACADE_D), finTot = finTab[BASE.M];
  const nFin = Math.floor(finTot / 2.6);
  const fins = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), M.fin, nFin);
  for (let i = 0; i < nFin; i++) {
    const u = uFromLength(finTab, (i / nFin) * finTot);
    const h = ROOF.outY + ROOF.th;
    const m = radialMatrix(u, FACADE_D, h / 2, new THREE.Matrix4());
    const twist = Math.sin(i * 0.21) * 0.55 + Math.sin(i * 0.047) * 0.25;
    m.multiply(new THREE.Matrix4().makeRotationY(twist)).multiply(new THREE.Matrix4().makeScale(0.42, h, 2.2));
    fins.setMatrixAt(i, m);
  }
  fins.computeBoundingSphere(); fins.castShadow = false; fins.receiveShadow = false;
  facade.add(fins);
  // taban halkası ve giriş kapıları
  const plinth = new THREE.Mesh(sweep([[FACADE_D - 1.2, 0], [FACADE_D + 1.6, 0], [FACADE_D + 1.6, 1.2], [FACADE_D - 1.2, 1.2]], { closed: true, S: S / 2, uScale: 6, vScale: 3 }), M.concreteDark);
  facade.add(plinth);

  // ---------------- SAHA ----------------
  const pitchShape = new THREE.Shape();
  for (let i = 0; i < BASE.M; i += 4) { const x = BASE.px[i], z = BASE.pz[i]; if (i === 0) pitchShape.moveTo(x, -z); else pitchShape.lineTo(x, -z); }
  const pg = new THREE.ShapeGeometry(pitchShape, 1);
  pg.rotateX(-Math.PI / 2); // (x, -z) → (x, 0, z)
  const pp = pg.attributes.position;
  const puv = new Float32Array(pp.count * 2);
  for (let i = 0; i < pp.count; i++) { puv[i * 2] = (pp.getX(i) + TX.PITCH_AREA.w / 2) / TX.PITCH_AREA.w; puv[i * 2 + 1] = 1 - (pp.getZ(i) + TX.PITCH_AREA.h / 2) / TX.PITCH_AREA.h; }
  pg.setAttribute('uv', new THREE.BufferAttribute(puv, 2));
  const pitchTex = TX.pitchTexture(hiQ ? 4096 : 2048);
  pitchTex.flipY = true;
  const detail = TX.grassDetail();
  const pitchMat = new THREE.MeshStandardMaterial({ map: pitchTex, roughness: 0.93, metalness: 0 });
  pitchMat.onBeforeCompile = (sh) => {
    sh.uniforms.detailMap = { value: detail };
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform sampler2D detailMap;')
      .replace('#include <map_fragment>', '#include <map_fragment>\nvec2 duv = vMapUv * vec2(132.0, 86.0) / 2.2;\nfloat dt = texture2D(detailMap, duv).r * 0.6 + texture2D(detailMap, duv * 0.137).r * 0.6;\ndiffuseColor.rgb *= mix(1.0, dt, 0.55);');
  };
  const pitch = new THREE.Mesh(pg, pitchMat);
  pitch.receiveShadow = true; pitch.name = 'pitch';
  root.add(pitch);

  // kaleler
  const goalMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.3, metalness: 0.1 });
  const netTex = TX.netTexture();
  const netMat = new THREE.MeshStandardMaterial({ color: 0xffffff, map: netTex, transparent: true, depthWrite: false, side: THREE.DoubleSide, roughness: 0.8 });
  for (const sx of [-1, 1]) {
    const g = new THREE.Group();
    const gx = sx * 52.5;
    const r = 0.06;
    const postGeo = new THREE.CylinderGeometry(r, r, 2.44 + r, 16);
    for (const sz of [-1, 1]) { const p = new THREE.Mesh(postGeo, goalMat); p.position.set(gx + sx * r, (2.44 + r) / 2, sz * (3.66 + r)); p.castShadow = true; g.add(p); }
    const bar = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 7.32 + 4 * r, 16), goalMat); bar.rotation.x = Math.PI / 2; bar.position.set(gx + sx * r, 2.44 + r, 0); bar.castShadow = true; g.add(bar);
    // file
    const D = 2.0, hb = 1.6;
    const v = [];
    const uvs = [];
    const quad = (a, b, c, d, w, h) => { v.push(...a, ...b, ...c, ...a, ...c, ...d); const s = 1 / 0.48; uvs.push(0, 0, w * s, 0, w * s, h * s, 0, 0, w * s, h * s, 0, h * s); };
    const X0 = gx + sx * 2 * r, X1 = gx + sx * D;
    quad([X0, 2.44, -3.66], [X0, 2.44, 3.66], [X1, hb, 3.66], [X1, hb, -3.66], 7.32, Math.hypot(D, 2.44 - hb));
    quad([X1, hb, -3.66], [X1, hb, 3.66], [X1, 0, 3.66], [X1, 0, -3.66], 7.32, hb);
    for (const sz of [-1, 1]) { const zz = sz * 3.66; v.push(X0, 0, zz, X1, 0, zz, X1, hb, zz, X0, 0, zz, X1, hb, zz, X0, 2.44, zz); const s = 1 / 0.48; uvs.push(0, 0, D * s, 0, D * s, hb * s, 0, 0, D * s, hb * s, 0, 2.44 * s); }
    const ng = new THREE.BufferGeometry();
    ng.setAttribute('position', new THREE.Float32BufferAttribute(v, 3));
    ng.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    ng.computeVertexNormals();
    const net = new THREE.Mesh(ng, netMat); net.renderOrder = 3; g.add(net);
    // arka direkler
    for (const sz of [-1, 1]) { const p = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, hb, 8), goalMat); p.position.set(X1, hb / 2, sz * 3.66); g.add(p); }
    root.add(g);
    // köşe bayrakları
    for (const sz of [-1, 1]) {
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 1.5, 8), goalMat); pole.position.set(gx, 0.75, sz * 34); root.add(pole);
      const fl = new THREE.Mesh(new THREE.PlaneGeometry(0.45, 0.32), new THREE.MeshStandardMaterial({ color: 0xffc23d, side: THREE.DoubleSide, emissive: 0x332200 }));
      fl.position.set(gx - sx * 0.23, 1.33, sz * 34); root.add(fl);
    }
  }

  // LED saha panoları
  const boardTex = TX.ledStrip(['ARENA 2030', 'FİNAL 2030', '19 · 07 · 2030', 'KOLTUĞUNU SEÇ', 'İYİ SEYİRLER', 'KONSEPT DEMO'], { h: 128, palette: ['#ffffff', '#ffd66b', '#7ff0e0', '#ff7a6b'] });
  boardTex.offset.y = 0;
  const boardMat = new THREE.MeshStandardMaterial({ color: 0x000000, emissive: 0xffffff, emissiveMap: boardTex, emissiveIntensity: 1.6 });
  const boardBack = new THREE.MeshStandardMaterial({ color: 0x15171c, roughness: 0.6, metalness: 0.4 });
  const boards = new THREE.Group();
  const addBoard = (x1, z1, x2, z2, nx, nz) => {
    const len = Math.hypot(x2 - x1, z2 - z1), h = 0.95;
    const fg = new THREE.PlaneGeometry(len, h);
    const uv = fg.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setX(i, uv.getX(i) * len / (h * 32));
    const face = new THREE.Mesh(fg, boardMat);
    const back = new THREE.Mesh(new THREE.BoxGeometry(len, h, 0.18), boardBack);
    const g = new THREE.Group(); g.add(back, face); face.position.z = 0.091;
    g.position.set((x1 + x2) / 2, h / 2 + 0.02, (z1 + z2) / 2);
    g.rotation.y = Math.atan2(nx, nz);
    g.rotation.x = 0; back.castShadow = true;
    boards.add(g);
  };
  addBoard(-52, -39.5, 52, -39.5, 0, 1);
  addBoard(-52, 39.5, -14, 39.5, 0, -1); addBoard(14, 39.5, 52, 39.5, 0, -1);
  addBoard(-57.5, -28, -57.5, 28, 1, 0); addBoard(57.5, -28, 57.5, 28, -1, 0);
  root.add(boards);
  animated.push((t) => { boardTex.offset.x = t * 0.05; });

  // yedek kulübeleri
  const dugGlass = new THREE.MeshPhysicalMaterial({ color: 0xc8dcff, transparent: true, opacity: 0.25, roughness: 0.05, side: THREE.DoubleSide, depthWrite: false });
  for (const sx of [-1, 1]) {
    const g = new THREE.Group();
    const base = new THREE.Mesh(new THREE.BoxGeometry(9, 0.25, 2.2), M.concreteDark); base.position.y = 0.12; g.add(base);
    const canopy = new THREE.Mesh(new THREE.CylinderGeometry(1.6, 1.6, 9, 24, 1, true, 0, 2.1), dugGlass);
    canopy.rotation.z = Math.PI / 2; canopy.rotation.y = 0; canopy.position.set(0, 0.25, 0.3); g.add(canopy);
    const im = new THREE.InstancedMesh(geoPrem, new THREE.MeshPhysicalMaterial({ color: 0x8e1c22, roughness: 0.5, sheen: 0.4 }), 14);
    for (let i = 0; i < 14; i++) { const m = new THREE.Matrix4().makeTranslation(-3.9 + i * 0.6, 0.25, -0.3).multiply(new THREE.Matrix4().makeRotationY(Math.PI)); im.setMatrixAt(i, m); }
    g.add(im);
    g.position.set(sx * 8.5, 0, 41.2);
    g.rotation.y = 0;
    root.add(g);
  }

  // skorbord ekranları (iki köşe)
  const sb = TX.scoreboardCanvas(); TX.drawScoreboard(sb, 0);
  const sbMat = new THREE.MeshStandardMaterial({ color: 0x000000, emissive: 0xffffff, emissiveMap: sb.texture, emissiveIntensity: 1.25 });
  const screens = [];
  for (const u of [0.125, 0.625]) {
    const b = baseAt(u);
    const g = new THREE.Group();
    const W = 19, H = W * 640 / 1536;
    const frame = new THREE.Mesh(new THREE.BoxGeometry(W + 0.8, H + 0.8, 1.2), M.floodBody); g.add(frame);
    const scr = new THREE.Mesh(new THREE.PlaneGeometry(W, H), sbMat); scr.position.z = 0.61; g.add(scr);
    for (const sx of [-1, 1]) { const c = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 8, 6), M.steel); c.position.set(sx * W * 0.4, H / 2 + 4, 0); g.add(c); }
    const d = 9;
    g.position.set(b.x + b.nx * d, 31, b.z + b.nz * d);
    g.lookAt(0, 8, 0);
    root.add(g); screens.push(g);
  }

  // ---------------- ÇEVRE: meydan, sokak lambaları, şehir, gökyüzü ----------------
  const env = new THREE.Group(); env.name = 'env'; root.add(env);
  // zemin: stadyum ayak izinde delik (sahayla derinlik çakışması olmasın)
  const gShape = new THREE.Shape([new THREE.Vector2(-4500, -4500), new THREE.Vector2(4500, -4500), new THREE.Vector2(4500, 4500), new THREE.Vector2(-4500, 4500)]);
  const hole = new THREE.Path();
  for (let i = 0; i < BASE.M; i += 8) { const d = FACADE_D + 1.0; const x = BASE.px[i] + BASE.nx[i] * d, z = BASE.pz[i] + BASE.nz[i] * d; if (i === 0) hole.moveTo(x, -z); else hole.lineTo(x, -z); }
  gShape.holes.push(hole);
  const gGeo = new THREE.ShapeGeometry(gShape, 1); gGeo.rotateX(-Math.PI / 2);
  const ground = new THREE.Mesh(gGeo, new THREE.MeshStandardMaterial({ color: 0x050608, roughness: 1 }));
  ground.position.y = -0.12; env.add(ground);
  const plazaTex = pavingTexture();
  const plazaMat = new THREE.MeshStandardMaterial({ color: 0x8a8a90, map: plazaTex, roughness: 0.8, metalness: 0.05 });
  const plaza = new THREE.Mesh(sweep([[FACADE_D + 1.6, 0.01], [FACADE_D + 70, 0.01]], { S: S / 2, uScale: 8, vScale: 8 }), plazaMat);
  plaza.receiveShadow = true; env.add(plaza);
  // lambalar
  let pools = null;
  const lampTab = tab(FACADE_D + 30), lampTot = lampTab[BASE.M];
  const nLamp = Math.floor(lampTot / 18);
  const poles = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.08, 0.12, 8, 6), M.mullion, nLamp * 2);
  const heads = new THREE.InstancedMesh(new THREE.SphereGeometry(0.35, 12, 8), new THREE.MeshStandardMaterial({ color: 0, emissive: 0xffd9a0, emissiveIntensity: 9 }), nLamp * 2);
  let li2 = 0;
  for (const dd of [FACADE_D + 22, FACADE_D + 52]) {
    const tbb = tab(dd), tt = tbb[BASE.M];
    for (let i = 0; i < nLamp; i++) {
      const u = uFromLength(tbb, (i / nLamp) * tt);
      poles.setMatrixAt(li2, radialMatrix(u, dd, 4, tmpM));
      heads.setMatrixAt(li2, radialMatrix(u, dd, 8.1, tmpM));
      li2++;
    }
  }
  poles.computeBoundingSphere(); heads.computeBoundingSphere();
  env.add(poles, heads);
  {
    const [pc, pg2] = cnv(128, 128);
    const rg = pg2.createRadialGradient(64, 64, 0, 64, 64, 64);
    rg.addColorStop(0, 'rgba(255,214,160,0.55)'); rg.addColorStop(0.4, 'rgba(255,200,140,0.18)'); rg.addColorStop(1, 'rgba(255,200,140,0)');
    pg2.fillStyle = rg; pg2.fillRect(0, 0, 128, 128);
    const poolTex = new THREE.CanvasTexture(pc); poolTex.colorSpace = THREE.SRGBColorSpace;
    pools = new THREE.InstancedMesh(new THREE.PlaneGeometry(16, 16).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: poolTex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: true }), nLamp * 2);
    const m = new THREE.Matrix4();
    for (let i = 0; i < li2; i++) { heads.getMatrixAt(i, m); const p = new THREE.Vector3().setFromMatrixPosition(m); pools.setMatrixAt(i, new THREE.Matrix4().makeTranslation(p.x, 0.04, p.z)); }
    pools.computeBoundingSphere(); pools.renderOrder = 1; env.add(pools);
  }
  // şehir blokları
  const winTex = TX.windowsTexture(4);
  const cityMat = new THREE.MeshBasicMaterial({ color: 0xffffff, map: winTex, fog: true });
  cityMat.onBeforeCompile = (sh) => {
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vWp;\nvarying vec3 vWn;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        mat4 im = mat4(1.0);
        #ifdef USE_INSTANCING
          im = instanceMatrix;
        #endif
        vWp = (modelMatrix * im * vec4(position, 1.0)).xyz;
        vWn = normalize(mat3(modelMatrix * im) * normal);`);
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vWp;\nvarying vec3 vWn;')
      .replace('#include <map_fragment>', `
        vec2 wuv = abs(vWn.x) > 0.5 ? vec2(vWp.z, vWp.y) : vec2(vWp.x, vWp.y);
        vec4 wc = texture2D(map, wuv / vec2(67.0, 126.0));
        diffuseColor.rgb = abs(vWn.y) > 0.5 ? vec3(0.02, 0.022, 0.03) : wc.rgb;`);
  };
  const r = TX.rng(77);
  const nB = hiQ ? 900 : 400;
  const city = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), cityMat, nB);
  let bi = 0;
  while (bi < nB) {
    const a = r() * Math.PI * 2, rad = 250 + Math.pow(r(), 0.75) * 1100;
    const x = Math.cos(a) * rad, z = Math.sin(a) * rad;
    if (Math.abs(x) < 16 || Math.abs(z) < 16) continue; // yollar
    const near = rad < 440;
    const w = 16 + r() * 34, dpt = 16 + r() * 34, h = near ? 6 + r() * 16 : 14 + Math.pow(r(), 2.0) * (rad < 700 ? 110 : 70);
    const m = new THREE.Matrix4().compose(new THREE.Vector3(x, h / 2, z), new THREE.Quaternion().setFromAxisAngle(Y, Math.round(a / (Math.PI / 2)) * Math.PI / 2 + (r() - 0.5) * 0.2), new THREE.Vector3(w, h, dpt));
    city.setMatrixAt(bi++, m);
  }
  city.computeBoundingSphere(); env.add(city);
  // yollar (ışıklı şerit)
  const roadMat = new THREE.MeshStandardMaterial({ color: 0x15161a, roughness: 0.9 });
  const roadLight = new THREE.MeshStandardMaterial({ color: 0, emissive: 0xffb36b, emissiveIntensity: 2.5 });
  // dört yön: stadyum meydanının dışından başlar
  for (const dir of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
    const len = 1300, start = 175;
    const cx = dir[0] * (start + len / 2), cz = dir[1] * (start + len / 2);
    const along = dir[0] !== 0;
    const rd = new THREE.Mesh(new THREE.PlaneGeometry(along ? len : 18, along ? 18 : len), roadMat);
    rd.rotation.x = -Math.PI / 2; rd.position.set(cx, -0.06, cz); env.add(rd);
    for (const off of [-7, 7]) {
      const ln = new THREE.Mesh(new THREE.PlaneGeometry(along ? len : 0.4, along ? 0.4 : len), roadLight);
      ln.rotation.x = -Math.PI / 2; ln.position.set(cx + (along ? 0 : off), -0.02, cz + (along ? off : 0));
      env.add(ln);
    }
  }

  // ---------------- HARİTA MODU YARDIMCILARI ----------------
  const pitchBase = pitchMat.color.clone();
  function setMapMix(m) {
    M.roofUnder.opacity = M.roofTop.opacity = 1 - m * 0.97;
    roofGroup.visible = m < 0.995;
    M.roofUnder.depthWrite = M.roofTop.depthWrite = m < 0.3;
    M.stairs.emissiveIntensity = m * 0.32;
    pitchMat.color.copy(pitchBase).multiplyScalar(1 - m * 0.45);
    M.concrete.color.setHex(0xd9d6d0).multiplyScalar(1 - m * 0.55);
    M.facadeGlow.emissiveIntensity = 1.7 * (1 - m * 0.7);
    plazaMat.color.setHex(0x8a8a90).multiplyScalar(1 - m * 0.5);
    for (const g of screens) g.visible = m < 0.5;
    city.visible = m < 0.5; if (pools) pools.visible = m < 0.5;
  }

  // Nokta → bölüm (tribün yüzeyine çarpan ışın için)
  function sectionAt(point) {
    const { u, d } = locateUD(point.x, point.z);
    const y = point.y;
    if (d >= L.d0 - 0.2 && d <= VIP.dA && y < VIP.yA) return sections[Math.round(u * L.K) % L.K];
    if (d >= UP_FRONT_D - 0.2 && y > VIP.ceilY + 1) return sections[L.K + (Math.round(u * U.K) % U.K)];
    if (d >= VIP.dA - 0.2 && d <= VIP.backD && y >= VIP.yA - 0.5 && y <= VIP.ceilY + 0.5) {
      for (const s of vipSecs) {
        const inside = s.ua < s.ub ? (u >= s.ua && u < s.ub) : (u >= s.ua || u < s.ub);
        if (inside) return s;
      }
    }
    return null;
  }

  return {
    root, sections, chunks, seat, M, glowU, roofGroup, facade, env, pitch, screens, sb,
    pickables: [lower, upper, boxFloor, glassFront],
    setSeatColor, flushColors, updateLOD, setMapMix, sectionAt,
    update(t) { for (const f of animated) f(t); },
    vipSecs, nBoxes, vipBoxW: boxW, radialMatrix, ROOF, sweep, TIER, VIP, UP_FRONT_D,
  };
}
