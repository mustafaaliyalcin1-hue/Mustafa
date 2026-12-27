// Procedural stylized hero figure built from three.js primitives (lathe limbs, scaled spheres, boxes).
// Exports: buildHero(heroDef, costumeId='base') → Rig, buildFromSpec(spec) → Rig, mergeSpec(base, costumeModel) → ModelSpec.
//
// Rig layout (see CONTRACT.md):
//   root (feet at y=0, facing +Z) → scaler (uniform scale = spec.height / natural height) → hips → spine → chest → neck → head
//   chest → shL/shR → [mirror node] → armL/armR → elL/elR → handL/handR (→ weaponL/weaponR)
//   hips → [mirror node] → legL/legR → knL/knR → footL/footR
// Pivot convention (contract): positive X on arm/leg pivots swings the limb FORWARD (+Z), positive X on elbows bends the
// forearm forward, NEGATIVE X on knees bends the shin backward. three.js' native rotation goes the other way for a limb
// hanging down, so the upper arm / thigh pivots sit under a mirror node (scale.z = -1) and elbow / knee pivots mirror back
// (scale.z = -1 on elL/elR/knL/knR). Result: only armL/armR/legL/legR have a mirrored local frame (local +Z = world back);
// shoulders, elbows/forearms, hands, knees/shins, feet, weapons and the whole torso/head use the normal frame
// (+Y up, +Z forward, +X = the hero's left). Spine/chest/neck/head: positive X leans forward.
// All bone-local sizes are in "reference units" (the unscaled ~1.85 m figure); see rig.dims for useful measurements.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { mat, glowMat, colorOf, shade, geo, starTexture, beginMatScope, endMatScope } from './materials.js';
import * as Parts from './parts.js';

// ---------------------------------------------------------------- body proportions (reference units ≈ meters)
const BASE = {
  thigh: 0.45, shin: 0.43, ankle: 0.075, hipDrop: 0.05, hipW: 0.098, pelvisW: 0.165, pelvisH: 0.12,
  spine: 0.14, chest: 0.32, chestW: 0.21, chestD: 0.14, waistW: 0.135, waistD: 0.095, belly: 0,
  shoulderW: 0.235, shoulderY: 0.285, delt: 0.072, traps: 1,
  ua: 0.30, fa: 0.27, armR: 0.054, foreR: 0.046, handS: 1,
  legR: 0.085, kneeR: 0.058, shinR: 0.062, ankleR: 0.042, footL: 0.26, footW: 0.052,
  neck: 0.068, neckR: 0.058, headR: 0.115, muscle: 1, hunch: 0, radius: 0.45, defHeight: 1.85,
};
const BODIES = {
  athletic: {},
  slim: { chestW: 0.18, chestD: 0.122, waistW: 0.118, waistD: 0.085, shoulderW: 0.2, delt: 0.058, traps: 0.6, armR: 0.044, foreR: 0.038,
    legR: 0.074, kneeR: 0.05, shinR: 0.053, ankleR: 0.037, pelvisW: 0.152, hipW: 0.09, neckR: 0.047, headR: 0.112, muscle: 0.45,
    ua: 0.30, fa: 0.27, thigh: 0.47, shin: 0.45, footW: 0.047, footL: 0.24, radius: 0.4, defHeight: 1.78 },
  heavy: { chestW: 0.25, chestD: 0.19, waistW: 0.205, waistD: 0.17, belly: 0.045, shoulderW: 0.27, delt: 0.082, traps: 1.2, armR: 0.066,
    foreR: 0.057, legR: 0.105, kneeR: 0.072, shinR: 0.074, ankleR: 0.05, pelvisW: 0.205, pelvisH: 0.14, hipW: 0.118, neckR: 0.062,
    headR: 0.118, muscle: 0.75, footW: 0.062, footL: 0.28, handS: 1.15, radius: 0.6, defHeight: 1.9 },
  brute: { chestW: 0.27, chestD: 0.185, waistW: 0.168, waistD: 0.125, shoulderW: 0.325, shoulderY: 0.29, delt: 0.11, traps: 1.8,
    armR: 0.088, foreR: 0.08, ua: 0.33, fa: 0.31, handS: 1.55, legR: 0.1, kneeR: 0.068, shinR: 0.074, ankleR: 0.05, pelvisW: 0.19,
    hipW: 0.11, neckR: 0.07, headR: 0.106, muscle: 1.65, footW: 0.064, footL: 0.29, radius: 0.65, defHeight: 2.2 },
  giant: { chestW: 0.255, chestD: 0.175, waistW: 0.17, waistD: 0.125, shoulderW: 0.29, delt: 0.092, traps: 1.4, armR: 0.07, foreR: 0.062,
    handS: 1.25, legR: 0.105, kneeR: 0.074, shinR: 0.078, ankleR: 0.054, pelvisW: 0.2, pelvisH: 0.135, hipW: 0.115, neckR: 0.064,
    headR: 0.112, muscle: 1.3, footW: 0.066, footL: 0.3, radius: 0.75, defHeight: 2.9 },
  cosmic: { chestW: 0.19, chestD: 0.128, waistW: 0.12, waistD: 0.088, shoulderW: 0.215, delt: 0.062, traps: 0.7, armR: 0.046, foreR: 0.04,
    ua: 0.33, fa: 0.3, thigh: 0.5, shin: 0.47, legR: 0.078, kneeR: 0.052, shinR: 0.056, ankleR: 0.038, pelvisW: 0.155, hipW: 0.092,
    neck: 0.09, neckR: 0.044, headR: 0.11, muscle: 0.5, footW: 0.048, radius: 0.45, defHeight: 2.0 },
  beast: { chestW: 0.25, chestD: 0.18, waistW: 0.15, waistD: 0.115, shoulderW: 0.29, delt: 0.095, traps: 2, armR: 0.074, foreR: 0.068,
    ua: 0.34, fa: 0.33, handS: 1.35, legR: 0.095, kneeR: 0.064, shinR: 0.066, ankleR: 0.046, pelvisW: 0.18, hipW: 0.105, neck: 0.07,
    neckR: 0.075, headR: 0.112, muscle: 1.35, hunch: 0.34, footW: 0.06, footL: 0.28, radius: 0.55, defHeight: 2.0 },
  robot: { chestW: 0.22, chestD: 0.15, waistW: 0.12, waistD: 0.1, shoulderW: 0.255, delt: 0.08, armR: 0.052, foreR: 0.05, handS: 1.1,
    legR: 0.08, kneeR: 0.06, shinR: 0.066, ankleR: 0.048, pelvisW: 0.17, neckR: 0.045, headR: 0.112, muscle: 0, footW: 0.058, footL: 0.27,
    radius: 0.55, defHeight: 1.95 },
};
export const BODY_TYPES = Object.keys(BODIES);

