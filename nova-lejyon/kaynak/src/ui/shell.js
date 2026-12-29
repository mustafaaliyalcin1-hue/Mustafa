// NOVA LEJYON — app shell (agent ui-shell / ui-shell-v2).
// API (CONTRACT.md): registerScreen, go, back, toast, modal, confirm, rewardPopup, startApp  (+ topBar, showcase re-export)
//
// registerScreen(name, { mount(container, params), unmount?(), title?: string|fn(params), bg?: 'home'|'detail'|'hidden'|'none', topBar?: bool })
//   bg: 'home'/'detail' → shared 3D showcase in that mode; undefined/'hidden' → showcase backdrop without heroes;
//       'none' → shell does not touch the renderer (screen shows its own scene).
//   topBar:false hides the top bar for that screen. Screens get a div.nl-screen (pad your content with var(--nl-top)).
// go(name, params, {replace?}) → bool (unknown screen → toast "Yakında") · back() (closes top modal first) · Android/browser back = back()
// modal({title, html|node, buttons:[{text, primary?, gold?, danger?, onClick?(close) → false keeps it open}], closable?, wide?, onClose?}) → close()
// confirm(text, {title?, yes?, no?, danger?}) → Promise<bool> · rewardPopup(rewards, {title?}) → Promise · toast(text, {type?:'ok'|'err'|'gold'})
// During battles (events 'battleStart'/'battleEnd') the menu layer is hidden; modals/toasts stay visible. Android back in battle sends Escape (HUD pause).
//
// v2 (CONTRACT_V2 §12): cinematic home — 3D line-up (team + weekly featured heroes, showcase.setLineup) with a slow camera
// dolly, logo intro on the first home view of a session, grouped navigation NAV_GROUPS (side rail + category panel; bottom tab
// bar in portrait), red-dot badges (missions, achievements via achievements.js claimableCount, new event, unlockable heroes),
// event banner (events.js currentEvent), gold toast on 'achievementDone'. Settings: graphics preset Oto/Düşük/Orta/Yüksek/Ultra
// (R.setPreset when render.js has it), voice on/off + subtitles (voice.js), camera shake, touch-button size/opacity, volumes.
// Extra exports: NAV_GROUPS, entryLock(id), entryScreen(entry), navBadges(), featuredIds(n, exclude), applyPreset(q),
//   resolvePreset(q), openSettings(), loadPeers(), peers, isoWeekKey(), ICONS, isUnlocked(req).
// Settings saved in getS().settings: sfx, music, quality ('auto'|'low'|'medium'|'high'|'ultra'), shake, voice (bool),
//   subtitles (bool), voiceVol, ctlSize ('s'|'m'|'l'), ctlAlpha (1|0.75|0.5). getS().flags.seenEvent = id of the last opened event.
import { injectCSS, h } from './dom.js';
import { THEME_CSS } from './theme.js';
import { showcase } from './showcase.js';
import { on, emit } from '../core/events.js';
import { getS, save, saveSoon, reset } from '../core/save.js';
import { fmt, dayKey, seeded, hashStr } from '../core/util.js';
import * as RN from '../core/render.js';
import * as AU from '../audio/audio.js';
import * as VO from '../audio/voice.js';
import * as PG from '../meta/progression.js';
import * as P from './portraits.js';
import * as HD from '../data/heroes.js';

const R = RN.R;
export { showcase };

// ------------------------------------------------------------------ helpers
// `var` on purpose: other modules may call registerScreen() while this module is still evaluating (import cycles).
var SCREENS;
function screens() { return SCREENS || (SCREENS = new Map()); } // hoisted: safe inside import cycles
const audio = () => AU.audio || null;
const sfx = (name, o) => { try { audio()?.play?.(name, o); } catch {} };
const hasDOM = () => typeof document !== 'undefined';
const heroDef = (id) => HD.HERO?.[id] || HD.heroDef?.(id) || null;
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
/** portrait()/itemIcon() may return SVG markup or a data URL → HTML string */
function art(s, cls = '') {
  if (!s) return '';
  s = String(s);
  if (s.trim().startsWith('<')) return `<span class="nl-art ${cls}">${s}</span>`;
  return `<img class="nl-art ${cls}" src="${esc(s)}" alt="" draggable="false">`;
}
function safe(fn, fb) { try { const v = fn(); return v === undefined ? fb : v; } catch (e) { return fb; } }

const ui = { root: null, app: null, stage: null, top: null, modals: null, toasts: null, splash: null };
const nav = { cur: null, stack: [], inBattle: false };
const modalStack = [];
let started = false, splashDone = false, loginShownDay = '';

// ------------------------------------------------------------------ icons (24×24, stroke = currentColor)
const sv = (d, extra = '') => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" ${extra}>${d}</svg>`;
export const ICONS = {
  back: sv('<path d="M15 4l-8 8 8 8"/>'),
  home: sv('<path d="M3 11l9-7 9 7"/><path d="M5 10v10h5v-6h4v6h5V10"/>'),
  gear: sv('<circle cx="12" cy="12" r="3.2"/><path d="M12 2.5v3M12 18.5v3M2.5 12h3M18.5 12h3M5.3 5.3l2.1 2.1M16.6 16.6l2.1 2.1M5.3 18.7l2.1-2.1M16.6 7.4l2.1-2.1"/>'),
  plus: sv('<path d="M12 5v14M5 12h14"/>', 'stroke-width="3"'),
  lock: sv('<rect x="5" y="10.5" width="14" height="10" rx="1.5"/><path d="M8 10.5V7.5a4 4 0 018 0v3"/><circle cx="12" cy="15.5" r="1.3" fill="currentColor"/>'),
  close: sv('<path d="M6 6l12 12M18 6L6 18"/>', 'stroke-width="2.4"'),
  story: sv('<path d="M3 5.5c3-1.5 6-1.5 9 .5 3-2 6-2 9-.5V19c-3-1.5-6-1.5-9 .5-3-2-6-2-9-.5z"/><path d="M12 6v13.5"/><path d="M6 9h3M6 12h3M15 9h3M15 12h3"/>'),
  worldboss: sv('<path d="M5 3l3 4h8l3-4v7a7 7 0 01-14 0z"/><circle cx="9.3" cy="11" r="1.5" fill="currentColor"/><circle cx="14.7" cy="11" r="1.5" fill="currentColor"/><path d="M9 16l1.5-1 1.5 1 1.5-1 1.5 1"/><path d="M8 19v2M12 19.5v2M16 19v2"/>'),
  tower: sv('<path d="M7 21V9l-2-2V3h3v2h2V3h4v2h2V3h3v4l-2 2v12z"/><path d="M10 21v-4a2 2 0 014 0v4"/><path d="M10 11h4"/>'),
  arena: sv('<path d="M4 3l10 10M3 4l1-1M14 13l-2 2-2-2M20 3L10 13M21 4l-1-1M10 13l2 2 2-2"/><path d="M6.5 15.5L3 19l2 2 3.5-3.5M17.5 15.5L21 19l-2 2-3.5-3.5"/>'),
  multiverse: sv('<circle cx="12" cy="12" r="2.4" fill="currentColor"/><ellipse cx="12" cy="12" rx="9.5" ry="4"/><ellipse cx="12" cy="12" rx="9.5" ry="4" transform="rotate(60 12 12)"/><ellipse cx="12" cy="12" rx="9.5" ry="4" transform="rotate(-60 12 12)"/>'),
  daily: sv('<rect x="3.5" y="5" width="17" height="15.5" rx="1.5"/><path d="M3.5 9.5h17M8 3v4M16 3v4"/><path d="M8.5 14.5l2.3 2.3 4.7-4.6"/>'),
  collection: sv('<path d="M12 3c-4 0-6.5 2.6-6.5 6.6V13l2 2h9l2-2V9.6C18.5 5.6 16 3 12 3z"/><path d="M8.5 10.5h7l-1 2.5h-5z" fill="currentColor"/><path d="M7.5 15l1 6h7l1-6"/>'),
  costumes: sv('<path d="M8 3l4 2 4-2 5 4-3 4-2-1.5V21H8V9.5L6 11 3 7z"/><path d="M10 12h4"/>'),
  lab: sv('<path d="M9 3h6M10 3v6L4.5 18.5A1.7 1.7 0 006 21h12a1.7 1.7 0 001.5-2.5L14 9V3"/><path d="M7 15h10"/><circle cx="10.5" cy="17.5" r=".8" fill="currentColor"/><circle cx="13.5" cy="16.8" r=".6" fill="currentColor"/>'),
  inventory: sv('<path d="M4 8l8-4 8 4v9l-8 4-8-4z"/><path d="M4 8l8 4 8-4M12 12v9"/><path d="M8 6l8 4"/>'),
  missions: sv('<rect x="4.5" y="3.5" width="15" height="17.5" rx="1.5"/><path d="M9 3.5h6v2.5H9z"/><path d="M8 11l1.5 1.5L12 10M8 16l1.5 1.5L12 15M14 11.5h2.5M14 16.5h2.5"/>'),
  shop: sv('<path d="M5 8h14l-1.2 12.5H6.2z"/><path d="M9 8V6.5a3 3 0 016 0V8"/><path d="M9.5 13.5l2.5 2.5 2.5-2.5-2.5-2.5z" fill="currentColor"/>'),
  team: sv('<circle cx="12" cy="7.5" r="3"/><circle cx="5.5" cy="9.5" r="2.3"/><circle cx="18.5" cy="9.5" r="2.3"/><path d="M6.5 20v-2.5a5.5 5.5 0 0111 0V20M1.8 18v-1.4A3.8 3.8 0 015 12.9M22.2 18v-1.4A3.8 3.8 0 0019 12.9"/>'),
  play: sv('<path d="M7 4.5v15l12-7.5z" fill="currentColor"/>'),
  eye: sv('<path d="M2 12s3.6-6.5 10-6.5S22 12 22 12s-3.6 6.5-10 6.5S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>'),
  power: sv('<path d="M13 2L4 14h6.5L10 22l9-12h-6.5z" fill="currentColor" stroke="none"/>'),
  check: sv('<path d="M5 12.5l4.5 4.5L19 7.5"/>', 'stroke-width="3"'),
  fullscreen: sv('<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>'),
};
const CUR = {
  gold: '<svg viewBox="0 0 24 24"><defs><radialGradient id="nlg" cx="35%" cy="30%"><stop offset="0" stop-color="#fff6c8"/><stop offset=".5" stop-color="#ffc94a"/><stop offset="1" stop-color="#a86200"/></radialGradient></defs><circle cx="12" cy="12" r="10" fill="url(#nlg)" stroke="#6b3d00" stroke-width="1"/><path d="M12 6.5l1.6 3.4 3.7.4-2.8 2.5.8 3.7L12 14.6l-3.3 1.9.8-3.7-2.8-2.5 3.7-.4z" fill="#fff2b0" opacity=".9"/></svg>',
  crystals: '<svg viewBox="0 0 24 24"><defs><linearGradient id="nlc" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#e6fbff"/><stop offset=".45" stop-color="#38e1ff"/><stop offset="1" stop-color="#7c3aed"/></linearGradient></defs><path d="M12 1.5l7.5 7-7.5 14-7.5-14z" fill="url(#nlc)" stroke="#0e3a5c" stroke-width=".8"/><path d="M4.5 8.5h15M12 1.5L9 8.5l3 14 3-14z" stroke="#fff" stroke-opacity=".55" stroke-width=".8" fill="none"/></svg>',
  energy: '<svg viewBox="0 0 24 24"><defs><linearGradient id="nle" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#eafff5"/><stop offset="1" stop-color="#18b76a"/></linearGradient></defs><path d="M14 1.5L4.5 13.5h6L9.5 22.5 19.5 10h-6z" fill="url(#nle)" stroke="#0b4a2c" stroke-width=".8"/></svg>',
  xp: '<svg viewBox="0 0 24 24"><path d="M12 2l2.9 6.2 6.8.8-5 4.6 1.3 6.7L12 17l-6 3.3 1.3-6.7-5-4.6 6.8-.8z" fill="#a78bfa" stroke="#3b1d86" stroke-width=".8"/></svg>',
};

Object.assign(ICONS, {
  explore: sv('<circle cx="12" cy="12" r="9"/><path d="M15.8 8.2l-2.2 5.4-5.4 2.2 2.2-5.4z" fill="currentColor" fill-opacity=".35"/><path d="M12 3v2M12 19v2M3 12h2M19 12h2"/>'),
  events: sv('<path d="M5 21V4"/><path d="M5 4.5h11l-2 3.5 2 3.5H5"/><path d="M15.5 15l1.2 2.4 2.6.4-1.9 1.8.5 2.6-2.4-1.3-2.3 1.3.4-2.6-1.9-1.8 2.6-.4z" fill="currentColor"/>'),
  summon: sv('<ellipse cx="12" cy="17.5" rx="8" ry="3"/><path d="M6 16.5c0-6 2.7-12 6-13.5 3.3 1.5 6 7.5 6 13.5"/><path d="M12 7.5v6M9.5 10.5h5"/><circle cx="12" cy="17.5" r="1.2" fill="currentColor"/>'),
  achievements: sv('<path d="M7 4h10v5a5 5 0 01-10 0z"/><path d="M7 6H4a3 3 0 003 4M17 6h3a3 3 0 01-3 4"/><path d="M12 14v3.5M8.5 21h7l-1-3.5h-5z"/>'),
  more: sv('<rect x="4" y="4" width="6.5" height="6.5" rx="1"/><rect x="13.5" y="4" width="6.5" height="6.5" rx="1"/><rect x="4" y="13.5" width="6.5" height="6.5" rx="1"/><circle cx="16.75" cy="16.75" r="3.25"/>'),
  savas: sv('<path d="M4 3l10 10M3 4l1-1M14 13l-2 2-2-2M20 3L10 13M21 4l-1-1M10 13l2 2 2-2"/><path d="M6.5 15.5L3 19l2 2 3.5-3.5M17.5 15.5L21 19l-2 2-3.5-3.5"/>'),
  growth: sv('<path d="M4 20h16"/><path d="M6 16l4-4 3 3 5-6"/><path d="M14.5 9H18v3.5"/>'),
  voice: sv('<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 11a6.5 6.5 0 0013 0M12 17.5V21M8.5 21h7"/>'),
});

