// node --test test/maps-c.test.mjs — Keşif maps C (gezegen_x, tapinak_k, kozmik_b)
import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';

const M = await import('../src/explore/maps_c.js');
const E = await import('../src/models/enemies.js');
const IDS = ['gezegen_x', 'tapinak_k', 'kozmik_b'];
const MIN_SIZE = { gezegen_x: 260, tapinak_k: 200, kozmik_b: 200 };

function stats(scene) {
  let calls = 0, tris = 0;
  scene.traverse((o) => {
    if (!o.visible || !(o.isMesh || o.isPoints || o.isLine)) return;
    calls += Array.isArray(o.material) ? o.material.length : 1;
    if (o.isMesh) { const g = o.geometry, n = g.index ? g.index.count / 3 : g.attributes.position.count / 3; tris += n * (o.isInstancedMesh ? o.count : 1); }
  });
  return { calls, tris: Math.round(tris) };
}
// 3D overlap of a standing body (radius r, feet y .. y+h) with collider list
function blocked(cols, x, y, z, r = 0.35, h = 1.6) {
  for (const c of cols) {
    if (x > c.min.x - r && x < c.max.x + r && z > c.min.z - r && z < c.max.z + r && y + h > c.min.y && y + 0.25 < c.max.y) return true;
  }
  return false;
}
// BFS over a 1 m grid from the spawn: walkable = ground above killY, not blocked, step ≤ 1.2 m
function reach(m, step = 1) {
  const b = m.bounds, nx = Math.ceil((b.maxX - b.minX) / step), nz = Math.ceil((b.maxZ - b.minZ) / step);
  // bucket colliders for speed
  const B = 8, buckets = new Map();
  for (const c of m.colliders) {
    if (c.max.x - c.min.x > 150 || c.max.z - c.min.z > 150) continue;   // map border walls (span the whole map) never matter inside bounds
    for (let bx = Math.floor(c.min.x / B); bx <= Math.floor(c.max.x / B); bx++) for (let bz = Math.floor(c.min.z / B); bz <= Math.floor(c.max.z / B); bz++) {
      const k = bx * 10007 + bz; if (!buckets.has(k)) buckets.set(k, []); buckets.get(k).push(c);
    }
  }
  const colsAt = (x, z) => buckets.get(Math.floor(x / B) * 10007 + Math.floor(z / B)) || [];
  const H = new Float32Array(nx * nz), ok = new Uint8Array(nx * nz), seen = new Uint8Array(nx * nz);
  for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) {
    const x = b.minX + (i + 0.5) * step, z = b.minZ + (j + 0.5) * step, y = m.heightAt(x, z);
    H[i * nz + j] = y;
    ok[i * nz + j] = (y > m.killY + 1 && !blocked(colsAt(x, z), x, y, z, 0.3)) ? 1 : 0;
  }
  const si = Math.floor((m.spawn.x - b.minX) / step), sj = Math.floor((m.spawn.z - b.minZ) / step);
  const q = [si * nz + sj]; seen[q[0]] = 1;
  while (q.length) {
    const c = q.pop(), i = (c / nz) | 0, j = c % nz;
    for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const a = i + di, bb = j + dj; if (a < 0 || bb < 0 || a >= nx || bb >= nz) continue;
      const n = a * nz + bb; if (seen[n] || !ok[n]) continue;
      if (H[n] - H[c] > 1.2 || H[c] - H[n] > 6) continue;   // step up ≤ 1.2 m, drop down ≤ 6 m
      seen[n] = 1; q.push(n);
    }
  }
  return (x, z) => {   // reached within 2.5 m?
    const i0 = Math.floor((x - b.minX) / step), j0 = Math.floor((z - b.minZ) / step);
    for (let di = -2; di <= 2; di++) for (let dj = -2; dj <= 2; dj++) { const i = i0 + di, j = j0 + dj; if (i >= 0 && j >= 0 && i < nx && j < nz && seen[i * nz + j]) return true; }
    return false;
  };
}

