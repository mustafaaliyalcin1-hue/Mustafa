// NOVA LEJYON v2 — "Çağrı Kapısı" (summon) screen. Owner: summon.
//
// Screen 'summon' (registered with shell.registerScreen). params (optional): { banner: 'standart'|'haftalik'|'sinif_<cls>', heroId }
//   heroId → opens the banner where that hero is most likely (weekly featured → 'haftalik', otherwise its class banner).
// Economy is real: everything goes through src/meta/progression.js (summon, summonCost, summonOdds, pityInfo, summonHistory,
// summonBanners, weeklyFeatured). IN-GAME CURRENCIES ONLY (Kristal, Çağrı Bileti) — there is no real-money purchase anywhere.
//
// UI: banner carousel (Standart, Haftalık Öne Çıkanlar with the 3 featured portraits, 12 class banners with class colours/emblems),
// odds sheet ("Olasılıklar"), pity counter, currency display + currency switch, ×1 / ×10 buttons with costs (disabled with a reason),
// confirmation sheet, reveal: a small own three.js portal scene (ring, swirl disc, glow, particle vortex, light pillar for rarity ≥5)
// when a WebGL renderer exists, otherwise a CSS portal; cards flip one by one with rarity colours and "YENİ!" badges, skip button,
// summary grid with "Kahramanı Aç" buttons (→ 'hero' screen). History tab ("Geçmiş").
// Audio: audio.music('summon'), audio.intensity rising during the portal charge, play('summon_rare') for rarity ≥5.
//
// Exports: CSS, mountSummon(container, params), unmountSummon(), _test (test hooks: setRng, setSpeed, state).
import * as THREE from 'three';
import { getS } from '../core/save.js';
import { on } from '../core/events.js';
import { hashStr } from '../core/util.js';
import { injectCSS, h } from './dom.js';
import * as Shell from './shell.js';
import * as SC from './showcase.js';
import * as Art from './portraits.js';
import * as P from '../meta/progression.js';
import * as E from '../data/economy.js';
import * as HR from '../data/heroes.js';
import * as CM from '../data/classmap.js';
import * as AU from '../audio/audio.js';
import * as Render from '../core/render.js';

// ================================================================ helpers
const safe = (fn, fb) => { try { const v = fn(); return v === undefined ? fb : v; } catch (e) { return fb; } };
const au = () => AU.audio || null;
const sfx = (n, o) => { safe(() => au()?.play?.(n, o)); };
const toast = (t) => { safe(() => (Shell.toast ? Shell.toast(t) : console.log('[toast]', t))); };
const go = (n, p) => { safe(() => Shell.go?.(n, p)); };
const num = (n) => Math.floor(+n || 0).toLocaleString('tr-TR');
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const RNAMES = ['', 'Yaygın', 'Nadir', 'Epik', 'Efsanevi', 'Mitik', 'Kozmik'];
const RCOLORS = ['', '#9ca3af', '#22c55e', '#3b82f6', '#a855f7', '#f59e0b', '#f43f5e'];
const rName = (r) => E.HERO_RARITY_NAMES?.[r] || HR.RARITY?.[r] || RNAMES[r] || '';
const rColor = (r) => E.HERO_RARITY_COLORS?.[r] || HR.RARITY_COLORS?.[r] || RCOLORS[r] || '#9ca3af';
const heroOf = (id) => HR.HERO?.[id] || safe(() => HR.heroDef?.(id), null);
const heroName = (id) => heroOf(id)?.name || id;
const PITY_MAX = () => E.SUMMON_PITY || 60;
const PITY_R = () => E.SUMMON_PITY_RARITY || 5;
const TEN_MIN = () => E.SUMMON_TEN_MIN_RARITY || 3;
const FEAT_RATE = () => E.SUMMON_FEATURED_RATE ?? 0.5;
const CUR = {
  crystals: { name: 'Kristal', icon: () => safe(() => Art.currencyIcon?.('crystals'), '') || ICO.crystal },
  cagri_bileti: { name: 'Çağrı Bileti', icon: () => safe(() => Art.itemIcon?.('cagri_bileti'), '') || ICO.ticket },
};
const ICO = {
  crystal: '<svg viewBox="0 0 24 24" width="100%" height="100%"><path d="M12 2 20 9 12 22 4 9Z" fill="#7dd3fc" stroke="#0c4a6e" stroke-width="1.4"/><path d="M4 9h16M12 2 9 9l3 13 3-13Z" fill="none" stroke="#e0f2fe" stroke-width="1"/></svg>',
  ticket: '<svg viewBox="0 0 24 24" width="100%" height="100%"><path d="M3 7h18v3a2 2 0 0 0 0 4v3H3v-3a2 2 0 0 0 0-4Z" fill="#c4b5fd" stroke="#4c1d95" stroke-width="1.4"/><path d="M15 7v10" stroke="#4c1d95" stroke-dasharray="2 2"/><path d="m9 9.5.9 1.9 2.1.3-1.5 1.5.4 2.1L9 14.3l-1.9 1 .4-2.1L6 11.7l2.1-.3Z" fill="#fde68a"/></svg>',
  portal: '<svg viewBox="0 0 24 24" width="100%" height="100%" fill="none" stroke="currentColor" stroke-width="1.8"><ellipse cx="12" cy="12" rx="9" ry="9"/><ellipse cx="12" cy="12" rx="5.5" ry="5.5" stroke-dasharray="3 2"/><circle cx="12" cy="12" r="1.8" fill="currentColor"/></svg>',
  star: '<svg viewBox="0 0 24 24" width="100%" height="100%"><path d="m12 2 2.9 6.3 6.9.8-5.1 4.7 1.4 6.8L12 17.2l-6.1 3.4 1.4-6.8L2.2 9.1l6.9-.8Z" fill="#ffc94a" stroke="#7c4a03" stroke-width="1.2" stroke-linejoin="round"/></svg>',
  odds: '<svg viewBox="0 0 24 24" width="100%" height="100%" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/></svg>',
};

// ================================================================ data
function have(cur) {
  if (cur === 'crystals') return Math.max(0, getS().crystals | 0);
  const n = safe(() => P.itemCount?.(cur), null);
  return n != null ? n | 0 : (getS().inventory?.items?.[cur] | 0);
}
/** number of units of `cur` a summon of `count` costs (null if impossible) */
function costN(count, cur) {
  const c = safe(() => P.summonCost?.(count, cur), undefined);
  if (c === null) return null;
  if (c) return cur === 'crystals' ? c.crystals : (c.items?.[cur] ?? c[cur] ?? null);
  return E.SUMMON_COST?.[cur]?.[count] ?? null;
}
/** Turkish reason why a summon can't be paid, or '' */
function reasonFor(count, cur) {
  const n = costN(count, cur);
  if (n == null) return 'Bu çağrı şu an yapılamaz';
  const hv = have(cur);
  if (hv < n) return `Yetersiz ${CUR[cur]?.name || cur}: ${num(n)} gerekli, ${num(hv)} var`;
  return '';
}
function banners() {
  const list = safe(() => P.summonBanners?.(), null);
  if (Array.isArray(list) && list.length) return list;
  return [{ id: 'standart', name: 'Standart Kapı', desc: 'Tüm kahramanlardan biri çağrılır.', featured: [] }];
}
function bannerById(id) { const l = banners(); return l.find(b => b.id === id) || l[0]; }
function bannerColor(b) {
  if (!b) return '#38e1ff';
  if (b.id === 'haftalik') return '#ffc94a';
  if (b.id === 'standart') return '#38e1ff';
  return b.color || CM.CLASS_INFO?.[b.cls]?.color || '#a78bfa';
}
function bannerIcon(b) {
  if (b?.cls) { const s = safe(() => Art.classIcon?.(b.cls), ''); if (s) return s; }
  return b?.id === 'haftalik' ? ICO.star : ICO.portal;
}
function bannerShort(b) {
  if (!b) return '';
  if (b.id === 'standart') return 'Standart';
  if (b.id === 'haftalik') return 'Haftalık';
  return CM.CLASS_NAMES?.[b.cls] || b.name || b.id;
}
function oddsOf(bid) {
  const o = safe(() => P.summonOdds?.(bid), null);
  if (Array.isArray(o) && o.length) return o;
  const T = E.SUMMON_ODDS || { 1: 0.38, 2: 0.30, 3: 0.18, 4: 0.09, 5: 0.04, 6: 0.01 };
  return Object.entries(T).map(([r, p]) => ({ rarity: +r, name: rName(+r), color: rColor(+r), chance: p, percent: '%' + Math.round(p * 1000) / 10, count: 0 }));
}
function pity() {
  const p = safe(() => P.pityInfo?.(), null) || {};
  const max = p.max || PITY_MAX(), count = Math.max(0, p.count | 0);
  return { count, max, left: p.left || Math.max(1, max - count), total: p.total | 0 };
}
const sampleMemo = new Map();
/** 3 showcase heroes for a banner (featured for the weekly one, top-rarity heroes of the pool otherwise), stable per week */
function bannerSamples(b) {
  if (!b) return [];
  if (Array.isArray(b.featured) && b.featured.length) return b.featured.filter(heroOf).slice(0, 3);
  const wk = safe(() => P.isoWeek?.(), '') || '';
  const key = b.id + '|' + wk;
  if (sampleMemo.has(key)) return sampleMemo.get(key);
  const list = (HR.HERO_LIST || []).filter(x => x && (!b.cls || x.cls === b.cls));
  const out = [];
  for (let r = 6; r >= 1 && out.length < 3; r--) {
    const pool = list.filter(x => (x.rarity | 0) === r && !out.includes(x.id));
    for (let i = 0; i < pool.length && out.length < 3; i++) {
      const id = pool[(hashStr(`${key}|${r}|${i}`) + i * 7) % pool.length].id;
      if (!out.includes(id)) out.push(id);
    }
  }
  sampleMemo.set(key, out);
  return out;
}
function portraitURL(id) { return safe(() => Art.portrait?.(id, 'base'), '') || ''; }
function bannerForHero(id) {
  const d = heroOf(id); if (!d) return null;
  if (safe(() => P.weeklyFeatured?.(), []).includes(id)) return 'haftalik';
  return d.cls && banners().some(b => b.id === 'sinif_' + d.cls) ? 'sinif_' + d.cls : 'standart';
}
function timeAgo(t) {
  const s = Math.max(0, (Date.now() - (+t || 0)) / 1000);
  if (s < 60) return 'az önce';
  if (s < 3600) return `${Math.floor(s / 60)} dk önce`;
  if (s < 86400) return `${Math.floor(s / 3600)} sa önce`;
  return `${Math.floor(s / 86400)} gün önce`;
}
/** time until the weekly banner rotates (next Monday 00:00 local) */
function weekLeft(now = Date.now()) {
  const d = new Date(now); const day = (d.getDay() + 6) % 7; // 0 = Monday
  const next = new Date(d.getFullYear(), d.getMonth(), d.getDate() + (7 - day)); const ms = next - d;
  const dd = Math.floor(ms / 864e5), hh = Math.floor((ms % 864e5) / 36e5);
  return dd > 0 ? `${dd} gün ${hh} sa` : `${hh} sa ${Math.floor((ms % 36e5) / 6e4)} dk`;
}

