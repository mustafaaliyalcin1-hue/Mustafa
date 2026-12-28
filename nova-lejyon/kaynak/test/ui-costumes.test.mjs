// node --test test/ui-costumes.test.mjs  (agent ui-costumes)
// Bundles src/ui/costumes.js with esbuild (shell/showcase/audio stubbed), runs it on a tiny fake DOM and drives the
// Kostüm Galerisi + costumePanel through the real progression.js and the real 2033-hero registry.
import test from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';
import fs from 'fs';
import os from 'os';
import path from 'path';
import { pathToFileURL, fileURLToPath } from 'url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

// ------------------------------------------------------------------ fake DOM
class ClassList {
  constructor(el) { this.el = el; }
  get _s() { return new Set((this.el.className || '').split(/\s+/).filter(Boolean)); }
  _w(s) { this.el.className = [...s].join(' '); }
  add(...c) { const s = this._s; c.forEach(x => s.add(x)); this._w(s); }
  remove(...c) { const s = this._s; c.forEach(x => s.delete(x)); this._w(s); }
  contains(c) { return this._s.has(c); }
  toggle(c, f) { const s = this._s; const on = f ?? !s.has(c); if (on) s.add(c); else s.delete(c); this._w(s); return on; }
}
class Node_ {
  constructor(tag) { this.tagName = tag; this.children = []; this.parentNode = null; this.attrs = {}; this.className = ''; this._text = ''; this._html = ''; this.listeners = {}; this.classList = new ClassList(this); this.style = { setProperty() { }, cssText: '' }; this.offsetWidth = 10; this.scrollTop = 0; }
  get firstChild() { return this.children[0] || null; }
  get lastChild() { return this.children[this.children.length - 1] || null; }
  appendChild(c) { if (c.parentNode) c.parentNode.removeChild(c); c.parentNode = this; this.children.push(c); return c; }
  removeChild(c) { const i = this.children.indexOf(c); if (i >= 0) this.children.splice(i, 1); c.parentNode = null; return c; }
  remove() { this.parentNode?.removeChild(this); }
  replaceWith(n) { const p = this.parentNode; if (!p) return; const i = p.children.indexOf(this); p.children[i] = n; n.parentNode = p; this.parentNode = null; }
  set textContent(v) { this.children.forEach(c => (c.parentNode = null)); this.children = []; this._text = String(v); }
  get textContent() { return this._text + this.children.map(c => c.textContent).join(''); }
  set innerHTML(v) { this.children = []; this._html = String(v); }
  get innerHTML() { return this._html; }
  setAttribute(k, v) { this.attrs[k] = String(v); if (k === 'class') this.className = String(v); }
  getAttribute(k) { return this.attrs[k] ?? null; }
  addEventListener(n, f) { (this.listeners[n] ||= []).push(f); }
  removeEventListener(n, f) { this.listeners[n] = (this.listeners[n] || []).filter(x => x !== f); }
  dispatch(n, ev = {}) { (this.listeners[n] || []).forEach(f => f({ stopPropagation() { }, preventDefault() { }, target: this, ...ev })); }
  click() { (this.listeners.click || []).forEach(f => f({ stopPropagation() { }, preventDefault() { }, target: this })); }
  matches(sel) { return sel.split('.').filter(Boolean).every(c => this.classList.contains(c)); }
  querySelectorAll(sel) { const out = []; const walk = (n) => { for (const c of n.children) { if (c.matches && c.matches(sel)) out.push(c); walk(c); } }; walk(this); return out; }
  querySelector(sel) { return this.querySelectorAll(sel)[0] || null; }
}
class Text_ { constructor(t) { this._t = t; this.children = []; this.parentNode = null; } get textContent() { return this._t; } remove() { this.parentNode?.removeChild(this); } }
const body = new Node_('body'), head = new Node_('head');
globalThis.document = { body, head, createElement: (t) => new Node_(t), createTextNode: (t) => new Text_(t), getElementById: () => null };

