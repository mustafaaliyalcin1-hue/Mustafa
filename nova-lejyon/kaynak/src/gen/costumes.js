// NOVA LEJYON v2 — costume tier generator (owner: gen-costumes).
// Exports:
//   TIERS, TIER_IDS, TIER, EVENT_IDS
//   makeCostumes(hero, classTemplate, rng?, opts?) → Costume[10]   (base + 9 tiers, deterministic by hero id)
//   extraCostumesForHandmade(heroDef, classTemplate, opts?) → Costume[]  (ONLY the missing tiers; append after the v1 list)
//   costumeTierOf(costume) → tier id
//   applyColorOp(hex, op, colors?) → '#rrggbb'
//   shapeKey(model), differsInShape(baseModel, costumeModel), isAnimatedPart(type), defineLazyCostumes(hero, tpl, opts?)
//
// Costume = v1 Costume { id, name, desc, price:{crystals}, model, fxColor?, anim?, bonus }
//         + { tier, tierName, unlock: {crystals:n}|{event:'evN'}|{achievement:id}|{mastery:10}|{quest:missionId}, hint?, buyable, sfxTimbre? }
// Generated costume ids are the tier ids ('gelismis', 'efsanevi', …) — stable in saves even if themes change.
// costume.model is a FULL spec (body, height, colors, parts, hair): `parts` replaces the base list in humanoid.mergeSpec,
// so removeParts / exclusive slots work with the v1 merge code unchanged.
// Only `unlock.crystals` tiers are purchasable (buyable:true). Event / secret tiers carry price {crystals:0} for v1 UI
// compatibility, so economy code must check `unlock` (or `buyable`) before selling one.
// Pure, no imports with side effects, no DOM. ~0.02–0.05 ms per hero in Node.
import { hashStr, seeded } from '../core/util.js';

// ------------------------------------------------------------------ tiers
export const TIERS = [
  { id: 'base', name: 'Normal', idx: 0, price: 0, kind: 'free', desc: 'Kahramanın klasik görünümü.' },
  { id: 'gelismis', name: 'Gelişmiş', idx: 1, price: 150, kind: 'crystals', desc: 'Sahada geliştirilmiş, güçlendirilmiş donanım.' },
  { id: 'efsanevi', name: 'Efsanevi', idx: 2, price: 400, kind: 'crystals', desc: 'Destanlara konu olan görkemli bir görünüm.' },
  { id: 'kozmik', name: 'Kozmik', idx: 3, price: 700, kind: 'crystals', desc: 'Yıldız enerjisiyle dokunmuş kozmik kıyafet.' },
  { id: 'alt_evren', name: 'Alternatif Evren', idx: 4, price: 500, kind: 'crystals', desc: 'Başka bir evrendeki versiyonu.' },
  { id: 'gelecek', name: 'Gelecek', idx: 5, price: 500, kind: 'crystals', desc: 'Yüzyıllar sonrasının teknolojisiyle.' },
  { id: 'gecmis', name: 'Geçmiş', idx: 6, price: 450, kind: 'crystals', desc: 'Kadim çağlardan kalma bir görünüm.' },
  { id: 'etkinlik', name: 'Özel Etkinlik', idx: 7, price: 0, kind: 'event', desc: 'Yalnızca haftalık etkinlik mağazasından alınır.' },
  { id: 'animasyonlu', name: 'Animasyonlu', idx: 8, price: 900, kind: 'crystals', desc: 'Hareketli efekt parçalarıyla canlı kostüm.' },
  { id: 'gizli', name: 'Gizli', idx: 9, price: 0, kind: 'secret', desc: 'Gizli bir koşulla açılır.' },
];
export const TIER_IDS = TIERS.map(t => t.id);
export const TIER = Object.fromEntries(TIERS.map(t => [t.id, t]));
export const EVENT_IDS = ['ev1', 'ev2', 'ev3', 'ev4', 'ev5', 'ev6', 'ev7', 'ev8'];

// ------------------------------------------------------------------ part knowledge (contract lists, v1 + v2)
const KNOWN_PARTS = new Set((
  'helmet_full helmet_visor helmet_wolf helmet_samurai mask_eye mask_full mask_grin hood crown horns halo clock_halo antenna fox_ears ' +
  'hair_long hair_spiky hair_bun beard goggles flame_head crystal_head chest_plate chest_gem shoulder_pads shoulder_spikes shoulder_rockets ' +
  'cape cape_holo wing_cape scarf belt backpack jetpack wings_mech wings_feather wings_energy tail fur_collar spine_crystals lab_coat robe ' +
  'samurai_armor plates_orbit nebula_body gauntlets boxing_gloves bracers arm_cannon rope_launchers boots_armored jet_boots greaves knee_spikes ' +
  'hoverboard sword katana greatsword void_sword axe glaive spear banner_spear staff time_staff bow pistol rifle daggers whip chain yoyo ' +
  'disc_shield orb book scythe batons eyes_glow glow_lines aura runes_orbit orbit_orbs electric_arcs crystal_shards lava_cracks water_body ' +
  'light_prism stars_sparkle ' +
  'helmet_knight helmet_bug helmet_tech_full mask_oni mask_plague mask_crystal visor_band crown_spikes crown_halo_double horns_ram horns_long ' +
  'ears_elf third_eye head_fins tentacle_crown skull_helm hat_wizard hood_tech armor_heavy armor_light chest_runes chest_core_tri ' +
  'shoulder_wings shoulder_crystal cape_tattered cape_long cloak_feather sash harness quiver sheath_back wings_bat wings_crystal ' +
  'wings_butterfly wings_mech2 tail_scorpion tail_crystal back_ring back_portal spikes_back tabard scarf_long tubes_back claws_energy ' +
  'arm_shield arm_drill gauntlet_big bracers_rune leg_armor boots_wing boots_spike roller_boots tentacle_arms hammer mace halberd trident ' +
  'chakram twin_blades energy_bow sniper gatling cannon_shoulder wand tome_floating lantern fan_blades scythe_double gun_blade shield_tower ' +
  'shield_energy fx_fire_aura fx_ice_aura fx_void_aura fx_light_rays fx_leaves fx_bubbles fx_glitch fx_sparks fx_smoke_trail fx_rings ' +
  'fx_petals fx_code_rain fx_ember_float fx_star_crown').split(' '));
const HAIR_STYLES = new Set(['short', 'long', 'ponytail', 'spiky', 'braid', 'mane', 'tendrils', 'bun', 'mohawk', 'afro', 'bald']);
const BODIES = new Set(['slim', 'athletic', 'heavy', 'brute', 'giant', 'cosmic', 'beast', 'robot']);
const ANIMS = new Set(['brawler', 'swords', 'gunner', 'mage', 'acrobat', 'heavy', 'flyer']);
const COLOR_KEYS = ['primary', 'secondary', 'accent', 'glow', 'skin', 'hair'];

// Exclusive slots: adding a part of a group removes the hero's existing parts of that group (no two helmets / two capes).
const GROUPS = {
  headcover: 'helmet_full helmet_visor helmet_wolf helmet_samurai mask_full hood flame_head crystal_head helmet_knight helmet_bug helmet_tech_full skull_helm hat_wizard hood_tech mask_plague',
  facemask: 'mask_eye mask_grin mask_oni mask_crystal visor_band goggles',
  crown: 'crown halo clock_halo crown_spikes crown_halo_double',
  horns: 'horns horns_ram horns_long',
  armor: 'chest_plate samurai_armor armor_heavy armor_light',
  cape: 'cape cape_holo wing_cape cape_tattered cape_long cloak_feather',
  wings: 'wings_mech wings_feather wings_energy wings_bat wings_crystal wings_butterfly wings_mech2 shoulder_wings',
  tail: 'tail tail_scorpion tail_crystal',
  boots: 'boots_armored jet_boots boots_wing boots_spike roller_boots',
  gloves: 'gauntlets boxing_gloves gauntlet_big',
  weapon: 'sword katana greatsword void_sword axe glaive spear banner_spear staff time_staff bow pistol rifle daggers whip chain yoyo orb book ' +
    'scythe batons hammer mace halberd trident chakram twin_blades energy_bow sniper gatling wand lantern fan_blades scythe_double gun_blade',
  shield: 'disc_shield shield_tower shield_energy arm_shield',
};
const GROUP_OF = {};
for (const g in GROUPS) for (const t of GROUPS[g].split(' ')) GROUP_OF[t] = g;

const ANIMATED_FX = new Set(['aura', 'runes_orbit', 'orbit_orbs', 'electric_arcs']);
/** Parts that register per-frame updaters (what the 'animasyonlu' tier requires). */
export function isAnimatedPart(type) { return typeof type === 'string' && (ANIMATED_FX.has(type) || type.startsWith('fx_')); }

