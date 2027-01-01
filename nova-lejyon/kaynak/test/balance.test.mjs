// balance tests (light): src/data/balance.js helpers agree with progression/engine, and tools/balance.mjs can build teams and
// run a real headless battle (one short fight) deterministically.
import { test } from 'node:test';
import assert from 'node:assert/strict';

const quiet = async (fn) => { const w = console.warn, e = console.error; console.warn = () => {}; console.error = () => {}; try { return await fn(); } finally { console.warn = w; console.error = e; } };

const Bal = await quiet(() => import('../src/data/balance.js'));
const P = await quiet(() => import('../src/meta/progression.js'));

test('recommendedPower delegates to progression and is monotonic', () => {
  for (const L of [1, 4, 10, 40, 62, 75, 80, 90, 110, 120]) {
    const v = Bal.recommendedPower(L);
    assert.ok(Number.isFinite(v) && v > 0, 'L' + L);
    if (typeof P.recommendedPower === 'function') assert.equal(v, P.recommendedPower(L, 3), 'same as progression L' + L);
  }
  let prev = 0;
  for (let L = 1; L <= 130; L += 3) { const v = Bal.recommendedPower(L); assert.ok(v >= prev, `monotonic at ${L}`); prev = v; }
  assert.ok(Bal.recommendedPower(1, 1) < Bal.recommendedPower(1, 3));
  assert.ok(Bal.recommendedPower('x') > 0 && Bal.recommendedPower(-5) > 0);
});

test('story engine recPower uses balance.recommendedPower', async () => {
  const Eng = await quiet(() => import('../src/story/engine.js'));
  await quiet(() => Eng.ready);
  for (const L of [1, 40, 75, 120]) assert.equal(Eng.recPower(L), Bal.recommendedPower(L));
});

test('scales, bands and difficultyFor', () => {
  assert.equal(Bal.enemyScale(1), 1);
  assert.ok(Math.abs(Bal.enemyScale(11) - 1.9) < 1e-9);
  assert.ok(Math.abs(Bal.heroScale(1, 1, 1) - 1) < 1e-9);
  assert.ok(Bal.heroScale(80, 6, 4) > Bal.heroScale(40, 4, 2));
  assert.equal(Bal.tierFor(2).id, 'kolay');
  assert.equal(Bal.tierFor(1).id, 'normal');
  assert.equal(Bal.tierFor(0.1).id, 'imkansiz');
  const d = Bal.difficultyFor({ stages: [{ enemyLevel: 30 }, { enemyLevel: 32 }] }, 9999);
  assert.equal(d.level, 32); assert.equal(d.stages, 2);
  assert.equal(d.recPower, Math.round(Bal.recommendedPower(32) * 1.05));
  assert.ok(d.ratio > 0 && typeof d.label === 'string' && d.label.length);
  const d2 = Bal.difficultyFor(10);
  assert.equal(d2.level, 10); assert.equal(d2.ratio, null);
  assert.equal(Bal.difficultyFor({ recPower: 1234, stages: [{ enemyLevel: 5 }] }).recPower, 1234);
  assert.ok(Object.isFrozen(Bal.ENEMY_SCALE) && Bal.ENEMY_SCALE.perLevel === 0.09);
});

test('tool: team setup + one real headless fight (starter vs 1-1)', async () => {
  const T = await quiet(() => import('../tools/balance.mjs'));
  T.setDt(1 / 20);
  const late = T.setupTeam(['vektor', 'buzkiran', 'sancak'], T.TEAMS.late.spec);
  const mid = T.setupTeam(['vektor', 'buzkiran', 'sancak'], T.TEAMS.mid.spec);
  T.warmup();
  const fresh = T.setupTeam(T.TEAMS.starter.ids, null);
  assert.ok(late.power > mid.power && mid.power > fresh.power, `${late.power} > ${mid.power} > ${fresh.power}`);
  assert.equal(T.classTeam('hiz').length, 3);
  const a = T.runMission('1-1', fresh.ids, 3);
  T.setupTeam(T.TEAMS.starter.ids, null);
  const b = T.runMission('1-1', fresh.ids, 3);
  assert.ok(a && a.win, 'starter team clears 1-1');
  assert.equal(a.time, b.time, 'seeded sims are reproducible');
});
