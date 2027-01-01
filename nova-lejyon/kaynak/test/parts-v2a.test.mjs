// node --test test/parts-v2a.test.mjs  — parts.js v2 (parts-v2a): every PART_TYPE on real v2 rigs at every quality,
// triangle budgets, quality scaling, v2 delegation / look-alike fallback / late upgrade, material kinds, head-piece fit.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import * as Pt from '../src/models/parts.js';
import * as H from '../src/models/humanoid.js';

const COLORS = { primary: '#2d4a8a', secondary: '#c8d0dc', accent: '#ffc640', skin: '#d9a27c', glow: '#6ee8ff', hair: '#3a2416' };
const V2_LIST = `helmet_knight helmet_bug helmet_tech_full mask_oni mask_plague mask_crystal visor_band crown_spikes crown_halo_double horns_ram horns_long
ears_elf third_eye head_fins tentacle_crown skull_helm hat_wizard hood_tech armor_heavy armor_light chest_runes chest_core_tri shoulder_wings shoulder_crystal
cape_tattered cape_long cloak_feather sash harness quiver sheath_back wings_bat wings_crystal wings_butterfly wings_mech2 tail_scorpion tail_crystal back_ring
back_portal spikes_back tabard scarf_long tubes_back claws_energy arm_shield arm_drill gauntlet_big bracers_rune leg_armor boots_wing boots_spike roller_boots
tentacle_arms hammer mace halberd trident chakram twin_blades energy_bow sniper gatling cannon_shoulder wand tome_floating lantern fan_blades scythe_double
gun_blade shield_tower shield_energy fx_fire_aura fx_ice_aura fx_void_aura fx_light_rays fx_leaves fx_bubbles fx_glitch fx_sparks fx_smoke_trail fx_rings
fx_petals fx_code_rain fx_ember_float fx_star_crown`.split(/\s+/).filter(Boolean);
const UPGRADED = `helmet_full helmet_visor helmet_wolf helmet_samurai mask_eye mask_full mask_grin cape wing_cape scarf shoulder_pads shoulder_spikes chest_plate
chest_gem wings_mech wings_feather wings_energy sword katana spear staff pistol rifle bow gauntlets bracers greaves boots_armored belt`.split(/\s+/).filter(Boolean);
const BIG = /^(cape|cape_holo|wing_cape|wings_|cloak_feather|cape_)/;
const QUALS = ['low', 'medium', 'high', 'ultra'];

function tris(obj) {
  let n = 0;
  obj.traverse(o => { if (o.isMesh && o.geometry) { const g = o.geometry; n += (g.index ? g.index.count : g.attributes.position.count) / 3; } });
  return n;
}
const sum = (groups) => (groups || []).reduce((s, g) => s + tris(g), 0);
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
function run(rig, frames = 20) {
  let t = 0;
  for (let f = 0; f < frames; f++) { t += 1 / 30; rig.root.position.z += 0.08; rig.root.position.y = Math.max(0, Math.sin(f * 0.3)) * 0.5; rig.root.rotation.y = f * 0.04; rig.root.updateMatrixWorld(true); for (const u of rig.updaters) u(1 / 30, t); }
}
const bare = (body = 'athletic', q) => H.buildFromSpec({ body, height: 1.85, colors: COLORS, parts: [] }, { quality: q });
function quiet(fn) { const w = console.warn; const msgs = []; console.warn = (...a) => msgs.push(a.join(' ')); try { return fn(msgs); } finally { console.warn = w; } }
const withQ = (q, fn) => { const prev = globalThis.__NL_QUALITY; globalThis.__NL_QUALITY = q; try { return fn(); } finally { if (prev === undefined) delete globalThis.__NL_QUALITY; else globalThis.__NL_QUALITY = prev; } };

test('PART_TYPES = v1 + all v2 types, unique; PART_TYPES_V1 kept', async () => {
  await Pt.ready;
  assert.ok(Array.isArray(Pt.PART_TYPES_V1) && Pt.PART_TYPES_V1.length >= 85);
  for (const t of Pt.PART_TYPES_V1) assert.ok(Pt.PART_TYPES.includes(t), t);
  for (const t of V2_LIST) assert.ok(Pt.PART_TYPES.includes(t), 'missing v2 ' + t);
  assert.equal(new Set(Pt.PART_TYPES).size, Pt.PART_TYPES.length);
  assert.equal(Pt.PART_TYPES.length, Pt.PART_TYPES_V1.length + Pt.PART_TYPES_V2.length);
  for (const t of UPGRADED) assert.ok(Pt.PART_TYPES_V1.includes(t), t);
});

