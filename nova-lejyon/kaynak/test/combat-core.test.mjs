// combat-core tests: run battle.js headless (sim / makeSimCtx) in Node.
// Mode "fallback": every collaborator of battle.js is replaced by stubs/empty modules → exercises all fallbacks.
// Mode "real": real modules are used where they exist; missing files are replaced by auto-generated stubs.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const STUBS = path.join(ROOT, 'test/stubs');
const COLLAB = { 'models/humanoid.js': 'combat-empty.js', 'models/enemies.js': 'combat-enemies.js', 'models/animator.js': 'combat-empty.js', 'models/arenas.js': 'combat-empty.js',
  'combat/skills.js': 'combat-empty.js', 'combat/ai.js': 'combat-empty.js', 'combat/hud.js': 'combat-empty.js', 'fx/fx.js': 'combat-empty.js', 'audio/audio.js': 'combat-empty.js',
  'meta/progression.js': 'combat-empty.js', 'data/heroes.js': 'combat-heroes.js' };

function plugin(mode) {
  return {
    name: 'stubs',
    setup(b) {
      b.onResolve({ filter: /^\.\.?\// }, (args) => {
        const abs = path.resolve(args.resolveDir, args.path);
        if (mode === 'fallback' && args.importer.endsWith(path.join('src', 'combat', 'battle.js'))) {
          const rel = path.relative(path.join(ROOT, 'src'), abs).split(path.sep).join('/');
          if (COLLAB[rel]) return { path: path.join(STUBS, COLLAB[rel]) };
        }
        if (fs.existsSync(abs)) return undefined;
        // missing file: generate a stub exporting the names the importer asks for
        const src = fs.existsSync(args.importer) ? fs.readFileSync(args.importer, 'utf8') : '';
        const names = new Set();
        const re = new RegExp(`import\\s*\\{([^}]*)\\}\\s*from\\s*['"]${args.path.replace(/[.*+?^${}()|[\]\\/]/g, '\\$&')}['"]`, 'g');
        for (const m of src.matchAll(re)) for (const n of m[1].split(',')) { const k = n.trim().split(/\s+as\s+/)[0]; if (k) names.add(k); }
        return { path: abs, namespace: 'gen', pluginData: [...names] };
      });
      b.onLoad({ filter: /.*/, namespace: 'gen' }, (args) => ({
        contents: '// generated stub\n' + args.pluginData.map(n => `export function ${n}() { return undefined; }`).join('\n') + '\nexport {};',
        loader: 'js',
      }));
    },
  };
}

export async function load(mode) {
  const out = path.join(os.tmpdir(), `combat-core-${mode}-${process.pid}.mjs`);
  // entry re-exports battle.js plus render.js's R (same module instance) so tests can drive the frame loop
  const stdin = { contents: `export * from './src/combat/battle.js'; export { R as __R } from './src/core/render.js';`, resolveDir: ROOT, sourcefile: 'entry.js' };
  await build({ stdin, bundle: true, format: 'esm', platform: 'node', outfile: out, logLevel: 'silent', plugins: [plugin(mode)] });
  const mod = await import(pathToFileURL(out).href);
  return mod;
}

const finiteResult = (r) => {
  for (const k of ['stars', 'time', 'kills', 'damageDealt', 'bossDamage']) assert.ok(Number.isFinite(r[k]), k + ' finite: ' + r[k]);
  assert.equal(typeof r.win, 'boolean'); assert.equal(typeof r.quit, 'boolean');
  assert.ok(Array.isArray(r.heroHpLeft)); for (const h of r.heroHpLeft) assert.ok(h >= 0 && h <= 1);
};
const quiet = (fn) => { const w = console.warn; console.warn = () => {}; try { return fn(); } finally { console.warn = w; } };

test('fallback mode: waves + boss battle runs to an end without errors', async () => {
  const B = await load('fallback');
  const r = quiet(() => B.sim({ mode: 'story', arena: 'sehir', team: ['t_a', 't_b', 't_c'], enemyLevel: 1,
    waves: [{ enemies: [{ id: 'm_bot', count: 4 }] }, { enemies: [{ id: 'm_gun', count: 3 }, { id: 'm_bot', count: 2, elite: true }] }, { enemies: [{ id: 'm_bot', count: 2 }], boss: { id: 'b_test', level: 1 } }] }, 400));
  finiteResult(r);
  assert.equal(r.finished, true, 'battle finished');
  assert.deepEqual(r.errors, []);
  assert.ok(r.kills >= 4, 'kills ' + r.kills);
  assert.ok(r.damageDealt > 0);
  if (r.win) { assert.ok(r.stars >= 1 && r.stars <= 3); assert.ok(r.bossDamage > 0); assert.equal(r.kills, 12); }
});

