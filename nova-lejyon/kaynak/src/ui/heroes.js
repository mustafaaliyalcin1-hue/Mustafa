// NOVA LEJYON — Kahraman arayüzü (agent ui-heroes).
// Screens registered at top level:
//   'collection'  Kahramanlar: grid of all heroes, faction/role filters, sort, locked silhouettes with shard bars, unlock (AÇ)
//   'hero'        Kahraman detayı / Laboratuvar: 3D showcase + stats + tabs Seviye/Yıldız/Kademe/Yetenekler/Ekipman/Kostüm
//                 params: { id, tab?: 'seviye'|'yildiz'|'kademe'|'yetenek'|'ekipman'|'kostum', list?: [heroId] (prev/next order) }
//   'lab'         Laboratuvar: unlocked heroes sorted by power → opens 'hero' at tab 'seviye'
// Exports: CSS
import { HERO_LIST, HERO } from '../data/heroes.js';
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
import { costumePanel } from './costumes.js';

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

// ================================================================ COLLECTION
const col = { faction: 'all', role: 'all', sort: 'power', unsubs: [], root: null };
const SORTS = [['power', 'Güç'], ['stars', 'Yıldız'], ['level', 'Seviye'], ['name', 'Ad']];

function sortedFiltered() {
  const list = HERO_LIST.filter(x => (col.faction === 'all' || x.faction === col.faction) && (col.role === 'all' || x.role === col.role));
  const key = {
    power: (a, b) => powerOf(b.id) - powerOf(a.id),
    stars: (a, b) => (hs(b.id).stars - hs(a.id).stars) || (powerOf(b.id) - powerOf(a.id)),
    level: (a, b) => (hs(b.id).level - hs(a.id).level) || (powerOf(b.id) - powerOf(a.id)),
    name: (a, b) => a.name.localeCompare(b.name, 'tr'),
  }[col.sort];
  const un = list.filter(x => hs(x.id).unlocked).sort(key);
  const lk = list.filter(x => !hs(x.id).unlocked).sort((a, b) => {
    const ra = (hs(a.id).shards | 0) / shardsNeeded(a.id), rb = (hs(b.id).shards | 0) / shardsNeeded(b.id);
    return col.sort === 'name' ? a.name.localeCompare(b.name, 'tr') : (rb - ra) || (a.shardCost - b.shardCost);
  });
  // heroes ready to unlock first among locked
  lk.sort((a, b) => (canUnlock(b.id) ? 1 : 0) - (canUnlock(a.id) ? 1 : 0));
  return [...un, ...lk];
}

function heroCard(hero, ids) {
  const id = hero.id, s = hs(id), color = factionColor(hero);
  const card = h('div', { class: 'nl-card hx-card' + (s.unlocked ? '' : ' hx-locked') + (canUnlock(id) ? ' hx-ready' : ''), style: `--fc:${color}`,
    onclick: () => { sfx('ui_click'); go('hero', { id, list: ids }); } });
  const por = portraitEl(id, s.unlocked ? (s.costume || 'base') : 'base', 'hx-card-por', !s.unlocked);
  card.appendChild(por);
  card.appendChild(h('div', { class: 'hx-card-fac' }, factionIconEl(hero.faction)));
  card.appendChild(h('div', { class: 'hx-card-role', title: ROLE_TR[hero.role] || '' }, ROLE_ICO[hero.role] || ''));
  if (s.unlocked) {
    card.appendChild(h('div', { class: 'hx-card-tier nl-badge' + ((s.tier || 1) > 1 ? ' gold' : '') }, 'T' + (s.tier || 1)));
    card.appendChild(h('div', { class: 'hx-card-body' },
      h('div', { class: 'hx-card-name' }, hero.name),
      starsEl(s.stars || 1, STAR_MAX, 'sm'),
      h('div', { class: 'hx-card-line' }, h('span', null, 'Sv ' + (s.level || 1)), h('span', { class: 'hx-pow' }, '⚡' + fmt(powerOf(id))))));
  } else {
    const need = shardsNeeded(id), have = s.shards | 0;
    card.appendChild(h('div', { class: 'hx-lock' }, '🔒'));
    const body = h('div', { class: 'hx-card-body' },
      h('div', { class: 'hx-card-name' }, hero.name),
      h('div', { class: 'nl-bar thin hx-shardbar' + (have >= need ? ' gold' : '') }, h('div', { class: 'fill', style: `width:${Math.min(100, have / need * 100)}%` })),
      h('div', { class: 'hx-card-line' }, h('span', { class: 'hx-shardtxt' }, `${have}/${need}`), h('span', { class: 'hx-dim' }, 'parça')));
    card.appendChild(body);
    if (canUnlock(id)) {
      card.appendChild(h('button', { class: 'nl-btn gold small hx-open nl-pulse', onclick: (e) => { e.stopPropagation(); doUnlock(id, col.root, () => { scCall('setMode', 'hidden'); renderCollection(); }); } }, 'AÇ'));
    }
  }
  return card;
}