// ------------------------------------------------------------------ CSS (shell-specific)
const SHELL_CSS = `
.nl-app{position:absolute;inset:0;overflow:hidden;pointer-events:none}
.nl-app.battle{display:none}
.nl-stage{position:absolute;inset:0;pointer-events:none}
.nl-screen{position:absolute;inset:0;overflow:hidden;pointer-events:auto;padding-top:var(--nl-top)}
.nl-screen.in{animation:nlIn .26s cubic-bezier(.2,.8,.3,1) both}.nl-screen.in-back{animation:nlInB .26s cubic-bezier(.2,.8,.3,1) both}
.nl-screen.out{animation:nlOut .22s ease forwards;pointer-events:none}.nl-screen.out-back{animation:nlOutB .22s ease forwards;pointer-events:none}
.nl-screen.fade{animation:nlFade .3s ease both}
@keyframes nlIn{from{opacity:0;transform:translateX(40px)}}@keyframes nlInB{from{opacity:0;transform:translateX(-40px)}}
@keyframes nlOut{to{opacity:0;transform:translateX(-30px)}}@keyframes nlOutB{to{opacity:0;transform:translateX(30px)}}
.nl-screen-err{display:flex;align-items:center;justify-content:center;height:100%;color:var(--nl-red);font:700 18px var(--nl-font)}
.nl-art{display:inline-block;width:100%;height:100%;object-fit:cover}.nl-art svg{width:100%;height:100%;display:block}

/* top bar */
.nl-topbar{position:absolute;left:0;right:0;top:0;z-index:20;height:var(--nl-top);padding:var(--nl-st) calc(8px + var(--nl-sr)) 0 calc(8px + var(--nl-sl));
  display:flex;align-items:center;gap:7px;pointer-events:auto;
  background:linear-gradient(180deg,rgba(3,7,16,.95),rgba(4,10,22,.78) 62%,rgba(4,10,22,.0));
  transition:transform .25s,opacity .25s}
.nl-topbar::after{content:'';position:absolute;left:0;right:0;bottom:7px;height:1px;pointer-events:none;
  background:linear-gradient(90deg,transparent,rgba(56,225,255,.5) 12%,rgba(56,225,255,.12) 45%,rgba(255,201,74,.18) 75%,transparent)}
.nl-topbar.hidden{transform:translateY(-100%);opacity:0;pointer-events:none}
.nl-topbar .tb-nav{display:flex;gap:5px;flex:none}
.nl-topbar .tb-title{flex:1;min-width:0;overflow:hidden;white-space:nowrap;text-overflow:ellipsis;font:800 20px/1 var(--nl-font);letter-spacing:.12em;text-transform:uppercase;
  color:#f6fcff;text-shadow:0 0 1px rgba(255,255,255,.5),0 0 14px rgba(56,225,255,.6),0 2px 2px rgba(0,0,0,.6);padding-left:6px}
.nl-topbar .tb-title small{display:block;font:600 11px/1.2 var(--nl-body);letter-spacing:.14em;color:var(--nl-cyan)}
.nl-topbar .tb-logo{font:900 20px/1 var(--nl-font);letter-spacing:.16em;background:linear-gradient(180deg,#fff 10%,#9cf0ff 52%,#ffd36b 92%);-webkit-background-clip:text;background-clip:text;color:transparent;
  filter:drop-shadow(0 0 8px rgba(56,225,255,.55)) drop-shadow(0 1px 1px rgba(0,0,0,.7))}
.nl-topbar .tb-chips{display:flex;gap:7px;flex:none;align-items:center}
.tb-chip{position:relative;display:flex;align-items:center;gap:5px;height:36px;padding:0 3px 0 5px;min-width:96px;
  background:linear-gradient(180deg,rgba(255,255,255,.08),rgba(255,255,255,0) 55%),linear-gradient(180deg,rgba(16,30,58,.95),rgba(5,11,24,.95));
  box-shadow:inset 0 0 0 1px rgba(80,200,255,.38),inset 0 1px 0 rgba(255,255,255,.14);
  clip-path:polygon(9px 0,100% 0,100% calc(100% - 9px),calc(100% - 9px) 100%,0 100%,0 9px)}
.tb-chip.gold{box-shadow:inset 0 0 0 1px rgba(255,201,74,.42),inset 0 1px 0 rgba(255,255,255,.14)}
.tb-chip.energy{box-shadow:inset 0 0 0 1px rgba(62,224,143,.4),inset 0 1px 0 rgba(255,255,255,.14)}
.tb-chip .ic{width:22px;height:22px;flex:none;filter:drop-shadow(0 0 5px rgba(56,225,255,.45))}.tb-chip .ic svg{width:100%;height:100%}
.tb-chip.gold .ic{filter:drop-shadow(0 0 5px rgba(255,201,74,.55))}.tb-chip.energy .ic{filter:drop-shadow(0 0 5px rgba(62,224,143,.5))}
.tb-chip .val{flex:1;display:flex;flex-direction:column;justify-content:center;font:700 15px/1 var(--nl-font);letter-spacing:.04em;text-align:right;padding-right:3px;
  text-shadow:0 1px 2px rgba(0,0,0,.7);font-variant-numeric:tabular-nums;transition:color .3s}
.tb-chip .val small{font:600 9.5px/1.1 var(--nl-body);color:var(--nl-green);letter-spacing:.04em}
.tb-chip.bump .val{color:var(--nl-gold);animation:nlBump .45s ease}
@keyframes nlBump{40%{transform:scale(1.18)}}
.tb-chip .add{position:relative;width:28px;height:28px;flex:none;border:0;padding:5px;cursor:pointer;color:#03131c;
  background:linear-gradient(180deg,rgba(255,255,255,.45),rgba(255,255,255,0) 50%),linear-gradient(180deg,#5cf0ff,#0b9fd6);
  box-shadow:inset 0 1px 0 rgba(255,255,255,.7),inset 0 -2px 0 rgba(0,60,100,.3);
  clip-path:polygon(6px 0,100% 0,100% calc(100% - 6px),calc(100% - 6px) 100%,0 100%,0 6px);transition:filter .15s,transform .12s var(--nl-ease);-webkit-tap-highlight-color:transparent}
.tb-chip .add:hover{filter:brightness(1.15)}.tb-chip .add:active{transform:scale(.9)}
.tb-chip.gold .add{background:linear-gradient(180deg,rgba(255,255,255,.45),rgba(255,255,255,0) 50%),linear-gradient(180deg,#ffe597,#e59a12);color:#221300}
.tb-chip.energy .add{background:linear-gradient(180deg,rgba(255,255,255,.45),rgba(255,255,255,0) 50%),linear-gradient(180deg,#8ff5c0,#16a35a);color:#03170c}
.tb-chip .add svg{width:100%;height:100%}
@media (pointer:coarse){.tb-chip{height:40px}.tb-chip .add{width:32px;height:32px}}
@media (max-width:620px){.nl-topbar .tb-title{font-size:16px;letter-spacing:.1em}.tb-chip{min-width:0}.tb-chip .val{font-size:13px}.tb-chip .ic{width:18px;height:18px}.nl-topbar .tb-logo{font-size:15px;letter-spacing:.12em}}
@media (max-width:460px){.nl-topbar{gap:5px}.nl-topbar .tb-title{display:none}.nl-topbar .tb-home{display:none}.tb-chip.energy .val>span{display:none}.nl-set-tabs .nl-tab{font-size:12px;letter-spacing:.01em;padding:8px 5px}.nl-topbar .tb-chips{flex:1;justify-content:flex-end;gap:4px}.tb-chip{gap:3px;padding-left:4px}.tb-chip .add{width:26px;height:26px;padding:4px}.tb-chip .val{padding-right:2px}}
@media (max-width:460px) and (pointer:coarse){.tb-chip{height:38px}.tb-chip .add{width:28px;height:30px}}
@media (max-width:380px){.tb-chip.gold .add,.tb-chip.crystals .add{display:none}.tb-chip{padding-right:7px}.tb-chip .ic{width:16px;height:16px}.tb-chip .val{font-size:12px}}

/* toasts */
.nl-toasts{position:absolute;left:50%;top:calc(var(--nl-top) + 6px);transform:translateX(-50%);z-index:80;display:flex;flex-direction:column;align-items:center;gap:6px;pointer-events:none;width:min(92vw,460px)}
.nl-toast{padding:11px 22px;font:700 15px/1.25 var(--nl-font);letter-spacing:.06em;text-align:center;color:#fff;text-shadow:0 1px 2px rgba(0,0,0,.6);
  background:linear-gradient(180deg,rgba(255,255,255,.08),rgba(255,255,255,0) 50%),linear-gradient(90deg,rgba(6,20,40,.96),rgba(14,46,80,.96),rgba(6,20,40,.96));
  box-shadow:inset 0 0 0 1px rgba(56,225,255,.65),inset 0 0 18px rgba(56,225,255,.14);clip-path:polygon(10px 0,calc(100% - 10px) 0,100% 50%,calc(100% - 10px) 100%,10px 100%,0 50%);
  animation:nlToastIn .25s cubic-bezier(.2,1.4,.4,1) both}
.nl-toast.err{box-shadow:inset 0 0 0 1px rgba(255,77,94,.85),inset 0 0 18px rgba(255,77,94,.16);color:#ffd5da}.nl-toast.gold{box-shadow:inset 0 0 0 1px rgba(255,201,74,.9),inset 0 0 18px rgba(255,201,74,.18);color:#ffe7a6}
.nl-toast.out{animation:nlToastOut .3s ease forwards}
@keyframes nlToastIn{from{opacity:0;transform:translateY(-12px) scale(.9)}}@keyframes nlToastOut{to{opacity:0;transform:translateY(-10px)}}
.nl-modals{position:absolute;inset:0;z-index:60;pointer-events:none}
.nl-modal .x{flex:none}

/* rewards */
.nl-rewards{display:flex;flex-wrap:wrap;gap:10px;justify-content:center;padding:6px 0 4px}
.nl-rw{width:84px;display:flex;flex-direction:column;align-items:center;gap:4px;animation:nlRw .45s cubic-bezier(.2,1.5,.4,1) both}
.nl-rw .box{position:relative;width:72px;height:72px;display:flex;align-items:center;justify-content:center;overflow:hidden;
  background:linear-gradient(180deg,rgba(255,255,255,.12),rgba(255,255,255,0) 40%),radial-gradient(circle at 50% 35%,rgba(56,225,255,.3),rgba(8,14,30,.95) 70%);box-shadow:inset 0 0 0 1px rgba(80,200,255,.6),inset 0 1px 0 rgba(255,255,255,.3),inset 0 0 16px rgba(56,225,255,.16);
  clip-path:polygon(9px 0,100% 0,100% calc(100% - 9px),calc(100% - 9px) 100%,0 100%,0 9px)}
.nl-rw.shard .box{background:radial-gradient(circle at 50% 35%,rgba(167,139,250,.4),rgba(8,14,30,.95) 70%);box-shadow:inset 0 0 0 1px rgba(192,132,252,.8),0 0 16px rgba(167,139,250,.35)}
.nl-rw .box>svg,.nl-rw .box>.ic{width:44px;height:44px}.nl-rw .box>.nl-art{width:100%;height:100%}
.nl-rw .amt{position:absolute;right:4px;bottom:2px;font:800 15px/1 var(--nl-font);color:#fff;text-shadow:0 0 4px #000,0 1px 2px #000}
.nl-rw .shardtag{position:absolute;left:3px;top:3px;width:16px;height:16px;background:linear-gradient(135deg,#e9d5ff,#a855f7);clip-path:polygon(50% 0,100% 50%,50% 100%,0 50%)}
.nl-rw .box>svg,.nl-rw .box>.ic{filter:drop-shadow(0 0 8px rgba(56,225,255,.4))}
.nl-rw .nm{font:600 11.5px/1.15 var(--nl-body);text-align:center;color:#a9bcd6;max-width:84px;letter-spacing:.02em}
@keyframes nlRw{from{opacity:0;transform:scale(.3) rotate(-12deg)}}
.nl-reward-burst{position:relative}
.nl-reward-burst::before{content:'';position:absolute;left:50%;top:50%;width:420px;height:420px;margin:-210px 0 0 -210px;z-index:-1;pointer-events:none;
  background:repeating-conic-gradient(rgba(255,201,74,.09) 0 10deg,transparent 10deg 20deg);border-radius:50%;animation:nlSpin 14s linear infinite;
  -webkit-mask:radial-gradient(circle,#000 30%,transparent 70%);mask:radial-gradient(circle,#000 30%,transparent 70%)}
@keyframes nlSpin{to{transform:rotate(360deg)}}

/* login calendar */
.nl-login{display:grid;grid-template-columns:repeat(7,1fr);gap:6px}
.nl-login .d{position:relative;display:flex;flex-direction:column;align-items:center;gap:4px;padding:7px 2px;background:linear-gradient(180deg,rgba(255,255,255,.07),rgba(255,255,255,0) 45%),rgba(10,20,40,.92);
  box-shadow:inset 0 0 0 1px rgba(80,200,255,.28),inset 0 1px 0 rgba(255,255,255,.1);clip-path:polygon(6px 0,100% 0,100% calc(100% - 6px),calc(100% - 6px) 100%,0 100%,0 6px)}
.nl-login .d b{font:700 11px/1 var(--nl-font);letter-spacing:.06em;color:var(--nl-dim)}
.nl-login .d .ic{width:30px;height:30px;display:flex}.nl-login .d .ic>*{width:100%;height:100%}
.nl-login .d span{font:700 12px/1 var(--nl-font)}
.nl-login .d.past{opacity:.5}.nl-login .d.past::after{content:'✓';position:absolute;inset:0;display:flex;align-items:center;justify-content:center;font-size:30px;color:var(--nl-green);text-shadow:0 0 8px #000}
.nl-login .d.today{box-shadow:inset 0 0 0 2px var(--nl-gold),inset 0 0 18px rgba(255,201,74,.35);background:linear-gradient(180deg,rgba(255,230,150,.2),rgba(255,255,255,0) 50%),rgba(60,40,5,.92);animation:nlToday 1.8s ease-in-out infinite}
@keyframes nlToday{50%{box-shadow:inset 0 0 0 2px #ffe08a,inset 0 0 26px rgba(255,201,74,.55)}}
.nl-login .d.today b{color:var(--nl-gold)}
@media (max-width:420px){.nl-login{grid-template-columns:repeat(4,1fr)}}

/* settings */
.nl-set{display:flex;flex-direction:column;gap:12px}
.nl-set .row{display:flex;align-items:center;gap:12px;min-height:46px;padding:2px 0}
.nl-set .row>label:first-child,.nl-set .row>.lb{flex:0 0 112px;font:700 14px/1.1 var(--nl-font);letter-spacing:.08em;text-transform:uppercase;color:#9fb4d2}
.nl-set .row .v{flex:0 0 38px;text-align:right;font:700 14px var(--nl-font)}
.nl-set .nl-input{flex:1;min-width:0}
.nl-set hr{width:100%;border:0;height:1px;background:linear-gradient(90deg,transparent,rgba(80,200,255,.35),transparent);margin:2px 0}
.nl-set .ver{text-align:center;font-size:12px;color:var(--nl-dim)}

/* splash */
.nl-splash{position:absolute;inset:0;z-index:100;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:22px;cursor:pointer;pointer-events:auto;
  background:radial-gradient(ellipse at 50% 42%,#0f2a4d 0%,#071225 45%,#02040a 100%);overflow:hidden;transition:opacity .6s ease}
.nl-splash.out{opacity:0;pointer-events:none}
.nl-splash .rays{position:absolute;left:50%;top:42%;width:150vmax;height:150vmax;margin:-75vmax 0 0 -75vmax;
  background:repeating-conic-gradient(rgba(56,225,255,.06) 0 6deg,transparent 6deg 18deg);animation:nlSpin 40s linear infinite;
  -webkit-mask:radial-gradient(circle,#000 10%,transparent 55%);mask:radial-gradient(circle,#000 10%,transparent 55%)}
.nl-splash .ringa,.nl-splash .ringb{position:absolute;left:50%;top:42%;border-radius:50%;pointer-events:none}
.nl-splash .ringa{width:min(80vw,520px);height:min(80vw,520px);transform:translate(-50%,-50%);border:2px dashed rgba(255,201,74,.35);animation:nlSpinC 24s linear infinite}
.nl-splash .ringb{width:min(64vw,420px);height:min(64vw,420px);transform:translate(-50%,-50%);border:1px solid rgba(56,225,255,.4);box-shadow:0 0 40px rgba(56,225,255,.25),inset 0 0 40px rgba(56,225,255,.15);animation:nlSpinC 18s linear infinite reverse}
@keyframes nlSpinC{to{transform:translate(-50%,-50%) rotate(360deg)}}
.nl-splash .logo{position:relative;z-index:1;width:min(84vw,560px);animation:nlLogo 1.1s cubic-bezier(.2,1.3,.4,1) both;filter:drop-shadow(0 0 24px rgba(56,225,255,.45))}
.nl-splash .logo svg,.nl-splash .logo img{width:100%;height:auto;display:block}
@keyframes nlLogo{from{opacity:0;transform:scale(.6);filter:blur(10px)}}
.nl-logo-txt{text-align:center;line-height:.9}
.nl-logo-txt .a{display:block;font:900 clamp(44px,12vw,104px)/.9 var(--nl-font);letter-spacing:.12em;background:linear-gradient(180deg,#ffffff 0%,#9df0ff 45%,#18a8e0 55%,#e9fbff 100%);
  -webkit-background-clip:text;background-clip:text;color:transparent;transform:skewX(-8deg)}
.nl-logo-txt .b{display:inline-block;margin-top:8px;padding:4px 18px;font:800 clamp(14px,3.6vw,26px)/1 var(--nl-font);letter-spacing:.5em;color:#1d1100;
  background:linear-gradient(180deg,#ffe08a,#e59a12);clip-path:polygon(10px 0,100% 0,calc(100% - 10px) 100%,0 100%)}
.nl-splash .load{position:relative;z-index:1;width:min(70vw,360px);display:flex;flex-direction:column;gap:8px;align-items:center}
.nl-splash .load .nl-bar{width:100%}
.nl-splash .load .tip{font:600 12px var(--nl-body);color:var(--nl-dim);letter-spacing:.08em;min-height:16px;text-align:center}
.nl-splash .tap{position:relative;z-index:1;padding:12px 26px;font:800 clamp(18px,4.5vw,26px)/1 var(--nl-font);letter-spacing:.35em;color:#fff;text-shadow:0 0 16px var(--nl-cyan),0 0 32px rgba(56,225,255,.5);
  background:linear-gradient(90deg,transparent,rgba(56,225,255,.14),transparent);animation:nlTap 1.4s ease-in-out infinite;opacity:0}
.nl-splash.ready .tap{opacity:1}.nl-splash.ready .load{display:none}
@keyframes nlTap{50%{opacity:.35;transform:scale(.97)}}
.nl-splash .foot{position:absolute;bottom:calc(12px + var(--nl-sb));font-size:11px;color:#5d6e8a;letter-spacing:.12em;text-transform:uppercase}
.nl-splash::after{content:'';position:absolute;inset:0;pointer-events:none;background:radial-gradient(ellipse at 50% 45%,transparent 45%,rgba(0,0,0,.55) 100%),repeating-linear-gradient(0deg,rgba(255,255,255,.018) 0 1px,transparent 1px 3px)}

.nl-set-tabs{margin:-2px 0 12px}
.nl-set-tabs .nl-tab{flex:1 1 auto;min-width:0;padding:8px 6px;font-size:13px;letter-spacing:.05em;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.nl-set .sec{display:flex;flex-direction:column;gap:10px}
.nl-set .hint{font:600 12px/1.35 var(--nl-body);color:var(--nl-dim);margin:-4px 0 0}
.nl-set .row{flex-wrap:wrap;row-gap:6px}
.nl-set .nl-seg{display:flex;flex:1 1 260px;flex-wrap:wrap}
.nl-set .nl-seg>button{flex:1 1 auto;padding:6px 8px;letter-spacing:.05em}
.nl-set .row>.nl-range{flex:1 1 140px;min-width:0}
.nl-set .keys{display:grid;grid-template-columns:auto 1fr;gap:4px 12px;font:600 13px/1.3 var(--nl-body);color:var(--nl-dim)}
.nl-set .keys b{font:700 12px/1.6 var(--nl-font);color:var(--nl-text);letter-spacing:.05em;padding:0 6px;background:rgba(56,225,255,.12);box-shadow:inset 0 0 0 1px rgba(56,225,255,.35);justify-self:start}
@media (max-width:460px){.nl-set .row>label:first-child,.nl-set .row>.lb{flex-basis:92px;font-size:12.5px}}

/* touch-control layout options (read by the battle HUD's .nlc-cluster / .nlc-btn) */
html.nl-ctl-s .nlc-cluster{--u:clamp(48px,7.4vmin,70px)}
html.nl-ctl-l .nlc-cluster{--u:clamp(64px,10.2vmin,96px)}
html.nl-ctl-a75 .nlc-btn{opacity:.78}
html.nl-ctl-a50 .nlc-btn{opacity:.55}

/* home v2 */
.nl-home{position:absolute;inset:0;padding:calc(var(--nl-top) + 4px) calc(10px + var(--nl-sr)) calc(10px + var(--nl-sb)) calc(10px + var(--nl-sl));--rail:80px;--pw:min(38vw,420px)}
.nl-home>.hm-player,.nl-home>.hm-event,.nl-home>.hm-nav,.nl-home>.hm-bottom{transition:opacity .7s ease,transform .8s cubic-bezier(.2,.9,.25,1)}
.nl-home.intro>.hm-player,.nl-home.intro>.hm-event{opacity:0;transform:translateY(-24px)}
.nl-home.intro>.hm-nav{opacity:0;transform:translateX(-60px)}
.nl-home.intro>.hm-bottom{opacity:0;transform:translateY(40px)}
.nl-home>.hm-nav{transition-delay:.08s}.nl-home>.hm-bottom{transition-delay:.18s}.nl-home>.hm-event{transition-delay:.26s}
.hm-player{position:absolute;left:calc(10px + var(--nl-sl));top:calc(var(--nl-top) + 2px);width:calc(var(--rail) + 8px + var(--pw));display:flex;align-items:center;gap:10px;padding:7px 12px 7px 8px;cursor:pointer}
.hm-player{transition:filter .18s}.hm-player:hover{filter:brightness(1.1)}
.hm-player .av{width:46px;height:46px;flex:none;overflow:hidden;background:radial-gradient(circle at 50% 30%,#18305c,#07101f);box-shadow:inset 0 0 0 1px var(--nl-cyan),inset 0 0 12px rgba(56,225,255,.25);clip-path:polygon(7px 0,100% 0,100% calc(100% - 7px),calc(100% - 7px) 100%,0 100%,0 7px)}
.hm-player .nm{font:800 18px/1 var(--nl-font);letter-spacing:.08em;text-transform:uppercase;text-shadow:0 0 10px rgba(56,225,255,.4),0 1px 2px rgba(0,0,0,.6)}
.hm-player .pw{display:flex;align-items:center;gap:5px;margin-top:5px;font:700 12px/1 var(--nl-font);color:var(--nl-gold);letter-spacing:.1em}
.hm-player .pw svg{width:14px;height:14px;color:var(--nl-gold)}
.hm-player .pw b{font-size:17px;color:#fff;text-shadow:0 0 10px rgba(255,201,74,.6)}

/* nav: side rail + category panel */
.hm-nav{position:absolute;left:calc(10px + var(--nl-sl));top:calc(var(--nl-top) + 68px);bottom:calc(10px + var(--nl-sb));display:flex;gap:8px;align-items:flex-start;pointer-events:none}
.hm-nav>*{pointer-events:auto}
.hm-rail{position:relative;flex:none;width:var(--rail);display:flex;flex-direction:column;gap:6px}
.hm-cat{position:relative;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:4px;min-height:64px;padding:6px 2px;border:0;cursor:pointer;color:var(--nl-dim);
  font:inherit;background:linear-gradient(180deg,rgba(255,255,255,.07),rgba(255,255,255,0) 45%),linear-gradient(180deg,rgba(16,30,58,.92),rgba(5,10,22,.92));
  box-shadow:inset 0 0 0 1px rgba(80,200,255,.24),inset 0 1px 0 rgba(255,255,255,.1);
  clip-path:polygon(10px 0,100% 0,100% calc(100% - 10px),calc(100% - 10px) 100%,0 100%,0 10px);transition:color .2s,box-shadow .2s,background .25s,transform .14s var(--nl-ease);-webkit-tap-highlight-color:transparent}
.hm-cat svg{width:28px;height:28px;transition:filter .25s,transform .25s}
.hm-cat span{max-width:100%;padding:0 2px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font:800 10px/1 var(--nl-font);letter-spacing:.02em;text-transform:uppercase}
.hm-cat::before{content:'';position:absolute;left:0;top:18%;bottom:18%;width:3px;background:var(--nl-cyan);box-shadow:0 0 12px var(--nl-cyan);transform:scaleY(0);transition:transform .25s cubic-bezier(.2,1.4,.4,1)}
.hm-cat:hover{color:var(--nl-text);box-shadow:inset 0 0 0 1px rgba(80,200,255,.5),inset 0 1px 0 rgba(255,255,255,.14)}
.hm-cat:hover svg{transform:translateY(-1px)}
.hm-cat:active{transform:scale(.95)}
.hm-cat.active{color:#fff;background:linear-gradient(180deg,rgba(255,255,255,.1),rgba(255,255,255,0) 45%),linear-gradient(90deg,rgba(56,225,255,.34),rgba(10,24,48,.94) 72%);box-shadow:inset 0 0 0 1px rgba(120,230,255,.75),inset 0 0 22px rgba(56,225,255,.22),inset 0 1px 0 rgba(255,255,255,.25)}
.hm-cat.active span{text-shadow:0 0 10px rgba(56,225,255,.8)}
.hm-cat.active::before{transform:scaleY(1)}
.hm-cat.active svg{filter:drop-shadow(0 0 8px var(--nl-cyan));transform:scale(1.08);color:var(--nl-cyan)}
.hm-panel{width:var(--pw);max-height:100%;display:flex;flex-direction:column;padding:10px 10px 12px}
.hm-ptitle{position:relative;display:flex;align-items:baseline;gap:10px;margin:2px 4px 10px;padding-bottom:8px;font:800 21px/1 var(--nl-font);letter-spacing:.16em;text-transform:uppercase;color:#f6fcff;
  text-shadow:0 0 1px rgba(255,255,255,.5),0 0 16px rgba(56,225,255,.6),0 2px 2px rgba(0,0,0,.6)}
.hm-ptitle::after{content:'';position:absolute;left:0;right:0;bottom:0;height:1px;background:linear-gradient(90deg,rgba(56,225,255,.7),rgba(56,225,255,.1) 55%,transparent)}
.hm-ptitle small{font:700 11px/1 var(--nl-body);letter-spacing:.14em;color:var(--nl-cyan);text-shadow:none;opacity:.85}
.hm-entries{display:grid;grid-template-columns:1fr 1fr;gap:7px;overflow-y:auto;min-height:0;scrollbar-width:none;padding:1px}
.hm-entries::-webkit-scrollbar{display:none}
.hm-entry{position:relative;display:flex;align-items:center;gap:9px;min-height:60px;padding:7px 9px;cursor:pointer;overflow:hidden;color:var(--nl-text);text-align:left;border:0;font:inherit;
  background:linear-gradient(180deg,rgba(255,255,255,.07),rgba(255,255,255,0) 42%),linear-gradient(135deg,rgba(24,46,86,.95),rgba(6,12,26,.95));
  box-shadow:inset 0 0 0 1px rgba(80,200,255,.3),inset 0 1px 0 rgba(255,255,255,.1),inset 3px 0 0 var(--tcol,var(--nl-cyan));
  clip-path:polygon(10px 0,100% 0,100% calc(100% - 10px),calc(100% - 10px) 100%,0 100%,0 10px);transition:transform .14s var(--nl-ease),box-shadow .18s,filter .18s;-webkit-tap-highlight-color:transparent}
.hm-entry::after{content:'';position:absolute;inset:0;background:linear-gradient(115deg,transparent 30%,rgba(255,255,255,.16) 50%,transparent 70%);transform:translateX(-120%);transition:transform .6s ease;pointer-events:none}
.hm-entry:hover::after{transform:translateX(120%)}
.hm-entry.enter{animation:nlEntryIn .38s cubic-bezier(.2,.9,.3,1.1) both}
@keyframes nlEntryIn{from{opacity:0;transform:translateX(-18px) scale(.96)}}
.hm-entry::before{content:'';position:absolute;right:-25%;top:-70%;width:75%;height:240%;background:radial-gradient(closest-side,var(--tc,rgba(56,225,255,.2)),transparent);pointer-events:none}
.hm-entry:hover{box-shadow:inset 0 0 0 1px rgba(120,230,255,.85),inset 0 0 26px rgba(56,225,255,.18),inset 3px 0 0 var(--tcol,var(--nl-cyan));filter:brightness(1.08);transform:translateX(2px)}
.hm-entry:active{transform:scale(.97);filter:brightness(.95);transition-duration:.05s}
.hm-entry .ei{position:relative;width:40px;height:40px;flex:none;display:flex;align-items:center;justify-content:center;padding:6px;color:var(--tcol,var(--nl-cyan));
  background:radial-gradient(circle at 50% 40%,color-mix(in srgb,var(--tcol,#38e1ff) 22%,transparent),rgba(0,0,0,.35) 75%);box-shadow:inset 0 0 0 1px color-mix(in srgb,var(--tcol,#38e1ff) 45%,transparent);
  clip-path:polygon(7px 0,100% 0,100% calc(100% - 7px),calc(100% - 7px) 100%,0 100%,0 7px)}
.hm-entry .ei svg{width:100%;height:100%;filter:drop-shadow(0 0 6px currentColor)}
.hm-entry .et{position:relative;min-width:0;display:flex;flex-direction:column;gap:3px}
.hm-entries{container-type:inline-size}
.hm-entry .et b{display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:2;overflow:hidden;padding-top:1px;font:800 14.5px/1.16 var(--nl-font);font-size:clamp(11.5px,3.6cqi,14.5px);letter-spacing:.04em;text-transform:uppercase;overflow-wrap:break-word;text-shadow:0 1px 2px rgba(0,0,0,.6)}
.hm-entry .et small{font:600 11px/1.15 var(--nl-body);color:#93a8c6;letter-spacing:.02em;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.hm-entry.wide{grid-column:1/-1;min-height:68px;background:linear-gradient(180deg,rgba(255,240,200,.08),rgba(255,255,255,0) 42%),linear-gradient(120deg,rgba(84,60,12,.94),rgba(24,40,74,.95) 48%,rgba(6,12,26,.95));
  box-shadow:inset 0 0 0 1px rgba(255,201,74,.45),inset 0 1px 0 rgba(255,240,200,.2),inset 3px 0 0 var(--tcol,var(--nl-gold))}
.hm-entry.wide .ei{width:46px;height:46px}
.hm-entry.wide .et b{font-size:19px;letter-spacing:.1em;text-shadow:0 0 12px color-mix(in srgb,var(--tcol,#ffc94a) 55%,transparent),0 1px 2px rgba(0,0,0,.6)}
.hm-entry.locked{filter:saturate(.2) brightness(.72)}
.hm-entry .lk{position:absolute;right:6px;bottom:5px;display:flex;align-items:center;gap:4px;font:700 10px/1 var(--nl-font);letter-spacing:.04em;color:#cbd5e1}
.hm-entry .lk svg{width:15px;height:15px}
.hm-entry.locked .et{padding-right:13px}
.hm-entry.story{--tcol:#ffc94a;--tc:rgba(255,201,74,.25)}.hm-entry.explore{--tcol:#5eead4;--tc:rgba(94,234,212,.2)}.hm-entry.worldboss{--tcol:#ff5a6a;--tc:rgba(255,77,94,.25)}
.hm-entry.tower{--tcol:#7dd3fc}.hm-entry.arena{--tcol:#fb923c;--tc:rgba(251,146,60,.22)}.hm-entry.multiverse{--tcol:#c084fc;--tc:rgba(192,132,252,.25)}
.hm-entry.events{--tcol:#f472b6;--tc:rgba(244,114,182,.22)}.hm-entry.daily{--tcol:#3ee08f;--tc:rgba(62,224,143,.2)}
.hm-entry.summon{--tcol:#a78bfa;--tc:rgba(167,139,250,.28)}.hm-entry.costumes{--tcol:#f9a8d4}.hm-entry.shop{--tcol:#ffc94a}.hm-entry.achievements{--tcol:#fde047}
.hm-entry .nl-badge.dot,.hm-cat .nl-badge.dot{top:6px;right:6px}

/* event banner */
.hm-event{position:absolute;right:calc(10px + var(--nl-sr));top:calc(var(--nl-top) + 2px);width:min(30vw,320px);display:flex;align-items:center;gap:10px;padding:8px 12px 8px 10px;cursor:pointer;
  --ec:#f472b6;background:linear-gradient(100deg,rgba(120,40,90,.55),rgba(8,14,30,.92) 62%);box-shadow:inset 0 0 0 1px rgba(244,114,182,.6);
  background:linear-gradient(100deg,color-mix(in srgb,var(--ec) 38%,transparent),rgba(8,14,30,.92) 62%);box-shadow:inset 0 0 0 1px color-mix(in srgb,var(--ec) 70%,transparent),0 0 24px color-mix(in srgb,var(--ec) 25%,transparent);
  clip-path:polygon(12px 0,100% 0,100% calc(100% - 12px),calc(100% - 12px) 100%,0 100%,0 12px);overflow:hidden;border:0;color:var(--nl-text);font:inherit;text-align:left}
.hm-event::after{content:'';position:absolute;inset:0;background:linear-gradient(110deg,transparent 35%,rgba(255,255,255,.2) 50%,transparent 65%);animation:nlShine 3.4s ease-in-out infinite;pointer-events:none}
.hm-event .ei{width:34px;height:34px;flex:none;color:var(--ec);filter:drop-shadow(0 0 8px var(--ec))}.hm-event .ei svg{width:100%;height:100%}
.hm-event .et{min-width:0;flex:1;display:flex;flex-direction:column;gap:3px}
.hm-event{transition:filter .18s,transform .14s var(--nl-ease)}.hm-event:hover{filter:brightness(1.12)}.hm-event:active{transform:scale(.97)}
.hm-event .et i{font:700 10px/1 var(--nl-font);letter-spacing:.18em;color:var(--ec);font-style:normal}
.hm-event .et b{font:800 16px/1 var(--nl-font);letter-spacing:.05em;text-transform:uppercase;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.hm-event .et small{font:600 11px/1.1 var(--nl-body);color:var(--nl-dim);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.hm-event .nl-badge{flex:none}

/* bottom right: focused hero tag + team strip + battle CTA */
.hm-bottom{position:absolute;left:calc(var(--rail) + var(--pw) + 30px + var(--nl-sl));right:calc(10px + var(--nl-sr));bottom:calc(10px + var(--nl-sb));display:flex;flex-direction:column;gap:8px;pointer-events:none}
.hm-bottom>*{pointer-events:auto}
.hm-herotag{align-self:center;display:flex;flex-direction:column;align-items:center;gap:3px;padding:4px 14px;text-align:center;cursor:pointer;min-height:58px;transition:opacity .35s}
.hm-herotag.swap{animation:nlTagIn .5s cubic-bezier(.2,.9,.3,1) both}
@keyframes nlTagIn{from{opacity:0;transform:translateY(10px);filter:blur(4px)}}
.hm-herotag{position:relative}
.hm-herotag::before{content:'';position:absolute;left:-30%;right:-30%;top:10%;bottom:0;z-index:-1;pointer-events:none;background:radial-gradient(closest-side,rgba(2,6,16,.7),transparent)}
.hm-herotag .hn{font:900 26px/1 var(--nl-font);letter-spacing:.14em;text-transform:uppercase;color:#fff;text-shadow:0 0 1px rgba(255,255,255,.6),0 0 16px rgba(56,225,255,.75),0 0 36px rgba(56,225,255,.3),0 2px 4px #000}
.hm-herotag .ht{font:700 11.5px/1.1 var(--nl-body);color:var(--nl-cyan);letter-spacing:.2em;text-transform:uppercase;text-shadow:0 1px 3px #000}
.hm-herotag .hs{font-size:13px}.hm-herotag .hl{font:700 12px var(--nl-font);color:var(--nl-dim);text-shadow:0 1px 3px #000;letter-spacing:.05em}
.hm-herotag .fc{display:inline-block;padding:2px 8px;font:800 10px/1.2 var(--nl-font);letter-spacing:.16em;color:#1d1100;background:linear-gradient(180deg,#ffe08a,#e59a12);clip-path:polygon(6px 0,100% 0,calc(100% - 6px) 100%,0 100%)}
.hm-teamrow{display:flex;align-items:flex-end;gap:8px;justify-content:flex-end;flex-wrap:wrap}
.hm-team{display:flex;align-items:center;gap:6px;padding:6px 8px}
.hm-team .pt{position:relative;width:48px;height:48px;flex:none;overflow:hidden;cursor:pointer;background:radial-gradient(circle at 50% 30%,#18305c,#07101f);box-shadow:inset 0 0 0 1px rgba(80,200,255,.45);
  clip-path:polygon(7px 0,100% 0,100% calc(100% - 7px),calc(100% - 7px) 100%,0 100%,0 7px);transition:transform .1s,box-shadow .2s}
.hm-team .pt:hover{transform:translateY(-2px)}.hm-team .pt:active{transform:scale(.94)}
.hm-team .pt.sel{box-shadow:inset 0 0 0 2px var(--nl-gold),inset 0 0 14px rgba(255,201,74,.45)}
.hm-team .pt::after{content:'';position:absolute;inset:0;pointer-events:none;background:linear-gradient(180deg,rgba(255,255,255,.14),transparent 40%)}
.hm-team .pt.empty{display:flex;align-items:center;justify-content:center;color:var(--nl-dim)}
.hm-team .pt.empty svg{width:22px;height:22px}
.hm-team .pt .lv{position:absolute;left:0;right:0;bottom:0;font:700 10px/1.35 var(--nl-font);letter-spacing:.06em;text-align:center;background:linear-gradient(0deg,rgba(0,0,0,.85),rgba(0,0,0,.4));z-index:1}
.hm-team .nl-btn{min-height:48px}
.hm-play{min-width:160px;letter-spacing:.18em}
.hm-play svg{width:22px;height:22px}

/* logo intro (first home view of a session) */
.hm-intro{position:absolute;inset:0;z-index:30;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:10px;pointer-events:auto;cursor:pointer;
  background:radial-gradient(ellipse at 50% 50%,rgba(0,0,0,0) 30%,rgba(0,0,0,.55) 100%);transition:opacity .7s ease}
.hm-intro::before,.hm-intro::after{content:'';position:absolute;left:0;right:0;height:11vh;background:#000;transition:transform .8s cubic-bezier(.6,0,.3,1)}
.hm-intro::before{top:0}.hm-intro::after{bottom:0}
.hm-intro.out{opacity:0;pointer-events:none}.hm-intro.out::before{transform:translateY(-100%)}.hm-intro.out::after{transform:translateY(100%)}
.hm-intro .lg{position:relative;width:min(70vw,520px);animation:nlIntroLogo 3.2s cubic-bezier(.2,.8,.2,1) both;filter:drop-shadow(0 0 28px rgba(56,225,255,.55))}
.hm-intro .lg svg,.hm-intro .lg img{width:100%;height:auto;display:block}
.hm-intro .lg::after{content:'';position:absolute;inset:-10% -20%;background:linear-gradient(105deg,transparent 40%,rgba(255,255,255,.55) 50%,transparent 60%);mix-blend-mode:overlay;animation:nlIntroSweep 2.2s .5s ease-in-out both;pointer-events:none}
.hm-intro .tg{font:700 clamp(12px,2.2vw,16px)/1 var(--nl-font);letter-spacing:.6em;color:#bfefff;text-shadow:0 0 12px var(--nl-cyan);animation:nlIntroTag 3.2s ease both}
.hm-intro .sk{position:absolute;right:calc(16px + var(--nl-sr));bottom:calc(11vh + 10px);font:700 11px/1 var(--nl-font);letter-spacing:.2em;color:rgba(255,255,255,.55)}
@keyframes nlIntroLogo{0%{opacity:0;transform:scale(1.35);filter:blur(14px) drop-shadow(0 0 0 transparent)}25%{opacity:1;transform:scale(1);filter:blur(0) drop-shadow(0 0 28px rgba(56,225,255,.55))}80%{opacity:1;transform:scale(.97)}100%{opacity:0;transform:scale(.9) translateY(-20px)}}
@keyframes nlIntroSweep{from{transform:translateX(-80%)}to{transform:translateX(80%)}}
@keyframes nlIntroTag{0%,20%{opacity:0;letter-spacing:1.2em}45%{opacity:1;letter-spacing:.6em}85%{opacity:1}100%{opacity:0}}

/* short landscape phones */
@media (orientation:landscape) and (max-height:520px){
  .nl-home{--rail:68px;--pw:min(40vw,360px)}
  .hm-player{padding:4px 10px 4px 6px}.hm-player .av{width:36px;height:36px}.hm-player .nm{font-size:15px}
  .hm-nav{top:calc(var(--nl-top) + 50px)}
  .hm-cat{min-height:50px;gap:2px}.hm-cat svg{width:22px;height:22px}.hm-cat span{font-size:9px;letter-spacing:0;padding:0 1px}
  .hm-panel{padding:7px 7px 8px}.hm-ptitle{font-size:16px;margin-bottom:5px}
  .hm-entries{gap:5px}.hm-entry{min-height:46px;padding:5px 7px;gap:7px}.hm-entry .ei,.hm-entry.wide .ei{width:30px;height:30px;padding:4px}.hm-entry .et b{font-size:clamp(11px,3.7cqi,13px)}.hm-entry .et small{font-size:10px}
  .hm-entry.wide{min-height:48px}.hm-entry.wide .et b{font-size:15px}
  .hm-event{width:min(30vw,260px);padding:5px 10px 5px 8px}.hm-event .ei{width:26px;height:26px}.hm-event .et b{font-size:13px}
  .hm-herotag{min-height:46px}.hm-herotag .hn{font-size:19px}
  .hm-team .pt{width:40px;height:40px}.hm-team .nl-btn{min-height:40px}.hm-team .nl-btn span{display:none}.hm-play{min-width:110px;min-height:48px;font-size:17px;padding:8px 16px}
}
/* portrait: player + event on top, hero in the middle, tag/team, category panel, bottom tab bar */
@media (orientation:portrait){
  .nl-home{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);grid-template-rows:auto minmax(0,1fr) auto auto;gap:7px}
  .hm-player{position:relative;left:auto;top:auto;width:auto;grid-column:1;grid-row:1;padding:5px 10px 5px 6px;min-width:0}
  .hm-player:has(+ .hm-event.nl-hide){grid-column:1/-1}
  .hm-player .av{width:40px;height:40px}.hm-player .nm{font-size:15px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
  .hm-event{position:relative;right:auto;top:auto;width:auto;grid-column:2;grid-row:1;padding:5px 9px 5px 7px;gap:7px;min-width:0}
  .hm-event .ei{width:26px;height:26px}.hm-event .et b{font-size:13px}.hm-event .et small{display:none}.hm-event .et i{font-size:9px;letter-spacing:.1em}
  .hm-event .nl-badge{position:absolute;right:4px;top:4px;height:15px;font-size:9px;padding:0 4px}
  .hm-bottom{position:relative;left:auto;right:auto;bottom:auto;grid-column:1/-1;grid-row:3}
  .hm-nav{position:relative;left:auto;top:auto;bottom:auto;grid-column:1/-1;grid-row:4;flex-direction:column-reverse;align-items:stretch;gap:6px}
  .nl-home.intro>.hm-nav{transform:translateY(60px)}
  .hm-rail{width:auto;flex-direction:row;gap:5px}
  .hm-cat{flex:1;min-height:54px}
  .hm-cat::before{left:18%;right:18%;top:auto;bottom:0;width:auto;height:3px;transform:scaleX(0)}
  .hm-cat.active::before{transform:scaleX(1)}
  .hm-cat.active{background:linear-gradient(0deg,rgba(56,225,255,.28),rgba(10,24,48,.92) 75%)}
  .hm-panel{width:auto;padding:7px}
  .hm-ptitle{display:none}
  .hm-entries{grid-template-columns:repeat(4,minmax(0,1fr));gap:6px;max-height:34vh}
  .hm-entry,.hm-entry.wide{grid-column:auto;flex-direction:column;justify-content:center;gap:4px;padding:7px 3px;min-height:66px;text-align:center}
  .hm-entry.wide{background:linear-gradient(135deg,rgba(60,44,10,.92),rgba(6,12,26,.94))}
  .hm-entry .ei,.hm-entry.wide .ei{width:34px;height:34px;padding:5px}
  .hm-entry,.hm-entry.wide{box-shadow:inset 0 0 0 1px rgba(80,200,255,.3),inset 0 1px 0 rgba(255,255,255,.1),inset 0 -2px 0 var(--tcol,var(--nl-cyan))}
  .hm-entry:hover{transform:none}
  .hm-entry .et,.hm-entry.wide .et{align-items:center}.hm-entry .et b,.hm-entry.wide .et b{font-size:11.5px;letter-spacing:.025em;white-space:normal;line-height:1.16}.hm-entry .et small{display:none}
  .hm-entry .lk{left:auto;right:4px;top:4px;bottom:auto;justify-content:flex-end;font-size:9px;opacity:.9}.hm-entry .lk svg{width:13px;height:13px}.hm-entry.locked .et{padding-right:0}
  .hm-herotag{min-height:48px}.hm-herotag .hn{font-size:21px}
  .hm-teamrow{justify-content:space-between}
  .hm-team{flex:1;justify-content:flex-start;min-width:0}
  .hm-play{min-width:0;flex:none;padding:8px 16px}
}
@media (orientation:portrait) and (max-height:700px){.hm-entry,.hm-entry.wide{min-height:56px;padding:5px 2px}.hm-entry .ei,.hm-entry.wide .ei{width:28px;height:28px;padding:4px}.hm-cat{min-height:44px;gap:2px}.hm-cat svg{width:22px;height:22px}.hm-team .pt{width:42px;height:42px}.hm-team .nl-btn{min-height:42px}.hm-herotag{min-height:40px}.hm-herotag .hn{font-size:19px}.hm-herotag .hl{display:none}}
@media (orientation:portrait) and (max-width:440px){.hm-team{gap:5px;padding:5px 6px}.hm-team .nl-btn{width:44px;min-width:44px;padding:0}.hm-team .nl-btn::before{display:none}.hm-team .nl-btn span{display:none}.hm-team .pt{width:44px;height:44px}.hm-play{letter-spacing:.12em;padding:8px 14px}}
@media (orientation:portrait) and (max-width:360px){.hm-team .pt{width:38px;height:38px}.hm-entry .et b{font-size:11px}}
/* desktop glass: lighter fill + backdrop blur on the big home panels (phones keep the opaque fill: no blur over the live canvas) */
@media (hover:hover) and (pointer:fine){
  .hm-panel,.hm-player,.hm-team{backdrop-filter:blur(8px) saturate(1.2);-webkit-backdrop-filter:blur(8px) saturate(1.2)}
  .hm-panel::before{background:linear-gradient(180deg,rgba(255,255,255,.07),rgba(255,255,255,0) 42px),radial-gradient(120% 90% at 0% 0%,rgba(56,225,255,.12),transparent 58%),linear-gradient(165deg,rgba(20,38,72,.8),rgba(7,12,27,.76) 56%,rgba(10,20,42,.8))}
}
`;

