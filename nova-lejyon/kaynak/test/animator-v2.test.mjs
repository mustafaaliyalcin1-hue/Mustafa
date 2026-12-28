// node --test test/animator-v2.test.mjs
// animator v2: new clips × styles, has()/clips, held states & resume, per-hero opts (tempo/amp/stance, hashStr(heroId)),
// natural idle / run counter-rotation, directional hits, flight + banking, face expressions & lookAt, finger curl,
// head look-at, and a check against the real humanoid rig.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { createAnimator, deriveAnimOpts, hashStr, ANIM_CLIPS } from '../src/models/animator.js';

const BONES = ['hips', 'spine', 'chest', 'neck', 'head', 'shL', 'shR', 'armL', 'armR', 'elL', 'elR', 'handL', 'handR',
  'legL', 'legR', 'knL', 'knR', 'footL', 'footR', 'weaponR', 'weaponL'];
const STYLES = ['brawler', 'swords', 'gunner', 'mage', 'acrobat', 'heavy', 'flyer'];
const V2 = ['attack_heavy', 'attack_air', 'air_idle', 'fly_idle', 'fly_move', 'block', 'parry', 'guard_hit', 'teleport_out', 'teleport_in',
  'beam_hold', 'charge_loop', 'team_pose', 'taunt', 'finisher', 'assist_in', 'assist_out', 'launch_hit', 'fall', 'land_heavy'];
const HELD = new Set(['air_idle', 'fall', 'fly_idle', 'fly_move', 'block', 'beam_hold', 'charge_loop']);

function fakeRig(extra = {}) {
  const root = new THREE.Group();
  const bones = {};
  for (const n of BONES) bones[n] = new THREE.Group();
  root.add(bones.hips); bones.hips.position.y = 0.95;
  bones.hips.add(bones.spine); bones.spine.add(bones.chest); bones.chest.add(bones.neck); bones.neck.add(bones.head);
  for (const sd of ['L', 'R']) {
    bones.chest.add(bones['sh' + sd]); bones['sh' + sd].add(bones['arm' + sd]); bones['arm' + sd].add(bones['el' + sd]);
    bones['el' + sd].add(bones['hand' + sd]); bones.hips.add(bones['leg' + sd]); bones['leg' + sd].add(bones['kn' + sd]);
    bones['kn' + sd].add(bones['foot' + sd]);
  }
  bones.handR.add(bones.weaponR); bones.handL.add(bones.weaponL);
  return Object.assign({ root, bones, height: 1.8, radius: 0.5, updaters: [] }, extra);
}
function finiteRig(rig) {
  for (const n of BONES) {
    const b = rig.bones[n];
    for (const k of ['x', 'y', 'z']) if (!Number.isFinite(b.rotation[k]) || !Number.isFinite(b.position[k])) return `${n}.${k}`;
  }
  return null;
}
const step = (a, n, dt = 1 / 60, each) => { for (let i = 0; i < n; i++) { a.update(dt); each && each(i); } };

test('v2 clips × styles: finite, has(), held states loop, actions fire onHit/onEnd and return', () => {
  for (const c of V2) assert.ok(ANIM_CLIPS.includes(c), `clips lists ${c}`);
  for (const style of STYLES) {
    for (const clip of V2) {
      const rig = fakeRig(); const a = createAnimator(rig, style);
      assert.ok(a.has(clip), `has ${clip}`);
      assert.ok(Array.isArray(a.clips) && a.clips.includes(clip));
      let hits = 0, ends = 0;
      a.play(clip, { onHit: () => hits++, onEnd: () => ends++, loop: false }); // held states ignore loop:false
      assert.equal(a.current, clip);
      const d = a.duration(clip);
      assert.ok(d > 0.1 && d < 3, `${clip} duration ${d}`);
      let maxDev = 0;
      step(a, 200, 1 / 60, () => {
        const bad = finiteRig(rig);
        assert.equal(bad, null, `${style}/${clip} NaN at ${bad}`);
        assert.ok(Number.isFinite(a.rootOffset.y) && a.rootOffset.y >= 0);
        for (const n of BONES) maxDev = Math.max(maxDev, Math.abs(rig.bones[n].rotation.x) + Math.abs(rig.bones[n].rotation.z));
      });
      assert.ok(maxDev > 0.2, `${style}/${clip} visibly animates (${maxDev.toFixed(2)})`);
      if (HELD.has(clip)) {
        assert.equal(a.current, clip, `${style}/${clip} stays held`); assert.equal(ends, 0); assert.equal(a.isBusy(), false);
      } else {
        assert.equal(hits, 1, `${style}/${clip} onHit once`); assert.equal(ends, 1, `${style}/${clip} onEnd once`);
        assert.equal(a.current, 'idle', `${style}/${clip} back to idle`);
      }
    }
  }
  const a = createAnimator(fakeRig(), 'brawler');
  assert.equal(a.has('nope'), false); assert.equal(a.has('heavy'), true); assert.equal(a.has(null), false);
  a.play('heavy'); assert.equal(a.current, 'attack_heavy');
  a.play('attack_air'); assert.equal(a.current, 'attack_air');
  a.play('skill_taunt'); assert.equal(a.current, 'taunt');
  // re-playing a held clip does not restart it
  a.play('block'); step(a, 30); const p0 = a.current; a.play('block', { loop: true }); assert.equal(p0, 'block');
});

