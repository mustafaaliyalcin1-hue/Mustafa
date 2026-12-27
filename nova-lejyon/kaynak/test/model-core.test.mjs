// node --test test/model-core.test.mjs   (or: node test/model-core.test.mjs)
// Builds a rig for every body type, checks bones, NaN, triangle budget, feet at y=0, pivot conventions, tint/dispose.
import { register } from 'node:module';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import test from 'node:test';
import assert from 'node:assert/strict';

const here = path.dirname(fileURLToPath(import.meta.url));
const partsFile = path.join(here, '../src/models/parts.js');
// If parts.js (other agent) is not written yet, stub it via a resolve hook (test-only).
if (!fs.existsSync(partsFile)) {
  const stub = 'data:text/javascript,' + encodeURIComponent('export const PART_TYPES=[]; export function addPart(){}');
  const hooks = `export async function resolve(s, c, next){ if (s === './parts.js' && c.parentURL && c.parentURL.endsWith('/models/humanoid.js')) return { url: ${JSON.stringify(stub)}, shortCircuit: true }; return next(s, c); }`;
  register('data:text/javascript,' + encodeURIComponent(hooks), pathToFileURL('./'));
  console.log('(parts.js missing → using stub)');
}

const THREE = await import('three');
const { buildFromSpec, buildHero, mergeSpec, BODY_TYPES } = await import('../src/models/humanoid.js');
const { mat, colorOf, beginMatScope, endMatScope } = await import('../src/models/materials.js');

const colors = { primary: '#1f3f8f', secondary: '#d0d6e0', accent: '#ffb830', skin: '#c98d66', glow: '#5ef0ff', hair: '#221510' };
const sampleParts = [{ type: 'helmet_visor' }, { type: 'cape', color: 'secondary' }, { type: 'sword', side: 'R', glow: true }, { type: 'eyes_glow' }, { type: 'not_a_part' }];
const BONES = ['hips', 'spine', 'chest', 'neck', 'head', 'shL', 'shR', 'armL', 'armR', 'elL', 'elR', 'handL', 'handR', 'legL', 'legR', 'knL', 'knR', 'footL', 'footR'];

function tris(root) { let n = 0; root.traverse(o => { if (o.isMesh && o.visible) { const g = o.geometry; n += (g.index ? g.index.count : g.attributes.position.count) / 3; } }); return n; }
function noNaN(root) { let ok = true; root.traverse(o => { for (const v of [o.position.x, o.position.y, o.position.z, o.rotation.x, o.scale.x]) if (!Number.isFinite(v)) ok = false; if (o.isMesh) { const a = o.geometry.attributes.position.array; for (let i = 0; i < a.length; i += 7) if (!Number.isFinite(a[i])) ok = false; } }); return ok; }
function bbox(root) { root.updateMatrixWorld(true); return new THREE.Box3().setFromObject(root); }
const wp = (o) => o.getWorldPosition(new THREE.Vector3());

const heights = { slim: 1.75, athletic: 1.85, heavy: 1.95, brute: 2.3, giant: 3.0, cosmic: 2.1, beast: 2.0, robot: 1.95 };
for (const body of BODY_TYPES) {
  test(`body ${body}`, () => {
    for (const parts of [[], sampleParts]) {
      const rig = buildFromSpec({ body, height: heights[body], colors, parts });
      for (const b of BONES) assert.ok(rig.bones[b] && rig.bones[b].isObject3D, `bone ${b}`);
      assert.ok(noNaN(rig.root), 'NaN');
      const t = tris(rig.root); assert.ok(t > 1500 && t <= 40000, `tris ${t}`);
      const bb = bbox(rig.root);
      const feet = Math.min(wp(rig.bones.footL).y, wp(rig.bones.footR).y);
      assert.ok(Math.abs(bb.min.y) < 0.03, `feet min y ${bb.min.y}`);
      assert.ok(feet > 0 && feet < 0.2, 'ankles above ground');
      assert.ok(Math.abs(rig.headY - heights[body]) < 0.01 && bb.max.y > heights[body] * 0.95 && bb.max.y < heights[body] * 1.15, `height ${bb.max.y}`);
      assert.ok(rig.radius >= 0.35 && rig.radius <= 1.3);
      assert.ok(Array.isArray(rig.updaters) && rig.materials.length > 5);
      // left side is +X (facing +Z)
      assert.ok(wp(rig.bones.handL).x > 0 && wp(rig.bones.handR).x < 0);
      if (parts.length === 0) console.log(`  ${body.padEnd(9)} tris=${t} meshes=${countMeshes(rig.root)} radius=${rig.radius.toFixed(2)} top=${bb.max.y.toFixed(2)}`);
      rig.dispose();
    }
  });
}
function countMeshes(root) { let n = 0; root.traverse(o => { if (o.isMesh) n++; }); return n; }

