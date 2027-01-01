// node --test test/class-hiz.test.mjs — ClassTemplate "hiz" (CONTRACT_V2.md §1) şema/sayım/aralık testleri.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import C from '../src/gen/classes/hiz.js';

const PART_V1 = ['helmet_full', 'helmet_visor', 'helmet_wolf', 'helmet_samurai', 'mask_eye', 'mask_full', 'mask_grin', 'hood', 'crown', 'horns', 'halo',
  'clock_halo', 'antenna', 'fox_ears', 'hair_long', 'hair_spiky', 'hair_bun', 'beard', 'goggles', 'flame_head', 'crystal_head',
  'chest_plate', 'chest_gem', 'shoulder_pads', 'shoulder_spikes', 'shoulder_rockets', 'cape', 'cape_holo', 'wing_cape', 'scarf', 'belt',
  'backpack', 'jetpack', 'wings_mech', 'wings_feather', 'wings_energy', 'tail', 'fur_collar', 'spine_crystals', 'lab_coat', 'robe', 'samurai_armor',
  'plates_orbit', 'nebula_body', 'gauntlets', 'boxing_gloves', 'bracers', 'arm_cannon', 'rope_launchers', 'boots_armored', 'jet_boots', 'greaves',
  'knee_spikes', 'hoverboard', 'sword', 'katana', 'greatsword', 'void_sword', 'axe', 'glaive', 'spear', 'banner_spear', 'staff', 'time_staff',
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
const ANIM_FX = new Set(['eyes_glow', 'glow_lines', 'aura', 'runes_orbit', 'orbit_orbs', 'electric_arcs', 'crystal_shards', 'lava_cracks', 'water_body',
  'light_prism', 'stars_sparkle', 'nebula_body', 'clock_halo', ...PART_V2.filter((p) => p.startsWith('fx_'))]);
const SKILL_V1 = ['dash', 'leap', 'aoe', 'cone', 'projectile', 'beam', 'storm', 'pull', 'vortex', 'zone', 'summon', 'buff', 'heal', 'shield', 'teleport',
  'timestop', 'transform', 'barrage'];
const SKILL_V2 = ['chain', 'ricochet', 'clone', 'blink_strike', 'wall', 'mine', 'rain', 'orbit', 'charge_shot', 'air_launch', 'ground_spike', 'mark',
  'drain', 'taunt', 'reflect', 'revive', 'whirl', 'shockwave', 'portal', 'time_rewind', 'fly_dive', 'beam_sweep'];
const SKILL_TYPES = new Set([...SKILL_V1, ...SKILL_V2]);
const SKILL_ANIMS = new Set(['cast', 'leap', 'dash', 'spin', 'slam', 'charge', 'shoot', 'beam', 'summon', 'roar']);
const HIT_ANIMS = new Set(['punch', 'kick', 'slash', 'thrust', 'smash', 'shoot', 'cast', 'spin']);
const FX = new Set(['lightning', 'fire', 'ice', 'energy', 'shadow', 'cosmic', 'nature', 'tech', 'water', 'sound', 'light', 'void', 'time', 'crystal',
  'rope', 'chaos', 'physical']);
const SFX = new Set(['hit', 'hit_heavy', 'slash', 'punch', 'kick', 'shoot', 'laser', 'explosion', 'thunder', 'fire', 'ice', 'rope', 'energy', 'dash',
  'jump', 'land', 'whoosh', 'heal', 'shield', 'charge', 'ult', 'roar', 'magic', 'void', 'water', 'sonic', 'crystal', 'metal']);
const ELEMENTS = new Set(['fire', 'ice', 'lightning', 'water', 'nature', 'void', 'light', 'shadow', 'cosmic', 'tech', 'sound', 'time', 'crystal',
  'physical', 'chaos', 'poison']);
const STATUSES = new Set(['burn', 'chill', 'freeze', 'shock', 'wet', 'poison', 'bleed', 'mark', 'weaken', 'armorbreak', 'slow', 'stun', 'knockup', 'silence']);
const TRAIT_IDS = new Set(('can_emici, kritik_zincir, kombo_patlamasi, kacis_yenileme, kacis_kalkani, olumden_cagri, yanik_yigini, buz_kirici, ofke_modu, diken_zirh,' +
  ' infaz, sogutma_iadesi, takim_sifasi, yorunge_bicaklari, cift_ziplama_sok, gok_gurultusu, golge_adim, isik_kalkani, zaman_yankisi, kristal_buyume,' +
  ' zehirli_darbe, kanama, sersemletici_son, hizlanan_kombo, enerji_birikimi, yikici_agir, savunma_durusu, mukemmel_savusturma, karsi_saldiri,' +
  ' hayalet_klon, girdap_cekim, elektrik_alani, ates_izi, buz_izi, yildiz_tozu, bosluk_yarasi, kutsal_isik, ruh_emme, demir_irade, son_nefes,' +
  ' avci_isareti, cifte_vurus, yankili_yetenek, mermi_yagmuru, drone_destek, taret_kurucu, sifaci_ruh, kalkan_paylasimi, hiz_rüzgari,' +
  ' yercekimi_ezme, portal_kacis, ikinci_sans, ofkeli_ulti, sessizlestirici, mana_seli, cikis_saldirisi, giris_patlamasi, sert_deri, geri_tepme, kaos_zarı')
  .split(',').map((s) => s.trim()));
const TIERS = ['gelismis', 'efsanevi', 'kozmik', 'alt_evren', 'gelecek', 'gecmis', 'etkinlik', 'animasyonlu', 'gizli'];
const BODIES = new Set(['slim', 'athletic', 'heavy', 'brute', 'giant', 'cosmic', 'beast', 'robot']);
const STYLES = new Set(['brawler', 'swords', 'gunner', 'mage', 'acrobat', 'heavy', 'flyer']);
const HEX = /^#[0-9a-f]{6}$/i;
const COLOR_EXPR = /^(#[0-9a-f]{6}|hue:[+-]\d+|light:[+-]\d*\.?\d+|swap:(primary|secondary|accent|glow|skin|hair))$/i;
const PART_COLOR = /^(primary|secondary|accent|glow|skin|hair|#[0-9a-f]{6})$/i;
const STAT_KEYS = new Set(['hp', 'atk', 'def', 'crit', 'spd']);

const range = (r) => Array.isArray(r) && r.length === 2 && r.every(Number.isFinite) && r[0] <= r[1];
const uniq = (a) => new Set(a).size === a.length;

test('kimlik ve temel alanlar', () => {
  assert.equal(C.id, 'hiz');
  assert.equal(C.name, 'Hız Uzmanı');
  assert.ok(C.desc.length > 20);
  assert.match(C.color, HEX);
  assert.ok(typeof C.emblem === 'string' && /^M/.test(C.emblem));
  assert.ok(['fiziksel', 'enerji', 'mix'].includes(C.attackType));
  for (const k of ['savasci', 'nisanci', 'tank', 'buyucu', 'destek']) assert.ok(C.roles[k] >= 0);
  for (const k of STAT_KEYS) assert.ok(range(C.stats[k]), k);
  // hız sınıfı: yüksek hız, düşük can
  assert.ok(C.stats.spd[0] >= 7 && C.stats.hp[1] <= 1100);
  assert.ok(C.elements.length >= 3 && C.elements.every((e) => ELEMENTS.has(e)));
  assert.ok(C.anims.length >= 2 && C.anims.every((a) => STYLES.has(a)));
  for (const b of C.bodies) { assert.ok(BODIES.has(b.body)); assert.ok(range(b.height) && b.height[0] >= 1.6 && b.height[1] <= 3.2); assert.ok(b.w > 0); }
  assert.ok(range(C.sfx.pitch) && C.sfx.timbres.length >= 2);
  assert.ok(range(C.voice.pitch) && range(C.voice.rate));
});

test('isimler: sayımlar, benzersizlik, ≥600 kombinasyon', () => {
  const { first, last, epithets } = C.names;
  assert.ok(first.length >= 80, 'first ' + first.length);
  assert.ok(last.length >= 60, 'last ' + last.length);
  assert.ok(epithets.length >= 50, 'epithets ' + epithets.length);
  assert.ok(uniq(first) && uniq(last) && uniq(epithets));
  assert.ok(first.length * last.length >= 600);
  for (const n of [...first, ...last, ...epithets]) assert.ok(typeof n === 'string' && n.trim() === n && n.length >= 2, n);
});

test('paletler', () => {
  assert.ok(C.palettes.length >= 30);
  for (const p of C.palettes) for (const k of ['primary', 'secondary', 'accent', 'glow', 'skin', 'hair']) assert.match(p[k], HEX, k);
});

test('parçalar ve saç stilleri sözleşmede', () => {
  for (const slot of ['head', 'torso', 'arms', 'legs', 'weapons', 'fx']) {
    assert.ok(C.parts[slot].length >= 3, slot);
    for (const t of C.parts[slot]) assert.ok(PARTS.has(t), slot + ':' + t);
  }
  for (const h of C.parts.hair) assert.ok(HAIR.has(h), h);
});

function checkHit(h, where) {
  assert.ok(h.dmg >= 0.8 && h.dmg <= 2.2, where + ' dmg ' + h.dmg);
  assert.ok(h.range >= 1.6 && h.range <= 12, where + ' range');
  assert.ok(h.arc > 0 && h.arc <= 360, where + ' arc');
  assert.ok(HIT_ANIMS.has(h.anim), where + ' anim ' + h.anim);
  if (h.fx) assert.ok(h.fx === '{element}' || FX.has(h.fx), where + ' fx');
  if (h.sfx) assert.ok(h.sfx === '{element}' || SFX.has(h.sfx), where + ' sfx ' + h.sfx);
  if (h.knock != null) assert.ok(h.knock >= 0 && h.knock <= 8);
  if (h.proj) { assert.ok(h.proj.speed > 0 && h.proj.size > 0); assert.ok(h.proj.color === '{element}' || HEX.test(h.proj.color)); assert.ok(['bolt', 'orb', 'arrow', 'bullet', 'blade', 'rope'].includes(h.proj.kind)); }
}

test('kombolar (hızlı, çok vuruş), ağır ve hava vuruşları', () => {
  assert.ok(C.combos.length >= 10);
  C.combos.forEach((c, i) => {
    assert.ok(c.length >= 3 && c.length <= 5, 'combo len ' + i);
    c.forEach((h, j) => checkHit(h, `combo${i}.${j}`));
    const last = c[c.length - 1];
    assert.ok(c.slice(0, -1).every((h) => h.dmg < last.dmg), 'son vuruş en güçlü ' + i);
  });
  assert.ok(C.combos.filter((c) => c.length >= 4).length >= 10, 'çoğu kombo 4-5 vuruş');
  assert.ok(C.heavies.length >= 6); C.heavies.forEach((h, i) => checkHit(h, 'heavy' + i));
  assert.ok(C.airs.length >= 4); C.airs.forEach((h, i) => checkHit(h, 'air' + i));
});

function checkParamValue(v, where) {
  if (Array.isArray(v)) assert.ok(range(v), where);
  else if (typeof v === 'number') assert.ok(Number.isFinite(v), where);
  else if (v && typeof v === 'object') { assert.ok(SKILL_TYPES.has(v.type), where + ' then.type'); for (const [k, x] of Object.entries(v)) if (k !== 'type') checkParamValue(x, where + '.' + k); }
  else assert.ok(['string', 'boolean'].includes(typeof v), where);
}

function checkSkill(s, ult) {
  assert.match(s.id, /^hz_[a-z0-9_]+$/, s.id);
  assert.ok(s.names.length >= 3 && uniq(s.names), s.id + ' names');
  assert.ok(typeof s.desc === 'string' && s.desc.length >= 20, s.id + ' desc');
  assert.ok(SKILL_TYPES.has(s.type), s.id + ' type ' + s.type);
  assert.ok(range(s.cd) && range(s.power), s.id);
  if (ult) { assert.equal(s.ult, true); assert.ok(s.cd[0] >= 18 && s.cd[1] <= 30, s.id + ' ult cd'); assert.ok(s.power[0] >= 5 && s.power[1] <= 9, s.id + ' ult power'); assert.ok(s.desc.startsWith('ULTİ')); }
  else { assert.ok(!s.ult); assert.ok(s.cd[0] >= 5 && s.cd[1] <= 12, s.id + ' cd'); assert.ok(s.power[0] >= 1.5 && s.power[1] <= 4.5, s.id + ' power'); }
  assert.ok(SKILL_ANIMS.has(s.anim), s.id + ' anim');
  assert.ok(s.fx === '{element}' || FX.has(s.fx), s.id + ' fx');
  assert.ok(SFX.has(s.sfx), s.id + ' sfx');
  if (s.color) assert.ok(s.color === '{element}' || HEX.test(s.color));
  if (s.element) assert.ok(s.element === '{hero}' || ELEMENTS.has(s.element));
  if (s.status) { assert.ok(STATUSES.has(s.status.id)); assert.ok(s.status.chance > 0 && s.status.chance <= 1 && s.status.time > 0); }
  assert.ok(s.params && typeof s.params === 'object');
  for (const [k, v] of Object.entries(s.params)) checkParamValue(v, s.id + '.' + k);
  // tam sayı alanları
  for (const k of ['hits', 'count', 'jumps', 'bounces', 'strikes']) if (k in s.params) assert.ok(Number.isInteger(s.params[k]) && s.params[k] >= 1, s.id + '.' + k);
}

test('yetenekler & ultiler: sayım, tür, aralık, benzersiz hz_ id', () => {
  assert.ok(C.skills.length >= 40, 'skills ' + C.skills.length);
  assert.ok(C.ults.length >= 16, 'ults ' + C.ults.length);
  C.skills.forEach((s) => checkSkill(s, false));
  C.ults.forEach((s) => checkSkill(s, true));
  const ids = [...C.skills, ...C.ults].map((s) => s.id);
  assert.ok(uniq(ids), 'benzersiz id');
  const names = [...C.skills, ...C.ults].flatMap((s) => s.names);
  assert.ok(uniq(names), 'benzersiz yetenek adları');
  // çeşitlilik: hem v1 hem v2 türleri, en az 25 farklı tür
  const types = new Set([...C.skills, ...C.ults].map((s) => s.type));
  assert.ok(types.size >= 25, 'tür çeşitliliği ' + types.size);
  assert.ok([...types].some((t) => SKILL_V1.includes(t)) && [...types].filter((t) => SKILL_V2.includes(t)).length >= 15);
  // hız kimliği: ışınlanma / art-görüntü / atılım / çok vuruş türleri mutlaka var
  for (const t of ['blink_strike', 'clone', 'dash', 'whirl', 'timestop', 'time_rewind']) assert.ok(types.has(t), t);
  assert.ok(new Set(C.ults.map((u) => u.type)).size >= 14, 'ult tür çeşitliliği');
});

test('özellikler TRAIT_IDS içinden, pasifler', () => {
  assert.ok(C.traits.length >= 12 && uniq(C.traits));
  for (const t of C.traits) assert.ok(TRAIT_IDS.has(t), t);
  assert.ok(C.passives.length >= 15);
  assert.ok(uniq(C.passives.map((p) => p.name)));
  for (const p of C.passives) {
    assert.ok(p.name && p.desc);
    for (const [k, v] of Object.entries(p.stat)) {
      assert.ok(STAT_KEYS.has(k), k);
      assert.ok(k === 'crit' ? v > 0 && v <= 8 : v > 0 && v <= 0.12, p.name + ' ' + k);
    }
  }
});

test('kostüm temaları: 9 kademe × ≥8, geçerli parçalar, şekil değişikliği', () => {
  const allNames = [];
  for (const tier of TIERS) {
    const list = C.costumeThemes[tier];
    assert.ok(Array.isArray(list) && list.length >= 8, tier);
    for (const th of list) {
      assert.ok(th.names.length >= 2, tier); allNames.push(...th.names);
      assert.ok(th.desc && th.desc.length > 10);
      const m = th.model;
      assert.ok(m && typeof m === 'object');
      const shape = (m.addParts?.length || 0) + (m.removeParts?.length || 0) + (m.body ? 1 : 0) + (m.hair ? 1 : 0) + (m.heightMul && m.heightMul !== 1 ? 1 : 0);
      assert.ok(shape >= 2, tier + ' şekil: ' + th.names[0]);
      if (m.body) assert.ok(BODIES.has(m.body));
      if (m.heightMul) assert.ok(m.heightMul >= 0.85 && m.heightMul <= 1.2);
      if (m.hair) assert.ok(HAIR.has(m.hair));
      for (const p of m.addParts || []) {
        assert.ok(PARTS.has(p.type), tier + ' part ' + p.type);
        if (p.color) assert.match(p.color, PART_COLOR);
        if (p.side) assert.ok(['L', 'R', 'both'].includes(p.side));
      }
      for (const r of m.removeParts || []) assert.ok(PARTS.has(r), r);
      for (const [k, v] of Object.entries(m.colors || {})) { assert.ok(['primary', 'secondary', 'accent', 'glow', 'skin', 'hair'].includes(k)); assert.match(v, COLOR_EXPR, v); }
      if (th.fxColor) assert.match(th.fxColor, COLOR_EXPR);
      if (th.anim) assert.ok(STYLES.has(th.anim));
      if (th.sfxTimbre) assert.ok(C.sfx.timbres.includes(th.sfxTimbre));
      assert.ok(th.bonus && Object.keys(th.bonus).every((k) => STAT_KEYS.has(k)));
      if (tier === 'animasyonlu') assert.ok((m.addParts || []).filter((p) => ANIM_FX.has(p.type)).length >= 2, 'animasyonlu fx: ' + th.names[0]);
      if (tier === 'gizli') assert.ok(!th.desc.includes('Gizli:'), 'gizli koşulu gen-costumes yazar');
    }
  }
  assert.ok(uniq(allNames), 'kostüm adları benzersiz');
});

test('biyografiler ve replikler', () => {
  assert.ok(C.bios.length >= 30 && uniq(C.bios));
  for (const b of C.bios) assert.ok(b.includes('{name}') && b.includes('{epithet}'), b);
  const min = { intro: 12, ult: 12, victory: 12, hurt: 8 };
  for (const [k, n] of Object.entries(min)) { assert.ok(C.lines[k].length >= n, k); assert.ok(uniq(C.lines[k])); }
});

test('özgünlük: bilinen seri adları yok', () => {
  const txt = JSON.stringify(C).toLowerCase();
  for (const bad of ['flash', 'quicksilver', 'speedforce', 'speed force', 'marvel', 'barry', 'wally', 'pietro', 'zoom', 'reverse'])
    assert.ok(!txt.includes(`"${bad}`) && !txt.includes(` ${bad} `), bad);
});

test('combo fx çoğunlukla kahraman elementini kullanır', () => {
  const hits = [...C.combos.flat(), ...C.heavies, ...C.airs];
  assert.ok(hits.filter((h) => h.fx === '{element}').length >= hits.length / 2);
  assert.ok(C.move && C.move.airDash > 0.5);
});

test('kit çeşitliliği: ~167 kahramana yetecek imza alanı', () => {
  const sig = C.combos.length * C.ults.length * C.traits.length * C.anims.length * C.elements.length;
  assert.ok(sig >= 167 * 50, 'imza alanı ' + sig);
});
