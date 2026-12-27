// NOVA LEJYON — battle input (keyboard / mouse / multi-touch) and battle HUD overlay.
// Exports: createControls() → Controls, createHUD(ctx) → HUD, CSS.
// No DOM access at import time (Node-importable). Everything is created inside the factories.
//
// Notes for other modules:
//  - Controls.move is ONE object mutated in place ({x,y}, x right, y forward, |v|<=1).
//  - pressed(name) consumes one queued press. While 'attack' is held (button, J, mouse) pressed('attack')
//    also returns true every ~140ms, so hold-to-attack works even if battle only polls pressed().
//  - Extra (non-contract) helpers: controls.press(name), controls.clear(), controls.buttons, controls.el, controls.setEnabled(bool).
//  - 'switch1' / 'switch2' = the 1st / 2nd NON-active hero in ctx.team order (same as the HUD team portraits, keys 1/2).
//  - HUD finds the controls via ctx.controls, else the most recently created Controls.
//  - HUD reads: ctx.player, ctx.team (Unit[] incl. inactive), ctx.teamIndex, ctx.switchCd (s left, max ctx.switchCdMax||3),
//    unit.cds / unit.skillDefs, ctx.boss, ctx.wave (1-based) / ctx.waves (number or array; omitted/Infinity = endless),
//    ctx.time, ctx.config.timeLimit, ctx.combo, ctx.units, ctx.camera.
import { injectCSS } from '../ui/dom.js';
import { getS } from '../core/save.js';
import * as P from '../ui/portraits.js';

const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const nowMs = () => (typeof performance !== 'undefined' ? performance.now() : Date.now());
const fmtN = (n) => { n = Math.max(0, Math.round(n)); if (n >= 1e6) return (n / 1e6).toFixed(1) + 'M'; if (n >= 1e4) return (n / 1e3).toFixed(1) + 'K'; return n.toLocaleString('tr-TR'); };
const mmss = (s) => { s = Math.max(0, Math.ceil(s)); const m = Math.floor(s / 60); const r = s % 60; return m + ':' + (r < 10 ? '0' : '') + r; };
/** set textContent only when it changed */
function txt(el, v) { if (el && el._t !== v) { el._t = v; el.textContent = v; } }
function cls(el, name, on) { if (!el) return; on = !!on; const k = '_c_' + name; if (el[k] !== on) { el[k] = on; el.classList.toggle(name, on); } }
function setX(el, r) { if (!el) return; r = clamp(r, 0, 1); if (el._x === undefined || Math.abs(el._x - r) > 0.0015 || (r === 0 && el._x !== 0) || (r === 1 && el._x !== 1)) { el._x = r; el.style.transform = 'scaleX(' + r.toFixed(4) + ')'; } }
function setVar(el, name, v, eps = 0.004) { const k = '_v_' + name; if (el[k] === undefined || Math.abs(el[k] - v) > eps || (v === 0 && el[k] !== 0)) { el[k] = v; el.style.setProperty(name, v.toFixed(4)); } }
function setOp(el, v) { if (el._o !== v) { el._o = v; el.style.opacity = String(v); } }
function pop(el, from = 1.35, ms = 200) { try { el.animate?.([{ transform: 'scale(' + from + ')' }, { transform: 'scale(1)' }], { duration: ms, easing: 'cubic-bezier(.2,1.6,.4,1)' }); } catch { /* old browsers */ } }
function mk(tag, className, html) { const e = document.createElement(tag); if (className) e.className = className; if (html != null) e.innerHTML = html; return e; }
function uiRoot() { return document.getElementById('ui') || document.body; }
function unitSize() { const w = window.innerWidth, h = window.innerHeight; return clamp(Math.min(w, h) * 0.086, 56, 82); }
function finePointer() { try { return window.matchMedia('(hover:hover) and (pointer:fine)').matches; } catch { return true; } }
function touchy() { return typeof window !== 'undefined' && ('ontouchstart' in window || navigator.maxTouchPoints > 0); }

