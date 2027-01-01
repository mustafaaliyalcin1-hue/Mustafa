// node --test test/voice.test.mjs — voice.js with a fake speechSynthesis / AudioContext
import test from 'node:test';
import assert from 'node:assert/strict';
import { voice, GENERIC_LINES, scheduleBlips } from '../src/audio/voice.js';
import V from '../src/audio/voice.js';
import { getS } from '../src/core/save.js';

const tick = (n = 3) => new Promise(async (r) => { for (let i = 0; i < n; i++) await new Promise((s) => setImmediate(s)); r(); });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// ---------------------------------------------------------------- fakes
class FakeUtt { constructor(t) { this.text = t; } }
function fakeSynth(voices) {
  const ss = {
    spoken: [], cur: null, speaking: false, pending: false, paused: false, voices,
    getVoices() { return this.voices; },
    speak(u) { this.spoken.push(u); this.cur = u; this.speaking = true; },
    cancel() { const u = this.cur; this.cur = null; this.speaking = false; if (u) u.onerror?.({ error: 'interrupted' }); },
    addEventListener() {}, resume() {},
    start() { this.cur?.onstart?.(); },
    end() { const u = this.cur; this.cur = null; this.speaking = false; u?.onend?.(); },
  };
  return ss;
}
const TR = [{ name: 'Microsoft Tolga - Turkish (Turkey)', lang: 'tr-TR', localService: true }, { name: 'Google Türkçe', lang: 'tr-TR', localService: false }, { name: 'Alex', lang: 'en-US' }];
let clock = 100000;
const DEFS = {
  hA: { id: 'hA', name: 'Aras', voice: { pitch: 0.8, rate: 1 }, lines: { intro: ['Ben geldim!'], ult: ['Son darbe!'], victory: ['Kazandık!'], hurt: ['Ah!'] } },
  hB: { id: 'hB', name: 'Bora' },
  boss: { id: 'boss', name: 'Kara Dev', kind: 'boss', bossTitle: 'Yıkım', intro: 'Hepiniz yanacaksınız!', lines: { phase2: 'Öfkem uyandı!', death: 'Bu... son değil...' } },
};
function setup(voices = TR) {
  voice._reset();
  const ss = voices ? fakeSynth(voices) : null;
  if (ss) { globalThis.speechSynthesis = ss; globalThis.SpeechSynthesisUtterance = FakeUtt; }
  else { delete globalThis.speechSynthesis; delete globalThis.SpeechSynthesisUtterance; }
  clock = 100000;
  voice._configure({ now: () => clock, random: () => 0, resolve: (id) => DEFS[id] || { id, name: id }, timeScale: 0.01, audioContext: null, startTimeout: 2600 });
  const S = getS(); S.settings = S.settings || {}; S.settings.voice = true; S.settings.subs = true; delete S.settings.voiceMode;
  return ss;
}

// ---------------------------------------------------------------- tests
test('Node-safe import, default export, settings default on/on', () => {
  setup(null);
  assert.equal(V, voice);
  for (const k of ['say', 'bark', 'stop', 'setEnabled', 'subtitles', 'setSubtitlesEnabled']) assert.equal(typeof voice[k], 'function', k);
  assert.equal(voice.enabled, true);
  assert.equal(voice.subtitlesEnabled, true);
  assert.equal(voice.mode, 'blip');
});

test('≥ 20 generic Turkish lines per hero event, ≥ 12 villain', () => {
  for (const ev of ['intro', 'ult', 'victory', 'hurt', 'kill', 'switch']) {
    const l = GENERIC_LINES.hero[ev];
    assert.ok(l.length >= 20, ev + ' ' + l.length);
    assert.equal(new Set(l).size, l.length, 'unique ' + ev);
  }
  for (const ev of ['intro', 'ult', 'victory', 'hurt', 'kill']) assert.ok(GENERIC_LINES.villain[ev].length >= 12, ev);
});

