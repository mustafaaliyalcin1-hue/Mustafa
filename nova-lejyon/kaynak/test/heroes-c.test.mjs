// node --test test/heroes-c.test.mjs — schema validation for src/data/heroes_c.js
import test from 'node:test';
import assert from 'node:assert/strict';
import { HEROES } from '../src/data/heroes_c.js';
import { ROSTER } from '../src/data/roster.js';
import { FACTIONS } from '../src/data/factions.js';

const PART_TYPES = `helmet_full helmet_visor helmet_wolf helmet_samurai mask_eye mask_full mask_grin hood crown horns halo
clock_halo antenna fox_ears hair_long hair_spiky hair_bun beard goggles flame_head crystal_head
chest_plate chest_gem shoulder_pads shoulder_spikes shoulder_rockets cape cape_holo wing_cape scarf belt
backpack jetpack wings_mech wings_feather wings_energy tail fur_collar spine_crystals lab_coat robe samurai_armor plates_orbit nebula_body
gauntlets boxing_gloves bracers arm_cannon rope_launchers boots_armored jet_boots greaves knee_spikes hoverboard
sword katana greatsword void_sword axe glaive spear banner_spear staff time_staff bow pistol rifle daggers whip chain yoyo disc_shield orb book scythe batons
eyes_glow glow_lines aura runes_orbit orbit_orbs electric_arcs crystal_shards lava_cracks water_body light_prism stars_sparkle`.split(/\s+/);
const SKILL_TYPES = ['dash', 'leap', 'aoe', 'cone', 'projectile', 'beam', 'storm', 'pull', 'vortex', 'zone', 'summon', 'buff', 'heal', 'shield', 'teleport', 'timestop', 'transform', 'barrage'];
const FX = ['lightning', 'fire', 'ice', 'energy', 'shadow', 'cosmic', 'nature', 'tech', 'water', 'sound', 'light', 'void', 'time', 'crystal', 'rope', 'chaos', 'physical'];
const SFX = ['hit', 'hit_heavy', 'slash', 'punch', 'kick', 'shoot', 'laser', 'explosion', 'thunder', 'fire', 'ice', 'rope', 'energy', 'dash', 'jump', 'land', 'whoosh', 'heal', 'shield', 'charge', 'ult', 'roar', 'magic', 'void', 'water', 'sonic', 'crystal', 'metal'];
const HIT_ANIMS = ['punch', 'kick', 'slash', 'thrust', 'smash', 'shoot', 'cast', 'spin'];
const SKILL_ANIMS = ['cast', 'leap', 'dash', 'spin', 'slam', 'charge', 'shoot', 'beam', 'summon', 'roar'];
const STYLES = ['brawler', 'swords', 'gunner', 'mage', 'acrobat', 'heavy', 'flyer'];
const BODIES = ['slim', 'athletic', 'heavy', 'brute', 'giant', 'cosmic', 'beast', 'robot'];
const ROLES = ['savasci', 'nisanci', 'tank', 'buyucu', 'destek'];
const PROJ = ['bolt', 'orb', 'arrow', 'bullet', 'blade', 'rope'];
const COLOR_KEYS = ['primary', 'secondary', 'accent', 'glow', 'skin', 'hair'];
const HEX = /^#[0-9a-fA-F]{6}$/;
const BANNED = /marvel|thanos|galactus|beyonder|doom|spider|örümcek|iron ?man|thor|hulk|wolverine|deadpool|kang|avengers|x-men|infinity|endgame|venom/i;
const STATS = ['atk', 'hp', 'def', 'crit', 'spd'];

const inRange = (v, lo, hi, what) => assert.ok(typeof v === 'number' && v >= lo && v <= hi, `${what}=${v} not in [${lo},${hi}]`);

