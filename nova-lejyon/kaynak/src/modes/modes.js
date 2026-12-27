// NOVA LEJYON — game modes (agent "modes").
// Screens registered with the shell: 'story', 'worldboss', 'tower', 'arena', 'multiverse', 'daily'.
// Exports: MODES, modeUnlocked(id), modeLockText(id), runBattle(opts), playStage(stageId), playDialogue(lines, opts),
//          stageStars(id), stageUnlocked(id), chapterUnlocked(n), CSS.
// Run flow: pickTeam → energy → startBattle → settle (save + rewards) → showResults → retry/next/back.
import { getS, save } from '../core/save.js';
import { emit, on } from '../core/events.js';
import { fmt, dayKey, hashStr, clamp } from '../core/util.js';
import { injectCSS, h } from '../ui/dom.js';
import { ROSTER } from '../data/roster.js';
import { FACTIONS } from '../data/factions.js';
import * as HD from '../data/heroes.js';
import * as D from '../data/story.js';
import * as Shell from '../ui/shell.js';
import * as Meta from '../ui/meta.js';
import * as Battle from '../combat/battle.js';
import * as P from '../meta/progression.js';
import * as Por from '../ui/portraits.js';
import * as Au from '../audio/audio.js';
import * as En from '../models/enemies.js';
import * as Ar from '../models/arenas.js';

// ================================================================== CSS
export const CSS = `
.nlm{position:absolute;inset:0;overflow-y:auto;overflow-x:hidden;-webkit-overflow-scrolling:touch;padding:calc(var(--nl-top,54px) + 8px) calc(12px + var(--nl-sr,0px)) calc(16px + var(--nl-sb,0px)) calc(12px + var(--nl-sl,0px));
  color:var(--nl-text,#eaf4ff);font-family:var(--nl-body,system-ui,sans-serif);background:linear-gradient(180deg,rgba(3,6,14,.55),rgba(3,6,14,.82))}
body.nl-battle .nl-screen,body.nl-battle .nlm{visibility:hidden}
.nlm *{box-sizing:border-box}
.nlm-head{display:flex;align-items:flex-end;gap:12px;flex-wrap:wrap;margin:2px 0 10px}
.nlm-h1{font:800 26px/1 var(--nl-font,sans-serif);letter-spacing:.06em;text-transform:uppercase;margin:0;text-shadow:0 0 14px rgba(56,225,255,.45)}
.nlm-h1 small{display:block;font:600 12px/1.4 var(--nl-body,sans-serif);letter-spacing:.12em;color:var(--nl-cyan,#38e1ff);text-shadow:none}
.nlm-sp{flex:1}
.nlm-p{position:relative;background:linear-gradient(160deg,rgba(16,30,58,.92),rgba(7,13,28,.9));padding:12px 14px;
  clip-path:polygon(12px 0,100% 0,100% calc(100% - 12px),calc(100% - 12px) 100%,0 100%,0 12px);box-shadow:inset 0 0 0 1px rgba(80,200,255,.35)}
.nlm-p.gold{box-shadow:inset 0 0 0 1px rgba(255,201,74,.55)}
.nlm-p h3{margin:0 0 8px;font:800 16px/1.1 var(--nl-font,sans-serif);letter-spacing:.08em;text-transform:uppercase;color:var(--nl-cyan,#38e1ff)}
.nlm-dim{color:var(--nl-dim,#8aa0bf);font-size:13px}
.nlm-row{display:flex;align-items:center;gap:8px;flex-wrap:wrap}
.nlm-col{display:flex;flex-direction:column;gap:10px;min-width:0}
.nlm-btn{--c:#38e1ff;display:inline-flex;align-items:center;justify-content:center;gap:6px;min-height:44px;min-width:44px;padding:8px 16px;border:0;cursor:pointer;
  color:var(--nl-text,#eaf4ff);font:800 15px/1 var(--nl-font,sans-serif);letter-spacing:.06em;text-transform:uppercase;background:linear-gradient(180deg,rgba(56,225,255,.18),rgba(56,225,255,.05));
  clip-path:polygon(10px 0,100% 0,100% calc(100% - 10px),calc(100% - 10px) 100%,0 100%,0 10px);box-shadow:inset 0 0 0 1px rgba(56,225,255,.55);touch-action:manipulation;-webkit-tap-highlight-color:transparent;transition:transform .08s,filter .15s}
.nlm-btn:active{transform:scale(.96)}.nlm-btn:hover{filter:brightness(1.15)}
.nlm-btn.primary{background:linear-gradient(180deg,#43e8ff,#0b9fd6);color:#021018}
.nlm-btn.gold{background:linear-gradient(180deg,#ffe08a,#e59a12);color:#1d1100}
.nlm-btn.ghost{background:transparent;box-shadow:inset 0 0 0 1px rgba(138,160,191,.5)}
.nlm-btn.small{min-height:36px;padding:6px 12px;font-size:13px}
.nlm-btn.big{min-height:54px;font-size:19px;padding:10px 26px}
.nlm-btn[disabled]{filter:grayscale(1) brightness(.6);cursor:not-allowed}
.nlm-chip{display:inline-flex;align-items:center;gap:4px;padding:3px 9px;border-radius:999px;background:rgba(255,255,255,.07);font-weight:700;font-size:13px;white-space:nowrap}
.nlm-chip.cy{background:rgba(56,225,255,.14);color:#9ff0ff}.nlm-chip.go{background:rgba(255,201,74,.16);color:#ffe08a}.nlm-chip.rd{background:rgba(255,77,94,.18);color:#ffb3ba}.nlm-chip.vi{background:rgba(167,139,250,.2);color:#d9ccff}
.nlm-stars{color:#ffc94a;letter-spacing:1px;font-size:14px;text-shadow:0 0 6px rgba(255,201,74,.6)}.nlm-stars .off{color:#3a4660;text-shadow:none}
.nlm-art{width:52px;height:52px;flex:none;overflow:hidden;border-radius:6px;background:#0b1428;display:flex;align-items:center;justify-content:center;font:800 18px var(--nl-font,sans-serif);box-shadow:inset 0 0 0 1px rgba(80,200,255,.35)}
.nlm-art img,.nlm-art svg{width:100%;height:100%;display:block;object-fit:cover}
.nlm-art.sm{width:38px;height:38px;font-size:14px}.nlm-art.lg{width:88px;height:88px;font-size:28px}.nlm-art.xl{width:120px;height:120px;font-size:36px}
.nlm-ens{display:flex;gap:8px;flex-wrap:wrap}
.nlm-en{display:flex;flex-direction:column;align-items:center;gap:3px;width:64px;font-size:11px;text-align:center;line-height:1.1}
.nlm-en.boss .nlm-art{box-shadow:inset 0 0 0 2px #ff4d5e,0 0 10px rgba(255,77,94,.5)}
.nlm-tabs{display:flex;gap:6px;overflow-x:auto;padding-bottom:4px;scrollbar-width:thin}
.nlm-tab{flex:none;min-width:120px;min-height:52px;padding:6px 12px;text-align:left;border:0;cursor:pointer;color:var(--nl-text,#eaf4ff);background:rgba(16,28,54,.8);
  clip-path:polygon(8px 0,100% 0,100% calc(100% - 8px),calc(100% - 8px) 100%,0 100%,0 8px);box-shadow:inset 0 0 0 1px rgba(80,200,255,.25);font-family:var(--nl-body,sans-serif)}
.nlm-tab b{display:block;font:800 14px/1.1 var(--nl-font,sans-serif);letter-spacing:.05em;text-transform:uppercase}
.nlm-tab span{font-size:12px;color:var(--nl-dim,#8aa0bf)}
.nlm-tab.on{background:linear-gradient(180deg,rgba(56,225,255,.3),rgba(14,165,233,.12));box-shadow:inset 0 0 0 1px #38e1ff,0 0 14px rgba(56,225,255,.25)}
.nlm-tab.lock{opacity:.55}
.nlm-story{display:grid;grid-template-columns:minmax(0,1.6fr) minmax(280px,1fr);gap:12px;margin-top:10px}
@media (max-width:820px) and (orientation:portrait){.nlm-story{grid-template-columns:1fr}}
@media (max-width:640px){.nlm-story{grid-template-columns:1fr}}
.nlm-mapwrap{overflow-x:auto;overflow-y:hidden;scrollbar-width:thin;margin:0 -6px;padding:0 6px}
.nlm-map{position:relative;width:100%;min-width:560px;aspect-ratio:800/280}
.nlm-map svg{position:absolute;inset:0;width:100%;height:100%}
.nlm-node{position:absolute;transform:translate(-50%,-50%);width:58px;height:58px;border:0;cursor:pointer;display:flex;flex-direction:column;align-items:center;justify-content:center;
  font:800 17px/1 var(--nl-font,sans-serif);color:#eaf4ff;background:radial-gradient(circle at 50% 35%,#1d3a66,#0a1430);clip-path:polygon(50% 0,100% 25%,100% 75%,50% 100%,0 75%,0 25%);
  box-shadow:inset 0 0 0 2px rgba(56,225,255,.6);transition:transform .12s;padding:0}
.nlm-node:active{transform:translate(-50%,-50%) scale(.93)}
.nlm-node.boss{width:72px;height:72px;background:radial-gradient(circle at 50% 35%,#6b1a2a,#260812);box-shadow:inset 0 0 0 2px #ff4d5e}
.nlm-node.done{background:radial-gradient(circle at 50% 35%,#1d5a66,#082630)}
.nlm-node.lock{filter:grayscale(1) brightness(.5);cursor:not-allowed}
.nlm-node.sel{transform:translate(-50%,-50%) scale(1.14);box-shadow:inset 0 0 0 3px #ffc94a;filter:drop-shadow(0 0 10px rgba(255,201,74,.7))}
.nlm-node .st{font-size:10px;color:#ffc94a;letter-spacing:0;margin-top:2px}
.nlm-node .bk{font-size:9px;letter-spacing:.08em;color:#ffb3ba;margin-top:1px}
.nlm-cap{position:absolute;transform:translate(-50%,0);font-size:11px;color:var(--nl-dim,#8aa0bf);white-space:nowrap;pointer-events:none;text-align:center}
.nlm-info .nlm-name{font:800 22px/1.05 var(--nl-font,sans-serif);letter-spacing:.04em;text-transform:uppercase}
.nlm-kv{display:grid;grid-template-columns:auto 1fr;gap:4px 10px;font-size:13px}.nlm-kv b{color:var(--nl-dim,#8aa0bf);font-weight:600}
.nlm-conds{margin:0;padding:0;list-style:none;font-size:13px;display:flex;flex-direction:column;gap:3px}
.nlm-conds li.ok{color:#ffe08a}.nlm-conds li:not(.ok){color:var(--nl-dim,#8aa0bf)}
.nlm-chests{display:flex;gap:8px;flex-wrap:wrap;align-items:center}
.nlm-chest{display:flex;align-items:center;gap:6px;padding:6px 10px;border-radius:6px;background:rgba(255,255,255,.05);font-size:13px;min-height:44px;border:0;color:inherit;cursor:pointer}
.nlm-chest.ready{background:rgba(255,201,74,.18);box-shadow:0 0 12px rgba(255,201,74,.35);animation:nlmPulse 1.4s infinite}
.nlm-chest.got{opacity:.5}
@keyframes nlmPulse{50%{box-shadow:0 0 22px rgba(255,201,74,.7)}}
.nlm-lock{max-width:520px;margin:12vh auto 0;text-align:center}
.nlm-lock .ic{font-size:54px;filter:drop-shadow(0 0 12px rgba(56,225,255,.5))}
.nlm-table{width:100%;border-collapse:collapse;font-size:13px}
.nlm-table th{text-align:left;color:var(--nl-dim,#8aa0bf);font-weight:700;padding:4px 6px;border-bottom:1px solid rgba(80,200,255,.25)}
.nlm-table td{padding:6px;border-bottom:1px solid rgba(255,255,255,.06);vertical-align:middle}
.nlm-table tr.hit td{background:rgba(255,201,74,.1)}.nlm-table tr.hit td:first-child{box-shadow:inset 3px 0 0 #ffc94a}
.nlm-grid2{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,300px),1fr));gap:12px}
.nlm-cards{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,230px),1fr));gap:10px}
.nlm-card{position:relative;text-align:left;border:0;color:inherit;cursor:pointer;padding:12px;background:linear-gradient(160deg,rgba(20,36,68,.92),rgba(8,14,30,.92));font-family:inherit;
  clip-path:polygon(10px 0,100% 0,100% calc(100% - 10px),calc(100% - 10px) 100%,0 100%,0 10px);box-shadow:inset 0 0 0 1px var(--cc,rgba(80,200,255,.35));display:flex;flex-direction:column;gap:6px;min-height:44px}
.nlm-card.on{box-shadow:inset 0 0 0 2px var(--cc,#38e1ff),0 0 16px rgba(56,225,255,.25)}
.nlm-card.lock{filter:grayscale(.85) brightness(.6)}
.nlm-card .t{font:800 17px/1.1 var(--nl-font,sans-serif);letter-spacing:.04em;text-transform:uppercase}
.nlm-big{font:800 64px/1 var(--nl-font,sans-serif);color:#ffc94a;text-shadow:0 0 22px rgba(255,201,74,.55)}
.nlm-floors{display:flex;flex-direction:column-reverse;gap:6px}
.nlm-floor{display:flex;align-items:center;gap:10px;padding:8px 10px;background:rgba(255,255,255,.04);border-left:3px solid rgba(80,200,255,.5);font-size:13px}
.nlm-floor.cur{background:rgba(56,225,255,.12);border-left-color:#38e1ff}
.nlm-floor.ms{border-left-color:#ffc94a}.nlm-floor.bs{border-left-color:#ff4d5e}
.nlm-floor b{font:800 18px var(--nl-font,sans-serif);min-width:62px}
.nlm-badge{display:inline-flex;align-items:center;justify-content:center;padding:6px 14px;font:800 18px var(--nl-font,sans-serif);letter-spacing:.1em;text-transform:uppercase;color:#05070f;
  clip-path:polygon(10px 0,100% 0,calc(100% - 10px) 100%,0 100%)}
.nlm-team{display:flex;gap:6px}
.nlm-seg{display:flex;gap:4px;flex-wrap:wrap}
.nlm-seg button{min-height:40px}
.nlm-picks{display:flex;gap:8px;flex-wrap:wrap}
.nlm-pick{display:flex;flex-direction:column;align-items:center;gap:3px;padding:6px;border:0;border-radius:8px;background:rgba(255,255,255,.05);color:inherit;cursor:pointer;font-size:11px;width:76px}
.nlm-pick.on{background:rgba(167,139,250,.25);box-shadow:inset 0 0 0 2px #a78bfa}
.nlm-bar{height:8px;border-radius:4px;background:rgba(255,255,255,.08);overflow:hidden}.nlm-bar i{display:block;height:100%;background:linear-gradient(90deg,#38e1ff,#a78bfa)}
/* dialogue */
.nlm-dlg{position:fixed;inset:0;z-index:900;display:flex;flex-direction:column;justify-content:flex-end;background:linear-gradient(180deg,rgba(2,4,10,.25),rgba(2,4,10,.92) 70%);
  padding:0 calc(12px + env(safe-area-inset-right,0px)) calc(14px + env(safe-area-inset-bottom,0px)) calc(12px + env(safe-area-inset-left,0px));cursor:pointer;animation:nlmFade .3s;font-family:var(--nl-body,system-ui,sans-serif);color:#eaf4ff;user-select:none}
@keyframes nlmFade{from{opacity:0}}
.nlm-dlg-top{position:absolute;top:calc(12px + env(safe-area-inset-top,0px));left:14px;right:14px;display:flex;align-items:center;gap:10px}
.nlm-dlg-title{font:800 18px var(--nl-font,sans-serif);letter-spacing:.12em;text-transform:uppercase;color:#38e1ff;text-shadow:0 0 12px rgba(56,225,255,.6)}
.nlm-dlg-stage{display:flex;align-items:flex-end;justify-content:space-between;gap:12px;min-height:40vh}
.nlm-dlg-por{width:min(34vw,240px);height:min(34vw,240px);transition:opacity .25s,transform .25s;opacity:.25;transform:scale(.92);filter:grayscale(.6)}
.nlm-dlg-por.on{opacity:1;transform:scale(1);filter:none}
.nlm-dlg-por .nlm-art{width:100%;height:100%;font-size:60px;border-radius:12px}
.nlm-dlg-box{position:relative;margin-top:-10px;background:linear-gradient(160deg,rgba(14,28,56,.97),rgba(6,10,22,.97));padding:14px 18px 18px;min-height:110px;
  clip-path:polygon(16px 0,100% 0,100% calc(100% - 16px),calc(100% - 16px) 100%,0 100%,0 16px);box-shadow:inset 0 0 0 1px rgba(80,200,255,.55)}
.nlm-dlg-box.villain{box-shadow:inset 0 0 0 1px rgba(255,77,94,.65)}
.nlm-dlg-name{font:800 17px var(--nl-font,sans-serif);letter-spacing:.1em;text-transform:uppercase;color:#ffc94a;margin-bottom:6px}
.nlm-dlg-box.villain .nlm-dlg-name{color:#ff6b78}
.nlm-dlg-box.narr{text-align:center;font-style:italic}.nlm-dlg-box.narr .nlm-dlg-name{color:#8aa0bf}
.nlm-dlg-text{font-size:17px;line-height:1.45;min-height:50px}
.nlm-dlg-next{position:absolute;right:18px;bottom:8px;font-size:12px;color:#8aa0bf;animation:nlmBlink 1s infinite}
@keyframes nlmBlink{50%{opacity:.3}}
@media (max-height:460px){.nlm-dlg-stage{min-height:30vh}.nlm-dlg-por{width:min(24vw,150px);height:min(24vw,150px)}.nlm-dlg-text{font-size:15px}.nlm-big{font-size:46px}}
`;