test('pivot conventions', () => {
  const rig = buildFromSpec({ body: 'athletic', height: 1.85, colors, parts: [] });
  const B = rig.bones;
  const hz = () => wp(B.handR).z;
  const z0 = hz(); B.armR.rotation.x = 1.0; rig.root.updateMatrixWorld(true);
  assert.ok(hz() > z0 + 0.2, 'armR +X swings forward');
  B.armR.rotation.x = 0; B.elR.rotation.x = 1.2; rig.root.updateMatrixWorld(true);
  assert.ok(hz() > z0 + 0.1, 'elR +X bends forward');
  B.elR.rotation.x = 0;
  const f0 = wp(B.footL).z; B.knL.rotation.x = -1.2; rig.root.updateMatrixWorld(true);
  assert.ok(wp(B.footL).z < f0 - 0.1, 'knL -X bends backward');
  B.knL.rotation.x = 0; B.legL.rotation.x = 0.8; rig.root.updateMatrixWorld(true);
  assert.ok(wp(B.footL).z > f0 + 0.1, 'legL +X swings forward');
  B.legL.rotation.x = 0; const h0 = wp(B.head).z; B.spine.rotation.x = 0.5; rig.root.updateMatrixWorld(true);
  assert.ok(wp(B.head).z > h0 + 0.05, 'spine +X leans forward');
  // hand/weapon frame is normal (det > 0)
  assert.ok(B.handR.matrixWorld.determinant() > 0 && B.footL.matrixWorld.determinant() > 0 && B.knL.matrixWorld.determinant() > 0);
  rig.dispose();
});

test('tint, per-rig materials, mergeSpec, buildHero', () => {
  const a = buildFromSpec({ body: 'athletic', colors, parts: [] }), b = buildFromSpec({ body: 'athletic', colors, parts: [] });
  assert.ok(!a.materials.some(m => b.materials.includes(m)), 'materials are per rig');
  const m0 = a.materials.find(m => m.emissive); const e0 = m0.emissive.getHex();
  a.setTint('#ff0000'); assert.equal(m0.emissive.getHex(), 0xff0000);
  assert.notEqual(b.materials[0].emissive.getHex(), 0xff0000);
  a.setTint(null); assert.equal(m0.emissive.getHex(), e0);
  const ms = mergeSpec({ body: 'athletic', height: 1.8, colors: { primary: '#111111', glow: '#00ff00' }, parts: [{ type: 'cape' }] }, { body: 'robot', colors: { primary: '#222222' }, addParts: [{ type: 'aura' }] });
  assert.equal(ms.body, 'robot'); assert.equal(ms.colors.primary, '#222222'); assert.equal(ms.colors.glow, '#00ff00'); assert.equal(ms.parts.length, 2);
  const ms2 = mergeSpec({ parts: [{ type: 'cape' }] }, { parts: [{ type: 'wings_mech' }] }); assert.deepEqual(ms2.parts.map(p => p.type), ['wings_mech']);
  const hero = { id: 'test', model: { body: 'slim', height: 1.7, colors, parts: [] }, costumes: [{ id: 'base', model: {} }, { id: 'c2', model: { body: 'giant', height: 2.8 } }] };
  const r1 = buildHero(hero), r2 = buildHero(hero, 'c2'), r3 = buildHero(hero, 'nope');
  assert.equal(r1.body, 'slim'); assert.equal(r2.body, 'giant'); assert.ok(r2.height > 2.7); assert.equal(r3.body, 'slim');
  const r4 = buildFromSpec({ body: 'weird', height: NaN, colors: {} }); assert.ok(noNaN(r4.root));
  assert.equal(colorOf(colors, 'accent'), '#ffb830'); assert.equal(colorOf(colors, '#123456'), '#123456'); assert.equal(colorOf({}, 'glow'), '#66e0ff');
  // global cache outside scope
  assert.equal(mat('#ff00ff'), mat('#ff00ff'));
  beginMatScope(); const sm = mat('#ff00ff'); endMatScope(); assert.notEqual(sm, mat('#ff00ff'));
  for (const r of [a, b, r1, r2, r3, r4]) r.dispose();
});
