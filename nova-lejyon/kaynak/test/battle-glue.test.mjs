// battle-glue tests: config fields other modules pass to battle.js (startHp, allyNpc, anchor + survive, timeFreeze, onStart /
// onTick, maxCombo/comboGrade, talent specials, enemy hero costume + enemy alt ids, camera range, directional hit anims,
// lookTarget) — headless via makeSimCtx / sim. Real modules everywhere except meta/progression.js (imported by battle.js),
// which is replaced by a stub whose talentSpecials / elementPower / traitPower the tests control.
// Plus ai.js: lowering the guard plays 'idle' (animator 'block' is a held state).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const PROG_STUB = `
const G = () => (globalThis.__BG || (globalThis.__BG = { specials: {}, ep: 1, tp: 1 }));
const stats = (lv = 10) => ({ hp: 4000 + lv * 200, atk: 260 + lv * 12, def: 90, crit: 10, spd: 6, power: 1000 });
export function heroStats(id) { return { ...stats(10), elementPower: G().ep, traitPower: G().tp }; }
export function heroStatsAt(id, level = 1) { return stats(level); }
export function skillMult() { return 1; }
export function talentSpecials(id) { return G().specials[id] || []; }
`;
function plugin() {
  return {
    name: 'glue',
    setup(b) {
      b.onResolve({ filter: /^\.\.?\// }, (args) => {
        const abs = path.resolve(args.resolveDir, args.path);
        const rel = path.relative(path.join(ROOT, 'src'), abs).split(path.sep).join('/');
        if (rel === 'meta/progression.js' && args.importer.endsWith(path.join('src', 'combat', 'battle.js'))) return { path: 'prog', namespace: 'progstub' };
        if (fs.existsSync(abs)) return undefined;
        return { path: abs, namespace: 'gen' };
      });
      b.onLoad({ filter: /.*/, namespace: 'progstub' }, () => ({ contents: PROG_STUB, loader: 'js' }));
      b.onLoad({ filter: /.*/, namespace: 'gen' }, () => ({ contents: '// generated stub\nexport {};', loader: 'js' }));
    },
  };
}
let mod = null;
async function load() {
  if (mod) return mod;
  const out = path.join(os.tmpdir(), `battle-glue-${process.pid}.mjs`);
  const stdin = {
    contents: `export * from './src/combat/battle.js'; export { HERO as __HERO } from './src/data/heroes.js'; export { STARTER_HEROES as __STARTERS } from './src/data/roster.js';
