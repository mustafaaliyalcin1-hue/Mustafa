// node --test test/story-engine.test.mjs — story engine (agent "story-engine") with fake sagas and stubbed UI/battle.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as SV from '../src/core/save.js';
import { on } from '../src/core/events.js';
import * as P from '../src/meta/progression.js';
import { STARTER_HEROES } from '../src/data/roster.js';
import * as E from '../src/story/engine.js';

const st = (lv, extra = {}) => ({ arena: 'sehir', enemyLevel: lv, waves: [{ enemies: [{ id: 'm_robot', count: 2 }] }], ...extra });
const FAKE_MAIN = {
  id: 'tsaga', name: 'Test Destanı', desc: 'test', unlock: null,
  endings: { A: { name: 'Işığın Zaferi', desc: 'a' }, B: { name: 'Gölgenin Zaferi', desc: 'b' } },
  chapters: [
    { id: 'c1', name: 'Bir', arena: 'sehir', intro: [{ who: 'anlatici', text: 'Başlıyor.' }], outro: [], missions: [
      { id: '1-1', name: 'İlk Adım', type: 'battle', stages: [st(1)], energy: 6, rewards: { first: { gold: 1000, crystals: 50 }, repeat: { gold: 100 } } },
      { id: '1-2', name: 'Çok Aşamalı', type: 'multi', stages: [st(2), st(3), st(4, { waves: [{ enemies: [{ id: 'zz_yok', alt: 'm_golge', count: 1 }], boss: { id: 'zz_boss', alt: 'b_golge_lordu' } }] })],
        energy: 8, rewards: { first: { gold: 500 }, repeat: { gold: 50 } }, setFlags: ['gecti_12'] },
    ] },
    { id: 'c2', name: 'İki', arena: 'uzay', missions: [
      { id: 'k-1', name: 'Karar', type: 'choice', stages: [st(5, { ifFlag: { yol_b: { enemyLevel: 9 } } })], energy: 6,
        choice: { prompt: 'Hangisi?', options: [{ text: 'Işığı seç', flag: 'yol_a', desc: 'aydınlık' }, { text: 'Gölgeyi seç', flag: 'yol_b' }] },
        rewards: { first: { gold: 10 }, repeat: {} } },
      { id: 'son-a', name: 'Son A', type: 'boss', unlock: { all: [{ cleared: 'k-1' }, { flag: 'yol_a' }] }, ending: 'A', stages: [st(6, { difficulty: 'zor' })],
        requires: { heroes: ['samuray'] }, rewards: { first: { costume: { hero: 'vektor', tier: 'gizli' }, gold: 5 } } },
      { id: 'son-b', name: 'Son B', type: 'boss', unlock: { all: [{ cleared: 'k-1' }, { flag: 'yol_b' }] }, ending: 'B', stages: [st(6)], rewards: { gold: 5 } },
      { id: 'gizli-ic', name: 'Saklı Kapı', hidden: true, reveal: { cleared: '1-2' }, stages: [st(3, { type: 'survival', timeLimit: 40 })], rewards: { gold: 1 } },
    ] },
  ],
};
const FAKE_SAGA2 = { id: 'tsaga2', name: 'İkinci', unlock: { saga: 'tsaga' }, chapters: [{ id: 'd1', name: 'X', missions: [{ id: 'z-1', name: 'Z', stages: [st(10)], rewards: {} }] }] };
const HERO_QUESTS = { vektor: [{ id: 'hq_vektor_1', name: 'Vektör 1', type: 'hero_quest', stages: [st(2)], requires: { heroes: ['vektor'], teamSize: 1 }, rewards: { gold: 1 } },
  { id: 'hq_vektor_2', name: 'Vektör 2', type: 'hero_quest', stages: [st(3)], rewards: { gold: 1 } }] };
