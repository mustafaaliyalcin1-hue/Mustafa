// NOVA LEJYON v2 — Kostüm Galerisi (agent ui-costumes).
// Exports:
//   costumePanel(container, heroId) → { refresh(), dispose() }   hero detail "Kostüm" tab, grouped by tier
//   costumeIndex() → { n, hero:Uint16Array, tier:Uint8Array, price:Int32Array, cid:string[], heroes, total }
//        lightweight hero × tier index of every costume (20,330) built WITHOUT generating lazy costumes
//   queryCostumes({ q, tiers:[tierId], cls, hero, own:'all'|'owned'|'notowned'|'ready', sort }) → { list:Int32Array (entry ids), total, tierCounts }
//   costumeUnlockInfo(heroId, costumeOrId) → { kind, owned, can, reason, label, hint, price, heroUnlocked }
//   ownedCostumeCount() → number, TIER_COLORS, CSS
// Registers screen 'costumes' (Kostüm Galerisi): weekly featured banner, search (hero name), tier/class/ownership filters, sort,
// virtualized grid (only visible cards exist in the DOM; only visible cards touch hero.costumes), detail with 3D preview / Dene / unlock / Giy.
// Params: go('costumes', { hero?: heroId, tier?: tierId, q?: text }).
// Unlocking goes through progression.unlockCostume / costumeUnlockState (economy-v2) when present; otherwise only crystal-buyable
// costumes can be bought (progression.buyCostume). Event / secret costumes are never sold for crystals here.
import { HERO_LIST, HERO } from '../data/heroes.js';
import * as HD from '../data/heroes.js';
import * as GC from '../gen/costumes.js';
import { getS } from '../core/save.js';
import { on } from '../core/events.js';
import { fmt, hashStr, seeded } from '../core/util.js';
import { injectCSS, h } from './dom.js';
import * as Shell from './shell.js';
import * as SC from './showcase.js';
import * as Art from './portraits.js';
import * as P from '../meta/progression.js';
import * as AU from '../audio/audio.js';
import * as EV from '../meta/events.js';
import * as ACHM from '../meta/achievements.js';

// ---------------------------------------------------------------- small shared helpers
const sc = () => SC.showcase || Shell.showcase || null;
const sfx = (n) => { try { AU.audio?.play?.(n); } catch (e) { /* no audio */ } };
const toast = (t, type) => { try { if (Shell.toast) Shell.toast(t, type ? { type } : undefined); else console.log('[toast]', t); } catch (e) { console.log('[toast]', t); } };
const go = (name, params) => { try { return Shell.go?.(name, params); } catch (e) { console.warn(e); return false; } };
const STAT_TR = { hp: 'Can', atk: 'Saldırı', def: 'Savunma', crit: 'Kritik', spd: 'Hız', power: 'Güç' };
const num = (n) => String(Math.max(0, Math.floor(n || 0))).replace(/\B(?=(\d{3})+(?!\d))/g, '.'); // 20330 → "20.330"
const safe = (f, d) => { try { const v = f(); return v === undefined ? d : v; } catch (e) { return d; } };
const normTR = (s) => {
  if (typeof HD.normTR === 'function') return safe(() => HD.normTR(s), '');
  return String(s || '').toLocaleLowerCase('tr-TR').replace(/ı/g, 'i').replace(/ğ/g, 'g').replace(/ü/g, 'u').replace(/ş/g, 's').replace(/ö/g, 'o').replace(/ç/g, 'c').replace(/â/g, 'a').replace(/î/g, 'i').replace(/û/g, 'u');
};

// ---------------------------------------------------------------- tiers
const FALLBACK_TIERS = [
  ['base', 'Normal', 0, 'free'], ['gelismis', 'Gelişmiş', 150, 'crystals'], ['efsanevi', 'Efsanevi', 400, 'crystals'],
  ['kozmik', 'Kozmik', 700, 'crystals'], ['alt_evren', 'Alternatif Evren', 500, 'crystals'], ['gelecek', 'Gelecek', 500, 'crystals'],
  ['gecmis', 'Geçmiş', 450, 'crystals'], ['etkinlik', 'Özel Etkinlik', 0, 'event'], ['animasyonlu', 'Animasyonlu', 900, 'crystals'], ['gizli', 'Gizli', 0, 'secret'],
].map(([id, name, price, kind], idx) => ({ id, name, price, kind, idx, desc: '' }));
const TIERS = (Array.isArray(GC.TIERS) && GC.TIERS.length ? GC.TIERS : FALLBACK_TIERS);
const TIER_IDS = TIERS.map(t => t.id);
const TIER_IX = Object.fromEntries(TIER_IDS.map((id, i) => [id, i]));
export const TIER_COLORS = {
  base: '#94a3b8', gelismis: '#22c55e', efsanevi: '#f59e0b', kozmik: '#a855f7', alt_evren: '#ef4444',
  gelecek: '#22d3ee', gecmis: '#c08457', etkinlik: '#ec4899', animasyonlu: '#2dd4bf', gizli: '#818cf8',
};
const tierColor = (t) => TIER_COLORS[t] || '#94a3b8';
const tierName = (t) => TIERS[TIER_IX[t]]?.name || t;
function tierOfCostume(c) {
  const t = safe(() => GC.costumeTierOf?.(c), null) || c?.tier || (c?.id === 'base' ? 'base' : null);
  return TIER_IX[t] !== undefined ? t : (c?.id === 'base' ? 'base' : 'gelismis');
}
function tierBadge(t, extra = '') {
  return h('span', { class: 'cx-tier ' + extra, style: `--tc:${tierColor(t)}` }, tierName(t));
}

// ---------------------------------------------------------------- save helpers
function heroSave(id) {
  return getS().heroes?.[id] || { unlocked: false, shards: 0, level: 1, stars: 1, tier: 1, costume: 'base', costumes: ['base'], skills: [1, 1, 1, 1], gear: {} };
}
/** Owned = base of an unlocked hero, or a costume id present in the hero's save list (bought / granted). */
function ownsEntry(heroId, cid) {
  const s = getS().heroes?.[heroId];
  if (!s) return false;
  if (cid === 'base') return !!s.unlocked;
  return Array.isArray(s.costumes) && s.costumes.includes(cid);
}
const lastErr = () => safe(() => P.lastError?.() || '', '');

// ---------------------------------------------------------------- index (hero × tier, no lazy generation)
let IDX = null;
/** True when hero.costumes is still an un-run lazy getter (generated heroes). */
function isLazy(hero) {
  const d = Object.getOwnPropertyDescriptor(hero, 'costumes');
  return !!(d && typeof d.get === 'function');
}
export function costumeIndex() {
  if (IDX) return IDX;
  const heroes = HERO_LIST;
  const hs = [], ts = [], ps = [], cs = [];
  const heroPos = Object.create(null);
  const nameKey = new Array(heroes.length);
  for (let hi = 0; hi < heroes.length; hi++) {
    const hero = heroes[hi];
    heroPos[hero.id] = hi;
    nameKey[hi] = ' ' + normTR((hero.name || '') + ' ' + (hero.epithet || '') + ' ' + hero.id).replace(/[^a-z0-9]+/g, ' ').trim();
    if (hero.gen && isLazy(hero)) {
      // generated heroes always get exactly one costume per tier, id = tier id (src/gen/costumes.js makeCostumes)
      for (let t = 0; t < TIERS.length; t++) { hs.push(hi); ts.push(t); ps.push(TIERS[t].kind === 'crystals' ? (TIERS[t].price | 0) : -1); cs.push(TIER_IDS[t]); }
      continue;
    }
    const list = safe(() => hero.costumes, []) || [];
    for (const c of list) {
      if (!c || !c.id) continue;
      const t = tierOfCostume(c);
      hs.push(hi); ts.push(TIER_IX[t]); cs.push(c.id);
      ps.push(isBuyable(c) ? priceOf(c) : -1);
    }
  }
  const n = hs.length;
  IDX = { n, total: n, heroes, heroPos, nameKey, hero: Uint16Array.from(hs), tier: Uint8Array.from(ts), price: Int32Array.from(ps), cid: cs };
  return IDX;
}
/** Index entry → costume object (forces that one hero's lazy costumes only). */
function costumeOfEntry(e) {
  const ix = costumeIndex();
  const hero = ix.heroes[ix.hero[e]];
  return findCostume(hero?.id, ix.cid[e]);
}
function findCostume(heroId, cid) {
  const list = safe(() => HERO[heroId]?.costumes, null) || [];
  return list.find(c => c && c.id === cid) || null;
}

// ---------------------------------------------------------------- unlock rules
const priceOf = (c) => (c?.unlock && Number.isFinite(+c.unlock.crystals) ? +c.unlock.crystals : (c?.price?.crystals | 0)) | 0;
/** Crystal-purchasable? Event / secret costumes carry price 0 and buyable:false — never sold for crystals. */
function isBuyable(c) {
  if (!c || c.id === 'base') return false;
  if (c.buyable === false) return false;
  if (c.unlock && typeof c.unlock === 'object') return Number.isFinite(+c.unlock.crystals) && +c.unlock.crystals > 0;
  return c.buyable === true || (c.price?.crystals | 0) > 0;
}
function kindOf(c) {
  if (!c || c.id === 'base') return 'base';
  const u = c.unlock || {};
  if (u.event) return 'event';
  if (u.achievement) return 'achievement';
  if (u.mastery !== undefined && u.mastery !== null) return 'mastery';
  if (u.quest) return 'quest';
  if (isBuyable(c)) return 'crystals';
  const tk = TIERS[TIER_IX[tierOfCostume(c)]]?.kind;
  return tk === 'event' ? 'event' : tk === 'secret' ? 'achievement' : 'crystals';
}
function eventNo(c) { const m = /(\d+)/.exec(String(c?.unlock?.event || '')); return m ? m[1] : ''; }
function methodLabel(c) {
  switch (kindOf(c)) {
    case 'base': return 'Kahramanla gelir';
    case 'crystals': return fmt(priceOf(c)) + ' kristal';
    case 'event': return 'Etkinlik' + (eventNo(c) ? ' #' + eventNo(c) : '');
    case 'achievement': return 'Gizli başarım';
    case 'mastery': return 'Ustalık ' + (c.unlock.mastery | 0);
    case 'quest': return 'Özel görev';
  }
  return '';
}
const KIND_ICON = { base: '✓', crystals: '◆', event: '✦', achievement: '♛', mastery: '★', quest: '⚑' };
function defaultHint(c, heroName) {
  const k = kindOf(c);
  if (c?.hint) return c.hint;
  if (k === 'event') return 'Özel etkinlik mağazasında etkinlik jetonlarıyla alınır.';
  if (k === 'mastery') return `Gizli: ${heroName} ile Ustalık ${c.unlock.mastery | 0}. seviyeye ulaş.`;
  if (k === 'achievement') return 'Gizli: bir gizli başarımın ödülü. Başarımlar ekranına bak.';
  if (k === 'quest') return `Gizli: ${heroName} ile ilgili özel bir görevi tamamla.`;
  if (k === 'base') return 'Kahramanı açtığında kendiliğinden gelir.';
  return '';
}
function masteryLv(heroId) {
  const m = safe(() => P.mastery?.(heroId), null);
  if (typeof m === 'number') return m;
  return m && Number.isFinite(+m.lv) ? +m.lv : (m && Number.isFinite(+m.level) ? +m.level : null);
}

// event shop / achievement lookups (events.js / achievements.js; both optional)
let shopMemo = { t: 0, list: null };
function eventShopList() {
  const now = Date.now();
  if (shopMemo.list && now - shopMemo.t < 1500) return shopMemo.list;
  shopMemo = { t: now, list: safe(() => EV.eventShop?.(), null) || [] };
  return shopMemo.list;
}
function eventInfo(heroId, c) {
  const id = c?.unlock?.event || null;
  const def = id ? safe(() => EV.EVENTS?.[id], null) : null;
  const cur = safe(() => EV.currentEvent?.(), null);
  const entry = eventShopList().find(x => x && x.kind === 'costume' && x.heroId === heroId && x.costumeId === c?.id) || null;
  return { id, name: def?.name || '', active: !!(cur && cur.id === id), entry, tokens: safe(() => EV.tokens?.(), 0) | 0 };
}
function achInfo(heroId, c) {
  const id = c?.unlock?.achievement || (tierOfCostume(c) === 'gizli' ? safe(() => ACHM.GIZLI_COSTUME_ACH?.[heroId], null) : null);
  if (!id) return null;
  const def = safe(() => ACHM.ACH?.[id], null);
  const st = safe(() => ACHM.achState?.(id), null);
  return { id, def, st, name: def && (st?.revealed !== false) ? def.name : '' };
}

