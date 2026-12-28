// node --test test/registry.test.mjs — hero registry v2 (src/data/heroes.js, factions.js, classmap.js)
import test from 'node:test';
import assert from 'node:assert/strict';

const t0 = performance.now();
const HD = await import('../src/data/heroes.js');
const loadMs = performance.now() - t0;
import { ROSTER } from '../src/data/roster.js';
import { FACTIONS } from '../src/data/factions.js';
import { CLASS_IDS, CLASS_NAMES, CLASS_FACTIONS, HANDMADE_CLASS, factionForGenerated } from '../src/data/classmap.js';
import { HEROES as HA } from '../src/data/heroes_a.js';
import { HEROES as HB } from '../src/data/heroes_b.js';
import { HEROES as HC } from '../src/data/heroes_c.js';
import { getS } from '../src/core/save.js';

const TRAIT_IDS = `can_emici, kritik_zincir, kombo_patlamasi, kacis_yenileme, kacis_kalkani, olumden_cagri, yanik_yigini, buz_kirici, ofke_modu, diken_zirh,
infaz, sogutma_iadesi, takim_sifasi, yorunge_bicaklari, cift_ziplama_sok, gok_gurultusu, golge_adim, isik_kalkani, zaman_yankisi, kristal_buyume,
zehirli_darbe, kanama, sersemletici_son, hizlanan_kombo, enerji_birikimi, yikici_agir, savunma_durusu, mukemmel_savusturma, karsi_saldiri,
hayalet_klon, girdap_cekim, elektrik_alani, ates_izi, buz_izi, yildiz_tozu, bosluk_yarasi, kutsal_isik, ruh_emme, demir_irade, son_nefes,
avci_isareti, cifte_vurus, yankili_yetenek, mermi_yagmuru, drone_destek, taret_kurucu, sifaci_ruh, kalkan_paylasimi, hiz_rüzgari,
yercekimi_ezme, portal_kacis, ikinci_sans, ofkeli_ulti, sessizlestirici, mana_seli, cikis_saldirisi, giris_patlamasi, sert_deri, geri_tepme, kaos_zarı`
  .split(/[,\s]+/).filter(Boolean);
const ELEMENTS = ['fire', 'ice', 'lightning', 'water', 'nature', 'void', 'light', 'shadow', 'cosmic', 'tech', 'sound', 'time', 'crystal', 'physical', 'chaos', 'poison'];
const HIT_ANIMS = ['punch', 'kick', 'slash', 'thrust', 'smash', 'shoot', 'cast', 'spin'];
const V1_FACTIONS = ['kalkan', 'akademi', 'sokak', 'kacak', 'kuantum', 'coklu', 'kozmik', 'konsey'];
const V1 = Object.fromEntries([...HA, ...HB, ...HC].map(h => [h.id, h]));
const HAND = HD.HERO_LIST.filter(h => !h.gen);
const GEN = HD.HERO_LIST.filter(h => h.gen);
const HAS_GEN = GEN.length > 0;

test('startup is fast', () => {
  console.log(`  registry import ${loadMs.toFixed(0)} ms, ${HD.HERO_LIST.length} heroes (${GEN.length} generated)`);
  assert.ok(loadMs < (HAS_GEN ? 1500 : 500), 'import time ' + loadMs);
});

test('v1: first 33 heroes = roster order with roster ids/names/factions/costs', () => {
  assert.equal(HAND.length, 33);
  assert.equal(HD.HANDMADE_COUNT, 33);
  ROSTER.forEach((r, i) => {
    const h = HD.HERO_LIST[i];
    assert.equal(h.id, r.id); assert.equal(h.name, r.name); assert.equal(h.faction, r.faction); assert.equal(h.shardCost, r.shardCost);
    assert.equal(HD.HERO[r.id], h); assert.equal(HD.heroDef(r.id), h);
    const v = V1[r.id];
    for (const k of ['title', 'role', 'attackType', 'bio', 'base', 'model', 'anim', 'basic', 'skills', 'passive', 'rarity'])
      assert.deepEqual(h[k], v[k], `${r.id}.${k} unchanged`);
  });
  assert.equal(HD.heroDef('yok_boyle_biri'), undefined);
});

