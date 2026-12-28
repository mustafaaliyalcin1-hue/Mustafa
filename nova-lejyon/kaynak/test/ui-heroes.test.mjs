// node --test test/ui-heroes.test.mjs
// Bundles src/ui/heroes.js (+costumes.js) with esbuild, stubbing shell/showcase/audio (and any module that doesn't exist yet),
// runs it against a tiny fake DOM, and drives every screen/tab/button through the real progression.js.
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

const entry = `export * as heroes from './src/ui/heroes.js'; export * as costumes from './src/ui/costumes.js';
export * as shell from './src/ui/shell.js'; export * as sc from './src/ui/showcase.js'; export * as au from './src/audio/audio.js';
export * as P from './src/meta/progression.js'; export * as save from './src/core/save.js'; export * as HD from './src/data/heroes.js';`;

const out = path.join(os.tmpdir(), 'ui-heroes-bundle-' + process.pid + '.mjs');
await build({ stdin: { contents: entry, resolveDir: ROOT, loader: 'js' }, bundle: true, format: 'esm', platform: 'node', outfile: out, logLevel: 'error', plugins: [stubPlugin], loader: { '.css': 'text' } });
const M = await import(pathToFileURL(out).href);
const { shell, P, save, HD, sc, au } = M;
const S = () => save.getS();
const find = (root, cls) => root.querySelectorAll(cls);
const byText = (root, sel, re) => root.querySelectorAll(sel).find(n => re.test(n.textContent));
const tick = () => new Promise(r => setTimeout(r, 0));

test('screens registered', () => {
  for (const n of ['collection', 'hero', 'lab', 'costumes']) assert.ok(shell.screens.has(n), 'missing screen ' + n);
  assert.equal(typeof M.costumes.costumePanel, 'function');
  assert.ok(HD.HERO_LIST.length > 0, 'hero data loaded');
});

test('collection: grid, filters, unlock flow', () => {
  P.newGame();
  const c = new Node_('div');
  const scr = shell.screens.get('collection');
  scr.mount(c, {});
  // v2: the grid is virtualized — only the visible window of cards is in the DOM, the count shows the full total
  const cards = find(c, '.hx-card');
  assert.ok(cards.length > 0 && cards.length <= 60, 'virtualized window ' + cards.length);
  assert.ok(c.querySelector('.hx-cnum').textContent.includes('/ ' + HD.HERO_LIST.length.toLocaleString('de-DE')), c.querySelector('.hx-cnum').textContent);
  assert.ok(find(c, '.hx-locked').length > 0, 'some locked');
  // class chip filter
  const chip = find(c, '.hx-chip')[1]; chip.click();
  assert.ok(find(c, '.hx-card').every(n => n.className.includes('hx-card')));
  assert.ok(!c.querySelector('.hx-cnum').textContent.startsWith(HD.HERO_LIST.length.toLocaleString('de-DE') + ' '), 'filtered count');
  find(c, '.hx-chip')[0].click();
  // sort buttons
  for (const b of c.querySelector('.hx-sort').children) b.click();
  // make a locked hero unlockable
  const locked = HD.HERO_LIST.find(x => !S().heroes[x.id]?.unlocked);
  P.addShards(locked.id, 500);
  const openBtn = find(c, '.hx-open');
  assert.ok(openBtn.length >= 1, 'AÇ button shown');
  openBtn[0].click();
  assert.ok(Object.values(S().heroes).filter(h => h.unlocked).length >= 4, 'hero unlocked');
  assert.ok(c.querySelector('.hx-cele'), 'celebration overlay');
  assert.ok(au.played.includes('unlock'));
  byText(c, '.nl-btn', /Harika/).click();
  assert.ok(!c.querySelector('.hx-cele'));
  // tap card → hero screen
  find(c, '.hx-card')[0].click();
  assert.equal(globalThis.__went[0], 'hero');
  scr.unmount();
});

