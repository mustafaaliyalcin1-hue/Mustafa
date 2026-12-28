// node --test test/missionmap.test.mjs — src/ui/missionmap.js (agent missionmap): 'sagas' + 'saga' screens on the real story
// engine/content with a minimal fake DOM. playMission/go/toast are hooked (no battles run).
import test from 'node:test';
import assert from 'node:assert/strict';

// ------------------------------------------------------------ minimal DOM (same shape as the other ui tests)
class Node_ {
  constructor(tag) { this.tagName = tag; this.children = []; this.parentNode = null; this.attrs = {}; this.listeners = {}; this._text = ''; this._html = '';
    const self = this; this.style = { cssText: '', setProperty() {} }; this.classList = {
      add: (...c) => { const s = new Set(self.className.split(' ').filter(Boolean)); c.forEach(x => s.add(x)); self.className = [...s].join(' '); },
      remove: (...c) => { self.className = self.className.split(' ').filter(x => !c.includes(x)).join(' '); },
      contains: (c) => self.className.split(' ').includes(c), toggle() {} };
    this.className = ''; }
  appendChild(c) { if (c.parentNode) c.remove(); c.parentNode = this; this.children.push(c); return c; }
  append(...cs) { cs.forEach(c => c != null && this.appendChild(typeof c === 'string' ? new Text_(c) : c)); }
  replaceChildren(...cs) { this.children.forEach(c => c.parentNode = null); this.children = []; this._html = ''; this.append(...cs); }
  remove() { if (this.parentNode) { const p = this.parentNode; p.children = p.children.filter(x => x !== this); this.parentNode = null; } }
  setAttribute(k, v) { this.attrs[k] = String(v); if (k === 'value') this.value = String(v); }
  getAttribute(k) { return this.attrs[k]; }
  hasAttribute(k) { return k in this.attrs; }
  removeAttribute(k) { delete this.attrs[k]; }
  addEventListener(n, f) { (this.listeners[n] ||= []).push(f); }
  removeEventListener(n, f) { this.listeners[n] = (this.listeners[n] || []).filter(x => x !== f); }
  dispatch(n, ev = {}) { const e = { target: this, stopPropagation() {}, preventDefault() {}, ...ev }; for (const f of this.listeners[n] || []) f(e); }
  click() { if (!this.hasAttribute('disabled')) this.dispatch('click'); }
  set innerHTML(v) { this._html = v; this.children = []; } get innerHTML() { return this._html; }
  set textContent(v) { this._text = String(v); this.children = []; } get textContent() { return this._text + this._html.replace(/<[^>]+>/g, '') + this.children.map(c => c.textContent).join(''); }
}
class Text_ extends Node_ { constructor(t) { super('#text'); this._text = t; } }
const doc = { createElement: (t) => new Node_(t), createTextNode: (t) => new Text_(t), listeners: {},
  addEventListener(n, f) { (this.listeners[n] ||= []).push(f); }, removeEventListener() {},
  getElementById: () => null, querySelector: () => null, querySelectorAll: () => [] };
doc.body = new Node_('body'); doc.head = new Node_('head');
globalThis.document = doc;
globalThis.window = { confirm: () => true, addEventListener() {}, removeEventListener() {} };
const localMap = new Map();
globalThis.localStorage = { getItem: k => localMap.get(k) ?? null, setItem: (k, v) => localMap.set(k, String(v)), removeItem: k => localMap.delete(k) };

const all = (n, out = []) => { out.push(n); n.children.forEach(c => all(c, out)); return out; };
const byClass = (root, c) => all(root).filter(n => (' ' + n.className + ' ').includes(' ' + c + ' '));
const tick = (ms = 0) => new Promise(r => setTimeout(r, ms));
/** real DOM size estimate: created nodes + tags inside innerHTML strings */
const domSize = (root) => all(root).reduce((a, n) => a + 1 + ((n._html || '').match(/<(?!\/)[a-z]/gi) || []).length, 0);

const SV = await import('../src/core/save.js');
const P = await import('../src/meta/progression.js');
const E = await import('../src/story/engine.js');
const MM = await import('../src/ui/missionmap.js');
await E.ready;

let played = [], went = [], toasts = [];
function setup() {
  SV.reset();
  try { P.newGame(); } catch (e) { /* progression mid-edit: engine still works on the empty save */ }
  played = []; went = []; toasts = [];
  MM.__setHooks({ playMission: (id, opts) => { played.push({ id, opts }); return Promise.resolve({ played: false }); },
    go: (n, p) => { went.push({ n, p }); return true; }, toast: (t) => toasts.push(t), modal: () => () => {} });
}
function mount(name, params) {
  const c = new Node_('div');
  MM.SCREENS[name].mount(c, params);
  return c;
}

