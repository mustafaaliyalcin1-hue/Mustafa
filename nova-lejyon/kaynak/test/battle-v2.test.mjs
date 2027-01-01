// battle-v2 tests: battle.js v2 wiring (movers, guard/parry, heavy, fly, lock-on, obstacles, assists/team ult, revive,
// cloneRig, statuses) in two bundles:
//  - "builtin": every peer module of battle.js is stubbed out → exercises battle.js' own fallbacks (built-in mover,
//    built-in team, v1 camera) with small v2 test heroes.
//  - "real": real modules where present (missing files → generated stubs), incl. generated heroes when src/gen exists.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const STUBS = path.join(ROOT, 'test/stubs');
const STUB_V1 = { 'models/humanoid.js': 'combat-empty.js', 'models/enemies.js': 'combat-enemies.js', 'models/animator.js': 'combat-empty.js', 'models/arenas.js': 'combat-empty.js',
  'combat/skills.js': 'combat-empty.js', 'combat/ai.js': 'combat-empty.js', 'combat/hud.js': 'combat-empty.js', 'fx/fx.js': 'combat-empty.js', 'audio/audio.js': 'combat-empty.js',
  'meta/progression.js': 'combat-empty.js' };
const STUB_V2 = ['models/arenaRegistry.js', 'combat/movement.js', 'combat/camera.js', 'combat/team.js', 'combat/destructibles.js', 'combat/bosscine.js',
  'combat/elements.js', 'combat/traits.js', 'audio/voice.js'];

// small v2 hero table: flyer with heavy/air hits + trait/element, a teleporter, a plain fighter
const HEROES_V2 = `
const hit = (o) => ({ dmg: 1, range: 2, arc: 110, anim: 'punch', ...o });
const mk = (id, extra = {}) => ({
  id, name: id.toUpperCase(), title: 'Test', faction: 'test', shardCost: 30, rarity: 2, role: 'savasci', attackType: 'fiziksel', bio: '',
  base: { hp: 1400, atk: 130, def: 60, crit: 10, spd: 6 }, anim: 'brawler',
  model: { body: 'athletic', height: 1.8, colors: { primary: '#3355ff', secondary: '#222', accent: '#fc0', skin: '#e0b48c', glow: '#6ef' }, parts: [] },
  basic: { combo: [hit(), hit({ anim: 'kick' }), hit({ dmg: 1.2 }), hit({ dmg: 2, anim: 'smash', knock: 4 })] },
  skills: [
    { id: id + '_s1', name: 'Halka', desc: '', cd: 6, type: 'aoe', power: 2.5, anim: 'slam', fx: 'energy', color: '#6ef', sfx: 'explosion', params: { radius: 4 } },
    { id: id + '_s2', name: 'Atış', desc: '', cd: 7, type: 'projectile', power: 3, anim: 'shoot', fx: 'energy', color: '#6ef', sfx: 'laser', params: { count: 3, spread: 20, speed: 22 } },
    { id: id + '_s3', name: 'Kalkan', desc: '', cd: 10, type: 'shield', power: 1.5, anim: 'cast', fx: 'light', color: '#fff', sfx: 'shield', params: { amount: 0.2, duration: 6 } },
    { id: id + '_u', name: 'Nova', desc: '', cd: 20, ult: true, type: 'aoe', power: 7, anim: 'roar', fx: 'cosmic', color: '#c8f', sfx: 'ult', params: { radius: 7 } },
  ],
  passive: { name: 'p', desc: '', stat: {} },
  costumes: [{ id: 'base', name: 'Klasik', desc: '', price: { crystals: 0 }, model: {}, bonus: {} }],
  move: { fly: false, teleport: false, airDash: false }, element: 'physical', trait: null,
  ...extra,
});
export const HERO_LIST = [
  mk('v_fly', { move: { fly: true, teleport: false, airDash: true }, element: 'fire', trait: 'can_emici',
    heavy: hit({ dmg: 2.6, range: 2.6, arc: 160, anim: 'smash', knock: 6, launch: 2.5 }), air: hit({ dmg: 1.3, anim: 'kick' }) }),
  mk('v_tele', { move: { fly: false, teleport: true, airDash: false } }),
  mk('v_plain'),
];
export const HERO = Object.fromEntries(HERO_LIST.map(h => [h.id, h]));
export function heroDef(id) { return HERO[id]; }
export function costumeDef(id, cid) { const h = HERO[id]; return h?.costumes.find(c => c.id === cid) || h?.costumes[0]; }
`;