// ------------------------------------------------------------------ screen registry & navigation
export function registerScreen(name, def) {
  if (!name || !def || typeof def.mount !== 'function') { console.warn('[shell] registerScreen: invalid', name); return; }
  screens().set(name, def);
}

export function go(name, params = {}, opts = {}) {
  const def = screens().get(name);
  if (!def) { toast('Yakında'); sfx('ui_error'); return false; }
  if (!ui.stage) { // app not started yet: remember target
    nav.pending = { name, params }; return true;
  }
  if (name === 'home' && nav.cur?.name === 'home' && !opts.force) { nav.stack = []; return true; }
  if (name === 'home') nav.stack = [];
  else if (nav.cur && !opts.replace && !opts._back) {
    nav.stack.push({ name: nav.cur.name, params: nav.cur.params });
    if (nav.stack.length > 30) nav.stack.shift();
  }
  mountScreen(name, def, params || {}, opts._back ? 'back' : (nav.cur ? 'fwd' : 'fade'));
  return true;
}

export function back() {
  if (modalStack.length) { const m = modalStack[modalStack.length - 1]; if (m.closable) m.close(); return; }
  if (nav.stack.length) {
    const prev = nav.stack.pop();
    if (screens().has(prev.name)) { go(prev.name, prev.params, { _back: true }); return; }
    return back();
  }
  if (nav.cur?.name !== 'home' && screens().has('home')) go('home', {}, { _back: true });
}

