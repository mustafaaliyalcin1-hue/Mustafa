// NOVA LEJYON — meta UI (agent ui-meta, v2: ui-meta-v2)
// Screens: 'inventory' (Envanter), 'missions' (Görevler), 'shop' (Mağaza).
// Exports: pickTeam(opts) → Promise<ids|null>, showResults(result, rewards, opts) → Promise<'home'|'retry'|'next'>, CSS,
//          v2 helpers: checkRequirements(ids, requires, o), comboGrade(result, extra), resultExtras(result, opts),
//          dailyDeals(day), classChestRoll(cls, rng), SHOP_TICKETS, CLASS_CHEST_PRICE.
// Everything uses in-game currencies only (altın / kristal / enerji / Çağrı Bileti / Etkinlik Jetonu). No real money anywhere.
import { getS, saveSoon } from '../core/save.js';
import { on, emit } from '../core/events.js';
import { fmt, dayKey, randi, clamp, seeded, hashStr } from '../core/util.js';
import { injectCSS, h } from './dom.js';
import { ROSTER } from '../data/roster.js';
import { FACTIONS } from '../data/factions.js';
import * as Shell from './shell.js';
import * as P from '../meta/progression.js';
import * as Por from './portraits.js';
import * as Au from '../audio/audio.js';
import * as HR from '../data/heroes.js';
import * as TeamM from '../combat/team.js';
import * as ElM from '../combat/elements.js';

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
@media (max-width:520px){.nm-tabs{flex-wrap:nowrap;overflow-x:auto;-webkit-overflow-scrolling:touch}.nm-tabs .nm-tab{flex:none}}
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

