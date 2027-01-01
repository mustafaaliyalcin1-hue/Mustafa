// node --test test/class-kozmik.test.mjs — validates the "kozmik" ClassTemplate (CONTRACT_V2.md §1)
import test from 'node:test';
import assert from 'node:assert/strict';
import C from '../src/gen/classes/kozmik.js';

const PART_V1 = {
  head: ['helmet_full', 'helmet_visor', 'helmet_wolf', 'helmet_samurai', 'mask_eye', 'mask_full', 'mask_grin', 'hood', 'crown', 'horns', 'halo',
    'clock_halo', 'antenna', 'fox_ears', 'hair_long', 'hair_spiky', 'hair_bun', 'beard', 'goggles', 'flame_head', 'crystal_head'],
  torso: ['chest_plate', 'chest_gem', 'shoulder_pads', 'shoulder_spikes', 'shoulder_rockets', 'cape', 'cape_holo', 'wing_cape', 'scarf', 'belt',
    'backpack', 'jetpack', 'wings_mech', 'wings_feather', 'wings_energy', 'tail', 'fur_collar', 'spine_crystals', 'lab_coat', 'robe', 'samurai_armor',
    'plates_orbit', 'nebula_body'],
  limbs: ['gauntlets', 'boxing_gloves', 'bracers', 'arm_cannon', 'rope_launchers', 'boots_armored', 'jet_boots', 'greaves', 'knee_spikes', 'hoverboard'],
  weapons: ['sword', 'katana', 'greatsword', 'void_sword', 'axe', 'glaive', 'spear', 'banner_spear', 'staff', 'time_staff',
    'bow', 'pistol', 'rifle', 'daggers', 'whip', 'chain', 'yoyo', 'disc_shield', 'orb', 'book', 'scythe', 'batons'],
  fx: ['eyes_glow', 'glow_lines', 'aura', 'runes_orbit', 'orbit_orbs', 'electric_arcs', 'crystal_shards', 'lava_cracks', 'water_body', 'light_prism', 'stars_sparkle'],
};
const PART_V2 = {
  head: ['helmet_knight', 'helmet_bug', 'helmet_tech_full', 'mask_oni', 'mask_plague', 'mask_crystal', 'visor_band', 'crown_spikes',
    'crown_halo_double', 'horns_ram', 'horns_long', 'ears_elf', 'third_eye', 'head_fins', 'tentacle_crown', 'skull_helm', 'hat_wizard', 'hood_tech'],
  torso: ['armor_heavy', 'armor_light', 'chest_runes', 'chest_core_tri', 'shoulder_wings', 'shoulder_crystal', 'cape_tattered', 'cape_long', 'cloak_feather', 'sash', 'harness',
    'quiver', 'sheath_back', 'wings_bat', 'wings_crystal', 'wings_butterfly', 'wings_mech2', 'tail_scorpion', 'tail_crystal', 'back_ring', 'back_portal', 'spikes_back',
    'tabard', 'scarf_long', 'tubes_back'],
  limbs: ['claws_energy', 'arm_shield', 'arm_drill', 'gauntlet_big', 'bracers_rune', 'leg_armor', 'boots_wing', 'boots_spike', 'roller_boots', 'tentacle_arms'],
  weapons: ['hammer', 'mace', 'halberd', 'trident', 'chakram', 'twin_blades', 'energy_bow', 'sniper', 'gatling', 'cannon_shoulder', 'wand',
    'tome_floating', 'lantern', 'fan_blades', 'scythe_double', 'gun_blade', 'shield_tower', 'shield_energy'],
  fx: ['fx_fire_aura', 'fx_ice_aura', 'fx_void_aura', 'fx_light_rays', 'fx_leaves', 'fx_bubbles', 'fx_glitch', 'fx_sparks', 'fx_smoke_trail', 'fx_rings',
    'fx_petals', 'fx_code_rain', 'fx_ember_float', 'fx_star_crown'],
};
const ALL_PARTS = new Set([...Object.values(PART_V1).flat(), ...Object.values(PART_V2).flat()]);
const PARTS_BY_SLOT = {
  head: new Set([...PART_V1.head, ...PART_V2.head]),
  torso: new Set([...PART_V1.torso, ...PART_V2.torso]),
  arms: new Set([...PART_V1.limbs, ...PART_V2.limbs]),
  legs: new Set([...PART_V1.limbs, ...PART_V2.limbs]),
  weapons: new Set([...PART_V1.weapons, ...PART_V2.weapons]),
  fx: new Set([...PART_V1.fx, ...PART_V2.fx]),
};
const ANIMATED_FX = new Set([...PART_V1.fx, ...PART_V2.fx, 'plates_orbit', 'nebula_body', 'back_portal', 'back_ring']);
const HAIR = new Set(['short', 'long', 'ponytail', 'spiky', 'braid', 'mane', 'tendrils', 'bun', 'mohawk', 'afro', 'bald']);
const BODIES = new Set(['slim', 'athletic', 'heavy', 'brute', 'giant', 'cosmic', 'beast', 'robot']);
const ANIMS = new Set(['brawler', 'swords', 'gunner', 'mage', 'acrobat', 'heavy', 'flyer']);
const HIT_ANIMS = new Set(['punch', 'kick', 'slash', 'thrust', 'smash', 'shoot', 'cast', 'spin']);
const SKILL_ANIMS = new Set(['cast', 'leap', 'dash', 'spin', 'slam', 'charge', 'shoot', 'beam', 'summon', 'roar']);
const PROJ_KINDS = new Set(['bolt', 'orb', 'arrow', 'bullet', 'blade', 'rope']);
const FX = new Set(['lightning', 'fire', 'ice', 'energy', 'shadow', 'cosmic', 'nature', 'tech', 'water', 'sound', 'light', 'void', 'time', 'crystal', 'rope', 'chaos', 'physical']);
const SFX = new Set(['hit', 'hit_heavy', 'slash', 'punch', 'kick', 'shoot', 'laser', 'explosion', 'thunder', 'fire', 'ice', 'rope', 'energy', 'dash', 'jump', 'land',
  'whoosh', 'heal', 'shield', 'charge', 'ult', 'roar', 'magic', 'void', 'water', 'sonic', 'crystal', 'metal']);