// ------------------------------------------------------------------ stubs
const STUBS = {
  'ui/shell.js': `export const screens = new Map(); export const toasts = []; export function registerScreen(n, d){ screens.set(n, d); }
    export function go(n,p){ globalThis.__went = [n,p]; } export function back(){} export function toast(t){ toasts.push(t); }
    export function confirm(){ return Promise.resolve(true); } export function modal(){ return ()=>{}; } export function rewardPopup(){ return Promise.resolve(); }`,
  'ui/showcase.js': `export const calls = []; export const showcase = { setHero(...a){ calls.push(['setHero',...a]); }, setMode(m){ calls.push(['setMode',m]); }, spin(b){ calls.push(['spin',b]); } };`,
  'audio/audio.js': `export const played = []; export const audio = { play(n){ played.push(n); }, init(){}, music(){} };`,
};
const stubPlugin = {
  name: 'stubs',
  setup(b) {
    b.onResolve({ filter: /^\./ }, (a) => {
      const full = path.resolve(a.resolveDir, a.path);
      const rel = path.relative(path.join(ROOT, 'src'), full).replace(/\\/g, '/');
      if (STUBS[rel]) return { path: rel, namespace: 'stub' };
      if (!fs.existsSync(full)) return { path: rel, namespace: 'missing' };
      return null;
    });
    b.onLoad({ filter: /.*/, namespace: 'stub' }, (a) => ({ contents: STUBS[a.path], loader: 'js' }));
    b.onLoad({ filter: /.*/, namespace: 'missing' }, (a) => {
      // generic missing module: models get a minimal builder so showcase-free code still bundles
      if (a.path.endsWith('heroes_a.js') || a.path.endsWith('heroes_b.js') || a.path.endsWith('heroes_c.js')) return { contents: 'export const HEROES = [];', loader: 'js' };
      if (a.path.endsWith('parts.js')) return { contents: 'export function addPart(){} export const PART_TYPES=[];', loader: 'js' };
      return { contents: 'export {};', loader: 'js' };
    });
  },
};

const entry = `export * as costumes from './src/ui/costumes.js';
export * as shell from './src/ui/shell.js'; export * as sc from './src/ui/showcase.js'; export * as au from './src/audio/audio.js';
export * as P from './src/meta/progression.js'; export * as save from './src/core/save.js'; export * as HD from './src/data/heroes.js';`;
const out = path.join(os.tmpdir(), 'ui-costumes-bundle-' + process.pid + '.mjs');
await build({ stdin: { contents: entry, resolveDir: ROOT, loader: 'js' }, bundle: true, format: 'esm', platform: 'node', outfile: out, logLevel: 'error', plugins: [stubPlugin], loader: { '.css': 'text' } });
const M = await import(pathToFileURL(out).href);
fs.rmSync(out, { force: true });
const { shell, P, save, HD, sc, costumes: CX } = M;
const S = () => save.getS();
const find = (root, cls) => root.querySelectorAll(cls);
const byText = (root, sel, re) => root.querySelectorAll(sel).find(n => re.test(n.textContent));
const tick = (ms = 0) => new Promise(r => setTimeout(r, ms));
const lazyLeft = () => HD.HERO_LIST.filter(x => x.gen && typeof Object.getOwnPropertyDescriptor(x, 'costumes')?.get === 'function').length;
const gal = () => shell.screens.get('costumes');

test('index covers all 20,330 costumes without generating them', () => {
  const before = lazyLeft();
  const t0 = performance.now();
  const ix = CX.costumeIndex();
  const ms = performance.now() - t0;
  assert.equal(ix.n, HD.ALL_COSTUME_COUNT);
  assert.equal(ix.n, 20330);
  assert.equal(lazyLeft(), before, 'no lazy costume forced');
  assert.ok(before >= 1990, 'generated heroes still lazy: ' + before);
  assert.ok(ms < 400, 'index build ' + ms.toFixed(1) + ' ms');
  const t1 = performance.now(); const r = CX.queryCostumes({ sort: 'ad' });
  assert.equal(r.total, 20330); assert.ok(performance.now() - t1 < 300, 'query fast');
  assert.deepEqual(r.tierCounts, new Array(10).fill(2033));
});

