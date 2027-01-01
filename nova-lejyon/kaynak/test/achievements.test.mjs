// node --test test/achievements.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import * as Save from '../src/core/save.js';
import { emit, on } from '../src/core/events.js';
import * as P from '../src/meta/progression.js';
import * as EL from '../src/combat/elements.js';
import * as A from '../src/meta/achievements.js';

function fresh() { Save.reset(); P.newGame(); A.checkAll(true); }
const S = () => Save.getS();

test('definitions: count, categories, tiers, Turkish text with numbers', () => {
  assert.ok(A.ACHIEVEMENTS.length >= 160, 'count ' + A.ACHIEVEMENTS.length);
  const cats = new Set(A.ACHIEVEMENTS.map(a => a.cat));
  for (const c of ['Savaş', 'Koleksiyon', 'Hikâye', 'Keşif', 'Kostüm', 'Ustalık', 'Gizli']) assert.ok(cats.has(c), 'category ' + c);
  const ids = new Set(), names = new Set();
  for (const a of A.ACHIEVEMENTS) {
    assert.ok(!ids.has(a.id), 'dup id ' + a.id); ids.add(a.id);
    assert.ok(!names.has(a.name), 'dup name ' + a.name); names.add(a.name);
    assert.ok(['bronz', 'gümüş', 'altın', 'platin'].includes(a.tier), a.id + ' tier');
    assert.ok(a.goal > 0 && Number.isFinite(a.goal), a.id + ' goal');
    assert.match(a.desc, /\d/, a.id + ' desc has a number');
    assert.ok(a.reward && Object.keys(a.reward).length, a.id + ' reward');
    if (a.hidden) assert.ok(a.hint, a.id + ' hint');
  }
  for (const t of ['bronz', 'gümüş', 'altın', 'platin']) assert.ok(A.ACHIEVEMENTS.some(a => a.tier === t), 'tier used ' + t);
  assert.ok(A.ACHIEVEMENTS.filter(a => a.hidden).length >= 15);
  assert.ok(Object.keys(A.GIZLI_COSTUME_ACH).length >= 33);
});

test('kill counter completes, claims once, grants rewards, emits achievementDone', () => {
  fresh();
  const evs = [];
  const stop = on('achievementDone', d => evs.push(d.id));
  for (let i = 0; i < 49; i++) emit('kill', { enemyId: 'm_x', side: 'enemy', kind: 'minion' });
  assert.deepEqual(A.achState('sav_kill_1'), { id: 'sav_kill_1', p: 49, goal: 50, done: false, claimed: false, hidden: false, revealed: true });
  assert.equal(A.claimAch('sav_kill_1'), null);
  assert.match(A.achLastError(), /49\/50/);
  emit('kill', { enemyId: 'b_x', side: 'enemy', kind: 'boss', boss: true });
  assert.ok(A.achState('sav_kill_1').done);
  assert.ok(A.achState('sav_boss_1').done);
  assert.ok(evs.includes('sav_kill_1') && evs.includes('sav_boss_1'));
  assert.ok(A.claimableCount() >= 2);
  const c0 = S().crystals, g0 = S().gold;
  const r = A.claimAch('sav_kill_1');
  assert.ok(r && r.gold > 0 && r.crystals > 0);
  assert.equal(S().crystals, c0 + r.crystals); assert.equal(S().gold, g0 + r.gold);
  assert.equal(A.claimAch('sav_kill_1'), null);
  assert.ok(A.achState('sav_kill_1').claimed);
  stop();
});

test('skill events deduped (battle.js + skills.js both emit)', () => {
  fresh();
  emit('heroUsedSkill', { heroId: 'vektor', skillId: 's1', ult: false });
  emit('heroUsedSkill', { heroId: 'vektor', skillId: 's1', idx: 0, ult: false, side: 'hero' });
  emit('heroUsedSkill', { heroId: 'vektor', skillId: 'u1', idx: 3, ult: true, side: 'hero' });
  assert.equal(A.statValue('skills'), 2);
  assert.equal(A.statValue('ults'), 1);
});

