// NOVA LEJYON — Kahraman arayüzü (agent ui-collection, v2; v1 by ui-heroes).
// Screens registered at top level:
//   'collection'  Kahramanlar: VIRTUALIZED grid of all 2033 heroes (only visible rows are in the DOM, cards are recycled),
//                 search box (registry searchHeroes, debounced), filter chips (sınıf, nadirlik, hizip, element, rol, açık/kilitli),
//                 sort, counts "1.245 / 2.033", lazy portraits (a few per frame), locked silhouettes + shard bar, unlock (AÇ).
//                 params (optional): { q, cls, rarity, faction, element, role, own:'all'|'owned'|'locked', sort }
//   'hero'        Kahraman detayı / Laboratuvar: 3D showcase + stats + class/element/trait/move info + voice preview +
//                 tabs Seviye/Yıldız/Kademe/Yetenekler/Ekipman/Kostüm/Yetenek Ağacı/Ustalık/Güç/Kaynaklar
//                 params: { id, tab?: 'seviye'|'yildiz'|'kademe'|'yetenek'|'ekipman'|'kostum'|'agac'|'ustalik'|'guc'|'kaynak',
//                           list?: [heroId] (prev/next order, the collection passes its filtered list) }
//   'lab'         Laboratuvar: unlocked heroes sorted by power → opens 'hero' at tab 'seviye'
// Exports: CSS, VIRTUAL (layout constants, for tests)
// Peer v2 modules (talents/progression v2/voice/art v2) are used through optional calls with fallbacks.
import { HERO_LIST, HERO } from '../data/heroes.js';
import * as HD from '../data/heroes.js';
import { FACTIONS } from '../data/factions.js';
import * as E from '../data/economy.js';
import { getS } from '../core/save.js';
import { on } from '../core/events.js';
import { fmt } from '../core/util.js';
import { injectCSS, h } from './dom.js';
import * as Shell from './shell.js';
import * as SC from './showcase.js';
import * as Art from './portraits.js';
import * as P from '../meta/progression.js';
import * as AU from '../audio/audio.js';
import * as VO from '../audio/voice.js';
import * as EL from '../combat/elements.js';
import * as TR from '../combat/traits.js';
import * as TL from '../meta/talents.js';
import { costumePanel, TIER_COLORS } from './costumes.js';

// ================================================================ helpers
const sc = () => SC.showcase || Shell.showcase || null;
const scCall = (fn, ...a) => { try { sc()?.[fn]?.(...a); } catch (e) { console.warn('showcase.' + fn, e); } };
const sfx = (n) => { try { AU.audio?.play?.(n); } catch (e) { } };
const toast = (t, type) => { try { if (Shell.toast) Shell.toast(t, type ? { type } : undefined); else console.log('[toast]', t); } catch (e) { console.log('[toast]', t); } };
const go = (name, params) => { try { Shell.go?.(name, params); } catch (e) { console.error(e); } };
const safe = (fn, fb) => { try { const v = fn(); return v === undefined ? fb : v; } catch (e) { console.warn(e); return fb; } };

const ROLE_TR = { savasci: 'Savaşçı', nisanci: 'Nişancı', tank: 'Tank', buyucu: 'Büyücü', destek: 'Destek' };
const ROLE_ICO = { savasci: '⚔', nisanci: '◎', tank: '⬢', buyucu: '✦', destek: '✚' };
const ATK_TR = { fiziksel: 'Fiziksel', enerji: 'Enerji' };
const STAT_TR = { hp: 'Can', atk: 'Saldırı', def: 'Savunma', crit: 'Kritik', spd: 'Hız', power: 'GÜÇ' };
const RARITY_TR = ['', 'Sıradan', 'Nadir', 'Epik', 'Efsanevi', 'Kozmik'];
const SLOTS = E.GEAR_SLOTS || ['weapon', 'armor', 'ring', 'emblem'];
const SLOT_TR = E.SLOT_NAMES || { weapon: 'Silah', armor: 'Zırh', ring: 'Yüzük', emblem: 'Amblem' };
const SLOT_ICO = { weapon: '🗡️', armor: '🛡️', ring: '💍', emblem: '🏅' };
const STAR_MAX = E.STAR_MAX || 6, TIER_MAX = E.TIER_MAX || 4, SKILL_MAX = E.SKILL_MAX || 10;
const TIER_CAP = E.TIER_LEVEL_CAP || [0, 60, 70, 80, 80];

function hs(id) {
  return getS().heroes?.[id] || { unlocked: false, shards: 0, level: 1, xp: 0, stars: 1, tier: 1, costume: 'base', costumes: ['base'], skills: [1, 1, 1, 1], gear: {} };
}
const items = () => getS().inventory?.items || {};
const ITEMS = () => P.ITEMS || E.ITEMS || {};
const itemName = (id) => ITEMS()[id]?.name || id;
const factionColor = (hero) => FACTIONS[hero?.faction]?.color || '#38e1ff';

function stats(id) {
  const s = safe(() => P.heroStats?.(id), null);
  if (s) return s;
  const b = HERO[id]?.base || { hp: 1000, atk: 100, def: 50, crit: 5, spd: 6 };
  return { ...b, power: Math.round(b.hp * 0.1 + b.atk * 2 + b.def * 1.5 + b.crit * 20 + b.spd * 10) };
}
const powerOf = (id) => safe(() => P.power?.(id), null) ?? stats(id).power ?? 0;
const maxLevel = (id) => safe(() => P.maxLevel?.(id), null) ?? TIER_CAP[hs(id).tier || 1] ?? 60;
const shardsNeeded = (id) => safe(() => P.shardsNeeded?.(id), null) ?? HERO[id]?.shardCost ?? 50;
const canUnlock = (id) => !hs(id).unlocked && (safe(() => P.canUnlock?.(id), null) ?? (hs(id).shards >= shardsNeeded(id)));

function fmtStat(k, v) {
  if (v == null) return '-';
  if (k === 'crit') return '%' + (Math.round(v * 10) / 10);
  if (k === 'spd') return (Math.round(v * 10) / 10).toString();
  return fmt(v);
}
/** bonus object → "Saldırı +%5 · Can +120" */
function fmtBonus(b) {
  if (!b) return '';
  const out = [];
  for (const k in b) {
    const v = b[k]; if (!v) continue;
    const n = STAT_TR[k] || k;
    if (Math.abs(v) < 1 && k !== 'crit') out.push(`${n} +%${Math.round(v * 100)}`);
    else if (k === 'crit') out.push(`${n} +%${Math.round(v * 10) / 10}`);
    else out.push(`${n} +${fmt(v)}`);
  }
  return out.join(' · ');
}

function starsEl(n, max = STAR_MAX, cls = '') {
  const e = h('span', { class: 'nl-stars hx-stars ' + cls });
  for (let i = 1; i <= max; i++) e.appendChild(h('span', { class: i <= n ? '' : 'off' }, '★'));
  return e;
}

function portraitEl(heroId, cid, cls = '', locked = false) {
  let p = null, sil = false;
  try {
    if (locked && Art.silhouette) { p = Art.silhouette(heroId); sil = !!p; }
    if (!p) p = Art.portrait?.(heroId, cid);
  } catch (e) { console.warn('portrait', e); }
  const d = h('div', { class: 'hx-por ' + cls + (sil ? ' sil' : '') });
  if (typeof p === 'string' && p.trim().startsWith('<')) d.innerHTML = p;
  else if (typeof p === 'string' && p) d.appendChild(h('img', { src: p, alt: '', draggable: 'false' }));
  else {
    const c = HERO[heroId]?.model?.colors || {};
    d.setAttribute('style', `background:radial-gradient(circle at 50% 35%, ${c.accent || '#38e1ff'}, ${c.primary || '#1e293b'} 60%, #05070f)`);
    d.appendChild(h('span', { class: 'hx-initial' }, (HERO[heroId]?.name || '?').slice(0, 1)));
  }
  return d;
}
function iconEl(markup, cls) {
  const d = h('span', { class: cls });
  if (typeof markup === 'string' && markup.trim().startsWith('<')) d.innerHTML = markup;
  else if (typeof markup === 'string' && /^(data:|blob:|https?:)/.test(markup)) d.appendChild(h('img', { src: markup, alt: '' }));
  else if (typeof markup === 'string') d.textContent = markup;
  return d;
}
const factionIconEl = (fid) => iconEl(safe(() => Art.factionIcon?.(fid), '') || '', 'hx-fico');

// ---------------------------------------------------------------- v2 labels / icons
/** 2033 → "2.033" (Turkish thousands separator, never abbreviated) */
const fmtN = (n) => String(Math.max(0, Math.round(+n || 0))).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
const rarName = (r) => HD.RARITY?.[r] || RARITY_TR[r] || '';
const rarColor = (r) => HD.RARITY_COLORS?.[r] || '#8aa0bf';
const clsName = (c) => HD.CLASSES?.[c]?.name || HD.CLASS_NAMES?.[c] || c || '';
const clsColor = (c) => HD.CLASSES?.[c]?.color || '#38e1ff';
const elInfo = (e) => EL.ELEMENTS?.[e] || null;
const elName = (e) => HD.ELEMENT_NAMES?.[e] || elInfo(e)?.name || e || '';
const elColor = (e) => elInfo(e)?.color || '#9fb4d6';
const CLASS_IDS = () => (HD.CLASS_IDS && HD.CLASS_IDS.length ? HD.CLASS_IDS : [...new Set(HERO_LIST.map(x => x.cls).filter(Boolean))]);
const ELEMENT_IDS = () => (EL.ELEMENT_IDS && EL.ELEMENT_IDS.length ? EL.ELEMENT_IDS : Object.keys(HD.ELEMENT_NAMES || {}));
const iconCache = new Map();
/** class emblem: art's classIcon() when present, else the class template's 24×24 emblem path */
function classIconMarkup(c) {
  const k = 'c|' + c; if (iconCache.has(k)) return iconCache.get(k);
  let m = safe(() => Art.classIcon?.(c), '') || '';
  if (!m) { const d = HD.CLASSES?.[c]?.emblem; if (d) m = `<svg viewBox="0 0 24 24" width="100%" height="100%"><path d="${String(d).replace(/"/g, '')}" fill="currentColor"/></svg>`; }
  iconCache.set(k, m); return m;
}
function elementIconMarkup(e) {
  const k = 'e|' + e; if (iconCache.has(k)) return iconCache.get(k);
  const m = safe(() => Art.elementIcon?.(e), '') || elInfo(e)?.icon || '';
  iconCache.set(k, m); return m;
}
const classIconEl = (c, cls = 'hx-cico') => { const e = iconEl(classIconMarkup(c), cls); e.setAttribute('style', `color:${clsColor(c)}`); return e; };
const elementIconEl = (e, cls = 'hx-eico') => { const x = iconEl(elementIconMarkup(e), cls); x.setAttribute('style', `color:${elColor(e)}`); return x; };
const traitOf = (hero) => (hero?.trait ? safe(() => TR.traitInfo?.(hero.trait), null) || (TR.TRAITS?.[hero.trait] ? { id: hero.trait, name: TR.TRAITS[hero.trait].name, desc: TR.TRAITS[hero.trait].desc } : null) : null);
const ANIM_TR = { punch: 'Yumruk', kick: 'Tekme', slash: 'Kesik', thrust: 'Saplama', smash: 'Ezme', shoot: 'Atış', cast: 'Enerji atışı', spin: 'Dönen darbe' };
const PROJ_TR = { bolt: 'enerji oku', orb: 'küre', arrow: 'ok', bullet: 'mermi', blade: 'fırlatılan bıçak', rope: 'halat' };
const MOVE_TR = [['fly', 'Uçuş', '🕊'], ['teleport', 'Işınlanma', '✧'], ['airDash', 'Hava Atılması', '➶'], ['doubleJump', 'Çift Zıplama', '⇈']];
const SKILL_TYPE_TR = {
  dash: 'Atılma', leap: 'Sıçrayış', aoe: 'Alan', cone: 'Koni', projectile: 'Mermi', beam: 'Işın', storm: 'Fırtına', pull: 'Çekim', vortex: 'Girdap',
  zone: 'Bölge', summon: 'Çağırma', buff: 'Güçlendirme', heal: 'İyileştirme', shield: 'Kalkan', teleport: 'Işınlanma', timestop: 'Zaman Durdurma',
  transform: 'Dönüşüm', barrage: 'Yağmur Saldırısı', chain: 'Zincir', ricochet: 'Sekme', clone: 'Klon', blink_strike: 'Işık Hızı Vuruş', wall: 'Duvar',
  mine: 'Mayın', rain: 'Yağmur', orbit: 'Yörünge', charge_shot: 'Yüklü Atış', air_launch: 'Havaya Fırlatma', ground_spike: 'Yer Dikeni', mark: 'İşaret',
  drain: 'Emme', taunt: 'Kışkırtma', reflect: 'Yansıtma', revive: 'Diriltme', whirl: 'Kasırga', shockwave: 'Şok Dalgası', portal: 'Portal',
  time_rewind: 'Zamanı Geri Sarma', fly_dive: 'Dalış', beam_sweep: 'Süpüren Işın',
};
const r1 = (v) => String(Math.round((+v || 0) * 10) / 10).replace('.', ',');
const nowMs = () => (typeof performance !== 'undefined' && performance.now ? performance.now() : Date.now());
const raf = (f) => (typeof requestAnimationFrame === 'function' ? requestAnimationFrame(f) : setTimeout(f, 16));
const unraf = (id) => { try { if (typeof cancelAnimationFrame === 'function') cancelAnimationFrame(id); clearTimeout(id); } catch (e) { } };

// ---------------------------------------------------------------- costs
/** Normalize any cost shape → {gold, crystals, items:{}, shards:number, shardMap:{}} */
function normCost(c) {
  const o = { gold: 0, crystals: 0, items: {}, shards: 0, shardMap: {} };
  if (!c) return o;
  const IT = ITEMS();
  for (const k in c) {
    const v = c[k];
    if (k === 'gold' || k === 'crystals') o[k] = v | 0;
    else if (k === 'items' && v) for (const i in v) o.items[i] = (o.items[i] || 0) + (v[i] | 0);
    else if (k === 'shards') { if (typeof v === 'number') o.shards = v; else if (v) Object.assign(o.shardMap, v); }
    else if (IT[k] && typeof v === 'number') o.items[k] = (o.items[k] || 0) + v;
  }
  return o;
}
function addCost(a, b) {
  const o = normCost(a), n = normCost(b);
  o.gold += n.gold; o.crystals += n.crystals; o.shards += n.shards;
  for (const i in n.items) o.items[i] = (o.items[i] || 0) + n.items[i];
  return o;
}
/** First reason this cost can't be paid (null = affordable). */
function lackOf(cost, heroId) {
  const c = normCost(cost), S = getS();
  if (c.gold > (S.gold | 0)) return `Yetersiz altın (${fmt(c.gold - (S.gold | 0))} eksik)`;
  if (c.crystals > (S.crystals | 0)) return 'Yetersiz kristal';
  for (const i in c.items) if (c.items[i] > (items()[i] | 0)) return `Yetersiz ${itemName(i)} (${c.items[i] - (items()[i] | 0)} eksik)`;
  if (c.shards && heroId && c.shards > (hs(heroId).shards | 0)) return `Yetersiz parça (${c.shards - (hs(heroId).shards | 0)} eksik)`;
  for (const hid in c.shardMap) if (c.shardMap[hid] > (hs(hid).shards | 0)) return 'Yetersiz parça';
  return null;
}
/** Cost chips row (.nl-cost .gold/.crystal/.item, .bad when short). */
function costEl(cost, heroId) {
  const c = normCost(cost), S = getS();
  const row = h('span', { class: 'hx-costs' });
  if (c.gold) row.appendChild(h('span', { class: 'nl-cost gold' + (c.gold > (S.gold | 0) ? ' bad' : ''), title: 'Altın' }, fmt(c.gold)));
  if (c.crystals) row.appendChild(h('span', { class: 'nl-cost crystal' + (c.crystals > (S.crystals | 0) ? ' bad' : ''), title: 'Kristal' }, fmt(c.crystals)));
  for (const i in c.items) {
    const have = items()[i] | 0;
    const ico = safe(() => Art.itemIcon?.(i), null) || ITEMS()[i]?.icon;
    const chip = h('span', { class: 'nl-cost hx-item' + (ico ? '' : ' item') + (c.items[i] > have ? ' bad' : ''), title: `${itemName(i)} — sende ${fmt(have)}` });
    if (ico) chip.appendChild(iconEl(ico, 'hx-iico'));
    chip.appendChild(document.createTextNode(`${itemName(i)} ${fmt(have)}/${fmt(c.items[i])}`));
    row.appendChild(chip);
  }
  const shardList = Object.entries(c.shardMap);
  if (c.shards && heroId) shardList.push([heroId, c.shards]);
  for (const [hid, n] of shardList) {
    const have = hs(hid).shards | 0;
    row.appendChild(h('span', { class: 'nl-cost item' + (n > have ? ' bad' : ''), title: 'Kahraman parçası' }, `${hid === heroId ? 'Parça' : (HERO[hid]?.name || hid) + ' parçası'} ${fmt(have)}/${fmt(n)}`));
  }
  return row;
}

/**
 * Action button with cost. Never uses [disabled] so a tap can explain the reason.
 * opts: { label, cost?, heroId, block?: reason string|null, cls?, run: () => any (truthy = success) }
 */
function actionBtn(opts) {
  const why = opts.block || (opts.cost ? lackOf(opts.cost, opts.heroId) : null);
  const wrap = h('div', { class: 'hx-act' });
  const b = h('button', {
    class: 'nl-btn ' + (opts.cls || 'primary') + (why ? ' is-off' : ''), title: why || '',
    onclick: () => {
      if (why) { sfx('ui_error'); toast(why, 'err'); b.classList.add('hx-shake'); setTimeout(() => b.classList.remove('hx-shake'), 400); return; }
      let ok = false;
      try { ok = opts.run(); } catch (e) { console.error(e); }
      if (!ok) { sfx('ui_error'); toast(safe(() => P.lastError?.(), '') || opts.fail || 'İşlem gerçekleştirilemedi.', 'err'); }
    },
  }, h('span', { class: 'hx-act-l' }, opts.label));
  wrap.appendChild(b);
  if (opts.cost) wrap.appendChild(costEl(opts.cost, opts.heroId));
  if (why) wrap.appendChild(h('div', { class: 'hx-why' }, why));
  return wrap;
}

function reg(name, def) {
  try { if (Shell.registerScreen) Shell.registerScreen(name, def); else console.warn('registerScreen missing'); }
  catch (e) { setTimeout(() => { try { Shell.registerScreen?.(name, def); } catch (e2) { console.error(e2); } }, 0); }
}

// ================================================================ unlock + celebration
function doUnlock(id, root, after) {
  if (!canUnlock(id)) { sfx('ui_error'); toast(`Yetersiz parça: ${hs(id).shards | 0}/${shardsNeeded(id)}`, 'err'); return false; }
  let ok = false;
  try { ok = P.unlock?.(id); } catch (e) { console.error(e); }
  if (!ok) { sfx('ui_error'); toast('Kahraman açılamadı.', 'err'); return false; }
  sfx('unlock');
  celebrate(id, root, after);
  return true;
}

/** Full-screen celebration overlay with a transparent center so the real 3D hero (showcase) shows through. */
function celebrate(id, root, after) {
  const hero = HERO[id];
  scCall('setMode', 'detail'); scCall('setHero', id, hs(id).costume || 'base'); scCall('spin', true);
  const host = root || (typeof document !== 'undefined' ? document.getElementById('ui') || document.body : null);
  if (!host) { after?.(); return; }
  host.classList?.add('hx-celebrating');
  const close = (next) => {
    ov.remove?.(); host.classList?.remove('hx-celebrating'); scCall('spin', false);
    if (next) go('hero', { id, tab: 'seviye' }); else after?.();
  };
  const ov = h('div', { class: 'hx-cele' },
    h('div', { class: 'hx-cele-rays' }),
    h('div', { class: 'hx-cele-top nl-pop' },
      h('div', { class: 'hx-cele-tag' }, 'YENİ KAHRAMAN KATILDI!'),
      h('div', { class: 'hx-cele-name' }, hero?.name || id),
      h('div', { class: 'hx-cele-title' }, hero?.title || ''),
      h('div', { class: 'hx-cele-meta' }, factionIconEl(hero?.faction), FACTIONS[hero?.faction]?.name || '', ' · ', ROLE_TR[hero?.role] || '', ' · ', starsEl(hs(id).stars || 1))),
    h('div', { class: 'hx-cele-bot nl-pop' },
      h('div', { class: 'hx-cele-pow' }, 'GÜÇ ', h('b', null, fmt(powerOf(id)))),
      h('div', { class: 'hx-cele-btns' },
        h('button', { class: 'nl-btn', onclick: () => { sfx('ui_click'); close(false); } }, 'Harika!'),
        h('button', { class: 'nl-btn gold', onclick: () => { sfx('ui_click'); close(true); } }, 'Kahramanı Geliştir'))));
  host.appendChild(ov);
}

