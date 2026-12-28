// NOVA LEJYON v2 — Görev Haritası (agent "missionmap"). CONTRACT_V2.md §9 / §12.
//
// Screens (registered with shell.registerScreen at module top level, no DOM at import):
//   'sagas' — saga selector: 4 main sagas + Kahraman Hikâyeleri + Gizli Görevler as big cinematic cards (procedural SVG art,
//             key-hero portraits, progress %, stars, endings reached, hidden found, lock reason) + "Devam Et".
//   'saga'  — params { id (or saga), chapter? (chapter id or 1-based index), mission? }: chapter-by-chapter mission MAP.
//             Chapter tabs (≤ 12 chapters) or a virtualized, searchable chapter list with hero/class filters (Kahraman
//             Hikâyeleri ≈ 45 chapters). Per chapter: nodes on a winding path (SVG connections from unlock conditions, branches for
//             flag paths), node states cleared(★)/open/locked(🔒)/hidden("???"), bigger boss nodes, choice/ending/epilog marks.
//             Tapping a node opens the detail panel (type, status, description, dialogue preview, requirements, recommended vs
//             team power, enemy portraits, stages, rewards, star conditions, choice/ending info, "Başla" → engine.playMission).
//             "Sonlar" tab = endings gallery of the saga.
// When no hidden.js content exists (no SAGA.gizli) the Gizli card/map is built from every main saga's hidden missions.
// 'story' (v1) stays registered by modes.js — not touched here.
//
// Exports: SCREENS {sagas, saga}, sagaList() → card data, gizliSaga() → Saga, layoutChapter(chapter) → {nodes, edges, width},
//          missionView(id) → detail data, chapterRows(saga, filter) → filtered chapter list, __setHooks({playMission, go, toast, modal}).
import { injectCSS, h } from './dom.js';
import * as Shell from './shell.js';
import * as E from '../story/engine.js';
import * as Por from './portraits.js';
import * as P from '../meta/progression.js';
import * as HD from '../data/heroes.js';
import * as CM from '../data/classmap.js';
import * as En from '../models/enemies.js';
import * as Au from '../audio/audio.js';
import { getS } from '../core/save.js';
import { on } from '../core/events.js';

