// Procedural animator for hero / enemy rigs (see CONTRACT.md "Models").
// Every frame:  bone.rotation = restRotation + pose offsets   (no accumulation → no drift).
// Pose pipeline: clip pose (or idle↔run/fly locomotion blend) → end-of-clip blend back to locomotion
//                → style float → crossfade from the last shown pose (~0.12s) → apply to pivots.
//
// Conventions (contract): positive X on limbs swings FORWARD (toward +Z), elbows +X bend forward,
// knees −X bend backward, spine/chest/head +X lean forward. +Y on torso twists toward the hero's left
// (brings the right shoulder forward). Arm abduction: armR −Z, armL +Z (hero faces +Z, right side is −X).
//
// Vertical motion never touches rig.root: crouches/bobs go to hips.position.y. Big jumps (leap, intro drop,
// switch-in drop, acrobat flips) are written to `lift`, which by default is ALSO added to the hips, and is
// reported as `animator.rootOffset.y` (useful for shadows / fx height). If the battle wants to lift the root
// itself, set `animator.rootMotion = true`: lift is then removed from the hips and only exposed in rootOffset.

const BONES = ['hips', 'spine', 'chest', 'neck', 'head', 'shL', 'shR', 'armL', 'armR', 'elL', 'elR', 'handL', 'handR',
  'legL', 'legR', 'knL', 'knR', 'footL', 'footR', 'weaponR', 'weaponL'];
const IDX = {}; BONES.forEach((n, i) => { IDX[n] = i; });
const NB = BONES.length;
const PAIRS = [['shL', 'shR'], ['armL', 'armR'], ['elL', 'elR'], ['handL', 'handR'], ['legL', 'legR'], ['knL', 'knR'], ['footL', 'footR']]
  .map(([a, b]) => [IDX[a], IDX[b]]);
const HIPS = IDX.hips;
const PI = Math.PI, TAU = Math.PI * 2;
const FADE = 0.12;

// ---------- small math helpers ----------
const fin = (v) => (Number.isFinite(v) ? v : 0);
const clamp01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);
const smooth = (u) => { u = clamp01(u); return u * u * (3 - 2 * u); };
const wrap = (a) => { a = fin(a) % TAU; if (a > PI) a -= TAU; else if (a < -PI) a += TAU; return a; };
const arc = (p, a, b) => { if (p <= a || p >= b) return 0; const u = (p - a) / (b - a); return 4 * u * (1 - u); }; // 0→1→0 parabola
const shakeN = (t, f, seed) => Math.sin(t * f + seed) * 0.6 + Math.sin(t * f * 1.73 + seed * 2.1) * 0.4;

// Keyframes: K(p, t0, v0, t1, v1, ...) — times ascending, smoothstep-eased between keys. No allocation.
function K(p) {
  const n = arguments.length;
  if (n < 3) return 0;
  if (p <= arguments[1]) return arguments[2];
  for (let i = 1; i + 3 < n; i += 2) {
    const t1 = arguments[i + 2];
    if (p < t1) {
      const t0 = arguments[i], v0 = arguments[i + 1], v1 = arguments[i + 3];
      const u = smooth((p - t0) / ((t1 - t0) || 1));
      return v0 + (v1 - v0) * u;
    }
  }
  return arguments[n - 1];
}

// ---------- pose buffer ----------
class Pose {
  constructor() { this.v = new Float64Array(NB * 3); this.hy = 0; this.lift = 0; }
  zero() { this.v.fill(0); this.hy = 0; this.lift = 0; return this; }
  r(name, x, y, z) { const i = IDX[name] * 3, v = this.v; v[i] += x; v[i + 1] += y || 0; v[i + 2] += z || 0; }
  set(name, x, y, z) { const i = IDX[name] * 3, v = this.v; v[i] = x; v[i + 1] = y || 0; v[i + 2] = z || 0; }
  copy(o) { this.v.set(o.v); this.hy = o.hy; this.lift = o.lift; return this; }
  // this = a + (b − a)·w ; hips x/y use shortest angle path (rolls / spins are wrapped to ±π)
  lerp(a, b, w) {
    const av = a.v, bv = b.v, v = this.v;
    for (let i = 0; i < av.length; i++) {
      let d = bv[i] - av[i];
      if (i === HIPS * 3 || i === HIPS * 3 + 1) { if (d > PI) d -= TAU; else if (d < -PI) d += TAU; }
      v[i] = av[i] + d * w;
    }
    this.hy = a.hy + (b.hy - a.hy) * w; this.lift = a.lift + (b.lift - a.lift) * w;
    return this;
  }
  mirror() { // swap left/right and negate y/z (mirror across the body's YZ plane)
    const v = this.v;
    for (const [l, r] of PAIRS) for (let k = 0; k < 3; k++) { const t = v[l * 3 + k]; v[l * 3 + k] = v[r * 3 + k]; v[r * 3 + k] = t; }
    for (let i = 0; i < NB; i++) { v[i * 3 + 1] = -v[i * 3 + 1]; v[i * 3 + 2] = -v[i * 3 + 2]; }
  }
}

// ---------- styles ----------
const STYLES = {
  brawler: { ts: 1.0, amp: 1.0, float: 0, runPeriod: 0.62, lean: 0.22 },
  swords: { ts: 1.0, amp: 1.05, float: 0, runPeriod: 0.64, lean: 0.2 },
  gunner: { ts: 1.05, amp: 0.9, float: 0, runPeriod: 0.62, lean: 0.14 },
  mage: { ts: 0.95, amp: 0.85, float: 0.18, runPeriod: 0.8, lean: 0.25 },
  acrobat: { ts: 1.15, amp: 1.1, float: 0, runPeriod: 0.54, lean: 0.32 },
  heavy: { ts: 0.82, amp: 1.25, float: 0, runPeriod: 0.78, lean: 0.16 },
  flyer: { ts: 1.0, amp: 1.0, float: 0.4, runPeriod: 0.62, lean: 0.2 },
};

// shared helpers used by clips
function stance(P, st, k = 1) { // feet apart, soft knees
  const w = (st.name === 'heavy' ? 0.17 : 0.09) * k;
  P.r('legL', 0.08 * k, 0, w); P.r('legR', -0.06 * k, 0, -w);
  P.r('knL', -0.16 * k); P.r('knR', -0.12 * k);
}
function guardL(P, k = 1) { P.r('armL', 0.55 * k, 0, 0.12 * k); P.r('elL', 1.9 * k); }
function crouch(P, d, s) { // lower hips by d (meters, before scale) with matching knee bend
  P.hy -= d * s; const kb = Math.min(2.2, d * 4.2);
  P.r('legL', kb * 0.5); P.r('legR', kb * 0.5); P.r('knL', -kb); P.r('knR', -kb); P.r('footL', kb * 0.45); P.r('footR', kb * 0.45);
}

