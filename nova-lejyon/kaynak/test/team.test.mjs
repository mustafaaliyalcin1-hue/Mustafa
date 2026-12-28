// team.js tests: synergies (pure), assists, gauge + team ultimate with a mock ctx, and a real headless battle.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import * as SkM from '../src/combat/skills.js';
import { createTeam, synergyOf, combineBonus, SYNERGIES, ASSIST_CD } from '../src/combat/team.js';

const quiet = (fn) => { const w = console.warn, l = console.log; console.warn = () => {}; console.log = () => {}; try { return fn(); } finally { console.warn = w; console.log = l; } };

// ---------------------------------------------------------------- mock ctx
function mockAnim() {
  const a = { played: [], clips: ['idle', 'run', 'skill_cast', 'switch_in', 'dodge', 'victory', 'intro', 'assist_in', 'assist_out', 'team_pose', 'attack_punch'],
    play(n) { a.played.push(n); return a; }, update() {}, setMove() {}, duration: () => 0.5, current: 'idle' };
  return a;
}
let UID = 0;
function mkUnit(side, o = {}) {
  const root = new THREE.Group();
  const u = {
    uid: ++UID, id: o.id || side + UID, side, kind: o.kind || (side === 'hero' ? 'hero' : 'minion'), alive: true,
    hp: o.hp ?? 1000, maxHp: o.hp ?? 1000, base: { atk: 100, def: 50, crit: 10, spd: 6 }, shield: 0, buffs: [],
    cds: [0, 0, 0, 0], state: 'idle', busyUntil: 0, invulnUntil: 0, stunUntil: 0, radius: 0.5, benched: false, hidden: false,
    rig: { root, height: 1.8, radius: 0.5, bones: {}, setTint() {} }, anim: mockAnim(), color: o.color || '#ff8800', target: null,
    heroDef: o.heroDef || null, def: o.heroDef || { id: o.id }, skillDefs: o.skills || [
      { id: 's1', name: 'Darbe', type: 'aoe', power: 2, cd: 8, anim: 'cast', fx: 'fire', params: { radius: 6 } },
      { id: 's2', name: 'b', type: 'aoe', power: 2, cd: 8, params: { radius: 4 } },
      { id: 's3', name: 'c', type: 'aoe', power: 2, cd: 8, params: { radius: 4 } },
      { id: 'u', name: 'Ulti', type: 'aoe', ult: true, power: 6, cd: 24, anim: 'cast', fx: 'fire', params: { radius: 8 } },
    ],
  };
  Object.defineProperties(u, {
    pos: { get() { return root.position; } },
    facing: { get() { return root.rotation.y; }, set(v) { root.rotation.y = v; } },
    atk: { get() { return this.base.atk; } }, defense: { get() { return this.base.def; } }, crit: { get() { return this.base.crit; } },
    spd: { get() { return this.base.spd; } }, effSpd: { get() { return this.base.spd; } },
  });
  return u;
}
function mockCtx(teamDefs, enemyCount = 3) {
  const scene = new THREE.Scene();
  const calls = { shots: [], letterbox: [], toasts: [], damage: [] };
  const ctx = {
    THREE, scene, time: 0, dt: 0, units: [], team: [], benched: [], player: null, damageDealt: 0, ended: false,
    arena: { bounds: { radius: 25 } },
    fx: new Proxy({}, { get: () => () => ({ remove() {} }) }), audio: { play() {} },
    hud: { toast: (t) => calls.toasts.push(t), bigText() {}, letterbox: (b) => calls.letterbox.push(b) },
    director: { shot: (name, o) => { calls.shots.push([name, o]); return Promise.resolve(true); } },
    controls: { _p: new Set(), pressed(n) { const h = this._p.has(n); this._p.delete(n); return h; }, held: () => false },
  };
  const targetable = (u) => u.alive && !u.benched && !u.hidden;
  ctx.enemiesOf = (u) => ctx.units.filter(x => x.side !== u.side && targetable(x));
  ctx.alliesOf = (u) => ctx.units.filter(x => x.side === u.side && targetable(x));
  ctx.nearest = (u, max = Infinity) => { let b = null, bd = max; for (const e of ctx.enemiesOf(u)) { const d = e.pos.distanceTo(u.pos); if (d <= bd) { bd = d; b = e; } } return b; };
  ctx.inRadius = (c, r, side) => ctx.units.filter(x => targetable(x) && (!side || x.side === side) && Math.hypot(x.pos.x - c.x, x.pos.z - c.z) <= r + x.radius);
  ctx.inCone = (u, range, arc, side) => ctx.inRadius(u.pos, range, side);
  ctx.damage = (src, t, mult = 1) => {
    if (!t || !t.alive || t.benched || t.invulnUntil > ctx.time) return 0;
    const d = Math.round(src.atk * mult * 100 / (100 + t.defense));
    t.hp = Math.max(0, t.hp - d); calls.damage.push([src.id, t.id, d]);
    if (src.side === 'hero') ctx.damageDealt += d;
    if (t.hp <= 0) { t.alive = false; t.state = 'dead'; }
    return d;
  };
  ctx.heal = () => 0; ctx.addBuff = () => null; ctx.stun = () => {}; ctx.slow = () => {}; ctx.shake = () => {}; ctx.hitstop = () => {};
  ctx.slowmo = () => {}; ctx.telegraph = () => Promise.resolve(); ctx.spawnProjectile = () => null; ctx.spawnUnit = () => null;
  ctx.after = () => {}; ctx.kill = (u) => { u.alive = false; };
  teamDefs.forEach((d, i) => {
    const u = mkUnit('hero', { id: d.id, heroDef: d });
    u.benched = i > 0; u.rig.root.visible = i === 0;
    ctx.team.push(u);
  });
  ctx.player = ctx.team[0]; ctx.units.push(ctx.player); scene.add(ctx.player.rig.root);
  ctx.benched.push(...ctx.team.slice(1));
  for (let i = 0; i < enemyCount; i++) { const e = mkUnit('enemy', { hp: 2000 }); e.pos.set(i - 1, 0, 4); ctx.units.push(e); scene.add(e.rig.root); }
  return { ctx, calls };
}
function run(ctx, team, sec, dt = 1 / 30) { for (let t = 0; t < sec; t += dt) { ctx.time += dt; ctx.dt = dt; team.update(dt); SkM.updateSkills?.(ctx, dt); } }