function plugin(mode) {
  return {
    name: 'v2stubs',
    setup(b) {
      b.onResolve({ filter: /^\.\.?\// }, (args) => {
        const abs = path.resolve(args.resolveDir, args.path);
        const rel = path.relative(path.join(ROOT, 'src'), abs).split(path.sep).join('/');
        if (mode === 'builtin' && args.importer.endsWith(path.join('src', 'combat', 'battle.js'))) {
          if (STUB_V1[rel]) return { path: path.join(STUBS, STUB_V1[rel]) };
          if (rel === 'data/heroes.js') return { path: 'heroes-v2', namespace: 'v2heroes' };
          if (STUB_V2.includes(rel)) return { path: path.join(STUBS, 'combat-empty.js') };
        }
        if (fs.existsSync(abs)) return undefined;
        return { path: abs, namespace: 'gen' }; // missing peer file: empty module
      });
      b.onLoad({ filter: /.*/, namespace: 'v2heroes' }, () => ({ contents: HEROES_V2, loader: 'js' }));
      b.onLoad({ filter: /.*/, namespace: 'gen' }, () => ({ contents: '// generated stub\nexport {};', loader: 'js' }));
    },
  };
}
const cache = {};
async function load(mode) {
  if (cache[mode]) return cache[mode];
  const out = path.join(os.tmpdir(), `battle-v2-${mode}-${process.pid}.mjs`);
  const stdin = { contents: `export * from './src/combat/battle.js'; export { HERO as __HERO } from './src/data/heroes.js'; export { on as __on } from './src/core/events.js';`, resolveDir: ROOT, sourcefile: 'entry.js' };
  await build({ stdin, bundle: true, format: 'esm', platform: 'node', outfile: out, logLevel: 'silent', plugins: [plugin(mode)] });
  return (cache[mode] = await import(pathToFileURL(out).href));
}
const quiet = (fn) => { const w = console.warn, e = console.error; console.warn = () => {}; console.error = () => {}; try { return fn(); } finally { console.warn = w; console.error = e; } };
const finiteResult = (r) => {
  for (const k of ['stars', 'time', 'kills', 'damageDealt', 'bossDamage']) assert.ok(Number.isFinite(r[k]), k + ' finite: ' + r[k]);
  assert.ok(Array.isArray(r.heroHpLeft)); for (const h of r.heroHpLeft) assert.ok(h >= 0 && h <= 1);
};
/** scripted controls: press(name) queues a press, hold(name, on), move */
function script() {
  const presses = new Set(), holds = new Set();
  return {
    move: { x: 0, y: 0 },
    press(n) { presses.add(n); }, hold(n, on = true) { if (on) holds.add(n); else holds.delete(n); },
    pressed(n) { const h = presses.has(n); presses.delete(n); return h; },
    held(n) { return holds.has(n); },
    dispose() {},
  };
}
const steps = (h, n, dt = 1 / 30) => { for (let i = 0; i < n; i++) h.step(dt); };
const WAVES = [{ enemies: [{ id: 'm_bot', count: 3 }] }, { enemies: [{ id: 'm_gun', count: 2 }, { id: 'm_bot', count: 2, elite: true }] }, { enemies: [{ id: 'm_bot', count: 1 }], boss: { id: 'b_test', level: 1 } }];

