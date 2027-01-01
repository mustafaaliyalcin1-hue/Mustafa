// NOVA LEJYON v2 — story engine (agent "story-engine"). CONTRACT_V2.md §9.
//
// Content files (written by other agents, loaded with dynamic import so a missing/broken file never breaks this one):
//   ./saga1.js … ./saga4.js  → export const SAGA = Saga
//   ./heroquests.js          → export const HERO_QUESTS, QUEST_CHAINS   (chains of missions; shapes normalised below)
//   ./hidden.js              → export const HIDDEN_MISSIONS              (secret missions, revealed by `reveal` Cond)
//   ./cutscene.js            → playCutscene(def), missionIntro(title, sub), missionOutro(win)   (optional)
//
// Exports:
//   ALL_SAGAS [Saga] (main sagas, then 'kahraman' hero/class quests, then 'gizli' hidden missions; each saga has kind),
//   SAGA {id: Saga}, MISSION {id: Mission}, CHAPTER {id: Chapter}, ready (Promise, resolves when content is loaded),
//   evalCond(c) → {ok, reason}, describeCond(c) → Turkish text, missionStatus(id) → 'locked'|'hidden'|'open'|'cleared',
//   missionInfo(id) → {mission, saga, chapter, index}, missionStars(id), canPlay(id) → {ok, reason},
//   requirementsText(m) → [Turkish strings] (team requirements), checkTeam(m, ids) → errorText|null,
//   starTexts(m) → [3 strings], missionPar(m), playMission(id, opts?) → Promise<{played, win, stars, first, rewards, choice}>,
//   stageCfgToBattle(mission, idx) → battle config (without team), recPower(level),
//   sagaStatus(id) → {ok, reason}, sagaCompleted(id), sagaProgress(sagaId), endingsUnlocked(), endingsList(sagaId),
//   revealHidden() → [newly revealed ids], nextMission(id), flag(name), setFlag(name, v), story2() (state),
//   setStorySources({sagas, heroQuests, questChains, hidden}) (tests/tools: rebuild the index), __setHooks(h) (tests).
//
// Save: getS().story2 = { v:2, cleared:{id:stars}, flags:{}, endings:{sagaId:{A:ts}}, revealed:{id:ts}, choices:{id:{i,flag}},
//   seen:{key:1}, sagas:{sagaId:ts completed} }. v1 compat: ids '1-1'..'6-8' are also read from / written to getS().story.cleared.
// Events: 'missionCleared' {id, stars, first, saga}, 'endingReached' {saga, ending, mission}, 'missionRevealed' {id},
//   'sagaCompleted' {saga}, 'storyChoice' {id, index, flag}, 'storyChanged' {id}.
//
// Mission defaults: unlock omitted → previous non-hidden mission of the chapter (or last of the previous chapter) must be
// cleared; unlock: null/{} → always open. Hidden missions are never chained implicitly. rewards: first clear gets
// rewards.first (or repeat if no first), later clears rewards.repeat; a plain Rewards object counts as both.
// Reward extras ({costume:{hero,tier}}, {unlockHero}, {unlockHeroOfClass, rank}) are passed untouched to progression.grant.
import { getS, save } from '../core/save.js';
import { emit, on } from '../core/events.js';
import * as P from '../meta/progression.js';
import * as HD from '../data/heroes.js';
import * as CM from '../data/classmap.js';
import * as En from '../models/enemies.js';
import * as Shell from '../ui/shell.js';
import * as Meta from '../ui/meta.js';
import * as Battle from '../combat/battle.js';
import * as Au from '../audio/audio.js';

const hasDOM = () => typeof document !== 'undefined' && typeof window !== 'undefined';
const fmtN = (n) => { try { return Math.round(n).toLocaleString('tr-TR'); } catch (e) { return String(Math.round(n)); } };
const safe = (fn, fb) => { try { const v = fn(); return v === undefined || v === null ? fb : v; } catch (e) { return fb; } };
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const isObj = (o) => !!o && typeof o === 'object' && !Array.isArray(o);
const V1_ID = /^[1-6]-[1-8]$/;
const STORY_ID = /^\d+-\d+$/;

// ================================================================== optional peer modules (lazy)
let C = {};      // cutscene.js
let BAL = {};    // ../data/balance.js
let ACH = {};    // ../meta/achievements.js
let hooks = {};  // test overrides: pickTeam, startBattle, showResults, playCutscene, missionIntro, missionOutro, choose, toast, modal
/** Tests: override UI/battle dependencies ({pickTeam, startBattle, showResults, playCutscene, missionIntro, missionOutro, choose(m) → index, toast}). */
export function __setHooks(h) { hooks = h || {}; }
const toast = (t) => { if (hooks.toast) return hooks.toast(t); try { Shell.toast?.(t); } catch (e) { /* ignore */ } };
const sfx = (n) => { if (!hasDOM()) return; try { Au.audio?.play?.(n); } catch (e) { /* ignore */ } };

// ================================================================== index
export const ALL_SAGAS = [];
export const SAGA = {};
export const MISSION = {};
export const CHAPTER = {};
const INFO = {};       // missionId → {saga, chapter, index}
const FLAG_TEXT = {};  // flag → choice option text (for lock reasons)

const SAGA_COLORS = ['#38e1ff', '#a78bfa', '#f472b6', '#ffc94a', '#34d399', '#fb7185'];

function looksMission(o) { return isObj(o) && (Array.isArray(o.stages) || typeof o.type === 'string' || !!o.rewards) && !Array.isArray(o.missions) && !Array.isArray(o.chapters); }
function looksChapter(o) { return isObj(o) && Array.isArray(o.missions); }

/** Normalise any chain-ish source (array of missions | array of chains | {id: chain} | chain | saga) into chapters. */
function toChapters(src, prefix, out = [], depth = 0) {
  if (!src || depth > 4) return out;
  if (Array.isArray(src)) {
    if (src.some(looksMission) || src.some(x => typeof x === 'string')) out.push({ id: `${prefix}_${out.length + 1}`, name: '', missions: src });
    else for (const x of src) toChapters(x, prefix, out, depth + 1);
    return out;
  }
  if (!isObj(src)) return out;
  if (Array.isArray(src.chapters)) { for (const ch of src.chapters) toChapters(ch, prefix, out, depth + 1); return out; }
  if (looksChapter(src)) { out.push(src); return out; }
  if (looksMission(src)) { out.push({ id: `${prefix}_${out.length + 1}`, name: src.name || '', missions: [src] }); return out; }
  for (const [k, v] of Object.entries(src)) {
    if (Array.isArray(v) && v.some(looksMission)) out.push({ id: k, name: '', missions: v });
    else toChapters(v, prefix, out, depth + 1);
  }
  return out;
}