test('battle end: wins, flawless/solo hidden, per-hero & per-class, quit, reactions fallback', () => {
  fresh();
  emit('battleStart', { config: { mode: 'story' }, team: ['vektor'] });
  // reactions only reach reactionLog (nobody emits 'reaction')
  EL.reactionLog.push({ id: 'elektrosok', srcUnit: { side: 'hero' } }, { id: 'buhar', srcUnit: { side: 'hero' } }, { id: 'buhar', srcUnit: { side: 'enemy' } });
  const shared = { id: 'kara_yildiz', srcUnit: { side: 'hero' } };
  EL.reactionLog.push(shared); emit('reaction', shared); // same object via event + log → counted once
  emit('parry', { side: 'hero' });
  emit('battleEnd', { win: true, stars: 3, time: 12, kills: 5, damageDealt: 25000, bossDamage: 900, heroHpLeft: [1], quit: false, waves: 2, mode: 'story', team: ['vektor'] });
  assert.equal(A.statValue('wins'), 1);
  assert.equal(A.statValue('win_story'), 1);
  assert.equal(A.statValue('perfect'), 1);
  assert.equal(A.statValue('fastWins'), 1);
  assert.equal(A.statValue('fast15'), 1);
  assert.equal(A.statValue('waves'), 2);
  assert.equal(A.statValue('dmgMax'), 25000);
  assert.equal(A.statValue('reactions'), 3);
  assert.equal(A.statValue('rxDistinct'), 3);
  assert.equal(A.statValue('hw_vektor'), 1);
  assert.equal(A.statValue('cw_hiz'), 1);
  assert.equal(A.statValue('parryBattleMax'), 1);
  for (const id of ['gz_flawless', 'gz_solo', 'gz_blink', 'sav_dmgmax_1']) assert.ok(A.achState(id).done, id);
  // hidden rows: '???' before, name after completion
  const rows = A.achievementRows('Gizli');
  assert.equal(rows.find(r => r.id === 'gz_flawless').name, 'Dokunulmaz');
  const hiddenRow = rows.find(r => r.id === 'gz_ending');
  assert.equal(hiddenRow.name, '???'); assert.match(hiddenRow.desc, /^İpucu: /);
  assert.equal(rows[0].claimable, true, 'claimable first');
  // quit only counts as quit
  emit('battleStart', { config: { mode: 'tower' }, team: ['vektor'] });
  emit('battleEnd', { win: false, quit: true, damageDealt: 99999 });
  assert.equal(A.statValue('quits'), 1);
  assert.equal(A.statValue('battles'), 1);
});

test('hero win achievement grants that hero\'s gizli costume; titles', () => {
  fresh();
  A.bump('hw_sancak', 49);
  assert.ok(!A.achState('ust_hero_sancak').done);
  emit('battleStart', { config: { mode: 'arena' }, team: ['sancak', 'vektor'] });
  emit('battleEnd', { win: true, stars: 1, time: 80, damageDealt: 100, heroHpLeft: [0.3, 0], mode: 'arena', team: ['sancak', 'vektor'] });
  assert.ok(A.achState('ust_hero_sancak').done);
  const r = A.claimAch('ust_hero_sancak');
  assert.ok(r.costume && r.costume.hero === 'sancak');
  assert.ok(S().heroes.sancak.costumes.includes(r.costume.id));
  assert.equal(A.statValue('tier_gizli'), 1);
  assert.ok(A.achState('kos_gizli_1').done, 'costume tier achievement follows');
  // platinum ladder from save state (tower best) gives a title
  S().tower.best = 500; emit('loaded', S());
  assert.ok(A.achState('sav_tower_5').done);
  const r2 = A.claimAch('sav_tower_5');
  assert.equal(r2.title, 'Sonsuzluğun Zirvesi');
  assert.ok(A.titles().some(t => t.title === 'Sonsuzluğun Zirvesi'));
  assert.equal(A.currentTitle(), 'Sonsuzluğun Zirvesi');
  assert.equal(A.setTitle('Yok Böyle Unvan'), false);
  assert.equal(A.setTitle(null), true); assert.equal(A.currentTitle(), null);
  if (P.ownedTitles) assert.ok(P.ownedTitles().includes('Sonsuzluğun Zirvesi'), 'shared with economy titles');
  assert.equal(A.setTitle('Sonsuzluğun Zirvesi'), true); assert.equal(A.currentTitle(), 'Sonsuzluğun Zirvesi');
});