test('sagaList: 4 main sagas + Kahraman Hikâyeleri + Gizli, locks with reasons', () => {
  setup();
  const list = MM.sagaList();
  const ids = list.map(c => c.id);
  for (const id of ['saga1', 'saga2', 'saga3', 'saga4', 'kahraman', 'gizli']) assert.ok(ids.includes(id), id);
  const s1 = list.find(c => c.id === 'saga1'), s2 = list.find(c => c.id === 'saga2');
  assert.equal(s1.unlocked, true);
  assert.equal(s2.unlocked, false);
  assert.ok(s2.reason.length > 3);
  assert.equal(list.find(c => c.id === 'kahraman').title, 'Kahraman Hikâyeleri');
  assert.equal(s1.endings.length, 3);
  assert.ok(list.find(c => c.id === 'gizli').hidden.total > 0);
});

test("'sagas' screen renders cards; open → go('saga'), locked → toast", () => {
  setup();
  const c = mount('sagas');
  const cards = byClass(c, 'mm-card');
  assert.ok(cards.length >= 6);
  const s1 = cards.find(n => n.attrs['data-saga'] === 'saga1');
  const s2 = cards.find(n => n.attrs['data-saga'] === 'saga2');
  assert.ok(s2.className.includes('locked'));
  assert.match(s2.textContent, /tamamlanmalı|tamamla/i);
  s1.click();
  assert.deepEqual(went.at(-1), { n: 'saga', p: { id: 'saga1' } });
  s2.click();
  assert.ok(toasts.length === 1);
  assert.ok(domSize(c) < 300, 'sagas DOM ' + domSize(c));
  MM.SCREENS.sagas.unmount();
});