// ================================================================ COLLECTION (virtualized)
// Layout: fixed-size cards absolutely positioned inside a sizer (height = rows × rowH) in a scroll container.
// Only rows intersecting the viewport (+1 row overscan above/below) are in the DOM; leaving cards go to a pool and
// are refilled for new indices. Portraits are drawn lazily (≤ ~6 ms of portrait work per frame).
export const VIRTUAL = { minCard: 104, minCardWide: 140, gap: 8, bodyH: 62, overscan: 1, fallbackW: 360, fallbackH: 640, debounce: 160 };
const col = {
  q: '', cls: 'all', rarity: 'all', faction: 'all', element: 'all', role: 'all', own: 'all', sort: 'guc', open: false,
  root: null, els: {}, list: [], ids: [], ver: 1, unsubs: [], pool: [], active: [], win: null, raf: 0, qT: 0, top: 0,
  pq: [], pqRaf: 0, seen: new Set(), offs: [], queued: false,
};
const SORTS = [['guc', 'Güç'], ['nadirlik', 'Nadirlik'], ['yildiz', 'Yıldız'], ['seviye', 'Seviye'], ['ad', 'Ad']];
const OWN_OPTS = [['all', 'Tümü'], ['owned', 'Açık'], ['locked', 'Kilitli']];
const FILTER_KEYS = ['rarity', 'faction', 'element', 'role', 'own'];
let FACTIONS_IN_USE = null;
const factionsInUse = () => FACTIONS_IN_USE || (FACTIONS_IN_USE = Object.values(FACTIONS).filter(f => HERO_LIST.some(x => x.faction === f.id)));

function queryOpts() {
  return { q: col.q, cls: col.cls, faction: col.faction, rarity: col.rarity === 'all' ? 'all' : +col.rarity, role: col.role, element: col.element,
    owned: col.own === 'owned', locked: col.own === 'locked', sort: col.sort };
}
/** Plain filter used only if the registry's searchHeroes is missing. */
function fallbackSearch() {
  const norm = (x) => String(x || '').toLocaleLowerCase('tr');
  const terms = norm(col.q).split(/\s+/).filter(Boolean);
  const out = HERO_LIST.filter(x => (col.cls === 'all' || x.cls === col.cls) && (col.faction === 'all' || x.faction === col.faction) && (col.role === 'all' || x.role === col.role)
    && (col.element === 'all' || x.element === col.element) && (col.rarity === 'all' || String(x.rarity) === String(col.rarity))
    && (col.own === 'all' || (col.own === 'owned') === !!hs(x.id).unlocked)
    && (!terms.length || terms.every(t => norm(`${x.name} ${x.title || ''} ${clsName(x.cls)} ${elName(x.element)}`).includes(t))));
  const key = { guc: (a, b) => powerOf(b.id) - powerOf(a.id), nadirlik: (a, b) => (b.rarity || 0) - (a.rarity || 0), ad: (a, b) => a.name.localeCompare(b.name, 'tr'),
    yildiz: (a, b) => (hs(b.id).stars || 0) - (hs(a.id).stars || 0), seviye: (a, b) => (hs(b.id).level || 0) - (hs(a.id).level || 0) }[col.sort];
  return key ? out.sort(key) : out;
}
/** Filtered + sorted list: owned heroes first, then ones ready to unlock, then the rest (by shard progress when sorting by power). */
function computeList() {
  let items = safe(() => HD.searchHeroes?.(queryOpts())?.items, null);
  if (!Array.isArray(items)) items = fallbackSearch();
  const SH = getS().heroes || {};
  const own = [], ready = [], rest = [];
  for (const x of items) { const s = SH[x.id]; if (s?.unlocked) own.push(x); else if (s && (s.shards | 0) > 0 && canUnlock(x.id)) ready.push(x); else rest.push(x); }
  if (col.sort === 'guc') {
    const pr = new Map();
    for (const x of rest) { const sh = SH[x.id]?.shards | 0; if (sh > 0) pr.set(x.id, sh / Math.max(1, shardsNeeded(x.id))); }
    if (pr.size) rest.sort((a, b) => (pr.get(b.id) || 0) - (pr.get(a.id) || 0)); // stable: keeps registry order otherwise
  }
  col.list = own.concat(ready, rest);
  col.ids = col.list.map(x => x.id);
  col.counts = { total: col.list.length, owned: own.length, ready: ready.length };
}

function setFilter(key, val) {
  col[key] = (col[key] === val && val !== 'all') ? 'all' : val;
  sfx('ui_click');
  refreshFilters(); refreshList();
}
function chip(label, on, color, onclick, icon) {
  return h('button', { class: 'hx-chip' + (on ? ' on' : ''), style: `--fc:${color}`, onclick }, icon || null, label);
}
function chipRow(cls, items) { const r = h('div', { class: 'hx-chips ' + cls }); for (const c of items) r.appendChild(c); return r; }
const activeFilterCount = () => FILTER_KEYS.filter(k => col[k] !== 'all').length;

function buildCollection() {
  const root = col.root; if (!root) return;
  root.textContent = '';
  const count = h('div', { class: 'nl-sub hx-count' });
  const sort = h('div', { class: 'nl-seg hx-sort' });
  root.appendChild(h('div', { class: 'hx-colhead' }, h('div', null, h('div', { class: 'nl-title' }, 'KAHRAMANLAR'), count), sort));
  const inp = h('input', { class: 'hx-search', type: 'search', placeholder: 'Ad, sınıf, element, yetenek ara…', autocomplete: 'off', spellcheck: 'false', enterkeyhint: 'search', 'aria-label': 'Kahraman ara' });
  inp.value = col.q;
  const fire = () => { clearTimeout(col.qT); col.qT = 0; const v = String(inp.value || '').trim(); if (v === col.q) return; col.q = v; refreshFilters(); refreshList(); };
  inp.addEventListener('input', () => { clearTimeout(col.qT); col.qT = setTimeout(fire, VIRTUAL.debounce); });
  inp.addEventListener('keydown', (e) => { if (e?.key === 'Enter') { fire(); try { inp.blur?.(); } catch (er) { } } });
  const clear = h('button', { class: 'hx-sclear', title: 'Temizle', onclick: () => { inp.value = ''; fire(); } }, '✕');
  const ftog = h('button', { class: 'nl-btn small hx-ftoggle', onclick: () => { col.open = !col.open; sfx('ui_click'); refreshFilters(); } });
  const reset = h('button', { class: 'nl-btn small danger hx-freset', onclick: () => { for (const k of FILTER_KEYS) col[k] = 'all'; col.cls = 'all'; col.q = ''; inp.value = ''; sfx('ui_click'); refreshFilters(); refreshList(); } }, 'Sıfırla');
  root.appendChild(h('div', { class: 'hx-searchrow' }, h('div', { class: 'hx-sbox' }, h('span', { class: 'hx-sico' }, '⌕'), inp, clear), ftog, reset));
  const clsRow = h('div', { class: 'hx-clswrap' });
  const panel = h('div', { class: 'hx-fpanel nl-panel' });
  root.appendChild(clsRow); root.appendChild(panel);
  const sizer = h('div', { class: 'hx-vsizer' });
  const empty = h('div', { class: 'nl-sub hx-empty' }, 'Bu filtrede kahraman yok. Filtreleri gevşetmeyi dene.');
  const wrap = h('div', { class: 'nl-scroll hx-gridwrap' }, sizer, empty);
  root.appendChild(wrap);
  col.els = { count, sort, inp, clear, ftog, reset, clsRow, panel, wrap, sizer, empty };
  const onScroll = () => { if (col.raf) return; col.raf = raf(() => { col.raf = 0; renderWindow(false); }); };
  wrap.addEventListener('scroll', onScroll, { passive: true });
  col.offs.push(() => wrap.removeEventListener('scroll', onScroll));
  if (typeof window !== 'undefined' && window.addEventListener) {
    const onRes = () => { col.win = null; onScroll(); };
    window.addEventListener('resize', onRes);
    col.offs.push(() => window.removeEventListener('resize', onRes));
    if (typeof ResizeObserver === 'function') { try { const ro = new ResizeObserver(onRes); ro.observe(wrap); col.offs.push(() => ro.disconnect()); } catch (e) { } }
  }
  col.active = []; col.pool = []; col.win = null;
  refreshFilters();
  refreshList({ keepScroll: true });
}

function refreshFilters() {
  const E = col.els; if (!E.sort) return;
  E.sort.textContent = '';
  for (const [k, t] of SORTS) E.sort.appendChild(h('button', { class: col.sort === k ? 'active' : '', onclick: () => { if (col.sort === k) return; col.sort = k; sfx('ui_click'); refreshFilters(); refreshList(); } }, t));
  const n = activeFilterCount();
  E.ftog.textContent = '';
  E.ftog.appendChild(document.createTextNode(col.open ? '▴ Filtreler' : '▾ Filtreler'));
  if (n) E.ftog.appendChild(h('span', { class: 'nl-badge gold hx-fcount' }, String(n)));
  E.ftog.classList.toggle('on', col.open || n > 0);
  E.reset.classList.toggle('hx-hide', !(n || col.cls !== 'all' || col.q));
  E.clear.classList.toggle('hx-hide', !col.q && !E.inp.value);
  // class row (always visible)
  E.clsRow.textContent = '';
  const cls = [chip('Tüm Sınıflar', col.cls === 'all', '#8aa0bf', () => setFilter('cls', 'all'))];
  for (const c of CLASS_IDS()) cls.push(chip(clsName(c), col.cls === c, clsColor(c), () => setFilter('cls', c), classIconEl(c)));
  E.clsRow.appendChild(chipRow('hx-clsrow', cls));
  // panel rows
  E.panel.textContent = '';
  E.panel.classList.toggle('hx-hide', !col.open);
  if (!col.open) return;
  const row = (label, chips) => h('div', { class: 'hx-frow' }, h('div', { class: 'hx-flabel' }, label), chipRow('hx-fchips', chips));
  E.panel.appendChild(row('Durum', OWN_OPTS.map(([k, t]) => chip(t, col.own === k, '#38e1ff', () => setFilter('own', k)))));
  const rar = [chip('Tümü', col.rarity === 'all', '#8aa0bf', () => setFilter('rarity', 'all'))];
  for (let r = 1; r <= 6; r++) rar.push(chip(rarName(r), String(col.rarity) === String(r), rarColor(r), () => setFilter('rarity', String(r)), h('span', { class: 'hx-rdot' })));
  E.panel.appendChild(row('Nadirlik', rar));
  const els = [chip('Tümü', col.element === 'all', '#8aa0bf', () => setFilter('element', 'all'))];
  for (const e of ELEMENT_IDS()) els.push(chip(elName(e), col.element === e, elColor(e), () => setFilter('element', e), elementIconEl(e)));
  E.panel.appendChild(row('Element', els));
  const roles = [chip('Tümü', col.role === 'all', '#8aa0bf', () => setFilter('role', 'all'))];
  for (const r in ROLE_TR) roles.push(chip(ROLE_ICO[r] + ' ' + ROLE_TR[r], col.role === r, '#38e1ff', () => setFilter('role', r)));
  E.panel.appendChild(row('Rol', roles));
  const facs = [chip('Tümü', col.faction === 'all', '#8aa0bf', () => setFilter('faction', 'all'))];
  for (const f of factionsInUse()) facs.push(chip(f.name, col.faction === f.id, f.color || '#38e1ff', () => setFilter('faction', f.id), factionIconEl(f.id)));
  E.panel.appendChild(row('Hizip', facs));
}

function refreshList(opts = {}) {
  const E = col.els; if (!E.sizer) return;
  computeList();
  col.ver++;
  const all = HERO_LIST.length, c = col.counts;
  E.count.textContent = '';
  E.count.appendChild(h('b', { class: 'hx-cnum' }, `${fmtN(c.total)} / ${fmtN(all)}`));
  E.count.appendChild(document.createTextNode(` kahraman · ${fmtN(HERO_LIST.filter(x => hs(x.id).unlocked).length)} açık`));
  const readyAll = col.counts.ready;
  if (readyAll) E.count.appendChild(h('span', { class: 'nl-badge gold hx-readyb' }, `${readyAll} açılabilir!`));
  E.empty.classList.toggle('hx-hide', c.total > 0);
  if (!opts.keepScroll) { try { E.wrap.scrollTop = 0; } catch (e) { } }
  col.win = null;
  renderWindow(true);
}

function layout() {
  const w = col.els.wrap;
  const W = (w?.clientWidth | 0) || VIRTUAL.fallbackW, H = (w?.clientHeight | 0) || VIRTUAL.fallbackH;
  const gap = VIRTUAL.gap, pad = 4, minW = W >= 900 ? VIRTUAL.minCardWide : VIRTUAL.minCard;
  const cols = Math.max(2, Math.floor((W - pad + gap) / (minW + gap)));
  const cw = Math.max(60, Math.floor((W - pad - gap * (cols - 1)) / cols));
  const ch = Math.round(cw * 0.98 + VIRTUAL.bodyH);
  return { W, H, cols, cw, ch, gap, rowH: ch + gap, pad: pad / 2 };
}

/** Render only the visible window of cards (recycling cards that scrolled out). */
function renderWindow(force) {
  const E = col.els; if (!E.sizer) return;
  const L = layout(), n = col.list.length;
  const rows = Math.ceil(n / L.cols);
  E.sizer.style.height = (rows * L.rowH + 8) + 'px';
  const top = Math.max(0, Math.min(+E.wrap.scrollTop || 0, rows * L.rowH - L.H));
  const ov = VIRTUAL.overscan;
  const r0 = Math.max(0, Math.floor(top / L.rowH) - ov), r1 = Math.min(rows - 1, Math.floor((top + L.H) / L.rowH) + ov);
  const i0 = r0 * L.cols, i1 = n ? Math.min(n - 1, (r1 + 1) * L.cols - 1) : -1;
  const sig = `${i0}|${i1}|${L.cols}|${L.cw}|${col.ver}`;
  if (!force && col.win === sig) return;
  col.win = sig;
  const keep = new Map(), free = [];
  for (const c of col.active) {
    if (c._i >= i0 && c._i <= i1 && c._v === col.ver && col.list[c._i]?.id === c._id) keep.set(c._i, c); else free.push(c);
  }
  const next = [];
  for (let i = i0; i <= i1; i++) {
    let c = keep.get(i);
    if (!c) {
      c = free.pop() || col.pool.pop() || newCard();
      fillCard(c, col.list[i], i);
      if (c.parentNode !== E.sizer) E.sizer.appendChild(c);
    }
    const x = L.pad + (i % L.cols) * (L.cw + L.gap), y = Math.floor(i / L.cols) * L.rowH;
    c.style.cssText = `${c._css};width:${L.cw}px;height:${L.ch}px;transform:translate3d(${x}px,${y}px,0)`;
    next.push(c);
  }
  for (const c of free) { c.remove(); c._id = null; c._i = -1; if (col.pool.length < 160) col.pool.push(c); }
  col.active = next;
}

function newCard() {
  const c = h('div', { class: 'nl-card hx-card' });
  c._id = null; c._i = -1;
  c.addEventListener('click', () => { if (!c._id) return; sfx('ui_click'); col.top = +col.els.wrap?.scrollTop || 0; go('hero', { id: c._id, list: col.ids }); });
  return c;
}

function fillCard(c, hero, i) {
  const id = hero.id, s = hs(id), owned = !!s.unlocked, ready = !owned && canUnlock(id);
  c._id = id; c._i = i; c._v = col.ver;
  c.className = 'nl-card hx-card' + (owned ? '' : ' hx-locked') + (ready ? ' hx-ready' : '') + ' hx-r' + (hero.rarity || 1);
  c._css = `--fc:${hero.cls ? clsColor(hero.cls) : factionColor(hero)};--rc:${rarColor(hero.rarity || 1)}`;
  c.textContent = '';
  const por = h('div', { class: 'hx-por hx-card-por' });
  c.appendChild(por);
  setPortrait(por, c, id, owned ? (s.costume || 'base') : 'base', !owned);
  if (hero.cls) { const ci = classIconEl(hero.cls, 'hx-cico'); const b = h('div', { class: 'hx-card-fac', title: clsName(hero.cls) }); b.appendChild(ci); c.appendChild(b); }
  else c.appendChild(h('div', { class: 'hx-card-fac' }, factionIconEl(hero.faction)));
  if (hero.element) { const b = h('div', { class: 'hx-card-role hx-card-el', title: elName(hero.element) }); b.appendChild(elementIconEl(hero.element)); c.appendChild(b); }
  else c.appendChild(h('div', { class: 'hx-card-role', title: ROLE_TR[hero.role] || '' }, ROLE_ICO[hero.role] || ''));
  c.appendChild(h('div', { class: 'hx-card-rar' }, rarName(hero.rarity || 1)));
  if (owned) {
    c.appendChild(h('div', { class: 'hx-card-tier nl-badge' + ((s.tier || 1) > 1 ? ' gold' : '') }, 'T' + (s.tier || 1)));
    c.appendChild(h('div', { class: 'hx-card-body' },
      h('div', { class: 'hx-card-name' }, hero.name),
      starsEl(s.stars || 1, STAR_MAX, 'sm'),
      h('div', { class: 'hx-card-line' }, h('span', null, 'Sv ' + (s.level || 1)), h('span', { class: 'hx-pow' }, h('i', null, '⚡'), h('b', null, fmt(powerOf(id)))))));
  } else {
    const need = shardsNeeded(id), have = s.shards | 0;
    c.appendChild(h('div', { class: 'hx-lock' }, '🔒'));
    c.appendChild(h('div', { class: 'hx-card-body' },
      h('div', { class: 'hx-card-name' }, hero.name),
      h('div', { class: 'nl-bar thin hx-shardbar' + (have >= need ? ' gold' : '') }, h('div', { class: 'fill', style: `width:${Math.min(100, have / Math.max(1, need) * 100)}%` })),
      h('div', { class: 'hx-card-line' }, h('span', { class: 'hx-shardtxt' }, `${have}/${need}`), h('span', { class: 'hx-dim' }, 'parça'))));
    if (ready) {
      c.appendChild(h('button', { class: 'nl-btn gold small hx-open nl-pulse', onclick: (e) => { e?.stopPropagation?.(); doUnlock(id, col.root, () => { scCall('setMode', 'hidden'); refreshList({ keepScroll: true }); }); } }, 'AÇ'));
    }
  }
}

// ---- lazy portraits
function portraitMarkup(id, cid, locked) {
  try { if (locked && Art.silhouette) { const p = Art.silhouette(id); if (p) return { p, sil: true }; } return { p: Art.portrait?.(id, cid) || '', sil: false }; }
  catch (e) { console.warn('portrait', e); return { p: '', sil: false }; }
}
function applyPortrait(el, r) {
  el.textContent = '';
  el.classList.remove('ph');
  if (r.sil) el.classList.add('sil');
  const p = r.p;
  if (typeof p === 'string' && p.trim().startsWith('<')) el.innerHTML = p;
  else if (typeof p === 'string' && p) el.appendChild(h('img', { src: p, alt: '', draggable: 'false', decoding: 'async' }));
}
function setPortrait(el, card, id, cid, locked) {
  const key = id + '|' + cid + '|' + (locked ? 1 : 0);
  if (col.seen.has(key)) { applyPortrait(el, portraitMarkup(id, cid, locked)); return; }
  const c = HERO[id]?.model?.colors || {};
  el.classList.add('ph');
  el.setAttribute('style', `background:radial-gradient(circle at 50% 35%, ${c.accent || '#38e1ff'}, ${c.primary || '#1e293b'} 60%, #05070f)`);
  el.appendChild(h('span', { class: 'hx-initial' }, (HERO[id]?.name || '?').slice(0, 1)));
  col.pq.push({ el, card, id, cid, locked, key, v: col.ver });
  if (!col.pqRaf) col.pqRaf = raf(pumpPortraits);
}
function pumpPortraits() {
  col.pqRaf = 0;
  const t0 = nowMs();
  while (col.pq.length && nowMs() - t0 < 6) {
    const j = col.pq.shift();
    if (j.card._id !== j.id || j.el.parentNode !== j.card) continue; // card recycled meanwhile
    applyPortrait(j.el, portraitMarkup(j.id, j.cid, j.locked));
    col.seen.add(j.key);
  }
  if (col.pq.length && col.root) col.pqRaf = raf(pumpPortraits);
}

function applyParams(p) {
  if (!p) return;
  let changed = false;
  for (const k of ['q', 'cls', 'rarity', 'faction', 'element', 'role', 'own', 'sort']) {
    if (p[k] == null || (p[k] === '' && k !== 'q')) continue;
    const v = String(p[k]); if (col[k] !== v) { col[k] = v; changed = true; }
  }
  if (changed) col.top = 0;
}

reg('collection', {
  title: 'Kahramanlar', bg: 'hidden',
  mount(container, params) {
    injectCSS(CSS);
    applyParams(params);
    col.root = h('div', { class: 'hx-root hx-collection' });
    container.appendChild(col.root);
    buildCollection();
    // restore the scroll position after the browser has laid the screen out
    const top = col.top, w = col.els.wrap;
    raf(() => {
      if (!w || col.els.wrap !== w) return; // screen was left/remounted meanwhile
      if (top) { try { w.scrollTop = top; } catch (e) { } }
      renderWindow(!!top);
    });
    // refresh at once on the first event, coalesce further events of the same action into one trailing refresh
    const ok = () => col.root && !col.root.classList?.contains('hx-celebrating');
    const q = () => {
      if (!ok()) return;
      if (col.queued) { col.dirty = true; return; }
      col.queued = true; col.dirty = false;
      refreshList({ keepScroll: true });
      queueMicrotask(() => { col.queued = false; if (col.dirty && ok()) { col.dirty = false; refreshList({ keepScroll: true }); } });
    };
    col.unsubs = ['heroChanged', 'inventory', 'currency'].map(ev => on(ev, q));
  },
  unmount() {
    col.top = +col.els.wrap?.scrollTop || col.top || 0;
    col.unsubs.forEach(u => { try { u(); } catch (e) { } }); col.unsubs = [];
    col.offs.forEach(f => { try { f(); } catch (e) { } }); col.offs = [];
    clearTimeout(col.qT); col.qT = 0;
    if (col.raf) unraf(col.raf); if (col.pqRaf) unraf(col.pqRaf);
    col.raf = 0; col.pqRaf = 0; col.pq = []; col.active = []; col.pool = []; col.root = null; col.els = {}; col.win = null;
  },
});

