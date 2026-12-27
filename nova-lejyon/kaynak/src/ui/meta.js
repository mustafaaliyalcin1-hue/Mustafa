// NOVA LEJYON — meta UI (agent ui-meta)
// Screens: 'inventory' (Envanter), 'missions' (Görevler), 'shop' (Mağaza).
// Exports: pickTeam(opts) → Promise<ids|null>, showResults(result, rewards, opts) → Promise<'home'|'retry'|'next'>, CSS.
// Everything uses in-game currencies only (altın / kristal / enerji). No real money anywhere.
import { getS, saveSoon } from '../core/save.js';
import { on, emit } from '../core/events.js';
import { fmt, dayKey, randi, clamp } from '../core/util.js';
import { injectCSS, h } from './dom.js';
import { ROSTER } from '../data/roster.js';
import { FACTIONS } from '../data/factions.js';
import * as Shell from './shell.js';
import * as P from '../meta/progression.js';
import * as Por from './portraits.js';
import * as Au from '../audio/audio.js';

// ---------------------------------------------------------------- CSS
export const CSS = `
.nm-screen{position:absolute;inset:0;display:flex;flex-direction:column;color:var(--c-text,#e8f4ff);
  padding:calc(var(--nl-top,60px) + 6px) calc(10px + var(--nl-sr,0px)) calc(8px + var(--nl-sb,0px)) calc(10px + var(--nl-sl,0px));
  box-sizing:border-box;overflow:hidden;font-family:inherit;background:linear-gradient(180deg,rgba(4,10,24,.55),rgba(4,10,24,.82))}
.nm-head{display:flex;align-items:center;gap:12px;flex-wrap:wrap;margin-bottom:10px}
.nm-head h2{margin:0;font-size:clamp(20px,4.2vw,30px);letter-spacing:2px;text-transform:uppercase;font-weight:900;
  background:linear-gradient(90deg,#fff,var(--c-cyan,#2de2ff));-webkit-background-clip:text;background-clip:text;color:transparent}
.nm-head .nm-sp{flex:1}
.nm-tabs{display:flex;gap:6px;flex-wrap:wrap}
.nm-tab{min-height:44px;padding:0 16px;border:1px solid rgba(45,226,255,.35);background:rgba(10,24,48,.7);color:var(--c-dim,#8fa6c4);
  font-weight:800;letter-spacing:1px;text-transform:uppercase;cursor:pointer;clip-path:polygon(10px 0,100% 0,calc(100% - 10px) 100%,0 100%);font-size:13px}
.nm-tab.on{background:linear-gradient(180deg,rgba(45,226,255,.35),rgba(45,226,255,.1));color:#fff;border-color:var(--c-cyan,#2de2ff)}
.nm-tab .nm-dot{display:inline-block;min-width:18px;height:18px;line-height:18px;border-radius:9px;background:#ff3b5c;color:#fff;font-size:11px;margin-left:6px;padding:0 4px}
.nm-body{flex:1;overflow-y:auto;overflow-x:hidden;-webkit-overflow-scrolling:touch;padding:2px 2px 24px}
.nm-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(112px,1fr));gap:10px}
.nm-grid.wide{grid-template-columns:repeat(auto-fill,minmax(210px,1fr))}
.nm-card{position:relative;background:linear-gradient(160deg,rgba(20,40,74,.92),rgba(8,16,34,.95));border:1px solid rgba(45,226,255,.22);
  padding:10px;cursor:pointer;clip-path:polygon(0 0,calc(100% - 12px) 0,100% 12px,100% 100%,12px 100%,0 calc(100% - 12px));
  transition:transform .15s,border-color .15s;display:flex;flex-direction:column;align-items:center;gap:6px;text-align:center;-webkit-tap-highlight-color:transparent}
.nm-card:hover{border-color:var(--c-cyan,#2de2ff)}
.nm-card:active{transform:scale(.97)}
.nm-card .nm-name{font-weight:800;font-size:13px;line-height:1.15}
.nm-card .nm-small{font-size:11px;color:var(--c-dim,#8fa6c4)}
.nm-count{position:absolute;right:8px;top:6px;font-weight:900;font-size:14px;color:#fff;text-shadow:0 0 6px #000}
.nm-icon{width:58px;height:58px;display:flex;align-items:center;justify-content:center;font-size:34px}
.nm-icon svg,.nm-icon img,.nm-portrait svg,.nm-portrait img,.nm-art svg,.nm-art img{width:100%;height:100%;display:block}
.nm-portrait{width:64px;height:64px;border-radius:6px;overflow:hidden;background:#0b1830;display:flex;align-items:center;justify-content:center;font-weight:900;color:#fff}
.nm-empty{padding:40px 10px;text-align:center;color:var(--c-dim,#8fa6c4);display:flex;flex-direction:column;align-items:center;gap:14px}
.nm-btn{min-height:44px;min-width:44px;padding:0 18px;border:none;cursor:pointer;font-weight:900;letter-spacing:1px;text-transform:uppercase;font-size:14px;
  color:#04121f;background:linear-gradient(180deg,#7ff3ff,var(--c-cyan,#2de2ff));clip-path:polygon(10px 0,100% 0,calc(100% - 10px) 100%,0 100%);
  display:inline-flex;align-items:center;justify-content:center;gap:6px;-webkit-tap-highlight-color:transparent;font-family:inherit}
.nm-btn:active{filter:brightness(1.2);transform:translateY(1px)}
.nm-btn.gold{background:linear-gradient(180deg,#ffe28a,var(--c-gold,#ffb636));color:#2a1600}
.nm-btn.ghost{background:rgba(20,40,74,.9);color:#cfe6ff;outline:1px solid rgba(45,226,255,.4)}
.nm-btn.danger{background:linear-gradient(180deg,#ff8a9b,#ff3b5c);color:#2a0008}
.nm-btn.small{min-height:36px;padding:0 12px;font-size:12px}
.nm-btn[disabled]{filter:grayscale(1) brightness(.6);cursor:default}
.nm-cost{display:inline-flex;align-items:center;gap:4px;font-weight:900;white-space:nowrap}
.nm-cost.bad{color:#ff6b80}
.nm-cur{width:18px;height:18px;display:inline-block;vertical-align:middle;flex:none}
.nm-cur svg{width:100%;height:100%;display:block}
.nm-bar{position:relative;height:12px;background:rgba(255,255,255,.08);border:1px solid rgba(45,226,255,.25);overflow:hidden;clip-path:polygon(4px 0,100% 0,calc(100% - 4px) 100%,0 100%)}
.nm-bar>i{position:absolute;left:0;top:0;bottom:0;background:linear-gradient(90deg,#1aa7ff,var(--c-cyan,#2de2ff));transition:width .5s}
.nm-bar.done>i{background:linear-gradient(90deg,#ffb636,#ffe28a)}
.nm-chips{display:flex;gap:6px;flex-wrap:wrap;justify-content:center}
.nm-chip{display:inline-flex;align-items:center;gap:4px;background:rgba(0,0,0,.35);padding:3px 8px;font-size:12px;font-weight:800;border-radius:3px;white-space:nowrap}
.nm-chip .nm-art,.nm-chip .nm-portrait,.nm-chip .nm-icon{width:20px;height:20px;font-size:14px;border-radius:3px}
.nm-section{margin:14px 0 8px;font-weight:900;letter-spacing:2px;text-transform:uppercase;font-size:14px;color:var(--c-gold,#ffb636);display:flex;align-items:center;gap:8px}
.nm-section:after{content:'';flex:1;height:1px;background:linear-gradient(90deg,rgba(255,182,54,.6),transparent)}
.nm-filters{display:flex;gap:6px;flex-wrap:wrap;margin-bottom:10px}
.nm-filters .nm-tab{min-height:36px;font-size:12px;padding:0 12px}
.nm-r1{--rc:#9ca3af}.nm-r2{--rc:#22c55e}.nm-r3{--rc:#3b82f6}.nm-r4{--rc:#a855f7}.nm-r5{--rc:#f59e0b}
.nm-card.nm-gear{border-color:var(--rc);box-shadow:inset 0 0 22px -8px var(--rc)}
.nm-card.nm-gear .nm-name{color:var(--rc)}
.nm-lvl{position:absolute;left:8px;top:6px;font-weight:900;font-size:13px;color:#fff;background:var(--rc,#3fa9ff);padding:0 5px;border-radius:2px;color:#061020}
.nm-wear{position:absolute;right:6px;bottom:6px;width:26px;height:26px;border-radius:50%;overflow:hidden;border:2px solid var(--c-cyan,#2de2ff)}
.nm-wear .nm-portrait{width:100%;height:100%}
/* overlay / modal */
.nm-ov{position:fixed;inset:0;z-index:70;display:flex;align-items:center;justify-content:center;background:rgba(2,6,16,.78);
  backdrop-filter:blur(4px);-webkit-backdrop-filter:blur(4px);animation:nmFade .2s ease;padding:max(10px,env(safe-area-inset-top,0px)) 10px max(10px,env(safe-area-inset-bottom,0px));box-sizing:border-box}
.nm-ov.full{background:radial-gradient(ellipse at center,rgba(10,30,60,.96),rgba(2,6,16,.98))}
@keyframes nmFade{from{opacity:0}to{opacity:1}}
.nm-dlg{position:relative;width:min(560px,100%);max-height:100%;overflow-y:auto;background:linear-gradient(170deg,rgba(18,36,70,.98),rgba(6,12,28,.98));
  border:1px solid var(--c-cyan,#2de2ff);box-shadow:0 0 40px rgba(45,226,255,.25);padding:16px;color:var(--c-text,#e8f4ff);
  clip-path:polygon(0 0,calc(100% - 18px) 0,100% 18px,100% 100%,18px 100%,0 calc(100% - 18px));animation:nmPop .22s cubic-bezier(.2,1.4,.4,1);box-sizing:border-box}
@keyframes nmPop{from{transform:scale(.85);opacity:0}to{transform:none;opacity:1}}
.nm-dlg h3{margin:0 0 10px;font-size:20px;letter-spacing:1.5px;text-transform:uppercase}
.nm-dlg .nm-desc{color:var(--c-dim,#9fb4d0);font-size:14px;line-height:1.45;margin:6px 0 10px}
.nm-actions{display:flex;gap:8px;justify-content:flex-end;flex-wrap:wrap;margin-top:14px}
.nm-x{position:absolute;right:10px;top:8px;width:44px;height:44px;background:none;border:none;color:#cfe6ff;font-size:24px;cursor:pointer}
.nm-gtop{display:flex;gap:14px;align-items:center}
.nm-gtop .nm-icon{width:84px;height:84px;font-size:52px;border:2px solid var(--rc);background:rgba(0,0,0,.3);box-shadow:0 0 20px -4px var(--rc)}
.nm-stats{display:grid;grid-template-columns:1fr auto;gap:4px 12px;margin:10px 0;font-size:14px}
.nm-stats b{color:#7ff3ff;text-align:right}
.nm-stats .nx{color:#4fd18b;font-size:12px;margin-left:6px}
.nm-pips{display:flex;gap:3px;margin:6px 0}
.nm-pips i{flex:1;height:8px;background:rgba(255,255,255,.1);transform:skewX(-20deg)}
.nm-pips i.on{background:var(--rc,#2de2ff);box-shadow:0 0 6px var(--rc)}
.nm-list{display:flex;flex-direction:column;gap:8px}
.nm-row{display:flex;align-items:center;gap:10px;padding:8px 10px;background:linear-gradient(90deg,rgba(20,40,74,.92),rgba(8,16,34,.9));
  border:1px solid rgba(45,226,255,.2);clip-path:polygon(0 0,calc(100% - 10px) 0,100% 10px,100% 100%,10px 100%,0 calc(100% - 10px))}
.nm-row .nm-grow{flex:1;min-width:0}
.nm-row .nm-name{font-weight:800}
.nm-row .nm-small{font-size:12px;color:var(--c-dim,#8fa6c4)}
.nm-row.click{cursor:pointer}
.nm-row.claimed{opacity:.55}
.nm-row.ready{border-color:var(--c-gold,#ffb636);box-shadow:inset 0 0 20px -8px var(--c-gold,#ffb636)}
/* missions */
.nm-mis{display:grid;grid-template-columns:1fr;gap:14px}
@media (min-width:900px),(orientation:landscape) and (min-width:700px){.nm-mis{grid-template-columns:minmax(280px,1fr) 1.4fr}}
.nm-cal{display:grid;grid-template-columns:repeat(7,1fr);gap:6px}
@media (max-width:520px){.nm-cal{grid-template-columns:repeat(4,1fr)}}
.nm-day{position:relative;padding:8px 4px;background:rgba(10,24,48,.85);border:1px solid rgba(45,226,255,.2);text-align:center;display:flex;flex-direction:column;align-items:center;gap:4px;min-height:96px;justify-content:space-between}
.nm-day .nm-dn{font-size:11px;font-weight:900;color:var(--c-dim,#8fa6c4);letter-spacing:1px}
.nm-day.today{border-color:var(--c-gold,#ffb636);box-shadow:0 0 18px -4px var(--c-gold,#ffb636),inset 0 0 14px -6px var(--c-gold,#ffb636);animation:nmGlow 1.6s infinite alternate}
.nm-day.got:after{content:'✔';position:absolute;inset:0;display:flex;align-items:center;justify-content:center;font-size:34px;color:#4fd18b;background:rgba(0,0,0,.55)}
.nm-day.d7{grid-column:span 1;background:linear-gradient(180deg,rgba(80,50,10,.6),rgba(10,24,48,.85))}
@keyframes nmGlow{from{filter:brightness(1)}to{filter:brightness(1.25)}}
.nm-timer{font-family:ui-monospace,monospace;font-weight:900;color:var(--c-gold,#ffb636);font-size:15px;white-space:nowrap}
/* shop */
.nm-offer{align-items:stretch;text-align:left;cursor:default}
.nm-offer .nm-otop{display:flex;gap:10px;align-items:center}
.nm-offer .nm-icon{width:54px;height:54px;flex:none}
.nm-offer .nm-buy{margin-top:auto;display:flex;align-items:center;justify-content:space-between;gap:8px}
.nm-offer.hot{border-color:var(--c-gold,#ffb636);box-shadow:inset 0 0 24px -8px var(--c-gold,#ffb636)}
.nm-tag{position:absolute;left:0;top:0;background:var(--c-gold,#ffb636);color:#2a1600;font-size:10px;font-weight:900;padding:2px 8px;letter-spacing:1px}
/* team picker */
.nm-team{width:min(980px,100%);height:100%;display:flex;flex-direction:column;gap:10px;color:var(--c-text,#e8f4ff)}
.nm-slots{display:grid;grid-template-columns:repeat(3,1fr);gap:8px}
.nm-slot{position:relative;min-height:96px;border:1px dashed rgba(45,226,255,.45);background:rgba(10,24,48,.7);display:flex;align-items:center;gap:10px;padding:8px;cursor:pointer;
  clip-path:polygon(0 0,calc(100% - 12px) 0,100% 12px,100% 100%,12px 100%,0 calc(100% - 12px))}
.nm-slot.full{border-style:solid;border-color:var(--c-cyan,#2de2ff);background:linear-gradient(160deg,rgba(30,70,120,.9),rgba(8,16,34,.95))}
.nm-slot .nm-portrait{width:72px;height:72px;flex:none}
.nm-slot .nm-n{position:absolute;left:6px;top:4px;font-weight:900;color:var(--c-gold,#ffb636);font-size:12px}
@media (max-width:560px){.nm-slot{flex-direction:column;text-align:center;gap:4px}.nm-slot .nm-portrait{width:56px;height:56px}}
.nm-pow{display:flex;align-items:center;gap:10px;flex-wrap:wrap;font-weight:900}
.nm-pow .big{font-size:22px;color:#7ff3ff}
.nm-pow .ok{color:#4fd18b}.nm-pow .low{color:#ff6b80}
.nm-hgrid{flex:1;overflow-y:auto;display:grid;grid-template-columns:repeat(auto-fill,minmax(96px,1fr));gap:8px;align-content:start;padding:2px}
.nm-hero{padding:6px}
.nm-hero .nm-portrait{width:100%;height:auto;aspect-ratio:1}
.nm-hero.sel{border-color:var(--c-gold,#ffb636);box-shadow:inset 0 0 18px -6px var(--c-gold,#ffb636)}
.nm-hero .nm-ord{position:absolute;right:6px;top:6px;width:24px;height:24px;border-radius:50%;background:var(--c-gold,#ffb636);color:#2a1600;font-weight:900;line-height:24px;font-size:13px}
.nm-stars{color:var(--c-gold,#ffb636);font-size:11px;letter-spacing:-1px}
/* results */
.nm-res{width:min(720px,100%);max-height:100%;overflow-y:auto;display:flex;flex-direction:column;align-items:center;gap:12px;text-align:center;color:var(--c-text,#e8f4ff)}
.nm-banner{font-size:clamp(44px,12vw,96px);font-weight:900;letter-spacing:8px;line-height:1;font-style:italic;animation:nmBan .7s cubic-bezier(.2,1.6,.4,1) both;
  background:linear-gradient(180deg,#fff7d6,#ffb636 55%,#b86a00);-webkit-background-clip:text;background-clip:text;color:transparent;filter:drop-shadow(0 0 18px rgba(255,182,54,.55))}
.nm-banner.lose{background:linear-gradient(180deg,#ffd6dc,#ff3b5c 55%,#7a0016);-webkit-background-clip:text;background-clip:text;filter:drop-shadow(0 0 18px rgba(255,59,92,.5))}
@keyframes nmBan{0%{transform:scale(2.6);opacity:0;letter-spacing:40px}100%{transform:none;opacity:1}}
.nm-rsub{color:var(--c-dim,#9fb4d0);font-weight:800;letter-spacing:2px;text-transform:uppercase;font-size:14px}
.nm-rstars{display:flex;gap:14px;justify-content:center;margin:4px 0}
.nm-rstars span{width:clamp(48px,12vw,72px);height:clamp(48px,12vw,72px);display:block;opacity:.25;filter:grayscale(1)}
.nm-rstars span svg{width:100%;height:100%}
.nm-rstars span.on{animation:nmStar .5s cubic-bezier(.2,1.8,.4,1) both;opacity:1;filter:drop-shadow(0 0 12px #ffb636)}
.nm-rstars span:nth-child(2){transform:translateY(-10px)}
@keyframes nmStar{0%{transform:scale(3) rotate(-90deg);opacity:0}100%{opacity:1}}
.nm-rstat{display:grid;grid-template-columns:repeat(auto-fit,minmax(120px,1fr));gap:8px;width:100%}
.nm-rstat div{background:rgba(10,24,48,.85);border:1px solid rgba(45,226,255,.2);padding:8px;animation:nmUp .4s both}
.nm-rstat small{display:block;color:var(--c-dim,#8fa6c4);font-size:11px;letter-spacing:1px;text-transform:uppercase}
.nm-rstat b{font-size:20px;color:#7ff3ff}
@keyframes nmUp{from{transform:translateY(20px);opacity:0}to{transform:none;opacity:1}}
.nm-rrw{display:flex;gap:8px;flex-wrap:wrap;justify-content:center}
.nm-rw{position:relative;width:78px;padding:6px 4px;background:linear-gradient(160deg,rgba(40,60,100,.9),rgba(8,16,34,.95));border:1px solid rgba(255,182,54,.5);
  display:flex;flex-direction:column;align-items:center;gap:2px;animation:nmFly .55s cubic-bezier(.2,1.4,.4,1) both}
.nm-rw .nm-icon,.nm-rw .nm-portrait,.nm-rw .nm-art{width:46px;height:46px;font-size:28px}
.nm-rw b{font-size:13px}
.nm-rw small{font-size:10px;color:var(--c-dim,#9fb4d0);line-height:1.1;max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
@keyframes nmFly{0%{transform:translateY(120px) scale(.3) rotate(25deg);opacity:0}100%{transform:none;opacity:1}}
/* chest open */
.nm-chestwrap{position:relative;width:240px;height:240px;display:flex;align-items:center;justify-content:center;cursor:pointer}
.nm-rays{position:absolute;inset:-60px;background:repeating-conic-gradient(from 0deg,rgba(255,226,138,.0) 0 10deg,rgba(255,226,138,.35) 10deg 20deg);
  border-radius:50%;opacity:0;transform:scale(.2);transition:opacity .4s,transform .6s;-webkit-mask:radial-gradient(circle,#000 20%,transparent 70%);mask:radial-gradient(circle,#000 20%,transparent 70%)}
.nm-chestwrap.open .nm-rays{opacity:1;transform:scale(1);animation:nmSpin 6s linear infinite}
@keyframes nmSpin{to{transform:rotate(360deg)}}
.nm-chest{position:relative;width:150px;height:120px;animation:nmShake .5s ease-in-out infinite;--cc:#2de2ff}
.nm-chest .b{position:absolute;left:0;right:0;bottom:0;height:78px;background:linear-gradient(180deg,#1c3d6e,#0a1830);border:3px solid var(--cc);box-shadow:0 0 24px var(--cc),inset 0 0 20px rgba(0,0,0,.6)}
.nm-chest .b:before{content:'';position:absolute;left:50%;top:-6px;width:26px;height:30px;margin-left:-13px;background:var(--cc);clip-path:polygon(50% 0,100% 30%,100% 100%,0 100%,0 30%)}
.nm-chest .l{position:absolute;left:-6px;right:-6px;top:4px;height:42px;background:linear-gradient(180deg,#2a5592,#132a50);border:3px solid var(--cc);border-radius:14px 14px 0 0;transform-origin:10% 100%;transition:transform .45s cubic-bezier(.5,-0.5,.3,1.6)}
.nm-chestwrap.open .nm-chest{animation:none}
.nm-chestwrap.open .nm-chest .l{transform:translate(-30px,-70px) rotate(-55deg)}
.nm-chest .g{position:absolute;left:10%;right:10%;top:40px;height:10px;background:#fff;border-radius:50%;filter:blur(8px);opacity:0;transition:opacity .3s}
.nm-chestwrap.open .nm-chest .g{opacity:1;height:30px;top:20px}
@keyframes nmShake{0%,100%{transform:rotate(0)}20%{transform:rotate(-6deg) translateY(-3px)}40%{transform:rotate(5deg)}60%{transform:rotate(-4deg) translateY(-2px)}80%{transform:rotate(3deg)}}
.nm-chestname{position:absolute;bottom:-34px;left:-40px;right:-40px;font-weight:900;letter-spacing:2px;text-transform:uppercase;text-align:center}
.nm-flash{position:fixed;inset:0;background:#fff;pointer-events:none;animation:nmFlash .6s ease-out forwards;z-index:75}
@keyframes nmFlash{from{opacity:.9}to{opacity:0}}
.nm-rwpop .nm-rrw{margin:10px 0}
`;

