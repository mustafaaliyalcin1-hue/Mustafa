// node --test test/secondary.test.mjs
// secondary.js: every hair style × quality builds on a real humanoid rig (tri budgets, finite geometry), strands/chains/cloth
// simulate 600 frames on a moving + animated rig (bounded, no NaN), survive NaN/huge dt and teleports, low quality = static
// hair, dispose unregisters the updater.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';

const H = await import('../src/models/humanoid.js');
const A = await import('../src/models/animator.js');
const S = await import('../src/models/secondary.js');
await H.ready;

const colors = { primary: '#1f3f8f', secondary: '#d0d6e0', accent: '#ffb830', skin: '#c98d66', glow: '#5ef0ff', hair: '#5a3016' };
const quiet = (fn) => { const w = console.warn; console.warn = () => {}; try { return fn(); } finally { console.warn = w; } };
const tris = (o) => { let n = 0; o.traverse(m => { if (m.isMesh) { const g = m.geometry; n += (g.index ? g.index.count : g.attributes.position.count) / 3; } }); return n; };
function finiteMesh(o) {
  let ok = true;
  o.traverse(m => { if (!m.isMesh) return; for (const k of ['position', 'normal']) { const a = m.geometry.attributes[k]?.array; if (a) for (let i = 0; i < a.length; i++) if (!Number.isFinite(a[i])) { ok = false; break; } } });
  return ok;
}
const wp = new THREE.Vector3();
/** max distance of any sim particle from its anchor bone origin (world), and NaN flag */
function simStats(rig) {
  const M = rig._secondary; if (!M) return { max: 0, nan: false, n: 0 };
  let max = 0, nan = false, n = 0;
  for (const s of M.sims) {
    s.bone.getWorldPosition(wp);
    for (let i = 0; i < s.p.length; i += 3) {
      n++;
      if (!Number.isFinite(s.p[i]) || !Number.isFinite(s.p[i + 1]) || !Number.isFinite(s.p[i + 2])) nan = true;
      max = Math.max(max, Math.hypot(s.p[i] - wp.x, s.p[i + 1] - wp.y, s.p[i + 2] - wp.z));
    }
  }
  return { max, nan, n };
}
function runFrames(rig, frames, opts = {}) {
  const anim = A.createAnimator(rig, 'brawler');
  anim.play('run', { loop: true });
  const scene = new THREE.Scene(); scene.add(rig.root);
  let t = 0, worst = 0;
  for (let f = 0; f < frames; f++) {
    let dt = 1 / 60;
    if (opts.chaos) { if (f === 100) dt = NaN; if (f === 101) dt = 3.5; if (f === 102) dt = -1; if (f === 200) dt = 0.2; if (f > 400 && f % 7 === 0) dt = 1 / 15; }
    t += Number.isFinite(dt) && dt > 0 ? dt : 0;
    // run in a circle, jump, spin, occasional teleport
    const ang = t * 1.3;
    rig.root.position.set(Math.cos(ang) * 6, Math.max(0, Math.sin(t * 3.1)) * 1.5, Math.sin(ang) * 6);
    rig.root.rotation.y = -ang + Math.sin(t * 5) * 0.4;
    if (opts.chaos && f === 300) rig.root.position.x += 40;
    if (f % 90 === 45) anim.play(['attack_punch', 'skill_leap', 'dodge', 'skill_spin'][(f / 90 | 0) % 4], {});
    anim.update(Number.isFinite(dt) && dt > 0 ? dt : 0);
    if (!Number.isFinite(dt) || dt <= 0) S.stepSecondary(rig, dt, t); // feed the bad dt directly as well
    const st = simStats(rig);
    assert.ok(!st.nan, `NaN at frame ${f}`);
    worst = Math.max(worst, st.max);
  }
  scene.remove(rig.root);
  return worst;
}

test('HAIR_STYLES contract list', () => {
  assert.deepEqual(S.HAIR_STYLES, ['short', 'long', 'ponytail', 'spiky', 'braid', 'mane', 'tendrils', 'bun', 'mohawk', 'afro', 'bald']);
  for (const s of S.HAIR_STYLES) assert.ok(S.HAIR_NAMES[s], 'Turkish name ' + s);
});

