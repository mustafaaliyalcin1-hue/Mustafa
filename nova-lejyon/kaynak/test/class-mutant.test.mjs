// node --test test/class-mutant.test.mjs — ClassTemplate "mutant" doğrulaması (CONTRACT_V2.md §1)
import test from 'node:test';
import assert from 'node:assert/strict';
import T from '../src/gen/classes/mutant.js';

const PARTS_V1 = ['helmet_full', 'helmet_visor', 'helmet_wolf', 'helmet_samurai', 'mask_eye', 'mask_full', 'mask_grin', 'hood', 'crown', 'horns', 'halo',
  'clock_halo', 'antenna', 'fox_ears', 'hair_long', 'hair_spiky', 'hair_bun', 'beard', 'goggles', 'flame_head', 'crystal_head',
  'chest_plate', 'chest_gem', 'shoulder_pads', 'shoulder_spikes', 'shoulder_rockets', 'cape', 'cape_holo', 'wing_cape', 'scarf', 'belt',
  'backpack', 'jetpack', 'wings_mech', 'wings_feather', 'wings_energy', 'tail', 'fur_collar', 'spine_crystals', 'lab_coat', 'robe', 'samurai_armor',
  'plates_orbit', 'nebula_body', 'gauntlets', 'boxing_gloves', 'bracers', 'arm_cannon', 'rope_launchers', 'boots_armored', 'jet_boots', 'greaves',
  'knee_spikes', 'hoverboard', 'sword', 'katana', 'greatsword', 'void_sword', 'axe', 'glaive', 'spear', 'banner_spear', 'staff', 'time_staff',
  'bow', 'pistol', 'rifle', 'daggers', 'whip', 'chain', 'yoyo', 'disc_shield', 'orb', 'book', 'scythe', 'batons',
  'eyes_glow', 'glow_lines', 'aura', 'runes_orbit', 'orbit_orbs', 'electric_arcs', 'crystal_shards', 'lava_cracks', 'water_body', 'light_prism', 'stars_sparkle'];
const PARTS_V2 = ['helmet_knight', 'helmet_bug', 'helmet_tech_full', 'mask_oni', 'mask_plague', 'mask_crystal', 'visor_band', 'crown_spikes',
  'crown_halo_double', 'horns_ram', 'horns_long', 'ears_elf', 'third_eye', 'head_fins', 'tentacle_crown', 'skull_helm', 'hat_wizard', 'hood_tech',
  'armor_heavy', 'armor_light', 'chest_runes', 'chest_core_tri', 'shoulder_wings', 'shoulder_crystal', 'cape_tattered', 'cape_long', 'cloak_feather', 'sash', 'harness',
  'quiver', 'sheath_back', 'wings_bat', 'wings_crystal', 'wings_butterfly', 'wings_mech2', 'tail_scorpion', 'tail_crystal', 'back_ring', 'back_portal', 'spikes_back',
  'tabard', 'scarf_long', 'tubes_back', 'claws_energy', 'arm_shield', 'arm_drill', 'gauntlet_big', 'bracers_rune', 'leg_armor', 'boots_wing', 'boots_spike',
  'roller_boots', 'tentacle_arms', 'hammer', 'mace', 'halberd', 'trident', 'chakram', 'twin_blades', 'energy_bow', 'sniper', 'gatling', 'cannon_shoulder', 'wand',
  'tome_floating', 'lantern', 'fan_blades', 'scythe_double', 'gun_blade', 'shield_tower', 'shield_energy', 'fx_fire_aura', 'fx_ice_aura', 'fx_void_aura',
  'fx_light_rays', 'fx_leaves', 'fx_bubbles', 'fx_glitch', 'fx_sparks', 'fx_smoke_trail', 'fx_rings', 'fx_petals', 'fx_code_rain', 'fx_ember_float', 'fx_star_crown'];
const PARTS = new Set([...PARTS_V1, ...PARTS_V2]);
const FX_PARTS = new Set(['eyes_glow', 'glow_lines', 'aura', 'runes_orbit', 'orbit_orbs', 'electric_arcs', 'crystal_shards', 'lava_cracks', 'water_body',
  'light_prism', 'stars_sparkle', 'plates_orbit', 'nebula_body', ...PARTS_V2.filter(p => p.startsWith('fx_'))]);
