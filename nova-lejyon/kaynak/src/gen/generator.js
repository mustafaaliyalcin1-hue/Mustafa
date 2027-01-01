// NOVA LEJYON v2 — deterministic generator of the 2000 generated heroes g0001..g2000 (owner: gen-core).
// CONTRACT_V2.md §1. Pure data, Node-safe, no DOM, never throws at import.
//
// Exports
//   GEN_COUNT (2000), CLASS_IDS (12, contract order), CLASS_NAMES, RARITY_NAMES {1..6}, RARITY_MULT, SHARD_COST
//   classOf(indexOrId) → cls · rarityOf(indexOrId) → 1..6 · heroIndex('g0001') → 0
//   genHero(index 0..1999) → Hero (same object as generateAll()[index]) · generateAll() → Hero[] (cached)
//   getTemplate(cls) → normalized ClassTemplate (defaults filled) · templateStatus() → {cls: 'real'|'fallback'|'injected'}
//   validateGenerated(list?, {costumes?}) → { ok, errors[], count, byClass, byRarity }
//   VALID { PARTS, PART_SLOT, WEAPONS, HAIR, SKILL_TYPES, SKILL_ANIMS, HIT_ANIMS, ANIM_STYLES, BODIES, ROLES, FX, SFX,
//           ELEMENTS, TRAITS, STATUSES, PROJ_KINDS } (Sets) · ELEMENT_INFO {id:{name, color}}
//   signatureOf(parts) → 'combo#|skillTpl,skillTpl,skillTpl|ultTpl|trait|anim|element'
//   __setTemplates(map|null) — test hook: replace class templates ({cls: template}); null = back to the real files.
//
// Hero = v1 Hero schema + { cls, gen:true, genIndex, rarity 1..6, trait, element, heavy, air, move{fly,teleport,airDash},
//   sfx{timbre,pitch,signature}, voice{pitch,rate}, lines{intro,ult,victory,hurt}, signature } · model.hair = HairStyle.
// `costumes` is a lazy, cached getter (built by ./costumes.js makeCostumes, local fallback otherwise).
// Skill ids are the template ids (unique within a hero); skills also carry `tpl` (template id) and `element`.

import { ROSTER } from '../data/roster.js';
import { seeded, hashStr } from '../core/util.js';
import * as CM from '../data/classmap.js';
import * as N from './names.js';
import * as K from './kits.js';
import * as CO from './costumes.js';
import * as C_kozmik from './classes/kozmik.js';
import * as C_tanrisal from './classes/tanrisal.js';
import * as C_efsanevi from './classes/efsanevi.js';
import * as C_superguclu from './classes/superguclu.js';
import * as C_teknolojik from './classes/teknolojik.js';
import * as C_buyucu from './classes/buyucu.js';
import * as C_mutant from './classes/mutant.js';
import * as C_uzayli from './classes/uzayli.js';
import * as C_boyutlar from './classes/boyutlar.js';
import * as C_savasci from './classes/savasci.js';
import * as C_destek from './classes/destek.js';
import * as C_hiz from './classes/hiz.js';

const CLASS_MODULES = {
  kozmik: C_kozmik, tanrisal: C_tanrisal, efsanevi: C_efsanevi, superguclu: C_superguclu, teknolojik: C_teknolojik,
  buyucu: C_buyucu, mutant: C_mutant, uzayli: C_uzayli, boyutlar: C_boyutlar, savasci: C_savasci, destek: C_destek, hiz: C_hiz,
};

// ============================================================================ constants
export const GEN_COUNT = 2000;
export const CLASS_IDS = Object.freeze(['kozmik', 'tanrisal', 'efsanevi', 'superguclu', 'teknolojik', 'buyucu', 'mutant',
  'uzayli', 'boyutlar', 'savasci', 'destek', 'hiz']);
export const CLASS_NAMES = Object.freeze({
  kozmik: 'Kozmik', tanrisal: 'Tanrısal', efsanevi: 'Efsanevi', superguclu: 'Süper Güçlü', teknolojik: 'Teknolojik',
  buyucu: 'Büyücü', mutant: 'Mutant', uzayli: 'Uzaylı', boyutlar: 'Boyutlar Arası', savasci: 'Savaşçı', destek: 'Destek', hiz: 'Hız Uzmanı',
});
export const RARITY_NAMES = Object.freeze({ 1: 'Yaygın', 2: 'Nadir', 3: 'Epik', 4: 'Efsanevi', 5: 'Mitik', 6: 'Kozmik' });
export const RARITY_MULT = Object.freeze({ 1: 1, 2: 1.12, 3: 1.25, 4: 1.4, 5: 1.6, 6: 1.85 });
export const SHARD_COST = Object.freeze({ 1: 20, 2: 30, 3: 45, 4: 65, 5: 100, 6: 160 });
const RARITY_COUNTS = [0, 600, 520, 400, 260, 160, 60]; // 30/26/20/13/8/3 % of 2000

const PART_SLOT = {
  head: ['helmet_full', 'helmet_visor', 'helmet_wolf', 'helmet_samurai', 'mask_eye', 'mask_full', 'mask_grin', 'hood', 'crown',
    'horns', 'halo', 'clock_halo', 'antenna', 'fox_ears', 'hair_long', 'hair_spiky', 'hair_bun', 'beard', 'goggles', 'flame_head',
    'crystal_head', 'helmet_knight', 'helmet_bug', 'helmet_tech_full', 'mask_oni', 'mask_plague', 'mask_crystal', 'visor_band',
    'crown_spikes', 'crown_halo_double', 'horns_ram', 'horns_long', 'ears_elf', 'third_eye', 'head_fins', 'tentacle_crown',
    'skull_helm', 'hat_wizard', 'hood_tech'],
  torso: ['chest_plate', 'chest_gem', 'shoulder_pads', 'shoulder_spikes', 'shoulder_rockets', 'cape', 'cape_holo', 'wing_cape',
    'scarf', 'belt', 'backpack', 'jetpack', 'wings_mech', 'wings_feather', 'wings_energy', 'tail', 'fur_collar', 'spine_crystals',
    'lab_coat', 'robe', 'samurai_armor', 'plates_orbit', 'nebula_body', 'armor_heavy', 'armor_light', 'chest_runes',
    'chest_core_tri', 'shoulder_wings', 'shoulder_crystal', 'cape_tattered', 'cape_long', 'cloak_feather', 'sash', 'harness',
    'quiver', 'sheath_back', 'wings_bat', 'wings_crystal', 'wings_butterfly', 'wings_mech2', 'tail_scorpion', 'tail_crystal',
    'back_ring', 'back_portal', 'spikes_back', 'tabard', 'scarf_long', 'tubes_back'],
  arms: ['gauntlets', 'boxing_gloves', 'bracers', 'arm_cannon', 'rope_launchers', 'claws_energy', 'arm_shield', 'arm_drill',
    'gauntlet_big', 'bracers_rune', 'tentacle_arms'],
  legs: ['boots_armored', 'jet_boots', 'greaves', 'knee_spikes', 'hoverboard', 'leg_armor', 'boots_wing', 'boots_spike', 'roller_boots'],
  weapons: ['sword', 'katana', 'greatsword', 'void_sword', 'axe', 'glaive', 'spear', 'banner_spear', 'staff', 'time_staff', 'bow',
    'pistol', 'rifle', 'daggers', 'whip', 'chain', 'yoyo', 'disc_shield', 'orb', 'book', 'scythe', 'batons', 'hammer', 'mace',
    'halberd', 'trident', 'chakram', 'twin_blades', 'energy_bow', 'sniper', 'gatling', 'cannon_shoulder', 'wand', 'tome_floating',
    'lantern', 'fan_blades', 'scythe_double', 'gun_blade', 'shield_tower', 'shield_energy'],
  fx: ['eyes_glow', 'glow_lines', 'aura', 'runes_orbit', 'orbit_orbs', 'electric_arcs', 'crystal_shards', 'lava_cracks', 'water_body',
    'light_prism', 'stars_sparkle', 'fx_fire_aura', 'fx_ice_aura', 'fx_void_aura', 'fx_light_rays', 'fx_leaves', 'fx_bubbles',
    'fx_glitch', 'fx_sparks', 'fx_smoke_trail', 'fx_rings', 'fx_petals', 'fx_code_rain', 'fx_ember_float', 'fx_star_crown'],
};
const SLOT_OF = {};
for (const [slot, list] of Object.entries(PART_SLOT)) for (const t of list) SLOT_OF[t] = slot;
const HAIR = ['short', 'long', 'ponytail', 'spiky', 'braid', 'mane', 'tendrils', 'bun', 'mohawk', 'afro', 'bald'];
const SKILL_TYPES = ['dash', 'leap', 'aoe', 'cone', 'projectile', 'beam', 'storm', 'pull', 'vortex', 'zone', 'summon', 'buff', 'heal',
  'shield', 'teleport', 'timestop', 'transform', 'barrage', 'chain', 'ricochet', 'clone', 'blink_strike', 'wall', 'mine', 'rain',
  'orbit', 'charge_shot', 'air_launch', 'ground_spike', 'mark', 'drain', 'taunt', 'reflect', 'revive', 'whirl', 'shockwave',
  'portal', 'time_rewind', 'fly_dive', 'beam_sweep'];
const SKILL_ANIMS = ['cast', 'leap', 'dash', 'spin', 'slam', 'charge', 'shoot', 'beam', 'summon', 'roar'];
const HIT_ANIMS = ['punch', 'kick', 'slash', 'thrust', 'smash', 'shoot', 'cast', 'spin'];
const ANIM_STYLES = ['brawler', 'swords', 'gunner', 'mage', 'acrobat', 'heavy', 'flyer'];
const BODIES = ['slim', 'athletic', 'heavy', 'brute', 'giant', 'cosmic', 'beast', 'robot'];
const ROLES = ['savasci', 'nisanci', 'tank', 'buyucu', 'destek'];
const FX = ['lightning', 'fire', 'ice', 'energy', 'shadow', 'cosmic', 'nature', 'tech', 'water', 'sound', 'light', 'void', 'time',
  'crystal', 'rope', 'chaos', 'physical'];
const SFX = ['hit', 'hit_heavy', 'slash', 'punch', 'kick', 'shoot', 'laser', 'explosion', 'thunder', 'fire', 'ice', 'rope', 'energy',
  'dash', 'jump', 'land', 'whoosh', 'heal', 'shield', 'charge', 'ult', 'roar', 'magic', 'void', 'water', 'sonic', 'crystal', 'metal'];