// ================================================================== helpers
const hasDOM = () => typeof document !== 'undefined';
const sfx = (n, o) => { try { Au.audio?.play?.(n, o); } catch (e) { /* no audio */ } };
const toast = (t) => { if (Shell.toast) Shell.toast(t); else console.log('[toast]', t); };
const go = (name, params, o) => { if (Shell.go) Shell.go(name, params || {}, o || {}); };
const ROST = Object.fromEntries(ROSTER.map(r => [r.id, r]));
const HERO = () => HD.HERO || {};
const heroName = (id) => HERO()[id]?.name || ROST[id]?.name || id;
const enemyName = (id) => En.ENEMIES?.[id]?.name || D.ENEMY_NAMES[id] || id;
const arenaName = (id) => Ar.ARENAS?.[id]?.name || D.ARENA_NAMES[id] || id;
const stars = (n, max = 3) => { const s = h('span', { class: 'nlm-stars' }); for (let i = 0; i < max; i++) s.appendChild(h('span', { class: i < n ? '' : 'off' }, '★')); return s; };
const initials = (name) => String(name || '?').split(/[\s-]+/).filter(Boolean).slice(0, 2).map(w => w[0]).join('').toUpperCase();
function artEl(src, label, cls = '', color = '#38e1ff') {
  const d = h('div', { class: 'nlm-art ' + cls });
  if (typeof src === 'string' && src) {
    if (src.trim().startsWith('<')) d.innerHTML = src;
    else d.appendChild(h('img', { src, alt: label || '', draggable: 'false' }));
  } else { d.textContent = initials(label); d.style.color = color; d.style.background = `radial-gradient(circle at 50% 30%, ${color}33, #0b1428 70%)`; }
  return d;
}
function heroArt(id, cls) {
  let src = null; try { src = Por.portrait?.(id, getS().heroes?.[id]?.costume); } catch (e) { src = null; }
  return artEl(src, heroName(id), cls, FACTIONS[ROST[id]?.faction]?.color || '#38e1ff');
}
function enemyArt(id, cls) {
  let src = null; try { src = Por.enemyPortrait?.(id); } catch (e) { src = null; }
  return artEl(src, enemyName(id), cls, id.startsWith('b_') ? '#ff4d5e' : id.startsWith('e_') ? '#ffc94a' : '#8aa0bf');
}
function describe(rw) {
  try { if (P.describeRewards) return P.describeRewards(rw); } catch (e) { /* fallthrough */ }
  const out = [];
  if (rw?.gold) out.push({ icon: '🪙', name: 'Altın', amount: rw.gold });
  if (rw?.crystals) out.push({ icon: '💎', name: 'Kristal', amount: rw.crystals });
  for (const [id, n] of Object.entries(rw?.items || {})) out.push({ icon: '📦', name: id, amount: n });
  for (const [id, n] of Object.entries(rw?.shards || {})) out.push({ icon: '🧩', name: heroName(id) + ' Parçası', amount: n });
  return out;
}
function rewardChips(rw) {
  return h('div', { class: 'nlm-row' }, describe(rw).map(d => h('span', { class: 'nlm-chip', title: d.name }, `${d.icon} ${fmt(d.amount)}`, d.kind === 'shards' || d.kind === 'items' ? h('span', { class: 'nlm-dim', style: 'font-weight:600' }, ' ' + d.name) : null)));
}
function merge(...list) {
  if (P.mergeRewards) return P.mergeRewards(...list);
  const out = {};
  for (const rw of list) { if (!rw) continue; for (const k of ['gold', 'crystals', 'energy', 'xp']) if (rw[k]) out[k] = (out[k] || 0) + rw[k];
    for (const k of ['shards', 'items']) if (rw[k]) { out[k] ||= {}; for (const [id, n] of Object.entries(rw[k])) out[k][id] = (out[k][id] || 0) + n; } }
  return out;
}
const grantRw = (rw) => (P.grant ? P.grant(rw) : rw);
const energy = () => { try { return P.energyNow ? P.energyNow() : (getS().energy ?? 0); } catch (e) { return getS().energy ?? 0; } };
function noEnergy(n) {
  sfx('ui_error');
  if (Shell.modal) {
    Shell.modal({ title: 'Yetersiz Enerji', html: `<p>Bu savaş için <b>${n} enerji</b> gerekiyor. Şu an <b>${energy()}</b> enerjin var.</p><p class="nlm-dim">Enerji her 3 dakikada 1 dolar. Mağazadan veya envanterdeki Enerji İçeceği ile doldurabilirsin.</p>`,
      buttons: [{ text: 'Kapat' }, { text: 'Envanter', onClick: () => go('inventory') }, { text: 'Mağaza', primary: true, onClick: () => go('shop') }] });
  } else toast(`Yetersiz enerji (${energy()}/${n})`);
}
const popRewards = async (rw) => { if (Shell.rewardPopup) await Shell.rewardPopup(rw); else toast('Ödüller alındı'); };
function cleared() { const s = getS(); s.story ||= { cleared: {} }; s.story.cleared ||= {}; s.story.chests ||= {}; return s.story; }
export function stageStars(id) { return cleared().cleared[id] || 0; }
export function chapterUnlocked(n) { return n <= 1 || stageStars(`${n - 1}-8`) > 0; }
export function stageUnlocked(id) { const p = D.prevStageId(id); return !p || stageStars(p) > 0; }
const flags = () => { const s = getS(); s.flags ||= {}; return s.flags; };
/** Team snapshot: average level & stars of the current team (or best unlocked). */
function teamInfo() {
  const s = getS(); let ids = (s.team || []).filter(id => s.heroes?.[id]?.unlocked);
  if (!ids.length) ids = Object.keys(s.heroes || {}).filter(id => s.heroes[id].unlocked).slice(0, 3);
  if (!ids.length) return { level: 1, stars: 1, ids: [] };
  const lv = ids.reduce((a, id) => a + (s.heroes[id].level || 1), 0) / ids.length;
  const st = ids.reduce((a, id) => a + (s.heroes[id].stars || 1), 0) / ids.length;
  return { level: lv, stars: st, ids };
}
function recPower(level) {
  const st = clamp(1 + Math.floor(level / 14), 1, 6), tier = level > 60 ? 3 : level > 50 ? 2 : 1;
  try { const p = P.heroStatsAt?.('sancak', level, st, tier)?.power; return p ? Math.round(p * 3 * 0.8) : 0; } catch (e) { return 0; }
}
function enemyIds(waves) {
  const out = []; const add = (id) => { if (id && !out.includes(id)) out.push(id); };
  for (const w of waves || []) { for (const e of w.enemies || []) add(e.id); if (w.boss) add(w.boss.id); }
  return out.sort((a, b) => (a[0] === 'b') - (b[0] === 'b') || (a[0] === 'e') - (b[0] === 'e'));
}
function enemyRow(waves) {
  return h('div', { class: 'nlm-ens' }, enemyIds(waves).map(id => h('div', { class: 'nlm-en' + (id.startsWith('b_') ? ' boss' : '') }, enemyArt(id, 'sm'), h('span', null, enemyName(id)))));
}
const randInt = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
let liveTimer = null;
function clearLive() { if (liveTimer) { clearInterval(liveTimer); liveTimer = null; } }

