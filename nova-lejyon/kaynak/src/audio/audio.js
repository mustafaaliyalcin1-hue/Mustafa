// NOVA LEJYON — fully synthesized audio (WebAudio only, no files).
//   audio.init()                 create/resume the AudioContext (auto-unlocks on first pointer/key gesture)
//   audio.play(name, {vol, pitch}) one-shot SFX (SfxName + UI/meta sounds), random pitch variation, voice limiting
//   audio.music(track)           'menu' | 'battle' | 'boss' | null — procedural loops, 1s crossfade
//   audio.setVolume(sfx, music)  0..1 each (undefined keeps current)
// v2 (CONTRACT_V2 §13):
//   audio.hero(heroDefOrUnit, event, opts)  per-hero synth sound; event attack|heavy|skill|ult|hurt|die|switch|jump|land|block|parry|intro|victory
//        profile = hero.sfx {timbre|timbres, pitch, signature} (+ costume sfxTimbre); missing parts derived from the id, so all heroes differ;
//        ult ends with the hero's signature motif (20 motifs, picked by id). opts: {vol, pitch, combo, finisher, air, charge, heavy, skill, unit, costume}
//   audio.element(el, 'hit'|'status'|'reaction', {vol, pitch})   16 elements
//   audio.music(track, {intensity}?)  + 'explore' 'cinematic' 'saga1'..'saga4' 'event' 'summon' 'boss2' (intro bars, then loop)
//   audio.intensity(0..1)        dynamic music layers (default 0.5); no arg → current
//   audio.play(stinger)          + 'boss_intro2' 'reaction'({element}) 'parry' 'team_ult' 'mission_start' 'mission_complete' 'achievement' 'summon_rare'
//   audio.heroProfile(def)       pure data (Node-safe) · audio.stats() voice/node budget
// CPU: priority voice stealing (stolen sources really stop), live node budget (170 phones / 320 desktop), lite layers when busy,
//   one shared noise buffer, cached distortion/crush curves.
// Every call is a silent no-op where AudioContext is unavailable (Node / old browsers).
import { getS } from '../core/save.js';

const MAX_VOICES = 24;
const THROTTLE = 0.03;      // s, per-name retrigger guard
const XFADE = 1.0;          // s, music crossfade
const LOOKAHEAD = 0.14;     // s, music scheduling window
const TICK_MS = 25;

let ctx = null;             // AudioContext
let master, comp, sfxBus, musicBus, revIn, revOut, noiseBuf;
let unlocked = false, listenersOn = false, hiddenSuspended = false;
let vol = { sfx: 0.8, music: 0.5 };
const voices = [];          // { start, end, out, nodes, prio, srcs }
let NC = 0, collect = null, lite = false;   // node counter, source collector of the voice being built, reduced-layer mode
let NODE_CAP = 300, VOICE_CAP = MAX_VOICES;
let duckG = null;            // music ducking gain (stingers)
let intT = 0.5, intC = 0.5, lastTickAt = 0;  // music intensity target / smoothed
const lastAt = Object.create(null);
const curves = new Map();

const hasAC = () => typeof window !== 'undefined' && !!(window.AudioContext || window.webkitAudioContext);
const rnd = (a, b) => a + Math.random() * (b - a);
const mtof = (m) => 440 * Math.pow(2, (m - 69) / 12);
const clamp01 = (v) => Math.max(0, Math.min(1, +v || 0));

// ---------------------------------------------------------------- context
function ensure() {
  if (ctx) return true;
  if (!hasAC()) return false;
  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    ctx = new AC({ latencyHint: 'interactive' });
  } catch (e) { ctx = null; return false; }

  master = ctx.createGain(); master.gain.value = 0.9;
  comp = ctx.createDynamicsCompressor();
  comp.threshold.value = -14; comp.knee.value = 10; comp.ratio.value = 5;
  comp.attack.value = 0.003; comp.release.value = 0.2;
  master.connect(comp); comp.connect(ctx.destination);

  sfxBus = ctx.createGain(); musicBus = ctx.createGain();
  sfxBus.connect(master);
  duckG = ctx.createGain(); duckG.gain.value = 1;
  musicBus.connect(duckG); duckG.connect(master);
  // Phones / low-core devices get a smaller voice + node budget.
  const nav = typeof navigator !== 'undefined' ? navigator : null;
  const mobile = !!nav && (/Mobi|Android|iPhone|iPad|iPod/i.test(nav.userAgent || '') || (nav.hardwareConcurrency || 8) <= 4);
  NODE_CAP = mobile ? 170 : 320; VOICE_CAP = mobile ? 16 : MAX_VOICES;

  // Reverb from a generated stereo impulse (decaying noise).
  revIn = ctx.createGain(); revIn.gain.value = 1;
  const conv = ctx.createConvolver();
  conv.buffer = impulse(2.4, 3.2);
  revOut = ctx.createGain(); revOut.gain.value = 0.55;
  revIn.connect(conv); conv.connect(revOut); revOut.connect(master);

  // Shared white-noise buffer (2 s mono).
  noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
  const d = noiseBuf.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;

  try { const st = getS()?.settings; if (st) { vol.sfx = clamp01(st.sfx ?? vol.sfx); vol.music = clamp01(st.music ?? vol.music); } } catch (e) { /* ignore */ }
  applyVolume();

  if (typeof document !== 'undefined') document.addEventListener('visibilitychange', onVisibility);
  return true;
}

function impulse(sec, decay) {
  const len = Math.floor(ctx.sampleRate * sec);
  const buf = ctx.createBuffer(2, len, ctx.sampleRate);
  for (let c = 0; c < 2; c++) {
    const ch = buf.getChannelData(c);
    for (let i = 0; i < len; i++) {
      const x = i / len;
      // slight pre-delay + early reflections, then smooth exponential tail
      const early = i < ctx.sampleRate * 0.012 ? 0 : 1;
      ch[i] = (Math.random() * 2 - 1) * Math.pow(1 - x, decay) * early;
    }
  }
  return buf;
}

function resume() {
  if (!ctx) return;
  if (ctx.state !== 'running' && !(typeof document !== 'undefined' && document.hidden)) {
    try { const p = ctx.resume(); if (p && p.then) p.then(() => { unlocked = true; }).catch(() => {}); } catch (e) { /* ignore */ }
  }
  if (ctx.state === 'running') unlocked = true;
}

function onGesture() {
  resume();
  unlocked = true;
  if (ctx && ctx.state === 'running') detachGesture();
}
function attachGesture() {
  if (listenersOn || typeof window === 'undefined') return;
  listenersOn = true;
  for (const ev of ['pointerdown', 'touchstart', 'keydown', 'mousedown']) window.addEventListener(ev, onGesture, { capture: true, passive: true });
}
function detachGesture() {
  if (!listenersOn || typeof window === 'undefined') return;
  listenersOn = false;
  for (const ev of ['pointerdown', 'touchstart', 'keydown', 'mousedown']) window.removeEventListener(ev, onGesture, { capture: true });
}

function onVisibility() {
  if (!ctx) return;
  if (document.hidden) {
    if (ctx.state === 'running') { hiddenSuspended = true; ctx.suspend().catch?.(() => {}); }
  } else if (hiddenSuspended) {
    hiddenSuspended = false;
    ctx.resume().catch?.(() => {});
    // Re-align music clocks so nothing piles up after a long pause.
    const now = ctx.currentTime;
    for (const tr of tracks) if (tr.next < now) tr.next = now + 0.05;
  }
}

function applyVolume() {
  if (!ctx) return;
  const now = ctx.currentTime;
  sfxBus.gain.setTargetAtTime(vol.sfx, now, 0.03);
  musicBus.gain.setTargetAtTime(vol.music * 0.55, now, 0.05);
}

// ---------------------------------------------------------------- synthesis helpers
function distCurve(k) {
  if (curves.has(k)) return curves.get(k);
  const n = 1024, c = new Float32Array(n);
  for (let i = 0; i < n; i++) { const x = (i / (n - 1)) * 2 - 1; c[i] = ((1 + k) * x) / (1 + k * Math.abs(x)); }
  curves.set(k, c); return c;
}

function mkFilter(f, p, T, len) {
  const bq = ctx.createBiquadFilter();
  bq.type = f.type || 'lowpass';
  bq.frequency.setValueAtTime(Math.max(20, f.f * (f.track === false ? 1 : p)), T);
  if (f.f2) {
    const end = T + (f.t ?? len);
    bq.frequency.exponentialRampToValueAtTime(Math.max(20, f.f2 * (f.track === false ? 1 : p)), end);
    if (f.f3) bq.frequency.exponentialRampToValueAtTime(Math.max(20, f.f3 * p), end + (f.t3 ?? len));
  }
  bq.Q.value = f.q ?? 0.8;
  return bq;
}

// Gain envelope: linear attack to peak, optional hold, exponential decay.
function envelope(gp, T, a, hold, d, peak) {
  gp.setValueAtTime(0, T);
  gp.linearRampToValueAtTime(peak, T + Math.max(0.001, a));
  if (hold > 0) gp.setValueAtTime(peak, T + a + hold);
  gp.exponentialRampToValueAtTime(0.0001, T + a + hold + d);
}

// Oscillator voice. v = { T: base time, p: pitch factor, out: destination node }
function tone(v, o) {
  const { type = 'sine', f = 440, f2 = 0, ft, t = 0, a = 0.004, hold = 0, d = 0.2, g = 0.3, detune = 0, filter, dist = 0, vib, dest } = o;
  const T = v.T + t, len = a + hold + d;
  const osc = ctx.createOscillator();
  osc.type = type; osc.detune.value = detune;
  osc.frequency.setValueAtTime(Math.max(1, f * v.p), T);
  if (f2) osc.frequency.exponentialRampToValueAtTime(Math.max(1, f2 * v.p), T + (ft ?? len));
  let node = osc;
  if (vib) {
    const l = ctx.createOscillator(), lg = ctx.createGain();
    l.frequency.value = vib.rate; lg.gain.value = vib.depth * f * v.p;
    l.connect(lg); lg.connect(osc.frequency); l.start(T); l.stop(T + len + 0.05);
    osc._lfo = l;
  }
  if (filter) { const bq = mkFilter(filter, v.p, T, len); node.connect(bq); node = bq; }
  if (dist) { const ws = ctx.createWaveShaper(); ws.curve = distCurve(dist); ws.oversample = '2x'; node.connect(ws); node = ws; }
  const gn = ctx.createGain(); envelope(gn.gain, T, a, hold, d, g);
  node.connect(gn); gn.connect(dest || v.out);
  osc.start(T); osc.stop(T + len + 0.05);
  NC += 2 + (vib ? 2 : 0) + (filter ? 1 : 0) + (dist ? 1 : 0);
  if (collect) { collect.push(osc); if (vib) collect.push(osc._lfo); }
  return gn;
}

// Filtered noise voice.
function noise(v, o) {
  const { t = 0, a = 0.002, hold = 0, d = 0.15, g = 0.4, filter, filter2, dist = 0, rate = 1, dest } = o;
  const T = v.T + t, len = a + hold + d;
  const src = ctx.createBufferSource();
  src.buffer = noiseBuf; src.loop = true; src.playbackRate.value = rate;
  let node = src;
  if (filter) { const bq = mkFilter(filter, v.p, T, len); node.connect(bq); node = bq; }
  if (filter2) { const bq = mkFilter(filter2, v.p, T, len); node.connect(bq); node = bq; }
  if (dist) { const ws = ctx.createWaveShaper(); ws.curve = distCurve(dist); node.connect(ws); node = ws; }
  const gn = ctx.createGain(); envelope(gn.gain, T, a, hold, d, g);
  node.connect(gn); gn.connect(dest || v.out);
  src.start(T, Math.random() * 1.5); src.stop(T + len + 0.05);
  NC += 2 + (filter ? 1 : 0) + (filter2 ? 1 : 0) + (dist ? 1 : 0);
  if (collect) collect.push(src);
  return gn;
}

// Several oscillators forming a chord (each slightly detuned for width).
function chord(v, freqs, o) {
  for (const f of freqs) {
    tone(v, { ...o, f, detune: -7 });
    tone(v, { ...o, f, detune: 7, g: (o.g ?? 0.1) * 0.8 });
  }
}