// ---------------------------------------------------------------- small helpers
const ROST = Object.fromEntries(ROSTER.map(r => [r.id, r]));
const heroName = (id) => ROST[id]?.name || String(id);
const heroRarity = (id) => { const c = ROST[id]?.shardCost || 30; return c >= 85 ? 5 : c >= 60 ? 4 : c >= 45 ? 3 : 2; };
const sfx = (n, o) => { try { Au.audio?.play?.(n, o); } catch { /* no audio */ } };
const toast = (t) => { try { if (Shell.toast) return Shell.toast(t); } catch { /* */ } console.log('[toast]', t); };
const hasDOM = () => typeof document !== 'undefined';
const pad2 = (n) => String(Math.max(0, Math.floor(n))).padStart(2, '0');
const hms = (sec) => `${pad2(sec / 3600)}:${pad2((sec % 3600) / 60)}:${pad2(sec % 60)}`;
const mmss = (sec) => `${pad2((sec || 0) / 60)}:${pad2((sec || 0) % 60)}`;
const safe = (fn, fb) => { try { const v = fn(); return v === undefined ? fb : v; } catch (e) { console.warn('[meta]', e); return fb; } };
const isEmptyRw = (rw) => !rw || rewardEntries(rw).length === 0;

async function ask(text) {
  try { if (Shell.confirm) return !!(await Shell.confirm(text)); } catch { /* */ }
  if (typeof window !== 'undefined' && window.confirm) return window.confirm(text);
  return true;
}
function afford(cost) {
  if (P.canAfford) return !!safe(() => P.canAfford(cost), false);
  const S = getS(); return (cost.gold || 0) <= S.gold && (cost.crystals || 0) <= S.crystals;
}
function doSpend(cost) {
  if (P.spend) return safe(() => P.spend(cost), false) !== false;
  const S = getS(); if (!afford(cost)) return false;
  S.gold -= cost.gold || 0; S.crystals -= cost.crystals || 0; emit('currency'); saveSoon(); return true;
}
function doGrant(rw) {
  if (P.grant) return safe(() => P.grant(rw), rw) || rw;
  const S = getS();
  S.gold += rw.gold || 0; S.crystals += rw.crystals || 0; S.energy += rw.energy || 0;
  for (const k in rw.items || {}) S.inventory.items[k] = (S.inventory.items[k] || 0) + rw.items[k];
  emit('currency'); emit('inventory'); saveSoon(); return rw;
}
function energyMax() { return P.ENERGY_MAX || 120; }
function energyCur() { return Math.floor(safe(() => P.energyNow?.(), getS().energy) ?? getS().energy); }

