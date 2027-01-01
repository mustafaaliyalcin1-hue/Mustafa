#!/usr/bin/env node
// NOVA LEJYON v2 — headless balance report (owner: balance).
//
//   node tools/balance.mjs                 → full report: story/quests/events/tower for 3 player teams, enemy-damage sweep,
//                                            12 generated classes (≈15 min on one core; --only to pick parts)
//   node tools/balance.mjs --quick         → fewer runs/fights, dt 0.05 (≈4 min)
//   node tools/balance.mjs --only story,quests,events,tower,classes,sweep   (any subset; sweep: --k 1,4,8,16)
//   node tools/balance.mjs --runs 3 --seed 7 --json /tmp/bal.json --dt 0.05 --bot builtin
//
// Every fight is a real battle.js `sim` (bot pilot, all v2 systems on) with Math.random seeded per run, so a report is
// reproducible on the same code (a warm-up fight runs first: the first sim of a process seeds lazy caches). Player teams are built in a throw-away save through progression.js helpers
// (newGame, ensureHero, equip, learnTalent, mastery xp). Missions go through story/engine.js stageCfgToBattle; multi-stage
// missions run every stage in order, carrying hero hp (cfg.startHp, like engine.playMission) and fail on the first lost stage. Mission `requires` (heroes/classes) are NOT enforced here — only the fight is measured.
//
// Programmatic use (tests): import { setupTeam, runCfg, runMission, towerCfg, classTeam, CLASS_IDS } from './balance.mjs'.
import { pathToFileURL } from 'node:url';

const quietCall = (fn) => { const w = console.warn, e = console.error, l = console.log; console.warn = () => {}; console.error = () => {}; console.log = () => {}; try { return fn(); } finally { console.warn = w; console.error = e; console.log = l; } };
const quietAsync = async (fn) => { const w = console.warn, e = console.error; console.warn = () => {}; console.error = () => {}; try { return await fn(); } finally { console.warn = w; console.error = e; } };

const [B, P, E, Eng, Ev, D, H, Save, Bal] = await quietAsync(() => Promise.all([
  import('../src/combat/battle.js'), import('../src/meta/progression.js'), import('../src/data/economy.js'),
  import('../src/story/engine.js'), import('../src/meta/events.js').catch(() => ({})), import('../src/data/story.js').catch(() => ({})),
  import('../src/data/heroes.js'), import('../src/core/save.js'), import('../src/data/balance.js'),
]));
await quietAsync(() => Eng.ready);

export const CLASS_IDS = ['kozmik', 'tanrisal', 'efsanevi', 'superguclu', 'teknolojik', 'buyucu', 'mutant', 'uzayli', 'boyutlar', 'savasci', 'destek', 'hiz'];
export const TEAMS = {
  starter: { label: 'Başlangıç (Sv1, yeni oyun)', ids: ['vektor', 'buzkiran', 'sancak'], fresh: true },
  mid: { label: 'Orta (Sv40 4★ K2, ekip. 3★+5, ust.3)', ids: ['vektor', 'buzkiran', 'sancak'], spec: { level: 40, stars: 4, tier: 2, gear: [3, 5], mastery: 3, talents: true } },
  late: { label: 'Geç (Sv80 6★ K4, ekip. 5★+10, ust.10, tüm yetenek ağacı)', ids: ['vektor', 'buzkiran', 'sancak'], spec: { level: 80, stars: 6, tier: 4, gear: [5, 10], mastery: 10, talents: true } },
};

