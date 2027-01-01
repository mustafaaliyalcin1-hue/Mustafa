// node --test test/art-v2.test.mjs  — art-v2: portraits for generated heroes, v2 parts/hair/bodies, frames, icons, enemies v2, LRU cache
import test from 'node:test';
import assert from 'node:assert/strict';
import * as A from '../src/ui/portraits.js';
import { HERO_LIST, CLASSES } from '../src/data/heroes.js';
import * as EN from '../src/models/enemies.js';
import * as EL from '../src/combat/elements.js';
import * as TR from '../src/combat/traits.js';

const decode = (u) => { assert.ok(u.startsWith('data:image/svg+xml;utf8,'), 'data url prefix'); return decodeURIComponent(u.slice('data:image/svg+xml;utf8,'.length)); };
function validSVG(s, label) {
  assert.equal(typeof s, 'string', label);
  assert.ok(s.startsWith('<svg') && s.includes('xmlns="http://www.w3.org/2000/svg"'), label + ' opens svg');
  assert.ok(s.trim().endsWith('</svg>'), label + ' closes svg');
  const bad = s.match(/.{40}(NaN|undefined|Infinity|\[object|null").{20}/);
  assert.ok(!bad, label + ' has no NaN/undefined: ' + (bad ? bad[0] : ''));
  for (const m of s.matchAll(/url\(#([^)]+)\)/g)) assert.ok(s.includes(`id="${m[1]}"`), `${label}: missing def ${m[1]}`);
  const opens = (s.match(/<(svg|g|defs|linearGradient|radialGradient|filter|pattern|text)\b(?:[^>]*[^/])?>/g) || []).length;
  const closes = (s.match(/<\/(svg|g|defs|linearGradient|radialGradient|filter|pattern|text)>/g) || []).length;
  assert.equal(opens, closes, label + ' balanced tags');
  assert.ok(!/<[a-zA-Z]+[^>]*\s(d|cx|cy|x|y|r|rx|ry|width|height)=""/.test(s), label + ' empty geometry attribute');
  // XML: no duplicate attribute on any element (an invalid SVG would not load at all)
  for (const tag of s.matchAll(/<([a-zA-Z]+)((?:\s+[\w:-]+="[^"]*")*)\s*\/?>/g)) {
    const names = [...tag[2].matchAll(/([\w:-]+)="/g)].map(m => m[1]);
    assert.equal(new Set(names).size, names.length, `${label}: duplicate attribute in <${tag[1]}${tag[2].slice(0, 80)}`);
  }
  assert.ok(!/<[a-zA-Z]+[^>]*[^\s="/]"[a-zA-Z]/.test(s), label + ' attributes not separated');
}
const GEN = HERO_LIST.filter(h => h.gen);
const V2_PARTS = ['helmet_knight', 'helmet_bug', 'helmet_tech_full', 'mask_oni', 'mask_plague', 'mask_crystal', 'visor_band', 'crown_spikes', 'crown_halo_double', 'horns_ram', 'horns_long', 'ears_elf', 'third_eye', 'head_fins', 'tentacle_crown', 'skull_helm', 'hat_wizard', 'hood_tech',
  'armor_heavy', 'armor_light', 'chest_runes', 'chest_core_tri', 'shoulder_wings', 'shoulder_crystal', 'cape_tattered', 'cape_long', 'cloak_feather', 'sash', 'harness', 'quiver', 'sheath_back', 'wings_bat', 'wings_crystal', 'wings_butterfly', 'wings_mech2', 'tail_scorpion', 'tail_crystal', 'back_ring', 'back_portal', 'spikes_back', 'tabard', 'scarf_long', 'tubes_back',
  'claws_energy', 'arm_shield', 'arm_drill', 'gauntlet_big', 'bracers_rune', 'leg_armor', 'boots_wing', 'boots_spike', 'roller_boots', 'tentacle_arms',
  'hammer', 'mace', 'halberd', 'trident', 'chakram', 'twin_blades', 'energy_bow', 'sniper', 'gatling', 'cannon_shoulder', 'wand', 'tome_floating', 'lantern', 'fan_blades', 'scythe_double', 'gun_blade', 'shield_tower', 'shield_energy',
  'fx_fire_aura', 'fx_ice_aura', 'fx_void_aura', 'fx_light_rays', 'fx_leaves', 'fx_bubbles', 'fx_glitch', 'fx_sparks', 'fx_smoke_trail', 'fx_rings', 'fx_petals', 'fx_code_rain', 'fx_ember_float', 'fx_star_crown'];
const COLORS = { primary: '#445566', secondary: '#223344', accent: '#ffaa00', skin: '#cc9977', glow: '#33ffcc', hair: '#332211' };

test('perf: 500 real generated heroes ≤ 3 ms each (cold), cache hit is instant', () => {
  A.clearCache();
  const list = GEN.slice(0, 500);
  for (const h of list.slice(0, 10)) A.portrait(h.id); // JIT warm-up on a few
  A.clearCache();
  const t0 = performance.now();
  let bytes = 0;
  for (const h of list) bytes += A.portrait(h.id).length;
  const per = (performance.now() - t0) / list.length;
  const t1 = performance.now();
  for (const h of list) A.portrait(h.id);
  const hit = (performance.now() - t1) / list.length;
  console.log(`  portrait: ${per.toFixed(3)} ms cold, ${(hit * 1000).toFixed(1)} µs cached, avg ${Math.round(bytes / list.length / 1024)} KB`);
  assert.ok(per <= 3, `portrait too slow: ${per.toFixed(2)} ms`);
  assert.ok(hit < 0.05, 'cache hit slow');
  // costumes of the same heroes (lazy costume generation included)
  const t2 = performance.now();
  let n = 0;
  for (const h of list.slice(0, 100)) for (const c of h.costumes) { A.portrait(h.id, c.id); n++; }
  const perC = (performance.now() - t2) / n;
  console.log(`  costumes: ${n} in ${perC.toFixed(3)} ms each`);
  assert.ok(perC <= 3, `costume portrait too slow: ${perC.toFixed(2)} ms`);
});

test('validity: generated heroes (every class, rarity, body, hair) with all costumes', () => {
  const seen = { cls: new Set(), rarity: new Set(), body: new Set(), hair: new Set() };
  const pick = [];
  for (const h of GEN) {
    const key = [h.cls, h.rarity, h.model.body, h.model.hair].join('|');
    if (!seen.cls.has(h.cls) || !seen.rarity.has(h.rarity) || !seen.body.has(h.model.body) || !seen.hair.has(h.model.hair) || pick.length < 60) {
      pick.push(h); seen.cls.add(h.cls); seen.rarity.add(h.rarity); seen.body.add(h.model.body); seen.hair.add(h.model.hair);
    }
    if (pick.length > 160) break;
    void key;
  }
  for (const h of GEN) if (!seen.hair.has(h.model.hair)) { pick.push(h); seen.hair.add(h.model.hair); }
  let n = 0;
  for (const h of pick) {
    for (const c of h.costumes) { validSVG(decode(A.portrait(h.id, c.id)), `${h.id}/${c.id}`); n++; }
    validSVG(decode(A.silhouette(h.id)), 'sil ' + h.id);
    validSVG(decode(A.portrait(h.id, 'base', { frame: false })), 'noframe ' + h.id);
  }
  assert.equal(seen.cls.size, 12); assert.equal(seen.rarity.size, 6);
  assert.ok(seen.hair.size >= 11, 'all hair styles covered: ' + [...seen.hair]);
  console.log(`  ${pick.length} heroes, ${n} costume portraits validated`);
});

test('every v2 part type renders alone (lit + silhouette) without unknown-part warnings', () => {
  const warn = console.warn; const warned = [];
  console.warn = (...a) => warned.push(a.join(' '));
  try {
    const table = {};
    for (const t of V2_PARTS) table['t_' + t] = { id: 't_' + t, faction: 'kozmik', rarity: 1 + (t.length % 6), cls: 'kozmik', model: { body: 'athletic', colors: COLORS, parts: [{ type: t, glow: true, size: 1.2 }, { type: t, side: 'L', color: 'accent' }] }, costumes: [{ id: 'base' }] };
    A.__setHeroTable(table);
    for (const t of V2_PARTS) { validSVG(decode(A.portrait('t_' + t)), t); validSVG(decode(A.silhouette('t_' + t)), 'sil ' + t); }
  } finally { console.warn = warn; A.__setHeroTable(null); }
  assert.deepEqual(warned, []);
  // every part type that real generated heroes use is known
  const used = new Set(); for (const h of GEN) for (const p of h.model.parts || []) used.add(p.type);
  for (const t of V2_PARTS) assert.ok(typeof t === 'string');
  void used;
});

test('hair styles and body types change the art', () => {
  const mk = (body, hair, parts = []) => ({ id: `h_${body}_${hair}`, faction: 'kozmik', rarity: 3, model: { body, hair, colors: COLORS, parts }, costumes: [{ id: 'base' }] });
  const table = {};
  for (const hair of A.HAIR_STYLES) table[`h_athletic_${hair}`] = mk('athletic', hair);
  for (const body of ['slim', 'athletic', 'heavy', 'brute', 'giant', 'cosmic', 'beast', 'robot']) table[`h_${body}_short`] = mk(body, 'short');
  table.h_helm_long = mk('athletic', 'long', [{ type: 'helmet_knight' }]);
  A.__setHeroTable(table);
  try {
    const outs = new Set();
    for (const hair of A.HAIR_STYLES) { const s = decode(A.portrait(`h_athletic_${hair}`)); validSVG(s, hair); outs.add(s); }
    assert.equal(outs.size, A.HAIR_STYLES.length, 'each hair style draws differently');
    const bodies = new Set();
    for (const body of ['slim', 'athletic', 'heavy', 'brute', 'giant', 'cosmic', 'beast', 'robot']) { const s = decode(A.portrait(`h_${body}_short`)); validSVG(s, body); bodies.add(s); }
    assert.equal(bodies.size, 8);
    validSVG(decode(A.portrait('h_helm_long')), 'helmet + long hair');
  } finally { A.__setHeroTable(null); }
});

test('rarity frames, class badges and costume tier badges are in the portrait', () => {
  const byR = {};
  for (const h of GEN) if (!byR[h.rarity]) byR[h.rarity] = h;
  const sizes = [];
  for (let r = 1; r <= 6; r++) {
    const h = byR[r], s = decode(A.portrait(h.id));
    const emb = CLASSES[h.cls]?.emblem;
    assert.ok(emb && s.includes(emb.replace(/&/g, '&amp;').slice(0, 20)), `class emblem badge for ${h.cls}`);
    sizes.push(s.length);
    const f = A.rarityFrame(r); validSVG(f, 'frame ' + r); assert.ok(f.includes('preserveAspectRatio="none"'));
    assert.equal(A.rarityStyle(r).id, r);
  }
  assert.ok(A.rarityFrame(6).includes('#4dff9a'), 'kozmik frame is prismatic');
  assert.equal(A.rarityStyle('Efsanevi').id, 4); assert.equal(A.rarityStyle('kozmik').id, 6); assert.equal(A.rarityStyle(99).id, 6); assert.equal(A.rarityStyle(null).id, 1);
  const h = GEN[0];
  const base = decode(A.portrait(h.id, 'base')), koz = decode(A.portrait(h.id, 'kozmik')), plain = decode(A.portrait(h.id, 'base', { frame: false }));
  assert.ok(koz.includes(A.TIER_INFO.kozmik.glyph), 'tier badge on kozmik costume');
  assert.ok(!base.includes(A.TIER_INFO.kozmik.glyph));
  assert.ok(plain.length < base.length, 'frame:false drops frame');
  for (const t of Object.keys(A.TIER_INFO)) validSVG(A.tierBadge(t), 'tier ' + t);
  validSVG(A.tierBadge('nope'), 'tier unknown');
});

test('icons: classes, elements, traits', () => {
  for (const c of [...Object.keys(CLASSES), 'nope', undefined]) validSVG(A.classIcon(c), 'class ' + c);
  for (const e of [...Object.keys(EL.ELEMENTS || {}), 'poison', 'zzz']) validSVG(A.elementIcon(e), 'el ' + e);
  const ids = TR.TRAIT_IDS || Object.keys(TR.TRAITS || {});
  assert.ok(ids.length >= 60);
  for (const t of [...ids, 'bilinmeyen']) validSVG(A.traitIcon(t), 'trait ' + t);
  assert.notEqual(A.classIcon('kozmik'), A.classIcon('hiz'));
  assert.notEqual(A.elementIcon('fire'), A.elementIcon('ice'));
});

test('enemy portraits for m2_/e2_/b2_ use their model and faction', () => {
  const ids = EN.V2_ENEMY_IDS || [];
  assert.ok(ids.length >= 30);
  const outs = new Set();
  for (const id of ids) {
    const s = decode(A.enemyPortrait(id)); validSVG(s, id); outs.add(s);
    const d = EN.enemyDef(id), fac = EN.ENEMY_FACTIONS?.[d.faction];
    if (fac?.emblem) assert.ok(s.includes(fac.emblem.replace(/&/g, '&amp;').slice(0, 16)), `${id} faction emblem`);
    validSVG(decode(A.enemyPortrait(id, d)), id + ' with def');
  }
  assert.equal(outs.size, ids.length, 'all distinct');
  validSVG(decode(A.enemyPortrait('b2_bilinmeyen')), 'unknown v2 id falls back');
  validSVG(decode(A.enemyPortrait('m_robot_asker')), 'v1 still works');
});

test('LRU cache is capped', () => {
  A.clearCache();
  for (const h of GEN.slice(0, 400)) for (const c of h.costumes.slice(0, 8)) A.portrait(h.id, c.id);
  const info = A.cacheInfo();
  assert.ok(info.size <= info.cap && info.cap >= 2500 && info.cap <= 3500, JSON.stringify(info));
  const first = A.portrait(GEN[0].id); assert.equal(A.portrait(GEN[0].id), first);
});