const HAIR = new Set(['short', 'long', 'ponytail', 'spiky', 'braid', 'mane', 'tendrils', 'bun', 'mohawk', 'afro', 'bald']);
const BODIES = new Set(['slim', 'athletic', 'heavy', 'brute', 'giant', 'cosmic', 'beast', 'robot']);
const ANIM_STYLES = new Set(['brawler', 'swords', 'gunner', 'mage', 'acrobat', 'heavy', 'flyer']);
const HIT_ANIMS = new Set(['punch', 'kick', 'slash', 'thrust', 'smash', 'shoot', 'cast', 'spin']);
const PROJ_KINDS = new Set(['bolt', 'orb', 'arrow', 'bullet', 'blade', 'rope']);
const SKILL_ANIMS = new Set(['cast', 'leap', 'dash', 'spin', 'slam', 'charge', 'shoot', 'beam', 'summon', 'roar']);
const FX = new Set(['lightning', 'fire', 'ice', 'energy', 'shadow', 'cosmic', 'nature', 'tech', 'water', 'sound', 'light', 'void', 'time', 'crystal', 'rope', 'chaos', 'physical']);
const SFX = new Set(['hit', 'hit_heavy', 'slash', 'punch', 'kick', 'shoot', 'laser', 'explosion', 'thunder', 'fire', 'ice', 'rope', 'energy', 'dash', 'jump', 'land',
  'whoosh', 'heal', 'shield', 'charge', 'ult', 'roar', 'magic', 'void', 'water', 'sonic', 'crystal', 'metal']);