const ELEMENTS = new Set(['fire', 'ice', 'lightning', 'water', 'nature', 'void', 'light', 'shadow', 'cosmic', 'tech', 'sound', 'time', 'crystal', 'physical', 'chaos', 'poison']);
const STATUSES = new Set(['burn', 'chill', 'freeze', 'shock', 'wet', 'poison', 'bleed', 'mark', 'weaken', 'armorbreak', 'slow', 'stun', 'knockup', 'silence']);
const COLOR_SLOTS = new Set(['primary', 'secondary', 'accent', 'glow', 'skin', 'hair']);
// skill type → required param keys
const SKILL_TYPES = {
  dash: ['dist', 'width'], leap: ['dist', 'radius'], aoe: ['radius'], cone: ['range', 'arc'], projectile: ['count', 'speed'],
  beam: ['length', 'width', 'duration', 'ticks'], storm: ['radius', 'strikes', 'interval'], pull: ['range', 'radius'],
  vortex: ['radius', 'duration', 'pull'], zone: ['radius', 'duration', 'ticks'], summon: ['count', 'duration', 'unit'],
  buff: ['stat', 'value', 'duration'], heal: ['amount'], shield: ['amount', 'duration'], teleport: ['dist'],
  timestop: ['radius', 'duration'], transform: ['duration', 'atk', 'def', 'scale'], barrage: ['count', 'radius', 'interval'],
  chain: ['jumps', 'range', 'decay'], ricochet: ['bounces', 'speed'], clone: ['count', 'duration'], blink_strike: ['hits', 'range'],
  wall: ['length', 'duration'], mine: ['count', 'radius', 'arm'], rain: ['radius', 'count', 'duration'], orbit: ['count', 'radius', 'duration'],
  charge_shot: ['charge', 'width', 'length'], air_launch: ['radius', 'height'], ground_spike: ['count', 'length'], mark: ['duration', 'detonate'],
  drain: ['radius', 'duration', 'lifesteal'], taunt: ['radius', 'duration'], reflect: ['duration', 'frac'], revive: ['hp'],
  whirl: ['radius', 'duration', 'move'], shockwave: ['length', 'width', 'speed'], portal: ['dist', 'count'], time_rewind: ['seconds'],
  fly_dive: ['height', 'radius'], beam_sweep: ['length', 'width', 'arc', 'duration'],
};
// sensible absolute bounds for numeric params (both ends of a [min,max] must be inside)
const BOUNDS = {
  dist: [2, 14], width: [0.5, 8], radius: [1, 12], hits: [1, 6], interval: [0.03, 0.6], range: [3, 16], arc: [20, 360], count: [1, 30],
  speed: [5, 40], length: [4, 28], duration: [0.5, 12], ticks: [2, 16], strikes: [2, 20], pull: [1, 14], value: [0.05, 30],
  amount: [0.05, 0.5], atk: [0.05, 0.8], def: [0.05, 0.8], scale: [1, 2], jumps: [1, 14], decay: [0.5, 1], bounces: [1, 8],
  arm: [0.1, 2], charge: [0.2, 2.5], height: [1, 14], detonate: [1, 4], lifesteal: [0.05, 0.8], frac: [0.1, 0.8], hp: [0.1, 1],
  move: [0, 8], seconds: [1, 6], spread: [0, 90], slow: [0.1, 0.9],
};
const TRAIT_IDS = ['can_emici', 'kritik_zincir', 'kombo_patlamasi', 'kacis_yenileme', 'kacis_kalkani', 'olumden_cagri', 'yanik_yigini', 'buz_kirici', 'ofke_modu', 'diken_zirh',
  'infaz', 'sogutma_iadesi', 'takim_sifasi', 'yorunge_bicaklari', 'cift_ziplama_sok', 'gok_gurultusu', 'golge_adim', 'isik_kalkani', 'zaman_yankisi', 'kristal_buyume',
  'zehirli_darbe', 'kanama', 'sersemletici_son', 'hizlanan_kombo', 'enerji_birikimi', 'yikici_agir', 'savunma_durusu', 'mukemmel_savusturma', 'karsi_saldiri',
  'hayalet_klon', 'girdap_cekim', 'elektrik_alani', 'ates_izi', 'buz_izi', 'yildiz_tozu', 'bosluk_yarasi', 'kutsal_isik', 'ruh_emme', 'demir_irade', 'son_nefes',
  'avci_isareti', 'cifte_vurus', 'yankili_yetenek', 'mermi_yagmuru', 'drone_destek', 'taret_kurucu', 'sifaci_ruh', 'kalkan_paylasimi', 'hiz_rüzgari',
  'yercekimi_ezme', 'portal_kacis', 'ikinci_sans', 'ofkeli_ulti', 'sessizlestirici', 'mana_seli', 'cikis_saldirisi', 'giris_patlamasi', 'sert_deri', 'geri_tepme', 'kaos_zarı'];