function addChapter(saga, ch, opts = {}) {
  const chapter = { ...ch, id: ch.id != null ? String(ch.id) : `${saga.id}_${saga.chapters.length + 1}`, missions: [] };
  if (opts.independent) chapter.independent = true;
  if (!chapter.name) chapter.name = ch.title || `Bölüm ${saga.chapters.length + 1}`;
  for (const raw of ch.missions || []) {
    const m = typeof raw === 'string' ? MISSION[raw] : raw;
    if (!isObj(m) || !m.id) continue;
    if (INFO[m.id]) { if (typeof raw !== 'string' && MISSION[m.id] !== m) console.warn('[story] duplicate mission id', m.id); continue; }
    if (opts.hidden && m.hidden === undefined) m.hidden = true;
    MISSION[m.id] = m;
    INFO[m.id] = { saga, chapter, index: chapter.missions.length };
    chapter.missions.push(m);
    if (m.choice?.options) for (const o of m.choice.options) if (o?.flag && !FLAG_TEXT[o.flag]) FLAG_TEXT[o.flag] = o.text || o.desc || o.flag;
  }
  if (!chapter.missions.length) return;
  if (CHAPTER[chapter.id]) chapter.id = `${saga.id}:${chapter.id}`;
  CHAPTER[chapter.id] = chapter;
  saga.chapters.push(chapter);
}

function addSaga(src, kind, i) {
  if (!isObj(src) || !src.id || SAGA[src.id]) return null;
  const saga = { ...src, kind: src.kind || kind, color: src.color || SAGA_COLORS[i % SAGA_COLORS.length], chapters: [] };
  for (const ch of src.chapters || []) if (isObj(ch)) addChapter(saga, ch);
  SAGA[saga.id] = saga; ALL_SAGAS.push(saga);
  return saga;
}

function clearIndex() {
  ALL_SAGAS.length = 0;
  for (const o of [SAGA, MISSION, CHAPTER, INFO, FLAG_TEXT]) for (const k of Object.keys(o)) delete o[k];
}

/**
 * Rebuild the whole index from content. sources = { sagas:[Saga], heroQuests, questChains, hidden } (any may be missing).
 * Used at load time with the real files and by tests with fake sagas.
 */
export function setStorySources(sources = {}) {
  clearIndex();
  (sources.sagas || []).filter(Boolean).forEach((s, i) => { try { addSaga(s, 'main', i); } catch (e) { console.warn('[story] saga', s?.id, e); } });
  // hero & class quests → one 'kahraman' saga, every chain one chapter
  try {
    const chs = [...toChapters(sources.heroQuests, 'hq'), ...toChapters(sources.questChains, 'qc')];
    if (chs.length) {
      const saga = { id: 'kahraman', name: 'Kahraman Görevleri', kind: 'quests', color: '#ffc94a',
        desc: 'Her kahramanın geçmişini ve sınıfların efsanevi sırlarını anlatan görev zincirleri.', chapters: [] };
      for (const ch of chs) addChapter(saga, ch);
      if (saga.chapters.length) { SAGA[saga.id] = saga; ALL_SAGAS.push(saga); }
    }
  } catch (e) { console.warn('[story] hero quests', e); }
  try {
    const chs = toChapters(sources.hidden, 'gizli');
    if (chs.length) {
      const saga = { id: 'gizli', name: 'Gizli Görevler', kind: 'hidden', color: '#f472b6',
        desc: 'Evrenin karanlık köşelerinde saklanan görevler. Koşulları sağladıkça ortaya çıkarlar.', chapters: [] };
      for (const ch of chs) addChapter(saga, ch, { hidden: true, independent: true });
      if (saga.chapters.length) { SAGA[saga.id] = saga; ALL_SAGAS.push(saga); }
    }
  } catch (e) { console.warn('[story] hidden', e); }
  invalidate();
  return ALL_SAGAS;
}

// missing peer files are fine (other agents may not have written them yet); real load errors are logged
const miss = (e) => { if (!/Cannot find|Failed to fetch|not found|ERR_MODULE_NOT_FOUND|resolve|dynamically imported/i.test(String(e?.message || e))) console.warn('[story] load', e); return {}; };
/** Resolves when content files (and optional peers) are loaded and indexed. */
export const ready = (async () => {
  const [s1, s2, s3, s4, hq, hd, cs, bal, ach] = await Promise.all([
    import('./saga1.js').catch(miss), import('./saga2.js').catch(miss), import('./saga3.js').catch(miss), import('./saga4.js').catch(miss),
    import('./heroquests.js').catch(miss), import('./hidden.js').catch(miss), import('./cutscene.js').catch(miss),
    import('../data/balance.js').catch(miss), import('../meta/achievements.js').catch(miss),
  ]);
  C = cs; BAL = bal; ACH = ach;
  const g = (m, k) => safe(() => m[k], null);
  setStorySources({
    sagas: [g(s1, 'SAGA'), g(s2, 'SAGA'), g(s3, 'SAGA'), g(s4, 'SAGA')],
    heroQuests: g(hq, 'HERO_QUESTS'), questChains: g(hq, 'QUEST_CHAINS'), hidden: g(hd, 'HIDDEN_MISSIONS'),
  });
  return ALL_SAGAS;
})().catch((e) => { console.warn('[story] ready', e); return ALL_SAGAS; });

// ================================================================== state
/** Story v2 save state (created / migrated on demand). */
export function story2() {
  const S = getS();
  const st = (S.story2 && typeof S.story2 === 'object') ? S.story2 : (S.story2 = {});
  st.v = 2;
  for (const k of ['cleared', 'flags', 'endings', 'revealed', 'choices', 'seen', 'sagas']) if (!isObj(st[k])) st[k] = {};
  return st;
}
function v1Cleared() { const S = getS(); return isObj(S.story?.cleared) ? S.story.cleared : null; }
/** Best stars of a mission (v1 ids also count v1 progress). */
export function missionStars(id) {
  const a = story2().cleared[id] || 0;
  const b = V1_ID.test(id) ? (v1Cleared()?.[id] || 0) : 0;
  return Math.max(a, b);
}
function writeStars(id, stars) {
  const st = story2();
  st.cleared[id] = Math.max(st.cleared[id] || 0, stars);
  if (V1_ID.test(id)) { const S = getS(); S.story ||= { cleared: {} }; S.story.cleared ||= {}; S.story.cleared[id] = Math.max(S.story.cleared[id] || 0, stars); }
}
/** Read a story flag (story2.flags first, then the global save flags). */
export function flag(name) { const v = story2().flags[name]; return v !== undefined ? v : getS().flags?.[name]; }
export function setFlag(name, v = true) { if (name) story2().flags[name] = v; }

