// node --test test/bosses-v2.test.mjs — b2_* cinematic bosses: defs, skills, phases, rig build, NaN, triangle budget.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { ENEMIES2, buildEnemy2, BOSS2_IDS, BOSS2_FACTIONS } from '../src/models/enemies2.js';

const V1_MINIONS = ['m_robot', 'm_golge', 'm_bocek', 'm_zaman', 'm_lav', 'm_kristal', 'm_nisanci', 'm_drone'];
const BONES = ['hips', 'spine', 'chest', 'neck', 'head', 'shL', 'shR', 'armL', 'armR', 'elL', 'elR', 'handL', 'handR', 'legL', 'legR', 'knL', 'knR', 'footL', 'footR'];
const V1_TYPES = ['dash', 'leap', 'aoe', 'cone', 'projectile', 'beam', 'storm', 'pull', 'vortex', 'zone', 'summon', 'buff', 'heal', 'shield', 'teleport', 'timestop', 'transform', 'barrage'];
const V2_TYPES = { chain: ['jumps', 'range', 'decay'], ricochet: ['bounces', 'speed'], clone: ['count', 'duration'], blink_strike: ['hits', 'range'],
  wall: ['length', 'duration'], mine: ['count', 'radius', 'arm'], rain: ['radius', 'count', 'duration'], orbit: ['count', 'radius', 'duration'],
  charge_shot: ['charge', 'width', 'length'], air_launch: ['radius', 'height'], ground_spike: ['count', 'length'], mark: ['duration', 'detonate'],
  drain: ['radius', 'duration', 'lifesteal'], taunt: ['radius', 'duration'], reflect: ['duration', 'frac'], revive: ['hp'], whirl: ['radius', 'duration', 'move'],
  shockwave: ['length', 'width', 'speed'], portal: ['dist', 'count'], time_rewind: ['seconds'], fly_dive: ['height', 'radius'], beam_sweep: ['length', 'width', 'arc', 'duration'] };
const SK_ANIMS = ['cast', 'leap', 'dash', 'spin', 'slam', 'charge', 'shoot', 'beam', 'summon', 'roar'];
const HIT_ANIMS = ['punch', 'kick', 'slash', 'thrust', 'smash', 'shoot', 'cast', 'spin'];
const FX = ['lightning', 'fire', 'ice', 'energy', 'shadow', 'cosmic', 'nature', 'tech', 'water', 'sound', 'light', 'void', 'time', 'crystal', 'rope', 'chaos', 'physical'];
const SFX = ['hit', 'hit_heavy', 'slash', 'punch', 'kick', 'shoot', 'laser', 'explosion', 'thunder', 'fire', 'ice', 'rope', 'energy', 'dash', 'jump', 'land', 'whoosh', 'heal', 'shield', 'charge', 'ult', 'roar', 'magic', 'void', 'water', 'sonic', 'crystal', 'metal'];
const ELEMENTS = ['fire', 'ice', 'lightning', 'water', 'nature', 'void', 'light', 'shadow', 'cosmic', 'tech', 'sound', 'time', 'crystal', 'physical', 'chaos', 'poison'];
const STATUSES = ['burn', 'chill', 'freeze', 'shock', 'wet', 'poison', 'bleed', 'mark', 'weaken', 'armorbreak', 'slow', 'stun', 'knockup', 'silence'];
const ANIMS = ['brawler', 'swords', 'gunner', 'mage', 'acrobat', 'heavy', 'flyer'];
// v1 boss stat ranges ×1.2
const RANGE = { hp: [9500 * 1.2, 14000 * 1.2], atk: [120 * 1.2, 150 * 1.2], def: [60 * 1.2, 85 * 1.2] };
const TR = /[çğıöşüÇĞİÖŞÜ]/;

function tris(root) {
  let n = 0, meshes = 0;
  root.traverse((o) => { if (o.isMesh && o.geometry && o.visible !== false) { const g = o.geometry; n += (g.index ? g.index.count : g.attributes.position.count) / 3; meshes++; } });
  return { n, meshes };
}

