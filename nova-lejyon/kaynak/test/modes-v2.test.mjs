// node --test test/modes-v2.test.mjs — v2 game modes (agent "modes-v2"): MODES/unlocks, explore screen data, v2 tower/world boss/
// arena/rifts/daily generators with the bigger roster, and headless battle sims of one stage of every mode with generated heroes.
import test from 'node:test';
import assert from 'node:assert/strict';

const quiet = (fn) => { const o = [console.log, console.warn, console.info]; console.log = console.warn = console.info = () => {}; try { return fn(); } finally { [console.log, console.warn, console.info] = o; } };
const D = await import('../src/data/story.js');
const M = await quiet(() => import('../src/modes/modes.js'));
const En = await import('../src/models/enemies.js');
const AR = await import('../src/models/arenaRegistry.js');
const P = await import('../src/meta/progression.js');
const HD = await import('../src/data/heroes.js');
const { getS } = await import('../src/core/save.js');
await new Promise(r => setTimeout(r, 20)); // enemies.js merges b2_* bosses lazily

const ARENAS = new Set(Object.keys(AR.ALL_ARENAS));
const ITEMS = new Set(Object.keys(P.ITEMS || {}));
const HEROES = new Set(HD.HERO_LIST.map(h => h.id));
const pool = (level, kind, faction) => En.enemiesForLevel(level, faction ? { kind, faction } : { kind });
const PO = { pool, classChestId: P.classChestId };

function checkWaves(waves, where) {
  assert.ok(Array.isArray(waves) && waves.length > 0, where + ': waves');
  for (const w of waves) {
    for (const e of w.enemies) {
      const d = En.enemyDef(e.id);
      assert.ok(d, `${where}: unknown enemy ${e.id}`);
      assert.notEqual(d.kind, 'boss', `${where}: boss in enemies ${e.id}`);
      assert.ok(e.count >= 1 && e.count <= 8, `${where}: count ${e.count}`);
      assert.ok(e.level >= 1 && e.level <= 120, `${where}: level ${e.level}`);
      if (D.isV2Enemy(e.id)) assert.ok(En.ENEMIES[e.alt] || D.ENEMY_TABLE[e.alt], `${where}: alt for ${e.id}`);
    }
    if (w.boss) { assert.equal(En.enemyDef(w.boss.id)?.kind, 'boss', `${where}: boss ${w.boss.id}`); assert.ok(w.boss.level <= 120); }
    const units = w.enemies.reduce((a, e) => a + e.count, 0) + (w.boss ? 1 : 0);
    assert.ok(units >= 1 && units <= 22, `${where}: units ${units}`);
  }
}
function checkRewards(rw, where) {
  for (const id of Object.keys(rw?.items || {})) assert.ok(ITEMS.has(id), `${where}: item ${id}`);
  for (const id of Object.keys(rw?.shards || {})) assert.ok(HEROES.has(id), `${where}: hero ${id}`);
}
const v2Count = (waves) => waves.reduce((a, w) => a + w.enemies.filter(e => D.isV2Enemy(e.id)).length + (w.boss && D.isV2Enemy(w.boss.id) ? 1 : 0), 0);

test('static enemy table mirrors models/enemies.js', () => {
  for (const [id, [kind, , fac]] of Object.entries(D.ENEMY_TABLE)) {
    const d = En.enemyDef(id); assert.ok(d, id); assert.equal(d.kind, kind, id); assert.equal(d.faction ?? null, fac, id);
  }
  for (const id of En.V2_ENEMY_IDS) assert.ok(D.ENEMY_TABLE[id], 'missing from table ' + id);
  for (const id of D.V2_ARENAS) assert.ok(ARENAS.has(id), id);
});