// ================================================================ state
const st = {
  root: null, head: null, body: null, sheetHost: null, revHost: null,
  tab: 'kapi', banner: 'standart', cur: 'crystals',
  rng: null, speed: 1, busy: false, offs: [], sheet: null, rev: null, pending: false,
};
function later(fn, ms, rv) {
  const id = setTimeout(() => { if (rv) rv.timers.delete(id); fn(); }, Math.max(0, ms * st.speed));
  if (rv) rv.timers.add(id);
  return id;
}

// ================================================================ CSS
export const CSS = `
.sm-root{position:absolute;left:0;right:0;top:var(--nl-top);bottom:0;display:flex;flex-direction:column;gap:8px;
  padding:8px calc(10px + var(--nl-sr,0px)) calc(8px + var(--nl-sb,0px)) calc(10px + var(--nl-sl,0px));overflow:hidden}
.sm-head{display:flex;align-items:center;gap:8px;flex-wrap:wrap}
.sm-head .nl-tabs{flex:none}
.sm-cur{display:flex;gap:6px;margin-left:auto;align-items:center}
.sm-chip{display:inline-flex;align-items:center;gap:5px;padding:4px 10px 4px 6px;min-height:34px;background:rgba(6,12,26,.8);
  box-shadow:inset 0 0 0 1px rgba(56,225,255,.35);clip-path:polygon(6px 0,100% 0,100% calc(100% - 6px),calc(100% - 6px) 100%,0 100%,0 6px);
  font:700 15px/1 var(--nl-font);letter-spacing:.03em}
.sm-chip i,.sm-ci{display:inline-block;width:22px;height:22px;flex:none}
.sm-ci.s{width:16px;height:16px;vertical-align:-3px}
.sm-body{flex:1;min-height:0;overflow-y:auto;overflow-x:hidden;display:flex;flex-direction:column;gap:10px;-webkit-overflow-scrolling:touch}
.sm-strip-wrap{display:flex;align-items:center;gap:6px}
.sm-strip{flex:1;min-width:0;display:flex;gap:8px;overflow-x:auto;padding:4px 2px 8px;scroll-snap-type:x proximity;scrollbar-width:thin}
.sm-bt{--bc:#38e1ff;flex:none;scroll-snap-align:center;display:flex;align-items:center;gap:7px;min-height:48px;padding:6px 12px 6px 8px;cursor:pointer;
  border:0;color:var(--nl-text);background:linear-gradient(180deg,rgba(14,24,46,.92),rgba(6,10,22,.92));font:700 13px/1.05 var(--nl-font);letter-spacing:.04em;
  text-transform:uppercase;box-shadow:inset 0 0 0 1px color-mix(in srgb,var(--bc) 45%,transparent);
  clip-path:polygon(8px 0,100% 0,100% calc(100% - 8px),calc(100% - 8px) 100%,0 100%,0 8px);transition:transform .12s,filter .15s}
.sm-bt i{width:30px;height:30px;flex:none;color:var(--bc);display:block}
.sm-bt.on{background:linear-gradient(180deg,color-mix(in srgb,var(--bc) 38%,#0a1020),rgba(6,10,22,.95));box-shadow:inset 0 0 0 2px var(--bc),0 0 16px color-mix(in srgb,var(--bc) 45%,transparent);transform:translateY(-1px)}
.sm-bt:active{transform:scale(.96)}
.sm-main{display:grid;grid-template-columns:minmax(0,1fr);gap:10px}
@media (orientation:landscape) and (min-width:760px){.sm-main{grid-template-columns:minmax(0,1.55fr) minmax(270px,1fr)}}
.sm-banner{--bc:#38e1ff;position:relative;overflow:hidden;padding:14px;min-height:220px;display:flex;flex-direction:column;gap:8px;
  background:radial-gradient(120% 90% at 85% 0%,color-mix(in srgb,var(--bc) 34%,transparent),transparent 60%),linear-gradient(160deg,rgba(14,24,48,.95),rgba(4,8,18,.96));
  box-shadow:inset 0 0 0 1px color-mix(in srgb,var(--bc) 60%,transparent),0 0 24px color-mix(in srgb,var(--bc) 22%,transparent);
  clip-path:polygon(14px 0,100% 0,100% calc(100% - 14px),calc(100% - 14px) 100%,0 100%,0 14px)}
.sm-banner::before{content:'';position:absolute;right:-60px;top:-60px;width:260px;height:260px;border-radius:50%;
  background:conic-gradient(from 0deg,transparent,color-mix(in srgb,var(--bc) 50%,transparent),transparent 40%,color-mix(in srgb,var(--bc) 40%,transparent),transparent 75%);
  animation:smspin 14s linear infinite;opacity:.55;pointer-events:none}
.sm-bhead{display:flex;align-items:center;gap:10px;position:relative}
.sm-bhead i{width:52px;height:52px;flex:none;color:var(--bc);display:block;filter:drop-shadow(0 0 8px var(--bc))}
.sm-bhead h2{margin:0;font:800 24px/1 var(--nl-font);letter-spacing:.05em;text-transform:uppercase;color:#fff;text-shadow:0 0 14px var(--bc)}
.sm-bhead .sm-bsub{font-size:13px;color:var(--nl-dim);margin-top:3px}
.sm-bdesc{position:relative;margin:0;font-size:14px;color:#cfe3ff;max-width:60ch}
.sm-feat{position:relative;display:flex;gap:10px;justify-content:center;align-items:flex-end;flex-wrap:wrap;margin-top:auto}
.sm-fh{--rc:#9ca3af;width:min(30%,128px);display:flex;flex-direction:column;align-items:center;gap:3px;cursor:pointer;background:none;border:0;color:inherit;padding:0}
.sm-fh.big{width:min(36%,150px)}
.sm-fh img{width:100%;aspect-ratio:5/6;object-fit:cover;display:block;filter:drop-shadow(0 0 10px color-mix(in srgb,var(--rc) 70%,transparent));transition:transform .2s}
.sm-fh:hover img{transform:translateY(-3px) scale(1.03)}
.sm-fh b{font:700 13px/1.05 var(--nl-font);text-align:center;letter-spacing:.03em}
.sm-fh small{font:700 11px/1 var(--nl-font);color:var(--rc);text-transform:uppercase;letter-spacing:.08em}
.sm-tag{position:absolute;top:10px;right:12px;z-index:1;padding:3px 9px;font:800 11px/1.2 var(--nl-font);letter-spacing:.1em;text-transform:uppercase;
  color:#1d1100;background:linear-gradient(180deg,#ffe08a,#e59a12);clip-path:polygon(5px 0,100% 0,100% calc(100% - 5px),calc(100% - 5px) 100%,0 100%,0 5px)}
.sm-side{display:flex;flex-direction:column;gap:10px}
.sm-box{padding:10px 12px;background:rgba(8,14,30,.88);box-shadow:inset 0 0 0 1px rgba(80,200,255,.28);
  clip-path:polygon(10px 0,100% 0,100% calc(100% - 10px),calc(100% - 10px) 100%,0 100%,0 10px)}
.sm-box h3{margin:0 0 6px;font:800 14px/1 var(--nl-font);letter-spacing:.08em;text-transform:uppercase;color:var(--nl-cyan)}
.sm-pity .nl-bar{height:10px;margin:6px 0 4px}
.sm-pity .sm-pt{display:flex;justify-content:space-between;gap:8px;font:700 14px/1.1 var(--nl-font)}
.sm-pity .sm-pt span:last-child{color:#f59e0b}
.sm-pbar{position:relative;height:10px;background:rgba(255,255,255,.08);overflow:hidden;margin:6px 0 4px;clip-path:polygon(4px 0,100% 0,calc(100% - 4px) 100%,0 100%)}
.sm-pbar>div{position:absolute;inset:0 auto 0 0;background:linear-gradient(90deg,#a855f7,#f59e0b);box-shadow:0 0 10px #f59e0b}
.sm-small{font-size:12px;color:var(--nl-dim);line-height:1.35}
.sm-seg{display:flex;gap:6px}
.sm-seg button{flex:1;min-height:40px;display:flex;align-items:center;justify-content:center;gap:6px;border:0;cursor:pointer;color:var(--nl-text);
  font:700 13px/1 var(--nl-font);letter-spacing:.04em;background:rgba(56,225,255,.06);box-shadow:inset 0 0 0 1px rgba(138,160,191,.4);
  clip-path:polygon(7px 0,100% 0,100% calc(100% - 7px),calc(100% - 7px) 100%,0 100%,0 7px)}
.sm-seg button.on{background:linear-gradient(180deg,rgba(56,225,255,.3),rgba(56,225,255,.08));box-shadow:inset 0 0 0 2px var(--nl-cyan)}
.sm-pulls{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:8px}
.sm-pull{flex-direction:column;gap:4px;min-height:64px;width:100%}
.sm-pull .sm-pl{font-size:18px}
.sm-pull .sm-pc{display:inline-flex;align-items:center;gap:4px;font-size:14px;text-transform:none}
.sm-pull[disabled]{filter:grayscale(.85) brightness(.6);cursor:not-allowed}
.sm-why{min-height:14px;font-size:12px;color:#ff8a96;text-align:center;margin-top:3px;line-height:1.2}
.sm-why.ok{color:var(--nl-dim)}
.sm-links{display:flex;gap:6px;flex-wrap:wrap;margin-top:6px}
.sm-hist{display:flex;flex-direction:column;gap:6px}
.sm-hrow{--rc:#9ca3af;display:flex;align-items:center;gap:10px;padding:6px 10px;cursor:pointer;background:rgba(8,14,30,.85);border:0;color:inherit;text-align:left;width:100%;
  box-shadow:inset 3px 0 0 var(--rc),inset 0 0 0 1px rgba(80,200,255,.18)}
.sm-hrow img{width:42px;height:50px;object-fit:cover;flex:none}
.sm-hrow .sm-hn{flex:1;min-width:0;display:flex;flex-direction:column;gap:2px}
.sm-hrow b{font:700 15px/1.1 var(--nl-font);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.sm-hrow small{font-size:12px;color:var(--nl-dim)}
.sm-hrow .sm-r{font:800 12px/1 var(--nl-font);color:var(--rc);text-transform:uppercase;letter-spacing:.07em}
.sm-hstats{display:flex;gap:6px;flex-wrap:wrap}
.sm-hstats span{--rc:#9ca3af;padding:3px 8px;font:700 12px/1.2 var(--nl-font);color:var(--rc);box-shadow:inset 0 0 0 1px var(--rc)}
.sm-new{display:inline-block;padding:2px 6px;font:900 11px/1 var(--nl-font);letter-spacing:.08em;color:#1d1100;background:linear-gradient(180deg,#fff27a,#ffb020);
  box-shadow:0 0 10px rgba(255,200,40,.7);transform:rotate(-4deg)}
.sm-empty{padding:30px 10px;text-align:center;color:var(--nl-dim)}
/* sheets (odds / confirm) */
.sm-sheet{position:fixed;inset:0;z-index:70;display:flex;align-items:center;justify-content:center;padding:16px;background:rgba(2,4,10,.72);animation:smfade .18s}
.sm-sheet .sm-sbox{width:min(520px,100%);max-height:calc(100% - 20px);overflow:auto;padding:16px;background:linear-gradient(170deg,rgba(14,26,52,.98),rgba(5,9,20,.98));
  box-shadow:inset 0 0 0 1px rgba(80,200,255,.5),0 0 40px rgba(0,0,0,.6);clip-path:polygon(14px 0,100% 0,100% calc(100% - 14px),calc(100% - 14px) 100%,0 100%,0 14px)}
.sm-sbox h2{margin:0 0 10px;font:800 20px/1 var(--nl-font);letter-spacing:.06em;text-transform:uppercase}
.sm-sfoot{display:flex;gap:8px;justify-content:flex-end;margin-top:14px;flex-wrap:wrap}
.sm-odds{width:100%;border-collapse:collapse;font:700 14px/1.2 var(--nl-font)}
.sm-odds td,.sm-odds th{padding:6px 6px;border-bottom:1px solid rgba(80,200,255,.14);text-align:left}
.sm-odds th{font-size:12px;color:var(--nl-dim);letter-spacing:.08em;text-transform:uppercase}
.sm-odds td:nth-child(n+2),.sm-odds th:nth-child(n+2){text-align:right}
.sm-odds .sw{display:inline-block;width:10px;height:10px;margin-right:6px;transform:rotate(45deg)}
.sm-odds .obar{display:inline-block;height:6px;vertical-align:middle;margin-right:6px;min-width:2px}
.sm-notes{margin:10px 0 0;padding-left:18px;font-size:13px;color:#cfe3ff;line-height:1.45}
.sm-cfm{font-size:16px;line-height:1.45}
.sm-cfm .sm-cost{display:inline-flex;align-items:center;gap:5px;font:800 18px/1 var(--nl-font);color:var(--nl-gold)}
/* reveal */
.sm-rev{--pc:#38e1ff;position:fixed;inset:0;z-index:80;overflow:hidden;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:12px;
  padding:calc(12px + var(--nl-st,0px)) calc(12px + var(--nl-sr,0px)) calc(12px + var(--nl-sb,0px)) calc(12px + var(--nl-sl,0px));
  background:radial-gradient(circle at 50% 45%,#0c1834,#02040a 72%);animation:smfade .25s;user-select:none;-webkit-user-select:none}
.sm-rev.gl{background:radial-gradient(circle at 50% 45%,transparent 30%,rgba(2,4,10,.55) 90%)}
.sm-rev.gl .sm-portal{opacity:0 !important}
.sm-portal{position:absolute;left:50%;top:46%;width:min(76vw,76vh);aspect-ratio:1/1;border-radius:50%;transform:translate(-50%,-50%) scale(.55);opacity:.75;pointer-events:none;
  transition:transform 1.6s cubic-bezier(.2,.8,.2,1),opacity .4s}
.sm-portal::before{content:'';position:absolute;inset:0;border-radius:50%;
  background:conic-gradient(from 0deg,transparent,var(--pc),transparent 25%,var(--pc) 50%,transparent 75%,var(--pc));
  -webkit-mask:radial-gradient(circle,transparent 52%,#000 54%,#000 66%,transparent 70%);mask:radial-gradient(circle,transparent 52%,#000 54%,#000 66%,transparent 70%);
  animation:smspin 2.6s linear infinite;filter:blur(1px)}
.sm-portal::after{content:'';position:absolute;inset:14%;border-radius:50%;
  background:radial-gradient(circle,#fff 0,color-mix(in srgb,var(--pc) 85%,#fff) 12%,color-mix(in srgb,var(--pc) 45%,transparent) 38%,transparent 70%);
  animation:smpulse 1.2s ease-in-out infinite alternate}
.sm-portal.charge{transform:translate(-50%,-50%) scale(1.05);opacity:1}
.sm-portal.charge::before{animation-duration:.55s}
.sm-portal.cards{transform:translate(-50%,-50%) scale(1.25);opacity:.45}
.sm-rflash{position:absolute;inset:0;pointer-events:none;background:radial-gradient(circle at 50% 46%,var(--fc,#fff),transparent 65%);opacity:0}
.sm-rflash.go{animation:smflash .9s ease-out}
.sm-rmsg{position:relative;z-index:2;font:800 clamp(18px,3.4vw,30px)/1 var(--nl-font);letter-spacing:.14em;text-transform:uppercase;color:#fff;text-shadow:0 0 18px var(--pc);min-height:1em;text-align:center}
.sm-cards{position:relative;z-index:2;display:grid;gap:clamp(6px,1.2vw,12px);justify-content:center;
  grid-template-columns:repeat(5,minmax(0,clamp(58px,15vw,128px)))}
.sm-cards.one{grid-template-columns:minmax(0,clamp(150px,34vw,220px))}
@media (orientation:landscape){.sm-cards{grid-template-columns:repeat(5,minmax(0,clamp(58px,min(14vw,22vh),128px)))}.sm-cards.one{grid-template-columns:minmax(0,clamp(140px,34vh,220px))}}
.sm-card{--rc:#9ca3af;position:relative;aspect-ratio:5/7;perspective:900px;cursor:pointer;animation:smdrop .45s cubic-bezier(.2,1.4,.4,1) both;animation-delay:var(--d,0s)}
.sm-ci2{position:absolute;inset:0;transform-style:preserve-3d;transition:transform .55s cubic-bezier(.3,1.3,.5,1)}
.sm-card.flip .sm-ci2{transform:rotateY(180deg)}
.sm-face{position:absolute;inset:0;backface-visibility:hidden;-webkit-backface-visibility:hidden;overflow:hidden;
  clip-path:polygon(9px 0,100% 0,100% calc(100% - 9px),calc(100% - 9px) 100%,0 100%,0 9px)}
.sm-back{background:repeating-linear-gradient(45deg,rgba(56,225,255,.08) 0 6px,transparent 6px 12px),linear-gradient(160deg,#10224a,#050a18);
  box-shadow:inset 0 0 0 2px rgba(56,225,255,.55);display:flex;align-items:center;justify-content:center;color:var(--nl-cyan)}
.sm-back i{width:46%;display:block;aspect-ratio:1;filter:drop-shadow(0 0 8px var(--nl-cyan))}
.sm-card.hint .sm-back{box-shadow:inset 0 0 0 2px var(--rc),0 0 18px var(--rc);animation:smhint .7s ease-in-out infinite alternate}
.sm-front{transform:rotateY(180deg);display:flex;flex-direction:column;background:linear-gradient(180deg,color-mix(in srgb,var(--rc) 35%,#070b16),#050810);
  box-shadow:inset 0 0 0 2px var(--rc),0 0 22px color-mix(in srgb,var(--rc) 70%,transparent)}
.sm-front img{width:100%;flex:1;min-height:0;object-fit:cover;display:block}
.sm-front .sm-cn{padding:3px 4px 1px;font:700 clamp(10px,1.5vw,14px)/1.05 var(--nl-font);text-align:center;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.sm-front .sm-cr{padding:0 4px 4px;font:800 clamp(9px,1.2vw,12px)/1 var(--nl-font);color:var(--rc);text-align:center;text-transform:uppercase;letter-spacing:.07em}
.sm-front .sm-new{position:absolute;top:5px;left:5px;transform:rotate(-6deg) scale(0);transition:transform .3s .35s cubic-bezier(.3,1.8,.5,1)}
.sm-card.flip .sm-front .sm-new{transform:rotate(-6deg) scale(1)}
.sm-front .sm-sh{position:absolute;top:5px;right:5px;padding:2px 5px;font:800 11px/1 var(--nl-font);background:rgba(0,0,0,.65);color:#c4b5fd}
.sm-front .sm-ft{position:absolute;top:24px;right:5px;width:16px;height:16px}
.sm-card.r6.flip .sm-front{animation:smrainbow 2.4s linear infinite}
.sm-card.flip.r5 .sm-ci2,.sm-card.flip.r6 .sm-ci2{animation:smpop .6s .45s}
.sm-rfoot{position:relative;z-index:3;display:flex;gap:8px;flex-wrap:wrap;justify-content:center}
.sm-skip{position:absolute;z-index:4;top:calc(10px + var(--nl-st,0px));right:calc(12px + var(--nl-sr,0px))}
.sm-sum{position:relative;z-index:2;width:min(980px,100%);max-height:calc(100% - 120px);overflow:auto;display:flex;flex-direction:column;gap:10px;padding:12px;
  background:rgba(5,9,20,.82);box-shadow:inset 0 0 0 1px rgba(80,200,255,.4);clip-path:polygon(14px 0,100% 0,100% calc(100% - 14px),calc(100% - 14px) 100%,0 100%,0 14px);animation:smfade .3s}
.sm-sum h2{margin:0;font:800 22px/1 var(--nl-font);letter-spacing:.08em;text-transform:uppercase;text-align:center}
.sm-sum .sm-sl{text-align:center;color:#cfe3ff;font-size:14px}
.sm-sgrid{display:grid;grid-template-columns:repeat(auto-fill,minmax(116px,1fr));gap:8px}
.sm-si{--rc:#9ca3af;position:relative;display:flex;flex-direction:column;align-items:center;gap:3px;padding:6px;background:linear-gradient(180deg,color-mix(in srgb,var(--rc) 22%,#070b16),#050810);
  box-shadow:inset 0 0 0 1px var(--rc)}
.sm-si img{width:72%;aspect-ratio:5/6;object-fit:cover}
.sm-si b{font:700 13px/1.05 var(--nl-font);text-align:center;max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.sm-si small{font:800 11px/1 var(--nl-font);color:var(--rc);text-transform:uppercase;letter-spacing:.07em}
.sm-si .sm-new{position:absolute;top:4px;left:4px}
.sm-si .sm-sh2{font-size:12px;color:#c4b5fd;min-height:14px}
.sm-si .nl-btn{width:100%;margin-top:2px}
@keyframes smspin{to{transform:rotate(360deg)}}
@keyframes smpulse{from{transform:scale(.92);opacity:.75}to{transform:scale(1.06);opacity:1}}
@keyframes smflash{0%{opacity:.95}100%{opacity:0}}
@keyframes smfade{from{opacity:0}to{opacity:1}}
@keyframes smdrop{from{transform:translateY(-40px) scale(.7);opacity:0}to{transform:none;opacity:1}}
@keyframes smhint{from{filter:brightness(1)}to{filter:brightness(1.5)}}
@keyframes smpop{0%,100%{scale:1}50%{scale:1.12}}
@keyframes smrainbow{to{filter:hue-rotate(360deg)}}
@media (prefers-reduced-motion:reduce){.sm-portal::before,.sm-banner::before{animation:none}}
`;

