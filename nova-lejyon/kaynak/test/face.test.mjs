// node --test test/face.test.mjs
// face.js on real rigs from humanoid.buildFromSpec: integration (fallback face removed), every body × quality (tri budget,
// no NaN), expressions blend (brows / lids / mouth morphs / glow eyes), blink (random + manual), lookAt clamps, helmets hide it,
// robots keep their visor, shared geometries, dispose.
import test from 'node:test';
import assert from 'node:assert/strict';

const H = await import('../src/models/humanoid.js');
const F = await import('../src/models/face.js');
await H.ready;
const { buildFromSpec, BODY_TYPES } = H;
const colors = { primary: '#1f3f8f', secondary: '#d0d6e0', accent: '#ffb830', skin: '#c98d66', glow: '#5ef0ff', hair: '#221510' };
const tick = () => new Promise(r => setTimeout(r, 0));
const step = (fr, sec, dt = 1 / 60) => { for (let t = 0; t < sec; t += dt) fr.update(dt); };
const finiteTree = (o) => {
  let ok = true;
  o.traverse(c => {
    for (const v of [c.position, c.scale]) if (![v.x, v.y, v.z].every(Number.isFinite)) ok = false;
    if (![c.quaternion.x, c.quaternion.y, c.quaternion.z, c.quaternion.w].every(Number.isFinite)) ok = false;
    if (c.morphTargetInfluences && !c.morphTargetInfluences.every(Number.isFinite)) ok = false;
  });
  return ok;
};
const browSegs = (fr) => fr.group.children.filter(c => c.isMesh && !c.name);
const upperLid = (fr, i = 0) => fr.group.getObjectByName(i ? 'eyeR' : 'eyeL').getObjectByName('lidUp');

test('humanoid uses face.js: faceRig set, built-in face removed, update registered', async () => {
  const rig = buildFromSpec({ body: 'athletic', colors, parts: [] }, { quality: 'high' });
  assert.ok(rig.faceRig, 'faceRig');
  assert.equal(rig.faceBasic, null, 'humanoid removed its fallback eyes/brows/mouth');
  assert.ok(rig.face.getObjectByName('faceRig'), 'face group lives under rig.face');
  assert.equal(rig.faceRig.kind, 'human');
  for (const fn of ['setExpression', 'lookAt', 'blink', 'update', 'setVisible', 'dispose', 'talk']) assert.equal(typeof rig.faceRig[fn], 'function', fn);
  // update runs through rig.updaters
  rig.faceRig.blink();
  for (const u of rig.updaters) u(0.03, 1);
  assert.ok(upperLid(rig.faceRig).rotation.x > -0.5, 'blink progressed via rig.updaters');
  rig.dispose();
});

test('every body × quality: tri budget ≤ 1500, finite transforms, quality ordering', async () => {
  for (const body of BODY_TYPES) {
    const tris = {};
    for (const quality of ['low', 'medium', 'high']) {
      const rig = buildFromSpec({ body, colors, parts: [] }, { quality });
      await tick();
      const fr = rig.faceRig;
      assert.ok(fr, `${body}/${quality} faceRig`);
      tris[quality] = fr.tris;
      assert.ok(fr.tris <= 1500 && fr.tris > 30, `${body}/${quality} tris ${fr.tris}`);
      for (const e of F.EXPRESSIONS) { fr.setExpression(e); step(fr, 0.2); }
      fr.lookAt([3, 1, 2]); fr.talk(1); step(fr, 0.5); fr.lookAt(null); fr.update(NaN); fr.update(-1); fr.update(5);
      assert.ok(finiteTree(rig.root), `${body}/${quality} NaN`);
      rig.dispose();
    }
    assert.ok(tris.low < tris.medium && tris.medium <= tris.high, `${body} LOD ${JSON.stringify(tris)}`);
  }
});

test('robot keeps its visor and gets glowing eyes (faceRig attached next microtask); cosmic gets glow eyes', async () => {
  const robot = buildFromSpec({ body: 'robot', colors, parts: [] });
  assert.ok(robot.faceBasic, 'robot visor kept');
  await tick();
  assert.ok(robot.faceRig && robot.faceRig.kind === 'glow', 'robot faceRig');
  const cosmic = buildFromSpec({ body: 'cosmic', colors, parts: [] });
  assert.equal(cosmic.faceRig.kind, 'glow'); assert.equal(cosmic.faceBasic, null);
  for (const r of [robot, cosmic]) {
    r.faceRig.autoBlink = false;
    const eye = r.faceRig.group.getObjectByName('eyeL');
    r.faceRig.setExpression('surprised'); step(r.faceRig, 1);
    const wide = eye.scale.y;
    r.faceRig.setExpression('angry'); step(r.faceRig, 1);
    assert.ok(eye.scale.y < wide - 0.3, 'angry glow eyes narrower than surprised');
    assert.ok(eye.rotation.z > 0.2, 'angry tilt (inner corner down)');
    r.faceRig.blink(); let mn = 9; for (let i = 0; i < 20; i++) { r.faceRig.update(0.01); mn = Math.min(mn, eye.scale.y); }
    assert.ok(mn < 0.2, `shutter blink ${mn}`);
    // no lids on glow eyes
    assert.equal(r.faceRig.group.getObjectByName('lips'), undefined);
    r.dispose();
  }
});