test('MODES: v1 + v2 entries, unlock rules, lock texts', () => {
  const ids = M.MODES.map(m => m.id);
  for (const id of ['story', 'daily', 'tower', 'worldboss', 'arena', 'multiverse', 'sagas', 'explore', 'events', 'summon', 'achievements']) assert.ok(ids.includes(id), id);
  const S = getS(); S.story.cleared = {};
  for (const id of ['story', 'sagas', 'summon', 'achievements']) assert.equal(M.modeUnlocked(id), true, id);
  for (const id of ['explore', 'events', 'tower']) { assert.equal(M.modeUnlocked(id), false, id); assert.match(M.modeLockText(id), /Hikâye 1-\d/); }
  S.story.cleared['1-4'] = 1;
  assert.equal(M.modeUnlocked('explore'), true);
  assert.equal(M.modeUnlocked('events'), false);
  S.story.cleared = {};
});

test('explore: 7 maps in order, lock by saga progress', () => {
  const maps = M.exploreMaps();
  assert.deepEqual(maps.map(m => m.id).slice(0, 7), M.EXPLORE_ORDER);
  const S = getS(); S.story.cleared = { '1-4': 3 };
  assert.equal(M.exploreMapOpen('metropol'), true);
  assert.equal(M.exploreMapOpen('yikik'), false);
  assert.match(M.exploreLockText('yikik'), /1-8/);
  S.story.cleared['1-8'] = 1;
  assert.equal(M.exploreMapOpen('yikik'), true);
  assert.equal(M.exploreMapOpen('kozmik_b'), false);
  S.story.cleared = {};
  assert.equal(M.exploreMapOpen('metropol'), false, 'mode itself locked before 1-4');
});

test('tower 1-500: v2 enemies, arenas, levels ≤120, class chests every 50 floors', () => {
  let v2 = 0, b2 = 0;
  for (let f = 1; f <= 500; f++) {
    const x = D.towerFloor2(f, PO);
    checkWaves(x.waves, 'kule ' + f);
    assert.ok(ARENAS.has(x.arena), 'arena ' + x.arena);
    assert.equal(x.level, Math.min(120, Math.max(1, Math.round(f * 1.2))));
    assert.equal(!!x.milestone, f % 5 === 0); assert.equal(!!x.boss, f % 10 === 0);
    checkRewards(x.rewards, 'kule ' + f); if (x.milestone) checkRewards(x.milestone, 'kule ms ' + f);
    if (f % 50 === 0) assert.ok(Object.keys(x.milestone.items).some(k => k.startsWith('sandik_') && ITEMS.has(k)), 'class chest ' + f);
    if (f > 100) assert.ok(x.modifiers.enemyHp > 1);
    v2 += v2Count(x.waves); if (x.boss && x.boss.startsWith('b2_')) b2++;
  }
  assert.ok(v2 > 500, 'v2 enemies used: ' + v2);
  assert.ok(b2 >= 20, 'b2 bosses on boss floors: ' + b2);
  assert.ok(D.towerFloor2(500, PO).modifiers.enemyHp > 5);
});

test('world boss: v2 bosses on odd ISO weeks, level up to 120, class chest tiers', () => {
  const odd = new Date(2026, 0, 5); // ISO week 2 (even)
  assert.equal(D.isoWeek(odd).week, 2);
  assert.equal(D.worldBossOfDay(odd).v2, false);
  const wk3 = new Date(2026, 0, 12);
  const b = D.worldBossOfDay(wk3); assert.equal(b.v2, true); assert.ok(b.boss.startsWith('b2_'));
  for (const wb of D.WORLD_BOSSES2) {
    assert.equal(En.enemyDef(wb.boss)?.kind, 'boss'); assert.ok(ARENAS.has(wb.arena)); assert.ok(HEROES.has(wb.hero));
    const t = D.worldBossTiers2(100, { ...wb, v2: true }, PO);
    t.forEach((x, i) => checkRewards(x.rewards, wb.boss + i));
    assert.ok(t[3].rewards.items[P.classChestId(wb.cls)] >= 1);
  }
  assert.equal(D.worldBossLevel2({}, {}), 5);
  assert.equal(D.worldBossLevel2({}, { towerBest: 300 }), 114);
  assert.equal(D.worldBossLevel2({}, { sagaTop: 130 }), 120);
});