// ================================================================ 3D portal (own small three.js scene, shown via render.show)
const P3 = {
  built: false, active: false, scene: null, camera: null, ring: null, ring2: null, disc: null, glow: null, pillar: null,
  pts: null, ang: null, rad: null, spd: null, zof: null, N: 0, cur: null, target: null, e: 0, eT: 0, flash: 0, pil: 0, pilT: 0,
  rainbow: false, t: 0, unsub: null, aspect: 0,
};
function can3D() {
  const R = Render.R;
  return typeof document !== 'undefined' && !!R?.renderer && !R.nogl && !R.lost;
}
function canvasTex(size, draw) {
  const c = document.createElement('canvas'); c.width = c.height = size;
  const g = c.getContext?.('2d'); if (!g) return null;
  draw(g, size);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
function add3(params) {
  return new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, ...params });
}
function build3D() {
  if (P3.built) return;
  const low = (Render.R?.preset || Render.R?.quality) === 'low';
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x02040a);
  const camera = new THREE.PerspectiveCamera(55, 16 / 9, 0.1, 120);
  camera.position.set(0, 1.2, 7.2); camera.lookAt(0, 1.2, 0);
  const glowTex = canvasTex(128, (g, s) => {
    const r = g.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2);
    r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(0.25, 'rgba(255,255,255,.55)'); r.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = r; g.fillRect(0, 0, s, s);
  });
  const swirlTex = canvasTex(256, (g, s) => {
    g.translate(s / 2, s / 2);
    for (let arm = 0; arm < 5; arm++) {
      g.beginPath();
      for (let k = 0; k <= 90; k++) { const f = k / 90, a = arm * Math.PI * 2 / 5 + f * 5.2, rr = f * s * 0.48; k ? g.lineTo(Math.cos(a) * rr, Math.sin(a) * rr) : g.moveTo(0, 0); }
      g.strokeStyle = 'rgba(255,255,255,.55)'; g.lineWidth = 9; g.stroke();
    }
    const r = g.createRadialGradient(0, 0, 0, 0, 0, s / 2);
    r.addColorStop(0, 'rgba(255,255,255,.95)'); r.addColorStop(0.3, 'rgba(255,255,255,.25)'); r.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = r; g.fillRect(-s / 2, -s / 2, s, s);
  });
  const pillarTex = canvasTex(64, (g, s) => {
    const r = g.createLinearGradient(0, 0, s, 0);
    r.addColorStop(0, 'rgba(255,255,255,0)'); r.addColorStop(0.5, 'rgba(255,255,255,1)'); r.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = r; g.fillRect(0, 0, s, s);
  });
  const C = new THREE.Color('#38e1ff');
  const ring = new THREE.Mesh(new THREE.TorusGeometry(2.2, 0.075, 10, low ? 64 : 120), add3({ color: C.clone(), opacity: 1 }));
  const ring2 = new THREE.Mesh(new THREE.TorusGeometry(2.55, 0.03, 6, low ? 48 : 96, Math.PI * 1.6), add3({ color: C.clone(), opacity: 0.8 }));
  const disc = new THREE.Mesh(new THREE.CircleGeometry(2.15, 64), add3({ color: C.clone(), map: swirlTex, opacity: 0.85 }));
  const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: C.clone(), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, opacity: 0.5 }));
  const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 1.6, 16, 32, 1, true), add3({ color: C.clone(), map: pillarTex, opacity: 0, side: THREE.DoubleSide }));
  for (const m of [ring, ring2, disc, glow]) m.position.set(0, 1.2, 0);
  glow.position.z = -0.2; glow.scale.setScalar(6);
  pillar.position.set(0, 1.2, -0.4);
  scene.add(glow, disc, ring, ring2, pillar);
  // particle vortex (positions rewritten every frame from 4 typed arrays — no allocations)
  const N = low ? 140 : 360;
  const pos = new Float32Array(N * 3);
  P3.ang = new Float32Array(N); P3.rad = new Float32Array(N); P3.spd = new Float32Array(N); P3.zof = new Float32Array(N);
  for (let i = 0; i < N; i++) { P3.ang[i] = Math.random() * Math.PI * 2; P3.rad[i] = 0.3 + Math.random() * 4.2; P3.spd[i] = 0.4 + Math.random() * 1.2; P3.zof[i] = (Math.random() - 0.5) * 2.4; }
  const pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const pts = new THREE.Points(pg, new THREE.PointsMaterial({ size: 0.09, map: glowTex, color: C.clone(), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }));
  pts.frustumCulled = false; scene.add(pts);
  // static star field
  const SN = low ? 200 : 500, sp = new Float32Array(SN * 3);
  for (let i = 0; i < SN; i++) { const a = Math.random() * Math.PI * 2, r = 12 + Math.random() * 30; sp[i * 3] = Math.cos(a) * r; sp[i * 3 + 1] = (Math.random() - 0.35) * 30; sp[i * 3 + 2] = -10 - Math.random() * 40; }
  const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.BufferAttribute(sp, 3));
  scene.add(new THREE.Points(sg, new THREE.PointsMaterial({ size: 0.12, color: 0x9fd8ff, transparent: true, opacity: 0.7, depthWrite: false, toneMapped: false })));
  Object.assign(P3, { built: true, scene, camera, ring, ring2, disc, glow, pillar, pts, N, cur: C.clone(), target: C.clone() });
}
function start3D() {
  if (!can3D()) return false;
  try {
    build3D();
    P3.e = 0; P3.eT = 0.2; P3.flash = 0; P3.pil = 0; P3.pilT = 0; P3.rainbow = false; P3.t = 0;
    P3.cur.set('#38e1ff'); P3.target.set('#38e1ff');
    Render.show(P3.scene, P3.camera, { bloom: { strength: 1.15, radius: 0.6, threshold: 0.15 }, ao: false });
    P3.unsub?.(); P3.unsub = Render.onFrame(tick3D);
    P3.active = true;
    return true;
  } catch (e) { console.warn('[summon] 3D', e); stop3D(); return false; }
}
function stop3D() {
  if (P3.unsub) { safe(() => P3.unsub()); P3.unsub = null; }
  if (!P3.active) return;
  P3.active = false;
  // hand the canvas back to the shared menu background
  safe(() => { const s = SC.showcase || Shell.showcase; if (s?.show) s.show(true); else if (s?.setMode) s.setMode('hidden'); });
}
/** drive the portal: { energy 0..1, color '#hex', flash 0..1, pillar 0..1, rainbow bool } */
function fx3(o = {}) {
  if (!P3.active) return;
  if (o.energy != null) P3.eT = o.energy;
  if (o.color) P3.target.set(o.color);
  if (o.flash) P3.flash = Math.max(P3.flash, o.flash);
  if (o.pillar != null) P3.pilT = o.pillar;
  if (o.rainbow != null) P3.rainbow = !!o.rainbow;
}
function tick3D(dt) {
  if (!P3.active) return;
  dt = Math.min(0.05, dt || 0.016);
  const t = (P3.t += dt);
  P3.e += (P3.eT - P3.e) * Math.min(1, dt * 2.5);
  P3.pil += (P3.pilT - P3.pil) * Math.min(1, dt * 4);
  P3.flash = Math.max(0, P3.flash - dt * 1.6);
  if (P3.rainbow) P3.target.setHSL((t * 0.25) % 1, 0.9, 0.62);
  P3.cur.lerp(P3.target, Math.min(1, dt * 4));
  const e = P3.e, f = P3.flash, c = P3.cur;
  P3.ring.material.color.copy(c); P3.ring2.material.color.copy(c); P3.disc.material.color.copy(c);
  P3.glow.material.color.copy(c); P3.pts.material.color.copy(c); P3.pillar.material.color.copy(c);
  P3.ring.rotation.z += dt * (0.4 + e * 4.5); P3.ring2.rotation.z -= dt * (0.3 + e * 3.2); P3.disc.rotation.z -= dt * (0.7 + e * 5);
  P3.ring.rotation.x = Math.sin(t * 0.7) * 0.08; P3.ring2.rotation.y = Math.sin(t * 0.5) * 0.25;
  const s = 0.85 + e * 0.25 + f * 0.3 + Math.sin(t * 3) * 0.015;
  P3.ring.scale.setScalar(s); P3.ring2.scale.setScalar(s * 1.02); P3.disc.scale.setScalar(s * (0.9 + Math.sin(t * 5) * 0.03));
  P3.disc.material.opacity = 0.45 + e * 0.45;
  P3.glow.scale.setScalar(4.5 + e * 4.5 + f * 10);
  P3.glow.material.opacity = Math.min(1, 0.3 + e * 0.4 + f * 0.6);
  P3.pillar.material.opacity = P3.pil * (0.55 + 0.25 * Math.sin(t * 9));
  P3.pillar.scale.set(0.4 + P3.pil * 0.8, 1, 0.4 + P3.pil * 0.8);
  const pos = P3.pts.geometry.attributes.position, arr = pos.array, inward = 0.5 + e * 3.2;
  for (let i = 0; i < P3.N; i++) {
    let r = P3.rad[i] - dt * P3.spd[i] * inward;
    if (r < 0.15) r = 2.4 + Math.random() * 2.2;
    P3.rad[i] = r;
    const a = (P3.ang[i] += dt * (0.6 + e * 2.4) * P3.spd[i] / Math.max(0.35, r * 0.5));
    arr[i * 3] = Math.cos(a) * r; arr[i * 3 + 1] = 1.2 + Math.sin(a) * r; arr[i * 3 + 2] = P3.zof[i] * Math.min(1, r / 3);
  }
  pos.needsUpdate = true;
  P3.pts.material.size = 0.07 + e * 0.06;
  const cam = P3.camera;
  cam.position.z = 7.2 - e * 1.1 + f * 0.4;
  cam.position.x = Math.sin(t * 0.4) * 0.25 + (f > 0.2 ? (Math.random() - 0.5) * f * 0.12 : 0);
  cam.lookAt(0, 1.2, 0);
  if (typeof window !== 'undefined') {
    const a = window.innerWidth / Math.max(1, window.innerHeight);
    if (Math.abs(a - P3.aspect) > 1e-3) { P3.aspect = a; cam.aspect = a; cam.updateProjectionMatrix(); }
  }
}

