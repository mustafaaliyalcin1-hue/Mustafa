// node --test test/quests.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import * as Q from '../src/explore/quests.js';
import { ROSTER } from '../src/data/roster.js';
import { ITEMS } from '../src/data/economy.js';

const HERO_IDS = new Set(ROSTER.map(r => r.id));
const MAP_OF = (id) => {
  const [g, n] = id.split('_'); const k = +n;
  if (g === 'qa') return k <= 8 ? 'metropol' : 'yikik';
  if (g === 'qb') return k <= 8 ? 'istasyon' : 'gemi_ic';
  return k <= 6 ? 'gezegen_x' : k <= 11 ? 'tapinak_k' : 'kozmik_b';
};
const BANNED = /marvel|avenger|spider|örümcek adam|iron ?man|hulk|thor\b|batman|superman|thanos|wolverine|x-men|loki/i;

test('≥45 quests, exact id set qa/qb/qc 1..16, valid maps', () => {
  assert.ok(Q.SIDE_QUESTS.length >= 45);
  const ids = Q.SIDE_QUESTS.map(q => q.id);
  assert.equal(new Set(ids).size, ids.length, 'unique ids');
  for (const g of ['qa', 'qb', 'qc']) for (let i = 1; i <= 16; i++) assert.ok(Q.QUEST[`${g}_${i}`], `${g}_${i}`);
  for (const q of Q.SIDE_QUESTS) {
    assert.ok(Q.QUEST_MAPS.includes(q.map), q.id);
    assert.equal(q.map, MAP_OF(q.id), q.id + ' map');
  }
  for (const m of Q.QUEST_MAPS) assert.ok(Q.questsForMap(m).length >= 5, m);
});

test('schema: steps, rewards, text', () => {
  const TYPES = ['go', 'collect', 'defeat', 'talk', 'escort', 'photo'];
  for (const q of Q.SIDE_QUESTS) {
    assert.ok(q.name && q.giver, q.id);
    assert.ok(q.intro.length >= 1 && q.outro.length >= 1 && q.intro.every(l => typeof l === 'string' && l.length > 5), q.id);
    assert.ok(q.steps.length >= 1);
    for (const s of q.steps) {
      assert.ok(TYPES.includes(s.type), q.id + ' ' + s.type);
      assert.ok(typeof s.target === 'string' && s.target.length, q.id);
      assert.ok(Number.isInteger(s.count) && s.count >= 1 && s.count <= 3, q.id);
      assert.ok(s.text && s.text.length > 5, q.id);
    }
    const r = q.rewards;
    assert.ok(r.gold > 0 || r.crystals > 0, q.id);
    for (const it of Object.keys(r.items || {})) assert.ok(ITEMS[it], q.id + ' item ' + it);
    for (const h of Object.keys(r.shards || {})) {
      const gen = /^g(\d{4})$/.exec(h);
      assert.ok(HERO_IDS.has(h) || (gen && +gen[1] >= 1 && +gen[1] <= 2000), q.id + ' shard ' + h);
    }
    const all = JSON.stringify(q);
    assert.ok(!BANNED.test(all), q.id + ' franchise name');
    if (q.chain) assert.ok(Q.QUEST[q.chain], q.id + ' chain');
    if (q.hidden) assert.ok(q.reveal, q.id + ' hidden needs reveal');
  }
});

test('chains', () => {
  assert.ok(Q.QUEST_CHAINS_SIDE.length >= 6);
  for (const c of Q.QUEST_CHAINS_SIDE) {
    assert.ok(c.quests.length >= 2 && c.name);
    for (let i = 1; i < c.quests.length; i++) assert.equal(Q.QUEST[c.quests[i - 1]].chain, c.quests[i]);
  }
});

test('pickQuestFor: npc questId match, chain hand-over, fallback', () => {
  let s = Q.newQuestState();
  assert.equal(Q.pickQuestFor('metropol', 'npc_qa_3', s).id, 'qa_3');
  assert.equal(Q.pickQuestFor('metropol', { id: 'x', data: { questId: 'qa_5' } }, s).id, 'qa_5');
  assert.equal(Q.pickQuestFor('metropol', { questId: 'qa_12' }, s).id, 'qa_12'); // map-agnostic id match
  assert.equal(Q.pickQuestFor('metropol', 'satici', s).id, 'qa_1');
  s = Q.acceptQuest(s, 'qa_1', 'satici');
  assert.equal(Q.pickQuestFor('metropol', 'satici', s).id, 'qa_1', 'assigned npc keeps quest');
  assert.equal(Q.pickQuestFor('metropol', 'baska', s).id, 'qa_2');
  assert.equal(Q.questStatus(s, 'qa_7'), 'hidden');
  s = { ...s, done: { ...s.done, qa_6: true } };
  assert.equal(Q.questStatus(s, 'qa_7'), 'open');
  assert.equal(Q.pickQuestFor('metropol', 'npc_qa_6', s).id, 'qa_7');
  assert.equal(Q.pickQuestFor('nowhere', 'x', s), null);
});

