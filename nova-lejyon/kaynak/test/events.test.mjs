// node --test test/events.test.mjs — weekly events (agent "events").
import test from 'node:test';
import assert from 'node:assert/strict';
import * as EV from '../src/meta/events.js';
import * as En from '../src/models/enemies.js';
import * as HD from '../src/data/heroes.js';
import * as P from '../src/meta/progression.js';
import { getS, reset } from '../src/core/save.js';

const ALL = En.ALL_ENEMIES || En.ENEMIES;
const ARENAS = new Set(['sehir', 'ussu', 'buzul', 'volkan', 'uzay', 'orman', 'zaman', 'hiclik', 'kule', 'arena', 'gemi', 'lab', 'harabe', 'gezegen', 'tapinak']);
const T0 = new Date(2026, 11, 28, 12, 0, 0).getTime(); // Monday 2026-12-28 (ISO 2026-W53)

function fresh() { reset(); P.newGame?.(); EV.__setNow(() => T0); }

test('8 events × 8 missions, valid configs', () => {
  assert.deepEqual(EV.EVENT_IDS, ['ev1', 'ev2', 'ev3', 'ev4', 'ev5', 'ev6', 'ev7', 'ev8']);
  const names = new Set();
  for (const ev of EV.EVENT_LIST) {
    assert.ok(ev.name && ev.desc && ev.theme && ev.colors.a, ev.id);
    assert.equal(ev.missions.length, 8);
    for (const m of ev.missions) {
      assert.ok(!names.has(m.name), 'dup name ' + m.name); names.add(m.name);
      assert.ok(m.desc.length > 20 && m.tags.length >= 1, m.id);
      assert.ok(ARENAS.has(m.arena), m.id + ' arena ' + m.arena);
      const cfg = EV.missionConfig(m.id, 20);
      assert.equal(cfg.enemyLevel, 20);
      for (const w of [...cfg.waves, ...(m.stormWaves || [])]) {
        let units = 0;
        for (const e of w.enemies) { assert.ok(ALL[e.id], `${m.id}: enemy ${e.id}`); assert.ok(!ALL[e.id].kind || ALL[e.id].kind !== 'boss', `${m.id}: boss in enemies`); assert.ok(e.count >= 1 && e.count <= 8); units += e.count; }
        if (w.boss) { assert.ok(ALL[w.boss.id], `${m.id}: boss ${w.boss.id}`); assert.equal(ALL[w.boss.id].kind, 'boss'); units++; }
        assert.ok(units <= 22);
      }
    }
    const keys = ev.missions.map(m => m.key);
    assert.ok(keys.includes('sinif') && keys.includes('ucan') && keys.includes('boss_akini') && keys.includes('firtina'));
    const cls = ev.missions.find(m => m.key === 'sinif');
    assert.ok(cls.requires.cls && cls.tags[0].startsWith('Sadece '), cls.tags[0]);
    const fly = ev.missions.find(m => m.key === 'ucan');
    assert.ok(fly.waves[0].enemies.every(e => ALL[e.id].fly), 'first flyer wave all fly');
    const rush = ev.missions.find(m => m.key === 'boss_akini');
    assert.ok(rush.waves.filter(w => w.boss).length >= 3 && rush.waves.some(w => w.boss.id.startsWith('b2_')));
  }
  assert.ok(EV.EVENT_LIST.some(e => e.missions[1].tags[0] === 'Sadece Hız Uzmanı'));
});

test('rotation by ISO week + countdown', () => {
  const seen = new Set();
  for (let i = 0; i < 8; i++) seen.add(EV.currentEvent(T0 + i * 7 * 864e5).id);
  assert.equal(seen.size, 8);
  assert.equal(EV.weekInfo(T0).key, '2026-W53');
  assert.equal(EV.weekInfo(new Date(2027, 0, 4, 9).getTime()).key, '2027-W01');
  const left = EV.eventTimeLeft(T0);
  assert.ok(left > 6 * 864e5 && left <= 7 * 864e5, String(left));
  assert.match(EV.formatTimeLeft(left), /^6g \d\d:\d\d:\d\d$/);
});

test('settle: stars, points, tokens, first-clear bonus, lock chain', () => {
  fresh();
  const ev = EV.currentEvent();
  const [m1, m2, m3] = ev.missions;
  assert.equal(EV.missionLock(m1.id), '');
  assert.match(EV.missionLock(m3.id), /Önce/);
  const tk0 = EV.tokens();
  const r = EV.settleEventMission(m1.id, { win: true, stars: 3, heroHpLeft: [1, 1, 1], kills: 10 }, () => 0.99);
  assert.ok(r.first && r.points > 0 && r.tokens > 0);
  assert.equal(EV.tokens(), tk0 + r.tokens);
  assert.ok(r.rewards.crystals > 0);
  assert.equal(EV.missionStars(m1.id), 3);
  assert.equal(EV.myScore(), r.points);
  // class mission does not block the chain
  assert.equal(EV.missionLock(m3.id), '');
  assert.ok(m2.requires);
  const r2 = EV.settleEventMission(m1.id, { win: true, stars: 1, heroHpLeft: [0.2] }, () => 0.99);
  assert.ok(!r2.first && r2.tokens < r.tokens);
  assert.equal(EV.myScore(), r.points, 'best points kept');
  const loss = EV.settleEventMission(m1.id, { win: false, kills: 3 });
  assert.equal(loss.points, 0);
});

