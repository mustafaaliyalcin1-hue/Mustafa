// node --test test/cutscene.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import * as CS from '../src/story/cutscene.js';
import { R } from '../src/core/render.js';
import { voice } from '../src/audio/voice.js';
import { HERO_LIST } from '../src/data/heroes.js';

const quietW = console.warn; console.warn = () => {};

// ---------------------------------------------------------------- minimal fake DOM (installed per test)
class El {
  constructor(tag) { this.tagName = String(tag).toUpperCase(); this.children = []; this.parentNode = null; this.className = ''; this._t = ''; this.ls = {}; this.attrs = {};
    this.style = { setProperty(k, v) { this[k] = v; } }; this.width = 0; this.height = 0; }
  get classList() { const e = this; return {
    add: (...c) => { const s = new Set(e.className.split(/\s+/).filter(Boolean)); c.forEach(x => s.add(x)); e.className = [...s].join(' '); },
    remove: (...c) => { e.className = e.className.split(/\s+/).filter(x => x && !c.includes(x)).join(' '); },
    contains: (c) => e.className.split(/\s+/).includes(c), toggle: (c, on) => (on ?? !e.classList.contains(c)) ? e.classList.add(c) : e.classList.remove(c) }; }
  get textContent() { return this._t + this.children.map(c => c.textContent).join(''); }
  set textContent(v) { this._t = String(v); this.children = []; }
  set innerHTML(v) { this._t = String(v); this.children = []; }
  get innerHTML() { return this._t; }
  get isConnected() { let e = this; while (e.parentNode) e = e.parentNode; return e === globalThis.document?.documentElement; }
  appendChild(c) { if (c.parentNode) c.parentNode.removeChild(c); c.parentNode = this; this.children.push(c); return c; }
  removeChild(c) { const i = this.children.indexOf(c); if (i >= 0) this.children.splice(i, 1); c.parentNode = null; return c; }
  remove() { this.parentNode?.removeChild(this); }
  setAttribute(k, v) { this.attrs[k] = String(v); }
  getAttribute(k) { return this.attrs[k] ?? null; }
  addEventListener(t, f) { (this.ls[t] ||= []).push(f); }
  removeEventListener(t, f) { this.ls[t] = (this.ls[t] || []).filter(x => x !== f); }
  fire(t, ev = {}) { const e = { target: this, preventDefault() {}, stopPropagation() {}, ...ev }; for (const f of [...(this.ls[t] || [])]) f(e); }
  closest(sel) { const c = sel.replace('.', ''); let e = this; while (e) { if (e.className && e.className.split(/\s+/).includes(c)) return e; e = e.parentNode; } return null; }
  querySelector() { return null; }
  getContext() { return ctx2d(this); }
  getBoundingClientRect() { return { left: 0, top: 0, width: 100, height: 100 }; }
}
function ctx2d(cv) {
  const base = { canvas: cv, getImageData: (x, y, w, h) => ({ width: w, height: h, data: new Uint8ClampedArray(w * h * 4) }),
    createImageData: (w, h) => { const W = w?.width ?? w, H = w?.height ?? h; return { width: W, height: H, data: new Uint8ClampedArray(W * H * 4) }; },
    measureText: () => ({ width: 10 }), createLinearGradient: () => ({ addColorStop() {} }), createRadialGradient: () => ({ addColorStop() {} }), createPattern: () => ({}) };
  return new Proxy(base, { get: (t, p) => (p in t ? t[p] : () => {}), set: (t, p, v) => { t[p] = v; return true; } });
}
function installDOM() {
  const html = new El('html'), head = new El('head'), body = new El('body'), ui = new El('div');
  html.appendChild(head); html.appendChild(body); ui.attrs.id = 'ui'; body.appendChild(ui);
  const winLs = {};
  globalThis.document = { documentElement: html, head, body, createElement: (t) => new El(t), getElementById: (id) => (id === 'ui' ? ui : null) };
  globalThis.window = { innerWidth: 1280, innerHeight: 720, addEventListener: (t, f) => { (winLs[t] ||= []).push(f); }, removeEventListener: (t, f) => { winLs[t] = (winLs[t] || []).filter(x => x !== f); } };
  return { ui, winLs };
}
function removeDOM() { delete globalThis.document; delete globalThis.window; }
const find = (root, c) => { const out = []; const walk = (e) => { if (e.className && e.className.split(/\s+/).includes(c)) out.push(e); e.children.forEach(walk); }; walk(root); return out; };
const timeout = (p, ms, what) => Promise.race([p, new Promise((_, rej) => setTimeout(() => rej(new Error('timeout: ' + what)), ms))]);

