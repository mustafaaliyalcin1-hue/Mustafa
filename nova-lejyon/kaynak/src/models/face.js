// src/models/face.js — procedural animated face for humanoid rigs (owner: face; CONTRACT_V2 §7).
// export function buildFace(rig, spec) → faceRig (also sets rig.faceRig and pushes faceRig.update into rig.updaters).
//
// Human faces: sclera caps, iris (color from spec.colors.eye, else derived from spec.colors.glow) with a dark limbal ring,
// pupils (beast: slit), catch-lights, upper/lower eyelids that blink (random 2-6 s, sometimes twice) and follow the gaze,
// lash lines, two-segment brows and a morph-target mouth (lips + dark cavity + teeth) with one target per expression.
// Cosmic / robot bodies: lidless glowing eyes whose shape (squash, tilt, offset) carries the expression; blinks are shutters.
// Expressions blend smoothly: neutral, angry, shout, smile, hurt, focus, surprised, smirk (+ talk() mouth flaps).
// v3 (gfx-face): readability at gameplay/menu distance without extra draw calls on low/medium — baked vertex colours give a
// dark upper lash line + lid crease, sclera corner occlusion, a bright-centre iris with a limbal ring and a dark mouth line
// with upper/lower lip shading; brows are darker than the hair (blond → golden brown) and tapered; humans rest with relaxed
// lids. High/ultra add one painted shading layer (eye sockets, nose, mouth corners, under-lip, cheek blush). Glow eyes
// (cosmic / robot / eyes_glow) use toned-down emissive (GLOW) so bloom no longer turns them into white-hot blobs; cosmic eyes
// are dark almonds with a glowing iris (contrast on a glowing body); robots dim humanoid's visor bar so two eye cores read.
// Beasts get saturated amber (non-bloom) slit-pupil eyes.
//
// Everything lives under rig.face, so a helmet/mask that hides rig.face (parts.js hideFace) hides the face too, and update()
// then only advances its timers. Geometries are shared (materials.geo cache, flagged userData.shared); per-frame code is
// allocation-free. Quality (rig.quality / globalThis.__NL_QUALITY): low = upper lids only, no pupils/teeth/lashes, coarse
// meshes; medium = no lashes/catch-lights/shading layer; high = everything (≤ ~1.45k triangles, 22 draw calls).
//
// Robot note: humanoid keeps its visor (rig.faceBasic) for robots (model-core test "robot keeps its visor"), so for robot
// bodies rig.faceRig is attached on the next microtask (after humanoid's synchronous check). buildFace still returns it.
import * as THREE from 'three';
import { mat, glowMat, colorOf, shade, geo, resolveQuality } from './materials.js';

export const EXPRESSIONS = ['neutral', 'angry', 'shout', 'smile', 'hurt', 'focus', 'surprised', 'smirk'];
const EXI = Object.fromEntries(EXPRESSIONS.map((n, i) => [n, i]));
const ALIASES = { happy: 'smile', joy: 'smile', sad: 'hurt', pain: 'hurt', rage: 'angry', mad: 'angry', yell: 'shout', roar: 'shout',
  shock: 'surprised', surprise: 'surprised', calm: 'neutral', idle: 'neutral', determined: 'focus', aim: 'focus', cocky: 'smirk' };

// Per-expression parameters.
// b: brows [raise, inner, outer, squeeze, asym(+x side extra raise)], l: lids [upper closure, lower raise], p: pupil scale,
// g: glow eyes [scaleY, tilt (+ = inner corners down), dy], ga: extra squash of the -x glow eye (smirk wink-ish).
const EXP = {
  neutral: { b: [0, 0, 0, 0, 0], l: [0, 0], p: 1, g: [1, 0, 0], ga: 0 },
  angry: { b: [-0.3, -0.75, 0.3, 0.5, 0], l: [0.28, 0.22], p: 0.9, g: [0.62, 0.42, -0.05], ga: 0 },
  shout: { b: [0.12, -0.5, 0.35, 0.35, 0], l: [0.04, 0.18], p: 0.95, g: [0.88, 0.3, 0.02], ga: 0 },
  smile: { b: [0.18, 0.12, 0, 0, 0], l: [0.12, 0.45], p: 1, g: [0.5, -0.1, 0.05], ga: 0 },
  hurt: { b: [0.15, 0.8, -0.35, 0.4, 0], l: [0.4, 0.3], p: 0.85, g: [0.66, -0.4, -0.04], ga: 0 },
  focus: { b: [-0.22, -0.38, 0.05, 0.35, 0], l: [0.33, 0.28], p: 0.72, g: [0.55, 0.18, 0], ga: 0 },
  surprised: { b: [0.95, 0.25, 0.15, 0, 0], l: [-0.34, -0.14], p: 0.68, g: [1.3, 0, 0.06], ga: 0 },
  smirk: { b: [0.04, 0, 0, 0, 0.45], l: [0.18, 0.2], p: 1, g: [0.82, 0.05, 0], ga: 0.4 },
};
const EXP_LIST = EXPRESSIONS.map(n => EXP[n]);

// Mouth shapes (morph targets). w width, open (jaw), smile (corner lift, − = frown), asym (+x corner up), up (whole mouth),
// round (O shape), press (thin lips), snarl (upper lip lifts, bares teeth), pout (lips forward).
const MOUTH = {
  neutral: { w: 1, open: 0, smile: 0.04 },
  angry: { w: 0.92, open: 0.24, smile: -0.5, snarl: 0.7 },
  shout: { w: 0.86, open: 1, smile: -0.18, round: 0.25, snarl: 0.35 },
  smile: { w: 1.13, open: 0.12, smile: 0.8, up: 0.12, snarl: 0.15 },
  hurt: { w: 0.96, open: 0.38, smile: -0.55, asym: 0.2, snarl: 0.45 },
  focus: { w: 0.86, open: 0, smile: -0.14, press: 1 },
  surprised: { w: 0.68, open: 0.82, round: 1, pout: 0.5 },
  smirk: { w: 1.0, open: 0.02, smile: 0.06, asym: 0.65 },
  talk: { w: 0.95, open: 0.5, smile: 0.02, round: 0.3 },
};
const MORPHS = [...EXPRESSIONS.slice(1), 'talk']; // morph target order (neutral = base geometry)

const TAU = Math.PI * 2;
// Emissive intensities of glowing eyes. HDR bloom (render.js) starts around ~1.5 luminance: the outer shell stays a saturated
// coloured glow just above it, only the small core blooms. (Was 2.2 / 2.8-3.2 / 1.9: white-hot blobs that washed faces out.)
export const GLOW = { outer: 1.05, core: 1.45, coreCosmic: 1.75, coreRobot: 1.7, iris: 1.15, visor: 0.7 };
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const fin = (v, d) => (Number.isFinite(v) ? v : d);
const f3 = (v) => (Math.round(v * 1000) / 1000).toFixed(3);
const damp = (rate, dt) => 1 - Math.exp(-rate * dt);
const LID_A = 1.35; // half angle (rad) of the front-facing lid shells
const UP = new THREE.Vector3(0, 1, 0);
const _v = new THREE.Vector3(), _d = new THREE.Vector3(), _q = new THREE.Quaternion();
const _ray = new THREE.Raycaster();

