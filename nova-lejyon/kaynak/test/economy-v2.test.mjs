// node --test test/economy-v2.test.mjs — progression v2 (CONTRACT_V2 §10) against the real 2033-hero registry.
import test from 'node:test';
import assert from 'node:assert/strict';

const P = await import('../src/meta/progression.js');
const E = await import('../src/data/economy.js');
const HR = await import('../src/data/heroes.js');
const { emit, on } = await import('../src/core/events.js');
const { getS } = await import('../src/core/save.js');

const rich = () => { const S = getS(); S.gold = 1e9; S.crystals = 1e6; };
const firstGen = (pred) => P.allHeroIds().find(id => HR.HERO[id].gen && pred(HR.HERO[id]));

test('2033 heroes, cached ids, rarity 1-6 tables', () => {
  P.newGame();
  const ids = P.allHeroIds();
  assert.equal(ids.length, 2033);
  assert.equal(P.allHeroIds(), ids, 'id list is cached');
  assert.deepEqual(P.unlockedHeroes(), ['sancak', 'buzkiran', 'vektor'].filter(id => P.isUnlocked(id)).sort((a, b) => ids.indexOf(a) - ids.indexOf(b)));
  assert.equal(P.unlockedCount(), 3);
  assert.equal(P.HERO_RARITY_NAMES[6], 'Kozmik');
  assert.equal(P.HERO_RARITY_NAMES[5], 'Mitik');
  const r6 = firstGen(h => h.rarity === 6);
  assert.equal(P.unlockStars(r6), 3);
  assert.equal(P.unlockStars(firstGen(h => h.rarity === 1)), 1);
  // no save entries are created for heroes just by reading stats
  const t = performance.now();
  for (const id of ids) assert.ok(P.power(id) > 0);
  assert.ok(performance.now() - t < 400, 'power() for all 2033 heroes is fast');
  assert.ok(Object.keys(getS().heroes).length < 10);
  assert.ok(Math.abs(Object.values(E.SUMMON_ODDS).reduce((a, b) => a + b, 0) - 1) < 1e-9);
});

test('summon: costs, tickets, 10-pull floor, pity 60, banners', () => {
  P.newGame();
  const S = getS();
  S.crystals = 0;
  assert.equal(P.summon(1, 'crystals'), null);
  assert.match(P.lastError(), /kristal/);
  assert.equal(P.summon(3, 'crystals'), null);
  assert.deepEqual(P.summonCost(10, 'crystals'), { crystals: 2700 });
  assert.deepEqual(P.summonCost(1, 'cagri_bileti'), { items: { cagri_bileti: 1 } });
  // tickets (5 at start)
  const t0 = P.currency('cagri_bileti');
  const one = P.summon(1, 'cagri_bileti');
  assert.equal(one.length, 1); assert.equal(P.currency('cagri_bileti'), t0 - 1);
  const x = one[0];
  assert.ok(HR.HERO[x.heroId] && x.rarity >= 1 && x.rarity <= 6 && typeof x.isNew === 'boolean');
  if (x.isNew) assert.ok(P.isUnlocked(x.heroId));
  // 10-pull: crystals, at least one Epik+
  S.crystals = 2700;
  const ten = P.summon(10, 'crystals', { rng: () => 0 });
  assert.equal(ten.length, 10); assert.equal(S.crystals, 0);
  assert.ok(ten.some(r => r.rarity >= 3), 'a 10-pull has an Epik or better');
  // pity: an rng that always rolls the lowest rarity still gives rarity ≥5 within 60 pulls
  P.newGame(); getS().crystals = 1e6;
  let got = -1;
  for (let i = 1; i <= 60; i++) { const r = P.summon(1, 'crystals', { rng: () => 0 })[0]; if (r.rarity >= 5) { got = i; break; } }
  assert.equal(got, 60);
  assert.equal(P.pityInfo().count, 0);
  // duplicates give shards (rng 0 always picks the same rarity-1 hero)
  const dup = P.summon(1, 'crystals', { rng: () => 0 })[0];
  assert.equal(dup.isNew, false); assert.equal(dup.shards, E.SUMMON_DUP_SHARDS[dup.rarity]);
  // class banner only gives that class
  for (const r of P.summon(10, 'crystals', { banner: 'sinif_teknolojik' })) assert.equal(HR.HERO[r.heroId].cls, 'teknolojik');
  // weekly featured + odds table + banner list
  const feat = P.weeklyFeatured();
  assert.equal(feat.length, 3); assert.ok(feat.every(id => HR.HERO[id].rarity >= 5));
  assert.deepEqual(P.weeklyFeatured(), feat);
  const odds = P.summonOdds('standart');
  assert.equal(odds.length, 6); assert.ok(odds.every(o => o.count > 0 && o.name));
  assert.equal(P.summonBanners().length, 14);
  assert.ok(P.summonHistory().length > 0);
});