// ---------------------------------------------------------------------------------------------- CSS
export const CSS = `
.nlc,.nlh{position:absolute;inset:0;pointer-events:none;user-select:none;-webkit-user-select:none;-webkit-touch-callout:none;
  -webkit-tap-highlight-color:transparent;font-family:'Rajdhani','Barlow Condensed','Oswald','Roboto Condensed','Arial Narrow',system-ui,sans-serif;
  --u:clamp(56px,8.6vmin,82px);--st:env(safe-area-inset-top,0px);--sr:env(safe-area-inset-right,0px);--sb:env(safe-area-inset-bottom,0px);--sl:env(safe-area-inset-left,0px);
  --cy:#3ef0ff;--cy2:#00b4ff;--gd:#ffc53d;--gd2:#ff8a00;--rd:#ff3355;--bg:rgba(5,10,24,.78);color:#e8f6ff;}
.nlc *,.nlh *{box-sizing:border-box}
/* ---------- controls ---------- */
.nlc-zone{position:absolute;left:0;top:0;width:50%;height:100%;pointer-events:none;touch-action:none;z-index:10}
.nlc.touch .nlc-zone{pointer-events:auto}
.nlc-joy{position:absolute;left:0;top:0;width:calc(var(--u)*2.3);height:calc(var(--u)*2.3);margin:calc(var(--u)*-1.15) 0 0 calc(var(--u)*-1.15);
  border-radius:50%;opacity:0;transition:opacity .15s;z-index:11;will-change:transform,opacity;
  background:radial-gradient(circle,rgba(62,240,255,.06) 0 55%,rgba(62,240,255,.16) 70%,rgba(62,240,255,0) 72%);
  border:2px solid rgba(62,240,255,.45);box-shadow:0 0 18px rgba(62,240,255,.25),inset 0 0 22px rgba(62,240,255,.18)}
.nlc-joy::before{content:'';position:absolute;inset:12%;border-radius:50%;border:1px dashed rgba(62,240,255,.28)}
.nlc.touch .nlc-joy{opacity:.32}
.nlc.touch .nlc-joy.on{opacity:1}
.nlc-knob{position:absolute;left:50%;top:50%;width:calc(var(--u)*.95);height:calc(var(--u)*.95);margin:calc(var(--u)*-.475) 0 0 calc(var(--u)*-.475);
  border-radius:50%;will-change:transform;background:radial-gradient(circle at 40% 35%,#d9fcff,#3ef0ff 40%,#0077b8 100%);
  box-shadow:0 0 16px rgba(62,240,255,.8),inset 0 -4px 10px rgba(0,30,60,.6)}
.nlc-cluster{position:absolute;right:calc(var(--sr) + var(--u)*1.3);bottom:calc(var(--sb) + var(--u)*1.25);width:0;height:0;z-index:30}
.nlc-btn{position:absolute;pointer-events:auto;touch-action:none;cursor:pointer;
  --s:1;width:calc(var(--u)*var(--s));height:calc(var(--u)*var(--s));
  left:calc(var(--x)*var(--u) - var(--u)*var(--s)/2);top:calc(var(--y)*var(--u)*-1 - var(--u)*var(--s)/2)}
.nlc-face{position:absolute;inset:0;border-radius:50%;overflow:hidden;transition:transform .08s,filter .12s;
  background:radial-gradient(circle at 50% 30%,rgba(40,70,110,.95),rgba(6,12,28,.95) 70%);
  border:2px solid rgba(62,240,255,.7);box-shadow:0 0 12px rgba(62,240,255,.35),inset 0 0 14px rgba(62,240,255,.25)}
.nlc-btn.down .nlc-face{transform:scale(.88);filter:brightness(1.35)}
.nlc-ic{position:absolute;inset:8%;display:flex;align-items:center;justify-content:center;border-radius:50%;overflow:hidden;transition:filter .2s}
.nlc-ic svg,.nlc-ic img{width:100%;height:100%;display:block}
.nlc-glyph{font-size:calc(var(--u)*var(--s)*.42);font-weight:800;line-height:1;color:#fff;text-shadow:0 0 8px currentColor}
.nlc-cd{position:absolute;inset:0;border-radius:50%;opacity:0;--p:0;
  background:conic-gradient(rgba(2,6,16,.8) calc(var(--p)*1turn),rgba(2,6,16,0) 0)}
.nlc-btn.cool .nlc-cd{opacity:1}
.nlc-btn.cool .nlc-ic{filter:grayscale(.75) brightness(.7)}
.nlc-sec{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;font-weight:800;
  font-size:calc(var(--u)*var(--s)*.36);color:#fff;text-shadow:0 0 4px #000,0 0 8px #000;opacity:0}
.nlc-btn.cool .nlc-sec{opacity:1}
.nlc-key{position:absolute;right:-2px;top:-4px;min-width:20px;height:18px;padding:0 4px;border-radius:4px;display:none;
  font:700 11px/18px system-ui,sans-serif;text-align:center;color:#021018;background:var(--cy);box-shadow:0 0 6px rgba(62,240,255,.7)}
.nlc.desk .nlc-key,.nlh.desk .nlc-key{display:block}
.nlc-nm{position:absolute;left:50%;top:100%;transform:translateX(-50%);margin-top:2px;white-space:nowrap;max-width:calc(var(--u)*1.6);
  overflow:hidden;text-overflow:ellipsis;font-size:clamp(9px,1.5vmin,12px);font-weight:700;letter-spacing:.04em;text-transform:uppercase;
  color:#bfefff;text-shadow:0 0 4px #000,0 1px 2px #000;text-align:center}
.nlc-atk{--s:1.65}
.nlc-atk .nlc-face{border-width:3px;border-color:rgba(255,255,255,.85);
  background:radial-gradient(circle at 50% 30%,rgba(90,140,200,.95),rgba(10,24,52,.96) 65%);box-shadow:0 0 22px rgba(62,240,255,.55),inset 0 0 22px rgba(62,240,255,.35)}
.nlc-atk .nlc-ic{inset:18%}
.nlc-dodge .nlc-face{border-color:rgba(160,255,200,.75);box-shadow:0 0 10px rgba(120,255,190,.35)}
.nlc-ult{--s:1.2}
.nlc-ult .nlc-face{border:3px solid var(--gd);box-shadow:0 0 14px rgba(255,197,61,.45),inset 0 0 16px rgba(255,197,61,.3);
  background:radial-gradient(circle at 50% 30%,rgba(120,80,20,.95),rgba(24,12,4,.96) 70%)}
.nlc-glow{position:absolute;inset:-14%;border-radius:50%;opacity:0;pointer-events:none;will-change:transform,opacity;
  background:radial-gradient(circle,rgba(255,197,61,0) 52%,rgba(255,197,61,.75) 64%,rgba(255,120,0,0) 74%)}
.nlc-ult.ready .nlc-glow{animation:nlcPulse 1.05s ease-in-out infinite}
.nlc-ult.ready .nlc-face{border-color:#fff2b0}
@keyframes nlcPulse{0%{opacity:.35;transform:scale(.92)}50%{opacity:1;transform:scale(1.1)}100%{opacity:.35;transform:scale(.92)}}
.nlc-skill .nlc-nm,.nlc-ult .nlc-nm{display:block}
@media (orientation:portrait){
  .nlc-dodge{--x:0 !important;--y:2.8 !important}
  .nlc-nm{display:none !important}
}
/* ---------- HUD ---------- */
.nlh-int{pointer-events:auto;touch-action:manipulation;cursor:pointer}
.nlh-panel{position:absolute;left:calc(var(--sl) + 10px);top:calc(var(--st) + 8px);display:flex;align-items:center;gap:10px;z-index:20}
.nlh-por{position:relative;flex:none;width:calc(var(--u)*1.12);height:calc(var(--u)*1.12);border-radius:50%;overflow:hidden;
  border:2px solid var(--cy);box-shadow:0 0 14px rgba(62,240,255,.55);background:#0b1a33;display:flex;align-items:center;justify-content:center}
.nlh-por svg,.nlh-por img{width:100%;height:100%;display:block;object-fit:cover}
.nlh-ini{font-weight:800;font-size:calc(var(--u)*.4);color:#fff;text-shadow:0 1px 3px #000;letter-spacing:.02em}
.nlh-info{width:min(36vw,300px);min-width:150px;padding:5px 12px 7px 10px;background:linear-gradient(90deg,rgba(5,12,28,.88),rgba(5,12,28,.55));
  clip-path:polygon(0 0,100% 0,calc(100% - 12px) 100%,0 100%);border-left:3px solid var(--cy)}
.nlh-row{display:flex;align-items:baseline;gap:8px;white-space:nowrap;overflow:hidden}
.nlh-name{font-weight:800;font-size:clamp(13px,2.4vmin,19px);letter-spacing:.06em;text-transform:uppercase;overflow:hidden;text-overflow:ellipsis}
.nlh-lv{font-weight:700;font-size:clamp(11px,1.9vmin,14px);color:var(--gd)}
.nlh-hpn{margin-left:auto;font-weight:700;font-size:clamp(10px,1.7vmin,13px);color:#bfe9ff}
.nlh-bar{position:relative;height:clamp(9px,1.8vmin,14px);margin-top:4px;background:rgba(0,0,0,.6);overflow:hidden;
  clip-path:polygon(6px 0,100% 0,calc(100% - 6px) 100%,0 100%);box-shadow:inset 0 0 0 1px rgba(62,240,255,.3)}
.nlh-bar>i{position:absolute;inset:0;transform-origin:0 50%;will-change:transform}
.nlh-bar .tr{background:linear-gradient(#fff3d0,#ff9a3c)}
.nlh-bar .fl{background:linear-gradient(#a6ff9a,#28d36b 55%,#119a4b)}
.nlh-bar.low .fl{background:linear-gradient(#ffb0b0,#ff3355 55%,#a3001c)}
.nlh-bar .sh{background:repeating-linear-gradient(-45deg,rgba(150,235,255,.85) 0 6px,rgba(62,180,255,.6) 6px 12px);transform:scaleX(0);mix-blend-mode:screen}
.nlh-bar::after{content:'';position:absolute;inset:0;background:linear-gradient(rgba(255,255,255,.25),rgba(255,255,255,0) 50%);pointer-events:none}
.nlh-team{position:absolute;left:calc(var(--sl) + 10px);top:calc(var(--st) + 8px + var(--u)*1.12 + 10px);display:flex;gap:10px;z-index:20}
.nlh-tm{position:relative;width:var(--u);height:calc(var(--u) + 10px)}
.nlh-tm .nlh-por{width:var(--u);height:var(--u);border-width:2px;border-color:rgba(62,240,255,.6);box-shadow:0 0 8px rgba(62,240,255,.3)}
.nlh-tm .nlh-ini{font-size:calc(var(--u)*.34)}
.nlh-tm .mini{position:absolute;left:4px;right:4px;bottom:0;height:6px;background:rgba(0,0,0,.65);overflow:hidden;border-radius:2px}
.nlh-tm .mini>i{position:absolute;inset:0;transform-origin:0 50%;background:linear-gradient(#a6ff9a,#28d36b);will-change:transform}
.nlh-tm .cd{position:absolute;left:0;top:0;width:var(--u);height:var(--u);border-radius:50%;--p:0;opacity:0;
  background:conic-gradient(rgba(2,6,16,.78) calc(var(--p)*1turn),rgba(2,6,16,0) 0)}
.nlh-tm .sec{position:absolute;left:0;top:0;width:var(--u);height:var(--u);display:flex;align-items:center;justify-content:center;
  font-weight:800;font-size:calc(var(--u)*.36);text-shadow:0 0 6px #000;opacity:0}
.nlh-tm.cool .cd,.nlh-tm.cool .sec{opacity:1}
.nlh-tm.dead .nlh-por{filter:grayscale(1) brightness(.45);border-color:#555;box-shadow:none}
.nlh-tm.dead .sec{opacity:1;color:#ff5a6e}
.nlh-tm.dead .mini>i{opacity:0}
.nlh-tm.empty{display:none}
.nlh-tm .nlc-key{right:-4px;top:-4px}
.nlh-chips{position:absolute;right:calc(var(--sr) + 18px + max(48px,calc(var(--u)*.85)));top:calc(var(--st) + 8px);display:flex;gap:6px;z-index:20}
.nlh-chip{padding:3px 14px;font-weight:800;font-size:clamp(12px,2.2vmin,17px);letter-spacing:.12em;background:var(--bg);
  clip-path:polygon(8px 0,calc(100% - 8px) 0,100% 50%,calc(100% - 8px) 100%,8px 100%,0 50%);color:var(--cy);white-space:nowrap}
.nlh-chip.tm{color:#fff;min-width:64px;text-align:center}
.nlh-chip.tm.warn{color:var(--rd);animation:nlhBlink .8s steps(2) infinite}
.nlh-chip:empty{display:none}
@keyframes nlhBlink{50%{opacity:.45}}
.nlh-boss{position:absolute;left:50%;top:calc(var(--st) + 16px + var(--u)*1.12);width:min(56vw,600px);z-index:20;
  opacity:0;transform:translate(-50%,-12px);transition:opacity .35s,transform .35s}
.nlh-boss.on{opacity:1;transform:translate(-50%,0)}
.nlh-bhead{display:flex;align-items:baseline;justify-content:center;gap:10px;white-space:nowrap}
.nlh-bname{font-weight:900;font-size:clamp(14px,2.8vmin,22px);letter-spacing:.14em;text-transform:uppercase;color:#ffe3a0;text-shadow:0 0 10px rgba(255,140,0,.7)}
.nlh-btitle{font-weight:600;font-size:clamp(10px,1.8vmin,13px);letter-spacing:.1em;color:#ffb3b3;text-transform:uppercase}
.nlh-bbar{position:relative;height:clamp(10px,2vmin,16px);margin-top:3px;background:rgba(0,0,0,.7);
  clip-path:polygon(10px 0,calc(100% - 10px) 0,100% 50%,calc(100% - 10px) 100%,10px 100%,0 50%)}
.nlh-bbar>i{position:absolute;inset:0;transform-origin:0 50%;will-change:transform}
.nlh-bbar .tr{background:linear-gradient(#fff6d8,#ffb347)}
.nlh-bbar .fl{background:linear-gradient(#ff8a8a,#e0103a 55%,#7a0018)}
.nlh-bbar .sh{background:repeating-linear-gradient(-45deg,rgba(150,235,255,.85) 0 6px,rgba(62,180,255,.6) 6px 12px);transform:scaleX(0)}
.nlh-bbar .seg{background:repeating-linear-gradient(90deg,rgba(0,0,0,0) 0 calc(10% - 2px),rgba(0,0,0,.55) calc(10% - 2px) 10%)}
.nlh-ph{position:absolute;top:-3px;bottom:-3px;width:4px;margin-left:-2px;background:var(--gd);box-shadow:0 0 6px var(--gd);transition:opacity .3s,background .3s}
.nlh-ph.past{background:#555;box-shadow:none;opacity:.6}
.nlh-bpct{font-weight:700;font-size:clamp(10px,1.7vmin,13px);color:#ffd9d9;margin-left:6px}
.nlh-pause{position:absolute;right:calc(var(--sr) + 10px);top:calc(var(--st) + 8px);width:max(48px,calc(var(--u)*.85));height:max(48px,calc(var(--u)*.85));z-index:40;
  display:flex;align-items:center;justify-content:center;gap:6px;background:var(--bg);border:2px solid rgba(62,240,255,.6);
  clip-path:polygon(10px 0,100% 0,100% calc(100% - 10px),calc(100% - 10px) 100%,0 100%,0 10px)}
.nlh-pause i{display:block;width:6px;height:40%;background:var(--cy);box-shadow:0 0 6px var(--cy)}
.nlh-pause:active{filter:brightness(1.5)}
.nlh-pause .nlc-key{right:2px;top:auto;bottom:2px;font-size:9px;height:14px;line-height:14px}
.nlh-combo{position:absolute;right:calc(var(--sr) + var(--u)*.6);top:calc(var(--st) + var(--u)*1.5);text-align:right;opacity:0;transition:opacity .35s;z-index:20}
.nlh-combo.on{opacity:1;transition:opacity .08s}
.nlh-combo b{display:block;font-weight:900;font-style:italic;font-size:clamp(34px,8vmin,64px);line-height:.9;letter-spacing:-.02em;
  background:linear-gradient(#fff,#ffe07a 45%,#ff8a00);-webkit-background-clip:text;background-clip:text;color:transparent;
  filter:drop-shadow(0 0 6px rgba(255,140,0,.7));will-change:transform}
.nlh-combo span{font-weight:800;font-style:italic;letter-spacing:.3em;font-size:clamp(11px,2.2vmin,16px);color:var(--cy);text-shadow:0 0 8px var(--cy)}
.nlh-ebars{position:absolute;inset:0;overflow:hidden;z-index:15}
.nlh-eb{position:absolute;left:0;top:0;width:54px;height:6px;opacity:0;will-change:transform,opacity;background:rgba(0,0,0,.7);
  box-shadow:0 0 0 1px rgba(255,80,100,.5)}
.nlh-eb>i{position:absolute;inset:1px;transform-origin:0 50%;background:linear-gradient(#ff9a9a,#ff2d4b);transition:transform .12s}
.nlh-eb.hero{width:64px;box-shadow:0 0 0 1px rgba(255,197,61,.7)}
.nlh-eb.hero>i{background:linear-gradient(#ffd27a,#ff6a00)}
.nlh-vig{position:absolute;inset:0;opacity:0;z-index:12;will-change:opacity}
.nlh-vig>i{position:absolute;inset:0;background:radial-gradient(ellipse at center,rgba(255,0,40,0) 55%,rgba(255,0,40,.55) 100%);animation:nlhVig 1.1s ease-in-out infinite}
.nlh-hitv{position:absolute;inset:0;opacity:0;z-index:12;background:radial-gradient(ellipse at center,rgba(255,0,40,0) 45%,rgba(255,20,40,.5) 100%)}
@keyframes nlhVig{50%{opacity:.45}}
.nlh-big{position:absolute;left:0;right:0;top:34%;text-align:center;z-index:45;opacity:0}
.nlh-big .t{display:block;font-weight:900;font-style:italic;font-size:clamp(34px,9vmin,92px);letter-spacing:.12em;line-height:1;text-transform:uppercase;
  background:linear-gradient(#fff,#bff8ff 40%,#3ef0ff 60%,#ffc53d);-webkit-background-clip:text;background-clip:text;color:transparent;
  filter:drop-shadow(0 0 14px rgba(62,240,255,.65))}
.nlh-big .s{display:block;margin-top:8px;font-weight:700;font-size:clamp(13px,2.8vmin,22px);letter-spacing:.35em;color:var(--gd);text-shadow:0 0 10px rgba(255,140,0,.7)}
.nlh-big::before{content:'';position:absolute;left:0;right:0;top:-14px;bottom:-14px;z-index:-1;
  background:linear-gradient(90deg,rgba(0,0,0,0),rgba(4,10,26,.85) 25%,rgba(4,10,26,.85) 75%,rgba(0,0,0,0));
  border-top:1px solid rgba(62,240,255,.5);border-bottom:1px solid rgba(255,197,61,.5)}
.nlh-big.boss .t{background:linear-gradient(#fff,#ffd0d0 40%,#ff3355 65%,#ffc53d);-webkit-background-clip:text;background-clip:text;filter:drop-shadow(0 0 16px rgba(255,40,70,.75))}
.nlh-toasts{position:absolute;left:50%;top:calc(var(--st) + var(--u)*1.12 + 80px);transform:translateX(-50%);display:flex;flex-direction:column;align-items:center;gap:6px;z-index:46}
.nlh-toast{padding:7px 20px;font-weight:700;font-size:clamp(13px,2.4vmin,17px);letter-spacing:.05em;background:rgba(5,12,28,.9);color:#e8f6ff;
  border-left:3px solid var(--cy);border-right:3px solid var(--cy);clip-path:polygon(10px 0,calc(100% - 10px) 0,100% 50%,calc(100% - 10px) 100%,10px 100%,0 50%);
  white-space:nowrap;max-width:90vw;overflow:hidden;text-overflow:ellipsis;transition:opacity .3s,transform .3s}
.nlh-toast.out{opacity:0;transform:translateY(-8px)}
.nlh-modal{position:absolute;inset:0;z-index:60;pointer-events:auto;display:flex;align-items:center;justify-content:center;
  background:rgba(2,5,14,.66);backdrop-filter:blur(3px);-webkit-backdrop-filter:blur(3px);animation:nlhFade .2s}
@keyframes nlhFade{from{opacity:0}}
.nlh-mbox{min-width:min(86vw,320px);max-width:92vw;padding:22px 26px 20px;text-align:center;background:linear-gradient(160deg,rgba(12,26,54,.97),rgba(4,8,20,.97));
  border:1px solid rgba(62,240,255,.55);box-shadow:0 0 30px rgba(62,240,255,.25);
  clip-path:polygon(18px 0,100% 0,100% calc(100% - 18px),calc(100% - 18px) 100%,0 100%,0 18px)}
.nlh-mbox h2{margin:0 0 4px;font-weight:900;font-size:clamp(22px,4.6vmin,34px);letter-spacing:.18em;color:var(--cy);text-shadow:0 0 12px rgba(62,240,255,.6)}
.nlh-mbox p{margin:0 0 18px;font-size:clamp(13px,2.4vmin,16px);color:#9fc3d8}
.nlh-mbtns{display:flex;flex-direction:column;gap:10px}
.nlh-mbtn{min-height:52px;border:0;font:inherit;font-weight:800;font-size:clamp(15px,2.8vmin,19px);letter-spacing:.14em;text-transform:uppercase;cursor:pointer;
  color:#021018;background:linear-gradient(#7ff6ff,#1fc8e8);clip-path:polygon(12px 0,100% 0,calc(100% - 12px) 100%,0 100%);touch-action:manipulation}
.nlh-mbtn.sec{color:#ffd9d9;background:linear-gradient(#5a1424,#2c0812);box-shadow:inset 0 0 0 1px rgba(255,80,100,.6)}
.nlh-mbtn.gold{background:linear-gradient(#ffe38a,#ffab1f)}
.nlh-mbtn:active{filter:brightness(1.3)}
@media (orientation:portrait){
  .nlh-info{width:min(46vw,240px);min-width:120px}
  .nlh-chips{right:calc(var(--sr) + 10px);top:calc(var(--st) + 14px + max(48px,calc(var(--u)*.85)))}
  .nlh-boss{width:min(88vw,600px);top:calc(var(--st) + 42px + var(--u)*2.12)}
  .nlh-combo{top:calc(var(--st) + 50px + var(--u)*3.2)}
  .nlh-toasts{top:34%}
}
`;

