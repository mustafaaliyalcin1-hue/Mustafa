// NOVA LEJYON — battle input (keyboard / mouse / multi-touch) and battle HUD overlay. v2 (CONTRACT_V2 §6).
// Exports: createControls() → Controls, createHUD(ctx) → HUD, CSS, plus v2 helpers/constants (see below).
// No DOM access at import time (Node-importable). Everything is created inside the factories.
//
// Notes for other modules:
//  - Controls.move is ONE object mutated in place ({x,y}, x right, y forward, |v|<=1).
//  - Names: v1 'attack','skill1','skill2','skill3','ult','dodge','switch1','switch2','pause'
//           v2 'heavy','jump','block'(hold),'fly'(toggle press),'assist1','assist2','teamult','lockon'.
//  - Keyboard: WASD/arrows move, J/left mouse attack, O/right mouse heavy, K/L/I skills, U ult, Space jump, Shift dodge,
//    F block (hold), G fly, Z/X assist 1/2, T team ult, Tab/Q lock-on, 1/2 switch, Esc/P pause.
//  - pressed(name) consumes one queued press. held(name) → bool. heldTime(name) → seconds the name has been held (0 if not).
//  - Hold attack ≥ HEAVY_HOLD (0.35 s) → pressed('heavy') returns true ONCE for that hold (the tap itself already queued one
//    'attack' press). While nobody polls 'heavy' (v1 battle) holding attack auto-repeats pressed('attack') every ~140 ms instead.
//  - v2 names switch on lazily: a v2 touch button is shown (and v2 behaviour enabled) once the battle polls that name with
//    pressed/held/heldTime, or calls controls.declare([...names]) / createControls({v2:true}). Until 'jump' is polled,
//    Space ALSO queues 'dodge' (v1 battles keep their Space dodge). Until 'assist1'/'assist2' are polled, tapping a bench
//    portrait switches at once (v1); afterwards tap = assist, long-press ≥ ASSIST_HOLD (0.4 s) = switch.
//  - Extra helpers: controls.press(name), clear(name?), setEnabled(bool), declare(names), usesV2(name|'assist'),
//    setCaps({fly, teleport}) (fly button only for flying heroes; teleport heroes get a blink dodge icon), update(dt),
//    buttons (name → element), el.
//  - 'switch1' / 'switch2' / 'assist1' / 'assist2' = the 1st / 2nd NON-active hero in ctx.team order (HUD portraits).
//  - HUD finds the controls via ctx.controls, else the most recently created Controls.
//  - HUD reads: ctx.player, ctx.team (Unit[] incl. inactive; v2 also .gauge / .ctl{assistCd:[s,s], assistCdMax, gauge}),
//    ctx.teamIndex, ctx.switchCd (max ctx.switchCdMax||3), unit.cds / unit.skillDefs, unit.statuses (Map|object|array of
//    {id, time, stacks, el}), ctx.boss (or hud.setBoss), boss.def.phases / boss.phases ([0.6,0.3] or [{at|hp|pct}]),
//    boss.phase, ctx.wave / ctx.waves, ctx.time, ctx.config.timeLimit, ctx.combo / ctx.comboAt (2 s window,
//    ctx.comboWindow), ctx.units, ctx.camera, ctx.lockTarget (or ctx.director.lockTarget / hud.setLockOn),
//    ctx.mover(unit) → {state:'fly', y, altitude} (altitude indicator), elements.js reactionLog (reaction popups).
//  - HUD v2 API: setHeroCaps({fly, teleport}), letterbox(on) (counted: on/off pairs from several callers nest; auto-off
//    15 s after the last on; letterbox(false, {force:true}) resets), subtitle(text, who, {time}), objective(text|null,
//    {progress, done}), reaction(nameOrInfo, {color, pos, unit}), setLockOn(unit|null), setAssistCd(slot 0|1, left, max),
//    setTeamGauge(0..100), setBoss(unit|null). Also listens to core events 'reaction' and 'subtitle' ({text, who}).
import { injectCSS } from '../ui/dom.js';
import { getS, saveSoon } from '../core/save.js';
import * as Ev from '../core/events.js';
import * as P from '../ui/portraits.js';
import * as El from './elements.js';


