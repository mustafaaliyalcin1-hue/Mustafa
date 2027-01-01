// node --test test/audio-v2.test.mjs — audio v2: per-hero sounds, element sounds, stingers, v2 music, CPU budget.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync } from 'node:fs';

// timbre names the class templates use (NOTES_BATCH1.md) — every one must have its own recipe
const NOTE_TIMBRES = ['shimmer', 'bell', 'drone', 'choir', 'glass', 'pad', 'chime', 'organ', 'harp', 'brass', 'thunder', 'pluck', 'growl', 'wet', 'crystal',
  'sonic', 'bass', 'buzz', 'organic', 'warp', 'glitch', 'hollow', 'reverse', 'digital', 'fm', 'bubble', 'square', 'saw', 'noise', 'triangle', 'sine', 'thud',
  'metal', 'rumble', 'sub', 'void', 'servo', 'synth_saw', 'laser', 'bitcrush', 'hydraulic', 'pulse', 'blade', 'steel', 'fist', 'whip', 'gong', 'drum', 'wood', 'chain'];
const EVENTS = ['attack', 'heavy', 'skill', 'ult', 'hurt', 'die', 'switch', 'jump', 'land', 'block', 'parry', 'intro', 'victory'];
const ELEMENTS = ['fire', 'ice', 'lightning', 'water', 'nature', 'void', 'light', 'shadow', 'cosmic', 'tech', 'sound', 'time', 'crystal', 'physical', 'chaos', 'poison'];
const STINGERS = ['boss_intro2', 'reaction', 'parry', 'team_ult', 'mission_start', 'mission_complete', 'achievement', 'summon_rare'];
const TRACKS = ['explore', 'cinematic', 'saga1', 'saga2', 'saga3', 'saga4', 'event', 'summon', 'boss2'];

test('Node: every v2 call is a silent no-op, profiles still work', async () => {
  const { audio } = await import('../src/audio/audio.js?v2plain');
  assert.doesNotThrow(() => {
    for (const ev of EVENTS) assert.equal(audio.hero({ id: 'g0001', sfx: { timbre: 'bell', pitch: 1 } }, ev), false);
    audio.hero(null, 'attack'); audio.hero({ id: 'x' }, 'nope');
    for (const el of ELEMENTS) for (const k of ['hit', 'status', 'reaction']) audio.element(el, k);
    for (const s of STINGERS) audio.play(s);
    for (const t of TRACKS) audio.music(t, { intensity: 0.7 });
    audio.music(null);
  });
  assert.equal(audio.intensity(0.9), 0.9);
  assert.equal(audio.intensity(), 0.7, 'music({intensity}) snapped the smoothed value; target set without ctx');
  for (const s of STINGERS) assert.ok(audio.names.includes(s), 'stinger ' + s);
  for (const t of TRACKS) assert.ok(audio.tracks.includes(t), 'track ' + t);
  assert.ok(audio.motifCount >= 16);
  assert.deepEqual(audio.heroEvents.slice().sort(), EVENTS.slice().sort());
});

test('timbre coverage: NOTES list, class templates, costume themes and registry timbres all have recipes', async () => {
  const { audio } = await import('../src/audio/audio.js?v2plain');
  const T = new Set(audio.timbres);
  for (const n of NOTE_TIMBRES) assert.ok(T.has(n), 'missing recipe for ' + n);
  const used = new Set();
  for (const f of readdirSync(new URL('../src/gen/classes/', import.meta.url))) {
    if (!f.endsWith('.js')) continue;
    const tpl = (await import('../src/gen/classes/' + f)).default;
    for (const t of tpl?.sfx?.timbres || []) used.add(t);
    for (const list of Object.values(tpl?.costumeThemes || {})) for (const th of list || []) if (th?.sfxTimbre) used.add(th.sfxTimbre);
  }
  const { HERO_LIST } = await import('../src/data/heroes.js');
  for (const h of HERO_LIST) if (h.sfx?.timbre) used.add(h.sfx.timbre);
  assert.ok(used.size > 40, 'found timbres in data: ' + used.size);
  for (const t of used) assert.ok(T.has(t), 'timbre used in data without a recipe: ' + t);
  // unknown → default recipe, still a valid profile
  const p = audio.heroProfile({ id: 'zz', sfx: { timbre: 'kazoo_9000', pitch: 1.1 } });
  assert.equal(p.known, false); assert.ok(p.spec && p.scale.length >= 5);
});

test('profiles: all 2033 heroes sound different, deterministic, ≥16 motifs in use', async () => {
  const { audio } = await import('../src/audio/audio.js?v2plain');
  const { HERO_LIST } = await import('../src/data/heroes.js');
  assert.ok(HERO_LIST.length >= 2033);
  const seen = new Map(), motifs = new Set(), timbres = new Set();
  for (const h of HERO_LIST) {
    const p = audio.heroProfile(h);
    assert.ok(p.known, h.id + ' timbre without recipe: ' + p.timbre);
    assert.ok(p.pitch >= 0.5 && p.pitch <= 2 && p.root >= 43 && p.root <= 79, h.id);
    assert.ok(!seen.has(p.fingerprint), `${h.id} sounds like ${seen.get(p.fingerprint)}: ${p.fingerprint}`);
    seen.set(p.fingerprint, h.id); motifs.add(p.motif); timbres.add(p.timbre);
  }
  assert.ok(motifs.size >= 16, 'motifs used ' + motifs.size);
  assert.ok(timbres.size >= 50, 'timbres used ' + timbres.size);
  // unit → same profile as its def; deterministic for a def with no sfx at all
  const h = HERO_LIST[40];
  assert.equal(audio.heroProfile({ heroDef: h, costumeId: 'base' }).fingerprint, audio.heroProfile(h).fingerprint);
  const a = audio.heroProfile({ id: 'no_sfx_hero' }), b = audio.heroProfile({ id: 'no_sfx_hero' });
  assert.equal(a.fingerprint, b.fingerprint); assert.ok(a.known);
  assert.notEqual(audio.heroProfile({ id: 'no_sfx_hero_2' }).fingerprint, a.fingerprint);
  // costume timbre override
  const def = { id: 'cos_test', sfx: { timbre: 'bell', pitch: 1 }, costumes: [{ id: 'base' }, { id: 'c1', sfxTimbre: 'gong' }] };
  assert.equal(audio.heroProfile({ heroDef: def, costumeId: 'c1' }).timbre, 'gong');
  assert.equal(audio.heroProfile(def).timbre, 'bell');
  // timbres array (class template style) also accepted
  assert.ok(['saw', 'square'].includes(audio.heroProfile({ id: 'arr', sfx: { timbres: ['saw', 'square'], pitch: [0.9, 1.1] } }).timbre));
});

