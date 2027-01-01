// node --test test/parts-v2b.test.mjs — v2 part types (src/models/parts2.js) on real humanoid rigs.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { PART_TYPES_V2, addPart2, PART_TRI_BUDGET } from '../src/models/parts2.js';
import { buildFromSpec } from '../src/models/humanoid.js';

const CONTRACT_V2 = `helmet_knight helmet_bug helmet_tech_full mask_oni mask_plague mask_crystal visor_band crown_spikes
crown_halo_double horns_ram horns_long ears_elf third_eye head_fins tentacle_crown skull_helm hat_wizard hood_tech
armor_heavy armor_light chest_runes chest_core_tri shoulder_wings shoulder_crystal cape_tattered cape_long cloak_feather sash harness
quiver sheath_back wings_bat wings_crystal wings_butterfly wings_mech2 tail_scorpion tail_crystal back_ring back_portal spikes_back
tabard scarf_long tubes_back claws_energy arm_shield arm_drill gauntlet_big bracers_rune leg_armor boots_wing boots_spike
roller_boots tentacle_arms hammer mace halberd trident chakram twin_blades energy_bow sniper gatling cannon_shoulder
wand tome_floating lantern fan_blades scythe_double gun_blade shield_tower shield_energy fx_fire_aura fx_ice_aura fx_void_aura
fx_light_rays fx_leaves fx_bubbles fx_glitch fx_sparks fx_smoke_trail fx_rings fx_petals fx_code_rain fx_ember_float fx_star_crown`.split(/\s+/).filter(Boolean);

const COLORS = { primary: '#2d4a8a', secondary: '#c8d0dc', accent: '#ffc640', skin: '#d9a27c', glow: '#6ee8ff', hair: '#3a2416' };
const rigOf = (quality = 'high', body = 'athletic') => buildFromSpec({ body, height: 1.85, colors: COLORS, parts: [] }, { quality });

/** Triangles of a part's wrapper groups (instanced meshes count every instance). */
function partTris(groups) {
  let n = 0;
  for (const g of groups) g.traverse(o => {
    if (!o.isMesh || !o.geometry) return;
    const geo = o.geometry, t = (geo.index ? geo.index.count : (geo.attributes.position?.count || 0)) / 3;
    n += t * (o.isInstancedMesh ? o.count : 1);
  });
  return n;
}
function drawables(groups) { let n = 0; for (const g of groups) g.traverse(o => { if (o.isMesh || o.isPoints || o.isLine) n++; }); return n; }
function assertFinite(groups, type) {
  for (const g of groups) g.traverse(o => {
    for (const k of ['x', 'y', 'z']) { assert.ok(Number.isFinite(o.position[k]), `${type}: position NaN on ${o.name}`); assert.ok(Number.isFinite(o.rotation[k]), `${type}: rotation NaN on ${o.name}`); assert.ok(Number.isFinite(o.scale[k]), `${type}: scale NaN on ${o.name}`); }
    const p = o.geometry?.attributes?.position;
    if (p) for (let i = 0; i < p.array.length; i++) if (!Number.isFinite(p.array[i])) assert.fail(`${type}: NaN vertex in ${o.name}`);
    if (o.isInstancedMesh) { const a = o.instanceMatrix.array; for (let i = 0; i < a.length; i++) if (!Number.isFinite(a[i])) assert.fail(`${type}: NaN instance matrix in ${o.name}`); }
  });
}
function run(rig, frames = 40) {
  let t = 0;
  for (let f = 0; f < frames; f++) {
    t += 0.05;
    rig.root.position.set(f * 0.08, f > 20 ? (f - 20) * 0.05 : 0, Math.sin(f) * 0.05); // move so trackers see velocity
    rig.root.updateMatrixWorld(true);
    for (const u of rig.updaters) u(0.05, t);
  }
  rig.root.updateMatrixWorld(true);
}

test('PART_TYPES_V2 is exactly the CONTRACT_V2 §2 list', () => {
  assert.equal(PART_TYPES_V2.length, CONTRACT_V2.length);
  assert.deepEqual([...PART_TYPES_V2].sort(), [...CONTRACT_V2].sort());
  assert.equal(new Set(PART_TYPES_V2).size, PART_TYPES_V2.length);
});

test('every v2 type builds on a real humanoid rig, animates without NaN, stays in budget', () => {
  const warn = console.warn; const warnings = []; console.warn = (...a) => warnings.push(a.join(' '));
  const report = [];
  try {
    for (const type of PART_TYPES_V2) {
      const rig = rigOf('high');
      const before = rig.updaters.length;
      const g = addPart2(rig, { type, color: type.startsWith('fx_') ? 'glow' : undefined }, COLORS);
      assert.ok(g && g.isObject3D, `${type}: returned a group`);
      const groups = g.userData.partGroups;
      assert.ok(Array.isArray(groups) && groups.length >= 1, `${type}: wrappers listed`);
      for (const w of groups) assert.ok(w.parent, `${type}: wrapper attached to a bone`);
      assert.ok(drawables(groups) > 0, `${type}: has something to draw`);
      const tris = partTris(groups);
      assert.ok(tris <= PART_TRI_BUDGET(type), `${type}: ${tris} tris > budget ${PART_TRI_BUDGET(type)}`);
      run(rig);
      assertFinite(groups, type);
      report.push([type, Math.round(tris), rig.updaters.length - before]);
      rig.dispose();
    }
  } finally { console.warn = warn; }
  const failed = warnings.filter(w => /parts2/.test(w));
  assert.deepEqual(failed, [], 'no build failures: ' + failed.join(' | '));
  const animated = report.filter(r => r[2] > 0).map(r => r[0]);
  for (const t of PART_TYPES_V2.filter(t => t.startsWith('fx_'))) assert.ok(animated.includes(t), `${t} is animated`);
  for (const t of ['wings_bat', 'wings_crystal', 'wings_butterfly', 'wings_mech2', 'tentacle_crown', 'tentacle_arms', 'back_portal', 'lantern', 'tail_scorpion', 'gatling', 'arm_drill'])
    assert.ok(animated.includes(t), `${t} is animated`);
  if (process.env.PARTS_REPORT) console.log(report.map(r => r.join(':')).join('  '));
});