const PROJ_KINDS = ['bolt', 'orb', 'arrow', 'bullet', 'blade', 'rope'];
const STATUSES = ['burn', 'chill', 'freeze', 'shock', 'wet', 'poison', 'bleed', 'mark', 'weaken', 'armorbreak', 'slow', 'stun',
  'knockup', 'silence'];
const TRAIT_IDS = ['can_emici', 'kritik_zincir', 'kombo_patlamasi', 'kacis_yenileme', 'kacis_kalkani', 'olumden_cagri', 'yanik_yigini',
  'buz_kirici', 'ofke_modu', 'diken_zirh', 'infaz', 'sogutma_iadesi', 'takim_sifasi', 'yorunge_bicaklari', 'cift_ziplama_sok',
  'gok_gurultusu', 'golge_adim', 'isik_kalkani', 'zaman_yankisi', 'kristal_buyume', 'zehirli_darbe', 'kanama', 'sersemletici_son',
  'hizlanan_kombo', 'enerji_birikimi', 'yikici_agir', 'savunma_durusu', 'mukemmel_savusturma', 'karsi_saldiri', 'hayalet_klon',
  'girdap_cekim', 'elektrik_alani', 'ates_izi', 'buz_izi', 'yildiz_tozu', 'bosluk_yarasi', 'kutsal_isik', 'ruh_emme', 'demir_irade',
  'son_nefes', 'avci_isareti', 'cifte_vurus', 'yankili_yetenek', 'mermi_yagmuru', 'drone_destek', 'taret_kurucu', 'sifaci_ruh',
  'kalkan_paylasimi', 'hiz_rüzgari', 'yercekimi_ezme', 'portal_kacis', 'ikinci_sans', 'ofkeli_ulti', 'sessizlestirici', 'mana_seli',
  'cikis_saldirisi', 'giris_patlamasi', 'sert_deri', 'geri_tepme', 'kaos_zarı'];
export const ELEMENT_INFO = Object.freeze({
  fire: { name: 'ateş', color: '#ff6a2b' }, ice: { name: 'buz', color: '#8fdcff' }, lightning: { name: 'yıldırım', color: '#7dd3fc' },
  water: { name: 'su', color: '#38bdf8' }, nature: { name: 'doğa', color: '#4ade80' }, void: { name: 'boşluk', color: '#8b5cf6' },
  light: { name: 'ışık', color: '#fde68a' }, shadow: { name: 'gölge', color: '#6b21a8' }, cosmic: { name: 'kozmik', color: '#e879f9' },
  tech: { name: 'teknoloji', color: '#22d3ee' }, sound: { name: 'ses', color: '#f472b6' }, time: { name: 'zaman', color: '#facc15' },
  crystal: { name: 'kristal', color: '#a5f3fc' }, physical: { name: 'fiziksel', color: '#e5e7eb' }, chaos: { name: 'kaos', color: '#f43f5e' },
  poison: { name: 'zehir', color: '#84cc16' },
});
const ELEMENT_IDS = Object.keys(ELEMENT_INFO);
const FX_OF_ELEMENT = (el) => (el === 'poison' ? 'nature' : FX.includes(el) ? el : 'energy');
const SFX_OF_ELEMENT = { fire: 'fire', ice: 'ice', lightning: 'thunder', water: 'water', nature: 'magic', void: 'void', light: 'magic',
  shadow: 'void', cosmic: 'energy', tech: 'laser', sound: 'sonic', time: 'magic', crystal: 'crystal', physical: 'hit_heavy',
  chaos: 'explosion', poison: 'magic' };

export const VALID = Object.freeze({
  PARTS: new Set(Object.keys(SLOT_OF)), PART_SLOT, WEAPONS: new Set(PART_SLOT.weapons), HAIR: new Set(HAIR),
  SKILL_TYPES: new Set(SKILL_TYPES), SKILL_ANIMS: new Set(SKILL_ANIMS), HIT_ANIMS: new Set(HIT_ANIMS),
  ANIM_STYLES: new Set(ANIM_STYLES), BODIES: new Set(BODIES), ROLES: new Set(ROLES), FX: new Set(FX), SFX: new Set(SFX),
  ELEMENTS: new Set(ELEMENT_IDS), TRAITS: new Set(TRAIT_IDS), STATUSES: new Set(STATUSES), PROJ_KINDS: new Set(PROJ_KINDS),
});

// weapons each animation style can actually swing/aim (keeps the model consistent with the motion)
const ANIM_WEAPONS = {
  brawler: ['batons', 'chain', 'disc_shield', 'shield_energy', 'mace', 'whip', 'yoyo'],
  swords: ['sword', 'katana', 'greatsword', 'void_sword', 'twin_blades', 'daggers', 'gun_blade', 'scythe', 'scythe_double', 'glaive',
    'axe', 'halberd', 'spear', 'trident', 'fan_blades', 'disc_shield', 'shield_energy'],
  gunner: ['pistol', 'rifle', 'sniper', 'gatling', 'cannon_shoulder', 'gun_blade', 'energy_bow', 'bow'],
  mage: ['staff', 'time_staff', 'orb', 'book', 'wand', 'tome_floating', 'lantern'],
  acrobat: ['daggers', 'yoyo', 'whip', 'chakram', 'fan_blades', 'batons', 'bow', 'energy_bow', 'twin_blades', 'chain', 'katana'],
  heavy: ['hammer', 'mace', 'axe', 'greatsword', 'halberd', 'shield_tower', 'banner_spear', 'cannon_shoulder', 'gatling', 'scythe'],
  flyer: ['spear', 'glaive', 'staff', 'orb', 'energy_bow', 'bow', 'trident', 'sword', 'chakram', 'wand', 'banner_spear'],
};
const TWO_HANDED = new Set(['greatsword', 'halberd', 'scythe', 'scythe_double', 'staff', 'time_staff', 'rifle', 'sniper', 'gatling',
  'bow', 'energy_bow', 'hammer', 'spear', 'glaive', 'trident', 'banner_spear']);
const PAIRED = new Set(['daggers', 'twin_blades', 'batons', 'chakram', 'fan_blades']);
const OFFHAND = new Set(['disc_shield', 'shield_tower', 'shield_energy']);
const NOT_HELD = new Set(['cannon_shoulder', 'tome_floating']);
const HAND_COVER = new Set(['boxing_gloves', 'arm_drill', 'claws_energy', 'gauntlet_big', 'tentacle_arms']);
const HIDES_HAIR = new Set(['helmet_full', 'helmet_wolf', 'helmet_samurai', 'mask_full', 'hood', 'flame_head', 'crystal_head',
  'helmet_knight', 'helmet_bug', 'helmet_tech_full', 'skull_helm', 'hat_wizard', 'hood_tech', 'hair_long', 'hair_spiky', 'hair_bun']);
const FLY_PARTS = new Set(['wings_mech', 'wings_feather', 'wings_energy', 'wing_cape', 'jetpack', 'jet_boots', 'hoverboard',
  'wings_bat', 'wings_crystal', 'wings_butterfly', 'wings_mech2', 'shoulder_wings', 'boots_wing']);
const EXCL_GROUPS = [
  ['cape', 'cape_holo', 'wing_cape', 'cape_tattered', 'cape_long', 'cloak_feather', 'lab_coat', 'robe'],
  ['wings_mech', 'wings_feather', 'wings_energy', 'wing_cape', 'wings_bat', 'wings_crystal', 'wings_butterfly', 'wings_mech2', 'shoulder_wings'],
  ['backpack', 'jetpack', 'quiver', 'sheath_back', 'tubes_back', 'back_ring', 'back_portal'],
  ['tail', 'tail_scorpion', 'tail_crystal'],
  ['chest_plate', 'armor_heavy', 'armor_light', 'samurai_armor'],
  ['shoulder_pads', 'shoulder_spikes', 'shoulder_rockets', 'shoulder_crystal'],
  ['scarf', 'scarf_long', 'fur_collar'],
];
// a part may belong to two groups (wing_cape is both a cape and wings)
const inGroups = (t) => EXCL_GROUPS.map((g, i) => g.includes(t) ? i : -1).filter(i => i >= 0);

// ============================================================================ small helpers
const isNum = (v) => typeof v === 'number' && Number.isFinite(v);
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const pickR = (rng, a) => a[Math.floor(rng() * a.length) % a.length];
const r2 = (v) => Math.round(v * 100) / 100;
function rollRange(rng, v, dflt) {
  if (Array.isArray(v) && v.length >= 2 && isNum(v[0]) && isNum(v[1])) {
    const a = Math.min(v[0], v[1]), b = Math.max(v[0], v[1]);
    if (Number.isInteger(a) && Number.isInteger(b)) return a + Math.floor(rng() * (b - a + 1));
    return r2(a + rng() * (b - a));
  }
  if (isNum(v)) return v;
  return dflt;
}
const midRange = (v, d) => Array.isArray(v) && isNum(v[0]) && isNum(v[1]) ? r2((v[0] + v[1]) / 2) : isNum(v) ? v : d;
function weighted(rng, items, wOf) {
  let tot = 0; for (const it of items) tot += Math.max(0, wOf(it) || 0);
  if (tot <= 0) return items[Math.floor(rng() * items.length) % items.length];
  let x = rng() * tot;
  for (const it of items) { x -= Math.max(0, wOf(it) || 0); if (x < 0) return it; }
  return items[items.length - 1];
}
function shuffled(rng, arr) {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); const t = a[i]; a[i] = a[j]; a[j] = t; }
  return a;
}
const pad4 = (n) => String(n).padStart(4, '0');
const isObj = (v) => v && typeof v === 'object' && !Array.isArray(v);
const strArr = (a) => Array.isArray(a) ? a.filter(s => typeof s === 'string' && s.trim()) : [];

