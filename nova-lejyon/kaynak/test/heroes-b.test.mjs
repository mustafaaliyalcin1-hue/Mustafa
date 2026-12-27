// node --test test/heroes-b.test.mjs — schema validation for src/data/heroes_b.js
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { HEROES } from '../src/data/heroes_b.js';
import { ROSTER } from '../src/data/roster.js';

const PART_TYPES = `helmet_full helmet_visor helmet_wolf helmet_samurai mask_eye mask_full mask_grin hood crown horns halo clock_halo antenna fox_ears
hair_long hair_spiky hair_bun beard goggles flame_head crystal_head chest_plate chest_gem shoulder_pads shoulder_spikes shoulder_rockets cape cape_holo
wing_cape scarf belt backpack jetpack wings_mech wings_feather wings_energy tail fur_collar spine_crystals lab_coat robe samurai_armor plates_orbit nebula_body
gauntlets boxing_gloves bracers arm_cannon rope_launchers boots_armored jet_boots greaves knee_spikes hoverboard sword katana greatsword void_sword axe glaive
spear banner_spear staff time_staff bow pistol rifle daggers whip chain yoyo disc_shield orb book scythe batons eyes_glow glow_lines aura runes_orbit
orbit_orbs electric_arcs crystal_shards lava_cracks water_body light_prism stars_sparkle`.split(/\s+/);
const SKILL_TYPES = 'dash leap aoe cone projectile beam storm pull vortex zone summon buff heal shield teleport timestop transform barrage'.split(' ');
const FX = 'lightning fire ice energy shadow cosmic nature tech water sound light void time crystal rope chaos physical'.split(' ');
const SFX = 'hit hit_heavy slash punch kick shoot laser explosion thunder fire ice rope energy dash jump land whoosh heal shield charge ult roar magic void water sonic crystal metal'.split(' ');
const BODIES = 'slim athletic heavy brute giant cosmic beast robot'.split(' ');
const ANIMS = 'brawler swords gunner mage acrobat heavy flyer'.split(' ');
const HIT_ANIMS = 'punch kick slash thrust smash shoot cast spin'.split(' ');
const SKILL_ANIMS = 'cast leap dash spin slam charge shoot beam summon roar'.split(' ');
const PROJ = 'bolt orb arrow bullet blade rope'.split(' ');
const COLOR_KEYS = 'primary secondary accent glow skin hair'.split(' ');
const STAT_KEYS = 'atk crit def hp spd'.split(' ');
const HEX = /^#[0-9a-f]{6}$/i;
const BANNED = /marvel|spider|örümcek|iron ?man|thor|hulk|wolverine|deadpool|venom|panther|groot|rocket|star-?lord|gamora|mantis|storm\b|cyclops|thanos|doom|galactus|avenger|x-men|joker|batman|reed|susan|johnny|ben grimm|magneto|black widow|hawkeye|captain/i;
const inR = (v, a, b) => typeof v === 'number' && Number.isFinite(v) && v >= a && v <= b;
const rarityFor = c => (c >= 85 ? 5 : c >= 60 ? 4 : c >= 45 ? 3 : 2);

function checkParts(parts, where) {
  assert.ok(Array.isArray(parts), `${where} parts array`);
  for (const p of parts) {
    assert.ok(PART_TYPES.includes(p.type), `${where}: unknown part ${p.type}`);
    if (p.color != null) assert.ok(COLOR_KEYS.includes(p.color) || HEX.test(p.color), `${where}: bad part color ${p.color}`);
    if (p.side != null) assert.ok(['L', 'R', 'both'].includes(p.side), `${where}: side`);
    if (p.size != null) assert.ok(inR(p.size, 0.5, 2), `${where}: size ${p.size}`);
  }
}
function checkColors(c, where, full) {
  for (const [k, v] of Object.entries(c)) { assert.ok(COLOR_KEYS.includes(k), `${where}: color key ${k}`); assert.match(v, HEX, `${where}: ${k}`); }
  if (full) for (const k of ['primary', 'secondary', 'accent', 'skin', 'glow']) assert.ok(c[k], `${where}: missing color ${k}`);
}
function checkHit(h, where) {
  assert.ok(inR(h.dmg, 0.8, 2.2), `${where} dmg`); assert.ok(inR(h.range, 1.6, 12), `${where} range`);
  assert.ok(HIT_ANIMS.includes(h.anim), `${where} anim`); assert.ok(typeof h.arc === 'number', `${where} arc`);
  if (h.proj) { assert.ok(PROJ.includes(h.proj.kind), `${where} proj kind`); assert.ok(h.proj.speed > 0 && HEX.test(h.proj.color) && h.proj.size > 0); }
  else assert.ok(h.arc > 0, `${where} melee arc`);
  if (h.knock != null) assert.ok(inR(h.knock, 0, 8));
  if (h.fx) assert.ok(FX.includes(h.fx), `${where} fx`); if (h.sfx) assert.ok(SFX.includes(h.sfx), `${where} sfx`);
}

const mine = ROSTER.filter(r => r.file === 'b');