/**
 * Unlock state of one costume for the current save.
 * kind: base|crystals|event|achievement|mastery|quest · can: unlockable right now · reason: Turkish why-not (or '') · label: method text.
 * Prefers progression.costumeUnlockState(heroId, cid) (economy-v2) and falls back to local rules.
 */
export function costumeUnlockInfo(heroId, cOrId) {
  const c = typeof cOrId === 'string' ? findCostume(heroId, cOrId) : cOrId;
  const hero = HERO[heroId];
  const hs = heroSave(heroId);
  const info = { kind: kindOf(c), owned: !!c && ownsEntry(heroId, c.id), can: false, reason: '', label: c ? methodLabel(c) : '', hint: c ? defaultHint(c, hero?.name || 'Bu kahraman') : '',
    price: c && isBuyable(c) ? priceOf(c) : 0, heroUnlocked: !!hs.unlocked, progress: null };
  if (!c) { info.reason = 'Kostüm bulunamadı'; return info; }
  if (info.owned) return info;
  if (info.kind === 'base') { info.reason = hs.unlocked ? '' : 'Kahraman kilitli'; return info; } // base comes with the hero
  if (info.kind === 'mastery') { const lv = masteryLv(heroId); if (lv !== null) info.progress = { have: lv, need: c.unlock.mastery | 0 }; }
  if (info.kind === 'event') return eventUnlock(info, heroId, c);
  const ext = safe(() => P.costumeUnlockState?.(heroId, c.id), null);
  if (ext && typeof ext === 'object') {
    if (ext.owned === true || ext.state === 'owned') { info.owned = true; return info; }
    const can = ext.can ?? ext.ok ?? ext.canUnlock ?? ext.available ?? (ext.state === 'available' || ext.state === 'ready' || ext.state === 'unlockable');
    info.can = !!can;
    const why = ext.reason ?? ext.why ?? ext.error;
    if (typeof why === 'string') info.reason = info.can ? '' : why;
    if (typeof ext.hint === 'string' && ext.hint) info.hint = ext.hint;
    if (ext.progress && typeof ext.progress === 'object') info.progress = ext.progress;
    if (!info.can && !info.reason) info.reason = !hs.unlocked ? 'Kahraman kilitli' : info.hint || 'Henüz açılamaz';
    if (info.kind === 'crystals' && !hs.unlocked) { info.can = false; info.reason = 'Kahraman kilitli'; }
    return decorateAch(info, heroId, c);
  }
  if (typeof ext === 'string') {
    if (ext === 'owned') { info.owned = true; return info; }
    info.can = ext === 'available' || ext === 'ready' || ext === 'unlockable';
  }
  // ---- local fallback rules
  if (!hs.unlocked) { info.can = false; info.reason = 'Kahraman kilitli'; return info; }
  switch (info.kind) {
    case 'crystals':
      info.can = (getS().crystals | 0) >= info.price;
      info.reason = info.can ? '' : 'Yetersiz kristal';
      break;
    case 'mastery': {
      const lv = masteryLv(heroId), need = c.unlock.mastery | 0;
      info.progress = lv === null ? null : { have: lv, need };
      info.can = typeof ext === 'string' ? info.can : (lv !== null && lv >= need && typeof P.unlockCostume === 'function');
      info.reason = info.can ? '' : (lv === null ? info.hint : `Ustalık ${lv}/${need}`);
      break;
    }
    case 'event': info.reason = info.can ? '' : 'Etkinlik mağazasından alınır'; break;
    case 'base': info.reason = ''; break;
    default: info.reason = info.can ? '' : info.hint;
  }
  return decorateAch(info, heroId, c);
}
/** Event costumes are sold only by the weekly Etkinlik Mağazası (event tokens), never for crystals. */
function eventUnlock(info, heroId, c) {
  const ev = eventInfo(heroId, c);
  info.event = ev;
  if (ev.name) info.label = 'Etkinlik: ' + ev.name;
  if (ev.entry && !ev.entry.owned && ev.entry.left !== 0) {
    info.price = 0; info.tokenPrice = ev.entry.price | 0;
    info.can = ev.tokens >= info.tokenPrice;
    info.reason = info.can ? '' : `Bu hafta Etkinlik Mağazası'nda: ${fmt(info.tokenPrice)} jeton (sende ${fmt(ev.tokens)})`;
    info.hint = `Bu hafta Etkinlik Mağazası'nda ${fmt(info.tokenPrice)} etkinlik jetonuna satılıyor.`;
  } else {
    info.can = false;
    info.reason = ev.active ? 'Bu haftaki etkinlikte ama mağaza vitrininde değil' : (ev.name ? `"${ev.name}" etkinliği döndüğünde mağazada çıkabilir` : 'Etkinlik mağazasından alınır');
  }
  return info;
}
function decorateAch(info, heroId, c) {
  if (info.kind !== 'achievement') return info;
  const a = achInfo(heroId, c);
  if (!a) return info;
  info.ach = a;
  if (a.name) info.label = 'Başarım: ' + a.name;
  if (a.st && Number.isFinite(+a.st.goal) && +a.st.goal > 0) info.progress = { have: +a.st.p || 0, need: +a.st.goal };
  if (a.st?.done && !a.st.claimed) info.reason = 'Başarım tamamlandı — ödülü Başarımlar ekranından al';
  else if (a.def?.desc && a.st?.revealed !== false && !info.can) info.reason = a.def.desc;
  return info;
}

// ---------------------------------------------------------------- actions
async function doUnlock(heroId, c, after) {
  if (!c) return false;
  const hero = HERO[heroId];
  const st = costumeUnlockInfo(heroId, c);
  if (st.owned) { toast('Bu kostüme zaten sahipsin'); return false; }
  if (st.kind === 'event') { // token purchase in the weekly event shop (events.js); works for locked heroes like the event shop itself
    if (!st.can || !st.event?.entry || typeof EV.buyEventItem !== 'function') { sfx('ui_error'); toast(st.reason || st.hint || 'Etkinlik mağazasından alınır.', 'err'); return false; }
    let ok = true;
    if (Shell.confirm) { try { ok = await Shell.confirm(`"${c.name}" kostümünü ${fmt(st.tokenPrice)} etkinlik jetonuna almak istiyor musun?`); } catch (e) { ok = true; } }
    if (!ok) return false;
    const r = safe(() => EV.buyEventItem(st.event.entry.id), null);
    shopMemo.list = null;
    if (r?.ok) { sfx('ui_buy'); toast(`"${c.name}" alındı!`, 'gold'); } else { sfx('ui_error'); toast(r?.reason || 'Satın alma başarısız.', 'err'); }
    after?.();
    return !!r?.ok;
  }
  if (!st.heroUnlocked) { sfx('ui_error'); toast(`Kahraman kilitli — önce ${hero?.name || 'kahramanı'} aç.`, 'err'); return false; }
  if (!st.can) {
    sfx('ui_error');
    if (st.kind === 'crystals') toast(st.reason || 'Yetersiz kristal', 'err');
    else toast(st.hint || st.reason || 'Bu kostüm henüz açılamaz.', 'err');
    return false;
  }
  if (st.kind === 'crystals' && st.price > 0 && Shell.confirm) {
    let ok = true;
    try { ok = await Shell.confirm(`${hero?.name || ''} için "${c.name}" kostümünü ${fmt(st.price)} kristale açmak istiyor musun?`); } catch (e) { ok = true; }
    if (!ok) return false;
  }
  let res = false;
  try {
    if (typeof P.unlockCostume === 'function') res = P.unlockCostume(heroId, c.id);
    else if (st.kind === 'crystals' && isBuyable(c)) res = P.buyCostume?.(heroId, c.id); // fallback only for crystal-buyable costumes
    else res = false;
  } catch (e) { console.error(e); res = false; }
  const ok = res === true || (res && typeof res === 'object' && (res.ok === true || res.success === true));
  if (ok) { sfx('ui_buy'); toast(`"${c.name}" açıldı! Giymek için "Giy"e dokun.`, 'gold'); }
  else { sfx('ui_error'); toast((res && typeof res === 'object' && (res.reason || res.error)) || lastErr() || 'Kostüm açılamadı.', 'err'); }
  after?.();
  return ok;
}

function doEquip(heroId, c, after) {
  if (!c) return false;
  if (!heroSave(heroId).unlocked) { sfx('ui_error'); toast('Kahraman kilitli', 'err'); return false; }
  if (!ownsEntry(heroId, c.id)) { sfx('ui_error'); toast('Önce bu kostümü açmalısın', 'err'); return false; }
  let res = false;
  try { res = P.setCostume?.(heroId, c.id); } catch (e) { console.error(e); }
  if (res) { sfx('levelup'); toast(`${HERO[heroId]?.name || ''}: "${c.name}" giyildi`); try { sc()?.setHero?.(heroId, c.id); } catch (e) { } }
  else { sfx('ui_error'); toast(lastErr() || 'Kostüm giyilemedi.', 'err'); }
  after?.();
  return !!res;
}

/** Where to go to progress a non-crystal unlock (real screens; shell toasts "Yakında" if one isn't registered). */
function gotoSource(heroId, kind) {
  if (kind === 'event') return go('events');
  if (kind === 'achievement') return go('achievements');
  if (kind === 'mastery') return go('hero', { id: heroId, tab: 'ustalik' });
  if (kind === 'quest') return go('sagas');
  return false;
}
const openLabel = (st) => st.kind === 'event' ? `Al · ${fmt(st.tokenPrice || 0)} jeton` : 'Aç';
const SOURCE_BTN = { event: 'Etkinlikler', achievement: 'Başarımlar', mastery: 'Ustalık', quest: 'Görevler' };

function preview(heroId, cid) { try { sc()?.setHero?.(heroId, cid); } catch (e) { console.warn('showcase', e); } sfx('ui_click'); }

function fmtBonus(b) {
  if (!b) return '';
  const out = [];
  for (const k in b) {
    const v = b[k]; if (!v || typeof v !== 'number') continue;
    const name = STAT_TR[k] || k;
    if (Math.abs(v) < 1) out.push(`${name} +%${Math.round(v * 100)}`);
    else if (k === 'crit') out.push(`${name} +%${v}`);
    else out.push(`${name} +${fmt(v)}`);
  }
  return out.join(' · ');
}

/** Portrait element (data URL / SVG markup from portraits.js) with a colored fallback. */
function fillPortrait(d, heroId, cid) {
  let p = null;
  try { p = Art.portrait?.(heroId, cid); } catch (e) { console.warn('portrait', e); }
  d.textContent = '';
  if (typeof p === 'string' && p.trim().startsWith('<')) d.innerHTML = p;
  else if (typeof p === 'string' && p) d.appendChild(h('img', { src: p, alt: '', draggable: 'false', decoding: 'async' }));
  else d.appendChild(h('span', { class: 'cx-initial' }, (HERO[heroId]?.name || '?').slice(0, 1)));
}
function portraitEl(heroId, cid, cls = '') {
  const c = HERO[heroId]?.model?.colors || {};
  const d = h('div', { class: 'cx-portrait ' + cls, style: `background:radial-gradient(circle at 50% 35%, ${c.accent || '#22d3ee'}, ${c.primary || '#1e293b'} 62%, #05070f)` });
  fillPortrait(d, heroId, cid);
  return d;
}
function crystalCostEl(n) {
  const have = getS().crystals | 0;
  return h('span', { class: 'nl-cost crystal cx-cost' + (n > have ? ' bad' : '') }, n ? fmt(n) : 'Ücretsiz');
}

// ---------------------------------------------------------------- counters
/** Number of costumes the player owns (base of unlocked heroes + every bought/granted costume of a known hero). */
export function ownedCostumeCount() {
  let n = 0;
  const saves = getS().heroes || {};
  for (const id in saves) {
    const s = saves[id], hero = HERO[id];
    if (!s || !hero) continue;
    const list = Array.isArray(s.costumes) ? s.costumes : [];
    const lazy = hero.gen && isLazy(hero);
    for (const cid of new Set(list)) {
      if (cid === 'base') { if (s.unlocked) n++; continue; }
      if (lazy ? TIER_IX[cid] !== undefined : !!findCostume(id, cid)) n++;
    }
    if (s.unlocked && !list.includes('base')) n++;
  }
  return n;
}

