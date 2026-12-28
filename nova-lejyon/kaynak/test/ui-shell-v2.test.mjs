// node --test test/ui-shell-v2.test.mjs — v2 home menu model (groups, locks, badges, featured heroes, presets) + lineup showcase, headless.
import { register } from 'node:module';
import test from 'node:test';
import assert from 'node:assert/strict';

// Loader hook: any relative import that does not exist on disk resolves to an empty module (peers being written in parallel).
register('data:text/javascript,' + encodeURIComponent(`
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
export async function resolve(spec, ctx, next) {
  if ((spec.startsWith('./') || spec.startsWith('../')) && ctx.parentURL?.startsWith('file:')) {
    const u = new URL(spec, ctx.parentURL);
    if (!existsSync(fileURLToPath(u))) return { url: 'data:text/javascript,export%20%7B%7D', shortCircuit: true };
  }
  return next(spec, ctx);
}`), import.meta.url);

const shell = await import('../src/ui/shell.js');
const { showcase, _tick, pickAt } = await import('../src/ui/showcase.js');
const { getS } = await import('../src/core/save.js');
const { R } = await import('../src/core/render.js');
const HD = await import('../src/data/heroes.js');
const quietWarn = console.warn; console.warn = () => {}; // model parts by other agents may warn while in progress

test('grouped navigation: 4 categories with the v2 entries', () => {
  const g = shell.NAV_GROUPS;
  assert.deepEqual(g.map(x => x.name), ['Savaş', 'Koleksiyon', 'Gelişim', 'Diğer']);
  const ids = (gid) => g.find(x => x.id === gid).entries.map(e => e.id);
  assert.deepEqual(ids('savas'), ['story', 'explore', 'worldboss', 'tower', 'arena', 'multiverse', 'events', 'daily']);
  assert.deepEqual(ids('koleksiyon'), ['collection', 'costumes', 'summon']);
  assert.deepEqual(ids('gelisim'), ['lab', 'inventory']);
  assert.deepEqual(ids('diger'), ['missions', 'achievements', 'shop', 'settings']);
  const all = g.flatMap(x => x.entries);
  for (const e of all) { assert.ok(e.name && e.icon && shell.ICONS[e.icon], 'icon ' + e.id); assert.ok(e.screen || e.action, e.id); }
  for (const x of g) assert.ok(shell.ICONS[x.icon], 'group icon ' + x.id);
  const story = all.find(e => e.id === 'story');
  // Hikâye prefers the v2 saga screen, falls back to the v1 story screen; unregistered screens hide their entry
  assert.equal(shell.entryScreen(story), null);
  shell.registerScreen('story', { mount() {} });
  assert.equal(shell.entryScreen(story), 'story');
  shell.registerScreen('sagas', { mount() {} });
  assert.equal(shell.entryScreen(story), 'sagas');
  assert.equal(shell.entryScreen(all.find(e => e.id === 'explore')), null);
  assert.equal(shell.entryScreen(all.find(e => e.id === 'settings')), null); // action entry
});

test('lock rules: v1 fallback, then modes.js modeUnlocked when it lists the mode', () => {
  getS().story = { cleared: {} };
  assert.equal(shell.entryLock('story'), null);
  assert.match(shell.entryLock('worldboss'), /1-8/);
  assert.equal(shell.entryLock('collection'), null);
  for (let c = 1; c <= 1; c++) for (let s = 1; s <= 8; s++) getS().story.cleared[`${c}-${s}`] = 3;
  assert.equal(shell.entryLock('worldboss'), null);
  assert.match(shell.entryLock('multiverse'), /2-4/);
  shell.peers.MD = { MODES: [{ id: 'story', req: null }, { id: 'worldboss', req: '1-8' }, { id: 'explore', screen: 'explore', req: '1-3' }],
    modeUnlocked: (id) => id !== 'explore', modeLockText: (id) => `kilit:${id}` };
  assert.equal(shell.entryLock('worldboss'), null);
  assert.equal(shell.entryLock('explore'), 'kilit:explore');
  assert.equal(shell.entryLock('multiverse'), null, 'modes.js does not list it → its own screen decides');
  shell.peers.MD = null;
});

test('badges: achievements claimable, new weekly event, group dots', () => {
  shell.registerScreen('achievements', { mount() {} });
  shell.registerScreen('events', { mount() {} });
  shell.peers.ACH = { claimableCount: () => 0 };
  shell.peers.EV = { currentEvent: () => ({ id: 'evT', name: 'Test Haftası' }) };
  getS().flags = {};
  let b = shell.navBadges();
  assert.equal(b.achievements, false);
  assert.equal(b.events, true);
  assert.equal(b.groups.savas, true);
  shell.peers.ACH = { claimableCount: () => 3 };
  getS().flags.seenEvent = 'evT';
  b = shell.navBadges();
  assert.equal(b.achievements, true);
  assert.equal(b.events, false);
  assert.equal(b.groups.diger, true);
  shell.peers.ACH = { claimableCount: () => { throw new Error('boom'); } };
  assert.equal(shell.navBadges().achievements, false, 'peer errors never break the menu');
});