// ---------- locomotion ----------
function idleClip(P, p, T, st, c) {
  const f = 2.4 * st.ts, b = Math.sin(T * f), s = c.s;
  P.r('spine', 0.02 * b); P.r('chest', 0.035 * b); P.r('neck', -0.01 * b);
  P.r('head', -0.025 * b, 0.1 * Math.sin(T * 0.6), 0);
  P.r('armL', 0.03 * b, 0, 0.1 + 0.03 * b); P.r('armR', 0.03 * b, 0, -(0.1 + 0.03 * b));
  P.r('elL', 0.15); P.r('elR', 0.15);
  switch (st.name) {
    case 'brawler': {
      P.r('armL', 0.6, 0, 0.05); P.r('elL', 1.85); P.r('armR', 0.35, 0, 0.0); P.r('elR', 2.0);
      P.r('chest', 0.06, -0.25); P.r('head', 0, 0.22);
      stance(P, st, 1.2); P.hy += -0.03 * s + 0.014 * s * Math.sin(T * 5.2);
      break;
    }
    case 'swords': {
      P.r('armR', 0.45, 0, -0.1); P.r('elR', 0.55); P.r('armL', 0.2, 0, 0.2); P.r('elL', 0.45);
      P.r('weaponR', 0.5); P.r('chest', 0.04, -0.15); stance(P, st, 1.1); P.hy -= 0.025 * s;
      break;
    }
    case 'gunner': {
      P.r('armR', 0.35, 0, -0.05); P.r('elR', 0.7); P.r('armL', 0.1, 0, 0.12); P.r('elL', 0.4);
      P.r('head', 0, 0.05 * Math.sin(T * 0.9)); stance(P, st, 0.9);
      break;
    }
    case 'mage': {
      P.r('armL', 0.25 + 0.05 * Math.sin(T * 1.3), 0, 0.4); P.r('armR', 0.25 + 0.05 * Math.sin(T * 1.3 + 1), 0, -0.4);
      P.r('elL', 0.55); P.r('elR', 0.55); P.r('handL', -0.3); P.r('handR', -0.3);
      P.r('legL', 0.12); P.r('knL', -0.25); P.r('legR', -0.02); P.r('knR', -0.12); P.r('footL', 0.25); P.r('footR', 0.2);
      break;
    }
    case 'acrobat': {
      crouch(P, 0.06, s); P.r('armL', 0.45, 0, 0.15); P.r('elL', 1.3); P.r('armR', 0.4, 0, -0.15); P.r('elR', 1.3);
      P.r('chest', 0.12, 0.12 * Math.sin(T * 1.1)); stance(P, st, 1);
      P.hy += 0.02 * s * Math.abs(Math.sin(T * 4.4));
      break;
    }
    case 'heavy': {
      P.r('chest', 0.1 + 0.03 * b); P.r('spine', 0.05); P.r('head', -0.08);
      P.r('armL', 0.12, 0, 0.22); P.r('armR', 0.12, 0, -0.22); P.r('elL', 0.45); P.r('elR', 0.45);
      stance(P, st, 1.3); P.hy -= 0.04 * s;
      break;
    }
    case 'flyer': {
      P.r('legL', 0.1); P.r('knL', -0.3); P.r('legR', -0.05); P.r('knR', -0.15); P.r('footL', 0.35); P.r('footR', 0.3);
      P.r('armL', 0.1, 0, 0.22); P.r('armR', 0.1, 0, -0.22); P.r('elL', 0.35); P.r('elR', 0.35);
      P.r('chest', 0, 0, 0.03 * Math.sin(T * 0.8));
      break;
    }
  }
}

function runClip(P, p, T, st, c) {
  const ph = (T / (st.runPeriod / st.ts)) * TAU, sn = Math.sin(ph), cs = Math.cos(ph), s = c.s;
  let legA = 0.85, armA = 0.7, el = 1.3;
  if (st.name === 'heavy') { legA = 0.7; armA = 0.5; el = 0.9; }
  if (st.name === 'mage') { legA = 0.3; armA = 0.15; el = 0.5; }
  if (st.name === 'acrobat') { legA = 0.95; armA = 0.8; }
  P.r('legL', sn * legA); P.r('legR', -sn * legA);
  P.r('knL', -0.2 - 1.05 * Math.max(0, cs) * legA); P.r('knR', -0.2 - 1.05 * Math.max(0, -cs) * legA);
  P.r('footL', 0.25 * Math.max(0, cs)); P.r('footR', 0.25 * Math.max(0, -cs));
  P.r('hips', 0, -0.1 * sn, 0); P.r('chest', st.lean, 0.18 * sn, 0); P.r('spine', 0.08);
  P.r('head', -st.lean * 0.6, -0.1 * sn, 0);
  P.r('armL', -sn * armA, 0, 0.12); P.r('armR', sn * armA, 0, -0.12); P.r('elL', el); P.r('elR', el);
  P.hy += (-0.03 + 0.06 * Math.abs(cs)) * s * (st.name === 'mage' ? 0.3 : 1);
  switch (st.name) {
    case 'brawler': P.r('elL', 0.4); P.r('elR', 0.4); break;
    case 'swords': P.r('armR', -sn * armA * 0.5 - 0.3, 0, -0.2); P.r('elR', -0.6); P.r('weaponR', 0.4); break; // blade trailing
    case 'gunner': P.r('armR', 0.9 - sn * armA, 0, 0.05); P.r('elR', -0.6); P.r('head', 0, 0.1 * sn); break; // gun half-raised
    case 'mage': P.r('armL', -0.5, 0, 0.35); P.r('armR', -0.5, 0, -0.35); P.r('elL', -0.2); P.r('elR', -0.2); break; // arms trailing, glide
    case 'heavy': P.r('armL', 0, 0, 0.15); P.r('armR', 0, 0, -0.15); P.r('chest', 0, 0, 0.06 * sn); break;
  }
}

function flyClip(P, p, T, st, c) {
  const b = Math.sin(T * 3), s = c.s;
  P.r('hips', 0.95, 0, 0.06 * Math.sin(T * 1.2)); P.r('chest', 0.12); P.r('neck', -0.4); P.r('head', -0.55);
  P.r('armR', 2.7 + 0.05 * b, 0, -0.08); P.r('elR', 0.1); // fist forward
  P.r('armL', -0.35, 0, 0.18); P.r('elL', 0.25);
  P.r('legL', -0.12 + 0.08 * Math.sin(T * 4)); P.r('legR', -0.05 - 0.08 * Math.sin(T * 4));
  P.r('knL', -0.35 - 0.1 * Math.sin(T * 4)); P.r('knR', -0.1); P.r('footL', -0.4); P.r('footR', -0.4);
  P.hy += 0.25 * s + 0.05 * s * b;
}

