// node --test test/model-core-v2.test.mjs
// model-core-v2: every body × quality (bones, NaN, tri budgets, ground/height), LOD ordering, generated textures (pure pixels +
// fake-canvas path), material kinds / clearcoat / envMapIntensity, face.js / secondary.js integration (stubbed when missing),
// mergeSpec v2 extras, per-rig tint.
import { register } from 'node:module';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import test from 'node:test';
import assert from 'node:assert/strict';

const here = path.dirname(fileURLToPath(import.meta.url));
const models = path.join(here, '../src/models/');
// Peers that may not be written yet → stub them through a resolve hook (test-only).
const stubs = {};
if (!fs.existsSync(models + 'parts.js')) stubs['./parts.js'] = 'export const PART_TYPES=[]; export function addPart(){}';
const FACE_STUB = !fs.existsSync(models + 'face.js'), HAIR_STUB = !fs.existsSync(models + 'secondary.js');
if (FACE_STUB) stubs['./face.js'] = `const THREE = globalThis.__THREE_FOR_STUBS;
  export function buildFace(rig, spec){ if (rig.body === 'robot') return; const m = new THREE.Mesh(new THREE.SphereGeometry(0.01, 4, 3), new THREE.MeshStandardMaterial());
    m.name = 'stubFace'; rig.face.add(m); rig.faceRig = { setExpression(){}, lookAt(){}, blink(){}, update(){} }; }`;
if (HAIR_STUB) stubs['./secondary.js'] = `const THREE = globalThis.__THREE_FOR_STUBS;
  export function addHair(rig, style, color){ const g = new THREE.Group(); g.name = 'stubHair:' + style; rig.bones.head.add(g); return g; }`;
if (Object.keys(stubs).length) {
  const map = Object.fromEntries(Object.entries(stubs).map(([k, v]) => [k, 'data:text/javascript,' + encodeURIComponent(v)]));
  const hooks = `const M = ${JSON.stringify(map)};
    export async function resolve(s, c, next){ if (M[s] && c.parentURL && c.parentURL.includes('/models/')) return { url: M[s], shortCircuit: true }; return next(s, c); }`;
  register('data:text/javascript,' + encodeURIComponent(hooks), pathToFileURL('./'));
}
// data: URL stubs can't import the bare 'three' specifier → hand them the module through a global.
const THREE = await import('three');
globalThis.__THREE_FOR_STUBS = THREE;

const H = await import('../src/models/humanoid.js');
const MAT = await import('../src/models/materials.js');
const TX = await import('../src/models/textures.js');
await H.ready;
const { buildFromSpec, buildHero, mergeSpec, BODY_TYPES, triCount } = H;

const colors = { primary: '#1f3f8f', secondary: '#d0d6e0', accent: '#ffb830', skin: '#c98d66', glow: '#5ef0ff', hair: '#221510' };
const sampleParts = [{ type: 'helmet_visor' }, { type: 'cape', color: 'secondary' }, { type: 'sword', side: 'R', glow: true }, { type: 'eyes_glow' }];
const BONES = ['hips', 'spine', 'chest', 'neck', 'head', 'shL', 'shR', 'armL', 'armR', 'elL', 'elR', 'handL', 'handR', 'legL', 'legR', 'knL', 'knR', 'footL', 'footR', 'weaponL', 'weaponR'];
const heights = { slim: 1.75, athletic: 1.85, heavy: 1.95, brute: 2.3, giant: 3.0, cosmic: 2.1, beast: 2.0, robot: 1.95 };
const BUDGET = { low: 8000, medium: 20000, high: 45000 };
const silent = (fn) => { const w = console.warn; console.warn = () => {}; try { return fn(); } finally { console.warn = w; } };

