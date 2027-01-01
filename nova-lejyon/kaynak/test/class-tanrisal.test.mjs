// Tests for src/gen/classes/tanrisal.js (ClassTemplate, CONTRACT_V2.md §1).
import test from 'node:test';
import assert from 'node:assert/strict';
import C from '../src/gen/classes/tanrisal.js';

const V1_PARTS = ['helmet_full', 'helmet_visor', 'helmet_wolf', 'helmet_samurai', 'mask_eye', 'mask_full', 'mask_grin', 'hood', 'crown', 'horns', 'halo',
  'clock_halo', 'antenna', 'fox_ears', 'hair_long', 'hair_spiky', 'hair_bun', 'beard', 'goggles', 'flame_head', 'crystal_head',
  'chest_plate', 'chest_gem', 'shoulder_pads', 'shoulder_spikes', 'shoulder_rockets', 'cape', 'cape_holo', 'wing_cape', 'scarf', 'belt',
  'backpack', 'jetpack', 'wings_mech', 'wings_feather', 'wings_energy', 'tail', 'fur_collar', 'spine_crystals', 'lab_coat', 'robe', 'samurai_armor',
  'plates_orbit', 'nebula_body', 'gauntlets', 'boxing_gloves', 'bracers', 'arm_cannon', 'rope_launchers', 'boots_armored', 'jet_boots', 'greaves',
  'knee_spikes', 'hoverboard', 'sword', 'katana', 'greatsword', 'void_sword', 'axe', 'glaive', 'spear', 'banner_spear', 'staff', 'time_staff',
  'bow', 'pistol', 'rifle', 'daggers', 'whip', 'chain', 'yoyo', 'disc_shield', 'orb', 'book', 'scythe', 'batons',
  'eyes_glow', 'glow_lines', 'aura', 'runes_orbit', 'orbit_orbs', 'electric_arcs', 'crystal_shards', 'lava_cracks', 'water_body', 'light_prism', 'stars_sparkle'];
const V2_PARTS = ['helmet_knight', 'helmet_bug', 'helmet_tech_full', 'mask_oni', 'mask_plague', 'mask_crystal', 'visor_band', 'crown_spikes',
  'crown_halo_double', 'horns_ram', 'horns_long', 'ears_elf', 'third_eye', 'head_fins', 'tentacle_crown', 'skull_helm', 'hat_wizard', 'hood_tech',
  'armor_heavy', 'armor_light', 'chest_runes', 'chest_core_tri', 'shoulder_wings', 'shoulder_crystal', 'cape_tattered', 'cape_long', 'cloak_feather', 'sash', 'harness',
  'quiver', 'sheath_back', 'wings_bat', 'wings_crystal', 'wings_butterfly', 'wings_mech2', 'tail_scorpion', 'tail_crystal', 'back_ring', 'back_portal', 'spikes_back',
  'tabard', 'scarf_long', 'tubes_back', 'claws_energy', 'arm_shield', 'arm_drill', 'gauntlet_big', 'bracers_rune', 'leg_armor', 'boots_wing', 'boots_spike',
  'roller_boots', 'tentacle_arms', 'hammer', 'mace', 'halberd', 'trident', 'chakram', 'twin_blades', 'energy_bow', 'sniper', 'gatling', 'cannon_shoulder', 'wand',
  'tome_floating', 'lantern', 'fan_blades', 'scythe_double', 'gun_blade', 'shield_tower', 'shield_energy', 'fx_fire_aura', 'fx_ice_aura', 'fx_void_aura',
  'fx_light_rays', 'fx_leaves', 'fx_bubbles', 'fx_glitch', 'fx_sparks', 'fx_smoke_trail', 'fx_rings', 'fx_petals', 'fx_code_rain', 'fx_ember_float', 'fx_star_crown'];
const PARTS = new Set([...V1_PARTS, ...V2_PARTS]);
const HAIR = new Set(['short', 'long', 'ponytail', 'spiky', 'braid', 'mane', 'tendrils', 'bun', 'mohawk', 'afro', 'bald']);
const ANIMATED_FX = new Set(['runes_orbit', 'orbit_orbs', 'electric_arcs', 'crystal_shards', 'stars_sparkle', 'light_prism', 'aura', 'glow_lines', 'lava_cracks',
  'water_body', 'nebula_body', 'plates_orbit', ...V2_PARTS.filter((p) => p.startsWith('fx_'))]);