// ================================================================== account snapshot (cached; conditions are evaluated a lot by the map UI)
let snap = null, snapSig = '', snapAt = 0;
function invalidate() { snap = null; }
for (const ev of ['heroChanged', 'loaded', 'reset', 'newGame', 'team', 'inventory']) { try { on(ev, invalidate); } catch (e) { /* ignore */ } }
function heroSig() {
  const hs = getS().heroes || {}; let n = 0, s = 0;
  for (const k in hs) { const h = hs[k]; if (h?.unlocked) { n++; s += (h.level || 1) * 7 + (h.stars || 1) * 131 + (h.tier || 1) * 977; } }
  return n + ':' + s + ':' + (getS().inventory?.gear?.length || 0);
}
function account() {
  const now = Date.now(); const sig = heroSig();
  if (snap && sig === snapSig && now - snapAt < 1500) return snap;
  const hs = getS().heroes || {};
  const ids = Object.keys(hs).filter(id => hs[id]?.unlocked);
  const powers = ids.map(id => safe(() => P.power(id), 0)).sort((a, b) => b - a);
  const cls = {};
  for (const id of ids) { const c = HD.HERO?.[id]?.cls; if (c) cls[c] = (cls[c] || 0) + 1; }
  snap = { ids, best3: powers.slice(0, 3).reduce((a, b) => a + b, 0), maxLevel: ids.reduce((m, id) => Math.max(m, hs[id].level || 1), 0), cls };
  snapSig = sig; snapAt = now;
  return snap;
}

// ================================================================== names
const heroName = (id) => HD.HERO?.[id]?.name || id;
const className = (id) => CM.CLASS_NAMES?.[id] || HD.CLASSES?.[id]?.name || id;
const itemName = (id) => P.ITEMS?.[id]?.name || id;
const sagaName = (id) => SAGA[id]?.name || id;
function missionLabel(id) {
  if (STORY_ID.test(id)) return `Hikâye ${id}`;
  const m = MISSION[id];
  return m?.name ? `"${m.name}" görevi` : `Görev ${id}`;
}
function achName(id) {
  const A = safe(() => ACH.ACHIEVEMENTS, null);
  const d = Array.isArray(A) ? A.find(a => a?.id === id) : A?.[id];
  return d?.name || id;
}
function whoName(who) {
  if (!who || who === 'anlatici') return 'Anlatıcı';
  return HD.HERO?.[who]?.name || safe(() => En.enemyDef?.(who)?.name, null) || En.ENEMIES?.[who]?.name || who;
}

// ================================================================== conditions
function achDone(id) {
  const st = safe(() => ACH.achState?.(id), null);
  if (st) return !!(st.done || st.claimed || st.unlocked || st.complete);
  const a = getS().achievements;
  const v = a?.[id] ?? a?.done?.[id] ?? a?.claimed?.[id];
  return !!(v && (v === true || typeof v === 'number' || v.done || v.claimed));
}
function masteryLv(id) {
  const m = safe(() => P.mastery?.(id), null);
  if (m && typeof m.lv === 'number') return m.lv;
  const h = getS().heroes?.[id];
  return Number(h?.mastery?.lv ?? h?.mastery ?? 0) || 0;
}
const heroUnlocked = (id) => safe(() => P.isUnlocked(id), !!getS().heroes?.[id]?.unlocked);

/** Positive Turkish description of what a condition asks for. */
export function describeCond(c) {
  if (!c || !isObj(c)) return '';
  const parts = [];
  if (c.all) parts.push((Array.isArray(c.all) ? c.all : [c.all]).map(describeCond).filter(Boolean).join(' ve '));
  if (c.any) parts.push((Array.isArray(c.any) ? c.any : [c.any]).map(describeCond).filter(Boolean).join(' veya '));
  if (c.not) parts.push(`şu koşul sağlanmamalı: ${describeCond(c.not)}`);
  if (c.cleared) parts.push(`${missionLabel(c.cleared)} tamamlanmalı`);
  if (c.stars) parts.push(`${missionLabel(c.stars.id)} en az ${c.stars.n || 1} yıldızla tamamlanmalı`);
  if (c.flag) {
    const f = typeof c.flag === 'string' ? c.flag : c.flag.id;
    const neg = typeof c.flag === 'string' && f.startsWith('!');
    const key = neg ? f.slice(1) : f;
    const t = FLAG_TEXT[key];
    parts.push(neg ? (t ? `önceki seçimde "${t}" seçilmemiş olmalı` : 'bu yol farklı bir seçimle açılır')
      : (t ? `önceki seçimde "${t}" seçilmiş olmalı` : 'bu yol başka bir seçimle açılır'));
  }
  if (c.hero) parts.push(`${heroName(c.hero)} kahramanı açılmış olmalı`);
  if (c.heroStars) parts.push(`${heroName(c.heroStars.id)} en az ${c.heroStars.n}★ olmalı`);
  if (c.cls) parts.push(`en az ${c.cls.n || 1} ${className(c.cls.id)} sınıfı kahraman açılmalı`);
  if (c.power) parts.push(`Takım gücü en az ${fmtN(c.power)} olmalı`);
  if (c.level) parts.push(`en az bir kahraman ${c.level}. seviyeye ulaşmalı`);
  if (c.achievement) parts.push(`"${achName(c.achievement)}" başarımı kazanılmalı`);
  if (c.item) parts.push(`${c.item.n || 1}× ${itemName(c.item.id)} gerekli`);
  if (c.mastery) parts.push(`${heroName(c.mastery.id)} ustalık seviyesi en az ${c.mastery.n} olmalı`);
  if (c.saga) parts.push(`"${sagaName(c.saga)}" destanı tamamlanmalı`);
  const s = parts.filter(Boolean).join(', ');
  return s ? s[0].toLocaleUpperCase('tr-TR') + s.slice(1) : '';
}

const OK = Object.freeze({ ok: true, reason: '' });
const no = (reason) => ({ ok: false, reason: reason ? reason[0].toLocaleUpperCase('tr-TR') + reason.slice(1) : 'Koşul sağlanmadı' });

