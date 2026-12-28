// node --test test/ui-meta-v2.test.mjs — v2 features of src/ui/meta.js (agent ui-meta-v2):
// pickTeam for 2033 heroes (virtualized, filters, requirements, synergy), showResults v2 extras,
// shop (tickets, class chests, rotating deals), inventory (tickets, class chests, titles).
import test from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

// ------------------------------------------------------------ minimal DOM (same shape as ui-meta.test.mjs + inputs)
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
  addEventListener(n, f) { (this.listeners[n] ||= []).push(f); }, removeEventListener(n, f) { this.listeners[n] = (this.listeners[n] || []).filter(x => x !== f); },
  getElementById: () => null, querySelector: () => null, querySelectorAll: () => [] };
doc.body = new Node_('body'); doc.head = new Node_('head');
globalThis.document = doc;
globalThis.window = { confirm: () => true, addEventListener() {}, removeEventListener() {} };
const localMap = new Map();
globalThis.localStorage = { getItem: k => localMap.get(k) ?? null, setItem: (k, v) => localMap.set(k, String(v)), removeItem: k => localMap.delete(k) };

const all = (n, out = []) => { out.push(n); n.children.forEach(c => all(c, out)); return out; };
const findBtn = (root, text) => all(root).find(n => n.tagName === 'button' && n.textContent.includes(text));
const byClass = (root, c) => all(root).filter(n => (' ' + n.className + ' ').includes(' ' + c + ' '));
const tick = (ms = 0) => new Promise(r => setTimeout(r, ms));
const top = () => doc.body.children.at(-1);
const clear = () => { for (const n of [...doc.body.children]) n.remove(); };

// ------------------------------------------------------------ bundle (shell/portraits stubbed for every importer)
const root = resolve('.');
const stubs = {
  'shell.js': `export const screens = globalThis.__screens = new Map();
    export function registerScreen(n, d) { screens.set(n, d); }
    export const toasts = globalThis.__toasts = []; export function toast(t) { toasts.push(t); }
    export function go(n, p) { globalThis.__went = n; globalThis.__wentP = p; }
    export async function confirm() { return true; }
    export function modal() { return () => {}; }
    export async function rewardPopup(r) { globalThis.__lastRw = r; }`,
  'portraits.js': `export const portrait = (id) => '<svg data-h="' + id + '"></svg>'; export const itemIcon = (id) => '<svg data-i="' + id + '"></svg>';`,
};
const out = mkdtempSync(join(tmpdir(), 'uimeta2-'));
const file = join(out, 'meta2.bundle.mjs');
await build({
  stdin: { contents: `export * from ${JSON.stringify(join(root, 'src/ui/meta.js'))};
    export * as P from ${JSON.stringify(join(root, 'src/meta/progression.js'))};
    export * as HR from ${JSON.stringify(join(root, 'src/data/heroes.js'))};
    export { reactionLog } from ${JSON.stringify(join(root, 'src/combat/elements.js'))};
    export { emit } from ${JSON.stringify(join(root, 'src/core/events.js'))};
    export { getS } from ${JSON.stringify(join(root, 'src/core/save.js'))};`, resolveDir: root, loader: 'js' },
  bundle: true, format: 'esm', platform: 'node', outfile: file, logLevel: 'silent',
  plugins: [{ name: 'stub', setup(b) {
    b.onResolve({ filter: /\/(shell|portraits)\.js$/ }, a => (/src[\\/]/.test(a.importer) ? { path: a.path.split('/').pop(), namespace: 'stub' } : null));
    b.onLoad({ filter: /.*/, namespace: 'stub' }, a => ({ contents: stubs[a.path], loader: 'js' }));
  } }],
});
const M = await import(pathToFileURL(file).href);
const { P, HR } = M;
P.newGame();
const S = () => M.getS();