const SKILL_TYPES = new Set(['dash', 'leap', 'aoe', 'cone', 'projectile', 'beam', 'storm', 'pull', 'vortex', 'zone', 'summon', 'buff', 'heal', 'shield',
  'teleport', 'timestop', 'transform', 'barrage', 'chain', 'ricochet', 'clone', 'blink_strike', 'wall', 'mine', 'rain', 'orbit', 'charge_shot', 'air_launch',
  'ground_spike', 'mark', 'drain', 'taunt', 'reflect', 'revive', 'whirl', 'shockwave', 'portal', 'time_rewind', 'fly_dive', 'beam_sweep']);
// required params per type (contract names)
const REQ = { dash: ['dist', 'width'], leap: ['dist', 'radius'], aoe: ['radius'], cone: ['range', 'arc'], projectile: ['count', 'speed'],
  beam: ['length', 'width', 'duration', 'ticks'], storm: ['radius', 'strikes', 'interval'], pull: ['range', 'radius'], vortex: ['radius', 'duration', 'pull'],
  zone: ['radius', 'duration', 'ticks'], summon: ['count', 'duration', 'unit'], buff: ['stat', 'value', 'duration'], heal: ['amount'], shield: ['amount', 'duration'],
  teleport: ['dist'], timestop: ['radius', 'duration'], transform: ['duration', 'atk', 'def', 'scale'], barrage: ['count', 'radius', 'interval'],
  chain: ['jumps', 'range', 'decay'], ricochet: ['bounces', 'speed'], clone: ['count', 'duration'], blink_strike: ['hits', 'range'], wall: ['length', 'duration'],
  mine: ['count', 'radius', 'arm'], rain: ['radius', 'count', 'duration'], orbit: ['count', 'radius', 'duration'], charge_shot: ['charge', 'width', 'length'],
  air_launch: ['radius', 'height'], ground_spike: ['count', 'length'], mark: ['duration', 'detonate'], drain: ['radius', 'duration', 'lifesteal'],
  taunt: ['radius', 'duration'], reflect: ['duration', 'frac'], revive: ['hp'], whirl: ['radius', 'duration', 'move'], shockwave: ['length', 'width', 'speed'],
  portal: ['dist', 'count'], time_rewind: ['seconds'], fly_dive: ['height', 'radius'], beam_sweep: ['length', 'width', 'arc', 'duration'] };
const SKILL_ANIMS = new Set(['cast', 'leap', 'dash', 'spin', 'slam', 'charge', 'shoot', 'beam', 'summon', 'roar']);
const HIT_ANIMS = new Set(['punch', 'kick', 'slash', 'thrust', 'smash', 'shoot', 'cast', 'spin']);
const STYLES = new Set(['brawler', 'swords', 'gunner', 'mage', 'acrobat', 'heavy', 'flyer']);
const FX = new Set(['lightning', 'fire', 'ice', 'energy', 'shadow', 'cosmic', 'nature', 'tech', 'water', 'sound', 'light', 'void', 'time', 'crystal', 'rope', 'chaos', 'physical']);
const SFX = new Set(['hit', 'hit_heavy', 'slash', 'punch', 'kick', 'shoot', 'laser', 'explosion', 'thunder', 'fire', 'ice', 'rope', 'energy', 'dash', 'jump', 'land',
  'whoosh', 'heal', 'shield', 'charge', 'ult', 'roar', 'magic', 'void', 'water', 'sonic', 'crystal', 'metal']);
