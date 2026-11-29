import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { VIP } from './stadium.js';
import * as TX from './textures.js';

// Öne çıkan loca: Khronos örnek modelleri (CC-BY 4.0) ile döşenmiş iç mekân.
// Yerel çerçeve: x = teğet, y = yukarı, z = dışa (saha −z yönünde).

const MODELS = {
  leatherSofa: 'assets/models/SheenWoodLeatherSofa.glb',
  velvetSofa: 'assets/models/GlamVelvetSofa.glb',
  damask: 'assets/models/ChairDamaskPurplegold.glb',
  sheenChair: 'assets/models/SheenChair.glb',
  lamp: 'assets/models/AnisotropyBarnLamp.glb',
  dish: 'assets/models/IridescentDishWithOlives.glb',
  vase: 'assets/models/GlassVaseFlowers.glb',
};

function cnv(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; }
function tex(c, repeat = false) { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; }

function rugTexture() {
  const [c, g] = cnv(1024, 700);
  g.fillStyle = '#d9cfbf'; g.fillRect(0, 0, 1024, 700);
  g.strokeStyle = '#8a6a4a'; g.lineWidth = 18; g.strokeRect(40, 40, 944, 620);
  g.strokeStyle = '#b89a72'; g.lineWidth = 4; g.strokeRect(80, 80, 864, 540);
  const r = TX.rng(5);
  for (let i = 0; i < 9000; i++) { g.fillStyle = `rgba(${r() > 0.5 ? '255,255,255' : '80,60,40'},${r() * 0.06})`; g.fillRect(r() * 1024, r() * 700, 2, 2); }
  return tex(c);
}
function blobTexture() {
  const [c, g] = cnv(128, 128);
  const rg = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  rg.addColorStop(0, 'rgba(0,0,0,0.75)'); rg.addColorStop(0.6, 'rgba(0,0,0,0.35)'); rg.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = rg; g.fillRect(0, 0, 128, 128);
  const t = new THREE.CanvasTexture(c); return t;
}
function slatTexture() {
  const [c, g] = cnv(1024, 512);
  const r = TX.rng(9);
  for (let x = 0; x < 1024; x += 32) {
    const k = 0.85 + r() * 0.25;
    g.fillStyle = `rgb(${96 * k | 0},${60 * k | 0},${36 * k | 0})`; g.fillRect(x, 0, 28, 512);
    for (let l = 0; l < 14; l++) { g.fillStyle = `rgba(30,15,5,${0.05 + r() * 0.08})`; g.fillRect(x + r() * 28, 0, 1 + r() * 2, 512); }
    g.fillStyle = '#1a0f08'; g.fillRect(x + 28, 0, 4, 512);
  }
  return tex(c, true);
}
function artTexture() {
  const [c, g] = cnv(800, 560);
  g.fillStyle = '#f1ece2'; g.fillRect(0, 0, 800, 560);
  g.fillStyle = '#c8612f'; g.beginPath(); g.arc(300, 300, 190, 0, Math.PI * 2); g.fill();
  g.fillStyle = '#16365c'; g.fillRect(420, 90, 260, 380);
  g.fillStyle = '#e8c66a'; g.beginPath(); g.arc(560, 200, 70, 0, Math.PI * 2); g.fill();
  g.strokeStyle = '#1a1a1a'; g.lineWidth = 6; g.beginPath(); g.moveTo(60, 470); g.bezierCurveTo(250, 380, 500, 520, 740, 430); g.stroke();
  g.fillStyle = '#1a1a1a'; g.font = '600 34px "Barlow Condensed", sans-serif'; g.fillText('ARENA 2030', 60, 70);
  return tex(c);
}

function fitModel(obj, { width, height, depth }, { yaw = 0 } = {}) {
  obj.rotation.y = yaw;
  obj.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(obj);
  const size = box.getSize(new THREE.Vector3());
  let s = 1;
  if (width) s = width / Math.max(size.x, size.z);
  else if (height) s = height / size.y;
  else if (depth) s = depth / size.z;
  obj.scale.multiplyScalar(s);
  obj.updateMatrixWorld(true);
  const b2 = new THREE.Box3().setFromObject(obj);
  const c = b2.getCenter(new THREE.Vector3());
  // tabana oturt, merkezle
  const holder = new THREE.Group();
  obj.position.sub(new THREE.Vector3(c.x, b2.min.y, c.z));
  holder.add(obj);
  holder.userData.size = b2.getSize(new THREE.Vector3());
  return holder;
}

