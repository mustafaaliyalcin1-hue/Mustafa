// node --test test/class-buyucu.test.mjs — validates the Büyücü ClassTemplate against CONTRACT_V2.md §1-§5.
import test from 'node:test';
import assert from 'node:assert/strict';
import T from '../src/gen/classes/buyucu.js';

const PART_TYPES = new Set([
  // v1
  'helmet_full', 'helmet_visor', 'helmet_wolf', 'helmet_samurai', 'mask_eye', 'mask_full', 'mask_grin', 'hood', 'crown', 'horns', 'halo',
  'clock_halo', 'antenna', 'fox_ears', 'hair_long', 'hair_spiky', 'hair_bun', 'beard', 'goggles', 'flame_head', 'crystal_head',
  'chest_plate', 'chest_gem', 'shoulder_pads', 'shoulder_spikes', 'shoulder_rockets', 'cape', 'cape_holo', 'wing_cape', 'scarf', 'belt',
  'backpack', 'jetpack', 'wings_mech', 'wings_feather', 'wings_energy', 'tail', 'fur_collar', 'spine_crystals', 'lab_coat', 'robe', 'samurai_armor',
  'plates_orbit', 'nebula_body', 'gauntlets', 'boxing_gloves', 'bracers', 'arm_cannon', 'rope_launchers', 'boots_armored', 'jet_boots', 'greaves',
  'knee_spikes', 'hoverboard', 'sword', 'katana', 'greatsword', 'void_sword', 'axe', 'glaive', 'spear', 'banner_spear', 'staff', 'time_staff',
  'bow', 'pistol', 'rifle', 'daggers', 'whip', 'chain', 'yoyo', 'disc_shield', 'orb', 'book', 'scythe', 'batons',
  'eyes_glow', 'glow_lines', 'aura', 'runes_orbit', 'orbit_orbs', 'electric_arcs', 'crystal_shards', 'lava_cracks', 'water_body', 'light_prism', 'stars_sparkle',
  // v2
  'helmet_knight', 'helmet_bug', 'helmet_tech_full', 'mask_oni', 'mask_plague', 'mask_crystal', 'visor_band', 'crown_spikes',
  'crown_halo_double', 'horns_ram', 'horns_long', 'ears_elf', 'third_eye', 'head_fins', 'tentacle_crown', 'skull_helm', 'hat_wizard', 'hood_tech',
  'armor_heavy', 'armor_light', 'chest_runes', 'chest_core_tri', 'shoulder_wings', 'shoulder_crystal', 'cape_tattered', 'cape_long', 'cloak_feather', 'sash',
  'harness', 'quiver', 'sheath_back', 'wings_bat', 'wings_crystal', 'wings_butterfly', 'wings_mech2', 'tail_scorpion', 'tail_crystal', 'back_ring',
  'back_portal', 'spikes_back', 'tabard', 'scarf_long', 'tubes_back', 'claws_energy', 'arm_shield', 'arm_drill', 'gauntlet_big', 'bracers_rune',
  'leg_armor', 'boots_wing', 'boots_spike', 'roller_boots', 'tentacle_arms', 'hammer', 'mace', 'halberd', 'trident', 'chakram', 'twin_blades',
  'energy_bow', 'sniper', 'gatling', 'cannon_shoulder', 'wand', 'tome_floating', 'lantern', 'fan_blades', 'scythe_double', 'gun_blade',
  'shield_tower', 'shield_energy', 'fx_fire_aura', 'fx_ice_aura', 'fx_void_aura', 'fx_light_rays', 'fx_leaves', 'fx_bubbles', 'fx_glitch',
  'fx_sparks', 'fx_smoke_trail', 'fx_rings', 'fx_petals', 'fx_code_rain', 'fx_ember_float', 'fx_star_crown',
]);
const ANIMATED_FX = new Set(['runes_orbit', 'orbit_orbs', 'electric_arcs', 'crystal_shards', 'stars_sparkle', 'plates_orbit', 'aura', 'lava_cracks',
  'light_prism', 'nebula_body', ...[...PART_TYPES].filter((p) => p.startsWith('fx_'))]);