const ELEMENTS = new Set(['fire', 'ice', 'lightning', 'water', 'nature', 'void', 'light', 'shadow', 'cosmic', 'tech', 'sound', 'time', 'crystal', 'physical', 'chaos', 'poison']);
const STATUSES = new Set(['burn', 'chill', 'freeze', 'shock', 'wet', 'poison', 'bleed', 'mark', 'weaken', 'armorbreak', 'slow', 'stun', 'knockup', 'silence']);
const TYPE_PARAMS = {
  dash: ['dist', 'width'], leap: ['dist', 'radius'], aoe: ['radius'], cone: ['range', 'arc'], projectile: ['count', 'spread', 'speed'],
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
const V2_TYPES = new Set(['chain', 'ricochet', 'clone', 'blink_strike', 'wall', 'mine', 'rain', 'orbit', 'charge_shot', 'air_launch', 'ground_spike', 'mark',
  'drain', 'taunt', 'reflect', 'revive', 'whirl', 'shockwave', 'portal', 'time_rewind', 'fly_dive', 'beam_sweep']);
const TRAIT_IDS = new Set(('can_emici kritik_zincir kombo_patlamasi kacis_yenileme kacis_kalkani olumden_cagri yanik_yigini buz_kirici ofke_modu diken_zirh '
  + 'infaz sogutma_iadesi takim_sifasi yorunge_bicaklari cift_ziplama_sok gok_gurultusu golge_adim isik_kalkani zaman_yankisi kristal_buyume '
  + 'zehirli_darbe kanama sersemletici_son hizlanan_kombo enerji_birikimi yikici_agir savunma_durusu mukemmel_savusturma karsi_saldiri '
  + 'hayalet_klon girdap_cekim elektrik_alani ates_izi buz_izi yildiz_tozu bosluk_yarasi kutsal_isik ruh_emme demir_irade son_nefes '
  + 'avci_isareti cifte_vurus yankili_yetenek mermi_yagmuru drone_destek taret_kurucu sifaci_ruh kalkan_paylasimi hiz_rüzgari '
  + 'yercekimi_ezme portal_kacis ikinci_sans ofkeli_ulti sessizlestirici mana_seli cikis_saldirisi giris_patlamasi sert_deri geri_tepme kaos_zarı').split(' '));
const TIERS = ['gelismis', 'efsanevi', 'kozmik', 'alt_evren', 'gelecek', 'gecmis', 'etkinlik', 'animasyonlu', 'gizli'];
const HEX = /^#[0-9a-f]{6}$/i;
const COLOR_REF = /^(#[0-9a-f]{6}|hue:[+-]\d+|light:[+-]\d*\.?\d+|swap:(primary|secondary|accent|glow|skin|hair))$/i;
const SLOT = new Set(['primary', 'secondary', 'accent', 'glow', 'skin', 'hair']);
const STATKEYS = new Set(['hp', 'atk', 'def', 'crit', 'spd']);
const FORBIDDEN = /marvel|x-men|wolverine|adamantium|xavier|magneto|cerebro|claw|pençe/i;

const uniq = (a) => new Set(a).size === a.length;
const range = (r, lo, hi) => Array.isArray(r) && r.length === 2 && r[0] <= r[1] && r[0] >= lo && r[1] <= hi;

test('kimlik ve temel alanlar', () => {
  assert.equal(T.id, 'mutant');
  assert.equal(T.name, 'Mutant');
  assert.ok(T.desc.length > 40);
  assert.match(T.color, HEX);
  assert.ok(typeof T.emblem === 'string' && /^M[\d.\s,a-zA-Z-]+$/.test(T.emblem));
  assert.ok(['fiziksel', 'enerji', 'mix'].includes(T.attackType));
  assert.deepEqual(Object.keys(T.roles).sort(), ['buyucu', 'destek', 'nisanci', 'savasci', 'tank']);
  for (const w of Object.values(T.roles)) assert.ok(w > 0);
  for (const k of STATKEYS) assert.ok(range(T.stats[k], 0, 5000), k);
  assert.ok(T.elements.length >= 3 && T.elements.every(e => ELEMENTS.has(e)));
});

test('isimler: sayılar, benzersizlik, ≥600 kombinasyon', () => {
  const { first, last, epithets } = T.names;
  assert.ok(first.length >= 80, 'first ' + first.length);
  assert.ok(last.length >= 60, 'last ' + last.length);
  assert.ok(epithets.length >= 50, 'epithets ' + epithets.length);
  assert.ok(uniq(first) && uniq(last) && uniq(epithets));
  assert.ok(first.length * last.length >= 600);
});

test('paletler, bedenler, parçalar, animasyonlar', () => {
  assert.ok(T.palettes.length >= 30);
  for (const p of T.palettes) for (const k of SLOT) assert.match(p[k], HEX, k);
  assert.ok(T.bodies.length >= 3);
  for (const b of T.bodies) { assert.ok(BODIES.has(b.body)); assert.ok(range(b.height, 1.6, 3.2)); assert.ok(b.w > 0); }
  for (const slot of ['head', 'torso', 'arms', 'legs', 'weapons', 'fx']) {
    assert.ok(T.parts[slot].length > 0, slot);
    for (const t of T.parts[slot]) assert.ok(PARTS.has(t), slot + ':' + t);
  }
  for (const h of T.parts.hair) assert.ok(HAIR.has(h), h);
  assert.ok(!T.parts.arms.includes('claws_energy'), 'pençe yok (özgünlük)');
  for (const a of T.anims) assert.ok(ANIM_STYLES.has(a), a);
});

function checkHit(h, where) {
  assert.ok(h.dmg >= 0.8 && h.dmg <= 2.2, where + ' dmg ' + h.dmg);
  assert.ok(h.range >= 1.6 && h.range <= 12, where + ' range');
  assert.ok(h.arc > 0 && h.arc <= 360, where + ' arc');
  assert.ok(HIT_ANIMS.has(h.anim), where + ' anim ' + h.anim);
  if (h.proj) { assert.ok(PROJ_KINDS.has(h.proj.kind)); assert.match(h.proj.color, HEX); assert.ok(h.proj.speed > 0 && h.proj.size > 0); }
  if (h.knock != null) assert.ok(h.knock >= 0 && h.knock <= 8);
  if (h.fx) assert.ok(FX.has(h.fx), where + ' fx ' + h.fx);
  if (h.sfx) assert.ok(SFX.has(h.sfx), where + ' sfx ' + h.sfx);
}

test('kombolar / ağır / hava vuruşları', () => {
  assert.ok(T.combos.length >= 10);
  T.combos.forEach((c, i) => {
    assert.ok(c.length >= 3 && c.length <= 5, 'combo ' + i);
    c.forEach((h, j) => checkHit(h, `combo${i}.${j}`));
    const last = c[c.length - 1].dmg;
    assert.ok(c.slice(0, -1).every(h => h.dmg < last), 'son vuruş en güçlü ' + i);
  });
  assert.ok(T.heavies.length >= 6); T.heavies.forEach((h, i) => checkHit(h, 'heavy' + i));
  assert.ok(T.airs.length >= 4); T.airs.forEach((h, i) => checkHit(h, 'air' + i));
});

function checkSkill(s, ult) {
  assert.ok(s.id.startsWith(ult ? 'mu_u_' : 'mu_'), s.id);
  assert.ok(Array.isArray(s.names) && s.names.length >= 3 && uniq(s.names), s.id + ' names');
  assert.ok(typeof s.desc === 'string' && s.desc.includes('{element}') && s.desc.length > 30, s.id + ' desc');
  if (ult) assert.ok(s.desc.startsWith('ULTİ:'), s.id);
  assert.ok(TYPE_PARAMS[s.type], s.id + ' type ' + s.type);
  for (const k of TYPE_PARAMS[s.type]) assert.ok(s.params[k] !== undefined, s.id + ' param ' + k);
  if (ult) { assert.ok(range(s.cd, 18, 30), s.id + ' cd'); assert.ok(range(s.power, 5, 9), s.id + ' power'); }
  else { assert.ok(range(s.cd, 5, 12), s.id + ' cd'); assert.ok(range(s.power, 1.5, 5), s.id + ' power'); }
  assert.ok(SKILL_ANIMS.has(s.anim), s.id + ' anim');
  assert.ok(FX.has(s.fx), s.id + ' fx');
  assert.ok(SFX.has(s.sfx), s.id + ' sfx');
  if (s.color) assert.ok(HEX.test(s.color) || s.color === '{element}', s.id + ' color');
  if (s.element) assert.ok(ELEMENTS.has(s.element) || s.element === '{hero}', s.id + ' element');
  if (s.status) { assert.ok(STATUSES.has(s.status.id)); assert.ok(s.status.chance > 0 && s.status.chance <= 1); assert.ok(s.status.time > 0); }
  for (const [k, v] of Object.entries(s.params)) {
    if (Array.isArray(v)) {
      assert.ok(v.length === 2 && v.every(Number.isFinite) && v[0] <= v[1] && v[0] >= 0, s.id + ' ' + k);
    } else if (typeof v === 'number') assert.ok(Number.isFinite(v));
  }
  if (s.type === 'summon') assert.ok(s.params.unit.kind && s.params.unit.hp > 0 && s.params.unit.atk > 0);
  if (s.type === 'teleport' && s.params.then) assert.ok(TYPE_PARAMS[s.params.then.type]);
  if (s.type === 'buff') assert.ok(STATKEYS.has(s.params.stat));
}

test('yetenekler ve ultiler', () => {
  assert.ok(T.skills.length >= 40, 'skills ' + T.skills.length);
  assert.ok(T.ults.length >= 16, 'ults ' + T.ults.length);
  T.skills.forEach(s => checkSkill(s, false));
  T.ults.forEach(s => checkSkill(s, true));
  const ids = [...T.skills, ...T.ults].map(s => s.id);
  assert.ok(uniq(ids), 'benzersiz yetenek idleri');
  const allNames = [...T.skills, ...T.ults].flatMap(s => s.names);
  assert.ok(uniq(allNames), 'benzersiz yetenek adları');
  const types = new Set(T.skills.map(s => s.type));
  assert.ok(types.size >= 25, 'çeşitli tipler: ' + types.size);
  assert.ok([...types].filter(t => V2_TYPES.has(t)).length >= 15, 'v2 tipleri');
  assert.ok(new Set(T.ults.map(s => s.type)).size >= 14, 'ulti çeşitliliği');
});

test('özellikler ve pasifler', () => {
  assert.ok(T.traits.length >= 12 && uniq(T.traits));
  for (const t of T.traits) assert.ok(TRAIT_IDS.has(t), t);
  assert.ok(T.passives.length >= 15);
  assert.ok(uniq(T.passives.map(p => p.name)));
  for (const p of T.passives) {
    assert.ok(p.name && p.desc);
    const ks = Object.keys(p.stat); assert.ok(ks.length >= 1);
    for (const k of ks) { assert.ok(STATKEYS.has(k)); assert.ok(p.stat[k] > 0 && p.stat[k] <= (k === 'crit' ? 8 : 0.15)); }
  }
});

test('ses ve konuşma profilleri', () => {
  assert.ok(T.sfx.timbres.length >= 3);
  assert.ok(range(T.sfx.pitch, 0.3, 3));
  assert.ok(range(T.voice.pitch, 0.3, 3) && range(T.voice.rate, 0.3, 3));
});

test('kostüm temaları: 9 kademe × ≥8, geçerli parçalar/renkler', () => {
  const allNames = [];
  for (const tier of TIERS) {
    const list = T.costumeThemes[tier];
    assert.ok(Array.isArray(list) && list.length >= 8, tier + ' ' + (list && list.length));
    for (const th of list) {
      assert.ok(th.names.length >= 2, tier); allNames.push(...th.names);
      assert.ok(th.desc && th.desc.length > 15);
      const m = th.model; assert.ok(m && typeof m === 'object');
      if (m.body) assert.ok(BODIES.has(m.body));
      if (m.heightMul) assert.ok(m.heightMul >= 0.8 && m.heightMul <= 1.3);
      if (m.hair) assert.ok(HAIR.has(m.hair));
      for (const p of m.addParts || []) {
        assert.ok(PARTS.has(p.type), tier + ' part ' + p.type);
        if (p.color) assert.ok(SLOT.has(p.color) || HEX.test(p.color), p.type + ' color ' + p.color);
        if (p.side) assert.ok(['L', 'R', 'both'].includes(p.side));
      }
      for (const p of m.removeParts || []) assert.ok(PARTS.has(p));
      for (const [k, v] of Object.entries(m.colors || {})) { assert.ok(SLOT.has(k)); assert.match(v, COLOR_REF, k + '=' + v); }
      // şekil değişikliği: her tema en az bir parça / beden / saç / boy değişimi taşır
      assert.ok((m.addParts && m.addParts.length) || m.body || m.hair || m.heightMul || (m.removeParts && m.removeParts.length), th.names[0]);
      if (th.fxColor) assert.match(th.fxColor, COLOR_REF);
      if (th.anim) assert.ok(ANIM_STYLES.has(th.anim));
      assert.ok(th.bonus && Object.keys(th.bonus).length >= 1);
      for (const [k, v] of Object.entries(th.bonus)) { assert.ok(STATKEYS.has(k)); assert.ok(v > 0 && v <= (k === 'crit' ? 6 : 0.1)); }
      if (tier === 'animasyonlu') assert.ok(m.addParts.some(p => FX_PARTS.has(p.type)), 'animasyonlu fx parçası ' + th.names[0]);
    }
  }
  assert.ok(uniq(allNames), 'benzersiz tema adları');
});

test('biyografiler ve replikler', () => {
  assert.ok(T.bios.length >= 30 && uniq(T.bios));
  for (const b of T.bios) { assert.ok(b.includes('{name}') && b.includes('{epithet}'), b); }
  assert.ok(T.lines.intro.length >= 12 && T.lines.ult.length >= 12 && T.lines.victory.length >= 12 && T.lines.hurt.length >= 8);
  for (const k of ['intro', 'ult', 'victory', 'hurt']) assert.ok(uniq(T.lines[k]), k);
});

test('özgünlük: franchise adı/benzeri yok', () => {
  const s = JSON.stringify(T);
  assert.ok(!FORBIDDEN.test(s), 'yasak kelime');
});

test('imza çeşitliliği ~167 kahraman için yeterli', () => {
  const combos = T.combos.length, sk = T.skills.length, ul = T.ults.length;
  const space = combos * (sk * (sk - 1) * (sk - 2) / 6) * ul * T.traits.length * T.anims.length * T.elements.length;
  assert.ok(space > 167 * 1000);
});