test('hero detail: level, star, tier, skills, gear, costume', async () => {
  P.newGame();
  const id = S().team[0];
  S().gold = 5e6; S().crystals = 5000;
  S().inventory.items.bio_cip = 9999; S().inventory.items.beceri_kitabi = 999; S().inventory.items.tier_cekirdek = 99;
  S().heroes[id].shards = 500;
  const c = new Node_('div');
  const scr = shell.screens.get('hero');
  scr.mount(c, { id, tab: 'seviye' });
  assert.ok(sc.calls.some(x => x[0] === 'setMode' && x[1] === 'detail'));
  assert.ok(sc.calls.some(x => x[0] === 'setHero' && x[1] === id));
  const p0 = P.power(id);
  byText(c, '.nl-btn', /Seviye Atla/).click(); await tick();
  assert.equal(S().heroes[id].level, 2);
  byText(c, '.nl-btn', /\+\d+ Seviye/).click(); await tick();
  assert.ok(S().heroes[id].level >= 11, 'multi level ' + S().heroes[id].level);
  assert.ok(P.power(id) > p0);
  assert.ok(c.querySelector('.hx-stat.up'), 'stat up animation');
  const tabs = () => c.querySelector('.hx-tabs').children;
  // stars
  tabs()[1].click(); await tick();
  const st0 = S().heroes[id].stars;
  byText(c, '.nl-btn', /Yıldıza Yükselt/).click(); await tick();
  assert.equal(S().heroes[id].stars, st0 + 1);
  // tier: locked until cap
  tabs()[2].click(); await tick();
  assert.ok(byText(c, '.nl-btn', /Tier-2/).classList.contains('is-off'));
  while (S().heroes[id].level < P.maxLevel(id)) if (!P.levelUp(id, 80)) break;
  await tick();
  assert.ok(!byText(c, '.nl-btn', /Tier-2/).classList.contains('is-off'), 'tier unlocked at cap');
  byText(c, '.nl-btn', /Tier-2/).click(); await tick();
  assert.equal(S().heroes[id].tier, 2);
  // skills
  tabs()[3].click(); await tick();
  assert.equal(find(c, '.hx-skill').length, HD.HERO[id].skills.length);
  const lv0 = S().heroes[id].skills[0];
  find(c, '.hx-skill')[0].querySelector('.nl-btn').click(); await tick();
  assert.equal(S().heroes[id].skills[0], lv0 + 1);
  // gear
  tabs()[4].click(); await tick();
  const g = S().inventory.gear[0]; const slot = P.GEAR_DEFS[g.id].slot;
  const slotIdx = P.GEAR_SLOTS.indexOf(slot);
  find(c, '.hx-slot')[slotIdx].click(); await tick();
  if (S().heroes[id].gear[slot]) { byText(c, '.nl-btn', /Çıkar/).click(); await tick(); }
  assert.equal(S().heroes[id].gear[slot], null);
  byText(c, '.nl-btn', /^Tak$|Al ve Tak/).click(); await tick();
  assert.equal(S().heroes[id].gear[slot], g.uid);
  assert.ok(c.querySelector('.hx-gear.mine'), 'equipped marker');
  // costume
  tabs()[5].click(); await tick();
  const cos = HD.HERO[id].costumes[1];
  if (cos) {
    byText(c, '.nl-btn', /Dene/).click(); await tick();
    const buy = byText(c, '.nl-btn', /Satın Al/); buy.click();
    await new Promise(r => setTimeout(r, 5));
    assert.ok(S().heroes[id].costumes.includes(cos.id), 'bought');
    byText(c, '.nl-btn', /^Giy$/).click(); await tick();
    assert.equal(S().heroes[id].costume, cos.id);
  }
  // prev/next
  const before = c.querySelector('.hx-name').textContent;
  c.querySelector('.hx-arrow.r')?.click(); await tick();
  if (S().team.length > 1) assert.notEqual(c.querySelector('.hx-name').textContent, before);
  // locked hero detail shows unlock box
  scr.unmount();
  const locked = HD.HERO_LIST.find(x => !S().heroes[x.id]?.unlocked);
  const c2 = new Node_('div'); scr.mount(c2, { id: locked.id });
  assert.ok(c2.querySelector('.hx-unlock'));
  assert.ok(byText(c2, '.nl-btn', /KAHRAMANI AÇ/).classList.contains('is-off'));
  scr.unmount();
});

test('lab + costume store', async () => {
  P.newGame(); S().crystals = 5000;
  const c = new Node_('div');
  const lab = shell.screens.get('lab'); lab.mount(c, {});
  assert.equal(find(c, '.hx-labrow').length, Object.values(S().heroes).filter(h => h.unlocked).length);
  find(c, '.hx-labrow')[0].click();
  assert.equal(globalThis.__went[0], 'hero'); assert.equal(globalThis.__went[1].tab, 'seviye');
  lab.unmount();
  const st = shell.screens.get('costumes'); const c2 = new Node_('div');
  st.mount(c2, {});
  const cells = find(c2, '.cx-cell'); assert.ok(cells.length > 0);
  assert.ok(c2.querySelector('.cx-banner'));
  // filters
  for (const b of c2.querySelector('.cx-filters').children) b.click();
  c2.querySelector('.cx-filters').children[0].click();
  // buy a costume of an unlocked hero
  const id = S().team[0]; const cos = HD.HERO[id].costumes[1];
  if (cos) {
    const cell = find(c2, '.cx-cell').find(n => n.textContent.includes(cos.name) && n.textContent.includes(HD.HERO[id].name));
    cell.click();
    assert.ok(c2.querySelector('.cx-sel'));
    cell.querySelector('.nl-btn').click();
    await new Promise(r => setTimeout(r, 5));
    assert.ok(S().heroes[id].costumes.includes(cos.id));
  }
  // locked hero's costume: previewable, purchase blocked
  const locked = HD.HERO_LIST.find(x => !S().heroes[x.id]?.unlocked && x.costumes.length > 1);
  if (locked) {
    const cell = find(c2, '.cx-cell').find(n => n.textContent.includes('Kahraman kilitli'));
    assert.ok(cell); cell.click();
    assert.ok(sc.calls.at(-1)[0] === 'setHero');
    cell.querySelector('.nl-btn').click();
    assert.ok(shell.toasts.at(-1).includes('kilitli'));
  }
  st.unmount();
  fs.rmSync(out, { force: true });
});