// ---------------------------------------------------------------- tests
test('headless: everything resolves immediately without DOM', async () => {
  removeDOM();
  const r = await timeout(CS.playCutscene({ actors: [{ id: 'x' }], shots: [{ lines: [{ who: 'anlatici', text: 'Merhaba' }] }] }), 200, 'play');
  assert.equal(r.headless, true);
  assert.equal((await CS.dialogueOnly([{ who: 'anlatici', text: 'a' }])).mode, 'none');
  assert.equal(await CS.missionIntro('Başlık', 'Alt'), false);
  assert.equal(await CS.missionOutro(true, 'x'), false);
  assert.equal(CS.isCutscenePlaying(), false);
  assert.equal(CS.skipCutscene(), false);
});

test('sampleCam + EASE', () => {
  const p = new THREE.Vector3(), l = new THREE.Vector3();
  const cam = { from: [0, 2, 10], to: [4, 6, 2], look: [0, 1, 0], lookTo: [2, 1, 2], dur: 2, ease: 'inOut' };
  CS.sampleCam(cam, 0, p, l); assert.deepEqual(p.toArray(), [0, 2, 10]); assert.deepEqual(l.toArray(), [0, 1, 0]);
  CS.sampleCam(cam, 1, p, l); assert.deepEqual(p.toArray(), [4, 6, 2]); assert.deepEqual(l.toArray(), [2, 1, 2]);
  CS.sampleCam(cam, 0.5, p, l); assert.ok(Math.abs(p.x - 2) < 1e-9);
  CS.sampleCam(cam, 7, p, l); assert.deepEqual(p.toArray(), [4, 6, 2]);              // clamped
  CS.sampleCam({ from: [1, 1, 1] }, 0.5, p, l); assert.deepEqual(p.toArray(), [1, 1, 1]); // static
  for (const k of Object.keys(CS.EASE)) { assert.ok(Math.abs(CS.EASE[k](0)) < 1e-9, k); assert.ok(Math.abs(CS.EASE[k](1) - 1) < 1e-9, k); }
});

test('speakerInfo: hero, generated hero, enemy, boss, narrator, npc', () => {
  const h = HERO_LIST[0];
  const a = CS.speakerInfo(h.id); assert.equal(a.kind, 'hero'); assert.equal(a.name, h.name); assert.ok(String(a.portrait).startsWith('data:image/svg'));
  const g = CS.speakerInfo('g0001'); assert.equal(g.kind, 'hero'); assert.ok(g.name.length > 1);
  const e = CS.speakerInfo('m_robot'); assert.equal(e.kind, 'enemy'); assert.equal(e.name, 'Demir Er'); assert.ok(e.portrait);
  const b = CS.speakerInfo('b2_zaman_yilani'); assert.equal(b.kind, 'enemy');
  const n = CS.speakerInfo('anlatici'); assert.equal(n.kind, 'narrator'); assert.equal(n.name, 'Anlatıcı'); assert.equal(n.portrait, null);
  const p1 = CS.speakerInfo('npc_bilge', { npc_bilge: { name: 'Yaşlı Bilge', color: '#ff0000' } }); assert.equal(p1.kind, 'npc'); assert.equal(p1.name, 'Yaşlı Bilge'); assert.equal(p1.color, '#ff0000');
  const p2 = CS.speakerInfo('npc_bilge', [{ id: 'npc_bilge', name: 'Ayla' }]); assert.equal(p2.name, 'Ayla');
  const p3 = CS.speakerInfo('npc_liman_bekcisi'); assert.equal(p3.name, 'Liman Bekcisi'); assert.ok(p3.portrait.startsWith('data:image/svg'));
});

