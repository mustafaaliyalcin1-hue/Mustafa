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
//   .nl-panel             angular clip-path glass panel, gradient edge + corner accents. .gold .flat (no inner gradient) .pad (padding)
//                         .nl-glass (adds backdrop blur on desktop pointers; never on phones)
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
  --nl-text:#eaf4ff; --nl-dim:#8fa5c4;
  --nl-font:'Rajdhani','Oswald','Barlow Condensed','Roboto Condensed','sans-serif-condensed','Avenir Next Condensed','Arial Narrow','Segoe UI',system-ui,sans-serif;
  --nl-body:'Rajdhani','Segoe UI','Roboto',system-ui,sans-serif;
  --nl-sl:env(safe-area-inset-left,0px); --nl-sr:env(safe-area-inset-right,0px); --nl-st:env(safe-area-inset-top,0px); --nl-sb:env(safe-area-inset-bottom,0px);
  --nl-tbh:54px; --nl-top:calc(var(--nl-tbh) + var(--nl-st)); --nl-cut:12px;
  /* v3 look: glass fills, edge gradients, glow + motion tokens */
  --nl-glass:linear-gradient(180deg,rgba(255,255,255,.07),rgba(255,255,255,0) 42px),radial-gradient(120% 90% at 0% 0%,rgba(56,225,255,.12),transparent 58%),linear-gradient(165deg,rgba(20,38,72,.93),rgba(7,12,27,.92) 56%,rgba(10,20,42,.94));
  --nl-edge:linear-gradient(150deg,rgba(150,238,255,.9),rgba(80,200,255,.32) 20%,rgba(60,130,210,.16) 58%,rgba(110,215,255,.5));
  --nl-edge-gold:linear-gradient(150deg,rgba(255,236,170,.95),rgba(255,201,74,.45) 22%,rgba(200,140,30,.2) 60%,rgba(255,214,110,.6));
  --nl-glow:0 0 18px rgba(56,225,255,.5);
  --nl-ease:cubic-bezier(.2,.9,.3,1.25);
  --nl-tap:44px;
}
#ui{font-family:var(--nl-body);color:var(--nl-text);font-size:15px;line-height:1.3;-webkit-font-smoothing:antialiased;-moz-osx-font-smoothing:grayscale;text-rendering:optimizeLegibility}
#ui *{box-sizing:border-box}
#ui ::selection{background:rgba(56,225,255,.35)}
#ui :focus{outline:none}
#ui :focus-visible{outline:2px solid rgba(160,240,255,.9);outline-offset:2px}
@media (max-height:420px){:root{--nl-tbh:46px}}

/* ---------- buttons ---------- */
.nl-btn{--c:var(--nl-cyan);--bc:56,225,255;position:relative;display:inline-flex;align-items:center;justify-content:center;gap:7px;min-height:44px;min-width:44px;
  padding:8px 18px;border:0;cursor:pointer;color:#eefaff;font:700 15px/1 var(--nl-font);letter-spacing:.08em;text-transform:uppercase;
  background:linear-gradient(180deg,rgba(255,255,255,.12),rgba(255,255,255,0) 52%),linear-gradient(180deg,rgba(var(--bc),.22),rgba(var(--bc),.06) 60%,rgba(var(--bc),.12));
  isolation:isolate;text-shadow:0 0 10px rgba(var(--bc),.45),0 1px 1px rgba(0,0,0,.5);
  clip-path:polygon(10px 0,100% 0,100% calc(100% - 10px),calc(100% - 10px) 100%,0 100%,0 10px);
  box-shadow:inset 0 0 0 1px rgba(var(--bc),.62),inset 0 1px 0 rgba(255,255,255,.28),inset 0 -2px 0 rgba(var(--bc),.32);
  transition:transform .14s var(--nl-ease),filter .18s,box-shadow .18s,background .2s,color .2s;-webkit-tap-highlight-color:transparent;touch-action:manipulation;user-select:none}
.nl-btn::before{content:'';position:absolute;right:0;bottom:0;width:14px;height:14px;z-index:-1;pointer-events:none;
  background:linear-gradient(135deg,transparent 50%,rgba(var(--bc),.85) 50%);opacity:.75}
.nl-btn::after{content:'';position:absolute;inset:0;background:linear-gradient(115deg,transparent 30%,rgba(255,255,255,.22) 50%,transparent 70%);
  transform:translateX(-120%);transition:transform .55s ease;pointer-events:none}