test('arena rivals from generated heroes; Zor = one-class team; tiers by league', () => {
  const gp = HD.HERO_LIST.filter(h => h.gen).map(h => ({ id: h.id, rarity: h.rarity, cls: h.cls }));
  assert.ok(gp.length >= 2000);
  for (const rating of [1000, 1300, 1600, 1900, 2400]) {
    const rv = D.genRivals2(rating * 7, { level: 30, stars: 3, rating, pool: gp });
    assert.equal(rv.length, 3);
    const all = rv.flatMap(r => r.heroes.map(x => x.heroId));
    assert.equal(new Set(all).size, 9, 'distinct heroes');
    for (const r of rv) {
      assert.equal(r.heroes.length, 3); assert.ok(ARENAS.has(r.arena));
      r.heroes.forEach(x => { assert.match(x.heroId, /^g\d{4}$/); assert.ok(x.level <= 80 && x.stars <= 6 && x.tier >= 1 && x.tier <= 4); });
    }
    const zor = rv[2]; assert.equal(new Set(zor.heroes.map(x => HD.HERO[x.heroId].cls)).size, 1, 'Zor rival is a class team');
    const cap = rating >= 1800 ? 6 : rating >= 1500 ? 5 : rating >= 1200 ? 4 : 3;
    all.forEach(id => assert.ok(HD.HERO[id].rarity <= cap));
  }
  assert.equal(D.genRivals2(1, { level: 80, rating: 2400, pool: gp })[0].heroes[0].tier, 4);
  assert.deepEqual(D.genRivals2(9, { pool: gp }).map(r => r.name), D.genRivals2(9, { pool: gp }).map(r => r.name));
  assert.equal(D.genRivals2(9, { pool: [] }).length, 3, 'falls back to v1 rivals');
});

test('rifts: 8 v1 (enriched with v2 enemies) + 6 v2 up to level 120', () => {
  assert.equal(D.RIFTS2.length, 6);
  assert.equal(Math.max(...D.RIFTS2.map(r => r.level)), 120);
  for (const r of [...D.RIFTS, ...D.RIFTS2]) {
    const w = D.riftWaves2(r, PO); checkWaves(w, 'rift ' + r.id);
    assert.ok(v2Count(w) >= 1, r.id + ' uses v2 enemies');
    assert.ok(ARENAS.has(r.arena)); assert.ok(D.STAGE[r.req]);
    checkRewards(D.riftRewards2(r, PO), r.id); checkRewards(D.riftFirstClear2(r), r.id);
  }
  // v1 rift data untouched (old modes test relies on it)
  assert.ok(D.RIFTS[0].waves(18).every(w => w.enemies.every(e => !D.isV2Enemy(e.id))));
  for (const r of D.RIFTS2) assert.ok(D.CLASS_IDS.includes(r.cls) && ITEMS.has(P.classChestId(r.cls)));
});

test('daily ops: 5 difficulties up to 110, v2 enemies, class rotation with class chests', () => {
  assert.equal(D.DAILY_DIFFS2.length, 5); assert.equal(D.DAILY_DIFFS2.at(-1).level, 110);
  for (const op of D.DAILY_OPS) for (let i = 0; i < 5; i++) {
    const c = D.dailyOpConfig2(op, i, PO); checkWaves(c.waves, op.id + i); assert.ok(ARENAS.has(c.arena)); assert.ok(v2Count(c.waves) >= 3);
    checkRewards(op.reward(c.mult, 'okcu'), op.id);
  }
  const seen = new Set();
  for (let d = 1; d <= 12; d++) seen.add(D.classOfDay(`2026-3-${d}`));
  assert.equal(seen.size, 12, 'all classes in 12 days');
  for (const cls of D.CLASS_IDS) for (let i = 0; i < 5; i++) {
    const c = D.classOpConfig(cls, i, PO); checkWaves(c.waves, 'sinif ' + cls + i); assert.ok(ARENAS.has(c.arena));
    const rw = D.classOpReward(cls, i, false, PO), rb = D.classOpReward(cls, i, true, PO);
    checkRewards(rw, cls); assert.ok(rw.items[P.classChestId(cls)] >= 1);
    assert.equal(rb.items[P.classChestId(cls)], rw.items[P.classChestId(cls)] + 1);
    assert.ok(rb.gold > rw.gold);
  }
  assert.equal(D.classChestIdOf('kozmik'), P.classChestId('kozmik'));
});