// ---------------------------------------------------------------- SFX recipes
// Each recipe gets v = {T, p, out} and returns its total duration (s) for voice bookkeeping.
const S = {
  hit(v) {
    tone(v, { f: 160, f2: 48, d: 0.13, g: 0.9 });
    noise(v, { d: 0.06, g: 0.55, filter: { type: 'bandpass', f: 2600, q: 0.9 } });
    tone(v, { type: 'square', f: 900, f2: 220, d: 0.025, g: 0.12, filter: { f: 3000 } });
    return 0.2;
  },
  hit_heavy(v) {
    tone(v, { f: 120, f2: 34, d: 0.32, g: 1.0 });
    tone(v, { type: 'triangle', f: 70, f2: 40, d: 0.25, g: 0.5, dist: 3 });
    noise(v, { d: 0.26, g: 0.8, dist: 4, filter: { f: 2200, f2: 260 } });
    noise(v, { d: 0.05, g: 0.6, filter: { type: 'highpass', f: 3200 } });
    return 0.4;
  },
  slash(v) {
    noise(v, { a: 0.02, d: 0.17, g: 0.75, filter: { type: 'bandpass', f: 700, f2: 5200, q: 2.2 } });
    noise(v, { t: 0.02, a: 0.005, d: 0.08, g: 0.25, filter: { type: 'highpass', f: 5000 } });
    tone(v, { f: 3200, f2: 1600, t: 0.015, d: 0.1, g: 0.05 });
    return 0.25;
  },
  punch(v) {
    tone(v, { f: 190, f2: 55, d: 0.11, g: 1.0 });
    noise(v, { d: 0.07, g: 0.55, filter: { f: 1400 } });
    noise(v, { d: 0.025, g: 0.3, filter: { type: 'bandpass', f: 3000, q: 1 } });
    return 0.18;
  },
  kick(v) {
    noise(v, { a: 0.03, d: 0.06, g: 0.25, filter: { type: 'bandpass', f: 400, f2: 1400, q: 1.5 } });
    tone(v, { t: 0.05, f: 140, f2: 45, d: 0.14, g: 0.95 });
    noise(v, { t: 0.05, d: 0.08, g: 0.45, filter: { type: 'bandpass', f: 1000, q: 0.8 } });
    return 0.25;
  },
  shoot(v) {
    tone(v, { type: 'square', f: 950, f2: 180, d: 0.08, g: 0.22, filter: { f: 3500 } });
    noise(v, { d: 0.05, g: 0.55, filter: { type: 'highpass', f: 1800 } });
    tone(v, { f: 210, f2: 60, d: 0.09, g: 0.55 });
    return 0.15;
  },
  laser(v) {
    tone(v, { type: 'sawtooth', f: 1900, f2: 170, d: 0.26, g: 0.3, filter: { f: 5000, f2: 900 } });
    tone(v, { type: 'square', f: 2500, f2: 320, d: 0.2, g: 0.08, detune: 15, filter: { f: 4000 } });
    tone(v, { f: 900, f2: 120, d: 0.18, g: 0.25 });
    return 0.3;
  },
  explosion(v) {
    tone(v, { f: 95, f2: 26, d: 0.95, g: 1.0 });
    noise(v, { a: 0.004, d: 1.15, g: 0.95, dist: 5, filter: { f: 3200, f2: 140, t: 0.9 } });
    noise(v, { d: 0.09, g: 0.7, filter: { type: 'highpass', f: 2500 } });
    for (let i = 0; i < 4; i++) noise(v, { t: rnd(0.08, 0.5), d: 0.04, g: 0.15, filter: { type: 'bandpass', f: rnd(1500, 4000), q: 2 } });
    return 1.25;
  },
  thunder(v) {
    noise(v, { d: 0.13, g: 1.0, dist: 6, filter: { type: 'highpass', f: 1400 } });
    noise(v, { t: 0.06, d: 0.08, g: 0.5, filter: { type: 'bandpass', f: 3000, q: 1 } });
    noise(v, { t: 0.15, d: 0.06, g: 0.35, filter: { type: 'bandpass', f: 2200, q: 1 } });
    noise(v, { t: 0.02, a: 0.06, d: 1.6, g: 0.9, filter: { f: 700, f2: 70, t: 1.5 }, filter2: { f: 900 } });
    tone(v, { f: 70, f2: 30, d: 0.8, g: 0.6 });
    return 1.75;
  },
  fire(v) {
    noise(v, { a: 0.05, d: 0.5, g: 0.6, filter: { type: 'bandpass', f: 500, f2: 1900, q: 0.8, t: 0.25 } });
    noise(v, { a: 0.03, d: 0.6, g: 0.5, filter: { f: 420 } });
    for (let i = 0; i < 6; i++) noise(v, { t: rnd(0.02, 0.45), d: 0.015, g: rnd(0.1, 0.25), filter: { type: 'highpass', f: 3500 } });
    return 0.7;
  },
  ice(v) {
    noise(v, { d: 0.04, g: 0.5, filter: { type: 'bandpass', f: 3200, q: 1.5 } });
    noise(v, { a: 0.01, d: 0.25, g: 0.3, filter: { type: 'highpass', f: 5500 } });
    for (let i = 0; i < 5; i++) tone(v, { type: 'triangle', t: i * 0.035 + rnd(0, 0.02), f: rnd(2000, 4200), d: 0.35, g: 0.07 });
    tone(v, { f: 600, f2: 300, d: 0.15, g: 0.2 });
    return 0.6;
  },
  rope(v) {
    noise(v, { a: 0.005, d: 0.12, g: 0.55, filter: { type: 'bandpass', f: 1400, f2: 4200, q: 3 } });
    tone(v, { f: 650, f2: 1500, d: 0.08, g: 0.13 });
    noise(v, { t: 0.11, d: 0.03, g: 0.25, filter: { type: 'bandpass', f: 1800, q: 2 } });
    return 0.2;
  },
  energy(v) {
    tone(v, { type: 'sawtooth', f: 220, f2: 880, a: 0.02, d: 0.3, g: 0.18, filter: { type: 'bandpass', f: 600, f2: 3000, q: 4 } });
    tone(v, { type: 'sawtooth', f: 222, f2: 884, a: 0.02, d: 0.3, g: 0.14, detune: 20, filter: { f: 2500 } });
    tone(v, { f: 440, f2: 1300, a: 0.01, d: 0.28, g: 0.18, vib: { rate: 18, depth: 0.03 } });
    return 0.38;
  },
  dash(v) {
    noise(v, { a: 0.03, d: 0.22, g: 0.6, filter: { type: 'bandpass', f: 300, f2: 2600, q: 1.6 } });
    tone(v, { f: 300, f2: 120, d: 0.15, g: 0.15 });
    return 0.28;
  },
  jump(v) {
    tone(v, { f: 210, f2: 520, d: 0.12, g: 0.3 });
    noise(v, { a: 0.01, d: 0.1, g: 0.22, filter: { type: 'bandpass', f: 600, f2: 1400, q: 1.2 } });
    return 0.16;
  },
  land(v) {
    tone(v, { f: 110, f2: 38, d: 0.16, g: 0.85 });
    noise(v, { d: 0.14, g: 0.5, filter: { f: 900, f2: 200 } });
    return 0.22;
  },
  whoosh(v) {
    noise(v, { a: 0.08, d: 0.22, g: 0.55, filter: { type: 'bandpass', f: 350, f2: 1600, f3: 500, t: 0.1, t3: 0.2, q: 1.4 } });
    return 0.34;
  },
  heal(v) {
    const notes = [72, 76, 79, 84, 88];
    notes.forEach((m, i) => {
      tone(v, { type: 'sine', t: i * 0.06, f: mtof(m), a: 0.01, d: 0.6, g: 0.12 });
      tone(v, { type: 'triangle', t: i * 0.06, f: mtof(m), a: 0.01, d: 0.5, g: 0.05, detune: 9 });
    });
    noise(v, { a: 0.15, d: 0.5, g: 0.12, filter: { type: 'highpass', f: 6000 } });
    return 0.95;
  },
  shield(v) {
    tone(v, { type: 'square', f: 220, f2: 440, a: 0.02, d: 0.4, g: 0.12, filter: { f: 1400, f2: 600 } });
    tone(v, { type: 'triangle', f: 330, f2: 660, a: 0.02, d: 0.4, g: 0.12, vib: { rate: 12, depth: 0.02 } });
    tone(v, { f: 1250, t: 0.05, d: 0.6, g: 0.09 });
    tone(v, { f: 1873, t: 0.05, d: 0.5, g: 0.05 });
    return 0.7;
  },
  charge(v) {
    tone(v, { type: 'sawtooth', f: 90, f2: 620, a: 0.6, d: 0.15, g: 0.22, filter: { f: 300, f2: 3200, t: 0.7, q: 5 } });
    tone(v, { type: 'sine', f: 180, f2: 1240, a: 0.6, d: 0.12, g: 0.15, vib: { rate: 9, depth: 0.04 } });
    noise(v, { a: 0.55, d: 0.15, g: 0.2, filter: { type: 'bandpass', f: 500, f2: 5000, q: 2 } });
    return 0.8;
  },
  ult(v) {
    // rising swell
    noise(v, { a: 0.7, d: 0.06, g: 0.55, filter: { type: 'bandpass', f: 200, f2: 4500, t: 0.72, q: 1.4 } });
    tone(v, { type: 'sawtooth', f: 80, f2: 420, a: 0.7, d: 0.05, g: 0.22, filter: { f: 400, f2: 4000, t: 0.72 } });
    tone(v, { type: 'sawtooth', f: 81, f2: 424, a: 0.7, d: 0.05, g: 0.18, detune: 25, filter: { f: 400, f2: 4000, t: 0.72 } });
    // big hit
    const h = { ...v, T: v.T + 0.74 };
    tone(h, { f: 110, f2: 28, d: 1.1, g: 1.0 });
    noise(h, { d: 0.9, g: 0.85, dist: 5, filter: { f: 4000, f2: 180, t: 0.8 } });
    noise(h, { d: 0.08, g: 0.7, filter: { type: 'highpass', f: 2600 } });
    chord(h, [mtof(45), mtof(52), mtof(57), mtof(60), mtof(64)], { type: 'sawtooth', a: 0.01, d: 1.3, g: 0.07, filter: { f: 3500, f2: 500, t: 1.0 } });
    return 2.2;
  },
  roar(v) {
    const f0 = 85;
    const bus = ctx.createGain(); bus.gain.value = 1;
    const f1 = ctx.createBiquadFilter(); f1.type = 'bandpass'; f1.Q.value = 5;
    f1.frequency.setValueAtTime(450 * v.p, v.T); f1.frequency.linearRampToValueAtTime(750 * v.p, v.T + 0.35); f1.frequency.linearRampToValueAtTime(380 * v.p, v.T + 1.0);
    const f2 = ctx.createBiquadFilter(); f2.type = 'bandpass'; f2.Q.value = 6;
    f2.frequency.setValueAtTime(900 * v.p, v.T); f2.frequency.linearRampToValueAtTime(1200 * v.p, v.T + 0.35); f2.frequency.linearRampToValueAtTime(800 * v.p, v.T + 1.0);
    const ws = ctx.createWaveShaper(); ws.curve = distCurve(8);
    const mix = ctx.createGain(); mix.gain.value = 1.4;
    bus.connect(ws); ws.connect(f1); ws.connect(f2); f1.connect(mix); f2.connect(mix); mix.connect(v.out);
    tone(v, { type: 'sawtooth', f: f0, f2: f0 * 0.75, a: 0.12, hold: 0.3, d: 0.6, g: 0.5, vib: { rate: 28, depth: 0.06 }, dest: bus });
    tone(v, { type: 'sawtooth', f: f0 * 1.5, f2: f0 * 1.1, a: 0.12, hold: 0.3, d: 0.55, g: 0.3, detune: 12, vib: { rate: 23, depth: 0.05 }, dest: bus });
    noise(v, { a: 0.1, hold: 0.25, d: 0.6, g: 0.35, filter: { f: 1000, f2: 300 } });
    tone(v, { f: 55, f2: 40, a: 0.1, d: 0.9, g: 0.5 });
    return 1.15;
  },
  magic(v) {
    const pent = [0, 3, 5, 7, 10, 12, 15];
    for (let i = 0; i < 6; i++) {
      const m = 76 + pent[(Math.random() * pent.length) | 0];
      tone(v, { type: i % 2 ? 'triangle' : 'sine', t: i * 0.045, f: mtof(m), a: 0.005, d: 0.4, g: 0.09 });
    }
    tone(v, { type: 'triangle', f: mtof(64), a: 0.05, d: 0.5, g: 0.08, vib: { rate: 6, depth: 0.01 } });
    noise(v, { a: 0.08, d: 0.4, g: 0.12, filter: { type: 'highpass', f: 7000 } });
    return 0.75;
  },
  void(v) {
    noise(v, { a: 0.3, d: 0.5, g: 0.45, filter: { f: 200, f2: 1200, t: 0.3 }, rate: 0.5 });
    tone(v, { f: 62, f2: 28, a: 0.05, d: 0.9, g: 0.8 });
    tone(v, { type: 'sawtooth', f: 124, f2: 40, a: 0.1, d: 0.8, g: 0.25, filter: { f: 500, f2: 120 }, vib: { rate: 5, depth: 0.04 } });
    tone(v, { type: 'sine', f: 1800, f2: 200, t: 0.25, d: 0.5, g: 0.05 });
    return 1.0;
  },
  water(v) {
    noise(v, { a: 0.03, d: 0.4, g: 0.45, filter: { type: 'bandpass', f: 400, f2: 1500, q: 1.5, t: 0.15 }, filter2: { f: 2500 } });
    for (let i = 0; i < 6; i++) {
      const b = rnd(280, 600);
      tone(v, { t: rnd(0, 0.35), f: b, f2: b * 2.6, d: 0.06, g: 0.14 });
    }
    return 0.5;
  },
  sonic(v) {
    // ring-modulated wail + resonant noise ring
    const rm = ctx.createGain(); rm.gain.value = 0;
    const mod = ctx.createOscillator(); mod.frequency.value = 45 * v.p; const mg = ctx.createGain(); mg.gain.value = 1;
    mod.connect(mg); mg.connect(rm.gain); mod.start(v.T); mod.stop(v.T + 0.65);
    rm.connect(v.out);
    tone(v, { type: 'square', f: 900, f2: 300, a: 0.01, d: 0.5, g: 0.35, filter: { f: 3000 }, dest: rm });
    noise(v, { a: 0.02, d: 0.45, g: 0.5, filter: { type: 'bandpass', f: 1200, f2: 600, q: 9 } });
    tone(v, { f: 150, f2: 60, d: 0.2, g: 0.5 });
    return 0.65;
  },
  crystal(v) {
    noise(v, { d: 0.02, g: 0.35, filter: { type: 'highpass', f: 4000 } });
    const base = rnd(1400, 1700);
    [1, 1.5, 2.01, 2.76].forEach((r, i) => tone(v, { type: i ? 'sine' : 'triangle', t: i * 0.02, f: base * r, d: 0.9, g: 0.1 / (1 + i * 0.4) }));
    return 1.0;
  },
  metal(v) {
    [520, 1170, 1730, 2810, 3600].forEach((f, i) => tone(v, { f: f * rnd(0.98, 1.02), d: 0.55 - i * 0.07, g: 0.14 / (1 + i * 0.3) }));
    noise(v, { d: 0.04, g: 0.5, filter: { type: 'bandpass', f: 3200, q: 1.2 } });
    tone(v, { f: 180, f2: 70, d: 0.1, g: 0.5 });
    return 0.6;
  },

  // ---- UI / meta
  ui_click(v) {
    tone(v, { f: 1500, f2: 900, d: 0.045, g: 0.22 });
    tone(v, { type: 'triangle', f: 3000, d: 0.018, g: 0.05 });
    return 0.08;
  },
  ui_open(v) {
    tone(v, { f: 520, f2: 920, a: 0.005, d: 0.12, g: 0.18 });
    tone(v, { type: 'triangle', t: 0.035, f: 1040, f2: 1850, d: 0.12, g: 0.08 });
    noise(v, { a: 0.03, d: 0.1, g: 0.08, filter: { type: 'bandpass', f: 1500, f2: 4000, q: 1 } });
    return 0.2;
  },
  ui_buy(v) {
    [mtof(83), mtof(88), mtof(95)].forEach((f, i) => {
      tone(v, { type: 'square', t: i * 0.07, f, d: 0.2, g: 0.07, filter: { f: 4000 } });
      tone(v, { t: i * 0.07, f, d: 0.3, g: 0.1 });
    });
    noise(v, { t: 0.14, a: 0.02, d: 0.3, g: 0.1, filter: { type: 'highpass', f: 7000 } });
    return 0.5;
  },
  ui_error(v) {
    tone(v, { type: 'square', f: 233, d: 0.1, hold: 0.03, g: 0.16, filter: { f: 1200 } });
    tone(v, { type: 'square', t: 0.14, f: 175, d: 0.16, hold: 0.04, g: 0.16, filter: { f: 1000 } });
    return 0.36;
  },
  coin(v) {
    tone(v, { type: 'square', f: mtof(83), d: 0.07, g: 0.08, filter: { f: 5000 } });
    tone(v, { type: 'square', t: 0.065, f: mtof(88), d: 0.25, g: 0.08, filter: { f: 5000 } });
    tone(v, { t: 0.065, f: mtof(100), d: 0.2, g: 0.04 });
    return 0.33;
  },
  switch(v) {
    noise(v, { a: 0.04, d: 0.15, g: 0.35, filter: { type: 'bandpass', f: 600, f2: 3000, q: 1.5 } });
    tone(v, { f: 400, f2: 1250, d: 0.12, g: 0.15 });
    tone(v, { type: 'triangle', t: 0.08, f: 1250, d: 0.15, g: 0.08 });
    return 0.28;
  },
  levelup(v) {
    [72, 76, 79, 84, 88].forEach((m, i) => {
      tone(v, { type: 'triangle', t: i * 0.075, f: mtof(m), d: 0.25, g: 0.14 });
      tone(v, { type: 'square', t: i * 0.075, f: mtof(m), d: 0.15, g: 0.035, filter: { f: 3500 } });
    });
    chord({ ...v, T: v.T + 0.38 }, [mtof(72), mtof(76), mtof(79), mtof(84)], { type: 'sawtooth', a: 0.02, d: 0.8, g: 0.035, filter: { f: 3000, f2: 900 } });
    noise(v, { t: 0.38, a: 0.05, d: 0.6, g: 0.1, filter: { type: 'highpass', f: 7000 } });
    return 1.3;
  },
  unlock(v) {
    noise(v, { a: 0.5, d: 0.05, g: 0.35, filter: { type: 'bandpass', f: 300, f2: 6000, t: 0.55, q: 1.2 } });
    tone(v, { type: 'sawtooth', f: 110, f2: 440, a: 0.5, d: 0.05, g: 0.1, filter: { f: 600, f2: 4000, t: 0.55 } });
    const h = { ...v, T: v.T + 0.55 };
    tone(h, { f: 90, f2: 40, d: 0.5, g: 0.7 });
    chord(h, [mtof(60), mtof(64), mtof(67), mtof(72), mtof(76)], { type: 'sawtooth', a: 0.01, d: 1.4, g: 0.045, filter: { f: 4500, f2: 1200, t: 1.2 } });
    [84, 88, 91, 96].forEach((m, i) => tone(h, { type: 'triangle', t: 0.08 + i * 0.07, f: mtof(m), d: 0.5, g: 0.08 }));
    noise(h, { a: 0.05, d: 1.0, g: 0.12, filter: { type: 'highpass', f: 7000 } });
    return 2.1;
  },
  reward(v) {
    [79, 83, 86, 91, 95].forEach((m, i) => {
      tone(v, { type: 'triangle', t: i * 0.06, f: mtof(m), d: 0.3, g: 0.12 });
      tone(v, { t: i * 0.06, f: mtof(m + 12), d: 0.2, g: 0.03 });
    });
    noise(v, { t: 0.2, a: 0.04, d: 0.4, g: 0.08, filter: { type: 'highpass', f: 7500 } });
    return 0.7;
  },
  victory(v) {
    // ta-ta-ta-taaa fanfare with brass-ish saws
    const brass = (t, m, d, g = 0.08) => {
      tone(v, { type: 'sawtooth', t, f: mtof(m), a: 0.02, d, g, filter: { f: 900, f2: 3200, t: 0.06, q: 1 }, vib: d > 0.4 ? { rate: 5.5, depth: 0.006 } : null });
      tone(v, { type: 'sawtooth', t, f: mtof(m), a: 0.02, d, g: g * 0.7, detune: 10, filter: { f: 2200 } });
    };
    brass(0, 67, 0.12); brass(0.14, 67, 0.12); brass(0.28, 67, 0.12);
    brass(0.42, 72, 1.1, 0.1); brass(0.42, 76, 1.1, 0.07); brass(0.42, 79, 1.1, 0.06);
    tone(v, { t: 0.42, f: 65, f2: 45, d: 0.4, g: 0.6 });
    noise(v, { t: 0.42, d: 0.6, g: 0.25, filter: { type: 'highpass', f: 5000 } }); // cymbal
    [84, 88, 91].forEach((m, i) => tone(v, { type: 'triangle', t: 0.6 + i * 0.08, f: mtof(m), d: 0.5, g: 0.06 }));
    return 1.7;
  },
  defeat(v) {
    [64, 62, 60, 59].forEach((m, i) => {
      tone(v, { type: 'triangle', t: i * 0.32, f: mtof(m), a: 0.03, d: i === 3 ? 1.3 : 0.45, g: 0.14, vib: i === 3 ? { rate: 4.5, depth: 0.008 } : null });
      tone(v, { type: 'sawtooth', t: i * 0.32, f: mtof(m - 12), a: 0.05, d: i === 3 ? 1.3 : 0.4, g: 0.04, filter: { f: 700 } });
    });
    tone(v, { t: 0.96, f: mtof(40), a: 0.1, d: 1.4, g: 0.25 });
    return 2.4;
  },
  boss_intro(v) {
    tone(v, { f: 70, f2: 24, d: 1.6, g: 1.0 });
    noise(v, { d: 1.0, g: 0.7, dist: 4, filter: { f: 1800, f2: 90, t: 0.9 } });
    chord(v, [mtof(31), mtof(38), mtof(43)], { type: 'sawtooth', a: 0.35, hold: 0.6, d: 1.4, g: 0.12, filter: { f: 300, f2: 1400, t: 0.9, q: 2 } });
    [520, 1170, 1730].forEach((f) => tone(v, { t: 0.02, f, d: 1.2, g: 0.05 }));
    noise(v, { t: 0.9, a: 0.4, d: 0.8, g: 0.2, filter: { type: 'bandpass', f: 200, f2: 2000, q: 1 } });
    return 2.6;
  },
};

