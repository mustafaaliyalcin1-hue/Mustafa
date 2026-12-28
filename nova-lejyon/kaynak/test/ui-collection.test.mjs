// node --test test/ui-collection.test.mjs  (agent ui-collection)
// Bundles src/ui/heroes.js with esbuild (shell/showcase/audio/voice stubbed), runs it in a tiny fake DOM and checks the v2
// collection for 2033 heroes (virtualized window, recycling, search, filters, sort, lazy portraits) and the v2 hero-detail tabs.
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
  constructor(tag) { this.tagName = tag; this.children = []; this.parentNode = null; this.attrs = {}; this.className = ''; this._text = ''; this._html = ''; this.listeners = {}; this.classList = new ClassList(this); this.style = { setProperty() { }, cssText: '' }; this.offsetWidth = 10; }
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
  'audio/voice.js': `export const said = []; export const voice = { enabled: true, say(who, text, o){ said.push([who, text, o]); return Promise.resolve(); }, bark(){}, setEnabled(){}, subtitles(){ return ()=>{}; } }; export default voice;`,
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

const entry = `export * as heroes from './src/ui/heroes.js'; export * as shell from './src/ui/shell.js'; export * as vo from './src/audio/voice.js';
export * as P from './src/meta/progression.js'; export * as save from './src/core/save.js'; export * as HD from './src/data/heroes.js';`;
const out = path.join(os.tmpdir(), 'ui-collection-bundle-' + process.pid + '.mjs');
await build({ stdin: { contents: entry, resolveDir: ROOT, loader: 'js' }, bundle: true, format: 'esm', platform: 'node', outfile: out, logLevel: 'error', plugins: [stubPlugin], loader: { '.css': 'text' } });
const M = await import(pathToFileURL(out).href);
fs.rmSync(out, { force: true });
const { shell, P, save, HD, vo } = M;
const S = () => save.getS();
const find = (root, cls) => root.querySelectorAll(cls);
const byText = (root, sel, re) => root.querySelectorAll(sel).find(n => re.test(n.textContent));
const wait = (ms) => new Promise(r => setTimeout(r, ms));
const DEB = M.heroes.VIRTUAL.debounce + 40;
const N = HD.HERO_LIST.length;
const dots = (n) => n.toLocaleString('de-DE');
const num = (t) => +String(t).replace(/[^\d-]/g, '');
const countOf = (c) => num(c.querySelector('.hx-cnum').textContent.split('/')[0]);
function mountCollection(params = {}) {
  const c = new Node_('div'); const scr = shell.screens.get('collection');
  scr.mount(c, params);
  return { c, scr, wrap: c.querySelector('.hx-gridwrap'), input: c.querySelector('.hx-search') };
}
function typeSearch(input, v) { input.value = v; (input.listeners.input || []).forEach(f => f({ target: input })); }
function scrollTo(wrap, y) { wrap.scrollTop = y; (wrap.listeners.scroll || []).forEach(f => f({ target: wrap })); }
// recycled cards keep their DOM slot; list order = card._i (they are positioned with transforms)
const cardIds = (c) => find(c, '.hx-card').slice().sort((a, b) => a._i - b._i).map(n => n._id);

test('2033 heroes, only a window of cards in the DOM', async () => {
  P.newGame();
  assert.equal(N, 2033);
  const { c, scr, wrap } = mountCollection({ cls: 'all', q: '', own: 'all', rarity: 'all', element: 'all', role: 'all', faction: 'all', sort: 'guc' });
  const cards = find(c, '.hx-card');
  assert.ok(cards.length >= 6 && cards.length <= 60, 'window size ' + cards.length);
  assert.equal(c.querySelector('.hx-cnum').textContent, `${dots(N)} / ${dots(N)}`);
  // owned heroes are listed first
  const owned = Object.keys(S().heroes).filter(id => S().heroes[id].unlocked);
  assert.ok(owned.includes(cardIds(c)[0]), 'owned first');
  // sizer covers all rows
  assert.ok(parseInt(c.querySelector('.hx-vsizer').style.height) > 100 * (N / 4), 'sizer height');
  scr.unmount();
});

