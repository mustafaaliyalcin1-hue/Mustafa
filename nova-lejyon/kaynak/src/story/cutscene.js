// NOVA LEJYON v2 — in-engine cutscenes (owner: cutscene). CONTRACT_V2.md §9.
//
// export function playCutscene(def, opts?)        → Promise<{skipped, shots, mode:'3d'|'2d'|'none'}>
// export function dialogueOnly(lines, opts?)      → Promise<{skipped, mode:'2d'|'none'}>   (2D overlay: portraits + typing text)
// export function missionIntro(title, sub, opts?) → Promise   (banner, ≤ 2 s, tap to dismiss)
// export function missionOutro(win, title, opts?) → Promise   (banner, ≤ 2 s, tap to dismiss)
// export function skipCutscene() → bool, isCutscenePlaying() → bool
// export function speakerInfo(who, npcs?) → {kind:'hero'|'enemy'|'narrator'|'npc', id, name, portrait, color}
// export const EASE (linear/in/out/inOut/sine/back), sampleCam(cam, k, outPos, outLook)
//
// CutsceneDef (contract + optional extras, everything optional except what you want to show):
// { title?, arena?, npcs?: {npc_id:{name,color?,title?}} | [{id,name,color?}],
//   actors:[{ id (hero id | enemy id), pos:[x,z], facing?: radians | [x,z] point | actorIdx (string 'a1' → actor 1),
//             anim?: clip, costume?, scale?, hidden?:bool }],
//   shots:[{ cam?:{ from:[x,y,z], to?:[x,y,z], look?:[x,y,z], lookTo?:[x,y,z], follow?:actorIdx, dur?, ease?:'inOut'|…, fov?, fovTo? },
//            lines?:[Line], anims?:{actorIdx: clip | {clip, loop?, speed?, delay?}},
//            moves?:{actorIdx:{to:[x,z], dur?, run?:bool}}, show?:[idx], hide?:[idx],
//            fx?:[ string fxKey | { t?:sec, type?:'explosion'|'burst'|'ring'|'pillar'|'beam'|'lightning'|'flash'|'text'|fxKey,
//                                   at?:[x,y,z], actor?:idx, to?:[x,y,z]|idx, color?, radius?, text?, ...opts } ],
//            shake?: 0..1, fade?: bool (black dip before the shot), dur? }] }
// Line = { who: heroId|enemyId|'anlatici'|'npc_*', text, expr?, side?:'L'|'R', anim?:clip, name?:override }
//
// Robustness: never throws, every promise resolves (hard caps), headless (no document) resolves immediately, low quality or no
// renderer or no actors → 2D dialogue. R.scene/R.camera/R.composer are saved before and restored after; everything built is disposed.
import * as THREE from 'three';
import * as RenderM from '../core/render.js';
import * as Reg from '../models/arenaRegistry.js';
import * as Hum from '../models/humanoid.js';
import * as Anim from '../models/animator.js';
import * as En from '../models/enemies.js';
import * as FXM from '../fx/fx.js';
import * as P from '../ui/portraits.js';
import * as Au from '../audio/audio.js';
import * as V from '../audio/voice.js';
import * as Heroes from '../data/heroes.js';
import * as Save from '../core/save.js';
import { injectCSS } from '../ui/dom.js';