// ------------------------------------------------------------------ helpers
let hooks = {};
/** Tests: override {playMission, go, toast, modal}. */
export function __setHooks(x) { hooks = x || {}; }
const hasDOM = () => typeof document !== 'undefined';
const safe = (fn, fb) => { try { const v = fn(); return v === undefined || v === null ? fb : v; } catch (e) { return fb; } };
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const fmtN = (n) => { try { return Math.round(n || 0).toLocaleString('tr-TR'); } catch (e) { return String(Math.round(n || 0)); } };
const sfx = (n) => { try { Au.audio?.play?.(n); } catch (e) { /* ignore */ } };
const toast = (t, o) => { if (hooks.toast) return hooks.toast(t); try { Shell.toast?.(t, o); } catch (e) { /* ignore */ } };
const go = (n, p, o) => { if (hooks.go) return hooks.go(n, p, o); return Shell.go?.(n, p, o); };
const modal = (o) => (hooks.modal || Shell.modal)?.(o);
const isObj = (o) => !!o && typeof o === 'object' && !Array.isArray(o);
const lower = (s) => safe(() => HD.normTR?.(s), null) ?? String(s || '').toLocaleLowerCase('tr-TR');
/** portrait()/icons return SVG markup or a data URL → HTML string */
function art(s, cls = '') {
  if (!s) return '';
  s = String(s);
  if (s.trim().startsWith('<')) return `<span class="mm-art ${cls}">${s}</span>`;
  return `<img class="mm-art ${cls}" src="${esc(s)}" alt="" draggable="false">`;
}
/** SVG markup → <img> data URL (keeps the DOM small: an image is one node however detailed the SVG is). */
function img(svg, cls = '') {
  if (!svg) return '';
  svg = String(svg);
  if (!svg.trim().startsWith('<')) return art(svg, cls);
  const url = safe(() => Por.toDataURL?.(svg), null) || ('data:image/svg+xml;utf8,' + encodeURIComponent(svg));
  return art(url, cls);
}
function rng(seed) { let a = 0; for (const c of String(seed)) a = (a * 31 + c.charCodeAt(0)) | 0; return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const heroDef = (id) => HD.HERO?.[id] || null;
const heroName = (id) => heroDef(id)?.name || id;
const className = (c) => CM.CLASS_NAMES?.[c] || HD.CLASSES?.[c]?.name || c;
const enemyDef = (id) => safe(() => En.enemyDef?.(id), null) || En.ENEMIES?.[id] || null;
const itemName = (id) => P.ITEMS?.[id]?.name || id;
const team = () => (getS()?.team || []).filter(Boolean);
const teamPower = () => safe(() => P.teamPower?.(team()), 0);

let NPC = {};      // speaker id → {name, color} from saga files (loaded lazily, optional)
let npcLoaded = null;
function loadNpcs() {
  if (npcLoaded) return npcLoaded;
  const grab = (m) => { const n = m?.NPCS; if (isObj(n)) for (const [k, v] of Object.entries(n)) if (isObj(v)) NPC[k] = { name: v.name, color: v.color, title: v.title }; };
  npcLoaded = Promise.all([import('../story/saga1.js'), import('../story/saga2.js'), import('../story/saga3.js'), import('../story/saga4.js')]
    .map(p => p.then(grab).catch(() => null))).then(() => NPC);
  return npcLoaded;
}
function whoName(who) {
  if (!who || who === 'anlatici') return 'Anlatıcı';
  return heroDef(who)?.name || NPC[who]?.name || enemyDef(who)?.name || String(who).replace(/^n\d?_|^npc_/, '').replace(/_/g, ' ');
}
function whoArt(who) {
  if (heroDef(who)) return art(safe(() => Por.portrait?.(who), ''), 'pt');
  if (who && who !== 'anlatici' && enemyDef(who)) return art(safe(() => Por.enemyPortrait?.(who), ''), 'pt');
  const c = NPC[who]?.color || (who === 'anlatici' ? '#64748b' : '#7c3aed');
  return `<span class="mm-art pt mm-ini" style="background:${esc(c)}">${esc(whoName(who)[0] || '?')}</span>`;
}

// ------------------------------------------------------------------ icons (24×24 stroke)
const sv = (d) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
const IC = {
  battle: sv('<path d="M14.5 17.5 3 6V3h3l11.5 11.5"/><path d="m13 19 6-6"/><path d="m16 16 4 4"/><path d="m19 21 2-2"/>'),
  multi: sv('<path d="m12 2 9 5-9 5-9-5 9-5z"/><path d="m3 12 9 5 9-5"/><path d="m3 17 9 5 9-5"/>'),
  boss: sv('<path d="M12 3c-4.4 0-8 3.1-8 7 0 2.4 1.3 4.5 3.3 5.8V19a2 2 0 0 0 2 2h5.4a2 2 0 0 0 2-2v-3.2c2-1.3 3.3-3.4 3.3-5.8 0-3.9-3.6-7-8-7z"/><circle cx="9" cy="11" r="1.6" fill="currentColor"/><circle cx="15" cy="11" r="1.6" fill="currentColor"/><path d="M10 21v-3M14 21v-3"/>'),
  choice: sv('<path d="M6 3v6a6 6 0 0 0 6 6h0a6 6 0 0 1 6 6"/><path d="M18 3v6a6 6 0 0 1-3 5.2"/><path d="m3 6 3-3 3 3"/><path d="m15 6 3-3 3 3"/>'),
  defense: sv('<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>'),
  escort: sv('<circle cx="8" cy="5" r="2"/><path d="M6 21v-6l-2-3 3-4h2l3 4"/><circle cx="17" cy="7" r="2"/><path d="M15 21v-5l-1-3 2-3h2l2 3v8"/>'),
  survival: sv('<path d="M6 2h12M6 22h12"/><path d="M7 2c0 5 10 5 10 10S7 17 7 22"/><path d="M17 2c0 5-10 5-10 10s10 5 10 10"/>'),
  explore: sv('<circle cx="12" cy="12" r="9"/><path d="m16 8-2.5 5.5L8 16l2.5-5.5L16 8z"/>'),
  hero_quest: sv('<circle cx="12" cy="7" r="4"/><path d="M4 21c0-4.4 3.6-8 8-8s8 3.6 8 8"/>'),
  epilog: sv('<path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20V3H6.5A2.5 2.5 0 0 0 4 5.5z"/><path d="M4 19.5A2.5 2.5 0 0 0 6.5 22H20v-5"/>'),
  lock: sv('<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>'),
  star: sv('<path d="m12 2 3 6.5 7 .8-5.2 4.8 1.5 7L12 17.6 5.7 21l1.5-7L2 9.3l7-.8z"/>'),
  eye: sv('<path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>'),
  close: sv('<path d="M18 6 6 18M6 6l12 12"/>'),
  search: sv('<circle cx="11" cy="11" r="7"/><path d="m21 21-4.3-4.3"/>'),
  play: sv('<path d="M7 4v16l13-8z" fill="currentColor"/>'),
  scroll: sv('<path d="M8 21h11a2 2 0 0 0 2-2v-2H10v2a2 2 0 1 1-4 0V5a2 2 0 0 0-2-2H3"/><path d="M19 17V5a2 2 0 0 0-2-2H4"/>'),
};
/** One-element icon: <i> masked with the SVG (keeps the DOM small; colour = currentColor). */
const ico = (n) => `<i class="mm-i i-${n}"></i>`;
function iconCSS() {
  return Object.entries(IC).map(([k, svg]) => {
    const u = 'data:image/svg+xml;utf8,' + encodeURIComponent(svg.replace('stroke="currentColor"', 'stroke="#000"').replace(/fill="currentColor"/g, 'fill="#000"'));
    return `.mm-i.i-${k}{-webkit-mask-image:url("${u}");mask-image:url("${u}")}`;
  }).join('\n') + '\n.mm-i{display:inline-block;width:1em;height:1em;flex:none;background:currentColor;-webkit-mask-repeat:no-repeat;mask-repeat:no-repeat;-webkit-mask-size:contain;mask-size:contain;-webkit-mask-position:center;mask-position:center;font-style:normal}';
}
const TYPE_NAME = { battle: 'Savaş', multi: 'Çok Aşamalı', boss: 'Boss', hero_quest: 'Kahraman Görevi', choice: 'Seçim', explore: 'Keşif',
  defense: 'Savunma', escort: 'Eskort', survival: 'Hayatta Kalma', epilog: 'Epilog' };
const STATUS_NAME = { cleared: 'Tamamlandı', open: 'Açık', locked: 'Kilitli', hidden: 'Keşfedilmedi' };
const ROMAN = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII'];
const ending_color = { A: '#facc15', B: '#94a3b8', gizli: '#c084fc' };

// ------------------------------------------------------------------ data: sagas
let GZ = null, gzKey = '';
/** Gizli saga: hidden.js content when present, otherwise every main saga's hidden missions grouped per saga. */
export function gizliSaga() {
  if (E.SAGA?.gizli) return E.SAGA.gizli;
  const key = (E.ALL_SAGAS || []).map(s => s.id + s.chapters.length).join('|') + Object.keys(E.MISSION || {}).length;
  if (GZ && gzKey === key) return GZ;
  const chapters = [];
  for (const s of E.ALL_SAGAS || []) {
    if (s.kind !== 'main') continue;
    const ms = s.chapters.flatMap(c => c.missions).filter(m => m.hidden);
    if (ms.length) chapters.push({ id: 'gz-' + s.id, name: s.name, sub: `${ms.length} gizli görev`, from: s.id, independent: true, missions: ms });
  }
  GZ = { id: 'gizli', name: 'Gizli Görevler', kind: 'hidden', virtual: true, color: '#f472b6',
    desc: 'Destanların karanlık köşelerinde saklanan görevler: alternatif yollar, gizli patronlar ve sırlar. Koşulları sağladıkça ortaya çıkarlar.',
    chapters };
  gzKey = key;
  return GZ;
}
function sagaById(id) {
  if (id === 'gizli') return gizliSaga();
  if (id === 'story') return E.SAGA?.saga1 || null;
  return E.SAGA?.[id] || null;
}
function sagaTitle(s) { return s?.kind === 'quests' ? 'Kahraman Hikâyeleri' : (s?.name || ''); }
/** Progress of any saga (virtual gizli included). */
function progress(s) {
  if (!s) return { pct: 0, cleared: 0, total: 0, stars: 0, maxStars: 0, hidden: { found: 0, total: 0 }, unlocked: false, reason: '', endings: [], chapters: [] };
  if (!s.virtual) return safe(() => E.sagaProgress(s.id), null) || progress(null);
  let cleared = 0, total = 0, stars = 0, found = 0;
  const chapters = s.chapters.map(ch => {
    let c = 0, st = 0;
    for (const m of ch.missions) { const ms = E.missionStars(m.id) || 0; if (ms) c++; st += ms; if (E.missionStatus(m.id) !== 'hidden') found++; }
    cleared += c; total += ch.missions.length; stars += st;
    return { id: ch.id, name: ch.name, cleared: c, total: ch.missions.length, stars: st };
  });
  return { id: s.id, name: s.name, cleared, total, stars, maxStars: total * 3, pct: total ? Math.round(cleared / total * 100) : 0,
    hidden: { found, total }, complete: total > 0 && cleared === total, unlocked: true, reason: '', endings: [], chapters };
}
/** Card data for the saga selector: [{id, saga, title, tag, color, desc, pct, ..., unlocked, reason, heroes:[ids]}] */
export function sagaList() {
  const out = [];
  const mains = (E.ALL_SAGAS || []).filter(s => s.kind === 'main');
  mains.forEach((s, i) => out.push(card(s, `DESTAN ${ROMAN[i] || i + 1}`)));
  const hq = (E.ALL_SAGAS || []).find(s => s.kind === 'quests');
  if (hq) out.push(card(hq, 'KAHRAMANLAR'));
  for (const s of (E.ALL_SAGAS || []).filter(s => s.kind !== 'main' && s.kind !== 'quests' && s.id !== 'gizli')) out.push(card(s, 'YAN DESTAN'));
  const gz = gizliSaga();
  if (gz.chapters.length) out.push(card(gz, 'GİZLİ'));
  return out;
}
function keyHeroes(s, n = 3) {
  const out = [];
  const add = (id) => { if (id && heroDef(id) && !out.includes(id)) out.push(id); };
  for (const ch of s.chapters) {
    if (out.length >= n) break;
    add(ch.hero);
    for (const l of ch.intro || []) add(l?.who);
    for (const m of ch.missions.slice(0, 2)) for (const l of m.dialogue || []) add(l?.who);
  }
  return out.slice(0, n);
}
function card(s, tag) {
  const pr = progress(s);
  const st = s.virtual ? { ok: true, reason: '' } : safe(() => E.sagaStatus(s.id), { ok: true, reason: '' });
  const ends = s.virtual ? [] : safe(() => E.endingsList(s.id), []);
  return { id: s.id, saga: s, title: sagaTitle(s), tag, color: s.color || '#38e1ff', desc: s.desc || '', sub: s.sub || '',
    pct: pr.pct || 0, cleared: pr.cleared || 0, total: pr.total || 0, stars: pr.stars || 0, maxStars: pr.maxStars || 0,
    hidden: pr.hidden || { found: 0, total: 0 }, complete: !!pr.complete, chapters: s.chapters.length,
    endings: ends, endingsGot: ends.filter(e => e.unlocked).length,
    unlocked: !!st.ok, reason: st.ok ? '' : (s.lockText || st.reason || 'Kilitli'), heroes: keyHeroes(s) };
}

// ------------------------------------------------------------------ data: chapters & layout
function depsOf(c, out = []) {
  if (!c || typeof c !== 'object') return out;
  if (Array.isArray(c)) { for (const x of c) depsOf(x, out); return out; }
  if (typeof c.cleared === 'string') out.push(c.cleared);
  if (c.stars?.id) out.push(c.stars.id);
  for (const k of ['all', 'any']) if (c[k]) depsOf(c[k], out);
  return out;
}
const STEP = 132, PADX = 84;
/**
 * Node layout of a chapter: main missions on a winding lane, hidden/branch missions beside the mission they unlock from.
 * → { width, nodes:[{id, m, x(px), y(% of height), lane, size, kind, branch}], edges:[{from, to, trail}] } (pure, no DOM)
 */
export function layoutChapter(ch) {
  const ms = ch?.missions || [];
  const ids = new Set(ms.map(m => m.id));
  const pos = {}, nodes = [], edges = [];
  const branchCount = {};
  let lane = 0, prevLane = null;
  const phase = (String(ch?.id || '').length * 0.7) % 3;
  for (let i = 0; i < ms.length; i++) {
    const m = ms[i];
    let deps;
    if (m.unlock === undefined && !m.hidden && !ch.independent) {
      let p = null; for (let k = i - 1; k >= 0; k--) if (!ms[k].hidden) { p = ms[k]; break; }
      deps = p ? [p.id] : [];
    } else deps = depsOf(m.unlock).concat(m.hidden ? depsOf(m.reveal) : []);
    deps = [...new Set(deps.filter(d => ids.has(d) && pos[d] && d !== m.id))];
    const t = m.type || 'battle';
    const kind = m.ending ? 'ending' : t === 'boss' ? 'boss' : t === 'choice' ? 'choice' : t === 'epilog' ? 'epilog' : 'normal';
    const size = kind === 'boss' ? 70 : kind === 'ending' ? 64 : kind === 'choice' ? 58 : 52;
    let x, y, branch = false;
    if (m.hidden && deps.length && !ch.independent) {
      const d = pos[deps[0]];
      const k = branchCount[deps[0]] = (branchCount[deps[0]] || 0) + 1;
      branch = true;
      if (d.branch) { x = d.x + STEP * 0.62; y = d.y; }
      else {
        const up = d.y >= 50 ? (k % 2 === 1) : (k % 2 === 0);
        x = d.x + STEP * 0.5 + Math.floor((k - 1) / 2) * 46;
        y = Math.max(15, Math.min(80, d.y + (up ? -32 : 32)));
      }
    } else {
      x = PADX + lane * STEP;
      y = 48 + 22 * Math.sin(lane * 1.15 + phase);
      lane++;
    }
    const n = { id: m.id, m, x, y, size, kind, branch, lane: branch ? -1 : lane - 1 };
    pos[m.id] = n; nodes.push(n);
    if (deps.length) for (const d of deps) edges.push({ from: d, to: m.id, trail: false });
    else if (!branch && prevLane) edges.push({ from: prevLane.id, to: m.id, trail: true });
    if (!branch) prevLane = n;
  }
  const width = Math.max(PADX * 2, ...nodes.map(n => n.x + PADX));
  return { width, nodes, edges, pos };
}
function chapterOfMission(s, id) { return s?.chapters.find(c => c.missions.some(m => m.id === id)) || null; }
function chapterCls(ch) { return ch.cls || heroDef(ch.hero)?.cls || null; }
/** Filtered chapters for the list mode: filter = {q, kind:'all'|'hero'|'cls', cls, owned} */
export function chapterRows(s, f = {}) {
  const q = lower(f.q || '').trim();
  return (s?.chapters || []).filter(ch => {
    if (f.kind === 'hero' && !ch.hero) return false;
    if (f.kind === 'cls' && !ch.cls) return false;
    if (f.cls && chapterCls(ch) !== f.cls) return false;
    if (f.owned && ch.hero && !safe(() => P.isUnlocked?.(ch.hero), !!getS()?.heroes?.[ch.hero]?.unlocked)) return false;
    if (q) {
      const hay = lower([ch.name, ch.title, ch.chainTitle, ch.sub, ch.hero && heroName(ch.hero), chapterCls(ch) && className(chapterCls(ch)), ch.unlockHeroName].filter(Boolean).join(' '));
      if (!hay.includes(q)) return false;
    }
    return true;
  });
}
function chapterState(ch) {
  let c = 0, open = false;
  for (const m of ch.missions) { const st = E.missionStatus(m.id); if (st === 'cleared') c++; else if (st === 'open') open = true; }
  const total = ch.missions.filter(m => !m.hidden || E.missionStars(m.id) > 0).length || ch.missions.length;
  return { cleared: c, total, done: c >= total && total > 0, open, locked: !open && c === 0 };
}

// ------------------------------------------------------------------ data: mission detail
function rewardsOf(m, first) {
  const r = m?.rewards; if (!r) return null;
  if (!('first' in r) && !('repeat' in r)) return r;
  return first ? (r.first || r.repeat || null) : (r.repeat || null);
}
function stageCfg(m, i) { return safe(() => E.stageCfgToBattle?.(m, i), null) || m.stages?.[i] || {}; }
/** Everything the detail panel shows, as plain data. */
export function missionView(id) {
  const m = E.MISSION?.[id]; if (!m) return null;
  const status = E.missionStatus(id);
  const stars = E.missionStars(id) || 0;
  const can = safe(() => E.canPlay(id), { ok: false, reason: '' });
  const stages = m.stages || [];
  const enemies = new Map(); const rivals = []; const allies = []; const stageInfo = [];
  let maxLv = 1;
  stages.forEach((_, i) => {
    const cfg = stageCfg(m, i);
    maxLv = Math.max(maxLv, cfg.enemyLevel || 1);
    stageInfo.push({ objective: cfg.objective || 'kill', timeLimit: cfg.timeLimit || 0, waves: (cfg.waves || []).length, level: cfg.enemyLevel || 1, boss: (cfg.waves || []).some(w => w.boss) });
    for (const w of cfg.waves || []) {
      for (const e of w.enemies || []) {
        const k = enemies.get(e.id) || { id: e.id, count: 0, level: 0, boss: false, elite: !!e.elite };
        k.count += e.count || 1; k.level = Math.max(k.level, e.level || cfg.enemyLevel || 1); enemies.set(e.id, k);
      }
      if (w.boss) { const k = enemies.get(w.boss.id) || { id: w.boss.id, count: 0, level: 0, boss: true }; k.boss = true; k.count += 1; k.level = Math.max(k.level, w.boss.level || 1); enemies.set(w.boss.id, k); }
    }
    for (const r of cfg.enemyHeroes || []) if (r?.heroId && !rivals.some(x => x.heroId === r.heroId)) rivals.push(r);
    if (cfg.allyNpc && !allies.some(a => a.id === cfg.allyNpc.id)) allies.push(cfg.allyNpc);
  });
  const enemyList = [...enemies.values()].map(e => ({ ...e, name: enemyDef(e.id)?.name || e.id, kind: e.boss ? 'boss' : (enemyDef(e.id)?.kind || (e.elite ? 'elite' : 'minion')) }))
    .sort((a, b) => (b.boss - a.boss) || ((b.kind === 'elite') - (a.kind === 'elite')) || b.level - a.level);
  const first = !(stars > 0);
  const rec = m.recPower || safe(() => E.recPower?.(maxLv), 0);
  const lines = (m.dialogue && m.dialogue.length ? m.dialogue : (m.cutscene?.shots || []).flatMap(s => s.lines || [])).filter(l => l && l.text);
  const inf = safe(() => E.missionInfo(id), null);
  const sagaId = inf?.saga?.id;
  const endInfo = m.ending ? (safe(() => E.endingsList(sagaId), []).find(e => e.key === m.ending) || { key: m.ending, name: m.ending === 'gizli' ? 'Gizli Son' : `Son ${m.ending}` }) : null;
  const chosen = m.choice ? safe(() => E.story2().choices[id], null) : null;
  return {
    id, m, status, stars, can, type: m.type || 'battle', typeName: TYPE_NAME[m.type] || 'Görev',
    name: m.name || id, desc: m.desc || '', hint: m.hint || '', lines: lines.slice(0, 3),
    requirements: safe(() => E.requirementsText(m), []), rec, power: teamPower(),
    enemies: enemyList, rivals, allies, stages: stageInfo, stageCount: stages.length,
    energy: stages.length ? (m.energy ?? (m.type === 'boss' ? 8 : 6)) : 0,
    rewards: rewardsOf(m, first), firstClear: first, starTexts: safe(() => E.starTexts(m), []),
    choice: m.choice || null, chosen, ending: endInfo, saga: sagaId, chapter: inf?.chapter?.id,
  };
}

// ------------------------------------------------------------------ CSS
export const CSS = `
.mm-root{position:absolute;inset:0;padding:calc(var(--nl-top) + 6px) calc(10px + var(--nl-sr)) calc(8px + var(--nl-sb)) calc(10px + var(--nl-sl));display:flex;flex-direction:column;gap:8px;overflow:hidden}
.mm-art{display:block;width:100%;height:100%;object-fit:cover}.mm-art svg{width:100%;height:100%;display:block}
.mm-ini{display:flex;align-items:center;justify-content:center;color:#fff;font:800 16px var(--nl-font);border-radius:50%}
.mm-head{display:flex;align-items:flex-end;gap:10px;flex-wrap:wrap}
.mm-head .tt{flex:1;min-width:0}.mm-head .tt h1{margin:0;font:800 clamp(20px,3.4vw,30px)/1 var(--nl-font);letter-spacing:.05em;text-transform:uppercase;text-shadow:0 0 18px var(--sc,var(--nl-cyan))}
.mm-head .tt p{margin:3px 0 0;color:var(--nl-dim);font-size:13px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
/* --- saga cards --- */
.mm-cards{flex:1;min-height:0;display:flex;gap:12px;overflow-x:auto;overflow-y:hidden;scroll-snap-type:x mandatory;padding:2px 2px 8px;-webkit-overflow-scrolling:touch}
.mm-card{--sc:var(--nl-cyan);position:relative;flex:0 0 min(300px,40vw);min-height:220px;scroll-snap-align:start;cursor:pointer;overflow:hidden;border:0;padding:0;color:var(--nl-text);text-align:left;
  background:#060a16;clip-path:polygon(16px 0,100% 0,100% calc(100% - 16px),calc(100% - 16px) 100%,0 100%,0 16px);box-shadow:inset 0 0 0 1px color-mix(in srgb,var(--sc) 60%,transparent);transition:transform .15s,filter .2s;font-family:var(--nl-body)}
.mm-card:active{transform:scale(.98)}.mm-card:hover{filter:brightness(1.12)}
.mm-card .bg{position:absolute;inset:0}.mm-card .bg .mm-art{width:100%;height:100%;object-fit:cover}
.mm-card .shade{position:absolute;inset:0;background:linear-gradient(180deg,rgba(4,6,14,.05) 20%,rgba(4,6,14,.72) 58%,rgba(4,6,14,.96))}
.mm-card .hs{position:absolute;right:10px;top:10px;display:flex}.mm-card .hs .mm-art{width:52px;height:52px;margin-left:-14px;border-radius:50%;box-shadow:0 0 0 2px var(--sc),0 4px 14px #000;overflow:hidden;background:#0b1224}
.mm-card .ct{position:absolute;left:0;right:0;bottom:0;padding:12px 14px 12px;display:flex;flex-direction:column;gap:5px}
.mm-card .tg{font:800 11px/1 var(--nl-font);letter-spacing:.3em;color:var(--sc)}
.mm-card h2{margin:0;font:800 clamp(20px,2.8vw,28px)/1 var(--nl-font);text-transform:uppercase;letter-spacing:.04em;text-shadow:0 2px 12px #000,0 0 22px var(--sc)}
.mm-card .ds{margin:0;font-size:12.5px;line-height:1.3;color:#c7d6ea;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
.mm-card .st{display:flex;gap:10px;flex-wrap:wrap;font:700 12px/1 var(--nl-font);color:var(--nl-dim);letter-spacing:.04em}.mm-card .st b{color:var(--nl-text)}
.mm-card .pc{font:800 26px/1 var(--nl-font);color:var(--sc);position:absolute;right:14px;bottom:56px;text-shadow:0 0 14px var(--sc)}
.mm-card .ep{display:inline-flex;gap:3px;vertical-align:middle}.mm-card .ep i{width:9px;height:9px;transform:rotate(45deg);background:#334155;display:block}.mm-card .ep i.on{background:var(--c);box-shadow:0 0 6px var(--c)}
.mm-card.locked .bg{filter:grayscale(.9) brightness(.45)}.mm-card.locked .hs{filter:grayscale(1) brightness(.5)}
.mm-card .lk{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:6px;padding:0 18px 70px;text-align:center;font:700 13px/1.25 var(--nl-body);color:#dbe6f5}
.mm-card .lk .mm-i{width:34px;height:34px;color:var(--nl-gold);filter:drop-shadow(0 0 8px rgba(255,201,74,.6))}
.mm-card.done::after{content:'TAMAMLANDI';position:absolute;left:14px;top:12px;font:800 10px/1 var(--nl-font);letter-spacing:.2em;padding:4px 7px;background:var(--nl-gold);color:#201400}
.mm-foot{display:flex;gap:8px;align-items:center;flex-wrap:wrap}.mm-foot .nl-sub{flex:1}
@media (orientation:portrait){.mm-cards{flex-direction:column;overflow-x:hidden;overflow-y:auto;scroll-snap-type:y proximity}.mm-card{flex:0 0 172px;min-height:172px}.mm-card .pc{bottom:auto;top:12px;right:auto;left:14px}.mm-card.done .pc{top:30px}}
/* --- saga map --- */
.mm-saga .mm-body{flex:1;min-height:0;display:flex;gap:8px;position:relative}
.mm-main{flex:1;min-width:0;display:flex;flex-direction:column;gap:6px}
.mm-ctabs{display:flex;gap:4px;overflow-x:auto;flex:none;padding-bottom:2px}
.mm-ctab{flex:none;display:flex;align-items:center;gap:6px;min-height:40px;padding:4px 12px;border:0;cursor:pointer;color:var(--nl-dim);font:700 13px/1 var(--nl-font);letter-spacing:.04em;
  background:rgba(10,18,36,.8);clip-path:polygon(8px 0,100% 0,100% calc(100% - 8px),calc(100% - 8px) 100%,0 100%,0 8px);box-shadow:inset 0 0 0 1px rgba(80,200,255,.25)}
.mm-ctab b{font-size:16px;color:var(--nl-text)}.mm-ctab.active{color:#041018;background:linear-gradient(180deg,var(--sc),color-mix(in srgb,var(--sc) 55%,#000))}.mm-ctab.active b{color:#041018}
.mm-ctab.done b::after{content:' ✓';color:var(--nl-gold)}.mm-ctab.locked{opacity:.55}.mm-ctab .mm-i{width:13px;height:13px}
.mm-chhead{display:flex;align-items:center;gap:8px;flex:none}.mm-chhead .nm{flex:1;min-width:0}.mm-chhead .nm b{display:block;font:800 18px/1.05 var(--nl-font);text-transform:uppercase;letter-spacing:.04em;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.mm-chhead .nm small{color:var(--nl-dim);font-size:12px}.mm-chhead .nl-bar{width:110px}.mm-chhead .nl-btn .mm-i{width:16px;height:16px}
.mm-map{flex:1;min-height:150px;position:relative;overflow-x:auto;overflow-y:hidden;-webkit-overflow-scrolling:touch;border-radius:4px;display:flex;
  background:radial-gradient(ellipse at 30% 40%,color-mix(in srgb,var(--sc) 16%,transparent),transparent 60%),radial-gradient(ellipse at 80% 70%,rgba(167,139,250,.12),transparent 55%),
  repeating-linear-gradient(90deg,rgba(80,200,255,.05) 0 1px,transparent 1px 44px),repeating-linear-gradient(0deg,rgba(80,200,255,.05) 0 1px,transparent 1px 44px),rgba(4,8,18,.72);box-shadow:inset 0 0 0 1px rgba(80,200,255,.2)}
.mm-track{position:relative;flex:none;min-height:150px}
.mm-lines{position:absolute;inset:0;pointer-events:none}.mm-lines svg{position:absolute;left:0;top:0;height:100%;overflow:visible}
.mm-track path{fill:none;stroke-width:4;stroke-linecap:round;vector-effect:non-scaling-stroke}
.mm-track path.e-done{stroke:var(--sc);filter:drop-shadow(0 0 4px var(--sc))}.mm-track path.e-open{stroke:rgba(234,244,255,.55);stroke-dasharray:2 9}
.mm-track path.e-locked{stroke:rgba(138,160,191,.28)}.mm-track path.e-hidden{stroke:rgba(192,132,252,.35);stroke-dasharray:3 8}.mm-track path.trail{stroke-width:2.5;opacity:.6}
.mm-node{--ns:52px;position:absolute;width:var(--ns);height:var(--ns);transform:translate(-50%,-50%);border:0;padding:0;cursor:pointer;border-radius:50%;color:#dbe6f5;background:#0d1730;
  box-shadow:0 0 0 2px rgba(138,160,191,.5),0 6px 16px rgba(0,0,0,.6);display:flex;align-items:center;justify-content:center;transition:transform .12s;-webkit-tap-highlight-color:transparent}
.mm-node:active{transform:translate(-50%,-50%) scale(.92)}
.mm-node .ic{width:46%;height:46%;display:block}.mm-node .ic .mm-i{width:100%;height:100%;display:block}
.mm-node .nm{position:absolute;top:calc(100% + 5px);left:50%;transform:translateX(-50%);width:max-content;max-width:120px;font:700 11px/1.1 var(--nl-font);letter-spacing:.03em;text-align:center;color:#cfe0f5;text-shadow:0 1px 3px #000;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;pointer-events:none}
.mm-node .ss{position:absolute;bottom:-3px;left:50%;transform:translateX(-50%);font-size:11px;letter-spacing:-1px;color:var(--nl-gold);text-shadow:0 0 4px #000;white-space:nowrap;pointer-events:none}.mm-node .ss i{color:#475569;font-style:normal}
.mm-node.k-boss{--ns:70px;border-radius:20px}.mm-node.k-boss::before{content:'';position:absolute;inset:-7px;border-radius:25px;border:2px solid rgba(255,77,94,.75);box-shadow:0 0 12px rgba(255,77,94,.45);pointer-events:none}.mm-node.k-boss .nm{color:#ffb3bb}
.mm-node.k-choice{--ns:58px;clip-path:polygon(50% 0,100% 50%,50% 100%,0 50%);border-radius:0;background:linear-gradient(135deg,#3b2a63,#151033)}
.mm-node.k-choice .nm,.mm-node.k-choice .ss{display:none}
.mm-node.k-ending{--ns:64px;background:radial-gradient(circle,color-mix(in srgb,var(--ec) 45%,#000),#120a20);box-shadow:0 0 0 3px var(--ec),0 0 18px var(--ec)}
.mm-node.k-epilog{background:linear-gradient(180deg,#30204a,#120a20)}
.mm-node.s-cleared{background:radial-gradient(circle at 40% 35%,color-mix(in srgb,var(--sc) 55%,#fff 0%),color-mix(in srgb,var(--sc) 30%,#000));color:#041018;box-shadow:0 0 0 2px var(--sc),0 0 14px color-mix(in srgb,var(--sc) 60%,transparent)}
.mm-node.s-open{background:radial-gradient(circle,#123056,#081428);color:var(--nl-text);box-shadow:0 0 0 3px var(--nl-text),0 0 0 6px color-mix(in srgb,var(--sc) 40%,transparent),0 0 22px var(--sc)}
.mm-node.s-open.next{animation:mmPulse 1.6s ease-in-out infinite}
.mm-node.s-locked{background:#0a101e;color:#64748b;box-shadow:0 0 0 2px rgba(100,116,139,.45)}.mm-node.s-locked .nm{color:#7c8aa0}
.mm-node.s-hidden{background:repeating-conic-gradient(from 0deg,#1b1030 0 10%,#120a22 0 20%);color:#c084fc;box-shadow:0 0 0 2px rgba(192,132,252,.5)}
.mm-node.s-hidden .q{font:800 15px var(--nl-font);letter-spacing:.05em}
.mm-node.sel{outline:3px solid var(--nl-gold);outline-offset:4px}
.mm-node .lkb{position:absolute;right:-4px;top:-4px;width:20px;height:20px;border-radius:50%;background:#1e293b;color:var(--nl-gold);display:flex;align-items:center;justify-content:center;box-shadow:0 0 0 1px #000}
.mm-node .lkb .mm-i{width:12px;height:12px}
@keyframes mmPulse{0%,100%{filter:brightness(1)}50%{filter:brightness(1.45)}}
.mm-node.k-ending{box-shadow:0 0 0 3px var(--ec),0 0 18px var(--ec)}
/* --- chapter list (many chapters) --- */
.mm-chlist{flex:0 0 270px;display:flex;flex-direction:column;gap:6px;min-height:0}
.mm-chlist .srch{display:flex;gap:6px;align-items:center}.mm-chlist .srch .nl-input{flex:1;min-width:0;min-height:38px}
.mm-chlist select{min-height:36px;background:#0b1428;color:var(--nl-text);border:1px solid rgba(80,200,255,.35);font:600 13px var(--nl-body);padding:0 6px;max-width:100%}
.mm-chips{display:flex;gap:4px;flex-wrap:wrap}.mm-chips button{min-height:32px;padding:3px 10px;border:0;cursor:pointer;font:700 12px/1 var(--nl-font);color:var(--nl-dim);background:rgba(10,18,36,.85);box-shadow:inset 0 0 0 1px rgba(80,200,255,.25)}
.mm-chips button.active{color:#041018;background:var(--sc)}
.mm-vlist{flex:1;min-height:0;overflow-y:auto;position:relative;-webkit-overflow-scrolling:touch}
.mm-row{position:absolute;left:0;right:0;height:54px;display:flex;align-items:center;gap:8px;padding:4px 8px;border:0;cursor:pointer;text-align:left;color:var(--nl-text);background:rgba(10,18,36,.78);box-shadow:inset 0 0 0 1px rgba(80,200,255,.14);font-family:var(--nl-body)}
.mm-row.active{background:linear-gradient(90deg,color-mix(in srgb,var(--sc) 35%,transparent),rgba(10,18,36,.85));box-shadow:inset 3px 0 0 var(--sc)}
.mm-row .mm-art{width:42px;height:42px;flex:none;border-radius:6px;overflow:hidden}.mm-row .tx{flex:1;min-width:0}.mm-row .tx b{display:block;font:700 14px/1.1 var(--nl-font);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.mm-row .tx small{display:block;color:var(--nl-dim);font-size:11.5px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.mm-row .pg{font:800 13px var(--nl-font);color:var(--sc)}.mm-row .pg.dn{color:var(--nl-gold)}
.mm-row .pg .mm-i{width:15px;height:15px;color:#64748b}.mm-empty{padding:16px;text-align:center;color:var(--nl-dim)}
/* --- detail panel --- */
.mm-detail{position:absolute;right:0;top:0;bottom:0;width:min(360px,46vw);display:flex;flex-direction:column;z-index:3;transform:translateX(0);transition:transform .2s}
.mm-detail.nl-hide{display:none}
.mm-detail .nl-panel{flex:1;min-height:0;display:flex;flex-direction:column;padding:10px 12px}
.mm-dhead{display:flex;gap:8px;align-items:flex-start}.mm-dhead .tx{flex:1;min-width:0}.mm-dhead h3{margin:2px 0 0;font:800 21px/1.05 var(--nl-font);text-transform:uppercase;letter-spacing:.03em}
.mm-chipline{display:flex;gap:4px;flex-wrap:wrap}.mm-chip{display:inline-flex;align-items:center;gap:4px;padding:3px 7px;font:700 11px/1 var(--nl-font);letter-spacing:.05em;background:rgba(56,225,255,.12);color:#bfefff;box-shadow:inset 0 0 0 1px rgba(56,225,255,.35)}
.mm-chip.gold{background:rgba(255,201,74,.14);color:var(--nl-gold);box-shadow:inset 0 0 0 1px rgba(255,201,74,.45)}.mm-chip.red{background:rgba(255,77,94,.14);color:#ff9aa5;box-shadow:inset 0 0 0 1px rgba(255,77,94,.45)}
.mm-chip.green{background:rgba(62,224,143,.12);color:#8ff0bd;box-shadow:inset 0 0 0 1px rgba(62,224,143,.4)}.mm-chip.violet{background:rgba(167,139,250,.14);color:#d8ccff;box-shadow:inset 0 0 0 1px rgba(167,139,250,.45)}
.mm-dbody{flex:1;min-height:0;overflow-y:auto;margin:8px -4px 0;padding:0 4px;display:flex;flex-direction:column;gap:9px}
.mm-sec>h4{margin:0 0 4px;font:800 11px/1 var(--nl-font);letter-spacing:.22em;color:var(--sc);text-transform:uppercase}
.mm-desc{margin:0;font-size:13.5px;line-height:1.38;color:#d5e2f2}
.mm-line{display:flex;gap:7px;align-items:flex-start;font-size:13px;line-height:1.3;margin-bottom:4px}.mm-line .mm-art{width:30px;height:30px;flex:none;border-radius:50%;overflow:hidden;background:#111b33}
.mm-line b{color:var(--nl-gold);font-weight:700}
.mm-pow{display:flex;gap:8px;align-items:center;font:700 13px var(--nl-font)}.mm-pow .nl-bar{flex:1}
.mm-foes{display:flex;gap:6px;flex-wrap:wrap}.mm-foe{width:58px;text-align:center;font:600 10px/1.1 var(--nl-body);color:#c9d6e8}
.mm-foe .mm-art{width:52px;height:52px;margin:0 auto 2px;border-radius:8px;overflow:hidden;background:#111b33;box-shadow:0 0 0 1px rgba(138,160,191,.4)}
.mm-foe.boss .mm-art{box-shadow:0 0 0 2px var(--nl-red),0 0 10px rgba(255,77,94,.5)}.mm-foe.elite .mm-art{box-shadow:0 0 0 2px var(--nl-violet)}
.mm-foe span{display:block;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.mm-foe i{font-style:normal;color:var(--nl-dim)}
.mm-rws{display:flex;gap:5px;flex-wrap:wrap}.mm-rw{display:flex;align-items:center;gap:4px;padding:3px 7px 3px 3px;background:rgba(255,255,255,.05);box-shadow:inset 0 0 0 1px rgba(255,255,255,.1);font:700 12px var(--nl-font)}
.mm-rw .mm-art{width:24px;height:24px;border-radius:4px;overflow:hidden}.mm-rw .cu{width:22px;height:22px;display:flex;align-items:center;justify-content:center}.mm-rw .cu .mm-art{width:20px;height:20px}
.mm-stars div{display:flex;gap:6px;align-items:center;font-size:13px;margin-bottom:2px}.mm-stars .s{color:#475569;font-size:15px}.mm-stars .s.on{color:var(--nl-gold);text-shadow:0 0 6px rgba(255,201,74,.6)}
.mm-opt{padding:6px 8px;margin-top:4px;background:rgba(167,139,250,.09);box-shadow:inset 0 0 0 1px rgba(167,139,250,.3);font-size:13px}.mm-opt.on{box-shadow:inset 0 0 0 2px var(--nl-gold)}.mm-opt b{display:block;font-family:var(--nl-font)}
.mm-reason{padding:7px 9px;background:rgba(255,77,94,.1);box-shadow:inset 0 0 0 1px rgba(255,77,94,.4);color:#ffc2c8;font-size:13px;display:flex;gap:7px;align-items:center}.mm-reason .mm-i{width:16px;height:16px;flex:none}
.mm-hiddenbox{padding:16px 10px;text-align:center;color:#d8ccff}.mm-hiddenbox .q{font:800 40px/1 var(--nl-font);letter-spacing:.1em;color:#c084fc;text-shadow:0 0 16px #a855f7}
.mm-dfoot{display:flex;gap:8px;align-items:center;margin-top:8px}.mm-dfoot .nl-btn{flex:1}.mm-dfoot .nl-cost{flex:none}
.mm-dfoot .nl-btn .mm-i{width:16px;height:16px}
/* --- endings --- */
.mm-ends{flex:1;min-height:0;overflow-y:auto;display:grid;grid-template-columns:repeat(auto-fill,minmax(230px,1fr));gap:10px;align-content:start}
.mm-end{--ec:#facc15;position:relative;min-height:150px;padding:14px;display:flex;flex-direction:column;gap:6px;background:radial-gradient(ellipse at 50% 0,color-mix(in srgb,var(--ec) 30%,transparent),rgba(8,12,26,.92) 70%);
  clip-path:polygon(14px 0,100% 0,100% calc(100% - 14px),calc(100% - 14px) 100%,0 100%,0 14px);box-shadow:inset 0 0 0 1px color-mix(in srgb,var(--ec) 60%,transparent)}
.mm-end h3{margin:0;font:800 20px/1.05 var(--nl-font);text-transform:uppercase;color:var(--ec);text-shadow:0 0 14px var(--ec)}.mm-end p{margin:0;font-size:13px;line-height:1.35;color:#d5e2f2}
.mm-end .k{font:800 11px/1 var(--nl-font);letter-spacing:.25em;color:var(--nl-dim)}.mm-end.off{filter:saturate(.25)}.mm-end.off h3{color:#94a3b8;text-shadow:none}
.mm-end .nl-btn{margin-top:auto;align-self:flex-start}
@media (orientation:portrait){
  .mm-saga .mm-body{flex-direction:column}
  .mm-chlist{flex:0 0 auto;max-height:36vh}.mm-vlist{min-height:120px}
  .mm-detail{left:0;right:0;top:auto;width:auto;max-height:64%;height:64%}
}
@media (orientation:landscape) and (max-height:520px){.mm-chlist{flex-basis:230px}.mm-ctab{min-height:34px}.mm-chhead .nm b{font-size:15px}.mm-head .tt p{display:none}}
`;
let cssDone = false;
const css = () => { if (!cssDone) { cssDone = true; try { injectCSS(CSS + iconCSS()); } catch (e) { /* ignore */ } } };

// ------------------------------------------------------------------ saga card art (procedural SVG)
function cardArt(s) {
  const r = rng(s.id), c = s.color || '#38e1ff';
  let g = '';
  for (let i = 0; i < 26; i++) g += `<circle cx="${(r() * 300).toFixed(1)}" cy="${(r() * 200).toFixed(1)}" r="${(0.4 + r() * 1.5).toFixed(2)}" fill="#fff" opacity="${(0.3 + r() * 0.6).toFixed(2)}"/>`;
  let motif = '';
  const id = s.id;
  if (id === 'saga1' || (s.kind === 'main' && !/saga[234]/.test(id))) { // cracks from a core
    for (let i = 0; i < 9; i++) { let x = 190, y = 70, d = `M${x} ${y}`; const a0 = r() * Math.PI * 2; for (let k = 0; k < 4; k++) { const a = a0 + (r() - 0.5) * 0.9; x += Math.cos(a) * (18 + r() * 22); y += Math.sin(a) * (14 + r() * 18); d += ` L${x.toFixed(1)} ${y.toFixed(1)}`; } motif += `<path d="${d}" stroke="${c}" stroke-width="${(1 + r() * 1.6).toFixed(1)}" fill="none" opacity=".85"/>`; }
    motif += `<circle cx="190" cy="70" r="16" fill="${c}" opacity=".9"/><circle cx="190" cy="70" r="30" fill="${c}" opacity=".18"/>`;
  } else if (id === 'saga2') { // clockwork
    for (let i = 0; i < 4; i++) motif += `<circle cx="200" cy="72" r="${18 + i * 16}" fill="none" stroke="${c}" stroke-width="${i % 2 ? 1 : 2}" stroke-dasharray="${i % 2 ? '2 6' : '14 5'}" opacity="${0.8 - i * 0.15}"/>`;
    for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; motif += `<line x1="${200 + Math.cos(a) * 60}" y1="${72 + Math.sin(a) * 60}" x2="${200 + Math.cos(a) * 68}" y2="${72 + Math.sin(a) * 68}" stroke="${c}" stroke-width="3"/>`; }
    motif += `<path d="M200 72 L200 34 M200 72 L228 84" stroke="#fff" stroke-width="3" stroke-linecap="round"/>`;
  } else if (id === 'saga3') { // mirror shards
    for (let i = 0; i < 8; i++) { const x = 120 + r() * 170, y = 10 + r() * 120, w = 16 + r() * 36; motif += `<path d="M${x} ${y} l${w} ${(r() * 20 - 4).toFixed(1)} l${(-r() * w).toFixed(1)} ${(14 + r() * 30).toFixed(1)} z" fill="${c}" opacity="${(0.15 + r() * 0.45).toFixed(2)}" stroke="#fff" stroke-opacity=".5"/>`; }
  } else if (id === 'saga4') { // galaxy spiral
    for (let i = 0; i < 70; i++) { const t = i / 70 * 9, rr = 4 + t * 9, a = t + (i % 2) * Math.PI; motif += `<circle cx="${(205 + Math.cos(a) * rr).toFixed(1)}" cy="${(72 + Math.sin(a) * rr * 0.55).toFixed(1)}" r="${(1.8 - t * 0.14).toFixed(2)}" fill="${i % 3 ? c : '#fff'}" opacity=".85"/>`; }
    motif += `<circle cx="205" cy="72" r="9" fill="#000" stroke="${c}" stroke-width="2"/>`;
  } else if (s.kind === 'quests') { // rays + shield
    for (let i = 0; i < 14; i++) { const a = -Math.PI / 2 + (i - 6.5) * 0.2; motif += `<line x1="200" y1="120" x2="${(200 + Math.cos(a) * 160).toFixed(1)}" y2="${(120 + Math.sin(a) * 160).toFixed(1)}" stroke="${c}" stroke-width="${i % 2 ? 1 : 3}" opacity=".35"/>`; }
    motif += `<path d="M200 36 L232 48 V74 C232 94 218 106 200 114 C182 106 168 94 168 74 V48 Z" fill="${c}" opacity=".55" stroke="#fff" stroke-opacity=".6" stroke-width="2"/>`;
  } else { // hidden: fog eye
    motif += `<ellipse cx="200" cy="70" rx="56" ry="26" fill="none" stroke="${c}" stroke-width="2.5" opacity=".9"/><circle cx="200" cy="70" r="15" fill="${c}" opacity=".8"/><circle cx="200" cy="70" r="6" fill="#000"/>`;
    for (let i = 0; i < 5; i++) motif += `<ellipse cx="${(80 + r() * 200).toFixed(1)}" cy="${(120 + r() * 60).toFixed(1)}" rx="${(50 + r() * 60).toFixed(1)}" ry="12" fill="${c}" opacity=".08"/>`;
  }
  return `<svg viewBox="0 0 300 200" preserveAspectRatio="xMidYMid slice"><defs><radialGradient id="mmg${esc(id)}" cx="66%" cy="36%" r="80%"><stop offset="0" stop-color="${c}" stop-opacity=".55"/><stop offset=".55" stop-color="${c}" stop-opacity=".12"/><stop offset="1" stop-color="#03050c" stop-opacity="1"/></radialGradient></defs><rect width="300" height="200" fill="#04060e"/><rect width="300" height="200" fill="url(#mmg${esc(id)})"/>${g}${motif}</svg>`;
}

