// QA: every generated battle config of the non-story modes — tower floors 1..500, world bosses (v1 + v2, 14 days),
// arena rivals (2033-hero pool), rifts v1+v2, daily ops (all diffs), class ops (12 classes × diffs) — references only
// existing arenas/enemies/heroes; plus short headless sims of the hardest ones (no errors, no NaN).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { imp, quietConsole, logs, ROOT } from './_harness.mjs';

quietConsole(true);
const OUT = ROOT + 'test/qa/out/'; fs.mkdirSync(OUT, { recursive: true });
const D = await imp('data/story.js');
const EN = await imp('models/enemies.js');
const AR = await imp('models/arenaRegistry.js');
const HD = await imp('data/heroes.js');
const B = await imp('combat/battle.js');
const save = await imp('core/save.js'); const PG = await imp('meta/progression.js');
save.reset(); PG.newGame();
const report = {};
const write = () => fs.writeFileSync(OUT + 'modes.json', JSON.stringify(report, null, 1));
const enemyPool = (level, kind, faction) => (EN.enemiesForLevel?.(level, { kind, faction }) || []).map(e => e.id ?? e);
const PO = { pool: enemyPool, classChestId: (c) => PG.classChestId?.(c) };
function probs(where, cfg) {
  const p = [];
  if (cfg.arena && !AR.ALL_ARENAS[cfg.arena]) p.push(`${where}: arena ${cfg.arena}`);
  for (const w of cfg.waves || []) { for (const e of w.enemies || []) { if (!EN.enemyDef(e.id)) p.push(`${where}: enemy ${e.id}`); if (!(e.count >= 1)) p.push(`${where}: count ${e.count}`); if (!Number.isFinite(e.level ?? cfg.level)) p.push(`${where}: level`); } if (w.boss && !EN.enemyDef(w.boss.id)) p.push(`${where}: boss ${w.boss.id}`); }
  for (const e of cfg.enemyHeroes || cfg.heroes || []) { const id = e.heroId ?? e.id; if (!HD.HERO[id]) p.push(`${where}: rival hero ${id}`); }
  return p;
}

test('tower floors 1..500 (v2 generator, as modes.js calls it)', () => {
  const p = []; let lastLevel = 0; const arenas = new Set(); const bosses = new Set();
  for (let f = 1; f <= 500; f++) {
    const fl = D.towerFloor2(f, PO);
    p.push(...probs('floor ' + f, fl)); arenas.add(fl.arena); if (fl.boss) bosses.add(fl.boss);
    if (fl.level < lastLevel) p.push(`floor ${f}: level drops ${lastLevel}→${fl.level}`); lastLevel = fl.level;
    if (f % 10 === 0 && !fl.boss) p.push(`floor ${f}: boss floor without boss`);
    if (fl.rewards && /NaN/.test(JSON.stringify(PG.normalize(fl.rewards)))) p.push(`floor ${f}: rewards`);
    if (fl.milestone) for (const id of Object.keys(fl.milestone.items || {})) if (!PG.ITEMS[id]) p.push(`floor ${f}: milestone item ${id}`);
  }
  report.tower = { arenas: [...arenas], bosses: bosses.size, problems: p.slice(0, 50) }; write();
  assert.deepEqual(p.slice(0, 20), []);
});

test('world bosses (v1 table, v2 table, 14 consecutive days)', () => {
  const p = [];
  for (const wb of [...(D.WORLD_BOSSES || []), ...(D.WORLD_BOSSES2 || [])]) { if (!EN.enemyDef(wb.boss)) p.push('boss ' + wb.boss); if (wb.arena && !AR.ALL_ARENAS[wb.arena]) p.push('arena ' + wb.arena); if (wb.hero && !HD.HERO[wb.hero]) p.push('reward hero ' + wb.hero); }
  for (let d = 0; d < 14; d++) { const w = D.worldBossOfDay?.(new Date(2026, 11, 28 + d)); if (w && !EN.enemyDef(w.boss)) p.push(`day ${d}: ${w.boss}`); }
  report.worldBoss = p; write();
  assert.deepEqual(p, []);
});