test('partQuality follows rig.quality and the global (ultra only via global)', () => {
  withQ('ultra', () => { assert.equal(Pt.partQuality({ quality: 'high' }), 'ultra'); assert.equal(Pt.partQuality({ quality: 'low' }), 'low'); assert.equal(Pt.partQuality({}), 'ultra'); });
  withQ('medium', () => assert.equal(Pt.partQuality({}), 'medium'));
  withQ(undefined, () => assert.equal(Pt.partQuality({ quality: 'bogus' }), 'high'));
});

test('every PART_TYPE on a real v2 rig at every quality: no throw, attaches, finite, triangle budget', async () => {
  await H.ready; await Pt.ready;
  const report = {};
  quiet(() => {
    for (const q of QUALS) withQ(q, () => {
      for (const type of Pt.PART_TYPES) {
        const rig = bare(type.length % 2 ? 'athletic' : 'brute');
        const groups = Pt.addPart(rig, { type, side: 'L' }, COLORS);
        assert.ok(Array.isArray(groups) && groups.length > 0, `${q}:${type} attached nothing`);
        const entry = rig.partGroups[rig.partGroups.length - 1];
        const n = sum(groups);
        const mine = Pt.PART_TYPES_V1.includes(type) || (entry && entry.alias);
        if (mine) {
          const lim = BIG.test(type) ? 5000 : 3000;
          assert.ok(n <= lim, `${q}:${type}: ${n} tris > ${lim}`);
        }
        if (q === 'high' || q === 'low') (report[type] = report[type] || {})[q] = n;
        run(rig, 12);
        assertFinite(rig.root, q + ':' + type);
        rig.setTint('#ff0000'); rig.setTint(null);
        rig.dispose();
      }
    });
  });
  // low quality is cheaper than high for every rebuilt part
  for (const t of UPGRADED) assert.ok(report[t].low < report[t].high, `${t}: low ${report[t].low} !< high ${report[t].high}`);
});

test('pairs / both hands / options / bad input never throw', async () => {
  await Pt.ready;
  quiet((msgs) => {
    const rig = bare('beast', 'medium');
    for (const type of UPGRADED) {
      const g = Pt.addPart(rig, { type, side: 'both', size: 1.4, glow: true, color: '#ff3366' }, COLORS);
      assert.ok(g && g.length, type);
    }
    assert.equal(Pt.addPart(rig, { type: 'nope_part' }, COLORS), null);
    assert.equal(Pt.addPart(null, { type: 'sword' }), null);
    assert.equal(Pt.addPart(rig, null), null);
    assert.ok(Pt.addPart(rig, { type: 'helmet_full', size: NaN }, {}));
    assert.ok(msgs.length >= 1);
    run(rig, 30);
    assertFinite(rig.root, 'options');
    assert.ok(rig.weaponGroups && rig.weaponGroups.R && rig.weaponGroups.L, 'both weapon groups exposed');
    rig.dispose();
  });
});

test('v2 types: parts2 when present, else v1 look-alike; look-alikes are upgraded when parts2 arrives', async () => {
  await Pt.ready;
  const real = Pt._setPeersForTest().parts2;
  try {
    quiet(() => {
      // parts2 missing → look-alike, element-tinted fx
      Pt._setPeersForTest({ parts2: null, loaded: true });
      const rig = bare('athletic', 'high');
      const g = Pt.addPart(rig, { type: 'fx_fire_aura' }, COLORS);
      assert.ok(g && g.length, 'fx_fire_aura fallback');
      assert.equal(rig.partGroups.at(-1).alias, 'aura');
      const hammer = Pt.addPart(rig, { type: 'hammer' }, COLORS);
      assert.ok(hammer && hammer.length && rig.weaponGroups.R, 'hammer fallback is a held weapon');
      rig.dispose();

      // parts2 still loading → look-alike now, real part once it is loaded (alias removed, its updaters dropped)
      Pt._setPeersForTest({ parts2: null, loaded: false });
      const rig2 = bare('athletic', 'high');
      const alias = Pt.addPart(rig2, { type: 'wings_bat' }, COLORS);
      const nUpd = rig2.updaters.length;
      assert.ok(alias.length && alias[0].parent);
      let called = 0;
      const mock = { addPart2(r, part) { called++; const grp = new THREE.Group(); grp.name = 'p2:' + part.type; grp.add(new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.1, 0.1), new THREE.MeshStandardMaterial())); r.bones.chest.add(grp); return [grp]; } };
      Pt._setPeersForTest({ parts2: mock, loaded: true });
      assert.equal(called, 1);
      assert.equal(alias[0].parent, null, 'look-alike removed');
      assert.ok(rig2.updaters.length < nUpd, 'look-alike updaters removed');
      assert.ok(rig2.root.getObjectByName('p2:wings_bat'), 'real v2 part attached');
      assert.equal(rig2.partGroups.at(-1).alias, null);
      // with parts2 loaded, addPart delegates directly
      const direct = Pt.addPart(rig2, { type: 'mace' }, COLORS);
      assert.equal(called, 2); assert.equal(direct[0].name, 'p2:mace');
      // parts2 returning nothing → look-alike
      Pt._setPeersForTest({ parts2: { addPart2: () => null }, loaded: true });
      assert.ok(Pt.addPart(rig2, { type: 'trident' }, COLORS).length);
      assert.equal(rig2.partGroups.at(-1).alias, 'spear');
      run(rig2, 10); assertFinite(rig2.root, 'upgrade');
      rig2.dispose();
    });
  } finally { Pt._setPeersForTest({ parts2: real, loaded: true }); }
});