// ---------- attacks (anticipation → strike → follow-through) ----------
function punch(P, p, T, st, c) {
  const A = st.amp, W = 0.28, S = 0.4, H = 0.62;
  stance(P, st, 1.1); guardL(P, 1);
  P.r('armR', K(p, 0, 0.35, W, -0.5 * A, S, 1.55, H, 1.5, 1, 0.8), 0, K(p, 0, 0, W, -0.2, S, 0.12, 1, 0));
  P.r('elR', K(p, 0, 2.0, W, 2.1, S, 0.08, H, 0.15, 1, 1.2));
  P.r('chest', K(p, 0, 0, W, -0.05, S, 0.18 * A, 1, 0.05), K(p, 0, 0, W, -0.45 * A, S, 0.55 * A, H, 0.5 * A, 1, 0.1), 0);
  P.r('hips', 0, K(p, 0, 0, W, -0.15, S, 0.2, 1, 0), 0);
  P.r('legR', K(p, 0, 0, W, -0.1, S, -0.35, 1, -0.1)); P.r('legL', K(p, 0, 0, S, 0.3, 1, 0.1)); P.r('knL', K(p, 0, 0, S, -0.35, 1, -0.1));
  P.hy += K(p, 0, 0, W, -0.03, S, -0.06, 1, -0.02) * c.s;
  P.r('head', 0, K(p, 0, 0, W, 0.3, S, -0.35, 1, 0), 0);
}
function kick(P, p, T, st, c) {
  const A = st.amp, W = 0.3, S = 0.45, H = 0.65;
  P.r('legR', K(p, 0, 0, W, -0.5, S, 1.65 * A, H, 1.5, 1, 0.2), 0, K(p, 0, 0, S, -0.1, 1, 0));
  P.r('knR', K(p, 0, -0.2, W, -1.8, S, -0.05, H, -0.2, 1, -0.4));
  P.r('footR', K(p, 0, 0, S, -0.5, 1, 0));
  P.r('legL', K(p, 0, 0.05, W, 0.15, S, -0.1)); P.r('knL', K(p, 0, -0.15, W, -0.35, S, -0.12, 1, -0.2));
  P.r('chest', K(p, 0, 0, W, 0.15, S, -0.3, H, -0.25, 1, 0), K(p, 0, 0, W, 0.25, S, -0.2, 1, 0), 0);
  P.r('armL', K(p, 0, 0.4, S, -0.4, 1, 0.3), 0, K(p, 0, 0.2, S, 0.9, 1, 0.3)); P.r('elL', K(p, 0, 1.5, S, 0.4, 1, 1.2));
  P.r('armR', K(p, 0, 0.4, S, 0.6, 1, 0.3), 0, K(p, 0, -0.2, S, -0.8, 1, -0.2)); P.r('elR', K(p, 0, 1.5, S, 0.6, 1, 1.2));
  P.hy += K(p, 0, 0, W, -0.05, S, 0.04, 1, 0) * c.s;
}
function slash(P, p, T, st, c) {
  const A = st.amp, W = 0.32, S = 0.44, H = 0.66, back = c.alt < 0; // alternate fore/backhand
  stance(P, st, 1.1);
  if (!back) {
    P.r('armR', K(p, 0, 0.6, W, 2.5 * Math.min(A, 1.1), S, 0.7, H, 0.45, 1, 0.5), 0, K(p, 0, 0, W, -0.7, S, 0.45, H, 0.6, 1, 0.1));
    P.r('chest', K(p, 0, 0, W, -0.12, S, 0.2, 1, 0.05), K(p, 0, 0, W, -0.55 * A, S, 0.6 * A, H, 0.55, 1, 0), 0);
    P.r('weaponR', K(p, 0, 0, W, -0.4, S, 0.6, 1, 0.3));
  } else {
    P.r('armR', K(p, 0, 0.6, W, 1.3, S, 1.2, H, 1.0, 1, 0.5), K(p, 0, 0, W, 0.4, S, -0.4, 1, 0), K(p, 0, 0, W, 0.7, S, -1.3 * A, H, -1.4, 1, -0.2));
    P.r('chest', K(p, 0, 0, S, 0.1, 1, 0), K(p, 0, 0, W, 0.5 * A, S, -0.6 * A, H, -0.6, 1, 0), 0);
    P.r('weaponR', K(p, 0, 0, W, 0.4, S, -0.3, 1, 0.3));
  }
  P.r('elR', K(p, 0, 0.5, W, 1.2, S, 0.15, 1, 0.5));
  P.r('armL', K(p, 0, 0.2, S, -0.2, 1, 0.2), 0, K(p, 0, 0.2, S, 0.6, 1, 0.2)); P.r('elL', 0.5);
  P.r('legR', K(p, 0, 0, S, 0.35, 1, 0.05)); P.r('knR', K(p, 0, 0, S, -0.4, 1, 0));
  P.hy += K(p, 0, 0, W, 0.01, S, -0.07, 1, -0.02) * c.s;
}
function thrust(P, p, T, st, c) {
  const A = st.amp, W = 0.3, S = 0.42, H = 0.66;
  P.r('armR', K(p, 0, 0.4, W, -0.35, S, 1.55, H, 1.5, 1, 0.7), 0, K(p, 0, 0, W, -0.2, S, 0.05, 1, 0));
  P.r('elR', K(p, 0, 1, W, 1.9, S, 0.0, H, 0.05, 1, 0.8));
  P.r('weaponR', K(p, 0, 0, W, 0.2, S, -0.2, 1, 0));
  P.r('armL', K(p, 0, 0.3, S, -0.6, 1, 0.2), 0, K(p, 0, 0.2, S, 0.5, 1, 0.2)); P.r('elL', K(p, 0, 1, S, 0.3, 1, 1));
  P.r('chest', K(p, 0, 0, W, -0.1, S, 0.3 * A, H, 0.28, 1, 0), K(p, 0, 0, W, -0.35, S, 0.35, 1, 0), 0);
  P.r('legR', K(p, 0, 0, W, 0.1, S, 0.75 * A, H, 0.7, 1, 0.1)); P.r('knR', K(p, 0, -0.1, S, -0.7, 1, -0.1));
  P.r('legL', K(p, 0, 0, S, -0.45 * A, 1, 0)); P.r('knL', K(p, 0, -0.1, S, -0.2, 1, -0.1));
  P.hy += K(p, 0, 0, W, -0.02, S, -0.12 * A, H, -0.1, 1, 0) * c.s;
}
function smash(P, p, T, st, c) {
  const A = st.amp, W = 0.38, S = 0.52, H = 0.72;
  const up = K(p, 0, 0.4, W, 2.85, S, 0.95, H, 0.9, 1, 0.5);
  P.r('armL', up, 0, K(p, 0, 0.1, W, 0.25, S, 0.1)); P.r('armR', up, 0, K(p, 0, -0.1, W, -0.25, S, -0.1));
  const el = K(p, 0, 1, W, 0.7, S, 0.15, 1, 0.6); P.r('elL', el); P.r('elR', el);
  P.r('chest', K(p, 0, 0, W, -0.35 * A, S, 0.55 * A, H, 0.5, 1, 0.1)); P.r('spine', K(p, 0, 0, W, -0.15, S, 0.25, 1, 0));
  P.r('head', K(p, 0, 0, W, -0.2, S, -0.15, 1, 0));
  P.hy += K(p, 0, 0, W, 0.06, S, -0.04, 1, 0) * c.s;
  const cr = K(p, 0, 0.02, W, 0.0, S, 0.2 * A, H, 0.2, 1, 0.04); crouch(P, cr, c.s);
  stance(P, st, 1.2);
}
function shoot(P, p, T, st, c) {
  const A = st.amp, W = 0.18, S = 0.3, H = 0.55;
  const aim = K(p, 0, 1.0, W, 1.5, S, 1.5, H, 1.5, 1, 1.35);
  const recoil = K(p, 0, 0, W, 0, S, 0.32 * A, H, 0.05, 1, 0);
  P.r('armR', aim + recoil, 0, 0.05); P.r('elR', 0.04 + recoil * 0.6); P.r('handR', -recoil * 0.5);
  P.r('chest', -recoil * 0.25, -0.35, 0); P.r('head', 0, 0.3); P.r('neck', -recoil * 0.2);
  if (st.name === 'gunner') { P.r('armL', 1.25, 0, -0.35); P.r('elL', 0.9); } // support hand
  else { P.r('armL', 0.2, 0, 0.15); P.r('elL', 0.6); }
  stance(P, st, 1);
  P.r('legL', 0.15); P.r('legR', -0.2);
  P.hy -= recoil * 0.05 * c.s;
}
function castA(P, p, T, st, c) {
  const A = st.amp, W = 0.35, S = 0.5, H = 0.72;
  const arm = K(p, 0, 0.4, W, 0.55, S, 1.45, H, 1.4, 1, 0.7);
  const el = K(p, 0, 0.8, W, 2.0, S, 0.15, H, 0.2, 1, 0.6);
  const sp = K(p, 0, 0.2, W, 0.05, S, 0.25, 1, 0.2);
  P.r('armL', arm, 0, sp); P.r('armR', arm, 0, -sp); P.r('elL', el); P.r('elR', el);
  P.r('handL', K(p, 0, 0, S, -0.7, 1, -0.2)); P.r('handR', K(p, 0, 0, S, -0.7, 1, -0.2));
  P.r('chest', K(p, 0, 0, W, -0.15, S, 0.2 * A, 1, 0.05), K(p, 0, 0, W, -0.2, S, 0.1, 1, 0), 0);
  P.r('head', K(p, 0, 0, W, 0.05, S, -0.05, 1, 0));
  stance(P, st, 1); P.r('legL', K(p, 0, 0, S, 0.25, 1, 0.1));
}
function spinA(P, p, T, st, c) {
  const A = st.amp, W = 0.22, E = 0.72;
  const ang = p < W ? K(p, 0, 0, W, -0.5) : p < E ? -0.5 + (TAU + 0.5) * smooth((p - W) / (E - W)) : TAU;
  P.r('hips', 0, wrap(ang), 0);
  const out = K(p, 0, 0.3, W, 0.9, 0.35, 1.45, E, 1.4, 1, 0.3);
  P.r('armL', K(p, 0, 0.2, W, 0.4, 0.35, 0.25), 0, out); P.r('armR', K(p, 0, 0.2, W, 0.4, 0.35, 0.25), 0, -out);
  P.r('elL', K(p, 0, 1, 0.35, 0.1, 1, 0.5)); P.r('elR', K(p, 0, 1, 0.35, 0.1, 1, 0.5));
  P.r('chest', K(p, 0, 0, W, 0.15, 0.4, -0.05, 1, 0)); P.r('weaponR', K(p, 0, 0, 0.35, 0.8, 1, 0));
  crouch(P, K(p, 0, 0.05, W, 0.15 * A, 0.4, 0.06, 1, 0.03), c.s);
  if (st.name === 'acrobat') P.lift += arc(p, 0.28, 0.75) * 0.5 * c.s;
}

