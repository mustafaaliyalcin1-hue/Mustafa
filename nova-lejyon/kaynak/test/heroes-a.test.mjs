// node --test test/heroes-a.test.mjs — schema validation for src/data/heroes_a.js
import test from 'node:test';
import assert from 'node:assert/strict';
import { HEROES } from '../src/data/heroes_a.js';
import { ROSTER } from '../src/data/roster.js';
import { FACTIONS } from '../src/data/factions.js';

const PART_TYPES = [
  'helmet_full', 'helmet_visor', 'helmet_wolf', 'helmet_samurai', 'mask_eye', 'mask_full', 'mask_grin', 'hood', 'crown', 'horns', 'halo',
  'clock_halo', 'antenna', 'fox_ears', 'hair_long', 'hair_spiky', 'hair_bun', 'beard', 'goggles', 'flame_head', 'crystal_head',
  'chest_plate', 'chest_gem', 'shoulder_pads', 'shoulder_spikes', 'shoulder_rockets', 'cape', 'cape_holo', 'wing_cape', 'scarf', 'belt',
  'backpack', 'jetpack', 'wings_mech', 'wings_feather', 'wings_energy', 'tail', 'fur_collar', 'spine_crystals', 'lab_coat', 'robe', 'samurai_armor',
  'plates_orbit', 'nebula_body',
  'gauntlets', 'boxing_gloves', 'bracers', 'arm_cannon', 'rope_launchers', 'boots_armored', 'jet_boots', 'greaves', 'knee_spikes', 'hoverboard',
  'sword', 'katana', 'greatsword', 'void_sword', 'axe', 'glaive', 'spear', 'banner_spear', 'staff', 'time_staff',
  'bow', 'pistol', 'rifle', 'daggers', 'whip', 'chain', 'yoyo', 'disc_shield', 'orb', 'book', 'scythe', 'batons',
  'eyes_glow', 'glow_lines', 'aura', 'runes_orbit', 'orbit_orbs', 'electric_arcs', 'crystal_shards', 'lava_cracks', 'water_body', 'light_prism', 'stars_sparkle',
];
const SKILL_TYPES = ['dash', 'leap', 'aoe', 'cone', 'projectile', 'beam', 'storm', 'pull', 'vortex', 'zone', 'summon', 'buff', 'heal', 'shield',
  'teleport', 'timestop', 'transform', 'barrage'];
const FX = ['lightning', 'fire', 'ice', 'energy', 'shadow', 'cosmic', 'nature', 'tech', 'water', 'sound', 'light', 'void', 'time', 'crystal', 'rope', 'chaos', 'physical'];
const SFX = ['hit', 'hit_heavy', 'slash', 'punch', 'kick', 'shoot', 'laser', 'explosion', 'thunder', 'fire', 'ice', 'rope', 'energy', 'dash', 'jump', 'land',
  'whoosh', 'heal', 'shield', 'charge', 'ult', 'roar', 'magic', 'void', 'water', 'sonic', 'crystal', 'metal'];
const BODIES = ['slim', 'athletic', 'heavy', 'brute', 'giant', 'cosmic', 'beast', 'robot'];
const ANIMS = ['brawler', 'swords', 'gunner', 'mage', 'acrobat', 'heavy', 'flyer'];
const HIT_ANIMS = ['punch', 'kick', 'slash', 'thrust', 'smash', 'shoot', 'cast', 'spin'];
const SKILL_ANIMS = ['cast', 'leap', 'dash', 'spin', 'slam', 'charge', 'shoot', 'beam', 'summon', 'roar'];
const PROJ_KINDS = ['bolt', 'orb', 'arrow', 'bullet', 'blade', 'rope'];
const ROLES = ['savasci', 'nisanci', 'tank', 'buyucu', 'destek'];
const COLOR_KEYS = ['primary', 'secondary', 'accent', 'glow', 'skin', 'hair'];
const HEX = /^#[0-9a-fA-F]{6}$/;
const STAT_KEYS = ['atk', 'crit', 'def', 'hp', 'spd'];
const BANNED = /marvel|avenger|x-men|spider|iron ?man|thor|hulk|wolverine|deadpool|thanos|doom|galactus|beyonder|stark|asgard|mjolnir|wakanda|vibranium|groot|magneto|jarvis|shield\.|hydra/i;