function renderCollection() {
  const root = col.root; if (!root) return;
  root.textContent = '';
  const total = HERO_LIST.length, open = HERO_LIST.filter(x => hs(x.id).unlocked).length;
  const ready = HERO_LIST.filter(x => canUnlock(x.id)).length;
  const head = h('div', { class: 'hx-colhead' },
    h('div', null, h('div', { class: 'nl-title' }, 'KAHRAMANLAR'),
      h('div', { class: 'nl-sub' }, `${open}/${total} kahraman açık`, ready ? h('span', { class: 'nl-badge gold hx-readyb' }, `${ready} açılabilir!`) : null)),
    h('div', { class: 'nl-seg hx-sort' }, ...SORTS.map(([k, t]) => h('button', { class: col.sort === k ? 'active' : '', onclick: () => { col.sort = k; sfx('ui_click'); renderCollection(); } }, t))));
  root.appendChild(head);
  const facs = h('div', { class: 'hx-chips' });
  facs.appendChild(h('button', { class: 'hx-chip' + (col.faction === 'all' ? ' on' : ''), style: '--fc:#8aa0bf', onclick: () => { col.faction = 'all'; sfx('ui_click'); renderCollection(); } }, 'Tümü'));
  for (const f of Object.values(FACTIONS)) {
    if (!HERO_LIST.some(x => x.faction === f.id)) continue;
    facs.appendChild(h('button', { class: 'hx-chip' + (col.faction === f.id ? ' on' : ''), style: `--fc:${f.color}`, onclick: () => { col.faction = f.id; sfx('ui_click'); renderCollection(); } }, factionIconEl(f.id), f.name));
  }
  const roles = h('div', { class: 'hx-chips' });
  roles.appendChild(h('button', { class: 'hx-chip' + (col.role === 'all' ? ' on' : ''), style: '--fc:#38e1ff', onclick: () => { col.role = 'all'; sfx('ui_click'); renderCollection(); } }, 'Tüm Roller'));
  for (const r in ROLE_TR) roles.appendChild(h('button', { class: 'hx-chip' + (col.role === r ? ' on' : ''), style: '--fc:#38e1ff', onclick: () => { col.role = r; sfx('ui_click'); renderCollection(); } }, ROLE_ICO[r] + ' ' + ROLE_TR[r]));
  root.appendChild(facs); root.appendChild(roles);
  const list = sortedFiltered(); const ids = list.map(x => x.id);
  const grid = h('div', { class: 'hx-grid' });
  for (const hero of list) grid.appendChild(heroCard(hero, ids));
  if (!list.length) grid.appendChild(h('div', { class: 'nl-sub hx-empty' }, 'Bu filtrede kahraman yok.'));
  root.appendChild(h('div', { class: 'nl-scroll hx-gridwrap' }, grid));
}

reg('collection', {
  title: 'Kahramanlar', bg: 'hidden',
  mount(container) {
    injectCSS(CSS);
    col.root = h('div', { class: 'hx-root hx-collection' });
    container.appendChild(col.root);
    renderCollection();
    col.unsubs = ['heroChanged', 'inventory', 'currency'].map(ev => on(ev, () => { if (!col.root?.classList?.contains('hx-celebrating')) renderCollection(); }));
  },
  unmount() { col.unsubs.forEach(u => u()); col.unsubs = []; col.root = null; },
});

// ================================================================ HERO DETAIL
const TABS = [['seviye', 'Seviye'], ['yildiz', 'Yıldız'], ['kademe', 'Kademe'], ['yetenek', 'Yetenekler'], ['ekipman', 'Ekipman'], ['kostum', 'Kostüm']];
const det = { id: null, tab: 'seviye', list: [], root: null, unsubs: [], tabObj: null, lastStats: null, gearSlot: null, keyFn: null, els: {} };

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
  det.lastStats = null; det.gearSlot = null;
  sfx('ui_click');
  try { Shell.topBar?.setTitle?.(HERO[det.id]?.name || ''); } catch (e) { }
  buildDetail();
}

function availableTabs(id) { return hs(id).unlocked ? TABS : TABS.filter(([k]) => k === 'yetenek' || k === 'kostum'); }