function mountScreen(name, def, params, dir) {
  const old = nav.cur;
  if (old) {
    try { old.def.unmount?.(); } catch (e) { console.error('[shell] unmount ' + old.name, e); }
    const oel = old.el;
    oel.classList.remove('in', 'in-back', 'fade');
    oel.classList.add(dir === 'back' ? 'out-back' : 'out');
    setTimeout(() => oel.remove(), 240);
  }
  const el = h('div', { class: 'nl-screen nl-screen-' + name + ' ' + (dir === 'back' ? 'in-back' : dir === 'fwd' ? 'in' : 'fade') });
  ui.stage.appendChild(el);
  nav.cur = { name, def, params, el };
  // background
  if (def.bg !== 'none') {
    try { showcase.setMode(def.bg === 'home' ? 'home' : def.bg === 'detail' ? 'detail' : 'hidden'); } catch (e) { console.warn('[shell] showcase', e); }
  }
  topBar.setTitle(typeof def.title === 'function' ? safe(() => def.title(params), '') : (def.title || ''));
  topBar.show(def.topBar !== false);
  topBar.setNav(name !== 'home');
  try { def.mount(el, params); }
  catch (e) { console.error('[shell] mount ' + name, e); el.appendChild(h('div', { class: 'nl-screen-err' }, 'Ekran açılamadı')); }
  if (dir !== 'fade') sfx('ui_open');
  emit('screen', { name, params });
}