const inRange = (v, lo, hi) => typeof v === 'number' && Number.isFinite(v) && v >= lo && v <= hi;
const rarityFor = c => c >= 85 ? 5 : c >= 60 ? 4 : c >= 45 ? 3 : 2;

function checkParts(list, where) {
  assert.ok(Array.isArray(list), `${where}: parts must be an array`);
  for (const p of list) {
    assert.ok(PART_TYPES.includes(p.type), `${where}: unknown part type ${p.type}`);
    if (p.color !== undefined) assert.ok(COLOR_KEYS.includes(p.color) || HEX.test(p.color), `${where}: bad part color ${p.color}`);
    if (p.side !== undefined) assert.ok(['L', 'R', 'both'].includes(p.side), `${where}: bad side ${p.side}`);
    if (p.size !== undefined) assert.ok(inRange(p.size, 0.5, 2), `${where}: bad size ${p.size}`);
    if (p.glow !== undefined) assert.equal(typeof p.glow, 'boolean', `${where}: glow must be bool`);
  }
}
function checkColors(c, where, full) {
  assert.ok(c && typeof c === 'object', `${where}: colors`);
  if (full) for (const k of ['primary', 'secondary', 'accent', 'skin', 'glow']) assert.ok(HEX.test(c[k]), `${where}: colors.${k}`);
  for (const [k, v] of Object.entries(c)) {
    assert.ok(COLOR_KEYS.includes(k), `${where}: bad color key ${k}`);
    assert.ok(HEX.test(v), `${where}: bad color ${k}=${v}`);
  }
}
function checkStatObj(o, where, max) {
  for (const [k, v] of Object.entries(o)) {
    assert.ok(STAT_KEYS.includes(k), `${where}: bad stat ${k}`);
    assert.ok(inRange(v, 0, k === 'crit' ? 10 : max), `${where}: stat ${k}=${v} out of range`);
  }
}

const mine = ROSTER.filter(r => r.file === 'a');

test('ids, names, factions and shard costs match roster', () => {
  assert.equal(HEROES.length, mine.length);
  assert.deepEqual(HEROES.map(h => h.id).sort(), mine.map(r => r.id).sort());
  for (const h of HEROES) {
    const r = mine.find(x => x.id === h.id);
    assert.equal(h.name, r.name); assert.equal(h.faction, r.faction); assert.equal(h.shardCost, r.shardCost);
    assert.ok(FACTIONS[h.faction], `faction ${h.faction}`);
    assert.equal(h.rarity, rarityFor(h.shardCost), `${h.id} rarity`);
  }
});

