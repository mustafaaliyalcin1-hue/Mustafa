// node --test test/class-savasci.test.mjs — ClassTemplate "savasci" schema checks (CONTRACT_V2.md §1-§5)
import test from 'node:test';
import assert from 'node:assert/strict';
import C from '../src/gen/classes/savasci.js';

const PART_V1 = ['helmet_full', 'helmet_visor', 'helmet_wolf', 'helmet_samurai', 'mask_eye', 'mask_full', 'mask_grin', 'hood', 'crown', 'horns', 'halo',
  'clock_halo', 'antenna', 'fox_ears', 'hair_long', 'hair_spiky', 'hair_bun', 'beard', 'goggles', 'flame_head', 'crystal_head',
  'chest_plate', 'chest_gem', 'shoulder_pads', 'shoulder_spikes', 'shoulder_rockets', 'cape', 'cape_holo', 'wing_cape', 'scarf', 'belt',
  'backpack', 'jetpack', 'wings_mech', 'wings_feather', 'wings_energy', 'tail', 'fur_collar', 'spine_crystals', 'lab_coat', 'robe', 'samurai_armor',
  'plates_orbit', 'nebula_body', 'gauntlets', 'boxing_gloves', 'bracers', 'arm_cannon', 'rope_launchers', 'boots_armored', 'jet_boots', 'greaves', 'knee_spikes', 'hoverboard',
  'sword', 'katana', 'greatsword', 'void_sword', 'axe', 'glaive', 'spear', 'banner_spear', 'staff', 'time_staff',
  'bow', 'pistol', 'rifle', 'daggers', 'whip', 'chain', 'yoyo', 'disc_shield', 'orb', 'book', 'scythe', 'batons',
  'eyes_glow', 'glow_lines', 'aura', 'runes_orbit', 'orbit_orbs', 'electric_arcs', 'crystal_shards', 'lava_cracks', 'water_body', 'light_prism', 'stars_sparkle'];
const PART_V2 = ['helmet_knight', 'helmet_bug', 'helmet_tech_full', 'mask_oni', 'mask_plague', 'mask_crystal', 'visor_band', 'crown_spikes',
  'crown_halo_double', 'horns_ram', 'horns_long', 'ears_elf', 'third_eye', 'head_fins', 'tentacle_crown', 'skull_helm', 'hat_wizard', 'hood_tech',
  'armor_heavy', 'armor_light', 'chest_runes', 'chest_core_tri', 'shoulder_wings', 'shoulder_crystal', 'cape_tattered', 'cape_long', 'cloak_feather', 'sash', 'harness',
  'quiver', 'sheath_back', 'wings_bat', 'wings_crystal', 'wings_butterfly', 'wings_mech2', 'tail_scorpion', 'tail_crystal', 'back_ring', 'back_portal', 'spikes_back',
  'tabard', 'scarf_long', 'tubes_back', 'claws_energy', 'arm_shield', 'arm_drill', 'gauntlet_big', 'bracers_rune', 'leg_armor', 'boots_wing', 'boots_spike',
  'roller_boots', 'tentacle_arms', 'hammer', 'mace', 'halberd', 'trident', 'chakram', 'twin_blades', 'energy_bow', 'sniper', 'gatling', 'cannon_shoulder', 'wand',
  'tome_floating', 'lantern', 'fan_blades', 'scythe_double', 'gun_blade', 'shield_tower', 'shield_energy', 'fx_fire_aura', 'fx_ice_aura', 'fx_void_aura',
  'fx_light_rays', 'fx_leaves', 'fx_bubbles', 'fx_glitch', 'fx_sparks', 'fx_smoke_trail', 'fx_rings', 'fx_petals', 'fx_code_rain', 'fx_ember_float', 'fx_star_crown'];