const built = {};
for (const id of IDS) built[id] = M.MAPS[id].build('high');

test('exports', () => {
  for (const id of IDS) {
    const d = M.MAPS[id];
    assert.equal(d.id, id); assert.ok(d.name && d.desc && typeof d.build === 'function');
  }
  assert.equal(M.MAPS.kozmik_b.killY, -45);
  assert.ok(Array.isArray(M.NPCS_C) && M.NPCS_C.length === 16);
  assert.equal(M.VOID_Y, -1000);
});

test('budgets, quality levels, update/dispose', () => {
  for (const id of IDS) for (const q of ['low', 'medium', 'high']) {
    const m = q === 'high' ? built[id] : M.MAPS[id].build(q);
    assert.ok(m.scene.isScene);
    const s = stats(m.scene);
    console.log(`${id.padEnd(10)} ${q.padEnd(6)} calls=${s.calls} tris=${s.tris} colliders=${m.colliders.length}`);
    assert.ok(s.calls <= (q === 'low' ? 120 : 220), `${id}/${q} draw calls ${s.calls}`);
    assert.ok(s.tris <= (q === 'low' ? 200000 : 450000), `${id}/${q} tris ${s.tris}`);
    const p = new THREE.Vector3();
    for (let i = 0; i < 40; i++) { p.set(Math.sin(i) * 50, 5, Math.cos(i) * 50); m.update(1 / 30, i / 30, i % 2 ? p : { pos: p }); }
    m.update(0.016); m.update();
    let nan = false;
    m.scene.traverse((o) => { if (!isFinite(o.position.x + o.position.y + o.position.z + o.scale.x + o.rotation.x)) nan = true; });
    assert.ok(!nan, 'NaN in ' + id);
    if (q !== 'high') { m.dispose(); m.dispose(); }
  }
});