// Head part types that replace the default hair.
const HEAD_COVER = new Set(['helmet_full', 'helmet_visor', 'helmet_wolf', 'helmet_samurai', 'mask_full', 'hood', 'hair_long', 'hair_spiky',
  'hair_bun', 'flame_head', 'crystal_head']);

const DEFAULT_SPEC = { body: 'athletic', height: 1.85, colors: { primary: '#2d4a8a', secondary: '#c8d0dc', accent: '#ffc640', skin: '#d9a27c', glow: '#6ee8ff' }, parts: [] };

// ---------------------------------------------------------------- shared geometries
const sph = (w = 14, h = 10) => geo(`sph${w}x${h}`, () => new THREE.SphereGeometry(1, w, h));
const box = () => geo('box1', () => new THREE.BoxGeometry(1, 1, 1));
const cyl = (n = 12) => geo(`cyl${n}`, () => new THREE.CylinderGeometry(1, 1, 1, n, 1));
const capHair = () => geo('hairCap', () => new THREE.SphereGeometry(1, 16, 8, 0, Math.PI * 2, 0, Math.PI * 0.5));
const torus = (n = 16) => geo(`tor${n}`, () => new THREE.TorusGeometry(1, 0.12, 6, n));
const f3 = (v) => (Math.round(v * 1000) / 1000).toFixed(3);

/** Smooth tapered limb along -Y from 0 to -len (rounded caps). bulge adds muscle mass around bulgeAt (0..1). */
function limbGeo(len, r0, r1, bulge = 0, bulgeAt = 0.4, radial = 11) {
  return geo(`limb:${f3(len)}:${f3(r0)}:${f3(r1)}:${f3(bulge)}:${f3(bulgeAt)}:${radial}`, () => {
    const pts = [];
    // built bottom → top (increasing y) so lathe normals face outward
    for (let i = 0; i <= 3; i++) { const a = Math.PI - (i / 3) * (Math.PI / 2); pts.push(new THREE.Vector2(r1 * Math.sin(a), -len + r1 * 0.75 * Math.cos(a))); }
    for (let i = 7; i >= 1; i--) {
      const t = i / 8, r = r0 + (r1 - r0) * t + bulge * Math.exp(-Math.pow((t - bulgeAt) / 0.3, 2));
      pts.push(new THREE.Vector2(r, -t * len));
    }
    for (let i = 0; i <= 3; i++) { const a = Math.PI / 2 - (i / 3) * (Math.PI / 2); pts.push(new THREE.Vector2(Math.max(0, r0 * Math.sin(a)), r0 * 0.75 * Math.cos(a))); }
    pts[0].x = 0; pts[pts.length - 1].x = 0;
    return new THREE.LatheGeometry(pts, radial);
  });
}
/** Lathe from an explicit [r, y] profile (bottom → top). */
function profileGeo(key, prof, radial = 18) {
  return geo('prof:' + key, () => new THREE.LatheGeometry(prof.map(([r, y]) => new THREE.Vector2(r, y)), radial));
}
/** Hexagonal prism limb (robot) from 0 to -len. */
function prismGeo(len, r0, r1, n = 6) {
  return geo(`prism:${f3(len)}:${f3(r0)}:${f3(r1)}:${n}`, () => { const g = new THREE.CylinderGeometry(r0, r1, len, n, 1); g.translate(0, -len / 2, 0); g.rotateY(Math.PI / n); return g; });
}
/** Original chest emblem: four-point "nova" star inside a hexagonal frame. Unit size, faces +Z. */
function emblemGeo() {
  return geo('emblem', () => {
    const star = new THREE.Shape();
    for (let i = 0; i < 8; i++) { const a = Math.PI / 2 + i * Math.PI / 4, r = i % 2 ? 0.3 : (i % 4 === 0 ? 0.95 : 0.7); const x = Math.cos(a) * r, y = Math.sin(a) * r; i ? star.lineTo(x, y) : star.moveTo(x, y); }
    star.closePath();
    const ring = new THREE.Shape(), hole = new THREE.Path();
    for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3 + Math.PI / 6; const x = Math.cos(a), y = Math.sin(a); i ? ring.lineTo(x * 1.12, y * 1.12) : ring.moveTo(x * 1.12, y * 1.12); }
    ring.closePath();
    for (let i = 5; i >= 0; i--) { const a = i * Math.PI / 3 + Math.PI / 6; const x = Math.cos(a), y = Math.sin(a); i === 5 ? hole.moveTo(x * 0.98, y * 0.98) : hole.lineTo(x * 0.98, y * 0.98); }
    hole.closePath(); ring.holes.push(hole);
    const g = mergeGeometries([new THREE.ExtrudeGeometry(star, { depth: 0.22, bevelEnabled: false }), new THREE.ExtrudeGeometry(ring, { depth: 0.14, bevelEnabled: false })]);
    return g;
  });
}