/* ---- v2 */
.nm-r6{--rc:#f43f5e}
.nm-was{font-size:11px;color:var(--c-dim,#8fa6c4);font-weight:700}
.nm-team .nm-tinfo{display:flex;flex-direction:column;gap:6px}
.nm-reqs,.nm-syns{display:flex;align-items:center;gap:6px;flex-wrap:wrap;font-size:12px}
.nm-reqs>b,.nm-syns>b{color:var(--c-gold,#ffb636);letter-spacing:1px;text-transform:uppercase;font-size:11px}
.nm-rq{display:inline-flex;align-items:center;gap:4px;padding:3px 8px;font-weight:800;border-radius:3px;background:rgba(0,0,0,.35);border:1px solid rgba(255,255,255,.15)}
.nm-rq.ok{color:#4fd18b;border-color:rgba(79,209,139,.5)}.nm-rq.no{color:#ff6b80;border-color:rgba(255,107,128,.6)}
.nm-rq .nm-portrait{border-radius:50%}
.nm-syn{padding:3px 8px;font-weight:800;border-radius:3px;background:linear-gradient(90deg,rgba(181,108,255,.35),rgba(45,226,255,.2));border:1px solid rgba(181,108,255,.6);cursor:help}
.nm-syntot{color:#7ff3ff;font-weight:800}
.nm-block{color:#ffd0d7;background:rgba(255,59,92,.16);border:1px solid rgba(255,59,92,.55);padding:6px 10px;font-weight:800;font-size:13px}
.nm-tfil{display:flex;gap:6px;flex-wrap:wrap;align-items:center}
.nm-search,.nm-sel{min-height:40px;background:rgba(10,24,48,.9);color:#e8f4ff;border:1px solid rgba(45,226,255,.4);padding:0 10px;font:inherit;font-size:14px;border-radius:2px}
.nm-search{flex:1 1 160px;min-width:120px}
.nm-sel{flex:0 1 auto;max-width:44vw}
.nm-crow{margin:0;flex:none;min-height:40px;flex-wrap:nowrap;overflow-x:auto;-webkit-overflow-scrolling:touch;padding-bottom:2px}
.nm-crow .nm-tab{flex:none}
.nm-ctab{border-color:var(--cc)}.nm-ctab.on{background:linear-gradient(180deg,var(--cc),rgba(10,24,48,.7));color:#04121f}
.nm-ctab.req{box-shadow:0 0 10px var(--cc)}
.nm-vgrid{display:block;position:relative;min-height:140px}
.nm-vin{position:relative;width:100%}
.nm-vgrid .nm-hero{box-sizing:border-box;justify-content:flex-start;gap:3px;overflow:hidden;border-left:3px solid var(--cc,#2de2ff)}
.nm-vgrid .nm-hero .nm-portrait{width:auto;height:auto;flex:1 1 auto;min-height:0;aspect-ratio:1;max-width:100%}
.nm-vgrid .nm-hero .nm-name{white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:100%}
.nm-hcls{display:flex;align-items:center;gap:4px;font-size:10px !important;white-space:nowrap;overflow:hidden;max-width:100%}
.nm-cdot{width:8px;height:8px;border-radius:50%;background:var(--cc,#2de2ff);flex:none}
.nm-hero.req{border-color:var(--c-gold,#ffb636);box-shadow:inset 0 0 22px -6px var(--c-gold,#ffb636)}
.nm-hero.reqc{box-shadow:inset 0 0 22px -8px var(--cc,#2de2ff)}
.nm-reqtag{position:absolute;left:0;top:0;z-index:2;background:var(--c-gold,#ffb636);color:#2a1600;font-size:9px;font-weight:900;padding:1px 6px;letter-spacing:1px}
.nm-reqtag.c{background:var(--cc,#2de2ff);color:#04121f}
.nm-synb{position:absolute;left:4px;bottom:4px;z-index:2;background:rgba(181,108,255,.9);color:#fff;font-size:9px;font-weight:900;padding:1px 5px;border-radius:2px}
.nm-slot.req{border-color:var(--c-gold,#ffb636)}
.nm-perf{display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:8px;width:100%}
.nm-grade{display:flex;align-items:center;gap:12px;background:rgba(10,24,48,.85);border:1px solid var(--gc);padding:8px 12px;text-align:left;animation:nmUp .4s both}
.nm-grade>b{font-size:54px;line-height:1;font-weight:900;font-style:italic;color:var(--gc);text-shadow:0 0 18px var(--gc);animation:nmStar .6s cubic-bezier(.2,1.8,.4,1) both;animation-delay:inherit}
.nm-grade small,.nm-rxbox small{display:block;color:var(--c-dim,#8fa6c4);font-size:11px;letter-spacing:1px;text-transform:uppercase}
.nm-grade span{font-weight:800;font-size:13px}
.nm-rxbox{display:flex;flex-direction:column;align-items:flex-start;gap:4px;background:rgba(10,24,48,.85);border:1px solid rgba(45,226,255,.2);padding:8px 12px;text-align:left;animation:nmUp .4s both;animation-delay:.7s}
.nm-rxbox>b{font-size:24px;color:#ffd166}
.nm-mlist,.nm-alist,.nm-notes{display:flex;flex-direction:column;gap:6px;width:100%}
.nm-mrow{display:flex;align-items:center;gap:10px;padding:6px 10px;background:rgba(10,24,48,.85);border:1px solid rgba(45,226,255,.2);text-align:left;animation:nmUp .4s both}
.nm-mrow .nm-portrait{width:44px;height:44px;flex:none}
.nm-mrow.up{border-color:var(--c-gold,#ffb636);box-shadow:inset 0 0 18px -6px var(--c-gold,#ffb636)}
.nm-mrow .nm-bar{margin-top:4px}
.nm-mgain{color:#b56cff;font-size:16px;min-width:54px;text-align:right}
.nm-upb{margin-left:8px;font-size:10px;font-weight:900;color:#2a1600;background:var(--c-gold,#ffb636);padding:1px 6px;letter-spacing:1px;animation:nmGlow .8s infinite alternate}
.nm-ach{display:flex;align-items:center;gap:10px;padding:8px 12px;text-align:left;background:linear-gradient(90deg,rgba(80,50,10,.7),rgba(10,24,48,.85));border:1px solid rgba(255,182,54,.6);animation:nmFly .55s cubic-bezier(.2,1.4,.4,1) both}
.nm-ach small{display:block;color:var(--c-dim,#9fb4d0);font-size:12px}
.nm-trophy{font-size:28px;filter:drop-shadow(0 0 8px #ffb636)}
@media (max-height:520px){.nm-team .nm-slot{min-height:58px;padding:4px 8px}.nm-team .nm-slot .nm-portrait{width:46px;height:46px}
  .nm-team .nm-head h2{font-size:18px}.nm-team{gap:6px}.nm-search,.nm-sel{min-height:36px}}
.nm-note{padding:6px 10px;background:rgba(45,226,255,.08);border-left:3px solid var(--c-cyan,#2de2ff);text-align:left;font-size:13px}

/* ---- gfx v3 (gfx-gallery): premium cards / shop tiles / dramatic results */
.nm-head h2{background:linear-gradient(180deg,#fff 30%,#a5f3fc 70%,var(--c-cyan,#2de2ff));-webkit-background-clip:text;background-clip:text;filter:drop-shadow(0 0 12px rgba(45,226,255,.35))}
.nm-tab{background:linear-gradient(180deg,rgba(20,40,74,.85),rgba(8,18,38,.85));transition:color .15s,background .15s}
.nm-tab.on{background:linear-gradient(180deg,rgba(127,243,255,.55),rgba(45,226,255,.22) 55%,rgba(45,226,255,.08));text-shadow:0 0 10px rgba(45,226,255,.8)}
.nm-section{font-size:13px;letter-spacing:2.5px;color:#ffd166;text-shadow:0 0 12px rgba(255,182,54,.45)}
.nm-section:before{content:'';width:8px;height:8px;flex:none;background:linear-gradient(135deg,#fff1b8,#ffb636);transform:rotate(45deg);box-shadow:0 0 8px #ffb636}
/* cards: rarity-tinted body, inset frame, icon pedestal, sheen on epic+ */
.nm-card{--rc2:var(--rc,#2de2ff);overflow:hidden;border:0;
  background:radial-gradient(ellipse 80% 55% at 50% 0,color-mix(in srgb,var(--rc2) 24%,transparent),transparent 72%),linear-gradient(170deg,rgba(22,42,78,.95),rgba(7,13,30,.97) 70%);
  box-shadow:inset 0 0 0 1px color-mix(in srgb,var(--rc2) 42%,transparent),inset 0 1px 0 1px color-mix(in srgb,var(--rc2) 25%,rgba(255,255,255,.12)),inset 0 -22px 30px -24px var(--rc2)}
.nm-card:hover{box-shadow:inset 0 0 0 1px color-mix(in srgb,var(--rc2) 85%,#fff),inset 0 0 26px -10px var(--rc2)}
.nm-card:before{content:'';position:absolute;right:0;top:0;width:18px;height:18px;background:linear-gradient(225deg,var(--rc2) 0 50%,transparent 50%);opacity:.85;pointer-events:none}
.nm-card>.nm-icon,.nm-card>.nm-art,.nm-card .nm-otop>.nm-icon{position:relative;border-radius:50%;
  background:radial-gradient(circle at 50% 60%,color-mix(in srgb,var(--rc2) 40%,transparent),transparent 68%);filter:drop-shadow(0 4px 6px rgba(0,0,0,.55))}
.nm-card .nm-name{text-shadow:0 1px 2px #000}
.nm-r4.nm-card:after,.nm-r5.nm-card:after,.nm-r6.nm-card:after,.nm-offer.hot:after{content:'';position:absolute;top:-30%;bottom:-30%;left:0;width:40%;pointer-events:none;
  background:linear-gradient(100deg,transparent,rgba(255,255,255,.07) 30%,rgba(255,255,255,.32) 50%,rgba(255,255,255,.07) 70%,transparent);mix-blend-mode:screen;
  transform:translateX(-150%) skewX(-18deg);animation:nmSheen 4.2s cubic-bezier(.45,.05,.3,1) infinite}
.nm-card:nth-child(3n+2):after{animation-delay:-1.4s}.nm-card:nth-child(3n):after{animation-delay:-2.8s}
@keyframes nmSheen{0%,50%{transform:translateX(-150%) skewX(-18deg)}100%{transform:translateX(360%) skewX(-18deg)}}
.nm-card.nm-gear{border:0;box-shadow:inset 0 0 0 1px var(--rc),inset 0 0 26px -8px var(--rc)}
.nm-count{background:rgba(0,0,0,.55);padding:0 6px;border-radius:2px;font-size:13px;box-shadow:inset 0 0 0 1px color-mix(in srgb,var(--rc2) 60%,transparent)}
.nm-lvl{box-shadow:0 0 8px var(--rc,#3fa9ff);z-index:1}
/* shop tiles */
.nm-offer{padding:12px;gap:8px;
  background:radial-gradient(ellipse 70% 80% at 0 0,color-mix(in srgb,var(--rc2) 26%,transparent),transparent 70%),linear-gradient(165deg,rgba(24,44,84,.96),rgba(7,13,30,.98) 75%)}
.nm-offer .nm-otop{padding-bottom:8px;box-shadow:0 1px 0 color-mix(in srgb,var(--rc2) 30%,transparent)}
.nm-offer .nm-icon{width:62px;height:62px}
.nm-offer .nm-name{font-size:14px;letter-spacing:.3px}
.nm-offer .nm-buy{padding-top:8px;margin-left:-12px;margin-right:-12px;margin-bottom:-12px;padding:8px 12px 10px;background:linear-gradient(180deg,rgba(0,0,0,.15),rgba(0,0,0,.42));box-shadow:inset 0 1px 0 color-mix(in srgb,var(--rc2) 30%,transparent)}
.nm-offer .nm-buy .nm-cost{font-size:15px;color:#fff;text-shadow:0 0 8px rgba(127,243,255,.45)}
.nm-offer .nm-buy .nm-cost.bad{color:#ff6b80;text-shadow:none}
.nm-offer.hot{--rc2:var(--c-gold,#ffb636);border:0;box-shadow:inset 0 0 0 1px var(--c-gold,#ffb636),inset 0 0 30px -10px var(--c-gold,#ffb636)}
.nm-tag{z-index:2;padding:3px 14px 3px 10px;background:linear-gradient(180deg,#fff1b8,#ffb636 60%,#d97706);clip-path:polygon(0 0,100% 0,calc(100% - 8px) 100%,0 100%);box-shadow:none;text-shadow:0 1px 0 rgba(255,255,255,.4)}
.nm-btn{text-shadow:0 1px 0 rgba(255,255,255,.35);box-shadow:inset 0 -3px 0 rgba(0,0,0,.18),inset 0 2px 0 rgba(255,255,255,.35)}
.nm-btn.ghost{text-shadow:none;box-shadow:none}
/* team picker */
.nm-slot{transition:background .2s}
.nm-slot.full{border:0;background:radial-gradient(ellipse 70% 100% at 0 50%,color-mix(in srgb,var(--cc,#2de2ff) 32%,transparent),transparent 70%),linear-gradient(160deg,rgba(26,56,100,.95),rgba(7,13,30,.97));
  box-shadow:inset 0 0 0 1px color-mix(in srgb,var(--cc,#2de2ff) 80%,#fff),inset 0 0 26px -8px var(--cc,#2de2ff)}
.nm-slot.full .nm-portrait{box-shadow:0 0 0 2px color-mix(in srgb,var(--cc,#2de2ff) 80%,#fff),0 0 16px -2px var(--cc,#2de2ff)}
.nm-slot.full:first-child{box-shadow:inset 0 0 0 1px var(--c-gold,#ffb636),inset 0 0 30px -8px var(--c-gold,#ffb636)}
.nm-slot .nm-n{background:rgba(0,0,0,.45);padding:0 6px;letter-spacing:1px}
.nm-vgrid .nm-hero{border-left:0;box-shadow:inset 3px 0 0 var(--cc,#2de2ff),inset 0 0 0 1px color-mix(in srgb,var(--rc2) 40%,transparent),inset 0 -22px 30px -24px var(--rc2)}
.nm-hero .nm-portrait{border-radius:4px;box-shadow:inset 0 0 0 1px rgba(255,255,255,.08)}
.nm-hero.sel{box-shadow:inset 0 0 0 2px var(--c-gold,#ffb636),inset 0 0 24px -6px var(--c-gold,#ffb636)}
.nm-hero.sel .nm-portrait{filter:brightness(1.12)}
.nm-hero .nm-ord{z-index:2;box-shadow:0 0 0 2px #05080f,0 0 10px var(--c-gold,#ffb636)}
.nm-pow .big{font-size:24px;text-shadow:0 0 12px rgba(127,243,255,.55)}
/* results: dramatic title, rays, sparks, star plates */
.nm-res{overflow-x:hidden}
.nm-rhero{position:relative;width:100%;display:flex;align-items:center;justify-content:center;padding:26px 0 14px;isolation:isolate}
.nm-rrays{position:absolute;left:50%;top:50%;width:min(680px,130vw);aspect-ratio:1;margin-left:calc(min(680px,130vw) / -2);transform:translateY(-50%);z-index:-2;pointer-events:none;
  -webkit-mask:radial-gradient(circle,#000 8%,rgba(0,0,0,.5) 34%,transparent 62%);mask:radial-gradient(circle,#000 8%,rgba(0,0,0,.5) 34%,transparent 62%);animation:nmRaysIn .9s ease-out both}
.nm-rrays:before{content:'';position:absolute;inset:0;border-radius:50%;background:repeating-conic-gradient(from 0deg,rgba(255,214,120,.0) 0 7deg,rgba(255,214,120,.38) 9deg 13deg,rgba(255,214,120,0) 15deg 24deg);animation:nmSpin 28s linear infinite}
.nm-rrays:after{content:'';position:absolute;inset:22%;border-radius:50%;background:radial-gradient(circle,rgba(255,236,170,.55),rgba(255,182,54,.18) 45%,transparent 70%);animation:nmPulse 2.4s ease-in-out infinite alternate}
@keyframes nmRaysIn{from{opacity:0;transform:translateY(-50%) scale(.3)}to{opacity:1;transform:translateY(-50%) scale(1)}}
@keyframes nmPulse{from{opacity:.65;transform:scale(.92)}to{opacity:1;transform:scale(1.06)}}
.nm-rstreak{position:absolute;left:0;right:0;top:50%;height:3px;margin-top:6px;z-index:-1;pointer-events:none;
  background:linear-gradient(90deg,transparent,rgba(255,214,120,.9) 30%,#fff 50%,rgba(255,214,120,.9) 70%,transparent);box-shadow:0 0 18px rgba(255,182,54,.9),0 0 40px rgba(255,182,54,.5);
  transform:scaleX(0);animation:nmStreak .7s .25s cubic-bezier(.2,1,.3,1) both}
@keyframes nmStreak{0%{transform:scaleX(0);opacity:1}70%{opacity:1}100%{transform:scaleX(1);opacity:.55}}
.nm-rhero:after{content:attr(data-txt);position:absolute;left:0;right:0;top:50%;transform:translateY(-50%);z-index:-1;pointer-events:none;
  font-size:clamp(44px,12vw,96px);font-weight:900;font-style:italic;letter-spacing:8px;line-height:1;color:rgba(255,200,90,.35);filter:blur(10px);animation:nmEcho 1.1s .5s ease-out both}
@keyframes nmEcho{0%{opacity:0;transform:translateY(-50%) scale(1)}35%{opacity:1}100%{opacity:.5;transform:translateY(-50%) scale(1.35)}}
.nm-rhero .nm-banner{position:relative;letter-spacing:10px;padding:0 .12em;
  background:linear-gradient(180deg,#fffbe8 0,#ffe08a 34%,#ffb636 52%,#c56d00 70%,#ffd36b 100%);-webkit-background-clip:text;background-clip:text;color:transparent;
  -webkit-text-stroke:1px rgba(255,248,220,.35);filter:drop-shadow(0 3px 0 #5a2c00) drop-shadow(0 0 22px rgba(255,182,54,.65))}
.nm-rsparks{position:absolute;inset:0;z-index:-1;pointer-events:none;overflow:visible}
.nm-rsparks i{position:absolute;left:var(--x);top:55%;width:5px;height:5px;border-radius:50%;background:#fff3c4;box-shadow:0 0 8px #ffb636,0 0 14px #ffb636;opacity:0;
  transform:scale(var(--s));animation:nmSpark 1.6s var(--d) ease-out both}
@keyframes nmSpark{0%{opacity:0;transform:translate(0,0) scale(var(--s))}15%{opacity:1}100%{opacity:0;transform:translate(var(--r),-90px) scale(0)}}
.nm-rhero.lose .nm-rrays:before{background:repeating-conic-gradient(from 0deg,rgba(255,60,90,0) 0 8deg,rgba(150,20,40,.32) 10deg 14deg,rgba(255,60,90,0) 16deg 26deg);animation-duration:60s}
.nm-rhero.lose .nm-rrays:after{background:radial-gradient(circle,rgba(255,70,100,.35),rgba(120,0,24,.18) 45%,transparent 70%);animation:none}
.nm-rhero.lose .nm-rstreak{background:linear-gradient(90deg,transparent,rgba(255,59,92,.8) 30%,#ffd6dc 50%,rgba(255,59,92,.8) 70%,transparent);box-shadow:0 0 18px rgba(255,59,92,.8)}
.nm-rhero.lose:after{color:rgba(255,59,92,.3)}
.nm-rhero.lose .nm-banner{background:linear-gradient(180deg,#ffe4e8 0,#ff8da0 34%,#ff3b5c 54%,#6d0014 74%,#ff6b80 100%);-webkit-background-clip:text;background-clip:text;color:transparent;
  -webkit-text-stroke:1px rgba(255,220,226,.25);filter:drop-shadow(0 3px 0 #3a0008) drop-shadow(0 0 20px rgba(255,59,92,.55));animation:nmBanLose .9s cubic-bezier(.2,1.2,.4,1) both}
@keyframes nmBanLose{0%{transform:translateY(-60px) scale(1.4);opacity:0}55%{transform:translateY(4px) scale(1);opacity:1}62%{transform:translate(-6px,0)}70%{transform:translate(5px,0)}78%{transform:translate(-3px,0)}100%{transform:none}}
.nm-rhero.lose .nm-rsparks i{top:-10%;width:3px;height:3px;background:#ff8da0;box-shadow:0 0 6px #ff3b5c;animation:nmEmber 3.2s var(--d) linear infinite}
@keyframes nmEmber{0%{opacity:0;transform:translate(0,0)}20%{opacity:.8}100%{opacity:0;transform:translate(calc(var(--r) / 3),150px)}}
.nm-rsub{color:#e2ecff;text-shadow:0 0 10px rgba(45,226,255,.45);animation:nmUp .5s .45s both}
.nm-rstars{gap:clamp(10px,3vw,22px);margin:2px 0 6px;align-items:flex-end}
.nm-rstars span{position:relative;opacity:.35;filter:grayscale(1) brightness(.55)}
.nm-rstars span:before{content:'';position:absolute;inset:-14%;border-radius:50%;z-index:-1;background:radial-gradient(circle,rgba(255,255,255,.08),rgba(255,255,255,.02) 60%,transparent 70%);box-shadow:inset 0 0 0 1px rgba(255,255,255,.12)}
.nm-rstars span:nth-child(2){transform:none;translate:0 -14px;width:clamp(58px,15vw,88px);height:clamp(58px,15vw,88px)}
.nm-rstars span.on{opacity:1;filter:drop-shadow(0 0 10px #ffb636) drop-shadow(0 0 22px rgba(255,182,54,.6));animation:nmStar2 .6s cubic-bezier(.2,1.8,.4,1) both}
.nm-rstars span.on:before{background:radial-gradient(circle,rgba(255,226,138,.55),rgba(255,182,54,.15) 55%,transparent 70%);box-shadow:inset 0 0 0 2px rgba(255,214,120,.7)}
.nm-rstars span.on:after{content:'';position:absolute;inset:-10%;border-radius:50%;border:3px solid #ffe28a;pointer-events:none;animation:nmBurst .7s ease-out both}
@keyframes nmStar2{0%{transform:scale(3.2) rotate(-120deg);opacity:0}60%{transform:scale(.9) rotate(8deg);opacity:1}100%{transform:none;opacity:1}}
@keyframes nmBurst{0%{transform:scale(.4);opacity:1}100%{transform:scale(2.1);opacity:0;border-width:1px}}
.nm-rstat div{position:relative;background:linear-gradient(180deg,rgba(24,46,86,.9),rgba(7,13,30,.92));border:0;box-shadow:inset 0 0 0 1px rgba(45,226,255,.22),inset 0 2px 0 rgba(127,243,255,.35);
  clip-path:polygon(0 0,calc(100% - 8px) 0,100% 8px,100% 100%,8px 100%,0 calc(100% - 8px))}
.nm-rstat b{text-shadow:0 0 10px rgba(127,243,255,.5)}
.nm-rw{border:0;box-shadow:inset 0 0 0 1px var(--rc,rgba(255,182,54,.6)),inset 0 0 22px -8px var(--rc,#ffb636);overflow:hidden;
  background:radial-gradient(ellipse 90% 60% at 50% 0,color-mix(in srgb,var(--rc,#ffb636) 35%,transparent),transparent 70%),linear-gradient(170deg,rgba(30,50,90,.95),rgba(7,13,30,.97));
  clip-path:polygon(0 0,calc(100% - 8px) 0,100% 8px,100% 100%,8px 100%,0 calc(100% - 8px))}
.nm-rw b{text-shadow:0 1px 2px #000}
.nm-grade{border:0;box-shadow:inset 0 0 0 1px var(--gc),inset 0 0 26px -10px var(--gc);background:linear-gradient(100deg,color-mix(in srgb,var(--gc) 20%,rgba(10,24,48,.9)),rgba(10,24,48,.88) 55%)}
@media (prefers-reduced-motion:reduce){.nm-rrays:before,.nm-rrays:after,.nm-card:after,.nm-rhero.lose .nm-rsparks i{animation:none}}
/* ---- gfx v3b (gfx-gallery, Dec 29): same look as theme.js (.nl-btn / .nl-tab / .nl-input / .nl-panel) so every screen matches */
.nm-screen,.nm-team,.nm-res,.nm-dlg{font-family:var(--nl-body,inherit)}
.nm-head h2,.nm-dlg h3,.nm-section,.nm-banner,.nm-rhero:after,.nm-rsub,.nm-card .nm-name,.nm-row .nm-name,.nm-pow,.nm-rstat b,.nm-grade>b,.nm-tag,.nm-reqtag,.nm-chestname{font-family:var(--nl-font,inherit)}
.nm-head h2{font-weight:800;letter-spacing:.09em}
/* buttons = .nl-btn (default .nm-btn = primary cyan) */
.nm-btn{--bc:67,232,255;position:relative;isolation:isolate;min-height:44px;min-width:44px;padding:8px 18px;gap:7px;
  font:700 15px/1 var(--nl-font,inherit);letter-spacing:.08em;color:#03131c;text-shadow:0 1px 0 rgba(255,255,255,.35);
  background:linear-gradient(180deg,rgba(255,255,255,.42),rgba(255,255,255,0) 48%),linear-gradient(180deg,#5cf0ff,#16b4e6 55%,#0a86bd);
  clip-path:polygon(10px 0,100% 0,100% calc(100% - 10px),calc(100% - 10px) 100%,0 100%,0 10px);
  box-shadow:inset 0 0 0 1px rgba(255,255,255,.45),inset 0 1px 0 rgba(255,255,255,.8),inset 0 -3px 0 rgba(0,60,100,.35);outline:0;
  transition:transform .14s var(--nl-ease,ease),filter .18s;touch-action:manipulation;user-select:none}
.nm-btn:before{content:'';position:absolute;right:0;bottom:0;width:14px;height:14px;z-index:-1;pointer-events:none;background:linear-gradient(135deg,transparent 50%,rgba(255,255,255,.55) 50%);opacity:.75}
.nm-btn:hover{filter:brightness(1.12) saturate(1.1)}
.nm-btn:active{transform:translateY(1px) scale(.965);filter:brightness(.92)}
.nm-btn:focus-visible{box-shadow:inset 0 0 0 2px #fff,inset 0 0 0 4px rgba(var(--bc),.6)}
.nm-btn.gold{--bc:255,201,74;color:#221300;text-shadow:0 1px 0 rgba(255,255,255,.4);
  background:linear-gradient(180deg,rgba(255,255,255,.45),rgba(255,255,255,0) 48%),linear-gradient(180deg,#ffeaa0,#ffc94a 52%,#d9890c);
  box-shadow:inset 0 0 0 1px rgba(255,255,255,.5),inset 0 1px 0 rgba(255,255,255,.85),inset 0 -3px 0 rgba(110,60,0,.35)}
.nm-btn.danger{--bc:255,90,105;color:#fff;text-shadow:0 1px 2px rgba(80,0,10,.6);
  background:linear-gradient(180deg,rgba(255,255,255,.3),rgba(255,255,255,0) 48%),linear-gradient(180deg,#ff7884,#e0283e 55%,#a5162a);
  box-shadow:inset 0 0 0 1px rgba(255,255,255,.35),inset 0 1px 0 rgba(255,255,255,.6),inset 0 -3px 0 rgba(80,0,10,.35)}
.nm-btn.ghost{--bc:138,170,205;outline:0;color:#d6e6f8;text-shadow:none;background:linear-gradient(180deg,rgba(255,255,255,.07),rgba(255,255,255,0)),rgba(10,20,40,.55);
  box-shadow:inset 0 0 0 1px rgba(150,180,215,.45)}
.nm-btn.ghost:before{background:linear-gradient(135deg,transparent 50%,rgba(150,180,215,.7) 50%);opacity:.45}
.nm-btn.ghost:hover{color:#fff;box-shadow:inset 0 0 0 1px rgba(56,225,255,.7),inset 0 0 14px rgba(56,225,255,.14)}
.nm-btn.small{min-height:36px;padding:5px 12px;font-size:13px;gap:5px;clip-path:polygon(7px 0,100% 0,100% calc(100% - 7px),calc(100% - 7px) 100%,0 100%,0 7px)}
.nm-btn.small:before{width:10px;height:10px}
.nm-btn[disabled]{filter:grayscale(.85) brightness(.6);cursor:not-allowed}
/* tabs = .nl-tab (class tabs keep their class colour) */
.nm-tab{position:relative;min-height:42px;padding:8px 18px;border:0;color:var(--nl-dim,#8fa5c4);
  font:700 14px/1 var(--nl-font,inherit);letter-spacing:.1em;text-shadow:none;
  background:linear-gradient(180deg,rgba(255,255,255,.06),rgba(255,255,255,0) 60%),rgba(14,26,52,.78);box-shadow:inset 0 0 0 1px rgba(80,200,255,.16);
  clip-path:polygon(8px 0,100% 0,calc(100% - 8px) 100%,0 100%);transition:color .18s,background .2s,box-shadow .2s;-webkit-tap-highlight-color:transparent}
.nm-tab:after{content:'';position:absolute;left:14%;right:14%;bottom:0;height:2px;background:var(--nl-cyan,#38e1ff);box-shadow:0 0 8px var(--nl-cyan,#38e1ff);transform:scaleX(0);transition:transform .25s var(--nl-ease,ease)}
.nm-tab:not(.on):hover{color:var(--nl-text,#eaf4ff);background:linear-gradient(180deg,rgba(255,255,255,.08),rgba(255,255,255,0) 60%),rgba(22,42,80,.85);box-shadow:inset 0 0 0 1px rgba(80,200,255,.4)}
.nm-tab.on{color:#03131c;text-shadow:0 1px 0 rgba(255,255,255,.35);
  background:linear-gradient(180deg,rgba(255,255,255,.4),rgba(255,255,255,0) 50%),linear-gradient(180deg,#5cf0ff,#0b9fd6);
  box-shadow:inset 0 1px 0 rgba(255,255,255,.7),inset 0 -2px 0 rgba(0,60,100,.35)}
.nm-tab.on:after{background:#fff;transform:scaleX(1)}
.nm-tab .nm-dot{min-width:18px;height:18px;line-height:18px;font:800 11px/18px var(--nl-font,inherit);text-shadow:none;
  background:radial-gradient(circle at 35% 30%,#ffb3ba,var(--nl-red,#ff4d5e) 55%,#c01428);box-shadow:0 0 8px rgba(255,77,94,.6)}
.nm-filters .nm-tab{min-height:40px;padding:6px 13px;font-size:12.5px}
.nm-ctab{color:#cbd9ea;background:linear-gradient(180deg,color-mix(in srgb,var(--cc) 14%,rgba(255,255,255,.05)),rgba(9,16,33,.9) 70%);
  box-shadow:inset 0 0 0 1px color-mix(in srgb,var(--cc) 40%,transparent),inset 0 -2px 0 color-mix(in srgb,var(--cc) 75%,transparent)}
.nm-ctab:after{display:none}
.nm-ctab.on{color:#060912;background:linear-gradient(180deg,rgba(255,255,255,.42),rgba(255,255,255,0) 50%),linear-gradient(180deg,color-mix(in srgb,#fff 22%,var(--cc)),var(--cc) 55%,color-mix(in srgb,#000 28%,var(--cc)));
  box-shadow:inset 0 1px 0 rgba(255,255,255,.7),inset 0 -2px 0 rgba(0,0,0,.25)}
.nm-ctab.req:not(.on){box-shadow:inset 0 0 0 1px var(--cc),inset 0 0 14px color-mix(in srgb,var(--cc) 45%,transparent)}
/* inputs = .nl-input */
.nm-search,.nm-sel{min-height:42px;border:0;border-radius:0;color:var(--nl-text,#eaf4ff);font:600 14px var(--nl-body,inherit);
  background:linear-gradient(180deg,rgba(0,0,0,.55),rgba(6,14,30,.5));box-shadow:inset 0 0 0 1px rgba(80,200,255,.38),inset 0 2px 4px rgba(0,0,0,.45);transition:box-shadow .18s}
.nm-search:focus,.nm-sel:focus{outline:0;box-shadow:inset 0 0 0 1px var(--nl-cyan,#38e1ff),inset 0 2px 4px rgba(0,0,0,.45),0 0 12px rgba(56,225,255,.3)}
.nm-search::placeholder{color:#5f7392}
.nm-sel option{background:#0a1020;color:#eaf4ff}
/* dialogs = glass .nl-panel */
.nm-dlg{border:0;background:var(--nl-glass,linear-gradient(170deg,rgba(18,36,70,.98),rgba(6,12,28,.98)));
  box-shadow:inset 0 0 0 1px rgba(80,200,255,.5),inset 0 1px 0 rgba(150,238,255,.5),0 0 40px rgba(45,226,255,.18)}
.nm-dlg h3{font-weight:800;letter-spacing:.09em;color:#f6fcff;text-shadow:0 0 16px rgba(56,225,255,.45)}
.nm-x{font-size:20px;color:var(--nl-dim,#8fa5c4)}
.nm-x:hover{color:#fff}
.nm-chip{font-family:var(--nl-font,inherit);letter-spacing:.03em;border-radius:12px;background:linear-gradient(180deg,rgba(255,255,255,.07),rgba(0,0,0,0)),rgba(0,0,0,.45);box-shadow:inset 0 0 0 1px rgba(255,255,255,.08)}
.nm-bar{background:linear-gradient(180deg,rgba(0,0,0,.7),rgba(10,20,40,.6));border:0;box-shadow:inset 0 0 0 1px rgba(80,200,255,.3),inset 0 2px 3px rgba(0,0,0,.5)}
.nm-bar>i{background:linear-gradient(90deg,#0b9fd6,#43e8ff);box-shadow:0 0 10px rgba(56,225,255,.6)}
.nm-bar.done>i{background:linear-gradient(90deg,#e59a12,#ffe08a);box-shadow:0 0 10px rgba(255,201,74,.55)}
/* team picker: the whole sheet scrolls when the window is short, the hero grid always keeps ≥ 2 rows, actions stay reachable */
.nm-team{overflow-y:auto;overflow-x:hidden;-webkit-overflow-scrolling:touch;overscroll-behavior:contain;scrollbar-width:thin;scrollbar-color:rgba(56,225,255,.4) transparent}
.nm-team>*{flex-shrink:0}
.nm-team>.nm-vgrid{flex:1 1 auto;min-height:min(300px,62vh);scrollbar-width:thin;scrollbar-color:rgba(56,225,255,.4) transparent}
.nm-team>.nm-actions{position:sticky;bottom:0;z-index:3;padding-top:8px;margin-top:auto !important;
  background:linear-gradient(180deg,rgba(4,10,24,0),rgba(4,10,24,.92) 40%)}
.nm-team .nm-head h2{font-size:clamp(20px,3.6vw,28px)}
.nm-slot{border:0;box-shadow:inset 0 0 0 1px rgba(80,200,255,.35);background:repeating-linear-gradient(135deg,rgba(56,225,255,.05) 0 6px,transparent 6px 14px),rgba(10,20,40,.72)}
.nm-slot .nm-n{font-family:var(--nl-font,inherit)}
@media (max-height:620px) and (orientation:landscape){
  .nm-team{gap:6px}
  .nm-team .nm-slot{min-height:60px;padding:4px 8px}
  .nm-team .nm-slot .nm-portrait{width:50px;height:50px}
  .nm-team .nm-head h2{font-size:20px}
  .nm-team .nm-pow .big{font-size:19px}
  .nm-team>.nm-vgrid{min-height:calc(100vh - 150px)}
}
@media (pointer:coarse){
  .nm-btn.small,.nm-filters .nm-tab,.nm-tab,.nm-search,.nm-sel{min-height:44px}
}
.nm-rsub{letter-spacing:.18em}
.nm-rstat small,.nm-grade small,.nm-rxbox small{font-family:var(--nl-font,inherit);letter-spacing:.14em}
/* results: action buttons stay reachable (sticky) and on one row on phones; smaller ray burst on short screens */
.nm-res>.nm-actions{flex-wrap:nowrap;position:sticky;bottom:0;z-index:3;padding:10px 0 calc(4px + env(safe-area-inset-bottom,0px));background:linear-gradient(180deg,rgba(2,6,16,0),rgba(2,6,16,.9) 35%)}
.nm-res>.nm-actions .nm-btn{flex:1 1 0;min-width:0;max-width:220px;padding:8px 10px;white-space:nowrap}
@media (max-height:620px){.nm-rrays{width:min(460px,130vw);margin-left:calc(min(460px,130vw) / -2)}.nm-rhero{padding:16px 0 8px}}
`;

// ---------------------------------------------------------------- small helpers
const ROST = Object.fromEntries(ROSTER.map(r => [r.id, r]));
const heroDefOf = (id) => { try { return HR.heroDef?.(id) ?? HR.HERO?.[id] ?? null; } catch { return null; } };
const heroName = (id) => heroDefOf(id)?.name || ROST[id]?.name || String(id);
const heroRarity = (id) => {
  const r = heroDefOf(id)?.rarity; if (Number.isFinite(r)) return clamp(Math.round(r), 1, 6);
  const c = ROST[id]?.shardCost || 30; return c >= 85 ? 5 : c >= 60 ? 4 : c >= 45 ? 3 : 2;
};
const classIds = () => (Array.isArray(HR.CLASS_IDS) && HR.CLASS_IDS.length ? HR.CLASS_IDS : Object.keys(HR.CLASSES || {}));
const clsName = (c) => HR.CLASSES?.[c]?.name || HR.CLASS_NAMES?.[c] || String(c || '');
const clsColor = (c) => HR.CLASSES?.[c]?.color || '#2de2ff';
const elName = (e) => HR.ELEMENT_NAMES?.[e] || ElM.ELEMENTS?.[e]?.name || String(e || '');
const roleName = (r) => HR.ROLE_NAMES?.[r] || String(r || '');
const normT = (s) => { try { if (HR.normTR) return HR.normTR(String(s || '')); } catch { /* */ } return String(s || '').toLocaleLowerCase('tr'); };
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
/** grant() that also keeps v2 items unknown to the economy (e.g. cagri_bileti before economy-v2 lists it). */
function grantAll(rw) {
  if (!rw || !P.grant || !rw.items || Array.isArray(rw.items)) return doGrant(rw);
  const known = {}, extra = {};
  for (const id in rw.items) { if (!(rw.items[id] > 0)) continue; (P.ITEMS?.[id] ? known : extra)[id] = Math.floor(rw.items[id]); }
  const r = doGrant({ ...rw, items: known }) || {};
  if (Object.keys(extra).length) {
    const S = getS(); S.inventory ||= { items: {}, gear: [] }; S.inventory.items ||= {};
    for (const id in extra) S.inventory.items[id] = (S.inventory.items[id] || 0) + extra[id];
    r.items = { ...(r.items || {}), ...extra };
    emit('inventory'); saveSoon();
  }
  return r;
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
  if (!s) { d.textContent = heroName(id).slice(0, 2).toUpperCase(); d.style.background = FACTIONS[heroDefOf(id)?.faction || ROST[id]?.faction]?.color || '#0b1830'; }
  return d;
}
const itemDefs = () => P.ITEMS || {};
// v2 items that may not (yet) exist in economy ITEMS: shown with these local definitions.
const EXTRA_ITEMS = {
  cagri_bileti: { id: 'cagri_bileti', name: 'Çağrı Bileti', icon: '🎟️', rarity: 4, kind: 'ticket', go: 'summon', goText: 'Çağrı Kapısı',
    desc: 'Çağrı Kapısı\'nda 1 çağrı yapmanı sağlar. Kristal harcamadan yeni kahraman parçaları kazan.' },
  etkinlik_jetonu: { id: 'etkinlik_jetonu', name: 'Etkinlik Jetonu', icon: '🏅', rarity: 3, kind: 'token', go: 'events', goText: 'Etkinlikler',
    desc: 'Haftalık etkinlik görevlerinden kazanılır. Etkinlik mağazasında özel kostüm, parça ve eşyalarla takas edilir.' },
};
/** class chest item id → class id or null. Economy ids: sandik_<cls> (Kozmik: sandik_kozmik_sinif; 'sandik_kozmik' is the v1 Kozmik Sandık). */
function chestClass(id) {
  const e = itemDefs()[id];
  if (e) return e.cls && classIds().includes(e.cls) ? e.cls : null;
  const m = /^sandik_([a-z]+?)(_sinif)?$/.exec(String(id || ''));
  return m && classIds().includes(m[1]) ? m[1] : null;
}
/** inventory/item id of a class's shard chest */
function classChestItem(cls) {
  const v = safe(() => P.classChestId?.(cls), null);
  if (typeof v === 'string' && v) return v;
  const d = itemDefs()['sandik_' + cls];
  return 'sandik_' + cls + (d && !d.cls ? '_sinif' : '');
}
const itemDef = (id) => {
  const d = itemDefs()[id];
  const c = chestClass(id);
  if (c) return { id, name: `${clsName(c)} Sandığı`, icon: '🎁', rarity: 4, kind: 'chest', cls: c, color: clsColor(c),
    desc: `${clsName(c)} sınıfından rastgele 2 kahramanın parçalarını ve altın içerir.`, ...(d || {}) };
  return d || EXTRA_ITEMS[id];
};
const isSpecialItem = (id) => { const d = itemDef(id); return !!(EXTRA_ITEMS[id] || d?.kind === 'ticket' || d?.kind === 'token' || d?.kind === 'currency'); };
const itemGo = (id) => EXTRA_ITEMS[id] ? { go: EXTRA_ITEMS[id].go, goText: EXTRA_ITEMS[id].goText } : null;
const itemName = (id) => itemDef(id)?.name || gearDef(id)?.name || String(id);
function itemArt(id) {
  const gd = !itemDef(id) && gearDef(id);
  let s = gd ? safe(() => Por.gearIcon?.(gd.slot, rarIdx(gd.rarity)), '') : safe(() => Por.itemIcon?.(id), '');
  const cc = chestClass(id);
  if (cc) s = classChestSVG(cc);
  if (!s) s = itemDef(id)?.icon || gearDef(id)?.icon || '◆';
  return art(s, 'nm-icon');
}
/** Procedural class chest icon: chest body tinted with the class colour + the class emblem on the lid. */
function classChestSVG(c) {
  const col = clsColor(c);
  const em = HR.CLASSES?.[c]?.emblem;
  const emb = typeof em === 'string' && /^[MmLlHhVvCcSsQqTtAaZz0-9 .,\-]+$/.test(em)
    ? `<g transform="translate(19 20) scale(1.1)"><path d="${em}" fill="#fff" opacity=".92"/></g>`
    : `<text x="32" y="40" font-size="16" font-weight="900" text-anchor="middle" fill="#fff">${clsName(c).slice(0, 1)}</text>`;
  return `<svg viewBox="0 0 64 64"><defs><linearGradient id="cc_${c}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${col}"/><stop offset="1" stop-color="#0a1830"/></linearGradient></defs>`
    + `<rect x="8" y="28" width="48" height="28" rx="3" fill="url(#cc_${c})" stroke="#fff" stroke-opacity=".6" stroke-width="2"/>`
    + `<path d="M6 30 Q6 12 32 12 Q58 12 58 30 Z" fill="${col}" stroke="#fff" stroke-opacity=".7" stroke-width="2"/>`
    + `<rect x="28" y="26" width="8" height="10" rx="2" fill="#ffe28a"/>${emb}</svg>`;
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
      const ticketCount = Object.keys(items).filter(id => isSpecialItem(id) && items[id] > 0).length;
      tabButtons(F.tabs, [{ id: 'items', label: 'Malzemeler' }, { id: 'gear', label: 'Ekipman' }, { id: 'chests', label: 'Sandıklar', dot: chestCount || 0 },
        { id: 'tickets', label: 'Bilet & Jeton', dot: ticketCount || 0 }, { id: 'titles', label: 'Unvanlar' }], st.tab, (t) => { st.tab = t; render(); });
      F.body.replaceChildren(st.tab === 'gear' ? gearTab(st, render) : st.tab === 'chests' ? chestTab(render) : st.tab === 'tickets' ? ticketsTab(render)
        : st.tab === 'titles' ? titlesTab(render) : itemsTab(render));
    };
    render();
    const unw = watch(['inventory', 'currency', 'heroChanged', 'loaded', 'reset', 'title', 'titles', 'profile', 'achievement'], render);
    invCleanup = () => { unw(); };
  },
  unmount() { invCleanup?.(); invCleanup = null; },
});

function itemsTab(render) {
  const items = getS().inventory?.items || {};
  const ids = Object.keys(items).filter(id => items[id] > 0 && !isChest(id) && !isSpecialItem(id));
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

// ---- tickets & tokens (Çağrı Bileti, Etkinlik Jetonu, other ticket-like items)
function ticketsTab(render) {
  const items = getS().inventory?.items || {};
  const ids = [...new Set([...Object.keys(EXTRA_ITEMS), ...Object.keys(items).filter(id => isSpecialItem(id) && items[id] > 0)])];
  return h('div', null,
    h('div', { class: 'nm-grid wide' }, ids.map(id => {
      const d = itemDef(id) || {}; const n = items[id] || 0;
      return h('div', { class: 'nm-card nm-offer nm-r' + rarIdx(d.rarity || 3) },
        h('div', { class: 'nm-otop' }, itemArt(id), h('div', null, h('div', { class: 'nm-name' }, itemName(id)), h('div', { class: 'nm-small' }, 'Sahip olunan: ' + fmt(n)))),
        h('div', { class: 'nm-small' }, d.desc || ''),
        h('div', { class: 'nm-buy' },
          id === 'cagri_bileti' ? h('button', { class: 'nm-btn ghost small', onclick: () => { sfx('ui_click'); Shell.go?.('shop', { tab: 'cagri' }); } }, 'Bilet Al') : h('span'),
          (itemGo(id) || d).go ? h('button', { class: 'nm-btn' + (n > 0 ? ' gold' : ''), onclick: () => { sfx('ui_click'); Shell.go?.((itemGo(id) || d).go); } }, ((itemGo(id) || d).goText || 'Git') + ' ▶') : h('span')));
    })),
    h('div', { class: 'nm-small', style: 'margin-top:12px;color:var(--c-dim,#8fa6c4);font-size:12px;line-height:1.5' },
      'Çağrı Biletleri Mağaza\'dan kristal ya da altınla alınır, görev ve başarımlardan da düşer. Etkinlik Jetonları yalnızca etkinlik görevlerinden kazanılır.'));
}

// ---- titles (earned from mastery levels & achievements)
function titleName(t) { return typeof t === 'string' ? t : (t?.name || t?.title || t?.id || ''); }
function titleList() {
  let t = safe(() => P.titles?.(), null) ?? safe(() => P.ownedTitles?.(), null) ?? getS().titles ?? getS().profile?.titles ?? [];
  if (t && !Array.isArray(t) && typeof t === 'object') t = Object.entries(t).filter(([, v]) => v).map(([id, v]) => (typeof v === 'object' ? { id, ...v } : { id, name: id }));
  if (!Array.isArray(t)) return [];
  return t.map(x => (typeof x === 'string' ? { id: x, name: x } : { id: x?.id || titleName(x), name: titleName(x), desc: x?.desc || x?.source || '' })).filter(x => x.id);
}
function activeTitle() {
  const a = safe(() => P.activeTitle?.(), null) ?? getS().title ?? getS().profile?.title ?? null;
  return typeof a === 'object' && a ? (a.id || titleName(a)) : a;
}
function setActiveTitle(id) {
  const r = safe(() => P.setTitle?.(id), undefined);
  if (r === false) { toast(errText('Unvan seçilemedi.')); return false; }
  if (r === undefined || activeTitle() !== id) { const S = getS(); S.title = id; if (S.profile && typeof S.profile === 'object') S.profile.title = id; }
  emit('title', { id }); saveSoon(); return true;
}
function titlesTab(render) {
  const list = titleList(); const act = activeTitle();
  if (!list.length) return h('div', { class: 'nm-empty' }, h('div', { style: 'font-size:46px' }, '👑'),
    'Henüz unvanın yok. Kahramanlarının Ustalık seviyesini yükselt ve başarımları tamamla; kazandığın unvanlar burada görünür.',
    h('button', { class: 'nm-btn', onclick: () => Shell.go?.('achievements') }, 'Başarımlar'));
  return h('div', { class: 'nm-list' }, list.map(t => h('div', { class: 'nm-row' + (t.id === act ? ' ready' : '') },
    h('div', { class: 'nm-icon', style: 'width:40px;height:40px;font-size:26px' }, '👑'),
    h('div', { class: 'nm-grow' }, h('div', { class: 'nm-name' }, t.name), t.desc ? h('div', { class: 'nm-small' }, t.desc) : null),
    t.id === act ? h('div', { style: 'display:flex;gap:6px;align-items:center' }, h('span', { class: 'nm-chip', style: 'color:#ffd166' }, 'Kullanılıyor ✔'),
      h('button', { class: 'nm-btn ghost small', onclick: () => { sfx('ui_click'); setActiveTitle(null); render(); } }, 'Kaldır'))
      : h('button', { class: 'nm-btn small', onclick: () => { sfx('ui_buy'); if (setActiveTitle(t.id)) { toast(`Unvan seçildi: ${t.name}`); render(); } } }, 'Kullan'))));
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
      let rw = safe(() => P.openChest?.(id), null);
      if (!rw && chestClass(id)) rw = openClassChestFallback(id);
      if (!rw) break;
      opened++; mergeRw(total, rw);
    }
    if (!opened) { sfx('ui_error'); toast(errText('Sandık açılamadı.')); return; }
    emit('inventory'); saveSoon();
    const d = itemDef(id) || {};
    await chestAnimation(itemName(id) + (opened > 1 ? ` ×${opened}` : ''), d.cls ? clsColor(d.cls) : (RAR_COL()[rarIdx(d.rarity || 3)] || '#2de2ff'));
    await showRewards(total, 'Sandıktan Çıkanlar');
  } finally { chestBusy = false; }
}
/** Economy has no CHESTS entry for a class chest yet: consume one and grant a class roll ourselves. */
function openClassChestFallback(id) {
  const c = chestClass(id); const S = getS();
  if (!c || !((S.inventory?.items?.[id] || 0) > 0)) return null;
  if (P.spend) { if (!safe(() => P.spend({ items: { [id]: 1 } }), false)) return null; }
  else { S.inventory.items[id] -= 1; if (S.inventory.items[id] <= 0) delete S.inventory.items[id]; }
  const r = grantAll(classChestRoll(c));
  emit('chestOpened', { id, rewards: r });
  return r;
}
/**
 * Class chest contents (not granted): uses economy's rollChest('sandik_<cls>') when it knows the chest, otherwise
 * 2 heroes of that class (rarer heroes less likely, locked heroes ×2) with rarity-scaled shard counts + gold.
 */
export function classChestRoll(cls, rng = Math.random) {
  const cid = classChestItem(cls);
  const viaEco = P.ITEMS?.[cid]?.cls === cls && safe(() => P.rollChest?.(cid, rng), null);
  if (viaEco && Object.keys(viaEco).length) return viaEco;
  const pool = (safe(() => HR.heroesByClass?.(cls), []) || []).filter(d => d && d.id);
  const out = { gold: 400 + Math.floor(rng() * 801) };
  if (!pool.length) return out;
  const AMT = [null, [6, 10], [5, 8], [4, 7], [3, 5], [2, 4], [1, 3]];
  const saves = getS().heroes || {};
  const ws = pool.map(d => (7 - clamp(d.rarity || 1, 1, 6)) * (saves[d.id]?.unlocked ? 1 : 2));
  const sum = ws.reduce((a, b) => a + b, 0);
  out.shards = {};
  for (let k = 0; k < 2; k++) {
    let x = rng() * sum, j = 0;
    while (j < pool.length - 1 && (x -= ws[j]) > 0) j++;
    const d = pool[j]; const a = AMT[clamp(d.rarity || 1, 1, 6)];
    out.shards[d.id] = (out.shards[d.id] || 0) + a[0] + Math.floor(rng() * (a[1] - a[0] + 1));
  }
  return out;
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
/** Çağrı Bileti offers (in-game currencies only). limit = per day. */
export const SHOP_TICKETS = [
  { id: 't1', name: 'Çağrı Bileti', n: 1, price: { crystals: 300 } },
  { id: 't10', name: '10 Çağrı Bileti', n: 10, price: { crystals: 2700 }, tag: '%10 İNDİRİM', hot: true },
  { id: 'tg', name: 'Çağrı Bileti (Altın)', n: 1, price: { gold: 75000 }, limit: 3, tag: 'ALTINLA' },
];
/** Crystal price of one class chest (daily limit CLASS_CHEST_LIMIT in total). */
export const CLASS_CHEST_PRICE = 160;
const CLASS_CHEST_LIMIT = 10;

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

// ---- rotating daily deals (deterministic per day; each deal can be bought once per day)
function featuredHero(rng) {
  const list = (Array.isArray(HR.HERO_LIST) ? HR.HERO_LIST : []).filter(d => d?.gen && d.rarity >= 3 && d.rarity <= 5);
  if (list.length) return list[Math.floor(rng() * list.length)].id;
  const r = ROSTER.filter(x => x.shardCost < 85); return r.length ? r[Math.floor(rng() * r.length)].id : null;
}
const DEAL_BUILDERS = [
  (rng) => { const id = featuredHero(rng); if (!id) return null; const n = 12 + Math.floor(rng() * 7);
    return { key: 'hero', name: 'Günün Kahramanı', sub: `${heroName(id)} ×${n} parça`, desc: `${clsName(heroDefOf(id)?.cls)} sınıfı · ${HR.RARITY?.[heroRarity(id)] || ''}`.trim(),
      hero: id, rw: { shards: { [id]: n } }, price: { crystals: 30 * n }, was: { crystals: 45 * n }, r: heroRarity(id) }; },
  (rng) => { const ids = classIds(); if (!ids.length) return null; const c = ids[Math.floor(rng() * ids.length)];
    return { key: 'cls', name: `İndirimli ${clsName(c)} Sandığı`, sub: '%40 indirim', cls: c, desc: itemDef(classChestItem(c))?.desc, price: { crystals: Math.round(CLASS_CHEST_PRICE * 0.6) }, was: { crystals: CLASS_CHEST_PRICE }, r: 4 }; },
  () => ({ key: 'tix', name: 'Bilet Fırsatı', sub: 'Çağrı Bileti ×3', item: 'cagri_bileti', rw: { items: { cagri_bileti: 3 } }, price: { crystals: 750 }, was: { crystals: 900 }, r: 4 }),
  () => ({ key: 'bio', name: 'Biyo-Çip Fırsatı', sub: 'Biyo-Çip ×40', item: 'bio_cip', rw: { items: { bio_cip: 40 } }, price: { gold: 21000 }, was: { gold: 30000 }, r: 2 }),
  () => ({ key: 'core', name: 'Çekirdek Fırsatı', sub: 'Tier Çekirdeği ×2', item: 'tier_cekirdek', rw: { items: { tier_cekirdek: 2 } }, price: { crystals: 99 }, was: { crystals: 134 }, r: 4 }),
  () => ({ key: 'drink', name: 'Enerji Fırsatı', sub: 'Enerji İçeceği ×3', item: 'enerji_icecegi', rw: { items: { enerji_icecegi: 3 } }, price: { crystals: 99 }, was: { crystals: 135 }, r: 2 }),
  () => ({ key: 'gold', name: 'Altın Yağmuru', sub: '60.000 altın', cur: 'gold', rw: { gold: 60000 }, price: { crystals: 160 }, was: { crystals: 225 }, r: 3 }),
  () => ({ key: 'book', name: 'Kitap Fırsatı', sub: 'Beceri Kitabı ×15', item: 'beceri_kitabi', rw: { items: { beceri_kitabi: 15 } }, price: { gold: 21000 }, was: { gold: 30000 }, r: 2 }),
  () => ({ key: 'dust', name: 'Toz Fırsatı', sub: 'Kristal Tozu ×50', item: 'kristal_toz', rw: { items: { kristal_toz: 50 } }, price: { gold: 21000 }, was: { gold: 30000 }, r: 3 }),
];
/** 4 rotating deals for a day key (same list for the whole day, changes at midnight). */
export function dailyDeals(day = dayKey()) {
  const rng = seeded(hashStr('nl-deals|' + day));
  const order = DEAL_BUILDERS.map((b, i) => [rng(), i]).sort((a, b) => a[0] - b[0]).map(x => x[1]);
  const out = [];
  for (const i of order) {
    if (out.length >= 4) break;
    const d = safe(() => DEAL_BUILDERS[i](rng), null);
    if (!d) continue;
    if (d.item && Object.keys(itemDefs()).length && !itemDefs()[d.item] && !EXTRA_ITEMS[d.item]) continue; // economy lacks the item
    out.push({ ...d, id: 'deal_' + d.key });
  }
  return out;
}
const pctOff = (d) => { const a = d.price.crystals || d.price.gold || 0, b = d.was?.crystals || d.was?.gold || 0; return b > a ? Math.round(100 * (1 - a / b)) : 0; };

register('shop', {
  title: 'Mağaza', bg: 'home',
  mount(container, params = {}) {
    injectCSS(CSS);
    const st = { tab: params.tab || 'daily' };
    const timer = h('span', { class: 'nm-timer' });
    const F = screenFrame('Mağaza', h('div', { style: 'display:flex;align-items:center;gap:10px;flex-wrap:wrap' },
      h('div', { class: 'nm-small', style: 'font-size:12px;color:var(--c-dim,#8fa6c4)' }, 'Tüm ürünler oyun içi altın ve kristalle alınır.'),
      h('button', { class: 'nm-btn small', onclick: () => { sfx('ui_click'); Shell.go?.('summon'); } }, 'Çağrı Kapısı ▶')));
    container.appendChild(F.root);
    const offer = (o) => {
      return h('div', { class: 'nm-card nm-offer' + (o.hot ? ' hot' : '') + (o.r ? ' nm-r' + o.r : '') },
        o.tag ? h('span', { class: 'nm-tag' }, o.tag) : null,
        h('div', { class: 'nm-otop', style: o.tag ? 'margin-top:10px' : null }, o.icon(), h('div', null, h('div', { class: 'nm-name' }, o.name), o.sub ? h('div', { class: 'nm-small' }, o.sub) : null)),
        o.desc ? h('div', { class: 'nm-small' }, o.desc) : null,
        h('div', { class: 'nm-buy' }, h('span', { style: 'display:flex;flex-direction:column;gap:2px' }, costNode(o.price), o.was ? h('s', { class: 'nm-was' }, wasText(o.was)) : null),
          h('button', { class: 'nm-btn ' + (o.price.free ? 'gold' : ''), disabled: o.soldOut ? true : null, onclick: () => buy(o) }, o.soldOut ? (o.soldText || 'Tükendi') : (o.price.free ? 'Al' : 'Satın Al'))));
    };
    const wasText = (w) => [w.gold ? fmt(w.gold) + ' altın' : '', w.crystals ? fmt(w.crystals) + ' kristal' : ''].filter(Boolean).join(' + ');
    const curIcon = (k) => () => { const d = h('div', { class: 'nm-icon' }); d.appendChild(cur(k)).style.cssText = 'width:80%;height:80%'; return d; };
    async function buy(o) {
      if (o.soldOut) return;
      if (!o.price.free && !afford(o.price)) { sfx('ui_error'); toast(o.price.crystals ? 'Yetersiz kristal!' : 'Yetersiz altın!'); return; }
      if (!o.price.free) {
        const parts = []; if (o.price.gold) parts.push(fmt(o.price.gold) + ' altın'); if (o.price.crystals) parts.push(fmt(o.price.crystals) + ' kristal');
        if (!(await ask(`${o.name} satın alınsın mı? Bedel: ${parts.join(' + ')}`))) return;
        if (!doSpend(o.price)) { sfx('ui_error'); toast('Satın alma başarısız: kaynak yetersiz.'); render(); return; }
      }
      const raw = o.roll();
      const rw = grantAll(raw);
      o.after?.();
      sfx('ui_buy'); saveSoon(); render();
      if (o.box) await chestAnimation(o.name, o.boxColor || '#2de2ff');
      await showRewards(rw, o.name);
    }
    const classChestOffer = (c, sh) => {
      const used = sh.buys.clschest || 0;
      const cid = classChestItem(c);
      return offer({ name: itemName(cid), sub: `${fmt(safe(() => HR.heroesByClass?.(c)?.length, 0) || 0)} kahraman · Bugün ${used}/${CLASS_CHEST_LIMIT}`,
        desc: itemDef(cid)?.desc, box: true, boxColor: clsColor(c), r: 4, icon: () => itemArt(cid),
        price: { crystals: CLASS_CHEST_PRICE }, soldOut: used >= CLASS_CHEST_LIMIT, soldText: 'Günlük sınır',
        roll: () => classChestRoll(c), after: () => { const b = shopState().buys; b.clschest = (b.clschest || 0) + 1; } });
    };
    const render = () => {
      const sh = shopState();
      const deals = dailyDeals();
      const dealsLeft = deals.filter(d => !sh.buys[d.id]).length;
      tabButtons(F.tabs, [{ id: 'daily', label: 'Günlük', dot: (sh.free ? 0 : 1) + dealsLeft }, { id: 'cagri', label: 'Çağrı Biletleri' }, { id: 'classes', label: 'Sınıf Sandıkları' },
        { id: 'heroes', label: 'Kahraman Kutuları' }, { id: 'res', label: 'Kaynaklar' }], st.tab, t => { st.tab = t; render(); });
      const sections = [];
      if (st.tab === 'daily') {
        const eUsed = sh.energy || 0;
        sections.push(h('div', { class: 'nm-section' }, 'Günlük Teklifler'), h('div', { class: 'nm-grid wide' },
          offer({ name: 'Günlük Bedava Kutu', sub: 'Her gün 1 kez', desc: 'Altın, malzeme ve bazen kristal ya da kahraman parçası içerir.', hot: true, tag: 'BEDAVA', box: true, boxColor: '#ffb636',
            icon: () => itemArt('sandik_gunluk'), price: { free: true }, soldOut: sh.free, soldText: 'Yarın tekrar',
            roll: chestRoll('sandik_gunluk', freeBoxRewards), after: () => { shopState().free = true; } }),
          offer({ name: 'Enerji Dolumu', sub: `Bugün ${eUsed}/3 · Enerji ${energyCur()}/${energyMax()}`, desc: '+60 enerji anında eklenir. Fiyat her alımda artar.',
            icon: curIcon('energy'),
            price: { crystals: ENERGY_PRICES[Math.min(eUsed, 2)] }, soldOut: eUsed >= 3, soldText: 'Günlük sınır',
            roll: () => ({ energy: 60 }), after: () => { shopState().energy = (shopState().energy || 0) + 1; } }),
          ...(gearDefsList().length ? [offer({ name: 'Ekipman Sandığı', sub: `Bugün ${sh.buys.gearbox || 0}/5`, desc: itemDef('sandik_ekipman')?.desc || 'Rastgele bir ekipman (Nadir ve üstü şansı var).', box: true, boxColor: '#b56cff',
            icon: () => itemArt('sandik_ekipman'), price: { crystals: 120 }, soldOut: (sh.buys.gearbox || 0) >= 5, soldText: 'Günlük sınır', r: 4,
            roll: chestRoll('sandik_ekipman', () => { const id = rollGear(2); return id ? { gear: [id] } : { gold: 10000 }; }), after: () => { const b = shopState().buys; b.gearbox = (b.gearbox || 0) + 1; } })] : [])));
        sections.push(h('div', { class: 'nm-section' }, 'Dönen Fırsatlar', h('span', { style: 'font-size:12px;letter-spacing:0;text-transform:none;display:inline-flex;gap:6px;align-items:center' }, 'Yenilenme:', timer)),
          h('div', { class: 'nm-grid wide' }, deals.map(d => offer({
            name: d.name, sub: d.sub, desc: d.desc, tag: pctOff(d) ? `%${pctOff(d)} İNDİRİM` : 'FIRSAT', r: d.r, price: d.price, was: d.was,
            box: !!d.cls, boxColor: d.cls ? clsColor(d.cls) : null,
            icon: d.hero ? () => heroArt(d.hero) : d.cls ? () => itemArt(classChestItem(d.cls)) : d.cur ? curIcon(d.cur) : () => itemArt(d.item),
            soldOut: !!sh.buys[d.id], soldText: 'Alındı · yarın yenilenir',
            roll: d.cls ? () => classChestRoll(d.cls) : () => JSON.parse(JSON.stringify(d.rw)),
            after: () => { shopState().buys[d.id] = 1; } }))));
      }
      if (st.tab === 'cagri') {
        const have = getS().inventory?.items?.cagri_bileti || 0;
        sections.push(h('div', { class: 'nm-section' }, 'Çağrı Biletleri'),
          h('div', { class: 'nm-row', style: 'margin-bottom:10px' }, itemArt('cagri_bileti'),
            h('div', { class: 'nm-grow' }, h('div', { class: 'nm-name' }, `Sahip olunan: ${fmt(have)} Çağrı Bileti`),
              h('div', { class: 'nm-small' }, 'Biletler Çağrı Kapısı\'nda kristal yerine harcanır. Oranlar ve garanti sayacı Çağrı Kapısı ekranında gösterilir.')),
            h('button', { class: 'nm-btn gold', onclick: () => { sfx('ui_click'); Shell.go?.('summon'); } }, 'Çağrı Kapısı ▶')),
          h('div', { class: 'nm-grid wide' }, SHOP_TICKETS.map(t => {
            const used = sh.buys[t.id] || 0;
            return offer({ name: t.name, sub: `+${t.n} Çağrı Bileti` + (t.limit ? ` · Bugün ${used}/${t.limit}` : ''), desc: itemDef('cagri_bileti')?.desc, tag: t.tag, hot: t.hot, r: 4,
              icon: () => itemArt('cagri_bileti'), price: t.price, soldOut: t.limit && used >= t.limit, soldText: 'Günlük sınır',
              roll: () => ({ items: { cagri_bileti: t.n } }), after: () => { const b = shopState().buys; b[t.id] = (b[t.id] || 0) + 1; } });
          })));
      }
      if (st.tab === 'classes') {
        sections.push(h('div', { class: 'nm-section' }, 'Sınıf Sandıkları'),
          h('div', { class: 'nm-small', style: 'color:var(--c-dim,#8fa6c4);font-size:12px;margin-bottom:8px' },
            `Her sandık seçtiğin sınıftan 2 rastgele kahramanın parçalarını verir (nadir kahramanlar daha az çıkar, kilitli kahramanlar 2 kat sık). Günde toplam ${CLASS_CHEST_LIMIT} adet.`),
          h('div', { class: 'nm-grid wide' }, classIds().map(c => classChestOffer(c, sh))));
      }
      if (st.tab === 'heroes') {
        sections.push(h('div', { class: 'nm-section' }, 'Kahraman Parça Kutuları'), h('div', { class: 'nm-grid wide' },
          offer({ name: 'Bronz Kahraman Kutusu', sub: 'Altınla alınır', desc: '1 rastgele kahramandan 2-5 parça (yaygın kahramanlar).', box: true, boxColor: '#c98a4a', r: 2,
            icon: () => itemArt('sandik_gunluk'), price: { gold: 25000 }, roll: () => ({ shards: rollShards('basic', 1, 2, 5) }) }),
          offer({ name: 'Kahraman Kutusu', sub: 'Açılmış ya da kilitli', desc: '3 rastgele kahramandan 3-8 parça. Kilitli kahramanlar biraz daha sık çıkar.', box: true, boxColor: '#3fa9ff', r: 3,
            icon: () => itemArt('sandik_kahraman'), price: { crystals: 120 }, roll: () => ({ shards: rollShards('normal', 3, 3, 8) }) }),
          ...(P.ITEMS?.sandik_kahraman ? [offer({ name: itemName('sandik_kahraman'), sub: 'Tek kahraman, bol parça', desc: itemDef('sandik_kahraman').desc, box: true, boxColor: '#38bdf8', r: 3,
            icon: () => itemArt('sandik_kahraman'), price: { crystals: 90 }, roll: chestRoll('sandik_kahraman', () => ({ shards: rollShards('normal', 1, 6, 10) })) })] : []),
          offer({ name: 'Kozmik Kutu', sub: 'Efsanevi varlıklar', desc: 'Kozmik ve Karanlık Konsey gibi en güçlü kahramanlardan 2 kez 5-12 parça.', box: true, boxColor: '#e879f9', r: 5, hot: true, tag: 'EFSANEVİ',
            icon: () => itemArt('sandik_kozmik'), price: { crystals: 450 }, roll: () => ({ shards: rollShards('cosmic', 2, 5, 12) }) })),
          h('div', { class: 'nm-section' }, 'Kutu İçerikleri'),
          h('div', { class: 'nm-small', style: 'color:var(--c-dim,#8fa6c4);font-size:12px;line-height:1.6' },
            'Kahraman Kutusu: ' + heroPool('normal').map(r => r.name).join(', ') + '.', h('br'),
            'Kozmik Kutu: ' + heroPool('cosmic').map(r => r.name).join(', ') + '.', h('br'),
            'Üretilmiş kahramanların parçaları için Sınıf Sandıkları\'na ve Çağrı Kapısı\'na bak.'));
      }
      if (st.tab === 'res') {
        sections.push(h('div', { class: 'nm-section' }, 'Altın (kristal karşılığı)'), h('div', { class: 'nm-grid wide' }, GOLD_PACKS.map(g => offer({
          name: g.name, sub: fmt(g.gold) + ' altın', tag: g.tag, icon: curIcon('gold'),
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
    let day = dayKey();
    const tick = () => {
      timer.textContent = hms(Math.max(0, (nextMidnight() - Date.now()) / 1000));
      if (dayKey() !== day) { day = dayKey(); render(); }
    };
    render(); tick();
    const iv = setInterval(tick, 1000);
    const unw = watch(['currency', 'inventory', 'loaded', 'reset'], render);
    shopCleanup = () => { clearInterval(iv); unw(); };
  },
  unmount() { shopCleanup?.(); shopCleanup = null; },
});

// ================================================================ TEAM PICKER (v2: up to 2033 heroes)
function unlockedIds() {
  let ids = safe(() => P.unlockedHeroes?.(), null);
  if (Array.isArray(ids)) ids = ids.map(x => (typeof x === 'string' ? x : x?.id)).filter(Boolean);
  else { const hs = getS().heroes || {}; ids = Object.keys(hs).filter(k => hs[k]?.unlocked); }
  return ids;
}
function powerOf(id) { return Math.round(safe(() => P.power?.(id) ?? P.heroStats?.(id)?.power, 0) || 0); }
function teamPow(ids) { const v = safe(() => P.teamPower?.(ids), null); return typeof v === 'number' ? Math.round(v) : ids.reduce((a, id) => a + powerOf(id), 0); }
const MODE_TR = { story: 'Hikâye', worldboss: 'Dünya Bossu', tower: 'Sonsuz Kule', arena: 'Arena', multiverse: 'Çoklu Evren', daily: 'Günlük Operasyon',
  explore: 'Keşif', event: 'Etkinlik', events: 'Etkinlik', saga: 'Hikâye', story2: 'Hikâye' };
const asArr = (v) => (v == null || v === '' ? [] : Array.isArray(v) ? v.filter(Boolean) : [v]);
const STAT_SHORT = { atk: 'Saldırı', def: 'Savunma', hp: 'Can', spd: 'Hız', crit: 'Kritik' };
function bonusLine(b) {
  return Object.keys(STAT_SHORT).filter(k => b?.[k]).map(k => `${STAT_SHORT[k]} +${k === 'crit' ? b[k] : '%' + Math.round(b[k] * 100)}`).join(' · ');
}

/**
 * Pure check of a team against mission requirements (Mission.requires of the story engine).
 * requires = { heroes?:[ids] (all must be in the team), cls?:cls|[cls] (≥1 hero of one of them), minPower?, teamSize? (exact size) }
 * o = { min?, owned?:Set|[ids], power?:number }. Returns { ok, reasons:[Turkish], checks:[{key, ok, text, id?}] }.
 */
export function checkRequirements(ids = [], req = {}, o = {}) {
  ids = asArr(ids); req = req || {};
  const reasons = [], checks = [];
  const owned = o.owned instanceof Set ? o.owned : new Set(o.owned || unlockedIds());
  const teamSize = req.teamSize ? clamp(req.teamSize | 0, 1, 3) : 0;
  const min = teamSize || Math.max(1, o.min || 1);
  if (teamSize) {
    const ok = ids.length === teamSize;
    checks.push({ key: 'size', ok, text: `${teamSize} kahramanlık takım` });
    if (!ok) reasons.push(`Takım tam ${teamSize} kahramandan oluşmalı (şu an ${ids.length}).`);
  } else if (ids.length < min) reasons.push(min > 1 ? `En az ${min} kahraman seç.` : 'En az bir kahraman seç.');
  for (const id of asArr(req.heroes)) {
    const inTeam = ids.includes(id), own = owned.has(id);
    checks.push({ key: 'hero:' + id, id, ok: inTeam, text: heroName(id) + (own ? '' : ' (kilitli)') });
    if (!inTeam) reasons.push(own ? `${heroName(id)} takımda olmalı.` : `${heroName(id)} gerekli ama henüz açılmadı.`);
  }
  const cls = asArr(req.cls);
  if (cls.length) {
    const ok = ids.some(id => cls.includes(heroDefOf(id)?.cls));
    const names = cls.map(clsName);
    checks.push({ key: 'cls', ok, text: 'Sınıf: ' + names.join(' / ') });
    if (!ok) reasons.push(`Takımda en az bir ${names.join(' veya ')} kahramanı olmalı.`);
  }
  if (req.minPower) {
    const tp = typeof o.power === 'number' ? o.power : teamPow(ids);
    const ok = tp >= req.minPower;
    checks.push({ key: 'power', ok, text: 'Min. güç ' + fmt(req.minPower) });
    if (!ok) reasons.push(`Takım gücü en az ${fmt(req.minPower)} olmalı (şu an ${fmt(tp)}).`);
  }
  return { ok: reasons.length === 0, reasons, checks };
}

function setDisabled(b, on) {
  if (on) { b.setAttribute('disabled', ''); return; }
  if (typeof b.removeAttribute === 'function') b.removeAttribute('disabled'); else if (b.attrs) delete b.attrs.disabled;
}
const nextFrame = (fn) => (typeof requestAnimationFrame === 'function' ? requestAnimationFrame(fn) : setTimeout(fn, 16));
/**
 * Virtualized grid: only the rows in (and right around) the viewport exist in the DOM.
 * o = { minW, gap, extraH, count:()→n, render:(i)→Node }. Returns { el, refresh(), toTop() }.
 */
function virtualGrid(o) {
  const gap = o.gap ?? 8, minW = o.minW || 96, extraH = o.extraH ?? 58;
  const inner = h('div', { class: 'nm-vin' });
  const el = h('div', { class: 'nm-hgrid nm-vgrid' }, inner);
  let key = '', pending = false;
  const layout = (force) => {
    const n = o.count();
    const W = Math.max(160, (el.clientWidth || 640) - 4);
    const cols = Math.max(2, Math.floor((W + gap) / (minW + gap)));
    const cw = Math.floor((W - gap * (cols - 1)) / cols);
    const rowH = cw + extraH + gap;
    const rows = Math.ceil(n / cols);
    const top = el.scrollTop || 0, vh = el.clientHeight || 420;
    const r0 = Math.max(0, Math.floor(top / rowH) - 1), r1 = Math.min(rows, Math.ceil((top + vh) / rowH) + 1);
    const k = `${n}|${cols}|${cw}|${r0}|${r1}`;
    if (!force && k === key) return;
    key = k;
    inner.style.height = (rows * rowH) + 'px';
    const kids = [];
    for (let r = r0; r < r1; r++) for (let c = 0; c < cols; c++) {
      const i = r * cols + c; if (i >= n) break;
      const node = o.render(i);
      Object.assign(node.style, { position: 'absolute', left: (c * (cw + gap)) + 'px', top: (r * rowH) + 'px', width: cw + 'px', height: (rowH - gap) + 'px' });
      kids.push(node);
    }
    inner.replaceChildren(...kids);
  };
  el.addEventListener('scroll', () => { if (pending) return; pending = true; nextFrame(() => { pending = false; layout(false); }); });
  return { el, refresh: () => layout(true), toTop: () => { el.scrollTop = 0; } };
}

/**
 * Full-screen team picker. Resolves with the chosen hero ids (1..3) or null if cancelled.
 * opts: { mode, recommendedPower, title, min=1, max=3, startText, preset?|current?:[ids],
 *         requires?: { heroes?:[ids], cls?:[cls], minPower?, teamSize? } }  — requirements are highlighted and block "Başla" with a reason.
 */
export function pickTeam(opts = {}) {
  if (!hasDOM()) return Promise.resolve(null);
  injectCSS(CSS);
  const req = opts.requires || {};
  const teamSize = req.teamSize ? clamp(req.teamSize | 0, 1, 3) : 0;
  const max = teamSize || clamp(opts.max || 3, 1, 3);
  const min = teamSize || clamp(opts.min || 1, 1, max);
  const reqHeroes = asArr(req.heroes), reqCls = asArr(req.cls);
  const avail = unlockedIds(); const availSet = new Set(avail);
  const pc = new Map(); const pw = (id) => { let v = pc.get(id); if (v === undefined) { v = powerOf(id); pc.set(id, v); } return v; };
  const isReqHero = (id) => reqHeroes.includes(id);
  const isReqCls = (id) => reqCls.length > 0 && reqCls.includes(heroDefOf(id)?.cls);
  const byPow = (a, b) => pw(b) - pw(a);
  const check = (ids) => checkRequirements(ids, req, { min, owned: availSet, power: teamPow(ids) });
  /** best team that satisfies the requirements where possible: required heroes, ≥1 of a required class, then strongest */
  const autoPick = () => {
    const out = reqHeroes.filter(id => availSet.has(id)).slice(0, max);
    if (reqCls.length && !out.some(isReqCls)) { const c = avail.filter(isReqCls).sort(byPow)[0]; if (c && out.length < max) out.push(c); }
    for (const id of [...avail].sort(byPow)) { if (out.length >= (teamSize || max)) break; if (!out.includes(id)) out.push(id); }
    return out;
  };
  let sel = asArr(opts.preset || opts.current || getS().team).filter(id => availSet.has(id)).slice(0, max);
  if (!sel.length || (Object.keys(req).length && !check(sel).ok)) sel = autoPick();
  const f = { q: '', cls: 'all', element: 'all', role: 'all', sort: 'guc' };
  let list = [];
  const rebuildList = () => {
    let ids = null;
    const q = f.q.trim();
    if (q && HR.searchHeroes) { const r = safe(() => HR.searchHeroes({ q, owned: true, limit: 100000 }), null); if (r?.items) ids = r.items.map(d => d.id).filter(id => availSet.has(id)); }
    if (!ids) { const qn = normT(q); ids = avail.filter(id => !qn || normT(heroName(id)).includes(qn)); }
    if (f.cls !== 'all' || f.element !== 'all' || f.role !== 'all') ids = ids.filter(id => {
      const d = heroDefOf(id) || {};
      return (f.cls === 'all' || d.cls === f.cls) && (f.element === 'all' || d.element === f.element) && (f.role === 'all' || d.role === f.role);
    });
    const hs = getS().heroes || {};
    const cmp = f.sort === 'nadirlik' ? (a, b) => heroRarity(b) - heroRarity(a) || byPow(a, b)
      : f.sort === 'seviye' ? (a, b) => (hs[b]?.level || 1) - (hs[a]?.level || 1) || byPow(a, b)
        : f.sort === 'ad' ? (a, b) => heroName(a).localeCompare(heroName(b), 'tr') : byPow;
    const pin = (id) => (isReqHero(id) ? 2 : isReqCls(id) ? 1 : 0);
    list = ids.sort((a, b) => pin(b) - pin(a) || cmp(a, b));
  };
  rebuildList();

  return new Promise(resolve => {
    const root = h('div', { class: 'nm-team' });
    let onResize = null;
    const ov = overlay({ raw: true, full: true, body: root, closable: true, onClose: (v) => { if (onResize) window.removeEventListener?.('resize', onResize); resolve(v || null); } });
    const slotsBox = h('div', { class: 'nm-slots' });
    const infoBox = h('div', { class: 'nm-tinfo' });
    const countEl = h('span', { class: 'nm-small' });
    const start = h('button', { class: 'nm-btn gold', onclick: () => {
      const c = check(sel);
      if (!c.ok) { sfx('ui_error'); toast(c.reasons[0]); return; }
      getS().team = [...sel]; saveSoon(); emit('teamChanged', [...sel]); sfx('ui_buy'); ov.close([...sel]);
    } }, opts.startText || 'Başla ▶');

    const toggle = (id) => {
      const k = sel.indexOf(id);
      if (k >= 0) sel.splice(k, 1);
      else if (sel.length >= max) { sfx('ui_error'); toast(`En fazla ${max} kahraman seçebilirsin.`); return; }
      else sel.push(id);
      sfx('switch'); drawSel();
    };
    const card = (i) => {
      const id = list[i]; const k = sel.indexOf(id); const hs = getS().heroes?.[id] || {}; const d = heroDefOf(id) || {};
      let syn = null;
      if (k < 0 && sel.length >= 1 && sel.length < max) {
        const before = synNow || (synNow = safe(() => TeamM.synergyOf?.(sel), []) || []);
        const after = safe(() => TeamM.synergyOf?.([...sel, id]), []) || [];
        const names = new Set(before.map(s => s.name));
        const gained = after.filter(s => !names.has(s.name));
        if (gained.length) syn = h('span', { class: 'nm-synb', title: gained.map(s => s.name).join(', ') }, '+' + gained.length + ' sinerji');
      }
      return h('div', { class: 'nm-card nm-hero nm-r' + heroRarity(id) + (k >= 0 ? ' sel' : '') + (isReqHero(id) ? ' req' : isReqCls(id) ? ' reqc' : ''),
        style: `--cc:${clsColor(d.cls)}`, onclick: () => toggle(id) },
        k >= 0 ? h('span', { class: 'nm-ord' }, String(k + 1)) : null,
        isReqHero(id) ? h('span', { class: 'nm-reqtag' }, 'GEREKLİ') : isReqCls(id) ? h('span', { class: 'nm-reqtag c' }, clsName(d.cls)) : null,
        syn, heroArt(id),
        h('div', { class: 'nm-name', style: 'font-size:12px' }, heroName(id)),
        h('div', { class: 'nm-small nm-hcls' }, h('i', { class: 'nm-cdot' }), clsName(d.cls) || roleName(d.role)),
        h('div', { class: 'nm-stars' }, '★'.repeat(hs.stars || 1), h('b', { style: 'color:#7ff3ff;margin-left:6px;letter-spacing:0' }, fmt(pw(id)))));
    };
    const grid = virtualGrid({ minW: 92, extraH: 58, count: () => list.length, render: card });

    let synNow = null; // synergies of the current selection (cached for the per-card preview)
    const drawSel = () => {
      synNow = null;
      const tp = teamPow(sel); const rec = opts.recommendedPower || 0;
      const chk = checkRequirements(sel, req, { min, owned: availSet, power: tp });
      slotsBox.replaceChildren(...Array.from({ length: max }, (_, i) => {
        const id = sel[i];
        if (!id) return h('div', { class: 'nm-slot' }, h('span', { class: 'nm-n' }, String(i + 1)), h('div', { style: 'flex:1;text-align:center;color:var(--c-dim,#8fa6c4);font-weight:800' }, '+ Kahraman seç'));
        const hs = getS().heroes?.[id] || {}; const d = heroDefOf(id) || {};
        return h('div', { class: 'nm-slot full' + (isReqHero(id) ? ' req' : ''), style: `--cc:${clsColor(d.cls)}`, onclick: () => { sfx('ui_click'); sel.splice(i, 1); drawSel(); } },
          h('span', { class: 'nm-n' }, i === 0 ? 'LİDER' : String(i + 1)), heroArt(id),
          h('div', { style: 'min-width:0' }, h('div', { style: 'font-weight:900' }, heroName(id)),
            h('div', { class: 'nm-stars' }, '★'.repeat(hs.stars || 1)),
            h('div', { style: 'font-size:12px;color:#7ff3ff;font-weight:800' }, 'Güç ' + fmt(pw(id))),
            h('div', { style: 'font-size:11px;color:var(--c-dim,#8fa6c4)' }, [clsName(d.cls), d.element ? elName(d.element) : ''].filter(Boolean).join(' · ') + ' · Çıkar')));
      }));
      const syn = synNow = safe(() => TeamM.synergyOf?.(sel), []) || [];
      const tot = syn.length ? safe(() => TeamM.combineBonus?.(syn), null) : null;
      infoBox.replaceChildren(...[
        h('div', { class: 'nm-pow' }, h('span', null, 'Takım Gücü'), h('span', { class: 'big' }, fmt(tp)),
          rec ? h('span', { class: tp >= rec ? 'ok' : 'low' }, `Önerilen: ${fmt(rec)} ${tp >= rec ? '✔' : '⚠ Zorlu olabilir'}`) : null),
        chk.checks.length ? h('div', { class: 'nm-reqs' }, h('b', null, 'Koşullar:'), chk.checks.map(c => h('span', { class: 'nm-rq' + (c.ok ? ' ok' : ' no') },
          c.id ? (() => { const a = heroArt(c.id); a.style.cssText = 'width:20px;height:20px'; return a; })() : null, (c.ok ? '✔ ' : '✖ ') + c.text))) : null,
        h('div', { class: 'nm-syns' }, h('b', null, 'Sinerji:'),
          syn.length ? syn.map(s => h('span', { class: 'nm-syn', title: s.desc || '' }, s.name)) :
            h('span', { class: 'nm-small' }, sel.length < 2 ? 'Sinerji için en az 2 kahraman seç.' : 'Aktif sinerji yok — aynı sınıf, grup ya da elementten kahramanlar dene.'),
          tot && bonusLine(tot) ? h('span', { class: 'nm-syntot' }, 'Toplam: ' + bonusLine(tot)) : null),
        !chk.ok ? h('div', { class: 'nm-block' }, '⛔ ' + chk.reasons.join(' ')) : null].filter(Boolean));
      setDisabled(start, !chk.ok);
      grid.refresh();
    };

    // filters
    let qT = 0;
    const search = h('input', { class: 'nm-search', type: 'search', placeholder: 'Kahraman ara…', 'aria-label': 'Kahraman ara', autocomplete: 'off' });
    const onSearch = () => { clearTimeout(qT); qT = setTimeout(() => { f.q = String(search.value || ''); applyFilters(); }, 120); };
    search.addEventListener('input', onSearch);
    const ownedCls = new Set(avail.map(id => heroDefOf(id)?.cls).filter(Boolean));
    const sel_ = (name, label, opts2) => {
      const s = h('select', { class: 'nm-sel', 'aria-label': label }, opts2.map(([v, t]) => h('option', { value: v }, t)));
      s.addEventListener('change', (e) => { f[name] = String(e.target?.value ?? s.value ?? 'all'); sfx('ui_click'); applyFilters(); });
      return s;
    };
    const ownedEls = [...new Set(avail.map(id => heroDefOf(id)?.element).filter(Boolean))];
    const elSel = sel_('element', 'Element', [['all', 'Tüm elementler'], ...ownedEls.map(e => [e, elName(e)])]);
    const roleSel = sel_('role', 'Rol', [['all', 'Tüm roller'], ...Object.keys(HR.ROLE_NAMES || { savasci: 1, nisanci: 1, tank: 1, buyucu: 1, destek: 1 }).map(r => [r, roleName(r)])]);
    const sortSel = sel_('sort', 'Sırala', [['guc', 'Güce göre'], ['nadirlik', 'Nadirliğe göre'], ['seviye', 'Seviyeye göre'], ['ad', 'İsme göre']]);
    const clsRow = h('div', { class: 'nm-filters nm-crow' });
    const drawCls = () => clsRow.replaceChildren(...[['all', 'Tüm Sınıflar', '#2de2ff'], ...classIds().filter(c => ownedCls.has(c) || reqCls.includes(c)).map(c => [c, clsName(c), clsColor(c)])].map(([c, t, col]) =>
      h('button', { class: 'nm-tab nm-ctab' + (f.cls === c ? ' on' : '') + (reqCls.includes(c) ? ' req' : ''), style: `--cc:${col}`, onclick: () => { sfx('ui_click'); f.cls = c; drawCls(); applyFilters(); } }, t)));
    drawCls();
    const applyFilters = () => { rebuildList(); countEl.textContent = `${fmt(list.length)} / ${fmt(avail.length)} kahraman`; grid.toTop(); grid.refresh(); };
    countEl.textContent = `${fmt(list.length)} / ${fmt(avail.length)} kahraman`;

    root.replaceChildren(...[
      h('div', { class: 'nm-head', style: 'margin:0' }, h('h2', null, opts.title || 'Takım Seç'),
        h('span', { class: 'nm-rsub' }, MODE_TR[opts.mode] || opts.mode || ''), h('div', { class: 'nm-sp' }),
        h('button', { class: 'nm-btn ghost small', onclick: () => { sfx('ui_click'); sel = autoPick(); drawSel(); } }, 'Otomatik')),
      slotsBox, infoBox,
      avail.length ? h('div', { class: 'nm-tfil' }, search, elSel, roleSel, sortSel, countEl) : null,
      avail.length ? clsRow : null,
      avail.length ? grid.el : h('div', { class: 'nm-empty' }, 'Açılmış kahraman yok.'),
      h('div', { class: 'nm-actions', style: 'margin:0;padding-bottom:env(safe-area-inset-bottom,0px)' },
        h('button', { class: 'nm-btn ghost', onclick: () => { sfx('ui_click'); ov.close(null); } }, 'Vazgeç'), start)].filter(Boolean));
    drawSel();
    // real sizes exist only after layout: re-measure once mounted and on resize
    setTimeout(() => grid.refresh(), 0);
    if (typeof window !== 'undefined' && window.addEventListener) { onResize = () => grid.refresh(); window.addEventListener('resize', onResize); }
    sfx('ui_open');
  });
}

// ================================================================ BATTLE TRACKER (feeds showResults v2)
// Listens to battle events between 'battleStart' and the next results screen: mastery snapshot, achievements
// unlocked, skills/ults/parries/assists, element reactions (via elements.js reactionLog).
const TRK = { live: false, endAt: 0, team: [], mastery: {}, mGain: {}, ach: [], skills: 0, ults: 0, parries: 0, assists: 0, teamUlts: 0, heavies: 0, rxLast: null, rxEv: 0 };
function trkReset(team) {
  Object.assign(TRK, { live: true, team: asArr(team), mastery: {}, mGain: {}, ach: [], skills: 0, ults: 0, parries: 0, assists: 0, teamUlts: 0, heavies: 0, rxEv: 0 });
  const log = ElM.reactionLog; TRK.rxLast = Array.isArray(log) && log.length ? log[log.length - 1] : null;
  for (const id of TRK.team) { const m = masteryOf(id); if (m) TRK.mastery[id] = m; }
}
function masteryOf(id) {
  const m = safe(() => P.mastery?.(id), null);
  if (!m || typeof m !== 'object') return null;
  const lv = Number(m.lv ?? m.level ?? 0) || 0;
  const cap = typeof m.max === 'number' ? m.max : 10;
  const isMax = m.max === true || lv >= cap;
  // progression v2: xp/next are cumulative, cur/need are the progress inside the current level
  const hasCur = typeof m.cur === 'number' && typeof m.need === 'number';
  const xp = Number(hasCur ? m.cur : m.xp ?? 0) || 0, next = Number(hasCur ? m.need : m.next ?? 0) || 0;
  return { lv, xp, next, tot: hasCur ? Number(m.xp) || 0 : null, max: isMax };
}
const achKey = (a) => (typeof a === 'string' ? a : a?.id || a?.name || '');
const trk = (fn) => (d) => { if (TRK.live) { try { fn(d || {}); } catch { /* never break the game */ } } };
// Multi-stage missions run several battles before one results screen: keep accumulating while the same team
// fights again within 2 minutes of the previous battle's end and no results screen consumed the data.
on('battleStart', (d) => {
  try {
    const team = asArr(d?.team || d?.config?.team || getS().team);
    const same = TRK.live && TRK.endAt && Date.now() - TRK.endAt < 120000 && team.join() === TRK.team.join();
    if (!same) trkReset(team);
    TRK.endAt = 0;
  } catch { /* */ }
});
on('battleEnd', () => { if (TRK.live) TRK.endAt = Date.now(); });
on('heroUsedSkill', trk(d => { if (d.side && d.side !== 'hero') return; if (d.ult) TRK.ults++; else TRK.skills++; }));
on('parry', trk(d => { if (!d.side || d.side === 'hero') TRK.parries++; }));
on('teamAssist', trk(() => { TRK.assists++; }));
on('teamUlt', trk(() => { TRK.teamUlts++; }));
on('heroHeavy', trk(() => { TRK.heavies++; }));
on('reaction', trk(() => { TRK.rxEv++; }));
for (const n of ['mastery', 'masteryXp', 'masteryUp', 'masteryGain']) on(n, trk(d => { const id = d.id || d.heroId; const g = Number(d.gained ?? d.gain ?? d.add ?? 0); if (id && g > 0) TRK.mGain[id] = (TRK.mGain[id] || 0) + g; }));
for (const n of ['achievement', 'achievementUnlocked', 'achUnlocked', 'achievementDone']) on(n, trk(d => { const k = achKey(d); if (k && !TRK.ach.some(a => achKey(a) === k)) TRK.ach.push(d); }));

function trackedReactions() {
  const log = Array.isArray(ElM.reactionLog) ? ElM.reactionLog : [];
  let i = TRK.rxLast ? log.lastIndexOf(TRK.rxLast) : -1;
  const lost = TRK.rxLast && i < 0; // old entries shifted out → whole log is this battle (60 cap)
  const fresh = log.slice(i + 1).filter(r => !r?.srcUnit || r.srcUnit.side !== 'enemy');
  return { count: Math.max(fresh.length, TRK.rxEv), list: fresh, capped: lost && log.length >= 60 };
}

/**
 * Battle grade. Uses result.comboGrade, else result.maxCombo (Kombo Notu), else a style score from what happened
 * (stars, hp left, kills/min, skills, parries, reactions, assists) → Stil Notu. Returns { grade:'S'|'A'|'B'|'C'|'D', label, score, maxCombo? }.
 */
export function comboGrade(result = {}, x = {}) {
  const r = result || {};
  const G = (sc, cuts) => (sc >= cuts[0] ? 'S' : sc >= cuts[1] ? 'A' : sc >= cuts[2] ? 'B' : sc >= cuts[3] ? 'C' : 'D');
  if (typeof r.comboGrade === 'string' && /^[SABCD]$/.test(r.comboGrade)) return { grade: r.comboGrade, label: 'Kombo Notu', score: null, maxCombo: r.maxCombo };
  const mc = Number(r.maxCombo ?? x.maxCombo);
  if (Number.isFinite(mc) && mc > 0) {
    let g = G(mc, [50, 30, 18, 8]); if (!r.win && 'SAB'.includes(g)) g = 'B';
    return { grade: g, label: 'Kombo Notu', score: Math.round(mc), maxCombo: Math.round(mc) };
  }
  const hp = Array.isArray(r.heroHpLeft) && r.heroHpLeft.length ? r.heroHpLeft.reduce((a, b) => a + (+b || 0), 0) / r.heroHpLeft.length : (r.win ? 0.5 : 0);
  const min = Math.max(0.25, (r.time || 60) / 60);
  let sc = (r.win ? 20 : 0) + clamp(r.stars || 0, 0, 3) * 10 + hp * 15 + Math.min(15, ((r.kills || 0) / min) * 1.5)
    + Math.min(10, ((x.skills || 0) + (x.ults || 0) * 2) * 1.2) + Math.min(10, (x.parries || 0) * 3) + Math.min(10, (x.reactions || 0) * 1.5)
    + Math.min(5, (x.assists || 0) * 2 + (x.teamUlts || 0) * 3);
  sc = Math.round(clamp(sc, 0, 100));
  let g = G(sc, [85, 70, 50, 30]); if (!r.win && 'SAB'.includes(g)) g = 'C';
  return { grade: g, label: 'Stil Notu', score: sc };
}

/**
 * Extra results data (pure apart from reading the tracker/progression):
 * { mastery:[{id, lv, xp, next, gained, up, max}], achievements:[{id,name,desc}], reactions:{count, top:[{name,n}], capped},
 *   grade, notes:[string], counts:{skills,ults,parries,assists,teamUlts} }.
 * opts.mastery: [{id, xp|gained, lv?, from?}] | {id: n}; opts.achievements: [id|{id,name,desc}]; opts.reactions: n | [..]; opts.notes: string|[string].
 */
export function resultExtras(result = {}, opts = {}) {
  result = result || {}; opts = opts || {};
  const live = TRK.live;
  const team = asArr(opts.team || result.team || (live ? TRK.team : null) || getS().team);
  // mastery
  const mastery = [];
  const om = opts.mastery ?? result.mastery;
  if (om && typeof om === 'object') {
    const ents = Array.isArray(om) ? om : Object.entries(om).map(([id, v]) => (typeof v === 'object' ? { id, ...v } : { id, gained: v }));
    for (const e of ents) {
      if (!e?.id) continue;
      const now = masteryOf(e.id) || {};
      const lv = Number(e.lv ?? e.level ?? now.lv ?? 0);
      mastery.push({ id: e.id, lv, xp: Number(e.xpNow ?? now.xp ?? 0), next: Number(e.next ?? now.next ?? 0), gained: Number(e.gained ?? e.xp ?? 0) || 0,
        up: !!(e.up || e.levelUp || (e.from != null && lv > e.from)), max: !!(e.max || now.max) });
    }
  } else if (live) {
    for (const id of team) {
      const a = masteryOf(id); if (!a) continue;
      const b = TRK.mastery[id];
      let gained = TRK.mGain[id] || 0;
      if (!gained && b) gained = a.tot != null && b.tot != null ? Math.max(0, a.tot - b.tot)
        : a.lv > b.lv ? Math.max(0, b.next - b.xp) + a.xp : Math.max(0, a.xp - b.xp);
      mastery.push({ id, lv: a.lv, xp: a.xp, next: a.next, gained, up: !!(b && b.lv != null && a.lv > b.lv && !(b.lv === 0 && a.lv === 1 && a.xp === gained)), max: a.max });
    }
  }
  // achievements
  const oa = opts.achievements ?? result.achievements ?? (live ? TRK.ach : []);
  const achievements = asArr(oa).map(a => (typeof a === 'string' ? { id: a, name: a.replace(/[_-]+/g, ' ') } : { id: achKey(a), name: a.name || a.title || achKey(a), desc: a.desc || '' }))
    .filter(a => a.id);
  // reactions
  let reactions;
  const or = opts.reactions ?? result.reactions;
  if (typeof or === 'number') reactions = { count: or, list: [] };
  else if (Array.isArray(or)) reactions = { count: or.length, list: or };
  else reactions = live ? trackedReactions() : { count: 0, list: [] };
  const byName = {};
  for (const r of reactions.list || []) { const n = typeof r === 'string' ? r : (r?.name || ElM.REACTION_BY_ID?.[r?.id]?.name || r?.id); if (n) byName[n] = (byName[n] || 0) + 1; }
  const top = Object.entries(byName).sort((a, b) => b[1] - a[1]).slice(0, 4).map(([name, n]) => ({ name, n }));
  const counts = live ? { skills: TRK.skills, ults: TRK.ults, parries: TRK.parries, assists: TRK.assists, teamUlts: TRK.teamUlts }
    : { skills: result.skills || 0, ults: result.ults || 0, parries: result.parries || 0, assists: result.assists || 0, teamUlts: result.teamUlts || 0 };
  const grade = comboGrade(result, { ...counts, reactions: reactions.count, maxCombo: opts.maxCombo });
  const notes = [...asArr(result.notes), ...asArr(opts.notes)].map(String);
  return { mastery, achievements, reactions: { count: reactions.count, top, capped: !!reactions.capped }, grade, notes, counts };
}

// ================================================================ RESULTS
const GRADE_COL = { S: '#ffd166', A: '#7ff3ff', B: '#4fd18b', C: '#c0c8d8', D: '#ff6b80' };
/**
 * Post-battle results. result = battle Result; rewards = granted rewards (display only).
 * opts: { retry?:bool (default true), next?:bool|string label, title?, sub?, notes?, mastery?, achievements?, reactions?, team? }
 * → resolves 'home' | 'retry' | 'next'
 */
/** Results title block: rotating light rays, light streak, sparks (win) / falling embers (lose), echo + banner text. Decorative only. */
function resultHero(win, stars) {
  const word = win ? 'ZAFER' : 'YENİLGİ';
  const sparks = h('div', { class: 'nm-rsparks', 'aria-hidden': 'true' });
  const n = win ? 10 + stars * 4 : 14;
  for (let i = 0; i < n; i++) {
    const x = ((i * 37 + 11) % 100), d = ((i * 53) % 17) / 10, s = 0.6 + ((i * 29) % 10) / 10, r = (i % 2 ? 1 : -1) * (20 + (i * 13) % 60);
    sparks.appendChild(h('i', { style: `--x:${x}%;--d:${(0.35 + d).toFixed(2)}s;--s:${s.toFixed(2)};--r:${r}px` }));
  }
  return h('div', { class: 'nm-rhero ' + (win ? 'win' : 'lose'), 'data-txt': word },
    h('div', { class: 'nm-rrays', 'aria-hidden': 'true' }), h('div', { class: 'nm-rstreak', 'aria-hidden': 'true' }), sparks,
    h('div', { class: 'nm-banner' + (win ? '' : ' lose') }, word));
}
export function showResults(result = {}, rewards = null, opts = {}) {
  if (!hasDOM()) { TRK.live = false; return Promise.resolve('home'); }
  injectCSS(CSS);
  result = result || {}; opts = opts || {};
  const win = !!result.win;
  const stars = win ? clamp(result.stars ?? 1, 0, 3) : 0;
  const X = safe(() => resultExtras(result, opts), null) || { mastery: [], achievements: [], reactions: { count: 0, top: [] }, grade: null, notes: [], counts: {} };
  TRK.live = false; // consumed: the next results screen needs a new battle
  return new Promise(resolve => {
    const root = h('div', { class: 'nm-res' });
    const ov = overlay({ raw: true, full: true, body: root, closable: false, onClose: (v) => resolve(v || 'home') });
    const timers = [];
    const starEls = [0, 1, 2].map(() => { const s = h('span'); s.innerHTML = CUR_SVG.star; return s; });
    const stat = (label, val, i) => h('div', { style: `animation-delay:${0.5 + i * 0.1}s` }, h('small', null, label), h('b', null, val));
    const stats = [stat('Süre', mmss(result.time || 0), 0), stat('Yok Edilen', fmt(result.kills || 0), 1), stat('Verilen Hasar', fmt(result.damageDealt || 0), 2)];
    if (result.bossDamage) stats.push(stat('Boss Hasarı', fmt(result.bossDamage), 3));
    const c = X.counts || {};
    if (c.skills || c.ults) stats.push(stat('Yetenek / Ulti', `${fmt(c.skills || 0)} / ${fmt(c.ults || 0)}`, stats.length));
    if (c.parries) stats.push(stat('Savuşturma', fmt(c.parries), stats.length));
    if (c.assists || c.teamUlts) stats.push(stat('Asist / Takım Ulti', `${fmt(c.assists || 0)} / ${fmt(c.teamUlts || 0)}`, stats.length));
    const btn = (text, val, cls) => h('button', { class: 'nm-btn ' + (cls || ''), onclick: () => { sfx('ui_click'); timers.forEach(clearTimeout); ov.close(val); } }, text);
    const sub = opts.sub || (result.quit ? 'Savaştan çekildin' : win ? (opts.title || 'Görev tamamlandı') : (opts.title || 'Takımın yenildi'));
    const hasRw = !isEmptyRw(rewards);
    const rwDelay = 0.9 + stars * 0.35;
    // grade + reactions
    const g = X.grade;
    const perf = (g || X.reactions.count) ? h('div', { class: 'nm-perf' },
      g ? h('div', { class: 'nm-grade', style: `--gc:${GRADE_COL[g.grade] || '#fff'};animation-delay:${0.6 + stars * 0.35}s` },
        h('b', null, g.grade), h('div', null, h('small', null, g.label), h('span', null, g.maxCombo ? `En yüksek kombo: ${fmt(g.maxCombo)}` : g.score != null ? `Puan ${g.score}/100` : ''))) : null,
      h('div', { class: 'nm-rxbox' }, h('small', null, 'Element Reaksiyonları'), h('b', null, (X.reactions.capped ? '60+' : fmt(X.reactions.count))),
        X.reactions.top.length ? h('div', { class: 'nm-chips', style: 'justify-content:flex-start' }, X.reactions.top.map(t => h('span', { class: 'nm-chip' }, `${t.name} ×${t.n}`)))
          : h('span', { class: 'nm-small' }, X.reactions.count ? '' : 'İpucu: farklı elementleri art arda uygula (ör. Islak + Şimşek).'))) : null;
    // mastery
    const mas = X.mastery.length ? h('div', { class: 'nm-mlist' }, X.mastery.map((m, i) => {
      const pct = m.max ? 100 : m.next > 0 ? clamp(100 * m.xp / m.next, 0, 100) : 0;
      const bar = h('i', { style: 'width:0%' });
      timers.push(setTimeout(() => { bar.style.width = pct.toFixed(1) + '%'; }, 700 + i * 150));
      return h('div', { class: 'nm-mrow' + (m.up ? ' up' : ''), style: `animation-delay:${0.7 + i * 0.12}s` }, heroArt(m.id),
        h('div', { class: 'nm-grow' }, h('div', { class: 'nm-name' }, heroName(m.id), m.up ? h('span', { class: 'nm-upb' }, 'USTALIK ATLADI!') : null),
          h('div', { class: 'nm-small' }, `Ustalık Sv. ${m.lv}` + (m.max ? ' · MAKS' : m.next > 0 ? ` · ${fmt(m.xp)}/${fmt(m.next)}` : '')),
          h('div', { class: 'nm-bar' + (m.max ? ' done' : '') }, bar)),
        h('b', { class: 'nm-mgain' }, m.gained > 0 ? '+' + fmt(m.gained) : ''));
    })) : null;
    // achievements
    const ach = X.achievements.length ? h('div', { class: 'nm-alist' }, X.achievements.map((a, i) => h('div', { class: 'nm-ach', style: `animation-delay:${0.9 + i * 0.15}s` },
      h('span', { class: 'nm-trophy' }, '🏆'), h('div', null, h('b', null, a.name), a.desc ? h('small', null, a.desc) : null)))) : null;
    const notes = X.notes.length ? h('div', { class: 'nm-notes' }, X.notes.map(n => h('div', { class: 'nm-note' }, n))) : null;
    root.append(...[
      resultHero(win, stars),
      h('div', { class: 'nm-rsub' }, sub),
      win ? h('div', { class: 'nm-rstars' }, starEls) : null,
      h('div', { class: 'nm-rstat' }, stats),
      perf,
      mas ? h('div', { class: 'nm-section', style: 'width:100%' }, 'Ustalık') : null, mas,
      ach ? h('div', { class: 'nm-section', style: 'width:100%' }, `Başarımlar (${X.achievements.length})`) : null, ach,
      hasRw ? h('div', { class: 'nm-section', style: 'width:100%' }, 'Ödüller') : null,
      hasRw ? rewardTiles(rewards, rwDelay) : (win ? null : h('div', { class: 'nm-small', style: 'color:var(--c-dim,#9fb4d0)' }, 'İpucu: Laboratuvar\'da kahramanlarını geliştir, ekipman kuşan ve tekrar dene!')),
      notes,
      h('div', { class: 'nm-actions', style: 'justify-content:center;width:100%' },
        btn('Ana Menü', 'home', 'ghost'),
        opts.retry !== false ? btn('Tekrar', 'retry', win && opts.next ? 'ghost' : '') : null,
        opts.next && win ? btn(typeof opts.next === 'string' ? opts.next : 'Sonraki ▶', 'next', 'gold') : null)].filter(x => x != null && x !== false));
    sfx(win ? 'victory' : 'defeat');
    for (let i = 0; i < stars; i++) timers.push(setTimeout(() => { starEls[i].classList.add('on'); sfx('coin', { pitch: 1 + i * 0.15 }); }, 650 + i * 350));
    if (X.achievements.length) timers.push(setTimeout(() => sfx('unlock'), 900));
    if (hasRw) timers.push(setTimeout(() => sfx('reward'), rwDelay * 1000));
  });
}