test('line picking: own lines first, generic fallback, boss intro/phase/death', () => {
  setup();
  assert.equal(voice.line(DEFS.hA, 'intro'), 'Ben geldim!');
  assert.ok(GENERIC_LINES.hero.kill.includes(voice.line(DEFS.hA, 'kill')));
  assert.ok(GENERIC_LINES.hero.intro.includes(voice.line(DEFS.hB, 'intro')));
  assert.equal(voice.line(DEFS.boss, 'intro'), 'Hepiniz yanacaksınız!');
  assert.equal(voice.line(DEFS.boss, 'phase', { phase: 2 }), 'Öfkem uyandı!');
  assert.equal(voice.line(DEFS.boss, 'die'), 'Bu... son değil...');
  assert.ok(GENERIC_LINES.villain.kill.includes(voice.line(DEFS.boss, 'kill')));
  // lazy getter lines work
  const lazy = { id: 'g9', name: 'Lazy' }; let calls = 0;
  Object.defineProperty(lazy, 'lines', { get() { calls++; return { ult: ['Tembel ama güçlü!'] }; } });
  assert.equal(voice.line(lazy, 'ult'), 'Tembel ama güçlü!');
  assert.ok(calls >= 1);
  // no immediate repeats from a pool
  const seen = []; voice._configure({ random: Math.random });
  for (let i = 0; i < 30; i++) seen.push(voice.line(DEFS.hB, 'victory'));
  for (let i = 1; i < seen.length; i++) assert.notEqual(seen[i], seen[i - 1]);
});

test('profiles: def voice used, deterministic + different when missing', () => {
  setup();
  const a = voice.profile(DEFS.hA);
  assert.equal(a.pitch, 0.8); assert.equal(a.rate, 1); assert.equal(a.gender, 'm');
  const p1 = voice.profile({ id: 'g0042' }), p2 = voice.profile({ id: 'g0042' }), p3 = voice.profile({ id: 'g0043' });
  assert.deepEqual(p1, p2);
  assert.ok(p1.pitch !== p3.pitch || p1.rate !== p3.rate);
  const arr = voice.profile({ id: 'x', voice: [1.3, 1.1] });
  assert.equal(arr.pitch, 1.3); assert.equal(arr.rate, 1.1); assert.equal(arr.gender, 'f');
  assert.equal(voice.profile(DEFS.boss).deep, true);
  // spread over many ids
  const ps = new Set(); for (let i = 0; i < 50; i++) ps.add(voice.profile({ id: 'g' + i }).pitch.toFixed(3));
  assert.ok(ps.size > 40);
});

test('TTS: best tr-TR voice, pitch/rate applied, FIFO queue for cutscene lines', async () => {
  const ss = setup();
  assert.equal(voice.mode, 'tts');
  assert.match(voice.voiceName, /Google/); // cloud voice scores higher
  const ev = []; const off = voice.subtitles((i) => ev.push(i.type + ':' + i.text));
  const p1 = voice.say('hA', 'Birinci satır.'), p2 = voice.say('hB', 'İkinci satır.');
  await tick();
  assert.equal(ss.spoken.length, 1);
  const u = ss.spoken[0];
  assert.equal(u.text, 'Birinci satır.');
  assert.equal(u.lang, 'tr-TR');
  assert.ok(u.pitch < 1 && u.pitch > 0, 'low pitch for hA ' + u.pitch);
  ss.start(); ss.end();
  assert.equal(await p1, 'done');
  await tick();
  assert.equal(ss.spoken.length, 2);
  assert.equal(ss.spoken[1].text, 'İkinci satır.');
  ss.start(); ss.end();
  assert.equal(await p2, 'done');
  assert.deepEqual(ev, ['start:Birinci satır.', 'end:Birinci satır.', 'start:İkinci satır.', 'end:İkinci satır.']);
  off();
});

test('priorities: ult interrupts a bark, cutscene interrupts ult, barks never talk over a cutscene', async () => {
  const ss = setup();
  const k = voice.bark(DEFS.hA, 'kill', { force: true });
  assert.ok(k);
  await tick(); assert.equal(ss.spoken.length, 1); ss.start();
  const u = voice.bark(DEFS.hA, 'ult');
  assert.ok(u, 'ult accepted');
  assert.equal(await k, 'interrupted');
  await tick();
  assert.equal(ss.spoken.at(-1).text, 'Son darbe!');
  ss.start();
  const c = voice.say('hB', 'Hikâye sahnesi.');
  assert.equal(await u, 'interrupted');
  await tick();
  assert.equal(ss.spoken.at(-1).text, 'Hikâye sahnesi.');
  ss.start();
  clock += 10000;
  assert.equal(voice.bark(DEFS.hA, 'ult', { text: 'Araya giremem' }), null);
  assert.equal(voice.bark(DEFS.hB, 'hurt'), null);
  ss.end(); assert.equal(await c, 'done');
  // queued lower item waits behind a higher one
  const q1 = voice.say('hA', 'Yüksek.', { priority: 'cutscene' });
  const q2 = voice.say('hB', 'Normal.', { priority: 'normal' });
  const q3 = voice.say('hB', 'Sahne iki.', { priority: 'cutscene' });
  await tick(); ss.start(); ss.end(); await q1; await tick();
  assert.equal(ss.spoken.at(-1).text, 'Sahne iki.'); ss.start(); ss.end(); await q3; await tick();
  assert.equal(ss.spoken.at(-1).text, 'Normal.'); ss.start(); ss.end(); assert.equal(await q2, 'done');
});

