// node --test test/enemies-v2.test.mjs — v2 enemies: factions, 16 m2_* minions, 8 e2_* elites, b2_* merge, tiers; every rig builds.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';

const modPath = process.env.ENEMIES_PATH || new URL('../src/models/enemies.js', import.meta.url).href;
const E = await import(modPath);
await new Promise((r) => setTimeout(r, 0)); // let the lazy b2 merge run

const BONES = ['hips', 'spine', 'chest', 'neck', 'head', 'shL', 'shR', 'armL', 'armR', 'elL', 'elR', 'handL', 'handR', 'legL', 'legR', 'knL', 'knR', 'footL', 'footR'];
const V1_TYPES = ['dash', 'leap', 'aoe', 'cone', 'projectile', 'beam', 'storm', 'pull', 'vortex', 'zone', 'summon', 'buff', 'heal', 'shield', 'teleport', 'timestop', 'transform', 'barrage'];
const V2_TYPES = ['chain', 'ricochet', 'clone', 'blink_strike', 'wall', 'mine', 'rain', 'orbit', 'charge_shot', 'air_launch', 'ground_spike', 'mark', 'drain', 'taunt',
  'reflect', 'revive', 'whirl', 'shockwave', 'portal', 'time_rewind', 'fly_dive', 'beam_sweep'];
const ELEMENTS = ['fire', 'ice', 'lightning', 'water', 'nature', 'void', 'light', 'shadow', 'cosmic', 'tech', 'sound', 'time', 'crystal', 'physical', 'chaos', 'poison'];
const FX = ['lightning', 'fire', 'ice', 'energy', 'shadow', 'cosmic', 'nature', 'tech', 'water', 'sound', 'light', 'void', 'time', 'crystal', 'rope', 'chaos', 'physical'];
const SFX = ['hit', 'hit_heavy', 'slash', 'punch', 'kick', 'shoot', 'laser', 'explosion', 'thunder', 'fire', 'ice', 'rope', 'energy', 'dash', 'jump', 'land', 'whoosh', 'heal', 'shield', 'charge', 'ult', 'roar', 'magic', 'void', 'water', 'sonic', 'crystal', 'metal'];
const HIT_ANIMS = ['punch', 'kick', 'slash', 'thrust', 'smash', 'shoot', 'cast', 'spin'];
const SK_ANIMS = ['cast', 'leap', 'dash', 'spin', 'slam', 'charge', 'shoot', 'beam', 'summon', 'roar'];
const ANIMS = ['brawler', 'swords', 'gunner', 'mage', 'acrobat', 'heavy', 'flyer'];
const FACTIONS = ['demir_lejyon', 'golge_tarikati', 'bocek_kovani', 'zaman_muhafizlari', 'bosluk_kultu', 'kizil_cete'];
const BANNED = /marvel|avenger|thanos|ultron|hydra|venom|groot|kree|skrull|dc comics|darkseid|brainiac|sith|dalek|borg|xenomorph|zerg/i;

const v2 = Object.values(E.ALL_ENEMIES).filter((d) => /^(m2|e2)_/.test(d.id));
const minions = v2.filter((d) => d.kind === 'minion'), elites = v2.filter((d) => d.kind === 'elite');

function tris(root) {
  let n = 0;
  root.traverse((o) => { if (o.isMesh && o.geometry) { const g = o.geometry; n += (g.index ? g.index.count : g.attributes.position.count) / 3; } });
  return n;
}