// unlock a big part of the roster: 300 heroes incl. generated ones from several classes
const ALL = HR.HERO_LIST.map(d => d.id);
const OWN = ALL.slice(0, 300);
for (const id of OWN) { const hs = P.ensureHero ? P.ensureHero(id) : (S().heroes[id] ||= {}); hs.unlocked = true; hs.level ||= 1; hs.stars ||= 1; }

test('v2 exports', () => {
  for (const n of ['pickTeam', 'showResults', 'checkRequirements', 'comboGrade', 'resultExtras', 'dailyDeals', 'classChestRoll'])
    assert.equal(typeof M[n], 'function', n);
  assert.ok(Array.isArray(M.SHOP_TICKETS) && M.SHOP_TICKETS.length >= 2);
  assert.ok(M.SHOP_TICKETS.every(t => t.price.crystals || t.price.gold), 'tickets cost in-game currency only');
  assert.ok(!/(₺|\$|€|TL\b|gerçek para)/.test(M.CSS));
});

test('checkRequirements: heroes, class, power, team size with Turkish reasons', () => {
  const owned = new Set(['a', 'b']);
  const hero = HR.HERO_LIST.find(d => d.cls === 'kozmik');
  let r = M.checkRequirements([], {}, { owned });
  assert.equal(r.ok, false); assert.match(r.reasons[0], /kahraman seç/);
  r = M.checkRequirements([hero.id], { heroes: [hero.id] }, { owned: new Set([hero.id]) });
  assert.equal(r.ok, true);
  r = M.checkRequirements(['x'], { heroes: [hero.id] }, { owned: new Set(['x']) });
  assert.equal(r.ok, false); assert.match(r.reasons.join(' '), /henüz açılmadı/);
  r = M.checkRequirements(['x'], { cls: ['kozmik'] }, { owned });
  assert.equal(r.ok, false); assert.match(r.reasons.join(' '), /Kozmik/);
  r = M.checkRequirements([hero.id], { cls: 'kozmik', minPower: 999999999 }, { owned, power: 5 });
  assert.equal(r.ok, false); assert.match(r.reasons.join(' '), /Takım gücü en az/);
  assert.deepEqual(r.checks.map(c => c.ok), [true, false]);
  r = M.checkRequirements(['a', 'b'], { teamSize: 3 }, { owned });
  assert.equal(r.ok, false); assert.match(r.reasons[0], /tam 3/);
});

test('pickTeam: virtualized list of owned heroes, search, class filter, synergy preview', async () => {
  S().team = [];
  const p = M.pickTeam({ mode: 'story' });
  await tick(5);
  const ov = top();
  const cards = byClass(ov, 'nm-hero');
  assert.ok(cards.length > 0, 'cards rendered');
  assert.ok(cards.length < 120, `virtualized: ${cards.length} cards in DOM for ${OWN.length} owned heroes`);
  assert.match(ov.textContent, new RegExp(`${OWN.length} / ${OWN.length} kahraman`));
  assert.ok(ov.textContent.includes('Sinerji'), 'synergy box');
  // search by a hero name
  const target = HR.HERO[OWN[150]];
  const search = all(ov).find(n => n.tagName === 'input');
  search.value = target.name; search.dispatch('input');
  await tick(200);
  const names = byClass(ov, 'nm-hero').map(c => c.textContent);
  assert.ok(names.some(t => t.includes(target.name)), 'search finds hero');
  assert.ok(names.length <= 5, 'search narrows list');
  search.value = ''; search.dispatch('input'); await tick(200);
  // class chip filter
  const cls = HR.HERO[OWN[200]].cls;
  const chip = all(ov).find(n => n.tagName === 'button' && n.className.includes('nm-ctab') && n.textContent === HR.CLASSES[cls].name);
  assert.ok(chip, 'class chip'); chip.click(); await tick(1);
  const expected = OWN.filter(id => HR.HERO[id].cls === cls).length;
  assert.match(ov.textContent, new RegExp(`${expected} / ${OWN.length} kahraman`));
  // select two same-class heroes → class synergy shows up
  findBtn(ov, 'Vazgeç').click(); assert.equal(await p, null);
  S().team = OWN.filter(id => HR.HERO[id].cls === cls).slice(0, 2);
  const p2 = M.pickTeam({});
  await tick(5);
  const syns = byClass(top(), 'nm-syn');
  assert.ok(syns.length >= 1, 'synergy chips for a same-class pair');
  findBtn(top(), 'Başla').click();
  assert.deepEqual(await p2, S().team);
  await tick(200); clear();
});