function finiteGeo(root) {
  let ok = true;
  root.traverse(o => {
    for (const v of [o.position.x, o.position.y, o.position.z, o.rotation.x, o.rotation.y, o.rotation.z, o.scale.x, o.scale.y, o.scale.z]) if (!Number.isFinite(v)) ok = false;
    if (o.isMesh) for (const name of ['position', 'normal', 'uv']) { const a = o.geometry.attributes[name]?.array; if (a) for (let i = 0; i < a.length; i++) if (!Number.isFinite(a[i])) { ok = false; break; } }
  });
  return ok;
}
const wp = (o) => o.getWorldPosition(new THREE.Vector3());

for (const body of BODY_TYPES) {
  test(`v2 body ${body}: all qualities`, () => {
    const t = {};
    for (const quality of ['low', 'medium', 'high']) {
      for (const parts of [[], sampleParts]) {
        const rig = silent(() => buildFromSpec({ body, height: heights[body], colors, parts }, { quality }));
        assert.equal(rig.quality, quality);
        for (const b of BONES) assert.ok(rig.bones[b] && rig.bones[b].isObject3D, `bone ${b}`);
        assert.ok(finiteGeo(rig.root), `${body}/${quality} NaN`);
        const tris = triCount(rig.root);
        assert.ok(tris <= BUDGET[quality], `${body}/${quality} tris ${tris} > ${BUDGET[quality]}`);
        if (!parts.length) t[quality] = tris;
        rig.root.updateMatrixWorld(true);
        const bb = new THREE.Box3().setFromObject(rig.root);
        assert.ok(Math.abs(bb.min.y) < 0.03, `${body}/${quality} feet min y ${bb.min.y}`);
        assert.ok(bb.max.y > heights[body] * 0.95 && bb.max.y < heights[body] * 1.15, `${body}/${quality} top ${bb.max.y}`);
        assert.ok(wp(rig.bones.handL).x > 0 && wp(rig.bones.handR).x < 0);
        assert.ok(rig.dims.face && rig.dims.face.eyeL.every(Number.isFinite) && rig.dims.face.eyeRadius > 0, 'face anchors');
        assert.ok(rig.materials.length > 5 && typeof rig.setTint === 'function');
        rig.dispose();
      }
    }
    assert.ok(t.low < t.medium && t.medium < t.high, `LOD order ${JSON.stringify(t)}`);
    console.log(`  ${body.padEnd(9)} low=${t.low} medium=${t.medium} high=${t.high}`);
  });
}

test('default quality comes from globalThis.__NL_QUALITY; buildHero passes {quality}', () => {
  const prev = globalThis.__NL_QUALITY;
  try {
    globalThis.__NL_QUALITY = 'low';
    const a = buildFromSpec({ body: 'athletic', colors, parts: [] });
    assert.equal(a.quality, 'low');
    globalThis.__NL_QUALITY = 'ultra';
    const b = buildFromSpec({ body: 'athletic', colors, parts: [] });
    assert.equal(b.quality, 'high');
    delete globalThis.__NL_QUALITY;
    const hero = { id: 'tq', model: { body: 'slim', height: 1.7, colors, parts: [] }, costumes: [{ id: 'base', model: {} }, { id: 'c2', model: { heightMul: 1.1 } }] };
    const c = buildHero(hero, 'c2', { quality: 'medium' });
    assert.equal(c.quality, 'medium'); assert.ok(Math.abs(c.height - 1.87) < 1e-6);
    const d = buildHero(hero, { quality: 'low' }); // options object in place of costume id
    assert.equal(d.quality, 'low'); assert.equal(d.costumeId, 'base');
    for (const r of [a, b, c, d]) r.dispose();
  } finally { if (prev === undefined) delete globalThis.__NL_QUALITY; else globalThis.__NL_QUALITY = prev; }
});

test('hands: segmented fingers on high, mitten on low (procedural body)', () => {
  const handTris = (q) => { const r = buildFromSpec({ body: 'athletic', colors, parts: [] }, { quality: q, procedural: true }); const n = triCount(r.bones.handR) - triCount(r.bones.weaponR); r.dispose(); return n; };
  const lo = handTris('low'), me = handTris('medium'), hi = handTris('high');
  assert.ok(hi > me && me > lo, `hand tris ${lo}/${me}/${hi}`);
  assert.ok(hi > 900, 'high hand has real fingers');
});

