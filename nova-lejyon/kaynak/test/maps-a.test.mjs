// node --test test/maps-a.test.mjs — explore maps A (metropol, yikik): builds, colliders, POIs, budgets, reachability, shaders
import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import fs from 'fs';
import { execSync } from 'child_process';

const { MAPS, NPCS_A, POI_IDS_A } = await import('../src/explore/maps_a.js');
const IDS = ['metropol', 'yikik'];
const MIN_SIZE = { metropol: 260, yikik: 220 };
const BUDGET = { low: 120, medium: 170, high: 220 };

function mockDOM() {
  const grad = { addColorStop() {} };
  const ctx = new Proxy({}, {
    get(t, k) {
      if (k in t) return t[k];
      if (k === 'createLinearGradient' || k === 'createRadialGradient' || k === 'createPattern') return () => grad;
      if (k === 'measureText') return () => ({ width: 10 });
      if (k === 'getImageData') return () => ({ data: new Uint8ClampedArray(4) });
      return () => {};
    },
    set(t, k, v) { t[k] = v; return true; },
  });
  globalThis.document = { createElement: () => ({ width: 0, height: 0, getContext: () => ctx, style: {} }) };
}
function drawCalls(scene) {
  let calls = 0;
  scene.traverse((o) => { if (o.visible && (o.isMesh || o.isPoints || o.isLine)) calls += Array.isArray(o.material) ? o.material.length : 1; });
  return calls;
}
const inside = (p, c, e = 0.01) => p.x > c.min.x + e && p.x < c.max.x - e && p.y > c.min.y + e && p.y < c.max.y - e && p.z > c.min.z + e && p.z < c.max.z - e;

test('MAPS shape + NPCS_A', () => {
  for (const id of IDS) {
    const m = MAPS[id];
    assert.equal(m.id, id); assert.ok(m.name && m.desc && typeof m.build === 'function');
    assert.ok(m.bounds.maxX - m.bounds.minX >= MIN_SIZE[id] && m.bounds.maxZ - m.bounds.minZ >= MIN_SIZE[id], 'size');
  }
  assert.equal(Object.keys(NPCS_A).length, 16);
  const qs = new Set(Object.values(NPCS_A).flatMap((n) => n.quests));
  for (let i = 1; i <= 16; i++) assert.ok(qs.has('qa_' + i), 'quest qa_' + i + ' has a giver');
});

