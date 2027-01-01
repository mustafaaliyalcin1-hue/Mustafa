// node --test test/saga3.test.mjs — data integrity of Saga 3 "Boyut Yarığı"
import test from 'node:test';
import assert from 'node:assert/strict';
import { SAGA, NPCS, MISSIONS3, SAGA_UNLOCK } from '../src/story/saga3.js';
import * as EN from '../src/models/enemies.js';
import * as HR from '../src/data/heroes.js';

const ARENAS = new Set(['sehir', 'ussu', 'buzul', 'volkan', 'uzay', 'orman', 'zaman', 'hiclik', 'kule', 'arena',
  'gemi', 'lab', 'harabe', 'gezegen', 'tapinak', 'kozmos', 'kapi', 'savas', 'kristalg', 'karadelik']);
const TYPES = new Set(['battle', 'multi', 'boss', 'hero_quest', 'choice', 'explore', 'defense', 'escort', 'survival']);
const CLS = new Set(['kozmik', 'tanrisal', 'efsanevi', 'superguclu', 'teknolojik', 'buyucu', 'mutant', 'uzayli', 'boyutlar', 'savasci', 'destek', 'hiz']);
const COND_KEYS = new Set(['all', 'any', 'not', 'cleared', 'stars', 'flag', 'hero', 'heroStars', 'cls', 'power', 'level', 'achievement', 'item', 'mastery', 'saga']);
const MOD_KEYS = new Set(['enemyHp', 'enemyAtk', 'enemyDef', 'enemySpd', 'heroHp', 'heroAtk']);
const missions = SAGA.chapters.flatMap(c => c.missions);
const enemyOk = (id) => !!(EN.enemyDef?.(id) && (EN.ALL_ENEMIES ? EN.ALL_ENEMIES[id] : true)) || !!EN.ENEMIES?.[id];
const heroOk = (id) => !!HR.HERO?.[id];

function walkCond(c, fn) {
  if (!c || typeof c !== 'object') return;
  fn(c);
  for (const k of ['all', 'any']) if (c[k]) for (const x of c[k]) walkCond(x, fn);
  if (c.not) walkCond(c.not, fn);
}
function allLines() {
  const out = [];
  for (const ch of SAGA.chapters) {
    out.push(...ch.intro, ...ch.outro);
    for (const m of ch.missions) for (const s of m.cutscene?.shots || []) out.push(...s.lines);
  }
  for (const e of Object.values(SAGA.endings)) out.push(...e.lines);
  return out;
}

test('shape: 8 chapters × 8-10 missions, id pattern, unique', () => {
  assert.equal(SAGA.id, 'saga3'); assert.equal(SAGA.name, 'Boyut Yarığı');
  assert.equal(SAGA.chapters.length, 8);
  const ids = new Set();
  SAGA.chapters.forEach((ch, ci) => {
    assert.ok(ch.missions.length >= 8 && ch.missions.length <= 10, ch.id + ' count ' + ch.missions.length);
    assert.ok(ch.name && ch.intro.length && ch.outro.length && ARENAS.has(ch.arena));
    ch.missions.forEach((m, mi) => {
      assert.equal(m.id, `s3-${ci + 1}-${mi + 1}`);
      assert.ok(!ids.has(m.id)); ids.add(m.id);
      assert.ok(TYPES.has(m.type), m.id + ' type');
      assert.ok(m.name && m.desc && m.desc.length > 20, m.id + ' text');
      assert.ok(m.stages.length >= 1);
      assert.ok(m.energy > 0 && m.recPower > 0);
      assert.ok(m.rewards.first && m.rewards.repeat && m.rewards.first.gold > m.rewards.repeat.gold);
      assert.equal(m.stars3.length, 3);
      assert.equal(MISSIONS3[m.id], m);
    });
  });
  assert.ok(missions.length >= 70, 'total ' + missions.length);
  assert.deepEqual(SAGA.unlock, { any: [{ cleared: 's2-4-8' }, { cleared: 's2-4-9' }] });
  assert.deepEqual(SAGA_UNLOCK, SAGA.unlock);
});