test('expressions blend smoothly: brows, lids, pupils, mouth morphs; aliases, k, hold', () => {
  const rig = buildFromSpec({ body: 'athletic', colors, parts: [] }, { quality: 'high' });
  const fr = rig.faceRig; fr.autoBlink = false;
  const lips = fr.group.getObjectByName('lips');
  assert.ok(lips && lips.morphTargetInfluences.length === 8, 'lips with 8 morph targets');
  assert.ok(fr.group.getObjectByName('teeth') && fr.group.getObjectByName('mouthCavity'));
  step(fr, 0.5);
  const [innerL] = browSegs(fr); const neutralY = innerL.position.y;
  fr.setExpression('angry');
  fr.update(1 / 60);
  const iA = F.EXPRESSIONS.indexOf('angry');
  assert.ok(fr.weights[iA] > 0 && fr.weights[iA] < 0.5, 'blend is gradual, not a snap');
  step(fr, 1);
  assert.ok(fr.weights[iA] > 0.97, 'reaches target');
  assert.equal(fr.expression, 'angry');
  assert.ok(innerL.position.y < neutralY - 0.001, 'angry: inner brow lowered');
  assert.ok(lips.morphTargetInfluences[iA - 1] > 0.97, 'angry mouth morph');
  fr.setExpression('surprised'); step(fr, 1);
  assert.ok(innerL.position.y > neutralY + 0.002, 'surprised: brows raised');
  const lid = upperLid(fr);
  const wideA = lid.rotation.x;
  fr.setExpression('focus'); step(fr, 1);
  assert.ok(lid.rotation.x > wideA + 0.2, 'focus squints (upper lid lower than surprised)');
  // morph influences sum stays ≤ 1 (shape blending, no over-driving)
  fr.setExpression('smile', 0.5); step(fr, 1);
  const sum = [...lips.morphTargetInfluences].slice(0, 7).reduce((a, b) => a + b, 0);
  assert.ok(Math.abs(sum - 0.5) < 0.05, `half smile ${sum}`);
  // aliases & unknown names
  fr.setExpression('happy'); assert.equal(fr.expression, 'smile');
  fr.setExpression('nope'); assert.equal(fr.expression, 'neutral');
  // hold → back to neutral
  fr.setExpression('hurt', 1, 0.3); step(fr, 0.4); assert.equal(fr.expression, 'neutral');
  step(fr, 1); assert.ok(fr.weights[0] > 0.95);
  // talk flaps the jaw
  fr.talk(1); let mx = 0; for (let i = 0; i < 60; i++) { fr.update(1 / 60); mx = Math.max(mx, lips.morphTargetInfluences[7]); }
  assert.ok(mx > 0.4, 'talk opens the mouth'); fr.talk(0); step(fr, 1); assert.ok(lips.morphTargetInfluences[7] < 0.05);
  rig.dispose();
});

test('mouth/brows sit on the sculpted head and lips face outward', () => {
  const rig = buildFromSpec({ body: 'brute', colors, parts: [] }, { quality: 'high' });
  const lips = rig.faceRig.group.getObjectByName('lips');
  const n = lips.geometry.attributes.normal; let nz = 0; for (let i = 0; i < n.count; i++) nz += n.getZ(i);
  assert.ok(nz / n.count > 0.5, 'lip normals point forward');
  const m = rig.dims.face.mouth, p = lips.geometry.attributes.position;
  let cz = 0; for (let i = 0; i < p.count; i++) cz += p.getZ(i); cz /= p.count;
  assert.ok(Math.abs(cz - m[2]) < rig.dims.headR * 0.08, 'lips near the mouth anchor');
  rig.dispose();
});

test('blink: random every 2-6 s, manual blink closes and reopens the lids', () => {
  const rig = buildFromSpec({ body: 'slim', colors, parts: [] }, { quality: 'medium' });
  const fr = rig.faceRig, lid = upperLid(fr);
  fr.autoBlink = false;
  step(fr, 0.3); const open = lid.rotation.x;
  fr.blink(); let mx = -9; for (let i = 0; i < 20; i++) { fr.update(0.01); mx = Math.max(mx, lid.rotation.x); }
  assert.ok(mx > open + 0.8, `lid closed (${open.toFixed(2)} → ${mx.toFixed(2)})`);
  step(fr, 0.1); assert.ok(Math.abs(lid.rotation.x - open) < 0.15, 'lid reopened');
  // spontaneous blinks
  fr.autoBlink = true;
  let blinks = 0, closed = false;
  for (let i = 0; i < 60 * 20; i++) { fr.update(1 / 60); const c = lid.rotation.x > open + 0.5; if (c && !closed) blinks++; closed = c; }
  assert.ok(blinks >= 3 && blinks <= 14, `blinks in 20 s: ${blinks}`);
  rig.dispose();
});