// Reverb send per sound (default 0.14).
const REV = { ult: 0.4, explosion: 0.25, thunder: 0.35, heal: 0.35, magic: 0.4, crystal: 0.45, void: 0.45, unlock: 0.4, victory: 0.35,
  defeat: 0.4, boss_intro: 0.45, roar: 0.3, levelup: 0.3, reward: 0.25, shield: 0.3, ice: 0.3, sonic: 0.25,
  ui_click: 0.03, ui_open: 0.06, ui_buy: 0.15, ui_error: 0.04, coin: 0.12, punch: 0.08, kick: 0.08, hit: 0.1 };
// Base gain trims so the mix stays balanced.
const TRIM = { ui_click: 0.7, ui_open: 0.7, ui_error: 0.8, explosion: 0.9, ult: 0.9, thunder: 0.85, boss_intro: 0.9, roar: 0.85 };

// ---------------------------------------------------------------- voice engine (v2)
// Every one-shot (v1 SFX, stingers, hero sounds, element sounds) goes through spawn():
//  · per-key throttle · priority voice stealing (stolen voices really stop their sources)
//  · node budget: the live node count of all voices is capped (NODE_CAP, lower on phones);
//    low-priority sounds are dropped when full and recipes switch to a "lite" layer set above 55%.
const PRIO = { ui_click: 3, ui_open: 3, ui_buy: 3, ui_error: 3, coin: 3, levelup: 4, unlock: 5, reward: 4, victory: 5, defeat: 5,
  boss_intro: 5, switch: 3, ult: 4, explosion: 3, thunder: 3, roar: 3,
  boss_intro2: 5, team_ult: 5, mission_start: 5, mission_complete: 5, achievement: 5, summon_rare: 5, parry: 4, reaction: 4 };
// music ducking for big stingers: [depth 0..1, seconds]
const DUCK = { boss_intro: [0.4, 1.8], boss_intro2: [0.6, 2.4], team_ult: [0.5, 1.8], summon_rare: [0.5, 2.4], mission_complete: [0.55, 1.6],
  mission_start: [0.35, 0.9], achievement: [0.3, 0.8], victory: [0.4, 1.4], defeat: [0.4, 1.8], unlock: [0.35, 1.5] };

function liveNodes(now) {
  let n = 0;
  for (let i = voices.length - 1; i >= 0; i--) { if (voices[i].end < now) voices.splice(i, 1); else n += voices[i].nodes; }
  return n;
}
function killVoice(k) {
  const v = voices[k], now = ctx.currentTime;
  try { v.out.gain.cancelScheduledValues(now); v.out.gain.setTargetAtTime(0, now, 0.012); } catch (e) { /* ignore */ }
  if (v.srcs) for (const s of v.srcs) { try { s.stop(now + 0.06); } catch (e) { /* already stopped */ } }
  voices.splice(k, 1);
}
/** steal the lowest-priority (then oldest) voice whose priority ≤ maxPrio → false if none */
function stealOne(maxPrio) {
  let k = -1;
  for (let i = 0; i < voices.length; i++) {
    const v = voices[i];
    if (v.prio > maxPrio) continue;
    if (k < 0 || v.prio < voices[k].prio || (v.prio === voices[k].prio && v.start < voices[k].start)) k = i;
  }
  if (k < 0) return false;
  killVoice(k); return true;
}
function stealOldest() { return stealOne(99); }

function spawn(key, fn, o, arg) {
  if (ctx.state !== 'running') {
    // Before the first gesture (or while the tab is hidden) don't queue sounds that would burst out later.
    if (!unlocked || hiddenSuspended) return false;
    resume();
  }
  const now = ctx.currentTime;
  if (lastAt[key] !== undefined && now - lastAt[key] < (o.thr ?? THROTTLE)) return false;
  const prio = o.prio ?? 2;
  let nodes = liveNodes(now);
  if (prio <= 1 && nodes > NODE_CAP) return false;            // full mix: drop footsteps/swings rather than steal
  while (voices.length >= VOICE_CAP && stealOne(prio)) { /* steal */ }
  if (voices.length >= VOICE_CAP) return false;
  while (nodes > NODE_CAP * 0.85 && stealOne(prio)) nodes = liveNodes(now);
  const g = Math.max(0, o.vol ?? 1);
  if (!(g > 0.0001)) return false;
  lastAt[key] = now;
  const out = ctx.createGain(); out.gain.value = g;
  out.connect(sfxBus);
  const send = ctx.createGain(); send.gain.value = o.rev ?? 0.14;
  out.connect(send); send.connect(revIn);
  const jit = o.jitter ?? 0.05;
  const p = Math.max(0.25, +o.pitch || 1) * (1 + (Math.random() * 2 - 1) * jit);
  lite = nodes > NODE_CAP * 0.55;
  const n0 = NC, srcs = [];
  collect = srcs;
  let dur = 0.5;
  try { dur = fn({ T: now + 0.005, p, out }, arg) || 0.5; } catch (e) { console.warn('[audio] sfx failed', key, e); }
  collect = null; lite = false;
  voices.push({ start: now, end: now + dur, out, nodes: NC - n0 + 2, prio, srcs });
  setTimeout(() => { try { out.disconnect(); send.disconnect(); } catch (e) { /* ignore */ } }, (dur + 0.6) * 1000);
  return true;
}

function duck(depth, dur) {
  if (!duckG) return;
  const now = ctx.currentTime, gp = duckG.gain;
  try { gp.cancelScheduledValues(now); gp.setTargetAtTime(Math.max(0.05, 1 - depth), now, 0.05); gp.setTargetAtTime(1, now + dur, 0.45); } catch (e) { /* ignore */ }
}

function play(name, opts = {}) {
  if (!ensure()) return;
  if (!unlocked) attachGesture();
  const fn = S[name];
  if (!fn) { if (typeof console !== 'undefined') console.warn('[audio] unknown sfx', name); return; }
  const ok = spawn(name, fn, { vol: Math.max(0, opts.vol ?? 1) * (TRIM[name] ?? 1), pitch: opts.pitch ?? 1, rev: REV[name] ?? 0.14, prio: PRIO[name] ?? 2 }, opts);
  if (ok && DUCK[name]) duck(DUCK[name][0], DUCK[name][1]);
}

// ================================================================ v2: timbres, per-hero sounds, element sounds
// Timbre spec (all frequencies relative to the played note):
//  w wave · pt additive partial ratios · fm [ratio, index] · uni detune cents (2nd osc) · a attack s · d decay ×
//  f [filterType, ×freq, Q, end×] · ds distortion · cr bit-crush steps · vb [rate, depth] · rg ring-mod ratio
//  nz [gain, filterType, ×freq, Q] noise layer (nk:1 keeps it in lite mode) · sb sub-octave gain · gl glide end ×
//  ch chirp start × (pitch drop attack) · rv reversed envelope · tk retrigger ticks (jp: jumping pitch) · fo [f1,f2] formants
//  o octave · g gain · rev extra reverb
const TIMBRES = {
  // bells, glass, shimmer, metal
  shimmer: { w: 'sine', fm: [3.01, 1.2], uni: 9, vb: [6, 0.004], nz: [0.12, 'highpass', 6, 0.7], d: 1.6, g: 0.8, rev: 0.25 },
  bell: { w: 'sine', pt: [1, 2.76, 5.4, 8.93], d: 2.2, g: 0.85, rev: 0.25 },
  chime: { w: 'sine', pt: [1, 3.0, 4.07], o: 1, d: 1.6, g: 0.7, rev: 0.25 },
  glass: { w: 'sine', fm: [3.5, 0.6], pt: [1, 2.32], o: 1, d: 1.3, g: 0.65, rev: 0.25 },
  crystal: { w: 'triangle', pt: [1, 1.5, 2.01, 2.76], o: 1, d: 1.5, g: 0.6, nz: [0.18, 'highpass', 4, 1], rev: 0.3 },
  gong: { w: 'sine', fm: [1.41, 2.2], pt: [1, 1.47, 2.09], o: -1, a: 0.01, d: 2.4, g: 0.9, rev: 0.3 },
  fm: { w: 'sine', fm: [2, 3.5], d: 0.9, f: ['lowpass', 8, 0.7, 2], g: 0.8 },
  metal: { w: 'sine', pt: [1, 2.26, 3.33, 5.4], fm: [1.73, 1.4], d: 0.9, nz: [0.22, 'bandpass', 4, 1.5], g: 0.75 },
  steel: { w: 'sawtooth', fm: [2.4, 0.8], f: ['bandpass', 3, 3], d: 0.7, nz: [0.28, 'highpass', 5, 0.8], g: 0.8 },
  anvil: { w: 'sine', pt: [1, 2.62, 4.15], ch: 1.6, d: 0.6, nz: [0.32, 'bandpass', 3, 2], g: 0.9 },
  // pads, voices, organs
  pad: { w: 'sawtooth', uni: 12, a: 0.06, d: 1.4, f: ['lowpass', 3, 0.7, 1.6], g: 0.55, rev: 0.3 },
  choir: { w: 'sawtooth', uni: 10, a: 0.05, d: 1.3, fo: [760, 1180], vb: [5, 0.005], g: 0.9, rev: 0.35 },
  drone: { w: 'sawtooth', uni: 7, a: 0.05, d: 1.5, f: ['lowpass', 2, 2, 0.7], sb: 0.5, vb: [3, 0.006], o: -1, g: 0.6, rev: 0.3 },
  organ: { w: 'sine', pt: [1, 2, 3, 4], a: 0.015, d: 1.0, vb: [6.5, 0.003], g: 0.55, rev: 0.25 },
  hollow: { w: 'triangle', f: ['bandpass', 1.5, 6], uni: 5, a: 0.02, d: 1.1, nz: [0.2, 'bandpass', 2, 8], g: 0.9 },
  // plucked, strings, wood
  harp: { w: 'triangle', pt: [1, 2], d: 1.4, f: ['lowpass', 6, 0.7, 0.5], g: 0.8, rev: 0.22 },
  pluck: { w: 'sawtooth', d: 0.6, f: ['lowpass', 8, 2, 0.25], g: 0.65 },
  string: { w: 'sawtooth', uni: 6, d: 0.9, f: ['lowpass', 5, 1, 0.4], vb: [5.5, 0.004], g: 0.6 },
  wood: { w: 'triangle', ch: 2, d: 0.25, f: ['bandpass', 2.5, 3], nz: [0.25, 'bandpass', 4, 4], g: 0.9 },
  // brass & saws
  brass: { w: 'sawtooth', uni: 8, a: 0.025, d: 0.8, f: ['lowpass', 1.5, 1.2, 4], g: 0.6 },
  horn: { w: 'sawtooth', a: 0.04, d: 1.0, f: ['lowpass', 2.5, 1, 1.4], vb: [5, 0.005], sb: 0.3, g: 0.6 },
  saw: { w: 'sawtooth', d: 0.6, f: ['lowpass', 6, 1], g: 0.5 },
  synth_saw: { w: 'sawtooth', uni: 18, d: 0.7, f: ['lowpass', 4, 4, 0.6], g: 0.55 },
  // raw waves
  square: { w: 'square', d: 0.5, f: ['lowpass', 8, 0.8], g: 0.45 },
  triangle: { w: 'triangle', d: 0.6, g: 0.9 },
  sine: { w: 'sine', d: 0.7, g: 0.9 },
  pulse: { w: 'square', tk: 3, d: 0.5, f: ['lowpass', 5, 2], g: 0.55 },
  // percussive / body
  thud: { w: 'sine', ch: 3, o: -2, d: 0.35, nz: [0.35, 'lowpass', 3, 0.7], g: 1.1 },
  drum: { w: 'triangle', ch: 2.2, o: -1, d: 0.4, nz: [0.4, 'bandpass', 4, 1], g: 1.0 },
  fist: { w: 'sine', ch: 2.5, o: -1, d: 0.2, nz: [0.45, 'lowpass', 8, 0.7], ds: 2, g: 1.0 },
  sub: { w: 'sine', o: -2, d: 0.8, ds: 1.5, g: 1.2 },
  bass: { w: 'sawtooth', o: -1, d: 0.6, f: ['lowpass', 3, 3, 0.5], sb: 0.6, g: 0.75 },
  rumble: { w: 'sawtooth', o: -2, d: 1.0, f: ['lowpass', 4, 1], nz: [0.55, 'lowpass', 2, 0.5], ds: 3, g: 0.8 },
  thunder: { w: 'sawtooth', o: -1, d: 1.0, ds: 4, nz: [0.7, 'lowpass', 6, 0.5], f: ['lowpass', 6, 1, 0.3], g: 0.7, rev: 0.3 },
  // creature / organic
  growl: { w: 'sawtooth', o: -1, vb: [27, 0.05], ds: 6, fo: [520, 900], d: 0.6, g: 0.7 },
  organic: { w: 'triangle', vb: [9, 0.03], gl: 0.8, f: ['bandpass', 2, 4], nz: [0.22, 'bandpass', 3, 5], d: 0.6, g: 0.95 },
  wet: { w: 'sine', gl: 1.9, ch: 0.6, d: 0.25, nz: [0.28, 'bandpass', 3, 3], g: 0.9 },
  bubble: { w: 'sine', gl: 2.4, tk: 3, d: 0.4, g: 0.8 },
  buzz: { w: 'sawtooth', vb: [55, 0.02], f: ['bandpass', 3, 5], ds: 3, d: 0.5, g: 0.55 },
  // otherworldly
  warp: { w: 'sine', gl: 0.5, vb: [7, 0.04], uni: 25, d: 0.9, g: 0.85, rev: 0.3 },
  void: { w: 'sawtooth', o: -1, gl: 0.6, f: ['lowpass', 2, 2, 0.5], sb: 0.6, vb: [4, 0.02], d: 1.0, g: 0.7, rev: 0.35 },
  reverse: { w: 'triangle', rv: 1, pt: [1, 2.01], d: 0.7, g: 0.8, rev: 0.35 },
  sonic: { w: 'square', rg: 0.37, f: ['bandpass', 2, 7, 0.5], d: 0.6, g: 0.7 },
  glitch: { w: 'square', tk: 5, jp: 1, cr: 6, d: 0.5, g: 0.5 },
  digital: { w: 'square', cr: 4, f: ['lowpass', 6, 1], d: 0.5, g: 0.5 },
  bitcrush: { w: 'sawtooth', cr: 3, d: 0.6, g: 0.5 },
  servo: { w: 'square', gl: 1.5, tk: 2, f: ['bandpass', 2, 4], nz: [0.18, 'bandpass', 5, 6], d: 0.45, g: 0.6 },
  hydraulic: { w: 'sawtooth', o: -1, gl: 0.7, f: ['lowpass', 3, 2], nz: [0.55, 'highpass', 6, 0.6], d: 0.55, g: 0.7 },
  laser: { w: 'sawtooth', o: 1, gl: 0.18, f: ['lowpass', 4, 3, 0.3], uni: 15, d: 0.35, g: 0.5 },
  noise: { w: 'sine', nz: [0.9, 'bandpass', 3, 1.2], nk: 1, d: 0.4, g: 0.25 },
  // weapons
  blade: { w: 'sawtooth', fm: [3.3, 1], f: ['highpass', 2, 1.5], nz: [0.55, 'bandpass', 6, 3], nk: 1, d: 0.4, g: 0.45 },
  whip: { w: 'sine', gl: 3, d: 0.15, nz: [0.7, 'highpass', 8, 1], nk: 1, g: 0.5 },
  chain: { w: 'sine', pt: [1, 2.7], tk: 4, jp: 1, nz: [0.35, 'bandpass', 6, 4], d: 0.5, g: 0.6 },
  // Turkish element timbres used by the registry for the 33 hand-made heroes
  alev: { w: 'sawtooth', ds: 3, f: ['lowpass', 4, 1, 0.6], nz: [0.55, 'bandpass', 3, 0.8], nk: 1, d: 0.6, g: 0.5 },
  buz: { w: 'triangle', pt: [1, 2.4, 3.9], o: 1, nz: [0.22, 'highpass', 5, 1], d: 1.1, g: 0.6, rev: 0.3 },
  elektrik: { w: 'sawtooth', rg: 3.1, tk: 3, jp: 1, f: ['highpass', 1, 1], nz: [0.35, 'highpass', 6, 0.7], d: 0.45, g: 0.45 },
  su: { w: 'sine', gl: 1.6, vb: [8, 0.02], nz: [0.35, 'bandpass', 2, 2], d: 0.5, g: 0.85 },
  doga: { w: 'triangle', pt: [1, 1.5], vb: [5, 0.006], f: ['lowpass', 5, 0.8], d: 0.9, g: 0.75, rev: 0.25 },
  bosluk: { w: 'sine', o: -1, gl: 0.55, fm: [0.5, 2], sb: 0.5, d: 1.1, g: 0.75, rev: 0.4 },
  isik: { w: 'sine', pt: [1, 2, 3, 4], uni: 6, o: 1, a: 0.03, d: 1.2, g: 0.5, rev: 0.35 },
  golge: { w: 'sawtooth', o: -1, uni: 20, f: ['lowpass', 1.6, 3, 0.6], vb: [3, 0.01], d: 0.9, g: 0.7, rev: 0.3 },
  kozmik: { w: 'sine', fm: [1.5, 2.5], uni: 8, vb: [4, 0.006], d: 1.3, g: 0.7, rev: 0.35 },
  ses: { w: 'square', rg: 0.5, f: ['bandpass', 2, 6], d: 0.6, g: 0.6 },
  zaman: { w: 'triangle', pt: [1, 3], tk: 4, d: 0.6, g: 0.7 },
  kristal: { w: 'sine', pt: [1, 2.01, 3.2, 4.3], fm: [4, 0.3], o: 1, d: 1.4, g: 0.6, rev: 0.35 },
  darbe: { w: 'triangle', ch: 2.4, o: -1, d: 0.3, nz: [0.45, 'lowpass', 6, 0.7], ds: 1.5, g: 1.0 },
  kaos: { w: 'sawtooth', tk: 4, jp: 1, ds: 4, rg: 1.33, d: 0.6, g: 0.45 },
  zehir: { w: 'sine', gl: 0.7, vb: [11, 0.04], f: ['bandpass', 2, 3], nz: [0.28, 'bandpass', 2, 6], d: 0.6, g: 0.9 },
};
const DEFAULT_TIMBRE = 'triangle';
const TIMBRE_KEYS = Object.keys(TIMBRES);
const ACCENTS = ['bell', 'chime', 'glass', 'pluck', 'sine', 'triangle', 'harp', 'crystal', 'pulse', 'square', 'fm', 'wood'];
const JUMPS = [1, 1.5, 0.75, 2, 1.25];
const crushCurves = new Map();
function crushCurve(steps) {
  if (crushCurves.has(steps)) return crushCurves.get(steps);
  const n = 512, c = new Float32Array(n);
  for (let i = 0; i < n; i++) { const x = (i / (n - 1)) * 2 - 1; c[i] = Math.round(x * steps) / steps; }
  crushCurves.set(steps, c); return c;
}