// ---------------------------------------------------------------- shared geometries (unit size, eye/brow space)
/** Front cap of a sphere around +Z (polar half-angle `ang`). */
const capGeo = (w, h, ang, tag = '') => geo(`face:cap:${w}x${h}:${f3(ang)}${tag}`, () => {
  const g = new THREE.SphereGeometry(1, w, h, 0, TAU, 0, ang); g.rotateX(Math.PI / 2); return g;
});
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
/** Iris cap (stylized: a little larger than anatomical) with a bright inner ring, darker mid band and a dark limbal ring,
 *  all in vertex colors (material clones set vertexColors). */
const irisGeo = (w, h) => geo(`face:iris2:${w}x${h}`, () => {
  const ang = 0.585, g = new THREE.SphereGeometry(1, w, h, 0, TAU, 0, ang); g.rotateX(Math.PI / 2);
  const p = g.attributes.position, c = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) {
    const t = Math.acos(clamp(p.getZ(i), -1, 1)) / ang; // 0 at the pupil, 1 at the rim
    const k = 1.12 - 0.3 * smooth(0.2, 0.7, t) - 0.62 * smooth(0.72, 1, t);
    c[i * 3] = c[i * 3 + 1] = c[i * 3 + 2] = clamp(k, 0.22, 1.15);
  }
  g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3));
  return g;
});
/** Sclera cap with baked occlusion: darker toward the corners and under the upper lid (reads as an eye shape, not a ball). */
const scleraGeo = (w, h) => geo(`face:sclera:${w}x${h}`, () => {
  const ang = Math.PI * 0.62, g = new THREE.SphereGeometry(1, w, h, 0, TAU, 0, ang); g.rotateX(Math.PI / 2);
  const p = g.attributes.position, c = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) {
    const th = Math.acos(clamp(p.getZ(i), -1, 1));
    const k = (1 - 0.4 * smooth(0.3, 1.15, th)) * (1 - 0.2 * smooth(0.05, 0.75, p.getY(i)));
    c[i * 3] = k; c[i * 3 + 1] = k * 0.985; c[i * 3 + 2] = k * 0.97;
  }
  g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3));
  return g;
});
/** Eyelid shell: upper (theta 0..π/2) or lower (π/2..0.95π) part of a sphere, front-facing ±LID_A. Rows are spaced so the
 *  last band before the rim is thin; vertex colors darken that band (upper: lash line, lower: soft lower lash line) and the
 *  upper lid's crease, so the eye outline reads at gameplay distance at every quality without extra meshes. */
const lidGeo = (w, h, upper) => geo(`face:lid2:${upper ? 'u' : 'l'}:${w}x${h}`, () => {
  const rimBand = 0.3;
  const th = [];
  if (upper) { for (let j = 0; j < h; j++) th.push((Math.PI / 2 - rimBand) * j / (h - 1)); th.push(Math.PI / 2); }
  else { th.push(Math.PI / 2); for (let j = 0; j < h; j++) th.push(Math.PI / 2 + rimBand * 0.7 + (Math.PI * 0.45 - rimBand * 0.7) * j / (h - 1)); }
  const phi0 = Math.PI / 2 - LID_A, dphi = LID_A * 2;
  const pos = [], col = [], uv = [], idx = [];
  for (let j = 0; j < th.length; j++) {
    const st = Math.sin(th[j]), ct = Math.cos(th[j]);
    const rim = upper ? j === th.length - 1 : j === 0;
    for (let i = 0; i <= w; i++) {
      const ph = phi0 + dphi * i / w, u = i / w;
      pos.push(-Math.cos(ph) * st, ct, Math.sin(ph) * st); uv.push(u, 1 - j / (th.length - 1));
      const edge = Math.abs(u - 0.5) * 2; // 0 middle .. 1 corners
      let k;
      if (upper) k = rim ? 0.06 + 0.1 * edge * edge : (j === th.length - 2 ? 0.82 : 1 - 0.12 * smooth(0.3, 1.1, th[j]));
      else k = rim ? 0.55 + 0.25 * edge : 1;
      col.push(k, k * 0.95, k * 0.92);
    }
  }
  for (let j = 0; j < th.length - 1; j++) for (let i = 0; i < w; i++) {
    const a = j * (w + 1) + i, b = a + w + 1;
    if (!(upper && j === 0)) idx.push(a, b, a + 1); // upper row 0 is the pole: that triangle is degenerate
    idx.push(b, b + 1, a + 1);
  }
  const g = new THREE.BufferGeometry();
  g.setIndex(idx);
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(pos.slice(), 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.computeBoundingSphere();
  return g;
});
/** Lash line along the front edge (equator) of the upper lid. */
const lashGeo = () => geo('face:lash', () => {
  const g = new THREE.TorusGeometry(1.06, 0.045, 3, 12, LID_A * 2 * 0.86);
  g.rotateZ(Math.PI / 2 - LID_A * 0.86); g.rotateX(Math.PI / 2); return g;
});
const sphGeo = (w, h) => geo(`face:sph:${w}x${h}`, () => new THREE.SphereGeometry(1, w, h));
const discGeo = (n) => geo(`face:disc:${n}`, () => new THREE.CircleGeometry(1, n));

// ---------------------------------------------------------------- head surface height field (head-bone space)
const FIELDS = new Map();
/** z of the sculpted head surface at (x, y), sampled by rays along −Z (cached per body/quality). */
function headField(rig, hr, hc, yLo, yHi) {
  const key = `${rig.body}:${rig.quality}:${f3(hr)}:${f3(yLo)}:${f3(yHi)}`;
  let F = FIELDS.get(key);
  if (F) return F;
  const NX = 17, NY = 16, x0 = -0.78 * hr, x1 = 0.78 * hr;
  const z = new Float32Array(NX * NY);
  const head = rig.bones.head;
  const meshes = head.children.filter(o => o.isMesh && o.visible !== false);
  // skinned bodies: the head surface lives in one skinned mesh → ray the rest-frame head triangles (rig.bodyProbe) instead
  try {
    const pr = !meshes.length && typeof rig.bodyProbe === 'function' ? rig.bodyProbe('head') : null;
    if (pr) { rig.root.updateMatrixWorld(true); for (const m of pr) { m.matrixAutoUpdate = false; m.matrixWorld.copy(head.matrixWorld); meshes.push(m); } }
  } catch (e) { /* analytic fallback */ }
  const sphereZ = (x, y) => Math.sqrt(Math.max(0, (0.97 * hr) ** 2 - x * x - (y - hc) ** 2));
  let hits = 0;
  try { rig.root.updateMatrixWorld(true); } catch (e) { /* ignore */ }
  for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) {
    const x = x0 + (x1 - x0) * i / (NX - 1), y = yLo + (yHi - yLo) * j / (NY - 1);
    let zz = sphereZ(x, y);
    if (meshes.length) {
      try {
        _v.set(x, y, hc + hr * 3); head.localToWorld(_v);
        _d.set(0, 0, -1).transformDirection(head.matrixWorld);
        _ray.set(_v, _d); _ray.far = Infinity;
        const hit = _ray.intersectObjects(meshes, false)[0];
        if (hit) { head.worldToLocal(_v.copy(hit.point)); if (Number.isFinite(_v.z)) { zz = _v.z; hits++; } }
      } catch (e) { /* analytic fallback */ }
    }
    z[j * NX + i] = zz;
  }
  F = { NX, NY, x0, x1, y0: yLo, y1: yHi, z, hits };
  F.at = (x, y) => {
    const fx = clamp((x - F.x0) / (F.x1 - F.x0), 0, 1) * (NX - 1), fy = clamp((y - F.y0) / (F.y1 - F.y0), 0, 1) * (NY - 1);
    const i = Math.min(NX - 2, Math.floor(fx)), j = Math.min(NY - 2, Math.floor(fy)), u = fx - i, v = fy - j;
    const a = z[j * NX + i], b = z[j * NX + i + 1], c = z[(j + 1) * NX + i], d = z[(j + 1) * NX + i + 1];
    return (a * (1 - u) + b * u) * (1 - v) + (c * (1 - u) + d * u) * v;
  };
  if (meshes.length) FIELDS.set(key, F); // don't cache an analytic-only field (head mesh missing)
  return F;
}