const QUEST_CHAINS = [{ id: 'cls_kozmik', name: 'Kozmik Yol', missions: [{ id: 'cq_kz_1', name: 'K1', unlock: { cls: { id: 'kozmik', n: 2 } }, stages: [st(20)], rewards: { first: { unlockHeroOfClass: 'kozmik', rank: 3 } } }] }];
const HIDDEN = [{ id: 'h_1', name: 'Gece Yarısı', reveal: { power: 12000 }, stages: [st(30)], rewards: { gold: 1 } }, { id: 'h_2', name: 'Kristal', reveal: { cleared: '1-1' }, stages: [st(2)], rewards: { gold: 1 } }];

let calls = [];
let pickQueue = [];
let battleScript = [];
let choice = 0;
function setup() {
  SV.reset();
  try { P.newGame(); } catch (e) { // progression may be mid-edit by its owner: minimal starter save
    const S = SV.getS(); S.gold = 5000; S.crystals = 300; S.energy = 120; S.energyAt = Date.now();
    for (const id of STARTER_HEROES) S.heroes[id] = { unlocked: true, shards: 0, level: 1, xp: 0, stars: 1, tier: 1, skills: [1, 1, 1, 1], costume: 'base', costumes: ['base'], gear: {} };
    S.team = STARTER_HEROES.slice(0, 3); S.inventory.items.bio_cip = 30;
  }
  E.setStorySources({ sagas: [FAKE_MAIN, FAKE_SAGA2], heroQuests: HERO_QUESTS, questChains: QUEST_CHAINS, hidden: HIDDEN });
  calls = []; pickQueue = []; battleScript = []; choice = 0;
  E.__setHooks({
    toast: (t) => calls.push(['toast', t]),
    pickTeam: async (o) => { calls.push(['pick', o]); return pickQueue.length ? pickQueue.shift() : SV.getS().team.slice(); },
    startBattle: async (cfg) => { calls.push(['battle', cfg]); const r = battleScript.length ? battleScript.shift() : {}; return { win: true, stars: 3, time: 20, kills: 5, damageDealt: 1000, bossDamage: 0, heroHpLeft: cfg.team.map(() => 0.8), ...r }; },
    showResults: async (res, rw, o) => { calls.push(['results', res, rw, o]); return 'home'; },
    playCutscene: async (def) => { calls.push(['cutscene', def]); },
    choose: () => choice,
  });
}

test('loads without content files and builds index from fake sagas', async () => {
  await E.ready; // real content may or may not exist yet
  setup();
  assert.deepEqual(E.ALL_SAGAS.map(s => s.id), ['tsaga', 'tsaga2', 'kahraman', 'gizli']);
  assert.equal(E.ALL_SAGAS[2].kind, 'quests'); assert.equal(E.ALL_SAGAS[3].kind, 'hidden');
  for (const id of ['1-1', '1-2', 'k-1', 'son-a', 'gizli-ic', 'z-1', 'hq_vektor_1', 'cq_kz_1', 'h_1', 'h_2']) assert.ok(E.MISSION[id], id);
  assert.equal(E.MISSION.h_1.hidden, true);
  assert.equal(E.missionInfo('k-1').chapter.id, 'c2');
});

