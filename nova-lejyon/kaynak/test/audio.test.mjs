// node --test test/audio.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';

const SFX = ['hit', 'hit_heavy', 'slash', 'punch', 'kick', 'shoot', 'laser', 'explosion', 'thunder', 'fire', 'ice', 'rope', 'energy', 'dash',
  'jump', 'land', 'whoosh', 'heal', 'shield', 'charge', 'ult', 'roar', 'magic', 'void', 'water', 'sonic', 'crystal', 'metal'];
const UI = ['ui_click', 'ui_open', 'ui_buy', 'ui_error', 'levelup', 'unlock', 'reward', 'victory', 'defeat', 'coin', 'switch', 'boss_intro'];

test('no-op in Node without AudioContext', async () => {
  const { audio } = await import('../src/audio/audio.js?plain');
  assert.doesNotThrow(() => {
    audio.init();
    for (const n of [...SFX, ...UI]) audio.play(n, { vol: 0.5, pitch: 1.1 });
    audio.play('nope');
    audio.music('menu'); audio.music('battle'); audio.music('boss'); audio.music(null);
    audio.setVolume(0.3, 0.2); audio.setVolume();
  });
  for (const n of [...SFX, ...UI]) assert.ok(audio.names.includes(n), 'missing sfx ' + n);
});

// ---- strict fake WebAudio to exercise every recipe and the music scheduler
function fakeWindow() {
  let now = 0; const stats = { nodes: 0, started: 0 };
  const chk = (v, what) => { if (!Number.isFinite(v)) throw new Error(what + ' not finite: ' + v); };
  class Param {
    constructor(v = 0) { this.value = v; }
    setValueAtTime(v, t) { chk(v, 'setValue'); chk(t, 't'); this.value = v; return this; }
    linearRampToValueAtTime(v, t) { chk(v, 'linRamp'); chk(t, 't'); return this; }
    exponentialRampToValueAtTime(v, t) { chk(v, 'expRamp'); chk(t, 't'); if (v <= 0) throw new Error('expRamp <= 0'); return this; }
    setTargetAtTime(v, t, c) { chk(v, 'target'); chk(t, 't'); chk(c, 'tc'); return this; }
    cancelScheduledValues() { return this; }
  }
  class Node { constructor() { stats.nodes++; } connect(n) { if (!n) throw new Error('connect to nothing'); return n; } disconnect() {} }
  class Src extends Node { start(t = 0) { chk(t, 'start'); stats.started++; } stop(t = 0) { chk(t, 'stop'); } }
  class AC {
    constructor() { this.sampleRate = 8000; this.state = 'suspended'; this.destination = new Node(); }
    get currentTime() { return now; }
    resume() { this.state = 'running'; return Promise.resolve(); }
    suspend() { this.state = 'suspended'; return Promise.resolve(); }
    createGain() { const n = new Node(); n.gain = new Param(1); return n; }
    createOscillator() { const n = new Src(); n.frequency = new Param(440); n.detune = new Param(0); n.type = 'sine'; return n; }
    createBufferSource() { const n = new Src(); n.playbackRate = new Param(1); return n; }
    createBiquadFilter() { const n = new Node(); n.frequency = new Param(350); n.Q = new Param(1); n.type = 'lowpass'; return n; }
    createWaveShaper() { return new Node(); }
    createConvolver() { return new Node(); }
    createDynamicsCompressor() { const n = new Node(); for (const k of ['threshold', 'knee', 'ratio', 'attack', 'release']) n[k] = new Param(0); return n; }
    createBuffer(ch, len) { const d = Array.from({ length: ch }, () => new Float32Array(len)); return { getChannelData: (i) => d[i] }; }
  }
  const listeners = {};
  globalThis.window = { AudioContext: AC, addEventListener: (e, f) => { listeners[e] = f; }, removeEventListener: (e) => { delete listeners[e]; } };
  globalThis.document = { hidden: false, addEventListener: () => {} };
  return { advance: (dt) => { now += dt; }, stats, listeners };
}

test('all sounds + music synthesize against strict fake WebAudio', async () => {
  const fw = fakeWindow();
  const warn = console.warn; const warns = []; console.warn = (...a) => warns.push(a.join(' '));
  try {
    const { audio } = await import('../src/audio/audio.js?fake');
    audio.init();
    assert.ok(fw.listeners.pointerdown, 'gesture listener attached');
    fw.listeners.pointerdown();
    for (const n of [...SFX, ...UI]) { audio.play(n, { vol: 0.8, pitch: 0.9 }); fw.advance(0.05); }
    // throttle: immediate repeat is ignored, many distinct voices are capped
    const before = fw.stats.started; audio.play('ui_click'); audio.play('ui_click'); assert.ok(fw.stats.started > before);
    for (const tr of ['menu', 'battle', 'boss']) {
      audio.music(tr);
      for (let i = 0; i < 60; i++) { fw.advance(0.025); await new Promise((r) => setTimeout(r, 27)); }
    }
    audio.setVolume(0.2, 0.9);
    audio.music(null);
    fw.advance(2); await new Promise((r) => setTimeout(r, 60));
    assert.equal(audio.current, null);
    assert.deepEqual(warns.filter((w) => !w.includes('unknown')), [], 'no synthesis warnings');
  } finally { console.warn = warn; }
  assert.ok(fw.stats.started > 500, 'scheduled plenty of sources: ' + fw.stats.started);
});
