// QA gameplay sims (headless battle.js): per class 3 generated heroes vs saga1 1-1, 50 random generated heroes solo
// vs a mid-game stage, every (class × skill type) cast in a live battle, costume selection reaching the battle unit,
// saga2 escort missions, arena rivals. Checks: no swallowed exceptions (battle errors + '[battle]'/'[skills' warnings),
// no NaN hp/positions, battle ends. Findings → test/qa/out/sims.json.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { imp, quietConsole, logs, ROOT } from './_harness.mjs';

quietConsole(true);
const OUT = ROOT + 'test/qa/out/'; fs.mkdirSync(OUT, { recursive: true });
const save = await imp('core/save.js');
const EV = await imp('core/events.js');
const PG = await imp('meta/progression.js');
const HD = await imp('data/heroes.js');
const B = await imp('combat/battle.js');
const SK = await imp('combat/skills.js');
const ENG = await imp('story/engine.js'); await ENG.ready;
save.reset(); PG.newGame();
const report = {};
const write = () => fs.writeFileSync(OUT + 'sims.json', JSON.stringify(report, null, 1));
let seed = 12345; const rnd = () => ((seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff);
Math.random = (() => { let s = 987654321; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); })(); // deterministic sims
const warnMark = () => logs.warn.length;
const combatWarnings = (m) => [...new Set(logs.warn.slice(m).filter(w => /^\[(battle|skills|ai|traits|elements|team|movement|camera|destruct|bosscine)/i.test(w)).map(w => w.slice(0, 300)))];

/** Run a battle step by step with NaN guards. Returns summary. */
function runSim(cfg, seconds = 120) {
  const wm = warnMark();
  let res = null; const nan = [];
  const h = B.makeSimCtx(cfg); h.onEnd = (r) => { res = r; };
  const ctx = h.ctx; const dt = 1 / 30;
  let t = 0;
  for (; t < seconds && !res; t += dt) {
    h.step(dt);
    if ((Math.round(t * 30) % 15) === 0) for (const u of ctx.units) {
      if (!Number.isFinite(u.hp) || !Number.isFinite(u.maxHp)) nan.push(`${u.id} hp=${u.hp}/${u.maxHp} @${t.toFixed(1)}`);
      if (!Number.isFinite(u.pos.x) || !Number.isFinite(u.pos.y) || !Number.isFinite(u.pos.z)) nan.push(`${u.id} pos NaN @${t.toFixed(1)}`);
      if (nan.length > 5) break;
    }
  }
  const finished = !!res; if (!res) res = h.finish();
  const errs = [...(h.errors || []), ...combatWarnings(wm)];
  return { finished, res, errs: [...new Set(errs)], nan: [...new Set(nan)], t, ctx };
}
const cfgOf = (mid, idx = 0) => ({ ...ENG.stageCfgToBattle(mid, idx) });

test('per class: 3 generated heroes vs saga1 1-1 → no errors, no NaN, battle ends', () => {
  const out = {};
  const used = new Map();
  const off = EV.on('heroUsedSkill', (d) => { const h = HD.HERO[d.heroId]; if (h) { const s = h.skills.find(x => x.id === d.skillId); if (s) used.set(h.cls + ':' + s.type, (used.get(h.cls + ':' + s.type) || 0) + 1); } });
  for (const cls of HD.CLASS_IDS) {
    const pool = HD.heroesByClass(cls).map(x => x.id ?? x).filter(id => HD.HERO[id].gen);
    const team = [0, 1, 2].map(() => pool[Math.floor(rnd() * pool.length)]);
    const r = runSim({ ...cfgOf('1-1'), team }, 150);
    out[cls] = { team, win: r.res.win, finished: r.finished, time: +r.res.time?.toFixed?.(1), kills: r.res.kills, errs: r.errs, nan: r.nan };
  }
  off();
  report.perClass = out; report.skillTypesUsedNaturally = used.size; write();
  const bad = Object.entries(out).filter(([, v]) => v.errs.length || v.nan.length || !v.finished).map(([k, v]) => `${k}: fin=${v.finished} errs=${v.errs.join(' | ')} nan=${v.nan.join(',')}`);
  assert.deepEqual(bad, []);
  const losses = Object.entries(out).filter(([, v]) => !v.win).map(([k]) => k);
  assert.deepEqual(losses, [], 'level-1 teams of every class should beat 1-1');
});

test('50 random generated heroes solo vs a mid-game stage → no errors/NaN, battle always ends', () => {
  const mid = Object.values(ENG.MISSION).find(m => /^\d+-\d+$/.test(m.id) && (m.stages?.[0]?.enemyLevel || 0) >= 18 && m.stages[0].waves?.some(w => w.boss));
  assert.ok(mid, 'mid stage');
  const rows = []; const bad = [];
  for (let i = 0; i < 50; i++) {
    const id = 'g' + String(1 + Math.floor(rnd() * 2000)).padStart(4, '0');
    const r = runSim({ ...cfgOf(mid.id), team: [id] }, 240);
    rows.push({ id, cls: HD.HERO[id].cls, rarity: HD.HERO[id].rarity, win: r.res.win, finished: r.finished, time: Math.round(r.res.time || 0) });
    if (r.errs.length || r.nan.length || !r.finished) bad.push(`${id}(${HD.HERO[id].cls}): fin=${r.finished} errs=${r.errs.join(' | ').slice(0, 400)} nan=${r.nan.slice(0, 2)}`);
  }
  report.solo = { stage: mid.id, level: mid.stages[0].enemyLevel, wins: rows.filter(r => r.win).length, unfinished: rows.filter(r => !r.finished).map(r => r.id), rows };
  write();
  assert.deepEqual(bad, []);
});

test('every skill type of every class casts in a live battle (castSkill → true, heroUsedSkill emitted, no errors)', () => {
  const need = new Map(); // cls:type → heroId
  for (const h of HD.HERO_LIST) for (const s of h.skills) { const k = h.cls + ':' + s.type; if (!need.has(k)) need.set(k, []); if (need.get(k).length < 2) need.get(k).push(h.id); }
  // greedy hero cover
  const left = new Set(need.keys()); const heroes = [];
  while (left.size) { let best = null, bn = 0; for (const k of left) for (const id of need.get(k)) { const n = HD.HERO[id].skills.filter(s => left.has(HD.HERO[id].cls + ':' + s.type)).length; if (n > bn) { bn = n; best = id; } } heroes.push(best); for (const s of HD.HERO[best].skills) left.delete(HD.HERO[best].cls + ':' + s.type); }
  const fired = new Set(); const fail = [];
  const off = EV.on('heroUsedSkill', (d) => { const h = HD.HERO[d.heroId]; const s = h?.skills.find(x => x.id === d.skillId); if (s) fired.add(h.cls + ':' + s.type); });
  for (const id of heroes) {
    const wm = warnMark();
    const hd = B.makeSimCtx({ ...cfgOf('1-1'), team: [id], waves: [{ enemies: [{ id: 'm_robot', level: 1, count: 6 }] }] });
    const ctx = hd.ctx; for (let k = 0; k < 45; k++) hd.step(1 / 30);
    const u = ctx.player;
    u.skillDefs.forEach((s, i) => {
      for (const e of ctx.units) if (e.side === 'enemy') { e.hp = Math.max(e.hp, e.maxHp * 0.9); }
      u.cds[i] = 0; u.busyUntil = 0; u.stunUntil = 0; if (u._st) { u._st.stunned = false; u._st.silenced = false; }
      const ok = ctx.castSkill(u, i);
      for (let k = 0; k < 90; k++) hd.step(1 / 30);
      if (!ok) fail.push(`${id} ${HD.HERO[id].cls}:${s.type} (${s.id}) castSkill returned false`);
    });
    const errs = [...(hd.errors || []), ...combatWarnings(wm)];
    if (errs.length) fail.push(`${id}: ${[...new Set(errs)].join(' | ').slice(0, 500)}`);
    for (const x of ctx.units) if (!Number.isFinite(x.hp)) fail.push(`${id}: NaN hp on ${x.id}`);
    hd.finish();
  }
  off();
  const notFired = [...need.keys()].filter(k => !fired.has(k));
  report.skillCoverage = { pairs: need.size, heroesUsed: heroes.length, fired: fired.size, notFired, fail };
  write();
  assert.deepEqual(fail, []);
  assert.deepEqual(notFired, []);
});

test('costume chosen in the save reaches the battle unit (model, skill names, fx colour, stats bonus)', () => {
  save.reset(); PG.newGame();
  const id = save.getS().team[0];
  const h = HD.HERO[id];
  const results = [];
  for (const c of h.costumes) {
    const hs = PG.ensureHero(id); if (!hs.costumes.includes(c.id)) hs.costumes.push(c.id);
    assert.ok(PG.setCostume(id, c.id), 'setCostume ' + c.id);
    const statsC = PG.heroStats(id);
    const hd = B.makeSimCtx({ ...cfgOf('1-1'), team: [id] }); hd.step(1 / 30);
    const u = hd.ctx.player;
    results.push({ c: c.id, unitCostume: u.costumeId, rigCostume: u.rig.costumeId, fx: u.fxColor, want: c.fxColor || null, names: u.skillDefs.map(s => s.name).join(','), atk: Math.round(statsC.atk) });
    const errs = hd.errors || []; hd.finish();
    assert.equal(u.costumeId, c.id, 'unit costume'); assert.deepEqual(errs, []);
    if (c.fxColor) assert.equal(u.fxColor, c.fxColor);
    for (const [sid, nm] of Object.entries(c.skillNames || {})) assert.ok(u.skillDefs.some(s => s.id === sid && s.name === nm), 'skillNames ' + sid);
  }
  report.costumeInBattle = results; write();
  const atkSet = new Set(results.map(r => r.atk));
  assert.ok(atkSet.size > 1, 'costume bonuses change stats');
});

test('saga2 escort/ally missions: allies spawn with their NPC identity and protect rule', () => {
  save.reset(); PG.newGame();
  const ms = Object.values(ENG.MISSION).filter(m => m.stages?.some(s => s.allyNpc));
  const rows = [];
  for (const m of ms.slice(0, 14)) {
    const i = m.stages.findIndex(s => s.allyNpc); const cfg = cfgOf(m.id, i);
    const hd = B.makeSimCtx({ ...cfg, team: save.getS().team.slice() }); hd.step(1 / 30);
    const a = (hd.ctx.allies || hd.ctx.units.filter(u => u.isAlly))[0];
    const raw = [].concat(m.stages[i].allyNpc)[0];
    rows.push({ m: m.id, raw: JSON.stringify(raw), spawned: !!a, name: a?.npcName, role: a?.allyRole, wantsProtect: !!(raw.protect || raw.role === 'escort'), npcSpecUsed: !!a?.def?.model && a?.def?.npc ? (a.def.model.colors?.primary !== '#38e1ff') : null });
    hd.finish();
  }
  report.allies = rows; write();
  const wrong = rows.filter(r => r.wantsProtect && r.role !== 'escort').map(r => `${r.m}: protect:true ally spawned as '${r.role}' (death does not fail the mission) ${r.raw}`);
  assert.deepEqual(rows.filter(r => !r.spawned).map(r => r.m), [], 'allies spawn');
  assert.deepEqual(wrong, []);
});

test('arena: 3v3 vs AI rival heroes (enemyHeroes) of random classes ends without errors', () => {
  save.reset(); PG.newGame();
  const bad = [];
  for (let i = 0; i < 4; i++) {
    const rivals = [0, 1, 2].map(() => ({ heroId: 'g' + String(1 + Math.floor(rnd() * 2000)).padStart(4, '0'), level: 1, stars: 1 }));
    const r = runSim({ mode: 'arena', arena: 'arena', team: save.getS().team.slice(), waves: [], enemyHeroes: rivals, enemyLevel: 1 }, 180);
    if (r.errs.length || r.nan.length || !r.finished) bad.push(`${rivals.map(x => x.heroId)}: fin=${r.finished} ${r.errs.join('|').slice(0, 300)} ${r.nan.slice(0, 2)}`);
  }
  assert.deepEqual(bad, []);
});