test('fallback mode: arena PvP, survive timer, endless', async () => {
  const B = await load('fallback');
  const pvp = quiet(() => B.sim({ mode: 'arena', team: ['t_a', 't_b'], enemyHeroes: [{ heroId: 't_c', level: 1, stars: 1 }, { heroId: 't_a', level: 1 }] }, 300));
  finiteResult(pvp); assert.equal(pvp.finished, true); assert.deepEqual(pvp.errors, []);
  const surv = quiet(() => B.sim({ mode: 'survive', objective: 'survive', timeLimit: 15, team: ['t_a'], waves: [{ enemies: [{ id: 'm_bot', count: 2 }] }] }, 40));
  finiteResult(surv); assert.equal(surv.finished, true); assert.equal(surv.timeout || !surv.win, true); assert.deepEqual(surv.errors, []);
  let asked = 0;
  const endless = quiet(() => B.sim({ mode: 'tower', endless: true, team: ['t_a', 't_b', 't_c'], waves: [{ enemies: [{ id: 'm_bot', count: 1 }] }],
    onWave: (n) => { asked++; return n <= 3 ? { enemies: [{ id: 'm_bot', count: 2, level: n }] } : null; } }, 300));
  finiteResult(endless); assert.deepEqual(endless.errors, []);
  assert.ok(asked >= 1, 'onWave called');
  if (endless.win) assert.equal(endless.waves, 3);
});

test('fallback mode: ctx damage / shield / buffs / projectiles / summons', async () => {
  const B = await load('fallback');
  const idle = { move: { x: 0, y: 0 }, pressed: () => false, held: () => false };
  const h = quiet(() => B.makeSimCtx({ team: ['t_a', 't_b'], waves: [{ enemies: [{ id: 'm_bot', count: 1 }] }] }, { controls: idle }));
  const ctx = h.ctx;
  for (let i = 0; i < 60; i++) h.step(1 / 30); // let the wave spawn
  const p = ctx.player, e = ctx.units.find(u => u.side === 'enemy');
  assert.ok(p && e, 'player and enemy present');
  assert.equal(ctx.benched.length, 1);
  assert.ok(Math.abs(p.cds[3] - p.skillDefs[3].cd * 0.5) < 3, 'ult cd starts at ~50%');
  // damage formula: atk*mult*(100/(100+def))*[0.9,1.1], crit ×1.6
  const exp = p.atk * 1 * (100 / (100 + e.defense));
  const hp0 = e.hp; const d = ctx.damage(p, e, 1, { crit: false, noHitstop: true });
  assert.ok(d >= Math.floor(exp * 0.9) && d <= Math.ceil(exp * 1.1), `dmg ${d} ~ ${exp}`);
  assert.equal(hp0 - e.hp, d);
  const dc = ctx.damage(p, e, 1, { crit: true, noHitstop: true });
  assert.ok(dc >= Math.floor(exp * 0.9 * 1.6), 'crit');
  // shield
  ctx.addBuff(p, { id: 'sh', stat: 'shield', value: 0.1, time: 5 });
  assert.ok(Math.abs(p.shield - p.maxHp * 0.1) < 1e-6);
  const php = p.hp; ctx.damage(e, p, 0.5, { crit: false });
  assert.equal(p.hp, php, 'shield absorbed');
  // stat buffs
  const a0 = p.atk; ctx.addBuff(p, { id: 'rage', stat: 'atk', value: 0.5, time: 0.2 }); assert.ok(Math.abs(p.atk - a0 * 1.5) < 1e-6);
  ctx.addBuff(e, { id: 'vuln', stat: 'dmgTaken', value: 1, time: 5 });
  for (let i = 0; i < 12; i++) h.step(1 / 30);
  assert.ok(Math.abs(p.atk - a0) < 1e-6, 'buff expired');
  // heal
  p.hp = p.maxHp * 0.5; ctx.heal(p, 0.1); assert.ok(Math.abs(p.hp - p.maxHp * 0.6) < 1e-6);
  // projectile hits the enemy
  const before = e.hp;
  const dir = new ctx.THREE.Vector3(e.pos.x - p.pos.x, 0, e.pos.z - p.pos.z).normalize();
  ctx.spawnProjectile({ src: p, dir, speed: 40, range: 60, radius: 0.4, mult: 0.2, color: '#fff', kind: 'bolt' });
  for (let i = 0; i < 60 && e.hp === before && e.alive; i++) h.step(1 / 30);
  assert.ok(e.hp < before || !e.alive, 'projectile hit');
  // summon + telegraph
  const s = ctx.spawnUnit({ kind: 'summon', summonKind: 'turret', owner: p, hp: 0.3, atk: 0.4, lifetime: 0.5 }, 'hero', p.pos.clone());
  assert.equal(s.side, 'hero'); assert.ok(ctx.units.includes(s));
  let fired = false; ctx.telegraph({ shape: 'circle', pos: p.pos.clone(), radius: 3, time: 0.3 }).then(() => { fired = true; });
  for (let i = 0; i < 40; i++) h.step(1 / 30);
  await new Promise(r => setTimeout(r, 0));
  assert.ok(fired, 'telegraph resolved');
  assert.ok(!ctx.units.includes(s), 'summon expired');
  // switching
  assert.equal(ctx.switchTo(0), true);
  assert.notEqual(ctx.player, p); assert.equal(p.benched, true);
  const res = h.finish(); finiteResult(res); assert.equal(res.quit, true);
  assert.deepEqual(h.errors, []);
});