// ---------------------------------------------------------------- spec helpers
/** Merge a costume's partial model over the base model. `parts` replaces, `addParts` appends, `colors` merges. */
export function mergeSpec(base, costumeModel) {
  const b = base || DEFAULT_SPEC, c = costumeModel || {};
  const out = { ...b, ...c };
  out.colors = { ...(b.colors || {}), ...(c.colors || {}) };
  const parts = Array.isArray(c.parts) ? c.parts : (b.parts || []);
  out.parts = parts.map(p => ({ ...p }));
  if (Array.isArray(c.addParts)) out.parts.push(...c.addParts.map(p => ({ ...p })));
  delete out.addParts;
  return out;
}

/** Build the rig for a hero definition and costume id (falls back to base costume / default spec). */
export function buildHero(heroDef, costumeId = 'base') {
  if (!heroDef || typeof heroDef !== 'object') { console.warn('[humanoid] buildHero: heroDef missing', heroDef); return buildFromSpec(DEFAULT_SPEC); }
  const costume = (heroDef.costumes || []).find(c => c.id === costumeId) || null;
  const baseModel = heroDef.model || DEFAULT_SPEC;
  const spec = costume && costume.model ? mergeSpec(baseModel, costume.model) : mergeSpec(baseModel, null);
  const rig = buildFromSpec(spec);
  rig.heroId = heroDef.id; rig.costumeId = costume ? costume.id : 'base';
  rig.fxColor = costume?.fxColor || spec.colors.glow;
  rig.root.name = 'hero_' + (heroDef.id || 'x');
  return rig;
}