// ---- colors
function normHex(c) {
  if (typeof c !== 'string') return null;
  let s = c.trim();
  if (/^#[0-9a-f]{3}$/i.test(s)) s = '#' + s[1] + s[1] + s[2] + s[2] + s[3] + s[3];
  return /^#[0-9a-f]{6}$/i.test(s) ? s.toLowerCase() : null;
}
function hexToHsl(hex) {
  const n = parseInt(hex.slice(1), 16), r = (n >> 16 & 255) / 255, g = (n >> 8 & 255) / 255, b = (n & 255) / 255;
  const mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2;
  let h = 0, s = 0;
  if (mx !== mn) {
    const d = mx - mn; s = l > 0.5 ? d / (2 - mx - mn) : d / (mx + mn);
    h = mx === r ? (g - b) / d + (g < b ? 6 : 0) : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; h *= 60;
  }
  return [h, s, l];
}
function hslToHex(h, s, l) {
  h = ((h % 360) + 360) % 360; s = clamp(s, 0, 1); l = clamp(l, 0, 1);
  const k = (n) => (n + h / 30) % 12, a = s * Math.min(l, 1 - l);
  const f = (n) => l - a * Math.max(-1, Math.min(k(n) - 3, 9 - k(n), 1));
  const to = (x) => Math.round(x * 255).toString(16).padStart(2, '0');
  return '#' + to(f(0)) + to(f(8)) + to(f(4));
}
/** Resolve a theme color op: '#hex' | 'hue:+40' | 'light:+0.2' | 'sat:-0.1' | 'swap:secondary' | slot name. */
function colorOp(op, cur, colors) {
  const hex = normHex(op); if (hex) return hex;
  if (typeof op !== 'string') return cur;
  const m = /^(hue|light|sat|swap):\s*([+-]?[\w.]+)$/.exec(op.trim());
  if (!m) return normHex(colors?.[op]) || cur;
  if (m[1] === 'swap') return normHex(colors?.[m[2]]) || cur;
  const base = normHex(cur) || '#888888', v = parseFloat(m[2]);
  if (!isNum(v)) return base;
  const [h, s, l] = hexToHsl(base);
  if (m[1] === 'hue') return hslToHex(h + v, s, l);
  if (m[1] === 'light') return hslToHex(h, s, l + v);
  return hslToHex(h, s + v, l);
}
const elColor = (el) => normHex(K.ELEMENT_INFO?.[el]?.color) || ELEMENT_INFO[el]?.color || '#9ecbff';
function resolveColor(c, el, fallback) {
  if (c === '{element}' || c === '{hero}') return elColor(el);
  return normHex(c) || fallback || elColor(el);
}
const resolveFx = (fx, el) => (fx === '{element}' || fx === '{hero}') ? FX_OF_ELEMENT(el) : FX.includes(fx) ? fx : FX_OF_ELEMENT(el);
const resolveEl = (e, heroEl) => (e === '{hero}' || e === '{element}' || e == null) ? heroEl : ELEMENT_IDS.includes(e) ? e : heroEl;

// ============================================================================ default (fallback) template content
const H = (dmg, range, arc, anim, extra) => Object.assign({ dmg, range, arc, anim }, extra || {});
const P = (kind, speed = 22, size = 0.24) => ({ proj: { speed, color: '{element}', size, kind } });
const DEFAULT_COMBOS = [
  [H(0.9, 2.2, 90, 'punch', { fx: 'physical', sfx: 'punch' }), H(0.95, 2.2, 90, 'punch', { sfx: 'punch' }), H(1.1, 2.4, 100, 'kick', { sfx: 'kick', knock: 1 }), H(1.8, 2.8, 120, 'smash', { fx: '{element}', sfx: 'hit_heavy', knock: 4 })],
  [H(0.95, 2.8, 110, 'slash', { sfx: 'slash' }), H(1.0, 2.8, 110, 'slash', { sfx: 'slash' }), H(1.15, 3.2, 50, 'thrust', { sfx: 'slash', knock: 2 }), H(1.35, 3.0, 360, 'spin', { fx: '{element}', sfx: 'whoosh' }), H(1.9, 3.4, 140, 'smash', { fx: '{element}', sfx: 'hit_heavy', knock: 5 })],
  [H(0.85, 10, 20, 'shoot', { ...P('bolt'), fx: '{element}', sfx: 'shoot' }), H(0.9, 10, 20, 'shoot', { ...P('bolt'), sfx: 'shoot' }), H(1.0, 10, 20, 'shoot', { ...P('bolt', 24), sfx: 'shoot' }), H(1.7, 11, 25, 'cast', { ...P('orb', 20, 0.5), fx: '{element}', sfx: 'energy', knock: 4 })],
  [H(0.9, 9, 25, 'cast', { ...P('orb', 18, 0.3), fx: '{element}', sfx: 'magic' }), H(0.95, 9, 25, 'cast', { ...P('orb', 18, 0.3), sfx: 'magic' }), H(1.7, 9.5, 30, 'cast', { ...P('orb', 16, 0.55), fx: '{element}', sfx: 'energy', knock: 3 })],
];
const DEFAULT_HEAVIES = [H(2.4, 3.2, 150, 'smash', { fx: '{element}', sfx: 'hit_heavy', knock: 6 }), H(2.2, 11, 25, 'cast', { ...P('orb', 18, 0.7), fx: '{element}', sfx: 'explosion', knock: 5 })];
const DEFAULT_AIRS = [H(1.3, 2.6, 120, 'kick', { fx: '{element}', sfx: 'kick', knock: 2 }), H(1.2, 9, 30, 'shoot', { ...P('bolt'), fx: '{element}', sfx: 'shoot' })];
const ST = (id, names, desc, type, cd, power, anim, params, sfx = 'energy') => ({ id, names, desc, type, cd, power, anim, fx: '{element}', color: '{element}', sfx, params });
const DEFAULT_SKILLS = [
  ST('gn_darbe_halkasi', ['{Element} Halkası', 'Darbe Çemberi', 'Yıkım Halkası'], 'Çevresine {element} enerjisiyle dalga dalga hasar yayar.', 'aoe', [7, 9], [2.8, 3.4], 'spin', { radius: [3.6, 4.6], hits: [2, 3], interval: 0.2 }, 'whoosh'),
  ST('gn_atilim', ['{Element} Atılımı', 'Yıldırım Hamle', 'Kesik Koşu'], 'İleri fırlar ve yolundaki herkese {element} hasarı verir.', 'dash', [6, 8], [2.2, 2.8], 'dash', { dist: [6, 8], width: [1.8, 2.4] }, 'dash'),
  ST('gn_sicrama', ['{Element} Sıçrayışı', 'Gök İnişi', 'Ezici Atlayış'], 'Havaya sıçrar, hedefin üstüne inip {element} şok dalgası yayar.', 'leap', [8, 10], [3.0, 3.6], 'leap', { dist: [6, 9], radius: [3.5, 4.5] }, 'land'),
  ST('gn_koni', ['{Element} Yelpazesi', 'Yarık Dalga', 'Ön Cephe'], 'Önündeki koni alana {element} patlaması savurur.', 'cone', [6, 8], [2.6, 3.2], 'cast', { range: [6, 8], arc: [45, 70], hits: [1, 2] }),
  ST('gn_mermi', ['{Element} Mermileri', 'Yelpaze Atış', 'Üçlü Küre'], 'Yelpaze şeklinde {element} mermileri fırlatır.', 'projectile', [6, 8], [2.4, 3.0], 'shoot', { count: [3, 5], spread: [20, 35], speed: [18, 24], kind: 'orb' }, 'shoot'),
  ST('gn_isin', ['{Element} Işını', 'Delici Hüzme', 'Odak Işın'], 'Önündeki her şeyi delen bir {element} ışını salar.', 'beam', [8, 10], [3.2, 3.8], 'beam', { length: [10, 14], width: [1.4, 2], duration: [1.2, 2], ticks: [5, 8] }, 'laser'),
  ST('gn_alan', ['{Element} Alanı', 'Yakıcı Zemin', 'Tuzak Çember'], 'Yere birkaç saniye süren bir {element} alanı açar; içindeki düşmanlar yavaşlar.', 'zone', [9, 11], [2.6, 3.2], 'cast', { radius: [3.5, 5], duration: [4, 6], ticks: [6, 10], slow: 0.3 }, 'magic'),
  ST('gn_kalkan', ['{Element} Kalkanı', 'Koruma Perdesi', 'Sert Zırh'], 'Kendini can havuzunun bir kısmı kadar hasar emen bir kalkanla sarar.', 'shield', [10, 12], [1.5, 1.5], 'cast', { amount: [0.18, 0.28], duration: [5, 7] }, 'shield'),
  ST('gn_guc', ['Savaş Narası', 'Güç Dalgası', 'Kudret Anı'], 'Birkaç saniyeliğine saldırı gücünü artırır.', 'buff', [10, 12], [1.2, 1.2], 'roar', { stat: 'atk', value: [0.15, 0.25], duration: [6, 8] }, 'roar'),
  ST('gn_sifa', ['Yenilenme', 'Şifa Işığı', 'Toparlanma'], 'Can havuzunun bir bölümünü anında yeniler.', 'heal', [10, 12], [1.2, 1.2], 'cast', { amount: [0.15, 0.25] }, 'heal'),
  ST('gn_cekim', ['{Element} Kancası', 'Çekim Dalgası', 'Toplayıcı'], 'Çevredeki düşmanları kendine çeker ve {element} darbesi vurur.', 'pull', [8, 10], [2.6, 3.2], 'cast', { range: [8, 10], radius: [3, 4] }),
  ST('gn_zincir', ['{Element} Zinciri', 'Sıçrayan Kıvılcım', 'Zincir Darbe'], 'Düşmandan düşmana sıçrayan bir {element} darbesi gönderir.', 'chain', [7, 9], [2.6, 3.2], 'cast', { jumps: [3, 5], range: [5, 7], decay: [0.75, 0.85] }),
  ST('gn_sok', ['{Element} Şok Dalgası', 'Yer Yarığı', 'İleri Dalga'], 'Önüne doğru ilerleyen bir {element} şok dalgası yollar.', 'shockwave', [7, 9], [2.8, 3.4], 'slam', { length: [9, 12], width: [2, 3], speed: [14, 18] }, 'hit_heavy'),
  ST('gn_yagmur', ['{Element} Yağmuru', 'Bombardıman', 'Gök Atışı'], 'Hedef bölgeye art arda {element} mermileri yağdırır.', 'barrage', [8, 10], [3.0, 3.6], 'shoot', { count: [6, 10], radius: [3.5, 4.5], interval: 0.08 }, 'explosion'),
];
const DEFAULT_ULTS = [
  ST('gn_u_firtina', ['{Element} Fırtınası', 'Gök Hükmü', 'Kıyamet Saati'], 'Savaş alanına art arda {element} darbeleri indirir.', 'storm', [22, 26], [7.5, 9], 'roar', { radius: [10, 12], strikes: [14, 20], interval: 0.08 }, 'ult'),
  ST('gn_u_girdap', ['{Element} Girdabı', 'Yutan Çukur', 'Sonsuz Çekim'], 'Düşmanları içine çeken ve öğüten bir {element} girdabı açar.', 'vortex', [22, 26], [7, 8.5], 'cast', { radius: [5, 6], duration: [3, 4], pull: [6, 9] }, 'ult'),
  ST('gn_u_supurme', ['{Element} Süpürmesi', 'Ufuk Kesen', 'Yay Işın'], 'Geniş bir yay boyunca dev bir {element} ışınıyla alanı süpürür.', 'beam_sweep', [22, 28], [7.5, 9], 'beam', { length: [14, 18], width: [2, 3], arc: [90, 140], duration: [2, 3] }, 'ult'),
  ST('gn_u_meteor', ['{Element} Meteorları', 'Gök Taşı Yağmuru', 'Son Yağmur'], 'Geniş bir alana {element} meteorları yağdırır.', 'rain', [24, 28], [8, 9], 'roar', { radius: [8, 10], count: [12, 18], duration: [2.5, 3.5] }, 'ult'),
];
const DEFAULT_PASSIVES = [
  { name: 'Çelik İrade', desc: 'Savunma %10 artar.', stat: { def: 0.1 } }, { name: 'Keskin Göz', desc: 'Kritik şansı 5 artar.', stat: { crit: 5 } },
  { name: 'Savaş Ruhu', desc: 'Saldırı %8 artar.', stat: { atk: 0.08 } }, { name: 'Dayanıklı Beden', desc: 'Can %10 artar.', stat: { hp: 0.1 } },
  { name: 'Çevik Adım', desc: 'Hız %6 artar.', stat: { spd: 0.06 } }, { name: 'Dengeli Güç', desc: 'Saldırı ve can %5 artar.', stat: { atk: 0.05, hp: 0.05 } },
  { name: 'Usta Nişan', desc: 'Kritik şansı 3, saldırı %4 artar.', stat: { crit: 3, atk: 0.04 } }, { name: 'Taş Deri', desc: 'Savunma %6, can %5 artar.', stat: { def: 0.06, hp: 0.05 } },
];
const DEFAULT_LINES = {
  intro: ['{name} sahada!', 'Hazırım. Başlayalım.', '{epithet} geldi!', 'Bu savaşı ben bitireceğim.'],
  ult: ['Gücümün tamamını görün!', 'Şimdi bitti!', 'Bu benim son sözüm!', '{epithet} hükmünü veriyor!'],
  victory: ['Zafer bizim!', 'Kolay oldu.', 'Bir sonraki gelsin.', 'Evren biraz daha güvende.'],
  hurt: ['Ah!', 'Bu acıttı!', 'Henüz bitmedim!', 'Dayan!'],
};
const DEFAULT_BIOS = [
  '{name}, "{epithet}" lakabıyla tanınan bir {class} kahramanıdır. Gücünü {element} enerjisinden alır ve Nova Lejyonu\'nun en zor görevlerinde ön saflarda yer alır.',
  'Çocukluğundan beri sıradışı yeteneklerini saklayan {name}, Karanlık Konsey\'in ilk saldırısında ortaya çıktı. Bugün "{epithet}" adıyla anılıyor.',
  '{name} için savaş bir sanat, {element} ise fırçasıdır. Lejyona katıldığı günden beri tek bir yemine sadık: kimseyi geride bırakmamak.',
];
const DEFAULT_STATS = { hp: [950, 1350], atk: [100, 135], def: [50, 90], crit: [6, 14], spd: [5.6, 6.8] };
const DEFAULT_BODIES = [{ body: 'athletic', height: [1.78, 2.0], w: 4 }, { body: 'slim', height: [1.7, 1.9], w: 3 }, { body: 'heavy', height: [1.95, 2.2], w: 2 }];
const DEFAULT_PARTS = {
  head: ['mask_eye', 'helmet_visor', 'visor_band', 'goggles', 'horns', 'halo', 'crown', 'hood'],
  torso: ['chest_plate', 'shoulder_pads', 'cape', 'belt', 'scarf', 'armor_light', 'sash', 'harness', 'chest_gem'],
  arms: ['gauntlets', 'bracers', 'bracers_rune'], legs: ['boots_armored', 'greaves', 'leg_armor'],
  weapons: ['sword', 'staff', 'pistol', 'daggers', 'spear', 'orb', 'hammer', 'chakram', 'bow'],
  fx: ['eyes_glow', 'glow_lines', 'aura', 'fx_sparks', 'fx_rings'], hair: ['short', 'long', 'ponytail', 'spiky', 'braid', 'bun'],
};

// ============================================================================ hit / skill sanitizers
function sanitizeHit(h) {
  if (!isObj(h)) return null;
  const o = { ...h };
  o.dmg = clamp(isNum(h.dmg) ? h.dmg : 1, 0.3, 3.5);
  o.range = clamp(isNum(h.range) ? h.range : (h.proj ? 9 : 2.4), 1.2, 16);
  o.arc = clamp(isNum(h.arc) ? h.arc : (h.proj ? 25 : 100), 5, 360);
  o.anim = HIT_ANIMS.includes(h.anim) ? h.anim : (h.proj ? 'shoot' : 'punch');
  if (h.proj != null) {
    if (!isObj(h.proj)) delete o.proj;
    else o.proj = { ...h.proj, speed: clamp(isNum(h.proj.speed) ? h.proj.speed : 22, 6, 60), size: clamp(isNum(h.proj.size) ? h.proj.size : 0.25, 0.08, 1.4), kind: PROJ_KINDS.includes(h.proj.kind) ? h.proj.kind : 'bolt', color: h.proj.color ?? '{element}' };
  }
  if (h.knock != null) o.knock = clamp(isNum(h.knock) ? h.knock : 0, 0, 10);
  if (h.sfx != null && !SFX.includes(h.sfx)) o.sfx = o.proj ? 'shoot' : 'hit';
  if (h.status != null && !(isObj(h.status) && STATUSES.includes(h.status.id))) delete o.status;
  return o;
}
function resolveHit(h, el) {
  const o = { ...h };
  if (o.proj) o.proj = { ...o.proj, color: resolveColor(o.proj.color, el) };
  if (o.fx != null) o.fx = resolveFx(o.fx, el);
  if (o.element != null) o.element = resolveEl(o.element, el);
  if (o.status) o.status = { ...o.status };
  return o;
}
const isRangedHits = (hits) => hits.filter(h => h.proj).length * 2 > hits.length;
// Templates keep their raw hit templates (values may be [min,max] ranges, rolled per hero); only structure is checked here.
function sanitizeCombo(c) {
  if (!Array.isArray(c)) return null;
  const hits = c.filter(isObj);
  if (hits.length < 3) return null;
  return hits.slice(0, 5);
}
/** Roll one raw hit template ([min,max] values → numbers) locally. */
function localRollHit(h, rng) {
  const o = {};
  for (const k of Object.keys(h)) {
    const v = h[k];
    if (k === 'proj' && isObj(v)) o.proj = rollParams(rng, v, null);
    else if (Array.isArray(v) && v.length === 2 && isNum(v[0]) && isNum(v[1])) o[k] = rollRange(rng, v);
    else o[k] = v;
  }
  return o;
}
/** Concrete, validated, element-resolved hit from a raw hit template (kits.rollHit when available). */
function rollHitObj(h, rng, el) {
  let o = null;
  try { o = typeof K.rollHit === 'function' ? K.rollHit(h, rng, el) : null; } catch { o = null; }
  if (!isObj(o)) o = localRollHit(h, rng);
  return resolveHit(sanitizeHit(o), el);
}
function rollComboObj(c, rng, el) {
  let hits = null;
  try { hits = typeof K.rollCombo === 'function' ? K.rollCombo(c, rng, el) : null; } catch { hits = null; }
  if (!Array.isArray(hits) || hits.length !== c.length || !hits.every(isObj)) {
    hits = c.map(h => localRollHit(h, rng));
    const last = hits[hits.length - 1], maxPrev = Math.max(...hits.slice(0, -1).map(x => isNum(x.dmg) ? x.dmg : 1));
    if (!isNum(last.dmg) || last.dmg <= maxPrev) last.dmg = r2(maxPrev + 0.25);
  }
  return hits.map(h => resolveHit(sanitizeHit(h), el));
}
function sanitizeSkillTpl(s, ult) {
  if (!isObj(s) || typeof s.id !== 'string' || !SKILL_TYPES.includes(s.type)) return null;
  const names = strArr(s.names).length ? strArr(s.names) : (typeof s.name === 'string' ? [s.name] : [s.id]);
  return { ...s, names, ult: !!ult };
}
function defaultSkillAnim(type) {
  switch (type) {
    case 'dash': case 'blink_strike': return 'dash';
    case 'leap': case 'fly_dive': return 'leap';
    case 'beam': case 'beam_sweep': case 'charge_shot': return 'beam';
    case 'projectile': case 'ricochet': case 'barrage': return 'shoot';
    case 'summon': case 'clone': case 'mine': case 'wall': case 'orbit': return 'summon';
    case 'aoe': case 'whirl': return 'spin';
    case 'shockwave': case 'ground_spike': case 'air_launch': return 'slam';
    case 'taunt': case 'buff': return 'roar';
    case 'transform': return 'charge';
    default: return 'cast';
  }
}
/** Roll params: [min,max] → value; nested objects recurse; '{element}' strings resolve. */
function rollParams(rng, p, el) {
  if (!isObj(p)) return {};
  const o = {};
  for (const k of Object.keys(p)) {
    const v = p[k];
    if (Array.isArray(v) && v.length === 2 && isNum(v[0]) && isNum(v[1])) o[k] = rollRange(rng, v);
    else if (isObj(v)) o[k] = rollParams(rng, v, el);
    else if (v === '{element}' || v === '{hero}') o[k] = el;
    else if (Array.isArray(v)) o[k] = v.slice();
    else o[k] = v;
  }
  return o;
}
const elName = (el) => ELEMENT_INFO[el]?.name || 'enerji';
function localRollSkill(tpl, rng, el, heroName) {
  const vars = { element: elName(el), name: heroName };
  return {
    id: tpl.id, name: N.fillText(pickR(rng, tpl.names), { ...vars, element: N.trUpper1(vars.element) }), desc: N.fillText(tpl.desc || '', vars),
    cd: rollRange(rng, tpl.cd, tpl.ult ? 24 : 8), power: rollRange(rng, tpl.power, tpl.ult ? 8 : 3),
    params: rollParams(rng, tpl.params, el),
  };
}
/** Final, validated Skill object (whatever kits.js returned, every field is made valid). */
function finalizeSkill(s, tpl, ult, el, heroName) {
  const vars = { element: elName(el), name: heroName };
  let name = typeof s?.name === 'string' && s.name.trim() ? s.name : N.fillText(tpl.names[0], vars);
  if (/\{\w+\}/.test(name)) name = N.fillText(name, vars).replace(/\{\w+\}/g, '').trim() || tpl.id;
  let desc = typeof s?.desc === 'string' && s.desc.trim() ? N.fillText(s.desc, vars) : N.fillText(tpl.desc || '', vars);
  if (!desc) desc = name + ': ' + elName(el) + ' gücüyle düşmanlara hasar verir.';
  if (ult && !/^ULT[İI]/i.test(desc)) desc = 'ULTİ: ' + desc;
  const cdD = midRange(tpl.cd, ult ? 24 : 8), pwD = midRange(tpl.power, ult ? 8 : 3);
  const cd = clamp(isNum(s?.cd) ? s.cd : cdD, ult ? 14 : 2, ult ? 40 : 20);
  const power = clamp(isNum(s?.power) ? s.power : pwD, 0.5, 12);
  const type = SKILL_TYPES.includes(s?.type) ? s.type : tpl.type;
  const animIn = s?.anim ?? tpl.anim;
  const anim = SKILL_ANIMS.includes(animIn) ? animIn : defaultSkillAnim(type);
  const fx = resolveFx(FX.includes(s?.fx) ? s.fx : tpl.fx, el);
  const sfxIn = s?.sfx ?? tpl.sfx;
  const sfx = SFX.includes(sfxIn) ? sfxIn : (ult ? 'ult' : SFX_OF_ELEMENT[el] || 'energy');
  const color = resolveColor(normHex(s?.color) || tpl.color, el);
  const element = resolveEl(ELEMENT_IDS.includes(s?.element) ? s.element : tpl.element, el);
  const params = isObj(s?.params) ? s.params : {};
  const out = { id: tpl.id, tpl: tpl.id, name, desc, cd: r2(cd), type, power: r2(power), anim, fx, color, sfx, element, params };
  if (ult) out.ult = true;
  if (typeof s?.detail === 'string' && s.detail) out.detail = s.detail;
  const st = s?.status ?? tpl.status;
  if (isObj(st) && STATUSES.includes(st.id)) {
    out.status = { id: st.id, chance: clamp(isNum(st.chance) ? st.chance : midRange(st.chance, 0.5), 0, 1), time: clamp(isNum(st.time) ? st.time : midRange(st.time, 3), 0.2, 12) };
  }
  return out;
}

// ============================================================================ templates
let injected = null;           // {cls: template} from __setTemplates
const normCache = new Map();   // cls → normalized template
function rawTemplate(cls) {
  if (injected && injected[cls]) return { tpl: injected[cls], src: 'injected' };
  const m = CLASS_MODULES[cls];
  const t = m?.default ?? m?.TEMPLATE ?? m?.CLASS ?? null;
  return isObj(t) ? { tpl: t, src: 'real' } : { tpl: null, src: 'fallback' };
}
function defaultPalettes(baseHex, n = 30) {
  const [h0] = hexToHsl(normHex(baseHex) || '#3b82f6'), out = [];
  const skins = ['#f1d3b8', '#e0b896', '#c99a74', '#a8744f', '#7a5236', '#5a3b26'];
  const hairs = ['#1d1410', '#3b2416', '#7a4a22', '#d8b46a', '#e5e7eb', '#9b1c1c', '#1e3a8a'];
  for (let i = 0; i < n; i++) {
    const h = h0 + ((i * 47) % 120) - 60;
    out.push({ primary: hslToHex(h, 0.55, 0.28 + (i % 3) * 0.06), secondary: hslToHex(h + 180, 0.2, 0.7), accent: hslToHex(h + 40, 0.8, 0.55),
      glow: hslToHex(h + 20, 0.9, 0.65), skin: skins[i % skins.length], hair: hairs[i % hairs.length] });
  }
  return out;
}
function normalizeTemplate(cls) {
  if (normCache.has(cls)) return normCache.get(cls);
  const { tpl: raw, src } = rawTemplate(cls);
  const r = raw || {};
  const color = normHex(r.color) || '#3b82f6';
  const roles = {};
  if (isObj(r.roles)) for (const k of ROLES) if (isNum(r.roles[k]) && r.roles[k] > 0) roles[k] = r.roles[k];
  if (!Object.keys(roles).length) roles.savasci = 1;
  const stats = {};
  for (const k of Object.keys(DEFAULT_STATS)) {
    const v = r.stats?.[k];
    stats[k] = Array.isArray(v) && isNum(v[0]) && isNum(v[1]) ? [Math.min(v[0], v[1]), Math.max(v[0], v[1])] : DEFAULT_STATS[k];
  }
  let elements = strArr(r.elements).filter(e => ELEMENT_IDS.includes(e));
  if (!elements.length) elements = ['physical', 'fire', 'lightning'];
  elements = [...new Set(elements)];
  const palettes = (Array.isArray(r.palettes) ? r.palettes : []).filter(isObj).map(p => {
    const primary = normHex(p.primary); if (!primary) return null;
    return { primary, secondary: normHex(p.secondary) || '#c0c7d1', accent: normHex(p.accent) || '#f59e0b', glow: normHex(p.glow) || '#7dd3fc',
      skin: normHex(p.skin) || '#e0b896', hair: normHex(p.hair) || '#2b1d14' };
  }).filter(Boolean);
  const bodies = (Array.isArray(r.bodies) ? r.bodies : []).filter(b => isObj(b) && BODIES.includes(b.body)).map(b => ({
    body: b.body, w: isNum(b.w) && b.w > 0 ? b.w : 1,
    height: Array.isArray(b.height) && isNum(b.height[0]) && isNum(b.height[1]) ? [clamp(Math.min(...b.height), 1.4, 3.4), clamp(Math.max(...b.height), 1.4, 3.4)] : [1.8, 2.0],
  }));
  const parts = {};
  for (const slot of ['head', 'torso', 'arms', 'legs', 'weapons', 'fx']) {
    const list = strArr(r.parts?.[slot]).filter(t => slot === 'weapons' ? PART_SLOT.weapons.includes(t) : (SLOT_OF[t] && SLOT_OF[t] !== 'weapons'));
    parts[slot] = list.length ? list : DEFAULT_PARTS[slot];
  }
  const hair = strArr(r.parts?.hair).filter(t => HAIR.includes(t));
  parts.hair = hair.length ? hair : DEFAULT_PARTS.hair;
  let anims = strArr(r.anims).filter(a => ANIM_STYLES.includes(a)); // duplicates act as weights
  if (!anims.length) anims = ['brawler', 'swords'];
  const combos = (Array.isArray(r.combos) ? r.combos : []).map(sanitizeCombo).filter(Boolean);
  const heavies = (Array.isArray(r.heavies) ? r.heavies : []).filter(isObj);
  const airs = (Array.isArray(r.airs) ? r.airs : []).filter(isObj);
  const seen = new Set();
  const dedupe = (s) => s && !seen.has(s.id) && seen.add(s.id);
  let skills = (Array.isArray(r.skills) ? r.skills : []).map(s => sanitizeSkillTpl(s, false)).filter(dedupe);
  if (skills.length < 4) skills = skills.concat(DEFAULT_SKILLS.map(s => sanitizeSkillTpl(s, false)).filter(dedupe));
  let ults = (Array.isArray(r.ults) ? r.ults : []).map(s => sanitizeSkillTpl(s, true)).filter(dedupe);
  if (!ults.length) ults = DEFAULT_ULTS.map(s => sanitizeSkillTpl(s, true)).filter(dedupe);
  let traits = [...new Set(strArr(r.traits).filter(t => TRAIT_IDS.includes(t)))];
  if (!traits.length) traits = TRAIT_IDS.slice();
  const passives = (Array.isArray(r.passives) ? r.passives : []).filter(p => isObj(p) && typeof p.name === 'string').map(p => ({
    name: p.name, desc: typeof p.desc === 'string' ? p.desc : '', stat: sanitizeStatBonus(p.stat),
  }));
  const lines = {};
  for (const k of Object.keys(DEFAULT_LINES)) { const l = strArr(r.lines?.[k]); lines[k] = l.length ? l : DEFAULT_LINES[k]; }
  const sfxT = strArr(r.sfx?.timbres);
  const t = {
    ...r, id: cls, name: typeof r.name === 'string' ? r.name : CLASS_NAMES[cls], desc: typeof r.desc === 'string' ? r.desc : '',
    color, emblem: typeof r.emblem === 'string' ? r.emblem : '', roles,
    attackType: ['fiziksel', 'enerji', 'mix'].includes(r.attackType) ? r.attackType : 'mix',
    stats, elements, palettes: palettes.length ? palettes : defaultPalettes(color),
    bodies: bodies.length ? bodies : DEFAULT_BODIES, parts, anims,
    combos: combos.length ? combos : DEFAULT_COMBOS.map(sanitizeCombo),
    heavies: heavies.length ? heavies : DEFAULT_HEAVIES, airs: airs.length ? airs : DEFAULT_AIRS,
    skills, ults, traits, passives: passives.length ? passives : DEFAULT_PASSIVES,
    sfx: { timbres: sfxT.length ? sfxT : ['saw', 'square', 'triangle', 'sine'], pitch: rangeOr(r.sfx?.pitch, [0.85, 1.15]) },
    voice: { pitch: rangeOr(r.voice?.pitch, [0.8, 1.2]), rate: rangeOr(r.voice?.rate, [0.9, 1.1]) },
    costumeThemes: isObj(r.costumeThemes) ? r.costumeThemes : {},
    bios: strArr(r.bios).length ? strArr(r.bios) : DEFAULT_BIOS, lines,
    names: isObj(r.names) ? r.names : {},
    __src: src,
  };
  normCache.set(cls, t);
  return t;
}
function rangeOr(v, d) { return Array.isArray(v) && isNum(v[0]) && isNum(v[1]) ? [Math.min(v[0], v[1]), Math.max(v[0], v[1])] : d; }
function sanitizeStatBonus(st) {
  const o = {};
  if (isObj(st)) for (const k of ['atk', 'def', 'hp', 'spd', 'crit']) if (isNum(st[k])) o[k] = k === 'crit' ? clamp(st[k], -10, 20) : clamp(st[k], -0.3, 0.4);
  if (!Object.keys(o).length) o.atk = 0.05;
  return o;
}
export function getTemplate(cls) { return CLASS_IDS.includes(cls) ? normalizeTemplate(cls) : null; }
export function templateStatus() { const o = {}; for (const c of CLASS_IDS) o[c] = rawTemplate(c).src; return o; }

// ============================================================================ fixed tables (class + rarity)
// Class: fixed Fisher–Yates shuffle of 0..1999; class = perm[i] % 12 → classes 0-7 get 167, 8-11 get 166.
const CLASS_TABLE = new Uint8Array(GEN_COUNT);
const RARITY_TABLE = new Uint8Array(GEN_COUNT);
(function buildTables() {
  const rng = seeded(hashStr('nova-lejyon-v2|class-table'));
  const perm = Array.from({ length: GEN_COUNT }, (_, i) => i);
  for (let i = GEN_COUNT - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); const t = perm[i]; perm[i] = perm[j]; perm[j] = t; }
  for (let i = 0; i < GEN_COUNT; i++) CLASS_TABLE[i] = perm[i] % 12;
  // Rarity: exact global counts (600/520/400/260/160/60) AND near-exact per-class quotas (controlled rounding):
  // rare tiers first, floor(n_c·p_r) each, the global remainder goes to the classes with the largest fractions;
  // rarity 1 takes what is left. Inside a class the rarities are dealt to members by a fixed seeded shuffle.
  const members = CLASS_IDS.map(() => []);
  for (let i = 0; i < GEN_COUNT; i++) members[CLASS_TABLE[i]].push(i);
  const quota = members.map(() => [0, 0, 0, 0, 0, 0, 0]);
  for (let r = 6; r >= 2; r--) {
    const p = RARITY_COUNTS[r] / GEN_COUNT;
    const frac = members.map((m, c) => { const q = m.length * p; quota[c][r] = Math.floor(q); return { c, f: q - Math.floor(q) }; });
    let rem = RARITY_COUNTS[r] - quota.reduce((a, q) => a + q[r], 0);
    frac.sort((a, b) => b.f - a.f || ((a.c + r * 5) % 12) - ((b.c + r * 5) % 12));
    for (let k = 0; rem > 0; k++, rem--) quota[frac[k % 12].c][r]++;
  }
  members.forEach((m, c) => {
    quota[c][1] = m.length - quota[c].slice(2).reduce((a, b) => a + b, 0);
    const deck = [];
    for (let r = 1; r <= 6; r++) for (let k = 0; k < quota[c][r]; k++) deck.push(r);
    const rr = seeded(hashStr('nova-lejyon-v2|rarity|' + CLASS_IDS[c]));
    for (let i = deck.length - 1; i > 0; i--) { const j = Math.floor(rr() * (i + 1)); const t = deck[i]; deck[i] = deck[j]; deck[j] = t; }
    m.forEach((idx, k) => { RARITY_TABLE[idx] = deck[k]; });
  });
})();
const toIndex = (x) => typeof x === 'string' ? heroIndex(x) : (Number.isInteger(x) ? x : -1);
export function heroIndex(id) { const m = /^g(\d{4})$/.exec(String(id)); if (!m) return -1; const i = +m[1] - 1; return i >= 0 && i < GEN_COUNT ? i : -1; }
export function classOf(index) { const i = toIndex(index); return i >= 0 && i < GEN_COUNT ? CLASS_IDS[CLASS_TABLE[i]] : null; }
export function rarityOf(index) { const i = toIndex(index); return i >= 0 && i < GEN_COUNT ? RARITY_TABLE[i] : 0; }