test('size, spawn and POI counts/data', () => {
  const allIds = new Set();
  for (const id of IDS) {
    const m = built[id], b = m.bounds;
    assert.ok(b.maxX - b.minX >= MIN_SIZE[id] && b.maxZ - b.minZ >= MIN_SIZE[id], id + ' size');
    assert.ok(m.spawn.isVector3 && isFinite(m.spawn.y) && m.spawn.y > m.killY + 10);
    assert.ok(Math.abs(m.heightAt(m.spawn.x, m.spawn.z) - m.spawn.y) < 1e-6);
    assert.ok(!blocked(m.colliders, m.spawn.x, m.spawn.y, m.spawn.z, 0.5), 'spawn blocked');
    assert.ok(m.landmarks.length >= 5);
    const by = {};
    for (const p of m.pois) {
      assert.ok(!allIds.has(p.id), 'dup id ' + p.id); allIds.add(p.id);
      (by[p.type] = by[p.type] || []).push(p);
      assert.ok(p.pos.isVector3 && isFinite(p.pos.x + p.pos.y + p.pos.z), p.id);
      assert.ok(p.pos.x > b.minX && p.pos.x < b.maxX && p.pos.z > b.minZ && p.pos.z < b.maxZ, p.id + ' in bounds');
      assert.ok(m.heightAt(p.pos.x, p.pos.z) > m.killY + 5, p.id + ' over ground');
      assert.ok(p.obj && p.obj.parent === m.scene, p.id + ' has visual');
      assert.ok(p.radius > 1.5);
      if (p.type === 'lore') {   // the slab itself is solid: the reading spot 1.6 m in front must be free
        const f = p.data.facing, x = p.pos.x + Math.sin(f) * 1.6, z = p.pos.z + Math.cos(f) * 1.6;
        assert.ok(!blocked(m.colliders, x, m.heightAt(x, z), z, 0.3, 1.2), p.id + ' reading spot blocked');
      } else assert.ok(!blocked(m.colliders, p.pos.x, p.pos.y, p.pos.z, 0.3, 1.2), p.id + ' inside a collider');
      if (p.type === 'chest') { assert.ok(p.data.rewards.gold > 0 && p.data.rewards.crystals > 0 && p.data.name); }
      if (p.type === 'secret') { assert.ok(p.data.hidden && p.data.hint.length > 20 && p.data.rewards.crystals > 0 && p.data.name); }
      if (p.type === 'npc') {
        assert.ok(p.data.npcId && p.data.name && (p.data.questId === null || /^qc_\d+$/.test(p.data.questId)) && p.data.lines.length >= 2 && p.data.hasModel);
      }
      if (p.type === 'portal') {
        const c = p.data.config;
        assert.ok(c.arena && c.arenaFallback && c.waves.length >= 1 && c.enemyLevel > 0 && p.data.name && p.data.recPower > 0);
        for (const w of c.waves) {
          for (const e of w.enemies) assert.ok(E.enemyDef(e.id), 'unknown enemy ' + e.id);
          if (w.boss) assert.ok(E.enemyDef(w.boss.id)?.kind === 'boss', 'unknown boss ' + w.boss.id);
        }
      }
      if (p.type === 'lore') assert.ok(p.data.title && p.data.text.length > 40);
    }
    assert.ok(by.chest.length >= 10 && by.secret.length >= 6 && by.npc.length >= 5 && by.portal.length >= 4 && by.lore.length >= 3, id + ' counts');
    // POIs keep some distance from each other
    for (const a of m.pois) for (const c of m.pois) if (a !== c) assert.ok(a.pos.distanceTo(c.pos) > 1.5, `${a.id} too close to ${c.id}`);
  }
  // portal arenas: the three v2 arenas plus v1 ones
  const arenas = new Set(IDS.flatMap((id) => built[id].pois.filter((p) => p.type === 'portal').map((p) => p.data.config.arena)));
  for (const a of ['gezegen', 'tapinak', 'kozmos']) assert.ok(arenas.has(a), 'arena ' + a);
  assert.ok([...arenas].some((a) => ['orman', 'zaman', 'hiclik', 'kule', 'arena', 'volkan'].includes(a)));
});

test('NPCs + quests link to POIs and to quests.js', async () => {
  const Q = await import('../src/explore/quests.js');
  const QUEST = Q.QUEST || {};
  const covered = new Set();
  for (const n of M.NPCS_C) {
    const m = built[n.map];
    assert.ok(m.poi(n.poiId), n.poiId);
    assert.equal(m.poi(n.poiId).data.questId, n.questId);
    assert.ok(n.lines.length >= 2 && n.name && n.npcId);
    if (!n.questId) continue;
    assert.match(n.questId, /^qc_\d+$/);
    // the quest exists, is on this map and is given by this NPC (same name as in quests.js)
    if (Object.keys(QUEST).length) {
      const q = QUEST[n.questId];
      assert.ok(q, n.questId);
      assert.equal(q.map, n.map); assert.equal(q.giver, n.name, n.questId + ' giver');
      for (let c = q, g = 0; c && g < 6; c = QUEST[c.chain], g++) covered.add(c.id);
    } else covered.add(n.questId);
  }
  if (Object.keys(QUEST).length) for (let i = 1; i <= 16; i++) assert.ok(covered.has('qc_' + i), 'qc_' + i + ' has no giver');
  for (const id of IDS) assert.ok(M.NPCS_C.filter((n) => n.map === id).length >= 5);
  const st = M.POI_IDS_C('kozmik_b');
  assert.ok(st.length >= 28 && st.every((p) => p.pos.every(Number.isFinite)));
});