// ------------------------------------------------------------------ toast
export function toast(text, opts = {}) {
  if (!hasDOM() || !ui.toasts) { console.log('[toast]', text); return; }
  const t = h('div', { class: 'nl-toast ' + (opts.type || '') }, String(text));
  ui.toasts.appendChild(t);
  while (ui.toasts.children.length > 3) ui.toasts.firstChild.remove();
  setTimeout(() => { t.classList.add('out'); setTimeout(() => t.remove(), 320); }, opts.time || 2300);
}

// ------------------------------------------------------------------ modal / confirm
export function modal(opts = {}) {
  if (!hasDOM() || !ui.modals) { console.warn('[shell] modal before startApp'); return () => {}; }
  const closable = opts.closable !== false;
  let closed = false;
  const back = h('div', { class: 'nl-modal-back' });
  const box = h('div', { class: 'nl-modal nl-panel ' + (opts.wide ? 'wide ' : '') + (opts.gold ? 'gold ' : '') + (opts.className || '') });
  const head = h('div', { class: 'nl-modal-head' }, h('h2', { class: 'nl-title' }, opts.title || ''));
  if (closable) head.appendChild(h('button', { class: 'nl-btn icon small ghost x', 'aria-label': 'Kapat', html: ICONS.close, onclick: () => close() }));
  const body = h('div', { class: 'nl-modal-body' });
  if (opts.node) body.appendChild(opts.node); else if (opts.html != null) body.innerHTML = opts.html; else if (opts.text) body.textContent = opts.text;
  const foot = h('div', { class: 'nl-modal-foot' });
  const btns = opts.buttons || [{ text: 'Tamam', primary: true }];
  for (const b of btns) {
    const cls = 'nl-btn ' + (b.primary ? 'primary ' : '') + (b.gold ? 'gold ' : '') + (b.danger ? 'danger ' : '') + (b.ghost ? 'ghost ' : '');
    const btn = h('button', { class: cls, disabled: b.disabled || null }, b.text || 'Tamam');
    btn.addEventListener('click', async () => {
      let keep = false;
      try { keep = (await b.onClick?.(close, btn)) === false; } catch (e) { console.error('[modal button]', e); }
      if (!keep) close();
    });
    foot.appendChild(btn);
  }
  if (opts.title || closable) box.appendChild(head);
  box.appendChild(body);
  if (btns.length) box.appendChild(foot);
  back.appendChild(box);
  if (closable) back.addEventListener('pointerdown', (e) => { if (e.target === back) back._down = true; });
  if (closable) back.addEventListener('click', (e) => { if (e.target === back && back._down) close(); back._down = false; });
  ui.modals.appendChild(back);
  const entry = { close, closable };
  modalStack.push(entry);
  function close() {
    if (closed) return; closed = true;
    const i = modalStack.indexOf(entry); if (i >= 0) modalStack.splice(i, 1);
    back.classList.add('out'); setTimeout(() => back.remove(), 170);
    try { opts.onClose?.(); } catch (e) { console.error(e); }
  }
  sfx('ui_open');
  return close;
}

export function confirm(text, opts = {}) {
  return new Promise((resolve) => {
    let answered = false;
    const done = (v) => { if (!answered) { answered = true; resolve(v); } };
    if (!hasDOM() || !ui.modals) return done(false);
    modal({
      title: opts.title || 'Onay', html: `<p style="margin:4px 0 6px;font-size:16px;line-height:1.4">${esc(text)}</p>`,
      buttons: [
        { text: opts.no || 'Vazgeç', ghost: true, onClick: () => done(false) },
        { text: opts.yes || 'Onayla', primary: !opts.danger, danger: !!opts.danger, onClick: () => done(true) },
      ],
      onClose: () => done(false),
    });
  });
}

// ------------------------------------------------------------------ rewards
function itemName(id) { return PG.ITEMS?.[id]?.name || id; }
function gearName(g) { const id = typeof g === 'string' ? g : g?.id; return PG.GEAR_DEFS?.[id]?.name || (Array.isArray(PG.GEAR_DEFS) ? PG.GEAR_DEFS.find(x => x.id === id)?.name : null) || 'Ekipman'; }
function itemArt(id) { const s = safe(() => P.itemIcon?.(id), ''); return s ? art(s) : CUR.xp; }
function heroArt(id, cos) { const s = safe(() => P.portrait?.(id, cos), ''); return s ? art(s) : `<span class="nl-logo-txt" style="font:800 22px var(--nl-font)">${esc((heroDef(id)?.name || '?')[0])}</span>`; }

/** Normalized list of reward entries: [{kind, id?, amount, name, html}] */
function rewardEntries(r) {
  const out = [];
  if (!r) return out;
  if (r.gold) out.push({ kind: 'gold', amount: r.gold, name: 'Altın', html: CUR.gold });
  if (r.crystals) out.push({ kind: 'crystals', amount: r.crystals, name: 'Kristal', html: CUR.crystals });
  if (r.energy) out.push({ kind: 'energy', amount: r.energy, name: 'Enerji', html: CUR.energy });
  if (r.xp) out.push({ kind: 'xp', amount: r.xp, name: 'Deneyim', html: CUR.xp });
  for (const [id, n] of Object.entries(r.shards || {})) if (n) out.push({ kind: 'shard', id, amount: n, name: (heroDef(id)?.name || id) + ' Parçası', html: heroArt(id) });
  for (const [id, n] of Object.entries(r.items || {})) if (n) out.push({ kind: 'item', id, amount: n, name: itemName(id), html: itemArt(id) });
  for (const g of r.gear || []) {
    const id = typeof g === 'string' ? g : g?.id;
    out.push({ kind: 'gear', id, amount: 1, name: gearName(g), html: itemArt(id) });
  }
  return out;
}
function rewardHTML(r) {
  const list = rewardEntries(r);
  return `<div class="nl-rewards">${list.map((e, i) => `<div class="nl-rw ${e.kind}" style="animation-delay:${0.08 + i * 0.07}s">
    <div class="box">${e.kind === 'shard' ? '<i class="shardtag"></i>' : ''}${e.html.startsWith('<svg') ? `<span class="ic">${e.html}</span>` : e.html}<span class="amt">${e.kind === 'gear' ? '' : '×' + fmt(e.amount)}</span></div>
    <div class="nm">${esc(e.name)}</div></div>`).join('')}</div>`;
}

export function rewardPopup(rewards, opts = {}) {
  return new Promise((resolve) => {
    if (!rewardEntries(rewards).length || !hasDOM() || !ui.modals) return resolve();
    sfx('reward');
    modal({
      title: opts.title || 'Ödüller', gold: true, closable: true,
      html: (opts.text ? `<p class="nl-sub" style="text-align:center;margin:0 0 6px">${esc(opts.text)}</p>` : '') + `<div class="nl-reward-burst">${rewardHTML(rewards)}</div>`,
      buttons: [{ text: opts.button || 'Topla', gold: true, onClick: () => sfx('coin') }],
      onClose: () => resolve(),
    });
  });
}

// ------------------------------------------------------------------ top bar
const ENERGY_MAX = () => PG.ENERGY_MAX ?? PG.MAX_ENERGY ?? 120;
const ENERGY_MS = () => PG.ENERGY_REGEN_MS ?? PG.ENERGY_MS ?? 180000;
let refreshing = false;
const last = { gold: null, crystals: null, energy: null };

export const topBar = {
  el: null,
  build() {
    const chip = (key, label) => h('div', { class: 'tb-chip ' + key, title: label },
      h('span', { class: 'ic', html: CUR[key] }),
      h('span', { class: 'val' }, '0'),
      h('button', { class: 'add', 'aria-label': label + ' al', html: ICONS.plus, onclick: (e) => { e.stopPropagation(); go('shop', { tab: key }); } }));
    const el = h('div', { class: 'nl-topbar' },
      h('div', { class: 'tb-nav' },
        h('button', { class: 'nl-btn icon small tb-back', 'aria-label': 'Geri', html: ICONS.back, onclick: () => back() }),
        h('button', { class: 'nl-btn icon small tb-home', 'aria-label': 'Ana menü', html: ICONS.home, onclick: () => go('home', {}, { _back: true }) })),
      h('div', { class: 'tb-title' }),
      h('div', { class: 'tb-chips' }, chip('gold', 'Altın'), chip('crystals', 'Kristal'), chip('energy', 'Enerji')),
      h('button', { class: 'nl-btn icon small tb-gear', 'aria-label': 'Ayarlar', html: ICONS.gear, onclick: () => openSettings() }));
    this.el = el;
    return el;
  },
  setTitle(t) {
    const tt = this.el?.querySelector('.tb-title'); if (!tt) return;
    if (nav.cur?.name === 'home' || !t) { tt.className = 'tb-title logo'; tt.innerHTML = '<span class="tb-logo">NOVA LEJYON</span>'; }
    else { tt.className = 'tb-title'; tt.textContent = t; }
  },
  setNav(showBack) { this.el?.querySelector('.tb-nav')?.classList.toggle('nl-hide', !showBack); },
  show(v = true) { this.el?.classList.toggle('hidden', !v); },
  hide() { this.show(false); },
  refresh() {
    if (!this.el || refreshing) return;
    refreshing = true;
    try {
      const S = getS();
      const energy = safe(() => PG.energyNow?.(), undefined) ?? S.energy ?? 0;
      const vals = { gold: S.gold || 0, crystals: S.crystals || 0, energy };
      for (const k of ['gold', 'crystals', 'energy']) {
        const c = this.el.querySelector('.tb-chip.' + k), v = c.querySelector('.val');
        if (k === 'energy') {
          const max = ENERGY_MAX();
          let timer = '';
          if (energy < max) {
            const ms = ENERGY_MS(), since = Date.now() - (S.energyAt || Date.now());
            const left = safe(() => PG.energyNextIn?.(), undefined) ?? Math.max(0, ms - (since % ms)); const s = Math.ceil(left / 1000);
            timer = String(Math.floor(s / 60)).padStart(2, '0') + ':' + String(s % 60).padStart(2, '0');
          }
          v.innerHTML = `${fmt(energy)}<span style="color:var(--nl-dim);font-size:.78em">/${max}</span>${timer ? `<small>+1 ${timer}</small>` : '<small>DOLU</small>'}`;
        } else v.textContent = fmt(vals[k]);
        if (last[k] !== null && last[k] !== vals[k]) { c.classList.remove('bump'); void c.offsetWidth; c.classList.add('bump'); }
        last[k] = vals[k];
      }
    } finally { refreshing = false; }
  },
};


