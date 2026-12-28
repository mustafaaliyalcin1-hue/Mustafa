// node --test test/destruct.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import * as D from '../src/combat/destructibles.js';

const ALL_IDS = ['sehir', 'ussu', 'buzul', 'volkan', 'uzay', 'orman', 'zaman', 'hiclik', 'kule', 'arena',
  'gemi', 'lab', 'harabe', 'gezegen', 'tapinak', 'kozmos', 'kapi', 'savas', 'kristalg', 'karadelik', 'bilinmeyen_arena'];

function makeUnit(side, x, z, hp = 1000) {
  return { side, kind: side === 'hero' ? 'hero' : 'minion', pos: new THREE.Vector3(x, 0, z), radius: 0.5, hp, maxHp: hp, alive: true, atk: 120 };
}
function makeCtx(quality = 'medium', extra = {}) {
  const scene = new THREE.Scene();
  const units = [];
  const log = { damage: [], audio: [], fx: [] };
  const ctx = {
    THREE, scene, units, quality, obstacles: [],
    arena: { bounds: { radius: 26 }, spawnPoints: [new THREE.Vector3(0, 0, 18)], heroSpawn: new THREE.Vector3(0, 0, -12) },
    config: { enemyLevel: 10 },
    fx: new Proxy({}, { get: (_, k) => (...a) => { log.fx.push(k); for (const x of a) if (x && x.isVector3) assert.ok(Number.isFinite(x.x + x.y + x.z)); } }),
    audio: { play: (n) => log.audio.push(n) },
    shake() {},
    damage(src, t, mult, opts) {
      assert.ok(Number.isFinite(mult) && mult > 0);
      const dmg = Math.round((src ? src.atk : opts.atk) * mult);
      log.damage.push({ src, t, mult, dmg });
      t.hp -= dmg; if (t.hp <= 0) t.alive = false; return dmg;
    },
    ...extra,
  };
  return { ctx, scene, log };
}
function noNaN(root) {
  root.updateMatrixWorld(true);
  root.traverse((o) => {
    for (const v of o.matrixWorld.elements) assert.ok(Number.isFinite(v), 'NaN matrix in ' + o.name);
    if (o.isInstancedMesh) for (const v of o.instanceMatrix.array) assert.ok(Number.isFinite(v), 'NaN instance in ' + o.name);
  });
}
const run = (sys, sec) => { for (let i = 0; i < sec * 60; i++) sys.update(1 / 60); };

test('populate every arena id, ring placement, few draw calls', () => {
  for (const id of ALL_IDS) for (const q of ['low', 'medium', 'high']) {
    const { ctx, scene } = makeCtx(q);
    const sys = D.populate(ctx, id);
    assert.equal(ctx.destruct, sys);
    assert.ok(sys.props.length >= (q === 'low' ? 4 : 6), `${id}/${q}: ${sys.props.length} props`);
    assert.ok(scene.children.includes(sys.root));
    for (const p of sys.props) {
      const d = Math.hypot(p.x, p.z);
      assert.ok(d >= 8 - 1e-6 && d <= 26 - 2 + 1e-6, `${id}: prop at ${d.toFixed(2)} m`);
      assert.ok(D.PROP_KINDS[p.kind]);
      assert.ok(Math.hypot(p.x, p.z - 18) > p.radius + 1.5, 'prop on spawn point');
    }
    for (let i = 0; i < sys.props.length; i++) for (let j = i + 1; j < sys.props.length; j++) {
      const a = sys.props[i], b = sys.props[j];
      assert.ok(Math.hypot(a.x - b.x, a.z - b.z) >= a.radius + b.radius, 'props overlap');
    }
    assert.ok(sys.root.children.length <= 2 * 5 + 2, 'draw calls ' + sys.root.children.length);
    assert.equal(ctx.obstacles.length, sys.props.length);
    noNaN(sys.root);
    sys.dispose();
  }
  // themes differ & deterministic
  const a = D.populate(makeCtx().ctx, 'buzul'), b = D.populate(makeCtx().ctx, 'buzul');
  assert.deepEqual(a.props.map((p) => p.kind + p.x.toFixed(3)), b.props.map((p) => p.kind + p.x.toFixed(3)));
  assert.ok(a.props.some((p) => p.kind === 'icespire'));
  const v = D.populate(makeCtx().ctx, 'volkan');
  assert.ok(v.props.some((p) => p.kind === 'lavarock'));
  const lowN = D.populate(makeCtx('low').ctx, 'sehir').props.length, highN = D.populate(makeCtx('high').ctx, 'sehir').props.length;
  assert.ok(lowN < highN, `low ${lowN} < high ${highN}`);
});

