// node --test test/bodymesh.test.mjs
// Stage 2 of the realistic bodies: Blender skinned meshes (bodydata.js / bodymesh.js) in humanoid.js — decode, bind pose vs the
// game skeleton, skinning follows the animated pivots, procedural fallback, head fit (hair / helmets / face), body probe for
// parts, tri + draw-call budgets per quality (must not exceed the old procedural body), dispose / tint.
import test from 'node:test';
import assert from 'node:assert/strict';

const THREE = await import('three');
const BM = await import('../src/models/bodymesh.js');
const { BODY_MANIFEST } = await import('../src/models/bodydata.js');
const H = await import('../src/models/humanoid.js');
await H.ready;
const { buildFromSpec, buildHero, BODY_TYPES } = H;

const colors = { primary: '#1f3f8f', secondary: '#d0d6e0', accent: '#ffb830', skin: '#c98d66', glow: '#5ef0ff', hair: '#221510' };
const silent = (fn) => { const w = console.warn; console.warn = () => {}; try { return fn(); } finally { console.warn = w; } };
const SKINNED = BODY_TYPES.filter(b => b !== 'robot');
const Q = ['low', 'medium', 'high'];

test('embedded body data decodes; LOD tri counts and groups match the manifest', () => {
  assert.ok(BM.BODY_OK, 'BODY_OK');
  assert.deepEqual(BM.BODY_JOINTS, BODY_MANIFEST.joints);
  for (const body of SKINNED) assert.ok(BM.hasBody(body), body);
  assert.ok(!BM.hasBody('robot'), 'robot stays procedural');
  for (const lod of Q) {
    const g = BM.bodyGeometry('athletic', lod);
    assert.equal(g.index.count / 3, BODY_MANIFEST.tris[lod], lod);
    assert.equal(g.groups.length, 4);
    assert.ok(g.userData.shared, 'shared geometry');
    for (const n of ['position', 'normal', 'uv', 'skinIndex', 'skinWeight']) assert.ok(g.attributes[n], n);
    const p = g.attributes.position.array, nn = g.attributes.normal.array;
    for (let i = 0; i < p.length; i++) assert.ok(Number.isFinite(p[i]) && Number.isFinite(nn[i]));
    assert.equal(BM.bodyGeometry('athletic', lod), g, 'cached');
    const t = BM.bodyGeometry('heavy', lod, [0.16, 0.1, 0.16, 0.16]);
    assert.notEqual(t, BM.bodyGeometry('heavy', lod)); assert.equal(t.attributes.position, BM.bodyGeometry('heavy', lod).attributes.position, 'tile variants share attributes');
  }
});

test('every body but robot is skinned; procedural fallback via opts.procedural / __NL_PROC_BODY', () => {
  for (const body of BODY_TYPES) {
    const r = silent(() => buildFromSpec({ body, colors, parts: [] }, { quality: 'medium' }));
    assert.equal(r.skinned, body !== 'robot', body);
    if (r.skinned) {
      assert.ok(r.skin.isSkinnedMesh && r.skin.skeleton.bones.length === BM.BODY_JOINTS.length);
      assert.ok(r.skinBindDev < 1e-4, `${body}: game skeleton ≠ Blender bind matrices (${r.skinBindDev})`);
      assert.equal(r.skin.material.length, 4);
      assert.deepEqual(r.skin.material.map(m => m.userData.kind), [r.body === 'beast' ? 'leather' : r.body === 'cosmic' ? undefined : 'suit', 'skin', ...(r.body === 'beast' ? ['scales'] : ['heavy', 'brute', 'giant'].includes(r.body) ? ['armor'] : ['leather']), 'leather'].map((k, i) => (i === 0 && r.body === 'cosmic' ? r.skin.material[0].userData.kind : k)));
      assert.ok(r.dims.headR < r.dims.headRProc && r.dims.headR > 0.08, 'effective head radius');
      assert.deepEqual(r.dims.face.eyeL, BODY_MANIFEST.face[body].eyeL);
      const s = r.headShape(0, 1, 0); assert.ok(s.every(Number.isFinite) && s[1] > 0.8 && s[1] < 1.5, 'head top from the map');
    }
    r.dispose();
  }
  const p = buildFromSpec({ body: 'athletic', colors, parts: [] }, { procedural: true });
  assert.equal(p.skinned, false); assert.ok(p.bones.chest.children.some(o => o.isMesh && o.name === 'chest_body'));
  globalThis.__NL_PROC_BODY = true;
  try { const g = buildFromSpec({ body: 'slim', colors, parts: [] }); assert.equal(g.skinned, false); g.dispose(); } finally { delete globalThis.__NL_PROC_BODY; }
  p.dispose();
});

