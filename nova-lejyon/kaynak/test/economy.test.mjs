// node --test test/economy.test.mjs
// heroes_a/b/c.js are written by other agents in parallel, so they're stubbed with a loader hook and a
// fake HERO table is injected via __setHeroTable.
import { register } from 'node:module';
import test from 'node:test';
import assert from 'node:assert/strict';

register('data:text/javascript,' + encodeURIComponent(`
export async function resolve(spec, ctx, next) {
  if (/heroes_[abc]\\.js$/.test(spec)) return { url: 'data:text/javascript,export const HEROES=[]', shortCircuit: true };
  return next(spec, ctx);
}`));

const P = await import('../src/meta/progression.js');
const { emit } = await import('../src/core/events.js');
const { getS } = await import('../src/core/save.js');
const { ROSTER } = await import('../src/data/roster.js');

const rarity = (c) => c >= 85 ? 5 : c >= 60 ? 4 : c >= 45 ? 3 : 2;
const FAKE = Object.fromEntries(ROSTER.map(r => [r.id, {
  id: r.id, name: r.name, faction: r.faction, shardCost: r.shardCost, rarity: rarity(r.shardCost),
  base: { hp: 1200, atk: 120, def: 60, crit: 10, spd: 6 },
  passive: { name: 'P', desc: '', stat: { atk: 0.05 } },
  costumes: [{ id: 'base', name: 'Klasik', price: { crystals: 0 }, bonus: {} },
             { id: 'c2', name: 'Gece Zırhı', price: { crystals: 200 }, bonus: { atk: 0.05, hp: 0.05 } }],
}]));
P.__setHeroTable(FAKE);

test('newGame starters', () => {
  P.newGame();
  const S = getS();
  assert.equal(S.gold, 5000); assert.equal(S.crystals, 300);
  assert.deepEqual(S.team, ['vektor', 'buzkiran', 'sancak']);
  assert.deepEqual(P.unlockedHeroes().sort(), ['buzkiran', 'sancak', 'vektor']);
  assert.equal(P.lockedHeroes().length, ROSTER.length - 3);
  assert.equal(S.heroes.vektor.stars, 2);
  const st = P.heroStats('vektor');
  assert.ok(st.power > 0 && st.atk > 120, JSON.stringify(st));     // gear + passive
  assert.ok(P.teamPower() > 0);
  // locked hero falls back gracefully
  const z = P.heroStats('zerath'); assert.ok(z.hp > 0 && z.level === 1);
  const at = P.heroStatsAt('zerath', 40, 4, 2); assert.ok(at.atk > z.atk);
});

test('unlock flow via grant', () => {
  P.newGame();
  assert.equal(P.shardsNeeded('okcu'), 35);
  assert.equal(P.canUnlock('okcu'), false);
  assert.equal(P.unlock('okcu'), false);
  P.grant({ shards: { okcu: 30 } });
  assert.equal(getS().heroes.okcu.unlocked, false);   // never auto-unlocks
  assert.ok(P.canUnlock('okcu'));
  assert.ok(P.unlock('okcu'));
  assert.equal(getS().heroes.okcu.shards, 12 + 30 - 35);
  assert.equal(P.shardsNeeded('okcu'), 20);           // now star-up cost
});