test('hands: skinned body — hand vertices skinned to handR, denser with quality', () => {
  const handVerts = (q) => {
    const r = buildFromSpec({ body: 'athletic', colors, parts: [] }, { quality: q });
    assert.ok(r.skinned && r.skin && r.skin.isSkinnedMesh, 'skinned body');
    const j = r.skin.skeleton.bones.findIndex(b => b.parent === r.bones.handR);
    const si = r.skin.geometry.attributes.skinIndex, sw = r.skin.geometry.attributes.skinWeight; let n = 0;
    for (let i = 0; i < si.count; i++) for (let k = 0; k < 4; k++) if (si.getComponent(i, k) === j && sw.getComponent(i, k) > 0.5) { n++; break; }
    r.dispose(); return n;
  };
  const lo = handVerts('low'), me = handVerts('medium'), hi = handVerts('high');
  assert.ok(hi > me && me > lo && lo > 60, `hand vertices ${lo}/${me}/${hi}`);
});

test('pivot conventions still hold (v2 geometry)', () => {
  const rig = buildFromSpec({ body: 'brute', colors, parts: [] }, { quality: 'high' });
  const B = rig.bones, hz = () => wp(B.handR).z;
  const z0 = hz(); B.armR.rotation.x = 1.0; rig.root.updateMatrixWorld(true); assert.ok(hz() > z0 + 0.2);
  B.armR.rotation.x = 0; B.elR.rotation.x = 1.2; rig.root.updateMatrixWorld(true); assert.ok(hz() > z0 + 0.1);
  B.elR.rotation.x = 0; const f0 = wp(B.footL).z; B.knL.rotation.x = -1.2; rig.root.updateMatrixWorld(true); assert.ok(wp(B.footL).z < f0 - 0.1);
  rig.dispose();
});

test('face.js / secondary.js integration', () => {
  const rig = buildFromSpec({ body: 'athletic', colors, parts: [] }, { quality: 'high' });
  if (FACE_STUB) {
    assert.ok(rig.faceRig, 'faceRig from face.js');
    assert.equal(rig.faceBasic, null, 'built-in eyes removed when face.js provides a faceRig');
    assert.ok(rig.face.getObjectByName('stubFace'));
  } else if (rig.faceRig) assert.equal(rig.faceBasic, null);
  else assert.ok(rig.faceBasic && rig.faceBasic.children.length > 0, 'fallback face');
  if (HAIR_STUB) assert.equal(rig.hair?.name, 'stubHair:short');
  const helm = buildFromSpec({ body: 'athletic', colors, parts: [{ type: 'helmet_knight' }] });
  if (HAIR_STUB) assert.equal(helm.hair, null, 'no hair under head-covering parts');
  const styled = buildFromSpec({ body: 'slim', colors, hair: 'ponytail', parts: [] });
  if (HAIR_STUB) assert.equal(styled.hair?.name, 'stubHair:ponytail');
  const bald = buildFromSpec({ body: 'slim', colors, hair: 'bald', parts: [] });
  assert.equal(bald.hair, null);
  const robot = buildFromSpec({ body: 'robot', colors, parts: [] });
  assert.ok(robot.faceBasic, 'robot keeps its visor');
  for (const r of [rig, helm, styled, bald, robot]) r.dispose();
});

