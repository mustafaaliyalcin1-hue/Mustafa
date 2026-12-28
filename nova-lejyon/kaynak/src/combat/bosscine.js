// NOVA LEJYON v2 — boss cinematics (owner: bosscine). CONTRACT_V2.md §6.
//
// export function bossIntro(ctx, boss, opts?)          → Promise  (≤ 4 s, tap-to-skip after 0.6 s)
// export function phaseShift(ctx, boss, phase, opts?)  → Promise  (~1.6 s)
// export function finisher(ctx, boss, opts?)           → Promise  (~1.9 s)
// export function missionBanner(ctx, title, sub, opts?) → Promise (DOM banner, ~2.6 s, never blocks gameplay)
// export function skipCine(ctx)                         → bool     (skip the running cinematic, if any)
// export function isCinematic(ctx)                      → bool
//
// Design notes
// - Every promise ALWAYS resolves (never rejects) and has a hard real-time cap, even if fx/camera/hud/audio/DOM are
//   missing or throw. `ctx.headless` (or no ctx/boss) resolves immediately with no side effects, so sims never hang.
// - Timeline runs on real time (performance.now) via a small setTimeout ticker, so slowmo/hitstop/pause in battle.js
//   can't stall it. Own camera moves are applied from an onFrame callback registered after battle.js', i.e. after the
//   battle camera update and before rendering; the saved camera pose is restored when the shot ends.
// - If a camera director exists (ctx.camera.shot / ctx.director.shot / ctx.cam.shot) it is used instead.
// - Only one cinematic runs at a time per ctx; starting a new one finishes the old one first (cleanup is idempotent).
// - opts.speed (default 1) speeds the whole timeline up (tests).
import * as THREE from 'three';
import * as V from '../audio/voice.js';
import * as RenderM from '../core/render.js';
import { injectCSS } from '../ui/dom.js';

const noop = () => {};
const now = () => (typeof performance !== 'undefined' && performance.now ? performance.now() : Date.now());
const hasDOM = () => typeof document !== 'undefined' && !!document.createElement && !!document.body;
function safe(fn, fb) { try { return fn(); } catch (e) { warn(e); return fb; } }
let warned = 0;
function warn(e) { if (warned++ < 8 && typeof console !== 'undefined') console.warn('[bosscine]', e && e.message ? e.message : e); }
const fin = (v, d = 0) => (typeof v === 'number' && Number.isFinite(v) ? v : d);
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const ease = (k) => (k <= 0 ? 0 : k >= 1 ? 1 : k * k * (3 - 2 * k));
const easeOut = (k) => 1 - Math.pow(1 - clamp(k, 0, 1), 3);

const INTRO_DUR = 3.7, PHASE_DUR = 1.6, FINISH_DUR = 1.9, SKIP_AFTER = 0.6;
const PHASE_COLORS = ['#ffd04a', '#ff8a2a', '#ff2a3a', '#c040ff', '#ffffff'];
const PHASE_SUBS = ['', 'Öfkeleniyor!', 'Son Direniş!', 'Kontrolden Çıktı!', 'Nihai Form!'];

// ------------------------------------------------------------------ helpers
const _origin = new THREE.Vector3();
function posOf(u) { return (u && (u.pos || u.rig?.root?.position)) || _origin; }
function heightOf(u) { return clamp(fin(u?.rig?.height, 2.6), 1, 14); }
function colorOf(u) {
  const c = u?.color || u?.def?.color || u?.def?.model?.colors?.glow;
  return typeof c === 'string' && /^#[0-9a-f]{3,8}$/i.test(c) ? c : '#ff5a3a';
}
function facingOf(u) { return fin(u?.facing, fin(u?.rig?.root?.rotation?.y, 0)); }
function bossName(u) { return String(u?.def?.name || u?.name || 'BOSS'); }
function bossTitle(u) { return String(u?.def?.bossTitle || u?.def?.title || u?.bossTitle || ''); }
function pickLine(v) { if (Array.isArray(v)) return v.length ? v[(Math.random() * v.length) | 0] : ''; return typeof v === 'string' ? v : ''; }
function director(ctx) {
  for (const c of [ctx.director, ctx.cam, ctx.camDirector, ctx.camera]) if (c && typeof c.shot === 'function') return c;
  return null;
}
function threeCam(ctx) {
  for (const c of [ctx.camera, ctx.camera?.camera, ctx.director?.camera, ctx.threeCamera]) if (c && c.isCamera && c.position) return c;
  return null;
}
// Director shot wrapper: we drive slowmo ourselves (slowmo:false) so the boss animation stays visible; end() skips the
// director's shot only if it is still ours and still running (never cuts a later shot short).
function dirShot(dir, name, o) {
  let running = true;
  const r = safe(() => dir.shot(name, { ...o, slowmo: false }), null);
  if (r && typeof r.then === 'function') r.then(() => { running = false; }, () => { running = false; });
  else running = false;
  return { end() { if (running) { running = false; safe(() => (dir.skip || dir.cancelShot || dir.stopShot)?.call(dir)); } } };
}
function audio(ctx, name, o) { safe(() => ctx.audio?.play?.(name, o)); }
function say(ctx, who, text) {
  if (!text) return;
  const v = ctx.voice || V.voice;
  safe(() => v?.say?.(who, text, { expr: 'angry' }));
}
function emitEvt(ctx, name, data) { safe(() => ctx.emit?.(name, data)); }
function allUnits(ctx) { return Array.isArray(ctx.units) ? ctx.units : []; }
function heroesNear(ctx, center, r) {
  const list = safe(() => (typeof ctx.inRadius === 'function' ? ctx.inRadius(center, r, 'hero') : null), null);
  if (Array.isArray(list)) return list;
  return allUnits(ctx).filter(u => u && u.alive !== false && u.side === 'hero' && u.pos && Math.hypot(u.pos.x - center.x, u.pos.z - center.z) <= r + fin(u.radius, 0.5));
}

