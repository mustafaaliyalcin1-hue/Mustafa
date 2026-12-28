// node --test test/class-uzayli.test.mjs — ClassTemplate "uzayli" şema / sayım / enum / aralık kontrolleri
import test from 'node:test';
import assert from 'node:assert/strict';
import T from '../src/gen/classes/uzayli.js';

const PART_V1 = `helmet_full helmet_visor helmet_wolf helmet_samurai mask_eye mask_full mask_grin hood crown horns halo clock_halo antenna fox_ears
hair_long hair_spiky hair_bun beard goggles flame_head crystal_head chest_plate chest_gem shoulder_pads shoulder_spikes shoulder_rockets cape cape_holo
wing_cape scarf belt backpack jetpack wings_mech wings_feather wings_energy tail fur_collar spine_crystals lab_coat robe samurai_armor plates_orbit
nebula_body gauntlets boxing_gloves bracers arm_cannon rope_launchers boots_armored jet_boots greaves knee_spikes hoverboard sword katana greatsword
void_sword axe glaive spear banner_spear staff time_staff bow pistol rifle daggers whip chain yoyo disc_shield orb book scythe batons eyes_glow
glow_lines aura runes_orbit orbit_orbs electric_arcs crystal_shards lava_cracks water_body light_prism stars_sparkle`;
const PART_V2 = `helmet_knight helmet_bug helmet_tech_full mask_oni mask_plague mask_crystal visor_band crown_spikes crown_halo_double horns_ram horns_long
ears_elf third_eye head_fins tentacle_crown skull_helm hat_wizard hood_tech armor_heavy armor_light chest_runes chest_core_tri shoulder_wings
shoulder_crystal cape_tattered cape_long cloak_feather sash harness quiver sheath_back wings_bat wings_crystal wings_butterfly wings_mech2 tail_scorpion
tail_crystal back_ring back_portal spikes_back tabard scarf_long tubes_back claws_energy arm_shield arm_drill gauntlet_big bracers_rune leg_armor
boots_wing boots_spike roller_boots tentacle_arms hammer mace halberd trident chakram twin_blades energy_bow sniper gatling cannon_shoulder wand
tome_floating lantern fan_blades scythe_double gun_blade shield_tower shield_energy fx_fire_aura fx_ice_aura fx_void_aura fx_light_rays fx_leaves
fx_bubbles fx_glitch fx_sparks fx_smoke_trail fx_rings fx_petals fx_code_rain fx_ember_float fx_star_crown`;
const PART_TYPES = new Set((PART_V1 + ' ' + PART_V2).split(/\s+/).filter(Boolean));
const HAIR = new Set(['short', 'long', 'ponytail', 'spiky', 'braid', 'mane', 'tendrils', 'bun', 'mohawk', 'afro', 'bald']);
const BODIES = new Set(['slim', 'athletic', 'heavy', 'brute', 'giant', 'cosmic', 'beast', 'robot']);
const ANIM_STYLES = new Set(['brawler', 'swords', 'gunner', 'mage', 'acrobat', 'heavy', 'flyer']);
const HIT_ANIMS = new Set(['punch', 'kick', 'slash', 'thrust', 'smash', 'shoot', 'cast', 'spin']);
const SKILL_ANIMS = new Set(['cast', 'leap', 'dash', 'spin', 'slam', 'charge', 'shoot', 'beam', 'summon', 'roar']);
const FX = new Set(['lightning', 'fire', 'ice', 'energy', 'shadow', 'cosmic', 'nature', 'tech', 'water', 'sound', 'light', 'void', 'time', 'crystal', 'rope', 'chaos', 'physical']);
const SFX = new Set(['hit', 'hit_heavy', 'slash', 'punch', 'kick', 'shoot', 'laser', 'explosion', 'thunder', 'fire', 'ice', 'rope', 'energy', 'dash', 'jump', 'land',
  'whoosh', 'heal', 'shield', 'charge', 'ult', 'roar', 'magic', 'void', 'water', 'sonic', 'crystal', 'metal']);