const PARTS = new Set([...PART_V1, ...PART_V2]);
const HAIR = new Set(['short', 'long', 'ponytail', 'spiky', 'braid', 'mane', 'tendrils', 'bun', 'mohawk', 'afro', 'bald']);
const ANIMATED_FX = new Set(['fx_fire_aura', 'fx_ice_aura', 'fx_void_aura', 'fx_light_rays', 'fx_leaves', 'fx_bubbles', 'fx_glitch', 'fx_sparks', 'fx_smoke_trail',
  'fx_rings', 'fx_petals', 'fx_code_rain', 'fx_ember_float', 'fx_star_crown', 'runes_orbit', 'orbit_orbs', 'electric_arcs', 'aura', 'lava_cracks', 'stars_sparkle', 'crystal_shards']);
const SKILL_TYPES = new Set(['dash', 'leap', 'aoe', 'cone', 'projectile', 'beam', 'storm', 'pull', 'vortex', 'zone', 'summon', 'buff', 'heal', 'shield', 'teleport',
  'timestop', 'transform', 'barrage', 'chain', 'ricochet', 'clone', 'blink_strike', 'wall', 'mine', 'rain', 'orbit', 'charge_shot', 'air_launch', 'ground_spike',
  'mark', 'drain', 'taunt', 'reflect', 'revive', 'whirl', 'shockwave', 'portal', 'time_rewind', 'fly_dive', 'beam_sweep']);
const SKILL_ANIMS = new Set(['cast', 'leap', 'dash', 'spin', 'slam', 'charge', 'shoot', 'beam', 'summon', 'roar']);
const HIT_ANIMS = new Set(['punch', 'kick', 'slash', 'thrust', 'smash', 'shoot', 'cast', 'spin']);
const STYLES = new Set(['brawler', 'swords', 'gunner', 'mage', 'acrobat', 'heavy', 'flyer']);
const BODIES = new Set(['slim', 'athletic', 'heavy', 'brute', 'giant', 'cosmic', 'beast', 'robot']);
const FX = new Set(['lightning', 'fire', 'ice', 'energy', 'shadow', 'cosmic', 'nature', 'tech', 'water', 'sound', 'light', 'void', 'time', 'crystal', 'rope', 'chaos', 'physical']);
const SFX = new Set(['hit', 'hit_heavy', 'slash', 'punch', 'kick', 'shoot', 'laser', 'explosion', 'thunder', 'fire', 'ice', 'rope', 'energy', 'dash', 'jump', 'land',
  'whoosh', 'heal', 'shield', 'charge', 'ult', 'roar', 'magic', 'void', 'water', 'sonic', 'crystal', 'metal']);
const ELEMENTS = new Set(['fire', 'ice', 'lightning', 'water', 'nature', 'void', 'light', 'shadow', 'cosmic', 'tech', 'sound', 'time', 'crystal', 'physical', 'chaos', 'poison']);
const STATUSES = new Set(['burn', 'chill', 'freeze', 'shock', 'wet', 'poison', 'bleed', 'mark', 'weaken', 'armorbreak', 'slow', 'stun', 'knockup', 'silence']);
const TRAIT_IDS = new Set(('can_emici, kritik_zincir, kombo_patlamasi, kacis_yenileme, kacis_kalkani, olumden_cagri, yanik_yigini, buz_kirici, ofke_modu, diken_zirh, ' +
  'infaz, sogutma_iadesi, takim_sifasi, yorunge_bicaklari, cift_ziplama_sok, gok_gurultusu, golge_adim, isik_kalkani, zaman_yankisi, kristal_buyume, ' +
  'zehirli_darbe, kanama, sersemletici_son, hizlanan_kombo, enerji_birikimi, yikici_agir, savunma_durusu, mukemmel_savusturma, karsi_saldiri, ' +
  'hayalet_klon, girdap_cekim, elektrik_alani, ates_izi, buz_izi, yildiz_tozu, bosluk_yarasi, kutsal_isik, ruh_emme, demir_irade, son_nefes, ' +
  'avci_isareti, cifte_vurus, yankili_yetenek, mermi_yagmuru, drone_destek, taret_kurucu, sifaci_ruh, kalkan_paylasimi, hiz_rüzgari, ' +
  'yercekimi_ezme, portal_kacis, ikinci_sans, ofkeli_ulti, sessizlestirici, mana_seli, cikis_saldirisi, giris_patlamasi, sert_deri, geri_tepme, kaos_zarı').split(/,\s*/));
