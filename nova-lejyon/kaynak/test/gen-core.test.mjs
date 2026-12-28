// gen-core tests: 2000 generated heroes — uniqueness, distributions, determinism, validity, performance.
// Runs against SYNTHETIC class templates (injected with __setTemplates) and, when the 12 real class files exist,
// against the real ones too. A tiny resolve hook maps missing src/gen peer files (classes/*, kits, costumes) to an
// empty module so this test also runs while those agents are still writing.
import { register } from 'node:module';
import { test } from 'node:test';
import assert from 'node:assert/strict';

const HOOK = `
export async function resolve(spec, ctx, next) {
  try { return await next(spec, ctx); }
  catch (e) {
    const p = ctx.parentURL || '';
    if (e && e.code === 'ERR_MODULE_NOT_FOUND' && /\\/src\\/gen\\//.test(p) && /(classes\\/\\w+|kits|costumes)\\.js$/.test(spec))
      return { url: 'data:text/javascript,export default null;', shortCircuit: true };
    throw e;
  }
}`;
register('data:text/javascript,' + encodeURIComponent(HOOK));

const t0 = performance.now();
const G = await import('../src/gen/generator.js');
const N = await import('../src/gen/names.js');
const { ROSTER } = await import('../src/data/roster.js');
const importMs = performance.now() - t0;

