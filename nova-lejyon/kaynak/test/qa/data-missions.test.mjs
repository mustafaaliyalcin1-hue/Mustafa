// QA content integrity for every story/hero-quest/hidden/event mission and every explore map:
// enemy ids (or alt), arenas, conds (missions/flags/heroes/classes/items/achievements/sagas), requires, rewards
// (normalize via progression), cutscene speakers, endings, and REACHABILITY of every mission with a maxed account
// (one pass per choice branch). Explore: every map builds, POIs unique/within bounds, portals give valid battles,
// side quests link to existing POIs. Findings → test/qa/out/missions.json.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { imp, quietConsole, ROOT } from './_harness.mjs';
import { readFileSync as __rf } from 'node:fs';
const BATTLE_SRC = __rf(new URL('../../src/combat/battle.js', import.meta.url), 'utf8');

quietConsole(true);
const OUT = ROOT + 'test/qa/out/'; fs.mkdirSync(OUT, { recursive: true });
const save = await imp('core/save.js');
const PG = await imp('meta/progression.js');
const HD = await imp('data/heroes.js');
const EN = await imp('models/enemies.js');
const AR = await imp('models/arenaRegistry.js');
const ENG = await imp('story/engine.js'); await ENG.ready;
const ACH = await imp('meta/achievements.js');
const EVM = await imp('meta/events.js');
const EX = await imp('explore/explore.js');
const Q = await imp('explore/quests.js');
const S1 = await imp('story/saga1.js'), S2 = await imp('story/saga2.js'), S3 = await imp('story/saga3.js'), S4 = await imp('story/saga4.js'), HID = await imp('story/hidden.js');
const NPCS = { ...(S1.NPCS || {}), ...(S2.NPCS || {}), ...(S3.NPCS || {}), ...(S4.NPCS || {}), ...(HID.HIDDEN_NPCS || {}) };
const report = {};
const add = (k, m) => { const a = (report[k] ||= []); if (a.length < 300) a.push(m); };
const write = () => fs.writeFileSync(OUT + 'missions.json', JSON.stringify(report, null, 1));
const enemyOk = (id) => !!(EN.enemyDef?.(id) || EN.ENEMIES?.[id]);
const arenaOk = (id) => !!AR.ALL_ARENAS[id];
const MISSIONS = Object.values(ENG.MISSION);
const ACH_IDS = new Set(ACH.ACHIEVEMENTS.map(a => a.id));