// ---------------------------------------------------------------- mouth geometry (lips / cavity / teeth with morph targets)
/** Vertex positions of one mouth shape. Layout: lips rows UO,UM,UI,LI,LM,LO (low: UO,UI,LI,LO); cavity 3 rows; teeth 2×2 rows. */
function mouthShape(S, L, F) {
  const { N, hr, my, mw, mid, teeth } = L;
  const w = S.w ?? 1, open = S.open || 0, smile = S.smile || 0, asym = S.asym || 0, up = S.up || 0, round = S.round || 0,
    press = S.press || 0, snarl = S.snarl || 0, pout = S.pout || 0;
  const lips = [], cav = [], tth = [];
  const rowsL = mid ? 6 : 4;
  for (let r = 0; r < rowsL; r++) lips.push(new Float32Array((N + 1) * 3));
  for (let r = 0; r < 3; r++) cav.push(new Float32Array((N + 1) * 3));
  if (teeth) for (let r = 0; r < 4; r++) tth.push(new Float32Array((N + 1) * 3));
  const put = (arr, i, x, y, off) => { arr[i * 3] = x; arr[i * 3 + 1] = y; arr[i * 3 + 2] = F.at(x, y) + off; };
  for (let i = 0; i <= N; i++) {
    const u = -1 + 2 * i / N, u2 = u * u;
    const x = u * mw * w;
    const yc = my + hr * (0.03 * up + 0.075 * smile * u2 + 0.075 * asym * Math.max(0, u) ** 2 - 0.02 * asym * Math.max(0, -u) ** 2);
    const H = open * hr * 0.12 * Math.pow(Math.max(0, 1 - u2), 0.85 - 0.45 * round);
    const ui = yc + H * 0.3 + snarl * hr * 0.03 * Math.max(0, 1 - u2 * 1.4), li = yc - H * 0.7;
    const thin = 1 - 0.45 * press;
    const tU = hr * 0.056 * (1 - 0.55 * u2) * thin, tL = hr * 0.064 * (1 - 0.5 * u2) * thin;
    const bow = hr * 0.009 * Math.exp(-((u / 0.16) ** 2)); // cupid's bow dip
    const bulge = hr * (0.03 * (1 - 0.4 * press) + 0.02 * pout) * Math.sqrt(Math.max(0, 1 - u2));
    const zi = hr * (0.012 + 0.012 * pout * (1 - u2));
    if (mid) {
      put(lips[0], i, x, ui + tU - bow, hr * 0.004);
      put(lips[1], i, x * 1.01, ui + tU * 0.5, hr * 0.006 + bulge);
      put(lips[2], i, x, ui, zi);
      put(lips[3], i, x, li, zi);
      put(lips[4], i, x * 1.01, li - tL * 0.5, hr * 0.006 + bulge * 1.1);
      put(lips[5], i, x, li - tL, hr * 0.004);
    } else {
      put(lips[0], i, x, ui + tU - bow, hr * 0.004 + bulge * 0.5);
      put(lips[1], i, x, ui, zi + bulge * 0.4);
      put(lips[2], i, x, li, zi + bulge * 0.4);
      put(lips[3], i, x, li - tL, hr * 0.004 + bulge * 0.5);
    }
    const xc = x * 0.96;
    put(cav[0], i, xc, ui + hr * 0.012, hr * 0.005);
    put(cav[1], i, xc, (ui + li) * 0.5, hr * 0.003);
    put(cav[2], i, xc, li - hr * 0.012, hr * 0.005);
    if (teeth) {
      const xt = x * 0.72, gap = Math.max(0, ui - li);
      put(tth[0], i, xt, ui + hr * 0.008, hr * 0.0085);
      put(tth[1], i, xt, ui - Math.min(hr * 0.042, gap * 0.55), hr * 0.0085);
      put(tth[2], i, xt, li + Math.min(hr * 0.03, gap * 0.35), hr * 0.008);
      put(tth[3], i, xt, li - hr * 0.008, hr * 0.008);
    }
  }
  const cat = (rows) => { const out = new Float32Array(rows.length * (N + 1) * 3); rows.forEach((r, k) => out.set(r, k * (N + 1) * 3)); return out; };
  return { lips: cat(lips), cav: cat(cav), teeth: teeth ? cat(tth) : null, rowsL };
}
/** Index list for row strips (quads between rows a→b for each pair). */
function stripIndex(N, pairs) {
  const idx = [];
  for (const [a, b] of pairs) for (let i = 0; i < N; i++) {
    const A = a * (N + 1) + i, B = A + 1, C = b * (N + 1) + i, D = C + 1;
    idx.push(A, C, B, C, D, B);
  }
  return idx;
}
function morphGeo(base, targets, index, rows, N) {
  const g = new THREE.BufferGeometry();
  g.setIndex(index);
  g.setAttribute('position', new THREE.Float32BufferAttribute(base, 3));
  const uv = new Float32Array(rows * (N + 1) * 2);
  for (let r = 0; r < rows; r++) for (let i = 0; i <= N; i++) { uv[(r * (N + 1) + i) * 2] = i / N; uv[(r * (N + 1) + i) * 2 + 1] = 1 - r / Math.max(1, rows - 1); }
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.computeVertexNormals();
  const tmp = new THREE.BufferGeometry(); tmp.setIndex(index);
  g.morphAttributes.position = []; g.morphAttributes.normal = [];
  for (const t of targets) {
    tmp.setAttribute('position', new THREE.Float32BufferAttribute(t, 3)); tmp.computeVertexNormals();
    g.morphAttributes.position.push(new THREE.Float32BufferAttribute(t, 3));
    g.morphAttributes.normal.push(tmp.attributes.normal.clone());
  }
  g.morphTargetsRelative = false;
  g.computeBoundingSphere();
  // morph-expanded bounds (frustum culling must include the open mouth)
  if (g.boundingSphere) g.boundingSphere.radius *= 1.6;
  return g;
}
function mouthGeos(L, F, key) {
  return {
    lips: geo(key + ':lips', () => buildMouthPart(L, F, 'lips')),
    cav: geo(key + ':cav', () => buildMouthPart(L, F, 'cav')),
    teeth: L.teeth ? geo(key + ':teeth', () => buildMouthPart(L, F, 'teeth')) : null,
  };
}
function buildMouthPart(L, F, which) {
  const base = mouthShape(MOUTH.neutral, L, F);
  const targets = MORPHS.map(n => mouthShape(MOUTH[n], L, F)[which]);
  const N = L.N;
  if (which === 'lips') {
    const pairs = base.rowsL === 6 ? [[0, 1], [1, 2], [3, 4], [4, 5]] : [[0, 1], [2, 3]];
    const g = morphGeo(base.lips, targets, stripIndex(N, pairs), base.rowsL, N);
    // lip shading in vertex colors: darker upper lip (faces down), dark mouth line, lit lower-lip highlight, shaded corners
    const rowK = base.rowsL === 6 ? [0.86, 0.8, 0.4, 0.46, 1.1, 0.84] : [0.84, 0.42, 0.48, 0.98];
    const col = new Float32Array(base.rowsL * (N + 1) * 3);
    for (let r = 0; r < base.rowsL; r++) for (let i = 0; i <= N; i++) {
      const u = -1 + 2 * i / N, k = rowK[r] * (1 - 0.38 * u ** 4), o = (r * (N + 1) + i) * 3;
      col[o] = k; col[o + 1] = k * 0.93; col[o + 2] = k * 0.93;
    }
    g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    return g;
  }
  if (which === 'cav') return morphGeo(base.cav, targets, stripIndex(N, [[0, 1], [1, 2]]), 3, N);
  return morphGeo(base.teeth, targets, stripIndex(N, [[0, 1], [2, 3]]), 4, N);
}

