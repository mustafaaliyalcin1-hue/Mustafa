// node --test test/modes.test.mjs — validates story / mode data (agent "modes").
import test from 'node:test';
import assert from 'node:assert/strict';
import * as D from '../src/data/story.js';
import { ROSTER } from '../src/data/roster.js';

const ENEMY_IDS = ['m_robot', 'm_golge', 'm_bocek', 'm_zaman', 'm_lav', 'm_kristal', 'm_nisanci', 'm_drone',
  'e_komutan', 'e_dev_robot', 'e_golge_sovalye', 'e_buyucu',
  'b_mekanik_ejder', 'b_golge_lordu', 'b_kristal_dev', 'b_zaman_bekcisi', 'b_bocek_kralice', 'b_lav_titan', 'b_hiclik_yildizi', 'b_robot_imparator'];
const ARENA_IDS = ['sehir', 'ussu', 'buzul', 'volkan', 'uzay', 'orman', 'zaman', 'hiclik', 'kule', 'arena'];
const HERO_IDS = new Set(ROSTER.map(r => r.id));
const COST = Object.fromEntries(ROSTER.map(r => [r.id, r.shardCost]));
const ITEM_IDS = new Set(['bio_cip', 'beceri_kitabi', 'kristal_toz', 'tier_cekirdek']);

function checkWaves(waves, where, maxLv = 85) {
  assert.ok(Array.isArray(waves) && waves.length > 0, `${where}: waves`);
  for (const w of waves) {
    for (const e of w.enemies) {
      assert.ok(ENEMY_IDS.includes(e.id), `${where}: bad enemy ${e.id}`);
      assert.ok(!e.id.startsWith('b_'), `${where}: boss in enemies list`);
      assert.ok(e.count >= 1 && e.count <= 8, `${where}: count ${e.count}`);
      assert.ok(e.level >= 1 && e.level <= maxLv, `${where}: level`);
    }
    if (w.boss) assert.ok(w.boss.id.startsWith('b_') && ENEMY_IDS.includes(w.boss.id), `${where}: bad boss ${w.boss.id}`);
    const units = w.enemies.reduce((a, e) => a + e.count, 0) + (w.boss ? 1 : 0);
    assert.ok(units >= 1 && units <= 22, `${where}: units per wave ${units}`);
  }
}
function checkRewards(rw, where) {
  for (const id of Object.keys(rw.items || {})) assert.ok(ITEM_IDS.has(id), `${where}: item ${id}`);
  for (const id of Object.keys(rw.shards || {})) assert.ok(HERO_IDS.has(id), `${where}: hero ${id}`);
}

test('6 chapters x 8 stages, ids & arenas', () => {
  assert.equal(D.CHAPTERS.length, 6);
  assert.equal(D.STAGES.length, 48);
  for (const ch of D.CHAPTERS) {
    assert.equal(ch.stages.length, 8);
    assert.ok(ARENA_IDS.includes(ch.arena));
    assert.ok(ch.intro.length >= 3 && ch.intro.length <= 6, `ch${ch.id} intro length`);
    ch.stages.forEach((s, i) => {
      assert.equal(s.id, `${ch.id}-${i + 1}`);
      assert.ok(ARENA_IDS.includes(s.arena), `${s.id} arena ${s.arena}`);
      assert.ok(s.name && typeof s.name === 'string');
      assert.equal(s.starText.length, 3);
    });
  }
});

test('waves use contract enemy ids; bosses at stage 4 and 8', () => {
  for (const s of D.STAGES) {
    checkWaves(s.waves, s.id);
    const hasBoss = s.waves.some(w => w.boss);
    assert.equal(hasBoss, s.idx === 4 || s.idx === 8, `${s.id} boss placement`);
    assert.equal(!!s.boss, s.idx === 4 || s.idx === 8);
    assert.equal(s.energy, s.boss ? 8 : 6);
  }
});

test('enemy level progression', () => {
  let prev = 0;
  for (const s of D.STAGES) { assert.ok(s.level >= prev, `${s.id} level not decreasing`); prev = s.level; }
  assert.equal(D.STAGE['1-1'].level, 1);
  assert.ok(D.STAGE['1-8'].level <= 8);
  assert.ok(D.STAGE['6-1'].level >= 60 && D.STAGE['6-8'].level >= 70 && D.STAGE['6-8'].level <= 75);
});

test('rewards: first clear crystals, drops with valid ids', () => {
  for (const s of D.STAGES) {
    assert.ok(s.firstClear.crystals > 0);
    assert.ok(s.drops.gold > 0 && s.drops.items.bio_cip > 0);
    checkRewards({ items: s.drops.items, shards: { [s.drops.shard.hero]: 1 } }, s.id);
    assert.ok(s.drops.shard.chance > 0 && s.drops.shard.chance <= 1);
  }
});

test('premium heroes (>=85) only from late chapters / bosses', () => {
  for (const s of D.STAGES) {
    const hId = s.drops.shard.hero;
    if (COST[hId] >= 85) assert.ok(s.ch >= 5 || s.boss, `${s.id} gives premium ${hId}`);
  }
});

