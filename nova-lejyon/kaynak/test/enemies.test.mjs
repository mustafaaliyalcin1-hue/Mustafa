// node --test test/enemies.test.mjs  — builds every enemy rig and checks the contract fields.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';

const modPath = process.env.ENEMIES_PATH || new URL('../src/models/enemies.js', import.meta.url).href;
const { ENEMIES, buildEnemy } = await import(modPath);

const BONES = ['hips', 'spine', 'chest', 'neck', 'head', 'shL', 'shR', 'armL', 'armR', 'elL', 'elR', 'handL', 'handR', 'legL', 'legR', 'knL', 'knR', 'footL', 'footR'];
const BOSSES = ['b_mekanik_ejder', 'b_golge_lordu', 'b_kristal_dev', 'b_zaman_bekcisi', 'b_bocek_kralice', 'b_lav_titan', 'b_hiclik_yildizi', 'b_robot_imparator'];
const SKILL_TYPES = ['dash', 'leap', 'aoe', 'cone', 'projectile', 'beam', 'storm', 'pull', 'vortex', 'zone', 'summon', 'buff', 'heal', 'shield', 'teleport', 'timestop', 'transform', 'barrage'];
const SK_ANIMS = ['cast', 'leap', 'dash', 'spin', 'slam', 'charge', 'shoot', 'beam', 'summon', 'roar'];
const HIT_ANIMS = ['punch', 'kick', 'slash', 'thrust', 'smash', 'shoot', 'cast', 'spin'];
const FX = ['lightning', 'fire', 'ice', 'energy', 'shadow', 'cosmic', 'nature', 'tech', 'water', 'sound', 'light', 'void', 'time', 'crystal', 'rope', 'chaos', 'physical'];
const SFX = ['hit', 'hit_heavy', 'slash', 'punch', 'kick', 'shoot', 'laser', 'explosion', 'thunder', 'fire', 'ice', 'rope', 'energy', 'dash', 'jump', 'land', 'whoosh', 'heal', 'shield', 'charge', 'ult', 'roar', 'magic', 'void', 'water', 'sonic', 'crystal', 'metal'];
const ANIMS = ['brawler', 'swords', 'gunner', 'mage', 'acrobat', 'heavy', 'flyer'];

function tris(root) {
  let n = 0;
  root.traverse((o) => { if (o.isMesh && o.geometry) { const g = o.geometry; n += (g.index ? g.index.count : g.attributes.position.count) / 3; } });
  return n;
}
function assertNoNaN(root, id) {
  root.updateMatrixWorld(true);
  root.traverse((o) => { for (const v of o.matrixWorld.elements) assert.ok(Number.isFinite(v), `${id}: NaN in ${o.name}`); });
}

test('defs', () => {
  for (const b of BOSSES) assert.ok(ENEMIES[b], 'missing boss ' + b);
  const kinds = { minion: 0, elite: 0, boss: 0 };
  for (const [id, d] of Object.entries(ENEMIES)) {
    assert.equal(d.id, id); kinds[d.kind]++;
    assert.ok(d.name && typeof d.name === 'string');
    for (const k of ['hp', 'atk', 'def', 'spd']) assert.ok(d.base[k] > 0, id + ' base.' + k);
    assert.ok(ANIMS.includes(d.anim), id + ' anim');
    assert.ok(['melee', 'ranged', 'charger', 'boss'].includes(d.ai), id + ' ai');
    const h = d.attack; assert.ok(h.dmg > 0 && h.range > 0 && HIT_ANIMS.includes(h.anim) && FX.includes(h.fx) && SFX.includes(h.sfx), id + ' attack');
    for (const s of d.skills || []) {
      assert.ok(SKILL_TYPES.includes(s.type), `${id}.${s.id} type ${s.type}`);
      assert.ok(SK_ANIMS.includes(s.anim), `${id}.${s.id} anim`); assert.ok(FX.includes(s.fx), `${id}.${s.id} fx`); assert.ok(SFX.includes(s.sfx), `${id}.${s.id} sfx`);
      assert.ok(s.cd > 0 && s.params && s.name && s.desc);
      if (s.telegraph) { const t = s.telegraph; assert.ok(['circle', 'cone', 'line'].includes(t.shape)); assert.ok(t.time >= 0.8 && t.time <= 1.6, `${id}.${s.id} time`);
        if (t.shape === 'line') assert.ok(t.length > 0 && t.width > 0); else assert.ok(t.radius > 0); }
    }
    if (d.kind === 'boss') {
      assert.ok(d.bossTitle && d.color && d.skills.length >= 4, id + ' boss fields');
      assert.ok(d.skills.filter((s) => s.phase === 1).length >= 3, id + ' phase-1 skills');
      assert.ok(d.skills.some((s) => s.phase >= 2), id + ' phase skills');
      assert.ok(d.base.hp >= 350 * 25 && d.base.hp <= 350 * 40, id + ' boss hp');
    }
  }
  assert.ok(kinds.minion >= 8 && kinds.elite >= 4 && kinds.boss === 8, JSON.stringify(kinds));
});

test('build every enemy', () => {
  for (const id of Object.keys(ENEMIES)) {
    const d = ENEMIES[id];
    const rig = buildEnemy(id);
    assert.ok(rig.root instanceof THREE.Object3D, id + ' root');
    for (const b of BONES) assert.ok(rig.bones[b] && rig.bones[b].isObject3D, `${id} bone ${b}`);
    for (const k of ['height', 'radius', 'headY']) assert.ok(Number.isFinite(rig[k]) && rig[k] > 0, `${id} ${k}=${rig[k]}`);
    assert.ok(Array.isArray(rig.materials) && rig.materials.length > 0 && Array.isArray(rig.glowMats) && Array.isArray(rig.updaters));
    assert.equal(typeof rig.setTint, 'function'); assert.equal(typeof rig.dispose, 'function');
    if (d.kind === 'boss') assert.ok(rig.height >= 3 && rig.height <= 8.5, `${id} boss height ${rig.height}`);
    // feet roughly on the ground at rest (non-flyers): lowest point near y=0
    const box = new THREE.Box3().setFromObject(rig.root);
    if (!d.fly) assert.ok(box.min.y > -0.35 && box.min.y < 0.35, `${id} minY ${box.min.y.toFixed(2)}`);
    // simulate a few frames with random pivot rotations (like an animator) + updaters
    for (let f = 0; f < 30; f++) {
      for (const b of BONES) rig.bones[b].rotation.x = Math.sin(f * 0.3 + b.length) * 0.5;
      for (const u of rig.updaters) u(1 / 60, f / 60);
    }
    rig.setTint('#ffffff'); rig.setTint(null); rig.setTint('#66ccff'); rig.setTint(null);
    assertNoNaN(rig.root, id);
    const t = tris(rig.root);
    assert.ok(t <= (d.kind === 'boss' ? 80000 : 40000), `${id} tris ${t}`);
    console.log(`  ${id.padEnd(18)} h=${rig.height.toFixed(2)} r=${rig.radius.toFixed(2)} headY=${rig.headY.toFixed(2)} tris=${Math.round(t)} mats=${rig.materials.length} box=${box.min.y.toFixed(2)}..${box.max.y.toFixed(2)}`);
    rig.dispose();
  }
});

test('unknown id falls back', () => { const r = buildEnemy('yok_boyle'); assert.ok(r.root && r.bones.head); r.dispose(); });