const HAIR = new Set(['short', 'long', 'ponytail', 'spiky', 'braid', 'mane', 'tendrils', 'bun', 'mohawk', 'afro', 'bald']);
const BODIES = new Set(['slim', 'athletic', 'heavy', 'brute', 'giant', 'cosmic', 'beast', 'robot']);
const HERO_ANIMS = new Set(['brawler', 'swords', 'gunner', 'mage', 'acrobat', 'heavy', 'flyer']);
const HIT_ANIMS = new Set(['punch', 'kick', 'slash', 'thrust', 'smash', 'shoot', 'cast', 'spin']);
const SKILL_ANIMS = new Set(['cast', 'leap', 'dash', 'spin', 'slam', 'charge', 'shoot', 'beam', 'summon', 'roar']);
const PROJ_KINDS = new Set(['bolt', 'orb', 'arrow', 'bullet', 'blade', 'rope']);
const FX = new Set(['lightning', 'fire', 'ice', 'energy', 'shadow', 'cosmic', 'nature', 'tech', 'water', 'sound', 'light', 'void', 'time',
  'crystal', 'rope', 'chaos', 'physical', '{element}']);
const SFX = new Set(['hit', 'hit_heavy', 'slash', 'punch', 'kick', 'shoot', 'laser', 'explosion', 'thunder', 'fire', 'ice', 'rope', 'energy',
  'dash', 'jump', 'land', 'whoosh', 'heal', 'shield', 'charge', 'ult', 'roar', 'magic', 'void', 'water', 'sonic', 'crystal', 'metal']);
const ELEMENTS = new Set(['fire', 'ice', 'lightning', 'water', 'nature', 'void', 'light', 'shadow', 'cosmic', 'tech', 'sound', 'time',
  'crystal', 'physical', 'chaos', 'poison']);
const STATUSES = new Set(['burn', 'chill', 'freeze', 'shock', 'wet', 'poison', 'bleed', 'mark', 'weaken', 'armorbreak', 'slow', 'stun', 'knockup', 'silence']);
const SKILL_TYPES = new Set(['dash', 'leap', 'aoe', 'cone', 'projectile', 'beam', 'storm', 'pull', 'vortex', 'zone', 'summon', 'buff', 'heal',
  'shield', 'teleport', 'timestop', 'transform', 'barrage',
  'chain', 'ricochet', 'clone', 'blink_strike', 'wall', 'mine', 'rain', 'orbit', 'charge_shot', 'air_launch', 'ground_spike', 'mark', 'drain',
  'taunt', 'reflect', 'revive', 'whirl', 'shockwave', 'portal', 'time_rewind', 'fly_dive', 'beam_sweep']);
const V2_TYPES = ['chain', 'ricochet', 'clone', 'blink_strike', 'wall', 'mine', 'rain', 'orbit', 'charge_shot', 'air_launch', 'ground_spike',
  'mark', 'drain', 'taunt', 'reflect', 'revive', 'whirl', 'shockwave', 'portal', 'time_rewind', 'fly_dive', 'beam_sweep'];