test('bark rate limit (≥ 6 s) and 35 % kill chance', async () => {
  const ss = setup();
  let r = 0; voice._configure({ random: () => r });
  const h1 = voice.bark(DEFS.hA, 'hurt');
  assert.ok(h1);
  await tick(); ss.start(); ss.end(); await h1;
  clock += 2000;
  assert.equal(voice.bark(DEFS.hB, 'hurt'), null, 'too soon');
  assert.equal(voice.bark(DEFS.hB, 'kill'), null, 'too soon');
  clock += 4500;
  r = 0.5; assert.equal(voice.bark(DEFS.hB, 'kill'), null, '35% chance fails at 0.5');
  r = 0.2; const kk = voice.bark(DEFS.hB, 'kill');
  assert.ok(kk, 'kill at 0.2 after 6.5 s');
  await tick(); ss.start(); ss.end(); await kk;
  // ult is not rate limited by the 6 s window
  clock += 100;
  const ul = voice.bark(DEFS.hA, 'ult'); assert.ok(ul);
  await tick(); ss.start(); ss.end(); await ul;
  clock += 100;
  assert.equal(voice.bark(DEFS.hA, 'ult'), null, 'same hero ult spam guard');
  // stats over many tries: ~35 %
  voice._configure({ random: Math.random });
  let ok = 0; const N = 2000;
  for (let i = 0; i < N; i++) { clock += 7000; const p = voice.bark(DEFS.hA, 'kill', { text: 'x' }); if (p) { ok++; voice.stop(); await p; } }
  assert.ok(ok > N * 0.3 && ok < N * 0.4, 'kill rate ' + ok / N);
});

test('onWord from boundary events; simulated when there are none', async () => {
  const ss = setup();
  const got = [];
  const p = voice.say('hA', 'Bir iki üç dört', { onWord: (w) => got.push(w.index + w.word) });
  await tick(); ss.start();
  ss.cur.onboundary({ name: 'word', charIndex: 4 });
  ss.cur.onboundary({ name: 'word', charIndex: 8 });
  ss.cur.onboundary({ name: 'word', charIndex: 12 });
  ss.end(); await p;
  assert.deepEqual(got, ['0Bir', '1iki', '2üç', '3dört']);
  const got2 = [];
  const p2 = voice.say('hA', 'Beş altı yedi', { onWord: (w) => got2.push(w.index) });
  await tick(); ss.start();
  await sleep(60);
  ss.end(); await p2;
  assert.deepEqual(got2, [0, 1, 2]);
});

test('fallback: no speechSynthesis / no Turkish voice / never-starting TTS → blips, subtitles still fire', async () => {
  setup(null);
  let subs = 0; voice.subtitles(() => subs++);
  assert.equal(await voice.say('hA', 'Ses yok ama altyazı var.'), 'done');
  assert.equal(subs, 2);
  // only English voices
  const ss = setup([{ name: 'Alex', lang: 'en-US' }]);
  assert.equal(voice.mode, 'blip');
  assert.equal(await voice.say('hA', 'Türkçe ses yok.'), 'done');
  assert.equal(ss.spoken.length, 0);
  // TTS that never starts (autoplay block) falls back for that line
  const ss2 = setup();
  voice._configure({ startTimeout: 50 });
  const t0 = Date.now();
  assert.equal(await voice.say('hA', 'Başlamayan ses.'), 'done');
  assert.equal(ss2.spoken.length, 1);
  assert.ok(Date.now() - t0 < 2000);
  // forced blip mode setting
  setup(); voice.setMode('blip'); assert.equal(voice.mode, 'blip'); voice.setMode('auto');
});

