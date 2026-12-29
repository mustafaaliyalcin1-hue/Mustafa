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
const quality = () => { const q = globalThis.__NL_QUALITY; return q === 'low' || q === 'medium' || q === 'ultra' ? q : 'high'; };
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
const sv = (d) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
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
/** elite = harder-than-usual fight: difficulty tag, side mission, rival heroes or a multi-stage gauntlet (boss/choice/ending keep their own kind) */
function isElite(m) { return !!(m && (m.difficulty || m.side || (m.rivals && m.rivals.length) || m.type === 'multi')); }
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
    const kind = m.ending ? 'ending' : t === 'boss' ? 'boss' : t === 'choice' ? 'choice' : t === 'epilog' ? 'epilog' : isElite(m) ? 'elite' : 'normal';
    const size = kind === 'boss' ? 70 : kind === 'ending' ? 64 : kind === 'choice' || kind === 'elite' ? 58 : 52;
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
.mm-card .pc{--p:0;position:absolute;left:12px;top:12px;width:56px;height:56px;border-radius:50%;display:flex;align-items:center;justify-content:center;font:800 15px/1 var(--nl-font);color:#fff;text-shadow:0 0 8px var(--sc);
  background:radial-gradient(closest-side,rgba(6,10,22,.92) 78%,transparent 80% 100%),conic-gradient(var(--sc) calc(var(--p) * 1%),rgba(255,255,255,.14) 0);box-shadow:0 0 0 2px rgba(4,6,14,.8),0 0 14px color-mix(in srgb,var(--sc) 45%,transparent)}
