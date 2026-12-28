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
  font-family:var(--nl-body,system-ui,sans-serif);color:#eaf4ff;-webkit-tap-highlight-color:transparent;--cs:#38e1ff;cursor:pointer}
.cs-root.cs-2d{background:radial-gradient(ellipse at 50% 30%,rgba(30,50,96,.92),rgba(3,5,12,.97) 70%)}
.cs-root.cs-2d::before{content:'';position:absolute;inset:0;background:repeating-linear-gradient(0deg,rgba(56,225,255,.035) 0 2px,transparent 2px 5px);pointer-events:none}
.cs-lb{position:absolute;left:0;right:0;height:0;background:#000;transition:height .45s cubic-bezier(.2,.8,.2,1);z-index:1}
.cs-lb.t{top:0}.cs-lb.b{bottom:0}.cs-root.cs-on .cs-lb{height:9vh}
.cs-fade{position:absolute;inset:0;background:#000;opacity:0;pointer-events:none;z-index:2;transition:opacity .22s}
.cs-fade.on{opacity:1}
.cs-root.cs-start .cs-fade{opacity:1;transition:none}
.cs-skip{position:absolute;z-index:6;top:calc(max(10px,env(safe-area-inset-top)) + 2px);right:max(12px,env(safe-area-inset-right));min-width:76px;min-height:40px;
  padding:6px 14px;border:0;cursor:pointer;color:#eaf4ff;font:700 14px/1 var(--nl-font,system-ui);letter-spacing:.12em;text-transform:uppercase;
  background:rgba(8,14,30,.72);box-shadow:inset 0 0 0 1px rgba(255,255,255,.35);clip-path:polygon(8px 0,100% 0,100% calc(100% - 8px),calc(100% - 8px) 100%,0 100%,0 8px)}
.cs-skip:active{transform:scale(.95)}
.cs-title{position:absolute;z-index:3;left:0;right:0;top:12vh;text-align:center;font:900 clamp(22px,4.6vw,44px)/1.05 var(--nl-font,system-ui);letter-spacing:.08em;
  text-transform:uppercase;color:#fff;text-shadow:0 0 18px var(--cs),0 2px 0 rgba(0,0,0,.6);opacity:0;transition:opacity .5s,transform .5s;transform:translateY(-8px);pointer-events:none}
.cs-title.on{opacity:1;transform:none}
.cs-title small{display:block;margin-top:6px;font-size:.42em;letter-spacing:.3em;color:var(--cs)}
.cs-box{position:absolute;z-index:4;left:50%;transform:translateX(-50%) translateY(14px);bottom:calc(9vh + max(10px,env(safe-area-inset-bottom)));
  width:min(94vw,880px);min-height:96px;display:flex;gap:14px;align-items:stretch;padding:12px 16px 14px;opacity:0;transition:opacity .25s,transform .25s;
  background:linear-gradient(180deg,rgba(10,18,36,.9),rgba(5,9,20,.94));box-shadow:inset 0 0 0 1px rgba(80,200,255,.35),0 8px 30px rgba(0,0,0,.5);
  clip-path:polygon(14px 0,100% 0,100% calc(100% - 14px),calc(100% - 14px) 100%,0 100%,0 14px)}
.cs-box.on{opacity:1;transform:translateX(-50%)}
.cs-box.R{flex-direction:row-reverse}
.cs-box.R .cs-txtw{text-align:right}
.cs-por{flex:0 0 auto;width:clamp(64px,11vw,104px);aspect-ratio:6/7;align-self:flex-end;margin-top:-34px;border:2px solid var(--cs);box-shadow:0 0 16px var(--cs);
  background:#0c1222 center/cover no-repeat;clip-path:polygon(8px 0,100% 0,100% calc(100% - 8px),calc(100% - 8px) 100%,0 100%,0 8px)}
.cs-txtw{flex:1;min-width:0;display:flex;flex-direction:column}
.cs-name{font:800 clamp(15px,2.2vw,20px)/1.1 var(--nl-font,system-ui);letter-spacing:.08em;text-transform:uppercase;color:var(--cs);text-shadow:0 0 10px var(--cs)}
.cs-name small{margin-left:8px;font-size:.7em;letter-spacing:.06em;color:#8aa0bf;text-transform:none;text-shadow:none;font-weight:600}
.cs-text{margin-top:6px;font-size:clamp(15px,2.15vw,19px);line-height:1.38;color:#eaf4ff;min-height:2.7em;white-space:pre-wrap;overflow-wrap:anywhere}
.cs-next{position:absolute;right:16px;bottom:8px;font-size:13px;color:var(--cs);opacity:0;animation:csBob 1s ease-in-out infinite}
.cs-box.R .cs-next{right:auto;left:16px}
.cs-box.done .cs-next{opacity:.9}
.cs-box.narr{justify-content:center}
.cs-box.narr .cs-por,.cs-box.narr .cs-name{display:none}
.cs-box.narr .cs-txtw{text-align:center}
.cs-box.narr .cs-text{font-style:italic;color:#ffe9b0}
.cs-hint{position:absolute;z-index:5;left:0;right:0;bottom:calc(2.6vh + env(safe-area-inset-bottom));text-align:center;font-size:12px;letter-spacing:.2em;color:rgba(255,255,255,.5);pointer-events:none}
.cs-root.cs-out{opacity:0;transition:opacity .3s}
.cs-ban{position:absolute;z-index:82;left:0;right:0;top:34%;transform:translateY(-50%);text-align:center;pointer-events:auto;cursor:pointer;--cs:#38e1ff}
.cs-ban .bg{position:absolute;left:0;right:0;top:50%;height:0;transform:translateY(-50%);background:linear-gradient(90deg,transparent,rgba(5,9,20,.9) 15%,rgba(5,9,20,.9) 85%,transparent);
  box-shadow:0 -2px 0 var(--cs),0 2px 0 var(--cs);animation:csBanBg 1.9s ease-in-out forwards}
.cs-ban .t{position:relative;font:900 clamp(26px,6vw,62px)/1 var(--nl-font,system-ui);letter-spacing:.08em;text-transform:uppercase;color:#fff;
  text-shadow:0 0 22px var(--cs),0 3px 0 rgba(0,0,0,.6);animation:csBanT 1.9s cubic-bezier(.2,1.2,.3,1) forwards}
.cs-ban .s{position:relative;margin-top:8px;font:700 clamp(12px,2.1vw,19px)/1.2 var(--nl-font,system-ui);letter-spacing:.24em;text-transform:uppercase;color:var(--cs);
  animation:csBanS 1.9s ease-out forwards}
@keyframes csBob{0%,100%{transform:translateY(0)}50%{transform:translateY(3px)}}
@keyframes csBanBg{0%{height:0}14%{height:clamp(80px,17vh,150px)}82%{height:clamp(80px,17vh,150px);opacity:1}100%{height:clamp(80px,17vh,150px);opacity:0}}
@keyframes csBanT{0%{opacity:0;transform:scale(1.6);filter:blur(6px)}16%{opacity:1;transform:scale(1);filter:none}82%{opacity:1}100%{opacity:0;transform:translateY(-10px)}}
@keyframes csBanS{0%,14%{opacity:0;transform:translateX(-30px)}30%{opacity:1;transform:none}82%{opacity:1}100%{opacity:0}}
`;
function uiHost() { return document.getElementById('ui') || document.body; }
function mk(tag, cls, text) { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
function removeEl(e) { safe(() => { if (e && e.parentNode) e.parentNode.removeChild(e); }); }
function cls(e, c, on) { safe(() => { if (e && e.classList) e.classList[on ? 'add' : 'remove'](c); }); }

// ------------------------------------------------------------------ dialogue box (shared by 3D and 2D modes)
const CPS = 42;   // typed characters per second
function readTime(text) { return 1.5 + String(text || '').length * 0.05; }

function createDialog(root, npcs, hooks = {}) {
  const box = mk('div', 'cs-box');
  const por = mk('div', 'cs-por');
  const txtw = mk('div', 'cs-txtw');
  const name = mk('div', 'cs-name');
  const text = mk('div', 'cs-text');
  const next = mk('div', 'cs-next', '▼');
  txtw.appendChild(name); txtw.appendChild(text); box.appendChild(por); box.appendChild(txtw); box.appendChild(next);
  root.appendChild(box);
  let queue = [], li = -1, line = null, full = '', shown = 0, typed = 0, wait = 0, voiceDone = true, lastSide = 'R', active = false;
  const D = {
    get busy() { return active; },
    get line() { return line; },
    get index() { return li; },
    setLines(lines) {
      queue = (Array.isArray(lines) ? lines : []).filter(l => l && (l.text != null && String(l.text).trim() !== ''));
      li = -1; active = queue.length > 0;
      if (active) D.nextLine(); else cls(box, 'on', false);
    },
    nextLine() {
      safe(() => V.voice?.stop?.());
      li++;
      if (li >= queue.length) { active = false; line = null; cls(box, 'on', false); cls(box, 'done', false); hooks.onDone?.(); return; }
      line = queue[li];
      const info = speakerInfo(line.who, npcs, hooks.costumeOf?.(line.who));
      const side = line.side === 'L' || line.side === 'R' ? line.side : (info.kind === 'enemy' ? 'R' : info.kind === 'hero' ? 'L' : (lastSide === 'L' ? 'R' : 'L'));
      if (info.kind !== 'narrator') lastSide = side;
      full = String(line.text); shown = 0; typed = 0; wait = 0; voiceDone = false;
      safe(() => {
        box.className = 'cs-box on' + (info.kind === 'narrator' ? ' narr' : '') + (side === 'R' ? ' R' : '');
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
    hide() { active = false; cls(box, 'on', false); },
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
  if (title) { titleEl = mk('div', 'cs-title', String(title)); if (sub) titleEl.appendChild(mk('small', null, String(sub))); root.appendChild(titleEl); }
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
      if (dom.titleEl) cls(dom.titleEl, 'on', true);
      dom.skip.addEventListener('click', (e) => { e.stopPropagation?.(); finish(true); });
      dlg = createDialog(dom.root, opts.npcs, { onDone: () => finish(false) });
      const begin = () => { if (dom.titleEl) cls(dom.titleEl, 'on', false); if (list.length) dlg.setLines(list); else finish(false); };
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
    const camPos = new THREE.Vector3(), camLook = new THREE.Vector3(), tmp = new THREE.Vector3();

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
      camDef = shot.cam && typeof shot.cam === 'object' && Array.isArray(shot.cam.from) ? shot.cam : autoCam(actors);
      if (shot.cam && !Array.isArray(shot.cam.from) && shot.cam.follow != null) camDef = { ...autoCam(actors), ...shot.cam };
      camDur = Math.max(0.2, fin(shot.cam?.dur, fin(shot.dur, camDef.dur || 3)));
      safe(() => { camera.fov = fin(camDef.fov, 50); camera.updateProjectionMatrix(); });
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
      if (!linesDone) dlg.setLines(lines); else dlg.hide();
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
    function tap() {
      if (done) return;
      if (dom?.titleEl && dom.titleEl._hold > 0) { dom.titleEl._hold = 0; cls(dom.titleEl, 'on', false); }
      if (dlg.busy) { dlg.tap(); return; }
      startShot(si + 1);   // no dialogue left in this shot → cut to the next one
    }
    function frame(dt) {
      if (done) return;
      dt *= speed; totalT += dt;
      if (totalT > 300) { finish(false); return; }           // hard cap (5 min of cutscene time)
      if (dom && totalT > 0.05) cls(dom.root, 'cs-start', false);
      if (dom?.titleEl && dom.titleEl._hold > 0) { dom.titleEl._hold -= dt; if (dom.titleEl._hold <= 0) cls(dom.titleEl, 'on', false); }
      if (fadeT > 0) { fadeT -= dt; if (fadeT <= 0) cls(dom.fade, 'on', false); }
      shotT += dt;
      // camera
      sampleCam(camDef, shotT / camDur, camPos, camLook);
      const fl = camDef.follow != null ? actors[idxOf(camDef.follow)] : null;
      if (fl) { camLook.copy(fl.rig.root.position); camLook.y += fl.headY * 0.85; }
      if (shakeAmp > 0.001) {
        const s = shakeAmp * 0.35;
        camPos.x += (Math.random() * 2 - 1) * s; camPos.y += (Math.random() * 2 - 1) * s; camPos.z += (Math.random() * 2 - 1) * s;
        shakeAmp *= Math.exp(-dt * 3.2);
      }
      camera.position.copy(camPos); camera.lookAt(camLook);
      if (camDef.fovTo != null) { const k = clamp(shotT / camDur, 0, 1); camera.fov = fin(camDef.fov, 50) + (fin(camDef.fovTo, 50) - fin(camDef.fov, 50)) * (EASE[camDef.ease] || EASE.inOut)(k); camera.updateProjectionMatrix(); }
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
      if (!dlg.busy) linesDone = true;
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
      // DOM + input
      dom = buildRootDOM('3d', def.title, def.sub, def.color);
      restoreUI = hideSiblings(dom.root);
      cls(dom.root, 'cs-on', true);
      if (dom.titleEl) { dom.titleEl._hold = 2; cls(dom.titleEl, 'on', true); }
      dom.skip.addEventListener('click', (e) => { e.stopPropagation?.(); finish(true); });
      const byId = (who) => live.find(a => a.id === who) || null;
      const look = new THREE.Vector3();
      dlg = createDialog(dom.root, def.npcs, {
        costumeOf: (who) => byId(who)?.def.costume,
        onLine: (line) => {
          const sp = byId(line.who);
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
      safe(() => { if (R.renderer) RenderM.show(scene, camera, { bloom: { strength: 0.75, radius: 0.5, threshold: 0.78 } }); else { R.scene = scene; R.camera = camera; } });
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