.nl-btn:hover::after{transform:translateX(120%)}
.nl-btn:hover{filter:brightness(1.16) saturate(1.1);transform:translateY(-1px)}
.nl-btn:active{transform:translateY(1px) scale(.965);filter:brightness(.92);transition-duration:.05s}
.nl-btn:focus-visible{outline:none;box-shadow:inset 0 0 0 2px #fff,inset 0 0 0 4px rgba(var(--bc),.6)}
.nl-btn.primary{--bc:67,232,255;color:#03131c;text-shadow:0 1px 0 rgba(255,255,255,.35);
  background:linear-gradient(180deg,rgba(255,255,255,.42),rgba(255,255,255,0) 48%),linear-gradient(180deg,#5cf0ff,#16b4e6 55%,#0a86bd);
  box-shadow:inset 0 0 0 1px rgba(255,255,255,.45),inset 0 1px 0 rgba(255,255,255,.8),inset 0 -3px 0 rgba(0,60,100,.35),0 0 18px rgba(56,225,255,.35)}
.nl-btn.gold{--bc:255,201,74;color:#221300;text-shadow:0 1px 0 rgba(255,255,255,.4);
  background:linear-gradient(180deg,rgba(255,255,255,.45),rgba(255,255,255,0) 48%),linear-gradient(180deg,#ffeaa0,#ffc94a 52%,#d9890c);
  box-shadow:inset 0 0 0 1px rgba(255,255,255,.5),inset 0 1px 0 rgba(255,255,255,.85),inset 0 -3px 0 rgba(110,60,0,.35),0 0 18px rgba(255,201,74,.35)}
.nl-btn.danger{--bc:255,90,105;color:#fff;text-shadow:0 1px 2px rgba(80,0,10,.6);
  background:linear-gradient(180deg,rgba(255,255,255,.3),rgba(255,255,255,0) 48%),linear-gradient(180deg,#ff7884,#e0283e 55%,#a5162a);
  box-shadow:inset 0 0 0 1px rgba(255,255,255,.35),inset 0 1px 0 rgba(255,255,255,.6),inset 0 -3px 0 rgba(80,0,10,.35)}
.nl-btn.primary::before,.nl-btn.gold::before,.nl-btn.danger::before{background:linear-gradient(135deg,transparent 50%,rgba(255,255,255,.55) 50%)}
.nl-btn.ghost{--bc:138,170,205;background:linear-gradient(180deg,rgba(255,255,255,.05),rgba(255,255,255,0));color:#d6e6f8;text-shadow:none;
  box-shadow:inset 0 0 0 1px rgba(150,180,215,.42)}
.nl-btn.ghost::before{opacity:.35}
.nl-btn.ghost:hover{--bc:56,225,255;color:#fff;box-shadow:inset 0 0 0 1px rgba(56,225,255,.7),inset 0 0 14px rgba(56,225,255,.14)}
.nl-btn.small{min-height:34px;padding:5px 12px;font-size:13px;gap:5px;clip-path:polygon(7px 0,100% 0,100% calc(100% - 7px),calc(100% - 7px) 100%,0 100%,0 7px)}
.nl-btn.small::before{width:10px;height:10px}
.nl-btn.big{min-height:58px;padding:10px 32px;font-size:20px;letter-spacing:.14em;gap:10px}
.nl-btn.big::before{width:18px;height:18px}
.nl-btn.block{display:flex;width:100%}
.nl-btn.icon{padding:0;width:44px}
.nl-btn.icon.small{width:34px}
.nl-btn.icon::before{display:none}
.nl-btn svg{width:20px;height:20px;flex:none;filter:drop-shadow(0 0 4px rgba(var(--bc),.35))}
.nl-btn.big svg{width:24px;height:24px}
.nl-btn[disabled],.nl-btn.disabled{filter:grayscale(.85) brightness(.6);cursor:not-allowed;pointer-events:none;transform:none}

/* ---------- panels & cards ---------- */
.nl-panel{position:relative;isolation:isolate;background:var(--nl-edge);color:var(--nl-text);
  clip-path:polygon(var(--nl-cut) 0,100% 0,100% calc(100% - var(--nl-cut)),calc(100% - var(--nl-cut)) 100%,0 100%,0 var(--nl-cut))}
.nl-panel::before{content:'';position:absolute;inset:1px;z-index:-1;background:var(--nl-glass);
  clip-path:polygon(calc(var(--nl-cut) - .5px) 0,100% 0,100% calc(100% - var(--nl-cut) + .5px),calc(100% - var(--nl-cut) + .5px) 100%,0 100%,0 calc(var(--nl-cut) - .5px))}
.nl-panel::after{content:'';position:absolute;inset:0;pointer-events:none;--ac:var(--nl-cyan);
  background:linear-gradient(90deg,var(--ac),rgba(56,225,255,0)) var(--nl-cut) 0/38% 2px no-repeat,
    linear-gradient(var(--ac),rgba(56,225,255,0)) 0 var(--nl-cut)/2px 22px no-repeat,
    linear-gradient(270deg,var(--ac),rgba(56,225,255,0)) calc(100% - var(--nl-cut)) 100%/18% 2px no-repeat;
  opacity:.9}
.nl-panel.gold{background:var(--nl-edge-gold)}
.nl-panel.gold::before{background:linear-gradient(180deg,rgba(255,240,200,.08),rgba(255,255,255,0) 42px),radial-gradient(120% 90% at 0% 0%,rgba(255,201,74,.14),transparent 58%),linear-gradient(165deg,rgba(44,34,16,.93),rgba(10,12,24,.93) 56%,rgba(14,20,38,.94))}
.nl-panel.gold::after{--ac:var(--nl-gold);background:linear-gradient(90deg,var(--ac),rgba(255,201,74,0)) var(--nl-cut) 0/38% 2px no-repeat,
    linear-gradient(var(--ac),rgba(255,201,74,0)) 0 var(--nl-cut)/2px 22px no-repeat,
    linear-gradient(270deg,var(--ac),rgba(255,201,74,0)) calc(100% - var(--nl-cut)) 100%/18% 2px no-repeat}
.nl-panel.flat::before{background:var(--nl-panel)}
.nl-panel.pad{padding:14px 16px}
.nl-card{position:relative;padding:8px;cursor:pointer;
  background:linear-gradient(180deg,rgba(255,255,255,.07),rgba(255,255,255,0) 34%),linear-gradient(170deg,rgba(28,48,86,.93),rgba(8,14,29,.95));
  box-shadow:inset 0 0 0 1px rgba(80,200,255,.32),inset 0 1px 0 rgba(255,255,255,.12);clip-path:polygon(9px 0,100% 0,100% calc(100% - 9px),calc(100% - 9px) 100%,0 100%,0 9px);
  transition:transform .16s var(--nl-ease),box-shadow .18s,filter .18s;-webkit-tap-highlight-color:transparent}
.nl-card:hover{box-shadow:inset 0 0 0 1px rgba(80,220,255,.8),inset 0 0 24px rgba(56,225,255,.15);filter:brightness(1.1);transform:translateY(-2px)}
.nl-card:active{transform:scale(.97);filter:brightness(.95);transition-duration:.05s}
.nl-card.selected{box-shadow:inset 0 0 0 2px var(--nl-cyan),inset 0 0 28px rgba(56,225,255,.32),inset 0 1px 0 rgba(255,255,255,.3)}
.nl-card.gold{box-shadow:inset 0 0 0 1px rgba(255,201,74,.75),inset 0 0 18px rgba(255,201,74,.12)}
.nl-card.locked{filter:grayscale(.9) brightness(.55)}
.nl-card.locked:hover{filter:grayscale(.75) brightness(.68)}
.nl-card.rar1{box-shadow:inset 0 0 0 1px #8aa0bf,inset 0 1px 0 rgba(255,255,255,.12)}.nl-card.rar2{box-shadow:inset 0 0 0 1px #3ee08f,inset 0 0 14px rgba(62,224,143,.12)}
.nl-card.rar3{box-shadow:inset 0 0 0 1px #38bdf8,inset 0 0 16px rgba(56,189,248,.16)}.nl-card.rar4{box-shadow:inset 0 0 0 1px #c084fc,inset 0 0 18px rgba(192,132,252,.24)}
.nl-card.rar5{box-shadow:inset 0 0 0 1px #ffc94a,inset 0 0 22px rgba(255,201,74,.28),inset 0 1px 0 rgba(255,240,190,.5)}
.nl-card.rar6{box-shadow:inset 0 0 0 1px #f43f5e,inset 0 0 24px rgba(244,63,94,.32),inset 0 0 0 2px rgba(255,201,74,.3)}

/* ---------- tabs ---------- */
.nl-tabs{display:flex;gap:5px;overflow-x:auto;scrollbar-width:none;flex:none}
.nl-tabs::-webkit-scrollbar{display:none}
.nl-tab{position:relative;flex:none;min-height:42px;padding:8px 18px;border:0;cursor:pointer;color:var(--nl-dim);
  background:linear-gradient(180deg,rgba(255,255,255,.06),rgba(255,255,255,0) 60%),rgba(14,26,52,.78);
  box-shadow:inset 0 0 0 1px rgba(80,200,255,.16);
  font:700 14px/1 var(--nl-font);letter-spacing:.1em;text-transform:uppercase;clip-path:polygon(8px 0,100% 0,calc(100% - 8px) 100%,0 100%);
  transition:color .18s,background .2s,box-shadow .2s,transform .12s;-webkit-tap-highlight-color:transparent}
.nl-tab::after{content:'';position:absolute;left:14%;right:14%;bottom:0;height:2px;background:var(--nl-cyan);box-shadow:0 0 8px var(--nl-cyan);transform:scaleX(0);transition:transform .25s var(--nl-ease)}
.nl-tab.active{color:#03131c;text-shadow:0 1px 0 rgba(255,255,255,.35);
  background:linear-gradient(180deg,rgba(255,255,255,.4),rgba(255,255,255,0) 50%),linear-gradient(180deg,#5cf0ff,#0b9fd6);
  box-shadow:inset 0 1px 0 rgba(255,255,255,.7),inset 0 -2px 0 rgba(0,60,100,.35)}
.nl-tab.active::after{background:#fff;transform:scaleX(1)}
.nl-tab:not(.active):hover{color:var(--nl-text);background:linear-gradient(180deg,rgba(255,255,255,.08),rgba(255,255,255,0) 60%),rgba(22,42,80,.85);box-shadow:inset 0 0 0 1px rgba(80,200,255,.4)}
.nl-tab:not(.active):hover::after{transform:scaleX(.6)}
.nl-tab:active{transform:scale(.97)}

/* ---------- badges, bars, costs ---------- */
.nl-badge{display:inline-flex;align-items:center;justify-content:center;min-width:18px;height:18px;padding:0 6px;border-radius:9px;
  font:800 11px/1 var(--nl-font);letter-spacing:.06em;background:linear-gradient(180deg,#38c4f5,var(--nl-cyan2));color:#fff;
  box-shadow:inset 0 1px 0 rgba(255,255,255,.35),0 1px 3px rgba(0,0,0,.4);text-shadow:0 1px 1px rgba(0,0,0,.3)}
.nl-badge.gold{background:linear-gradient(180deg,#ffe597,var(--nl-gold));color:#1d1100;text-shadow:none}.nl-badge.red{background:linear-gradient(180deg,#ff7380,#e32a40)}
.nl-badge.green{background:linear-gradient(180deg,#34d07a,#15803d)}.nl-badge.cyan{background:linear-gradient(180deg,#8df3ff,var(--nl-cyan));color:#021018;text-shadow:none}
.nl-badge.dot{position:absolute;top:4px;right:4px;min-width:0;width:11px;height:11px;padding:0;border-radius:50%;background:radial-gradient(circle at 35% 30%,#ffb3ba,var(--nl-red) 55%,#c01428);
  box-shadow:0 0 0 2px rgba(5,7,15,.9),0 0 10px var(--nl-red);animation:nlDot 1.4s ease-in-out infinite}
@keyframes nlDot{50%{transform:scale(1.25)}}
.nl-dot-anchor{position:relative}
.nl-bar{position:relative;height:12px;background:linear-gradient(180deg,rgba(0,0,0,.7),rgba(10,20,40,.6));box-shadow:inset 0 0 0 1px rgba(80,200,255,.3),inset 0 2px 3px rgba(0,0,0,.5);overflow:hidden;
  clip-path:polygon(4px 0,100% 0,calc(100% - 4px) 100%,0 100%)}
.nl-bar>.fill{position:relative;height:100%;width:0;background:linear-gradient(90deg,#0b9fd6,#43e8ff);box-shadow:0 0 10px rgba(56,225,255,.6);transition:width .35s ease}
.nl-bar>.fill::after{content:'';position:absolute;inset:0 0 45% 0;background:linear-gradient(180deg,rgba(255,255,255,.45),rgba(255,255,255,.05));pointer-events:none}
.nl-bar>.fill::before{content:'';position:absolute;right:0;top:0;bottom:0;width:3px;background:rgba(255,255,255,.85);box-shadow:0 0 6px #fff;pointer-events:none}
.nl-bar.gold>.fill{background:linear-gradient(90deg,#e59a12,#ffe08a);box-shadow:0 0 10px rgba(255,201,74,.55)}.nl-bar.red>.fill{background:linear-gradient(90deg,#c81e33,#ff6b78);box-shadow:0 0 10px rgba(255,77,94,.5)}
.nl-bar.green>.fill{background:linear-gradient(90deg,#15803d,#3ee08f);box-shadow:0 0 10px rgba(62,224,143,.5)}.nl-bar.violet>.fill{background:linear-gradient(90deg,#7c3aed,#c4b5fd);box-shadow:0 0 10px rgba(167,139,250,.5)}
.nl-bar.thin{height:6px}
.nl-bar.thin>.fill::before{width:2px}
.nl-bar>.label{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;font:700 11px/1 var(--nl-font);letter-spacing:.05em;text-shadow:0 1px 2px #000,0 0 4px #000}
.nl-cost{display:inline-flex;align-items:center;gap:6px;padding:3px 10px 3px 5px;font:700 14px/1.2 var(--nl-font);letter-spacing:.03em;white-space:nowrap;
  background:linear-gradient(180deg,rgba(255,255,255,.07),rgba(0,0,0,0)),rgba(0,0,0,.45);border-radius:12px;color:var(--nl-text);box-shadow:inset 0 0 0 1px rgba(255,255,255,.08)}
.nl-cost::before{content:'';width:15px;height:15px;flex:none}
.nl-cost.gold::before{border-radius:50%;background:radial-gradient(circle at 35% 30%,#fff3c0,#ffc94a 45%,#b86e00);box-shadow:0 0 6px rgba(255,201,74,.6),inset 0 0 0 1px rgba(120,70,0,.4)}
.nl-cost.crystal::before{background:linear-gradient(135deg,#e0f7ff,#38e1ff 40%,#8b5cf6);clip-path:polygon(50% 0,100% 40%,50% 100%,0 40%);filter:drop-shadow(0 0 4px #38e1ff)}
.nl-cost.energy::before{background:linear-gradient(180deg,#d9fff0,#3ee08f);clip-path:polygon(60% 0,10% 58%,45% 58%,35% 100%,90% 38%,55% 38%)}
.nl-cost.item::before{background:linear-gradient(135deg,#c4b5fd,#7c3aed);clip-path:polygon(25% 0,75% 0,100% 50%,75% 100%,25% 100%,0 50%)}
.nl-cost.bad{color:var(--nl-red);box-shadow:inset 0 0 0 1px rgba(255,77,94,.4)}

/* ---------- layout & text ---------- */
.nl-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(104px,1fr));gap:10px}
.nl-grid.wide{grid-template-columns:repeat(auto-fill,minmax(180px,1fr))}.nl-grid.tight{grid-template-columns:repeat(auto-fill,minmax(76px,1fr));gap:6px}
.nl-scroll{overflow-y:auto;overflow-x:hidden;-webkit-overflow-scrolling:touch;overscroll-behavior:contain;touch-action:pan-y;scrollbar-width:thin;scrollbar-color:rgba(56,225,255,.4) transparent}
.nl-scroll::-webkit-scrollbar{width:5px}.nl-scroll::-webkit-scrollbar-thumb{background:linear-gradient(180deg,rgba(56,225,255,.6),rgba(56,225,255,.25));border-radius:3px}
.nl-title{margin:0;font:800 26px/1.05 var(--nl-font);letter-spacing:.09em;text-transform:uppercase;color:#f6fcff;
  text-shadow:0 0 1px rgba(255,255,255,.5),0 0 16px rgba(56,225,255,.55),0 0 34px rgba(56,225,255,.2),0 2px 2px rgba(0,0,0,.55)}
.nl-title.sm{font-size:18px;letter-spacing:.08em}
.nl-sub{margin:0;font:600 13px/1.35 var(--nl-body);color:var(--nl-dim);letter-spacing:.04em}
.nl-row{display:flex;align-items:center}.nl-col{display:flex;flex-direction:column}.nl-wrap{flex-wrap:wrap}.nl-gap{gap:8px}
.nl-center{display:flex;align-items:center;justify-content:center;text-align:center}.nl-spacer{flex:1}
.nl-muted{color:var(--nl-dim)}.nl-glow{text-shadow:0 0 12px currentColor}.nl-gold-text{color:var(--nl-gold);text-shadow:0 0 10px rgba(255,201,74,.35)}.nl-cyan-text{color:var(--nl-cyan)}.nl-red-text{color:var(--nl-red)}
.nl-hide{display:none!important}
.nl-stars{color:var(--nl-gold);letter-spacing:1px;text-shadow:0 0 6px rgba(255,201,74,.6),0 1px 1px rgba(80,40,0,.8)}.nl-stars .off{color:#36425c;text-shadow:none}
.nl-input{min-height:42px;padding:8px 12px;border:0;outline:0;color:var(--nl-text);background:linear-gradient(180deg,rgba(0,0,0,.55),rgba(6,14,30,.5));
  box-shadow:inset 0 0 0 1px rgba(80,200,255,.38),inset 0 2px 4px rgba(0,0,0,.45);font:600 15px var(--nl-body);transition:box-shadow .18s}
.nl-input:focus{box-shadow:inset 0 0 0 1px var(--nl-cyan),inset 0 2px 4px rgba(0,0,0,.45),0 0 12px rgba(56,225,255,.3)}
.nl-input::placeholder{color:#5f7392}
.nl-range{-webkit-appearance:none;appearance:none;width:100%;height:32px;background:transparent;cursor:pointer}
.nl-range::-webkit-slider-runnable-track{height:6px;background:linear-gradient(90deg,var(--nl-cyan2),rgba(56,225,255,.15));border-radius:3px;box-shadow:inset 0 0 0 1px rgba(80,200,255,.25)}
.nl-range::-moz-range-track{height:6px;background:rgba(56,225,255,.3);border-radius:3px}
.nl-range::-webkit-slider-thumb{-webkit-appearance:none;width:22px;height:22px;margin-top:-8px;background:radial-gradient(circle at 40% 35%,#fff,#d7f6ff);border-radius:50%;box-shadow:0 0 0 3px var(--nl-cyan),0 0 12px var(--nl-cyan);transition:transform .12s}
.nl-range:active::-webkit-slider-thumb{transform:scale(1.15)}
.nl-range::-moz-range-thumb{width:20px;height:20px;background:#fff;border-radius:50%;border:3px solid var(--nl-cyan)}
.nl-toggle{position:relative;display:inline-block;width:52px;height:28px;flex:none;cursor:pointer}
.nl-toggle input{opacity:0;width:0;height:0}
.nl-toggle span{position:absolute;inset:0;border-radius:14px;background:linear-gradient(180deg,#0c1526,#1a2640);box-shadow:inset 0 0 0 1px rgba(80,200,255,.35),inset 0 2px 4px rgba(0,0,0,.5);transition:.22s}
.nl-toggle span::after{content:'';position:absolute;left:4px;top:4px;width:20px;height:20px;border-radius:50%;background:radial-gradient(circle at 40% 35%,#c4d2e6,#7f93b2);box-shadow:0 1px 3px rgba(0,0,0,.5);transition:.22s var(--nl-ease)}
.nl-toggle input:checked+span{background:linear-gradient(180deg,rgba(56,225,255,.55),rgba(14,165,233,.4));box-shadow:inset 0 0 0 1px rgba(120,235,255,.8),0 0 12px rgba(56,225,255,.35)}
.nl-toggle input:checked+span::after{left:28px;background:radial-gradient(circle at 40% 35%,#fff,#dff8ff);box-shadow:0 0 10px var(--nl-cyan),0 1px 3px rgba(0,0,0,.4)}
.nl-toggle input:focus-visible+span{outline:2px solid rgba(160,240,255,.9);outline-offset:2px}
.nl-seg{display:inline-flex;gap:3px;padding:3px;background:linear-gradient(180deg,rgba(0,0,0,.5),rgba(8,16,32,.5));box-shadow:inset 0 0 0 1px rgba(80,200,255,.18);
  clip-path:polygon(8px 0,100% 0,100% calc(100% - 8px),calc(100% - 8px) 100%,0 100%,0 8px)}
.nl-seg>button{min-height:38px;padding:6px 13px;border:0;cursor:pointer;color:var(--nl-dim);background:transparent;font:700 13px/1 var(--nl-font);letter-spacing:.08em;text-transform:uppercase;
  transition:color .15s,background .2s;-webkit-tap-highlight-color:transparent}
.nl-seg>button:not(.active):hover{color:var(--nl-text);background:rgba(56,225,255,.1)}
.nl-seg>button.active{color:#03131c;background:linear-gradient(180deg,rgba(255,255,255,.4),rgba(255,255,255,0) 50%),linear-gradient(180deg,#5cf0ff,#0b9fd6);box-shadow:inset 0 1px 0 rgba(255,255,255,.7)}

/* ---------- modal ---------- */
.nl-modal-back{position:absolute;inset:0;z-index:50;display:flex;align-items:center;justify-content:center;padding:calc(12px + var(--nl-st)) calc(12px + var(--nl-sr)) calc(12px + var(--nl-sb)) calc(12px + var(--nl-sl));
  background:radial-gradient(ellipse at center,rgba(6,16,38,.7),rgba(0,0,0,.9));backdrop-filter:blur(4px);-webkit-backdrop-filter:blur(4px);animation:nlFade .18s ease;pointer-events:auto}
.nl-modal-back.out{animation:nlFadeOut .16s ease forwards}
.nl-modal{display:flex;flex-direction:column;width:min(480px,100%);max-height:100%;animation:nlPop .3s cubic-bezier(.2,1.35,.4,1)}
.nl-modal.wide{width:min(760px,100%)}
.nl-modal-head{position:relative;display:flex;align-items:center;gap:10px;padding:15px 16px 10px}
.nl-modal-head::after{content:'';position:absolute;left:16px;right:16px;bottom:0;height:1px;background:linear-gradient(90deg,rgba(56,225,255,.65),rgba(56,225,255,.12) 60%,transparent)}
.nl-modal.gold .nl-modal-head::after{background:linear-gradient(90deg,rgba(255,201,74,.7),rgba(255,201,74,.12) 60%,transparent)}
.nl-modal-head .nl-title{flex:1;font-size:21px}
.nl-modal-body{padding:12px 16px 8px;overflow-y:auto;-webkit-overflow-scrolling:touch;flex:1 1 auto;min-height:0}
.nl-modal-foot{display:flex;flex-wrap:wrap;gap:8px;justify-content:flex-end;padding:10px 16px 16px}
.nl-modal-foot .nl-btn{flex:1 1 120px}

/* ---------- glass (desktop pointers only: blur over a live WebGL canvas is too costly on phones) ---------- */
@media (hover:hover) and (pointer:fine){
  .nl-modal.nl-panel,.nl-panel.nl-glass{backdrop-filter:blur(10px) saturate(1.25);-webkit-backdrop-filter:blur(10px) saturate(1.25)}
}

/* ---------- phones: bigger tap targets ---------- */
@media (pointer:coarse){
  .nl-btn.small{min-height:40px}
  .nl-btn.icon.small{width:40px}
  .nl-tab{min-height:44px}
  .nl-seg>button{min-height:42px}
  .nl-btn:hover,.nl-card:hover{transform:none}
  .nl-btn:hover::after{transform:translateX(-120%)}
  .nl-btn:active::after{transform:translateX(120%);transition-duration:.35s}
}

/* ---------- animations ---------- */
@keyframes nlFade{from{opacity:0}}
@keyframes nlFadeOut{to{opacity:0}}
@keyframes nlPop{from{transform:scale(.84) translateY(10px);opacity:0}}
@keyframes nlPulse{50%{box-shadow:0 0 26px rgba(56,225,255,.75),inset 0 0 0 1px #fff;filter:brightness(1.2)}}
@keyframes nlShine{from{transform:translateX(-130%)}to{transform:translateX(130%)}}
.nl-pop{animation:nlPop .3s cubic-bezier(.2,1.4,.4,1) both}
.nl-pulse{animation:nlPulse 1.6s ease-in-out infinite}
.nl-shine{position:relative;overflow:hidden}
.nl-shine::after{content:'';position:absolute;inset:0;background:linear-gradient(110deg,transparent 35%,rgba(255,255,255,.28) 50%,transparent 65%);animation:nlShine 2.6s ease-in-out infinite;pointer-events:none}
@media (prefers-reduced-motion:reduce){#ui *{animation-duration:.01s!important;transition-duration:.01s!important}}
`;
