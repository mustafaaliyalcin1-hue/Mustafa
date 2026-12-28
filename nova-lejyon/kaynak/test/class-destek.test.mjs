// node --test test/class-destek.test.mjs — ClassTemplate "destek" şema/kapsam testleri (CONTRACT_V2.md §1).
import test from 'node:test';
import assert from 'node:assert/strict';
import T from '../src/gen/classes/destek.js';

const PART_V2 = `helmet_knight helmet_bug helmet_tech_full mask_oni mask_plague mask_crystal visor_band crown_spikes crown_halo_double horns_ram horns_long ears_elf third_eye head_fins tentacle_crown skull_helm hat_wizard hood_tech
armor_heavy armor_light chest_runes chest_core_tri shoulder_wings shoulder_crystal cape_tattered cape_long cloak_feather sash harness quiver sheath_back wings_bat wings_crystal wings_butterfly wings_mech2 tail_scorpion tail_crystal back_ring back_portal spikes_back tabard scarf_long tubes_back
claws_energy arm_shield arm_drill gauntlet_big bracers_rune leg_armor boots_wing boots_spike roller_boots tentacle_arms
hammer mace halberd trident chakram twin_blades energy_bow sniper gatling cannon_shoulder wand tome_floating lantern fan_blades scythe_double gun_blade shield_tower shield_energy
fx_fire_aura fx_ice_aura fx_void_aura fx_light_rays fx_leaves fx_bubbles fx_glitch fx_sparks fx_smoke_trail fx_rings fx_petals fx_code_rain fx_ember_float fx_star_crown`.split(/\s+/);
const PART_V1 = `helmet_full helmet_visor helmet_wolf helmet_samurai mask_eye mask_full mask_grin hood crown horns halo clock_halo antenna fox_ears hair_long hair_spiky hair_bun beard goggles flame_head crystal_head
chest_plate chest_gem shoulder_pads shoulder_spikes shoulder_rockets cape cape_holo wing_cape scarf belt backpack jetpack wings_mech wings_feather wings_energy tail fur_collar spine_crystals lab_coat robe samurai_armor plates_orbit nebula_body
gauntlets boxing_gloves bracers arm_cannon rope_launchers boots_armored jet_boots greaves knee_spikes hoverboard
sword katana greatsword void_sword axe glaive spear banner_spear staff time_staff bow pistol rifle daggers whip chain yoyo disc_shield orb book scythe batons
eyes_glow glow_lines aura runes_orbit orbit_orbs electric_arcs crystal_shards lava_cracks water_body light_prism stars_sparkle`.split(/\s+/);
const PARTS = new Set([...PART_V1, ...PART_V2]);
const ANIMATED_FX = new Set(['aura', 'runes_orbit', 'orbit_orbs', 'electric_arcs', 'stars_sparkle', 'plates_orbit', 'light_prism', 'crystal_shards',
  ...PART_V2.filter((p) => p.startsWith('fx_'))]);
const HAIR = new Set(['short', 'long', 'ponytail', 'spiky', 'braid', 'mane', 'tendrils', 'bun', 'mohawk', 'afro', 'bald']);
const TRAIT_IDS = `can_emici kritik_zincir kombo_patlamasi kacis_yenileme kacis_kalkani olumden_cagri yanik_yigini buz_kirici ofke_modu diken_zirh
infaz sogutma_iadesi takim_sifasi yorunge_bicaklari cift_ziplama_sok gok_gurultusu golge_adim isik_kalkani zaman_yankisi kristal_buyume
zehirli_darbe kanama sersemletici_son hizlanan_kombo enerji_birikimi yikici_agir savunma_durusu mukemmel_savusturma karsi_saldiri
hayalet_klon girdap_cekim elektrik_alani ates_izi buz_izi yildiz_tozu bosluk_yarasi kutsal_isik ruh_emme demir_irade son_nefes
avci_isareti cifte_vurus yankili_yetenek mermi_yagmuru drone_destek taret_kurucu sifaci_ruh kalkan_paylasimi hiz_rüzgari
yercekimi_ezme portal_kacis ikinci_sans ofkeli_ulti sessizlestirici mana_seli cikis_saldirisi giris_patlamasi sert_deri geri_tepme kaos_zarı`.split(/\s+/);
const ELEMENTS = new Set('fire ice lightning water nature void light shadow cosmic tech sound time crystal physical chaos poison'.split(' '));
const FX = new Set('lightning fire ice energy shadow cosmic nature tech water sound light void time crystal rope chaos physical'.split(' '));
const SFX = new Set('hit hit_heavy slash punch kick shoot laser explosion thunder fire ice rope energy dash jump land whoosh heal shield charge ult roar magic void water sonic crystal metal'.split(' '));
const HIT_ANIM = new Set('punch kick slash thrust smash shoot cast spin'.split(' '));
const SKILL_ANIM = new Set('cast leap dash spin slam charge shoot beam summon roar'.split(' '));
const STYLES = new Set('brawler swords gunner mage acrobat heavy flyer'.split(' '));
const BODIES = new Set('slim athletic heavy brute giant cosmic beast robot'.split(' '));
const PROJ = new Set('bolt orb arrow bullet blade rope'.split(' '));
const STATUS = new Set('burn chill freeze shock wet poison bleed mark weaken armorbreak slow stun knockup silence'.split(' '));
const TIERS = ['gelismis', 'efsanevi', 'kozmik', 'alt_evren', 'gelecek', 'gecmis', 'etkinlik', 'animasyonlu', 'gizli'];
// Required params per SkillType (v1 + v2).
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
const INT_KEYS = new Set(['count', 'jumps', 'bounces', 'hits', 'strikes', 'ticks']);
const isRange = (v) => Array.isArray(v) && v.length === 2 && v.every(Number.isFinite) && v[0] <= v[1];
const hex = (s) => typeof s === 'string' && /^#[0-9a-f]{6}$/i.test(s);
const colorRef = (s) => hex(s) || /^(hue:[+-]\d+|light:[+-]\d*\.?\d+|swap:(primary|secondary|accent|glow|skin|hair))$/.test(s);
const partColor = (c) => c === undefined || ['primary', 'secondary', 'accent', 'glow', 'skin', 'hair'].includes(c) || hex(c);