test('questProgress: full run of qa_2 with only collect + talk events, purity', () => {
  let s = Q.questProgress(Q.newQuestState(), { type: 'accept', target: 'qa_2', npc: 'npc_baran', map: 'metropol' });
  assert.equal(Q.questStatus(s, 'qa_2'), 'active');
  const frozen = JSON.stringify(s);
  const s2 = Q.questProgress(s, { type: 'collect', target: 'm_secret_3', map: 'metropol' });
  assert.equal(JSON.stringify(s), frozen, 'input not mutated');
  assert.equal(s2.active.qa_2.step, 2, 'go+collect filled by one secret');
  assert.deepEqual(s2.justAdvanced, ['qa_2']);
  const s3 = Q.questProgress(s2, { type: 'chest', target: 'c1', map: 'yikik' });
  assert.equal(s3.active.qa_2.step, 2, 'other map ignored');
  const s4 = Q.questProgress(s3, { type: 'talk', target: 'npc_random', map: 'metropol' });
  assert.equal(s4.active.qa_2.step, 2, 'wrong npc');
  const s5 = Q.questProgress(s4, { type: 'talk', target: 'npc_baran', map: 'metropol' });
  assert.equal(Q.questStatus(s5, 'qa_2'), 'done');
  assert.deepEqual(s5.justCompleted, ['qa_2']);
  assert.equal(s5.stats.secrets, 1);
  assert.equal(s5.stats.chests, 1);
});

test('counts, poiType, defeat portal, npc vs giver, hidden reveal by stats', () => {
  let s = Q.acceptQuest(Q.newQuestState(), 'qa_1', 'npc_qa_1');
  s = Q.questProgress(s, { type: 'collect', target: 'p17', poiType: 'chest' });
  assert.equal(Q.stepText(s, 'qa_1'), 'Şehirdeki 2 sandığı aç (1/2)');
  s = Q.questProgress(s, { type: 'collect', target: 'sandik_9' });
  s = Q.questProgress(s, { type: 'talk', target: 'npc_qa_1' });
  assert.equal(Q.questStatus(s, 'qa_1'), 'done');

  s = Q.acceptQuest(s, 'qa_6', 'npc_qa_6');
  s = Q.questProgress(s, { type: 'secret', target: 'gizli_1' });
  s = Q.questProgress(s, { type: 'talk', target: 'npc_qa_6' }); // giver doesn't count as "npc"
  assert.equal(Q.currentStep(s, 'qa_6').index, 1);
  s = Q.questProgress(s, { type: 'talk', target: 'npc_esnaf' });
  s = Q.questProgress(s, { type: 'talk', questId: 'qa_6', target: 'whatever' });
  assert.equal(Q.questStatus(s, 'qa_6'), 'done');

  s = Q.acceptQuest(s, 'qa_3');
  s = Q.questProgress(s, { type: 'defeat', target: 'p_battle_2' });
  assert.equal(Q.currentStep(s, 'qa_3').index, 1);

  assert.equal(Q.questStatus(s, 'qa_13'), 'hidden');
  s = Q.questProgress(s, { type: 'collect', target: 'x', poiType: 'secret' });
  s = Q.questProgress(s, { type: 'collect', target: 'y', poiType: 'secret' });
  assert.equal(Q.questStatus(s, 'qa_13'), 'open');
  const noop = Q.questProgress(s, { type: 'dance' });
  assert.deepEqual(noop.active, s.active);
  assert.equal(Q.questStatus(Q.acceptQuest(Q.newQuestState(), 'qa_8'), 'qa_8'), 'hidden', 'hidden cannot be accepted');
});

test('every quest is completable with generic engine events', () => {
  const evFor = (step, giverNpc) => {
    switch (step.target) {
      case 'any_chest': return { type: 'collect', target: 'chest_x', poiType: 'chest' };
      case 'any_secret': return { type: 'collect', target: 'secret_x', poiType: 'secret' };
      case 'any_lore': return { type: 'read', target: 'lore_x', poiType: 'lore' };
      case 'portal': return { type: step.type === 'defeat' ? 'defeat' : 'go', target: 'portal_x', poiType: 'portal' };
      case 'giver': return { type: 'talk', target: giverNpc, poiType: 'npc' };
      case 'npc': return { type: 'talk', target: 'npc_other', poiType: 'npc' };
      default: return { type: step.type, target: step.target };
    }
  };
  for (const q of Q.SIDE_QUESTS) {
    let s = { ...Q.newQuestState(), done: Object.fromEntries(Q.SIDE_QUESTS.filter(x => x.id !== q.id).map(x => [x.id, true])),
      stats: { secrets: 9, chests: 9 } };
    const npc = 'npc_' + q.id;
    s = Q.questProgress(s, { type: 'accept', target: q.id, npc, map: q.map });
    let guard = 0;
    while (Q.questStatus(s, q.id) === 'active' && guard++ < 30) {
      s = Q.questProgress(s, { ...evFor(Q.currentStep(s, q.id), npc), map: q.map });
    }
    assert.equal(Q.questStatus(s, q.id), 'done', q.id);
  }
  const sum = Q.mapQuestSummary('metropol', Q.newQuestState());
  assert.equal(sum.total, 8);
  assert.ok(Q.questLines('qa_1')[0].who === 'Kurye Selin');
});