test('playStage("1-1") still resolves headless (no DOM → no team picked)', async () => {
  const r = await quiet(() => M.playStage('1-1'));
  assert.equal(r, null);
  assert.equal(await M.playStage('nope'), null);
});

test('headless sims: one stage of every mode with generated heroes', async () => {
  const B = await import('../src/combat/battle.js');
  const gp = HD.HERO_LIST.filter(h => h.gen);
  const team = [gp[3].id, gp[777].id, gp[1555].id];
  const lowLv = (waves, lv) => waves.map(w => ({ ...w, enemies: w.enemies.map(e => ({ ...e, level: lv })), ...(w.boss ? { boss: { ...w.boss, level: lv } } : {}) }));
  const fl = D.towerFloor2(20, PO);
  const rv = D.genRivals2(3, { level: 5, rating: 1000, pool: gp.map(h => ({ id: h.id, rarity: h.rarity, cls: h.cls })) })[1];
  const rift = D.RIFTS2[1];
  const wb = D.WORLD_BOSSES2[1];
  const cls = D.classOpConfig('mutant', 0, PO);
  const op = D.dailyOpConfig2(D.DAILY_OPS[0], 0, PO);
  const cases = {
    tower: { mode: 'tower', arena: fl.arena, enemyLevel: 3, waves: lowLv(fl.waves, 3).slice(0, 1) },
    worldboss: { mode: 'worldboss', arena: wb.arena, enemyLevel: 3, waves: [{ enemies: [], boss: { id: wb.boss, level: 3 } }], timeLimit: 25, objective: 'boss' },
    arena: { mode: 'arena', arena: rv.arena, enemyLevel: 3, waves: [], enemyHeroes: rv.heroes.map(x => ({ ...x, level: 1 })), objective: 'kill', timeLimit: 60 },
    multiverse: { mode: 'multiverse', arena: rift.arena, enemyLevel: 3, waves: lowLv(D.riftWaves2(rift, PO), 3).slice(0, 1), modifiers: rift.modifiers },
    multiverse_v1: { mode: 'multiverse', arena: D.RIFTS[0].arena, enemyLevel: 3, waves: lowLv(D.riftWaves2(D.RIFTS[0], PO), 3).slice(1, 2) },
    daily: { mode: 'daily', arena: op.arena, enemyLevel: 3, waves: lowLv(op.waves, 3).slice(0, 1) },
    daily_class: { mode: 'daily', arena: cls.arena, enemyLevel: 3, waves: lowLv(cls.waves, 3).slice(0, 1) },
  };
  for (const [name, cfg] of Object.entries(cases)) {
    const r = quiet(() => B.sim({ ...cfg, team }, 45));
    assert.deepEqual(r.errors, [], name + ' errors');
    assert.ok(Number.isFinite(r.time) && Number.isFinite(r.damageDealt), name + ' finite');
    assert.ok(r.damageDealt > 0, name + ' dealt damage');
    console.log(`  sim ${name}: win=${r.win} t=${r.time} kills=${r.kills} dmg=${Math.round(r.damageDealt)}`);
  }
});