// currency glyphs (pure SVG, original art)
const CUR_SVG = {
  gold: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="10" fill="#ffb636" stroke="#fff1b8" stroke-width="1.5"/><circle cx="12" cy="12" r="6.5" fill="none" stroke="#b86a00" stroke-width="1.5"/><path d="M12 7.5l1.4 3h3.1l-2.5 1.9 1 3.1L12 13.6l-3 1.9 1-3.1L7.5 10.5h3.1z" fill="#fff1b8"/></svg>',
  crystals: '<svg viewBox="0 0 24 24"><path d="M12 2l7 7-7 13L5 9z" fill="#2de2ff" stroke="#d8fbff" stroke-width="1.2"/><path d="M5 9h14M12 2l-3 7 3 13 3-13z" fill="none" stroke="#0a6c8a" stroke-width="1"/></svg>',
  energy: '<svg viewBox="0 0 24 24"><path d="M14 1L4 14h7l-2 9 11-14h-7z" fill="#7dff6a" stroke="#e6ffd9" stroke-width="1.2"/></svg>',
  xp: '<svg viewBox="0 0 24 24"><path d="M12 2l3 6.5 7 .8-5.2 4.8 1.4 7L12 17.6 5.8 21l1.4-7L2 9.3l7-.8z" fill="#b56cff" stroke="#f0dcff" stroke-width="1.2"/></svg>',
  star: '<svg viewBox="0 0 24 24"><path d="M12 1.5l3.2 6.8 7.3.9-5.4 5 1.4 7.3L12 17.9l-6.5 3.6 1.4-7.3-5.4-5 7.3-.9z" fill="#ffb636" stroke="#fff1b8" stroke-width="1.2"/></svg>',
};
const CUR_TR = { gold: 'Altın', crystals: 'Kristal', energy: 'Enerji', xp: 'Deneyim' };
function cur(kind) {
  const s = h('span', { class: 'nm-cur' });
  const p = kind !== 'xp' && kind !== 'star' ? safe(() => Por.currencyIcon?.(kind), '') : '';
  s.innerHTML = (typeof p === 'string' && p.trim().startsWith('<')) ? p : (CUR_SVG[kind] || '');
  return s;
}

/** Render art string from portraits.js: SVG markup, data URL / path, or plain text/emoji. */
function art(str, cls = 'nm-art') {
  const d = h('div', { class: cls });
  if (str == null || str === '') return d;
  const s = String(str);
  if (s.trim().startsWith('<')) d.innerHTML = s;
  else if (/^(data:|blob:|https?:|\.{0,2}\/)/.test(s)) d.appendChild(h('img', { src: s, alt: '', draggable: 'false' }));
  else d.textContent = s;
  return d;
}
function heroArt(id, costume) {
  const c = costume || getS().heroes?.[id]?.costume || 'base';
  const s = safe(() => Por.portrait?.(id, c), '');
  const d = art(s, 'nm-portrait');
  if (!s) { d.textContent = heroName(id).slice(0, 2).toUpperCase(); d.style.background = FACTIONS[ROST[id]?.faction]?.color || '#0b1830'; }
  return d;
}
const itemDefs = () => P.ITEMS || {};
const itemDef = (id) => itemDefs()[id];
const itemName = (id) => itemDef(id)?.name || gearDef(id)?.name || String(id);
function itemArt(id) {
  const gd = !itemDef(id) && gearDef(id);
  let s = gd ? safe(() => Por.gearIcon?.(gd.slot, rarIdx(gd.rarity)), '') : safe(() => Por.itemIcon?.(id), '');
  if (!s) s = itemDef(id)?.icon || gearDef(id)?.icon || '◆';
  return art(s, 'nm-icon');
}
function isChest(id) {
  const d = itemDef(id);
  return !!(d && (d.chest || d.type === 'chest' || d.kind === 'chest' || d.category === 'chest' || d.cat === 'chest')) || /sandik|sandık|chest|kutu/i.test(id);
}

// ---- gear helpers
const SLOT_TR = { weapon: 'Silah', armor: 'Zırh', ring: 'Yüzük', emblem: 'Amblem' };
const SLOTS = ['weapon', 'armor', 'ring', 'emblem'];
const RAR_TR = () => P.RARITY_NAMES || ['', 'Sıradan', 'Nadir', 'Epik', 'Efsanevi', 'Kozmik'];
const RAR_COL = () => P.RARITY_COLORS || ['', '#9ca3af', '#22c55e', '#3b82f6', '#a855f7', '#f59e0b'];
const errText = (fb) => safe(() => P.lastError?.(), '') || fb;
const RAR_MAP = { common: 1, yaygin: 1, 'yaygın': 1, siradan: 1, 'sıradan': 1, gri: 1, uncommon: 2, seckin: 2, 'seçkin': 2, iyi: 2, rare: 3, nadir: 3,
  epic: 4, destansi: 4, 'destansı': 4, legendary: 5, efsanevi: 5, mitik: 5, mythic: 5 };
const STAT_TR = { hp: 'Can', atk: 'Saldırı', def: 'Savunma', crit: 'Kritik', spd: 'Hız', critDmg: 'Kritik Hasarı', lifesteal: 'Can Çalma' };
const GEAR_MAX = () => 10; // economy.js GEAR_MAX_LVL
function gearDefsList() { const G = P.GEAR_DEFS || {}; return Array.isArray(G) ? G : Object.entries(G).map(([id, d]) => ({ id, ...d })); }
function gearDef(id) { const G = P.GEAR_DEFS || {}; return Array.isArray(G) ? G.find(g => g.id === id) : G[id]; }
function rarIdx(r) { if (typeof r === 'number') return clamp(Math.round(r), 1, 5); return RAR_MAP[String(r || '').toLowerCase()] || 1; }
const gearOwned = () => getS().inventory?.gear || [];
const gearByUid = (uid) => gearOwned().find(g => g.uid === uid);
function wearerOf(uid) {
  const hs = getS().heroes || {};
  for (const id in hs) { const g = hs[id]?.gear; if (g) for (const sl in g) if (g[sl] === uid) return { heroId: id, slot: sl }; }
  return null;
}
function gearStatsOf(uid) {
  const r = safe(() => P.gearStats?.(uid), null);
  const st = (r && typeof r.stats === 'object') ? r.stats : r;
  if (st && typeof st === 'object') return st;
  const g = gearByUid(uid); const d = g && gearDef(g.id);
  return d?.stats || {};
}
function gearUpCost(uid) {
  return safe(() => P.gearUpgradeCost?.(uid), null);
}
function statText(k, v) {
  if (typeof v !== 'number') return String(v);
  // crit is in percentage points (economy.js), other stats are flat values
  if (k === 'crit' || k === 'critDmg' || k === 'lifesteal') return '+' + (+v.toFixed(1)) + '%';
  return '+' + (Number.isInteger(v) ? fmt(v) : (+v.toFixed(1)).toLocaleString('tr-TR'));
}
function statRows(st) { return Object.keys(st || {}).filter(k => STAT_TR[k] && typeof st[k] === 'number' && st[k] !== 0); }