/** One note of a timbre at absolute frequency `freq`, `dur` s, peak gain `g`, starting at v.T + t. Allocation-light, node-counted. */
function tnote(v, sp, freq, dur, g, t = 0) {
  if (!sp) sp = TIMBRES[DEFAULT_TIMBRE];
  freq *= sp.o ? Math.pow(2, sp.o) : 1;
  if (!(freq > 0) || !Number.isFinite(freq)) return null;
  freq = Math.min(Math.max(freq, 32), ctx.sampleRate * 0.42);
  const T = v.T + t;
  const d = Math.max(0.03, dur * (sp.d ?? 1));
  const a = Math.min(sp.a ?? 0.004, d * 0.6);
  const end = T + a + d;
  const peak = Math.max(0.0002, g * (sp.g ?? 1));
  const dest = v.out;
  const ng = ctx.createGain(); NC++;
  const gp = ng.gain;
  const ticks = sp.tk > 1 ? (lite ? Math.min(sp.tk, 3) : sp.tk) : 0;
  if (ticks) {
    const step = (a + d) / ticks;
    gp.setValueAtTime(0.0001, T);
    for (let k = 0; k < ticks; k++) {
      const tk = T + k * step;
      gp.setValueAtTime(peak * (1 - (k / (ticks + 1)) * 0.5), tk);
      gp.exponentialRampToValueAtTime(0.0001, tk + step * 0.85);
    }
  } else if (sp.rv) {
    gp.setValueAtTime(0.0001, T);
    gp.exponentialRampToValueAtTime(peak, T + (a + d) * 0.9);
    gp.linearRampToValueAtTime(0, end);
  } else envelope(gp, T, a, 0, d, peak);
  ng.connect(dest);

  let input = ng;
  if (sp.ds || sp.cr) {
    const ws = ctx.createWaveShaper(); NC++;
    ws.curve = sp.cr ? crushCurve(sp.cr) : distCurve(sp.ds);
    ws.connect(input); input = ws;
  }
  if (sp.f) {
    const bq = ctx.createBiquadFilter(); NC++;
    bq.type = sp.f[0];
    const f0 = Math.min(Math.max(20, freq * sp.f[1]), 18000);
    bq.frequency.setValueAtTime(f0, T);
    if (sp.f[3]) bq.frequency.exponentialRampToValueAtTime(Math.min(Math.max(20, f0 * sp.f[3]), 18000), end);
    bq.Q.value = sp.f[2] ?? 0.8;
    bq.connect(input); input = bq;
  }
  if (sp.fo) {
    const bus = ctx.createGain(), mix = ctx.createGain(); NC += 4;
    mix.gain.value = 2.6; mix.connect(input);
    for (const ff of sp.fo) { const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = ff; bp.Q.value = 6; bus.connect(bp); bp.connect(mix); }
    input = bus;
  }
  if (sp.rg && !lite) {
    const rgG = ctx.createGain(); rgG.gain.value = 0;
    const ro = ctx.createOscillator(); ro.frequency.setValueAtTime(freq * sp.rg, T);
    ro.connect(rgG.gain); rgG.connect(input); input = rgG;
    ro.start(T); ro.stop(end + 0.05); NC += 2; if (collect) collect.push(ro);
  }

  const parts = sp.pt ? (lite ? 2 : sp.pt.length) : 1;
  let first = null;
  for (let i = 0; i < parts; i++) {
    const r = sp.pt ? sp.pt[i] : 1;
    const osc = ctx.createOscillator(); NC++;
    osc.type = i ? 'sine' : (sp.w || 'sine');
    freqEnv(osc.frequency, sp, freq * r, T, end, ticks, d);
    if (parts > 1) { const pg = ctx.createGain(); pg.gain.value = 1 / (1 + i * 0.8); osc.connect(pg); pg.connect(input); NC++; }
    else osc.connect(input);
    osc.start(T); osc.stop(end + 0.05);
    if (collect) collect.push(osc);
    if (!first) first = osc;
  }
  if (sp.uni && !lite) {
    const o2 = ctx.createOscillator(); NC++;
    o2.type = sp.w || 'sine'; o2.detune.value = sp.uni;
    freqEnv(o2.frequency, sp, freq, T, end, ticks, d);
    o2.connect(input); o2.start(T); o2.stop(end + 0.05);
    if (collect) collect.push(o2);
  }
  if (sp.fm) {
    const mo = ctx.createOscillator(), mg = ctx.createGain(); NC += 2;
    mo.frequency.setValueAtTime(freq * sp.fm[0], T);
    if (sp.gl) mo.frequency.exponentialRampToValueAtTime(Math.max(1, freq * sp.fm[0] * sp.gl), end);
    mg.gain.setValueAtTime(freq * sp.fm[1], T);
    mg.gain.exponentialRampToValueAtTime(Math.max(0.01, freq * sp.fm[1] * 0.15), end);
    mo.connect(mg); mg.connect(first.frequency);
    mo.start(T); mo.stop(end + 0.05); if (collect) collect.push(mo);
  }
  if (sp.vb && !lite) {
    const l = ctx.createOscillator(), lg = ctx.createGain(); NC += 2;
    l.frequency.value = sp.vb[0]; lg.gain.value = sp.vb[1] * freq;
    l.connect(lg); lg.connect(first.frequency);
    l.start(T); l.stop(end + 0.05); if (collect) collect.push(l);
  }
  if (sp.sb && !lite) tone({ T, p: 1, out: dest }, { f: Math.max(30, freq / 2), d, a, g: peak * sp.sb });
  if (sp.nz && (!lite || sp.nk)) {
    noise({ T, p: 1, out: dest }, { a: Math.min(0.01, a), d: Math.min(d, 0.6), g: g * sp.nz[0],
      filter: { type: sp.nz[1], f: Math.min(16000, freq * sp.nz[2]), q: sp.nz[3] } });
  }
  return ng;
}
function freqEnv(fp, sp, f, T, end, ticks, d) {
  if (ticks && sp.jp) {
    const step = (end - T) / ticks;
    for (let k = 0; k < ticks; k++) fp.setValueAtTime(f * JUMPS[k % JUMPS.length], T + k * step);
    return;
  }
  if (sp.ch) { fp.setValueAtTime(f * sp.ch, T); fp.exponentialRampToValueAtTime(f, T + Math.min(0.045, d * 0.3)); }
  else fp.setValueAtTime(f, T);
  if (sp.gl) fp.exponentialRampToValueAtTime(Math.max(1, f * sp.gl), end);
}

// ---------------------------------------------------------------- hero profiles (pure data; works in Node)
const SCALES = {
  ionian: [0, 2, 4, 5, 7, 9, 11], dorian: [0, 2, 3, 5, 7, 9, 10], phrygian: [0, 1, 3, 5, 7, 8, 10], lydian: [0, 2, 4, 6, 7, 9, 11],
  mixolydian: [0, 2, 4, 5, 7, 9, 10], aeolian: [0, 2, 3, 5, 7, 8, 10], harmonic: [0, 2, 3, 5, 7, 8, 11], penta: [0, 2, 4, 7, 9],
  pentam: [0, 3, 5, 7, 10], whole: [0, 2, 4, 6, 8, 10], hijaz: [0, 1, 4, 5, 7, 8, 10],
};
const SCALE_KEYS = Object.keys(SCALES);
const CLASS_SCALES = {
  kozmik: ['lydian', 'whole', 'ionian', 'dorian'], tanrisal: ['ionian', 'lydian', 'mixolydian', 'penta'], efsanevi: ['dorian', 'mixolydian', 'aeolian', 'harmonic'],
  superguclu: ['mixolydian', 'aeolian', 'ionian', 'pentam'], teknolojik: ['dorian', 'penta', 'whole', 'aeolian'], buyucu: ['harmonic', 'dorian', 'hijaz', 'phrygian'],
  mutant: ['phrygian', 'pentam', 'harmonic', 'aeolian'], uzayli: ['whole', 'phrygian', 'hijaz', 'lydian'], boyutlar: ['whole', 'lydian', 'harmonic', 'phrygian'],
  savasci: ['pentam', 'hijaz', 'dorian', 'aeolian'], destek: ['ionian', 'penta', 'lydian', 'mixolydian'], hiz: ['mixolydian', 'penta', 'dorian', 'lydian'],
};
// Ultimate signature motifs: [scale degree, length in beats]; each hero gets one by id.
const MOTIFS = [
  [[0, 1], [2, 1], [4, 2]], [[0, 1], [4, 1], [7, 2]], [[4, 1], [2, 1], [0, 1], [4, 3]], [[0, 2], [0, 1], [4, 1], [5, 3]],
  [[7, 1], [6, 1], [4, 1], [7, 3]], [[0, 1], [1, 1], [2, 1], [4, 1], [7, 3]], [[0, 1], [-1, 1], [0, 1], [4, 3]], [[2, 1], [4, 1], [2, 1], [7, 3]],
  [[0, 1], [3, 1], [5, 1], [4, 3]], [[7, 2], [4, 1], [5, 1], [7, 2]], [[0, 1], [0, 1], [0, 1], [5, 3]], [[4, 1], [5, 1], [6, 1], [7, 3]],
  [[0, 2], [4, 2], [3, 1], [4, 3]], [[0, 1], [2, 1], [1, 1], [3, 1], [4, 3]], [[0, 1], [4, 1], [2, 1], [6, 1], [7, 3]], [[5, 1], [4, 1], [2, 1], [1, 1], [0, 3]],
  [[0, 1], [7, 1], [5, 1], [4, 2]], [[2, 1], [0, 1], [4, 1], [2, 1], [7, 3]], [[0, 3], [7, 1], [6, 1], [7, 3]], [[0, 1], [2, 1], [4, 1], [6, 1], [8, 3]],
];
function hashStr(s) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
  h ^= h >>> 15; h = Math.imul(h, 2246822507); h ^= h >>> 13;
  return h >>> 0;
}
const profCache = new Map();
/** Resolve the sound profile of a hero def or a battle unit (unit.heroDef). Deterministic; derives everything missing from the id. */
function heroProfile(who, opts = {}) {
  const unit = who && who.heroDef ? who : (opts.unit || null);
  const def = (who && who.heroDef) || who || {};
  const id = String(def.id ?? unit?.id ?? 'anon');
  const cosId = String(opts.costume ?? unit?.costumeId ?? 'base');
  const key = id + '|' + cosId + '|' + (opts.sfxTimbre || '');
  let P = profCache.get(key);
  if (P) return P;
  const sfx = (def.sfx && typeof def.sfx === 'object') ? def.sfx : {};
  const h = hashStr(id), h2 = hashStr(id + '|sfx2');
  let timbre = typeof sfx.timbre === 'string' ? sfx.timbre
    : (Array.isArray(sfx.timbres) && sfx.timbres.length ? String(sfx.timbres[h % sfx.timbres.length]) : null);
  let ct = opts.sfxTimbre || unit?.sfxTimbre || unit?.costume?.sfxTimbre || null;
  if (!ct && cosId !== 'base') {
    try { const list = def.costumes; if (Array.isArray(list)) ct = list.find((c) => c && c.id === cosId)?.sfxTimbre || null; } catch (e) { /* lazy getter failed */ }
  }
  if (typeof ct === 'string' && ct) timbre = ct;
  if (!timbre) timbre = TIMBRE_KEYS[h % TIMBRE_KEYS.length];          // no profile → deterministic pick by id
  const known = !!TIMBRES[timbre];
  let pitch = Array.isArray(sfx.pitch) ? (Number(sfx.pitch[0]) + Number(sfx.pitch[1])) / 2 : Number(sfx.pitch);
  if (!(pitch > 0)) pitch = 0.82 + ((h >>> 5) % 1000) / 1000 * 0.42;
  pitch = Math.min(2, Math.max(0.5, pitch));
  const pool = CLASS_SCALES[def.cls] || SCALE_KEYS;
  const scaleName = pool[(h >>> 3) % pool.length];
  const root = Math.min(79, Math.max(43, Math.round(57 + 12 * Math.log2(pitch)) + ((h >>> 7) % 7) - 3));
  let timbre2 = ACCENTS[(h2 >>> 4) % ACCENTS.length];
  if (timbre2 === timbre) timbre2 = ACCENTS[((h2 >>> 4) + 1) % ACCENTS.length];
  const detune = ((h2 >>> 9) % 25) - 12;
  P = {
    id, timbre, timbre2, known, spec: TIMBRES[timbre] || TIMBRES[DEFAULT_TIMBRE], spec2: TIMBRES[timbre2],
    pitch, root, scaleName, scale: SCALES[scaleName], motif: hashStr(id + '|motif') % MOTIFS.length,
    bright: 0.75 + ((h2 >>> 14) % 1000) / 1000 * 0.7, detune, tune: Math.pow(2, detune / 1200),
    signature: Number.isFinite(+sfx.signature) ? +sfx.signature : h % 10000,
    el: def.element || unit?.element || null, cls: def.cls || null,
  };
  P.fingerprint = `${P.timbre}|${P.timbre2}|${scaleName}|${root}|${P.motif}|${pitch.toFixed(3)}|${P.bright.toFixed(3)}|${detune}`;
  if (profCache.size > 5000) profCache.clear();
  profCache.set(key, P);
  return P;
}
function deg(sc, i) { const n = sc.length, o = Math.floor(i / n); return sc[i - o * n] + 12 * o; }
/** frequency of scale degree i (octave oct) for profile P, following the voice's pitch jitter */
const F = (v, P, i, oct = 0) => mtof(P.root + deg(P.scale, i) + 12 * oct) * P.tune * (v.p / P.pitch);