test('evalCond: Turkish reasons and combinators', () => {
  setup();
  assert.deepEqual(E.evalCond(null), { ok: true, reason: '' });
  assert.equal(E.evalCond({ power: 12000000 }).ok, false);
  assert.match(E.evalCond({ power: 12000 }).reason + ' ' + E.evalCond({ power: 1e7 }).reason, /Takım gücü en az 10\.000\.000 olmalı/);
  assert.match(E.describeCond({ power: 12000 }), /^Takım gücü en az 12\.000 olmalı$/);
  assert.equal(E.evalCond({ cleared: '2-8' }).reason, 'Hikâye 2-8 tamamlanmalı');
  assert.match(E.evalCond({ cleared: 'son-a' }).reason, /"Son A" görevi tamamlanmalı/);
  assert.match(E.evalCond({ hero: 'samuray' }).reason, /Kızıl Ronin kahramanı açılmış olmalı/);
  assert.match(E.evalCond({ flag: 'yol_a' }).reason, /Işığı seç/);
  assert.equal(E.evalCond({ flag: '!yol_a' }).ok, true);
  assert.match(E.evalCond({ cls: { id: 'kozmik', n: 2 } }).reason, /Kozmik/);
  assert.match(E.evalCond({ item: { id: 'bio_cip', n: 999 } }).reason, /999× Biyo-Çip/);
  assert.equal(E.evalCond({ item: { id: 'bio_cip', n: 1 } }).ok, true);
  assert.match(E.evalCond({ level: 70 }).reason, /70\. seviye/);
  assert.match(E.evalCond({ saga: 'tsaga' }).reason, /"Test Destanı" destanı tamamlanmalı/);
  assert.equal(E.evalCond({ any: [{ cleared: 'x' }, { hero: STARTER_HEROES[0] }] }).ok, true);
  assert.match(E.evalCond({ any: [{ cleared: '2-8' }, { level: 90 }] }).reason, / veya /);
  assert.equal(E.evalCond({ not: { hero: STARTER_HEROES[0] } }).ok, false);
  assert.equal(E.evalCond({ all: [{ hero: STARTER_HEROES[0] }, { cleared: '3-1' }] }).reason, 'Hikâye 3-1 tamamlanmalı');
  assert.equal(E.evalCond({ heroStars: { id: STARTER_HEROES[0], n: 1 } }).ok, true);
  assert.match(E.requirementsText(E.MISSION['son-a'])[0], /^Kızıl Ronin takımda olmalı$/);
  assert.match(E.checkTeam('son-a', [STARTER_HEROES[0]]), /Kızıl Ronin takımda olmalı/);
  assert.equal(E.checkTeam('hq_vektor_1', ['vektor', STARTER_HEROES[1]]), 'Bu görev tek kahramanla oynanır');
});

test('missionStatus: implicit chain, v1 compat, hidden, saga lock', () => {
  setup();
  assert.equal(E.missionStatus('1-1'), 'open');
  assert.equal(E.missionStatus('1-2'), 'locked');
  assert.equal(E.missionStatus('k-1'), 'locked'); // chain crosses chapters
  assert.equal(E.missionStatus('gizli-ic'), 'hidden');
  assert.equal(E.missionStatus('h_2'), 'hidden');
  assert.equal(E.missionStatus('z-1'), 'locked');
  assert.match(E.sagaStatus('tsaga2').reason, /Test Destanı/);
  SV.getS().story.cleared['1-1'] = 2; // old v1 save
  assert.equal(E.missionStars('1-1'), 2);
  assert.equal(E.missionStatus('1-1'), 'cleared');
  assert.equal(E.missionStatus('1-2'), 'open');
  assert.equal(E.missionStatus('h_2'), 'open'); // reveal cond met, live
  const got = []; const off = on('missionRevealed', (d) => got.push(d.id));
  assert.deepEqual(E.revealHidden(), ['h_2']); off();
  assert.deepEqual(got, ['h_2']);
  assert.ok(E.story2().revealed.h_2);
  assert.equal(E.missionStatus('hq_vektor_1'), 'open');
  assert.equal(E.missionStatus('hq_vektor_2'), 'locked');
  assert.equal(E.missionStatus('cq_kz_1'), 'locked');
  assert.equal(E.canPlay('son-a').ok, false);
});