// ------------------------------------------------------------------ synthetic template factory
const SYL = ['ka', 'ver', 'lo', 'mi', 'tar', 'ze', 'nu', 'ro', 'sel', 'da', 'ya', 'gö', 'ür', 'tu', 'pa', 'ce', 'li', 'zan'];
const cap = (s) => s[0].toUpperCase() + s.slice(1);
const word = (k, salt) => cap(SYL[(k * 7 + salt) % SYL.length] + SYL[(k * 3 + salt * 5 + 1) % SYL.length] + SYL[(k + salt * 11) % SYL.length].slice(0, 2));
const SHARED_FIRST = Array.from({ length: 40 }, (_, k) => word(k, 1));   // shared by every class → cross-class collisions
const SHARED_LAST = Array.from({ length: 30 }, (_, k) => word(k, 2) + 'han');
const HIT = (dmg, range, arc, anim, o = {}) => ({ dmg, range, arc, anim, fx: '{element}', ...o });
const PRJ = (kind) => ({ proj: { speed: [18, 24], size: 0.25, kind, color: '{element}' } });
const PARAMS = {
  dash: { dist: [6, 8], width: 2 }, leap: { dist: [6, 9], radius: 4 }, aoe: { radius: [3, 5], hits: [1, 3] }, cone: { range: 7, arc: 60 },
  projectile: { count: [3, 5], spread: 30, speed: 20, kind: 'orb' }, beam: { length: 12, width: 1.6, duration: 1.5, ticks: 6 },
  storm: { radius: 10, strikes: [12, 18], interval: 0.08 }, pull: { range: 9, radius: 3 }, vortex: { radius: 5, duration: 3, pull: 7 },
  zone: { radius: 4, duration: 5, ticks: 8 }, summon: { count: 2, duration: 10, unit: { hp: 0.3, atk: 0.4, kind: 'drone' } },
  buff: { stat: 'atk', value: [0.15, 0.25], duration: 7 }, heal: { amount: [0.15, 0.25] }, shield: { amount: 0.2, duration: 6 },
  teleport: { dist: 7 }, timestop: { radius: 6, duration: 2 }, transform: { duration: 8, atk: 0.3, def: 0.3, scale: 1.3 },
  barrage: { count: 8, radius: 4, interval: 0.08 }, chain: { jumps: [3, 5], range: 6, decay: 0.8 }, ricochet: { bounces: 4, speed: 22 },
  clone: { count: 2, duration: 6 }, blink_strike: { hits: 4, range: 8 }, wall: { length: 8, duration: 5 }, mine: { count: 3, radius: 3, arm: 0.6 },
  rain: { radius: 8, count: 14, duration: 3 }, orbit: { count: 3, radius: 2.5, duration: 6 }, charge_shot: { charge: 1, width: 1.8, length: 14 },
  air_launch: { radius: 4, height: 4 }, ground_spike: { count: 6, length: 9 }, mark: { duration: 6, detonate: 0.5 },
  drain: { radius: 5, duration: 3, lifesteal: 0.3 }, taunt: { radius: 6, duration: 3 }, reflect: { duration: 3, frac: 0.4 }, revive: { hp: 0.4 },
  whirl: { radius: 3, duration: 3, move: 0.8 }, shockwave: { length: 10, width: 2.5, speed: 16 }, portal: { dist: 10, count: 2 },
  time_rewind: { seconds: 3 }, fly_dive: { height: 6, radius: 4 }, beam_sweep: { length: 15, width: 2.5, arc: 120, duration: 2.5 },
};
const TYPES = Object.keys(PARAMS);
export function makeSyntheticTemplate(cls, ci) {
  const P = (cls.slice(0, 2));
  const first = SHARED_FIRST.concat(Array.from({ length: 40 }, (_, k) => word(k + ci * 40, 3)));
  const last = SHARED_LAST.concat(Array.from({ length: 30 }, (_, k) => word(k + ci * 30, 4) + 'oğlu'));
  const epithets = Array.from({ length: 50 }, (_, k) => ['Kızıl', 'Mavi', 'Ak', 'Kara', 'Gümüş'][k % 5] + ' ' + ['Fırtına', 'Kartal', 'Yıldız', 'Kalkan', 'Pençe', 'Alev', 'Dalga', 'Gölge', 'Işık', 'Tufan'][(k / 5 | 0) % 10]);
  const skills = Array.from({ length: 40 }, (_, i) => {
    const type = TYPES[(i + ci * 3) % TYPES.length];
    return { id: `${P}_s${i}`, names: [`{element} Darbe ${i}`, `Yetenek ${i}`, `Hamle ${i}`], desc: '{element} gücüyle {hero} düşmanlara saldırır.',
      type, cd: [6, 10], power: [2.4, 3.4], anim: i % 9 === 0 ? 'dance' : 'cast', fx: '{element}', sfx: 'energy', color: '{element}', element: '{hero}', params: PARAMS[type] };
  });
  skills.push({ id: `${P}_bad`, names: ['Bozuk'], desc: 'x', type: 'bogus_type', cd: 5, power: 2, params: {} }); // must be filtered out
  const ults = Array.from({ length: 16 }, (_, i) => {
    const type = ['storm', 'vortex', 'beam_sweep', 'rain', 'timestop', 'barrage', 'shockwave', 'revive'][i % 8];
    return { id: `${P}_u${i}`, names: [`{element} Kıyameti ${i}`, `Son Söz ${i}`, `Büyük Hüküm ${i}`], desc: 'Dev bir {element} saldırısı.', type,
      cd: [22, 28], power: [7, 9], anim: 'roar', fx: '{element}', sfx: 'ult', color: '{element}', params: PARAMS[type] };
  });
  const combos = Array.from({ length: 10 }, (_, i) => i % 2
    ? [HIT(0.85, 10, 20, 'shoot', PRJ('bolt')), HIT(0.9, 10, 20, 'shoot', PRJ('bolt')), HIT([1.6, 1.9], 11, 25, 'cast', PRJ('orb'))]
    : [HIT(0.9, 2.4, 90, 'punch'), HIT(1.0, 2.6, 100, 'slash'), HIT(1.1, 2.6, 100, 'kick'), HIT([1.7, 2.0], 3, 140, 'smash', { knock: 4 })].slice(0, 3 + (i % 3 ? 1 : 0)));
  const palettes = Array.from({ length: 30 }, (_, i) => ({ primary: '#' + ((ci * 977 + i * 4243) % 0xffffff).toString(16).padStart(6, '0'),
    secondary: '#c0c7d1', accent: '#f59e0b', glow: '#7dd3fc', skin: '#e0b896', hair: '#2b1d14' }));
  const theme = (n) => ({ names: [n + ' Kıyafeti', n + ' Zırhı'], desc: n + ' görünümü.', model: { heightMul: 1.05, addParts: [{ type: 'cape_long', color: 'secondary' }, { type: 'fx_sparks', color: 'glow', glow: true }], removeParts: ['hood'], colors: { primary: 'hue:+40' } }, fxColor: 'hue:+60', bonus: { atk: 0.05 } });
  const themes = {};
  for (const t of ['gelismis', 'efsanevi', 'kozmik', 'alt_evren', 'gelecek', 'gecmis', 'etkinlik', 'animasyonlu', 'gizli']) themes[t] = Array.from({ length: 8 }, (_, i) => theme(t + i));
  return {
    id: cls, name: cls, desc: 'Sentetik sınıf', color: '#3b82f6', emblem: 'M0 0h24v24H0z',
    roles: { savasci: 3, nisanci: 2, tank: 1, buyucu: 2, destek: 1 }, attackType: 'mix',
    stats: { hp: [950, 1350], atk: [100, 135], def: [50, 90], crit: [6, 14], spd: [5.5, 6.8] },
    elements: ['fire', 'ice', 'lightning', 'void', 'nature'].map((e, i) => ['fire', 'ice', 'lightning', 'water', 'nature', 'void', 'light', 'shadow', 'cosmic', 'tech', 'sound', 'time', 'crystal', 'physical', 'chaos', 'poison'][(i + ci) % 16]),
    names: { first, last, epithets }, palettes,
    bodies: [{ body: 'athletic', height: [1.8, 2.0], w: 3 }, { body: 'heavy', height: [2.0, 2.3], w: 1 }, { body: 'dragon', height: [2, 3], w: 5 }],
    parts: { head: ['helmet_visor', 'mask_eye', 'horns_ram', 'laser_hat'], torso: ['chest_plate', 'cape', 'wings_bat', 'armor_light', 'harness', 'quiver'],
      arms: ['gauntlets', 'boxing_gloves', 'claws_energy'], legs: ['boots_armored', 'jet_boots'],
      weapons: ['sword', 'pistol', 'staff', 'hammer', 'daggers', 'disc_shield', 'rifle', 'orb', 'bow'], fx: ['aura', 'fx_sparks', 'eyes_glow'], hair: ['short', 'long', 'mohawk', 'wig'] },
    anims: ['brawler', 'swords', 'gunner', 'mage', 'acrobat', 'heavy', 'flyer', 'dance'],
    combos, heavies: Array.from({ length: 6 }, (_, i) => i % 2 ? HIT(2.2, 11, 25, 'cast', PRJ('orb')) : HIT(2.4, 3.2, 150, 'smash', { knock: 6 })),
    airs: Array.from({ length: 4 }, (_, i) => i % 2 ? HIT(1.2, 9, 30, 'shoot', PRJ('bolt')) : HIT(1.3, 2.6, 120, 'kick')),
    skills, ults, traits: G.CLASS_IDS.length ? ['can_emici', 'kritik_zincir', 'kombo_patlamasi', 'infaz', 'ofke_modu', 'diken_zirh', 'kanama', 'cifte_vurus', 'son_nefes', 'ikinci_sans', 'mana_seli', 'kaos_zarı', 'yok_boyle_trait'] : [],
    passives: Array.from({ length: 15 }, (_, i) => ({ name: 'Pasif ' + i, desc: 'Saldırı artar.', stat: { atk: 0.05 + i * 0.002 } })),
    sfx: { timbres: ['saw', 'square'], pitch: [0.9, 1.1] }, voice: { pitch: [0.9, 1.1], rate: [0.9, 1.1] },
    costumeThemes: themes, bios: Array.from({ length: 30 }, (_, i) => `{name} (${i}), "{epithet}" olarak bilinir ve {element} gücünü kullanır.`),
    lines: { intro: Array.from({ length: 12 }, (_, i) => `Ben {name}! (${i})`), ult: Array.from({ length: 12 }, (_, i) => `Son darbe ${i}!`),
      victory: Array.from({ length: 12 }, (_, i) => `Zafer ${i}.`), hurt: Array.from({ length: 8 }, (_, i) => `Ah ${i}!`) },
    move: { flyChance: 0.2 },
  };
}
const SYN = Object.fromEntries(G.CLASS_IDS.map((c, i) => [c, makeSyntheticTemplate(c, i)]));