// every flag that some mission can set
const SETTABLE = new Set();
for (const m of MISSIONS) {
  for (const o of m.choice?.options || []) if (o.flag) SETTABLE.add(o.flag);
  for (const f of [].concat(m.setFlags || [])) { if (typeof f === 'string') SETTABLE.add(f); else if (f && typeof f === 'object') Object.keys(f).forEach(k => SETTABLE.add(k)); }
}
function walkCond(c, where, fn) {
  if (c == null || c === true || c === false) return;
  if (Array.isArray(c)) return c.forEach(x => walkCond(x, where, fn));
  if (typeof c !== 'object') return add('cond', `${where}: weird cond ${JSON.stringify(c)}`);
  for (const k of ['all', 'any']) if (c[k]) [].concat(c[k]).forEach(x => walkCond(x, where, fn));
  if (c.not) walkCond(c.not, where, fn);
  fn(c);
}
function checkCondRefs(c, where) {
  walkCond(c, where, (x) => {
    const known = ['all', 'any', 'not', 'cleared', 'stars', 'flag', 'hero', 'heroStars', 'cls', 'power', 'level', 'achievement', 'item', 'mastery', 'saga'];
    for (const k of Object.keys(x)) if (!known.includes(k)) add('cond', `${where}: unknown cond key "${k}" (engine ignores it → always true)`);
    if (x.cleared && !ENG.MISSION[x.cleared]) add('condRef', `${where}: cleared → unknown mission ${x.cleared}`);
    if (x.stars && !ENG.MISSION[x.stars.id]) add('condRef', `${where}: stars → unknown mission ${x.stars.id}`);
    if (x.flag) { const f = typeof x.flag === 'string' ? x.flag.replace(/^!/, '') : x.flag.id; if (!SETTABLE.has(f)) add('condFlag', `${where}: flag "${f}" is never set by any mission`); }
    for (const k of ['hero']) if (x[k] && !HD.HERO[x[k]]) add('condRef', `${where}: hero ${x[k]} unknown`);
    for (const k of ['heroStars', 'mastery']) if (x[k] && !HD.HERO[x[k].id]) add('condRef', `${where}: ${k} hero ${x[k].id} unknown`);
    if (x.heroStars && x.heroStars.n > 6) add('condRef', `${where}: heroStars ${x.heroStars.n} > 6`);
    if (x.mastery && x.mastery.n > (PG.MASTERY_MAX ?? 10)) add('condRef', `${where}: mastery ${x.mastery.n} > max`);
    if (x.cls && !HD.CLASS_IDS.includes(x.cls.id)) add('condRef', `${where}: class ${x.cls.id} unknown`);
    if (x.cls && x.cls.n > HD.heroesByClass(x.cls.id).length) add('condRef', `${where}: needs ${x.cls.n} ${x.cls.id} heroes`);
    if (x.achievement && !ACH_IDS.has(x.achievement)) add('condRef', `${where}: achievement ${x.achievement} unknown`);
    if (x.item && !PG.ITEMS[x.item.id]) add('condRef', `${where}: item ${x.item.id} unknown`);
    if (x.saga && !ENG.SAGA[x.saga]) add('condRef', `${where}: saga ${x.saga} unknown`);
    if (x.level && x.level > (PG.LEVEL_MAX ?? 80)) add('condRef', `${where}: level ${x.level} > max`);
  });
}
function checkRewards(rw, where) {
  if (!rw) return;
  let n; try { n = PG.normalize(rw); } catch (e) { return add('rewards', `${where}: normalize threw ${e.message}`); }
  const j = JSON.stringify(n); if (/NaN|null|undefined/.test(j)) add('rewards', `${where}: ${j}`);
  for (const id of Object.keys(n.shards || {})) if (!HD.HERO[id]) add('rewards', `${where}: shards for unknown hero ${id}`);
  for (const id of Object.keys(n.items || {})) if (!PG.ITEMS[id]) add('rewards', `${where}: unknown item ${id}`);
  for (const g of n.gear || []) { const id = typeof g === 'string' ? g : g?.id; if (!PG.GEAR_DEFS[id] && !(Array.isArray(PG.GEAR_DEFS) && PG.GEAR_DEFS.find(x => x.id === id))) add('rewards', `${where}: unknown gear ${id}`); }
  for (const id of [].concat(rw.unlockHero || [])) if (!HD.HERO[id]) add('rewards', `${where}: unlockHero unknown ${id}`);
  if (rw.unlockHeroOfClass && !HD.CLASS_IDS.includes(rw.unlockHeroOfClass)) add('rewards', `${where}: unlockHeroOfClass ${rw.unlockHeroOfClass}`);
  for (const k of Object.keys(rw)) if (!['gold', 'crystals', 'energy', 'shards', 'items', 'gear', 'xp', 'title', 'costume', 'unlockHero', 'unlockHeroOfClass', 'rank', 'cagri_bileti', 'etkinlik_jetonu'].includes(k)) add('rewardKeys', `${where}: reward key "${k}" (${JSON.stringify(rw[k]).slice(0, 60)})`);
  for (const c of [].concat(rw.costume || [])) { const h = HD.HERO[c.hero]; if (!h || !h.costumes.some(x => x.id === c.id || x.tier === c.tier)) add('rewards', `${where}: costume reward ${JSON.stringify(c)} does not resolve`); }
  if (rw.costume && !(n.costume?.length === [].concat(rw.costume).length)) add('rewards', `${where}: costume reward dropped by normalize`);
}
function checkStage(s, where) {
  if (s.arena && !arenaOk(s.arena)) add('arena', `${where}: arena ${s.arena}`);
  const lvl = s.enemyLevel; if (lvl != null && !(lvl >= 1 && lvl <= 200)) add('stage', `${where}: enemyLevel ${lvl}`);
  if (!(s.waves?.length || s.enemyHeroes?.length)) add('stage', `${where}: no waves and no enemyHeroes (engine falls back to 4 generic minions)`);
  (s.waves || []).forEach((w, i) => {
    for (const e of w.enemies || []) { if (!enemyOk(e.id) && !(e.alt && enemyOk(e.alt))) add('enemy', `${where} wave${i}: enemy ${e.id}${e.alt ? '/' + e.alt : ''}`); if (!(e.count >= 1) && e.count !== undefined) add('stage', `${where}: count ${e.count}`); }
    if (w.boss && !enemyOk(w.boss.id) && !(w.boss.alt && enemyOk(w.boss.alt))) add('enemy', `${where} wave${i}: boss ${w.boss.id}${w.boss.alt ? '/' + w.boss.alt : ''}`);
    if (!(w.enemies?.length || w.boss)) add('stage', `${where} wave${i}: empty wave`);
  });
  for (const e of s.enemyHeroes || []) if (!HD.HERO[e.heroId]) add('enemy', `${where}: enemyHero ${e.heroId}`);
  for (const a of [].concat(s.allyNpc || [])) {
    if (!a) continue;
    if (a.npc && !a.id && !/a\.npc/.test(BATTLE_SRC)) add('allyKeys', `${where}: allyNpc uses {npc:'${a.npc}'${a.protect ? ', protect:true' : ''}} but battle.js reads {id, role:'escort'} → ${a.heroId ? 'hero model ok, ' : 'generic fallback model, '}${a.protect ? 'escort-must-survive rule NOT applied' : 'NPC spec ignored'}`);
    else if (!(a.heroId ? HD.HERO[a.heroId] : NPCS[a.id || a.npc])) add('npc', `${where}: allyNpc ${a.id || a.npc || a.heroId} has no NPC spec / hero`);
  }
}
function checkLines(lines, where) {
  for (const l of lines || []) {
    const w = l?.who;
    if (!w || w === 'anlatici') continue;
    if (!HD.HERO[w] && !enemyOk(w) && !NPCS[w] && !String(w).startsWith('npc_')) add('speaker', `${where}: speaker ${w}`);
    if (String(w).startsWith('npc_') && !NPCS[w]) add('speaker', `${where}: npc speaker ${w} has no NPC entry (no portrait/model)`);
    if (!l.text || /\{[a-z_]+\}|undefined/.test(l.text)) add('text', `${where}: line "${String(l.text).slice(0, 60)}"`);
  }
}