test('skinning follows the pivots (rest and animated), feet on the ground, top at the requested height', () => {
  const v = new THREE.Vector3(), w = new THREE.Vector3();
  for (const body of SKINNED) {
    const height = { slim: 1.75, athletic: 1.85, heavy: 1.95, brute: 2.3, giant: 3.0, cosmic: 2.1, beast: 2.0 }[body];
    const r = buildFromSpec({ body, height, colors, parts: [] }, { quality: 'low' });
    const m = r.skin, g = m.geometry, si = g.attributes.skinIndex, sw = g.attributes.skinWeight;
    const jh = m.skeleton.bones.findIndex(b => b.parent === r.bones.handR);
    const hand = []; for (let i = 0; i < si.count; i++) if (si.getX(i) === jh && sw.getX(i) > 0.9) hand.push(i);
    assert.ok(hand.length > 20, `${body} hand verts`);
    const dist = () => { r.root.updateMatrixWorld(true); m.skeleton.update(); r.bones.handR.getWorldPosition(w); let mx = 0;
      for (const i of hand) { m.getVertexPosition(i, v); v.applyMatrix4(m.matrixWorld); mx = Math.max(mx, v.distanceTo(w)); } return mx; };
    const d0 = dist();
    r.bones.armR.rotation.x = 1.2; r.bones.elR.rotation.x = 1.0; r.bones.chest.rotation.y = 0.5;
    const d1 = dist();
    assert.ok(d0 < 0.25 * r.scale * (body === 'brute' ? 1.6 : 1.2) && Math.abs(d1 - d0) < 1e-3, `${body}: hand vertices stay on the hand (${d0.toFixed(3)} → ${d1.toFixed(3)})`);
    r.bones.armR.rotation.x = 0; r.bones.elR.rotation.x = 0; r.bones.chest.rotation.y = 0; r.root.updateMatrixWorld(true); m.skeleton.update();
    // rest pose (skinned) vertices: feet at y≈0, top ≈ height
    let lo = Infinity, hi = -Infinity;
    for (let i = 0; i < g.attributes.position.count; i += 3) { m.getVertexPosition(i, v); v.applyMatrix4(m.matrixWorld); lo = Math.min(lo, v.y); hi = Math.max(hi, v.y); }
    assert.ok(Math.abs(lo) < 0.03 * height && Math.abs(hi - height) < 0.02 * height, `${body}: y ${lo.toFixed(3)}..${hi.toFixed(3)} for height ${height}`);
    assert.ok(m.boundingSphere && m.boundingSphere.radius > 1.2, 'generous culling sphere');
    r.dispose();
  }
});

test('body probe and head fit: parts fit the skinned body, helmets follow the real head', () => {
  const r = buildFromSpec({ body: 'heavy', colors, parts: [{ type: 'chest_plate' }, { type: 'bracers' }, { type: 'helmet_full' }, { type: 'cape' }] }, { quality: 'high' });
  for (const j of ['hips', 'chest', 'head', 'armL', 'elR', 'knL']) { const p = r.bodyProbe(j); assert.ok(p && p[0].geometry.attributes.position.count > 30 && p[0].name === j + '_body', j); }
  let bad = 0; r.root.traverse(o => { if (o.isMesh && !o.isSkinnedMesh) { const a = o.geometry.attributes.position.array; for (let i = 0; i < a.length; i++) if (!Number.isFinite(a[i])) { bad++; break; } } });
  assert.equal(bad, 0, 'no NaN in parts');
  const W = r.dims.headWarp; assert.ok(W && typeof W.delta === 'function');
  assert.ok(W.delta(1, 0, 0) < -0.005, 'sides: the real head is narrower than the old skull (ears included)');
  assert.ok(W.delta(0, -0.8, 0.6) > 0.01, 'chin: the real jaw reaches lower / further forward');
  r.dispose();
});