test('talents: points from level + mastery, learn, bonus, reset', () => {
  P.newGame(); rich();
  const id = 'vektor';
  assert.equal(P.talentPoints(id), 0);
  const nodes = P.talentNodes(id);
  assert.equal(nodes.length, 18);
  assert.equal(P.learnTalent(id, nodes[0].id), false);
  assert.match(P.lastError(), /puan/);
  getS().heroes[id].level = 50;                   // 10 points
  assert.equal(P.talentPoints(id), 10);
  const p0 = P.heroStats(id).power;
  let learned = 0;
  for (let k = 0; k < 30; k++) { const n = P.talentNodes(id).find(n => P.canLearnTalent(id, n.id).ok); if (!n) break; assert.ok(P.learnTalent(id, n.id), P.lastError()); learned++; }
  assert.ok(learned >= 4);
  assert.ok(P.talentPoints(id) < 10);
  const st = P.heroStats(id);
  assert.ok(st.power > p0, 'talents raise power');
  assert.equal(st.talents, learned);
  const tb = P.talentBonus(id);
  assert.ok(tb.power > 0 && tb.learned === learned);
  assert.ok(Array.isArray(tb.specials));
  // tier gating: the last tier of a branch is not learnable before its prerequisites
  const top = nodes.filter(n => n.tier === Math.max(...nodes.map(x => x.tier)));
  assert.ok(top.some(n => !P.canLearnTalent(id, n.id).ok));
  const info = P.talentInfo(id);
  assert.equal(info.learned.length, learned); assert.ok(info.resetCost.gold > 0);
  const g0 = getS().gold;
  assert.ok(P.resetTalents(id));
  assert.ok(getS().gold < g0);
  assert.equal(P.talentPoints(id), 10);
  assert.equal(P.resetTalents(id), false);
});

test('mastery from battles: levels, rewards, gizli costume, titles, stat bonus', () => {
  P.newGame();
  const id = 'sancak';
  assert.deepEqual(P.mastery(id).lv, 0);
  const ups = [];
  const off = on('masteryUp', (d) => ups.push(d));
  const before = P.heroStats(id);
  emit('battleStart', { mode: 'story', team: [id] });
  emit('battleEnd', { win: true, stars: 3, mode: 'story', team: [id] });
  assert.equal(P.mastery(id).xp, E.MASTERY_GAIN.win + 3 * E.MASTERY_GAIN.perStar);
  assert.equal(P.mastery(id).lv, 1);
  assert.equal(ups.length, 1);
  // quits give nothing
  emit('battleEnd', { win: false, quit: true, team: [id] });
  assert.equal(P.mastery(id).xp, 105);
  for (let i = 0; i < 60; i++) emit('battleEnd', { win: true, stars: 3, mode: 'story', team: [id] });
  off();
  const m = P.mastery(id);
  assert.equal(m.lv, 10); assert.equal(m.next, null);
  assert.equal(ups.length, 10);
  const gz = P.costumeByTier(id, 'gizli');
  if (gz?.unlock?.mastery) assert.ok(P.ownsCostume(id, gz.id), 'gizli costume unlocked at mastery 10');
  assert.ok(P.ownedTitles().some(t => /Ustası$/.test(t)));
  assert.ok(P.setTitle(P.ownedTitles()[0])); assert.equal(P.setTitle('yok'), false);
  const after = P.heroStats(id, { level: before.level });
  assert.ok(after.atk > before.atk && after.mastery === 10);
  assert.equal(P.masteryTrack(id).length, 10);
  assert.ok(P.masteryTrack(id).every(x => x.reached));
  assert.equal(P.addMasteryXp(id, 1000), 0);
  assert.equal(P.addMasteryXp('g0005', 100), 0, 'locked heroes get no mastery');
});