test('pickTeam: requirements highlight and block start until met', async () => {
  const kozmikOwned = OWN.filter(id => HR.HERO[id].cls === 'kozmik');
  const need = kozmikOwned.at(-1);
  S().team = OWN.filter(id => HR.HERO[id].cls !== 'kozmik').slice(0, 3);
  const p = M.pickTeam({ requires: { heroes: [need], teamSize: 2 } });
  await tick(5);
  const ov = top();
  // initial team broke the rules → auto-picked: required hero + 1
  assert.ok(ov.textContent.includes('GEREKLİ'), 'required hero tagged');
  assert.ok(ov.textContent.includes('Koşullar'), 'requirement chips');
  const start = findBtn(ov, 'Başla');
  assert.ok(!start.hasAttribute('disabled'), 'auto team satisfies requirements');
  // remove the required hero from slot 1 → blocked with reason
  byClass(ov, 'nm-slot').find(n => n.className.includes('full') && n.textContent.includes(HR.HERO[need].name)).click();
  assert.ok(start.hasAttribute('disabled'), 'start blocked');
  assert.match(ov.textContent, /takımda olmalı/);
  findBtn(ov, 'Otomatik').click();
  assert.ok(!start.hasAttribute('disabled'));
  start.click();
  const ids = await p;
  assert.equal(ids.length, 2); assert.ok(ids.includes(need));
  await tick(200); clear();
  // a required locked hero can never be met
  const locked = ALL.find(id => !S().heroes[id]?.unlocked);
  const p3 = M.pickTeam({ requires: { heroes: [locked] } });
  await tick(5);
  assert.ok(findBtn(top(), 'Başla').hasAttribute('disabled'));
  assert.match(top().textContent, /henüz açılmadı/);
  findBtn(top(), 'Vazgeç').click(); assert.equal(await p3, null);
  await tick(200); clear();
});