function elementTint(v, el, g, t = 0.02) {
  const E = EL[el];
  if (!E || lite) return;
  noise(v, { t, a: 0.03, d: 0.25, g, filter: { type: E.nf[0], f: E.nf[1], q: E.nf[2], track: false } });
}
function motifNotes(v, P, t0, beat, g, longLast, from = 0, to = 99) {
  const mt = MOTIFS[P.motif];
  let t = t0, last = t0;
  for (let k = from; k < Math.min(mt.length, to); k++) {
    const [dg, b] = mt[k], fin = longLast && k === mt.length - 1, d = fin ? 0.7 : beat * b + 0.05;
    tnote(v, P.spec, F(v, P, dg), d, fin ? g * 1.2 : g, t);
    if (fin) tnote(v, P.spec2, F(v, P, dg, 1), d, g * 0.45, t);
    last = t + d; t += beat * b;
  }
  return last;
}

// event → recipe(v, {P, o}) returning duration
const HEV = {
  attack(v, { P, o }) {
    const k = Math.max(0, o.combo | 0), fin = !!o.finisher;
    noise(v, { a: 0.012, d: o.air ? 0.12 : 0.085, g: 0.24, filter: { type: 'bandpass', f: 800 * P.bright, f2: 2800 * P.bright, q: 1.6 } });
    tnote(v, P.spec, F(v, P, (k % 5) + (fin ? 2 : 0) + (o.air ? 4 : 0)), fin ? 0.22 : 0.1, 0.15);
    if (fin) tnote(v, P.spec2, F(v, P, 4, 1), 0.18, 0.06, 0.03);
    return fin ? 0.45 : 0.3;
  },
  heavy(v, { P, o }) {
    const c = clamp01(o.charge ?? 0.6);
    noise(v, { a: 0.03, d: 0.2 + 0.1 * c, g: 0.3 + 0.15 * c, dist: 2, filter: { f: 2000 * P.bright, f2: 260 } });
    tone(v, { f: 130, f2: 38, d: 0.28, g: 0.55 + 0.2 * c });
    tnote(v, P.spec, F(v, P, 0, -1), 0.38, 0.2);
    tnote(v, P.spec2, F(v, P, 4, -1), 0.3, 0.08, 0.025);
    return 0.7;
  },
  skill(v, { P, o }) {
    tnote(v, P.spec, F(v, P, 0), 0.16, 0.12);
    tnote(v, P.spec, F(v, P, 2), 0.22, 0.12, 0.07);
    tnote(v, P.spec2, F(v, P, 4, 1), 0.3, 0.06, 0.14);
    noise(v, { a: 0.06, d: 0.24, g: 0.1, filter: { type: 'highpass', f: 4500 * P.bright, track: false } });
    elementTint(v, o.skill?.element || P.el, 0.12);
    return 0.8;
  },
  ult(v, { P, o }) {
    noise(v, { a: 0.55, d: 0.05, g: 0.4, filter: { type: 'bandpass', f: 200, f2: 4200, t: 0.57, q: 1.4 } });
    tone(v, { type: 'sawtooth', f: 70, f2: 360, a: 0.55, d: 0.05, g: 0.16, filter: { f: 300, f2: 3600, t: 0.57 } });
    tnote(v, P.spec.tk ? P.spec : { ...P.spec, rv: 1 }, F(v, P, 0, -1), 0.55, 0.1);   // reversed swell in the hero's own timbre
    const h = { T: v.T + 0.58, p: v.p, out: v.out };
    tone(h, { f: 105, f2: 28, d: 0.9, g: 0.85 });
    noise(h, { d: 0.7, g: 0.6, dist: 4, filter: { f: 3800, f2: 200, t: 0.6 } });
    elementTint(h, o.skill?.element || P.el, 0.18);
    const last = motifNotes(v, P, 0.68, 0.085, 0.13, true);
    return Math.max(1.6, last + 0.2);
  },
  hurt(v, { P }) {
    tnote(v, { ...P.spec2, gl: 0.72 }, F(v, P, 3), 0.12, 0.1);
    noise(v, { d: 0.09, g: 0.16, filter: { type: 'bandpass', f: 650, q: 2.5 } });
    return 0.3;
  },
  die(v, { P }) {
    tnote(v, { ...P.spec, gl: 0.35 }, F(v, P, 4), 0.9, 0.15);
    tone(v, { f: 90, f2: 30, d: 0.7, g: 0.45 });
    noise(v, { a: 0.05, d: 0.8, g: 0.18, filter: { f: 900, f2: 120, t: 0.8 } });
    return 1.2;
  },
  switch(v, { P }) {
    const mt = MOTIFS[P.motif];
    for (let k = 0; k < 3; k++) tnote(v, P.spec, F(v, P, mt[k % mt.length][0]), 0.14, 0.09, k * 0.055);
    noise(v, { a: 0.03, d: 0.14, g: 0.2, filter: { type: 'bandpass', f: 600, f2: 3200, q: 1.4 } });
    return 0.5;
  },
  jump(v, { P }) {
    tnote(v, { ...P.spec2, gl: 1.7 }, F(v, P, 0), 0.09, 0.07);
    noise(v, { a: 0.01, d: 0.08, g: 0.15, filter: { type: 'bandpass', f: 600, f2: 1600, q: 1.2 } });
    return 0.2;
  },
  land(v, { o }) {
    const hv = o.heavy ? 1.5 : 1;
    tone(v, { f: 105, f2: 36, d: 0.15 * hv, g: 0.5 * hv });
    noise(v, { d: 0.12 * hv, g: 0.3 * hv, filter: { f: 900, f2: 180 } });
    return 0.3;
  },
  block(v, { P }) {
    tone(v, { type: 'triangle', f: 240, f2: 150, d: 0.08, g: 0.35 });
    noise(v, { d: 0.06, g: 0.3, filter: { type: 'bandpass', f: 1300, q: 1.4 } });
    tnote(v, P.spec2, F(v, P, 0), 0.12, 0.06);
    return 0.3;
  },
  parry(v, { P }) {
    for (let k = 0; k < 3; k++) tone(v, { f: 880 * [1, 2.26, 3.33][k], d: 0.4 - k * 0.08, g: 0.1 / (1 + k * 0.4) });
    noise(v, { d: 0.03, g: 0.4, filter: { type: 'highpass', f: 3500 } });
    tnote(v, P.spec, F(v, P, 4, 1), 0.3, 0.11, 0.02);
    tnote(v, P.spec2, F(v, P, 7, 1), 0.35, 0.06, 0.07);
    return 0.6;
  },
  intro(v, { P }) {
    noise(v, { a: 0.2, d: 0.1, g: 0.12, filter: { type: 'bandpass', f: 300, f2: 2400, t: 0.25, q: 1.2 } });
    return motifNotes(v, P, 0.22, 0.1, 0.1, false, 0, 3) + 0.2;
  },
  victory(v, { P }) {
    const last = motifNotes(v, P, 0.02, 0.13, 0.12, true);
    if (!lite) for (const k of [0, 2, 4]) tnote(v, TIMBRES.pad, F(v, P, k, -1), 0.9, 0.035, last - 0.75);
    return last + 0.6;
  },
};
const HEV_META = {
  attack: { prio: 1, g: 0.75, rev: 0.08, thr: 0.045 }, heavy: { prio: 2, g: 0.9, rev: 0.14, thr: 0.08 }, skill: { prio: 3, g: 0.85, rev: 0.2, thr: 0.08 },
  ult: { prio: 5, g: 0.95, rev: 0.3, thr: 0.3 }, hurt: { prio: 2, g: 0.7, rev: 0.08, thr: 0.12 }, die: { prio: 4, g: 0.85, rev: 0.25, thr: 0.3 },
  switch: { prio: 3, g: 0.75, rev: 0.18, thr: 0.15 }, jump: { prio: 1, g: 0.6, rev: 0.06, thr: 0.1 }, land: { prio: 1, g: 0.7, rev: 0.05, thr: 0.1 },
  block: { prio: 2, g: 0.75, rev: 0.08, thr: 0.08 }, parry: { prio: 4, g: 0.9, rev: 0.25, thr: 0.1 }, intro: { prio: 3, g: 0.75, rev: 0.25, thr: 0.5 },
  victory: { prio: 4, g: 0.8, rev: 0.3, thr: 0.5 },
};

function hero(who, event, opts = {}) {
  if (!who || !HEV[event]) return false;
  if (!ensure()) return false;
  if (!unlocked) attachGesture();
  const o = opts || {};
  const P = heroProfile(who, o);
  const m = HEV_META[event];
  return spawn('h:' + P.id + ':' + event, HEV[event], {
    vol: Math.max(0, o.vol ?? 1) * m.g, pitch: P.pitch * (+o.pitch || 1), rev: m.rev + (P.spec.rev || 0) * 0.5, prio: m.prio, jitter: 0.02, thr: m.thr,
  }, { P, o });
}

// ---------------------------------------------------------------- element sounds
// nf = noise colour [type, Hz, Q] · tick = sparkle Hz · root midi · ch chord intervals · lo body thump Hz
const EL = {
  fire: { tb: 'alev', nf: ['bandpass', 900, 0.7], tick: 3800, root: 52, ch: [0, 4, 7], lo: 80 },
  ice: { tb: 'buz', nf: ['highpass', 3000, 1.2], tick: 5200, root: 64, ch: [0, 5, 9], lo: 0 },
  lightning: { tb: 'elektrik', nf: ['highpass', 1800, 0.9], tick: 3000, root: 55, ch: [0, 6, 10], lo: 60, crack: 1 },
  water: { tb: 'su', nf: ['bandpass', 600, 1.4], tick: 1200, root: 53, ch: [0, 4, 9], lo: 0, bub: 1 },
  nature: { tb: 'doga', nf: ['bandpass', 1500, 0.8], tick: 2400, root: 57, ch: [0, 4, 7], lo: 0 },
  void: { tb: 'bosluk', nf: ['lowpass', 500, 1], tick: 900, root: 41, ch: [0, 1, 6], lo: 55 },
  light: { tb: 'isik', nf: ['highpass', 4500, 0.7], tick: 6000, root: 67, ch: [0, 4, 7, 11], lo: 0 },
  shadow: { tb: 'golge', nf: ['lowpass', 800, 1.5], tick: 1500, root: 46, ch: [0, 3, 6], lo: 60 },
  cosmic: { tb: 'kozmik', nf: ['bandpass', 1200, 0.6], tick: 4000, root: 50, ch: [0, 7, 14], lo: 50 },
  tech: { tb: 'digital', nf: ['bandpass', 2600, 3], tick: 3200, root: 60, ch: [0, 5, 10], lo: 0 },
  sound: { tb: 'ses', nf: ['bandpass', 1100, 8], tick: 2200, root: 58, ch: [0, 7, 12], lo: 70 },
  time: { tb: 'zaman', nf: ['bandpass', 2000, 4], tick: 2800, root: 62, ch: [0, 2, 7], lo: 0, clock: 1 },
  crystal: { tb: 'kristal', nf: ['highpass', 4000, 1], tick: 5600, root: 69, ch: [0, 7, 16], lo: 0 },
  physical: { tb: 'darbe', nf: ['lowpass', 1600, 0.8], tick: 2000, root: 45, ch: [0, 7], lo: 110 },
  chaos: { tb: 'kaos', nf: ['bandpass', 1300, 1], tick: 3500, root: 49, ch: [0, 1, 5, 6], lo: 70 },
  poison: { tb: 'zehir', nf: ['bandpass', 700, 5], tick: 1100, root: 48, ch: [0, 3, 8], lo: 0, bub: 1 },
};
const ELF = {
  hit(v, { E }) {
    noise(v, { a: 0.003, d: 0.11, g: 0.45, filter: { type: E.nf[0], f: E.nf[1], q: E.nf[2] } });
    tnote(v, TIMBRES[E.tb], mtof(E.root + 12) * v.p, 0.12, 0.13);
    if (E.lo) tone(v, { f: E.lo, f2: E.lo * 0.45, d: 0.12, g: 0.4 });
    if (E.crack) noise(v, { t: 0.01, d: 0.03, g: 0.35, dist: 5, filter: { type: 'highpass', f: 2500 } });
    return 0.35;
  },
  status(v, { E }) {
    const sp = TIMBRES[E.tb];
    tnote(v, sp.vb ? sp : { ...sp, vb: [6, 0.01] }, mtof(E.root + E.ch[1] + 12) * v.p, 0.4, 0.08);
    const n = lite ? 2 : 4;
    for (let k = 0; k < n; k++) {
      const t = 0.03 + k * (E.clock ? 0.11 : 0.075);
      if (E.bub) tone(v, { t, f: 300 + k * 90, f2: 900 + k * 200, d: 0.05, g: 0.08 });
      else noise(v, { t, d: 0.02, g: 0.12, filter: { type: 'bandpass', f: E.tick * (1 + 0.13 * k), q: 3 } });
    }
    return 0.6;
  },
  reaction(v, { E }) {
    const sp = TIMBRES[E.tb];
    tone(v, { f: 90, f2: 30, d: 0.6, g: 0.75 });
    noise(v, { a: 0.004, d: 0.55, g: 0.55, dist: 3, filter: { type: E.nf[0], f: E.nf[1] * 1.5, f2: E.nf[1] * 0.4, q: E.nf[2] } });
    noise(v, { a: 0.12, d: 0.25, g: 0.2, filter: { type: 'bandpass', f: 400, f2: 6000, t: 0.3, q: 1.2 } });
    for (let k = 0; k < E.ch.length; k++) tnote(v, sp, mtof(E.root + 12 + E.ch[k]) * v.p, 0.8, 0.09, 0.04 + k * 0.035);
    const n = lite ? 2 : 5;
    for (let k = 0; k < n; k++) noise(v, { t: 0.1 + k * 0.07, d: 0.02, g: 0.1, filter: { type: 'bandpass', f: E.tick * (1.4 - 0.1 * k), q: 3 } });
    return 1.1;
  },
};
const EL_KIND = { hit: 'hit', status: 'status', reaction: 'reaction', apply: 'status', tick: 'status', burst: 'reaction' };
const EL_META = { hit: { prio: 1, g: 0.7, rev: 0.12, thr: 0.035 }, status: { prio: 1, g: 0.6, rev: 0.2, thr: 0.09 }, reaction: { prio: 4, g: 0.85, rev: 0.3, thr: 0.12 } };

function element(el, kind = 'hit', opts = {}) {
  const k = EL_KIND[kind] || 'hit';
  if (!ensure()) return false;
  if (!unlocked) attachGesture();
  const id = EL[el] ? el : 'physical';
  const m = EL_META[k], o = opts || {};
  return spawn('e:' + id + ':' + k, ELF[k], { vol: Math.max(0, o.vol ?? 1) * m.g, pitch: o.pitch ?? 1, rev: m.rev, prio: m.prio, jitter: 0.04, thr: m.thr }, { E: EL[id] });
}