test('scrolling recycles cards and stays bounded', async () => {
  P.newGame();
  const { c, scr, wrap } = mountCollection();
  const first = new Set(find(c, '.hx-card'));
  const ids0 = cardIds(c);
  scrollTo(wrap, 40000); await wait(40);
  const cards = find(c, '.hx-card');
  assert.ok(cards.length <= 60, 'still bounded ' + cards.length);
  const ids1 = cardIds(c);
  assert.ok(!ids1.some(id => ids0.includes(id)), 'new heroes in view');
  assert.ok(cards.some(n => first.has(n)), 'card nodes were recycled, not recreated');
  // bottom of the list
  scrollTo(wrap, 1e9); await wait(40);
  const last = HD.HERO_LIST.length;
  assert.ok(find(c, '.hx-card').length > 0 && find(c, '.hx-card').length <= 60);
  // a card far down opens the hero detail with the filtered list for prev/next
  const far = find(c, '.hx-card')[0]; assert.ok(far._i > 1500, 'far card ' + far._i); far.click();
  assert.equal(globalThis.__went[0], 'hero');
  assert.equal(globalThis.__went[1].list.length, last);
  assert.equal(globalThis.__went[1].list[far._i], far._id);
  assert.equal(globalThis.__went[1].list[0], ids0[0]);
  scr.unmount();
});

test('lazy portraits fill in after a few frames', async () => {
  P.newGame();
  const { c, scr } = mountCollection();
  await wait(250);
  const pors = find(c, '.hx-card-por');
  assert.ok(pors.length > 0);
  const done = pors.filter(p => !p.classList.contains('ph') && (p.innerHTML || p.children.some(k => k.tagName === 'img')));
  assert.equal(done.length, pors.length, 'all visible portraits drawn');
  scr.unmount();
});

test('search box (debounced) uses the registry search', async () => {
  P.newGame();
  const { c, scr, input } = mountCollection();
  typeSearch(input, 'zzqxw yokboyle');
  assert.equal(countOf(c), N, 'debounced: not applied immediately');
  await wait(DEB);
  assert.equal(countOf(c), 0);
  assert.equal(find(c, '.hx-card').length, 0);
  assert.ok(!c.querySelector('.hx-empty').classList.contains('hx-hide'), 'empty message');
  const g = HD.HERO.g0777;
  typeSearch(input, g.name); await wait(DEB);
  const n = countOf(c);
  assert.ok(n >= 1 && n < N, 'name search ' + n);
  assert.equal(n, HD.searchHeroes({ q: g.name }).total);
  assert.ok(cardIds(c).includes('g0777'), 'searched hero visible');
  // Turkish folding: lower-case search finds the same hero
  typeSearch(input, g.name.toLocaleLowerCase('tr')); await wait(DEB);
  assert.ok(cardIds(c).includes('g0777'));
  c.querySelector('.hx-sclear').click();
  assert.equal(countOf(c), N);
  scr.unmount();
});

test('filter chips: class, rarity, element, role, faction, owned/locked', async () => {
  P.newGame();
  const { c, scr } = mountCollection();
  // class row is always visible: 1 "Tüm Sınıflar" + 12 classes
  const clsChips = find(c.querySelector('.hx-clsrow'), '.hx-chip');
  assert.equal(clsChips.length, 13);
  byText(c.querySelector('.hx-clsrow'), '.hx-chip', /^Kozmik$/).click();
  assert.equal(countOf(c), HD.heroesByClass('kozmik').length);
  assert.ok(cardIds(c).every(id => HD.HERO[id].cls === 'kozmik'), 'only kozmik cards');
  // open the filter panel → rarity 6
  c.querySelector('.hx-ftoggle').click();
  assert.ok(!c.querySelector('.hx-fpanel').classList.contains('hx-hide'));
  const rows = find(c, '.hx-frow');
  const rowOf = (label) => rows.find(r => r.children[0].textContent === label) || find(c, '.hx-frow').find(r => r.children[0].textContent === label);
  byText(rowOf('Nadirlik'), '.hx-chip', /Kozmik/).click();
  const want = HD.HERO_LIST.filter(x => x.cls === 'kozmik' && x.rarity === 6).length;
  assert.equal(countOf(c), want);
  assert.ok(c.querySelector('.hx-fcount').textContent === '1', 'active filter badge');
  // element on top (AND)
  byText(find(c, '.hx-frow').find(r => r.children[0].textContent === 'Element'), '.hx-chip', /Ateş/).click();
  assert.equal(countOf(c), HD.HERO_LIST.filter(x => x.cls === 'kozmik' && x.rarity === 6 && x.element === 'fire').length);
  // tapping an active chip clears it
  byText(find(c, '.hx-frow').find(r => r.children[0].textContent === 'Element'), '.hx-chip', /Ateş/).click();
  assert.equal(countOf(c), want);
  c.querySelector('.hx-freset').click();
  assert.equal(countOf(c), N);
  c.querySelector('.hx-ftoggle').click(); // panel stays open state toggled
  if (c.querySelector('.hx-fpanel').classList.contains('hx-hide')) c.querySelector('.hx-ftoggle').click();
  const fr = (l) => find(c, '.hx-frow').find(r => r.children[0].textContent === l);
  byText(fr('Rol'), '.hx-chip', /Tank/).click();
  assert.equal(countOf(c), HD.HERO_LIST.filter(x => x.role === 'tank').length);
  byText(fr('Rol'), '.hx-chip', /^Tümü$/).click();
  const facChip = find(fr('Hizip'), '.hx-chip')[1];
  assert.ok(facChip);
  facChip.click();
  const facCount = countOf(c);
  const fac = HD.HERO_LIST.find(x => cardIds(c).includes(x.id))?.faction;
  assert.ok(facCount > 0 && facCount < N);
  assert.equal(facCount, HD.HERO_LIST.filter(x => x.faction === fac).length);
  byText(fr('Hizip'), '.hx-chip', /^Tümü$/).click();
  byText(fr('Durum'), '.hx-chip', /^Açık$/).click();
  assert.equal(countOf(c), Object.values(S().heroes).filter(x => x.unlocked).length);
  assert.ok(find(c, '.hx-card').every(n => !n.className.includes('hx-locked')));
  byText(fr('Durum'), '.hx-chip', /^Kilitli$/).click();
  assert.equal(countOf(c), N - Object.values(S().heroes).filter(x => x.unlocked).length);
  assert.ok(find(c, '.hx-card').every(n => n.className.includes('hx-locked')));
  c.querySelector('.hx-freset').click();
  scr.unmount();
});