// ============================================================================ signature
export function signatureOf(p) {
  const skills = (p.skills || []).map(s => typeof s === 'string' ? s : s?.tpl ?? s?.id).slice().sort().join(',');
  const ult = typeof p.ult === 'string' ? p.ult : p.ult?.tpl ?? p.ult?.id;
  return `${p.combo}|${skills}|${ult}|${p.trait}|${p.anim}|${p.element}`;
}

// ============================================================================ hero generation pieces
function rollStats(tpl, rng, rarity, role) {
  const m = RARITY_MULT[rarity] || 1, s = tpl.stats;
  const roleM = { tank: [1.15, 0.9, 1.2], nisanci: [0.92, 1.06, 0.92], buyucu: [0.9, 1.05, 0.9], destek: [1.0, 0.9, 1.05], savasci: [1, 1, 1] }[role] || [1, 1, 1];
  let hp = rollRange(rng, s.hp, 1100) * roleM[0] * m, atk = rollRange(rng, s.atk, 120) * roleM[1] * m, def = rollRange(rng, s.def, 70) * roleM[2] * m;
  let crit = rollRange(rng, s.crit, 10) + (rarity - 1) * 1.2, spd = rollRange(rng, s.spd, 6.2) + (rarity - 1) * 0.05;
  if (rarity <= 3) { hp = clamp(hp, 900, 1800); atk = clamp(atk, 90, 170); def = clamp(def, 40, 120); }
  else { // r4-6 rise above the v1 ranges with a soft cap (half of the excess) so rarity 6 ≈ the strongest v1 heroes, a bit above
    const soft = (v, cap) => v > cap ? cap + (v - cap) * 0.5 : v;
    hp = soft(Math.max(hp, 1100), 1800); atk = soft(Math.max(atk, 110), 170); def = soft(Math.max(def, 50), 120);
  }
  return { hp: Math.round(hp / 10) * 10, atk: Math.round(atk), def: Math.round(def), crit: Math.round(clamp(crit, 3, 30)), spd: r2(clamp(spd, 4.5, 8.5)) };
}
function partColor(type, slot) {
  if (slot === 'fx') return 'glow';
  if (slot === 'weapons') return type === 'orb' || type === 'lantern' || type === 'shield_energy' || type === 'energy_bow' ? 'glow' : 'secondary';
  if (/glow|gem|core|halo|runes|energy|holo|nebula|crystal|portal|ring/.test(type)) return 'glow';
  if (/cape|cloak|scarf|sash|robe|coat|tabard|hood/.test(type)) return 'secondary';
  if (/hair|beard/.test(type)) return 'hair';
  return /boots|gauntlet|bracer|greaves|leg|shoulder/.test(type) ? 'secondary' : 'primary';
}
const GLOWY = /glow|gem|core|halo|runes|energy|holo|nebula|crystal|portal|ring|flame|lava|electric|orb|prism|stars|third_eye/;
function mkPart(type, slot, rng, side) {
  const p = { type, color: partColor(type, slot) };
  if (side) p.side = side;
  else if (slot === 'arms' || slot === 'legs') p.side = type === 'arm_cannon' || type === 'arm_drill' ? 'R' : type === 'arm_shield' ? 'L' : 'both';
  if (slot === 'fx' || GLOWY.test(type)) p.glow = true;
  const sz = r2(0.9 + rng() * 0.25);
  if (sz !== 1) p.size = sz;
  return p;
}
function buildModel(tpl, rng, anim) {
  const pal = pickR(rng, tpl.palettes);
  const colors = { primary: pal.primary, secondary: pal.secondary, accent: pal.accent, skin: pal.skin, glow: pal.glow, hair: pal.hair };
  const b = weighted(rng, tpl.bodies, x => x.w);
  const height = r2(b.height[0] + rng() * (b.height[1] - b.height[0]));
  const parts = [], used = new Set(), groups = new Set();
  const take = (type, slot, side) => {
    if (used.has(type)) return false;
    const gs = inGroups(type); if (gs.some(g => groups.has(g))) return false;
    used.add(type); gs.forEach(g => groups.add(g)); parts.push(mkPart(type, slot, rng, side)); return true;
  };
  const P0 = tpl.parts;
  // weapons first (they decide hand coverings)
  const wpool = P0.weapons.filter(w => ANIM_WEAPONS[anim]?.includes(w));
  let held = false;
  if (wpool.length && rng() < (anim === 'brawler' ? 0.45 : 0.9)) {
    const w = pickR(rng, wpool);
    const side = PAIRED.has(w) || (w === 'pistol' && rng() < 0.5) ? 'both' : OFFHAND.has(w) ? 'L' : 'R';
    take(w, 'weapons', side); held = !NOT_HELD.has(w);
    if (!TWO_HANDED.has(w) && side !== 'both' && rng() < 0.35) {
      const second = wpool.filter(x => x !== w && (side === 'L' ? !OFFHAND.has(x) && !TWO_HANDED.has(x) && !PAIRED.has(x) : OFFHAND.has(x) || NOT_HELD.has(x)));
      if (second.length) { const s2 = pickR(rng, second); take(s2, 'weapons', OFFHAND.has(s2) ? 'L' : NOT_HELD.has(s2) ? undefined : 'R'); }
    }
  }
  if (rng() < 0.8) take(pickR(rng, P0.head), 'head');
  const nT = 1 + Math.floor(rng() * 3); let guard = 0;
  for (let n = 0; n < nT && guard < 12; guard++) if (take(pickR(rng, P0.torso), 'torso')) n++;
  if (!parts.some(p => SLOT_OF[p.type] === 'torso')) { parts.push(mkPart(P0.torso[0], 'torso', rng)); used.add(P0.torso[0]); }
  if (rng() < 0.6) { const arms = P0.arms.filter(a => !(held && HAND_COVER.has(a))); if (arms.length) take(pickR(rng, arms), 'arms'); }
  if (rng() < 0.6) take(pickR(rng, P0.legs), 'legs');
  const nF = 1 + (rng() < 0.45 ? 1 : 0); guard = 0;
  for (let n = 0; n < nF && guard < 8; guard++) if (take(pickR(rng, P0.fx), 'fx')) n++;
  let hair = pickR(rng, P0.hair);
  if (parts.some(p => HIDES_HAIR.has(p.type))) hair = 'bald';
  return { body: b.body, height, colors, parts, hair };
}
function pickCombo(tpl, rng, anim) {
  const ranged = anim === 'gunner' || anim === 'mage';
  const flex = anim === 'flyer' || anim === 'acrobat';
  let idx = tpl.combos.map((c, i) => ({ c, i })).filter(({ c }) => flex || isRangedHits(c) === ranged).map(x => x.i);
  if (!idx.length) idx = tpl.combos.map((_, i) => i);
  return idx;
}
function pickHit(pool, rng, anim, el) {
  const ranged = anim === 'gunner' || anim === 'mage';
  let c = (anim === 'flyer' || anim === 'acrobat') ? pool : pool.filter(h => !!h.proj === ranged);
  if (!c.length) c = pool;
  return rollHitObj(pickR(rng, c), rng, el);
}
function pickSkills(tpl, rng) {
  const sh = shuffled(rng, tpl.skills), out = [], types = new Set();
  for (const s of sh) { if (out.length >= 3) break; if (!types.has(s.type)) { out.push(s); types.add(s.type); } }
  for (const s of sh) { if (out.length >= 3) break; if (!out.includes(s)) out.push(s); }
  return out;
}
function rollKit(tpl, rng, anim) {
  const element = pickR(rng, tpl.elements);
  const combo = pickR(rng, pickCombo(tpl, rng, anim));
  const skills = pickSkills(tpl, rng);
  const ult = pickR(rng, tpl.ults);
  const trait = pickR(rng, tpl.traits);
  return { element, combo, skills, ult, trait, anim };
}
function rollSkillObj(stpl, rng, el, heroName) {
  let s = null;
  try { s = typeof K.rollSkill === 'function' ? K.rollSkill(stpl, rng, { element: el, heroName, ult: !!stpl.ult }) : null; } catch { s = null; }
  if (!isObj(s)) s = localRollSkill(stpl, rng, el, heroName);
  return finalizeSkill(s, stpl, !!stpl.ult, el, heroName);
}
const FLY_CLASS_P = { kozmik: 0.7, tanrisal: 0.5, uzayli: 0.4, boyutlar: 0.3, buyucu: 0.25, teknolojik: 0.25, superguclu: 0.3 };
function rollMove(tpl, rng, cls, anim, parts, skills) {
  const hint = isObj(tpl.move) ? tpl.move : {};
  const pr = (v, d) => v === true ? 1 : v === false ? 0 : isNum(v) ? v : d;
  const types = new Set(skills.map(s => s.type));
  const fly = anim === 'flyer' || parts.some(p => FLY_PARTS.has(p.type)) || rng() < pr(hint.fly ?? hint.flyChance, FLY_CLASS_P[cls] || 0.05);
  const teleport = cls === 'boyutlar' || types.has('teleport') || types.has('portal') || types.has('blink_strike') || rng() < pr(hint.teleport ?? hint.teleportChance, cls === 'hiz' ? 0.4 : cls === 'buyucu' ? 0.25 : 0.04);
  const airDash = anim === 'acrobat' || cls === 'hiz' || rng() < pr(hint.airDash ?? hint.airDashChance, cls === 'savasci' ? 0.5 : 0.25);
  return { fly: !!fly, teleport: !!teleport, airDash: !!airDash };
}
/** Player text from a template string: kits.fillTemplate (Turkish suffixes, casing) when present, names.fillText otherwise. */
const SIMPLE_PH = /\{(?:name|epithet|title|hero|first|last)\}/g;
function fillT(str, vars, el) {
  if (typeof str !== 'string') return '';
  if (str.indexOf('{') < 0) return str;                                           // fast path: nothing to fill
  if (str.replace(SIMPLE_PH, '').indexOf('{') < 0) return N.fillText(str, { ...vars, hero: vars.name }); // only names: plain replace
  let out = '';
  try { if (typeof K.fillTemplate === 'function') out = K.fillTemplate(str, { ...vars, element: el, hero: vars.name }, { text: true }); } catch { out = ''; }
  if (!out) out = N.fillText(str, { ...vars, element: elName(el), hero: vars.name });
  return out.replace(/\{[^}]*\}/g, '').replace(/[ \t]{2,}/g, ' ').trim();
}
function pickLines(rng, arr, n, vars, el) {
  return shuffled(rng, arr).slice(0, n).map(l => fillT(l, vars, el)).filter(Boolean);
}