const snapshot = (h) => JSON.stringify(Object.keys(h).filter(k => k !== 'costumes').map(k => [k, h[k]]));

// ------------------------------------------------------------------ synthetic run
G.__setTemplates(SYN);
const tGen = performance.now();
const ALL = G.generateAll();
const genMs = performance.now() - tGen;

test('exports and constants', () => {
  assert.equal(G.GEN_COUNT, 2000);
  assert.deepEqual([...G.CLASS_IDS], ['kozmik', 'tanrisal', 'efsanevi', 'superguclu', 'teknolojik', 'buyucu', 'mutant', 'uzayli', 'boyutlar', 'savasci', 'destek', 'hiz']);
  assert.equal(G.RARITY_NAMES[1], 'Yaygın'); assert.equal(G.RARITY_NAMES[6], 'Kozmik');
  for (const f of ['genHero', 'generateAll', 'classOf', 'validateGenerated', '__setTemplates']) assert.equal(typeof G[f], 'function', f);
  assert.equal(G.templateStatus().kozmik, 'injected');
});

test(`performance: generateAll() ≤ 300 ms (synthetic: ${genMs.toFixed(0)} ms, import ${importMs.toFixed(0)} ms)`, () => {
  assert.ok(genMs <= 300, `generateAll took ${genMs.toFixed(0)} ms`);
});