// ------------------------------------------------------------------ settings
const PRESETS = [['auto', 'Oto'], ['low', 'Düşük'], ['medium', 'Orta'], ['high', 'Yüksek'], ['ultra', 'Ultra']];
const PRESET_HINT = {
  auto: 'Cihazına göre seçilir (telefon: Orta, bilgisayar: Yüksek).',
  low: 'En akıcı: parlama efekti kapalı, menüde yalnızca takımın, düşük detaylı modeller.',
  medium: 'Dengeli: parlama efekti açık, menüde 5 kahramanlık dizilim.',
  high: 'Gölgeler, yansıtıcı menü zemini ve 7 kahramanlık dizilim.',
  ultra: 'Yüksek ayarın üstüne daha keskin yansımalar ve en detaylı modeller. Güçlü cihazlar için.',
};
const isMobile = () => typeof navigator !== 'undefined' && /Android|iPhone|iPad|Mobile/i.test(navigator.userAgent || '');
/** 'auto' → device default (render.js autoPreset when available); unknown → 'high' */
export function resolvePreset(q) {
  if (['low', 'medium', 'high', 'ultra'].includes(q)) return q;
  if (q === 'auto' || q == null) { const a = safe(() => RN.autoPreset?.(), null); return ['low', 'medium', 'high', 'ultra'].includes(a) ? a : (isMobile() ? 'medium' : 'high'); }
  return 'high';
}
/** Apply a graphics preset everywhere: render.js setPreset (v2) or setQuality fallback, hero model LOD, showcase. Returns the real preset. */
export function applyPreset(q) {
  let real = resolvePreset(q);
  let done = false;
  const viaR = R && typeof R.setPreset === 'function' ? R.setPreset : null;
  const viaMod = typeof RN.setPreset === 'function' ? RN.setPreset : null;
  if (viaR || viaMod) {
    try {
      const arg = q === 'auto' ? 'auto' : real;
      const got = viaR ? viaR.call(R, arg) : viaMod(arg);
      if (['low', 'medium', 'high', 'ultra'].includes(got)) real = got;
      done = true;
    } catch (e) { console.warn('[shell] setPreset', e); }
  }
  if (!done) { // v1 renderer: low/medium/high only
    const v1 = real === 'ultra' ? 'high' : real;
    try { RN.setQuality?.(v1); } catch (e) { console.warn(e); }
    globalThis.__NL_QUALITY = v1;
    globalThis.__NL_SHADOWS = real === 'high' || real === 'ultra';
    if (R && R.scene === showcase.scene) safe(() => showcase.show(true));
  }
  safe(() => showcase.setQuality?.(real));
  return real;
}
const voiceApi = () => VO.voice || VO.default || null;
function applyVoice(st) {
  const v = voiceApi(); if (!v) return;
  safe(() => v.setEnabled?.(st.voice !== false));
  safe(() => v.setSubtitlesEnabled?.(st.subtitles !== false));
  if (typeof st.voiceVol === 'number') safe(() => v.setVolume?.(st.voiceVol));
  if (st.voice === false) safe(() => v.stop?.());
}
function applyControls(st) {
  if (!hasDOM()) return;
  const cl = document.documentElement.classList;
  cl.toggle('nl-ctl-s', st.ctlSize === 's'); cl.toggle('nl-ctl-l', st.ctlSize === 'l');
  cl.toggle('nl-ctl-a75', st.ctlAlpha === 0.75); cl.toggle('nl-ctl-a50', st.ctlAlpha === 0.5);
}
function applySettings() {
  const st = getS().settings || {};
  try { audio()?.setVolume?.(st.sfx ?? 0.8, st.music ?? 0.5); } catch {}
  applyPreset(st.quality || 'auto');
  applyVoice(st);
  applyControls(st);
}

function segOf(options, cur, onPick) {
  const seg = h('div', { class: 'nl-seg' });
  for (const [val, label] of options) {
    const b = h('button', { class: cur === val ? 'active' : '' }, label);
    b.addEventListener('click', () => { [...seg.children].forEach(x => x.classList.toggle('active', x === b)); onPick(val, label); });
    seg.appendChild(b);
  }
  return seg;
}
function toggleOf(checked, onChange) {
  const inp = h('input', { type: 'checkbox' }); inp.checked = !!checked;
  inp.addEventListener('change', () => onChange(inp.checked));
  return h('label', { class: 'nl-toggle' }, inp, h('span'));
}

export function openSettings(tab = 'genel') {
  const S = getS(); S.settings = S.settings || {};
  const st = S.settings;
  const slider = (key, label, def, apply) => {
    const pct = () => Math.round((st[key] ?? def) * 100);
    const v = h('span', { class: 'v' }, String(pct()));
    const inp = h('input', { class: 'nl-range', type: 'range', min: '0', max: '100', value: String(pct()) });
    let lastSfx = 0;
    inp.addEventListener('input', () => {
      st[key] = +inp.value / 100; v.textContent = inp.value;
      apply();
      if (key === 'sfx' && performance.now() - lastSfx > 150) { lastSfx = performance.now(); sfx('ui_click'); }
      saveSoon();
    });
    return h('div', { class: 'row' }, h('label', null, label), inp, v);
  };
  const vol = () => { try { audio()?.setVolume?.(st.sfx ?? 0.8, st.music ?? 0.5); } catch {} };
  const row = (label, ...kids) => h('div', { class: 'row' }, h('span', { class: 'lb' }, label), ...kids);

  // --- Genel
  const name = h('input', { class: 'nl-input', maxlength: '16', value: S.name || 'Komutan', placeholder: 'Komutan adı' });
  const commitName = () => { const n = name.value.trim().slice(0, 16) || 'Komutan'; if (n !== getS().name) { getS().name = n; save(); emit('profile', { name: n }); toast('Ad kaydedildi'); } };
  name.addEventListener('change', commitName);
  name.addEventListener('keydown', (e) => { if (e.key === 'Enter') name.blur(); });
  const canFull = hasDOM() && !!document.documentElement.requestFullscreen;
  const secGenel = h('div', { class: 'sec' },
    h('div', { class: 'row' }, h('label', null, 'Komutan'), name),
    canFull ? row('Ekran', h('button', { class: 'nl-btn small', html: ICONS.fullscreen + '<span>Tam ekran</span>', onclick: toggleFullscreen })) : null,
    row('Açılış', h('button', { class: 'nl-btn small', onclick: () => { home.introDone = false; closeM(); go('home', {}, { _back: true }); setTimeout(playIntro, 120); } }, 'Açılışı tekrar izle')),
    h('hr'),
    row('Kayıt', h('button', { class: 'nl-btn small danger', onclick: resetSave }, 'Kaydı sıfırla')),
    h('div', { class: 'ver' }, 'NOVA LEJYON: Çoklu Evren · Sürüm 2.0 · İlerleme bu cihazda otomatik kaydedilir'));

  // --- Ses
  const v = voiceApi();
  const secSes = h('div', { class: 'sec' },
    slider('sfx', 'Efekt sesi', 0.8, vol),
    slider('music', 'Müzik', 0.5, vol),
    typeof v?.setVolume === 'function' ? slider('voiceVol', 'Seslendirme', 1, () => safe(() => v.setVolume(st.voiceVol))) : null,
    h('hr'),
    row('Seslendirme', toggleOf(st.voice !== false, (on) => { st.voice = on; applyVoice(st); save(); toast(on ? 'Seslendirme açık' : 'Seslendirme kapalı'); })),
    h('p', { class: 'hint' }, 'Kahramanların sesli replikleri (cihazında Türkçe ses varsa onu kullanır).'),
    row('Altyazılar', toggleOf(st.subtitles !== false, (on) => { st.subtitles = on; applyVoice(st); save(); })),
    h('p', { class: 'hint' }, 'Savaş ve ara sahnelerdeki konuşmaları ekranda yazıyla gösterir.'));

  // --- Grafik
  const hint = h('p', { class: 'hint' }, PRESET_HINT[st.quality || 'auto'] || '');
  const secGrafik = h('div', { class: 'sec' },
    row('Grafik', segOf(PRESETS, st.quality || 'auto', (q, label) => {
      st.quality = q; hint.textContent = PRESET_HINT[q] || '';
      const real = applyPreset(q); save();
      toast('Grafik: ' + label + (q === 'auto' ? ` (${PRESETS.find(p => p[0] === real)?.[1] || real})` : ''));
      emit('graphicsPreset', { preset: real });
    })),
    hint,
    h('hr'),
    row('Kamera sarsıntısı', toggleOf(st.shake !== false, (on) => { st.shake = on; save(); })));

  // --- Kontroller
  const keys = [['WASD / Oklar', 'Hareket'], ['J / Sol tık', 'Saldırı (basılı tut: ağır saldırı)'], ['O / Sağ tık', 'Ağır saldırı'], ['K · L · I', 'Yetenekler'],
    ['U', 'Ulti'], ['Boşluk', 'Zıpla'], ['Shift', 'Kaçış'], ['F (basılı)', 'Blok · zamanında basınca savuşturma'], ['G', 'Uçuş (uçabilen kahramanlar)'],
    ['Z · X', 'Destek kahramanı çağır'], ['T', 'Takım ultisi'], ['Tab / Q', 'Hedefe kilitlen'], ['1 · 2', 'Kahraman değiştir'], ['Esc', 'Duraklat']];
  const secKontrol = h('div', { class: 'sec' },
    row('Düğme boyutu', segOf([['s', 'Küçük'], ['m', 'Normal'], ['l', 'Büyük']], st.ctlSize || 'm', (val) => { st.ctlSize = val; applyControls(st); save(); })),
    row('Düğme opaklığı', segOf([[1, '%100'], [0.75, '%75'], [0.5, '%50']], st.ctlAlpha ?? 1, (val) => { st.ctlAlpha = val; applyControls(st); save(); })),
    h('p', { class: 'hint' }, 'Dokunmatik savaş düğmelerinin boyutu ve görünürlüğü. Bir sonraki savaşta da geçerli.'),
    h('hr'),
    h('div', { class: 'lb', style: 'font:700 13px var(--nl-font);letter-spacing:.08em;color:var(--nl-dim)' }, 'KLAVYE / FARE'),
    h('div', { class: 'keys' }, keys.flatMap(([k, d]) => [h('b', null, k), h('span', null, d)])));

  const secs = { genel: secGenel, ses: secSes, grafik: secGrafik, kontrol: secKontrol };
  const tabs = h('div', { class: 'nl-tabs nl-set-tabs' });
  const body = h('div', { class: 'nl-set' });
  const pick = (id) => {
    for (const [k, el] of Object.entries(secs)) el.classList.toggle('nl-hide', k !== id);
    [...tabs.children].forEach(b => b.classList.toggle('active', b.dataset.id === id));
  };
  for (const [id, label] of [['genel', 'Genel'], ['ses', 'Ses'], ['grafik', 'Grafik'], ['kontrol', 'Kontroller']]) {
    const b = h('button', { class: 'nl-tab', 'data-id': id }, label);
    b.addEventListener('click', () => pick(id));
    tabs.appendChild(b);
  }
  body.append(tabs, secGenel, secSes, secGrafik, secKontrol);
  pick(secs[tab] ? tab : 'genel');
  const closeM = modal({ title: 'Ayarlar', node: body, buttons: [{ text: 'Kapat', primary: true, onClick: commitName }], onClose: () => { commitName(); save(); } });
}
function toggleFullscreen() {
  try {
    if (document.fullscreenElement) document.exitFullscreen?.();
    else document.documentElement.requestFullscreen?.({ navigationUI: 'hide' })?.then?.(() => { try { screen.orientation?.lock?.('landscape').catch(() => {}); } catch {} }).catch?.(() => toast('Tam ekran desteklenmiyor', { type: 'err' }));
  } catch { toast('Tam ekran desteklenmiyor', { type: 'err' }); }
}
async function resetSave() {
  const ok = await confirm('Tüm kahramanlar, kostümler ve ilerleme kalıcı olarak silinecek. Emin misin?', { title: 'Kaydı sıfırla', yes: 'Sil ve baştan başla', danger: true });
  if (!ok) return;
  const ok2 = await confirm('Bu işlem geri alınamaz. Son kez onaylıyor musun?', { title: 'Son onay', yes: 'Evet, sıfırla', danger: true });
  if (!ok2) return;
  try { reset(); PG.newGame?.(); save(); } catch (e) { console.error(e); }
  toast('Kayıt sıfırlandı');
  setTimeout(() => location.reload(), 400);
}

// ------------------------------------------------------------------ daily login
function loginList() {
  const L = PG.LOGIN_REWARDS;
  return Array.isArray(L) ? L.map(x => x?.rewards || x?.reward || x) : [];
}
function mainReward(r) {
  if (!r) return { html: '', amt: '' };
  const sh = Object.entries(r.shards || {})[0];
  if (sh) return { html: heroArt(sh[0]), amt: '×' + sh[1] };
  if (r.crystals) return { html: CUR.crystals, amt: fmt(r.crystals) };
  const it = Object.entries(r.items || {})[0];
  if (it) return { html: itemArt(it[0]), amt: '×' + it[1] };
  if (r.gold) return { html: CUR.gold, amt: fmt(r.gold) };
  if (r.energy) return { html: CUR.energy, amt: fmt(r.energy) };
  return { html: CUR.xp, amt: '' };
}
function maybeLogin() {
  if (!splashDone || nav.cur?.name !== 'home' || modalStack.length || home.el?.classList.contains('intro')) return;
  const day = dayKey(); if (loginShownDay === day) return;
  safe(() => PG.checkDaily?.());
  const S = getS();
  if (S.daily?.loginClaimed) { loginShownDay = day; return; }
  const today = safe(() => PG.loginRewardToday?.(), null);
  if (!today || typeof PG.claimLogin !== 'function') return;
  loginShownDay = day;
  const list = loginList();
  const todayR = today?.rewards || today;
  let idx = typeof today?.index === 'number' ? today.index : list.findIndex(x => x === todayR || x === today);
  if (idx < 0) { const j = JSON.stringify(todayR); idx = list.findIndex(x => JSON.stringify(x) === j); }
  if (idx < 0) idx = (S.daily?.streak || 0) % Math.max(1, list.length);
  const cal = list.length ? `<div class="nl-login">${list.map((r, i) => { const m = mainReward(r); return `<div class="d ${i < idx ? 'past' : i === idx ? 'today' : ''}"><b>${i + 1}. GÜN</b><span class="ic">${m.html}</span><span>${m.amt}</span></div>`; }).join('')}</div>` : '';
  modal({
    title: 'Günlük Giriş Ödülü', gold: true, closable: false,
    html: `<p class="nl-sub" style="margin:0 0 10px">Her gün giriş yap, 7. günde büyük ödülü kap! Bugünkü ödülün:</p>${cal}${rewardHTML(todayR)}`,
    buttons: [{ text: 'Topla', gold: true, onClick: () => {
      const r = safe(() => PG.claimLogin(), null);
      if (r) { sfx('coin'); setTimeout(() => rewardPopup(r, { title: 'Giriş ödülü alındı' }), 200); }
      refreshHome();
    } }],
  });
}


// ------------------------------------------------------------------ peers (loaded lazily: no import cycles, optional modules)
/** Peer modules used by the home menu. Filled by loadPeers(); tests may assign stubs. */
export const peers = { MD: null, ACH: null, EV: null };
let peersP = null;
export function loadPeers() {
  if (peersP) return peersP;
  const opt = (p) => p.then((m) => m, (e) => { console.warn('[shell] optional module', e?.message || e); return null; });
  peersP = Promise.all([opt(import('../modes/modes.js')), opt(import('../meta/achievements.js')), opt(import('../meta/events.js'))])
    .then(([MD, ACH, EV]) => {
      peers.MD = peers.MD || MD; peers.ACH = peers.ACH || ACH; peers.EV = peers.EV || EV;
      scheduleHomeRefresh(true);
      return peers;
    });
  return peersP;
}

