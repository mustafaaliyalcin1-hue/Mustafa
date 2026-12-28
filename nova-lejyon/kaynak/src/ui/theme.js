// NOVA LEJYON — shared UI theme (agent ui-shell). Injected once by startApp() via injectCSS(THEME_CSS).
//
// CSS VARIABLES (on :root)
//   --nl-bg #05070f · --nl-bg2 · --nl-panel (panel fill) · --nl-line (panel border) · --nl-cyan · --nl-cyan2 · --nl-gold · --nl-gold2
//   --nl-red · --nl-green · --nl-violet · --nl-text · --nl-dim · --nl-font (condensed heading font) · --nl-body (body font)
//   --nl-top (top bar height incl. safe area — pad your screen content with it: `padding-top: var(--nl-top)`)
//   --nl-sl/--nl-sr/--nl-sb (safe-area insets left/right/bottom) · --nl-cut (panel corner cut size)
//
// COMPONENT CLASSES (use freely in any UI module)
//   .nl-btn               angular button. Variants: .primary (cyan fill) .gold (gold fill) .danger (red) .ghost (no fill)
//                         .small (compact) .big (tall CTA) .block (full width) .icon (square icon button); [disabled] or .disabled
//   .nl-panel             angular clip-path panel with glowing border. .gold (gold border) .flat (no inner gradient) .pad (padding)
//   .nl-card              selectable tile/card. .selected · .locked (desaturated + lock) · .gold · .rar1...rar6 (rarity border colour; 6 = Kozmik)
//   .nl-tabs > .nl-tab    tab bar; mark the current one with .active. .nl-tab may contain a .nl-badge.dot
//   .nl-badge             small pill (e.g. "YENİ", "3"). .dot = red notification dot (position it with .nl-dot-anchor parent)
//                         .gold .cyan .red .green colour variants
//   .nl-bar > .fill       progress bar; set .fill style width:%. Variants on .nl-bar: .gold .red .green .violet .thin; optional
//                         .nl-bar > .label (centered text over the bar)
//   .nl-grid              responsive auto-fill grid (cards ≥ 104px; .wide → ≥ 180px; .tight → ≥ 76px)
//   .nl-scroll            scrollable area (momentum scroll, slim scrollbar); give it a height or flex:1
//   .nl-cost              currency chip: .gold .crystal .energy .item (draws its own icon) · .bad = can't afford (red)
//   .nl-title             big condensed uppercase heading (.sm smaller) · .nl-sub dim subtitle / caption
//   .nl-modal             dialog box (shell.modal builds it inside .nl-modal-back). .nl-modal .nl-modal-head/.nl-modal-body/.nl-modal-foot
//   utilities: .nl-row .nl-col .nl-wrap .nl-gap .nl-center .nl-spacer .nl-muted .nl-glow .nl-gold-text .nl-cyan-text .nl-red-text
//              .nl-stars (★ string; .off spans dim) .nl-input .nl-range (input[type=range]) .nl-toggle (label>input[type=checkbox]+span)
//              .nl-seg > button(.active) segmented control · .nl-dot-anchor (position:relative for badge dots) · .nl-hide
//              .nl-pop (pop-in animation) · .nl-pulse (pulsing glow) · .nl-shine (sweeping highlight) · .nl-drag (lets drags rotate
//              the 3D showcase through this element)
//   screens: shell puts each screen in div.nl-screen (absolute, full size, pointer-events auto, top padding = --nl-top).