test('2000 heroes, ids g0001..g2000, genHero/classOf consistent', () => {
  assert.equal(ALL.length, 2000);
  assert.equal(ALL[0].id, 'g0001'); assert.equal(ALL[1999].id, 'g2000');
  assert.strictEqual(G.genHero(0), ALL[0]); assert.strictEqual(G.genHero(1999), ALL[1999]);
  assert.equal(G.genHero(2000), null); assert.equal(G.genHero(-1), null);
  for (let i = 0; i < 2000; i += 37) { assert.equal(ALL[i].cls, G.classOf(i)); assert.equal(G.classOf(ALL[i].id), ALL[i].cls); assert.equal(ALL[i].gen, true); }
});

test('validateGenerated passes (incl. costumes) with synthetic templates', () => {
  const v = G.validateGenerated(ALL, { costumes: true });
  assert.ok(v.ok, v.errors.slice(0, 15).join('\n'));
});

test('uniqueness: names (vs 33 hand-made too) and kit signatures', () => {
  const keys = new Set(ROSTER.map(r => N.normName(r.name)));
  for (const h of ALL) { const k = N.normName(h.name); assert.ok(!keys.has(k), 'dup name ' + h.name); keys.add(k); }
  const sigs = new Set(ALL.map(h => h.signature));
  assert.equal(sigs.size, 2000);
  for (const h of ALL) assert.equal(h.signature, G.signatureOf({ combo: h.signature.split('|')[0], skills: h.skills.slice(0, 3), ult: h.skills[3], trait: h.trait, anim: h.anim, element: h.element }));
});