// ---------------------------------------------------------------- v2 stingers (added to S → audio.play(name))
Object.assign(S, {
  parry(v) {
    for (let k = 0; k < 4; k++) tone(v, { f: [1320, 2980, 4400, 5900][k], d: 0.55 - k * 0.1, g: 0.11 / (1 + k * 0.4) });
    noise(v, { d: 0.035, g: 0.55, filter: { type: 'highpass', f: 3000 } });
    tone(v, { f: 220, f2: 90, d: 0.09, g: 0.4 });
    for (let k = 0; k < 3; k++) tone(v, { type: 'triangle', t: 0.06 + k * 0.05, f: mtof(91 + k * 5), d: 0.25, g: 0.05 });
    return 0.7;
  },
  reaction(v, o) {
    if (o && EL[o.element]) return ELF.reaction(v, { E: EL[o.element] });
    tone(v, { f: 95, f2: 30, d: 0.6, g: 0.8 });
    noise(v, { a: 0.004, d: 0.5, g: 0.6, dist: 3, filter: { f: 3500, f2: 300, t: 0.5 } });
    noise(v, { a: 0.1, d: 0.3, g: 0.22, filter: { type: 'bandpass', f: 500, f2: 6000, t: 0.3, q: 1.4 } });
    chord({ ...v, T: v.T + 0.03 }, [mtof(69), mtof(72), mtof(76), mtof(79)], { type: 'triangle', a: 0.005, d: 0.7, g: 0.05 });
    return 1.0;
  },
  boss_intro2(v) {
    tone(v, { f: 62, f2: 22, d: 2.2, g: 1.0 });
    noise(v, { d: 1.2, g: 0.75, dist: 6, filter: { f: 2200, f2: 70, t: 1.1 } });
    chord(v, [mtof(29), mtof(30), mtof(36), mtof(41)], { type: 'sawtooth', a: 0.25, hold: 0.5, d: 1.6, g: 0.11, filter: { f: 220, f2: 1800, t: 0.8, q: 3 }, dist: 2 });
    M.timpani(v.out, v.T, 49, 0.9);
    M.timpani(v.out, v.T + 0.48, 41, 1.0);
    tone({ ...v, T: v.T + 0.48 }, { f: 85, f2: 25, d: 1.5, g: 0.9 });
    noise(v, { t: 0.5, a: 0.6, d: 0.9, g: 0.25, filter: { type: 'bandpass', f: 3000, f2: 300, q: 4 } });   // metallic scrape
    for (let k = 0; k < 3; k++) tone(v, { t: 0.5 + k * 0.02, f: [415, 1160, 1890][k], d: 1.6, g: 0.05 });
    return 3.0;
  },
  team_ult(v) {
    noise(v, { a: 0.5, d: 0.05, g: 0.45, filter: { type: 'bandpass', f: 250, f2: 5000, t: 0.55, q: 1.3 } });
    const prog = [[50, 57, 62, 66], [53, 60, 65, 69], [55, 62, 67, 71]];
    prog.forEach((c, i) => {
      const h = { ...v, T: v.T + 0.55 + i * 0.28 };
      chord(h, c.map(mtof), { type: 'sawtooth', a: 0.015, d: i === 2 ? 1.6 : 0.3, g: 0.055, filter: { f: 900, f2: 3800, t: 0.08, q: 1 } });
      tone(h, { f: i === 2 ? 95 : 120, f2: 32, d: i === 2 ? 1.1 : 0.3, g: i === 2 ? 1.0 : 0.6 });
      noise(h, { d: i === 2 ? 0.9 : 0.12, g: i === 2 ? 0.6 : 0.3, dist: i === 2 ? 4 : 0, filter: { f: 4000, f2: 300, t: 0.6 } });
    });
    noise({ ...v, T: v.T + 1.11 }, { a: 0.02, d: 1.2, g: 0.22, filter: { type: 'highpass', f: 5000 } });
    for (let k = 0; k < 4; k++) tone({ ...v, T: v.T + 1.2 }, { type: 'triangle', t: k * 0.07, f: mtof(79 + [0, 4, 7, 12][k]), d: 0.6, g: 0.05 });
    return 2.6;
  },
  mission_start(v) {
    for (let k = 0; k < 10; k++) noise(v, { t: 0.5 * (1 - Math.pow(0.82, k)) * 1.8, d: 0.06, g: 0.12 + k * 0.03, filter: { type: 'highpass', f: 1400 }, filter2: { f: 7000 } });
    const h = { ...v, T: v.T + 0.85 };
    chord(h, [mtof(55), mtof(62), mtof(67)], { type: 'sawtooth', a: 0.01, d: 0.6, g: 0.07, filter: { f: 3000, f2: 800, t: 0.5 } });
    tone(h, { f: 120, f2: 40, d: 0.35, g: 0.8 });
    noise(h, { d: 0.5, g: 0.2, filter: { type: 'highpass', f: 6000 } });
    return 1.6;
  },
  mission_complete(v) {
    const brass = (t, ms, d, g = 0.06) => chord({ ...v, T: v.T + t }, ms.map(mtof), { type: 'sawtooth', a: 0.02, d, g, filter: { f: 1100, f2: 3400, t: 0.06 } });
    brass(0, [60, 64, 67], 0.18); brass(0.2, [65, 69, 72], 0.18); brass(0.4, [67, 71, 74], 0.18); brass(0.62, [72, 76, 79, 84], 1.3, 0.07);
    tone({ ...v, T: v.T + 0.62 }, { f: 70, f2: 40, d: 0.5, g: 0.6 });
    noise({ ...v, T: v.T + 0.62 }, { d: 0.9, g: 0.22, filter: { type: 'highpass', f: 5500 } });
    for (let k = 0; k < 5; k++) tone(v, { type: 'triangle', t: 0.8 + k * 0.08, f: mtof(84 + [0, 4, 7, 12, 16][k]), d: 0.6, g: 0.045 });
    return 2.2;
  },
  achievement(v) {
    for (let k = 0; k < 6; k++) tone(v, { type: k % 2 ? 'triangle' : 'sine', t: k * 0.05, f: mtof(79 + [0, 4, 7, 11, 14, 19][k]), d: 0.5, g: 0.08 });
    const h = { ...v, T: v.T + 0.32 };
    [1, 3.0, 4.07].forEach((m, i) => tone(h, { f: mtof(84) * m, d: 1.0 / (1 + i * 0.5), g: 0.08 / (1 + i) }));
    noise(h, { a: 0.05, d: 0.6, g: 0.1, filter: { type: 'highpass', f: 7000 } });
    return 1.4;
  },
  summon_rare(v) {
    noise(v, { a: 1.2, d: 0.05, g: 0.5, filter: { type: 'bandpass', f: 200, f2: 7000, t: 1.25, q: 1.6 } });
    tone(v, { type: 'sawtooth', f: 55, f2: 440, a: 1.2, d: 0.05, g: 0.14, filter: { f: 200, f2: 5000, t: 1.25 } });
    tone(v, { type: 'sine', f: 220, f2: 1760, a: 1.2, d: 0.05, g: 0.08, vib: { rate: 9, depth: 0.03 } });
    const h = { ...v, T: v.T + 1.25 };
    tone(h, { f: 90, f2: 30, d: 1.0, g: 0.9 });
    noise(h, { d: 0.8, g: 0.5, dist: 3, filter: { f: 5000, f2: 400, t: 0.7 } });
    chord(h, [mtof(57), mtof(64), mtof(68), mtof(71), mtof(76)], { type: 'sawtooth', a: 0.02, d: 1.6, g: 0.045, filter: { f: 4200, f2: 1200, t: 1.2 } });
    for (let k = 0; k < 7; k++) [1, 2.76].forEach((m, i) => tone(h, { t: 0.1 + k * 0.07, f: mtof(88 - [0, 3, 5, 7, 10, 12, 15][k]) * m, d: 0.8, g: 0.045 / (1 + i) }));
    noise(h, { a: 0.1, d: 1.2, g: 0.14, filter: { type: 'highpass', f: 7500 } });
    return 3.0;
  },
});
Object.assign(REV, { parry: 0.3, reaction: 0.3, boss_intro2: 0.45, team_ult: 0.4, mission_start: 0.25, mission_complete: 0.35, achievement: 0.35, summon_rare: 0.45 });
Object.assign(TRIM, { boss_intro2: 0.9, team_ult: 0.85, summon_rare: 0.85 });

// ---------------------------------------------------------------- music
// Drum + instrument primitives scheduled at absolute time t into dest.
const M = {
  kick(dest, t, g = 0.9) {
    const v = { T: t, p: 1, out: dest };
    tone(v, { f: 150, f2: 42, ft: 0.12, d: 0.28, g });
    noise(v, { d: 0.015, g: g * 0.25, filter: { type: 'highpass', f: 2500 } });
  },
  snare(dest, t, g = 0.5, rev = null) {
    const v = { T: t, p: 1, out: dest };
    tone(v, { type: 'triangle', f: 230, f2: 160, d: 0.1, g: g * 0.6 });
    noise(v, { d: 0.17, g, filter: { type: 'highpass', f: 1200 }, filter2: { f: 8000 } });
    if (rev) noise(v, { d: 0.2, g: g * 0.6, filter: { type: 'highpass', f: 1500 }, dest: rev });
  },
  hat(dest, t, g = 0.05, open = false) {
    noise({ T: t, p: 1, out: dest }, { d: open ? 0.18 : 0.035, g, filter: { type: 'highpass', f: 7500 } });
  },
  tom(dest, t, f = 110, g = 0.6) {
    tone({ T: t, p: 1, out: dest }, { f, f2: f * 0.55, d: 0.3, g });
  },
  timpani(dest, t, f = 65, g = 0.7, rev = null) {
    const v = { T: t, p: 1, out: dest };
    tone(v, { f: f * 1.15, f2: f, ft: 0.05, d: 0.9, g });
    noise(v, { d: 0.25, g: g * 0.3, filter: { f: 500 } });
    if (rev) tone(v, { f: f, d: 0.6, g: g * 0.3, dest: rev });
  },
  bass(dest, t, f, d, g = 0.14, cut = 700, dist = 0) {
    const v = { T: t, p: 1, out: dest };
    tone(v, { type: 'sawtooth', f, d, g, dist, filter: { f: cut * 2.2, f2: cut * 0.6, t: d, q: 3 } });
    tone(v, { type: 'sine', f: f / 2, d, g: g * 0.7 });
  },
  pad(dest, t, freqs, d, g = 0.05, cut = 1400, rev = null) {
    for (const f of freqs) {
      for (const dt of [-9, 0, 9]) {
        const node = tone({ T: t, p: 1, out: dest }, { type: 'sawtooth', f, detune: dt, a: Math.min(0.8, d * 0.3), hold: d * 0.4, d: d * 0.5, g: g / 3, filter: { f: cut, q: 0.7 } });
        if (rev) node.connect(rev);
      }
    }
  },
  choir(dest, t, freqs, d, g = 0.06, rev = null) {
    // saw stack through two vocal formant bandpasses ("aah")
    const bus = ctx.createGain(); bus.gain.value = 1;
    const f1 = ctx.createBiquadFilter(); f1.type = 'bandpass'; f1.frequency.value = 760; f1.Q.value = 6;
    const f2 = ctx.createBiquadFilter(); f2.type = 'bandpass'; f2.frequency.value = 1180; f2.Q.value = 8;
    const mix = ctx.createGain(); mix.gain.value = 3.2;
    bus.connect(f1); bus.connect(f2); f1.connect(mix); f2.connect(mix); mix.connect(dest); if (rev) mix.connect(rev);
    for (const f of freqs) for (const dt of [-12, 0, 11]) {
      tone({ T: t, p: 1, out: bus }, { type: 'sawtooth', f, detune: dt, a: d * 0.35, hold: d * 0.35, d: d * 0.4, g: g / 3, vib: { rate: 5 + Math.random(), depth: 0.004 } });
    }
    setTimeout(() => { try { mix.disconnect(); } catch (e) { /* ignore */ } }, (t - ctx.currentTime + d + 1) * 1000);
  },
  pluck(dest, t, f, d = 0.25, g = 0.05, type = 'triangle', rev = null) {
    const node = tone({ T: t, p: 1, out: dest }, { type, f, d, g, filter: type === 'triangle' ? null : { f: 3200, f2: 900, t: d } });
    if (rev) node.connect(rev);
  },
  stab(dest, t, freqs, d = 0.18, g = 0.07, rev = null) {
    for (const f of freqs) for (const dt of [-8, 8]) {
      const node = tone({ T: t, p: 1, out: dest }, { type: 'sawtooth', f, detune: dt, a: 0.008, d, g: g / 2, filter: { f: 3800, f2: 700, t: d, q: 1.5 } });
      if (rev) node.connect(rev);
    }
  },
  lead(dest, t, f, d, g = 0.05, rev = null) {
    const v = { T: t, p: 1, out: dest };
    const a = tone(v, { type: 'sawtooth', f, a: 0.04, hold: d * 0.6, d: d * 0.4, g, filter: { f: 2400, q: 1 }, vib: { rate: 5.5, depth: 0.006 } });
    const b = tone(v, { type: 'square', f: f * 1.002, a: 0.04, hold: d * 0.6, d: d * 0.4, g: g * 0.5, filter: { f: 1800 } });
    if (rev) { a.connect(rev); b.connect(rev); }
  },
};

const triad = (rootMidi, q) => (q === 'm' ? [0, 3, 7] : [0, 4, 7]).map((i) => rootMidi + i);