// ================================================================ main screen
function mount(container, params = {}) {
  injectCSS(CSS);
  cleanup();
  const list = banners();
  let b = params.banner && list.some(x => x.id === params.banner) ? params.banner : null;
  if (!b && params.heroId) b = bannerForHero(params.heroId);
  st.banner = b || (list.some(x => x.id === st.banner) ? st.banner : 'standart');
  st.tab = params.tab === 'gecmis' ? 'gecmis' : 'kapi';
  st.cur = params.currency === 'crystals' || params.currency === 'cagri_bileti' ? params.currency : (have('cagri_bileti') >= 1 ? 'cagri_bileti' : 'crystals');
  st.root = h('div', { class: 'sm-root' });
  st.head = h('div', { class: 'sm-head' });
  st.body = h('div', { class: 'sm-body' });
  st.sheetHost = h('div', { class: 'sm-sheets' });
  st.revHost = h('div', { class: 'sm-revhost' });
  st.root.append(st.head, st.body, st.sheetHost, st.revHost);
  container.appendChild(st.root);
  render();
  const re = () => { if (st.pending) return; st.pending = true; setTimeout(() => { st.pending = false; if (st.root) render(); }, 0); };
  st.offs = ['currency', 'inventory', 'heroUnlocked', 'summon'].map(n => safe(() => on(n, re), null)).filter(Boolean);
  safe(() => au()?.music?.('summon'));
  safe(() => au()?.intensity?.(0.35));
}
function cleanup() {
  closeReveal(true);
  closeSheet();
  for (const f of st.offs) safe(() => f());
  st.offs = []; st.busy = false;
}
function unmount() {
  cleanup();
  st.root = st.head = st.body = st.sheetHost = st.revHost = null;
  safe(() => { const a = au(); if (a?.current === 'summon') a.music?.('menu'); a?.intensity?.(0.5); });
}