test('open / setCollected', () => {
  const m = built.gezegen_x;
  assert.ok(m.open('gx_chest_1'));
  for (let i = 0; i < 30; i++) m.update(1 / 30, 1 + i / 30);
  assert.ok(m.poi('gx_chest_1').obj.userData.lidPivot.rotation.x < -1.5);
  m.open('gx_secret_1');
  for (let i = 0; i < 30; i++) m.update(1 / 30, 2 + i / 30);
  assert.equal(m.poi('gx_secret_1').obj.visible, false);
  m.setCollected(['gx_secret_2', 'gx_chest_2', 'nope']);
  assert.equal(m.poi('gx_secret_2').obj.visible, false);
  assert.equal(m.open('nope'), false);
});

test('tapinak: stairs, terraces, hidden chambers', () => {
  const m = built.tapinak_k;
  let last = -1;
  for (let z = -8; z >= -33; z -= 0.5) {
    const y = m.heightAt(0, z);
    assert.ok(y >= last - 1e-9, 'stairs monotonic'); last = y;
    assert.ok(!blocked(m.colliders, 0, y, z, 0.3), 'stairs blocked at ' + z);
  }
  assert.equal(m.heightAt(0, -40), 16);
  assert.equal(m.heightAt(15, -25), 8);
  assert.ok(Math.abs(m.heightAt(-58, -40) + 5) < 1e-9, 'crypt floor');
  assert.ok(m.heightAt(-58, -28) < -2 && m.heightAt(-58, -28) > -5, 'crypt ramp');
  // sealed room: slip between the small Taruk statue and the wall, through the gap, into the room
  for (const [x, z] of [[57.35, -40], [58.5, -40], [64, -40]]) assert.ok(!blocked(m.colliders, x, m.heightAt(x, z), z, 0.3), `room path ${x},${z}`);
  assert.ok(blocked(m.colliders, 58.5, 0, -43, 0.3), 'room wall solid');
});

test('reachability: every POI can be walked to from the spawn', () => {
  for (const id of IDS) {
    const m = built[id], r = reach(m);
    for (const p of m.pois) assert.ok(r(p.pos.x, p.pos.z), `${id}: ${p.id} unreachable`);
  }
});

test('kozmik: void, killY and bridges', () => {
  const m = built.kozmik_b;
  assert.equal(m.heightAt(40, 90), M.VOID_Y);
  assert.ok(M.VOID_Y < m.killY && m.killY === -45);
  assert.ok(m.heightAt(0, 50) > m.killY, 'bridge I0→I3');
});

test('GLSL of every ShaderMaterial compiles (glslangValidator, GLSL ES 3.00)', async (t) => {
  const { execSync } = await import('node:child_process');
  const fs = await import('node:fs');
  try { execSync('glslangValidator --version', { stdio: 'pipe' }); } catch { t.skip('glslangValidator missing'); return; }
  const mats = new Map();
  for (const id of IDS) built[id].scene.traverse((o) => { if (o.material?.isShaderMaterial) mats.set(o.material.uuid, o.material); });
  const common = 'precision highp float;\nprecision highp int;\n';
  const vpre = '#version 300 es\n#define attribute in\n#define varying out\n' + common +
    'uniform mat4 modelMatrix;uniform mat4 modelViewMatrix;uniform mat4 projectionMatrix;uniform mat4 viewMatrix;\nin vec3 position;in vec3 normal;in vec2 uv;\n';
  const fpre = '#version 300 es\n#define varying in\nlayout(location = 0) out highp vec4 pc_fragColor;\n#define gl_FragColor pc_fragColor\n' + common;
  let n = 0, fails = [];
  for (const m of mats.values()) for (const [st, pre, src] of [['vert', vpre, m.vertexShader], ['frag', fpre, m.fragmentShader]]) {
    const f = `/tmp/mapsc_${n++}.${st}`; fs.writeFileSync(f, pre + src);
    try { execSync(`glslangValidator ${f}`, { stdio: 'pipe' }); } catch (e) { fails.push(f + ' ' + String(e.stdout).split('\n').filter((l) => /ERROR/.test(l)).join(' | ')); }
  }
  assert.ok(n >= 8, 'shaders found');
  assert.deepEqual(fails, []);
});