// ------------------------------------------------------------------ navigation model
// screen: first registered screen name wins (Hikâye → v2 'sagas', v1 'story'); action: function instead of a screen.
export const NAV_GROUPS = [
  { id: 'savas', name: 'Savaş', sub: 'Görevler ve modlar', icon: 'savas', entries: [
    { id: 'story', name: 'Hikâye', icon: 'story', screen: ['sagas', 'story'], wide: true },
    { id: 'explore', name: 'Keşif', icon: 'explore', screen: 'explore' },
    { id: 'worldboss', name: 'Dünya Bossu', icon: 'worldboss', screen: 'worldboss' },
    { id: 'tower', name: 'Sonsuz Kule', icon: 'tower', screen: 'tower' },
    { id: 'arena', name: 'Arena', icon: 'arena', screen: 'arena' },
    { id: 'multiverse', name: 'Çoklu Evren', icon: 'multiverse', screen: 'multiverse' },
    { id: 'events', name: 'Etkinlikler', icon: 'events', screen: 'events' },
    { id: 'daily', name: 'Günlük Operasyon', icon: 'daily', screen: 'daily' },
  ] },
  { id: 'koleksiyon', name: 'Koleksiyon', sub: 'Kahramanlar ve kostümler', icon: 'collection', entries: [
    { id: 'collection', name: 'Kahramanlar', icon: 'collection', screen: 'collection', wide: true },
    { id: 'costumes', name: 'Kostüm Galerisi', icon: 'costumes', screen: 'costumes' },
    { id: 'summon', name: 'Çağrı Kapısı', icon: 'summon', screen: 'summon' },
  ] },
  { id: 'gelisim', name: 'Gelişim', sub: 'Güçlen', icon: 'growth', entries: [
    { id: 'lab', name: 'Laboratuvar', icon: 'lab', screen: 'lab', wide: true },
    { id: 'inventory', name: 'Envanter', icon: 'inventory', screen: 'inventory' },
  ] },
  { id: 'diger', name: 'Diğer', sub: 'Ödüller ve ayarlar', icon: 'more', entries: [
    { id: 'missions', name: 'Görevler', icon: 'missions', screen: 'missions' },
    { id: 'achievements', name: 'Başarımlar', icon: 'achievements', screen: 'achievements' },
    { id: 'shop', name: 'Mağaza', icon: 'shop', screen: 'shop' },
    { id: 'settings', name: 'Ayarlar', icon: 'gear', action: () => openSettings() },
  ] },
];
const ENTRY = Object.fromEntries(NAV_GROUPS.flatMap(g => g.entries.map(e => [e.id, e])));
const V1_REQ = { worldboss: '1-8', tower: '1-4', arena: '1-6', multiverse: '2-4', daily: '1-2' };

/** registered screen for an entry (null → entry hidden; honest UI: no dead buttons) */
export function entryScreen(entry) {
  if (!entry || entry.action) return null;
  for (const n of [].concat(entry.screen || entry.id)) if (screens().has(n)) return n;
  return null;
}
function entryVisible(e) { return !!e.action || !!entryScreen(e); }

/**
 * Lock state of a home entry. Uses modes.js modeUnlocked/modeLockText when that module lists the mode,
 * otherwise the v1 rule (story stage requirement). → null when open, else a Turkish reason.
 */
export function entryLock(id) {
  const MD = peers.MD;
  if (MD && typeof MD.modeUnlocked === 'function') {
    const list = Array.isArray(MD.MODES) ? MD.MODES : null;
    const scr = [].concat(ENTRY[id]?.screen || id);
    const m = list ? list.find(x => x && (x.id === id || scr.includes(x.screen) || scr.includes(x.id))) : (V1_REQ[id] ? { id } : null);
    if (!m) return null;
    if (safe(() => MD.modeUnlocked(m.id), true)) return null;
    return safe(() => MD.modeLockText?.(m.id), '') || (m.req ? `Hikâye ${m.req} aşamasını geç` : 'Kilitli');
  }
  const req = V1_REQ[id];
  if (!req || isUnlocked(req)) return null;
  return `Hikâye ${req} aşamasını geç`;
}

/** true when story stage `req` ('c-s') is cleared (falls back to count of cleared stages when ids differ) */
export function isUnlocked(req) {
  if (!req) return true;
  const S = getS();
  if (S.flags?.unlockAll) return true;
  const cleared = S.story?.cleared || {};
  if (cleared[req]) return true;
  const [c, s] = req.split('-').map(Number);
  const need = (c - 1) * 8 + s;
  return Object.keys(cleared).length >= need;
}

const DAYS = ['Pazar', 'Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma', 'Cumartesi'];
function currentEvent() { const ev = safe(() => peers.EV?.currentEvent?.(), null); return ev && typeof ev === 'object' ? ev : null; }
function eventEndsAt(ev) {
  const left = safe(() => peers.EV?.eventTimeLeft?.(), null);
  if (typeof left === 'number' && left > 0) return Date.now() + left;
  const t = ev?.endsAt ?? ev?.ends ?? ev?.end ?? ev?.until;
  const n = typeof t === 'number' ? t : t ? Date.parse(t) : NaN;
  if (Number.isFinite(n) && n > Date.now()) return n;
  const d = new Date(); d.setHours(24, 0, 0, 0); // next local midnight, then forward to Monday
  while (d.getDay() !== 1) d.setDate(d.getDate() + 1);
  return d.getTime();
}
function leftText(ms) {
  const m = Math.max(0, Math.floor(ms / 60000)), d = Math.floor(m / 1440), hh = Math.floor((m % 1440) / 60), mm = m % 60;
  return d ? `${d}g ${hh}s` : hh ? `${hh}s ${mm}dk` : `${mm}dk`;
}
function storyCleared() {
  const S = getS();
  const v1 = Object.keys(S.story?.cleared || {}).length;
  const v2 = Object.keys(S.story2?.cleared || {}).filter(k => !(S.story?.cleared || {})[k]).length;
  return v1 + v2;
}
function entrySub(id) {
  const S = getS();
  switch (id) {
    case 'story': { const n = storyCleared(); return n ? `${n} görev tamamlandı · devam et` : 'Maceraya başla'; }
    case 'explore': return 'Serbest dolaş · sandık ve sırlar';
    case 'worldboss': { const tries = S.worldBoss?.day === dayKey() ? (S.worldBoss.tries || 0) : 0; return `Kalan deneme: ${Math.max(0, 3 - tries)}/3`; }
    case 'tower': return `Kat ${S.tower?.floor || 1} · En iyi ${S.tower?.best || 0}`;
    case 'arena': return `${S.arena?.rating ?? 1000} puan · ${S.arena?.tickets ?? 0} bilet`;
    case 'multiverse': return 'Kozmik parça ödülleri';
    case 'events': { const ev = currentEvent(); return ev?.name ? String(ev.name) : 'Haftalık özel görevler'; }
    case 'daily': return DAYS[new Date().getDay()] + ' operasyonu';
    case 'collection': {
      const total = (HD.HERO_LIST || []).length;
      const own = Object.values(S.heroes || {}).filter(x => x?.unlocked).length;
      return total ? `${fmt(own)} / ${fmt(total)} kahraman` : 'Kahramanların';
    }
    case 'costumes': return HD.ALL_COSTUME_COUNT ? `${fmt(HD.ALL_COSTUME_COUNT)} kostüm` : 'Kostümler';
    case 'summon': return 'Yeni kahramanlar çağır';
    case 'lab': return 'Seviye · yıldız · yetenek';
    case 'inventory': return 'Eşyalar ve ekipman';
    case 'missions': return 'Günlük görevler';
    case 'achievements': { const n = achClaimable(); return n ? `${n} ödül hazır` : 'Hedefler ve ödüller'; }
    case 'shop': return 'Kristal · altın · paketler';
    case 'settings': return 'Grafik · ses · kontroller';
  }
  return '';
}

// ------------------------------------------------------------------ badges
function achName(d) {
  if (typeof d === 'string') d = { id: d };
  let n = d?.name || d?.def?.name || d?.ach?.name;
  if (!n && d?.id) { const A = peers.ACH?.ACHIEVEMENTS; n = Array.isArray(A) ? A.find(a => a?.id === d.id)?.name : A?.[d.id]?.name; }
  return String(n || 'Yeni başarım');
}
function achClaimable() { const n = safe(() => peers.ACH?.claimableCount?.(), 0); return typeof n === 'number' && n > 0 ? n : 0; }
function missionDot() {
  const S = getS();
  if (S.daily && !S.daily.loginClaimed && typeof PG.claimLogin === 'function') return true;
  if (typeof PG.missionsClaimable === 'function') return safe(() => PG.missionsClaimable() > 0, false);
  const list = Array.isArray(PG.MISSIONS) ? PG.MISSIONS : Object.values(PG.MISSIONS || {});
  return list.some(m => {
    const st = safe(() => PG.missionState?.(m.id), null) || S.daily?.missions?.[m.id] || {};
    if (st.claimed) return false;
    if (st.done != null) return !!st.done;
    if (st.complete != null) return !!st.complete;
    return (st.p ?? st.progress ?? 0) >= (m.goal ?? Infinity);
  });
}
function heroDot() {
  // only heroes with shards can be unlockable: scan the save, not all 2033 heroes
  const hs = getS().heroes || {};
  for (const id in hs) { const x = hs[id]; if (x && !x.unlocked && x.shards > 0 && safe(() => PG.canUnlock?.(id), false)) return true; }
  return false;
}
function eventIsNew() {
  const ev = currentEvent();
  return !!(ev?.id && getS().flags?.seenEvent !== ev.id && !entryLock('events') && screens().has('events'));
}
/** { [entryId]: bool, groups: { [groupId]: bool } } */
export function navBadges() {
  const b = { missions: safe(missionDot, false), achievements: achClaimable() > 0, events: eventIsNew(), collection: safe(heroDot, false) };
  b.groups = {};
  for (const g of NAV_GROUPS) b.groups[g.id] = g.entries.some(e => b[e.id] && entryVisible(e));
  return b;
}

// ------------------------------------------------------------------ featured heroes (weekly)
export function isoWeekKey(d = new Date()) {
  const t = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
  const day = t.getUTCDay() || 7; t.setUTCDate(t.getUTCDate() + 4 - day);
  const y0 = new Date(Date.UTC(t.getUTCFullYear(), 0, 1));
  return t.getUTCFullYear() + '-W' + String(Math.ceil(((t - y0) / 86400000 + 1) / 7)).padStart(2, '0');
}
let featCache = { key: '', pool: null };
/** Featured heroes shown in the home line-up: event/progression picks first, then a stable weekly pick of rarity ≥ 4 heroes. */
export function featuredIds(n = 4, exclude = []) {
  const ex = new Set(exclude), out = [];
  const add = (x) => { const id = typeof x === 'string' ? x : x?.id || x?.heroId; if (id && !ex.has(id) && !out.includes(id) && heroDef(id)) out.push(id); };
  const ev = currentEvent();
  for (const x of [].concat(safe(() => ev?.featured, null) || [])) add(x);
  for (const x of [].concat(safe(() => PG.featuredHeroes?.(), null) || [])) add(x);
  const key = isoWeekKey() + '|' + (ev?.id || '');
  if (out.length < n) {
    if (featCache.key !== key) {
      // the weekly event's class gets two spots (event missions favour that class)
      const evCls = ev?.cls ? (safe(() => HD.heroesByClass?.(ev.cls), null) || []).filter(hd => (hd?.rarity || 1) >= 4) : [];
      const rngE = seeded(hashStr('nl-featured-ev-' + key));
      const evPick = [];
      for (let i = 0; i < Math.min(2, evCls.length); i++) evPick.push(evCls[Math.floor(rngE() * evCls.length)].id);
      const all = (HD.HERO_LIST || []).filter(hd => (hd.rarity || 1) >= 4);
      const rng = seeded(hashStr('nl-featured-' + key));
      const pool = [];
      for (let i = 0; i < Math.min(24, all.length); i++) pool.push(all[Math.floor(rng() * all.length)].id);
      featCache = { key, pool: evPick.concat(pool) };
    }
    for (const id of featCache.pool) { if (out.length >= n) break; add(id); }
  }
  return out.slice(0, n);
}

// ------------------------------------------------------------------ home screen
const home = { el: null, cat: 'savas', focus: null, unsubs: [], introDone: false, timer: null, tagId: undefined };
function teamIds() { return (getS().team || []).filter(id => heroDef(id)); }
function teamPowerOf(ids) {
  const tp = safe(() => PG.teamPower?.(ids), null);
  if (typeof tp === 'number') return tp;
  return ids.reduce((a, id) => a + (safe(() => PG.power?.(id), 0) || 0), 0);
}
function starsHTML(n) { n = Math.max(0, Math.min(6, n || 0)); return `<span class="nl-stars">${'★'.repeat(n)}<span class="off">${'★'.repeat(6 - n)}</span></span>`; }
function playScreen() { return entryScreen(ENTRY.story) || 'story'; }

function openEntry(e) {
  if (e.action) { e.action(); return; }
  const lock = entryLock(e.id);
  if (lock) { toast('Kilitli: ' + lock, { type: 'err' }); sfx('ui_error'); return; }
  const scr = entryScreen(e);
  if (scr) go(scr);
}

function buildHome(container) {
  const el = h('div', { class: 'nl-home nl-drag' },
    h('div', { class: 'hm-player nl-panel', title: 'Ayarlar', onclick: () => openSettings() },
      h('div', { class: 'av' }), h('div', null, h('div', { class: 'nm' }, ''), h('div', { class: 'pw', html: ICONS.power + 'TAKIM GÜCÜ <b>0</b>' }))),
    h('button', { class: 'hm-event nl-hide', onclick: () => { if (screens().has('events')) openEntry(ENTRY.events); } }),
    h('nav', { class: 'hm-nav' },
      h('div', { class: 'hm-rail' }, NAV_GROUPS.map(g => {
        const b = h('button', { class: 'hm-cat', 'data-g': g.id, html: ICONS[g.icon] + `<span>${esc(g.name)}</span>` });
        b.addEventListener('click', () => { if (home.cat !== g.id) { home.cat = g.id; renderPanel(true); sfx('ui_click', { vol: 0.5 }); } });
        return b;
      })),
      h('div', { class: 'hm-panel nl-panel' }, h('div', { class: 'hm-ptitle' }), h('div', { class: 'hm-entries' }))),
    h('div', { class: 'hm-bottom' },
      h('div', { class: 'hm-herotag', onclick: () => { const id = home.focus || teamIds()[0]; if (id && screens().has('hero')) go('hero', { id }); } }),
      h('div', { class: 'hm-teamrow' },
        h('div', { class: 'hm-team nl-panel' }),
        h('button', { class: 'nl-btn gold big hm-play nl-shine', html: ICONS.play + '<span>SAVAŞ</span>', onclick: () => go(playScreen()) }))));
  container.appendChild(el);
  home.el = el;
}

function renderPanel(animate) {
  const el = home.el; if (!el) return;
  const g = NAV_GROUPS.find(x => x.id === home.cat) || NAV_GROUPS[0];
  const badges = navBadges();
  for (const b of el.querySelectorAll('.hm-cat')) {
    b.classList.toggle('active', b.dataset.g === g.id);
    const dot = b.querySelector('.nl-badge.dot'), want = badges.groups[b.dataset.g] && b.dataset.g !== g.id;
    if (want && !dot) b.appendChild(h('span', { class: 'nl-badge dot' }));
    if (!want && dot) dot.remove();
  }
  el.querySelector('.hm-ptitle').innerHTML = `${esc(g.name)}<small>${esc(g.sub || '')}</small>`;
  const box = el.querySelector('.hm-entries');
  const list = g.entries.filter(entryVisible);
  const sig = g.id + '|' + list.map(e => e.id).join(',');
  if (animate || box.dataset.sig !== sig) {
    box.innerHTML = ''; box.dataset.sig = sig;
    list.forEach((e, i) => {
      const b = h('button', { class: 'hm-entry ' + e.id + (e.wide ? ' wide' : '') + (animate ? ' enter' : ''), 'data-id': e.id, style: animate ? `animation-delay:${i * 0.035}s` : null },
        h('span', { class: 'ei', html: ICONS[e.icon] || '' }), h('span', { class: 'et' }, h('b', null, e.name), h('small', { class: 'sub' }, '')));
      b.addEventListener('click', () => openEntry(e));
      box.appendChild(b);
    });
  }
  for (const b of box.children) {
    const id = b.dataset.id, lock = entryLock(id);
    b.classList.toggle('locked', !!lock);
    b.querySelector('.sub').textContent = lock || entrySub(id);
    const lk = b.querySelector('.lk');
    if (lock && !lk) b.appendChild(h('span', { class: 'lk', html: ICONS.lock }));
    if (!lock && lk) lk.remove();
    const dot = b.querySelector('.nl-badge.dot');
    if (badges[id] && !dot) b.appendChild(h('span', { class: 'nl-badge dot' }));
    if (!badges[id] && dot) dot.remove();
  }
}