// ---------------------------------------------------------------------------------------------- CONTROLS
const NAMES = ['attack', 'skill1', 'skill2', 'skill3', 'ult', 'dodge', 'switch1', 'switch2', 'pause'];
const KEYMAP = {
  KeyJ: 'attack', KeyK: 'skill1', KeyL: 'skill2', KeyI: 'skill3', KeyU: 'ult', Space: 'dodge',
  Digit1: 'switch1', Numpad1: 'switch1', Digit2: 'switch2', Numpad2: 'switch2', Escape: 'pause', KeyP: 'pause',
};
const MOVEKEYS = { KeyW: [0, 1], ArrowUp: [0, 1], KeyS: [0, -1], ArrowDown: [0, -1], KeyA: [-1, 0], ArrowLeft: [-1, 0], KeyD: [1, 0], ArrowRight: [1, 0] };
const HINT = { attack: 'J', skill1: 'K', skill2: 'L', skill3: 'I', ult: 'U', dodge: 'Space', switch1: '1', switch2: '2', pause: 'Esc' };
// button layout in units of --u, relative to the attack button centre (x left negative, y up positive)
const LAYOUT = [
  { n: 'attack', x: 0, y: 0, c: 'nlc-atk' },
  { n: 'skill1', x: -1.55, y: 0, c: 'nlc-skill' },
  { n: 'skill2', x: -1.096, y: 1.096, c: 'nlc-skill' },
  { n: 'skill3', x: 0, y: 1.55, c: 'nlc-skill' },
  { n: 'ult', x: -2.08, y: 2.08, c: 'nlc-ult' },
  { n: 'dodge', x: -2.85, y: 0.05, c: 'nlc-dodge' },
];
const ATK_SVG = `<svg viewBox="0 0 64 64"><defs><linearGradient id="nlcA" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff"/><stop offset="1" stop-color="#3ef0ff"/></linearGradient></defs>
<path d="M14 50 L40 14 L50 10 L46 20 L18 54 Z" fill="url(#nlcA)"/><path d="M12 44 L22 54 L18 58 L8 48 Z" fill="#ffc53d"/><path d="M10 54 L4 60" stroke="#ffc53d" stroke-width="4" stroke-linecap="round"/></svg>`;
const DODGE_SVG = `<svg viewBox="0 0 64 64"><path d="M10 32 L26 18 L26 26 L40 26 L40 38 L26 38 L26 46 Z" fill="#a0ffc8"/><path d="M44 24 L54 32 L44 40" fill="none" stroke="#a0ffc8" stroke-width="4" stroke-linecap="round" stroke-linejoin="round" opacity=".7"/></svg>`;