test('distributions: classes 166-167, exact rarity split, shard cost & stats by rarity', () => {
  const byC = {}, byR = {}, perClassR = {};
  for (const h of ALL) {
    byC[h.cls] = (byC[h.cls] || 0) + 1; byR[h.rarity] = (byR[h.rarity] || 0) + 1;
    perClassR[h.cls] = perClassR[h.cls] || {}; perClassR[h.cls][h.rarity] = (perClassR[h.cls][h.rarity] || 0) + 1;
  }
  for (const c of G.CLASS_IDS) assert.ok(byC[c] === 166 || byC[c] === 167, c + ' ' + byC[c]);
  assert.deepEqual(byR, { 1: 600, 2: 520, 3: 400, 4: 260, 5: 160, 6: 60 });
  for (const c of G.CLASS_IDS) { // spread evenly inside each class
    assert.ok(Math.abs(perClassR[c][1] - byC[c] * 0.30) <= 4, c + ' r1 ' + perClassR[c][1]);
    assert.ok(Math.abs((perClassR[c][6] || 0) - byC[c] * 0.03) <= 3, c + ' r6 ' + perClassR[c][6]);
  }
  const sc = { 1: [20, 25], 2: [30, 35], 3: [40, 50], 4: [60, 70], 5: [95, 105], 6: [155, 165] };
  const avg = {};
  for (const h of ALL) {
    assert.ok(h.shardCost >= sc[h.rarity][0] && h.shardCost <= sc[h.rarity][1], h.id + ' shardCost ' + h.shardCost);
    if (h.rarity <= 3) { assert.ok(h.base.hp >= 900 && h.base.hp <= 1800, h.id + ' hp'); assert.ok(h.base.atk >= 90 && h.base.atk <= 170, h.id + ' atk'); }
    (avg[h.rarity] = avg[h.rarity] || []).push(h.base.atk);
  }
  const m = (r) => avg[r].reduce((a, b) => a + b, 0) / avg[r].length;
  for (let r = 2; r <= 6; r++) assert.ok(m(r) > m(r - 1), 'atk rises with rarity');
  assert.ok(m(6) / m(1) > 1.4 && m(6) / m(1) < 2.1, 'r6/r1 atk ratio ' + (m(6) / m(1)).toFixed(2));
});