// ------------------------------------------------------------------ screen: sagas
function continueTarget() {
  const mains = (E.ALL_SAGAS || []).filter(s => s.kind === 'main');
  for (let i = mains.length - 1; i >= 0; i--) {
    const s = mains[i];
    if (!safe(() => E.sagaStatus(s.id).ok, false)) continue;
    for (const ch of s.chapters) for (const m of ch.missions) if (!m.hidden && E.missionStatus(m.id) === 'open') return { id: s.id, chapter: ch.id, mission: m.id, name: m.name, saga: s.name };
  }
  return null;
}
function mountSagas(root) {
  css();
  const el = h('div', { class: 'mm-root mm-sagas' });
  root.appendChild(el);
  const render = () => {
    el.replaceChildren();
    const list = sagaList();
    const totEnd = list.reduce((a, c) => a + c.endings.length, 0), gotEnd = list.reduce((a, c) => a + c.endingsGot, 0);
    const totM = list.filter(c => c.saga.kind === 'main').reduce((a, c) => a + c.total, 0), clrM = list.filter(c => c.saga.kind === 'main').reduce((a, c) => a + c.cleared, 0);
    el.appendChild(h('div', { class: 'mm-head' }, h('div', { class: 'tt' }, h('h1', {}, 'Destanlar'),
      h('p', {}, `Ana hikâye: ${clrM}/${totM} görev · Ulaşılan sonlar: ${gotEnd}/${totEnd}`))));
    const cards = h('div', { class: 'mm-cards' });
    for (const c of list) {
      const done = c.complete && c.total > 0;
      const b = h('button', { class: 'mm-card' + (c.unlocked ? '' : ' locked') + (done ? ' done' : ''), style: `--sc:${c.color}`, 'data-saga': c.id });
      b.appendChild(h('div', { class: 'bg', html: img(cardArt(c.saga)) }));
      b.appendChild(h('div', { class: 'shade' }));
      if (c.heroes.length) b.appendChild(h('div', { class: 'hs', html: c.heroes.map(id => art(safe(() => Por.portrait?.(id), ''))).join('') }));
      if (c.unlocked) b.appendChild(h('div', { class: 'pc' }, `%${c.pct}`));
      else b.appendChild(h('div', { class: 'lk', html: ico('lock') + `<span>${esc(c.reason)}</span>` }));
      const stats = [`<span><b>${c.cleared}/${c.total}</b> görev</span>`, `<span>★ <b>${c.stars}/${c.maxStars}</b></span>`];
      if (c.endings.length) stats.push(`<span>Sonlar <b>${c.endingsGot}/${c.endings.length}</b> <span class="ep">${c.endings.map(e => `<i class="${e.unlocked ? 'on' : ''}" style="--c:${esc(e.data?.color || ending_color[e.key] || '#facc15')}"></i>`).join('')}</span></span>`);
      if (c.hidden.total && c.saga.kind !== 'hidden') stats.push(`<span>Gizli <b>${c.hidden.found}/${c.hidden.total}</b></span>`);
      if (c.saga.kind === 'hidden') stats.push(`<span>Keşfedilen <b>${c.hidden.found}/${c.hidden.total}</b></span>`);
      if (c.saga.kind === 'quests') stats.push(`<span><b>${c.chapters}</b> hikâye</span>`);
      b.appendChild(h('div', { class: 'ct', html: `<div class="tg">${esc(c.tag)}</div><h2>${esc(c.title)}</h2><p class="ds">${esc(c.desc)}</p>`
        + `<div class="nl-bar thin"><div class="fill" style="width:${c.pct}%"></div></div><div class="st">${stats.join('')}</div>` }));
      b.addEventListener('click', () => {
        if (!c.unlocked) { sfx('ui_error'); toast(c.reason || 'Kilitli'); return; }
        sfx('ui_click'); go('saga', { id: c.id });
      });
      cards.appendChild(b);
    }
    el.appendChild(cards);
    const ct = continueTarget();
    const foot = h('div', { class: 'mm-foot' }, h('div', { class: 'nl-sub' }, ct ? `Sıradaki: ${ct.saga} · ${ct.name}` : 'Tüm açık ana görevler tamamlandı. Gizli yolları ve sonları keşfet!'));
    if (ct) foot.appendChild(h('button', { class: 'nl-btn primary', onclick: () => { sfx('ui_click'); go('saga', { id: ct.id, chapter: ct.chapter, mission: ct.mission }); } }, 'Devam Et ▶'));
    el.appendChild(foot);
  };
  const loading = h('div', { class: 'mm-empty' }, 'Destanlar yükleniyor…');
  el.appendChild(loading);
  let alive = true;
  Promise.resolve(E.ready).catch(() => null).then(() => { if (alive) render(); });
  if ((E.ALL_SAGAS || []).length) render();
  const offs = ['storyChanged', 'endingReached', 'sagaCompleted', 'missionRevealed'].map(n => safe(() => on(n, () => { if (alive) render(); }), null));
  return () => { alive = false; for (const f of offs) try { f?.(); } catch (e) { /* ignore */ } };
}