// ============================================================================ costumes (lazy)
const COSTUME_TIERS = [['gelismis', 'Gelişmiş', 150], ['efsanevi', 'Efsanevi', 400], ['kozmik', 'Kozmik', 700], ['alt_evren', 'Alternatif Evren', 500],
  ['gelecek', 'Gelecek', 500], ['gecmis', 'Geçmiş', 450], ['animasyonlu', 'Animasyonlu', 900]];
const ANIMATED_FX = new Set(PART_SLOT.fx.filter(t => t !== 'eyes_glow' && t !== 'glow_lines'));
const PROC_THEMES = {
  gelismis: { names: ['Gelişmiş Zırh', 'Takviyeli Donanım'], desc: 'Güçlendirilmiş omuzluklar ve sert zırh plakaları.', model: { heightMul: 1.03, addParts: [{ type: 'shoulder_pads', color: 'secondary', size: 1.15 }, { type: 'armor_heavy', color: 'primary' }], colors: { primary: 'hue:+25', accent: 'light:+0.1' } }, bonus: { hp: 0.04 } },
  efsanevi: { names: ['Efsane Donanımı', 'Kadim Görünüm'], desc: 'Uzun pelerin, parlayan rünler ve efsanevi bir aura.', model: { heightMul: 1.05, addParts: [{ type: 'cape_long', color: 'secondary' }, { type: 'chest_runes', color: 'glow', glow: true }, { type: 'aura', color: 'glow', glow: true }], colors: { secondary: 'hue:+180', glow: 'light:+0.12' } }, fxColor: 'hue:+40', bonus: { atk: 0.05 } },
  kozmik: { names: ['Kozmik Beden', 'Yıldız Özü'], desc: 'Bedeni yıldız tozuna dönüşmüş; başında yıldız tacı parlar.', model: { body: 'cosmic', heightMul: 1.08, addParts: [{ type: 'nebula_body', color: 'glow', glow: true }, { type: 'fx_star_crown', color: 'glow', glow: true }], colors: { primary: '#1b1035', glow: '#e879f9', accent: 'hue:+90' } }, fxColor: '#e879f9', bonus: { atk: 0.06, crit: 2 } },
};
function themeCostume(hero, tierId, tierName, price, theme, rng, tpl) {
  const base = hero.model, m = isObj(theme.model) ? theme.model : {};
  const remove = new Set(strArr(m.removeParts));
  const add = (Array.isArray(m.addParts) ? m.addParts : []).filter(p => isObj(p) && VALID.PARTS.has(p.type)).map(p => ({ ...p }));
  if (tierId === 'animasyonlu' && !add.some(p => ANIMATED_FX.has(p.type))) {
    const fxs = tpl.parts.fx.filter(t => ANIMATED_FX.has(t));
    add.push({ type: fxs.length ? pickR(rng, fxs) : 'fx_sparks', color: 'glow', glow: true });
  }
  const addTypes = new Set(add.map(p => p.type));
  const parts = base.parts.filter(p => !remove.has(p.type) && !addTypes.has(p.type)).map(p => ({ ...p })).concat(add);
  const colors = { ...base.colors };
  if (isObj(m.colors)) for (const k of Object.keys(m.colors)) colors[k] = colorOp(m.colors[k], colors[k], base.colors);
  const model = { colors, parts };
  if (BODIES.includes(m.body)) model.body = m.body;
  model.height = r2(clamp(base.height * (isNum(m.heightMul) ? m.heightMul : 1), 1.4, 3.4));
  if (HAIR.includes(m.hair)) model.hair = m.hair;
  const vars = { name: hero.name, epithet: hero.title, title: hero.title, element: elName(hero.element), class: tpl.name };
  const c = {
    id: tierId, tier: tierId, name: N.fillText(strArr(theme.names).length ? pickR(rng, strArr(theme.names)) : tierName + ' ' + hero.title, vars),
    desc: N.fillText(typeof theme.desc === 'string' ? theme.desc : tierName + ' görünüm.', vars),
    price: { crystals: price }, unlock: { crystals: price }, model, bonus: sanitizeStatBonus(theme.bonus),
  };
  if (theme.fxColor) c.fxColor = colorOp(theme.fxColor, colors.glow, colors);
  if (ANIM_STYLES.includes(theme.anim)) c.anim = theme.anim;
  if (typeof theme.sfxTimbre === 'string') c.sfxTimbre = theme.sfxTimbre;
  return c;
}
function fallbackCostumes(hero, tpl) {
  const rng = seeded(hashStr(hero.id + '|costumes-fallback'));
  const out = [{ id: 'base', tier: 'base', name: 'Normal', desc: hero.title + ' — ilk görünüm.', price: { crystals: 0 }, unlock: { crystals: 0 }, model: {}, bonus: {} }];
  for (const [tierId, tierName, price] of COSTUME_TIERS) {
    const themes = Array.isArray(tpl.costumeThemes?.[tierId]) ? tpl.costumeThemes[tierId].filter(isObj) : [];
    const theme = themes.length ? pickR(rng, themes) : PROC_THEMES[tierId];
    if (theme) out.push(themeCostume(hero, tierId, tierName, price, theme, rng, tpl));
  }
  return out;
}
function buildCostumes(hero, tpl) {
  try {
    if (typeof CO.makeCostumes === 'function') {
      let v = CO.makeCostumes(hero, tpl, seeded(hashStr('cos:' + hero.id)));
      if (typeof v === 'function') v = v();
      if (v && !Array.isArray(v) && typeof v.length === 'number') v = Array.from(v);
      if (Array.isArray(v) && v.length && v[0]?.id === 'base') return v;
    }
  } catch (e) { /* fall through to local costumes */ }
  return fallbackCostumes(hero, tpl);
}
/** obj[key] becomes a getter that computes fn() once, then turns into a plain writable value property. */
function defineLazy(obj, key, fn) {
  const setVal = (v) => Object.defineProperty(obj, key, { value: v, writable: true, configurable: true, enumerable: true });
  Object.defineProperty(obj, key, {
    configurable: true, enumerable: true,
    get() { const v = fn(); setVal(v); return v; },
    set(v) { setVal(v); },
  });
}
function defineLazyCostumes(hero, tpl) {
  let building = false;
  const setVal = (v) => Object.defineProperty(hero, 'costumes', { value: v, writable: true, configurable: true, enumerable: true });
  Object.defineProperty(hero, 'costumes', {
    configurable: true, enumerable: true,
    get() {
      if (building) return [{ id: 'base', tier: 'base', name: 'Normal', desc: '', price: { crystals: 0 }, unlock: { crystals: 0 }, model: {}, bonus: {} }];
      building = true;
      let v; try { v = buildCostumes(hero, tpl); } finally { building = false; }
      setVal(v); return v;
    },
    set(v) { setVal(v); },
  });
}

