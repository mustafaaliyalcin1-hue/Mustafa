// node --test test/class-teknolojik.test.mjs — schema validation for src/gen/classes/teknolojik.js (CONTRACT_V2.md §1)
import test from 'node:test';
import assert from 'node:assert/strict';
import T from '../src/gen/classes/teknolojik.js';

const PART_V1 = [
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
const PART_V2 = [
  'helmet_knight', 'helmet_bug', 'helmet_tech_full', 'mask_oni', 'mask_plague', 'mask_crystal', 'visor_band', 'crown_spikes',
  'crown_halo_double', 'horns_ram', 'horns_long', 'ears_elf', 'third_eye', 'head_fins', 'tentacle_crown', 'skull_helm', 'hat_wizard', 'hood_tech',
  'armor_heavy', 'armor_light', 'chest_runes', 'chest_core_tri', 'shoulder_wings', 'shoulder_crystal', 'cape_tattered', 'cape_long', 'cloak_feather', 'sash', 'harness',
  'quiver', 'sheath_back', 'wings_bat', 'wings_crystal', 'wings_butterfly', 'wings_mech2', 'tail_scorpion', 'tail_crystal', 'back_ring', 'back_portal', 'spikes_back',
  'tabard', 'scarf_long', 'tubes_back',
  'claws_energy', 'arm_shield', 'arm_drill', 'gauntlet_big', 'bracers_rune', 'leg_armor', 'boots_wing', 'boots_spike', 'roller_boots', 'tentacle_arms',
  'hammer', 'mace', 'halberd', 'trident', 'chakram', 'twin_blades', 'energy_bow', 'sniper', 'gatling', 'cannon_shoulder', 'wand',
  'tome_floating', 'lantern', 'fan_blades', 'scythe_double', 'gun_blade', 'shield_tower', 'shield_energy',
  'fx_fire_aura', 'fx_ice_aura', 'fx_void_aura', 'fx_light_rays', 'fx_leaves', 'fx_bubbles', 'fx_glitch', 'fx_sparks', 'fx_smoke_trail', 'fx_rings',
  'fx_petals', 'fx_code_rain', 'fx_ember_float', 'fx_star_crown',
];
const PART_TYPES = new Set([...PART_V1, ...PART_V2]);
const HAIR = new Set(['short', 'long', 'ponytail', 'spiky', 'braid', 'mane', 'tendrils', 'bun', 'mohawk', 'afro', 'bald']);
const SKILL_TYPES = new Set(['dash', 'leap', 'aoe', 'cone', 'projectile', 'beam', 'storm', 'pull', 'vortex', 'zone', 'summon', 'buff', 'heal', 'shield',
  'teleport', 'timestop', 'transform', 'barrage',
  'chain', 'ricochet', 'clone', 'blink_strike', 'wall', 'mine', 'rain', 'orbit', 'charge_shot', 'air_launch', 'ground_spike', 'mark', 'drain',
  'taunt', 'reflect', 'revive', 'whirl', 'shockwave', 'portal', 'time_rewind', 'fly_dive', 'beam_sweep']);
const FX = new Set(['lightning', 'fire', 'ice', 'energy', 'shadow', 'cosmic', 'nature', 'tech', 'water', 'sound', 'light', 'void', 'time', 'crystal', 'rope', 'chaos', 'physical']);
const SFX = new Set(['hit', 'hit_heavy', 'slash', 'punch', 'kick', 'shoot', 'laser', 'explosion', 'thunder', 'fire', 'ice', 'rope', 'energy', 'dash', 'jump', 'land',
  'whoosh', 'heal', 'shield', 'charge', 'ult', 'roar', 'magic', 'void', 'water', 'sonic', 'crystal', 'metal']);
const ELEMENTS = new Set(['fire', 'ice', 'lightning', 'water', 'nature', 'void', 'light', 'shadow', 'cosmic', 'tech', 'sound', 'time', 'crystal', 'physical', 'chaos', 'poison']);
const STATUSES = new Set(['burn', 'chill', 'freeze', 'shock', 'wet', 'poison', 'bleed', 'mark', 'weaken', 'armorbreak', 'slow', 'stun', 'knockup', 'silence']);
const BODIES = new Set(['slim', 'athletic', 'heavy', 'brute', 'giant', 'cosmic', 'beast', 'robot']);
const ANIMS = new Set(['brawler', 'swords', 'gunner', 'mage', 'acrobat', 'heavy', 'flyer']);
const HIT_ANIMS = new Set(['punch', 'kick', 'slash', 'thrust', 'smash', 'shoot', 'cast', 'spin']);
const SKILL_ANIMS = new Set(['cast', 'leap', 'dash', 'spin', 'slam', 'charge', 'shoot', 'beam', 'summon', 'roar']);
const PROJ_KINDS = new Set(['bolt', 'orb', 'arrow', 'bullet', 'blade', 'rope']);
const ROLES = ['savasci', 'nisanci', 'tank', 'buyucu', 'destek'];
const COLOR_KEYS = new Set(['primary', 'secondary', 'accent', 'glow', 'skin', 'hair']);
const STAT_KEYS = new Set(['atk', 'crit', 'def', 'hp', 'spd']);
const TIERS = ['gelismis', 'efsanevi', 'kozmik', 'alt_evren', 'gelecek', 'gecmis', 'etkinlik', 'animasyonlu', 'gizli'];
const ANIMATED = new Set(['fx_glitch', 'fx_sparks', 'fx_code_rain', 'fx_rings', 'fx_smoke_trail', 'fx_ember_float', 'fx_petals', 'fx_leaves', 'fx_bubbles',
  'fx_fire_aura', 'fx_ice_aura', 'fx_void_aura', 'fx_light_rays', 'fx_star_crown', 'electric_arcs', 'orbit_orbs', 'plates_orbit', 'runes_orbit', 'aura',
  'stars_sparkle', 'crystal_shards', 'glow_lines', 'lava_cracks', 'back_ring', 'cape_holo', 'wings_energy']);
const TRAIT_IDS = new Set(`can_emici kritik_zincir kombo_patlamasi kacis_yenileme kacis_kalkani olumden_cagri yanik_yigini buz_kirici ofke_modu diken_zirh
infaz sogutma_iadesi takim_sifasi yorunge_bicaklari cift_ziplama_sok gok_gurultusu golge_adim isik_kalkani zaman_yankisi kristal_buyume
zehirli_darbe kanama sersemletici_son hizlanan_kombo enerji_birikimi yikici_agir savunma_durusu mukemmel_savusturma karsi_saldiri
hayalet_klon girdap_cekim elektrik_alani ates_izi buz_izi yildiz_tozu bosluk_yarasi kutsal_isik ruh_emme demir_irade son_nefes
avci_isareti cifte_vurus yankili_yetenek mermi_yagmuru drone_destek taret_kurucu sifaci_ruh kalkan_paylasimi hiz_rüzgari
yercekimi_ezme portal_kacis ikinci_sans ofkeli_ulti sessizlestirici mana_seli cikis_saldirisi giris_patlamasi sert_deri geri_tepme kaos_zarı`.split(/\s+/));
const HEX = /^#[0-9a-fA-F]{6}$/;
const COLOR_MOD = /^(#[0-9a-fA-F]{6}|hue:[+-]\d+(\.\d+)?|light:[+-]\d+(\.\d+)?|swap:(primary|secondary|accent|glow|skin|hair))$/;
const BANNED = /marvel|avenger|x-men|spider|iron ?man|thor|hulk|wolverine|deadpool|thanos|doom|galactus|beyonder|stark|asgard|mjolnir|wakanda|vibranium|groot|magneto|jarvis|ultron|tony|hydra|shield\./i;

const num = v => typeof v === 'number' && Number.isFinite(v);
const rangeOk = (r, lo, hi) => Array.isArray(r) && r.length === 2 && num(r[0]) && num(r[1]) && r[0] <= r[1] && r[0] >= lo && r[1] <= hi;
const uniq = a => new Set(a).size === a.length;

function checkHit(h, where) {
  assert.ok(num(h.dmg) && h.dmg >= 0.8 && h.dmg <= 2.2, `${where}: dmg ${h.dmg}`);
  assert.ok(num(h.range) && h.range >= 1.6 && h.range <= 12, `${where}: range ${h.range}`);
  assert.ok(num(h.arc) && h.arc > 0 && h.arc <= 360, `${where}: arc`);
  assert.ok(HIT_ANIMS.has(h.anim), `${where}: anim ${h.anim}`);
  if (h.proj) {
    assert.ok(PROJ_KINDS.has(h.proj.kind), `${where}: proj.kind`);
    assert.ok(HEX.test(h.proj.color) || h.proj.color === '{element}', `${where}: proj.color`);
    assert.ok(num(h.proj.speed) && h.proj.speed > 0 && num(h.proj.size) && h.proj.size > 0, `${where}: proj speed/size`);
  }
  if (h.knock != null) assert.ok(num(h.knock) && h.knock >= 0 && h.knock <= 8, `${where}: knock`);
  if (h.fx) assert.ok(FX.has(h.fx) || h.fx === '{element}', `${where}: fx ${h.fx}`);
  if (h.sfx) assert.ok(SFX.has(h.sfx), `${where}: sfx ${h.sfx}`);
}

function checkPartSpec(p, where) {
  assert.ok(PART_TYPES.has(p.type), `${where}: part type ${p.type}`);
  if (p.color != null) assert.ok(COLOR_KEYS.has(p.color) || HEX.test(p.color), `${where}: part color ${p.color}`);
  if (p.side != null) assert.ok(['L', 'R', 'both'].includes(p.side), `${where}: side`);
  if (p.size != null) assert.ok(num(p.size) && p.size >= 0.5 && p.size <= 2, `${where}: size`);
}

function checkParams(params, where) {
  assert.ok(params && typeof params === 'object', `${where}: params`);
  for (const [k, v] of Object.entries(params)) {
    if (Array.isArray(v)) assert.ok(v.length === 2 && num(v[0]) && num(v[1]) && v[0] <= v[1], `${where}: params.${k} range`);
    else if (typeof v === 'number') assert.ok(Number.isFinite(v), `${where}: params.${k}`);
  }
}

function checkSkill(s, where, ult) {
  assert.ok(/^tk_[a-z0-9_]+$/.test(s.id), `${where}: id ${s.id}`);
  assert.ok(Array.isArray(s.names) && s.names.length >= 3 && uniq(s.names), `${where}: names ≥3`);
  for (const n of s.names) assert.ok(typeof n === 'string' && n.length >= 3, `${where}: name`);
  assert.ok(typeof s.desc === 'string' && s.desc.length >= 30, `${where}: desc`);
  assert.ok(s.desc.includes('{element}'), `${where}: desc has {element}`);
  assert.ok(SKILL_TYPES.has(s.type), `${where}: type ${s.type}`);
  assert.ok(ult ? rangeOk(s.cd, 18, 30) : rangeOk(s.cd, 5, 12), `${where}: cd ${s.cd}`);
  assert.ok(rangeOk(s.power, 1.5, 9), `${where}: power ${s.power}`);
  if (ult) assert.ok(s.power[0] >= 5.5, `${where}: ult power too low`);
  assert.ok(SKILL_ANIMS.has(s.anim), `${where}: anim ${s.anim}`);
  assert.ok(FX.has(s.fx) || s.fx === '{element}', `${where}: fx ${s.fx}`);
  assert.ok(SFX.has(s.sfx), `${where}: sfx ${s.sfx}`);
  if (s.color != null) assert.ok(s.color === '{element}' || HEX.test(s.color), `${where}: color`);
  if (s.element != null) assert.ok(s.element === '{hero}' || ELEMENTS.has(s.element), `${where}: element`);
  if (s.status) {
    assert.ok(STATUSES.has(s.status.id), `${where}: status id ${s.status.id}`);
    assert.ok(num(s.status.chance) && s.status.chance > 0 && s.status.chance <= 1, `${where}: status chance`);
    assert.ok(num(s.status.time) && s.status.time > 0, `${where}: status time`);
  }
  checkParams(s.params, where);
  // type-specific required params
  const req = {
    summon: ['count', 'duration', 'unit'], mine: ['count', 'radius', 'arm'], beam: ['length', 'width', 'duration'], beam_sweep: ['length', 'width', 'arc', 'duration'],
    charge_shot: ['charge', 'width', 'length'], mark: ['duration', 'detonate'], barrage: ['count', 'radius', 'interval'], projectile: ['count', 'speed', 'kind'],
    cone: ['range', 'arc'], ricochet: ['bounces', 'speed'], chain: ['jumps', 'range', 'decay'], aoe: ['radius'], storm: ['radius', 'strikes', 'interval'],
    zone: ['radius', 'duration'], shockwave: ['length', 'width', 'speed'], shield: ['amount', 'duration'], wall: ['length', 'duration'], reflect: ['duration', 'frac'],
    taunt: ['radius', 'duration'], heal: ['amount'], buff: ['stat', 'value', 'duration'], drain: ['radius', 'duration', 'lifesteal'], dash: ['dist', 'width'],
    leap: ['dist', 'radius'], air_launch: ['radius', 'height'], ground_spike: ['count', 'length'], fly_dive: ['height', 'radius'], teleport: ['dist'],
    blink_strike: ['hits', 'range'], whirl: ['radius', 'duration'], pull: ['range', 'radius'], vortex: ['radius', 'duration', 'pull'], clone: ['count', 'duration'],
    time_rewind: ['seconds'], portal: ['dist', 'count'], transform: ['duration'], rain: ['radius', 'count', 'duration'], revive: ['hp'], timestop: ['radius', 'duration'],
    orbit: ['count', 'radius', 'duration'],
  }[s.type] || [];
  for (const k of req) assert.ok(k in s.params, `${where}: ${s.type} needs params.${k}`);
  if (s.type === 'summon') assert.ok(['wolf', 'turret', 'drone', 'clone', 'crystal'].includes(s.params.unit.kind), `${where}: summon kind`);
  if (s.type === 'buff') assert.ok(STAT_KEYS.has(s.params.stat), `${where}: buff stat`);
  if (s.type === 'teleport' && s.params.then) assert.ok(SKILL_TYPES.has(s.params.then.type), `${where}: then.type`);
}

test('basic fields', () => {
  assert.equal(T.id, 'teknolojik');
  assert.equal(T.name, 'Teknolojik');
  assert.ok(T.desc.length > 40);
  assert.ok(HEX.test(T.color));
  assert.ok(typeof T.emblem === 'string' && /^M[\d.\s,a-zA-Z\-]+$/.test(T.emblem), 'emblem path');
  for (const r of Object.keys(T.roles)) assert.ok(ROLES.includes(r), `role ${r}`);
  assert.ok(Object.values(T.roles).every(w => num(w) && w > 0));
  assert.ok(['fiziksel', 'enerji', 'mix'].includes(T.attackType));
  assert.ok(rangeOk(T.stats.hp, 700, 1800) && rangeOk(T.stats.atk, 70, 170) && rangeOk(T.stats.def, 30, 120)
    && rangeOk(T.stats.crit, 3, 25) && rangeOk(T.stats.spd, 4, 9), 'stats ranges');
  assert.ok(T.elements.length >= 3 && T.elements.every(e => ELEMENTS.has(e)) && uniq(T.elements));
  assert.ok(T.anims.length >= 3 && T.anims.every(a => ANIMS.has(a)));
});

test('names: counts, uniqueness, originality', () => {
  const { first, last, epithets } = T.names;
  assert.ok(first.length >= 80, `first ${first.length}`);
  assert.ok(last.length >= 60, `last ${last.length}`);
  assert.ok(epithets.length >= 50, `epithets ${epithets.length}`);
  assert.ok(uniq(first) && uniq(last) && uniq(epithets), 'no duplicates');
  const combos = new Set();
  for (const f of first) for (const l of last) combos.add(`${f} ${l}`);
  assert.ok(combos.size >= 600);
  for (const n of [...first, ...last, ...epithets]) {
    assert.ok(typeof n === 'string' && n.trim().length >= 2, n);
    assert.ok(!BANNED.test(n), `banned: ${n}`);
  }
});

test('palettes & bodies & parts', () => {
  assert.ok(T.palettes.length >= 30);
  for (const p of T.palettes) for (const k of COLOR_KEYS) assert.ok(HEX.test(p[k]), `palette ${k}`);
  assert.ok(uniq(T.palettes.map(p => JSON.stringify(p))), 'palettes unique');
  assert.ok(T.bodies.length >= 3);
  for (const b of T.bodies) {
    assert.ok(BODIES.has(b.body));
    assert.ok(rangeOk(b.height, 1.6, 3.2));
    assert.ok(num(b.w) && b.w > 0);
  }
  for (const slot of ['head', 'torso', 'arms', 'legs', 'weapons', 'fx']) {
    assert.ok(Array.isArray(T.parts[slot]) && T.parts[slot].length >= 3, slot);
    for (const t of T.parts[slot]) assert.ok(PART_TYPES.has(t), `${slot}: ${t}`);
    assert.ok(uniq(T.parts[slot]), `${slot} unique`);
  }
  assert.ok(T.parts.hair.length >= 3 && T.parts.hair.every(h => HAIR.has(h)));
});

test('combos / heavies / airs', () => {
  assert.ok(T.combos.length >= 10);
  T.combos.forEach((c, i) => {
    assert.ok(c.length >= 3 && c.length <= 5, `combo ${i} length`);
    c.forEach((h, j) => checkHit(h, `combo ${i}.${j}`));
    const last = c[c.length - 1].dmg;
    assert.ok(c.slice(0, -1).every(h => h.dmg < last), `combo ${i}: last hit strongest`);
  });
  assert.ok(uniq(T.combos.map(c => JSON.stringify(c))), 'combos unique');
  assert.ok(T.heavies.length >= 6);
  T.heavies.forEach((h, i) => checkHit(h, `heavy ${i}`));
  assert.ok(T.airs.length >= 4);
  T.airs.forEach((h, i) => checkHit(h, `air ${i}`));
});

test('skills & ults: counts, enums, ranges, unique tk_ ids, variety', () => {
  assert.ok(T.skills.length >= 40, `skills ${T.skills.length}`);
  assert.ok(T.ults.length >= 16, `ults ${T.ults.length}`);
  T.skills.forEach(s => checkSkill(s, `skill ${s.id}`, false));
  T.ults.forEach(s => checkSkill(s, `ult ${s.id}`, true));
  const ids = [...T.skills, ...T.ults].map(s => s.id);
  assert.ok(uniq(ids), 'skill ids unique');
  const allNames = [...T.skills, ...T.ults].flatMap(s => s.names);
  assert.ok(uniq(allNames), 'skill names unique across class');
  for (const n of allNames) assert.ok(!BANNED.test(n), `banned: ${n}`);
  const types = new Set(T.skills.map(s => s.type));
  assert.ok(types.size >= 25, `normal skill type variety ${types.size}`);
  const v2 = ['chain', 'ricochet', 'clone', 'blink_strike', 'wall', 'mine', 'rain', 'orbit', 'charge_shot', 'air_launch', 'ground_spike', 'mark',
    'drain', 'taunt', 'reflect', 'whirl', 'shockwave', 'portal', 'time_rewind', 'fly_dive', 'beam_sweep'];
  assert.ok(v2.filter(t => types.has(t)).length >= 18, 'uses most v2 skill types');
  for (const t of ['summon', 'mine', 'beam', 'barrage', 'shield', 'clone']) assert.ok(types.has(t), `tech identity: ${t}`);
  assert.ok(new Set(T.ults.map(s => s.type)).size >= 14, 'ult type variety');
  // kit signature space comfortably exceeds ~167 heroes
  const C3 = n => n * (n - 1) * (n - 2) / 6;
  const space = T.combos.length * C3(T.skills.length) * T.ults.length * T.traits.length * T.anims.length * T.elements.length;
  assert.ok(space > 167 * 1000);
});

test('traits & passives', () => {
  assert.ok(T.traits.length >= 12 && uniq(T.traits));
  for (const t of T.traits) assert.ok(TRAIT_IDS.has(t), `trait ${t}`);
  assert.ok(T.passives.length >= 15);
  assert.ok(uniq(T.passives.map(p => p.name)));
  for (const p of T.passives) {
    assert.ok(p.name && p.desc.length > 10);
    const ks = Object.keys(p.stat);
    assert.ok(ks.length >= 1 && ks.every(k => STAT_KEYS.has(k)));
    for (const k of ks) assert.ok(num(p.stat[k]) && Math.abs(p.stat[k]) <= (k === 'crit' ? 10 : 0.2), `passive ${p.name}.${k}`);
  }
});

test('sfx / voice profiles', () => {
  assert.ok(T.sfx.timbres.length >= 3 && T.sfx.timbres.every(s => typeof s === 'string'));
  assert.ok(rangeOk(T.sfx.pitch, 0.3, 3));
  assert.ok(rangeOk(T.voice.pitch, 0.3, 2) && rangeOk(T.voice.rate, 0.5, 2));
});

test('costume themes: ≥8 per tier, valid shape changes', () => {
  const seen = new Set();
  for (const tier of TIERS) {
    const list = T.costumeThemes[tier];
    assert.ok(Array.isArray(list) && list.length >= 8, `${tier}: ${list && list.length}`);
    for (const th of list) {
      const where = `${tier}/${th.names && th.names[0]}`;
      assert.ok(Array.isArray(th.names) && th.names.length >= 2, `${where}: names`);
      for (const n of th.names) { assert.ok(!seen.has(n), `dup theme name ${n}`); seen.add(n); assert.ok(!BANNED.test(n), n); }
      assert.ok(typeof th.desc === 'string' && th.desc.length >= 20, `${where}: desc`);
      const m = th.model;
      assert.ok(m && typeof m === 'object', `${where}: model`);
      const changesShape = !!(m.body || m.heightMul || (m.addParts && m.addParts.length) || (m.removeParts && m.removeParts.length) || m.hair);
      assert.ok(changesShape, `${where}: must change shape`);
      if (m.body) assert.ok(BODIES.has(m.body), `${where}: body`);
      if (m.heightMul != null) assert.ok(num(m.heightMul) && m.heightMul >= 0.8 && m.heightMul <= 1.3, `${where}: heightMul`);
      (m.addParts || []).forEach(p => checkPartSpec(p, where));
      (m.removeParts || []).forEach(t => assert.ok(PART_TYPES.has(t), `${where}: removePart ${t}`));
      if (m.hair) assert.ok(HAIR.has(m.hair), `${where}: hair`);
      for (const [k, v] of Object.entries(m.colors || {})) {
        assert.ok(COLOR_KEYS.has(k), `${where}: color key ${k}`);
        assert.ok(COLOR_MOD.test(v), `${where}: color value ${v}`);
      }
      if (th.fxColor != null) assert.ok(COLOR_MOD.test(th.fxColor) && !th.fxColor.startsWith('swap:'), `${where}: fxColor`);
      if (th.anim != null) assert.ok(ANIMS.has(th.anim), `${where}: anim`);
      const bk = Object.keys(th.bonus || {});
      assert.ok(bk.length >= 1 && bk.every(k => STAT_KEYS.has(k)), `${where}: bonus`);
      if (tier === 'animasyonlu') assert.ok((m.addParts || []).some(p => ANIMATED.has(p.type)), `${where}: animated fx part`);
    }
  }
});

test('bios & lines', () => {
  assert.ok(T.bios.length >= 30 && uniq(T.bios));
  for (const b of T.bios) {
    assert.ok(b.includes('{name}') && b.includes('{epithet}'), `bio placeholders: ${b.slice(0, 40)}`);
    assert.ok(!BANNED.test(b), b);
  }
  const L = T.lines;
  assert.ok(L.intro.length >= 12 && L.ult.length >= 12 && L.victory.length >= 12 && L.hurt.length >= 8);
  for (const arr of [L.intro, L.ult, L.victory, L.hurt]) {
    assert.ok(uniq(arr));
    for (const s of arr) assert.ok(typeof s === 'string' && s.length >= 4 && !BANNED.test(s), s);
  }
});

test('JSON-serializable & deterministic (no functions)', () => {
  const s = JSON.stringify(T);
  assert.ok(s.length > 10000);
  assert.deepEqual(JSON.parse(s), T);
});

// Integration with the real generator (gen-core). Skipped if the generator is not present yet.
test('generator builds ~167 distinct teknolojik heroes from this template', async (t) => {
  let G;
  try { G = await import('../src/gen/generator.js'); } catch { t.skip('generator.js not available'); return; }
  if (!G.generateAll) { t.skip('generateAll missing'); return; }
  if (G.templateStatus) assert.equal(G.templateStatus().teknolojik, 'real', 'generator uses this file');
  const tk = G.generateAll().filter(h => h.cls === 'teknolojik');
  assert.ok(tk.length >= 166 && tk.length <= 167, `count ${tk.length}`);
  assert.ok(uniq(tk.map(h => h.name)), 'names unique');
  assert.ok(uniq(tk.map(h => h.signature)), 'signatures unique');
  const tpls = new Set();
  for (const h of tk) {
    assert.equal(h.skills.length, 4);
    assert.ok(h.skills[3].ult, `${h.id}: ult last`);
    for (const s of h.skills) { assert.ok(/^tk_/.test(s.tpl || s.id), `${h.id}: skill tpl ${s.tpl}`); tpls.add(s.tpl || s.id); assert.ok(SKILL_TYPES.has(s.type)); }
    assert.ok(!/\{[a-zA-Z]+\}/.test(h.bio + h.skills.map(s => s.name + s.desc).join(' ')), `${h.id}: unfilled placeholder`);
  }
  assert.ok(tpls.size >= 50, `templates used ${tpls.size}`);
});