const ELEMENTS = new Set(['fire', 'ice', 'lightning', 'water', 'nature', 'void', 'light', 'shadow', 'cosmic', 'tech', 'sound', 'time', 'crystal', 'physical', 'chaos', 'poison']);
const STATUSES = new Set(['burn', 'chill', 'freeze', 'shock', 'wet', 'poison', 'bleed', 'mark', 'weaken', 'armorbreak', 'slow', 'stun', 'knockup', 'silence']);
const BODIES = new Set(['slim', 'athletic', 'heavy', 'brute', 'giant', 'cosmic', 'beast', 'robot']);
const TRAIT_IDS = ['can_emici', 'kritik_zincir', 'kombo_patlamasi', 'kacis_yenileme', 'kacis_kalkani', 'olumden_cagri', 'yanik_yigini', 'buz_kirici', 'ofke_modu', 'diken_zirh',
  'infaz', 'sogutma_iadesi', 'takim_sifasi', 'yorunge_bicaklari', 'cift_ziplama_sok', 'gok_gurultusu', 'golge_adim', 'isik_kalkani', 'zaman_yankisi', 'kristal_buyume',
  'zehirli_darbe', 'kanama', 'sersemletici_son', 'hizlanan_kombo', 'enerji_birikimi', 'yikici_agir', 'savunma_durusu', 'mukemmel_savusturma', 'karsi_saldiri',
  'hayalet_klon', 'girdap_cekim', 'elektrik_alani', 'ates_izi', 'buz_izi', 'yildiz_tozu', 'bosluk_yarasi', 'kutsal_isik', 'ruh_emme', 'demir_irade', 'son_nefes',
  'avci_isareti', 'cifte_vurus', 'yankili_yetenek', 'mermi_yagmuru', 'drone_destek', 'taret_kurucu', 'sifaci_ruh', 'kalkan_paylasimi', 'hiz_rüzgari',
  'yercekimi_ezme', 'portal_kacis', 'ikinci_sans', 'ofkeli_ulti', 'sessizlestirici', 'mana_seli', 'cikis_saldirisi', 'giris_patlamasi', 'sert_deri', 'geri_tepme', 'kaos_zarı'];
