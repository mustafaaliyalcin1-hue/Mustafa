// node --test test/hidden.test.mjs — hidden missions (agent "hidden") loaded through the real story engine.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as SV from '../src/core/save.js';
import * as P from '../src/meta/progression.js';
import * as HD from '../src/data/heroes.js';
import * as En from '../src/models/enemies.js';
import * as AR from '../src/models/arenaRegistry.js';
import * as ACH from '../src/meta/achievements.js';
import * as E from '../src/story/engine.js';
import * as H from '../src/story/hidden.js';

await E.ready;
const IDS = H.HIDDEN_LIST.map(m => m.id);
const ALL = () => E.ALL_SAGAS.flatMap(s => s.chapters.flatMap(c => c.missions));
const ARENAS = new Set((Array.isArray(AR.ALL_ARENAS) ? AR.ALL_ARENAS : Object.keys(AR.ALL_ARENAS || {})).map(a => a?.id || a));
const ACH_IDS = new Set((Array.isArray(ACH.ACHIEVEMENTS) ? ACH.ACHIEVEMENTS : Object.values(ACH.ACHIEVEMENTS || {})).map(a => a.id));
const CLASS_IDS = new Set((HD.CLASS_LIST || []).map(c => c?.id || c).concat(Object.keys(HD.CLASSES || {})));
const enemyOk = (id) => !!(En.ALL_ENEMIES?.[id] || En.enemyDef?.(id));

function flagsSetEverywhere() {
  const out = new Set();
  for (const m of ALL()) {
    for (const f of [].concat(m.setFlags || [])) typeof f === 'string' ? out.add(f) : Object.keys(f || {}).forEach(k => out.add(k));
    for (const o of m.choice?.options || []) if (o.flag) out.add(o.flag);
  }
  return out;
}
/** Every leaf of a Cond → [key, value]. */
function leaves(c, out = []) {
  if (!c || typeof c !== 'object') return out;
  if (Array.isArray(c)) { c.forEach(x => leaves(x, out)); return out; }
  for (const [k, v] of Object.entries(c)) {
    if (k === 'all' || k === 'any') leaves(v, out);
    else if (k === 'not') leaves(v, out);
    else out.push([k, v]);
  }
  return out;
}

function fresh() { SV.reset(); P.newGame(); E.__setHooks({}); }

test('≥30 hidden missions, indexed into the gizli saga (kind hidden)', () => {
  assert.ok(IDS.length >= 30, `only ${IDS.length}`);
  assert.equal(new Set(IDS).size, IDS.length, 'duplicate ids');
  const saga = E.SAGA.gizli;
  assert.ok(saga, 'gizli saga missing');
  assert.equal(saga.kind, 'hidden');
  for (const id of IDS) {
    assert.match(id, /^gz-\d+$/);
    const inf = E.missionInfo(id);
    assert.ok(inf, `${id} not indexed`);
    assert.equal(inf.saga.id, 'gizli', id);
    assert.equal(inf.chapter.independent, true, id);
    assert.equal(inf.mission.hidden, true, id);
    assert.ok(inf.mission.reveal !== undefined, `${id} has no reveal`);
  }
});

test('hints, texts, schema', () => {
  for (const m of H.HIDDEN_LIST) {
    const h = H.HIDDEN_HINTS[m.id];
    assert.ok(typeof h === 'string' && h.length > 20, `${m.id} hint`);
    assert.equal(m.hint, h);
    assert.ok(m.name && m.desc && m.desc.length > 40, `${m.id} texts`);
    assert.ok(['battle', 'multi', 'boss', 'hero_quest', 'explore', 'defense', 'escort', 'survival'].includes(m.type), `${m.id} type ${m.type}`);
    assert.ok(m.stages.length >= 1 && m.energy > 0 && m.recPower > 0, m.id);
    assert.ok(m.rewards?.first && m.rewards?.repeat, `${m.id} rewards`);
    assert.ok(['zor', 'kabus', 'efsane', 'olumcul'].includes(m.difficulty), `${m.id} difficulty`);
  }
  assert.ok(H.HIDDEN_LIST.filter(m => m.stages.length >= 2).length >= 20, 'most should be multi-stage');
});