for (const label of ['nodom', 'dom']) {
  test(`build all qualities (${label})`, () => {
    if (label === 'dom') mockDOM(); else delete globalThis.document;
    for (const id of IDS) for (const q of ['low', 'medium', 'high']) {
      const t0 = performance.now();
      const m = MAPS[id].build(q);
      const ms = performance.now() - t0;
      assert.ok(m.scene.isScene && m.scene.fog, 'scene + fog');
      assert.ok(m.scene.children.some((o) => o.isHemisphereLight) && m.scene.children.some((o) => o.isDirectionalLight), 'lights');
      assert.ok(m.scene.getObjectByName('sky'), 'sky');
      assert.ok(m.scene.getObjectByName('buildings')?.isInstancedMesh, 'instanced buildings');
      assert.ok(m.spawn.isVector3 && typeof m.heightAt === 'function');
      // colliders
      assert.ok(m.colliders.length > 200);
      for (const c of m.colliders) {
        for (const a of ['x', 'y', 'z']) { assert.ok(Number.isFinite(c.min[a]) && Number.isFinite(c.max[a]), 'finite'); assert.ok(c.min[a] <= c.max[a], 'min<=max'); }
      }
      // spawn & POIs not inside colliders, on a surface
      assert.ok(!m.colliders.some((c) => inside(m.spawn, c)), 'spawn inside collider');
      assert.ok(Math.abs(m.spawn.y - m.heightAt(m.spawn.x, m.spawn.z)) < 0.05, 'spawn on ground');
      const cnt = {};
      const ids = new Set();
      for (const p of m.pois) {
        cnt[p.type] = (cnt[p.type] || 0) + 1;
        assert.ok(!ids.has(p.id), 'unique poi id ' + p.id); ids.add(p.id);
        assert.ok(p.pos.isVector3 && Number.isFinite(p.pos.x + p.pos.y + p.pos.z));
        const bad = m.colliders.find((c) => inside(p.pos, c));
        assert.ok(!bad, `${id}/${q} POI ${p.id} inside collider ${JSON.stringify(bad)}`);
        assert.ok(Math.abs(p.pos.x) < m.bounds.maxX - 2 && Math.abs(p.pos.z) < m.bounds.maxZ - 2, 'inside bounds');
        assert.ok(Math.abs(m.heightAt(p.pos.x, p.pos.z, p.pos.y) - p.pos.y) < 0.06, `${p.id} stands on a surface`);
      }
      assert.ok(cnt.chest >= 12 && cnt.secret >= 6 && cnt.npc >= 6 && cnt.portal >= 4 && cnt.lore >= 4, JSON.stringify(cnt));
      assert.deepEqual([...ids].sort(), [...POI_IDS_A[id]].sort(), 'POI_IDS_A matches');
      // budgets
      const calls = drawCalls(m.scene);
      if (q === 'high' || label === 'nodom') console.log(`${label.padEnd(5)} ${id.padEnd(8)} ${q.padEnd(6)} calls=${calls} colliders=${m.colliders.length} build=${ms.toFixed(0)}ms`);
      assert.ok(calls <= BUDGET[q], `${id}/${q} draw calls ${calls}`);
      assert.ok(ms < 1500, 'build time');
      // update loop (traffic, flicker) stays finite
      for (let i = 0; i < 90; i++) m.update(1 / 30, i / 30);
      m.update(0.016); m.update(NaN, NaN);
      let nan = false;
      m.scene.traverse((o) => {
        if (!Number.isFinite(o.position.x + o.position.y + o.position.z)) nan = true;
        if (o.isInstancedMesh) { const a = o.instanceMatrix.array; for (let i = 0; i < o.count * 16; i++) if (!Number.isFinite(a[i])) { nan = true; break; } }
      });
      assert.ok(!nan, 'NaN after update');
      m.dispose(); m.dispose();
    }
    delete globalThis.document;
  });
}

test('POI data shapes', async () => {
  const En = await import('../src/models/enemies.js');
  const known = new Set((En.ALL_ENEMIES ? Object.values(En.ALL_ENEMIES) : En.enemyList()).map((e) => e.id));
  const ARENA_IDS = new Set(['sehir', 'ussu', 'buzul', 'volkan', 'uzay', 'orman', 'zaman', 'hiclik', 'kule', 'arena', 'gemi', 'lab', 'harabe', 'gezegen', 'tapinak', 'kozmos', 'kapi', 'savas', 'kristalg', 'karadelik']);
  for (const id of IDS) {
    const m = MAPS[id].build('low');
    for (const p of m.pois) {
      const d = p.data;
      if (p.type === 'chest') { assert.ok(d.name && ['kucuk', 'buyuk', 'efsanevi'].includes(d.tier) && d.rewards); }
      if (p.type === 'secret') { assert.ok(d.name && d.hint && d.rewards && d.hidden); }
      if (p.type === 'lore') { assert.ok(d.title && Array.isArray(d.text) && d.text.length); }
      if (p.type === 'npc') {
        assert.ok(d.npcId && d.name && Array.isArray(d.lines) && d.lines.length >= 2 && Array.isArray(d.quests));
        assert.equal(p.id, d.name, 'npc POI id = giver name');
        if (d.quests.length) assert.match(d.questId, /^qa_\d+$/);
        assert.ok(d.model?.body && d.model.colors && Array.isArray(d.model.parts));
      }
      if (p.type === 'portal') {
        assert.ok(d.title && ARENA_IDS.has(d.arena) && d.enemyLevel > 0 && Array.isArray(d.waves) && d.waves.length);
        for (const w of d.waves) {
          for (const e of w.enemies) assert.ok(known.has(e.id) && e.count > 0, 'enemy ' + e.id);
          if (w.boss) assert.ok(known.has(w.boss.id), 'boss ' + w.boss.id);
        }
      }
    }
    m.dispose();
  }
});

test('quest givers match quests.js', async () => {
  let Q; try { Q = await import('../src/explore/quests.js'); } catch { return; }
  const list = Array.isArray(Q.SIDE_QUESTS) ? Q.SIDE_QUESTS : Object.values(Q.SIDE_QUESTS || {});
  for (const n of Object.values(NPCS_A)) for (const qid of n.quests) {
    const q = list.find((x) => x.id === qid);
    if (!q) continue;
    assert.equal(q.giver, n.poiId, `${qid} giver`);
    assert.equal(q.map, n.map, `${qid} map`);
  }
});