test('kimlik ve temel alanlar', () => {
  assert.equal(T.id, 'destek'); assert.equal(T.name, 'Destek');
  assert.ok(T.desc.length > 40); assert.ok(hex(T.color));
  assert.match(T.emblem, /^M[\d\sMLHVCZ.\-]+$/);
  assert.ok(['fiziksel', 'enerji', 'mix'].includes(T.attackType));
  for (const r of ['savasci', 'nisanci', 'tank', 'buyucu', 'destek']) assert.ok(T.roles[r] >= 0, r);
  assert.ok(T.roles.destek === Math.max(...Object.values(T.roles)));
  for (const k of ['hp', 'atk', 'def', 'crit', 'spd']) assert.ok(isRange(T.stats[k]), k);
  assert.ok(T.elements.length >= 3 && T.elements.every((e) => ELEMENTS.has(e)));
});

test('isimler: sayılar, benzersizlik, ≥600 kombinasyon', () => {
  const { first, last, epithets } = T.names;
  assert.ok(first.length >= 80 && last.length >= 60 && epithets.length >= 50);
  for (const list of [first, last, epithets]) {
    assert.equal(new Set(list).size, list.length, 'tekrarlı isim');
    for (const n of list) assert.ok(typeof n === 'string' && n.trim() === n && n.length >= 2);
  }
  assert.ok(first.length * last.length >= 600);
  const banned = /marvel|avenger|thor\b|loki|hulk|stark|thanos|wanda|vision|strange|groot|batman|superman|wonder|joker|spider|örümcek adam|kaptan amerika/i;
  const all = JSON.stringify(T);
  assert.ok(!banned.test(all), 'franchise adı bulundu');
});

test('paletler ve gövdeler', () => {
  assert.ok(T.palettes.length >= 30);
  for (const p of T.palettes) for (const k of ['primary', 'secondary', 'accent', 'glow', 'skin', 'hair']) assert.ok(hex(p[k]), k + ' ' + p[k]);
  assert.equal(new Set(T.palettes.map((p) => p.primary + p.glow)).size, T.palettes.length);
  assert.ok(T.bodies.length >= 3);
  for (const b of T.bodies) { assert.ok(BODIES.has(b.body)); assert.ok(isRange(b.height) && b.height[0] >= 1.6 && b.height[1] <= 3.2); assert.ok(b.w > 0); }
});

test('parçalar, saç, animasyon stilleri', () => {
  for (const slot of ['head', 'torso', 'arms', 'legs', 'weapons', 'fx']) {
    assert.ok(T.parts[slot].length >= 3, slot);
    for (const p of T.parts[slot]) assert.ok(PARTS.has(p), `${slot}: ${p}`);
  }
  assert.ok(T.parts.hair.length >= 5 && T.parts.hair.every((h) => HAIR.has(h)));
  assert.ok(T.anims.length >= 3 && T.anims.every((a) => STYLES.has(a)));
});

function checkHit(h, where) {
  assert.ok(h.dmg >= 0.8 && h.dmg <= 2.2, where + ' dmg ' + h.dmg);
  assert.ok(h.range >= 1.6 && h.range <= 12, where + ' range');
  assert.ok(h.arc > 0 && h.arc <= 360, where + ' arc');
  assert.ok(HIT_ANIM.has(h.anim), where + ' anim ' + h.anim);
  if (h.fx) assert.ok(FX.has(h.fx), where + ' fx');
  if (h.sfx) assert.ok(SFX.has(h.sfx), where + ' sfx');
  if (h.knock !== undefined) assert.ok(h.knock >= 0 && h.knock <= 8);
  if (h.proj) { assert.ok(PROJ.has(h.proj.kind)); assert.ok(h.proj.speed > 0 && h.proj.size > 0 && hex(h.proj.color)); }
}

