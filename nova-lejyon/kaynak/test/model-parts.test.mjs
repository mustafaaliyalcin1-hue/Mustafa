// node --test test/model-parts.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { PART_TYPES, addPart } from '../src/models/parts.js';

const CONTRACT_TYPES = `helmet_full helmet_visor helmet_wolf helmet_samurai mask_eye mask_full mask_grin hood crown horns halo
clock_halo antenna fox_ears hair_long hair_spiky hair_bun beard goggles flame_head crystal_head
chest_plate chest_gem shoulder_pads shoulder_spikes shoulder_rockets cape cape_holo wing_cape scarf belt
backpack jetpack wings_mech wings_feather wings_energy tail fur_collar spine_crystals lab_coat robe samurai_armor plates_orbit nebula_body
gauntlets boxing_gloves bracers arm_cannon rope_launchers boots_armored jet_boots greaves knee_spikes hoverboard
sword katana greatsword void_sword axe glaive spear banner_spear staff time_staff bow pistol rifle daggers whip chain yoyo disc_shield orb book scythe batons
eyes_glow glow_lines aura runes_orbit orbit_orbs electric_arcs crystal_shards lava_cracks water_body light_prism stars_sparkle`.split(/\s+/).filter(Boolean);

const COLORS = { primary: '#2d4a8a', secondary: '#c8d0dc', accent: '#ffc640', skin: '#d9a27c', glow: '#6ee8ff', hair: '#3a2416' };

/** Minimal 1.85 m rig: hips y=1.0, chest 1.35, head 1.7, shoulders ±0.22, hands ≈0.8, feet 0 (arms/legs under mirror nodes like humanoid). */
function fakeRig() {
  const root = new THREE.Group();
  const node = (name, parent, x = 0, y = 0, z = 0) => { const o = new THREE.Object3D(); o.name = name; o.position.set(x, y, z); parent.add(o); return o; };
  const B = {};
  B.hips = node('hips', root, 0, 1.0, 0);
  B.spine = node('spine', B.hips, 0, 0.12, 0);
  B.chest = node('chest', B.spine, 0, 0.23, 0);         // y = 1.35
  B.neck = node('neck', B.chest, 0, 0.25, 0);
  B.head = node('head', B.neck, 0, 0.1, 0);              // y = 1.70
  const legMirror = node('legMirror', B.hips); legMirror.scale.z = -1;
  for (const [s, sx] of [['L', 1], ['R', -1]]) {
    B['sh' + s] = node('sh' + s, B.chest, sx * 0.22, 0.15, 0);
    const am = node('am' + s, B['sh' + s]); am.scale.z = -1;
    B['arm' + s] = node('arm' + s, am);
    B['el' + s] = node('el' + s, B['arm' + s], 0, -0.3, 0); B['el' + s].scale.z = -1;
    B['hand' + s] = node('hand' + s, B['el' + s], 0, -0.4, 0); // y ≈ 0.80
    B['weapon' + s] = node('weapon' + s, B['hand' + s], 0, -0.05, 0);
    B['leg' + s] = node('leg' + s, legMirror, sx * 0.1, -0.05, 0);
    B['kn' + s] = node('kn' + s, B['leg' + s], 0, -0.45, 0); B['kn' + s].scale.z = -1;
    B['foot' + s] = node('foot' + s, B['kn' + s], 0, -0.5, 0); // y = 0
  }
  return { root, bones: B, height: 1.85, radius: 0.45, headY: 1.85, materials: [], glowMats: [], updaters: [], colors: COLORS };
}