export const THEME_CSS = `
:root{
  --nl-bg:#05070f; --nl-bg2:#0a1020; --nl-panel:rgba(10,18,36,.86); --nl-panel2:rgba(16,28,54,.9); --nl-line:rgba(80,200,255,.45);
  --nl-cyan:#38e1ff; --nl-cyan2:#0ea5e9; --nl-gold:#ffc94a; --nl-gold2:#e59a12; --nl-red:#ff4d5e; --nl-green:#3ee08f; --nl-violet:#a78bfa;
  --nl-text:#eaf4ff; --nl-dim:#8aa0bf;
  --nl-font:'Rajdhani','Oswald','Barlow Condensed','Roboto Condensed','Arial Narrow','Segoe UI',system-ui,sans-serif;
  --nl-body:'Rajdhani','Segoe UI','Roboto',system-ui,sans-serif;
  --nl-sl:env(safe-area-inset-left,0px); --nl-sr:env(safe-area-inset-right,0px); --nl-st:env(safe-area-inset-top,0px); --nl-sb:env(safe-area-inset-bottom,0px);
  --nl-tbh:54px; --nl-top:calc(var(--nl-tbh) + var(--nl-st)); --nl-cut:12px;
}
#ui{font-family:var(--nl-body);color:var(--nl-text);font-size:15px;line-height:1.3;-webkit-font-smoothing:antialiased}
#ui *{box-sizing:border-box}
#ui ::selection{background:rgba(56,225,255,.35)}
@media (max-height:420px){:root{--nl-tbh:46px}}

/* ---------- buttons ---------- */
.nl-btn{--c:var(--nl-cyan);position:relative;display:inline-flex;align-items:center;justify-content:center;gap:6px;min-height:44px;min-width:44px;
  padding:8px 18px;border:0;cursor:pointer;color:var(--nl-text);font:700 15px/1 var(--nl-font);letter-spacing:.06em;text-transform:uppercase;
  background:linear-gradient(180deg,rgba(56,225,255,.16),rgba(56,225,255,.05));isolation:isolate;
  clip-path:polygon(10px 0,100% 0,100% calc(100% - 10px),calc(100% - 10px) 100%,0 100%,0 10px);
  box-shadow:inset 0 0 0 1px rgba(56,225,255,.55);transition:transform .08s,filter .15s,background .15s;-webkit-tap-highlight-color:transparent;touch-action:manipulation;user-select:none}
.nl-btn::after{content:'';position:absolute;inset:0;background:linear-gradient(115deg,transparent 30%,rgba(255,255,255,.18) 50%,transparent 70%);
  transform:translateX(-120%);transition:transform .5s;pointer-events:none}
.nl-btn:hover::after{transform:translateX(120%)}
.nl-btn:hover{filter:brightness(1.18)}
.nl-btn:active{transform:scale(.96)}
.nl-btn.primary{background:linear-gradient(180deg,#43e8ff,#0b9fd6);color:#021018;box-shadow:0 0 18px rgba(56,225,255,.35),inset 0 0 0 1px rgba(255,255,255,.4)}
.nl-btn.gold{background:linear-gradient(180deg,#ffe08a,#e59a12);color:#1d1100;box-shadow:0 0 18px rgba(255,201,74,.35),inset 0 0 0 1px rgba(255,255,255,.45)}
.nl-btn.danger{background:linear-gradient(180deg,#ff6b78,#c81e33);color:#fff;box-shadow:inset 0 0 0 1px rgba(255,255,255,.3)}
.nl-btn.ghost{background:transparent;box-shadow:inset 0 0 0 1px rgba(138,160,191,.45)}
.nl-btn.small{min-height:34px;padding:5px 12px;font-size:13px;clip-path:polygon(7px 0,100% 0,100% calc(100% - 7px),calc(100% - 7px) 100%,0 100%,0 7px)}
.nl-btn.big{min-height:58px;padding:10px 30px;font-size:20px}
.nl-btn.block{display:flex;width:100%}
.nl-btn.icon{padding:0;width:44px}
.nl-btn.icon.small{width:34px}
.nl-btn svg{width:20px;height:20px;flex:none}
.nl-btn[disabled],.nl-btn.disabled{filter:grayscale(.85) brightness(.6);cursor:not-allowed;pointer-events:none}

/* ---------- panels & cards ---------- */
.nl-panel{position:relative;isolation:isolate;background:var(--nl-line);color:var(--nl-text);
  clip-path:polygon(var(--nl-cut) 0,100% 0,100% calc(100% - var(--nl-cut)),calc(100% - var(--nl-cut)) 100%,0 100%,0 var(--nl-cut))}
.nl-panel::before{content:'';position:absolute;inset:1px;z-index:-1;
  background:linear-gradient(160deg,rgba(22,40,74,.95),rgba(7,12,26,.94) 55%,rgba(10,20,40,.95));
  clip-path:polygon(calc(var(--nl-cut) - .5px) 0,100% 0,100% calc(100% - var(--nl-cut) + .5px),calc(100% - var(--nl-cut) + .5px) 100%,0 100%,0 calc(var(--nl-cut) - .5px))}
.nl-panel::after{content:'';position:absolute;left:var(--nl-cut);top:0;width:38%;height:2px;background:linear-gradient(90deg,var(--nl-cyan),transparent);pointer-events:none}
.nl-panel.gold{background:rgba(255,201,74,.6)}
.nl-panel.gold::after{background:linear-gradient(90deg,var(--nl-gold),transparent)}
.nl-panel.flat::before{background:var(--nl-panel)}
.nl-panel.pad{padding:14px 16px}
.nl-card{position:relative;padding:8px;cursor:pointer;background:linear-gradient(170deg,rgba(26,44,80,.92),rgba(8,14,28,.95));
  box-shadow:inset 0 0 0 1px rgba(80,200,255,.3);clip-path:polygon(9px 0,100% 0,100% calc(100% - 9px),calc(100% - 9px) 100%,0 100%,0 9px);
  transition:transform .12s,box-shadow .15s,filter .15s;-webkit-tap-highlight-color:transparent}
.nl-card:hover{box-shadow:inset 0 0 0 1px rgba(80,220,255,.8),inset 0 0 24px rgba(56,225,255,.15)}
.nl-card:active{transform:scale(.97)}
.nl-card.selected{box-shadow:inset 0 0 0 2px var(--nl-cyan),inset 0 0 28px rgba(56,225,255,.3)}
.nl-card.gold{box-shadow:inset 0 0 0 1px rgba(255,201,74,.7)}
.nl-card.locked{filter:grayscale(.9) brightness(.55)}
.nl-card.rar1{box-shadow:inset 0 0 0 1px #8aa0bf}.nl-card.rar2{box-shadow:inset 0 0 0 1px #3ee08f}
.nl-card.rar3{box-shadow:inset 0 0 0 1px #38bdf8}.nl-card.rar4{box-shadow:inset 0 0 0 1px #c084fc,inset 0 0 18px rgba(192,132,252,.2)}
.nl-card.rar5{box-shadow:inset 0 0 0 1px #ffc94a,inset 0 0 22px rgba(255,201,74,.25)}
.nl-card.rar6{box-shadow:inset 0 0 0 1px #f43f5e,inset 0 0 24px rgba(244,63,94,.3),inset 0 0 0 2px rgba(255,201,74,.25)}

/* ---------- tabs ---------- */
.nl-tabs{display:flex;gap:4px;overflow-x:auto;scrollbar-width:none;flex:none}
.nl-tabs::-webkit-scrollbar{display:none}
.nl-tab{position:relative;flex:none;min-height:40px;padding:8px 16px;border:0;cursor:pointer;color:var(--nl-dim);background:rgba(16,28,54,.7);
  font:700 14px/1 var(--nl-font);letter-spacing:.07em;text-transform:uppercase;clip-path:polygon(8px 0,100% 0,calc(100% - 8px) 100%,0 100%)}
.nl-tab.active{color:#021018;background:linear-gradient(180deg,#43e8ff,#0b9fd6)}
.nl-tab:not(.active):hover{color:var(--nl-text)}

/* ---------- badges, bars, costs ---------- */
.nl-badge{display:inline-flex;align-items:center;justify-content:center;min-width:18px;height:18px;padding:0 6px;border-radius:9px;
  font:700 11px/1 var(--nl-font);letter-spacing:.04em;background:var(--nl-cyan2);color:#fff}
.nl-badge.gold{background:var(--nl-gold);color:#1d1100}.nl-badge.red{background:var(--nl-red)}.nl-badge.green{background:#16a34a}.nl-badge.cyan{background:var(--nl-cyan);color:#021018}
.nl-badge.dot{position:absolute;top:4px;right:4px;min-width:0;width:11px;height:11px;padding:0;border-radius:50%;background:var(--nl-red);
  box-shadow:0 0 0 2px rgba(5,7,15,.9),0 0 10px var(--nl-red);animation:nlDot 1.4s ease-in-out infinite}
@keyframes nlDot{50%{transform:scale(1.25)}}
.nl-dot-anchor{position:relative}
.nl-bar{position:relative;height:12px;background:rgba(0,0,0,.55);box-shadow:inset 0 0 0 1px rgba(80,200,255,.3);overflow:hidden;
  clip-path:polygon(4px 0,100% 0,calc(100% - 4px) 100%,0 100%)}
.nl-bar>.fill{height:100%;width:0;background:linear-gradient(90deg,#0b9fd6,#43e8ff);box-shadow:0 0 10px rgba(56,225,255,.6);transition:width .35s ease}
.nl-bar.gold>.fill{background:linear-gradient(90deg,#e59a12,#ffe08a)}.nl-bar.red>.fill{background:linear-gradient(90deg,#c81e33,#ff6b78)}
.nl-bar.green>.fill{background:linear-gradient(90deg,#15803d,#3ee08f)}.nl-bar.violet>.fill{background:linear-gradient(90deg,#7c3aed,#c4b5fd)}
.nl-bar.thin{height:6px}
.nl-bar>.label{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;font:700 11px/1 var(--nl-font);text-shadow:0 1px 2px #000}
.nl-cost{display:inline-flex;align-items:center;gap:5px;padding:2px 8px 2px 4px;font:700 14px/1.2 var(--nl-font);white-space:nowrap;
  background:rgba(0,0,0,.4);border-radius:12px;color:var(--nl-text)}
.nl-cost::before{content:'';width:15px;height:15px;flex:none}
.nl-cost.gold::before{border-radius:50%;background:radial-gradient(circle at 35% 30%,#fff3c0,#ffc94a 45%,#b86e00);box-shadow:0 0 6px rgba(255,201,74,.6)}
.nl-cost.crystal::before{background:linear-gradient(135deg,#e0f7ff,#38e1ff 40%,#8b5cf6);clip-path:polygon(50% 0,100% 40%,50% 100%,0 40%);filter:drop-shadow(0 0 4px #38e1ff)}
.nl-cost.energy::before{background:linear-gradient(180deg,#d9fff0,#3ee08f);clip-path:polygon(60% 0,10% 58%,45% 58%,35% 100%,90% 38%,55% 38%)}
.nl-cost.item::before{background:linear-gradient(135deg,#c4b5fd,#7c3aed);clip-path:polygon(25% 0,75% 0,100% 50%,75% 100%,25% 100%,0 50%)}
.nl-cost.bad{color:var(--nl-red)}

/* ---------- layout & text ---------- */
.nl-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(104px,1fr));gap:10px}
.nl-grid.wide{grid-template-columns:repeat(auto-fill,minmax(180px,1fr))}.nl-grid.tight{grid-template-columns:repeat(auto-fill,minmax(76px,1fr));gap:6px}
.nl-scroll{overflow-y:auto;overflow-x:hidden;-webkit-overflow-scrolling:touch;overscroll-behavior:contain;touch-action:pan-y;scrollbar-width:thin;scrollbar-color:rgba(56,225,255,.4) transparent}
.nl-scroll::-webkit-scrollbar{width:5px}.nl-scroll::-webkit-scrollbar-thumb{background:rgba(56,225,255,.4);border-radius:3px}
.nl-title{margin:0;font:800 26px/1.05 var(--nl-font);letter-spacing:.06em;text-transform:uppercase;color:#fff;text-shadow:0 0 18px rgba(56,225,255,.45)}
.nl-title.sm{font-size:18px}
.nl-sub{margin:0;font:600 13px/1.3 var(--nl-body);color:var(--nl-dim);letter-spacing:.03em}
.nl-row{display:flex;align-items:center}.nl-col{display:flex;flex-direction:column}.nl-wrap{flex-wrap:wrap}.nl-gap{gap:8px}
.nl-center{display:flex;align-items:center;justify-content:center;text-align:center}.nl-spacer{flex:1}
.nl-muted{color:var(--nl-dim)}.nl-glow{text-shadow:0 0 12px currentColor}.nl-gold-text{color:var(--nl-gold)}.nl-cyan-text{color:var(--nl-cyan)}.nl-red-text{color:var(--nl-red)}
.nl-hide{display:none!important}
.nl-stars{color:var(--nl-gold);letter-spacing:1px;text-shadow:0 0 6px rgba(255,201,74,.6)}.nl-stars .off{color:#3b4660;text-shadow:none}
.nl-input{min-height:40px;padding:8px 12px;border:0;outline:0;color:var(--nl-text);background:rgba(0,0,0,.45);box-shadow:inset 0 0 0 1px rgba(80,200,255,.4);font:600 15px var(--nl-body)}
.nl-input:focus{box-shadow:inset 0 0 0 1px var(--nl-cyan),0 0 12px rgba(56,225,255,.3)}
.nl-range{-webkit-appearance:none;appearance:none;width:100%;height:28px;background:transparent}
.nl-range::-webkit-slider-runnable-track{height:6px;background:linear-gradient(90deg,var(--nl-cyan2),rgba(56,225,255,.15));border-radius:3px}
.nl-range::-moz-range-track{height:6px;background:rgba(56,225,255,.3);border-radius:3px}
.nl-range::-webkit-slider-thumb{-webkit-appearance:none;width:22px;height:22px;margin-top:-8px;background:#fff;border-radius:50%;box-shadow:0 0 0 3px var(--nl-cyan),0 0 10px var(--nl-cyan)}
.nl-range::-moz-range-thumb{width:20px;height:20px;background:#fff;border-radius:50%;border:3px solid var(--nl-cyan)}
.nl-toggle{position:relative;display:inline-block;width:52px;height:28px;flex:none;cursor:pointer}
.nl-toggle input{opacity:0;width:0;height:0}
.nl-toggle span{position:absolute;inset:0;border-radius:14px;background:#1e293b;box-shadow:inset 0 0 0 1px rgba(80,200,255,.35);transition:.2s}
.nl-toggle span::after{content:'';position:absolute;left:4px;top:4px;width:20px;height:20px;border-radius:50%;background:#8aa0bf;transition:.2s}
.nl-toggle input:checked+span{background:rgba(56,225,255,.35)}.nl-toggle input:checked+span::after{left:28px;background:#fff;box-shadow:0 0 10px var(--nl-cyan)}
.nl-seg{display:inline-flex;gap:3px;padding:3px;background:rgba(0,0,0,.4);clip-path:polygon(8px 0,100% 0,100% calc(100% - 8px),calc(100% - 8px) 100%,0 100%,0 8px)}
.nl-seg>button{min-height:36px;padding:6px 12px;border:0;cursor:pointer;color:var(--nl-dim);background:transparent;font:700 13px/1 var(--nl-font);letter-spacing:.06em;text-transform:uppercase}
.nl-seg>button.active{color:#021018;background:linear-gradient(180deg,#43e8ff,#0b9fd6)}

/* ---------- modal ---------- */
.nl-modal-back{position:absolute;inset:0;z-index:50;display:flex;align-items:center;justify-content:center;padding:calc(12px + var(--nl-st)) calc(12px + var(--nl-sr)) calc(12px + var(--nl-sb)) calc(12px + var(--nl-sl));
  background:radial-gradient(ellipse at center,rgba(5,12,30,.72),rgba(0,0,0,.88));backdrop-filter:blur(3px);-webkit-backdrop-filter:blur(3px);animation:nlFade .18s ease;pointer-events:auto}
.nl-modal-back.out{animation:nlFadeOut .16s ease forwards}
.nl-modal{display:flex;flex-direction:column;width:min(480px,100%);max-height:100%;animation:nlPop .26s cubic-bezier(.2,1.4,.4,1)}
.nl-modal.wide{width:min(760px,100%)}
.nl-modal-head{display:flex;align-items:center;gap:10px;padding:14px 16px 6px}
.nl-modal-head .nl-title{flex:1;font-size:21px}
.nl-modal-body{padding:8px 16px;overflow-y:auto;-webkit-overflow-scrolling:touch;flex:1 1 auto;min-height:0}
.nl-modal-foot{display:flex;flex-wrap:wrap;gap:8px;justify-content:flex-end;padding:10px 16px 16px}
.nl-modal-foot .nl-btn{flex:1 1 120px}

/* ---------- animations ---------- */
@keyframes nlFade{from{opacity:0}}
@keyframes nlFadeOut{to{opacity:0}}
@keyframes nlPop{from{transform:scale(.82);opacity:0}}
@keyframes nlPulse{50%{box-shadow:0 0 26px rgba(56,225,255,.75),inset 0 0 0 1px #fff;filter:brightness(1.2)}}
@keyframes nlShine{from{transform:translateX(-130%)}to{transform:translateX(130%)}}
.nl-pop{animation:nlPop .3s cubic-bezier(.2,1.4,.4,1) both}
.nl-pulse{animation:nlPulse 1.6s ease-in-out infinite}
.nl-shine{position:relative;overflow:hidden}
.nl-shine::after{content:'';position:absolute;inset:0;background:linear-gradient(110deg,transparent 35%,rgba(255,255,255,.28) 50%,transparent 65%);animation:nlShine 2.6s ease-in-out infinite;pointer-events:none}
@media (prefers-reduced-motion:reduce){#ui *{animation-duration:.01s!important;transition-duration:.01s!important}}
`;