/** Evaluate a Cond against the current save → {ok, reason} (reason: Turkish, first unmet requirement). Several keys = all. */
export function evalCond(c) {
  if (c === undefined || c === null || c === true) return OK;
  if (c === false) return no('Bu görev şu an kapalı');
  if (Array.isArray(c)) return evalCond({ all: c });
  if (!isObj(c)) return OK;
  try {
    if (c.all) for (const x of (Array.isArray(c.all) ? c.all : [c.all])) { const r = evalCond(x); if (!r.ok) return r; }
    if (c.any) {
      const list = Array.isArray(c.any) ? c.any : [c.any];
      if (list.length) {
        const rs = list.map(evalCond);
        if (!rs.some(r => r.ok)) return no(rs.map(r => r.reason).filter(Boolean).join(' veya '));
      }
    }
    if (c.not) { const r = evalCond(c.not); if (r.ok) return no(`Bu yol kapandı (${describeCond(c.not) || 'koşul'})`); }
    if (c.cleared && !(missionStars(c.cleared) > 0)) return no(`${missionLabel(c.cleared)} tamamlanmalı`);
    if (c.stars && missionStars(c.stars.id) < (c.stars.n || 1)) return no(`${missionLabel(c.stars.id)} en az ${c.stars.n || 1} yıldızla tamamlanmalı`);
    if (c.flag) {
      let key, want = true;
      if (typeof c.flag === 'string') { key = c.flag; if (key.startsWith('!')) { key = key.slice(1); want = false; } }
      else { key = c.flag.id; want = c.flag.value !== undefined ? c.flag.value : true; }
      const v = flag(key);
      const ok = want === true ? !!v : want === false ? !v : v === want;
      if (!ok) return no(describeCond({ flag: c.flag }));
    }
    if (c.hero && !heroUnlocked(c.hero)) return no(`${heroName(c.hero)} kahramanı açılmış olmalı`);
    if (c.heroStars) {
      const h = getS().heroes?.[c.heroStars.id];
      if (!h?.unlocked || (h.stars || 1) < c.heroStars.n) return no(`${heroName(c.heroStars.id)} en az ${c.heroStars.n}★ olmalı`);
    }
    if (c.cls && (account().cls[c.cls.id] || 0) < (c.cls.n || 1)) return no(`En az ${c.cls.n || 1} ${className(c.cls.id)} sınıfı kahraman açılmalı (şu an ${account().cls[c.cls.id] || 0})`);
    if (c.power && account().best3 < c.power) return no(`Takım gücü en az ${fmtN(c.power)} olmalı (en iyi takımın: ${fmtN(account().best3)})`);
    if (c.level && account().maxLevel < c.level) return no(`En az bir kahraman ${c.level}. seviyeye ulaşmalı`);
    if (c.achievement && !achDone(c.achievement)) return no(`"${achName(c.achievement)}" başarımı kazanılmalı`);
    if (c.item && safe(() => P.itemCount(c.item.id), 0) < (c.item.n || 1)) return no(`${c.item.n || 1}× ${itemName(c.item.id)} gerekli`);
    if (c.mastery && masteryLv(c.mastery.id) < c.mastery.n) return no(`${heroName(c.mastery.id)} ustalık seviyesi en az ${c.mastery.n} olmalı`);
    if (c.saga && !sagaCompleted(c.saga)) return no(`"${sagaName(c.saga)}" destanı tamamlanmalı`);
  } catch (e) { console.warn('[story] evalCond', e); return no('Koşul değerlendirilemedi'); }
  return OK;
}

// ================================================================== missions
/** {mission, saga, chapter, index} or null. */
export function missionInfo(id) { const i = INFO[id]; return i ? { mission: MISSION[id], ...i } : null; }

/** Previous non-hidden mission (implicit unlock chain) or null. */
function prevMission(id) {
  const inf = INFO[id]; if (!inf) return null;
  if (inf.chapter.independent || inf.saga.chain === false) return null;
  const list = inf.chapter.missions;
  for (let i = inf.index - 1; i >= 0; i--) if (!list[i].hidden) return list[i];
  const ci = inf.saga.chapters.indexOf(inf.chapter);
  for (let c = ci - 1; c >= 0; c--) {
    const ms = inf.saga.chapters[c].missions;
    for (let i = ms.length - 1; i >= 0; i--) if (!ms[i].hidden) return ms[i];
  }
  return null;
}
function unlockOf(m) {
  if (m.unlock !== undefined) return m.unlock;
  if (m.hidden) return null;
  const p = prevMission(m.id);
  return p ? { cleared: p.id } : null;
}
/** Saga-level lock state. */
export function sagaStatus(id) {
  const s = SAGA[id]; if (!s) return no('Destan bulunamadı');
  return evalCond(s.unlock);
}
function isRevealed(m) {
  if (!m.hidden) return true;
  if (story2().revealed[m.id] || missionStars(m.id) > 0) return true;
  return m.reveal !== undefined ? evalCond(m.reveal).ok : evalCond(unlockOf(m)).ok;
}
/** 'locked' | 'hidden' | 'open' | 'cleared' */
export function missionStatus(id) {
  const m = MISSION[id]; if (!m) return 'locked';
  if (missionStars(id) > 0) return 'cleared';
  if (!isRevealed(m)) return 'hidden';
  const inf = INFO[id];
  if (inf && !sagaStatus(inf.saga.id).ok) return 'locked';
  return evalCond(unlockOf(m)).ok ? 'open' : 'locked';
}
/** Why a mission can't be played right now (status / required heroes), or {ok:true}. Energy is not checked here. */
export function canPlay(id) {
  const m = MISSION[id]; if (!m) return no('Görev bulunamadı');
  const st = missionStatus(id);
  if (st === 'hidden') return no('Bu görev henüz keşfedilmedi');
  if (st === 'locked') {
    const inf = INFO[id];
    const sr = inf ? sagaStatus(inf.saga.id) : OK;
    return sr.ok ? evalCond(unlockOf(m)) : sr;
  }
  const req = reqOf(m) || {};
  for (const hid of req.heroes || []) if (!heroUnlocked(hid)) return no(`${heroName(hid)} gerekli (henüz açılmadı)`);
  if (req.cls?.length && !req.cls.some(c => (account().cls[c] || 0) > 0)) return no(`${req.cls.map(className).join(' veya ')} sınıfından bir kahraman gerekli`);
  if (req.teamSize && account().ids.length < req.teamSize) return no(`Bu görev için ${req.teamSize} kahraman gerekli`);
  return OK;
}
const arr = (v) => v == null ? [] : Array.isArray(v) ? v : [v];
/** mission.requires with heroes/cls always arrays. */
function reqOf(m) { const r = m?.requires; if (!isObj(r)) return null; return { ...r, heroes: arr(r.heroes), cls: arr(r.cls) }; }
/** Team requirement chips (Turkish). */
export function requirementsText(m) {
  if (typeof m === 'string') m = MISSION[m];
  const r = reqOf(m); if (!r) return [];
  const out = [];
  for (const id of r.heroes || []) out.push(`${heroName(id)} takımda olmalı`);
  if (r.cls?.length) out.push(`Takımda ${r.cls.map(className).join(' veya ')} sınıfı olmalı`);
  if (r.minPower) out.push(`Takım gücü en az ${fmtN(r.minPower)} olmalı`);
  if (r.teamSize) out.push(r.teamSize === 1 ? 'Tek kahramanla oynanır' : `Takım ${r.teamSize} kahramandan oluşmalı`);
  return out;
}
/** Validate a picked team against mission.requires → Turkish error or null. */
export function checkTeam(m, ids) {
  if (typeof m === 'string') m = MISSION[m];
  const team = (ids || []).filter(Boolean);
  if (!team.length) return 'Takımda en az bir kahraman olmalı';
  const r = reqOf(m); if (!r) return null;
  for (const id of r.heroes || []) if (!team.includes(id)) return `${heroName(id)} takımda olmalı`;
  if (r.cls?.length && !team.some(id => r.cls.includes(HD.HERO?.[id]?.cls))) return `Takımda ${r.cls.map(className).join(' veya ')} sınıfından bir kahraman olmalı`;
  if (r.teamSize && team.length !== r.teamSize) return r.teamSize === 1 ? 'Bu görev tek kahramanla oynanır' : `Takım ${r.teamSize} kahramandan oluşmalı`;
  if (r.minPower) { const p = safe(() => P.teamPower(team), 0); if (p < r.minPower) return `Takım gücü en az ${fmtN(r.minPower)} olmalı (şu an ${fmtN(p)})`; }
  return null;
}