test('heightAt semantics (roofs, overhangs, pit)', () => {
  const m = MAPS.metropol.build('low');
  assert.ok(Math.abs(m.heightAt(-84, 55) - 9.9) < 1e-6, 'roof D');
  assert.ok(m.heightAt(0, -96) > 130, 'Zirve summit');
  assert.ok(m.heightAt(30, 120) < -2, 'harbour water');
  // ramp between roofs is an overhang: ignored without y, used with y
  assert.ok(m.heightAt(-96, 38) < 0.2 && m.heightAt(-96, 38, 6) > 4.5);
  m.dispose();
  const y = MAPS.yikik.build('low');
  assert.equal(y.heightAt(-80, -24), -6, 'pit floor'); assert.ok(Math.abs(y.heightAt(-64, -31) + 2.6) < 1e-6, 'train roof');
  assert.ok(y.heightAt(0, 30) < -3 && Math.abs(y.heightAt(0, 30, 3) - 3) < 1e-6, 'bridge deck over river');
  assert.ok(Math.abs(y.heightAt(24, -72) - 7.6) < 1e-6, 'titan torso');
  y.dispose();
});

test('routes are walkable with the explore engine physics', async () => {
  let E; try { E = await import('../src/explore/explore.js'); } catch { return; }
  if (typeof E.makeExploreSim !== 'function') return;
  function walk(built, start, wps) {
    const sim = E.makeExploreSim(built, { base: { spd: 6 }, model: { height: 1.8 }, move: { fly: false } }, { save: false, mapId: built.id });
    sim.pos.set(start[0], 0, start[1]); sim.pos.y = sim.groundAt(start[0], start[1], start[2] ?? 50);
    let wi = 0, t = 0;
    while (wi < wps.length && t < 90) {
      const [tx, tz] = wps[wi], dx = tx - sim.pos.x, dz = tz - sim.pos.z, d = Math.hypot(dx, dz);
      let jump = false;
      if (d < 0.6) {
        if (wps[wi][2] && !sim.grounded) { sim.step(1 / 30, { move: { x: 0, y: 0 }, yaw: 0 }); t += 1 / 30; continue; }
        jump = !!wps[wi][2]; wi++; if (!jump) continue;
      }
      const n = wps[Math.min(wi, wps.length - 1)], ex = n[0] - sim.pos.x, ez = n[1] - sim.pos.z, ed = Math.hypot(ex, ez) || 1;
      sim.step(1 / 30, { move: { x: -ex / ed, y: ez / ed }, yaw: 0, jump });
      t += 1 / 30;
    }
    return { ok: wi >= wps.length, y: sim.pos.y, falls: sim.falls };
  }
  const m = MAPS.metropol.build('low');
  let r = walk(m, [-113, 30.5], [[-113, 32], [-113, 39.0], [-110, 39], [-101, 38], [-92, 38], [-86, 40], [-86, 44.5], [-86, 52], [-84, 55], [-83.3, 58.9, 1], [-83.3, 60.0, 1], [-83.3, 61.3]]);
  assert.ok(r.ok && Math.abs(r.y - 12.8) < 0.05, 'Eski Mahalle rooftops → water tower ' + JSON.stringify(r));
  r = walk(m, [0, 121], [[4.5, 121], [10.5, 121], [16, 121], [22, 127], [22, 135.5], [17, 133.5]]);
  assert.ok(r.ok && Math.abs(r.y - 9.4) < 0.05, 'ship bridge roof');
  r = walk(m, [30, 108], [[30, 118]]);
  assert.ok(!r.ok && r.y > -0.1, 'sea wall keeps you out of the water');
  m.dispose();
  const y = MAPS.yikik.build('low');
  r = walk(y, [-73, -13], [[-73, -16.2], [-73, -26.8], [-73.3, -31.8, 1], [-71.8, -31.8, 1], [-71.8, -30.2, 1], [-70, -30.5], [-64, -31]]);
  assert.ok(r.ok && Math.abs(r.y + 2.6) < 0.05, 'metro pit → train roof');
  r = walk(y, [0, 8], [[0, 12], [0, 20.5], [0, 34.6, 1], [0, 38.5], [0, 51.5], [0, 60.5]]);
  assert.ok(r.ok && r.falls === 0, 'jump the broken bridge');
  r = walk(y, [24, -46], [[24, -49], [24, -64.5], [24, -77]]);
  assert.ok(r.ok && Math.abs(r.y - 7.6) < 0.05, 'titan arm ramp');
  r = walk(y, [32, 1], [[32, -3], [32, -26.5], [36, -30]]);
  assert.ok(r.ok && Math.abs(r.y - 10) < 0.05, 'leaning tower ramp');
  r = walk(y, [-7, 36, -3], [[7, 36]]);
  assert.ok(r.ok && r.y < -3, 'wade under the bridge');
  y.dispose();
});