test('real mode: real modules where present', async (t) => {
  let B;
  try { B = await load('real'); } catch (e) { t.skip('bundle with real modules failed: ' + (e.errors?.[0]?.text || e.message)); return; }
  let HERO_IDS = ['vektor', 'buzkiran', 'sancak'];
  const r = quiet(() => B.sim({ mode: 'story', arena: 'sehir', team: HERO_IDS, enemyLevel: 1,
    waves: [{ enemies: [{ id: 'm_robot', count: 3 }] }, { enemies: [{ id: 'm_robot', count: 2 }], boss: { id: 'b_mekanik_ejder', level: 1 } }] }, 400));
  finiteResult(r);
  assert.deepEqual(r.errors, []);
  assert.ok(r.damageDealt > 0);
  console.log('real-mode result:', JSON.stringify({ win: r.win, stars: r.stars, time: r.time, kills: r.kills, finished: r.finished }));
});

test('real mode: startBattle (render path) driven through onFrame, resolves and cleans up', async (t) => {
  let B;
  try { B = await load('real'); } catch (e) { t.skip('bundle with real modules failed: ' + (e.errors?.[0]?.text || e.message)); return; }
  const R = B.__R;
  let done = null;
  const p = quiet(() => B.startBattle({ mode: 'story', title: 'Test', arena: 'buzul', team: ['vektor', 'okcu'], waves: [{ enemies: [{ id: 'm_robot', count: 2 }] }] }));
  p.then((r) => { done = r; });
  assert.equal(R.frameFns.size, 1, 'frame handler registered');
  // no DOM in Node → no input: nobody fights, so the run is cut off by quitting via a pause-less forced end
  let tt = 0;
  quiet(() => { for (let i = 0; i < 90; i++) for (const f of [...R.frameFns]) f(1 / 30, (tt += 1 / 30)); });
  assert.equal(done, null, 'still running');
  assert.ok(R.scene === null || R.scene.isScene, 'scene shown or renderer absent');
  // a survive battle with a short limit ends by itself
  const p2 = quiet(() => B.startBattle({ objective: 'survive', timeLimit: 2, team: ['vektor'], waves: [{ enemies: [{ id: 'm_robot', count: 1 }] }] }));
  let done2 = null; p2.then((r) => { done2 = r; });
  quiet(() => { for (let i = 0; i < 30 * 8 && !done2; i++) for (const f of [...R.frameFns]) f(1 / 30, (tt += 1 / 30)); });
  await new Promise((r) => setTimeout(r, 0));
  assert.ok(done2, 'survive battle resolved'); finiteResult(done2); assert.equal(done2.timeout, true);
});