// ============================================================================ main
let cache = null;
const ROSTER_KEYS = new Set(ROSTER.map(r => N.normName(r.name)));
const ROSTER_WORDS = new Set(ROSTER.map(r => r.name).filter(n => !/\s/.test(n)).map(n => N.normName(n)));
const rejectName = (name) => String(name).split(/\s+/).some(w => ROSTER_WORDS.has(N.normName(w)));

function makeHero(index, usedNames, usedSigs) {
  const cls = CLASS_IDS[CLASS_TABLE[index]], tpl = normalizeTemplate(cls), id = 'g' + pad4(index + 1);
  const rng = seeded(hashStr('nova-gen|' + id + '|' + cls));
  const rarity = RARITY_TABLE[index];
  const nm = N.uniqueName(tpl.names, rng, usedNames, { reject: rejectName });
  const role = weighted(rng, Object.keys(tpl.roles), k => tpl.roles[k]);
  let anim = pickR(rng, tpl.anims);
  // kit (re-rolled deterministically until its signature is unique)
  let kit = rollKit(tpl, rng, anim), sig = signatureOf(kit);
  for (let a = 0; usedSigs.has(sig) && a < 60; a++) { kit = rollKit(tpl, rng, anim); sig = signatureOf(kit); }
  if (usedSigs.has(sig)) { // exhaustive deterministic sweep (practically unreachable)
    outer: for (const an of [anim, ...tpl.anims.filter(x => x !== anim)]) for (const tr of tpl.traits) for (const el of tpl.elements) {
      const k2 = { ...kit, anim: an, trait: tr, element: el }, s2 = signatureOf(k2);
      if (!usedSigs.has(s2)) { kit = k2; sig = s2; anim = an; break outer; }
    }
  }
  usedSigs.add(sig);
  const el = kit.element;
  const model = buildModel(tpl, rng, anim);
  const attackType = tpl.attackType !== 'mix' ? tpl.attackType : ((anim === 'gunner' || anim === 'mage') ? (rng() < 0.75 ? 'enerji' : 'fiziksel') : (rng() < 0.6 ? 'fiziksel' : 'enerji'));
  const base = rollStats(tpl, rng, rarity, role);
  const shardCost = Math.max(10, SHARD_COST[rarity] + (rarity >= 3 ? 5 * (Math.floor(rng() * 3) - 1) : (rng() < 0.5 ? 0 : 5)));
  const combo = rollComboObj(tpl.combos[kit.combo], rng, el);
  const heavy = pickHit(tpl.heavies, rng, anim, el), air = pickHit(tpl.airs, rng, anim, el);
  const skillTpls = [...kit.skills, kit.ult];
  const pas = pickR(rng, tpl.passives);
  const passive = { name: pas.name, desc: pas.desc, stat: { ...pas.stat } };
  const move = rollMove(tpl, rng, cls, anim, model.parts, skillTpls);
  const sfx = { timbre: pickR(rng, tpl.sfx.timbres), pitch: rollRange(rng, tpl.sfx.pitch, 1), signature: hashStr(id + '|sfx') % 10000 };
  const voice = { pitch: rollRange(rng, tpl.voice.pitch, 1), rate: rollRange(rng, tpl.voice.rate, 1) };
  const vars = { name: nm.name, first: nm.first, last: nm.last, epithet: nm.epithet, title: nm.epithet, element: elName(el), class: tpl.name };
  const bio = fillT(pickR(rng, tpl.bios), vars, el);
  const faction = factionOf(cls, index);
  const hero = {
    id, name: nm.name, title: nm.epithet, faction, shardCost, rarity, role, attackType, bio, base, model, anim,
    basic: { combo }, heavy, air, skills: null, passive,
    cls, gen: true, genIndex: index, trait: kit.trait, element: el, move, sfx, voice, lines: null, signature: sig,
  };
  // Text-heavy parts are built lazily (first access, then cached) from their own seeded streams → still deterministic.
  defineLazy(hero, 'skills', () => {
    const r = seeded(hashStr('nova-gen-skills|' + id));
    return skillTpls.map(s => rollSkillObj(s, r, el, nm.name));
  });
  defineLazy(hero, 'lines', () => {
    const r = seeded(hashStr('nova-gen-lines|' + id));
    return { intro: pickLines(r, tpl.lines.intro, 3, vars, el), ult: pickLines(r, tpl.lines.ult, 3, vars, el),
      victory: pickLines(r, tpl.lines.victory, 3, vars, el), hurt: pickLines(r, tpl.lines.hurt, 2, vars, el) };
  });
  defineLazyCostumes(hero, tpl);
  return hero;
}
// Faction from the registry's class→faction map (src/data/classmap.js); class id if that map is missing.
function factionOf(cls, index) {
  try { const f = CM.factionForGenerated?.(cls, index); if (typeof f === 'string' && f) return f; } catch { /* ignore */ }
  return CM.CLASS_FACTIONS?.[cls]?.[0] ?? cls;
}