// ------------------------------------------------------------------ screen: saga (map)
const lastChapter = {}; // sagaId → chapter id (keeps the place when coming back)
const LIST_LIMIT = 12;  // more chapters than this → searchable virtual list instead of tabs
const ROW = 58;

function resolveChapter(s, p) {
  if (p.mission) { const c = chapterOfMission(s, p.mission); if (c) return c; }
  if (p.chapter != null) {
    const byId = s.chapters.find(c => String(c.id) === String(p.chapter));
    if (byId) return byId;
    const n = Number(p.chapter);
    if (Number.isFinite(n) && s.chapters[n - 1]) return s.chapters[n - 1];
  }
  if (lastChapter[s.id]) { const c = s.chapters.find(x => x.id === lastChapter[s.id]); if (c) return c; }
  for (const ch of s.chapters) if (ch.missions.some(m => !m.hidden && E.missionStatus(m.id) === 'open')) return ch;
  return s.chapters[0] || null;
}

function mountSaga(root, params = {}) {
  css();
  const el = h('div', { class: 'mm-root mm-saga' });
  root.appendChild(el);
  let alive = true;
  const st = { s: null, ch: null, sel: params.mission || null, tab: params.tab === 'endings' ? 'endings' : 'map', filter: { q: '', kind: 'all', cls: '', owned: false }, rows: [] };
  const ui = {};

  function build() {
    const id = params.id || params.saga || 'saga1';
    st.s = sagaById(id);
    el.replaceChildren();
    if (!st.s) { el.appendChild(h('div', { class: 'mm-empty' }, 'Destan bulunamadı.')); return; }
    const lock = st.s.virtual ? { ok: true } : safe(() => E.sagaStatus(st.s.id), { ok: true });
    el.setAttribute('style', `--sc:${st.s.color || '#38e1ff'}`);
    st.building = true;
    try { const rev = E.revealHidden?.() || []; for (const rid of rev) toast(`Gizli görev keşfedildi: ${E.MISSION?.[rid]?.name || rid}`); } catch (e) { /* ignore */ }
    st.building = false;
    st.ch = resolveChapter(st.s, params);
    // header
    ui.head = h('div', { class: 'mm-head' });
    el.appendChild(ui.head);
    if (!lock.ok) {
      el.appendChild(h('div', { class: 'mm-reason', html: ico('lock') + `<span>${esc(st.s.lockText || lock.reason)}</span>` }));
    }
    ui.body = h('div', { class: 'mm-body' });
    el.appendChild(ui.body);
    renderHead();
    renderBody();
  }

  function renderHead() {
    const pr = progress(st.s);
    const ends = st.s.virtual ? [] : safe(() => E.endingsList(st.s.id), []);
    const sub = st.s.kind === 'hidden' ? `Keşfedilen ${pr.hidden.found}/${pr.hidden.total} · Tamamlanan ${pr.cleared}/${pr.total}`
      : `%${pr.pct} · ${pr.cleared}/${pr.total} görev · ★ ${pr.stars}/${pr.maxStars}` + (pr.hidden?.total ? ` · Gizli ${pr.hidden.found}/${pr.hidden.total}` : '');
    ui.head.replaceChildren(h('div', { class: 'tt' }, h('h1', {}, sagaTitle(st.s)), h('p', {}, sub)));
    if (ends.length) {
      const seg = h('div', { class: 'nl-seg' });
      seg.appendChild(h('button', { class: st.tab === 'map' ? 'active' : '', onclick: () => { if (st.tab !== 'map') { st.tab = 'map'; sfx('ui_click'); renderHead(); renderBody(); } } }, 'Harita'));
      seg.appendChild(h('button', { class: st.tab === 'endings' ? 'active' : '', onclick: () => { if (st.tab !== 'endings') { st.tab = 'endings'; sfx('ui_click'); renderHead(); renderBody(); } } }, `Sonlar ${ends.filter(e => e.unlocked).length}/${ends.length}`));
      ui.head.appendChild(seg);
    }
  }

  function renderBody() {
    ui.body.replaceChildren();
    ui.body.classList.remove('list-mode');
    if (st.tab === 'endings') { renderEndings(); return; }
    if (st.s.chapters.length > LIST_LIMIT) { ui.body.classList.add('list-mode'); renderList(); }
    ui.main = h('div', { class: 'mm-main' });
    ui.body.appendChild(ui.main);
    if (st.s.chapters.length <= LIST_LIMIT) { ui.tabs = h('div', { class: 'mm-ctabs' }); ui.main.appendChild(ui.tabs); renderTabs(); }
    ui.chhead = h('div', { class: 'mm-chhead' });
    ui.map = h('div', { class: 'mm-map' });
    ui.main.append(ui.chhead, ui.map);
    ui.detail = h('div', { class: 'mm-detail nl-hide' });
    ui.body.appendChild(ui.detail);
    renderChapter();
    if (st.sel && st.ch?.missions.some(m => m.id === st.sel)) renderDetail(st.sel, true);
  }

  // ---- chapter tabs (few chapters)
  function renderTabs() {
    ui.tabs.replaceChildren();
    st.s.chapters.forEach((ch, i) => {
      const cs = chapterState(ch);
      const b = h('button', { class: 'mm-ctab' + (ch === st.ch ? ' active' : '') + (cs.done ? ' done' : '') + (cs.locked ? ' locked' : '') });
      b.innerHTML = `${cs.locked ? ico('lock') : ''}<b>${st.s.virtual ? esc(ch.name) : i + 1}</b>${st.s.virtual ? `<span>${cs.cleared}/${ch.missions.length}</span>` : `<span>${esc(ch.name || '')}</span>`}`;
      b.addEventListener('click', () => selectChapter(ch));
      ui.tabs.appendChild(b);
      if (ch === st.ch) ui.activeTab = b;
    });
  }

  // ---- chapter list (many chapters): search, filters, virtualized rows
  function renderList() {
    const box = h('div', { class: 'mm-chlist' });
    const input = h('input', { class: 'nl-input', type: 'search', placeholder: 'Kahraman, sınıf veya hikâye ara…', value: st.filter.q });
    input.addEventListener('input', (e) => { st.filter.q = e.target?.value ?? input.value ?? ''; refreshRows(); });
    const clsSel = h('select', { 'aria-label': 'Sınıf' });
    clsSel.appendChild(h('option', { value: '' }, 'Tüm sınıflar'));
    const clsIds = [...new Set(st.s.chapters.map(chapterCls).filter(Boolean))];
    for (const c of clsIds) clsSel.appendChild(h('option', { value: c }, className(c)));
    clsSel.addEventListener('change', (e) => { st.filter.cls = e.target?.value ?? clsSel.value ?? ''; refreshRows(); });
    box.appendChild(h('div', { class: 'srch' }, input));
    const chips = h('div', { class: 'mm-chips' });
    const kinds = [['all', 'Tümü'], ['hero', 'Kahramanlar'], ['cls', 'Sınıf Yolları']];
    const kb = kinds.map(([k, t]) => {
      const b = h('button', { class: st.filter.kind === k ? 'active' : '' }, t);
      b.addEventListener('click', () => { st.filter.kind = k; kb.forEach((x, i) => x.className = kinds[i][0] === k ? 'active' : ''); refreshRows(); });
      return b;
    });
    const ob = h('button', { class: st.filter.owned ? 'active' : '' }, 'Sahip olduklarım');
    ob.addEventListener('click', () => { st.filter.owned = !st.filter.owned; ob.className = st.filter.owned ? 'active' : ''; refreshRows(); });
    chips.append(...kb, ob);
    box.append(chips, clsSel);
    ui.vlist = h('div', { class: 'mm-vlist' });
    ui.vinner = h('div', { style: 'position:relative' });
    ui.vlist.appendChild(ui.vinner);
    ui.vlist.addEventListener('scroll', () => drawRows());
    box.appendChild(ui.vlist);
    ui.body.appendChild(box);
    ui.input = input; ui.clsSel = clsSel; ui.kindBtns = kb;
    refreshRows(true);
  }
  function refreshRows(scrollToActive) {
    st.rows = chapterRows(st.s, st.filter);
    ui.vinner.setAttribute('style', `position:relative;height:${Math.max(1, st.rows.length) * ROW}px`);
    if (scrollToActive) { const i = st.rows.indexOf(st.ch); if (i > 3) ui.vlist.scrollTop = (i - 2) * ROW; }
    else ui.vlist.scrollTop = 0;
    drawRows();
  }
  function drawRows() {
    const top = Number(ui.vlist.scrollTop) || 0, hgt = Number(ui.vlist.clientHeight) || 480;
    const a = Math.max(0, Math.floor(top / ROW) - 2), b = Math.min(st.rows.length, Math.ceil((top + hgt) / ROW) + 2);
    ui.vinner.replaceChildren();
    if (!st.rows.length) { ui.vinner.appendChild(h('div', { class: 'mm-empty' }, 'Bu filtreyle eşleşen hikâye yok.')); return; }
    for (let i = a; i < b; i++) {
      const ch = st.rows[i], cs = chapterState(ch), cls = chapterCls(ch);
      const pic = ch.hero ? art(safe(() => Por.portrait?.(ch.hero), '')) : img(safe(() => Por.classIcon?.(cls), ''));
      const sub = ch.hero ? `${heroName(ch.hero)}${cls ? ' · ' + className(cls) : ''}` : `Sınıf Yolu · ${className(cls)}${ch.unlockHeroName ? ' · Ödül: ' + ch.unlockHeroName : ''}`;
      const pg = cs.done ? `<span class="pg dn">★ ${cs.cleared}/${cs.total}</span>` : cs.locked ? `<span class="pg">${ico('lock')}</span>` : `<span class="pg">${cs.cleared}/${cs.total}</span>`;
      const r = h('button', { class: 'mm-row' + (ch === st.ch ? ' active' : ''), style: `top:${i * ROW}px`, 'data-ch': ch.id,
        html: `${pic}<span class="tx"><b>${esc(ch.name)}</b><small>${esc(sub)}</small></span>${pg}` });
      r.addEventListener('click', () => selectChapter(ch));
      ui.vinner.appendChild(r);
    }
  }

  function selectChapter(ch) {
    if (!ch || ch === st.ch) return;
    sfx('ui_click');
    st.ch = ch; st.sel = null; lastChapter[st.s.id] = ch.id;
    if (ui.tabs) renderTabs();
    if (ui.vlist) drawRows();
    ui.detail.classList.add('nl-hide');
    renderChapter();
  }

  // ---- chapter map
  function renderChapter() {
    const ch = st.ch;
    if (!ch) { ui.chhead.replaceChildren(); ui.map.replaceChildren(h('div', { class: 'mm-empty' }, 'Bu destanda henüz bölüm yok.')); return; }
    lastChapter[st.s.id] = ch.id;
    const cs = chapterState(ch);
    const idx = st.s.chapters.indexOf(ch);
    const pct = cs.total ? Math.round(cs.cleared / cs.total * 100) : 0;
    const label = st.s.virtual ? 'Gizli görevler' : st.s.kind === 'quests' ? (ch.hero ? `${heroName(ch.hero)} · ${ch.missions.length} görev` : `Sınıf Yolu · ${className(ch.cls)}`) : `Bölüm ${idx + 1}${ch.sub ? ' · ' + ch.sub : ''}`;
    ui.chhead.replaceChildren(h('div', { class: 'nm' }, h('b', {}, ch.name || `Bölüm ${idx + 1}`), h('small', {}, label)),
      h('div', { class: 'nl-bar thin gold' }, h('div', { class: 'fill', style: `width:${pct}%` })));
    if (ch.intro?.length) {
      const b = h('button', { class: 'nl-btn small ghost', html: ico('scroll') + '<span>Önsöz</span>' });
      b.addEventListener('click', () => showIntro(ch));
      ui.chhead.appendChild(b);
    }
    // nodes
    const L = layoutChapter(ch);
    const status = {}; for (const n of L.nodes) status[n.id] = E.missionStatus(n.id);
    const track = h('div', { class: 'mm-track', style: `width:${L.width}px` });
    let paths = '';
    for (const e of L.edges) {
      const a = L.pos[e.from], b = L.pos[e.to];
      const sa = status[e.from], sb = status[e.to];
      const cl = sb === 'hidden' ? 'e-hidden' : sa === 'cleared' && sb === 'cleared' ? 'e-done' : sa === 'cleared' && sb === 'open' ? 'e-open' : sa === 'cleared' ? 'e-done' : 'e-locked';
      const mx = (a.x + b.x) / 2;
      paths += `<path class="${cl}${e.trail ? ' trail' : ''}" d="M${a.x} ${a.y.toFixed(2)} C${mx} ${a.y.toFixed(2)} ${mx} ${b.y.toFixed(2)} ${b.x} ${b.y.toFixed(2)}"/>`;
    }
    track.appendChild(h('div', { class: 'mm-lines', html: `<svg viewBox="0 0 ${L.width} 100" width="${L.width}" preserveAspectRatio="none">${paths}</svg>` }));
    let nextDone = false;
    ui.nodes = {};
    for (const n of L.nodes) {
      const s = status[n.id], m = n.m;
      const isNext = s === 'open' && !nextDone; if (isNext) nextDone = true;
      const t = m.type || 'battle';
      const ec = m.ending ? (st.s.endings?.[m.ending]?.color || ending_color[m.ending] || '#facc15') : '';
      const cls = `mm-node k-${n.kind} s-${s}${isNext ? ' next' : ''}${st.sel === n.id ? ' sel' : ''}`;
      const b = h('button', { class: cls, style: `left:${n.x}px;top:${n.y.toFixed(2)}%${ec ? `;--ec:${ec}` : ''}`, 'data-id': n.id, 'aria-label': s === 'hidden' ? 'Gizli görev' : (m.name || n.id) });
      let inner;
      if (s === 'hidden') inner = '<span class="q">???</span><span class="nm">???</span>';
      else {
        const ic = ico(m.ending ? 'star' : (IC[t] ? t : 'battle'));
        const stars = s === 'cleared' ? E.missionStars(n.id) : 0;
        inner = `<span class="ic">${ic}</span><span class="nm">${esc(m.name || n.id)}</span>`
          + (s === 'cleared' ? `<span class="ss">${'★'.repeat(stars)}<i>${'★'.repeat(Math.max(0, 3 - stars))}</i></span>` : '')
          + (s === 'locked' ? `<span class="lkb">${ico('lock')}</span>` : '');
      }
      b.innerHTML = inner;
      b.addEventListener('click', () => { sfx('ui_click'); renderDetail(n.id); });
      track.appendChild(b);
      ui.nodes[n.id] = b;
    }
    ui.map.replaceChildren(track);
    // scroll to selected / next node
    const focus = L.pos[st.sel] || L.nodes.find(n => status[n.id] === 'open') || null;
    const vw = Number(ui.map.clientWidth) || 600;
    if (focus) ui.map.scrollLeft = Math.max(0, focus.x - vw * 0.4);
    else ui.map.scrollLeft = 0;
    st.layout = L;
  }

  function showIntro(ch) {
    loadNpcs().then(() => {
      const html = (ch.intro || []).map(l => `<div class="mm-line">${whoArt(l.who)}<div><b>${esc(whoName(l.who))}:</b> ${esc(l.text)}</div></div>`).join('');
      modal({ title: ch.name || 'Önsöz', html, wide: true, buttons: [{ text: 'Kapat', primary: true }] });
    });
  }

  // ---- detail panel
  function renderDetail(id, scrolling) {
    const v = missionView(id);
    if (!v) return;
    if (st.sel && ui.nodes?.[st.sel]) ui.nodes[st.sel].classList.remove('sel');
    st.sel = id;
    ui.nodes?.[id]?.classList.add('sel');
    const panel = h('div', { class: 'nl-panel' });
    const close = h('button', { class: 'nl-btn icon small ghost', 'aria-label': 'Kapat', html: ico('close') });
    close.addEventListener('click', () => { ui.detail.classList.add('nl-hide'); ui.nodes?.[st.sel]?.classList.remove('sel'); st.sel = null; });
    const hidden = v.status === 'hidden';
    const sc = { cleared: 'gold', open: 'green', locked: 'red', hidden: 'violet' }[v.status] || '';
    const chips = [`<span class="mm-chip ${sc}">${esc(STATUS_NAME[v.status] || v.status)}</span>`];
    if (!hidden) {
      chips.unshift(`<span class="mm-chip">${esc(v.typeName)}</span>`);
      if (v.stageCount > 1) chips.push(`<span class="mm-chip">${v.stageCount} aşama</span>`);
      if (v.m.choice) chips.push('<span class="mm-chip violet">Seçim</span>');
      if (v.ending) chips.push(`<span class="mm-chip gold">Son: ${esc(v.ending.name)}</span>`);
      if (v.m.hidden) chips.push('<span class="mm-chip violet">Gizli</span>');
    }
    panel.appendChild(h('div', { class: 'mm-dhead' }, h('div', { class: 'tx', html: `<div class="mm-chipline">${chips.join('')}</div><h3>${hidden ? '???' : esc(v.name)}</h3>` }), close));
    const body = h('div', { class: 'mm-dbody' });
    if (hidden) {
      body.appendChild(h('div', { class: 'mm-hiddenbox', html: `<div class="q">???</div><p>Bu görev henüz keşfedilmedi.</p><p class="nl-sub">${v.hint ? 'İpucu: ' + esc(v.hint) : 'Gizli koşulları sağladığında haritada ortaya çıkacak.'}</p>` }));
    } else {
      if (v.desc) body.appendChild(h('div', { class: 'mm-sec', html: `<p class="mm-desc">${esc(v.desc)}</p>` }));
      if (v.status === 'locked' || !v.can.ok) body.appendChild(h('div', { class: 'mm-reason', html: ico('lock') + `<span>${esc(v.can.reason || 'Kilitli')}</span>` }));
      if (v.lines.length) {
        const sec = h('div', { class: 'mm-sec' }, h('h4', {}, 'Diyalog'));
        sec.appendChild(h('div', { html: v.lines.map(l => `<div class="mm-line">${whoArt(l.who)}<div><b>${esc(whoName(l.who))}:</b> ${esc(l.text)}</div></div>`).join('') }));
        body.appendChild(sec);
      }
      if (v.choice) {
        const opts = (v.choice.options || []).map((o, i) => `<div class="mm-opt${v.chosen && v.chosen.i === i ? ' on' : ''}"><b>${v.chosen && v.chosen.i === i ? '✓ ' : ''}${esc(o.text)}</b>${o.desc ? esc(o.desc) : ''}</div>`).join('');
        body.appendChild(h('div', { class: 'mm-sec', html: `<h4>${v.chosen ? 'Verdiğin karar' : 'Karar anı'}</h4><p class="mm-desc">${esc(v.choice.prompt || '')}</p>${opts}${v.chosen ? '' : '<p class="nl-sub" style="margin:4px 0 0">Bu seçim kalıcıdır ve hikâyenin ilerleyişini değiştirir.</p>'}` }));
      }
      if (v.ending) body.appendChild(h('div', { class: 'mm-sec', html: `<h4>Son</h4><p class="mm-desc">Bu görev <b class="nl-gold-text">${esc(v.ending.name)}</b> sonuna götürür.${v.ending.unlocked ? ' (Ulaşıldı)' : ''}</p>` }));
      if (v.requirements.length) body.appendChild(h('div', { class: 'mm-sec', html: `<h4>Gereksinimler</h4><div class="mm-chipline">${v.requirements.map(r => `<span class="mm-chip violet">${esc(r)}</span>`).join('')}</div>` }));
      if (v.stageCount) {
        const ratio = v.rec ? Math.min(1, v.power / v.rec) : 1;
        const good = v.power >= v.rec;
        body.appendChild(h('div', { class: 'mm-sec', html: `<h4>Güç</h4><div class="mm-pow"><span>Takım <b class="${good ? 'nl-cyan-text' : 'nl-red-text'}">${fmtN(v.power)}</b></span><div class="nl-bar thin ${good ? 'green' : 'red'}"><div class="fill" style="width:${Math.round(ratio * 100)}%"></div></div><span>Önerilen <b class="nl-gold-text">${fmtN(v.rec)}</b></span></div>` }));
        const foes = v.enemies.slice(0, 7).map(e => `<div class="mm-foe ${e.kind}">${art(safe(() => Por.enemyPortrait?.(e.id), ''))}<span>${esc(e.name)}</span><i>Sv ${e.level}${e.count > 1 && !e.boss ? ' ×' + e.count : ''}${e.boss ? ' · Boss' : ''}</i></div>`).join('')
          + v.rivals.slice(0, 3).map(r => `<div class="mm-foe elite">${art(safe(() => Por.portrait?.(r.heroId), ''))}<span>${esc(heroName(r.heroId))}</span><i>Rakip · Sv ${r.level || ''}</i></div>`).join('');
        const more = v.enemies.length > 7 ? `<span class="nl-sub">+${v.enemies.length - 7} düşman türü</span>` : '';
        const stagesTxt = v.stages.map((s, i) => `<span class="mm-chip">${i + 1}. ${s.objective === 'survive' ? `Dayan ${s.timeLimit}sn` : s.boss ? 'Boss' : 'Temizle'} · Sv ${s.level}</span>`).join('');
        body.appendChild(h('div', { class: 'mm-sec', html: `<h4>Düşmanlar</h4><div class="mm-foes">${foes}</div>${more}${v.allies.length ? `<p class="nl-sub" style="margin:4px 0 0">Müttefik: ${v.allies.map(a => esc(a.name || whoName(a.id))).join(', ')}</p>` : ''}` }));
        body.appendChild(h('div', { class: 'mm-sec', html: `<h4>Aşamalar (${v.stageCount})</h4><div class="mm-chipline">${stagesTxt}</div>` }));
      }
      const rw = rewardChips(v.rewards);
      if (rw) body.appendChild(h('div', { class: 'mm-sec', html: `<h4>${v.firstClear ? 'İlk zafer ödülleri' : 'Tekrar ödülleri'}</h4><div class="mm-rws">${rw}</div>` }));
      if (v.stageCount) {
        body.appendChild(h('div', { class: 'mm-sec mm-stars', html: '<h4>Yıldız koşulları</h4>' + v.starTexts.slice(0, 3).map((t, i) => `<div><span class="s${v.stars > i ? ' on' : ''}">★</span>${esc(t)}</div>`).join('') }));
      }
    }
    panel.appendChild(body);
    if (!hidden) {
      const foot = h('div', { class: 'mm-dfoot' });
      if (v.energy) foot.appendChild(h('span', { class: 'nl-cost energy' }, String(v.energy)));
      const playable = (v.status === 'open' || v.status === 'cleared') && v.can.ok;
      const label = v.type === 'epilog' || !v.stageCount ? (v.status === 'cleared' ? 'Tekrar İzle' : 'İzle') : v.status === 'cleared' ? 'Tekrar Oyna' : 'Başla';
      const btn = h('button', { class: 'nl-btn big ' + (playable ? 'primary' : ''), disabled: playable ? null : true, html: ico('play') + `<span>${label}</span>` });
      btn.addEventListener('click', () => start(id));
      foot.appendChild(btn);
      panel.appendChild(foot);
      ui.play = btn;
    } else ui.play = null;
    ui.detail.replaceChildren(panel);
    ui.detail.classList.remove('nl-hide');
  }

  function start(id) {
    const v = missionView(id);
    if (!v || !((v.status === 'open' || v.status === 'cleared') && v.can.ok)) { sfx('ui_error'); toast(v?.can?.reason || 'Bu görev kilitli'); return; }
    sfx('ui_click');
    const back = { screen: 'saga', params: { id: st.s.id, chapter: st.ch?.id, mission: id } };
    const play = hooks.playMission || E.playMission;
    try {
      const p = play(id, { back });
      if (p && typeof p.then === 'function') p.then(() => { if (alive) refresh(); }).catch((e) => console.warn('[missionmap] play', e));
    } catch (e) { console.warn('[missionmap] play', e); toast('Görev başlatılamadı'); }
  }

  // ---- endings gallery
  function renderEndings() {
    const list = safe(() => E.endingsList(st.s.id), []);
    const box = h('div', { class: 'mm-ends' });
    if (!list.length) box.appendChild(h('div', { class: 'mm-empty' }, 'Bu destanın sonu yok.'));
    for (const e of list) {
      const c = e.data?.color || ending_color[e.key] || '#facc15';
      const secret = !e.unlocked && (e.data?.hidden || e.key === 'gizli');
      const tag = e.key === 'gizli' ? 'GİZLİ SON' : `SON ${e.key}`;
      const date = e.unlocked && e.at ? safe(() => new Date(e.at).toLocaleDateString('tr-TR'), '') : '';
      const name = secret ? '???' : e.name;
      const desc = e.unlocked ? (e.desc || '') : secret ? 'Bu gizli son henüz keşfedilmedi.' + (e.hint ? ` İpucu: ${e.hint}` : '') : `Bu sona henüz ulaşmadın.${e.hint ? ` İpucu: ${e.hint}` : ''}`;
      const card = h('div', { class: 'mm-end' + (e.unlocked ? '' : ' off'), style: `--ec:${c}`, html: `<div class="k">${esc(tag)}${date ? ' · ' + esc(date) : ''}</div><h3>${e.unlocked ? '' : '🔒 '}${esc(name)}</h3><p>${esc(desc)}</p>` });
      const mid = e.mission || e.data?.mission;
      if (mid && E.MISSION?.[mid] && E.missionStatus(mid) !== 'hidden') {
        const b = h('button', { class: 'nl-btn small ghost' }, 'Görevi göster');
        b.addEventListener('click', () => { st.tab = 'map'; st.ch = chapterOfMission(st.s, mid) || st.ch; st.sel = mid; sfx('ui_click'); renderHead(); renderBody(); });
        card.appendChild(b);
      }
      box.appendChild(card);
    }
    ui.body.appendChild(box);
  }

  function refresh() {
    if (!alive || !st.s || st.building || !ui.head || !ui.body) return;
    renderHead();
    if (st.tab === 'endings') { renderBody(); return; }
    if (ui.tabs) renderTabs();
    if (ui.vlist) drawRows();
    renderChapter();
    if (st.sel && !ui.detail.classList.contains('nl-hide')) renderDetail(st.sel, true);
  }

  el.appendChild(h('div', { class: 'mm-empty' }, 'Harita yükleniyor…'));
  if ((E.ALL_SAGAS || []).length) build();
  Promise.resolve(E.ready).catch(() => null).then(() => { if (alive && (!st.s || !st.s.chapters.length)) build(); });
  loadNpcs().then(() => { if (alive && st.sel && ui.detail && !ui.detail.classList.contains('nl-hide')) renderDetail(st.sel, true); });
  const offs = ['storyChanged', 'missionRevealed', 'endingReached', 'heroChanged'].map(n => safe(() => on(n, () => refresh()), null));
  const api = { st, ui, refresh, selectChapter: (id) => selectChapter(st.s?.chapters.find(c => c.id === id)), select: (id) => renderDetail(id), start };
  el.__mm = api;
  return () => { alive = false; for (const f of offs) try { f?.(); } catch (e) { /* ignore */ } };
}