export { on as __on } from './src/core/events.js'; export { SAGA as __SAGA2 } from './src/story/saga2.js'; export { comboGrade as __comboGrade } from './src/combat/hud.js';`,
    resolveDir: ROOT, sourcefile: 'entry.js',
  };
  await build({ stdin, bundle: true, format: 'esm', platform: 'node', outfile: out, logLevel: 'silent', plugins: [plugin()] });
  mod = await import(pathToFileURL(out).href);
  await new Promise(r => setTimeout(r, 30)); // lazy talents.js import inside battle.js
  return mod;
}
const quiet = (fn) => { const w = console.warn, e = console.error; console.warn = () => {}; console.error = () => {}; try { return fn(); } finally { console.warn = w; console.error = e; } };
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
const steps = (h, n, dt = 1 / 30) => { for (let i = 0; i < n; i++) quiet(() => h.step(dt)); };
const W1 = [{ enemies: [{ id: 'm_golge', count: 2 }] }];
const resetG = () => { globalThis.__BG = { specials: {}, ep: 1, tp: 1 }; };

test('startHp: array and map forms carry hp; ≤0 starts fallen; first living hero leads', async () => {
  const B = await load(); resetG();
  const team = B.__STARTERS.slice(0, 3);
  const h = quiet(() => B.makeSimCtx({ team, waves: W1, startHp: [0, 0.5, 1] }, { controls: script() }));
  const [a, b, c] = h.ctx.team;
  assert.equal(a.alive, false, 'hero 1 starts fallen');
  assert.equal(h.ctx.player, b, 'first living hero is active');
  assert.ok(Math.abs(b.hp / b.maxHp - 0.5) < 0.01, 'hero 2 at 50%: ' + b.hp / b.maxHp);
  assert.equal(c.hp, c.maxHp);
  steps(h, 10);
  const r = quiet(() => h.finish());
  assert.equal(r.heroHpLeft[0], 0);
  assert.ok(r.heroHpLeft[1] > 0.4 && r.heroHpLeft[1] <= 0.5);
  const h2 = quiet(() => B.makeSimCtx({ team, waves: W1, startHp: { [team[2]]: 0.25 } }, { controls: script() }));
  assert.ok(Math.abs(h2.ctx.team[2].hp / h2.ctx.team[2].maxHp - 0.25) < 0.01, 'map form');
  assert.equal(h2.ctx.team[0].hp, h2.ctx.team[0].maxHp);
  quiet(() => h2.finish());
  const h3 = quiet(() => B.makeSimCtx({ team, waves: W1, startHp: [0, 0, 0] }, { controls: script() }));
  assert.ok(h3.ctx.team.every(u => u.alive), 'all-zero startHp is ignored');
  quiet(() => h3.finish());
});

test('allyNpc: AI hero ally fights on the hero side; escort NPC follows, its death loses the battle', async () => {
  const B = await load(); resetG();
  const team = B.__STARTERS.slice(0, 2);
  const allyHero = Object.keys(B.__HERO).find(id => !team.includes(id));
  const cfg = {
    team, enemyLevel: 1, waves: [{ enemies: [{ id: 'm_golge', count: 3 }] }],
    allyNpc: [{ heroId: allyHero, level: 40, stars: 5, tier: 2 }, { id: 'npc_ela', name: 'Ela', level: 20, role: 'escort' }],
  };
  const h = quiet(() => B.makeSimCtx(cfg, { controls: script() })); // the player stands still: only the ally fights
  const ctx = h.ctx;
  assert.equal(ctx.allies.length, 2);
  const [ally, ela] = ctx.allies;
  assert.ok(ally.isAlly && ally.side === 'hero' && ally.kind === 'hero' && ally.allyRole === 'ally');
  assert.equal(ally.id, allyHero); assert.ok(ally.ai && !ally.ai.fallback, 'ally uses ai.js');
  assert.equal(ela.allyRole, 'escort'); assert.equal(ela.npcName, 'Ela'); assert.ok(ela.ai.escort, 'escort follow AI');
  assert.ok(ela.def.model && ela.def.npc, 'NPC built from the saga NPC spec');
  assert.ok(!ctx.team.includes(ally) && !ctx.team.includes(ela), 'allies are not team members');
  assert.equal(ctx.escorts.length, 1);
  steps(h, 30 * 25);
  assert.ok(ctx.kills >= 1, 'the ally killed enemies on its own: ' + ctx.kills);
  assert.ok(Math.hypot(ela.pos.x - ctx.player.pos.x, ela.pos.z - ctx.player.pos.z) < 9, 'escort stays near the player');
  quiet(() => h.finish());
  // escort dies → defeat
  const h2 = quiet(() => B.makeSimCtx({ ...cfg, allyNpc: { id: 'npc_ela', name: 'Ela', level: 20, role: 'escort' } }, { controls: script() }));
  let res = null; h2.onEnd = (r) => { res = r; };
  steps(h2, 10);
  h2.ctx.kill(h2.ctx.escorts[0]);
  steps(h2, 30 * 4);
  assert.ok(res, 'battle ended');
  assert.equal(res.win, false); assert.equal(res.reason, 'escort');
  assert.equal(res.allies[0].alive, false);
});

test('anchor + survive: static defend target, raided by enemies, destroyed → defeat; saga stage lookup', async () => {
  const B = await load(); resetG();
  const team = B.__STARTERS.slice(0, 3);
  const cfg = { team, enemyLevel: 1, objective: 'survive', timeLimit: 40, waves: [{ enemies: [{ id: 'm_golge', count: 6 }] }], anchor: { id: 'capa', name: 'Test Çapası', hp: 0.35 } };
  const h = quiet(() => B.makeSimCtx(cfg, { controls: script() }));
  const ctx = h.ctx, a = ctx.anchor;
  const sum = ctx.team.reduce((s, u) => s + u.maxHp, 0);
  assert.ok(a && a.kind === 'anchor' && a.side === 'hero' && a.isAnchor);
  assert.ok(Math.abs(a.maxHp - Math.round(0.35 * 1.5 * sum)) <= 1, 'hp fraction of team max hp');
  const home = a.pos.clone();
  steps(h, 60);
  const raiders = ctx.units.filter(u => u.side === 'enemy' && u.tauntedBy === a).length;
  assert.ok(raiders >= 1, 'some enemies raid the anchor: ' + raiders);
  quiet(() => ctx.damage(ctx.units.find(u => u.side === 'enemy' && u.alive), a, 2, { knock: 8 }));
  assert.ok(a.hp < a.maxHp, 'anchor takes damage');
  steps(h, 20);
  assert.ok(a.pos.distanceTo(home) < 1e-6, 'anchor never moves');
  let res = null; h.onEnd = (r) => { res = r; };
  ctx.kill(a); steps(h, 30 * 4);
  assert.ok(res && res.win === false && res.reason === 'anchor', 'destroyed anchor → defeat');
  assert.equal(res.anchorHp, 0);
  // engine didn't pass the anchor: battle looks it up from the saga stage
  const ms = B.__SAGA2.chapters.flatMap(c => c.missions).find(m => m.stages.some(s => s.anchor));
  const si = ms.stages.findIndex(s => s.anchor);
  const h2 = quiet(() => B.makeSimCtx({ team, waves: W1, objective: 'survive', timeLimit: 30, missionId: ms.id, stageIdx: si }, { controls: script() }));
  assert.ok(h2.ctx.anchor, 'anchor from saga stage ' + ms.id);
  assert.equal(h2.ctx.anchor.npcName, ms.stages[si].anchor.name);
  quiet(() => h2.finish());
  // survive win with the anchor standing
  const r = quiet(() => B.sim({ ...cfg, timeLimit: 12 }, 30));
  assert.equal(r.finished, true); assert.deepEqual(r.errors, []);
  if (r.anchorHp > 0 && r.heroHpLeft.some(x => x > 0)) assert.equal(r.win, true);
});

test('modifiers.timeFreeze: enemies freeze periodically (pose, AI, shots), then resume; target heroes', async () => {
  const B = await load(); resetG();
  const team = B.__STARTERS.slice(0, 2);
  const h = quiet(() => B.makeSimCtx({ team, waves: W1, modifiers: { timeFreeze: { every: 6, duration: 2 } } }, { controls: script() }));
  const ctx = h.ctx;
  let ev = null; const off = B.__on('timeFreeze', (e) => { ev = e; });
  steps(h, Math.round(30 * 4.3)); // first freeze at max(4, 0.7 × every)
  const foes = ctx.units.filter(u => u.side === 'enemy' && u.alive);
  assert.ok(foes.length >= 1);
  assert.ok(ev && ev.target === 'enemies' && ev.units >= 1, 'freeze event');
  for (const f of foes) { assert.ok(f._tfUntil > ctx.time, 'frozen'); assert.ok(f.stunUntil > ctx.time); }
  const p0 = foes.map(f => f.pos.clone());
  assert.ok(!(ctx.player._tfUntil > ctx.time), 'player not frozen');
  steps(h, 30);
  foes.forEach((f, i) => assert.ok(f.pos.distanceTo(p0[i]) < 0.3, 'frozen enemies stay put'));
  steps(h, 45);
  assert.ok(foes.every(f => !(f._tfUntil > ctx.time) && !(f.stunUntil > ctx.time)), 'time flows again');
  off?.();
  quiet(() => h.finish());
  const h2 = quiet(() => B.makeSimCtx({ team, waves: W1, modifiers: { timeFreeze: { every: 5, duration: 1.5, target: 'heroes' } } }, { controls: script() }));
  steps(h2, Math.round(30 * 4.2));
  assert.ok(h2.ctx.player._tfUntil > h2.ctx.time, 'heroes frozen with target heroes');
  assert.ok(h2.ctx.units.filter(u => u.side === 'enemy').every(u => !(u._tfUntil > h2.ctx.time)));
  quiet(() => h2.finish());
});

test('onStart(ctx) hook + ctx.onTick; result.maxCombo / comboGrade', async () => {
  const B = await load(); resetG();
  let started = 0, ticks = 0, extra = 0, seenUnits = 0;
  const cfg = {
    team: B.__STARTERS.slice(0, 2), waves: W1,
    onStart(ctx) { started++; seenUnits = ctx.units.length; ctx.onTick(() => { extra++; if (extra >= 5) return false; }); return (dt) => { if (dt > 0) ticks++; }; },
  };
  const h = quiet(() => B.makeSimCtx(cfg, { controls: script() }));
  assert.equal(started, 1); assert.ok(seenUnits >= 1, 'called after setup');
  steps(h, 20);
  assert.ok(ticks >= 19, 'returned fn ticked: ' + ticks);
  assert.equal(extra, 5, 'onTick handler removed itself by returning false');
  const unsub = h.ctx.onTick(() => { extra++; }); steps(h, 3); unsub(); steps(h, 3);
  assert.equal(extra, 8);
  h.ctx.maxCombo = 30;
  const r = quiet(() => h.finish());
  assert.equal(r.maxCombo, 30); assert.equal(r.comboGrade, 'A'); assert.equal(r.comboGrade, B.__comboGrade(30).g);
  const r2 = quiet(() => B.sim({ team: B.__STARTERS.slice(0, 3), enemyLevel: 1, waves: [{ enemies: [{ id: 'm_golge', count: 4 }] }] }, 90));
  assert.ok(Number.isInteger(r2.maxCombo) && r2.maxCombo >= 1, 'bot combo ' + r2.maxCombo);
  assert.equal(r2.comboGrade, B.__comboGrade(r2.maxCombo)?.g ?? null);
});

test('talent specials, elementPower and traitPower on player hero units', async () => {
  const B = await load();
  const team = B.__STARTERS.slice(0, 2);
  const all = ['extra_dash', 'air_combo', 'assist_cd', 'ult_charge', 'lifesteal', 'shield_start', 'double_jump', 'parry_window', 'status_power', 'summon_power'];
  globalThis.__BG = { specials: { [team[0]]: all }, ep: 1.4, tp: 1.25 };
  const c = script();
  const h = quiet(() => B.makeSimCtx({ team, waves: [{ enemies: [{ id: 'm_golge', count: 1 }] }] }, { controls: c }));
  const ctx = h.ctx, p = ctx.player, other = ctx.team[1];
  assert.equal(p.id, team[0]);
  assert.equal(p.elementPower, 1.4); assert.equal(p.traitPower, 1.25);
  assert.equal(p.specials.size, 10);
  assert.ok(!other.specials || other.specials.size === 0, 'specials are per hero');
  assert.ok(p.shield >= p.maxHp * 0.149, 'shield_start');
  assert.equal(ctx.assistCdMul, 0.7, 'assist_cd');
  assert.equal(p.parryWindow, 0.3);
  assert.equal(p.mover.maxJumps >= 2, true, 'double_jump');
  assert.equal(p.airFloatMul, 1.6); assert.equal(p.airDmgMul, 1.15);
  // ult_charge
  const ultCd = p.skillDefs[3]?.cd;
  if (ultCd) { p.cds[3] = 0; p.busyUntil = 0; quiet(() => ctx._castSkill(p, 3)); assert.ok(Math.abs(p.cds[3] - ultCd * 0.8) < 1e-6, 'ult cd ×0.8'); }
  // extra_dash: two dodges back to back
  steps(h, 40);
  p.state = 'idle'; p.busyUntil = 0; p.stunUntil = 0;
  assert.equal(quiet(() => ctx.dodge(p)), true);
  steps(h, 11); p.state = 'idle'; p.busyUntil = 0;
  assert.equal(quiet(() => ctx.dodge(p)), true, 'second dash charge');
  steps(h, 11); p.state = 'idle';
  assert.equal(quiet(() => ctx.dodge(p)), false, 'out of charges');
  // lifesteal
  const foe = ctx.units.find(u => u.side === 'enemy' && u.alive);
  assert.ok(foe);
  foe.hp = foe.maxHp = 1e7; p.hp = p.maxHp * 0.5; p.shield = 0;
  const before = p.hp, dealt = quiet(() => ctx.damage(p, foe, 3, { crit: false }));
  steps(h, 1);
  assert.ok(p.hp > before && Math.abs(p.hp - before - dealt * 0.06) < dealt * 0.06 * 0.2 + 1, 'lifesteal heals ~6% of damage');
  // status_power: statuses this hero applies last ×1.3
  const El = await import(pathToFileURL(path.join(ROOT, 'src/combat/elements.js')).href);
  const e = El.addStatus(ctx, foe, 'burn', { time: 4, src: p });
  steps(h, 1);
  assert.ok(e && e.time > 4 * 1.25, 'status time boosted: ' + e?.time);
  // summon_power
  const plain = quiet(() => ctx.spawnUnit({ kind: 'wolf', owner: other, hp: 0.3, atk: 0.4 }, 'hero'));
  const strong = quiet(() => ctx.spawnUnit({ kind: 'wolf', owner: p, hp: 0.3, atk: 0.4 }, 'hero'));
  assert.ok(Math.abs(strong.maxHp / (p.maxHp * 0.3) - 1.3) < 0.02, 'summon hp ×1.3');
  assert.ok(Math.abs(plain.maxHp / (other.maxHp * 0.3) - 1) < 0.02);
  // parry window 0.3 s
  p.blocking = true; p._blockAt = ctx.time - 0.25; p.facing = Math.atan2(foe.pos.x - p.pos.x, foe.pos.z - p.pos.z); p.invulnUntil = 0;
  const pd = quiet(() => ctx.damage(foe, p, 1, {}));
  assert.equal(pd, 0, 'parried inside the 0.3 s window');
  assert.ok(foe.stunUntil > ctx.time);
  quiet(() => h.finish());
  resetG();
});

test('enemy hero costume, enemy alt ids, camera far ≥ 500, directional hit anim, lookTarget', async () => {
  const B = await load(); resetG();
  const team = B.__STARTERS.slice(0, 2);
  const rival = Object.values(B.__HERO).find(hd => !team.includes(hd.id) && (hd.costumes || []).length > 1);
  const cos = rival.costumes[1].id;
  const h = quiet(() => B.makeSimCtx({ team, enemyHeroes: [{ heroId: rival.id, level: 5, costume: cos }, { heroId: 'yok_boyle_bir_kahraman', alt: rival.id, level: 5, costume: 'olmayan' }],
    waves: [{ enemies: [{ id: 'yok_boyle_dusman', alt: 'm_golge', count: 1 }] }] }, { controls: script() }));
  const ctx = h.ctx;
  assert.ok(ctx.camera.far >= 500);
  assert.equal(ctx.enemyBench[0].costumeId, cos, 'rival costume');
  assert.equal(ctx.enemyBench[1].id, rival.id, 'enemy hero alt');
  assert.equal(ctx.enemyBench[1].costumeId, 'base', 'unknown costume → base');
  steps(h, 120); // rivals tag in at 0.6 s, the first wave comes at 2.5 s (waves + enemyHeroes both run)
  assert.ok(ctx.units.some(u => u.side === 'enemy' && u.kind === 'hero'), 'rival hero on the field');
  const minion = ctx.units.find(u => u.side === 'enemy' && u.kind !== 'hero');
  assert.ok(minion && minion.def.id === 'm_golge', 'enemy alt id used');
  // directional hit + lookTarget via a recording animator
  const plays = [];
  minion.anim = { lookTarget: null, play(n, o) { plays.push([n, o]); }, update() {}, setMove() {}, duration: () => 0.3, dispose() {} };
  minion.state = 'idle'; minion.stunUntil = 0; minion.invulnUntil = 0; minion.hp = minion.maxHp = 1e6;
  const p = ctx.player;
  quiet(() => ctx.damage(p, minion, 0.5, { crit: false }));
  const hit = plays.find(x => x[0] === 'hit');
  assert.ok(hit && hit[1] && hit[1].from === p.pos, "hit anim gets {from: attacker pos}: " + JSON.stringify(plays.map(x => x[0])) + " " + minion.state + " " + minion.kind);
  minion.target = p; steps(h, 2);
  const lt = minion.anim.lookTarget, want = minion.ai?.target || minion.target;
  assert.ok(lt && want && Math.abs(lt.x - want.pos.x) < 1e-6 && Math.abs(lt.z - want.pos.z) < 1e-6, 'lookTarget follows the target: ' + JSON.stringify(lt) + ' ' + want?.id + ' ' + minion.alive + ' ' + minion._tfUntil);
  quiet(() => h.finish());
});

test('ai.js: lowering the guard plays idle (block is a held animator state)', async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'bg-ai-'));
  fs.copyFileSync(path.join(ROOT, 'src/combat/ai.js'), path.join(dir, 'ai.js'));
  fs.writeFileSync(path.join(dir, 'skills.js'), 'export function basicHit(){ throw new Error("stub"); }\nexport function castSkill(){ throw new Error("stub"); }\n');
  const { createAI } = await import(pathToFileURL(path.join(dir, 'ai.js')).href);
  const v3 = (x = 0, y = 0, z = 0) => ({ x, y, z });
  const mk = (o) => ({ uid: Math.random(), side: 'enemy', kind: 'minion', pos: v3(), vel: v3(), facing: 0, hp: 1000, maxHp: 1000, atk: 100, def: 30, crit: 5, spd: 4, buffs: [], cds: [0, 0, 0, 0],
    state: 'idle', busyUntil: 0, invulnUntil: 0, radius: 0.5, alive: true, level: 1, rig: { root: { visible: true, rotation: { y: 0 } }, setTint() {}, height: 2 },
    anim: { plays: [], play(n) { this.plays.push(n); }, setMove() {} }, ...o });
  const ctx = { time: 0, dt: 0, units: [], config: {}, fx: { text() {}, aura() { return () => {}; } }, audio: { play() {} }, hud: { bigText() {} }, shake() {},
    addBuff() {}, heal() {}, enemiesOf(u) { return this.units.filter(x => x.side !== u.side && x.alive); }, telegraph() { return Promise.resolve(); }, spawnUnit() { return null; },
    kill(u) { u.alive = false; } };
  const hero = mk({ side: 'hero', kind: 'hero', hp: 9e9, maxHp: 9e9, state: 'attack' });
  const el = mk({ kind: 'elite', def: { ai: 'melee', attack: { dmg: 1, range: 1.8, arc: 90, anim: 'punch' } }, pos: v3(0, 0, 2.2), facing: Math.PI });
  ctx.player = hero; ctx.units.push(hero, el);
  const ai = createAI(el, ctx, { basicHit() {}, castSkill() { return true; } });
  const dt = 1 / 60;
  let guarded = false;
  for (let f = 0; f < 60 * 8 && !guarded; f++) { ctx.time += dt; ai.update(dt); el.pos.z = Math.max(el.pos.z, 1.6); if (el.blocking) guarded = true; }
  assert.ok(guarded, 'raised the guard');
  hero.state = 'idle'; hero.pos.z = -12; // threat gone → guard lowers
  for (let f = 0; f < 60 * 3 && el.blocking; f++) { ctx.time += dt; ai.update(dt); }
  assert.equal(el.blocking, false);
  const pl = el.anim.plays, bi = pl.lastIndexOf('block');
  assert.ok(bi >= 0 && pl.indexOf('idle', bi) > bi, 'idle played after block: ' + pl.slice(-6).join(','));
});