// Track definitions: bpm, chord progression (root semitone from key, quality), bars per chord, step(tr, i, t, sd) schedules one 16th step.
const TRACKS = {
  menu: {
    bpm: 92, key: 57 /* A3 */, prog: [[0, 'm'], [-4, 'M'], [3, 'M'], [-2, 'M']], barsPer: 2,
    step(tr, i, t, sd) {
      const s = i % 16, bar = Math.floor(i / 16), ci = Math.floor(bar / this.barsPer) % this.prog.length;
      const [r, q] = this.prog[ci]; const root = this.key + r; const tri = triad(root, q);
      const out = tr.gain, rev = tr.rev;
      if (s === 0 && bar % this.barsPer === 0) {
        M.pad(out, t, tri.map(mtof), sd * 16 * this.barsPer + 0.4, 0.07, 1300, rev);
        M.bass(out, t, mtof(root - 24), sd * 14, 0.11, 300);
      }
      if (s === 8 && bar % this.barsPer === 1) M.bass(out, t, mtof(root - 24 + 7), sd * 7, 0.08, 300);
      // arpeggio: 8ths across two octaves
      if (s % 2 === 0) {
        const pat = [0, 1, 2, 3, 4, 3, 2, 1];
        const notes = [tri[0], tri[1], tri[2], tri[0] + 12, tri[1] + 12];
        M.pluck(out, t, mtof(notes[pat[(s / 2) % 8]] + 12), 0.35, 0.045, 'triangle', rev);
      }
      // heroic horn motif in the 2nd half of the 8-bar cycle (uplift)
      const cyc = bar % 8;
      if (cyc >= 4 && (s === 0 || s === 8 || (s === 12 && cyc === 7))) {
        const motif = [[7, 12], [4, 7], [9, 12], [7, 11]][cyc - 4];
        M.lead(out, t, mtof(root + (s === 0 ? motif[0] : motif[1])), sd * (s === 12 ? 4 : 7), 0.035, rev);
      }
      // light drums
      if (s === 0 || (s === 10 && bar % 2)) M.kick(out, t, 0.45);
      if (s === 8) M.snare(out, t, 0.14, rev);
      if (s % 4 === 2) M.hat(out, t, 0.035);
      if (s === 14 && bar % 4 === 3) M.hat(out, t, 0.05, true);
    },
  },
  battle: {
    bpm: 140, key: 50 /* D3 */, prog: [[0, 'm'], [-4, 'M'], [-2, 'M'], [-5, 'M']], barsPer: 1,
    step(tr, i, t, sd) {
      const s = i % 16, bar = Math.floor(i / 16), ci = bar % 4;
      const [r, q] = this.prog[ci]; const root = this.key + r; const tri = triad(root, q);
      const out = tr.gain, rev = tr.rev;
      // drums
      if (s % 4 === 0 || (s === 14 && bar % 2) || (s === 7 && ci === 3)) M.kick(out, t, 0.85);
      if (s === 4 || s === 12) M.snare(out, t, 0.42, rev);
      if (ci === 3 && s >= 13) M.snare(out, t, 0.18 + (s - 13) * 0.07);
      M.hat(out, t, s % 2 ? 0.05 : 0.028, s === 14);
      // bass ostinato (16ths)
      const bp = [0, 0, 12, 0, 0, 12, 0, 7, 0, 0, 12, 0, 0, 12, 10, 7];
      M.bass(out, t, mtof(root - 24 + bp[s]), sd * 0.9, s % 4 === 0 ? 0.13 : 0.1, 520 + (s % 4 === 0 ? 300 : 0), 1.5);
      // brass stabs (syncopated)
      if ((s === 0 || s === 3 || s === 6 || (s === 10 && bar % 2)) ) M.stab(out, t, tri.map((m) => mtof(m)), s === 0 ? 0.3 : 0.16, s === 0 ? 0.09 : 0.065, rev);
      // soft string pad
      if (s === 0) M.pad(out, t, tri.map((m) => mtof(m + 12)), sd * 16, 0.03, 2000, rev);
      // arp lead on second half of 8-bar cycle
      if (bar % 8 >= 4) {
        const notes = [tri[0] + 12, tri[1] + 12, tri[2] + 12, tri[0] + 24];
        M.pluck(out, t, mtof(notes[s % 4]), 0.12, 0.022, 'square', rev);
      }
    },
  },
  boss: {
    bpm: 160, key: 48 /* C3 */, prog: [[0, 'm'], [1, 'M'], [0, 'm'], [-5, 'M']], barsPer: 1,
    step(tr, i, t, sd) {
      const s = i % 16, bar = Math.floor(i / 16), ci = bar % 4;
      const [r, q] = this.prog[ci]; const root = this.key + r; const tri = triad(root, q);
      const out = tr.gain, rev = tr.rev;
      const fill = bar % 4 === 3;
      // heavy drums
      if ([0, 3, 6, 8, 11, 14].includes(s) || (fill && s < 8 && s % 2)) M.kick(out, t, 0.95);
      if (s === 4 || s === 12) M.snare(out, t, 0.55, rev);
      if (s % 2 === 0) M.hat(out, t, 0.04, s === 6);
      if (fill && s >= 12) M.tom(out, t, [150, 120, 100, 80][s - 12], 0.55);
      // timpani + low brass hit on bar start
      if (s === 0) {
        M.timpani(out, t, mtof(root - 24), 0.7, rev);
        M.stab(out, t, [mtof(root - 12), mtof(root - 5), mtof(root)], 0.5, 0.09, rev);
        M.choir(out, t, tri.map((m) => mtof(m)), sd * 16 + 0.2, 0.08, rev);
      }
      // distorted bass 8ths
      if (s % 2 === 0) M.bass(out, t, mtof(root - 24 + (s % 8 === 6 ? 12 : 0)), sd * 1.8, 0.13, 420, 4);
      // ominous bell every 2 bars
      if (s === 8 && bar % 2 === 1) {
        const bv = { T: t, p: 1, out };
        [1, 2.01, 2.76].forEach((m, k) => { const n = tone(bv, { f: mtof(root + 24) * m, d: 1.4, g: 0.04 / (1 + k) }); n.connect(rev); });
      }
      // tense chromatic lead in 2nd half of the cycle
      if (bar % 8 >= 4 && (s === 0 || s === 6 || s === 12)) {
        const line = [[12, 13, 15], [13, 12, 10], [12, 15, 17], [19, 18, 17]][bar % 4];
        M.lead(out, t, mtof(root + line[[0, 6, 12].indexOf(s)]), sd * 5, 0.04, rev);
      }
    },
  },
};

// ---------------------------------------------------------------- v2 music (intro → loop, dynamic intensity)
Object.assign(M, {
  bell(dest, t, f, d = 1.2, g = 0.04, rev = null) {
    for (let k = 0; k < 3; k++) { const n = tone({ T: t, p: 1, out: dest }, { f: f * [1, 2.76, 5.4][k], d: d / (1 + k * 0.5), g: g / (1 + k) }); if (rev) n.connect(rev); }
  },
  tick(dest, t, g = 0.05, hi = true) {
    noise({ T: t, p: 1, out: dest }, { d: 0.012, g, filter: { type: 'bandpass', f: hi ? 4200 : 2600, q: 4 } });
    tone({ T: t, p: 1, out: dest }, { f: hi ? 2100 : 1400, d: 0.02, g: g * 0.5 });
  },
  clap(dest, t, g = 0.3, rev = null) {
    for (let k = 0; k < 3; k++) noise({ T: t + k * 0.011, p: 1, out: dest }, { d: 0.018, g: g * 0.7, filter: { type: 'bandpass', f: 1500, q: 1.2 } });
    const n = noise({ T: t + 0.024, p: 1, out: dest }, { d: 0.13, g, filter: { type: 'bandpass', f: 1250, q: 0.9 } });
    if (rev) n.connect(rev);
  },
  riser(dest, t, d, g = 0.12, rev = null) {
    const n = noise({ T: t, p: 1, out: dest }, { a: d * 0.95, d: 0.05, g, filter: { type: 'bandpass', f: 300, f2: 5000, t: d, q: 1.5 } });
    if (rev) n.connect(rev);
  },
  warp(dest, t, f, d, g = 0.03, rev = null) {
    const n = tone({ T: t, p: 1, out: dest }, { type: 'sine', f, f2: f * 0.97, a: 0.05, d, g, vib: { rate: 3.3, depth: 0.018 } });
    const n2 = tone({ T: t, p: 1, out: dest }, { type: 'triangle', f: f * 1.006, a: 0.08, d, g: g * 0.6 });
    if (rev) { n.connect(rev); n2.connect(rev); }
  },
  crash(dest, t, g = 0.12, rev = null) {
    const n = noise({ T: t, p: 1, out: dest }, { d: 1.3, g, filter: { type: 'highpass', f: 4500 } });
    if (rev) n.connect(rev);
  },
});

/** musical position of 16th step i in a v2 track: intro bars first, then the looping body */
function at(def, i) {
  const s = i % 16, bar = (i / 16) | 0, ib = def.intro || 0, intro = bar < ib, lb = intro ? bar : bar - ib, bp = def.barsPer || 1;
  const prog = intro && def.introProg ? def.introProg : def.prog;
  const ci = Math.floor(lb / bp) % prog.length;
  const r = prog[ci][0], q = prog[ci][1], root = def.key + r;
  return { s, bar, lb, intro, last: intro && bar === ib - 1, ci, root, tri: triad(root, q), first: s === 0 && lb % bp === 0, I: intC };
}