function checkParts(parts, where) {
  assert.ok(Array.isArray(parts), `${where} parts array`);
  for (const p of parts) {
    assert.ok(PART_TYPES.includes(p.type), `${where}: unknown part ${p.type}`);
    if (p.color) assert.ok(COLOR_KEYS.includes(p.color) || HEX.test(p.color), `${where}: bad part color ${p.color}`);
    if (p.side) assert.ok(['L', 'R', 'both'].includes(p.side), `${where}: bad side`);
    if (p.size != null) inRange(p.size, 0.5, 2, `${where} ${p.type}.size`);
  }
}
function checkModel(m, where, full) {
  if (full || m.body) assert.ok(BODIES.includes(m.body), `${where}: body ${m.body}`);
  if (full || m.height != null) inRange(m.height, 1.6, 3.2, `${where} height`);
  if (full) for (const k of ['primary', 'secondary', 'accent', 'skin', 'glow']) assert.match(m.colors[k], HEX, `${where} colors.${k}`);
  for (const [k, v] of Object.entries(m.colors || {})) { assert.ok(COLOR_KEYS.includes(k), `${where}: color key ${k}`); assert.match(v, HEX); }
  if (full || m.parts) checkParts(m.parts, where);
  if (m.addParts) checkParts(m.addParts, where + ' addParts');
}
function checkHit(h, where) {
  inRange(h.dmg, 0.8, 2.2, `${where} dmg`); inRange(h.range, 1.6, 12, `${where} range`);
  assert.ok(typeof h.arc === 'number', `${where} arc`);
  assert.ok(HIT_ANIMS.includes(h.anim), `${where} anim ${h.anim}`);
  if (h.proj) { assert.ok(PROJ.includes(h.proj.kind), `${where} proj kind`); assert.match(h.proj.color, HEX); assert.ok(h.proj.speed > 0 && h.proj.size > 0); }
  if (h.knock != null) inRange(h.knock, 0, 8, `${where} knock`);
  if (h.fx) assert.ok(FX.includes(h.fx), `${where} fx`);
  if (h.sfx) assert.ok(SFX.includes(h.sfx), `${where} sfx`);
}
function checkParams(type, p, where) {
  const num = (k, lo, hi) => inRange(p[k], lo, hi, `${where} params.${k}`);
  switch (type) {
    case 'dash': num('dist', 2, 15); num('width', 0.5, 5); break;
    case 'leap': num('dist', 2, 15); num('radius', 1, 10); break;
    case 'aoe': num('radius', 1, 12); break;
    case 'cone': num('range', 2, 15); num('arc', 20, 360); break;
    case 'projectile': num('count', 1, 30); num('speed', 4, 50); assert.ok(PROJ.includes(p.kind), `${where} kind`); break;
    case 'beam': num('length', 3, 25); num('width', 0.3, 5); num('duration', 0.2, 5); num('ticks', 1, 20); break;
    case 'storm': num('radius', 3, 15); num('strikes', 2, 40); num('interval', 0.03, 1); break;
    case 'pull': num('range', 3, 15); num('radius', 1, 8); break;
    case 'vortex': num('radius', 2, 12); num('duration', 1, 8); num('pull', 1, 15); break;
    case 'zone': num('radius', 1, 12); num('duration', 1, 10); num('ticks', 1, 20); break;
    case 'summon': num('count', 1, 6); num('duration', 2, 30); assert.ok(['wolf', 'turret', 'drone', 'clone', 'crystal'].includes(p.unit?.kind)); break;
    case 'buff': assert.ok(['atk', 'def', 'spd', 'crit'].includes(p.stat)); num('duration', 1, 20); assert.ok(p.value > 0); break;
    case 'heal': num('amount', 0.05, 1); break;
    case 'shield': num('amount', 0.05, 1); num('duration', 1, 20); break;
    case 'teleport': num('dist', 2, 15); if (p.then) assert.ok(SKILL_TYPES.includes(p.then.type), `${where} then.type`); break;
    case 'timestop': num('radius', 2, 15); num('duration', 0.5, 6); break;
    case 'transform': num('duration', 3, 30); break;
    case 'barrage': num('count', 3, 60); num('radius', 2, 15); num('interval', 0.02, 1); break;
  }
}

const rosterC = ROSTER.filter(r => r.file === 'c');

test('ids/names/factions/shardCost match roster file c', () => {
  assert.equal(HEROES.length, rosterC.length);
  assert.deepEqual(HEROES.map(h => h.id).sort(), rosterC.map(r => r.id).sort());
  for (const h of HEROES) {
    const r = rosterC.find(x => x.id === h.id);
    assert.equal(h.name, r.name); assert.equal(h.faction, r.faction); assert.equal(h.shardCost, r.shardCost);
    assert.ok(FACTIONS[h.faction]);
  }
});