test('kombolar, ağır ve hava saldırıları', () => {
  assert.ok(T.combos.length >= 10);
  T.combos.forEach((c, i) => {
    assert.ok(c.length >= 3 && c.length <= 5, 'combo ' + i);
    c.forEach((h, j) => checkHit(h, `combo${i}.${j}`));
    const last = c[c.length - 1].dmg;
    assert.ok(c.slice(0, -1).every((h) => h.dmg < last), 'son vuruş en güçlü ' + i);
  });
  assert.equal(new Set(T.combos.map((c) => JSON.stringify(c))).size, T.combos.length);
  assert.ok(T.heavies.length >= 6); T.heavies.forEach((h, i) => checkHit(h, 'heavy' + i));
  assert.ok(T.airs.length >= 4); T.airs.forEach((h, i) => checkHit(h, 'air' + i));
});

function checkSkill(s, ult) {
  const w = s.id;
  assert.match(s.id, /^de_[a-z0-9_]+$/);
  assert.ok(Array.isArray(s.names) && s.names.length >= 3 && new Set(s.names).size === s.names.length, w + ' names');
  assert.ok(typeof s.desc === 'string' && s.desc.length > 20 && s.desc.includes('{element}'), w + ' desc');
  if (ult) assert.ok(s.desc.startsWith('ULTİ:'), w);
  assert.ok(REQ[s.type], w + ' type ' + s.type);
  for (const k of REQ[s.type]) assert.ok(s.params[k] !== undefined, `${w} param ${k}`);
  for (const [k, v] of Object.entries(s.params)) {
    if (Array.isArray(v)) assert.ok(isRange(v), `${w}.${k} range`);
    if (INT_KEYS.has(k)) assert.ok(Number.isInteger(v), `${w}.${k} integer`);
    if (v && typeof v === 'object' && !Array.isArray(v)) for (const x of Object.values(v)) assert.ok(!Array.isArray(x), `${w}.${k} nested range`);
  }
  if (s.type === 'summon') assert.ok(['wolf', 'turret', 'drone', 'clone', 'crystal'].includes(s.params.unit.kind));
  if (s.type === 'buff') assert.ok(['atk', 'def', 'spd', 'crit', 'dmgTaken', 'shield'].includes(s.params.stat));
  if (s.type === 'teleport' && s.params.then) assert.ok(REQ[s.params.then.type]);
  assert.ok(isRange(s.cd) && isRange(s.power), w + ' cd/power');
  if (ult) assert.ok(s.cd[0] >= 18 && s.cd[1] <= 30, w + ' ult cd');
  else assert.ok(s.cd[0] >= 5 && s.cd[1] <= 12, w + ' cd');
  assert.ok(s.power[0] >= 1.5 && s.power[1] <= 9, w + ' power');
  assert.ok(SKILL_ANIM.has(s.anim), w + ' anim');
  assert.ok(s.fx === '{element}' || FX.has(s.fx), w + ' fx');
  assert.ok(SFX.has(s.sfx), w + ' sfx');
  assert.ok(s.color === undefined || s.color === '{element}' || hex(s.color));
  assert.ok(s.element === undefined || s.element === '{hero}' || ELEMENTS.has(s.element));
  if (s.status) { assert.ok(STATUS.has(s.status.id)); assert.ok(s.status.chance > 0 && s.status.chance <= 1 && s.status.time > 0); }
  assert.ok(['heal', 'shield', 'buff', 'summon', 'control', 'dmg'].includes(s.tag), w + ' tag');
}

test('yetenekler ve ultiler: sayı, benzersiz id (de_), aralıklar, parametreler', () => {
  assert.ok(T.skills.length >= 40); assert.ok(T.ults.length >= 16);
  const ids = [...T.skills, ...T.ults].map((s) => s.id);
  assert.equal(new Set(ids).size, ids.length, 'tekrarlı id');
  T.skills.forEach((s) => checkSkill(s, false));
  T.ults.forEach((s) => checkSkill(s, true));
  // Çeşitlilik: çok sayıda farklı SkillType ve v2 türleri.
  const types = new Set(T.skills.map((s) => s.type));
  assert.ok(types.size >= 30, 'skill type çeşitliliği ' + types.size);
  const v2 = ['chain', 'ricochet', 'clone', 'wall', 'mine', 'rain', 'orbit', 'drain', 'taunt', 'reflect', 'time_rewind', 'beam_sweep'];
  for (const t of v2) assert.ok(types.has(t), 'v2 tür eksik: ' + t);
  assert.ok(T.ults.some((u) => u.type === 'revive'), 'diriltme ultisi');
  // Destek kimliği + tek başına oynanabilirlik: hasar veren yetenekler çoğunlukta.
  const dmg = T.skills.filter((s) => ['dmg', 'control', 'summon'].includes(s.tag)).length;
  assert.ok(dmg >= T.skills.length / 2, 'hasar/kontrol yetenekleri yarıdan az');
  for (const tag of ['heal', 'shield', 'buff', 'summon']) assert.ok(T.skills.some((s) => s.tag === tag), 'destek etiketi eksik ' + tag);
});