test('crossfades into / between new clips have no pops', () => {
  const rig = fakeRig(); const a = createAnimator(rig, 'swords');
  const seq = ['idle', 'block', 'parry', 'fly_idle', 'fly_move', 'attack_heavy', 'fall', 'land_heavy', 'beam_hold', 'idle'];
  for (const c of seq) {
    step(a, 25);
    const before = BONES.map(n => rig.bones[n].rotation.x);
    a.play(c); a.update(1 / 60);
    const jump = Math.max(...BONES.map((n, i) => Math.abs(rig.bones[n].rotation.x - before[i])));
    assert.ok(jump < 0.3, `→ ${c}: first frame jump ${jump.toFixed(3)}`);
  }
});

test('resume rules: parry→block, hit in flight→flight, air attack→fall only while airborne', () => {
  const rig = fakeRig(); const a = createAnimator(rig, 'brawler');
  a.play('block'); step(a, 20); a.play('parry'); step(a, 60); assert.equal(a.current, 'block', 'parry resumes guard');
  a.play('hit'); step(a, 60); assert.equal(a.current, 'idle', 'hit drops the guard');
  a.play('guard_hit'); step(a, 60); assert.equal(a.current, 'idle', 'guard break does not resume block');
  a.play('fly_move'); step(a, 20); a.play('hit'); step(a, 60); assert.equal(a.current, 'fly_move', 'hit while flying returns to flight');
  rig.root.position.y = 2.5; a.play('fall'); step(a, 10); a.play('attack_air'); step(a, 60); assert.equal(a.current, 'fall', 'still airborne → fall');
  rig.root.position.y = 0; a.play('fall'); step(a, 10); a.play('attack_air'); step(a, 60); assert.equal(a.current, 'idle', 'landed → idle');
  a.play('idle'); a.play('charge_loop'); step(a, 30); a.play('skill_charge'); step(a, 120); assert.equal(a.current, 'idle');
});

