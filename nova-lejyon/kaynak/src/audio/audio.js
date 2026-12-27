// NOVA LEJYON — fully synthesized audio (WebAudio only, no files).
//   audio.init()                 create/resume the AudioContext (auto-unlocks on first pointer/key gesture)
//   audio.play(name, {vol, pitch}) one-shot SFX (SfxName + UI/meta sounds), random pitch variation, voice limiting
//   audio.music(track)           'menu' | 'battle' | 'boss' | null — procedural loops, 1s crossfade
//   audio.setVolume(sfx, music)  0..1 each (undefined keeps current)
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
const voices = [];          // { end, out }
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
  sfxBus.connect(master); musicBus.connect(master);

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
  }
  if (filter) { const bq = mkFilter(filter, v.p, T, len); node.connect(bq); node = bq; }
  if (dist) { const ws = ctx.createWaveShaper(); ws.curve = distCurve(dist); ws.oversample = '2x'; node.connect(ws); node = ws; }
  const gn = ctx.createGain(); envelope(gn.gain, T, a, hold, d, g);
  node.connect(gn); gn.connect(dest || v.out);
  osc.start(T); osc.stop(T + len + 0.05);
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

function stealOldest() {
  let k = 0;
  for (let i = 1; i < voices.length; i++) if (voices[i].start < voices[k].start) k = i;
  const v = voices[k];
  try { v.out.gain.cancelScheduledValues(ctx.currentTime); v.out.gain.setTargetAtTime(0, ctx.currentTime, 0.015); } catch (e) { /* ignore */ }
  voices.splice(k, 1);
}

function play(name, opts = {}) {
  if (!ensure()) return;
  if (!unlocked) attachGesture();
  const fn = S[name];
  if (!fn) { if (typeof console !== 'undefined') console.warn('[audio] unknown sfx', name); return; }
  if (ctx.state !== 'running') {
    // Before the first gesture (or while the tab is hidden) don't queue sounds that would burst out later.
    if (!unlocked || hiddenSuspended) return;
    resume();
  }
  const now = ctx.currentTime;
  if (lastAt[name] !== undefined && now - lastAt[name] < THROTTLE) return;
  lastAt[name] = now;

  for (let i = voices.length - 1; i >= 0; i--) if (voices[i].end < now) voices.splice(i, 1);
  while (voices.length >= MAX_VOICES) stealOldest();

  const g = Math.max(0, opts.vol ?? 1) * (TRIM[name] ?? 1);
  if (g <= 0.0001) return;
  const out = ctx.createGain(); out.gain.value = g;
  out.connect(sfxBus);
  const send = ctx.createGain(); send.gain.value = REV[name] ?? 0.14;
  out.connect(send); send.connect(revIn);

  const p = Math.max(0.25, opts.pitch ?? 1) * (1 + (Math.random() * 2 - 1) * 0.05);
  let dur = 0.5;
  try { dur = fn({ T: now + 0.005, p, out }) || 0.5; } catch (e) { console.warn('[audio] sfx failed', name, e); }
  voices.push({ start: now, end: now + dur, out });
  setTimeout(() => { try { out.disconnect(); send.disconnect(); } catch (e) { /* ignore */ } }, (dur + 0.6) * 1000);
}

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
  if (!timer) timer = setInterval(tick, TICK_MS);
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
      const sw = tr.name === 'menu' && tr.step % 2 ? sd * 0.08 : 0;
      try { tr.def.step(tr, tr.step, tr.next + sw, sd); } catch (e) { console.warn('[audio] music step', e); }
      tr.step++; tr.next += sd;
    }
  }
  if (!tracks.length && timer) { clearInterval(timer); timer = null; }
}

function music(track) {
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

function setVolume(sfx, mus) {
  if (sfx !== undefined && sfx !== null) vol.sfx = clamp01(sfx);
  if (mus !== undefined && mus !== null) vol.music = clamp01(mus);
  applyVolume();
}

export const audio = {
  init, play, music, setVolume,
  /** names of every playable sound (handy for tests/settings previews) */
  names: Object.keys(S),
  get current() { return wantTrack; },
};