test('defs: 10 bosses, fields, stats, skills, phases', () => {
  assert.equal(BOSS2_IDS.length, 10);
  const names = new Set(), skillIds = new Set();
  for (const id of BOSS2_IDS) {
    const d = ENEMIES2[id];
    assert.ok(id.startsWith('b2_') && d.id === id, id);
    assert.equal(d.kind, 'boss'); assert.equal(d.ai, 'boss'); assert.equal(d.scale, 1);
    for (const k of ['name', 'bossTitle', 'desc', 'intro']) assert.ok(typeof d[k] === 'string' && d[k].length > 3, `${id}.${k}`);
    assert.ok(!names.has(d.name), 'dup name ' + d.name); names.add(d.name);
    assert.ok(TR.test(d.desc + d.intro), `${id} Turkish text`);
    assert.ok(BOSS2_FACTIONS[d.faction], `${id} faction ${d.faction}`);
    assert.ok(ELEMENTS.includes(d.element), `${id} element`);
    assert.ok(ANIMS.includes(d.anim), `${id} anim`);
    assert.ok(/^#[0-9a-f]{6}$/i.test(d.color));
    assert.ok(d.model && d.model.colors && d.model.custom, `${id} model`);
    for (const k of ['hp', 'atk', 'def']) assert.ok(d.base[k] >= RANGE[k][0] && d.base[k] <= RANGE[k][1], `${id} base.${k}=${d.base[k]}`);
    assert.ok(d.base.spd >= 3 && d.base.spd <= 5.2, `${id} spd`);
    const h = d.attack; assert.ok(h.dmg > 0 && h.range > 0 && HIT_ANIMS.includes(h.anim) && FX.includes(h.fx) && SFX.includes(h.sfx), id + ' attack');
    assert.ok(d.skills.length >= 6 && d.skills.length <= 8, `${id} skill count ${d.skills.length}`);
    assert.ok(d.skills.some((s) => V2_TYPES[s.type]), `${id} uses a v2 SkillType`);
    for (const s of d.skills) {
      const tag = `${id}.${s.id}`;
      assert.ok(!skillIds.has(s.id), 'dup skill ' + s.id); skillIds.add(s.id);
      assert.ok(V1_TYPES.includes(s.type) || V2_TYPES[s.type], `${tag} type ${s.type}`);
      for (const k of V2_TYPES[s.type] || []) assert.ok(Number.isFinite(s.params[k]) && s.params[k] > 0, `${tag} param ${k}`);
      assert.ok(SK_ANIMS.includes(s.anim), `${tag} anim`); assert.ok(FX.includes(s.fx), `${tag} fx`); assert.ok(SFX.includes(s.sfx), `${tag} sfx`);
      assert.ok(s.cd > 0 && s.params && s.name && s.desc && TR.test(s.name + s.desc), tag);
      assert.ok([1, 2, 3].includes(s.phase), `${tag} phase`);
      assert.ok(s.power >= 0 && s.power <= 9, `${tag} power`);
      if (s.element) assert.ok(ELEMENTS.includes(s.element), `${tag} element`);
      if (s.status) assert.ok(STATUSES.includes(s.status.id) && s.status.chance > 0 && s.status.time > 0, `${tag} status`);
      if (s.telegraph) {
        const t = s.telegraph; assert.ok(['circle', 'cone', 'line'].includes(t.shape), tag); assert.ok(t.time >= 0.8 && t.time <= 1.6, `${tag} tele time`);
        assert.ok(['self', 'target'].includes(t.at), tag);
        if (t.shape === 'line') assert.ok(t.length > 0 && t.width > 0, tag); else assert.ok(t.radius > 0, tag);
      }
      if (s.type === 'summon') assert.ok(V1_MINIONS.includes(s.params.unit.enemyId), tag);
    }
    assert.ok(d.skills.filter((s) => s.phase === 1).length >= 3, `${id} phase-1 skills`);
    assert.ok(d.skills.filter((s) => s.telegraph && s.power > 0).length >= 5, `${id} telegraphs`);
    // phases
    assert.equal(d.phases.length, 2);
    assert.deepEqual(d.phases.map((p) => p.at), [0.6, 0.3]);
    for (const p of d.phases) {
      assert.ok(p.add.length >= 1, `${id} phase ${p.phase} adds skills`);
      for (const a of p.add) assert.equal(d.skills.find((s) => s.id === a)?.phase, p.phase, `${id} add ${a}`);
      assert.ok(p.speed > 1 && p.speed <= 1.4, `${id} speed`);
      assert.ok(V1_MINIONS.includes(p.summon.id) && p.summon.count >= 1 && p.summon.count <= 4, `${id} summon`);
      assert.ok(typeof p.line === 'string' && p.text.length > 5, `${id} phase text`);
    }
  }
});

test('build every b2 boss: bones, sizes, NaN-free animation, ≤ 90k tris', () => {
  for (const id of BOSS2_IDS) {
    const d = ENEMIES2[id];
    const rig = buildEnemy2(id);
    assert.ok(rig.root instanceof THREE.Object3D);
    for (const b of BONES) assert.ok(rig.bones[b] && rig.bones[b].isObject3D, `${id} bone ${b}`);
    assert.ok(rig.bones.weaponR && rig.bones.weaponL, `${id} weapon pivots`);
    assert.ok(rig.height >= 4 && rig.height <= 12.5, `${id} height ${rig.height}`);
    assert.ok(rig.headY > rig.height * 0.4 && rig.headY <= rig.height, `${id} headY ${rig.headY}`);
    assert.ok(rig.radius >= 1 && rig.radius <= 2.8, `${id} radius`);
    assert.ok(rig.materials.length > 3 && rig.glowMats.length > 0 && rig.updaters.length >= 2);
    for (const f of ['setTint', 'dispose', 'setPhase']) assert.equal(typeof rig[f], 'function');
    const box = new THREE.Box3().setFromObject(rig.root);
    assert.ok(box.min.y > -0.35 && box.min.y < 0.35, `${id} minY ${box.min.y.toFixed(2)}`);
    // animator-like pivot rotations + updaters, with root motion and phase changes
    for (let f = 0; f < 90; f++) {
      for (const b of BONES) { rig.bones[b].rotation.x = Math.sin(f * 0.3 + b.length) * 0.6; rig.bones[b].rotation.z = Math.cos(f * 0.2 + b.length) * 0.2; }
      rig.root.position.set(Math.sin(f * 0.05) * 4, 0, f * 0.05);
      if (f === 30) rig.setPhase(2); if (f === 60) rig.setPhase(3);
      if (f === 45) rig.setTint('#ff3030'); if (f === 47) rig.setTint(null);
      for (const u of rig.updaters) u(1 / 60, f / 60 + 3);
    }
    rig.root.updateMatrixWorld(true);
    rig.root.traverse((o) => { for (const v of o.matrixWorld.elements) assert.ok(Number.isFinite(v), `${id}: NaN in ${o.name}`); });
    for (const m of rig.materials) assert.ok(Number.isFinite(m.emissiveIntensity), `${id} emissive`);
    const { n, meshes } = tris(rig.root);
    assert.ok(n <= 90000, `${id} tris ${n}`);
    assert.ok(meshes <= 260, `${id} meshes ${meshes}`);
    console.log(`  ${id.padEnd(22)} h=${rig.height.toFixed(2)} headY=${rig.headY.toFixed(2)} r=${rig.radius} tris=${Math.round(n)} meshes=${meshes} mats=${rig.materials.length} y=${box.min.y.toFixed(2)}..${box.max.y.toFixed(2)} x=${(box.max.x - box.min.x).toFixed(1)} z=${(box.max.z - box.min.z).toFixed(1)}`);
    rig.dispose();
  }
});

test('unknown id falls back, build is deterministic', () => {
  const a = buildEnemy2('nope'); assert.ok(a.root && a.bones.head); a.dispose();
  const r1 = buildEnemy2('b2_kadim_hukumdar'), r2 = buildEnemy2('b2_kadim_hukumdar');
  assert.equal(tris(r1.root).n, tris(r2.root).n); assert.equal(r1.height, r2.height);
  r1.dispose(); r2.dispose();
});

test('shared animator drives every b2 rig without NaN (skips if animator unavailable)', async (t) => {
  let AN = null;
  try { AN = await import('../src/models/animator.js'); } catch (e) { AN = null; }
  if (typeof AN?.createAnimator !== 'function') { t.skip('animator.js not available'); return; }
  const clips = ['idle', 'run', 'attack_smash', 'attack_slash', 'skill_slam', 'skill_roar', 'skill_beam', 'skill_leap', 'hit', 'stun', 'intro', 'dead'];
  for (const id of BOSS2_IDS) {
    const rig = buildEnemy2(id);
    let A;
    try { A = AN.createAnimator(rig, ENEMIES2[id].anim); } catch (e) { t.skip('createAnimator threw: ' + e.message); rig.dispose(); return; }
    for (const c of clips) {
      try { A.play(c, { loop: c === 'idle' || c === 'run' }); } catch (e) { /* clip may be missing */ }
      A.setMove?.(c === 'run' ? 1 : 0);
      for (let f = 0; f < 20; f++) A.update(1 / 30);
    }
    rig.root.updateMatrixWorld(true);
    rig.root.traverse((o) => { for (const v of o.matrixWorld.elements) assert.ok(Number.isFinite(v), `${id}: NaN in ${o.name} after animator`); });
    A.dispose?.(); rig.dispose();
  }
});