test('per-hero opts: deterministic from heroId, ranges, variety, overrides', () => {
  const o1 = deriveAnimOpts('g0042'), o2 = deriveAnimOpts('g0042');
  assert.deepEqual(o1, o2); assert.equal(hashStr('abc'), hashStr('abc'));
  const stances = new Set(), tempos = [];
  for (let i = 1; i <= 120; i++) {
    const o = deriveAnimOpts('g' + String(i).padStart(4, '0'));
    assert.ok(o.tempo >= 0.85 && o.tempo <= 1.2 && o.amp >= 0.8 && o.amp <= 1.25, JSON.stringify(o));
    assert.ok(['wide', 'narrow', 'low', 'tall'].includes(o.stance));
    stances.add(o.stance); tempos.push(o.tempo);
  }
  assert.equal(stances.size, 4);
  assert.ok(Math.max(...tempos) - Math.min(...tempos) > 0.25, 'tempo spread');
  // animator picks them up from rig.heroId
  const a = createAnimator(fakeRig({ heroId: 'g0042' }), 'brawler');
  assert.deepEqual({ ...a.opts, seed: undefined }, { ...o1, seed: undefined });
  // explicit opts win, missing keys fall back to the hero's
  const b = createAnimator(fakeRig({ heroId: 'g0042' }), 'brawler', { tempo: 1.2 });
  assert.equal(b.opts.tempo, 1.2); assert.equal(b.opts.stance, o1.stance);
  // neutral without heroId / opts (v1 behaviour)
  const n = createAnimator(fakeRig(), 'brawler'); assert.deepEqual([n.opts.tempo, n.opts.amp, n.opts.stance], [1, 1, 'normal']);
  // tempo: locomotion fully, actions only 35%
  const slow = createAnimator(fakeRig(), 'brawler', { tempo: 0.85 }), fast = createAnimator(fakeRig(), 'brawler', { tempo: 1.2 });
  const r = slow.duration('attack_punch') / fast.duration('attack_punch');
  assert.ok(r > 1.05 && r < 1.2, `action duration ratio ${r}`);
  // stance width: wide vs narrow feet apart
  const legZ = (st) => { const rig = fakeRig(); const x = createAnimator(rig, 'swords', { stance: st }); step(x, 30); return rig.bones.legL.rotation.z - rig.bones.legR.rotation.z; };
  assert.ok(legZ('wide') > legZ('narrow') + 0.08, 'wide stance spreads the feet');
  const kneeLow = (() => { const rig = fakeRig(); const x = createAnimator(rig, 'swords', { stance: 'low' }); step(x, 30); return rig.bones.knL.rotation.x; })();
  const kneeTall = (() => { const rig = fakeRig(); const x = createAnimator(rig, 'swords', { stance: 'tall' }); step(x, 30); return rig.bones.knL.rotation.x; })();
  assert.ok(kneeLow < kneeTall - 0.1, 'low stance bends the knees more');
  // amp scales attack swings
  const peak = (amp) => { const rig = fakeRig(); const x = createAnimator(rig, 'brawler', { amp }); x.play('attack_heavy'); let m = 0; step(x, 60, 1 / 60, () => { m = Math.max(m, Math.abs(rig.bones.chest.rotation.y)); }); return m; };
  assert.ok(peak(1.25) > peak(0.8) * 1.2);
});

test('natural idle: breathing, weight shift, desynced heroes; run: arm swing + torso counter-rotation', () => {
  const rig = fakeRig({ heroId: 'h_a' }); const a = createAnimator(rig, 'gunner', { stance: 'wide' });
  const chest = [], hipsZ = [];
  step(a, 600, 1 / 60, () => { chest.push(rig.bones.chest.rotation.x); hipsZ.push(rig.bones.hips.rotation.z); });
  const span = (v) => Math.max(...v) - Math.min(...v);
  assert.ok(span(chest) > 0.03, `breathing ${span(chest)}`);
  assert.ok(span(hipsZ) > 0.03, `weight shift ${span(hipsZ)}`);
  assert.ok(Math.max(...rig.bones.legL ? [Math.abs(rig.bones.legL.rotation.x)] : [0]) < 0.4, 'idle legs calm');
  const rig2 = fakeRig({ heroId: 'h_b' }); const b = createAnimator(rig2, 'gunner', { stance: 'wide' });
  step(b, 600);
  assert.ok(Math.abs(rig.bones.hips.rotation.z - rig2.bones.hips.rotation.z) > 1e-3 || Math.abs(rig.bones.head.rotation.y - rig2.bones.head.rotation.y) > 1e-3, 'heroes idle out of sync');
  // run
  const rr = fakeRig(); const r = createAnimator(rr, 'brawler');
  r.setMove(1); step(r, 60);
  let corr = 0, armLeg = 0;
  step(r, 120, 1 / 60, () => {
    r.setMove(1);
    corr += rr.bones.chest.rotation.y * rr.bones.hips.rotation.y;
    armLeg += rr.bones.armR.rotation.x * rr.bones.legR.rotation.x;
  });
  assert.ok(corr < 0, 'chest counter-rotates against the pelvis');
  assert.ok(armLeg < 0, 'right arm swings opposite to the right leg');
});