test('stageCfgToBattle: difficulty, alt fallback, objectives, flag variants, recPower', () => {
  setup();
  const c = E.stageCfgToBattle(E.MISSION['1-2'], 2);
  assert.equal(c.waves[0].enemies[0].id, 'm_golge');
  assert.equal(c.waves[0].boss.id, 'b_golge_lordu');
  assert.equal(c.waves[0].enemies[0].level, 4);
  assert.equal(c.title, 'Çok Aşamalı · 3/3');
  assert.equal(c.mode, 'story'); assert.equal(c.missionId, '1-2'); assert.equal(c.v2, true);
  const z = E.stageCfgToBattle('son-a', 0);
  assert.equal(z.objective, 'boss'); assert.ok(z.modifiers.enemyHp > 1.2 && z.modifiers.enemyAtk > 1.1);
  assert.equal(z.arena, 'sehir');
  const s = E.stageCfgToBattle('gizli-ic', 0);
  assert.equal(s.objective, 'survive'); assert.equal(s.timeLimit, 40);
  assert.equal(E.stageCfgToBattle('k-1', 0).enemyLevel, 5);
  E.setFlag('yol_b', true);
  assert.equal(E.stageCfgToBattle('k-1', 0).enemyLevel, 9);
  const r10 = E.recPower(10), r60 = E.recPower(60), r120 = E.recPower(120);
  assert.ok(r10 > 0 && r60 > r10 && r120 > r60, `${r10} ${r60} ${r120}`);
  assert.equal(E.starTexts(E.MISSION['1-1']).length, 3);
});

test('playMission: multi-stage keeps hp, rewards first/repeat, flags, v1 write, events', async () => {
  setup();
  const ev = []; const offs = ['missionCleared', 'missionRevealed', 'endingReached', 'sagaCompleted'].map(n => on(n, d => ev.push([n, d])));
  const g0 = SV.getS().gold;
  let r = await E.playMission('1-1');
  assert.equal(r.played, true); assert.equal(r.win, true); assert.equal(r.first, true); assert.equal(r.stars, 3);
  assert.equal(SV.getS().gold, g0 + 1000);
  assert.equal(SV.getS().story.cleared['1-1'], 3); // v1 compat write
  assert.equal(E.story2().cleared['1-1'], 3);
  assert.ok(calls.some(c => c[0] === 'cutscene'), 'chapter intro played');
  assert.ok(ev.some(([n, d]) => n === 'missionCleared' && d.id === '1-1' && d.stars === 3));
  assert.ok(ev.some(([n, d]) => n === 'missionRevealed' && d.id === 'h_2'));
  // repeat → repeat rewards only, energy spent each time
  const e0 = P.energyNow(); const g1 = SV.getS().gold;
  r = await E.playMission('1-1');
  assert.equal(r.first, false); assert.equal(SV.getS().gold, g1 + 100); assert.equal(P.energyNow(), e0 - 6);
  // multi-stage: hp carried
  calls = []; battleScript = [{ heroHpLeft: [0.5, 0.4, 0.3] }, { heroHpLeft: [0.2, 0, 0.1], time: 400 }, {}];
  r = await E.playMission('1-2');
  const bs = calls.filter(c => c[0] === 'battle').map(c => c[1]);
  assert.equal(bs.length, 3);
  assert.equal(bs[0].startHp, undefined);
  assert.deepEqual(bs[1].startHp, [0.5, 0.4, 0.3]);
  assert.deepEqual(bs[2].startHp, [0.2, 0, 0.1]);
  assert.equal(r.stars, 2); // total time 440 > par
  assert.equal(E.flag('gecti_12'), true);
  const res = calls.find(c => c[0] === 'results');
  assert.equal(res[1].time, 440); assert.equal(res[1].kills, 15);
  assert.equal(E.missionStatus('gizli-ic'), 'open');
  offs.forEach(f => f());
});

test('playMission: loss aborts the chain, no stars, no rewards', async () => {
  setup();
  SV.getS().story.cleared['1-1'] = 3;
  battleScript = [{}, { win: false, heroHpLeft: [0, 0, 0] }];
  const g0 = SV.getS().gold;
  const r = await E.playMission('1-2');
  assert.equal(r.win, false); assert.equal(r.stars, 0);
  assert.equal(calls.filter(c => c[0] === 'battle').length, 2);
  assert.equal(E.missionStars('1-2'), 0); assert.equal(SV.getS().gold, g0);
});