// ---------------------------------------------------------------- query (filter + sort over the index)
const SORTS = [['onerilen', 'Önerilen'], ['kademe', 'Kademe'], ['fiyat', 'Fiyat ↑'], ['ad', 'Kahraman A→Z'], ['nadirlik', 'Nadirlik ↓']];
let nameRank = null;
function heroNameRank() {
  if (nameRank) return nameRank;
  const ix = costumeIndex();
  const order = ix.heroes.map((hh, i) => i);
  let col = null; try { col = new Intl.Collator('tr', { sensitivity: 'base' }); } catch (e) { }
  order.sort((a, b) => col ? col.compare(ix.heroes[a].name || '', ix.heroes[b].name || '') : String(ix.heroes[a].name).localeCompare(String(ix.heroes[b].name)));
  nameRank = new Uint16Array(ix.heroes.length);
  order.forEach((hi, r) => { nameRank[hi] = r; });
  return nameRank;
}

/**
 * Filter + sort the whole costume index.
 * opts: q (hero name text), tiers (array/Set of tier ids, empty = all), cls (class id|'all'), hero (heroId|null),
 *       own: 'all'|'owned'|'notowned'|'ready' (unlockable right now), sort: onerilen|kademe|fiyat|ad|nadirlik.
 * Only heroes the player has unlocked are checked for 'ready' (locked heroes can't unlock costumes), so no lazy costume is forced for them.
 */
export function queryCostumes(opts = {}) {
  const ix = costumeIndex();
  const o = opts || {};
  const H = ix.heroes, nh = H.length;
  const terms = normTR(o.q || '').split(/[^a-z0-9]+/).filter(Boolean);
  const tierSet = o.tiers instanceof Set ? o.tiers : new Set(Array.isArray(o.tiers) ? o.tiers : (o.tiers ? [o.tiers] : []));
  const tierMask = new Uint8Array(TIERS.length);
  const anyTier = tierSet.size === 0;
  for (const t of tierSet) if (TIER_IX[t] !== undefined) tierMask[TIER_IX[t]] = 1;
  const cls = o.cls && o.cls !== 'all' ? o.cls : null;
  const own = o.own || 'all';
  const saves = getS().heroes || {};
  const team = new Set(getS().team || []);
  // hero-level pass
  const pass = new Uint8Array(nh), rank = new Uint8Array(nh);
  for (let hi = 0; hi < nh; hi++) {
    const hero = H[hi];
    if (o.hero && hero.id !== o.hero) continue;
    if (cls && hero.cls !== cls) continue;
    if (terms.length) { const k = ix.nameKey[hi]; let ok = true; for (const t of terms) if (!k.includes(' ' + t) && !k.includes(t)) { ok = false; break; } if (!ok) continue; }
    if (own === 'ready' && !saves[hero.id]?.unlocked) continue;
    pass[hi] = 1;
    const s = saves[hero.id];
    rank[hi] = team.has(hero.id) ? 0 : s?.unlocked ? 1 : 2;
  }
  const tierCounts = new Array(TIERS.length).fill(0);
  const out = [];
  for (let e = 0; e < ix.n; e++) {
    const hi = ix.hero[e];
    if (!pass[hi]) continue;
    if (own !== 'all') {
      const hero = H[hi], cid = ix.cid[e];
      const o2 = ownsEntry(hero.id, cid);
      if (own === 'owned' && !o2) continue;
      if (own === 'notowned' && o2) continue;
      if (own === 'ready') { if (o2) continue; const c = costumeOfEntry(e); if (!c || !costumeUnlockInfo(hero.id, c).can) continue; }
    }
    const t = ix.tier[e];
    tierCounts[t]++;
    if (!anyTier && !tierMask[t]) continue;
    out.push(e);
  }
  // sort
  const sort = o.sort || 'onerilen';
  let key = null;
  if (sort === 'onerilen') key = (e) => rank[ix.hero[e]] * 1e6 + ix.hero[e] * 16 + ix.tier[e];
  else if (sort === 'kademe') key = (e) => ix.tier[e] * 1e6 + rank[ix.hero[e]] * 1e5 + ix.hero[e];
  else if (sort === 'fiyat') key = (e) => (ix.price[e] < 0 ? 1e9 : ix.price[e] * 1e5) + ix.hero[e] * 16 + ix.tier[e];
  else if (sort === 'ad') { const nr = heroNameRank(); key = (e) => nr[ix.hero[e]] * 16 + ix.tier[e]; }
  else if (sort === 'nadirlik') key = (e) => (9 - (H[ix.hero[e]].rarity | 0)) * 1e6 + ix.hero[e] * 16 + ix.tier[e];
  const list = Int32Array.from(out);
  if (key && sort !== 'onerilen_raw') {
    const k = new Float64Array(ix.n);
    for (let i = 0; i < list.length; i++) k[list[i]] = key(list[i]);
    list.sort((a, b) => k[a] - k[b]);
  }
  return { list, total: list.length, tierCounts };
}

// ---------------------------------------------------------------- weekly featured
function weekInfo(t = Date.now()) {
  const d = new Date(t); d.setHours(0, 0, 0, 0);
  const day = (d.getDay() + 6) % 7; // 0 = Monday
  const thu = new Date(d); thu.setDate(d.getDate() - day + 3);
  const jan4 = new Date(thu.getFullYear(), 0, 4);
  const wk = 1 + Math.round(((thu - jan4) / 864e5 - 3 + ((jan4.getDay() + 6) % 7)) / 7);
  const next = new Date(d); next.setDate(d.getDate() + (7 - day));
  return { key: thu.getFullYear() + '-W' + wk, msLeft: Math.max(0, next - t) };
}
const FEAT_TIERS = ['kozmik', 'animasyonlu', 'efsanevi', 'alt_evren', 'gelecek', 'gecmis'];
/** 5 featured costumes of the ISO week (deterministic): up to 2 from heroes the player owns, the rest from the whole roster. */
function weeklyFeatured() {
  const ix = costumeIndex();
  const rnd = seeded(hashStr('cx-week:' + weekInfo().key));
  const owned = ix.heroes.filter(x => getS().heroes?.[x.id]?.unlocked);
  const picks = [], seen = new Set();
  const add = (hero) => {
    if (!hero || seen.has(hero.id)) return;
    const tier = FEAT_TIERS[Math.floor(rnd() * FEAT_TIERS.length)];
    const list = safe(() => hero.costumes, []) || [];
    const c = list.find(x => tierOfCostume(x) === tier) || list.find(x => x.id !== 'base' && isBuyable(x));
    if (!c) return;
    seen.add(hero.id); picks.push({ heroId: hero.id, cid: c.id });
  };
  for (let i = 0; i < 6 && picks.length < 2 && owned.length; i++) add(owned[Math.floor(rnd() * owned.length)]);
  for (let i = 0; i < 20 && picks.length < 5; i++) add(ix.heroes[Math.floor(rnd() * ix.heroes.length)]);
  return picks;
}
function leftText(ms) {
  const hrs = Math.floor(ms / 36e5), d = Math.floor(hrs / 24);
  return d > 0 ? `${d}g ${hrs % 24}s` : `${hrs}s ${Math.floor(ms / 6e4) % 60}dk`;
}

// ---------------------------------------------------------------- costume tab component (hero detail)
/**
 * Renders one hero's costumes into `container`, grouped by tier (Normal → Gizli), with Dene / unlock / Giy.
 * Returns { refresh(), dispose() }. dispose() reverts the showcase preview to the equipped costume.
 */
export function costumePanel(container, heroId) {
  injectCSS(CSS);
  const hero = HERO[heroId];
  let previewing = null;
  const root = h('div', { class: 'cx-panel' });
  container.appendChild(root);

  function render() {
    root.textContent = '';
    if (!hero) { root.appendChild(h('div', { class: 'nl-sub' }, 'Kahraman bulunamadı.')); return; }
    const hs = heroSave(heroId);
    const cur = hs.costume || 'base';
    const list = safe(() => hero.costumes, []) || [];
    const ownedN = list.filter(c => ownsEntry(heroId, c.id)).length;
    root.appendChild(h('div', { class: 'cx-ptop' },
      h('div', { class: 'cx-hint nl-sub' },
        hs.unlocked ? `Sahip olunan ${ownedN} / ${list.length} · Kostümler modeli, efektleri ve bonusları değiştirir.` : 'Kahraman kilitli — kostümleri yine de önizleyebilirsin.'),
      h('button', { class: 'nl-btn small cx-gal', onclick: () => go('costumes', { hero: heroId }) }, 'Galeride Aç')));
    const groups = TIERS.map(t => ({ t: t.id, items: [] }));
    for (const c of list) groups[TIER_IX[tierOfCostume(c)] ?? 1].items.push(c);
    const wrap = h('div', { class: 'cx-list' });
    for (const g of groups) {
      if (!g.items.length) continue;
      wrap.appendChild(h('div', { class: 'cx-tierhead', style: `--tc:${tierColor(g.t)}` }, tierBadge(g.t), h('span', { class: 'cx-tierdesc' }, TIERS[TIER_IX[g.t]]?.desc || '')));
      for (const c of g.items) wrap.appendChild(row(c, hs, cur));
    }
    root.appendChild(wrap);
  }

  function row(c, hs, cur) {
    const st = costumeUnlockInfo(heroId, c);
    const worn = cur === c.id;
    const card = h('div', { class: 'nl-card cx-row' + (worn ? ' worn' : '') + (previewing === c.id ? ' previewing' : '') + (st.owned ? ' owned' : ''), style: `--tc:${tierColor(tierOfCostume(c))}`, 'data-t': tierOfCostume(c) });
    card.appendChild(portraitEl(heroId, c.id, 'cx-por'));
    const showHint = !st.owned && st.kind !== 'crystals' && st.kind !== 'base';
    card.appendChild(h('div', { class: 'cx-info' },
      h('div', { class: 'cx-name' }, c.name || c.id, worn ? h('span', { class: 'nl-badge cx-worn' }, 'GİYİLİ') : st.owned ? h('span', { class: 'nl-badge cx-own' }, 'SAHİPSİN') : null),
      h('div', { class: 'cx-desc' }, c.desc || ''),
      fmtBonus(c.bonus) ? h('div', { class: 'cx-bonus' }, 'Bonus: ' + fmtBonus(c.bonus)) : null,
      !st.owned ? h('div', { class: 'cx-method' }, (KIND_ICON[st.kind] || '') + ' ' + st.label) : null,
      showHint && st.hint ? h('div', { class: 'cx-hinttxt' }, st.hint) : null));
    const acts = h('div', { class: 'cx-acts' });
    acts.appendChild(h('button', { class: 'nl-btn small', onclick: () => { previewing = c.id; preview(heroId, c.id); render(); } }, previewing === c.id ? 'Önizleniyor' : 'Dene'));
    if (worn) acts.appendChild(h('button', { class: 'nl-btn small is-off', onclick: () => toast('Bu kostüm zaten giyili') }, 'Giyili'));
    else if (st.owned) acts.appendChild(h('button', { class: 'nl-btn small primary' + (hs.unlocked ? '' : ' is-off'), onclick: () => { previewing = null; doEquip(heroId, c, render); } }, 'Giy'));
    else if (st.kind === 'crystals') {
      acts.appendChild(h('button', { class: 'nl-btn small gold' + (st.can ? '' : ' is-off'), title: st.reason || '', onclick: () => doUnlock(heroId, c, render) }, 'Satın Al ', crystalCostEl(st.price)));
      if (st.reason) acts.appendChild(h('div', { class: 'cx-why' }, st.reason));
    } else if (st.can) acts.appendChild(h('button', { class: 'nl-btn small gold', onclick: () => doUnlock(heroId, c, render) }, openLabel(st)));
    else if (SOURCE_BTN[st.kind]) acts.appendChild(h('button', { class: 'nl-btn small', onclick: () => gotoSource(heroId, st.kind) }, SOURCE_BTN[st.kind]));
    card.appendChild(acts);
    return card;
  }

  render();
  const unsubs = [on('heroChanged', render), on('currency', render), on('costumeUnlocked', render)];
  return {
    refresh: render,
    dispose() {
      unsubs.forEach(u => u()); root.remove?.();
      if (previewing) { try { sc()?.setHero?.(heroId, heroSave(heroId).costume || 'base'); } catch (e) { } }
    },
  };
}