test('directional hit reactions', () => {
  const peakOf = (opts, bone, axis, rot = 0, sign = 1) => {
    const rig = fakeRig(); rig.root.rotation.y = rot; const a = createAnimator(rig, 'brawler');
    step(a, 10); a.play('hit', opts); let m = 0;
    step(a, 20, 1 / 60, () => { const v = rig.bones[bone].rotation[axis] * sign; if (v > m) m = v; });
    return m;
  };
  assert.ok(peakOf({ dir: 'front' }, 'chest', 'x', 0, -1) > 0.25, 'front: lean back');
  assert.ok(peakOf({ dir: 'back' }, 'chest', 'x', 0, 1) > 0.25, 'back: lurch forward');
  assert.ok(peakOf({ dir: 'left' }, 'chest', 'z', 0, 1) > 0.2, 'left: bend to the right');
  assert.ok(peakOf({ dir: 'right' }, 'chest', 'z', 0, -1) > 0.2, 'right: bend to the left');
  // vector push direction: attacker in front (+Z) pushes toward −Z → front hit
  assert.ok(peakOf({ dir: { x: 0, z: -1 } }, 'chest', 'x', 0, -1) > 0.25);
  // attacker position, victim turned 90°: facing +X, attacker at +X → front
  assert.ok(peakOf({ from: { x: 5, z: 0 } }, 'chest', 'x', Math.PI / 2, -1) > 0.25);
  // attacker on the victim's left (+X when facing +Z) → bend right (+Z)
  assert.ok(peakOf({ from: { x: 4, z: 0 } }, 'chest', 'z', 0, 1) > 0.2);
  // angle form (push yaw)
  assert.ok(peakOf({ dir: 0 }, 'chest', 'x', 0, 1) > 0.25, 'push toward +Z from behind → forward');
  assert.ok(peakOf({ dir: 'front', strength: 1.6 }, 'chest', 'x', 0, -1) > peakOf({ dir: 'front', strength: 0.6 }, 'chest', 'x', 0, -1) * 1.8);
});

test('flight: superhero pose, banking into turns, hover bob', () => {
  const rig = fakeRig({ heroId: 'g0007' }); const a = createAnimator(rig, 'brawler');
  a.play('fly_idle'); step(a, 60);
  assert.ok(Math.abs(rig.bones.hips.rotation.x) < 0.3, 'hover is upright');
  a.play('fly_move'); a.setMove(1); step(a, 90, 1 / 60, () => a.setMove(1));
  assert.ok(rig.bones.hips.rotation.x > 1.1, `flight pose tilts the body (${rig.bones.hips.rotation.x})`);
  assert.ok(rig.bones.head.rotation.x < -0.3, 'head looks ahead');
  // turn left (root yaw increasing) → negative hips yaw (left side down)
  let bank = 0;
  step(a, 60, 1 / 60, () => { a.setMove(1); rig.root.rotation.y += 0.04; bank = rig.bones.hips.rotation.y; });
  assert.ok(bank < -0.15, `banks into a left turn (${bank})`);
  // fly → land
  a.play('fall'); step(a, 30); assert.equal(a.current, 'fall');
  assert.equal(finiteRig(rig), null);
});