test('playMission: choice flags → branch → ending, saga completion, team validation', async () => {
  setup();
  SV.getS().story.cleared['1-1'] = 3; E.story2().cleared['1-2'] = 3;
  choice = 0;
  let r = await E.playMission('k-1');
  assert.equal(r.win, true);
  assert.equal(E.flag('yol_a'), true); assert.equal(E.story2().choices['k-1'].i, 0);
  assert.equal(E.missionStatus('son-b'), 'locked');
  assert.match(E.canPlay('son-b').reason, /Gölgeyi seç/);
  // son-a needs Kızıl Ronin: locked hero → canPlay refuses
  assert.equal(E.missionStatus('son-a'), 'open');
  r = await E.playMission('son-a');
  assert.equal(r.played, false); assert.match(r.reason, /Kızıl Ronin/);
  const h = P.ensureHero?.('samuray') || (SV.getS().heroes.samuray = { level: 1, stars: 1, tier: 1, skills: [1, 1, 1, 1], gear: {} }); h.unlocked = true;
  // first pick lacks the hero → toast + re-pick
  pickQueue = [[STARTER_HEROES[0]], ['samuray', STARTER_HEROES[0]]];
  const ev = []; const off = on('endingReached', d => ev.push(d)); const off2 = on('sagaCompleted', d => ev.push(d));
  r = await E.playMission('son-a');
  off(); off2();
  assert.equal(r.win, true);
  assert.ok(calls.some(c => c[0] === 'toast' && /Kızıl Ronin takımda olmalı/.test(c[1])));
  assert.equal(calls.filter(c => c[0] === 'pick').length, 3); // k-1 + two picks
  assert.deepEqual(ev[0], { saga: 'tsaga', ending: 'A', mission: 'son-a' });
  assert.deepEqual(ev[1], { saga: 'tsaga' });
  assert.equal(E.sagaCompleted('tsaga'), true);
  assert.equal(E.sagaStatus('tsaga2').ok, true);
  const eu = E.endingsUnlocked();
  assert.equal(eu.length, 1); assert.equal(eu[0].name, 'Işığın Zaferi');
  const el = E.endingsList('tsaga');
  assert.deepEqual(el.map(e => [e.key, e.unlocked, e.mission]), [['A', true, 'son-a'], ['B', false, 'son-b']]);
  const pr = E.sagaProgress('tsaga');
  assert.equal(pr.complete, true); assert.equal(pr.chapters.length, 2);
  assert.ok(pr.cleared >= 4 && pr.total >= 5, JSON.stringify(pr));
  assert.equal(pr.hidden.total, 1);
});

test('playMission: energy and status guards', async () => {
  setup();
  let r = await E.playMission('1-2');
  assert.equal(r.played, false); assert.match(r.reason, /Hikâye 1-1 tamamlanmalı/);
  r = await E.playMission('nope');
  assert.equal(r.played, false);
  SV.getS().energy = 0; SV.getS().energyAt = Date.now();
  r = await E.playMission('1-1');
  assert.equal(r.played, false); assert.match(r.reason, /enerji/i);
  assert.equal(calls.filter(c => c[0] === 'battle').length, 0);
});

test('story2 state migrates from old/partial saves', () => {
  setup();
  SV.getS().story2 = { cleared: { a: 1 } };
  const s = E.story2();
  assert.equal(s.v, 2); assert.deepEqual(s.cleared, { a: 1 });
  for (const k of ['flags', 'endings', 'revealed', 'choices', 'seen', 'sagas']) assert.ok(s[k] && typeof s[k] === 'object', k);
  delete SV.getS().story2;
  assert.ok(E.story2().cleared);
});
