// Viraj GP · pist çevresi (yol, kerb, bariyer, tribün, pit, ağaçlar, gökyüzü)
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { HALF_W, pitLaneD, posAt, wrapS, gridSlot } from './track.js';
import { TEAMS } from './data.js';
import { buildGantry } from '../models/start.js';
import { buildGrandstand } from '../models/tribun.js';
import { buildGarage } from '../models/pit.js';
import { propGeo, KINDS } from '../models/doga.js';
import * as SEHIR from '../models/sehir.js';

export const THEMES = {
  sehir: {
    sky: ['#4a8ad4', '#d6e6f2'], fog: '#d2e1ee', grass: '#4f7f3b', grass2: '#45733a', hills: '#7890a0',
    sun: [0.45, 0.62, 0.35], sunColor: '#fff2df', hemiSky: '#d5e6ff', hemiGround: '#55623f',
    trees: [['round', 0.65], ['cypress', 0.35]], treeCount: 650, city: true,
  },
  kapadokya: {
    sky: ['#5b98d4', '#f3e2c9'], fog: '#efdfca', grass: '#a88f5e', grass2: '#9a8152', hills: '#c99d70',
    sun: [-0.5, 0.55, 0.4], sunColor: '#fff0d6', hemiSky: '#ffeccd', hemiGround: '#8a7048',
    trees: [['poplar', 0.7], ['olive', 0.3]], treeCount: 220, chimneys: 320,
  },
  sahil: {
    sky: ['#3b86d4', '#d6edf9'], fog: '#d3e8f4', grass: '#6b9847', grass2: '#5e8a3e', hills: '#7d9070',
    sun: [0.3, 0.7, -0.45], sunColor: '#fff6e6', hemiSky: '#d8eeff', hemiGround: '#61703f',
    trees: [['cypress', 0.45], ['olive', 0.55]], treeCount: 560, sea: true,
  },
  orman: {
    sky: ['#6a9cc2', '#dce7ed'], fog: '#cfdde3', grass: '#3f6f32', grass2: '#36632c', hills: '#3a5d3a',
    sun: [-0.35, 0.6, -0.5], sunColor: '#fff3e2', hemiSky: '#d6e6ef', hemiGround: '#3c5530',
    trees: [['pine', 1]], treeCount: 1500,
  },
  kanyon: {
    sky: ['#4b8fd6', '#f5ddbb'], fog: '#efd8b8', grass: '#917d4d', grass2: '#857146', hills: '#b8673f',
    sun: [0.55, 0.5, 0.45], sunColor: '#ffefd6', hemiSky: '#ffe6c8', hemiGround: '#7b5a3a',
    trees: [['pine', 0.55], ['rock', 0.45]], treeCount: 520, cliffs: true,
  },
};

// ---------------------------------------------------------------------------
// dokular (kanvasla)
function tex(w, h, draw, rep = true) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  if (rep) { t.wrapS = t.wrapT = THREE.RepeatWrapping; }
  t.anisotropy = 8;
  return t;
}
function noise(x, w, h, base, amp, seed = 1) {
  const d = x.getImageData(0, 0, w, h), a = d.data;
  let s = seed * 9301 + 49297;
  const rnd = () => ((s = (s * 9301 + 49297) % 233280) / 233280);
  const [r, g, b] = base;
  for (let i = 0; i < a.length; i += 4) {
    const n = (rnd() - 0.5) * amp;
    a[i] = r + n; a[i + 1] = g + n; a[i + 2] = b + n; a[i + 3] = 255;
  }
  x.putImageData(d, 0, 0);
}
const hex = (c) => { const v = new THREE.Color(c); return [v.r * 255, v.g * 255, v.b * 255]; };