test('textures: pure pixels are finite, in range and tile seamlessly', () => {
  assert.equal(TX.getMaps('fabric'), null, 'no canvas in Node → null');
  for (const k of TX.TEXTURE_KINDS) {
    const p = TX.pixels(k, 64);
    assert.equal(p.color.length, 64 * 64 * 4); assert.equal(p.normal.length, 64 * 64 * 4);
    for (const v of p.height) assert.ok(Number.isFinite(v));
    // normals point outward (blue channel high)
    let minB = 255; for (let i = 2; i < p.normal.length; i += 4) minB = Math.min(minB, p.normal[i]);
    assert.ok(minB > 128, `${k} normal z`);
    // seamless: the jump across the wrap is no bigger than across the middle of the tile (+ small tolerance)
    const e = 1e-4; let wu = 0, wv = 0, mu = 0, mv = 0;
    for (let i = 0; i < 200; i++) {
      const t = (i + 0.37) / 200;
      wu += Math.abs(TX.pattern(k, e, t)[0] - TX.pattern(k, 1 - e, t)[0]); mu += Math.abs(TX.pattern(k, 0.5 + e, t)[0] - TX.pattern(k, 0.5 - e, t)[0]);
      wv += Math.abs(TX.pattern(k, t, e)[0] - TX.pattern(k, t, 1 - e)[0]); mv += Math.abs(TX.pattern(k, t, 0.5 + e)[0] - TX.pattern(k, t, 0.5 - e)[0]);
    }
    assert.ok(wu <= mu * 1.6 + 2 && wv <= mv * 1.6 + 2, `${k} tiles (${wu.toFixed(2)}/${mu.toFixed(2)}, ${wv.toFixed(2)}/${mv.toFixed(2)})`);
  }
});

test('materials: kinds, envMapIntensity, clearcoat by quality, auto kind for parts', () => {
  const s1 = MAT.beginMatScope({ quality: 'high' });
  const visor = MAT.visorMat('#3366ff'), skin = MAT.kindMat('skin', '#c98d66'), cloth = MAT.mat('#884422', { metal: 0.02, rough: 0.82 });
  const glow = MAT.glowMat('#00ffff', 2);
  MAT.endMatScope();
  assert.ok(visor.isMeshPhysicalMaterial && visor.clearcoat > 0.5, 'visor clearcoat on high');
  assert.equal(skin.userData.kind, 'skin'); assert.ok(skin.envMapIntensity < 0.5 && skin.roughness >= 0.5);
  assert.equal(cloth.userData.kind, 'fabric', 'parts cloth preset → fabric kind on high');
  assert.ok(!glow.userData.kind && glow.userData.glow);
  assert.ok(s1.list.length === 4);
  MAT.beginMatScope({ quality: 'low' });
  const v2 = MAT.visorMat('#3366ff'), c2 = MAT.mat('#884422', { metal: 0.02, rough: 0.82 }), none = MAT.mat('#884422', { kind: 'none' });
  MAT.endMatScope();
  assert.ok(!v2.isMeshPhysicalMaterial && v2.roughness <= 0.2, 'glossy standard visor on low');
  assert.equal(c2.userData.kind, undefined, 'no auto kind below high'); assert.equal(none.userData.kind, undefined);
  assert.equal(MAT.resolveQuality('ultra'), 'high'); assert.equal(MAT.resolveQuality('nope'), 'high');
});