test('showResults v2: tracked skills/parries/reactions/achievements + grade + notes', async () => {
  const team = OWN.slice(0, 3);
  M.emit('battleStart', { config: { team }, team });
  if (P.addMasteryXp) P.addMasteryXp(team[0], 40);
  M.emit('heroUsedSkill', { heroId: team[0], skillId: 's1', ult: false, side: 'hero' });
  M.emit('heroUsedSkill', { heroId: team[0], skillId: 's4', ult: true, side: 'hero' });
  M.emit('parry', { side: 'hero' });
  M.reactionLog.push({ id: 'elektrosok', name: 'Elektroşok', srcUnit: { side: 'hero' } }, { id: 'elektrosok', name: 'Elektroşok', srcUnit: { side: 'hero' } },
    { id: 'buhar', name: 'Buhar Patlaması', srcUnit: { side: 'enemy' } });
  M.emit('achievementDone', { id: 'test_ach', name: 'Deneme Ustası', tier: 1 });
  M.emit('achievementDone', { id: 'test_ach', name: 'Deneme Ustası', tier: 1 }); // dedupe
  const res = { win: true, stars: 3, time: 60, kills: 20, damageDealt: 50000, heroHpLeft: [1, 0.8, 0.9], team };
  const X = M.resultExtras(res, { notes: 'Yeni görev açıldı: Kozmik Kapı' });
  assert.deepEqual(X.notes, ['Yeni görev açıldı: Kozmik Kapı']);
  assert.equal(X.reactions.count, 2, 'only hero-side reactions of this battle');
  assert.deepEqual(X.reactions.top[0], { name: 'Elektroşok', n: 2 });
  assert.equal(X.achievements.length, 1);
  assert.equal(X.counts.parries, 1); assert.equal(X.counts.ults, 1);
  assert.ok('SABCD'.includes(X.grade.grade)); assert.equal(X.grade.label, 'Stil Notu');
  const p = M.showResults(res, { gold: 100 }, { notes: ['Yeni görev açıldı: Kozmik Kapı'], next: true });
  await tick(5);
  const t = top().textContent;
  for (const s of ['ZAFER', 'Deneme Ustası', 'Element Reaksiyonları', 'Elektroşok ×2', 'Stil Notu', 'Yeni görev açıldı', 'Savuşturma'])
    assert.ok(t.includes(s), 'results shows ' + s);
  if (typeof P.mastery === 'function' && P.addMasteryXp) {
    assert.ok(t.includes('Ustalık Sv.'), 'mastery section');
    assert.equal(X.mastery.find(m => m.id === team[0])?.gained, 40, 'mastery xp gained this battle');
  }
  findBtn(top(), 'Sonraki').click();
  assert.equal(await p, 'next');
  // consumed: a later results screen without a new battle shows no stale extras
  const X2 = M.resultExtras({ win: true }, {});
  assert.equal(X2.achievements.length, 0); assert.equal(X2.reactions.count, 0);
  // explicit opts + combo grade from maxCombo
  const X3 = M.resultExtras({ win: true, maxCombo: 55 }, { mastery: { [team[0]]: 120 }, achievements: ['ilk_kan'], reactions: 4 });
  assert.equal(X3.grade.grade, 'S'); assert.equal(X3.grade.label, 'Kombo Notu');
  assert.equal(X3.mastery[0].gained, 120); assert.equal(X3.achievements[0].id, 'ilk_kan'); assert.equal(X3.reactions.count, 4);
  assert.equal(M.comboGrade({ win: false, maxCombo: 80 }).grade, 'B', 'a loss caps the grade');
  await tick(200); clear();
});

test('shop: summon tickets, class chests, rotating deals, summon link', async (t) => {
  const st = S(); st.crystals = 100000; st.gold = 1000000;
  const scr = globalThis.__screens.get('shop');
  const c = new Node_('div'); doc.body.appendChild(c);
  scr.mount(c, { tab: 'cagri' });
  t.after(() => { scr.unmount(); c.remove(); });
  const before = st.inventory.items.cagri_bileti || 0;
  const cr = st.crystals;
  findBtn(c, 'Satın Al').click(); await tick(10);
  assert.equal(st.inventory.items.cagri_bileti, before + 1, 'ticket granted');
  assert.equal(st.crystals, cr - M.SHOP_TICKETS[0].price.crystals, 'paid crystals');
  findBtn(c, 'Çağrı Kapısı').click(); assert.equal(globalThis.__went, 'summon');
  // class chests tab
  findBtn(c, 'Sınıf Sandıkları').click(); await tick(1);
  assert.equal(byClass(c, 'nm-offer').length, HR.CLASS_IDS.length, 'one chest per class');
  const shardsBefore = JSON.stringify(Object.fromEntries(Object.entries(st.heroes).map(([k, v]) => [k, v.shards])));
  globalThis.__lastRw = null;
  findBtn(c, 'Satın Al').click();
  await tick(2300);
  const rw = globalThis.__lastRw;
  assert.ok(rw && rw.shards && Object.keys(rw.shards).length, 'class chest gave shards');
  const cls0 = HR.CLASS_IDS[0];
  assert.ok(Object.keys(rw.shards).every(id => HR.HERO[id].cls === cls0), 'all shards from the chest class');
  assert.notEqual(JSON.stringify(Object.fromEntries(Object.entries(st.heroes).map(([k, v]) => [k, v.shards]))), shardsBefore);
  // daily deals
  findBtn(c, 'Günlük').click(); await tick(1);
  assert.ok(c.textContent.includes('Dönen Fırsatlar'));
  const d1 = M.dailyDeals('2026-1-1'), d2 = M.dailyDeals('2026-1-1');
  assert.deepEqual(d1.map(d => d.id), d2.map(d => d.id), 'deterministic per day');
  assert.equal(d1.length, 4); assert.equal(new Set(d1.map(d => d.id)).size, 4);
  const days = new Set(['2026-1-1', '2026-1-2', '2026-1-3', '2026-1-4', '2026-1-5'].map(k => M.dailyDeals(k).map(d => d.id).join()));
  assert.ok(days.size > 1, 'deals rotate');
  for (const d of d1) assert.ok((d.price.crystals || d.price.gold) < (d.was.crystals || d.was.gold), 'deal is a discount');
  await tick(200); clear();
});