test('hits flash, damage props and shatter into debris; debris is cleaned up', () => {
  const { ctx, log } = makeCtx('high');
  const sys = D.populate(ctx, 'pillarless_generic_test');
  const p = sys.props.find((x) => !x.explosive);
  assert.ok(p);
  const hp0 = p.hp;
  const center = new THREE.Vector3(p.x, 1, p.z);
  assert.equal(D.areaHit(ctx, center, 1, 0.5), 1 + sys.props.filter((o) => o !== p && o.alive && Math.hypot(o.x - p.x, o.z - p.z) - o.radius <= 1).length);
  assert.ok(p.hp < hp0 && p.alive);
  assert.ok(p.flash > 0);
  sys.update(1 / 60); noNaN(sys.root);
  // raw-damage scale (>30) is divided by 100
  const hpBefore = p.hp; sys.areaHit(center, 0.5, 100); assert.ok(Math.abs(hpBefore - p.hp - 1) < 0.6);
  // far hit misses
  assert.equal(sys.areaHit(new THREE.Vector3(0, 0, 0), 1, 5), 0);
  // break it
  while (p.alive) sys.hitProp(p, 2);
  assert.equal(p.alive, false);
  assert.equal(p.obstacle.alive, false);
  assert.ok(!ctx.obstacles.includes(p.obstacle));
  const st = sys.stats();
  assert.ok(st.broken >= 1 && st.decals >= 1);
  sys.update(1 / 60);
  assert.ok(sys.stats().debris > 0, 'debris spawned');
  assert.ok(log.fx.includes('burst'));
  assert.ok(log.audio.length > 0);
  // debris falls, bounces, never below ground, then disappears
  for (let i = 0; i < 60; i++) { sys.update(1 / 60); }
  noNaN(sys.root);
  run(sys, 4.5);
  assert.equal(sys.stats().debris, 0, 'debris cleaned');
  run(sys, 15);
  assert.equal(sys.stats().decals, 0, 'decals faded');
  // broken prop no longer collides
  const pos = new THREE.Vector3(p.x, 0, p.z);
  const touched = sys.props.some((o) => o.alive && Math.hypot(o.x - p.x, o.z - p.z) < o.radius + 0.5);
  if (!touched) assert.equal(sys.collide(pos, 0.5), false);
  sys.dispose();
});

test('debris pool never overflows (many breaks at once)', () => {
  const { ctx } = makeCtx('low');
  const sys = D.populate(ctx, 'savas', { count: 30 });
  for (const p of sys.props) sys.hitProp(p, 999);
  run(sys, 1);
  const st = sys.stats();
  assert.ok(st.debris <= 40);
  noNaN(sys.root);
  run(sys, 6);
  assert.equal(sys.stats().debris, 0);
  sys.dispose();
});

test('explosive barrels damage enemies and heroes ×0.3, and chain react', () => {
  const { ctx, log } = makeCtx('medium');
  const sys = D.populate(ctx, 'savas', { count: 0 });
  assert.equal(sys.props.length, 0);
  sys.dispose();
  const s2 = D.populate(ctx, 'savas', { count: 24 });
  const barrels = s2.props.filter((p) => p.kind === 'barrel');
  assert.ok(barrels.length >= 2, 'need explosives, got ' + barrels.length);
  // force a chain: move barrels into a line 2.5 m apart (props are plain objects; keep group slots)
  const b0 = barrels[0], b1 = barrels[1];
  b1.x = b0.x + 2.5 * Math.sign(b0.x || 1) * -1; b1.z = b0.z; b1.pos.set(b1.x, 0, b1.z);
  const hero = makeUnit('hero', b0.x + 1, b0.z);
  const enemy = makeUnit('enemy', b0.x - 1, b0.z + 0.5);
  const far = makeUnit('enemy', 0, 0);
  ctx.units.push(hero, enemy, far);
  ctx.inRadius = (c, r, side) => ctx.units.filter((u) => u.side === side && u.alive && Math.hypot(u.pos.x - c.x, u.pos.z - c.z) <= r);
  s2.autoCollide = false;
  s2.areaHit(new THREE.Vector3(b0.x, 0.5, b0.z), 0.3, 30, { src: hero });
  assert.equal(b0.alive, false);
  run(s2, 1.5);
  assert.ok(s2.stats().exploded >= 2, 'chain reaction: ' + s2.stats().exploded);
  assert.equal(b1.alive, false);
  const toHero = log.damage.filter((d) => d.t === hero), toEnemy = log.damage.filter((d) => d.t === enemy);
  assert.ok(toEnemy.length >= 1 && toHero.length >= 1);
  assert.equal(toEnemy[0].src, hero, 'hero credited for the kill');
  assert.equal(toHero[0].src, null);
  const ratio = toHero[0].mult / toEnemy[0].mult;
  assert.ok(ratio > 0.2 && ratio < 0.45, 'hero takes ~0.3: ' + ratio);
  assert.equal(log.damage.filter((d) => d.t === far).length, 0);
  assert.ok(log.audio.includes('explosion'));
  assert.ok(log.fx.includes('explosion'));
  noNaN(s2.root);
  s2.dispose();
});