test('low quality is cheaper than high, and works on every body type', () => {
  const warn = console.warn; console.warn = () => {};
  try {
    let hi = 0, lo = 0;
    for (const type of PART_TYPES_V2) {
      const a = rigOf('high'), b = rigOf('low');
      hi += partTris(addPart2(a, { type }, COLORS).userData.partGroups);
      lo += partTris(addPart2(b, { type }, COLORS).userData.partGroups);
      a.dispose(); b.dispose();
    }
    assert.ok(lo < hi * 0.8, `low ${lo} should be well under high ${hi}`);
    for (const body of ['slim', 'heavy', 'brute', 'giant', 'cosmic', 'beast', 'robot']) {
      const rig = rigOf('medium', body);
      for (const type of PART_TYPES_V2) assert.ok(addPart2(rig, { type, size: 1.2 }, COLORS), `${body}/${type}`);
      run(rig, 8);
      rig.root.traverse(o => { for (const k of ['x', 'y', 'z']) assert.ok(Number.isFinite(o.position[k]) && Number.isFinite(o.rotation[k]), `${body}: NaN`); });
      rig.dispose();
    }
  } finally { console.warn = warn; }
});

test('sides, weapons, muzzles and face hiding', () => {
  const rig = rigOf('high');
  assert.equal(addPart2(rig, { type: 'wings_bat' }, COLORS).userData.partGroups.length, 2, 'wings are a pair');
  assert.equal(addPart2(rig, { type: 'horns_ram', side: 'L' }, COLORS).userData.partGroups.length, 1);
  const tb = addPart2(rig, { type: 'twin_blades' }, COLORS);
  assert.equal(tb.userData.partGroups.length, 2, 'twin blades default to both hands');
  assert.ok(rig.weaponGroups.R && rig.weaponGroups.L);
  const sh = addPart2(rig, { type: 'shield_tower' }, COLORS);
  let p = sh; while (p && !/^el|^fore/.test(p.name)) p = p.parent;
  assert.ok(p && p.name === 'elL', 'tower shield defaults to the left forearm');
  addPart2(rig, { type: 'cannon_shoulder' }, COLORS);
  assert.ok(rig.muzzles && rig.muzzles.R, 'shoulder cannon muzzle');
  const r2 = rigOf('high');
  addPart2(r2, { type: 'helmet_knight' }, COLORS);
  assert.ok(r2.faceHidden, 'closed helmet hides the face');
  rig.dispose(); r2.dispose();
});

test('robust: unknown types, bad rigs, bad sizes never throw', () => {
  const warn = console.warn; console.warn = () => {};
  try {
    const rig = rigOf('low');
    assert.equal(addPart2(rig, { type: 'nope_part' }, COLORS), null);
    assert.equal(addPart2(null, { type: 'hammer' }, COLORS), null);
    assert.equal(addPart2({}, { type: 'hammer' }, COLORS), null);
    assert.equal(addPart2(rig, null, COLORS), null);
    assert.ok(addPart2(rig, { type: 'fx_rings', size: NaN, color: '#zzzzzz' }, null));
    // minimal rig without dims / scaler / updaters
    const root = new THREE.Group(), head = new THREE.Object3D(), chest = new THREE.Object3D(); root.add(chest); chest.add(head);
    const bare = { root, bones: { head, chest, hips: chest }, height: 1.8 };
    for (const type of PART_TYPES_V2) addPart2(bare, { type }, COLORS);
    for (const u of bare.updaters) u(0.016, 1);
    rig.dispose();
  } finally { console.warn = warn; }
});

test('end-to-end through parts.js delegation + per-rig tint isolation', async () => {
  const Parts = await import('../src/models/parts.js');
  await Parts.ready?.catch?.(() => {});
  const warn = console.warn; console.warn = () => {};
  try {
    const spec = { body: 'athletic', height: 1.9, colors: COLORS, parts: [{ type: 'helmet_knight' }, { type: 'wings_bat' }, { type: 'hammer' }, { type: 'fx_fire_aura' }, { type: 'cape_long' }] };
    const a = buildFromSpec(spec, { quality: 'high' }), b = buildFromSpec(spec, { quality: 'high' });
    const v2 = (a.partGroups || []).filter(e => e.v2 || PART_TYPES_V2.includes(e.type));
    assert.ok(v2.length >= 5, 'v2 parts registered on the rig');
    assert.ok(v2.every(e => !e.alias), 'real v2 parts, not v1 look-alikes');
    assert.ok(a.weaponGroups && a.weaponGroups.R, 'hammer in the right hand');
    run(a, 10);
    // tint one rig: the other keeps its colours
    const snap = (rig) => rig.materials.map(m => (m.emissive ? m.emissive.getHex() : m.color ? m.color.getHex() : 0));
    const before = snap(b);
    a.setTint('#ff0000');
    assert.deepEqual(snap(b), before, 'tint does not bleed into another rig');
    a.setTint(null);
    a.dispose(); b.dispose();
  } finally { console.warn = warn; }
});