for (const h of HEROES) {
  test(`hero ${h.id} schema`, () => {
    assert.ok(typeof h.title === 'string' && h.title.length > 2);
    assert.ok(ROLES.includes(h.role)); assert.ok(['fiziksel', 'enerji'].includes(h.attackType));
    assert.ok(typeof h.bio === 'string' && h.bio.length > 80, 'bio');
    // base stats
    const b = h.base;
    assert.ok(inRange(b.hp, 900, 1800)); assert.ok(inRange(b.atk, 90, 170)); assert.ok(inRange(b.def, 40, 120));
    assert.ok(inRange(b.crit, 5, 20)); assert.ok(inRange(b.spd, 5, 8));
    // model
    assert.ok(BODIES.includes(h.model.body)); assert.ok(inRange(h.model.height, 1.6, 3.2));
    checkColors(h.model.colors, `${h.id} model`, true);
    checkParts(h.model.parts, `${h.id} model`);
    assert.ok(h.model.parts.length >= 5);
    assert.ok(ANIMS.includes(h.anim));
    // combo
    const combo = h.basic.combo;
    assert.ok(combo.length >= 3 && combo.length <= 5, 'combo length');
    for (const hit of combo) {
      assert.ok(inRange(hit.dmg, 0.8, 2.2), `dmg ${hit.dmg}`); assert.ok(inRange(hit.range, 1.6, 12), `range ${hit.range}`);
      assert.ok(inRange(hit.arc, 0, 360)); assert.ok(HIT_ANIMS.includes(hit.anim), `hit anim ${hit.anim}`);
      if (hit.proj) { assert.ok(PROJ_KINDS.includes(hit.proj.kind)); assert.ok(HEX.test(hit.proj.color)); assert.ok(hit.proj.speed > 0 && hit.proj.size > 0); }
      if (hit.knock !== undefined) assert.ok(inRange(hit.knock, 0, 8));
      if (hit.fx) assert.ok(FX.includes(hit.fx)); if (hit.sfx) assert.ok(SFX.includes(hit.sfx), `sfx ${hit.sfx}`);
    }
    assert.equal(Math.max(...combo.map(x => x.dmg)), combo[combo.length - 1].dmg, 'last hit strongest');
    // skills
    assert.equal(h.skills.length, 4);
    const ids = new Set();
    h.skills.forEach((s, i) => {
      assert.ok(!ids.has(s.id), `dup skill ${s.id}`); ids.add(s.id);
      assert.ok(s.name && s.desc, 'skill text');
      assert.ok(SKILL_TYPES.includes(s.type), `skill type ${s.type}`);
      assert.ok(SKILL_ANIMS.includes(s.anim), `skill anim ${s.anim}`);
      assert.ok(FX.includes(s.fx)); assert.ok(SFX.includes(s.sfx)); assert.ok(HEX.test(s.color));
      assert.ok(inRange(s.power, 1.5, 9), `power ${s.power}`);
      assert.ok(s.params && typeof s.params === 'object');
      if (s.type === 'teleport' && s.params.then) assert.ok(SKILL_TYPES.includes(s.params.then.type));
      if (s.type === 'buff') assert.ok(['atk', 'def', 'spd', 'crit', 'dmgTaken', 'shield'].includes(s.params.stat));
      if (i < 3) { assert.ok(!s.ult); assert.ok(inRange(s.cd, 5, 14), `cd ${s.cd}`); }
      else { assert.equal(s.ult, true); assert.ok(inRange(s.cd, 18, 30)); assert.ok(s.power >= 6, 'strong ult'); }
    });
    assert.ok(new Set(h.skills.map(s => s.type)).size >= 3, 'varied skill types');
    // passive
    assert.ok(h.passive.name && h.passive.desc); checkStatObj(h.passive.stat, `${h.id} passive`, 0.15);
    // costumes
    assert.ok(h.costumes.length >= 3 && h.costumes.length <= 4);
    assert.equal(h.costumes[0].id, 'base'); assert.equal(h.costumes[0].name, 'Klasik'); assert.equal(h.costumes[0].price.crystals, 0);
    const cids = new Set();
    h.costumes.forEach((c, i) => {
      assert.ok(!cids.has(c.id)); cids.add(c.id);
      assert.ok(c.name && c.desc);
      if (i > 0) {
        assert.ok(inRange(c.price.crystals, 150, 600), `price ${c.price.crystals}`);
        const m = c.model;
        const shape = m.body || m.height || m.parts || m.addParts;
        assert.ok(shape, `${h.id}/${c.id} costume must change shape`);
        if (m.body) assert.ok(BODIES.includes(m.body)); if (m.height) assert.ok(inRange(m.height, 1.6, 3.2));
        if (m.colors) checkColors(m.colors, `${h.id}/${c.id}`, false);
        if (m.parts) checkParts(m.parts, `${h.id}/${c.id} parts`);
        if (m.addParts) checkParts(m.addParts, `${h.id}/${c.id} addParts`);
        if (c.fxColor) assert.ok(HEX.test(c.fxColor)); if (c.anim) assert.ok(ANIMS.includes(c.anim));
        if (c.skillNames) for (const k of Object.keys(c.skillNames)) assert.ok(ids.has(k), `skillNames key ${k}`);
      }
      checkStatObj(c.bonus || {}, `${h.id}/${c.id} bonus`, 0.1);
    });
  });
}

test('no franchise names in text', () => {
  const txt = JSON.stringify(HEROES);
  const m = txt.match(BANNED);
  assert.equal(m, null, `banned word: ${m && m[0]}`);
});