// ---- rewards → display entries
function rewardEntries(rw) {
  const out = [];
  if (!rw || typeof rw !== 'object') return out;
  for (const k of ['gold', 'crystals', 'energy', 'xp']) if (rw[k]) out.push({ node: () => { const d = h('div', { class: 'nm-icon' }); d.appendChild(cur(k)).style.cssText = 'width:80%;height:80%'; return d; }, label: CUR_TR[k], n: rw[k], r: k === 'crystals' ? 4 : 2 });
  const sh = rw.shards || {};
  for (const id in sh) if (sh[id]) out.push({ node: () => heroArt(id), label: heroName(id) + ' Parçası', n: sh[id], r: heroRarity(id) });
  const it = rw.items || {};
  if (Array.isArray(it)) { for (const x of it) { const id = x?.id || x; out.push({ node: () => itemArt(id), label: itemName(id), n: x?.n || x?.count || 1, r: 2 }); } }
  else for (const id in it) if (it[id]) out.push({ node: () => itemArt(id), label: itemName(id), n: it[id], r: rarIdx(itemDef(id)?.rarity || 2) });
  if (rw.tickets) out.push({ node: () => itemArt('arena_bileti'), label: 'Arena Bileti', n: rw.tickets, r: 2 });
  for (const g of rw.gear || []) { const id = typeof g === 'string' ? g : g?.id; if (!id) continue; out.push({ node: () => itemArt(id), label: itemName(id), n: 1, r: rarIdx(gearDef(id)?.rarity) }); }
  return out;
}
function rewardChips(rw) {
  return h('div', { class: 'nm-chips' }, rewardEntries(rw).map(e => h('span', { class: 'nm-chip' }, e.node(), '×' + fmt(e.n))));
}
function rewardTiles(rw, baseDelay = 0) {
  return h('div', { class: 'nm-rrw' }, rewardEntries(rw).map((e, i) => {
    const t = h('div', { class: 'nm-rw nm-r' + e.r, style: `animation-delay:${baseDelay + i * 0.12}s;border-color:var(--rc)` }, e.node(), h('b', null, '×' + fmt(e.n)), h('small', null, e.label));
    return t;
  }));
}
async function showRewards(rw, title = 'Ödüller') {
  if (isEmptyRw(rw)) return;
  try { if (Shell.rewardPopup) return await Shell.rewardPopup(rw, { title }); } catch (e) { console.warn(e); }
  sfx('reward');
  return new Promise(res => {
    const ov = overlay({ title, body: h('div', { class: 'nm-rwpop' }, rewardTiles(rw)), buttons: [{ text: 'Harika!', cls: 'gold', onClick: () => true }], onClose: res });
    void ov;
  });
}
function costNode(cost) {
  const wrap = h('span', { class: 'nm-chips', style: 'justify-content:flex-start' });
  if (!cost) return wrap;
  const ok = afford(cost);
  for (const k of ['gold', 'crystals', 'energy']) if (cost[k]) wrap.appendChild(h('span', { class: 'nm-cost' + (ok ? '' : ' bad') }, cur(k), fmt(cost[k])));
  for (const id in cost.items || {}) {
    const have = getS().inventory?.items?.[id] || 0;
    wrap.appendChild(h('span', { class: 'nm-cost' + (have >= cost.items[id] ? '' : ' bad') }, (() => { const a = itemArt(id); a.style.cssText = 'width:20px;height:20px;font-size:14px'; return a; })(), `${fmt(have)}/${fmt(cost.items[id])}`));
  }
  if (cost.free || (!cost.gold && !cost.crystals && !cost.items)) wrap.appendChild(h('span', { class: 'nm-cost' }, 'ÜCRETSİZ'));
  return wrap;
}

// ---------------------------------------------------------------- overlay (own lightweight modal)
function uiRoot() { return document.getElementById('ui') || document.body; }
/** overlay({title, body:Node, buttons:[{text, cls, onClick→ return false to keep open}], full, onClose, closable}) → {el, close, setBody} */
function overlay(o) {
  const ov = h('div', { class: 'nm-ov' + (o.full ? ' full' : '') });
  const dlg = o.raw ? o.body : h('div', { class: 'nm-dlg' });
  let closed = false;
  const close = (v) => {
    if (closed) return; closed = true; document.removeEventListener('keydown', onKey);
    ov.style.transition = 'opacity .15s'; ov.style.opacity = '0';
    setTimeout(() => ov.remove(), 160); o.onClose?.(v);
  };
  const onKey = (e) => { if (e.key === 'Escape' && o.closable !== false) { e.stopPropagation(); close(null); } };
  const bodyWrap = h('div');
  const setBody = (n) => { bodyWrap.replaceChildren(n); };
  if (!o.raw) {
    if (o.closable !== false) dlg.appendChild(h('button', { class: 'nm-x', 'aria-label': 'Kapat', onclick: () => { sfx('ui_click'); close(null); } }, '✕'));
    if (o.title) dlg.appendChild(h('h3', null, o.title));
    if (o.body) bodyWrap.appendChild(o.body);
    dlg.appendChild(bodyWrap);
    if (o.buttons?.length) dlg.appendChild(h('div', { class: 'nm-actions' }, o.buttons.map(b => h('button', {
      class: 'nm-btn ' + (b.cls || ''), onclick: async () => { sfx('ui_click'); const r = await b.onClick?.(); if (r !== false) close(r); },
    }, b.text))));
  }
  ov.appendChild(dlg);
  if (o.closable !== false && !o.full) ov.addEventListener('click', (e) => { if (e.target === ov) close(null); });
  document.addEventListener('keydown', onKey);
  uiRoot().appendChild(ov);
  return { el: ov, dlg, close, setBody };
}

// generic screen scaffolding
function screenFrame(title, extraHead) {
  const tabs = h('div', { class: 'nm-tabs' });
  const head = h('div', { class: 'nm-head' }, h('h2', null, title), h('div', { class: 'nm-sp' }), extraHead || null);
  const body = h('div', { class: 'nm-body' });
  const root = h('div', { class: 'nm-screen' }, head, tabs, body);
  return { root, head, tabs, body };
}
function tabButtons(tabsEl, list, cur, onPick) {
  tabsEl.replaceChildren(...list.map(t => h('button', { class: 'nm-tab' + (t.id === cur ? ' on' : ''), onclick: () => { sfx('ui_click'); onPick(t.id); } }, t.label, t.dot ? h('span', { class: 'nm-dot' }, String(t.dot)) : null)));
}
/** Subscribe to state events and re-render (debounced). Returns unsub. */
function watch(names, fn) {
  let q = false;
  const k = () => { if (q) return; q = true; setTimeout(() => { q = false; fn(); }, 0); };
  const offs = names.map(n => on(n, k));
  return () => offs.forEach(f => f?.());
}
function register(name, def) {
  try { Shell.registerScreen?.(name, def); } catch (e) { console.warn('[meta] registerScreen', name, e); }
}

// ================================================================ INVENTORY
let invCleanup = null;
register('inventory', {
  title: 'Envanter', bg: 'home',
  mount(container, params = {}) {
    injectCSS(CSS);
    const st = { tab: params.tab || 'items', slot: 'all' };
    const F = screenFrame('Envanter');
    container.appendChild(F.root);
    const render = () => {
      const items = getS().inventory?.items || {};
      const chestCount = Object.keys(items).filter(id => isChest(id) && items[id] > 0).reduce((a, id) => a + items[id], 0);
      tabButtons(F.tabs, [{ id: 'items', label: 'Malzemeler' }, { id: 'gear', label: 'Ekipman' }, { id: 'chests', label: 'Sandıklar', dot: chestCount || 0 }], st.tab, (t) => { st.tab = t; render(); });
      F.body.replaceChildren(st.tab === 'gear' ? gearTab(st, render) : st.tab === 'chests' ? chestTab(render) : itemsTab(render));
    };
    render();
    const unw = watch(['inventory', 'currency', 'heroChanged', 'loaded', 'reset'], render);
    invCleanup = () => { unw(); };
  },
  unmount() { invCleanup?.(); invCleanup = null; },
});

function itemsTab(render) {
  const items = getS().inventory?.items || {};
  const ids = Object.keys(items).filter(id => items[id] > 0 && !isChest(id));
  const defOrder = Object.keys(itemDefs());
  ids.sort((a, b) => (defOrder.indexOf(a) - defOrder.indexOf(b)) || a.localeCompare(b));
  if (!ids.length) return h('div', { class: 'nm-empty' }, h('div', { style: 'font-size:46px' }, '📦'), 'Henüz malzemen yok. Görevleri tamamla ve savaş kazanarak malzeme topla!',
    h('button', { class: 'nm-btn', onclick: () => Shell.go?.('shop') }, 'Mağazaya Git'));
  return h('div', { class: 'nm-grid' }, ids.map(id => {
    const d = itemDef(id) || {};
    return h('div', { class: 'nm-card nm-r' + rarIdx(d.rarity || 2), onclick: () => { sfx('ui_open'); itemDetail(id, render); } },
      h('span', { class: 'nm-count' }, '×' + fmt(items[id])), itemArt(id), h('div', { class: 'nm-name' }, itemName(id)));
  }));
}
function itemDetail(id, render) {
  const d = itemDef(id) || {};
  const n = getS().inventory?.items?.[id] || 0;
  const body = h('div', null,
    h('div', { class: 'nm-gtop nm-r' + rarIdx(d.rarity || 2) }, itemArt(id), h('div', null,
      h('div', { style: 'font-weight:900;font-size:18px' }, itemName(id)),
      h('div', { class: 'nm-small', style: 'color:var(--c-dim,#8fa6c4)' }, 'Sahip olunan: ' + fmt(n)))),
    h('div', { class: 'nm-desc' }, d.desc || 'Kahraman geliştirmede kullanılan bir malzeme.'),
    d.use ? h('div', { class: 'nm-desc' }, 'Kullanım: ' + d.use) : null);
  const buttons = [];
  if (isChest(id) && n > 0) buttons.push({ text: 'Aç', cls: 'gold', onClick: () => { openChestFlow(id, 1).then(render); } });
  if (!isChest(id) && d.use && n > 0) buttons.push({ text: 'Kullan', cls: 'gold', onClick: async () => {
    const rw = safe(() => P.useItem?.(id), null);
    if (!rw) { sfx('ui_error'); toast(errText('Kullanılamadı.')); return false; }
    saveSoon(); render(); showRewards(rw, itemName(id)); return true;
  } });
  else if (!isChest(id)) buttons.push({ text: 'Laboratuvar', cls: 'ghost', onClick: () => { Shell.go?.('lab'); } });
  buttons.push({ text: 'Tamam', onClick: () => true });
  overlay({ title: 'Malzeme', body, buttons });
}

