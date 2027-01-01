// node --test test/gen-costumes.test.mjs — costume tier generator (src/gen/costumes.js)
import test from 'node:test';
import assert from 'node:assert/strict';
import * as C from '../src/gen/costumes.js';

const TIER_IDS = ['base', 'gelismis', 'efsanevi', 'kozmik', 'alt_evren', 'gelecek', 'gecmis', 'etkinlik', 'animasyonlu', 'gizli'];
const PRICES = { gelismis: 150, efsanevi: 400, kozmik: 700, alt_evren: 500, gelecek: 500, gecmis: 450, animasyonlu: 900 };

// synthetic class template: some themes deliberately weak (color-only / duplicate parts) to exercise shape enforcement
const th = (n, model, extra = {}) => ({ names: [n + ' A', n + ' B'], desc: n + ' açıklaması.', model, bonus: { atk: 0.02 }, ...extra });
const TPL = {
  id: 'testcls',
  parts: { fx: ['aura', 'fx_sparks', 'glow_lines'] },
  costumeThemes: {
    gelismis: [th('Renk Sadece', { colors: { primary: 'hue:+40' } }), th('Omuzlu', { addParts: [{ type: 'shoulder_pads' }] })],
    efsanevi: [th('Pelerinli', { addParts: [{ type: 'cape_long', color: 'accent' }], heightMul: 1.05 })],
    kozmik: [th('Kozmik', { body: 'cosmic', addParts: [{ type: 'nebula_body', glow: true }], colors: { glow: 'hue:+60' } }, { fxColor: 'hue:+60' })],
    alt_evren: [th('Ters', { colors: { primary: 'swap:secondary', secondary: 'swap:primary' }, removeParts: ['helmet_full'] })],
    gelecek: [th('Robot', { body: 'robot', addParts: [{ type: 'helmet_tech_full' }, { type: 'bogus_part' }] }, { anim: 'gunner', sfxTimbre: 'digital' })],
    gecmis: [th('Saç', { hair: 'braid' })],
    etkinlik: [th('Festival', { addParts: [{ type: 'fx_star_crown', glow: true }] })],
    animasyonlu: [th('Tek Aura', { addParts: [{ type: 'aura', glow: true }] }), th('Hiç', { colors: { glow: 'light:+0.2' } })],
    gizli: [th('Gizem', { addParts: [{ type: 'hood' }] })],
  },
};
const hero = (i) => ({
  id: 'g' + String(i).padStart(4, '0'), name: ['Arda Yıldırım', 'Kerem', 'Umut', 'Gül Ateş', 'Zehra Kızıl Fırtına'][i % 5], element: 'fire',
  model: { body: 'athletic', height: 1.9, colors: { primary: '#1e3a8a', secondary: '#c0c7d1', accent: '#f97316', skin: '#e0b896', glow: '#ffa94d', hair: '#2b1d14' },
    parts: [{ type: 'helmet_full', color: 'primary' }, { type: 'gauntlets', color: 'secondary', side: 'both' }], hair: 'short' },
});

test('TIERS: 10 tiers in contract order with prices', () => {
  assert.deepEqual(C.TIERS.map(t => t.id), TIER_IDS);
  for (const [id, p] of Object.entries(PRICES)) assert.equal(C.TIER[id].price, p, id);
  for (const t of C.TIERS) assert.ok(t.name && /[a-zğüşöçıİ]/i.test(t.name));
  assert.equal(C.TIER.alt_evren.name, 'Alternatif Evren');
  assert.equal(C.TIER.etkinlik.name, 'Özel Etkinlik');
});