/** All 2000 generated heroes (deterministic, cached). */
export function generateAll() {
  if (cache) return cache;
  const usedNames = new Set(ROSTER_KEYS), usedSigs = new Set(), out = new Array(GEN_COUNT);
  for (let i = 0; i < GEN_COUNT; i++) out[i] = makeHero(i, usedNames, usedSigs);
  cache = out;
  return out;
}
/** Hero for index 0..1999 (id 'g'+pad4(index+1)); same object as generateAll()[index]. */
export function genHero(index) {
  const i = toIndex(index);
  if (i < 0 || i >= GEN_COUNT) return null;
  return generateAll()[i];
}
/** Test hook: replace class templates. map = {cls: template} (missing classes use the real file / fallback); null resets. */
export function __setTemplates(map) {
  injected = isObj(map) ? map : null;
  normCache.clear();
  cache = null;
}

// ============================================================================ validation
export function validateGenerated(list, opts = {}) {
  list = list || generateAll();
  const errors = [], err = (m) => { if (errors.length < 200) errors.push(m); };
  const names = new Set(ROSTER_KEYS), sigs = new Set();
  const byClass = {}, byRarity = {};
  if (list.length !== GEN_COUNT) err(`count ${list.length} != ${GEN_COUNT}`);
  const hitOk = (h, w) => {
    if (!isObj(h)) return err(`${w}: hit missing`);
    if (!isNum(h.dmg) || !isNum(h.range) || !isNum(h.arc)) err(`${w}: hit numbers`);
    if (!HIT_ANIMS.includes(h.anim)) err(`${w}: hit anim ${h.anim}`);
    if (h.proj && (!PROJ_KINDS.includes(h.proj.kind) || !normHex(h.proj.color))) err(`${w}: proj`);
    if (h.fx != null && !FX.includes(h.fx)) err(`${w}: hit fx ${h.fx}`);
    if (h.sfx != null && !SFX.includes(h.sfx)) err(`${w}: hit sfx ${h.sfx}`);
  };
  list.forEach((h, i) => {
    const w = h?.id || '#' + i;
    if (!h) return err(`${w}: missing`);
    if (h.id !== 'g' + pad4(i + 1)) err(`${w}: id order`);
    if (h.cls !== classOf(i)) err(`${w}: class`);
    byClass[h.cls] = (byClass[h.cls] || 0) + 1; byRarity[h.rarity] = (byRarity[h.rarity] || 0) + 1;
    const k = N.normName(h.name);
    if (!k || names.has(k)) err(`${w}: duplicate name ${h.name}`); names.add(k);
    if (N.isBlocked(h.name)) err(`${w}: blocked name ${h.name}`);
    if (sigs.has(h.signature)) err(`${w}: duplicate signature`); sigs.add(h.signature);
    if (typeof h.signature !== 'string' || h.signature.split('|').length !== 6) err(`${w}: signature format`);
    if (!(h.rarity >= 1 && h.rarity <= 6)) err(`${w}: rarity`);
    if (!ROLES.includes(h.role)) err(`${w}: role`);
    if (!['fiziksel', 'enerji'].includes(h.attackType)) err(`${w}: attackType`);
    if (!ANIM_STYLES.includes(h.anim)) err(`${w}: anim`);
    if (!ELEMENT_IDS.includes(h.element)) err(`${w}: element`);
    if (!TRAIT_IDS.includes(h.trait)) err(`${w}: trait`);
    if (!h.title || !h.bio || /\{\w+\}/.test(h.bio)) err(`${w}: title/bio`);
    for (const s of ['hp', 'atk', 'def', 'crit', 'spd']) if (!isNum(h.base?.[s]) || h.base[s] <= 0) err(`${w}: stat ${s}`);
    if (!isNum(h.shardCost) || h.shardCost < 10) err(`${w}: shardCost`);
    const m = h.model;
    if (!BODIES.includes(m?.body) || !isNum(m.height)) err(`${w}: body/height`);
    for (const c of ['primary', 'secondary', 'accent', 'skin', 'glow', 'hair']) if (!normHex(m?.colors?.[c])) err(`${w}: color ${c}`);
    if (!HAIR.includes(m?.hair)) err(`${w}: hair`);
    const types = new Set();
    for (const p of m?.parts || []) {
      if (!VALID.PARTS.has(p.type)) err(`${w}: part ${p.type}`);
      if (types.has(p.type)) err(`${w}: dup part ${p.type}`); types.add(p.type);
      if (VALID.WEAPONS.has(p.type) && !ANIM_WEAPONS[h.anim].includes(p.type)) err(`${w}: weapon ${p.type} vs ${h.anim}`);
    }
    const combo = h.basic?.combo;
    if (!Array.isArray(combo) || combo.length < 3 || combo.length > 5) err(`${w}: combo len`); else combo.forEach((x, j) => hitOk(x, w + ' combo' + j));
    hitOk(h.heavy, w + ' heavy'); hitOk(h.air, w + ' air');
    if (!Array.isArray(h.skills) || h.skills.length !== 4) err(`${w}: skills len`);
    else {
      const tpls = new Set();
      h.skills.forEach((s, j) => {
        if (!SKILL_TYPES.includes(s.type)) err(`${w}: skill type ${s.type}`);
        if (!SKILL_ANIMS.includes(s.anim)) err(`${w}: skill anim ${s.anim}`);
        if (!FX.includes(s.fx)) err(`${w}: skill fx ${s.fx}`);
        if (!SFX.includes(s.sfx)) err(`${w}: skill sfx ${s.sfx}`);
        if (!normHex(s.color)) err(`${w}: skill color`);
        if (!isNum(s.cd) || !isNum(s.power) || s.cd <= 0 || s.power <= 0) err(`${w}: skill numbers`);
        if (!s.name || !s.desc || /\{\w+\}/.test(s.name + s.desc)) err(`${w}: skill text ${s.name}`);
        if (!!s.ult !== (j === 3)) err(`${w}: ult flag`);
        if (!isObj(s.params)) err(`${w}: params`);
        if (tpls.has(s.tpl)) err(`${w}: dup skill tpl`); tpls.add(s.tpl);
      });
    }
    if (!isObj(h.passive?.stat)) err(`${w}: passive`);
    if (!isObj(h.move) || ['fly', 'teleport', 'airDash'].some(f => typeof h.move[f] !== 'boolean')) err(`${w}: move`);
    for (const l of ['intro', 'ult', 'victory', 'hurt']) if (!strArr(h.lines?.[l]).length) err(`${w}: lines ${l}`);
    if (opts.costumes) {
      const cs = h.costumes;
      if (!Array.isArray(cs) || cs[0]?.id !== 'base') err(`${w}: costumes`);
      else for (const c of cs) for (const p of c.model?.parts || c.model?.addParts || []) if (!VALID.PARTS.has(p.type)) err(`${w}: costume part ${p.type}`);
    }
  });
  for (const c of CLASS_IDS) if (!(byClass[c] >= 166 && byClass[c] <= 167)) err(`class ${c} count ${byClass[c]}`);
  for (let r = 1; r <= 6; r++) if (byRarity[r] !== RARITY_COUNTS[r]) err(`rarity ${r} count ${byRarity[r]}`);
  return { ok: errors.length === 0, errors, count: list.length, byClass, byRarity };
}