test('enemies, bosses and arenas exist (or carry alt)', () => {
  const bossIds = new Set();
  for (const m of H.HIDDEN_LIST) for (const [i, s] of m.stages.entries()) {
    assert.ok(ARENAS.has(s.arena), `${m.id}#${i} arena ${s.arena}`);
    assert.ok(ARENAS.has(s.arenaAlt), `${m.id}#${i} arenaAlt ${s.arenaAlt}`);
    assert.ok((s.waves || []).length || (s.enemyHeroes || []).length, `${m.id}#${i} empty stage`);
    for (const w of s.waves || []) {
      for (const en of [...(w.enemies || []), ...(w.boss ? [w.boss] : [])]) {
        assert.ok(enemyOk(en.id) || (en.alt && enemyOk(en.alt)), `${m.id} enemy ${en.id}`);
        if (/^[meb]2_/.test(en.id)) assert.ok(en.alt && enemyOk(en.alt), `${m.id} ${en.id} needs v1 alt`);
      }
      if (w.boss) bossIds.add(w.boss.id);
    }
    for (const h of [...(s.enemyHeroes || []), ...(s.allyNpc || [])]) assert.ok(HD.HERO[h.heroId], `${m.id} hero ${h.heroId}`);
    for (const v of s.variants || []) for (const h of [...(v.set?.enemyHeroes || []), ...(v.set?.allyNpc || [])]) assert.ok(HD.HERO[h.heroId], `${m.id} variant hero ${h.heroId}`);
  }
  const b2 = [...bossIds].filter(id => id.startsWith('b2_'));
  assert.ok(b2.length >= 10, `secret bosses cover all 10 v2 bosses (${b2.length})`);
});

test('every stage converts to a battle config with difficulty applied', () => {
  for (const m of H.HIDDEN_LIST) for (let i = 0; i < m.stages.length; i++) {
    const cfg = E.stageCfgToBattle(m, i);
    assert.ok(cfg && cfg.arena && cfg.enemyLevel >= 60, `${m.id}#${i}`);
    assert.equal(cfg.sagaId, 'gizli');
    assert.ok(cfg.modifiers?.enemyHp > 1, `${m.id}#${i} not harder`);
    for (const w of cfg.waves) for (const en of [...w.enemies, ...(w.boss ? [w.boss] : [])]) assert.ok(enemyOk(en.id), `${m.id} mapped ${en.id}`);
    if (cfg.objective === 'survive') assert.ok(cfg.timeLimit > 0);
  }
});

test('reveal / unlock conds evaluate without throwing and reference existing things', () => {
  fresh();
  const flags = flagsSetEverywhere();
  for (const m of H.HIDDEN_LIST) {
    for (const c of [m.reveal, m.unlock]) {
      const r = E.evalCond(c);
      assert.equal(typeof r.ok, 'boolean');
      assert.equal(typeof E.describeCond(c), 'string');
      for (const [k, v] of leaves(c)) {
        if (k === 'cleared') assert.ok(E.MISSION[v], `${m.id}: mission ${v}`);
        else if (k === 'stars') assert.ok(E.MISSION[v.id], `${m.id}: mission ${v.id}`);
        else if (k === 'flag') assert.ok(flags.has(String(typeof v === 'string' ? v : v.id).replace(/^!/, '')), `${m.id}: flag ${JSON.stringify(v)} never set`);
        else if (k === 'hero') assert.ok(HD.HERO[v], `${m.id}: hero ${v}`);
        else if (k === 'heroStars' || k === 'mastery') assert.ok(HD.HERO[v.id] && v.n >= 1, `${m.id}: ${k} ${v.id}`);
        else if (k === 'cls') assert.ok(CLASS_IDS.has(v.id), `${m.id}: class ${v.id}`);
        else if (k === 'achievement') assert.ok(ACH_IDS.has(v), `${m.id}: achievement ${v}`);
        else if (k === 'item') assert.ok(P.ITEMS[v.id], `${m.id}: item ${v.id}`);
        else if (k === 'saga') assert.ok(E.SAGA[v], `${m.id}: saga ${v}`);
        else assert.ok(['power', 'level'].includes(k), `${m.id}: unknown cond key ${k}`);
      }
    }
    for (const id of m.requires?.heroes || []) assert.ok(HD.HERO[id], `${m.id} requires ${id}`);
    for (const c of m.requires?.cls || []) assert.ok(CLASS_IDS.has(c), `${m.id} requires class ${c}`);
    assert.equal(E.missionStatus(m.id), 'hidden', `${m.id} visible on a fresh save`);
  }
});