// ================================================================== battle configs
const DIFF = { kolay: [0.85, 0.85], normal: [1, 1], zor: [1.3, 1.15], kabus: [1.7, 1.35], 'kâbus': [1.7, 1.35], efsane: [2.2, 1.6], olumcul: [2.8, 1.9] };
const mapEnemyId = (id, alt) => {
  if (!id) return alt || id;
  const has = (x) => !!(safe(() => En.enemyDef?.(x), null) || En.ENEMIES?.[x]);
  if (has(id)) return id;
  if (alt && (has(alt) || !has(id))) return alt;
  return id;
};
function fallbackWaves(level) {
  const pool = safe(() => En.enemiesForLevel?.(level, { kind: 'minion' }), null);
  const id = (Array.isArray(pool) && pool.length ? (pool[0]?.id || pool[0]) : null) || 'm_robot';
  return [{ enemies: [{ id, level, count: 4 }] }];
}
function mapWaves(waves, level) {
  return waves.map(w => {
    const out = { ...w };
    out.enemies = (w.enemies || []).map(e => { const x = { ...e, id: mapEnemyId(e.id, e.alt), level: e.level ?? level }; delete x.alt; return x; });
    if (w.boss) { const b = { ...w.boss, id: mapEnemyId(w.boss.id, w.boss.alt), level: w.boss.level ?? (level + 2) }; delete b.alt; out.boss = b; }
    return out;
  });
}
function stageVariant(s) {
  let st = s;
  for (const v of s.variants || []) if (isObj(v) && evalCond(v.when).ok) st = { ...st, ...(v.set || v.cfg || {}) };
  if (isObj(s.ifFlag)) for (const [f, over] of Object.entries(s.ifFlag)) if (flag(f) && isObj(over)) st = { ...st, ...over };
  return st;
}
/** Battle config (without team) for stage idx of a mission: difficulty → modifiers, flag variants, `alt` enemy fallback, v2 flags. */
export function stageCfgToBattle(mission, idx = 0) {
  if (typeof mission === 'string') mission = MISSION[mission];
  if (!mission) return null;
  const stages = mission.stages || [];
  const n = stages.length;
  const s = stageVariant(stages[idx] || {});
  const inf = INFO[mission.id];
  const level = Math.max(1, Math.round(s.enemyLevel ?? mission.enemyLevel ?? 1));
  const last = idx === n - 1;
  const type = s.type || mission.type || 'battle';
  let objective = s.objective;
  if (!objective) objective = (type === 'survival' || type === 'defense' || type === 'escort') ? 'survive' : (type === 'boss' && last) ? 'boss' : 'kill';
  const mods = { ...(mission.modifiers || {}), ...(s.modifiers || {}) };
  const d = s.difficulty ?? mission.difficulty;
  if (d !== undefined && d !== 'normal') {
    const [hp, atk] = typeof d === 'number' ? [d, Math.sqrt(Math.max(0.1, d))] : (DIFF[d] || [1, 1]);
    mods.enemyHp = (mods.enemyHp ?? 1) * hp; mods.enemyAtk = (mods.enemyAtk ?? 1) * atk;
  }
  let waves = Array.isArray(s.waves) && s.waves.length ? mapWaves(s.waves, level) : [];
  if (!waves.length && !(s.enemyHeroes?.length)) waves = fallbackWaves(level);
  const cfg = {
    mode: 'story', title: mission.name + (n > 1 ? ` · ${idx + 1}/${n}` : ''),
    arena: s.arena || mission.arena || inf?.chapter?.arena || 'sehir', waves, enemyLevel: level, objective,
    missionId: mission.id, stageIdx: idx, stageCount: n, sagaId: inf?.saga?.id, missionType: type,
    v2: s.v2 ?? mission.v2 ?? true,
  };
  if (cfg.objective === 'survive') cfg.timeLimit = s.timeLimit ?? 75;
  else if (s.timeLimit) cfg.timeLimit = s.timeLimit;
  if (Object.keys(mods).length) cfg.modifiers = mods;
  if (s.enemyHeroes?.length) cfg.enemyHeroes = s.enemyHeroes.map(e => ({ level, stars: 3, ...e }));
  if (s.allyNpc) cfg.allyNpc = s.allyNpc;
  if (d !== undefined) cfg.difficulty = d;
  if (s.boss || type === 'boss') cfg.cinematic = true;
  return cfg;
}
/** Recommended team power for an enemy level (balance.recommendedPower when present). */
export function recPower(level) {
  const L = Math.max(1, Math.round(level || 1));
  const b = safe(() => BAL.recommendedPower?.(L), null);
  if (Number.isFinite(b) && b > 0) return Math.round(b);
  const st = Math.min(6, Math.max(1, 1 + Math.floor(L / 14))), tier = L > 60 ? 3 : L > 50 ? 2 : 1;
  const p = safe(() => P.heroStatsAt?.('sancak', Math.min(L, P.LEVEL_MAX || 80), st, tier)?.power, 0);
  const extra = L > (P.LEVEL_MAX || 80) ? 1 + 0.03 * (L - (P.LEVEL_MAX || 80)) : 1;
  return p ? Math.round(p * 3 * 0.8 * extra) : Math.round(900 * L);
}
function missionRec(m) {
  if (m.recPower) return m.recPower;
  const lv = Math.max(1, ...(m.stages || []).map(s => s.enemyLevel || 1));
  const n = (m.stages || []).length;
  return Math.round(recPower(lv) * (n > 1 ? 1 + 0.05 * (n - 1) : 1));
}
/** Par time (seconds) for the 3rd star. */
export function missionPar(m) {
  if (m.par) return m.par;
  let t = 0;
  for (const s of m.stages || []) {
    if (s.timeLimit && (s.objective === 'survive' || ['survival', 'defense', 'escort'].includes(s.type || m.type))) t += s.timeLimit + 5;
    else t += (s.waves || []).some(w => w.boss) || m.type === 'boss' ? 150 : 40 + (s.waves?.length || 2) * 20;
  }
  return t || 90;
}
export function starTexts(m) { return m?.stars3?.length ? m.stars3 : ['Görevi tamamla', 'Hiçbir kahraman düşmeden kazan', `${missionPar(m)} saniye içinde kazan`]; }
function computeStars(m, total, lastHp) {
  let s = 1;
  if (Array.isArray(lastHp) && lastHp.length && lastHp.every(v => v > 0)) s++;
  if (total.time <= missionPar(m)) s++;
  return s;
}
function pickRewards(m, first) {
  const r = m.rewards;
  if (!r) return null;
  if (!('first' in r) && !('repeat' in r)) return r;
  return first ? (r.first || r.repeat || null) : (r.repeat || null);
}