test('applyColorOp', () => {
  assert.equal(C.applyColorOp('#ff0000', '#00ff00'), '#00ff00');
  assert.equal(C.applyColorOp('#ff0000', 'hue:+120'), '#00ff00');
  assert.equal(C.applyColorOp('#ff0000', 'hue:-120'), '#0000ff');
  assert.equal(C.applyColorOp('#808080', 'light:+1'), '#ffffff');
  assert.equal(C.applyColorOp('#ff0000', 'sat:-1'), '#808080');
  assert.equal(C.applyColorOp('#123456', 'swap:secondary', { secondary: '#abcdef' }), '#abcdef');
  assert.equal(C.applyColorOp('#123456', 'swap:nope', {}), '#123456');
  assert.equal(C.applyColorOp('#000000', 'mix:#ffffff:0.5'), '#808080');
  assert.equal(C.applyColorOp('#f00', 'swap:secondary hue:+120', { secondary: '#ff0000' }), '#00ff00');
  assert.equal(C.applyColorOp('zzz', 'garbage'), '#808080');
  assert.match(C.applyColorOp('#3b82f6', 'light:+0.2 sat:-0.3'), /^#[0-9a-f]{6}$/);
});

test('makeCostumes: 10 costumes, tiers, prices, unlocks, shape differs', () => {
  for (let i = 1; i <= 60; i++) {
    const h = hero(i);
    const list = C.makeCostumes(h, TPL);
    assert.equal(list.length, 10);
    assert.deepEqual(list.map(c => c.tier), TIER_IDS);
    assert.deepEqual(list.map(c => c.id), TIER_IDS);
    assert.equal(list[0].id, 'base');
    const baseKey = C.shapeKey(h.model);
    const keys = new Set([baseKey]);
    for (const c of list.slice(1)) {
      assert.ok(c.name && c.desc && c.desc.length > 20, c.name);
      assert.ok(C.differsInShape(h.model, c.model), `${h.id} ${c.tier} must differ in shape`);
      assert.ok(!keys.has(C.shapeKey(c.model)), `${h.id} ${c.tier} shape unique among hero costumes`);
      keys.add(C.shapeKey(c.model));
      assert.ok(c.model.height >= 1.4 && c.model.height <= 3.4);
      for (const k of ['primary', 'secondary', 'accent', 'glow', 'skin', 'hair']) assert.match(c.model.colors[k], /^#[0-9a-f]{6}$/i);
      assert.ok(!c.model.parts.some(p => p.type === 'bogus_part'), 'unknown parts dropped');
      if (PRICES[c.tier]) { assert.deepEqual(c.unlock, { crystals: PRICES[c.tier] }); assert.equal(c.price.crystals, PRICES[c.tier]); assert.equal(c.buyable, true); }
      else assert.equal(c.buyable, false);
      assert.equal(C.costumeTierOf(c), c.tier);
    }
    const ev = list.find(c => c.tier === 'etkinlik');
    assert.equal(ev.unlock.event, 'ev' + (((i - 1) % 8) + 1));
    const an = list.find(c => c.tier === 'animasyonlu');
    assert.ok(an.model.parts.filter(p => C.isAnimatedPart(p.type)).length >= 2, 'animasyonlu has ≥2 animated fx parts');
    const gz = list.find(c => c.tier === 'gizli');
    assert.deepEqual(gz.unlock, { mastery: 10 });
    assert.ok(gz.hint && gz.desc.includes(gz.hint));
    const ko = list.find(c => c.tier === 'kozmik');
    assert.equal(ko.model.body, 'cosmic'); assert.ok(ko.fxColor);
    const ge = list.find(c => c.tier === 'gelecek');
    assert.equal(ge.anim, 'gunner'); assert.equal(ge.sfxTimbre, 'digital');
    assert.ok(!ge.model.parts.some(p => p.type === 'helmet_full'), 'exclusive head slot replaced');
    const ae = list.find(c => c.tier === 'alt_evren');
    assert.equal(ae.model.colors.primary, '#c0c7d1'); assert.equal(ae.model.colors.secondary, '#1e3a8a');
  }
});

test('deterministic and pure', () => {
  const h = hero(7);
  const snap = JSON.stringify(h);
  const a = JSON.stringify(C.makeCostumes(h, TPL)), b = JSON.stringify(C.makeCostumes(hero(7), TPL));
  assert.equal(a, b);
  assert.equal(JSON.stringify(h), snap, 'input not mutated');
  assert.notEqual(a, JSON.stringify(C.makeCostumes(hero(8), TPL)));
});

test('gizli unlock pools, theme unlock, missing template falls back to defaults', () => {
  const kinds = new Set();
  for (let i = 1; i <= 40; i++) {
    const g = C.makeCostumes(hero(i), TPL, null, { achievements: ['ach_gizli_1'], quests: ['hq_x_5'] })[9];
    kinds.add(Object.keys(g.unlock)[0]);
    assert.ok(g.hint.length > 10);
  }
  assert.deepEqual([...kinds].sort(), ['achievement', 'mastery', 'quest']);
  const tpl2 = { costumeThemes: { gizli: [th('Q', { addParts: [{ type: 'third_eye' }] }, { unlock: { quest: 'q_final' }, hint: 'Kuleye çık.' })] } };
  const g2 = C.makeCostumes(hero(3), tpl2)[9];
  assert.deepEqual(g2.unlock, { quest: 'q_final' }); assert.ok(g2.hint.includes('Kuleye çık.'));
  const list = C.makeCostumes(hero(5), undefined);
  assert.equal(list.length, 10);
  for (const c of list.slice(1)) assert.ok(C.differsInShape(hero(5).model, c.model));
  assert.equal(C.makeCostumes(null, null).length, 10);
});

test('extraCostumesForHandmade', () => {
  const v1 = {
    id: 'demir_kalkan', name: 'Demir Kalkan', model: hero(1).model,
    costumes: [
      { id: 'base', name: 'Klasik', price: { crystals: 0 }, model: {}, bonus: {} },
      { id: 'nano', name: 'Nano', price: { crystals: 450 }, model: { body: 'slim' }, bonus: {} },
      { id: 'kusatma', name: 'Kuşatma', price: { crystals: 300 }, model: { addParts: [{ type: 'arm_cannon' }] }, bonus: {} },
      { id: 'gelismis', name: 'Çakışan', price: { crystals: 500 }, model: { height: 2.2 }, bonus: {} },
    ],
  };
  const extra = C.extraCostumesForHandmade(v1, TPL);
  assert.equal(v1.costumes[0].id, 'base');
  assert.deepEqual(v1.costumes.slice(1).map(c => c.tier), ['efsanevi', 'gelismis', 'kozmik']);
  assert.equal(extra.length, 6);
  const all = [...v1.costumes, ...extra];
  assert.equal(new Set(all.map(c => c.id)).size, all.length, 'ids unique');
  assert.deepEqual(new Set(all.map(c => C.costumeTierOf(c))).size, 10);
  assert.ok(extra.some(c => c.id === 'animasyonlu'));
  for (const c of extra) assert.ok(C.differsInShape(v1.model, c.model));
  const two = { id: 'x2', model: hero(2).model, costumes: [{ id: 'base', price: { crystals: 0 } }, { id: 'a', price: { crystals: 200 }, model: { body: 'heavy' } }] };
  assert.equal(C.extraCostumesForHandmade(two, TPL).length, 8);
  assert.deepEqual(C.extraCostumesForHandmade(null, TPL), []);
});

test('costumeTierOf v1 price bands and defineLazyCostumes', () => {
  assert.equal(C.costumeTierOf({ id: 'base' }), 'base');
  assert.equal(C.costumeTierOf({ id: 'x', price: { crystals: 200 } }), 'gelismis');
  assert.equal(C.costumeTierOf({ id: 'x', price: { crystals: 400 } }), 'efsanevi');
  assert.equal(C.costumeTierOf({ id: 'x', price: { crystals: 600 } }), 'kozmik');
  assert.equal(C.costumeTierOf(null), 'base');
  const h = C.defineLazyCostumes(hero(9), TPL);
  const d = Object.getOwnPropertyDescriptor(h, 'costumes');
  assert.ok(d.get, 'lazy getter');
  const a = h.costumes; assert.equal(a.length, 10); assert.equal(h.costumes, a, 'cached');
});

test('turkish names: genitive and no undefined', () => {
  const names = [];
  for (let i = 1; i <= 50; i++) for (const c of C.makeCostumes(hero(i), TPL)) names.push(c.name);
  assert.ok(!names.some(n => /undefined|null|NaN/.test(n)));
  assert.ok(names.some(n => /Arda Yıldırım'ın |Kerem'in |Umut'un |Gül Ateş'in /.test(n)), 'genitive pattern used');
});

test('performance ≤ 0.2 ms per hero', () => {
  for (let i = 1; i <= 200; i++) C.makeCostumes(hero(i), TPL); // warmup
  const N = 2000, t0 = performance.now();
  for (let i = 1; i <= N; i++) C.makeCostumes(hero(i), TPL);
  const per = (performance.now() - t0) / N;
  assert.ok(per < 0.2, `per hero ${per.toFixed(4)} ms`);
  console.log('makeCostumes ms/hero', per.toFixed(4));
});