// Optional integration: drive the real explore engine's physics (makeExploreSim) along BFS paths to the hardest POIs.
test('engine sim walks to hidden chambers, summit and hidden island', async (t) => {
  let X = null;
  try { X = await import('../src/explore/explore.js'); } catch (e) { t.skip('explore.js not importable: ' + e.message); return; }
  if (typeof X.makeExploreSim !== 'function') { t.skip('no makeExploreSim'); return; }
  const goals = { tapinak_k: ['tk_secret_1', 'tk_secret_2', 'tk_secret_3', 'tk_chest_2'], kozmik_b: ['kb_chest_10', 'kb_secret_6'], gezegen_x: ['gx_secret_3'] };
  for (const [id, list] of Object.entries(goals)) {
    const m = built[id], b = m.bounds, nx = Math.ceil(b.maxX - b.minX), nz = Math.ceil(b.maxZ - b.minZ);
    const cols = m.colliders.filter((c) => c.max.x - c.min.x < 150 && c.max.z - c.min.z < 150);
    const H = new Float32Array(nx * nz), ok = new Int8Array(nx * nz).fill(-1);
    const cell = (n) => { if (ok[n] < 0) { const x = b.minX + ((n / nz) | 0) + 0.5, z = b.minZ + (n % nz) + 0.5, y = m.heightAt(x, z); H[n] = y; ok[n] = (y > m.killY + 1 && !blocked(cols, x, y, z, 0.45)) ? 1 : 0; } return ok[n]; };
    const idx = (x, z) => Math.floor(x - b.minX) * nz + Math.floor(z - b.minZ);
    for (const gid of list) {
      const g = m.poi(gid), s0 = idx(m.spawn.x, m.spawn.z), tg = idx(g.pos.x, g.pos.z), par = new Int32Array(nx * nz).fill(-1);
      cell(s0); par[s0] = s0; const q = [s0]; let head = 0;
      while (head < q.length) {
        const c = q[head++]; if (c === tg) break; const i = (c / nz) | 0, j = c % nz;
        for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
          const a = i + di, bb = j + dj; if (a < 0 || bb < 0 || a >= nx || bb >= nz) continue;
          const n = a * nz + bb; if (par[n] >= 0 || !cell(n) || H[n] - H[c] > 1.2 || H[c] - H[n] > 6) continue; par[n] = c; q.push(n);
        }
      }
      assert.ok(par[tg] >= 0, `${gid}: no grid path`);
      const pts = []; for (let c = tg; c !== s0; c = par[c]) pts.push([b.minX + ((c / nz) | 0) + 0.5, b.minZ + (c % nz) + 0.5]); pts.reverse();
      const sim = X.makeExploreSim(m, { base: { spd: 6 }, model: { height: 1.8 } }, { mapId: id, save: false });
      let wi = 0, time = 0;
      while (time < 200) {
        let best = wi, bd = 1e9;
        for (let k2 = wi; k2 < Math.min(pts.length, wi + 8); k2++) { const d = Math.hypot(pts[k2][0] - sim.pos.x, pts[k2][1] - sim.pos.z); if (d < bd) { bd = d; best = k2; } }
        wi = best; if (wi >= pts.length - 1 && bd < 1) break;
        const [wx, wz] = pts[Math.min(wi + 3, pts.length - 1)];
        sim.step(1 / 30, { move: { x: 0, y: 0.7 }, yaw: Math.atan2(wx - sim.pos.x, wz - sim.pos.z) }); time += 1 / 30;
      }
      assert.ok(g.pos.distanceTo(sim.pos) < 2.5, `${id}: engine could not walk to ${gid} (stopped at ${sim.pos.toArray().map((v) => v.toFixed(1))})`);
      assert.equal(sim.falls, 0, gid + ' fell');
    }
  }
});

test.after(() => { for (const id of IDS) built[id].dispose(); });