test('rewards survive progression.normalize (gizli costumes, generated heroes, titles)', () => {
  let costumes = 0, gens = 0, titles = 0;
  for (const m of H.HIDDEN_LIST) {
    const raw = m.rewards.first;
    const n = P.normalize(raw);
    assert.ok(n.gold >= 50000 && n.crystals >= 400, `${m.id} big currency`);
    const want = raw.costume ? [].concat(raw.costume) : [];
    assert.equal((n.costume || []).length, want.length, `${m.id} costume dropped`);
    for (const c of want) { assert.equal(c.tier, 'gizli'); assert.ok(P.costumeByTier(c.hero, 'gizli'), `${m.id} ${c.hero} has no gizli costume`); costumes++; }
    if (raw.unlockHero) { assert.deepEqual(n.unlockHero, [raw.unlockHero], `${m.id} unlockHero`); assert.ok(HD.isGenerated(raw.unlockHero)); gens++; }
    if (raw.title) { assert.deepEqual(n.title, [raw.title]); titles++; }
    for (const k of Object.keys(raw.items || {})) assert.ok(P.ITEMS[k], `${m.id} item ${k}`);
    for (const k of Object.keys(raw.shards || {})) assert.ok(HD.HERO[k], `${m.id} shard ${k}`);
  }
  assert.ok(costumes >= 20 && gens >= 6 && titles >= 20, `${costumes}/${gens}/${titles}`);
});

test("reachability: fixed point over all sagas clears every hidden mission and sets 'gizli_yol_tamam'", () => {
  // Story-independent requirements (heroes, classes, power, achievements, mastery, items) are assumed reachable by grinding;
  // flags are reachable when some cleared mission sets them (any choice option counts: another playthrough can pick it).
  const missions = ALL();
  const cleared = new Set(), flags = new Set();
  const prevOf = (m) => {
    const inf = E.missionInfo(m.id); if (!inf || inf.chapter.independent) return null;
    const list = inf.saga.chapters.flatMap(c => c.missions).filter(x => !x.hidden);
    const i = list.indexOf(m);
    return i > 0 ? list[i - 1] : (i === -1 ? (() => { // hidden saga mission: previous non-hidden in chapter order
      const all = inf.saga.chapters.flatMap(c => c.missions); const j = all.indexOf(m);
      for (let k = j - 1; k >= 0; k--) if (!all[k].hidden) return all[k];
      return null; })() : null);
  };
  const ev = (c) => {
    if (c === undefined || c === null || c === true) return true;
    if (c === false) return false;
    if (Array.isArray(c)) return c.every(ev);
    if (typeof c !== 'object') return true;
    if (c.all && ![].concat(c.all).every(ev)) return false;
    if (c.any && [].concat(c.any).length && ![].concat(c.any).some(ev)) return false;
    if (c.cleared && !cleared.has(c.cleared)) return false;
    if (c.stars && !cleared.has(c.stars.id)) return false;
    if (c.flag) { const f = typeof c.flag === 'string' ? c.flag : c.flag.id; if (!f.startsWith('!') && !flags.has(f)) return false; }
    if (c.saga) { const s = E.SAGA[c.saga]; if (!s || !s.chapters.flatMap(x => x.missions).some(m => cleared.has(m.id))) return false; }
    return true; // not / hero / cls / power / level / achievement / item / mastery / heroStars
  };
  const unlockOf = (m) => (m.unlock !== undefined ? m.unlock : (m.hidden ? null : (prevOf(m) ? { cleared: prevOf(m).id } : null)));
  for (let pass = 0, grew = true; grew && pass < 200; pass++) {
    grew = false;
    for (const m of missions) {
      if (cleared.has(m.id)) continue;
      const inf = E.missionInfo(m.id);
      if (!ev(inf?.saga?.unlock)) continue;
      if (m.hidden && m.reveal !== undefined && !ev(m.reveal)) continue;
      if (!ev(unlockOf(m))) continue;
      cleared.add(m.id); grew = true;
      for (const f of [].concat(m.setFlags || [])) if (typeof f === 'string') flags.add(f);
      for (const o of m.choice?.options || []) if (o.flag) flags.add(o.flag);
    }
  }
  const stuck = IDS.filter(id => !cleared.has(id));
  assert.deepEqual(stuck, [], `unreachable hidden missions: ${stuck.join(', ')}`);
  assert.ok(flags.has('gizli_yol_tamam'));
  assert.ok(cleared.has('s4-6-9') && cleared.has('s4-6-10'), "saga4's hidden ending becomes reachable");
  const setters = H.HIDDEN_LIST.filter(m => (m.setFlags || []).includes('gizli_yol_tamam'));
  assert.equal(setters.length, 1);
  assert.equal(setters[0].id, H.HIDDEN_LIST.filter(m => m.id.startsWith('gz-') && E.missionInfo(m.id).chapter.id === 'gz-gizli-yol').at(-1).id, 'last mission of the Gizli Yol chain sets it');
});