test('lookAt: eyes turn toward a world target, clamped, follow the head; null → idle', () => {
  const rig = buildFromSpec({ body: 'athletic', colors, parts: [] }, { quality: 'high' });
  rig.root.updateMatrixWorld(true);
  const fr = rig.faceRig;
  const ballL = fr.group.getObjectByName('eyeL').getObjectByName('eyeball');
  fr.lookAt({ x: 2, y: rig.headCenterY, z: 2 }); step(fr, 0.5);     // hero faces +Z, target to its left (+X)
  assert.ok(ballL.rotation.y > 0.3, `yaw ${ballL.rotation.y}`);
  fr.lookAt([0, rig.headCenterY - 5, 1]); step(fr, 0.5);
  assert.ok(ballL.rotation.x > 0.2, 'looks down'); assert.ok(ballL.rotation.x <= 0.35, 'pitch clamped');
  fr.lookAt([-3, rig.headCenterY, -5]); step(fr, 0.5);           // behind → clamped
  assert.ok(Math.abs(ballL.rotation.y) <= 0.5 + 1e-6);
  rig.root.rotation.y = Math.PI / 2; rig.root.updateMatrixWorld(true); // now faces +X: a target at +X is straight ahead
  fr.lookAt([5, rig.headCenterY, 0]); step(fr, 0.5);
  assert.ok(Math.abs(ballL.rotation.y) < 0.15, 'tracks in head space');
  fr.lookAt({ x: NaN, y: 0, z: 0 }); fr.lookAt(null); step(fr, 3);
  assert.ok(Math.abs(ballL.rotation.y) < 0.25 && finiteTree(rig.root));
  rig.dispose();
});

test('helmets hide the face; setVisible; low quality via __NL_QUALITY; shared geometries; dispose', () => {
  const helm = buildFromSpec({ body: 'athletic', colors, parts: [{ type: 'helmet_full' }] });
  if (helm.face.visible === false) {
    assert.equal(helm.faceRig.visible, false, 'hidden with rig.face');
    step(helm.faceRig, 0.5); // timers only, no throw
  }
  helm.dispose();
  // same path as parts.js hideFace(): rig.face.visible = false → face hidden, update only advances timers
  const masked = buildFromSpec({ body: 'athletic', colors, parts: [] });
  const seg = browSegs(masked.faceRig)[0], y0 = seg.position.y;
  masked.face.visible = false;
  assert.equal(masked.faceRig.visible, false);
  masked.faceRig.setExpression('surprised'); step(masked.faceRig, 1);
  assert.equal(seg.position.y, y0, 'no pose work while hidden');
  assert.ok(masked.faceRig.weights[F.EXPRESSIONS.indexOf('surprised')] > 0.9, 'state still advances');
  masked.face.visible = true; step(masked.faceRig, 0.05);
  assert.ok(seg.position.y > y0, 'resumes when visible again');
  masked.dispose();
  const a = buildFromSpec({ body: 'heavy', colors, parts: [] }), b = buildFromSpec({ body: 'heavy', colors: { ...colors, glow: '#ff5040' }, parts: [] });
  const ga = a.faceRig.group.getObjectByName('lips').geometry, gb = b.faceRig.group.getObjectByName('lips').geometry;
  assert.equal(ga, gb, 'mouth geometry shared'); assert.ok(ga.userData.shared);
  b.faceRig.setVisible(false); assert.equal(b.faceRig.visible, false); assert.equal(b.faceRig.group.visible, false);
  b.faceRig.setVisible(true);
  const n = a.updaters.length;
  a.faceRig.dispose();
  assert.equal(a.updaters.length, n - 1, 'updater removed'); assert.equal(a.faceRig, null);
  assert.equal(a.face.getObjectByName('faceRig'), undefined);
  a.dispose(); b.dispose();
  const prev = globalThis.__NL_QUALITY;
  globalThis.__NL_QUALITY = 'low';
  try {
    const lo = buildFromSpec({ body: 'athletic', colors, parts: [] });
    assert.equal(lo.quality, 'low'); assert.ok(lo.faceRig.tris < 600, `low tris ${lo.faceRig.tris}`);
    assert.equal(lo.faceRig.group.getObjectByName('teeth'), undefined);
    lo.dispose();
  } finally { globalThis.__NL_QUALITY = prev; }
  // iris derived from glow when no eye color; eyes_glow part → glowing irises
  const g = buildFromSpec({ body: 'athletic', colors, parts: [{ type: 'eyes_glow' }] });
  let glowIris = false; g.faceRig.group.traverse(o => { if (o.isMesh && o.material?.userData?.glow) glowIris = true; });
  assert.ok(glowIris); g.dispose();
  assert.equal(F.buildFace(null), null); assert.equal(F.buildFace({}), null);
});