function rewardChips(r) {
  if (!r) return '';
  const out = [];
  const cur = (k) => `<span class="cu">${img(safe(() => Por.currencyIcon?.(k), ''))}</span>`;
  if (r.gold) out.push(`<span class="mm-rw">${cur('gold')}${fmtN(r.gold)}</span>`);
  if (r.crystals) out.push(`<span class="mm-rw">${cur('crystals')}${fmtN(r.crystals)}</span>`);
  if (r.energy) out.push(`<span class="mm-rw">${cur('energy')}${fmtN(r.energy)}</span>`);
  if (r.xp) out.push(`<span class="mm-rw"><span class="cu">XP</span>${fmtN(r.xp)}</span>`);
  for (const [id, n] of Object.entries(r.shards || {})) if (n) out.push(`<span class="mm-rw">${art(safe(() => Por.portrait?.(id), ''))}${esc(heroName(id))} parçası ×${n}</span>`);
  for (const [id, n] of Object.entries(r.items || {})) if (n) out.push(`<span class="mm-rw">${img(safe(() => Por.itemIcon?.(id), ''))}${esc(itemName(id))} ×${n}</span>`);
  for (const g of r.gear || []) out.push(`<span class="mm-rw">Ekipman: ${esc(typeof g === 'string' ? g : g?.id)}</span>`);
  if (r.costume) out.push(`<span class="mm-rw">${art(safe(() => Por.portrait?.(r.costume.hero), ''))}${esc(heroName(r.costume.hero))} · ${r.costume.tier === 'gizli' ? 'Gizli' : esc(r.costume.tier || '')} kostüm</span>`);
  if (r.unlockHero) out.push(`<span class="mm-rw">${art(safe(() => Por.portrait?.(r.unlockHero), ''))}Yeni kahraman: ${esc(heroName(r.unlockHero))}</span>`);
  if (r.unlockHeroOfClass) out.push(`<span class="mm-rw">${img(safe(() => Por.classIcon?.(r.unlockHeroOfClass), ''))}Yeni ${esc(className(r.unlockHeroOfClass))} kahramanı</span>`);
  return out.join('');
}

// ------------------------------------------------------------------ registration
let offSagas = null, offSaga = null;
export const SCREENS = {
  sagas: { title: 'Hikâye', bg: 'hidden', mount(c, p) { offSagas = mountSagas(c, p || {}); }, unmount() { offSagas?.(); offSagas = null; } },
  saga: { title: (p) => sagaTitle(sagaById(p?.id || p?.saga || 'saga1')) || 'Görev Haritası', bg: 'hidden',
    mount(c, p) { offSaga = mountSaga(c, p || {}); }, unmount() { offSaga?.(); offSaga = null; } },
};
if (typeof Shell.registerScreen === 'function') {
  Shell.registerScreen('sagas', SCREENS.sagas);
  Shell.registerScreen('saga', SCREENS.saga);
}