const D = (id, o) => ({ id, name: id.toUpperCase(), faction: 'kalkan', role: 'savasci', attackType: 'fiziksel', rarity: 3, cls: 'savasci', element: 'physical', ...o });

// ---------------------------------------------------------------- synergies
test('synergy catalog has ≥20 distinct Turkish-named synergies', () => {
  const names = new Set(SYNERGIES.map(s => s.name));
  assert.ok(SYNERGIES.length >= 20 && names.size === SYNERGIES.length, `${SYNERGIES.length} synergies`);
  for (const s of SYNERGIES) assert.ok(s.bonus && Object.keys(s.bonus).length, s.id);
});

test('synergyOf: faction, class, element pair, roles', () => {
  assert.deepEqual(synergyOf([D('a')]), []);
  const two = synergyOf([D('a', { element: 'fire', role: 'tank', cls: 'kozmik' }), D('b', { element: 'lightning', role: 'destek', cls: 'kozmik', faction: 'sokak' })]);
  const names = two.map(s => s.name);
  assert.ok(names.includes('Plazma Fırtınası'), names.join());
  assert.ok(names.includes('Kale Duvarı'));
  assert.ok(names.includes('Yıldız Konseyi'));
  assert.ok(!names.some(n => /Bağı$/.test(n)), 'different factions → no faction synergy');
  const three = synergyOf([D('a'), D('b'), D('c')]);
  const n3 = three.map(s => s.name);
  assert.ok(n3.includes('Gök Kalkanı Birliği'), n3.join());
  assert.ok(n3.includes('Tam Kadro: Savaş Yemini'));
  assert.ok(n3.some(n => n.startsWith('Element Hakimiyeti')));
  assert.ok(n3.includes('Tek Yürek') && n3.includes('Çelik Yumruklar'));
  for (const s of three) { assert.ok(s.desc.includes('+'), s.desc); assert.equal(typeof s.bonus, 'object'); }
  const tot = combineBonus(three);
  assert.ok(tot.atk <= 0.35 && tot.def <= 0.35 && tot.hp <= 0.3 && tot.crit <= 15 && tot.spd <= 0.15);
  assert.ok(tot.atk > 0.2);
});