test('costume unlock paths: crystals only when sold; event/mastery/quest/achievement', () => {
  P.newGame();
  const id = 'vektor';
  const cs = P.costumesOf(id);
  const sold = cs.find(c => c.id !== 'base' && (c.unlock?.crystals > 0 || c.buyable));
  const ev = cs.find(c => c.unlock?.event);
  const gz = cs.find(c => c.unlock?.mastery != null);
  assert.ok(sold && ev && gz);
  assert.equal(ev.price?.crystals || 0, 0);
  getS().crystals = 0;
  let st = P.costumeUnlockState(id, sold.id);
  assert.equal(st.path, 'crystals'); assert.equal(st.can, false); assert.ok(st.cost.crystals > 0);
  getS().crystals = 5000;
  st = P.costumeUnlockState(id, sold.id);
  assert.equal(st.can, true);
  assert.ok(P.buyCostume(id, sold.id)); assert.equal(getS().crystals, 5000 - st.cost.crystals);
  assert.equal(P.costumeUnlockState(id, sold.id).owned, true);
  // etkinlik: price 0 is NOT a free sale
  assert.equal(P.buyCostume(id, ev.id), false);
  assert.equal(P.unlockCostume(id, ev.id), false);
  assert.equal(P.ownsCostume(id, ev.id), false);
  st = P.costumeUnlockState(id, ev.id);
  assert.equal(st.path, 'event'); assert.equal(st.can, false); assert.ok(st.reason.length > 10);
  P.grant({ etkinlik_jetonu: E.EVENT_COSTUME_TOKENS });
  assert.ok(P.unlockCostume(id, ev.id, { eventId: ev.unlock.event }));
  assert.equal(P.currency('etkinlik_jetonu'), 0);
  // mastery path
  assert.equal(P.costumeUnlockState(id, gz.id).can, false);
  assert.equal(P.buyCostume(id, gz.id), false);
  getS().heroes[id].mastery = { xp: E.MASTERY_XP[10], lv: 10 };   // reached without the reward (old save) → catch-up
  assert.ok(P.costumeUnlockState(id, gz.id).can);
  assert.ok(P.unlockCostume(id, gz.id));
  assert.ok(P.setCostume(id, gz.id));
  // locked hero
  const lockedGen = firstGen(h => !P.isUnlocked(h.id));
  assert.equal(P.costumeUnlockState(lockedGen, 'gelismis').reason, 'Önce kahramanı aç');
  // quest path (synthetic costume table)
  const fakeDef = { id: 'qhero', name: 'Q', base: {}, costumes: [{ id: 'base' }, { id: 'q1', tier: 'gizli', unlock: { quest: 'm_x' }, price: { crystals: 0 } },
    { id: 'a1', tier: 'gizli', unlock: { achievement: 'ach_x' }, price: { crystals: 0 } }] };
  P.__setHeroTable({ ...HR.HERO, qhero: fakeDef });
  P.ensureHero('qhero').unlocked = true;
  assert.equal(P.costumeUnlockState('qhero', 'q1').can, false);
  getS().story2 = { cleared: { m_x: 3 } };
  assert.ok(P.unlockCostume('qhero', 'q1'));
  assert.equal(P.costumeUnlockState('qhero', 'a1').path, 'achievement');
  assert.equal(P.costumeUnlockState('qhero', 'a1').can, false);
  assert.ok(P.grant({ costume: { hero: 'qhero', id: 'a1' } }).costumesGranted.length === 1);
  P.__setHeroTable(null);
});

test('grant v2 kinds, class chests, shard sources', () => {
  P.newGame();
  const cls = 'kozmik';
  const target = P.heroOfClassRank(cls, 1);
  assert.equal(HR.HERO[target].cls, cls);
  assert.equal(HR.HERO[target].rarity, 6);
  const r = P.grant({ unlockHeroOfClass: cls, rank: 1, title: 'Kozmik Avcı', cagri_bileti: 2, costume: { hero: 'buzkiran', tier: 'gizli' } });
  assert.deepEqual(r.unlocked, [target]); assert.ok(P.isUnlocked(target));
  assert.ok(P.ownedTitles().includes('Kozmik Avcı'));
  assert.equal(P.currency('cagri_bileti'), 5 + 2);
  assert.ok(P.ownsCostume('buzkiran', P.costumeByTier('buzkiran', 'gizli').id));
  const again = P.grant({ unlockHero: target });
  assert.ok(again.converted[target] > 0, 'an already owned hero turns into shards');
  const kinds = P.describeRewards({ unlockHero: 'g0002', costume: { hero: 'vektor', tier: 'gecmis' }, title: 'X', cagri_bileti: 1 }).map(d => d.kind).sort();
  assert.deepEqual(kinds, ['costume', 'hero', 'items', 'title']);
  const m = P.mergeRewards({ cagri_bileti: 1 }, { items: { cagri_bileti: 2 }, title: 'A' });
  assert.equal(m.items.cagri_bileti, 3); assert.deepEqual(m.title, ['A']);
  // class chests
  assert.equal(E.CLASS_CHEST_IDS.length, 12);
  assert.equal(P.ITEMS.sandik_kozmik.name, 'Kozmik Sandık', 'v1 chest untouched');
  const ch = P.classChestId('teknolojik');
  P.grant({ items: { [ch]: 1 } });
  const got = P.openChest(ch);
  const [hid] = Object.keys(got.shards);
  assert.equal(HR.HERO[hid].cls, 'teknolojik');
  const ks = P.classChestId('kozmik');
  assert.equal(ks, 'sandik_kozmik_sinif');
  P.grant({ items: { [ks]: 1 } }); assert.equal(HR.HERO[Object.keys(P.openChest(ks).shards)[0]].cls, 'kozmik');
  // sources
  const src = P.shardSources('g0002');
  assert.ok(src.length >= 4 && src.every(s => typeof s === 'string' && s.length > 5));
  assert.ok(src.some(s => /Çağrı Kapısı/.test(s)));
  assert.deepEqual(P.shardSources('yok'), []);
});

