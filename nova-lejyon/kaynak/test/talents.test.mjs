// node --test test/talents.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
const T = await import('../src/meta/talents.js');
const H = await import('../src/data/heroes.js');
const CLS = ['kozmik', 'tanrisal', 'efsanevi', 'superguclu', 'teknolojik', 'buyucu', 'mutant', 'uzayli', 'boyutlar', 'savasci', 'destek', 'hiz'];
const STATS = new Set(['atk', 'hp', 'def', 'crit', 'spd']);

function samples() {
  const out = [];
  for (const c of CLS) {
    const list = H.heroesByClass(c).map(h => (typeof h === 'string' ? h : h.id));
    assert.ok(list.length > 0, `class ${c} has heroes`);
    const hand = list.filter(id => !/^g\d{4}$/.test(id)).slice(0, 2);
    const gen = list.filter(id => /^g\d{4}$/.test(id));
    out.push(...hand, ...gen.filter((_, i) => i % Math.max(1, Math.floor(gen.length / 6)) === 0).slice(0, 6));
  }
  return out;
}

test('trees for samples of all 12 classes are valid DAGs', () => {
  const ids = samples();
  const branchNames = new Map();
  for (const id of ids) {
    const t = T.talentTree(id);
    const def = H.heroDef(id);
    assert.equal(t.cls, def.cls, id);
    assert.equal(t.branches.length, 3);
    assert.equal(t.nodes.length, 18);
    branchNames.set(t.cls, t.branches.map(b => b.name).join('/'));
    const byId = new Map(t.nodes.map(n => [n.id, n]));
    assert.equal(byId.size, 18, 'unique node ids');
    assert.equal(new Set(t.nodes.map(n => n.name)).size, 18, `unique names ${id}`);
    const specials = [];
    for (const b of t.branches) {
      assert.match(b.color, /^#[0-9a-f]{6}$/i);
      const bn = t.nodes.filter(n => n.branch === b.id).sort((a, c) => a.tier - c.tier);
      assert.deepEqual(bn.map(n => n.tier), [1, 2, 3, 4, 5, 6]);
    }
    for (const n of t.nodes) {
      assert.ok(n.cost >= 1 && n.cost <= 3);
      assert.ok(typeof n.name === 'string' && n.name.length > 2);
      assert.match(n.desc, /\d/, `desc has numbers: ${n.desc}`);
      for (const r of n.req) { const p = byId.get(r); assert.ok(p, `req exists ${r}`); assert.ok(p.tier < n.tier, 'req is earlier tier (acyclic)'); }
      const e = n.effect; const keys = Object.keys(e);
      assert.ok(keys.length >= 1);
      if (e.stat) for (const k in e.stat) { assert.ok(STATS.has(k)); assert.ok(e.stat[k] > 0); }
      if (e.skillMult) { assert.ok(e.skillMult.idx >= 0 && e.skillMult.idx <= 3); assert.ok(e.skillMult.mult > 1 && e.skillMult.mult < 1.5); }
      if (e.element) { assert.equal(e.element.id, t.element); assert.ok(e.element.power > 0); }
      if (e.trait) assert.ok(e.trait.boost > 0);
      if (e.special) { assert.ok(T.SPECIAL_IDS.includes(e.special)); assert.equal(n.tier, 6); specials.push(e.special); }
    }
    assert.equal(new Set(specials).size, 3, 'three distinct capstone specials');
    // every node learnable in some order: topological pass
    const done = new Set(); let guard = 0;
    while (done.size < 18 && guard++ < 50) for (const n of t.nodes) if (!done.has(n.id) && n.req.every(r => done.has(r))) done.add(n.id);
    assert.equal(done.size, 18);
  }
  assert.equal(new Set(branchNames.values()).size, 12, 'each class has its own branch themes');
});

test('deterministic and cached', () => {
  const a = JSON.stringify(T.talentTree('g0123'));
  assert.equal(T.talentTree('g0123'), T.talentTree('g0123'));
  T.__clearTalentCache();
  assert.equal(JSON.stringify(T.talentTree('g0123')), a);
  assert.notEqual(JSON.stringify(T.talentTree('g0124').nodes), JSON.stringify(T.talentTree('g0123').nodes));
});

test('applyTalents is pure and monotonic', () => {
  const base = { hp: 1500, atk: 130, def: 70, crit: 12, spd: 6.2, power: 4200, skillMult: [1.1, 1, 1, 1.2] };
  const frozen = JSON.stringify(base);
  for (const id of ['titanx', 'g0007', 'g1500', 'zerath', 'g2000']) {
    const t = T.talentTree(id);
    // learn in a valid order, one node at a time
    const order = t.nodes.slice().sort((a, b) => a.tier - b.tier).map(n => n.id);
    let learned = [], prev = T.applyTalents(id, base, learned);
    assert.deepEqual({ ...prev, elementPower: undefined, traitPower: undefined }, { ...base, elementPower: undefined, traitPower: undefined });
    for (const nid of order) {
      learned = [...learned, nid];
      const cur = T.applyTalents(id, base, learned);
      for (const k of ['hp', 'atk', 'def', 'crit', 'spd', 'power', 'elementPower', 'traitPower']) assert.ok(cur[k] >= prev[k], `${id} ${nid} ${k}`);
      cur.skillMult.forEach((m, i) => assert.ok(m >= prev.skillMult[i]));
      prev = cur;
    }
    assert.ok(prev.hp > base.hp && prev.power > base.power);
    assert.equal(JSON.stringify(base), frozen, 'input untouched');
    assert.equal(T.talentSpecials(id, learned).size, 3);
    // a node whose requirement is missing does nothing
    const top = t.nodes.find(n => n.tier === 6).id;
    assert.deepEqual(T.applyTalents(id, base, [top]), T.applyTalents(id, base, []));
    assert.equal(T.talentSpecials(id, [top]).size, 0);
  }
  // crit and spd caps
  const t = T.talentTree('vektor');
  const all = t.nodes.map(n => n.id);
  const s = T.applyTalents('vektor', { hp: 1, atk: 1, def: 1, crit: 74, spd: 11.99 }, all);
  assert.ok(s.crit <= 75 && s.spd <= 12);
});

test('talentPointsFor', () => {
  assert.equal(T.talentPointsFor(1, 0), 0);
  assert.equal(T.talentPointsFor(5, 0), 1);
  assert.equal(T.talentPointsFor(80, 10), 26);
  assert.equal(T.talentPointsFor(44, 3), 11);
  assert.ok(T.talentTree('g0001').totalCost > T.talentPointsFor(80, 10), 'cannot max every branch');
  assert.ok(T.TALENT_RESET_COST.gold > 0);
});

test('canLearn', () => {
  const t = T.talentTree('g0042');
  const b = t.branches[0].id;
  assert.equal(T.canLearn(t, [], `${b}_1`, 1).ok, true);
  assert.equal(T.canLearn(t, [], `${b}_1`, 0).ok, false);
  assert.match(T.canLearn(t, [], `${b}_1`, 0).reason, /puan/);
  assert.match(T.canLearn(t, [], `${b}_2`, 9).reason, /Önce/);
  assert.match(T.canLearn(t, [`${b}_1`], `${b}_1`, 9).reason, /zaten/);
  assert.equal(T.canLearn(t, new Set([`${b}_1`]), `${b}_2`, 1).ok, true);
  assert.equal(T.canLearn('g0042', [`${b}_1`, `${b}_2`], `${b}_3`, 1).ok, false, 'tier 3 costs 2');
  assert.equal(T.canLearn('g0042', [`${b}_1`, `${b}_2`], `${b}_3`, 2).ok, true);
  assert.equal(T.canLearn(t, [], 'yok_9', 9).ok, false);
  assert.equal(T.spentPoints(t, [`${b}_1`, `${b}_2`, `${b}_3`, 'junk']), 4);
  assert.deepEqual(T.validLearned(t, [`${b}_3`, `${b}_1`]), [`${b}_1`]);
});

test('unknown hero / def object fallback', () => {
  const t = T.talentTree('nope_hero');
  assert.equal(t.nodes.length, 18);
  const t2 = T.talentTree({ id: 'custom1', cls: 'hiz', role: 'nisanci', element: 'lightning', trait: 'golge_adim', skills: [] });
  assert.equal(t2.cls, 'hiz');
  assert.ok(t2.nodes.some(n => n.effect.element?.id === 'lightning'));
});
