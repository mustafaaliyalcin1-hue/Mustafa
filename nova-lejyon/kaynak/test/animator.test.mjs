// node --test test/animator.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { createAnimator } from '../src/models/animator.js';

const BONES = ['hips', 'spine', 'chest', 'neck', 'head', 'shL', 'shR', 'armL', 'armR', 'elL', 'elR', 'handL', 'handR',
  'legL', 'legR', 'knL', 'knR', 'footL', 'footR', 'weaponR', 'weaponL'];
const STYLES = ['brawler', 'swords', 'gunner', 'mage', 'acrobat', 'heavy', 'flyer'];
const CLIPS = ['idle', 'run', 'fly', 'attack_punch', 'attack_kick', 'attack_slash', 'attack_thrust', 'attack_smash', 'attack_shoot',
  'attack_cast', 'attack_spin', 'skill_cast', 'skill_leap', 'skill_dash', 'skill_spin', 'skill_slam', 'skill_charge', 'skill_shoot',
  'skill_beam', 'skill_summon', 'skill_roar', 'hit', 'stun', 'dead', 'victory', 'intro', 'switch_in', 'dodge'];
const LOOPING = new Set(['idle', 'run', 'fly', 'stun']);

function fakeRig() {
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
  bones.armL.rotation.set(0.1, 0.2, 0.05); // non-zero rest to check rest + offset
  let updCalls = 0;
  const rig = { root, bones, height: 1.8, radius: 0.5, updaters: [(dt, t) => { updCalls++; assert.ok(Number.isFinite(dt) && Number.isFinite(t)); }] };
  return { rig, calls: () => updCalls };
}
function finiteRig(rig) {
  for (const n of BONES) {
    const b = rig.bones[n];
    for (const k of ['x', 'y', 'z']) if (!Number.isFinite(b.rotation[k]) || !Number.isFinite(b.position[k])) return `${n}.${k}`;
  }
  return null;
}

test('every clip × every style: finite, callbacks fire', () => {
  for (const style of STYLES) {
    for (const clip of CLIPS) {
      const { rig, calls } = fakeRig();
      const a = createAnimator(rig, style);
      let hits = 0, ends = 0;
      a.play(clip, { onHit: () => hits++, onEnd: () => ends++ });
      assert.equal(a.current, clip);
      assert.ok(a.duration(clip) > 0, `${clip} duration`);
      for (let i = 0; i < 200; i++) {
        a.update(1 / 60);
        const bad = finiteRig(rig);
        assert.equal(bad, null, `${style}/${clip} NaN at ${bad} frame ${i}`);
        assert.ok(Number.isFinite(a.rootOffset.y) && a.rootOffset.y >= 0);
      }
      assert.equal(calls(), 200, 'updaters called');
      if (!LOOPING.has(clip)) {
        assert.equal(hits, 1, `${style}/${clip} onHit once`);
        if (a.duration(clip) < 200 / 60) assert.equal(ends, 1, `${style}/${clip} onEnd once`);
        if (clip === 'dead' || clip === 'victory') assert.equal(a.current, clip, 'hold clips stay');
        else if (a.duration(clip) < 200 / 60) assert.equal(a.current, 'idle', `${style}/${clip} returns to idle`);
      } else {
        assert.equal(ends, 0);
      }
    }
  }
});

test('clips actually move the pivots', () => {
  for (const clip of CLIPS) {
    const { rig } = fakeRig();
    const a = createAnimator(rig, 'brawler');
    a.play(clip);
    let maxDev = 0;
    for (let i = 0; i < 90; i++) {
      a.update(1 / 60);
      for (const n of BONES) maxDev = Math.max(maxDev, Math.abs(rig.bones[n].rotation.x) + Math.abs(rig.bones[n].rotation.z));
    }
    assert.ok(maxDev > 0.2, `${clip} visibly animates (${maxDev})`);
  }
});

test('crossfade is smooth (no pops on switch)', () => {
  const { rig } = fakeRig();
  const a = createAnimator(rig, 'swords');
  a.play('idle');
  for (let i = 0; i < 30; i++) a.update(1 / 60);
  const before = rig.bones.armR.rotation.x;
  a.play('skill_leap');
  a.update(1 / 60);
  const after1 = rig.bones.armR.rotation.x;
  assert.ok(Math.abs(after1 - before) < 0.25, `first fade frame close to previous pose (${before} → ${after1})`);
  // interrupt mid-clip
  for (let i = 0; i < 20; i++) a.update(1 / 60);
  const mid = rig.bones.chest.rotation.x;
  a.play('hit');
  a.update(1 / 60);
  assert.ok(Math.abs(rig.bones.chest.rotation.x - mid) < 0.25, 'interrupt fades');
});