const TIERS = ['gelismis', 'efsanevi', 'kozmik', 'alt_evren', 'gelecek', 'gecmis', 'etkinlik', 'animasyonlu', 'gizli'];
const HEX = /^#[0-9a-f]{6}$/i;
const COLOR_EXPR = /^(#[0-9a-f]{6}|hue:[+-]\d+(\.\d+)?|light:[+-]\d+(\.\d+)?|swap:(primary|secondary|accent|glow|skin|hair))$/i;
const PART_COLOR = /^(primary|secondary|accent|glow|skin|hair|#[0-9a-f]{6})$/i;
const BANNED = /(?<!\p{L})(marvel|avengers?|thor|odin|zeus|apollo|athena|loki|hera|ra|horus|tengri|ülgen|ulgen|umay|erlik|kayra|jesus|allah|buddha|krishna|shiva|superman|batman|thanos|asgard|olympus|olimpos)(?!\p{L})/iu;

const range = (v) => (Array.isArray(v) ? v : [v, v]);
const unique = (arr) => new Set(arr).size === arr.length;

test('identity and basic fields', () => {
  assert.equal(C.id, 'tanrisal');
  assert.equal(C.name, 'Tanrısal');
  assert.match(C.color, HEX);
  assert.ok(typeof C.emblem === 'string' && /^M[\d.\sLMZaz-]+$/.test(C.emblem));
  assert.ok(['fiziksel', 'enerji', 'mix'].includes(C.attackType));
  for (const r of ['savasci', 'nisanci', 'tank', 'buyucu', 'destek']) assert.ok(C.roles[r] > 0, r);
  for (const k of ['hp', 'atk', 'def', 'crit', 'spd']) { const [a, b] = C.stats[k]; assert.ok(a > 0 && b >= a, k); }
  assert.ok(C.elements.length >= 3 && C.elements.every((e) => ELEMENTS.has(e)));
});

test('names: counts, uniqueness, originality', () => {
  const { first, last, epithets } = C.names;
  assert.ok(first.length >= 80 && last.length >= 60 && epithets.length >= 50);
  assert.ok(unique(first) && unique(last) && unique(epithets));
  assert.ok(first.length * last.length >= 600);
  for (const n of [...first, ...last, ...epithets]) assert.ok(!BANNED.test(n), 'banned name ' + n);
});

test('palettes, bodies, parts, anims', () => {
  assert.ok(C.palettes.length >= 30);
  for (const p of C.palettes) for (const k of ['primary', 'secondary', 'accent', 'glow', 'skin', 'hair']) assert.match(p[k], HEX);
  assert.ok(C.bodies.length >= 3);
  for (const b of C.bodies) { assert.ok(BODIES.has(b.body)); assert.ok(b.height[0] >= 1.6 && b.height[1] <= 3.2 && b.w > 0); }
  for (const slot of ['head', 'torso', 'arms', 'legs', 'weapons', 'fx']) {
    assert.ok(C.parts[slot].length >= 3, slot);
    for (const t of C.parts[slot]) assert.ok(PARTS.has(t), 'unknown part ' + t);
  }
  assert.ok(C.parts.hair.every((h) => HAIR.has(h)));
  assert.ok(C.anims.length >= 3 && C.anims.every((a) => STYLES.has(a)));
});

function checkHit(h, where) {
  assert.ok(h.dmg >= 0.8 && h.dmg <= 2.2, where + ' dmg');
  assert.ok(h.range >= 1.6 && h.range <= 12, where + ' range');
  assert.ok(h.arc > 0 && h.arc <= 360, where + ' arc');
  assert.ok(HIT_ANIMS.has(h.anim), where + ' anim');
  if (h.fx) assert.ok(FX.has(h.fx), where + ' fx');
  if (h.sfx) assert.ok(SFX.has(h.sfx), where + ' sfx');
  if (h.proj) { assert.ok(['bolt', 'orb', 'arrow', 'bullet', 'blade', 'rope'].includes(h.proj.kind)); assert.match(h.proj.color, HEX); assert.ok(h.range >= 6); }
}

test('combos, heavies, airs', () => {
  assert.ok(C.combos.length >= 10 && C.heavies.length >= 6 && C.airs.length >= 4);
  C.combos.forEach((c, i) => {
    assert.ok(c.length >= 3 && c.length <= 5, 'combo len ' + i);
    c.forEach((h, j) => checkHit(h, `combo${i}.${j}`));
    const last = c[c.length - 1].dmg;
    assert.ok(c.slice(0, -1).every((h) => h.dmg < last), 'last hit strongest ' + i);
  });
  C.heavies.forEach((h, i) => { checkHit(h, 'heavy' + i); assert.ok(h.dmg >= 1.8); });
  C.airs.forEach((h, i) => checkHit(h, 'air' + i));
});

function checkSkill(s, ult) {
  const w = s.id;
  assert.match(s.id, /^tn_[a-z0-9_]+$/);
  assert.ok(Array.isArray(s.names) && s.names.length >= 3 && unique(s.names), w + ' names');
  assert.ok(typeof s.desc === 'string' && s.desc.length > 20, w + ' desc');
  assert.ok(SKILL_TYPES.has(s.type), w + ' type ' + s.type);
  assert.ok(SKILL_ANIMS.has(s.anim), w + ' anim');
  assert.ok(s.fx === '{element}' || FX.has(s.fx), w + ' fx');
  assert.ok(SFX.has(s.sfx), w + ' sfx');
  if (s.color) assert.ok(s.color === '{element}' || HEX.test(s.color), w + ' color');
  if (s.element) assert.ok(s.element === '{hero}' || ELEMENTS.has(s.element), w + ' element');
  if (s.status) { assert.ok(STATUSES.has(s.status.id)); assert.ok(s.status.chance > 0 && s.status.chance <= 1 && s.status.time > 0); }
  const [c0, c1] = range(s.cd); const [p0, p1] = range(s.power);
  assert.ok(c0 <= c1 && p0 <= p1, w + ' ranges ordered');
  if (ult) { assert.ok(c0 >= 18 && c1 <= 30, w + ' ult cd'); assert.ok(p0 >= 1.5 && p1 <= 9, w + ' ult power'); }
  else { assert.ok(c0 >= 5 && c1 <= 12, w + ' cd'); assert.ok(p0 >= 1.5 && p1 <= 5, w + ' power'); }
  for (const k of REQ[s.type]) assert.ok(k in s.params, `${w} missing param ${k}`);
  for (const [k, v] of Object.entries(s.params)) {
    if (Array.isArray(v)) { assert.equal(v.length, 2, w + ' ' + k); assert.ok(v[0] <= v[1] && v.every(Number.isFinite), w + ' ' + k); }
  }
  if (s.type === 'summon') assert.ok(['wolf', 'turret', 'drone', 'clone', 'crystal'].includes(s.params.unit.kind));
  if (s.type === 'buff') assert.ok(['atk', 'def', 'spd', 'crit', 'dmgTaken', 'shield'].includes(s.params.stat));
  if (s.type === 'teleport' && s.params.then) assert.ok(SKILL_TYPES.has(s.params.then.type));
}

test('skills and ults', () => {
  assert.ok(C.skills.length >= 40 && C.ults.length >= 16);
  const ids = [...C.skills, ...C.ults].map((s) => s.id);
  assert.ok(unique(ids), 'unique skill ids');
  C.skills.forEach((s) => checkSkill(s, false));
  C.ults.forEach((s) => checkSkill(s, true));
  // variety: many distinct types, v2 types well represented
  const types = new Set(C.skills.map((s) => s.type));
  assert.ok(types.size >= 28, 'skill type variety ' + types.size);
  assert.ok(C.ults.some((s) => s.type === 'revive'), 'class has a revive ult');
  assert.ok(new Set(C.ults.map((s) => s.type)).size >= 14);
});

test('traits and passives', () => {
  assert.ok(C.traits.length >= 12 && unique(C.traits));
  for (const t of C.traits) assert.ok(TRAIT_IDS.includes(t), 'trait ' + t);
  assert.ok(C.passives.length >= 15);
  for (const p of C.passives) {
    assert.ok(p.name && p.desc && Object.keys(p.stat).length);
    for (const [k, v] of Object.entries(p.stat)) assert.ok(['atk', 'def', 'hp', 'crit', 'spd'].includes(k) && Number.isFinite(v));
  }
  assert.ok(unique(C.passives.map((p) => p.name)));
});

test('sfx and voice profiles', () => {
  assert.ok(C.sfx.timbres.length >= 3);
  assert.ok(C.sfx.pitch[0] > 0 && C.sfx.pitch[0] <= C.sfx.pitch[1]);
  assert.ok(C.voice.pitch[0] > 0 && C.voice.pitch[1] <= 2 && C.voice.rate[0] > 0 && C.voice.rate[1] <= 2);
});

test('costume themes: 9 tiers x >=8, valid shapes', () => {
  for (const tier of TIERS) {
    const list = C.costumeThemes[tier];
    assert.ok(Array.isArray(list) && list.length >= 8, tier);
    for (const th of list) {
      const w = tier + ':' + th.names[0];
      assert.ok(th.names.length >= 2 && th.desc, w);
      assert.ok(th.bonus && typeof th.bonus === 'object', w);
      const m = th.model;
      assert.ok(m.addParts?.length || m.body || m.heightMul || m.removeParts?.length, w + ' must change shape');
      if (m.body) assert.ok(BODIES.has(m.body), w);
      if (m.heightMul) assert.ok(m.heightMul > 0.8 && m.heightMul < 1.4, w);
      if (m.hair) assert.ok(HAIR.has(m.hair), w);
      for (const p of m.addParts || []) { assert.ok(PARTS.has(p.type), w + ' part ' + p.type); if (p.color) assert.match(p.color, PART_COLOR, w); }
      for (const t of m.removeParts || []) assert.ok(PARTS.has(t), w + ' remove ' + t);
      for (const v of Object.values(m.colors || {})) assert.match(v, COLOR_EXPR, w + ' color ' + v);
      if (th.fxColor) assert.match(th.fxColor, COLOR_EXPR, w);
      if (th.anim) assert.ok(STYLES.has(th.anim), w);
      if (tier === 'animasyonlu') assert.ok(m.addParts.some((p) => ANIMATED_FX.has(p.type)), w + ' needs animated fx');
    }
    const all = list.flatMap((t) => t.names);
    assert.ok(unique(all), tier + ' unique theme names');
  }
});

test('bios and lines', () => {
  assert.ok(C.bios.length >= 30 && unique(C.bios));
  for (const b of C.bios) { assert.ok(b.includes('{name}') && b.includes('{epithet}'), b); assert.ok(!BANNED.test(b)); }
  const L = C.lines;
  assert.ok(L.intro.length >= 12 && L.ult.length >= 12 && L.victory.length >= 12 && L.hurt.length >= 8);
  for (const k of ['intro', 'ult', 'victory', 'hurt']) assert.ok(unique(L[k]), k);
});

test('enough distinct kits for ~167 heroes', () => {
  const n = C.combos.length * C.ults.length * C.traits.length * C.anims.length * C.elements.length;
  assert.ok(n > 167 * 50, 'signature space ' + n);
});