test('collide pushes units out; auto-collide works; obstacles bridge', () => {
  const { ctx } = makeCtx('medium');
  const sys = D.populate(ctx, 'arena');
  const p = sys.props[0];
  const pos = new THREE.Vector3(p.x + 0.1, 0, p.z);
  assert.equal(sys.collide(pos, 0.5), true);
  assert.ok(Math.hypot(pos.x - p.x, pos.z - p.z) >= p.radius + 0.5 - 1e-6);
  assert.equal(D.collide(pos, 0.5), false, 'already outside');
  // exact center
  const c = new THREE.Vector3(p.x, 0, p.z); sys.collide(c, 0.4); assert.ok(Math.hypot(c.x - p.x, c.z - p.z) > p.radius);
  // flying over
  const air = new THREE.Vector3(p.x, p.height + 1, p.z); assert.equal(sys.collide(air, 0.5), false);
  const u = makeUnit('enemy', p.x, p.z + 0.2); ctx.units.push(u);
  sys.update(1 / 60);
  assert.ok(Math.hypot(u.pos.x - p.x, u.pos.z - p.z) >= p.radius + 0.5 - 1e-6);
  assert.ok(ctx.obstacles.every((o) => o.destructible && Number.isFinite(o.x) && o.r > 0));
  sys.dispose();
  assert.equal(ctx.obstacles.length, 0);
});

test('dispose leaves no children, module api is safe after dispose, no ctx works', () => {
  const { ctx, scene } = makeCtx('high');
  const before = scene.children.length;
  const sys = D.populate(ctx, 'uzay');
  assert.equal(scene.children.length, before + 1);
  for (const p of sys.props) sys.hitProp(p, 999);
  run(sys, 0.5);
  D.dispose();
  assert.equal(scene.children.length, before);
  assert.equal(sys.root.children.length, 0);
  assert.equal(ctx.destruct, null);
  assert.equal(D.areaHit(ctx, new THREE.Vector3(), 5, 5), 0);
  D.update(0.016); sys.update(0.016); sys.dispose();
  // re-populate replaces previous system on the same ctx
  const a = D.populate(ctx, 'lab'); const b = D.populate(ctx, 'lab');
  assert.equal(a.disposed, true); assert.equal(scene.children.length, before + 1); b.dispose();
  // headless / missing services
  const h = D.populate({}, 'kule');
  h.areaHit(new THREE.Vector3(h.props[0].x, 0, h.props[0].z), 3, 99);
  for (let i = 0; i < 120; i++) h.update(1 / 60);
  h.update(NaN); h.update(-1); h.update(5);
  h.dispose();
});

test('update performance: 14 props, full debris, 2000 frames < 1.5 s', () => {
  const { ctx } = makeCtx('high');
  const sys = D.populate(ctx, 'savas');
  for (let i = 0; i < 8; i++) ctx.units.push(makeUnit(i % 2 ? 'hero' : 'enemy', i, -i));
  const t0 = performance.now();
  for (let f = 0; f < 2000; f++) {
    if (f % 200 === 0) { const p = sys.props.find((x) => x.alive); if (p) sys.hitProp(p, 999); }
    sys.update(1 / 60);
  }
  const ms = performance.now() - t0;
  assert.ok(ms < 1500, ms + ' ms');
  sys.dispose();
});

test('ctx-first call forms (as skills.js uses them)', () => {
  const { ctx } = makeCtx('medium');
  const sys = D.populate(ctx, 'arena');
  const p = sys.props.find((x) => !x.explosive);
  const hp0 = p.hp;
  assert.ok(ctx.destruct.areaHit(ctx, new THREE.Vector3(p.x, 0, p.z), 1.5, 1.6) >= 1);
  assert.ok(p.hp < hp0);
  const pos = new THREE.Vector3(p.x + 0.05, 0, p.z);
  assert.equal(ctx.destruct.collide(ctx, pos, 0.5), true);
  const pos2 = new THREE.Vector3(p.x + 0.05, 0, p.z);
  assert.equal(D.collide(ctx, pos2, 0.5), true);
  sys.dispose();
});