test('stages: arenas, enemies (+alt), enemy heroes, modifiers, level ramp 60 → 110', () => {
  let minLv = 999, maxLv = 0;
  SAGA.chapters.forEach((ch, ci) => {
    let chMin = 999;
    for (const m of ch.missions) for (const s of m.stages) {
      assert.ok(ARENAS.has(s.arena), m.id + ' arena ' + s.arena);
      assert.ok(s.enemyLevel >= 60 && s.enemyLevel <= 110, m.id + ' lv ' + s.enemyLevel);
      minLv = Math.min(minLv, s.enemyLevel); maxLv = Math.max(maxLv, s.enemyLevel); chMin = Math.min(chMin, s.enemyLevel);
      assert.ok(['kill', 'survive', 'boss'].includes(s.objective));
      if (s.objective === 'survive') assert.ok(s.timeLimit > 0, m.id + ' survive needs timeLimit');
      if (s.objective === 'boss') assert.ok(s.waves.some(w => w.boss), m.id + ' boss stage without boss');
      assert.ok(s.waves.length || s.enemyHeroes?.length, m.id + ' empty stage');
      for (const wv of s.waves) {
        for (const e of wv.enemies) {
          assert.ok(enemyOk(e.id), m.id + ' enemy ' + e.id);
          if (e.alt) assert.ok(EN.ENEMIES[e.alt], 'alt ' + e.alt);
          assert.ok(e.count >= 1 && e.count <= 8);
        }
        if (wv.boss) {
          assert.ok(enemyOk(wv.boss.id), m.id + ' boss ' + wv.boss.id);
          assert.equal(EN.enemyDef(wv.boss.id).kind, 'boss');
          assert.ok(wv.boss.level <= 110 && !('lvAdd' in wv.boss));
        }
      }
      for (const h of s.enemyHeroes || []) assert.ok(heroOk(h.heroId) && h.level <= 110 && h.stars >= 1, m.id + ' enemyHero ' + h.heroId);
      for (const k of Object.keys(s.modifiers || {})) assert.ok(MOD_KEYS.has(k), m.id + ' modifier ' + k);
    }
    if (ci > 0) assert.ok(chMin >= 60 + ci * 5, ch.id + ' ramps');
  });
  assert.equal(minLv, 60); assert.equal(maxLv, 110);
  const kara = missions.find(m => m.stages.some(s => s.waves.some(w => w.boss?.id === 'b2_kara_sancak')));
  assert.ok(kara, 'b2_kara_sancak boss is used');
  assert.ok(missions.filter(m => m.stages.some(s => s.enemyHeroes?.length)).length >= 12, 'many mirror-hero battles');
  assert.ok(missions.filter(m => m.stages.length >= 3).length >= 6, 'cosmic multi-stage battles');
});

test('conditions reference real missions/flags/heroes; flags are settable', () => {
  const settable = new Set();
  for (const m of missions) {
    for (const f of m.setFlags || []) settable.add(f);
    for (const o of m.choice?.options || []) settable.add(o.flag);
  }
  for (const m of missions) {
    for (const c of [m.unlock, m.reveal]) walkCond(c, (x) => {
      for (const k of Object.keys(x)) assert.ok(COND_KEYS.has(k), m.id + ' cond key ' + k);
      if (x.cleared) assert.ok(MISSIONS3[x.cleared] || /^s2-4-(8|9)$/.test(x.cleared), m.id + ' cleared ' + x.cleared);
      if (x.flag) assert.ok(settable.has(x.flag), m.id + ' unsettable flag ' + x.flag);
      if (x.stars) assert.ok(MISSIONS3[x.stars.id] && x.stars.n >= 1 && x.stars.n <= 3);
      if (x.hero) assert.ok(heroOk(x.hero));
      if (x.heroStars) assert.ok(heroOk(x.heroStars.id));
      if (x.cls) assert.ok(CLS.has(x.cls.id));
      if (x.item) assert.ok(x.item.id && x.item.n > 0);
    });
    assert.ok(m.unlock, m.id + ' unlock');
    if (m.hidden) assert.ok(m.reveal, m.id + ' hidden needs reveal');
    if (m.requires) {
      for (const h of m.requires.heroes || []) assert.ok(heroOk(h), m.id + ' requires ' + h);
      for (const c of m.requires.cls || []) assert.ok(CLS.has(c), m.id + ' cls ' + c);
    }
    if (m.type === 'choice') {
      assert.ok(m.choice?.prompt && m.choice.options.length >= 2);
      for (const o of m.choice.options) assert.ok(o.text && o.flag && o.desc);
    }
  }
  // requirement variety
  assert.ok(missions.some(m => m.requires?.heroes?.includes('vektor') && m.requires.heroes.includes('vektor99')));
  assert.ok(missions.filter(m => m.requires?.cls).length >= 3);
  assert.ok(missions.filter(m => m.requires?.minPower).length >= 2);
  assert.ok(missions.filter(m => m.hidden).length >= 8);
});