test('featured heroes: weekly, deterministic, rarity ≥ 4, never the team', () => {
  shell.peers.EV = { currentEvent: () => ({ id: 'evT', name: 'x', cls: 'hiz' }) };
  const team = ['vektor', 'buzkiran', 'sancak'];
  const a = shell.featuredIds(4, team), b = shell.featuredIds(4, team);
  assert.equal(a.length, 4);
  assert.deepEqual(a, b);
  for (const id of a) { assert.ok(HD.HERO[id], id); assert.ok(!team.includes(id)); assert.ok((HD.HERO[id].rarity || 0) >= 4, id); }
  assert.ok(a.some(id => HD.HERO[id].cls === 'hiz'), 'event class gets a spot');
  assert.match(shell.isoWeekKey(new Date(2026, 11, 28)), /^2026-W53$/);
  assert.match(shell.isoWeekKey(new Date(2027, 0, 4)), /^2027-W01$/);
});

test('graphics preset: goes through R.setPreset (render v2) and reaches the showcase', () => {
  assert.ok(['medium', 'high', 'low'].includes(shell.resolvePreset('auto')));
  assert.equal(shell.resolvePreset('nope'), 'high');
  assert.equal(shell.resolvePreset('ultra'), 'ultra');
  const real = R.setPreset, calls = [];
  R.setPreset = (p) => { calls.push(p); return p === 'auto' ? 'medium' : p; };
  try {
    assert.equal(shell.applyPreset('ultra'), 'ultra');
    assert.equal(showcase.preset, 'ultra');
    assert.equal(shell.applyPreset('auto'), 'medium', 'auto is resolved by the renderer');
    assert.deepEqual(calls, ['ultra', 'auto']);
    assert.equal(showcase.preset, 'medium');
  } finally { R.setPreset = real; }
  if (typeof real === 'function') { // real render.js v2 (headless): preset + quality follow
    assert.equal(shell.applyPreset('low'), 'low');
    assert.equal(R.quality, 'low');
  }
  shell.applyPreset('high');
  assert.equal(showcase.preset, 'high');
});

test('home lineup showcase: team + featured, dolly visits every pad, presets, detail hand-off', () => {
  const t0 = Date.now();
  showcase.init();
  showcase.setQuality('high');
  const seen = new Set();
  const off = showcase.onFocus((id) => { if (id) seen.add(id); });
  showcase.setMode('home');
  const team = ['vektor', 'buzkiran', 'sancak'];
  const feat = shell.featuredIds(4, team);
  showcase.setLineup([...team.map(id => ({ id, role: 'team' })), ...feat.map(id => ({ id, role: 'featured' }))]);
  assert.equal(showcase.view, 'lineup');
  assert.equal(showcase.heroes.length, 7);
  assert.deepEqual(showcase.lineup, [...team, ...feat]);
  const ms = showcase.intro();
  assert.ok(ms >= 2000 && ms <= 6000);
  for (let i = 0; i < 30 * 70; i++) _tick(1 / 30);
  for (const id of [...team, ...feat]) assert.ok(seen.has(id), 'camera visited ' + id);
  showcase.focus('sancak');
  for (let i = 0; i < 60; i++) _tick(1 / 30);
  assert.equal(showcase.focused, 'sancak');
  assert.equal(typeof pickAt(640, 360), typeof pickAt(640, 360)); // runs headless without throwing
  // same list again → rigs kept (no rebuild); changed costume of one hero → only that pad swaps
  const before = showcase.heroes.join();
  showcase.setLineup([...team, ...feat]);
  assert.equal(showcase.heroes.join(), before);
  showcase.setQuality('low');
  for (let i = 0; i < 30; i++) _tick(1 / 30);
  assert.equal(showcase.heroes.length, 3, 'low preset keeps only the team');
  showcase.setQuality('medium');
  for (let i = 0; i < 30; i++) _tick(1 / 30);
  assert.equal(showcase.heroes.length, 5);
  // detail screens get the focused hero on the turntable automatically
  showcase.setMode('detail');
  for (let i = 0; i < 30; i++) _tick(1 / 30);
  assert.equal(showcase.view, 'turntable');
  assert.deepEqual(showcase.heroes, ['sancak']);
  showcase.setHero('vektor'); for (let i = 0; i < 20; i++) _tick(1 / 30);
  showcase.setMode('home'); showcase.setLineup(team);
  for (let i = 0; i < 90; i++) _tick(1 / 30);
  assert.equal(showcase.view, 'lineup');
  assert.equal(showcase.heroes.length, 3);
  off();
  const c = showcase.camera;
  assert.ok([c.position.x, c.position.y, c.position.z, c.filmOffset].every(Number.isFinite), 'camera finite');
  let nan = false; showcase.scene.traverse(o => { if (![o.position.x, o.position.y, o.rotation.y, o.scale.x].every(Number.isFinite)) nan = true; });
  assert.ok(!nan, 'no NaN transforms');
  assert.ok(Date.now() - t0 < 30000, 'fast enough');
  console.warn = quietWarn;
});