// ---------------------------------------------------------------- main builder
/** Build a Rig from a ModelSpec. Never throws on bad data (falls back to defaults). */
export function buildFromSpec(specIn) {
  const spec = mergeSpec(DEFAULT_SPEC, specIn || {});
  const bodyType = BODIES[spec.body] ? spec.body : 'athletic';
  if (!BODIES[spec.body]) console.warn('[humanoid] unknown body type', spec.body);
  const D = { ...BASE, ...BODIES[bodyType] };
  const robot = bodyType === 'robot', cosmic = bodyType === 'cosmic', beast = bodyType === 'beast';
  let height = Number(spec.height); if (!isFinite(height) || height <= 0) height = D.defHeight;
  height = Math.min(4.5, Math.max(1.0, height));
  const C = spec.colors;
  const col = (k) => colorOf(C, k);

  const scope = beginMatScope();
  let rig;
  try {
    // ---------------- materials (per-rig scope)
    const M = {};
    if (cosmic) {
      M.suit = mat(col('primary'), { emissive: '#ffffff', emissiveMap: starTexture(), emissiveIntensity: 2.2, opacity: 0.84, depthWrite: true, rough: 0.3, metal: 0.1 });
      M.suit2 = mat(shade(col('primary'), 0.12), { emissive: col('glow'), emissiveIntensity: 0.35, opacity: 0.84, depthWrite: true, rough: 0.3 });
      M.skin = mat(col('skin'), { emissive: col('glow'), emissiveIntensity: 0.45, rough: 0.35 });
    } else if (robot) {
      M.suit = mat(col('primary'), { metal: 0.75, rough: 0.35, flat: true });
      M.suit2 = mat(shade(col('primary'), 0.1), { metal: 0.75, rough: 0.3, flat: true });
      M.skin = mat(col('skin'), { metal: 0.6, rough: 0.35, flat: true });
    } else {
      M.suit = mat(col('primary'), { metal: 0.18, rough: 0.5 });
      M.suit2 = mat(shade(col('primary'), 0.08), { metal: 0.18, rough: 0.45 });
      M.skin = mat(col('skin'), { metal: 0, rough: 0.62 });
    }
    M.sec = mat(col('secondary'), { metal: robot ? 0.8 : 0.3, rough: robot ? 0.3 : 0.45, flat: robot });
    M.acc = mat(col('accent'), { metal: 0.7, rough: 0.3 });
    M.emblem = glowMat(col('accent'), 1.5);
    M.glow = glowMat(col('glow'), 2.2);
    M.sole = mat(shade(col('secondary'), -0.65), { rough: 0.8 });
    M.joint = mat(shade(col('secondary'), -0.45), { metal: 0.85, rough: 0.35 });
    M.hair = mat(col('hair'), { rough: 0.85 });
    M.eyeW = mat('#f6f4ef', { rough: 0.3 });
    M.iris = beast ? glowMat(col('glow'), 1.6) : mat(C.eye || '#3a2a1f', { rough: 0.25 });
    M.mouth = mat(shade(col('skin'), -0.35), { rough: 0.7 });
    M.brow = mat(shade(col('hair'), -0.1), { rough: 0.85 });

    // ---------------- skeleton
    const root = new THREE.Group(); root.name = 'rig';
    const scaler = new THREE.Group(); scaler.name = 'scaler'; root.add(scaler);
    const node = (name, parent, x = 0, y = 0, z = 0) => { const o = new THREE.Object3D(); o.name = name; o.position.set(x, y, z); parent.add(o); return o; };
    const B = {};
    const hipsY = D.hipDrop + D.thigh + D.shin + D.ankle;
    B.hips = node('hips', scaler, 0, hipsY, 0);
    B.spine = node('spine', B.hips, 0, 0.05, 0);
    const chestBase = node('chestBase', B.spine, 0, D.spine, 0); chestBase.rotation.x = D.hunch;
    B.chest = node('chest', chestBase);
    const neckBase = node('neckBase', B.chest, 0, D.chest, beast ? 0.02 : 0); neckBase.rotation.x = -D.hunch * 0.85;
    B.neck = node('neck', neckBase);
    B.head = node('head', B.neck, 0, D.neck, beast ? 0.025 : 0);
    const legMirror = node('legMirror', B.hips); legMirror.scale.z = -1;
    for (const [s, sx] of [['L', 1], ['R', -1]]) {
      B['sh' + s] = node('sh' + s, B.chest, sx * D.shoulderW, D.shoulderY, -0.005);
      const am = node('armMirror' + s, B['sh' + s]); am.scale.z = -1;
      B['arm' + s] = node('arm' + s, am);
      B['el' + s] = node('el' + s, B['arm' + s], 0, -D.ua, 0); B['el' + s].scale.z = -1;
      B['hand' + s] = node('hand' + s, B['el' + s], 0, -D.fa, 0);
      B['weapon' + s] = node('weapon' + s, B['hand' + s], 0, -0.05 * D.handS, 0.005);
      B['leg' + s] = node('leg' + s, legMirror, sx * D.hipW, -D.hipDrop, 0);
      B['kn' + s] = node('kn' + s, B['leg' + s], 0, -D.thigh, 0); B['kn' + s].scale.z = -1;
      B['foot' + s] = node('foot' + s, B['kn' + s], 0, -D.shin, 0);
    }

    // ---------------- mesh collection (merged per bone per material at the end → few draw calls)
    const pending = [];
    const P = (bone, g, m, x = 0, y = 0, z = 0, sx = 1, sy = 1, sz = 1, rx = 0, ry = 0, rz = 0) => pending.push({ bone, g, m, x, y, z, sx, sy, sz, rx, ry, rz });
    const S = (bone, m, x, y, z, sx, sy, sz, rx = 0, ry = 0, rz = 0, seg) => P(bone, seg || sph(), m, x, y, z, sx, sy, sz, rx, ry, rz);
    const mu = D.muscle;

    // ---- pelvis / hips
    if (robot) {
      P(B.hips, box(), M.suit, 0, -0.01, 0, D.pelvisW * 2, D.pelvisH * 1.5, D.waistD * 2.1);
      P(B.hips, box(), M.sec, 0, -0.03, D.waistD * 1.05, D.pelvisW * 0.9, D.pelvisH * 1.2, 0.03, 0.12);
      P(B.hips, cyl(8), M.joint, 0, -0.06, 0, D.hipW * 2.6, 0.08, 0.08, 0, 0, Math.PI / 2);
    } else {
      S(B.hips, M.suit, 0, -0.005, 0, D.pelvisW, D.pelvisH, D.waistD * 1.12);
      S(B.hips, M.suit, D.hipW * 0.95, -0.05, 0, D.legR * 1.05, D.legR * 1.0, D.legR * 1.02);
      S(B.hips, M.suit, -D.hipW * 0.95, -0.05, 0, D.legR * 1.05, D.legR * 1.0, D.legR * 1.02);
    }
    // belt + buckle (accent) with a glowing core
    P(B.hips, cyl(16), M.acc, 0, 0.065, 0, D.waistW * 1.07, 0.04, D.waistD * 1.18);
    P(B.hips, box(), M.acc, 0, 0.065, D.waistD * 1.17, 0.075, 0.05, 0.022);
    P(B.hips, sph(9, 7), M.glow, 0, 0.065, D.waistD * 1.17 + 0.012, 0.016, 0.016, 0.008);

    // ---- abdomen (spine)
    const dzW = D.waistD / D.waistW;
    if (robot) {
      P(B.spine, prismGeo(D.spine + 0.06, D.waistW * 0.85, D.waistW * 0.95, 8), M.joint, 0, D.spine + 0.03, 0, 1, 1, dzW);
      for (let i = 0; i < 3; i++) P(B.spine, box(), M.suit2, 0, 0.01 + i * 0.045, D.waistD * 0.95, D.waistW * 1.25, 0.034, 0.03);
    } else {
      const bw = D.belly;
      const prof = [[0, -0.05], [D.waistW * 0.9, -0.045], [D.waistW * 1.02 + bw * 0.5, -0.01], [D.waistW + bw, 0.05], [D.waistW * 1.03 + bw * 0.6, 0.11], [D.waistW * 1.08, D.spine + 0.03], [D.waistW * 0.7, D.spine + 0.06], [0, D.spine + 0.07]];
      P(B.spine, profileGeo(`abd:${f3(D.waistW)}:${f3(bw)}:${f3(D.spine)}`, prof), M.suit, 0, 0, 0, 1, 1, (D.waistD + bw) / (D.waistW + bw));
      if (mu > 0.3 && bw < 0.02) {
        const fz = D.waistD * 0.96;
        for (let r = 0; r < 3; r++) for (const sx of [1, -1]) S(B.spine, M.suit2, sx * 0.034, 0.0 + r * 0.047, fz, 0.031, 0.022, 0.014 + 0.004 * mu, 0, 0, 0, sph(8, 6));
      }
      // side panels (secondary)
      for (const sx of [1, -1]) S(B.spine, M.sec, sx * D.waistW * 0.97, 0.06, 0, 0.02, 0.1, D.waistD * 0.3);
    }

    // ---- chest
    const cw = D.chestW, cd = D.chestD, ch = D.chest;
    if (robot) {
      P(B.chest, box(), M.suit, 0, ch * 0.55, 0, cw * 2, ch * 0.9, cd * 2);
      P(B.chest, box(), M.suit2, 0, ch * 0.62, cd + 0.012, cw * 1.5, ch * 0.55, 0.04, -0.08);
      P(B.chest, box(), M.sec, 0, ch * 0.18, cd * 0.85, cw * 1.3, 0.05, 0.05);
      for (const sx of [1, -1]) P(B.chest, box(), M.sec, sx * cw * 1.02, ch * 0.52, 0, 0.03, ch * 0.7, cd * 1.5);
      P(B.chest, box(), M.joint, 0, ch * 0.98, -0.01, cw * 1.2, 0.05, cd * 1.3);
    } else {
      const prof = [[0, -0.03], [D.waistW * 1.0, -0.025], [D.waistW * 1.1, 0.04], [cw * 0.94, 0.13], [cw, 0.2], [cw * 1.0, 0.255], [cw * 0.88, ch * 0.93], [cw * 0.55, ch * 1.03], [0, ch * 1.06]];
      P(B.chest, profileGeo(`chest:${f3(cw)}:${f3(D.waistW)}:${f3(ch)}`, prof, 20), M.suit, 0, 0, 0, 1, 1, cd / cw);
      // pecs
      const pz = cd * 0.83;
      for (const sx of [1, -1]) S(B.chest, M.suit2, sx * cw * 0.39, 0.215, pz, cw * 0.42, 0.06 + 0.008 * mu, 0.035 + 0.015 * mu, -0.15, sx * 0.25, 0);
      // upper abs row
      for (const sx of [1, -1]) S(B.chest, M.suit2, sx * 0.034, 0.075, cd * 0.86, 0.032, 0.024, 0.016 + 0.004 * mu, 0, 0, 0, sph(8, 6));
      // lats / side panels (secondary stripes)
      for (const sx of [1, -1]) S(B.chest, M.sec, sx * cw * 0.92, 0.12, -0.005, 0.026, 0.155, cd * 0.3, 0, 0, sx * 0.16);
      // traps
      S(B.chest, M.suit, 0, ch * 0.92, -0.025, cw * 0.62 * Math.min(1.4, 0.75 + 0.25 * D.traps), 0.05 + 0.012 * D.traps, cd * 0.55);
      // collar ring (secondary)
      P(B.chest, cyl(14), M.sec, 0, ch * 1.02, -0.005, D.neckR * 1.3, 0.035, D.neckR * 1.25);
    }
    // emblem (accent glow, original nova-star design)
    const ez = robot ? cd + 0.035 : cd * 0.93 + 0.02 * mu;
    P(B.chest, emblemGeo(), M.emblem, 0, robot ? ch * 0.62 : 0.27, ez, 0.048, 0.048, 0.08);

    // ---- neck & head
    if (robot) {
      P(B.neck, cyl(8), M.joint, 0, 0.04, 0, D.neckR, 0.1, D.neckR);
    } else {
      P(B.neck, cyl(12), cosmic ? M.suit2 : M.skin, 0, 0.035, 0.005, D.neckR, 0.12, D.neckR * 1.05);
      if (beast) S(B.neck, M.suit, 0, 0.0, -0.04, D.neckR * 1.4, 0.07, D.neckR * 1.1);
    }
    const hr = D.headR, hc = hr * 0.95; // head center height above head pivot
    const face = new THREE.Group(); face.name = 'face'; B.head.add(face);
    let hair = null;
    if (robot) {
      P(B.head, box(), M.skin, 0, hc, 0, hr * 1.7, hr * 1.9, hr * 1.8);
      P(B.head, box(), M.sec, 0, hc + hr * 0.95, -0.005, hr * 1.4, hr * 0.12, hr * 1.5);
      P(B.head, box(), M.joint, 0, hc - hr * 0.55, hr * 0.85, hr * 1.2, hr * 0.5, hr * 0.2);
      for (const sx of [1, -1]) P(B.head, cyl(10), M.sec, sx * hr * 0.88, hc, 0, hr * 0.35, 0.03, hr * 0.35, 0, 0, Math.PI / 2);
      P(face, box(), M.glow, 0, hc + hr * 0.12, hr * 0.9, hr * 1.4, hr * 0.28, hr * 0.12);
    } else {
      S(B.head, M.skin, 0, hc, 0, hr * 0.9, hr * 1.04, hr * 0.98, 0, 0, 0, sph(18, 14));
      S(B.head, M.skin, 0, hc - hr * 0.48, hr * 0.17, hr * 0.68, hr * 0.5, hr * 0.72); // jaw
      for (const sx of [1, -1]) S(B.head, M.skin, sx * hr * 0.88, hc - hr * 0.05, -hr * 0.02, hr * 0.13, hr * 0.26, hr * 0.19, 0, 0, 0, sph(9, 7)); // ears
      // face features live in a group so masks/helmets can hide them (rig.face.visible = false)
      const fm = (g, m, x, y, z, sx, sy, sz, rz = 0) => P(face, g, m, x, y, z, sx, sy, sz, 0, 0, rz);
      const ey = hc + hr * 0.05, ez2 = hr * 0.8;
      for (const sx of [1, -1]) {
        if (cosmic) fm(sph(9, 7), M.glow, sx * hr * 0.36, ey, ez2 + 0.004, hr * 0.2, hr * 0.12, hr * 0.08);
        else {
          fm(sph(9, 7), M.eyeW, sx * hr * 0.36, ey, ez2, hr * 0.21, hr * 0.15, hr * 0.1);
          fm(sph(9, 7), M.iris, sx * hr * 0.35, ey, ez2 + hr * 0.075, hr * 0.1, hr * 0.11, hr * 0.05);
          fm(box(), M.brow, sx * hr * 0.37, ey + hr * 0.23, ez2 + hr * 0.07, hr * 0.38, hr * 0.075, hr * 0.1, sx * (beast ? 0.32 : 0.14));
        }
      }
      if (!cosmic) {
        fm(sph(9, 7), M.skin, 0, hc - hr * 0.18, hr * 0.93, hr * 0.12, hr * 0.22, hr * 0.15); // nose
        fm(box(), M.mouth, 0, hc - hr * 0.5, hr * 0.84, hr * 0.32, hr * 0.05, hr * 0.06);   // mouth
      }
      // default hair if no head-covering part
      const covered = spec.parts.some(p => p && HEAD_COVER.has(p.type));
      if (!covered && !cosmic) {
        hair = new THREE.Group(); hair.name = 'hair'; B.head.add(hair);
        const hm = (g, x, y, z, sx, sy, sz, rx = 0) => P(hair, g, M.hair, x, y, z, sx, sy, sz, rx);
        hm(capHair(), 0, hc + hr * 0.12, -hr * 0.05, hr * 0.97, hr * 1.02, hr * 1.06, -0.42);
        hm(sph(12, 8), 0, hc + hr * 0.86, hr * 0.38, hr * 0.6, hr * 0.24, hr * 0.46, -0.35);  // front swoop
        hm(sph(12, 8), 0, hc - hr * 0.1, -hr * 0.5, hr * 0.84, hr * 0.8, hr * 0.52);          // back volume
        for (const sx of [1, -1]) hm(sph(9, 7), sx * hr * 0.78, hc + hr * 0.15, -hr * 0.12, hr * 0.2, hr * 0.42, hr * 0.5); // sideburn volume
      }
    }

    // ---- arms (armX is mirrored: local -Z = world front)
    for (const [s, sx] of [['L', 1], ['R', -1]]) {
      const sh = B['sh' + s], arm = B['arm' + s], el = B['el' + s], hand = B['hand' + s];
      const ar = D.armR, fr = D.foreR, ua = D.ua, fa = D.fa, hs = D.handS;
      if (robot) {
        P(sh, sph(12, 8), M.sec, 0, 0, 0, D.delt * 1.15, D.delt, D.delt * 1.1);
        P(sh, box(), M.suit2, sx * D.delt * 0.4, D.delt * 0.45, 0, D.delt * 1.6, D.delt * 0.5, D.delt * 1.9, 0, 0, -sx * 0.35);
        P(arm, prismGeo(ua * 0.85, ar, ar * 0.9), M.suit, 0, -ua * 0.08, 0);
        P(arm, box(), M.suit2, 0, -ua * 0.45, -ar * 0.8, ar * 1.5, ua * 0.5, 0.025);
        P(el, sph(9, 7), M.joint, 0, 0, 0, fr * 1.15, fr * 1.15, fr * 1.15);
        P(el, prismGeo(fa * 0.8, fr * 1.05, fr * 0.95), M.suit, 0, -fa * 0.08, 0);
        P(el, prismGeo(fa * 0.45, fr * 1.2, fr * 1.12), M.sec, 0, -fa * 0.5, 0);
        P(hand, box(), M.sec, 0, -0.045 * hs, 0.004, 0.075 * hs, 0.09 * hs, 0.085 * hs);
        P(hand, box(), M.joint, 0, -0.012 * hs, 0, 0.065 * hs, 0.03 * hs, 0.07 * hs);
      } else {
        // deltoid (secondary shoulder panel)
        S(sh, M.sec, sx * 0.008, 0.0, 0, D.delt * 1.08, D.delt * 0.98, D.delt * 1.05);
        // upper arm with biceps (front) / triceps (back)
        P(arm, limbGeo(ua, ar, fr * 1.05, 0.004 * mu, 0.4), M.suit, 0, -0.01, 0);
        if (mu > 0.2) {
          S(arm, M.suit, 0, -ua * 0.45, -ar * 0.42, ar * 0.72, ua * 0.27, ar * 0.62);   // biceps (local -Z = front)
          S(arm, M.suit, 0, -ua * 0.38, ar * 0.38, ar * 0.75, ua * 0.3, ar * 0.6);      // triceps
        }
        S(el, M.suit, 0, 0, 0, fr * 1.02, fr * 1.02, fr * 1.02, 0, 0, 0, sph(12, 8));  // elbow
        // forearm + glove cuff (secondary)
        P(el, limbGeo(fa, fr * 1.08, fr * 0.78, 0.006 * mu, 0.25), M.suit, 0, 0, 0);
        P(el, limbGeo(fa * 0.52, fr * 1.07, fr * 0.86, 0, 0.5), M.sec, 0, -fa * 0.46, 0);
        P(el, torus(16), M.sec, 0, -fa * 0.44, 0, fr * 1.08, fr * 1.08, fr * 1.08, Math.PI / 2);
        // fist (glove) + thumb + knuckle ridge
        S(hand, M.sec, 0, -0.045 * hs, 0.004, 0.041 * hs, 0.052 * hs, 0.049 * hs);
        S(hand, M.sec, -sx * 0.024 * hs, -0.035 * hs, 0.036 * hs, 0.016 * hs, 0.03 * hs, 0.017 * hs, 0.3, 0, 0, sph(9, 7));
        S(hand, M.sec, 0, -0.078 * hs, 0.01 * hs, 0.038 * hs, 0.02 * hs, 0.045 * hs, 0, 0, 0, sph(9, 7));
      }
    }

    // ---- legs (legX is mirrored: local -Z = world front)
    for (const [s, sx] of [['L', 1], ['R', -1]]) {
      const leg = B['leg' + s], kn = B['kn' + s], foot = B['foot' + s];
      const lr = D.legR, kr = D.kneeR, sr = D.shinR, ar = D.ankleR, th = D.thigh, sn = D.shin;
      if (robot) {
        P(leg, sph(9, 7), M.joint, 0, 0, 0, lr * 0.9, lr * 0.9, lr * 0.9);
        P(leg, prismGeo(th * 0.85, lr, kr * 1.05), M.suit, 0, -th * 0.06, 0);
        P(leg, box(), M.suit2, 0, -th * 0.45, -lr * 0.85, lr * 1.3, th * 0.55, 0.03);
        P(kn, sph(9, 7), M.joint, 0, 0, 0, kr * 1.05, kr * 1.05, kr * 1.05);
        P(kn, box(), M.sec, 0, -0.01, kr * 0.9, kr * 1.4, kr * 1.3, 0.04);
        P(kn, prismGeo(sn * 0.55, sr, sr * 0.95), M.suit, 0, -sn * 0.05, 0);
        P(kn, prismGeo(sn * 0.48, sr * 1.15, ar * 1.25), M.sec, 0, -sn * 0.52, 0);
        P(foot, box(), M.sec, 0, -D.ankle * 0.45, D.footL * 0.22, D.footW * 2.1, D.ankle * 0.9, D.footL);
        P(foot, box(), M.sole, 0, -D.ankle + 0.012, D.footL * 0.22, D.footW * 2.2, 0.024, D.footL * 1.04);
      } else {
        P(leg, limbGeo(th, lr, kr, 0.008 * (0.5 + mu * 0.5), 0.3), M.suit, 0, 0, 0);
        if (mu > 0.2) S(leg, M.suit, sx * lr * 0.12, -th * 0.4, -lr * 0.45, lr * 0.72, th * 0.3, lr * 0.55); // quads (front)
        // outer side stripe (secondary): follows the taper
        const tilt = Math.atan2(lr - kr, th);
        P(leg, box(), M.sec, sx * ((lr + kr) * 0.5 + 0.004), -th * 0.5, 0, 0.012, th * 0.9, lr * 0.55, 0, 0, sx * tilt);
        S(kn, M.suit, 0, 0, kr * 0.55, kr * 0.75, kr * 0.75, kr * 0.55, 0, 0, 0, sph(9, 7)); // knee cap
        P(kn, limbGeo(sn, sr * 1.02, ar, 0.006 * (0.5 + mu * 0.5), 0.25), M.suit, 0, 0, 0);
        if (mu > 0.2) S(kn, M.suit, 0, -sn * 0.24, -sr * 0.35, sr * 0.8, sn * 0.22, sr * 0.7); // calf (back)
        // boot (secondary) shaft + rim
        P(kn, limbGeo(sn * 0.5, sr * 1.06, ar * 1.18, 0.004, 0.2), M.sec, 0, -sn * 0.5, 0);
        P(kn, torus(16), M.sec, 0, -sn * 0.49, 0, sr * 1.04, sr * 1.04, sr * 1.04, Math.PI / 2);
        // foot
        S(foot, M.sec, 0, -D.ankle * 0.42, D.footL * 0.2, D.footW, D.ankle * 0.62, D.footL * 0.5);
        S(foot, M.sec, 0, -D.ankle * 0.1, -0.005, ar * 1.15, ar * 1.0, ar * 1.2, 0, 0, 0, sph(9, 7));
        P(foot, box(), M.sole, 0, -D.ankle + 0.011, D.footL * 0.2, D.footW * 1.9, 0.022, D.footL * 0.98);
      }
    }

    // ---- merge pending meshes: one Mesh per (bone, material)
    const byBone = new Map();
    for (const p of pending) {
      if (!byBone.has(p.bone)) byBone.set(p.bone, new Map());
      const mm = byBone.get(p.bone); if (!mm.has(p.m)) mm.set(p.m, []); mm.get(p.m).push(p);
    }
    const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), v = new THREE.Vector3(), sc = new THREE.Vector3();
    for (const [bone, mm] of byBone) {
      for (const [m, list] of mm) {
        const gs = list.map(p => {
          const g = p.g.index ? p.g.clone() : p.g.clone().setIndex([...Array(p.g.attributes.position.count).keys()]);
          g.userData = {};
          for (const name of Object.keys(g.attributes)) if (name !== 'position' && name !== 'normal' && name !== 'uv') g.deleteAttribute(name);
          if (!g.attributes.uv) g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2));
          g.clearGroups();
          m4.compose(v.set(p.x, p.y, p.z), q.setFromEuler(e.set(p.rx, p.ry, p.rz)), sc.set(p.sx, p.sy, p.sz));
          g.applyMatrix4(m4);
          return g;
        });
        let merged = gs.length === 1 ? gs[0] : mergeGeometries(gs, false);
        if (!merged) { for (const g of gs) bone.add(new THREE.Mesh(g, m)); continue; }
        if (merged !== gs[0]) for (const g of gs) g.dispose();
        merged.userData = { shared: false };
        merged.computeBoundingSphere();
        const mesh = new THREE.Mesh(merged, m); mesh.name = bone.name + '_body';
        bone.add(mesh);
      }
    }

    // ---------------- rig object
    const updaters = [];
    root.updateMatrixWorld(true);
    // natural head top (unscaled) → uniform scale to requested height
    const headTop = new THREE.Vector3(0, hc + hr * 1.06, 0); B.head.localToWorld(headTop);
    const s = height / Math.max(0.5, headTop.y);
    scaler.scale.setScalar(s);
    root.updateMatrixWorld(true);
    const headC = new THREE.Vector3(0, hc, 0); B.head.localToWorld(headC);

    rig = {
      root, bones: B, scaler, face, hair,
      body: bodyType, spec, colors: C,
      height, scale: s, headY: height, headCenterY: headC.y,
      radius: Math.min(1.3, Math.max(0.35, D.radius * Math.pow(height / D.defHeight, 0.9))),
      dims: { ...D, headCenter: hc, hipsY },
      materials: scope.list, glowMats: [], updaters,
      setTint: null, dispose: null,
    };
    root.userData.rig = rig;

    // cosmic twinkle
    if (cosmic) {
      const sm = M.suit, base = sm.emissiveIntensity;
      updaters.push((dt, t) => { if (!rig._tinted) sm.emissiveIntensity = base + Math.sin(t * 2.3) * 0.5; if (sm.emissiveMap) sm.emissiveMap.offset.y = (t * 0.01) % 1; });
    }

    // ---------------- parts (another module); guarded so a broken part never breaks the hero
    for (const part of spec.parts) {
      if (!part || !part.type) continue;
      try {
        if (typeof Parts.addPart === 'function') Parts.addPart(rig, part, C);
      } catch (err) { console.warn('[humanoid] part failed', part.type, err && err.message); }
    }
  } finally {
    endMatScope();
  }

  // collect materials (incl. ones parts created themselves) + glow list, shadows
  const shadows = !!globalThis.__NL_SHADOWS;
  const mats = new Set(rig.materials);
  rig.root.traverse(o => {
    if (!o.isMesh && !o.isPoints && !o.isLine && !o.isSprite) return;
    o.castShadow = shadows && o.isMesh; o.receiveShadow = false;
    for (const m of (Array.isArray(o.material) ? o.material : [o.material])) if (m) mats.add(m);
  });
  rig.materials = [...mats];
  rig.glowMats = rig.materials.filter(m => m.userData && m.userData.glow);

  // ---------------- tint (hit flash / freeze) & dispose
  const saved = new Map();
  rig.setTint = (hex) => {
    if (hex == null || hex === false) {
      for (const [m, o] of saved) { if (o.emissive) { m.emissive.copy(o.emissive); m.emissiveIntensity = o.ei; } else if (o.color) m.color.copy(o.color); }
      saved.clear(); rig._tinted = false; return;
    }
    const c = new THREE.Color(hex);
    // pick up materials added after build (e.g. parts creating materials lazily)
    rig.root.traverse(o => { if (o.material) for (const m of (Array.isArray(o.material) ? o.material : [o.material])) if (m && !rig.materials.includes(m)) rig.materials.push(m); });
    for (const m of rig.materials) {
      if (!saved.has(m)) saved.set(m, m.emissive ? { emissive: m.emissive.clone(), ei: m.emissiveIntensity } : (m.color ? { color: m.color.clone() } : {}));
      const o = saved.get(m);
      if (m.emissive) { m.emissive.copy(c); m.emissiveIntensity = 0.9; }
      else if (m.color && o.color) m.color.copy(o.color).lerp(c, 0.6);
    }
    rig._tinted = true;
  };
  rig.dispose = () => {
    rig.updaters.length = 0;
    const done = new Set();
    rig.root.traverse(o => {
      if (o.geometry && !(o.geometry.userData && o.geometry.userData.shared) && !done.has(o.geometry)) { done.add(o.geometry); o.geometry.dispose(); }
      if (o.material) for (const m of (Array.isArray(o.material) ? o.material : [o.material])) {
        if (!m || done.has(m) || (m.userData && m.userData.globalCached)) continue;
        done.add(m);
        for (const k of ['map', 'emissiveMap', 'alphaMap', 'normalMap']) { const t = m[k]; if (t && !(t.userData && t.userData.shared) && !done.has(t)) { done.add(t); t.dispose(); } }
        m.dispose();
      }
    });
    rig.root.parent && rig.root.parent.remove(rig.root);
  };
  return rig;
}
