// node --test test/heroquests.test.mjs — data validation for src/story/heroquests.js
import test from 'node:test';
import assert from 'node:assert/strict';
import * as HQ from '../src/story/heroquests.js';
import { ROSTER } from '../src/data/roster.js';
import * as Reg from '../src/data/heroes.js';
import * as En from '../src/models/enemies.js';
import * as Prog from '../src/meta/progression.js';
import { CLASS_IDS } from '../src/data/classmap.js';

const V1_ARENAS = ['sehir', 'ussu', 'buzul', 'volkan', 'uzay', 'orman', 'zaman', 'hiclik', 'kule', 'arena'];
const V2_ARENAS = ['gemi', 'lab', 'harabe', 'gezegen', 'tapinak', 'kozmos', 'kapi', 'savas', 'kristalg', 'karadelik'];
const TYPES = ['battle', 'multi', 'boss', 'hero_quest', 'choice', 'explore', 'defense', 'escort', 'survival'];
const EXPRS = ['neutral', 'angry', 'shout', 'smile', 'hurt', 'focus', 'surprised', 'smirk'];
const enemyOk = (id) => !!(En.enemyDef?.(id) || En.ALL_ENEMIES?.[id] || En.ENEMIES?.[id]);
const heroOk = (id) => !!Reg.HERO[id];
const ROSTER_IDS = ROSTER.map(r => r.id);

function checkStage(st, where) {
  assert.ok([...V1_ARENAS, ...V2_ARENAS].includes(st.arena), `${where}: arena ${st.arena}`);
  assert.ok(V1_ARENAS.includes(st.arenaAlt), `${where}: arenaAlt ${st.arenaAlt}`);
  assert.ok(['kill', 'survive', 'boss'].includes(st.objective), `${where}: objective`);
  assert.ok(Number.isFinite(st.enemyLevel) && st.enemyLevel >= 1 && st.enemyLevel <= 120, `${where}: enemyLevel`);
  assert.ok(Array.isArray(st.waves) && st.waves.length >= 1, `${where}: waves`);
  for (const w of st.waves) {
    for (const e of w.enemies || []) {
      assert.ok(enemyOk(e.id), `${where}: unknown enemy ${e.id}`);
      assert.ok(e.count >= 1 && e.count <= 8 && e.level >= 1, `${where}: enemy count/level`);
    }
    if (w.boss) { assert.ok(enemyOk(w.boss.id), `${where}: unknown boss ${w.boss.id}`); assert.equal(En.enemyDef?.(w.boss.id)?.kind ?? 'boss', 'boss'); }
  }
  if (st.objective === 'boss') assert.ok(st.waves.some(w => w.boss), `${where}: boss objective without boss`);
  if (st.objective === 'survive') assert.ok(st.timeLimit >= 30, `${where}: survival needs timeLimit`);
  for (const eh of st.enemyHeroes || []) assert.ok(heroOk(eh.heroId), `${where}: enemy hero ${eh.heroId}`);
}
function checkLines(ls, where) {
  assert.ok(Array.isArray(ls) && ls.length >= 1, `${where}: lines`);
  for (const l of ls) {
    assert.ok(typeof l.text === 'string' && l.text.length > 3, `${where}: text`);
    assert.ok(l.who === 'anlatici' || heroOk(l.who) || enemyOk(l.who), `${where}: who ${l.who}`);
    if (l.expr) assert.ok(EXPRS.includes(l.expr), `${where}: expr ${l.expr}`);
  }
}
function checkCutscene(c, where) {
  assert.ok(c && Array.isArray(c.actors) && c.actors.length >= 1 && Array.isArray(c.shots) && c.shots.length >= 1, `${where}: cutscene`);
  assert.ok(V1_ARENAS.includes(c.arenaAlt));
  for (const a of c.actors) {
    assert.ok(heroOk(a.id) || enemyOk(a.id), `${where}: actor ${a.id}`);
    assert.ok(a.pos.length === 2 && a.pos.every(Number.isFinite) && Number.isFinite(a.facing), `${where}: actor pos`);
  }
  for (const s of c.shots) {
    for (const k of ['from', 'to', 'look']) assert.ok(s.cam[k].length === 3 && s.cam[k].every(Number.isFinite), `${where}: cam.${k}`);
    assert.ok(s.cam.dur > 0);
    checkLines(s.lines, where + ' shot');
    for (const idx of Object.keys(s.anims || {})) assert.ok(c.actors[+idx], `${where}: anim idx`);
  }
}
function checkRewards(rw, where) {
  const n = Prog.normalize?.(rw);
  if (n) {
    if (rw.items) assert.deepEqual(Object.keys(n.items || {}).sort(), Object.keys(rw.items).sort(), `${where}: item ids`);
    if (rw.shards) assert.deepEqual(Object.keys(n.shards || {}).sort(), Object.keys(rw.shards).sort(), `${where}: shard ids`);
  }
  assert.ok(rw.gold > 0 && rw.xp > 0, `${where}: gold/xp`);
}

test('HERO_QUESTS saga: 33 chapters, one per hand-made hero', () => {
  const S = HQ.HERO_QUESTS;
  assert.equal(S.id, 'kahraman');
  assert.equal(S.name, 'Kahraman Hikâyeleri');
  assert.ok(S.desc && S.color && S.unlock);
  assert.equal(S.chapters.length, 33);
  assert.deepEqual(S.chapters.map(c => c.hero).sort(), ROSTER_IDS.slice().sort());
});