// ================================================================ HERO DETAIL
// v1 tab order is kept (index 0-5); v2 tabs follow.
const TABS = [['seviye', 'Seviye'], ['yildiz', 'Yıldız'], ['kademe', 'Kademe'], ['yetenek', 'Yetenekler'], ['ekipman', 'Ekipman'], ['kostum', 'Kostüm'],
  ['agac', 'Yetenek Ağacı'], ['ustalik', 'Ustalık'], ['guc', 'Güç'], ['kaynak', 'Kaynaklar']];
const LOCKED_TABS = ['kaynak', 'yetenek', 'agac', 'guc', 'kostum'];
const det = { id: null, tab: 'seviye', list: [], root: null, unsubs: [], tabObj: null, lastStats: null, gearSlot: null, keyFn: null, els: {}, talentSel: null, voiceN: 0 };

function floatText(text, cls = '') {
  const v = det.els.view; if (!v) return;
  const t = h('div', { class: 'hx-float ' + cls }, text);
  v.appendChild(t); setTimeout(() => t.remove?.(), 1400);
}
function success(text, snd = 'levelup') {
  sfx(snd); floatText(text);
  const st = det.els.stats; if (st) { st.classList.remove('hx-flash'); void st.offsetWidth; st.classList.add('hx-flash'); }
}

function mountDetail(container, params = {}) {
  injectCSS(CSS);
  const unlockedIds = HERO_LIST.filter(x => hs(x.id).unlocked).map(x => x.id);
  det.list = (params.list && params.list.length) ? params.list.slice() : (hs(params.id).unlocked ? unlockedIds : HERO_LIST.map(x => x.id));
  det.id = HERO[params.id] ? params.id : (det.list[0] || HERO_LIST[0]?.id);
  if (!det.list.includes(det.id)) det.list.unshift(det.id);
  det.tab = params.tab || 'seviye';
  det.gearSlot = null;
  det.root = h('div', { class: 'hx-root hx-detail' });
  container.appendChild(det.root);
  scCall('setMode', 'detail');
  buildDetail();
  // one action emits several events (currency, inventory, heroChanged) → coalesce into one refresh per tick
  let queued = false;
  const q = () => { if (queued) return; queued = true; queueMicrotask(() => { queued = false; refreshDetail(); }); };
  det.unsubs = ['heroChanged', 'currency', 'inventory'].map(ev => on(ev, q));
  if (typeof window !== 'undefined') {
    det.keyFn = (e) => { if (e.key === 'ArrowLeft') step(-1); else if (e.key === 'ArrowRight') step(1); };
    window.addEventListener('keydown', det.keyFn);
  }
}
function unmountDetail() {
  det.unsubs.forEach(u => u()); det.unsubs = [];
  det.tabObj?.dispose?.(); det.tabObj = null;
  if (det.keyFn && typeof window !== 'undefined') window.removeEventListener('keydown', det.keyFn);
  det.keyFn = null; det.root = null; det.els = {};
}

function step(d) {
  if (det.list.length < 2) return;
  const i = det.list.indexOf(det.id);
  det.id = det.list[(i + d + det.list.length) % det.list.length];
  det.lastStats = null; det.gearSlot = null; det.talentSel = null;
  sfx('ui_click');
  try { Shell.topBar?.setTitle?.(HERO[det.id]?.name || ''); } catch (e) { }
  buildDetail();
}

function availableTabs(id) { return hs(id).unlocked ? TABS : LOCKED_TABS.map(k => TABS.find(t => t[0] === k)); }

function buildDetail() {
  const root = det.root; if (!root) return;
  det.tabObj?.dispose?.(); det.tabObj = null;
  root.textContent = '';
  const id = det.id, hero = HERO[id], s = hs(id);
  scCall('setHero', id, s.costume || 'base');
  if (!availableTabs(id).some(([k]) => k === det.tab)) det.tab = availableTabs(id)[0][0];
  root.style?.setProperty?.('--fc', factionColor(hero));
  root.style?.setProperty?.('--rc', rarColor(hero.rarity || 1));

  // --- 3D viewport area (transparent; drags rotate the showcase)
  const view = h('div', { class: 'hx-view nl-drag' });
  if (det.list.length > 1) {
    view.appendChild(h('button', { class: 'hx-arrow l', title: 'Önceki kahraman', onclick: () => step(-1) }, '‹'));
    view.appendChild(h('button', { class: 'hx-arrow r', title: 'Sonraki kahraman', onclick: () => step(1) }, '›'));
  }
  const powChip = h('div', { class: 'hx-powchip' }, h('span', null, 'GÜÇ'), h('b', null, fmt(powerOf(id))));
  view.appendChild(powChip);
  if (det.list.length > 1) view.appendChild(h('div', { class: 'hx-pager' }, `${fmtN(det.list.indexOf(id) + 1)} / ${fmtN(det.list.length)}`));
  view.appendChild(h('button', { class: 'hx-voice', title: 'Sesini dinle', onclick: () => voicePreview(id) }, '🔊 Ses'));
  const strip = costumeStrip(id);
  if (strip) { view.appendChild(strip); view.classList.add('has-strip'); }

  // --- side panel
  const panel = h('div', { class: 'hx-panel nl-panel' });
  const head = h('div', { class: 'hx-head' },
    portraitEl(id, s.costume || 'base', 'hx-head-por'),
    h('div', { class: 'hx-head-txt' },
      h('div', { class: 'nl-title sm hx-name' }, hero.name),
      h('div', { class: 'hx-title' }, hero.title || ''),
      h('div', { class: 'hx-tags' },
        hero.cls ? h('span', { class: 'hx-tag cls', style: `--tc:${clsColor(hero.cls)}` }, classIconEl(hero.cls), clsName(hero.cls)) : null,
        hero.element ? h('span', { class: 'hx-tag el', style: `--tc:${elColor(hero.element)}` }, elementIconEl(hero.element), elName(hero.element)) : null,
        h('span', { class: 'hx-tag fac' }, factionIconEl(hero.faction), FACTIONS[hero.faction]?.name || hero.faction),
        (ROLE_TR[hero.role] || hero.role) && (ROLE_TR[hero.role] || hero.role) !== clsName(hero.cls) ? h('span', { class: 'hx-tag' }, (ROLE_ICO[hero.role] || '') + ' ' + (ROLE_TR[hero.role] || hero.role || '')) : null,
        hero.attackType && (ATK_TR[hero.attackType] || hero.attackType) !== elName(hero.element) ? h('span', { class: 'hx-tag' }, ATK_TR[hero.attackType] || hero.attackType) : null,
        hero.rarity ? h('span', { class: 'hx-tag rar r' + hero.rarity, style: `--tc:${rarColor(hero.rarity)}` }, rarName(hero.rarity)) : null),
      s.unlocked ? h('div', { class: 'hx-head-line' }, starsEl(s.stars || 1), h('span', { class: 'nl-badge gold' }, 'Kademe ' + (s.tier || 1)), h('span', { class: 'hx-lv' }, `Sv ${s.level || 1}/${maxLevel(id)}`)) : null));
  panel.appendChild(head);
  if (hero.bio) { const bio = h('div', { class: 'hx-bio', title: 'Devamı için dokun' }, hero.bio); bio.addEventListener('click', () => bio.classList.toggle('open')); panel.appendChild(bio); }

  if (!s.unlocked) panel.appendChild(unlockBox(id));

  const statBox = h('div', { class: 'hx-stats' });
  panel.appendChild(statBox);
  if (hero.passive) panel.appendChild(h('div', { class: 'hx-passive' }, h('b', null, 'Pasif: ' + hero.passive.name), ' — ', hero.passive.desc || '', fmtBonus(hero.passive.stat) ? h('span', { class: 'hx-bon' }, ' (' + fmtBonus(hero.passive.stat) + ')') : null));
  const tr = traitOf(hero);
  if (tr) {
    const ti = safe(() => Art.traitIcon?.(tr.id || hero.trait), '');
    panel.appendChild(h('div', { class: 'hx-trait', style: `--tc:${tr.color || '#38e1ff'}` }, ti ? iconEl(ti, 'hx-tico') : h('span', { class: 'hx-tico' }, '✧'),
      h('div', null, h('b', null, 'Özellik: ' + tr.name), h('div', { class: 'hx-trait-d' }, tr.desc || ''))));
  }

  const tabs = h('div', { class: 'nl-tabs hx-tabs' });
  for (const [k, t] of availableTabs(id)) {
    const dot = tabHasAction(id, k);
    tabs.appendChild(h('button', { class: 'nl-tab' + (det.tab === k ? ' active' : ''), onclick: () => { if (det.tab === k) return; det.tab = k; sfx('ui_click'); renderTab(); markTabs(); } }, t, dot ? h('span', { class: 'nl-badge dot' }) : null));
  }
  panel.appendChild(tabs);
  const body = h('div', { class: 'hx-tabbody' });
  panel.appendChild(body);

  root.appendChild(view); root.appendChild(panel);
  det.els = { view, panel, stats: statBox, tabs, body, powChip, head, strip, stripKey: stripKey(id), unlocked: !!s.unlocked };
  renderStats(); renderTab();
}

const stripKey = (id) => { const s = hs(id); return (s.costume || 'base') + '|' + (s.costumes || []).join(',') + '|' + (s.unlocked ? 1 : 0); };
/** Costume strip over the showcase: tap = preview that costume on the 3D hero and open the Kostüm tab. */
function costumeStrip(id) {
  const hero = HERO[id], list = hero?.costumes || [];
  if (list.length < 2) return null;
  const s = hs(id), owned = new Set(s.costumes || ['base']), cur = s.costume || 'base';
  const strip = h('div', { class: 'hx-costrip nl-drag' });
  const thumbs = [];
  for (const c of list) {
    const has = owned.has(c.id) || c.id === 'base';
    const t = h('button', { class: 'hx-cos' + (has ? '' : ' off') + (c.id === cur ? ' on' : ''), title: c.name + (has ? '' : ' (kilitli)'), style: `--tc:${TIER_COLORS?.[c.tier] || (c.id === 'base' ? '#94a3b8' : '#22c55e')}` });
    t.appendChild(h('span', { class: 'hx-cos-p' }));
    if (c.id === cur && s.unlocked) t.appendChild(h('span', { class: 'hx-cos-eq' }, '✓'));
    else if (!has) t.appendChild(h('span', { class: 'hx-cos-lk' }, '🔒'));
    t.addEventListener('click', (e) => {
      e?.stopPropagation?.();
      sfx('ui_click');
      for (const x of thumbs) x.el.classList.toggle('sel', x.el === t);
      scCall('setHero', id, c.id);
      if (det.tab !== 'kostum' && availableTabs(id).some(([k]) => k === 'kostum')) { det.tab = 'kostum'; renderTab(); markTabs(); }
    });
    thumbs.push({ el: t, cid: c.id });
    strip.appendChild(t);
  }
  // portraits are SVG strings (~0.5 ms each): draw them after the screen is on, a few per frame
  const queue = thumbs.slice(), root = det.root;
  const fill = () => {
    if (det.root !== root || det.id !== id) return; // screen left or another hero shown
    const t0 = nowMs();
    while (queue.length && nowMs() - t0 < 5) {
      const j = queue.shift();
      const p = safe(() => Art.portrait?.(id, j.cid), '');
      const slot = j.el.firstChild;
      if (!slot || typeof p !== 'string' || !p) continue;
      if (p.trim().startsWith('<')) slot.innerHTML = p;
      else slot.appendChild(h('img', { src: p, alt: '', draggable: 'false', decoding: 'async' }));
    }
    if (queue.length) raf(fill);
  };
  raf(fill);
  return strip;
}

function markTabs() {
  const t = det.els.tabs; if (!t) return;
  const ks = availableTabs(det.id).map(x => x[0]);
  [...(t.children || [])].forEach((b, i) => { b.classList.toggle('active', ks[i] === det.tab); });
}

/** Whether a tab has an affordable upgrade (red dot). */
function tabHasAction(id, k) {
  const s = hs(id); if (!s.unlocked) return false;
  if (k === 'seviye') return (s.level || 1) < maxLevel(id) && !lackOf(safe(() => P.levelUpCost?.(id), null), id);
  if (k === 'yildiz') return (s.stars || 1) < STAR_MAX && !lackOf(starCost(id), id);
  if (k === 'kademe') return (s.tier || 1) < TIER_MAX && (s.level || 1) >= maxLevel(id) && !lackOf(tierCost(id), id);
  if (k === 'agac') return (talentPts(id)?.free || 0) > 0 && !!talentTreeOf(id);
  return false;
}

function renderStats() {
  const box = det.els.stats; if (!box) return;
  const id = det.id, st = stats(id), prev = det.lastStats, now = Date.now();
  if (!det.ups || det.ups.id !== id) det.ups = { id };
  box.textContent = '';
  for (const k of ['hp', 'atk', 'def', 'crit', 'spd', 'power']) {
    const v = k === 'power' ? powerOf(id) : st[k];
    if (prev && prev.id === id && v > (prev[k] ?? v)) det.ups[k] = { d: v - prev[k], t: now };
    const u = det.ups[k] && now - det.ups[k].t < 1500 ? det.ups[k] : null; // keep the "+N" visible across quick re-renders
    const cell = h('div', { class: 'hx-stat k-' + k + (k === 'power' ? ' pow' : '') + (u ? ' up' : '') },
      h('span', { class: 'k' }, STAT_TR[k]), h('span', { class: 'v' }, fmtStat(k, v)),
      u ? h('span', { class: 'd' }, '+' + (k === 'crit' || k === 'spd' ? String(Math.round(u.d * 10) / 10) : fmt(u.d))) : null,
      h('span', { class: 'hx-sbar' }, h('i', { style: `width:${Math.round(statRatio(id, k) * 100)}%` })));
    box.appendChild(cell);
  }
  det.lastStats = { id, ...st, power: powerOf(id) };
  const pc = det.els.powChip; if (pc && pc.lastChild) pc.lastChild.textContent = fmt(powerOf(id));
}

/** Stat bar fill: the hero's base stat against the roster's 95th percentile (its profile, stable across levels). */
let STAT_REF = null;
const baseOf = (id) => { const b = HERO[id]?.base || {}; return { ...b, power: (b.hp || 0) * 0.1 + (b.atk || 0) * 2 + (b.def || 0) * 1.5 + (b.crit || 0) * 20 + (b.spd || 0) * 10 }; };
function statRatio(id, k) {
  if (!STAT_REF) {
    STAT_REF = {};
    const all = HERO_LIST.map(x => baseOf(x.id));
    for (const key of ['hp', 'atk', 'def', 'crit', 'spd', 'power']) {
      const v = all.map(b => +b[key] || 0).sort((a, b) => a - b);
      STAT_REF[key] = Math.max(1e-6, v[Math.floor(v.length * 0.95)] || v[v.length - 1] || 1);
    }
  }
  const r = (+baseOf(id)[k] || 0) / STAT_REF[k];
  return Math.max(0.06, Math.min(1, r));
}

function refreshDetail() {
  if (!det.root) return;
  // header line (level, stars, tier) + unlock state might change → rebuild header cheaply by full rebuild when lock state changes
  const s = hs(det.id);
  if (det.root.classList?.contains('hx-celebrating')) return; // celebration overlay open; rebuilt on close
  if (!!det.els.unlocked !== !!s.unlocked) { buildDetail(); return; }
  const head = det.els.head;
  if (head) {
    const line = head.querySelector?.('.hx-head-line');
    if (line) line.replaceWith?.(h('div', { class: 'hx-head-line' }, starsEl(s.stars || 1), h('span', { class: 'nl-badge gold' }, 'Kademe ' + (s.tier || 1)), h('span', { class: 'hx-lv' }, `Sv ${s.level || 1}/${maxLevel(det.id)}`)));
  }
  renderStats();
  if (det.els.strip && det.els.stripKey !== stripKey(det.id)) { // equipped/bought a costume → redraw the strip marks
    const ns = costumeStrip(det.id);
    if (ns) { det.els.strip.replaceWith?.(ns); det.els.strip = ns; det.els.stripKey = stripKey(det.id); }
  }
  if (det.tab !== 'kostum') renderTab();
  // tab dots
  const t = det.els.tabs;
  if (t) availableTabs(det.id).forEach(([k], i) => {
    const b = t.children[i]; if (!b) return;
    const has = tabHasAction(det.id, k), dot = b.querySelector?.('.nl-badge.dot');
    if (has && !dot) b.appendChild(h('span', { class: 'nl-badge dot' })); else if (!has && dot) dot.remove();
  });
}

function unlockBox(id) {
  const s = hs(id), need = shardsNeeded(id), have = s.shards | 0;
  return h('div', { class: 'hx-unlock nl-panel' },
    h('div', { class: 'hx-unlock-t' }, '🔒 Kahraman kilitli'),
    h('div', { class: 'nl-bar gold hx-unlock-bar' }, h('div', { class: 'fill', style: `width:${Math.min(100, have / need * 100)}%` }), h('div', { class: 'label' }, `${have} / ${need} parça`)),
    h('div', { class: 'nl-sub' }, have >= need ? 'Yeterli parçan var! Kahramanı şimdi aç.' : `${need - have} parça daha gerekli. Parçalar: Hikâye bossları, Çoklu Evren Savaşları, Günlük Operasyonlar, sandıklar ve giriş ödülleri.`),
    actionBtn({ label: 'KAHRAMANI AÇ', cls: 'gold big', heroId: id, block: have >= need || canUnlock(id) ? null : `Yetersiz parça (${have}/${need})`, run: () => doUnlock(id, det.root, () => buildDetail()) }));
}

// ---------------------------------------------------------------- tabs
function renderTab() {
  const body = det.els.body; if (!body) return;
  det.tabObj?.dispose?.(); det.tabObj = null;
  body.textContent = '';
  const id = det.id;
  const fn = { seviye: tabLevel, yildiz: tabStars, kademe: tabTier, yetenek: tabSkills, ekipman: tabGear, kostum: tabCostume,
    agac: tabTalents, ustalik: tabMastery, guc: tabPower, kaynak: tabSources }[det.tab] || tabLevel;
  try { det.tabObj = fn(body, id) || null; } catch (e) { console.error('tab', det.tab, e); body.appendChild(h('div', { class: 'hx-why' }, 'Bu sekme yüklenemedi.')); }
}

/** Cost of up to n level-ups. Returns { cost, k (levels it buys), full (k == min(n, levels left)) }.
 *  For multi-level buttons it shrinks k to what the player can afford (min 2) so the button stays useful. */
function levelCostN(id, n) {
  const s = hs(id), lv = s.level || 1, cap = maxLevel(id);
  const left = Math.max(0, Math.min(n, cap - lv));
  const costFor = (k) => safe(() => P.levelUpCost?.(id, k), null) || (() => { let t = null; for (let i = 0; i < k; i++) t = addCost(t, E.levelCostAt(lv + i)); return t; })();
  if (n <= 1) return { cost: costFor(1), k: Math.min(left, 1) };
  let k = left;
  while (k > 2 && lackOf(costFor(k), id)) k--;
  return { cost: costFor(k), k };
}

function doLevel(id, n) {
  const before = hs(id).level || 1;
  let ok = false;
  try { ok = P.levelUp?.(id, n); } catch (e) { console.error(e); }
  let after = hs(id).level || 1;
  if (!ok && after === before && n > 1) { // fallback: step one by one while affordable
    for (let i = 0; i < n; i++) { let r = false; try { r = P.levelUp?.(id, 1); } catch (e) { } if (!r) break; }
    after = hs(id).level || 1;
  }
  if (after > before) { success(`+${after - before} SEVİYE!`); return true; }
  return false;
}

function tabLevel(body, id) {
  const s = hs(id), lv = s.level || 1, cap = maxLevel(id);
  const xpNeed = safe(() => P.xpToNext?.(id), null) ?? (E.xpToNextAt ? E.xpToNextAt(lv) : 100);
  const xp = s.xp | 0;
  body.appendChild(h('div', { class: 'hx-sec' },
    h('div', { class: 'hx-big' }, 'Seviye ', h('b', null, String(lv)), h('span', { class: 'hx-dim' }, ` / ${cap}`)),
    h('div', { class: 'hx-mini' }, `Kademe ${s.tier || 1} seviye sınırı: ${cap}`),
    h('div', { class: 'nl-bar hx-xpbar' }, h('div', { class: 'fill', style: `width:${lv >= cap ? 100 : Math.min(100, xp / Math.max(1, xpNeed) * 100)}%` }),
      h('div', { class: 'label' }, lv >= cap ? 'MAKS' : `TP ${fmt(xp)} / ${fmt(xpNeed)}`)),
    h('div', { class: 'nl-bar thin violet hx-capbar' }, h('div', { class: 'fill', style: `width:${lv / Math.max(cap, 1) * 100}%` })),
    h('div', { class: 'hx-mini' }, 'Savaşlar TP kazandırır. Biyo-Çip ve altınla anında seviye atlatabilirsin. Her seviye istatistikleri %8 artırır.')));
  if (lv >= cap) {
    body.appendChild(h('div', { class: 'hx-sec hx-capmsg' },
      h('div', null, (s.tier || 1) < TIER_MAX ? 'Seviye sınırına ulaşıldı! Sınırı aşmak için kademe yükselt.' : 'Maksimum seviyeye ulaşıldı.'),
      (s.tier || 1) < TIER_MAX ? h('button', { class: 'nl-btn gold small', onclick: () => { det.tab = 'kademe'; renderTab(); markTabs(); } }, 'Kademe Sekmesine Git') : null));
    return;
  }
  const one = levelCostN(id, 1), ten = levelCostN(id, 10);
  const row = h('div', { class: 'hx-btnrow' });
  row.appendChild(actionBtn({ label: 'Seviye Atla (+1)', cost: one.cost, heroId: id, run: () => doLevel(id, 1) }));
  if (ten.k > 1) row.appendChild(actionBtn({ label: `+${ten.k} Seviye`, cost: ten.cost, heroId: id, cls: 'gold', run: () => doLevel(id, ten.k) }));
  body.appendChild(row);
}