// ---------- skills ----------
function sCast(P, p, T, st, c) {
  const A = st.amp, W = 0.45, S = 0.62, H = 0.85, s = c.s;
  const gather = K(p, 0, 0.3, 0.25, 2.2, W, 2.6, S, 1.6, H, 1.55, 1, 0.6);
  const spread = K(p, 0, 0.3, 0.25, 1.0, W, 0.35, S, 0.2, 1, 0.2);
  P.r('armL', gather, 0, spread); P.r('armR', gather, 0, -spread);
  const el = K(p, 0, 0.6, W, 0.5, S, 0.05, 1, 0.5); P.r('elL', el); P.r('elR', el);
  P.r('chest', K(p, 0, 0, W, -0.3, S, 0.25 * A, 1, 0)); P.r('head', K(p, 0, 0, W, -0.4, S, 0, 1, 0));
  const tr = p > 0.2 && p < W ? 0.03 : 0; P.r('chest', 0, shakeN(T, 50, 1) * tr, shakeN(T, 47, 2) * tr);
  P.r('legL', K(p, 0, 0, W, -0.1, S, 0.3, 1, 0.05)); P.r('knL', K(p, 0, 0, S, -0.3, 1, 0));
  P.hy += (K(p, 0, 0, W, 0.08, S, -0.04, 1, 0) + (st.name === 'mage' ? K(p, 0, 0, W, 0.25, H, 0.2, 1, 0) : 0)) * s;
}
function sLeap(P, p, T, st, c) {
  const A = st.amp, s = c.s, L0 = 0.22, L1 = 0.7;
  const cr = K(p, 0, 0, L0, 0.28, 0.3, 0.0, 0.66, 0.0, L1, 0.32 * A, 0.85, 0.25, 1, 0.05); crouch(P, cr, s);
  P.lift += arc(p, L0, L1) * 2.2 * s * (st.name === 'heavy' ? 0.8 : st.name === 'acrobat' ? 1.25 : 1);
  const tuck = K(p, 0, 0, 0.3, 0, 0.42, 1, 0.6, 0.6, L1, 0);
  P.r('legL', tuck * 1.0); P.r('legR', tuck * 0.6); P.r('knL', -tuck * 1.8); P.r('knR', -tuck * 1.4);
  const arm = K(p, 0, 0.2, L0, -0.6, 0.4, 2.9, 0.6, 2.9, L1, 0.9, 1, 0.5);
  P.r('armL', arm, 0, K(p, 0, 0.1, 0.4, 0.2, L1, 0.3)); P.r('armR', arm, 0, K(p, 0, -0.1, 0.4, -0.2, L1, -0.3));
  const el = K(p, 0, 0.3, 0.4, 0.4, L1, 0.1, 1, 0.5); P.r('elL', el); P.r('elR', el);
  P.r('chest', K(p, 0, 0.1, L0, 0.35, 0.4, -0.35, 0.6, -0.3, L1, 0.7 * A, 0.85, 0.5, 1, 0.1));
  P.r('head', K(p, 0, 0, 0.4, -0.3, L1, -0.2, 1, 0));
  if (st.name === 'acrobat') P.r('hips', wrap(TAU * smooth((p - 0.32) / 0.3)), 0, 0); // front flip in the air
}
function sDash(P, p, T, st, c) {
  const A = st.amp, W = 0.18, S = 0.32, H = 0.6, s = c.s;
  const lean = K(p, 0, 0, W, 0.2, S, 0.75, H, 0.6, 1, 0.1);
  P.r('chest', lean * 0.6); P.r('spine', lean * 0.4); P.r('head', -lean * 0.6);
  P.r('armL', K(p, 0, 0.2, W, 0.5, S, -1.1, H, -0.9, 1, 0.1), 0, 0.2);
  P.r('armR', K(p, 0, 0.2, W, -0.4, S, -0.9, 0.5, 1.5 * A, H, 1.45, 1, 0.5), 0, -0.2);
  P.r('elR', K(p, 0, 1, S, 0.4, 0.5, 0.05, 1, 0.6)); P.r('elL', 0.3);
  P.r('legL', K(p, 0, 0, W, 0.5, S, 0.9, H, 0.5, 1, 0)); P.r('knL', K(p, 0, 0, W, -0.6, S, -0.4, 1, 0));
  P.r('legR', K(p, 0, 0, W, 0.2, S, -0.75, H, -0.5, 1, 0)); P.r('knR', K(p, 0, 0, S, -0.3, 1, 0));
  P.r('weaponR', K(p, 0, 0, S, -0.6, 0.5, 0.4, 1, 0));
  P.hy += K(p, 0, 0, W, -0.1, S, -0.18, H, -0.12, 1, 0) * s;
}
function sSpin(P, p, T, st, c) {
  const A = st.amp, W = 0.18, E = 0.82, s = c.s;
  const ang = p < W ? K(p, 0, 0, W, -0.6) : p < E ? -0.6 + (TAU * 2 + 0.6) * smooth((p - W) / (E - W)) : TAU * 2;
  P.r('hips', 0, wrap(ang), 0);
  const out = K(p, 0, 0.3, W, 0.6, 0.3, 1.5, E, 1.5, 1, 0.3);
  P.r('armL', 0.25, 0, out); P.r('armR', 0.25, 0, -out); P.r('elL', K(p, 0, 1, 0.3, 0.05, 1, 0.4)); P.r('elR', K(p, 0, 1, 0.3, 0.05, 1, 0.4));
  P.r('chest', K(p, 0, 0, W, 0.25, 0.3, -0.1, 1, 0)); P.r('head', K(p, 0, 0, 0.3, 0.15, 1, 0));
  P.r('weaponR', K(p, 0, 0, 0.3, 1.0, E, 1.0, 1, 0));
  crouch(P, K(p, 0, 0.04, W, 0.2, 0.3, 0.05, E, 0.05, 1, 0.02), s);
  P.lift += arc(p, 0.26, 0.8) * (st.name === 'acrobat' || st.name === 'flyer' ? 0.7 : 0.3) * s * A;
  P.r('legL', K(p, 0.3, 0, 0.5, 0.4, E, 0)); P.r('knL', K(p, 0.3, 0, 0.5, -0.8, E, 0));
}
function sSlam(P, p, T, st, c) {
  const A = st.amp, W = 0.42, S = 0.62, H = 0.82, s = c.s;
  P.lift += arc(p, 0.18, S) * 0.8 * s * A;
  const up = K(p, 0, 0.3, 0.15, -0.4, W, 3.0, S, 1.25, H, 1.2, 1, 0.4);
  P.r('armL', up, 0, K(p, 0, 0.1, W, 0.2, S, 0.4, 1, 0.1)); P.r('armR', up, 0, K(p, 0, -0.1, W, -0.2, S, -0.4, 1, -0.1));
  const el = K(p, 0, 0.8, W, 0.5, S, 0.1, 1, 0.5); P.r('elL', el); P.r('elR', el);
  P.r('chest', K(p, 0, 0, 0.15, 0.3, W, -0.45, S, 0.85 * A, H, 0.75, 1, 0.1)); P.r('spine', K(p, 0, 0, W, -0.2, S, 0.3, 1, 0));
  P.r('head', K(p, 0, 0, W, -0.35, S, -0.3, 1, 0));
  crouch(P, K(p, 0, 0, 0.15, 0.25, 0.3, 0.0, W, 0.0, S, 0.36 * A, H, 0.32, 1, 0.05), s);
  P.r('legL', K(p, 0.2, 0, W, 0.7, S, 0)); P.r('knL', K(p, 0.2, 0, W, -1.2, S, 0)); P.r('knR', K(p, 0.2, 0, W, -0.8, S, 0));
  stance(P, st, 1.4);
}
function sCharge(P, p, T, st, c) {
  const A = st.amp, W = 0.68, S = 0.76, H = 0.9, s = c.s;
  const trem = p > 0.12 && p < W ? 0.035 * (p / W) : 0;
  P.r('chest', K(p, 0, 0, 0.15, 0.45, W, 0.5, S, -0.4, H, -0.35, 1, 0) + shakeN(T, 55, 0) * trem, shakeN(T, 61, 3) * trem, shakeN(T, 49, 5) * trem);
  P.r('head', K(p, 0, 0, 0.15, 0.3, W, 0.35, S, -0.55, H, -0.45, 1, 0));
  const arm = K(p, 0, 0.3, 0.15, 0.9, W, 0.8, S, 0.4, H, 0.4, 1, 0.2);
  const out = K(p, 0, 0.1, 0.15, -0.2, W, -0.25, S, 1.7, H, 1.6, 1, 0.15);
  P.r('armL', arm, 0, out); P.r('armR', arm, 0, -out);
  const el = K(p, 0, 0.5, 0.15, 2.1, W, 2.1, S, 0.2, 1, 0.4); P.r('elL', el); P.r('elR', el);
  crouch(P, K(p, 0, 0, 0.15, 0.22 * A, W, 0.26, S, -0.02, H, 0, 1, 0), s);
  P.lift += arc(p, W - 0.02, 1) * 0.25 * s;
  stance(P, st, 1.5);
}
function sShoot(P, p, T, st, c) {
  const A = st.amp, W = 0.3, S = 0.45, H = 0.75;
  const aim = K(p, 0, 0.6, W, 1.52, H, 1.52, 1, 1.2);
  const recoil = K(p, 0, 0, W, 0, S, 0.5 * A, 0.6, 0.12, H, 0.05, 1, 0);
  P.r('armR', aim + recoil, 0, 0.1); P.r('armL', aim + recoil, 0, -0.1);
  P.r('elR', 0.05 + recoil * 0.4); P.r('elL', 0.15 + recoil * 0.4);
  P.r('chest', K(p, 0, 0, W, 0.12, S, -0.25 * A, H, 0, 1, 0)); P.r('head', K(p, 0, 0, W, 0.08, S, -0.1, 1, 0));
  stance(P, st, 1.3); P.r('legL', 0.25); P.r('legR', -0.3);
  crouch(P, K(p, 0, 0, W, 0.12, S, 0.04, 1, 0), c.s);
  P.lift += 0; // keep grounded
  P.hy += 0;
  if (st.name === 'flyer' || st.name === 'mage') P.r('hips', K(p, W, 0, S, -0.15, 1, 0)); // pushed back mid-air
}
function sBeam(P, p, T, st, c) {
  const A = st.amp, W = 0.28, S = 0.35, H = 0.85, s = c.s;
  const on = p > S && p < H ? 1 : 0, trem = 0.03 * on * A;
  const arm = K(p, 0, 0.4, W, 0.5, S, 1.5, H, 1.5, 1, 0.6);
  const el = K(p, 0, 0.6, W, 2.0, S, 0.02, H, 0.05, 1, 0.5);
  P.r('armL', arm + shakeN(T, 57, 1) * trem, 0, K(p, 0, 0.2, W, 0.1, S, -0.12, 1, 0.1));
  P.r('armR', arm + shakeN(T, 53, 2) * trem, 0, K(p, 0, -0.2, W, -0.1, S, 0.12, 1, -0.1));
  P.r('elL', el); P.r('elR', el); P.r('handL', K(p, 0, 0, S, -1.0, H, -1.0, 1, 0)); P.r('handR', K(p, 0, 0, S, -1.0, H, -1.0, 1, 0));
  P.r('chest', K(p, 0, 0, W, -0.2, S, 0.28, H, 0.25, 1, 0) + shakeN(T, 41, 4) * trem, 0, 0);
  P.r('head', K(p, 0, 0, W, -0.1, S, -0.15, 1, 0));
  P.r('legL', K(p, 0, 0, S, 0.45, H, 0.45, 1, 0.05), 0, 0.1); P.r('knL', K(p, 0, 0, S, -0.5, H, -0.5, 1, 0));
  P.r('legR', K(p, 0, 0, S, -0.5, H, -0.5, 1, 0), 0, -0.1); P.r('knR', K(p, 0, 0, S, -0.1, 1, 0));
  P.hy += K(p, 0, 0, S, -0.1, H, -0.1, 1, 0) * s;
}
function sSummon(P, p, T, st, c) {
  const A = st.amp, W = 0.42, S = 0.6, H = 0.82, s = c.s;
  const arm = K(p, 0, 0.3, W, 2.9, S, 0.8, H, 0.7, 1, 0.3);
  const out = K(p, 0, 0.2, W, 0.3, S, 1.0, H, 0.95, 1, 0.15);
  P.r('armL', arm, 0, out); P.r('armR', arm, 0, -out);
  P.r('elL', K(p, 0, 0.5, W, 0.2, 1, 0.3)); P.r('elR', K(p, 0, 0.5, W, 0.2, 1, 0.3));
  P.r('handL', K(p, 0, 0, W, -0.6, S, 0.5, 1, 0)); P.r('handR', K(p, 0, 0, W, -0.6, S, 0.5, 1, 0));
  P.r('chest', K(p, 0, 0, W, -0.35, S, 0.45 * A, H, 0.4, 1, 0)); P.r('head', K(p, 0, 0, W, -0.45, S, 0.25, 1, 0));
  // one knee toward the ground on release
  P.r('legL', K(p, 0, 0, W, 0, S, 0.9, H, 0.85, 1, 0)); P.r('knL', K(p, 0, 0, W, 0, S, -1.2, H, -1.1, 1, 0));
  P.r('legR', K(p, 0, 0, S, -0.15, 1, 0)); P.r('knR', K(p, 0, 0, W, 0, S, -1.5, H, -1.4, 1, 0));
  P.hy += K(p, 0, 0, W, 0.06, S, -0.28 * A, H, -0.26, 1, 0) * s;
}
function sRoar(P, p, T, st, c) {
  const A = st.amp, W = 0.3, S = 0.4, H = 0.85, s = c.s;
  const on = p > S && p < H ? 1 : 0, trem = 0.04 * on;
  P.r('chest', K(p, 0, 0, W, 0.45, S, -0.4 * A, H, -0.35, 1, 0) + shakeN(T, 45, 0) * trem, shakeN(T, 39, 1) * trem, 0);
  P.r('spine', K(p, 0, 0, W, 0.2, S, -0.15, H, -0.15, 1, 0));
  P.r('head', K(p, 0, 0, W, 0.3, S, -0.6, H, -0.55, 1, 0) + shakeN(T, 63, 2) * trem);
  const arm = K(p, 0, 0.3, W, 0.7, S, 0.3, H, 0.3, 1, 0.1);
  const out = K(p, 0, 0.1, W, -0.1, S, 1.25 * A, H, 1.2, 1, 0.15);
  P.r('armL', arm, 0, out); P.r('armR', arm, 0, -out);
  const el = K(p, 0, 0.5, W, 1.8, S, 1.5, H, 1.5, 1, 0.3); P.r('elL', el); P.r('elR', el);
  crouch(P, K(p, 0, 0, W, 0.15, S, 0.08, H, 0.08, 1, 0), s);
  stance(P, st, 1.6);
}