const TIERS = ['gelismis', 'efsanevi', 'kozmik', 'alt_evren', 'gelecek', 'gecmis', 'etkinlik', 'animasyonlu', 'gizli'];
// franchise names that must never appear in player-facing text
const BANNED = ['marvel', 'thanos', 'galactus', 'quasar', 'gamora', 'nebula', 'star-lord', 'starlord', 'silver surfer', 'darkseid', 'captain', 'kaptan marvel',
  'eternals', 'kree', 'skrull', 'groot', 'rocket', 'drax', 'superman', 'batman', 'avengers', 'infinity', 'sonsuzluk taşı', 'jedi', 'sith', 'vader'];

const HEX = /^#[0-9a-f]{6}$/i;
const COLOR_OP = /^(#[0-9a-f]{6}|hue:[+-]\d+|light:[+-]\d*\.?\d+|swap:(primary|secondary|accent|glow|skin|hair))$/i;
const isNum = (v) => typeof v === 'number' && Number.isFinite(v);
const isRange = (v) => Array.isArray(v) && v.length === 2 && isNum(v[0]) && isNum(v[1]) && v[0] <= v[1];
const TR = /[çğıöşüÇĞİÖŞÜ]/;

function checkHit(h, where) {
  assert.ok(isNum(h.dmg) && h.dmg >= 0.5 && h.dmg <= 3.5, `${where} dmg ${h.dmg}`);
  assert.ok(isNum(h.range) && h.range >= 1.6 && h.range <= 16, `${where} range ${h.range}`);
  assert.ok(isNum(h.arc) && h.arc >= 5 && h.arc <= 360, `${where} arc`);
  assert.ok(HIT_ANIMS.has(h.anim), `${where} anim ${h.anim}`);
  if (h.fx) assert.ok(FX.has(h.fx), `${where} fx ${h.fx}`);
  if (h.sfx) assert.ok(SFX.has(h.sfx), `${where} sfx ${h.sfx}`);
  if (h.knock != null) assert.ok(h.knock >= 0 && h.knock <= 8, `${where} knock`);
  if (h.proj) {
    assert.ok(PROJ_KINDS.has(h.proj.kind), `${where} proj kind`);
    assert.ok(HEX.test(h.proj.color), `${where} proj color`);
    assert.ok(h.proj.speed >= 5 && h.proj.speed <= 40 && h.proj.size > 0 && h.proj.size <= 1.2, `${where} proj speed/size`);
    assert.ok(h.range >= 6, `${where} ranged hit must have range ≥ 6`);
  }
}

function checkParam(key, v, where) {
  if (isNum(v) || isRange(v)) {
    const [a, b] = isNum(v) ? [v, v] : v;
    const lim = BOUNDS[key];
    assert.ok(lim, `${where} unknown numeric param '${key}'`);
    assert.ok(a >= lim[0] && b <= lim[1], `${where} param ${key}=${JSON.stringify(v)} outside ${lim}`);
  } else if (Array.isArray(v)) {
    assert.fail(`${where} param ${key} bad range ${JSON.stringify(v)}`);
  }
}

function checkSkill(s, ult) {
  const w = `skill ${s.id}`;
  assert.match(s.id, /^kz_[a-z0-9_]+$/, `${w} id`);
  assert.ok(Array.isArray(s.names) && s.names.length >= 3, `${w} names ≥3`);
  assert.equal(new Set(s.names).size, s.names.length, `${w} duplicate names`);
  for (const n of s.names) assert.ok(typeof n === 'string' && n.length >= 3, `${w} name`);
  assert.ok(typeof s.desc === 'string' && s.desc.length >= 30, `${w} desc`);
  assert.ok(SKILL_TYPES[s.type], `${w} type ${s.type}`);
  assert.ok(isRange(s.cd) && isRange(s.power), `${w} cd/power ranges`);
  if (ult) {
    assert.ok(s.cd[0] >= 18 && s.cd[1] <= 30, `${w} ult cd ${s.cd}`);
    assert.ok(s.desc.startsWith('ULTİ:'), `${w} ult desc prefix`);
    assert.ok(s.power[0] >= 3.5 && s.power[1] <= 9, `${w} ult power ${s.power}`);
  } else {
    assert.ok(s.cd[0] >= 5 && s.cd[1] <= 16, `${w} cd ${s.cd}`);
    assert.ok(s.power[0] >= 1.5 && s.power[1] <= 5.5, `${w} power ${s.power}`);
  }
  assert.ok(SKILL_ANIMS.has(s.anim), `${w} anim ${s.anim}`);
  assert.ok(s.fx === '{element}' || FX.has(s.fx), `${w} fx ${s.fx}`);
  assert.ok(SFX.has(s.sfx), `${w} sfx ${s.sfx}`);
  if (s.color != null) assert.ok(s.color === '{element}' || HEX.test(s.color), `${w} color`);
  if (s.element != null) assert.ok(s.element === '{hero}' || ELEMENTS.has(s.element), `${w} element`);
  if (s.status) {
    assert.ok(STATUSES.has(s.status.id), `${w} status id`);
    assert.ok(s.status.chance > 0 && s.status.chance <= 1 && s.status.time > 0 && s.status.time <= 8, `${w} status nums`);
  }
  for (const k of SKILL_TYPES[s.type]) assert.ok(s.params && s.params[k] !== undefined, `${w} missing param ${k}`);
  for (const [k, v] of Object.entries(s.params)) {
    if (k === 'unit') {
      assert.ok(['wolf', 'turret', 'drone', 'clone', 'crystal'].includes(v.kind), `${w} summon kind`);
      assert.ok(v.hp > 0 && v.hp <= 1 && v.atk > 0 && v.atk <= 1, `${w} summon ratios`);
    } else if (k === 'then') {
      assert.ok(SKILL_TYPES[v.type] && v.type !== 'teleport', `${w} then type`);
    } else if (k === 'stat') {
      assert.ok(['atk', 'def', 'spd', 'crit', 'dmgTaken', 'shield'].includes(v), `${w} buff stat`);
    } else if (k === 'kind') {
      assert.ok(PROJ_KINDS.has(v), `${w} proj kind`);
    } else if (typeof v === 'boolean') {
      // pierce / homing / team
    } else checkParam(k, v, w);
  }
  if (s.type === 'buff' && s.params.stat === 'crit') {
    const v = s.params.value; assert.ok((isNum(v) ? v : v[0]) >= 5, `${w} crit buff in points`);
  }
}

function checkPart(p, where) {
  assert.ok(ALL_PARTS.has(p.type), `${where} part type ${p.type}`);
  if (p.color) assert.ok(COLOR_SLOTS.has(p.color) || HEX.test(p.color), `${where} part color ${p.color}`);
  if (p.side) assert.ok(['L', 'R', 'both'].includes(p.side), `${where} side`);
  if (p.size != null) assert.ok(p.size >= 0.5 && p.size <= 2, `${where} size`);
}

test('basic identity fields', () => {
  assert.equal(C.id, 'kozmik');
  assert.equal(C.name, 'Kozmik');
  assert.ok(C.desc.length > 40);
  assert.match(C.color, HEX);
  assert.ok(typeof C.emblem === 'string' && /^M[\d.\s\-lLcCzZmMhHvV,]+$/.test(C.emblem), 'emblem path d');
  assert.ok(['fiziksel', 'enerji', 'mix'].includes(C.attackType));
  const roles = Object.keys(C.roles);
  for (const r of roles) assert.ok(['savasci', 'nisanci', 'tank', 'buyucu', 'destek'].includes(r));
  assert.ok(C.roles.buyucu >= Math.max(C.roles.savasci, C.roles.tank), 'kozmik leans to buyucu');
  for (const k of ['hp', 'atk', 'def', 'crit', 'spd']) assert.ok(isRange(C.stats[k]), `stats.${k}`);
  assert.ok(C.stats.hp[0] >= 900 && C.stats.hp[1] <= 1800 && C.stats.atk[0] >= 90 && C.stats.atk[1] <= 170);
  assert.ok(C.stats.def[0] >= 40 && C.stats.def[1] <= 120 && C.stats.crit[0] >= 5 && C.stats.crit[1] <= 20);
  assert.ok(C.stats.spd[0] >= 5 && C.stats.spd[1] <= 8);
  assert.ok(C.elements.length >= 3 && C.elements.every((e) => ELEMENTS.has(e)) && C.elements.includes('cosmic'));
});

test('names: counts, uniqueness, ≥600 combos, originality', () => {
  const { first, last, epithets } = C.names;
  assert.ok(first.length >= 80, `first ${first.length}`);
  assert.ok(last.length >= 60, `last ${last.length}`);
  assert.ok(epithets.length >= 50, `epithets ${epithets.length}`);
  for (const l of [first, last, epithets]) assert.equal(new Set(l).size, l.length, 'duplicates in name list');
  assert.ok(first.length * last.length >= 600);
  const all = [...first, ...last, ...epithets].join(' ').toLowerCase();
  for (const b of BANNED) assert.ok(!all.includes(b), `banned name fragment ${b}`);
  for (const n of [...first, ...last]) assert.ok(!/[qwx]/i.test(n), `non-Turkish letters in ${n}`);
});

test('palettes ≥30 with valid hex colors', () => {
  assert.ok(C.palettes.length >= 30);
  for (const p of C.palettes) for (const k of COLOR_SLOTS) assert.match(p[k], HEX, `palette ${k}`);
  assert.equal(new Set(C.palettes.map((p) => JSON.stringify(p))).size, C.palettes.length, 'duplicate palettes');
});

test('bodies, parts, hair, anims use only contract enums', () => {
  assert.ok(C.bodies.length >= 3);
  for (const b of C.bodies) { assert.ok(BODIES.has(b.body)); assert.ok(isRange(b.height) && b.height[0] >= 1.6 && b.height[1] <= 3.2); assert.ok(b.w > 0); }
  for (const slot of ['head', 'torso', 'arms', 'legs', 'weapons', 'fx']) {
    const list = C.parts[slot];
    assert.ok(Array.isArray(list) && list.length >= 4, `parts.${slot}`);
    for (const t of list) assert.ok(PARTS_BY_SLOT[slot].has(t), `parts.${slot}: ${t}`);
    assert.equal(new Set(list).size, list.length, `parts.${slot} duplicates`);
  }
  assert.ok(C.parts.hair.length >= 5 && C.parts.hair.every((h) => HAIR.has(h)));
  assert.ok(C.anims.length >= 3 && C.anims.every((a) => ANIMS.has(a)));
});

test('combos ≥10 (3-5 hits, finisher strongest), heavies ≥6, airs ≥4', () => {
  assert.ok(C.combos.length >= 10);
  C.combos.forEach((c, i) => {
    assert.ok(c.length >= 3 && c.length <= 5, `combo ${i} length`);
    c.forEach((h, j) => checkHit(h, `combo ${i}.${j}`));
    const last = c[c.length - 1].dmg;
    assert.ok(c.slice(0, -1).every((h) => h.dmg < last), `combo ${i} finisher strongest`);
  });
  assert.equal(new Set(C.combos.map((c) => JSON.stringify(c))).size, C.combos.length, 'duplicate combos');
  assert.ok(C.heavies.length >= 6);
  C.heavies.forEach((h, i) => { checkHit(h, `heavy ${i}`); assert.ok(h.dmg >= 1.8, `heavy ${i} hits hard`); });
  assert.ok(C.airs.length >= 4);
  C.airs.forEach((h, i) => checkHit(h, `air ${i}`));
});

test('skills ≥40 and ults ≥16, valid, varied, unique kz_ ids', () => {
  assert.ok(C.skills.length >= 40, `skills ${C.skills.length}`);
  assert.ok(C.ults.length >= 16, `ults ${C.ults.length}`);
  for (const s of C.skills) checkSkill(s, false);
  for (const s of C.ults) checkSkill(s, true);
  const ids = [...C.skills, ...C.ults].map((s) => s.id);
  assert.equal(new Set(ids).size, ids.length, 'duplicate template ids');
  const names = [...C.skills, ...C.ults].flatMap((s) => s.names);
  assert.equal(new Set(names).size, names.length, 'duplicate skill names across templates');
  // variety: many different skill types, including v2 ones and class-defining aoe/meteor/vortex
  const types = new Set(C.skills.map((s) => s.type));
  assert.ok(types.size >= 30, `skill type variety ${types.size}`);
  for (const t of ['storm', 'vortex', 'aoe', 'rain', 'orbit', 'fly_dive', 'pull', 'beam']) assert.ok(types.has(t), `missing class-defining type ${t}`);
  assert.ok(new Set(C.ults.map((s) => s.type)).size >= 14, 'ult type variety');
  // most templates mention the element placeholder so the kit reads differently per element
  const withEl = [...C.skills, ...C.ults].filter((s) => s.desc.includes('{element}')).length;
  assert.ok(withEl >= 40, `element placeholders ${withEl}`);
  for (const s of [...C.skills, ...C.ults]) {
    const txt = (s.names.join(' ') + ' ' + s.desc).toLowerCase();
    for (const b of BANNED) assert.ok(!txt.includes(b), `${s.id} banned ${b}`);
  }
  // enough distinct kits: C(skills,3) × ults ≫ 167
  const n = C.skills.length; assert.ok((n * (n - 1) * (n - 2) / 6) * C.ults.length > 167 * 100);
});

test('traits ≥12, all from TRAIT_IDS', () => {
  assert.ok(C.traits.length >= 12);
  assert.equal(new Set(C.traits).size, C.traits.length);
  for (const t of C.traits) assert.ok(TRAIT_IDS.includes(t), `trait ${t}`);
});

test('passives ≥15 with small stat bonuses', () => {
  assert.ok(C.passives.length >= 15);
  assert.equal(new Set(C.passives.map((p) => p.name)).size, C.passives.length);
  for (const p of C.passives) {
    assert.ok(p.name && p.desc && p.stat && Object.keys(p.stat).length);
    for (const [k, v] of Object.entries(p.stat)) {
      assert.ok(['atk', 'def', 'hp', 'spd', 'crit'].includes(k), `passive stat ${k}`);
      if (k === 'crit') assert.ok(v >= 1 && v <= 10); else assert.ok(v >= -0.1 && v <= 0.15);
    }
  }
});

test('sfx / voice profiles', () => {
  assert.ok(C.sfx.timbres.length >= 3 && isRange(C.sfx.pitch) && C.sfx.pitch[0] > 0);
  assert.ok(isRange(C.voice.pitch) && C.voice.pitch[0] > 0 && C.voice.pitch[1] <= 2);
  assert.ok(isRange(C.voice.rate) && C.voice.rate[0] >= 0.5 && C.voice.rate[1] <= 1.5);
});

test('costume themes: ≥8 per tier, shape changes, valid parts/colors, animated tier has fx', () => {
  const seen = new Set();
  for (const tier of TIERS) {
    const list = C.costumeThemes[tier];
    assert.ok(Array.isArray(list) && list.length >= 8, `tier ${tier} ${list?.length}`);
    for (const th of list) {
      const w = `${tier}/${th.names?.[0]}`;
      assert.ok(th.names.length >= 2 && th.desc.length >= 20, `${w} names/desc`);
      for (const n of th.names) { assert.ok(!seen.has(n), `duplicate theme name ${n}`); seen.add(n); }
      const m = th.model; assert.ok(m && typeof m === 'object', `${w} model`);
      const shape = (m.addParts?.length || 0) + (m.removeParts?.length || 0) + (m.body ? 1 : 0) + (m.heightMul ? 1 : 0) + (m.hair ? 1 : 0);
      assert.ok(shape >= 1, `${w} must change shape`);
      for (const p of m.addParts || []) checkPart(p, w);
      for (const r of m.removeParts || []) assert.ok(ALL_PARTS.has(r), `${w} removeParts ${r}`);
      if (m.body) assert.ok(BODIES.has(m.body), `${w} body`);
      if (m.heightMul) assert.ok(m.heightMul >= 0.85 && m.heightMul <= 1.25, `${w} heightMul`);
      if (m.hair) assert.ok(HAIR.has(m.hair), `${w} hair`);
      for (const [k, v] of Object.entries(m.colors || {})) { assert.ok(COLOR_SLOTS.has(k), `${w} color slot ${k}`); assert.match(v, COLOR_OP, `${w} color ${v}`); }
      if (th.fxColor) assert.match(th.fxColor, COLOR_OP, `${w} fxColor`);
      if (th.anim) assert.ok(ANIMS.has(th.anim), `${w} anim`);
      assert.ok(th.bonus && Object.keys(th.bonus).length >= 1, `${w} bonus`);
      for (const [k, v] of Object.entries(th.bonus)) {
        assert.ok(['atk', 'def', 'hp', 'spd', 'crit'].includes(k), `${w} bonus ${k}`);
        assert.ok(k === 'crit' ? v > 0 && v <= 8 : v > 0 && v <= 0.12, `${w} bonus ${k}=${v}`);
      }
      if (tier === 'animasyonlu') assert.ok((m.addParts || []).filter((p) => ANIMATED_FX.has(p.type)).length >= 2, `${w} animated fx parts`);
      const txt = (th.names.join(' ') + th.desc).toLowerCase();
      for (const b of BANNED) assert.ok(!txt.includes(b), `${w} banned ${b}`);
    }
  }
});

test('bios ≥30 with placeholders and lines counts', () => {
  assert.ok(C.bios.length >= 30);
  assert.equal(new Set(C.bios).size, C.bios.length);
  for (const b of C.bios) { assert.ok(b.includes('{name}'), 'bio {name}'); assert.ok(b.includes('{epithet}'), 'bio {epithet}'); assert.ok(TR.test(b) || b.length > 60); }
  assert.ok(C.lines.intro.length >= 12 && C.lines.ult.length >= 12 && C.lines.victory.length >= 12 && C.lines.hurt.length >= 8);
  for (const k of ['intro', 'ult', 'victory', 'hurt']) assert.equal(new Set(C.lines[k]).size, C.lines[k].length, `lines.${k} dup`);
});

test('traits exist in traits.js when it is present (optional)', async () => {
  let mod = null;
  try { mod = await import('../src/combat/traits.js'); } catch { /* not written yet */ }
  const ids = mod?.TRAIT_IDS;
  if (Array.isArray(ids) && ids.length) for (const t of C.traits) assert.ok(ids.includes(t), `traits.js lacks ${t}`);
});

test('part types exist in parts.js PART_TYPES when v2 list is present (optional)', async () => {
  let mod = null;
  try { mod = await import('../src/models/parts.js'); } catch { /* three/DOM may be missing */ }
  const list = mod?.PART_TYPES;
  if (Array.isArray(list) && list.includes('fx_star_crown')) {
    const used = new Set([...['head', 'torso', 'arms', 'legs', 'weapons', 'fx'].flatMap((s) => C.parts[s]),
      ...TIERS.flatMap((t) => C.costumeThemes[t].flatMap((th) => (th.model.addParts || []).map((p) => p.type)))]);
    for (const t of used) assert.ok(list.includes(t), `parts.js lacks ${t}`);
  }
});