test('arena rivals from the 2033-hero pool (60 seeds × 4 ratings)', () => {
  const pool = HD.HERO_LIST.map(h => ({ id: h.id, rarity: h.rarity, cls: h.cls, role: h.role }));
  const p = []; let gen = 0;
  for (const rating of [1000, 1500, 1900, 2400]) for (let s = 0; s < 60; s++) {
    const list = D.genRivals2(s * 7919 + rating, { pool, rating, level: 30, stars: 3 });
    for (const r of list) { gen++; p.push(...probs(`seed ${s} r${rating}`, { arena: r.arena, enemyHeroes: (r.heroes || []).map(x => ({ heroId: x.id ?? x.heroId })) })); if (!(r.heroes?.length >= 1)) p.push(`seed ${s}: empty rival`); }
  }
  report.arena = { rivals: gen, problems: p.slice(0, 30) }; write();
  assert.deepEqual(p.slice(0, 10), []);
});

test('rifts (v1 + v2), daily ops (every diff), class ops (12 × every diff)', () => {
  const p = [];
  for (const r of [...(D.RIFTS || []), ...(D.RIFTS2 || [])]) { let w; try { w = D.riftWaves2(r, PO); } catch (e) { p.push(`rift ${r.id}: ${e.message}`); continue; } p.push(...probs('rift ' + r.id, { arena: r.arena, waves: w })); if (r.hero && !HD.HERO[r.hero]) p.push(`rift ${r.id}: hero ${r.hero}`); }
  for (const op of D.DAILY_OPS) for (let d = 0; d < (D.DAILY_DIFFS2 || D.DAILY_DIFFS).length; d++) { try { p.push(...probs(`daily ${op.id}#${d}`, D.dailyOpConfig2(op, d, PO))); } catch (e) { p.push(`daily ${op.id}#${d}: ${e.message}`); } }
  for (const c of HD.CLASS_IDS) for (let d = 0; d < (D.DAILY_DIFFS2 || []).length; d++) { try { p.push(...probs(`class ${c}#${d}`, D.classOpConfig(c, d, PO))); const rw = D.classOpReward(c, d, true, PO); for (const id of Object.keys(rw.items || {})) if (!PG.ITEMS[id]) p.push(`class ${c}: reward item ${id}`); } catch (e) { p.push(`class ${c}#${d}: ${e.message}`); } }
  report.ops = p; write();
  assert.deepEqual(p, []);
});

test('hardest configs simulate headless without errors (tower 100/250/500, top rift, top daily)', () => {
  const team = ['vektor', 'titanx', 'omnar'].filter(id => HD.HERO[id]);
  for (const id of team) { const h = PG.ensureHero(id); h.unlocked = true; h.level = 80; h.stars = 6; h.tier = PG.TIER_MAX ?? 4; }
  const runs = [];
  const cfgs = [100, 250, 500].map(f => { const fl = D.towerFloor2(f, PO); return ['tower ' + f, { mode: 'tower', arena: fl.arena, waves: fl.waves, enemyLevel: fl.level, modifiers: fl.modifiers, objective: fl.boss ? 'boss' : 'kill', timeLimit: fl.timeLimit }]; });
  const topRift = [...(D.RIFTS2 || [])].sort((a, b) => b.level - a.level)[0]; if (topRift) cfgs.push(['rift ' + topRift.id, { mode: 'multiverse', arena: topRift.arena, waves: D.riftWaves2(topRift, PO), enemyLevel: topRift.level, modifiers: topRift.modifiers }]);
  const dl = D.dailyOpConfig2(D.DAILY_OPS[0], (D.DAILY_DIFFS2 || []).length - 1, PO); cfgs.push(['daily top', { mode: 'daily', arena: dl.arena, waves: dl.waves, enemyLevel: dl.level, modifiers: dl.modifiers }]);
  const bad = [];
  for (const [name, cfg] of cfgs) {
    const wm = logs.warn.length;
    const r = B.sim({ ...cfg, team }, 45);
    const w = logs.warn.slice(wm).filter(x => /^\[(battle|skills|ai)/.test(x));
    runs.push({ name, win: r.win, finished: r.finished, time: Math.round(r.time), kills: r.kills, errors: r.errors, warns: w.slice(0, 3) });
    if (r.errors.length || w.length || (r.heroHpLeft || []).some(v => !Number.isFinite(v))) bad.push(`${name}: ${r.errors.join('|')} ${w.join('|')}`.slice(0, 400));
  }
  report.hardSims = runs; write();
  assert.deepEqual(bad, []);
});