test('level / xp / star / tier / skill', () => {
  P.newGame();
  const p0 = P.power('buzkiran');
  assert.ok(P.levelUp('buzkiran', 5));
  assert.equal(getS().heroes.buzkiran.level, 6);
  assert.ok(P.power('buzkiran') > p0);
  // xp
  getS().team = ['buzkiran'];
  const r = P.grant({ xp: 10000 });
  assert.ok(r.levelUps.buzkiran > 0);
  // cap at 60
  getS().gold = 1e9; getS().inventory.items.bio_cip = 1e6;
  P.levelUp('buzkiran', 100);
  assert.equal(getS().heroes.buzkiran.level, 60);
  assert.equal(P.levelUp('buzkiran'), false); assert.match(P.lastError(), /Tier/);
  // tier needs cores
  assert.equal(P.tierUp('buzkiran'), false);
  P.grant({ items: { tier_cekirdek: 100, kristal_toz: 200 } });
  const pt = P.power('buzkiran');
  assert.ok(P.tierUp('buzkiran')); assert.equal(P.maxLevel('buzkiran'), 70);
  assert.ok(P.power('buzkiran') > pt);
  P.levelUp('buzkiran', 100); assert.equal(getS().heroes.buzkiran.level, 70);
  assert.ok(P.tierUp('buzkiran')); P.levelUp('buzkiran', 100); assert.ok(P.tierUp('buzkiran'));
  assert.equal(getS().heroes.buzkiran.tier, 4); assert.equal(P.tierUpCost('buzkiran'), null);
  // stars
  assert.equal(P.starUp('buzkiran'), false);
  P.addShards('buzkiran', 1000);
  for (let i = 0; i < 10; i++) P.starUp('buzkiran');
  assert.equal(getS().heroes.buzkiran.stars, 6);
  assert.equal(getS().heroes.buzkiran.shards, 1000 - (20 + 40 + 80 + 120 + 200));
  // skills
  P.grant({ items: { beceri_kitabi: 500 } });
  for (let i = 0; i < 20; i++) P.skillUp('buzkiran', 3);
  assert.equal(getS().heroes.buzkiran.skills[3], 10);
  assert.ok(P.heroStats('buzkiran').skillMult[3] > 1.8);
  // low-level skill cap
  P.newGame();
  assert.ok(P.skillUp('vektor', 0)); assert.equal(P.skillUp('vektor', 0), false);   // cap 2 at level 1
});

test('gear equip / upgrade / salvage', () => {
  P.newGame();
  const r = P.grant({ gear: ['r3', 'w2'] });
  assert.equal(r.gearUids.length, 2);
  const ring = r.gearUids[0];
  const a0 = P.heroStats('sancak');
  assert.ok(P.equip('sancak', 'ring', ring));
  assert.ok(P.heroStats('sancak').crit > a0.crit);
  assert.equal(P.equip('sancak', 'weapon', ring), false);    // wrong slot
  // move to another hero
  assert.ok(P.equip('buzkiran', 'ring', ring));
  assert.equal(P.gearOf('sancak').ring, null); assert.equal(P.gearOf('buzkiran').ring.uid, ring);
  const s0 = P.gearStats(ring).crit;
  getS().gold = 1e7; P.grant({ items: { kristal_toz: 1000 } });
  for (let i = 0; i < 12; i++) P.upgradeGear(ring);
  assert.equal(P.gearByUid(ring).lvl, 10);
  assert.ok(P.gearStats(ring).crit > s0 * 2);
  assert.ok(P.unequip('buzkiran', 'ring'));
  const sv = P.salvageGear(ring); assert.ok(sv.items.kristal_toz > 0);
  assert.equal(P.gearByUid(ring), null);
  assert.ok(P.GEAR_DEFS[P.rollGear(0.5)]);
});

test('costumes', () => {
  P.newGame();
  const p0 = P.power('vektor');
  assert.equal(P.setCostume('vektor', 'c2'), false);
  assert.ok(P.buyCostume('vektor', 'c2'));
  assert.equal(getS().crystals, 100);
  assert.equal(P.buyCostume('vektor', 'c2'), false);
  assert.ok(P.setCostume('vektor', 'c2'));
  assert.ok(P.power('vektor') > p0);
  assert.equal(P.buyCostume('zerath', 'c2'), false);   // locked
});

test('energy regen & use', () => {
  P.newGame();
  const S = getS();
  assert.ok(P.useEnergy(110)); assert.equal(P.energyNow(), 10);
  S.energyAt = Date.now() - 9.5 * 60 * 1000;
  assert.equal(P.energyNow(), 13);
  assert.ok(P.energyNextIn() > 0 && P.energyNextIn() <= 3 * 60 * 1000);
  assert.equal(P.useEnergy(50), false);
  S.energyAt = Date.now() - 1e9; assert.equal(P.energyNow(), 120);
  P.grant({ items: { enerji_icecegi: 1 } }); P.useItem('enerji_icecegi'); assert.equal(P.energyNow(), 180);
});