// ================================================================== MODES (unlock rules)
export const MODES = [
  { id: 'story', name: 'Hikâye', icon: '📖', screen: 'story', req: null, desc: '6 bölüm, 48 aşama: Karanlık Konsey\'i durdur.' },
  { id: 'daily', name: 'Günlük Operasyonlar', icon: '📅', screen: 'daily', req: '1-2', desc: 'Güne özel altın, biyo-çip, kitap ve parça koşuları.' },
  { id: 'tower', name: 'Sonsuz Kule', icon: '🗼', screen: 'tower', req: '1-4', desc: 'Her kat daha zor. 5 katta bir ödül sandığı.' },
  { id: 'worldboss', name: 'Dünya Bossu', icon: '🐉', screen: 'worldboss', req: '1-8', desc: 'Her gün farklı boss, 3 deneme, hasara göre ödül.' },
  { id: 'arena', name: 'Arena', icon: '⚔️', screen: 'arena', req: '1-6', desc: 'Rakip komutanların takımlarıyla dövüş, ligde yüksel.' },
  { id: 'multiverse', name: 'Çoklu Evren Savaşları', icon: '🌀', screen: 'multiverse', req: '2-4', desc: 'Kuralları bozuk yarıklar, nadir kahraman parçaları.' },
];
const MODE = Object.fromEntries(MODES.map(m => [m.id, m]));
export function modeUnlocked(id) { const m = MODE[id]; return !!m && (!m.req || stageStars(m.req) > 0); }
export function modeLockText(id) { const m = MODE[id]; if (!m || !m.req) return ''; const st = D.STAGE[m.req]; return `Hikâye ${m.req} "${st?.name || ''}" aşamasını tamamlayınca açılır.`; }
function lockScreen(root, id) {
  const m = MODE[id];
  root.replaceChildren(h('div', { class: 'nlm-lock nlm-p' }, h('div', { class: 'ic' }, '🔒'), h('h2', { class: 'nlm-h1', style: 'margin:8px 0' }, m.name),
    h('p', null, modeLockText(id)), h('p', { class: 'nlm-dim' }, m.desc),
    h('div', { class: 'nlm-row', style: 'justify-content:center;margin-top:10px' }, h('button', { class: 'nlm-btn primary', onclick: () => { sfx('ui_click'); go('story'); } }, 'Hikâyeye Git'))));
}

// ================================================================== dialogue overlay
const VILLAINS = new Set(['zerath', 'valtor', 'kraliceh']);
/** Show dialogue lines [{s, t}] one by one. Resolves when finished or skipped. */
export function playDialogue(lines, opts = {}) {
  if (!hasDOM() || !lines || !lines.length) return Promise.resolve();
  injectCSS(CSS);
  return new Promise(resolve => {
    const host = document.getElementById('ui') || document.body;
    let i = -1, timer = null, full = '', shown = 0, done = false;
    const speakers = [...new Set(lines.map(l => l.s).filter(s => s !== D.NARRATOR))];
    const leftId = speakers.find(s => !VILLAINS.has(s)) || speakers[0];
    const L = h('div', { class: 'nlm-dlg-por' }), R = h('div', { class: 'nlm-dlg-por' });
    const name = h('div', { class: 'nlm-dlg-name' }), text = h('div', { class: 'nlm-dlg-text' });
    const box = h('div', { class: 'nlm-dlg-box' }, name, text, h('div', { class: 'nlm-dlg-next' }, 'Devam ▸'));
    const close = () => { if (done) return; done = true; clearInterval(timer); ov.remove(); document.removeEventListener('keydown', onKey); resolve(); };
    const skip = h('button', { class: 'nlm-btn ghost small', onclick: (e) => { e.stopPropagation(); sfx('ui_click'); close(); } }, 'Geç ⏭');
    const ov = h('div', { class: 'nlm-dlg' },
      h('div', { class: 'nlm-dlg-top' }, h('div', { class: 'nlm-dlg-title' }, opts.title || ''), h('div', { class: 'nlm-sp' }), skip),
      h('div', { class: 'nlm-dlg-stage' }, L, R), box);
    const setPor = (slot, id) => { if (slot.dataset.id !== id) { slot.dataset.id = id; slot.replaceChildren(heroArt(id)); } };
    const nextLine = () => {
      i++;
      if (i >= lines.length) { close(); return; }
      const ln = lines[i]; const narr = ln.s === D.NARRATOR;
      box.className = 'nlm-dlg-box' + (narr ? ' narr' : VILLAINS.has(ln.s) ? ' villain' : '');
      name.textContent = narr ? 'Anlatıcı' : heroName(ln.s);
      if (!narr) {
        const slot = ln.s === leftId ? L : R;
        setPor(slot, ln.s);
        L.classList.toggle('on', slot === L); R.classList.toggle('on', slot === R);
      } else { L.classList.remove('on'); R.classList.remove('on'); }
      full = ln.t; shown = 0; text.textContent = '';
      clearInterval(timer);
      timer = setInterval(() => { shown += 2; text.textContent = full.slice(0, shown); if (shown >= full.length) clearInterval(timer); }, 22);
      sfx('ui_click', { vol: 0.4 });
    };
    const advance = () => { if (shown < full.length) { shown = full.length; text.textContent = full; clearInterval(timer); } else nextLine(); };
    const onKey = (e) => { if (e.key === 'Escape') close(); else if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); advance(); } };
    ov.addEventListener('click', advance);
    document.addEventListener('keydown', onKey);
    if (leftId) setPor(L, leftId);
    const firstR = speakers.find(s => s !== leftId); if (firstR) setPor(R, firstR);
    host.appendChild(ov);
    nextLine();
  });
}