// ---------- reactions & specials ----------
function hitC(P, p, T, st, c) {
  const a = K(p, 0, 0, 0.18, 1, 0.5, 0.6, 1, 0) * (c.alt < 0 ? 0.8 : 1);
  P.r('chest', -0.4 * a, 0.25 * a * c.alt, 0); P.r('spine', -0.15 * a); P.r('head', -0.35 * a, -0.2 * a * c.alt, 0);
  P.r('armL', 0.5 * a, 0, 0.5 * a); P.r('armR', 0.4 * a, 0, -0.6 * a); P.r('elL', 0.8 * a); P.r('elR', 0.6 * a);
  P.r('legL', 0.15 * a); P.r('knL', -0.3 * a); P.r('legR', -0.2 * a); P.r('knR', -0.25 * a);
  P.hy -= 0.05 * a * c.s;
}
function stunC(P, p, T, st, c) {
  const w = T * 2.6;
  P.r('chest', 0.35 + 0.05 * Math.sin(w), 0.15 * Math.sin(w * 0.5), 0.1 * Math.cos(w * 0.5));
  P.r('spine', 0.12); P.r('neck', 0.2);
  P.r('head', 0.35 + 0.15 * Math.sin(w), 0.3 * Math.cos(w), 0.2 * Math.sin(w));
  P.r('armL', 0.15 + 0.08 * Math.sin(w * 0.5 + 1), 0, 0.12); P.r('armR', 0.1 + 0.08 * Math.sin(w * 0.5), 0, -0.12);
  P.r('elL', 0.25); P.r('elR', 0.25);
  crouch(P, 0.12 + 0.03 * Math.sin(w * 0.5), c.s);
  P.r('hips', 0, 0, 0.06 * Math.sin(w * 0.5));
}
function deadC(P, p, T, st, c) {
  const drop = c.hipsDrop;
  P.r('hips', K(p, 0, 0, 0.14, 0.25, 0.55, -1.52, 0.64, -1.4, 0.72, -1.52), 0, K(p, 0, 0, 0.14, 0.12, 0.55, 0.05));
  P.hy += K(p, 0, 0, 0.14, -0.06 * c.s, 0.55, -drop, 0.64, -drop + 0.06 * c.s, 0.72, -drop);
  P.r('knL', K(p, 0, 0, 0.14, -0.7, 0.55, -0.35, 1, -0.3)); P.r('knR', K(p, 0, 0, 0.14, -0.5, 0.55, -0.15, 1, -0.1));
  P.r('legL', K(p, 0, 0, 0.14, 0.4, 0.55, 0.2)); P.r('legR', K(p, 0, 0, 0.55, 0.05));
  P.r('armL', K(p, 0, 0, 0.3, 0.8, 0.6, 0.2), 0, K(p, 0, 0.1, 0.3, 0.6, 0.6, 1.35, 0.7, 1.25));
  P.r('armR', K(p, 0, 0, 0.3, 0.6, 0.6, 0.1), 0, K(p, 0, -0.1, 0.3, -0.7, 0.6, -1.2, 0.7, -1.1));
  P.r('elL', K(p, 0, 0, 0.5, 0.4)); P.r('elR', K(p, 0, 0, 0.5, 0.2));
  P.r('chest', K(p, 0, 0, 0.14, 0.4, 0.55, -0.1)); P.r('head', K(p, 0, 0, 0.14, 0.4, 0.55, -0.35, 0.64, -0.1, 0.72, -0.3), K(p, 0.5, 0, 0.7, 0.6), 0);
  P.r('footL', K(p, 0.4, 0, 0.7, -0.5)); P.r('footR', K(p, 0.4, 0, 0.7, -0.4));
}
function victoryC(P, p, T, st, c) {
  const s = c.s, b = Math.sin(T * 2.2), hop = arc(p, 0.05, 0.35);
  P.r('chest', -0.12 + 0.02 * b); P.r('head', -0.2);
  switch (st.name) {
    case 'mage': {
      const up = K(p, 0, 0, 0.35, 1);
      P.r('armL', 0.3 * up, 0, 2.1 * up); P.r('armR', 0.3 * up, 0, -2.1 * up); P.r('elL', 0.3); P.r('elR', 0.3);
      P.r('head', -0.25 * up); P.hy += 0.25 * up * s + 0.04 * b * s; P.r('legL', 0.1); P.r('knL', -0.3);
      break;
    }
    case 'flyer': {
      P.lift += K(p, 0, 0, 0.4, 0.45) * s + 0.04 * b * s;
      P.r('armL', 0.1, 0, 0.75); P.r('armR', 0.1, 0, -0.75); P.r('elL', 1.7); P.r('elR', 1.7); // fists on hips
      P.r('chest', -0.1); P.r('legL', 0.05); P.r('knL', -0.25); P.r('legR', -0.05);
      break;
    }
    case 'acrobat': {
      P.lift += hop * 0.9 * s;
      P.r('hips', wrap(-TAU * smooth((p - 0.08) / 0.25)), 0, 0); // back flip
      const tuck = arc(p, 0.08, 0.33); P.r('legL', tuck * 1.4); P.r('legR', tuck * 1.4); P.r('knL', -tuck * 2); P.r('knR', -tuck * 2);
      const v = K(p, 0.3, 0, 0.45, 1); P.r('armL', 0.4 * v, 0, 2.0 * v); P.r('armR', 0.4 * v, 0, -2.0 * v);
      stance(P, st, 1);
      break;
    }
    case 'heavy': {
      const up = K(p, 0, 0, 0.3, 1); const tr = 0.03 * (p > 0.3 ? 1 : 0);
      P.r('armL', 2.5 * up, 0, 0.55 * up); P.r('armR', 2.5 * up, 0, -0.55 * up); P.r('elL', 0.7 * up); P.r('elR', 0.7 * up);
      P.r('head', -0.45 * up + shakeN(T, 40, 0) * tr); P.r('chest', -0.2 * up + shakeN(T, 37, 1) * tr);
      stance(P, st, 1.6); crouch(P, 0.06, s);
      break;
    }
    default: { // brawler / swords / gunner: one arm raised high, other on hip
      P.lift += hop * 0.35 * s;
      const up = K(p, 0, 0, 0.3, 1);
      const armX = st.name === 'gunner' ? 2.6 : 2.9, elX = st.name === 'gunner' ? 0.9 : 0.15;
      P.r('armR', armX * up, 0, -0.2 * up); P.r('elR', elX * up);
      P.r('weaponR', st.name === 'swords' ? -0.3 * up : 0);
      P.r('armL', 0.1, 0, 0.7 * up); P.r('elL', 1.6 * up);
      P.r('chest', 0, -0.15 * up); P.r('head', 0, 0.15 * up);
      stance(P, st, 1.2);
    }
  }
}
function landingPose(P, p, land, crouchEnd, rise, st, c) { // superhero landing then rising
  const s = c.s;
  const kneel = K(p, 0, 0.15, land, 0.15, land + 0.06, 1, crouchEnd, 0.92, rise, 0.0);
  P.r('legR', 1.25 * kneel); P.r('knR', -1.55 * kneel);
  P.r('legL', -0.35 * kneel, 0, 0.1 * kneel); P.r('knL', -1.95 * kneel); P.r('footL', 0.8 * kneel);
  P.hy -= 0.5 * s * kneel;
  P.r('chest', 0.55 * kneel); P.r('spine', 0.2 * kneel); P.r('head', -0.45 * kneel);
  P.r('armR', 0.55 * kneel, 0, -0.15 * kneel); P.r('elR', 0.2 * kneel); // knuckles to the ground
  P.r('armL', -0.5 * kneel, 0, 0.75 * kneel); P.r('elL', 0.25 * kneel);
  const fall = K(p, 0, 1, land, 0); // airborne tuck before touchdown
  P.r('legL', 0.5 * fall); P.r('knL', -0.6 * fall); P.r('armL', 0, 0, 0.6 * fall); P.r('armR', 0, 0, -0.6 * fall);
  const proud = K(p, rise, 0, 1, 1);
  P.r('chest', -0.12 * proud); P.r('head', -0.1 * proud);
}
function introC(P, p, T, st, c) {
  const land = 0.28;
  P.lift += p < land ? 3.2 * c.s * (1 - (p / land) * (p / land)) : 0;
  landingPose(P, p, land, 0.62, 0.88, st, c);
}
function switchC(P, p, T, st, c) {
  const land = 0.32;
  P.lift += p < land ? 1.8 * c.s * (1 - (p / land) * (p / land)) : 0;
  landingPose(P, p, land, 0.5, 0.85, st, c);
  P.r('armR', K(p, 0.5, 0, 0.75, 0.9, 1, 0), 0, 0); // arm sweep as the hero rises
}
function dodgeC(P, p, T, st, c) {
  const s = c.s;
  if (st.name === 'acrobat' || st.name === 'flyer' || st.name === 'mage') { // airborne flip / evade
    P.lift += arc(p, 0.05, 0.85) * (st.name === 'acrobat' ? 0.9 : 0.4) * s;
    P.r('hips', wrap(TAU * smooth((p - 0.1) / 0.65)), 0, 0);
  } else { // ground roll
    P.r('hips', wrap(TAU * smooth((p - 0.08) / 0.72)), 0, 0);
    P.hy -= K(p, 0, 0, 0.12, 1, 0.75, 1, 1, 0) * c.rollDrop;
  }
  const tuck = K(p, 0, 0, 0.12, 1, 0.75, 1, 1, 0);
  P.r('legL', 1.7 * tuck); P.r('legR', 1.5 * tuck); P.r('knL', -2.2 * tuck); P.r('knR', -2.1 * tuck);
  P.r('chest', 0.6 * tuck); P.r('spine', 0.3 * tuck); P.r('head', 0.5 * tuck);
  P.r('armL', 0.9 * tuck, 0, 0.1); P.r('armR', 0.9 * tuck, 0, -0.1); P.r('elL', 1.9 * tuck); P.r('elR', 1.9 * tuck);
}