test('factions', () => {
  assert.deepEqual(Object.keys(E.ENEMY_FACTIONS).sort(), [...FACTIONS].sort());
  for (const [id, f] of Object.entries(E.ENEMY_FACTIONS)) {
    assert.equal(f.id, id);
    assert.ok(f.name && f.desc && /^#[0-9a-f]{6}$/i.test(f.color) && /^#[0-9a-f]{6}$/i.test(f.glow), id);
    assert.ok(typeof f.emblem === 'string' && /^M[\d\s.,a-zA-Z-]+$/.test(f.emblem), id + ' emblem');
    assert.ok(f.elements.every((e) => ELEMENTS.includes(e)), id + ' elements');
    const ids = E.enemiesOfFaction(id);
    assert.ok(ids.filter((x) => /^m2_/.test(x)).length >= 2 && ids.filter((x) => /^e2_/.test(x)).length >= 1, id + ' members ' + ids);
    assert.ok(E.enemiesOfFaction(id, 'minion').every((x) => E.ALL_ENEMIES[x].kind === 'minion'));
  }
  assert.deepEqual(E.enemiesOfFaction('yok'), []);
  assert.equal(E.factionInfo('kizil_cete').name, 'Kızıl Çete'); assert.equal(E.factionInfo('karanlik_konsey').name, 'Karanlık Konsey'); assert.equal(E.factionInfo('x'), null);
  for (const d of E.enemyList()) if (d.faction) assert.ok(E.factionInfo(d.faction), d.id + ' unknown faction ' + d.faction);
});

test('v2 defs: counts, roles, stats, skills', () => {
  assert.equal(minions.length, 16); assert.equal(elites.length, 8);
  const names = new Set(Object.values(E.ALL_ENEMIES).map((d) => d.name));
  assert.equal(names.size, Object.keys(E.ALL_ENEMIES).length, 'unique names');
  for (const d of v2) {
    assert.ok(FACTIONS.includes(d.faction), d.id + ' faction');
    assert.ok(ELEMENTS.includes(d.element), d.id + ' element');
    assert.ok(d.name && d.desc && !BANNED.test(d.name + d.desc), d.id + ' text');
    assert.ok(ANIMS.includes(d.anim) && ['melee', 'ranged', 'charger'].includes(d.ai), d.id + ' anim/ai');
    assert.ok(d.tier >= 1 && d.tier <= 5, d.id + ' tier');
    assert.ok(d.model && (d.model.custom || Array.isArray(d.model.parts)), d.id + ' model');
    const h = d.attack;
    assert.ok(h.dmg >= 0.6 && h.dmg <= 2.2 && h.range > 0 && HIT_ANIMS.includes(h.anim) && FX.includes(h.fx) && SFX.includes(h.sfx), d.id + ' attack');
    assert.ok(!h.element || ELEMENTS.includes(h.element));
    if (h.range > 4) assert.ok(h.proj && h.proj.speed > 0, d.id + ' ranged hit needs proj');
    // balance anchor: minion hp≈350/def≈30, elites ≈ 4-5× minion
    if (d.kind === 'minion') { assert.ok(d.base.hp >= 170 && d.base.hp <= 560 && d.base.atk >= 25 && d.base.atk <= 60 && d.base.def >= 12 && d.base.def <= 60, d.id + ' minion stats'); }
    else { assert.ok(d.base.hp >= 1300 && d.base.hp <= 1900 && d.base.atk >= 72 && d.base.atk <= 90 && d.base.def >= 40 && d.base.def <= 70, d.id + ' elite stats'); }
    assert.ok(d.base.spd >= 2.8 && d.base.spd <= 6.5, d.id + ' spd');
    for (const s of d.skills || []) {
      assert.ok(V1_TYPES.includes(s.type) || V2_TYPES.includes(s.type), `${d.id}.${s.id} type ${s.type}`);
      assert.ok(SK_ANIMS.includes(s.anim) && FX.includes(s.fx) && SFX.includes(s.sfx) && s.cd > 0 && s.name && s.desc && s.params, `${d.id}.${s.id}`);
      for (const v of Object.values(s.params)) if (typeof v === 'number') assert.ok(Number.isFinite(v), `${d.id}.${s.id} param`);
      if (s.telegraph) {
        const t = s.telegraph; assert.ok(['circle', 'cone', 'line'].includes(t.shape) && t.time >= 0.8 && t.time <= 1.6 && ['self', 'target'].includes(t.at), `${d.id}.${s.id} tele`);
        if (t.shape === 'line') assert.ok(t.length > 0 && t.width > 0); else assert.ok(t.radius > 0);
      }
    }
  }
  // roles the AI relies on
  assert.ok(minions.filter((d) => d.fly).length >= 4, 'flyers');
  assert.ok(minions.filter((d) => d.ai === 'ranged').length >= 4, 'ranged');
  const healers = minions.filter((d) => d.role === 'healer');
  assert.ok(healers.length >= 2 && healers.every((d) => d.skills.some((s) => s.type === 'heal' && s.params.team)), 'healers');
  assert.ok(minions.some((d) => d.role === 'buffer' && d.skills.some((s) => s.type === 'buff' && s.params.team)), 'buffer');
  const blockers = minions.filter((d) => d.block === true);
  assert.ok(blockers.length >= 2 && blockers.every((d) => d.blockFrac > 0 && d.blockFrac < 1 && d.blockArc > 0), 'blockers');
  const bombers = minions.filter((d) => d.role === 'bomber');
  assert.ok(bombers.length >= 2 && bombers.every((d) => d.ai === 'charger' && d.explode && d.skills.some((s) => s.type === 'aoe')), 'bombers');
  // elites: 2 skills each, at least one v2 type, attack skills telegraphed
  for (const d of elites) {
    assert.equal(d.skills.length, 2, d.id);
    assert.ok(d.skills.some((s) => V2_TYPES.includes(s.type)), d.id + ' v2 skill');
    assert.ok(d.skills.some((s) => s.telegraph), d.id + ' telegraph');
  }
  assert.ok(new Set(elites.flatMap((d) => d.skills.map((s) => s.type))).size >= 14, 'varied elite skill types');
  // every v2 enemy has a distinct look: different custom builder or a different part list / body+height
  const looks = new Set(v2.map((d) => d.model.custom || `${d.model.body}|${d.model.height}|${d.model.parts.map((p) => p.type).join(',')}`));
  assert.equal(looks.size, v2.length, 'distinct models');
});

test('backward compatibility: v1 enumeration unchanged, v2 reachable by id', () => {
  const keys = Object.keys(E.ENEMIES);
  assert.ok(keys.every((k) => !/^(m2|e2|b2)_/.test(k)), 'v2 ids are not enumerable on ENEMIES');
  assert.equal(keys.filter((k) => E.ENEMIES[k].kind === 'boss').length, 8);
  for (const d of v2) assert.equal(E.ENEMIES[d.id], d, d.id);
  for (const k of keys) assert.equal(E.ALL_ENEMIES[k], E.ENEMIES[k]);
  assert.equal(E.enemyDef('m2_igne_ari').name, 'İğne Arı'); assert.equal(E.enemyDef('yok'), null);
  assert.equal(E.ENEMY_IDS.length, Object.keys(E.ALL_ENEMIES).length);
  assert.equal(E.enemyList().length, E.ENEMY_IDS.length);
  // v1 enemies got faction/element metadata
  assert.equal(E.ENEMIES.m_robot.faction, 'demir_lejyon'); assert.ok(ELEMENTS.includes(E.ENEMIES.b_lav_titan.element));
  // b2 bosses merged when enemies2.js provides them
  const b2 = E.ENEMY_IDS.filter((x) => /^b2_/.test(x));
  for (const id of b2) { assert.equal(E.ENEMIES[id].kind, 'boss'); assert.ok(E.ENEMY_TIERS[4].bosses.includes(id)); assert.ok(!E.ENEMY_TIERS[1].bosses.includes(id), id + ' not early'); }
  console.log(`  b2 bosses merged: ${b2.length}`);
});

test('tiers', () => {
  assert.equal(E.ENEMY_TIERS.length, 5);
  let prevMax = 0;
  for (const T of E.ENEMY_TIERS) { assert.equal(T.minLevel, prevMax + 1); prevMax = T.maxLevel; assert.ok(T.name && T.minions.length > 0 && T.elites.length > 0 && T.bosses.length > 0); }
  for (let i = 1; i < 5; i++) assert.ok(E.ENEMY_TIERS[i].minions.length >= E.ENEMY_TIERS[i - 1].minions.length, 'cumulative');
  assert.equal(E.enemyTier(1).tier, 1); assert.equal(E.enemyTier(40).tier, 3); assert.equal(E.enemyTier(500).tier, 5); assert.equal(E.enemyTier(NaN).tier, 1);
  const lo = E.enemiesForLevel(5), hi = E.enemiesForLevel(70);
  assert.ok(lo.length > 0 && hi.length > lo.length && lo.every((id) => E.ALL_ENEMIES[id].kind === 'minion' && E.ALL_ENEMIES[id].tier <= 1));
  assert.ok(E.enemiesForLevel(70, { kind: 'elite' }).every((id) => E.ALL_ENEMIES[id].kind === 'elite'));
  assert.ok(E.enemiesForLevel(70, { faction: 'kizil_cete' }).every((id) => E.ALL_ENEMIES[id].faction === 'kizil_cete'));
  assert.ok(E.enemiesForLevel(1, { faction: 'bosluk_kultu' }).length > 0, 'faction fallback never empty');
  assert.ok(E.enemiesForLevel(50, { role: 'healer' }).length >= 2);
});

test('build every v2 enemy (no NaN, tris, ground contact, animated frames)', () => {
  for (const d of v2) {
    const rig = E.buildEnemy(d.id);
    assert.ok(rig.root instanceof THREE.Object3D && rig.enemyId === d.id, d.id);
    for (const b of BONES) assert.ok(rig.bones[b] && rig.bones[b].isObject3D, `${d.id} bone ${b}`);
    for (const k of ['height', 'radius', 'headY']) assert.ok(Number.isFinite(rig[k]) && rig[k] > 0, `${d.id} ${k}`);
    assert.ok(rig.materials.length > 0 && Array.isArray(rig.updaters) && Array.isArray(rig.glowMats) && rig.glowMats.length > 0, d.id + ' materials');
    const box = new THREE.Box3().setFromObject(rig.root);
    if (!d.fly) assert.ok(box.min.y > -0.35 && box.min.y < 0.35, `${d.id} minY ${box.min.y.toFixed(2)}`);
    else assert.ok(box.min.y > 0.1, `${d.id} flyer floats (minY ${box.min.y.toFixed(2)})`);
    assert.ok(Math.abs(box.max.y - rig.height) < 0.9, `${d.id} height ${rig.height.toFixed(2)} vs box ${box.max.y.toFixed(2)}`);
    for (let f = 0; f < 40; f++) {
      for (const b of BONES) { rig.bones[b].rotation.x = Math.sin(f * 0.3 + b.length) * 0.6; rig.bones[b].rotation.z = Math.cos(f * 0.2 + b.length) * 0.2; }
      for (const u of rig.updaters) u(1 / 60, f / 60 + 3);
    }
    rig.setTint('#ffffff'); rig.setTint(null);
    rig.root.updateMatrixWorld(true);
    rig.root.traverse((o) => { for (const v of o.matrixWorld.elements) assert.ok(Number.isFinite(v), `${d.id}: NaN in ${o.name}`); });
    const t = tris(rig.root);
    assert.ok(t > 600 && t <= (d.kind === 'elite' ? 45000 : 40000), `${d.id} tris ${t}`);
    rig.dispose();
    assert.equal(rig.root.parent, null);
  }
});

test('b2 delegation and fallbacks never throw', () => {
  const r = E.buildEnemy('b2_bilinmeyen_boss');
  assert.equal(r.kind, 'boss'); assert.ok(r.bones.head && r.height > 3); r.dispose();
  const r2 = E.buildEnemy(undefined); assert.ok(r2.bones.head); r2.dispose();
  for (const id of E.ENEMY_IDS.filter((x) => /^b2_/.test(x))) { const b = E.buildEnemy(id); assert.ok(b.root && b.bones.head && Number.isFinite(b.height), id); b.dispose(); }
});