test('dialogueOnly: auto-advances through every line, voice says each, DOM cleaned up', async () => {
  const { ui } = installDOM();
  const said = []; const oldSay = voice.say; voice.say = (who, text) => { said.push(who + ':' + text); return Promise.resolve(); };
  try {
    const p = CS.dialogueOnly([{ who: HERO_LIST[1].id, text: 'Birinci satır.' }, { who: 'm_robot', text: 'İkinci!' }, { who: 'anlatici', text: 'Son.' }], { title: 'Bölüm 1', speed: 60, music: false });
    assert.equal(CS.isCutscenePlaying(), true);
    assert.equal(find(ui, 'cs-root').length, 1);
    const r = await timeout(p, 4000, 'dialogueOnly');
    assert.equal(r.skipped, false); assert.equal(r.mode, '2d');
    assert.deepEqual(said, [HERO_LIST[1].id + ':Birinci satır.', 'm_robot:İkinci!', 'anlatici:Son.']);
    assert.equal(CS.isCutscenePlaying(), false);
    await new Promise(r2 => setTimeout(r2, 350));
    assert.equal(find(ui, 'cs-root').length, 0);
  } finally { voice.say = oldSay; removeDOM(); }
});

test('dialogueOnly: tap advances, "Atla" skips', async () => {
  const { ui } = installDOM();
  try {
    const p = CS.dialogueOnly([{ who: 'anlatici', text: 'Uzun bir satır burada yazıyor.' }, { who: 'anlatici', text: 'İkinci satır.' }], { music: false });
    const root = find(ui, 'cs-root')[0];
    const text = () => find(root, 'cs-text')[0].textContent;
    root.fire('pointerdown');                     // finish typing
    assert.equal(text(), 'Uzun bir satır burada yazıyor.');
    root.fire('pointerdown');                     // next line
    assert.equal(find(root, 'cs-text')[0]._t, '');
    find(root, 'cs-skip')[0].fire('click');
    const r = await timeout(p, 500, 'skip');
    assert.equal(r.skipped, true);
  } finally { removeDOM(); }
});