function render() {
  if (!st.root) return;
  renderHead();
  st.body.replaceChildren(st.tab === 'gecmis' ? historyView() : gateView());
}
function renderHead() {
  const tab = (id, label) => h('button', { class: 'nl-tab' + (st.tab === id ? ' on active' : ''), 'data-tab': id, onclick: () => { if (st.tab === id) return; sfx('ui_click'); st.tab = id; render(); } }, label);
  const chip = (cur) => h('span', { class: 'sm-chip', title: CUR[cur].name, 'data-cur': cur }, h('i', { html: CUR[cur].icon() }), num(have(cur)));
  st.head.replaceChildren(
    h('div', { class: 'nl-tabs' }, tab('kapi', 'Çağrı Kapısı'), tab('gecmis', 'Geçmiş')),
    h('div', { class: 'sm-cur' }, chip('crystals'), chip('cagri_bileti'),
      h('button', { class: 'nl-btn small ghost sm-oddsbtn', onclick: () => { sfx('ui_click'); openOdds(); } }, h('span', { class: 'sm-ci s', html: ICO.odds }), 'Olasılıklar')));
}

function gateView() {
  const list = banners();
  const b = bannerById(st.banner);
  const idx = Math.max(0, list.findIndex(x => x.id === b.id));
  const pick = (id) => { if (id === st.banner) return; sfx('ui_click'); st.banner = id; render(); safe(() => st.body?.querySelector?.('.sm-bt.on')?.scrollIntoView?.({ inline: 'center', block: 'nearest', behavior: 'smooth' })); };
  const strip = h('div', { class: 'sm-strip', role: 'tablist' },
    list.map(x => h('button', { class: 'sm-bt' + (x.id === b.id ? ' on' : ''), 'data-banner': x.id, style: `--bc:${bannerColor(x)}`, title: x.name, onclick: () => pick(x.id) },
      h('i', { html: bannerIcon(x) }), bannerShort(x))));
  const arrows = h('div', { class: 'sm-strip-wrap' },
    h('button', { class: 'nl-btn icon small ghost sm-prev', 'aria-label': 'Önceki kapı', onclick: () => pick(list[(idx - 1 + list.length) % list.length].id) }, '‹'),
    strip,
    h('button', { class: 'nl-btn icon small ghost sm-next', 'aria-label': 'Sonraki kapı', onclick: () => pick(list[(idx + 1) % list.length].id) }, '›'));
  return h('div', { class: 'sm-gate' }, arrows, h('div', { class: 'sm-main' }, bannerPanel(b), h('div', { class: 'sm-side' }, pityBox(), pullBox(b))));
}

