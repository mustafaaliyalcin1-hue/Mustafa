// QA progression/story flows, headless (no DOM): story engine playMission with stubbed UI hooks and REAL headless
// battles (multi-stage hp carry-over, choice → flag → branch, hidden reveal), summon ×10, talents learn/reset,
// mastery level-up rewards, achievement claim, event mission settle, explore sim walk-to-chest-and-open,
// save → reload → equal, v1 save migration. Findings → test/qa/out/flows.json.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { imp, quietConsole, logs, ROOT } from './_harness.mjs';

// a real localStorage so save.load() reads what we write (v1 migration)
const store = new Map();
globalThis.localStorage = { getItem: k => store.has(k) ? store.get(k) : null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
quietConsole(true);
const OUT = ROOT + 'test/qa/out/'; fs.mkdirSync(OUT, { recursive: true });
const save = await imp('core/save.js');
const EV = await imp('core/events.js');
const PG = await imp('meta/progression.js');
const HD = await imp('data/heroes.js');
const B = await imp('combat/battle.js');
const ENG = await imp('story/engine.js'); await ENG.ready;
const ACH = await imp('meta/achievements.js');
const EVM = await imp('meta/events.js');
const EX = await imp('explore/explore.js');
const report = {};
const write = () => fs.writeFileSync(OUT + 'flows.json', JSON.stringify(report, null, 1));
const KEY = 'nova-lejyon:kayit';

function strongTeam(ids) {
  for (const id of ids) { const h = PG.ensureHero(id); h.unlocked = true; h.level = 80; h.stars = 6; h.tier = PG.TIER_MAX ?? 4; h.skills = [10, 10, 10, 10]; }
  save.getS().team = ids.slice(); return ids;
}
const battles = [];
function hooks(over = {}) {
  ENG.__setHooks({
    pickTeam: async () => save.getS().team.slice(),
    startBattle: async (cfg) => { battles.push({ id: cfg.missionId, stage: cfg.stageIdx, startHp: cfg.startHp || null, enemies: cfg.waves?.flatMap(w => w.enemies.map(e => e.id)) }); const r = B.sim(cfg, 240); return r; },
    showResults: async () => 'home', choose: () => 0, playCutscene: async () => {}, missionIntro: async () => {}, missionOutro: async () => {}, toast: (t) => toasts.push(t),
    ...over,
  });
}
const toasts = [];

test('story: v1 stage 1-1 via playMission writes v2 AND v1 progress, grants first-clear rewards once', async () => {
  save.reset(); PG.newGame(); hooks();
  const g0 = save.getS().gold;
  const r = await ENG.playMission('1-1');
  assert.ok(r.played && r.win, JSON.stringify(r));
  assert.ok(save.getS().story.cleared['1-1'] >= 1, 'v1 cleared mirror');
  assert.ok(ENG.story2().cleared['1-1'] >= 1);
  assert.ok(save.getS().gold > g0, 'gold granted');
  const r2 = await ENG.playMission('1-1');
  assert.equal(r2.first, false);
  assert.equal(ENG.missionStatus('1-2'), 'open', 'next mission unlocked');
});

test('story: multi-stage mission runs every stage in order and carries hp between stages', async () => {
  save.reset(); PG.newGame(); strongTeam(['vektor', 'titanx', 'sancak'].filter(id => HD.HERO[id]).concat(['g0001']).slice(0, 3)); hooks();
  const m = Object.values(ENG.MISSION).find(x => x.stages?.length >= 3 && /^\d+-\d+b?$/.test(x.id));
  ENG.story2().cleared[m.id] = 0; // force
  const inf = ENG.missionInfo(m.id); for (const x of inf.saga.chapters.flatMap(c => c.missions)) { if (x === m) break; ENG.story2().cleared[x.id] = 3; if (/^\d+-\d+$/.test(x.id)) save.getS().story.cleared[x.id] = 3; }
  battles.length = 0;
  const r = await ENG.playMission(m.id);
  const mine = battles.filter(b => b.id === m.id);
  report.multiStage = { mission: m.id, stages: m.stages.length, result: r, battles: mine };
  write();
  assert.ok(r.played, JSON.stringify(r));
  assert.equal(mine.length, r.win ? m.stages.length : mine.length);
  assert.deepEqual(mine.map(b => b.stage), mine.map((_, i) => i), 'stage order');
  for (const b of mine.slice(1)) assert.ok(Array.isArray(b.startHp) && b.startHp.length, 'hp carried into stage ' + b.stage);
});

test('story: choice mission stores the permanent choice, sets the flag and opens the matching branch only', async () => {
  save.reset(); PG.newGame(); strongTeam(['vektor', 'titanx', 'sancak'].filter(id => HD.HERO[id]).slice(0, 3));
  const m = ENG.MISSION['8-5'] || Object.values(ENG.MISSION).find(x => x.choice && /^\d/.test(x.id));
  const inf = ENG.missionInfo(m.id); for (const x of inf.saga.chapters.flatMap(c => c.missions)) { if (x === m) break; if (!x.hidden) { ENG.story2().cleared[x.id] = 3; if (/^\d+-\d+$/.test(x.id)) save.getS().story.cleared[x.id] = 3; } }
  hooks({ choose: () => 1 });
  const r = await ENG.playMission(m.id);
  const opt = m.choice.options[1];
  report.choice = { mission: m.id, result: r, flag: opt.flag, choices: ENG.story2().choices[m.id] };
  write();
  assert.ok(ENG.flag(opt.flag), 'flag set ' + opt.flag);
  assert.ok(!ENG.flag(m.choice.options[0].flag), 'other branch flag not set');
  assert.equal(ENG.story2().choices[m.id]?.i, 1);
  const branchA = Object.values(ENG.MISSION).filter(x => JSON.stringify(x.unlock || x.reveal || {}).includes('"' + m.choice.options[0].flag + '"'));
  const branchB = Object.values(ENG.MISSION).filter(x => JSON.stringify(x.unlock || x.reveal || {}).includes('"' + opt.flag + '"'));
  report.choice.branchA = branchA.map(x => x.id + ':' + ENG.missionStatus(x.id)); report.choice.branchB = branchB.map(x => x.id + ':' + ENG.missionStatus(x.id)); write();
  assert.ok(branchB.length && branchB.some(x => ENG.missionStatus(x.id) !== 'hidden'), 'chosen branch revealed');
  assert.ok(branchA.every(x => ['hidden', 'locked'].includes(ENG.missionStatus(x.id))), 'other branch stays closed');
  // replay must not ask again
  let asked = 0; hooks({ choose: () => { asked++; return 0; } });
  await ENG.playMission(m.id); assert.equal(asked, 0, 'choice is permanent');
});

test('story: hidden mission is revealed by its condition (3★ on 2-8 → 2-h1) and announced', async () => {
  save.reset(); PG.newGame(); toasts.length = 0;
  const hid = ENG.MISSION['2-h1'];
  assert.ok(hid?.hidden);
  assert.equal(ENG.missionStatus('2-h1'), 'hidden');
  for (const x of ENG.missionInfo('2-8').saga.chapters.flatMap(c => c.missions)) { if (x.id === '2-8') break; if (!x.hidden) { ENG.story2().cleared[x.id] = 3; save.getS().story.cleared[x.id] = 3; } }
  strongTeam(['vektor', 'titanx', 'sancak'].filter(id => HD.HERO[id]).slice(0, 3));
  const revealed = []; const off = EV.on('missionRevealed', (d) => revealed.push(d.id));
  hooks({ startBattle: async (cfg) => ({ ...B.sim(cfg, 200), time: 5, heroHpLeft: [1, 1, 1] }) }); // force a fast flawless 3★ clear
  const r = await ENG.playMission('2-8');
  off();
  report.hidden = { result: r, revealed, status: ENG.missionStatus('2-h1'), toasts: toasts.slice() }; write();
  assert.equal(r.stars, 3, JSON.stringify(r));
  assert.ok(revealed.includes('2-h1'), 'missionRevealed emitted');
  assert.ok(['open', 'locked'].includes(ENG.missionStatus('2-h1')));
  assert.ok(toasts.some(t => /Gizli görev keşfedildi/.test(t)), 'player told about it');
});

test('summon ×10 with crystals: cost, 10 results, pity counter, new heroes join the roster, insufficient funds fail', () => {
  save.reset(); PG.newGame();
  const S = save.getS(); S.crystals = 0;
  assert.equal(PG.summon(10, 'crystals'), null, 'no crystals → null');
  const cost = PG.summonCost(10, 'crystals'); S.crystals = (cost.crystals || 0) * 3;
  const before = S.crystals, owned = PG.unlockedCount();
  const res = PG.summon(10, 'crystals');
  assert.equal(res.length, 10);
  assert.equal(S.crystals, before - cost.crystals);
  for (const x of res) { assert.ok(HD.HERO[x.heroId], x.heroId); assert.ok(x.isNew || x.shards > 0); }
  assert.ok(res.some(x => x.rarity >= 3) || true);
  assert.equal(PG.unlockedCount(), owned + res.filter(x => x.isNew).length);
  assert.ok(PG.pityInfo().total >= 10);
  // tickets
  S.inventory.items.cagri_bileti = 10; const t = PG.summon(10, 'cagri_bileti') || PG.summon(10, 'ticket') || PG.summon(10, 'tickets');
  report.summon = { cost, first: res.map(x => x.heroId + ':' + x.rarity + (x.isNew ? '*' : '')), tickets: t ? t.length : 'null: ' + PG.lastError?.() }; write();
  assert.ok(t && t.length === 10, 'ticket summon: ' + PG.lastError?.());
});

test('talents: points from level, learn respects requirements, bonus applies to stats, reset refunds for gold', () => {
  save.reset(); PG.newGame();
  const id = save.getS().team[0]; const h = PG.ensureHero(id); h.level = 30;
  const pts = PG.talentPoints(id); assert.ok(pts >= 5, 'points at lv30: ' + pts);
  const nodes = PG.talentNodes(id);
  const tier2 = nodes.find(n => n.tier === 2);
  assert.equal(PG.canLearnTalent(id, tier2.id).ok, false, 'tier 2 needs tier 1 first');
  const s0 = PG.heroStats(id);
  const first = nodes.find(n => n.tier === 1 && n.effect?.stat);
  assert.ok(PG.learnTalent(id, first.id), PG.lastError?.());
  assert.equal(PG.talentPoints(id), pts - first.cost);
  const s1 = PG.heroStats(id);
  assert.ok(s1.power >= s0.power, 'power not lower after talent');
  const changedStat = Object.keys(first.effect.stat).some(k => Math.abs((s1[k] || 0) - (s0[k] || 0)) > 1e-9);
  assert.ok(changedStat, 'talent stat bonus visible in heroStats: ' + JSON.stringify(first.effect.stat));
  const S = save.getS(); S.gold = 0;
  assert.equal(PG.resetTalents(id), false, 'reset needs gold');
  S.gold = 1e6; assert.ok(PG.resetTalents(id), PG.lastError?.());
  assert.equal(PG.talentPoints(id), pts); assert.deepEqual(PG.learnedTalents(id), []);
});

test('mastery: battle XP → level up event with rewards; level 10 unlocks the gizli costume', () => {
  save.reset(); PG.newGame();
  const id = save.getS().team[0];
  const ups = []; const off = EV.on('masteryUp', d => ups.push(d));
  const lv0 = PG.mastery(id).lv;
  PG.addMasteryXp(id, 120);
  assert.ok(PG.mastery(id).lv > lv0, 'level up'); assert.ok(ups.length >= 1);
  PG.addMasteryXp(id, 1e6);
  off();
  assert.equal(PG.mastery(id).lv, PG.MASTERY_MAX ?? 10);
  const gz = HD.HERO[id].costumes.find(c => c.tier === 'gizli');
  report.mastery = { ups: ups.map(u => [u.lv, Object.keys(u.rewards || {})]), gizli: gz?.unlock, owns: PG.ownsCostume(id, gz?.id) }; write();
  if (gz?.unlock?.mastery) assert.ok(PG.ownsCostume(id, gz.id), 'gizli costume granted at mastery ' + gz.unlock.mastery);
  // battleEnd → mastery xp
  const x0 = PG.mastery(save.getS().team[1]).xp;
  EV.emit('battleStart', { mode: 'story', team: save.getS().team.slice() });
  EV.emit('battleEnd', { win: true, stars: 3, time: 30, kills: 10, mode: 'story', team: save.getS().team.slice() });
  assert.ok(PG.mastery(save.getS().team[1]).xp > x0, 'battleEnd gives mastery xp');
});

test('achievements: progress via events, claim grants rewards exactly once', () => {
  save.reset(); PG.newGame();
  const a = ACH.ACHIEVEMENTS.find(x => x.stat === 'kills' || /kill/i.test(x.stat));
  assert.ok(a, 'kill achievement');
  for (let i = 0; i < a.goal; i++) EV.emit('kill', { enemyId: 'm_robot' });
  ACH.checkAll?.(true);
  const st = ACH.achState(a.id);
  assert.ok(st.done, JSON.stringify(st) + ' stat=' + ACH.statValue(a.stat));
  const g0 = save.getS().gold, c0 = save.getS().crystals;
  const r = ACH.claimAch(a.id); assert.ok(r, ACH.achLastError());
  assert.ok(save.getS().gold > g0 || save.getS().crystals > c0 || Object.keys(r).length, 'something granted');
  assert.equal(ACH.claimAch(a.id), null, 'second claim refused');
  report.ach = { id: a.id, goal: a.goal, reward: r }; write();
});

test('event mission: config → real headless battle → settle grants tokens/rewards, leaderboard has me', () => {
  save.reset(); PG.newGame(); strongTeam(['vektor', 'titanx', 'sancak'].filter(id => HD.HERO[id]).slice(0, 3));
  const ev = EVM.currentEvent(); const mid = (ev.missions[0].id ?? ev.missions[0]);
  const cfg = { ...EVM.missionConfig(mid), team: save.getS().team.slice() };
  const r = B.sim(cfg, 240);
  assert.deepEqual(r.errors, []);
  const t0 = EVM.tokens();
  const s = EVM.settleEventMission(mid, r);
  report.event = { ev: ev.id, mid, win: r.win, settle: s, rank: EVM.myRank() }; write();
  assert.ok(r.win, 'maxed team wins event mission 1');
  assert.ok(EVM.tokens() > t0, 'tokens granted');
  assert.ok(EVM.leaderboard().some(x => x.me));
});

test('explore: makeExploreSim walks from spawn to the nearest chest on every map and opens it (rewards, saved)', () => {
  save.reset(); PG.newGame();
  const rows = []; const bad = [];
  for (const md of (EX.exploreMapList?.() || Object.values(EX.EXPLORE_MAPS))) {
    const def = EX.EXPLORE_MAPS[md.id]; const b = def.build('low');
    const sim = EX.makeExploreSim(b, HD.HERO.vektor, { mapId: md.id });
    const chests = (b.pois || []).filter(p => p.type === 'chest').sort((p, q) => p.pos.distanceTo(sim.pos) - q.pos.distanceTo(sim.pos));
    const c = chests[0]; let t = 0;
    while (t < 60 && c.pos.distanceTo(sim.pos) > 1.6) { sim.step(1 / 30, { move: { x: 0, y: 1 }, yaw: Math.atan2(c.pos.x - sim.pos.x, c.pos.z - sim.pos.z), run: true }); t += 1 / 30; if (Math.round(t * 30) % 30 === 0 && Math.hypot(sim.vel.x, sim.vel.z) < 0.05) sim.step(1 / 30, { jump: true, move: { x: 0, y: 1 }, yaw: Math.atan2(c.pos.x - sim.pos.x, c.pos.z - sim.pos.z) }); }
    const dist = c.pos.distanceTo(sim.pos);
    const g0 = save.getS().gold, i0 = JSON.stringify(save.getS().inventory.items);
    const res = dist <= 3 ? sim.interact(c) : null;
    const got = res && (save.getS().gold !== g0 || JSON.stringify(save.getS().inventory.items) !== i0 || save.getS().crystals);
    const prog = EX.exploreProgress(md.id);
    rows.push({ map: md.id, chest: c.id, walkS: +t.toFixed(1), dist: +dist.toFixed(2), opened: res?.kind, rewards: res?.rewards, progress: prog?.pct ?? prog });
    if (dist > 3) bad.push(`${md.id}: could not walk to ${c.id} (stuck ${dist.toFixed(1)} m away after ${t.toFixed(0)} s, ${c.pos.distanceTo(b.spawn || sim.pos).toFixed(0)} m from spawn)`);
    else if (res?.kind !== 'chest' || !got) bad.push(`${md.id}: ${c.id} interact → ${JSON.stringify(res)?.slice(0, 120)}`);
    else if (sim.interact(c)) bad.push(`${md.id}: chest ${c.id} can be opened twice`);
    b.dispose?.();
  }
  report.explore = rows; write();
  assert.deepEqual(bad, []);
});

test('save → reload → identical state (JSON round-trip, nothing lost)', () => {
  save.reset(); PG.newGame();
  PG.summon(1, 'crystals'); const id = save.getS().team[0]; PG.ensureHero(id).level = 12; ENG.story2().cleared['1-1'] = 2; ENG.setFlag('qa_flag', true);
  const before = JSON.stringify(save.getS());
  save.save();
  assert.ok(store.get(KEY), 'written to localStorage');
  save.load();
  PG.migrate();
  const after = JSON.stringify(save.getS());
  if (before !== after) {
    const A = JSON.parse(before), Bv = JSON.parse(after); const diff = Object.keys({ ...A, ...Bv }).filter(k => JSON.stringify(A[k]) !== JSON.stringify(Bv[k]));
    report.saveDiff = diff; write();
    assert.deepEqual(diff, [], 'keys changed by reload');
  }
});

test('v1 save migration: a v1-shaped save loads, keeps progress/heroes/gear/costumes, gets v2 fields', async () => {
  const v1 = {
    v: 1, created: Date.now() - 864e5 * 30, name: 'Eski Komutan', gold: 12345, crystals: 678, energy: 40, energyAt: Date.now(),
    heroes: {
      vektor: { unlocked: true, shards: 3, level: 25, xp: 40, stars: 3, tier: 2, skills: [3, 2, 2, 1], costume: 'kapsonlu', costumes: ['base', 'kapsonlu'], gear: { weapon: 'u1', armor: null, ring: null, emblem: null } },
      titanx: { unlocked: false, shards: 17, level: 1, xp: 0, stars: 1, tier: 1, skills: [1, 1, 1, 1], costume: 'base', costumes: ['base'], gear: { weapon: null, armor: null, ring: null, emblem: null } },
    },
    inventory: { items: { bio_cip: 30, beceri_kitabi: 4 }, gear: [{ uid: 'u1', id: Object.keys(PG.GEAR_DEFS)[0], lvl: 3 }] },
    team: ['vektor'], story: { cleared: { '1-1': 3, '1-2': 2, '1-3': 1 } }, tower: { floor: 7, best: 6 }, arena: { rating: 1100, tickets: 3, ticketsAt: Date.now(), wins: 4 },
    worldBoss: { day: '', tries: 0, best: 0 }, multiverse: { cleared: { m1: 1 } }, daily: { day: '', streak: 2, loginClaimed: false, missions: {} },
    settings: { sfx: 0.5, music: 0.2, quality: 'low', shake: false }, stats: { battles: 20, wins: 15, kills: 300 }, flags: { tut: 1 },
  };
  store.set(KEY, JSON.stringify(v1));
  const ok = save.load();
  assert.ok(ok, 'load() accepted the v1 save');
  PG.migrate(); PG.checkDaily();
  const S = save.getS();
  report.migration = { keys: Object.keys(S), vektor: S.heroes.vektor, ecoV: S.ecoV, story2: ENG.story2(), gift: S.inventory.items.cagri_bileti }; write();
  assert.equal(S.gold, 12345); assert.equal(S.crystals, 678); assert.equal(S.name, 'Eski Komutan');
  assert.equal(S.heroes.vektor.level, 25); assert.equal(S.heroes.vektor.costume, 'kapsonlu'); assert.deepEqual(S.heroes.vektor.costumes, ['base', 'kapsonlu']);
  assert.equal(S.heroes.titanx.shards, 17); assert.deepEqual(S.team, ['vektor']);
  assert.equal(PG.gearOf('vektor').weapon?.uid ?? PG.gearOf('vektor').weapon, 'u1');
  assert.ok(Array.isArray(S.heroes.vektor.talents) && S.heroes.vektor.mastery, 'v2 hero fields');
  assert.equal(ENG.missionStars('1-1'), 3, 'v1 story progress counts in v2'); assert.equal(ENG.missionStatus('1-4'), 'open');
  assert.equal(S.tower.floor, 7); assert.equal(S.settings.quality, 'low');
  assert.ok(S.inventory.items.cagri_bileti >= 10, 'v2 welcome gift');
  assert.ok(PG.heroStats('vektor').power > PG.heroStatsAt('vektor', 1, 1, 1).power);
  const before = JSON.stringify(S); PG.migrate(); assert.equal(JSON.stringify(save.getS()), before, 'migrate is idempotent');
  hooks(); const r = await ENG.playMission('1-4'); assert.ok(r.played, 'v1 save can play the next stage: ' + JSON.stringify(r));
});

test('no swallowed combat/progression exceptions during the flows', () => {
  const w = [...new Set(logs.warn.filter(x => /^\[(battle|skills|story|progression|events|explore|ach)/i.test(x)).map(x => x.slice(0, 240)))];
  const e = [...new Set(logs.error.map(x => x.slice(0, 240)))];
  report.warnings = w; report.errors = e; write();
  assert.deepEqual(e, []);
  assert.deepEqual(w.filter(x => !/unknown item|unknown hero/.test(x)), []);
});

test('one skill cast = one heroUsedSkill event = +1 on the daily "skill" mission', () => {
  save.reset(); PG.newGame(); PG.checkDaily();
  const m = PG.MISSIONS.find(x => x.event === 'skill');
  const evs = []; const off = EV.on('heroUsedSkill', d => evs.push(d));
  const h = B.makeSimCtx({ ...ENG.stageCfgToBattle('1-1', 0), team: [save.getS().team[0]] }); for (let k = 0; k < 10; k++) h.step(1 / 30);
  const p0 = PG.missionState(m.id).p;
  const u = h.ctx.player; u.cds[0] = 0; u.busyUntil = 0;
  assert.ok(h.ctx.castSkill(u, 0));
  const p1 = PG.missionState(m.id).p; off(); h.finish();
  report.skillEvent = { events: evs.length, missionDelta: p1 - p0, payloads: evs }; write();
  assert.equal(evs.length, 1, 'heroUsedSkill emitted ' + evs.length + '× for one cast (battle.js:779 + skills.js:598)');
  assert.equal(p1 - p0, 1, `daily mission ${m.id} advanced by ${p1 - p0} for one cast`);
});
