// node --test test/summon.test.mjs — Çağrı Kapısı screen (src/ui/summon.js, agent summon).
// Fake DOM; shell / portraits / showcase / audio stubbed; progression + registry are real (real economy).
import test from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';
import { mkdtempSync } from 'node:fs';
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
  removeAttribute(k) { delete this.attrs[k]; }
  addEventListener(n, f) { (this.listeners[n] ||= []).push(f); }
  removeEventListener(n, f) { this.listeners[n] = (this.listeners[n] || []).filter(x => x !== f); }
  dispatch(n, ev = {}) { const e = { target: this, stopPropagation() {}, preventDefault() {}, ...ev }; for (const f of this.listeners[n] || []) f(e); }
  click() { if (!this.hasAttribute('disabled')) this.dispatch('click'); }
  set innerHTML(v) { this._html = v; this.children = []; } get innerHTML() { return this._html; }
  set textContent(v) { this._text = String(v); this.children = []; } get textContent() { return this._text + this.children.map(c => c.textContent).join(''); }
}
class Text_ extends Node_ { constructor(t) { super('#text'); this._text = t; } }
const doc = { createElement: (t) => new Node_(t), createTextNode: (t) => new Text_(t), addEventListener() {}, removeEventListener() {},
  getElementById: () => null, querySelector: () => null, querySelectorAll: () => [] };
doc.body = new Node_('body'); doc.head = new Node_('head');
globalThis.document = doc;
globalThis.window = { innerWidth: 1280, innerHeight: 720, addEventListener() {}, removeEventListener() {} };
const localMap = new Map();
globalThis.localStorage = { getItem: k => localMap.get(k) ?? null, setItem: (k, v) => localMap.set(k, String(v)), removeItem: k => localMap.delete(k) };

const all = (n, out = []) => { out.push(n); n.children.forEach(c => all(c, out)); return out; };
const byClass = (root, c) => all(root).filter(n => (' ' + n.className + ' ').includes(' ' + c + ' '));
const findBtn = (root, text) => all(root).find(n => n.tagName === 'button' && n.textContent.includes(text));
const pullBtn = (root, count) => byClass(root, 'sm-pull').find(b => b.attrs['data-count'] === String(count));
const tick = (ms = 0) => new Promise(r => setTimeout(r, ms));

// ------------------------------------------------------------ bundle with stubs
const root = resolve('.');
const stubs = {
  'shell.js': `export const screens = globalThis.__screens = new Map();
    export function registerScreen(n, d) { screens.set(n, d); }
    export const toasts = globalThis.__toasts = []; export function toast(t) { toasts.push(t); }
    export function go(n, p) { globalThis.__went = n; globalThis.__wentP = p; }
    export async function confirm() { return true; }
    export function modal() { return () => {}; }
    export async function rewardPopup() {}`,
  'portraits.js': `export const portrait = (id) => 'data:image/svg+xml,' + id; export const itemIcon = (id) => '<svg data-i="' + id + '"></svg>';
    export const classIcon = (c) => '<svg data-c="' + c + '"></svg>'; export const currencyIcon = (k) => '<svg data-k="' + k + '"></svg>';`,
  'showcase.js': `export const showcase = { show() { globalThis.__scShow = (globalThis.__scShow || 0) + 1; } };`,
  'audio.js': `const calls = globalThis.__au = [];
    export const audio = { current: null, play(n) { calls.push(['play', n]); }, music(t) { calls.push(['music', t]); this.current = t; },
      intensity(v) { calls.push(['intensity', v]); return v; } };`,
};
const out = mkdtempSync(join(tmpdir(), 'summon-'));
const file = join(out, 'summon.bundle.mjs');
await build({
  stdin: { contents: `export * from ${JSON.stringify(join(root, 'src/ui/summon.js'))};
    export * as P from ${JSON.stringify(join(root, 'src/meta/progression.js'))};
    export * as E from ${JSON.stringify(join(root, 'src/data/economy.js'))};
    export * as HR from ${JSON.stringify(join(root, 'src/data/heroes.js'))};
    export { seeded } from ${JSON.stringify(join(root, 'src/core/util.js'))};
    export { getS } from ${JSON.stringify(join(root, 'src/core/save.js'))};`, resolveDir: root, loader: 'js' },
  bundle: true, format: 'esm', platform: 'node', outfile: file, logLevel: 'silent',
  plugins: [{ name: 'stub', setup(b) {
    b.onResolve({ filter: /\/(shell|portraits|showcase|audio)\.js$/ }, a => (/src[\\/]/.test(a.importer) ? { path: a.path.split('/').pop(), namespace: 'stub' } : null));
    b.onLoad({ filter: /.*/, namespace: 'stub' }, a => ({ contents: stubs[a.path], loader: 'js' }));
  } }],
});
const M = await import(pathToFileURL(file).href);
const { P, E, HR, getS, seeded, _test } = M;
const screen = globalThis.__screens.get('summon');