test('face: expressions per clip, blink on hit, lookAt + update', () => {
  const calls = [];
  const face = { autoUpdate: false, setExpression(n, k) { calls.push(['expr', n, k]); }, lookAt(v) { calls.push(['look', v]); }, blink() { calls.push(['blink']); }, update(dt) { calls.push(['upd', dt]); } };
  const rig = fakeRig({ faceRig: face }); const a = createAnimator(rig, 'brawler');
  const lastExpr = () => { for (let i = calls.length - 1; i >= 0; i--) if (calls[i][0] === 'expr') return calls[i][1]; return null; };
  step(a, 5); assert.ok(['neutral', 'focus'].includes(lastExpr()), 'idle → neutral/focus');
  assert.equal(a.expression, lastExpr());
  const upd = calls.filter(c => c[0] === 'upd').length; assert.equal(upd, 5, 'faceRig.update called each frame');
  a.play('attack_punch'); step(a, 3); assert.equal(lastExpr(), 'focus', 'anticipation');
  step(a, 20); assert.equal(lastExpr(), 'angry', 'strike');
  a.play('attack_heavy'); step(a, 50); assert.equal(lastExpr(), 'shout');
  a.play('hit'); step(a, 2); assert.equal(lastExpr(), 'hurt'); assert.ok(calls.some(c => c[0] === 'blink'));
  a.play('victory'); step(a, 5); assert.ok(['smile', 'smirk'].includes(lastExpr()));
  a.play('taunt'); step(a, 5); assert.equal(lastExpr(), 'smirk');
  // setExpression is only sent on change
  const n0 = calls.filter(c => c[0] === 'expr').length; step(a, 10); assert.equal(calls.filter(c => c[0] === 'expr').length, n0);
  const tgt = new THREE.Vector3(3, 1.6, 3); a.lookTarget = tgt; step(a, 2);
  assert.ok(calls.some(c => c[0] === 'look' && c[1] === tgt), 'face lookAt target');
  a.lookTarget = null; step(a, 1); assert.ok(calls.some(c => c[0] === 'look' && c[1] === null), 'lookAt cleared once');
  // autoUpdate: faceRig in updaters → animator does not double-update it
  // face.js style: the face pushes its own updater → the animator must not update it a second time
  let n2 = 0; const f2 = { update() { n2++; }, setExpression() {} }; const r2 = fakeRig({ faceRig: f2 }); r2.updaters.push((dt) => f2.update(dt));
  const b = createAnimator(r2, 'mage'); step(b, 4); assert.equal(n2, 4, 'updated once per frame, not twice');
  // no updaters list → the animator drives it
  let n3 = 0; const r4 = fakeRig({ faceRig: { update() { n3++; } } }); delete r4.updaters; const d4 = createAnimator(r4, 'mage'); step(d4, 3); assert.equal(n3, 3);
  // throwing face never breaks the animator
  const bad = { setExpression() { throw new Error('x'); }, lookAt() { throw new Error('y'); }, update() { throw new Error('z'); } };
  const r3 = fakeRig({ faceRig: bad }); const c3 = createAnimator(r3, 'heavy'); c3.lookTarget = tgt;
  const w = console.warn; console.warn = () => {}; try { step(c3, 10); c3.play('hit'); step(c3, 10); } finally { console.warn = w; }
  assert.equal(finiteRig(r3), null);
});

test('finger pivots curl into fists on attacks, open on casts, restore on dispose', () => {
  const rig = fakeRig();
  const fing = {};
  for (const sd of ['L', 'R']) for (const k of ['finger1', 'finger2', 'thumb']) {
    const o = new THREE.Group(); o.rotation.z = 0.05; rig.bones.handL.add(o); rig.bones[k + sd] = o; fing[k + sd] = o;
  }
  const extra = new THREE.Group(); extra.userData.curlAxis = 'x'; extra.userData.curlSign = 1; rig.fingers = { R: [extra] };
  let fistCalls = 0; rig.setFist = () => { fistCalls++; };
  const a = createAnimator(rig, 'mage');
  assert.equal(a.fingerCount, 7);
  a.play('attack_punch'); step(a, 15);
  assert.ok(fing.finger1R.rotation.z > 0.05 + 0.8, `right fist curls (+Z) ${fing.finger1R.rotation.z}`);
  assert.ok(fing.finger1L.rotation.z < 0.05 - 0.8, 'left fist curls (−Z)');
  assert.ok(Math.abs(fing.thumbR.rotation.z - 0.05) < Math.abs(fing.finger1R.rotation.z - 0.05), 'thumb curls less');
  assert.ok(extra.rotation.x > 0.8, 'userData axis/sign honoured');
  a.play('beam_hold'); step(a, 30);
  assert.ok(fing.finger1R.rotation.z < 0.05, 'hand opens for a beam');
  assert.ok(fistCalls > 0, 'rig.setFist hook called');
  a.dispose();
  assert.ok(Math.abs(fing.finger1R.rotation.z - 0.05) < 1e-9 && Math.abs(extra.rotation.x) < 1e-9);
});

test('head turns toward lookTarget (clamped), not while hurt', () => {
  const rig = fakeRig(); const a = createAnimator(rig, 'gunner');
  step(a, 10); const y0 = rig.bones.head.rotation.y;
  a.lookTarget = new THREE.Vector3(5, 1.7, 0.5); // hero faces +Z → target at its left (+X)
  step(a, 60);
  assert.ok(rig.bones.head.rotation.y - y0 > 0.3, `head yaws left (${rig.bones.head.rotation.y})`);
  assert.ok(rig.bones.head.rotation.y < 1.2);
  a.lookTarget.set(-5, 1.7, 0.5); step(a, 60);
  assert.ok(rig.bones.head.rotation.y < -0.2, 'and right');
  a.play('stun'); step(a, 60); const stunY = Math.abs(rig.bones.head.rotation.y);
  assert.ok(stunY < 0.45, 'look weight fades during stun');
  a.lookTarget = null; a.play('idle'); step(a, 90); assert.equal(finiteRig(rig), null);
});