// ---------------------------------------------------------------- Kostüm Galerisi screen
const CARD_MIN_W = 124, GAP = 8, TEXT_H = 96;
/** Touch screens get a taller card foot (44 px tap target) — the virtual grid's row height follows. */
const coarse = () => safe(() => typeof matchMedia === 'function' && matchMedia('(pointer:coarse)').matches, false);
const textH = () => (coarse() ? TEXT_H + 12 : TEXT_H);
const gal = {
  q: '', tiers: new Set(), cls: 'all', hero: null, own: 'all', sort: 'onerilen',
  sel: null, trying: true, timer: null, unsubs: [], cleanup: [], featIdx: 0, res: null, nodes: new Map(), raf: 0, porQ: [], porRaf: 0,
};

function mountGallery(container, params = {}) {
  injectCSS(CSS);
  const ix = costumeIndex();
  gal.hero = params.hero && HERO[params.hero] ? params.hero : null; // hero filter only when opened for a hero (e.g. from hero detail)
  gal.sel = null;
  if (params.tier && TIER_IX[params.tier] !== undefined) gal.tiers = new Set([params.tier]);
  if (typeof params.q === 'string') gal.q = params.q;
  const root = h('div', { class: 'cx-root cx-shop' });
  container.appendChild(root);
  const view = h('div', { class: 'cx-view nl-drag' });
  const panel = h('div', { class: 'cx-side nl-panel' });
  root.appendChild(view); root.appendChild(panel);
  try { sc()?.setMode?.('detail'); } catch (e) { }

  // ---- featured banner (weekly)
  const feats = weeklyFeatured();
  gal.featIdx = 0;
  const banner = h('div', { class: 'cx-banner' });
  const selBox = h('div', { class: 'cx-selbox' });
  view.appendChild(banner); view.appendChild(selBox);
  function renderBanner() {
    banner.textContent = '';
    const f = feats[gal.featIdx % Math.max(1, feats.length)];
    if (!f) { banner.appendChild(h('div', { class: 'nl-sub' }, 'Henüz kostüm yok.')); return; }
    const hero = HERO[f.heroId]; const c = findCostume(f.heroId, f.cid); if (!c) return;
    const st = costumeUnlockInfo(f.heroId, c);
    const t = tierOfCostume(c);
    banner.setAttribute('style', `--tc:${tierColor(t)}`);
    banner.setAttribute?.('data-t', t);
    banner.appendChild(h('div', { class: 'cx-ban-fx', 'aria-hidden': 'true' }, h('i', { class: 'cx-ban-sweep' }), h('i', { class: 'cx-ban-lb t' }), h('i', { class: 'cx-ban-lb b' })));
    banner.appendChild(h('div', { class: 'cx-ban-tag' }, 'HAFTANIN KOSTÜMLERİ · ' + leftText(weekInfo().msLeft)));
    banner.appendChild(portraitEl(f.heroId, c.id, 'cx-ban-por'));
    banner.appendChild(h('div', { class: 'cx-ban-info' },
      h('div', { class: 'cx-ban-name' }, c.name),
      h('div', { class: 'cx-ban-hero' }, tierBadge(t), ' ', hero?.name || ''),
      fmtBonus(c.bonus) ? h('div', { class: 'cx-bonus' }, fmtBonus(c.bonus)) : null,
      h('div', { class: 'cx-ban-acts' },
        h('button', { class: 'nl-btn small', onclick: () => select(f.heroId, c.id) }, 'İncele'),
        st.owned ? h('span', { class: 'nl-badge' }, 'SAHİPSİN')
          : st.kind === 'crystals' ? h('button', { class: 'nl-btn small gold' + (st.can ? '' : ' is-off'), title: st.reason || '', onclick: () => doUnlock(f.heroId, c, renderAll) }, crystalCostEl(st.price))
            : h('span', { class: 'cx-method' }, st.label))));
    const dots = h('div', { class: 'cx-dots' });
    feats.forEach((_, i) => dots.appendChild(h('i', { class: i === gal.featIdx % feats.length ? 'on' : '', onclick: () => { gal.featIdx = i; renderBanner(); followFeat(); } })));
    banner.appendChild(dots);
  }
  function followFeat() {
    if (gal.sel) return; // user picked something: don't hijack the 3D preview
    const f = feats[gal.featIdx % Math.max(1, feats.length)];
    if (f) { try { sc()?.setHero?.(f.heroId, f.cid); } catch (e) { } }
  }

  // ---- selection detail
  function select(heroId, cid) { gal.sel = { heroId, cid }; gal.trying = true; preview(heroId, cid); renderSel(); markSel(); }
  function renderSel() {
    selBox.textContent = '';
    root.classList?.toggle?.('has-sel', !!gal.sel);
    if (!gal.sel) return;
    const { heroId, cid } = gal.sel;
    const hero = HERO[heroId]; const c = findCostume(heroId, cid); if (!hero || !c) return;
    const hs = heroSave(heroId); const st = costumeUnlockInfo(heroId, c); const worn = (hs.costume || 'base') === cid;
    const t = tierOfCostume(c);
    const acts = h('div', { class: 'cx-ban-acts' });
    // Dene ↔ Mevcut: compare the costume with what the hero wears now
    acts.appendChild(h('button', { class: 'nl-btn small' + (gal.trying ? ' on' : ''), onclick: () => {
      gal.trying = !gal.trying; preview(heroId, gal.trying ? cid : (hs.unlocked ? hs.costume || 'base' : 'base')); renderSel();
    } }, gal.trying ? 'Mevcut Görünüm' : 'Dene'));
    if (worn && hs.unlocked) acts.appendChild(h('span', { class: 'nl-badge cx-worn' }, 'GİYİLİ'));
    else if (st.owned) acts.appendChild(h('button', { class: 'nl-btn small primary' + (hs.unlocked ? '' : ' is-off'), onclick: () => doEquip(heroId, c, renderAll) }, 'Giy'));
    else if (!hs.unlocked) acts.appendChild(h('button', { class: 'nl-btn small', onclick: () => go('hero', { id: heroId }) }, 'Kahramana Git'));
    else if (st.kind === 'crystals') acts.appendChild(h('button', { class: 'nl-btn small gold' + (st.can ? '' : ' is-off'), title: st.reason || '', onclick: () => doUnlock(heroId, c, renderAll) }, 'Satın Al ', crystalCostEl(st.price)));
    else if (st.can) acts.appendChild(h('button', { class: 'nl-btn small gold', onclick: () => doUnlock(heroId, c, renderAll) }, openLabel(st)));
    else if (SOURCE_BTN[st.kind]) acts.appendChild(h('button', { class: 'nl-btn small', onclick: () => gotoSource(heroId, st.kind) }, SOURCE_BTN[st.kind]));
    if (gal.hero !== heroId) acts.appendChild(h('button', { class: 'nl-btn small', onclick: () => { gal.hero = heroId; gal.sel = { heroId, cid }; renderFilters(); requery(true); } }, 'Tüm Kostümleri'));
    acts.appendChild(h('button', { class: 'nl-btn small', onclick: () => { gal.sel = null; renderSel(); markSel(); followFeat(); } }, 'Kapat'));
    const prog = st.progress && Number.isFinite(+st.progress.have) && +st.progress.need > 0
      ? h('div', { class: 'nl-bar cx-prog' }, h('div', { class: 'fill', style: `width:${Math.min(100, Math.round(100 * st.progress.have / st.progress.need))}%` })) : null;
    // state ribbon: worn / owned / unlockable now / locked (what it takes is spelled out in the requirement box below)
    const state = worn && hs.unlocked ? ['worn', 'GİYİLİ'] : st.owned ? ['own', 'SAHİPSİN'] : st.can ? ['can', 'AÇILABİLİR'] : ['lock', 'KİLİTLİ'];
    const big = portraitEl(heroId, cid, 'cx-sel-por');
    const reqBox = st.owned ? null : h('div', { class: 'cx-req cx-req-' + st.kind },
      h('small', null, 'Açma koşulu'), h('b', { class: 'cx-method' }, (KIND_ICON[st.kind] || '') + ' ' + st.label),
      st.kind !== 'crystals' && st.hint ? h('div', { class: 'cx-hinttxt' }, st.hint) : null, prog);
    selBox.appendChild(h('div', { class: 'cx-sel nl-panel', style: `--tc:${tierColor(t)}`, 'data-t': t },
      h('div', { class: 'cx-sel-top' },
        h('div', { class: 'cx-sel-porwrap' + (st.owned ? '' : ' locked-c') }, big, h('span', { class: 'cx-state ' + state[0] }, state[1])),
        h('div', { class: 'cx-sel-info' },
          h('div', { class: 'cx-sel-name' }, c.name, h('span', { class: 'cx-sel-hero' }, ' — ' + (hero.name || ''))),
          h('div', { class: 'cx-sel-meta' }, tierBadge(t),
            c.animated || t === 'animasyonlu' ? h('span', { class: 'cx-extra' }, 'Hareketli efektler') : null),
          h('div', { class: 'cx-desc' }, c.desc || ''),
          fmtBonus(c.bonus) ? h('div', { class: 'cx-bonus' }, 'Bonus: ' + fmtBonus(c.bonus)) : null)),
      reqBox,
      !hs.unlocked ? h('div', { class: 'cx-why' }, 'Kahraman kilitli — önizleme açık') : (!st.owned && st.reason ? h('div', { class: 'cx-why' }, st.reason) : null),
      acts));
  }

  // ---- side panel: header + counters, search, filters, grid
  const ownedEl = h('b', { class: 'cx-owned-n' }, '0');
  const totalEl = h('span', { class: 'cx-total' }, num(ix.n));
  const countEl = h('span', { class: 'cx-count' }, '');
  const head = h('div', { class: 'cx-head' },
    h('div', { class: 'nl-title' }, 'KOSTÜM GALERİSİ'),
    h('div', { class: 'nl-sub cx-crys' }, h('span', { class: 'nl-cost crystal cx-crys-n' }, fmt(getS().crystals | 0))));
  const counters = h('div', { class: 'cx-counters' }, h('span', { class: 'cx-ownline' }, 'Sahip olunan ', ownedEl, ' / ', totalEl), countEl);
  const search = h('input', { class: 'nl-input cx-search', type: 'search', placeholder: 'Kahraman ara…', autocomplete: 'off', enterkeyhint: 'search' });
  if (gal.q) { search.value = gal.q; search.setAttribute('value', gal.q); }
  let qTimer = null;
  const onSearch = () => { clearTimeout(qTimer); qTimer = setTimeout(() => { gal.q = String(search.value || ''); requery(true); }, 140); };
  search.addEventListener('input', onSearch);
  search.addEventListener('keydown', (e) => { if (e?.key === 'Enter') { clearTimeout(qTimer); gal.q = String(search.value || ''); requery(true); } });
  const sortSel = h('select', { class: 'nl-input cx-sort', 'aria-label': 'Sırala' }, ...SORTS.map(([k, t]) => h('option', { value: k, selected: gal.sort === k ? true : null }, t)));
  sortSel.value = gal.sort;
  sortSel.addEventListener('change', () => { gal.sort = SORTS.some(s => s[0] === sortSel.value) ? sortSel.value : 'onerilen'; sfx('ui_click'); requery(true); });
  const filt = h('div', { class: 'nl-tabs cx-filters' });
  const tierRow = h('div', { class: 'cx-chips cx-tiers' });
  const clsRow = h('div', { class: 'cx-chips cx-classes' });
  const heroRow = h('div', { class: 'cx-herochip' });
  const wrap = h('div', { class: 'nl-scroll cx-gridwrap' });
  const grid = h('div', { class: 'cx-grid' });
  wrap.appendChild(grid);
  panel.appendChild(head); panel.appendChild(counters);
  panel.appendChild(h('div', { class: 'cx-searchrow' }, search, sortSel));
  panel.appendChild(filt); panel.appendChild(tierRow); panel.appendChild(clsRow); panel.appendChild(heroRow);
  panel.appendChild(wrap);

  function renderFilters() {
    filt.textContent = '';
    for (const [k, t] of [['all', 'Tümü'], ['owned', 'Sahip Olunan'], ['notowned', 'Sahip Olunmayan'], ['ready', 'Şimdi Açılabilir']]) {
      filt.appendChild(h('button', { class: 'nl-tab' + (gal.own === k ? ' active on' : ''), onclick: () => { gal.own = k; sfx('ui_click'); renderFilters(); requery(true); } }, t));
    }
    renderTierChips();
    clsRow.textContent = '';
    const classes = [['all', 'Tüm Sınıflar', '#94a3b8'], ...(HD.CLASS_LIST || Object.values(HD.CLASSES || {})).map(c => [c.id, c.name, c.color || '#22d3ee'])];
    for (const [k, t, col] of classes) {
      clsRow.appendChild(h('button', { class: 'cx-chip' + (gal.cls === k ? ' on' : ''), style: `--fc:${col}`, onclick: () => { gal.cls = k; sfx('ui_click'); renderFilters(); requery(true); } }, t));
    }
    heroRow.textContent = '';
    if (gal.hero && HERO[gal.hero]) {
      heroRow.appendChild(h('button', { class: 'cx-chip on cx-herox', style: '--fc:#22d3ee', onclick: () => { gal.hero = null; sfx('ui_click'); renderFilters(); requery(true); } }, 'Kahraman: ' + HERO[gal.hero].name + '  ✕'));
    }
  }
  function renderTierChips() {
    tierRow.textContent = '';
    const counts = gal.res?.tierCounts || [];
    tierRow.appendChild(h('button', { class: 'cx-chip' + (gal.tiers.size ? '' : ' on'), style: '--fc:#94a3b8', onclick: () => { gal.tiers.clear(); sfx('ui_click'); renderTierChips(); requery(true); } }, 'Tüm Kademeler'));
    TIERS.forEach((t, i) => {
      tierRow.appendChild(h('button', { class: 'cx-chip cx-tchip' + (gal.tiers.has(t.id) ? ' on' : ''), style: `--fc:${tierColor(t.id)}`, 'data-tier': t.id,
        onclick: () => { if (gal.tiers.has(t.id)) gal.tiers.delete(t.id); else gal.tiers.add(t.id); sfx('ui_click'); renderTierChips(); requery(true); } },
      h('i', { class: 'cx-dot' }), t.name, h('small', null, counts[i] !== undefined ? num(counts[i]) : '')));
    });
  }

  // ---- virtualized grid
  const lay = { cols: 2, cellW: 140, rowH: 220, porH: 110 };
  function layout() {
    const w = wrap.clientWidth || 0;
    const width = w > 0 ? w - 2 : 720; // no layout info (hidden / headless) → assume a medium panel
    const cols = Math.max(2, Math.floor((width + GAP) / (CARD_MIN_W + GAP)));
    const cellW = Math.floor((width - GAP * (cols - 1)) / cols);
    const porH = Math.round((cellW - 12) * 0.82);
    lay.cols = cols; lay.cellW = cellW; lay.porH = porH; lay.rowH = porH + textH() + GAP;
    const rows = Math.ceil((gal.res?.total || 0) / cols);
    grid.setAttribute('style', `height:${Math.max(0, rows * lay.rowH - GAP)}px;--ph:${porH}px`);
  }
  function windowRange() {
    const top = wrap.scrollTop || 0;
    const vh = wrap.clientHeight || 0;
    const viewH = vh > 0 ? vh : 2000; // headless fallback: render a generous first window
    const r0 = Math.max(0, Math.floor(top / lay.rowH) - 2);
    const r1 = Math.ceil((top + viewH) / lay.rowH) + 2;
    const total = gal.res?.total || 0;
    return [Math.min(total, r0 * lay.cols), Math.min(total, r1 * lay.cols)];
  }
  function renderWindow(force) {
    const res = gal.res; if (!res) return;
    if (force) { for (const n of gal.nodes.values()) n.remove(); gal.nodes.clear(); gal.porQ.length = 0; }
    if (!res.total) {
      if (!grid.querySelector('.cx-empty')) grid.appendChild(h('div', { class: 'nl-sub cx-empty' }, 'Bu filtrede kostüm yok.'));
      return;
    }
    grid.querySelector('.cx-empty')?.remove();
    const [a, b] = windowRange();
    const keep = new Set();
    for (let i = a; i < b; i++) keep.add(i);
    for (const [i, n] of gal.nodes) if (!keep.has(i)) { n.remove(); gal.nodes.delete(i); }
    for (let i = a; i < b; i++) {
      if (gal.nodes.has(i)) continue;
      const node = cell(res.list[i], i);
      if (!node) continue;
      gal.nodes.set(i, node); grid.appendChild(node);
    }
    pumpPortraits();
  }
  function cellPos(i) {
    const r = Math.floor(i / lay.cols), c = i % lay.cols;
    return `left:${c * (lay.cellW + GAP)}px;top:${r * lay.rowH}px;width:${lay.cellW}px;height:${lay.rowH - GAP}px`;
  }
  function cell(e, i) {
    const hero = ix.heroes[ix.hero[e]]; const cid = ix.cid[e];
    const c = costumeOfEntry(e); if (!hero || !c) return null;
    const hs = heroSave(hero.id); const st = costumeUnlockInfo(hero.id, c);
    const worn = hs.unlocked && (hs.costume || 'base') === cid;
    const t = TIER_IDS[ix.tier[e]];
    const isSel = gal.sel && gal.sel.heroId === hero.id && gal.sel.cid === cid;
    const node = h('div', { class: 'nl-card cx-cell' + (isSel ? ' sel' : '') + (worn ? ' worn' : '') + (st.owned ? ' owned' : ' locked-c') + (!st.owned && st.can ? ' ready' : ''), style: `--fc:${tierColor(t)};${cellPos(i)}`,
      'data-e': e, 'data-t': t, onclick: () => select(hero.id, cid) });
    const col = hero.model?.colors || {};
    const por = h('div', { class: 'cx-portrait cx-cell-por' + (hs.unlocked ? '' : ' lockedhero'), style: `background:radial-gradient(circle at 50% 35%, ${col.accent || '#22d3ee'}, ${col.primary || '#1e293b'} 62%, #05070f)` });
    gal.porQ.push([por, hero.id, cid]);
    node.appendChild(h('div', { class: 'cx-porwrap' }, por, tierBadge(t, 'cx-cell-tier'),
      st.owned ? h('span', { class: 'cx-tick', title: 'Sahipsin' }, '✓') : h('span', { class: 'cx-lk' + (st.can ? ' can' : ''), title: st.can ? 'Şimdi açılabilir' : 'Kilitli', 'aria-hidden': 'true' }),
      !hs.unlocked ? h('div', { class: 'cx-lockhero' }, '🔒 Kahraman kilitli') : null));
    node.appendChild(h('div', { class: 'cx-cell-name' }, c.name || cid));
    node.appendChild(h('div', { class: 'cx-cell-hero' }, hero.name));
    const foot = h('div', { class: 'cx-cell-foot' });
    if (!hs.unlocked) foot.appendChild(h('button', { class: 'nl-btn small is-off', onclick: (ev) => { ev?.stopPropagation?.(); sfx('ui_error'); toast(`Kahraman kilitli — önce ${hero.name} kahramanını aç.`, 'err'); } }, (KIND_ICON[st.kind] || '') + ' ' + st.label));
    else if (worn) foot.appendChild(h('span', { class: 'nl-badge cx-worn' }, 'GİYİLİ'));
    else if (st.owned) foot.appendChild(h('button', { class: 'nl-btn small primary', onclick: (ev) => { ev?.stopPropagation?.(); doEquip(hero.id, c, renderAll); } }, 'Giy'));
    else if (st.kind === 'crystals') foot.appendChild(h('button', { class: 'nl-btn small gold' + (st.can ? '' : ' is-off'), title: st.reason || '', onclick: (ev) => { ev?.stopPropagation?.(); doUnlock(hero.id, c, renderAll); } }, crystalCostEl(st.price)));
    else if (st.can) foot.appendChild(h('button', { class: 'nl-btn small gold', onclick: (ev) => { ev?.stopPropagation?.(); doUnlock(hero.id, c, renderAll); } }, openLabel(st)));
    else foot.appendChild(h('button', { class: 'nl-btn small cx-how', onclick: (ev) => { ev?.stopPropagation?.(); select(hero.id, cid); } }, (KIND_ICON[st.kind] || '') + ' ' + st.label));
    node.appendChild(foot);
    return node;
  }
  /** Portraits are drawn in small time-budgeted batches per frame so fast scrolling stays smooth. */
  function pumpPortraits() {
    const raf = typeof requestAnimationFrame === 'function' ? requestAnimationFrame : null;
    const step = () => {
      gal.porRaf = 0;
      const t0 = Date.now();
      while (gal.porQ.length) {
        const [el, hid, cid] = gal.porQ.shift();
        if (!el.parentNode) continue; // card already scrolled away
        fillPortrait(el, hid, cid);
        if (raf && Date.now() - t0 > 8) break;
      }
      if (gal.porQ.length && raf) gal.porRaf = raf(step);
    };
    if (!raf) step();
    else if (!gal.porRaf) gal.porRaf = raf(step);
  }
  function markSel() {
    for (const n of gal.nodes.values()) {
      const e = +n.getAttribute('data-e');
      const on = !!gal.sel && HERO_LIST[ix.hero[e]]?.id === gal.sel.heroId && ix.cid[e] === gal.sel.cid;
      n.classList.toggle('sel', on);
    }
  }
  function updateCounters() {
    ownedEl.textContent = num(ownedCostumeCount());
    countEl.textContent = num(gal.res?.total || 0) + ' sonuç';
  }
  function requery(resetScroll) {
    gal.res = queryCostumes({ q: gal.q, tiers: gal.tiers, cls: gal.cls, hero: gal.hero, own: gal.own, sort: gal.sort });
    if (resetScroll) { try { wrap.scrollTop = 0; } catch (e) { } }
    renderTierChips();
    layout(); renderWindow(true); updateCounters();
  }
  function onScroll() {
    if (gal.raf) return;
    const raf = typeof requestAnimationFrame === 'function' ? requestAnimationFrame : null;
    if (!raf) { renderWindow(false); return; }
    gal.raf = raf(() => { gal.raf = 0; renderWindow(false); });
  }
  wrap.addEventListener('scroll', onScroll, { passive: true });
  const onResize = () => { layout(); renderWindow(true); };
  if (typeof window !== 'undefined' && window.addEventListener) {
    window.addEventListener('resize', onResize);
    gal.cleanup.push(() => window.removeEventListener('resize', onResize));
  }
  if (typeof ResizeObserver === 'function') {
    let lastW = -1;
    const ro = new ResizeObserver(() => { const w = wrap.clientWidth; if (w !== lastW) { lastW = w; onResize(); } });
    ro.observe(wrap); gal.cleanup.push(() => ro.disconnect());
  }

  function renderAll() {
    const n = head.querySelector?.('.cx-crys-n'); if (n) n.textContent = fmt(getS().crystals | 0);
    const top = wrap.scrollTop || 0;
    gal.res = queryCostumes({ q: gal.q, tiers: gal.tiers, cls: gal.cls, hero: gal.hero, own: gal.own, sort: gal.sort });
    layout();
    try { wrap.scrollTop = top; } catch (e) { }
    renderTierChips(); renderWindow(true); updateCounters(); renderBanner(); renderSel();
  }

  renderFilters(); requery(true); renderBanner(); renderSel();
  if (typeof requestAnimationFrame === 'function') { // re-measure once the screen has real layout (mount can happen before it)
    const id = requestAnimationFrame(() => { if (gal.res) onResize(); });
    gal.cleanup.push(() => { if (typeof cancelAnimationFrame === 'function') cancelAnimationFrame(id); });
  }
  if (gal.sel) preview(gal.sel.heroId, gal.sel.cid); else followFeat();
  gal.timer = setInterval(() => { if (feats.length < 2) return; gal.featIdx = (gal.featIdx + 1) % feats.length; renderBanner(); followFeat(); }, 7000);
  let pending = null; // coalesce bursts of save events into one refresh
  const soon = () => { if (pending) return; pending = setTimeout(() => { pending = null; renderAll(); }, 0); };
  gal.unsubs = [on('heroChanged', soon), on('currency', soon), on('costumeUnlocked', soon)];
  gal.cleanup.push(() => { clearTimeout(pending); clearTimeout(qTimer); });
}