function starCost(id) { return safe(() => P.starUpCost?.(id), null) || E.STAR_COSTS?.[(hs(id).stars || 1) + 1] || null; }
function tierCost(id) { return safe(() => P.tierUpCost?.(id), null) || E.TIER_COSTS?.[(hs(id).tier || 1) + 1] || null; }

function tabStars(body, id) {
  const s = hs(id), st = s.stars || 1;
  const big = h('div', { class: 'hx-starbig' });
  for (let i = 1; i <= STAR_MAX; i++) big.appendChild(h('span', { class: 'hx-sb' + (i <= st ? ' on' : '') + (i === st + 1 ? ' next' : '') }, '★'));
  body.appendChild(h('div', { class: 'hx-sec' }, big, h('div', { class: 'hx-mini hx-center' }, `${st} / ${STAR_MAX} yıldız — her yıldız tüm istatistikleri %15 artırır`)));
  if (st >= STAR_MAX) { body.appendChild(h('div', { class: 'hx-sec hx-capmsg' }, 'Maksimum yıldıza ulaşıldı!')); return; }
  const cost = starCost(id);
  const nc = normCost(cost);
  const need = nc.shardMap[id] || nc.shards || safe(() => P.shardsNeeded?.(id), 0) || 0, have = s.shards | 0;
  body.appendChild(h('div', { class: 'hx-sec' },
    h('div', { class: 'hx-row' }, h('span', null, 'Kahraman parçası'), h('b', { class: have >= need ? 'hx-ok' : '' }, `${have} / ${need}`)),
    h('div', { class: 'nl-bar gold' }, h('div', { class: 'fill', style: `width:${need ? Math.min(100, have / need * 100) : 0}%` })),
    h('div', { class: 'hx-mini' }, 'Parçaları boss aşamaları, Çoklu Evren Savaşları ve sandıklardan topla.')));
  body.appendChild(actionBtn({ label: `${st + 1}. Yıldıza Yükselt`, cost, heroId: id, cls: 'gold', run: () => {
    const b = hs(id).stars || 1; let ok = false; try { ok = P.starUp?.(id); } catch (e) { console.error(e); }
    if (ok && (hs(id).stars || 1) > b) { success('★ YILDIZ YÜKSELDİ!', 'unlock'); return true; } return false;
  } }));
}

function tabTier(body, id) {
  const s = hs(id), t = s.tier || 1, lv = s.level || 1, cap = maxLevel(id);
  const chain = h('div', { class: 'hx-tiers' });
  for (let i = 1; i <= TIER_MAX; i++) {
    chain.appendChild(h('div', { class: 'hx-tier' + (i <= t ? ' on' : '') + (i === t + 1 ? ' next' : '') },
      h('b', null, i === 1 ? 'T1' : 'Tier-' + i), h('span', null, `Sv sınırı ${TIER_CAP[i] ?? '-'}`)));
  }
  body.appendChild(h('div', { class: 'hx-sec' }, chain, h('div', { class: 'hx-mini' }, 'Her kademe tüm istatistikleri %12 artırır ve seviye sınırını yükseltir.')));
  if (t >= TIER_MAX) { body.appendChild(h('div', { class: 'hx-sec hx-capmsg' }, 'En yüksek kademeye (Tier-4) ulaşıldı!')); return; }
  const cost = tierCost(id);
  const reqLv = cost?.level || cap;
  const lvOk = lv >= Math.min(reqLv, cap);
  body.appendChild(h('div', { class: 'hx-sec' },
    h('div', { class: 'hx-mini' }, `Tier-${t + 1} gereksinimleri:`),
    h('div', { class: 'hx-row' }, h('span', null, 'Seviye'), h('b', { class: lvOk ? 'hx-ok' : 'hx-bad' }, `${lv} / ${Math.min(reqLv, cap)}`)),
    !lvOk ? h('div', { class: 'hx-locknote' }, `🔒 Kilitli — önce seviye ${Math.min(reqLv, cap)} sınırına ulaş`) : null));
  body.appendChild(actionBtn({ label: `Tier-${t + 1}'e Yükselt`, cost, heroId: id, cls: 'gold', block: lvOk ? null : `Seviye ${Math.min(reqLv, cap)} gerekli`, run: () => {
    const b = hs(id).tier || 1; let ok = false; try { ok = P.tierUp?.(id); } catch (e) { console.error(e); }
    if (ok && (hs(id).tier || 1) > b) { success(`TIER-${b + 1}!`, 'unlock'); return true; } return false;
  } }));
}

function skillName(id, sk) {
  const s = hs(id); const cos = HERO[id]?.costumes?.find(c => c.id === (s.costume || 'base'));
  return cos?.skillNames?.[sk.id] || sk.name;
}

function tabSkills(body, id) {
  const hero = HERO[id], s = hs(id), lvls = s.skills || [1, 1, 1, 1];
  const skCap = E.skillCapAt ? E.skillCapAt(s.level || 1) : SKILL_MAX;
  body.appendChild(h('div', { class: 'hx-mini' }, `Yetenek seviyesi sınırı: ${skCap} (kahraman seviyesiyle artar)`));
  (hero.skills || []).forEach((sk, i) => {
    const lv = lvls[i] || 1, ult = !!sk.ult || i === 3;
    const cost = safe(() => P.skillUpCost?.(id, i), null) || (E.skillCostAt ? E.skillCostAt(lv, ult) : null);
    const card = h('div', { class: 'hx-skill nl-card' + (ult ? ' ult' : ''), style: `--sc:${sk.color || '#38e1ff'}` });
    const ico = iconEl(safe(() => Art.skillIcon?.(sk), '') || '', 'hx-skico');
    ico.appendChild(h('span', { class: 'hx-sklvb' }, String(lv)));
    card.appendChild(ico);
    card.appendChild(h('div', { class: 'hx-skinfo' },
      h('div', { class: 'hx-skname' }, skillName(id, sk), ult ? h('span', { class: 'nl-badge gold' }, 'NİHAİ') : null),
      h('div', { class: 'hx-skdesc' }, sk.desc || ''),
      h('div', { class: 'hx-skmeta' },
        SKILL_TYPE_TR[sk.type] ? h('span', { class: 'hx-sktype' }, SKILL_TYPE_TR[sk.type]) : null,
        skillElement(hero, sk) ? h('span', { class: 'hx-skel', style: `color:${elColor(skillElement(hero, sk))}` }, elementIconEl(skillElement(hero, sk), 'hx-eico sm'), elName(skillElement(hero, sk))) : null,
        h('span', null, `Bekleme ${r1(sk.cd ?? 0)} sn`), h('span', null, `Güç ×${r1(sk.power ?? 0)}`), h('span', { class: 'hx-sklv' }, `Sv ${lv}/${SKILL_MAX}`)),
      skPips(lv, skCap)));
    if (s.unlocked) {
      const block = lv >= SKILL_MAX ? 'Maksimum seviye' : (lv >= skCap ? `Kahraman seviyesi ${Math.max(1, (lv - 1) * 10)}+ gerekli` : null);
      card.appendChild(lv >= SKILL_MAX ? h('div', { class: 'hx-skmax' }, 'MAKS') : actionBtn({ label: 'Geliştir', cost, heroId: id, cls: ult ? 'gold small' : 'primary small', block, run: () => {
        let ok = false; try { ok = P.skillUp?.(id, i); } catch (e) { console.error(e); }
        if (ok) { success(`${skillName(id, sk)} Sv ${(hs(id).skills || [])[i] || lv + 1}`); return true; } return false;
      } }));
    }
    body.appendChild(card);
  });
  body.appendChild(styleSection(hero));
}
function skPips(lv, cap) {
  const p = h('div', { class: 'hx-skpips' });
  for (let i = 1; i <= SKILL_MAX; i++) p.appendChild(h('i', { class: i <= lv ? 'on' : (i <= cap ? 'can' : '') }));
  return p;
}

// ---------------------------------------------------------------- v2: combat style, voice
function skillElement(hero, sk) {
  let e = sk?.element;
  if (e === '{hero}' || !e) e = null;
  if (!e && sk?.fx) e = safe(() => EL.elementOfFx?.(sk.fx), null);
  return e && (elInfo(e) || HD.ELEMENT_NAMES?.[e]) ? e : null;
}
function hitText(hit) {
  if (!hit) return '';
  const parts = [ANIM_TR[hit.anim] || hit.anim || 'Darbe', `×${r1(hit.dmg ?? 1)} hasar`, `${r1(hit.range ?? 2)} m menzil`];
  if (hit.proj) parts.push(PROJ_TR[hit.proj.kind] || 'mermi');
  else if (hit.arc) parts.push(`${Math.round(hit.arc)}° yay`);
  if (hit.knock) parts.push(hit.knock >= 5 ? 'güçlü savurma' : 'savurma');
  return parts.join(' · ');
}
/** "Savaş Tarzı": combo, heavy (hold attack), air attack and movement abilities. */
function styleSection(hero) {
  const sec = h('div', { class: 'hx-sec hx-style' }, h('div', { class: 'hx-subh' }, 'Savaş Tarzı'));
  const combo = hero.basic?.combo || [];
  if (combo.length) sec.appendChild(h('div', { class: 'hx-srow' }, h('span', { class: 'k' }, 'Kombo'),
    h('span', { class: 'v' }, `${combo.length} vuruş: ` + combo.map(x => `×${r1(x.dmg ?? 1)}`).join(' → '))));
  if (hero.heavy) sec.appendChild(h('div', { class: 'hx-srow' }, h('span', { class: 'k' }, 'Ağır Saldırı'),
    h('span', { class: 'v' }, hitText(hero.heavy), h('span', { class: 'hx-dim' }, ' (saldırıyı basılı tut)'))));
  if (hero.air) sec.appendChild(h('div', { class: 'hx-srow' }, h('span', { class: 'k' }, 'Hava Saldırısı'), h('span', { class: 'v' }, hitText(hero.air), h('span', { class: 'hx-dim' }, ' (zıplarken saldır)'))));
  const mv = hero.move || {};
  const chips = h('div', { class: 'hx-moves' });
  for (const [k, t, ico] of MOVE_TR) if (k in mv || k !== 'doubleJump') chips.appendChild(h('span', { class: 'hx-move' + (mv[k] ? ' on' : ''), title: mv[k] ? 'Var' : 'Yok' }, ico + ' ' + t + (mv[k] ? '' : ' ✕')));
  sec.appendChild(h('div', { class: 'hx-srow' }, h('span', { class: 'k' }, 'Hareket'), chips));
  return sec;
}

function voicePreview(id) {
  const hero = HERO[id]; if (!hero) return;
  const L = safe(() => hero.lines, null) || {};
  const pool = [...(L.intro || []), ...(L.victory || []), ...(L.ult || [])].filter(x => typeof x === 'string' && x);
  det.voiceN = (det.voiceN || 0) + 1;
  const text = pool.length ? pool[(det.voiceN - 1) % pool.length] : `${hero.name}, göreve hazır!`;
  const v = VO.voice || VO.default || null;
  sfx('ui_click');
  if (!v || typeof v.say !== 'function') { toast('Ses sistemi şu an kullanılamıyor.', 'err'); return; }
  if (v.enabled === false) toast('Sesler kapalı — Ayarlar\'dan açabilirsin.');
  try { AU.audio?.init?.(); } catch (e) { }
  const view = det.els.view;
  let bub = null;
  if (view) { view.querySelector?.('.hx-say')?.remove?.(); bub = h('div', { class: 'hx-say' }, h('b', null, hero.name + ': '), '“' + text + '”'); view.appendChild(bub); }
  const done = () => { setTimeout(() => bub?.remove?.(), 900); };
  try {
    const r = v.say(hero, text, { expr: 'smile', pitch: hero.voice?.pitch, rate: hero.voice?.rate, profile: hero.voice, name: hero.name, heroId: id });
    if (r && typeof r.then === 'function') r.then(done, done); else setTimeout(done, 2600);
  } catch (e) { console.warn('voice.say', e); done(); }
  return text;
}

// ---------------------------------------------------------------- v2: talents ("Yetenek Ağacı")
function talentTreeOf(id) {
  const t = safe(() => P.talentInfo?.(id)?.tree, null) || safe(() => TL.talentTree?.(id), null) || safe(() => P.talentTree?.(id), null);
  return t && Array.isArray(t.nodes) && t.nodes.length ? t : null;
}
function learnedOf(id, tree) {
  const v = safe(() => P.learnedTalents?.(id), null);
  let arr = v instanceof Set ? [...v] : Array.isArray(v) ? v : (Array.isArray(hs(id).talents) ? hs(id).talents : []);
  if (tree && TL.validLearned) arr = safe(() => TL.validLearned(tree, arr), arr);
  return new Set(arr);
}
/** → { free, total, spent } or null */
function talentPts(id) {
  if (!hs(id).unlocked) return null;
  const tree = talentTreeOf(id); if (!tree) return null;
  const info = safe(() => P.talentInfo?.(id), null);
  if (info && typeof info.free === 'number') return { free: Math.max(0, info.free | 0), total: info.total ?? null, spent: info.spent | 0, resetCost: info.resetCost || null };
  const learned = [...learnedOf(id, tree)];
  const spent = safe(() => TL.spentPoints?.(tree, learned), null) ?? learned.reduce((s, nid) => s + (tree.nodes.find(n => n.id === nid)?.cost || 0), 0);
  let free = safe(() => P.talentPoints?.(id), null);
  if (free && typeof free === 'object') free = free.free ?? free.available ?? null;
  let total = null;
  const mlv = masteryOf(id)?.lv || 0;
  const earned = safe(() => TL.talentPointsFor?.(hs(id).level || 1, (E.MASTERY_TALENT_POINTS?.[mlv] ?? mlv)), null);
  if (typeof free !== 'number') { if (earned == null) return null; free = Math.max(0, earned - spent); total = earned; }
  else total = free + spent;
  return { free: Math.max(0, free | 0), total, spent };
}
function talentBlock(id, tree, node, learned, pts) {
  if (!hs(id).unlocked) return 'Kahraman kilitli — ağaç kahramanı açınca kullanılabilir.';
  if (learned.has(node.id)) return 'Bu yetenek zaten öğrenildi.';
  if (typeof P.learnTalent !== 'function') return 'Yetenek ağacı sistemi yüklenemedi.';
  const r = safe(() => P.canLearnTalent?.(id, node.id), undefined);
  if (r === true) return null;
  if (typeof r === 'string') return r || null;
  if (r && typeof r === 'object') return r.ok ? null : (r.reason || 'Öğrenilemez.');
  if (r === false) return safe(() => P.lastError?.(), '') || 'Öğrenilemez.';
  const c = safe(() => TL.canLearn?.(tree, [...learned], node.id, pts?.free ?? 0), null);
  if (c) return c.ok ? null : c.reason;
  const miss = (node.req || []).filter(x => !learned.has(x));
  if (miss.length) return 'Önce önceki düğümü öğren.';
  if ((pts?.free ?? 0) < (node.cost || 1)) return 'Yetersiz yetenek puanı.';
  return null;
}
function resetCostOf(id, spent, pts) {
  return pts?.resetCost || safe(() => P.talentResetCostOf?.(spent), null) || safe(() => E.talentResetCost?.(spent), null) || TL.TALENT_RESET_COST || null;
}
/** talentBonus(id) → "Can +120 · Saldırı +35 · Güç +410" (absolute deltas from progression) */
function talentBonusText(id) {
  const tb = safe(() => P.talentBonus?.(id), null);
  if (!tb || typeof tb !== 'object') return '';
  const src = tb.stat && typeof tb.stat === 'object' ? tb.stat : tb;
  const out = [];
  for (const k of ['hp', 'atk', 'def', 'crit', 'spd', 'power']) {
    const v = +src[k]; if (!v) continue;
    out.push(`${STAT_TR[k] || k} +${k === 'crit' ? '%' + r1(v) : k === 'spd' ? r1(v) : (Math.abs(v) < 1 ? '%' + Math.round(v * 100) : fmt(v))}`);
  }
  return out.join(' · ');
}
function effectTag(e) {
  if (!e) return '';
  if (e.special) return 'ÖZEL';
  if (e.skillMult) return e.skillMult.idx === 3 ? 'ULTİ' : 'YETENEK';
  if (e.element) return 'ELEMENT';
  if (e.trait) return 'ÖZELLİK';
  if (e.stat) return Object.keys(e.stat).map(k => (STAT_TR[k] || k).toUpperCase()).join('+');
  return '';
}

function tabTalents(body, id) {
  const tree = talentTreeOf(id);
  if (!tree) { body.appendChild(h('div', { class: 'hx-sec hx-capmsg' }, 'Yetenek ağacı şu an yüklenemedi.')); return; }
  const owned = !!hs(id).unlocked;
  const learned = learnedOf(id, tree), pts = talentPts(id);
  const spent = pts?.spent ?? 0;
  const head = h('div', { class: 'hx-sec hx-thead' },
    h('div', { class: 'hx-tpts' }, h('span', null, 'Yetenek Puanı'), h('b', null, owned ? String(pts?.free ?? 0) : '-'), pts?.total != null ? h('span', { class: 'hx-dim' }, ` / toplam ${pts.total}`) : null),
    h('div', { class: 'hx-mini' }, `${learned.size} / ${tree.nodes.length} düğüm öğrenildi · Her 5 kahraman seviyesi ve ustalık seviyeleri puan verir.`));
  body.appendChild(head);
  // talentBonus summary (real numbers from progression when present)
  const tbt = owned && learned.size ? talentBonusText(id) : '';
  if (tbt) head.appendChild(h('div', { class: 'hx-mini hx-tbon' }, 'Ağaç bonusu: ', h('b', null, tbt)));
  // graph: one column per branch, tiers top → bottom
  const graph = h('div', { class: 'hx-tgraph' });
  const branches = (tree.branches || []).length ? tree.branches : [...new Set(tree.nodes.map(n => n.branch))].map((b, i) => ({ id: b, name: 'Dal ' + (i + 1) }));
  if (!det.talentSel || !tree.nodes.some(n => n.id === det.talentSel)) {
    det.talentSel = (tree.nodes.find(n => !learned.has(n.id) && !talentBlock(id, tree, n, learned, pts)) || tree.nodes.find(n => !learned.has(n.id)) || tree.nodes[0]).id;
  }
  for (const b of branches) {
    const nodes = tree.nodes.filter(n => n.branch === b.id).sort((a, c) => (a.tier || 0) - (c.tier || 0));
    const cnt = nodes.filter(n => learned.has(n.id)).length;
    const colEl = h('div', { class: 'hx-tcol', style: `--bc:${b.color || '#38e1ff'}` },
      h('div', { class: 'hx-tbr', title: b.desc || '' }, h('b', null, b.name), h('span', null, `${cnt}/${nodes.length}`)));
    nodes.forEach((n, i) => {
      const on = learned.has(n.id), block = on ? null : talentBlock(id, tree, n, learned, pts);
      const st = on ? 'on' : (!block ? 'can' : ((n.req || []).every(r => learned.has(r)) ? 'near' : 'off'));
      if (i) colEl.appendChild(h('div', { class: 'hx-tlink' + (on ? ' on' : '') }));
      colEl.appendChild(h('button', { class: `hx-tnode ${st}` + (det.talentSel === n.id ? ' sel' : '') + (n.effect?.special ? ' cap' : ''), title: n.name,
        onclick: () => { det.talentSel = n.id; sfx('ui_click'); renderTab(); } },
        h('span', { class: 'hx-ttier' }, 'K' + n.tier), h('span', { class: 'hx-tname' }, n.name), h('span', { class: 'hx-ttag' }, on ? '✓' : effectTag(n.effect))));
    });
    graph.appendChild(colEl);
  }
  body.appendChild(graph);
  // selected node
  const n = tree.nodes.find(x => x.id === det.talentSel);
  if (n) {
    const b = branches.find(x => x.id === n.branch);
    const on = learned.has(n.id), block = on ? null : talentBlock(id, tree, n, learned, pts);
    const box = h('div', { class: 'hx-tsel nl-panel', style: `--bc:${b?.color || '#38e1ff'}` },
      h('div', { class: 'hx-tsel-h' }, h('b', null, n.name), h('span', { class: 'nl-badge' + (on ? ' cyan' : '') }, on ? 'ÖĞRENİLDİ' : `${n.cost || 1} puan`)),
      h('div', { class: 'hx-mini' }, `${b?.name || ''} · Kademe ${n.tier}`),
      h('div', { class: 'hx-tsel-d' }, n.desc || ''));
    if (!on && owned) box.appendChild(actionBtn({ label: 'Öğren', cls: 'primary', heroId: id, block, run: () => {
      const before = learnedOf(id, tree).size; let r = false;
      try { r = P.learnTalent(id, n.id); } catch (e) { console.error(e); }
      const ok = learnedOf(id, talentTreeOf(id) || tree).has(n.id) || (r && r !== false && r?.ok !== false && learnedOf(id, tree).size > before);
      if (ok) { success(`${n.name} öğrenildi!`, 'levelup'); renderStats(); renderTab(); return true; }
      if (r && typeof r === 'object' && r.reason) toast(r.reason, 'err');
      return false;
    } }));
    else if (!owned) box.appendChild(h('div', { class: 'hx-why' }, 'Ağaç, kahramanı açınca kullanılabilir.'));
    body.appendChild(box);
  }
  // reset
  if (owned && learned.size && typeof P.resetTalents === 'function') {
    const cost = resetCostOf(id, spent, pts);
    body.appendChild(h('div', { class: 'hx-sec' }, actionBtn({ label: 'Ağacı Sıfırla (puanlar geri gelir)', cls: 'danger', cost, heroId: id, run: () => {
      const doIt = () => {
        let r = false; try { r = P.resetTalents(id); } catch (e) { console.error(e); }
        if (r && learnedOf(id, tree).size === 0) { sfx('ui_buy'); toast('Yetenek ağacı sıfırlandı.'); renderStats(); renderTab(); }
        else { sfx('ui_error'); toast(safe(() => P.lastError?.(), '') || 'Sıfırlanamadı.', 'err'); }
      };
      const c = safe(() => Shell.confirm?.(`${HERO[id]?.name || ''} yetenek ağacı sıfırlansın mı? Harcanan ${spent} puan geri verilir.`), null);
      if (c && typeof c.then === 'function') c.then(y => { if (y) doIt(); }); else doIt();
      return true;
    } })));
  }
}