function gearTab(st, render) {
  const all = gearOwned();
  const filt = h('div', { class: 'nm-filters' }, [{ id: 'all', label: 'Tümü' }, ...SLOTS.map(s => ({ id: s, label: SLOT_TR[s] }))].map(f =>
    h('button', { class: 'nm-tab' + (st.slot === f.id ? ' on' : ''), onclick: () => { sfx('ui_click'); st.slot = f.id; render(); } }, f.label)));
  const list = all.filter(g => st.slot === 'all' || gearDef(g.id)?.slot === st.slot)
    .sort((a, b) => (rarIdx(gearDef(b.id)?.rarity) - rarIdx(gearDef(a.id)?.rarity)) || ((b.lvl || 0) - (a.lvl || 0)));
  if (!list.length) return h('div', null, filt, h('div', { class: 'nm-empty' }, h('div', { style: 'font-size:46px' }, '🛡️'),
    'Bu kategoride ekipman yok. Boss savaşları ve Mağaza\'daki Ekipman Sandığı ekipman verir.',
    h('button', { class: 'nm-btn', onclick: () => Shell.go?.('shop') }, 'Mağazaya Git')));
  return h('div', null, filt, h('div', { class: 'nm-grid' }, list.map(g => gearCard(g, () => gearDetail(g.uid, render)))));
}
function gearCard(g, onClick) {
  const d = gearDef(g.id) || {};
  const r = rarIdx(d.rarity);
  const stt = gearStatsOf(g.uid); const k = statRows(stt)[0];
  const w = wearerOf(g.uid);
  return h('div', { class: 'nm-card nm-gear nm-r' + r, onclick: () => { sfx('ui_open'); onClick(); } },
    h('span', { class: 'nm-lvl' }, '+' + (g.lvl || 0)), itemArt(g.id), h('div', { class: 'nm-name' }, d.name || g.id),
    h('div', { class: 'nm-small' }, (SLOT_TR[d.slot] || d.slot || '') + (k ? ' · ' + STAT_TR[k] + ' ' + statText(k, stt[k]) : '')),
    w ? h('div', { class: 'nm-wear', title: heroName(w.heroId) }, heroArt(w.heroId)) : null);
}
function gearDetail(uid, render) {
  const ov = overlay({ title: 'Ekipman', body: h('div'), buttons: [] });
  const draw = () => {
    const g = gearByUid(uid);
    if (!g) { ov.close(); return; }
    const d = gearDef(g.id) || {};
    const r = rarIdx(d.rarity);
    const lvl = g.lvl || 0, max = GEAR_MAX();
    const st = gearStatsOf(uid);
    const w = wearerOf(uid);
    const cost = lvl < max ? gearUpCost(uid) : null;
    const pips = h('div', { class: 'nm-pips nm-r' + r }, Array.from({ length: max }, (_, i) => h('i', { class: i < lvl ? 'on' : '' })));
    const upBtn = h('button', { class: 'nm-btn gold', disabled: lvl >= max ? true : null, onclick: async () => {
      if (cost && !afford(cost)) { sfx('ui_error'); toast(safe(() => P.missingText?.(cost), '') || 'Yetersiz kaynak!'); return; }
      const ok = safe(() => P.upgradeGear?.(uid), false);
      if (ok) { sfx('levelup'); toast(`${d.name || 'Ekipman'} +${(gearByUid(uid)?.lvl ?? lvl + 1)} oldu!`); emit('inventory'); saveSoon(); draw(); render(); }
      else { sfx('ui_error'); toast(errText(lvl >= max ? 'Maksimum seviyede.' : 'Geliştirme başarısız: kaynak yetersiz.')); }
    } }, lvl >= max ? 'Maksimum' : `Geliştir +${lvl + 1}`);
    const body = h('div', null,
      h('div', { class: 'nm-gtop nm-r' + r }, itemArt(g.id), h('div', null,
        h('div', { style: 'font-weight:900;font-size:19px;color:var(--rc)' }, (d.name || g.id) + '  +' + lvl),
        h('div', { style: 'color:var(--rc);font-weight:800;font-size:13px' }, (RAR_TR()[r] || '') + ' · ' + (SLOT_TR[d.slot] || d.slot || 'Ekipman')),
        w ? h('div', { style: 'display:flex;align-items:center;gap:6px;margin-top:6px;font-size:13px' }, (() => { const p = heroArt(w.heroId); p.style.cssText = 'width:28px;height:28px'; return p; })(), 'Kuşanan: ' + heroName(w.heroId)) : h('div', { class: 'nm-small', style: 'margin-top:6px;color:var(--c-dim,#8fa6c4);font-size:13px' }, 'Kimse kuşanmıyor'))),
      pips,
      d.desc ? h('div', { class: 'nm-desc' }, d.desc) : null,
      h('div', { class: 'nm-stats' }, statRows(st).flatMap(k => [h('span', null, STAT_TR[k]), h('b', null, statText(k, st[k]))])),
      lvl < max ? h('div', { style: 'display:flex;align-items:center;gap:10px;flex-wrap:wrap' }, h('span', { style: 'font-weight:800;font-size:13px' }, 'Geliştirme bedeli:'), cost ? costNode(cost) : h('span', { class: 'nm-small' }, 'altın + malzeme')) : null,
      h('div', { class: 'nm-actions' },
        w ? h('button', { class: 'nm-btn danger', onclick: () => {
          sfx('ui_click'); safe(() => P.unequip?.(w.heroId, w.slot), null);
          if (wearerOf(uid)) { const hs = getS().heroes[w.heroId]; if (hs?.gear) hs.gear[w.slot] = null; emit('heroChanged', { id: w.heroId }); }
          saveSoon(); toast('Ekipman çıkarıldı.'); draw(); render();
        } }, 'Çıkar') : null,
        h('button', { class: 'nm-btn ghost', onclick: () => { sfx('ui_click'); equipPicker(uid, () => { draw(); render(); }); } }, w ? 'Başkasına Ver' : 'Kuşan'),
        upBtn));
    ov.setBody(body);
  };
  draw();
}
function equipPicker(uid, done) {
  const g = gearByUid(uid); if (!g) return;
  const d = gearDef(g.id) || {}; const slot = d.slot || 'weapon';
  const ids = unlockedIds().sort((a, b) => powerOf(b) - powerOf(a));
  const cur = wearerOf(uid);
  const list = h('div', { class: 'nm-list' }, ids.map(id => {
    const curUid = getS().heroes?.[id]?.gear?.[slot];
    const curG = curUid && gearByUid(curUid);
    return h('div', { class: 'nm-row click', onclick: () => {
      if (cur?.heroId === id) { ov.close(); return; }
      sfx('ui_click');
      const r = safe(() => P.equip?.(id, slot, uid), undefined);
      if (r === false) { sfx('ui_error'); toast(errText('Kuşanılamadı.')); return; }
      if (!P.equip) { // fallback
        const S = getS(); if (cur) S.heroes[cur.heroId].gear[cur.slot] = null; S.heroes[id].gear = S.heroes[id].gear || {}; S.heroes[id].gear[slot] = uid;
        emit('heroChanged', { id });
      }
      saveSoon(); sfx('ui_buy'); toast(`${heroName(id)} kuşandı: ${d.name || 'ekipman'}`); ov.close(); done?.();
    } }, heroArt(id), h('div', { class: 'nm-grow' }, h('div', { class: 'nm-name' }, heroName(id)),
      h('div', { class: 'nm-small' }, `Güç ${fmt(powerOf(id))} · ${SLOT_TR[slot] || slot}: ${curG ? (gearDef(curG.id)?.name || curG.id) + ' +' + (curG.lvl || 0) : 'boş'}`)),
      cur?.heroId === id ? h('span', { class: 'nm-chip' }, 'Kuşanıyor') : h('span', { class: 'nm-btn small' }, 'Seç'));
  }));
  const ov = overlay({ title: `${SLOT_TR[slot] || 'Ekipman'} kuşan`, body: ids.length ? list : h('div', { class: 'nm-empty' }, 'Açılmış kahraman yok.'), buttons: [{ text: 'Vazgeç', cls: 'ghost', onClick: () => true }] });
}

function chestTab(render) {
  const items = getS().inventory?.items || {};
  const ids = Object.keys(items).filter(id => isChest(id) && items[id] > 0);
  if (!ids.length) return h('div', { class: 'nm-empty' }, h('div', { style: 'font-size:46px' }, '🎁'), 'Açılacak sandığın yok. Görevler, bosslar ve Mağaza sandık verir.',
    h('button', { class: 'nm-btn gold', onclick: () => Shell.go?.('shop') }, 'Mağazaya Git'));
  return h('div', { class: 'nm-grid wide' }, ids.map(id => {
    const d = itemDef(id) || {}; const n = items[id];
    return h('div', { class: 'nm-card nm-offer nm-r' + rarIdx(d.rarity || 3) },
      h('div', { class: 'nm-otop' }, itemArt(id), h('div', null, h('div', { class: 'nm-name' }, itemName(id)), h('div', { class: 'nm-small' }, 'Adet: ' + fmt(n)))),
      h('div', { class: 'nm-small' }, d.desc || 'İçinden rastgele ödüller çıkar.'),
      h('div', { class: 'nm-buy' },
        n > 1 ? h('button', { class: 'nm-btn ghost small', onclick: () => openChestFlow(id, Math.min(n, 10)).then(render) }, `${Math.min(n, 10)}× Aç`) : h('span'),
        h('button', { class: 'nm-btn gold', onclick: () => openChestFlow(id, 1).then(render) }, 'Aç')));
  }));
}
function mergeRw(a, b) {
  if (!b) return a;
  for (const k of ['gold', 'crystals', 'energy', 'xp']) if (b[k]) a[k] = (a[k] || 0) + b[k];
  for (const grp of ['shards', 'items']) if (b[grp] && !Array.isArray(b[grp])) { a[grp] = a[grp] || {}; for (const id in b[grp]) a[grp][id] = (a[grp][id] || 0) + b[grp][id]; }
  if (b.gear) a.gear = [...(a.gear || []), ...b.gear];
  return a;
}
let chestBusy = false;
async function openChestFlow(id, times = 1) {
  if (chestBusy) return; chestBusy = true;
  try {
    const total = {};
    let opened = 0;
    for (let i = 0; i < times; i++) {
      const rw = safe(() => P.openChest?.(id), null);
      if (!rw) break;
      opened++; mergeRw(total, rw);
    }
    if (!opened) { sfx('ui_error'); toast(errText('Sandık açılamadı.')); return; }
    emit('inventory'); saveSoon();
    const d = itemDef(id) || {};
    await chestAnimation(itemName(id) + (opened > 1 ? ` ×${opened}` : ''), (RAR_COL()[rarIdx(d.rarity || 3)] || '#2de2ff'));
    await showRewards(total, 'Sandıktan Çıkanlar');
  } finally { chestBusy = false; }
}
/** Satisfying chest open: shaking chest → flash → lid flies, rays spin. Tap skips. */
function chestAnimation(name, color = '#2de2ff') {
  if (!hasDOM()) return Promise.resolve();
  return new Promise(res => {
    const wrap = h('div', { class: 'nm-chestwrap' }, h('div', { class: 'nm-rays' }),
      h('div', { class: 'nm-chest', style: `--cc:${color}` }, h('div', { class: 'g' }), h('div', { class: 'b' }), h('div', { class: 'l' })),
      h('div', { class: 'nm-chestname', style: `color:${color}` }, name));
    let done = false; const timers = [];
    const finish = () => { if (done) return; done = true; timers.forEach(clearTimeout); ov.close(); };
    const ov = overlay({ raw: true, full: true, body: wrap, closable: false, onClose: () => res() });
    ov.el.addEventListener('click', () => { if (wrap.classList.contains('open')) finish(); else openNow(); });
    const openNow = () => {
      if (wrap.classList.contains('open')) return;
      wrap.classList.add('open'); sfx('unlock'); sfx('explosion', { vol: 0.35 });
      const fl = h('div', { class: 'nm-flash' }); uiRoot().appendChild(fl); setTimeout(() => fl.remove(), 650);
      timers.push(setTimeout(finish, 900));
    };
    sfx('charge');
    timers.push(setTimeout(openNow, 1100));
  });
}