function asphaltTex() {
  return tex(256, 256, (x, w, h) => {
    noise(x, w, h, [62, 65, 70], 22, 3);
    // hafif lekeler
    for (let i = 0; i < 60; i++) {
      x.fillStyle = `rgba(${Math.random() < 0.5 ? '20,20,24' : '110,110,115'},0.05)`;
      x.beginPath(); x.ellipse(Math.random() * w, Math.random() * h, 8 + Math.random() * 30, 4 + Math.random() * 12, Math.random() * 3, 0, 7); x.fill();
    }
    // kenar beyaz çizgileri
    x.fillStyle = '#e9ecef'; x.fillRect(3, 0, 5, h); x.fillRect(w - 8, 0, 5, h);
  });
}
function grassTex(c1, c2) {
  return tex(256, 256, (x, w, h) => {
    noise(x, w, h, hex(c1), 18, 7);
    x.globalAlpha = 0.18;
    for (let i = 0; i < 140; i++) {
      x.fillStyle = Math.random() < 0.5 ? c2 : '#000';
      x.beginPath(); x.arc(Math.random() * w, Math.random() * h, 6 + Math.random() * 26, 0, 7); x.fill();
    }
    x.globalAlpha = 1;
  });
}
function gravelTex() {
  return tex(128, 128, (x, w, h) => {
    noise(x, w, h, [196, 176, 138], 46, 11);
  });
}
function boardTex() {
  return tex(1024, 64, (x, w, h) => {
    const cols = [['#13235b', '#ffffff', 'VİRAJ GP'], ['#f4f4f4', '#c4161c', 'PİST 26'], ['#c4161c', '#ffffff', 'HIZ'], ['#1d1f24', '#ffd23f', 'TURBO'], ['#0aa59a', '#ffffff', 'VİRAJ GP'], ['#f2c516', '#1a1a1a', 'APEX']];
    const bw = w / cols.length;
    cols.forEach((c, i) => {
      x.fillStyle = c[0]; x.fillRect(i * bw, 0, bw, h);
      x.fillStyle = c[1]; x.font = 'bold 40px Arial Narrow, Arial, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
      x.fillText(c[2], i * bw + bw / 2, h / 2 + 2);
    });
    x.fillStyle = 'rgba(0,0,0,0.35)'; x.fillRect(0, h - 6, w, 6);
  });
}
function tyreWallTex() {
  return tex(256, 64, (x, w, h) => {
    x.fillStyle = '#16171a'; x.fillRect(0, 0, w, h);
    for (let r = 0; r < 3; r++) for (let i = 0; i < 12; i++) {
      const cx = i * 21.3 + 10 + (r % 2) * 10, cy = 11 + r * 21;
      x.fillStyle = '#2b2d31'; x.beginPath(); x.arc(cx, cy, 10, 0, 7); x.fill();
      x.fillStyle = '#0c0c0e'; x.beginPath(); x.arc(cx, cy, 4.5, 0, 7); x.fill();
    }
    x.fillStyle = 'rgba(214,32,47,0.9)'; x.fillRect(0, 26, w, 9);
    x.fillStyle = 'rgba(255,255,255,0.9)'; for (let i = 0; i < 8; i++) x.fillRect(i * 32 + 16, 26, 16, 9);
  });
}
function checkerTex() {
  const t = tex(64, 16, (x, w, h) => {
    for (let r = 0; r < 2; r++) for (let i = 0; i < 8; i++) { x.fillStyle = (i + r) % 2 ? '#111' : '#f2f2f2'; x.fillRect(i * 8, r * 8, 8, 8); }
  });
  t.magFilter = THREE.NearestFilter;
  return t;
}
function ribbon(t, i0, count, d0, d1, y0, y1, vPer, opts = {}) {
  const pos = [], uv = [], idx = [];
  const p = {};
  let v = 0;
  for (let c = 0; c <= count; c++) {
    const i = (i0 + c) % t.N;
    const s = i * t.step;
    const a = typeof d0 === 'function' ? d0(i, s) : d0, b = typeof d1 === 'function' ? d1(i, s) : d1;
    posAt(t, s, a, p); pos.push(p.x, y0, p.z);
    posAt(t, s, b, p); pos.push(p.x, y1, p.z);
    uv.push(0, v, 1, v);
    v += t.step / vPer;
    if (c < count) { const k = c * 2; idx.push(k, k + 2, k + 1, k + 1, k + 2, k + 3); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  // yukarı bakan yüzler için sırayı kontrol et
  g.computeVertexNormals();
  const ny = g.attributes.normal.array[1];
  if (opts.flat && ny < 0) { const ix = g.index.array; for (let k = 0; k < ix.length; k += 3) { const tmp = ix[k + 1]; ix[k + 1] = ix[k + 2]; ix[k + 2] = tmp; } g.computeVertexNormals(); }
  if (opts.flat) { const n = g.attributes.normal.array; for (let k = 0; k < n.length; k += 3) { n[k] = 0; n[k + 1] = 1; n[k + 2] = 0; } }
  return g;
}

// dikey duvar (bariyer) — iki yüzlü; malzeme grupları ile
function wallGeo(t, dFn, h, kindFn, vPer) {
  const pos = [], uv = [], idx = [];
  const p = {};
  let u = 0, prevKind = -1, groupStart = 0;
  const groups = [];
  for (let c = 0; c <= t.N; c++) {
    const i = c % t.N, s = i * t.step;
    posAt(t, s, dFn(i), p);
    pos.push(p.x, 0, p.z, p.x, h, p.z);
    uv.push(u, 0, u, 1);
    u += t.step / vPer;
    if (c < t.N) {
      const k = kindFn(i);
      if (k !== prevKind) { if (prevKind >= 0) groups.push([groupStart, idx.length - groupStart, prevKind]); groupStart = idx.length; prevKind = k; }
      const q = c * 2; idx.push(q, q + 1, q + 2, q + 1, q + 3, q + 2);
    }
  }
  groups.push([groupStart, idx.length - groupStart, prevKind]);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  for (const [st, cnt, m] of groups) g.addGroup(st, cnt, m);
  g.computeVertexNormals();
  return g;
}

function colored(geo, col) {
  const g = geo.index ? geo.toNonIndexed() : geo;
  const n = g.attributes.position.count, a = new Float32Array(n * 3), c = new THREE.Color(col);
  for (let i = 0; i < n; i++) { a[i * 3] = c.r; a[i * 3 + 1] = c.g; a[i * 3 + 2] = c.b; }
  g.setAttribute('color', new THREE.BufferAttribute(a, 3));
  if (g.attributes.uv) g.deleteAttribute('uv');
  return g;
}

// ---------------------------------------------------------------------------
// en yakın pist mesafesi alanı (ızgara üzerinde özellik dönüşümü)
function distField(t, margin) {
  let minx = Infinity, maxx = -Infinity, minz = Infinity, maxz = -Infinity;
  for (let i = 0; i < t.N; i++) { minx = Math.min(minx, t.CX[i]); maxx = Math.max(maxx, t.CX[i]); minz = Math.min(minz, t.CZ[i]); maxz = Math.max(maxz, t.CZ[i]); }
  const C = 10, ox = minx - margin, oz = minz - margin;
  const W = Math.ceil((maxx - minx + 2 * margin) / C), H = Math.ceil((maxz - minz + 2 * margin) / C);
  const near = new Int32Array(W * H).fill(-1);
  for (let i = 0; i < t.N; i++) {
    const cx = Math.floor((t.CX[i] - ox) / C), cz = Math.floor((t.CZ[i] - oz) / C);
    near[cz * W + cx] = i;
  }
  const d2 = (cell, i) => { const x = ox + ((cell % W) + 0.5) * C, z = oz + (Math.floor(cell / W) + 0.5) * C; const dx = x - t.CX[i], dz = z - t.CZ[i]; return dx * dx + dz * dz; };
  const relax = (cell, other) => {
    const j = near[other]; if (j < 0) return;
    const i = near[cell];
    if (i < 0 || d2(cell, j) < d2(cell, i)) near[cell] = j;
  };
  for (let pass = 0; pass < 2; pass++) {
    for (let z = 0; z < H; z++) for (let x = 0; x < W; x++) {
      const c = z * W + x;
      if (x > 0) relax(c, c - 1); if (z > 0) relax(c, c - W);
      if (x > 0 && z > 0) relax(c, c - W - 1); if (x < W - 1 && z > 0) relax(c, c - W + 1);
    }
    for (let z = H - 1; z >= 0; z--) for (let x = W - 1; x >= 0; x--) {
      const c = z * W + x;
      if (x < W - 1) relax(c, c + 1); if (z < H - 1) relax(c, c + W);
      if (x < W - 1 && z < H - 1) relax(c, c + W + 1); if (x > 0 && z < H - 1) relax(c, c + W - 1);
    }
  }
  return {
    minx, maxx, minz, maxz, ox, oz, W, H, C,
    at(x, z) {
      const cx = Math.floor((x - ox) / C), cz = Math.floor((z - oz) / C);
      if (cx < 0 || cz < 0 || cx >= W || cz >= H) return { d: 1e9, i: -1 };
      const i = near[cz * W + cx];
      return { d: Math.hypot(x - t.CX[i], z - t.CZ[i]), i };
    },
  };
}

function rng(seed) { let s = seed >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }

// ---------------------------------------------------------------------------
export function buildWorld(t, quality = 'orta') {
  const th = THEMES[t.def.theme] || THEMES.sehir;
  const root = new THREE.Group();
  const R = rng(t.id.length * 7919 + t.N);
  const qf = quality === 'dusuk' ? 0.45 : quality === 'yuksek' ? 1.25 : 0.8;
  const pit = t.pit, side = pit.side;

  // ışıklar
  const hemi = new THREE.HemisphereLight(th.hemiSky, th.hemiGround, 1.25);
  root.add(hemi);
  const sun = new THREE.DirectionalLight(th.sunColor, 2.6);
  const sd = new THREE.Vector3(...th.sun).normalize();
  sun.position.copy(sd).multiplyScalar(100);
  root.add(sun);

  // gökyüzü kubbesi
  const skyGeo = new THREE.SphereGeometry(4600, 32, 16);
  {
    const top = new THREE.Color(th.sky[0]), hor = new THREE.Color(th.sky[1]);
    const n = skyGeo.attributes.position.count, col = new Float32Array(n * 3), c = new THREE.Color();
    for (let i = 0; i < n; i++) {
      const y = skyGeo.attributes.position.getY(i) / 4600;
      c.copy(hor).lerp(top, Math.pow(Math.max(0, y), 0.55));
      if (y < 0) c.copy(hor);
      col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b;
    }
    skyGeo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  }
  const sky = new THREE.Mesh(skyGeo, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide, fog: false, depthWrite: false }));
  sky.renderOrder = -10;
  root.add(sky);
  const sunSprite = new THREE.Sprite(new THREE.SpriteMaterial({
    map: tex(128, 128, (x) => { const g = x.createRadialGradient(64, 64, 2, 64, 64, 64); g.addColorStop(0, 'rgba(255,255,245,1)'); g.addColorStop(0.18, 'rgba(255,250,230,0.95)'); g.addColorStop(0.35, 'rgba(255,240,200,0.25)'); g.addColorStop(1, 'rgba(255,240,200,0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128); }, false),
    fog: false, depthWrite: false, transparent: true,
  }));
  sunSprite.scale.setScalar(900); sunSprite.renderOrder = -9;
  root.add(sunSprite);

  const fog = new THREE.Fog(th.fog, 380, 3900);

  // zemin
  const df = distField(t, 700);
  const cx0 = (df.minx + df.maxx) / 2, cz0 = (df.minz + df.maxz) / 2;
  const span = Math.max(df.maxx - df.minx, df.maxz - df.minz);
  const gsize = span + 9000;
  const gtex = grassTex(th.grass, th.grass2);
  gtex.repeat.set(gsize / 55, gsize / 55);
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(gsize, gsize), new THREE.MeshLambertMaterial({ map: gtex, depthWrite: false }));
  ground.rotation.x = -Math.PI / 2; ground.position.set(cx0, 0, cz0);
  ground.renderOrder = -5;
  root.add(ground);

  // yol
  const vPer = t.L / Math.round(t.L / 9);
  const atex = asphaltTex();
  const roadMat = new THREE.MeshLambertMaterial({ map: atex });
  const road = new THREE.Mesh(ribbon(t, 0, t.N, -HALF_W, HALF_W, 0.02, 0.02, vPer, { flat: true }), roadMat);
  root.add(road);

  // kerbler (kırmızı/beyaz bloklar, hafif yükseltili)
  {
    const pos = [], col = [];
    const red = new THREE.Color('#d42a2a'), white = new THREE.Color('#f1f1f1'), p = {}, q = {};
    const block = 2;
    for (let i = 0; i < t.N; i++) {
      if (!t.kerb[i]) continue;
      const s = i * t.step, s2 = s + t.step;
      const c = Math.floor(s / (block * 2)) % 2 ? red : white;
      for (const sg of [-1, 1]) {
        const a0 = sg * HALF_W, a1 = sg * (HALF_W + 1.5);
        posAt(t, s, a0, p); const x0 = p.x, z0 = p.z; posAt(t, s, a1, p); const x1 = p.x, z1 = p.z;
        posAt(t, s2, a0, q); const x2 = q.x, z2 = q.z; posAt(t, s2, a1, q); const x3 = q.x, z3 = q.z;
        const yi = 0.035, yo = 0.09;
        const tri = sg > 0 ? [[x0, yi, z0], [x2, yi, z2], [x1, yo, z1], [x1, yo, z1], [x2, yi, z2], [x3, yo, z3]] : [[x0, yi, z0], [x1, yo, z1], [x2, yi, z2], [x1, yo, z1], [x3, yo, z3], [x2, yi, z2]];
        for (const v of tri) { pos.push(...v); col.push(c.r, c.g, c.b); }
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    g.computeVertexNormals();
    root.add(new THREE.Mesh(g, new THREE.MeshLambertMaterial({ vertexColors: true })));
  }

  // çakıl havuzları + pist kenarı asfalt bandı
  {
    const gm = new THREE.MeshLambertMaterial({ map: gravelTex(), depthWrite: false });
    gm.map.repeat.set(1, 1);
    const parts = [];
    for (const sg of [-1, 1]) {
      const arr = sg < 0 ? t.gravelL : t.gravelR, wall = sg < 0 ? t.wallL : t.wallR;
      let i = 0;
      while (i < t.N) {
        if (!arr[i]) { i++; continue; }
        let j = i; while (j < t.N && arr[j]) j++;
        const cnt = j - i;
        if (cnt > 4) parts.push(ribbon(t, i, cnt, sg * (HALF_W + 1.5), (k) => sg * Math.max(HALF_W + 2, Math.min(HALF_W + 13, wall[k] - 1.5)), 0.012, 0.012, 6, { flat: true }));
        i = j;
      }
    }
    if (parts.length) { const m = new THREE.Mesh(mergeGeometries(parts), gm); m.renderOrder = -3; root.add(m); }
    // asfalt kenar bandı (her yerde 2.5 m, koyu)
    const am = new THREE.MeshLambertMaterial({ color: '#56595e', depthWrite: false });
    const bands = [ribbon(t, 0, t.N, -HALF_W - 2.6, -HALF_W, 0.01, 0.01, 9, { flat: true }), ribbon(t, 0, t.N, HALF_W, HALF_W + 2.6, 0.01, 0.01, 9, { flat: true })];
    const bm = new THREE.Mesh(mergeGeometries(bands), am); bm.renderOrder = -4; root.add(bm);
  }

  // bariyerler (reklam panosu / lastik duvar)
  {
    const bt = boardTex(), tt = tyreWallTex();
    const mats = [new THREE.MeshLambertMaterial({ map: bt, side: THREE.DoubleSide }), new THREE.MeshLambertMaterial({ map: tt, side: THREE.DoubleSide })];
    const L = new THREE.Mesh(wallGeo(t, (i) => -t.wallL[i], 1.15, (i) => (t.gravelL[i] ? 1 : 0), 48), mats);
    const Rr = new THREE.Mesh(wallGeo(t, (i) => t.wallR[i], 1.15, (i) => (t.gravelR[i] ? 1 : 0), 48), mats);
    root.add(L, Rr);
    // çit direkleri yerine üstte ince tel çizgisi (görsel)
    const fm = new THREE.MeshBasicMaterial({ color: '#9aa2ab', transparent: true, opacity: 0.35, side: THREE.DoubleSide, depthWrite: false });
    const fL = new THREE.Mesh(wallGeo(t, (i) => -t.wallL[i] - 0.3, 3.4, () => 0, 4), fm);
    const fR = new THREE.Mesh(wallGeo(t, (i) => t.wallR[i] + 0.3, 3.4, () => 0, 4), fm);
    fL.renderOrder = fR.renderOrder = 2;
    root.add(fL, fR);
  }

  // start çizgisi + ızgara işaretleri
  {
    const ck = checkerTex(); ck.repeat.set(1, 1);
    const sm = new THREE.MeshLambertMaterial({ map: ck, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 });
    const p = {};
    const quad = (s0, s1, d0, d1, y = 0.03) => {
      const g = new THREE.BufferGeometry(), v = [];
      posAt(t, s0, d0, p); v.push(p.x, y, p.z); posAt(t, s0, d1, p); v.push(p.x, y, p.z);
      posAt(t, s1, d0, p); v.push(p.x, y, p.z); posAt(t, s1, d1, p); v.push(p.x, y, p.z);
      g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3));
      g.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 1, 0, 0, 1, 1, 1], 2));
      g.setIndex([0, 2, 1, 1, 2, 3]);
      g.computeVertexNormals();
      if (g.attributes.normal.array[1] < 0) { g.setIndex([0, 1, 2, 1, 3, 2]); }
      g.deleteAttribute('normal'); g.computeVertexNormals();
      return g;
    };
    const line = new THREE.Mesh(quad(-0.8, 0.8, -HALF_W, HALF_W), sm);
    ck.repeat.set(6, 1);
    root.add(line);
    const wm = new THREE.MeshLambertMaterial({ color: '#f2f2f2', polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 });
    const gl = [];
    for (let k = 0; k < 20; k++) {
      const g = gridSlot(t, k);
      const s = g.s + 3.2;
      gl.push(quad(s, s + 0.3, g.d - 1.6, g.d + 1.6));
      const o = g.d + Math.sign(g.d) * 1.6;
      gl.push(quad(s - 1.4, s + 0.3, o - 0.15 * Math.sign(g.d), o + 0.15 * Math.sign(g.d)));
    }
    root.add(new THREE.Mesh(mergeGeometries(gl.map((g) => { g.deleteAttribute('uv'); return g; })), wm));
  }

  // start ışıkları köprüsü (models/start.js)
  let setLights = () => {};
  {
    const p = {};
    posAt(t, 2, 0, p);
    const gy = buildGantry(HALF_W);
    gy.group.position.set(p.x, 0, p.z);
    gy.group.rotation.y = Math.atan2(p.tx, p.tz);
    root.add(gy.group);
    setLights = gy.setLights;
  }

  // pit yolu, pit duvarı, garajlar
  {
    const i0 = Math.floor(wrapS(t, pit.sIn) / t.step), cnt = Math.round(pit.span / t.step);
    const lane = ribbon(t, i0, cnt, (i, s) => pitLaneD(t, wrapS(t, s - pit.sIn)) - 4.2, (i, s) => pitLaneD(t, wrapS(t, s - pit.sIn)) + 4.2, 0.015, 0.015, vPer, { flat: true });
    const lm = new THREE.MeshLambertMaterial({ color: '#4d5056', depthWrite: false });
    const lmesh = new THREE.Mesh(lane, lm); lmesh.renderOrder = -2; root.add(lmesh);
    // çekirdek bölgede yol ile pit yolu arasını kapla
    const c0 = Math.floor(wrapS(t, pit.core0) / t.step), cc = Math.round((pit.span - 2 * pit.ramp) / t.step);
    const fill = ribbon(t, c0, cc, side > 0 ? HALF_W : -(HALF_W + 6), side > 0 ? HALF_W + 6 : -HALF_W, 0.014, 0.014, 9, { flat: true });
    const fm = new THREE.Mesh(fill, lm); fm.renderOrder = -2; root.add(fm);
    // pit duvarı (beton)
    const wd = Math.abs(pit.wallD);
    const pw = [];
    // pit duvarı: kutu dizisi
    const p = {};
    for (let c = 0; c < cc; c += 4) {
      const s = (c0 + c) * t.step;
      posAt(t, s + 4, side * wd, p);
      const b = new THREE.BoxGeometry(0.45, 1.05, 8.05); b.rotateY(Math.atan2(p.tx, p.tz)); b.translate(p.x, 0.525, p.z);
      pw.push(colored(b, (c / 4) % 2 ? '#e8e8e8' : '#cfd3d8'));
    }
    root.add(new THREE.Mesh(mergeGeometries(pw), new THREE.MeshLambertMaterial({ vertexColors: true })));
    // garajlar (models/pit.js): her takım kutusunun hizasında bir bölme
    const fd = HALF_W + 15.5;
    pit.boxS.forEach((s0, k) => {
      posAt(t, s0, side * fd, p);
      const g = buildGarage(TEAMS[k], 26.5);
      g.position.set(p.x, 0, p.z);
      const ox = -p.tz * side, oz = p.tx * side; // +Z → pistten dışarı
      g.rotation.y = Math.atan2(ox, oz);
      root.add(g);
    });
    // pit kutusu işaretleri
    const bx = [];
    pit.boxS.forEach((s, k) => {
      posAt(t, s, pit.laneD + side * 2.2, p);
      const b = new THREE.BoxGeometry(3.2, 0.02, 6.5); b.rotateY(Math.atan2(p.tx, p.tz)); b.translate(p.x, 0.03, p.z);
      bx.push(colored(b, TEAMS[k].c1));
    });
    const bm = new THREE.Mesh(mergeGeometries(bx), new THREE.MeshLambertMaterial({ vertexColors: true, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 }));
    root.add(bm);
  }

  // tribünler (models/tribun.js): ana düzlük karşısı + 1. viraj dışı
  {
    const os = -side;
    const p = {};
    const addStand = (sMid, len, sideSg) => {
      const wall = sideSg < 0 ? t.wallL : t.wallR;
      const i = Math.floor(wrapS(t, sMid) / t.step);
      posAt(t, sMid, sideSg * (wall[i] + 4), p);
      const grp = buildGrandstand(len);
      const ox = -p.tz * sideSg, oz = p.tx * sideSg; // sağ = (-tz, tx); +Z → dışarı
      grp.rotation.y = Math.atan2(ox, oz);
      grp.position.set(p.x, 0, p.z);
      root.add(grp);
    };
    const before = t.straight.before, after = t.straight.after;
    const sl = Math.min(150, (before + after) / 4);
    for (let k = -2; k <= 1; k++) {
      const sm = (k + 0.5) * (sl + 8);
      if (sm - sl / 2 > -before + 30 && sm + sl / 2 < after - 30) addStand(sm, sl, os);
    }
    let best = -1, bk = 0;
    for (let s = after - 60; s < after + 260; s += t.step) { const k = Math.abs(t.KS[Math.floor(wrapS(t, s) / t.step)]); if (k > bk) { bk = k; best = s; } }
    if (best > 0) {
      const ki = Math.floor(wrapS(t, best) / t.step);
      addStand(best, 90, t.KS[ki] > 0 ? -1 : 1);
    }
  }

  // ağaçlar ve tema nesneleri
  const props = [];
  const placeProps = (kind, count, minD, maxD, scaleMin, scaleMax, extraTest) => {
    const geo = propGeo(kind);
    const mat = new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true });
    const im = new THREE.InstancedMesh(geo, mat, count);
    const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), S = new THREE.Vector3(), P = new THREE.Vector3(), Y = new THREE.Vector3(0, 1, 0), col = new THREE.Color();
    let n = 0, tries = 0;
    while (n < count && tries < count * 40) {
      tries++;
      const x = df.minx - 650 + R() * (df.maxx - df.minx + 1300), z = df.minz - 650 + R() * (df.maxz - df.minz + 1300);
      const q = df.at(x, z);
      if (q.i < 0) continue;
      const wall = Math.max(t.wallL[q.i], t.wallR[q.i]);
      if (q.d < Math.max(minD, wall + 7) || q.d > maxD) continue;
      if (extraTest && !extraTest(x, z, q)) continue;
      // yoğunluk: piste yakın daha sık
      if (R() > 1.15 - q.d / maxD) continue;
      const sc = scaleMin + R() * (scaleMax - scaleMin);
      Q.setFromAxisAngle(Y, R() * Math.PI * 2);
      S.set(sc * (0.85 + R() * 0.3), sc, sc * (0.85 + R() * 0.3));
      P.set(x, 0, z);
      M.compose(P, Q, S);
      im.setMatrixAt(n, M);
      col.setHSL(0, 0, 0.82 + R() * 0.3);
      im.setColorAt(n, col);
      n++;
    }
    im.count = n;
    im.instanceMatrix.needsUpdate = true;
    if (im.instanceColor) im.instanceColor.needsUpdate = true;
    im.computeBoundingSphere();
    root.add(im);
    props.push(im);
  };
  // pit ve tribün bölgesini koru (ana düzlük çevresi)
  const p0 = {};
  posAt(t, 0, 0, p0);
  const notMain = (x, z, q) => {
    const s = q.i * t.step;
    const u = Math.min(s, t.L - s);
    return !(u < t.straight.before + 40 && q.d < 75);
  };
  let seaZ = Infinity;
  if (th.sea) seaZ = df.maxz + 170;
  const notSea = (x, z, q) => z < seaZ - 40 && notMain(x, z, q);
  for (const [kind, frac] of th.trees) placeProps(kind, Math.round(th.treeCount * frac * qf), 30, 520, kind === 'rock' ? 0.8 : 0.9, kind === 'rock' ? 2.6 : 1.5, notSea);
  if (th.chimneys) {
    const tri = KINDS.includes('chimneys') ? 0.35 : 0;
    placeProps('chimney', Math.round(th.chimneys * (1 - tri) * qf), 40, 700, 0.7, 1.8, notMain);
    if (tri) placeProps('chimneys', Math.round(th.chimneys * tri * qf), 60, 700, 0.7, 1.5, notMain);
  }

  // uzak tepeler / kayalıklar
  {
    const parts = [];
    const rad = span * 0.5 + 1500;
    const cnt = 46;
    for (let k = 0; k < cnt; k++) {
      const a = (k / cnt) * Math.PI * 2 + R() * 0.1;
      const r = rad + R() * 900;
      const h = th.cliffs ? 220 + R() * 360 : 120 + R() * 320;
      const w = 380 + R() * 520;
      const g = new THREE.ConeGeometry(w, h, 6 + ((R() * 3) | 0), 1);
      g.rotateY(R() * 3);
      g.translate(cx0 + Math.cos(a) * r, h / 2 - 10, cz0 + Math.sin(a) * r);
      if (th.sea && cz0 + Math.sin(a) * r > seaZ) continue;
      const c = new THREE.Color(th.hills).offsetHSL(0, 0, (R() - 0.5) * 0.08);
      parts.push(colored(g, c));
    }
    if (th.cliffs) {
      // piste daha yakın kanyon duvarları
      for (let k = 0; k < 30; k++) {
        const a = (k / 30) * Math.PI * 2;
        const r = span * 0.5 + 650 + R() * 300;
        const h = 90 + R() * 160, w = 160 + R() * 200;
        const g = new THREE.CylinderGeometry(w * 0.55, w, h, 7, 1);
        g.translate(cx0 + Math.cos(a) * r, h / 2, cz0 + Math.sin(a) * r);
        parts.push(colored(g, new THREE.Color('#b25d38').offsetHSL(0, 0, (R() - 0.5) * 0.1)));
      }
    }
    const hm = new THREE.Mesh(mergeGeometries(parts), new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true }));
    root.add(hm);
  }

  // şehir binaları ve köprü (models/sehir.js)
  if (th.city) {
    const nv = Math.max(1, SEHIR.BUILDING_VARIANTS || 1);
    const total = Math.round(220 * qf);
    const mat = new THREE.MeshLambertMaterial({ map: SEHIR.windowTexture(), vertexColors: true });
    const M = new THREE.Matrix4(), Qn = new THREE.Quaternion(), S3 = new THREE.Vector3(), P3 = new THREE.Vector3(), Y = new THREE.Vector3(0, 1, 0), col = new THREE.Color();
    const hints = SEHIR.BUILDING_HINTS;
    const wsum = hints ? hints.reduce((a, h) => a + (h.weight || 1), 0) : nv;
    for (let v = 0; v < nv; v++) {
      const hv = hints && hints[v];
      const cnt = Math.max(1, Math.round((total * (hv ? hv.weight || 1 : 1)) / wsum));
      const im = new THREE.InstancedMesh(SEHIR.buildingGeo(v), mat, cnt);
      let n = 0, tries = 0;
      while (n < cnt && tries < cnt * 60) {
        tries++;
        const ang = R() * Math.PI * 2, r = span * 0.45 + 300 + R() * 900;
        const x = cx0 + Math.cos(ang) * r, z = cz0 + Math.sin(ang) * r;
        if (df.at(x, z).d < 220) continue;
        const h = hv ? hv.h[0] + Math.pow(R(), 1.6) * (hv.h[1] - hv.h[0]) : 18 + Math.pow(R(), 2.2) * 140;
        const w = hv ? hv.w[0] + R() * (hv.w[1] - hv.w[0]) : 18 + R() * 30;
        Qn.setFromAxisAngle(Y, R() * Math.PI);
        S3.set(w, h, w * (0.7 + R() * 0.6)); P3.set(x, 0, z);
        M.compose(P3, Qn, S3); im.setMatrixAt(n, M);
        if (SEHIR.buildingTint) SEHIR.buildingTint(v, R(), col); else col.setHSL(0.58 + R() * 0.08, 0.08, 0.82 + R() * 0.18);
        im.setColorAt(n, col);
        n++;
      }
      im.count = n; im.instanceMatrix.needsUpdate = true; if (im.instanceColor) im.instanceColor.needsUpdate = true;
      im.computeBoundingSphere();
      root.add(im);
    }
    const br = SEHIR.buildBridge();
    br.position.set(cx0 + span * 0.2, 0, df.minz - 1700);
    br.rotation.y = 0.25;
    root.add(br);
    if (SEHIR.buildLandmark) {
      for (const [ax, az] of [[-0.35, -1500], [0.75, -1250]]) {
        const lm = SEHIR.buildLandmark();
        lm.position.set(cx0 + span * ax, 0, df.minz + az);
        lm.rotation.y = R() * 0.6 - 0.3;
        root.add(lm);
      }
    }
  }

  // deniz
  if (th.sea) {
    const sea = new THREE.Mesh(new THREE.PlaneGeometry(gsize, gsize / 2), new THREE.MeshLambertMaterial({ color: '#2f86b5', depthWrite: false }));
    sea.rotation.x = -Math.PI / 2; sea.position.set(cx0, 0.04, seaZ + gsize / 4);
    sea.renderOrder = -4;
    root.add(sea);
    const sand = new THREE.Mesh(new THREE.PlaneGeometry(gsize, 60), new THREE.MeshLambertMaterial({ color: '#e3d3a8', depthWrite: false }));
    sand.rotation.x = -Math.PI / 2; sand.position.set(cx0, 0.03, seaZ - 25);
    sand.renderOrder = -4.5;
    root.add(sand);
    // birkaç yelkenli
    const boat = new THREE.Group();
    for (let k = 0; k < 9; k++) {
      const hull = new THREE.Mesh(new THREE.BoxGeometry(3, 1.2, 10), new THREE.MeshLambertMaterial({ color: '#f4f4f4' }));
      const sail = new THREE.Mesh(new THREE.ConeGeometry(3, 12, 3), new THREE.MeshLambertMaterial({ color: '#fdfdfd' }));
      sail.position.y = 7; sail.scale.z = 0.15;
      const b = new THREE.Group(); b.add(hull, sail);
      b.position.set(df.minx + R() * (df.maxx - df.minx), 0.6, seaZ + 150 + R() * 900);
      b.rotation.y = R() * 3;
      boat.add(b);
    }
    root.add(boat);
  }

  return {
    root, theme: th, fog, sky, sunSprite, sunDir: sd, setLights,
    update(cam) {
      sky.position.copy(cam.position);
      sunSprite.position.copy(cam.position).addScaledVector(sd, 4200);
    },
    dispose() {
      root.traverse((o) => {
        if (o.geometry) o.geometry.dispose();
        if (o.material) (Array.isArray(o.material) ? o.material : [o.material]).forEach((m) => { if (m.map) m.map.dispose(); m.dispose(); });
      });
    },
  };
}

// ortam yansıması için küçük gökyüzü sahnesi
export function envScene(theme) {
  const s = new THREE.Scene();
  const g = new THREE.SphereGeometry(10, 32, 16);
  const top = new THREE.Color(theme.sky[0]), hor = new THREE.Color(theme.sky[1]), gr = new THREE.Color(theme.grass).multiplyScalar(0.6);
  const n = g.attributes.position.count, col = new Float32Array(n * 3), c = new THREE.Color();
  for (let i = 0; i < n; i++) {
    const y = g.attributes.position.getY(i) / 10;
    if (y >= 0) c.copy(hor).lerp(top, Math.pow(y, 0.6)); else c.copy(hor).lerp(gr, Math.min(1, -y * 4));
    col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b;
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  s.add(new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide })));
  const sun = new THREE.Mesh(new THREE.SphereGeometry(0.9, 12, 8), new THREE.MeshBasicMaterial({ color: new THREE.Color(4, 3.8, 3.4) }));
  sun.position.set(...theme.sun).normalize().multiplyScalar(8);
  s.add(sun);
  return s;
}
