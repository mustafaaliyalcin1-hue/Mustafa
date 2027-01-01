// node --test test/class-superguclu.test.mjs — schema validation for src/gen/classes/superguclu.js (CONTRACT_V2 §1)
import test from 'node:test';
import assert from 'node:assert/strict';
import C from '../src/gen/classes/superguclu.js';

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
  'armor_heavy', 'armor_light', 'chest_runes', 'chest_core_tri', 'shoulder_wings', 'shoulder_crystal', 'cape_tattered', 'cape_long', 'cloak_feather', 'sash',
  'harness', 'quiver', 'sheath_back', 'wings_bat', 'wings_crystal', 'wings_butterfly', 'wings_mech2', 'tail_scorpion', 'tail_crystal', 'back_ring',
  'back_portal', 'spikes_back', 'tabard', 'scarf_long', 'tubes_back',
  'claws_energy', 'arm_shield', 'arm_drill', 'gauntlet_big', 'bracers_rune', 'leg_armor', 'boots_wing', 'boots_spike', 'roller_boots', 'tentacle_arms',
  'hammer', 'mace', 'halberd', 'trident', 'chakram', 'twin_blades', 'energy_bow', 'sniper', 'gatling', 'cannon_shoulder', 'wand',
  'tome_floating', 'lantern', 'fan_blades', 'scythe_double', 'gun_blade', 'shield_tower', 'shield_energy',
  'fx_fire_aura', 'fx_ice_aura', 'fx_void_aura', 'fx_light_rays', 'fx_leaves', 'fx_bubbles', 'fx_glitch', 'fx_sparks', 'fx_smoke_trail', 'fx_rings',
  'fx_petals', 'fx_code_rain', 'fx_ember_float', 'fx_star_crown',
];
const PART_TYPES = new Set([...PART_V1, ...PART_V2]);
// fx parts that animate (needed by the 'animasyonlu' tier)
const ANIMATED_FX = new Set(['aura', 'runes_orbit', 'orbit_orbs', 'electric_arcs', 'crystal_shards', 'lava_cracks', 'water_body', 'stars_sparkle',
  'plates_orbit', 'nebula_body', ...PART_V2.filter(t => t.startsWith('fx_'))]);
const HAIR = ['short', 'long', 'ponytail', 'spiky', 'braid', 'mane', 'tendrils', 'bun', 'mohawk', 'afro', 'bald'];
const SKILL_TYPES = ['dash', 'leap', 'aoe', 'cone', 'projectile', 'beam', 'storm', 'pull', 'vortex', 'zone', 'summon', 'buff', 'heal', 'shield',
  'teleport', 'timestop', 'transform', 'barrage',
  'chain', 'ricochet', 'clone', 'blink_strike', 'wall', 'mine', 'rain', 'orbit', 'charge_shot', 'air_launch', 'ground_spike', 'mark', 'drain',
  'taunt', 'reflect', 'revive', 'whirl', 'shockwave', 'portal', 'time_rewind', 'fly_dive', 'beam_sweep'];