// ================================================================== generic run flow
/**
 * opts: { mode, stageId?, config (battle config without team), rewards? (object, or fn(result)→rewards),
 *         settle?(result) → { rewards?, stars?, win?, title?, sub?, retry?:bool, next?:bool|string, after?:async fn },
 *         energy?:n, title?, recommendedPower?, maxTeam?, validateTeam?(ids) → errorText|null, beforeStart?() → false to abort,
 *         next?() (called when the player presses "Sonraki"), back?: {screen, params} }
 * Returns the battle Result (or null if cancelled).
 */
export async function runBattle(opts) {
  const { mode, config = {}, energy: cost = 0 } = opts;
  if (cost && energy() < cost) { noEnergy(cost); return null; }
  if (typeof Meta.pickTeam !== 'function') { toast('Takım seçici yüklenemedi'); return null; }
  const team = await Meta.pickTeam({ mode, title: opts.title || 'Takım Seç', max: opts.maxTeam || 3, recommendedPower: opts.recommendedPower || 0 });
  if (!team || !team.length) return null;
  if (opts.validateTeam) { const err = opts.validateTeam(team); if (err) { sfx('ui_error'); toast(err); return null; } }
  if (cost && P.useEnergy && !P.useEnergy(cost)) { noEnergy(cost); return null; }
  if (opts.beforeStart && opts.beforeStart() === false) return null;
  if (typeof Battle.startBattle !== 'function') { toast('Savaş modülü yüklenemedi'); return null; }
  let result;
  if (hasDOM()) document.body.classList.add('nl-battle');
  try { result = await Battle.startBattle({ title: opts.title, ...config, mode, team }); }
  catch (e) { console.error('[modes] battle failed', e); toast('Savaş başlatılamadı'); result = { win: false, quit: true, stars: 0, time: 0, kills: 0, damageDealt: 0, bossDamage: 0, heroHpLeft: [] }; }
  finally { if (hasDOM()) document.body.classList.remove('nl-battle'); }
  result ||= { win: false };
  let st = {};
  try { st = opts.settle ? (opts.settle(result) || {}) : {}; } catch (e) { console.error('[modes] settle', e); }
  let rw = st.rewards !== undefined ? st.rewards : (typeof opts.rewards === 'function' ? opts.rewards(result) : (result.win ? opts.rewards : null));
  const granted = rw ? grantRw(rw) : null;
  save();
  emit('modeBattleEnd', { mode, stageId: opts.stageId, result, rewards: granted });
  const shown = { ...result, win: st.win ?? result.win, stars: st.stars ?? result.stars };
  let choice = 'home';
  if (typeof Meta.showResults === 'function') {
    choice = await Meta.showResults(shown, granted, { retry: st.retry ?? true, next: shown.win ? (st.next ?? false) : false, title: st.title, sub: st.sub });
  }
  if (st.after) { try { await st.after(); } catch (e) { console.error(e); } }
  if (choice === 'retry') return runBattle(opts);
  // replace: we come back to the screen that started the run, so don't grow the back stack
  if (choice === 'next' && opts.next) { go(opts.back?.screen || mode, opts.back?.params, { replace: true }); return opts.next(); }
  go(opts.back?.screen || mode, opts.back?.params, { replace: true });
  return result;
}

// ================================================================== STORY
function storyConfig(st) {
  return { mode: 'story', title: `${st.id} · ${st.name}`, arena: st.arena, waves: st.waves, enemyLevel: st.level, objective: st.boss ? 'boss' : 'kill', stageId: st.id };
}
function rollStageDrops(st) {
  const d = st.drops; const rw = { gold: Math.round(d.gold * (0.9 + Math.random() * 0.2)), xp: d.xp, items: { ...d.items } };
  if (Math.random() < d.shard.chance) rw.shards = { [d.shard.hero]: randInt(d.shard.min, d.shard.max) };
  return rw;
}
function unlockedByStage(id) { return MODES.filter(m => m.req === id); }
/** Play a story stage: dialogue (first time) → team → battle → rewards. */
export async function playStage(stageId) {
  const st = D.STAGE[stageId]; if (!st) return null;
  if (!stageUnlocked(stageId)) { sfx('ui_error'); toast('Önce önceki aşamayı tamamla.'); return null; }
  if (energy() < st.energy) { noEnergy(st.energy); return null; }
  const ch = D.CHAPTERS[st.ch - 1]; const f = flags();
  if (st.idx === 1 && !f['dlg_ch' + ch.id]) { await playDialogue(ch.intro, { title: `Bölüm ${ch.id} · ${ch.name}` }); f['dlg_ch' + ch.id] = true; save(); }
  if (st.dialogue && !f['dlg_' + st.id]) { await playDialogue(st.dialogue, { title: `${st.id} · ${st.name}` }); f['dlg_' + st.id] = true; save(); }
  const nextId = D.nextStageId(st.id);
  return runBattle({
    mode: 'story', stageId: st.id, energy: st.energy, title: `${st.id} · ${st.name}`, recommendedPower: recPower(st.level),
    config: storyConfig(st), back: { screen: 'story', params: { ch: st.ch, stage: st.id } },
    settle: (res) => {
      if (!res.win) return { stars: 0, sub: 'Kahramanlarını güçlendir ve tekrar dene.' };
      const ss = cleared(); const first = !(ss.cleared[st.id] > 0);
      const s3 = D.computeStars(st, res);
      ss.cleared[st.id] = Math.max(ss.cleared[st.id] || 0, s3);
      const rewards = merge(rollStageDrops(st), first ? st.firstClear : null);
      const opened = first ? unlockedByStage(st.id) : [];
      const outro = first && st.idx === 8 ? ch.outro : null;
      return {
        rewards, stars: s3, title: first ? 'İlk zafer! Bonus kristal kazandın.' : `${st.id} tamamlandı`,
        next: nextId ? (D.STAGE[nextId].ch !== st.ch ? 'Sonraki Bölüm ▶' : 'Sonraki Aşama ▶') : false,
        after: async () => {
          if (outro) await playDialogue(outro, { title: `Bölüm ${ch.id} tamamlandı` });
          for (const m of opened) toast(`Yeni mod açıldı: ${m.name}!`);
          if (first && st.id === '6-8') toast('Tebrikler! Hikâyeyi tamamladın. Çoklu evren seni bekliyor.');
        },
      };
    },
    next: nextId ? () => playStage(nextId) : null,
  });
}
async function sweepStage(st, n) {
  if (stageStars(st.id) < 3) { toast('Hızlı tarama için 3 yıldız gerekir.'); return; }
  const cost = st.energy * n;
  if (energy() < cost) { noEnergy(cost); return; }
  if (P.useEnergy && !P.useEnergy(cost)) { noEnergy(cost); return; }
  const rw = merge(...Array.from({ length: n }, () => rollStageDrops(st)));
  const g = grantRw(rw);
  try { P.progress?.('story', n); P.progress?.('win', n); } catch (e) { /* optional */ }
  save(); sfx('reward');
  await popRewards(g);
}
const CHEST_STARS = [8, 16, 24];
function chestRewards(ch, k) {
  const c = ch.id;
  if (k === 0) return { gold: 3000 * c, crystals: 20 * c };
  if (k === 1) return { gold: 6000 * c, crystals: 40 * c, items: { bio_cip: 5 * c } };
  const boss8 = ch.stages[7].drops.shard.hero;
  return { crystals: 80 * c, items: { tier_cekirdek: c, kristal_toz: 10 * c }, shards: { [boss8]: 10 } };
}
function chapterStars(ch) { return ch.stages.reduce((a, s) => a + stageStars(s.id), 0); }