export async function buildVIP(stadium, scene, { onProgress } = {}) {
  const sec = stadium.sections.find((s) => s.featured);
  const frame = stadium.radialMatrix(sec.u, 0, 0, new THREE.Matrix4());
  const group = new THREE.Group();
  group.name = 'vip-featured';
  group.matrixAutoUpdate = false;
  group.matrix.copy(frame);
  scene.add(group);

  const yF = VIP.yB + 0.012, yC = VIP.ceilY;
  const W = (stadium.vipBoxW || 6.6) - 0.2;
  const zG = VIP.glassD, zB = VIP.backD - 0.15;

  // ---------- kabuk ----------
  const slat = slatTexture(); slat.repeat.set(W / 2.2, 1);
  const walnut = new THREE.MeshStandardMaterial({ map: slat, roughness: 0.5, metalness: 0, envMapIntensity: 0.4 });
  const back = new THREE.Mesh(new THREE.PlaneGeometry(W, yC - yF), walnut);
  back.position.set(0, (yF + yC) / 2, zB); back.rotation.y = Math.PI; group.add(back);
  const sideMat = new THREE.MeshStandardMaterial({ color: 0xd9cfc2, roughness: 0.85, envMapIntensity: 0.4 });
  for (const sx of [-1, 1]) {
    const w = new THREE.Mesh(new THREE.PlaneGeometry(zB - zG, yC - yF), sideMat);
    w.position.set(sx * W / 2, (yF + yC) / 2, (zB + zG) / 2); w.rotation.y = -sx * Math.PI / 2; group.add(w);
  }
  const ceil = new THREE.Mesh(new THREE.PlaneGeometry(W, zB - zG), new THREE.MeshStandardMaterial({ color: 0xf2eee8, roughness: 0.9 }));
  ceil.position.set(0, yC - 0.02, (zB + zG) / 2); ceil.rotation.x = Math.PI / 2; group.add(ceil);
  // gömme ışık bantları
  const ledMat = new THREE.MeshStandardMaterial({ color: 0, emissive: 0xffd6a3, emissiveIntensity: 2.2 });
  for (const zz of [zG + 0.35, zB - 0.35]) {
    const strip = new THREE.Mesh(new THREE.PlaneGeometry(W - 0.4, 0.06), ledMat);
    strip.position.set(0, yC - 0.03, zz); strip.rotation.x = Math.PI / 2; group.add(strip);
  }
  for (let i = 0; i < 4; i++) for (const zz of [24.2, 26.2]) {
    const dl = new THREE.Mesh(new THREE.CircleGeometry(0.07, 16), ledMat);
    dl.position.set(-2.25 + i * 1.5, yC - 0.035, zz); dl.rotation.x = Math.PI / 2; group.add(dl);
  }

  // ---------- bar / konsol ----------
  const marble = new THREE.MeshPhysicalMaterial({ color: 0xbdb5aa, roughness: 0.26, clearcoat: 0.5, clearcoatRoughness: 0.15, envMapIntensity: 0.3 });
  const lacquer = new THREE.MeshStandardMaterial({ color: 0x1c1714, roughness: 0.35, metalness: 0.1 });
  const brass = new THREE.MeshStandardMaterial({ color: 0xc9a25a, roughness: 0.28, metalness: 1 });
  const cred = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.9, 0.55), lacquer);
  cred.position.set(-1.75, yF + 0.45, zB - 0.3); group.add(cred);
  const top = new THREE.Mesh(new THREE.BoxGeometry(2.46, 0.04, 0.6), marble);
  top.position.set(-1.75, yF + 0.92, zB - 0.3); group.add(top);
  const under = new THREE.Mesh(new THREE.PlaneGeometry(2.3, 0.03), ledMat);
  under.position.set(-1.75, yF + 0.88, zB - 0.6 - 0.001); under.rotation.y = Math.PI; group.add(under);
  // raf + şişeler
  const shelf = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.035, 0.24), brass);
  shelf.position.set(-1.75, yF + 1.65, zB - 0.12); group.add(shelf);
  const bottleMat = [0x2f5d3a, 0x6b2a1e, 0xd9c79a, 0x1e2a44].map((c) => new THREE.MeshPhysicalMaterial({ color: c, roughness: 0.08, transparent: true, opacity: 0.8, clearcoat: 1 }));
  for (let i = 0; i < 9; i++) {
    const h = 0.26 + (i % 3) * 0.04;
    const b = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.038, h, 16), bottleMat[i % 4]);
    b.position.set(-2.6 + i * 0.21, yF + 1.67 + h / 2, zB - 0.12); group.add(b);
    const nk = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.03, 0.08, 12), bottleMat[i % 4]);
    nk.position.set(b.position.x, yF + 1.67 + h + 0.04, zB - 0.12); group.add(nk);
  }
  // duvar ekranı (sağ duvar)
  const tvMat = new THREE.MeshStandardMaterial({ color: 0, emissive: 0xffffff, emissiveMap: stadium.sb.texture, emissiveIntensity: 0.9 });
  const tv = new THREE.Group();
  const tvb = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.92, 0.05), lacquer); tv.add(tvb);
  const tvs = new THREE.Mesh(new THREE.PlaneGeometry(1.54, 0.64), tvMat); tvs.position.z = 0.026; tv.add(tvs);
  tv.position.set(W / 2 - 0.04, yF + 1.75, 25.6); tv.rotation.y = -Math.PI / 2; group.add(tv);
  // tablo (sol duvar)
  const art = new THREE.Group();
  const af = new THREE.Mesh(new THREE.BoxGeometry(1.24, 0.9, 0.04), brass); art.add(af);
  const ap = new THREE.Mesh(new THREE.PlaneGeometry(1.14, 0.8), new THREE.MeshStandardMaterial({ map: artTexture(), roughness: 0.8 })); ap.position.z = 0.021; art.add(ap);
  art.position.set(-W / 2 + 0.03, yF + 1.7, 25.0); art.rotation.y = Math.PI / 2; group.add(art);
  // halı
  const rug = new THREE.Mesh(new THREE.PlaneGeometry(2.8, 1.9), new THREE.MeshStandardMaterial({ map: rugTexture(), roughness: 1, envMapIntensity: 0.35, color: 0xbbbbbb }));
  rug.rotation.x = -Math.PI / 2; rug.position.set(0.9, yF + 0.004, 25.7); group.add(rug);
  // sehpa
  const tableTop = new THREE.Mesh(new THREE.CylinderGeometry(0.48, 0.48, 0.035, 48), marble);
  tableTop.position.set(0.9, yF + 0.42, 25.65); group.add(tableTop);
  const tableBase = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.2, 0.4, 24), brass);
  tableBase.position.set(0.9, yF + 0.2, 25.65); group.add(tableBase);
  // temas gölgeleri
  const blob = blobTexture();
  const blobMat = new THREE.MeshBasicMaterial({ map: blob, transparent: true, depthWrite: false, opacity: 0.9 });
  const addBlob = (x, z, w, d) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), blobMat); m.rotation.x = -Math.PI / 2; m.position.set(x, yF + 0.006, z); m.renderOrder = 1; group.add(m); };
  addBlob(0.9, 25.65, 1.3, 1.3);
  addBlob(-1.75, zB - 0.3, 2.9, 0.9);

  // ışıklar (yalnızca bu loca)
  const lights = [];
  for (const [x, z, i] of [[-1.6, 24.4, 2.2], [1.2, 24.6, 2.2], [0.9, 26.4, 1.8], [-1.8, 26.8, 1.5]]) {
    const L = new THREE.PointLight(0xffc996, i, 7, 2);
    L.position.set(x, yC - 0.35, z); group.add(L); lights.push(L);
  }

  // ---------- modeller ----------
  const loader = new GLTFLoader();
  const load = (url) => new Promise((res, rej) => loader.load(url, (g) => res(g.scene), undefined, rej));
  const keys = Object.keys(MODELS);
  const loaded = {};
  let done = 0;
  await Promise.all(keys.map(async (k) => {
    try { loaded[k] = await load(MODELS[k]); } catch (e) { console.warn('model yüklenemedi', k, e); }
    done++; onProgress && onProgress(done / keys.length);
  }));
  const tune = (o) => o.traverse((m) => {
    if (!m.isMesh) return;
    m.castShadow = false; m.receiveShadow = false;
    const mats = Array.isArray(m.material) ? m.material : [m.material];
    for (const mt of mats) {
      if (mt.transmission > 0) { // iletim geçişi tüm sahneyi ikinci kez çizer: ucuz şeffaflığa çevir
        mt.transmission = 0; mt.transparent = true; mt.opacity = 0.32; mt.roughness = Math.min(mt.roughness, 0.08); mt.depthWrite = false;
      }
      mt.envMapIntensity = 0.45;
    }
  });
  const place = (k, dims, x, z, yaw, opts = {}) => {
    if (!loaded[k]) return null;
    const src = opts.clone ? loaded[k].clone(true) : loaded[k];
    tune(src);
    const h = fitModel(src, dims, { yaw: 0 });
    h.position.set(x, opts.y ?? yF, z);
    h.rotation.y = yaw;
    group.add(h);
    return h;
  };
  // saha −z yönünde: modeller +z'ye baktığı için π döndür
  place('leatherSofa', { width: 2.3 }, 0.9, 26.95, Math.PI);
  addBlob(0.9, 26.95, 2.6, 1.1);
  place('velvetSofa', { width: 1.9 }, -W / 2 + 0.55, 24.9, Math.PI / 2);
  addBlob(-W / 2 + 0.55, 24.9, 1.1, 2.1);
  place('damask', { height: 1.0 }, -1.55, 23.15, Math.PI, { clone: true });
  place('damask', { height: 1.0 }, -0.55, 23.15, Math.PI, { clone: true });
  addBlob(-1.55, 23.15, 0.9, 0.9); addBlob(-0.55, 23.15, 0.9, 0.9);
  place('sheenChair', { height: 0.95 }, 2.55, 24.1, Math.PI * 0.72);
  addBlob(2.55, 24.1, 0.9, 0.9);
  place('dish', { width: 0.32 }, 0.85, 25.62, 0, { y: yF + 0.44 });
  place('vase', { height: 0.5 }, -1.2, zB - 0.3, 0, { y: yF + 0.94 });
  for (const lx of [0.45, 1.35]) {
    const lamp = place('lamp', { height: 0.55 }, lx, 25.65, 0, { clone: true, y: yC - 1.15 });
    if (lamp) {
      const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.62, 6), lacquer);
      cord.position.set(lx, yC - 0.31, 25.65); group.add(cord);
    }
  }

  // ---------- kamera pozları ----------
  const LOCAL = {
    inside: { pos: [2.4, yF + 1.45, 27.3], look: [-1.2, yF + 0.6, 21.5], fov: 58 },
    insideFront: { pos: [0.35, yF + 1.22, 27.25], look: [-0.3, yF + 0.55, 18.0], fov: 52 },
    terrace: { pos: [0.2, VIP.yA + 1.2, VIP.dA + 0.9], look: [0, 4, -20], fov: 50 },
    outside: { pos: [-7, VIP.yB + 2.2, 12.5], look: [0, VIP.yB + 1.3, 25], fov: 45 },
  };
  let current = sec;
  const api = {
    group, lights,
    get section() { return current; },
    pose(name) {
      const L = LOCAL[name];
      const asp = innerWidth / innerHeight;
      const fov = asp < 1 ? Math.min(80, 2 * Math.atan(Math.tan(L.fov * Math.PI / 360) * 1.6 / asp) * 180 / Math.PI) : L.fov;
      return { pos: new THREE.Vector3(...L.pos).applyMatrix4(group.matrix), look: new THREE.Vector3(...L.look).applyMatrix4(group.matrix), fov };
    },
    moveTo(s) {
      current = s;
      stadium.radialMatrix(s.u, 0, 0, group.matrix);
      group.matrixWorldNeedsUpdate = true;
      group.updateMatrixWorld(true);
    },
    setLights(v) { for (const l of lights) l.visible = v; },
  };
  return api;
}