test('setMove blends idle↔run, flyer flies', () => {
  const { rig } = fakeRig();
  const a = createAnimator(rig, 'heavy');
  a.play('idle');
  let maxLeg = 0;
  for (let i = 0; i < 60; i++) { a.setMove(0); a.update(1 / 60); maxLeg = Math.max(maxLeg, Math.abs(rig.bones.legL.rotation.x)); }
  assert.ok(maxLeg < 0.3, 'idle legs calm');
  maxLeg = 0;
  for (let i = 0; i < 120; i++) { a.setMove(1); a.update(1 / 60); maxLeg = Math.max(maxLeg, Math.abs(rig.bones.legL.rotation.x)); }
  assert.ok(maxLeg > 0.4, 'run swings legs');
  assert.ok(a.move > 0.95);
  // explicit play('run') without setMove also runs
  const r2 = fakeRig(); const b = createAnimator(r2.rig, 'brawler'); b.play('run');
  let ml = 0; for (let i = 0; i < 120; i++) { b.update(1 / 60); ml = Math.max(ml, Math.abs(r2.rig.bones.legR.rotation.x)); }
  assert.ok(ml > 0.4);
  const f = fakeRig(); const fa = createAnimator(f.rig, 'flyer');
  for (let i = 0; i < 120; i++) { fa.setMove(1); fa.update(1 / 60); }
  assert.ok(f.rig.bones.hips.rotation.x > 0.6, 'flyer tilts into flight');
  assert.ok(f.rig.bones.hips.position.y > 0.95 + 0.2, 'flyer hovers');
});

test('no drift: rest + offsets, returns to rest on dispose', () => {
  const { rig } = fakeRig();
  const a = createAnimator(rig, 'acrobat');
  for (let k = 0; k < 5; k++) { a.play(CLIPS[(k * 7) % CLIPS.length]); for (let i = 0; i < 100; i++) a.update(1 / 60); }
  a.dispose();
  assert.ok(Math.abs(rig.bones.armL.rotation.x - 0.1) < 1e-9 && Math.abs(rig.bones.armL.rotation.y - 0.2) < 1e-9);
  assert.ok(Math.abs(rig.bones.hips.position.y - 0.95) < 1e-9);
});

test('robustness: unknown clip, bad dt, missing bones, speed/hitAt options, leap lift', () => {
  const { rig } = fakeRig();
  const a = createAnimator(rig, 'unknown_style');
  a.play('no_such_clip'); assert.equal(a.current, 'attack_punch');
  a.play('skill_weird'); assert.equal(a.current, 'skill_cast');
  a.update(NaN); a.update(-1); a.update(Infinity); a.update(undefined);
  assert.equal(finiteRig(rig), null);
  a.setMove(NaN); a.update(1 / 60); assert.equal(finiteRig(rig), null);
  // hitAt + speed
  let hitT = -1, t = 0; a.play('attack_smash', { speed: 2, hitAt: 0.25, onHit: () => { hitT = t; } });
  for (let i = 0; i < 60; i++) { a.update(1 / 60); t += 1 / 60; }
  const expect = a.duration('attack_smash') * 0.25 / 2;
  assert.ok(Math.abs(hitT - expect) < 0.04, `hitAt honoured (${hitT} vs ${expect})`);
  // onEnd chaining another play works
  let chained = false;
  a.play('attack_punch', { onEnd: () => { a.play('attack_kick', { onEnd: () => { chained = true; } }); } });
  for (let i = 0; i < 120; i++) a.update(1 / 60);
  assert.ok(chained);
  // leap raises rootOffset
  let maxLift = 0; a.play('skill_leap');
  for (let i = 0; i < 70; i++) { a.update(1 / 60); maxLift = Math.max(maxLift, a.rootOffset.y); }
  assert.ok(maxLift > 1.0, 'leap lifts');
  // partial rig
  const partial = { root: new THREE.Group(), bones: { hips: new THREE.Group(), armR: new THREE.Group() } };
  const p = createAnimator(partial, 'gunner');
  for (const c of CLIPS) { p.play(c); for (let i = 0; i < 20; i++) p.update(1 / 30); }
  assert.ok(Number.isFinite(partial.bones.armR.rotation.x));
  // no rig at all
  const n = createAnimator(null, 'mage'); n.play('skill_beam'); n.update(0.016); n.dispose();
});