// ---- strict fake WebAudio (same rules as test/audio.test.mjs, plus node/stop accounting)
function fakeWindow() {
  let now = 0; const stats = { nodes: 0, started: 0, stopped: 0 };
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
  class Src extends Node {
    start(t = 0) { chk(t, 'start'); if (this._s) throw new Error('started twice'); this._s = 1; stats.started++; }
    stop(t = 0) { chk(t, 'stop'); if (!this._s) throw new Error('stop before start'); stats.stopped++; }
  }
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

test('v2 synthesis against strict fake WebAudio: timbres × events, elements, stingers, budget, music', async () => {
  const fw = fakeWindow();
  const warn = console.warn; const warns = []; console.warn = (...a) => warns.push(a.join(' '));
  try {
    const { audio } = await import('../src/audio/audio.js?v2fake');
    audio.init(); fw.listeners.pointerdown();
    // every timbre recipe through every hero event (spread out in time so nothing is budget-dropped)
    let played = 0;
    for (const tb of audio.timbres) {
      const def = { id: 'tb_' + tb, cls: 'kozmik', element: 'fire', sfx: { timbre: tb, pitch: 1 } };
      for (const ev of EVENTS) {
        if (audio.hero(def, ev, { combo: 2, finisher: ev === 'attack', charge: 0.8, skill: { element: 'ice' } })) played++;
        fw.advance(0.4);
      }
    }
    assert.equal(played, audio.timbres.length * EVENTS.length, 'every timbre/event played');
    // battle passes units (heroDef inside)
    assert.equal(audio.hero({ heroDef: { id: 'g0042', sfx: { timbre: 'growl', pitch: 0.8 } }, costumeId: 'base' }, 'ult'), true);
    // throttle: immediate repeat of the same hero+event is ignored
    assert.equal(audio.hero({ id: 'thr' }, 'attack'), true);
    assert.equal(audio.hero({ id: 'thr' }, 'attack'), false);
    fw.advance(1);
    for (const el of ELEMENTS) for (const k of ['hit', 'status', 'reaction']) { assert.equal(audio.element(el, k), true, el + ' ' + k); fw.advance(0.3); }
    audio.element('nonsense', 'weird'); // → physical hit, no throw
    for (const s of STINGERS) { audio.play(s); fw.advance(1); }
    audio.play('reaction', { element: 'lightning', vol: 0.7 });
    fw.advance(3);

    // CPU budget: a burst of 400 sounds from 200 heroes at the same instant stays within the node/voice caps
    const st0 = audio.stats();
    for (let i = 0; i < 200; i++) { audio.hero({ id: 'spam' + i, sfx: { timbre: audio.timbres[i % audio.timbres.length] } }, i % 7 ? 'attack' : 'ult'); audio.element(ELEMENTS[i % 16], 'hit'); }
    const st = audio.stats();
    assert.ok(st.voices <= st.voiceCap, `voices ${st.voices} > ${st.voiceCap}`);
    assert.ok(st.nodes <= st.nodeCap + 90, `live nodes ${st.nodes} > cap ${st.nodeCap}`);
    assert.ok(fw.stats.stopped > 0 && st0.nodeCap >= 150);
    fw.advance(5);
    assert.equal(audio.stats().voices, 0, 'finished voices are released');

    // music: every v2 track, intro → loop, low and high intensity
    for (const tr of TRACKS) {
      const before = fw.stats.started;
      audio.music(tr, { intensity: 0.1 });
      assert.equal(audio.current, tr);
      for (let k = 0; k < 320; k++) { if (k === 160) audio.intensity(1, { snap: true }); fw.advance(0.1); audio._tick(); }
      assert.ok(fw.stats.started - before > 150, tr + ' scheduled ' + (fw.stats.started - before));
    }
    audio.intensity(0.3);
    for (let k = 0; k < 40; k++) { fw.advance(0.1); audio._tick(); }
    assert.ok(Math.abs(audio.intensity() - 0.3) < 0.05, 'intensity smooths toward target: ' + audio.intensity());
    audio.music('battle'); for (let k = 0; k < 20; k++) { fw.advance(0.1); audio._tick(); }
    audio.music(null); for (let k = 0; k < 30; k++) { fw.advance(0.1); audio._tick(); }
    assert.equal(audio.current, null);
    assert.equal(audio.stats().tracks, 0, 'all tracks faded and released');
    assert.deepEqual(warns.filter((w) => !w.includes('unknown')), [], 'no synthesis warnings');
  } finally { console.warn = warn; }
});