// ================================================================== sagas / endings / hidden
/** Saga complete: saga.complete Cond/missionId, else an ending reached (sagas with endings), else last main mission cleared. */
export function sagaCompleted(id) {
  const s = SAGA[id]; if (!s) return false;
  if (story2().sagas[id]) return true;
  if (s.complete) return typeof s.complete === 'string' ? missionStars(s.complete) > 0 : evalCond(s.complete).ok;
  if (s.endings && Object.keys(s.endings).length) return Object.keys(story2().endings[id] || {}).length > 0;
  if (s.kind !== 'main') { const all = s.chapters.flatMap(c => c.missions).filter(m => !m.hidden); return all.length > 0 && all.every(m => missionStars(m.id) > 0); }
  for (let c = s.chapters.length - 1; c >= 0; c--) {
    const ms = s.chapters[c].missions;
    for (let i = ms.length - 1; i >= 0; i--) if (!ms[i].hidden) return missionStars(ms[i].id) > 0;
  }
  return false;
}
/** { id, name, cleared, total, stars, maxStars, pct, hidden:{found,total}, complete, unlocked, reason, endings, chapters:[{id, name, cleared, total, stars}] } */
export function sagaProgress(sagaId) {
  const s = SAGA[sagaId];
  if (!s) return { id: sagaId, name: sagaId, cleared: 0, total: 0, stars: 0, maxStars: 0, pct: 0, hidden: { found: 0, total: 0 }, complete: false, unlocked: false, reason: 'Destan bulunamadı', endings: [], chapters: [] };
  let cleared = 0, total = 0, stars = 0, hT = 0, hF = 0;
  const chapters = s.chapters.map(ch => {
    let c = 0, t = 0, st = 0;
    for (const m of ch.missions) {
      const ms = missionStars(m.id);
      if (m.hidden) { hT++; if (isRevealed(m)) hF++; if (!ms) continue; }
      t++; st += ms; if (ms > 0) c++;
    }
    cleared += c; total += t; stars += st;
    return { id: ch.id, name: ch.name, cleared: c, total: t, stars: st };
  });
  const lock = sagaStatus(sagaId);
  return { id: s.id, name: s.name, cleared, total, stars, maxStars: total * 3, pct: total ? Math.round(cleared / total * 100) : 0,
    hidden: { found: hF, total: hT }, complete: sagaCompleted(sagaId), unlocked: lock.ok, reason: lock.reason,
    endings: endingsList(sagaId), chapters };
}
/** All endings of a saga with state: [{saga, key, name, desc, unlocked, at, mission}]. */
export function endingsList(sagaId) {
  const s = SAGA[sagaId]; if (!s?.endings) return [];
  const got = story2().endings[sagaId] || {};
  const byKey = {};
  for (const ch of s.chapters) for (const m of ch.missions) if (m.ending && !byKey[m.ending]) byKey[m.ending] = m.id;
  return Object.entries(s.endings).map(([key, e]) => ({
    saga: sagaId, key, name: e?.name || (key === 'gizli' ? 'Gizli Son' : `Son ${key}`), desc: e?.desc || '', hint: e?.hint || '',
    unlocked: !!got[key], at: got[key] || 0, mission: byKey[key] || null, data: e,
  }));
}
/** Every reached ending across sagas: [{saga, sagaName, key, name, desc, at}]. */
export function endingsUnlocked() {
  const out = [];
  const got = story2().endings;
  for (const [sid, keys] of Object.entries(got)) {
    for (const [key, at] of Object.entries(keys || {})) {
      const e = SAGA[sid]?.endings?.[key];
      out.push({ saga: sid, sagaName: sagaName(sid), key, name: e?.name || (key === 'gizli' ? 'Gizli Son' : `Son ${key}`), desc: e?.desc || '', at });
    }
  }
  return out.sort((a, b) => a.at - b.at);
}
/** Reveal hidden missions whose reveal Cond is met. Persists, emits 'missionRevealed' {id}. Returns the newly revealed ids. */
export function revealHidden() {
  const st = story2(); const out = [];
  for (const m of Object.values(MISSION)) {
    if (!m.hidden || st.revealed[m.id]) continue;
    const sg = INFO[m.id]?.saga; if (sg && sg.unlock && !evalCond(sg.unlock).ok) continue;
    const c = m.reveal !== undefined ? m.reveal : unlockOf(m);
    if (evalCond(c).ok) { st.revealed[m.id] = Date.now(); out.push(m.id); }
  }
  if (out.length) { for (const id of out) emit('missionRevealed', { id, mission: MISSION[id] }); try { save(); } catch (e) { /* ignore */ } }
  return out;
}
/** Next mission after id in the same saga (chapter order), or null. */
export function nextMission(id) {
  const inf = INFO[id]; if (!inf) return null;
  const all = inf.saga.chapters.flatMap(c => c.missions);
  const i = all.indexOf(MISSION[id]);
  for (let k = i + 1; k < all.length; k++) { const st = missionStatus(all[k].id); if (st === 'open') return all[k].id; }
  return null;
}