// required params per SkillType (contract §3 / CONTRACT.md skills)
const REQ = { dash: ['dist'], leap: ['dist', 'radius'], aoe: ['radius'], cone: ['range', 'arc'], projectile: ['count', 'speed'], beam: ['length', 'width', 'duration'],
  storm: ['radius', 'strikes'], pull: ['range', 'radius'], vortex: ['radius', 'duration', 'pull'], zone: ['radius', 'duration', 'ticks'], summon: ['count', 'duration', 'unit'],
  buff: ['stat', 'value', 'duration'], heal: ['amount'], shield: ['amount', 'duration'], teleport: ['dist'], timestop: ['radius', 'duration'],
  transform: ['duration', 'atk', 'def', 'scale'], barrage: ['count', 'radius', 'interval'], chain: ['jumps', 'range', 'decay'], ricochet: ['bounces', 'speed'],
  clone: ['count', 'duration'], blink_strike: ['hits', 'range'], wall: ['length', 'duration'], mine: ['count', 'radius', 'arm'], rain: ['radius', 'count', 'duration'],
  orbit: ['count', 'radius', 'duration'], charge_shot: ['charge', 'width', 'length'], air_launch: ['radius', 'height'], ground_spike: ['count', 'length'],
  mark: ['duration', 'detonate'], drain: ['radius', 'duration', 'lifesteal'], taunt: ['radius', 'duration'], reflect: ['duration', 'frac'], revive: ['hp'],
  whirl: ['radius', 'duration', 'move'], shockwave: ['length', 'width', 'speed'], portal: ['dist', 'count'], time_rewind: ['seconds'], fly_dive: ['height', 'radius'],
  beam_sweep: ['length', 'width', 'arc', 'duration'] };

const HEX = /^#[0-9a-f]{6}$/i;
const isRange = (r, lo, hi) => Array.isArray(r) && r.length === 2 && r.every(Number.isFinite) && r[0] <= r[1] && r[0] >= lo && r[1] <= hi;
const colorRef = (c) => c == null || HEX.test(c) || ['primary', 'secondary', 'accent', 'glow', 'skin', 'hair'].includes(c);
const colorOp = (c) => HEX.test(c) || /^hue:[+-]\d+(\.\d+)?$/.test(c) || /^light:[+-]\d+(\.\d+)?$/.test(c) || /^swap:(primary|secondary|accent|glow|skin|hair)$/.test(c);

test('identity + basic fields', () => {
  assert.equal(C.id, 'savasci');
  assert.equal(C.name, 'Savaşçı');
  assert.ok(C.desc.length > 40);
  assert.match(C.color, HEX);
  assert.match(C.emblem, /^M[\d\s.,MLHVCSQTAZmlhvcsqtaz+-]+$/);
  assert.ok(['fiziksel', 'enerji', 'mix'].includes(C.attackType));
  for (const k of ['savasci', 'nisanci', 'tank', 'buyucu', 'destek']) assert.ok(C.roles[k] >= 0, k);
  assert.ok(C.roles.savasci > C.roles.tank && C.roles.tank > C.roles.buyucu);
  assert.ok(isRange(C.stats.hp, 700, 1800) && isRange(C.stats.atk, 80, 170) && isRange(C.stats.def, 30, 120) && isRange(C.stats.crit, 3, 25) && isRange(C.stats.spd, 4, 9));
  assert.ok(C.elements.length >= 3 && C.elements.every(e => ELEMENTS.has(e) && FX.has(e)), 'elements are valid and usable as FxKey');
  assert.ok(C.sfx.timbres.length >= 4 && isRange(C.sfx.pitch, 0.3, 3) && isRange(C.voice.pitch, 0.3, 3) && isRange(C.voice.rate, 0.3, 3));
});