function renderEvent() {
  const box = home.el?.querySelector('.hm-event'); if (!box) return;
  const ev = currentEvent();
  if (!ev || !ev.name || !screens().has('events') || entryLock('events')) { box.classList.add('nl-hide'); return; }
  box.classList.remove('nl-hide');
  const col = ev.color || ev.colors?.a; if (col) box.style.setProperty('--ec', String(col));
  const isNew = eventIsNew();
  box.innerHTML = `<span class="ei">${ICONS.events}</span><span class="et"><i>ETKİNLİK · KALAN ${esc(leftText(eventEndsAt(ev) - Date.now()))}</i><b>${esc(ev.name)}</b>` +
    `<small>${esc(ev.theme || ev.subtitle || ev.desc || 'Özel görevler ve etkinlik mağazası')}</small></span>${isNew ? '<span class="nl-badge red">YENİ</span>' : ''}`;
}

function renderTag() {
  const tag = home.el?.querySelector('.hm-herotag'); if (!tag) return;
  const ids = teamIds();
  const id = home.focus || ids[0] || null;
  const S = getS();
  if (!id) { tag.innerHTML = ''; home.tagId = null; return; }
  const d = heroDef(id), hs = S.heroes?.[id];
  const owned = !!hs?.unlocked;
  const featured = !ids.includes(id);
  const rar = HD.RARITY?.[d?.rarity] || '';
  tag.innerHTML = (featured ? `<span class="fc">ÖNE ÇIKAN${rar ? ' · ' + esc(rar.toLocaleUpperCase('tr-TR')) : ''}</span>` : `<div class="ht">${esc(d?.title || '')}</div>`) +
    `<div class="hn">${esc(d?.name || id)}</div>` +
    (owned ? `<div class="hs">${starsHTML(hs.stars || 1)}</div><div class="hl">SV. ${hs.level || 1} · GÜÇ ${fmt(safe(() => PG.power?.(id), 0) || 0)}</div>`
      : `<div class="hl">${featured ? 'Çağrı Kapısı ve görevlerden parça topla' : ''}</div>`);
  if (home.tagId !== id) { tag.classList.remove('swap'); void tag.offsetWidth; tag.classList.add('swap'); home.tagId = id; }
  for (const p of home.el.querySelectorAll('.hm-team .pt[data-id]')) p.classList.toggle('sel', p.dataset.id === id);
}

function refreshHome() {
  const el = home.el; if (!el || !el.isConnected) return;
  const S = getS();
  const ids = teamIds();
  el.querySelector('.hm-player .nm').textContent = S.name || 'Komutan';
  el.querySelector('.hm-player .av').innerHTML = ids[0] ? heroArt(ids[0], S.heroes?.[ids[0]]?.costume) : '';
  el.querySelector('.hm-player .pw b').textContent = fmt(teamPowerOf(ids));
  renderPanel(false);
  renderEvent();
  // team strip
  const team = el.querySelector('.hm-team'); team.innerHTML = '';
  for (let i = 0; i < 3; i++) {
    const id = ids[i];
    if (id) {
      const p = h('div', { class: 'pt', 'data-id': id, title: heroDef(id)?.name || id,
        html: heroArt(id, S.heroes?.[id]?.costume) + `<span class="lv">Sv.${S.heroes?.[id]?.level || 1}</span>` });
      p.addEventListener('click', () => { home.focus = id; safe(() => showcase.focus?.(id)); renderTag(); });
      team.appendChild(p);
    } else {
      const p = h('div', { class: 'pt empty', html: ICONS.plus }); p.addEventListener('click', pickTeamFlow); team.appendChild(p);
    }
  }
  team.appendChild(h('button', { class: 'nl-btn small', html: ICONS.team + '<span>Takım</span>', onclick: pickTeamFlow }));
  renderTag();
}
function scheduleHomeRefresh(withShowcase) {
  if (!home.el) return;
  if (withShowcase) home.wantShowcase = true;
  if (home.timer) return;
  home.timer = setTimeout(() => {
    home.timer = null;
    if (!home.el?.isConnected) return;
    refreshHome();
    if (home.wantShowcase) { home.wantShowcase = false; syncShowcase(); }
  }, 60);
}

function syncShowcase() {
  if (nav.cur?.name !== 'home' || nav.inBattle || globalThis.__NL_DEV_SCENE) return;
  const ids = teamIds();
  try {
    showcase.setMode('home');
    const S = getS();
    const list = ids.map(id => ({ id, costume: S.heroes?.[id]?.costume || 'base', role: 'team' }))
      .concat(featuredIds(4, ids).map(id => ({ id, costume: S.heroes?.[id]?.unlocked ? (S.heroes[id].costume || 'base') : 'base', role: 'featured' })));
    if (typeof showcase.setLineup === 'function') showcase.setLineup(list);
    else showcase.setHero(ids[0] || null, S.heroes?.[ids[0]]?.costume);
  } catch (e) { console.warn('[shell] showcase', e); }
}

async function pickTeamFlow() {
  let M = null;
  try { M = await import('./meta.js'); } catch (e) { M = null; }
  if (typeof M?.pickTeam !== 'function') { go('collection'); return; }
  const ids = await M.pickTeam({ current: teamIds(), title: 'Takımını Seç', min: 1, max: 3, startText: 'Kaydet' });
  if (Array.isArray(ids) && ids.length) {
    if (!safe(() => PG.setTeam?.(ids.slice(0, 3)), false)) getS().team = ids.slice(0, 3);
    save();
    home.focus = ids[0]; syncShowcase(); refreshHome(); safe(() => showcase.focus?.(ids[0])); toast('Takım güncellendi');
  }
}

function playIntro() {
  const el = home.el;
  if (!el || !el.isConnected || home.introDone || nav.cur?.name !== 'home' || nav.inBattle) { el?.classList.remove('intro'); return; }
  home.introDone = true;
  const ms = safe(() => showcase.intro?.(), 0) || 3600;
  const logoS = safe(() => P.logoSVG?.(), '');
  const logo = logoS ? art(logoS) : '<div class="nl-logo-txt"><span class="a">NOVA LEJYON</span><span class="b">ÇOKLU EVREN</span></div>';
  const ov = h('div', { class: 'hm-intro' }, h('div', { class: 'lg', html: logo }), h('div', { class: 'tg' }, 'KAHRAMANLAR TOPLANIYOR'), h('div', { class: 'sk' }, 'GEÇMEK İÇİN DOKUN'));
  el.classList.add('intro'); el.appendChild(ov);
  topBar.show(false);
  sfx('whoosh', { vol: 0.6 });
  let ended = false;
  const end = () => {
    if (ended) return; ended = true;
    el.classList.remove('intro'); ov.classList.add('out'); setTimeout(() => ov.remove(), 800);
    if (nav.cur?.name === 'home') topBar.show(nav.cur.def.topBar !== false);
    setTimeout(maybeLogin, 600);
  };
  const tm = setTimeout(end, Math.min(ms, 3400));
  ov.addEventListener('click', () => { clearTimeout(tm); safe(() => showcase.skipIntro?.()); end(); });
  home.introEnd = () => { clearTimeout(tm); end(); };
}

registerScreen('home', {
  title: '', bg: 'home',
  mount(container) {
    buildHome(container);
    syncShowcase(); refreshHome(); renderPanel(true);
    home.focus = safe(() => showcase.focused, null);
    const r = () => scheduleHomeRefresh(false);
    const rs = () => scheduleHomeRefresh(true);
    home.unsubs = ['currency', 'inventory', 'heroChanged', 'missions', 'loginClaimed', 'profile', 'battleEnd', 'achievementDone', 'achievementClaimed', 'achievements', 'eventChanged'].map(n => on(n, r))
      .concat(['heroUnlocked', 'team', 'teamChanged', 'loaded', 'reset', 'newGame', 'costumeChanged'].map(n => on(n, rs)));
    const off = safe(() => showcase.onFocus?.((id) => { home.focus = id || null; renderTag(); }), null);
    if (typeof off === 'function') home.unsubs.push(off);
    // event banner countdown
    const iv = setInterval(() => { if (home.el?.isConnected) renderEvent(); }, 30000);
    home.unsubs.push(() => clearInterval(iv));
    if (!home.introDone && !splashDone) home.el.classList.add('intro'); // hidden behind the splash, revealed by the intro
    if (splashDone && !home.introDone && !nav.inBattle) setTimeout(playIntro, 60);
    else setTimeout(maybeLogin, 350);
  },
  unmount() {
    home.introEnd?.(); home.introEnd = null;
    home.unsubs.forEach(u => { try { u(); } catch { /* */ } }); home.unsubs = [];
    if (home.timer) { clearTimeout(home.timer); home.timer = null; }
    home.el = null;
  },
});
// ------------------------------------------------------------------ splash
const TIPS = ['Kahraman parçalarını topla, yeni kahramanların kilidini aç.', 'Kostümler sadece görünüm değil: bonus güç de verir!',
  'Takımında 3 kahraman olsun; savaşta anında değiştir.', 'Dünya Bossu her gün 3 deneme hakkı verir.', 'Kaçınma ile özel saldırılardan sıyrıl.'];
function showSplash() {
  const P_logo = safe(() => P.logoSVG?.(), '');
  const logo = P_logo ? art(P_logo) : '<div class="nl-logo-txt"><span class="a">NOVA LEJYON</span><span class="b">ÇOKLU EVREN</span></div>';
  const sp = h('div', { class: 'nl-splash' },
    h('div', { class: 'rays' }), h('div', { class: 'ringa' }), h('div', { class: 'ringb' }),
    h('div', { class: 'logo', html: logo }),
    h('div', { class: 'load' }, h('div', { class: 'nl-bar gold' }, h('div', { class: 'fill' })), h('div', { class: 'tip' }, TIPS[Math.floor(Math.random() * TIPS.length)])),
    h('div', { class: 'tap' }, 'DOKUN VE BAŞLA'),
    h('div', { class: 'foot' }, 'Özgün bir kahraman evreni · Çevrimdışı oynanabilir'));
  ui.root.appendChild(sp); ui.splash = sp;
  const fill = sp.querySelector('.fill');
  let p = 0;
  const steps = [() => showcase.init(), () => syncShowcase(), () => loadPeers(), () => {}];
  let i = 0;
  const tick = () => {
    if (i < steps.length) { try { steps[i](); } catch (e) { console.warn(e); } i++; }
    p = Math.min(100, p + 9 + Math.random() * 16); fill.style.width = p + '%';
    if (p < 100) setTimeout(tick, 90 + Math.random() * 120);
    else setTimeout(() => sp.classList.add('ready'), 200);
  };
  setTimeout(tick, 250);
  const start = () => {
    if (!sp.classList.contains('ready') || splashDone) return;
    splashDone = true;
    try { audio()?.init?.(); applySettings(); audio()?.music?.('menu'); } catch (e) { console.warn(e); }
    sfx('ui_open');
    sp.classList.add('out'); setTimeout(() => sp.remove(), 650);
    emit('appReady');
    if (nav.cur?.name === 'home' && !home.introDone) setTimeout(playIntro, 250);
    else setTimeout(maybeLogin, 500);
  };
  sp.addEventListener('click', start);
  const key = (e) => { if (!sp.isConnected || splashDone) return window.removeEventListener('keydown', key); if (e.key === 'Enter' || e.key === ' ') start(); };
  window.addEventListener('keydown', key);
}

// ------------------------------------------------------------------ startApp
export function startApp() {
  if (started || !hasDOM()) return;
  started = true;
  document.documentElement.lang = 'tr';
  injectCSS(THEME_CSS); injectCSS(SHELL_CSS);
  let root = document.getElementById('ui');
  if (!root) { root = document.createElement('div'); root.id = 'ui'; document.body.appendChild(root); }
  ui.root = root;
  ui.app = h('div', { class: 'nl-app' });
  ui.stage = h('div', { class: 'nl-stage' });
  ui.top = topBar.build();
  ui.app.append(ui.stage, ui.top);
  ui.modals = h('div', { class: 'nl-modals' });
  ui.toasts = h('div', { class: 'nl-toasts' });
  root.append(ui.app, ui.modals, ui.toasts);

  applySettings();
  try { showcase.init(); } catch (e) { console.warn('[shell] showcase init', e); }

  // UI click sounds
  root.addEventListener('click', (e) => { if (e.target.closest?.('.nl-btn,.nl-tab,.nl-card,.nl-seg>button,.hm-entry,.hm-event')) sfx('ui_click', { vol: 0.6 }); }, true);

  // v2 peers (modes lock rules, achievements badges, weekly event) — loaded lazily, refresh home when ready
  loadPeers();
  on('renderPreset', (d) => { if (d?.preset) safe(() => showcase.setQuality?.(d.preset)); });
  on('achievementDone', (d) => { toast('BAŞARIM: ' + achName(d), { type: 'gold', time: 3200 }); sfx('unlock', { vol: 0.7 }); });
  on('screen', (d) => {
    if (d?.name !== 'events') return;
    const ev = currentEvent(); const S = getS();
    if (ev?.id && S.flags?.seenEvent !== ev.id) { S.flags = S.flags || {}; S.flags.seenEvent = ev.id; saveSoon(); }
  });

  // currency / top bar
  topBar.refresh();
  for (const n of ['currency', 'loaded', 'reset', 'inventory']) on(n, () => topBar.refresh());
  setInterval(() => topBar.refresh(), 1000);

  // battles hide the menu layer
  on('battleStart', () => { nav.inBattle = true; ui.app.classList.add('battle'); });
  on('battleEnd', () => {
    nav.inBattle = false; ui.app.classList.remove('battle');
    if (nav.cur && nav.cur.def.bg !== 'none') { try { showcase.show(true); } catch {} }
    try { audio()?.music?.('menu'); } catch {}
    topBar.refresh();
  });

  // Android back button / browser back → back()
  try {
    history.replaceState({ nl: 'base' }, '');
    history.pushState({ nl: 'trap' }, '');
    window.addEventListener('popstate', () => { history.pushState({ nl: 'trap' }, ''); handleBack(); });
  } catch (e) { console.warn('[shell] history', e); }
  window.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape' || nav.inBattle || e.defaultPrevented) return;
    if (ui.splash?.isConnected && !splashDone) return;
    handleBack();
  });

  const target = nav.pending && screens().has(nav.pending.name) ? nav.pending : { name: 'home', params: {} };
  nav.pending = null;
  go(target.name, target.params);
  showSplash();
}

function handleBack() {
  if (nav.inBattle) {
    if (modalStack.length) return back();
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', code: 'Escape', bubbles: true }));
    emit('uiBack');
    return;
  }
  back();
}