// ---------------------------------------------------------------- budgets (vs the old procedural body, same specs)
function cost(root) {
  let tris = 0, draws = 0;
  root.traverse(o => {
    if (!o.isMesh || !o.visible || !o.geometry) return;
    const g = o.geometry;
    if (Array.isArray(o.material) && g.groups.length) for (const gr of g.groups) { if (o.material[gr.materialIndex]) { draws++; tris += gr.count / 3; } }
    else { draws++; tris += (g.index ? g.index.count : g.attributes.position.count) / 3; }
  });
  return { tris: Math.round(tris), draws };
}
function scene(ids, q, proc) {
  if (proc) globalThis.__NL_PROC_BODY = true;
  try {
    let t = 0, d = 0;
    for (const id of ids) { const def = H_HEROES.HERO[id]; const r = silent(() => buildHero(def, 'base', { quality: q })); const c = cost(r.root); t += c.tris; d += c.draws; r.dispose(); }
    return { tris: t, draws: d };
  } finally { delete globalThis.__NL_PROC_BODY; }
}
const H_HEROES = await import('../src/data/heroes.js');
test('budgets: per quality the skinned body costs ≤ the old body (tris) and fewer draw calls — bare body, 3-hero battle, 5-hero lineup', () => {
  const rows = [];
  for (const q of Q) {
    for (const body of SKINNED) {
      const spec = { body, colors, parts: [], hair: 'bald' };
      const n = buildFromSpec(spec, { quality: q }), o = buildFromSpec(spec, { quality: q, procedural: true });
      const cn = cost(n.root), co = cost(o.root);
      assert.ok(cn.tris <= co.tris, `${body}/${q} tris ${cn.tris} > old ${co.tris}`);
      assert.ok(cn.draws < co.draws, `${body}/${q} draws ${cn.draws} ≥ old ${co.draws}`);
      if (body === 'athletic') rows.push(`bare ${q}: tris ${co.tris} → ${cn.tris}, draws ${co.draws} → ${cn.draws}`);
      n.dispose(); o.dispose();
    }
    for (const [label, ids] of [['battle3', ['vektor', 'buzkiran', 'sancak']], ['lineup5', ['g0054', 'g0440', 'g0326', 'g0617', 'g1104']]]) {
      const a = scene(ids, q, true), b = scene(ids, q, false);
      assert.ok(b.tris <= a.tris && b.draws < a.draws, `${label}/${q}: ${JSON.stringify(a)} → ${JSON.stringify(b)}`);
      rows.push(`${label} ${q}: tris ${a.tris} → ${b.tris}, draws ${a.draws} → ${b.draws}`);
    }
  }
  console.log('  ' + rows.join('\n  '));
});

test('tint, dispose and shared geometry', () => {
  const a = buildFromSpec({ body: 'brute', colors, parts: [] }, { quality: 'high' });
  const g = a.skin.geometry;
  a.setTint('#ff0000');
  assert.ok(a.skin.material.filter(m => m.emissive).every(m => m.emissive.getHex() === 0xff0000));
  a.setTint(null);
  a.dispose();
  assert.ok(g.attributes.position && g.attributes.position.count > 0, 'shared geometry survives dispose');
  const b = buildFromSpec({ body: 'brute', colors, parts: [] }, { quality: 'high' });
  assert.equal(b.skin.geometry.attributes.position, g.attributes.position); b.dispose();
});

test('skinSnapshot bakes the current pose (afterimage helper) and matches three.js skinning', () => {
  const r = buildFromSpec({ body: 'athletic', colors, parts: [] }, { quality: 'low' });
  r.bones.armR.rotation.x = 1.3; r.bones.knL.rotation.x = -1.0; r.root.position.set(2, 0, 1);
  const g = r.skinSnapshot();
  const v = new THREE.Vector3(), p = g.attributes.position; let worst = 0;
  for (let i = 0; i < p.count; i += 7) { r.skin.getVertexPosition(i, v); worst = Math.max(worst, v.distanceTo(new THREE.Vector3().fromBufferAttribute(p, i))); }
  assert.ok(worst < 1e-4, `snapshot vs getVertexPosition ${worst}`);
  assert.equal(r.skinSnapshot(g), g, 'buffers reused');
  r.dispose();
});