test('fake canvas: detail maps reach body materials and UVs follow texel density', () => {
  const saved = globalThis.document;
  globalThis.document = { createElement: () => ({ width: 0, height: 0, getContext: () => ({ createImageData: (w, h) => ({ data: new Uint8ClampedArray(w * h * 4) }), putImageData() {} }) }) };
  try {
    TX.clearTextureCache();
    const maps = TX.getMaps('fabric', { size: 64 });
    assert.ok(maps && maps.map.isTexture && maps.normalMap.isTexture && maps.roughnessMap.isTexture && maps.map.userData.shared);
    assert.equal(maps.map.wrapS, THREE.RepeatWrapping);
    const rig = buildFromSpec({ body: 'athletic', colors, parts: [] }, { quality: 'high' });
    for (const r of [rig, buildFromSpec({ body: 'athletic', colors, parts: [] }, { quality: 'high', procedural: true })]) {
      // skinned body: one SkinnedMesh with [suit, skin, sec, sole] slots; procedural: merged suit mesh on the chest bone
      const suit = r.skinned ? { material: r.skin.material[0], geometry: r.skin.geometry } : r.bones.chest.children.find(o => o.isMesh && o.material.userData.kind === 'suit');
      assert.ok(suit && suit.material.userData.kind === 'suit', 'suit mesh');
      assert.ok(suit.material.normalMap && suit.material.map && suit.material.roughnessMap, 'suit has detail maps');
      const uv = suit.geometry.attributes.uv.array; let mx = 0; for (const v of uv) mx = Math.max(mx, v);
      assert.ok(mx > 1.5, 'uvs scaled to tile size');
      if (r !== rig) r.dispose();
    }
    assert.ok(rig.skinned, 'default body is skinned');
    const skinM = rig.materials.find(m => m.userData.kind === 'skin');
    assert.ok(skinM && skinM.normalMap, 'skin pores');
    const low = buildFromSpec({ body: 'athletic', colors, parts: [] }, { quality: 'low' });
    assert.ok(low.materials.every(m => !m.normalMap), 'no detail maps on low');
    rig.dispose(); low.dispose();
    assert.ok(maps.normalMap.image, 'shared textures survive rig.dispose');
  } finally { if (saved === undefined) delete globalThis.document; else globalThis.document = saved; TX.clearTextureCache(); }
});

test('mergeSpec v2: removeParts, heightMul, color expressions', () => {
  const base = { body: 'athletic', height: 1.8, colors: { primary: '#ff0000', secondary: '#00ff00', glow: '#0000ff' }, parts: [{ type: 'cape' }, { type: 'sword' }] };
  const m = mergeSpec(base, { heightMul: 1.2, removeParts: ['cape'], addParts: [{ type: 'halo' }], colors: { primary: 'hue:+120', secondary: 'swap:primary', glow: 'light:+0.5', accent: '#123456' } });
  assert.deepEqual(m.parts.map(p => p.type), ['sword', 'halo']);
  assert.ok(Math.abs(m.height - 2.16) < 1e-9);
  assert.equal(m.colors.primary, '#00ff00'); assert.equal(m.colors.secondary, '#ff0000'); assert.equal(m.colors.accent, '#123456');
  assert.ok(m.colors.glow.startsWith('#') && m.colors.glow !== '#0000ff');
  assert.ok(!('heightMul' in m) && !('removeParts' in m) && !('addParts' in m));
  const bad = mergeSpec(base, { colors: { primary: 'hue:abc' } }); assert.equal(bad.colors.primary, '#ff0000');
});

test('per-rig tint with physical materials, dispose keeps shared geometry', () => {
  const a = buildFromSpec({ body: 'athletic', colors, parts: [{ type: 'helmet_visor' }] }, { quality: 'high' });
  const b = buildFromSpec({ body: 'athletic', colors, parts: [] }, { quality: 'high' });
  assert.ok(!a.materials.some(m => b.materials.includes(m)));
  a.setTint('#ff0000');
  assert.ok(a.materials.filter(m => m.emissive).every(m => m.emissive.getHex() === 0xff0000));
  assert.ok(b.materials.every(m => !m.emissive || m.emissive.getHex() !== 0xff0000));
  a.setTint(null);
  a.dispose(); b.dispose();
  const c = buildFromSpec({ body: 'athletic', colors, parts: [] }, { quality: 'high' }); // cached geometry still usable after dispose
  assert.ok(finiteGeo(c.root) && triCount(c.root) > 10000);
  c.dispose();
});

test('build time is reasonable (warm cache)', () => {
  const t0 = performance.now();
  for (let i = 0; i < 6; i++) silent(() => buildFromSpec({ body: BODY_TYPES[i % BODY_TYPES.length], colors, parts: sampleParts }, { quality: 'high' })).dispose();
  const per = (performance.now() - t0) / 6;
  console.log(`  ~${per.toFixed(1)} ms per high-quality hero`);
  assert.ok(per < 400, `build ${per} ms`);
});