// required params per SkillType (v1 + v2 contract)
const REQ = {
  dash: ['dist', 'width'], leap: ['dist', 'radius'], aoe: ['radius'], cone: ['range', 'arc'], projectile: ['count', 'spread', 'speed', 'kind'],
  beam: ['length', 'width', 'duration', 'ticks'], storm: ['radius', 'strikes', 'interval'], pull: ['range', 'radius'],
  vortex: ['radius', 'duration', 'pull'], zone: ['radius', 'duration', 'ticks'], summon: ['count', 'duration', 'unit'],
  buff: ['stat', 'value', 'duration'], heal: ['amount'], shield: ['amount', 'duration'], teleport: ['dist'], timestop: ['radius', 'duration'],
  transform: ['duration', 'atk', 'def', 'scale'], barrage: ['count', 'radius', 'interval'],
  chain: ['jumps', 'range', 'decay'], ricochet: ['bounces', 'speed'], clone: ['count', 'duration'], blink_strike: ['hits', 'range'],
  wall: ['length', 'duration'], mine: ['count', 'radius', 'arm'], rain: ['radius', 'count', 'duration'], orbit: ['count', 'radius', 'duration'],
  charge_shot: ['charge', 'width', 'length'], air_launch: ['radius', 'height'], ground_spike: ['count', 'length'], mark: ['duration', 'detonate'],
  drain: ['radius', 'duration', 'lifesteal'], taunt: ['radius', 'duration'], reflect: ['duration', 'frac'], revive: ['hp'],
  whirl: ['radius', 'duration', 'move'], shockwave: ['length', 'width', 'speed'], portal: ['dist', 'count'], time_rewind: ['seconds'],
  fly_dive: ['height', 'radius'], beam_sweep: ['length', 'width', 'arc', 'duration'],
};
const TRAIT_IDS = new Set(('can_emici kritik_zincir kombo_patlamasi kacis_yenileme kacis_kalkani olumden_cagri yanik_yigini buz_kirici ofke_modu ' +
  'diken_zirh infaz sogutma_iadesi takim_sifasi yorunge_bicaklari cift_ziplama_sok gok_gurultusu golge_adim isik_kalkani zaman_yankisi ' +
  'kristal_buyume zehirli_darbe kanama sersemletici_son hizlanan_kombo enerji_birikimi yikici_agir savunma_durusu mukemmel_savusturma ' +
  'karsi_saldiri hayalet_klon girdap_cekim elektrik_alani ates_izi buz_izi yildiz_tozu bosluk_yarasi kutsal_isik ruh_emme demir_irade ' +
  'son_nefes avci_isareti cifte_vurus yankili_yetenek mermi_yagmuru drone_destek taret_kurucu sifaci_ruh kalkan_paylasimi hiz_rüzgari ' +
  'yercekimi_ezme portal_kacis ikinci_sans ofkeli_ulti sessizlestirici mana_seli cikis_saldirisi giris_patlamasi sert_deri geri_tepme kaos_zarı').split(' '));