test('material kinds, visor glass, emissive accents on high quality', async () => {
  await Pt.ready;
  const rig = H.buildFromSpec({ body: 'athletic', height: 1.85, colors: COLORS, parts: [{ type: 'helmet_full' }, { type: 'cape' }, { type: 'sword' }, { type: 'helmet_visor' }] }, { quality: 'high' });
  const byName = {};
  rig.root.traverse(o => { if (o.isMesh) byName[o.name] = o; });
  assert.equal(byName.helmet_full_main.material.userData.kind, 'metal');
  assert.ok(byName.helmet_full_glow.material.userData.glow, 'helmet visor slit glows');
  assert.ok(byName.helmet_visor_visor.material.transparent, 'visor is glass');
  assert.ok(byName.sword_glow && byName.sword_grip, 'sword has rune strip and wrapped grip');
  assert.ok(rig.glowMats.length > 0);
  assert.ok(rig.faceHidden, 'full helmet hides the face');
  rig.dispose();
});

test('helmet shells and full masks enclose the v2 head (every body type)', async () => {
  await H.ready; await Pt.ready;
  for (const body of H.BODY_TYPES) for (const type of ['helmet_full', 'mask_full']) {
    const rig = H.buildFromSpec({ body, height: 1.85, colors: COLORS, parts: [{ type }] }, { quality: 'medium' });
    rig.root.updateMatrixWorld(true);
    const head = rig.bones.head, inv = new THREE.Matrix4().copy(head.matrixWorld).invert(), c = new THREE.Vector3(0, rig.dims.headCenter, 0);
    const pts = (pred) => { const out = []; rig.root.traverse(o => { if (o.isMesh && pred(o)) { const p = o.geometry.attributes.position; for (let i = 0; i < p.count; i += 2) out.push(new THREE.Vector3().fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld).applyMatrix4(inv).sub(c)); } }); return out; };
    let skin = pts(o => o.parent === head && o.name === 'head_body');
    if (rig.skinned) { // skinned body: the head surface is the rest-frame head probe (head-bone space already)
      const pr = rig.bodyProbe('head')[0].geometry.attributes.position; skin = [];
      for (let i = 0; i < pr.count; i++) skin.push(new THREE.Vector3().fromBufferAttribute(pr, i).sub(c));
    }
    const shell = pts(o => o.name === type + '_main');
    assert.ok(skin.length > 50 && shell.length > 50, body + ':' + type + ' meshes');
    const sn = shell.map(v => v.clone().normalize()), sl = shell.map(v => v.length());
    let worst = 0;
    for (const v of skin) {
      const d = v.clone().normalize();
      if (type === 'mask_full' && d.z < 0.55) continue;
      let best = -2, bi = -1; for (let k = 0; k < sn.length; k++) { const dd = sn[k].dot(d); if (dd > best) { best = dd; bi = k; } }
      if (best < 0.996) continue;
      if (body === 'robot' && d.y > 0.8) continue; // robot antenna stub
      worst = Math.max(worst, v.length() - sl[bi]);
    }
    assert.ok(worst < 0.006, `${body}:${type} skin pokes through by ${(worst * 1000).toFixed(1)} mm`);
    rig.dispose();
  }
});