.mm-card .ep{display:inline-flex;gap:3px;vertical-align:middle}.mm-card .ep i{width:9px;height:9px;transform:rotate(45deg);background:#334155;display:block}.mm-card .ep i.on{background:var(--c);box-shadow:0 0 6px var(--c)}
.mm-card.locked .bg{filter:grayscale(.9) brightness(.45)}.mm-card.locked .hs{filter:grayscale(1) brightness(.5)}
.mm-card .lk{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:6px;padding:0 18px 70px;text-align:center;font:700 13px/1.25 var(--nl-body);color:#dbe6f5}
.mm-card .lk .mm-i{width:34px;height:34px;color:var(--nl-gold);filter:drop-shadow(0 0 8px rgba(255,201,74,.6))}
.mm-card.done::after{content:'TAMAMLANDI';position:absolute;left:76px;top:30px;font:800 10px/1 var(--nl-font);letter-spacing:.2em;padding:4px 7px;background:var(--nl-gold);color:#201400}
.mm-foot{display:flex;gap:8px;align-items:center;flex-wrap:wrap}.mm-foot .nl-sub{flex:1}
.mm-card::before{content:'';position:absolute;inset:6px;z-index:2;pointer-events:none;opacity:.85;
  background:linear-gradient(var(--sc),var(--sc)) 0 0/22px 2px no-repeat,linear-gradient(var(--sc),var(--sc)) 0 0/2px 22px no-repeat,linear-gradient(var(--sc),var(--sc)) 100% 100%/22px 2px no-repeat,linear-gradient(var(--sc),var(--sc)) 100% 100%/2px 22px no-repeat}
.mm-card .bg::after{content:'';position:absolute;inset:0;background:linear-gradient(105deg,transparent 40%,rgba(255,255,255,.07) 50%,transparent 60%)}
.mm-card .ct,.mm-card .hs,.mm-card .pc,.mm-card .lk{z-index:1}
.mm-card.locked .bg::before{content:'';position:absolute;inset:0;z-index:1;background:repeating-linear-gradient(135deg,rgba(255,255,255,.035) 0 10px,transparent 10px 20px)}
@media (orientation:portrait){.mm-cards{flex-direction:column;overflow-x:hidden;overflow-y:auto;scroll-snap-type:y proximity}.mm-card{flex:0 0 172px;min-height:172px}.mm-card .pc{width:48px;height:48px;font-size:13px}.mm-card.done::after{left:68px;top:26px}.mm-card .lk{padding-bottom:60px}}
/* --- saga map --- */
.mm-saga .mm-body{flex:1;min-height:0;display:flex;gap:8px;position:relative}
.mm-main{flex:1;min-width:0;display:flex;flex-direction:column;gap:6px}
.mm-ctabs{display:flex;gap:5px;overflow-x:auto;flex:none;padding:2px 2px 3px;scrollbar-width:none}.mm-ctabs::-webkit-scrollbar{display:none}
.mm-ctab{flex:none;position:relative;display:flex;align-items:center;gap:7px;min-height:40px;padding:4px 13px 4px 5px;border:0;cursor:pointer;color:#9fb2cc;font:700 13px/1 var(--nl-font);letter-spacing:.04em;
  background:linear-gradient(180deg,rgba(18,28,52,.92),rgba(8,13,28,.92));clip-path:polygon(8px 0,100% 0,100% calc(100% - 8px),calc(100% - 8px) 100%,0 100%,0 8px);box-shadow:inset 0 0 0 1px rgba(120,170,230,.22),inset 0 1px 0 rgba(255,255,255,.08)}
.mm-ctab b{display:flex;align-items:center;justify-content:center;min-width:28px;height:28px;padding:0 4px;border-radius:50%;font-size:14px;color:var(--nl-text);background:radial-gradient(circle at 35% 30%,#2a3b62,#0c1426);box-shadow:inset 0 0 0 1px rgba(160,190,230,.35)}
.mm-ctab span{max-width:150px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.mm-ctab.active{color:#fff;background:linear-gradient(180deg,color-mix(in srgb,var(--sc) 42%,#0b1326),color-mix(in srgb,var(--sc) 16%,#060a16));box-shadow:inset 0 0 0 1px var(--sc),inset 0 -2px 0 var(--sc),0 0 16px color-mix(in srgb,var(--sc) 40%,transparent)}
.mm-ctab.active b{color:#041018;background:radial-gradient(circle at 35% 30%,#fff,var(--sc) 70%);box-shadow:0 0 10px var(--sc)}
.mm-ctab.done b{background:radial-gradient(circle at 35% 30%,#fff3c4,#d99a1e 75%);color:#2a1800}.mm-ctab.done b::after{content:none}
.mm-ctab.locked{opacity:.6}.mm-ctab .mm-i{width:13px;height:13px;color:#8090a8}
.mm-chhead{display:flex;align-items:center;gap:10px;flex:none;padding:2px 2px 0}.mm-chhead .nm{flex:1;min-width:0}
.mm-chhead .nm b{display:block;font:800 19px/1.05 var(--nl-font);text-transform:uppercase;letter-spacing:.05em;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;text-shadow:0 0 14px color-mix(in srgb,var(--sc) 55%,transparent)}
.mm-chhead .nm small{color:var(--nl-dim);font-size:12px;letter-spacing:.03em}.mm-chhead .nl-bar{width:110px}.mm-chhead .nl-btn .mm-i{width:16px;height:16px}
.mm-chhead .cp{font:800 13px/1 var(--nl-font);color:var(--nl-gold);letter-spacing:.04em;white-space:nowrap}
.mm-chhead .cs{font:800 12px/1 var(--nl-font);color:#ffd35a;letter-spacing:.03em;white-space:nowrap;padding:4px 7px;border-radius:10px;background:rgba(255,201,74,.1);box-shadow:inset 0 0 0 1px rgba(255,201,74,.35)}
@media (max-width:560px){.mm-chhead{flex-wrap:wrap;row-gap:5px}.mm-chhead .nm{flex:1 1 40%}.mm-chhead .nl-btn span{display:none}.mm-chhead .nm small{display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.mm-chhead .nl-bar{order:9;flex:1 1 100%;width:auto}}
/* stage = illustrated parallax backdrop (sky + 3 tiling layers + particles) under the scrolling track */
.mm-stage{--fx:none;flex:1;min-height:150px;position:relative;overflow:hidden;border-radius:6px;background:#05070f center/cover no-repeat;isolation:isolate;
  box-shadow:inset 0 0 0 1px color-mix(in srgb,var(--sc) 45%,transparent),0 8px 28px rgba(0,0,0,.55)}
.mm-par{position:absolute;left:0;top:0;bottom:0;width:300%;background-repeat:repeat-x;background-size:auto 100%;background-position:0 100%;pointer-events:none;will-change:transform;z-index:0}
.mm-par.l1{top:4%;opacity:.95}.mm-par.l2{top:10%}.mm-par.l3{top:22%;bottom:-2%}
.mm-fx{position:absolute;inset:0;overflow:hidden;pointer-events:none;z-index:1}
.mm-fx::before,.mm-fx::after{content:'';position:absolute;left:-240px;top:-240px;right:0;bottom:0;background-image:var(--fx);background-size:240px 240px;will-change:transform;animation:mmFxDown 16s linear infinite}
.mm-fx::after{background-size:150px 150px;opacity:.55;animation-duration:24s}
.mm-fx.up::before,.mm-fx.up::after{animation-name:mmFxUp}.mm-fx.drift::before,.mm-fx.drift::after{animation-name:mmFxDrift;animation-duration:40s}
.mm-fx.up::after{animation-duration:20s}
@keyframes mmFxDown{from{transform:translate3d(0,0,0)}to{transform:translate3d(120px,240px,0)}}
@keyframes mmFxUp{from{transform:translate3d(0,240px,0)}to{transform:translate3d(60px,0,0)}}
@keyframes mmFxDrift{from{transform:translate3d(0,0,0)}to{transform:translate3d(240px,0,0)}}
.mm-stage::after{content:'';position:absolute;inset:0;pointer-events:none;z-index:2;
  background:linear-gradient(180deg,rgba(3,5,12,.55),transparent 22%,transparent 70%,rgba(3,5,12,.6)),radial-gradient(ellipse at 50% 55%,transparent 55%,rgba(2,3,8,.55))}
.mm-stage::before{content:'';position:absolute;inset:5px;pointer-events:none;z-index:4;opacity:.9;
  background:linear-gradient(var(--sc),var(--sc)) 0 0/18px 2px no-repeat,linear-gradient(var(--sc),var(--sc)) 0 0/2px 18px no-repeat,linear-gradient(var(--sc),var(--sc)) 100% 0/18px 2px no-repeat,linear-gradient(var(--sc),var(--sc)) 100% 0/2px 18px no-repeat,
  linear-gradient(var(--sc),var(--sc)) 0 100%/18px 2px no-repeat,linear-gradient(var(--sc),var(--sc)) 0 100%/2px 18px no-repeat,linear-gradient(var(--sc),var(--sc)) 100% 100%/18px 2px no-repeat,linear-gradient(var(--sc),var(--sc)) 100% 100%/2px 18px no-repeat}
.mm-stage.q-low .mm-fx,.mm-stage.q-low .mm-par.l1{display:none}.mm-stage.q-low .mm-par,.mm-stage.q-medium .mm-par{will-change:auto}
.mm-stage.q-medium .mm-fx::after,.mm-stage.q-low .mm-fx::after{display:none}
.mm-map{position:absolute;inset:0;z-index:3;overflow-x:auto;overflow-y:hidden;-webkit-overflow-scrolling:touch;display:flex;scrollbar-width:thin;scrollbar-color:color-mix(in srgb,var(--sc) 50%,transparent) transparent}
.mm-track{position:relative;flex:none;min-height:150px;margin:0 auto}
.mm-lines{position:absolute;inset:0;pointer-events:none}.mm-lines svg{position:absolute;left:0;top:0;height:100%;overflow:visible}
.mm-track path{fill:none;stroke-linecap:round;stroke-linejoin:round;vector-effect:non-scaling-stroke}
.mm-track .p0{stroke:rgba(2,4,10,.62);stroke-width:15}.mm-track .p1{stroke-width:9;opacity:.32}.mm-track .p2{stroke-width:3.5}
.mm-track .trail .p0{stroke-width:9}.mm-track .trail .p1{stroke-width:5}.mm-track .trail .p2{stroke-width:2;opacity:.75}
.mm-track .e-done .p1{stroke:var(--sc);opacity:.45}.mm-track .e-done .p2{stroke:color-mix(in srgb,var(--sc) 70%,#fff)}
.mm-track .e-done .p3{stroke:#fff;stroke-width:3.5;stroke-dasharray:2 54;opacity:.9;animation:mmFlow 2.6s linear infinite}
.mm-track .e-open .p1{stroke:#eaf4ff;opacity:.18}.mm-track .e-open .p2{stroke:#eaf4ff;stroke-dasharray:9 9;animation:mmMarch 1.1s linear infinite}
.mm-track .e-locked .p0{stroke:rgba(2,4,10,.45);stroke-width:11}.mm-track .e-locked .p1{display:none}.mm-track .e-locked .p2{stroke:rgba(170,186,210,.42);stroke-width:4.5;stroke-dasharray:.5 12}
.mm-track .e-hidden .p0{stroke:rgba(20,6,34,.5);stroke-width:10}.mm-track .e-hidden .p1{stroke:#c084fc;opacity:.14}.mm-track .e-hidden .p2{stroke:rgba(200,150,255,.55);stroke-dasharray:3 9}
.mm-track .e-open .p3{stroke:#fff;stroke-width:4.5;stroke-dasharray:3 120;opacity:.95;animation:mmFlowO 1.8s linear infinite;filter:drop-shadow(0 0 3px var(--sc))}
@keyframes mmFlowO{to{stroke-dashoffset:-123}}
.mm-fog{position:absolute;top:0;bottom:0;right:0;pointer-events:none;background:linear-gradient(90deg,rgba(3,5,14,0),rgba(3,5,14,.52) 140px,rgba(3,5,14,.64));-webkit-mask:linear-gradient(180deg,transparent,#000 12%,#000 88%,transparent);mask:linear-gradient(180deg,transparent,#000 12%,#000 88%,transparent)}
.mm-track.vert .mm-fog{top:auto;bottom:0;left:0;right:0;height:auto;background:linear-gradient(180deg,rgba(3,5,14,0),rgba(3,5,14,.52) 140px,rgba(3,5,14,.64));-webkit-mask:none;mask:none}
.mm-map.vert{overflow-x:hidden;overflow-y:auto;display:block;scrollbar-width:none}.mm-map.vert::-webkit-scrollbar{display:none}
.mm-track.vert{width:100%;min-height:0}.mm-track.vert .mm-lines svg{width:100%;height:100%}
@media (hover:hover) and (pointer:fine){.mm-map{cursor:grab}}.mm-map.drag{cursor:grabbing;user-select:none}.mm-map.drag .mm-node{pointer-events:none}
@keyframes mmFlow{to{stroke-dashoffset:-56}}@keyframes mmMarch{to{stroke-dashoffset:-18}}
.mm-stage.q-low .mm-track path,.mm-stage.q-medium .mm-track .p3{animation:none}.mm-stage.q-low .mm-track .p3,.mm-stage.q-medium .mm-track .e-open .p3{display:none}
.mm-stage.q-low .mm-node .cur{animation:none}.mm-stage.q-low .mm-fog{background:rgba(3,5,14,.38);-webkit-mask:none;mask:none}
/* nodes: bevelled medallions with gloss, dark gap ring + state ring, contact shadow */
.mm-node{--ns:54px;--nc:rgba(150,170,200,.6);--nd:#16223f;position:absolute;width:var(--ns);height:var(--ns);transform:translate(-50%,-50%);border:0;padding:0;cursor:pointer;border-radius:50%;color:#dbe6f5;
  background:radial-gradient(circle at 34% 26%,rgba(255,255,255,.42),rgba(255,255,255,0) 40%),radial-gradient(circle at 50% 62%,var(--nd),color-mix(in srgb,var(--nd) 45%,#000) 74%);
  box-shadow:inset 0 2px 1px rgba(255,255,255,.28),inset 0 -5px 9px rgba(0,0,0,.55),0 0 0 3px #070b16,0 0 0 5px var(--nc),0 11px 14px -3px rgba(0,0,0,.8);
  display:flex;align-items:center;justify-content:center;transition:transform .14s;-webkit-tap-highlight-color:transparent;z-index:1}
.mm-node:active{transform:translate(-50%,-50%) scale(.92)}
.mm-node .ic{width:46%;height:46%;display:block;filter:drop-shadow(0 1px 1px rgba(0,0,0,.75))}.mm-node .ic .mm-i{width:100%;height:100%;display:block}
.mm-node .nm{position:absolute;top:calc(100% + 9px);left:50%;transform:translateX(-50%);width:max-content;max-width:128px;padding:3px 8px 4px;font:700 11px/1.1 var(--nl-font);letter-spacing:.03em;text-align:center;color:#dbe8f8;
  background:linear-gradient(180deg,rgba(10,16,32,.9),rgba(4,7,16,.92));box-shadow:inset 0 0 0 1px rgba(160,190,230,.18),0 3px 8px rgba(0,0,0,.5);border-radius:3px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;pointer-events:none}
.mm-node .ss{position:absolute;bottom:-9px;left:50%;transform:translateX(-50%);padding:1px 5px 0;border-radius:9px;background:linear-gradient(180deg,#1a2236,#070b16);box-shadow:0 0 0 1px rgba(255,201,74,.45),0 2px 5px rgba(0,0,0,.7);font-size:13px;line-height:14px;letter-spacing:0;color:#ffd35a;text-shadow:0 1px 0 #7a4a00,0 0 6px rgba(255,201,74,.8);white-space:nowrap;pointer-events:none}.mm-node .ss i{color:#3a4458;font-style:normal;text-shadow:0 1px 0 #000}
.mm-node .ss+.nm,.mm-node .ss~.nm{top:calc(100% + 14px)}
.mm-node::before,.mm-node::after{content:'';position:absolute;pointer-events:none;z-index:-1}
.mm-node.s-cleared{--nc:var(--sc);--nd:color-mix(in srgb,var(--sc) 62%,#0a1a2a);color:#04121c;box-shadow:inset 0 2px 1px rgba(255,255,255,.5),inset 0 -5px 9px rgba(0,0,0,.35),0 0 0 3px #070b16,0 0 0 5px var(--sc),0 0 18px color-mix(in srgb,var(--sc) 55%,transparent),0 11px 14px -3px rgba(0,0,0,.8)}
.mm-node.s-cleared .ic{filter:drop-shadow(0 1px 0 rgba(255,255,255,.45))}
.mm-node.s-open{--nc:#f4f9ff;--nd:#1d4378;color:#fff;box-shadow:inset 0 2px 1px rgba(255,255,255,.35),inset 0 -5px 9px rgba(0,0,0,.5),0 0 0 3px #070b16,0 0 0 5px #f4f9ff,0 0 0 8px color-mix(in srgb,var(--sc) 45%,transparent),0 0 26px var(--sc),0 11px 14px -3px rgba(0,0,0,.8)}
.mm-node.s-open::after{inset:-5px;border-radius:50%;border:2px solid var(--sc);animation:mmRipple 1.9s ease-out infinite}
.mm-node .cur{position:absolute;left:50%;bottom:calc(100% + 13px);width:36px;height:36px;margin-left:-18px;border-radius:50%;overflow:visible;pointer-events:none;z-index:2;
  background:radial-gradient(circle at 50% 35%,#2a3a62,#0a1122);box-shadow:0 0 0 2px #070b16,0 0 0 4px var(--nl-gold),0 0 16px rgba(255,201,74,.75),0 6px 10px rgba(0,0,0,.6);animation:mmBob 1.1s ease-in-out infinite alternate}
.mm-node .cur .mm-art{width:100%;height:100%;border-radius:50%;overflow:hidden}
.mm-node .cur::after{content:'';position:absolute;left:50%;top:calc(100% + 3px);width:14px;height:10px;margin-left:-7px;background:var(--nl-gold);clip-path:polygon(0 0,100% 0,50% 100%);filter:drop-shadow(0 0 4px rgba(255,201,74,.9))}
.mm-node .cur.empty{width:20px;height:14px;margin-left:-10px;border-radius:0;background:var(--nl-gold);box-shadow:none;clip-path:polygon(0 0,100% 0,50% 100%);filter:drop-shadow(0 0 6px rgba(255,201,74,.9))}.mm-node .cur.empty::after{content:none}
.mm-node.k-boss .cur{bottom:calc(100% + 34px)}.mm-node.k-elite .cur,.mm-node.k-choice .cur,.mm-node.k-ending .cur{bottom:calc(100% + 20px)}
.mm-node.s-open.next .nm{color:#fff;box-shadow:inset 0 0 0 1px var(--sc),0 0 12px color-mix(in srgb,var(--sc) 50%,transparent)}
@keyframes mmRipple{0%{transform:scale(1);opacity:.9}100%{transform:scale(1.55);opacity:0}}
@keyframes mmBob{from{transform:translateY(0)}to{transform:translateY(-6px)}}
.mm-node.s-locked{--nc:rgba(110,124,148,.55);--nd:#1a2130;color:#6b7891;box-shadow:inset 0 2px 1px rgba(255,255,255,.12),inset 0 -5px 9px rgba(0,0,0,.6),0 0 0 3px #070b16,0 0 0 5px rgba(110,124,148,.5),0 11px 14px -3px rgba(0,0,0,.8)}
.mm-node.s-locked .nm{color:#8492a8;background:rgba(6,9,18,.82)}
.mm-node.s-hidden{--nc:rgba(192,132,252,.6);--nd:#2a1546;color:#d8b4fe}
.mm-node.s-hidden::after{inset:-8px;border-radius:50%;border:2px dashed rgba(200,150,255,.6);animation:mmSpin 9s linear infinite}
.mm-node.s-hidden .q{font:800 15px var(--nl-font);letter-spacing:.05em;text-shadow:0 0 10px #a855f7}.mm-node.s-hidden .nm{color:#d8b4fe}
.mm-node.sel{transform:translate(-50%,-50%) scale(1.1);outline:2px solid var(--nl-gold);outline-offset:7px}
.mm-node .lkb{position:absolute;right:-5px;top:-5px;width:21px;height:21px;border-radius:50%;background:radial-gradient(circle at 35% 30%,#3a465c,#121926);color:var(--nl-gold);display:flex;align-items:center;justify-content:center;box-shadow:0 0 0 2px #070b16,0 2px 4px rgba(0,0,0,.6)}
.mm-node .lkb .mm-i{width:11px;height:11px}
/* boss: big crimson medallion with a horned crest and a rotating aura */
.mm-node.k-boss{--ns:78px;--nd:#5a1020;color:#ffd5da}
.mm-node.k-boss::before{left:-34%;right:-34%;top:-42%;bottom:-8%;background:var(--mm-crest) center/contain no-repeat;filter:drop-shadow(0 4px 6px rgba(0,0,0,.7))}
.mm-node.k-boss::after{inset:-13px;border-radius:50%;border:0;background:conic-gradient(from 0deg,transparent,rgba(255,77,94,.9) 12%,transparent 30%,rgba(255,170,60,.75) 52%,transparent 70%,rgba(255,77,94,.9) 86%,transparent);
  -webkit-mask:radial-gradient(closest-side,transparent 78%,#000 81%,#000 92%,transparent 100%);mask:radial-gradient(closest-side,transparent 78%,#000 81%,#000 92%,transparent 100%);animation:mmSpin 7s linear infinite}
.mm-node.k-boss.s-locked{--nd:#2a1a22;color:#9a8088}.mm-node.k-boss.s-locked::before{filter:grayscale(.85) brightness(.55)}.mm-node.k-boss.s-locked::after{animation:none;opacity:.25}
.mm-node.k-boss.s-cleared{--nd:color-mix(in srgb,var(--sc) 30%,#6a1426);color:#fff}
.mm-node.k-boss:not(.s-locked):not(.s-cleared):not(.s-hidden){box-shadow:inset 0 2px 1px rgba(255,255,255,.35),inset 0 -6px 10px rgba(0,0,0,.5),0 0 0 3px #070b16,0 0 0 5px #ff4d5e,0 0 28px rgba(255,77,94,.7),0 12px 16px -3px rgba(0,0,0,.85)}
.mm-node.k-boss .nm{color:#ffc7cd;box-shadow:inset 0 0 0 1px rgba(255,77,94,.55),0 3px 8px rgba(0,0,0,.5)}
.mm-node.k-boss .nm::before{content:'BOSS';display:block;font:800 9px/1 var(--nl-font);letter-spacing:.3em;color:#ff4d5e;margin-bottom:2px}
.mm-node.k-boss .ic{width:50%;height:50%}
@keyframes mmSpin{to{transform:rotate(360deg)}}
/* undiscovered boss: a shadowy violet silhouette of the crest, dashed seeker ring instead of the fiery aura, no BOSS tag */
.mm-node.k-boss.s-hidden{--nd:#2a1546;color:#d8b4fe;box-shadow:inset 0 2px 1px rgba(255,255,255,.18),inset 0 -6px 10px rgba(0,0,0,.6),0 0 0 3px #070b16,0 0 0 5px rgba(192,132,252,.55),0 0 22px rgba(168,85,247,.45),0 12px 16px -3px rgba(0,0,0,.85)}
.mm-node.k-boss.s-hidden::before{filter:grayscale(1) brightness(.42) sepia(1) hue-rotate(225deg) saturate(2.2) drop-shadow(0 0 6px rgba(168,85,247,.5));opacity:.85}
.mm-node.k-boss.s-hidden::after{inset:-9px;background:none;border:2px dashed rgba(200,150,255,.55);-webkit-mask:none;mask:none;animation:mmSpin 9s linear infinite}
.mm-node.k-boss.s-hidden .nm{color:#d8b4fe;box-shadow:inset 0 0 0 1px rgba(192,132,252,.45),0 3px 8px rgba(0,0,0,.5)}.mm-node.k-boss.s-hidden .nm::before{content:none}
.mm-node.k-ending.s-hidden::before{opacity:.25;filter:grayscale(1)}
/* choice: violet medallion inside a rotated frame */
.mm-node.k-choice{--ns:58px;--nd:#3b2470}.mm-node.k-choice::before{inset:-9px;border:2px solid rgba(190,160,255,.75);transform:rotate(45deg);border-radius:6px;background:rgba(40,20,80,.35);box-shadow:0 0 12px rgba(167,139,250,.45)}
.mm-node.k-choice.s-locked::before{border-color:rgba(130,120,160,.45);box-shadow:none}
/* elite: hexagonal steel-violet frame with side fins + ELİT tag */
.mm-node.k-elite{--ns:60px;--nd:#2c2358}
.mm-node.k-elite::before{inset:-11px -15px;background:linear-gradient(180deg,#f2e9ff,#a58bf0 38%,#4b3596 70%,#21184a);clip-path:polygon(50% 0,80% 9%,100% 50%,80% 91%,50% 100%,20% 91%,0 50%,20% 9%);filter:drop-shadow(0 0 7px rgba(167,139,250,.6)) drop-shadow(0 6px 6px rgba(0,0,0,.6))}
.mm-node.k-elite.s-locked::before{filter:grayscale(.85) brightness(.5)}.mm-node.k-elite.s-hidden::before{content:none}
.mm-node.k-elite.s-cleared::before{background:linear-gradient(180deg,#fff,color-mix(in srgb,var(--sc) 70%,#a58bf0) 40%,#3b2c80 75%,#1b143c)}
.mm-node.k-elite .nm{color:#e4d9ff;box-shadow:inset 0 0 0 1px rgba(167,139,250,.55),0 3px 8px rgba(0,0,0,.5)}
.mm-node.k-elite:not(.s-hidden) .nm::before{content:'ELİT';display:block;font:800 9px/1 var(--nl-font);letter-spacing:.3em;color:#c4b0ff;margin-bottom:2px}
/* ending: rays */
.mm-node.k-ending{--ns:64px;--nd:color-mix(in srgb,var(--ec) 40%,#140a20);--nc:var(--ec)}
.mm-node.k-ending::before{inset:-22px;border-radius:50%;background:repeating-conic-gradient(from 0deg,color-mix(in srgb,var(--ec) 70%,transparent) 0 4deg,transparent 4deg 18deg);
  -webkit-mask:radial-gradient(closest-side,transparent 52%,#000 60%,transparent 100%);mask:radial-gradient(closest-side,transparent 52%,#000 60%,transparent 100%);animation:mmSpin 30s linear infinite}
.mm-node.k-ending.s-locked::before{opacity:.3;animation:none}
.mm-node.k-epilog{--nd:#3a2a52}
.mm-stage.q-low .mm-node::after,.mm-stage.q-low .mm-node::before{animation:none}
@media (prefers-reduced-motion:reduce){.mm-fx,.mm-track path,.mm-node::before,.mm-node::after{animation:none!important}}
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
.mm-detail .nl-panel{flex:1;min-height:0;display:flex;flex-direction:column;padding:0 12px 10px;overflow:hidden;background:linear-gradient(180deg,rgba(12,19,38,.97),rgba(5,8,18,.98));
  box-shadow:inset 0 0 0 1px color-mix(in srgb,var(--sc) 40%,transparent),inset 2px 0 0 var(--sc),-10px 0 30px rgba(0,0,0,.55)}
.mm-dhead{position:relative;margin:0 -12px;padding:14px 12px 10px;min-height:92px;align-items:flex-end!important;background:linear-gradient(180deg,rgba(5,8,18,.05),rgba(6,10,22,.6) 55%,rgba(10,16,32,.98)),var(--hb,none) center 70%/cover no-repeat}
.mm-dhead .nl-btn{position:absolute;right:8px;top:8px;background:rgba(4,7,16,.6)}
.mm-dico{flex:none;width:52px;height:52px;border-radius:50%;display:flex;align-items:center;justify-content:center;color:#fff;
  background:radial-gradient(circle at 34% 26%,rgba(255,255,255,.4),transparent 42%),radial-gradient(circle,color-mix(in srgb,var(--dc,var(--sc)) 55%,#0a1428),#060a16 80%);box-shadow:0 0 0 3px #070b16,0 0 0 5px var(--dc,var(--sc)),0 0 16px color-mix(in srgb,var(--dc,var(--sc)) 50%,transparent)}
.mm-dico .mm-i{width:24px;height:24px;filter:drop-shadow(0 1px 1px #000)}.mm-dico.k-boss{--dc:#ff4d5e}.mm-dico.k-elite{--dc:#b49cff}.mm-dico.k-choice{--dc:#a78bfa}.mm-dico.s-locked{--dc:#64748b;color:#94a3b8}.mm-dico.s-hidden{--dc:#c084fc}
.mm-dhead .tx{padding-right:34px}.mm-dhead h3{text-shadow:0 2px 8px #000}
.mm-dstars{display:flex;gap:2px;margin-top:3px;font-size:14px;color:#3a4558}.mm-dstars .on{color:var(--nl-gold);text-shadow:0 0 6px rgba(255,201,74,.7)}
.mm-dhead{display:flex;gap:8px;align-items:flex-start}.mm-dhead .tx{flex:1;min-width:0}.mm-dhead h3{margin:2px 0 0;font:800 21px/1.05 var(--nl-font);text-transform:uppercase;letter-spacing:.03em}
.mm-chipline{display:flex;gap:4px;flex-wrap:wrap}.mm-chip{display:inline-flex;align-items:center;gap:4px;padding:3px 7px;font:700 11px/1 var(--nl-font);letter-spacing:.05em;background:rgba(56,225,255,.12);color:#bfefff;box-shadow:inset 0 0 0 1px rgba(56,225,255,.35)}
.mm-chip.gold{background:rgba(255,201,74,.14);color:var(--nl-gold);box-shadow:inset 0 0 0 1px rgba(255,201,74,.45)}.mm-chip.red{background:rgba(255,77,94,.14);color:#ff9aa5;box-shadow:inset 0 0 0 1px rgba(255,77,94,.45)}
.mm-chip.green{background:rgba(62,224,143,.12);color:#8ff0bd;box-shadow:inset 0 0 0 1px rgba(62,224,143,.4)}.mm-chip.violet{background:rgba(167,139,250,.14);color:#d8ccff;box-shadow:inset 0 0 0 1px rgba(167,139,250,.45)}
.mm-dbody{flex:1;min-height:0;overflow-y:auto;margin:8px -4px 0;padding:0 4px;display:flex;flex-direction:column;gap:9px}
.mm-sec>h4{display:flex;align-items:center;gap:8px;margin:0 0 6px;font:800 11px/1 var(--nl-font);letter-spacing:.22em;color:var(--sc);text-transform:uppercase}
.mm-sec>h4::after{content:'';flex:1;height:1px;background:linear-gradient(90deg,color-mix(in srgb,var(--sc) 60%,transparent),transparent)}
.mm-sec{padding:0 2px}
.mm-desc{margin:0;font-size:13.5px;line-height:1.38;color:#d5e2f2}
.mm-line{display:flex;gap:7px;align-items:flex-start;font-size:13px;line-height:1.3;margin-bottom:4px}.mm-line .mm-art{width:30px;height:30px;flex:none;border-radius:50%;overflow:hidden;background:#111b33}
.mm-line b{color:var(--nl-gold);font-weight:700}
.mm-pow{display:flex;gap:8px;align-items:center;font:700 13px var(--nl-font)}.mm-pow .nl-bar{flex:1}
.mm-foes{display:flex;gap:6px;flex-wrap:wrap}.mm-foe{width:58px;text-align:center;font:600 10px/1.1 var(--nl-body);color:#c9d6e8}
.mm-foe .mm-art{width:52px;height:52px;margin:0 auto 2px;border-radius:8px;overflow:hidden;background:radial-gradient(circle at 50% 35%,#24304e,#0a1020);box-shadow:0 0 0 1px rgba(138,160,191,.4),0 4px 8px rgba(0,0,0,.45)}
.mm-foe.boss .mm-art{box-shadow:0 0 0 2px var(--nl-red),0 0 10px rgba(255,77,94,.5)}.mm-foe.elite .mm-art{box-shadow:0 0 0 2px var(--nl-violet)}
.mm-foe span{display:block;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.mm-foe i{font-style:normal;color:var(--nl-dim)}
.mm-rws{display:flex;gap:5px;flex-wrap:wrap}.mm-rw{display:flex;align-items:center;gap:4px;padding:3px 7px 3px 3px;background:rgba(255,255,255,.05);box-shadow:inset 0 0 0 1px rgba(255,255,255,.1);font:700 12px var(--nl-font)}
.mm-rw .mm-art{width:24px;height:24px;border-radius:4px;overflow:hidden}.mm-rw .cu{width:22px;height:22px;display:flex;align-items:center;justify-content:center}.mm-rw .cu .mm-art{width:20px;height:20px}
.mm-stars div{display:flex;gap:6px;align-items:center;font-size:13px;margin-bottom:2px}.mm-stars .s{color:#475569;font-size:15px}.mm-stars .s.on{color:var(--nl-gold);text-shadow:0 0 6px rgba(255,201,74,.6)}
.mm-opt{padding:6px 8px;margin-top:4px;background:rgba(167,139,250,.09);box-shadow:inset 0 0 0 1px rgba(167,139,250,.3);font-size:13px}.mm-opt.on{box-shadow:inset 0 0 0 2px var(--nl-gold)}.mm-opt b{display:block;font-family:var(--nl-font)}
.mm-reason{padding:7px 9px;background:rgba(255,77,94,.1);box-shadow:inset 0 0 0 1px rgba(255,77,94,.4);color:#ffc2c8;font-size:13px;display:flex;gap:7px;align-items:center}.mm-reason .mm-i{width:16px;height:16px;flex:none}
.mm-hiddenbox{padding:16px 10px;text-align:center;color:#d8ccff}.mm-hiddenbox .q{font:800 40px/1 var(--nl-font);letter-spacing:.1em;color:#c084fc;text-shadow:0 0 16px #a855f7}
.mm-dfoot{display:flex;gap:8px;align-items:center;margin:8px -12px -10px;padding:10px 12px;background:linear-gradient(180deg,rgba(6,10,22,0),rgba(6,10,22,.9) 30%);box-shadow:inset 0 1px 0 rgba(255,255,255,.06)}.mm-dfoot .nl-btn{flex:1}.mm-dfoot .nl-cost{flex:none}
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
/** boss crest (horns + spikes around a hole for the medallion), drawn behind boss nodes via ::before */
function crestSVG() {
  const cx = 56, cy = 61;
  let sp = '';
  for (let i = 0; i < 5; i++) {
    const a = (-150 + i * 30) * Math.PI / 180, l = i === 2 ? 60 : i % 2 ? 50 : 54, w = 0.15;
    const p = (ang, rr) => `${(cx + Math.cos(ang) * rr).toFixed(1)} ${(cy + Math.sin(ang) * rr).toFixed(1)}`;
    sp += `<path d="M${p(a - w, 37)} L${p(a, l)} L${p(a + w, 37)}Z" fill="url(#m)" stroke="#ffb347" stroke-width="1.2" stroke-linejoin="round"/>`;
  }
  const horn = 'M33 48 C22 40 12 24 10 4 C20 18 30 26 42 36 Z';
  const blade = 'M18 62 L1 54 L6 66 L1 78 L18 70 Z';
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 112 100"><defs><linearGradient id="m" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ff6b5e"/><stop offset=".45" stop-color="#a3172c"/><stop offset="1" stop-color="#3a0710"/></linearGradient></defs>`
    + `<g>${sp}<path d="${horn}" fill="url(#m)" stroke="#ffc46b" stroke-width="1.3" stroke-linejoin="round"/><path d="${horn}" transform="matrix(-1 0 0 1 112 0)" fill="url(#m)" stroke="#ffc46b" stroke-width="1.3" stroke-linejoin="round"/>`
    + `<path d="${blade}" fill="url(#m)" stroke="#ffb347" stroke-width="1"/><path d="${blade}" transform="matrix(-1 0 0 1 112 0)" fill="url(#m)" stroke="#ffb347" stroke-width="1"/></g></svg>`;
}
const css = () => { if (!cssDone) { cssDone = true; try { injectCSS(CSS + iconCSS() + `\n.mm-root{--mm-crest:url("${svgURL(crestSVG())}")}`); } catch (e) { /* ignore */ } } };

// ------------------------------------------------------------------ chapter backdrops (procedural SVG, parallax layers)
// Every chapter gets an illustrated side-view scene for its arena theme: a static sky (gradient, glow, celestial body, stars/nebula/
// aurora) + three horizontally tiling silhouette layers (far/mid/near, 1200×600 tiles, periodic so they repeat seamlessly) + a tiny
// particle tile. All are SVG data URLs used as CSS backgrounds (one DOM node per layer however detailed), cached per theme+seed.
const ARENA_THEME = { sehir: 'city', metropol: 'city', ussu: 'tech', lab: 'tech', gemi: 'tech', buzul: 'ice', volkan: 'lava', uzay: 'space',
  gezegen: 'space', kozmos: 'space', orman: 'forest', kristalg: 'crystal', zaman: 'time', hiclik: 'void', karadelik: 'void', kule: 'temple',
  tapinak: 'temple', arena: 'battle', savas: 'battle', harabe: 'ruins', kapi: 'portal' };
//          sky stops (top → horizon)                      horizon   body       far        mid        near       accent     lights     fx
const THEMES = {
  city:    { sky: ['#060b26', '#16245e', '#4c3477', '#f08a64'], hz: '#ffb27a', body: 'moon', far: '#2c3a70', mid: '#161f44', near: '#060a17', acc: '#38e1ff', lit: '#ffd88a', fx: 'dust', fxc: '#cfeeff' },
  tech:    { sky: ['#030a17', '#0a2240', '#11456a', '#35cff5'], hz: '#56e6ff', body: 'planet', far: '#14345a', mid: '#0b1c36', near: '#040913', acc: '#38e1ff', lit: '#8ff5ff', fx: 'spark', fxc: '#8ff5ff' },
  ice:     { sky: ['#03101f', '#0b2c4d', '#2a6f95', '#c4f0ff'], hz: '#e2f8ff', body: 'aurora', far: '#86b8d8', mid: '#3d7398', near: '#0c2238', acc: '#c4f6ff', lit: '#eefcff', fx: 'snow', fxc: '#ffffff' },
  lava:    { sky: ['#0b0303', '#2b0707', '#6e1608', '#ff6a1f'], hz: '#ff7a2b', body: 'smoke', far: '#3d100b', mid: '#1d0806', near: '#080202', acc: '#ff6a1f', lit: '#ffb347', fx: 'ember', fxc: '#ffae4a' },
  space:   { sky: ['#02020a', '#0c0a2e', '#2a1259', '#7a3fb0'], hz: '#b98aff', body: 'ringed', far: '#2c2357', mid: '#171335', near: '#07061a', acc: '#a78bfa', lit: '#e6dbff', fx: 'star', fxc: '#eee8ff' },
  forest:  { sky: ['#020c0a', '#06271f', '#0f4a3a', '#86e6b6'], hz: '#a6f8cf', body: 'moon', far: '#15503f', mid: '#0a2d25', near: '#03110d', acc: '#5cf2b0', lit: '#d2ffe0', fx: 'firefly', fxc: '#dcff8a' },
  crystal: { sky: ['#04061a', '#141a4d', '#352f7d', '#d78cff'], hz: '#eab0ff', body: 'moon', far: '#322e70', mid: '#1b1946', near: '#08071c', acc: '#f0a8ff', lit: '#ffd8ff', fx: 'firefly', fxc: '#f5ccff' },
  time:    { sky: ['#160b03', '#432509', '#9c5c15', '#ffd47c'], hz: '#ffe6a6', body: 'sun', far: '#704216', mid: '#3c220a', near: '#140a03', acc: '#ffc94a', lit: '#fff1c4', fx: 'dust', fxc: '#ffe6a6' },
  void:    { sky: ['#010005', '#0d0420', '#2a0a45', '#8a2be2'], hz: '#c58aff', body: 'hole', far: '#221038', mid: '#130820', near: '#05020b', acc: '#c084fc', lit: '#f2dcff', fx: 'spark', fxc: '#dcbaff' },
  temple:  { sky: ['#06080a', '#18261e', '#4c5c2c', '#f0c86a'], hz: '#ffdb8e', body: 'sun', far: '#3c4c2c', mid: '#1f2b18', near: '#0a0f08', acc: '#ffc94a', lit: '#fff1ba', fx: 'dust', fxc: '#fff3c8' },
  battle:  { sky: ['#0b0606', '#2b1410', '#6e2e18', '#ff9a4a'], hz: '#ffb56c', body: 'sun', far: '#40241b', mid: '#22130d', near: '#0a0504', acc: '#ff6a3d', lit: '#ffd08a', fx: 'ember', fxc: '#ffb56c' },
  ruins:   { sky: ['#06070a', '#1d2128', '#473d3b', '#c8825a'], hz: '#e2a272', body: 'moon', far: '#35363d', mid: '#1c1d23', near: '#08080b', acc: '#ff8a4a', lit: '#ffc68c', fx: 'ash', fxc: '#cdc7bf' },
  portal:  { sky: ['#02040c', '#081a33', '#142f5a', '#3ef0ff'], hz: '#84f6ff', body: 'nebula', far: '#172a4f', mid: '#0c172e', near: '#040810', acc: '#3ef0ff', lit: '#c8fbff', fx: 'spark', fxc: '#a4faff' },
};
const BW = 1200, BH = 600, XMLNS = 'xmlns="http://www.w3.org/2000/svg"';
const f1 = (n) => Math.round(n * 10) / 10;
const svgURL = (svg) => 'data:image/svg+xml;utf8,' + encodeURIComponent(svg);
function mix(a, b, t) {
  const pa = parseInt(a.slice(1), 16), pb = parseInt(b.slice(1), 16);
  const c = (s) => Math.round(((pa >> s) & 255) * (1 - t) + ((pb >> s) & 255) * t);
  return '#' + ((1 << 24) | (c(16) << 16) | (c(8) << 8) | c(0)).toString(16).slice(1);
}
const vgrad = (id, stops) => `<linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1">${stops.map(([o, c, a = 1]) => `<stop offset="${o}" stop-color="${c}" stop-opacity="${a}"/>`).join('')}</linearGradient>`;
const rgrad = (id, c, a0 = 1, a1 = 0, mid = '') => `<radialGradient id="${id}"><stop offset="0" stop-color="${c}" stop-opacity="${a0}"/>${mid}<stop offset="1" stop-color="${c}" stop-opacity="${a1}"/></radialGradient>`;
/** draw fn(x) and its wrap-around copy so a tile repeats seamlessly (fn must not call rng) */
function wrapX(x, w, fn) { let s = fn(x); if (x + w > BW) s += fn(x - BW); if (x - w < 0) s += fn(x + BW); return s; }
/** periodic ridge line: sum of integer-period sines (sharp → peaked |sin| terms) → {d (closed fill), line (top edge only)} */
function ridge(r, base, amp, o = {}) {
  const k1 = o.k1 || 7, step = o.step || 24, hs = [];
  for (let k = o.k0 || 1; k <= k1; k++) hs.push([k, amp * (0.35 + r() * 0.9) / Math.pow(k, o.sharp ? 0.65 : 1.05), r() * 6.2832]);
  const pts = [];
  for (let x = 0; x <= BW; x += step) {
    let y = base;
    for (const [k, a, ph] of hs) { const s = Math.sin(6.2832 * k * x / BW + ph); y -= a * (o.sharp ? 1 - 2 * Math.abs(s) : s); }
    pts.push(`${x} ${f1(y)}`);
  }
  return { d: `M0 ${BH} L${pts.join(' L')} L${BW} ${BH}Z`, line: `M${pts.join(' L')}` };
}
const rim = (line, c, a = 0.45, w = 2) => `<path d="${line}" fill="none" stroke="${c}" stroke-opacity="${a}" stroke-width="${w}" stroke-linejoin="round"/>`;
/** buildings: {minW,maxW,minH,maxH,fill,win (pattern id),winA,ant (light colour),broken,strip (colour)} */
function skyline(r, base, o) {
  let s = '', x = -r() * 30;
  while (x < BW) {
    const w = o.minW + r() * (o.maxW - o.minW), hh = o.minH + r() * (o.maxH - o.minH), y = base - hh;
    const step = r() < 0.35 ? [w * (0.2 + r() * 0.3), hh * (0.08 + r() * 0.12)] : null;
    const ant = o.ant && r() < 0.4 ? 10 + r() * 30 : 0, wa = (o.winA || 0.7) * (0.35 + r() * 0.65);
    const j = [r(), r(), r(), r()], tilt = o.broken ? (r() - 0.5) * 0.12 : 0, gx = x;
    s += wrapX(gx, w, (X) => {
      let q;
      if (o.broken) q = `<path d="M${f1(X)} ${base} L${f1(X + tilt * hh)} ${f1(y + j[0] * 30)} L${f1(X + w * 0.3)} ${f1(y + j[1] * 12)} L${f1(X + w * 0.5)} ${f1(y + 20 + j[2] * 40)} L${f1(X + w * 0.78)} ${f1(y + j[3] * 22)} L${f1(X + w + tilt * hh)} ${f1(y + 14)} L${f1(X + w)} ${base}Z" fill="${o.fill}"/>`;
      else q = `<rect x="${f1(X)}" y="${f1(y)}" width="${f1(w + 0.6)}" height="${f1(hh + 2)}" fill="${o.fill}"/>`;
      if (step) q += `<rect x="${f1(X + (w - step[0]) / 2)}" y="${f1(y - step[1])}" width="${f1(step[0])}" height="${f1(step[1] + 1)}" fill="${o.fill}"/>`;
      if (o.win) q += `<rect x="${f1(X + 3)}" y="${f1(y + 8)}" width="${f1(Math.max(0, w - 6))}" height="${f1(Math.max(0, hh - 14))}" fill="url(#${o.win})" opacity="${wa.toFixed(2)}"/>`;
      if (o.strip) q += `<rect x="${f1(X + w * 0.45)}" y="${f1(y + 6)}" width="2.5" height="${f1(hh * 0.8)}" fill="${o.strip}" opacity=".75"/>`;
      if (ant) { const tx = X + w / 2, ty = y - (step ? step[1] : 0); q += `<path d="M${f1(tx)} ${f1(ty)} V${f1(ty - ant)}" stroke="${o.fill}" stroke-width="2"/><circle cx="${f1(tx)}" cy="${f1(ty - ant)}" r="2.6" fill="${o.ant}"/>`; }
      return q;
    });
    x += w + (o.gap || 0) * r();
  }
  return s;
}
function trees(r, base, n, minH, maxH, fill, kind) {
  let s = '';
  for (let i = 0; i < n; i++) {
    const x = (i + r() * 0.8) * BW / n, hh = minH + r() * (maxH - minH), w = hh * (kind === 'pine' ? 0.42 : 0.7), yb = base + r() * 14;
    s += wrapX(x, w, (X) => kind === 'pine'
      ? `<path d="M${f1(X - w / 2)} ${f1(yb)} L${f1(X)} ${f1(yb - hh)} L${f1(X + w / 2)} ${f1(yb)}Z M${f1(X - w * 0.38)} ${f1(yb - hh * 0.3)} L${f1(X)} ${f1(yb - hh * 1.08)} L${f1(X + w * 0.38)} ${f1(yb - hh * 0.3)}Z" fill="${fill}"/>`
      : `<rect x="${f1(X - 3)}" y="${f1(yb - hh * 0.5)}" width="6" height="${f1(hh * 0.5)}" fill="${fill}"/><circle cx="${f1(X)}" cy="${f1(yb - hh * 0.62)}" r="${f1(w * 0.38)}" fill="${fill}"/><circle cx="${f1(X - w * 0.22)}" cy="${f1(yb - hh * 0.45)}" r="${f1(w * 0.28)}" fill="${fill}"/><circle cx="${f1(X + w * 0.24)}" cy="${f1(yb - hh * 0.48)}" r="${f1(w * 0.3)}" fill="${fill}"/>`);
  }
  return s;
}
function crystals(r, base, n, minH, maxH, gid, edge) {
  let s = '';
  for (let i = 0; i < n; i++) {
    const x = (i + r()) * BW / n, hh = minH + r() * (maxH - minH), w = hh * (0.22 + r() * 0.16), t = (r() - 0.5) * hh * 0.35;
    s += wrapX(x, w + Math.abs(t), (X) => `<path d="M${f1(X - w / 2)} ${base} L${f1(X - w * 0.45 + t * 0.7)} ${f1(base - hh * 0.72)} L${f1(X + t)} ${f1(base - hh)} L${f1(X + w * 0.45 + t * 0.7)} ${f1(base - hh * 0.72)} L${f1(X + w / 2)} ${base}Z" fill="url(#${gid})"/><path d="M${f1(X)} ${base} L${f1(X + t)} ${f1(base - hh)}" stroke="${edge}" stroke-opacity=".55" stroke-width="1.5"/>`);
  }
  return s;
}
function columns(r, base, n, minH, maxH, fill, broken) {
  let s = '';
  for (let i = 0; i < n; i++) {
    const x = (i + 0.2 + r() * 0.6) * BW / n, hh = minH + r() * (maxH - minH), w = 16 + r() * 14, br = broken && r() < 0.5;
    s += wrapX(x, w + 10, (X) => `<rect x="${f1(X - w / 2)}" y="${f1(base - hh)}" width="${f1(w)}" height="${f1(hh)}" fill="${fill}"/><rect x="${f1(X - w / 2 - 5)}" y="${f1(base - 10)}" width="${f1(w + 10)}" height="10" fill="${fill}"/>`
      + (br ? `<path d="M${f1(X - w / 2)} ${f1(base - hh)} l${f1(w * 0.4)} -12 l${f1(w * 0.3)} 8 l${f1(w * 0.3)} -6 v10z" fill="${fill}"/>` : `<rect x="${f1(X - w / 2 - 6)}" y="${f1(base - hh - 10)}" width="${f1(w + 12)}" height="11" fill="${fill}"/>`));
  }
  return s;
}
function gears(r, n, ymin, ymax, c, a = 0.6) {
  let s = '';
  for (let i = 0; i < n; i++) {
    const x = (i + r()) * BW / n, y = ymin + r() * (ymax - ymin), R = 30 + r() * 60, t = R * 0.22;
    s += wrapX(x, R + t, (X) => `<g opacity="${a}"><circle cx="${f1(X)}" cy="${f1(y)}" r="${f1(R)}" fill="none" stroke="${c}" stroke-width="${f1(t)}" stroke-dasharray="${f1(t * 0.9)} ${f1(t * 0.7)}"/><circle cx="${f1(X)}" cy="${f1(y)}" r="${f1(R * 0.78)}" fill="none" stroke="${c}" stroke-width="${f1(t * 0.55)}"/><circle cx="${f1(X)}" cy="${f1(y)}" r="${f1(R * 0.2)}" fill="${c}"/><path d="M${f1(X - R * 0.75)} ${f1(y)} H${f1(X + R * 0.75)} M${f1(X)} ${f1(y - R * 0.75)} V${f1(y + R * 0.75)}" stroke="${c}" stroke-width="${f1(t * 0.4)}"/></g>`);
  }
  return s;
}
function isles(r, n, ymin, ymax, minW, maxW, fill, top) {
  let s = '';
  for (let i = 0; i < n; i++) {
    const x = (i + r()) * BW / n, y = ymin + r() * (ymax - ymin), w = minW + r() * (maxW - minW), hh = w * (0.4 + r() * 0.3);
    const bot = [0.85, 0.62, 0.4, 0.2, 0.02, -0.18, -0.38, -0.6, -0.85].map((u, k) => [u * w / 2 * (0.8 + r() * 0.2), hh * Math.pow(Math.cos(u * 1.45), 1.5) * (0.55 + r() * 0.45) * (k % 2 ? 1 : 0.78)]);
    s += wrapX(x, w / 2, (X) => `<path d="M${f1(X - w / 2)} ${f1(y)} Q${f1(X)} ${f1(y - w * 0.1)} ${f1(X + w / 2)} ${f1(y)}${bot.map(([u, v]) => ` L${f1(X + u)} ${f1(y + v)}`).join('')}Z" fill="${fill}"/>`
      + (top ? `<path d="M${f1(X - w / 2)} ${f1(y)} Q${f1(X)} ${f1(y - w * 0.1)} ${f1(X + w / 2)} ${f1(y)}" fill="none" stroke="${top}" stroke-opacity=".7" stroke-width="2.5"/><path d="M${f1(X - w * 0.3)} ${f1(y + 3)} L${f1(X - w * 0.05)} ${f1(y + hh * 0.5)}" stroke="${top}" stroke-opacity=".2" stroke-width="2"/>` : ''));
  }
  return s;
}
function spires(r, base, n, minH, maxH, fill, edge) {
  let s = '';
  for (let i = 0; i < n; i++) {
    const x = (i + r()) * BW / n, hh = minH + r() * (maxH - minH), w = hh * (0.18 + r() * 0.2), t = (r() - 0.5) * w;
    s += wrapX(x, w, (X) => `<path d="M${f1(X - w / 2)} ${base + 4} Q${f1(X - w * 0.2 + t)} ${f1(base - hh * 0.5)} ${f1(X + t)} ${f1(base - hh)} Q${f1(X + w * 0.25 + t)} ${f1(base - hh * 0.45)} ${f1(X + w / 2)} ${base + 4}Z" fill="${fill}"/>`
      + (edge ? `<path d="M${f1(X + t)} ${f1(base - hh)} Q${f1(X + w * 0.25 + t)} ${f1(base - hh * 0.45)} ${f1(X + w / 2)} ${base}" fill="none" stroke="${edge}" stroke-opacity=".45" stroke-width="1.6"/>` : ''));
  }
  return s;
}
function flags(r, base, n, minH, maxH, pole, cloth) {
  let s = '';
  for (let i = 0; i < n; i++) {
    const x = (i + r()) * BW / n, hh = minH + r() * (maxH - minH), fw = 18 + r() * 18;
    s += wrapX(x, fw, (X) => `<path d="M${f1(X)} ${base} V${f1(base - hh)}" stroke="${pole}" stroke-width="3"/><path d="M${f1(X)} ${f1(base - hh)} q${f1(fw * 0.5)} 5 ${f1(fw)} 1 l-6 ${f1(fw * 0.45)} l6 ${f1(fw * 0.45)} q${f1(-fw * 0.5)} -4 ${f1(-fw)} -1z" fill="${cloth}" opacity=".85"/>`);
  }
  return s;
}
/** [far, mid, near] layers of a theme → each {defs, body} in 1200×600 tile coordinates. p = unique id prefix. */
function themeLayers(T, r, p) {
  const fz = mix(T.far, T.hz, 0.35), mz = mix(T.mid, T.hz, 0.12);
  const D = [vgrad(p + 'f', [[0, fz], [1, T.far]]), vgrad(p + 'm', [[0, mz], [1, T.mid]]), vgrad(p + 'n', [[0, mix(T.near, T.acc, 0.06)], [1, T.near]])];
  const F = `url(#${p}f)`, M = `url(#${p}m)`, N = `url(#${p}n)`;
  const L = [{ defs: D[0], body: '' }, { defs: D[1], body: '' }, { defs: D[2], body: '' }];
  const winD = (id, c, a) => `<pattern id="${id}" width="16" height="20" patternUnits="userSpaceOnUse"><rect x="4" y="5" width="6" height="8" fill="${c}" opacity="${a}"/></pattern>`;
  const fog = (id, c, y0, a = 0.55) => `<rect x="0" y="${y0}" width="${BW}" height="${BH - y0}" fill="url(#${id})"/>` + '';
  const fogDef = (id, c, a = 0.55) => vgrad(id, [[0, c, 0], [1, c, a]]);
  const g = { r1: ridge(r, 420, 90, { sharp: 1, k1: 9 }), r2: ridge(r, 470, 60, { k1: 6 }), r3: ridge(r, 560, 26, { k1: 9, step: 20 }) };
  switch (T.fam) {
    case 'city': case 'tech': {
      const tech = T.fam === 'tech';
      L[0].defs += winD(p + 'w0', T.lit, 0.5);
      L[0].body = (tech ? `<path d="${ridge(r, 440, 30, { k1: 4 }).d}" fill="${F}"/>` + isles(r, 3, 250, 320, 120, 200, F, T.acc) : '')
        + skyline(r, 470, { minW: 26, maxW: 70, minH: 120, maxH: tech ? 220 : 330, fill: F, win: p + 'w0', winA: 0.45, ant: T.acc, strip: tech ? T.acc : '' })
        + `<rect y="468" width="${BW}" height="${BH - 468}" fill="${T.far}"/>`;
      L[1].defs += winD(p + 'w1', T.lit, 0.9) + fogDef(p + 'g1', T.mid, 0.9);
      L[1].body = skyline(r, 540, { minW: 60, maxW: 140, minH: 70, maxH: 230, fill: M, win: p + 'w1', winA: 0.85, ant: T.acc, gap: 20, strip: tech ? T.acc : '' })
        + `<rect y="538" width="${BW}" height="${BH - 538}" fill="${T.mid}"/>` + fog(p + 'g1', T.mid, 470);
      const roofs = ridge(r, 570, 14, { k1: 12, step: 40, sharp: 1 });
      L[2].body = skyline(r, BH, { minW: 120, maxW: 260, minH: 20, maxH: 70, fill: N, ant: T.acc }) + `<path d="${roofs.d}" fill="${T.near}"/>` + rim(roofs.line, T.acc, 0.35);
      break;
    }
    case 'ice': {
      L[0].defs += vgrad(p + 'sn', [[0, '#ffffff', 0.95], [0.35, T.far, 0.0]]);
      L[0].body = `<path d="${g.r1.d}" fill="${F}"/><path d="${g.r1.d}" fill="url(#${p}sn)"/>` + rim(g.r1.line, '#ffffff', 0.55, 1.5);
      const r2 = ridge(r, 500, 70, { sharp: 1, k1: 8, step: 30 });
      L[1].defs += fogDef(p + 'g1', '#dff6ff', 0.25);
      L[1].body = `<path d="${r2.d}" fill="${M}"/>` + spires(r, 520, 9, 90, 200, M, '#e8fbff') + rim(r2.line, '#e8fbff', 0.5) + fog(p + 'g1', '#dff6ff', 430);
      L[2].body = `<path d="${g.r3.d}" fill="${N}"/>` + spires(r, 590, 6, 40, 110, N, T.acc) + rim(g.r3.line, '#e8fbff', 0.6, 2.5);
      break;
    }
    case 'lava': {
      L[0].defs += rgrad(p + 'cr', T.acc, 0.9, 0);
      let v = '';
      for (let i = 0; i < 2; i++) { const x = 250 + i * 600 + r() * 120, w = 380 + r() * 160, hh = 200 + r() * 70;
        v += wrapX(x, w / 2, (X) => `<path d="M${f1(X - w / 2)} 470 L${f1(X - w * 0.1)} ${f1(470 - hh)} L${f1(X + w * 0.1)} ${f1(470 - hh)} L${f1(X + w / 2)} 470Z" fill="${F}"/><ellipse cx="${f1(X)}" cy="${f1(470 - hh)}" rx="${f1(w * 0.2)}" ry="26" fill="url(#${p}cr)"/><path d="M${f1(X - 10)} ${f1(474 - hh)} q-20 ${f1(hh * 0.4)} -46 ${f1(hh * 0.75)} M${f1(X + 14)} ${f1(474 - hh)} q14 ${f1(hh * 0.5)} 40 ${f1(hh * 0.9)}" stroke="${T.acc}" stroke-width="4" fill="none" opacity=".75"/>`); }
      L[0].body = `<path d="${g.r2.d}" fill="${F}"/>` + v;
      const r2 = ridge(r, 510, 70, { sharp: 1, k1: 9, step: 30 });
      let cracks = ''; for (let i = 0; i < 7; i++) { const x = r() * BW, y = 530 + r() * 50; let d = `M${f1(x)} ${f1(y)}`, cx = x, cy = y; const q = []; for (let k = 0; k < 4; k++) { cx += 20 + r() * 30; cy += (r() - 0.5) * 24; q.push([cx, cy]); }
        cracks += wrapX(x, 140, (X) => `<path d="M${f1(X)} ${f1(y)}${q.map(([a, b]) => ` L${f1(a - x + X)} ${f1(b)}`).join('')}" stroke="${T.acc}" stroke-width="2.5" fill="none" opacity=".8"/>`); d = ''; }
      L[1].body = `<path d="${r2.d}" fill="${M}"/>` + rim(r2.line, T.acc, 0.5) + cracks;
      L[2].defs += rgrad(p + 'lp', T.acc, 0.75, 0);
      let pools = ''; for (let i = 0; i < 3; i++) { const x = (i + r()) * BW / 3; pools += wrapX(x, 160, (X) => `<ellipse cx="${f1(X)}" cy="590" rx="160" ry="34" fill="url(#${p}lp)"/>`); }
      L[2].body = pools + `<path d="${g.r3.d}" fill="${N}"/>` + rim(g.r3.line, T.acc, 0.65, 2.5);
      break;
    }
    case 'space': case 'void': {
      const vd = T.fam === 'void';
      L[0].body = (vd ? spires(r, 470, 10, 40, 140, F, T.acc) : `<path d="${ridge(r, 470, 30, { k1: 5 }).d}" fill="${F}"/>`) + isles(r, 6, 120, 330, 30, 90, F, T.acc);
      L[1].defs += rgrad(p + 'cg', T.acc, 0.7, 0);
      L[1].body = isles(r, 4, 260, 420, 110, 210, M, T.acc) + `<path d="${g.r2.d}" fill="${M}" transform="translate(0 60)"/>` + crystals(r, 540, 5, 40, 90, p + 'cx', T.lit);
      L[1].defs += vgrad(p + 'cx', [[0, T.acc, 0.9], [1, T.mid, 0.9]]);
      L[2].body = `<path d="${g.r3.d}" fill="${N}"/>` + (vd ? spires(r, 596, 7, 50, 150, N, T.acc) : '') + rim(g.r3.line, T.acc, 0.5);
      break;
    }
    case 'forest': case 'crystal': {
      const cr = T.fam === 'crystal';
      L[0].body = `<path d="${g.r2.d}" fill="${F}" transform="translate(0 -20)"/>` + trees(r, 450, 28, 40, 90, F, cr ? 'round' : 'pine') + (cr ? crystals(r, 460, 6, 60, 140, p + 'c0', T.lit) : '');
      L[0].defs += vgrad(p + 'c0', [[0, mix(T.acc, T.far, 0.3), 0.8], [1, T.far, 0.9]]);
      L[1].defs += vgrad(p + 'c1', [[0, T.acc, 0.95], [0.7, mix(T.acc, T.mid, 0.6), 0.9], [1, T.mid]]) + fogDef(p + 'g1', T.hz, 0.18);
      L[1].body = trees(r, 545, 11, 140, 260, M, 'pine') + `<rect y="540" width="${BW}" height="60" fill="${T.mid}"/>` + (cr ? crystals(r, 550, 5, 90, 200, p + 'c1', '#ffffff') : crystals(r, 550, 3, 40, 80, p + 'c1', '#ffffff')) + fog(p + 'g1', T.hz, 420);
      const gr = ridge(r, 575, 18, { k1: 24, step: 12, sharp: 1 });
      L[2].body = `<path d="${gr.d}" fill="${N}"/>` + trees(r, 600, 4, 90, 160, N, 'round') + rim(gr.line, T.acc, 0.3, 1.5);
      break;
    }
    case 'time': case 'temple': {
      const tm = T.fam === 'time';
      let mon = '';
      if (tm) { for (let i = 0; i < 2; i++) { const x = 200 + i * 600 + r() * 200, hh = 180 + r() * 80;
        mon += wrapX(x, 40, (X) => `<path d="M${f1(X - 26)} 470 L${f1(X - 12)} ${f1(470 - hh)} L${f1(X)} ${f1(462 - hh)} L${f1(X + 12)} ${f1(470 - hh)} L${f1(X + 26)} 470Z" fill="${F}"/>`); }
        mon += wrapX(900, 70, (X) => `<rect x="${X - 34}" y="200" width="68" height="270" fill="${F}"/><circle cx="${X}" cy="250" r="26" fill="none" stroke="${T.lit}" stroke-opacity=".7" stroke-width="4"/><path d="M${X} 250 v-16 M${X} 250 h12" stroke="${T.lit}" stroke-opacity=".8" stroke-width="3"/><path d="M${X - 42} 200 L${X} 160 L${X + 42} 200Z" fill="${F}"/>`);
      } else { const x = 300 + r() * 500; mon += wrapX(x, 190, (X) => [0, 1, 2, 3, 4].map(k => `<rect x="${f1(X - 180 + k * 30)}" y="${f1(470 - (k + 1) * 42)}" width="${f1(360 - k * 60)}" height="${f1(43)}" fill="${F}"/>`).join('') + `<rect x="${f1(X - 22)}" y="220" width="44" height="40" fill="${F}"/>`); }
      L[0].body = `<path d="${(tm ? ridge(r, 460, 40, { k1: 4 }) : g.r1).d}" fill="${F}"/>` + mon;
      L[1].defs += fogDef(p + 'g1', T.hz, 0.22);
      L[1].body = (tm ? gears(r, 3, 360, 470, T.lit, 0.35) : trees(r, 540, 7, 120, 220, M, 'round')) + columns(r, 545, 9, 150, 260, M, true) + `<rect y="540" width="${BW}" height="60" fill="${T.mid}"/>` + fog(p + 'g1', T.hz, 420);
      const dn = tm ? ridge(r, 565, 22, { k1: 4, step: 30 }) : ridge(r, 570, 16, { k1: 10, step: 20 });
      L[2].body = `<path d="${dn.d}" fill="${N}"/>` + (tm ? '' : columns(r, 600, 3, 60, 120, N, true)) + rim(dn.line, T.lit, 0.35);
      break;
    }
    case 'battle': case 'ruins': {
      const bt = T.fam === 'battle';
      if (bt) {
        L[0].defs += `<pattern id="${p}ar" width="40" height="60" patternUnits="userSpaceOnUse"><path d="M8 60 V26 a12 12 0 0 1 24 0 V60z" fill="${mix(T.far, '#000000', 0.45)}"/></pattern>`;
        L[0].body = `<rect y="300" width="${BW}" height="170" fill="${F}"/><rect y="320" width="${BW}" height="60" fill="url(#${p}ar)"/><rect y="390" width="${BW}" height="60" fill="url(#${p}ar)"/><rect y="290" width="${BW}" height="12" fill="${T.far}"/>` + flags(r, 292, 10, 40, 60, T.far, T.acc);
      } else L[0].body = skyline(r, 470, { minW: 40, maxW: 90, minH: 120, maxH: 300, fill: F, broken: true }) + `<rect y="466" width="${BW}" height="${BH - 466}" fill="${T.far}"/>`;
      L[1].defs += fogDef(p + 'g1', T.hz, 0.2);
      L[1].body = skyline(r, 545, { minW: 70, maxW: 150, minH: 60, maxH: bt ? 140 : 220, fill: M, broken: true, gap: 40 }) + (bt ? flags(r, 545, 6, 120, 200, T.mid, T.acc) : '')
        + `<rect y="540" width="${BW}" height="60" fill="${T.mid}"/>` + fog(p + 'g1', T.hz, 420);
      const db = ridge(r, 572, 20, { k1: 14, step: 16, sharp: 1 });
      let sp = ''; if (bt) for (let i = 0; i < 9; i++) { const x = r() * BW, a = (r() - 0.5) * 0.8, hh = 60 + r() * 60; sp += wrapX(x, 40, (X) => `<path d="M${f1(X)} 600 l${f1(Math.sin(a) * hh)} ${f1(-Math.cos(a) * hh)}" stroke="${T.near}" stroke-width="4"/>`); }
      L[2].body = sp + `<path d="${db.d}" fill="${N}"/>` + rim(db.line, T.acc, 0.35);
      break;
    }
    default: { // portal
      L[0].defs += vgrad(p + 'pr', [[0, T.lit, 0.95], [1, T.acc, 0.4]]) + rgrad(p + 'pg', T.acc, 0.45, 0);
      const x = 300 + r() * 600;
      L[0].body = `<path d="${g.r2.d}" fill="${F}"/>` + wrapX(x, 150, (X) => `<ellipse cx="${f1(X)}" cy="300" rx="150" ry="170" fill="url(#${p}pg)"/><ellipse cx="${f1(X)}" cy="300" rx="110" ry="135" fill="none" stroke="url(#${p}pr)" stroke-width="14"/><ellipse cx="${f1(X)}" cy="300" rx="92" ry="115" fill="none" stroke="${T.lit}" stroke-opacity=".35" stroke-width="3" stroke-dasharray="6 10"/>`);
      L[1].body = spires(r, 545, 8, 120, 260, M, T.acc) + `<rect y="540" width="${BW}" height="60" fill="${T.mid}"/>` + isles(r, 3, 200, 330, 60, 120, M, T.acc);
      L[2].body = `<path d="${g.r3.d}" fill="${N}"/>` + spires(r, 600, 5, 40, 90, N, T.acc) + rim(g.r3.line, T.acc, 0.5);
    }
  }
  return L;
}
/** static sky (1600×900, drawn with slice/cover) */
function skyBody(T, r, p, W = 1600, H = 900) {
  let d = vgrad(p + 's', [[0, T.sky[0]], [0.45, T.sky[1]], [0.78, T.sky[2]], [1, T.sky[3]]]) + rgrad(p + 'h', T.hz, 0.6, 0) + rgrad(p + 'b', T.lit, 0.55, 0);
  let s = `<rect width="${W}" height="${H}" fill="url(#${p}s)"/><ellipse cx="${W / 2}" cy="${H * 0.86}" rx="${W * 0.75}" ry="${H * 0.33}" fill="url(#${p}h)"/>`;
  const ns = /space|void|portal|ice|crystal/.test(T.fam) ? 110 : T.fam === 'city' || T.fam === 'forest' ? 50 : 18;
  for (let i = 0; i < ns; i++) s += `<circle cx="${f1(r() * W)}" cy="${f1(Math.pow(r(), 1.6) * H * 0.62)}" r="${(0.6 + r() * 1.7).toFixed(1)}" fill="#fff" opacity="${(0.25 + r() * 0.7).toFixed(2)}"/>`;
  const bx = W * (0.62 + r() * 0.2), by = H * (0.18 + r() * 0.12);
  if (/space|void|portal|crystal/.test(T.fam)) { // nebula
    for (let i = 0; i < 5; i++) { d += rgrad(`${p}n${i}`, i % 2 ? T.acc : T.hz, 0.32, 0); s += `<ellipse cx="${f1(r() * W)}" cy="${f1(H * (0.1 + r() * 0.5))}" rx="${f1(200 + r() * 320)}" ry="${f1(80 + r() * 140)}" fill="url(#${p}n${i})" transform="rotate(${f1((r() - 0.5) * 40)} ${W / 2} ${H / 2})"/>`; }
  }
  switch (T.body) {
    case 'moon': s += `<circle cx="${f1(bx)}" cy="${f1(by)}" r="190" fill="url(#${p}b)"/><circle cx="${f1(bx)}" cy="${f1(by)}" r="56" fill="${mix(T.lit, '#ffffff', 0.5)}"/><circle cx="${f1(bx + 16)}" cy="${f1(by - 10)}" r="12" fill="${T.lit}" opacity=".5"/><circle cx="${f1(bx - 18)}" cy="${f1(by + 14)}" r="8" fill="${T.lit}" opacity=".45"/>`; break;
    case 'sun': s += `<circle cx="${f1(bx)}" cy="${f1(H * 0.6)}" r="330" fill="url(#${p}b)"/><circle cx="${f1(bx)}" cy="${f1(H * 0.6)}" r="92" fill="${mix(T.lit, '#ffffff', 0.4)}" opacity=".92"/>`; break;
    case 'planet': case 'ringed': d += vgrad(p + 'pl', [[0, mix(T.acc, '#ffffff', 0.3)], [1, mix(T.far, '#000000', 0.3)]]);
      s += `<circle cx="${f1(bx)}" cy="${f1(by + 40)}" r="230" fill="url(#${p}b)" opacity=".7"/><circle cx="${f1(bx)}" cy="${f1(by + 40)}" r="105" fill="url(#${p}pl)"/><circle cx="${f1(bx + 26)}" cy="${f1(by + 56)}" r="105" fill="#000" opacity=".35"/>`
        + (T.body === 'ringed' ? `<ellipse cx="${f1(bx)}" cy="${f1(by + 40)}" rx="190" ry="34" fill="none" stroke="${T.lit}" stroke-opacity=".55" stroke-width="7" transform="rotate(-14 ${f1(bx)} ${f1(by + 40)})"/>` : '') + `<circle cx="${f1(W * 0.16)}" cy="${f1(H * 0.2)}" r="26" fill="${T.hz}" opacity=".55"/>`; break;
    case 'hole': d += rgrad(p + 'ad', T.acc, 0, 0, `<stop offset=".55" stop-color="${T.lit}" stop-opacity=".9"/><stop offset=".7" stop-color="${T.acc}" stop-opacity=".6"/>`);
      s += `<circle cx="${f1(bx)}" cy="${f1(by + 30)}" r="300" fill="url(#${p}h)" opacity=".6"/><ellipse cx="${f1(bx)}" cy="${f1(by + 30)}" rx="260" ry="60" fill="url(#${p}ad)" transform="rotate(-10 ${f1(bx)} ${f1(by + 30)})"/><circle cx="${f1(bx)}" cy="${f1(by + 30)}" r="70" fill="#000"/><circle cx="${f1(bx)}" cy="${f1(by + 30)}" r="74" fill="none" stroke="${T.lit}" stroke-opacity=".7" stroke-width="3"/>`; break;
    case 'aurora': for (let i = 0; i < 3; i++) { d += vgrad(`${p}a${i}`, [[0, i === 1 ? '#a78bfa' : '#5cf2b0', 0], [0.5, i === 1 ? '#a78bfa' : '#5cf2b0', 0.45], [1, '#5cf2b0', 0]]); const y = 120 + i * 70 + r() * 40;
      s += `<path d="M-50 ${f1(y)} C${f1(W * 0.25)} ${f1(y - 90)} ${f1(W * 0.5)} ${f1(y + 90)} ${f1(W + 50)} ${f1(y - 30)} L${f1(W + 50)} ${f1(y + 110)} C${f1(W * 0.5)} ${f1(y + 190)} ${f1(W * 0.25)} ${f1(y + 20)} -50 ${f1(y + 110)}Z" fill="url(#${p}a${i})"/>`; }
      s += `<circle cx="${f1(bx)}" cy="${f1(by)}" r="38" fill="#f4fbff" opacity=".9"/>`; break;
    case 'smoke': for (let i = 0; i < 6; i++) s += `<ellipse cx="${f1(r() * W)}" cy="${f1(H * (0.1 + r() * 0.4))}" rx="${f1(220 + r() * 260)}" ry="${f1(50 + r() * 60)}" fill="#000" opacity="${(0.2 + r() * 0.25).toFixed(2)}"/>`;
      s += `<circle cx="${f1(bx)}" cy="${f1(by)}" r="200" fill="url(#${p}h)" opacity=".7"/>`; break;
    case 'nebula': s += `<circle cx="${f1(bx)}" cy="${f1(by)}" r="34" fill="${T.lit}" opacity=".8"/><circle cx="${f1(bx)}" cy="${f1(by)}" r="120" fill="url(#${p}b)"/>`; break;
  }
  if (!/space|void|portal/.test(T.fam)) for (let i = 0; i < 5; i++) s += `<ellipse cx="${f1(r() * W)}" cy="${f1(H * (0.25 + r() * 0.45))}" rx="${f1(260 + r() * 300)}" ry="${f1(10 + r() * 16)}" fill="${i % 2 ? T.hz : '#000'}" opacity="${(0.08 + r() * 0.12).toFixed(2)}"/>`;
  return { defs: d, body: s };
}
function fxTile(T, r) {
  const n = T.fx === 'snow' ? 16 : T.fx === 'star' ? 12 : 10;
  let s = `<defs>${rgrad('g', T.fxc, 1, 0, '<stop offset=".35" stop-color="' + T.fxc + '" stop-opacity=".8"/>')}</defs>`;
  for (let i = 0; i < n; i++) {
    const x = f1(r() * 240), y = f1(r() * 240), k = r();
    if (T.fx === 'spark') s += `<path d="M${x} ${y} l2 ${f1(5 + k * 7)}" stroke="${T.fxc}" stroke-width="1.4" stroke-linecap="round" opacity="${(0.4 + k * 0.5).toFixed(2)}"/>`;
    else { const rr = T.fx === 'snow' ? 1.6 + k * 2.6 : T.fx === 'dust' || T.fx === 'ash' ? 1 + k * 1.6 : 2 + k * 3.4; s += `<circle cx="${x}" cy="${y}" r="${f1(rr)}" fill="url(#g)" opacity="${(0.35 + k * 0.6).toFixed(2)}"/>`; }
  }
  return `<svg ${XMLNS} width="240" height="240" viewBox="0 0 240 240">${s}</svg>`;
}
const BD = new Map();
function themeOf(arena) {
  const fam = arenaTheme(arena), T = { ...THEMES[fam], fam };
  if (arena === 'gezegen') T.body = 'planet';
  if (arena === 'hiclik') T.body = 'nebula';
  if (arena === 'kule') T.body = 'moon';
  if (arena === 'harabe') { T.far = '#2c2d34'; T.mid = '#17181d'; }
  return T;
}
/** Theme family of an arena id (unknown → space). */
export function arenaTheme(arena) { return ARENA_THEME[arena] || (THEMES[arena] ? arena : 'space'); }
/** Backdrop of an arena (+ variant seed) → {theme, fx, fxDir, sky, layers:[far, mid, near]} as SVG data URLs (cached; pure, no DOM). */
export function backdrop(arena, seed = '') {
  const key = arena + '|' + seed;
  if (BD.has(key)) return BD.get(key);
  const T = themeOf(arena), fam = T.fam;
  const r = rng('bd' + key);
  const sk = skyBody(T, r, 'k');
  const out = { theme: fam, fx: T.fx, fxDir: T.fx === 'ember' || T.fx === 'firefly' || T.fx === 'spark' ? 'up' : T.fx === 'star' ? 'drift' : 'down', acc: T.acc,
    sky: svgURL(`<svg ${XMLNS} width="1600" height="900" viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid slice"><defs>${sk.defs}</defs>${sk.body}</svg>`),
    layers: themeLayers(T, r, 'l').map(l => svgURL(`<svg ${XMLNS} width="${BW}" height="${BH}" viewBox="0 0 ${BW} ${BH}"><defs>${l.defs}</defs>${l.body}</svg>`)),
    fxTile: svgURL(fxTile(T, r)) };
  if (BD.size > 40) BD.delete(BD.keys().next().value);
  BD.set(key, out);
  return out;
}
/** One flattened illustrated scene (sky + 3 layers) at w×h, for cards; `over` = extra SVG drawn over the sky. */
export function sceneSVG(arena, seed, w, h, over = "") {
  const T = themeOf(arena), r = rng('sc' + arena + seed);
  const sk = skyBody(T, r, 'k', w * 4, h * 4);
  const L = themeLayers(T, r, 'c');
  const lw = h * 2, off = [-(r() * lw), -(r() * lw), -(r() * lw)];
  const lay = L.map((l, i) => { let q = ''; for (let x = off[i]; x < w; x += lw) q += `<svg x="${f1(x)}" y="${f1(h * (0.12 - i * 0.04))}" width="${f1(lw)}" height="${f1(h * (1 - 0.12 + i * 0.04))}" viewBox="0 0 ${BW} ${BH}" preserveAspectRatio="none">${l.body}</svg>`; return q; });
  return `<svg ${XMLNS} viewBox="0 0 ${w} ${h}" preserveAspectRatio="xMidYMid slice"><defs>${sk.defs}${L.map(l => l.defs).join('')}</defs>`
    + `<svg width="${w}" height="${h}" viewBox="0 0 ${w * 4} ${h * 4}" preserveAspectRatio="xMidYMid slice">${sk.body}</svg>${over}${lay.join('')}</svg>`;
}
function chapterArena(ch) {
  return ch?.arena || ch?.missions?.[0]?.arena || ch?.missions?.[0]?.stages?.[0]?.arena || 'kozmos';
}
const SAGA_ARENA = { kahraman: 'arena', gizli: 'hiclik' };

// ------------------------------------------------------------------ saga card art (procedural SVG)
function cardArt(s) {
  const r = rng(s.id), c = s.color || '#38e1ff';
  let motif = '';
  const id = s.id;
  if (id === 'saga1' || (s.kind === 'main' && !/saga[234]/.test(id))) { // cracks from a core
    for (let i = 0; i < 9; i++) { let x = 205, y = 62, d = `M${x} ${y}`; const a0 = r() * Math.PI * 2; for (let k = 0; k < 4; k++) { const a = a0 + (r() - 0.5) * 0.9; x += Math.cos(a) * (14 + r() * 18); y += Math.sin(a) * (10 + r() * 14); d += ` L${x.toFixed(1)} ${y.toFixed(1)}`; } motif += `<path d="${d}" stroke="${c}" stroke-width="${(1 + r() * 1.4).toFixed(1)}" fill="none" opacity=".8"/>`; }
    motif += `<circle cx="205" cy="62" r="34" fill="url(#mmglow)"/><circle cx="205" cy="62" r="11" fill="#fff" opacity=".95"/>`;
  } else if (id === 'saga2') { // clockwork
    for (let i = 0; i < 4; i++) motif += `<circle cx="210" cy="64" r="${14 + i * 13}" fill="none" stroke="${c}" stroke-width="${i % 2 ? 1 : 2}" stroke-dasharray="${i % 2 ? '2 6' : '12 5'}" opacity="${0.85 - i * 0.15}"/>`;
    for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; motif += `<line x1="${(210 + Math.cos(a) * 50).toFixed(1)}" y1="${(64 + Math.sin(a) * 50).toFixed(1)}" x2="${(210 + Math.cos(a) * 56).toFixed(1)}" y2="${(64 + Math.sin(a) * 56).toFixed(1)}" stroke="${c}" stroke-width="3"/>`; }
    motif += `<circle cx="210" cy="64" r="40" fill="url(#mmglow)"/><path d="M210 64 L210 34 M210 64 L232 74" stroke="#fff" stroke-width="3" stroke-linecap="round"/>`;
  } else if (id === 'saga3') { // mirror shards
    for (let i = 0; i < 9; i++) { const x = 140 + r() * 140, y = 8 + r() * 90, w = 14 + r() * 30; motif += `<path d="M${x.toFixed(1)} ${y.toFixed(1)} l${w.toFixed(1)} ${(r() * 20 - 4).toFixed(1)} l${(-r() * w).toFixed(1)} ${(12 + r() * 26).toFixed(1)} z" fill="${c}" opacity="${(0.2 + r() * 0.45).toFixed(2)}" stroke="#fff" stroke-opacity=".6"/>`; }
  } else if (id === 'saga4') { // galaxy spiral
    for (let i = 0; i < 70; i++) { const t = i / 70 * 9, rr = 4 + t * 8, a = t + (i % 2) * Math.PI; motif += `<circle cx="${(212 + Math.cos(a) * rr).toFixed(1)}" cy="${(60 + Math.sin(a) * rr * 0.55).toFixed(1)}" r="${(1.7 - t * 0.13).toFixed(2)}" fill="${i % 3 ? c : '#fff'}" opacity=".85"/>`; }
    motif += `<circle cx="212" cy="60" r="8" fill="#000" stroke="${c}" stroke-width="2"/>`;
  } else if (s.kind === 'quests') { // rays + shield
    for (let i = 0; i < 14; i++) { const a = -Math.PI / 2 + (i - 6.5) * 0.2; motif += `<line x1="205" y1="110" x2="${(205 + Math.cos(a) * 150).toFixed(1)}" y2="${(110 + Math.sin(a) * 150).toFixed(1)}" stroke="${c}" stroke-width="${i % 2 ? 1 : 3}" opacity=".3"/>`; }
    motif += `<path d="M205 30 L235 42 V66 C235 86 222 98 205 106 C188 98 175 86 175 66 V42 Z" fill="${c}" opacity=".6" stroke="#fff" stroke-opacity=".7" stroke-width="2"/>`;
  } else { // hidden: fog eye
    motif += `<ellipse cx="205" cy="62" rx="50" ry="22" fill="none" stroke="${c}" stroke-width="2.5" opacity=".9"/><circle cx="205" cy="62" r="13" fill="${c}" opacity=".85"/><circle cx="205" cy="62" r="5" fill="#000"/>`;
  }
  const arena = SAGA_ARENA[s.kind === 'quests' ? 'kahraman' : s.kind === 'hidden' ? 'gizli' : ''] || chapterArena(s.chapters?.[0]);
  const over = `<defs><radialGradient id="mmglow"><stop offset="0" stop-color="${c}" stop-opacity=".9"/><stop offset="1" stop-color="${c}" stop-opacity="0"/></radialGradient></defs><g>${motif}</g>`;
  return sceneSVG(arena, s.id, 300, 200, over);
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
      if (c.unlocked) b.appendChild(h('div', { class: 'pc', style: `--p:${c.pct}` }, `%${c.pct}`));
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
    ui.stage = h('div', { class: 'mm-stage q-' + quality() });
    ui.par = [h('div', { class: 'mm-par l1' }), h('div', { class: 'mm-par l2' }), h('div', { class: 'mm-par l3' })];
    ui.fx = h('div', { class: 'mm-fx' });
    ui.map = h('div', { class: 'mm-map' });
    ui.stage.append(...ui.par, ui.fx, ui.map);
    ui.main.append(ui.chhead, ui.stage);
    ui.map.addEventListener('scroll', parSchedule, { passive: true });
    panWire(ui.map);
    parWatch();
    ui.detail = h('div', { class: 'mm-detail nl-hide' });
    ui.body.appendChild(ui.detail);
    renderChapter();
    if (st.sel && st.ch?.missions.some(m => m.id === st.sel)) renderDetail(st.sel, true);
  }

  // ---- illustrated backdrop + parallax (layers move at different speeds than the track; transform-only, rAF-throttled)
  const PF = [0.12, 0.3, 0.62];
  let parRaf = 0, parKey = '', parRO = null;
  function applyBackdrop(ch) {
    if (!ui.stage) return;
    const arena = chapterArena(ch), b = backdrop(arena, String(st.s.chapters.indexOf(ch) % 3));
    st.theme = b;
    ui.stage.setAttribute('style', `background-image:url("${b.sky}")`);
    ui.stage.className = `mm-stage q-${quality()} th-${b.theme}`;
    ui.par.forEach((l, i) => l.setAttribute('style', `background-image:url("${b.layers[i]}")`));
    ui.fx.className = 'mm-fx ' + b.fxDir;
    ui.fx.setAttribute('style', `--fx:url("${b.fxTile}")`);
  }
  function parApply() {
    parRaf = 0;
    if (!ui.stage || !ui.par) return;
    const sl = Number(ui.map?.scrollLeft) || 0, stp = Number(ui.map?.scrollTop) || 0, hh = Number(ui.stage.clientHeight) || 0, cw = Number(ui.stage.clientWidth) || 0;
    const key = hh + 'x' + cw;
    ui.par.forEach((l, i) => {
      const lh = hh * (i === 0 ? 0.96 : i === 1 ? 0.9 : 0.8), tw = lh * 2 || 1;
      if (key !== parKey && cw) l.style.width = Math.ceil(cw + tw + 4) + 'px';
      // portrait: the scene sinks a little as the road goes down (near layers more), capped so the horizon never leaves
      l.style.transform = st.vert ? `translate3d(${(-tw * 0.17 * (i + 1)).toFixed(1)}px,${Math.min(hh * 0.12, stp * PF[i] * 0.12).toFixed(1)}px,0)`
        : `translate3d(${(-((sl * PF[i]) % tw)).toFixed(1)}px,0,0)`;
    });
    parKey = key;
  }
  function parSchedule() { if (!parRaf) parRaf = (globalThis.requestAnimationFrame || ((f) => setTimeout(f, 16)))(parApply) || 1; }
  function parWatch() {
    try { parRO?.disconnect?.(); } catch (e) { /* ignore */ }
    parRO = null;
    if (typeof ResizeObserver === 'function' && ui.stage?.nodeType) {
      parRO = new ResizeObserver(() => { parKey = ''; if (st.ch && st.layout && isVertical() !== !!st.vert) renderChapter(); else parSchedule(); });
      parRO.observe(ui.stage);
    }
  }
  // mouse: drag the map to pan (touch keeps native scrolling); a drag never counts as a node tap. Wheel scrolls along the road.
  function panWire(map) {
    // while .drag is on, nodes ignore the pointer (CSS), so the mouseup that ends a drag cannot click a node; it is cleared a tick later
    let d = null;
    const end = () => { if (!d) return; const mv = d.moved; d = null; if (mv) setTimeout(() => map.classList.remove('drag'), 0); };
    map.addEventListener('pointerdown', (e) => { if (e.pointerType !== 'mouse' || e.button) return; d = { x: e.clientX, y: e.clientY, l: map.scrollLeft, t: map.scrollTop, moved: false }; });
    map.addEventListener('pointermove', (e) => {
      if (!d) return;
      if (!(e.buttons & 1)) { end(); return; }
      const dx = e.clientX - d.x, dy = e.clientY - d.y;
      if (!d.moved && dx * dx + dy * dy > 36) { d.moved = true; map.classList.add('drag'); }
      if (d.moved) { if (st.vert) map.scrollTop = d.t - dy; else map.scrollLeft = d.l - dx; }
    });
    for (const n of ['pointerup', 'pointerleave', 'pointercancel']) map.addEventListener(n, end);
    map.addEventListener('wheel', (e) => {
      if (st.vert || e.ctrlKey || Math.abs(e.deltaY) <= Math.abs(e.deltaX)) return;
      map.scrollLeft += e.deltaY; e.preventDefault();
    }, { passive: false });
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
    let chStars = 0; for (const m of ch.missions) chStars += E.missionStars(m.id) || 0;
    ui.chhead.replaceChildren(h('div', { class: 'nm' }, h('b', {}, ch.name || `Bölüm ${idx + 1}`), h('small', {}, label)),
      h('span', { class: 'cp' }, `${cs.cleared}/${cs.total}`), h('span', { class: 'cs' }, `★ ${chStars}/${cs.total * 3}`),
      h('div', { class: 'nl-bar thin gold' }, h('div', { class: 'fill', style: `width:${pct}%` })));
    applyBackdrop(ch);
    if (ch.intro?.length) {
      const b = h('button', { class: 'nl-btn small ghost', html: ico('scroll') + '<span>Önsöz</span>' });
      b.addEventListener('click', () => showIntro(ch));
      ui.chhead.appendChild(b);
    }
    // nodes. Landscape: the road runs left → right (x px, y % of height). Portrait (tall stage, phones): the same layout is turned
    // 90° so the road winds top → bottom and the map scrolls vertically (more nodes on screen, thumb-friendly).
    const L = layoutChapter(ch);
    const vert = st.vert = isVertical();
    const sw = Number(ui.stage?.clientWidth) || 360;
    const VX = (n) => { const m = Math.min(40, ((n.kind === 'boss' ? 68 : n.size / 2 + 16)) / sw * 100); return Math.max(m, Math.min(100 - m, 50 + (n.y - 49) * 1.5)); }; // lane % across the width in portrait
    const P = (n) => vert ? [VX(n), n.x] : [n.x, n.y];
    const status = {}; for (const n of L.nodes) status[n.id] = E.missionStatus(n.id);
    ui.map.classList[vert ? 'add' : 'remove']('vert');
    const track = h('div', { class: 'mm-track' + (vert ? ' vert' : ''), style: vert ? `height:${L.width}px` : `width:${L.width}px` });
    // edges grouped by state: each group = one <g> with bed / glow / core (+ flowing light on cleared roads) → few elements
    const groups = {};
    for (const e of L.edges) {
      const a = L.pos[e.from], b = L.pos[e.to];
      const sa = status[e.from], sb = status[e.to];
      const cl = sb === 'hidden' ? 'e-hidden' : sa === 'cleared' && sb === 'cleared' ? 'e-done' : sa === 'cleared' && sb === 'open' ? 'e-open' : sa === 'cleared' ? 'e-done' : 'e-locked';
      const k = cl + (e.trail ? ' trail' : '');
      const [ax, ay] = P(a), [bx, by] = P(b), f = (v) => +v.toFixed(2);
      if (vert) { const my = (ay + by) / 2; groups[k] = (groups[k] || '') + `M${f(ax)} ${ay} C${f(ax)} ${my} ${f(bx)} ${my} ${f(bx)} ${by} `; }
      else { const mx = (ax + bx) / 2; groups[k] = (groups[k] || '') + `M${ax} ${f(ay)} C${mx} ${f(ay)} ${mx} ${f(by)} ${bx} ${f(by)} `; }
    }
    const order = ['e-locked trail', 'e-locked', 'e-hidden trail', 'e-hidden', 'e-done trail', 'e-done', 'e-open trail', 'e-open'];
    let paths = '';
    for (const k of order) {
      const d = groups[k]; if (!d) continue;
      paths += `<g class="${k}"><path class="p0" d="${d}"/><path class="p1" d="${d}"/><path class="p2" d="${d}"/>${k === 'e-done' || k === 'e-open' ? `<path class="p3" d="${d}"/>` : ''}</g>`;
    }
    track.appendChild(h('div', { class: 'mm-lines', html: vert
      ? `<svg viewBox="0 0 100 ${L.width}" width="100%" height="100%" preserveAspectRatio="none">${paths}</svg>`
      : `<svg viewBox="0 0 ${L.width} 100" width="${L.width}" preserveAspectRatio="none">${paths}</svg>` }));
    // fog of war over the road beyond the current mission (one element; nodes sit above it)
    const cur = L.nodes.find(n => status[n.id] === 'open' && !n.branch) || L.nodes.find(n => status[n.id] === 'open') || null;
    let reach = cur; if (!reach) for (const n of L.nodes) if (status[n.id] === 'cleared' && !n.branch) reach = n;
    const fogAt = reach ? reach.x + STEP * 0.55 : PADX * 0.4;
    if (fogAt && L.nodes.some(n => n.x > fogAt && status[n.id] !== 'cleared')) track.appendChild(h('div', { class: 'mm-fog', style: vert ? `top:${Math.round(fogAt)}px` : `left:${Math.round(fogAt)}px` }));
    let nextDone = false;
    ui.nodes = {};
    for (const n of L.nodes) {
      const s = status[n.id], m = n.m;
      const isNext = s === 'open' && !nextDone; if (isNext) nextDone = true;
      const t = m.type || 'battle';
      const ec = m.ending ? (st.s.endings?.[m.ending]?.color || ending_color[m.ending] || '#facc15') : '';
      const cls = `mm-node k-${n.kind} s-${s}${isNext ? ' next' : ''}${st.sel === n.id ? ' sel' : ''}`;
      const [px, py] = P(n);
      const b = h('button', { class: cls, style: (vert ? `left:${px.toFixed(2)}%;top:${py}px` : `left:${px}px;top:${py.toFixed(2)}%`) + (ec ? `;--ec:${ec}` : ''), 'data-id': n.id, 'aria-label': s === 'hidden' ? 'Gizli görev' : (m.name || n.id) });
      let inner;
      if (s === 'hidden') inner = '<span class="q">???</span><span class="nm">???</span>';
      else {
        const ic = ico(m.ending ? 'star' : (IC[t] ? t : 'battle'));
        const stars = s === 'cleared' ? E.missionStars(n.id) : 0;
        inner = `<span class="ic">${ic}</span><span class="nm">${esc(m.name || n.id)}</span>`
          + (s === 'cleared' ? `<span class="ss">${'★'.repeat(stars)}<i>${'★'.repeat(Math.max(0, 3 - stars))}</i></span>` : '')
          + (s === 'locked' ? `<span class="lkb">${ico('lock')}</span>` : '');
      }
      if (isNext) inner += `<span class="cur${leaderArt() ? '' : ' empty'}">${leaderArt()}</span>`; // "you are here": team leader token
      b.innerHTML = inner;
      b.addEventListener('click', () => { sfx('ui_click'); renderDetail(n.id); });
      track.appendChild(b);
      ui.nodes[n.id] = b;
    }
    ui.map.replaceChildren(track);
    // scroll to selected / next node (instant on a chapter switch; the map pans smoothly afterwards)
    const focus = L.pos[st.sel] || L.nodes.find(n => status[n.id] === 'open') || null;
    if (vert) {
      const vh = Number(ui.map.clientHeight) || 600;
      ui.map.scrollTop = focus ? Math.max(0, focus.x - vh * 0.42) : 0;
      ui.map.scrollLeft = 0;
    } else {
      const vw = Number(ui.map.clientWidth) || 600;
      ui.map.scrollLeft = focus ? Math.max(0, focus.x - vw * 0.4) : 0;
    }
    st.layout = L;
    parKey = ''; parApply();
  }
  /** portrait stage (taller than wide) → vertical road. Unmeasured (tests, hidden) → landscape. */
  function isVertical() {
    const w = Number(ui.stage?.clientWidth) || 0, hh = Number(ui.stage?.clientHeight) || 0;
    return w > 0 && hh > w * 1.15;
  }
  let leaderKey = null, leaderHtml = '';
  function leaderArt() {
    const id = team()[0] || null;
    if (id === leaderKey) return leaderHtml;
    leaderKey = id;
    leaderHtml = id && heroDef(id) ? img(safe(() => Por.portrait?.(id), ''), 'pt') : '';
    return leaderHtml;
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
      if (!v.m.ending && v.type !== 'boss' && v.type !== 'choice' && v.type !== 'epilog' && isElite(v.m)) chips.push('<span class="mm-chip violet">Elit</span>');
    }
    const kind = v.m.ending ? 'ending' : v.type === 'boss' ? 'boss' : v.type === 'choice' ? 'choice' : isElite(v.m) ? 'elite' : 'normal';
    const dico = `<span class="mm-dico k-${kind} s-${v.status}">${hidden ? '<b>?</b>' : ico(v.m.ending ? 'star' : (IC[v.type] ? v.type : 'battle'))}</span>`;
    const dst = !hidden && v.stageCount ? `<div class="mm-dstars">${[0, 1, 2].map(i => `<span class="${v.stars > i ? 'on' : ''}">★</span>`).join('')}</div>` : '';
    panel.appendChild(h('div', { class: 'mm-dhead', style: st.theme ? `--hb:url("${st.theme.sky}")` : null, html: dico },
      h('div', { class: 'tx', html: `<div class="mm-chipline">${chips.join('')}</div><h3>${hidden ? '???' : esc(v.name)}</h3>${dst}` }), close));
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
  return () => { alive = false; try { parRO?.disconnect?.(); } catch (e) { /* ignore */ } for (const f of offs) try { f?.(); } catch (e) { /* ignore */ } };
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