test('blips are scheduled on an AudioContext: one syllable envelope per vowel, word times', async () => {
  let osc = 0, ramps = 0;
  const param = () => ({ value: 0, setValueAtTime() {}, setTargetAtTime() {}, linearRampToValueAtTime() { ramps++; }, exponentialRampToValueAtTime() {} });
  const node = () => ({ connect() {}, disconnect() {}, start() {}, stop() {} });
  const ac = {
    currentTime: 5, sampleRate: 8000, state: 'running', destination: node(),
    createOscillator() { osc++; return { ...node(), type: '', frequency: param() }; },
    createBiquadFilter() { return { ...node(), type: '', Q: param(), frequency: param() }; },
    createGain() { return { ...node(), gain: param() }; },
    createBufferSource() { return { ...node(), buffer: null, loop: false }; },
    createBuffer(c, n, sr) { return { sampleRate: sr, getChannelData: () => new Float32Array(n) }; },
    createDynamicsCompressor() { return { ...node(), threshold: param(), ratio: param() }; },
  };
  const s = scheduleBlips(ac, ac.destination, 'Merhaba dünya, nasılsın?', { pitch: 1, rate: 1, gender: 'm' });
  assert.equal(s.wordAt.length, 3);
  assert.ok(s.dur > 0.5 && s.dur < 3, 'dur ' + s.dur);
  assert.ok(s.wordAt[1] > s.wordAt[0] && s.wordAt[2] > s.wordAt[1]);
  assert.ok(ramps >= 7 * 2, 'envelope ramps ' + ramps); // 7 vowels
  assert.equal(osc, 1);
  const deep = scheduleBlips(ac, ac.destination, 'Yok olun!', { pitch: 0.4, rate: 0.8, gender: 'm', deep: true });
  assert.equal(osc, 3); // + octave layer for bosses
  assert.ok(deep.dur > 0);
  // through the queue
  setup(null); voice._configure({ audioContext: ac });
  const before = osc;
  assert.equal(await voice.say('boss', 'Hepiniz yanacaksınız!'), 'done');
  assert.ok(osc > before);
});

test('settings: setEnabled / setSubtitlesEnabled persist; disabled = no sound but subtitles fire', async () => {
  const ss = setup();
  voice.setEnabled(false);
  assert.equal(getS().settings.voice, false);
  assert.equal(voice.enabled, false);
  assert.equal(voice.mode, 'off');
  const ev = []; voice.subtitles((i) => ev.push(i));
  assert.equal(await voice.say('hA', 'Sessiz satır.'), 'done');
  assert.equal(ss.spoken.length, 0);
  assert.equal(ev.length, 2);
  voice.setSubtitlesEnabled(false);
  assert.equal(getS().settings.subs, false);
  assert.equal(getS().settings.subtitles, false);
  await voice.say('hA', 'Yine sessiz.');
  assert.equal(ev.length, 4, 'callback always fires');
  assert.equal(ev[3].enabled, false);
  voice.setEnabled(true); voice.setSubtitlesEnabled(true);
  assert.equal(voice.enabled, true);
});

test('stop() resolves the current and queued lines; units with faceRig get expressions', async () => {
  const ss = setup();
  const exprs = [];
  const unit = { id: 'hA', kind: 'hero', side: 'hero', heroDef: DEFS.hA, def: 50, rig: { faceRig: { setExpression: (n, k) => exprs.push(n) } } };
  const a = voice.bark(unit, 'intro');
  const b = voice.say('hB', 'Bekleyen.', { priority: 'normal' });
  await tick(); ss.start();
  assert.equal(ss.spoken[0].text, 'Ben geldim!');
  voice.stop();
  assert.equal(await a, 'stopped');
  assert.equal(await b, 'stopped');
  assert.ok(exprs.includes('focus'));
  assert.equal(voice.speaking, false);
  assert.equal(voice.queued, 0);
  // battle boss unit: .def is the defense number → definition looked up by id
  const bossUnit = { id: 'boss', kind: 'boss', side: 'enemy', def: 120, heroDef: null, rig: {} };
  assert.equal(voice.line(bossUnit, 'intro'), 'Hepiniz yanacaksınız!');
  assert.equal(voice.profile(bossUnit).deep, true);
  // empty text / null who never throw
  assert.equal(await voice.say(null, ''), 'dropped');
  assert.equal(voice.bark(null, 'ult'), null);
});