// required params per type (from CONTRACT.md + CONTRACT_V2 §3)
const REQ = {
  dash: ['dist', 'width'], leap: ['dist', 'radius'], aoe: ['radius'], cone: ['range', 'arc'], projectile: ['count', 'speed', 'kind'],
  beam: ['length', 'width', 'duration', 'ticks'], storm: ['radius', 'strikes', 'interval'], pull: ['range', 'radius'], vortex: ['radius', 'duration', 'pull'],
  zone: ['radius', 'duration', 'ticks'], summon: ['count', 'duration', 'unit'], buff: ['stat', 'value', 'duration'], heal: ['amount'],
  shield: ['amount', 'duration'], teleport: ['dist'], timestop: ['radius', 'duration'], transform: ['duration', 'atk', 'def', 'scale'],
  barrage: ['count', 'radius', 'interval'], chain: ['jumps', 'range', 'decay'], ricochet: ['bounces', 'speed'], clone: ['count', 'duration'],
  blink_strike: ['hits', 'range'], wall: ['length', 'duration'], mine: ['count', 'radius', 'arm'], rain: ['radius', 'count', 'duration'],
  orbit: ['count', 'radius', 'duration'], charge_shot: ['charge', 'width', 'length'], air_launch: ['radius', 'height'], ground_spike: ['count', 'length'],
  mark: ['duration', 'detonate'], drain: ['radius', 'duration', 'lifesteal'], taunt: ['radius', 'duration'], reflect: ['duration', 'frac'],
  revive: ['hp'], whirl: ['radius', 'duration', 'move'], shockwave: ['length', 'width', 'speed'], portal: ['dist', 'count'], time_rewind: ['seconds'],
  fly_dive: ['height', 'radius'], beam_sweep: ['length', 'width', 'arc', 'duration'],
};
const TRAIT_IDS = ['can_emici', 'kritik_zincir', 'kombo_patlamasi', 'kacis_yenileme', 'kacis_kalkani', 'olumden_cagri', 'yanik_yigini', 'buz_kirici',
  'ofke_modu', 'diken_zirh', 'infaz', 'sogutma_iadesi', 'takim_sifasi', 'yorunge_bicaklari', 'cift_ziplama_sok', 'gok_gurultusu', 'golge_adim',
  'isik_kalkani', 'zaman_yankisi', 'kristal_buyume', 'zehirli_darbe', 'kanama', 'sersemletici_son', 'hizlanan_kombo', 'enerji_birikimi', 'yikici_agir',
  'savunma_durusu', 'mukemmel_savusturma', 'karsi_saldiri', 'hayalet_klon', 'girdap_cekim', 'elektrik_alani', 'ates_izi', 'buz_izi', 'yildiz_tozu',
  'bosluk_yarasi', 'kutsal_isik', 'ruh_emme', 'demir_irade', 'son_nefes', 'avci_isareti', 'cifte_vurus', 'yankili_yetenek', 'mermi_yagmuru',
  'drone_destek', 'taret_kurucu', 'sifaci_ruh', 'kalkan_paylasimi', 'hiz_rüzgari', 'yercekimi_ezme', 'portal_kacis', 'ikinci_sans', 'ofkeli_ulti',
  'sessizlestirici', 'mana_seli', 'cikis_saldirisi', 'giris_patlamasi', 'sert_deri', 'geri_tepme', 'kaos_zarı'];
const ELEMENTS = ['fire', 'ice', 'lightning', 'water', 'nature', 'void', 'light', 'shadow', 'cosmic', 'tech', 'sound', 'time', 'crystal', 'physical', 'chaos', 'poison'];
const STATUSES = ['burn', 'chill', 'freeze', 'shock', 'wet', 'poison', 'bleed', 'mark', 'weaken', 'armorbreak', 'slow', 'stun', 'knockup', 'silence'];
const FX = ['lightning', 'fire', 'ice', 'energy', 'shadow', 'cosmic', 'nature', 'tech', 'water', 'sound', 'light', 'void', 'time', 'crystal', 'rope', 'chaos', 'physical'];
const SFX = ['hit', 'hit_heavy', 'slash', 'punch', 'kick', 'shoot', 'laser', 'explosion', 'thunder', 'fire', 'ice', 'rope', 'energy', 'dash', 'jump', 'land',
  'whoosh', 'heal', 'shield', 'charge', 'ult', 'roar', 'magic', 'void', 'water', 'sonic', 'crystal', 'metal'];