const TIERS = ['gelismis', 'efsanevi', 'kozmik', 'alt_evren', 'gelecek', 'gecmis', 'etkinlik', 'animasyonlu', 'gizli'];
const HEX = /^#[0-9a-f]{6}$/i;
const COLOR_OP = /^(#[0-9a-f]{6}|hue:[+-]\d+|light:[+-]\d*\.?\d+|swap:(primary|secondary|accent|glow|skin|hair))$/i;
const PART_COLOR = /^(primary|secondary|accent|glow|skin|hair|#[0-9a-f]{6})$/i;

const isRange = (r) => Array.isArray(r) && r.length === 2 && r.every(Number.isFinite) && r[0] <= r[1];
const nonEmptyStrs = (a, n) => Array.isArray(a) && a.length >= n && a.every((s) => typeof s === 'string' && s.trim().length > 0);

function checkHit(h, where) {
  assert.ok(h && typeof h === 'object', where);
  assert.ok(h.dmg >= 0.8 && h.dmg <= 3.2, `${where} dmg ${h.dmg}`);
  assert.ok(h.range >= 1.6 && h.range <= 12, `${where} range ${h.range}`);
  assert.ok(h.arc > 0 && h.arc <= 360, `${where} arc`);
  assert.ok(HIT_ANIMS.has(h.anim), `${where} anim ${h.anim}`);
  if (h.fx !== undefined) assert.ok(FX.has(h.fx), `${where} fx ${h.fx}`);
  if (h.sfx !== undefined) assert.ok(SFX.has(h.sfx), `${where} sfx ${h.sfx}`);
  if (h.knock !== undefined) assert.ok(h.knock >= 0 && h.knock <= 8, `${where} knock`);
  if (h.proj) {
    assert.ok(PROJ_KINDS.has(h.proj.kind), `${where} proj kind`);
    assert.ok(h.proj.speed > 0 && h.proj.size > 0, `${where} proj speed/size`);
  }
}
function checkPart(p, where) {
  assert.ok(PART_TYPES.has(p.type), `${where} part type ${p.type}`);
  if (p.color !== undefined) assert.match(p.color, PART_COLOR, `${where} part color`);
  if (p.side !== undefined) assert.ok(['L', 'R', 'both'].includes(p.side), `${where} side`);
  if (p.size !== undefined) assert.ok(p.size >= 0.5 && p.size <= 2, `${where} size`);
}

test('basic fields', () => {
  assert.equal(T.id, 'buyucu');
  assert.equal(T.name, 'Büyücü');
  assert.ok(T.desc.length > 20);
  assert.match(T.color, HEX);
  assert.match(T.emblem, /^M[\d\s.,MLHVCSQTAZmlhvcsqtaz+-]+$/);
  assert.ok(['fiziksel', 'enerji', 'mix'].includes(T.attackType));
  for (const r of ['savasci', 'nisanci', 'tank', 'buyucu', 'destek']) assert.ok(T.roles[r] >= 0, r);
  assert.ok(T.roles.buyucu > T.roles.savasci, 'mostly buyucu role');
  for (const k of ['hp', 'atk', 'def', 'crit', 'spd']) assert.ok(isRange(T.stats[k]), k);
  assert.ok(T.stats.hp[0] >= 600 && T.stats.hp[1] <= 1800);
  assert.ok(T.stats.spd[0] >= 5 && T.stats.spd[1] <= 8);
  assert.ok(T.elements.length >= 3 && T.elements.every((e) => ELEMENTS.has(e)));
  assert.ok(isRange(T.sfx.pitch) && T.sfx.timbres.length >= 1);
  assert.ok(isRange(T.voice.pitch) && isRange(T.voice.rate));
});

test('names, palettes, bodies, parts, anims', () => {
  const { first, last, epithets } = T.names;
  assert.ok(new Set(first).size >= 80 && new Set(first).size === first.length, 'first ≥80 unique');
  assert.ok(new Set(last).size >= 60 && new Set(last).size === last.length, 'last ≥60 unique');
  assert.ok(new Set(epithets).size >= 50 && new Set(epithets).size === epithets.length, 'epithets ≥50 unique');
  assert.ok(first.length * last.length >= 600);
  assert.ok(T.palettes.length >= 30);
  for (const p of T.palettes) for (const k of ['primary', 'secondary', 'accent', 'glow', 'skin', 'hair']) assert.match(p[k], HEX, k);
  assert.ok(T.bodies.length >= 1);
  for (const b of T.bodies) { assert.ok(BODIES.has(b.body)); assert.ok(isRange(b.height) && b.height[0] >= 1.6 && b.height[1] <= 3.2); assert.ok(b.w > 0); }
  for (const slot of ['head', 'torso', 'arms', 'legs', 'weapons', 'fx']) {
    assert.ok(T.parts[slot].length >= 2, slot);
    for (const t of T.parts[slot]) assert.ok(PART_TYPES.has(t), `${slot}: ${t}`);
  }
  assert.ok(T.parts.hair.length >= 4 && T.parts.hair.every((h) => HAIR.has(h)));
  assert.ok(T.anims.length >= 1 && T.anims.every((a) => HERO_ANIMS.has(a)));
});

test('combos, heavies, airs', () => {
  assert.ok(T.combos.length >= 10);
  T.combos.forEach((c, i) => {
    assert.ok(c.length >= 3 && c.length <= 5, `combo ${i} length`);
    c.forEach((h, j) => checkHit(h, `combo ${i}.${j}`));
    const last = c[c.length - 1].dmg;
    assert.ok(c.slice(0, -1).every((h) => h.dmg < last), `combo ${i} last hit strongest`);
  });
  assert.ok(T.heavies.length >= 6); T.heavies.forEach((h, i) => checkHit(h, `heavy ${i}`));
  assert.ok(T.airs.length >= 4); T.airs.forEach((h, i) => checkHit(h, `air ${i}`));
});

function checkSkill(s, ult) {
  const w = s.id;
  assert.match(s.id, /^by_[a-z0-9_]+$/, `${w} id`);
  assert.ok(nonEmptyStrs(s.names, 3), `${w} names`);
  assert.equal(new Set(s.names).size, s.names.length, `${w} names unique`);
  assert.ok(typeof s.desc === 'string' && s.desc.length >= 20, `${w} desc`);
  assert.ok(SKILL_TYPES.has(s.type), `${w} type ${s.type}`);
  assert.ok(isRange(s.cd), `${w} cd`);
  assert.ok(isRange(s.power), `${w} power`);
  if (ult) {
    assert.ok(s.cd[0] >= 18 && s.cd[1] <= 30, `${w} ult cd`);
    assert.ok(s.power[0] >= 6 && s.power[1] <= 9.5, `${w} ult power`);
    assert.ok(/ULTİ/.test(s.desc), `${w} ult desc`);
  } else {
    assert.ok(s.cd[0] >= 5 && s.cd[1] <= 16, `${w} cd range`);
    assert.ok(s.power[0] >= 1.5 && s.power[1] <= 5, `${w} power range`);
    assert.ok(!s.ult, `${w} not ult`);
  }
  assert.ok(SKILL_ANIMS.has(s.anim), `${w} anim ${s.anim}`);
  assert.ok(FX.has(s.fx), `${w} fx`);
  assert.ok(SFX.has(s.sfx), `${w} sfx`);
  if (s.color !== undefined) assert.ok(s.color === '{element}' || HEX.test(s.color), `${w} color`);
  if (s.element !== undefined) assert.ok(s.element === '{hero}' || ELEMENTS.has(s.element), `${w} element`);
  if (s.status) {
    assert.ok(STATUSES.has(s.status.id), `${w} status id`);
    assert.ok(s.status.chance > 0 && s.status.chance <= 1 && s.status.time > 0, `${w} status values`);
  }
  for (const k of REQ[s.type]) assert.ok(k in s.params, `${w} missing param ${k}`);
  for (const [k, v] of Object.entries(s.params)) {
    if (Array.isArray(v)) assert.ok(isRange(v) && v[0] > 0, `${w} param ${k} range`);
    else if (typeof v === 'number') assert.ok(Number.isFinite(v) && v > 0, `${w} param ${k}`);
  }
  if (s.type === 'summon') assert.ok(['wolf', 'turret', 'drone', 'clone', 'crystal'].includes(s.params.unit.kind), `${w} summon kind`);
  if (s.type === 'teleport' && s.params.then) assert.ok(SKILL_TYPES.has(s.params.then.type), `${w} then`);
  if (s.type === 'projectile') assert.ok(PROJ_KINDS.has(s.params.kind));
  if (s.type === 'buff') assert.ok(['atk', 'def', 'spd', 'crit', 'dmgTaken', 'shield'].includes(s.params.stat));
}

test('skills and ults: counts, enums, ranges, unique by_ ids, variety', () => {
  assert.ok(T.skills.length >= 40, `skills ${T.skills.length}`);
  assert.ok(T.ults.length >= 16, `ults ${T.ults.length}`);
  T.skills.forEach((s) => checkSkill(s, false));
  T.ults.forEach((s) => checkSkill(s, true));
  const ids = [...T.skills, ...T.ults].map((s) => s.id);
  assert.equal(new Set(ids).size, ids.length, 'unique skill ids');
  const allNames = [...T.skills, ...T.ults].flatMap((s) => s.names);
  assert.equal(new Set(allNames).size, allNames.length, 'skill names unique within class');
  const types = new Set(T.skills.map((s) => s.type));
  assert.ok(types.size >= 30, `skill type variety ${types.size}`);
  const v2Used = V2_TYPES.filter((t) => types.has(t) || T.ults.some((u) => u.type === t));
  assert.ok(v2Used.length >= 20, `v2 types used ${v2Used.length}`);
  assert.ok(new Set(T.ults.map((s) => s.type)).size >= 14, 'ult type variety');
  // mage identity: runes (mine), orbits, zones, curses (mark/drain), illusions (clone), summons, teleport
  for (const t of ['mine', 'orbit', 'zone', 'mark', 'drain', 'clone', 'summon', 'teleport', 'portal']) assert.ok(types.has(t), `has ${t}`);
});

test('traits, passives, bios, lines', () => {
  assert.ok(T.traits.length >= 12 && new Set(T.traits).size === T.traits.length);
  for (const t of T.traits) assert.ok(TRAIT_IDS.has(t), `trait ${t}`);
  assert.ok(T.passives.length >= 15);
  for (const p of T.passives) {
    assert.ok(p.name && p.desc.length > 10);
    const ks = Object.keys(p.stat);
    assert.ok(ks.length >= 1 && ks.every((k) => ['atk', 'crit', 'def', 'hp', 'spd'].includes(k)));
    assert.ok(Object.values(p.stat).every((v) => v > 0 && v <= 12));
  }
  assert.equal(new Set(T.passives.map((p) => p.name)).size, T.passives.length, 'passive names unique');
  assert.ok(T.bios.length >= 30 && T.bios.every((b) => b.includes('{name}') && b.includes('{epithet}')));
  assert.ok(nonEmptyStrs(T.lines.intro, 12) && nonEmptyStrs(T.lines.ult, 12) && nonEmptyStrs(T.lines.victory, 12) && nonEmptyStrs(T.lines.hurt, 8));
});

test('costume themes: 9 tiers × ≥8, valid models, shape changes, animated fx', () => {
  const seen = new Set();
  for (const tier of TIERS) {
    const list = T.costumeThemes[tier];
    assert.ok(Array.isArray(list) && list.length >= 8, `${tier} ≥8`);
    for (const th of list) {
      const w = `${tier}/${th.names?.[0]}`;
      assert.ok(nonEmptyStrs(th.names, 2), `${w} names`);
      for (const n of th.names) { assert.ok(!seen.has(n), `${w} dup name ${n}`); seen.add(n); }
      assert.ok(th.desc.length > 10, `${w} desc`);
      const m = th.model;
      assert.ok(m && (m.addParts?.length || m.body || m.removeParts?.length || m.hair), `${w} changes shape`);
      if (m.body) assert.ok(BODIES.has(m.body));
      if (m.heightMul) assert.ok(m.heightMul >= 0.8 && m.heightMul <= 1.3);
      if (m.hair) assert.ok(HAIR.has(m.hair), `${w} hair`);
      (m.addParts || []).forEach((p) => checkPart(p, w));
      (m.removeParts || []).forEach((t) => assert.ok(PART_TYPES.has(t), `${w} remove ${t}`));
      for (const [k, v] of Object.entries(m.colors || {})) {
        assert.ok(['primary', 'secondary', 'accent', 'glow', 'skin', 'hair'].includes(k));
        assert.match(v, COLOR_OP, `${w} color ${k}`);
      }
      if (th.fxColor) assert.match(th.fxColor, COLOR_OP, `${w} fxColor`);
      if (th.anim) assert.ok(HERO_ANIMS.has(th.anim));
      assert.ok(th.bonus && typeof th.bonus === 'object');
      for (const [k, v] of Object.entries(th.bonus)) assert.ok(['atk', 'crit', 'def', 'hp', 'spd'].includes(k) && v > 0 && v <= 5, `${w} bonus`);
      if (tier === 'animasyonlu') assert.ok((m.addParts || []).some((p) => ANIMATED_FX.has(p.type)), `${w} needs animated fx part`);
    }
  }
});

test('kit space is large enough for ~167 distinct heroes', () => {
  // combos × C(skills,3) × ults × traits × anims × elements
  const c3 = (n) => (n * (n - 1) * (n - 2)) / 6;
  const space = T.combos.length * c3(T.skills.length) * T.ults.length * T.traits.length * new Set(T.anims).size * T.elements.length;
  assert.ok(space > 167 * 1000, String(space));
  // template is plain JSON-able data (no functions) so the generator can clone it safely
  assert.doesNotThrow(() => JSON.parse(JSON.stringify(T)));
});