test('alliances unlock real, distinct generated heroes', () => {
  const ids = missions.map(m => m.rewards.first.unlockHero).filter(Boolean);
  assert.ok(ids.length >= 8);
  assert.equal(new Set(ids).size, ids.length);
  for (const id of ids) {
    assert.match(id, /^g\d{4}$/);
    const n = +id.slice(1); assert.ok(n >= 1 && n <= 2000);
    if (HR.HERO) assert.ok(HR.HERO[id]?.gen, id + ' exists in registry');
  }
});

test('dialogue speakers & cutscene actors resolve', () => {
  const who = (id) => id === 'anlatici' || !!NPCS[id] || heroOk(id) || enemyOk(id);
  for (const l of allLines()) { assert.ok(who(l.who), 'speaker ' + l.who); assert.ok(l.text.length > 3); if (l.side) assert.ok(['L', 'R'].includes(l.side)); }
  for (const n of Object.values(NPCS)) {
    assert.ok(n.name && n.desc && n.color);
    if (n.hero) assert.ok(heroOk(n.hero), 'npc hero ' + n.hero);
    if (n.becomes) assert.ok(enemyOk(n.becomes));
  }
  let cuts = 0;
  for (const m of missions) {
    const cs = m.cutscene; if (!cs) continue; cuts++;
    assert.ok(ARENAS.has(cs.arena));
    for (const a of cs.actors) { assert.ok(heroOk(a.id) || enemyOk(a.id), m.id + ' actor ' + a.id); assert.equal(a.pos.length, 2); }
    for (const s of cs.shots) {
      assert.equal(s.cam.from.length, 3); assert.equal(s.cam.look.length, 3); assert.ok(s.cam.dur > 0);
      for (const k of Object.keys(s.anims || {})) assert.ok(+k < cs.actors.length, m.id + ' anim actor idx');
    }
  }
  assert.ok(cuts >= 25, 'cutscenes ' + cuts);
});

test('endings & reachability for every choice combination', () => {
  assert.deepEqual(Object.keys(SAGA.endings).sort(), ['A', 'B', 'gizli']);
  for (const [k, e] of Object.entries(SAGA.endings)) {
    assert.equal(MISSIONS3[e.mission]?.ending, k);
    assert.ok(e.lines.length && e.name && e.desc);
  }
  const everReached = new Set();
  const combos = [];
  for (const a of ['s3_sancak_guven', 's3_sancak_suphe']) for (const b of ['s3_kurtar_buz', 's3_kurtar_oyuncak']) for (const c of ['s3_affet', 's3_muhur']) combos.push([a, b, c]);
  for (const combo of combos) {
    const clearedSet = new Set(['s2-4-8']); const flags = new Set();
    const ev = (c) => {
      if (!c) return true;
      if (c.all) return c.all.every(ev);
      if (c.any) return c.any.some(ev);
      if (c.not) return !ev(c.not);
      if (c.cleared) return clearedSet.has(c.cleared);
      if (c.flag) return flags.has(c.flag);
      return true;                                       // stars/power/hero/item: assume player grinds them
    };
    let progress = true;
    while (progress) {
      progress = false;
      for (const m of missions) {
        if (clearedSet.has(m.id) || !ev(m.unlock) || (m.hidden && !ev(m.reveal))) continue;
        clearedSet.add(m.id); everReached.add(m.id); progress = true;
        for (const f of m.setFlags || []) flags.add(f);
        if (m.choice) { const opt = m.choice.options.find(o => combo.includes(o.flag)); assert.ok(opt, m.id + ' choice'); flags.add(opt.flag); }
      }
    }
    const buz = combo.includes('s3_kurtar_buz');
    assert.equal(clearedSet.has('s3-8-7'), buz, 'ending A reachable iff Donmuş saved');
    assert.equal(clearedSet.has('s3-8-8'), !buz, 'ending B reachable iff Oyuncak saved');
    assert.equal(clearedSet.has('s3-8-9'), combo.includes('s3_affet'), 'hidden ending needs forgiveness');
  }
  for (const m of missions) assert.ok(everReached.has(m.id), m.id + ' unreachable in every branch');
});