test('real humanoid rig (low quality): every clip finite, feet grounded in idle, poses read correctly', async () => {
  const H = await import('../src/models/humanoid.js');
  await H.ready;
  const w = console.warn; console.warn = () => {};
  let rig;
  try { rig = H.buildFromSpec({ body: 'athletic', height: 1.85 }, { quality: 'low' }); } finally { console.warn = w; }
  rig.heroId = 'g0101';
  if (rig.faceRig) { // real face.js: expressions follow the clips
    const fa = createAnimator(rig, 'brawler'); fa.play('attack_heavy'); step(fa, 50);
    assert.equal(rig.faceRig.expression, 'shout'); fa.play('hit'); step(fa, 2); assert.equal(rig.faceRig.expression, 'hurt');
    fa.dispose();
  }
  const wp = (o) => { rig.root.updateMatrixWorld(true); return o.getWorldPosition(new THREE.Vector3()); };
  const restHand = wp(rig.bones.handR), restHead = wp(rig.bones.head);
  for (const stance of ['normal', 'wide', 'narrow', 'low', 'tall']) {
    const a = createAnimator(rig, 'brawler', { stance });
    let minY = 9, maxY = -9;
    step(a, 240, 1 / 60, () => { if (Math.random() < 0.1) { const y = Math.min(wp(rig.bones.footL).y, wp(rig.bones.footR).y); minY = Math.min(minY, y); maxY = Math.max(maxY, y); } });
    const footRest = 0; // feet pivots sit ~ankle height above the ground; compare relative movement only
    assert.ok(maxY - minY < 0.12, `${stance}: feet stay planted in idle (${(maxY - minY).toFixed(3)})`);
    void footRest; a.dispose();
  }
  const a = createAnimator(rig, 'brawler');
  for (const c of ANIM_CLIPS) {
    a.play(c); step(a, 40, 1 / 30);
    for (const n of BONES) { const b = rig.bones[n]; if (b) for (const k of ['x', 'y', 'z']) assert.ok(Number.isFinite(b.rotation[k]), `${c} ${n}.${k}`); }
  }
  a.play('idle'); step(a, 60);
  // punch: right hand ends up well in front of the body at the hit frame
  let maxZ = -9; a.play('attack_punch'); step(a, 30, 1 / 60, () => { maxZ = Math.max(maxZ, wp(rig.bones.handR).z); });
  assert.ok(maxZ > restHand.z + 0.3, `punch reaches forward (${maxZ.toFixed(2)} vs ${restHand.z.toFixed(2)})`);
  // block: both hands raised above the elbows' rest height and in front
  a.play('block'); step(a, 40);
  const hl = wp(rig.bones.handL), hr = wp(rig.bones.handR);
  assert.ok(hl.y > restHand.y + 0.4 && hr.y > restHand.y + 0.4 && hl.z > 0.1 && hr.z > 0.1, 'guard up in front');
  // superhero flight: head far ahead of the hips and lowered
  a.play('fly_move'); step(a, 90, 1 / 60, () => a.setMove(1));
  const head = wp(rig.bones.head), hips = wp(rig.bones.hips);
  assert.ok(head.z - hips.z > 0.35 && head.y < restHead.y - 0.3, `flight pose (head z ${head.z.toFixed(2)}, y ${head.y.toFixed(2)})`);
  // banking into a left turn dips the left shoulder (hero's left = local +X)
  step(a, 60, 1 / 60, () => { a.setMove(1); rig.root.rotation.y += 0.04; });
  const sl = wp(rig.bones.shL), sr = wp(rig.bones.shR);
  assert.ok(sl.y < sr.y - 0.05, `left shoulder lower in a left bank (${sl.y.toFixed(2)} vs ${sr.y.toFixed(2)})`);
  rig.root.rotation.y = 0;
  a.dispose();
});