test('names: counts, uniqueness, ≥600 combos', () => {
  const { first, last, epithets } = C.names;
  assert.ok(first.length >= 80 && last.length >= 60 && epithets.length >= 50, `${first.length}/${last.length}/${epithets.length}`);
  for (const arr of [first, last, epithets]) assert.equal(new Set(arr).size, arr.length, 'duplicate name');
  assert.ok(first.length * last.length >= 600);
  for (const n of [...first, ...last, ...epithets]) assert.ok(typeof n === 'string' && n.trim() === n && n.length >= 2, n);
});

test('palettes, bodies, parts, anims', () => {
  assert.ok(C.palettes.length >= 30);
  for (const p of C.palettes) for (const k of ['primary', 'secondary', 'accent', 'glow', 'skin', 'hair']) assert.match(p[k], HEX, k);
  assert.equal(new Set(C.palettes.map(p => JSON.stringify(p))).size, C.palettes.length);
  assert.ok(C.bodies.length >= 2);
  for (const b of C.bodies) { assert.ok(BODIES.has(b.body)); assert.ok(isRange(b.height, 1.6, 3.2)); assert.ok(b.w > 0); }
  for (const slot of ['head', 'torso', 'arms', 'legs', 'weapons', 'fx']) {
    assert.ok(C.parts[slot].length >= 3, slot);
    for (const t of C.parts[slot]) assert.ok(PARTS.has(t), `${slot}: ${t}`);
  }
  for (const h of C.parts.hair) assert.ok(HAIR.has(h), h);
  assert.ok(C.anims.length >= 2 && C.anims.every(a => STYLES.has(a)));
});

function checkHit(h, where) {
  assert.ok(HIT_ANIMS.has(h.anim), `${where} anim ${h.anim}`);
  assert.ok(h.dmg >= 0.8 && h.dmg <= 2.2, `${where} dmg ${h.dmg}`);
  assert.ok(h.range >= 1.6 && h.range <= 12, `${where} range ${h.range}`);
  assert.ok(h.arc > 0 && h.arc <= 360, `${where} arc`);
  if (h.knock != null) assert.ok(h.knock >= 0 && h.knock <= 8, `${where} knock`);
  if (h.fx) assert.ok(h.fx === '{element}' || FX.has(h.fx), `${where} fx ${h.fx}`);
  if (h.sfx) assert.ok(SFX.has(h.sfx), `${where} sfx ${h.sfx}`);
  if (h.proj) { assert.ok(h.proj.speed > 0 && h.proj.size > 0); assert.ok(['bolt', 'orb', 'arrow', 'bullet', 'blade', 'rope'].includes(h.proj.kind)); assert.ok(h.proj.color === '{element}' || HEX.test(h.proj.color)); }
}

test('combos (≥10, 3-5 hits, finisher strongest), heavies ≥6, airs ≥4', () => {
  assert.ok(C.combos.length >= 10);
  C.combos.forEach((c, i) => {
    assert.ok(c.length >= 3 && c.length <= 5, `combo ${i} length`);
    c.forEach((h, j) => checkHit(h, `combo ${i}.${j}`));
    const last = c[c.length - 1].dmg;
    assert.ok(c.slice(0, -1).every(h => h.dmg < last), `combo ${i}: last hit strongest`);
  });
  assert.ok(C.combos.filter(c => c.length === 5).length >= 8, 'mostly long combos');
  assert.equal(new Set(C.combos.map(c => JSON.stringify(c))).size, C.combos.length, 'combos unique');
  assert.ok(C.heavies.length >= 6); C.heavies.forEach((h, i) => { checkHit(h, `heavy ${i}`); assert.ok(h.dmg >= 1.8); });
  assert.ok(C.airs.length >= 4); C.airs.forEach((h, i) => checkHit(h, `air ${i}`));
});