Object.assign(TRACKS, {
  // Keşif — calm, curious, lydian colour; drums and a flute-ish lead fade in with intensity.
  explore: {
    bpm: 100, key: 55, intro: 2, barsPer: 2, prog: [[0, 'M'], [2, 'M'], [-3, 'm'], [5, 'M']], introProg: [[0, 'M'], [5, 'M']],
    step(tr, i, t, sd) {
      const P = at(this, i), { s, root, tri, I } = P, out = tr.gain, rev = tr.rev;
      if (P.first) {
        M.pad(out, t, [tri[0], tri[2], tri[1] + 12].map(mtof), sd * 16 * this.barsPer + 0.3, 0.05 + 0.02 * I, 900 + 900 * I, rev);
        M.bass(out, t, mtof(root - 24), sd * 12, 0.08, 260);
      }
      if (P.intro) {
        if (s === 0 || s === 8) M.bell(out, t, mtof(tri[(P.bar * 2 + (s ? 1 : 0)) % 3] + 24), 1.4, 0.025, rev);
        if (P.last && s >= 12) M.pluck(out, t, mtof(tri[Math.min(2, s - 12)] + 12 + (s === 15 ? 12 : 0)), 0.3, 0.035, 'triangle', rev);
        return;
      }
      const fast = I > 0.7;
      if (fast || s % 2 === 0) {
        const pat = [0, 2, 1, 3, 2, 4, 3, 1], notes = [tri[0], tri[1], tri[2], tri[0] + 12, tri[1] + 12];
        M.pluck(out, t, mtof(notes[pat[fast ? s % 8 : (s / 2) % 8]] + 12), fast ? 0.18 : 0.3, 0.03, 'triangle', rev);
      }
      if (s === 8 && P.lb % 2 === 1) M.bass(out, t, mtof(root - 24 + 7), sd * 6, 0.07, 260);
      if (I > 0.3) { if (s === 0 || (s === 10 && P.lb % 2)) M.kick(out, t, 0.25 + 0.35 * I); if (s % 4 === 2) M.hat(out, t, 0.02 + 0.02 * I); }
      if (I > 0.55) { if (s === 4 || s === 12) M.snare(out, t, 0.08 + 0.12 * I, rev); if (s % 2 === 1) M.hat(out, t, 0.012); }
      if (I > 0.8 && s === 14 && P.lb % 4 === 3) M.tom(out, t, 130, 0.3);
      const cyc = P.lb % 8;
      if (cyc >= 4 && (s === 0 || s === 6 || s === 12)) {
        const mel = [[7, 9, 12], [11, 9, 7], [12, 14, 16], [14, 12, 11]][cyc - 4];
        M.lead(out, t, mtof(root + mel[s / 6] + 12), sd * 5, 0.018 + 0.017 * I, rev);
      }
    },
  },
  // Sinematik — slow strings, timpani, choir and horn as intensity rises.
  cinematic: {
    bpm: 72, key: 50, intro: 2, barsPer: 2, prog: [[0, 'm'], [-4, 'M'], [-2, 'M'], [-5, 'M']], introProg: [[0, 'm']],
    step(tr, i, t, sd) {
      const P = at(this, i), { s, root, tri, I } = P, out = tr.gain, rev = tr.rev;
      if (P.first) {
        M.pad(out, t, [tri[0] - 12, tri[0], tri[1], tri[2]].map(mtof), sd * 16 * this.barsPer + 0.5, 0.06 + 0.03 * I, 700 + 1400 * I, rev);
        if (!P.intro && I > 0.45) M.choir(out, t, tri.map((m) => mtof(m + 12)), sd * 16 * this.barsPer, 0.04 + 0.04 * I, rev);
        M.bass(out, t, mtof(root - 24), sd * 28, 0.06 + 0.04 * I, 200);
      }
      if (P.intro) {
        if (P.bar === 0 && s === 0) M.bell(out, t, mtof(root + 24), 2.4, 0.03, rev);
        if (P.last && s >= 8 && s % 2 === 0) M.timpani(out, t, mtof(root - 24), 0.2 + (s - 8) * 0.06, rev);
        return;
      }
      if (s === 0) M.timpani(out, t, mtof(root - 24), 0.35 + 0.4 * I, rev);
      if (I > 0.3 && s % 2 === 0) M.pluck(out, t, mtof(tri[(s / 2) % 3] + (s % 8 === 6 ? 12 : 0)), 0.22, 0.02 + 0.02 * I, 'sawtooth', rev);
      if (I > 0.65 && (s === 0 || s === 8)) { const mel = [[7, 5], [3, 2], [5, 7], [10, 7]][P.ci]; M.lead(out, t, mtof(root + 12 + mel[s ? 1 : 0]), sd * 7, 0.025 + 0.02 * I, rev); }
      if (I > 0.55 && s === 12) M.tom(out, t, 90, 0.25 + 0.2 * I);
      if (I > 0.8 && s === 0 && P.lb % 2 === 0) { M.stab(out, t, tri.map(mtof), 0.6, 0.06, rev); M.kick(out, t, 0.7); M.crash(out, t, 0.06, rev); }
    },
  },
  // Destan I "Kırılma Çağı" — heroic gallop, brass stabs, horn theme.
  saga1: {
    bpm: 128, key: 50, intro: 2, barsPer: 1, prog: [[0, 'm'], [3, 'M'], [-2, 'M'], [-4, 'M']], introProg: [[0, 'm'], [-2, 'M']],
    step(tr, i, t, sd) {
      const P = at(this, i), { s, root, tri, I } = P, out = tr.gain, rev = tr.rev;
      if (P.intro) {
        if (s === 0) { M.pad(out, t, tri.map((m) => mtof(m + 12)), sd * 16, 0.05, 1200, rev); M.timpani(out, t, mtof(root - 24), 0.5, rev); }
        if (s % 4 === 0) M.stab(out, t, [mtof(root), mtof(root + 7)], 0.12, 0.04 + 0.01 * (s / 4), rev);
        if (P.last && s >= 12) M.snare(out, t, 0.12 + (s - 12) * 0.08);
        return;
      }
      if (s % 8 === 0 || (s === 6 && I > 0.5) || (s === 14 && P.lb % 2)) M.kick(out, t, 0.6 + 0.3 * I);
      if (s === 4 || s === 12) M.snare(out, t, 0.25 + 0.2 * I, rev);
      if (I > 0.35) M.hat(out, t, s % 2 ? 0.02 + 0.02 * I : 0.035, s === 14 && I > 0.7);
      const gal = [0, 0, 12, 0, 0, 12, 0, 0, 7, 0, 12, 0, 0, 12, 0, 10];
      if (s % (I > 0.5 ? 1 : 2) === 0) M.bass(out, t, mtof(root - 24 + gal[s]), sd * 0.9, 0.11, 480 + 300 * I, 1.2);
      if (s === 0 || s === 3 || (s === 6 && I > 0.4) || (s === 10 && P.lb % 2)) M.stab(out, t, tri.map(mtof), s === 0 ? 0.32 : 0.15, (s === 0 ? 0.08 : 0.055) * (0.7 + 0.4 * I), rev);
      if (s === 0) M.pad(out, t, tri.map((m) => mtof(m + 12)), sd * 16, 0.025 + 0.015 * I, 1800, rev);
      const cyc = P.lb % 8;
      if (cyc >= 4 && s % 4 === 0) {
        const th = [[7, 7, 9, 12], [10, 9, 7, 5], [7, 12, 14, 15], [14, 12, 10, 12]][cyc - 4];
        M.lead(out, t, mtof(root + 12 + th[s / 4]), sd * (s === 12 ? 4 : 3.5), 0.03 + 0.02 * I, rev);
      }
      if (I > 0.75 && cyc === 7 && s >= 12) M.tom(out, t, [160, 130, 110, 90][s - 12], 0.45);
    },
  },
  // Destan II "Zaman Savaşları" — clock ticks, 16th arpeggios, pulse bass.
  saga2: {
    bpm: 120, key: 52, intro: 2, barsPer: 1, prog: [[0, 'm'], [-4, 'M'], [-2, 'M'], [-5, 'm']], introProg: [[0, 'm'], [0, 'm']],
    step(tr, i, t, sd) {
      const P = at(this, i), { s, root, tri, I } = P, out = tr.gain, rev = tr.rev;
      if (s % 4 === 0) M.tick(out, t, 0.045, (s / 4) % 2 === 0);
      if (P.first) M.pad(out, t, [tri[0], tri[2], tri[1] + 12].map(mtof), sd * 16 + 0.2, 0.035 + 0.02 * I, 1000 + 800 * I, rev);
      if (P.intro) {
        if (P.bar === 0 && s === 0) M.bell(out, t, mtof(root + 24), 2, 0.03, rev);
        if (P.bar === 1 && s % 2 === 0) M.pluck(out, t, mtof([tri[0], tri[2], tri[1] + 12, tri[2]][(s / 2) % 4] + 12), 0.15, 0.015 + s * 0.0015, 'square', rev);
        return;
      }
      const arp = [tri[0], tri[2], tri[1] + 12, tri[2], tri[0] + 12, tri[2], tri[1] + 12, tri[2] + 12];
      if (I > 0.4 || s % 2 === 0) M.pluck(out, t, mtof(arp[s % 8] + 12), 0.12, 0.02 + 0.008 * I, 'square', rev);
      if (s % 2 === 0) M.bass(out, t, mtof(root - 24 + (s % 8 === 6 ? 7 : 0)), sd * 1.6, 0.1, 380 + 200 * I);
      if (s % 4 === 0 && (I > 0.3 || s === 0)) M.kick(out, t, 0.5 + 0.35 * I);
      if (I > 0.5 && (s === 4 || s === 12)) M.snare(out, t, 0.2 + 0.15 * I, rev);
      if (s % 4 === 2) M.hat(out, t, 0.025 + 0.02 * I);
      if (I > 0.8 && s % 2 === 1) M.tick(out, t, 0.015, false);
      if (P.lb % 2 === 1 && (s === 0 || s === 6 || s === 12)) M.bell(out, t, mtof(root + 24 + [7, 3, 10, 12][P.ci] - (s === 6 ? 2 : 0)), 0.9, 0.018 + 0.01 * I, rev);
    },
  },
  // Destan III "Boyut Yarığı" — phrygian, detuned bells, warped lead, half-time drums.
  saga3: {
    bpm: 108, key: 49, intro: 2, barsPer: 2, prog: [[0, 'm'], [1, 'M'], [0, 'm'], [-2, 'm']],
    step(tr, i, t, sd) {
      const P = at(this, i), { s, root, tri, I } = P, out = tr.gain, rev = tr.rev;
      if (P.first) {
        M.pad(out, t, tri.map((m) => mtof(m)), sd * 32 + 0.3, 0.04 + 0.02 * I, 650 + 600 * I, rev);
        M.bass(out, t, mtof(root - 24), sd * 30, 0.08, 180, 2);
      }
      if (P.intro) {
        if (s === 0) { M.bell(out, t, mtof(root + 24), 1.8, 0.025, rev); M.bell(out, t + 0.02, mtof(root + 24) * 1.03, 1.8, 0.018, rev); }
        if ((i * 7) % 11 === 0) M.tick(out, t, 0.03, (i & 1) === 0);
        return;
      }
      if (s === 0 || (s === 7 && I > 0.5)) M.kick(out, t, 0.55 + 0.35 * I);
      if (s === 8) M.snare(out, t, 0.3 + 0.2 * I, rev);
      if (I > 0.4 && (i * 5) % 7 < 3) M.hat(out, t, 0.02 + 0.015 * I);
      if (I > 0.35 && s % 4 === 0) { const mel = [1, 0, 3, 1, 7, 8, 7, 5]; M.warp(out, t, mtof(root + 12 + mel[(P.lb % 2) * 4 + s / 4]), sd * 3.5, 0.02 + 0.015 * I, rev); }
      if (I > 0.7 && s === 0) M.stab(out, t, [mtof(root), mtof(root + 1), mtof(root + 7)], 0.4, 0.05, rev);
      if (s === 12 && P.lb % 2 === 1) M.bell(out, t, mtof(root + 13), 1.5, 0.02, rev);
    },
  },
  // Destan IV "Kozmik Savaş" — 4-bar build, then choir + war drums finale.
  saga4: {
    bpm: 150, key: 48, intro: 4, barsPer: 1, prog: [[0, 'm'], [-4, 'M'], [3, 'M'], [-2, 'M']], introProg: [[0, 'm'], [0, 'm'], [-4, 'M'], [-2, 'M']],
    step(tr, i, t, sd) {
      const P = at(this, i), { s, root, tri, I } = P, out = tr.gain, rev = tr.rev;
      if (P.intro) {
        if (s === 0) M.choir(out, t, tri.map((m) => mtof(m)), sd * 16, 0.05 + 0.01 * P.bar, rev);
        if (s === 0 || s === 8) M.timpani(out, t, mtof(root - 24), 0.4 + 0.1 * P.bar, rev);
        if (P.last && s === 0) M.riser(out, t, sd * 16, 0.14, rev);
        if (P.last && s >= 4) M.snare(out, t, 0.06 + (s - 4) * 0.025);
        return;
      }
      if (s === 0 || s === 8 || (I > 0.6 && (s === 3 || s === 11))) M.kick(out, t, 0.75 + 0.2 * I);
      if (s === 4 || s === 12) M.snare(out, t, 0.35 + 0.15 * I, rev);
      if (s % 2 === 0) M.hat(out, t, 0.03 + 0.02 * I);
      if (s === 0 && P.lb % 8 === 0) M.crash(out, t, 0.1, rev);
      if (s === 0 && P.lb % 2 === 0) M.choir(out, t, tri.map((m) => mtof(m + 12)), sd * 32, 0.05 + 0.03 * I, rev);
      if (s === 0) M.timpani(out, t, mtof(root - 24), 0.6, rev);
      if (s % 2 === 0) M.bass(out, t, mtof(root - 24 + (s === 14 ? 12 : 0)), sd * 1.8, 0.12, 420, 3);
      if (s === 0 || s === 6 || (s === 10 && I > 0.5)) M.stab(out, t, tri.map(mtof), s === 0 ? 0.35 : 0.16, 0.07, rev);
      if (P.lb % 8 >= 4 && I > 0.4) M.pluck(out, t, mtof([tri[0], tri[1], tri[2], tri[0] + 12][s % 4] + 12), 0.1, 0.02, 'square', rev);
      if (P.lb % 8 >= 4 && (s === 0 || s === 8)) M.lead(out, t, mtof(root + 12 + [[7, 10], [8, 7], [10, 12], [14, 12]][P.lb % 4][s ? 1 : 0]), sd * 7, 0.035, rev);
    },
  },
  // Etkinlik — festive, swung, claps and bouncy octave bass.
  event: {
    bpm: 132, key: 60, intro: 1, barsPer: 1, swing: 0.06, prog: [[0, 'M'], [-3, 'm'], [5, 'M'], [7, 'M']],
    step(tr, i, t, sd) {
      const P = at(this, i), { s, root, tri, I } = P, out = tr.gain, rev = tr.rev;
      if (P.intro) { M.pluck(out, t, mtof([tri[0], tri[1], tri[2], tri[0] + 12][s % 4] + 12 * (1 + (s >> 3))), 0.18, 0.03, 'triangle', rev); return; }
      if (s === 0 || s === 8 || (I > 0.6 && (s === 6 || s === 14))) M.kick(out, t, 0.6 + 0.25 * I);
      if (s === 4 || s === 12) M.clap(out, t, 0.18 + 0.12 * I, rev);
      if (s % 4 === 2) M.hat(out, t, 0.035, I > 0.7);
      if (I > 0.45 && s % 2 === 1) M.hat(out, t, 0.015);
      if (s % 2 === 0) M.bass(out, t, mtof(root - 24 + ((s / 2) % 2 ? 12 : 0)), sd * 1.5, 0.1, 600);
      if (s % 4 === 2) M.stab(out, t, tri.map((m) => mtof(m + 12)), 0.1, 0.04, rev);
      if (I > 0.3 && (s === 0 || s === 3 || s === 6 || s === 10)) {
        const pen = [0, 2, 4, 7, 9, 12, 14];
        M.bell(out, t, mtof(root + 24 + pen[(P.lb * 3 + s) % pen.length]), 0.5, 0.02 + 0.01 * I, rev);
      }
    },
  },
  // Çağrı Kapısı — mystical shimmer; arpeggio speed, heartbeat and riser follow intensity (raise it before a reveal).
  summon: {
    bpm: 84, key: 57, intro: 1, barsPer: 2, prog: [[0, 'm'], [-4, 'M'], [-7, 'M'], [-2, 'M']],
    step(tr, i, t, sd) {
      const P = at(this, i), { s, root, tri, I } = P, out = tr.gain, rev = tr.rev;
      if (P.first) {
        M.pad(out, t, tri.map(mtof), sd * 32 + 0.3, 0.045 + 0.02 * I, 900 + 900 * I, rev);
        M.bass(out, t, mtof(root - 24), sd * 30, 0.06, 200);
        if (I > 0.4) M.choir(out, t, tri.map((m) => mtof(m + 12)), sd * 32, 0.03 + 0.03 * I, rev);
      }
      if (P.intro) { if (s % 4 === 0) M.bell(out, t, mtof([tri[2], tri[1], tri[0], tri[2] - 12][s / 4] + 24), 1.6, 0.03, rev); return; }
      const every = I < 0.4 ? 4 : I < 0.7 ? 2 : 1;
      if (s % every === 0) M.bell(out, t, mtof([tri[0], tri[1], tri[2], tri[1] + 12, tri[2] + 12, tri[1] + 12][(i / every | 0) % 6] + 24), 0.8, 0.016 + 0.008 * I, rev);
      if (I > 0.2 && (s === 0 || s === 3)) M.kick(out, t, (0.3 + 0.4 * I) * (s ? 0.7 : 1));
      if (I > 0.75 && s === 0 && P.lb % 2 === 1) M.riser(out, t, sd * 16, 0.08 + 0.08 * I, rev);
      if (I > 0.85) { if (s === 8) M.snare(out, t, 0.2, rev); if (s % 2 === 0) M.hat(out, t, 0.02); }
    },
  },
  // Boss II — 172 bpm, distorted 16th bass, choir, chromatic lead, half-time breakdowns every 8 bars.
  boss2: {
    bpm: 172, key: 46, intro: 2, barsPer: 1, prog: [[0, 'm'], [1, 'M'], [-2, 'm'], [-5, 'M']], introProg: [[0, 'm'], [1, 'M']],
    step(tr, i, t, sd) {
      const P = at(this, i), { s, root, tri, I } = P, out = tr.gain, rev = tr.rev;
      if (P.intro) {
        if (s === 0) { M.stab(out, t, [mtof(root - 12), mtof(root - 11), mtof(root - 5)], 0.9, 0.09, rev); M.timpani(out, t, mtof(root - 24), 0.8, rev); }
        if (P.bar === 0 && s === 0) M.choir(out, t, tri.map(mtof), sd * 32, 0.06, rev);
        if (P.last && s === 0) M.riser(out, t, sd * 16, 0.14, rev);
        if (P.last && s >= 8) M.tom(out, t, 170 - (s - 8) * 12, 0.5);
        return;
      }
      const half = P.lb % 8 >= 6;
      if (half) {
        if (s === 0) M.kick(out, t, 0.95);
        if (s === 8) M.snare(out, t, 0.55, rev);
        if (s % 4 === 0) M.hat(out, t, 0.04);
      } else {
        if ((I > 0.5 ? [0, 2, 5, 8, 10, 13] : [0, 5, 8, 13]).includes(s)) M.kick(out, t, 0.9);
        if (s === 4 || s === 12) M.snare(out, t, 0.45 + 0.1 * I, rev);
        M.hat(out, t, s % 2 ? 0.02 + 0.02 * I : 0.04, s === 14);
      }
      if (s % ((half || I < 0.4) ? 2 : 1) === 0) M.bass(out, t, mtof(root - 24 + (s % 8 === 7 ? 12 : 0)), sd * 0.95, 0.12, 380, 5);
      if (s === 0) M.stab(out, t, [mtof(root - 12), mtof(root - 5), mtof(root)], 0.4, 0.09, rev);
      if (s === 0 && P.lb % 2 === 0) M.choir(out, t, tri.map(mtof), sd * 32, 0.06 + 0.03 * I, rev);
      if (!half && I > 0.45 && P.lb % 8 >= 2 && s % 4 === 0) M.lead(out, t, mtof(root + 12 + [12, 13, 12, 10, 12, 15, 13, 12][(P.lb % 2) * 4 + s / 4]), sd * 3.5, 0.035, rev);
      if (s === 8 && P.lb % 4 === 3) M.bell(out, t, mtof(root + 24), 1.4, 0.035, rev);
      if (s === 0 && P.lb % 8 === 0) M.crash(out, t, 0.1, rev);
    },
  },
});


const tracks = [];   // active { name, def, gain, rev, step, next, stopAt }
let timer = null;
let wantTrack = null;

function startTrack(name) {
  const def = TRACKS[name]; if (!def) return;
  const now = ctx.currentTime;
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.exponentialRampToValueAtTime(1, now + XFADE);
  gain.connect(musicBus);
  // Reverb send: instruments connect into `rev`; `rf` fades the send together with the track.
  const rev = ctx.createGain(); rev.gain.value = 1;
  const rf = ctx.createGain(); rf.gain.setValueAtTime(0.0001, now); rf.gain.exponentialRampToValueAtTime(0.35, now + XFADE);
  rev.connect(rf); rf.connect(revIn);
  tracks.push({ name, def, gain, rev, rf, step: 0, next: now + 0.06, stopAt: 0 });
  if (!timer) { timer = setInterval(tick, TICK_MS); if (timer && typeof timer === 'object' && timer.unref) timer.unref(); }
}

function fadeOutAll() {
  const now = ctx.currentTime;
  for (const tr of tracks) {
    if (tr.stopAt) continue;
    tr.stopAt = now + XFADE;
    for (const g of [tr.gain.gain, tr.rf.gain]) {
      g.cancelScheduledValues(now);
      g.setValueAtTime(Math.max(0.0001, g.value), now);
      g.exponentialRampToValueAtTime(0.0001, now + XFADE);
    }
  }
}

function tick() {
  if (!ctx) return;
  const now = ctx.currentTime;
  const dtI = Math.min(1, Math.max(0, now - lastTickAt)); lastTickAt = now;
  intC += (intT - intC) * (1 - Math.exp(-dtI / 0.4));   // ~0.4 s time constant, frame-rate independent
  for (let k = tracks.length - 1; k >= 0; k--) {
    const tr = tracks[k];
    if (tr.stopAt && now > tr.stopAt + 0.1) {
      const g = tr.gain, r = tr.rev, rf = tr.rf;
      setTimeout(() => { try { g.disconnect(); r.disconnect(); rf.disconnect(); } catch (e) { /* ignore */ } }, 3000);
      tracks.splice(k, 1); continue;
    }
    if (tr.next < now - 0.25) tr.next = now + 0.02; // fell behind (tab throttled) — skip ahead
    const sd = 60 / tr.def.bpm / 4;
    while (tr.next < now + LOOKAHEAD && (!tr.stopAt || tr.next < tr.stopAt)) {
      // light swing on the menu track
      const sw = tr.step % 2 ? sd * (tr.def.swing ?? (tr.name === 'menu' ? 0.08 : 0)) : 0;
      try { tr.def.step(tr, tr.step, tr.next + sw, sd); } catch (e) { console.warn('[audio] music step', e); }
      tr.step++; tr.next += sd;
    }
  }
  if (!tracks.length && timer) { clearInterval(timer); timer = null; }
}

function music(track, opts) {
  if (opts && opts.intensity !== undefined) intensity(opts.intensity, { snap: true });
  wantTrack = track && TRACKS[track] ? track : null;
  if (!ensure()) return;
  if (!unlocked) attachGesture();
  const cur = tracks.find((t) => !t.stopAt);
  if (cur && cur.name === wantTrack) return;
  fadeOutAll();
  if (wantTrack) startTrack(wantTrack);
}

// ---------------------------------------------------------------- public API
function init() {
  if (!ensure()) return;
  attachGesture();
  resume(); // succeeds when called from inside a user gesture
}

/** dynamic music intensity 0..1 (default 0.5): layers drums/leads/choirs in and out; no arg → current value */
function intensity(v, opts) {
  if (v === undefined || v === null) return intC;
  intT = clamp01(v);
  if (opts && opts.snap) intC = intT;
  return intT;
}

function stats() {
  const now = ctx ? ctx.currentTime : 0;
  const nodes = ctx ? liveNodes(now) : 0;
  return { voices: voices.length, nodes, nodeCap: NODE_CAP, voiceCap: VOICE_CAP,
    intensity: intC, track: wantTrack, tracks: tracks.length };
}

function setVolume(sfx, mus) {
  if (sfx !== undefined && sfx !== null) vol.sfx = clamp01(sfx);
  if (mus !== undefined && mus !== null) vol.music = clamp01(mus);
  applyVolume();
}

export const audio = {
  init, play, music, setVolume,
  /** v2: per-hero sound (attack|heavy|skill|ult|hurt|die|switch|jump|land|block|parry|intro|victory) from the hero's sfx profile */
  hero,
  /** v2: element sound, kind 'hit'|'status'|'reaction' */
  element,
  /** v2: music intensity 0..1 */
  intensity,
  /** v2: stingers are ordinary play() names; alias for readability */
  stinger: (name, o) => play(name, o),
  /** v2: pure sound profile of a hero (Node-safe) */
  heroProfile: (who, opts) => heroProfile(who, opts || {}),
  stats,
  /** test hook: run one music scheduler tick now */
  _tick: () => { if (ctx) tick(); },
  /** names of every playable sound (handy for tests/settings previews) */
  names: Object.keys(S),
  timbres: TIMBRE_KEYS.slice(),
  heroEvents: Object.keys(HEV),
  elements: Object.keys(EL),
  tracks: Object.keys(TRACKS),
  motifCount: MOTIFS.length,
  stingers: ['boss_intro2', 'reaction', 'parry', 'team_ult', 'mission_start', 'mission_complete', 'achievement', 'summon_rare'],
  get current() { return wantTrack; },
};