test('builtin: v2 bot (heavy/jump/block/assist/team ult) finishes a wave+boss battle', async () => {
  const B = await load('builtin');
  const r = quiet(() => B.sim({ mode: 'story', team: ['v_fly', 'v_tele', 'v_plain'], enemyLevel: 1, waves: WAVES }, 420));
  finiteResult(r);
  assert.equal(r.finished, true);
  assert.deepEqual(r.errors, []);
  assert.ok(r.damageDealt > 0 && r.kills >= 4, 'kills ' + r.kills);
  if (r.win) assert.equal(r.kills, 9);
});

test('builtin: config.v2=false keeps v1 behaviour', async () => {
  const B = await load('builtin');
  const h = quiet(() => B.makeSimCtx({ v2: false, team: ['v_fly', 'v_plain'], waves: [{ enemies: [{ id: 'm_bot', count: 1 }] }] }, { controls: script() }));
  steps(h, 10);
  assert.equal(h.ctx.player.mover, null, 'no mover without v2');
  assert.equal(h.ctx.team.assist, undefined, 'no team api without v2');
  const r = quiet(() => B.sim({ v2: false, team: ['v_plain', 'v_tele'], waves: [{ enemies: [{ id: 'm_bot', count: 3 }] }] }, 200));
  finiteResult(r); assert.equal(r.finished, true); assert.deepEqual(r.errors, []);
  h.finish();
});

test('builtin: jump, air attack float, landing; fly toggle hover band', async () => {
  const B = await load('builtin');
  const c = script();
  const h = quiet(() => B.makeSimCtx({ team: ['v_fly', 'v_plain'], waves: [{ enemies: [{ id: 'm_bot', count: 1 }] }] }, { controls: c }));
  const ctx = h.ctx, p = ctx.player;
  steps(h, 5);
  assert.ok(p.mover && typeof p.mover.jump === 'function', 'player has a mover');
  c.press('jump'); steps(h, 6);
  assert.ok(p.pos.y > 0.8, 'airborne after jump: ' + p.pos.y);
  assert.equal(ctx.isAirborne(p), true);
  steps(h, 40);
  assert.ok(p.pos.y < 0.01, 'landed: ' + p.pos.y);
  assert.equal(p.mover.grounded, true);
  // fly toggle (hero.move.fly)
  c.press('fly'); steps(h, 60);
  assert.equal(p.mover.state, 'fly');
  assert.ok(p.pos.y >= 2.3 && p.pos.y <= 6.3, 'hover height ' + p.pos.y);
  c.hold('jump'); steps(h, 60); c.hold('jump', false);
  assert.ok(p.pos.y > 3.4, 'climbs while flying ' + p.pos.y);
  c.press('fly'); steps(h, 60);
  assert.notEqual(p.mover.state, 'fly'); assert.ok(p.pos.y < 0.01, 'back on the ground');
  // a hero without move.fly can't fly
  assert.equal(ctx.switchTo(0), true); steps(h, 3);
  c.press('fly'); steps(h, 10);
  assert.notEqual(ctx.player.mover.state, 'fly');
  assert.deepEqual(h.errors, []);
  h.finish();
});