test('every style × quality builds through humanoid (budget, finite, dynamic only on medium/high)', () => {
  const BUD = { low: 1500, medium: 4000, high: 6500 };
  const DYN = new Set(['long', 'ponytail', 'braid', 'mane', 'tendrils']);
  for (const q of ['low', 'medium', 'high']) {
    for (const style of S.HAIR_STYLES) {
      const rig = quiet(() => H.buildFromSpec({ body: 'athletic', colors, hair: style, parts: [] }, { quality: q }));
      if (style === 'bald') { assert.equal(rig.hair, null); continue; }
      assert.ok(rig.hair && rig.hair.isObject3D, `${q}/${style} hair group`);
      assert.equal(rig.hair.name, 'hair_' + style);
      assert.equal(rig.hair.parent, rig.bones.head);
      const n = tris(rig.hair);
      assert.ok(n > 40 && n <= BUD[q], `${q}/${style} tris ${n}`);
      assert.ok(finiteMesh(rig.hair), `${q}/${style} finite`);
      const dyn = !!(rig._secondary && rig._secondary.sims.length);
      assert.equal(dyn, q !== 'low' && DYN.has(style), `${q}/${style} dynamic=${dyn}`);
      if (dyn) assert.ok(rig.updaters.includes(rig._secondary.fn));
      rig.dispose();
    }
  }
  // direct call, every style incl. bald + unknown, on several bodies
  for (const body of ['slim', 'brute', 'beast', 'giant']) for (const style of [...S.HAIR_STYLES, 'yok_boyle']) {
    const rig = quiet(() => H.buildFromSpec({ body, colors, parts: [], hair: 'bald' }, { quality: 'medium' }));
    const g = S.addHair(rig, style, '#c0a060');
    assert.ok(g && g.isObject3D, body + '/' + style);
    assert.ok(finiteMesh(g));
    g.secondary.dispose();
    assert.equal(g.parent, null);
  }
  assert.equal(S.addHair({ bones: {} }, 'long', '#fff'), null, 'no head → null');
});

test('dynamic hair: 600 frames on a moving animated rig stay bounded and finite', () => {
  for (const style of ['long', 'ponytail', 'braid', 'mane', 'tendrils']) {
    const rig = quiet(() => H.buildFromSpec({ body: 'athletic', height: 1.85, colors, hair: style, parts: [] }, { quality: 'high' }));
    const worst = runFrames(rig, 600);
    // longest lock ≈ 4.4 head radii (≈0.5 ref units ×scale) → nothing may stray past ~1 m from the head pivot
    assert.ok(worst < 1.1, `${style} max dist ${worst.toFixed(3)}`);
    assert.ok(finiteMesh(rig.hair), style + ' mesh finite');
    rig.dispose();
  }
});

test('hair actually moves (inertia) and collides with the head', () => {
  const rig = quiet(() => H.buildFromSpec({ body: 'athletic', colors, hair: 'long', parts: [] }, { quality: 'high' }));
  const scene = new THREE.Scene(); scene.add(rig.root);
  const anim = A.createAnimator(rig, 'brawler');
  for (let i = 0; i < 60; i++) anim.update(1 / 60);
  const s = rig._secondary.sims[5];
  const before = Array.from(s.loc);
  for (let i = 0; i < 20; i++) { rig.root.position.z += 0.2; anim.update(1 / 60); } // sprint forward → hair trails back
  let moved = 0;
  for (let i = 3; i < s.loc.length; i++) moved = Math.max(moved, Math.abs(s.loc[i] - before[i]));
  assert.ok(moved > 0.01, 'strand lags behind movement: ' + moved);
  // no particle inside the head ellipsoid (head-local)
  const { headR: hr, headCenter: hc } = rig.dims;
  for (const sim of rig._secondary.sims) for (let i = 3; i < sim.loc.length; i += 3) {
    const x = sim.loc[i] / (hr * 1.0), y = (sim.loc[i + 1] - hc) / (hr * 1.1), z = (sim.loc[i + 2] + 0.02 * hr) / (hr * 1.08);
    assert.ok(x * x + y * y + z * z > 0.9, 'outside head');
  }
  rig.dispose();
});