test('playCutscene: 3D path builds arena + actors, runs shots, restores renderer state, disposes', async () => {
  const { ui } = installDOM();
  const sentinelScene = new THREE.Scene(), sentinelCam = new THREE.PerspectiveCamera();
  R.scene = sentinelScene; R.camera = sentinelCam;
  const hero = HERO_LIST[0].id;
  let seenScene = null;
  try {
    const def = {
      title: 'Kırılma', arena: 'sehir', npcs: { npc_bilge: { name: 'Bilge' } },
      actors: [{ id: hero, pos: [-1.5, 0], anim: 'idle' }, { id: 'm_robot', pos: [2, 1], facing: 0 }, { id: 'g0005', pos: [0, -2], facing: [0, 0] }],
      shots: [
        { cam: { from: [0, 3, 9], to: [1, 2.5, 7], look: [0, 1.2, 0], dur: 1.5, ease: 'out' }, lines: [{ who: hero, text: 'Buraya kadar!', expr: 'angry' }, { who: 'm_robot', text: 'Teslim ol.' }],
          anims: { 0: 'taunt', 1: { clip: 'attack_punch', delay: 0.2 } }, fx: ['fire', { t: 0.3, type: 'explosion', actor: 1, color: '#ff8800' }, { type: 'lightning', at: [0, 5, 0], to: 0 }], shake: 0.4 },
        { cam: { from: [4, 2, 4], look: [0, 1, 0], follow: 2, dur: 0.8 }, moves: { 2: { to: [1, 1], dur: 0.6 } }, lines: [{ who: 'npc_bilge', text: 'Dikkat edin.' }], fade: true },
        { dur: 0.5, hide: [1] },
      ],
    };
    const p = CS.playCutscene(def, { force3d: true, speed: 40, music: false });
    seenScene = R.scene;
    assert.notEqual(seenScene, sentinelScene, 'cutscene scene is shown');
    const rigs = seenScene.children.filter(o => /^(hero_|enemy:)/.test(o.name));
    assert.equal(rigs.length, 3, 'three actors built');
    assert.equal(find(ui, 'cs-root')[0].className.includes('cs-3d'), true);
    const r = await timeout(p, 8000, 'playCutscene');
    assert.equal(r.mode, '3d'); assert.equal(r.skipped, false); assert.equal(r.shots, 3);
    assert.equal(R.scene, sentinelScene); assert.equal(R.camera, sentinelCam);
    assert.equal(seenScene.children.filter(o => /^(hero_|enemy:)/.test(o.name)).length, 0, 'rigs removed');
  } finally { R.scene = null; R.camera = null; removeDOM(); }
});

test('playCutscene: skip mid-way resolves skipped and restores', async () => {
  installDOM();
  const s0 = new THREE.Scene(); R.scene = s0;
  try {
    const p = CS.playCutscene({ actors: [{ id: 'm_robot', pos: [0, 0] }], shots: [{ cam: { from: [0, 2, 6], look: [0, 1, 0], dur: 20 }, lines: [{ who: 'm_robot', text: 'Bekle...' }] }] }, { force3d: true, music: false });
    assert.equal(CS.isCutscenePlaying(), true);
    assert.equal(CS.skipCutscene(), true);
    const r = await timeout(p, 500, 'skip3d');
    assert.equal(r.skipped, true); assert.equal(R.scene, s0);
  } finally { R.scene = null; removeDOM(); }
});

test('playCutscene: no actors or low quality → 2D dialogue', async () => {
  installDOM();
  try {
    const r1 = await timeout(CS.playCutscene({ shots: [{ lines: [{ who: 'anlatici', text: 'Yalnız metin.' }] }] }, { speed: 60, music: false }), 3000, '2d-a');
    assert.equal(r1.mode, '2d'); assert.equal(r1.shots, 1);
    const q = R.quality; R.quality = 'low';
    const r2 = await timeout(CS.playCutscene({ actors: [{ id: 'm_robot' }], shots: [{ lines: [{ who: 'm_robot', text: 'Düşük kalite.' }] }] }, { force3d: false, speed: 60, music: false }), 3000, '2d-b');
    R.quality = q;
    assert.equal(r2.mode, '2d');
    const r3 = await timeout(CS.playCutscene(null, { music: false }), 500, 'empty');
    assert.equal(r3.mode, 'none');
  } finally { removeDOM(); }
});

test('mission banners resolve within 2 s', async () => {
  const { ui } = installDOM();
  try {
    const t0 = Date.now();
    const p = CS.missionIntro('Bölüm 7', 'Kayıp Şehir');
    assert.equal(find(ui, 'cs-ban').length, 1);
    assert.equal(await timeout(p, 2300, 'intro'), true);
    assert.ok(Date.now() - t0 <= 2150);
    assert.equal(find(ui, 'cs-ban').length, 0);
    const p2 = CS.missionOutro(false, 'X');
    find(ui, 'cs-ban')[0].fire('pointerdown');
    assert.equal(await timeout(p2, 200, 'outro tap'), true);
    assert.equal(find(ui, 'cs-ban')[0], undefined);
  } finally { removeDOM(); }
});

test.after(() => { console.warn = quietW; });