// ---------------------------------------------------------------- v2: mastery ("Ustalık")
function masteryOf(id) {
  const m = safe(() => P.mastery?.(id), null);
  if (m && typeof m === 'object') return { lv: m.lv ?? m.level ?? 0, xp: m.xp ?? 0, next: m.next ?? null, cur: m.cur, need: m.need, statPct: m.statPct, max: m.max ?? E.MASTERY_MAX ?? 10, title: m.title || null, raw: m };
  const s = hs(id).mastery;
  if (s && typeof s === 'object') { const lv = s.lv | 0; return { lv, xp: s.xp | 0, next: E.MASTERY_XP?.[lv + 1] ?? null, max: E.MASTERY_MAX ?? 10 }; }
  return null;
}
function masteryRewardText(id, r) {
  if (!r) return '';
  const out = [], hero = HERO[id];
  if (r.text) return r.text;
  if (r.title) out.push(`Unvan «${String(r.title).replace('{name}', hero?.name || '')}»`);
  if (r.gizli) {
    const cos = safe(() => (hero.costumes || []).find(c => c.tier === 'gizli' && c.unlock?.mastery), null);
    out.push(cos ? `Gizli kostüm «${cos.name}»` : 'Gizli kostüm (varsa)');
  }
  if (r.selfShards) out.push(`${r.selfShards} ${hero?.name || ''} parçası`);
  const rest = { ...r }; for (const k of ['title', 'gizli', 'selfShards', 'text']) delete rest[k];
  const d = Object.keys(rest).length ? safe(() => P.describeRewards?.(rest), '') : '';
  if (Array.isArray(d) && d.length) out.push(d.map(x => (typeof x === 'string' ? x : `${fmt(x.amount || 1)} ${x.name || ''}`.trim())).join(' · '));
  else if (typeof d === 'string' && d) out.push(d);
  else {
    if (rest.gold) out.push(`${fmt(rest.gold)} altın`);
    if (rest.crystals) out.push(`${fmt(rest.crystals)} kristal`);
    for (const k in rest.items || {}) out.push(`${rest.items[k]} ${itemName(k)}`);
  }
  return out.filter(Boolean).join(' · ');
}
function tabMastery(body, id) {
  const m = masteryOf(id);
  const hero = HERO[id];
  if (!m) { body.appendChild(h('div', { class: 'hx-sec hx-capmsg' }, 'Ustalık bilgisi şu an yüklenemedi.')); return; }
  const max = m.max || 10, lv = Math.min(max, m.lv | 0);
  const prevXp = E.MASTERY_XP?.[lv] ?? 0;
  const atMax = lv >= max || m.next == null;
  const pips = h('div', { class: 'hx-mpips' });
  for (let i = 1; i <= max; i++) pips.appendChild(h('span', { class: 'hx-mpip' + (i <= lv ? ' on' : '') + (i === lv + 1 ? ' next' : '') }, String(i)));
  // `next` = cumulative XP of the next level (MASTERY_XP); if a peer reports "XP still needed" (≤ xp) show that instead
  const cumulative = m.next != null && m.next > m.xp;
  const span = Math.max(1, m.need ?? ((m.next ?? prevXp) - prevXp)), into = Math.max(0, m.cur ?? (m.xp - prevXp));
  body.appendChild(h('div', { class: 'hx-sec' },
    h('div', { class: 'hx-big' }, 'Ustalık ', h('b', null, String(lv)), h('span', { class: 'hx-dim' }, ` / ${max}`)),
    m.title || m.raw?.title ? h('div', { class: 'hx-mini' }, 'Unvan: ', h('b', null, String(m.title || m.raw.title))) : null,
    pips,
    h('div', { class: 'nl-bar violet hx-xpbar' }, h('div', { class: 'fill', style: `width:${atMax ? 100 : Math.min(100, (cumulative ? into / span : m.xp / Math.max(1, m.xp + (m.next || 1))) * 100)}%` }),
      h('div', { class: 'label' }, atMax ? 'MAKS' : (cumulative ? `${fmt(into)} / ${fmt(span)} UXP` : `${fmt(m.xp)} UXP · ${fmt(m.next)} kaldı`))),
    m.statPct ? h('div', { class: 'hx-mini' }, 'Ustalık bonusu: ', h('b', { class: 'hx-ok' }, `Can/Saldırı/Savunma +%${Math.round(m.statPct * 100)}`)) : null,
    h('div', { class: 'hx-mini' }, `${hero?.name || 'Bu kahraman'} takımdayken kazanılan her savaş ustalık puanı verir (galibiyet ve yıldızlar daha çok). Her ustalık seviyesi can/saldırı/savunmayı %1 artırır ve yetenek puanı kazandırır.`)));
  const track = safe(() => P.masteryTrack?.(id), null);
  const rows = [];
  if (Array.isArray(track) && track.length) {
    for (const t of track) {
      if (!t) continue; const l = t.lv ?? t.level; if (!l) continue;
      let text = t.text || t.desc || '';
      if (!text && Array.isArray(t.items) && t.items.length) {
        text = t.items.map(x => (x.kind === 'title' || x.kind === 'costume' ? x.name + (x.kind === 'costume' ? ' (gizli kostüm)' : '') : `${fmt(x.amount || 1)} ${x.name}`)).join(' · ');
        if (t.talentPoints) text += ` · +${t.talentPoints} yetenek puanı`;
      }
      if (!text) text = masteryRewardText(id, t.reward || t.rewards || t);
      rows.push({ lv: l, text, got: t.reached ?? t.claimed ?? t.got ?? (l <= lv) });
    }
  } else if (Array.isArray(E.MASTERY_REWARDS)) {
    E.MASTERY_REWARDS.forEach((r, l) => { if (l && r) rows.push({ lv: l, text: masteryRewardText(id, r), got: l <= lv }); });
  }
  if (rows.length) {
    const sec = h('div', { class: 'hx-sec' }, h('div', { class: 'hx-subh' }, 'Seviye Ödülleri'));
    for (const r of rows) sec.appendChild(h('div', { class: 'hx-mrow' + (r.got ? ' got' : '') + (r.lv === lv + 1 ? ' next' : '') },
      h('span', { class: 'hx-mlv' }, String(r.lv)), h('span', { class: 'hx-mtx' }, r.text || '—'), h('span', { class: 'hx-mst' }, r.got ? '✓' : '🔒')));
    body.appendChild(sec);
  }
}

// ---------------------------------------------------------------- v2: power breakdown ("Güç")
function powerSteps(id) {
  const pb = safe(() => P.powerBreakdown?.(id), null);
  if (Array.isArray(pb) && pb.length) return pb.map(x => ({ label: x.label || x.name, v: Math.round(x.value ?? x.v ?? 0) }));
  if (typeof P.heroStats !== 'function') return null;
  const s = hs(id), own = !!s.unlocked;
  const pw = (o) => safe(() => P.heroStats(id, o)?.power, null);
  const base = { level: 1, stars: 1, tier: 1, gear: false, costume: 'base', skills: [1, 1, 1, 1], mastery: 0, talents: false };
  const lv = own ? (s.level || 1) : 1, st = own ? (s.stars || 1) : (safe(() => P.heroStats(id).stars, 1) || 1), tier = own ? (s.tier || 1) : 1;
  const chain = [
    ['Temel (pasif dahil)', base],
    ['Seviye ' + lv, { ...base, level: lv }],
    [st + ' yıldız', { ...base, level: lv, stars: st }],
    ['Kademe ' + tier, { ...base, level: lv, stars: st, tier }],
    ['Yetenek seviyeleri', { ...base, level: lv, stars: st, tier, skills: own ? (s.skills || [1, 1, 1, 1]) : [1, 1, 1, 1] }],
    ['Kostüm bonusu', { ...base, level: lv, stars: st, tier, skills: own ? (s.skills || [1, 1, 1, 1]) : [1, 1, 1, 1], costume: own ? (s.costume || 'base') : 'base' }],
  ];
  const out = []; let prev = 0;
  for (const [label, o] of chain) { const v = pw(o); if (v == null) return null; out.push({ label, v: v - prev }); prev = v; }
  if (own) {
    const full = { level: lv, stars: st, tier, skills: s.skills || [1, 1, 1, 1], costume: s.costume || 'base' };
    const g = pw({ ...full, mastery: 0, talents: false }); if (g != null) { out.push({ label: 'Ekipman', v: g - prev }); prev = g; }
    const m = pw({ ...full, talents: false }); if (m != null) { out.push({ label: 'Ustalık', v: m - prev }); prev = m; }
  }
  const total = powerOf(id);
  if (total - prev) out.push({ label: own ? 'Yetenek ağacı' : 'Diğer', v: total - prev });
  return out;
}
function tabPower(body, id) {
  const steps = powerSteps(id), total = powerOf(id);
  body.appendChild(h('div', { class: 'hx-sec' }, h('div', { class: 'hx-big' }, 'Toplam Güç ', h('b', { class: 'hx-gold' }, fmtN(total))),
    !hs(id).unlocked ? h('div', { class: 'hx-mini' }, 'Kilitli kahraman: açılış yıldızıyla 1. seviyedeki değerler.') : null));
  if (!steps) { body.appendChild(h('div', { class: 'hx-mini' }, 'Güç dökümü hesaplanamadı.')); return; }
  const maxV = Math.max(1, ...steps.map(x => Math.abs(x.v)));
  const sec = h('div', { class: 'hx-sec hx-pbreak' });
  for (const x of steps) sec.appendChild(h('div', { class: 'hx-prow' + (x.v ? '' : ' zero') },
    h('span', { class: 'k' }, x.label), h('div', { class: 'hx-pbar' }, h('div', { class: 'fill', style: `width:${Math.max(0, x.v) / maxV * 100}%` })),
    h('span', { class: 'v' }, (x.v > 0 && x !== steps[0] ? '+' : '') + fmtN(x.v))));
  body.appendChild(sec);
  // stat comparison: level-1 base vs now
  const b = safe(() => P.heroStats?.(id, { level: 1, stars: 1, tier: 1, gear: false, costume: 'base', skills: [1, 1, 1, 1], mastery: 0, talents: false }), null) || HERO[id]?.base;
  const now = stats(id);
  if (b) {
    const tbl = h('div', { class: 'hx-sec hx-scmp' }, h('div', { class: 'hx-subh' }, 'İstatistikler (temel → şimdi)'));
    for (const k of ['hp', 'atk', 'def', 'crit', 'spd']) tbl.appendChild(h('div', { class: 'hx-row' }, h('span', null, STAT_TR[k]),
      h('span', null, h('span', { class: 'hx-dim' }, fmtStat(k, b[k])), ' → ', h('b', { class: (now[k] > b[k] ? 'hx-ok' : '') }, fmtStat(k, now[k])))));
    body.appendChild(tbl);
  }
  body.appendChild(h('div', { class: 'hx-mini' }, 'Güç; can, saldırı, savunma, kritik, hız ve yetenek seviyelerinden hesaplanır. Seviye, yıldız, kademe, ekipman, ustalık ve yetenek ağacı onu yükseltir.'));
}

// ---------------------------------------------------------------- v2: shard sources ("Kaynaklar")
function tabSources(body, id) {
  const s = hs(id), owned = !!s.unlocked, hero = HERO[id];
  const have = s.shards | 0;
  let need, label;
  if (!owned) { need = shardsNeeded(id); label = 'Açmak için'; }
  else if ((s.stars || 1) < STAR_MAX) { const nc = normCost(starCost(id)); need = nc.shardMap[id] || nc.shards || 0; label = `${(s.stars || 1) + 1}. yıldız için`; }
  else { need = 0; label = 'Maksimum yıldız'; }
  body.appendChild(h('div', { class: 'hx-sec' },
    h('div', { class: 'hx-row' }, h('span', null, `Parça · ${label}`), h('b', { class: need && have >= need ? 'hx-ok' : '' }, need ? `${fmtN(have)} / ${fmtN(need)}` : fmtN(have))),
    need ? h('div', { class: 'nl-bar gold' }, h('div', { class: 'fill', style: `width:${Math.min(100, have / Math.max(1, need) * 100)}%` })) : null));
  let src = safe(() => P.shardSources?.(id), null);
  if (!Array.isArray(src) || !src.length) src = hero?.gen
    ? ['Çağrı Kapısı', 'Sınıf parça sandıkları', 'Görev ve keşif ödülleri']
    : ['Hikâye boss aşamaları', 'Çoklu Evren Savaşları', 'Günlük Operasyonlar (parça koşusu)', 'Mağaza parça kutuları'];
  const sec = h('div', { class: 'hx-sec' }, h('div', { class: 'hx-subh' }, 'Parça Kaynakları'));
  const list = h('ul', { class: 'hx-srcs' });
  for (const x of src) {
    const text = typeof x === 'string' ? x : (x?.text || x?.name || x?.desc || '');
    if (text) list.appendChild(h('li', null, text));
  }
  sec.appendChild(list);
  if (src.some(x => /Çağrı/.test(typeof x === 'string' ? x : x?.text || ''))) {
    sec.appendChild(h('button', { class: 'nl-btn gold small hx-gosummon', onclick: () => { sfx('ui_click'); go('summon', { heroId: id }); } }, 'Çağrı Kapısı\'na Git'));
  }
  body.appendChild(sec);
  if (!owned) body.appendChild(h('div', { class: 'hx-mini' }, `Nadirlik: ${rarName(hero?.rarity)} · ${fmtN(need)} parça toplayınca kahramanı açabilirsin.`));
}

// ---------------------------------------------------------------- gear
function gearDef(g) { return (P.GEAR_DEFS || E.GEAR_DEFS || {})[g?.id] || null; }
function gearStatsOf(g) { return safe(() => P.gearStats?.(g.uid), null) || gearDef(g)?.stats || {}; }
function gearByUid(uid) { return (getS().inventory?.gear || []).find(g => g.uid === uid) || null; }
function gearOwner(uid) {
  const H = getS().heroes || {};
  for (const hid in H) for (const sl in (H[hid].gear || {})) if (H[hid].gear[sl] === uid) return hid;
  return null;
}
function gearScore(g) { const st = gearStatsOf(g); return (st.atk || 0) * 2 + (st.def || 0) * 1.5 + (st.hp || 0) * 0.1 + (st.crit || 0) * 20 + (st.spd || 0) * 10; }
/** flat stat line (gear stats are flat values; crit in percentage points) */
function statLine(st) {
  const out = [];
  for (const k in st || {}) if (st[k]) out.push(`${STAT_TR[k] || k} +${k === 'crit' ? '%' + Math.round(st[k] * 10) / 10 : (k === 'spd' ? Math.round(st[k] * 10) / 10 : fmt(st[k]))}`);
  return out.join(' · ');
}
const gearLine = (g) => statLine(gearStatsOf(g));
function gearIconEl(g, def) {
  const ic = (def && safe(() => Art.gearIcon?.(def.slot, def.rarity), null)) || def?.icon || SLOT_ICO[def?.slot] || '◆';
  return iconEl(ic, 'hx-gico');
}

function tabGear(body, id) {
  const s = hs(id), eq = s.gear || {};
  let total = {};
  const slots = h('div', { class: 'hx-slots' });
  for (const sl of SLOTS) {
    const g = eq[sl] ? gearByUid(eq[sl]) : null, def = gearDef(g);
    if (g) for (const [k, v] of Object.entries(gearStatsOf(g))) total[k] = (total[k] || 0) + v;
    const rc = E.RARITY_COLORS?.[def?.rarity] || '#8aa0bf';
    slots.appendChild(h('div', { class: 'hx-slot nl-card' + (det.gearSlot === sl ? ' selected' : '') + (g ? '' : ' empty'), style: `--rc:${rc}`, onclick: () => { det.gearSlot = det.gearSlot === sl ? null : sl; sfx('ui_click'); renderTab(); } },
      h('div', { class: 'hx-slot-ico' }, g ? gearIconEl(g, def) : (SLOT_ICO[sl] || '+')),
      h('div', { class: 'hx-slot-t' }, SLOT_TR[sl]),
      h('div', { class: 'hx-slot-n' }, g ? `${def?.name || g.id} +${g.lvl | 0}` : 'Boş'),
      g ? h('div', { class: 'hx-slot-s' }, gearLine(g)) : h('div', { class: 'hx-slot-s hx-dim' }, 'Takmak için dokun')));
  }
  body.appendChild(slots);
  body.appendChild(h('div', { class: 'hx-mini hx-geartot' }, 'Ekipman bonusu: ', h('b', null, statLine(total) || 'yok')));
  if (!det.gearSlot) { body.appendChild(h('div', { class: 'hx-mini' }, 'Bir yuvaya dokunarak envanterdeki ekipmanları gör, tak veya çıkar.')); return; }
  const sl = det.gearSlot, curUid = eq[sl] || null;
  const sec = h('div', { class: 'hx-sec' }, h('div', { class: 'hx-subh' }, `${SLOT_TR[sl]} seç`));
  if (curUid) sec.appendChild(h('button', { class: 'nl-btn danger small hx-unequip', onclick: () => {
    let ok = false; try { ok = P.unequip?.(id, sl); } catch (e) { console.error(e); }
    if (ok !== false && !hs(id).gear?.[sl]) { sfx('ui_click'); toast(`${SLOT_TR[sl]} çıkarıldı`); renderStats(); renderTab(); } else { sfx('ui_error'); toast('Çıkarılamadı', 'err'); }
  } }, 'Çıkar'));
  const list = (getS().inventory?.gear || []).filter(g => gearDef(g)?.slot === sl).sort((a, b) => gearScore(b) - gearScore(a));
  if (!list.length) sec.appendChild(h('div', { class: 'hx-mini' }, 'Bu yuva için ekipmanın yok. Ekipmanlar savaşlardan, sandıklardan ve mağazadan gelir.'));
  for (const g of list) {
    const def = gearDef(g), owner = gearOwner(g.uid), mine = g.uid === curUid;
    const rc = E.RARITY_COLORS?.[def?.rarity] || '#8aa0bf';
    sec.appendChild(h('div', { class: 'hx-gear' + (mine ? ' mine' : ''), style: `--rc:${rc}` },
      gearIconEl(g, def),
      h('div', { class: 'hx-gear-i' },
        h('div', { class: 'hx-gear-n' }, `${def?.name || g.id} +${g.lvl | 0}`, h('span', { class: 'hx-rar' }, ' ' + (E.RARITY_NAMES?.[def?.rarity] || ''))),
        h('div', { class: 'hx-gear-s' }, gearLine(g)),
        owner && !mine ? h('div', { class: 'hx-gear-o' }, `${HERO[owner]?.name || owner} kullanıyor`) : null),
      mine ? h('span', { class: 'nl-badge cyan' }, 'TAKILI') : h('button', { class: 'nl-btn primary small', onclick: () => {
        let ok = false; try { ok = P.equip?.(id, sl, g.uid); } catch (e) { console.error(e); }
        if (ok !== false && hs(id).gear?.[sl] === g.uid) { success(`${def?.name || 'Ekipman'} takıldı`, 'ui_buy'); renderTab(); } else { sfx('ui_error'); toast('Takılamadı', 'err'); }
      } }, owner ? 'Al ve Tak' : 'Tak')));
  }
  body.appendChild(sec);
}

function tabCostume(body, id) {
  const p = costumePanel(body, id);
  return { dispose: () => p?.dispose?.() };
}

reg('hero', { title: (p) => HERO[p?.id]?.name || 'Kahraman', bg: 'detail', mount: (c, p) => mountDetail(c, p || {}), unmount: unmountDetail });

// ================================================================ LAB
const lab = { root: null, unsubs: [] };
function renderLab() {
  const root = lab.root; if (!root) return;
  root.textContent = '';
  const list = HERO_LIST.filter(x => hs(x.id).unlocked).sort((a, b) => powerOf(b.id) - powerOf(a.id));
  const team = (getS().team || []).filter(Boolean);
  const tp = safe(() => P.teamPower?.(team), null) ?? team.reduce((a, id) => a + powerOf(id), 0);
  root.appendChild(h('div', { class: 'hx-colhead' },
    h('div', null, h('div', { class: 'nl-title' }, 'LABORATUVAR'), h('div', { class: 'nl-sub' }, 'Kahramanlarını geliştir: seviye, yıldız, kademe, yetenek ve ekipman.')),
    h('div', { class: 'hx-teampow' }, h('span', null, 'Takım Gücü'), h('b', null, fmt(tp)))));
  const ids = list.map(x => x.id);
  const wrap = h('div', { class: 'nl-scroll hx-gridwrap' });
  const rows = h('div', { class: 'hx-labrows' });
  if (!list.length) rows.appendChild(h('div', { class: 'nl-sub hx-empty' }, 'Henüz açılmış kahraman yok.'));
  for (const hero of list) {
    const id = hero.id, s = hs(id);
    const flags = [];
    if (tabHasAction(id, 'seviye')) flags.push(['Seviye', 'cyan']);
    if (tabHasAction(id, 'yildiz')) flags.push(['Yıldız', 'gold']);
    if (tabHasAction(id, 'kademe')) flags.push(['Kademe', 'gold']);
    rows.appendChild(h('div', { class: 'nl-card hx-labrow', style: `--fc:${factionColor(hero)}`, onclick: () => { sfx('ui_click'); go('hero', { id, tab: 'seviye', list: ids }); } },
      portraitEl(id, s.costume || 'base', 'hx-lab-por'),
      h('div', { class: 'hx-lab-i' },
        h('div', { class: 'hx-lab-n' }, hero.name, team.includes(id) ? h('span', { class: 'nl-badge cyan' }, 'TAKIM') : null),
        h('div', { class: 'hx-lab-m' }, starsEl(s.stars || 1, STAR_MAX, 'sm'), h('span', null, `Sv ${s.level || 1}/${maxLevel(id)}`), h('span', { class: 'nl-badge' + ((s.tier || 1) > 1 ? ' gold' : '') }, 'T' + (s.tier || 1))),
        flags.length ? h('div', { class: 'hx-lab-f' }, ...flags.map(([t, c]) => h('span', { class: 'nl-badge ' + c }, '▲ ' + t))) : null),
      h('div', { class: 'hx-lab-p' }, h('span', null, 'GÜÇ'), h('b', null, fmt(powerOf(id))))));
  }
  wrap.appendChild(rows); root.appendChild(wrap);
}
reg('lab', {
  title: 'Laboratuvar', bg: 'hidden',
  mount(container) {
    injectCSS(CSS);
    lab.root = h('div', { class: 'hx-root hx-lab' }); container.appendChild(lab.root);
    renderLab();
    lab.unsubs = ['heroChanged', 'inventory', 'currency'].map(ev => on(ev, renderLab));
  },
  unmount() { lab.unsubs.forEach(u => u()); lab.unsubs = []; lab.root = null; },
});