function buildDetail() {
  const root = det.root; if (!root) return;
  det.tabObj?.dispose?.(); det.tabObj = null;
  root.textContent = '';
  const id = det.id, hero = HERO[id], s = hs(id);
  scCall('setHero', id, s.costume || 'base');
  if (!availableTabs(id).some(([k]) => k === det.tab)) det.tab = availableTabs(id)[0][0];
  root.style?.setProperty?.('--fc', factionColor(hero));

  // --- 3D viewport area (transparent; drags rotate the showcase)
  const view = h('div', { class: 'hx-view nl-drag' });
  if (det.list.length > 1) {
    view.appendChild(h('button', { class: 'hx-arrow l', title: 'Önceki kahraman', onclick: () => step(-1) }, '‹'));
    view.appendChild(h('button', { class: 'hx-arrow r', title: 'Sonraki kahraman', onclick: () => step(1) }, '›'));
  }
  const powChip = h('div', { class: 'hx-powchip' }, h('span', null, 'GÜÇ'), h('b', null, fmt(powerOf(id))));
  view.appendChild(powChip);
  if (det.list.length > 1) view.appendChild(h('div', { class: 'hx-pager' }, `${det.list.indexOf(id) + 1} / ${det.list.length}`));

  // --- side panel
  const panel = h('div', { class: 'hx-panel nl-panel' });
  const head = h('div', { class: 'hx-head' },
    portraitEl(id, s.costume || 'base', 'hx-head-por'),
    h('div', { class: 'hx-head-txt' },
      h('div', { class: 'nl-title sm hx-name' }, hero.name),
      h('div', { class: 'hx-title' }, hero.title || ''),
      h('div', { class: 'hx-tags' },
        h('span', { class: 'hx-tag fac' }, factionIconEl(hero.faction), FACTIONS[hero.faction]?.name || hero.faction),
        h('span', { class: 'hx-tag' }, (ROLE_ICO[hero.role] || '') + ' ' + (ROLE_TR[hero.role] || hero.role || '')),
        hero.attackType ? h('span', { class: 'hx-tag' }, ATK_TR[hero.attackType] || hero.attackType) : null,
        hero.rarity ? h('span', { class: 'hx-tag rar r' + hero.rarity }, RARITY_TR[hero.rarity] || '') : null),
      s.unlocked ? h('div', { class: 'hx-head-line' }, starsEl(s.stars || 1), h('span', { class: 'nl-badge gold' }, 'Kademe ' + (s.tier || 1)), h('span', { class: 'hx-lv' }, `Sv ${s.level || 1}/${maxLevel(id)}`)) : null));
  panel.appendChild(head);
  if (hero.bio) panel.appendChild(h('div', { class: 'hx-bio' }, hero.bio));

  if (!s.unlocked) panel.appendChild(unlockBox(id));

  const statBox = h('div', { class: 'hx-stats' });
  panel.appendChild(statBox);
  if (hero.passive) panel.appendChild(h('div', { class: 'hx-passive' }, h('b', null, 'Pasif: ' + hero.passive.name), ' — ', hero.passive.desc || '', fmtBonus(hero.passive.stat) ? h('span', { class: 'hx-bon' }, ' (' + fmtBonus(hero.passive.stat) + ')') : null));

  const tabs = h('div', { class: 'nl-tabs hx-tabs' });
  for (const [k, t] of availableTabs(id)) {
    const dot = tabHasAction(id, k);
    tabs.appendChild(h('button', { class: 'nl-tab' + (det.tab === k ? ' active' : ''), onclick: () => { if (det.tab === k) return; det.tab = k; sfx('ui_click'); renderTab(); markTabs(); } }, t, dot ? h('span', { class: 'nl-badge dot' }) : null));
  }
  panel.appendChild(tabs);
  const body = h('div', { class: 'hx-tabbody' });
  panel.appendChild(body);

  root.appendChild(view); root.appendChild(panel);
  det.els = { view, panel, stats: statBox, tabs, body, powChip, head, unlocked: !!s.unlocked };
  renderStats(); renderTab();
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
    const cell = h('div', { class: 'hx-stat' + (k === 'power' ? ' pow' : '') + (u ? ' up' : '') },
      h('span', { class: 'k' }, STAT_TR[k]), h('span', { class: 'v' }, fmtStat(k, v)),
      u ? h('span', { class: 'd' }, '+' + (k === 'crit' || k === 'spd' ? String(Math.round(u.d * 10) / 10) : fmt(u.d))) : null);
    box.appendChild(cell);
  }
  det.lastStats = { id, ...st, power: powerOf(id) };
  const pc = det.els.powChip; if (pc && pc.lastChild) pc.lastChild.textContent = fmt(powerOf(id));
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
  const fn = { seviye: tabLevel, yildiz: tabStars, kademe: tabTier, yetenek: tabSkills, ekipman: tabGear, kostum: tabCostume }[det.tab] || tabLevel;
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
  if (hero.basic?.combo?.length) body.appendChild(h('div', { class: 'hx-mini' }, `Temel saldırı: ${hero.basic.combo.length} vuruşluk kombo · Yetenek seviyesi sınırı: ${skCap} (kahraman seviyesiyle artar)`));
  (hero.skills || []).forEach((sk, i) => {
    const lv = lvls[i] || 1, ult = !!sk.ult || i === 3;
    const cost = safe(() => P.skillUpCost?.(id, i), null) || (E.skillCostAt ? E.skillCostAt(lv, ult) : null);
    const card = h('div', { class: 'hx-skill nl-card' + (ult ? ' ult' : ''), style: `--sc:${sk.color || '#38e1ff'}` });
    card.appendChild(iconEl(safe(() => Art.skillIcon?.(sk), '') || '', 'hx-skico'));
    card.appendChild(h('div', { class: 'hx-skinfo' },
      h('div', { class: 'hx-skname' }, skillName(id, sk), ult ? h('span', { class: 'nl-badge gold' }, 'NİHAİ') : null),
      h('div', { class: 'hx-skdesc' }, sk.desc || ''),
      h('div', { class: 'hx-skmeta' }, h('span', null, `Bekleme ${sk.cd ?? '?'} sn`), h('span', null, `Güç ×${sk.power ?? '?'}`), h('span', { class: 'hx-sklv' }, `Sv ${lv}/${SKILL_MAX}`))));
    if (s.unlocked) {
      const block = lv >= SKILL_MAX ? 'Maksimum seviye' : (lv >= skCap ? `Kahraman seviyesi ${Math.max(1, (lv - 1) * 10)}+ gerekli` : null);
      card.appendChild(lv >= SKILL_MAX ? h('div', { class: 'hx-skmax' }, 'MAKS') : actionBtn({ label: 'Geliştir', cost, heroId: id, cls: ult ? 'gold small' : 'primary small', block, run: () => {
        let ok = false; try { ok = P.skillUp?.(id, i); } catch (e) { console.error(e); }
        if (ok) { success(`${skillName(id, sk)} Sv ${(hs(id).skills || [])[i] || lv + 1}`); return true; } return false;
      } }));
    }
    body.appendChild(card);
  });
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
.hx-gridwrap{flex:1 1 auto;min-height:0;overflow-y:auto;-webkit-overflow-scrolling:touch}
.hx-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(112px,1fr));gap:8px;padding:2px 2px 10px}
@media (min-width:900px){.hx-grid{grid-template-columns:repeat(auto-fill,minmax(140px,1fr))}}
.hx-card{padding:0;overflow:hidden;display:flex;flex-direction:column;box-shadow:inset 0 0 0 1px color-mix(in srgb,var(--fc) 70%,transparent),inset 0 -30px 40px -20px color-mix(in srgb,var(--fc) 40%,transparent)!important}
.hx-card-por{width:100%;aspect-ratio:1/1.05;background:radial-gradient(circle at 50% 30%,color-mix(in srgb,var(--fc) 35%,#0b1224),#05070f)}
.hx-por{position:relative;display:flex;align-items:center;justify-content:center;overflow:hidden}
.hx-por svg,.hx-por img{width:100%;height:100%;display:block;object-fit:cover}
.hx-initial{font:900 30px var(--nl-font,system-ui);color:#fff;text-shadow:0 2px 6px #000}
.hx-locked .hx-card-por.sil img{filter:drop-shadow(0 0 6px color-mix(in srgb,var(--fc) 80%,transparent));opacity:1}
.hx-locked .hx-card-por:not(.sil) svg,.hx-locked .hx-card-por:not(.sil) img,.hx-locked .hx-card-por .hx-initial{filter:brightness(0) drop-shadow(0 0 6px color-mix(in srgb,var(--fc) 80%,transparent));opacity:.9}
.hx-card-fac{position:absolute;top:4px;left:4px;width:22px;height:22px;display:flex;align-items:center;justify-content:center;background:rgba(5,7,15,.7);border:1px solid var(--fc);border-radius:50%}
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
.hx-tag.rar.r2{color:#3ee08f}.hx-tag.rar.r3{color:#38bdf8}.hx-tag.rar.r4{color:#c084fc}.hx-tag.rar.r5{color:#ffc94a}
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
`;