let activeControls = null;

/** Battle input. Keyboard + mouse on desktop, floating joystick + button cluster on touch (multi-touch, per-pointer). */
export function createControls(opts = {}) {
  const move = { x: 0, y: 0 };
  const held = Object.create(null);
  const queue = Object.create(null);
  const lastAuto = Object.create(null);
  const keys = new Set();
  const ptrs = new Map(); // pointerId -> {btn?:name, el?:Element, joy?:true}
  const joy = { id: null, ox: 0, oy: 0, dx: 0, dy: 0 };
  const jmove = { x: 0, y: 0 };
  let enabled = true;
  let disposed = false;
  const hasDOM = typeof document !== 'undefined' && typeof window !== 'undefined';
  const AUTO_MS = 140, DEAD = 0.14;

  function press(name) { if (!enabled || disposed) return; queue[name] = Math.min(2, (queue[name] || 0) + 1); }
  function setHeld(name, v) { held[name] = v; if (v) lastAuto[name] = nowMs(); }
  function recalc() {
    if (joy.id != null) { move.x = jmove.x; move.y = jmove.y; return; }
    let x = 0, y = 0; for (const k of keys) { const m = MOVEKEYS[k]; if (m) { x += m[0]; y += m[1]; } }
    const l = Math.hypot(x, y); move.x = l > 0 ? x / l : 0; move.y = l > 0 ? y / l : 0;
  }
  function clearAll() {
    for (const n of NAMES) { held[n] = false; queue[n] = 0; }
    keys.clear(); endJoy();
    for (const p of ptrs.values()) p.el?.classList.remove('down');
    ptrs.clear(); recalc();
  }

  const C = {
    move,
    pressed(name) {
      if (queue[name] > 0) { queue[name]--; lastAuto[name] = nowMs(); return true; }
      if (name === 'attack' && held.attack && enabled) { const t = nowMs(); if (t - (lastAuto.attack || 0) >= AUTO_MS) { lastAuto.attack = t; return true; } }
      return false;
    },
    held(name) { return !!held[name]; },
    press,
    clear(name) { if (name) { queue[name] = 0; held[name] = false; } else clearAll(); },
    setEnabled(v) { enabled = !!v; if (!enabled) clearAll(); },
    buttons: {}, el: null,
    dispose() {
      if (disposed) return; disposed = true; clearAll();
      for (const f of unsubs) { try { f(); } catch { /* ignore */ } }
      C.el?.remove(); C.el = null;
      if (activeControls === C) activeControls = null;
    },
  };
  for (const n of NAMES) { held[n] = false; queue[n] = 0; }
  const unsubs = [];
  activeControls = C;
  if (!hasDOM) return C;

  injectCSS(CSS);
  const listen = (t, ev, fn, o) => { t.addEventListener(ev, fn, o); unsubs.push(() => t.removeEventListener(ev, fn, o)); };

  // ---- DOM
  const root = mk('div', 'nlc' + (touchy() ? ' touch' : '') + (finePointer() ? ' desk' : ''));
  const zone = mk('div', 'nlc-zone');
  const joyEl = mk('div', 'nlc-joy'); const knob = mk('div', 'nlc-knob'); joyEl.appendChild(knob);
  const cluster = mk('div', 'nlc-cluster');
  for (const b of LAYOUT) {
    const el = mk('div', 'nlc-btn ' + b.c);
    el.dataset.n = b.n; el.style.setProperty('--x', b.x); el.style.setProperty('--y', b.y);
    el.innerHTML = `${b.n === 'ult' ? '<div class="nlc-glow"></div>' : ''}<div class="nlc-face"><div class="nlc-ic"></div><div class="nlc-cd"></div><div class="nlc-sec"></div></div><div class="nlc-key">${HINT[b.n]}</div><div class="nlc-nm"></div>`;
    const ic = el.querySelector('.nlc-ic');
    if (b.n === 'attack') ic.innerHTML = ATK_SVG;
    else if (b.n === 'dodge') { ic.innerHTML = DODGE_SVG; el.querySelector('.nlc-nm').textContent = 'Kaçış'; }
    else if (b.n === 'ult') ic.innerHTML = '<span class="nlc-glyph" style="color:#ffc53d">★</span>';
    else ic.innerHTML = `<span class="nlc-glyph">${b.n.slice(-1)}</span>`;
    el.setAttribute('aria-label', b.n);
    listen(el, 'pointerdown', (e) => {
      e.preventDefault(); e.stopPropagation();
      if (!enabled) return;
      try { el.setPointerCapture(e.pointerId); } catch { /* ignore */ }
      ptrs.set(e.pointerId, { btn: b.n, el });
      el.classList.add('down'); setHeld(b.n, true); press(b.n);
    });
    listen(el, 'contextmenu', (e) => e.preventDefault());
    cluster.appendChild(el); C.buttons[b.n] = el;
  }
  root.append(zone, joyEl, cluster);
  uiRoot().appendChild(root); C.el = root;

  // ---- joystick geometry
  let U = unitSize(), W = window.innerWidth, H = window.innerHeight;
  const R = () => U * 1.15;
  function restPos() { // ghost joystick position (portrait phones are narrow: tuck it into the corner)
    const k = W < H ? 1.15 : 1.9; return { x: U * k + 14, y: H - U * k - 14 };
  }
  function placeJoy(x, y) { joyEl.style.transform = `translate3d(${x.toFixed(1)}px,${y.toFixed(1)}px,0)`; }
  function placeKnob(x, y) { knob.style.transform = `translate3d(${x.toFixed(1)}px,${y.toFixed(1)}px,0)`; }
  function resetJoyVisual() { const p = restPos(); placeJoy(p.x, p.y); placeKnob(0, 0); joyEl.classList.remove('on'); }
  resetJoyVisual();
  listen(window, 'resize', () => { U = unitSize(); W = window.innerWidth; H = window.innerHeight; if (joy.id == null) resetJoyVisual(); });

  function startJoy(e) {
    joy.id = e.pointerId;
    // keep the base fully on screen
    const r = R();
    joy.ox = clamp(e.clientX, r * 0.7, W - r * 0.7); joy.oy = clamp(e.clientY, r * 0.7, H - r * 0.7);
    joy.dx = joy.dy = 0; jmove.x = jmove.y = 0;
    placeJoy(joy.ox, joy.oy); joyEl.classList.add('on');
    ptrs.set(e.pointerId, { joy: true });
    updJoy(e.clientX, e.clientY);
  }
  function updJoy(cx, cy) {
    const r = R();
    let dx = cx - joy.ox, dy = cy - joy.oy; let len = Math.hypot(dx, dy);
    // drag the base along when the thumb wanders far away
    const far = r * 1.6;
    if (len > far) { const k = (len - far) / len; joy.ox += dx * k; joy.oy += dy * k; dx = cx - joy.ox; dy = cy - joy.oy; len = far; placeJoy(joy.ox, joy.oy); }
    const kl = len > r ? r / len : 1;
    placeKnob(dx * kl, dy * kl);
    const mag = Math.min(1, len / r);
    if (mag < DEAD || len === 0) { jmove.x = 0; jmove.y = 0; }
    else { const m = (mag - DEAD) / (1 - DEAD); jmove.x = (dx / len) * m; jmove.y = (-dy / len) * m; }
    recalc();
  }
  function endJoy() {
    if (joy.id == null) return;
    ptrs.delete(joy.id); joy.id = null; jmove.x = jmove.y = 0; resetJoyVisual(); recalc();
  }
  const interactive = (t) => !!(t && t.closest && t.closest('button,a,input,select,textarea,label,.nlc-btn,.nlh-int,.nlh-modal'));

  // ---- pointer routing (window level, works for canvas + overlay)
  listen(window, 'pointerdown', (e) => {
    if (!enabled || disposed || interactive(e.target)) return;
    if (e.pointerType === 'mouse') {
      if (e.button !== 0) return;
      ptrs.set(e.pointerId, { btn: 'attack' }); setHeld('attack', true); press('attack');
    } else if (joy.id == null && e.clientX < W * 0.5) {
      e.preventDefault();
      try { zone.setPointerCapture?.(e.pointerId); } catch { /* ignore */ }
      startJoy(e);
    }
  }, { passive: false });
  listen(window, 'pointermove', (e) => { if (e.pointerId === joy.id) { e.preventDefault?.(); updJoy(e.clientX, e.clientY); } }, { passive: false });
  const up = (e) => {
    const p = ptrs.get(e.pointerId); if (!p) return;
    if (p.joy) { endJoy(); return; }
    ptrs.delete(e.pointerId);
    p.el?.classList.remove('down');
    // only release if no other pointer still holds the same button
    let still = false; for (const q of ptrs.values()) if (q.btn === p.btn) still = true;
    if (!still && !(p.btn === 'attack' && keys.has('KeyJ'))) held[p.btn] = false;
  };
  listen(window, 'pointerup', up); listen(window, 'pointercancel', up);
  for (const b of Object.values(C.buttons)) listen(b, 'lostpointercapture', up);

  // ---- keyboard
  listen(window, 'keydown', (e) => {
    const t = e.target; if (t && /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName)) return;
    const c = e.code;
    if (MOVEKEYS[c]) { e.preventDefault(); if (!enabled) return; keys.add(c); recalc(); return; }
    const n = KEYMAP[c]; if (!n) return;
    e.preventDefault();
    if (e.repeat) return;
    if (n === 'pause' && document.querySelector('.nlh-modal')) return; // the pause modal handles Esc itself
    if (!enabled) return;
    keys.add(c); setHeld(n, true); press(n);
    const b = C.buttons[n]; if (b) b.classList.add('down');
  });
  listen(window, 'keyup', (e) => {
    const c = e.code;
    if (MOVEKEYS[c]) { keys.delete(c); recalc(); return; }
    const n = KEYMAP[c]; if (!n) return;
    keys.delete(c);
    let still = false; for (const q of ptrs.values()) if (q.btn === n) still = true;
    for (const k of keys) if (KEYMAP[k] === n) still = true;
    if (!still) { held[n] = false; C.buttons[n]?.classList.remove('down'); }
  });
  listen(window, 'blur', clearAll);
  listen(document, 'visibilitychange', () => { if (document.hidden) clearAll(); });

  // ---- no page scroll / zoom / long-press menu while fighting
  const stop = (e) => { if (!interactive(e.target) || e.target.closest?.('.nlc-btn')) e.preventDefault(); };
  listen(document, 'touchmove', (e) => { if (!e.target?.closest?.('.nlh-modal')) e.preventDefault(); }, { passive: false });
  listen(document, 'touchstart', (e) => { if (e.touches && e.touches.length > 1) stop(e); }, { passive: false });
  listen(document, 'gesturestart', (e) => e.preventDefault(), { passive: false });
  listen(document, 'dblclick', (e) => e.preventDefault(), { passive: false });
  listen(window, 'contextmenu', (e) => { if (!e.target?.closest?.('.nlh-modal')) e.preventDefault(); });
  const prevTA = document.body.style.touchAction, prevOS = document.body.style.overscrollBehavior;
  document.body.style.touchAction = 'none'; document.body.style.overscrollBehavior = 'none';
  unsubs.push(() => { document.body.style.touchAction = prevTA; document.body.style.overscrollBehavior = prevOS; });
  return C;
}