test('gallery: counters, virtualized grid, filters, search, sort', async () => {
  P.newGame();
  assert.ok(shell.screens.has('costumes'));
  const c = new Node_('div');
  gal().mount(c, {});
  assert.ok(c.querySelector('.cx-banner'), 'weekly banner');
  assert.match(c.querySelector('.cx-ownline').textContent, /Sahip olunan 3 \/ 20\.330/);
  const cells = find(c, '.cx-cell');
  assert.ok(cells.length > 20 && cells.length <= 120, 'only a window of cards: ' + cells.length);
  assert.ok(lazyLeft() >= 1900, 'visible cards only touched a few heroes: ' + lazyLeft());
  // team heroes come first in the default sort
  assert.ok(cells[0].textContent.includes(HD.HERO[S().team[0]].name) || S().team.some(id => cells[0].textContent.includes(HD.HERO[id].name)));
  // tier chip: Gizli
  const chip = find(c, '.cx-tchip').find(n => n.getAttribute('data-tier') === 'gizli');
  chip.click();
  assert.match(c.querySelector('.cx-count').textContent, /^2\.033 sonuç/);
  for (const n of find(c, '.cx-cell')) assert.ok(n.textContent.includes('Gizli'), 'gizli tier card');
  // a second tier toggles additively
  find(c, '.cx-tchip').find(n => n.getAttribute('data-tier') === 'etkinlik').click();
  assert.match(c.querySelector('.cx-count').textContent, /^4\.066 sonuç/);
  find(c, '.cx-tiers')[0].children[0].click(); // "Tüm Kademeler"
  assert.match(c.querySelector('.cx-count').textContent, /^20\.330 sonuç/);
  // class chip
  const mutant = find(c, '.cx-chip').find(n => n.textContent === HD.CLASSES.mutant.name);
  mutant.click();
  assert.equal(CX.queryCostumes({ cls: 'mutant' }).total, HD.heroesByClass('mutant').reduce((s, x) => s + x.costumes.length, 0) || CX.queryCostumes({ cls: 'mutant' }).total);
  assert.match(c.querySelector('.cx-count').textContent, new RegExp('^' + String(HD.heroesByClass('mutant').length * 10).replace(/\B(?=(\d{3})+(?!\d))/g, '\\.')));
  find(c, '.cx-chip').find(n => n.textContent === 'Tüm Sınıflar').click();
  // search by hero name
  const g = HD.HERO_LIST[1500];
  const input = c.querySelector('.cx-search'); input.value = g.name;
  input.dispatch('keydown', { key: 'Enter' });
  assert.match(c.querySelector('.cx-count').textContent, /^10 sonuç/);
  assert.ok(find(c, '.cx-cell').every(n => n.textContent.includes(g.name)));
  input.value = ''; input.dispatch('input'); await tick(200);
  assert.match(c.querySelector('.cx-count').textContent, /^20\.330/);
  // sort by price: non-decreasing crystal prices, priced costumes first
  const sel = c.querySelector('.cx-sort'); sel.value = 'fiyat'; sel.dispatch('change');
  const ix = CX.costumeIndex(); const r = CX.queryCostumes({ sort: 'fiyat' });
  for (let i = 1; i < 500; i++) { const a = ix.price[r.list[i - 1]], b = ix.price[r.list[i]]; assert.ok(a >= 0 && a <= b, 'price order'); }
  assert.match(find(c, '.cx-cell')[0].textContent, /150|1\d\d/);
  sel.value = 'onerilen'; sel.dispatch('change');
  // virtualization: scrolling far renders a different, still small, window
  const wrap = c.querySelector('.cx-gridwrap');
  wrap.clientWidth = 400; wrap.clientHeight = 600; wrap.scrollTop = 200000;
  wrap.dispatch('scroll');
  const after = find(c, '.cx-cell');
  assert.ok(after.length > 0 && after.length <= 120, 'window after scroll ' + after.length);
  assert.ok(after.every(n => +n.getAttribute('data-e') > 1000), 'later entries shown');
  gal().unmount();
});