// Shape fallbacks per tier, used when a theme gives no real shape change (or collides with another tier).
const FALLBACK = {
  gelismis: ['shoulder_pads', 'gauntlets', 'boots_armored', 'belt', 'armor_light', 'bracers'],
  efsanevi: ['cape_long', 'crown', 'shoulder_spikes', 'armor_heavy', 'bracers_rune', 'sash'],
  kozmik: ['nebula_body', 'stars_sparkle', 'back_ring', 'crown_halo_double', 'fx_star_crown', 'shoulder_crystal'],
  alt_evren: ['mask_oni', 'spikes_back', 'cape_tattered', 'horns_long', 'claws_energy', 'tail_scorpion'],
  gelecek: ['helmet_tech_full', 'visor_band', 'tubes_back', 'wings_mech2', 'jet_boots', 'harness'],
  gecmis: ['tabard', 'helmet_knight', 'cape_tattered', 'quiver', 'leg_armor', 'fur_collar'],
  etkinlik: ['fx_star_crown', 'scarf_long', 'fx_petals', 'crown_spikes', 'sash', 'fx_rings'],
  animasyonlu: ['aura', 'runes_orbit', 'orbit_orbs', 'electric_arcs', 'fx_rings', 'fx_sparks', 'fx_ember_float'],
  gizli: ['hood', 'cloak_feather', 'mask_plague', 'third_eye', 'fx_void_aura', 'spikes_back'],
};

// Generic themes used when a class template lacks a tier (keeps every hero at 10 real costumes).
const DEFAULT_THEMES = {
  gelismis: [
    { names: ['Saha Zırhı', 'Taktik Kabuk'], desc: 'Takviyeli omuzluklar ve sağlam eldivenlerle sahaya göre güçlendirilmiş donanım.',
      model: { heightMul: 1.03, addParts: [{ type: 'shoulder_pads', color: 'secondary' }, { type: 'gauntlets', color: 'secondary', side: 'both' }], colors: { primary: 'light:-0.08' } }, bonus: { def: 0.03 } },
    { names: ['Keskin Kesim', 'Hafif Akıncı'], desc: 'Hafif zırh ve uzun atkıyla çevik bir sürüm.',
      model: { body: 'slim', addParts: [{ type: 'armor_light', color: 'primary' }, { type: 'scarf_long', color: 'accent' }], colors: { accent: 'hue:+25' } }, bonus: { spd: 0.03 } },
  ],
  efsanevi: [
    { names: ['Destan Zırhı', 'Şan Örtüsü'], desc: 'Altın işlemeli ağır zırh ve yere değen uzun pelerin.',
      model: { heightMul: 1.06, addParts: [{ type: 'armor_heavy', color: 'primary' }, { type: 'cape_long', color: 'accent' }, { type: 'crown', color: '#facc15', glow: true }], colors: { secondary: '#facc15' } }, bonus: { atk: 0.04 } },
    { names: ['Kadim Yemin', 'Ölümsüz Ant'], desc: 'Rün işlemeli kolluklar ve dikenli omuzlarla yemin edilmiş bir savaşçı.',
      model: { addParts: [{ type: 'bracers_rune', color: 'glow', glow: true, side: 'both' }, { type: 'shoulder_spikes', color: 'secondary' }], colors: { primary: 'sat:+0.15' } }, bonus: { hp: 0.04 } },
  ],
  kozmik: [
    { names: ['Yıldız Dokuması', 'Nebula Örtüsü'], desc: 'Bedenine nebula ışıltısı ve sırtında yıldız halkası.',
      model: { body: 'cosmic', heightMul: 1.08, addParts: [{ type: 'nebula_body', color: 'glow', glow: true }, { type: 'back_ring', color: 'glow', glow: true }], colors: { primary: '#1e1b4b', glow: 'hue:+60' } }, fxColor: 'hue:+60', bonus: { atk: 0.05 } },
    { names: ['Galaksi Tacı', 'Sonsuzluk Kabuğu'], desc: 'Çift halelı taç ve yörüngede dönen kürelerle kozmik bir görünüm.',
      model: { addParts: [{ type: 'crown_halo_double', color: 'glow', glow: true }, { type: 'orbit_orbs', color: 'glow', glow: true }, { type: 'stars_sparkle', color: 'glow', glow: true }], colors: { secondary: 'hue:+90' } }, fxColor: 'hue:+90', bonus: { crit: 3 } },
  ],
  alt_evren: [
    { names: ['Ters Yansıma', 'Kırık Ayna'], desc: 'Renkleri tersine dönmüş, maskeli ve dikenli bir öteki benlik.',
      model: { addParts: [{ type: 'mask_oni', color: 'accent' }, { type: 'spikes_back', color: 'secondary' }], colors: { primary: 'swap:secondary', secondary: 'swap:primary', glow: 'hue:+180' } }, fxColor: 'hue:+180', bonus: { atk: 0.04 } },
    { names: ['Gölge Hat', 'Öteki Yol'], desc: 'Yırtık pelerinli, boynuzlu karanlık bir versiyon.',
      model: { body: 'brute', addParts: [{ type: 'cape_tattered', color: '#111827' }, { type: 'horns_long', color: 'secondary' }], colors: { primary: 'light:-0.25', glow: '#ef4444' } }, fxColor: '#ef4444', bonus: { hp: 0.04 } },
  ],
  gelecek: [
    { names: ['Neon Çağı', 'Kuantum Kabuk'], desc: 'Tam kapalı teknolojik kask ve sırt boruları; yüzyıllar sonrasının savaş giysisi.',
      model: { body: 'robot', addParts: [{ type: 'helmet_tech_full', color: 'primary' }, { type: 'tubes_back', color: 'glow', glow: true }, { type: 'glow_lines', color: 'glow', glow: true }], colors: { glow: '#22d3ee', secondary: 'light:+0.15' } }, fxColor: '#22d3ee', bonus: { spd: 0.04 } },
    { names: ['Yıl 3000', 'Yörünge Pilotu'], desc: 'Mekanik kanatlar ve jet botlarıyla gelecekten gelen bir pilot.',
      model: { addParts: [{ type: 'wings_mech2', color: 'secondary' }, { type: 'jet_boots', color: 'glow', glow: true }, { type: 'visor_band', color: 'glow', glow: true }], colors: { primary: 'sat:-0.3' } }, bonus: { spd: 0.03, atk: 0.02 } },
  ],
  gecmis: [
    { names: ['İlk Çağ', 'Bozkır Akıncısı'], desc: 'Kürk yakalı, sadaklı ve deri zırhlı kadim bir akıncı.',
      model: { addParts: [{ type: 'fur_collar', color: '#78350f' }, { type: 'quiver', color: '#92400e' }, { type: 'leg_armor', color: 'secondary' }], colors: { primary: '#7c2d12', secondary: 'sat:-0.4' } }, bonus: { hp: 0.03, atk: 0.02 } },
    { names: ['Kayıp Hanedan', 'Kadim Muhafız'], desc: 'Şövalye miğferi ve armalı yelekle eski bir hanedanın muhafızı.',
      model: { body: 'heavy', addParts: [{ type: 'helmet_knight', color: 'secondary' }, { type: 'tabard', color: 'accent' }], colors: { secondary: '#9ca3af' } }, bonus: { def: 0.05 } },
  ],
  etkinlik: [
    { names: ['Festival Işıltısı', 'Şenlik Giysisi'], desc: 'Yıldız taçlı ve uçuşan yapraklı bir kutlama kostümü.',
      model: { addParts: [{ type: 'fx_star_crown', color: '#facc15', glow: true }, { type: 'fx_petals', color: '#f472b6', glow: true }, { type: 'sash', color: 'accent' }], colors: { accent: '#f472b6' } }, fxColor: '#f9a8d4', bonus: { crit: 2 } },
    { names: ['Turnuva Şampiyonu', 'Zafer Kutlaması'], desc: 'Dikenli taç ve uzun atkıyla turnuva galibinin kıyafeti.',
      model: { addParts: [{ type: 'crown_spikes', color: '#facc15', glow: true }, { type: 'scarf_long', color: 'primary' }], colors: { secondary: '#facc15' } }, bonus: { atk: 0.03 } },
  ],
  animasyonlu: [
    { names: ['Canlı Işık', 'Titreşim'], desc: 'Bedeninin etrafında dönen rünler ve sürekli dalgalanan bir aura.',
      model: { addParts: [{ type: 'aura', color: 'glow', glow: true }, { type: 'runes_orbit', color: 'glow', glow: true }, { type: 'fx_rings', color: 'glow', glow: true }], colors: { glow: 'light:+0.15' } }, fxColor: 'light:+0.15', bonus: { atk: 0.05 } },
    { names: ['Akış', 'Elektrik Dalgası'], desc: 'Gövdesinde çakan elektrik arkları ve yörüngede dönen küreler.',
      model: { addParts: [{ type: 'electric_arcs', color: 'glow', glow: true }, { type: 'orbit_orbs', color: 'glow', glow: true }, { type: 'fx_sparks', color: 'glow', glow: true }], colors: { glow: 'hue:+40' } }, fxColor: 'hue:+40', bonus: { crit: 3 } },
  ],
  gizli: [
    { names: ['Mühürlü Suret', 'Saklı Yemin'], desc: 'Kapüşonlu, üçüncü gözü açılmış gizemli bir suret.',
      model: { addParts: [{ type: 'hood', color: '#111827' }, { type: 'third_eye', color: 'glow', glow: true }, { type: 'fx_void_aura', color: 'glow', glow: true }], colors: { primary: '#0b0b14', glow: '#a855f7' } }, fxColor: '#a855f7', bonus: { atk: 0.05, crit: 2 } },
    { names: ['Kayıp Kayıt', 'Sır Perdesi'], desc: 'Tüylü pelerin ve veba maskesiyle tarihten silinmiş bir benlik.',
      model: { addParts: [{ type: 'cloak_feather', color: '#1f2937' }, { type: 'mask_plague', color: 'secondary' }], colors: { secondary: 'light:-0.2' } }, bonus: { hp: 0.05, def: 0.03 } },
  ],
};
const DEFAULT_BONUS = { gelismis: { def: 0.03 }, efsanevi: { atk: 0.04 }, kozmik: { atk: 0.05 }, alt_evren: { atk: 0.04 }, gelecek: { spd: 0.04 },
  gecmis: { hp: 0.04 }, etkinlik: { crit: 2 }, animasyonlu: { atk: 0.05 }, gizli: { atk: 0.05, crit: 2 } };