for (const h of HEROES) {
  test(`hero ${h.id} schema`, () => {
    const exp = h.shardCost >= 85 ? 5 : h.shardCost >= 60 ? 4 : h.shardCost >= 45 ? 3 : 2;
    assert.equal(h.rarity, exp, 'rarity');
    assert.ok(ROLES.includes(h.role)); assert.ok(['fiziksel', 'enerji'].includes(h.attackType));
    assert.ok(typeof h.title === 'string' && h.title.length > 2);
    assert.ok(typeof h.bio === 'string' && h.bio.length > 80);
    inRange(h.base.hp, 900, 1800, 'hp'); inRange(h.base.atk, 90, 170, 'atk'); inRange(h.base.def, 40, 120, 'def');
    inRange(h.base.crit, 5, 20, 'crit'); inRange(h.base.spd, 5, 8, 'spd');
    checkModel(h.model, h.id, true);
    assert.ok(STYLES.includes(h.anim));
    const combo = h.basic.combo;
    assert.ok(combo.length >= 3 && combo.length <= 5);
    combo.forEach((c, i) => checkHit(c, `${h.id} combo${i}`));
    assert.ok(combo.at(-1).dmg >= Math.max(...combo.map(c => c.dmg)), 'last hit strongest');
    assert.equal(h.skills.length, 4);
    const ids = new Set();
    h.skills.forEach((s, i) => {
      const w = `${h.id}.${s.id}`;
      assert.ok(s.id && !ids.has(s.id)); ids.add(s.id);
      assert.ok(s.name && s.desc);
      assert.ok(SKILL_TYPES.includes(s.type), `${w} type ${s.type}`);
      assert.ok(SKILL_ANIMS.includes(s.anim), `${w} anim`);
      assert.ok(FX.includes(s.fx), `${w} fx`); assert.ok(SFX.includes(s.sfx), `${w} sfx`); assert.match(s.color, HEX);
      inRange(s.power, 1.5, 9, `${w} power`);
      if (i < 3) { assert.ok(!s.ult); inRange(s.cd, 5, 12, `${w} cd`); }
      else { assert.equal(s.ult, true); inRange(s.cd, 18, 30, `${w} cd`); }
      checkParams(s.type, s.params, w);
    });
    assert.ok(h.passive.name && h.passive.desc);
    for (const k of Object.keys(h.passive.stat)) assert.ok(STATS.includes(k));
    assert.ok(h.costumes.length >= 3 && h.costumes.length <= 4);
    assert.equal(h.costumes[0].id, 'base'); assert.equal(h.costumes[0].name, 'Klasik'); assert.equal(h.costumes[0].price.crystals, 0);
    const cids = new Set();
    h.costumes.forEach((c, i) => {
      const w = `${h.id}/${c.id}`;
      assert.ok(!cids.has(c.id)); cids.add(c.id);
      assert.ok(c.name && c.desc);
      assert.ok(!BANNED.test(c.name) && !BANNED.test(c.desc), `${w} banned word`);
      if (i > 0) {
        inRange(c.price.crystals, 150, 600, `${w} price`);
        const m = c.model;
        assert.ok(m.body || m.height || m.parts || m.addParts, `${w} must change shape`);
        assert.ok(m.parts || m.addParts, `${w} must change parts`);
        checkModel(m, w, false);
        if (c.fxColor) assert.match(c.fxColor, HEX);
        if (c.anim) assert.ok(STYLES.includes(c.anim));
        for (const k of Object.keys(c.skillNames || {})) assert.ok(ids.has(k), `${w} skillNames key ${k}`);
        assert.ok(Object.keys(c.bonus).length > 0);
      }
      for (const k of Object.keys(c.bonus)) assert.ok(STATS.includes(k));
    });
    assert.ok(!BANNED.test(h.bio) && !BANNED.test(h.title));
  });
}

test('Aeon has the highest stats; Omnar and Zerath are giant-scale', () => {
  const aeon = HEROES.find(h => h.id === 'aeon');
  for (const h of HEROES) assert.ok(aeon.base.atk >= h.base.atk && aeon.base.hp >= h.base.hp);
  for (const id of ['omnar', 'zerath']) assert.ok(HEROES.find(h => h.id === id).model.height >= 3);
});