function unmountGallery() {
  clearInterval(gal.timer); gal.timer = null;
  gal.unsubs.forEach(u => u()); gal.unsubs = [];
  gal.cleanup.forEach(f => { try { f(); } catch (e) { } }); gal.cleanup = [];
  if (gal.raf && typeof cancelAnimationFrame === 'function') cancelAnimationFrame(gal.raf);
  if (gal.porRaf && typeof cancelAnimationFrame === 'function') cancelAnimationFrame(gal.porRaf);
  gal.raf = 0; gal.porRaf = 0; gal.porQ.length = 0; gal.nodes.clear(); gal.res = null;
  gal.sel = null;
}

// Register at top level (shell keeps a plain Map). Retry once if shell isn't initialized yet (import cycles).
function reg(name, def) {
  try { if (Shell.registerScreen) Shell.registerScreen(name, def); else console.warn('registerScreen missing'); }
  catch (e) { setTimeout(() => { try { Shell.registerScreen?.(name, def); } catch (e2) { console.error(e2); } }, 0); }
}
reg('costumes', { title: 'Kostüm Galerisi', bg: 'detail', mount: (c, p) => mountGallery(c, p || {}), unmount: unmountGallery });

// ---------------------------------------------------------------- styles
export const CSS = `
.cx-root{position:absolute;left:0;right:0;bottom:0;top:var(--nl-top,0px);display:flex;flex-direction:column;color:var(--nl-text,#e2e8f0)}
.cx-view{flex:0 0 38%;position:relative;min-height:0}
.cx-side{flex:1 1 auto;min-height:0;display:flex;flex-direction:column;gap:5px;background:rgba(6,10,22,.93);border-top:1px solid rgba(34,211,238,.35);padding:8px 8px calc(8px + env(safe-area-inset-bottom));box-sizing:border-box}
@media (orientation:landscape){.cx-root{flex-direction:row}.cx-view{flex:1 1 52%}.cx-side{flex:0 0 48%;max-width:48%;border-top:0;border-left:1px solid rgba(34,211,238,.35);padding-right:calc(8px + env(safe-area-inset-right))}}
.cx-head{display:flex;align-items:baseline;justify-content:space-between;gap:8px}
.cx-crys{display:flex;align-items:center;gap:4px;color:var(--nl-cyan,#22d3ee);font-weight:700}
.cx-counters{display:flex;justify-content:space-between;gap:8px;font-size:12px;color:var(--nl-dim,#94a3b8)}
.cx-counters b{color:var(--nl-gold,#fbbf24)}
.cx-searchrow{display:flex;gap:6px}
.cx-search{flex:1 1 auto;min-width:0;min-height:38px}
.cx-sort{flex:0 0 auto;max-width:44%;min-height:38px;padding:4px 8px}
.cx-cost{padding:0 2px;background:none}
.cx-filters{display:flex;gap:4px;flex-wrap:nowrap;overflow-x:auto;scrollbar-width:none}
.cx-filters .nl-tab{min-height:34px;padding:0 10px;cursor:pointer;flex:0 0 auto;font-size:12px}
.cx-filters .nl-tab.on{color:#05070f;background:var(--nl-cyan,#22d3ee)}
.cx-chips{display:flex;gap:5px;overflow-x:auto;padding-bottom:2px;scrollbar-width:none;flex:none}
.cx-chips::-webkit-scrollbar,.cx-filters::-webkit-scrollbar{display:none}
.cx-chip{flex:0 0 auto;display:inline-flex;align-items:center;gap:5px;min-height:32px;padding:0 10px;border:1px solid var(--fc);background:rgba(255,255,255,.03);color:var(--nl-text,#e2e8f0);font-size:12px;border-radius:2px;cursor:pointer;clip-path:polygon(6px 0,100% 0,calc(100% - 6px) 100%,0 100%)}
.cx-chip small{opacity:.7;font-size:10px}
.cx-chip.on{background:var(--fc);color:#05070f;font-weight:700}
.cx-dot{width:8px;height:8px;border-radius:50%;background:var(--fc);box-shadow:0 0 6px var(--fc)}
.cx-chip.on .cx-dot{background:#05070f;box-shadow:none}
.cx-herochip:empty{display:none}
.cx-gridwrap{flex:1 1 auto;min-height:120px;overflow-y:auto;-webkit-overflow-scrolling:touch;overscroll-behavior:contain;position:relative}
.cx-grid{position:relative;width:100%;contain:layout}
.cx-cell{position:absolute;box-sizing:border-box;padding:6px;cursor:pointer;border:1px solid color-mix(in srgb,var(--fc) 55%,transparent);background:linear-gradient(180deg,color-mix(in srgb,var(--fc) 10%,transparent),rgba(0,0,0,.3));display:flex;flex-direction:column;gap:2px;overflow:hidden;contain:strict}
.cx-cell:active{filter:brightness(1.15)}
.cx-cell.sel{box-shadow:0 0 0 2px var(--nl-cyan,#22d3ee),0 0 16px rgba(34,211,238,.5)}
.cx-cell.worn{border-color:var(--nl-gold,#fbbf24)}
.cx-porwrap{position:relative;flex:none}
.cx-cell-por{width:100%;height:var(--ph,110px);border-radius:4px;overflow:hidden;background:#0b1224}
.cx-cell-por.lockedhero{filter:saturate(.35) brightness(.7)}
.cx-tier{display:inline-block;padding:1px 6px;font-size:10px;font-weight:800;letter-spacing:.3px;color:#05070f;background:var(--tc);border-radius:2px;white-space:nowrap;box-shadow:0 0 8px color-mix(in srgb,var(--tc) 50%,transparent)}
.cx-cell-tier{position:absolute;left:4px;top:4px;--tc:var(--fc)}
.cx-tick{position:absolute;right:4px;top:3px;width:18px;height:18px;border-radius:50%;background:#16a34a;color:#fff;font-size:12px;display:flex;align-items:center;justify-content:center;font-weight:900}
.cx-lockhero{position:absolute;left:0;right:0;bottom:0;padding:2px 4px;font-size:10px;color:#fecaca;background:rgba(0,0,0,.6);text-align:center}
.cx-cell-name{font-weight:800;font-size:12.5px;line-height:1.15;margin-top:3px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.cx-cell-hero{font-size:11px;color:var(--nl-dim,#94a3b8);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.cx-cell-foot{margin-top:auto}
.cx-cell-foot .nl-btn{width:100%;min-height:32px;padding:0 4px;font-size:12px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.cx-cell-foot .nl-badge{display:flex;height:30px;width:100%;box-sizing:border-box}
.cx-portrait{position:relative;display:flex;align-items:center;justify-content:center;overflow:hidden}
.cx-portrait svg,.cx-portrait img{width:100%;height:100%;display:block;object-fit:cover}
.cx-initial{font-size:28px;font-weight:900;color:#fff;text-shadow:0 2px 6px #000}
.cx-banner{position:absolute;left:10px;top:10px;right:10px;max-width:440px;display:flex;align-items:center;gap:10px;padding:14px 12px 12px;background:linear-gradient(120deg,color-mix(in srgb,var(--tc,#fbbf24) 28%,transparent),rgba(6,10,22,.86) 48%);border:1px solid color-mix(in srgb,var(--tc,#fbbf24) 70%,transparent);clip-path:polygon(0 0,calc(100% - 14px) 0,100% 14px,100% 100%,14px 100%,0 calc(100% - 14px));animation:cxIn .5s ease}
.cx-ban-tag{position:absolute;top:3px;right:16px;font-size:9.5px;letter-spacing:1.5px;color:var(--nl-gold,#fbbf24);font-weight:800}
.cx-ban-por{flex:0 0 64px;height:64px;border-radius:4px;box-shadow:0 0 12px color-mix(in srgb,var(--tc,#fbbf24) 60%,transparent)}
.cx-ban-info{flex:1;min-width:0}
.cx-ban-name{font-size:16px;font-weight:900;letter-spacing:.4px;text-transform:uppercase;color:#fff;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.cx-ban-hero{font-size:12px;color:var(--nl-dim,#94a3b8)}
.cx-ban-acts{display:flex;gap:6px;align-items:center;margin-top:6px;flex-wrap:wrap}
.cx-dots{position:absolute;bottom:4px;right:16px;display:flex;gap:5px}
.cx-dots i{width:7px;height:7px;border-radius:50%;background:rgba(255,255,255,.25);cursor:pointer}
.cx-dots i.on{background:var(--nl-gold,#fbbf24)}
@media (orientation:portrait){.cx-root.has-sel .cx-banner{display:none}}
.cx-selbox{position:absolute;left:10px;right:10px;bottom:10px;max-width:440px}
.cx-sel{padding:10px 12px;background:rgba(6,10,22,.9);border:1px solid color-mix(in srgb,var(--tc,#22d3ee) 60%,transparent);animation:cxIn .25s ease;max-height:52vh;overflow-y:auto}
.cx-sel-name{font-weight:900;font-size:16px;color:#fff}
.cx-sel-hero{font-weight:500;font-size:12px;color:var(--nl-dim,#94a3b8)}
.cx-sel-meta{display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin:3px 0}
.cx-method{font-size:11.5px;color:#e9d5ff;font-weight:700}
.cx-hinttxt{font-size:11.5px;color:#c4b5fd;font-style:italic;margin-top:2px;line-height:1.3}
.cx-prog{height:6px;margin-top:4px}
.cx-desc{font-size:12px;color:var(--nl-dim,#94a3b8);line-height:1.35}
.cx-bonus{font-size:12px;color:#86efac;font-weight:700;margin-top:2px}
.cx-extra{font-size:11px;color:var(--nl-cyan,#22d3ee)}
.cx-why{font-size:11px;color:#fca5a5;margin-top:2px}
.cx-empty{position:absolute;left:0;right:0;padding:24px;text-align:center}
.cx-ptop{display:flex;align-items:center;justify-content:space-between;gap:8px;margin:2px 0 8px}
.cx-hint{font-size:12px}
.cx-gal{flex:none}
.cx-list{display:flex;flex-direction:column;gap:6px}
.cx-tierhead{display:flex;align-items:center;gap:8px;margin-top:6px;padding-bottom:2px;border-bottom:1px solid color-mix(in srgb,var(--tc) 40%,transparent)}
.cx-tierdesc{font-size:11px;color:var(--nl-dim,#94a3b8);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.cx-row{display:flex;gap:10px;align-items:center;padding:8px;border:1px solid rgba(148,163,184,.25);border-left:3px solid var(--tc,#94a3b8)}
.cx-row.worn{border-color:var(--nl-gold,#fbbf24);box-shadow:inset 0 0 18px rgba(251,191,36,.12)}
.cx-row.previewing{border-color:var(--nl-cyan,#22d3ee)}
.cx-por{flex:0 0 64px;height:64px;border-radius:4px;background:#0b1224}
.cx-info{flex:1;min-width:0}
.cx-name{font-weight:800;font-size:14px;display:flex;gap:6px;align-items:center;flex-wrap:wrap}
.cx-worn{background:var(--nl-gold,#fbbf24);color:#05070f}
.cx-own{background:#16a34a;color:#fff}
.cx-acts{display:flex;flex-direction:column;gap:4px;align-items:stretch;flex:0 0 auto;min-width:92px}
.cx-acts .nl-btn{min-height:36px}
.nl-btn.is-off{opacity:.5;filter:grayscale(.6)}
@keyframes cxIn{from{opacity:0;transform:translateY(8px)}to{opacity:1;transform:none}}
/* ---- gfx v3 (gfx-gallery): premium tier cards, sheen on high tiers, cinematic featured banner */
.cx-side{background:linear-gradient(180deg,rgba(12,18,38,.96),rgba(4,7,16,.97));box-shadow:inset 0 1px 0 rgba(255,255,255,.05)}
.cx-head .nl-title{background:linear-gradient(180deg,#fff 30%,#a5f3fc);-webkit-background-clip:text;background-clip:text;color:transparent;filter:drop-shadow(0 0 10px rgba(34,211,238,.35))}
.cx-tier{padding:1px 8px;font-size:9.5px;letter-spacing:.7px;text-transform:uppercase;border-radius:0;color:#060912;
  background:linear-gradient(180deg,color-mix(in srgb,#fff 45%,var(--tc)) 0,var(--tc) 52%,color-mix(in srgb,#000 22%,var(--tc)) 100%);
  clip-path:polygon(4px 0,100% 0,calc(100% - 4px) 100%,0 100%);text-shadow:0 1px 0 rgba(255,255,255,.35)}
.cx-chip{background:linear-gradient(180deg,rgba(255,255,255,.06),rgba(255,255,255,.01));transition:background .15s,color .15s}
.cx-chip.on{background:linear-gradient(180deg,color-mix(in srgb,#fff 35%,var(--fc)),var(--fc) 60%,color-mix(in srgb,#000 18%,var(--fc)))}
.cx-filters .nl-tab.on{background:linear-gradient(180deg,#a5f3fc,#22d3ee 60%,#0891b2)}
/* cards: tier-lit frame, bevelled corners, portrait vignette */
.cx-cell{border:0;padding:5px;gap:1px;
  background:linear-gradient(180deg,color-mix(in srgb,var(--fc) 26%,#0b1224) 0,#0a1122 48%,#05080f 100%);
  clip-path:polygon(0 0,calc(100% - 12px) 0,100% 12px,100% 100%,12px 100%,0 calc(100% - 12px));
  box-shadow:inset 0 0 0 1px color-mix(in srgb,var(--fc) 62%,transparent),inset 0 1px 0 1px color-mix(in srgb,#fff 18%,var(--fc)),inset 0 -30px 34px -24px color-mix(in srgb,var(--fc) 55%,transparent);
  transition:transform .16s ease,filter .16s ease}
.cx-cell:hover{transform:translateY(-2px);filter:brightness(1.1)}
.cx-cell.sel{box-shadow:inset 0 0 0 2px #67e8f9,inset 0 0 26px rgba(34,211,238,.5),inset 0 -30px 34px -24px color-mix(in srgb,var(--fc) 55%,transparent)}
.cx-cell.worn{box-shadow:inset 0 0 0 2px var(--nl-gold,#fbbf24),inset 0 0 22px rgba(251,191,36,.3),inset 0 -30px 34px -24px color-mix(in srgb,var(--fc) 55%,transparent)}
.cx-cell:before{content:'';position:absolute;right:0;top:0;width:17px;height:17px;background:linear-gradient(225deg,var(--fc) 0 50%,transparent 50%);opacity:.9;pointer-events:none;z-index:3}
.cx-cell-por{border-radius:2px;clip-path:polygon(0 0,calc(100% - 8px) 0,100% 8px,100% 100%,0 100%)}
.cx-porwrap:after{content:'';position:absolute;inset:0;pointer-events:none;border-radius:2px;
  background:radial-gradient(ellipse 90% 60% at 50% 0,color-mix(in srgb,var(--fc) 30%,transparent),transparent 70%),linear-gradient(180deg,transparent 58%,rgba(5,8,15,.78));
  box-shadow:inset 0 -2px 0 color-mix(in srgb,var(--fc) 90%,#fff)}
.cx-cell-tier,.cx-tick,.cx-lockhero{z-index:2}
.cx-tick{top:auto;bottom:6px;right:6px;box-shadow:0 0 0 2px #05080f,0 0 8px #22c55e}
.cx-cell-name{color:#f8fafc;letter-spacing:.2px;text-shadow:0 1px 2px #000}
.cx-cell-hero{color:color-mix(in srgb,var(--fc) 45%,#94a3b8)}
/* sheen sweep on legendary+ tiers (one composited transform per visible card) */
.cx-cell[data-t=efsanevi]:after,.cx-cell[data-t=kozmik]:after,.cx-cell[data-t=animasyonlu]:after,.cx-cell[data-t=gizli]:after,
.cx-row[data-t=efsanevi]:after,.cx-row[data-t=kozmik]:after,.cx-row[data-t=animasyonlu]:after,.cx-row[data-t=gizli]:after,
.cx-banner[data-t=efsanevi] .cx-ban-por:after,.cx-banner[data-t=kozmik] .cx-ban-por:after,.cx-banner[data-t=gizli] .cx-ban-por:after,.cx-banner[data-t=animasyonlu] .cx-ban-por:after{
  content:'';position:absolute;top:-20%;bottom:-20%;left:0;width:45%;pointer-events:none;z-index:4;
  background:linear-gradient(100deg,transparent 0,rgba(255,255,255,.05) 30%,rgba(255,255,255,.42) 50%,rgba(255,255,255,.05) 70%,transparent 100%);
  transform:translateX(-140%) skewX(-18deg);animation:cxSheen 3.8s cubic-bezier(.45,.05,.3,1) infinite;mix-blend-mode:screen}
.cx-cell:nth-child(3n+1):after{animation-delay:-1.3s}.cx-cell:nth-child(3n+2):after{animation-delay:-2.5s}
@keyframes cxSheen{0%,48%{transform:translateX(-140%) skewX(-18deg)}100%{transform:translateX(330%) skewX(-18deg)}}
.cx-cell[data-t=efsanevi]{background:linear-gradient(180deg,color-mix(in srgb,#f59e0b 36%,#160d02) 0,#120c06 50%,#07050a 100%)}
.cx-cell[data-t=kozmik],.cx-cell[data-t=gizli]{background:
  radial-gradient(1px 1px at 12% 22%,#fff,transparent),radial-gradient(1px 1px at 78% 14%,#e9d5ff,transparent),radial-gradient(1.5px 1.5px at 62% 58%,#fff,transparent),
  radial-gradient(1px 1px at 28% 74%,#c4b5fd,transparent),radial-gradient(1px 1px at 88% 82%,#fff,transparent),radial-gradient(1px 1px at 44% 40%,#a5f3fc,transparent),
  radial-gradient(ellipse 120% 70% at 80% 100%,color-mix(in srgb,var(--fc) 42%,transparent),transparent 70%),
  linear-gradient(180deg,color-mix(in srgb,var(--fc) 34%,#0a0618) 0,#0a0718 50%,#04030b 100%)}
.cx-cell[data-t=animasyonlu]:after{background:linear-gradient(100deg,transparent 0,rgba(45,212,191,.1) 30%,rgba(236,254,255,.5) 50%,rgba(168,85,247,.15) 70%,transparent 100%)}
.cx-cell[data-t=etkinlik]{background:linear-gradient(180deg,color-mix(in srgb,#ec4899 30%,#14061a) 0,#10081a 50%,#07040b 100%)}
.cx-cell[data-t=efsanevi] .cx-cell-name{color:#fde68a}.cx-cell[data-t=kozmik] .cx-cell-name{color:#e9d5ff}.cx-cell[data-t=gizli] .cx-cell-name{color:#c7d2fe}
.cx-cell-foot .nl-btn{clip-path:polygon(6px 0,100% 0,calc(100% - 6px) 100%,0 100%)}
/* featured banner — cinematic */
.cx-banner{max-width:470px;gap:12px;padding:18px 14px 14px;border:0;overflow:hidden;
  background:radial-gradient(ellipse 60% 120% at 0 50%,color-mix(in srgb,var(--tc,#fbbf24) 50%,transparent),transparent 70%),
    repeating-linear-gradient(135deg,rgba(255,255,255,.035) 0 2px,transparent 2px 10px),linear-gradient(100deg,rgba(10,14,30,.9),rgba(4,7,16,.86));
  box-shadow:inset 0 0 0 1px color-mix(in srgb,var(--tc,#fbbf24) 75%,transparent),inset 0 0 44px -14px var(--tc,#fbbf24),0 10px 30px rgba(0,0,0,.45);
  animation:cxBanIn .75s cubic-bezier(.2,1.1,.3,1) both}
@keyframes cxBanIn{0%{opacity:0;transform:translateX(-40px);filter:blur(6px) brightness(2)}60%{filter:blur(0) brightness(1.3)}100%{opacity:1;transform:none;filter:none}}
.cx-ban-fx{position:absolute;inset:0;pointer-events:none;overflow:hidden;z-index:0}
.cx-ban-sweep{position:absolute;top:-30%;bottom:-30%;left:0;width:34%;background:linear-gradient(90deg,transparent,rgba(255,255,255,.16),transparent);transform:translateX(-150%) skewX(-22deg);animation:cxSweep 5.2s ease-in-out infinite}
@keyframes cxSweep{0%,58%{transform:translateX(-150%) skewX(-22deg)}100%{transform:translateX(420%) skewX(-22deg)}}
.cx-ban-lb{position:absolute;left:0;right:0;height:2px;background:linear-gradient(90deg,var(--tc,#fbbf24),color-mix(in srgb,var(--tc,#fbbf24) 30%,transparent) 55%,transparent);box-shadow:0 0 10px var(--tc,#fbbf24)}
.cx-ban-lb.t{top:0}.cx-ban-lb.b{bottom:0;transform:scaleX(-1)}
.cx-banner>.cx-ban-por,.cx-banner>.cx-ban-info{position:relative;z-index:1}
.cx-ban-tag,.cx-dots{z-index:2}
.cx-ban-tag{top:0;right:18px;padding:2px 12px 3px;font-size:9px;letter-spacing:1.8px;color:#1a0d00;background:linear-gradient(180deg,#fff1b8,#fbbf24 60%,#d97706);clip-path:polygon(0 0,100% 0,calc(100% - 7px) 100%,7px 100%)}
.cx-ban-por{flex:0 0 82px;height:82px;border-radius:6px;border:2px solid color-mix(in srgb,var(--tc,#fbbf24) 80%,#fff);box-shadow:0 0 22px color-mix(in srgb,var(--tc,#fbbf24) 75%,transparent),0 0 0 4px rgba(5,8,15,.7);overflow:hidden}
.cx-ban-name{font-size:19px;letter-spacing:.8px;background:linear-gradient(180deg,#fff 35%,color-mix(in srgb,var(--tc,#fbbf24) 70%,#fff));-webkit-background-clip:text;background-clip:text;color:transparent;filter:drop-shadow(0 2px 6px rgba(0,0,0,.7))}
.cx-ban-hero{display:flex;align-items:center;gap:6px;margin-top:2px;color:#cbd5e1}
.cx-banner[data-t=kozmik],.cx-banner[data-t=gizli]{background:radial-gradient(1px 1px at 30% 20%,#fff,transparent),radial-gradient(1px 1px at 70% 70%,#fff,transparent),radial-gradient(1.5px 1.5px at 90% 30%,#e9d5ff,transparent),radial-gradient(1px 1px at 55% 45%,#a5f3fc,transparent),
  radial-gradient(ellipse 60% 120% at 0 50%,color-mix(in srgb,var(--tc) 55%,transparent),transparent 70%),linear-gradient(100deg,rgba(14,8,32,.92),rgba(4,4,14,.88))}
.cx-dots i{width:16px;height:4px;border-radius:0;transform:skewX(-20deg);transition:background .2s,width .2s}
.cx-dots i.on{width:24px;background:linear-gradient(90deg,#fff1b8,#fbbf24);box-shadow:0 0 8px #fbbf24}
/* selection detail */
.cx-sel{border:0;background:linear-gradient(180deg,color-mix(in srgb,var(--tc,#22d3ee) 22%,rgba(6,10,22,.94)),rgba(6,10,22,.94) 45%);
  box-shadow:inset 0 0 0 1px color-mix(in srgb,var(--tc,#22d3ee) 70%,transparent),inset 0 2px 0 color-mix(in srgb,var(--tc,#22d3ee) 90%,#fff),0 10px 30px rgba(0,0,0,.5);
  clip-path:polygon(0 0,calc(100% - 14px) 0,100% 14px,100% 100%,14px 100%,0 calc(100% - 14px))}
.cx-sel-name{font-size:18px;letter-spacing:.5px;text-shadow:0 0 14px color-mix(in srgb,var(--tc,#22d3ee) 60%,transparent)}
/* hero detail "Kostüm" tab */
.cx-tierhead{padding:4px 0 4px;border-bottom:0;background:linear-gradient(90deg,color-mix(in srgb,var(--tc) 22%,transparent),transparent 70%);box-shadow:inset 0 -1px 0 color-mix(in srgb,var(--tc) 55%,transparent);padding-left:6px}
.cx-row{position:relative;overflow:hidden;border:0;border-left:0;padding:8px 8px 8px 12px;
  background:linear-gradient(90deg,color-mix(in srgb,var(--tc,#94a3b8) 20%,#0a1122),#0a1122 45%,#060a14);
  box-shadow:inset 3px 0 0 var(--tc,#94a3b8),inset 0 0 0 1px color-mix(in srgb,var(--tc,#94a3b8) 35%,transparent);
  clip-path:polygon(0 0,calc(100% - 10px) 0,100% 10px,100% 100%,0 100%)}
.cx-row.worn{box-shadow:inset 3px 0 0 var(--nl-gold,#fbbf24),inset 0 0 0 1px var(--nl-gold,#fbbf24),inset 0 0 22px rgba(251,191,36,.16)}
.cx-row.previewing{box-shadow:inset 3px 0 0 #22d3ee,inset 0 0 0 1px #22d3ee,inset 0 0 22px rgba(34,211,238,.18)}
.cx-row .cx-portrait{border-radius:4px;box-shadow:0 0 0 1px color-mix(in srgb,var(--tc,#94a3b8) 70%,transparent),0 0 14px -2px color-mix(in srgb,var(--tc,#94a3b8) 70%,transparent)}
.cx-row>.cx-info,.cx-row>.cx-acts,.cx-row>.cx-portrait{position:relative;z-index:1}
.cx-row[data-t=efsanevi] .cx-name{color:#fde68a}.cx-row[data-t=kozmik] .cx-name{color:#e9d5ff}
@media (prefers-reduced-motion:reduce){.cx-cell:after,.cx-row:after,.cx-ban-por:after,.cx-ban-sweep{animation:none;display:none}.cx-banner{animation:none}}
/* ---- gfx v3b (gfx-gallery, Dec 29): theme fonts, tier tabs, 44 px taps, locked/ready states, big selection preview */
.cx-root{font-family:var(--nl-body)}
.cx-head .nl-title{font-family:var(--nl-font)}
.cx-counters{font:600 12.5px/1.2 var(--nl-body);letter-spacing:.03em}
.cx-search,.cx-sort{min-height:40px}
.cx-filters .nl-tab{min-height:40px;padding:0 13px;font-size:12.5px}
/* tier tabs: each tier wears its own colour (gem + underline + count pill), the active one is filled */
.cx-chips{gap:5px;padding:1px 0 3px}
.cx-chip{min-height:40px;padding:0 13px 0 11px;border:0;font:700 12.5px/1 var(--nl-font);letter-spacing:.07em;text-transform:uppercase;color:#d5e4f6;
  background:linear-gradient(180deg,color-mix(in srgb,var(--fc) 14%,rgba(255,255,255,.05)),rgba(9,16,33,.9) 70%);
  box-shadow:inset 0 0 0 1px color-mix(in srgb,var(--fc) 38%,transparent),inset 0 -2px 0 color-mix(in srgb,var(--fc) 75%,transparent);
  clip-path:polygon(8px 0,100% 0,calc(100% - 8px) 100%,0 100%);transition:background .18s,color .18s,filter .15s;-webkit-tap-highlight-color:transparent}
.cx-chip:hover{filter:brightness(1.18)}
.cx-chip:active{filter:brightness(.92)}
.cx-chip.on{color:#060912;text-shadow:0 1px 0 rgba(255,255,255,.35);
  background:linear-gradient(180deg,rgba(255,255,255,.45),rgba(255,255,255,0) 50%),linear-gradient(180deg,color-mix(in srgb,#fff 25%,var(--fc)),var(--fc) 55%,color-mix(in srgb,#000 28%,var(--fc)));
  box-shadow:inset 0 1px 0 rgba(255,255,255,.7),inset 0 -2px 0 rgba(0,0,0,.25)}
.cx-dot{width:10px;height:10px;border-radius:0;clip-path:polygon(50% 0,100% 50%,50% 100%,0 50%);
  background:linear-gradient(135deg,color-mix(in srgb,#fff 60%,var(--fc)),var(--fc) 55%,color-mix(in srgb,#000 30%,var(--fc)));box-shadow:none}
.cx-chip.on .cx-dot{background:linear-gradient(135deg,#fff,rgba(6,9,18,.75))}
.cx-chip small{padding:2px 5px;border-radius:7px;font:700 10px/1 var(--nl-body);letter-spacing:0;opacity:1;color:color-mix(in srgb,var(--fc) 55%,#fff);background:rgba(0,0,0,.4)}
.cx-chip.on small{color:#060912;background:rgba(255,255,255,.35)}
.cx-classes .cx-chip{color:#b9cbe2;font-size:12px}
.cx-chips>.cx-chip:first-child{--fc:#38e1ff}
.cx-chips>.cx-chip:first-child.on{color:#03131c;background:linear-gradient(180deg,rgba(255,255,255,.4),rgba(255,255,255,0) 50%),linear-gradient(180deg,#5cf0ff,#0b9fd6)}
/* cards: not-owned portraits sit a little darker with a lock; unlockable-now cards pulse gold */
.cx-cell.locked-c .cx-cell-por{filter:saturate(.78) brightness(.8)}
.cx-cell.locked-c .cx-cell-por.lockedhero{filter:saturate(.3) brightness(.6)}
.cx-cell.locked-c:hover .cx-cell-por{filter:none}
.cx-lk{position:absolute;right:6px;bottom:6px;z-index:2;width:22px;height:22px;border-radius:50%;
  background:rgba(5,8,15,.82) no-repeat center/13px url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 16 16'%3E%3Cpath fill='%23cbd5e1' d='M4.5 7V5a3.5 3.5 0 0 1 7 0v2H13v8H3V7zm1.6 0h3.8V5a1.9 1.9 0 0 0-3.8 0z'/%3E%3C/svg%3E");
  box-shadow:0 0 0 1px color-mix(in srgb,var(--fc) 70%,transparent)}
.cx-lk.can{background-color:#3a2500;background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 16 16'%3E%3Cpath fill='%23ffd56b' d='M4.5 7V5a3.5 3.5 0 0 1 6.9-.8l-1.6.5A1.9 1.9 0 0 0 6.1 5v2H13v8H3V7z'/%3E%3C/svg%3E");
  box-shadow:0 0 0 1px #fbbf24,0 0 10px #fbbf24;animation:cxReady 1.6s ease-in-out infinite}
@keyframes cxReady{50%{box-shadow:0 0 0 1px #fde68a,0 0 16px #fbbf24}}
.cx-cell.ready{box-shadow:inset 0 0 0 1px #fbbf24,inset 0 1px 0 1px #fde68a,inset 0 -30px 34px -24px color-mix(in srgb,var(--fc) 55%,transparent)}
.cx-cell-name{font-family:var(--nl-font);font-size:13.5px;letter-spacing:.04em}
.cx-cell-hero{font-size:11.5px}
.cx-cell-foot .nl-btn{min-height:34px;font-size:12.5px}
.cx-cell-foot .cx-how{color:#e9d5ff;--bc:167,139,250}
.cx-cell-foot .nl-badge{height:34px;font-size:12px;letter-spacing:.14em;clip-path:polygon(6px 0,100% 0,calc(100% - 6px) 100%,0 100%);border-radius:0}
/* selection: big tier-framed preview + clear state + requirement box */
.cx-selbox{max-width:480px}
.cx-sel{display:flex;flex-direction:column;gap:7px;padding:12px;max-height:60vh}
.cx-sel-top{display:flex;gap:12px;align-items:flex-start}
.cx-sel-porwrap{position:relative;flex:0 0 112px;height:138px;
  clip-path:polygon(0 0,calc(100% - 12px) 0,100% 12px,100% 100%,12px 100%,0 calc(100% - 12px))}
.cx-sel-por{position:absolute;inset:0;width:100%;height:100%}
.cx-sel-porwrap:after{content:'';position:absolute;inset:0;pointer-events:none;
  background:radial-gradient(ellipse 90% 55% at 50% 0,color-mix(in srgb,var(--tc) 35%,transparent),transparent 70%),linear-gradient(180deg,transparent 62%,rgba(4,6,14,.8));
  box-shadow:inset 0 0 0 2px color-mix(in srgb,var(--tc) 85%,#fff),inset 0 0 26px -4px var(--tc)}
.cx-sel-porwrap.locked-c .cx-sel-por{filter:saturate(.8) brightness(.85)}
.cx-state{position:absolute;left:0;right:0;bottom:0;z-index:1;padding:4px 0 5px;text-align:center;font:800 11px/1 var(--nl-font);letter-spacing:.18em;color:#fff}
.cx-state.worn{color:#221300;background:linear-gradient(180deg,#ffe597,#fbbf24 60%,#d97706)}
.cx-state.own{background:linear-gradient(180deg,#4ade80,#15803d)}
.cx-state.can{color:#221300;background:linear-gradient(180deg,#fff1b8,#fbbf24);animation:cxCan 1.4s ease-in-out infinite}
.cx-state.lock{color:#e2e8f0;background:linear-gradient(180deg,rgba(30,41,59,.95),rgba(8,12,24,.95));box-shadow:inset 0 1px 0 color-mix(in srgb,var(--tc) 70%,transparent)}
.cx-state.lock:before{content:'';display:inline-block;width:9px;height:10px;margin-right:5px;vertical-align:-1px;
  background:no-repeat center/contain url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 16 16'%3E%3Cpath fill='%23e2e8f0' d='M4.5 7V5a3.5 3.5 0 0 1 7 0v2H13v8H3V7zm1.6 0h3.8V5a1.9 1.9 0 0 0-3.8 0z'/%3E%3C/svg%3E")}
@keyframes cxCan{50%{filter:brightness(1.25)}}
.cx-sel-info{flex:1;min-width:0;display:flex;flex-direction:column;gap:3px}
.cx-sel-name{font:800 20px/1.05 var(--nl-font);letter-spacing:.05em;text-transform:uppercase;color:#fff}
.cx-sel-hero{display:block;margin-top:2px;font:600 12.5px/1.2 var(--nl-body);letter-spacing:.02em;text-transform:none;color:color-mix(in srgb,var(--tc) 40%,#cbd5e1)}
.cx-sel-meta{margin:2px 0}
.cx-sel .cx-tier{font-size:10.5px;padding:2px 9px}
.cx-sel .cx-desc{font-size:12.5px;color:#b8c7dc}
.cx-req{position:relative;padding:7px 10px 8px 13px;
  background:linear-gradient(90deg,color-mix(in srgb,var(--tc) 18%,rgba(0,0,0,.4)),rgba(0,0,0,.28) 70%);
  box-shadow:inset 3px 0 0 var(--tc),inset 0 0 0 1px color-mix(in srgb,var(--tc) 35%,transparent);
  clip-path:polygon(0 0,100% 0,100% calc(100% - 8px),calc(100% - 8px) 100%,0 100%)}
.cx-req small{display:block;margin-bottom:2px;font:700 10px/1 var(--nl-font);letter-spacing:.2em;text-transform:uppercase;color:var(--nl-dim)}
.cx-req .cx-method{font:800 16px/1.2 var(--nl-font);letter-spacing:.05em;color:#f1f5f9}
.cx-req-crystals .cx-method{color:#a5f3fc}.cx-req-event .cx-method{color:#f9a8d4}.cx-req-achievement .cx-method{color:#c7d2fe}
.cx-req-mastery .cx-method{color:#fde68a}.cx-req-quest .cx-method{color:#fdba74}
.cx-req .cx-hinttxt{font-style:normal;color:#d8ccff;font-size:12px}
.cx-req .cx-prog{margin-top:6px}
.cx-sel .cx-ban-acts{margin-top:2px}
.cx-sel .cx-ban-acts .nl-btn{min-height:40px}
.cx-why{font-size:12px}
/* phones: 44 px tap targets everywhere */
@media (pointer:coarse){
  .cx-chip,.cx-filters .nl-tab,.cx-search,.cx-sort{min-height:44px}
  .cx-cell-foot .nl-btn,.cx-cell-foot .nl-badge{min-height:44px;height:44px}
  .cx-ban-acts .nl-btn,.cx-sel .cx-ban-acts .nl-btn,.cx-acts .nl-btn,.cx-gal{min-height:44px}
  .cx-dots i{height:6px;margin:8px 0}
}
/* portrait phones: the selection card shares the 3D view — give the view more room, keep the card compact */
@media (orientation:portrait){
  .cx-root.has-sel .cx-view{flex-basis:47%}
  .cx-sel{gap:6px;padding:10px}
  .cx-sel-porwrap{flex-basis:92px;height:112px}
  .cx-sel-name{font-size:18px}
  .cx-sel .cx-desc{display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
  .cx-sel .cx-ban-acts{gap:5px}
  .cx-sel .cx-ban-acts .nl-btn{flex:1 1 auto;padding:6px 10px;font-size:13px}
}
/* short landscape phones: hide the weekly banner while something is selected and slim the card */
@media (orientation:landscape) and (max-height:520px){
  .cx-root.has-sel .cx-banner{display:none}
  .cx-selbox{top:8px;bottom:8px;display:flex;align-items:flex-end}
  .cx-sel{max-height:100%;overflow-y:auto}
  .cx-sel-porwrap{flex-basis:84px;height:100px}
  .cx-sel .cx-desc{display:none}
  /* the top bar already names the screen: drop the big title and share rows so the card grid keeps real height */
  .cx-side{display:grid;grid-template-columns:minmax(0,1.2fr) minmax(0,1fr);grid-template-rows:auto auto auto auto auto minmax(0,1fr);gap:5px 6px;align-content:stretch}
  .cx-head{display:none}
  .cx-counters,.cx-tiers,.cx-classes,.cx-herochip,.cx-gridwrap{grid-column:1/-1}
  .cx-searchrow{grid-column:1}.cx-filters{grid-column:2}
  .cx-gridwrap{min-height:0;grid-row:6}
}
@media (prefers-reduced-motion:reduce){.cx-lk.can,.cx-state.can{animation:none}}
`;