function bannerPanel(b) {
  const odds = oddsOf(b.id), pool = odds.reduce((a, o) => a + (o.count | 0), 0);
  const featured = b.id === 'haftalik';
  let sub = pool ? `${num(pool)} kahramanlık havuz` : '';
  if (featured) sub = `Hafta ${String(b.week || safe(() => P.isoWeek?.(), '')).split('-W')[1] || ''} · Yenilenmeye ${weekLeft()}` + (pool ? ` · ${num(pool)} kahraman` : '');
  const desc = b.cls ? `${b.desc || ''} ${CM.CLASS_INFO?.[b.cls]?.desc || ''}`.trim() : (b.desc || '');
  const ids = bannerSamples(b);
  const fh = (id, i) => {
    const d = heroOf(id), r = d?.rarity | 0;
    return h('button', { class: 'sm-fh' + (featured && i === 0 ? ' big' : ''), 'data-hero': id, style: `--rc:${rColor(r)}`, title: 'Kahraman bilgisi', onclick: () => { sfx('ui_click'); go('hero', { id }); } },
      h('img', { src: portraitURL(id), alt: d?.name || id, draggable: 'false' }), h('b', null, d?.name || id), h('small', null, rName(r)));
  };
  return h('div', { class: 'sm-banner', 'data-banner': b.id, style: `--bc:${bannerColor(b)}` },
    featured ? h('span', { class: 'sm-tag' }, `Öne çıkanlar %${Math.round(FEAT_RATE() * 100)} şans`) : null,
    h('div', { class: 'sm-bhead' }, h('i', { html: bannerIcon(b) }), h('div', null, h('h2', null, b.name || bannerShort(b)), sub ? h('div', { class: 'sm-bsub' }, sub) : null)),
    desc ? h('p', { class: 'sm-bdesc' }, desc) : null,
    ids.length ? h('div', { class: 'sm-feat' + (featured ? ' featured' : '') }, ids.map(fh)) : null);
}

function pityBox() {
  const p = pity(), k = Math.min(1, p.count / p.max);
  return h('div', { class: 'sm-box sm-pity' },
    h('h3', null, 'Garanti Sayacı'),
    h('div', { class: 'sm-pt' }, h('span', { class: 'sm-pcount' }, `${p.count}/${p.max}`), h('span', null, `${p.left} çağrı içinde ${rName(PITY_R())}+ garanti`)),
    h('div', { class: 'sm-pbar' }, h('div', { style: `width:${(k * 100).toFixed(1)}%` })),
    h('div', { class: 'sm-small' }, `Sayaç ${rName(PITY_R())} veya ${rName(6)} kahraman gelince sıfırlanır. 10'lu çağrıda en az 1 ${rName(TEN_MIN())}+ kahraman gelir. Toplam çağrı: ${num(p.total)}`));
}

function pullBox(b) {
  const seg = (cur) => h('button', { class: st.cur === cur ? 'on' : '', 'data-cur': cur, onclick: () => { if (st.cur === cur) return; sfx('ui_click'); st.cur = cur; render(); } },
    h('span', { class: 'sm-ci s', html: CUR[cur].icon() }), `${CUR[cur].name} (${num(have(cur))})`);
  const pull = (count) => {
    const n = costN(count, st.cur), why = reasonFor(count, st.cur);
    const btn = h('button', { class: 'nl-btn sm-pull ' + (count === 10 ? 'gold' : 'primary'), 'data-count': String(count), disabled: why ? true : null, title: why || null,
      onclick: () => doSummon(count, st.cur) },
      h('span', { class: 'sm-pl' }, `×${count} Çağrı`),
      h('span', { class: 'sm-pc' }, h('span', { class: 'sm-ci s', html: CUR[st.cur].icon() }), n != null ? num(n) : '—'));
    return h('div', { class: 'sm-pw' }, btn, h('div', { class: 'sm-why' + (why ? '' : ' ok') }, why || (count === 10 ? `En az 1 ${rName(TEN_MIN())}+ garanti` : `${bannerShort(b)} kapısı`)));
  };
  const lacking = !!reasonFor(1, st.cur);
  return h('div', { class: 'sm-box sm-pullbox' },
    h('h3', null, 'Çağır'),
    h('div', { class: 'sm-seg' }, seg('crystals'), seg('cagri_bileti')),
    h('div', { class: 'sm-pulls' }, pull(1), pull(10)),
    h('div', { class: 'sm-small', style: 'margin-top:6px' }, `Yeni kahraman hemen açılır; sahip olduğun kahraman gelirse parça verir. Kristal ve Çağrı Bileti oyun içinde kazanılır: görevler, etkinlikler, başarımlar ve hikâye ödülleri.`),
    lacking ? h('div', { class: 'sm-links' },
      h('button', { class: 'nl-btn small ghost', onclick: () => { sfx('ui_click'); go('missions'); } }, 'Görevler'),
      h('button', { class: 'nl-btn small ghost', onclick: () => { sfx('ui_click'); go('events'); } }, 'Etkinlikler'),
      h('button', { class: 'nl-btn small ghost', onclick: () => { sfx('ui_click'); go('shop'); } }, 'Altın Takası')) : null);
}