const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const nowMs = () => (typeof performance !== 'undefined' ? performance.now() : Date.now());
const fmtN = (n) => { n = Math.max(0, Math.round(n)); if (n >= 1e6) return (n / 1e6).toFixed(1) + 'M'; if (n >= 1e4) return (n / 1e3).toFixed(1) + 'K'; return n.toLocaleString('tr-TR'); };
const mmss = (s) => { s = Math.max(0, Math.ceil(s)); const m = Math.floor(s / 60); const r = s % 60; return m + ':' + (r < 10 ? '0' : '') + r; };
/** set textContent only when it changed */
function txt(el, v) { if (el && el._t !== v) { el._t = v; el.textContent = v; } }
function cls(el, name, on) { if (!el || !el.classList) return; on = !!on; const k = '_c_' + name; if (el[k] !== on) { el[k] = on; el.classList.toggle(name, on); } }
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
.nlc-cluster{position:absolute;right:calc(var(--sr) + var(--u)*var(--ax,1.3));bottom:calc(var(--sb) + var(--u)*var(--ay,1.25));width:0;height:0;z-index:30;transition:opacity .3s}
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
/* ---------- v2 controls ---------- */
.nlc .nlc-nm{display:none}
.nlc-btn.off{display:none}
.nlc.cine .nlc-cluster,.nlc.cine .nlc-joy{opacity:0 !important}
.nlc.cine .nlc-btn,.nlc.cine .nlc-zone{pointer-events:none !important}
.nlc-sm .nlc-face{border-width:2px;border-color:rgba(190,225,255,.62);background:radial-gradient(circle at 50% 30%,rgba(30,52,84,.92),rgba(6,12,28,.92) 70%);box-shadow:0 0 8px rgba(62,240,255,.22)}
.nlc-sm .nlc-ic{inset:17%}
.nlc-jump .nlc-face{border-color:rgba(255,255,255,.72)}
.nlc-block .nlc-face{border-color:rgba(120,190,255,.85)}
.nlc-block.down .nlc-face{box-shadow:0 0 16px rgba(120,190,255,.9),inset 0 0 14px rgba(120,190,255,.6)}
.nlc-fly .nlc-face{border-color:rgba(200,160,255,.82)}
.nlc-fly.on .nlc-face{background:radial-gradient(circle at 50% 30%,rgba(140,90,255,.95),rgba(30,10,70,.95) 70%);box-shadow:0 0 16px rgba(180,130,255,.85)}
.nlc-lock .nlc-face{border-color:rgba(255,90,120,.72)}
.nlc-lock.on .nlc-face{background:radial-gradient(circle at 50% 30%,rgba(255,60,100,.9),rgba(60,4,20,.95) 70%);box-shadow:0 0 14px rgba(255,60,100,.85)}
.nlc-heavy .nlc-face{border-color:rgba(255,170,90,.88);box-shadow:0 0 10px rgba(255,140,40,.4),inset 0 0 12px rgba(255,140,40,.25)}
.nlc-chg{position:absolute;inset:-8%;border-radius:50%;opacity:0;--ch:0;pointer-events:none;transition:opacity .1s;
  background:conic-gradient(#ffb347 calc(var(--ch)*1turn),rgba(255,179,71,.14) 0);
  -webkit-mask:radial-gradient(circle,transparent 61%,#000 63%);mask:radial-gradient(circle,transparent 61%,#000 63%)}
.nlc-atk.charging .nlc-chg{opacity:1}
.nlc-atk.charged .nlc-chg{opacity:1;background:#ffd36b;filter:drop-shadow(0 0 8px #ff8a00)}
.nlc-tult .nlc-face{border:2px solid rgba(255,120,220,.72);background:radial-gradient(circle at 50% 30%,rgba(70,20,70,.95),rgba(14,4,20,.96) 70%)}
.nlc-gauge{position:absolute;inset:0;border-radius:50%;--g:0;background:conic-gradient(rgba(255,90,210,.6) calc(var(--g)*1turn),rgba(0,0,0,0) 0)}
.nlc-pct{position:absolute;left:0;right:0;bottom:9%;text-align:center;font-weight:800;font-size:calc(var(--u)*var(--s)*.21);line-height:1;color:#ffd6f4;text-shadow:0 0 4px #000}
.nlc-tult .nlc-glow{background:radial-gradient(circle,rgba(255,90,210,0) 52%,rgba(255,90,210,.8) 64%,rgba(255,90,210,0) 74%)}
.nlc-tult.ready .nlc-glow{animation:nlcPulse .9s ease-in-out infinite}
.nlc-tult.ready .nlc-face{border-color:#fff;box-shadow:0 0 18px rgba(255,90,210,.9),inset 0 0 18px rgba(255,170,240,.5)}
/* ---------- v2 HUD ---------- */
.nlh-panel,.nlh-team,.nlh-chips,.nlh-obj,.nlh-pause{transition:opacity .35s}
.nlh.cine .nlh-panel,.nlh.cine .nlh-team,.nlh.cine .nlh-chips,.nlh.cine .nlh-combo,.nlh.cine .nlh-ebars,.nlh.cine .nlh-obj,
.nlh.cine .nlh-pause,.nlh.cine .nlh-alt,.nlh.cine .nlh-boss,.nlh.cine .nlh-lock,.nlh.cine .nlh-hint,.nlh.cine .nlh-vig{opacity:0 !important;pointer-events:none !important}
.nlh-lb{position:absolute;left:0;right:0;height:12vh;background:#000;z-index:50;transform:scaleY(0);transition:transform .45s cubic-bezier(.3,.7,.2,1);will-change:transform}
.nlh-lb.t{top:0;transform-origin:50% 0}
.nlh-lb.b{bottom:0;transform-origin:50% 100%}
.nlh.cine .nlh-lb{transform:scaleY(1)}
.nlh-sub{position:absolute;left:50%;top:calc(var(--st) + 16px + var(--u)*1.12);transform:translateX(-50%);width:max-content;max-width:min(44vw,600px);padding:5px 14px;
  z-index:25;text-align:center;font-weight:600;font-size:clamp(13px,2.3vmin,18px);line-height:1.3;color:#fff;background:rgba(0,0,0,.55);border-radius:6px;opacity:0;transition:opacity .25s}
.nlh-sub.on{opacity:1}
.nlh-sub b{color:var(--gd);font-weight:800;margin-right:8px;letter-spacing:.04em}
.nlh.hasboss .nlh-sub{top:calc(var(--st) + 80px + var(--u)*1.12)}
.nlh.cine .nlh-sub{top:auto;bottom:calc(var(--sb) + 12vh + 10px);z-index:52;max-width:min(84vw,760px);font-size:clamp(15px,2.8vmin,22px);background:rgba(0,0,0,.25);text-shadow:0 1px 3px #000}
.nlh-sts{position:absolute;left:8px;top:calc(100% + 3px);display:flex;gap:3px;height:16px}
.nlh-si{position:relative;min-width:18px;height:16px;padding:0 3px;border-radius:3px;display:flex;align-items:center;justify-content:center;gap:1px;overflow:hidden;
  font-style:normal;font-weight:800;font-size:11px;line-height:1;color:var(--c);background:rgba(0,0,0,.72);box-shadow:inset 0 0 0 1px var(--c)}
.nlh-si small{font-size:9px;color:#fff}
.nlh-si u{position:absolute;left:0;right:0;bottom:0;height:2px;background:var(--c);transform-origin:0 50%;will-change:transform}
.nlh-bst{display:flex;justify-content:center;gap:3px;height:16px;margin-top:3px}
.nlh-bph{font-weight:800;font-size:clamp(10px,1.7vmin,13px);letter-spacing:.12em;color:var(--gd)}
.nlh-eb .st{position:absolute;left:0;bottom:calc(100% + 2px);display:flex;gap:2px;white-space:nowrap;font-size:10px;font-weight:800;line-height:1}
.nlh-eb .st b{color:var(--c);text-shadow:0 0 3px #000,0 0 2px #000}
.nlh-eb .st b small{font-size:8px;color:#fff}
.nlh-eb.elite{width:72px;height:7px;box-shadow:0 0 0 1px rgba(255,197,61,.8)}
.nlh-eb.full>i{opacity:.55}
.nlh-combo .r{white-space:nowrap}
.nlh-combo .r b{display:inline-block}
.nlh-combo .g{display:inline-block;margin-right:8px;font-weight:900;font-style:italic;font-size:clamp(26px,6vmin,50px);line-height:.9;vertical-align:bottom;
  color:var(--gc,#9fe8ff);text-shadow:0 0 12px var(--gc,#9fe8ff),0 2px 2px #000}
.nlh-combo .gl{margin-left:6px;font-style:italic;font-weight:800;font-size:clamp(9px,1.6vmin,12px);letter-spacing:.25em;color:var(--gc,#9fe8ff)}
.nlh-combo .dc{position:relative;height:3px;margin-top:3px;margin-left:auto;width:70%;background:rgba(255,255,255,.15);overflow:hidden}
.nlh-combo .dc>i{position:absolute;inset:0;background:var(--gc,#9fe8ff);transform-origin:100% 50%;will-change:transform}
.nlh-rxs{position:absolute;inset:0;z-index:44;overflow:hidden}
.nlh-rx{position:absolute;left:0;top:0;opacity:0;white-space:nowrap;text-align:center;font-weight:900;font-style:italic;letter-spacing:.06em;
  font-size:clamp(16px,3.6vmin,30px);line-height:1;color:var(--c);text-shadow:0 0 10px var(--c),0 2px 2px #000;will-change:transform,opacity}
.nlh-rx small{display:block;margin-top:2px;font-size:.45em;letter-spacing:.22em;color:#fff;opacity:.85}
.nlh-lock{position:absolute;left:0;top:0;width:60px;height:60px;margin:-30px 0 0 -30px;z-index:16;opacity:0;transition:opacity .15s;will-change:transform}
.nlh-lock.on{opacity:1}
.nlh-lock i{position:absolute;width:14px;height:14px;border:3px solid #ff4d6d;filter:drop-shadow(0 0 4px #ff2050)}
.nlh-lock .c1{left:0;top:0;border-right:0;border-bottom:0}.nlh-lock .c2{right:0;top:0;border-left:0;border-bottom:0}
.nlh-lock .c3{left:0;bottom:0;border-right:0;border-top:0}.nlh-lock .c4{right:0;bottom:0;border-left:0;border-top:0}
.nlh-lock .ring{position:absolute;inset:11px;border-radius:50%;border:2px dashed rgba(255,77,109,.85);animation:nlhSpin 3s linear infinite}
@keyframes nlhSpin{to{transform:rotate(1turn)}}
.nlh-obj{position:absolute;left:calc(var(--sl) + 10px);top:calc(var(--st) + 8px + var(--u)*2.12 + 30px);max-width:min(40vw,300px);z-index:20;display:none;
  padding:4px 10px 5px 8px;background:linear-gradient(90deg,rgba(5,12,28,.85),rgba(5,12,28,.35));border-left:3px solid var(--gd)}
.nlh-obj.on{display:block}
.nlh-obj .k{margin-right:7px;font-weight:800;font-size:clamp(9px,1.5vmin,11px);letter-spacing:.2em;color:var(--gd)}
.nlh-obj .v{font-weight:700;font-size:clamp(12px,2.1vmin,15px);color:#e8f6ff}
.nlh-obj .p{margin-left:6px;font-weight:800;color:var(--cy)}
.nlh-obj.done{border-left-color:#5dff8a}
.nlh-obj.done .k{color:#5dff8a}
.nlh-hint{position:absolute;left:calc(var(--sl) + 10px);top:calc(var(--st) + 8px + var(--u)*2.12 + 22px);z-index:47;max-width:min(72vw,330px);padding:7px 12px;
  font-weight:700;font-size:clamp(12px,2.2vmin,15px);line-height:1.3;color:#021018;background:#7ff6ff;border-radius:8px;box-shadow:0 0 14px rgba(62,240,255,.6);
  opacity:0;transition:opacity .3s;pointer-events:none}
.nlh-hint.on{opacity:1}
.nlh-hint::before{content:'';position:absolute;left:24px;top:-7px;border:7px solid transparent;border-top:0;border-bottom-color:#7ff6ff}
.nlh-tm.holding .nlh-por{animation:nlhHold .4s linear forwards}
@keyframes nlhHold{to{box-shadow:0 0 0 4px var(--gd),0 0 18px var(--gd);border-color:var(--gd)}}
.nlh-tm.ast .nlh-por{border-color:#5dff8a;box-shadow:0 0 10px rgba(93,255,138,.55)}
.nlh-tm .sw{position:absolute;right:-6px;bottom:6px;padding:0 3px;border-radius:3px;font-size:10px;font-weight:800;line-height:14px;color:#fff;background:rgba(0,0,0,.75);display:none}
.nlh-tm.swcool .sw{display:block}
.nlh-alt{position:absolute;right:calc(var(--sr) + var(--u)*6.2);bottom:calc(var(--sb) + var(--u)*.9);height:calc(var(--u)*2.4);width:34px;z-index:20;opacity:0;transition:opacity .25s}
.nlh-alt.on{opacity:1}
.nlh-alt .tk{position:absolute;left:14px;top:0;bottom:0;width:6px;border-radius:3px;background:linear-gradient(rgba(200,160,255,.55),rgba(62,240,255,.25));box-shadow:inset 0 0 0 1px rgba(200,160,255,.5)}
.nlh-alt .mk{position:absolute;left:5px;width:24px;height:4px;margin-top:-2px;top:100%;background:#fff;box-shadow:0 0 8px #c8a0ff}
.nlh-alt .v{position:absolute;left:50%;bottom:calc(100% + 4px);transform:translateX(-50%);font-weight:800;font-size:11px;color:#e4d4ff;white-space:nowrap;text-shadow:0 0 4px #000}
@media (orientation:landscape){
  .nlh-combo{top:calc(var(--st) + max(60px,var(--u)*1.1))}
}
@media (orientation:portrait){
  .nlh-alt{right:auto;left:calc(var(--sl) + 14px);bottom:auto;top:44%}
  .nlh-obj{max-width:min(60vw,300px)}
  .nlh-sub,.nlh.hasboss .nlh-sub{top:37%;max-width:84vw}
}
/* ================= v3 premium skin (overrides the rules above; same selectors, later wins) ================= */
.nlh,.nlc{font-variant-numeric:tabular-nums}
/* ---- player panel: framed portrait + glass plate */
.nlh-panel{gap:0}
.nlh-panel>.nlh-por{z-index:2;border:2px solid #c8f8ff;
  box-shadow:0 0 0 2px rgba(4,10,22,.92),0 0 0 3.5px rgba(62,240,255,.85),0 4px 14px rgba(0,0,0,.6),0 0 18px rgba(62,240,255,.38)}
.nlh-por img,.nlh-por svg{border-radius:50%}
.nlh-info{margin-left:-12px;padding:5px 18px 8px 20px;width:min(36vw,310px);border-left:0;
  background:linear-gradient(90deg,rgba(62,240,255,.85),rgba(62,240,255,0) 75%) 0 0/100% 1px no-repeat,
    linear-gradient(180deg,rgba(20,38,68,.9),rgba(6,12,26,.82) 60%,rgba(6,12,26,.62));
  clip-path:polygon(0 0,100% 0,calc(100% - 14px) 100%,0 100%)}
.nlh-name{font-weight:800;letter-spacing:.08em;color:#f2fbff;text-shadow:0 1px 0 #000,0 0 10px rgba(62,240,255,.35)}
.nlh-lv{padding:0 5px;border-radius:3px;line-height:1.25;font-size:clamp(10px,1.7vmin,13px);color:#ffd977;background:rgba(255,197,61,.12);box-shadow:inset 0 0 0 1px rgba(255,197,61,.55)}
.nlh-hpn{color:#d6f3ff;text-shadow:0 1px 0 #000}
/* hp bar: recessed track, glossy fill with leading edge, white damage trail, 10% ticks */
.nlh-bar{height:clamp(10px,1.9vmin,15px);margin-top:5px;background:linear-gradient(#03070f,#0b1524);
  clip-path:polygon(5px 0,100% 0,calc(100% - 5px) 100%,0 100%);box-shadow:inset 0 0 0 1px rgba(140,225,255,.2),inset 0 2px 4px rgba(0,0,0,.85)}
.nlh-bar .tr{background:linear-gradient(#fff,#ffe2b0 45%,#ff8a4a);opacity:.9;transition:opacity .3s,filter .3s}
.nlh-bar.drain .tr{opacity:1;filter:brightness(1.25)}
.nlh-bar .fl{background:linear-gradient(180deg,#dcffd0 0,#6cf496 28%,#22c466 60%,#0d7a3c);box-shadow:inset -2px 0 0 rgba(235,255,240,.85)}
.nlh-bar.low .fl{background:linear-gradient(180deg,#ffd6d6 0,#ff5468 30%,#d0163a 62%,#6e0016);box-shadow:inset -2px 0 0 rgba(255,230,230,.9);animation:nlhLow .75s ease-in-out infinite alternate}
@keyframes nlhLow{to{filter:brightness(1.35)}}
.nlh-bar .sh{background:linear-gradient(rgba(225,250,255,.9),rgba(110,205,255,.7));opacity:.8;mix-blend-mode:normal}
.nlh-bar::after{background:linear-gradient(rgba(255,255,255,.34),rgba(255,255,255,.05) 46%,rgba(0,0,0,0) 54%,rgba(0,0,0,.28)),
  repeating-linear-gradient(90deg,rgba(0,0,0,0) 0 calc(var(--seg,10%) - 1px),rgba(2,6,14,.75) calc(var(--seg,10%) - 1px) var(--seg,10%))}
.nlh-info.low .nlh-hpn{color:#ff8f9c;text-shadow:0 1px 0 #000,0 0 8px rgba(255,40,70,.6)}
.nlh-sts{left:20px;top:calc(100% + 4px)}
.nlh-si{border-radius:4px;background:linear-gradient(rgba(14,22,40,.92),rgba(2,5,12,.92));box-shadow:inset 0 0 0 1px var(--c),0 1px 3px rgba(0,0,0,.6);text-shadow:0 0 6px var(--c)}
/* ---- bench portraits: compact rings, cooldown sweep with bright hand, ready glow */
.nlh-team{gap:12px;left:calc(var(--sl) + 14px);top:calc(var(--st) + 8px + var(--u)*1.12 + 14px)}
.nlh-tm{--tu:calc(var(--u)*.8);width:var(--tu);height:calc(var(--tu) + 9px)}
.nlh-tm .nlh-por{width:var(--tu);height:var(--tu);border:2px solid rgba(170,230,255,.6);box-shadow:0 0 0 2px rgba(4,10,22,.88),0 3px 10px rgba(0,0,0,.55)}
.nlh-tm .cd,.nlh-tm .sec{width:var(--tu);height:var(--tu)}
.nlh-tm .cd{background:conic-gradient(from calc((1 - var(--p))*1turn - 1.5deg),rgba(190,245,255,.95) 0 3deg,rgba(0,0,0,0) 0),
  conic-gradient(rgba(2,6,16,0) 0 calc((1 - var(--p))*1turn),rgba(2,6,16,.8) 0)}
.nlh-tm .sec{font-size:calc(var(--tu)*.42);color:#fff;text-shadow:0 0 3px #000,0 1px 0 #000,0 0 10px rgba(62,240,255,.7)}
.nlh-tm .mini{left:10%;right:10%;height:5px;border-radius:3px;background:#03070f;box-shadow:0 0 0 1px rgba(0,0,0,.85),inset 0 1px 2px rgba(0,0,0,.8)}
.nlh-tm .mini>i{background:linear-gradient(#c8ffc0,#3ee07a 50%,#14984a)}
.nlh-tm.ast .nlh-por{border-color:#9dffbc;box-shadow:0 0 0 2px rgba(4,10,22,.88),0 0 0 3.5px rgba(93,255,138,.75),0 0 14px rgba(93,255,138,.55)}
.nlh-tm.dead .nlh-por{box-shadow:0 0 0 2px rgba(4,10,22,.88)}
.nlh-tm .nlc-key{right:-5px;top:-5px}
.nlh-tm .sw{right:-8px;bottom:8px;border-radius:4px;box-shadow:inset 0 0 0 1px rgba(255,197,61,.6);color:#ffe08a}
/* key hints: dark chip instead of a bright block */
.nlc-key{border-radius:4px;color:#d8fbff;background:linear-gradient(#18304f,#07101f);box-shadow:inset 0 0 0 1px rgba(62,240,255,.6),0 1px 3px rgba(0,0,0,.6);text-shadow:0 0 4px rgba(62,240,255,.6)}
/* ---- wave / timer chips + pause */
.nlh-chip{padding:4px 16px;color:#a6f3ff;text-shadow:0 0 8px rgba(62,240,255,.5),0 1px 0 #000;
  background:linear-gradient(90deg,rgba(62,240,255,0),rgba(62,240,255,.7),rgba(62,240,255,0)) 50% 100%/80% 1px no-repeat,linear-gradient(rgba(18,34,62,.9),rgba(4,9,20,.82))}
.nlh-chip.tm{color:#fff}
.nlh-chip.tm.warn{color:#ff6b80;text-shadow:0 0 10px rgba(255,40,70,.8),0 1px 0 #000}
.nlh-pause{background:linear-gradient(rgba(20,38,68,.92),rgba(4,9,20,.88));border:1.5px solid rgba(140,235,255,.65)}
.nlh-pause i{width:5px;border-radius:2px;background:#c8f8ff;box-shadow:0 0 8px rgba(62,240,255,.9)}
/* ---- boss: cinematic name plate, gold-framed bar, footer (title · statuses · phase · %) */
.nlh-boss{width:min(60vw,660px);transform:translate(-50%,-14px) scaleX(.86)}
.nlh-boss.on{transform:translate(-50%,0) scaleX(1)}
.nlh-bhead{position:relative;gap:14px;align-items:center}
.nlh-bhead::before,.nlh-bhead::after{content:'';flex:1;height:1px;max-width:30%;background:linear-gradient(90deg,rgba(255,197,61,0),rgba(255,214,120,.9))}
.nlh-bhead::after{background:linear-gradient(270deg,rgba(255,197,61,0),rgba(255,214,120,.9))}
.nlh-bname{font-size:clamp(15px,3vmin,25px);letter-spacing:.24em;color:#fff2d6;text-shadow:0 2px 0 #2a0400,0 0 14px rgba(255,80,40,.7),0 0 2px #000}
.nlh-bwrap{position:relative;margin-top:4px;padding:2px;overflow:hidden;
  background:linear-gradient(90deg,#4a2604,#e9b54e 18%,#fff0b8 50%,#e9b54e 82%,#4a2604);
  clip-path:polygon(12px 0,calc(100% - 12px) 0,100% 50%,calc(100% - 12px) 100%,12px 100%,0 50%)}
.nlh-bwrap::after{content:'';position:absolute;top:0;bottom:0;left:-30%;width:24%;opacity:0;pointer-events:none;
  background:linear-gradient(90deg,rgba(255,255,255,0),rgba(255,255,255,.75),rgba(255,255,255,0));transform:skewX(-20deg)}
.nlh-boss.on .nlh-bwrap::after{animation:nlhSweep 1.3s .25s ease-out 1}
@keyframes nlhSweep{0%{opacity:1;transform:translateX(0) skewX(-20deg)}100%{opacity:.2;transform:translateX(600%) skewX(-20deg)}}
.nlh-bbar{height:clamp(11px,2.3vmin,18px);margin-top:0;background:linear-gradient(#070205,#1e070d);
  clip-path:polygon(11px 0,calc(100% - 11px) 0,100% 50%,calc(100% - 11px) 100%,11px 100%,0 50%)}
.nlh-bbar .fl{background:linear-gradient(180deg,#ffc0b0 0,#ff4558 26%,#c80f30 60%,#5a0010);box-shadow:inset -2px 0 0 rgba(255,235,220,.9)}
.nlh-bbar .tr{background:linear-gradient(#fff,#ffe6b0 45%,#ff9a3c)}
.nlh-bbar .sh{background:linear-gradient(rgba(225,250,255,.9),rgba(110,205,255,.7));opacity:.8}
.nlh-bbar .seg{background:linear-gradient(rgba(255,255,255,.3),rgba(255,255,255,.04) 46%,rgba(0,0,0,0) 54%,rgba(0,0,0,.3)),
  repeating-linear-gradient(90deg,rgba(0,0,0,0) 0 calc(var(--seg,5%) - 1px),rgba(3,0,2,.6) calc(var(--seg,5%) - 1px) var(--seg,5%))}
.nlh-ph{top:0;bottom:0;width:3px;margin-left:-1.5px;background:linear-gradient(#fff,#ffd36b);box-shadow:0 0 6px #ffb020,0 0 0 1px rgba(0,0,0,.6)}
.nlh-ph.past{background:rgba(70,40,40,.9);box-shadow:none;opacity:.7}
.nlh-bfoot{display:flex;align-items:center;gap:8px;margin-top:3px;padding:0 14px;white-space:nowrap}
.nlh-bfoot .nlh-btitle{flex:1;text-align:left;overflow:hidden;text-overflow:ellipsis;letter-spacing:.14em;color:#ffc0b0;text-shadow:0 1px 0 #000}
.nlh-bfoot .nlh-bst{flex:none;margin-top:0;justify-content:center}
.nlh-bph{padding:0 6px;border-radius:3px;color:#ffe08a;background:rgba(255,197,61,.1);box-shadow:inset 0 0 0 1px rgba(255,197,61,.5);text-shadow:0 1px 0 #000}
.nlh-bpct{margin-left:0;min-width:3.2em;text-align:right;color:#fff;text-shadow:0 1px 0 #000,0 0 8px rgba(255,60,80,.7)}
/* ---- combo: heavy italic numeral with outline, grade badge, decay line */
.nlh-combo b{font-size:clamp(38px,8.6vmin,70px);letter-spacing:-.01em;-webkit-text-stroke:1px rgba(70,24,0,.75);
  background:linear-gradient(#ffffff 0,#fff3b8 30%,#ffc23a 58%,#ff7a00 100%);-webkit-background-clip:text;background-clip:text;
  filter:drop-shadow(0 2px 0 #3a1200) drop-shadow(0 0 10px rgba(255,130,0,.55))}
.nlh-combo .g{display:inline-flex;align-items:center;justify-content:center;width:1.2em;height:1.05em;margin-right:10px;vertical-align:.15em;
  font-size:clamp(20px,4.4vmin,36px);font-style:normal;color:#061018;text-shadow:0 1px 0 rgba(255,255,255,.45);
  background:linear-gradient(160deg,#fff 0,var(--gc,#9fe8ff) 45%,var(--gc,#9fe8ff));clip-path:polygon(18% 0,100% 0,82% 100%,0 100%);
  filter:drop-shadow(0 0 8px var(--gc,#9fe8ff))}
.nlh-combo span{letter-spacing:.42em;font-size:clamp(10px,2vmin,15px);color:#fff;text-shadow:0 0 8px var(--gc,#3ef0ff),0 1px 0 #000}
.nlh-combo .gl{color:var(--gc,#9fe8ff);text-shadow:0 1px 0 #000}
.nlh-combo .dc{height:3px;border-radius:2px;background:rgba(255,255,255,.12)}
.nlh-combo .dc>i{background:linear-gradient(90deg,rgba(255,255,255,.2),var(--gc,#9fe8ff));box-shadow:0 0 6px var(--gc,#9fe8ff)}
/* ---- floating enemy bars: slim, framed, with a delayed damage trail */
.nlh-eb{height:7px;width:54px;border-radius:2px;background:rgba(5,3,8,.85);box-shadow:0 0 0 1px rgba(0,0,0,.9),0 0 0 2px rgba(255,90,110,.25)}
.nlh-eb>i{inset:1px;border-radius:1px}
.nlh-eb>i.t{background:linear-gradient(#fff6e0,#ffb070);transition:transform .42s ease-in .32s}
.nlh-eb>i.f{background:linear-gradient(#ffc2c2,#ff3f58 50%,#a80c26);box-shadow:inset -1px 0 0 rgba(255,235,235,.9);transition:transform .1s}
.nlh-eb.snap>i{transition:none}
.nlh-eb.hero{width:64px;box-shadow:0 0 0 1px rgba(0,0,0,.9),0 0 0 2px rgba(255,197,61,.55)}
.nlh-eb.hero>i.f{background:linear-gradient(#ffe2a0,#ff8a1a 50%,#b04a00)}
.nlh-eb.elite{width:72px;height:8px;box-shadow:0 0 0 1px rgba(0,0,0,.9),0 0 0 2px rgba(255,197,61,.7),0 0 8px rgba(255,170,40,.45)}
.nlh-eb.full>i.f{opacity:.6}
.nlh-eb::after{content:'';position:absolute;inset:1px;pointer-events:none;border-radius:1px;
  background:linear-gradient(rgba(255,255,255,.3),rgba(255,255,255,0) 50%,rgba(0,0,0,.25)),repeating-linear-gradient(90deg,rgba(0,0,0,0) 0 calc(25% - 1px),rgba(0,0,0,.6) calc(25% - 1px) 25%)}
/* ---- touch buttons: beveled glass faces, colored rim per skill, clockwise cooldown reveal with a bright hand */
.nlc-face{border:2px solid rgba(150,232,255,.72);background:radial-gradient(circle at 50% 26%,rgba(54,88,132,.96),rgba(8,16,34,.97) 68%);
  box-shadow:0 3px 10px rgba(0,0,0,.55),0 0 10px rgba(62,240,255,.25),inset 0 2px 0 rgba(255,255,255,.16),inset 0 -6px 12px rgba(0,0,0,.5)}
.nlc-face::after{content:'';position:absolute;inset:0;border-radius:50%;pointer-events:none;background:linear-gradient(168deg,rgba(255,255,255,.26),rgba(255,255,255,0) 40%)}
.nlc-skill .nlc-face,.nlc-ult .nlc-face{border-color:var(--kc,#3ef0ff)}
.nlc-skill .nlc-face{box-shadow:0 3px 10px rgba(0,0,0,.55),0 0 10px var(--kc,#3ef0ff),inset 0 2px 0 rgba(255,255,255,.16),inset 0 -6px 12px rgba(0,0,0,.5)}
.nlc-skill .nlc-ic,.nlc-ult .nlc-ic{inset:7%}
.nlc-btn.cool .nlc-face{border-color:rgba(130,160,190,.55);box-shadow:0 3px 10px rgba(0,0,0,.55),inset 0 -6px 12px rgba(0,0,0,.5)}
.nlc-btn.cool .nlc-ic{filter:grayscale(.8) brightness(.62)}
.nlc-cd{background:conic-gradient(from calc((1 - var(--p))*1turn - 1.5deg),rgba(200,248,255,.95) 0 3deg,rgba(0,0,0,0) 0),
  conic-gradient(rgba(2,6,16,0) 0 calc((1 - var(--p))*1turn),rgba(2,6,16,.78) 0)}
.nlc-cd::after{content:'';position:absolute;inset:0;border-radius:50%;pointer-events:none;
  background:conic-gradient(var(--kc,#9fe8ff) 0 calc((1 - var(--p))*1turn),rgba(255,255,255,.1) 0);
  -webkit-mask:radial-gradient(closest-side,transparent 83%,#000 87%);mask:radial-gradient(closest-side,transparent 83%,#000 87%);opacity:.95}
.nlc-sm .nlc-cd::after{opacity:.75}
.nlc-sec{font-size:calc(var(--u)*var(--s)*.38);-webkit-text-stroke:.6px rgba(0,0,0,.8);text-shadow:0 1px 0 #000,0 0 10px rgba(62,240,255,.75)}
.nlc-ring{position:absolute;inset:-6%;border-radius:50%;pointer-events:none;opacity:0;will-change:transform,opacity;
  box-shadow:0 0 0 2px var(--kc,#3ef0ff),0 0 16px var(--kc,#3ef0ff),inset 0 0 10px var(--kc,#3ef0ff)}
.nlc-atk .nlc-face{border:3px solid rgba(235,252,255,.9);background:radial-gradient(circle at 50% 26%,rgba(104,164,226,.96),rgba(12,28,60,.97) 62%);
  box-shadow:0 4px 14px rgba(0,0,0,.6),0 0 20px rgba(62,240,255,.45),inset 0 3px 0 rgba(255,255,255,.22),inset 0 -10px 18px rgba(0,0,0,.45)}
.nlc-ult .nlc-face{border-width:3px;background:radial-gradient(circle at 50% 26%,rgba(130,88,24,.96),rgba(26,13,4,.97) 70%)}
.nlc-ult.ready .nlc-face{border-color:#fff3b8;box-shadow:0 3px 10px rgba(0,0,0,.5),0 0 18px rgba(255,197,61,.85),inset 0 0 14px rgba(255,197,61,.45)}
.nlc-ult .nlc-glow{inset:-16%;background:conic-gradient(rgba(255,214,110,0),rgba(255,236,160,.95) 12%,rgba(255,170,40,0) 30%,rgba(255,214,110,0) 50%,rgba(255,236,160,.95) 62%,rgba(255,170,40,0) 80%);
  -webkit-mask:radial-gradient(circle,transparent 60%,#000 63%,#000 69%,transparent 72%);mask:radial-gradient(circle,transparent 60%,#000 63%,#000 69%,transparent 72%)}
.nlc-ult.ready .nlc-glow{opacity:1;animation:nlhSpin 2.4s linear infinite}
.nlc-sm .nlc-face{background:radial-gradient(circle at 50% 26%,rgba(34,58,92,.94),rgba(6,12,28,.94) 70%)}
.nlc-sm .nlc-ic{inset:20%}
.nlc-btn.down .nlc-face{transform:scale(.9);filter:brightness(1.4)}
/* skill icons: the square tile art goes full-bleed inside the round face (tile frame + corner badge hidden, rim colour carries the element) */
.nlc-skill .nlc-ic svg,.nlc-ult .nlc-ic svg{transform:scale(1.1)}
.nlc-skill .nlc-ic svg>rect[fill="none"],.nlc-ult .nlc-ic svg>rect[fill="none"],.nlc-skill .nlc-ic svg>circle[cx="51"],.nlc-skill .nlc-ic svg>circle[cx="51"]+g{display:none}
.nlc-skill .nlc-ic::after,.nlc-ult .nlc-ic::after{content:'';position:absolute;inset:0;border-radius:50%;pointer-events:none;box-shadow:inset 0 0 0 1.5px rgba(0,0,0,.65),inset 0 -5px 10px rgba(0,0,0,.45)}
.nlc-btn.cool .nlc-face{transform:scale(.96)}
.nlc-btn.cool.down .nlc-face{transform:scale(.88)}
/* team-ult percentage: a small pill under the button instead of text over the icon */
.nlc-pct{bottom:auto;top:100%;left:50%;right:auto;transform:translate(-50%,-55%);padding:1px 5px;border-radius:7px;white-space:nowrap;
  font-size:max(9px,calc(var(--u)*var(--s)*.17));color:#ffe4f7;background:linear-gradient(#3a0e38,#16051a);box-shadow:inset 0 0 0 1px rgba(255,120,220,.7),0 1px 3px rgba(0,0,0,.6)}
.nlc-tult.ready .nlc-pct{color:#160514;background:linear-gradient(#fff,#ff9be6)}
/* translucent utility buttons: the arena stays readable behind them */
.nlc-sm .nlc-face{background:radial-gradient(circle at 50% 26%,rgba(34,58,92,.72),rgba(6,12,28,.62) 70%)}
/* ---- banners, toasts, reactions */
.nlh-big .t{-webkit-text-stroke:1px rgba(0,20,40,.55)}
.nlh-toast{background:linear-gradient(rgba(20,38,68,.94),rgba(5,12,28,.92));text-shadow:0 1px 0 #000}
.nlh-rx{-webkit-text-stroke:.8px rgba(0,0,0,.65)}
/* ---- phones: keep the action visible */
@media (orientation:portrait){
  .nlh-info{position:relative;width:min(56vw,240px);min-width:120px;padding:4px 14px 6px 18px}
  .nlh-info .nlh-bar{height:13px}
  .nlh-info .nlh-hpn{position:absolute;right:22px;bottom:6px;z-index:2;font-size:10.5px;font-weight:800;line-height:13px;color:#fff;letter-spacing:.02em;
    text-shadow:1px 0 0 #02140a,-1px 0 0 #02140a,0 1px 0 #02140a,0 -1px 0 #02140a,1px 1px 0 #02140a,-1px 1px 0 #02140a,0 0 4px rgba(0,0,0,.9)}
  .nlh-info.low .nlh-hpn{color:#ffe0e4;text-shadow:1px 0 0 #3a0010,-1px 0 0 #3a0010,0 1px 0 #3a0010,0 -1px 0 #3a0010,0 0 6px rgba(255,40,70,.8)}
  .nlh-boss{width:min(92vw,560px)}
  .nlh-bname{letter-spacing:.16em}
  .nlh-bhead::before,.nlh-bhead::after{max-width:18%}
  .nlh-team{gap:10px}
  .nlh-tm{--tu:calc(var(--u)*.78)}
  /* the one-time assist hint must not cover the boss plate (boss sits under the bench row on phones) */
  .nlh.hasboss .nlh-hint{top:calc(var(--st) + 50px + var(--u)*3.2 + 78px)}
  .nlh.hasboss .nlh-hint::before{display:none}
}
@media (max-height:480px){
  .nlh-tm{--tu:calc(var(--u)*.7)}
  /* short landscape phones: boss plate goes under the player panel, narrow enough to clear the bench row and combo */
  .nlh-boss{top:calc(var(--st) + 10px + var(--u)*1.12);width:min(50vw,540px)}
  .nlh-bname{font-size:clamp(13px,3.6vmin,18px)}
}
`;

// ---------------------------------------------------------------------------------------------- CONTROLS
export const HEAVY_HOLD = 0.35;   // s of holding attack → one 'heavy' press
export const ASSIST_HOLD = 0.4;   // s of holding a bench portrait → switch instead of assist
const V1_NAMES = ['attack', 'skill1', 'skill2', 'skill3', 'ult', 'dodge', 'switch1', 'switch2', 'pause'];
export const V2_NAMES = ['heavy', 'jump', 'block', 'fly', 'assist1', 'assist2', 'teamult', 'lockon'];
const V2_SET = new Set(V2_NAMES);
const NAMES = V1_NAMES.concat(V2_NAMES);
export const KEYMAP = {
  KeyJ: 'attack', KeyK: 'skill1', KeyL: 'skill2', KeyI: 'skill3', KeyU: 'ult', ShiftLeft: 'dodge', ShiftRight: 'dodge', Space: 'jump',
  KeyO: 'heavy', KeyF: 'block', KeyG: 'fly', KeyZ: 'assist1', KeyX: 'assist2', KeyT: 'teamult', Tab: 'lockon', KeyQ: 'lockon',
  Digit1: 'switch1', Numpad1: 'switch1', Digit2: 'switch2', Numpad2: 'switch2', Escape: 'pause', KeyP: 'pause',
};
const MOVEKEYS = { KeyW: [0, 1], ArrowUp: [0, 1], KeyS: [0, -1], ArrowDown: [0, -1], KeyA: [-1, 0], ArrowLeft: [-1, 0], KeyD: [1, 0], ArrowRight: [1, 0] };
const HINT = { attack: 'J', skill1: 'K', skill2: 'L', skill3: 'I', ult: 'U', dodge: 'Shift', jump: 'Space', heavy: 'O', block: 'F', fly: 'G',
  teamult: 'T', lockon: 'Q', switch1: '1', switch2: '2', assist1: 'Z', assist2: 'X', pause: 'Esc' };
const LABEL = { attack: 'Saldırı', heavy: 'Ağır Saldırı', skill1: 'Yetenek 1', skill2: 'Yetenek 2', skill3: 'Yetenek 3', ult: 'Ulti', teamult: 'Takım Ultisi',
  dodge: 'Kaçış', jump: 'Zıpla', block: 'Blok', fly: 'Uç', lockon: 'Hedef Kilidi' };
/** touch buttons: s = diameter in units of --u */
export const BUTTONS = {
  attack: { s: 1.65, c: 'nlc-atk' }, heavy: { s: 0.92, c: 'nlc-heavy' },
  skill1: { s: 0.92, c: 'nlc-skill' }, skill2: { s: 0.92, c: 'nlc-skill' }, skill3: { s: 0.92, c: 'nlc-skill' },
  ult: { s: 1.12, c: 'nlc-ult' }, teamult: { s: 0.95, c: 'nlc-tult' },
  dodge: { s: 0.78, c: 'nlc-sm nlc-dodge' }, jump: { s: 0.78, c: 'nlc-sm nlc-jump' }, block: { s: 0.78, c: 'nlc-sm nlc-block' },
  fly: { s: 0.78, c: 'nlc-sm nlc-fly' }, lockon: { s: 0.7, c: 'nlc-sm nlc-lock' },
};
/**
 * Cluster layouts in units of --u. Anchor = attack centre, placed ax units from the right edge and ay from the bottom.
 * pos: [x (left negative), y (up positive)]. Landscape: arc of heavy + 3 skills around attack, ult outside the arc,
 * jump/dodge/block(/fly) as a small column at the right edge, team-ult + lock-on left of the arc (stays in the right half).
 * Portrait: the arc is folded upwards and the small row sits above it (narrow screens, joystick bottom-left).
 */
export const LAYOUTS = {
  land: { ax: 2.1, ay: 1.25, pos: { attack: [0, 0], heavy: [-1.95, 0], skill1: [-1.69, 0.975], skill2: [-0.975, 1.69], skill3: [0, 1.95],
    ult: [-2.19, 2.19], teamult: [-3.1, 1.25], lockon: [-3.1, 0.05], dodge: [1.27, -0.5], jump: [1.27, 0.38], block: [1.27, 1.26], fly: [1.27, 2.14] } },
  port: { ax: 1.3, ay: 1.25, pos: { attack: [0, 0], heavy: [-1.75, -0.3], skill1: [-1.72, 0.82], skill2: [-1.15, 1.8], skill3: [0, 1.95],
    ult: [-1.85, 2.75], block: [-0.95, 3.3], dodge: [-0.08, 3.3], jump: [0.79, 3.3], fly: [0.79, 4.17], teamult: [-1.6, 4.1], lockon: [-0.08, 4.17] } },
};
export function layoutKey(w, h) { return h > w ? 'port' : 'land'; }
const unitFor = (w, h) => clamp(Math.min(w, h) * 0.086, 56, 82);
const joyK = (w, h) => (w < h ? 1.15 : 1.9);
/** Screen-space circles of the touch layout for a viewport (used by tests / tools): [{n, x, y, r}] + joystick rest circle. */
export function layoutRects(w, h, opts = {}) {
  const U = unitFor(w, h), L = LAYOUTS[layoutKey(w, h)], out = [];
  for (const n in L.pos) {
    if (n === 'fly' && !opts.fly) continue;
    const [x, y] = L.pos[n];
    out.push({ n, x: w - L.ax * U + x * U, y: h - L.ay * U - y * U, r: BUTTONS[n].s * U / 2 });
  }
  const k = joyK(w, h);
  return { u: U, layout: layoutKey(w, h), buttons: out, joystick: { x: U * k + 14, y: h - U * k - 14, r: U * 1.15 } };
}

const ATK_SVG = `<svg viewBox="0 0 64 64"><defs><linearGradient id="nlcA" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff"/><stop offset="1" stop-color="#3ef0ff"/></linearGradient></defs>
<path d="M14 50 L40 14 L50 10 L46 20 L18 54 Z" fill="url(#nlcA)"/><path d="M12 44 L22 54 L18 58 L8 48 Z" fill="#ffc53d"/><path d="M10 54 L4 60" stroke="#ffc53d" stroke-width="4" stroke-linecap="round"/></svg>`;
const DODGE_SVG = `<svg viewBox="0 0 64 64"><path d="M10 32 L26 18 L26 26 L40 26 L40 38 L26 38 L26 46 Z" fill="#a0ffc8"/><path d="M44 24 L54 32 L44 40" fill="none" stroke="#a0ffc8" stroke-width="4" stroke-linecap="round" stroke-linejoin="round" opacity=".7"/></svg>`;
const BLINK_SVG = `<svg viewBox="0 0 64 64"><circle cx="18" cy="32" r="7" fill="none" stroke="#c8a0ff" stroke-width="3" stroke-dasharray="4 3"/><circle cx="46" cy="32" r="9" fill="#c8a0ff"/><path d="M27 32 H36" stroke="#fff" stroke-width="3" stroke-linecap="round" stroke-dasharray="2 4"/></svg>`;
const HEAVY_SVG = `<svg viewBox="0 0 64 64"><path d="M20 10 H44 V30 H20 Z" fill="#ffb347"/><path d="M14 14 H20 V26 H14 Z M44 14 H50 V26 H44 Z" fill="#ff8a00"/><path d="M29 30 H35 V56 H29 Z" fill="#ffe1b0"/><path d="M8 50 L16 46 M56 50 L48 46 M22 58 L26 52 M42 58 L38 52" stroke="#ffd36b" stroke-width="3" stroke-linecap="round"/></svg>`;
const JUMP_SVG = `<svg viewBox="0 0 64 64"><path d="M14 36 L32 18 L50 36" fill="none" stroke="#fff" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/><path d="M18 50 L32 36 L46 50" fill="none" stroke="#9fe8ff" stroke-width="5" stroke-linecap="round" stroke-linejoin="round" opacity=".75"/></svg>`;
const BLOCK_SVG = `<svg viewBox="0 0 64 64"><path d="M32 6 L54 14 V30 C54 44 44 54 32 58 C20 54 10 44 10 30 V14 Z" fill="#78beff" opacity=".9"/><path d="M32 14 L46 19 V30 C46 40 40 46 32 50 Z" fill="#dff2ff" opacity=".8"/></svg>`;
const FLY_SVG = `<svg viewBox="0 0 64 64"><path d="M32 40 C24 26 12 22 4 24 C12 30 14 38 22 42 C14 42 10 46 8 50 C18 50 26 48 32 44 C38 48 46 50 56 50 C54 46 50 42 42 42 C50 38 52 30 60 24 C52 22 40 26 32 40 Z" fill="#c8a0ff"/></svg>`;
const LOCK_SVG = `<svg viewBox="0 0 64 64"><circle cx="32" cy="32" r="16" fill="none" stroke="#ff4d6d" stroke-width="4"/><path d="M32 6 V18 M32 46 V58 M6 32 H18 M46 32 H58" stroke="#ff4d6d" stroke-width="4" stroke-linecap="round"/><circle cx="32" cy="32" r="4" fill="#fff"/></svg>`;
const TULT_SVG = `<svg viewBox="0 0 64 64"><path d="M32 8 L36 22 L50 22 L39 31 L43 45 L32 37 L21 45 L25 31 L14 22 L28 22 Z" fill="#ff7ad9"/><circle cx="14" cy="46" r="4" fill="#ffd6f4"/><circle cx="50" cy="46" r="4" fill="#ffd6f4"/><circle cx="32" cy="54" r="4" fill="#ffd6f4"/></svg>`;
const ICON = { attack: ATK_SVG, heavy: HEAVY_SVG, dodge: DODGE_SVG, jump: JUMP_SVG, block: BLOCK_SVG, fly: FLY_SVG, lockon: LOCK_SVG, teamult: TULT_SVG };

let activeControls = null;

/** Battle input. Keyboard + mouse on desktop, floating joystick + button cluster on touch (multi-touch, per-pointer). */
export function createControls(opts = {}) {
  const move = { x: 0, y: 0 };
  const held = Object.create(null);
  const queue = Object.create(null);
  const lastAuto = Object.create(null);
  const holdAt = Object.create(null);
  const polled = Object.create(null);
  const keys = new Set();
  const ptrs = new Map(); // pointerId -> {btn?:name, el?:Element, joy?:true}
  const joy = { id: null, ox: 0, oy: 0, dx: 0, dy: 0 };
  const jmove = { x: 0, y: 0 };
  const caps = { fly: false, teleport: false };
  const holdHeavy = opts.holdHeavy !== false;
  let enabled = true;
  let disposed = false;
  let heavyFired = false;
  const hasDOM = typeof document !== 'undefined' && typeof window !== 'undefined';
  const AUTO_MS = 140, DEAD = 0.14;

  function press(name) { if (!enabled || disposed) return; queue[name] = Math.min(2, (queue[name] || 0) + 1); }
  function setHeld(name, v) {
    if (v) { if (!held[name]) { holdAt[name] = nowMs(); if (name === 'attack') heavyFired = false; } lastAuto[name] = nowMs(); }
    held[name] = !!v;
  }
  const heldFor = (name) => (held[name] ? Math.max(0, (nowMs() - (holdAt[name] || nowMs())) / 1000) : 0);
  function mark(name) { if (!polled[name] && V2_SET.has(name)) { polled[name] = true; refreshVis(); } }
  function recalc() {
    if (joy.id != null) { move.x = jmove.x; move.y = jmove.y; return; }
    let x = 0, y = 0; for (const k of keys) { const m = MOVEKEYS[k]; if (m) { x += m[0]; y += m[1]; } }
    const l = Math.hypot(x, y); move.x = l > 0 ? x / l : 0; move.y = l > 0 ? y / l : 0;
  }
  function clearAll() {
    for (const n of NAMES) { held[n] = false; queue[n] = 0; }
    heavyFired = false;
    keys.clear(); endJoy();
    for (const p of ptrs.values()) p.el?.classList.remove('down');
    ptrs.clear(); recalc(); visual();
  }
  // which buttons exist on screen: v1 always, v2 once polled/declared (fly additionally needs a flying hero)
  const visible = (n) => !V2_SET.has(n) || (!!polled[n] && (n !== 'fly' || caps.fly));
  function refreshVis() { for (const n in C.buttons) cls(C.buttons[n], 'off', !visible(n)); }
  // charge ring on the attack button while holding for a heavy
  function visual() {
    const b = C.buttons.attack; if (!b) return;
    const on = holdHeavy && !!polled.heavy && held.attack && enabled;
    const ch = on ? clamp(heldFor('attack') / HEAVY_HOLD, 0, 1) : 0;
    if (b._chg) setVar(b._chg, '--ch', ch, 0.02);
    cls(b, 'charging', on && !heavyFired && ch > 0.2);
    cls(b, 'charged', on && heavyFired);
  }

  const C = {
    move,
    pressed(name) {
      mark(name);
      if (queue[name] > 0) { queue[name]--; lastAuto[name] = nowMs(); return true; }
      if (!enabled) return false;
      if (name === 'heavy' && holdHeavy && held.attack && !heavyFired && heldFor('attack') >= HEAVY_HOLD) { heavyFired = true; visual(); return true; }
      if (name === 'attack' && held.attack && !polled.heavy) { const t = nowMs(); if (t - (lastAuto.attack || 0) >= AUTO_MS) { lastAuto.attack = t; return true; } }
      return false;
    },
    held(name) { mark(name); return !!held[name]; },
    /** seconds the input has been held continuously (0 when released) */
    heldTime(name) { mark(name); return heldFor(name); },
    press,
    clear(name) { if (name) { queue[name] = 0; held[name] = false; if (name === 'attack') heavyFired = false; } else clearAll(); },
    setEnabled(v) { enabled = !!v; if (!enabled) clearAll(); },
    get enabled() { return enabled; },
    /** mark v2 names as supported by the battle (shows their buttons, enables v2 semantics) */
    declare(names) { for (const n of (Array.isArray(names) ? names : [names])) if (V2_SET.has(n)) polled[n] = true; refreshVis(); },
    usesV2(name) { return name === 'assist' ? !!(polled.assist1 || polled.assist2) : !!polled[name]; },
    setCaps(c = {}) {
      caps.fly = !!c.fly; caps.teleport = !!c.teleport; refreshVis();
      const d = C.buttons.dodge;
      if (d) { const k = caps.teleport ? 'blink' : 'dash'; if (d._ik !== k) { d._ik = k; const ic = d.querySelector('.nlc-ic'); if (ic) ic.innerHTML = caps.teleport ? BLINK_SVG : DODGE_SVG; d.setAttribute('aria-label', caps.teleport ? 'Işınlan' : 'Kaçış'); } }
    },
    get caps() { return caps; },
    setFlying(on) { cls(C.buttons.fly, 'on', on); },
    setLock(on) { cls(C.buttons.lockon, 'on', on); },
    update() { visual(); },
    buttons: {}, el: null,
    dispose() {
      if (disposed) return; disposed = true; clearAll();
      for (const f of unsubs) { try { f(); } catch { /* ignore */ } }
      C.el?.remove(); C.el = null;
      if (activeControls === C) activeControls = null;
    },
  };
  for (const n of NAMES) { held[n] = false; queue[n] = 0; }
  if (opts.v2) for (const n of V2_NAMES) polled[n] = true;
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
  for (const n in BUTTONS) {
    const b = BUTTONS[n];
    const el = mk('div', 'nlc-btn ' + b.c);
    el.dataset.n = n; el.style.setProperty('--s', b.s);
    const glow = (n === 'ult' || n === 'teamult' ? '<div class="nlc-glow"></div>' : '') + (/^skill|^ult$/.test(n) ? '<div class="nlc-ring"></div>' : '');
    const extra = n === 'attack' ? '<div class="nlc-chg"></div>' : n === 'teamult' ? '<div class="nlc-gauge"></div>' : '';
    el.innerHTML = `${glow}<div class="nlc-face">${n === 'teamult' ? extra : ''}<div class="nlc-ic"></div><div class="nlc-cd"></div><div class="nlc-sec"></div></div>${n === 'attack' ? extra : ''}${n === 'teamult' ? '<div class="nlc-pct"></div>' : ''}${HINT[n] ? `<div class="nlc-key">${HINT[n]}</div>` : ''}<div class="nlc-nm"></div>`;
    const ic = el.querySelector('.nlc-ic');
    if (ICON[n]) ic.innerHTML = ICON[n];
    else if (n === 'ult') ic.innerHTML = '<span class="nlc-glyph" style="color:#ffc53d">★</span>';
    else ic.innerHTML = `<span class="nlc-glyph">${n.slice(-1)}</span>`;
    if (n === 'attack') el._chg = el.querySelector('.nlc-chg');
    el.setAttribute('aria-label', LABEL[n] || n); el.title = LABEL[n] + (HINT[n] ? ' (' + HINT[n] + ')' : '');
    listen(el, 'pointerdown', (e) => {
      e.preventDefault(); e.stopPropagation();
      if (!enabled) return;
      try { el.setPointerCapture(e.pointerId); } catch { /* ignore */ }
      ptrs.set(e.pointerId, { btn: n, el });
      el.classList.add('down'); setHeld(n, true); press(n);
    });
    listen(el, 'contextmenu', (e) => e.preventDefault());
    cluster.appendChild(el); C.buttons[n] = el;
  }
  refreshVis();
  root.append(zone, joyEl, cluster);
  uiRoot().appendChild(root); C.el = root;

  // ---- layout + joystick geometry
  let U = unitSize(), W = window.innerWidth, H = window.innerHeight, curLayout = null;
  function applyLayout() {
    const key = layoutKey(W, H); if (key === curLayout) return; curLayout = key;
    const L = LAYOUTS[key];
    root.style.setProperty('--ax', L.ax); root.style.setProperty('--ay', L.ay);
    for (const n in C.buttons) { const p = L.pos[n] || [0, 0]; C.buttons[n].style.setProperty('--x', p[0]); C.buttons[n].style.setProperty('--y', p[1]); }
    cls(root, 'port', key === 'port');
  }
  applyLayout();
  const R = () => U * 1.15;
  function restPos() { // ghost joystick position (portrait phones are narrow: tuck it into the corner)
    const k = joyK(W, H); return { x: U * k + 14, y: H - U * k - 14 };
  }
  function placeJoy(x, y) { joyEl.style.transform = `translate3d(${x.toFixed(1)}px,${y.toFixed(1)}px,0)`; }
  function placeKnob(x, y) { knob.style.transform = `translate3d(${x.toFixed(1)}px,${y.toFixed(1)}px,0)`; }
  function resetJoyVisual() { const p = restPos(); placeJoy(p.x, p.y); placeKnob(0, 0); joyEl.classList.remove('on'); }
  resetJoyVisual();
  listen(window, 'resize', () => { U = unitSize(); W = window.innerWidth; H = window.innerHeight; applyLayout(); if (joy.id == null) resetJoyVisual(); });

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
  const stillHeld = (n) => { for (const q of ptrs.values()) if (q.btn === n) return true; for (const k of keys) if (KEYMAP[k] === n) return true; return false; };

  // ---- pointer routing (window level, works for canvas + overlay)
  listen(window, 'pointerdown', (e) => {
    if (!enabled || disposed || interactive(e.target)) return;
    if (e.pointerType === 'mouse') {
      const n = e.button === 0 ? 'attack' : e.button === 2 ? 'heavy' : null;
      if (!n) return;
      ptrs.set(e.pointerId, { btn: n }); setHeld(n, true); press(n);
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
    // only release if no other pointer / key still holds the same input
    if (!stillHeld(p.btn)) setHeld(p.btn, false);
    if (p.btn === 'attack') visual();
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
    if (n === 'jump' && !polled.jump) press('dodge'); // v1 battle: Space still dodges until the battle reads 'jump'
    const b = C.buttons[n]; if (b) b.classList.add('down');
  });
  listen(window, 'keyup', (e) => {
    const c = e.code;
    if (MOVEKEYS[c]) { keys.delete(c); recalc(); return; }
    const n = KEYMAP[c]; if (!n) return;
    keys.delete(c);
    if (!stillHeld(n)) { setHeld(n, false); C.buttons[n]?.classList.remove('down'); if (n === 'attack') visual(); }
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

/** hp-chunk tick spacing (% of the bar) so a bar shows 5..maxN readable segments: 100/200/250/500/1000… hp per tick */
export function segPct(maxHp, maxN = 20) {
  const m = Math.max(1, +maxHp || 1);
  for (let base = 100; base < 1e9; base *= 10) for (const k of [1, 2, 2.5, 5]) { const c = base * k; if (m / c <= maxN) return Math.max(100 / maxN, Math.min(25, c / m * 100)); }
  return 100 / maxN;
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
      cls(el, 'low', b.v < 0.3); cls(el, 'drain', b.hold > 0 || b.t - b.v > 0.004);
    } };
  return b;
}


// ---------------------------------------------------------------------------------------------- v2 HUD helpers
const ST_GLYPH = { burn: '✹', chill: '❄', freeze: '❆', shock: 'ϟ', wet: '≈', poison: '☠', bleed: '♦', mark: '◎', weaken: '▼', armorbreak: '⊘',
  slow: '◔', stun: '✦', knockup: '▲', silence: '✕' };
const _stInfo = new Map();
/** {glyph, color, name} for a status id (colors from elements.js STATUSES, element color as fallback) */
export function statusInfo(id, el) {
  const key = id + '|' + (el || '');
  let o = _stInfo.get(key);
  if (!o) {
    const d = El.STATUSES?.[id];
    const color = d?.color || El.ELEMENTS?.[el]?.color || FX_COLOR[el] || '#e8f6ff';
    const name = d?.name || String(id);
    o = { glyph: ST_GLYPH[id] || name.slice(0, 1).toLocaleUpperCase('tr-TR'), color, name };
    _stInfo.set(key, o);
  }
  return o;
}
// status reading into a reusable buffer (Map | object | array of {id,time,stacks,el}) — no per-frame allocation
let _sOut = null, _sN = 0;
function _sCb(e, k) {
  if (_sN >= _sOut.length || e == null) return;
  const t = typeof e === 'number' ? e : (e.time ?? e.left ?? e.t ?? 1);
  if (!(t > 0)) return;
  const id = (typeof e === 'object' && e.id) || k; if (typeof id !== 'string') return;
  const o = _sOut[_sN++]; o.id = id; o.time = t; o.stacks = (typeof e === 'object' && (e.stacks ?? e.n)) || 1; o.el = (typeof e === 'object' && (e.el || e.element)) || null;
}
function readStatuses(u, out) {
  _sOut = out; _sN = 0;
  const s = u?.statuses; if (!s || typeof s !== 'object') return 0;
  if (typeof s.forEach === 'function') s.forEach(_sCb); else for (const k in s) _sCb(s[k], k);
  return _sN;
}
const mkStBuf = (n) => { const a = []; for (let i = 0; i < n; i++) a.push({ id: '', time: 0, stacks: 0, el: null }); return a; };
const _idHash = new Map();
function stSig(buf, n) { let h = n; for (let i = 0; i < n; i++) { let v = _idHash.get(buf[i].id); if (v === undefined) { v = _idHash.size * 97 + 13; _idHash.set(buf[i].id, v); } h = (h * 31 + v + buf[i].stacks * 7) | 0; } return h; }

export const COMBO_GRADES = [
  { min: 50, g: 'S', label: 'EFSANE', color: '#ff4dd2' },
  { min: 25, g: 'A', label: 'MUHTEŞEM', color: '#ffc53d' },
  { min: 10, g: 'B', label: 'HARİKA', color: '#5dff8a' },
  { min: 2, g: 'C', label: 'İYİ', color: '#3ef0ff' },
];
/** combo count → grade {g:'C'|'B'|'A'|'S', label, color} (null below 2 hits) */
export function comboGrade(n) { for (const g of COMBO_GRADES) if (n >= g.min) return g; return null; }

/** boss phase thresholds as hp fractions, descending (boss.phases / def.phases: numbers 0..1 or 0..100, or {at|hp|pct|threshold}) */
export function bossPhases(b) {
  const src = b?.phases ?? b?.def?.phases;
  const out = [];
  if (Array.isArray(src)) for (const p of src) {
    let v = typeof p === 'number' ? p : (p?.at ?? p?.hp ?? p?.pct ?? p?.threshold);
    if (typeof v !== 'number' || !isFinite(v)) continue;
    if (v > 1) v /= 100;
    if (v > 0 && v < 1 && !out.includes(v)) out.push(v);
  }
  if (!out.length) out.push(0.6, 0.3);
  return out.sort((a, c) => c - a).slice(0, 6);
}
function teamSys(ctx) { const t = ctx?.team; return t && typeof t === 'object' ? (t.ctl && typeof t.ctl === 'object' ? t.ctl : t) : null; }
const num = (v) => (typeof v === 'number' && isFinite(v) ? v : undefined);

// ---------------------------------------------------------------------------------------------- HUD
const HUD_NOOP_KEYS = ['update', 'toast', 'bigText', 'dispose', 'setHeroCaps', 'letterbox', 'subtitle', 'objective', 'reaction', 'setLockOn', 'setAssistCd', 'setTeamGauge', 'setBoss'];
export function createHUD(ctx) {
  const noop = () => {};
  if (typeof document === 'undefined') {
    const o = { showPause: () => noop }; for (const k of HUD_NOOP_KEYS) o[k] = noop; return o;
  }
  injectCSS(CSS);
  try { if (/[?&]dev\b/.test(globalThis.location?.search || '')) globalThis.__nlHudCtx = ctx; } catch { /* dev screenshots only */ }
  const getCtl = () => ctx?.controls || activeControls;
  const root = mk('div', 'nlh' + (finePointer() ? ' desk' : '') + (touchy() ? ' touch' : ''));
  root.innerHTML = `
    <div class="nlh-vig"><i></i></div><div class="nlh-hitv"></div>
    <div class="nlh-ebars"></div>
    <div class="nlh-lock"><i class="c1"></i><i class="c2"></i><i class="c3"></i><i class="c4"></i><div class="ring"></div></div>
    <div class="nlh-panel"><div class="nlh-por"></div><div class="nlh-info">
      <div class="nlh-row"><span class="nlh-name"></span><span class="nlh-lv"></span><span class="nlh-hpn"></span></div>
      <div class="nlh-bar"></div><div class="nlh-sts"></div></div></div>
    <div class="nlh-team"></div>
    <div class="nlh-obj"><span class="k">HEDEF</span><span class="v"></span><span class="p"></span></div>
    <div class="nlh-chips"><div class="nlh-chip wv"></div><div class="nlh-chip tm"></div></div>
    <div class="nlh-boss"><div class="nlh-bhead"><span class="nlh-bname"></span></div><div class="nlh-bwrap"><div class="nlh-bbar"></div></div><div class="nlh-bfoot"><span class="nlh-btitle"></span><div class="nlh-bst"></div><span class="nlh-bph"></span><span class="nlh-bpct"></span></div></div>
    <div class="nlh-combo"><div class="r"><em class="g"></em><b>0</b></div><span>KOMBO</span><em class="gl"></em><div class="dc"><i></i></div></div>
    <div class="nlh-alt"><div class="tk"></div><div class="mk"></div><div class="v"></div></div>
    <div class="nlh-pause nlh-int" role="button" aria-label="Duraklat"><i></i><i></i><div class="nlc-key">Esc</div></div>
    <div class="nlh-rxs"></div>
    <div class="nlh-lb t"></div><div class="nlh-lb b"></div>
    <div class="nlh-sub"></div>
    <div class="nlh-big"><span class="t"></span><span class="s"></span></div>
    <div class="nlh-hint"></div>
    <div class="nlh-toasts"></div>`;
  uiRoot().appendChild(root);
  const q = (s) => root.querySelector(s);
  const E = {
    vig: q('.nlh-vig'), hitv: q('.nlh-hitv'), ebars: q('.nlh-ebars'), por: q('.nlh-panel .nlh-por'), info: q('.nlh-info'), name: q('.nlh-name'), lv: q('.nlh-lv'), hpn: q('.nlh-hpn'),
    team: q('.nlh-team'), wv: q('.nlh-chip.wv'), tm: q('.nlh-chip.tm'), boss: q('.nlh-boss'), bname: q('.nlh-bname'), btitle: q('.nlh-btitle'), bpct: q('.nlh-bpct'),
    combo: q('.nlh-combo'), comboN: q('.nlh-combo b'), pause: q('.nlh-pause'), big: q('.nlh-big'), bigT: q('.nlh-big .t'), bigS: q('.nlh-big .s'), toasts: q('.nlh-toasts'),
    sts: q('.nlh-sts'), bst: q('.nlh-bst'), bph: q('.nlh-bph'), grade: q('.nlh-combo .g'), gradeL: q('.nlh-combo .gl'), decay: q('.nlh-combo .dc>i'),
    lock: q('.nlh-lock'), obj: q('.nlh-obj'), objV: q('.nlh-obj .v'), objP: q('.nlh-obj .p'), objK: q('.nlh-obj .k'), hint: q('.nlh-hint'),
    alt: q('.nlh-alt'), altMk: q('.nlh-alt .mk'), altV: q('.nlh-alt .v'), rxs: q('.nlh-rxs'), sub: q('.nlh-sub'),
  };
  const pBarEl = q('.nlh-bar');
  const pBar = makeBar(pBarEl);
  const bBar = makeBar(q('.nlh-bbar'));
  const bbarEl = q('.nlh-bbar');
  let phaseEls = [];
  function buildPhases(b) {
    for (const m of phaseEls) m.remove();
    phaseEls = bossPhases(b).map(f => { const m = mk('div', 'nlh-ph'); m.style.left = (f * 100) + '%'; m._f = f; m._past = false; bbarEl.appendChild(m); return m; });
  }
  buildPhases(null);

  // pause button → queue 'pause' for battle (it then calls hud.showPause)
  E.pause.addEventListener('click', (e) => { e.stopPropagation(); const c = getCtl(); if (c) c.press('pause'); else onPauseFallback(); });
  function onPauseFallback() { showPause(noop, noop); }

  // ---- bench portraits: v1 tap = switch; v2 (battle polls assist) tap = assist, long-press 0.4 s = switch
  const slots = [0, 1].map(i => {
    const el = mk('div', 'nlh-tm nlh-int empty');
    el.innerHTML = `<div class="nlh-por"></div><div class="cd"></div><div class="sec"></div><div class="mini"><i></i></div><div class="sw"></div><div class="nlc-key">${i + 1}</div>`;
    const s = { el, por: el.querySelector('.nlh-por'), cd: el.querySelector('.cd'), sec: el.querySelector('.sec'), mini: el.querySelector('.mini>i'), sw: el.querySelector('.sw'),
      key: el.querySelector('.nlc-key'), unit: null, hold: null };
    const n = i + 1;
    el.addEventListener('pointerdown', (e) => {
      e.preventDefault?.(); e.stopPropagation?.();
      const ctl = getCtl(); if (!ctl) return;
      if (!ctl.usesV2?.('assist')) { ctl.press('switch' + n); pop(el, 0.85, 160); return; }
      try { el.setPointerCapture?.(e.pointerId); } catch { /* ignore */ }
      cancelHold(s);
      const h = { id: e.pointerId, fired: false, timer: null };
      h.timer = setTimeout(() => { if (s.hold !== h || disposed) return; h.fired = true; cls(el, 'holding', false); getCtl()?.press('switch' + n); pop(el, 0.8, 200); }, ASSIST_HOLD * 1000);
      s.hold = h; cls(el, 'holding', true);
    });
    const release = (e) => {
      const h = s.hold; if (!h || (e && e.pointerId != null && h.id != null && e.pointerId !== h.id)) return;
      cancelHold(s);
      if (!h.fired && e?.type !== 'pointercancel') { getCtl()?.press('assist' + n); pop(el, 1.2, 200); }
    };
    el.addEventListener('pointerup', release); el.addEventListener('pointercancel', release); el.addEventListener('lostpointercapture', release);
    E.team.appendChild(el);
    return s;
  });
  function cancelHold(s) { if (s.hold) { clearTimeout(s.hold.timer); s.hold = null; } cls(s.el, 'holding', false); }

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
      if (s.el !== el) { s.el = el; s.key = null; s.ic = el.querySelector('.nlc-ic'); s.cd = el.querySelector('.nlc-cd'); s.sec = el.querySelector('.nlc-sec'); s.nm = el.querySelector('.nlc-nm'); s.ring = el.querySelector('.nlc-ring'); s.ready = null; }
      const def = defs[i];
      const key = (u?.uid ?? u?.id ?? '') + ':' + (def ? (def.id || def.name) + (def.color || '') : 'none');
      if (s.key !== key) {
        s.key = key; s.ready = null;
        if (def) {
          s.ic.innerHTML = skillIconHTML(def); txt(s.nm, def.name || ''); el.title = (def.name || '') + (def.desc ? ' — ' + def.desc : ''); el.style.visibility = '';
          const kc = String(def.color || FX_COLOR[def.fx] || (i === 3 ? '#ffc53d' : '#3ef0ff'));
          el.style.setProperty('--kc', /^#[0-9a-f]{3,8}$/i.test(kc) ? kc : '#3ef0ff');
        }
        else el.style.visibility = 'hidden';
      }
      if (!def) continue;
      const total = Math.max(0.01, def.cd || 1);
      const left = Math.max(0, u?.cds?.[i] || 0);
      const cool = left > 0.02;
      cls(el, 'cool', cool);
      if (cool) { setVar(s.cd, '--p', clamp(left / total, 0, 1)); txt(s.sec, left >= 10 ? String(Math.ceil(left)) : left.toFixed(left < 1 ? 1 : 0)); }
      if (i === 3) cls(el, 'ready', !cool && u?.alive !== false);
      if (s.ready === false && !cool) {
        pop(el.querySelector('.nlc-face'), 1.18, 260);
        try { s.ring?.animate?.([{ opacity: 1, transform: 'scale(.92)' }, { opacity: 0.85, transform: 'scale(1.12)', offset: 0.35 }, { opacity: 0, transform: 'scale(1.42)' }], { duration: 520, easing: 'ease-out' }); } catch { /* old browsers */ }
      }
      s.ready = !cool;
    }
  }

  // ---- team ult gauge button
  let gaugeOv = null, lastGaugeReady = false;
  function gaugeValue() {
    if (gaugeOv != null) return gaugeOv;
    const g = num(ctx?.team?.gauge) ?? num(teamSys(ctx)?.gauge) ?? num(ctx?.teamGauge);
    return g;
  }
  function updGauge(ctl) {
    const g = gaugeValue();
    const el = ctl?.buttons?.teamult; if (!el) return;
    if (g === undefined) return;
    if (!ctl.usesV2?.('teamult')) ctl.declare?.(['teamult']);
    if (el._gEl === undefined) { el._gEl = el.querySelector('.nlc-gauge'); el._gPct = el.querySelector('.nlc-pct'); }
    const r = clamp(g / 100, 0, 1);
    if (el._gEl) setVar(el._gEl, '--g', r, 0.005);
    txt(el._gPct, r >= 1 ? 'HAZIR' : Math.floor(r * 100) + '%');
    const ready = r >= 1;
    cls(el, 'ready', ready);
    if (ready && !lastGaugeReady) { pop(el, 1.3, 300); toast('Takım Ultisi hazır!' + (finePointer() ? ' (T)' : '')); }
    lastGaugeReady = ready;
  }

  // ---- assist cooldowns (team.js assistCd:[s,s] / assistCdMax, or hud.setAssistCd)
  const assistOv = [null, null];
  function assistLeft(i, m) {
    const o = assistOv[i]; if (o) return o.left;
    const T = teamSys(ctx);
    return num(T?.assistCd?.[i]) ?? num(ctx?.team?.assistCd?.[i]) ?? num(ctx?.assistCd?.[i]) ?? num(m?.assistCd) ?? 0;
  }
  function assistMax(i) { return assistOv[i]?.max || num(teamSys(ctx)?.assistCdMax) || num(ctx?.assistCdMax) || 14; }

  // ---- first-time hint for the bench portraits (tap = assist, hold = switch)
  let hintShown = false, hintT = 0;
  function hintSeen() { try { return !!getS()?.flags?.hudAssistHint; } catch { return true; } }
  function showAssistHint() {
    if (hintShown || hintSeen()) { hintShown = true; return; }
    hintShown = true; hintT = 6.5;
    E.hint.textContent = touchy() && !finePointer()
      ? 'Portreye dokun: Destek çağır · Basılı tut: Kahraman değiştir'
      : 'Z / X: Destek çağır · 1 / 2: Kahraman değiştir (portreye basılı tutmak da değiştirir)';
    cls(E.hint, 'on', true);
    try { const S = getS(); if (S) { S.flags = S.flags || {}; S.flags.hudAssistHint = 1; saveSoon(); } } catch { /* ignore */ }
  }

  // ---- hero caps (fly / teleport) → controls
  let capsSet = null, capsFor = null, capsDirty = true, capsU = null, capsFly = null, capsTp = null;
  const capsTmp = { fly: false, teleport: false };
  function setHeroCaps(c) { capsSet = { fly: !!c?.fly, teleport: !!c?.teleport }; capsFor = ctx?.player || null; capsDirty = true; getCtl()?.declare?.(['fly']); }
  function applyCaps(ctl, u) {
    let fly, tp;
    if (capsSet && (capsFor === u || capsFor == null)) { fly = capsSet.fly; tp = capsSet.teleport; }
    else { const mv = u?.heroDef?.move || u?.def?.move || u?.move; fly = !!mv?.fly; tp = !!mv?.teleport; }
    if (capsDirty || u !== capsU || fly !== capsFly || tp !== capsTp) {
      capsDirty = false; capsU = u; capsFly = fly; capsTp = tp; capsTmp.fly = fly; capsTmp.teleport = tp; ctl?.setCaps?.(capsTmp);
    }
  }

  // ---- floating enemy bars + statuses (pooled)
  const pool = []; const used = new Map(); let vec = null;
  const eBuf = mkStBuf(4), pBuf = mkStBuf(6), bBuf = mkStBuf(6);
  function getBar(uid) {
    let b = used.get(uid);
    if (!b) {
      b = pool.pop();
      if (!b) { const el = mk('div', 'nlh-eb'); const t = mk('i', 't'); const f = mk('i', 'f'); const st = mk('span', 'st'); el.append(t, f, st); E.ebars.appendChild(el); b = { el, t, f, st, sig: null }; }
      used.set(uid, b); b.seen = true; b.f._x = b.t._x = undefined; b.sig = null; b.st.innerHTML = ''; b.snap = 2; cls(b.el, 'snap', true);
    }
    return b;
  }
  function project(p, y, cam) {
    if (!vec) vec = new (ctx.THREE?.Vector3 || p.constructor)();
    vec.set(p.x, p.y + y, p.z); vec.project(cam);
    return !(vec.z > 1 || vec.z < -1 || vec.x < -1.1 || vec.x > 1.1 || vec.y < -1.1 || vec.y > 1.1);
  }
  const headOf = (u) => (u.rig?.headY || u.headY || u.rig?.height || 1.8) * (u.rig?.root?.scale?.y || 1);
  function enemyStatusHTML(buf, n) {
    let h = '';
    for (let i = 0; i < n; i++) { const s = buf[i], inf = statusInfo(s.id, s.el); h += `<b style="--c:${inf.color}">${inf.glyph}${s.stacks > 1 ? '<small>' + s.stacks + '</small>' : ''}</b>`; }
    return h;
  }
  function floatBars(units, cam, lockU) {
    for (const b of used.values()) b.seen = false;
    if (cam && units && units.length) {
      for (const u of units) {
        if (!u || u.side === 'hero' || !u.alive || u.hp <= 0 || u.benched || u.hidden) continue;
        if (u.kind === 'boss' || u === curBoss) continue;
        if (u.rig?.root && u.rig.root.visible === false) continue;
        const ns = readStatuses(u, eBuf);
        const hurt = u.hp < u.maxHp;
        if (!hurt && ns === 0 && u !== lockU) continue;
        const p = u.pos || u.rig?.root?.position; if (!p) continue;
        if (!project(p, headOf(u) + 0.45, cam)) continue;
        const b = getBar(u.uid ?? u.id); b.seen = true;
        cls(b.el, 'hero', u.kind === 'hero'); cls(b.el, 'elite', u.kind === 'elite'); cls(b.el, 'full', !hurt);
        const half = u.kind === 'hero' ? 32 : u.kind === 'elite' ? 36 : 27;
        const x = (vec.x + 1) * 0.5 * W - half, y = (1 - vec.y) * 0.5 * H - 6;
        b.el.style.transform = `translate3d(${x.toFixed(1)}px,${y.toFixed(1)}px,0)`;
        setOp(b.el, 1); setX(b.f, u.hp / u.maxHp); setX(b.t, u.hp / u.maxHp);
        if (b.snap > 0 && --b.snap === 0) cls(b.el, 'snap', false);
        const sig = stSig(eBuf, ns);
        if (sig !== b.sig) { b.sig = sig; b.st.innerHTML = ns ? enemyStatusHTML(eBuf, ns) : ''; }
      }
    }
    for (const [k, b] of used) if (!b.seen) { setOp(b.el, 0); used.delete(k); pool.push(b); }
  }
  // status chip row (player panel / boss bar): rebuild on change, timer bars every frame
  function chipRow(el, buf, n) {
    const sig = stSig(buf, n);
    if (el._sig !== sig) {
      el._sig = sig;
      let h = '';
      for (let i = 0; i < n; i++) { const s = buf[i], inf = statusInfo(s.id, s.el); h += `<i class="nlh-si" style="--c:${inf.color}">${inf.glyph}${s.stacks > 1 ? '<small>' + s.stacks + '</small>' : ''}<u></u></i>`; }
      el.innerHTML = h;
      el._chips = el.querySelectorAll('.nlh-si');
      for (let i = 0; i < el._chips.length; i++) { const inf = statusInfo(buf[i].id, buf[i].el); el._chips[i].title = inf.name; el._chips[i]._mx = Math.max(buf[i].time, El.STATUSES?.[buf[i].id]?.time || 0); el._chips[i]._bar = el._chips[i].querySelector('u'); }
    }
    const ch = el._chips || [];
    for (let i = 0; i < n && i < ch.length; i++) { const c = ch[i]; if (buf[i].time > c._mx) c._mx = buf[i].time; setX(c._bar, buf[i].time / (c._mx || 1)); }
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
    if (disposed) return;
    const t = mk('div', 'nlh-toast'); t.textContent = String(text ?? '');
    E.toasts.appendChild(t);
    while (E.toasts.children.length > 3) E.toasts.firstChild.remove();
    pop(t, 0.8, 180);
    setTimeout(() => { t.classList.add('out'); setTimeout(() => t.remove(), 320); }, 2200);
  }

  // ---- reaction popups (pooled, 4 at once); fed by hud.reaction(), core event 'reaction' and elements.js reactionLog
  const rxPool = [], rxShown = new WeakSet();
  let rxIdx = 0, rxLogLast = null;
  for (let i = 0; i < 4; i++) { const el = mk('div', 'nlh-rx'); E.rxs.appendChild(el); rxPool.push(el); }
  try { const L = El.reactionLog; rxLogLast = L && L.length ? L[L.length - 1] : null; } catch { rxLogLast = null; }
  function reaction(info, o = {}) {
    if (disposed || info == null) return;
    if (typeof info === 'object') { if (rxShown.has(info)) return; rxShown.add(info); }
    const name = typeof info === 'string' ? info : (info.name || El.REACTION_BY_ID?.[info.id]?.name || '');
    if (!name) return;
    const color = o.color || (typeof info === 'object' && (info.color || El.REACTION_BY_ID?.[info.id]?.color)) || '#ffe36b';
    const tu = o.unit || (typeof info === 'object' ? info.targetUnit : null);
    const p = o.pos || tu?.pos || null;
    let x = W * 0.5, y = H * 0.38;
    if (p && ctx?.camera && project(p, tu ? headOf(tu) + 1.1 : 1.6, ctx.camera)) { x = (vec.x + 1) * 0.5 * W; y = (1 - vec.y) * 0.5 * H; }
    x = clamp(x, 90, W - 90); y = clamp(y, 70, H - 90);
    const el = rxPool[rxIdx++ % rxPool.length];
    el.style.setProperty('--c', color);
    el.innerHTML = `${esc(name.toLocaleUpperCase('tr-TR'))}!<small>TEPKİME</small>`;
    const base = `translate(${x.toFixed(0)}px,${y.toFixed(0)}px) translate(-50%,-50%)`;
    let a = null;
    try { a = el.animate?.([
      { opacity: 0, transform: base + ' scale(1.7)' }, { opacity: 1, transform: base + ' scale(1)', offset: 0.15 },
      { opacity: 1, transform: base + ' translateY(-14px) scale(1)', offset: 0.7 }, { opacity: 0, transform: base + ' translateY(-34px) scale(.95)' }],
    { duration: 1150, easing: 'ease-out', fill: 'forwards' }); } catch { a = null; }
    if (!a) { el.style.transform = base; setOp(el, 1); setTimeout(() => setOp(el, 0), 1100); }
  }
  function pollReactionLog() {
    const L = El.reactionLog; if (!L || !L.length) return;
    const last = L[L.length - 1]; if (last === rxLogLast) return;
    let i = rxLogLast ? L.lastIndexOf(rxLogLast) + 1 : 0;
    if (i <= 0) i = Math.max(0, L.length - 2);
    let shown = 0;
    for (; i < L.length; i++) {
      const r = L[i];
      const mine = !ctx?.player || r.srcUnit === ctx.player || r.targetUnit === ctx.player || r.srcUnit?.side === 'hero' || r.srcUnit?.owner?.side === 'hero';
      if (mine && shown < 2) { reaction(r); shown++; }
    }
    rxLogLast = last;
  }
  const offRx = Ev.on?.('reaction', (d) => reaction(d)) || noop;
  const offSub = Ev.on?.('subtitle', (d) => d && subtitle(d.text, d.who, d)) || noop;

  // ---- letterbox (counted, failsafe)
  let lbCount = 0, lbT = 0;
  function setCine(on) {
    cls(root, 'cine', on);
    const ctl = getCtl(); const cel = ctl && ctl.el; if (cel && cel.classList) cls(cel, 'cine', on);
    if (on) { ctl?.clear?.('attack'); ctl?.clear?.('block'); ctl?.clear?.('heavy'); for (const s of slots) cancelHold(s); }
  }
  function letterbox(on, o = {}) {
    if (disposed) return;
    if (o.force) lbCount = on ? 1 : 0;
    else if (on) lbCount++;
    else lbCount = Math.max(0, lbCount - 1);
    if (on) lbT = 15;
    setCine(lbCount > 0);
  }

  // ---- subtitles
  let subT = 0;
  function subtitlesOn() { try { return getS()?.settings?.subtitles !== false; } catch { return true; } }
  function subtitle(text, who, o = {}) {
    if (disposed) return;
    if (text == null || text === '' || !subtitlesOn()) { cls(E.sub, 'on', false); subT = 0; return; }
    const w = who == null ? '' : typeof who === 'object' ? nameOf(who) : String(who);
    E.sub.innerHTML = (w && w !== 'anlatici' ? `<b>${esc(w)}</b>` : '') + esc(text);
    cls(E.sub, 'on', true);
    subT = num(o.time) ?? clamp(1.6 + String(text).length * 0.055, 2.2, 7);
  }

  // ---- objective tracker
  let objKey = null;
  function objective(text, o = {}) {
    if (disposed) return;
    if (text == null || text === '') { cls(E.obj, 'on', false); objKey = null; return; }
    const prog = o.progress == null ? '' : String(o.progress);
    const key = text + '|' + prog + '|' + !!o.done;
    if (key === objKey) return;
    const changed = !objKey || objKey.split('|')[0] !== String(text);
    objKey = key;
    txt(E.objV, String(text)); txt(E.objP, prog); txt(E.objK, o.done ? 'HEDEF TAMAM ✔' : 'HEDEF');
    cls(E.obj, 'done', !!o.done); cls(E.obj, 'on', true);
    if (changed || o.done) pop(E.obj, 1.08, 240);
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
  let lastPlayer = null, lastHpR = 1, hitCool = 0, lastCombo = 0, comboHide = 0, lastBoss = null, curBoss = null, bossOv, lockOv;
  let lastGrade = null, lastPhaseN = -1;
  let disposed = false;

  function lockTarget() {
    let t = lockOv !== undefined ? lockOv : (ctx.lockTarget ?? ctx.director?.lockTarget ?? ctx.director?.target ?? null);
    if (!t || typeof t !== 'object' || !t.pos || t.alive === false || t.hp <= 0 || t.hidden || t.benched) t = null;
    return t;
  }
  function moverOf(u) {
    let m = null;
    try { m = typeof ctx.mover === 'function' ? ctx.mover(u) : null; } catch { m = null; }
    return m || u?.mover || null;
  }

  function update(dt = 0.016) {
    if (disposed || !ctx) return;
    dt = Math.min(0.1, Math.max(0, dt || 0));
    const u = ctx.player;
    const ctl = getCtl();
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
      if (pBarEl._mh !== mh) { pBarEl._mh = mh; pBarEl.style.setProperty('--seg', segPct(mh, 20).toFixed(3) + '%'); }
      cls(E.info, 'low', hpR < 0.3);
      txt(E.hpn, fmtN(u.hp || 0) + ' / ' + fmtN(mh) + (u.shield > 0 ? '  +' + fmtN(u.shield) : ''));
      // vignette
      setOp(E.vig, hpR < 0.35 && u.alive !== false ? +(0.35 + (0.35 - hpR) / 0.35 * 0.65).toFixed(2) : 0);
      hitCool -= dt;
      if (hpR < lastHpR - 0.015 && hitCool <= 0) {
        hitCool = 0.25;
        try {
          E.hitv.animate?.([{ opacity: Math.min(0.9, 0.35 + (lastHpR - hpR) * 4) }, { opacity: 0 }], { duration: 380, easing: 'ease-out' });
          E.por.animate?.([{ transform: 'translateX(0)', filter: 'brightness(1.8) saturate(.4)' }, { transform: 'translateX(-3px)', offset: 0.2 }, { transform: 'translateX(3px)', offset: 0.45 },
            { transform: 'translateX(-1px)', offset: 0.7 }, { transform: 'translateX(0)', filter: 'none' }], { duration: 260, easing: 'ease-out' });
        } catch { /* */ }
      }
      lastHpR = hpR;
      chipRow(E.sts, pBuf, readStatuses(u, pBuf));
    }
    // -- controls: skills, caps, fly state, charge ring, team ult gauge
    if (ctl && u) { decorate(ctl, u); applyCaps(ctl, u); }
    ctl?.update?.(dt);
    updGauge(ctl);
    // -- fly altitude
    const mv = u ? moverOf(u) : null;
    const flying = !!u && (mv?.state === 'fly' || u.flying === true || u.state === 'fly');
    ctl?.setFlying?.(flying);
    cls(E.alt, 'on', flying);
    if (flying) {
      const y = num(mv?.y) ?? num(u.pos?.y) ?? 0, lo = num(mv?.flyMin) ?? 2.5, hi = num(mv?.flyMax) ?? 6;
      const r = clamp((y - lo) / Math.max(0.1, hi - lo), 0, 1);
      if (E.altMk._r === undefined || Math.abs(E.altMk._r - r) > 0.01) { E.altMk._r = r; E.altMk.style.top = ((1 - r) * 100).toFixed(1) + '%'; }
      txt(E.altV, 'İRTİFA ' + y.toFixed(1) + ' m');
    }
    // -- team / assists
    const team = Array.isArray(ctx.team) ? ctx.team : (ctx.units || []).filter(x => x && x.side === 'hero' && x.kind === 'hero');
    const ai = typeof ctx.teamIndex === 'number' && team[ctx.teamIndex] ? ctx.teamIndex : team.indexOf(u);
    const v2a = !!ctl?.usesV2?.('assist');
    let si = 0;
    const scd = Math.max(0, ctx.switchCd || 0), scdMax = ctx.switchCdMax || 3;
    for (let i = 0; i < team.length && si < 2; i++) {
      if (i === ai) continue;
      const m = team[i]; if (!m) continue;
      const s = slots[si];
      if (s.unit !== m) { s.unit = m; setPortrait(s.por, m); s.el.title = nameOf(m); }
      cls(s.el, 'empty', false);
      const dead = m.alive === false || (m.hp ?? 1) <= 0;
      cls(s.el, 'dead', dead);
      setX(s.mini, (m.hp || 0) / Math.max(1, m.maxHp || 1));
      if (v2a) {
        txt(s.key, si ? 'X' : 'Z');
        if (assistOv[si] && assistOv[si].left > 0) assistOv[si].left = Math.max(0, assistOv[si].left - dt);
        const left = dead ? 0 : assistLeft(si, m), max = assistMax(si);
        const cool = !dead && left > 0.02;
        cls(s.el, 'cool', cool);
        cls(s.el, 'ast', !dead && !cool);
        cls(s.el, 'swcool', !dead && scd > 0.02);
        if (scd > 0.02) txt(s.sw, '⇄' + Math.ceil(scd));
        if (dead) txt(s.sec, '✖');
        else if (cool) { setVar(s.cd, '--p', clamp(left / max, 0, 1)); txt(s.sec, String(Math.ceil(left))); }
      } else {
        const cool = !dead && scd > 0.02;
        cls(s.el, 'cool', cool);
        if (dead) txt(s.sec, '✖');
        else if (cool) { setVar(s.cd, '--p', clamp(scd / scdMax, 0, 1)); txt(s.sec, String(Math.ceil(scd))); }
      }
      si++;
    }
    for (; si < 2; si++) { cls(slots[si].el, 'empty', true); slots[si].unit = null; cancelHold(slots[si]); }
    if (v2a && !hintShown && slots[0].unit && !root.classList.contains('cine')) showAssistHint();
    if (hintT > 0) { hintT -= dt; if (hintT <= 0) cls(E.hint, 'on', false); }
    // -- wave / timer
    const waves = Array.isArray(ctx.waves) ? ctx.waves.length : ctx.waves;
    const endless = ctx.config?.endless || !waves || !isFinite(waves);
    if (ctx.wave != null) { const w = Math.max(1, ctx.wave | 0); txt(E.wv, 'DALGA ' + (endless ? w : Math.min(w, waves) + '/' + waves)); } else txt(E.wv, '');
    const tl = ctx.config?.timeLimit, tm = ctx.time || 0;
    if (tl) { const rem = tl - tm; txt(E.tm, mmss(rem)); cls(E.tm, 'warn', rem <= 30); }
    else txt(E.tm, mmss(tm));
    // -- boss (phases from def.phases, statuses)
    const bc = bossOv === null ? null : (bossOv && bossOv.alive !== false && bossOv.hp > 0 ? bossOv : ctx.boss);
    const b = bc && bc.alive !== false && bc.hp > 0 ? bc : null;
    curBoss = b;
    if (b !== lastBoss) {
      lastBoss = b; cls(E.boss, 'on', !!b); cls(root, 'hasboss', !!b);
      if (b) { txt(E.bname, nameOf(b)); txt(E.btitle, (b.def?.title || 'BOSS') + (b.level ? ' · Sv. ' + b.level : '')); buildPhases(b); lastPhaseN = -1; }
    }
    if (b) {
      const mh = Math.max(1, b.maxHp || 1), r = clamp(b.hp / mh, 0, 1);
      bBar.set(r, (b.shield || 0) / mh, dt, b.uid ?? b.id);
      if (bbarEl._mh !== mh) { bbarEl._mh = mh; bbarEl.style.setProperty('--seg', segPct(mh, 30).toFixed(3) + '%'); }
      txt(E.bpct, Math.ceil(r * 100) + '%');
      let passed = 0;
      for (const p of phaseEls) { if (r <= p._f) passed++; if (!p._past && r <= p._f) { p._past = true; cls(p, 'past', true); pop(bbarEl, 1.06, 220); } }
      const ph = Math.max(num(b.phase) ?? 1, passed + 1), total = phaseEls.length + 1;
      if (ph !== lastPhaseN) { lastPhaseN = ph; txt(E.bph, 'FAZ ' + Math.min(ph, total) + '/' + total); if (ph > 1) pop(E.bph, 1.4, 260); }
      chipRow(E.bst, bBuf, readStatuses(b, bBuf));
    }
    // -- combo + grade + decay
    const combo = ctx.combo | 0;
    if (combo !== lastCombo) {
      if (combo >= 2) { txt(E.comboN, String(combo)); cls(E.combo, 'on', true); if (combo > lastCombo) pop(E.comboN, combo % 10 === 0 ? 1.7 : 1.4, 180); comboHide = 0; }
      lastCombo = combo;
    }
    const gr = comboGrade(combo);
    if (gr && gr !== lastGrade) {
      txt(E.grade, gr.g); txt(E.gradeL, gr.label); E.combo.style.setProperty('--gc', gr.color);
      if (lastGrade && gr.min > lastGrade.min) pop(E.grade, 1.9, 320);
      lastGrade = gr;
    }
    if (combo >= 2 && typeof ctx.comboAt === 'number') setX(E.decay, 1 - (tm - ctx.comboAt) / (ctx.comboWindow || 2));
    if (combo < 2) { comboHide += dt; if (comboHide > 0.15) { cls(E.combo, 'on', false); lastGrade = null; } }
    // -- lock-on reticle
    const lockU = lockTarget();
    ctl?.setLock?.(!!lockU);
    if (lockU && ctx.camera && project(lockU.pos, headOf(lockU) * 0.55, ctx.camera)) {
      E.lock.style.transform = `translate3d(${((vec.x + 1) * 0.5 * W).toFixed(1)}px,${((1 - vec.y) * 0.5 * H).toFixed(1)}px,0)`;
      cls(E.lock, 'on', true);
    } else cls(E.lock, 'on', false);
    // -- floating enemy bars
    floatBars(ctx.units, ctx.camera, lockU);
    // -- reactions, subtitles, letterbox failsafe
    pollReactionLog();
    if (subT > 0) { subT -= dt; if (subT <= 0) cls(E.sub, 'on', false); }
    if (lbCount > 0) { lbT -= dt; if (lbT <= 0) { lbCount = 0; setCine(false); } }
  }

  function dispose() {
    if (disposed) return; disposed = true; closeModal();
    window.removeEventListener('resize', onResize);
    try { offRx(); offSub(); } catch { /* ignore */ }
    for (const s of slots) cancelHold(s);
    const ctl = getCtl(); if (ctl?.el) cls(ctl.el, 'cine', false);
    // restore control buttons to neutral
    for (const s of sk) { if (s.el) { s.el.classList.remove('cool', 'ready'); s.el.style.visibility = ''; } }
    root.remove(); bigQ.length = 0;
  }

  return {
    update, toast, bigText, showPause, dispose, el: root,
    setHeroCaps, letterbox, subtitle, objective, reaction,
    setLockOn(unit) { lockOv = unit === undefined ? undefined : (unit || null); },
    setAssistCd(slot, left, max) { if (slot === 0 || slot === 1) assistOv[slot] = left == null ? null : { left: Math.max(0, +left || 0), max: +max || 14 }; },
    setTeamGauge(v) { gaugeOv = v == null ? null : clamp(+v || 0, 0, 100); },
    setBoss(unit) { bossOv = unit === undefined ? undefined : (unit || null); },
    get cinematic() { return lbCount > 0; },
  };
}