test('collection, story, explore, summon, costume events', () => {
  fresh();
  for (const id of ['g0001', 'g0002', 'g0003', 'titanx', 'volkar']) { const h = P.ensureHero(id); h.unlocked = true; emit('heroUnlocked', { id }); }
  assert.ok(A.statValue('unlocked') >= 5);
  assert.ok(A.achState('kol_hero_1').done);
  emit('summon', { count: 10, results: [{ id: 'g0005', rarity: 6 }, { id: 'g0006', rarity: 2 }] });
  assert.equal(A.statValue('summons'), 10); assert.ok(A.achState('gz_cosmicpull').done); assert.ok(A.achState('kol_summon_1').done);
  emit('missionCleared', { id: '7-1', stars: 3 }); emit('missionCleared', { id: '7-1', stars: 3 });
  assert.equal(A.statValue('missionsCleared'), 1); assert.equal(A.statValue('missions3'), 1);
  emit('endingReached', { saga: 'saga4', ending: 'A' });
  assert.ok(A.achState('hik_end_a').done && A.achState('hik_end_1').done);
  emit('missionRevealed', { id: 'h1' }); assert.ok(A.achState('hik_reveal_1').done);
  emit('exploreSecret', { map: 'metropol', id: 's1' }); emit('exploreChest', { map: 'yikik', id: 'c1' });
  assert.ok(A.achState('kes_secret_1').done && A.achState('kes_map_1').done);
  emit('questDone', { id: 'q1' }); assert.ok(A.achState('kes_quest_1').done);
  emit('costumeBought', { id: 'g0001', costume: 'gelismis' }); assert.ok(A.achState('kos_buy_1').done);
  emit('achStat', { stat: 'props', n: 25 }); assert.ok(A.achState('kes_prop_1').done);
  const comp = A.completion();
  assert.ok(comp.done > 5 && comp.total === A.ACHIEVEMENTS.length && comp.pct > 0);
  const all = A.claimAll();
  assert.ok(all && all.count === comp.done - comp.claimed);
  // claimed costumes can complete costume achievements → claim until nothing is left
  for (let i = 0; i < 5 && A.claimableCount(); i++) A.claimAll();
  assert.equal(A.claimableCount(), 0);
  assert.equal(A.claimAll(), null);
});

test('screen mounts with a stub DOM and claim button works', async () => {
  fresh();
  A.bump('kills', 50);
  class El {
    constructor() { this.children = []; this.className = ''; this.innerHTML = ''; this.listeners = {}; this.attrs = {}; this.style = {}; }
    appendChild(c) { this.children.push(c); return c; }
    addEventListener(n, f) { (this.listeners[n] ||= []).push(f); }
    setAttribute(k, v) { this.attrs[k] = v; } getAttribute(k) { return this.attrs[k]; }
    querySelector() { return null; } querySelectorAll() { return []; }
  }
  const prevDoc = globalThis.document;
  globalThis.document = { createElement: () => new El(), createTextNode: (t) => ({ t }), head: new El(), querySelectorAll: () => [] };
  try {
    const box = new El();
    A.ACH_SCREEN.mount(box, { cat: 'Savaş' });
    const root = box.children[0];
    assert.match(root.innerHTML, /Başarımlar/);
    assert.match(root.innerHTML, /data-act="claim" data-v="sav_kill_1"/);
    assert.match(root.innerHTML, /Tümünü Topla/);
    const btn = new El(); btn.attrs = { 'data-act': 'claim', 'data-v': 'sav_kill_1' };
    for (const f of root.listeners.click) f({ target: { closest: () => btn } });
    assert.ok(A.achState('sav_kill_1').claimed);
    const tab = new El(); tab.attrs = { 'data-act': 'cat', 'data-v': 'Gizli' };
    for (const f of root.listeners.click) f({ target: { closest: () => tab } });
    assert.match(root.innerHTML, /\?\?\?/);
    assert.match(root.innerHTML, /İpucu:/);
    A.ACH_SCREEN.unmount();
  } finally { if (prevDoc === undefined) delete globalThis.document; else globalThis.document = prevDoc; }
});