function historyView() {
  const hist = safe(() => P.summonHistory?.(), []) || [];
  const p = pity();
  if (!hist.length) return h('div', { class: 'sm-hist' }, h('div', { class: 'sm-empty' }, 'Henüz çağrı yapmadın. Çağrı Kapısı sekmesinden ilk kahramanını çağır!'));
  const names = Object.fromEntries(banners().map(b => [b.id, bannerShort(b)]));
  const by = [0, 0, 0, 0, 0, 0, 0]; let fresh = 0;
  for (const x of hist) { by[x.r | 0] = (by[x.r | 0] || 0) + 1; if (x.n) fresh++; }
  return h('div', { class: 'sm-hist' },
    h('div', { class: 'sm-box' }, h('h3', null, 'Özet'),
      h('div', { class: 'sm-small' }, `Toplam ${num(p.total)} çağrı · son ${hist.length} kayıt gösteriliyor · ${fresh} yeni kahraman`),
      h('div', { class: 'sm-hstats', style: 'margin-top:6px' }, [6, 5, 4, 3, 2, 1].filter(r => by[r]).map(r => h('span', { style: `--rc:${rColor(r)}` }, `${rName(r)}: ${by[r]}`)))),
    hist.map(x => h('button', { class: 'sm-hrow', 'data-hero': x.id, style: `--rc:${rColor(x.r)}`, onclick: () => { sfx('ui_click'); go('hero', { id: x.id }); } },
      h('img', { src: portraitURL(x.id), alt: '', draggable: 'false' }),
      h('div', { class: 'sm-hn' }, h('b', null, heroName(x.id)), h('small', null, `${names[x.b] || 'Standart'} kapısı · ${timeAgo(x.t)}`)),
      x.n ? h('span', { class: 'sm-new' }, 'YENİ!') : null,
      h('span', { class: 'sm-r' }, rName(x.r)))));
}

// ================================================================ sheets
function closeSheet() {
  const s = st.sheet; st.sheet = null;
  if (s) { safe(() => s.el.remove()); safe(() => s.done?.(false)); }
}
function openSheet(title, content, buttons, done) {
  closeSheet();
  if (!st.sheetHost) return;
  const el = h('div', { class: 'sm-sheet', onclick: (e) => { if (e.target === el) { sfx('ui_click'); closeSheet(); } } });
  const box = h('div', { class: 'sm-sbox nl-panel' }, h('h2', null, title), content,
    h('div', { class: 'sm-sfoot' }, buttons.map(b => h('button', { class: 'nl-btn ' + (b.cls || ''), onclick: () => b.onClick() }, b.text))));
  el.appendChild(box);
  st.sheetHost.appendChild(el);
  st.sheet = { el, done };
  sfx('ui_open');
}
function openOdds() {
  const b = bannerById(st.banner), odds = oddsOf(b.id), max = Math.max(...odds.map(o => o.chance || 0), 0.01);
  const dup = E.SUMMON_DUP_SHARDS || [];
  const table = h('table', { class: 'sm-odds' },
    h('thead', null, h('tr', null, h('th', null, 'Nadirlik'), h('th', null, 'Şans'), h('th', null, 'Havuz'), h('th', null, 'Kopya'))),
    h('tbody', null, odds.slice().sort((a, c) => c.rarity - a.rarity).map(o => h('tr', { 'data-r': String(o.rarity) },
      h('td', { style: `color:${o.color || rColor(o.rarity)}` }, h('span', { class: 'sw', style: `background:${o.color || rColor(o.rarity)}` }), o.name || rName(o.rarity)),
      h('td', null, h('span', { class: 'obar', style: `width:${Math.round((o.chance / max) * 60)}px;background:${o.color || rColor(o.rarity)}` }), o.percent),
      h('td', null, `${num(o.count)} kahraman`),
      h('td', null, `+${dup[o.rarity] || 10} parça`)))));
  const notes = h('ul', { class: 'sm-notes' },
    h('li', null, `Garanti: en geç ${PITY_MAX()} çağrıda bir ${rName(PITY_R())} veya ${rName(6)} kahraman gelir (şu an ${pity().count}/${PITY_MAX()}).`),
    h('li', null, `10'lu çağrıda en az 1 ${rName(TEN_MIN())} veya daha iyi kahraman garantilidir.`),
    b.id === 'haftalik' ? h('li', null, `Öne çıkan bir kahramanın nadirliği gelirse, %${Math.round(FEAT_RATE() * 100)} ihtimalle o kahraman gelir: ${bannerSamples(b).map(heroName).join(', ')}.`) : null,
    b.cls ? h('li', null, `Bu kapıdan yalnızca ${CM.CLASS_NAMES?.[b.cls] || b.cls} sınıfı kahramanlar gelir.`) : null,
    h('li', null, 'Sahip olduğun bir kahraman gelirse, tablodaki kadar kahraman parçası kazanırsın.'),
    h('li', null, `Ücret: ${num(costN(1, 'crystals'))} Kristal ya da ${num(costN(1, 'cagri_bileti'))} Çağrı Bileti (10'lu: ${num(costN(10, 'crystals'))} Kristal / ${num(costN(10, 'cagri_bileti'))} Bilet). Yalnızca oyun içi para birimleri kullanılır.`));
  openSheet(`Olasılıklar — ${b.name || bannerShort(b)}`, h('div', { class: 'sm-oddsbody' }, table, notes), [{ text: 'Kapat', cls: 'primary', onClick: () => { sfx('ui_click'); closeSheet(); } }]);
}
function askConfirm(count, cur) {
  return new Promise((resolve) => {
    const b = bannerById(st.banner), n = costN(count, cur);
    let settled = false;
    const done = (v) => { if (settled) return; settled = true; resolve(v); };
    const body = h('div', { class: 'sm-cfm' },
      h('p', { style: 'margin:0 0 8px' }, `${b.name || bannerShort(b)}: ${count === 10 ? '10 kahraman' : '1 kahraman'} çağrılacak.`),
      h('p', { style: 'margin:0' }, 'Harcanacak: ', h('span', { class: 'sm-cost' }, h('span', { class: 'sm-ci', html: CUR[cur].icon() }), `${num(n)} ${CUR[cur].name}`)),
      h('p', { class: 'sm-small', style: 'margin:8px 0 0' }, `Sahip olduğun: ${num(have(cur))} ${CUR[cur].name} · Çağrıdan sonra: ${num(have(cur) - n)}`));
    openSheet('Çağrıyı Onayla', body, [
      { text: 'Vazgeç', cls: 'ghost', onClick: () => { sfx('ui_click'); closeSheet(); } },
      { text: 'Çağır', cls: count === 10 ? 'gold sm-go' : 'primary sm-go', onClick: () => { const s = st.sheet; st.sheet = null; safe(() => s?.el.remove()); done(true); } },
    ], done);
  });
}

// ================================================================ summon flow
async function doSummon(count, cur) {
  if (st.busy || !st.root) return null;
  const why = reasonFor(count, cur);
  if (why) { toast(why); sfx('ui_error'); return null; }
  st.busy = true;
  try {
    const ok = await askConfirm(count, cur);
    if (!ok || !st.root) return null;
    const banner = st.banner;
    const res = safe(() => P.summon?.(count, cur, { banner, rng: st.rng || undefined }), null);
    if (!Array.isArray(res) || !res.length) { toast(safe(() => P.lastError?.(), '') || 'Çağrı yapılamadı'); sfx('ui_error'); render(); return null; }
    sfx('ui_buy');
    render();
    startReveal(res, { count, cur, banner });
    return res;
  } finally { st.busy = false; }
}

function startReveal(results, info) {
  closeReveal(true);
  if (!st.revHost) return;
  const maxR = results.reduce((m, r) => Math.max(m, r.rarity | 0), 1);
  const portal = h('div', { class: 'sm-portal' });
  const flash = h('div', { class: 'sm-rflash' });
  const msg = h('div', { class: 'sm-rmsg' }, 'Kapı açılıyor…');
  const stage = h('div', { class: 'sm-rstage', style: 'position:relative;z-index:2;display:flex;flex-direction:column;align-items:center;gap:12px;width:100%' });
  const foot = h('div', { class: 'sm-rfoot' });
  const skip = h('button', { class: 'nl-btn small ghost sm-skip', onclick: () => { sfx('ui_click'); skipReveal(); } }, 'Atla ⏭');
  const el = h('div', { class: 'sm-rev', role: 'dialog', 'aria-label': 'Çağrı sonucu' }, portal, flash, skip, msg, stage, foot);
  const rv = st.rev = { results, info, maxR, el, portal, flash, msg, stage, foot, skip, cards: [], flipped: 0, phase: 'charge', timers: new Set(), gl: false };
  st.revHost.appendChild(el);
  // audio: summon theme, intensity rises while the portal charges
  safe(() => { const a = au(); if (a?.current !== 'summon') a?.music?.('summon'); a?.intensity?.(0.3, { snap: true }); });
  sfx('charge');
  rv.gl = start3D();
  if (rv.gl) el.classList.add('gl');
  fx3({ energy: 0.2, color: '#38e1ff' });
  const CH = 2100;
  later(() => { portal.classList.add('charge'); safe(() => au()?.intensity?.(1)); fx3({ energy: 1 }); }, 60, rv);
  later(() => { // tease the best rarity in the portal colour
    const c = maxR >= 3 ? rColor(maxR) : '#5aa9ff';
    el.setAttribute('style', `--pc:${c}`);
    fx3({ color: c, rainbow: maxR >= 6 });
    if (maxR >= 5) { msg.textContent = 'Güçlü bir sinyal!'; sfx('magic'); }
  }, CH * 0.45, rv);
  later(() => enterCards(rv), CH, rv);
}

