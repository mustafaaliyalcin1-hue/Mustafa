// Tests for src/gen/classes/efsanevi.js (ClassTemplate, CONTRACT_V2.md §1)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import C from '../src/gen/classes/efsanevi.js';

const PART_V1 = `helmet_full helmet_visor helmet_wolf helmet_samurai mask_eye mask_full mask_grin hood crown horns halo clock_halo antenna fox_ears
hair_long hair_spiky hair_bun beard goggles flame_head crystal_head chest_plate chest_gem shoulder_pads shoulder_spikes shoulder_rockets cape
cape_holo wing_cape scarf belt backpack jetpack wings_mech wings_feather wings_energy tail fur_collar spine_crystals lab_coat robe samurai_armor
plates_orbit nebula_body gauntlets boxing_gloves bracers arm_cannon rope_launchers boots_armored jet_boots greaves knee_spikes hoverboard sword
katana greatsword void_sword axe glaive spear banner_spear staff time_staff bow pistol rifle daggers whip chain yoyo disc_shield orb book scythe
batons eyes_glow glow_lines aura runes_orbit orbit_orbs electric_arcs crystal_shards lava_cracks water_body light_prism stars_sparkle`;
const PART_V2 = `helmet_knight helmet_bug helmet_tech_full mask_oni mask_plague mask_crystal visor_band crown_spikes crown_halo_double horns_ram horns_long
ears_elf third_eye head_fins tentacle_crown skull_helm hat_wizard hood_tech armor_heavy armor_light chest_runes chest_core_tri shoulder_wings
shoulder_crystal cape_tattered cape_long cloak_feather sash harness quiver sheath_back wings_bat wings_crystal wings_butterfly wings_mech2
tail_scorpion tail_crystal back_ring back_portal spikes_back tabard scarf_long tubes_back claws_energy arm_shield arm_drill gauntlet_big
bracers_rune leg_armor boots_wing boots_spike roller_boots tentacle_arms hammer mace halberd trident chakram twin_blades energy_bow sniper gatling
cannon_shoulder wand tome_floating lantern fan_blades scythe_double gun_blade shield_tower shield_energy fx_fire_aura fx_ice_aura fx_void_aura
fx_light_rays fx_leaves fx_bubbles fx_glitch fx_sparks fx_smoke_trail fx_rings fx_petals fx_code_rain fx_ember_float fx_star_crown`;
const PARTS = new Set((PART_V1 + ' ' + PART_V2).split(/\s+/).filter(Boolean));
const HAIR = new Set('short long ponytail spiky braid mane tendrils bun mohawk afro bald'.split(' '));
const BODIES = new Set('slim athletic heavy brute giant cosmic beast robot'.split(' '));
const STYLES = new Set('brawler swords gunner mage acrobat heavy flyer'.split(' '));
const HIT_ANIMS = new Set('punch kick slash thrust smash shoot cast spin'.split(' '));
const SKILL_ANIMS = new Set('cast leap dash spin slam charge shoot beam summon roar'.split(' '));
const FX = new Set('lightning fire ice energy shadow cosmic nature tech water sound light void time crystal rope chaos physical'.split(' '));
const SFX = new Set(('hit hit_heavy slash punch kick shoot laser explosion thunder fire ice rope energy dash jump land whoosh heal shield charge ult ' +
  'roar magic void water sonic crystal metal').split(' '));
const ELEMENTS = new Set('fire ice lightning water nature void light shadow cosmic tech sound time crystal physical chaos poison'.split(' '));
const STATUSES = new Set('burn chill freeze shock wet poison bleed mark weaken armorbreak slow stun knockup silence'.split(' '));
const TYPES_V1 = 'dash leap aoe cone projectile beam storm pull vortex zone summon buff heal shield teleport timestop transform barrage';
const TYPES_V2 = 'chain ricochet clone blink_strike wall mine rain orbit charge_shot air_launch ground_spike mark drain taunt reflect revive whirl shockwave portal time_rewind fly_dive beam_sweep';
const SKILL_TYPES = new Set((TYPES_V1 + ' ' + TYPES_V2).split(' '));
const TRAIT_IDS = new Set(`can_emici kritik_zincir kombo_patlamasi kacis_yenileme kacis_kalkani olumden_cagri yanik_yigini buz_kirici ofke_modu diken_zirh
infaz sogutma_iadesi takim_sifasi yorunge_bicaklari cift_ziplama_sok gok_gurultusu golge_adim isik_kalkani zaman_yankisi kristal_buyume
zehirli_darbe kanama sersemletici_son hizlanan_kombo enerji_birikimi yikici_agir savunma_durusu mukemmel_savusturma karsi_saldiri
hayalet_klon girdap_cekim elektrik_alani ates_izi buz_izi yildiz_tozu bosluk_yarasi kutsal_isik ruh_emme demir_irade son_nefes
avci_isareti cifte_vurus yankili_yetenek mermi_yagmuru drone_destek taret_kurucu sifaci_ruh kalkan_paylasimi hiz_rüzgari
yercekimi_ezme portal_kacis ikinci_sans ofkeli_ulti sessizlestirici mana_seli cikis_saldirisi giris_patlamasi sert_deri geri_tepme kaos_zarı`.split(/\s+/));
const TIERS = ['gelismis', 'efsanevi', 'kozmik', 'alt_evren', 'gelecek', 'gecmis', 'etkinlik', 'animasyonlu', 'gizli'];
const ANIMATED = new Set(['runes_orbit', 'orbit_orbs', 'electric_arcs', 'plates_orbit', 'aura', 'crystal_shards', 'stars_sparkle', 'nebula_body',
  'lava_cracks', 'light_prism', ...[...PARTS].filter((p) => p.startsWith('fx_'))]);