test('gear v2: Ebedi rarity, gear grows with level; recommendedPower', () => {
  P.newGame();
  assert.ok(P.GEAR_DEFS.w6 && P.GEAR_DEFS.e6 && P.RARITY_NAMES[6] === 'Ebedi');
  for (let i = 0; i < 200; i++) assert.ok(P.GEAR_DEFS[P.rollGear(1)].rarity <= 5);
  assert.ok(P.GEAR_DEFS[P.rollGear(0, 6, 6)].rarity === 6);
  const id = 'vektor';
  const at1 = P.heroStats(id, { level: 1 }).atk, at60 = P.heroStats(id, { level: 60 }).atk;
  const bare1 = P.heroStats(id, { level: 1, gear: false }).atk, bare60 = P.heroStats(id, { level: 60, gear: false }).atk;
  assert.ok(at60 - bare60 > (at1 - bare1) * 1.8, 'gear contribution scales with hero level');
  assert.ok(P.gearScaleFor(80) > 2.5);
  const rp = [1, 20, 40, 60, 80, 100, 120].map(l => P.recommendedPower(l));
  for (let i = 1; i < rp.length; i++) assert.ok(rp[i] > rp[i - 1]);
  assert.ok(rp[0] <= P.teamPower(), 'a fresh team meets level-1 content');
});

test('migrate v1 → v2 keeps everything, idempotent, runs on load', () => {
  const v1 = {
    v: 1, gold: 777, crystals: 55, heroes: { vektor: { unlocked: true, shards: 3, level: 42, xp: 9, stars: 4, tier: 2, skills: [3, 2, 1, 4], costume: 'base', costumes: ['base', 'kapsonlu'], gear: { weapon: 'gx', armor: null, ring: null, emblem: null } },
      eski_kahraman: { unlocked: true, level: 5 } },
    inventory: { items: { bio_cip: 4, eski_esya: 2 }, gear: [{ uid: 'gx', id: 'w2', lvl: 3 }] }, team: ['vektor'], story: { cleared: { '1-1': 3 } }, flags: { x: 1 }, custom: { keep: true },
  };
  const snap = JSON.parse(JSON.stringify(v1));
  const r = P.migrate(v1);
  assert.equal(r.from, 1); assert.equal(v1.ecoV, 2);
  assert.equal(v1.gold, 777); assert.equal(v1.heroes.vektor.level, 42); assert.deepEqual(v1.heroes.vektor.costumes, ['base', 'kapsonlu']);
  assert.deepEqual(v1.heroes.vektor.skills, snap.heroes.vektor.skills);
  assert.ok(v1.heroes.eski_kahraman, 'unknown heroes kept'); assert.equal(v1.inventory.items.eski_esya, 2);
  assert.deepEqual(v1.custom, { keep: true }); assert.deepEqual(v1.story, snap.story);
  assert.deepEqual(v1.heroes.vektor.talents, []); assert.deepEqual(v1.heroes.vektor.mastery, { xp: 0, lv: 0 });
  assert.ok(v1.summon && v1.titles);
  assert.equal(v1.inventory.items.cagri_bileti, 10, 'one-time welcome tickets');
  const r2 = P.migrate(v1);
  assert.equal(r2.from, 2); assert.equal(v1.inventory.items.cagri_bileti, 10);
  // 'loaded' event (save.load) migrates the live state
  const S = getS(); delete S.ecoV; delete S.summon;
  emit('loaded', S);
  assert.equal(S.ecoV, 2); assert.ok(S.summon);
  // a new game is v2 from the start (no gift)
  P.newGame(); assert.equal(getS().ecoV, 2); assert.equal(P.currency('cagri_bileti'), E.START.items.cagri_bileti);
});