test('v1: costumes kept first, costumeDef works, data files not mutated', () => {
  for (const h of HAND) {
    const v = V1[h.id];
    v.costumes.forEach((c, i) => {
      const k = h.costumes[i];
      assert.equal(k.id, c.id); assert.equal(k.name, c.name); assert.deepEqual(k.price, c.price); assert.equal(k.model, c.model);
      assert.ok(k.tier, `${h.id}/${c.id} has tier`); assert.ok(k.unlock, 'unlock');
      assert.equal(HD.costumeDef(h.id, c.id).id, c.id);
    });
    assert.equal(h.costumes[0].id, 'base'); assert.equal(h.costumes[0].tier, 'base');
    assert.equal(HD.costumeDef(h.id, 'olmayan').id, 'base');
    assert.equal(new Set(h.costumes.map(c => c.id)).size, h.costumes.length, 'unique costume ids ' + h.id);
    assert.ok(v.costumes.length <= 4 && !('tier' in v.costumes[1]), 'v1 data untouched');
  }
  assert.equal(HD.costumeDef('yok', 'base'), undefined);
  const extra = HAND.reduce((n, h) => n + h.costumes.length - V1[h.id].costumes.length, 0);
  console.log(`  hand-made extra costume tiers: ${extra}`);
  if (extra) for (const h of HAND) {
    assert.equal(h.costumes.length, 10, h.id + ' has all 10 tiers');
    assert.equal(new Set(h.costumes.map(c => c.tier)).size, 10, h.id + ' distinct tiers');
  }
});

test('v2 fields on every hero (hand-made filled by registry)', () => {
  const sigs = new Set();
  for (const h of HD.HERO_LIST) {
    const w = h.id;
    assert.ok(CLASS_IDS.includes(h.cls), w + ' cls ' + h.cls);
    assert.ok(FACTIONS[h.faction], w + ' faction ' + h.faction);
    assert.ok(h.rarity >= 1 && h.rarity <= 6, w + ' rarity');
    if (h.gen) continue; // generator's own test validates generated kits
    assert.equal(h.gen, false);
    assert.ok(ELEMENTS.includes(h.element), w + ' element');
    assert.ok(TRAIT_IDS.includes(h.trait), w + ' trait ' + h.trait);
    for (const k of ['heavy', 'air']) {
      const hit = h[k];
      assert.ok(hit && hit.dmg >= 0.8 && hit.dmg <= 3.2 && hit.range > 0 && HIT_ANIMS.includes(hit.anim), `${w}.${k}`);
    }
    assert.ok(h.heavy.dmg > Math.max(...h.basic.combo.map(c => c.dmg)) - 0.01, w + ' heavy stronger than combo');
    for (const k of ['fly', 'teleport', 'airDash']) assert.equal(typeof h.move[k], 'boolean');
    assert.ok(typeof h.sfx.timbre === 'string' && h.sfx.pitch > 0);
    assert.ok(h.voice.pitch > 0 && h.voice.pitch <= 2 && h.voice.rate > 0.5 && h.voice.rate < 1.5);
    for (const k of ['intro', 'ult', 'victory', 'hurt']) {
      assert.ok(Array.isArray(h.lines[k]) && h.lines[k].length >= 2, `${w} lines.${k}`);
      for (const s of h.lines[k]) assert.ok(typeof s === 'string' && s.length >= 4);
    }
    assert.ok(!sigs.has(h.signature)); sigs.add(h.signature);
  }
  // hand-written lines must be hero specific (no two heroes share an intro)
  const intros = HAND.map(h => h.lines.intro[0]);
  assert.equal(new Set(intros).size, intros.length);
  assert.equal(HD.HERO.titanx.move.fly, true); assert.equal(HD.HERO.golge.move.teleport, true); assert.equal(HD.HERO.volkar.element, 'lightning');
});

