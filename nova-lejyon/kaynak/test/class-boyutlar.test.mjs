// node --test test/class-boyutlar.test.mjs — ClassTemplate şema testi: src/gen/classes/boyutlar.js (CONTRACT_V2.md §1)
import test from 'node:test';
import assert from 'node:assert/strict';
import T from '../src/gen/classes/boyutlar.js';

const V1_PARTS = [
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
const V2_PARTS = [
  'helmet_knight', 'helmet_bug', 'helmet_tech_full', 'mask_oni', 'mask_plague', 'mask_crystal', 'visor_band', 'crown_spikes',
  'crown_halo_double', 'horns_ram', 'horns_long', 'ears_elf', 'third_eye', 'head_fins', 'tentacle_crown', 'skull_helm', 'hat_wizard', 'hood_tech',
  'armor_heavy', 'armor_light', 'chest_runes', 'chest_core_tri', 'shoulder_wings', 'shoulder_crystal', 'cape_tattered', 'cape_long', 'cloak_feather',
  'sash', 'harness', 'quiver', 'sheath_back', 'wings_bat', 'wings_crystal', 'wings_butterfly', 'wings_mech2', 'tail_scorpion', 'tail_crystal',
  'back_ring', 'back_portal', 'spikes_back', 'tabard', 'scarf_long', 'tubes_back',
  'claws_energy', 'arm_shield', 'arm_drill', 'gauntlet_big', 'bracers_rune', 'leg_armor', 'boots_wing', 'boots_spike', 'roller_boots', 'tentacle_arms',
  'hammer', 'mace', 'halberd', 'trident', 'chakram', 'twin_blades', 'energy_bow', 'sniper', 'gatling', 'cannon_shoulder', 'wand',
  'tome_floating', 'lantern', 'fan_blades', 'scythe_double', 'gun_blade', 'shield_tower', 'shield_energy',
  'fx_fire_aura', 'fx_ice_aura', 'fx_void_aura', 'fx_light_rays', 'fx_leaves', 'fx_bubbles', 'fx_glitch', 'fx_sparks', 'fx_smoke_trail', 'fx_rings',
  'fx_petals', 'fx_code_rain', 'fx_ember_float', 'fx_star_crown',
];
const PART_TYPES = new Set([...V1_PARTS, ...V2_PARTS]);
const HAIR = ['short', 'long', 'ponytail', 'spiky', 'braid', 'mane', 'tendrils', 'bun', 'mohawk', 'afro', 'bald'];
const SKILL_TYPES = ['dash', 'leap', 'aoe', 'cone', 'projectile', 'beam', 'storm', 'pull', 'vortex', 'zone', 'summon', 'buff', 'heal', 'shield',
  'teleport', 'timestop', 'transform', 'barrage',
  'chain', 'ricochet', 'clone', 'blink_strike', 'wall', 'mine', 'rain', 'orbit', 'charge_shot', 'air_launch', 'ground_spike', 'mark', 'drain',
  'taunt', 'reflect', 'revive', 'whirl', 'shockwave', 'portal', 'time_rewind', 'fly_dive', 'beam_sweep'];
// zorunlu parametre anahtarları (CONTRACT.md + CONTRACT_V2.md §3)
const REQ_PARAMS = {
  dash: ['dist', 'width'], leap: ['dist', 'radius'], aoe: ['radius'], cone: ['range', 'arc'], projectile: ['count', 'spread', 'speed', 'kind'],
  beam: ['length', 'width', 'duration', 'ticks'], storm: ['radius', 'strikes', 'interval'], pull: ['range', 'radius'],
  vortex: ['radius', 'duration', 'pull'], zone: ['radius', 'duration', 'ticks'], summon: ['count', 'duration', 'unit'],
  buff: ['stat', 'value', 'duration'], heal: ['amount'], shield: ['amount', 'duration'], teleport: ['dist'], timestop: ['radius', 'duration'],
  transform: ['duration'], barrage: ['count', 'radius', 'interval'],
  chain: ['jumps', 'range', 'decay'], ricochet: ['bounces', 'speed'], clone: ['count', 'duration'], blink_strike: ['hits', 'range'],
  wall: ['length', 'duration'], mine: ['count', 'radius', 'arm'], rain: ['radius', 'count', 'duration'], orbit: ['count', 'radius', 'duration'],
  charge_shot: ['charge', 'width', 'length'], air_launch: ['radius', 'height'], ground_spike: ['count', 'length'], mark: ['duration', 'detonate'],
  drain: ['radius', 'duration', 'lifesteal'], taunt: ['radius', 'duration'], reflect: ['duration', 'frac'], revive: ['hp'],
  whirl: ['radius', 'duration', 'move'], shockwave: ['length', 'width', 'speed'], portal: ['dist', 'count'], time_rewind: ['seconds'],
  fly_dive: ['height', 'radius'], beam_sweep: ['length', 'width', 'arc', 'duration'],
};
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
const ROLES = ['savasci', 'nisanci', 'tank', 'buyucu', 'destek'];
const COLOR_KEYS = ['primary', 'secondary', 'accent', 'glow', 'skin', 'hair'];
const STAT_KEYS = ['atk', 'crit', 'def', 'hp', 'spd'];
const TIERS = ['gelismis', 'efsanevi', 'kozmik', 'alt_evren', 'gelecek', 'gecmis', 'etkinlik', 'animasyonlu', 'gizli'];
const ANIMATED_FX = new Set(['fx_glitch', 'fx_rings', 'runes_orbit', 'orbit_orbs', 'electric_arcs', 'fx_code_rain', 'back_portal', 'plates_orbit',
  'stars_sparkle', 'fx_smoke_trail', 'fx_petals', 'fx_ember_float', 'crystal_shards', 'fx_void_aura', 'fx_star_crown', 'fx_sparks', 'aura', 'clock_halo']);
const TRAIT_IDS = ['can_emici', 'kritik_zincir', 'kombo_patlamasi', 'kacis_yenileme', 'kacis_kalkani', 'olumden_cagri', 'yanik_yigini', 'buz_kirici',
  'ofke_modu', 'diken_zirh', 'infaz', 'sogutma_iadesi', 'takim_sifasi', 'yorunge_bicaklari', 'cift_ziplama_sok', 'gok_gurultusu', 'golge_adim',
  'isik_kalkani', 'zaman_yankisi', 'kristal_buyume', 'zehirli_darbe', 'kanama', 'sersemletici_son', 'hizlanan_kombo', 'enerji_birikimi', 'yikici_agir',
  'savunma_durusu', 'mukemmel_savusturma', 'karsi_saldiri', 'hayalet_klon', 'girdap_cekim', 'elektrik_alani', 'ates_izi', 'buz_izi', 'yildiz_tozu',
  'bosluk_yarasi', 'kutsal_isik', 'ruh_emme', 'demir_irade', 'son_nefes', 'avci_isareti', 'cifte_vurus', 'yankili_yetenek', 'mermi_yagmuru',
  'drone_destek', 'taret_kurucu', 'sifaci_ruh', 'kalkan_paylasimi', 'hiz_rüzgari', 'yercekimi_ezme', 'portal_kacis', 'ikinci_sans', 'ofkeli_ulti',
  'sessizlestirici', 'mana_seli', 'cikis_saldirisi', 'giris_patlamasi', 'sert_deri', 'geri_tepme', 'kaos_zarı'];
const HEX = /^#[0-9a-fA-F]{6}$/;
const COLOR_EXPR = /^(#[0-9a-fA-F]{6}|hue:[+-]\d+(\.\d+)?|light:[+-]\d+(\.\d+)?|swap:(primary|secondary|accent|glow|skin|hair))$/;
const BANNED = /marvel|avenger|x-men|spider|iron ?man|thor|hulk|wolverine|deadpool|thanos|doom|galactus|beyonder|stark|asgard|mjolnir|wakanda|vibranium|groot|magneto|jarvis|hydra|loki|strange|tardis|rick|morty/i;
const TR = /[çğıöşüÇĞİÖŞÜ]/;

const inRange = (v, lo, hi) => typeof v === 'number' && Number.isFinite(v) && v >= lo && v <= hi;
const range2 = (r, lo, hi, w) => {
  assert.ok(Array.isArray(r) && r.length === 2, `${w}: [min,max] bekleniyor`);
  assert.ok(inRange(r[0], lo, hi) && inRange(r[1], lo, hi) && r[0] <= r[1], `${w}: ${JSON.stringify(r)} ∉ [${lo},${hi}]`);
};
const allText = JSON.stringify(T);

function checkHit(h, w) {
  assert.ok(inRange(h.dmg, 0.5, 3.2), `${w} dmg ${h.dmg}`);
  assert.ok(inRange(h.range, 1.6, 14), `${w} range`);
  assert.ok(inRange(h.arc, 0, 360), `${w} arc`);
  assert.ok(HIT_ANIMS.includes(h.anim), `${w} anim ${h.anim}`);
  if (h.fx) assert.ok(FX.includes(h.fx), `${w} fx ${h.fx}`);
  if (h.sfx) assert.ok(SFX.includes(h.sfx), `${w} sfx ${h.sfx}`);
  if (h.knock != null) assert.ok(inRange(h.knock, 0, 8), `${w} knock`);
  if (h.proj) {
    assert.ok(PROJ_KINDS.includes(h.proj.kind), `${w} proj kind`);
    assert.match(h.proj.color, HEX, `${w} proj color`);
    assert.ok(inRange(h.proj.speed, 5, 60) && inRange(h.proj.size, 0.05, 1.5), `${w} proj speed/size`);
  }
}
function checkPart(p, w) {
  assert.ok(PART_TYPES.has(p.type), `${w}: bilinmeyen parça ${p.type}`);
  if (p.color) assert.ok(COLOR_KEYS.includes(p.color) || HEX.test(p.color), `${w}: renk ${p.color}`);
  if (p.side) assert.ok(['L', 'R', 'both'].includes(p.side), `${w}: side`);
  if (p.size != null) assert.ok(inRange(p.size, 0.5, 2), `${w}: size`);
}
function checkSkill(s, ult) {
  const w = s.id;
  assert.ok(Array.isArray(s.names) && s.names.length >= 3 && s.names.every(n => typeof n === 'string' && n.length >= 3), `${w}: names ≥3`);
  assert.equal(new Set(s.names).size, s.names.length, `${w}: names tekrar`);
  assert.ok(typeof s.desc === 'string' && s.desc.length >= 30, `${w}: desc`);
  if (ult) assert.ok(s.desc.startsWith('ULTİ:'), `${w}: ulti açıklaması ULTİ: ile başlamalı`);
  assert.ok(SKILL_TYPES.includes(s.type), `${w}: type ${s.type}`);
  if (ult) { range2(s.cd, 18, 30, `${w}.cd`); range2(s.power, 5, 9, `${w}.power`); }
  else { range2(s.cd, 5, 12, `${w}.cd`); range2(s.power, 1.5, 9, `${w}.power`); }
  assert.ok(SKILL_ANIMS.includes(s.anim), `${w}: anim ${s.anim}`);
  assert.ok(FX.includes(s.fx) || s.fx === '{element}', `${w}: fx ${s.fx}`);
  assert.ok(SFX.includes(s.sfx), `${w}: sfx ${s.sfx}`);
  if (s.color) assert.ok(HEX.test(s.color) || s.color === '{element}', `${w}: color`);
  if (s.element) assert.ok(ELEMENTS.includes(s.element) || s.element === '{hero}', `${w}: element`);
  if (s.status) {
    assert.ok(STATUSES.includes(s.status.id), `${w}: status ${s.status.id}`);
    assert.ok(inRange(s.status.chance, 0, 1) && inRange(s.status.time, 0.1, 10), `${w}: status chance/time`);
  }
  assert.ok(s.params && typeof s.params === 'object', `${w}: params`);
  for (const k of REQ_PARAMS[s.type]) assert.ok(k in s.params, `${w}: params.${k} eksik (${s.type})`);
  for (const [k, v] of Object.entries(s.params)) {
    if (Array.isArray(v)) {
      assert.equal(v.length, 2, `${w}.${k}`);
      assert.ok(v.every(x => typeof x === 'number' && Number.isFinite(x)) && v[0] <= v[1], `${w}.${k} aralık`);
    } else assert.ok(['number', 'boolean', 'string', 'object'].includes(typeof v) && v !== null, `${w}.${k} tip`);
  }
  if (s.type === 'teleport' && s.params.then) {
    assert.ok(SKILL_TYPES.includes(s.params.then.type), `${w}: then.type`);
    for (const k of REQ_PARAMS[s.params.then.type]) assert.ok(k in s.params.then, `${w}: then.${k} eksik`);
  }
  if (s.type === 'summon') assert.ok(['wolf', 'turret', 'drone', 'clone', 'crystal'].includes(s.params.unit.kind), `${w}: unit.kind`);
}

test('temel alanlar', () => {
  assert.equal(T.id, 'boyutlar');
  assert.equal(T.name, 'Boyutlar Arası');
  assert.ok(T.desc.length > 40 && TR.test(T.desc));
  assert.match(T.color, HEX);
  assert.ok(typeof T.emblem === 'string' && /^M[\d\s.,MmLlAaZzHhVvCcQq-]+$/.test(T.emblem), 'emblem path');
  assert.deepEqual(Object.keys(T.roles).sort(), [...ROLES].sort());
  assert.ok(Object.values(T.roles).every(v => v >= 0) && Object.values(T.roles).some(v => v > 0));
  assert.ok(['fiziksel', 'enerji', 'mix'].includes(T.attackType));
  range2(T.stats.hp, 700, 1800, 'hp'); range2(T.stats.atk, 70, 170, 'atk'); range2(T.stats.def, 30, 120, 'def');
  range2(T.stats.crit, 3, 25, 'crit'); range2(T.stats.spd, 5, 8, 'spd');
  assert.ok(T.elements.length >= 3 && T.elements.every(e => ELEMENTS.includes(e)));
  assert.ok(T.elements.includes('void') && T.elements.includes('time'));
});

test('isimler: sayılar, tekillik, ≥600 kombinasyon', () => {
  const { first, last, epithets } = T.names;
  assert.ok(first.length >= 80, `first ${first.length}`);
  assert.ok(last.length >= 60, `last ${last.length}`);
  assert.ok(epithets.length >= 50, `epithets ${epithets.length}`);
  for (const l of [first, last, epithets]) {
    assert.equal(new Set(l).size, l.length, 'tekrar eden isim');
    assert.ok(l.every(n => typeof n === 'string' && n.trim() === n && n.length >= 2));
  }
  assert.ok(first.length * last.length >= 600);
  assert.ok(!BANNED.test([...first, ...last, ...epithets].join(' ')), 'yasaklı isim');
});

test('paletler ve gövdeler', () => {
  assert.ok(T.palettes.length >= 30);
  for (const p of T.palettes) for (const k of COLOR_KEYS) assert.match(p[k], HEX, `palet ${k}`);
  assert.equal(new Set(T.palettes.map(p => p.primary + p.accent + p.glow)).size, T.palettes.length, 'palet tekrar');
  assert.ok(T.bodies.length >= 3);
  for (const b of T.bodies) { assert.ok(BODIES.includes(b.body)); range2(b.height, 1.6, 3.2, 'height'); assert.ok(b.w > 0); }
  assert.ok(T.anims.length >= 3 && T.anims.every(a => ANIMS.includes(a)));
});

test('parça havuzları yalnızca bilinen tipler', () => {
  for (const slot of ['head', 'torso', 'arms', 'legs', 'weapons', 'fx']) {
    assert.ok(T.parts[slot].length >= 5, slot);
    for (const t of T.parts[slot]) assert.ok(PART_TYPES.has(t), `${slot}: ${t}`);
  }
  assert.ok(T.parts.hair.every(h => HAIR.includes(h)));
});

test('kombolar, ağır ve hava saldırıları', () => {
  assert.ok(T.combos.length >= 10);
  T.combos.forEach((c, i) => {
    assert.ok(c.length >= 3 && c.length <= 5, `combo ${i} uzunluk`);
    c.forEach((h, j) => checkHit(h, `combo${i}.${j}`));
    const last = c[c.length - 1].dmg;
    assert.ok(c.slice(0, -1).every(h => h.dmg < last), `combo ${i}: son vuruş en güçlü olmalı`);
  });
  assert.ok(T.heavies.length >= 6); T.heavies.forEach((h, i) => { checkHit(h, `heavy${i}`); assert.ok(h.dmg >= 2, 'ağır vuruş güçlü olmalı'); });
  assert.ok(T.airs.length >= 4); T.airs.forEach((h, i) => checkHit(h, `air${i}`));
});

test('yetenekler ve ultiler: sayılar, enumlar, aralıklar, bo_ önekli tekil id', () => {
  assert.ok(T.skills.length >= 40, `skills ${T.skills.length}`);
  assert.ok(T.ults.length >= 16, `ults ${T.ults.length}`);
  T.skills.forEach(s => checkSkill(s, false));
  T.ults.forEach(s => checkSkill(s, true));
  const ids = [...T.skills, ...T.ults].map(s => s.id);
  assert.equal(new Set(ids).size, ids.length, 'tekrar eden yetenek id');
  assert.ok(ids.every(id => /^bo_[a-z0-9_]+$/.test(id)), 'id öneki bo_');
  const allNames = [...T.skills, ...T.ults].flatMap(s => s.names);
  assert.equal(new Set(allNames).size, allNames.length, 'yetenek adları sınıf içinde tekil olmalı');
  // sınıf kimliği: portal / zaman geri sarma / ışınlanma / klon yoğun kullanılmalı
  const count = t => [...T.skills, ...T.ults].filter(s => s.type === t).length;
  for (const t of ['portal', 'time_rewind', 'teleport', 'clone']) assert.ok(count(t) >= 2, `${t} az`);
  assert.ok(new Set(T.skills.map(s => s.type)).size >= 25, 'yetenek tipi çeşitliliği');
  assert.ok(new Set(T.ults.map(s => s.type)).size >= 14, 'ulti tipi çeşitliliği');
});

test('özellikler ve pasifler', () => {
  assert.ok(T.traits.length >= 12);
  assert.equal(new Set(T.traits).size, T.traits.length);
  for (const t of T.traits) assert.ok(TRAIT_IDS.includes(t), `trait ${t}`);
  assert.ok(T.passives.length >= 15);
  for (const p of T.passives) {
    assert.ok(typeof p.name === 'string' && p.name.length >= 3 && typeof p.desc === 'string' && p.desc.length > 10, 'pasif metni');
    const keys = Object.keys(p.stat);
    assert.ok(keys.length >= 1 && keys.every(k => STAT_KEYS.includes(k)));
    for (const k of keys) assert.ok(k === 'crit' ? inRange(p.stat[k], 1, 10) : inRange(p.stat[k], 0.01, 0.15), `pasif ${p.name} ${k}`);
  }
  assert.equal(new Set(T.passives.map(p => p.name)).size, T.passives.length);
});

test('ses ve konuşma profilleri', () => {
  assert.ok(T.sfx.timbres.length >= 3); range2(T.sfx.pitch, 0.3, 3, 'sfx.pitch');
  range2(T.voice.pitch, 0.3, 2, 'voice.pitch'); range2(T.voice.rate, 0.5, 2, 'voice.rate');
});

test('kostüm temaları: 9 katman × ≥8, geçerli model', () => {
  const seen = new Set();
  for (const tier of TIERS) {
    const list = T.costumeThemes[tier];
    assert.ok(Array.isArray(list) && list.length >= 8, `${tier}: ${list && list.length}`);
    for (const th of list) {
      const w = `${tier}/${th.names[0]}`;
      assert.ok(th.names.length >= 2 && th.names.every(n => typeof n === 'string' && n.length >= 3), w);
      for (const n of th.names) { assert.ok(!seen.has(n), `tema adı tekrar: ${n}`); seen.add(n); }
      assert.ok(typeof th.desc === 'string' && th.desc.length >= 15, `${w} desc`);
      const m = th.model;
      assert.ok(m && typeof m === 'object', `${w} model`);
      // şekil değişikliği zorunlu: yeni parça, gövde veya saç
      assert.ok((m.addParts && m.addParts.length) || m.body || m.hair || m.removeParts, `${w}: şekil değişmiyor`);
      if (m.body) assert.ok(BODIES.includes(m.body), `${w} body`);
      if (m.heightMul != null) assert.ok(inRange(m.heightMul, 0.8, 1.3), `${w} heightMul`);
      if (m.hair) assert.ok(HAIR.includes(m.hair), `${w} hair`);
      (m.addParts || []).forEach(p => checkPart(p, w));
      (m.removeParts || []).forEach(t => assert.ok(PART_TYPES.has(t), `${w} removeParts`));
      if (m.colors) for (const [k, v] of Object.entries(m.colors)) {
        assert.ok(COLOR_KEYS.includes(k), `${w} renk anahtarı ${k}`);
        assert.match(v, COLOR_EXPR, `${w} renk ifadesi ${v}`);
      }
      if (th.fxColor) assert.match(th.fxColor, /^(#[0-9a-fA-F]{6}|hue:[+-]\d+)$/, `${w} fxColor`);
      if (th.anim) assert.ok(ANIMS.includes(th.anim), `${w} anim`);
      if (th.sfxTimbre) assert.ok(typeof th.sfxTimbre === 'string');
      assert.ok(th.bonus && Object.keys(th.bonus).every(k => STAT_KEYS.includes(k)), `${w} bonus`);
      for (const [k, v] of Object.entries(th.bonus)) assert.ok(k === 'crit' ? inRange(v, 1, 6) : inRange(v, 0.01, 0.1), `${w} bonus ${k}`);
      if (tier === 'animasyonlu') {
        const n = (m.addParts || []).filter(p => ANIMATED_FX.has(p.type)).length;
        assert.ok(n >= 2, `${w}: animasyonlu kostüm ≥2 animasyonlu fx parçası içermeli`);
      }
    }
  }
});

test('biyografiler ve replikler', () => {
  assert.ok(T.bios.length >= 30);
  for (const b of T.bios) assert.ok(b.includes('{name}') && b.includes('{epithet}') && b.length > 60, `bio: ${b.slice(0, 40)}`);
  assert.equal(new Set(T.bios).size, T.bios.length);
  const L = T.lines;
  assert.ok(L.intro.length >= 12 && L.ult.length >= 12 && L.victory.length >= 12 && L.hurt.length >= 8);
  for (const k of ['intro', 'ult', 'victory', 'hurt']) assert.equal(new Set(L[k]).size, L[k].length, `lines.${k} tekrar`);
});

test('özgün içerik ve Türkçe metin', () => {
  assert.ok(!BANNED.test(allText), 'yasaklı franchise adı');
  assert.ok(TR.test(T.skills.map(s => s.desc).join(' ')));
  assert.ok(!/TODO|lorem|placeholder/i.test(allText));
});

test('imza alanı: ~167 kahraman için yeterli benzersiz kit', () => {
  // combo#|3 skill|ult|trait|anim|element — en az 2000 farklı kombinasyon (167'nin çok üstü)
  const n = T.combos.length * T.skills.length * (T.skills.length - 1) * (T.skills.length - 2) / 6 * T.ults.length * T.traits.length * T.anims.length * T.elements.length;
  assert.ok(n > 1e6);
  // basit deterministik örnekleme ile 167 kitin hepsinin farklı olabildiğini göster
  const sigs = new Set();
  for (let i = 0; i < 167; i++) {
    const s = [i % T.skills.length, (i * 7 + 3) % T.skills.length, (i * 13 + 11) % T.skills.length].sort((a, b) => a - b).join(',');
    sigs.add(`${i % T.combos.length}|${s}|${i % T.ults.length}|${(i * 5) % T.traits.length}|${i % T.anims.length}|${(i * 3) % T.elements.length}`);
  }
  assert.equal(sigs.size, 167);
});

test('import yan etkisiz ve dondurulabilir saf veri', () => {
  const copy = JSON.parse(JSON.stringify(T));
  assert.deepEqual(copy.skills.length, T.skills.length);
  assert.equal(typeof T, 'object');
});
