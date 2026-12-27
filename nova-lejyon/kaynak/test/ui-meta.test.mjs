// node --test test/ui-meta.test.mjs
// Bundles src/ui/meta.js with esbuild (shell.js / portraits.js stubbed so meta.js is tested in isolation),
// imports it under a tiny fake DOM, and drives every screen + pickTeam + showResults.
import test from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';
import { writeFileSync, mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

// ------------------------------------------------------------ minimal DOM
class Node_ {
  constructor(tag) { this.tagName = tag; this.children = []; this.parentNode = null; this.attrs = {}; this.listeners = {}; this._text = ''; this._html = '';
    const self = this; this.style = { cssText: '', setProperty() {} }; this.classList = {
      add: (...c) => { const s = new Set(self.className.split(' ').filter(Boolean)); c.forEach(x => s.add(x)); self.className = [...s].join(' '); },
      remove: (...c) => { self.className = self.className.split(' ').filter(x => !c.includes(x)).join(' '); },
      contains: (c) => self.className.split(' ').includes(c), toggle() {} };
    this.className = ''; }
  appendChild(c) { if (c.parentNode) c.remove(); c.parentNode = this; this.children.push(c); return c; }
  append(...cs) { cs.forEach(c => c != null && this.appendChild(typeof c === 'string' ? new Text_(c) : c)); }
  replaceChildren(...cs) { this.children.forEach(c => c.parentNode = null); this.children = []; this.append(...cs); }
  remove() { if (this.parentNode) { const p = this.parentNode; p.children = p.children.filter(x => x !== this); this.parentNode = null; } }
  setAttribute(k, v) { this.attrs[k] = String(v); }
  getAttribute(k) { return this.attrs[k]; }
  hasAttribute(k) { return k in this.attrs; }
  addEventListener(n, f) { (this.listeners[n] ||= []).push(f); }
  removeEventListener(n, f) { this.listeners[n] = (this.listeners[n] || []).filter(x => x !== f); }
  dispatch(n, ev = {}) { const e = { target: this, stopPropagation() {}, preventDefault() {}, ...ev }; for (const f of this.listeners[n] || []) f(e); }
  click() { if (!this.hasAttribute('disabled')) this.dispatch('click'); }
  set innerHTML(v) { this._html = v; this.children = []; } get innerHTML() { return this._html; }
  set textContent(v) { this._text = String(v); this.children = []; } get textContent() { return this._text + this._html.replace(/<[^>]+>/g, '') + this.children.map(c => c.textContent).join(''); }
  get isConnected() { let n = this; while (n.parentNode) n = n.parentNode; return n === doc.body || n === doc.head; }
}
class Text_ extends Node_ { constructor(t) { super('#text'); this._text = t; } }
const doc = { createElement: (t) => new Node_(t), createTextNode: (t) => new Text_(t), listeners: {},
  addEventListener(n, f) { (this.listeners[n] ||= []).push(f); }, removeEventListener(n, f) { this.listeners[n] = (this.listeners[n] || []).filter(x => x !== f); },
  getElementById: () => null, querySelector: () => null, querySelectorAll: () => [] };
doc.body = new Node_('body'); doc.head = new Node_('head');
globalThis.document = doc;
globalThis.window = { confirm: () => true, addEventListener() {} };
const localMap = new Map();
globalThis.localStorage = { getItem: k => localMap.get(k) ?? null, setItem: (k, v) => localMap.set(k, String(v)), removeItem: k => localMap.delete(k) };

const all = (n, out = []) => { out.push(n); n.children.forEach(c => all(c, out)); return out; };
const findBtn = (root, text) => all(root).find(n => n.tagName === 'button' && n.textContent.includes(text));
const tick = (ms = 0) => new Promise(r => setTimeout(r, ms));

// ------------------------------------------------------------ bundle with stubs
const root = resolve('.');
const stubs = {
  'shell.js': `export const screens = globalThis.__screens = new Map();
    export function registerScreen(n, d) { screens.set(n, d); }
    export const toasts = globalThis.__toasts = []; export function toast(t) { toasts.push(t); }
    export function go(n) { globalThis.__went = n; }
    export async function confirm() { return true; }
    export async function rewardPopup(r) { globalThis.__lastRw = r; }`,
  'portraits.js': `export const portrait = (id) => '<svg data-h="' + id + '"></svg>'; export const itemIcon = (id) => '<svg data-i="' + id + '"></svg>';`,
};
const out = mkdtempSync(join(tmpdir(), 'uimeta-'));
const file = join(out, 'meta.bundle.mjs');
await build({
  stdin: { contents: `export * from ${JSON.stringify(join(root, 'src/ui/meta.js'))};
    export { newGame } from ${JSON.stringify(join(root, 'src/meta/progression.js'))};
    export { getS } from ${JSON.stringify(join(root, 'src/core/save.js'))};`, resolveDir: root, loader: 'js' },
  bundle: true, format: 'esm', platform: 'node', outfile: file, logLevel: 'silent',
  plugins: [{ name: 'stub', setup(b) {
    b.onResolve({ filter: /\/(shell|portraits)\.js$/ }, a => a.importer.endsWith(join('src', 'ui', 'meta.js')) ? { path: a.path.split('/').pop(), namespace: 'stub' } : null);
    b.onLoad({ filter: /.*/, namespace: 'stub' }, a => ({ contents: stubs[a.path], loader: 'js' }));
  } }],
  external: [],
});
const M = await import(pathToFileURL(file).href);
M.newGame();

test('exports', () => {
  assert.equal(typeof M.pickTeam, 'function');
  assert.ok(M.getS().gold > 0, 'newGame ran');
  assert.equal(typeof M.showResults, 'function');
  assert.equal(typeof M.CSS, 'string');
  for (const n of ['inventory', 'missions', 'shop']) assert.ok(globalThis.__screens.has(n), 'screen ' + n);
});

test('screens mount, render tabs, unmount', async () => {
  for (const name of ['inventory', 'missions', 'shop']) {
    const scr = globalThis.__screens.get(name);
    const c = new Node_('div'); doc.body.appendChild(c);
    scr.mount(c, {});
    await tick(5);
    assert.ok(all(c).length > 10, name + ' rendered');
    for (const t of all(c).filter(n => n.className?.includes?.('nm-tab'))) { t.click(); await tick(1); }
    scr.unmount?.(); c.remove();
  }
});

test('shop free box grants rewards once per day', async () => {
  const scr = globalThis.__screens.get('shop');
  const c = new Node_('div'); doc.body.appendChild(c);
  scr.mount(c, { tab: 'daily' });
  const b = findBtn(c, 'Al'); assert.ok(b, 'free box button');
  globalThis.__lastRw = null;
  b.click();
  // chest animation auto-opens at 1.1s and closes at 2.0s
  await tick(2300);
  assert.ok(globalThis.__lastRw, 'reward popup shown');
  assert.ok(findBtn(c, 'Yarın tekrar'), 'sold out after claim');
  // gold pack with crystals
  findBtn(c, 'Kaynaklar').click(); await tick(1);
  scr.unmount(); c.remove();
  for (const n of [...doc.body.children]) n.remove();
});

test('pickTeam resolves with ids / null', async () => {
  const p = M.pickTeam({ mode: 'story', recommendedPower: 1000 });
  await tick(1);
  const ov = doc.body.children.at(-1);
  findBtn(ov, 'Otomatik').click();
  findBtn(ov, 'Başla').click();
  const ids = await p;
  assert.ok(Array.isArray(ids) || ids === null);
  assert.ok(ids && ids.length >= 1 && ids.length <= 3, 'team picked');
  assert.deepEqual(M.getS().team, ids);
  const p2 = M.pickTeam({});
  await tick(1);
  findBtn(doc.body.children.at(-1), 'Vazgeç').click();
  assert.equal(await p2, null);
  await tick(200);
});

test('showResults buttons', async () => {
  const p = M.showResults({ win: true, stars: 3, time: 75, kills: 12, damageDealt: 34567, bossDamage: 1200 },
    { gold: 1500, crystals: 10, items: { bio_cip: 3 }, shards: { vektor: 2 }, gear: ['w2'] }, { retry: true, next: true });
  await tick(1);
  const ov = doc.body.children.at(-1);
  assert.ok(ov.textContent.includes('ZAFER'));
  findBtn(ov, 'Sonraki').click();
  assert.equal(await p, 'next');
  const p2 = M.showResults({ win: false, quit: false }, null, {});
  await tick(1);
  const ov2 = doc.body.children.at(-1);
  assert.ok(ov2.textContent.includes('YENİLGİ'));
  assert.ok(!findBtn(ov2, 'Sonraki'));
  findBtn(ov2, 'Tekrar').click();
  assert.equal(await p2, 'retry');
  await tick(200);
});

test('missions: claim login reward', async () => {
  const scr = globalThis.__screens.get('missions');
  const c = new Node_('div'); doc.body.appendChild(c);
  scr.mount(c, {});
  const b = findBtn(c, 'Ödülünü Al');
  if (b) { globalThis.__lastRw = null; b.click(); await tick(5); assert.ok(globalThis.__lastRw, 'login reward'); assert.ok(M.getS().daily.loginClaimed); }
  assert.ok(c.textContent.includes('Günlük Görevler'));
  scr.unmount(); c.remove();
});

test('inventory: gear equip + upgrade, chest open', async () => {
  const S = M.getS();
  S.inventory.gear.push({ uid: 'gtest', id: 'w2', lvl: 0 });
  S.inventory.items.kristal_toz = 100; S.gold = 100000;
  S.inventory.items.sandik_gunluk = 2;
  const scr = globalThis.__screens.get('inventory');
  const c = new Node_('div'); doc.body.appendChild(c);
  scr.mount(c, { tab: 'gear' });
  const card = all(c).find(n => n.className.includes('nm-gear'));
  assert.ok(card, 'gear card'); card.click();
  let ov = doc.body.children.at(-1);
  findBtn(ov, 'Geliştir').click(); await tick(5);
  assert.equal(S.inventory.gear.find(g => g.uid === 'gtest').lvl, 1, 'upgraded');
  findBtn(ov, 'Kuşan').click();
  const picker = doc.body.children.at(-1);
  all(picker).find(n => n.className.includes('nm-row')).click(); await tick(5);
  const wearer = Object.keys(S.heroes).find(id => S.heroes[id].gear?.weapon === 'gtest');
  assert.ok(wearer, 'equipped');
  ov.children[0].children[0].click(); await tick(200); // close ✕
  findBtn(c, 'Sandıklar').click(); await tick(5);
  globalThis.__lastRw = null;
  findBtn(c, '2× Aç').click();
  await tick(2300);
  assert.ok(globalThis.__lastRw, 'chest rewards');
  assert.ok(!S.inventory.items.sandik_gunluk, 'chests consumed');
  scr.unmount(); c.remove();
});