function mountStory(root, params = {}) {
  let chN = params.ch || 0, selId = params.stage || null;
  if (!chN) { chN = 1; for (const c of D.CHAPTERS) if (chapterUnlocked(c.id)) chN = c.id; }
  const pickDefault = () => { const ch = D.CHAPTERS[chN - 1]; const s = ch.stages.find(x => stageUnlocked(x.id) && !stageStars(x.id)) || ch.stages.filter(x => stageUnlocked(x.id)).pop() || ch.stages[0]; return s.id; };
  if (!selId || D.STAGE[selId]?.ch !== chN) selId = pickDefault();
  const render = () => {
    const ch = D.CHAPTERS[chN - 1]; const st = D.STAGE[selId];
    const total = D.STAGES.reduce((a, s) => a + stageStars(s.id), 0);
    // chapter tabs
    const tabs = h('div', { class: 'nlm-tabs' }, D.CHAPTERS.map(c => {
      const un = chapterUnlocked(c.id);
      return h('button', { class: 'nlm-tab' + (c.id === chN ? ' on' : '') + (un ? '' : ' lock'), onclick: () => {
        if (!un) { sfx('ui_error'); toast(`Önce Bölüm ${c.id - 1}'i bitir.`); return; }
        sfx('ui_click'); chN = c.id; selId = pickDefault(); render();
      } }, h('b', null, (un ? '' : '🔒 ') + `Bölüm ${c.id}`), h('span', null, c.name), h('div', { class: 'nlm-dim', style: 'font-size:11px' }, `★ ${chapterStars(c)}/24`));
    }));
    // map
    const pts = Array.from({ length: 8 }, (_, i) => ({ x: 60 + i * 97, y: (i % 2 ? 175 : 95) + (i === 3 || i === 7 ? -10 : 0) }));
    const path = pts.map((p, i) => (i ? `S ${p.x - 48} ${p.y} ${p.x} ${p.y}` : `M ${p.x} ${p.y}`)).join(' ');
    const doneUpTo = ch.stages.filter(s => stageStars(s.id) > 0).length;
    const svg = `<svg viewBox="0 0 800 280" preserveAspectRatio="none"><defs><linearGradient id="nlmg" x1="0" x2="1"><stop offset="0" stop-color="#38e1ff"/><stop offset="1" stop-color="#a78bfa"/></linearGradient></defs>
      <path d="${path}" fill="none" stroke="rgba(80,200,255,.18)" stroke-width="14" stroke-linecap="round"/>
      <path d="${path}" fill="none" stroke="url(#nlmg)" stroke-width="4" stroke-dasharray="10 8" stroke-linecap="round" opacity=".85"/>
      ${pts.slice(0, Math.max(1, doneUpTo + 1)).map(p => `<circle cx="${p.x}" cy="${p.y}" r="34" fill="rgba(56,225,255,.08)"/>`).join('')}</svg>`;
    const map = h('div', { class: 'nlm-map', html: svg });
    ch.stages.forEach((s, i) => {
      const un = stageUnlocked(s.id), n = stageStars(s.id);
      const node = h('button', { class: 'nlm-node' + (s.boss ? ' boss' : '') + (n ? ' done' : '') + (un ? '' : ' lock') + (s.id === selId ? ' sel' : ''),
        style: `left:${pts[i].x / 8}%;top:${pts[i].y / 2.8}%`, title: s.name,
        onclick: () => { if (!un) { sfx('ui_error'); toast('Bu aşama kilitli. Önceki aşamayı tamamla.'); return; } sfx('ui_click'); selId = s.id; render(); } },
        un ? `${s.idx}` : '🔒', s.boss ? h('span', { class: 'bk' }, 'BOSS') : null, n ? h('span', { class: 'st' }, '★'.repeat(n) + '☆'.repeat(3 - n)) : null);
      map.appendChild(node);
      map.appendChild(h('div', { class: 'nlm-cap', style: `left:${pts[i].x / 8}%;top:calc(${pts[i].y / 2.8}% + ${s.boss ? 40 : 33}px)` }, s.name));
    });
    // chapter chests
    const cs = chapterStars(ch); const chestsState = cleared().chests;
    const chests = h('div', { class: 'nlm-chests' }, h('span', { class: 'nlm-dim' }, `Bölüm yıldızı: ★ ${cs}/24`), CHEST_STARS.map((need, k) => {
      const key = `${ch.id}:${k}`; const got = !!chestsState[key]; const ready = !got && cs >= need;
      return h('button', { class: 'nlm-chest' + (ready ? ' ready' : '') + (got ? ' got' : ''), onclick: async () => {
        if (got) { toast('Bu sandık zaten açıldı.'); return; }
        if (!ready) { sfx('ui_error'); toast(`${need} yıldız gerekli. (${cs}/${need})`); return; }
        chestsState[key] = true; const g = grantRw(chestRewards(ch, k)); save(); sfx('reward'); await popRewards(g); render();
      } }, got ? '✅' : ready ? '🎁' : '📦', `${need}★`);
    }));
    const intro = h('button', { class: 'nlm-btn ghost small', onclick: () => { sfx('ui_click'); playDialogue(ch.intro, { title: `Bölüm ${ch.id} · ${ch.name}` }); } }, '📜 Hikâyeyi Oku');
    const left = h('div', { class: 'nlm-col' },
      h('div', { class: 'nlm-p' }, h('div', { class: 'nlm-row' }, h('div', null, h('h3', { style: 'margin:0' }, `Bölüm ${ch.id}: ${ch.name}`), h('div', { class: 'nlm-dim' }, `${ch.sub} · Düşman seviyesi ${ch.levels[0]}-${ch.levels[1]}`)), h('div', { class: 'nlm-sp' }), intro),
        h('p', { style: 'margin:6px 0 4px;font-size:14px' }, ch.desc),
        h('div', { class: 'nlm-mapwrap' }, map), chests));
    // stage info panel
    const un = stageUnlocked(st.id), n = stageStars(st.id), first = n === 0;
    const sh = st.drops.shard;
    const info = h('div', { class: 'nlm-p nlm-info' + (st.boss ? ' gold' : '') },
      h('div', { class: 'nlm-row' }, h('span', { class: 'nlm-chip ' + (st.boss ? 'rd' : 'cy') }, st.boss ? `BOSS · ${st.id}` : `Aşama ${st.id}`), h('div', { class: 'nlm-sp' }), stars(n)),
      h('div', { class: 'nlm-name', style: 'margin:6px 0' }, st.name),
      h('div', { class: 'nlm-kv' }, h('b', null, 'Bölge'), h('span', null, arenaName(st.arena)), h('b', null, 'Düşman Sv.'), h('span', null, String(st.level)),
        h('b', null, 'Dalga'), h('span', null, String(st.waves.length)), h('b', null, 'Önerilen Güç'), h('span', null, fmt(recPower(st.level)) || '-'),
        h('b', null, 'Enerji'), h('span', null, `⚡ ${st.energy}`)),
      h('h3', { style: 'margin-top:10px' }, 'Düşmanlar'), enemyRow(st.waves),
      h('h3', { style: 'margin-top:10px' }, 'Yıldız Koşulları'),
      h('ul', { class: 'nlm-conds' }, st.starText.map((t, i) => h('li', { class: n > i ? 'ok' : '' }, (n > i ? '★ ' : '☆ ') + t))),
      h('h3', { style: 'margin-top:10px' }, 'İlk Zafer Ödülü'), first ? rewardChips(st.firstClear) : h('div', { class: 'nlm-dim' }, '✔ Alındı'),
      h('h3', { style: 'margin-top:10px' }, 'Olası Ganimet'), rewardChips({ gold: st.drops.gold, items: st.drops.items }),
      h('div', { class: 'nlm-row', style: 'margin-top:6px' }, heroArt(sh.hero, 'sm'), h('div', null, h('div', { style: 'font-weight:700' }, `${heroName(sh.hero)} Parçası ×${sh.min}${sh.max > sh.min ? '-' + sh.max : ''}`),
        h('div', { class: 'nlm-dim' }, `%${Math.round(sh.chance * 100)} düşme şansı · Sahip: ${getS().heroes?.[sh.hero]?.shards || 0}`))),
      h('div', { class: 'nlm-row', style: 'margin-top:12px' },
        h('button', { class: 'nlm-btn gold big', style: 'flex:1', disabled: un ? null : true, onclick: () => { sfx('ui_click'); playStage(st.id); } }, un ? `Savaş ⚡${st.energy}` : '🔒 Kilitli'),
        n >= 3 ? h('button', { class: 'nlm-btn small', title: 'Savaşmadan ganimet topla', onclick: () => { sfx('ui_click'); sweepStage(st, 1).then(render); } }, `Tara ×1`) : null,
        n >= 3 ? h('button', { class: 'nlm-btn small', onclick: () => { sfx('ui_click'); sweepStage(st, 5).then(render); } }, `×5 ⚡${st.energy * 5}`) : null),
      n > 0 && n < 3 ? h('div', { class: 'nlm-dim', style: 'margin-top:4px' }, '3 yıldızla hızlı tarama açılır.') : null);
    root.replaceChildren(
      h('div', { class: 'nlm-head' }, h('h1', { class: 'nlm-h1' }, h('small', null, 'NOVA LEJYON · Kırılma Çekirdekleri'), 'Hikâye Modu'), h('div', { class: 'nlm-sp' }),
        h('span', { class: 'nlm-chip go' }, `★ ${total}/${D.STAGES.length * 3}`), h('span', { class: 'nlm-chip cy' }, `⚡ ${energy()}`)),
      tabs, h('div', { class: 'nlm-story' }, left, info));
  };
  render();
  return render;
}

// ================================================================== WORLD BOSS
function wbState() {
  const s = getS(); s.worldBoss ||= { day: '', tries: 0, best: 0 }; const wb = s.worldBoss; const t = dayKey();
  if (wb.day !== t) { wb.day = t; wb.tries = 0; }
  if (wb.todayKey !== t) { wb.todayKey = t; wb.today = 0; }
  return wb;
}
function mountWorldBoss(root) {
  const render = () => {
    const wb = wbState(); const wd = new Date().getDay(); const cur = D.WORLD_BOSSES.find(b => b.day === wd);
    const lvl = D.worldBossLevel(cleared().cleared); const tiers = D.worldBossTiers(lvl, cur.hero);
    const left = Math.max(0, D.WORLD_BOSS_TRIES - (wb.tries || 0));
    const bestTier = D.worldBossTierFor(tiers, wb.today || 0);
    const attack = () => {
      if (wbState().tries >= D.WORLD_BOSS_TRIES) { sfx('ui_error'); toast('Bugünkü denemeler bitti. Yarın yeni boss!'); return; }
      runBattle({
        mode: 'worldboss', title: `Dünya Bossu · ${enemyName(cur.boss)}`, recommendedPower: recPower(lvl),
        config: { arena: cur.arena, enemyLevel: lvl, waves: [{ enemies: [], boss: { id: cur.boss, level: lvl } }], timeLimit: D.WORLD_BOSS_TIME, objective: 'boss' },
        beforeStart: () => { const w = wbState(); if (w.tries >= D.WORLD_BOSS_TRIES) return false; w.tries++; save(); return true; },
        settle: (res) => {
          if (res.quit && !(res.bossDamage || res.damageDealt)) return { rewards: null, win: false, retry: wbState().tries < D.WORLD_BOSS_TRIES };
          const dmg = Math.round(res.bossDamage ?? res.damageDealt ?? 0);
          const w = wbState(); const rec = dmg > (w.best || 0);
          w.best = Math.max(w.best || 0, dmg); w.today = Math.max(w.today || 0, dmg);
          const tier = D.worldBossTierFor(tiers, dmg);
          return { rewards: tier.rewards, win: true, stars: clamp(Math.ceil(tier.tier / 2), 0, 3), retry: w.tries < D.WORLD_BOSS_TRIES,
            title: `${tier.name}: ${fmt(dmg)} hasar${rec ? ' · YENİ REKOR!' : ''}`, sub: res.win ? 'Bossu yere serdin!' : `Kademe: ${tier.name} · ${fmt(dmg)} hasar${rec ? ' · Yeni rekor!' : ''}` };
        },
        back: { screen: 'worldboss' },
      });
    };
    const table = h('table', { class: 'nlm-table' }, h('thead', null, h('tr', null, h('th', null, 'Kademe'), h('th', null, 'Gereken Hasar'), h('th', null, 'Ödül'))),
      h('tbody', null, tiers.map(t => h('tr', { class: t.tier === bestTier.tier && (wb.today || 0) > 0 ? 'hit' : '' }, h('td', null, h('b', null, t.name)), h('td', null, fmt(t.dmg)), h('td', null, rewardChips(t.rewards))))));
    const sched = h('div', { class: 'nlm-row' }, [1, 2, 3, 4, 5, 6, 0].map(d => { const b = D.WORLD_BOSSES.find(x => x.day === d);
      return h('div', { class: 'nlm-en', style: d === wd ? 'color:#ffc94a;font-weight:800' : '' }, enemyArt(b.boss, 'sm'), h('span', null, D.DAY_SHORT[d]), h('span', { class: 'nlm-dim', style: 'font-size:10px' }, heroName(b.hero))); }));
    root.replaceChildren(
      h('div', { class: 'nlm-head' }, h('h1', { class: 'nlm-h1' }, h('small', null, `${D.DAY_NAMES[wd]} Bossu`), 'Dünya Bossu')),
      h('div', { class: 'nlm-grid2' },
        h('div', { class: 'nlm-p gold nlm-col' },
          h('div', { class: 'nlm-row', style: 'align-items:flex-start;flex-wrap:nowrap' }, enemyArt(cur.boss, 'xl'),
            h('div', { class: 'nlm-col', style: 'gap:4px' }, h('div', { class: 'nlm-name', style: 'font:800 26px/1 var(--nl-font,sans-serif);text-transform:uppercase' }, enemyName(cur.boss)),
              h('div', { style: 'color:#ffc94a;font-weight:700' }, cur.title), h('div', { class: 'nlm-dim' }, cur.desc),
              h('div', { class: 'nlm-row' }, h('span', { class: 'nlm-chip rd' }, `Sv. ${lvl}`), h('span', { class: 'nlm-chip cy' }, `⏱ ${D.WORLD_BOSS_TIME} sn`), h('span', { class: 'nlm-chip' }, arenaName(cur.arena))))),
          h('div', { class: 'nlm-kv' }, h('b', null, 'Bugünkü en iyi'), h('span', null, `${fmt(wb.today || 0)} (${(wb.today || 0) > 0 ? bestTier.name : '-'})`),
            h('b', null, 'Tüm zamanlar rekoru'), h('span', null, fmt(wb.best || 0)), h('b', null, 'Parça ödülü'), h('span', null, `${heroName(cur.hero)} (Gümüş kademeden itibaren)`)),
          h('div', { class: 'nlm-row' }, heroArt(cur.hero), h('div', { class: 'nlm-dim', style: 'flex:1' }, 'Ne kadar çok hasar verirsen o kadar yüksek kademeden ödül alırsın. Her denemede o denemenin kademesi verilir.')),
          h('button', { class: 'nlm-btn gold big', disabled: left ? null : true, onclick: () => { sfx('ui_click'); attack(); } }, left ? `Saldır (${left}/${D.WORLD_BOSS_TRIES})` : 'Deneme kalmadı'),
          h('h3', { style: 'margin-top:6px' }, 'Haftalık Takvim'), sched),
        h('div', { class: 'nlm-p' }, h('h3', null, 'Hasar Ödül Kademeleri'), table)));
  };
  render();
  return render;
}