const BODIES = ['slim', 'athletic', 'heavy', 'brute', 'giant', 'cosmic', 'beast', 'robot'];
const ANIMS = ['brawler', 'swords', 'gunner', 'mage', 'acrobat', 'heavy', 'flyer'];
const HIT_ANIMS = ['punch', 'kick', 'slash', 'thrust', 'smash', 'shoot', 'cast', 'spin'];
const SKILL_ANIMS = ['cast', 'leap', 'dash', 'spin', 'slam', 'charge', 'shoot', 'beam', 'summon', 'roar'];
const PROJ_KINDS = ['bolt', 'orb', 'arrow', 'bullet', 'blade', 'rope'];
const COLOR_KEYS = ['primary', 'secondary', 'accent', 'glow', 'skin', 'hair'];
const STAT_KEYS = ['atk', 'crit', 'def', 'hp', 'spd'];
const TIERS = ['gelismis', 'efsanevi', 'kozmik', 'alt_evren', 'gelecek', 'gecmis', 'etkinlik', 'animasyonlu', 'gizli'];
const HEX = /^#[0-9a-fA-F]{6}$/;
const COLOR_EXPR = /^(#[0-9a-fA-F]{6}|hue:[+-]\d+(\.\d+)?|light:[+-]\d+(\.\d+)?|swap:(primary|secondary|accent|glow|skin|hair))$/;
const BANNED = /marvel|avenger|x-men|spider|iron ?man|thor\b|hulk|wolverine|deadpool|thanos|doom|galactus|superman|kryptonian?|krypton|batman|wonder|stark|asgard|mjolnir|wakanda|vibranium|hydra|demir yumruk|yeşil dev|çelik adam/i;

const num = v => typeof v === 'number' && Number.isFinite(v);
const rangeOk = (r, lo, hi) => Array.isArray(r) && r.length === 2 && num(r[0]) && num(r[1]) && r[0] <= r[1] && r[0] >= lo && r[1] <= hi;
const uniq = a => new Set(a).size === a.length;

function checkHit(h, where) {
  assert.ok(num(h.dmg) && h.dmg >= 0.8 && h.dmg <= 2.2, `${where}: dmg ${h.dmg}`);
  assert.ok(num(h.range) && h.range >= 1.6 && h.range <= 12, `${where}: range ${h.range}`);
  assert.ok(num(h.arc) && h.arc > 0 && h.arc <= 360, `${where}: arc`);
  assert.ok(HIT_ANIMS.includes(h.anim), `${where}: anim ${h.anim}`);
  if (h.knock != null) assert.ok(num(h.knock) && h.knock >= 0 && h.knock <= 8, `${where}: knock`);
  if (h.fx != null) assert.ok(FX.includes(h.fx), `${where}: fx ${h.fx}`);
  if (h.sfx != null) assert.ok(SFX.includes(h.sfx), `${where}: sfx ${h.sfx}`);
  if (h.proj) {
    assert.ok(PROJ_KINDS.includes(h.proj.kind), `${where}: proj kind`);
    assert.ok(num(h.proj.speed) && h.proj.speed > 0 && HEX.test(h.proj.color) && num(h.proj.size), `${where}: proj`);
  }
}

function checkParam(v, where) {
  if (num(v) || typeof v === 'string' || typeof v === 'boolean') return;
  if (Array.isArray(v)) { assert.ok(v.length === 2 && num(v[0]) && num(v[1]) && v[0] <= v[1], `${where}: bad range`); return; }
  assert.ok(v && typeof v === 'object', `${where}: bad value`);
  for (const [k, x] of Object.entries(v)) checkParam(x, `${where}.${k}`);
}

function checkSkill(s, ult, ids) {
  const w = `skill ${s.id}`;
  assert.match(s.id, /^sg_[a-z0-9_]+$/, `${w}: id prefix`);
  assert.ok(!ids.has(s.id), `${w}: duplicate id`); ids.add(s.id);
  assert.ok(Array.isArray(s.names) && s.names.length >= 3 && uniq(s.names) && s.names.every(n => typeof n === 'string' && n.length > 2), `${w}: names`);
  assert.ok(typeof s.desc === 'string' && s.desc.includes('{element}') && s.desc.length > 30, `${w}: desc`);
  assert.ok(SKILL_TYPES.includes(s.type), `${w}: type ${s.type}`);
  assert.ok(ult ? rangeOk(s.cd, 18, 30) : rangeOk(s.cd, 5, 12), `${w}: cd ${s.cd}`);
  assert.ok(rangeOk(s.power, 1.5, 9), `${w}: power ${s.power}`);
  assert.ok(SKILL_ANIMS.includes(s.anim), `${w}: anim ${s.anim}`);
  assert.ok(s.fx === '{element}' || FX.includes(s.fx), `${w}: fx`);
  assert.ok(SFX.includes(s.sfx), `${w}: sfx`);
  if (s.color != null) assert.ok(s.color === '{element}' || HEX.test(s.color), `${w}: color`);
  if (s.element != null) assert.ok(s.element === '{hero}' || ELEMENTS.includes(s.element), `${w}: element`);
  if (s.status) {
    assert.ok(STATUSES.includes(s.status.id), `${w}: status id`);
    assert.ok(num(s.status.chance) && s.status.chance > 0 && s.status.chance <= 1 && num(s.status.time) && s.status.time > 0, `${w}: status`);
  }
  assert.ok(s.params && typeof s.params === 'object', `${w}: params`);
  for (const k of REQ[s.type]) assert.ok(k in s.params, `${w}: missing param ${k}`);
  for (const [k, v] of Object.entries(s.params)) checkParam(v, `${w}.${k}`);
  if (s.type === 'teleport' && s.params.then) assert.ok(SKILL_TYPES.includes(s.params.then.type), `${w}: then.type`);
  if (s.type === 'buff') assert.ok(['atk', 'def', 'spd', 'crit', 'dmgTaken', 'shield'].includes(s.params.stat), `${w}: buff stat`);
  if (s.type === 'projectile') assert.ok(PROJ_KINDS.includes(s.params.kind), `${w}: projectile kind`);
  assert.ok(!BANNED.test(JSON.stringify(s)), `${w}: banned name`);
}

function checkPartSpec(p, where) {
  assert.ok(PART_TYPES.has(p.type), `${where}: unknown part ${p.type}`);
  if (p.color != null) assert.ok(COLOR_KEYS.includes(p.color) || HEX.test(p.color), `${where}: part color ${p.color}`);
  if (p.side != null) assert.ok(['L', 'R', 'both'].includes(p.side), `${where}: side`);
  if (p.size != null) assert.ok(num(p.size) && p.size >= 0.5 && p.size <= 2, `${where}: size`);
}

function checkBonus(b, where) {
  assert.ok(b && typeof b === 'object', `${where}: bonus`);
  for (const [k, v] of Object.entries(b)) {
    assert.ok(STAT_KEYS.includes(k), `${where}: bonus key ${k}`);
    assert.ok(num(v) && v > 0 && (k === 'crit' ? v <= 8 : v <= 0.15), `${where}: bonus ${k}=${v}`);
  }
}

test('basics', () => {
  assert.equal(C.id, 'superguclu');
  assert.equal(C.name, 'Süper Güçlü');
  assert.ok(typeof C.desc === 'string' && C.desc.length > 20);
  assert.match(C.color, HEX);
  assert.ok(typeof C.emblem === 'string' && /^M[\d\s.,MmLlHhVvCcSsQqTtAaZz+-]+$/.test(C.emblem));
  assert.ok(['fiziksel', 'enerji', 'mix'].includes(C.attackType));
  for (const r of ['savasci', 'nisanci', 'tank', 'buyucu', 'destek']) assert.ok(num(C.roles[r]) && C.roles[r] >= 0, `role ${r}`);
  assert.ok(C.roles.savasci + C.roles.tank > C.roles.buyucu * 5, 'brute class favors savasci/tank');
  assert.ok(rangeOk(C.stats.hp, 900, 1800) && rangeOk(C.stats.atk, 90, 170) && rangeOk(C.stats.def, 40, 120)
    && rangeOk(C.stats.crit, 5, 20) && rangeOk(C.stats.spd, 5, 8), 'stat ranges');
  assert.ok(C.elements.length >= 3 && uniq(C.elements) && C.elements.every(e => ELEMENTS.includes(e)), 'elements');
  assert.ok(C.anims.length >= 1 && C.anims.every(a => ANIMS.includes(a)), 'anims');
  assert.ok(rangeOk(C.sfx.pitch, 0.1, 3) && C.sfx.timbres.length >= 3 && C.sfx.timbres.every(t => typeof t === 'string'), 'sfx');
  assert.ok(rangeOk(C.voice.pitch, 0, 2) && rangeOk(C.voice.rate, 0.1, 3), 'voice');
});

test('names: counts, uniqueness, combos ≥600, originality', () => {
  const { first, last, epithets } = C.names;
  assert.ok(first.length >= 80, `first ${first.length}`);
  assert.ok(last.length >= 60, `last ${last.length}`);
  assert.ok(epithets.length >= 50, `epithets ${epithets.length}`);
  for (const [n, a] of Object.entries({ first, last, epithets })) {
    assert.ok(uniq(a), `${n} has duplicates: ${a.filter((x, i) => a.indexOf(x) !== i)}`);
    assert.ok(a.every(s => typeof s === 'string' && s.trim().length >= 2), `${n} bad entry`);
    assert.ok(!a.some(s => BANNED.test(s)), `${n} banned`);
  }
  assert.ok(first.length * last.length >= 600);
});

test('palettes and bodies', () => {
  assert.ok(C.palettes.length >= 30);
  for (const p of C.palettes) for (const k of COLOR_KEYS) assert.match(p[k], HEX, `palette ${k}`);
  assert.ok(uniq(C.palettes.map(p => JSON.stringify(p))), 'palettes unique');
  assert.ok(C.bodies.length >= 3);
  for (const b of C.bodies) {
    assert.ok(BODIES.includes(b.body), b.body);
    assert.ok(rangeOk(b.height, 1.6, 3.2) && num(b.w) && b.w > 0, `body ${b.body}`);
  }
});

test('parts lists only use known types', () => {
  for (const slot of ['head', 'torso', 'arms', 'legs', 'weapons', 'fx']) {
    assert.ok(C.parts[slot].length >= 3, slot);
    for (const t of C.parts[slot]) assert.ok(PART_TYPES.has(t), `${slot}: ${t}`);
  }
  assert.ok(C.parts.hair.length >= 3 && C.parts.hair.every(h => HAIR.includes(h)), 'hair');
});

test('combos, heavies, airs', () => {
  assert.ok(C.combos.length >= 10);
  C.combos.forEach((c, i) => {
    assert.ok(c.length >= 3 && c.length <= 5, `combo ${i} length`);
    c.forEach((h, j) => checkHit(h, `combo ${i}.${j}`));
    const last = c[c.length - 1].dmg;
    assert.ok(c.slice(0, -1).every(h => h.dmg < last), `combo ${i}: last hit strongest`);
  });
  assert.ok(uniq(C.combos.map(c => JSON.stringify(c))), 'combos unique');
  assert.ok(C.heavies.length >= 6); C.heavies.forEach((h, i) => { checkHit(h, `heavy ${i}`); assert.ok(h.dmg >= 1.8, 'heavy is heavy'); });
  assert.ok(C.airs.length >= 4); C.airs.forEach((h, i) => checkHit(h, `air ${i}`));
});

test('skills & ults: counts, enums, ranges, unique sg_ ids, variety', () => {
  assert.ok(C.skills.length >= 40, `skills ${C.skills.length}`);
  assert.ok(C.ults.length >= 16, `ults ${C.ults.length}`);
  const ids = new Set();
  for (const s of C.skills) checkSkill(s, false, ids);
  for (const s of C.ults) checkSkill(s, true, ids);
  const types = new Set([...C.skills, ...C.ults].map(s => s.type));
  assert.ok(types.size >= 25, `skill type variety ${types.size}`);
  const v2 = [...types].filter(t => SKILL_TYPES.indexOf(t) >= 18);
  assert.ok(v2.length >= 15, `v2 types used ${v2.length}`);
  // class identity: brute-force types dominate
  const brute = ['leap', 'shockwave', 'ground_spike', 'air_launch', 'fly_dive', 'dash', 'aoe', 'cone', 'whirl', 'charge_shot', 'blink_strike', 'projectile'];
  const nBrute = [...C.skills, ...C.ults].filter(s => brute.includes(s.type)).length;
  assert.ok(nBrute >= ([...C.skills, ...C.ults].length * 0.45), 'brute-force skill share');
  // all skill names unique across the class
  const allNames = [...C.skills, ...C.ults].flatMap(s => s.names);
  assert.ok(uniq(allNames), `duplicate skill names: ${allNames.filter((x, i) => allNames.indexOf(x) !== i)}`);
  // enough kits for ~167 heroes with distinct signatures
  const kits = C.combos.length * (C.skills.length * (C.skills.length - 1) * (C.skills.length - 2) / 6) * C.ults.length;
  assert.ok(kits > 167 * 100);
});

test('traits and passives', () => {
  assert.ok(C.traits.length >= 12 && uniq(C.traits));
  for (const t of C.traits) assert.ok(TRAIT_IDS.includes(t), `trait ${t}`);
  assert.ok(C.passives.length >= 15);
  assert.ok(uniq(C.passives.map(p => p.name)));
  for (const p of C.passives) {
    assert.ok(typeof p.name === 'string' && typeof p.desc === 'string' && p.desc.length > 10, 'passive text');
    assert.ok(Object.keys(p.stat).length >= 1, 'passive stat');
    for (const [k, v] of Object.entries(p.stat)) assert.ok(STAT_KEYS.includes(k) && num(v) && v > 0 && (k === 'crit' ? v <= 10 : v <= 0.2), `passive ${p.name} ${k}`);
  }
});

test('costume themes: 9 tiers × ≥8, valid models', () => {
  const allNames = [];
  for (const tier of TIERS) {
    const list = C.costumeThemes[tier];
    assert.ok(Array.isArray(list) && list.length >= 8, `${tier}: ${list?.length}`);
    for (const t of list) {
      const w = `${tier}/${t.names?.[0]}`;
      assert.ok(Array.isArray(t.names) && t.names.length >= 2 && uniq(t.names), `${w}: names`);
      allNames.push(...t.names);
      assert.ok(typeof t.desc === 'string' && t.desc.length > 15, `${w}: desc`);
      const m = t.model;
      assert.ok(m && typeof m === 'object', `${w}: model`);
      if (m.body != null) assert.ok(BODIES.includes(m.body), `${w}: body`);
      if (m.heightMul != null) assert.ok(num(m.heightMul) && m.heightMul >= 0.8 && m.heightMul <= 1.08, `${w}: heightMul`);
      if (m.hair != null) assert.ok(HAIR.includes(m.hair), `${w}: hair`);
      (m.addParts || []).forEach(p => checkPartSpec(p, w));
      (m.removeParts || []).forEach(p => assert.ok(PART_TYPES.has(p), `${w}: removePart ${p}`));
      if (m.colors) for (const [k, v] of Object.entries(m.colors)) {
        assert.ok(COLOR_KEYS.includes(k), `${w}: color key ${k}`);
        assert.match(v, COLOR_EXPR, `${w}: color ${v}`);
      }
      // shape change, not only color
      assert.ok((m.addParts?.length || 0) + (m.removeParts?.length || 0) > 0 || m.body || m.hair || m.heightMul, `${w}: shape change`);
      if (t.fxColor != null) assert.match(t.fxColor, /^(#[0-9a-fA-F]{6}|hue:[+-]\d+)$/, `${w}: fxColor`);
      if (t.anim != null) assert.ok(ANIMS.includes(t.anim), `${w}: anim`);
      if (t.sfxTimbre != null) assert.ok(C.sfx.timbres.includes(t.sfxTimbre), `${w}: sfxTimbre`);
      checkBonus(t.bonus, w);
      if (tier === 'animasyonlu') assert.ok(m.addParts.some(p => ANIMATED_FX.has(p.type)), `${w}: needs animated fx part`);
      assert.ok(!BANNED.test(JSON.stringify(t)), `${w}: banned`);
    }
  }
  assert.ok(uniq(allNames), `duplicate costume names: ${allNames.filter((x, i) => allNames.indexOf(x) !== i)}`);
});

test('bios and lines', () => {
  assert.ok(C.bios.length >= 30 && uniq(C.bios));
  for (const b of C.bios) assert.ok(b.includes('{name}') && b.includes('{epithet}') && !BANNED.test(b), `bio: ${b.slice(0, 40)}`);
  const L = C.lines;
  assert.ok(L.intro.length >= 12 && L.ult.length >= 12 && L.victory.length >= 12 && L.hurt.length >= 8);
  for (const k of ['intro', 'ult', 'victory', 'hurt']) assert.ok(uniq(L[k]) && L[k].every(s => typeof s === 'string' && s.length > 3), k);
});

test('data is plain JSON-safe (no functions) and deterministic', () => {
  const s = JSON.stringify(C);
  assert.ok(s.length > 20000);
  assert.deepEqual(JSON.parse(s).skills.length, C.skills.length);
});