test('shaders compile (glslangValidator, GLSL ES 3.00)', (t) => {
  try { execSync('glslangValidator --version', { stdio: 'pipe' }); } catch { t.skip('glslangValidator missing'); return; }
  const found = new Map();
  for (const id of IDS) for (const q of ['low', 'high']) {
    const m = MAPS[id].build(q);
    m.scene.traverse((o) => {
      const ms = Array.isArray(o.material) ? o.material : o.material ? [o.material] : [];
      for (const mt of ms) if (mt.isShaderMaterial) { const key = mt.fragmentShader + JSON.stringify(mt.defines) + !!o.isInstancedMesh; if (!found.has(key)) found.set(key, { m: mt, inst: !!o.isInstancedMesh, color: !!o.instanceColor, name: o.name }); }
    });
    m.dispose();
  }
  const inc = (src) => { let s = src, g = 0; while (/#include <(\w+)>/.test(s) && g++ < 10) s = s.replace(/#include <(\w+)>/g, (_, n) => THREE.ShaderChunk[n] ?? ''); return s; };
  const common = 'precision highp float;\nprecision highp int;\nprecision highp sampler2D;\n';
  let n = 0; const fails = [];
  for (const { m, inst, color, name } of found.values()) {
    const defs = Object.entries(m.defines || {}).map(([k, v]) => `#define ${k} ${v}`).join('\n') + '\n' + (inst ? '#define USE_INSTANCING\n' : '') + (m.fog ? '#define USE_FOG\n#define FOG_EXP2\n' : '') + (color ? '#define USE_INSTANCING_COLOR\n' : '');
    const vpre = '#version 300 es\n#define attribute in\n#define varying out\n#define texture2D texture\n' + common + defs +
      'uniform mat4 modelMatrix;uniform mat4 modelViewMatrix;uniform mat4 projectionMatrix;uniform mat4 viewMatrix;uniform mat3 normalMatrix;uniform vec3 cameraPosition;uniform bool isOrthographic;\n' +
      (inst ? 'in mat4 instanceMatrix;\n' : '') + (color ? 'in vec3 instanceColor;\n' : '') + 'in vec3 position;in vec3 normal;in vec2 uv;\n';
    const fpre = '#version 300 es\n#define varying in\nlayout(location = 0) out highp vec4 pc_fragColor;\n#define gl_FragColor pc_fragColor\n#define texture2D texture\n' + common + defs +
      'uniform mat4 viewMatrix;uniform vec3 cameraPosition;uniform bool isOrthographic;\nvec4 linearToOutputTexel(vec4 v){return v;}\nvec3 toneMapping(vec3 c){return c;}\n';
    for (const [stage, pre, src] of [['vert', vpre, m.vertexShader], ['frag', fpre, m.fragmentShader]]) {
      // three's common chunk defines average(), which glslang treats as a builtin name: rename for the offline check only
      n++; const f = `/tmp/maps_a_${process.pid}_${n}.${stage}`; fs.writeFileSync(f, (pre + inc(src)).replace(/\baverage\b/g, 'nlAverage'));
      try { execSync(`glslangValidator ${f}`, { stdio: 'pipe' }); } catch (e) { fails.push(`${name} ${stage}: ` + String(e.stdout).split('\n').filter((l) => /ERROR/.test(l)).slice(0, 3).join(' ')); }
      fs.rmSync(f, { force: true });
    }
  }
  assert.deepEqual(fails, [], fails.join('\n'));
  assert.ok(n >= 14, 'shader count ' + n);
});