test('kits are valid and consistent (weapons ↔ anim, ranged combos for gunner/mage, flyers fly, no invalid template values)', () => {
  const V = G.VALID;
  let fly = 0;
  for (const h of ALL) {
    assert.notEqual(h.anim, 'dance'); assert.notEqual(h.model.body, 'dragon'); assert.notEqual(h.model.hair, 'wig');
    assert.ok(!h.model.parts.some(p => p.type === 'laser_hat'));
    assert.ok(!h.skills.some(s => s.type === 'bogus_type' || s.anim === 'dance'));
    assert.ok(V.TRAITS.has(h.trait));
    const w = h.model.parts.filter(p => V.WEAPONS.has(p.type));
    assert.ok(w.length <= 2);
    if (h.anim === 'gunner' || h.anim === 'mage') assert.ok(h.basic.combo.filter(x => x.proj).length * 2 > h.basic.combo.length, h.id + ' ranged combo');
    if (h.anim === 'brawler' || h.anim === 'swords' || h.anim === 'heavy') assert.ok(!h.basic.combo.some(x => x.proj), h.id + ' melee combo');
    const last = h.basic.combo[h.basic.combo.length - 1];
    assert.ok(h.basic.combo.slice(0, -1).every(x => x.dmg < last.dmg), h.id + ' last hit strongest');
    if (h.anim === 'flyer') assert.ok(h.move.fly);
    if (h.cls === 'boyutlar') assert.ok(h.move.teleport);
    if (h.move.fly) fly++;
    assert.equal(h.skills.filter(s => s.ult).length, 1); assert.ok(h.skills[3].ult);
    assert.ok(h.skills[3].desc.startsWith('ULTİ'));
    assert.ok(!/\{/.test(h.bio + h.skills.map(s => s.name + s.desc).join('') + Object.values(h.lines).flat().join('')), h.id + ' unfilled placeholder');
  }
  assert.ok(fly > 100 && fly < 1900);
});

test('determinism: two fresh generations are identical (skills, lines, costumes included)', () => {
  const a = ALL.map(snapshot);
  const costA = [0, 5, 777, 1999].map(i => JSON.stringify(ALL[i].costumes));
  G.__setTemplates(SYN);
  const B = G.generateAll();
  assert.notStrictEqual(B, ALL);
  for (let i = 0; i < 2000; i++) assert.equal(snapshot(B[i]), a[i], 'hero ' + i + ' differs');
  // costumes are lazy: access order must not matter
  assert.deepEqual([1999, 777, 5, 0].map(i => JSON.stringify(B[i].costumes)).reverse(), costA);
});

test('costumes: lazy, base first, shapes differ, prices by tier', () => {
  G.__setTemplates(SYN);
  const h = G.genHero(42);
  const desc = Object.getOwnPropertyDescriptor(h, 'costumes');
  assert.equal(typeof desc.get, 'function', 'costumes lazy before first access');
  const cs = h.costumes;
  assert.equal(cs[0].id, 'base');
  assert.ok(cs.length >= 4);
  assert.ok(!Object.getOwnPropertyDescriptor(h, 'costumes').get, 'cached after first access');
  const priced = cs.filter(c => c.price?.crystals > 0);
  assert.ok(priced.length >= 3);
  for (const c of cs.slice(1)) assert.ok(c.model && (c.model.parts || c.model.addParts || c.model.body || c.model.height), c.id + ' has model');
});

test('robust to broken / empty templates', () => {
  G.__setTemplates({ kozmik: {}, tanrisal: { skills: 'x', parts: 5, names: null, anims: ['nope'] }, hiz: null });
  const all = G.generateAll();
  const v = G.validateGenerated(all);
  assert.ok(v.ok, v.errors.slice(0, 10).join('\n'));
  G.__setTemplates(SYN);
});

test('names.js: blocklist, composition, uniqueness', () => {
  for (const n of ['Thor Kaya', 'Loki', 'Kaptan Amerika', 'Örümcek Adam', 'Demir Adam', 'Batman Yılmaz', 'Goku', 'Mehmet Yenilmezler']) assert.ok(N.isBlocked(n), n);
  for (const n of ['Kaya Demirhan', 'Ayaz Tunalı', 'Zehra Karayel', 'Barış Ak']) assert.ok(!N.isBlocked(n), n);
  const used = new Set();
  let s = 1; const rng = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
  for (let i = 0; i < 300; i++) { const c = N.uniqueName({ first: ['Ali', 'Veli'], last: ['Kaya'] }, rng, used); assert.ok(c.name && !N.isBlocked(c.name)); }
  assert.equal(used.size, 300);
  assert.equal(N.fillText('{name} — {epithet}', { name: 'A', epithet: 'B' }), 'A — B');
});

// ------------------------------------------------------------------ real class templates (if all 12 exist)
test('real class templates: 2000 valid unique heroes, ≤ 300 ms', (t) => {
  G.__setTemplates(null);
  const st = G.templateStatus();
  const real = Object.values(st).filter(x => x === 'real').length;
  if (real < 12) { t.skip(`only ${real}/12 real class files`); return; }
  const t1 = performance.now();
  const all = G.generateAll();
  const ms = performance.now() - t1;
  const v = G.validateGenerated(all, { costumes: true });
  assert.ok(v.ok, v.errors.slice(0, 15).join('\n'));
  t.diagnostic(`real templates: generateAll ${ms.toFixed(0)} ms`);
  assert.ok(ms <= 300, `generateAll took ${ms.toFixed(0)} ms`);
  const names = new Set(all.map(h => N.normName(h.name)));
  assert.equal(names.size, 2000);
  for (const h of all) assert.ok(h.faction && typeof h.faction === 'string');
});