// ================================================================ MISSIONS
let misCleanup = null;
function nextMidnight() { const d = new Date(); d.setHours(24, 0, 0, 0); return d.getTime(); }
function missionsList() { const M = P.MISSIONS || []; return Array.isArray(M) ? M : Object.entries(M).map(([id, m]) => ({ id, ...m })); }
function mState(m) {
  const s = safe(() => P.missionState?.(m.id), null) || getS().daily?.missions?.[m.id] || {};
  const goal = m.goal || s.goal || 1;
  const p = Math.min(goal, s.p ?? s.progress ?? 0);
  return { p, goal, claimed: !!s.claimed, done: (s.done ?? (p >= goal)) && !s.claimed };
}
function loginInfo() {
  const list = Array.isArray(P.LOGIN_REWARDS) ? P.LOGIN_REWARDS : Object.values(P.LOGIN_REWARDS || {});
  const d = getS().daily || {};
  const today = safe(() => P.loginRewardToday?.(), null);
  let idx = -1;
  if (typeof today === 'number') idx = today;
  else if (today && typeof today === 'object') {
    idx = list.indexOf(today);
    if (idx < 0 && typeof today.index === 'number') idx = today.index;
    if (idx < 0 && typeof today.day === 'number') idx = today.day - 1;
    if (idx < 0 && typeof today.idx === 'number') idx = today.idx;
  }
  const claimed = !!d.loginClaimed;
  if (idx < 0) idx = (claimed ? Math.max(0, (d.streak || 1) - 1) : (d.streak || 0)) % 7;
  idx = ((idx % 7) + 7) % 7;
  return { list, idx, claimed };
}
const rwOf = (e) => (e && (e.rewards || e.reward)) || e;

register('missions', {
  title: 'Görevler', bg: 'home',
  mount(container) {
    injectCSS(CSS);
    safe(() => P.checkDaily?.(), null);
    const timer = h('span', { class: 'nm-timer' });
    const F = screenFrame('Görevler', h('div', { style: 'display:flex;align-items:center;gap:6px;font-size:13px;font-weight:800' }, 'Yenilenme:', timer));
    container.appendChild(F.root);
    F.tabs.remove();
    let day = dayKey();
    const render = () => {
      const mis = missionsList();
      const L = loginInfo();
      // login calendar
      const cal = h('div', { class: 'nm-cal' }, Array.from({ length: 7 }, (_, i) => {
        const e = L.list[i];
        const got = i < L.idx || (i === L.idx && L.claimed);
        const isToday = i === L.idx && !L.claimed;
        const ents = rewardEntries(rwOf(e));
        const main = ents[0];
        return h('div', { class: 'nm-day' + (isToday ? ' today' : '') + (got ? ' got' : '') + (i === 6 ? ' d7' : ''), onclick: isToday ? claimLoginNow : null, style: isToday ? 'cursor:pointer' : null },
          h('span', { class: 'nm-dn' }, `${i + 1}. GÜN`),
          main ? (() => { const n = main.node(); n.style.cssText = 'width:40px;height:40px;font-size:26px'; return n; })() : h('div', { class: 'nm-icon' }, '?'),
          h('span', { style: 'font-size:12px;font-weight:900' }, main ? '×' + fmt(main.n) : ''),
          ents.length > 1 ? h('span', { class: 'nm-small', style: 'font-size:10px;color:var(--c-dim,#8fa6c4)' }, `+${ents.length - 1} ödül`) : null);
      }));
      const loginBox = h('div', null, h('div', { class: 'nm-section' }, '7 Günlük Giriş Ödülü'), cal,
        h('div', { style: 'display:flex;justify-content:center;margin-top:10px' },
          L.claimed ? h('button', { class: 'nm-btn ghost', disabled: true }, 'Bugünün ödülü alındı ✔') : h('button', { class: 'nm-btn gold', onclick: claimLoginNow }, `${L.idx + 1}. Gün Ödülünü Al`)),
        h('div', { class: 'nm-small', style: 'text-align:center;margin-top:6px;color:var(--c-dim,#8fa6c4);font-size:12px' }, 'Her gün giriş yap, 7. günde büyük ödülü kazan!'));
      // daily missions
      const states = mis.map(m => ({ m, s: mState(m) }));
      const ready = states.filter(x => x.s.done);
      states.sort((a, b) => (b.s.done - a.s.done) || (a.s.claimed - b.s.claimed));
      const misBox = h('div', null,
        h('div', { class: 'nm-section' }, `Günlük Görevler (${states.filter(x => x.s.claimed).length}/${states.length})`,
          ready.length > 1 ? h('button', { class: 'nm-btn gold small', onclick: claimAll }, 'Hepsini Al') : null),
        states.length ? h('div', { class: 'nm-list' }, states.map(({ m, s }) => h('div', { class: 'nm-row' + (s.claimed ? ' claimed' : s.done ? ' ready' : '') },
          h('div', { class: 'nm-grow' },
            h('div', { class: 'nm-name' }, m.name || m.id),
            m.desc ? h('div', { class: 'nm-small' }, m.desc) : null,
            h('div', { style: 'display:flex;align-items:center;gap:8px;margin-top:5px' },
              h('div', { class: 'nm-bar' + (s.p >= s.goal ? ' done' : ''), style: 'flex:1' }, h('i', { style: `width:${(100 * s.p / s.goal).toFixed(1)}%` })),
              h('span', { style: 'font-size:12px;font-weight:900;min-width:46px;text-align:right' }, `${fmt(s.p)}/${fmt(s.goal)}`)),
            h('div', { style: 'margin-top:5px' }, (() => { const c = rewardChips(m.reward || m.rewards); c.style.justifyContent = 'flex-start'; return c; })())),
          s.claimed ? h('button', { class: 'nm-btn ghost small', disabled: true }, 'Alındı') :
            s.done ? h('button', { class: 'nm-btn gold', onclick: () => claimOne(m) }, 'Al') :
              h('button', { class: 'nm-btn ghost small', onclick: () => goFor(m) }, 'Git')))) : h('div', { class: 'nm-empty' }, 'Bugün görev yok.'));
      F.body.replaceChildren(h('div', { class: 'nm-mis' }, loginBox, misBox));
    };
    async function claimLoginNow() {
      const rw = safe(() => P.claimLogin?.(), null);
      if (!rw) { sfx('ui_error'); toast('Bugünün giriş ödülü zaten alındı.'); render(); return; }
      saveSoon(); render(); await showRewards(rw, 'Giriş Ödülü');
    }
    async function claimOne(m) {
      const rw = safe(() => P.claimMission?.(m.id), null);
      if (!rw) { sfx('ui_error'); toast('Görev henüz tamamlanmadı.'); render(); return; }
      saveSoon(); render(); await showRewards(rw, 'Görev Ödülü');
    }
    async function claimAll() {
      const total = {};
      for (const m of missionsList()) if (mState(m).done) mergeRw(total, safe(() => P.claimMission?.(m.id), null));
      saveSoon(); render(); await showRewards(total, 'Görev Ödülleri');
    }
    function goFor(m) {
      // jump to a screen that progresses the mission (best guess from its event / id)
      const k = String(m.event || m.id || '');
      const map = [[/story|hikaye|stage/, 'story'], [/tower|kule/, 'tower'], [/arena/, 'arena'], [/boss/, 'worldboss'], [/multi|coklu/, 'multiverse'],
        [/level|seviye|skill|star|tier|upgrade/, 'lab'], [/gear|ekipman/, 'inventory'], [/costume|kostum/, 'costumes'], [/shop|buy|magaza/, 'shop'], [/daily|gunluk/, 'daily']];
      const hit = map.find(([re]) => re.test(k));
      sfx('ui_click'); Shell.go?.(hit ? hit[1] : 'story');
    }
    const tick = () => {
      timer.textContent = hms(Math.max(0, (nextMidnight() - Date.now()) / 1000));
      if (dayKey() !== day) { day = dayKey(); safe(() => P.checkDaily?.(), null); render(); }
    };
    tick();
    const iv = setInterval(tick, 1000);
    render();
    const unw = watch(['missions', 'mission', 'inventory', 'currency', 'daily', 'battleEnd', 'loaded', 'reset'], render);
    misCleanup = () => { clearInterval(iv); unw(); };
  },
  unmount() { misCleanup?.(); misCleanup = null; },
});