// ---------------------------------------------------------------------------------------------- HUD helpers
const FX_GLYPH = { lightning: 'ϟ', fire: '✹', ice: '✻', energy: '✦', shadow: '◐', cosmic: '✶', nature: '❦', tech: '⚙', water: '≈', sound: '◎',
  light: '✺', void: '●', time: '⧗', crystal: '◆', rope: '∞', chaos: '✷', physical: '✊' };
const FX_COLOR = { lightning: '#7fd8ff', fire: '#ff7a2a', ice: '#9fe8ff', energy: '#3ef0ff', shadow: '#9a6bff', cosmic: '#d68bff', nature: '#6dff8a', tech: '#59d2ff',
  water: '#3aa8ff', sound: '#ffe36b', light: '#fff2a8', void: '#b04dff', time: '#ffd36b', crystal: '#7dfcff', rope: '#e8e8e8', chaos: '#ff4dd2', physical: '#ffb080' };

function heroIdOf(u) { return u?.heroDef?.id || (u?.kind === 'hero' ? u?.def?.id : null) || u?.def?.id || u?.id; }
function costumeOf(u, id) {
  if (u?.costumeId) return u.costumeId; if (typeof u?.costume === 'string') return u.costume;
  try { return getS()?.heroes?.[id]?.costume || 'base'; } catch { return 'base'; }
}
function nameOf(u) { return u?.heroDef?.name || u?.def?.name || u?.name || '???'; }
function colorOf(u) { const c = u?.heroDef?.model?.colors || u?.def?.model?.colors; return u?.color || c?.primary || '#2a6fb0'; }
function initials(name) { const p = String(name).trim().split(/\s+/); return ((p[0]?.[0] || '?') + (p[1]?.[0] || '')).toLocaleUpperCase('tr-TR'); }