// ------------------------------------------------------------------ seeded Math.random
function mulberry32(a) { return () => { a |= 0; a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
function withSeed(seed, fn) { const r = Math.random; Math.random = mulberry32(seed >>> 0); try { return fn(); } finally { Math.random = r; } }

// ------------------------------------------------------------------ team setup
const gearIdFor = (slot, rarity) => Object.values(E.GEAR_DEFS).find(g => g.slot === slot && g.rarity === rarity)?.id;
/**
 * Fresh save + team. spec: { level, stars, tier, gear:[rarity, lvl]|null, mastery: 0..10, talents: bool, skills?: n }.
 * spec null/fresh → plain newGame() (starter team as a new player has it). Returns { ids, power, stats }.
 */
export function setupTeam(ids, spec) {
  quietCall(() => P.newGame());
  const S = Save.getS();
  if (spec) {
    S.inventory.gear = [];
    for (const id of ids) {
      const h = P.ensureHero(id);
      h.unlocked = true; h.level = spec.level; h.stars = spec.stars; h.tier = spec.tier;
      const cap = spec.skills || Math.max(1, Math.min(E.SKILL_MAX || 10, E.skillCapAt?.(spec.level) ?? 10));
      h.skills = [cap, cap, cap, cap];
      h.gear = { weapon: null, armor: null, ring: null, emblem: null };
      if (spec.gear) for (const slot of E.GEAR_SLOTS) {
        const gid = gearIdFor(slot, spec.gear[0]); if (!gid) continue;
        const uid = `bal_${id}_${slot}`;
        S.inventory.gear.push({ uid, id: gid, lvl: spec.gear[1] || 0 });
        quietCall(() => P.equip(id, slot, uid, true));
      }
      const mlv = Math.max(0, Math.min(E.MASTERY_MAX || 10, spec.mastery || 0));
      h.mastery = { xp: (E.MASTERY_XP || [])[mlv] || 0, lv: mlv };
      h.talents = [];
      if (spec.talents) {
        const nodes = quietCall(() => P.talentNodes?.(id)) || [];
        for (let pass = 0; pass < 30; pass++) {
          let any = false;
          for (const n of nodes) if (!h.talents.includes(n.id) && quietCall(() => P.learnTalent(id, n.id))) any = true;
          if (!any) break;
        }
      }
    }
  }
  S.team = ids.slice(0, 3);
  const stats = ids.map(id => P.heroStats(id));
  return { ids: S.team, power: Math.round(stats.reduce((s, x) => s + (x.power || 0), 0)), stats };
}

/** Three generated heroes of a class with the given rarity (first by id; falls back to nearest rarity). */
export function classTeam(cls, rarity = 4, n = 3) {
  const all = (H.heroesByClass?.(cls) || []).filter(h => h.gen);
  for (const r of [rarity, rarity - 1, rarity + 1, rarity - 2, rarity + 2]) {
    const l = all.filter(h => h.rarity === r);
    if (l.length >= n) return l.slice(0, n).map(h => h.id);
  }
  return all.slice(0, n).map(h => h.id);
}

const isRanged = (h) => Math.max(0, ...((h?.basic?.combo) || []).map(x => x.range || 0)) >= 5;
/** Share of a class's generated heroes whose basic combo is ranged (≥5 m). */
export function rangedShare(cls) { const all = (H.heroesByClass?.(cls) || []).filter(h => h.gen); return all.length ? all.filter(isRanged).length / all.length : 0; }
/**
 * Representative sample of a class: n generated heroes of a rarity, stratified so the ranged/melee mix matches the whole class
 * (ranged basic combos clear fights much faster with the bot pilot, so an unrepresentative pick skews a class), picked evenly
 * spaced by id within each group. nRanged overrides the ranged count.
 */
export function classSample(cls, rarity = 4, n = 3, nRanged) {
  const all = (H.heroesByClass?.(cls) || []).filter(h => h.gen && h.rarity === rarity);
  if (all.length < n) return classTeam(cls, rarity, n);
  const R = all.filter(isRanged), M = all.filter(h => !isRanged(h));
  let k = nRanged ?? Math.round(n * rangedShare(cls));
  k = Math.max(0, Math.min(n, Math.min(R.length, k), k)); if (n - k > M.length) k = n - M.length;
  const spaced = (l, m) => Array.from({ length: m }, (_, i) => l[Math.floor((i + 0.5) * l.length / m)]);
  return [...spaced(R, k), ...spaced(M, n - k)].map(h => h.id);
}

// ------------------------------------------------------------------ bot pilot
/**
 * Same behaviour as battle.js botControls (sim default) with one fix: battle.js' bot presses 'attack' every frame even when the
 * target is out of reach, and each swing roots the hero, so against kiting enemies (healer/support AI such as m2_tamir_dronu,
 * m2_hiclik_sifacisi keeping 9-10 m away) it never closes in and kill stages time out. This bot only attacks within reach.
 * Use --bot builtin to measure with battle.js' own bot.
 */
const SKILL_KEYS = ['skill1', 'skill2', 'skill3', 'ult'];
export function toolBot() {
  const press = new Set();
  const move = { x: 0, y: 0 };
  let think = 0, holdAtk = false, blockT = 0;
  return {
    move, bot: true,
    update(dt, ctx) {
      move.x = 0; move.y = 0; holdAtk = false;
      if (blockT > 0) blockT -= dt;
      const p = ctx.player; if (!p || !p.alive) return;
      const tgt = ctx.nearest(p, 80);
      if (!tgt) return;
      const dx = tgt.pos.x - p.pos.x, dz = tgt.pos.z - p.pos.z, d = Math.hypot(dx, dz) || 1;
      const reach = Math.max(1.6, (p.combo?.[0]?.range || 2) * 0.8);
      if (blockT > 0) return;
      const F = ctx.camBasis?.f || { x: 0, z: -1 }, R = ctx.camBasis?.r || { x: 1, z: 0 };
      if (d > reach) { const wx = dx / d, wz = dz / d; move.x = wx * R.x + wz * R.z; move.y = wx * F.x + wz * F.z; }
      else holdAtk = true;
      if (d <= reach + 0.5) press.add('attack');
      think -= dt; if (think > 0) return; think = 0.4;
      for (let i = 3; i >= 0; i--) if (p.skillDefs?.[i] && !(p.cds[i] > 0) && d < 9 && Math.random() < 0.6) { press.add(SKILL_KEYS[i]); break; }
      if (d < 3 && Math.random() < 0.08) press.add('dodge');
      if (p.hp / p.maxHp < 0.3 && ctx.switchCd <= 0) press.add('switch1');
      if (d < reach + 2.5 && Math.random() < 0.18) press.add('heavy');
      if (d < 7 && Math.random() < 0.07) press.add('jump');
      if (d < 3.2 && (tgt.state === 'attack' || tgt.state === 'skill') && Math.random() < 0.3) { blockT = 0.45; press.add('block'); }
      if (ctx.team?.assist && Math.random() < 0.08) press.add(Math.random() < 0.5 ? 'assist1' : 'assist2');
      if ((ctx.team?.gauge || 0) >= 100) press.add('teamult');
    },
    pressed(n) { const h = press.has(n); press.delete(n); return h; },
    held(n) { return (n === 'attack' && holdAtk) || (n === 'block' && blockT > 0); },
    dispose() {},
  };
}
let BOT = 'tool';
export function setBot(b) { BOT = b === 'builtin' ? 'builtin' : 'tool'; }

// ------------------------------------------------------------------ fights
let DT = 1 / 30;
let SPLIT = false;
export function setSplit(v) { SPLIT = !!v; }
export function setDt(dt) { DT = dt; }
/** One sim of a battle config; seconds cap = timeLimit + 5 or `cap`. Returns { win, time, finished, hp, errors }. */
export function runCfg(cfg, seed = 1, cap = 240) {
  // slow-mo / hit-stop make battle time run slower than sim time → generous cap for time-limited (survive) stages
  const lim = cfg.timeLimit ? cfg.timeLimit * 1.6 + 20 : cap;
  const r = withSeed(seed, () => quietCall(() => B.sim(cfg, lim, { dt: DT, controls: BOT === 'tool' ? toolBot() : undefined })));
  const hp = Array.isArray(r.heroHpLeft) && r.heroHpLeft.length ? r.heroHpLeft.reduce((a, b) => a + b, 0) / r.heroHpLeft.length : 0;
  return { win: !!r.win, time: r.time || 0, finished: !!r.finished, hp, hpLeft: Array.isArray(r.heroHpLeft) ? r.heroHpLeft.slice() : [], kills: r.kills || 0, errors: (r.errors || []).length, wave: r.wave };
}
/** All stages of a story mission in order (fails on the first lost stage). */
export function runMission(mid, team, seed = 1, cfgMod) {
  const m = Eng.MISSION?.[mid];
  if (!m || !(m.stages || []).length) return null;
  let time = 0, hp = 1, last = null, split = false;
  for (let i = 0; i < m.stages.length; i++) {
    const cfg = Eng.stageCfgToBattle(m, i);
    if (!cfg) return null;
    cfg.team = team.slice();
    if (i > 0 && last?.hpLeft?.length) cfg.startHp = last.hpLeft.slice();
    if (cfgMod) cfgMod(cfg);
    if (cfg.enemyHeroes?.length && cfg.waves?.length && SPLIT) {
      // --split: older battle.js never started `waves` when a stage also had `enemyHeroes` (stage hung until timeout);
      // this measures such a stage as enemy heroes first, then the waves. Current battle.js runs both (waves after 2.5 s).
      split = true;
      const a = runCfg({ ...cfg, waves: [] }, seed * 101 + i);
      if (!a.win) last = a;
      else { const b2 = runCfg({ ...cfg, enemyHeroes: undefined }, seed * 101 + i + 50); last = { ...b2, time: a.time + b2.time, errors: a.errors + b2.errors }; }
    } else last = runCfg(cfg, seed * 101 + i);
    time += last.time; hp = last.hp;
    if (!last.win) return { win: false, time, hp: 0, stage: i + 1, stages: m.stages.length, errors: last.errors, split, timeout: !last.finished };
  }
  return { win: true, time, hp, stage: m.stages.length, stages: m.stages.length, errors: last?.errors || 0, split };
}
export function towerCfg(floor, team) {
  const fl = D.towerFloor?.(floor); if (!fl) return null;
  return { mode: 'tower', arena: fl.arena, enemyLevel: fl.level, waves: fl.waves, timeLimit: fl.timeLimit, objective: fl.boss ? 'boss' : 'kill', team: team.slice() };
}
export function eventCfg(mid, team) {
  const cfg = quietCall(() => Ev.missionConfig?.(mid));
  if (!cfg) return null;
  cfg.team = team.slice();
  return cfg;
}
/** First sim of a process consumes extra random numbers (lazy caches); run one throw-away fight so later runs are comparable. */
let warmed = false;
export function warmup() {
  if (warmed) return; warmed = true;
  const t = setupTeam(TEAMS.starter.ids, null);
  runMission('1-1', t.ids, 1);
}
function missionLevel(mid) { const m = Eng.MISSION?.[mid]; return m ? Math.max(1, ...(m.stages || []).map(s => s.enemyLevel || 1)) : 0; }

// ------------------------------------------------------------------ report helpers
const pad = (s, n) => String(s).padEnd(n);
const lpad = (s, n) => String(s).padStart(n);
const pct = (x) => (x == null ? '  -' : lpad(Math.round(x * 100) + '%', 4));
function agg(rs) {
  const ok = rs.filter(Boolean);
  if (!ok.length) return null;
  const wins = ok.filter(r => r.win);
  return { n: ok.length, wr: wins.length / ok.length, t: wins.length ? wins.reduce((s, r) => s + r.time, 0) / wins.length : null, hp: wins.length ? wins.reduce((s, r) => s + r.hp, 0) / wins.length : 0, err: ok.reduce((s, r) => s + (r.errors || 0), 0), split: ok.some(r => r.split), timeouts: ok.filter(r => !r.win && r.timeout).length, stage: ok.filter(r => !r.win && r.stage).map(r => r.stage) };
}
const fmtRow = (name, a, extra = '') => a ? `${pad(name, 30)} ${pct(a.wr)}  ${a.t == null ? '    -' : lpad(Math.round(a.t) + 's', 5)}  hp ${pct(a.hp)}  n=${a.n}${a.err ? ' err=' + a.err : ''}${a.split ? ' *' : ''}${a.timeouts ? ' süre-aşımı=' + a.timeouts : ''}${a.stage?.length && a.wr < 1 ? ' kayıp-aşama=' + a.stage.join('/') : ''} ${extra}` : `${pad(name, 30)}  (yok)`;

// representative content per team (id, label)
const STORY = {
  starter: ['1-1', '1-2', '1-3', '1-4', '1-8', 'hq-vektor-1', 'hq-buzkiran-1'],
  mid: ['3-8', '4-4', '4-8', '6-1', '6-4', '6-6', '6-8', 's2-1-1', 's2-1-8', 'hq-sancak-3', 'hq-volkar-4', 'cq-kozmik-4', 'cq-hiz-5'],
  late: ['8-8', '10-10', 's2-4-4', 's2-4-7', 's2-8-5', 's2-8-9', 's3-4-8', 's3-8-8', 's4-3-10', 's4-6-6', 'hq-omnar-5', 'cq-kozmik-6', 'cq-hiz-6'],
};
const TOWER = { starter: [1, 5, 10], mid: [25, 30, 40], late: [60, 80, 100] };
const EVENTS_M = { starter: ['ev1_m1', 'ev1_m8'], mid: ['ev1_m4', 'ev1_m8'], late: ['ev1_m8', 'ev3_m8'] };

// fair class benchmark: fixed fights; enemy hp × r and atk × r × CLASS_ATK where r = team power / mean power of all class teams.
// Each team runs once per hero order rotation (the bot pilots the lead hero; the others assist / tag in), so every hero leads.
// Score: a run counts as a win if the team cleared the fight within CLASS_LIMIT × the median clear time of all classes on that
// fight (a DPS + survival check, i.e. a "fair" time-limited fight). Also reported: time ratio vs median (losses = 2.0).
const CLASS_FIGHTS = [
  { id: '4-4', label: '4-4 boss Sv40' },
  { id: '4-7', label: '4-7 dalga Sv45' },
  { id: '3-6', label: '3-6 dalga Sv30' },
];
export const CLASS_ATK = 2.5;
export const CLASS_LIMIT = 1.0;   // time limit = CLASS_LIMIT × median clear time (≈50 % average win rate)
export const CLASS_SPEC = { level: 40, stars: 4, tier: 2, gear: null, mastery: 0, talents: false };
const rot = (a, k) => a.slice(k).concat(a.slice(0, k));
const median = (a) => { const b = a.slice().sort((x, y) => x - y); return b.length ? (b.length % 2 ? b[(b.length - 1) / 2] : (b[b.length / 2 - 1] + b[b.length / 2]) / 2) : 0; };

/** Runs the class benchmark; returns { classes:{cls:{...}}, summary }. opts { fights, rarities, seed, log } */
export function classBench(opts = {}) {
  const fights = opts.fights || CLASS_FIGHTS;
  const rarities = opts.rarities || [4, 3];
  const seed0 = opts.seed ?? 1;
  const log = opts.log || (() => {});
  const groups = [];
  for (const cls of opts.classes || CLASS_IDS) {
    // ranged count over all rarities matches the class share (e.g. 6 heroes × 55 % → 3 ranged), split across rarities
    const total = Math.round(3 * rarities.length * rangedShare(cls));
    let left = total;
    rarities.forEach((r, i) => { const k = i === rarities.length - 1 ? left : Math.min(3, Math.round(total / rarities.length + (i === 0 ? 0.01 : 0))); left -= k; groups.push({ cls, rarity: r, ids: classSample(cls, r, 3, Math.max(0, Math.min(3, k))) }); });
  }
  for (const g of groups) g.power = setupTeam(g.ids, CLASS_SPEC).power;
  const meanBy = {};
  for (const r of rarities) { const gs = groups.filter(g => g.rarity === r); meanBy[r] = opts.meanPower?.[r] ?? gs.reduce((s, g) => s + g.power, 0) / gs.length; }
  // raw runs
  const runs = []; // {cls, f, t, win, hp}
  for (const g of groups) {
    const k = g.power / meanBy[g.rarity];
    g.norm = k;
    for (let fi = 0; fi < fights.length; fi++) for (let o = 0; o < g.ids.length; o++) for (let sd = 0; sd < (opts.seeds || 1); sd++) {
      const ids = rot(g.ids, o);
      setupTeam(ids, CLASS_SPEC);
      const r = runMission(fights[fi].id, ids, seed0 + sd * 104729 + o * 7919 + fi * 13, (cfg) => {
        const m = cfg.modifiers || {};
        cfg.modifiers = { ...m, ...(opts.mods || {}), enemyHp: (m.enemyHp ?? 1) * k, enemyAtk: (m.enemyAtk ?? 1) * k * (opts.atk ?? CLASS_ATK) };
        cfg.timeLimit = undefined;
      });
      if (r) runs.push({ cls: g.cls, rarity: g.rarity, fi, win: r.win, t: r.time, hp: r.hp });
    }
  }
  // opts.medians: reuse the median clear times of an earlier full run (to re-test a few classes against the same limits)
  const lim = fights.map((f, fi) => CLASS_LIMIT * (opts.medians?.[fi] ?? median(runs.filter(x => x.fi === fi && x.win).map(x => x.t))));
  const med = lim.map(x => x / CLASS_LIMIT);
  const classes = {};
  for (const cls of opts.classes || CLASS_IDS) {
    const rs = runs.filter(x => x.cls === cls);
    const per = fights.map((f, fi) => {
      const q = rs.filter(x => x.fi === fi);
      const w = q.filter(x => x.win && x.t <= lim[fi]);
      const ok = q.filter(x => x.win);
      return { wr: q.length ? w.length / q.length : 0, survive: q.length ? ok.length / q.length : 0, t: ok.length ? ok.reduce((s, x) => s + x.t, 0) / ok.length : null, hp: ok.length ? ok.reduce((s, x) => s + x.hp, 0) / ok.length : 0, n: q.length };
    });
    const ratio = rs.map(x => (x.win ? x.t / (med[x.fi] || 1) : 2));
    const gs = groups.filter(g => g.cls === cls);
    classes[cls] = {
      ids: gs.map(g => g.ids).flat(), power: Math.round(gs.reduce((s, g) => s + g.power, 0) / gs.length), norm: gs.reduce((s, g) => s + g.norm, 0) / gs.length,
      wr: per.reduce((s, a) => s + a.wr, 0) / per.length, survive: per.reduce((s, a) => s + a.survive, 0) / per.length,
      timeRatio: ratio.reduce((a, b) => a + b, 0) / (ratio.length || 1), fights: per,
    };
  }
  const wrs = Object.values(classes).map(c => c.wr);
  const avg = wrs.reduce((a, b) => a + b, 0) / (wrs.length || 1);
  const outliers = Object.entries(classes).filter(([, c]) => Math.abs(c.wr - avg) > 0.15).map(([k, c]) => ({ cls: k, wr: c.wr }));
  return { classes, meanPower: meanBy, fights: fights.map((f, i) => ({ ...f, median: med[i], limit: lim[i] })), summary: { avg, min: Math.min(...wrs), max: Math.max(...wrs), outliers } };
}

export async function main(argv = process.argv.slice(2)) {
  const arg = (k, d) => { const i = argv.indexOf('--' + k); return i >= 0 ? argv[i + 1] : d; };
  const quick = argv.includes('--quick');
  const runs = Math.max(1, +arg('runs', quick ? 2 : 4));
  const seed0 = +arg('seed', 1);
  const only = new Set(String(arg('only', 'story,quests,events,tower,classes,sweep')).split(','));
  const jsonOut = arg('json', null);
  setDt(+arg('dt', quick ? 1 / 20 : 1 / 30));
  setSplit(argv.includes('--split'));
  setBot(arg('bot', 'tool'));
  warmup();
  const t0 = Date.now();
  const out = { teams: {}, classes: {}, meta: { runs, seed: seed0, dt: DT } };
  const log = (...a) => console.log(...a);

  log(`NOVA LEJYON denge raporu — ${runs} koşu/satır, dt=${DT.toFixed(3)}, tohum ${seed0}, pilot: ${BOT === 'tool' ? 'araç botu (yalnız menzilde saldırır)' : 'battle.js botu'}`);
  log('Sütunlar: kazanma oranı · ort. temizleme süresi (kazanılanlar) · ort. kalan can (kazanılanlar)');
  log(SPLIT ? '* = enemyHeroes + waves içeren aşama iki ayrı savaş olarak ölçüldü (--split)\n' : '');

  const teamParts = ['story', 'quests', 'events', 'tower'].some(k => only.has(k));
  for (const [tk, T] of Object.entries(teamParts ? TEAMS : {})) {
    const team = setupTeam(T.ids, T.fresh ? null : T.spec);
    const rows = [];
    log(`== ${T.label} — güç ${team.power} (${team.stats.map(s => s.power).join(' / ')})`);
    const doRow = (key, name, fn, lvl) => {
      const rs = []; for (let r = 0; r < runs; r++) { setupTeam(T.ids, T.fresh ? null : T.spec); rs.push(fn(seed0 + r * 7919)); }
      const a = agg(rs);
      const rec = lvl ? Bal.recommendedPower(lvl) : null;
      const extra = lvl ? `Sv${lvl} öneri ${rec} (oran ${(team.power / rec).toFixed(2)})` : '';
      log(fmtRow(name, a, extra)); rows.push({ key, name, ...a, level: lvl, rec });
    };
    if (only.has('story') || only.has('quests')) for (const mid of STORY[tk]) {
      const isQ = /^(hq|cq)-/.test(mid);
      if ((isQ && !only.has('quests')) || (!isQ && !only.has('story'))) continue;
      const m = Eng.MISSION?.[mid]; if (!m) { log(fmtRow(mid, null)); continue; }
      doRow(mid, `${mid} ${m.type}${m.stages.length > 1 ? ' ×' + m.stages.length : ''}`, (s) => runMission(mid, team.ids, s), missionLevel(mid));
    }
    if (only.has('events')) for (const mid of EVENTS_M[tk]) {
      const c0 = eventCfg(mid, team.ids); if (!c0) { log(fmtRow(mid, null)); continue; }
      doRow(mid, `etkinlik ${mid}`, (s) => runCfg(eventCfg(mid, team.ids), s), c0.enemyLevel);
    }
    if (only.has('tower')) for (const f of TOWER[tk]) {
      const c0 = towerCfg(f, team.ids); if (!c0) continue;
      doRow('kule' + f, `kule kat ${f}`, (s) => runCfg(towerCfg(f, team.ids), s), c0.enemyLevel);
    }
    out.teams[tk] = { power: team.power, rows };
    log('');
  }

  if (only.has('classes')) {
    const fights = quick ? CLASS_FIGHTS.slice(0, 2) : CLASS_FIGHTS;
    const rarities = quick ? [4] : [4, 3];
    log(`== Üretilmiş sınıflar — sınıf başına ${rarities.map(r => '3× nadirlik ' + r).join(' + ')} kahraman (menzilli/yakın oranı sınıfın tamamıyla aynı), Sv${CLASS_SPEC.level} ${CLASS_SPEC.stars}★ K${CLASS_SPEC.tier}, ekipmansız;`);
    log(`   düşman can × r, saldırı × r × ${CLASS_ATK} (r = takım gücü / ortalama); her kahraman bir kez önde; kazanma = tüm sınıfların medyan süresi içinde temizlemek`);
    log(`   koşu: ${Math.max(1, Math.round(runs / 2))} tohum × 3 sıra × ${fights.length} savaş × ${rarities.length} nadirlik`);
    const cb = classBench({ fights, rarities, seed: seed0, seeds: Math.max(1, Math.round(runs / 2)) });
    log(`   süre sınırları: ${cb.fights.map(f => `${f.label} ${Math.round(f.limit)}s`).join(', ')}`);
    log(`${pad('sınıf', 11)} ${lpad('güç', 6)} ${lpad('r', 5)}  ${fights.map(f => pad(f.label, 22)).join(' ')} ${lpad('hayatta', 7)} ${lpad('süre×', 6)} ${lpad('NORM', 5)}`);
    for (const [cls, c] of Object.entries(cb.classes)) {
      log(`${pad(cls, 11)} ${lpad(c.power, 6)} ${lpad(c.norm.toFixed(2), 5)}  ${c.fights.map(a => pad(`${pct(a.wr)} ${a.t == null ? '   -' : lpad(Math.round(a.t) + 's', 4)} hp${pct(a.hp)}`, 22)).join(' ')} ${lpad(pct(c.survive), 7)} ${lpad(c.timeRatio.toFixed(2), 6)} ${lpad(pct(c.wr), 5)}`);
    }
    out.classes = cb.classes; out.classSummary = cb.summary; out.classFights = cb.fights; out.classMeanPower = cb.meanPower;
    log(`ortalama normalize kazanma ${pct(cb.summary.avg)}, aralık ${pct(cb.summary.min)}..${pct(cb.summary.max)}; ±15% dışı: ${cb.summary.outliers.length ? cb.summary.outliers.map(o => o.cls + ' ' + pct(o.wr)).join(', ') : 'yok'}`);
  }
  if (only.has('sweep')) {
    // how much enemy damage would the targets need? enemyAtk × k on the target content (mid: saga1 ch6 ≈70 %, late: s4-6-6 ≈50 %)
    log('== Hedef taraması — düşman saldırısı × k (yalnız ölçüm; oyunda değişiklik yok)');
    const ks = String(arg('k', '1,2,4,8')).split(',').map(Number).filter(x => x > 0);
    const SW = { mid: ['6-1', '6-4', '6-6', '6-8'], late: ['s4-6-6'] };
    out.sweep = {};
    for (const [tk, mids] of Object.entries(SW)) {
      const T = TEAMS[tk];
      for (const k of ks) {
        const rs = [];
        for (const mid of mids) for (let r = 0; r < runs; r++) { setupTeam(T.ids, T.spec); rs.push(runMission(mid, T.ids, seed0 + r * 7919, (cfg) => { cfg.modifiers = { ...(cfg.modifiers || {}), enemyAtk: (cfg.modifiers?.enemyAtk ?? 1) * k }; })); }
        const a = agg(rs);
        (out.sweep[tk] ||= {})[k] = a;
        log(fmtRow(`${tk} ${mids.join('+')} atk×${k}`, a));
      }
    }
  }
  log(`\nsüre ${((Date.now() - t0) / 1000).toFixed(1)} s`);
  if (jsonOut) { const fs = await import('node:fs'); fs.writeFileSync(jsonOut, JSON.stringify(out, null, 1)); log('json → ' + jsonOut); }
  return out;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main().then(() => process.exit(0), (e) => { console.error(e); process.exit(1); });
}