// ================================================================== cutscenes & choice
function linesToCutscene(lines, arena, title) {
  // speakers face each other in the middle of the arena; cutscene.js picks the camera when a shot has no cam
  const speakers = [...new Set(lines.map(l => l?.who).filter(w => w && w !== 'anlatici' && !String(w).startsWith('npc_')))].slice(0, 4);
  const pos = [[-1.6, 0], [1.6, 0], [-3, -1.5], [3, -1.5]];
  const actors = speakers.map((id, i) => ({ id, pos: pos[i], facing: speakers.length > 1 ? (i % 2 ? 'a0' : 'a1') : Math.PI / 2, anim: 'idle' }));
  const shots = [];
  for (let i = 0; i < lines.length; i += 3) shots.push({ lines: lines.slice(i, i + 3) });
  return { title, arena, actors, shots };
}
function dialogueFallback(lines, title) {
  if (!hasDOM() || typeof Shell.modal !== 'function' || !lines.length) return Promise.resolve();
  return new Promise(res => {
    const html = lines.map(l => `<p><b>${esc(whoName(l.who))}:</b> ${esc(l.text)}</p>`).join('');
    Shell.modal({ title: title || 'Hikâye', html, buttons: [{ text: 'Devam', primary: true }], onClose: res });
  });
}
async function playScene(def, title, arena) {
  if (!def) return;
  if (Array.isArray(def)) { if (!def.length) return; def = linesToCutscene(def, arena, title); }
  else if (title && !def.title) def = { ...def, title };
  const fn = hooks.playCutscene || (hasDOM() ? C.playCutscene : null);
  try {
    if (typeof fn === 'function') { await fn(def); return; }
  } catch (e) { console.warn('[story] cutscene', e); }
  const lines = (def.shots || []).flatMap(s => s.lines || []).concat(def.lines || []);
  await dialogueFallback(lines, title);
}
async function banner(kind, a, b) {
  const fn = hooks[kind] || (hasDOM() ? C[kind] : null);
  if (typeof fn === 'function') { try { await fn(a, b); } catch (e) { /* ignore */ } }
}
/** Ask the choice → option index, or -1 when dismissed. */
function askChoice(m) {
  const ch = m.choice;
  if (hooks.choose) return Promise.resolve(hooks.choose(m));
  if (!hasDOM() || typeof Shell.modal !== 'function') return Promise.resolve(-1);
  return new Promise(res => {
    let done = false;
    const pick = (i) => { if (!done) { done = true; res(i); } };
    const html = `<p>${esc(ch.prompt || 'Bir karar ver.')}</p>` + (ch.options || []).map(o => o.desc ? `<p><b>${esc(o.text)}</b> — <span style="opacity:.8">${esc(o.desc)}</span></p>` : '').join('')
      + '<p style="opacity:.7;font-size:13px">Bu seçim kalıcıdır ve hikâyenin ilerleyişini değiştirir.</p>';
    Shell.modal({ title: m.name || 'Seçim', html, wide: true, gold: true,
      buttons: (ch.options || []).map((o, i) => ({ text: o.text, primary: i === 0, onClick: () => pick(i) })), onClose: () => pick(-1) });
  });
}
function noEnergy(n) {
  const have = safe(() => P.energyNow(), getS().energy ?? 0);
  if (hasDOM() && typeof Shell.modal === 'function' && !hooks.toast) {
    Shell.modal({ title: 'Yetersiz Enerji', html: `<p>Bu görev için <b>${n} enerji</b> gerekiyor. Şu an <b>${have}</b> enerjin var.</p><p style="opacity:.75">Enerji her 3 dakikada 1 dolar.</p>`,
      buttons: [{ text: 'Kapat' }, { text: 'Mağaza', primary: true, onClick: () => Shell.go?.('shop') }] });
  } else toast(`Yetersiz enerji (${have}/${n})`);
}

// ================================================================== play
let playing = false;
/**
 * Play a mission end to end. opts: { back?: {screen, params} (where to return after results; default the 'saga' map),
 * cutscene?: bool (force replay of the intro cutscene) }.
 * Resolves { played, win, stars, first, rewards, choice, reason? }.
 */