test('chains (strand/ribbon/tail) + cloth: 600 chaotic frames (NaN/huge dt, teleport) bounded, no NaN', () => {
  for (const q of ['low', 'medium', 'high']) {
    const rig = quiet(() => H.buildFromSpec({ body: 'athletic', colors, hair: 'ponytail', parts: [] }, { quality: q }));
    const tail = S.addChain(rig, 'hips', { shape: 'tail', segments: 10, length: 0.9, radius: 0.05, color: '#553322', stiffness: 0.2 });
    const scarf = S.addChain(rig, 'chest', { shape: 'ribbon', segments: 8, length: 0.6, width: 0.08, offset: [0.05, 0.3, -0.12], color: '#cc2222' });
    const strand = S.addChain(rig, rig.bones.head, { shape: 'strand', length: 0.3, radius: 0.01, offset: [0.1, 0.1, 0], glow: true, color: '#66ffee' });
    const cape = S.addCloth(rig, 'chest', { width: 0.44, length: 1.0, cols: 8, rows: 12, color: '#7a1020' });
    for (const h of [tail, scarf, strand, cape]) { assert.ok(h && h.object.isMesh); assert.equal(h.static, false); }
    assert.ok(cape.cols >= 3 && cape.rows >= 4);
    if (q === 'low') assert.ok(cape.cols * cape.rows < 8 * 12, 'low quality → fewer cloth particles');
    const worst = runFrames(rig, 600, { chaos: true });
    assert.ok(worst < 1.6, `${q} max dist ${worst.toFixed(3)}`);
    for (const h of [tail, scarf, strand, cape]) assert.ok(finiteMesh(h.object), q + ' ' + h.kind);
    // standing still again → the cape settles hanging below its pin, behind the back
    const anim = A.createAnimator(rig, 'brawler');
    for (let i = 0; i < 180; i++) anim.update(1 / 60);
    const L = cape.sim.loc; let zs = 0, ys = 0, c = 0;
    for (let i = 0; i < L.length; i += 3) { ys += L[i + 1]; c++; }
    for (let r = 1; r < cape.rows; r++) zs += L[3 * (r * cape.cols + (cape.cols >> 1)) + 2];
    assert.ok(ys / c < 0, `${q} cape hangs down ${ys / c}`);
    for (let i = 2; i < L.length; i += 3) assert.ok(L[i] <= rig.dims.chestD * 0.3 + 1e-4 && (L[i - 1] > -0.19 || L[i] < 0), 'never in front of chest/legs');
    assert.ok(zs / (cape.rows - 1) < -rig.dims.chestD * 0.6, `${q} cape centre behind the back ${zs / (cape.rows - 1)}`);
    tail.dispose(); scarf.dispose(); strand.dispose(); cape.dispose();
    assert.equal(tail.object.parent, null);
    if (q === 'low') assert.equal(rig._secondary, null, 'low: hair static, all chains disposed → updater removed');
    else assert.equal(rig._secondary.sims.length, 1, 'only the ponytail remains');
    rig.dispose();
  }
});

test('slow motion / hit-stop dt keeps strands stable', () => {
  const rig = quiet(() => H.buildFromSpec({ body: 'slim', colors, hair: 'long', parts: [] }, { quality: 'medium' }));
  const scene = new THREE.Scene(); scene.add(rig.root);
  const anim = A.createAnimator(rig, 'acrobat'); anim.play('run', { loop: true });
  let t = 0;
  for (let f = 0; f < 600; f++) {
    const dt = f % 40 < 10 ? 0.0005 : f % 40 < 20 ? 1 / 240 : 1 / 60; t += dt;
    rig.root.position.x += dt * 8; anim.update(dt);
    const st = simStats(rig); assert.ok(!st.nan && st.max < 1.1, 'frame ' + f + ' ' + st.max);
  }
  rig.dispose();
});

test('works on bare rigs (no dims), static option, resetSecondary, wind', () => {
  const root = new THREE.Group(); const bones = {};
  for (const n of ['hips', 'chest', 'head']) bones[n] = new THREE.Object3D();
  root.add(bones.hips); bones.hips.position.y = 1; bones.hips.add(bones.chest); bones.chest.position.y = 0.3; bones.chest.add(bones.head); bones.head.position.y = 0.4;
  const rig = { root, bones, updaters: [] };
  const hair = S.addHair(rig, 'mane', '#aa7733');
  const ch = S.addChain(rig, 'chest', { segments: 5, length: 0.5 });
  const st = S.addChain(rig, 'hips', { shape: 'tail', static: true });
  assert.equal(st.static, true);
  assert.equal(rig.updaters.length, 1, 'one manager updater per rig');
  S.setWind({ x: 3, z: -2, strength: 2 });
  for (let i = 0; i < 300; i++) { root.position.x = Math.sin(i * 0.1) * 3; rig.updaters[0](1 / 60, i / 60); }
  S.resetSecondary(rig);
  assert.ok(simStats(rig).max < 1.2);
  S.setWind({ x: 0.55, z: 0.25, strength: 1 });
  assert.deepEqual(S.getWind(), { x: 0.55, z: 0.25, strength: 1 });
  hair.secondary.dispose(); ch.dispose(); st.dispose();
  assert.equal(rig.updaters.length, 0);
  assert.equal(S.addChain({ bones: {} }, 'chest', {}), null);
});

test('tri budget with hair + cape stays inside humanoid budgets', () => {
  const BUDGET = { low: 8000, medium: 20000, high: 45000 };
  for (const q of ['low', 'medium', 'high']) for (const style of ['afro', 'mane', 'long', 'braid']) {
    const rig = quiet(() => H.buildFromSpec({ body: 'brute', height: 2.3, colors, hair: style, parts: [{ type: 'cape' }, { type: 'sword' }, { type: 'shoulder_pads' }] }, { quality: q }));
    S.addCloth(rig, 'chest', {});
    const n = H.triCount(rig.root);
    assert.ok(n <= BUDGET[q], `${q}/${style} ${n}`);
    rig.dispose();
  }
});