function checkSkill(s, ult) {
  const w = s.id;
  assert.match(s.id, /^sv_[a-z0-9_]+$/, w);
  assert.ok(Array.isArray(s.names) && s.names.length >= 3 && new Set(s.names).size === s.names.length, `${w} names`);
  assert.ok(typeof s.desc === 'string' && /\{element(Adj)?\}/.test(s.desc) && s.desc.length > 30, `${w} desc`);
  assert.ok(SKILL_TYPES.has(s.type), `${w} type ${s.type}`);
  assert.ok(SKILL_ANIMS.has(s.anim), `${w} anim ${s.anim}`);
  assert.ok(s.fx === '{element}' || FX.has(s.fx), `${w} fx`);
  assert.ok(SFX.has(s.sfx), `${w} sfx ${s.sfx}`);
  assert.ok(s.color == null || s.color === '{element}' || HEX.test(s.color));
  assert.ok(s.element == null || s.element === '{hero}' || ELEMENTS.has(s.element));
  if (ult) { assert.equal(s.ult, true); assert.ok(isRange(s.cd, 18, 30), `${w} cd`); assert.ok(isRange(s.power, 4.5, 9), `${w} power`); }
  else { assert.ok(!s.ult); assert.ok(isRange(s.cd, 5, 12), `${w} cd`); assert.ok(isRange(s.power, 1.5, 6), `${w} power`); }
  for (const k of REQ[s.type]) assert.ok(s.params[k] != null, `${w} param ${k}`);
  for (const [k, v] of Object.entries(s.params)) {
    if (Array.isArray(v)) assert.ok(v.length === 2 && v.every(Number.isFinite) && v[0] <= v[1] && v[0] >= 0, `${w}.${k}`);
    else if (typeof v === 'number') assert.ok(Number.isFinite(v) && v >= 0, `${w}.${k}`);
  }
  if (s.type === 'teleport' && s.params.then) assert.ok(SKILL_TYPES.has(s.params.then.type) && s.params.then.type !== 'teleport');
  if (s.type === 'buff') assert.ok(['atk', 'def', 'spd', 'crit'].includes(s.params.stat));
  if (s.status) { assert.ok(STATUSES.has(s.status.id), `${w} status`); assert.ok(s.status.chance > 0 && s.status.chance <= 1 && s.status.time > 0); }
}

test('skills ≥40, ults ≥16, unique sv_ ids, valid enums/ranges', () => {
  assert.ok(C.skills.length >= 40, `skills ${C.skills.length}`);
  assert.ok(C.ults.length >= 16, `ults ${C.ults.length}`);
  C.skills.forEach(s => checkSkill(s, false));
  C.ults.forEach(s => checkSkill(s, true));
  const ids = [...C.skills, ...C.ults].map(s => s.id);
  assert.equal(new Set(ids).size, ids.length, 'skill ids unique');
  assert.ok(C.ults.every(s => s.id.startsWith('sv_u_')));
  const types = new Set(C.skills.map(s => s.type));
  assert.ok(types.size >= 25, `skill type variety ${types.size}`);
  const v2 = ['chain', 'ricochet', 'clone', 'blink_strike', 'wall', 'mine', 'rain', 'orbit', 'charge_shot', 'air_launch', 'ground_spike', 'mark', 'drain', 'taunt', 'reflect', 'whirl', 'shockwave', 'time_rewind', 'fly_dive', 'beam_sweep'];
  for (const t of v2) assert.ok(types.has(t), `uses v2 type ${t}`);
  assert.ok(new Set(C.ults.map(s => s.type)).size >= 14, 'ult variety');
  assert.ok(C.skills.filter(s => s.status?.id === 'bleed').length >= 12, 'bleed identity');
  const allNames = [...C.skills, ...C.ults].flatMap(s => s.names);
  assert.equal(new Set(allNames).size, allNames.length, 'skill names unique');
  // distinct kits: 3-of-40 × 16 ults ≫ 167 heroes
  assert.ok((C.skills.length * (C.skills.length - 1) * (C.skills.length - 2) / 6) * C.ults.length > 167 * 50);
});

test('traits & passives', () => {
  assert.ok(C.traits.length >= 12 && new Set(C.traits).size === C.traits.length);
  for (const t of C.traits) assert.ok(TRAIT_IDS.has(t), t);
  for (const t of ['kanama', 'mukemmel_savusturma', 'karsi_saldiri', 'kombo_patlamasi', 'infaz']) assert.ok(C.traits.includes(t));
  assert.ok(C.passives.length >= 15);
  assert.equal(new Set(C.passives.map(p => p.name)).size, C.passives.length);
  for (const p of C.passives) {
    assert.ok(p.name && p.desc.length > 5);
    const keys = Object.keys(p.stat); assert.ok(keys.length >= 1);
    for (const k of keys) {
      assert.ok(['atk', 'crit', 'def', 'hp', 'spd'].includes(k), k);
      const v = p.stat[k];
      if (k === 'crit') assert.ok(v >= -5 && v <= 10); else assert.ok(v >= -0.05 && v <= 0.15);
    }
  }
});