// ================================================================== TOWER
function towerState() { const s = getS(); s.tower ||= { floor: 1, best: 0 }; s.tower.floor ||= 1; s.tower.best ||= 0; return s.tower; }
async function playTower() {
  const ts = towerState(); const fl = D.towerFloor(ts.floor);
  return runBattle({
    mode: 'tower', energy: fl.energy, title: `Sonsuz Kule · Kat ${fl.floor}`, recommendedPower: recPower(fl.level),
    config: { arena: fl.arena, enemyLevel: fl.level, waves: fl.waves, timeLimit: fl.timeLimit, objective: fl.boss ? 'boss' : 'kill', floor: fl.floor },
    back: { screen: 'tower' },
    settle: (res) => {
      if (!res.win) return { sub: `Kat ${fl.floor} seni durdurdu. Güçlenip yeniden dene.` };
      const t = towerState(); const firstTime = fl.floor > t.best;
      t.best = Math.max(t.best, fl.floor); t.floor = fl.floor + 1;
      const rewards = merge(fl.rewards, firstTime && fl.milestone ? fl.milestone : null);
      return { rewards, stars: D.computeStars({ par: fl.timeLimit * 0.6 }, res), title: `Kat ${fl.floor} temizlendi!${fl.milestone && firstTime ? ' Kilometre taşı sandığı açıldı!' : ''}`, next: `Kat ${fl.floor + 1} ▶` };
    },
    next: () => playTower(),
  });
}
function mountTower(root) {
  const render = () => {
    const ts = towerState(); const cur = D.towerFloor(ts.floor);
    const nextMs = Math.ceil(ts.floor / 5) * 5; const ms = D.towerFloor(nextMs);
    const floors = h('div', { class: 'nlm-floors' }, Array.from({ length: 5 }, (_, i) => {
      const f = D.towerFloor(ts.floor + i);
      return h('div', { class: 'nlm-floor' + (i === 0 ? ' cur' : '') + (f.milestone ? ' ms' : '') + (f.boss ? ' bs' : '') },
        h('b', null, `Kat ${f.floor}`), h('span', null, `Sv. ${f.level} · ${f.waves.length} dalga`), h('div', { class: 'nlm-sp' }),
        f.boss ? h('span', { class: 'nlm-chip rd' }, '👹 ' + enemyName(f.boss)) : null, f.milestone ? h('span', { class: 'nlm-chip go' }, '🎁 Sandık') : null,
        i === 0 ? h('span', { class: 'nlm-chip cy' }, 'SIRADAKİ') : null);
    }));
    root.replaceChildren(
      h('div', { class: 'nlm-head' }, h('h1', { class: 'nlm-h1' }, h('small', null, 'Her kat daha zor'), 'Sonsuz Kule'), h('div', { class: 'nlm-sp' }), h('span', { class: 'nlm-chip cy' }, `⚡ ${energy()}`)),
      h('div', { class: 'nlm-grid2' },
        h('div', { class: 'nlm-p nlm-col' },
          h('div', { class: 'nlm-row' }, h('div', null, h('div', { class: 'nlm-dim' }, 'Mevcut Kat'), h('div', { class: 'nlm-big' }, String(ts.floor))), h('div', { class: 'nlm-sp' }),
            h('div', { style: 'text-align:right' }, h('div', { class: 'nlm-dim' }, 'En yüksek'), h('div', { style: 'font:800 28px var(--nl-font,sans-serif)' }, String(ts.best)))),
          h('div', { class: 'nlm-kv' }, h('b', null, 'Düşman seviyesi'), h('span', null, String(cur.level)), h('b', null, 'Dalga'), h('span', null, String(cur.waves.length)),
            h('b', null, 'Süre'), h('span', null, `${cur.timeLimit} sn`), h('b', null, 'Enerji'), h('span', null, `⚡ ${cur.energy}`)),
          h('h3', null, 'Düşmanlar'), enemyRow(cur.waves),
          h('h3', null, 'Kat Ödülü'), rewardChips(cur.rewards),
          h('button', { class: 'nlm-btn gold big', onclick: () => { sfx('ui_click'); playTower(); } }, `Kat ${ts.floor}'e Saldır ⚡${cur.energy}`)),
        h('div', { class: 'nlm-col' },
          h('div', { class: 'nlm-p' }, h('h3', null, 'Sonraki 5 Kat'), floors),
          h('div', { class: 'nlm-p gold' }, h('h3', { style: 'color:#ffc94a' }, `Kat ${nextMs} Kilometre Taşı Sandığı`),
            h('div', { class: 'nlm-dim', style: 'margin-bottom:6px' }, nextMs - ts.floor > 0 ? `${nextMs - ts.floor + 1} kat sonra (bu kat dahil)` : 'Bu katı geçince açılır!'),
            rewardChips(ms.milestone), h('div', { class: 'nlm-dim', style: 'margin-top:6px' }, 'Her 5 katta bir sandık, her 25 katta kozmik kahraman parçası.')))));
  };
  render();
  return render;
}

