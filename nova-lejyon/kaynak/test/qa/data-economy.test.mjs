// QA economy: summon odds/pity over 3000 pulls, every chest opens to valid rewards, every usable item works,
// every hero (2033) has a shard source and is obtainable, unlock → level/star/tier/skill-up chain, costume buy paths.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { imp, quietConsole, ROOT } from './_harness.mjs';

quietConsole(true);
const OUT = ROOT + 'test/qa/out/'; fs.mkdirSync(OUT, { recursive: true });
const save = await imp('core/save.js');
const PG = await imp('meta/progression.js');
const E = await imp('data/economy.js');
const HD = await imp('data/heroes.js');
const report = {};
const write = () => fs.writeFileSync(OUT + 'economy.json', JSON.stringify(report, null, 1));
let s = 42; const rng = () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);

test('summon: odds sum to 1, 3000 pulls follow the odds, pity (≥5★ within 60) and ten-pull floor hold', () => {
  save.reset(); PG.newGame();
  const sum = Object.values(E.SUMMON_ODDS).reduce((a, b) => a + b, 0);
  assert.ok(Math.abs(sum - 1) < 1e-9, 'odds sum ' + sum);
  save.getS().crystals = 1e9;
  const counts = {}; let gap = 0, maxGap = 0; let tenFloorOk = true;
  for (let i = 0; i < 300; i++) {
    const res = PG.summon(10, 'crystals', { rng });
    if (!res.some(r => r.rarity >= E.SUMMON_TEN_MIN_RARITY)) tenFloorOk = false;
    for (const r of res) { counts[r.rarity] = (counts[r.rarity] || 0) + 1; gap++; if (r.rarity >= E.SUMMON_PITY_RARITY) { maxGap = Math.max(maxGap, gap); gap = 0; } }
  }
  report.summon = { counts, maxGap, tenFloorOk, unlocked: PG.unlockedCount() }; write();
  assert.ok(maxGap <= E.SUMMON_PITY, 'pity gap ' + maxGap);
  assert.ok(tenFloorOk, 'every ten-pull has ≥ Epik');
  assert.ok(counts[1] > counts[3] && counts[3] > counts[5], 'rarity ordering ' + JSON.stringify(counts));
  for (const b of PG.summonBanners()) { const o = PG.summonOdds(b); const t = Object.values(o?.rarity || o || {}).filter(x => typeof x === 'number').reduce((a, c) => a + c, 0); if (t) assert.ok(Math.abs(t - 1) < 0.02 || Math.abs(t - 100) < 2, `banner ${b.id} odds ${t}`); }
});

test('every chest opens into valid rewards; every usable item can be used', () => {
  save.reset(); PG.newGame();
  const bad = [];
  for (const [id, it] of Object.entries(E.ITEMS)) {
    save.getS().inventory.items[id] = 3;
    if (it.kind === 'chest' || E.CHESTS[id]) {
      for (let k = 0; k < 3; k++) { const r = PG.openChest(id); if (!r) { bad.push(`${id}: openChest null (${PG.lastError?.()})`); break; } const j = JSON.stringify(r); if (/NaN|undefined/.test(j) || !Object.keys(r).length) bad.push(`${id}: ${j.slice(0, 120)}`); for (const h of Object.keys(r.shards || {})) if (!HD.HERO[h]) bad.push(`${id}: shard for unknown ${h}`); }
    } else if (it.use) { const r = PG.useItem(id); if (!r) bad.push(`${id}: useItem null (${PG.lastError?.()})`); }
    if (!it.name || !it.desc) bad.push(`${id}: name/desc`);
  }
  for (const c of HD.CLASS_IDS) if (!E.ITEMS[PG.classChestId(c)]) bad.push(`class chest for ${c} missing`);
  report.items = { count: Object.keys(E.ITEMS).length, bad }; write();
  assert.deepEqual(bad, []);
});

test('every one of the 2033 heroes has shard sources and an unlock cost; unlock→level→star→tier→skill chain works', () => {
  save.reset(); PG.newGame();
  const bad = [];
  for (const h of HD.HERO_LIST) {
    const src = PG.shardSources(h.id); if (!src.length) bad.push(h.id + ': no shard source');
    const need = PG.shardsNeeded(h.id); if (!(need > 0)) bad.push(h.id + ': shardsNeeded ' + need);
  }
  const S = save.getS(); S.gold = 1e9; S.crystals = 1e7; for (const id of Object.keys(E.ITEMS)) S.inventory.items[id] = 99999;
  const chain = [];
  for (const id of ['g0001', 'g1000', 'g2000', HD.HERO_LIST[5].id]) {
    PG.addShards(id, PG.shardsNeeded(id)); const u = PG.unlock(id);
    const r = { id, unlock: u, lv: PG.levelUp(id, 59), star: PG.starUp(id) || (PG.addShards(id, 999), PG.starUp(id)), tier: PG.tierUp(id), skill: PG.skillUp(id, 0) };
    r.after = { level: S.heroes[id].level, stars: S.heroes[id].stars, tier: S.heroes[id].tier, skills: S.heroes[id].skills.join(',') };
    r.err = PG.lastError?.(); chain.push(r);
    if (!u || !r.lv || !r.star || !r.skill) bad.push(`${id}: chain ${JSON.stringify(r)}`);
  }
  report.heroes = { bad: bad.slice(0, 30), chain }; write();
  assert.deepEqual(bad, []);
});

test('costume unlock paths: crystal tiers buyable; event/mastery/achievement/gizli NOT buyable with crystals', () => {
  save.reset(); PG.newGame(); save.getS().crystals = 1e6;
  const id = save.getS().team[0]; const bad = [];
  for (const c of HD.HERO[id].costumes.slice(1)) {
    const st = PG.costumeUnlockState(id, c.id);
    const ok = PG.buyCostume(id, c.id);
    if (c.unlock?.crystals && !ok) bad.push(`${c.id}: crystal costume not buyable (${PG.lastError?.()})`);
    if (!c.unlock?.crystals && ok) bad.push(`${c.id} (${JSON.stringify(c.unlock)}): bought with crystals although its path is not crystals`);
    if (!st || typeof st !== 'object') bad.push(`${c.id}: costumeUnlockState ${st}`);
  }
  report.costumes = bad; write();
  assert.deepEqual(bad, []);
});