const ELEMENTS = new Set(['fire', 'ice', 'lightning', 'water', 'nature', 'void', 'light', 'shadow', 'cosmic', 'tech', 'sound', 'time', 'crystal', 'physical', 'chaos', 'poison']);
const STATUSES = new Set(['burn', 'chill', 'freeze', 'shock', 'wet', 'poison', 'bleed', 'mark', 'weaken', 'armorbreak', 'slow', 'stun', 'knockup', 'silence']);
const PROJ_KINDS = new Set(['bolt', 'orb', 'arrow', 'bullet', 'blade', 'rope']);
const TRAIT_IDS = new Set(`can_emici kritik_zincir kombo_patlamasi kacis_yenileme kacis_kalkani olumden_cagri yanik_yigini buz_kirici ofke_modu diken_zirh
infaz sogutma_iadesi takim_sifasi yorunge_bicaklari cift_ziplama_sok gok_gurultusu golge_adim isik_kalkani zaman_yankisi kristal_buyume
zehirli_darbe kanama sersemletici_son hizlanan_kombo enerji_birikimi yikici_agir savunma_durusu mukemmel_savusturma karsi_saldiri
hayalet_klon girdap_cekim elektrik_alani ates_izi buz_izi yildiz_tozu bosluk_yarasi kutsal_isik ruh_emme demir_irade son_nefes
avci_isareti cifte_vurus yankili_yetenek mermi_yagmuru drone_destek taret_kurucu sifaci_ruh kalkan_paylasimi hiz_rüzgari
yercekimi_ezme portal_kacis ikinci_sans ofkeli_ulti sessizlestirici mana_seli cikis_saldirisi giris_patlamasi sert_deri geri_tepme kaos_zarı`.split(/\s+/).filter(Boolean));
// required params per SkillType (v1 + v2)
const REQ = {
  dash: ['dist', 'width'], leap: ['dist', 'radius'], aoe: ['radius'], cone: ['range', 'arc'], projectile: ['count', 'spread', 'speed', 'kind'],
  beam: ['length', 'width', 'duration', 'ticks'], storm: ['radius', 'strikes', 'interval'], pull: ['range', 'radius'], vortex: ['radius', 'duration', 'pull'],
  zone: ['radius', 'duration', 'ticks'], summon: ['count', 'duration', 'unit'], buff: ['stat', 'value', 'duration'], heal: ['amount'],
  shield: ['amount', 'duration'], teleport: ['dist'], timestop: ['radius', 'duration'], transform: ['duration', 'atk', 'def', 'scale'],
  barrage: ['count', 'radius', 'interval'],
  chain: ['jumps', 'range', 'decay'], ricochet: ['bounces', 'speed'], clone: ['count', 'duration'], blink_strike: ['hits', 'range'],
  wall: ['length', 'duration'], mine: ['count', 'radius', 'arm'], rain: ['radius', 'count', 'duration'], orbit: ['count', 'radius', 'duration'],
  charge_shot: ['charge', 'width', 'length'], air_launch: ['radius', 'height'], ground_spike: ['count', 'length'], mark: ['duration', 'detonate'],
  drain: ['radius', 'duration', 'lifesteal'], taunt: ['radius', 'duration'], reflect: ['duration', 'frac'], revive: ['hp'],
  whirl: ['radius', 'duration', 'move'], shockwave: ['length', 'width', 'speed'], portal: ['dist', 'count'], time_rewind: ['seconds'],
  fly_dive: ['height', 'radius'], beam_sweep: ['length', 'width', 'arc', 'duration'],
};
const V1_TYPES = ['dash', 'leap', 'aoe', 'cone', 'projectile', 'beam', 'storm', 'pull', 'vortex', 'zone', 'summon', 'buff', 'heal', 'shield', 'teleport', 'timestop', 'transform', 'barrage'];
const HEX = /^#[0-9a-f]{6}$/i;
const COLOR_MOD = /^(#[0-9a-f]{6}|hue:[+-]\d+(\.\d+)?|light:[+-]\d+(\.\d+)?|swap:(primary|secondary|accent|glow|skin|hair))$/i;
const PART_COLOR = /^(primary|secondary|accent|glow|skin|hair|#[0-9a-f]{6})$/i;
const ANIMATED_FX = new Set(['electric_arcs', 'fx_sparks', 'orbit_orbs', 'water_body', 'fx_bubbles', 'crystal_shards', 'fx_light_rays', 'fx_ember_float',
  'fx_smoke_trail', 'fx_glitch', 'fx_code_rain', 'stars_sparkle', 'fx_rings', 'fx_leaves', 'fx_petals', 'aura', 'runes_orbit', 'plates_orbit',
  'fx_fire_aura', 'fx_ice_aura', 'fx_void_aura', 'fx_star_crown', 'nebula_body']);
const TIERS = ['gelismis', 'efsanevi', 'kozmik', 'alt_evren', 'gelecek', 'gecmis', 'etkinlik', 'animasyonlu', 'gizli'];

const range = (v, lo, hi, what) => {
  const arr = Array.isArray(v) ? v : [v, v];
  assert.equal(arr.length, 2, what + ' range shape');
  assert.ok(arr.every(Number.isFinite), what + ' finite');
  assert.ok(arr[0] <= arr[1], what + ' min<=max');
  assert.ok(arr[0] >= lo && arr[1] <= hi, `${what} ${arr} in [${lo},${hi}]`);
};
const uniq = (arr, what) => assert.equal(new Set(arr).size, arr.length, what + ' unique');

test('basic fields', () => {
  assert.equal(T.id, 'uzayli');
  assert.equal(T.name, 'Uzaylı');
  assert.ok(typeof T.desc === 'string' && T.desc.length > 40);
  assert.match(T.color, HEX);
  assert.ok(typeof T.emblem === 'string' && /^M[\d.\s,MmCcLlHhVvZzSsQqTtAa-]+$/.test(T.emblem), 'emblem is a path d string');
  assert.deepEqual(Object.keys(T.roles).sort(), ['buyucu', 'destek', 'nisanci', 'savasci', 'tank']);
  assert.ok(Object.values(T.roles).every((w) => w > 0));
  assert.ok(['fiziksel', 'enerji', 'mix'].includes(T.attackType));
  range(T.stats.hp, 700, 1500, 'hp'); range(T.stats.atk, 70, 150, 'atk'); range(T.stats.def, 30, 110, 'def');
  range(T.stats.crit, 3, 25, 'crit'); range(T.stats.spd, 4.5, 8, 'spd');
  assert.ok(T.elements.length >= 3 && T.elements.every((e) => ELEMENTS.has(e)));
  uniq(T.elements, 'elements');
});

test('names', () => {
  const { first, last, epithets } = T.names;
  assert.ok(first.length >= 80, 'first ' + first.length);
  assert.ok(last.length >= 60, 'last ' + last.length);
  assert.ok(epithets.length >= 50, 'epithets ' + epithets.length);
  uniq(first, 'first'); uniq(last, 'last'); uniq(epithets, 'epithets');
  for (const n of [...first, ...last, ...epithets]) assert.ok(typeof n === 'string' && n.trim() === n && n.length >= 3, n);
  assert.ok(first.length * last.length >= 600);
});

test('palettes, bodies, parts, anims', () => {
  assert.ok(T.palettes.length >= 30);
  for (const p of T.palettes) for (const k of ['primary', 'secondary', 'accent', 'glow', 'skin', 'hair']) assert.match(p[k], HEX, k);
  uniq(T.palettes.map((p) => JSON.stringify(p)), 'palettes');
  assert.ok(T.bodies.length >= 3);
  for (const b of T.bodies) { assert.ok(BODIES.has(b.body), b.body); range(b.height, 1.6, 3.2, 'height'); assert.ok(b.w > 0); }
  for (const slot of ['head', 'torso', 'arms', 'legs', 'weapons', 'fx']) {
    const list = T.parts[slot] || [];
    assert.ok(list.length >= (slot === 'legs' ? 3 : 5), slot);
    for (const p of list) assert.ok(PART_TYPES.has(p), `unknown part ${p}`);
    uniq(list, slot);
  }
  assert.ok(T.parts.hair.length >= 3 && T.parts.hair.every((h) => HAIR.has(h)));
  assert.ok(T.anims.length >= 3 && T.anims.every((a) => ANIM_STYLES.has(a)));
});

const checkHit = (h, what) => {
  assert.ok(h.dmg >= 0.8 && h.dmg <= 2.2, what + ' dmg ' + h.dmg);
  assert.ok(h.range >= 1.6 && h.range <= 12, what + ' range');
  assert.ok(h.arc > 0 && h.arc <= 360, what + ' arc');
  assert.ok(HIT_ANIMS.has(h.anim), what + ' anim ' + h.anim);
  if (h.fx) assert.ok(FX.has(h.fx), what + ' fx');
  if (h.sfx) assert.ok(SFX.has(h.sfx), what + ' sfx');
  if (h.knock != null) assert.ok(h.knock >= 0 && h.knock <= 8);
  if (h.proj) {
    assert.ok(PROJ_KINDS.has(h.proj.kind), what + ' proj kind');
    assert.match(h.proj.color, HEX); assert.ok(h.proj.speed > 0 && h.proj.size > 0);
  }
};

test('combos, heavies, airs', () => {
  assert.ok(T.combos.length >= 10);
  T.combos.forEach((c, i) => {
    assert.ok(c.length >= 3 && c.length <= 5, 'combo len ' + i);
    c.forEach((h, j) => checkHit(h, `combo${i}.${j}`));
    const last = c[c.length - 1].dmg;
    assert.ok(c.slice(0, -1).every((h) => h.dmg < last), 'last hit strongest ' + i);
  });
  uniq(T.combos.map((c) => JSON.stringify(c)), 'combos');
  assert.ok(T.heavies.length >= 6); T.heavies.forEach((h, i) => { checkHit(h, 'heavy' + i); assert.ok(h.dmg >= 1.6); });
  assert.ok(T.airs.length >= 4); T.airs.forEach((h, i) => checkHit(h, 'air' + i));
});

const checkSkill = (s, ult) => {
  const w = s.id;
  assert.match(s.id, /^uz_[a-z0-9_]+$/, 'id prefix');
  assert.ok(Array.isArray(s.names) && s.names.length >= 3, w + ' names'); uniq(s.names, w + ' names');
  assert.ok(typeof s.desc === 'string' && s.desc.includes('{element}') && s.desc.length > 25, w + ' desc');
  if (ult) assert.ok(s.desc.startsWith('ULTİ:'), w + ' ult desc');
  assert.ok(REQ[s.type], w + ' type ' + s.type);
  for (const k of REQ[s.type]) assert.ok(s.params && s.params[k] !== undefined, `${w} param ${k}`);
  for (const [k, v] of Object.entries(s.params)) {
    if (Array.isArray(v)) { assert.equal(v.length, 2, `${w}.${k}`); assert.ok(v[0] <= v[1] && v.every(Number.isFinite), `${w}.${k}`); }
  }
  if (ult) { range(s.cd, 18, 30, w + ' cd'); range(s.power, 4, 9, w + ' power'); }
  else { range(s.cd, 5, 13, w + ' cd'); range(s.power, 1.5, 6, w + ' power'); }
  assert.ok(SKILL_ANIMS.has(s.anim), w + ' anim');
  assert.ok(s.fx === '{element}' || FX.has(s.fx), w + ' fx');
  assert.ok(SFX.has(s.sfx), w + ' sfx');
  if (s.color) assert.ok(s.color === '{element}' || HEX.test(s.color), w + ' color');
  if (s.element) assert.ok(s.element === '{hero}' || ELEMENTS.has(s.element), w + ' element');
  if (s.status) { assert.ok(STATUSES.has(s.status.id), w + ' status'); assert.ok(s.status.chance > 0 && s.status.chance <= 1 && s.status.time > 0); }
  if (s.type === 'projectile') assert.ok(PROJ_KINDS.has(s.params.kind));
  if (s.type === 'summon') assert.ok(['wolf', 'turret', 'drone', 'clone', 'crystal'].includes(s.params.unit.kind));
  if (s.type === 'buff') assert.ok(['atk', 'def', 'spd', 'crit', 'dmgTaken', 'shield'].includes(s.params.stat));
  if (s.type === 'teleport' && s.params.then) assert.ok(REQ[s.params.then.type]);
};

test('skills & ults', () => {
  assert.ok(T.skills.length >= 40, 'skills ' + T.skills.length);
  assert.ok(T.ults.length >= 16, 'ults ' + T.ults.length);
  T.skills.forEach((s) => checkSkill(s, false));
  T.ults.forEach((s) => checkSkill(s, true));
  uniq([...T.skills, ...T.ults].map((s) => s.id), 'skill ids');
  uniq([...T.skills, ...T.ults].flatMap((s) => s.names), 'skill names');
  // variety: many types incl. v1 and v2
  const types = new Set(T.skills.map((s) => s.type));
  assert.ok(types.size >= 30, 'skill type variety ' + types.size);
  assert.ok([...types].filter((t) => V1_TYPES.includes(t)).length >= 12);
  assert.ok([...types].filter((t) => !V1_TYPES.includes(t)).length >= 18);
  assert.ok(new Set(T.ults.map((s) => s.type)).size >= 14, 'ult variety');
  // enough distinct kits for ~167 heroes: combos × C(skills,3) × ults × traits × anims × elements
  assert.ok(T.combos.length * T.skills.length * T.ults.length * T.traits.length > 167 * 50);
});

test('traits & passives & audio', () => {
  assert.ok(T.traits.length >= 12);
  uniq(T.traits, 'traits');
  for (const t of T.traits) assert.ok(TRAIT_IDS.has(t), 'trait ' + t);
  assert.ok(T.passives.length >= 15);
  uniq(T.passives.map((p) => p.name), 'passive names');
  for (const p of T.passives) {
    assert.ok(p.name && p.desc.length > 10);
    const ks = Object.keys(p.stat); assert.ok(ks.length >= 1);
    for (const [k, v] of Object.entries(p.stat)) {
      assert.ok(['atk', 'crit', 'def', 'hp', 'spd'].includes(k), k);
      assert.ok(k === 'crit' ? v > 0 && v <= 8 : v > 0 && v <= 0.15, `${p.name} ${k}=${v}`);
    }
  }
  assert.ok(T.sfx.timbres.length >= 2); range(T.sfx.pitch, 0.3, 3, 'sfx pitch');
  range(T.voice.pitch, 0.1, 2, 'voice pitch'); range(T.voice.rate, 0.5, 2, 'voice rate');
});

test('costume themes', () => {
  const allNames = [];
  for (const tier of TIERS) {
    const list = T.costumeThemes[tier];
    assert.ok(Array.isArray(list) && list.length >= 8, tier + ' count');
    for (const th of list) {
      const w = `${tier}:${th.names[0]}`;
      assert.ok(th.names.length >= 2, w); allNames.push(...th.names);
      assert.ok(typeof th.desc === 'string' && th.desc.length > 20, w + ' desc');
      const m = th.model; assert.ok(m && typeof m === 'object', w + ' model');
      // shape must change, not only color
      assert.ok((m.addParts && m.addParts.length) || m.body || m.removeParts || m.hair, w + ' shape change');
      if (m.body) assert.ok(BODIES.has(m.body), w + ' body');
      if (m.heightMul != null) assert.ok(m.heightMul >= 0.8 && m.heightMul <= 1.3, w);
      if (m.hair) assert.ok(HAIR.has(m.hair), w + ' hair');
      for (const p of m.addParts || []) {
        assert.ok(PART_TYPES.has(p.type), `${w} part ${p.type}`);
        if (p.color) assert.match(p.color, PART_COLOR, w);
        if (p.side) assert.ok(['L', 'R', 'both'].includes(p.side));
        if (p.size != null) assert.ok(p.size >= 0.5 && p.size <= 2);
      }
      for (const r of m.removeParts || []) assert.ok(PART_TYPES.has(r), w + ' remove ' + r);
      for (const v of Object.values(m.colors || {})) assert.match(v, COLOR_MOD, w + ' color');
      if (th.fxColor) assert.match(th.fxColor, COLOR_MOD, w + ' fxColor');
      if (th.anim) assert.ok(ANIM_STYLES.has(th.anim), w + ' anim');
      assert.ok(th.bonus && Object.keys(th.bonus).length >= 1, w + ' bonus');
      for (const [k, v] of Object.entries(th.bonus)) assert.ok(['atk', 'crit', 'def', 'hp', 'spd'].includes(k) && v > 0 && v <= 8, w);
      if (tier === 'animasyonlu') assert.ok((m.addParts || []).filter((p) => ANIMATED_FX.has(p.type)).length >= 2, w + ' animated fx');
    }
  }
  uniq(allNames, 'theme names');
});

test('bios & lines', () => {
  assert.ok(T.bios.length >= 30);
  uniq(T.bios, 'bios');
  for (const b of T.bios) assert.ok(b.includes('{name}') && b.includes('{epithet}'), b);
  const need = { intro: 12, ult: 12, victory: 12, hurt: 8 };
  for (const [k, n] of Object.entries(need)) { assert.ok(T.lines[k].length >= n, k); uniq(T.lines[k], k); }
});

test('original content guard (no franchise names)', () => {
  const blob = JSON.stringify(T).toLowerCase();
  for (const bad of ['marvel', 'venom', 'symbiote', 'skrull', 'kree', 'groot', 'thanos', 'xenomorph', 'predator', 'krypton', 'galactus', 'zerg', 'protoss', 'drax'])
    assert.ok(!blob.includes(bad), bad);
});