test('builtin: block −70% frontal, perfect parry stuns the attacker, back hits are not blocked', async () => {
  const B = await load('builtin');
  const c = script();
  const h = quiet(() => B.makeSimCtx({ team: ['v_plain'], waves: [{ enemies: [{ id: 'm_bot', count: 1 }] }] }, { controls: c }));
  const ctx = h.ctx, p = ctx.player;
  steps(h, 50);
  const e = ctx.units.find(u => u.side === 'enemy' && u.alive);
  assert.ok(e);
  e.busyUntil = Infinity; // keep the enemy still
  e.pos.set(p.pos.x, 0, p.pos.z + 2); p.facing = 0; // enemy in front (+Z)
  p.invulnUntil = 0;
  const avg = (fn, n = 40) => { let s = 0; for (let i = 0; i < n; i++) { p.hp = p.maxHp; p.shield = 0; p.invulnUntil = 0; s += fn(); } return s / n; };
  const open = avg(() => ctx.damage(e, p, 1, { crit: false, noHitstop: true }));
  c.hold('block'); steps(h, 10); // guard held long enough that it's no longer a perfect parry
  assert.equal(p.blocking, true);
  p.facing = 0;
  const blocked = avg(() => ctx.damage(e, p, 1, { crit: false, noHitstop: true }));
  assert.ok(blocked < open * 0.4 && blocked > open * 0.2, `blocked ${blocked} vs open ${open}`);
  // from behind: full damage
  e.pos.set(p.pos.x, 0, p.pos.z - 2);
  const back = avg(() => ctx.damage(e, p, 1, { crit: false, noHitstop: true }));
  assert.ok(back > open * 0.8, 'back hit not blocked');
  c.hold('block', false); steps(h, 2);
  assert.equal(p.blocking, false);
  // perfect parry: press block right before the hit
  e.pos.set(p.pos.x, 0, p.pos.z + 2); e.busyUntil = 0; e.stunUntil = 0;
  c.hold('block'); steps(h, 2); p.facing = 0;
  p.hp = p.maxHp; p.invulnUntil = 0;
  const d = ctx.damage(e, p, 1, { crit: false });
  assert.equal(d, 0, 'parry negates');
  assert.ok(e.stunUntil > ctx.time + 0.8, 'attacker stunned ~1 s');
  c.hold('block', false);
  assert.deepEqual(h.errors, []);
  h.finish();
});

test('builtin: heavy (button + hold) launches, juggle, lock-on, teleport dodge', async () => {
  const B = await load('builtin');
  const c = script();
  const h = quiet(() => B.makeSimCtx({ team: ['v_fly', 'v_tele'], enemyLevel: 30, waves: [{ enemies: [{ id: 'm_bot', count: 2 }] }] }, { controls: c }));
  const ctx = h.ctx, p = ctx.player;
  steps(h, 50);
  const foes = ctx.units.filter(u => u.side === 'enemy' && u.alive);
  assert.equal(foes.length, 2);
  for (const f of foes) { f.busyUntil = ctx.time + 0.5; }
  const e = foes[0];
  e.pos.set(p.pos.x, 0, p.pos.z + 1.6); foes[1].pos.set(p.pos.x + 8, 0, p.pos.z - 8);
  p.facing = 0;
  c.press('heavy'); steps(h, 1);
  assert.equal(p.state, 'attack');
  assert.ok(p.busyUntil - ctx.time >= 0.5, 'heavy is a long swing');
  let maxY = 0; for (let i = 0; i < 20; i++) { h.step(1 / 30); maxY = Math.max(maxY, e.pos.y); }
  assert.ok(maxY > 1, 'heavy launched the target: ' + maxY);
  steps(h, 60);
  // hold attack ≥ 0.35 s → exactly one heavy per hold
  e.pos.set(p.pos.x, 0, p.pos.z + 1.6); e.busyUntil = 0;
  let heavies = 0; const off = B.__on('heroHeavy', () => heavies++);
  c.hold('attack'); steps(h, 45); c.hold('attack', false); steps(h, 30);
  off?.();
  assert.equal(heavies, 1, 'one heavy per hold');
  // lock-on cycles targets and clears after the last
  c.press('lockon'); steps(h, 1);
  assert.ok(ctx.lockTarget && ctx.lockTarget.side === 'enemy', 'locked on');
  const first = ctx.lockTarget;
  c.press('lockon'); steps(h, 1);
  assert.ok(ctx.lockTarget !== first, 'cycled');
  c.press('lockon'); steps(h, 1);
  assert.equal(ctx.lockTarget, null, 'cleared');
  // teleport dodge (move.teleport)
  assert.equal(ctx.switchTo(0), true); steps(h, 5);
  const q = ctx.player; q.dodgeCd = 0; q.stunUntil = 0; q.busyUntil = 0;
  const x0 = q.pos.x, z0 = q.pos.z;
  c.press('dodge'); steps(h, 1);
  assert.ok(Math.hypot(q.pos.x - x0, q.pos.z - z0) > 4, 'blinked');
  assert.deepEqual(h.errors, []);
  h.finish();
});