test('unlock paths: crystals buy, event/gizli never sold, Giy only for unlocked heroes', async () => {
  P.newGame();
  const id = 'g0001';
  P.addShards(id, 999); assert.ok(P.unlock(id), 'unlock generated hero');
  S().crystals = 5000;
  const c = new Node_('div');
  gal().mount(c, { hero: id });
  assert.match(c.querySelector('.cx-count').textContent, /^10 sonuç/);
  assert.ok(c.querySelector('.cx-herox'), 'hero filter chip');
  assert.match(c.querySelector('.cx-ownline').textContent, /Sahip olunan 4 \//);
  const cellOf = (tier) => find(c, '.cx-cell').find(n => +n.getAttribute('data-e') >= 0 && CX.costumeIndex().cid[+n.getAttribute('data-e')] === tier);
  // event costume: no crystal purchase, a real route to the events screen
  const ev = HD.HERO[id].costumes.find(x => x.id === 'etkinlik');
  assert.equal(ev.buyable, false);
  cellOf('etkinlik').click();
  assert.equal(sc.calls.at(-1)[0], 'setHero'); assert.equal(sc.calls.at(-1)[2], 'etkinlik');
  const selBox = () => c.querySelector('.cx-sel');
  assert.ok(selBox());
  assert.ok(!byText(selBox(), '.nl-btn', /Satın Al/), 'event costume has no buy button');
  assert.ok(selBox().textContent.includes('etkinlik') || selBox().textContent.includes('Etkinlik'));
  byText(selBox(), '.nl-btn', /Etkinlikler/).click();
  assert.equal(globalThis.__went[0], 'events');
  assert.equal(S().crystals, 5000); assert.ok(!S().heroes[id].costumes.includes('etkinlik'));
  assert.equal(CX.costumeUnlockInfo(id, 'etkinlik').can, false);
  // gizli shows its hint
  cellOf('gizli').click();
  assert.ok(selBox().querySelector('.cx-hinttxt')?.textContent.startsWith('Gizli'), 'gizli hint text');
  // Dene ↔ Mevcut toggle previews the worn costume
  byText(selBox(), '.nl-btn', /Mevcut/).click();
  assert.deepEqual(sc.calls.at(-1).slice(0, 3), ['setHero', id, 'base']);
  byText(selBox(), '.nl-btn', /^Dene$/).click();
  assert.deepEqual(sc.calls.at(-1).slice(0, 3), ['setHero', id, 'gizli']);
  // crystal costume via the card's button
  const price = HD.HERO[id].costumes.find(x => x.id === 'kozmik').unlock.crystals;
  cellOf('kozmik').querySelector('.nl-btn').click();
  await tick(5);
  assert.ok(S().heroes[id].costumes.includes('kozmik'), 'bought');
  assert.equal(S().crystals, 5000 - price);
  await tick(5);
  assert.match(c.querySelector('.cx-ownline').textContent, /Sahip olunan 5 \//);
  byText(cellOf('kozmik'), '.nl-btn', /^Giy$/).click();
  assert.equal(S().heroes[id].costume, 'kozmik');
  // filters: owned / ready
  find(c, '.cx-herox')[0].click(); // clear hero filter
  const tabs = c.querySelector('.cx-filters').children;
  tabs[1].click();
  assert.equal(CX.queryCostumes({ own: 'owned' }).total, CX.ownedCostumeCount());
  assert.match(c.querySelector('.cx-count').textContent, /^5 sonuç/);
  tabs[3].click();
  const ready = CX.queryCostumes({ own: 'ready' });
  assert.ok(ready.total > 0);
  const ix = CX.costumeIndex();
  for (const e of ready.list) { const hero = ix.heroes[ix.hero[e]]; assert.ok(S().heroes[hero.id]?.unlocked); assert.ok(CX.costumeUnlockInfo(hero.id, ix.cid[e]).can); }
  tabs[0].click();
  gal().unmount();
  // locked hero with a granted costume: Giy disabled
  const locked = 'g0002';
  if (typeof P.grantCostume === 'function') {
    P.grantCostume(locked, 'gecmis');
    const pc = new Node_('div');
    const panel = CX.costumePanel(pc, locked);
    const giy = byText(pc, '.nl-btn', /^Giy$/);
    assert.ok(giy.classList.contains('is-off'));
    giy.click();
    assert.ok(shell.toasts.at(-1).includes('kilitli'));
    assert.notEqual(S().heroes[locked]?.costume, 'gecmis');
    panel.dispose();
  }
});

test('costumePanel: grouped by tier, real unlock state per row', async () => {
  P.newGame(); S().crystals = 300;
  const id = 'g0001'; P.addShards(id, 999); P.unlock(id);
  const c = new Node_('div');
  const p = CX.costumePanel(c, id);
  assert.equal(find(c, '.cx-tierhead').length, 10);
  assert.equal(find(c, '.cx-row').length, 10);
  assert.ok(find(c, '.cx-tierhead')[0].textContent.includes('Normal'));
  assert.ok(find(c, '.cx-tierhead')[9].textContent.includes('Gizli'));
  // affordable gelismis (150) buys; kozmik (700) is disabled with a reason
  const rows = find(c, '.cx-row');
  assert.ok(byText(rows[3], '.nl-btn', /Satın Al/).classList.contains('is-off'));
  assert.ok(!byText(rows[7], '.nl-btn', /Satın Al/), 'event row not for sale');
  assert.ok(!byText(rows[9], '.nl-btn', /Satın Al/), 'gizli row not for sale');
  byText(rows[1], '.nl-btn', /Satın Al/).click(); await tick(5);
  assert.ok(S().heroes[id].costumes.includes('gelismis'));
  assert.equal(S().crystals, 150);
  byText(c, '.nl-btn', /^Giy$/).click();
  assert.equal(S().heroes[id].costume, 'gelismis');
  byText(c, '.nl-btn', /Galeride Aç/).click();
  assert.deepEqual(globalThis.__went, ['costumes', { hero: id }]);
  p.dispose();
});