// ================================================================ SHOP (in-game currency only)
let shopCleanup = null;
function shopState() {
  const S = getS(); S.flags = S.flags || {};
  let st = S.flags.shop; const k = dayKey();
  if (!st || st.day !== k) st = S.flags.shop = { day: k, free: false, energy: 0, buys: {} };
  st.buys = st.buys || {};
  return st;
}
const ENERGY_PRICES = [50, 80, 120];
const GOLD_PACKS = [
  { id: 'g1', name: 'Altın Kesesi', gold: 12000, price: { crystals: 50 } },
  { id: 'g2', name: 'Altın Sandığı', gold: 40000, price: { crystals: 150 }, tag: '+%7' },
  { id: 'g3', name: 'Altın Hazinesi', gold: 120000, price: { crystals: 400 }, tag: 'EN İYİ' },
];
const BUNDLES = [
  { id: 'b_bio', name: 'Biyo-Çip Paketi', items: { bio_cip: 20 }, price: { gold: 15000 } },
  { id: 'b_bio2', name: 'Büyük Biyo-Çip Paketi', items: { bio_cip: 60 }, price: { crystals: 100 } },
  { id: 'b_book', name: 'Beceri Kitabı Paketi', items: { beceri_kitabi: 10 }, price: { gold: 20000 } },
  { id: 'b_dust', name: 'Kristal Tozu Paketi', items: { kristal_toz: 30 }, price: { gold: 18000 } },
  { id: 'b_tier', name: 'Tier Çekirdeği Paketi', items: { tier_cekirdek: 3 }, price: { crystals: 200 }, limit: 2 },
  { id: 'b_drink', name: 'Enerji İçeceği Paketi', items: { enerji_icecegi: 2 }, price: { crystals: 90 }, limit: 2 },
  { id: 'b_ticket', name: 'Arena Bileti Paketi', items: { arena_bileti: 3 }, price: { gold: 9000 }, limit: 3 },
];
/** Contents of a real economy chest (granted directly, not stored), with a fallback roll. */
function chestRoll(chestId, fallback) {
  return () => { const r = itemDef(chestId) && safe(() => P.rollChest?.(chestId), null); return r && Object.keys(r).length ? r : fallback(); };
}
/** pool of heroes for a box; normal = everything below 85 shards, cosmic = premium (85+) */
function heroPool(kind) {
  return ROSTER.filter(r => kind === 'cosmic' ? r.shardCost >= 85 : r.shardCost < 85 && (kind !== 'basic' || r.shardCost <= 55));
}
function rollShards(kind, picks, min, max) {
  const pool = heroPool(kind); const out = {};
  if (!pool.length) return out;
  for (let i = 0; i < picks; i++) {
    // weight: rarer heroes appear less often; locked heroes slightly favored so collection grows
    const ws = pool.map(r => (1 / heroRarity(r.id)) * (getS().heroes?.[r.id]?.unlocked ? 1 : 1.35));
    let x = Math.random() * ws.reduce((a, b) => a + b, 0), j = 0;
    while (j < pool.length - 1 && (x -= ws[j]) > 0) j++;
    const id = pool[j].id; out[id] = (out[id] || 0) + randi(min, max);
  }
  return out;
}
function rollGear(minR = 1) {
  const pid = safe(() => P.rollGear?.(0.2, minR, 5), null);
  if (typeof pid === 'string') return pid;
  const list = gearDefsList().filter(g => rarIdx(g.rarity) >= minR);
  if (!list.length) return null;
  const ws = list.map(g => [0, 10, 6, 3, 1.2, 0.4][rarIdx(g.rarity)]);
  let x = Math.random() * ws.reduce((a, b) => a + b, 0), j = 0;
  while (j < list.length - 1 && (x -= ws[j]) > 0) j++;
  return list[j].id;
}
function freeBoxRewards() {
  const rw = { gold: randi(4, 10) * 500 };
  const it = Object.keys(itemDefs()).filter(id => !isChest(id));
  if (it.length) { const id = it.includes('bio_cip') && Math.random() < 0.6 ? 'bio_cip' : it[randi(0, it.length - 1)]; rw.items = { [id]: randi(2, 6) }; }
  if (Math.random() < 0.45) rw.shards = rollShards('normal', 1, 2, 4);
  if (Math.random() < 0.25) rw.crystals = 20;
  return rw;
}

register('shop', {
  title: 'Mağaza', bg: 'home',
  mount(container, params = {}) {
    injectCSS(CSS);
    const st = { tab: params.tab || 'daily' };
    const F = screenFrame('Mağaza', h('div', { class: 'nm-small', style: 'font-size:12px;color:var(--c-dim,#8fa6c4)' }, 'Tüm ürünler oyun içi altın ve kristalle alınır.'));
    container.appendChild(F.root);
    const offer = (o) => {
      return h('div', { class: 'nm-card nm-offer' + (o.hot ? ' hot' : '') + (o.r ? ' nm-r' + o.r : '') },
        o.tag ? h('span', { class: 'nm-tag' }, o.tag) : null,
        h('div', { class: 'nm-otop', style: o.tag ? 'margin-top:10px' : null }, o.icon(), h('div', null, h('div', { class: 'nm-name' }, o.name), o.sub ? h('div', { class: 'nm-small' }, o.sub) : null)),
        o.desc ? h('div', { class: 'nm-small' }, o.desc) : null,
        h('div', { class: 'nm-buy' }, costNode(o.price),
          h('button', { class: 'nm-btn ' + (o.price.free ? 'gold' : ''), disabled: o.soldOut ? true : null, onclick: () => buy(o) }, o.soldOut ? (o.soldText || 'Tükendi') : (o.price.free ? 'Al' : 'Satın Al'))));
    };
    async function buy(o) {
      if (o.soldOut) return;
      if (!o.price.free && !afford(o.price)) { sfx('ui_error'); toast(o.price.crystals ? 'Yetersiz kristal!' : 'Yetersiz altın!'); return; }
      if (!o.price.free) {
        const parts = []; if (o.price.gold) parts.push(fmt(o.price.gold) + ' altın'); if (o.price.crystals) parts.push(fmt(o.price.crystals) + ' kristal');
        if (!(await ask(`${o.name} satın alınsın mı? Bedel: ${parts.join(' + ')}`))) return;
        if (!doSpend(o.price)) { sfx('ui_error'); toast('Satın alma başarısız: kaynak yetersiz.'); render(); return; }
      }
      const raw = o.roll();
      const rw = doGrant(raw);
      o.after?.();
      sfx('ui_buy'); saveSoon(); render();
      if (o.box) await chestAnimation(o.name, o.boxColor || '#2de2ff');
      await showRewards(rw, o.name);
    }
    const render = () => {
      const sh = shopState();
      tabButtons(F.tabs, [{ id: 'daily', label: 'Günlük', dot: sh.free ? 0 : 1 }, { id: 'heroes', label: 'Kahraman Kutuları' }, { id: 'res', label: 'Kaynaklar' }], st.tab, t => { st.tab = t; render(); });
      const sections = [];
      if (st.tab === 'daily') {
        const eUsed = sh.energy || 0;
        sections.push(h('div', { class: 'nm-section' }, 'Günlük Teklifler'), h('div', { class: 'nm-grid wide' },
          offer({ name: 'Günlük Bedava Kutu', sub: 'Her gün 1 kez', desc: 'Altın, malzeme ve bazen kristal ya da kahraman parçası içerir.', hot: true, tag: 'BEDAVA', box: true, boxColor: '#ffb636',
            icon: () => itemArt('sandik_gunluk'), price: { free: true }, soldOut: sh.free, soldText: 'Yarın tekrar',
            roll: chestRoll('sandik_gunluk', freeBoxRewards), after: () => { shopState().free = true; } }),
          offer({ name: 'Enerji Dolumu', sub: `Bugün ${eUsed}/3 · Enerji ${energyCur()}/${energyMax()}`, desc: '+60 enerji anında eklenir. Fiyat her alımda artar.',
            icon: () => { const d = h('div', { class: 'nm-icon' }); d.appendChild(cur('energy')).style.cssText = 'width:80%;height:80%'; return d; },
            price: { crystals: ENERGY_PRICES[Math.min(eUsed, 2)] }, soldOut: eUsed >= 3, soldText: 'Günlük sınır',
            roll: () => ({ energy: 60 }), after: () => { shopState().energy = (shopState().energy || 0) + 1; } }),
          ...(gearDefsList().length ? [offer({ name: 'Ekipman Sandığı', sub: `Bugün ${sh.buys.gearbox || 0}/5`, desc: itemDef('sandik_ekipman')?.desc || 'Rastgele bir ekipman (Nadir ve üstü şansı var).', box: true, boxColor: '#b56cff',
            icon: () => itemArt('sandik_ekipman'), price: { crystals: 120 }, soldOut: (sh.buys.gearbox || 0) >= 5, soldText: 'Günlük sınır', r: 4,
            roll: chestRoll('sandik_ekipman', () => { const id = rollGear(2); return id ? { gear: [id] } : { gold: 10000 }; }), after: () => { const b = shopState().buys; b.gearbox = (b.gearbox || 0) + 1; } })] : [])));
      }
      if (st.tab === 'heroes') {
        sections.push(h('div', { class: 'nm-section' }, 'Kahraman Parça Kutuları'), h('div', { class: 'nm-grid wide' },
          offer({ name: 'Bronz Kahraman Kutusu', sub: 'Altınla alınır', desc: '1 rastgele kahramandan 2-5 parça (yaygın kahramanlar).', box: true, boxColor: '#c98a4a', r: 2,
            icon: () => itemArt('sandik_gunluk'), price: { gold: 25000 }, roll: () => ({ shards: rollShards('basic', 1, 2, 5) }) }),
          offer({ name: 'Kahraman Kutusu', sub: 'Açılmış ya da kilitli', desc: '3 rastgele kahramandan 3-8 parça. Kilitli kahramanlar biraz daha sık çıkar.', box: true, boxColor: '#3fa9ff', r: 3,
            icon: () => itemArt('sandik_kahraman'), price: { crystals: 120 }, roll: () => ({ shards: rollShards('normal', 3, 3, 8) }) }),
          ...(itemDef('sandik_kahraman') ? [offer({ name: itemName('sandik_kahraman'), sub: 'Tek kahraman, bol parça', desc: itemDef('sandik_kahraman').desc, box: true, boxColor: '#38bdf8', r: 3,
            icon: () => itemArt('sandik_kahraman'), price: { crystals: 90 }, roll: chestRoll('sandik_kahraman', () => ({ shards: rollShards('normal', 1, 6, 10) })) })] : []),
          offer({ name: 'Kozmik Kutu', sub: 'Efsanevi varlıklar', desc: 'Kozmik ve Karanlık Konsey gibi en güçlü kahramanlardan 2 kez 5-12 parça.', box: true, boxColor: '#e879f9', r: 5, hot: true, tag: 'EFSANEVİ',
            icon: () => itemArt('sandik_kozmik'), price: { crystals: 450 }, roll: () => ({ shards: rollShards('cosmic', 2, 5, 12) }) })),
          h('div', { class: 'nm-section' }, 'Kutu İçerikleri'),
          h('div', { class: 'nm-small', style: 'color:var(--c-dim,#8fa6c4);font-size:12px;line-height:1.6' },
            'Kahraman Kutusu: ' + heroPool('normal').map(r => r.name).join(', ') + '.', h('br'),
            'Kozmik Kutu: ' + heroPool('cosmic').map(r => r.name).join(', ') + '.'));
      }
      if (st.tab === 'res') {
        sections.push(h('div', { class: 'nm-section' }, 'Altın (kristal karşılığı)'), h('div', { class: 'nm-grid wide' }, GOLD_PACKS.map(g => offer({
          name: g.name, sub: fmt(g.gold) + ' altın', tag: g.tag, icon: () => { const d = h('div', { class: 'nm-icon' }); d.appendChild(cur('gold')).style.cssText = 'width:80%;height:80%'; return d; },
          price: g.price, roll: () => ({ gold: g.gold }) }))));
        const defs = itemDefs(); const haveDefs = Object.keys(defs).length > 0;
        const bundles = BUNDLES.filter(b => !haveDefs || Object.keys(b.items).every(id => defs[id]));
        if (bundles.length) sections.push(h('div', { class: 'nm-section' }, 'Malzeme Paketleri'), h('div', { class: 'nm-grid wide' }, bundles.map(b => {
          const used = sh.buys[b.id] || 0; const id0 = Object.keys(b.items)[0];
          return offer({ name: b.name, sub: Object.entries(b.items).map(([id, n]) => `${itemName(id)} ×${n}`).join(', ') + (b.limit ? ` · Bugün ${used}/${b.limit}` : ''),
            desc: itemDef(id0)?.desc, icon: () => itemArt(id0), price: b.price, soldOut: b.limit && used >= b.limit, soldText: 'Günlük sınır',
            roll: () => ({ items: { ...b.items } }), after: () => { const bb = shopState().buys; bb[b.id] = (bb[b.id] || 0) + 1; } });
        })));
      }
      F.body.replaceChildren(...sections);
    };
    render();
    const unw = watch(['currency', 'inventory', 'loaded', 'reset'], render);
    shopCleanup = () => unw();
  },
  unmount() { shopCleanup?.(); shopCleanup = null; },
});