test('daily event login bonus once per day', () => {
  fresh();
  const b = EV.dailyBonus();
  assert.ok(b.available && b.day === 1);
  const tk = EV.tokens();
  assert.ok(EV.claimDailyBonus());
  assert.ok(EV.tokens() > tk);
  assert.equal(EV.claimDailyBonus(), null);
  EV.__setNow(() => T0 + 864e5);
  assert.equal(EV.dailyBonus().day, 2);
  assert.ok(EV.claimDailyBonus());
});

test('shop: event costumes match unlock.event, stock limits, buying', () => {
  fresh();
  const ev = EV.currentEvent();
  const list = EV.eventShop();
  const cos = list.filter(e => e.kind === 'costume');
  assert.ok(cos.length >= 4, 'costumes ' + cos.length);
  for (const c of cos) {
    const def = HD.HERO[c.heroId].costumes.find(x => x.id === c.costumeId);
    assert.equal(def.tier, 'etkinlik'); assert.equal(def.unlock.event, ev.id);
  }
  assert.ok(list.some(e => e.kind === 'shards') && list.some(e => e.id === 'i:' + EV.TICKET_ID));
  const c = cos[0];
  assert.equal(EV.buyEventItem(c.id).ok, false);
  EV.addTokens(5000);
  const r = EV.buyEventItem(c.id);
  assert.ok(r.ok, r.reason);
  assert.ok(getS().heroes[c.heroId].costumes.includes(c.costumeId));
  assert.equal(EV.buyEventItem(c.id).ok, false, 'costume once');
  const t = EV.eventShop().find(e => e.id === 'i:' + EV.TICKET_ID);
  const tick0 = EV.ticketCount();
  for (let i = 0; i < t.stock; i++) assert.ok(EV.buyEventItem(t.id).ok);
  assert.equal(EV.buyEventItem(t.id).ok, false, 'stock limit');
  assert.equal(EV.ticketCount(), tick0 + t.stock);
});

test('leaderboard grows through the week; rollover gives rank reward', () => {
  fresh();
  const a = EV.leaderboard(T0).filter(r => !r.me).reduce((s, r) => s + r.score, 0);
  const b = EV.leaderboard(T0 + 3 * 864e5).filter(r => !r.me).reduce((s, r) => s + r.score, 0);
  assert.ok(b > a);
  assert.equal(EV.leaderboard().length, 21);
  const m = EV.currentEvent().missions[0];
  EV.settleEventMission(m.id, { win: true, stars: 3, heroHpLeft: [1] }, () => 0.99);
  EV.__setNow(() => T0 + 7 * 864e5 + 3600e3);
  const st = EV.eventState();
  assert.notEqual(st.week, '2026-W53');
  assert.ok(st.pendingRank && st.pendingRank.rank >= 1 && st.pendingRank.rank <= 21);
  assert.equal(EV.myScore(), 0);
  assert.ok(EV.claimRankReward());
  assert.equal(EV.claimRankReward(), null);
});

test('elemental storm strikes with rotating elements', async () => {
  const mk = (side, x) => ({ side, alive: true, pos: { x, y: 0, z: 0, clone() { return { x: this.x, y: 0, z: this.z }; } }, radius: 0.5 });
  const hero = mk('hero', 0), foe = mk('enemy', 0.5);
  const hits = [];
  const ctx = { time: 0, units: [hero, foe], player: hero, inRadius: () => [hero, foe], damage: (s, t, m, o) => { hits.push([t.side, o.element]); return 1; }, telegraph: () => Promise.resolve() };
  const st = EV.createStorm(ctx, { elements: ['water', 'lightning'], interval: 1, rng: () => 0.9 });
  for (let i = 0; i < 40; i++) { ctx.time += 0.1; st.update(); await null; }
  assert.ok(st.strikes >= 3, 'strikes ' + st.strikes);
  assert.ok(hits.some(h => h[1] === 'water') && hits.some(h => h[1] === 'lightning'));
  ctx.ended = true; st.update(); const n = st.strikes; ctx.time += 5; st.update();
  assert.equal(st.strikes, n);
  // storm mission config hands ctx through onWave and feeds the storm waves
  const fm = EV.currentEvent().missions.find(m => m.key === 'firtina');
  const cfg = EV.missionConfig(fm.id, 10);
  const w2 = cfg.onWave(2, { ...ctx, ended: true });
  assert.ok(w2 && w2.enemies.length);
  assert.equal(cfg.onWave(2 + fm.stormWaves.length, ctx), null);
});

test('playEventMission without DOM resolves null (no throw)', async () => {
  fresh();
  assert.equal(await EV.playEventMission(EV.currentEvent().missions[0].id), null);
  assert.equal(await EV.playEventMission('nope'), null);
  EV.__setNow(null);
});