function fresh({ crystals = 0, tickets = 0, pity = 0 } = {}) {
  P.newGame?.();
  const S = getS();
  S.crystals = crystals;
  S.inventory ||= { items: {}, gear: [] }; S.inventory.items ||= {};
  S.inventory.items.cagri_bileti = tickets;
  S.summon = { pity, total: pity, history: [] };
  globalThis.__au.length = 0; globalThis.__went = null; globalThis.__toasts.length = 0;
  return S;
}
function mountNew(params = {}) {
  const c = new Node_('div');
  screen.mount(c, params);
  return c;
}

test('screen is registered and shows banners, currencies and pity', () => {
  assert.ok(screen, 'summon screen registered');
  assert.equal(typeof screen.mount, 'function');
  fresh({ crystals: 1234, tickets: 3, pity: 45 });
  const c = mountNew();
  const tiles = byClass(c, 'sm-bt');
  assert.equal(tiles.length, P.summonBanners().length);
  assert.ok(tiles.length >= 14, 'standart + haftalik + 12 classes');
  const txt = c.textContent;
  assert.match(txt, /1\.234/);                 // crystals (tr-TR grouping)
  assert.match(txt, /45\/60/);                 // pity counter
  assert.match(txt, /15 çağrı içinde Mitik\+ garanti/);
  // music
  assert.ok(globalThis.__au.some(x => x[0] === 'music' && x[1] === 'summon'));
  // no real-money wording anywhere
  assert.doesNotMatch(txt, /₺|\bTL\b|\$|USD|EUR|gerçek para ile|satın al/i);
  screen.unmount();
});