export async function playMission(id, opts = {}) {
  await ready;
  const m = MISSION[id];
  const fail = (reason) => { if (reason) { sfx('ui_error'); toast(reason); } return { played: false, win: false, stars: 0, reason }; };
  if (!m) return fail('Görev bulunamadı');
  if (playing && !opts._chain) return fail('');
  const can = canPlay(id);
  if (!can.ok) return fail(can.reason);
  const inf = INFO[id];
  const stages = m.stages || [];
  const energy = stages.length ? (m.energy ?? (m.type === 'boss' ? 8 : 6)) : 0;
  if (energy && safe(() => P.energyNow(), 999) < energy) { noEnergy(energy); return { played: false, win: false, stars: 0, reason: 'Yetersiz enerji' }; }
  playing = true;
  const st = story2();
  try {
    const arena0 = stages[0]?.arena || inf?.chapter?.arena;
    // ---- chapter intro (once) + mission cutscene (first attempt)
    if (inf && inf.index === 0 && inf.chapter.intro?.length && !st.seen['ch:' + inf.chapter.id]) {
      await playScene(inf.chapter.intro, inf.chapter.name, inf.chapter.arena || arena0); st.seen['ch:' + inf.chapter.id] = 1;
    }
    if (m.cutscene && (opts.cutscene || !st.seen['m:' + id])) { await playScene(m.cutscene, m.name, arena0); st.seen['m:' + id] = 1; }
    // ---- choice (permanent)
    if (m.choice?.options?.length && !st.choices[id]) {
      const i = await askChoice(m);
      const o = m.choice.options[i];
      if (!o) return { played: false, win: false, stars: 0, reason: 'Seçim yapılmadı' };
      st.choices[id] = { i, flag: o.flag || null, at: Date.now() };
      if (o.flag) setFlag(o.flag, true);
      emit('storyChoice', { id, index: i, flag: o.flag || null });
      invalidate();
    }
    save();
    // ---- team
    let team = null, total = { time: 0, kills: 0, damageDealt: 0, bossDamage: 0 }, lastHp = [], win = true, quit = false;
    if (stages.length) {
      const pick = hooks.pickTeam || Meta.pickTeam;
      if (typeof pick !== 'function') return fail('Takım seçici yüklenemedi');
      const req = reqOf(m) || {};
      for (let tries = 0; tries < 20; tries++) {
        team = await pick({ mode: 'story', title: m.name, max: req.teamSize || 3, min: req.teamSize || 1, recommendedPower: missionRec(m), requires: req, missionId: id, requirements: requirementsText(m) });
        if (!team || !team.length) return { played: false, win: false, stars: 0, reason: 'İptal' };
        const err = checkTeam(m, team);
        if (!err) break;
        sfx('ui_error'); toast(err); team = null;
        if (!hasDOM() && !hooks.pickTeam) break;
      }
      if (!team) return { played: false, win: false, stars: 0, reason: 'Takım koşulları sağlanmadı' };
      if (energy && !safe(() => P.useEnergy(energy), true)) { noEnergy(energy); return { played: false, win: false, stars: 0, reason: 'Yetersiz enerji' }; }
      // ---- stages (sequential, hp carried over)
      const start = hooks.startBattle || Battle.startBattle;
      if (typeof start !== 'function') return fail('Savaş modülü yüklenemedi');
      for (let i = 0; i < stages.length; i++) {
        const cfg = stageCfgToBattle(m, i);
        cfg.team = team.slice();
        if (i > 0 && lastHp.length) cfg.startHp = lastHp.slice();
        await banner('missionIntro', stages.length > 1 ? `${m.name} · Aşama ${i + 1}/${stages.length}` : m.name, stages[i].name || m.desc || '');
        let res;
        if (hasDOM()) document.body.classList.add('nl-battle');
        try { res = await start(cfg); }
        catch (e) { console.error('[story] battle failed', e); toast('Savaş başlatılamadı'); res = { win: false, quit: true }; }
        finally { if (hasDOM()) document.body.classList.remove('nl-battle'); }
        res ||= { win: false, quit: true };
        total.time += res.time || 0; total.kills += res.kills || 0; total.damageDealt += res.damageDealt || 0; total.bossDamage += res.bossDamage || 0;
        lastHp = Array.isArray(res.heroHpLeft) ? res.heroHpLeft : [];
        if (!res.win) { win = false; quit = !!res.quit; break; }
        if (i < stages.length - 1 && lastHp.length && lastHp.every(v => !(v > 0))) { win = false; break; }
      }
      await banner('missionOutro', win, m.name);
    }
    // ---- settle
    const first = !(missionStars(id) > 0);
    let stars = 0, granted = null;
    if (win) {
      stars = stages.length ? computeStars(m, total, lastHp) : 3;
      writeStars(id, stars);
      const rw = pickRewards(m, first);
      if (rw) granted = safe(() => P.grant(rw), rw);
      for (const f of arr(m.setFlags)) { if (typeof f === 'string') setFlag(f, true); else if (isObj(f)) for (const [k, v] of Object.entries(f)) setFlag(k, v); }
      if (inf && m.ending && first) {
        st.endings[inf.saga.id] ||= {};
        if (!st.endings[inf.saga.id][m.ending]) { st.endings[inf.saga.id][m.ending] = Date.now(); emit('endingReached', { saga: inf.saga.id, ending: m.ending, mission: id }); }
      }
      if (inf && !st.sagas[inf.saga.id] && sagaCompleted(inf.saga.id)) { st.sagas[inf.saga.id] = Date.now(); emit('sagaCompleted', { saga: inf.saga.id }); }
      invalidate();
      emit('missionCleared', { id, stars, first, saga: inf?.saga?.id });
      try { P.progress?.('story', 1); } catch (e) { /* optional */ }
      const rev = revealHidden();
      for (const rid of rev) toast(`Gizli görev keşfedildi: ${MISSION[rid]?.name || rid}`);
    }
    save();
    emit('storyChanged', { id });
    // ---- results
    const nextId = win ? nextMission(id) : null;
    let choice = 'home';
    if (stages.length) {
      const show = hooks.showResults || Meta.showResults;
      const shown = { win, stars, quit, time: total.time, kills: total.kills, damageDealt: total.damageDealt, bossDamage: total.bossDamage, heroHpLeft: lastHp };
      if (typeof show === 'function') {
        choice = await show(shown, granted, { retry: true, next: nextId ? 'Sonraki Görev ▶' : false,
          title: win ? (first ? 'İlk zafer! Görev tamamlandı.' : `${m.name} tamamlandı`) : 'Takımın yenildi',
          sub: win ? m.name : 'Kahramanlarını güçlendir ve tekrar dene.' }) || 'home';
      }
    } else if (granted) { try { await Shell.rewardPopup?.(granted); } catch (e) { /* ignore */ } }
    // chapter outro after the first clear of the chapter's last main mission
    if (win && first && inf) {
      const main = inf.chapter.missions.filter(x => !x.hidden);
      if (main[main.length - 1] === m && inf.chapter.outro?.length) await playScene(inf.chapter.outro, inf.chapter.name, inf.chapter.arena);
    }
    const out = { played: true, win, stars, first, rewards: granted, choice };
    playing = false;
    if (choice === 'retry') return playMission(id, { ...opts, _chain: true });
    if (choice === 'next' && nextId) return playMission(nextId, { ...opts, _chain: true });
    const back = opts.back || (inf ? { screen: 'saga', params: { id: inf.saga.id, saga: inf.saga.id, chapter: inf.chapter.id, mission: id } } : null);
    if (back && hasDOM() && !hooks.startBattle) { try { Shell.go?.(back.screen, back.params, { replace: true }); } catch (e) { /* ignore */ } }
    return out;
  } finally { playing = false; }
}