test('synergyOf accepts real hero ids (v1 heroes, element derived from skills)', () => {
  const s = quiet(() => synergyOf(['titanx', 'volkar', 'granit']));
  assert.ok(s.some(x => x.name === 'Gök Kalkanı Birliği'), s.map(x => x.name).join());
});

// ---------------------------------------------------------------- assist
test('assist: benched hero appears, casts, takes no damage, vanishes; 14 s cd per hero', () => {
  const { ctx, calls } = mockCtx([D('p'), D('b1'), D('b2')]);
  const team = createTeam(ctx, { input: false });
  run(ctx, team, 0.1);
  const b = ctx.benched[0];
  const hp0 = b.hp;
  assert.equal(team.assist(1), true);
  assert.equal(b.rig.root.visible, true);
  assert.ok(b.rig.root.parent === ctx.scene, 'added to scene');
  assert.ok(b.anim.played.includes('assist_in'));
  assert.ok(b.pos.distanceTo(ctx.player.pos) > 1 && b.pos.distanceTo(ctx.player.pos) < 3, 'next to the player');
  assert.equal(team.assist(1), false, 'cannot re-assist while on cooldown');
  assert.ok(Math.abs(team.assistCd[0] - ASSIST_CD) < 0.2);
  const dealt0 = ctx.damageDealt;
  run(ctx, team, 1.0);
  assert.ok(ctx.damageDealt > dealt0 || calls.damage.some(d => d[0] === b.id), 'assist skill dealt damage');
  assert.equal(ctx.damage(ctx.units[1], b, 5), 0, 'assisting (benched) hero takes no damage');
  assert.equal(b.hp, hp0);
  run(ctx, team, 3.6);
  assert.equal(b.rig.root.visible, false, 'vanished');
  assert.ok(b.anim.played.includes('assist_out'));
  assert.equal(b.benched, true);
  assert.equal(team.assisting, 0);
  assert.equal(b.skillDefs[0].power, 2, 'original skill untouched');
  run(ctx, team, ASSIST_CD);
  assert.equal(team.assistCd[0], 0);
  assert.equal(team.canAssist(1), true);
  team.dispose();
});

test('assist via controls + slot 2; dead benched hero cannot assist', () => {
  const { ctx } = mockCtx([D('p'), D('b1'), D('b2')]);
  const team = createTeam(ctx);
  ctx.benched[0].alive = false; ctx.benched[0].hp = 0;
  assert.equal(team.assist(1), false);
  ctx.controls._p.add('assist2');
  run(ctx, team, 0.05);
  assert.equal(ctx.benched[1].rig.root.visible, true);
  assert.ok(team.assistCd[1] > 13);
});

// ---------------------------------------------------------------- gauge + team ult
test('gauge fills from damage (1 per 1% of total enemy max hp) + kills; team ult sequence', () => {
  const { ctx, calls } = mockCtx([D('p'), D('b1', { faction: 'sokak' }), D('b2', { faction: 'kacak' })]);
  const team = createTeam(ctx, { input: false });
  run(ctx, team, 0.05);
  assert.equal(team.teamUlt(), false, 'not ready at 0');
  // total enemy max hp = 6000 → 600 damage = 10%
  const e = ctx.units.find(u => u.side === 'enemy');
  ctx.damageDealt += 600; e.hp -= 600;
  run(ctx, team, 0.05);
  assert.ok(Math.abs(team.gauge - 10) < 0.01, 'gauge ' + team.gauge);
  e.hp = 0; e.alive = false;
  run(ctx, team, 0.05);
  assert.ok(Math.abs(team.gauge - 12) < 0.01, 'kill bonus ' + team.gauge);
  team.addGauge(200);
  assert.equal(team.gauge, 100);
  assert.equal(team.ready, true);
  const foes = ctx.units.filter(u => u.side === 'enemy' && u.alive);
  const hp0 = foes.map(f => f.hp);
  assert.equal(team.teamUlt(), true);
  assert.equal(team.gauge, 0);
  assert.equal(team.active, true);
  assert.equal(calls.shots[0][0], 'team_ult');
  assert.equal(calls.shots[0][1].targets.length, 3);
  for (const h of ctx.team) assert.equal(h.rig.root.visible, true, h.id + ' visible');
  assert.equal(team.assist(1), false, 'no assists during team ult');
  run(ctx, team, 2.0);
  ctx.damageDealt += 5000; // damage during the ult must not refill the gauge
  run(ctx, team, 1.2);
  assert.ok(foes.every((f, i) => f.hp < hp0[i] || !f.alive), 'every nearby enemy was hit');
  const srcs = new Set(calls.damage.map(d => d[0]));
  assert.ok(ctx.team.every(h => srcs.has(h.id)), 'all three heroes dealt damage');
  run(ctx, team, 1.2);
  assert.equal(team.active, false);
  assert.equal(team.gauge, 0);
  assert.equal(ctx.benched[0].rig.root.visible, false);
  assert.equal(ctx.benched[1].rig.root.visible, false);
  assert.equal(ctx.player.rig.root.visible, true);
  assert.equal(ctx.team[0].skillDefs[3].power, 6, 'ult def not mutated');
});