function setPortrait(el, u) {
  if (!u) return;
  const id = heroIdOf(u); const cos = costumeOf(u, id); const key = id + '|' + cos;
  if (el._pk === key) return; el._pk = key;
  let out = null;
  try { out = P.portrait?.(id, cos); } catch (e) { out = null; }
  if (typeof out === 'string' && out) {
    const s = out.trim();
    el.style.background = '';
    if (s.startsWith('<')) el.innerHTML = s; else el.innerHTML = `<img alt="" src="${esc(s)}">`;
  } else {
    const c = colorOf(u);
    el.style.background = `radial-gradient(circle at 50% 35%, ${c}, #050c1c 90%)`;
    el.innerHTML = `<span class="nlh-ini">${esc(initials(nameOf(u)))}</span>`;
  }
}
function skillIconHTML(skill) {
  let out = null;
  try { out = P.skillIcon?.(skill); } catch { out = null; }
  if (typeof out === 'string' && out) { const s = out.trim(); return s.startsWith('<') ? s : `<img alt="" src="${esc(s)}">`; }
  const c = skill.color || FX_COLOR[skill.fx] || '#3ef0ff';
  const g = FX_GLYPH[skill.fx] || initials(skill.name || '?')[0];
  return `<div style="position:absolute;inset:0;border-radius:50%;background:radial-gradient(circle at 50% 40%, ${esc(c)}55, ${esc(c)}11 70%)"></div><span class="nlc-glyph" style="position:relative;color:${esc(c)}">${esc(g)}</span>`;
}

/** hp bar with delayed damage trail + shield overlay */
function makeBar(el) {
  const tr = mk('i', 'tr'), fl = mk('i', 'fl'), sh = mk('i', 'sh');
  el.append(tr, fl, sh);
  const extra = el.classList.contains('nlh-bbar') ? mk('i', 'seg') : null; if (extra) el.appendChild(extra);
  const b = { v: 1, t: 1, hold: 0, key: null,
    set(r, shieldR, dt, key) {
      r = clamp(r || 0, 0, 1);
      if (key !== b.key) { b.key = key; b.v = b.t = r; b.hold = 0; }
      if (r < b.v - 1e-4) b.hold = 0.45;
      if (r > b.t) b.t = r;
      b.v = r;
      if (b.hold > 0) b.hold -= dt; else if (b.t > b.v) b.t = Math.max(b.v, b.t - dt * (0.35 + (b.t - b.v) * 2.5));
      setX(fl, b.v); setX(tr, b.t); setX(sh, clamp(shieldR || 0, 0, 1));
      cls(el, 'low', b.v < 0.3);
    } };
  return b;
}