test('kitler ~167 kahraman için yeterince farklı imza üretebilir', () => {
  const combos = T.combos.length, sk = T.skills.length, u = T.ults.length, tr = T.traits.length, an = T.anims.length, el = T.elements.length;
  const space = combos * (sk * (sk - 1) * (sk - 2) / 6) * u * tr * an * el;
  assert.ok(space > 167 * 1000);
});

test('özellikler ve pasifler', () => {
  assert.ok(T.traits.length >= 12 && new Set(T.traits).size === T.traits.length);
  for (const t of T.traits) assert.ok(TRAIT_IDS.includes(t), 'bilinmeyen trait ' + t);
  assert.ok(T.passives.length >= 15);
  for (const p of T.passives) {
    assert.ok(p.name && p.desc && Object.keys(p.stat).length >= 1);
    for (const [k, v] of Object.entries(p.stat)) {
      assert.ok(['atk', 'crit', 'def', 'hp', 'spd'].includes(k));
      assert.ok(k === 'crit' ? v > 0 && v <= 8 : v > 0 && v <= 0.15);
    }
  }
  assert.equal(new Set(T.passives.map((p) => p.name)).size, T.passives.length);
});

test('ses ve konuşma profilleri', () => {
  assert.ok(T.sfx.timbres.length >= 3 && isRange(T.sfx.pitch));
  assert.ok(isRange(T.voice.pitch) && isRange(T.voice.rate));
});

test('kostüm temaları: 9 kademe × ≥8, şekil değişimi, geçerli parçalar', () => {
  const allNames = [];
  for (const tier of TIERS) {
    const list = T.costumeThemes[tier];
    assert.ok(Array.isArray(list) && list.length >= 8, tier);
    for (const th of list) {
      const w = tier + ':' + th.names[0];
      assert.ok(th.names.length >= 2 && th.desc.length > 10, w);
      allNames.push(...th.names);
      const m = th.model || {};
      assert.ok(m.body || m.heightMul || m.addParts?.length || m.removeParts?.length || m.hair, w + ' şekil değişmiyor');
      if (m.body) assert.ok(BODIES.has(m.body));
      if (m.heightMul) assert.ok(m.heightMul >= 0.8 && m.heightMul <= 1.3);
      if (m.hair) assert.ok(HAIR.has(m.hair));
      for (const p of m.addParts || []) { assert.ok(PARTS.has(p.type), w + ' part ' + p.type); assert.ok(partColor(p.color), w + ' color'); }
      for (const p of m.removeParts || []) assert.ok(PARTS.has(p), w + ' remove ' + p);
      for (const v of Object.values(m.colors || {})) assert.ok(colorRef(v), w + ' color ' + v);
      if (th.fxColor) assert.ok(colorRef(th.fxColor));
      if (th.anim) assert.ok(STYLES.has(th.anim));
      assert.ok(!('anim' in m), w + ' anim model içinde olmamalı');
      assert.ok(th.bonus && Object.keys(th.bonus).length >= 1, w + ' bonus');
      if (tier === 'animasyonlu') assert.ok((m.addParts || []).some((p) => ANIMATED_FX.has(p.type)), w + ' animasyonlu fx yok');
    }
  }
  assert.equal(new Set(allNames).size, allNames.length, 'tekrarlı kostüm adı');
});

test('biyografiler ve replikler', () => {
  assert.ok(T.bios.length >= 30);
  for (const b of T.bios) assert.ok(b.includes('{name}') && b.includes('{epithet}'), b.slice(0, 30));
  assert.equal(new Set(T.bios).size, T.bios.length);
  assert.ok(T.lines.intro.length >= 12 && T.lines.ult.length >= 12 && T.lines.victory.length >= 12 && T.lines.hurt.length >= 8);
});

test('traits.js mevcutsa TRAIT_IDS ile uyumlu', async () => {
  let mod = null;
  try { mod = await import('../src/combat/traits.js'); } catch { /* henüz yok */ }
  if (!mod?.TRAIT_IDS) return;
  for (const t of T.traits) assert.ok(mod.TRAIT_IDS.includes(t), 'traits.js içinde yok: ' + t);
});