test('screens render in a tiny fake DOM (v1 + explore), clicks on cards re-render', async () => {
  class CL { constructor(e) { this.e = e; } get s() { return new Set((this.e.className || '').split(/\s+/).filter(Boolean)); } add(...c) { const s = this.s; c.forEach(x => s.add(x)); this.e.className = [...s].join(' '); } remove(...c) { const s = this.s; c.forEach(x => s.delete(x)); this.e.className = [...s].join(' '); } contains(c) { return this.s.has(c); } toggle(c, f) { const on = f ?? !this.contains(c); on ? this.add(c) : this.remove(c); return on; } }
  class N {
    constructor(t) { this.tagName = t; this.children = []; this.parentNode = null; this.attrs = {}; this.className = ''; this._t = ''; this.listeners = {}; this.classList = new CL(this); this.style = {}; this.dataset = {}; }
    appendChild(c) { c.parentNode?.removeChild?.(c); c.parentNode = this; this.children.push(c); return c; }
    removeChild(c) { const i = this.children.indexOf(c); if (i >= 0) this.children.splice(i, 1); c.parentNode = null; return c; }
    replaceChildren(...k) { this.children.forEach(c => (c.parentNode = null)); this.children = []; k.flat().filter(Boolean).forEach(c => this.appendChild(c)); }
    remove() { this.parentNode?.removeChild(this); }
    get isConnected() { let n = this; while (n.parentNode) n = n.parentNode; return n === globalThis.document.body; }
    set textContent(v) { this.children = []; this._t = String(v); } get textContent() { return this._t + this.children.map(c => c.textContent).join(''); }
    set innerHTML(v) { this.children = []; this._t = ''; this._h = String(v); } get innerHTML() { return this._h || ''; }
    setAttribute(k, v) { this.attrs[k] = String(v); } getAttribute(k) { return this.attrs[k] ?? null; }
    addEventListener(n, f) { (this.listeners[n] ||= []).push(f); } removeEventListener() {}
    click() { (this.listeners.click || []).forEach(f => f({ stopPropagation() {}, preventDefault() {}, target: this })); }
    all(pred, out = []) { for (const c of this.children) { if (c instanceof N) { if (pred(c)) out.push(c); c.all(pred, out); } } return out; }
  }
  class T { constructor(t) { this._t = String(t); this.parentNode = null; } get textContent() { return this._t; } }
  const prev = globalThis.document;
  const body = new N('body');
  globalThis.document = { body, head: new N('head'), createElement: (t) => new N(t), createTextNode: (t) => new T(t), getElementById: () => null, addEventListener() {}, removeEventListener() {} };
  try {
    const S = getS(); S.story.cleared = { '1-1': 3, '1-2': 3, '1-4': 2, '1-6': 1, '1-8': 1, '2-4': 1, '6-8': 1 };
    S.heroes.g0004 = { unlocked: true, level: 10, stars: 2, shards: 0 }; S.team = ['g0004'];
    for (const [name, mount] of Object.entries(M.__mounts)) {
      const root = new N('div'); body.appendChild(root);
      const render = quiet(() => mount(root, name === 'story' ? { v1: true } : {}));
      const text = root.textContent;
      assert.ok(text.length > 100, name + ' rendered: ' + text.slice(0, 60));
      // click every card (selection) and re-render — must not throw
      for (const c of root.all(n => /nlm-card/.test(n.className) && n.tagName === 'button').slice(0, 8)) quiet(() => c.click());
      quiet(() => render?.());
      if (process.env.SHOW) console.error('== ' + name + ': ' + root.textContent.slice(0, 700));
      if (name === 'explore') { assert.match(root.textContent, /Metropol|metropol/i); assert.match(root.textContent, /Keşif/); }
      if (name === 'daily') assert.match(root.textContent, /Bugün: .+ görevleri/);
      if (name === 'tower') assert.match(root.textContent, /500 kat/);
      if (name === 'multiverse') assert.match(root.textContent, /Kadim Taht/);
      root.remove();
    }
    M.__clearTimers();
  } finally { globalThis.document = prev; getS().story.cleared = {}; }
});