// ================================================================ TEAM PICKER
function unlockedIds() {
  let ids = safe(() => P.unlockedHeroes?.(), null);
  if (Array.isArray(ids)) ids = ids.map(x => (typeof x === 'string' ? x : x?.id)).filter(Boolean);
  else { const hs = getS().heroes || {}; ids = Object.keys(hs).filter(k => hs[k]?.unlocked); }
  return ids;
}
function powerOf(id) { return Math.round(safe(() => P.power?.(id) ?? P.heroStats?.(id)?.power, 0) || 0); }
function teamPow(ids) { const v = safe(() => P.teamPower?.(ids), null); return typeof v === 'number' ? Math.round(v) : ids.reduce((a, id) => a + powerOf(id), 0); }
const MODE_TR = { story: 'Hikâye', worldboss: 'Dünya Bossu', tower: 'Sonsuz Kule', arena: 'Arena', multiverse: 'Çoklu Evren', daily: 'Günlük Operasyon' };

/**
 * Full-screen team picker. Resolves with the chosen hero ids (1..3) or null if cancelled.
 * opts: { mode, recommendedPower, title, min=1, max=3 }
 */
export function pickTeam(opts = {}) {
  if (!hasDOM()) return Promise.resolve(null);
  injectCSS(CSS);
  const max = opts.max || 3, min = opts.min || 1;
  const avail = unlockedIds();
  const sorted = [...avail].sort((a, b) => powerOf(b) - powerOf(a));
  let sel = (getS().team || []).filter(id => avail.includes(id)).slice(0, max);
  if (!sel.length) sel = sorted.slice(0, max);
  return new Promise(resolve => {
    const root = h('div', { class: 'nm-team' });
    const ov = overlay({ raw: true, full: true, body: root, closable: true, onClose: (v) => resolve(v || null) });
    const draw = () => {
      const tp = teamPow(sel); const rec = opts.recommendedPower || 0;
      const slots = h('div', { class: 'nm-slots' }, Array.from({ length: max }, (_, i) => {
        const id = sel[i];
        if (!id) return h('div', { class: 'nm-slot' }, h('span', { class: 'nm-n' }, String(i + 1)), h('div', { style: 'flex:1;text-align:center;color:var(--c-dim,#8fa6c4);font-weight:800' }, '+ Kahraman seç'));
        const hs = getS().heroes?.[id] || {};
        return h('div', { class: 'nm-slot full', onclick: () => { sfx('ui_click'); sel.splice(i, 1); draw(); } },
          h('span', { class: 'nm-n' }, i === 0 ? 'LİDER' : String(i + 1)), heroArt(id),
          h('div', { style: 'min-width:0' }, h('div', { style: 'font-weight:900' }, heroName(id)),
            h('div', { class: 'nm-stars' }, '★'.repeat(hs.stars || 1)),
            h('div', { style: 'font-size:12px;color:#7ff3ff;font-weight:800' }, 'Güç ' + fmt(powerOf(id))),
            h('div', { style: 'font-size:11px;color:var(--c-dim,#8fa6c4)' }, 'Sv. ' + (hs.level || 1) + ' · Çıkar')));
      }));
      const pow = h('div', { class: 'nm-pow' }, h('span', null, 'Takım Gücü'), h('span', { class: 'big' }, fmt(tp)),
        rec ? h('span', { class: tp >= rec ? 'ok' : 'low' }, `Önerilen: ${fmt(rec)} ${tp >= rec ? '✔' : '⚠ Zorlu olabilir'}`) : null);
      const grid = h('div', { class: 'nm-hgrid' }, sorted.map(id => {
        const k = sel.indexOf(id); const hs = getS().heroes?.[id] || {};
        return h('div', { class: 'nm-card nm-hero' + (k >= 0 ? ' sel' : ''), onclick: () => {
          if (k >= 0) sel.splice(k, 1);
          else if (sel.length >= max) { sfx('ui_error'); toast(`En fazla ${max} kahraman seçebilirsin.`); return; }
          else sel.push(id);
          sfx('switch'); draw();
        } }, k >= 0 ? h('span', { class: 'nm-ord' }, String(k + 1)) : null, heroArt(id),
          h('div', { class: 'nm-name', style: 'font-size:12px' }, heroName(id)), h('div', { class: 'nm-stars' }, '★'.repeat(hs.stars || 1)),
          h('div', { class: 'nm-small', style: 'color:#7ff3ff;font-weight:800' }, fmt(powerOf(id))));
      }));
      const start = h('button', { class: 'nm-btn gold', disabled: sel.length < min ? true : null, onclick: () => {
        if (sel.length < min) { sfx('ui_error'); toast('En az bir kahraman seç.'); return; }
        getS().team = [...sel]; saveSoon(); emit('teamChanged', [...sel]); sfx('ui_buy'); ov.close([...sel]);
      } }, opts.startText || 'Başla ▶');
      root.replaceChildren(
        h('div', { class: 'nm-head', style: 'margin:0' }, h('h2', null, opts.title || 'Takım Seç'),
          h('span', { class: 'nm-rsub' }, MODE_TR[opts.mode] || opts.mode || ''), h('div', { class: 'nm-sp' }),
          h('button', { class: 'nm-btn ghost small', onclick: () => { sfx('ui_click'); sel = sorted.slice(0, max); draw(); } }, 'Otomatik')),
        slots, pow, avail.length ? grid : h('div', { class: 'nm-empty' }, 'Açılmış kahraman yok.'),
        h('div', { class: 'nm-actions', style: 'margin:0;padding-bottom:env(safe-area-inset-bottom,0px)' },
          h('button', { class: 'nm-btn ghost', onclick: () => { sfx('ui_click'); ov.close(null); } }, 'Vazgeç'), start));
    };
    draw();
    sfx('ui_open');
  });
}

// ================================================================ RESULTS
/**
 * Post-battle results. result = battle Result; rewards = granted rewards (display only).
 * opts: { retry?:bool (default true), next?:bool|string label, title?, sub? } → resolves 'home' | 'retry' | 'next'
 */
export function showResults(result = {}, rewards = null, opts = {}) {
  if (!hasDOM()) return Promise.resolve('home');
  injectCSS(CSS);
  const win = !!result.win;
  const stars = win ? clamp(result.stars ?? 1, 0, 3) : 0;
  return new Promise(resolve => {
    const root = h('div', { class: 'nm-res' });
    const ov = overlay({ raw: true, full: true, body: root, closable: false, onClose: (v) => resolve(v || 'home') });
    const timers = [];
    const starEls = [0, 1, 2].map(() => { const s = h('span'); s.innerHTML = CUR_SVG.star; return s; });
    const stat = (label, val, i) => h('div', { style: `animation-delay:${0.5 + i * 0.1}s` }, h('small', null, label), h('b', null, val));
    const stats = [stat('Süre', mmss(result.time || 0), 0), stat('Yok Edilen', fmt(result.kills || 0), 1), stat('Verilen Hasar', fmt(result.damageDealt || 0), 2)];
    if (result.bossDamage) stats.push(stat('Boss Hasarı', fmt(result.bossDamage), 3));
    const btn = (text, val, cls) => h('button', { class: 'nm-btn ' + (cls || ''), onclick: () => { sfx('ui_click'); timers.forEach(clearTimeout); ov.close(val); } }, text);
    const sub = opts.sub || (result.quit ? 'Savaştan çekildin' : win ? (opts.title || 'Görev tamamlandı') : (opts.title || 'Takımın yenildi'));
    const hasRw = !isEmptyRw(rewards);
    root.append(
      h('div', { class: 'nm-banner' + (win ? '' : ' lose') }, win ? 'ZAFER' : 'YENİLGİ'),
      h('div', { class: 'nm-rsub' }, sub),
      win ? h('div', { class: 'nm-rstars' }, starEls) : null,
      h('div', { class: 'nm-rstat' }, stats),
      hasRw ? h('div', { class: 'nm-section', style: 'width:100%' }, 'Ödüller') : null,
      hasRw ? rewardTiles(rewards, 0.9 + stars * 0.35) : (win ? null : h('div', { class: 'nm-small', style: 'color:var(--c-dim,#9fb4d0)' }, 'İpucu: Laboratuvar\'da kahramanlarını geliştir, ekipman kuşan ve tekrar dene!')),
      h('div', { class: 'nm-actions', style: 'justify-content:center;width:100%' },
        btn('Ana Menü', 'home', 'ghost'),
        opts.retry !== false ? btn('Tekrar', 'retry', win && opts.next ? 'ghost' : '') : null,
        opts.next && win ? btn(typeof opts.next === 'string' ? opts.next : 'Sonraki ▶', 'next', 'gold') : null));
    sfx(win ? 'victory' : 'defeat');
    for (let i = 0; i < stars; i++) timers.push(setTimeout(() => { starEls[i].classList.add('on'); sfx('coin', { pitch: 1 + i * 0.15 }); }, 650 + i * 350));
    if (hasRw) timers.push(setTimeout(() => sfx('reward'), (0.9 + stars * 0.35) * 1000));
  });
}