// ------------------------------------------------------------------ DOM (only inside functions)
const CSS = `
.bc-root{position:absolute;inset:0;z-index:58;pointer-events:none;overflow:hidden;font-family:inherit;--bc:#ff5a3a}
.bc-root.bc-catch{pointer-events:auto}
.bc-lb{position:absolute;left:0;right:0;height:0;background:#000;transition:height .35s cubic-bezier(.2,.8,.2,1)}
.bc-lb.t{top:0}.bc-lb.b{bottom:0}.bc-root.bc-on .bc-lb{height:11vh}
.bc-card{position:absolute;left:0;right:0;top:56%;transform:translateY(-50%);height:min(30vh,190px);display:flex;flex-direction:column;align-items:flex-start;justify-content:center;padding-left:max(6vw,calc(env(safe-area-inset-left) + 16px))}
.bc-slash{position:absolute;left:-10%;width:120%;height:3px;background:linear-gradient(90deg,transparent,var(--bc) 30%,#fff 50%,var(--bc) 70%,transparent);box-shadow:0 0 14px var(--bc);transform:translateX(-110%) skewX(-30deg);opacity:.95}
.bc-slash.s1{top:8%;animation:bcSlash .55s .05s cubic-bezier(.2,.9,.2,1) forwards}
.bc-slash.s2{bottom:10%;height:2px;animation:bcSlashR .6s .18s cubic-bezier(.2,.9,.2,1) forwards}
.bc-slash.s3{top:50%;height:46%;transform:translateX(-110%) skewX(-30deg) translateY(-50%);background:linear-gradient(90deg,transparent,rgba(0,0,0,.72) 12%,rgba(0,0,0,.72) 70%,transparent);box-shadow:none;animation:bcBand .45s cubic-bezier(.2,.9,.2,1) forwards}
.bc-tag{position:relative;font-weight:800;letter-spacing:.42em;font-size:clamp(11px,1.6vw,15px);color:var(--bc);text-shadow:0 0 10px var(--bc);opacity:0;animation:bcIn .4s .3s ease-out forwards}
.bc-name{position:relative;font-weight:900;font-size:clamp(30px,7vw,74px);line-height:1;color:#fff;text-transform:uppercase;letter-spacing:.04em;text-shadow:0 0 18px var(--bc),0 3px 0 rgba(0,0,0,.6);opacity:0;animation:bcName .5s .38s cubic-bezier(.2,1.4,.3,1) forwards}
.bc-title{position:relative;margin-top:6px;font-weight:600;font-style:italic;font-size:clamp(13px,2.2vw,22px);color:#dfe8ff;opacity:0;animation:bcIn .45s .62s ease-out forwards}
.bc-skip{position:absolute;right:max(16px,env(safe-area-inset-right));bottom:calc(11vh + 10px);font-size:12px;letter-spacing:.12em;color:rgba(255,255,255,.65);opacity:0;transition:opacity .3s}
.bc-root.bc-canskip .bc-skip{opacity:1}
.bc-root.bc-out{opacity:0;transition:opacity .28s}
.bc-phase{position:absolute;left:0;right:0;top:38%;text-align:center;transform:translateY(-50%)}
.bc-phase .bc-pn{display:inline-block;font-weight:900;font-size:clamp(34px,8vw,82px);color:#fff;letter-spacing:.08em;text-shadow:0 0 22px var(--bc),0 0 4px var(--bc);animation:bcStamp .42s cubic-bezier(.2,1.6,.3,1) both}
.bc-phase .bc-ps{display:block;margin-top:4px;font-weight:700;font-size:clamp(14px,2.6vw,24px);color:var(--bc);letter-spacing:.2em;opacity:0;animation:bcIn .35s .2s ease-out forwards}
.bc-phase .bc-slash{top:auto;bottom:-14px;animation:bcSlash .5s .05s cubic-bezier(.2,.9,.2,1) forwards}
.bc-banner{position:absolute;left:50%;top:max(14vh,calc(env(safe-area-inset-top) + 60px));transform:translateX(-50%);min-width:min(80vw,520px);padding:10px 34px 12px;text-align:center;background:linear-gradient(90deg,transparent,rgba(6,12,30,.88) 18%,rgba(6,12,30,.88) 82%,transparent);clip-path:polygon(4% 0,100% 0,96% 100%,0 100%);animation:bcBan 2.6s ease-in-out forwards}
.bc-banner .bc-bt{font-weight:900;font-size:clamp(20px,4.4vw,40px);color:#fff;letter-spacing:.06em;text-shadow:0 0 14px var(--bc)}
.bc-banner .bc-bs{font-size:clamp(12px,2vw,17px);color:var(--bc);letter-spacing:.18em;margin-top:2px}
.bc-banner .bc-slash{top:0;height:2px}
.bc-banner .bc-slash.s2{top:auto;bottom:0}
@keyframes bcSlash{to{transform:translateX(0) skewX(-30deg)}}
@keyframes bcSlashR{from{transform:translateX(110%) skewX(-30deg)}to{transform:translateX(0) skewX(-30deg)}}
@keyframes bcBand{to{transform:translateX(0) skewX(-30deg) translateY(-50%)}}
@keyframes bcIn{from{opacity:0;transform:translateX(-24px)}to{opacity:1;transform:none}}
@keyframes bcName{from{opacity:0;transform:scale(1.5) translateX(30px);filter:blur(6px)}to{opacity:1;transform:none;filter:none}}
@keyframes bcStamp{from{opacity:0;transform:scale(2.2)}to{opacity:1;transform:scale(1)}}
@keyframes bcBan{0%{opacity:0;transform:translateX(-50%) scaleX(.2)}12%{opacity:1;transform:translateX(-50%) scaleX(1)}85%{opacity:1}100%{opacity:0;transform:translateX(-50%) translateY(-10px)}}
`;
function uiHost() { return document.getElementById('ui') || document.body; }
function mk(tag, cls, text) { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
function makeRoot(color, catchTaps) {
  if (!hasDOM()) return null;
  return safe(() => {
    injectCSS(CSS);
    const r = mk('div', 'bc-root' + (catchTaps ? ' bc-catch' : ''));
    r.style.setProperty('--bc', color);
    uiHost().appendChild(r);
    return r;
  }, null);
}
function raf(f) { if (typeof requestAnimationFrame === 'function') requestAnimationFrame(f); else setTimeout(f, 16); }
function removeEl(e) { safe(() => { if (e && e.parentNode) e.parentNode.removeChild(e); }); }

// ------------------------------------------------------------------ cinematic runner
// steps: [{t, fn}] fired once at real time t (seconds, unscaled by speed). frame(e) called every tick / render frame.
function runCine(ctx, o) {
  const speed = clamp(fin(o.speed, 1), 0.1, 50);
  const dur = o.dur;
  let done = false, fired = 0, resolveFn = noop, tickT = null, capT = null, unsubFrame = null, canSkip = false;
  const start = now();
  const steps = (o.steps || []).slice().sort((a, b) => a.t - b.t);
  const elapsed = () => ((now() - start) / 1000) * speed;
  const p = new Promise(res => { resolveFn = res; });
  const handle = { name: o.name, skip, finish, get done() { return done; } };

  function fire(e) {
    while (fired < steps.length && steps[fired].t <= e) { const s = steps[fired++]; safe(() => s.fn(e)); if (done) return; }
  }
  function frame() {
    if (done) return;
    const e = elapsed();
    if (!canSkip && e >= (o.skipAfter ?? SKIP_AFTER)) { canSkip = true; safe(() => o.onCanSkip?.()); }
    fire(e);
    if (done) return;
    if (o.frame) safe(() => o.frame(Math.min(e, dur), dur));
    if (e >= dur) finish();
  }
  function tick() { tickT = null; if (done) return; frame(); if (!done) tickT = setTimeout(tick, 16); }
  function skip() {
    if (done) return false;
    if (elapsed() < (o.skipAfter ?? SKIP_AFTER)) return false;
    // run steps flagged `always` that haven't fired yet (e.g. music change)
    for (let i = fired; i < steps.length; i++) if (steps[i].always) safe(() => steps[i].fn(dur));
    fired = steps.length;
    finish(true);
    return true;
  }
  function finish(skipped) {
    if (done) return; done = true;
    if (tickT) clearTimeout(tickT); if (capT) clearTimeout(capT); tickT = capT = null;
    if (unsubFrame) safe(() => unsubFrame()); unsubFrame = null;
    safe(() => o.cleanup?.(!!skipped));
    if (ctx._cine === handle) { ctx._cine = null; ctx.cinematic = false; }
    resolveFn({ skipped: !!skipped, name: o.name });
  }

  // one cinematic at a time
  if (ctx._cine && !ctx._cine.done) safe(() => ctx._cine.finish());
  ctx._cine = handle; ctx.cinematic = true;
  if (typeof RenderM.onFrame === 'function') unsubFrame = safe(() => RenderM.onFrame(frame), null);
  safe(() => o.setup?.(handle));
  capT = setTimeout(() => finish(), Math.ceil((dur / speed + 1.5) * 1000)); // hard cap, always resolves
  tickT = setTimeout(tick, 0);
  frame();
  p.skip = skip; p.handle = handle;
  return p;
}
function resolved(name) { const p = Promise.resolve({ skipped: false, name, headless: true }); p.skip = () => false; return p; }
const isOff = (ctx, boss, needBoss = true) => !ctx || typeof ctx !== 'object' || ctx.headless || ctx.sim === true || (needBoss && (!boss || typeof boss !== 'object'));

// ------------------------------------------------------------------ camera
// Own camera control (only when no director): saves pose, `pose(e, dur, cam)` writes position + look target, restores.
function ownCamera(ctx, poseFn) {
  const cam = threeCam(ctx);
  if (!cam) return { frame: noop, restore: noop };
  const sp = cam.position.clone(), sq = cam.quaternion.clone(), sf = cam.fov;
  const look = new THREE.Vector3();
  let touched = false;
  return {
    frame(e, dur) {
      touched = true;
      const fov = poseFn(e, dur, cam.position, look);
      cam.lookAt(look);
      if (typeof fov === 'number' && cam.isPerspectiveCamera && Math.abs(cam.fov - fov) > 0.01) { cam.fov = fov; cam.updateProjectionMatrix?.(); }
    },
    restore() {
      if (!touched) return;
      cam.position.copy(sp); cam.quaternion.copy(sq);
      if (cam.isPerspectiveCamera && cam.fov !== sf) { cam.fov = sf; cam.updateProjectionMatrix?.(); }
    },
  };
}

// ------------------------------------------------------------------ ground cracks (procedural glowing ribbons)
function spawnCracks(ctx, center, color, size) {
  const scene = ctx.scene;
  if (!scene || typeof scene.add !== 'function') return null;
  return safe(() => {
    const branches = 11, segs = 6, w = 0.13;
    const pos = new Float32Array(branches * segs * 4 * 3), dist = [];
    let vi = 0;
    const quads = [];
    for (let b = 0; b < branches; b++) {
      let a = (b / branches) * Math.PI * 2 + (Math.random() - 0.5) * 0.5;
      let x = Math.cos(a) * 0.6, z = Math.sin(a) * 0.6, d = 0.6;
      const len = size * (0.55 + Math.random() * 0.6);
      for (let s = 0; s < segs; s++) {
        a += (Math.random() - 0.5) * 0.9;
        const l = len / segs;
        const nx = x + Math.cos(a) * l, nz = z + Math.sin(a) * l;
        const px = -Math.sin(a) * w * (1 - s / segs * 0.7), pz = Math.cos(a) * w * (1 - s / segs * 0.7);
        quads.push({ d, v: [x - px, z - pz, x + px, z + pz, nx + px * 0.7, nz + pz * 0.7, nx - px * 0.7, nz - pz * 0.7] });
        x = nx; z = nz; d += l;
      }
    }
    quads.sort((p, q) => p.d - q.d); // reveal from the center outward
    for (const q of quads) { for (let k = 0; k < 4; k++) { pos[vi++] = q.v[k * 2]; pos[vi++] = 0; pos[vi++] = q.v[k * 2 + 1]; } dist.push(q.d); }
    const idx = new Uint16Array(quads.length * 6);
    for (let i = 0; i < quads.length; i++) { const o = i * 4; idx.set([o, o + 1, o + 2, o, o + 2, o + 3], i * 6); }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.setIndex(new THREE.BufferAttribute(idx, 1));
    const m = new THREE.MeshBasicMaterial({ color: new THREE.Color(color).lerp(new THREE.Color('#ffffff'), 0.25), transparent: true, opacity: 0.95, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false });
    const mesh = new THREE.Mesh(g, m);
    mesh.position.set(center.x, 0.04, center.z); // ground level
    mesh.renderOrder = 2; mesh.frustumCulled = false;
    g.setDrawRange(0, 0);
    scene.add(mesh);
    const maxD = dist[dist.length - 1] || 1;
    return {
      update(k, fade) { // k: growth 0..1, fade: opacity 0..1
        const lim = maxD * clamp(k, 0, 1);
        let n = 0; while (n < dist.length && dist[n] <= lim) n++;
        g.setDrawRange(0, n * 6);
        m.opacity = 0.95 * clamp(fade, 0, 1);
      },
      dispose() { safe(() => scene.remove(mesh)); safe(() => g.dispose()); safe(() => m.dispose()); },
    };
  }, null);
}

// ------------------------------------------------------------------ freezing AI
// busy: pause AI/actions (busyUntil); invuln: also protect (invulnUntil). Returns release(): shortens what we extended
// back to the original value (or "now"), never makes anything busier than before the cinematic.
function freezeUnits(ctx, list, until, { busy = true, invuln = false } = {}) {
  const saved = [];
  for (const u of list) {
    if (!u || typeof u !== 'object' || saved.some(s => s[0] === u)) continue;
    saved.push([u, fin(u.busyUntil, 0), fin(u.invulnUntil, 0), busy, invuln]);
    if (busy) u.busyUntil = Math.max(fin(u.busyUntil, 0), until);
    if (invuln) u.invulnUntil = Math.max(fin(u.invulnUntil, 0), until);
  }
  return () => {
    const t = fin(ctx.time, 0);
    for (const [u, b, iv, bz, inv] of saved) {
      if (bz && u.busyUntil > t) u.busyUntil = Math.max(b, t);
      if (inv && u.invulnUntil > t) u.invulnUntil = Math.max(iv, t);
    }
  };
}

// ================================================================== bossIntro
export function bossIntro(ctx, boss, opts = {}) {
  if (isOff(ctx, boss)) return resolved('boss_intro');
  const speed = fin(opts.speed, 1);
  const dur = clamp(fin(opts.dur, INTRO_DUR), 1, 4);
  const color = colorOf(boss), h = heightOf(boss), name = bossName(boss), title = bossTitle(boss);
  const tag = opts.tag || 'BÖLÜM BOSSU';
  const dir = director(ctx);
  const c = posOf(boss);
  const center = new THREE.Vector3(c.x, 0, c.z);
  const fx = ctx.fx || {};
  const hud = ctx.hud || {};
  const hasLB = typeof hud.letterbox === 'function';
  const t0 = fin(ctx.time, 0);
  let root = null, cracks = null, release = noop, cam = null, onKey = null, shot = null;
  const f0 = facingOf(boss);

  // own shot: start low & close in front of the boss, orbit ~45° while rising and pulling back.
  if (!dir) cam = ownCamera(ctx, (e, D, p, look) => {
    const k = ease(e / D), cp = posOf(boss);
    const ang = f0 + 0.35 - 0.8 * k;
    const dist = h * 1.1 + 2.2 + (h * 0.8 + 3.5) * k;
    p.set(cp.x + Math.sin(ang) * dist, h * (0.22 + 0.55 * k) + 0.4, cp.z + Math.cos(ang) * dist);
    look.set(cp.x, h * (0.72 - 0.15 * k), cp.z);
    return 38 + 14 * k;
  });

  const steps = [
    { t: 0, fn: () => {
      // pause the boss + other enemies, protect heroes during the shot
      const until = t0 + dur / speed + 0.25;
      const enemies = allUnits(ctx).filter(u => u && u !== boss && u.side === 'enemy' && u.alive !== false);
      const heroes = allUnits(ctx).filter(u => u && u.side === 'hero' && u.alive !== false);
      const r1 = freezeUnits(ctx, [boss], until, { busy: true, invuln: true });
      const r2 = freezeUnits(ctx, enemies, until, { busy: true });
      const r3 = freezeUnits(ctx, heroes, until, { busy: false, invuln: true });
      release = () => { r1(); r2(); r3(); };
      if (hasLB) safe(() => hud.letterbox(true));
      if (dir) shot = dirShot(dir, 'boss_intro', { target: boss, dur: dur / speed, letterbox: false });
      safe(() => boss.anim?.play?.('intro'));
      audio(ctx, 'boss_intro'); safe(() => ctx.audio?.music?.('boss'));
      emitEvt(ctx, 'bossIntro', { boss });
    } },
    { t: 0.15, fn: () => {
      cracks = spawnCracks(ctx, center, color, h * 1.6 + 3);
      safe(() => fx.ring?.(center, { color, radius: h * 1.2 + 2, life: 0.7, thickness: 0.25 }));
      safe(() => fx.decal?.(center, { kind: 'crack', color, radius: h * 0.9 + 2, life: 6 }));
      safe(() => fx.burst?.(new THREE.Vector3(center.x, 0.3, center.z), { kind: 'shard', color: '#6a5a50', count: 18, speed: 7, size: 0.25, life: 1.1, gravity: 16 }));
      safe(() => fx.burst?.(new THREE.Vector3(center.x, 0.4, center.z), { kind: 'smoke', color: '#504440', count: 14, speed: 2.4, size: 1.6, life: 1.6, gravity: -0.6 }));
      safe(() => ctx.shake?.(0.35));
    } },
    { t: 0.3, fn: () => say(ctx, boss.def?.id || boss.id, pickLine(boss.def?.intro ?? boss.def?.lines?.intro)) },
    { t: 0.95, fn: () => {
      safe(() => boss.anim?.play?.('roar'));
      audio(ctx, 'roar', { vol: 1 });
      safe(() => ctx.shake?.(0.7));
      safe(() => fx.ring?.(new THREE.Vector3(center.x, 0.1, center.z), { color, radius: h * 2.4 + 5, life: 0.9, thickness: 0.35 }));
      safe(() => fx.ring?.(new THREE.Vector3(center.x, 0.1, center.z), { color: '#ffffff', radius: h * 1.4 + 3, life: 0.55, thickness: 0.15 }));
      safe(() => fx.shockwave?.(center, { color, radius: h * 2 + 5 }));
      safe(() => fx.pillar?.(center, { color, height: h * 3.5 + 6, radius: h * 0.5 + 0.8, life: 0.9 }));
      if (dir) safe(() => dir.punch?.(4));
    } },
    { t: 1.5, fn: () => safe(() => fx.burst?.(new THREE.Vector3(center.x, h * 0.6, center.z), { kind: 'ember', color, count: 30, speed: 4, size: 0.2, life: 1.4, spread: 'up' })) },
  ];

  return runCine(ctx, {
    name: 'boss_intro', dur, speed, skipAfter: SKIP_AFTER,
    steps,
    setup(handle) {
      root = makeRoot(color, true);
      if (!root) return;
      safe(() => {
        if (!hasLB) { root.appendChild(mk('div', 'bc-lb t')); root.appendChild(mk('div', 'bc-lb b')); }
        const card = mk('div', 'bc-card');
        card.appendChild(mk('div', 'bc-slash s3'));
        card.appendChild(mk('div', 'bc-slash s1'));
        card.appendChild(mk('div', 'bc-slash s2'));
        card.appendChild(mk('div', 'bc-tag', tag));
        card.appendChild(mk('div', 'bc-name', name));
        if (title) card.appendChild(mk('div', 'bc-title', title));
        root.appendChild(card);
        root.appendChild(mk('div', 'bc-skip', 'Geçmek için dokun ▸'));
        const sk = (ev) => { if (handle.skip()) { ev?.preventDefault?.(); ev?.stopPropagation?.(); } };
        root.addEventListener('pointerdown', sk);
        onKey = (ev) => { if (ev.key === 'Enter' || ev.key === ' ' || ev.code === 'Space') { if (handle.skip()) ev.preventDefault?.(); } };
        window.addEventListener?.('keydown', onKey, true);
        // next frame so the letterbox transition plays
        raf(() => root && root.classList.add('bc-on'));
      });
    },
    onCanSkip() { if (root) safe(() => root.classList.add('bc-canskip')); },
    frame(e, D) {
      if (cam) cam.frame(e, D);
      if (cracks) cracks.update(easeOut((e - 0.15) / 0.55), e < D - 0.6 ? 1 : (D - e) / 0.6);
    },
    cleanup(skipped) {
      release();
      if (cam) cam.restore();
      if (shot) shot.end();
      if (hasLB) safe(() => hud.letterbox(false));
      if (cracks) cracks.dispose();
      if (onKey) safe(() => window.removeEventListener?.('keydown', onKey, true));
      if (root) {
        const r = root; root = null;
        safe(() => { r.classList.remove('bc-catch'); r.classList.remove('bc-on'); r.classList.add('bc-out'); });
        setTimeout(() => removeEl(r), 320);
      }
      if (skipped) safe(() => (ctx.voice || V.voice)?.stop?.());
      if (boss.alive !== false && skipped) safe(() => boss.anim?.play?.('idle', { loop: true }));
      emitEvt(ctx, 'bossIntroEnd', { boss, skipped });
    },
  });
}

// ================================================================== phaseShift
// phase: number (2, 3, …) or {phase, total, name}. Freezes the boss, swaps its aura, pushes heroes back.
export function phaseShift(ctx, boss, phase, opts = {}) {
  if (isOff(ctx, boss)) return resolved('phase');
  const speed = fin(opts.speed, 1);
  const ph = Math.max(2, Math.round(fin(typeof phase === 'object' ? phase?.phase : phase, 2)));
  const total = Math.max(ph, Math.round(fin(opts.total ?? (typeof phase === 'object' ? phase?.total : undefined),
    fin(boss.def?.phases?.length != null ? boss.def.phases.length + 1 : undefined, fin(boss.phases, 3)))));
  const sub = String(opts.sub || (typeof phase === 'object' && phase?.name) || boss.def?.phaseNames?.[ph - 1] || PHASE_SUBS[ph - 1] || PHASE_SUBS[2]);
  const color = opts.color || PHASE_COLORS[clamp(ph - 1, 0, PHASE_COLORS.length - 1)];
  const dur = PHASE_DUR;
  const fx = ctx.fx || {};
  const dir = director(ctx);
  const h = heightOf(boss);
  const t0 = fin(ctx.time, 0);
  let root = null, release = noop, fovCam = null, sf = 0, shot = null;
  const R0 = h * 0.9 + 6;

  const steps = [
    { t: 0, fn: () => {
      release = freezeUnits(ctx, [boss], t0 + dur / speed * 0.85, { busy: true, invuln: true });
      safe(() => ctx.hitstop?.(110));
      safe(() => ctx.slowmo?.(0.35, 0.9 / speed));
      safe(() => boss.rig?.setTint?.('#ffffff'));
      safe(() => boss.anim?.play?.('roar'));
      audio(ctx, 'roar', { vol: 1, pitch: 0.85 });
      if (dir) shot = dirShot(dir, 'phase', { target: boss, dur: 1.1 / speed });
      else {
        fovCam = threeCam(ctx);
        if (fovCam?.isPerspectiveCamera) sf = fovCam.fov;
        else fovCam = null;
      }
      // aura swap: stop the previous phase aura, start a new one in the phase color
      safe(() => boss._cineAura?.());
      boss._cineAura = safe(() => fx.aura?.(boss, color), null) || null;
      safe(() => fx.status?.(boss, 'enrage'));
      emitEvt(ctx, 'bossPhase', { boss, phase: ph });
    } },
    { t: 0.18, fn: () => {
      safe(() => boss.rig?.setTint?.(null));
      const c = posOf(boss), center = new THREE.Vector3(c.x, 0.1, c.z);
      safe(() => fx.ring?.(center, { color, radius: R0, life: 0.6, thickness: 0.4 }));
      safe(() => fx.ring?.(center, { color: '#ffffff', radius: R0 * 0.6, life: 0.4, thickness: 0.2 }));
      safe(() => fx.shockwave?.(center, { color, radius: R0 }));
      safe(() => fx.explosion?.(new THREE.Vector3(c.x, h * 0.5, c.z), { color, radius: h * 0.6 + 1.5 }));
      safe(() => fx.flash?.(color, 0.35));
      safe(() => ctx.shake?.(0.75));
      audio(ctx, 'explosion', { vol: 0.8 });
      // shockwave: push heroes away from the boss (no damage — it's a breather, not a cheap hit)
      for (const u of heroesNear(ctx, c, R0)) {
        if (!u.pos) continue;
        let dx = u.pos.x - c.x, dz = u.pos.z - c.z; const d = Math.hypot(dx, dz) || 1; dx /= d; dz /= d;
        const strength = 1 - clamp(d / (R0 + 1), 0, 0.8);
        if (u._knock && typeof u._knock.x === 'number') { u._knock.x += dx * 30 * strength; u._knock.z += dz * 30 * strength; }
        else { u.pos.x += dx * 3.2 * strength; u.pos.z += dz * 3.2 * strength; }
        if (u.anim && u.state !== 'dead') safe(() => u.anim.play?.('hit'));
      }
    } },
    { t: 0.25, fn: () => say(ctx, boss.def?.id || boss.id, pickLine(boss.def?.phaseLines?.[ph - 1] ?? boss.def?.lines?.phase)) },
  ];
  return runCine(ctx, {
    name: 'phase', dur, speed, skipAfter: SKIP_AFTER, steps,
    setup() {
      root = makeRoot(color, false);
      if (root) safe(() => {
        const b = mk('div', 'bc-phase');
        b.appendChild(mk('span', 'bc-pn', `AŞAMA ${ph}/${total}`));
        b.appendChild(mk('span', 'bc-ps', sub));
        b.appendChild(mk('div', 'bc-slash'));
        root.appendChild(b);
      });
      else if (!hasDOM()) safe(() => ctx.hud?.bigText?.(`AŞAMA ${ph}/${total}`, sub));
    },
    frame(e) {
      if (fovCam) { const k = e < 0.2 ? e / 0.2 : Math.max(0, 1 - (e - 0.2) / 0.8); fovCam.fov = sf - 7 * ease(k); fovCam.updateProjectionMatrix?.(); }
    },
    cleanup() {
      release();
      safe(() => boss.rig?.setTint?.(null));
      if (fovCam) { fovCam.fov = sf; fovCam.updateProjectionMatrix?.(); }
      if (shot) shot.end();
      if (root) { const r = root; root = null; safe(() => r.classList.add('bc-out')); setTimeout(() => removeEl(r), 320); }
    },
  });
}

// ================================================================== finisher
export function finisher(ctx, boss, opts = {}) {
  if (isOff(ctx, boss)) return resolved('finisher');
  const speed = fin(opts.speed, 1);
  const dur = FINISH_DUR;
  const fx = ctx.fx || {};
  const hud = ctx.hud || {};
  const hasLB = typeof hud.letterbox === 'function';
  const dir = director(ctx);
  const color = colorOf(boss), h = heightOf(boss);
  const c0 = posOf(boss).clone();
  const f0 = facingOf(boss);
  let cam = null, root = null, shot = null;
  if (!dir) cam = ownCamera(ctx, (e, D, p, look) => {
    const k = ease(e / D);
    const ang = f0 + 0.9 + 2.1 * k; // ~120° orbit
    const dist = h * 1.3 + 4 + k * 1.5;
    p.set(c0.x + Math.sin(ang) * dist, h * 0.35 + 0.8 + k * h * 0.25, c0.z + Math.cos(ang) * dist);
    look.set(c0.x, h * 0.55, c0.z);
    return 46 - 6 * k;
  });
  const boom = (dx, dy, dz, r, col) => safe(() => fx.explosion?.(new THREE.Vector3(c0.x + dx, dy, c0.z + dz), { color: col || color, radius: r }));
  const rr = () => (Math.random() - 0.5) * h * 0.9;
  const steps = [
    { t: 0, fn: () => {
      safe(() => ctx.slowmo?.(0.25, 1.2 / speed));
      safe(() => ctx.shake?.(0.6));
      safe(() => boss._cineAura?.()); boss._cineAura = null;
      if (hasLB) safe(() => hud.letterbox(true));
      if (dir) shot = dirShot(dir, 'finisher', { target: boss, dur: dur / speed, letterbox: false });
      safe(() => fx.flash?.('#ffffff', 0.5));
      audio(ctx, 'hit_heavy', { vol: 1 });
      say(ctx, boss.def?.id || boss.id, pickLine(boss.def?.defeat ?? boss.def?.lines?.defeat));
      emitEvt(ctx, 'bossFinisher', { boss });
    } },
    { t: 0.12, fn: () => { boom(rr(), h * 0.7, rr(), h * 0.35 + 1); audio(ctx, 'explosion', { vol: 0.7 }); } },
    { t: 0.3, fn: () => { boom(rr(), h * 0.4, rr(), h * 0.3 + 1, '#ffb040'); safe(() => ctx.shake?.(0.5)); } },
    { t: 0.48, fn: () => { boom(rr(), h * 0.9, rr(), h * 0.35 + 1.2); audio(ctx, 'explosion', { vol: 0.8, pitch: 0.9 }); } },
    { t: 0.64, fn: () => boom(rr(), h * 0.3, rr(), h * 0.3 + 1, '#ffffff') },
    { t: 0.8, fn: () => { boom(rr(), h * 0.6, rr(), h * 0.4 + 1.2); safe(() => fx.burst?.(new THREE.Vector3(c0.x, h * 0.5, c0.z), { kind: 'shard', color, count: 30, speed: 10, size: 0.3, life: 1.2, gravity: 14 })); } },
    { t: 1.05, fn: () => {
      boom(0, h * 0.5, 0, h * 0.8 + 3, color);
      safe(() => fx.pillar?.(c0, { color: '#ffffff', height: h * 4 + 8, radius: h * 0.4 + 1, life: 0.8 }));
      safe(() => fx.ring?.(new THREE.Vector3(c0.x, 0.1, c0.z), { color, radius: h * 3 + 7, life: 0.9, thickness: 0.4 }));
      safe(() => fx.flash?.('#ffffff', 0.9));
      safe(() => ctx.shake?.(1));
      audio(ctx, 'explosion', { vol: 1, pitch: 0.7 }); audio(ctx, 'ult', { vol: 0.6 });
    } },
  ];
  return runCine(ctx, {
    name: 'finisher', dur, speed, skipAfter: SKIP_AFTER, steps,
    setup() { if (!hasLB) { root = makeRoot(color, false); if (root) safe(() => { root.appendChild(mk('div', 'bc-lb t')); root.appendChild(mk('div', 'bc-lb b')); raf(() => root && root.classList.add('bc-on')); }); } },
    frame(e, D) { if (cam) cam.frame(e, D); },
    cleanup() {
      if (cam) cam.restore();
      if (shot) shot.end();
      if (hasLB) safe(() => hud.letterbox(false));
      if (root) { const r = root; root = null; safe(() => { r.classList.remove('bc-on'); r.classList.add('bc-out'); }); setTimeout(() => removeEl(r), 380); }
    },
  });
}

// ================================================================== missionBanner
// Non-blocking top banner ("GÖREV: …"). Resolves when it has faded out (~2.6 s), immediately when headless / no DOM.
export function missionBanner(ctx, title, sub, opts = {}) {
  if (ctx && ctx.headless) return resolved('banner');
  const t = String(title ?? ''), s = String(sub ?? '');
  if (!t && !s) return resolved('banner');
  if (!hasDOM()) { safe(() => ctx?.hud?.bigText?.(t, s)); return resolved('banner'); }
  const color = opts.color || '#3fe0ff';
  const ms = Math.max(400, fin(opts.ms, 2600) / clamp(fin(opts.speed, 1), 0.1, 50));
  return new Promise(res => {
    const root = makeRoot(color, false);
    if (!root) { res({ skipped: false, name: 'banner' }); return; }
    safe(() => {
      const b = mk('div', 'bc-banner');
      b.style.animationDuration = ms + 'ms';
      b.appendChild(mk('div', 'bc-slash s1')); b.appendChild(mk('div', 'bc-slash s2'));
      if (t) b.appendChild(mk('div', 'bc-bt', t));
      if (s) b.appendChild(mk('div', 'bc-bs', s));
      root.appendChild(b);
    });
    safe(() => ctx?.audio?.play?.('ui_open', { vol: 0.6 }));
    setTimeout(() => { removeEl(root); res({ skipped: false, name: 'banner' }); }, ms + 40);
  });
}

// ================================================================== misc
export function skipCine(ctx) { return !!(ctx && ctx._cine && !ctx._cine.done && ctx._cine.skip()); }
export function isCinematic(ctx) { return !!(ctx && ctx._cine && !ctx._cine.done); }
