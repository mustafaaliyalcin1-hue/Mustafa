// NOVA LEJYON — app shell (agent ui-shell).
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
import { injectCSS, h } from './dom.js';
import { THEME_CSS } from './theme.js';
import { showcase } from './showcase.js';
import { on, emit } from '../core/events.js';
import { getS, save, saveSoon, reset } from '../core/save.js';
import { fmt, dayKey } from '../core/util.js';
import { R, setQuality } from '../core/render.js';
import * as AU from '../audio/audio.js';
import * as PG from '../meta/progression.js';
import * as P from './portraits.js';
import * as HD from '../data/heroes.js';

export { showcase };

// ------------------------------------------------------------------ helpers
// `var` on purpose: other modules may call registerScreen() while this module is still evaluating (import cycles).
var SCREENS;
const screens = () => SCREENS || (SCREENS = new Map());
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
  display:flex;align-items:center;gap:6px;pointer-events:auto;background:linear-gradient(180deg,rgba(3,6,14,.92),rgba(3,6,14,.55) 70%,rgba(3,6,14,0));
  transition:transform .25s,opacity .25s}
.nl-topbar.hidden{transform:translateY(-100%);opacity:0;pointer-events:none}
.nl-topbar .tb-nav{display:flex;gap:4px;flex:none}
.nl-topbar .tb-title{flex:1;min-width:0;overflow:hidden;white-space:nowrap;text-overflow:ellipsis;font:800 20px/1 var(--nl-font);letter-spacing:.08em;text-transform:uppercase;
  color:#fff;text-shadow:0 0 14px rgba(56,225,255,.5);padding-left:4px}
.nl-topbar .tb-title small{display:block;font:600 11px/1.2 var(--nl-body);letter-spacing:.12em;color:var(--nl-cyan)}
.nl-topbar .tb-logo{font:900 20px/1 var(--nl-font);letter-spacing:.14em;background:linear-gradient(180deg,#fff,#7fe9ff 55%,#ffc94a);-webkit-background-clip:text;background-clip:text;color:transparent}
.nl-topbar .tb-chips{display:flex;gap:6px;flex:none;align-items:center}
.tb-chip{position:relative;display:flex;align-items:center;gap:4px;height:34px;padding:0 2px 0 4px;min-width:92px;
  background:linear-gradient(180deg,rgba(14,26,50,.95),rgba(6,12,26,.95));box-shadow:inset 0 0 0 1px rgba(80,200,255,.35);
  clip-path:polygon(8px 0,100% 0,100% calc(100% - 8px),calc(100% - 8px) 100%,0 100%,0 8px)}
.tb-chip .ic{width:22px;height:22px;flex:none}.tb-chip .ic svg{width:100%;height:100%}
.tb-chip .val{flex:1;display:flex;flex-direction:column;justify-content:center;font:700 15px/1 var(--nl-font);letter-spacing:.03em;text-align:right;padding-right:2px;transition:color .3s}
.tb-chip .val small{font:600 9.5px/1.1 var(--nl-body);color:var(--nl-green);letter-spacing:.04em}
.tb-chip.bump .val{color:var(--nl-gold);animation:nlBump .45s ease}
@keyframes nlBump{40%{transform:scale(1.18)}}
.tb-chip .add{width:26px;height:26px;flex:none;border:0;padding:4px;cursor:pointer;color:#021018;background:linear-gradient(180deg,#43e8ff,#0b9fd6);
  clip-path:polygon(5px 0,100% 0,100% calc(100% - 5px),calc(100% - 5px) 100%,0 100%,0 5px)}
.tb-chip .add svg{width:100%;height:100%}
@media (max-width:620px){.nl-topbar .tb-title{font-size:16px}.tb-chip{min-width:0}.tb-chip .val{font-size:13px}.tb-chip .ic{width:18px;height:18px}.nl-topbar .tb-logo{font-size:15px}}
@media (max-width:460px){.nl-topbar .tb-title:not(.logo){display:none}.nl-topbar .tb-chips{flex:1;justify-content:flex-end;gap:4px}.tb-chip .add{width:22px;height:22px}}

/* toasts */
.nl-toasts{position:absolute;left:50%;top:calc(var(--nl-top) + 6px);transform:translateX(-50%);z-index:80;display:flex;flex-direction:column;align-items:center;gap:6px;pointer-events:none;width:min(92vw,460px)}
.nl-toast{padding:10px 18px;font:700 15px/1.25 var(--nl-font);letter-spacing:.04em;text-align:center;color:#fff;background:linear-gradient(90deg,rgba(6,20,40,.95),rgba(12,40,70,.95),rgba(6,20,40,.95));
  box-shadow:inset 0 0 0 1px rgba(56,225,255,.6),0 6px 22px rgba(0,0,0,.5);clip-path:polygon(10px 0,calc(100% - 10px) 0,100% 50%,calc(100% - 10px) 100%,10px 100%,0 50%);
  animation:nlToastIn .25s cubic-bezier(.2,1.4,.4,1) both}
.nl-toast.err{box-shadow:inset 0 0 0 1px rgba(255,77,94,.8);color:#ffd5da}.nl-toast.gold{box-shadow:inset 0 0 0 1px rgba(255,201,74,.85);color:#ffe7a6}
.nl-toast.out{animation:nlToastOut .3s ease forwards}
@keyframes nlToastIn{from{opacity:0;transform:translateY(-12px) scale(.9)}}@keyframes nlToastOut{to{opacity:0;transform:translateY(-10px)}}
.nl-modals{position:absolute;inset:0;z-index:60;pointer-events:none}
.nl-modal .x{flex:none}

/* rewards */
.nl-rewards{display:flex;flex-wrap:wrap;gap:10px;justify-content:center;padding:6px 0 4px}
.nl-rw{width:84px;display:flex;flex-direction:column;align-items:center;gap:4px;animation:nlRw .45s cubic-bezier(.2,1.5,.4,1) both}
.nl-rw .box{position:relative;width:72px;height:72px;display:flex;align-items:center;justify-content:center;overflow:hidden;
  background:radial-gradient(circle at 50% 35%,rgba(56,225,255,.28),rgba(8,14,30,.95) 70%);box-shadow:inset 0 0 0 1px rgba(80,200,255,.55),0 0 16px rgba(56,225,255,.2);
  clip-path:polygon(9px 0,100% 0,100% calc(100% - 9px),calc(100% - 9px) 100%,0 100%,0 9px)}
.nl-rw.shard .box{background:radial-gradient(circle at 50% 35%,rgba(167,139,250,.4),rgba(8,14,30,.95) 70%);box-shadow:inset 0 0 0 1px rgba(192,132,252,.8),0 0 16px rgba(167,139,250,.35)}
.nl-rw .box>svg,.nl-rw .box>.ic{width:44px;height:44px}.nl-rw .box>.nl-art{width:100%;height:100%}
.nl-rw .amt{position:absolute;right:4px;bottom:2px;font:800 15px/1 var(--nl-font);color:#fff;text-shadow:0 0 4px #000,0 1px 2px #000}
.nl-rw .shardtag{position:absolute;left:3px;top:3px;width:16px;height:16px;background:linear-gradient(135deg,#e9d5ff,#a855f7);clip-path:polygon(50% 0,100% 50%,50% 100%,0 50%)}
.nl-rw .nm{font:600 11.5px/1.15 var(--nl-body);text-align:center;color:var(--nl-dim);max-width:84px}
@keyframes nlRw{from{opacity:0;transform:scale(.3) rotate(-12deg)}}
.nl-reward-burst{position:relative}
.nl-reward-burst::before{content:'';position:absolute;left:50%;top:50%;width:420px;height:420px;margin:-210px 0 0 -210px;z-index:-1;pointer-events:none;
  background:repeating-conic-gradient(rgba(255,201,74,.09) 0 10deg,transparent 10deg 20deg);border-radius:50%;animation:nlSpin 14s linear infinite;
  -webkit-mask:radial-gradient(circle,#000 30%,transparent 70%);mask:radial-gradient(circle,#000 30%,transparent 70%)}
@keyframes nlSpin{to{transform:rotate(360deg)}}

/* login calendar */
.nl-login{display:grid;grid-template-columns:repeat(7,1fr);gap:6px}
.nl-login .d{position:relative;display:flex;flex-direction:column;align-items:center;gap:3px;padding:6px 2px;background:rgba(10,20,40,.9);
  box-shadow:inset 0 0 0 1px rgba(80,200,255,.25);clip-path:polygon(6px 0,100% 0,100% calc(100% - 6px),calc(100% - 6px) 100%,0 100%,0 6px)}
.nl-login .d b{font:700 11px/1 var(--nl-font);letter-spacing:.06em;color:var(--nl-dim)}
.nl-login .d .ic{width:30px;height:30px;display:flex}.nl-login .d .ic>*{width:100%;height:100%}
.nl-login .d span{font:700 12px/1 var(--nl-font)}
.nl-login .d.past{opacity:.5}.nl-login .d.past::after{content:'✓';position:absolute;inset:0;display:flex;align-items:center;justify-content:center;font-size:30px;color:var(--nl-green);text-shadow:0 0 8px #000}
.nl-login .d.today{box-shadow:inset 0 0 0 2px var(--nl-gold),0 0 16px rgba(255,201,74,.5);background:rgba(60,40,5,.9)}
.nl-login .d.today b{color:var(--nl-gold)}
@media (max-width:420px){.nl-login{grid-template-columns:repeat(4,1fr)}}

/* settings */
.nl-set{display:flex;flex-direction:column;gap:12px}
.nl-set .row{display:flex;align-items:center;gap:12px;min-height:44px}
.nl-set .row>label:first-child,.nl-set .row>.lb{flex:0 0 112px;font:700 14px/1.1 var(--nl-font);letter-spacing:.05em;text-transform:uppercase;color:var(--nl-dim)}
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
.nl-splash .tap{position:relative;z-index:1;font:800 clamp(18px,4.5vw,26px)/1 var(--nl-font);letter-spacing:.35em;color:#fff;text-shadow:0 0 16px var(--nl-cyan);animation:nlTap 1.4s ease-in-out infinite;opacity:0}
.nl-splash.ready .tap{opacity:1}.nl-splash.ready .load{display:none}
@keyframes nlTap{50%{opacity:.35;transform:scale(.97)}}
.nl-splash .foot{position:absolute;bottom:calc(12px + var(--nl-sb));font-size:11px;color:#55657f;letter-spacing:.08em}

/* home */
.nl-home{position:absolute;inset:0;padding:calc(var(--nl-top) + 4px) calc(10px + var(--nl-sr)) calc(10px + var(--nl-sb)) calc(10px + var(--nl-sl))}
.hm-player{position:absolute;left:calc(10px + var(--nl-sl));top:calc(var(--nl-top) + 2px);width:min(40vw,430px);display:flex;align-items:center;gap:10px;padding:7px 12px 7px 8px;cursor:pointer}
.hm-player .av{width:46px;height:46px;flex:none;overflow:hidden;background:#0a1630;box-shadow:inset 0 0 0 1px var(--nl-cyan);clip-path:polygon(7px 0,100% 0,100% calc(100% - 7px),calc(100% - 7px) 100%,0 100%,0 7px)}
.hm-player .nm{font:800 18px/1 var(--nl-font);letter-spacing:.05em;text-transform:uppercase}
.hm-player .pw{display:flex;align-items:center;gap:4px;margin-top:4px;font:700 13px/1 var(--nl-font);color:var(--nl-gold);letter-spacing:.06em}
.hm-player .pw svg{width:14px;height:14px;color:var(--nl-gold)}
.hm-player .pw b{font-size:17px;color:#fff;text-shadow:0 0 10px rgba(255,201,74,.6)}
.hm-tiles{display:contents}
.hm-modes{position:absolute;left:calc(10px + var(--nl-sl));top:calc(var(--nl-top) + 70px);bottom:calc(10px + var(--nl-sb));width:min(40vw,430px);
  display:grid;grid-template-columns:1fr 1fr;grid-auto-rows:1fr;gap:8px}
.hm-tile{position:relative;display:flex;align-items:center;gap:10px;padding:8px 10px;cursor:pointer;overflow:hidden;color:var(--nl-text);text-align:left;border:0;
  background:linear-gradient(135deg,rgba(24,46,86,.94),rgba(6,12,26,.94));box-shadow:inset 0 0 0 1px rgba(80,200,255,.35);
  clip-path:polygon(12px 0,100% 0,100% calc(100% - 12px),calc(100% - 12px) 100%,0 100%,0 12px);transition:transform .1s,box-shadow .15s,filter .15s;font:inherit;-webkit-tap-highlight-color:transparent}
.hm-tile::before{content:'';position:absolute;right:-20%;top:-60%;width:70%;height:220%;background:radial-gradient(closest-side,var(--tc,rgba(56,225,255,.22)),transparent);pointer-events:none}
.hm-tile:hover{box-shadow:inset 0 0 0 1px rgba(120,230,255,.85),inset 0 0 26px rgba(56,225,255,.18)}
.hm-tile:active{transform:scale(.97)}
.hm-tile .ti{position:relative;width:42px;height:42px;flex:none;color:var(--tcol,var(--nl-cyan));filter:drop-shadow(0 0 8px currentColor)}
.hm-tile .ti svg{width:100%;height:100%}
.hm-tile .tl{position:relative;min-width:0;display:flex;flex-direction:column;gap:3px}
.hm-tile .tl b{font:800 17px/1 var(--nl-font);letter-spacing:.06em;text-transform:uppercase;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.hm-tile .tl small{font:600 11.5px/1.1 var(--nl-body);color:var(--nl-dim);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.hm-tile.locked{filter:saturate(.2) brightness(.7)}
.hm-tile .lk{position:absolute;left:0;right:0;bottom:0;top:auto;display:flex;align-items:center;justify-content:flex-end;gap:6px;padding:8px 10px;background:linear-gradient(180deg,transparent,rgba(0,0,0,.65));
  font:700 11px/1.1 var(--nl-font);color:#cbd5e1;letter-spacing:.05em;text-align:right}
.hm-tile .lk svg{width:20px;height:20px;flex:none}
.hm-tile.story{--tcol:#ffc94a;--tc:rgba(255,201,74,.25)}.hm-tile.worldboss{--tcol:#ff5a6a;--tc:rgba(255,77,94,.25)}.hm-tile.tower{--tcol:#7dd3fc}
.hm-tile.arena{--tcol:#fb923c;--tc:rgba(251,146,60,.22)}.hm-tile.multiverse{--tcol:#c084fc;--tc:rgba(192,132,252,.25)}.hm-tile.daily{--tcol:#3ee08f;--tc:rgba(62,224,143,.2)}
.hm-meta{position:absolute;right:calc(10px + var(--nl-sr));top:calc(var(--nl-top) + 2px);bottom:calc(80px + var(--nl-sb));display:grid;grid-auto-rows:1fr;gap:6px;width:92px}
.hm-mb{position:relative;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:3px;padding:4px;border:0;cursor:pointer;color:var(--nl-text);font:inherit;
  background:linear-gradient(180deg,rgba(20,38,72,.92),rgba(6,12,26,.92));box-shadow:inset 0 0 0 1px rgba(80,200,255,.35);
  clip-path:polygon(9px 0,100% 0,100% calc(100% - 9px),calc(100% - 9px) 100%,0 100%,0 9px);transition:transform .1s,box-shadow .15s;-webkit-tap-highlight-color:transparent;min-height:44px}
.hm-mb:hover{box-shadow:inset 0 0 0 1px rgba(120,230,255,.85)}.hm-mb:active{transform:scale(.95)}
.hm-mb svg{width:26px;height:26px;color:var(--nl-cyan);filter:drop-shadow(0 0 6px rgba(56,225,255,.6))}
.hm-mb span{font:700 10px/1 var(--nl-font);letter-spacing:0;text-transform:uppercase;white-space:nowrap}
.hm-mb.shop svg{color:var(--nl-gold);filter:drop-shadow(0 0 6px rgba(255,201,74,.6))}
@media (orientation:landscape) and (max-height:520px){.hm-meta{grid-template-columns:1fr 1fr;width:128px}.hm-mb span{font-size:9.5px}.hm-mb svg{width:22px;height:22px}}
.hm-bottom{position:absolute;left:calc(min(40vw,430px) + 24px + var(--nl-sl));right:calc(10px + var(--nl-sr));bottom:calc(10px + var(--nl-sb));display:flex;flex-direction:column;gap:8px;pointer-events:none}
.hm-bottom>*{pointer-events:auto}
.hm-herotag{align-self:center;display:flex;flex-direction:column;align-items:center;gap:2px;padding:4px 14px;text-align:center;cursor:pointer;margin-right:60px}
.hm-herotag .hn{font:900 22px/1 var(--nl-font);letter-spacing:.08em;text-transform:uppercase;color:#fff;text-shadow:0 0 16px rgba(56,225,255,.7),0 2px 4px #000}
.hm-herotag .ht{font:600 12px/1.1 var(--nl-body);color:var(--nl-cyan);letter-spacing:.1em;text-shadow:0 1px 3px #000}
.hm-herotag .hs{font-size:13px}.hm-herotag .hl{font:700 12px var(--nl-font);color:var(--nl-dim);text-shadow:0 1px 3px #000}
.hm-teamrow{display:flex;align-items:flex-end;gap:8px;justify-content:flex-end}
.hm-team{display:flex;align-items:center;gap:6px;padding:6px 8px}
.hm-team .pt{position:relative;width:48px;height:48px;flex:none;overflow:hidden;cursor:pointer;background:#0a1630;box-shadow:inset 0 0 0 1px rgba(80,200,255,.45);
  clip-path:polygon(7px 0,100% 0,100% calc(100% - 7px),calc(100% - 7px) 100%,0 100%,0 7px);transition:transform .1s}
.hm-team .pt.sel{box-shadow:inset 0 0 0 2px var(--nl-gold),0 0 12px rgba(255,201,74,.6)}
.hm-team .pt.empty{display:flex;align-items:center;justify-content:center;color:var(--nl-dim)}
.hm-team .pt.empty svg{width:22px;height:22px}
.hm-team .pt .lv{position:absolute;left:0;right:0;bottom:0;font:700 10px/1.3 var(--nl-font);text-align:center;background:rgba(0,0,0,.65)}
.hm-team .nl-btn{min-height:48px}
.hm-play{min-width:150px}
.hm-play svg{width:22px;height:22px}

@media (orientation:portrait){
  .nl-home{display:flex;flex-direction:column;gap:8px}
  .hm-player{position:relative;left:auto;top:auto;width:auto;order:1;flex:none}
  .hm-bottom{position:relative;left:auto;right:auto;bottom:auto;order:2;margin-top:auto;flex:none}
  .hm-herotag{margin-right:0}
  .hm-teamrow{justify-content:space-between}
  .hm-team{flex:1;justify-content:flex-start}
  .hm-play{min-width:0;flex:none;padding:8px 16px}
  .hm-tiles{display:grid;order:3;grid-template-columns:repeat(4,1fr);gap:6px;flex:none}
  .hm-modes,.hm-meta{display:contents}
  .hm-tile{flex-direction:column;justify-content:center;gap:4px;padding:8px 4px;min-height:74px;text-align:center}
  .hm-tile .ti{width:32px;height:32px}
  .hm-tile .tl{align-items:center}.hm-tile .tl b{font-size:12.5px;white-space:normal;line-height:1.05}.hm-tile .tl small{display:none}
  .hm-tile .lk{justify-content:center;flex-direction:column;padding:0 2px;background:rgba(0,0,0,.55);font-size:10px;text-align:center}
  .hm-mb{min-height:60px}.hm-mb span{font-size:11px;white-space:normal;text-align:center;line-height:1.05}
}
@media (orientation:portrait) and (max-height:700px){.hm-tile{min-height:62px}.hm-mb{min-height:52px}.hm-team .pt{width:42px;height:42px}}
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
function applySettings() {
  const st = getS().settings || {};
  try { audio()?.setVolume?.(st.sfx ?? 0.8, st.music ?? 0.5); } catch {}
  applyQuality(st.quality || 'auto');
}
function applyQuality(q) {
  const mobile = typeof navigator !== 'undefined' && /Android|iPhone|iPad|Mobile/i.test(navigator.userAgent);
  const real = q === 'auto' ? (mobile ? 'medium' : 'high') : q;
  try { setQuality(real); } catch (e) { console.warn(e); }
  if (R.scene === showcase.scene) { try { showcase.show(true); } catch {} }
}

function openSettings() {
  const S = getS(); S.settings = S.settings || {};
  const st = S.settings;
  const slider = (key, label) => {
    const v = h('span', { class: 'v' }, String(Math.round((st[key] ?? 0.5) * 100)));
    const inp = h('input', { class: 'nl-range', type: 'range', min: '0', max: '100', value: String(Math.round((st[key] ?? 0.5) * 100)) });
    let lastSfx = 0;
    inp.addEventListener('input', () => {
      st[key] = +inp.value / 100; v.textContent = inp.value;
      try { audio()?.setVolume?.(st.sfx ?? 0.8, st.music ?? 0.5); } catch {}
      if (key === 'sfx' && performance.now() - lastSfx > 150) { lastSfx = performance.now(); sfx('ui_click'); }
      saveSoon();
    });
    return h('div', { class: 'row' }, h('label', null, label), inp, v);
  };
  const qualities = [['auto', 'Oto'], ['low', 'Düşük'], ['medium', 'Orta'], ['high', 'Yüksek']];
  const seg = h('div', { class: 'nl-seg' });
  for (const [q, label] of qualities) {
    const b = h('button', { class: (st.quality || 'auto') === q ? 'active' : '' }, label);
    b.addEventListener('click', () => {
      st.quality = q; [...seg.children].forEach(x => x.classList.toggle('active', x === b));
      applyQuality(q); save(); toast('Grafik kalitesi: ' + label);
    });
    seg.appendChild(b);
  }
  const shake = h('input', { type: 'checkbox' }); shake.checked = st.shake !== false;
  shake.addEventListener('change', () => { st.shake = shake.checked; save(); });
  const name = h('input', { class: 'nl-input', maxlength: '16', value: S.name || 'Komutan', placeholder: 'Komutan adı' });
  const commitName = () => { const n = name.value.trim().slice(0, 16) || 'Komutan'; if (n !== getS().name) { getS().name = n; save(); emit('profile', { name: n }); toast('Ad kaydedildi'); } };
  name.addEventListener('change', commitName);
  name.addEventListener('keydown', (e) => { if (e.key === 'Enter') name.blur(); });
  const canFull = hasDOM() && !!document.documentElement.requestFullscreen;
  const node = h('div', { class: 'nl-set' },
    h('div', { class: 'row' }, h('label', null, 'Komutan'), name),
    h('hr'),
    slider('sfx', 'Efekt sesi'),
    slider('music', 'Müzik'),
    h('hr'),
    h('div', { class: 'row' }, h('span', { class: 'lb' }, 'Grafik'), seg),
    h('div', { class: 'row' }, h('span', { class: 'lb' }, 'Kamera sarsıntısı'), h('label', { class: 'nl-toggle' }, shake, h('span'))),
    canFull ? h('div', { class: 'row' }, h('span', { class: 'lb' }, 'Ekran'),
      h('button', { class: 'nl-btn small', html: ICONS.fullscreen + '<span>Tam ekran</span>', onclick: toggleFullscreen })) : null,
    h('hr'),
    h('div', { class: 'row' }, h('span', { class: 'lb' }, 'Kayıt'),
      h('button', { class: 'nl-btn small danger', onclick: resetSave }, 'Kaydı sıfırla')),
    h('div', { class: 'ver' }, 'NOVA LEJYON: Çoklu Evren · Sürüm 1.0 · İlerleme bu cihazda otomatik kaydedilir'));
  modal({ title: 'Ayarlar', node, buttons: [{ text: 'Kapat', primary: true, onClick: commitName }], onClose: () => { commitName(); save(); } });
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
  if (!splashDone || nav.cur?.name !== 'home' || modalStack.length) return;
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

// ------------------------------------------------------------------ home screen
const MODE_TILES = [
  { id: 'story', name: 'Hikâye', icon: 'story', req: null },
  { id: 'worldboss', name: 'Dünya Bossu', icon: 'worldboss', req: '1-8' },
  { id: 'tower', name: 'Sonsuz Kule', icon: 'tower', req: '1-4' },
  { id: 'arena', name: 'Arena', icon: 'arena', req: '1-6' },
  { id: 'multiverse', name: 'Çoklu Evren', icon: 'multiverse', req: '2-4' },
  { id: 'daily', name: 'Günlük Operasyon', icon: 'daily', req: '1-2' },
];
const META_TILES = [
  { id: 'collection', name: 'Kahramanlar', icon: 'collection' },
  { id: 'costumes', name: 'Kostümler', icon: 'costumes' },
  { id: 'lab', name: 'Laboratuvar', icon: 'lab' },
  { id: 'inventory', name: 'Envanter', icon: 'inventory' },
  { id: 'missions', name: 'Görevler', icon: 'missions' },
  { id: 'shop', name: 'Mağaza', icon: 'shop' },
];
const DAYS = ['Pazar', 'Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma', 'Cumartesi'];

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
function modeSub(id) {
  const S = getS();
  switch (id) {
    case 'story': { const n = Object.keys(S.story?.cleared || {}).length; return n ? `${n} aşama geçildi` : 'Maceraya başla'; }
    case 'worldboss': { const tries = S.worldBoss?.day === dayKey() ? (S.worldBoss.tries || 0) : 0; return `Kalan deneme: ${Math.max(0, 3 - tries)}/3`; }
    case 'tower': return `Kat ${S.tower?.floor || 1} · En iyi ${S.tower?.best || 0}`;
    case 'arena': return `${S.arena?.rating ?? 1000} puan · ${S.arena?.tickets ?? 0} bilet`;
    case 'multiverse': return 'Kozmik parça ödülleri';
    case 'daily': return DAYS[new Date().getDay()] + ' operasyonu';
  }
  return '';
}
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
  return (HD.HERO_LIST || []).some(hd => !getS().heroes?.[hd.id]?.unlocked && safe(() => PG.canUnlock?.(hd.id), false));
}

const home = { el: null, sel: null, teamView: false, unsubs: [] };
function teamIds() { return (getS().team || []).filter(id => heroDef(id)); }
function teamPowerOf(ids) {
  const tp = safe(() => PG.teamPower?.(ids), null);
  if (typeof tp === 'number') return tp;
  return ids.reduce((a, id) => a + (safe(() => PG.power?.(id), 0) || 0), 0);
}
function starsHTML(n) { n = Math.max(0, Math.min(6, n || 0)); return `<span class="nl-stars">${'★'.repeat(n)}<span class="off">${'★'.repeat(6 - n)}</span></span>`; }

function buildHome(container) {
  const tile = (t) => {
    const b = h('button', { class: 'hm-tile ' + t.id, 'data-id': t.id },
      h('span', { class: 'ti', html: ICONS[t.icon] }),
      h('span', { class: 'tl' }, h('b', null, t.name), h('small', { class: 'sub' }, '')));
    b.addEventListener('click', () => {
      if (!isUnlocked(t.req)) { toast(`Kilitli: Hikâye ${t.req} aşamasını geç`, { type: 'err' }); sfx('ui_error'); return; }
      go(t.id);
    });
    return b;
  };
  const metaBtn = (t) => {
    const b = h('button', { class: 'hm-mb ' + t.id, 'data-id': t.id, html: ICONS[t.icon] + `<span>${t.name}</span>` });
    b.addEventListener('click', () => go(t.id));
    return b;
  };
  const el = h('div', { class: 'nl-home nl-drag' },
    h('div', { class: 'hm-player nl-panel', onclick: () => openSettings() },
      h('div', { class: 'av' }), h('div', null, h('div', { class: 'nm' }, ''), h('div', { class: 'pw', html: ICONS.power + 'TAKIM GÜCÜ <b>0</b>' }))),
    h('div', { class: 'hm-tiles' },
      h('div', { class: 'hm-modes' }, MODE_TILES.map(tile)),
      h('div', { class: 'hm-meta' }, META_TILES.map(metaBtn))),
    h('div', { class: 'hm-bottom' },
      h('div', { class: 'hm-herotag', onclick: () => home.sel && go('hero', { id: home.sel }) }),
      h('div', { class: 'hm-teamrow' },
        h('div', { class: 'hm-team nl-panel' }),
        h('button', { class: 'nl-btn gold big hm-play nl-shine', html: ICONS.play + '<span>SAVAŞ</span>', onclick: () => go('story') }))));
  container.appendChild(el);
  home.el = el;
}

function refreshHome() {
  const el = home.el; if (!el || !el.isConnected) return;
  const S = getS();
  const ids = teamIds();
  if (!home.sel || !ids.includes(home.sel)) home.sel = ids[0] || null;
  // player
  el.querySelector('.hm-player .nm').textContent = S.name || 'Komutan';
  el.querySelector('.hm-player .av').innerHTML = ids[0] ? heroArt(ids[0], S.heroes?.[ids[0]]?.costume) : '';
  el.querySelector('.hm-player .pw b').textContent = fmt(teamPowerOf(ids));
  // tiles
  for (const t of MODE_TILES) {
    const b = el.querySelector(`.hm-tile[data-id="${t.id}"]`);
    const unlocked = isUnlocked(t.req);
    b.classList.toggle('locked', !unlocked);
    b.querySelector('.sub').textContent = unlocked ? modeSub(t.id) : '';
    let lk = b.querySelector('.lk');
    if (!unlocked && !lk) b.appendChild(h('span', { class: 'lk', html: `<span>Hikâye<br>${t.req}</span>${ICONS.lock}` }));
    if (unlocked && lk) lk.remove();
  }
  const dots = { missions: missionDot(), collection: heroDot() };
  for (const t of META_TILES) {
    const b = el.querySelector(`.hm-mb[data-id="${t.id}"]`);
    const has = b.querySelector('.nl-badge.dot');
    if (dots[t.id] && !has) b.appendChild(h('span', { class: 'nl-badge dot' }));
    if (!dots[t.id] && has) has.remove();
  }
  // hero tag
  const tag = el.querySelector('.hm-herotag');
  if (home.sel) {
    const d = heroDef(home.sel), hs = S.heroes?.[home.sel] || {};
    tag.innerHTML = `<div class="ht">${esc(d?.title || '')}</div><div class="hn">${esc(d?.name || home.sel)}</div><div class="hs">${starsHTML(hs.stars || 1)}</div><div class="hl">SV. ${hs.level || 1} · GÜÇ ${fmt(safe(() => PG.power?.(home.sel), 0) || 0)}</div>`;
  } else tag.innerHTML = '';
  // team strip
  const team = el.querySelector('.hm-team'); team.innerHTML = '';
  for (let i = 0; i < 3; i++) {
    const id = ids[i];
    if (id) {
      const p = h('div', { class: 'pt' + (id === home.sel && !home.teamView ? ' sel' : ''), title: heroDef(id)?.name || id,
        html: heroArt(id, S.heroes?.[id]?.costume) + `<span class="lv">Sv.${S.heroes?.[id]?.level || 1}</span>` });
      p.addEventListener('click', () => { home.sel = id; home.teamView = false; syncShowcase(); refreshHome(); });
      team.appendChild(p);
    } else {
      const p = h('div', { class: 'pt empty', html: ICONS.plus }); p.addEventListener('click', pickTeamFlow); team.appendChild(p);
    }
  }
  team.appendChild(h('button', { class: 'nl-btn small icon ghost' + (home.teamView ? ' primary' : ''), title: 'Takım görünümü', html: ICONS.eye,
    onclick: () => { home.teamView = !home.teamView; syncShowcase(); refreshHome(); } }));
  team.appendChild(h('button', { class: 'nl-btn small', html: ICONS.team + '<span>Takım</span>', onclick: pickTeamFlow }));
}

function syncShowcase() {
  if (nav.cur?.name !== 'home') return;
  const ids = teamIds();
  try {
    showcase.setMode('home');
    if (home.teamView && ids.length > 1) showcase.setTeam(ids);
    else showcase.setHero(home.sel || ids[0] || null, getS().heroes?.[home.sel || ids[0]]?.costume);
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
    home.sel = ids[0]; syncShowcase(); refreshHome(); toast('Takım güncellendi');
  }
}

registerScreen('home', {
  title: '', bg: 'home',
  mount(container) {
    buildHome(container);
    syncShowcase(); refreshHome();
    const r = () => { refreshHome(); syncShowcase(); };
    home.unsubs = ['currency', 'inventory', 'heroChanged', 'heroUnlocked', 'missions', 'loginClaimed', 'team', 'teamChanged', 'loaded', 'reset', 'newGame', 'profile', 'battleEnd'].map(n => on(n, r));
    setTimeout(maybeLogin, 350);
  },
  unmount() { home.unsubs.forEach(u => u()); home.unsubs = []; home.el = null; },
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
  const steps = [() => showcase.init(), () => syncShowcase(), () => {}, () => {}];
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
    setTimeout(maybeLogin, 500);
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
  root.addEventListener('click', (e) => { if (e.target.closest?.('.nl-btn,.nl-tab,.nl-card,.nl-seg>button,.hm-tile,.hm-mb')) sfx('ui_click', { vol: 0.6 }); }, true);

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