test("'saga' saga1 chapter 1 map: nodes, states, boss, detail panel and Başla → playMission", async () => {
  setup();
  const c = mount('saga', { id: 'saga1' });
  const ch1 = E.SAGA.saga1.chapters[0];
  const nodes = byClass(c, 'mm-node');
  assert.equal(nodes.length, ch1.missions.length);
  const n11 = nodes.find(n => n.attrs['data-id'] === '1-1');
  const n12 = nodes.find(n => n.attrs['data-id'] === '1-2');
  assert.ok(n11.className.includes('s-open') && n11.className.includes('next'));
  assert.ok(n12.className.includes('s-locked') && n12.innerHTML.includes('lkb'));
  const bossId = ch1.missions.find(m => m.type === 'boss')?.id;
  if (bossId) assert.ok(nodes.find(n => n.attrs['data-id'] === bossId).className.includes('k-boss'));
  assert.equal(byClass(c, 'mm-ctab').length, E.SAGA.saga1.chapters.length);
  // detail of 1-1
  n11.click();
  const det = byClass(c, 'mm-detail')[0];
  assert.ok(!det.className.includes('nl-hide'));
  const txt = det.textContent;
  assert.ok(txt.includes(E.MISSION['1-1'].name));
  assert.match(txt, /Önerilen/);
  assert.match(txt, /Yıldız koşulları/);
  assert.match(txt, /İlk zafer ödülleri/);
  assert.ok(byClass(det, 'mm-foe').length === 0 && det.textContent.includes('Düşmanlar'));
  const foesHtml = all(det).map(n => n._html).join('');
  assert.ok((foesHtml.match(/class="mm-foe/g) || []).length >= 1, 'enemy portraits');
  const play = all(det).find(n => n.tagName === 'button' && n.textContent.includes('Başla'));
  assert.ok(play && !play.hasAttribute('disabled'));
  play.click();
  assert.equal(played.length, 1);
  assert.equal(played[0].id, '1-1');
  assert.deepEqual(played[0].opts.back, { screen: 'saga', params: { id: 'saga1', chapter: ch1.id, mission: '1-1' } });
  // locked node: Başla disabled + reason
  n12.click();
  const play2 = all(det).find(n => n.tagName === 'button' && n.textContent.includes('Başla'));
  assert.ok(play2.hasAttribute('disabled'));
  assert.match(det.textContent, /tamamlanmalı/);
  play2.dispatch('click');
  assert.equal(played.length, 1);
  assert.ok(domSize(c) < 300, 'saga DOM ' + domSize(c));
  // clearing 1-1 updates the map
  E.story2().cleared['1-1'] = 3; SV.getS().story.cleared['1-1'] = 3;
  c.children[0].__mm.refresh();
  const n11b = byClass(c, 'mm-node').find(n => n.attrs['data-id'] === '1-1');
  assert.ok(n11b.className.includes('s-cleared') && n11b.innerHTML.includes('★★★'));
  assert.ok(byClass(c, 'mm-node').find(n => n.attrs['data-id'] === '1-2').className.includes('s-open'));
  MM.SCREENS.saga.unmount();
  await tick();
});

test('hidden node shows ??? and no Başla; flag branches are laid out beside the lane', () => {
  setup();
  const hm = Object.values(E.MISSION).find(m => m.hidden && E.missionInfo(m.id)?.saga.id === 'saga1' && E.missionStatus(m.id) === 'hidden');
  assert.ok(hm, 'a hidden saga1 mission');
  const ch = E.missionInfo(hm.id).chapter;
  const c = mount('saga', { id: 'saga1', chapter: ch.id });
  const node = byClass(c, 'mm-node').find(n => n.attrs['data-id'] === hm.id);
  assert.ok(node.className.includes('s-hidden'));
  assert.ok(node.innerHTML.includes('???') && !node.innerHTML.includes(hm.name));
  node.click();
  const det = byClass(c, 'mm-detail')[0];
  assert.match(det.textContent, /henüz keşfedilmedi/);
  assert.ok(!det.textContent.includes(hm.name));
  assert.ok(!all(det).some(n => n.tagName === 'button' && /Başla|Oyna/.test(n.textContent)));
  // 8-8 / 8-8b: flag alternatives branch off 8-7 and both connect to the next mission
  const L = MM.layoutChapter(E.missionInfo('8-8').chapter);
  const a = L.pos['8-7'], b1 = L.pos['8-8'], b2 = L.pos['8-8b'];
  assert.ok(b1.branch && b2.branch && b1.x > a.x && Math.sign(b1.y - a.y) !== Math.sign(b2.y - a.y));
  assert.ok(L.edges.some(e => e.from === '8-7' && e.to === '8-8') && L.edges.some(e => e.from === '8-8b'));
  MM.SCREENS.saga.unmount();
});

test('choice node marked; ending gallery tab lists 3 endings', () => {
  setup();
  const c = mount('saga', { id: 'saga1', mission: '7-5' });
  const node = byClass(c, 'mm-node').find(n => n.attrs['data-id'] === '7-5');
  assert.ok(node.className.includes('k-choice'));
  const det = byClass(c, 'mm-detail')[0];
  assert.ok(!det.className.includes('nl-hide'), 'mission param opens the detail');
  assert.match(det.textContent, /Karar anı/);
  MM.SCREENS.saga.unmount();
  const c2 = mount('saga', { id: 'saga1', tab: 'endings' });
  const ends = byClass(c2, 'mm-end');
  assert.equal(ends.length, 3);
  assert.ok(ends.every(e => e.className.includes('off')));
  MM.SCREENS.saga.unmount();
});

test('Kahraman Hikâyeleri: virtual chapter list with search and class filter', () => {
  setup();
  const s = E.SAGA.kahraman;
  assert.ok(s.chapters.length > 30);
  const rows = MM.chapterRows(s, { q: 'titan' });
  assert.ok(rows.some(ch => ch.hero === 'titanx'));
  const cq = MM.chapterRows(s, { kind: 'cls' });
  assert.equal(cq.length, s.chapters.filter(c => c.cls).length);
  const kz = MM.chapterRows(s, { cls: 'kozmik' });
  assert.ok(kz.length >= 1 && kz.length < s.chapters.length);
  const c = mount('saga', { id: 'kahraman' });
  const drawn = byClass(c, 'mm-row');
  assert.ok(drawn.length > 3 && drawn.length < 16, 'virtualized rows: ' + drawn.length);
  const input = all(c).find(n => n.tagName === 'input');
  input.value = 'titan'; input.dispatch('input');
  const r2 = byClass(c, 'mm-row');
  assert.ok(r2.length >= 1 && r2.every(r => /titan/i.test(r.textContent)));
  r2[0].click();
  assert.ok(byClass(c, 'mm-node').length === E.CHAPTER['hq-titanx'].missions.length);
  assert.ok(domSize(c) < 300, 'kahraman DOM ' + domSize(c));
  MM.SCREENS.saga.unmount();
});

test('gizli saga (virtual) groups hidden missions; locked saga shows reason', () => {
  setup();
  const gz = MM.gizliSaga();
  assert.ok(gz.chapters.length >= 1 && gz.chapters.every(ch => ch.missions.every(m => m.hidden)));
  const c = mount('saga', { id: 'gizli' });
  assert.ok(byClass(c, 'mm-node').length === gz.chapters[0].missions.length);
  MM.SCREENS.saga.unmount();
  const c2 = mount('saga', { id: 'saga2' });
  assert.match(c2.textContent, /tamamla/i);
  MM.SCREENS.saga.unmount();
});