test('every roster hero is farmable somewhere', () => {
  const src = D.farmSources();
  for (const r of ROSTER) assert.ok(src[r.id]?.length, `${r.id} not farmable`);
  // and every hero with cost < 85 drops from at least one story stage
  const storyHeroes = new Set(D.STAGES.map(s => s.drops.shard.hero));
  for (const r of ROSTER) if (r.shardCost < 85) assert.ok(storyHeroes.has(r.id), `${r.id} missing from story`);
});

test('dialogue speakers are roster heroes or narrator', () => {
  for (const ch of D.CHAPTERS) {
    const all = [...ch.intro, ...ch.outro, ...ch.stages.flatMap(s => s.dialogue || [])];
    for (const l of all) { assert.ok(l.s === D.NARRATOR || HERO_IDS.has(l.s), `bad speaker ${l.s}`); assert.ok(l.t.length > 5); }
    assert.ok(ch.stages[3].dialogue && ch.stages[7].dialogue, `ch${ch.id} boss dialogue`);
  }
});

test('world bosses: 7 weekdays, valid ids, tiers monotonic', () => {
  assert.equal(D.WORLD_BOSSES.length, 7);
  assert.deepEqual(D.WORLD_BOSSES.map(b => b.day).sort(), [0, 1, 2, 3, 4, 5, 6]);
  for (const b of D.WORLD_BOSSES) { assert.ok(ENEMY_IDS.includes(b.boss) && b.boss.startsWith('b_')); assert.ok(ARENA_IDS.includes(b.arena)); assert.ok(HERO_IDS.has(b.hero)); }
  const t = D.worldBossTiers(30, 'aeon');
  for (let i = 1; i < t.length; i++) assert.ok(t[i].dmg > t[i - 1].dmg);
  t.forEach((x, i) => checkRewards(x.rewards, 'tier' + i));
  assert.equal(D.worldBossTierFor(t, 0).tier, 0);
  assert.equal(D.worldBossTierFor(t, 1e12).tier, t.length - 1);
  assert.equal(D.worldBossLevel({}), 5);
});

test('tower floors', () => {
  for (let f = 1; f <= 120; f++) {
    const x = D.towerFloor(f);
    checkWaves(x.waves, 'kule ' + f, 1000);
    assert.equal(x.level, Math.max(1, Math.round(f * 1.2)));
    assert.equal(!!x.milestone, f % 5 === 0);
    assert.equal(!!x.boss, f % 10 === 0);
    const n = x.waves.length; assert.ok(n >= 1 && n <= 3);
    if (x.milestone) checkRewards(x.milestone, 'kule ms ' + f);
  }
});

test('arena rivals & leagues', () => {
  const rv = D.genRivals(123, { level: 20, stars: 2, rating: 1300 });
  assert.equal(rv.length, 3);
  for (const r of rv) { assert.equal(r.heroes.length, 3); assert.equal(new Set(r.heroes.map(x => x.heroId)).size, 3); r.heroes.forEach(x => assert.ok(HERO_IDS.has(x.heroId))); assert.ok(/\S+ \S+/.test(r.name)); }
  assert.deepEqual(D.genRivals(123, { level: 20 }).map(r => r.name), D.genRivals(123, { level: 20 }).map(r => r.name));
  assert.equal(D.leagueOf(1000).name, 'Bronz');
  assert.equal(D.leagueOf(1250).name, 'Gümüş');
  assert.equal(D.leagueOf(1600).name, 'Altın');
  assert.equal(D.leagueOf(1900).name, 'Platin');
  assert.equal(D.leagueOf(2500).name, 'Efsane');
});

test('multiverse rifts', () => {
  assert.equal(D.RIFTS.length, 8);
  for (const r of D.RIFTS) {
    assert.ok(ARENA_IDS.includes(r.arena), r.id);
    assert.ok(D.STAGE[r.req], `${r.id} req`);
    assert.ok(HERO_IDS.has(r.hero));
    checkWaves(r.waves(r.level), 'rift ' + r.id);
    checkRewards(D.riftRewards(r), r.id); checkRewards(D.riftFirstClear(r), r.id);
  }
  assert.ok(D.RIFTS.filter(r => COST[r.hero] >= 85).length >= 5, 'mostly premium rewards');
});

test('daily ops', () => {
  assert.equal(D.DAILY_OPS.length, 4);
  for (let d = 0; d < 7; d++) assert.ok(D.DAILY_OPS.filter(o => o.days.includes(d)).length >= 2, `day ${d}`);
  for (const op of D.DAILY_OPS) for (let i = 0; i < 3; i++) { const c = D.dailyOpConfig(op, i); checkWaves(c.waves, op.id + i); assert.ok(ARENA_IDS.includes(c.arena)); checkRewards(op.reward(c.mult, 'okcu'), op.id); }
  const p = D.dailyShardPicks('2026-12-27');
  assert.equal(p.length, 4); assert.equal(new Set(p).size, 4); p.forEach(id => assert.ok(COST[id] < 85));
  assert.deepEqual(p, D.dailyShardPicks('2026-12-27'));
});

test('computeStars', () => {
  const s = D.STAGE['1-1'];
  assert.equal(D.computeStars(s, { win: false }), 0);
  assert.equal(D.computeStars(s, { win: true, time: 10, heroHpLeft: [1, 0.5, 0.2] }), 3);
  assert.equal(D.computeStars(s, { win: true, time: 9999, heroHpLeft: [1, 0, 0.2] }), 1);
});