// ---------- clip table ----------
// dur: seconds at style ts=1 · hitAt: default onHit fraction · loop: default loop · hold: freeze last frame
// rec: fraction where the clip starts blending back to locomotion · mirror: alternate sides on repeated plays
// floatMul: how much the style's hover/float applies
const CLIPS = {
  idle: { dur: 2.4, hitAt: 0.5, loop: true, loco: true },
  run: { dur: 0.62, hitAt: 0.5, loop: true, loco: true },
  fly: { dur: 1.0, hitAt: 0.5, loop: true, loco: true },
  attack_punch: { dur: 0.42, hitAt: 0.4, fn: punch, rec: 0.66, mirror: true },
  attack_kick: { dur: 0.52, hitAt: 0.45, fn: kick, rec: 0.68, mirror: true, floatMul: 0.6 },
  attack_slash: { dur: 0.48, hitAt: 0.44, fn: slash, rec: 0.68 },
  attack_thrust: { dur: 0.45, hitAt: 0.42, fn: thrust, rec: 0.68 },
  attack_smash: { dur: 0.66, hitAt: 0.52, fn: smash, rec: 0.74, floatMul: 0.5 },
  attack_shoot: { dur: 0.36, hitAt: 0.3, fn: shoot, rec: 0.6 },
  attack_cast: { dur: 0.48, hitAt: 0.5, fn: castA, rec: 0.72 },
  attack_spin: { dur: 0.6, hitAt: 0.45, fn: spinA, rec: 0.76 },
  skill_cast: { dur: 0.95, hitAt: 0.62, fn: sCast, rec: 0.85 },
  skill_leap: { dur: 1.0, hitAt: 0.7, fn: sLeap, rec: 0.85, floatMul: 0.3 },
  skill_dash: { dur: 0.55, hitAt: 0.35, fn: sDash, rec: 0.66 },
  skill_spin: { dur: 0.9, hitAt: 0.4, fn: sSpin, rec: 0.84 },
  skill_slam: { dur: 1.0, hitAt: 0.62, fn: sSlam, rec: 0.84, floatMul: 0.3 },
  skill_charge: { dur: 1.1, hitAt: 0.76, fn: sCharge, rec: 0.9 },
  skill_shoot: { dur: 0.8, hitAt: 0.45, fn: sShoot, rec: 0.78 },
  skill_beam: { dur: 1.3, hitAt: 0.35, fn: sBeam, rec: 0.86 },
  skill_summon: { dur: 1.0, hitAt: 0.6, fn: sSummon, rec: 0.84, floatMul: 0.5 },
  skill_roar: { dur: 1.0, hitAt: 0.4, fn: sRoar, rec: 0.86 },
  hit: { dur: 0.32, hitAt: 0.2, fn: hitC, rec: 0.6, mirror: false },
  stun: { dur: 1.6, hitAt: 0.5, fn: stunC, loop: true, floatMul: 0.3 },
  dead: { dur: 1.2, hitAt: 0.55, fn: deadC, hold: true, floatMul: 0 },
  victory: { dur: 1.6, hitAt: 0.3, fn: victoryC, hold: true },
  intro: { dur: 1.4, hitAt: 0.28, fn: introC, rec: 0.9, floatMul: 0 },
  switch_in: { dur: 0.7, hitAt: 0.32, fn: switchC, rec: 0.86, floatMul: 0 },
  dodge: { dur: 0.45, hitAt: 0.5, fn: dodgeC, rec: 0.8, floatMul: 0.4 },
};
const CLIP_NAMES = Object.keys(CLIPS);
// convenient aliases (skill/hit anim names without prefix)
const ALIAS = { punch: 'attack_punch', kick: 'attack_kick', slash: 'attack_slash', thrust: 'attack_thrust', smash: 'attack_smash',
  shoot: 'attack_shoot', cast: 'attack_cast', spin: 'attack_spin', leap: 'skill_leap', dash: 'skill_dash', slam: 'skill_slam',
  charge: 'skill_charge', beam: 'skill_beam', summon: 'skill_summon', roar: 'skill_roar', death: 'dead', die: 'dead', walk: 'run' };