test('sort buttons + params preset + scroll restore', async () => {
  P.newGame();
  const { c, scr, wrap } = mountCollection({ sort: 'nadirlik', cls: 'hiz' });
  assert.equal(countOf(c), HD.heroesByClass('hiz').length);
  const ids = cardIds(c).filter(id => !S().heroes[id]?.unlocked);
  for (let i = 1; i < ids.length; i++) assert.ok(HD.HERO[ids[i - 1]].rarity >= HD.HERO[ids[i]].rarity, 'rarity desc');
  c.querySelector('.hx-sort').children.find(b => b.textContent === 'Ad').click();
  const n2 = cardIds(c).filter(id => !S().heroes[id]?.unlocked).map(id => HD.HERO[id].name);
  for (let i = 1; i < n2.length; i++) assert.ok(n2[i - 1].localeCompare(n2[i], 'tr') <= 0, 'name asc ' + n2[i - 1] + ' / ' + n2[i]);
  scrollTo(wrap, 600); await wait(30);
  find(c, '.hx-card')[2].click(); // remembers scroll
  scr.unmount();
  const again = mountCollection({});
  await wait(40);
  assert.equal(again.wrap.scrollTop, 600, 'scroll restored');
  assert.equal(countOf(again.c), HD.heroesByClass('hiz').length, 'filters kept between visits');
  again.c.querySelector('.hx-freset').click();
  again.scr.unmount();
});

test('hero detail v2: class/element/trait, style, voice, prev/next in filtered list', async () => {
  P.newGame();
  const id = 'g0042', hero = HD.HERO[id];
  P.addShards(id, 999); assert.ok(P.unlock(id));
  const list = ['g0041', id, 'g0043'];
  const c = new Node_('div'); const scr = shell.screens.get('hero');
  scr.mount(c, { id, list });
  const tags = c.querySelector('.hx-tags').textContent;
  assert.ok(tags.includes(HD.CLASSES[hero.cls].name), 'class tag');
  assert.ok(tags.includes(HD.ELEMENT_NAMES[hero.element]), 'element tag');
  assert.ok(c.querySelector('.hx-trait').textContent.length > 10);
  assert.equal(c.querySelector('.hx-pager').textContent, '2 / 3');
  // voice preview
  c.querySelector('.hx-voice').click();
  assert.equal(vo.said.length, 1);
  assert.equal(vo.said[0][0], hero);
  assert.ok(typeof vo.said[0][1] === 'string' && vo.said[0][1].length > 3);
  assert.ok(c.querySelector('.hx-say'), 'subtitle bubble');
  // skills tab: style section + v2 skill descs with numbers
  const tabs = () => c.querySelector('.hx-tabs').children;
  byText(c.querySelector('.hx-tabs'), '.nl-tab', /^Yetenekler/).click();
  const st = c.querySelector('.hx-style').textContent;
  assert.ok(/Ağır Saldırı/.test(st) && /Hava Saldırısı/.test(st) && /Uçuş/.test(st), st);
  assert.equal(find(c, '.hx-skill').length, 4);
  assert.ok(/\d/.test(find(c, '.hx-skill')[0].querySelector('.hx-skdesc').textContent), 'numbers in desc');
  // next within the filtered list
  c.querySelector('.hx-arrow.r').click();
  assert.equal(c.querySelector('.hx-name').textContent, HD.HERO.g0043.name);
  assert.equal(c.querySelector('.hx-pager').textContent, '3 / 3');
  c.querySelector('.hx-arrow.r').click();
  assert.equal(c.querySelector('.hx-name').textContent, HD.HERO.g0041.name);
  scr.unmount();
});