test('chains: Kayıp chains + Gizli Yol unlock in order', () => {
  for (const chId of ['gz-kayip-arsiv', 'gz-kayip-yanki', 'gz-kayip-yildiz', 'gz-gizli-yol']) {
    const ch = H.HIDDEN_MISSIONS.find(c => c.id === chId);
    assert.ok(ch && ch.missions.length >= 3, chId);
    assert.ok(ch.name.startsWith('Kayıp') || chId === 'gz-gizli-yol');
    for (let i = 1; i < ch.missions.length; i++) {
      const prev = ch.missions[i - 1].id;
      assert.ok(leaves(ch.missions[i].unlock).some(([k, v]) => k === 'cleared' && v === prev), `${ch.missions[i].id} must follow ${prev}`);
    }
  }
  const start = H.HIDDEN_BY_ID['gz-40'].reveal;
  const f = leaves(start).filter(([k]) => k === 'flag').map(([, v]) => v);
  for (const k of ['gz_kayip_arsiv', 'gz_kayip_yanki', 'gz_kayip_yildiz']) assert.ok(f.includes(k), k);
});

test('reveal + play a hidden mission end to end through the engine (stubbed battle)', async () => {
  fresh();
  const S = SV.getS();
  for (const id of S.team) Object.assign(S.heroes[id], { level: 80, stars: 6, tier: 4 });
  S.energy = 200; S.energyAt = Date.now();
  assert.equal(E.missionStatus('gz-32'), 'hidden');
  E.story2().cleared['gz-31'] = 2;          // the previous Kayıp Arşiv step
  assert.ok(E.revealHidden().includes('gz-32'));
  assert.equal(E.missionStatus('gz-32'), 'open');
  E.story2().cleared['gz-32'] = 0;
  const calls = [];
  E.__setHooks({
    toast: (t) => calls.push(['toast', t]),
    pickTeam: async () => S.team.slice(),
    startBattle: async (cfg) => { calls.push(['battle', cfg]); return { win: true, time: 60, kills: 30, heroHpLeft: cfg.team.map(() => 0.5) }; },
    showResults: async () => 'home', playCutscene: async () => {},
  });
  const gold0 = S.gold;
  const r = await E.playMission('gz-32');
  assert.equal(r.win, true, r.reason);
  assert.ok(S.gold >= gold0 + 110000);
  assert.equal(E.missionStatus('gz-32'), 'cleared');
  assert.equal(E.missionStatus('gz-33'), 'open');
  const battles = calls.filter(c => c[0] === 'battle');
  assert.equal(battles.length, 1);
  assert.equal(battles[0][1].objective, 'survive');
  // finishing the last chain step sets the chain flag
  E.__setHooks({ ...{}, toast: () => {}, pickTeam: async () => S.team.slice(), startBattle: async (cfg) => ({ win: true, time: 100, heroHpLeft: cfg.team.map(() => 0.3) }), showResults: async () => 'home', playCutscene: async () => {} });
  const r2 = await E.playMission('gz-33');
  assert.equal(r2.win, true, r2.reason);
  assert.equal(E.flag('gz_kayip_arsiv'), true);
  E.__setHooks({});
});