test('classChestRoll + inventory: open class chest, tickets tab, titles tab', async () => {
  let seed = 7; const rng = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const r = M.classChestRoll('hiz', rng);
  assert.ok(r.gold > 0 && Object.keys(r.shards).length >= 1);
  assert.ok(Object.keys(r.shards).every(id => HR.HERO[id].cls === 'hiz'));
  const st = S();
  const mid = P.classChestId ? P.classChestId('mutant') : 'sandik_mutant';
  st.inventory.items[mid] = 1;
  if (P.grant && P.ownedTitles) P.grant({ title: 'Kozmik Gezgin' }); else st.titles = ['Kozmik Gezgin'];
  const scr = globalThis.__screens.get('inventory');
  const c = new Node_('div'); doc.body.appendChild(c);
  scr.mount(c, { tab: 'chests' });
  assert.ok(c.textContent.includes('Mutant'), 'class chest listed');
  globalThis.__lastRw = null;
  const mcard = byClass(c, 'nm-offer').find(n => n.textContent.includes('Mutant'));
  findBtn(mcard, 'Aç').click();
  await tick(2300);
  assert.ok(globalThis.__lastRw?.shards, 'class chest opened with shards');
  assert.ok(Object.keys(globalThis.__lastRw.shards).every(id => HR.HERO[id].cls === 'mutant'));
  assert.ok(!st.inventory.items[mid], 'chest consumed');
  findBtn(c, 'Bilet & Jeton').click(); await tick(1);
  assert.ok(c.textContent.includes('Çağrı Bileti') && c.textContent.includes('Etkinlik Jetonu'));
  findBtn(c, 'Çağrı Kapısı').click(); assert.equal(globalThis.__went, 'summon');
  findBtn(c, 'Unvanlar').click(); await tick(1);
  const exact = (txt) => all(c).find(n => n.tagName === 'button' && n.textContent.trim() === txt);
  if (exact('Kaldır')) { exact('Kaldır').click(); await tick(1); assert.ok(!c.textContent.includes('Kullanılıyor'), 'title removed'); }
  const useBtn = exact('Kullan');
  if (useBtn) { useBtn.click(); await tick(1); assert.ok(c.textContent.includes('Kullanılıyor'), 'title equipped'); assert.ok(c.textContent.includes('Kozmik Gezgin')); }
  else assert.ok(c.textContent.includes('unvanın yok'));
  scr.unmount(); c.remove(); await tick(50); clear();
});

test('pickTeam with all 2033 heroes owned opens fast and stays virtualized', async () => {
  for (const id of ALL) { const hs = P.ensureHero ? P.ensureHero(id) : (S().heroes[id] ||= {}); hs.unlocked = true; }
  const t0 = performance.now();
  const p = M.pickTeam({});
  const dt = performance.now() - t0;
  await tick(5);
  const n = byClass(top(), 'nm-hero').length;
  assert.ok(n < 120, 'cards in DOM: ' + n);
  const nf = String(ALL.length).replace(/\B(?=(\d{3})+(?!\d))/g, '.?'); assert.match(top().textContent, new RegExp(nf + ' / ' + nf));
  findBtn(top(), 'Vazgeç').click(); await p;
  console.log(`# pickTeam open with ${ALL.length} owned: ${dt.toFixed(0)} ms, ${n} cards`);
  assert.ok(dt < 4000);
  await tick(200); clear();
});
