// explore-engine tests: src/explore/explore.js headless sim (physics, POIs, quests, fog, save) on a tiny test map,
// in two bundles: "real" (real peers; missing map files → empty stubs) and "local" (quests.js stubbed with a small
// non-reducer quest list → built-in quest tracker). Also smoke-walks a real map from maps_*.js when one exists.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const LOCAL_QUESTS = `
export const SIDE_QUESTS = [
  { id: 'lq_1', map: 'tmap', name: 'Kayıp Çanta', giver: 'npc_1', desc: 'Çantayı bul.',
    steps: [ { type: 'go', target: 'lore_1', text: 'Tablete git' }, { type: 'collect', targets: ['item_1'], text: 'Çantayı al' },
             { type: 'defeat', target: 'portal_1', text: 'Portaldakileri yen' }, { type: 'talk', target: 'npc_1', text: 'Geri dön' } ],
    rewards: { gold: 777 } },
];`;
function plugin(mode) {
  return {
    name: 'explore-stubs',
    setup(b) {
      b.onResolve({ filter: /^\.\.?\// }, (args) => {
        const abs = path.resolve(args.resolveDir, args.path);
        if (mode === 'local' && abs.endsWith(path.join('explore', 'quests.js'))) return { path: abs, namespace: 'lq' };
        if (!fs.existsSync(abs)) return { path: abs, namespace: 'stub' };
        return null;
      });
      b.onLoad({ filter: /.*/, namespace: 'stub' }, () => ({ contents: 'export {};', loader: 'js' }));
      b.onLoad({ filter: /.*/, namespace: 'lq' }, () => ({ contents: LOCAL_QUESTS, loader: 'js' }));
    },
  };
}
const cache = {};
async function load(mode) {
  if (cache[mode]) return cache[mode];
  const stdin = { contents: `export * from './src/explore/explore.js'; export { getS, reset } from './src/core/save.js'; export { on } from './src/core/events.js'; export * as THREE from 'three'; export { R } from './src/core/render.js'; export { HERO_LIST } from './src/data/heroes.js';`, resolveDir: ROOT, loader: 'js' };
  const out = path.join(os.tmpdir(), `explore-engine-${mode}-${process.pid}.mjs`);
  await build({ stdin, bundle: true, format: 'esm', platform: 'node', outfile: out, logLevel: 'silent', plugins: [plugin(mode)] });
  return (cache[mode] = await import(pathToFileURL(out).href));
}

// ---- tiny test map: flat ground, a wall, a low step, a high block, a pit (heightAt −1000), low gravity zone
function testMap(id = 'tmap') {
  const v = (x, y, z) => ({ x, y, z });
  return {
    id, name: 'Test', desc: 'test',
    build() {
      return {
        scene: null,
        colliders: [
          { min: v(4, 0, -5), max: v(5, 3, 5) },           // wall at x 4..5
          { min: v(-3, 0, 6), max: v(-1, 0.4, 8) },         // low step (walk up)
          { min: v(-3, 0, 10), max: v(-1, 1.0, 12) },       // block (needs a jump)
          { min: v(-200, -1, -200), max: v(15, 0, 200) },   // floor slab (top 0), ends before the pit
        ],
        heightAt: (x, z) => (x > 20 && x < 30 && z > -5 && z < 5 ? -1000 : 0),
        gravityAt: (x, z) => (z < -20 ? 0.3 : 1),
        killY: -30,
        spawn: v(0, 0, 0),
        pois: [
          { id: 'chest_1', type: 'chest', pos: v(0, 0, 3), data: { rewards: { gold: 500 } } },
          { id: 'chest_2', type: 'chest', pos: v(0, 0, -3), data: {} },
          { id: 'secret_1', type: 'secret', pos: v(-10, 0, 0), data: { name: 'Kristal', rewards: { crystals: 50 } } },
          { id: 'npc_1', type: 'npc', pos: v(10, 0, 10), data: { name: 'Yaşlı Kâşif', lines: ['Merhaba!'], questId: 'qc_1' } },
          { id: 'npc_2', type: 'npc', pos: v(-10, 0, 20), data: { name: 'Köylü' } },
          { id: 'npc_3', type: 'npc', pos: v(-20, 0, 20), data: { name: 'Avcı' } },
          { id: 'portal_1', type: 'portal', pos: v(10, 0, -10), data: { config: { title: 'Kapı', arena: 'sehir', enemyLevel: 5, waves: [{ enemies: [{ id: 'm_robot', level: 5, count: 2 }] }] }, rewards: { gold: 300 } } },
          { id: 'lore_1', type: 'tablet', pos: v(-10, 0, -10), data: { title: 'Yazıt', text: 'Eski zamanlarda…' } },
          { id: 'item_1', type: 'item', pos: v(15, 0, 15), data: { name: 'Çanta' } },
        ],
      };
    },
  };
}
const HERO = { id: 'th', base: { spd: 6 }, model: { height: 1.8 }, move: { fly: false } };
const FLYER = { id: 'tf', base: { spd: 6 }, model: { height: 1.8 }, move: { fly: true } };

function run(sim, sec, input = {}, dt = 1 / 30) { const n = Math.round(sec / dt); for (let i = 0; i < n; i++) sim.step(dt, typeof input === 'function' ? input(i) : input); return sim; }
/** walk toward world point (camera yaw 0: move.y = +Z, move.x = −X) */
function walkTo(sim, x, z, maxSec = 20) {
  for (let i = 0; i < maxSec * 30; i++) {
    const dx = x - sim.pos.x, dz = z - sim.pos.z, d = Math.hypot(dx, dz);
    if (d < 0.6) break;
    sim.step(1 / 30, { move: { x: -dx / d, y: dz / d }, yaw: 0 });
  }
  return sim;
}

test('EXPLORE_MAPS merges peer maps; registry + exploreMapList', async () => {
  const M = await load('real');
  assert.equal(typeof M.EXPLORE_MAPS, 'object');
  for (const f of ['maps_a.js', 'maps_b.js', 'maps_c.js']) {
    if (!fs.existsSync(path.join(ROOT, 'src/explore', f))) continue;
    const mod = await import(pathToFileURL(path.join(ROOT, 'src/explore', f)).href).catch(() => null);
    for (const id of Object.keys(mod?.MAPS || {})) assert.ok(M.EXPLORE_MAPS[id], 'merged ' + id);
  }
  M.registerExploreMap(testMap());
  assert.ok(M.exploreMapList().some(m => m.id === 'tmap'));
  assert.equal(typeof M.startExplore, 'function');
});

test('physics: walls block, steps climb, jumps, pit respawn, gravity zones', async () => {
  const M = await load('real');
  const sim = M.makeExploreSim(testMap(), HERO, { save: false });
  assert.equal(sim.pos.y, 0);
  // walk +X into the wall at x=4 → stops at 4 − radius
  run(sim, 3, { move: { x: -1, y: 0 }, yaw: 0 });
  assert.ok(sim.pos.x < 4 - sim.radius + 0.02 && sim.pos.x > 3, 'blocked by wall, x=' + sim.pos.x.toFixed(3));
  assert.ok(Math.abs(sim.pos.y) < 1e-6);
  // walk onto the low step (top 0.4)
  walkTo(sim, -2, 7);
  assert.ok(Math.abs(sim.pos.y - 0.4) < 1e-6, 'on step y=' + sim.pos.y);
  // the 1 m block can't be walked onto …
  walkTo(sim, -2, 9); run(sim, 1.5, { move: { x: 0, y: 1 }, yaw: 0 });
  assert.ok(sim.pos.z < 10 - sim.radius + 0.05, 'block stops walking z=' + sim.pos.z.toFixed(2));
  // … but a jump gets on top
  run(sim, 0.5, {}); // settle (velocity → 0)
  sim.step(1 / 30, { move: { x: 0, y: 0.45 }, yaw: 0, jump: true });
  assert.equal(sim.state, 'air');
  run(sim, 0.45, { move: { x: 0, y: 0.45 }, yaw: 0 }); run(sim, 1, {});
  assert.ok(Math.abs(sim.pos.y - 1) < 1e-6 && sim.pos.z > 10, 'on block y=' + sim.pos.y + ' z=' + sim.pos.z);
  assert.ok(sim.drain().some(e => e.type === 'land'));
  // apex of a normal jump vs low gravity zone
  const apex = (s) => { s.step(1 / 60, { jump: true }); let m = s.pos.y; for (let i = 0; i < 300; i++) { s.step(1 / 60, {}); m = Math.max(m, s.pos.y); } return m - 0; };
  const a = M.makeExploreSim(testMap(), HERO, { save: false }); const h1 = apex(a);
  const b = M.makeExploreSim(testMap(), HERO, { save: false }); b.pos.set(0, 0, -40); const h2 = apex(b);
  assert.ok(Math.abs(h1 - 9.5 * 9.5 / 52) < 0.15, 'apex ≈ v²/2g: ' + h1.toFixed(2));
  assert.ok(h2 > h1 * 2.5, 'low gravity jumps higher ' + h2.toFixed(2));
  // pit → falls below killY → respawn at last safe point (on the ground)
  const c = M.makeExploreSim(testMap(), HERO, { save: false });
  walkTo(c, 0, 7); walkTo(c, 14, 7); walkTo(c, 14, 0); run(c, 0.6, {});
  for (let i = 0; i < 300 && c.falls === 0; i++) c.step(1 / 30, { move: { x: -1, y: 0 }, yaw: 0 });
  assert.equal(c.falls, 1, 'respawned once');
  assert.ok(c.pos.x < 20 && c.pos.x > 5 && Math.abs(c.pos.y) < 0.06, 'back on safe ground x=' + c.pos.x.toFixed(1));
  assert.ok(c.drain().some(e => e.type === 'respawn'));
  // no NaN anywhere after a chaotic minute
  const d = M.makeExploreSim(testMap(), HERO, { save: false });
  run(d, 60, (i) => ({ move: { x: Math.sin(i * 0.05), y: Math.cos(i * 0.031) }, yaw: i * 0.01, jump: i % 37 === 0, run: i % 100 < 50 }));
  assert.ok(Number.isFinite(d.pos.x + d.pos.y + d.pos.z));
});

test('fly: toggle, climb, descend and land', async () => {
  const M = await load('real');
  const s = M.makeExploreSim(testMap(), FLYER, { save: false });
  s.step(1 / 30, { fly: true });
  assert.equal(s.flying, true);
  run(s, 2, { up: true });
  assert.ok(s.pos.y > 8, 'climbed ' + s.pos.y.toFixed(1));
  run(s, 4, { down: true });
  assert.ok(s.pos.y < 0.01 && !s.flying && s.state === 'ground', 'landed');
  const w = M.makeExploreSim(testMap(), HERO, { save: false }); w.step(1 / 30, { fly: true }); assert.equal(w.flying, false, 'non-flyer cannot fly');
});

test('POIs: chest, secret reveal, lore, portal, events + save + progress (reducer quests)', async () => {
  const M = await load('real');
  M.reset();
  const S = M.getS();
  const ev = []; for (const n of ['exploreChest', 'exploreSecret', 'questDone', 'questAccept']) M.on(n, (d) => ev.push([n, d]));
  const map = testMap('gezegen_x_test');
  const sim = M.makeExploreSim(map, HERO, { mapId: 'gezegen_x_test' });
  const gold0 = S.gold || 0;
  // chest
  walkTo(sim, 0, 2.2);
  assert.equal(sim.near?.id, 'chest_1');
  assert.equal(sim.promptFor(sim.near), 'Sandığı Aç');
  const r = sim.interact();
  assert.equal(r.kind, 'chest'); assert.equal(r.rewards.gold, 500);
  assert.equal(M.getS().gold, gold0 + 500);
  assert.ok(ev.some(([n, d]) => n === 'exploreChest' && d.poiId === 'chest_1'));
  sim.step(1 / 30, {});
  assert.notEqual(sim.near?.id, 'chest_1', 'opened chest is no longer interactable');
  assert.equal(sim.interact(sim.poi('chest_1')), null);
  // default (deterministic) chest rewards
  const dr1 = M.defaultRewards('chest', 'x', { id: 'c9' }), dr2 = M.defaultRewards('chest', 'x', { id: 'c9' });
  assert.deepEqual(dr1, dr2); assert.ok(dr1.gold > 0);
  // secret hidden until 6 m
  walkTo(sim, -3, 0);
  assert.equal(sim.poi('secret_1').revealed, false);
  assert.ok(sim.hint > 0, 'hint signal near a secret');
  walkTo(sim, -8.2, 0);
  assert.equal(sim.poi('secret_1').revealed, true);
  assert.ok(sim.drain().some(e => e.type === 'reveal'));
  walkTo(sim, -9, 0);
  assert.equal(sim.near?.id, 'secret_1');
  const rs = sim.interact(); assert.equal(rs.kind, 'secret');
  assert.ok(ev.some(([n]) => n === 'exploreSecret'));
  // lore
  walkTo(sim, -10, -8.5);
  const rl = sim.interact(); assert.equal(rl.kind, 'lore'); assert.deepEqual(rl.text, ['Eski zamanlarda…']); assert.ok(rl.rewards.gold > 0);
  const rl2 = sim.interact(sim.poi('lore_1')); assert.equal(rl2.rewards, null, 'lore reward only once');
  // portal → battle config; win grants once
  walkTo(sim, 10, -8);
  const rp = sim.interact(); assert.equal(rp.kind, 'portal');
  assert.equal(rp.config.arena, 'sehir'); assert.equal(rp.config.waves.length, 1); assert.equal(rp.config.rewards, undefined);
  assert.equal(sim.portalDone(sim.poi('portal_1'), { win: false }).rewards, null);
  const pd = sim.portalDone(sim.poi('portal_1'), { win: true }); assert.equal(pd.first, true); assert.equal(pd.rewards.gold, 300);
  assert.equal(sim.portalDone(sim.poi('portal_1'), { win: true }).first, false);
  // save
  const st = S.explore.maps.gezegen_x_test;
  assert.deepEqual(st.collected.slice().sort(), ['chest_1', 'lore_1', 'portal_1', 'secret_1']);
  sim.persist();
  assert.ok(typeof st.fog === 'string' && st.fog.length > 100);
  const pr = M.exploreProgress('gezegen_x_test');
  assert.deepEqual(pr.chests, { got: 1, total: 2 }); assert.deepEqual(pr.secrets, { got: 1, total: 1 });
  assert.equal(pr.portals.got, 1); assert.equal(pr.lore.got, 1); assert.ok(pr.pct > 0 && pr.pct < 100);
  // re-entering keeps state + fog
  const sim2 = M.makeExploreSim(map, HERO, { mapId: 'gezegen_x_test' });
  assert.equal(sim2.poi('chest_1').done, true); assert.equal(sim2.poi('secret_1').revealed, true);
  assert.ok(sim2.isRevealed(-9, 0) && !sim2.isRevealed(100, 100));
  assert.equal(sim2.fogPct(), sim.fogPct());
});

test('reducer quests (quests.js): accept from NPC, objective tracker, chest/secret steps, rewards, questDone', async () => {
  const M = await load('real');
  const Q = await import(pathToFileURL(path.join(ROOT, 'src/explore/quests.js')).href).catch(() => null);
  if (!Q?.questProgress || !Q.QUEST?.qc_1) return; // quests.js not there (yet)
  M.reset();
  const got = []; M.on('questDone', (d) => got.push(d));
  const map = testMap('gezegen_x');
  const sim = M.makeExploreSim(map, HERO, { mapId: 'gezegen_x' });
  assert.equal(sim.questMode, 'reducer');
  walkTo(sim, 10, 8);
  assert.equal(sim.near?.id, 'npc_1');
  const talk = sim.interact();
  assert.equal(talk.kind, 'npc'); assert.equal(talk.offer?.id, 'qc_1');
  assert.ok(talk.offer.lines.offer.length >= 1);
  assert.ok(sim.acceptQuest('qc_1', sim.poi('npc_1')));
  assert.equal(sim.questStatus('qc_1'), 'active');
  let o = sim.objective(); assert.equal(o.quest.id, 'qc_1'); assert.ok(o.target, 'points at nearest chest'); assert.equal(o.count, 2);
  // a generic NPC offers a different (undesignated) quest
  const t2 = sim.interact(sim.poi('npc_2'));
  assert.ok(!t2.offer || t2.offer.id !== 'qc_1');
  // open both chests, then the secret
  sim.interact(sim.poi('chest_1')); o = sim.objective(); assert.equal(o.n, 1);
  sim.interact(sim.poi('chest_2')); o = sim.objective(); assert.equal(o.stepIdx, 1);
  assert.equal(o.target, null, 'secret steps never reveal the location');
  const gold0 = M.getS().gold;
  walkTo(sim, -8.5, 0); sim.interact(sim.poi('secret_1'));
  assert.equal(sim.questStatus('qc_1'), 'done');
  assert.ok(got.some(d => d.questId === 'qc_1'));
  assert.ok(M.getS().gold >= gold0 + Q.QUEST.qc_1.rewards.gold);
  assert.deepEqual(sim.questsDone, ['qc_1']);
  assert.ok(sim.drain().some(e => e.type === 'questDone'));
  assert.equal(M.exploreProgress('gezegen_x').quests.done, 1);
});

test('local quest tracker (no reducer): go / collect item / defeat / talk', async () => {
  const M = await load('local');
  M.reset();
  const sim = M.makeExploreSim(testMap('tmap'), HERO, { mapId: 'tmap' });
  assert.equal(sim.questMode, 'local');
  assert.equal(sim.poi('item_1').type, 'item');
  assert.equal(sim.itemNeeded(sim.poi('item_1')), false);
  walkTo(sim, 10, 8);
  const t = sim.interact(); assert.equal(t.offer?.id, 'lq_1');
  assert.ok(sim.acceptQuest('lq_1', sim.poi('npc_1')));
  assert.equal(sim.objective().target, sim.poi('lore_1').pos);
  walkTo(sim, -10, -7);
  assert.equal(sim.objective().stepIdx, 1, 'go step done by walking there');
  assert.equal(sim.itemNeeded(sim.poi('item_1')), true);
  walkTo(sim, 15, 14);
  assert.equal(sim.near?.id, 'item_1'); sim.interact();
  assert.equal(sim.objective().stepIdx, 2);
  sim.portalDone(sim.poi('portal_1'), { win: true });
  assert.equal(sim.objective().stepIdx, 3);
  const g0 = M.getS().gold;
  sim.interact(sim.poi('npc_1'));
  assert.equal(sim.questStatus('lq_1'), 'done'); assert.equal(M.getS().gold - g0, 777 + 0);
  assert.deepEqual(M.getS().explore.maps.tmap.quests.lq_1.status, 'done');
});

test('POI visuals build headless', async () => {
  const M = await load('real');
  for (const type of ['chest', 'secret', 'portal', 'lore', 'npc', 'item']) {
    const v = M.buildPoiVisual({ id: 'v_' + type, type, pos: { x: 1, y: 0, z: 2, clone() { return this; } , isVector3: false }, data: {} });
    assert.ok(v.obj && typeof v.update === 'function', type);
  }
});

test('smoke: walk a real map from maps_*.js', async () => {
  const M = await load('real');
  const ids = Object.keys(M.EXPLORE_MAPS).filter(id => id !== 'tmap' && typeof M.EXPLORE_MAPS[id]?.build === 'function');
  if (!ids.length) return;
  const id = ids[0];
  const t0 = Date.now();
  const sim = M.makeExploreSim(M.EXPLORE_MAPS[id], FLYER, { mapId: id, quality: 'low', save: false });
  assert.ok(sim.pois.length >= 5, id + ' has POIs');
  run(sim, 20, (i) => ({ move: { x: Math.sin(i * 0.02), y: 1 }, yaw: i * 0.004, jump: i % 45 === 0, run: true }));
  assert.ok(Number.isFinite(sim.pos.x + sim.pos.y + sim.pos.z));
  assert.ok(Date.now() - t0 < 30000);
});

test('startExplore session runs headless frames (real hero rig + animator) and finishes', async () => {
  const M = await load('real');
  M.reset();
  const def = testMap('tsess');
  const b0 = def.build;
  def.build = () => { const m = b0(); m.scene = new M.THREE.Scene(); let ups = 0; m.update = () => { ups++; }; m.dispose = () => { m.disposed = true; }; m.ups = () => ups; def.last = m; return m; };
  M.registerExploreMap(def);
  const hero = M.HERO_LIST.find(h => h.move?.fly) || M.HERO_LIST[0];
  const p = M.startExplore('tsess', hero.id);
  assert.equal(M.startExplore('tsess', hero.id), p, 'one session at a time');
  const cur = M.__internal.current;
  assert.ok(cur && cur.sim, 'session created');
  assert.ok(M.R.frameFns.size >= 1);
  const ctl = cur.controls();
  ctl.move.y = 1;
  for (let i = 0; i < 90; i++) for (const fn of [...M.R.frameFns]) fn(1 / 30, i / 30);
  assert.ok(cur.sim.pos.z > 3 || cur.sim.pos.x !== 0, 'hero moved');
  assert.ok(Number.isFinite(cur.camera.position.x + cur.camera.position.y + cur.camera.position.z));
  assert.ok(def.last.ups() >= 90);
  ctl.move.y = 0;
  cur.finish(true);
  const res = await p;
  assert.equal(res.quit, true); assert.ok(Array.isArray(res.collected) && Array.isArray(res.quests));
  assert.equal(def.last.disposed, true);
  assert.equal(M.__internal.current, null);
});

test('portal waves fallback uses real enemy ids', async () => {
  const M = await load('real');
  const def = testMap('tw'); const b0 = def.build;
  def.build = () => { const m = b0(); m.pois.push({ id: 'portal_x', type: 'portal', pos: { x: 0, y: 0, z: 1 }, data: { level: 12 } }); return m; };
  const sim = M.makeExploreSim(def, HERO, { save: false });
  const r = sim.interact(sim.poi('portal_x'));
  assert.equal(r.kind, 'portal'); assert.equal(r.config.waves.length, 2); assert.equal(r.config.enemyLevel, 12);
  assert.ok(typeof r.config.waves[0].enemies[0].id === 'string');
});