test('hero detail v2 tabs: talents, mastery, power, sources', async () => {
  P.newGame();
  const id = 'g1234';
  P.addShards(id, 9999); assert.ok(P.unlock(id));
  S().gold = 9e6; S().inventory.items.bio_cip = 99999;
  while ((S().heroes[id].level || 1) < Math.min(30, P.maxLevel(id))) if (!P.levelUp(id, 10)) break;
  const c = new Node_('div'); const scr = shell.screens.get('hero');
  scr.mount(c, { id, tab: 'agac' });
  // talent graph: 3 branches × 6 nodes
  assert.equal(find(c, '.hx-tcol').length, 3);
  assert.equal(find(c, '.hx-tnode').length, 18);
  assert.ok(!/yüklenemedi/.test(c.querySelector('.hx-tabbody').textContent));
  const pts0 = num(c.querySelector('.hx-tpts').children[1].textContent);
  assert.ok(pts0 >= 1, 'has talent points at level ' + S().heroes[id].level + ': ' + pts0);
  const can = find(c, '.hx-tnode').find(n => n.className.includes(' can'));
  assert.ok(can, 'a learnable node is highlighted');
  can.click();
  assert.ok(c.querySelector('.hx-tnode.sel'));
  const learnBtn = byText(c.querySelector('.hx-tsel'), '.nl-btn', /Öğren/);
  if (typeof P.learnTalent === 'function') {
    const p0 = P.power(id);
    learnBtn.click(); await wait(0);
    assert.ok(find(c, '.hx-tnode.on').length === 1, 'node learned');
    assert.ok(P.power(id) >= p0);
    if (typeof P.resetTalents === 'function') {
      byText(c, '.nl-btn', /Ağacı Sıfırla/).click(); await wait(5);
      assert.equal(find(c, '.hx-tnode.on').length, 0, 'reset');
    }
  } else assert.ok(learnBtn.classList.contains('is-off'), 'honest: blocked while progression lacks learnTalent');
  const tab = (re) => byText(c.querySelector('.hx-tabs'), '.nl-tab', re);
  // mastery
  tab(/^Ustalık/).click();
  assert.equal(find(c, '.hx-mpip').length, 10);
  assert.ok(find(c, '.hx-mrow').length >= 5, 'reward rows');
  // power breakdown: rows add up to the hero's power
  tab(/^Güç/).click();
  const rows = find(c, '.hx-prow');
  assert.ok(rows.length >= 5);
  const sum = rows.reduce((s, r) => s + num(r.querySelector('.v').textContent), 0);
  assert.equal(sum, P.power(id));
  // sources
  tab(/^Kaynaklar/).click();
  assert.ok(c.querySelector('.hx-srcs').children.length >= 1);
  scr.unmount();
  // locked hero: sources first, unlock box, read-only tree
  const lockedId = HD.HERO_LIST.find(x => x.gen && !S().heroes[x.id]?.unlocked).id;
  const c2 = new Node_('div'); scr.mount(c2, { id: lockedId });
  assert.ok(c2.querySelector('.hx-unlock'));
  assert.ok(c2.querySelector('.hx-srcs').children.length >= 1, 'locked hero opens on Kaynaklar');
  byText(c2.querySelector('.hx-tabs'), '.nl-tab', /^Yetenek Ağacı/).click();
  assert.equal(find(c2, '.hx-tnode').length, 18);
  assert.ok(!byText(c2, '.nl-btn', /^Öğren$/), 'no learn button on a locked hero');
  scr.unmount();
});