// ---------------------------------------------------------------- painted shading layer (high/ultra only)
// One conforming grid (≈110 tris, 1 draw call, depthWrite off, polygon offset) over the face with a small shared RGBA texture:
// eye-socket / crease shadow, nose sides + under-nose shadow, mouth corners, under-lip shadow and (humans) a soft cheek blush.
// It gives the face planes the darker/warmer structure that flat skin shading lacks, without touching humanoid's head mesh.
const SHADE_TEX = new Map();
function shadeTexture(key, o, F) {
  let t = SHADE_TEX.get(key);
  if (t) return t;
  const S = 64, data = new Uint8Array(S * S * 4);
  const { hr, er, mouthA, mw, nose, beast } = o;
  const ex = Math.abs(o.eyeL[0]) || hr * 0.31, ey = o.eyeL[1], my = mouthA[1], ny = nose[1];
  const spots = []; // [x, y, rx, ry, alpha, blush?]
  for (const sx of [1, -1]) {
    spots.push([sx * ex * 1.02, ey + er * 0.95, hr * 0.21, hr * 0.11, 0.42, 0]); // lid crease / socket under the brow
    spots.push([sx * ex * 0.42, ey + er * 0.15, hr * 0.075, hr * 0.12, 0.42, 0]); // inner corner beside the nose bridge
    spots.push([sx * ex * 1.05, ey - er * 1.35, hr * 0.17, hr * 0.06, 0.2, 0]); // under-eye
    spots.push([sx * hr * 0.11, ny + hr * 0.07, hr * 0.05, hr * 0.11, 0.26, 0]); // nose sides
    spots.push([sx * hr * 0.5, my + hr * 0.07, hr * 0.1, hr * 0.14, 0.16, 0]); // cheek hollow
    spots.push([sx * mw * 1.08, my, hr * 0.035, hr * 0.04, 0.32, 0]); // mouth corners
    if (!beast) spots.push([sx * hr * 0.44, ey - hr * 0.36, hr * 0.16, hr * 0.1, 0.2, 1]); // cheek blush
  }
  spots.push([0, ny - hr * 0.09, hr * 0.11, hr * 0.05, 0.5, 0]); // under the nose
  spots.push([0, (ny + my) * 0.5, hr * 0.03, hr * 0.05, 0.1, 0]); // philtrum
  spots.push([0, my - hr * 0.13, hr * 0.12, hr * 0.05, 0.38, 0]); // under the lower lip
  // fixed tones (the per-rig material colour tints them toward the skin), so the texture cache is skin-independent
  const sh = new THREE.Color('#4a2a20'), bl = new THREE.Color('#e07a74');
  for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) {
    const u = (i + 0.5) / S, v = (j + 0.5) / S, x = F.x0 + (F.x1 - F.x0) * u, y = F.y0 + (F.y1 - F.y0) * v;
    let aS = 0, aB = 0;
    for (const p of spots) {
      const dx = (x - p[0]) / p[2], dy = (y - p[1]) / p[3], a = p[4] * Math.exp(-(dx * dx + dy * dy));
      if (p[5]) aB = 1 - (1 - aB) * (1 - a); else aS = 1 - (1 - aS) * (1 - a);
    }
    const edge = smooth(0, 0.08, Math.min(u, v, 1 - u, 1 - v));
    const a = (1 - (1 - aS) * (1 - aB)) * edge, w = aS + aB || 1;
    const r = (sh.r * aS + bl.r * aB) / w, g = (sh.g * aS + bl.g * aB) / w, b = (sh.b * aS + bl.b * aB) / w;
    const k = (j * S + i) * 4;
    data[k] = Math.round(clamp(r, 0, 1) * 255); data[k + 1] = Math.round(clamp(g, 0, 1) * 255); data[k + 2] = Math.round(clamp(b, 0, 1) * 255);
    data[k + 3] = Math.round(clamp(a, 0, 1) * 255);
  }
  t = new THREE.DataTexture(data, S, S, THREE.RGBAFormat);
  t.colorSpace = THREE.SRGBColorSpace; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter;
  t.generateMipmaps = true; t.needsUpdate = true; t.userData.shared = true;
  SHADE_TEX.set(key, t);
  return t;
}
function shadeLayer(rig, F, o) {
  if (!F) return null;
  // vertical band: under the lower lip .. just above the eye sockets (the brow ridge stays clean: no z-fighting there)
  const R = { x0: F.x0, x1: F.x1, y0: o.mouthA[1] - o.hr * 0.22, y1: Math.min(F.y1, Math.max(o.eyeL[1] + o.er * 1.6, o.browY - o.hr * 0.02)) };
  const base = `${rig.body}:${rig.quality}:${f3(o.hr)}:${f3(R.y0)}:${f3(R.y1)}:${f3(o.eyeL[1])}:${F.hits ? 'r' : 'a'}`;
  const g = geo('face:shadeG:' + base, () => {
    const NX = 9, NY = 8, pos = [], uv = [], idx = [], off = o.hr * 0.018;
    const hx = (F.x1 - F.x0) / (NX - 1) * 0.5, hy = (R.y1 - R.y0) / (NY - 1) * 0.5;
    for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) {
      const u = i / (NX - 1), v = j / (NY - 1), x = F.x0 + (F.x1 - F.x0) * u, y = R.y0 + (R.y1 - R.y0) * v;
      // the chord between vertices cuts into a convex head: lift each vertex to the highest surface point around it
      let z = -1e9;
      for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) z = Math.max(z, F.at(x + a * hx, y + b * hy));
      pos.push(x, y, z + off); uv.push(u, v);
    }
    for (let j = 0; j < NY - 1; j++) for (let i = 0; i < NX - 1; i++) { const a = j * NX + i, b = a + NX; idx.push(a, a + 1, b, b, a + 1, b + 1); }
    const gg = new THREE.BufferGeometry(); gg.setIndex(idx);
    gg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); gg.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    gg.computeVertexNormals(); gg.computeBoundingSphere();
    return gg;
  });
  const tex = shadeTexture(`${base}:${o.beast ? 1 : 0}`, o, R);
  const tint = new THREE.Color(o.skin).lerp(new THREE.Color('#ffffff'), 0.45);
  const m = new THREE.MeshStandardMaterial({ map: tex, color: tint, transparent: true, depthWrite: false, roughness: 0.75, metalness: 0,
    polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  m.userData.rigOwned = true;
  const mesh = new THREE.Mesh(g, m); mesh.name = 'faceShade'; mesh.renderOrder = 1;
  return mesh;
}

// ---------------------------------------------------------------- colors
function irisColor(C, beast) {
  if (C.eye) return colorOf(C, 'eye');
  const c = new THREE.Color(colorOf(C, 'glow')), hsl = { h: 0, s: 0, l: 0 };
  c.getHSL(hsl);
  if (beast) { // animal eye: saturated amber/gold leaning toward the hero's glow hue (no bloom, faint self-light)
    const h = hsl.s < 0.08 ? 0.11 : (hsl.h + (0.11 - hsl.h) * 0.6 + 1) % 1;
    c.setHSL(h, 0.85, 0.5); return '#' + c.getHexString();
  }
  if (hsl.s < 0.08) { hsl.h = 0.08; hsl.s = 0.35; } // grey glow → warm hazel
  c.setHSL(hsl.h, clamp(hsl.s * 0.8, 0.3, 0.75), clamp(hsl.l * 0.6, 0.26, 0.44));
  return '#' + c.getHexString();
}
/** Brows: the hair hue, but always dark enough to read against the skin (blond/white hair → darker golden/grey brows). */
function browColor(hex) {
  const c = new THREE.Color(hex), hsl = { h: 0, s: 0, l: 0 }; c.getHSL(hsl);
  c.setHSL(hsl.h, hsl.s * 0.9, Math.min(hsl.l, 0.5) * 0.62); return '#' + c.getHexString();
}
const lighter = (hex, k) => '#' + new THREE.Color(hex).lerp(new THREE.Color('#ffffff'), k).getHexString();

// ---------------------------------------------------------------- builder
/**
 * Build the animated face on a humanoid rig (rig from humanoid.buildFromSpec). Sets rig.faceRig (robots: next microtask),
 * pushes update into rig.updaters and returns the faceRig. Returns null (and sets nothing) if the rig has no head/face.
 * faceRig = { setExpression(name, k=1, hold=0), lookAt(worldPos|null), blink(), talk(level01), update(dt), setVisible(b),
 *             dispose(), autoBlink, expression, kind:'human'|'glow', group, weights, visible, tris }
 */
export function buildFace(rig, spec = {}) {
  if (!rig || !rig.bones || !rig.bones.head || !rig.face) return null;
  const B = rig.bones, A = (rig.dims && rig.dims.face) || null;
  const C = rig.colors || (spec && spec.colors) || {};
  const q = resolveQuality(rig.quality || (spec && spec.quality));
  const lo = q === 'low', hi = q === 'high';
  const body = rig.body || (spec && spec.body) || 'athletic';
  const robot = body === 'robot', cosmic = body === 'cosmic', beast = body === 'beast';
  const glowMode = robot || cosmic;
  const hr = fin(rig.dims && rig.dims.headR, 0.115), hc = fin(rig.dims && rig.dims.headCenter, hr * 0.95);
  const er = fin(A && A.eyeRadius, hr * 0.125);
  const eyeL = (A && A.eyeL) || [hr * 0.31, hc + hr * 0.06, hr * 0.6], eyeR = (A && A.eyeR) || [-eyeL[0], eyeL[1], eyeL[2]];
  const mouthA = (A && A.mouth) || [0, hc - hr * 0.5, hr * 0.85];
  const browY = fin(A && A.browY, hc + hr * 0.3);
  const glowParts = Array.isArray(spec && spec.parts) && spec.parts.some(p => p && p.type === 'eyes_glow');

  const group = new THREE.Group(); group.name = 'faceRig';
  rig.face.add(group);
  const glowCol = colorOf(C, 'glow');
  const eyes = []; // per eye: { sx, root, ball, pupil, up, low, glow, core, c:[x,y,z] }
  const brows = []; // per side: { sx, segs:[mesh,mesh], pts:[[x,y,z]×3] }
  let lips = null, cav = null, teeth = null, field = null, irisMat = null;
  const owned = []; // per-rig materials created here (cloned)
  /** Per-rig clone with vertexColors on (keeps the rim-light patch, which clone() drops). */
  const vcClone = (m) => {
    const c = m.clone(); c.vertexColors = true;
    if (m.onBeforeCompile && m.customProgramCacheKey) { c.onBeforeCompile = m.onBeforeCompile; c.customProgramCacheKey = m.customProgramCacheKey; }
    c.userData = { ...m.userData, rigOwned: true, cacheKey: undefined, globalCached: undefined };
    owned.push(c); return c;
  };
  /** Clone with vertexColors and the skin sheen capped (sheen is added on top of the base colour and would wash out baked
   *  lash lines / mouth line). */
  const vcSkin = (m, sheen) => { const c = vcClone(m); if (c.sheen > sheen) c.sheen = sheen; return c; };

  if (glowMode) {
    // ---------------- lidless glowing eyes (emissive kept just over the bloom knee: a coloured glow, not a white-hot blob)
    // cosmic: a dark glossy almond with a glowing iris inside, so the eyes contrast with a body that glows itself
    const outer = cosmic ? mat(shade(glowCol, -0.82), { kind: 'eye', emissive: glowCol, emissiveIntensity: 0.12 }) : glowMat(glowCol, GLOW.outer);
    const coreM = glowMat(lighter(glowCol, robot ? 0.42 : 0.5), robot ? GLOW.coreRobot : cosmic ? GLOW.coreCosmic : GLOW.core);
    const sg = lo ? sphGeo(8, 6) : sphGeo(12, 8), cg = lo ? sphGeo(6, 4) : sphGeo(8, 6);
    for (const [c, sx] of [[eyeL, 1], [eyeR, -1]]) {
      const root = new THREE.Group(); root.name = 'eye' + (sx > 0 ? 'L' : 'R');
      if (robot) root.position.set(c[0], c[1], Math.max(c[2], hr * 0.975));
      else root.position.set(c[0], c[1], c[2] + er * 0.3);
      group.add(root);
      let glow = null;
      if (!robot) { glow = new THREE.Mesh(sg, outer); glow.scale.set(er * (cosmic ? 1.38 : 1.15), er * (cosmic ? 0.8 : 0.68), er * 0.6); root.add(glow); }
      const core = new THREE.Mesh(cg, coreM);
      if (robot) core.scale.set(er * 1.05, er * 0.55, er * 0.1); else { core.scale.set(er * 0.66, er * 0.58, er * 0.3); core.position.z = er * 0.36; }
      root.add(core);
      eyes.push({ sx, root, glow, core, c, coreZ: core.position.z });
    }
    // robot: humanoid's visor bar (rig.faceBasic) is dimmed to a lit-screen level so the two eye cores read on it
    if (robot && rig.faceBasic) rig.faceBasic.traverse(o => {
      const m = o.isMesh && o.material;
      if (!m || !m.userData || !m.userData.glow || !(m.emissiveIntensity > GLOW.visor)) return;
      const d = m.clone(); d.emissiveIntensity = GLOW.visor; d.userData = { ...m.userData, rigOwned: true, cacheKey: undefined, globalCached: undefined };
      o.material = d; owned.push(d);
    });
  } else {
    // ---------------- human / beast eyes
    const sclera = vcClone(mat(beast ? '#efe6c8' : '#f1ece3', { kind: 'eye' }));
    const iCol = irisColor(C, beast);
    if (glowParts) irisMat = glowMat(lighter(glowCol, 0.05), GLOW.iris); // eyes_glow: glowing irises (sclera/pupil stay)
    else {
      irisMat = vcClone(mat(iCol, beast ? { kind: 'eye', rough: 0.2, emissive: iCol, emissiveIntensity: 0.3 } : { kind: 'eye', rough: 0.2 }));
    }
    const pupilM = mat('#060608', { kind: 'eye', rough: 0.1 });
    const skinHex = colorOf(C, 'skin');
    const lidM = vcSkin(mat(skinHex, { kind: 'skin', side: 'double' }), 0.08);
    const lashM = mat('#' + new THREE.Color(browColor(colorOf(C, 'hair'))).lerp(new THREE.Color('#140e0b'), 0.65).getHexString(), { rough: 0.8 });
    const catchM = hi ? mat('#ffffff', { emissive: '#ffffff', emissiveIntensity: 0.65, rough: 0.2 }) : null;
    const scG = lo ? scleraGeo(8, 4) : hi ? scleraGeo(12, 6) : scleraGeo(10, 5);
    const irG = lo ? irisGeo(10, 1) : hi ? irisGeo(16, 3) : irisGeo(12, 2);
    const puG = lo ? null : hi ? capGeo(10, 2, 0.26, ':pupil') : capGeo(8, 1, 0.26, ':pupil');
    const upG = lo ? lidGeo(8, 3, true) : hi ? lidGeo(10, 4, true) : lidGeo(8, 3, true);
    const lwG = lo ? null : hi ? lidGeo(10, 3, false) : lidGeo(8, 2, false);
    for (const [c, sx] of [[eyeL, 1], [eyeR, -1]]) {
      const root = new THREE.Group(); root.name = 'eye' + (sx > 0 ? 'L' : 'R'); root.position.set(c[0], c[1], c[2]); group.add(root);
      const sc = new THREE.Mesh(scG, sclera); sc.scale.setScalar(er); root.add(sc);
      const ball = new THREE.Group(); ball.name = 'eyeball'; ball.rotation.order = 'YXZ'; root.add(ball);
      const iris = new THREE.Mesh(irG, irisMat); iris.scale.setScalar(er * 1.006); ball.add(iris);
      let pupil = null;
      if (puG) {
        pupil = new THREE.Mesh(puG, pupilM); pupil.scale.set(er * 1.014 * (beast ? 0.4 : 1), er * 1.014 * (beast ? 1.35 : 1), er * 1.014);
        ball.add(pupil);
      } // low: iris only (its dark limbal ring and bright centre keep it readable at that size)
      if (catchM) {
        const cl = new THREE.Mesh(discGeo(6), catchM); _d.set(0.32, 0.36, 0.88).normalize();
        cl.position.copy(_d).multiplyScalar(er * 1.03); cl.lookAt(_d.multiplyScalar(er * 2)); cl.scale.setScalar(er * 0.12); root.add(cl);
      }
      const upP = new THREE.Group(); upP.name = 'lidUp'; root.add(upP);
      const up = new THREE.Mesh(upG, lidM); up.scale.setScalar(er * 1.07); upP.add(up);
      if (hi) { const lash = new THREE.Mesh(lashGeo(), lashM); lash.scale.setScalar(er); upP.add(lash); }
      let lowP = null;
      if (lwG) { lowP = new THREE.Group(); lowP.name = 'lidLow'; root.add(lowP); const lw = new THREE.Mesh(lwG, lidM); lw.scale.setScalar(er * 1.055); lowP.add(lw); }
      eyes.push({ sx, root, ball, pupil, up: upP, low: lowP, c, psx: beast ? 0.4 : 1, psy: beast ? 1.35 : 1 });
    }
    // ---------------- head surface field (for brows + mouth to sit on the sculpted head)
    field = headField(rig, hr, hc, mouthA[1] - hr * 0.3, browY + hr * 0.28);
    // ---------------- brows: inner → mid → outer, two stretched-sphere segments per side
    const browM = mat(browColor(colorOf(C, 'hair')), { kind: 'hair' });
    const bG = lo ? sphGeo(6, 4) : hi ? sphGeo(8, 4) : sphGeo(7, 4);
    const ex = Math.abs(eyeL[0]) || hr * 0.31;
    const thick = beast ? 1.5 : body === 'brute' ? 1.3 : body === 'slim' ? 0.85 : 1.05;
    const drop = beast ? hr * 0.05 : 0;
    for (const sx of [1, -1]) {
      const pts = [[sx * ex * 0.4, browY - hr * 0.018 - drop], [sx * ex * 0.98, browY + hr * 0.012 - drop * 0.4], [sx * ex * 1.55, browY - hr * 0.045]];
      const segs = [];
      for (let k = 0; k < 2; k++) { const m = new THREE.Mesh(bG, browM); group.add(m); segs.push(m); }
      brows.push({ sx, pts, segs, thick, r1: [hr * 0.034 * thick, hr * 0.027 * thick], r2: hr * 0.03 * thick });
    }
    // ---------------- mouth (morph targets)
    const N = lo ? 6 : hi ? 14 : 10;
    const L = { N, hr, my: mouthA[1], mw: hr * (beast ? 0.25 : 0.215), mid: !lo, teeth: !lo };
    const key = `face:mouth2:${body}:${q}:${f3(hr)}:${f3(L.my)}:${field.hits ? 'r' : 'a'}`;
    const G = mouthGeos(L, field, key);
    const lipHex = '#' + new THREE.Color(colorOf(C, 'skin')).lerp(new THREE.Color(beast ? '#3a2422' : '#a3443f'), beast ? 0.38 : 0.4).getHexString();
    lips = new THREE.Mesh(G.lips, vcSkin(mat(lipHex, { kind: 'skin', rough: 0.4 }), 0.2)); lips.name = 'lips';
    cav = new THREE.Mesh(G.cav, mat(shade(colorOf(C, 'skin'), -0.8), { rough: 0.9 })); cav.name = 'mouthCavity';
    group.add(cav, lips);
    if (G.teeth) { teeth = new THREE.Mesh(G.teeth, mat(beast ? '#e4dcc4' : '#ece6da', { rough: 0.35 })); teeth.name = 'teeth'; group.add(teeth); }
    // ---------------- high/ultra: soft painted shading (eye sockets, nose, cheeks, chin) conforming to the head
    if (hi && !cosmic) {
      const sh = shadeLayer(rig, field, { hr, hc, eyeL, er, mouthA, mw: L.mw, browY, nose: (A && A.nose) || [0, hc - hr * 0.24, hr], skin: colorOf(C, 'skin'), beast });
      if (sh) { group.add(sh); owned.push(sh.material); }
    }
  }

  // ---------------------------------------------------------------- state
  const nE = EXPRESSIONS.length;
  const W = new Float32Array(nE), T = new Float32Array(nE);
  W[0] = T[0] = 1;
  let holdT = 0, talkLv = 0, talkCur = 0, time = Math.random() * 10;
  let blinkT = 0.5 + Math.random() * 3, blinkPh = -1, blinkAmt = 0, blinkDur = 0.15, doubleBlink = false, manualBlink = false;
  let hasTarget = false; const target = new THREE.Vector3();
  let sacT = 1 + Math.random() * 2, sacYaw = 0, sacPitch = 0;
  const gaze = [{ yaw: 0, pitch: 0 }, { yaw: 0, pitch: 0 }];
  let disposed = false, userVisible = true;
  const baseUp = beast ? 0.3 : 0.1; // relaxed lids: the upper lid just touches the iris (no wide stare)
  const MAX_YAW = 0.5, MAX_PITCH = 0.34;
  // blended parameter scratch
  const bp = [0, 0, 0, 0, 0];
  const morphTargets = [lips, cav, teeth].filter(Boolean);

  const faceRig = {
    kind: glowMode ? 'glow' : 'human', group, expression: 'neutral', names: EXPRESSIONS, weights: W,
    /** false = no spontaneous blinks (manual blink() still works). */
    autoBlink: true,
    get visible() { return userVisible && rig.face.visible !== false; },
    get tris() { return triCount(group); },
    /** Blend toward an expression (k 0..1 = strength). hold > 0: return to neutral after hold seconds. */
    setExpression(name, k = 1, hold = 0) {
      let n = typeof name === 'string' ? name : 'neutral';
      if (!(n in EXI)) n = ALIASES[n] || 'neutral';
      k = clamp(fin(k, 1), 0, 1);
      T.fill(0);
      if (n === 'neutral' || k <= 0) { T[0] = 1; n = 'neutral'; } else { T[EXI[n]] = k; T[0] = 1 - k; }
      faceRig.expression = n;
      holdT = hold > 0 ? hold : 0;
      return faceRig;
    },
    /** Eyes track a world position (THREE.Vector3, {x,y,z} or [x,y,z]); null clears (idle saccades). */
    lookAt(p) {
      if (p == null) { hasTarget = false; return faceRig; }
      const x = Array.isArray(p) ? p[0] : p.x, y = Array.isArray(p) ? p[1] : p.y, z = Array.isArray(p) ? p[2] : p.z;
      if (Number.isFinite(x) && Number.isFinite(y) && Number.isFinite(z)) { target.set(x, y, z); hasTarget = true; }
      return faceRig;
    },
    blink() { if (blinkPh < 0) { blinkPh = 0; blinkDur = 0.13 + Math.random() * 0.05; manualBlink = true; } return faceRig; },
    /** Mouth flaps for speech (0 = silent .. 1 = loud). */
    talk(level = 0.7) { talkLv = clamp(fin(level, 0), 0, 1); return faceRig; },
    setVisible(b) { userVisible = !!b; group.visible = userVisible; return faceRig; },
    update(dtIn) {
      if (disposed) return;
      const dt = Number.isFinite(dtIn) && dtIn > 0 ? Math.min(dtIn, 0.1) : 0.016;
      time += dt;
      // expression weights
      if (holdT > 0) { holdT -= dt; if (holdT <= 0) faceRig.setExpression('neutral'); }
      const ke = damp(10, dt);
      for (let i = 0; i < nE; i++) W[i] += (T[i] - W[i]) * ke;
      talkCur += (talkLv - talkCur) * damp(14, dt);
      // blink timing
      if (blinkPh < 0) {
        if (faceRig.autoBlink) blinkT -= dt;
        if (blinkT <= 0) { blinkPh = 0; blinkDur = 0.13 + Math.random() * 0.05; manualBlink = false; }
      }
      if (blinkPh >= 0) {
        blinkPh += dt / blinkDur;
        blinkAmt = blinkPh < 0.4 ? blinkPh / 0.4 : Math.max(0, 1 - (blinkPh - 0.4) / 0.6);
        blinkAmt = blinkAmt * blinkAmt * (3 - 2 * blinkAmt);
        if (blinkPh >= 1) {
          blinkPh = -1; blinkAmt = 0;
          if (!manualBlink && !doubleBlink && Math.random() < 0.15) { doubleBlink = true; blinkT = 0.08; } else { doubleBlink = false; blinkT = 2 + Math.random() * 4; }
        }
      }
      // gaze
      if (!hasTarget) {
        sacT -= dt;
        if (sacT <= 0) { sacT = 0.8 + Math.random() * 2.2; sacYaw = (Math.random() - 0.5) * 0.34; sacPitch = (Math.random() - 0.55) * 0.14; }
      }
      const kg = damp(hasTarget ? 18 : 22, dt);
      for (let e = 0; e < eyes.length; e++) {
        let yaw = sacYaw, pitch = sacPitch;
        if (hasTarget) {
          _v.copy(target); B.head.worldToLocal(_v);
          const c = eyes[e].c, dx = _v.x - c[0], dy = _v.y - c[1], dz = _v.z - c[2];
          if (Number.isFinite(dx + dy + dz)) {
            yaw = Math.atan2(dx, dz); if (yaw > MAX_YAW) yaw = MAX_YAW; else if (yaw < -MAX_YAW) yaw = -MAX_YAW;
            pitch = clamp(Math.atan2(dy, Math.hypot(dx, dz)), -MAX_PITCH, MAX_PITCH);
          }
        }
        gaze[e].yaw += (yaw - gaze[e].yaw) * kg; gaze[e].pitch += (pitch - gaze[e].pitch) * kg;
      }
      if (!userVisible || rig.face.visible === false) return; // hidden by a helmet/mask: timers only
      apply();
    },
    dispose() {
      if (disposed) return;
      disposed = true;
      const i = rig.updaters ? rig.updaters.indexOf(upd) : -1; if (i >= 0) rig.updaters.splice(i, 1);
      group.parent && group.parent.remove(group);
      for (const m of owned) m.dispose();
      if (rig.faceRig === faceRig) rig.faceRig = null;
    },
  };

  function apply() {
    // blended brow/lid/pupil params
    bp.fill(0); let lUp = 0, lLow = 0, pup = 0, gsy = 0, gtilt = 0, gdy = 0, gasym = 0, wsum = 0;
    for (let i = 0; i < nE; i++) {
      const w = W[i]; if (w < 1e-4) continue;
      wsum += w;
      const P = EXP_LIST[i];
      for (let k = 0; k < 5; k++) bp[k] += P.b[k] * w;
      lUp += P.l[0] * w; lLow += P.l[1] * w; pup += P.p * w;
      gsy += P.g[0] * w; gtilt += P.g[1] * w; gdy += P.g[2] * w; gasym += P.ga * w;
    }
    if (wsum < 1e-4) wsum = 1;
    pup /= wsum; gsy /= wsum;
    if (glowMode) {
      for (let e = 0; e < eyes.length; e++) {
        const E = eyes[e], g = gaze[e];
        let sy = gsy * (1 - blinkAmt * 0.92); if (E.sx < 0) sy *= 1 - gasym;
        sy = clamp(sy, 0.04, 1.6);
        E.root.scale.set(1, sy, 1);
        E.root.rotation.z = gtilt * E.sx * 0.9;
        E.root.position.y = E.c[1] + gdy * er;
        E.core.position.x = g.yaw * er * (robot ? 0.45 : 0.4); E.core.position.y = g.pitch * er * 0.4;
      }
      return;
    }
    // eyes + lids
    for (let e = 0; e < eyes.length; e++) {
      const E = eyes[e], g = gaze[e];
      E.ball.rotation.set(-g.pitch, g.yaw, 0);
      if (E.pupil) { const s = er * 1.014 * clamp(pup, 0.5, 1.4); E.pupil.scale.set(s * E.psx, s * E.psy, er * 1.014); }
      const lowOpen = 0.6 - g.pitch * 0.25;
      const low = clamp(lLow, -0.4, 0.9);
      let aLow = low >= 0 ? lowOpen - low * (lowOpen - 0.28) : lowOpen - low * 0.35;
      aLow -= blinkAmt * 0.12;
      const upOpen = -0.5 - g.pitch * 0.6;
      const up = clamp(baseUp + lUp, -0.45, 0.85);
      const closedA = aLow + 0.07;
      let aUp = up >= 0 ? upOpen + up * (closedA - upOpen) : upOpen + up * 0.6;
      aUp += (closedA - aUp) * blinkAmt;
      if (aUp > closedA) aUp = closedA;
      E.up.rotation.x = aUp;
      if (E.low) E.low.rotation.x = aLow;
    }
    // brows
    const s = hr * 0.075;
    for (const Bw of brows) {
      const side = Bw.sx > 0 ? bp[4] : 0;
      const raise = (bp[0] + side) * s, inner = bp[1] * s, outer = bp[2] * s, sq = bp[3] * hr * 0.03;
      // points: inner, mid, outer (z follows the forehead surface)
      const P0 = Bw.pts[0], P1 = Bw.pts[1], P2 = Bw.pts[2];
      const x0 = P0[0] - Bw.sx * sq, y0 = P0[1] + raise + inner;
      const x1 = P1[0] - Bw.sx * sq * 0.4, y1 = P1[1] + raise + (inner + outer) * 0.35;
      const x2 = P2[0], y2 = P2[1] + raise + outer;
      const off = hr * (0.008 + 0.012 * Bw.thick);
      seg(Bw.segs[0], x0, y0, field.at(x0, y0) + off, x1, y1, field.at(x1, y1) + off, Bw.r1[0], Bw.r2);
      seg(Bw.segs[1], x1, y1, field.at(x1, y1) + off, x2, y2, field.at(x2, y2) + off * 0.8, Bw.r1[1], Bw.r2 * 0.85);
    }
    // mouth morphs
    const tk = talkCur > 0.01 ? talkCur * (0.3 + 0.7 * Math.abs(Math.sin(time * 11.3) * Math.sin(time * 6.7 + 1.3))) : 0;
    for (const m of morphTargets) {
      const inf = m.morphTargetInfluences; if (!inf) continue;
      for (let i = 1; i < nE; i++) inf[i - 1] = W[i];
      inf[nE - 1] = tk * (1 - W[EXI.shout]);
    }
  }
  function seg(m, ax, ay, az, bx, by, bz, r1, r2) {
    _d.set(bx - ax, by - ay, bz - az); const len = _d.length(); if (!(len > 1e-6)) return;
    _d.multiplyScalar(1 / len);
    m.position.set((ax + bx) * 0.5, (ay + by) * 0.5, (az + bz) * 0.5);
    m.quaternion.setFromUnitVectors(UP, _d);
    m.scale.set(r1, len * 0.6, r2); // segments overlap at the mid point (no notch)
  }
  const upd = (dt) => faceRig.update(dt);
  apply();
  if (Array.isArray(rig.updaters)) rig.updaters.push(upd);
  if (robot) {
    const attach = () => { if (!disposed && !rig.faceRig) rig.faceRig = faceRig; };
    if (typeof queueMicrotask === 'function') queueMicrotask(attach); else Promise.resolve().then(attach);
  } else rig.faceRig = faceRig;
  return faceRig;
}

/** Triangle count of an object tree (indexed or not). */
function triCount(o) {
  let n = 0;
  o.traverse(c => { if (c.isMesh && c.geometry) { const g = c.geometry; n += (g.index ? g.index.count : g.attributes.position.count) / 3; } });
  return Math.round(n);
}