function tris(obj) {
  let n = 0;
  obj.traverse(o => { if (o.isMesh && o.geometry) { const g = o.geometry; n += (g.index ? g.index.count : g.attributes.position.count) / 3; } });
  return n;
}
function assertFinite(root, label) {
  root.updateMatrixWorld(true);
  const v = new THREE.Vector3();
  root.traverse(o => {
    v.setFromMatrixPosition(o.matrixWorld);
    assert.ok(Number.isFinite(v.x + v.y + v.z), `${label}: NaN world position on ${o.name}`);
    if ((o.isMesh || o.isPoints || o.isLine) && o.geometry) {
      const a = o.geometry.attributes.position.array;
      for (let i = 0; i < a.length; i++) if (!Number.isFinite(a[i])) assert.fail(`${label}: NaN vertex in ${o.name}`);
    }
  });
}
const BIG = new Set(['cape', 'cape_holo', 'wing_cape', 'wings_mech', 'wings_feather', 'wings_energy']);

test('PART_TYPES covers the contract', () => {
  for (const t of CONTRACT_TYPES) assert.ok(PART_TYPES.includes(t), 'missing ' + t);
  assert.equal(new Set(PART_TYPES).size, PART_TYPES.length);
});

test('every part builds on a fake rig without NaN and within triangle budget', () => {
  for (const type of PART_TYPES) {
    const rig = fakeRig();
    const groups = addPart(rig, { type, side: 'both' }, COLORS);
    assert.ok(Array.isArray(groups) && groups.length > 0, type + ' attached nothing');
    const total = groups.reduce((s, g) => s + tris(g), 0);
    const sides = new Set(groups.map(g => g.scale.x < 0 ? 'R' : 'L')).size || 1;
    const per = total / sides, lim = BIG.has(type) ? 5000 : 3000;
    assert.ok(per <= lim, `${type}: ${per} tris > ${lim}`);
    // run updaters while moving/turning the rig
    let t = 0;
    for (let f = 0; f < 40; f++) { const dt = 1 / 60; t += dt; rig.root.position.z += 0.1; rig.root.rotation.y = f * 0.05; rig.root.updateMatrixWorld(true); for (const u of rig.updaters) u(dt, t); }
    assertFinite(rig.root, type);
  }
});

test('glow / options / bad input never throw', () => {
  const rig = fakeRig();
  const warn = console.warn; let warned = 0; console.warn = () => { warned++; };
  try {
    assert.equal(addPart(rig, { type: 'not_a_part' }, COLORS), null);
    assert.equal(addPart(null, { type: 'sword' }), null);
    assert.equal(addPart(rig, null), null);
    addPart(rig, { type: 'sword', side: 'L', glow: true, color: '#ff0044', size: 1.5 }, COLORS);
    addPart(rig, { type: 'helmet_full', size: NaN }, {});
    addPart(rig, { type: 'cape', color: 'accent' }, undefined);
  } finally { console.warn = warn; }
  assert.ok(warned >= 1);
  assert.ok(rig.weaponGroups && rig.weaponGroups.L, 'weapon group exposed');
  assertFinite(rig.root, 'options');
});

test('all parts on real humanoid rigs (every body type) when available', async () => {
  let H;
  try { H = await import('../src/models/humanoid.js'); } catch (e) { return; }
  if (!H.buildFromSpec) return;
  const bodies = H.BODY_TYPES || ['athletic'];
  for (const body of bodies) {
    const groupsOf = (list) => H.buildFromSpec({ body, height: 1.9, colors: COLORS, parts: list.map(type => ({ type, side: 'both' })) });
    // split in chunks so one hero isn't absurd
    for (let i = 0; i < PART_TYPES.length; i += 12) {
      const rig = groupsOf(PART_TYPES.slice(i, i + 12));
      let t = 0;
      for (let f = 0; f < 20; f++) { t += 1 / 30; rig.root.position.x += 0.05; rig.root.updateMatrixWorld(true); for (const u of rig.updaters) u(1 / 30, t); }
      assertFinite(rig.root, body + ':' + i);
      rig.setTint && rig.setTint('#ff0000'); rig.setTint && rig.setTint(null);
      rig.dispose && rig.dispose();
    }
  }
});