test('daily rollover, login, missions via events', () => {
  P.newGame();
  const S = getS();
  assert.ok(P.checkDaily()); assert.equal(P.checkDaily(), false);
  assert.equal(P.missionState('m_giris').done, true);
  const lt = P.loginRewardToday(); assert.equal(lt.day, 1); assert.equal(lt.claimed, false);
  const g0 = S.gold; assert.ok(P.claimLogin()); assert.equal(S.gold, g0 + 3000);
  assert.equal(P.claimLogin(), null);
  assert.equal(P.LOGIN_REWARDS.length, 7);
  assert.ok(Object.keys(P.LOGIN_REWARDS[6].rewards.shards).length === 1);
  // simulate 6 more days
  for (let d = 0; d < 6; d++) { S.daily.day = 'old'; S.worldBoss.tries = 3; P.checkDaily(); assert.equal(S.worldBoss.tries, 0); assert.ok(P.claimLogin()); }
  assert.equal(S.daily.streak, 7);
  S.daily.day = 'old'; P.checkDaily(); assert.equal(P.loginRewardToday().day, 1);
  // missions
  emit('battleStart', { mode: 'story' });
  emit('battleEnd', { win: true, stars: 3 });
  emit('battleStart', { mode: 'arena' }); emit('battleEnd', { win: true });
  emit('battleStart', { mode: 'worldboss' }); emit('battleEnd', { win: false });
  emit('battleStart', { mode: 'tower' }); emit('battleEnd', { win: true });
  for (let i = 0; i < 50; i++) emit('kill', { enemyId: 'x' });
  for (let i = 0; i < 10; i++) emit('heroUsedSkill', { heroId: 'vektor' });
  assert.equal(P.missionState('m_zafer').done, true);
  assert.equal(P.missionState('m_dusman').done, true);
  assert.equal(P.missionState('m_yetenek').done, true);
  assert.equal(P.missionState('m_arena').done, true);
  assert.equal(P.missionState('m_boss').done, true);
  assert.equal(P.missionState('m_kule').done, true);
  assert.equal(P.missionState('m_hikaye').p, 1);
  emit('missionProgress', { event: 'story', n: 1 });
  assert.equal(P.missionState('m_hikaye').done, true);
  assert.equal(P.missionState('m_seviye').done, false);
  P.levelUp('vektor'); assert.equal(P.missionState('m_seviye').done, true);
  assert.equal(P.claimMission('m_hepsi'), null);
  for (const m of P.MISSIONS) if (!m.bonus) assert.ok(P.claimMission(m.id), m.id);
  assert.ok(P.claimMission('m_hepsi'));
  assert.equal(P.claimMission('m_hepsi'), null);
  assert.equal(S.stats.kills, 50);
  // next day resets
  S.daily.day = 'old'; P.checkDaily(); assert.equal(P.missionState('m_zafer').p, 0);
});

test('chests & shard drops', () => {
  P.newGame();
  const d = P.randomShardDrop('rare', 1);
  const [id] = Object.keys(d); assert.ok(FAKE[id].rarity >= 4);
  const d2 = P.randomShardDrop(['okcu'], 0, { amount: 7 }); assert.deepEqual(d2, { okcu: 7 });
  P.grant({ items: { sandik_kahraman: 1, sandik_kozmik: 1, sandik_ekipman: 1 } });
  const n0 = P.itemCount('sandik_kahraman');
  const r = P.openChest('sandik_kahraman'); assert.ok(r.gold > 0 && Object.keys(r.shards).length === 1);
  assert.equal(P.itemCount('sandik_kahraman'), n0 - 1);
  assert.ok(P.openChest('sandik_kozmik').crystals > 0);
  assert.equal(P.openChest('sandik_ekipman').gearUids.length, 1);
  assert.equal(P.openChest('sandik_ekipman'), null);
  assert.ok(P.describeRewards({ gold: 5, shards: { okcu: 2 }, items: { bio_cip: 1 }, gear: ['w1'] }).length === 4);
  assert.ok(P.spend({ gold: 100 })); assert.equal(P.spend({ crystals: 1e9 }), false); assert.match(P.lastError(), /Eksik/);
});