test('weekly banner shows the 3 featured heroes; class banners use the class colour', () => {
  fresh({ crystals: 0 });
  const c = mountNew({ banner: 'haftalik' });
  const feat = P.weeklyFeatured();
  const shown = byClass(c, 'sm-fh').map(n => n.attrs['data-hero']);
  assert.deepEqual(shown, feat.slice(0, 3));
  const tile = byClass(c, 'sm-bt').find(t => t.attrs['data-banner'] === 'sinif_hiz');
  tile.click();
  const ban = byClass(c, 'sm-banner')[0];
  assert.equal(ban.attrs['data-banner'], 'sinif_hiz');
  assert.match(ban.attrs.style, /#[0-9a-f]{6}/i);
  // class banner samples are all of that class
  for (const n of byClass(c, 'sm-fh')) assert.equal(HR.HERO[n.attrs['data-hero']].cls, 'hiz');
  // heroId param opens the hero's banner
  screen.unmount();
  const g = HR.HERO_LIST.find(x => x.gen && !feat.includes(x.id));
  const c2 = mountNew({ heroId: g.id });
  assert.equal(byClass(c2, 'sm-banner')[0].attrs['data-banner'], 'sinif_' + g.cls);
  screen.unmount();
});

test('odds sheet lists every rarity with percentages', () => {
  fresh();
  const c = mountNew();
  findBtn(c, 'Olasılıklar').click();
  const sheet = byClass(c, 'sm-sheet')[0];
  assert.ok(sheet, 'odds sheet open');
  const t = sheet.textContent;
  for (const r of [1, 2, 3, 4, 5, 6]) assert.ok(t.includes(E.HERO_RARITY_NAMES[r]), 'rarity ' + r);
  const row = (r) => all(sheet).find(n => n.tagName === 'tr' && n.attrs['data-r'] === String(r));
  assert.ok(row(1).textContent.includes('%38')); assert.ok(row(6).textContent.includes('%1'));
  assert.match(t, /60 çağrıda/);
  findBtn(sheet, 'Kapat').click();
  assert.equal(byClass(c, 'sm-sheet').length, 0);
  screen.unmount();
});

test('insufficient currency disables the buttons with a reason and spends nothing', async () => {
  const S = fresh({ crystals: 100, tickets: 0 });
  const c = mountNew();
  const b1 = pullBtn(c, 1), b10 = pullBtn(c, 10);
  assert.ok(b1.hasAttribute('disabled') && b10.hasAttribute('disabled'));
  assert.match(c.textContent, /Yetersiz Kristal: 300 gerekli, 100 var/);
  b1.click(); await tick();
  assert.equal(byClass(c, 'sm-sheet').length, 0, 'no confirmation when disabled');
  // direct call (e.g. stale button) is refused too
  const r = await _test.doSummon(1, 'crystals');
  assert.equal(r, null);
  assert.equal(S.crystals, 100);
  assert.equal(P.pityInfo().total, 0);
  assert.ok(globalThis.__toasts.some(t => /Yetersiz/.test(t)));
  // tickets tab: also disabled
  byClass(c, 'sm-seg')[0].children.find(b => b.attrs['data-cur'] === 'cagri_bileti').click();
  assert.match(c.textContent, /Yetersiz Çağrı Bileti/);
  screen.unmount();
});

test('x1 flow with crystals: confirm → reveal → skip → summary → open hero', async () => {
  const S = fresh({ crystals: 1000, tickets: 0 });
  _test.setRng(seeded(1234)); _test.setSpeed(1);
  const c = mountNew();
  pullBtn(c, 1).click();
  const sheet = byClass(c, 'sm-sheet')[0];
  assert.ok(sheet, 'confirmation shown');
  assert.match(sheet.textContent, /300 Kristal/);
  assert.equal(S.crystals, 1000, 'nothing spent before confirming');
  findBtn(sheet, 'Çağır').click();
  await tick();
  assert.equal(S.crystals, 700);
  const rev = byClass(c, 'sm-rev')[0];
  assert.ok(rev, 'reveal overlay shown');
  assert.ok(globalThis.__au.some(x => x[0] === 'intensity'), 'intensity driven');
  findBtn(rev, 'Atla').click();
  const items = byClass(c, 'sm-si');
  assert.equal(items.length, 1);
  const hist = P.summonHistory();
  assert.equal(hist.length, 1);
  assert.equal(items[0].attrs['data-hero'], hist[0].id);
  if (hist[0].n) assert.match(items[0].textContent, /YENİ!/);
  findBtn(items[0], 'Kahramanı Aç').click();
  assert.equal(globalThis.__went, 'hero');
  assert.equal(globalThis.__wentP.id, hist[0].id);
  assert.equal(byClass(c, 'sm-rev').length, 0, 'reveal closed');
  // pity counter re-rendered
  assert.match(c.textContent, new RegExp(`${P.pityInfo().count}/60`));
  // history tab
  findBtn(c, 'Geçmiş').click();
  assert.equal(byClass(c, 'sm-hrow').length, 1);
  assert.equal(byClass(c, 'sm-hrow')[0].attrs['data-hero'], hist[0].id);
  screen.unmount();
  _test.setRng(null);
});

async function tenPull(seed) {
  const S = fresh({ crystals: 0, tickets: 12, pity: 59 });
  _test.setRng(seeded(seed)); _test.setSpeed(0);
  const c = mountNew();
  assert.ok(byClass(c, 'sm-seg')[0].children.find(b => b.attrs['data-cur'] === 'cagri_bileti').className.includes('on'), 'tickets preselected');
  pullBtn(c, 10).click();
  findBtn(byClass(c, 'sm-sheet')[0], 'Çağır').click();
  for (let i = 0; i < 60 && !byClass(c, "sm-si").length; i++) await tick(2);
  const ids = byClass(c, 'sm-si').map(n => n.attrs['data-hero']);
  return { S, c, ids };
}

test('x10 flow with tickets: natural animation flips every card, rare sound, summary of 10', async () => {
  const { S, c, ids } = await tenPull(77);
  assert.equal(S.inventory.items.cagri_bileti, 2);
  assert.equal(ids.length, 10);
  const cards = _test.state.rev.cards; // the summary replaced the card grid; the reveal keeps its card list
  assert.equal(cards.length, 10);
  assert.ok(cards.every(k => k.flipped && k.card.className.includes('flip')), 'all cards flipped one by one');
  assert.equal(_test.state.rev.phase, 'summary');
  const rar = ids.map(id => HR.HERO[id] ? P.summonHistory().find(x => x.id === id).r : 0);
  assert.ok(rar.some(r => r >= 5), 'pity 59 → first pull rarity ≥5');
  assert.ok(rar.some(r => r >= 3), '10-pull has ≥1 Epik+');
  assert.ok(globalThis.__au.some(x => x[0] === 'play' && x[1] === 'summon_rare'), 'summon_rare played');
  const ints = globalThis.__au.filter(x => x[0] === 'intensity').map(x => x[1]);
  assert.ok(ints.includes(1), 'intensity rises to 1 before reveal');
  assert.equal(P.pityInfo().total, 69);
  // again button: only 2 tickets left → x10 disabled, x1 enabled
  const again = byClass(c, 'sm-again');
  assert.ok(again.find(b => b.attrs['data-count'] === '10').hasAttribute('disabled'));
  assert.ok(!again.find(b => b.attrs['data-count'] === '1').hasAttribute('disabled'));
  findBtn(c, 'Kapat').click();
  assert.equal(byClass(c, 'sm-rev').length, 0);
  screen.unmount();
  // same seed + same state → same heroes (seeded rng reaches the real economy)
  const second = await tenPull(77);
  assert.deepEqual(second.ids, ids);
  screen.unmount();
  _test.setRng(null); _test.setSpeed(1);
});

test('cancel in confirmation spends nothing; unmount mid-reveal cleans up', async () => {
  const S = fresh({ crystals: 5000 });
  _test.setSpeed(1);
  const c = mountNew();
  pullBtn(c, 10).click();
  findBtn(byClass(c, 'sm-sheet')[0], 'Vazgeç').click();
  await tick();
  assert.equal(S.crystals, 5000);
  assert.equal(byClass(c, 'sm-rev').length, 0);
  pullBtn(c, 10).click();
  findBtn(byClass(c, 'sm-sheet')[0], 'Çağır').click();
  await tick();
  assert.equal(S.crystals, 5000 - E.SUMMON_COST.crystals[10]);
  assert.ok(byClass(c, 'sm-rev')[0]);
  screen.unmount();
  assert.equal(_test.state.rev, null);
  assert.ok(globalThis.__au.some(x => x[0] === 'music' && x[1] === 'menu'), 'music restored');
});

test('3D portal path: own scene shown via render.show, per-frame update runs, canvas handed back after the reveal', async () => {
  const stubs3 = { ...stubs, 'render.js': `export const R = { renderer: {}, preset: 'medium' };
    export function show(s, c, o) { globalThis.__shown = s; globalThis.__shownOpts = o; }
    export function onFrame(fn) { globalThis.__fr = fn; return () => { if (globalThis.__fr === fn) globalThis.__fr = null; }; }` };
  const file3 = join(out, 'summon3d.bundle.mjs');
  await build({
    stdin: { contents: `export * from ${JSON.stringify(join(root, 'src/ui/summon.js'))};
      export * as P from ${JSON.stringify(join(root, 'src/meta/progression.js'))};
      export { getS } from ${JSON.stringify(join(root, 'src/core/save.js'))};`, resolveDir: root, loader: 'js' },
    bundle: true, format: 'esm', platform: 'node', outfile: file3, logLevel: 'silent',
    plugins: [{ name: 'stub3', setup(b) {
      b.onResolve({ filter: /\/(shell|portraits|showcase|audio|render)\.js$/ }, a => (/src[\\/]/.test(a.importer) ? { path: a.path.split('/').pop(), namespace: 'stub' } : null));
      b.onLoad({ filter: /.*/, namespace: 'stub' }, a => ({ contents: stubs3[a.path], loader: 'js' }));
    } }],
  });
  const M3 = await import(pathToFileURL(file3).href);
  const scr = globalThis.__screens.get('summon');
  M3.P.newGame?.(); const S = M3.getS(); S.crystals = 3000; S.summon = { pity: 59, total: 59, history: [] };
  M3._test.setSpeed(1);
  const c = new Node_('div');
  scr.mount(c, { currency: 'crystals' });
  const back0 = globalThis.__scShow || 0;
  byClass(c, 'sm-pull').find(b => b.attrs['data-count'] === '10').click();
  findBtn(byClass(c, 'sm-sheet')[0], 'Çağır').click();
  await tick();
  assert.ok(globalThis.__shown?.isScene, 'portal scene shown');
  assert.ok(globalThis.__shownOpts?.bloom, 'bloom requested');
  assert.ok(byClass(c, 'sm-rev')[0].className.includes('gl'), 'overlay in 3D mode');
  assert.equal(typeof globalThis.__fr, 'function');
  for (let i = 0; i < 120; i++) globalThis.__fr(1 / 60, i / 60); // charge frames
  findBtn(c, 'Atla').click(); // → summary (rarity ≥5 thanks to pity → pillar/flash paths)
  for (let i = 0; i < 60; i++) globalThis.__fr?.(1 / 60, 2 + i / 60);
  const pts = globalThis.__shown.children.find(o => o.isPoints && o.geometry.attributes.position.count > 100);
  assert.ok(pts && [...pts.geometry.attributes.position.array].every(Number.isFinite), 'particles finite');
  findBtn(c, 'Kapat').click();
  assert.equal(globalThis.__fr, null, 'frame hook removed');
  assert.equal(globalThis.__scShow, back0 + 1, 'menu showcase restored');
  scr.unmount();
});