// ---------------------------------------------------------------------------------------------- HUD
export function createHUD(ctx) {
  const noop = () => {};
  if (typeof document === 'undefined') return { update: noop, toast: noop, bigText: noop, showPause: () => noop, dispose: noop };
  injectCSS(CSS);
  const getCtl = () => ctx?.controls || activeControls;
  const root = mk('div', 'nlh' + (finePointer() ? ' desk' : '') + (touchy() ? ' touch' : ''));
  root.innerHTML = `
    <div class="nlh-vig"><i></i></div><div class="nlh-hitv"></div>
    <div class="nlh-ebars"></div>
    <div class="nlh-panel"><div class="nlh-por"></div><div class="nlh-info">
      <div class="nlh-row"><span class="nlh-name"></span><span class="nlh-lv"></span><span class="nlh-hpn"></span></div>
      <div class="nlh-bar"></div></div></div>
    <div class="nlh-team"></div>
    <div class="nlh-chips"><div class="nlh-chip wv"></div><div class="nlh-chip tm"></div></div>
    <div class="nlh-boss"><div class="nlh-bhead"><span class="nlh-bname"></span><span class="nlh-btitle"></span><span class="nlh-bpct"></span></div><div class="nlh-bbar"></div></div>
    <div class="nlh-combo"><b>0</b><span>KOMBO</span></div>
    <div class="nlh-pause nlh-int" role="button" aria-label="Duraklat"><i></i><i></i><div class="nlc-key">Esc</div></div>
    <div class="nlh-big"><span class="t"></span><span class="s"></span></div>
    <div class="nlh-toasts"></div>`;
  uiRoot().appendChild(root);
  const q = (s) => root.querySelector(s);
  const E = {
    vig: q('.nlh-vig'), hitv: q('.nlh-hitv'), ebars: q('.nlh-ebars'), por: q('.nlh-panel .nlh-por'), name: q('.nlh-name'), lv: q('.nlh-lv'), hpn: q('.nlh-hpn'),
    team: q('.nlh-team'), wv: q('.nlh-chip.wv'), tm: q('.nlh-chip.tm'), boss: q('.nlh-boss'), bname: q('.nlh-bname'), btitle: q('.nlh-btitle'), bpct: q('.nlh-bpct'),
    combo: q('.nlh-combo'), comboN: q('.nlh-combo b'), pause: q('.nlh-pause'), big: q('.nlh-big'), bigT: q('.nlh-big .t'), bigS: q('.nlh-big .s'), toasts: q('.nlh-toasts'),
  };
  const pBar = makeBar(q('.nlh-bar'));
  const bBar = makeBar(q('.nlh-bbar'));
  const bbarEl = q('.nlh-bbar');
  const phaseEls = [0.6, 0.3].map(f => { const m = mk('div', 'nlh-ph'); m.style.left = (f * 100) + '%'; m._f = f; bbarEl.appendChild(m); return m; });

  // pause button → queue 'pause' for battle (it then calls hud.showPause)
  E.pause.addEventListener('click', (e) => { e.stopPropagation(); const c = getCtl(); if (c) c.press('pause'); else onPauseFallback(); });
  function onPauseFallback() { showPause(noop, noop); }

  // team slots (non-active heroes in team order) → switch1 / switch2
  const slots = [0, 1].map(i => {
    const el = mk('div', 'nlh-tm nlh-int empty');
    el.innerHTML = `<div class="nlh-por"></div><div class="cd"></div><div class="sec"></div><div class="mini"><i></i></div><div class="nlc-key">${i + 1}</div>`;
    el.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); getCtl()?.press('switch' + (i + 1)); pop(el, 0.85, 160); });
    E.team.appendChild(el);
    return { el, por: el.querySelector('.nlh-por'), cd: el.querySelector('.cd'), sec: el.querySelector('.sec'), mini: el.querySelector('.mini>i'), unit: null };
  });

  let W = window.innerWidth, H = window.innerHeight;
  const onResize = () => { W = window.innerWidth; H = window.innerHeight; };
  window.addEventListener('resize', onResize);

  // ---- skill button decoration (buttons belong to Controls)
  const SB = ['skill1', 'skill2', 'skill3', 'ult'];
  const sk = SB.map(() => ({ key: null, ready: null, el: null, cd: null, sec: null }));
  function decorate(ctl, u) {
    const defs = u?.skillDefs || u?.heroDef?.skills || [];
    for (let i = 0; i < 4; i++) {
      const s = sk[i]; const el = ctl?.buttons?.[SB[i]]; if (!el) continue;
      if (s.el !== el) { s.el = el; s.key = null; s.ic = el.querySelector('.nlc-ic'); s.cd = el.querySelector('.nlc-cd'); s.sec = el.querySelector('.nlc-sec'); s.nm = el.querySelector('.nlc-nm'); s.ready = null; }
      const def = defs[i];
      const key = (u?.uid ?? u?.id ?? '') + ':' + (def ? (def.id || def.name) + (def.color || '') : 'none');
      if (s.key !== key) {
        s.key = key; s.ready = null;
        if (def) { s.ic.innerHTML = skillIconHTML(def); txt(s.nm, def.name || ''); el.title = (def.name || '') + (def.desc ? ' — ' + def.desc : ''); el.style.visibility = ''; }
        else el.style.visibility = 'hidden';
      }
      if (!def) continue;
      const total = Math.max(0.01, def.cd || 1);
      const left = Math.max(0, u?.cds?.[i] || 0);
      const cool = left > 0.02;
      cls(el, 'cool', cool);
      if (cool) { setVar(s.cd, '--p', clamp(left / total, 0, 1)); txt(s.sec, left >= 10 ? String(Math.ceil(left)) : left.toFixed(left < 1 ? 1 : 0)); }
      if (i === 3) cls(el, 'ready', !cool && u?.alive !== false);
      if (s.ready === false && !cool) pop(el.querySelector('.nlc-face'), 1.18, 260);
      s.ready = !cool;
    }
  }

  // ---- floating enemy bars (pooled)
  const pool = []; const used = new Map(); let vec = null;
  function getBar(uid, hero) {
    let b = used.get(uid);
    if (!b) { b = pool.pop(); if (!b) { const el = mk('div', 'nlh-eb'); const f = mk('i'); el.appendChild(f); E.ebars.appendChild(el); b = { el, f }; } used.set(uid, b); b.seen = true; b.el._x = undefined; }
    cls(b.el, 'hero', hero);
    return b;
  }
  function floatBars(units, cam) {
    for (const b of used.values()) b.seen = false;
    if (cam && units && units.length) {
      for (const u of units) {
        if (!u || u.side === 'hero' || !u.alive || u.hp <= 0 || u.hp >= u.maxHp) continue;
        if (u.kind === 'boss' || u.kind === 'elite' || u === ctx.boss) continue;
        if (u.rig?.root && u.rig.root.visible === false) continue;
        const p = u.pos || u.rig?.root?.position; if (!p) continue;
        if (!vec) vec = new (ctx.THREE?.Vector3 || p.constructor)();
        const hy = (u.rig?.headY || u.rig?.height || 1.8) * (u.rig?.root?.scale?.y || 1) + 0.45;
        vec.set(p.x, p.y + hy, p.z); vec.project(cam);
        if (vec.z > 1 || vec.z < -1 || vec.x < -1.1 || vec.x > 1.1 || vec.y < -1.1 || vec.y > 1.1) continue;
        const b = getBar(u.uid ?? u.id, u.kind === 'hero'); b.seen = true;
        const x = (vec.x + 1) * 0.5 * W - (u.kind === 'hero' ? 32 : 27), y = (1 - vec.y) * 0.5 * H - 6;
        b.el.style.transform = `translate3d(${x.toFixed(1)}px,${y.toFixed(1)}px,0)`;
        setOp(b.el, 1); setX(b.f, u.hp / u.maxHp);
      }
    }
    for (const [k, b] of used) if (!b.seen) { setOp(b.el, 0); used.delete(k); pool.push(b); }
  }

  // ---- big text banner (queued)
  const bigQ = []; let bigBusy = false;
  function bigText(text, sub) { bigQ.push([text, sub]); if (!bigBusy) nextBig(); }
  function nextBig() {
    const it = bigQ.shift(); if (!it || disposed) { bigBusy = false; return; }
    bigBusy = true;
    const [t, s] = it;
    E.bigT.textContent = t ?? ''; E.bigS.textContent = sub2(s);
    cls(E.big, 'boss', /BOSS/i.test(String(t)));
    const dur = 1900;
    let a = null;
    try { a = E.big.animate?.([
      { opacity: 0, transform: 'scaleX(1.6) scaleY(.6)', offset: 0 },
      { opacity: 1, transform: 'scale(1)', offset: 0.12 },
      { opacity: 1, transform: 'scale(1.03)', offset: 0.82 },
      { opacity: 0, transform: 'scale(1.08) translateY(-10px)', offset: 1 }], { duration: dur, easing: 'ease-out' }); } catch { a = null; }
    if (!a) setOp(E.big, 1);
    setTimeout(() => { if (!a) setOp(E.big, 0); nextBig(); }, dur + 60);
  }
  const sub2 = (s) => s == null ? '' : String(s);

  // ---- toasts
  function toast(text) {
    const t = mk('div', 'nlh-toast'); t.textContent = String(text ?? '');
    E.toasts.appendChild(t);
    while (E.toasts.children.length > 3) E.toasts.firstChild.remove();
    pop(t, 0.8, 180);
    setTimeout(() => { t.classList.add('out'); setTimeout(() => t.remove(), 320); }, 2200);
  }

  // ---- pause modal
  let modal = null;
  function showPause(onResume, onQuit) {
    closeModal();
    const m = mk('div', 'nlh-modal');
    m.innerHTML = `<div class="nlh-mbox"><h2>DURAKLATILDI</h2><p>Savaş beklemede.</p><div class="nlh-mbtns">
      <button class="nlh-mbtn res">Devam</button><button class="nlh-mbtn sec quit">Çık</button></div></div>`;
    root.appendChild(m); modal = m;
    getCtl()?.clear?.();
    let confirmQuit = false;
    const resume = () => { closeModal(); try { onResume?.(); } catch (e) { console.error(e); } };
    const quit = () => { closeModal(); try { onQuit?.(); } catch (e) { console.error(e); } };
    const qb = m.querySelector('.quit'), pTxt = m.querySelector('p'), rb = m.querySelector('.res');
    rb.addEventListener('click', (e) => { e.stopPropagation(); resume(); });
    qb.addEventListener('click', (e) => {
      e.stopPropagation();
      if (!confirmQuit) { confirmQuit = true; qb.textContent = 'Evet, çık'; rb.textContent = 'Vazgeç'; pTxt.textContent = 'Savaştan çıkılsın mı? Bu savaşın ödülleri kaybolur.'; return; }
      quit();
    });
    m.addEventListener('pointerdown', (e) => e.stopPropagation());
    const onKey = (e) => { if (e.code === 'Escape') { e.preventDefault(); e.stopPropagation(); resume(); } };
    window.addEventListener('keydown', onKey, true);
    m._off = () => window.removeEventListener('keydown', onKey, true);
    return closeModal;
  }
  function closeModal() {
    if (!modal) return; modal._off?.(); modal.remove(); modal = null;
    const c = getCtl(); c?.clear?.('pause'); c?.clear?.();
  }

  // ---- per-frame state caches
  let lastPlayer = null, lastHpR = 1, hitCool = 0, lastCombo = 0, comboHide = 0, lastBoss = null, phasePast = [false, false];
  let disposed = false;

  function update(dt = 0.016) {
    if (disposed || !ctx) return;
    dt = Math.min(0.1, Math.max(0, dt || 0));
    const u = ctx.player;
    // -- player panel
    if (u) {
      if (u !== lastPlayer) {
        setPortrait(E.por, u); txt(E.name, nameOf(u));
        if (lastPlayer) pop(E.por, 1.25, 260);
        lastPlayer = u; lastHpR = u.maxHp ? u.hp / u.maxHp : 1;
      }
      txt(E.lv, 'Sv. ' + (u.level ?? 1));
      const mh = Math.max(1, u.maxHp || 1), hpR = clamp((u.hp || 0) / mh, 0, 1);
      pBar.set(hpR, (u.shield || 0) / mh, dt, u.uid ?? u.id);
      txt(E.hpn, fmtN(u.hp || 0) + ' / ' + fmtN(mh) + (u.shield > 0 ? '  +' + fmtN(u.shield) : ''));
      // vignette
      setOp(E.vig, hpR < 0.35 && u.alive !== false ? +(0.35 + (0.35 - hpR) / 0.35 * 0.65).toFixed(2) : 0);
      hitCool -= dt;
      if (hpR < lastHpR - 0.015 && hitCool <= 0) { hitCool = 0.25; try { E.hitv.animate?.([{ opacity: Math.min(0.9, 0.35 + (lastHpR - hpR) * 4) }, { opacity: 0 }], { duration: 380, easing: 'ease-out' }); } catch { /* */ } }
      lastHpR = hpR;
    }
    // -- skills on controls
    const ctl = getCtl(); if (ctl && u) decorate(ctl, u);
    // -- team
    let team = Array.isArray(ctx.team) ? ctx.team : (ctx.units || []).filter(x => x && x.side === 'hero' && x.kind === 'hero');
    const ai = typeof ctx.teamIndex === 'number' && team[ctx.teamIndex] ? ctx.teamIndex : team.indexOf(u);
    let si = 0;
    const scd = Math.max(0, ctx.switchCd || 0), scdMax = ctx.switchCdMax || 3;
    for (let i = 0; i < team.length && si < 2; i++) {
      if (i === ai) continue;
      const m = team[i]; if (!m) continue;
      const s = slots[si++];
      if (s.unit !== m) { s.unit = m; setPortrait(s.por, m); s.el.title = nameOf(m); }
      cls(s.el, 'empty', false);
      const dead = m.alive === false || (m.hp ?? 1) <= 0;
      cls(s.el, 'dead', dead);
      setX(s.mini, (m.hp || 0) / Math.max(1, m.maxHp || 1));
      const cool = !dead && scd > 0.02;
      cls(s.el, 'cool', cool);
      if (dead) txt(s.sec, '✖');
      else if (cool) { setVar(s.cd, '--p', clamp(scd / scdMax, 0, 1)); txt(s.sec, String(Math.ceil(scd))); }
    }
    for (; si < 2; si++) { cls(slots[si].el, 'empty', true); slots[si].unit = null; }
    // -- wave / timer
    const waves = Array.isArray(ctx.waves) ? ctx.waves.length : ctx.waves;
    const endless = ctx.config?.endless || !waves || !isFinite(waves);
    if (ctx.wave != null) { const w = Math.max(1, ctx.wave | 0); txt(E.wv, 'DALGA ' + (endless ? w : Math.min(w, waves) + '/' + waves)); } else txt(E.wv, '');
    const tl = ctx.config?.timeLimit, tm = ctx.time || 0;
    if (tl) { const rem = tl - tm; txt(E.tm, mmss(rem)); cls(E.tm, 'warn', rem <= 30); }
    else txt(E.tm, mmss(tm));
    // -- boss
    const b = ctx.boss && ctx.boss.alive !== false && ctx.boss.hp > 0 ? ctx.boss : null;
    if (b !== lastBoss) {
      lastBoss = b; cls(E.boss, 'on', !!b);
      if (b) { txt(E.bname, nameOf(b)); txt(E.btitle, (b.def?.title || 'BOSS') + (b.level ? ' · Sv. ' + b.level : '')); phasePast = [false, false]; phaseEls.forEach(p => cls(p, 'past', false)); }
    }
    if (b) {
      const mh = Math.max(1, b.maxHp || 1), r = clamp(b.hp / mh, 0, 1);
      bBar.set(r, (b.shield || 0) / mh, dt, b.uid ?? b.id);
      txt(E.bpct, Math.ceil(r * 100) + '%');
      phaseEls.forEach((p, i) => { if (!phasePast[i] && r <= p._f) { phasePast[i] = true; cls(p, 'past', true); pop(bbarEl, 1.06, 220); } });
    }
    // -- combo
    const combo = ctx.combo | 0;
    if (combo !== lastCombo) {
      if (combo >= 2) { txt(E.comboN, String(combo)); cls(E.combo, 'on', true); if (combo > lastCombo) pop(E.comboN, combo % 10 === 0 ? 1.7 : 1.4, 180); comboHide = 0; }
      lastCombo = combo;
    }
    if (combo < 2) { comboHide += dt; if (comboHide > 0.15) cls(E.combo, 'on', false); }
    // -- floating enemy bars
    floatBars(ctx.units, ctx.camera);
  }

  function dispose() {
    if (disposed) return; disposed = true; closeModal();
    window.removeEventListener('resize', onResize);
    // restore control buttons to neutral
    for (const s of sk) { if (s.el) { s.el.classList.remove('cool', 'ready'); s.el.style.visibility = ''; } }
    root.remove(); bigQ.length = 0;
  }

  return { update, toast, bigText, showPause, dispose, el: root };
}
