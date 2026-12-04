// Viraj GP · pist çevresi: model dosyalarını (models/*.js) pistin çevresine yerleştirir, ışık ve gölgeyi kurar
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { HALF_W, pitLaneD, posAt, wrapS, gridSlot } from './track.js';
import { TEAMS } from './data.js';
import { ribbon, wallGeo } from './serit.js';
import { M, use, val } from './modeller.js';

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
function checkerTex() {
  const c = document.createElement('canvas'); c.width = 64; c.height = 16;
  const x = c.getContext('2d');
  for (let r = 0; r < 2; r++) for (let i = 0; i < 8; i++) { x.fillStyle = (i + r) % 2 ? '#111' : '#f2f2f2'; x.fillRect(i * 8, r * 8, 8, 8); }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8;
  t.magFilter = THREE.NearestFilter;
  return t;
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
// Modellere verilen ortak bilgi (models/arazi.js, models/kenar.js sözleşmeleri)
export function worldCtx(t, quality = 'orta') {
  const id = THEMES[t.def.theme] ? t.def.theme : 'sehir';
  const theme = THEMES[id];
  const seed = t.id.length * 7919 + t.N;
  const df = distField(t, 700);
  const cx = (df.minx + df.maxx) / 2, cz = (df.minz + df.maxz) / 2;
  const span = Math.max(df.maxx - df.minx, df.maxz - df.minz);
  const pit = t.pit, side = pit.side;
  // tribün yerleri: ana düzlüğün pit karşısı + 1. viraj dışı
  const stands = [];
  const before = t.straight.before, after = t.straight.after;
  const sl = Math.min(150, (before + after) / 4);
  for (let k = -2; k <= 1; k++) {
    const sm = (k + 0.5) * (sl + 8);
    if (sm - sl / 2 > -before + 30 && sm + sl / 2 < after - 30) stands.push({ s: sm, len: sl, sg: -side });
  }
  let best = -1, bk = 0;
  for (let s = after - 60; s < after + 260; s += t.step) { const k = Math.abs(t.KS[Math.floor(wrapS(t, s) / t.step)]); if (k > bk) { bk = k; best = s; } }
  if (best > 0) stands.push({ s: best, len: 90, sg: t.KS[Math.floor(wrapS(t, best) / t.step)] > 0 ? -1 : 1 });
  const near = (s, a, r) => { const u = wrapS(t, s - a); return Math.min(u, t.L - u) <= r; };
  const busy = (s, sg) => {
    if (near(s, 2, 14)) return true;                                   // start köprüsü
    if (sg === side && wrapS(t, s - pit.sIn + 25) < pit.span + 50) return true; // pit yolu ve garajlar
    for (const st of stands) if (st.sg === sg && near(s, st.s, st.len / 2 + 12)) return true;
    return false;
  };
  return {
    t, theme, id, quality, seed, rng: rng(seed), df, cx, cz, span,
    bounds: { minx: df.minx, maxx: df.maxx, minz: df.minz, maxz: df.maxz },
    distAt: (x, z) => df.at(x, z).d,
    seaZ: theme.sea ? df.maxz + 170 : Infinity,
    fogNear: 380, fogFar: 3900, groundSize: span + 9000,
    posAt, HALF_W, ribbon, wallGeo, busy, stands,
  };
}

// ---------------------------------------------------------------------------
export function buildWorld(t, quality = 'orta') {
  const ctx = worldCtx(t, quality);
  const th = ctx.theme, df = ctx.df, cx0 = ctx.cx, cz0 = ctx.cz, span = ctx.span, gsize = ctx.groundSize, seaZ = ctx.seaZ;
  const R = ctx.rng;
  const root = new THREE.Group();
  const qf = quality === 'dusuk' ? 0.45 : quality === 'yuksek' ? 1.25 : 0.8;
  const pit = t.pit, side = pit.side;
  const shadows = quality !== 'dusuk';
  // gölge veren/alan nesneler
  const caster = (o) => { o.traverse((m) => { if (m.isMesh && !m.userData.noShadow) { m.castShadow = true; m.receiveShadow = true; } }); return o; };
  // yüzey malzemesi (models/zemin.js); katmanlar derinlik yazmaz, sıra renderOrder ile
  const surf = (name) => {
    const m = use('zemin', name);
    m.depthWrite = false;
    return m;
  };

  // ışıklar
  const hemi = new THREE.HemisphereLight(th.hemiSky, th.hemiGround, 1.25);
  root.add(hemi);
  const sun = new THREE.DirectionalLight(th.sunColor, 2.6);
  const sd = new THREE.Vector3(...th.sun).normalize();
  sun.position.copy(sd).multiplyScalar(100);
  root.add(sun, sun.target);
  const SH = quality === 'yuksek' ? 75 : 55; // gölge alanının yarı kenarı (m)
  if (shadows) {
    sun.castShadow = true;
    const ms = quality === 'yuksek' ? 2048 : 1024;
    sun.shadow.mapSize.set(ms, ms);
    const c = sun.shadow.camera;
    c.left = -SH; c.right = SH; c.top = SH; c.bottom = -SH; c.near = 1; c.far = 900;
    c.updateProjectionMatrix();
    sun.shadow.bias = -0.0005; sun.shadow.normalBias = 0.06;
  }

  // gökyüzü (models/gokyuzu.js)
  const sky = use('gokyuzu', 'buildSky', [th, { quality, id: ctx.id }]);
  root.add(sky.object);
  const fog = new THREE.Fog(th.fog, ctx.fogNear, ctx.fogFar);

  // zemin (models/zemin.js)
  const gmat = use('zemin', 'groundMaterial', [th, gsize]);
  gmat.depthWrite = false;
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(gsize, gsize), gmat);
  ground.rotation.x = -Math.PI / 2; ground.position.set(cx0, 0, cz0);
  ground.renderOrder = -5; ground.receiveShadow = true;
  root.add(ground);

  // yol
  const vPer = t.L / Math.round(t.L / 9);
  const roadMat = use('zemin', 'roadMaterial');
  const road = new THREE.Mesh(ribbon(t, 0, t.N, -HALF_W, HALF_W, 0.02, 0.02, vPer, { flat: true }), roadMat);
  road.receiveShadow = true;
  root.add(road);

  // çakıl havuzları + pist kenarı asfalt bandı
  {
    const gm = surf('gravelMaterial');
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
    if (parts.length) { const m = new THREE.Mesh(mergeGeometries(parts), gm); m.renderOrder = -3; m.receiveShadow = true; root.add(m); }
    const am = surf('runoffMaterial');
    const bands = [ribbon(t, 0, t.N, -HALF_W - 2.6, -HALF_W, 0.01, 0.01, 9, { flat: true }), ribbon(t, 0, t.N, HALF_W, HALF_W + 2.6, 0.01, 0.01, 9, { flat: true })];
    const bm = new THREE.Mesh(mergeGeometries(bands), am); bm.renderOrder = -4; bm.receiveShadow = true; root.add(bm);
  }

  // kerbler, bariyerler, çit, pist kenarı detayları (models/kenar.js)
  {
    const g = use('kenar', 'buildTrackside', [{ ...ctx, rng: rng(ctx.seed + 202) }]);
    root.add(caster(g));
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
    const gy = use('start', 'buildGantry', [HALF_W]);
    gy.group.position.set(p.x, 0, p.z);
    gy.group.rotation.y = Math.atan2(p.tx, p.tz);
    root.add(caster(gy.group));
    setLights = gy.setLights;
  }

  // pit yolu, pit duvarı, garajlar
  {
    const i0 = Math.floor(wrapS(t, pit.sIn) / t.step), cnt = Math.round(pit.span / t.step);
    const lane = ribbon(t, i0, cnt, (i, s) => pitLaneD(t, wrapS(t, s - pit.sIn)) - 4.2, (i, s) => pitLaneD(t, wrapS(t, s - pit.sIn)) + 4.2, 0.015, 0.015, vPer, { flat: true });
    const lm = surf('pitLaneMaterial');
    const lmesh = new THREE.Mesh(lane, lm); lmesh.renderOrder = -2; lmesh.receiveShadow = true; root.add(lmesh);
    // çekirdek bölgede yol ile pit yolu arasını kapla
    const c0 = Math.floor(wrapS(t, pit.core0) / t.step), cc = Math.round((pit.span - 2 * pit.ramp) / t.step);
    const fill = ribbon(t, c0, cc, side > 0 ? HALF_W : -(HALF_W + 6), side > 0 ? HALF_W + 6 : -HALF_W, 0.014, 0.014, 9, { flat: true });
    const fm = new THREE.Mesh(fill, lm); fm.renderOrder = -2; fm.receiveShadow = true; root.add(fm);
    // garaj önü beton alan (pit yolu ile garajlar arası)
    const ld = Math.abs(pit.laneD) + 4.2, ad = HALF_W + 15.5 + 0.5;
    const apron = ribbon(t, c0, cc, side > 0 ? ld : -ad, side > 0 ? ad : -ld, 0.016, 0.016, 9, { flat: true });
    const am = new THREE.Mesh(apron, lm); am.renderOrder = -2; am.receiveShadow = true; root.add(am);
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
    root.add(caster(new THREE.Mesh(mergeGeometries(pw), new THREE.MeshLambertMaterial({ vertexColors: true }))));
    // garajlar (models/pit.js): her takım kutusunun hizasında bir bölme
    const fd = HALF_W + 15.5;
    pit.boxS.forEach((s0, k) => {
      posAt(t, s0, side * fd, p);
      const g = use('pit', 'buildGarage', [TEAMS[k], 26.5]);
      g.position.set(p.x, 0, p.z);
      const ox = -p.tz * side, oz = p.tx * side; // +Z → pistten dışarı
      g.rotation.y = Math.atan2(ox, oz);
      root.add(caster(g));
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

  // tribünler (models/tribun.js)
  {
    const p = {};
    for (const st of ctx.stands) {
      const wall = st.sg < 0 ? t.wallL : t.wallR;
      const i = Math.floor(wrapS(t, st.s) / t.step);
      posAt(t, st.s, st.sg * (wall[i] + 4), p);
      const grp = use('tribun', 'buildGrandstand', [st.len]);
      const ox = -p.tz * st.sg, oz = p.tx * st.sg; // sağ = (-tz, tx); +Z → dışarı
      grp.rotation.y = Math.atan2(ox, oz);
      grp.position.set(p.x, 0, p.z);
      root.add(caster(grp));
    }
  }

  // uzak arazi, sahilde deniz (models/arazi.js); heightAt varsa ağaçlar/binalar yamaca oturur
  const terrain = use('arazi', 'buildTerrain', [{ ...ctx, rng: rng(ctx.seed + 101) }]);
  root.add(terrain);
  const hf = terrain.userData && terrain.userData.heightAt;
  const hAt = (x, z) => { if (!hf) return 0; const y = hf(x, z); return Number.isFinite(y) ? y : 0; };

  // ağaçlar ve tema nesneleri: 800 m'lik parçalara bölünür (görüş ve gölge için ayrı ayrı elenir)
  const CH = 800;
  const placeProps = (kind, count, minD, maxD, scaleMin, scaleMax, extraTest) => {
    const geo = use('doga', 'propGeo', [kind]);
    const mat = new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true });
    const chunks = new Map();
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
      if (R() > 1.15 - q.d / maxD) continue; // piste yakın daha sık
      const sc = scaleMin + R() * (scaleMax - scaleMin);
      Q.setFromAxisAngle(Y, R() * Math.PI * 2);
      S.set(sc * (0.85 + R() * 0.3), sc, sc * (0.85 + R() * 0.3));
      // yamaçta: gövde toprağa gömülsün diye en alçak köşeye göre
      const r = 2.5 * sc, y = Math.min(hAt(x, z), hAt(x + r, z), hAt(x - r, z), hAt(x, z + r), hAt(x, z - r));
      P.set(x, y - 0.15 * (y > 0.5), z);
      M.compose(P, Q, S);
      col.setHSL(0, 0, 0.82 + R() * 0.3);
      const key = Math.floor(x / CH) + ':' + Math.floor(z / CH);
      if (!chunks.has(key)) chunks.set(key, []);
      chunks.get(key).push([M.clone(), col.clone()]);
      n++;
    }
    for (const list of chunks.values()) {
      const im = new THREE.InstancedMesh(geo, mat, list.length);
      list.forEach(([m, c], k) => { im.setMatrixAt(k, m); im.setColorAt(k, c); });
      im.instanceMatrix.needsUpdate = true;
      if (im.instanceColor) im.instanceColor.needsUpdate = true;
      im.computeBoundingSphere();
      im.castShadow = shadows; im.receiveShadow = false;
      root.add(im);
    }
  };
  // pit ve tribün bölgesini koru (ana düzlük çevresi)
  const notMain = (x, z, q) => {
    const s = q.i * t.step;
    const u = Math.min(s, t.L - s);
    return !(u < t.straight.before + 40 && q.d < 75);
  };
  const notSea = (x, z, q) => z < seaZ - 40 && notMain(x, z, q);
  for (const [kind, frac] of th.trees) placeProps(kind, Math.round(th.treeCount * frac * qf), 30, 520, kind === 'rock' ? 0.8 : 0.9, kind === 'rock' ? 2.6 : 1.5, notSea);
  if (th.chimneys) {
    const tri = val('doga', 'KINDS', []).includes('chimneys') ? 0.35 : 0;
    placeProps('chimney', Math.round(th.chimneys * (1 - tri) * qf), 40, 700, 0.7, 1.8, notMain);
    if (tri) placeProps('chimneys', Math.round(th.chimneys * tri * qf), 60, 700, 0.7, 1.5, notMain);
  }

  // şehir binaları ve köprü (models/sehir.js)
  const SEHIR = M.sehir;
  if (th.city && SEHIR) try {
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
        const dw = w * 0.5, by = Math.min(hAt(x, z), hAt(x + dw, z + dw), hAt(x - dw, z - dw), hAt(x + dw, z - dw), hAt(x - dw, z + dw));
        S3.set(w, h, w * (0.7 + R() * 0.6)); P3.set(x, by - (by > 0.5 ? 2 : 0), z);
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
    br.position.y = hAt(br.position.x, br.position.z);
    br.rotation.y = 0.25;
    root.add(br);
    if (SEHIR.buildLandmark) {
      for (const [ax, az] of [[-0.35, -1500], [0.75, -1250]]) {
        const lm = SEHIR.buildLandmark();
        lm.position.set(cx0 + span * ax, 0, df.minz + az);
        lm.position.y = hAt(lm.position.x, lm.position.z);
        lm.rotation.y = R() * 0.6 - 0.3;
        root.add(lm);
      }
    }
  } catch (e) { console.error('model "sehir" hata verdi:', e); }

  // gölge alanı kameranın baktığı yeri izler (doku pikseline oturtulur, kenarlar titremesin)
  const fwd = new THREE.Vector3(), ctr = new THREE.Vector3();
  const texel = (2 * SH) / (quality === 'yuksek' ? 2048 : 1024);
  const ux = new THREE.Vector3(), uy = new THREE.Vector3();
  {
    // ışık uzayı eksenleri
    const up = Math.abs(sd.y) > 0.99 ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 1, 0);
    ux.crossVectors(up, sd).normalize(); uy.crossVectors(sd, ux).normalize();
  }
  return {
    root, theme: th, fog, sky: sky.object, sunDir: sd, sun, setLights, ctx,
    update(cam, time = 0) {
      sky.update(cam, time);
      if (!shadows) return;
      cam.getWorldDirection(fwd); fwd.y = 0;
      if (fwd.lengthSq() < 1e-6) fwd.set(0, 0, 1);
      fwd.normalize();
      ctr.copy(cam.position).addScaledVector(fwd, SH * 0.55); ctr.y = 0;
      // ışık uzayında piksele yuvarla
      const a = Math.round(ctr.dot(ux) / texel) * texel - ctr.dot(ux), b = Math.round(ctr.dot(uy) / texel) * texel - ctr.dot(uy);
      ctr.addScaledVector(ux, a).addScaledVector(uy, b);
      sun.target.position.copy(ctr);
      sun.position.copy(ctr).addScaledVector(sd, 400);
      sun.target.updateMatrixWorld();
    },
    dispose() {
      root.traverse((o) => {
        if (o.geometry) o.geometry.dispose();
        if (o.material) (Array.isArray(o.material) ? o.material : [o.material]).forEach((m) => { for (const k of ['map', 'normalMap', 'bumpMap', 'roughnessMap', 'alphaMap', 'emissiveMap']) if (m[k]) m[k].dispose(); m.dispose(); });
      });
      if (sun.shadow && sun.shadow.map) sun.shadow.map.dispose();
    },
  };
}

// ortam yansıması için küçük gökyüzü sahnesi (models/gokyuzu.js)
export function envScene(theme) {
  return use('gokyuzu', 'envScene', [theme]);
}
