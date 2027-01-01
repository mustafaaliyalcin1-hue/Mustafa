// node --test test/maps-b.test.mjs — explore maps B ('istasyon', 'gemi_ic')
import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { MAPS, NPCS_B, QUEST_IDS_B } from '../src/explore/maps_b.js';
import { ALL_ENEMIES } from '../src/models/enemies.js';

function stats(scene) {
  let calls = 0, tris = 0;
  scene.traverse((o) => {
    if (!o.visible || !(o.isMesh || o.isPoints || o.isLine)) return;
    calls += Array.isArray(o.material) ? o.material.length : 1;
    if (o.isMesh) { const g = o.geometry, n = g.index ? g.index.count / 3 : g.attributes.position.count / 3; tris += n * (o.isInstancedMesh ? o.count : 1); }
  });
  return { calls, tris };
}
const enemyIds = new Set(Object.keys(ALL_ENEMIES || {}));
const R = 0.45; // player radius

function blockedAt(m, x, z, y) {
  for (const c of m.colliders) {
    if (x < c.min.x - R || x > c.max.x + R || z < c.min.z - R || z > c.max.z + R) continue;
    if (c.max.y > y + 0.35 && c.min.y < y + 1.7) return true;
  }
  return false;
}
// grid flood fill from spawn; step-up ≤ 1.5 m (a jump), drops allowed
function reach(m) {
  const S = 0.5, b = m.bounds, W = Math.ceil((b.maxX - b.minX) / S), D = Math.ceil((b.maxZ - b.minZ) / S);
  const hgt = new Float32Array(W * D), blk = new Uint8Array(W * D);
  for (let i = 0; i < W; i++) for (let j = 0; j < D; j++) hgt[i + j * W] = m.heightAt(b.minX + (i + 0.5) * S, b.minZ + (j + 0.5) * S);
  for (const c of m.colliders) {
    const i0 = Math.max(0, Math.floor((c.min.x - R - b.minX) / S)), i1 = Math.min(W - 1, Math.floor((c.max.x + R - b.minX) / S));
    const j0 = Math.max(0, Math.floor((c.min.z - R - b.minZ) / S)), j1 = Math.min(D - 1, Math.floor((c.max.z + R - b.minZ) / S));
    for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) { const y = hgt[i + j * W]; if (c.max.y > y + 0.35 && c.min.y < y + 1.7) blk[i + j * W] = 1; }
  }
  const seen = new Uint8Array(W * D), q = [];
  const si = Math.floor((m.spawn.x - b.minX) / S), sj = Math.floor((m.spawn.z - b.minZ) / S);
  assert.equal(blk[si + sj * W], 0, 'spawn blocked');
  seen[si + sj * W] = 1; q.push(si + sj * W);
  while (q.length) {
    const k = q.pop(), i = k % W, j = (k / W) | 0;
    for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const ni = i + di, nj = j + dj; if (ni < 0 || nj < 0 || ni >= W || nj >= D) continue;
      const nk = ni + nj * W; if (seen[nk] || blk[nk]) continue;
      if (hgt[nk] - hgt[k] > 1.5) continue;
      seen[nk] = 1; q.push(nk);
    }
  }
  return { at: (x, z) => seen[Math.floor((x - b.minX) / S) + Math.floor((z - b.minZ) / S) * W] === 1, count: seen.reduce((a, v) => a + v, 0) * S * S };
}

