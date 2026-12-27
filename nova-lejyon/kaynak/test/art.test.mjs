// node --test test/art.test.mjs  — procedural art (src/ui/portraits.js)
import test from 'node:test';
import assert from 'node:assert/strict';
import * as A from '../src/ui/portraits.js';
import { ROSTER } from '../src/data/roster.js';
import { FACTIONS } from '../src/data/factions.js';
import { HERO_LIST } from '../src/data/heroes.js';

const decode = (u) => { assert.ok(u.startsWith('data:image/svg+xml;utf8,'), 'data url prefix'); return decodeURIComponent(u.slice('data:image/svg+xml;utf8,'.length)); };
function validSVG(s, label) {
  assert.equal(typeof s, 'string', label);
  assert.ok(s.startsWith('<svg') && s.includes('xmlns="http://www.w3.org/2000/svg"'), label + ' opens svg');
  assert.ok(s.trim().endsWith('</svg>'), label + ' closes svg');
  assert.ok(!/NaN|undefined|Infinity|\[object/.test(s), label + ' has no NaN/undefined: ' + (s.match(/.{30}(NaN|undefined|Infinity|\[object).{30}/) || [''])[0]);
  // every url(#id) must be defined
  for (const m of s.matchAll(/url\(#([^)]+)\)/g)) assert.ok(s.includes(`id="${m[1]}"`), `${label}: missing def ${m[1]}`);
  // crude tag balance check
  const opens = (s.match(/<(svg|g|defs|linearGradient|radialGradient|filter|pattern|text)\b(?:[^>]*[^/])?>/g) || []).length;
  const closes = (s.match(/<\/(svg|g|defs|linearGradient|radialGradient|filter|pattern|text)>/g) || []).length;
  assert.equal(opens, closes, label + ' balanced tags');
}

test('portraits for every roster id with a fake table (fallback path)', () => {
  A.__setHeroTable({}); // empty table + real HERO lookups still happen → force fallback with unknown ids too
  for (const r of ROSTER) validSVG(decode(A.portrait(r.id)), 'real ' + r.id);
  A.__setHeroTable({ x: null });
  const fake = Object.fromEntries(ROSTER.map((r, i) => [r.id, { id: r.id, faction: r.faction, model: {
    body: ['slim', 'athletic', 'heavy', 'brute', 'giant', 'cosmic', 'beast', 'robot'][i % 8],
    colors: { primary: '#336699', secondary: '#112233', accent: '#ffcc00', skin: '#d9a47a', glow: '#00ffee', hair: '#222' },
    parts: [{ type: ['helmet_full', 'hood', 'mask_grin', 'crown', 'helmet_samurai', 'flame_head', 'crystal_head', 'helmet_wolf'][i % 8] }, { type: 'eyes_glow' }, { type: 'cape' }, { type: 'sword', side: 'both', glow: true }],
  }, costumes: [{ id: 'base', model: {} }, { id: 'alt', model: { body: 'robot', parts: [{ type: 'helmet_visor' }], colors: { glow: '#f0f' } } }] }]));
  A.__setHeroTable(fake);
  for (const r of ROSTER) { validSVG(decode(A.portrait(r.id)), 'fake ' + r.id); validSVG(decode(A.portrait(r.id, 'alt')), 'fake alt ' + r.id); validSVG(decode(A.silhouette(r.id)), 'sil ' + r.id); }
  validSVG(decode(A.portrait('nonexistent_hero')), 'unknown hero');
  A.__setHeroTable(null);
});

test('every costume of real hero data', () => {
  let n = 0;
  for (const h of HERO_LIST) for (const c of h.costumes || []) { validSVG(decode(A.portrait(h.id, c.id)), `${h.id}/${c.id}`); n++; }
  for (const h of HERO_LIST) validSVG(decode(A.silhouette(h.id)), 'sil ' + h.id);
  console.log(`  ${HERO_LIST.length} heroes, ${n} costumes rendered`);
});

test('every part type renders alone without errors', () => {
  const types = ['helmet_full', 'helmet_visor', 'helmet_wolf', 'helmet_samurai', 'mask_eye', 'mask_full', 'mask_grin', 'hood', 'crown', 'horns', 'halo', 'clock_halo', 'antenna', 'fox_ears', 'hair_long', 'hair_spiky', 'hair_bun', 'beard', 'goggles', 'flame_head', 'crystal_head',
    'chest_plate', 'chest_gem', 'shoulder_pads', 'shoulder_spikes', 'shoulder_rockets', 'cape', 'cape_holo', 'wing_cape', 'scarf', 'belt', 'backpack', 'jetpack', 'wings_mech', 'wings_feather', 'wings_energy', 'tail', 'fur_collar', 'spine_crystals', 'lab_coat', 'robe', 'samurai_armor', 'plates_orbit', 'nebula_body',
    'gauntlets', 'boxing_gloves', 'bracers', 'arm_cannon', 'rope_launchers', 'boots_armored', 'jet_boots', 'greaves', 'knee_spikes', 'hoverboard',
    'sword', 'katana', 'greatsword', 'void_sword', 'axe', 'glaive', 'spear', 'banner_spear', 'staff', 'time_staff', 'bow', 'pistol', 'rifle', 'daggers', 'whip', 'chain', 'yoyo', 'disc_shield', 'orb', 'book', 'scythe', 'batons',
    'eyes_glow', 'glow_lines', 'aura', 'runes_orbit', 'orbit_orbs', 'electric_arcs', 'crystal_shards', 'lava_cracks', 'water_body', 'light_prism', 'stars_sparkle', 'totally_unknown_part'];
  const table = {};
  for (const t of types) table['t_' + t] = { id: 't_' + t, faction: 'kozmik', model: { body: 'athletic', colors: { primary: '#445566', secondary: '#223344', accent: '#ffaa00', skin: '#cc9977', glow: '#33ffcc', hair: '#332211' }, parts: [{ type: t, side: 'both', glow: true, size: 1.3 }] }, costumes: [{ id: 'base' }] };
  A.__setHeroTable(table);
  for (const t of types) { validSVG(decode(A.portrait('t_' + t)), t); validSVG(decode(A.silhouette('t_' + t)), 'sil ' + t); }
  A.__setHeroTable(null);
});

test('icons: skills, items, gear, currency, factions, enemies, logo', () => {
  const stypes = ['dash', 'leap', 'aoe', 'cone', 'projectile', 'beam', 'storm', 'pull', 'vortex', 'zone', 'summon', 'buff', 'heal', 'shield', 'teleport', 'timestop', 'transform', 'barrage', 'weird'];
  const fxs = ['lightning', 'fire', 'ice', 'energy', 'shadow', 'cosmic', 'nature', 'tech', 'water', 'sound', 'light', 'void', 'time', 'crystal', 'rope', 'chaos', 'physical', undefined];
  for (const type of stypes) for (const fx of fxs) for (const ult of [false, true]) validSVG(A.skillIcon({ type, fx, ult, color: ult ? '#ff00aa' : undefined, params: { kind: 'arrow', unit: { kind: 'wolf' } } }), `skill ${type}/${fx}/${ult}`);
  validSVG(A.skillIcon(null), 'null skill');
  for (const h of HERO_LIST) for (const s of h.skills || []) validSVG(A.skillIcon(s), `${h.id}:${s.id}`);
  for (const id of ['bio_cip', 'tier_cekirdek', 'beceri_kitabi', 'kristal_toz', 'enerji_icecegi', 'sandik_kahraman', 'sandik_kozmik', 'sandik_gunluk', 'altin_kesesi', 'arena_bileti', 'gold', 'crystals', 'energy', 'zzz_unknown', 'shard_vektor', 'shard:zerath', '']) validSVG(A.itemIcon(id), 'item ' + id);
  for (const slot of ['weapon', 'armor', 'ring', 'emblem', 'nope']) for (const r of [1, 2, 3, 4, 5, 'epik', 'legendary', 0, 9]) validSVG(A.gearIcon(slot, r), `gear ${slot}/${r}`);
  for (const c of ['gold', 'crystals', 'energy']) validSVG(A.currencyIcon(c), 'cur ' + c);
  for (const f of [...Object.keys(FACTIONS), 'unknown']) validSVG(A.factionIcon(f), 'faction ' + f);
  for (const e of ['b_mekanik_ejder', 'b_golge_lordu', 'b_kristal_dev', 'b_zaman_bekcisi', 'b_bocek_kralice', 'b_lav_titan', 'b_hiclik_yildizi', 'b_robot_imparator', 'm_robot_asker', 'm_golge', 'm_bocek', 'e_zaman_muhafiz', 'e_xyz', 'm_abc'])
    validSVG(decode(A.enemyPortrait(e)), 'enemy ' + e);
  const logo = A.logoSVG(); validSVG(logo, 'logo'); assert.ok(logo.includes('NOVA') && logo.includes('LEJYON') && logo.includes('ÇOKLU EVREN'));
});

test('cache returns identical strings and portraits differ per costume', () => {
  const h = HERO_LIST.find(x => (x.costumes || []).length > 1);
  if (!h) return;
  assert.equal(A.portrait(h.id), A.portrait(h.id, 'base'));
  assert.notEqual(A.portrait(h.id, h.costumes[0].id), A.portrait(h.id, h.costumes[1].id));
  assert.notEqual(A.portrait(h.id), A.silhouette(h.id));
});