// ================================================================== ARENA
function arenaState() {
  const s = getS(); s.arena ||= { rating: 1000, tickets: D.ARENA_TICKETS_MAX, ticketsAt: Date.now(), wins: 0 };
  const a = s.arena; a.rating ??= 1000; a.wins ||= 0; a.losses ||= 0; a.refresh ||= 0;
  if (typeof a.tickets !== 'number') a.tickets = D.ARENA_TICKETS_MAX;
  const now = Date.now(); a.ticketsAt ||= now;
  if (a.tickets >= D.ARENA_TICKETS_MAX) a.ticketsAt = now;
  else { const n = Math.floor((now - a.ticketsAt) / D.ARENA_TICKET_MS); if (n > 0) { a.tickets = Math.min(D.ARENA_TICKETS_MAX, a.tickets + n); a.ticketsAt = a.tickets >= D.ARENA_TICKETS_MAX ? now : a.ticketsAt + n * D.ARENA_TICKET_MS; } }
  return a;
}
function rivals() {
  const a = arenaState(); const ti = teamInfo();
  return D.genRivals(hashStr(dayKey() + ':' + a.refresh + ':' + (getS().created || 0)), {
    level: ti.level, stars: ti.stars, rating: a.rating,
    powerOf: (id, lv, st) => { try { return P.heroStatsAt?.(id, lv, st, 1)?.power || 0; } catch (e) { return 0; } },
  });
}
function myPower() { try { return Math.round(P.teamPower?.(getS().team) || 0); } catch (e) { return 0; } }
function mountArena(root) {
  const render = () => {
    const a = arenaState(); const lg = D.leagueOf(a.rating); const rv = rivals();
    const nextLg = D.LEAGUES.find(l => l.min > a.rating);
    const claimed = a.claimDay === dayKey();
    const msLeft = a.tickets >= D.ARENA_TICKETS_MAX ? 0 : D.ARENA_TICKET_MS - (Date.now() - a.ticketsAt);
    const timerEl = h('span', { class: 'nlm-dim' }, msLeft ? `+1 bilet: ${mmss(msLeft)}` : 'Biletler dolu');
    clearLive(); if (msLeft) liveTimer = setInterval(() => { const a2 = arenaState(); const m = a2.tickets >= D.ARENA_TICKETS_MAX ? 0 : D.ARENA_TICKET_MS - (Date.now() - a2.ticketsAt); if (!m || !timerEl.isConnected) { clearLive(); if (timerEl.isConnected) render(); return; } timerEl.textContent = `+1 bilet: ${mmss(m)}`; }, 1000);
    const fight = (r, idx) => {
      if (arenaState().tickets <= 0) { sfx('ui_error'); toast('Arena biletin kalmadı. Biletler saatte 1 yenilenir.'); return; }
      const avg = Math.round(r.heroes.reduce((s, x) => s + x.level, 0) / r.heroes.length);
      runBattle({
        mode: 'arena', title: `Arena · ${r.name}`, recommendedPower: r.power,
        config: { arena: 'arena', enemyLevel: avg, waves: [], enemyHeroes: r.heroes, objective: 'kill', timeLimit: 150 },
        beforeStart: () => { const s = arenaState(); if (s.tickets <= 0) return false; if (s.tickets >= D.ARENA_TICKETS_MAX) s.ticketsAt = Date.now(); s.tickets--; save(); return true; },
        settle: (res) => {
          const s = arenaState(); s.refresh++;
          if (res.win) {
            const before = D.leagueOf(s.rating); s.rating += r.gain; s.wins++; s.streak = (s.streak || 0) + 1;
            const after = D.leagueOf(s.rating);
            return { rewards: { gold: 1500 + idx * 700 + Math.round(s.rating / 2), crystals: 10 + idx * 5 + (s.streak >= 3 ? 5 : 0) }, retry: false,
              title: `Puan +${r.gain} → ${s.rating}${after.id !== before.id ? ` · ${after.name} Ligi'ne yükseldin!` : ''}` };
          }
          s.rating = Math.max(0, s.rating - r.loss); s.losses++; s.streak = 0;
          return { rewards: { gold: 400 }, retry: false, sub: `Puan -${r.loss} → ${s.rating}` };
        },
        back: { screen: 'arena' },
      });
    };
    const cards = h('div', { class: 'nlm-cards' }, rv.map((r, i) => h('div', { class: 'nlm-card', style: `--cc:${['#3ee08f', '#38e1ff', '#ff4d5e'][i]}` },
      h('div', { class: 'nlm-row' }, h('span', { class: 'nlm-chip', style: `color:${['#3ee08f', '#38e1ff', '#ff4d5e'][i]}` }, r.diff), h('div', { class: 'nlm-sp' }), h('span', { class: 'nlm-chip go' }, `+${r.gain} puan`)),
      h('div', { class: 't' }, r.name), h('div', { class: 'nlm-dim' }, `${D.leagueOf(r.rating).name} Ligi · ${r.rating} puan · Güç ${fmt(r.power)}`),
      h('div', { class: 'nlm-team' }, r.heroes.map(x => h('div', { class: 'nlm-en' }, heroArt(x.heroId, 'sm'), h('span', null, heroName(x.heroId)), h('span', { class: 'nlm-dim', style: 'font-size:10px' }, `Sv.${x.level} ${'★'.repeat(x.stars)}`)))),
      h('button', { class: 'nlm-btn ' + (i === 2 ? 'gold' : 'primary'), disabled: a.tickets > 0 ? null : true, onclick: () => { sfx('ui_click'); fight(r, i); } }, `Savaş 🎫1`))));
    const leagueRows = h('table', { class: 'nlm-table' }, h('tbody', null, D.LEAGUES.map(l => h('tr', { class: l.id === lg.id ? 'hit' : '' },
      h('td', null, h('b', { style: `color:${l.color}` }, l.name)), h('td', null, `${l.min}+`), h('td', null, rewardChips(l.daily))))));
    root.replaceChildren(
      h('div', { class: 'nlm-head' }, h('h1', { class: 'nlm-h1' }, h('small', null, 'Komutanlar arası düello'), 'Arena')),
      h('div', { class: 'nlm-grid2' },
        h('div', { class: 'nlm-p nlm-col' },
          h('div', { class: 'nlm-row' }, h('span', { class: 'nlm-badge', style: `background:${lg.color}` }, lg.name), h('div', null, h('div', { style: 'font:800 30px/1 var(--nl-font,sans-serif)' }, String(a.rating)), h('div', { class: 'nlm-dim' }, 'Arena Puanı')),
            h('div', { class: 'nlm-sp' }), h('div', { style: 'text-align:right' }, h('div', { style: 'font:800 22px var(--nl-font,sans-serif)' }, `🎫 ${a.tickets}/${D.ARENA_TICKETS_MAX}`), timerEl)),
          nextLg ? h('div', null, h('div', { class: 'nlm-dim' }, `${nextLg.name} Ligi'ne ${nextLg.min - a.rating} puan`), h('div', { class: 'nlm-bar' }, h('i', { style: `width:${clamp((a.rating - lg.min) / (nextLg.min - lg.min) * 100, 0, 100)}%` }))) : h('div', { class: 'nlm-gold-text', style: 'color:#e879f9' }, 'En yüksek ligdesin!'),
          h('div', { class: 'nlm-kv' }, h('b', null, 'Galibiyet'), h('span', null, String(a.wins)), h('b', null, 'Mağlubiyet'), h('span', null, String(a.losses || 0)), h('b', null, 'Seri'), h('span', null, String(a.streak || 0)), h('b', null, 'Takım Gücün'), h('span', null, fmt(myPower()))),
          h('div', { class: 'nlm-row' },
            h('button', { class: 'nlm-btn gold', disabled: claimed ? true : null, onclick: async () => {
              if (arenaState().claimDay === dayKey()) return;
              arenaState().claimDay = dayKey(); const g = grantRw(D.leagueOf(arenaState().rating).daily); save(); sfx('reward'); await popRewards(g); render();
            } }, claimed ? '✔ Lig ödülü alındı' : `🎁 ${lg.name} günlük ödülü`),
            h('button', { class: 'nlm-btn ghost', onclick: async () => {
              const cost = { gold: 200 };
              if (P.canAfford && !P.canAfford(cost)) { sfx('ui_error'); toast('Yetersiz altın (200)'); return; }
              if (P.spend && !P.spend(cost)) { sfx('ui_error'); toast('Yetersiz altın (200)'); return; }
              arenaState().refresh++; save(); sfx('ui_click'); render();
            } }, '🔄 Rakipleri Yenile (200 🪙)')),
          h('h3', null, 'Ligler ve Günlük Ödüller'), leagueRows),
        h('div', { class: 'nlm-col' }, h('div', { class: 'nlm-p' }, h('h3', null, 'Rakipler'), h('div', { class: 'nlm-dim', style: 'margin-bottom:8px' }, 'Biletler saatte 1 dolar (en fazla 5). Kazanınca puan, altın ve kristal; kaybedince puan düşer.'), cards))));
  };
  render();
  return render;
}
const mmss = (ms) => { const s = Math.max(0, Math.ceil(ms / 1000)); const m = Math.floor(s / 60); return `${m}:${String(s % 60).padStart(2, '0')}`; };

// ================================================================== MULTIVERSE
function mvState() {
  const s = getS(); s.multiverse ||= { cleared: {} }; const m = s.multiverse; m.cleared ||= {};
  const t = dayKey(); if (m.day !== t) { m.day = t; m.runs = {}; } m.runs ||= {};
  return m;
}
const riftOpen = (r) => stageStars(r.req) > 0;
const riftRunsLeft = (r) => Math.max(0, D.RIFT_RUNS - (mvState().runs[r.id] || 0));
function riftEligible(r, id) {
  if (r.restrict?.attackType) return (HERO()[id]?.attackType || 'enerji') === r.restrict.attackType;
  return true;
}
async function playRift(r) {
  if (!riftOpen(r)) { sfx('ui_error'); toast(`Bu yarık Hikâye ${r.req} sonrası açılır.`); return null; }
  if (riftRunsLeft(r) <= 0) { sfx('ui_error'); toast('Bu yarık için bugünkü giriş hakkın bitti.'); return null; }
  return runBattle({
    mode: 'multiverse', energy: D.RIFT_ENERGY, title: `Yarık · ${r.name}`, maxTeam: r.maxTeam || 3, recommendedPower: recPower(r.level),
    config: { arena: r.arena, enemyLevel: r.level, waves: r.waves(r.level), modifiers: r.modifiers, timeLimit: r.timeLimit, objective: 'kill', rift: r.id },
    validateTeam: (ids) => {
      if (r.maxTeam && ids.length > r.maxTeam) return `Bu yarığa en fazla ${r.maxTeam} kahraman girebilir.`;
      const bad = ids.filter(id => !riftEligible(r, id));
      return bad.length ? `${bad.map(heroName).join(', ')} bu yarığa giremez: sadece enerji saldırılı kahramanlar.` : null;
    },
    beforeStart: () => { const m = mvState(); m.runs[r.id] = (m.runs[r.id] || 0) + 1; save(); },
    settle: (res) => {
      if (!res.win) return { retry: riftRunsLeft(r) > 0, sub: 'Yarık seni geri itti.' };
      const m = mvState(); const first = !(m.cleared[r.id] > 0);
      const s3 = D.computeStars({ par: r.timeLimit ? r.timeLimit * 0.7 : 120 }, res);
      m.cleared[r.id] = Math.max(m.cleared[r.id] || 0, s3);
      const rewards = merge(D.riftRewards(r), { shards: { [r.hero]: randInt(r.shards[0], r.shards[1]) } }, first ? D.riftFirstClear(r) : null);
      return { rewards, stars: s3, retry: riftRunsLeft(r) > 0, title: first ? 'Yarık ilk kez kapatıldı!' : 'Yarık kapatıldı' };
    },
    back: { screen: 'multiverse', params: { rift: r.id } },
  });
}
function mountMultiverse(root, params = {}) {
  let sel = params.rift || D.RIFTS[0].id;
  const render = () => {
    const m = mvState(); const r = D.RIFT[sel] || D.RIFTS[0];
    const cards = h('div', { class: 'nlm-cards' }, D.RIFTS.map(x => {
      const open = riftOpen(x);
      return h('button', { class: 'nlm-card' + (x.id === sel ? ' on' : '') + (open ? '' : ' lock'), style: `--cc:${x.color}`, onclick: () => { sfx('ui_click'); sel = x.id; render(); } },
        h('div', { class: 'nlm-row' }, h('span', { class: 'nlm-chip', style: `color:${x.color}` }, x.tag), h('div', { class: 'nlm-sp' }), open ? stars(m.cleared[x.id] || 0) : h('span', null, '🔒')),
        h('div', { class: 't' }, x.name),
        h('div', { class: 'nlm-row', style: 'flex-wrap:nowrap' }, heroArt(x.hero, 'sm'), h('div', { class: 'nlm-dim' }, `${heroName(x.hero)} parçası · Sv. ${x.level}`, h('br'), open ? `Giriş: ${riftRunsLeft(x)}/${D.RIFT_RUNS}` : `Hikâye ${x.req} gerekli`)));
    }));
    const open = riftOpen(r); const left = riftRunsLeft(r);
    const eligible = r.restrict ? Object.keys(getS().heroes || {}).filter(id => getS().heroes[id].unlocked && riftEligible(r, id)) : null;
    const detail = h('div', { class: 'nlm-p nlm-col', style: `box-shadow:inset 0 0 0 1px ${r.color}` },
      h('div', { class: 'nlm-row' }, h('span', { class: 'nlm-chip', style: `color:${r.color}` }, '🌀 ' + r.tag), h('div', { class: 'nlm-sp' }), stars(m.cleared[r.id] || 0)),
      h('div', { style: 'font:800 24px/1 var(--nl-font,sans-serif);text-transform:uppercase' }, r.name),
      h('div', null, r.desc),
      h('div', { class: 'nlm-kv' }, h('b', null, 'Bölge'), h('span', null, arenaName(r.arena)), h('b', null, 'Düşman Sv.'), h('span', null, String(r.level)),
        h('b', null, 'Kural'), h('span', null, r.tag + (r.timeLimit ? ` · ${r.timeLimit} sn` : '') + (r.maxTeam ? ` · ${r.maxTeam} kahraman` : '')),
        h('b', null, 'Giriş hakkı'), h('span', null, `${left}/${D.RIFT_RUNS} (günlük)`), h('b', null, 'Enerji'), h('span', null, `⚡ ${D.RIFT_ENERGY}`)),
      h('h3', null, 'Düşmanlar'), enemyRow(r.waves(r.level)),
      h('h3', null, 'Ödüller'),
      h('div', { class: 'nlm-row', style: 'flex-wrap:nowrap' }, heroArt(r.hero), h('div', null, h('div', { style: 'font-weight:800' }, `${heroName(r.hero)} Parçası ×${r.shards[0]}-${r.shards[1]}`), h('div', { class: 'nlm-dim' }, 'Her zaferde garanti · Sahip: ' + (getS().heroes?.[r.hero]?.shards || 0)))),
      rewardChips(D.riftRewards(r)),
      !(m.cleared[r.id] > 0) ? h('div', null, h('div', { class: 'nlm-dim' }, 'İlk zafer bonusu:'), rewardChips(D.riftFirstClear(r))) : null,
      eligible ? h('div', null, h('div', { class: 'nlm-dim' }, 'Girebilecek kahramanların:'), eligible.length ? h('div', { class: 'nlm-row' }, eligible.map(id => heroArt(id, 'sm'))) : h('div', { class: 'nlm-red-text', style: 'color:#ff6b78' }, 'Enerji saldırılı açık kahramanın yok.')) : null,
      h('button', { class: 'nlm-btn gold big', disabled: open && left > 0 ? null : true, onclick: () => { sfx('ui_click'); playRift(r); } }, !open ? `🔒 Hikâye ${r.req}` : left > 0 ? `Yarığa Gir ⚡${D.RIFT_ENERGY}` : 'Bugünlük bitti'));
    root.replaceChildren(
      h('div', { class: 'nlm-head' }, h('h1', { class: 'nlm-h1' }, h('small', null, 'Kırık gerçeklikler, nadir ödüller'), 'Çoklu Evren Savaşları'), h('div', { class: 'nlm-sp' }), h('span', { class: 'nlm-chip cy' }, `⚡ ${energy()}`)),
      h('div', { class: 'nlm-story' }, h('div', { class: 'nlm-p' }, h('h3', null, 'Yarıklar'), cards), detail));
  };
  render();
  return render;
}

// ================================================================== DAILY OPS
function opsState() {
  const s = getS(); s.dailyOps ||= { day: '', runs: 0, pick: null }; const o = s.dailyOps; const t = dayKey();
  if (o.day !== t) { o.day = t; o.runs = 0; o.pick = null; }
  return o;
}
async function playOp(op, di) {
  const wd = new Date().getDay();
  if (!op.days.includes(wd)) { sfx('ui_error'); toast(`${op.name} bugün kapalı.`); return null; }
  const diff = D.DAILY_DIFFS[di];
  if (diff.req && !(stageStars(diff.req) > 0)) { sfx('ui_error'); toast(`${diff.name} zorluk Hikâye ${diff.req} sonrası açılır.`); return null; }
  if (opsState().runs >= D.DAILY_RUNS) { sfx('ui_error'); toast('Bugünkü operasyon hakların bitti.'); return null; }
  const picks = D.dailyShardPicks(dayKey());
  const pick = op.picks ? (opsState().pick && picks.includes(opsState().pick) ? opsState().pick : picks[0]) : null;
  const cfg = D.dailyOpConfig(op, di);
  return runBattle({
    mode: 'daily', energy: D.DAILY_ENERGY, title: `${op.name} · ${diff.name}`, recommendedPower: recPower(cfg.level),
    config: { arena: cfg.arena, enemyLevel: cfg.level, waves: cfg.waves, objective: 'kill', op: op.id },
    settle: (res) => {
      if (!res.win) return { retry: opsState().runs < D.DAILY_RUNS, sub: 'Operasyon başarısız. Hak harcanmadı.' };
      const o = opsState(); o.runs++;
      return { rewards: op.reward(cfg.mult, pick), stars: D.computeStars({ par: 100 }, res), retry: o.runs < D.DAILY_RUNS, title: `${op.name} tamamlandı · Kalan hak ${D.DAILY_RUNS - o.runs}` };
    },
    back: { screen: 'daily' },
  });
}
function mountDaily(root) {
  const diffSel = {};
  const render = () => {
    const o = opsState(); const wd = new Date().getDay(); const picks = D.dailyShardPicks(dayKey());
    if (!o.pick || !picks.includes(o.pick)) o.pick = picks[0];
    const left = Math.max(0, D.DAILY_RUNS - o.runs);
    const cards = h('div', { class: 'nlm-grid2' }, D.DAILY_OPS.map(op => {
      const today = op.days.includes(wd); const di = diffSel[op.id] ?? 0; const cfg = D.dailyOpConfig(op, di);
      return h('div', { class: 'nlm-card' + (today ? ' on' : ' lock'), style: `--cc:${op.color};cursor:default` },
        h('div', { class: 'nlm-row' }, h('div', { class: 't', style: `color:${op.color}` }, op.name), h('div', { class: 'nlm-sp' }),
          today ? h('span', { class: 'nlm-chip go' }, 'BUGÜN AÇIK') : h('span', { class: 'nlm-chip' }, '🔒 Kapalı')),
        h('div', { class: 'nlm-dim' }, op.desc),
        h('div', { class: 'nlm-row' }, [1, 2, 3, 4, 5, 6, 0].map(d => h('span', { class: 'nlm-chip' + (op.days.includes(d) ? (d === wd ? ' go' : ' cy') : ''), style: op.days.includes(d) ? '' : 'opacity:.35' }, D.DAY_SHORT[d]))),
        h('div', { class: 'nlm-seg' }, D.DAILY_DIFFS.map((d, i) => {
          const ok = !d.req || stageStars(d.req) > 0;
          return h('button', { class: 'nlm-btn small' + (i === di ? ' primary' : ' ghost'), onclick: () => { if (!ok) { sfx('ui_error'); toast(`${d.name}: Hikâye ${d.req} gerekli.`); return; } sfx('ui_click'); diffSel[op.id] = i; render(); } }, (ok ? '' : '🔒 ') + `${d.name} · Sv.${d.level}`);
        })),
        op.picks ? h('div', null, h('div', { class: 'nlm-dim', style: 'margin-bottom:4px' }, 'Bugünün kahraman seçenekleri:'),
          h('div', { class: 'nlm-picks' }, picks.map(id => h('button', { class: 'nlm-pick' + (o.pick === id ? ' on' : ''), onclick: () => { sfx('ui_click'); opsState().pick = id; save(); render(); } }, heroArt(id, 'sm'), heroName(id))))) : null,
        h('div', null, h('span', { class: 'nlm-dim' }, 'Ödül: '), rewardChips(op.reward(cfg.mult, o.pick))),
        h('button', { class: 'nlm-btn gold', disabled: today && left > 0 ? null : true, onclick: () => { sfx('ui_click'); playOp(op, di); } }, !today ? 'Bugün kapalı' : left > 0 ? `Başlat ⚡${D.DAILY_ENERGY}` : 'Hak kalmadı'));
    }));
    root.replaceChildren(
      h('div', { class: 'nlm-head' }, h('h1', { class: 'nlm-h1' }, h('small', null, `${D.DAY_NAMES[wd]} operasyonları`), 'Günlük Operasyonlar'), h('div', { class: 'nlm-sp' }),
        h('span', { class: 'nlm-chip go' }, `Kalan hak: ${left}/${D.DAILY_RUNS}`), h('span', { class: 'nlm-chip cy' }, `⚡ ${energy()}`)),
      h('div', { class: 'nlm-dim', style: 'margin-bottom:10px' }, 'Her gün farklı operasyonlar açılır. Günde toplam 3 başarılı operasyon hakkın var; kaybedersen hak gitmez. Pazar günü hepsi açık!'),
      cards);
  };
  render();
  return render;
}

// ================================================================== screen registration
function screen(id, mountFn, title) {
  let unsubs = [];
  return {
    title, bg: 'home',
    mount(container, params) {
      if (hasDOM()) injectCSS(CSS);
      try { P.checkDaily?.(); } catch (e) { /* optional */ }
      const root = h('div', { class: 'nlm' });
      container.appendChild(root);
      if (id !== 'story' && !modeUnlocked(id)) { lockScreen(root, id); return; }
      const render = mountFn(root, params || {});
      // keep energy/currency chips fresh
      unsubs = [on('currency', () => { if (root.isConnected && !document.body.classList.contains('nl-battle')) render?.(); })];
    },
    unmount() { clearLive(); unsubs.forEach(u => { try { u(); } catch (e) { /* */ } }); unsubs = []; },
  };
}
if (typeof Shell.registerScreen === 'function') {
  Shell.registerScreen('story', screen('story', mountStory, 'Hikâye'));
  Shell.registerScreen('worldboss', screen('worldboss', mountWorldBoss, 'Dünya Bossu'));
  Shell.registerScreen('tower', screen('tower', mountTower, 'Sonsuz Kule'));
  Shell.registerScreen('arena', screen('arena', mountArena, 'Arena'));
  Shell.registerScreen('multiverse', screen('multiverse', mountMultiverse, 'Çoklu Evren'));
  Shell.registerScreen('daily', screen('daily', mountDaily, 'Günlük Operasyonlar'));
}