test('builtin: obstacles block units and projectiles; revive; cloneRig; assist; team ult', async () => {
  const B = await load('builtin');
  const c = script();
  const h = quiet(() => B.makeSimCtx({ team: ['v_plain', 'v_tele', 'v_fly'], enemyLevel: 20, waves: [{ enemies: [{ id: 'm_bot', count: 3 }] }] }, { controls: c }));
  const ctx = h.ctx, p = ctx.player, T = ctx.THREE;
  steps(h, 50);
  // wall across +Z in front of the player (enemy-side wall blocks heroes)
  const wall = { a: { x: p.pos.x - 5, z: p.pos.z + 2 }, b: { x: p.pos.x + 5, z: p.pos.z + 2 }, width: 0.8, side: 'enemy', until: ctx.time + 30 };
  ctx.obstacles.push(wall);
  for (const u of ctx.units) if (u.side === 'enemy') { u.busyUntil = Infinity; u.pos.set(p.pos.x + 12, 0, p.pos.z + 12); }
  c.move.y = 0; const want = new T.Vector3(0, 0, 1); // walk toward +Z in world space through the camera basis
  for (let i = 0; i < 60; i++) {
    const f = ctx.camBasis.f, r = ctx.camBasis.r; // world dir → camera-relative input
    c.move.x = want.x * r.x + want.z * r.z; c.move.y = want.x * f.x + want.z * f.z;
    h.step(1 / 30);
  }
  c.move.x = c.move.y = 0;
  assert.ok(p.pos.z < wall.a.z - p.radius + 0.15, `stopped by the wall: z=${p.pos.z.toFixed(2)} wall=${wall.a.z}`);
  // projectile from the hero is stopped by an enemy-side wall
  const e = ctx.units.find(u => u.side === 'enemy');
  e.pos.set(p.pos.x, 0, p.pos.z + 6); const hp0 = e.hp;
  ctx.spawnProjectile({ src: p, dir: new T.Vector3(0, 0, 1), speed: 40, range: 30, radius: 0.3, mult: 1, color: '#fff', kind: 'bolt' });
  steps(h, 30);
  assert.equal(e.hp, hp0, 'wall ate the projectile');
  wall.until = ctx.time - 1; steps(h, 2);
  assert.equal(ctx.obstacles.includes(wall), false, 'expired walls are pruned');
  // revive
  const bench = ctx.benched[0];
  bench.alive = false; bench.hp = 0; bench.state = 'dead';
  assert.equal(ctx.reviveHero(bench, 0.4), true);
  assert.ok(bench.alive && Math.abs(bench.hp - bench.maxHp * 0.4) < 1);
  // cloneRig
  const rig = ctx.cloneRig(p);
  assert.ok(rig && rig.root && rig.root.isObject3D && rig.bones.handR, 'clone rig');
  rig.dispose();
  // assist: benched hero appears, then leaves; cooldown
  for (const u of ctx.units) if (u.side === 'enemy') u.pos.set(p.pos.x + 2, 0, p.pos.z - 2);
  const a = ctx.benched[0];
  assert.equal(ctx.team.assist(1), true);
  assert.equal(ctx.team.assist(1), false, 'assist on cooldown');
  steps(h, 5);
  assert.ok(ctx.units.includes(a) && a.rig.root.visible, 'assist on field');
  assert.equal(ctx.enemiesOf(ctx.units.find(u => u.side === 'enemy')).includes(a), false, 'assist untargetable');
  steps(h, 80);
  assert.equal(ctx.units.includes(a), false, 'assist left'); assert.equal(a.benched, true);
  // team ult
  assert.equal(ctx.team.teamUlt(), false, 'gauge empty');
  ctx.team.gauge = 100;
  const dmg0 = ctx.damageDealt;
  c.press('teamult'); steps(h, 150);
  assert.ok(ctx.team.gauge < 100, 'gauge spent');
  assert.ok(ctx.damageDealt > dmg0, 'team ult dealt damage');
  assert.equal(ctx.player, p);
  assert.ok(!ctx.units.some(u => u.side === 'hero' && u.kind === 'hero' && u !== ctx.player), 'helpers left');
  assert.deepEqual(h.errors, []);
  h.finish();
});