for (const id of ['istasyon', 'gemi_ic']) {
  test(`${id}: meta + build at low/medium/high within draw-call budgets`, () => {
    const def = MAPS[id];
    assert.equal(def.id, id); assert.ok(def.name && def.desc);
    for (const q of ['low', 'medium', 'high']) {
      const t0 = Date.now();
      const m = def.build(q);
      const ms = Date.now() - t0;
      const s = stats(m.scene);
      console.log(`  ${id} ${q}: ${s.calls} draw calls, ${Math.round(s.tris / 1000)}k tris, ${m.colliders.length} colliders, ${m.pois.length} POIs, ${ms} ms`);
      assert.ok(s.calls <= (q === 'low' ? 120 : 220), `${q} draw calls ${s.calls}`);
      assert.ok(s.tris < (q === 'low' ? 250000 : 600000), `tris ${s.tris}`);
      m.dispose();
    }
  });

  test(`${id}: POIs, colliders, heights, gravity, reachability`, () => {
    const m = MAPS[id].build('medium');
    assert.ok(m.scene.isScene); assert.ok(m.spawn.isVector3);
    assert.ok(m.bounds.maxX - m.bounds.minX >= 200 && m.bounds.maxZ - m.bounds.minZ >= 200);
    // walkable extent ≥ 200×200
    const R0 = reach(m);
    let mnx = 1e9, mxx = -1e9, mnz = 1e9, mxz = -1e9;
    for (let x = m.bounds.minX; x < m.bounds.maxX; x += 1) for (let z = m.bounds.minZ; z < m.bounds.maxZ; z += 1) if (R0.at(x, z)) { mnx = Math.min(mnx, x); mxx = Math.max(mxx, x); mnz = Math.min(mnz, z); mxz = Math.max(mxz, z); }
    console.log(`  ${id}: walkable extent ${Math.round(mxx - mnx)}×${Math.round(mxz - mnz)} m, area ${Math.round(R0.count)} m²`);
    assert.ok(mxx - mnx >= 200 && mxz - mnz >= 200, 'walkable extent');
    const by = (t) => m.pois.filter((p) => p.type === t);
    assert.ok(by('chest').length >= 12); assert.ok(by('secret').length >= 6); assert.ok(by('npc').length >= 6);
    assert.ok(by('portal').length >= 4); assert.ok(by('lore').length >= 4);
    const ids = new Set(m.pois.map((p) => p.id)); assert.equal(ids.size, m.pois.length, 'unique poi ids');
    for (const p of m.pois) {
      assert.ok(p.pos.isVector3 && Number.isFinite(p.pos.y));
      assert.ok(Math.abs(m.heightAt(p.pos.x, p.pos.z) - p.pos.y) < 1e-6, `${p.id} y`);
      assert.ok(!blockedAt(m, p.pos.x, p.pos.z, p.pos.y), `${p.id} inside collider`);
      assert.ok(R0.at(p.pos.x, p.pos.z), `${p.id} unreachable at ${p.pos.x},${p.pos.z}`);
      assert.ok(m.regionAt(p.pos.x, p.pos.z), 'region');
    }
    for (const p of by('secret')) { assert.ok(p.hidden && p.data.hint && p.data.name); }
    for (const p of by('chest')) assert.ok(p.data.rewards && (p.data.rewards.gold || p.data.rewards.crystals));
    for (const p of by('lore')) assert.ok(p.data.title && p.data.text.length > 40);
    for (const p of by('npc')) {
      assert.match(p.data.questId, /^qb_\d+$/); assert.ok(p.data.npcId && p.data.name && p.data.lines.length >= 3);
      for (const st of p.data.quest.steps) { assert.ok(['go', 'collect', 'defeat', 'talk'].includes(st.type)); assert.ok(ids.has(st.poi), `quest step poi ${st.poi}`); }
    }
    for (const p of by('portal')) {
      const b = p.data.battle; assert.ok(['uzay', 'gemi', 'lab'].includes(b.arena)); assert.ok(b.waves.length >= 2 && b.enemyLevel > 0);
      for (const w of b.waves) { for (const e of w.enemies) assert.ok(enemyIds.has(e.id), `enemy ${e.id}`); if (w.boss) assert.ok(enemyIds.has(w.boss.id), `boss ${w.boss.id}`); }
    }
    assert.ok(by('portal').some((p) => p.data.battle.objective === 'boss'));
    // low gravity zone exists
    let minG = 1; for (let x = m.bounds.minX; x < m.bounds.maxX; x += 2) for (let z = m.bounds.minZ; z < m.bounds.maxZ; z += 2) minG = Math.min(minG, m.gravityAt(x, z));
    assert.ok(minG < 0.6 && minG > 0, 'low-g zone');
    assert.equal(m.gravityAt(m.spawn.x, m.spawn.z), 1);
    // animation + interaction
    for (let i = 0; i < 30; i++) m.update(1 / 30, i / 30, i % 2 ? m.spawn : null);
    const chest = by('chest')[0];
    assert.equal(m.collectPoi(chest.id), true); assert.equal(m.collectPoi(chest.id), false);
    assert.equal(m.collectPoi(by('secret')[0].id, { instant: true }), true);
    for (let i = 0; i < 30; i++) m.update(1 / 30, 1 + i / 30, { pos: chest.pos });
    let bad = 0; m.scene.traverse((o) => { if (!Number.isFinite(o.position.x + o.position.y + o.position.z + o.rotation.y)) bad++; });
    assert.equal(bad, 0);
    m.dispose(); m.dispose();
  });
}

test('NPCS_B / quest ids qb_1..qb_16', () => {
  assert.equal(NPCS_B.length, 16);
  assert.deepEqual([...QUEST_IDS_B].sort(), Array.from({ length: 16 }, (_, i) => 'qb_' + (i + 1)).sort());
  assert.equal(new Set(NPCS_B.map((n) => n.npcId)).size, 16);
  for (const n of NPCS_B) assert.ok(['istasyon', 'gemi_ic'].includes(n.map) && n.poiId && n.quest.title);
});