// ------------------------------------------------------------------ small helpers
const noop = () => {};
let warned = 0;
function warn(e) { if (warned++ < 10 && typeof console !== 'undefined') console.warn('[cutscene]', e && e.message ? e.message : e); }
function safe(fn, fb) { try { return fn(); } catch (e) { warn(e); return fb; } }
const fin = (v, d = 0) => (typeof v === 'number' && Number.isFinite(v) ? v : d);
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const hasDOM = () => typeof document !== 'undefined' && !!document.createElement && !!document.body;
const nowMs = () => (typeof performance !== 'undefined' && performance.now ? performance.now() : Date.now());
const isHex = (c) => typeof c === 'string' && /^#[0-9a-f]{3,8}$/i.test(c);
function hash(s) { s = String(s); let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
function v3(a, d) { return Array.isArray(a) && a.length >= 3 ? [fin(+a[0], d[0]), fin(+a[1], d[1]), fin(+a[2], d[2])] : null; }
function idxOf(v) { if (typeof v === 'number' && Number.isInteger(v)) return v; if (typeof v === 'string' && /^a?\d+$/.test(v)) return parseInt(v.replace('a', ''), 10); return -1; }

export const EASE = {
  linear: (k) => k,
  in: (k) => k * k * k,
  out: (k) => 1 - Math.pow(1 - k, 3),
  inOut: (k) => (k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2),
  sine: (k) => 0.5 - 0.5 * Math.cos(Math.PI * k),
  back: (k) => { const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(k - 1, 3) + c1 * Math.pow(k - 1, 2); },
  smooth: (k) => k * k * k * (k * (k * 6 - 15) + 10),   // quintic smootherstep: zero velocity AND acceleration at both ends
};

const camNorm = new WeakMap();
/** Sample a camera keyframe move at k (0..1, unclamped input). Writes into outPos/outLook (THREE.Vector3 or {x,y,z}). */
export function sampleCam(cam, k, outPos, outLook) {
  cam = cam || {};
  const e = (EASE[cam.ease] || EASE.inOut)(clamp(fin(k, 1), 0, 1));
  let n = camNorm.get(cam);
  if (!n || n.src[0] !== cam.from || n.src[1] !== cam.to || n.src[2] !== cam.look || n.src[3] !== cam.lookTo) {   // normalized once per keyframe (no per-frame allocation)
    const f = v3(cam.from, [0, 2.2, 7]) || [0, 2.2, 7];
    const l0 = v3(cam.look, [0, 1.4, 0]) || [0, 1.4, 0];
    n = { src: [cam.from, cam.to, cam.look, cam.lookTo], f, t: v3(cam.to, f) || f, l0, l1: v3(cam.lookTo, l0) || l0 };
    camNorm.set(cam, n);
  }
  const { f, t, l0, l1 } = n;
  outPos.x = f[0] + (t[0] - f[0]) * e; outPos.y = f[1] + (t[1] - f[1]) * e; outPos.z = f[2] + (t[2] - f[2]) * e;
  outLook.x = l0[0] + (l1[0] - l0[0]) * e; outLook.y = l0[1] + (l1[1] - l0[1]) * e; outLook.z = l0[2] + (l1[2] - l0[2]) * e;
  return e;
}

// ------------------------------------------------------------------ speakers
function humanize(id) {
  const s = String(id || '').replace(/^npc_/, '').replace(/[_-]+/g, ' ').trim();
  return s ? s.replace(/(^|\s)(\S)/g, (m, a, b) => a + b.toLocaleUpperCase('tr-TR')) : 'Bilinmeyen';
}
function npcLookup(npcs, id) {
  if (!npcs) return null;
  if (Array.isArray(npcs)) return npcs.find(n => n && n.id === id) || null;
  if (typeof npcs === 'object') { const n = npcs[id]; return typeof n === 'string' ? { name: n } : n || null; }
  return null;
}
const npcCache = new Map();
function npcPortrait(name, color) {
  const key = name + '|' + color;
  if (npcCache.has(key)) return npcCache.get(key);
  const h = hash(name), hue = h % 360;
  const c = isHex(color) ? color : `hsl(${hue},55%,52%)`;
  const ch = String(name || '?').trim().charAt(0).toLocaleUpperCase('tr-TR').replace(/[<>&"']/g, '') || '?';
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 140" width="120" height="140"><defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${c}" stop-opacity=".55"/><stop offset="1" stop-color="#05070f"/></linearGradient></defs>` +
    `<rect width="120" height="140" fill="url(#g)"/><circle cx="60" cy="54" r="24" fill="#0c1222" stroke="${c}" stroke-width="2"/>` +
    `<path d="M14 140 C18 100 40 86 60 86 C80 86 102 100 106 140 Z" fill="#0c1222" stroke="${c}" stroke-width="2"/>` +
    `<text x="60" y="63" text-anchor="middle" font-family="sans-serif" font-weight="700" font-size="26" fill="${c}">${ch}</text>` +
    `<rect x="3" y="3" width="114" height="134" rx="6" fill="none" stroke="${c}" stroke-opacity=".6" stroke-width="2"/></svg>`;
  const url = 'data:image/svg+xml;utf8,' + encodeURIComponent(svg);
  npcCache.set(key, url);
  return url;
}
function heroCostume(id) { return safe(() => Save.getS?.()?.heroes?.[id]?.costume, null) || 'base'; }
function enemyDefOf(id) { return safe(() => En.enemyDef?.(id) || En.ALL_ENEMIES?.[id] || En.ENEMIES?.[id] || null, null); }

/** Resolve who speaks: hero id, enemy id, 'anlatici' or 'npc_*' (names from npcs). Never throws. */
export function speakerInfo(who, npcs, costume) {
  const id = String(who == null ? 'anlatici' : who);
  if (id === 'anlatici' || id === 'narrator' || id === '') return { kind: 'narrator', id: 'anlatici', name: 'Anlatıcı', portrait: null, color: '#ffc94a' };
  const hero = safe(() => Heroes.HERO?.[id], null);
  if (hero) {
    const cid = costume || heroCostume(id);
    return { kind: 'hero', id, name: hero.name || id, title: hero.title || '', portrait: safe(() => P.portrait?.(id, cid), null),
      color: isHex(hero.model?.colors?.glow) ? hero.model.colors.glow : '#38e1ff' };
  }
  const npc = npcLookup(npcs, id);
  if (!npc && !id.startsWith('npc_')) {
    const ed = enemyDefOf(id);
    if (ed) return { kind: 'enemy', id, name: ed.name || humanize(id), title: ed.bossTitle || ed.title || '', portrait: safe(() => P.enemyPortrait?.(id, ed), null),
      color: isHex(ed.color) ? ed.color : '#ff4d5e' };
  }
  const name = (npc && npc.name) || humanize(id);
  const color = npc && isHex(npc.color) ? npc.color : `hsl(${hash(name) % 360},55%,60%)`;
  return { kind: 'npc', id, name, title: (npc && npc.title) || '', portrait: (npc && npc.portrait) || npcPortrait(name, npc?.color), color };
}

// ------------------------------------------------------------------ CSS (injected lazily)
const CSS = `
.cs-root{position:absolute;inset:0;z-index:80;overflow:hidden;pointer-events:auto;user-select:none;-webkit-user-select:none;touch-action:manipulation;
  font-family:var(--nl-body,system-ui,sans-serif);color:#eaf4ff;-webkit-tap-highlight-color:transparent;--cs:#38e1ff;cursor:pointer;
  --lb:clamp(5.5vh,calc((100vh - 100vw / 2.39) / 2),12vh)}
.cs-root.cs-2d{background:radial-gradient(ellipse 120% 90% at 50% 28%,rgba(34,56,104,.94),rgba(8,12,28,.97) 55%,rgba(2,3,8,.99) 100%)}
.cs-root.cs-2d::before{content:'';position:absolute;inset:0;background:repeating-linear-gradient(0deg,rgba(120,200,255,.025) 0 1px,transparent 1px 4px),
  radial-gradient(circle at 50% 120%,rgba(0,0,0,.7),transparent 60%);pointer-events:none}
.cs-vig{position:absolute;inset:0;z-index:0;pointer-events:none;background:radial-gradient(ellipse 85% 75% at 50% 46%,transparent 55%,rgba(0,0,0,.42) 100%)}
.cs-lb{position:absolute;left:0;right:0;height:0;background:#000;transition:height .7s cubic-bezier(.65,0,.25,1);z-index:1}
.cs-lb.t{top:0;box-shadow:0 6px 18px rgba(0,0,0,.55)}.cs-lb.b{bottom:0;box-shadow:0 -6px 18px rgba(0,0,0,.55)}
.cs-root.cs-on .cs-lb{height:var(--lb)}
.cs-fade{position:absolute;inset:0;background:#000;opacity:0;pointer-events:none;z-index:2;transition:opacity .22s}
.cs-fade.on{opacity:1}
.cs-root.cs-start .cs-fade{opacity:1;transition:none}
.cs-skip{position:absolute;z-index:6;top:calc(max(8px,env(safe-area-inset-top)) + (var(--lb) - 40px) / 2);right:max(14px,env(safe-area-inset-right));min-width:84px;min-height:40px;
  padding:6px 16px;border:0;border-radius:20px;cursor:pointer;color:rgba(234,244,255,.88);font:700 13px/1 var(--nl-font,system-ui);letter-spacing:.16em;text-transform:uppercase;
  background:rgba(255,255,255,.07);box-shadow:inset 0 0 0 1px rgba(255,255,255,.22);-webkit-backdrop-filter:blur(6px);backdrop-filter:blur(6px)}
.cs-skip:active{transform:scale(.95)}
.cs-title{position:absolute;z-index:3;left:0;right:0;top:50%;transform:translateY(-50%);text-align:center;opacity:0;transition:opacity .6s ease;pointer-events:none;padding:4vh 4vw}
.cs-title::before{content:'';position:absolute;left:0;right:0;top:50%;height:clamp(120px,30vh,260px);transform:translateY(-50%);
  background:radial-gradient(ellipse 60% 50% at 50% 50%,rgba(0,0,0,.55),transparent 72%);z-index:-1}
.cs-title .ct{display:block;font:900 clamp(26px,5.4vw,58px)/1.02 var(--nl-font,system-ui);letter-spacing:.34em;margin-right:-.34em;text-transform:uppercase;
  color:#fff;background:linear-gradient(180deg,#ffffff 30%,#c9dcf2 100%);-webkit-background-clip:text;background-clip:text;-webkit-text-fill-color:transparent;
  filter:drop-shadow(0 2px 0 rgba(0,0,0,.55)) drop-shadow(0 0 14px rgba(0,0,0,.5));transition:letter-spacing 2.4s cubic-bezier(.15,.7,.2,1),margin-right 2.4s cubic-bezier(.15,.7,.2,1)}
.cs-title .cr{display:block;width:0;height:2px;margin:clamp(8px,1.6vh,14px) auto;background:linear-gradient(90deg,transparent,var(--cs),transparent);
  box-shadow:0 0 10px var(--cs);transition:width 1.2s cubic-bezier(.2,.8,.2,1) .15s}
.cs-title small{display:block;font:700 clamp(11px,1.65vw,17px)/1.2 var(--nl-font,system-ui);letter-spacing:.42em;margin-right:-.42em;text-transform:uppercase;color:var(--cs);
  text-shadow:0 1px 2px rgba(0,0,0,.8);opacity:0;transform:translateY(6px);transition:opacity .8s ease .35s,transform .8s ease .35s}
.cs-title.on{opacity:1}
.cs-title.on .ct{letter-spacing:.1em;margin-right:-.1em}
.cs-title.on .cr{width:min(46vw,420px)}
.cs-title.on small{opacity:1;transform:none}
.cs-root.cs-2d .cs-title{top:16vh;transform:none}
.cs-box{position:absolute;z-index:4;left:50%;transform:translateX(-50%) translateY(16px);bottom:calc(var(--lb) + max(12px,env(safe-area-inset-bottom)));
  width:min(94vw,900px);min-height:92px;box-sizing:border-box;display:flex;gap:16px;align-items:stretch;padding:14px 20px 16px;opacity:0;
  transition:opacity .3s ease,transform .35s cubic-bezier(.2,.8,.2,1);border-radius:6px 20px 6px 20px;
  background:linear-gradient(180deg,rgba(22,32,58,.58),rgba(7,11,24,.8) 62%),linear-gradient(90deg,rgba(255,255,255,.04),transparent 40%);
  -webkit-backdrop-filter:blur(12px) saturate(1.25);backdrop-filter:blur(12px) saturate(1.25);
  box-shadow:inset 0 0 0 1px rgba(255,255,255,.12),inset 0 1px 0 rgba(255,255,255,.16),0 14px 40px rgba(0,0,0,.55)}
.cs-box::before{content:'';position:absolute;left:18px;right:18px;top:0;height:2px;border-radius:2px;pointer-events:none;
  background:linear-gradient(90deg,var(--cs),rgba(255,255,255,.35) 40%,transparent);opacity:.9}
.cs-box::after{content:'';position:absolute;left:0;right:0;bottom:0;height:40%;border-radius:0 0 6px 20px;pointer-events:none;
  background:linear-gradient(0deg,rgba(0,0,0,.18),transparent)}
.cs-box.R::before{background:linear-gradient(270deg,var(--cs),rgba(255,255,255,.35) 40%,transparent)}
.cs-box.on{opacity:1;transform:translateX(-50%)}
.cs-box.R{flex-direction:row-reverse;border-radius:20px 6px 20px 6px}
.cs-box.R .cs-txtw{text-align:right;align-items:flex-end}
.cs-por{position:relative;flex:0 0 auto;width:clamp(68px,11.5vw,112px);aspect-ratio:6/7;align-self:flex-end;margin-top:-46px;border-radius:10px;
  background:#0c1222 center/cover no-repeat;box-shadow:0 0 0 2px var(--cs),0 0 0 4px rgba(0,0,0,.65),0 0 0 5px rgba(255,255,255,.18),0 10px 26px rgba(0,0,0,.6),0 0 22px -4px var(--cs)}
.cs-por::after{content:'';position:absolute;inset:0;border-radius:10px;pointer-events:none;
  background:linear-gradient(160deg,rgba(255,255,255,.22),transparent 34%),linear-gradient(0deg,rgba(4,6,14,.55),transparent 42%);box-shadow:inset 0 0 14px rgba(0,0,0,.6)}
.cs-txtw{flex:1;min-width:0;display:flex;flex-direction:column;align-items:flex-start}
.cs-name{position:relative;margin-top:-30px;padding:6px 16px 6px 14px;font:800 clamp(13px,1.9vw,17px)/1.1 var(--nl-font,system-ui);letter-spacing:.12em;
  text-transform:uppercase;color:#fff;text-shadow:0 1px 2px rgba(0,0,0,.6);white-space:nowrap;max-width:100%;overflow:hidden;text-overflow:ellipsis;
  background:linear-gradient(90deg,rgba(6,10,22,.92),rgba(14,22,42,.86));box-shadow:inset 3px 0 0 var(--cs),inset 0 0 0 1px rgba(255,255,255,.14),0 6px 16px rgba(0,0,0,.45);
  clip-path:polygon(0 0,100% 0,calc(100% - 10px) 100%,0 100%)}
.cs-box.R .cs-name{padding:6px 14px 6px 16px;box-shadow:inset -3px 0 0 var(--cs),inset 0 0 0 1px rgba(255,255,255,.14),0 6px 16px rgba(0,0,0,.45);
  clip-path:polygon(0 0,100% 0,100% 100%,10px 100%);background:linear-gradient(270deg,rgba(6,10,22,.92),rgba(14,22,42,.86))}
.cs-name small{margin-left:10px;font-size:.72em;letter-spacing:.08em;color:var(--cs);text-transform:none;font-weight:600;opacity:.95}
.cs-text{margin-top:10px;font-size:clamp(15px,2.1vw,19px);line-height:1.45;color:#f1f6ff;min-height:2.9em;white-space:pre-wrap;overflow-wrap:anywhere;
  text-shadow:0 1px 2px rgba(0,0,0,.55);letter-spacing:.01em}
.cs-box:not(.done) .cs-text::after{content:'';display:inline-block;width:.42em;height:1.05em;margin-left:2px;vertical-align:-.15em;background:var(--cs);opacity:.75;animation:csCaret .7s steps(2) infinite}
.cs-next{position:absolute;right:18px;bottom:9px;width:0;height:0;border-left:6px solid transparent;border-right:6px solid transparent;border-top:8px solid var(--cs);
  opacity:0;filter:drop-shadow(0 0 4px var(--cs));animation:csBob 1s ease-in-out infinite;font-size:0}
.cs-box.R .cs-next{right:auto;left:18px}
.cs-box.done .cs-next{opacity:.9}
.cs-box.narr{justify-content:center;border-radius:4px;--cs:#ffc94a;
  background:linear-gradient(90deg,transparent,rgba(6,9,20,.78) 14%,rgba(6,9,20,.78) 86%,transparent);box-shadow:none}
.cs-box.narr::before{left:22%;right:22%;background:linear-gradient(90deg,transparent,var(--cs),transparent);opacity:.7}
.cs-box.narr::after{display:none}
.cs-box.narr .cs-por,.cs-box.narr .cs-name{display:none}
.cs-box.narr .cs-txtw{text-align:center;align-items:center}
.cs-box.narr .cs-text{margin-top:2px;font-style:italic;color:#ffeec4;font-size:clamp(15px,2.15vw,20px);letter-spacing:.02em}
.cs-hint{position:absolute;z-index:5;left:0;right:0;bottom:calc(var(--lb) / 2 - 7px + env(safe-area-inset-bottom) / 2);text-align:center;font-size:11px;letter-spacing:.32em;
  text-transform:uppercase;color:rgba(255,255,255,.38);pointer-events:none}
.cs-root.cs-out{opacity:0;transition:opacity .3s}
.cs-3d .cs-fade{transition:opacity .28s ease-in-out}
.cs-root.cs-3d.cs-start .cs-fade{transition:none}
.cs-3d .cs-fade:not(.on){transition-duration:.55s}
.cs-3d .cs-box{width:min(92vw,820px);min-height:0;padding:10px 20px 12px;gap:14px;border-radius:4px 16px 4px 16px;
  background:linear-gradient(180deg,rgba(8,13,28,.34),rgba(4,7,16,.7) 70%);-webkit-backdrop-filter:blur(3px);backdrop-filter:blur(3px);
  box-shadow:inset 0 0 0 1px rgba(255,255,255,.08),inset 0 1px 0 rgba(255,255,255,.12),0 10px 28px rgba(0,0,0,.32)}
.cs-3d .cs-box.R{border-radius:16px 4px 16px 4px}
.cs-3d .cs-box::after{display:none}
.cs-3d .cs-por{width:clamp(52px,8.4vw,86px);margin-top:-34px;border-radius:8px}
.cs-3d .cs-por::after{border-radius:8px}
.cs-3d .cs-name{margin-top:-24px;padding:5px 14px 5px 12px;font-size:clamp(12px,1.7vw,15px);letter-spacing:.16em}
.cs-3d .cs-text{margin-top:7px;min-height:2.6em;font-size:clamp(14px,1.95vw,18px);line-height:1.42;text-shadow:0 1px 2px rgba(0,0,0,.8),0 0 10px rgba(0,0,0,.35)}
.cs-3d .cs-box.narr{background:linear-gradient(90deg,transparent,rgba(4,7,16,.62) 16%,rgba(4,7,16,.62) 84%,transparent);-webkit-backdrop-filter:none;backdrop-filter:none}
.cs-3d .cs-title .ct{font-size:clamp(24px,4.6vw,52px)}
.cs-3d .cs-title{top:63%}
.cs-3d .cs-box{bottom:calc(max(6px,var(--lb) - 46px) + env(safe-area-inset-bottom) * .5)}
.cs-3d .cs-box.cam{width:min(88vw,760px);padding-top:12px}
.cs-3d .cs-box.cam .cs-por{display:none}
.cs-3d .cs-box.cam .cs-name{margin-top:-26px}
.cs-hint{transition:opacity .3s}
.cs-root.cs-talk .cs-hint{opacity:0}
@media (max-aspect-ratio:4/5){.cs-3d .cs-box{width:94vw;padding:9px 12px 10px;gap:10px}.cs-3d .cs-por{width:56px;margin-top:-28px}
  .cs-3d .cs-text{font-size:15px;min-height:2.84em}.cs-3d .cs-name{font-size:12px;letter-spacing:.1em}}
.cs-ban{position:absolute;z-index:82;left:0;right:0;top:34%;transform:translateY(-50%);text-align:center;pointer-events:auto;cursor:pointer;--cs:#38e1ff}
.cs-ban .bg{position:absolute;left:0;right:0;top:50%;height:0;transform:translateY(-50%);
  background:linear-gradient(90deg,transparent,rgba(5,9,20,.86) 18%,rgba(5,9,20,.86) 82%,transparent);-webkit-backdrop-filter:blur(6px);backdrop-filter:blur(6px);
  animation:csBanBg 1.9s ease-in-out forwards}
.cs-ban .bg::before,.cs-ban .bg::after{content:'';position:absolute;left:8%;right:8%;height:2px;background:linear-gradient(90deg,transparent,var(--cs),transparent);box-shadow:0 0 10px var(--cs)}
.cs-ban .bg::before{top:0}.cs-ban .bg::after{bottom:0}
.cs-ban .t{position:relative;font:900 clamp(26px,6vw,62px)/1 var(--nl-font,system-ui);letter-spacing:.1em;text-transform:uppercase;color:#fff;
  text-shadow:0 0 16px var(--cs),0 3px 0 rgba(0,0,0,.6);animation:csBanT 1.9s cubic-bezier(.2,1.2,.3,1) forwards}
.cs-ban .s{position:relative;margin-top:10px;font:700 clamp(12px,2.1vw,19px)/1.2 var(--nl-font,system-ui);letter-spacing:.3em;text-transform:uppercase;color:var(--cs);
  text-shadow:0 1px 2px rgba(0,0,0,.8);animation:csBanS 1.9s ease-out forwards}
@keyframes csBob{0%,100%{transform:translateY(0)}50%{transform:translateY(3px)}}
@keyframes csCaret{0%{opacity:.8}100%{opacity:0}}
@keyframes csBanBg{0%{height:0}14%{height:clamp(84px,17vh,150px)}82%{height:clamp(84px,17vh,150px);opacity:1}100%{height:clamp(84px,17vh,150px);opacity:0}}
@keyframes csBanT{0%{opacity:0;transform:scale(1.4);letter-spacing:.4em;filter:blur(6px)}18%{opacity:1;transform:scale(1);letter-spacing:.1em;filter:none}82%{opacity:1}100%{opacity:0;transform:translateY(-10px)}}
@keyframes csBanS{0%,14%{opacity:0;transform:translateX(-30px)}30%{opacity:1;transform:none}82%{opacity:1}100%{opacity:0}}
`;
function uiHost() { return document.getElementById('ui') || document.body; }
function mk(tag, cls, text) { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
function removeEl(e) { safe(() => { if (e && e.parentNode) e.parentNode.removeChild(e); }); }
function cls(e, c, on) { safe(() => { if (e && e.classList) e.classList[on ? 'add' : 'remove'](c); }); }
/** Title card in/out: 'on' is added a frame later so the CSS tracking/rule transitions actually play. */
function titleIn(el) { if (!el) return; el._off = false; if (typeof setTimeout === 'function') setTimeout(() => { if (!el._off) cls(el, 'on', true); }, 40); else cls(el, 'on', true); }
function titleOut(el) { if (!el) return; el._off = true; cls(el, 'on', false); }

// ------------------------------------------------------------------ dialogue box (shared by 3D and 2D modes)
const CPS = 42;   // typed characters per second
function readTime(text) { return 1.5 + String(text || '').length * 0.05; }

function createDialog(root, npcs, hooks = {}) {
  const box = mk('div', 'cs-box');
  const por = mk('div', 'cs-por');
  const txtw = mk('div', 'cs-txtw');
  const name = mk('div', 'cs-name');
  const text = mk('div', 'cs-text');
  const next = mk('div', 'cs-next');
  txtw.appendChild(name); txtw.appendChild(text); box.appendChild(por); box.appendChild(txtw); box.appendChild(next);
  root.appendChild(box);
  let queue = [], li = -1, line = null, full = '', shown = 0, typed = 0, wait = 0, voiceDone = true, lastSide = 'R', active = false;
  const D = {
    get busy() { return active; },
    get line() { return line; },
    get index() { return li; },
    get typing() { return active && !!line && shown < full.length; },
    get el() { return box; },
    setLines(lines) {
      queue = (Array.isArray(lines) ? lines : []).filter(l => l && (l.text != null && String(l.text).trim() !== ''));
      li = -1; active = queue.length > 0;
      if (active) D.nextLine(); else cls(box, 'on', false);
    },
    nextLine() {
      safe(() => V.voice?.stop?.());
      li++;
      if (li >= queue.length) { active = false; line = null; cls(box, 'on', false); cls(box, 'done', false); cls(root, 'cs-talk', false); hooks.onDone?.(); return; }
      line = queue[li];
      const info = speakerInfo(line.who, npcs, hooks.costumeOf?.(line.who));
      const side = line.side === 'L' || line.side === 'R' ? line.side : (info.kind === 'enemy' ? 'R' : info.kind === 'hero' ? 'L' : (lastSide === 'L' ? 'R' : 'L'));
      if (info.kind !== 'narrator') lastSide = side;
      full = String(line.text); shown = 0; typed = 0; wait = 0; voiceDone = false;
      safe(() => {
        box.className = 'cs-box on' + (info.kind === 'narrator' ? ' narr' : '') + (side === 'R' ? ' R' : '');
        cls(root, 'cs-talk', true);
        box.style.setProperty('--cs', info.color);
        name.textContent = line.name || info.name;
        if (info.title) { const sm = mk('small', null, info.title); name.appendChild(sm); }
        por.style.backgroundImage = info.portrait ? `url("${info.portrait}")` : 'none';
        text.textContent = '';
      });
      const p = safe(() => V.voice?.say?.(info.kind === 'narrator' ? 'anlatici' : info.id, full, { expr: line.expr || 'neutral' }), null);
      if (p && typeof p.then === 'function') p.then(() => { voiceDone = true; }, () => { voiceDone = true; }); else voiceDone = true;
      hooks.onLine?.(line, info);
    },
    /** tap: finish typing, else next line. Returns true if the dialogue consumed the tap. */
    tap() {
      if (!active) return false;
      if (shown < full.length) { shown = full.length; typed = shown; safe(() => { text.textContent = full; }); cls(box, 'done', true); return true; }
      D.nextLine(); return true;
    },
    update(dt) {
      if (!active || !line) return;
      if (shown < full.length) {
        typed += dt * CPS;
        const n = Math.min(full.length, Math.floor(typed));
        if (n !== shown) { shown = n; safe(() => { text.textContent = full.slice(0, shown); }); if (shown >= full.length) cls(box, 'done', true); }
        return;
      }
      wait += dt;
      const rt = readTime(full);
      if (wait >= rt && (voiceDone || wait >= rt + 6)) D.nextLine();   // auto-advance (voice gets up to 6 s extra)
    },
    hide() { active = false; cls(box, 'on', false); cls(root, 'cs-talk', false); },
    dispose() { safe(() => V.voice?.stop?.()); removeEl(box); },
  };
  return D;
}

// ------------------------------------------------------------------ shared runner bits
let current = null;   // {skip()} of the running cutscene / dialogue
export function skipCutscene() { if (!current) return false; current.skip(); return true; }
export function isCutscenePlaying() { return !!current; }

function makeTicker(fn) {
  // Real-time ticker: uses the render loop when it runs (rendered frames), else timers (Node tests / background).
  let stop = false, last = nowMs(), unsub = null, tid = null;
  const R = RenderM.R || {};
  const step = () => { const t = nowMs(); const dt = Math.min(0.1, Math.max(0, (t - last) / 1000)); last = t; safe(() => fn(dt)); };
  if ((R.renderer || R.nogl) && typeof RenderM.onFrame === 'function') unsub = RenderM.onFrame(() => { if (!stop) step(); });
  else { const loop = () => { if (stop) return; step(); tid = setTimeout(loop, 16); }; tid = setTimeout(loop, 16); }
  return () => { stop = true; if (unsub) safe(unsub); if (tid) clearTimeout(tid); };
}
function bindInput(root, onTap, onSkip) {
  const tap = (e) => { if (e && e.target && e.target.closest && e.target.closest('.cs-skip')) return; e?.preventDefault?.(); onTap(); };
  const key = (e) => {
    const k = e.key || e.code;
    if (k === 'Escape') { e.preventDefault?.(); e.stopPropagation?.(); onSkip(); }
    else if (k === ' ' || k === 'Space' || k === 'Enter' || k === 'NumpadEnter') { e.preventDefault?.(); e.stopPropagation?.(); onTap(); }
  };
  safe(() => root.addEventListener('pointerdown', tap));
  if (typeof window !== 'undefined' && window.addEventListener) safe(() => window.addEventListener('keydown', key, true));
  return () => {
    safe(() => root.removeEventListener('pointerdown', tap));
    if (typeof window !== 'undefined' && window.removeEventListener) safe(() => window.removeEventListener('keydown', key, true));
  };
}
function buildRootDOM(mode, title, sub, color) {
  injectCSS(CSS);
  const root = mk('div', 'cs-root ' + (mode === '2d' ? 'cs-2d' : 'cs-3d cs-start'));
  root.setAttribute?.('data-cutscene', mode);
  if (isHex(color)) root.style.setProperty('--cs', color);
  root.appendChild(mk('div', 'cs-lb t')); root.appendChild(mk('div', 'cs-lb b'));
  const fade = mk('div', 'cs-fade'); root.appendChild(fade);
  let titleEl = null;
  if (mode !== '2d') root.appendChild(mk('div', 'cs-vig'));
  if (title) { titleEl = mk('div', 'cs-title'); titleEl.appendChild(mk('span', 'ct', String(title))); titleEl.appendChild(mk('i', 'cr')); if (sub) titleEl.appendChild(mk('small', null, String(sub))); root.appendChild(titleEl); }
  const skip = mk('button', 'cs-skip', 'Atla ⏭'); skip.type = 'button'; skip.setAttribute?.('aria-label', 'Sahneyi atla'); root.appendChild(skip);
  root.appendChild(mk('div', 'cs-hint', 'Devam etmek için dokun'));
  uiHost().appendChild(root);
  return { root, fade, titleEl, skip };
}
function hideSiblings(root) {
  const host = root.parentNode; const saved = [];
  if (!host || !host.children) return () => {};
  for (const c of Array.from(host.children)) { if (c === root) continue; saved.push([c, c.style.visibility]); c.style.visibility = 'hidden'; }
  return () => { for (const [c, v] of saved) safe(() => { c.style.visibility = v || ''; }); };
}
function startMusic() {
  const a = Au.audio; const prev = safe(() => a?.current, null);
  safe(() => a?.music?.('cinematic'));
  return () => { safe(() => { if (a && a.current === 'cinematic' && prev !== 'cinematic') a.music(prev || null); }); };
}

// ------------------------------------------------------------------ 2D dialogue
/** 2D dialogue overlay (portraits, typing text, skip). opts: {title, sub, color, npcs, speed}. */
export function dialogueOnly(lines, opts = {}) {
  opts = opts || {};
  const list = (Array.isArray(lines) ? lines : []).filter(l => l && l.text != null && String(l.text).trim() !== '');
  if (!hasDOM() || (!list.length && !opts.title)) return Promise.resolve({ skipped: !hasDOM(), mode: 'none' });
  if (current) current.skip();
  return new Promise((resolve) => {
    let done = false, stopTick = noop, unbind = noop, dlg = null, dom = null, t = 0, titleHold = opts.title ? 1.4 : 0;
    const speed = clamp(fin(opts.speed, 1), 0.1, 100);
    const stopMusic = opts.music === false ? noop : startMusic();
    const finish = (skipped) => {
      if (done) return; done = true;
      if (current === me) current = null;
      stopTick(); unbind(); dlg?.dispose(); stopMusic();
      if (dom) { cls(dom.root, 'cs-out', true); const r = dom.root; setTimeout(() => removeEl(r), 300); }
      resolve({ skipped: !!skipped, mode: '2d' });
    };
    const me = { skip: () => finish(true) };
    current = me;
    try {
      dom = buildRootDOM('2d', opts.title, opts.sub, opts.color);
      cls(dom.root, 'cs-on', true);
      titleIn(dom.titleEl);
      dom.skip.addEventListener('click', (e) => { e.stopPropagation?.(); finish(true); });
      dlg = createDialog(dom.root, opts.npcs, { onDone: () => finish(false) });
      const begin = () => { titleOut(dom.titleEl); if (list.length) dlg.setLines(list); else finish(false); };
      if (!titleHold) begin();
      unbind = bindInput(dom.root, () => { if (titleHold > 0) { titleHold = 0; begin(); return; } dlg.tap(); }, () => finish(true));
      const cap = 30 + list.reduce((s, l) => s + readTime(l.text) + 8, 0);
      stopTick = makeTicker((dt) => {
        dt *= speed; t += dt;
        if (titleHold > 0) { titleHold -= dt; if (titleHold <= 0) begin(); }
        else dlg.update(dt);
        if (t > cap) finish(false);
      });
    } catch (e) { warn(e); finish(false); }
  });
}

// ------------------------------------------------------------------ 3D scene building
function plainScene() {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#0a1124');
  scene.fog = new THREE.Fog('#0a1124', 18, 70);
  const own = [];
  scene.add(new THREE.HemisphereLight('#9fc4ff', '#1a1420', 1.15));
  const dl = new THREE.DirectionalLight('#ffffff', 1.6); dl.position.set(6, 12, 8); scene.add(dl);
  const rim = new THREE.DirectionalLight('#38e1ff', 0.8); rim.position.set(-8, 5, -10); scene.add(rim);
  const gGeo = new THREE.CircleGeometry(40, 48); const gMat = new THREE.MeshStandardMaterial({ color: '#141b2e', roughness: 0.85, metalness: 0.15 });
  const ground = new THREE.Mesh(gGeo, gMat); ground.rotation.x = -Math.PI / 2; scene.add(ground); own.push(gGeo, gMat);
  const rGeo = new THREE.RingGeometry(7.8, 8, 64); const rMat = new THREE.MeshBasicMaterial({ color: '#38e1ff', transparent: true, opacity: 0.35 });
  const ring = new THREE.Mesh(rGeo, rMat); ring.rotation.x = -Math.PI / 2; ring.position.y = 0.01; scene.add(ring); own.push(rGeo, rMat);
  return { scene, heroSpawn: new THREE.Vector3(0, 0, 0), update: noop, dispose() { for (const o of own) safe(() => o.dispose()); }, plain: true };
}
function qualityName() { const q = RenderM.R?.quality; return q === 'ultra' ? 'high' : (q === 'low' || q === 'medium' || q === 'high' ? q : 'high'); }

function buildActor(a, i, q) {
  const id = String(a?.id || '');
  const hero = safe(() => Heroes.HERO?.[id], null);
  let rig = null, style = 'brawler', kind = 'hero';
  if (hero) {
    rig = safe(() => Hum.buildHero?.(hero, a.costume || heroCostume(id), { quality: q }), null);
    style = hero.anim || 'brawler';
  } else {
    const ed = enemyDefOf(id);
    kind = 'enemy';
    rig = safe(() => En.buildEnemy?.(id), null);
    style = ed?.anim || 'brawler';
  }
  if (!rig || !rig.root) return null;
  const anim = safe(() => Anim.createAnimator?.(rig, style), null);
  const p = Array.isArray(a.pos) ? a.pos : [(i - 1) * 2.2, 0];
  rig.root.position.set(fin(+p[0], 0), 0, fin(+p[1], 0));
  const sc = fin(a.scale, 1); if (sc !== 1 && sc > 0) rig.root.scale.multiplyScalar(sc);
  if (a.hidden) rig.root.visible = false;
  const act = { i, id, kind, rig, anim, def: a, moving: null, headY: fin(rig.headY, fin(rig.height, 1.8) * 0.92) * (sc > 0 ? sc : 1) };
  return act;
}
function faceTo(act, x, z) { const p = act.rig.root.position; const dx = x - p.x, dz = z - p.z; if (dx * dx + dz * dz > 1e-6) act.rig.root.rotation.y = Math.atan2(dx, dz); }
function applyFacing(act, f, actors, camFrom) {
  const r = act.rig.root;
  if (typeof f === 'number' && Number.isFinite(f)) { r.rotation.y = f; return; }
  if (Array.isArray(f) && f.length >= 2) { faceTo(act, fin(+f[0]), fin(+f[1])); return; }
  const j = idxOf(f);
  if (j >= 0 && actors[j] && actors[j] !== act) { const q = actors[j].rig.root.position; faceTo(act, q.x, q.z); return; }
  // default: toward the centroid of the other actors, else toward the first camera
  let cx = 0, cz = 0, n = 0;
  for (const o of actors) if (o && o !== act) { cx += o.rig.root.position.x; cz += o.rig.root.position.z; n++; }
  if (n) faceTo(act, cx / n, cz / n); else if (camFrom) faceTo(act, camFrom[0], camFrom[2]);
}
const HOLD = new Set(['dead', 'victory', 'team_pose', 'stun', 'block', 'beam_hold', 'charge_loop', 'fly_idle', 'air_idle', 'run', 'fly', 'idle']);
function playClip(act, spec) {
  if (!act || !act.anim || spec == null) return;
  const o = typeof spec === 'string' ? { clip: spec } : spec;
  const clip = String(o.clip || o.anim || 'idle');
  const go = () => safe(() => act.anim.play(clip, {
    loop: o.loop, speed: o.speed,
    onEnd: HOLD.has(clip) || o.loop ? undefined : () => safe(() => act.anim.play('idle')),
  }));
  if (fin(o.delay, 0) > 0) act.pending = { t: fin(o.delay), go }; else go();
}
/** Auto camera for a shot without cam: frame all visible actors from the front. */
function autoCam(actors) {
  let cx = 0, cz = 0, n = 0, h = 1.8;
  for (const a of actors) if (a && a.rig.root.visible) { cx += a.rig.root.position.x; cz += a.rig.root.position.z; h = Math.max(h, fin(a.rig.height, 1.8)); n++; }
  if (n) { cx /= n; cz /= n; }
  let spread = 0; for (const a of actors) if (a && a.rig.root.visible) spread = Math.max(spread, Math.hypot(a.rig.root.position.x - cx, a.rig.root.position.z - cz));
  const d = 4.5 + spread * 1.4 + h * 0.8;
  return { from: [cx + d * 0.35, h * 0.9 + 0.6, cz + d], to: [cx + d * 0.25, h * 0.85 + 0.5, cz + d * 0.92], look: [cx, h * 0.62, cz], dur: 3, ease: 'sine' };
}

// ------------------------------------------------------------------ cinematography (framing, three-point light, depth haze)
/** Face height (world y above the feet) of an actor: humanoids report headCenterY, others use a body ratio. */
function faceYOf(act) {
  const rig = act.rig, h = fin(rig.height, 1.8);
  const ratio = fin(rig.headCenterY, 0) > 0 && h > 0 ? clamp(rig.headCenterY / h, 0.6, 0.98) : (act.kind === 'enemy' ? 0.84 : 0.92);
  return act.headY * ratio;
}
function actColor(act) {
  const id = act.id;
  const hero = safe(() => Heroes.HERO?.[id], null);
  if (hero && isHex(hero.model?.colors?.glow)) return hero.model.colors.glow;
  const ed = hero ? null : enemyDefOf(id);
  if (ed && isHex(ed.model?.colors?.glow)) return ed.model.colors.glow;
  if (ed && isHex(ed.color)) return ed.color;
  return '#9fd8ff';
}
/** Nearest visible actor (horizontal distance) to a world point, within its body radius + slack. */
function actorNear(actors, x, z, slack = 1.0) {
  let best = null, bd = Infinity;
  for (const a of actors) {
    if (!a || !a.rig.root.visible) continue;
    const p = a.rig.root.position, d = Math.hypot(p.x - x, p.z - z);
    if (d < fin(a.rig.radius, 0.5) + slack && d < bd) { bd = d; best = a; }
  }
  return best;
}
/** Default lens by subject distance (close-ups get a longer lens), widened on portrait screens so the subject stays in frame. */
function lensFor(dist) { return dist < 3.6 ? 36 : dist < 6.5 ? 42 : 50; }
function portraitFov(fov, aspect, keep = 0.62) {
  if (!(aspect > 0) || aspect >= 1.25) return fov;
  const hf = 2 * Math.atan(Math.tan(fov * Math.PI / 360) * 1.6);                  // horizontal fov the shot was framed for (16:10)
  const need = 2 * Math.atan(Math.tan(hf * keep / 2) / aspect) * 180 / Math.PI;   // keep ~62% of it on a tall screen (close-ups less: chest-up)
  return clamp(Math.max(fov, need), fov, 78);
}
/**
 * Prepare an authored camera: lens default, and — when it frames one actor closely — re-aim it at that actor's FACE height
 * (data authors use one look height for everyone; a 3 m boss and a 1.6 m hero both get eye-level close-ups). Never mutates input.
 */
function prepCam(cam, actors) {
  const f = v3(cam.from, [0, 2.2, 7]) || [0, 2.2, 7], l = v3(cam.look, [0, 1.4, 0]) || [0, 1.4, 0];
  const to = v3(cam.to, f) || f, lt = v3(cam.lookTo, l) || l;
  const dist = Math.hypot(to[0] - lt[0], to[1] - lt[1], to[2] - lt[2]);
  const out = { ...cam, from: f, to, look: l, lookTo: lt, _dist: dist };
  if (!Number.isFinite(cam.fov)) out.fov = lensFor(dist);
  if (cam.follow == null && dist < 6.5) {
    const sub = actorNear(actors, lt[0], lt[2], 0.9);
    if (sub) {
      out.subject = sub;
      // compose: aim a little below the face so the eyes sit in the upper third (clear of the subtitle band)
      let dy = faceYOf(sub) - 0.06 * Math.max(1, sub.headY / 1.85) - lt[1];
      if (!(Math.abs(dy) > 0.06 && Math.abs(dy) < 3)) dy = 0;
      const hr = headroom(dist, fin(out.fov, 42));
      out.look = [l[0], l[1] + dy - hr, l[2]]; out.lookTo = [lt[0], lt[1] + dy - hr, lt[2]];
      out.from = [f[0], f[1] + dy * 0.85, f[2]]; out.to = [to[0], to[1] + dy * 0.85, to[2]];
    }
  }
  return out;
}
/**
 * Dialogue close-up on a speaker: over-the-shoulder of the listener when they stand close, else a 3/4 front close-up along
 * the eyeline. side (±1) keeps the camera on one side of the line of action (180° rule). Slow push-in for the line's length.
 */
function dialogCam(sp, other, side, dur, aspect) {
  const P = sp.rig.root.position, s = Math.max(1, sp.headY / 1.85), fy = faceYOf(sp);
  let ux, uz, sep = 0;
  if (other) { ux = other.rig.root.position.x - P.x; uz = other.rig.root.position.z - P.z; sep = Math.hypot(ux, uz); }
  if (!other || sep < 0.3) { const r = sp.rig.root.rotation.y; ux = Math.sin(r); uz = Math.cos(r); sep = 0; }
  const n = Math.hypot(ux, uz) || 1; ux /= n; uz /= n;
  let px = uz * side, pz = -ux * side;
  const ry = sp.rig.root.rotation.y, fwx = Math.sin(ry), fwz = Math.cos(ry);
  const facesOther = !!other && sep > 0 && fwx * ux + fwz * uz > 0.35;
  const ots = facesOther && sep < 3.6;
  let from;
  if (ots) {                         // shallow over-the-shoulder of the listener, lens at the speaker's chest/chin line
    const O = other.rig.root.position, oy = faceYOf(other);
    const back = 0.95 + 0.15 * Math.max(1, other.headY / 1.85);
    from = [O.x + ux * back + px * 0.78, clamp(fy - 0.1 * s, oy * 0.9, oy * 1.04), O.z + uz * back + pz * 0.78];
  } else {                           // 3/4 front close-up at chest height (slight heroic low angle), along where the speaker faces
    let bx = ux, bz = uz;
    if (!facesOther) {               // side-by-side line-ups: don't shoot a profile — swing toward the speaker's front
      bx = fwx + (other ? ux * 0.3 : 0); bz = fwz + (other ? uz * 0.3 : 0);
      const bl = Math.hypot(bx, bz) || 1; bx /= bl; bz /= bl;
      px = bz; pz = -bx;
      if (other && px * ux + pz * uz < 0) { px = -px; pz = -pz; }   // 3/4 offset toward the listener's side
    }
    const d = Math.max(1.75 + 0.8 * s, fin(sp.rig.radius, 0.5) * 2.3 + 1.1);   // bulky bosses: step back so they fit
    from = [P.x + bx * d * 0.92 + px * d * 0.34, fy - 0.2 * s, P.z + bz * d * 0.92 + pz * d * 0.34];   // ~35° three-quarter
  }
  const fov = s > 1.4 ? 38 : 33;      // giants: a slightly wider lens so the head-and-chest close-up has air around it
  const d0 = Math.hypot(P.x - from[0], P.z - from[2]);
  // composition: eyes on the upper third, speaker off-centre on the side away from the listener (looking room)
  let fx = P.x - from[0], fz = P.z - from[2]; const fl = Math.hypot(fx, fz) || 1; fx /= fl; fz /= fl;
  const rx = -fz, rz = fx;                                         // camera right
  let away = side;                                                 // which screen side the listener is NOT on
  if (other) { const O = other.rig.root.position; away = ((O.x - from[0]) * rx + (O.z - from[2]) * rz) > 0 ? -1 : 1; }
  const tall = aspect > 0 && aspect < 1.25;
  const hx = d0 * Math.tan(fov * Math.PI / 360) * (aspect > 0 ? Math.min(aspect, 2.4) : 1.6);
  const xoff = (tall ? 0.06 : ots ? 0.2 : 0.16) * hx * away;   // tall phones: nearly centred, the screen is narrow
  const look = [P.x - rx * xoff, fy - 0.03 * s - headroom(d0, portraitFov(fov, aspect, CLOSE_KEEP)), P.z - rz * xoff];
  const to = [from[0] + (look[0] - from[0]) * 0.08 + px * 0.14, from[1] + 0.02, from[2] + (look[2] - from[2]) * 0.08 + pz * 0.14];
  const lookTo = [look[0], look[1] + 0.015, look[2]];
  const dist = Math.hypot(to[0] - look[0], to[1] - look[1], to[2] - look[2]);
  return { from, to, look, lookTo, dur, ease: 'smooth', fov, subject: sp, _dist: dist };
}
const CLOSE_KEEP = 0.46;   // tall screens: share of the 16:10 width a speaker close-up keeps (chest-up instead of full body)
/** World drop of the aim point below the eyes that puts them ~30% above frame centre (vertical fov in degrees). */
function headroom(dist, fov) { return clamp(dist, 0, 7) * Math.tan(fov * Math.PI / 360) * 0.3; }
/** Which side of the speaker→listener line the camera currently is on (±1). */
function lineSide(sp, other, cx, cz) {
  if (!other) return 1;
  const P = sp.rig.root.position, O = other.rig.root.position;
  const ux = O.x - P.x, uz = O.z - P.z, vx = cx - P.x, vz = cz - P.z;
  const c = uz * vx - ux * vz;
  return c < 0 ? -1 : 1;
}

/**
 * Three-point light rig for actors: warm key (camera side), cool fill (opposite, low), coloured rim (behind the subject).
 * SpotLights with soft cones so they light the actors, not the whole arena (keeps the background darker = depth).
 * Light count is fixed for the cutscene (no shader recompiles); medium skips the fill.
 */
const KEY_E = 2.0, FILL_E = 0.7, RIM_E = 4.6;   // target illuminance at the subject
function makeLightRig(scene, q) {
  const own = [];
  const mkSpot = (color) => {
    const l = new THREE.SpotLight(color, 0, 0, 0.6, 0.85, 2);
    l.castShadow = false; scene.add(l); scene.add(l.target); own.push(l); return l;
  };
  const key = mkSpot('#ffe6cc'), rim = mkSpot('#bfe6ff'), fill = q === 'medium' ? null : mkSpot('#8fb4ff');
  const rimCol = new THREE.Color(), white = new THREE.Color('#ffffff');
  const c = new THREE.Vector3();
  const rig = {
    subjectColor: '#9fd8ff', k: 0,
    setColor(hex) { if (hex === rig.subjectColor) return; rig.subjectColor = hex; safe(() => { rimCol.set(hex).lerp(white, 0.42); rim.color.copy(rimCol); }); },
    /** Aim at center (cx,cy,cz) of radius rad, seen from camera (camX,camZ). */
    place(cx, cy, cz, rad, camX, camZ, gain) {
      let fx = cx - camX, fz = cz - camZ; const fl = Math.hypot(fx, fz) || 1; fx /= fl; fz /= fl;
      const rx = fz, rz = -fx;                                   // camera-right on the ground plane
      const L = Math.max(3.2, rad * 1.5 + 2.8);
      const ang = clamp(Math.atan((rad + 1.1) / L) * 1.35, 0.32, 1.05);
      const set = (l, ox, oy, oz, E) => {
        if (!l) return;
        l.position.set(cx + ox * L, cy + oy * L, cz + oz * L);
        l.target.position.set(cx, cy, cz); l.target.updateMatrixWorld();
        l.angle = ang; l.intensity = E * L * L * gain * (1 + oy * oy);   // E·d² (decay 2), compensating the vertical leg
      };
      set(key, -fx * 0.62 + rx * 0.62, 0.62, -fz * 0.62 + rz * 0.62, KEY_E);
      set(fill, -fx * 0.7 - rx * 0.68, 0.22, -fz * 0.7 - rz * 0.68, FILL_E);
      set(rim, fx * 0.78 - rx * 0.32, 0.55, fz * 0.78 - rz * 0.32, RIM_E);
    },
    off() { for (const l of own) l.intensity = 0; },
    dispose() { for (const l of own) safe(() => { scene.remove(l.target); scene.remove(l); l.dispose?.(); }); },
    center: c,
  };
  rig.setColor('#9fd8ff'); rig.subjectColor = null;
  return rig;
}

/**
 * Arena point/spot lights are placed for gameplay; a cutscene can stand actors right next to one (lava glow at the arena centre)
 * and blow the speaker out. Scale each such light so its illuminance at any actor's chest stays under a cap.
 */
const PRACTICAL_CAP = 2.2;
function tamePracticals(scene, actors) {
  const lp = new THREE.Vector3();
  scene.traverse((l) => {
    if (!(l.isPointLight || l.isSpotLight) || !(l.intensity > 0)) return;
    l.getWorldPosition(lp);
    let maxE = 0;
    for (const a of actors) {
      const p = a.rig.root.position, d = Math.hypot(p.x - lp.x, p.y + a.headY * 0.6 - lp.y, p.z - lp.z);
      if (l.distance > 0 && d >= l.distance) continue;
      const E = l.intensity / Math.pow(Math.max(0.6, d), l.decay > 0 ? l.decay : 0);
      if (E > maxE) maxE = E;
    }
    if (maxE > PRACTICAL_CAP) l.intensity *= PRACTICAL_CAP / maxE;
  });
}

/**
 * Depth haze: thickens the arena fog just behind the subject (shallow-depth look without a DOF pass). Keeps the fog TYPE the
 * arena chose (no recompiles), only moves density/near/far toward a target; never thinner than the arena's own fog.
 */
function makeDepthFog(scene) {
  const fog = scene.fog;
  if (!fog) return null;
  const base = { density: fog.density, near: fog.near, far: fog.far, color: fog.color.clone() };
  const dark = base.color.clone().multiplyScalar(0.72);
  const cur = { v: 0, init: false };
  return {
    /** sd = camera→subject distance. snap on cuts. */
    update(sd, dt, snap) {
      const k = clamp(1.3 - sd / 14, 0.35, 1);                // close-ups: thick haze, wide shots: barely more than the arena's
      if (fog.isFogExp2) {
        const tgt = Math.max(base.density, 0.82 / (sd + 20) * k);
        cur.v = snap || !cur.init ? tgt : cur.v + (tgt - cur.v) * (1 - Math.exp(-dt * 3));
        fog.density = cur.v;
      } else {
        const near = sd + 1.5, far = near + 1.7 / Math.max(1e-4, 0.82 / (sd + 20) * k);
        const tf = Math.min(base.far, far), tn = Math.min(base.near, near);
        cur.v = snap || !cur.init ? tf : cur.v + (tf - cur.v) * (1 - Math.exp(-dt * 3));
        fog.far = cur.v; fog.near = Math.min(tn, cur.v * 0.5);
      }
      cur.init = true;
    },
    darken(on) { fog.color.copy(on ? dark : base.color); },
    restore() { fog.density = base.density; if (base.near != null) fog.near = base.near; if (base.far != null) fog.far = base.far; fog.color.copy(base.color); },
  };
}

// ------------------------------------------------------------------ 3D cutscene
/** Play an in-engine cutscene. opts: {speed (time multiplier, tests), force3d (ignore quality/renderer checks), force2d}. */
export function playCutscene(def, opts = {}) {
  def = def && typeof def === 'object' ? def : {};
  opts = opts || {};
  if (!hasDOM()) return Promise.resolve({ skipped: true, shots: 0, mode: 'none', headless: true });
  const shotsIn = (Array.isArray(def.shots) ? def.shots : []).filter(s => s && typeof s === 'object');
  const actorsIn = (Array.isArray(def.actors) ? def.actors : []).filter(a => a && a.id);
  const R = RenderM.R || {};
  const lowQ = R.quality === 'low' || (!R.renderer && !opts.force3d);
  if (opts.force2d || !actorsIn.length || (lowQ && !opts.force3d)) {
    const lines = [];
    for (const s of shotsIn) for (const l of (Array.isArray(s.lines) ? s.lines : [])) lines.push(l);
    if (Array.isArray(def.lines)) lines.push(...def.lines);
    return dialogueOnly(lines, { title: def.title, sub: def.sub, color: def.color, npcs: def.npcs, speed: opts.speed, music: opts.music })
      .then(r => ({ ...r, shots: shotsIn.length }));
  }
  if (current) current.skip();
  return new Promise((resolve) => {
    let done = false, stopTick = noop, unbind = noop, restoreUI = noop, stopMusic = noop, dom = null, dlg = null;
    let arena = null, fx = null, camera = null, scene = null, ourComposer = null;
    const actors = [];
    let live = [];
    const saved = { scene: R.scene, camera: R.camera, composer: R.composer, bloom: R.bloom };
    const speed = clamp(fin(opts.speed, 1), 0.1, 100);
    let si = -1, shot = null, camDef = null, shotT = 0, camDur = 3, linesDone = true, fxQueue = [], shakeAmp = 0, fadeT = 0, totalT = 0, played = 0;
    let heldLines = null, lineCam = null, lineT = 0, autoShot = false, snap = true, speaker = null, lightRig = null, depthFog = null, savedGrade, gradeSet = false;
    const camPos = new THREE.Vector3(), camLook = new THREE.Vector3(), lookS = new THREE.Vector3();

    const finish = (skipped, after) => {
      if (done) return; done = true;
      if (current === me) current = null;
      stopTick(); unbind(); dlg?.dispose(); stopMusic(); restoreUI();
      if (dom) { cls(dom.root, 'cs-out', true); const r = dom.root; setTimeout(() => removeEl(r), 320); }
      // restore the previous renderer state (only if nobody else took over meanwhile)
      safe(() => {
        if (R.scene === scene || R.scene == null) {
          R.scene = saved.scene; R.camera = saved.camera; R.composer = saved.composer; R.bloom = saved.bloom;
          if (saved.camera && typeof RenderM.resize === 'function' && typeof window !== 'undefined') RenderM.resize();
        }
      });
      if (ourComposer && ourComposer !== saved.composer) safe(() => { ourComposer.dispose?.(); });
      safe(() => lightRig?.dispose());
      safe(() => depthFog?.restore());
      safe(() => { if (gradeSet && scene) scene.userData.grade = savedGrade; });
      for (const a of live) { safe(() => a.anim?.dispose?.()); safe(() => a.rig.dispose?.()); safe(() => a.rig.root.parent?.remove(a.rig.root)); }
      safe(() => fx?.dispose?.());
      safe(() => arena?.dispose?.());
      const res = { skipped: !!skipped, shots: played, mode: '3d' };
      if (typeof after === 'function') Promise.resolve(safe(after, null)).then((r) => resolve({ ...res, ...(r || {}) }), () => resolve(res));
      else resolve(res);
    };
    const me = { skip: () => finish(true) };
    current = me;

    function startShot(i) {
      si = i;
      if (si >= shotsIn.length) { finish(false); return; }
      shot = shotsIn[si]; played++;
      shotT = 0; fxQueue = [];
      if (shot.fade && dom) { fadeT = 0.22; cls(dom.fade, 'on', true); }
      for (const j of (Array.isArray(shot.show) ? shot.show : [])) { const a = actors[idxOf(j)]; if (a) a.rig.root.visible = true; }
      for (const j of (Array.isArray(shot.hide) ? shot.hide : [])) { const a = actors[idxOf(j)]; if (a) a.rig.root.visible = false; }
      autoShot = !(shot.cam && typeof shot.cam === 'object' && (Array.isArray(shot.cam.from) || shot.cam.follow != null));
      let cd = shot.cam && typeof shot.cam === 'object' && Array.isArray(shot.cam.from) ? shot.cam : autoCam(live);
      if (shot.cam && !Array.isArray(shot.cam.from) && shot.cam.follow != null) cd = { ...autoCam(live), ...shot.cam };
      camDef = safe(() => prepCam(cd, live), cd);
      camDur = Math.max(0.2, fin(shot.cam?.dur, fin(shot.dur, camDef.dur || 3)));
      lineCam = null; lineT = 0; snap = true; if (speaker) safe(() => speaker.rig.faceRig?.talk?.(0)); speaker = null;
      const anims = shot.anims && typeof shot.anims === 'object' ? shot.anims : {};
      for (const k of Object.keys(anims)) playClip(actors[idxOf(k)], anims[k]);
      const moves = shot.moves && typeof shot.moves === 'object' ? shot.moves : {};
      for (const k of Object.keys(moves)) {
        const a = actors[idxOf(k)], m = moves[k];
        if (!a || !m || !Array.isArray(m.to)) continue;
        const p = a.rig.root.position;
        a.moving = { fx: p.x, fz: p.z, tx: fin(+m.to[0], p.x), tz: fin(+m.to[1], p.z), t: 0, dur: Math.max(0.2, fin(m.dur, 1.6)), run: m.run !== false };
        faceTo(a, a.moving.tx, a.moving.tz);
        safe(() => { a.anim?.play(a.moving.run ? 'run' : 'idle'); a.anim?.setMove?.(1); });
      }
      for (const f of (Array.isArray(shot.fx) ? shot.fx : [])) fxQueue.push(typeof f === 'string' ? { type: f, t: 0.15 } : { ...f, t: fin(f.t, 0.15) });
      shakeAmp = Math.max(shakeAmp, clamp(fin(shot.shake, 0), 0, 1));
      const lines = Array.isArray(shot.lines) ? shot.lines : [];
      linesDone = !lines.some(l => l && l.text != null && String(l.text).trim() !== '');
      heldLines = null;
      if (linesDone) dlg.hide();
      else if (dom?.titleEl && dom.titleEl._hold > 0) { heldLines = lines; dlg.hide(); }   // title card first, then the first line
      else dlg.setLines(lines);
    }
    function endTitle() {
      if (!dom?.titleEl) return;
      dom.titleEl._hold = 0; titleOut(dom.titleEl);
      if (heldLines) { const l = heldLines; heldLines = null; dlg.setLines(l); }
    }
    function actorPos(j, out) {
      const a = actors[idxOf(j)];
      if (!a) return null;
      out.copy(a.rig.root.position); out.y += a.headY * 0.6; return out;
    }
    const _fp = new THREE.Vector3(), _fq = new THREE.Vector3();
    function fireFx(f) {
      if (!fx) return;
      const color = isHex(f.color) ? f.color : undefined;
      let pos = null;
      if (f.actor != null) pos = actorPos(f.actor, _fp);
      if (!pos) { const at = v3(f.at, [0, 1, 0]); pos = at ? _fp.set(at[0], at[1], at[2]) : _fp.copy(camLook); }
      const type = String(f.type || f.key || 'explosion');
      const o = { ...f, color }; delete o.t; delete o.type; delete o.actor; delete o.at;
      if (type === 'flash') { safe(() => fx.flash?.(color || '#ffffff', fin(f.alpha, 0.6))); return; }
      if (type === 'beam' || type === 'lightning') {
        let to = null;
        if (f.to != null && !Array.isArray(f.to)) to = actorPos(f.to, _fq);
        if (!to) { const tt = v3(f.to, [pos.x, pos.y + 6, pos.z]) || [pos.x, pos.y + 6, pos.z]; to = _fq.set(tt[0], tt[1], tt[2]); }
        safe(() => fx[type]?.(pos.clone(), to.clone(), o)); return;
      }
      if (type === 'text') { safe(() => fx.text?.(pos.clone(), String(f.text || ''), color || '#ffffff')); return; }
      if (['explosion', 'burst', 'ring', 'pillar'].includes(type) && typeof fx[type] === 'function') { safe(() => fx[type](pos.clone(), o)); return; }
      safe(() => fx.byKey?.(type, pos.clone(), o));
    }
    /** Dialogue coverage: cut to the speaker's face when the shot is a close-up of someone else, or has no authored camera. */
    function cutForLine(sp, line) {
      if (!sp) return;                                                 // narrator / off-screen voice: hold the current camera
      if (autoShot && si === 0 && dlg.index === 0) return;   // the opening line plays over the establishing shot
      const framed = lineCam ? lineCam.subject : camDef.subject;
      const authoredClose = !autoShot && camDef.subject && camDef.follow == null;
      if (!autoShot && !authoredClose) return;                         // authored wide/moving shot: keep the director's camera
      if (!autoShot && sp === camDef.subject) { if (lineCam) { lineCam = null; snap = true; } return; }
      if (framed === sp && lineCam) return;                            // same speaker again: keep rolling
      let other = null, bd = Infinity;                                 // listener = nearest other visible actor (prefer the one framed before)
      if (framed && framed !== sp && framed.rig.root.visible) other = framed;
      else for (const o of live) if (o !== sp && o.rig.root.visible) { const d = o.rig.root.position.distanceTo(sp.rig.root.position); if (d < bd) { bd = d; other = o; } }
      const side = lineSide(sp, other, camera.position.x, camera.position.z);
      lineCam = dialogCam(sp, other, side, Math.max(2.6, readTime(line?.text) + 1.6), camera.aspect);
      lineT = 0; snap = true;
    }
    function tap() {
      if (done) return;
      if (dom?.titleEl && dom.titleEl._hold > 0) { endTitle(); return; }
      if (dlg.busy) { dlg.tap(); return; }
      startShot(si + 1);   // no dialogue left in this shot → cut to the next one
    }
    const _lc = new THREE.Vector3();
    function lightAndHaze(C, dt) {
      if (!lightRig && !depthFog) return;
      const sub = C.subject && C.subject.rig.root.visible ? C.subject : null;
      let cx = 0, cy = 0, cz = 0, rad = 0.6, n = 0, col = null;
      if (sub) { const p = sub.rig.root.position; cx = p.x; cz = p.z; cy = faceYOf(sub) * 0.72; rad = Math.max(0.6, fin(sub.rig.radius, 0.5) + sub.headY * 0.22); col = sub.color; }
      else {
        // group: visible actors inside the view direction (in front of the camera)
        const fx = lookS.x - camPos.x, fz = lookS.z - camPos.z;
        for (const a of live) {
          if (!a.rig.root.visible) continue;
          const p = a.rig.root.position; if ((p.x - camPos.x) * fx + (p.z - camPos.z) * fz < 0) continue;
          cx += p.x; cz += p.z; cy += faceYOf(a) * 0.6; n++;
        }
        if (n) { cx /= n; cz /= n; cy /= n; for (const a of live) if (a.rig.root.visible) { const p = a.rig.root.position; rad = Math.max(rad, Math.hypot(p.x - cx, p.z - cz) + fin(a.rig.radius, 0.5)); } }
        else { cx = lookS.x; cy = Math.max(1, lookS.y); cz = lookS.z; rad = 2.5; }
        col = speaker ? speaker.color : (live[0] && live[0].color);
      }
      const sd = Math.hypot(cx - camPos.x, cy - camPos.y, cz - camPos.z);
      if (lightRig) {
        if (col) lightRig.setColor(col);
        // wide group shots get a gentler rig (the arena's own light carries them), close-ups the full contrast
        const gain = sub ? 1 : clamp(1.15 - rad / 14, 0.45, 1);
        lightRig.place(cx, cy, cz, Math.min(rad, 9), camPos.x, camPos.z, gain);
      }
      if (depthFog) depthFog.update(sd, dt, snap);
      _lc.set(cx, cy, cz);
    }
    function frame(dt) {
      if (done) return;
      dt *= speed; totalT += dt;
      if (totalT > 300) { finish(false); return; }           // hard cap (5 min of cutscene time)
      if (dom && totalT > 0.05) cls(dom.root, 'cs-start', false);
      if (dom?.titleEl && dom.titleEl._hold > 0) { dom.titleEl._hold -= dt; if (dom.titleEl._hold <= 0) endTitle(); }
      if (fadeT > 0) { fadeT -= dt; if (fadeT <= 0) cls(dom.fade, 'on', false); }
      shotT += dt;
      // camera (authored shot, or the dialogue close-up that covers the current line)
      lineT += dt;
      const C = lineCam || camDef, ck = lineCam ? lineT / lineCam.dur : shotT / camDur;
      sampleCam(C, ck, camPos, camLook);
      const fl = !lineCam && camDef.follow != null ? actors[idxOf(camDef.follow)] : null;
      if (fl) { camLook.copy(fl.rig.root.position); camLook.y += faceYOf(fl); }
      if (snap) lookS.copy(camLook); else lookS.lerp(camLook, fl ? 1 - Math.exp(-dt * 5) : 1);   // followed targets: damped, no snapping
      // breathing hand-held drift (tiny, smooth) + smooth noise shake (no white-noise jitter)
      const hd = clamp(fin(C._dist, 5) / 6, 0.4, 1.4) * 0.012;
      camPos.x += Math.sin(totalT * 0.71) * hd; camPos.y += Math.sin(totalT * 0.53 + 1.3) * hd * 0.7;
      if (shakeAmp > 0.001) {
        const s = shakeAmp * 0.3, t = totalT;
        camPos.x += (Math.sin(t * 37.1) * 0.6 + Math.sin(t * 61.7 + 2) * 0.4) * s;
        camPos.y += (Math.sin(t * 43.3 + 1) * 0.6 + Math.sin(t * 71.9) * 0.4) * s;
        camPos.z += Math.sin(t * 29.3 + 4) * s * 0.5;
        shakeAmp *= Math.exp(-dt * 3.2);
      }
      camera.position.copy(camPos); camera.lookAt(lookS);
      {
        const f0 = fin(C.fov, 50), k = clamp(ck, 0, 1);
        const fv = C.fovTo != null ? f0 + (fin(C.fovTo, 50) - f0) * (EASE[C.ease] || EASE.inOut)(k) : f0;
        const fov = portraitFov(fv, camera.aspect, C === lineCam ? CLOSE_KEEP : C.subject ? 0.52 : 0.62);
        if (Math.abs(camera.fov - fov) > 1e-3) { camera.fov = fov; camera.updateProjectionMatrix(); }
      }
      // lighting + depth haze follow the subject
      safe(() => lightAndHaze(C, dt));
      snap = false;
      // speaking mouth while the line types
      if (speaker) safe(() => speaker.rig.faceRig?.talk?.(dlg.typing ? 0.75 : 0));
      // fx timeline
      for (let i = fxQueue.length - 1; i >= 0; i--) if (fxQueue[i].t <= shotT) { const f = fxQueue[i]; fxQueue.splice(i, 1); fireFx(f); }
      // actors
      for (const a of live) {
        if (a.pending) { a.pending.t -= dt; if (a.pending.t <= 0) { const g = a.pending.go; a.pending = null; g(); } }
        if (a.moving) {
          const m = a.moving; m.t += dt; const k = clamp(m.t / m.dur, 0, 1), e = EASE.sine(k);
          a.rig.root.position.x = m.fx + (m.tx - m.fx) * e; a.rig.root.position.z = m.fz + (m.tz - m.fz) * e;
          if (k >= 1) { a.moving = null; safe(() => { a.anim?.setMove?.(0); a.anim?.play('idle'); }); }
        }
        if (a.anim) safe(() => a.anim.update(dt));
      }
      safe(() => arena?.update?.(dt, totalT));
      safe(() => fx?.update?.(dt));
      // dialogue + shot progression
      dlg.update(dt);
      if (!dlg.busy && !heldLines) linesDone = true;
      if (linesDone && shotT >= camDur) startShot(si + 1);
    }

    try {
      const q = qualityName();
      arena = def.arena ? safe(() => Reg.buildAnyArena?.(def.arena, q), null) : null;
      if (!arena || !arena.scene) arena = plainScene();
      scene = arena.scene;
      camera = new THREE.PerspectiveCamera(50, (typeof window !== 'undefined' && window.innerHeight ? window.innerWidth / window.innerHeight : 16 / 9), 0.1, 800);
      fx = safe(() => FXM.createFX?.(scene, camera, { quality: q }), null);
      actorsIn.slice(0, 10).forEach((a, i) => {
        const act = buildActor(a, i, q);
        if (act) { scene.add(act.rig.root); actors[i] = act; }
      });
      for (let i = 0; i < actors.length; i++) if (!actors[i]) actors[i] = null;   // keep indices stable (null = failed build)
      live = actors.filter(Boolean);
      if (!live.length) throw new Error('no actor could be built');
      const firstFrom = shotsIn[0]?.cam?.from;
      for (const a of live) applyFacing(a, a.def.facing, live, Array.isArray(firstFrom) ? firstFrom : null);
      for (const a of live) playClip(a, a.def.anim || 'idle');
      for (const a of live) a.color = actColor(a);
      // cinematic look: tame arena practicals that sit on top of the actors, three-point rig, depth haze, slightly dimmer
      // ambience, stronger vignette/contrast (the arena was built for this cutscene and is disposed with it: no restore needed)
      safe(() => tamePracticals(scene, live));
      lightRig = safe(() => makeLightRig(scene, q), null);
      depthFog = safe(() => makeDepthFog(scene), null);
      safe(() => {
        if (depthFog) { depthFog.darken(true); if (scene.background && scene.background.isColor) scene.background.multiplyScalar(0.8); }
        scene.traverse((o) => { if (o.isHemisphereLight || o.isAmbientLight) o.intensity *= 0.82; });
        const ud = scene.userData || (scene.userData = {});
        ud.envIntensity = (Number.isFinite(ud.envIntensity) ? ud.envIntensity : 0.6) * 0.85;
        savedGrade = ud.grade; gradeSet = true;
        const g = savedGrade && typeof savedGrade === 'object' ? savedGrade : {};
        ud.grade = { ...g, vignette: Math.max(fin(g.vignette, 0.28), 0.4), contrast: fin(g.contrast, 1.04) * 1.04, saturation: fin(g.saturation, 1.06) * 0.97 };
      });
      // DOM + input
      dom = buildRootDOM('3d', def.title, def.sub, def.color);
      restoreUI = hideSiblings(dom.root);
      cls(dom.root, 'cs-on', true);
      if (dom.titleEl) { dom.titleEl._hold = 2.1; titleIn(dom.titleEl); }
      dom.skip.addEventListener('click', (e) => { e.stopPropagation?.(); finish(true); });
      const byId = (who) => live.find(a => a.id === who) || null;
      const look = new THREE.Vector3();
      dlg = createDialog(dom.root, def.npcs, {
        costumeOf: (who) => byId(who)?.def.costume,
        onLine: (line) => {
          const sp = byId(line.who);
          if (speaker && speaker !== sp) safe(() => speaker.rig.faceRig?.talk?.(0));
          speaker = sp && sp.rig.root.visible ? sp : null;
          safe(() => cutForLine(speaker, line));
          safe(() => { const C = lineCam || camDef; cls(dlg.el, 'cam', !!speaker && C && C.subject === speaker); });
          if (sp) {
            safe(() => sp.rig.faceRig?.setExpression?.(line.expr || 'neutral', 1));
            if (line.anim) playClip(sp, line.anim);
            look.copy(sp.rig.root.position); look.y += sp.headY;
            for (const o of live) if (o !== sp) safe(() => o.rig.faceRig?.lookAt?.(look));
            if (!line.expr) safe(() => sp.rig.faceRig?.setExpression?.('neutral', 1));
          }
        },
      });
      unbind = bindInput(dom.root, tap, () => finish(true));
      // renderer
      safe(() => { if (R.renderer) RenderM.show(scene, camera, { bloom: { strength: 0.4, radius: 0.55, threshold: 0.97 } }); else { R.scene = scene; R.camera = camera; } });
      ourComposer = R.composer !== saved.composer ? R.composer : null;
      stopMusic = opts.music === false ? noop : startMusic();
      if (!shotsIn.length) shotsIn.push({ dur: 3 });
      startShot(0);
      frame(0);
      stopTick = makeTicker(frame);
    } catch (e) {
      warn(e);
      // fall back to plain 2D dialogue so the story text is never lost
      const lines = []; for (const s of shotsIn) for (const l of (Array.isArray(s.lines) ? s.lines : [])) lines.push(l);
      finish(false, lines.length ? () => dialogueOnly(lines, { title: def.title, npcs: def.npcs, speed: opts.speed, music: opts.music }) : null);
    }
  });
}

// ------------------------------------------------------------------ banners
function banner(title, sub, color, opts = {}) {
  if (!hasDOM()) return Promise.resolve(false);
  return new Promise((resolve) => {
    let done = false, tid = null, el = null;
    const end = () => { if (done) return; done = true; if (tid) clearTimeout(tid); removeEl(el); resolve(true); };
    try {
      injectCSS(CSS);
      el = mk('div', 'cs-ban');
      if (isHex(color)) el.style.setProperty('--cs', color);
      el.appendChild(mk('div', 'bg')); el.appendChild(mk('div', 't', String(title || '')));
      if (sub) el.appendChild(mk('div', 's', String(sub)));
      el.addEventListener('pointerdown', (e) => { e.preventDefault?.(); end(); });
      uiHost().appendChild(el);
      tid = setTimeout(end, Math.min(2000, Math.max(200, 1950 / clamp(fin(opts.speed, 1), 0.1, 100))));
    } catch (e) { warn(e); end(); }
  });
}
/** Mission start banner (≤ 2 s, tap to dismiss). */
export function missionIntro(title, sub, opts = {}) { return banner(title || 'Görev', sub || 'Görev Başlıyor', opts?.color || '#38e1ff', opts || {}); }
/** Mission end banner (≤ 2 s, tap to dismiss). */
export function missionOutro(win, title, opts = {}) {
  return banner(win ? 'Görev Tamamlandı' : 'Görev Başarısız', title || (win ? 'Zafer!' : 'Tekrar dene'), opts?.color || (win ? '#ffc94a' : '#ff4d5e'), opts || {});
}

// ------------------------------------------------------------------ dev hook (?dev only: screenshot harness; never in normal play)
safe(() => {
  if (typeof window !== 'undefined' && typeof location !== 'undefined' && /[?&]dev(?:[=&]|$)/.test(String(location.search || '')))
    window.__nlCutscene = { playCutscene, dialogueOnly, missionIntro, missionOutro, skipCutscene, sampleCam, EASE };
});