test('ids match roster file b exactly', () => {
  assert.equal(HEROES.length, 13);
  assert.deepEqual(HEROES.map(h => h.id).sort(), mine.map(r => r.id).sort());
  for (const h of HEROES) {
    const r = mine.find(x => x.id === h.id);
    assert.equal(h.name, r.name); assert.equal(h.faction, r.faction); assert.equal(h.shardCost, r.shardCost);
    assert.equal(h.rarity, rarityFor(h.shardCost), `${h.id} rarity`);
  }
});

for (const h of HEROES) test(`hero ${h.id}`, () => {
  assert.ok(h.title && h.bio && h.bio.length > 60, 'title/bio');
  assert.ok(['savasci', 'nisanci', 'tank', 'buyucu', 'destek'].includes(h.role));
  assert.ok(['fiziksel', 'enerji'].includes(h.attackType));
  const b = h.base;
  assert.ok(inR(b.hp, 900, 1800) && inR(b.atk, 90, 170) && inR(b.def, 40, 120) && inR(b.crit, 5, 20) && inR(b.spd, 5, 8), 'base ranges');
  assert.ok(BODIES.includes(h.model.body)); assert.ok(inR(h.model.height, 1.6, 3.2));
  checkColors(h.model.colors, h.id, true); checkParts(h.model.parts, h.id);
  assert.ok(ANIMS.includes(h.anim));
  const combo = h.basic.combo;
  assert.ok(combo.length >= 3 && combo.length <= 5);
  combo.forEach((x, i) => checkHit(x, `${h.id} hit${i}`));
  assert.ok(combo.at(-1).dmg >= Math.max(...combo.map(x => x.dmg)), 'last hit strongest');
  if (h.role === 'nisanci') assert.ok(combo.some(x => x.proj), 'ranged uses proj');
  assert.equal(h.skills.length, 4);
  const ids = new Set();
  h.skills.forEach((s, i) => {
    const w = `${h.id}.${s.id}`;
    assert.ok(s.id && !ids.has(s.id), `${w} unique id`); ids.add(s.id);
    assert.ok(s.name && s.desc, w);
    assert.ok(SKILL_TYPES.includes(s.type), `${w} type ${s.type}`);
    assert.ok(SKILL_ANIMS.includes(s.anim), `${w} anim`); assert.ok(FX.includes(s.fx), `${w} fx`); assert.ok(SFX.includes(s.sfx), `${w} sfx`);
    assert.match(s.color, HEX); assert.ok(inR(s.power, 1.5, 9), `${w} power`); assert.ok(s.params && typeof s.params === 'object');
    if (i < 3) { assert.ok(!s.ult, `${w} not ult`); assert.ok(inR(s.cd, 5, 14), `${w} cd`); }
    else { assert.equal(s.ult, true, `${w} ult`); assert.ok(inR(s.cd, 18, 30), `${w} ult cd`); assert.ok(s.power >= 6, `${w} strong ult`); }
    if (s.type === 'teleport' && s.params.then) assert.ok(SKILL_TYPES.includes(s.params.then.type));
  });
  assert.ok(new Set(h.skills.map(s => s.type)).size >= 3, 'varied skill types');
  assert.ok(h.passive.name && h.passive.desc);
  for (const [k, v] of Object.entries(h.passive.stat)) { assert.ok(STAT_KEYS.includes(k)); assert.ok(v > 0 && v <= 10); }
  const cs = h.costumes;
  assert.ok(cs.length >= 3 && cs.length <= 4, 'costume count');
  assert.equal(cs[0].id, 'base'); assert.equal(cs[0].name, 'Klasik'); assert.equal(cs[0].price.crystals, 0);
  assert.equal(new Set(cs.map(c => c.id)).size, cs.length, 'unique costume ids');
  for (const c of cs.slice(1)) {
    const w = `${h.id}/${c.id}`;
    assert.ok(c.name && c.desc, w); assert.ok(inR(c.price.crystals, 150, 600), `${w} price`);
    const m = c.model;
    const shape = m.body || m.height || m.parts || m.addParts;
    assert.ok(shape, `${w} must change shape`);
    if (m.body) assert.ok(BODIES.includes(m.body)); if (m.height) assert.ok(inR(m.height, 1.6, 3.2));
    if (m.colors) checkColors(m.colors, w, false);
    if (m.parts) checkParts(m.parts, w); if (m.addParts) checkParts(m.addParts, w);
    if (c.fxColor) assert.match(c.fxColor, HEX); if (c.anim) assert.ok(ANIMS.includes(c.anim));
    if (c.skillNames) for (const k of Object.keys(c.skillNames)) assert.ok(ids.has(k), `${w} skillNames key ${k}`);
    for (const [k, v] of Object.entries(c.bonus)) { assert.ok(STAT_KEYS.includes(k)); assert.ok(v > 0 && v <= 5); }
  }
  // originality guard: no franchise names in any text
  // only player-facing text (type keys like 'storm'/'shoulder_rockets' are contract enums)
  const text = [h.title, h.bio, h.passive.name, h.passive.desc, ...h.skills.flatMap(s => [s.name, s.desc]),
    ...h.costumes.flatMap(c => [c.name, c.desc, ...Object.values(c.skillNames || {})])].join(' | ');
  assert.ok(!BANNED.test(text), `${h.id}: banned franchise word ${text.match(BANNED)?.[0]}`);
});