function enterCards(rv) {
  if (st.rev !== rv || rv.phase !== 'charge') return;
  rv.phase = 'cards';
  rv.portal.classList.remove('charge'); rv.portal.classList.add('cards');
  rv.msg.textContent = rv.results.length > 1 ? 'Kartlara dokun ya da bekle' : '';
  flashFx(rv, rColor(rv.maxR), 0.7);
  sfx('whoosh');
  safe(() => au()?.intensity?.(0.8));
  fx3({ energy: 0.65 });
  const grid = h('div', { class: 'sm-cards' + (rv.results.length === 1 ? ' one' : '') });
  rv.cards = rv.results.map((r, i) => {
    const d = heroOf(r.heroId), rar = r.rarity | 0;
    const front = h('div', { class: 'sm-face sm-front' },
      h('img', { src: portraitURL(r.heroId), alt: d?.name || r.heroId, draggable: 'false' }),
      h('div', { class: 'sm-cn' }, d?.name || r.heroId),
      h('div', { class: 'sm-cr' }, rName(rar)),
      r.isNew ? h('span', { class: 'sm-new' }, 'YENİ!') : h('span', { class: 'sm-sh' }, `+${r.shards} parça`),
      r.featured ? h('span', { class: 'sm-ft', title: 'Öne çıkan', html: ICO.star }) : null);
    const card = h('div', { class: `sm-card r${rar}` + (rar >= 4 ? ' hint' : ''), 'data-i': String(i), 'data-hero': r.heroId, style: `--rc:${rColor(rar)};--d:${(i * 0.05).toFixed(2)}s`,
      onclick: () => { if (rv.phase === 'cards') flipCard(rv, i, true); } },
      h('div', { class: 'sm-ci2' }, h('div', { class: 'sm-face sm-back' }, h('i', { html: ICO.portal })), front));
    grid.appendChild(card);
    return { card, r, flipped: false };
  });
  rv.stage.replaceChildren(grid);
  later(() => flipNext(rv), rv.results.length === 1 ? 350 : 700, rv);
}

function flipCard(rv, i, byUser) {
  const c = rv.cards[i];
  if (!c || c.flipped || st.rev !== rv) return;
  c.flipped = true; rv.flipped++;
  c.card.classList.add('flip'); c.card.classList.remove('hint');
  const rar = c.r.rarity | 0;
  if (rar >= PITY_R()) {
    sfx('summon_rare');
    flashFx(rv, rColor(rar), 1);
    fx3({ flash: 1, pillar: 1, color: rColor(rar), rainbow: rar >= 6, energy: 1 });
    rv.msg.textContent = `${rName(rar)}! ${heroName(c.r.heroId)}`;
    later(() => fx3({ pillar: 0 }), 1500, rv);
  } else if (rar >= 4) { sfx('magic'); flashFx(rv, rColor(rar), 0.5); fx3({ flash: 0.5, color: rColor(rar), rainbow: false }); }
  else { sfx(rar >= 3 ? 'crystal' : 'whoosh'); fx3({ flash: 0.2 }); }
  if (c.r.isNew) later(() => sfx('unlock'), 380, rv);
  if (rv.flipped >= rv.cards.length) later(() => showSummary(rv), rv.cards.length === 1 ? 1700 : 1300, rv);
  else if (byUser && rv.next) { clearTimeout(rv.next); rv.timers.delete(rv.next); rv.next = later(() => flipNext(rv), 420, rv); }
}
function flipNext(rv) {
  if (st.rev !== rv || rv.phase !== 'cards') return;
  const i = rv.cards.findIndex(c => !c.flipped);
  if (i < 0) return;
  flipCard(rv, i, false);
  if (rv.flipped < rv.cards.length) rv.next = later(() => flipNext(rv), (rv.cards[i].r.rarity | 0) >= PITY_R() ? 1250 : 380, rv);
}
function flashFx(rv, color, k) {
  const f = rv.flash; if (!f) return;
  f.setAttribute('style', `--fc:${color};opacity:0`);
  f.classList.remove('go');
  safe(() => void f.offsetWidth);
  if (k > 0) f.classList.add('go');
}
function skipReveal() {
  const rv = st.rev; if (!rv) return;
  if (rv.phase === 'summary') { closeReveal(); return; }
  for (const id of rv.timers) clearTimeout(id);
  rv.timers.clear();
  if (rv.phase === 'charge') enterCards(rv);
  for (const id of rv.timers) clearTimeout(id);
  rv.timers.clear();
  if (rv.cards.some(c => !c.flipped && (c.r.rarity | 0) >= PITY_R())) sfx('summon_rare');
  for (const c of rv.cards) if (!c.flipped) { c.flipped = true; rv.flipped++; c.card.classList.add('flip'); c.card.classList.remove('hint'); }
  showSummary(rv);
}

function showSummary(rv) {
  if (st.rev !== rv || rv.phase === 'summary') return;
  for (const id of rv.timers) clearTimeout(id);
  rv.timers.clear();
  rv.phase = 'summary';
  rv.skip.textContent = 'Kapat ✕';
  rv.msg.textContent = '';
  rv.portal.classList.remove('charge'); rv.portal.classList.add('cards');
  safe(() => au()?.intensity?.(0.45));
  fx3({ energy: 0.3, pillar: 0, rainbow: false, color: rColor(rv.maxR) });
  sfx('reward');
  const res = rv.results, fresh = res.filter(r => r.isNew).length, shards = res.reduce((a, r) => a + (r.shards | 0), 0);
  const ids = res.map(r => r.heroId);
  const line = [fresh ? `${fresh} yeni kahraman` : '', shards ? `${num(shards)} kahraman parçası` : '', `en iyi: ${rName(rv.maxR)}`].filter(Boolean).join(' · ');
  const grid = h('div', { class: 'sm-sgrid' }, res.map(r => {
    const d = heroOf(r.heroId), rar = r.rarity | 0;
    return h('div', { class: 'sm-si', 'data-hero': r.heroId, style: `--rc:${rColor(rar)}` },
      r.isNew ? h('span', { class: 'sm-new' }, 'YENİ!') : null,
      h('img', { src: portraitURL(r.heroId), alt: '', draggable: 'false' }),
      h('b', null, d?.name || r.heroId), h('small', null, rName(rar) + (r.featured ? ' · Öne çıkan' : '')),
      h('div', { class: 'sm-sh2' }, r.isNew ? 'Kahraman açıldı' : `+${r.shards} parça`),
      h('button', { class: 'nl-btn small primary sm-open', onclick: () => { sfx('ui_click'); closeReveal(); go('hero', { id: r.heroId, list: ids }); } }, 'Kahramanı Aç'));
  }));
  const again = (count) => {
    const cur = rv.info?.cur || st.cur, why = reasonFor(count, cur), n = costN(count, cur);
    return h('button', { class: 'nl-btn ' + (count === 10 ? 'gold' : 'primary') + ' sm-again', 'data-count': String(count), disabled: why ? true : null, title: why || null,
      onclick: () => { sfx('ui_click'); closeReveal(); st.cur = cur; doSummon(count, cur); } },
      `Tekrar ×${count}`, h('span', { class: 'sm-ci s', html: CUR[cur].icon() }), n != null ? num(n) : '—');
  };
  const sum = h('div', { class: 'sm-sum' }, h('h2', null, 'Çağrı Sonuçları'), h('div', { class: 'sm-sl' }, line), grid);
  rv.stage.replaceChildren(sum);
  rv.foot.replaceChildren(again(1), again(10), h('button', { class: 'nl-btn ghost sm-close', onclick: () => { sfx('ui_click'); closeReveal(); } }, 'Kapat'));
}

function closeReveal(silent) {
  const rv = st.rev; if (!rv) return;
  st.rev = null;
  for (const id of rv.timers) clearTimeout(id);
  rv.timers.clear();
  safe(() => rv.el.remove());
  stop3D();
  if (!silent) { safe(() => au()?.intensity?.(0.35)); render(); }
}

// ================================================================ register
safe(() => Shell.registerScreen?.('summon', { title: 'Çağrı Kapısı', mount: (c, p) => mount(c, p || {}), unmount }));

export { mount as mountSummon, unmount as unmountSummon };
/** test hooks: seeded rng for summons, animation speed multiplier (0 = instant timers), live state */
export const _test = {
  setRng(fn) { st.rng = typeof fn === 'function' ? fn : null; },
  setSpeed(k) { st.speed = Math.max(0, +k || 0); },
  get state() { return st; },
  doSummon, skipReveal, closeReveal,
};