test('classmap + factions', () => {
  assert.equal(Object.keys(HANDMADE_CLASS).length, 33);
  for (const r of ROSTER) assert.ok(CLASS_IDS.includes(HANDMADE_CLASS[r.id]), r.id);
  for (const c of CLASS_IDS) {
    assert.ok(CLASS_NAMES[c]);
    assert.ok(HD.heroesByClass(c).filter(h => !h.gen).length >= 2, c + ' has ≥2 hand-made heroes');
    assert.ok(CLASS_FACTIONS[c].length >= 1);
    for (const f of CLASS_FACTIONS[c]) assert.ok(FACTIONS[f], 'faction ' + f);
    for (let i = 0; i < 50; i++) assert.ok(CLASS_FACTIONS[c].includes(factionForGenerated(c, i)));
  }
  for (const f of V1_FACTIONS) assert.ok(FACTIONS[f] && !FACTIONS[f].v2);
  const v2 = Object.values(FACTIONS).filter(f => f.v2);
  assert.ok(v2.length >= 8);
  for (const f of Object.values(FACTIONS)) assert.ok(f.name && /^#[0-9a-f]{6}$/i.test(f.color) && f.desc.length > 20);
  assert.equal(new Set(Object.values(FACTIONS).map(f => f.name)).size, Object.keys(FACTIONS).length);
  assert.equal(HD.CLASS_LIST.length, 12);
  for (const c of HD.CLASS_LIST) { assert.equal(HD.CLASSES[c.id], c); assert.ok(c.name && c.desc && c.color); assert.equal(c.count, HD.heroesByClass(c.id).length); }
  assert.deepEqual(HD.heroesByClass('yok'), []);
  assert.deepEqual(Object.keys(HD.RARITY).map(Number), [1, 2, 3, 4, 5, 6]);
  assert.equal(HD.RARITY[6], 'Kozmik');
});

test('generated heroes: 2033 total, unique ids/names, class spread', { skip: !HAS_GEN && 'generator.js not present' }, () => {
  assert.equal(HD.HERO_LIST.length, 2033);
  assert.equal(HD.GENERATED_COUNT, 2000);
  GEN.forEach((g, i) => assert.equal(g.id, 'g' + String(i + 1).padStart(4, '0')));
  assert.equal(new Set(HD.HERO_LIST.map(h => h.id)).size, 2033);
  assert.equal(new Set(HD.HERO_LIST.map(h => HD.normTR(h.name))).size, 2033, 'names unique (Turkish-folded)');
  for (const c of CLASS_IDS) { const n = GEN.filter(g => g.cls === c).length; assert.ok(n >= 166 && n <= 167, c + ' ' + n); }
  for (const g of GEN.slice(0, 50)) { assert.ok(HD.costumeDef(g.id, 'base')); assert.equal(HD.isGenerated(g.id), true); }
  assert.equal(HD.isGenerated('titanx'), false);
  assert.ok(HD.ALL_COSTUME_COUNT >= 20000, 'costume count ' + HD.ALL_COSTUME_COUNT);
});

test('costume count', () => {
  assert.ok(HD.ALL_COSTUME_COUNT >= HAND.reduce((n, h) => n + V1[h.id].costumes.length, 0));
  if (!HAS_GEN) assert.equal(HD.allCostumeCount(), HD.ALL_COSTUME_COUNT);
});

test('Turkish normalization', () => {
  assert.equal(HD.normTR('IŞIK İĞNE Çöl Üzüm'), 'isik igne col uzum');
  assert.equal(HD.normTR('Kızıl Ronin'), 'kizil ronin');
  assert.equal(HD.normTR(null), '');
});

test('search: text', () => {
  const ids = (o) => HD.searchHeroes(o).items.map(h => h.id);
  for (const q of ['Kızıl Ronin', 'kizil ronin', 'KIZIL RONİN', 'KIZIL', 'ronin']) assert.ok(ids({ q }).includes('samuray'), q);
  assert.equal(ids({ q: 'kızıl ronin' })[0], 'samuray');
  for (const q of ['Gölge Pençe', 'golge penc', 'GÖLGE']) assert.ok(ids({ q }).includes('golge'), q);
  for (const q of ['ışık ana', 'isik ana', 'IŞIK ANA']) assert.equal(ids({ q })[0], 'isik', q);
  assert.equal(ids({ q: 'titanx' })[0], 'titanx');      // compact match "Titan-X"
  assert.equal(ids({ q: 'titan-x' })[0], 'titanx');
  assert.equal(ids({ q: 'buzkıran' })[0], 'buzkiran');
  assert.ok(ids({ q: 'Gök Kalkanı' }).includes('sancak'), 'faction name searchable');
  assert.ok(ids({ q: 'teknolojik' }).includes('rokko'), 'class name searchable');
  assert.equal(HD.searchHeroes({ q: 'zzqqxx' }).total, 0);
  // name matches rank first
  const r = HD.searchHeroes({ q: 'vektör' }).items.map(h => h.id);
  assert.deepEqual(r.slice(0, 2).sort(), ['vektor', 'vektor99']);
});

test('search: filters, owned/locked, sort, paging', () => {
  const all = HD.searchHeroes({});
  assert.equal(all.total, HD.HERO_LIST.length);
  assert.deepEqual(all.items.map(h => h.id), HD.HERO_LIST.map(h => h.id), 'default = roster order');
  const tek = HD.searchHeroes({ cls: 'teknolojik' });
  assert.ok(tek.items.every(h => h.cls === 'teknolojik') && tek.total === HD.heroesByClass('teknolojik').length);
  assert.ok(HD.searchHeroes({ cls: ['hiz', 'destek'] }).items.every(h => h.cls === 'hiz' || h.cls === 'destek'));
  assert.equal(HD.searchHeroes({ cls: 'all' }).total, all.total);
  const k = HD.searchHeroes({ faction: 'kalkan', role: 'nisanci' }).items.map(h => h.id);
  assert.ok(k.includes('titanx') && k.includes('okcu') && k.every(id => HD.HERO[id].faction === 'kalkan' && HD.HERO[id].role === 'nisanci'));
  assert.ok(HD.searchHeroes({ rarity: 5 }).items.every(h => h.rarity === 5));
  assert.ok(HD.searchHeroes({ rarity: '5' }).items.some(h => h.id === 'aeon'));
  assert.ok(HD.searchHeroes({ element: 'lightning' }).items.some(h => h.id === 'volkar'));
  const S = getS(); const keep = S.heroes;
  S.heroes = { vektor: { unlocked: true, stars: 2, level: 7 }, sancak: { unlocked: true, stars: 4, level: 3 }, okcu: { unlocked: false, shards: 5 } };
  try {
    assert.deepEqual(HD.searchHeroes({ owned: true }).items.map(h => h.id).sort(), ['sancak', 'vektor']);
    assert.equal(HD.searchHeroes({ locked: true }).total, all.total - 2);
    assert.deepEqual(HD.searchHeroes({ sort: 'yildiz', limit: 2 }).items.map(h => h.id), ['sancak', 'vektor']);
    assert.deepEqual(HD.searchHeroes({ sort: 'seviye', limit: 2 }).items.map(h => h.id), ['vektor', 'sancak']);
    const pw = HD.searchHeroes({ sort: 'guc', limit: 40 }).items;
    assert.equal(pw.length, 40);
    const nad = HD.searchHeroes({ sort: 'nadirlik' }).items;
    for (let i = 1; i < nad.length; i++) assert.ok(nad[i - 1].rarity >= nad[i].rarity);
  } finally { S.heroes = keep; }
  const ad = HD.searchHeroes({ sort: 'ad', cls: 'kozmik' }).items.map(h => h.name);
  assert.deepEqual(ad, ad.slice().sort((a, b) => a.localeCompare(b, 'tr')));
  const p1 = HD.searchHeroes({ limit: 10, offset: 0 }), p2 = HD.searchHeroes({ limit: 10, offset: 10 });
  assert.equal(p1.items.length, 10); assert.equal(p1.total, all.total);
  assert.deepEqual(p2.items.map(h => h.id), all.items.slice(10, 20).map(h => h.id));
  assert.equal(HD.searchHeroes({ offset: 99999 }).items.length, 0);
  assert.equal(HD.searchHeroes({ limit: 0 }).items.length, 0);
  assert.equal(HD.searchHeroes().total, all.total);
});

test('search is fast', () => {
  HD.searchHeroes({ q: 'a' }); // index warm-up
  const t = performance.now();
  for (let i = 0; i < 20; i++) HD.searchHeroes({ q: ['kızıl', 'ışık', 'gölge ka', 'zaman'][i % 4], cls: i % 3 ? null : 'kozmik', limit: 60 });
  const ms = (performance.now() - t) / 20;
  const t2 = performance.now(); HD.searchHeroes({ sort: 'guc', limit: 60 }); const ms2 = performance.now() - t2;
  console.log(`  search ${ms.toFixed(2)} ms avg, power sort ${ms2.toFixed(1)} ms over ${HD.HERO_LIST.length}`);
  assert.ok(ms < 20 && ms2 < 400);
});