// ------------------------------------------------------------------ colors
const HEX6 = /^#[0-9a-fA-F]{6}$/;
function parseHex(hex) {
  if (typeof hex !== 'string') return null;
  if (hex.length === 7 && HEX6.test(hex)) { const n = parseInt(hex.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; } // fast path
  let s = hex.length === 7 && hex.charCodeAt(0) === 35 ? hex.slice(1) : hex.trim();
  if (s[0] === '#') s = s.slice(1);
  if (s.length === 3) s = s[0] + s[0] + s[1] + s[1] + s[2] + s[2];
  if (s.length !== 6) return null;
  for (let i = 0; i < 6; i++) { const k = s.charCodeAt(i); if (!((k >= 48 && k <= 57) || (k >= 65 && k <= 70) || (k >= 97 && k <= 102))) return null; }
  const n = parseInt(s, 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
const HEX2 = Array.from({ length: 256 }, (_, i) => (i < 16 ? '0' : '') + i.toString(16));
const h2 = (v) => HEX2[v <= 0 ? 0 : v >= 255 ? 255 : Math.round(v) | 0];
const toHex = (r, g, b) => '#' + h2(r) + h2(g) + h2(b);
function rgbToHsl(r, g, b) {
  r /= 255; g /= 255; b /= 255;
  const mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2;
  if (mx === mn) return [0, 0, l];
  const d = mx - mn, s = l > 0.5 ? d / (2 - mx - mn) : d / (mx + mn);
  let h = mx === r ? (g - b) / d + (g < b ? 6 : 0) : mx === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return [h * 60, s, l];
}
function hslToHex(h, s, l) {
  h = ((h % 360) + 360) % 360 / 360;
  if (s <= 0) { const v = l * 255; return toHex(v, v, v); }
  const q = l < 0.5 ? l * (1 + s) : l + s - l * s, p = 2 * l - q;
  const f = (t) => { if (t < 0) t += 1; if (t > 1) t -= 1; return t < 1 / 6 ? p + (q - p) * 6 * t : t < 1 / 2 ? q : t < 2 / 3 ? p + (q - p) * (2 / 3 - t) * 6 : p; };
  return toHex(f(h + 1 / 3) * 255, f(h) * 255, f(h - 1 / 3) * 255);
}
const clamp01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);

/**
 * Apply a color op to a hex color. op: '#hex' | 'hue:+40' | 'light:+0.2' | 'sat:-0.3' | 'swap:secondary' (needs `colors`)
 * | 'mix:#hex:0.5'; several ops may be chained with spaces/commas ('swap:accent hue:+20'). Bad ops are ignored.
 * Always returns a lowercase '#rrggbb' (falls back to '#808080' for an unparsable input with no usable op).
 */
export function applyColorOp(hex, op, colors) {
  let rgb = parseHex(hex) || [128, 128, 128];
  if (typeof op !== 'string' || !op) return toHex(rgb[0], rgb[1], rgb[2]);
  const toks = op.split(/[\s,;]+/);
  for (const tk of toks) {
    if (!tk) continue;
    if (tk[0] === '#') { const c = parseHex(tk); if (c) rgb = c; continue; }
    const i = tk.indexOf(':'); if (i < 0) continue;
    const k = tk.slice(0, i).toLowerCase(), v = tk.slice(i + 1);
    if (k === 'swap') { const c = parseHex(colors?.[v]); if (c) rgb = c; continue; }
    if (k === 'mix') {
      const j = v.lastIndexOf(':'); const c = parseHex(j > 0 ? v.slice(0, j) : v); const t = j > 0 ? clamp01(parseFloat(v.slice(j + 1)) || 0.5) : 0.5;
      if (c) rgb = [rgb[0] + (c[0] - rgb[0]) * t, rgb[1] + (c[1] - rgb[1]) * t, rgb[2] + (c[2] - rgb[2]) * t];
      continue;
    }
    const n = parseFloat(v); if (!Number.isFinite(n)) continue;
    let [hh, ss, ll] = rgbToHsl(rgb[0], rgb[1], rgb[2]);
    if (k === 'hue') hh += n; else if (k === 'light') ll = clamp01(ll + n); else if (k === 'sat') ss = clamp01(ss + n); else continue;
    const c = parseHex(hslToHex(hh, ss, ll)); if (c) rgb = c;
  }
  return toHex(rgb[0], rgb[1], rgb[2]);
}

// ------------------------------------------------------------------ tier styling (v3 graphics pass, rev 2)
// The 10 tiers read as a CLIMB (LEVEL 1 → 6):
//  - low  (gelismis, efsanevi): clean. One or two upgrade parts, a single trim metal, the base costume's minor extras and
//    sparkles dropped, no new glow.
//  - mid  (kozmik, alt_evren, gelecek, gecmis): patterned suit surfaces (star field, carbon, leather), trims and accent parts,
//    iridescent crystal / emissive seams where the theme fits.
//  - high (etkinlik, animasyonlu, gizli): premium metals (gold / chrome accent drives every trim, crown, pauldron and buckle),
//    emissive seams (glow_lines), a signature part and an aura.
// Palette rules: the hero hue H stays on the suit in every tier (identity) except where the tier IS a colour change
// (alt_evren swap, kozmik space tint keeps 55 % of H); trims are gold / chrome / bronze or a split-complementary of H; glows are
// saturated and mid-light (l ≤ 0.62 → bloom reads as colour, never a white-out); no hue lerp across > 100° (it passes through
// mud); acid lime only for heroes that are green themselves. Theme-set colour keys are always respected.
// Budget: estimated part triangles per quality (measured on the athletic rig, hundreds of tris) keep every tier under a
// per-quality cap; base extras go first, then the tier's optional parts — theme parts, weapons and shields never.
const hslOf = (hex) => { const c = parseHex(hex) || [128, 128, 128]; return rgbToHsl(c[0], c[1], c[2]); };
const hsl = (h, s, l) => hslToHex(h, clamp01(s), clamp01(l));
const clampR = (v, a, b) => (v < a ? a : v > b ? b : v);
const hueLerp = (a, b, t) => { const d = ((b - a + 540) % 360) - 180; return (a + d * t + 360) % 360; };
const hueDist = (a, b) => Math.abs(((b - a + 540) % 360) - 180);
/** Hue lerp that never crosses the wheel: beyond 100° apart it snaps to the nearer end instead of passing through mud. */
const hueTo = (a, b, t) => (hueDist(a, b) > 100 ? (t < 0.5 ? a : b) : hueLerp(a, b, t));
const isLime = (h) => { h = ((h % 360) + 360) % 360; return h > 65 && h < 140; };
/** Keep a glow hue out of the acid lime band (65°–140°) unless the hero itself is green. */
const deLimeFor = (h, green) => { h = ((h % 360) + 360) % 360; return !green && isLime(h) ? (h < 100 ? 48 : 152) : h; };
/** Yellow hues turn olive when darkened: true when (h, l) would read as mud. */
const isMuddy = (h, l) => { h = ((h % 360) + 360) % 360; return h > 40 && h < 75 && l < 0.42; };
const clampHue = (h, a, b) => { h = ((h % 360) + 360) % 360; if (h >= a && h <= b) return h; return hueDist(h, a) < hueDist(h, b) ? a : b; };
/** Glow colour that blooms as a colour: saturated, mid-light. */
const glowCol = (h, s) => hsl(h, clampR(s, 0.72, 0.92), isLime(h) ? 0.5 : (h > 40 && h < 65 ? 0.55 : 0.6));
/** rgb mix of two hex colors → [h,s,l] (t = share of b). */
function mixHsl(a, b, t) {
  const x = parseHex(a) || [128, 128, 128], y = parseHex(b) || x;
  return rgbToHsl(x[0] + (y[0] - x[0]) * t, x[1] + (y[1] - x[1]) * t, x[2] + (y[2] - x[2]) * t);
}
// premium trim metals (accent → 'trim'/'acc' materials are metal 0.7–0.85, so these read as real gold / chrome / bronze)
const GOLD = (k) => hsl(40 + k * 2, 0.74, 0.52);
const CHROME = (h) => hsl(h, 0.07, 0.76);
const BRONZE = (k) => hsl([24, 30, 36][k % 3], 0.56, 0.44);
const S = (s) => new Set(s.split(' '));
const SHOULDER = S('shoulder_pads shoulder_spikes shoulder_rockets shoulder_crystal shoulder_wings cannon_shoulder');
const WAIST = S('belt harness sash scarf scarf_long');
const ARMWEAR = S('gauntlets boxing_gloves gauntlet_big bracers bracers_rune claws_energy');
const FX_LIKE = S('stars_sparkle glow_lines lava_cracks crystal_shards light_prism');
const TECH = S('glow_lines visor_band helmet_tech_full hood_tech tubes_back jet_boots jetpack wings_mech wings_mech2 cape_holo fx_code_rain fx_glitch ' +
  'electric_arcs roller_boots hoverboard antenna shoulder_rockets');
const ANTIQUE = S('tabard fur_collar cape_tattered quiver robe hood helmet_knight helmet_samurai samurai_armor fx_petals fx_leaves');
// minor extras of the BASE costume, dropped first (in this order) when a tier costume would get cluttered or too heavy
const DECOR = ['stars_sparkle', 'fx_glitch', 'glow_lines', 'chest_gem', 'sash', 'scarf', 'scarf_long', 'belt', 'harness', 'tabard', 'knee_spikes',
  'leg_armor', 'greaves', 'bracers', 'bracers_rune', 'backpack', 'fur_collar', 'goggles', 'antenna', 'light_prism', 'crystal_shards'];
const NEVER_DROP = new Set(['weapon', 'shield']);
// hard-wearing base pieces that take the tier's trim metal (gold / chrome / bronze) on mid and high tiers
const METAL_GROUPS = new Set(['crown', 'boots', 'gloves']);
const CROWN_BELT = S('crown belt');
const METAL_TYPES = S('shoulder_pads shoulder_spikes shoulder_rockets cannon_shoulder bracers bracers_rune greaves knee_spikes leg_armor belt chest_plate');
const SPARKLE = S('stars_sparkle glow_lines'), GLITCH = S('fx_glitch');
// richness ladder (what the lineup reads as a climb) → part cap; fx cap per tier
const LEVEL = { gelismis: 1, efsanevi: 2, kozmik: 3, alt_evren: 3, gelecek: 4, gecmis: 4, etkinlik: 5, animasyonlu: 6, gizli: 6 };
const PART_CAP = [9, 6, 7, 8, 8, 8, 9];
const PART_CAP_TIER = { alt_evren: 7 }; // the mirror self trades its base extras for seams + mask
const FX_CAP = { gelismis: 0, efsanevi: 1, kozmik: 2, alt_evren: 1, gelecek: 1, gecmis: 1, etkinlik: 2, animasyonlu: 3, gizli: 2 };
const NO_SURFACE = S('robot cosmic beast');
// Estimated added triangles per part (hundreds; low / medium / high) — parts not listed cost ≈ 3/4/5. Measured with
// buildFromSpec on the athletic rig (Dec 29). Caps below keep the hero triangle budgets of test/model-core-v2 (high ≤ 45k
// with hair and the heaviest bodies) and keep low/medium tiers no heavier than before this pass.
const COST = {};
('hair_long 5 4 0|hair_bun 6 4 0|skull_helm 8 9 3|helmet_tech_full 5 7 3|helmet_visor 4 7 3|tome_floating 5 5 5|orbit_orbs 6 6 6|helmet_bug 5 9 6|' +
  'cape_long 3 6 6|halo 6 6 6|greatsword 1 1 7|twin_blades 5 6 7|harness 5 6 7|leg_armor 4 6 7|mask_eye 3 5 7|energy_bow 5 6 7|helmet_full 5 10 8|' +
  'crown_halo_double 4 6 8|scarf 2 5 8|arm_shield 4 6 8|bow 3 5 8|cloak_feather 3 7 8|helmet_samurai 5 8 8|cape_tattered 4 8 8|lantern 8 8 8|' +
  'horns_long 3 5 8|rifle 3 5 8|chakram 5 7 8|time_staff 8 8 8|lava_cracks 8 8 8|boots_spike 3 6 8|wings_butterfly 3 5 9|shoulder_wings 7 8 9|' +
  'sword 3 6 9|chest_runes 8 9 9|scythe 2 2 9|daggers 3 3 9|runes_orbit 9 9 9|spear 3 7 9|orb 10 10 10|mask_oni 5 7 10|knee_spikes 2 2 10|' +
  'glaive 4 4 10|fx_fire_aura 6 10 10|fx_void_aura 8 9 10|backpack 2 2 10|clock_halo 10 10 10|wings_energy 7 9 11|nebula_body 11 11 11|' +
  'banner_spear 4 8 11|shield_energy 10 10 11|tubes_back 5 8 11|tentacle_arms 5 9 11|axe 4 4 11|fur_collar 3 4 11|wings_crystal 2 3 11|' +
  'mask_grin 4 8 11|katana 4 9 11|wings_mech2 11 11 12|water_body 12 12 12|boots_wing 7 9 12|tentacle_crown 3 8 12|roller_boots 5 8 12|staff 3 8 12|' +
  'mask_plague 7 9 12|fan_blades 8 12 12|lab_coat 6 6 13|plates_orbit 3 3 13|belt 4 9 13|wing_cape 5 9 13|batons 6 6 13|bracers_rune 10 12 13|' +
  'claws_energy 14 14 14|chain 14 14 14|fx_rings 8 11 14|back_ring 9 12 15|horns_ram 9 12 16|jetpack 6 6 16|bracers 5 8 17|chest_plate 5 11 17|' +
  'horns 5 5 17|robe 8 8 17|back_portal 10 14 18|crown 3 3 19|wings_mech 7 15 19|jet_boots 7 12 19|cape 4 9 19|disc_shield 3 3 20|' +
  'boxing_gloves 11 11 20|tail_scorpion 8 16 20|shoulder_rockets 8 8 21|greaves 3 8 24|wings_bat 3 6 24|samurai_armor 6 7 27|armor_heavy 10 18 29|' +
  'wings_feather 6 17 32|boots_armored 7 15 32|gauntlets 5 12 36|shoulder_pads 7 10 36|shoulder_spikes 10 13 40|' +
  'electric_arcs 0 0 0|fx_sparks 0 0 0|fx_glitch 0 0 0|fx_petals 0 0 0|fx_code_rain 0 0 0|fx_leaves 0 0 0|stars_sparkle 0 0 0|eyes_glow 1 1 1|' +
  'fx_smoke_trail 0 0 1|fx_ember_float 1 1 1|fx_bubbles 1 1 1|fx_light_rays 1 1 2|aura 1 1 4|glow_lines 2 2 6|visor_band 1 2 2|spikes_back 1 1 2|' +
  'shoulder_crystal 2 2 2|chest_core_tri 1 1 1|third_eye 3 3 3|hood 2 2 3|crown_spikes 1 2 3|fx_star_crown 3 3 3|armor_light 3 4 5|sash 2 3 4')
  .split('|').forEach(s => { const a = s.split(' '); COST[a[0]] = [+a[1], +a[2], +a[3]]; });
const COST_CAP = [52, 84, 130];
const COST_DEF = [3, 4, 5];
const partCost = (t, q) => (COST[t] || COST_DEF)[q];
function partsCost(parts, q) { let n = 0; for (const p of parts) n += partCost(p.type, q); return n; }
// Özel Etkinlik palettes per weekly event (festive, each a 3-colour harmony: lead hue, gold/silver accent, sparkle glow;
// glows are saturated mid-light like glowCol, so the festive fx bloom as colour)
const EVENT_LOOK = {
  ev1: { lead: 356, accent: '#e8b43c', glow: hsl(24, 0.95, 0.6), fx: 'fx_ember_float' },   // bayram: crimson + gold
  ev2: { lead: 205, accent: '#cfd8e3', glow: hsl(200, 0.9, 0.6), fx: 'stars_sparkle' },     // kış şenliği: ice blue + silver
  ev3: { lead: 335, accent: '#e9c46a', glow: hsl(330, 0.85, 0.62), fx: 'fx_petals' },         // bahar: rose + butter gold
  ev4: { lead: 24, accent: '#b48cf0', glow: hsl(26, 0.95, 0.56), fx: 'fx_ember_float' },     // hasat gecesi: pumpkin + lilac
  ev5: { lead: 178, accent: '#f0b84c', glow: hsl(8, 0.9, 0.62), fx: 'fx_bubbles' },        // yaz: turquoise + coral
  ev6: { lead: 300, accent: '#5fe3f0', glow: hsl(318, 0.9, 0.6), fx: 'fx_rings' },          // ışık festivali: magenta + cyan
  ev7: { lead: 222, accent: '#e6b53a', glow: hsl(42, 0.95, 0.56), fx: 'fx_star_crown' },     // turnuva: royal blue + gold
  ev8: { lead: 238, accent: '#c9cfdc', glow: hsl(46, 0.95, 0.58), fx: 'stars_sparkle' },     // yıldız gecesi: navy + silver
};

function hasT(parts, t) { for (let i = 0; i < parts.length; i++) if (parts[i].type === t) return true; return false; }
function hasGrp(parts, g) { for (let i = 0; i < parts.length; i++) if (GROUP_OF[parts[i].type] === g) return true; return false; }
function hasSet(parts, set) { for (let i = 0; i < parts.length; i++) if (set.has(parts[i].type)) return true; return false; }

/** Restyle one tier costume in place: colors (unless the theme set that key), surface, signature parts, declutter, budget. */
function styleTier(tier, hero, model, themeTypes, setCols, themeBody) {
  const c = model.colors, parts = model.parts;
  const fixed = (k) => setCols !== null && typeof setCols[k] === 'string';
  const put = (k, v) => { if (!fixed(k)) c[k] = v; };
  const [ph, ps, pl] = hslOf(c.primary), [sh, ss] = hslOf(c.secondary), [ah, as, al] = hslOf(c.accent), [gh, gs] = hslOf(c.glow);
  // hero hue: primary unless greyish, then accent, then glow
  const H = ps > 0.12 ? ph : as > 0.12 ? ah : gh;
  const HS = ps > 0.12 ? ps : as > 0.12 ? as : gs;
  const grey = ps <= 0.08;
  const green = HS > 0.12 && isLime(H) || isLime(gh) && gs > 0.3 && hueDist(gh, H) < 50;
  const lv = LEVEL[tier] || 1;
  const sig = [], opt = [];
  const has = (t) => hasT(parts, t), hasG = (g) => hasGrp(parts, g), hasIn = (set) => hasSet(parts, set);
  /** add a tier part; optional ones are the first to go when the costume runs over its budget */
  const add = (p, optional) => { addExclusive(parts, p); sig.push(p.type); if (optional) opt.push(p.type); };
  const dropBase = (set) => { for (let i = parts.length - 1; i >= 0; i--) if (set.has(parts[i].type) && !themeTypes.includes(parts[i].type)) parts.splice(i, 1); };
  const headFree = !hasG('headcover');
  const faceFree = headFree && !hasG('facemask');
  const backFree = () => !hasG('cape') && !hasG('wings');
  const surf = (s) => { if (!NO_SURFACE.has(model.body)) model.surface = s; };
  /** base armour pieces (not theme parts, not glowing, not hand-picked hex colours) → the tier's metal or plate colour */
  const metalize = (key, only) => {
    for (const p of parts) {
      if (p.glow || themeTypes.includes(p.type) || (p.color && p.color[0] === '#')) continue;
      if (!(METAL_TYPES.has(p.type) || METAL_GROUPS.has(GROUP_OF[p.type]))) continue;
      if (only && !only.has(p.type) && !only.has(GROUP_OF[p.type])) continue;
      p.color = key;
    }
  };
  const pick = (n) => hashStr(hero.id + ':sty:' + tier) % n;
  const warm = H < 62 || H >= 330;
  const glowH = deLimeFor(gh, green);

  switch (tier) {
    case 'gelismis': { // L1 field upgrade: deeper hero colour, gunmetal plates, one crisp hero accent — clean, no new glow
      put('primary', hsl(H, grey ? ps : clampR(ps, 0.35, 0.72), clampR(pl * 0.88, 0.2, 0.44)));
      put('secondary', hsl(H, 0.08, 0.58));
      put('accent', hsl(ah, clampR(as, 0.4, 0.75), clampR(al, 0.45, 0.58)));
      put('glow', glowCol(glowH, gs));
      metalize('secondary');
      if (!hasG('armor')) add({ type: 'armor_light', color: 'secondary' });
      if (!hasIn(SHOULDER)) add({ type: 'shoulder_pads', color: 'secondary' }, true);
      else if (!hasG('boots')) add({ type: 'boots_armored', color: 'secondary' }, true);
      dropBase(FX_LIKE);
      break;
    }
    case 'efsanevi': { // L2 regal: jewel-tone hero colour, ivory, ONE gold trim metal, long cape with gold lining, crown
      if (!grey && ph >= 35 && ph <= 70) put('primary', hsl(352, 0.6, 0.3)); // yellow base would turn olive next to gold: crimson instead
      else put('primary', hsl(H, grey ? ps : clampR(ps, 0.5, 0.8), clampR(pl, grey ? 0.16 : 0.24, grey ? 0.3 : 0.38)));
      put('secondary', hsl(42, 0.3, 0.84));
      put('accent', GOLD(pick(4)));
      put('glow', glowCol(hueDist(glowH, 46) > 90 ? glowH : hueLerp(glowH, 46, 0.35), gs));
      metalize('accent', CROWN_BELT);
      if (backFree()) add({ type: 'cape_long', color: 'primary', lining: 'accent' });
      if (!hasG('crown') && headFree) add({ type: 'crown', color: 'accent' }, true);
      else if (!hasIn(SHOULDER)) add({ type: 'shoulder_pads', color: 'accent' }, true);
      dropBase(SPARKLE);
      break;
    }
    case 'kozmik': { // L3 star-field suit (pattern), hero hue kept at 55 %, iridescent crystal pauldrons, halo
      const sp = clampHue(hueTo(grey ? 245 : H, 245, 0.45), 200, 310);
      put('primary', hsl(sp, grey ? 0.45 : clampR(ps, 0.45, 0.7), 0.17));
      put('secondary', hsl(clampHue(sp + (sp > 265 ? -40 : 40), 200, 320), 0.42, 0.34)); // analogous shift → pearlescent read
      put('glow', glowCol(glowH, gs));
      put('accent', hsl(deLimeFor(hslOf(c.glow)[0] + 30, green), 0.5, 0.7)); // pastel gem tint (crystal pauldrons, emblem): never white
      if (!themeBody && !(model.body === 'robot' || model.body === 'beast' || model.body === 'giant' || model.body === 'brute')) model.body = 'cosmic';
      if (model.body !== 'cosmic' && !has('nebula_body')) add({ type: 'nebula_body', color: 'glow', glow: true });
      if (!hasG('crown')) add({ type: 'halo', color: 'glow', glow: true });
      if (!hasIn(SHOULDER)) add({ type: 'shoulder_crystal', color: 'accent' }, true);
      break;
    }
    case 'alt_evren': { // L3 mirror self: inverted palette, complementary emissive seams, a mask — no floating glitch bars
      if (!fixed('primary') && !fixed('secondary')) { const p0 = c.primary; c.primary = c.secondary; c.secondary = p0; }
      put('glow', glowCol(deLimeFor(gh + 180, false), gs));
      put('accent', hsl(deLimeFor(ah + 180, false), clampR(as, 0.5, 0.8), clampR(al, 0.45, 0.56)));
      surf('suit');
      dropBase(GLITCH);
      if (!has('glow_lines')) add({ type: 'glow_lines', color: 'glow', glow: true });
      if (faceFree && parts.length <= 7) add({ type: 'mask_eye', color: 'secondary' }, true);
      else if (!has('spikes_back') && backFree()) add({ type: 'spikes_back', color: 'accent' }, true);
      break;
    }
    case 'gelecek': { // L4 sleek tech: graphite or white shell + hero-colour panels, chrome trims, cool seams, visor
      const dark = pl < 0.55;
      put('primary', dark ? hsl(H, grey ? ps : clampR(ps * 0.7, 0.18, 0.5), clampR(pl * 0.7, 0.15, 0.24)) : hsl(H, 0.1, 0.86));
      put('secondary', dark ? hsl(H, 0.08, 0.8) : hsl(H, grey ? 0.1 : clampR(ps, 0.4, 0.7), 0.36));
      const g2 = (gh >= 160 && gh <= 300) ? gh : (pick(3) === 0 ? 300 : 188);
      put('glow', glowCol(g2, 0.9));
      put('accent', CHROME(hslOf(c.glow)[0]));
      surf('carbon');
      dropBase(ANTIQUE);
      let n = 0;
      if (!hasG('facemask') && !hasG('headcover')) { add({ type: 'visor_band', color: 'glow', glow: true }); n++; }
      if (!has('glow_lines')) { add({ type: 'glow_lines', color: 'glow', glow: true }); n++; }
      if (!hasG('armor')) add({ type: 'armor_light', color: 'secondary' }, n >= 2);
      break;
    }
    case 'gecmis': { // L4 antique: earthy cloth + leather, burnished bronze/brass trims, warm low glow, no tech bits
      const [h1, s1, l1] = mixHsl(c.primary, '#6b4a2b', 0.35); put('primary', hsl(h1, Math.min(s1, 0.55), clampR(l1, 0.22, 0.4)));
      const [h2, s2, l2] = mixHsl(c.secondary, '#c8b38a', 0.55); put('secondary', hsl(h2, Math.min(s2, 0.35), clampR(l2, 0.5, 0.76)));
      put('accent', BRONZE(pick(3)));
      put('glow', glowCol(hueTo(35, gh, hueDist(gh, 35) < 40 ? 0.5 : 0), clampR(gs, 0.6, 0.8)));
      surf('leather');
      metalize('accent', S('crown shoulder_pads shoulder_spikes greaves knee_spikes'));
      dropBase(TECH);
      if (!hasIn(WAIST)) add({ type: 'belt', color: '#5a3b22' });
      if (!hasIn(ARMWEAR)) add({ type: 'bracers', color: '#6b4a2b' }, true);
      if (backFree()) add({ type: 'cape_tattered', color: 'primary', lining: 'secondary' }, true);
      break;
    }
    case 'etkinlik': { // L5 festive premium: hero hue (or event lead), event gold/silver metal, sparkle glow, sash/crown + fx
      const ev = EVENT_LOOK[eventFor(hero.id)] || EVENT_LOOK.ev1;
      const near = grey || hueDist(H, ev.lead) <= 90;
      put('primary', hsl(grey ? ev.lead : hueTo(H, ev.lead, near ? 0.4 : 0), grey ? 0.6 : clampR(ps, 0.5, 0.8), clampR(pl, 0.3, 0.44)));
      put('secondary', near ? hsl(ev.lead, 0.2, 0.86) : hsl(ev.lead, 0.55, 0.3)); // far event hue → second colour, not a mud lerp
      put('accent', ev.accent);
      put('glow', ev.glow);
      surf('suit');
      metalize('accent');
      if (!hasIn(WAIST) && !hasG('cape')) add({ type: 'sash', color: 'accent' });
      if (!hasG('crown') && headFree) add({ type: 'crown_spikes', color: 'accent' }, true);
      if (!themeTypes.some(t => isAnimatedPart(t) || FX_LIKE.has(t))) {
        if (!has(ev.fx)) add({ type: ev.fx, color: 'glow', glow: true });
      }
      if (!has('glow_lines')) add({ type: 'glow_lines', color: 'glow', glow: true }, true);
      break;
    }
    case 'animasyonlu': { // L6 living light: deeper suit so animated fx pop, gold (cool heroes) / chrome (warm heroes) metal, seams
      put('glow', glowCol(glowH, gs + 0.1));
      const la = clampR(pl * 0.8, 0.13, 0.32);
      put('primary', isMuddy(H, la) && !grey ? hsl(H - 14, clampR(ps, 0.55, 0.85), 0.36) : hsl(H, grey ? ps : clampR(ps, 0.35, 0.8), la)); // yellow → deep amber, not olive
      put('secondary', hsl(H, 0.12, 0.2));
      put('accent', warm ? CHROME(H) : GOLD(pick(4)));
      surf('metal'); // living metal: the whole suit picks up reflections in the hero colour
      metalize('accent');
      if (!has('glow_lines')) add({ type: 'glow_lines', color: 'glow', glow: true });
      if (!hasG('armor') && parts.length <= 6) add({ type: 'armor_light', color: 'accent' }, true); // gold / chrome breastplate
      break;
    }
    case 'gizli': { // L6 secret: deep hero-tinted cloth, eerie glow, tinted chrome, seams, hood/cloak, glowing eyes, dark aura
      const g4 = (gh >= 35 && gh <= 140 && !green) ? 275 : gh;
      const yel = !grey && isMuddy(H, 0.13); // a yellow hero cannot go near-black without turning olive: its hue moves to the trims
      put('primary', hsl(yel ? g4 : hueTo(H, g4, 0.3), grey ? Math.min(ps, 0.2) : clampR(ps, 0.25, 0.5), 0.13));
      put('secondary', hsl(hueTo(sh, g4, 0.5), Math.min(Math.max(ss, 0.1), 0.2), 0.2));
      put('glow', glowCol(g4, 0.85));
      put('accent', yel ? hsl(H - 6, 0.45, 0.6) : hsl(g4, 0.12, 0.7));
      surf('fabric');
      metalize('accent');
      if (headFree && model.body !== 'robot') add({ type: 'hood', color: 'primary' });
      else if (backFree()) add({ type: 'cloak_feather', color: 'primary' });
      if (!has('eyes_glow')) add({ type: 'eyes_glow', color: 'glow', glow: true });
      if (!has('glow_lines')) add({ type: 'glow_lines', color: 'glow', glow: true }, true);
      if (!themeTypes.some(t => isAnimatedPart(t)) && countAnimated(parts) === 0) add({ type: 'aura', color: 'glow', glow: true }, true);
      break;
    }
  }
  // premium capes: the tier's trim metal lines every cape from the regal tier up (material only, the theme's colour stays)
  if (lv >= 2 && tier !== 'kozmik' && tier !== 'alt_evren') for (const p of parts) if (GROUP_OF[p.type] === 'cape' && !p.lining && !p.glow) p.lining = 'accent';
  // neon guard: a theme hue shift can land on an acid suit colour; keep its hue, tame saturation / lightness
  let t = hslOf(c.primary);
  if ((t[1] > 0.78 && t[2] > 0.5) || (isLime(t[0]) && t[1] > 0.4 && t[2] > 0.42)) c.primary = hsl(t[0], Math.min(t[1], 0.72), isLime(t[0]) ? Math.min(t[2], 0.4) : Math.min(t[2], 0.5));
  // white-out guard (also for theme-set keys: the theme keeps its hue, the bloom stays colour): glow l <= 0.66, accent l <= 0.8
  t = hslOf(c.glow); if (t[2] > 0.66) c.glow = hsl(t[0], Math.max(t[1], 0.6), 0.62);
  t = hslOf(c.accent); if (t[2] > 0.8) c.accent = hsl(t[0], t[1], 0.78);
  declutter(tier, parts, themeTypes, sig, opt);
}

const keepP = (p, themeTypes, sig) => themeTypes.includes(p.type) || sig.includes(p.type);
const isFxT = (t) => isAnimatedPart(t) || t === 'stars_sparkle';
function overBudget(parts) {
  let a = 0, b = 0, c = 0;
  for (let i = 0; i < parts.length; i++) { const k = COST[parts[i].type] || COST_DEF; a += k[0]; b += k[1]; c += k[2]; }
  return a > COST_CAP[0] || b > COST_CAP[1] || c > COST_CAP[2];
}
/** Drop base DECOR extras (in DECOR order) while `need(parts)` holds. */
function dropDecor(parts, themeTypes, sig, need) {
  for (let d = 0; d < DECOR.length && need(parts); d++) {
    for (let i = 0; i < parts.length; i++) if (parts[i].type === DECOR[d] && !keepP(parts[i], themeTypes, sig)) { parts.splice(i, 1); d--; break; }
  }
}
function dropOpt(parts, opt, need) {
  for (let k = opt.length - 1; k >= 0 && need(parts); k--) for (let i = 0; i < parts.length; i++) if (parts[i].type === opt[k]) { parts.splice(i, 1); break; }
}
/** fx cap, part cap (base extras first, then optional tier parts), then the estimated triangle budget per quality. */
function declutter(tier, parts, themeTypes, sig, opt) {
  const fxCap = FX_CAP[tier] || 1;
  let fxN = 0; for (const p of parts) if (isFxT(p.type)) fxN++;
  for (let i = parts.length - 1; i >= 0 && fxN > fxCap; i--) {
    const t = parts[i].type;
    if (!isFxT(t) || keepP(parts[i], themeTypes, sig)) continue;
    if (tier === 'animasyonlu' && isAnimatedPart(t) && countAnimated(parts) <= 2) continue;
    parts.splice(i, 1); fxN--;
  }
  const cap = PART_CAP_TIER[tier] || PART_CAP[LEVEL[tier] || 1] || 9;
  if (parts.length > cap) {
    const need = (ps) => ps.length > cap;
    dropDecor(parts, themeTypes, sig, need);
    dropOpt(parts, opt, need); // a theme that already brought several parts stays readable
  }
  if (!overBudget(parts)) return;
  dropDecor(parts, themeTypes, sig, overBudget);
  dropOpt(parts, opt, overBudget);
  while (overBudget(parts)) { // heaviest remaining base extra (never weapons, shields, headgear, theme or tier parts)
    let bi = -1, bc = 0;
    for (let i = 0; i < parts.length; i++) {
      const p = parts[i], g = GROUP_OF[p.type];
      if (keepP(p, themeTypes, sig) || NEVER_DROP.has(g) || g === 'headcover') continue;
      if (tier === 'animasyonlu' && isAnimatedPart(p.type) && countAnimated(parts) <= 2) continue;
      const cc = partCost(p.type, 0) + partCost(p.type, 1) + partCost(p.type, 2);
      if (cc > bc) { bc = cc; bi = i; }
    }
    if (bi < 0) break;
    parts.splice(bi, 1);
  }
}

// ------------------------------------------------------------------ shape helpers
/** Shape identity of a model: body, height (cm), sorted part types. Colors/hair are NOT shape. */
export function shapeKey(model) {
  const m = model || {};
  const types = (m.parts || []).map(p => p?.type).filter(Boolean).sort();
  return (m.body || 'athletic') + '|' + Math.round((+m.height || 1.85) * 100) + '|' + types.join(',');
}
/** True when costumeModel (full spec or v1 partial) changes body, height or parts of baseModel. */
export function differsInShape(baseModel, costumeModel) {
  const b = baseModel || {}, c = costumeModel || {};
  const parts = Array.isArray(c.parts) ? c.parts : [...(b.parts || []), ...(c.addParts || [])];
  return shapeKey(b) !== shapeKey({ body: c.body ?? b.body, height: c.height ?? b.height, parts });
}

// ------------------------------------------------------------------ naming (Turkish)
const ELEMENT_WORD = { fire: 'Alev', ice: 'Buz', lightning: 'Şimşek', water: 'Dalga', nature: 'Yaprak', void: 'Boşluk', light: 'Işık',
  shadow: 'Gölge', cosmic: 'Yıldız', tech: 'Devre', sound: 'Yankı', time: 'Zaman', crystal: 'Kristal', physical: 'Çelik', chaos: 'Kaos', poison: 'Zehir' };
const ELEMENT_ADJ = { fire: 'alev', ice: 'buz', lightning: 'şimşek', water: 'dalga', nature: 'yaprak', void: 'boşluk', light: 'ışık',
  shadow: 'gölge', cosmic: 'yıldız', tech: 'devre', sound: 'yankı', time: 'zaman', crystal: 'kristal', physical: 'çelik', chaos: 'kaos', poison: 'zehir' };
const TWISTS = {
  gelismis: ['Mk II', 'Yükseltme', 'Saha Sürümü', 'Keskin Kesim', 'Takviye'],
  efsanevi: ['Destan', 'Şan', 'Ölümsüz', 'Kadim Yemin', 'Zafer'],
  kozmik: ['Yıldız Doğumu', 'Nebula', 'Sonsuzluk', 'Galaksi', 'Takımyıldız'],
  alt_evren: ['Ters Yansıma', 'Kırık Ayna', 'Öteki Yol', 'Gölge Hat', 'Yarık'],
  gelecek: ['Yıl 2299', 'Yıl 3000', 'Neon Çağı', 'Kuantum', 'Sentetik'],
  gecmis: ['İlk Çağ', 'Kadim Yüzyıl', 'Bozkır', 'Kayıp Hanedan', 'Taş Devri'],
  etkinlik: ['Festival', 'Şenlik', 'Kutlama', 'Turnuva', 'Bayram'],
  animasyonlu: ['Canlı Işık', 'Titreşim', 'Akış', 'Dalga', 'Nabız'],
  gizli: ['Mühürlü', 'Sır', 'Saklı Yemin', 'Kayıp Kayıt', 'Perde'],
};
const VOWELS = 'aeıioöuüAEIİOÖUÜ';
const VOWEL_LC = { a: 'a', e: 'e', ı: 'ı', i: 'i', o: 'o', ö: 'ö', u: 'u', ü: 'ü', A: 'a', E: 'e', I: 'ı', İ: 'i', O: 'o', Ö: 'ö', U: 'u', Ü: 'ü' };
function lastVowel(s) { for (let i = s.length - 1; i >= 0; i--) { const v = VOWEL_LC[s[i]]; if (v) return v; } return 'a'; }
/** Turkish genitive with apostrophe for a proper noun: Arda → Arda'nın, Kerem → Kerem'in, Umut → Umut'un, Gül → Gül'ün. */
function genitive(name) {
  const v = lastVowel(name), endsV = VOWELS.includes(name[name.length - 1]);
  const suf = (v === 'a' || v === 'ı') ? 'ın' : (v === 'e' || v === 'i') ? 'in' : (v === 'o' || v === 'u') ? 'un' : 'ün';
  return name + "'" + (endsV ? 'n' : '') + suf;
}
function shortName(hero) {
  const n = String(hero?.name || 'Kahraman').trim();
  if (n.length <= 12) return n;
  return n.split(/\s+/)[0] || n;
}

// ------------------------------------------------------------------ core
const pickH = (arr, key) => arr[hashStr(key) % arr.length];
function validThemes(list) { return Array.isArray(list) ? list.filter(t => t && typeof t === 'object' && Array.isArray(t.names) && t.names.length) : []; }
function themesFor(tpl, tier) {
  const own = validThemes(tpl?.costumeThemes?.[tier]);
  return own.length ? own : DEFAULT_THEMES[tier];
}
function normPart(p) {
  if (!p) return null;
  if (typeof p === 'string') p = { type: p };
  if (!KNOWN_PARTS.has(p.type)) return null;
  return { ...p };
}
function addExclusive(parts, part) {
  const g = GROUP_OF[part.type];
  if (g) { for (let i = parts.length - 1; i >= 0; i--) if (GROUP_OF[parts[i].type] === g) parts.splice(i, 1); }
  else { for (let i = parts.length - 1; i >= 0; i--) if (parts[i].type === part.type) parts.splice(i, 1); }
  parts.push(part);
}
function countAnimated(parts) { let n = 0; for (const p of parts) if (isAnimatedPart(p.type)) n++; return n; }

/** Build one tier costume from a theme. `used` = Set of shape keys already taken by this hero (base included). */
function buildFromTheme(hero, baseModel, theme, tier, tpl, r, used, ctx) {
  const tm = theme.model || {};
  const bc = { ...(baseModel.colors || {}) };
  // colors
  const colors = { ...bc };
  if (tm.colors && typeof tm.colors === 'object') {
    for (const k in tm.colors) {
      const op = tm.colors[k];
      if (typeof op !== 'string') continue;
      colors[k] = applyColorOp(bc[k] || bc.primary || '#808080', op, bc);
    }
  }
  for (const k of COLOR_KEYS) if (!colors[k]) colors[k] = bc[k] || '#808080';
  // body / height
  let body = baseModel.body || 'athletic';
  if (typeof tm.body === 'string' && BODIES.has(tm.body)) body = tm.body;
  let height = +baseModel.height || 1.85;
  if (Number.isFinite(+tm.heightMul) && +tm.heightMul > 0) height = height * +tm.heightMul;
  if (Number.isFinite(+tm.height)) height = +tm.height;
  height = Math.max(1.4, Math.min(3.4, height));
  height = Math.round(height * 100) / 100;
  // parts
  const parts = (baseModel.parts || []).filter(Boolean).map(p => ({ ...p }));
  if (Array.isArray(tm.removeParts)) {
    for (const t of tm.removeParts) {
      for (let i = parts.length - 1; i >= 0; i--) if (parts[i].type === t || GROUP_OF[parts[i].type] === t) parts.splice(i, 1);
    }
  }
  if (Array.isArray(tm.addParts)) for (const raw of tm.addParts) { const p = normPart(raw); if (p) addExclusive(parts, p); }
  if (Array.isArray(tm.parts)) for (const raw of tm.parts) { const p = normPart(raw); if (p) addExclusive(parts, p); }
  // animasyonlu: ≥ 2 animated fx parts
  if (tier === 'animasyonlu' && countAnimated(parts) < 2) {
    const pool = [...(tpl?.parts?.fx || []).filter(isAnimatedPart), ...FALLBACK.animasyonlu];
    const start = hashStr(hero.id + ':anim') % pool.length;
    for (let i = 0; i < pool.length && countAnimated(parts) < 2; i++) {
      const t = pool[(start + i) % pool.length];
      if (!KNOWN_PARTS.has(t) || parts.some(p => p.type === t)) continue;
      parts.push({ type: t, color: 'glow', glow: true });
    }
  }
  // hair
  let hair = baseModel.hair;
  if (typeof tm.hair === 'string' && HAIR_STYLES.has(tm.hair)) hair = tm.hair;
  const model = { body, height, colors, parts };
  // v3 tier identity: palette harmony, surface, signature parts, declutter (theme choices always win)
  const themeTypes = [];
  if (Array.isArray(tm.addParts)) for (const raw of tm.addParts) { const t = typeof raw === 'string' ? raw : raw?.type; if (KNOWN_PARTS.has(t)) themeTypes.push(t); }
  if (Array.isArray(tm.parts)) for (const raw of tm.parts) { const t = typeof raw === 'string' ? raw : raw?.type; if (KNOWN_PARTS.has(t)) themeTypes.push(t); }
  styleTier(tier, hero, model, themeTypes, tm.colors && typeof tm.colors === 'object' ? tm.colors : null, typeof tm.body === 'string' && BODIES.has(tm.body));
  if (typeof tm.surface === 'string' && tm.surface) model.surface = tm.surface;
  if (tier === 'animasyonlu') for (const p of parts) if (isAnimatedPart(p.type)) p.glow = true;
  if (hair) model.hair = hair;
  // enforce SHAPE difference from base and from the hero's other tiers
  let key = shapeKey(model);
  if (used.has(key)) {
    const pool = FALLBACK[tier] || FALLBACK.gelismis;
    const start = hashStr(hero.id + ':fb:' + tier) % pool.length;
    for (let i = 0; i < pool.length && used.has(key); i++) {
      const t = pool[(start + i) % pool.length];
      if (parts.some(p => p.type === t)) continue;
      addExclusive(parts, { type: t, color: isAnimatedPart(t) ? 'glow' : (i & 1 ? 'secondary' : 'accent'), glow: isAnimatedPart(t) || undefined });
      if (tier === 'animasyonlu' && countAnimated(parts) < 2) continue;
      key = shapeKey(model);
    }
    if (used.has(key)) { // last resort: height step (always a shape change)
      for (let s = 1; s < 12 && used.has(key); s++) { model.height = Math.round(Math.max(1.4, Math.min(3.4, height + (s & 1 ? 0.04 : -0.04) * Math.ceil(s / 2))) * 100) / 100; key = shapeKey(model); }
    }
  }
  used.add(key);
  for (const p of parts) if ('glow' in p && p.glow === undefined) delete p.glow;

  // names / desc
  const tierDef = TIER[tier];
  const themeName = pickH(theme.names, hero.id + '|n|' + tier);
  const el = hero.element || ctx.element || 'physical';
  const twist = TWISTS[tier][Math.floor(r() * TWISTS[tier].length) % TWISTS[tier].length];
  const pat = Math.floor(r() * 4) & 3;
  let name;
  if (pat === 0) name = genitive(shortName(hero)) + ' ' + themeName;
  else if (pat === 1) name = themeName + ': ' + twist;
  else if (pat === 2) name = (ELEMENT_WORD[el] || 'Çelik') + ' ' + themeName;
  else name = themeName + ' · ' + shortName(hero);
  if (name.length > 40) name = themeName;
  let desc = String(theme.desc || tierDef.desc);
  desc += ' ' + (hero.name || 'Kahraman') + ' için ' + (ELEMENT_ADJ[el] || 'çelik') + ' ayrıntılarla uyarlandı.';

  const c = { id: tier, name, desc, tier, tierName: tierDef.name, price: { crystals: tierDef.kind === 'crystals' ? tierDef.price : 0 },
    buyable: tierDef.kind === 'crystals', unlock: null, model, bonus: { ...(theme.bonus && typeof theme.bonus === 'object' ? theme.bonus : DEFAULT_BONUS[tier]) } };
  // fx color
  if (typeof theme.fxColor === 'string') c.fxColor = applyColorOp(colors.glow, theme.fxColor, colors);
  else if (colors.glow !== bc.glow) c.fxColor = colors.glow;
  if (typeof theme.anim === 'string' && ANIMS.has(theme.anim)) c.anim = theme.anim;
  if (typeof theme.sfxTimbre === 'string' && theme.sfxTimbre) c.sfxTimbre = theme.sfxTimbre;
  if (theme.skillNames && typeof theme.skillNames === 'object') c.skillNames = { ...theme.skillNames };
  // unlock
  if (tierDef.kind === 'crystals') c.unlock = { crystals: tierDef.price };
  else if (tierDef.kind === 'event') {
    const ev = eventFor(hero.id);
    c.unlock = { event: ev };
    c.hint = 'Özel etkinlik mağazasında etkinlik jetonlarıyla alınır (' + ev.slice(2) + '. etkinlik).';
  } else if (tierDef.kind === 'secret') {
    const u = secretUnlock(hero, theme, ctx.opts);
    c.unlock = u.unlock; c.hint = u.hint;
  }
  if (c.hint) c.desc += ' ' + c.hint;
  if (tier === 'animasyonlu') c.animated = true;
  return c;
}

function eventFor(id) {
  const m = /^g(\d+)$/.exec(String(id));
  const i = m ? (parseInt(m[1], 10) - 1) : hashStr(String(id));
  return EVENT_IDS[((i % 8) + 8) % 8];
}

/** Secret unlock: theme.unlock if valid; else pick from opts pools (achievements / quests) or mastery 10, deterministic by hero id. */
function secretUnlock(hero, theme, opts) {
  const nm = hero.name || 'Bu kahraman';
  const tu = theme?.unlock;
  const achs = Array.isArray(opts?.achievements) ? opts.achievements.filter(x => typeof x === 'string' && x) : [];
  const qs = Array.isArray(opts?.quests) ? opts.quests.filter(x => typeof x === 'string' && x) : [];
  let unlock = null;
  if (tu && typeof tu === 'object') {
    if (typeof tu.achievement === 'string') unlock = { achievement: tu.achievement };
    else if (typeof tu.quest === 'string') unlock = { quest: tu.quest };
    else if (Number.isFinite(+tu.mastery)) unlock = { mastery: Math.max(1, Math.min(10, +tu.mastery | 0)) };
  }
  if (!unlock) {
    const kinds = ['mastery'];
    if (achs.length) kinds.push('achievement');
    if (qs.length) kinds.push('quest');
    const k = kinds[hashStr(hero.id + ':gizli') % kinds.length];
    if (k === 'achievement') unlock = { achievement: achs[hashStr(hero.id + ':ach') % achs.length] };
    else if (k === 'quest') unlock = { quest: qs[hashStr(hero.id + ':q') % qs.length] };
    else unlock = { mastery: 10 };
  }
  const hintTxt = typeof theme?.hint === 'string' ? theme.hint : null;
  let hint;
  if (unlock.mastery) hint = 'Gizli: ' + nm + ' ile Ustalık ' + unlock.mastery + '. seviyeye ulaş.';
  else if (unlock.achievement) hint = 'Gizli: bir gizli başarımın ödülü.' + (hintTxt ? ' İpucu: ' + hintTxt : ' İpucu: Başarımlar ekranındaki gizli kategoriye bak.');
  else hint = 'Gizli: ' + nm + ' ile ilgili özel bir görevi tamamla.' + (hintTxt ? ' İpucu: ' + hintTxt : ' İpucu: kahramanın hikâye görevlerini takip et.');
  return { unlock, hint };
}

function baseCostume(hero) {
  return { id: 'base', name: 'Klasik', desc: 'Kahramanın klasik görünümü.', tier: 'base', tierName: 'Normal', price: { crystals: 0 },
    buyable: false, unlock: { crystals: 0 }, model: {}, bonus: {} };
}

/**
 * 10 costumes for a hero: 'base' + one per tier from classTemplate.costumeThemes[tier] (theme picked by hero id).
 * hero: { id, name, element?, model:{body,height,colors,parts,hair?} }. rng: optional () => [0,1) (used for name patterns only);
 * defaults to a hero-seeded stream, so the result is identical on every load. opts: { achievements?:[id], quests?:[missionId] } pools
 * for the 'gizli' unlock (default {mastery:10}).
 */
export function makeCostumes(hero, classTemplate, rng, opts) {
  const h = hero && typeof hero === 'object' ? hero : { id: 'x' };
  if (!h.id) h.id = 'x';
  const baseModel = h.model && typeof h.model === 'object' ? h.model : { body: 'athletic', height: 1.85, colors: {}, parts: [] };
  const r = typeof rng === 'function' ? rng : seeded(hashStr('cos:' + h.id));
  const used = new Set([shapeKey(baseModel)]);
  const ctx = { opts, element: h.element };
  const out = [baseCostume(h)];
  for (let i = 1; i < TIERS.length; i++) {
    const tier = TIERS[i].id;
    const list = themesFor(classTemplate, tier);
    const theme = list[hashStr(h.id + '|' + tier) % list.length];
    out.push(buildFromTheme(h, baseModel, theme, tier, classTemplate, r, used, ctx));
  }
  return out;
}

/** Tier of any costume (v2 field, generated id, or v1 price bands: ≤250 gelismis, ≤450 efsanevi, else kozmik). */
export function costumeTierOf(costume) {
  if (!costume) return 'base';
  if (typeof costume === 'string') return TIER[costume] ? costume : 'base';
  if (costume.tier && TIER[costume.tier]) return costume.tier;
  if (costume.id === 'base') return 'base';
  if (TIER[costume.id]) return costume.id;
  const p = costume.price?.crystals | 0;
  if (p <= 0) return 'base';
  return p <= 250 ? 'gelismis' : p <= 450 ? 'efsanevi' : 'kozmik';
}

/**
 * For a hand-made v1 hero: tags its v1 costumes (in place, only adds `tier`/`tierName`/`unlock`/`buyable` when missing; non-base
 * v1 costumes take gelismis/efsanevi/kozmik in price order) and returns ONLY the generated costumes for the tiers it still lacks
 * (6-7 for the current roster). Append them after heroDef.costumes. Ids never clash with existing ids.
 */
export function extraCostumesForHandmade(heroDef, classTemplate, opts) {
  const h = heroDef && typeof heroDef === 'object' ? heroDef : null;
  if (!h) return [];
  const v1 = Array.isArray(h.costumes) ? h.costumes : [];
  const taken = new Set();
  const nonBase = v1.filter(c => c && c.id !== 'base');
  const order = nonBase.map((c, i) => ({ c, i, p: c.price?.crystals | 0 })).sort((a, b) => a.p - b.p || a.i - b.i);
  const v1Tiers = ['gelismis', 'efsanevi', 'kozmik', 'alt_evren', 'gelecek', 'gecmis'];
  order.forEach((o, k) => {
    const c = o.c;
    if (!c.tier || !TIER[c.tier]) { c.tier = v1Tiers[Math.min(k, v1Tiers.length - 1)]; }
    if (!c.tierName) c.tierName = TIER[c.tier].name;
    if (!c.unlock) c.unlock = { crystals: c.price?.crystals | 0 };
    if (c.buyable === undefined) c.buyable = true;
    taken.add(c.tier);
  });
  const base = v1.find(c => c && c.id === 'base');
  if (base) { if (!base.tier) base.tier = 'base'; if (!base.tierName) base.tierName = 'Normal'; if (!base.unlock) base.unlock = { crystals: 0 }; }
  const ids = new Set(v1.map(c => c?.id));
  const baseModel = h.model && typeof h.model === 'object' ? h.model : { body: 'athletic', height: 1.85, colors: {}, parts: [] };
  const used = new Set([shapeKey(baseModel)]);
  for (const c of nonBase) {
    const m = c.model || {};
    used.add(shapeKey({ body: m.body ?? baseModel.body, height: m.height ?? baseModel.height, parts: Array.isArray(m.parts) ? m.parts : [...(baseModel.parts || []), ...(m.addParts || [])] }));
  }
  const r = seeded(hashStr('cosv1:' + h.id));
  const ctx = { opts, element: h.element };
  const out = [];
  for (let i = 1; i < TIERS.length; i++) {
    const tier = TIERS[i].id;
    if (taken.has(tier)) continue;
    const list = themesFor(classTemplate, tier);
    const theme = list[hashStr(h.id + '|' + tier) % list.length];
    const c = buildFromTheme(h, baseModel, theme, tier, classTemplate, r, used, ctx);
    let id = tier, n = 2;
    while (ids.has(id)) id = tier + '_' + (n++);
    c.id = id; ids.add(id);
    out.push(c);
  }
  return out;
}

/**
 * Define hero.costumes as a lazy getter: computed on first access with makeCostumes, then replaced by a plain value property.
 * (Registry/generator helper — keeps generating 2000 heroes fast.)
 */
export function defineLazyCostumes(hero, classTemplate, opts) {
  if (!hero || typeof hero !== 'object') return hero;
  Object.defineProperty(hero, 'costumes', {
    configurable: true, enumerable: true,
    get() { const v = makeCostumes(hero, classTemplate, null, opts); Object.defineProperty(hero, 'costumes', { value: v, writable: true, configurable: true, enumerable: true }); return v; },
    set(v) { Object.defineProperty(hero, 'costumes', { value: v, writable: true, configurable: true, enumerable: true }); },
  });
  return hero;
}