test('real: v2 battle with real peer modules runs clean', async (t) => {
  let B;
  try { B = await load('real'); } catch (e) { t.skip('real bundle failed: ' + (e.errors?.[0]?.text || e.message)); return; }
  const c = script();
  const h = quiet(() => B.makeSimCtx({ mode: 'story', arena: 'sehir', team: ['vektor', 'buzkiran', 'sancak'], enemyLevel: 1, waves: [{ enemies: [{ id: 'm_robot', count: 2 }] }] }, { controls: c }));
  const ctx = h.ctx, p = ctx.player;
  quiet(() => steps(h, 30));
  assert.ok(p.mover, 'mover');
  c.press('jump'); quiet(() => steps(h, 8));
  assert.ok(p.pos.y > 0.5, 'jumped with the real mover: ' + p.pos.y);
  quiet(() => steps(h, 40));
  assert.ok(p.pos.y < 0.05, 'landed');
  assert.equal(typeof ctx.team.assist, 'function');
  assert.ok(Number.isFinite(ctx.team.gauge));
  assert.deepEqual(h.errors, []);
  quiet(() => h.finish());
  const r = quiet(() => B.sim({ mode: 'story', arena: 'sehir', team: ['vektor', 'buzkiran', 'sancak'], enemyLevel: 1,
    waves: [{ enemies: [{ id: 'm_robot', count: 3 }] }, { enemies: [{ id: 'm_robot', count: 2 }], boss: { id: 'b_mekanik_ejder', level: 1 } }] }, 400));
  finiteResult(r);
  assert.deepEqual(r.errors, []);
  assert.ok(r.damageDealt > 0);
  console.log('real v2 result:', JSON.stringify({ win: r.win, stars: r.stars, time: r.time, kills: r.kills, finished: r.finished }));
});

test('real: generated heroes (src/gen) fight with v2 features', async (t) => {
  if (!fs.existsSync(path.join(ROOT, 'src/gen/generator.js'))) { t.skip('no src/gen'); return; }
  let B;
  try { B = await load('real'); } catch (e) { t.skip('real bundle failed: ' + (e.message)); return; }
  const H = B.__HERO || {};
  const ids = Object.keys(H).filter(k => /^g\d{4}$/.test(k));
  if (ids.length < 3) { t.skip('generator not wired into the registry yet'); return; }
  const pickTeam = (i) => [ids[i % ids.length], ids[(i * 7 + 3) % ids.length], ids[(i * 13 + 11) % ids.length]];
  for (const i of [0, 501, 1337]) {
    const team = pickTeam(i);
    const r = quiet(() => B.sim({ mode: 'story', arena: 'arena', team, enemyLevel: 1, waves: [{ enemies: [{ id: 'm_robot', count: 3 }] }] }, 180));
    finiteResult(r);
    assert.deepEqual(r.errors, [], 'errors with ' + team.join(','));
    assert.ok(r.damageDealt > 0, 'damage with ' + team.join(','));
  }
  // fly toggle on a generated flyer if one exists
  const flyer = ids.find(k => H[k]?.move?.fly);
  if (flyer) {
    const c = script();
    const h = quiet(() => B.makeSimCtx({ team: [flyer], waves: [{ enemies: [{ id: 'm_robot', count: 1 }] }] }, { controls: c }));
    quiet(() => steps(h, 20)); c.press('fly'); quiet(() => steps(h, 60));
    assert.equal(h.ctx.player.mover.state, 'fly', 'generated flyer flies');
    assert.deepEqual(h.errors, []);
    quiet(() => h.finish());
  }
});