test('costume themes: ≥8 per tier, valid parts/hair/colors, animasyonlu animated, gizli hints', () => {
  const tiers = ['gelismis', 'efsanevi', 'kozmik', 'alt_evren', 'gelecek', 'gecmis', 'etkinlik', 'animasyonlu', 'gizli'];
  const seen = new Set();
  for (const tier of tiers) {
    const list = C.costumeThemes[tier];
    assert.ok(Array.isArray(list) && list.length >= 8, `${tier} ${list?.length}`);
    for (const th of list) {
      assert.ok(th.names.length >= 2 && th.desc.length > 10, `${tier} names/desc`);
      for (const n of th.names) { assert.ok(!seen.has(n), `dup theme name ${n}`); seen.add(n); }
      const m = th.model;
      assert.ok(m && typeof m === 'object');
      if (m.body) assert.ok(BODIES.has(m.body));
      if (m.heightMul) assert.ok(m.heightMul >= 0.8 && m.heightMul <= 1.3);
      if (m.hair) assert.ok(HAIR.has(m.hair), m.hair);
      for (const p of m.addParts || []) {
        assert.ok(PARTS.has(p.type), `${tier}: ${p.type}`);
        assert.ok(colorRef(p.color), `${tier}: color ${p.color}`);
        if (p.side) assert.ok(['L', 'R', 'both'].includes(p.side));
        if (p.size) assert.ok(p.size >= 0.5 && p.size <= 2);
      }
      for (const t of m.removeParts || []) assert.ok(PARTS.has(t), t);
      for (const [k, v] of Object.entries(m.colors || {})) { assert.ok(['primary', 'secondary', 'accent', 'glow', 'skin', 'hair'].includes(k)); assert.ok(colorOp(v), `${k}:${v}`); }
      assert.ok((m.addParts?.length || 0) + (m.removeParts?.length || 0) + (m.body ? 1 : 0) + (m.hair ? 1 : 0) >= 2, `${th.names[0]} changes shape`);
      if (th.fxColor) assert.ok(colorOp(th.fxColor));
      if (th.anim) assert.ok(STYLES.has(th.anim));
      assert.ok(th.bonus && Object.keys(th.bonus).length >= 1);
      for (const k of Object.keys(th.bonus)) assert.ok(['atk', 'crit', 'def', 'hp', 'spd'].includes(k));
      if (tier === 'animasyonlu') assert.ok(m.addParts.some(p => ANIMATED_FX.has(p.type)), `${th.names[0]} animated fx`);
      if (tier === 'gizli') assert.match(th.desc, /^Gizli:/);
    }
  }
});

test('bios & lines', () => {
  assert.ok(C.bios.length >= 30);
  assert.equal(new Set(C.bios).size, C.bios.length);
  for (const b of C.bios) assert.ok(b.includes('{name}') && b.includes('{epithet}'), b);
  assert.ok(C.lines.intro.length >= 12 && C.lines.ult.length >= 12 && C.lines.victory.length >= 12 && C.lines.hurt.length >= 8);
  for (const k of ['intro', 'ult', 'victory', 'hurt']) assert.equal(new Set(C.lines[k]).size, C.lines[k].length, k);
});

test('original content: no franchise names', () => {
  const blob = JSON.stringify(C).toLowerCase();
  for (const bad of ['marvel', 'avenger', 'naruto', 'ninja', 'batman', 'wolverine', 'kenshin', 'goku', 'kombat', 'street fighter', 'jedi', 'sith', 'spartan', 'shaolin', 'bruce']) assert.ok(!blob.includes(bad), bad);
});