test('hero quest chapters & missions are well-formed', () => {
  let total = 0;
  for (const ch of HQ.HERO_QUESTS.chapters) {
    const h = ch.hero;
    assert.ok(ch.name && ch.intro.length && ch.outro.length, h);
    checkLines(ch.intro, h); checkLines(ch.outro, h);
    assert.ok(ch.missions.length >= 3 && ch.missions.length <= 5, `${h}: ${ch.missions.length} missions`);
    total += ch.missions.length;
    let prevL = 0;
    ch.missions.forEach((m, i) => {
      const where = m.id;
      assert.equal(m.id, `hq-${h}-${i + 1}`);
      assert.ok(TYPES.includes(m.type), where);
      assert.ok(m.name && m.desc && m.desc.length > 20, where);
      assert.deepEqual(m.requires.heroes, [h]);
      assert.ok(m.energy > 0 && m.recPower > 0, where);
      for (const st of m.stages) checkStage(st, where);
      assert.ok(m.enemyLevel > prevL, `${where}: level ramps`); prevL = m.enemyLevel;
      checkLines(m.dialogue, where);
      checkRewards(m.rewards.first, where); checkRewards(m.rewards.repeat, where);
      assert.ok(m.rewards.first.shards[h] > 0, `${where}: hero shards`);
      assert.equal(m.stars3.length, 3);
      if (i === 0) assert.deepEqual(m.unlock, { hero: h });
      else {
        assert.equal(m.unlock.all[0].cleared, `hq-${h}-${i}`);
        const hs = m.unlock.all.find(c => c.heroStars);
        assert.equal(hs.heroStars.id, h);
        assert.equal(hs.heroStars.n, i + 1, `${where}: rising stars`);
        assert.ok(m.unlock.all.some(c => c.level > 0), `${where}: level cond`);
      }
      const last = i === ch.missions.length - 1;
      if (i === 0 || last) checkCutscene(m.cutscene, where);
      if (last) {
        assert.deepEqual(m.rewards.first.costume, { hero: h, tier: 'gizli' });
        assert.equal(m.type, 'boss');
        assert.equal(HQ.finalQuestOf(h), m.id);
      } else assert.equal(m.rewards.first.costume, undefined);
      if (m.rivals) assert.ok(m.stages.some(s => s.enemyHeroes?.length), `${where}: rivals in stage`);
    });
    assert.ok(ch.missions.some(m => m.cutscene.actors.some(a => a.id === h)));
  }
  assert.ok(total >= 120, 'total hero-quest missions ' + total);
});

test('QUEST_CHAINS: 12 class chains, 6 missions, final unlocks first generated hero', () => {
  const C = HQ.QUEST_CHAINS;
  assert.ok(Array.isArray(C));
  assert.equal(C.length, 12);
  assert.equal(C.chapters, C);
  assert.ok(C.id && C.name && C.unlock);
  assert.deepEqual(C.map(c => c.cls).sort(), CLASS_IDS.slice().sort());
  assert.equal(HQ.CLASS_QUESTS.chapters.length, 12);
  for (const ch of C) {
    const expect = Reg.heroesByClass(ch.cls).find(h => h.gen)?.id;
    assert.ok(expect && /^g\d{4}$/.test(expect));
    assert.equal(ch.unlockHero, expect, ch.cls);
    assert.equal(HQ.CHAIN_UNLOCKS[ch.cls], expect);
    assert.equal(ch.unlockHeroName, Reg.HERO[expect].name);
    assert.ok(typeof ch.title === 'string' && ch.title.includes(Reg.HERO[expect].name), 'title names the hero');
    assert.ok(heroOk(ch.mentor) && Reg.HERO[ch.mentor].cls === ch.cls, `${ch.cls}: mentor is of the class`);
    assert.equal(ch.missions.length, 6);
    ch.missions.forEach((m, i) => {
      const where = m.id;
      assert.equal(m.id, `cq-${ch.cls}-${i + 1}`);
      assert.deepEqual(m.requires.cls, [ch.cls]);
      assert.ok(TYPES.includes(m.type));
      for (const st of m.stages) checkStage(st, where);
      checkLines(m.dialogue, where);
      checkRewards(m.rewards.first, where); checkRewards(m.rewards.repeat, where);
      assert.ok(m.unlock.all.some(c => c.cls?.id === ch.cls), where);
      if (i > 0) assert.equal(m.unlock.all[0].cleared, `cq-${ch.cls}-${i}`);
      const last = i === 5;
      if (i === 0 || last) checkCutscene(m.cutscene, where);
      if (last) {
        assert.equal(m.rewards.first.unlockHero, expect);
        assert.ok(m.stages.some(s => s.enemyHeroes?.some(e => e.heroId === expect)), 'final duel vs the legend');
      } else assert.equal(m.rewards.first.unlockHero, undefined);
    });
  }
});

test('mission ids unique, lookup tables complete', () => {
  const ids = HQ.ALL_QUEST_MISSIONS.map(m => m.id);
  assert.equal(new Set(ids).size, ids.length);
  assert.equal(ids.length, HQ.HERO_QUESTS.chapters.reduce((a, c) => a + c.missions.length, 0) + 72);
  for (const id of ids) assert.equal(HQ.QUEST_MISSION[id].id, id);
  assert.equal(HQ.heroQuestChapter('titanx').hero, 'titanx');
  assert.equal(HQ.heroQuestChapter('nope'), null);
  assert.equal(HQ.chainOf('hiz').cls, 'hiz');
});

test('content is original Turkish text (no franchise names)', () => {
  const banned = /marvel|avenger|iron ?man|thor|hulk|spider|thanos|loki|batman|superman|wolverine|galactus|doctor strange/i;
  const txt = JSON.stringify([HQ.HERO_QUESTS, HQ.CLASS_QUESTS]);
  assert.ok(!banned.test(txt));
  assert.ok(/[ğüşıöçİ]/.test(txt));
});