// ================================================================ styles
export const CSS = `
.hx-root{position:absolute;left:0;right:0;bottom:0;top:var(--nl-top,0px);color:var(--nl-text,#eaf4ff);font-family:var(--nl-body,system-ui)}
.hx-collection,.hx-lab{display:flex;flex-direction:column;padding:8px calc(10px + var(--nl-sr,0px)) calc(8px + var(--nl-sb,0px)) calc(10px + var(--nl-sl,0px));background:rgba(5,7,15,.93);box-sizing:border-box}
.hx-celebrating{background:transparent!important}
.hx-celebrating>*:not(.hx-cele){visibility:hidden}
.hx-colhead{display:flex;justify-content:space-between;align-items:flex-end;gap:10px;flex-wrap:wrap;margin-bottom:6px}
.hx-readyb{margin-left:8px}
.hx-sort>button{min-height:36px}
.hx-chips{display:flex;gap:6px;overflow-x:auto;padding-bottom:6px;scrollbar-width:none;flex:none}
.hx-chips::-webkit-scrollbar{display:none}
.hx-chip{flex:none;display:inline-flex;align-items:center;gap:5px;min-height:34px;padding:0 12px;border:1px solid var(--fc);background:rgba(255,255,255,.03);color:var(--nl-text,#eaf4ff);font:600 13px var(--nl-font,system-ui);cursor:pointer;clip-path:polygon(7px 0,100% 0,calc(100% - 7px) 100%,0 100%)}
.hx-chip.on{background:var(--fc);color:#05070f}
.hx-fico{display:inline-flex;width:18px;height:18px;align-items:center;justify-content:center}
.hx-fico svg,.hx-fico img{width:100%;height:100%}
.hx-gridwrap{position:relative;flex:1 1 auto;min-height:0;overflow-y:auto;overflow-x:hidden;-webkit-overflow-scrolling:touch;overscroll-behavior:contain}
.hx-vsizer{position:relative;width:100%;min-height:1px}
.hx-hide{display:none!important}
.hx-card{position:absolute!important;left:0;top:0;padding:0;overflow:hidden;display:flex;flex-direction:column;box-sizing:border-box;contain:layout paint style;will-change:transform;background:#070b17!important;box-shadow:none!important}
.hx-card:active{filter:brightness(1.25)}
.hx-card-por{width:100%;flex:1 1 auto;min-height:0;background:radial-gradient(circle at 50% 30%,color-mix(in srgb,var(--fc) 35%,#0b1224),#05070f)}
.hx-card-por.ph .hx-initial{opacity:.55}
.hx-card-rar{position:absolute;left:0;right:0;bottom:62px;text-align:center;font:800 9.5px var(--nl-font,system-ui);letter-spacing:1.2px;text-transform:uppercase;color:var(--rc);text-shadow:0 1px 2px #000;background:linear-gradient(0deg,rgba(5,7,15,.85),transparent);padding:6px 0 1px;pointer-events:none}
.hx-cico,.hx-eico{display:inline-flex;width:16px;height:16px;align-items:center;justify-content:center;font-size:12px;line-height:1}
.hx-cico svg,.hx-cico img,.hx-eico svg,.hx-eico img{width:100%;height:100%}
.hx-eico.sm{width:13px;height:13px;font-size:11px}
.hx-colhead .hx-count{display:flex;align-items:center;gap:4px;flex-wrap:wrap}
.hx-cnum{color:var(--nl-cyan,#38e1ff);font:800 15px var(--nl-font,system-ui)}
.hx-searchrow{display:flex;gap:6px;align-items:center;margin-bottom:6px}
.hx-sbox{position:relative;flex:1 1 auto;min-width:0;display:flex;align-items:center}
.hx-sico{position:absolute;left:10px;color:var(--nl-dim,#8aa0bf);font-size:16px;pointer-events:none}
.hx-search{width:100%;min-height:40px;box-sizing:border-box;padding:0 36px 0 30px;border:1px solid rgba(80,200,255,.35);background:rgba(10,18,36,.9);color:var(--nl-text,#eaf4ff);font:500 16px var(--nl-body,system-ui);outline:none;border-radius:0;-webkit-appearance:none;appearance:none;clip-path:polygon(8px 0,100% 0,100% calc(100% - 8px),calc(100% - 8px) 100%,0 100%,0 8px)}
.hx-search:focus{border-color:var(--nl-cyan,#38e1ff);box-shadow:inset 0 0 12px rgba(56,225,255,.2)}
.hx-search::-webkit-search-cancel-button{display:none}
.hx-sclear{position:absolute;right:2px;width:36px;height:36px;border:0;background:transparent;color:var(--nl-dim,#8aa0bf);font-size:15px;cursor:pointer}
.hx-ftoggle,.hx-freset{flex:none;min-height:40px;white-space:nowrap}
.hx-ftoggle.on{box-shadow:inset 0 0 0 1px var(--nl-gold,#ffc94a)}
.hx-fcount{margin-left:5px}
.hx-clswrap{flex:none}
.hx-fpanel{flex:none;max-height:42vh;overflow-y:auto;padding:6px 8px;margin-bottom:6px;display:flex;flex-direction:column;gap:4px}
.hx-frow{display:flex;flex-direction:column;gap:2px}
.hx-flabel{font-size:10.5px;letter-spacing:1.5px;text-transform:uppercase;color:var(--nl-dim,#8aa0bf)}
.hx-fchips{padding-bottom:2px}
.hx-rdot{width:9px;height:9px;border-radius:50%;background:var(--fc);box-shadow:0 0 6px var(--fc)}
.hx-chip.on .hx-cico,.hx-chip.on .hx-eico{color:#05070f!important}
@media (orientation:landscape) and (max-height:520px){.hx-colhead .nl-title{font-size:18px}.hx-fpanel{max-height:46vh}}
.hx-por{position:relative;display:flex;align-items:center;justify-content:center;overflow:hidden}
.hx-por svg,.hx-por img{width:100%;height:100%;display:block;object-fit:cover}
.hx-initial{font:900 30px var(--nl-font,system-ui);color:#fff;text-shadow:0 2px 6px #000}
.hx-locked .hx-card-por.sil img{filter:drop-shadow(0 0 6px color-mix(in srgb,var(--fc) 80%,transparent));opacity:1}
.hx-locked .hx-card-por:not(.sil) svg,.hx-locked .hx-card-por:not(.sil) img,.hx-locked .hx-card-por .hx-initial{filter:brightness(0) drop-shadow(0 0 6px color-mix(in srgb,var(--fc) 80%,transparent));opacity:.9}
.hx-card-fac{position:absolute;top:4px;left:4px;width:22px;height:22px;display:flex;align-items:center;justify-content:center;background:rgba(5,7,15,.7);border:1px solid var(--fc);border-radius:50%;color:var(--fc)}
.hx-card-role{position:absolute;top:30px;left:4px;width:22px;height:22px;display:flex;align-items:center;justify-content:center;font-size:12px;background:rgba(5,7,15,.7);border-radius:50%;color:var(--nl-cyan,#38e1ff)}
.hx-card-tier{position:absolute;top:4px;right:4px}
.hx-card-body{padding:5px 7px 7px;display:flex;flex-direction:column;gap:2px;background:linear-gradient(180deg,rgba(5,7,15,.2),rgba(5,7,15,.85))}
.hx-card-name{font:800 14px/1.1 var(--nl-font,system-ui);text-transform:uppercase;letter-spacing:.3px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.hx-card-line{display:flex;justify-content:space-between;font-size:12px;color:var(--nl-dim,#8aa0bf)}
.hx-pow{color:var(--nl-gold,#ffc94a);font-weight:700}
.hx-stars.sm{font-size:11px;letter-spacing:0}
.hx-lock{position:absolute;top:34%;left:50%;transform:translate(-50%,-50%);font-size:26px;filter:drop-shadow(0 0 6px #000)}
.hx-shardtxt{color:var(--nl-text,#eaf4ff);font-weight:700}
.hx-shardbar{margin:2px 0}
.hx-ready{box-shadow:inset 0 0 0 2px var(--nl-gold,#ffc94a),0 0 18px rgba(255,201,74,.45)!important}
.hx-open{position:absolute;left:50%;top:44%;transform:translate(-50%,-50%);min-width:70px;font-size:16px!important;font-weight:900}
.hx-dim{color:var(--nl-dim,#8aa0bf)}
.hx-empty{padding:24px;text-align:center;grid-column:1/-1}
/* ---- detail */
.hx-detail{display:flex;flex-direction:column}
.hx-view{flex:0 0 45%;position:relative;min-height:0}
.hx-panel{flex:1 1 auto;min-height:0;overflow-y:auto;-webkit-overflow-scrolling:touch;padding:10px 12px calc(14px + var(--nl-sb,0px));background:rgba(6,10,22,.92);box-sizing:border-box}
@media (orientation:landscape){.hx-detail{flex-direction:row}.hx-view{flex:1 1 56%}.hx-panel{flex:0 0 44%;max-width:44%;padding-right:calc(12px + var(--nl-sr,0px))}}
.hx-arrow{position:absolute;top:50%;transform:translateY(-50%);width:44px;height:64px;border:0;background:rgba(5,7,15,.55);color:var(--nl-cyan,#38e1ff);font-size:38px;line-height:1;cursor:pointer;clip-path:polygon(30% 0,100% 0,70% 100%,0 100%);z-index:2}
.hx-arrow.l{left:calc(6px + var(--nl-sl,0px))}.hx-arrow.r{right:6px}
.hx-arrow:active{transform:translateY(-50%) scale(.9)}
.hx-powchip{position:absolute;left:50%;bottom:10px;transform:translateX(-50%);display:flex;gap:8px;align-items:baseline;padding:4px 16px;background:rgba(5,7,15,.7);border:1px solid rgba(255,201,74,.6);color:var(--nl-gold,#ffc94a);font-family:var(--nl-font,system-ui);clip-path:polygon(10px 0,calc(100% - 10px) 0,100% 50%,calc(100% - 10px) 100%,10px 100%,0 50%);pointer-events:none}
.hx-powchip span{font-size:12px;letter-spacing:2px}.hx-powchip b{font-size:22px}
.hx-pager{position:absolute;top:8px;left:50%;transform:translateX(-50%);font-size:12px;color:var(--nl-dim,#8aa0bf);pointer-events:none}
.hx-float{position:absolute;left:50%;top:45%;transform:translate(-50%,0);font:900 26px var(--nl-font,system-ui);color:var(--nl-gold,#ffc94a);text-shadow:0 0 12px rgba(255,201,74,.8),0 2px 4px #000;animation:hxFloat 1.4s ease-out forwards;pointer-events:none;white-space:nowrap;z-index:3}
@keyframes hxFloat{0%{opacity:0;transform:translate(-50%,10px) scale(.7)}15%{opacity:1;transform:translate(-50%,0) scale(1.1)}100%{opacity:0;transform:translate(-50%,-70px) scale(1)}}
.hx-head{display:flex;gap:10px;align-items:center}
.hx-head-por{flex:0 0 64px;height:64px;border:1px solid var(--fc);background:#0b1224}
.hx-head-txt{flex:1;min-width:0}
.hx-name{line-height:1}
.hx-title{font-size:13px;color:var(--nl-cyan,#38e1ff);margin:2px 0 4px}
.hx-tags{display:flex;gap:4px;flex-wrap:wrap}
.hx-tag{display:inline-flex;align-items:center;gap:4px;font-size:11px;padding:2px 7px;background:rgba(255,255,255,.06);border:1px solid rgba(138,160,191,.35)}
.hx-tag.fac{border-color:var(--fc)}
.hx-tag.rar{color:var(--tc,#ffc94a);border-color:var(--tc,#8aa0bf)}
.hx-tag.cls,.hx-tag.el{border-color:var(--tc);color:var(--tc)}
.hx-trait{display:flex;gap:8px;align-items:flex-start;padding:6px 8px;margin:4px 0 8px;background:rgba(16,28,54,.7);border-left:3px solid var(--tc)}
.hx-trait b{font-size:13px;color:var(--tc)}.hx-trait-d{font-size:12px;color:var(--nl-dim,#8aa0bf);line-height:1.35}
.hx-tico{flex:0 0 26px;height:26px;display:flex;align-items:center;justify-content:center;color:var(--tc);font-size:18px}
.hx-tico svg,.hx-tico img{width:100%;height:100%}
.hx-voice{position:absolute;right:calc(8px + var(--nl-sr,0px));top:8px;min-height:36px;padding:0 12px;border:1px solid rgba(56,225,255,.5);background:rgba(5,7,15,.6);color:var(--nl-cyan,#38e1ff);font:700 13px var(--nl-font,system-ui);cursor:pointer;z-index:2;clip-path:polygon(6px 0,100% 0,calc(100% - 6px) 100%,0 100%)}
.hx-say{position:absolute;left:50%;top:44px;transform:translateX(-50%);max-width:min(86%,520px);padding:8px 12px;background:rgba(5,7,15,.82);border:1px solid rgba(56,225,255,.45);font-size:13.5px;line-height:1.35;text-align:center;z-index:3;pointer-events:none;animation:hxFade .25s ease}
.hx-say b{color:var(--nl-cyan,#38e1ff)}
@keyframes hxFade{from{opacity:0;transform:translate(-50%,-6px)}to{opacity:1;transform:translate(-50%,0)}}
.hx-head-line{display:flex;gap:8px;align-items:center;margin-top:4px;flex-wrap:wrap}
.hx-lv{font-weight:700;font-size:13px}
.hx-bio{font-size:12.5px;line-height:1.4;color:var(--nl-dim,#8aa0bf);margin:8px 0}
.hx-stats{display:grid;grid-template-columns:repeat(3,1fr);gap:4px;margin:6px 0}
.hx-stat{position:relative;display:flex;flex-direction:column;padding:5px 8px;background:rgba(16,28,54,.75);border-left:2px solid var(--nl-cyan,#38e1ff)}
.hx-stat .k{font-size:11px;color:var(--nl-dim,#8aa0bf);text-transform:uppercase;letter-spacing:.5px}
.hx-stat .v{font:800 17px var(--nl-font,system-ui)}
.hx-stat.pow{border-left-color:var(--nl-gold,#ffc94a)}.hx-stat.pow .v{color:var(--nl-gold,#ffc94a)}
.hx-stat .d{position:absolute;right:6px;top:4px;font-size:11px;color:#3ee08f;font-weight:800;animation:hxUp 1.6s ease forwards}
.hx-stat.up .v{animation:hxPulse .6s ease}
@keyframes hxUp{0%{opacity:0;transform:translateY(6px)}20%{opacity:1;transform:none}80%{opacity:1}100%{opacity:0;transform:translateY(-6px)}}
@keyframes hxPulse{50%{color:#3ee08f;transform:scale(1.12)}}
.hx-flash{animation:hxFlash .6s ease}
@keyframes hxFlash{0%{box-shadow:0 0 0 0 rgba(255,201,74,.8)}100%{box-shadow:0 0 0 14px rgba(255,201,74,0)}}
.hx-passive{font-size:12px;color:var(--nl-dim,#8aa0bf);margin:4px 0 8px}
.hx-passive b{color:var(--nl-text,#eaf4ff)}.hx-bon{color:#3ee08f}
.hx-tabs{margin:6px 0}
.hx-tabs .nl-tab{padding:8px 12px}
.hx-tabs{position:sticky;top:-10px;z-index:2;background:rgba(6,10,22,.96);padding:2px 0}
.hx-tabbody{padding-top:4px}
.hx-sec{margin:6px 0 10px}
.hx-big{font:700 20px var(--nl-font,system-ui)}.hx-big b{font-size:28px;color:var(--nl-cyan,#38e1ff)}
.hx-mini{font-size:12px;color:var(--nl-dim,#8aa0bf);margin:4px 0;line-height:1.35}
.hx-center{text-align:center}
.hx-xpbar{height:16px;margin:6px 0 3px}.hx-capbar{margin-bottom:4px}
.hx-capmsg{padding:10px;background:rgba(255,201,74,.08);border:1px solid rgba(255,201,74,.4);display:flex;gap:8px;flex-direction:column;align-items:flex-start;font-weight:700}
.hx-btnrow{display:flex;gap:10px;flex-wrap:wrap}
.hx-act{display:flex;flex-direction:column;gap:4px;align-items:flex-start;flex:1 1 150px}
.hx-act .nl-btn{width:100%}
.hx-costs{display:flex;gap:4px;flex-wrap:wrap}
.hx-item::before{display:none}
.hx-iico{display:inline-flex;width:16px;height:16px;align-items:center;justify-content:center;font-size:13px}
.hx-iico svg,.hx-iico img{width:100%;height:100%}
.hx-why{font-size:11.5px;color:#ff8a95}
.nl-btn.is-off{filter:grayscale(.8) brightness(.62)}
.hx-shake{animation:hxShake .35s}
@keyframes hxShake{25%{transform:translateX(-5px)}75%{transform:translateX(5px)}}
.hx-row{display:flex;justify-content:space-between;align-items:center;margin:4px 0;font-size:14px}
.hx-ok{color:#3ee08f}.hx-bad{color:#ff8a95}
.hx-locknote{font-size:12px;color:#ff8a95;margin-top:4px}
.hx-starbig{display:flex;justify-content:center;gap:4px;font-size:34px;margin:4px 0}
.hx-sb{color:#2a3550}.hx-sb.on{color:var(--nl-gold,#ffc94a);text-shadow:0 0 12px rgba(255,201,74,.7)}
.hx-sb.next{color:#4a5a80;animation:hxBlink 1.4s infinite}
@keyframes hxBlink{50%{color:#8a7440}}
.hx-tiers{display:grid;grid-template-columns:repeat(4,1fr);gap:4px}
.hx-tier{display:flex;flex-direction:column;align-items:center;padding:6px 2px;background:rgba(16,28,54,.7);border:1px solid rgba(138,160,191,.3);font-size:11px;color:var(--nl-dim,#8aa0bf)}
.hx-tier b{font:800 15px var(--nl-font,system-ui);color:var(--nl-text,#eaf4ff)}
.hx-tier.on{border-color:var(--nl-gold,#ffc94a);background:rgba(255,201,74,.12)}.hx-tier.on b{color:var(--nl-gold,#ffc94a)}
.hx-tier.next{border-style:dashed;border-color:var(--nl-cyan,#38e1ff)}
.hx-skill{display:flex;gap:10px;align-items:center;margin-bottom:8px;cursor:default;flex-wrap:wrap}
.hx-skill:active{transform:none}
.hx-skill.ult{box-shadow:inset 0 0 0 1px var(--nl-gold,#ffc94a),inset 0 0 26px rgba(255,201,74,.18)!important}
.hx-skico{flex:0 0 48px;height:48px;display:flex;align-items:center;justify-content:center;background:radial-gradient(circle,color-mix(in srgb,var(--sc) 45%,transparent),rgba(5,7,15,.8));border:1px solid var(--sc);font-size:22px}
.hx-skico svg,.hx-skico img{width:100%;height:100%}
.hx-skinfo{flex:1 1 160px;min-width:0}
.hx-skname{font:800 15px var(--nl-font,system-ui);display:flex;gap:6px;align-items:center}
.hx-skdesc{font-size:12px;color:var(--nl-dim,#8aa0bf);line-height:1.3;margin:2px 0}
.hx-skmeta{display:flex;gap:10px;font-size:11px;color:var(--nl-dim,#8aa0bf)}
.hx-sklv{color:var(--nl-cyan,#38e1ff);font-weight:700}
.hx-skill .hx-act{flex:0 1 150px}
.hx-skmax{font:800 14px var(--nl-font,system-ui);color:var(--nl-gold,#ffc94a);padding:0 10px}
.hx-slots{display:grid;grid-template-columns:repeat(2,1fr);gap:6px}
.hx-slot{display:flex;flex-direction:column;gap:1px;box-shadow:inset 0 0 0 1px var(--rc)!important}
.hx-slot.selected{box-shadow:inset 0 0 0 2px var(--nl-cyan,#38e1ff),inset 0 0 20px rgba(56,225,255,.25)!important}
.hx-slot.empty{opacity:.8}
.hx-slot-ico{font-size:20px;height:26px;display:flex;align-items:center}
.hx-slot-t{font-size:11px;color:var(--nl-dim,#8aa0bf);text-transform:uppercase;letter-spacing:1px}
.hx-slot-n{font-weight:800;font-size:13px}
.hx-slot-s{font-size:11px;color:#3ee08f}
.hx-gico{display:inline-flex;width:28px;height:28px;align-items:center;justify-content:center;font-size:20px}
.hx-gico svg,.hx-gico img{width:100%;height:100%}
.hx-geartot b{color:#3ee08f}
.hx-subh{font:800 15px var(--nl-font,system-ui);margin:6px 0}
.hx-unequip{margin-bottom:6px}
.hx-gear{display:flex;gap:8px;align-items:center;padding:6px 8px;margin-bottom:5px;background:rgba(16,28,54,.7);border-left:3px solid var(--rc)}
.hx-gear.mine{background:rgba(56,225,255,.1)}
.hx-gear-i{flex:1;min-width:0}
.hx-gear-n{font-weight:800;font-size:13px}.hx-rar{font-weight:500;font-size:11px;color:var(--rc)}
.hx-gear-s{font-size:11.5px;color:#3ee08f}
.hx-gear-o{font-size:11px;color:var(--nl-gold,#ffc94a)}
.hx-unlock{padding:10px;margin:8px 0;display:flex;flex-direction:column;gap:6px}
.hx-unlock-t{font:800 16px var(--nl-font,system-ui)}
.hx-unlock-bar{height:18px}
/* ---- celebration */
.hx-cele{position:absolute;inset:0;z-index:20;display:flex;flex-direction:column;justify-content:space-between;align-items:center;padding:12px 12px calc(16px + var(--nl-sb,0px));background:radial-gradient(ellipse at 50% 55%,transparent 30%,rgba(5,7,15,.75) 75%);visibility:visible!important;pointer-events:auto;overflow:hidden}
.hx-cele-rays{position:absolute;left:50%;top:55%;width:160vmax;height:160vmax;transform:translate(-50%,-50%);background:repeating-conic-gradient(from 0deg,rgba(255,201,74,.13) 0 6deg,transparent 6deg 18deg);animation:hxSpin 14s linear infinite;pointer-events:none;-webkit-mask:radial-gradient(circle,transparent 8%,#000 22%,transparent 60%);mask:radial-gradient(circle,transparent 8%,#000 22%,transparent 60%)}
@keyframes hxSpin{to{transform:translate(-50%,-50%) rotate(360deg)}}
.hx-cele-top,.hx-cele-bot{position:relative;text-align:center}
.hx-cele-tag{font:800 14px var(--nl-font,system-ui);letter-spacing:4px;color:var(--nl-gold,#ffc94a);text-shadow:0 0 12px rgba(255,201,74,.8)}
.hx-cele-name{font:900 clamp(32px,8vw,64px)/1 var(--nl-font,system-ui);text-transform:uppercase;color:#fff;text-shadow:0 0 24px rgba(56,225,255,.8),0 3px 0 #0b9fd6}
.hx-cele-title{font-size:15px;color:var(--nl-cyan,#38e1ff);margin-top:4px}
.hx-cele-meta{display:flex;gap:6px;align-items:center;justify-content:center;font-size:13px;margin-top:6px}
.hx-cele-pow{font:700 16px var(--nl-font,system-ui);color:var(--nl-gold,#ffc94a);margin-bottom:8px}.hx-cele-pow b{font-size:26px}
.hx-cele-btns{display:flex;gap:10px;justify-content:center;flex-wrap:wrap}
/* ---- v2 tabs */
.hx-gold{color:var(--nl-gold,#ffc94a)}
.hx-sktype{color:var(--nl-text,#eaf4ff)}
.hx-skel{display:inline-flex;align-items:center;gap:3px;font-weight:700}
.hx-style{padding:8px;background:rgba(16,28,54,.55);border:1px solid rgba(80,200,255,.18)}
.hx-style .hx-subh{margin-top:0}
.hx-srow{display:flex;gap:8px;font-size:12.5px;margin:3px 0;align-items:baseline}
.hx-srow .k{flex:0 0 96px;color:var(--nl-dim,#8aa0bf);font-size:11.5px;text-transform:uppercase;letter-spacing:.5px}
.hx-srow .v{flex:1;min-width:0}
.hx-moves{display:flex;gap:4px;flex-wrap:wrap}
.hx-move{font-size:11.5px;padding:2px 7px;border:1px solid rgba(138,160,191,.3);color:var(--nl-dim,#8aa0bf)}
.hx-move.on{border-color:var(--nl-cyan,#38e1ff);color:var(--nl-cyan,#38e1ff);background:rgba(56,225,255,.08)}
.hx-thead{display:flex;flex-direction:column;gap:2px}
.hx-tpts{display:flex;align-items:baseline;gap:8px;font-family:var(--nl-font,system-ui)}
.hx-tpts span{font-size:12px;letter-spacing:1px;text-transform:uppercase;color:var(--nl-dim,#8aa0bf)}
.hx-tpts b{font-size:26px;color:var(--nl-cyan,#38e1ff)}
.hx-tbon b{color:#3ee08f}
.hx-tgraph{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px;margin:6px 0}
.hx-tcol{display:flex;flex-direction:column;align-items:stretch}
.hx-tbr{display:flex;flex-direction:column;align-items:center;padding:4px 2px;margin-bottom:4px;border-bottom:2px solid var(--bc);text-align:center}
.hx-tbr b{font:800 12.5px/1.1 var(--nl-font,system-ui);color:var(--bc)}.hx-tbr span{font-size:10.5px;color:var(--nl-dim,#8aa0bf)}
.hx-tlink{align-self:center;width:3px;height:10px;background:rgba(138,160,191,.25)}
.hx-tlink.on{background:var(--bc);box-shadow:0 0 6px var(--bc)}
.hx-tnode{position:relative;display:flex;flex-direction:column;align-items:center;gap:1px;min-height:52px;padding:4px 3px;border:1px solid rgba(138,160,191,.3);background:rgba(10,18,36,.85);color:var(--nl-dim,#8aa0bf);cursor:pointer;font-family:var(--nl-body,system-ui);clip-path:polygon(6px 0,calc(100% - 6px) 0,100% 6px,100% calc(100% - 6px),calc(100% - 6px) 100%,6px 100%,0 calc(100% - 6px),0 6px)}
.hx-tnode .hx-ttier{font-size:9.5px;opacity:.75}
.hx-tnode .hx-tname{font:700 11.5px/1.15 var(--nl-font,system-ui);text-align:center;word-break:break-word}
.hx-tnode .hx-ttag{font-size:9px;letter-spacing:.6px;opacity:.85}
.hx-tnode.on{border-color:var(--bc);background:color-mix(in srgb,var(--bc) 28%,#0a1224);color:#fff;box-shadow:inset 0 0 12px color-mix(in srgb,var(--bc) 50%,transparent)}
.hx-tnode.can{border-color:var(--bc);color:var(--nl-text,#eaf4ff);animation:hxGlow 1.6s ease-in-out infinite}
.hx-tnode.near{color:var(--nl-text,#eaf4ff);border-style:dashed}
.hx-tnode.off{opacity:.55}
.hx-tnode.cap{border-width:2px}
.hx-tnode.sel{outline:2px solid var(--nl-gold,#ffc94a);outline-offset:-2px}
@keyframes hxGlow{50%{box-shadow:0 0 10px color-mix(in srgb,var(--bc) 70%,transparent)}}
.hx-tsel{padding:8px 10px;margin:6px 0;border-left:3px solid var(--bc);display:flex;flex-direction:column;gap:4px}
.hx-tsel-h{display:flex;justify-content:space-between;align-items:center;gap:8px}.hx-tsel-h b{font:800 15px var(--nl-font,system-ui);color:var(--bc)}
.hx-tsel-d{font-size:13px;line-height:1.4}
.hx-mpips{display:grid;grid-template-columns:repeat(10,1fr);gap:3px;margin:6px 0}
.hx-mpip{display:flex;align-items:center;justify-content:center;height:24px;font:700 11px var(--nl-font,system-ui);background:rgba(16,28,54,.8);color:var(--nl-dim,#8aa0bf);border:1px solid rgba(138,160,191,.25)}
.hx-mpip.on{background:linear-gradient(180deg,#b38cff,#6d3fd6);color:#fff;border-color:#c4a5ff}
.hx-mpip.next{border-color:#c4a5ff;border-style:dashed;color:#e1d4ff}
.hx-mrow{display:flex;gap:8px;align-items:center;padding:5px 6px;margin-bottom:3px;background:rgba(16,28,54,.6);font-size:12.5px}
.hx-mrow.got{opacity:.65}.hx-mrow.next{box-shadow:inset 0 0 0 1px #c4a5ff}
.hx-mlv{flex:0 0 26px;height:22px;display:flex;align-items:center;justify-content:center;background:#2a1d4d;color:#e1d4ff;font:800 12px var(--nl-font,system-ui)}
.hx-mtx{flex:1;min-width:0}.hx-mst{flex:none}
.hx-prow{display:grid;grid-template-columns:minmax(90px,38%) 1fr 64px;gap:8px;align-items:center;margin:4px 0;font-size:12.5px}
.hx-prow.zero{opacity:.5}
.hx-prow .v{text-align:right;font:800 13px var(--nl-font,system-ui);color:var(--nl-gold,#ffc94a)}
.hx-pbar{height:8px;background:rgba(16,28,54,.9);overflow:hidden}
.hx-pbar .fill{height:100%;background:linear-gradient(90deg,#ffc94a,#ff8a3d)}
.hx-srcs{margin:4px 0 8px;padding-left:18px;font-size:13px;line-height:1.6}
.hx-srcs li::marker{color:var(--nl-gold,#ffc94a)}
/* ---- lab */
.hx-teampow{display:flex;flex-direction:column;align-items:flex-end;color:var(--nl-gold,#ffc94a);font-family:var(--nl-font,system-ui)}
.hx-teampow span{font-size:11px;letter-spacing:2px}.hx-teampow b{font-size:24px}
.hx-labrows{display:grid;grid-template-columns:repeat(auto-fill,minmax(300px,1fr));gap:6px;padding-bottom:10px}
.hx-labrow{display:flex;gap:10px;align-items:center;box-shadow:inset 3px 0 0 var(--fc),inset 0 0 0 1px rgba(80,200,255,.25)!important}
.hx-lab-por{flex:0 0 56px;height:56px;background:#0b1224}
.hx-lab-i{flex:1;min-width:0}
.hx-lab-n{font:800 16px var(--nl-font,system-ui);text-transform:uppercase;display:flex;gap:6px;align-items:center}
.hx-lab-m{display:flex;gap:8px;align-items:center;font-size:12px;color:var(--nl-dim,#8aa0bf);flex-wrap:wrap}
.hx-lab-f{display:flex;gap:4px;margin-top:3px;flex-wrap:wrap}
.hx-lab-p{display:flex;flex-direction:column;align-items:flex-end;color:var(--nl-gold,#ffc94a);font-family:var(--nl-font,system-ui)}
.hx-lab-p span{font-size:10px;letter-spacing:2px}.hx-lab-p b{font-size:19px}
/* ================================================================ v3 gfx (premium presentation) */
.hx-collection,.hx-lab{background:radial-gradient(ellipse 120% 55% at 50% -12%,rgba(56,225,255,.14),transparent 62%),radial-gradient(ellipse 70% 45% at 105% 108%,rgba(167,139,250,.13),transparent 62%),linear-gradient(180deg,rgba(7,11,24,.95),rgba(3,5,12,.97))}
.hx-colhead .nl-title{background:linear-gradient(180deg,#fff 30%,#9fe9ff);-webkit-background-clip:text;background-clip:text;-webkit-text-fill-color:transparent;filter:drop-shadow(0 0 10px rgba(56,225,255,.35))}
/* chips */
.hx-chip{background:linear-gradient(180deg,rgba(255,255,255,.07),rgba(255,255,255,.015));border-color:color-mix(in srgb,var(--fc) 70%,transparent);transition:background .15s,color .15s}
.hx-chip.on{background:linear-gradient(180deg,color-mix(in srgb,var(--fc) 70%,#fff),var(--fc) 55%,color-mix(in srgb,var(--fc) 80%,#000));color:#05070f;border-color:color-mix(in srgb,var(--fc) 60%,#fff)}
.hx-search{background:linear-gradient(180deg,rgba(14,24,46,.92),rgba(8,14,30,.92))}
/* card frame: rarity gradient ring (masked pseudo, no layout cost) */
.hx-card{clip-path:polygon(8px 0,100% 0,100% calc(100% - 8px),calc(100% - 8px) 100%,0 100%,0 8px)!important}
.hx-card::before{content:'';position:absolute;inset:0;z-index:4;pointer-events:none;padding:1.5px;
  background:linear-gradient(158deg,color-mix(in srgb,var(--rc) 70%,#fff) 0%,var(--rc) 8%,color-mix(in srgb,var(--rc) 25%,transparent) 30%,transparent 46%,transparent 60%,color-mix(in srgb,var(--rc) 45%,transparent) 80%,var(--rc) 100%);
  -webkit-mask:linear-gradient(#000 0 0) content-box,linear-gradient(#000 0 0);-webkit-mask-composite:xor;mask:linear-gradient(#000 0 0) content-box exclude,linear-gradient(#000 0 0)}
.hx-card.hx-r5::before,.hx-card.hx-r6::before{padding:2px}
.hx-card.hx-r6::before{background:linear-gradient(158deg,#fff 0%,var(--rc) 9%,#ffc94a 22%,color-mix(in srgb,var(--rc) 30%,transparent) 36%,transparent 50%,color-mix(in srgb,#ffc94a 40%,transparent) 72%,var(--rc) 88%,#fff 100%)}
.hx-card.hx-locked::before{opacity:.45}
.hx-card.hx-ready::before{padding:2px;background:linear-gradient(158deg,#fff4c4,#ffc94a 20%,rgba(255,201,74,.3) 45%,rgba(255,201,74,.3) 60%,#ffc94a 85%,#fff4c4)}
/* sheen sweep: Epik and above (compositor-only transform animation) */
.hx-card::after{content:'';position:absolute;top:-10%;bottom:-10%;left:0;width:55%;z-index:5;pointer-events:none;opacity:0;
  background:linear-gradient(100deg,transparent 22%,rgba(255,255,255,.05) 38%,rgba(255,255,255,.2) 50%,rgba(255,255,255,.05) 62%,transparent 78%);transform:translateX(-130%) skewX(-14deg)}
.hx-card.hx-r4::after,.hx-card.hx-r5::after,.hx-card.hx-r6::after{opacity:1;animation:hxSheen 6.5s ease-in-out infinite}
.hx-card.hx-r5::after{animation-duration:5.2s}
.hx-card.hx-r6::after{animation-duration:4.2s;background:linear-gradient(100deg,transparent 22%,rgba(255,214,150,.08) 38%,rgba(255,240,210,.3) 50%,rgba(255,214,150,.08) 62%,transparent 78%)}
.hx-card:nth-child(3n+1)::after{animation-delay:-1.7s}.hx-card:nth-child(3n+2)::after{animation-delay:-3.4s}
.hx-card.hx-locked::after{display:none}
@keyframes hxSheen{0%,64%{transform:translateX(-130%) skewX(-14deg)}100%{transform:translateX(260%) skewX(-14deg)}}
@media (hover:hover){.hx-card:hover{filter:brightness(1.1)}.hx-card:not(.hx-locked):hover::after{opacity:1;animation:hxSheen 1.2s ease-out 1 both}}
@media (prefers-reduced-motion:reduce){.hx-card::after{animation:none!important;opacity:0!important}}
/* portrait: rarity inner glow + vignette */
.hx-card-por{position:relative}
.hx-card-por::after{content:'';position:absolute;inset:0;pointer-events:none;z-index:1;
  background:linear-gradient(180deg,rgba(255,255,255,.08),transparent 18%,transparent 64%,rgba(4,6,14,.72)),radial-gradient(ellipse 90% 75% at 50% 38%,transparent 58%,rgba(4,6,14,.45));
  box-shadow:inset 0 0 22px color-mix(in srgb,var(--rc) 32%,transparent)}
.hx-card-por.ph{filter:saturate(.5) brightness(.42)}
/* badges */
.hx-card-fac{top:5px;left:5px;width:24px;height:27px;border:0!important;border-radius:0;z-index:3;clip-path:polygon(50% 0,100% 25%,100% 75%,50% 100%,0 75%,0 25%);
  background:linear-gradient(165deg,color-mix(in srgb,var(--fc) 70%,#fff) 0%,var(--fc) 30%,color-mix(in srgb,var(--fc) 45%,#05070f) 75%,#05070f)}
.hx-card-fac .hx-cico,.hx-card-fac .hx-fico{width:14px;height:14px;color:#fff!important;filter:drop-shadow(0 1px 1px rgba(0,0,0,.8))}
.hx-card-role{top:34px;left:7px;width:20px;height:20px;z-index:3;background:radial-gradient(circle at 50% 35%,rgba(30,44,74,.95),rgba(5,7,15,.92));box-shadow:inset 0 0 0 1px rgba(255,255,255,.22),0 1px 3px rgba(0,0,0,.6)}
.hx-card-role .hx-eico{width:13px;height:13px}
.hx-card-tier{z-index:3;top:5px;right:5px;height:17px;min-width:0;padding:0 7px;border-radius:0;font:800 10.5px/1 var(--nl-font,system-ui);letter-spacing:.06em;
  clip-path:polygon(4px 0,100% 0,calc(100% - 4px) 100%,0 100%);background:linear-gradient(180deg,#5eeaff,#0b86ba);color:#021018}
.hx-card-tier.gold{background:linear-gradient(180deg,#ffe9a3,#f0a417);color:#241500}
/* rarity ribbon on the portrait/body seam */
.hx-card-rar{left:50%;right:auto;bottom:57px;transform:translateX(-50%);z-index:3;padding:2px 14px 1px;white-space:nowrap;font:800 9px/1.25 var(--nl-font,system-ui);letter-spacing:1.8px;color:#fff;
  text-shadow:0 0 6px var(--rc),0 1px 1px #000;background:linear-gradient(90deg,transparent,color-mix(in srgb,var(--rc) 62%,#05070f) 20%,color-mix(in srgb,var(--rc) 62%,#05070f) 80%,transparent)}
/* body */
.hx-card-body{position:relative;z-index:2;padding:7px 8px 7px;gap:3px;background:linear-gradient(180deg,color-mix(in srgb,var(--rc) 16%,#0b1326),#060a15 75%);box-shadow:inset 0 1px 0 color-mix(in srgb,var(--rc) 65%,transparent)}
.hx-card-name{color:#fff;letter-spacing:.5px;text-shadow:0 1px 0 #000,0 0 10px color-mix(in srgb,var(--rc) 35%,transparent)}
.hx-card .hx-stars span{color:#ffd35c;text-shadow:0 0 4px rgba(255,190,60,.7)}.hx-card .hx-stars span.off{color:#28324b;text-shadow:none}
.hx-card-line{align-items:center}
.hx-card-line>span:first-child:not(.hx-shardtxt){font:700 10.5px/1 var(--nl-font,system-ui);letter-spacing:.06em;color:#a9bcdb;padding:3px 5px 2px;background:rgba(255,255,255,.06);box-shadow:inset 0 0 0 1px rgba(255,255,255,.07)}
.hx-pow{display:inline-flex;align-items:center;gap:1px;font:800 15px/1 var(--nl-font,system-ui)}
.hx-pow i{font-style:normal;font-size:11px;color:#ffd76a;text-shadow:0 0 5px rgba(255,180,40,.9)}
.hx-pow b{background:linear-gradient(180deg,#fff8d8 5%,#ffd45a 50%,#ee9a14 95%);-webkit-background-clip:text;background-clip:text;-webkit-text-fill-color:transparent;color:transparent;letter-spacing:.3px}
.hx-lock{z-index:3;font-size:22px;width:40px;height:40px;display:flex;align-items:center;justify-content:center;border-radius:50%;background:radial-gradient(circle,rgba(5,7,15,.75) 55%,transparent 72%);filter:none}
.hx-ready{animation:hxReady 1.8s ease-in-out infinite}
@keyframes hxReady{50%{filter:brightness(1.18)}}
/* ---- detail: hero big, glass panel */
.hx-view::before{content:'';position:absolute;inset:0;pointer-events:none;
  background:radial-gradient(ellipse 75% 65% at 50% 52%,transparent 52%,rgba(3,5,12,.5)),linear-gradient(0deg,rgba(3,5,12,.65),transparent 24%)}
@media (orientation:landscape){.hx-view{flex:1 1 60%}.hx-panel{flex:0 0 min(44%,560px);max-width:min(44%,560px)}}
.hx-panel{background:linear-gradient(180deg,color-mix(in srgb,var(--rc,#38e1ff) 55%,rgba(80,200,255,.5)),rgba(80,200,255,.22) 26%,rgba(80,200,255,.12))!important}
.hx-panel::before{background:linear-gradient(168deg,rgba(20,34,66,.84),rgba(8,13,28,.88) 42%,rgba(6,10,22,.93))}
.hx-panel::after{background:linear-gradient(90deg,var(--rc,#38e1ff),transparent);height:2px;width:55%;box-shadow:0 0 10px var(--rc,#38e1ff)}
@media (hover:hover) and (pointer:fine){.hx-panel{-webkit-backdrop-filter:blur(10px) saturate(1.2);backdrop-filter:blur(10px) saturate(1.2)}}
.hx-head{position:relative;padding-bottom:10px;margin-bottom:2px;gap:12px}
.hx-head::after{content:'';position:absolute;left:0;right:0;bottom:0;height:1px;background:linear-gradient(90deg,color-mix(in srgb,var(--rc,#38e1ff) 70%,transparent),rgba(80,200,255,.12) 60%,transparent)}
.hx-head-por{flex:0 0 74px;height:74px;padding:2px;box-sizing:border-box;border:0;
  background:linear-gradient(155deg,color-mix(in srgb,var(--rc,#38e1ff) 60%,#fff),var(--rc,#38e1ff) 25%,color-mix(in srgb,var(--rc,#38e1ff) 25%,#05070f) 55%,var(--rc,#38e1ff))!important;
  clip-path:polygon(8px 0,100% 0,100% calc(100% - 8px),calc(100% - 8px) 100%,0 100%,0 8px)}
.hx-head-por svg,.hx-head-por img{clip-path:polygon(7px 0,100% 0,100% calc(100% - 7px),calc(100% - 7px) 100%,0 100%,0 7px)}
.hx-name{font-size:25px!important;letter-spacing:.08em;text-shadow:0 0 16px color-mix(in srgb,var(--rc,#38e1ff) 55%,transparent),0 2px 0 rgba(0,0,0,.6)}
.hx-title{font-weight:600;letter-spacing:.03em;color:#7fe6ff}
.hx-tag{border-radius:2px;padding:3px 8px;font-weight:600;background:linear-gradient(180deg,rgba(255,255,255,.08),rgba(255,255,255,.02));border-color:rgba(138,160,191,.28)}
.hx-tag.cls,.hx-tag.el,.hx-tag.rar{background:linear-gradient(180deg,color-mix(in srgb,var(--tc) 22%,transparent),color-mix(in srgb,var(--tc) 6%,transparent))}
.hx-tag.fac{background:linear-gradient(180deg,color-mix(in srgb,var(--fc) 22%,transparent),color-mix(in srgb,var(--fc) 6%,transparent))}
.hx-bio{color:#9cb0cf}
/* stats: icon tiles */
.hx-stats{gap:6px;margin:8px 0}
.hx-stat{--sc:#38e1ff;padding:7px 8px 6px 34px;min-height:44px;justify-content:center;border-left:0;
  background:linear-gradient(135deg,color-mix(in srgb,var(--sc) 17%,rgba(14,24,48,.9)),rgba(9,15,30,.9) 72%);
  box-shadow:inset 0 0 0 1px color-mix(in srgb,var(--sc) 26%,transparent),inset 3px 0 0 var(--sc);clip-path:polygon(0 0,calc(100% - 8px) 0,100% 8px,100% 100%,0 100%)}
.hx-stat::before{content:'';position:absolute;left:9px;top:50%;width:18px;height:18px;margin-top:-9px;background:var(--sc);-webkit-mask:var(--si) center/contain no-repeat;mask:var(--si) center/contain no-repeat;filter:drop-shadow(0 0 4px var(--sc))}
.hx-stat .k{font-size:10.5px;letter-spacing:.09em;color:#8fa3c4}
.hx-stat .v{font:800 19px/1.05 var(--nl-font,system-ui);color:#fff}
.hx-stat.pow{border-left:0}
.hx-stat.pow .v{background:linear-gradient(180deg,#fff8d8,#ffd45a 50%,#ee9a14);-webkit-background-clip:text;background-clip:text;-webkit-text-fill-color:transparent;color:transparent}
.hx-stat.k-hp{--sc:#3ee08f;--si:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24'%3E%3Cpath d='M12 21s-7.5-4.6-9.6-9.2C.9 8.4 3 4.5 6.7 4.5c2.1 0 3.6 1.2 5.3 3.1 1.7-1.9 3.2-3.1 5.3-3.1 3.7 0 5.8 3.9 4.3 7.3C19.5 16.4 12 21 12 21z'/%3E%3C/svg%3E")}
.hx-stat.k-atk{--sc:#ff7a45;--si:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24'%3E%3Cpath d='M20.5 2.5 21.5 3.5 13 13.4l-2.4-2.4zM9.4 12.2l2.4 2.4-1.4 1.4 1.3 1.3-1.4 1.4-1.3-1.3-3.3 3.3-2.4-2.4 3.3-3.3-1.3-1.3 1.4-1.4 1.3 1.3z'/%3E%3C/svg%3E")}
.hx-stat.k-def{--sc:#4aa8ff;--si:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24'%3E%3Cpath d='M12 2 20 5v6c0 5.2-3.4 9.3-8 11-4.6-1.7-8-5.8-8-11V5z'/%3E%3C/svg%3E")}
.hx-stat.k-crit{--sc:#ff5fa2;--si:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24'%3E%3Cpath d='M12 1.5 14.6 9.4 22.5 12l-7.9 2.6L12 22.5l-2.6-7.9L1.5 12l7.9-2.6z'/%3E%3C/svg%3E")}
.hx-stat.k-spd{--sc:#38e1ff;--si:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24'%3E%3Cpath d='M3 6h9l-2 3H3zm2 5h8l-2 3H5zm2 5h6l-2 3H7zM14 4h7l-4 7h4l-9 10 3-8h-4z'/%3E%3C/svg%3E")}
.hx-stat.k-power{--sc:#ffc94a;--si:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24'%3E%3Cpath d='M13.5 1.5 4 13.5h6.5L9 22.5l10.5-13H13z'/%3E%3C/svg%3E")}
.hx-passive{padding:6px 9px;background:linear-gradient(90deg,rgba(62,224,143,.08),transparent);box-shadow:inset 2px 0 0 rgba(62,224,143,.6)}
.hx-trait{border-left:0;background:linear-gradient(90deg,color-mix(in srgb,var(--tc) 16%,rgba(14,24,48,.85)),rgba(10,16,32,.7));box-shadow:inset 3px 0 0 var(--tc),inset 0 0 0 1px color-mix(in srgb,var(--tc) 22%,transparent)}
.hx-tico{filter:drop-shadow(0 0 6px var(--tc))}
/* power chip under the 3D hero */
.hx-powchip{bottom:14px;gap:10px;padding:6px 24px 5px;border:0;background:linear-gradient(180deg,rgba(46,32,6,.88),rgba(12,9,4,.9));box-shadow:inset 0 0 0 1px rgba(255,201,74,.8),inset 0 0 18px rgba(255,170,30,.28)}
.hx-powchip span{font-weight:700;font-size:11px;letter-spacing:3px;color:#e7c46a}
.hx-powchip b{font:800 30px/1 var(--nl-font,system-ui);background:linear-gradient(180deg,#fffbe8,#ffd45a 52%,#e8900f);-webkit-background-clip:text;background-clip:text;-webkit-text-fill-color:transparent;color:transparent;filter:drop-shadow(0 0 8px rgba(255,180,40,.55))}
.hx-arrow{background:linear-gradient(180deg,rgba(20,36,66,.72),rgba(5,7,15,.72));color:#7fefff;text-shadow:0 0 10px rgba(56,225,255,.9)}
.hx-pager{padding:3px 10px;background:rgba(5,7,15,.55);font:700 11.5px var(--nl-font,system-ui);letter-spacing:.12em;color:#9fb3d1}
.hx-voice{background:linear-gradient(180deg,rgba(20,36,66,.75),rgba(5,7,15,.75))}
/* tabs: underline indicator */
.hx-tabs{gap:0;padding:4px 0 0;margin:8px -12px 6px;padding-left:8px;background:linear-gradient(180deg,rgba(9,15,32,.98),rgba(8,13,28,.95));box-shadow:inset 0 -1px 0 rgba(80,200,255,.22),0 6px 12px -8px rgba(0,0,0,.8)}
.hx-tabs .nl-tab{min-height:40px;padding:8px 13px 10px;background:transparent;clip-path:none;color:#7d91b2;font-size:13.5px;letter-spacing:.09em;transition:color .15s,background .15s}
.hx-tabs .nl-tab::after{content:'';position:absolute;left:30%;right:30%;bottom:0;height:2px;background:transparent;transition:left .18s,right .18s,background .18s}
.hx-tabs .nl-tab:not(.active):hover{background:rgba(56,225,255,.05)}
.hx-tabs .nl-tab.active{color:#fff;background:linear-gradient(180deg,transparent 10%,rgba(56,225,255,.2));text-shadow:0 0 10px rgba(56,225,255,.85)}
.hx-tabs .nl-tab.active::after{left:4px;right:4px;height:3px;background:linear-gradient(90deg,transparent,#5eeaff 18%,#fff 50%,#5eeaff 82%,transparent);box-shadow:0 0 10px #38e1ff}
/* talent tree graph */
.hx-tgraph{gap:8px;padding:8px 6px;background:radial-gradient(ellipse 90% 60% at 50% 0,rgba(56,225,255,.08),transparent 70%),rgba(5,9,20,.55);box-shadow:inset 0 0 0 1px rgba(80,200,255,.12)}
.hx-tcol{position:relative;padding:0 3px 6px;background:linear-gradient(180deg,color-mix(in srgb,var(--bc) 16%,transparent),transparent 45%)}
.hx-tcol::before{content:'';position:absolute;left:50%;top:44px;bottom:14px;width:1px;margin-left:-.5px;background:linear-gradient(180deg,color-mix(in srgb,var(--bc) 35%,transparent),transparent);pointer-events:none}
.hx-tbr{position:relative;border-bottom:0;margin-bottom:8px;padding:6px 3px 10px;background:linear-gradient(180deg,color-mix(in srgb,var(--bc) 38%,#0a1224),color-mix(in srgb,var(--bc) 10%,#0a1224));clip-path:polygon(0 0,100% 0,100% calc(100% - 7px),50% 100%,0 calc(100% - 7px))}
.hx-tbr b{color:#fff;text-shadow:0 0 8px var(--bc)}.hx-tbr span{color:color-mix(in srgb,var(--bc) 50%,#cfe0ff)}
.hx-tlink{position:relative;z-index:1;width:4px;height:14px;border-radius:2px;background:linear-gradient(180deg,rgba(138,160,191,.3),rgba(138,160,191,.12))}
.hx-tlink.on{background:linear-gradient(180deg,color-mix(in srgb,var(--bc) 60%,#fff),var(--bc));box-shadow:0 0 8px var(--bc)}
.hx-tnode{z-index:1;min-height:60px;padding:6px 4px 6px;gap:2px;border-color:rgba(138,160,191,.28);background:linear-gradient(180deg,rgba(20,32,60,.96),rgba(8,13,28,.96));transition:filter .15s}
.hx-tnode:hover{filter:brightness(1.15)}
.hx-tnode .hx-ttier{display:inline-flex;align-items:center;justify-content:center;min-width:18px;height:14px;padding:0 3px;font:800 9px/1 var(--nl-font,system-ui);opacity:1;color:#cfe0ff;background:rgba(255,255,255,.07);clip-path:polygon(3px 0,calc(100% - 3px) 0,100% 50%,calc(100% - 3px) 100%,3px 100%,0 50%)}
.hx-tnode .hx-ttag{font-weight:700}
.hx-tnode.on{border-color:var(--bc);background:linear-gradient(180deg,color-mix(in srgb,var(--bc) 52%,#0a1224),color-mix(in srgb,var(--bc) 20%,#060a15));box-shadow:inset 0 0 14px color-mix(in srgb,var(--bc) 45%,transparent),inset 0 1px 0 color-mix(in srgb,var(--bc) 60%,#fff);text-shadow:0 1px 2px rgba(0,0,0,.6)}
.hx-tnode.on .hx-ttier{background:color-mix(in srgb,var(--bc) 70%,#000);color:#fff}
.hx-tnode.on .hx-ttag{color:#fff}
.hx-tnode.can{background:linear-gradient(180deg,color-mix(in srgb,var(--bc) 18%,#0e1830),rgba(8,13,28,.96))}
.hx-tnode.cap{border-width:1px;box-shadow:inset 0 0 0 2px rgba(5,7,15,.85),inset 0 0 0 3px color-mix(in srgb,var(--bc) 65%,transparent),inset 0 0 18px color-mix(in srgb,var(--bc) 25%,transparent)}
.hx-tnode.on.cap{box-shadow:inset 0 0 0 2px rgba(5,7,15,.6),inset 0 0 0 3px #ffe08a,inset 0 0 20px color-mix(in srgb,var(--bc) 55%,transparent)}
.hx-tnode.sel{outline:2px solid var(--nl-gold,#ffc94a);outline-offset:-2px;filter:drop-shadow(0 0 6px rgba(255,201,74,.55))}
.hx-tsel{border-left:0;box-shadow:inset 3px 0 0 var(--bc)}
.hx-tsel-h b{text-shadow:0 0 10px color-mix(in srgb,var(--bc) 70%,transparent)}
/* skills, gear, mastery polish */
.hx-skico{box-shadow:inset 0 0 12px color-mix(in srgb,var(--sc) 45%,transparent);clip-path:polygon(7px 0,100% 0,100% calc(100% - 7px),calc(100% - 7px) 100%,0 100%,0 7px)}
.hx-gear{border-left:0;background:linear-gradient(90deg,color-mix(in srgb,var(--rc) 14%,rgba(14,24,48,.85)),rgba(10,16,32,.7));box-shadow:inset 3px 0 0 var(--rc)}
.hx-pbar{height:8px;box-shadow:inset 0 0 0 1px rgba(255,201,74,.18)}
.hx-pbar .fill{box-shadow:0 0 8px rgba(255,170,40,.6)}
.hx-sb.on{background:linear-gradient(180deg,#fff3c0,#ffc94a 55%,#e8900f);-webkit-background-clip:text;background-clip:text;-webkit-text-fill-color:transparent;filter:drop-shadow(0 0 8px rgba(255,190,60,.65));text-shadow:none}
/* lab rows */
.hx-labrow{background:linear-gradient(100deg,color-mix(in srgb,var(--fc) 16%,rgba(14,24,48,.92)),rgba(8,13,28,.94) 55%)!important;box-shadow:inset 3px 0 0 var(--fc),inset 0 0 0 1px color-mix(in srgb,var(--fc) 30%,transparent)!important}
.hx-lab-por{padding:2px;box-sizing:border-box;background:linear-gradient(155deg,var(--fc),color-mix(in srgb,var(--fc) 25%,#05070f) 60%,var(--fc))!important}
.hx-lab-p b,.hx-teampow b{background:linear-gradient(180deg,#fff8d8,#ffd45a 50%,#ee9a14);-webkit-background-clip:text;background-clip:text;-webkit-text-fill-color:transparent;color:transparent}

/* ================================================================ v3b gfx-collection (Dec 29): touch targets, stat bars, costume strip, skill cards */
@media (pointer:coarse){
  .hx-chip{min-height:44px;padding:0 14px}
  .hx-sort>button{min-height:44px}
  .hx-search{min-height:44px}
  .hx-ftoggle,.hx-freset{min-height:44px}
  .hx-sclear{width:44px;height:44px}
  .hx-tabs .nl-tab{min-height:44px}
}
@media (min-width:900px){
  .hx-frow{flex-direction:row;align-items:center;gap:10px}
  .hx-flabel{flex:0 0 76px;text-align:right}
  .hx-fpanel .hx-fchips{flex-wrap:wrap;overflow:visible;padding-bottom:0}
}
.hx-fpanel{gap:6px;padding:8px 10px}
.hx-flabel{font:700 10.5px/1 var(--nl-font,system-ui);letter-spacing:.16em;color:#7f95b8}
/* stat tiles: value + profile bar */
.hx-stat{padding-bottom:10px}
.hx-sbar{position:absolute;left:34px;right:9px;bottom:5px;height:3px;background:rgba(255,255,255,.08);overflow:hidden;pointer-events:none}
.hx-sbar i{display:block;height:100%;background:linear-gradient(90deg,color-mix(in srgb,var(--sc) 45%,transparent),var(--sc));box-shadow:0 0 6px var(--sc);transform-origin:0 50%;animation:hxBar .7s cubic-bezier(.2,.9,.3,1) both}
@keyframes hxBar{from{transform:scaleX(0)}}
@media (prefers-reduced-motion:reduce){.hx-sbar i{animation:none}}
/* bio: two lines, tap to read all */
.hx-bio{display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:2;overflow:hidden;cursor:pointer;position:relative}
.hx-bio.open{display:block;-webkit-line-clamp:unset}
@media (min-height:820px) and (orientation:landscape){.hx-bio{-webkit-line-clamp:3}}
/* unlock box: the action wrapper must not take a 150px flex-basis in this column */
.hx-unlock .hx-act{flex:none;width:100%}
.hx-unlock .nl-btn.big{min-height:50px}
/* costume strip over the 3D hero */
.hx-costrip{position:absolute;left:50%;bottom:10px;transform:translateX(-50%);z-index:2;display:flex;gap:6px;max-width:calc(100% - 20px);overflow-x:auto;overflow-y:hidden;
  padding:5px 8px;scrollbar-width:none;background:linear-gradient(180deg,rgba(8,14,30,.55),rgba(4,7,16,.78));box-shadow:inset 0 0 0 1px rgba(80,200,255,.18);
  clip-path:polygon(8px 0,calc(100% - 8px) 0,100% 8px,100% 100%,0 100%,0 8px)}
.hx-costrip::-webkit-scrollbar{display:none}
.hx-cos{position:relative;flex:none;width:46px;height:46px;padding:2px;border:0;cursor:pointer;-webkit-tap-highlight-color:transparent;
  background:linear-gradient(155deg,color-mix(in srgb,var(--tc) 55%,#fff),var(--tc) 30%,color-mix(in srgb,var(--tc) 30%,#05070f) 70%,var(--tc));
  clip-path:polygon(6px 0,100% 0,100% calc(100% - 6px),calc(100% - 6px) 100%,0 100%,0 6px);transition:transform .14s var(--nl-ease,ease),filter .15s}
.hx-cos-p{display:block;width:100%;height:100%;overflow:hidden;background:radial-gradient(circle at 50% 35%,color-mix(in srgb,var(--tc) 35%,#0b1224),#05070f);
  clip-path:polygon(5px 0,100% 0,100% calc(100% - 5px),calc(100% - 5px) 100%,0 100%,0 5px)}
.hx-cos-p svg,.hx-cos-p img{width:100%;height:100%;display:block;object-fit:cover}
.hx-cos.off{filter:saturate(.25) brightness(.62)}
.hx-cos.on{background:linear-gradient(155deg,#fff4c4,#ffc94a 30%,#9a6408 70%,#ffd45a);filter:drop-shadow(0 0 6px rgba(255,201,74,.6))}
.hx-cos.sel{transform:translateY(-3px);filter:drop-shadow(0 0 7px rgba(56,225,255,.8)) brightness(1.08)}
.hx-cos:active{transform:scale(.94)}
.hx-cos-eq,.hx-cos-lk{position:absolute;right:2px;top:2px;display:flex;align-items:center;justify-content:center;width:15px;height:15px;font:900 10px/1 var(--nl-font,system-ui);pointer-events:none}
.hx-cos-eq{background:linear-gradient(180deg,#ffe9a3,#f0a417);color:#241500;clip-path:polygon(0 0,100% 0,100% 100%,3px 100%,0 calc(100% - 3px))}
.hx-cos-lk{font-size:10px;background:rgba(5,7,15,.8)}
.hx-view.has-strip .hx-powchip{bottom:72px}
.hx-view.has-strip::after{content:'';position:absolute;left:0;right:0;bottom:0;height:90px;pointer-events:none;background:linear-gradient(0deg,rgba(3,5,12,.55),transparent)}
/* skill cards */
.hx-skill{padding:10px;gap:12px;align-items:flex-start;background:linear-gradient(100deg,color-mix(in srgb,var(--sc) 13%,rgba(16,28,54,.95)),rgba(8,13,28,.95) 62%)}
.hx-skill:not(.ult){box-shadow:inset 0 0 0 1px color-mix(in srgb,var(--sc) 30%,transparent),inset 3px 0 0 var(--sc)}
.hx-skico{position:relative;flex:0 0 54px;height:54px;background:radial-gradient(circle at 50% 40%,color-mix(in srgb,var(--sc) 55%,transparent),rgba(5,7,15,.9) 75%)}
.hx-sklvb{position:absolute;left:0;bottom:0;min-width:18px;height:16px;padding:0 3px;display:flex;align-items:center;justify-content:center;font:800 11px/1 var(--nl-font,system-ui);color:#fff;
  background:color-mix(in srgb,var(--sc) 55%,#05070f);clip-path:polygon(0 0,calc(100% - 4px) 0,100% 4px,100% 100%,0 100%);text-shadow:0 1px 1px #000}
.hx-skname{font-size:16px;letter-spacing:.03em}
.hx-skmeta{flex-wrap:wrap;gap:4px 10px;margin-top:3px}
.hx-skmeta>span{white-space:nowrap}
.hx-skpips{display:grid;grid-template-columns:repeat(10,1fr);gap:2px;margin-top:6px;max-width:230px}
.hx-skpips i{height:4px;background:rgba(138,160,191,.16)}
.hx-skpips i.can{background:rgba(138,160,191,.36)}
.hx-skpips i.on{background:var(--sc);box-shadow:0 0 4px color-mix(in srgb,var(--sc) 70%,transparent)}
.hx-skill.ult .hx-skpips i.on{background:var(--nl-gold,#ffc94a)}
.hx-skill .hx-act{align-self:center}
.hx-style{margin-top:12px}
/* phones in portrait: tighter header, the 3D view keeps a little more room */
@media (max-width:560px) and (orientation:portrait){
  .hx-head-por{flex-basis:60px;height:60px}
  .hx-name{font-size:22px!important}
  .hx-view{flex-basis:47%}
  .hx-cos{width:44px;height:44px}
  .hx-colhead{margin-bottom:4px}
}
@media (orientation:landscape) and (max-height:520px){
  .hx-colhead{margin-bottom:4px;align-items:center}
  .hx-colhead .nl-title{display:none}
  .hx-searchrow{margin-bottom:4px}
  .hx-fpanel{max-height:34vh}
  .hx-costrip{bottom:6px;padding:3px 6px}
  .hx-view.has-strip .hx-powchip{bottom:62px}
  .hx-cos{width:44px;height:44px}
}
`;