const HEX = /^#[0-9a-f]{6}$/i;
const COLOR_OP = /^(#[0-9a-f]{6}|hue:[+-]\d+|light:[+-][\d.]+|swap:(primary|secondary|accent|glow|skin|hair))$/i;
const PART_COLOR = /^(primary|secondary|accent|glow|skin|hair|#[0-9a-f]{6})$/i;
const uniq = (a) => new Set(a).size === a.length;
const inRange = (v, a, b) => (Array.isArray(v) ? v.every((x) => x >= a && x <= b) && v[0] <= v[1] : v >= a && v <= b);

test('identity and basic fields', () => {
  assert.equal(C.id, 'efsanevi');
  assert.equal(C.name, 'Efsanevi');
  assert.ok(C.desc.length > 40);
  assert.match(C.color, HEX);
  assert.match(C.emblem, /^M[\d\s.,hHvVlLzZmM-]+$/);
  assert.ok(['fiziksel', 'enerji', 'mix'].includes(C.attackType));
  for (const r of ['savasci', 'nisanci', 'tank', 'buyucu', 'destek']) assert.ok(C.roles[r] >= 0);
  for (const k of ['hp', 'atk', 'def', 'crit', 'spd']) { assert.equal(C.stats[k].length, 2); assert.ok(C.stats[k][0] < C.stats[k][1]); }
  assert.ok(C.elements.length >= 3 && C.elements.every((e) => ELEMENTS.has(e)));
});

test('names: counts, uniqueness, combos', () => {
  const { first, last, epithets } = C.names;
  assert.ok(first.length >= 80, 'first ' + first.length);
  assert.ok(last.length >= 60, 'last ' + last.length);
  assert.ok(epithets.length >= 50, 'epithets ' + epithets.length);
  assert.ok(uniq(first) && uniq(last) && uniq(epithets));
  assert.ok(first.length * last.length >= 600);
  for (const n of [...first, ...last, ...epithets]) assert.ok(typeof n === 'string' && n.length >= 2 && !/[{}]/.test(n), n);
});

test('palettes and bodies', () => {
  assert.ok(C.palettes.length >= 30);
  for (const p of C.palettes) for (const k of ['primary', 'secondary', 'accent', 'glow', 'skin', 'hair']) assert.match(p[k], HEX, k);
  assert.ok(C.bodies.length >= 3);
  for (const b of C.bodies) { assert.ok(BODIES.has(b.body)); assert.ok(inRange(b.height, 1.6, 3.2)); assert.ok(b.w > 0); }
});

test('parts, hair, anims only from contract enums', () => {
  for (const slot of ['head', 'torso', 'arms', 'legs', 'weapons', 'fx']) {
    assert.ok(C.parts[slot].length >= 3, slot);
    for (const p of C.parts[slot]) assert.ok(PARTS.has(p), slot + ':' + p);
  }
  for (const h of C.parts.hair) assert.ok(HAIR.has(h), h);
  assert.ok(C.anims.length >= 3 && C.anims.every((a) => STYLES.has(a)));
});

function checkHit(h, where) {
  assert.ok(inRange(h.dmg, 0.8, 2.2), where + ' dmg ' + h.dmg);
  assert.ok(inRange(h.range, 1.6, 12), where + ' range');
  assert.ok(h.arc > 0 && h.arc <= 360, where + ' arc');
  assert.ok(HIT_ANIMS.has(h.anim), where + ' anim ' + h.anim);
  if (h.fx) assert.ok(FX.has(h.fx), where + ' fx');
  if (h.sfx) assert.ok(SFX.has(h.sfx), where + ' sfx');
  if (h.knock != null) assert.ok(inRange(h.knock, 0, 8));
  if (h.proj) assert.ok(['bolt', 'orb', 'arrow', 'bullet', 'blade', 'rope'].includes(h.proj.kind) && h.proj.speed > 0);
}

test('combos, heavies, airs', () => {
  assert.ok(C.combos.length >= 10);
  C.combos.forEach((c, i) => {
    assert.ok(c.length >= 3 && c.length <= 5, 'combo len ' + i);
    c.forEach((h, j) => checkHit(h, `combo${i}.${j}`));
    const last = c[c.length - 1].dmg;
    assert.ok(c.every((h) => h.dmg <= last), 'last hit strongest ' + i);
  });
  assert.ok(C.heavies.length >= 6); C.heavies.forEach((h, i) => checkHit(h, 'heavy' + i));
  assert.ok(C.airs.length >= 4); C.airs.forEach((h, i) => checkHit(h, 'air' + i));
  assert.ok(Math.min(...C.heavies.map((h) => h.dmg)) >= 1.8, 'heavies are heavy');
});

function checkSkill(s, ult) {
  const w = s.id;
  assert.match(s.id, /^ef_[a-z0-9_]+$/);
  assert.ok(Array.isArray(s.names) && s.names.length >= 3 && uniq(s.names), w + ' names');
  assert.ok(typeof s.desc === 'string' && s.desc.length >= 25, w + ' desc');
  assert.ok(SKILL_TYPES.has(s.type), w + ' type ' + s.type);
  assert.ok(SKILL_ANIMS.has(s.anim), w + ' anim');
  assert.ok(s.fx === '{element}' || FX.has(s.fx), w + ' fx');
  assert.ok(SFX.has(s.sfx), w + ' sfx');
  assert.ok(!s.color || s.color === '{element}' || HEX.test(s.color));
  assert.ok(!s.element || s.element === '{hero}' || ELEMENTS.has(s.element));
  if (ult) { assert.equal(s.ult, true, w); assert.ok(inRange(s.cd, 18, 30), w + ' cd'); assert.ok(/^ULTİ:/.test(s.desc)); }
  else { assert.ok(!s.ult); assert.ok(inRange(s.cd, 5, 12), w + ' cd'); }
  assert.ok(inRange(s.power, 1.5, 9), w + ' power');
  assert.ok(s.params && typeof s.params === 'object');
  for (const [k, v] of Object.entries(s.params)) {
    if (Array.isArray(v)) { assert.equal(v.length, 2, w + '.' + k); assert.ok(v[0] <= v[1] && v.every(Number.isFinite), w + '.' + k); }
    else assert.ok(v !== undefined && v !== null && !(typeof v === 'number' && !Number.isFinite(v)), w + '.' + k);
  }
  if (s.status) { assert.ok(STATUSES.has(s.status.id)); assert.ok(s.status.chance > 0 && s.status.chance <= 1 && s.status.time > 0); }
}

const REQUIRED = {
  dash: ['dist', 'width'], leap: ['dist', 'radius'], aoe: ['radius'], cone: ['range', 'arc'], projectile: ['count', 'speed', 'kind'],
  beam: ['length', 'width', 'duration', 'ticks'], storm: ['radius', 'strikes', 'interval'], pull: ['range', 'radius'],
  vortex: ['radius', 'duration', 'pull'], zone: ['radius', 'duration', 'ticks'], summon: ['count', 'duration', 'unit'],
  buff: ['stat', 'value', 'duration'], heal: ['amount'], shield: ['amount', 'duration'], teleport: ['dist'], timestop: ['radius', 'duration'],
  transform: ['duration'], barrage: ['count', 'radius', 'interval'], chain: ['jumps', 'range', 'decay'], ricochet: ['bounces', 'speed'],
  clone: ['count', 'duration'], blink_strike: ['hits', 'range'], wall: ['length', 'duration'], mine: ['count', 'radius', 'arm'],
  rain: ['radius', 'count', 'duration'], orbit: ['count', 'radius', 'duration'], charge_shot: ['charge', 'width', 'length'],
  air_launch: ['radius', 'height'], ground_spike: ['count', 'length'], mark: ['duration', 'detonate'], drain: ['radius', 'duration', 'lifesteal'],
  taunt: ['radius', 'duration'], reflect: ['duration', 'frac'], revive: ['hp'], whirl: ['radius', 'duration'], shockwave: ['length', 'width', 'speed'],
  portal: ['dist', 'count'], time_rewind: ['seconds'], fly_dive: ['height', 'radius'], beam_sweep: ['length', 'width', 'arc', 'duration'],
};

test('skills and ults: counts, enums, ranges, ids', () => {
  assert.ok(C.skills.length >= 40, 'skills ' + C.skills.length);
  assert.ok(C.ults.length >= 16, 'ults ' + C.ults.length);
  C.skills.forEach((s) => checkSkill(s, false));
  C.ults.forEach((s) => checkSkill(s, true));
  const all = [...C.skills, ...C.ults];
  assert.ok(uniq(all.map((s) => s.id)), 'unique skill ids');
  const names = all.flatMap((s) => s.names);
  assert.ok(uniq(names), 'unique skill names: ' + names.filter((n, i) => names.indexOf(n) !== i).join(','));
  for (const s of all) for (const k of REQUIRED[s.type]) assert.ok(k in s.params, s.id + ' missing ' + k);
  // variety: v1 + v2 types both well represented
  const types = new Set(all.map((s) => s.type));
  assert.ok(types.size >= 30, 'type variety ' + types.size);
  assert.ok([...types].filter((t) => TYPES_V2.split(' ').includes(t)).length >= 18, 'v2 types');
  // summon kinds valid
  for (const s of all.filter((x) => x.type === 'summon')) assert.ok(['wolf', 'turret', 'drone', 'clone', 'crystal'].includes(s.params.unit.kind));
  // ≥ 167 distinct kits possible
  assert.ok(C.combos.length * C.skills.length * C.ults.length * C.traits.length >= 167 * 50);
});

test('traits and passives', () => {
  assert.ok(C.traits.length >= 12 && uniq(C.traits));
  for (const t of C.traits) assert.ok(TRAIT_IDS.has(t), t);
  assert.ok(C.passives.length >= 15);
  const keys = new Set(['atk', 'def', 'hp', 'crit', 'spd']);
  for (const p of C.passives) {
    assert.ok(p.name && p.desc.length > 10);
    assert.ok(Object.keys(p.stat).length >= 1 && Object.keys(p.stat).every((k) => keys.has(k) && Number.isFinite(p.stat[k])));
  }
  assert.ok(uniq(C.passives.map((p) => p.name)));
});

test('sfx/voice profiles', () => {
  assert.ok(C.sfx.timbres.length >= 2 && C.sfx.pitch[0] < C.sfx.pitch[1]);
  assert.ok(C.voice.pitch[0] < C.voice.pitch[1] && C.voice.rate[0] < C.voice.rate[1]);
});

test('costume themes: 9 tiers × ≥8, valid parts/colors, animated tier', () => {
  const seen = [];
  for (const tier of TIERS) {
    const list = C.costumeThemes[tier];
    assert.ok(Array.isArray(list) && list.length >= 8, tier);
    for (const th of list) {
      assert.ok(th.names.length >= 2 && th.desc.length > 20, tier);
      seen.push(...th.names);
      const m = th.model;
      assert.ok(m && (m.addParts?.length || m.body || m.colors), tier + ' shape change');
      if (m.body) assert.ok(BODIES.has(m.body));
      if (m.heightMul) assert.ok(inRange(m.heightMul, 0.8, 1.3));
      if (m.hair) assert.ok(HAIR.has(m.hair));
      for (const p of m.addParts || []) {
        assert.ok(PARTS.has(p.type), tier + ' part ' + p.type);
        if (p.color) assert.match(p.color, PART_COLOR);
        if (p.side) assert.ok(['L', 'R', 'both'].includes(p.side));
        if (p.size) assert.ok(inRange(p.size, 0.5, 2));
      }
      for (const r of m.removeParts || []) assert.ok(PARTS.has(r), tier + ' remove ' + r);
      for (const v of Object.values(m.colors || {})) assert.match(v, COLOR_OP);
      if (th.fxColor) assert.match(th.fxColor, COLOR_OP);
      if (th.anim) assert.ok(STYLES.has(th.anim));
      assert.ok(th.bonus && Object.keys(th.bonus).length >= 1);
      if (tier === 'animasyonlu') assert.ok((m.addParts || []).filter((p) => ANIMATED.has(p.type)).length >= 2, 'animated fx parts');
    }
  }
  assert.ok(uniq(seen), 'unique costume theme names');
});

test('bios and lines', () => {
  assert.ok(C.bios.length >= 30 && uniq(C.bios));
  for (const b of C.bios) { assert.ok(b.includes('{name}') && b.includes('{epithet}'), b); }
  assert.ok(C.lines.intro.length >= 12 && C.lines.ult.length >= 12 && C.lines.victory.length >= 12 && C.lines.hurt.length >= 8);
  for (const k of ['intro', 'ult', 'victory', 'hurt']) assert.ok(uniq(C.lines[k]));
});

test('no franchise names', () => {
  const txt = JSON.stringify(C).toLowerCase();
  for (const bad of ['marvel', 'avenger', 'thor', 'excalibur', 'arthur', 'lancelot', 'mjolnir', 'conan', 'zelda', 'sauron', 'gandalf', 'aragorn', 'spartan']) {
    assert.ok(!new RegExp('\\b' + bad + '\\b').test(txt), bad);
  }
});