function resolve(name) {
  if (typeof name === 'string') {
    if (CLIPS[name]) return name;
    if (ALIAS[name]) return ALIAS[name];
    if (name.startsWith('skill_') || name.startsWith('attack_')) {
      const tail = name.slice(name.indexOf('_') + 1);
      if (CLIPS['skill_' + tail]) return 'skill_' + tail;
      if (CLIPS['attack_' + tail]) return 'attack_' + tail;
      return name.startsWith('skill_') ? 'skill_cast' : 'attack_punch';
    }
  }
  return name == null ? 'idle' : 'attack_punch';
}

// ---------- animator ----------
export function createAnimator(rig, style = 'brawler') {
  const bones = (rig && rig.bones) || {};
  const st = Object.assign({ name: STYLES[style] ? style : 'brawler' }, STYLES[style] || STYLES.brawler);
  const height = rig && Number.isFinite(rig.height) && rig.height > 0 ? rig.height : 1.8;
  // Offsets are written into hips.position, which is in the rig's LOCAL (pre-scale) units, so derive the
  // scale from the rest hip height rather than the world height (avoids double scaling on big rigs).
  const _hy0 = bones.hips && bones.hips.position ? fin(bones.hips.position.y) : 0;
  const s = _hy0 > 0.3 ? _hy0 / 0.95 : height / 1.8;

  // rest pose snapshot
  const slots = []; // [{obj, i, rx, ry, rz}]
  for (let i = 0; i < NB; i++) {
    const obj = bones[BONES[i]];
    if (obj && obj.rotation) slots.push({ obj, i, rx: fin(obj.rotation.x), ry: fin(obj.rotation.y), rz: fin(obj.rotation.z) });
  }
  const hipsObj = bones.hips && bones.hips.position ? bones.hips : null;
  const hipsRestY = hipsObj ? fin(hipsObj.position.y) : 0;
  const hipH = hipsRestY > 0.2 * s ? hipsRestY : height * 0.52;
  const ctxC = { s, alt: 1, hipsDrop: Math.max(0, hipH - 0.14 * s), rollDrop: Math.max(0, hipH * 0.45) };

  const out = new Pose(), from = new Pose(), target = new Pose(), pa = new Pose(), pb = new Pose(), pl = new Pose();
  let time = 0, locoT = 0;
  let moveTarget = 0, move = 0, lastSetMove = -1;
  let cur = 'idle', clip = CLIPS.idle, ct = 0, speed = 1, loop = true, hitAt = 0.5;
  let onHit = null, onEnd = null, hitFired = false, ended = false, fadeT = FADE, mirror = false;
  let lastAction = '', lastActionAt = -9, altFlip = 1, updErrWarned = false;

  const dur = (name) => { const c = CLIPS[resolve(name)] || CLIPS.idle; return c.dur / st.ts; };

  function evalLoco(P) {
    pa.zero(); idleClip(pa, 0, locoT, st, ctxC);
    if (move > 0.001) {
      pb.zero();
      if (st.name === 'flyer' || cur === 'fly') flyClip(pb, 0, locoT, st, ctxC); else runClip(pb, 0, locoT, st, ctxC);
      P.lerp(pa, pb, smooth(move));
    } else P.copy(pa);
  }

  function evalTarget() {
    if (clip.loco) { evalLoco(target); }
    else {
      const p = clamp01(ct / dur(cur));
      target.zero();
      try { clip.fn(target, p, ct, st, ctxC); } catch (e) { target.zero(); }
      if (mirror) target.mirror();
      if (!loop && !clip.hold) {
        const rec = clip.rec ?? 0.75;
        const env = p < rec ? 1 : 1 - smooth((p - rec) / (1 - rec));
        if (env < 1) { evalLoco(pl); target.lerp(pl, target, env); }
      }
    }
    const fm = clip.floatMul ?? 1;
    if (st.float > 0 && fm > 0) target.hy += (st.float * s + 0.04 * s * Math.sin(time * 2.1)) * fm;
  }

  function apply() {
    const v = out.v;
    for (const sl of slots) {
      const i = sl.i * 3;
      let x = sl.rx + v[i], y = sl.ry + v[i + 1], z = sl.rz + v[i + 2];
      if (!Number.isFinite(x)) x = sl.rx; if (!Number.isFinite(y)) y = sl.ry; if (!Number.isFinite(z)) z = sl.rz;
      sl.obj.rotation.set(x, y, z);
    }
    let lift = fin(out.lift); if (lift < 0) lift = 0;
    if (hipsObj) {
      let y = hipsRestY + fin(out.hy) + (A.rootMotion ? 0 : lift);
      if (!Number.isFinite(y)) y = hipsRestY;
      hipsObj.position.y = y;
    }
    A.rootOffset.y = lift;
  }

  function startClip(name, opts) {
    const c = CLIPS[name];
    from.copy(out); fadeT = 0;
    cur = name; clip = c; ct = 0; ended = false; hitFired = false;
    loop = opts.loop ?? !!c.loop;
    speed = Number.isFinite(opts.speed) && opts.speed > 0 ? opts.speed : 1;
    hitAt = Number.isFinite(opts.hitAt) ? clamp01(opts.hitAt) : c.hitAt;
    onHit = typeof opts.onHit === 'function' ? opts.onHit : null;
    onEnd = typeof opts.onEnd === 'function' ? opts.onEnd : null;
    // alternate sides / directions when the same action repeats quickly (combo chains)
    if (!c.loco) {
      if (name === lastAction && time - lastActionAt < 1.2) altFlip = -altFlip; else altFlip = 1;
      lastAction = name; lastActionAt = time;
    }
    ctxC.alt = altFlip;
    mirror = !!c.mirror && altFlip < 0;
  }

  function safeCall(fn) { try { fn(); } catch (e) { console.error('[animator] callback', e); } }

  const A = {
    style: st.name,
    rootOffset: { y: 0 },
    rootMotion: false,
    timeScale: 1,          // set 0 for hit-stop freezes
    clips: CLIP_NAMES,
    get current() { return cur; },
    get progress() { return clip.loco ? 0 : clamp01(ct / dur(cur)); },
    get move() { return move; },
    play(name, opts = {}) {
      opts = opts || {};
      const n = resolve(name);
      const c = CLIPS[n];
      if (c.loco) {
        // locomotion clips share one blended layer: no restart, no crossfade between idle/run/fly
        if (!clip.loco) { startClip(n, opts); }
        else { cur = n; clip = c; loop = true; speed = Number.isFinite(opts.speed) && opts.speed > 0 ? opts.speed : 1; }
        if (n === 'idle') { if (lastSetMove < 0 || time - lastSetMove >= 0.3) moveTarget = 0; }
        else if (lastSetMove < 0 || time - lastSetMove >= 0.3) moveTarget = 1;
        return A;
      }
      if (n === cur && loop && !ended && (opts.loop ?? c.loop)) { // already looping this clip: just update options
        if (Number.isFinite(opts.speed) && opts.speed > 0) speed = opts.speed;
        return A;
      }
      if (cur === 'dead' && n === 'dead' && !opts.restart) return A;
      startClip(n, opts);
      return A;
    },
    setMove(v) {
      v = fin(v); moveTarget = v < 0 ? 0 : v > 1 ? 1 : v; lastSetMove = time;
      return A;
    },
    duration(name) { return dur(name); },
    hitTime(name) { const c = CLIPS[resolve(name)]; return c.hitAt * c.dur / st.ts; },
    isBusy() { return !clip.loco && !ended && !loop; },
    update(dt) {
      dt = fin(dt); if (dt < 0) dt = 0; if (dt > 0.1) dt = 0.1;
      const ts = Number.isFinite(A.timeScale) && A.timeScale >= 0 ? A.timeScale : 1;
      const sdt = dt * ts;
      time += sdt;
      move += (moveTarget - move) * Math.min(1, sdt * 9);
      if (Math.abs(move - moveTarget) < 1e-4) move = moveTarget;
      locoT += sdt * (clip.loco && cur !== 'idle' ? speed : 1) * (move > 0.05 ? 0.75 + 0.35 * move : 1);
      if (locoT > 1e5) locoT -= 1e5;
      fadeT += sdt;

      if (!clip.loco) {
        const d = dur(cur);
        ct += sdt * speed;
        let p = ct / d;
        if (!hitFired && p >= hitAt) { hitFired = true; if (onHit) safeCall(onHit); }
        if (p >= 1) {
          if (loop) {
            ct = ct % d; hitFired = false;
          } else if (!ended) {
            ended = true; ct = d;
            const cb = onEnd; onEnd = null;
            if (!clip.hold) { startClip('idle', {}); }
            if (cb) safeCall(cb);
          } else ct = d;
        }
      }

      evalTarget();
      if (fadeT < FADE) out.lerp(from, target, smooth(fadeT / FADE)); else out.copy(target);
      apply();

      const ups = rig && rig.updaters;
      if (ups && ups.length) {
        for (let i = 0; i < ups.length; i++) {
          const fn = ups[i];
          if (typeof fn !== 'function') continue;
          try { fn(dt, time); } catch (e) { if (!updErrWarned) { updErrWarned = true; console.warn('[animator] rig updater failed', e); } }
        }
      }
      return A;
    },
    reset() { // back to rest pose and idle
      out.zero(); from.zero(); target.zero(); cur = 'idle'; clip = CLIPS.idle; loop = true; ended = false; fadeT = FADE;
      onHit = onEnd = null; move = moveTarget = 0; apply();
      return A;
    },
    dispose() {
      onHit = onEnd = null;
      out.zero(); apply();
      A.rootOffset.y = 0;
    },
  };
  return A;
}