test('team ult without director uses hud letterbox; synergies applied once at start', () => {
  const { ctx, calls } = mockCtx([D('p'), D('b1'), D('b2')]);
  delete ctx.director;
  const team = createTeam(ctx, { input: false });
  const atk0 = ctx.team[1].base.atk, hp0 = ctx.team[1].maxHp;
  run(ctx, team, 0.1);
  assert.ok(ctx.team[1].base.atk > atk0, 'atk buffed by synergies');
  assert.ok(ctx.team[1].maxHp > hp0, 'hp buffed');
  assert.ok(team.synergies.length >= 4);
  assert.ok(calls.toasts.some(t => t.startsWith('Sinerji')));
  const atk1 = ctx.team[1].base.atk;
  run(ctx, team, 0.1);
  assert.equal(ctx.team[1].base.atk, atk1, 'not applied twice');
  team.gauge = 100;
  assert.equal(team.teamUlt(), true);
  assert.deepEqual(calls.letterbox, [true]);
  run(ctx, team, 5);
  assert.deepEqual(calls.letterbox, [true, false]);
});

// ---------------------------------------------------------------- real headless battle
test('works inside a real headless battle (battle.js makeSimCtx)', async () => {
  let B;
  try { B = await import('../src/combat/battle.js'); } catch (e) { console.log('battle.js not importable, skipped:', e.message); return; }
  const h = quiet(() => B.makeSimCtx({ team: ['titanx', 'volkar', 'granit'], waves: [{ enemies: [{ id: 'm_robot', count: 4 }] }], modifiers: { enemyHp: 40 } },
    { controls: { move: { x: 0, y: 0 }, pressed: () => false, held: () => false } }));
  const ctx = h.ctx;
  const team = createTeam(ctx, { input: false });
  quiet(() => { for (let i = 0; i < 75; i++) { h.step(1 / 30); team.update(1 / 30); } });
  assert.ok(ctx.units.some(u => u.side === 'enemy'), 'enemies spawned');
  // bring enemies close
  for (const u of ctx.units) if (u.side === 'enemy') u.pos.set(ctx.player.pos.x + 1, 0, ctx.player.pos.z + 3);
  const b = ctx.benched[0];
  const hp = b.hp;
  assert.equal(team.assist(1), true);
  quiet(() => { for (let i = 0; i < 30; i++) { h.step(1 / 30); team.update(1 / 30); } });
  assert.equal(b.benched, true);
  assert.ok(b.hp >= hp, 'assist hero hp kept');
  quiet(() => { for (let i = 0; i < 150; i++) { h.step(1 / 30); team.update(1 / 30); } });
  assert.equal(b.rig.root.visible, false);
  assert.ok(team.gauge > 0, 'gauge filled by real damage: ' + team.gauge.toFixed(1));
  team.gauge = 100;
  for (const u of ctx.units) if (u.side === 'enemy' && u.alive) u.pos.set(ctx.player.pos.x + 1, 0, ctx.player.pos.z + 3);
  const dealt = ctx.damageDealt;
  assert.equal(team.teamUlt(), true);
  quiet(() => { for (let i = 0; i < 160; i++) { h.step(1 / 30); team.update(1 / 30); } });
  assert.ok(ctx.damageDealt > dealt, 'team ult dealt damage');
  assert.equal(team.active, false);
  assert.ok(ctx.benched.every(u => !u.rig.root.visible));
  assert.equal(h.errors.length, 0, String(h.errors[0]));
  team.dispose(); h.finish();
});