test(`all ${MISSIONS.length} story missions: enemies, arenas, conds, requires, rewards, speakers`, () => {
  assert.ok(MISSIONS.length >= 500, 'mission count');
  for (const saga of ENG.ALL_SAGAS) {
    checkCondRefs(saga.unlock, saga.id + '.unlock');
    for (const ch of saga.chapters) {
      if (ch.arena && !arenaOk(ch.arena)) add('arena', `${ch.id}: chapter arena ${ch.arena}`);
      checkLines(ch.intro, ch.id + '.intro'); checkLines(ch.outro, ch.id + '.outro');
      for (const m of ch.missions) {
        const w = m.id;
        if (!m.name || /\{|undefined/.test(m.name + (m.desc || ''))) add('text', `${w}: name/desc`);
        checkCondRefs(m.unlock, w + '.unlock'); checkCondRefs(m.reveal, w + '.reveal');
        (m.stages || []).forEach((s, i) => { checkStage(s, `${w}#${i}`); for (const v of s.variants || []) { checkCondRefs(v.when, `${w}#${i}.variant`); checkStage({ ...s, ...(v.set || v.cfg || {}) }, `${w}#${i}.variant`); } for (const f of Object.keys(s.ifFlag || {})) if (!SETTABLE.has(f)) add('condFlag', `${w}#${i}: ifFlag "${f}" never set`); });
        if (!(m.stages?.length) && !['choice', 'explore', 'cutscene', 'epilog'].includes(m.type)) add('stage', `${w}: type ${m.type} without stages`);
        const r = m.requires;
        if (r) { for (const h of [].concat(r.heroes || [])) if (!HD.HERO[h]) add('requires', `${w}: hero ${h}`); for (const c of [].concat(r.cls || [])) if (!HD.CLASS_IDS.includes(c)) add('requires', `${w}: cls ${c}`); if (r.teamSize && !(r.teamSize >= 1 && r.teamSize <= 3)) add('requires', `${w}: teamSize ${r.teamSize}`); if ([].concat(r.heroes || []).length > (r.teamSize || 3)) add('requires', `${w}: needs more heroes than team size`); }
        if (m.rewards) { if ('first' in m.rewards || 'repeat' in m.rewards) { checkRewards(m.rewards.first, w + '.first'); checkRewards(m.rewards.repeat, w + '.repeat'); } else checkRewards(m.rewards, w); }
        else if (m.stages?.length) add('rewards', `${w}: no rewards`);
        if (m.choice && !(m.choice.options?.length >= 2)) add('choice', `${w}: choice with <2 options`);
        for (const o of m.choice?.options || []) if (!o.flag) add('choice', `${w}: option "${o.text}" sets no flag`);
        if (m.ending && !saga.endings?.[m.ending]) add('ending', `${w}: ending ${m.ending} not in ${saga.id}.endings`);
        const cs = m.cutscene;
        if (Array.isArray(cs)) checkLines(cs, w + '.cutscene');
        else if (cs) { for (const a of cs.actors || []) if (!HD.HERO[a.id] && !enemyOk(a.id) && !NPCS[a.id]) add('speaker', `${w}: cutscene actor ${a.id}`); for (const s of cs.shots || []) checkLines(s.lines, w + '.cutscene'); if (cs.arena && !arenaOk(cs.arena)) add('arena', `${w}: cutscene arena ${cs.arena}`); }
        // the battle config the engine really builds
        (m.stages || []).forEach((s, i) => {
          let cfg; try { cfg = ENG.stageCfgToBattle(m, i); } catch (e) { return add('cfg', `${w}#${i}: stageCfgToBattle threw ${e.message}`); }
          if (!arenaOk(cfg.arena)) add('cfg', `${w}#${i}: battle arena ${cfg.arena}`);
          for (const wv of cfg.waves) { for (const e of wv.enemies) if (!enemyOk(e.id)) add('cfg', `${w}#${i}: battle enemy ${e.id}`); if (wv.boss && !enemyOk(wv.boss.id)) add('cfg', `${w}#${i}: battle boss ${wv.boss.id}`); }
          if (!Number.isFinite(cfg.enemyLevel)) add('cfg', `${w}#${i}: enemyLevel ${cfg.enemyLevel}`);
        });
      }
    }
  }
  for (const [s, e] of Object.entries(Object.fromEntries(ENG.ALL_SAGAS.map(s => [s.id, s.endings])))) if (e) for (const k of Object.keys(e)) if (!MISSIONS.some(m => m.ending === k && ENG.missionInfo(m.id)?.saga?.id === s)) add('ending', `${s}: ending ${k} has no mission`);
  write();
  const keys = Object.keys(report).filter(k => report[k]?.length);
  assert.deepEqual(keys.map(k => `${k}: ${report[k].length} e.g. ${report[k][0]}`), []);
});

// ---------------------------------------------------------------- reachability (real engine, maxed account)
function maxAccount() {
  save.reset();
  PG.newGame();
  const S = save.getS();
  S.gold = 1e9; S.crystals = 1e7; S.energy = 999;
  for (const h of HD.HERO_LIST) { const x = PG.ensureHero(h.id); x.unlocked = true; x.level = PG.LEVEL_MAX ?? 80; x.stars = 6; x.tier = PG.TIER_MAX ?? 4; x.mastery = { lv: PG.MASTERY_MAX ?? 10, xp: 1e9 }; }
  for (const id of Object.keys(PG.ITEMS)) S.inventory.items[id] = 9999;
  const a = (S.ach ||= {}); a.done ||= {}; for (const id of ACH_IDS) a.done[id] = 1;
  return S;
}
function passReach(choiceIdx) {
  maxAccount();
  const st = ENG.story2();
  const cleared = new Set();
  for (let round = 0; round < 80; round++) {
    let progress = false;
    ENG.revealHidden();
    for (const m of MISSIONS) {
      if (cleared.has(m.id)) continue;
      if (ENG.missionStatus(m.id) !== 'open') continue;
      if (m.choice?.options?.length) {
        const opts = choiceIdx === 'all' ? m.choice.options : [m.choice.options[Math.min(choiceIdx, m.choice.options.length - 1)]];
        st.choices[m.id] = { i: 0, flag: opts[0].flag }; for (const o of opts) if (o.flag) ENG.setFlag(o.flag, true);
      }
      st.cleared[m.id] = 3; if (/^\d+-\d+$/.test(m.id)) save.getS().story.cleared[m.id] = 3;
      for (const f of [].concat(m.setFlags || [])) { if (typeof f === 'string') ENG.setFlag(f, true); else if (f && typeof f === 'object') for (const [k, v] of Object.entries(f)) ENG.setFlag(k, v); }
      const inf = ENG.missionInfo(m.id); if (m.ending && inf) { (st.endings[inf.saga.id] ||= {})[m.ending] = 1; }
      cleared.add(m.id); progress = true;
    }
    if (!progress) break;
  }
  return cleared;
}
test('reachability: every mission can be opened by some choice path (maxed account)', () => {
  const union = new Set();
  const maxOpts = Math.max(1, ...MISSIONS.map(m => m.choice?.options?.length || 0));
  for (const c of [...Array(maxOpts).keys(), 'all']) for (const id of passReach(c)) union.add(id);
  const unreachable = MISSIONS.filter(m => !union.has(m.id)).map(m => {
    const r = ENG.canPlay(m.id); return `${m.id} [${ENG.missionStatus(m.id)}] ${m.name}: ${r.reason || ''} unlock=${JSON.stringify(m.unlock ?? null).slice(0, 120)} reveal=${JSON.stringify(m.reveal ?? null).slice(0, 80)}`;
  });
  report.reachability = { total: MISSIONS.length, reachable: union.size, choicePasses: maxOpts, unreachable };
  const endings = {}; for (const s of ENG.ALL_SAGAS) if (s.endings) endings[s.id] = Object.keys(s.endings).filter(k => !MISSIONS.some(m => m.ending === k && union.has(m.id)));
  report.reachability.unreachableEndings = endings;
  write();
  assert.deepEqual(unreachable, []);
});

test('fresh account: saga1 first mission open, every saga lock has a Turkish reason', () => {
  save.reset(); PG.newGame();
  const first = ENG.ALL_SAGAS[0].chapters[0].missions[0];
  assert.equal(ENG.missionStatus(first.id), 'open');
  for (const s of ENG.ALL_SAGAS) { const st = ENG.sagaStatus(s.id); if (!st.ok) assert.ok(st.reason && /[a-zçğıöşü]/i.test(st.reason), s.id); }
  const locked = MISSIONS.filter(m => ENG.missionStatus(m.id) === 'locked').slice(0, 200);
  const noReason = locked.filter(m => !ENG.canPlay(m.id).reason).map(m => m.id);
  assert.deepEqual(noReason, []);
});

// ---------------------------------------------------------------- events
test('event missions: every weekly event mission builds a valid battle config', () => {
  const errs = [];
  assert.ok(EVM.EVENT_IDS.length >= 8);
  for (const ev of EVM.EVENT_LIST) {
    const ms = ev.missions || [];
    if (ms.length < 6) errs.push(`${ev.id}: ${ms.length} missions`);
    for (const m of ms) {
      const mid = m.id ?? m;
      let cfg; try { cfg = EVM.missionConfig(mid); } catch (e) { errs.push(`${mid}: missionConfig threw ${e.message}`); continue; }
      if (!cfg) { errs.push(`${mid}: no config`); continue; }
      if (!arenaOk(cfg.arena)) errs.push(`${mid}: arena ${cfg.arena}`);
      for (const w of cfg.waves || []) { for (const e of w.enemies || []) if (!enemyOk(e.id)) errs.push(`${mid}: enemy ${e.id}`); if (w.boss && !enemyOk(w.boss.id)) errs.push(`${mid}: boss ${w.boss.id}`); }
      for (const e of cfg.enemyHeroes || []) if (!HD.HERO[e.heroId]) errs.push(`${mid}: enemyHero ${e.heroId}`);
    }
    try { for (const e of EVM.eventShop(ev.id) || []) { if (e.costume && !HD.HERO[e.costume.hero ?? e.hero]) errs.push(`${ev.id} shop: costume hero`); if (e.shards) for (const h of Object.keys(e.shards)) if (!HD.HERO[h]) errs.push(`${ev.id} shop: shard ${h}`); } } catch (e) { errs.push(`${ev.id}: eventShop threw ${e.message}`); }
  }
  report.events = errs; write();
  assert.deepEqual(errs, []);
});

// ---------------------------------------------------------------- explore maps
test('explore: every map builds (low), POIs unique & inside bounds, portals give valid battles, side quests link to real POIs', () => {
  const maps = EX.exploreMapList?.() || Object.values(EX.EXPLORE_MAPS);
  const errs = []; const stats = {};
  const allPoi = new Map();
  for (const md of maps) {
    const id = md.id; const def = EX.EXPLORE_MAPS[id];
    const t0 = performance.now(); let b;
    try { b = def.build('low'); } catch (e) { errs.push(`${id}: build threw ${e.message}`); continue; }
    const ms = performance.now() - t0;
    const pois = b.pois || []; const ids = new Set();
    let minX = Infinity, maxX = -Infinity, minZ = Infinity, maxZ = -Infinity;
    for (const c of b.colliders || []) { if (c.max.x - c.min.x > 600) continue; minX = Math.min(minX, c.min.x); maxX = Math.max(maxX, c.max.x); minZ = Math.min(minZ, c.min.z); maxZ = Math.max(maxZ, c.max.z); }
    const bd = b.bounds || { minX, maxX, minZ, maxZ };
    for (const p of pois) {
      if (ids.has(p.id)) errs.push(`${id}: duplicate POI ${p.id}`); ids.add(p.id); allPoi.set(p.id, id);
      const x = p.pos?.x, z = p.pos?.z;
      if (![x, z].every(Number.isFinite)) errs.push(`${id}: POI ${p.id} bad pos`);
      else if (bd.minX != null && (x < bd.minX - 1 || x > bd.maxX + 1 || z < bd.minZ - 1 || z > bd.maxZ + 1)) errs.push(`${id}: POI ${p.id} outside bounds`);
    }
    const kinds = {}; for (const p of pois) kinds[p.type] = (kinds[p.type] || 0) + 1;
    stats[id] = { buildMs: Math.round(ms), pois: pois.length, kinds, size: bd.maxX != null ? [Math.round(bd.maxX - bd.minX), Math.round(bd.maxZ - bd.minZ)] : null };
    if (bd.maxX != null && (bd.maxX - bd.minX < 200 || bd.maxZ - bd.minZ < 200)) errs.push(`${id}: map smaller than 200×200 (${stats[id].size})`);
    for (const k of ['chest', 'secret', 'npc', 'portal', 'lore']) if (!kinds[k]) errs.push(`${id}: no ${k} POI`);
    // portals → real battle configs
    const sim = EX.makeExploreSim(b, HD.HERO.vektor, { mapId: id, save: false });
    for (const p of pois.filter(p => p.type === 'portal')) {
      const r = sim.interact(p); const cfg = r?.config;
      if (!cfg) { errs.push(`${id}: portal ${p.id} gives no config`); continue; }
      if (cfg.arena && !arenaOk(cfg.arena)) errs.push(`${id}: portal ${p.id} arena ${cfg.arena}`);
      for (const w of cfg.waves || []) { for (const e of w.enemies || []) if (!enemyOk(e.id)) errs.push(`${id}: portal ${p.id} enemy ${e.id}`); if (w.boss && !enemyOk(w.boss.id)) errs.push(`${id}: portal ${p.id} boss ${w.boss.id}`); }
    }
    b.dispose?.();
  }
  for (const q of Q.SIDE_QUESTS) {
    if (!EX.EXPLORE_MAPS[q.map]) errs.push(`quest ${q.id}: map ${q.map}`);
    for (const s of q.steps || []) for (const k of ['poi', 'target', 'npc']) { const v = s[k]; if (typeof v === 'string' && /^[a-z]{1,3}_/.test(v) && !/^any_/.test(v) && !allPoi.has(v)) errs.push(`quest ${q.id}: step ${s.type} ${k}=${v} is not a POI`); }
    checkRewards(q.rewards, 'quest ' + q.id);
  }
  report.explore = { stats, errs }; write();
  assert.ok(Q.SIDE_QUESTS.length >= 40);
  assert.ok(maps.length >= 7, 'maps ' + maps.length);
  assert.deepEqual(errs, []);
});

test('no mission requires two flags that are different options of the same permanent choice', () => {
  const src = new Map(); // flag → [{mission, idx}]
  for (const m of MISSIONS) (m.choice?.options || []).forEach((o, i) => { if (o.flag) { if (!src.has(o.flag)) src.set(o.flag, []); src.get(o.flag).push({ m: m.id, i }); } });
  const bad = [];
  const required = (c, out = []) => { if (!c || typeof c !== 'object') return out; if (Array.isArray(c)) { c.forEach(x => required(x, out)); return out; } if (c.all) [].concat(c.all).forEach(x => required(x, out)); if (typeof c.flag === 'string' && !c.flag.startsWith('!')) out.push(c.flag); return out; };
  for (const m of MISSIONS) for (const c of [m.unlock, m.reveal]) {
    const fl = required(c); const by = new Map();
    for (const f of fl) for (const s of src.get(f) || []) { const prev = by.get(s.m); if (prev && prev.i !== s.i) bad.push(`${m.id}: needs "${prev.f}" and "${f}" — both options of choice ${s.m}`); by.set(s.m, { i: s.i, f }); }
  }
  report.choiceConflicts = bad; write();
  assert.deepEqual(bad, []);
});
