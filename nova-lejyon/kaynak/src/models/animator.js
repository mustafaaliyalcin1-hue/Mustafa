// Procedural animator for hero / enemy rigs (see CONTRACT.md "Models" + CONTRACT_V2.md §7).
// Every frame:  bone.rotation = restRotation + pose offsets   (no accumulation → no drift).
// Pose pipeline: clip pose (or locomotion blend) → end-of-clip blend back to the base state
//                → style float → crossfade from the last shown pose (~0.12s) → look-at offsets → apply to pivots.
//
// Conventions (contract): positive X on limbs swings FORWARD (toward +Z), elbows +X bend forward,
// knees −X bend backward, spine/chest/head +X lean forward. +Y on torso twists toward the hero's left
// (brings the right shoulder forward). Arm abduction: armR −Z, armL +Z (hero faces +Z, right side is −X).
//
// Vertical motion never touches rig.root: crouches/bobs go to hips.position.y. Big jumps (leap, intro drop,
// switch-in drop, acrobat flips) are written to `lift`, which by default is ALSO added to the hips, and is
// reported as `animator.rootOffset.y` (useful for shadows / fx height). If the battle wants to lift the root
// itself, set `animator.rootMotion = true`: lift is then removed from the hips and only exposed in rootOffset.
//
// v2 additions
//  • 20 new clips (attack_heavy, attack_air, air_idle, fly_idle, fly_move, block, parry, guard_hit, teleport_out/in,
//    beam_hold, charge_loop, team_pose, taunt, finisher, assist_in/out, launch_hit, fall, land_heavy).
//    Held states (air_idle, fall, fly_idle, fly_move, block, beam_hold, charge_loop) always loop until another clip plays.
//    fly_idle/fly_move are a blended locomotion layer (hover ↔ superhero flight pose, banks into turns).
//  • anim.has(name), anim.clips (array of real clip names), anim.opts, anim.expression, anim.lookTarget (Vector3|null).
//  • Per-hero variety: createAnimator(rig, style, {tempo 0.85..1.2, amp 0.8..1.25, stance 'wide'|'narrow'|'low'|'tall'}).
//    Missing opts + rig.heroId → derived deterministically from hashStr(heroId) (also picks flight/team-pose/taunt variants).
//    tempo scales idle/run cycles fully and action clips only 35% (keeps combat timing / balance close to v1).
//  • Directional hit reactions: play('hit', {dir, from, strength}). dir: 'front'|'back'|'left'|'right' (side the blow
//    comes from) | {x,z} world push direction (attacker → victim) | number (world yaw of that push, atan2(x,z));
//    from: attacker world position {x,z}. strength 0.4..1.8 (default 1).
//  • Face: if rig.faceRig exists, per-clip expressions (setExpression, only on change) + faceRig.lookAt(lookTarget) + blink() on
//    hits; faceRig.update(dt) is called only when the rig has no `updaters` array or faceRig.autoUpdate === false.
//    The head/neck also turn toward lookTarget (clamped, weighted per clip).
//  • Fingers: optional finger pivots (rig.fingers {L:[],R:[]} or rig.bones keys containing finger/thumb/digit with an
//    L/R side) curl into fists on attacks / open on casts. Axis per pivot: userData.curlAxis ('x'|'y'|'z', default 'z'),
//    userData.curlSign (default L −1, R +1), userData.curlMul (default 1, thumbs 0.55). rig.setFist?.(side, k) is also called.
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
// stance variants (per hero): sw feet width ×, sk knee bend ×, sd extra hip drop (m, pre-scale), lean chest offset
const STANCES = {
  normal: { sw: 1, sk: 1, sd: 0, lean: 0 },
  wide: { sw: 1.6, sk: 1.2, sd: 0.012, lean: 0.02 },
  narrow: { sw: 0.55, sk: 0.8, sd: 0, lean: -0.01 },
  low: { sw: 1.25, sk: 1.75, sd: 0.034, lean: 0.07 },
  tall: { sw: 0.85, sk: 0.45, sd: 0, lean: -0.05 },
};
const STANCE_IDS = ['wide', 'narrow', 'low', 'tall'];

/** FNV-1a 32-bit (same as src/core/util.js hashStr) — inlined so the animator has no runtime imports. */
export function hashStr(s) { s = String(s); let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
/** Deterministic per-hero motion options from a hero id: {tempo 0.85..1.2, amp 0.8..1.25, stance, seed}. */
export function deriveAnimOpts(heroId) {
  const h = hashStr(heroId);
  return { tempo: 0.85 + ((h & 1023) / 1023) * 0.35, amp: 0.8 + (((h >>> 10) & 1023) / 1023) * 0.45,
    stance: STANCE_IDS[(h >>> 20) & 3], seed: h };
}

// shared helpers used by clips
function stance(P, st, k = 1) { // feet apart, soft knees (per-hero stance variant)
  const w = (st.name === 'heavy' ? 0.17 : 0.09) * k * st.sw;
  P.r('legL', 0.08 * k, 0, w); P.r('legR', -0.06 * k, 0, -w);
  P.r('knL', -0.16 * k * st.sk); P.r('knR', -0.12 * k * st.sk);
  if (st.sd > 0) crouch(P, st.sd * Math.min(k, 1.3), st.s);
}
function guardL(P, k = 1) { P.r('armL', 0.55 * k, 0, 0.12 * k); P.r('elL', 1.9 * k); }
const LEG_N = 0.87; // hip→ankle length in normalized units (hips rest at 0.95)
function crouch(P, d, s) { // lower hips by d (meters, before scale) with the knee bend that keeps the feet on the ground
  P.hy -= d * s;
  if (!(d > 0)) return;
  const kb = Math.min(2.2, 2 * Math.acos(Math.max(0.05, 1 - d / LEG_N)));
  P.r('legL', kb * 0.5); P.r('legR', kb * 0.5); P.r('knL', -kb); P.r('knR', -kb); P.r('footL', kb * 0.45); P.r('footR', kb * 0.45);
}

// ---------- locomotion ----------
// Cyclic Catmull-Rom through N evenly spaced keys over one cycle (u in cycles, any range). No allocation.
function cyc(u, k) {
  const N = k.length, f = (u - Math.floor(u)) * N, i = f | 0, t = f - i;
  const p0 = k[(i + N - 1) % N], p1 = k[i], p2 = k[(i + 1) % N], p3 = k[(i + 2) % N];
  return 0.5 * (2 * p1 + (p2 - p0) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t * t + (3 * p1 - p0 - 3 * p2 + p3) * t * t * t);
}
// damped spring after an impact at fraction S: overshoot past the strike pose, then settle (0 before S)
function spring(p, S, tau = 0.07, per = 0.2) { if (p <= S) return 0; const x = p - S; return Math.exp(-x / tau) * Math.sin((x / per) * TAU); }
// contrapposto amount per style (floating styles dangle their legs instead)
const CONTRA = { brawler: 0.35, swords: 0.7, gunner: 1, mage: 0, acrobat: 0.3, heavy: 0.55, flyer: 0 };
// one arm: forward swing x, abduction z (left-side sign; mirrored for the right), elbow bend
function arm(P, side, x, z, el) { if (side === 'L') { P.r('armL', x, 0, z); P.r('elL', el); } else { P.r('armR', x, 0, -z); P.r('elR', el); } }
// hand (fist) resting on the hip: the shoulder lifts the elbow out to the side, the upper arm twists inward so the
// elbow bend brings the hand back to the hip (a plain abduct + bend would point the forearm forward like a zombie)
function onHip(P, side, k = 1) {
  if (side === 'L') { P.r('shL', 0, 0, 0.72 * k); P.r('armL', -0.12 * k, 1.5 * k, 0); P.r('elL', 1.8 * k); P.r('handL', 0.25 * k); }
  else { P.r('shR', 0, 0, -0.72 * k); P.r('armR', -0.12 * k, -1.5 * k, 0); P.r('elR', 1.8 * k); P.r('handR', 0.25 * k); }
}
// arms folded across the chest (inward twist so the forearms lie horizontally, one above the other)
function armsCrossed(P, k = 1) {
  P.r('armL', 0.25 * k, 1.45 * k, 0.15 * k); P.r('elL', 1.9 * k); P.r('armR', 0.33 * k, -1.45 * k, -0.15 * k); P.r('elR', 1.85 * k);
}
function idleClip(P, p, T, st, c) {
  const s = c.s, ph = c.ph, am = st.iamp, n = st.name;
  // breathing (~0.3 Hz), slow weight drift between the feet (~0.09 Hz), wandering glance, a small fidget every ~7 s
  const br = Math.sin(T * 1.9 * st.ts * (n === 'heavy' ? 0.8 : 1) + ph), ws = Math.sin(T * 0.55 * st.ts + ph * 1.7);
  const gl = Math.sin(T * 0.37 + ph) * 0.6 + Math.sin(T * 0.83 + ph * 2.3) * 0.4;
  const fid = arc(((T * st.ts + ph * 3) * 0.14) % 1, 0, 0.12);
  P.r('spine', 0.015 * br * am); P.r('chest', 0.032 * br * am + st.slean, 0.08 * fid, -0.022 * ws * am); P.r('neck', -0.012 * br);
  P.r('head', -0.02 * br - 0.07 * fid, 0.11 * gl * am, 0.025 * ws);
  P.r('hips', 0, 0.03 * ws * am, 0.035 * ws * am); // pelvis rolls with the weight drift…
  P.r('legL', 0, 0, -0.035 * ws * am); P.r('legR', 0, 0, -0.035 * ws * am); // …feet stay planted
  // contrapposto: the weight rests mostly on one leg (side per hero), the free hip drops, its knee softens and the
  // shoulders tilt against the pelvis — the single biggest "not a mannequin" cue in a still frame
  const ka = CONTRA[n] ?? 0.5;
  if (ka > 0) {
    const w = (c.wside * 0.7 + 0.3 * ws) * ka, fL = Math.max(0, w), fR = Math.max(0, -w); // w > 0: weight on the right leg
    P.r('hips', 0, 0.07 * w, -0.065 * w * am);
    P.r('legL', 0.13 * fL, -0.07 * w, 0.065 * w * am + 0.05 * fL); P.r('legR', 0.13 * fR, -0.07 * w, 0.065 * w * am - 0.05 * fR);
    P.r('knL', -0.32 * fL * am); P.r('knR', -0.32 * fR * am); P.r('footL', 0.1 * fL); P.r('footR', 0.1 * fR);
    P.r('spine', 0, -0.035 * w, 0.045 * w); P.r('chest', 0, -0.04 * w, 0.05 * w * am); P.r('head', 0, 0, -0.05 * w);
  } else {
    P.r('knL', -0.07 * Math.max(0, ws) * am); P.r('knR', -0.07 * Math.max(0, -ws) * am);
  }
  if (n !== 'mage' && n !== 'flyer') { // grounded: toes turned slightly out (knees track over them), never locked knees
    P.r('legL', 0, 0.13, 0); P.r('legR', 0, -0.13, 0); P.r('footL', 0, 0.05, 0); P.r('footR', 0, -0.05, 0);
    P.r('knL', -0.07); P.r('knR', -0.07);
  }
  // relaxed arms hang a little away from the body with soft elbows (never stiff at the sides)
  const ab = 0.03 * br;
  P.r('armL', 0.03 * br, 0, ab); P.r('armR', 0.03 * br + 0.12 * fid, 0, -ab); P.r('elR', 0.2 * fid); P.r('handR', -0.25 * fid);
  P.hy += 0.004 * s * br;
  switch (n) {
    case 'brawler': { // boxer's guard, lead shoulder forward, chin tucked, bouncing on the balls of the feet
      const bo = Math.sin(T * 5.2 * st.ts + ph), bo2 = Math.sin(T * 2.6 * st.ts + ph);
      arm(P, 'L', 0.78 + 0.05 * bo2, 0.14, 2.0 - 0.06 * bo2); arm(P, 'R', 0.5 - 0.04 * bo2, 0.12, 2.2);
      P.r('handL', -0.15); P.r('handR', -0.2);
      P.r('chest', 0.1, -0.3, 0); P.r('spine', 0.04); P.r('hips', 0, -0.12, 0); P.r('head', 0.06, 0.34, 0);
      P.r('legL', 0.22, 0.12, 0); P.r('legR', -0.16, 0.12, 0); P.r('knL', -0.12);
      stance(P, st, 1.3); P.hy += -0.03 * s + 0.012 * s * bo;
      break;
    }
    case 'swords': { // ready stance: blade low and out to the side, off hand forward in guard
      arm(P, 'R', 0.28 + 0.03 * br, 0.32, 0.5); P.r('handR', 0.1); P.r('weaponR', 0.55);
      arm(P, 'L', 0.55 + 0.03 * br, 0.2, 1.05); P.r('handL', -0.25);
      P.r('chest', 0.06, -0.22); P.r('hips', 0, -0.08, 0); P.r('head', 0.02, 0.24);
      P.r('legL', 0.16, 0.08, 0); P.r('legR', -0.12, 0.1, 0);
      stance(P, st, 1.2); P.hy -= 0.025 * s;
      break;
    }
    case 'gunner': { // weapon at low ready in both hands (or free hand on the hip), bladed stance, eyes downrange
      const sw = 0.03 * Math.sin(T * 0.9 + ph);
      arm(P, 'R', 0.32 + sw, 0.06, 0.98); P.r('armR', 0, -0.2, 0); P.r('handR', -0.15);
      if (c.cocky) onHip(P, 'L'); else { arm(P, 'L', 0.36 + sw, 0.02, 1.05); P.r('armL', 0, 0.72, 0); P.r('handL', -0.2); }
      P.r('chest', 0.03, -0.2); P.r('spine', 0, -0.06); P.r('hips', 0, -0.06, 0);
      P.r('head', 0.02, 0.26 + 0.05 * Math.sin(T * 0.9), 0.03);
      P.r('legL', 0, 0.06, 0.02); P.r('legR', -0.1, 0.06, -0.02); P.r('knL', -0.06);
      stance(P, st, 0.9);
      break;
    }
    case 'mage': { // floating, palms open at the waist, one hand higher, toes pointed
      const d1 = Math.sin(T * 1.3 + ph), d2 = Math.sin(T * 1.3 + ph + 1.3);
      arm(P, 'L', 0.48 + 0.06 * d1, 0.46, 1.1 + 0.08 * d2); arm(P, 'R', 0.3 + 0.06 * d2, 0.52, 0.7 + 0.08 * d1);
      P.r('handL', -0.5); P.r('handR', -0.4);
      P.r('chest', -0.06, 0.08, 0); P.r('head', -0.04, -0.06, 0.06);
      P.r('legL', 0.16, 0, 0.03); P.r('knL', -0.42); P.r('legR', -0.04, 0, -0.03); P.r('knR', -0.14);
      P.r('footL', -0.3); P.r('footR', -0.32);
      break;
    }
    case 'acrobat': { // light ready crouch, springy, hands loose in front
      crouch(P, 0.07, s);
      arm(P, 'L', 0.55, 0.2, 1.3); arm(P, 'R', 0.32, 0.26, 1.0); P.r('handL', -0.2); P.r('handR', -0.15);
      P.r('chest', 0.14, 0.14 + 0.1 * Math.sin(T * 1.1)); P.r('head', -0.06, -0.12);
      P.r('legL', 0.12); P.r('legR', -0.08);
      stance(P, st, 1);
      P.hy += 0.018 * s * Math.abs(Math.sin(T * 4.4 * st.ts));
      break;
    }
    case 'heavy': { // power stance: wide, arms carried off the lats, chest out, head forward
      P.r('chest', 0.06 + 0.035 * br); P.r('spine', 0.04); P.r('neck', 0.06); P.r('head', -0.1);
      arm(P, 'L', 0.2 + 0.02 * br, 0.36 + 0.03 * br, 0.62); arm(P, 'R', 0.16 + 0.02 * br, 0.38 + 0.03 * br, 0.7);
      P.r('handL', -0.12); P.r('handR', -0.12);
      stance(P, st, 1.35); P.hy -= 0.045 * s;
      break;
    }
    case 'flyer': { // power hover: chest out, chin up, fists clenched and held off the body (or on the hips), one knee drawn up
      const hv = Math.sin(T * 1.6 + ph);
      if (c.cocky) onHip(P, 'L'); else { arm(P, 'L', 0.2 + 0.03 * hv, 0.36, 0.95); P.r('handL', -0.2); }
      arm(P, 'R', 0.26 + 0.03 * hv, 0.34, 1.0); P.r('handR', -0.2); P.r('shL', 0, 0, 0.05); P.r('shR', 0, 0, -0.05);
      P.r('chest', -0.12, 0.06, 0.03 * Math.sin(T * 0.8)); P.r('spine', -0.04); P.r('head', -0.1, -0.1, 0);
      P.r('legL', 0.42 + 0.04 * hv, 0.1, 0.05); P.r('knL', -1.0 - 0.06 * hv); P.r('footL', -0.35);
      P.r('legR', -0.08, -0.06, -0.04); P.r('knR', -0.3 + 0.05 * hv); P.r('footR', -0.5);
      break;
    }
    default: arm(P, 'L', 0.06, 0.16, 0.32); arm(P, 'R', 0.06, 0.16, 0.36);
  }
}

// run cycle keys (8 per stride, Catmull-Rom): 0 contact (leg forward) → loading → mid-stance → push → toe-off →
// heel kick → knee drive → reach. thigh: +X forward, knee: −X bend, foot: absolute pitch of the sole (− = toes pointed)
// heel recovery folds the shin up under the hip (thigh near vertical) instead of flinging the foot out behind
const RUN_TH = [0.46, 0.22, -0.04, -0.38, -0.6, -0.16, 0.42, 0.74];
const RUN_KN = [-0.22, -0.55, -0.42, -0.24, -0.45, -1.72, -1.8, -0.9];
const RUN_FT = [0.12, 0, 0, -0.3, -0.72, -0.55, -0.28, 0.05];
const RUN_TH0 = RUN_TH.reduce((a, b) => a + b, 0) / RUN_TH.length;
function runClip(P, p, T, st, c) {
  const u = T / (st.runPeriod / st.ts), s = c.s, la = st.lamp, n = st.name;
  let legA = 0.85, armA = 0.7, el = 1.3;
  if (n === 'heavy') { legA = 0.7; armA = 0.5; el = 0.9; }
  if (n === 'mage') { legA = 0.3; armA = 0.15; el = 0.5; }
  if (n === 'acrobat') { legA = 0.95; armA = 0.8; }
  legA *= la; armA *= la;
  const kl = legA / 0.85, kk = Math.min(1.15, 0.35 + 0.65 * kl);
  const tL = cyc(u, RUN_TH) - RUN_TH0, tR = cyc(u + 0.5, RUN_TH) - RUN_TH0;
  const nL = cyc(u, RUN_KN), nR = cyc(u + 0.5, RUN_KN);
  P.r('legL', tL * kl); P.r('legR', tR * kl);
  P.r('knL', nL * kk); P.r('knR', nR * kk);
  P.r('footL', (cyc(u, RUN_FT) - tL * kl - nL * kk) * 0.85 * kk); P.r('footR', (cyc(u + 0.5, RUN_FT) - tR * kl - nR * kk) * 0.85 * kk);
  const sn = Math.max(-1, Math.min(1, (tL - tR) / 1.25)); // +1: left leg forward
  const cs = Math.cos(u * TAU * 2 - 0.4 * TAU); // 2× per stride: +1 at mid-stance (body lowest)
  // pelvis yaws with the forward leg and drops on the swing side, the chest counter-rotates, head stays stable
  P.r('hips', 0, -0.14 * sn * la, 0.04 * sn);
  P.r('chest', st.lean + st.slean + 0.025 * cs, 0.26 * sn * la, -0.035 * sn + c.bank * 0.25); P.r('spine', 0.12);
  P.r('head', -st.lean * 0.6 - 0.02 * cs, -0.13 * sn * la, 0.03 * sn - c.bank * 0.1);
  // arms swing against the legs, slightly out from the body, elbows pump harder on the forward swing, loose hands
  P.r('armL', -sn * armA - 0.05, 0, 0.14); P.r('armR', sn * armA - 0.05, 0, -0.14);
  P.r('elL', el + 0.4 * Math.max(0, -sn) * la); P.r('elR', el + 0.4 * Math.max(0, sn) * la);
  P.r('handL', -0.15); P.r('handR', -0.15);
  P.hy += (-0.03 - 0.03 * cs) * s * (n === 'mage' ? 0.3 : 1);
  switch (n) {
    case 'brawler': P.r('elL', 0.4); P.r('elR', 0.4); P.r('chest', 0.04); break;
    case 'swords': P.r('armR', -sn * armA * 0.5 - 0.3, 0, -0.2); P.r('elR', -0.6); P.r('weaponR', 0.4); break; // blade trailing
    case 'gunner': P.r('armR', 0.9 - sn * armA, 0, 0.05); P.r('elR', -0.6); P.r('head', 0, 0.1 * sn); break; // gun half-raised
    case 'mage': P.r('armL', -0.5, 0, 0.35); P.r('armR', -0.5, 0, -0.35); P.r('elL', -0.2); P.r('elR', -0.2); P.r('handL', -0.2); P.r('handR', -0.2); break; // arms trailing, glide
    case 'heavy': P.r('armL', 0, 0, 0.15); P.r('armR', 0, 0, -0.15); P.r('chest', 0, 0, 0.06 * sn); break;
    case 'acrobat': P.r('chest', 0.06); P.r('armL', -0.1); P.r('armR', -0.1); break; // ninja lean
  }
}

// hover (fly_idle): upright, legs dangling, gentle bob
function hoverClip(P, p, T, st, c) {
  const s = c.s, b = Math.sin(T * 2.1 + c.ph), w = Math.sin(T * 1.3 + c.ph * 0.5);
  P.r('legL', 0.14 + 0.05 * w); P.r('knL', -0.3 - 0.07 * w); P.r('legR', -0.04 - 0.05 * w); P.r('knR', -0.5 + 0.07 * w);
  P.r('footL', -0.45); P.r('footR', -0.55);
  P.r('chest', 0.04 + 0.02 * b, 0, 0.03 * w); P.r('spine', 0.02); P.r('head', -0.04, 0.09 * Math.sin(T * 0.5 + c.ph), 0);
  P.r('hips', 0, 0, 0.025 * w);
  if (st.name === 'mage') { P.r('armL', 0.3, 0, 0.55 + 0.04 * b); P.r('armR', 0.3, 0, -0.55 - 0.04 * b); P.r('elL', 0.3); P.r('elR', 0.3); P.r('handL', -0.4); P.r('handR', -0.4); }
  else if (st.name === 'flyer' || c.cocky) { onHip(P, 'L'); onHip(P, 'R'); } // fists on hips
  else if (st.name === 'brawler' || st.name === 'heavy') { P.r('armL', 0.5, 0, 0.12); P.r('elL', 1.7); P.r('armR', 0.4, 0, -0.12); P.r('elR', 1.8); }
  else { P.r('armL', 0.15 + 0.04 * b, 0, 0.32); P.r('armR', 0.15 + 0.04 * b, 0, -0.32); P.r('elL', 0.4); P.r('elR', 0.4); }
  P.hy += 0.05 * s * b;
}
// flight (fly_move): superhero flight pose, body near horizontal, banks into turns (c.bank, from root yaw rate)
function flightClip(P, p, T, st, c) {
  const s = c.s, b = Math.sin(T * 3 + c.ph), l = Math.sin(T * 2.4 + c.ph);
  P.r('hips', 1.32 + 0.03 * b, c.bank, 0.04 * Math.sin(T * 1.1)); // +Y twist = left side up once tilted, so a left turn (bank<0) dips the left
  P.r('chest', -0.14, 0, 0); P.r('spine', -0.05); P.r('neck', -0.48); P.r('head', -0.62);
  const mode = st.name === 'mage' ? 2 : c.flyArms;
  if (mode === 0) { // one fist forward, the other along the body
    P.r('armR', 2.85 + 0.04 * b, 0, -0.06); P.r('elR', 0.08); P.r('armL', -0.4, 0, 0.2); P.r('elL', 0.3);
  } else if (mode === 1) { // both fists forward
    P.r('armR', 2.8 + 0.03 * b, 0, -0.14); P.r('armL', 2.8 + 0.03 * b, 0, 0.14); P.r('elR', 0.1); P.r('elL', 0.1);
  } else { // arms swept back, streamlined
    P.r('armL', -0.5, 0, 0.26); P.r('armR', -0.5, 0, -0.26); P.r('elL', 0.15); P.r('elR', 0.15); P.r('handL', 0.4); P.r('handR', 0.4);
  }
  P.r('legL', -0.08 + 0.05 * l); P.r('knL', -0.15 - 0.05 * l); P.r('legR', -0.02 - 0.04 * l); P.r('knR', -0.55 + 0.06 * l);
  P.r('footL', -0.7); P.r('footR', -0.65);
  P.hy += 0.03 * s * b;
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
  const A = st.amp, W = 0.28, S = 0.4, H = 0.62, sp = spring(p, S);
  stance(P, st, 1.1); guardL(P, 1);
  // coil (shoulder back, hips loaded, dip) → hip-first snap → fist overshoots and springs back, lead hand chambers
  P.r('armR', K(p, 0, 0.35, W, -0.55 * A, S, 1.6, H, 1.5, 1, 0.8) + 0.22 * A * sp, 0, K(p, 0, 0, W, -0.22, S, 0.12, 1, 0));
  P.r('elR', K(p, 0, 2.0, W, 2.15, S, 0.06, H, 0.15, 1, 1.2) - 0.1 * sp);
  P.r('armL', K(p, 0, 0, W, 0.2, S, -0.5, H, -0.4, 1, 0)); P.r('elL', K(p, 0, 0, S, 0.15, 1, 0));
  P.r('chest', K(p, 0, 0, W, -0.06, S, 0.22 * A, H, 0.16, 1, 0.05), K(p, 0, 0, W, -0.55 * A, S, 0.62 * A, H, 0.52 * A, 1, 0.1) + 0.14 * A * sp, K(p, 0, 0, W, 0.05, S, -0.06, 1, 0));
  P.r('hips', 0, K(p, 0, 0, W, -0.2, S, 0.28, H, 0.22, 1, 0), 0);
  P.r('legR', K(p, 0, 0, W, -0.1, S, -0.4, 1, -0.1), K(p, 0, 0, W, 0.1, S, -0.25, 1, 0), 0); P.r('footR', K(p, 0, 0, S, -0.25, 1, 0));
  P.r('legL', K(p, 0, 0, S, 0.34, 1, 0.1)); P.r('knL', K(p, 0, 0, W, -0.15, S, -0.45, 1, -0.1));
  P.hy += K(p, 0, 0, W, -0.045, S, -0.07, 1, -0.02) * c.s;
  P.r('head', K(p, 0, 0, W, 0.06, S, 0.04, 1, 0), K(p, 0, 0, W, 0.32, S, -0.38, 1, 0), 0);
}
function kick(P, p, T, st, c) {
  const A = st.amp, W = 0.3, S = 0.45, H = 0.65, sp = spring(p, S);
  // knee chambers high, hips turn over, torso leans away as the leg snaps out (overshoot) and recoils
  P.r('legR', K(p, 0, 0, W, 0.95, S, 1.65 * A, H, 1.45, 1, 0.2) + 0.2 * A * sp, 0, K(p, 0, 0, S, -0.12, 1, 0));
  P.r('knR', K(p, 0, -0.2, W, -2.0, S, -0.05, H, -0.25, 1, -0.4));
  P.r('footR', K(p, 0, 0, S, -0.55, 1, 0));
  P.r('hips', 0, K(p, 0, 0, W, -0.15, S, 0.32, H, 0.25, 1, 0), K(p, 0, 0, S, 0.08, 1, 0));
  P.r('legL', K(p, 0, 0.05, W, 0.15, S, -0.1), K(p, 0, 0, W, -0.2, S, 0.4, H, 0.3, 1, 0), 0); P.r('knL', K(p, 0, -0.15, W, -0.38, S, -0.14, 1, -0.2));
  P.r('chest', K(p, 0, 0, W, 0.12, S, -0.34, H, -0.28, 1, 0), K(p, 0, 0, W, 0.25, S, -0.1, 1, 0), K(p, 0, 0, S, -0.12, 1, 0));
  P.r('head', K(p, 0, 0, S, 0.22, 1, 0), K(p, 0, 0, W, -0.2, S, 0.35, 1, 0), 0);
  P.r('armL', K(p, 0, 0.4, S, -0.35, 1, 0.3), 0, K(p, 0, 0.2, S, 0.95, 1, 0.3)); P.r('elL', K(p, 0, 1.5, S, 0.45, 1, 1.2));
  P.r('armR', K(p, 0, 0.4, W, 0.75, S, 0.55, 1, 0.3), 0, K(p, 0, -0.2, S, -0.75, 1, -0.2)); P.r('elR', K(p, 0, 1.5, W, 1.9, S, 1.4, 1, 1.2));
  P.hy += K(p, 0, 0, W, -0.05, S, 0.04, 1, 0) * c.s;
}
function slash(P, p, T, st, c) {
  const A = st.amp, W = 0.32, S = 0.44, H = 0.66, back = c.alt < 0, sp = spring(p, S); // alternate fore/backhand
  stance(P, st, 1.1);
  P.r('chest', 0, (back ? -0.15 : 0.15) * A * sp, 0); P.r('weaponR', 0.35 * sp);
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
  const A = st.amp, W = 0.3, S = 0.42, H = 0.66, sp = spring(p, S);
  P.r('armR', K(p, 0, 0.4, W, -0.35, S, 1.55, H, 1.5, 1, 0.7) + 0.15 * sp, 0, K(p, 0, 0, W, -0.2, S, 0.05, 1, 0));
  P.r('elR', K(p, 0, 1, W, 1.9, S, 0.0, H, 0.05, 1, 0.8));
  P.r('weaponR', K(p, 0, 0, W, 0.2, S, -0.2, 1, 0));
  P.r('armL', K(p, 0, 0.3, S, -0.6, 1, 0.2), 0, K(p, 0, 0.2, S, 0.5, 1, 0.2)); P.r('elL', K(p, 0, 1, S, 0.3, 1, 1));
  P.r('chest', K(p, 0, 0, W, -0.1, S, 0.3 * A, H, 0.28, 1, 0), K(p, 0, 0, W, -0.35, S, 0.35, 1, 0), 0);
  P.r('legR', K(p, 0, 0, W, 0.1, S, 0.75 * A, H, 0.7, 1, 0.1)); P.r('knR', K(p, 0, -0.1, S, -0.7, 1, -0.1));
  P.r('legL', K(p, 0, 0, S, -0.45 * A, 1, 0)); P.r('knL', K(p, 0, -0.1, S, -0.2, 1, -0.1));
  P.hy += K(p, 0, 0, W, -0.02, S, -0.12 * A, H, -0.1, 1, 0) * c.s;
}
function smash(P, p, T, st, c) {
  const A = st.amp, W = 0.38, S = 0.52, H = 0.72, sp = spring(p, S, 0.08, 0.24);
  const up = K(p, 0, 0.4, W, 2.85, S, 0.95, H, 0.9, 1, 0.5) - 0.25 * A * sp;
  P.r('spine', 0.12 * A * sp);
  P.r('armL', up, 0, K(p, 0, 0.1, W, 0.25, S, 0.1)); P.r('armR', up, 0, K(p, 0, -0.1, W, -0.25, S, -0.1));
  const el = K(p, 0, 1, W, 0.7, S, 0.15, 1, 0.6); P.r('elL', el); P.r('elR', el);
  P.r('chest', K(p, 0, 0, W, -0.35 * A, S, 0.55 * A, H, 0.5, 1, 0.1)); P.r('spine', K(p, 0, 0, W, -0.15, S, 0.25, 1, 0));
  P.r('head', K(p, 0, 0, W, -0.2, S, -0.15, 1, 0));
  P.hy += K(p, 0, 0, W, 0.06, S, -0.04, 1, 0) * c.s;
  const cr = K(p, 0, 0.02, W, 0.0, S, 0.15 * A, H, 0.15, 1, 0.04); crouch(P, cr, c.s);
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
  // the lead arm sweeps out and trails the turn, the other arm tucks in to the chest (no T-pose), body leans into the spin
  const out = K(p, 0, 0.3, W, 0.6, 0.35, 1.3, E, 1.25, 1, 0.3), sw = K(p, 0, 0.2, W, 0.9, 0.4, 0.5, E, 0.7, 1, 0.2);
  P.r('armR', sw, 0, -out); P.r('elR', K(p, 0, 1, 0.35, 0.15, E, 0.25, 1, 0.6));
  P.r('armL', K(p, 0, 0.3, W, 0.6, 0.35, 0.95, 1, 0.3), 0, K(p, 0, 0.1, 0.35, 0.35, E, 0.4, 1, 0.1)); P.r('elL', K(p, 0, 0.8, 0.35, 1.75, E, 1.6, 1, 0.6));
  P.r('chest', K(p, 0, 0, W, 0.2, 0.4, 0.22, E, 0.15, 1, 0), K(p, 0, 0, W, 0.35, 0.4, -0.25, E, -0.15, 1, 0), K(p, 0, 0, 0.35, -0.18, E, -0.12, 1, 0));
  P.r('head', K(p, 0, 0, 0.35, -0.1, 1, 0), K(p, 0, 0, W, -0.3, 0.4, 0.3, 1, 0), 0);
  P.r('weaponR', K(p, 0, 0, 0.35, 0.8, 1, 0));
  P.r('legL', K(p, 0.25, 0, 0.45, 0.15, E, 0.1, 1, 0), 0, K(p, 0.25, 0, 0.45, 0.32, E, 0.25, 1, 0)); P.r('knL', K(p, 0.25, 0, 0.45, -0.35, 1, 0));
  crouch(P, K(p, 0, 0.05, W, 0.16 * A, 0.4, 0.1, 1, 0.03), c.s);
  if (st.name === 'acrobat') {
    P.lift += arc(p, 0.28, 0.75) * 0.5 * c.s;
    const tk = arc(p, 0.3, 0.75); P.r('legR', 0.9 * tk); P.r('knR', -1.6 * tk); P.r('legL', 0.4 * tk); P.r('knL', -0.6 * tk);
  }
}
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
// directional hit: c.hitF (+1 blow from the front … −1 from behind), c.hitS (+1 from the hero's left … −1 right), c.hitK strength
function hitC(P, p, T, st, c) {
  const a = K(p, 0, 0, 0.16, 1, 0.5, 0.55, 1, 0) * c.hitK;
  const f = c.hitF, sd = c.hitS, fr = Math.max(0, f), bk = Math.max(0, -f);
  P.r('chest', (-0.42 * fr + 0.38 * bk) * a, 0.22 * a * c.alt * (1 - Math.abs(sd)) + 0.18 * sd * a, 0.34 * sd * a);
  P.r('spine', (-0.15 * fr + 0.12 * bk) * a);
  P.r('head', (-0.35 * fr - 0.28 * bk) * a, -0.2 * a * c.alt * (1 - Math.abs(sd)), 0.28 * sd * a); // whiplash
  P.r('hips', 0, 0, 0.12 * sd * a);
  P.r('armL', (0.5 * fr - 0.45 * bk) * a, 0, (0.45 + 0.35 * Math.max(0, -sd)) * a);
  P.r('armR', (0.4 * fr - 0.45 * bk) * a, 0, -(0.55 + 0.35 * Math.max(0, sd)) * a);
  P.r('elL', 0.8 * a); P.r('elR', 0.6 * a);
  P.r('legL', (0.15 * fr + 0.35 * bk) * a, 0, -0.12 * sd * a); P.r('knL', -0.3 * a);
  P.r('legR', (-0.2 * fr - 0.1 * bk) * a, 0, -0.12 * sd * a); P.r('knR', -0.25 * a);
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
      onHip(P, 'L'); onHip(P, 'R'); // fists on hips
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
    default: { // brawler / swords / gunner: proud chest, hop, then one of three hero poses (per hero)
      P.lift += hop * 0.35 * s;
      const up = K(p, 0, 0, 0.3, 1), w = c.wside;
      P.r('chest', -0.06 * up, 0, 0.05 * w * up); P.r('hips', 0, 0.06 * w * up, -0.06 * w * up);
      P.r('legL', 0.14 * Math.max(0, w) * up, 0, 0.06 * w * up); P.r('legR', 0.14 * Math.max(0, -w) * up, 0, 0.06 * w * up);
      P.r('knL', -0.3 * Math.max(0, w) * up); P.r('knR', -0.3 * Math.max(0, -w) * up);
      const v = st.name === 'swords' && c.poseV === 1 ? 0 : c.poseV;
      if (v === 1 && st.name === 'gunner') { // weapon rested on the shoulder, other hand on the hip
        P.r('armR', 1.9 * up, 0, -0.35 * up); P.r('elR', 2.35 * up); P.r('handR', 0.3 * up); onHip(P, 'L', up);
        P.r('chest', 0, 0.12 * up); P.r('head', 0.05 * up, -0.2 * up, -0.08 * up);
      } else if (v === 1) { // arms crossed, chin up
        armsCrossed(P, up);
        P.r('head', -0.06 * up, 0.12 * up, 0.06 * w * up);
      } else if (v === 2) { // weapon / fist thrust toward the camera, other hand on the hip
        P.r('armR', 1.45 * up, 0, -0.18 * up); P.r('elR', 0.12 * up); P.r('weaponR', st.name === 'swords' ? -0.4 * up : 0);
        onHip(P, 'L', up); P.r('chest', 0, 0.28 * up); P.r('head', 0, -0.18 * up);
      } else { // fist / blade raised to the sky, other hand on the hip
        const armX = st.name === 'gunner' ? 2.6 : 2.85, elX = st.name === 'gunner' ? 0.9 : 0.22;
        P.r('armR', armX * up, 0, -0.25 * up); P.r('elR', elX * up);
        P.r('weaponR', st.name === 'swords' ? -0.3 * up : 0);
        onHip(P, 'L', up);
        P.r('chest', 0, -0.15 * up); P.r('head', 0, 0.15 * up);
      }
      stance(P, st, 1.25);
    }
  }
}
function landingPose(P, p, land, crouchEnd, rise, st, c) { // superhero drop → three-point landing → rise into a power stance
  const s = c.s;
  const kneel = K(p, 0, 0.15, land, 0.15, land + 0.06, 1, crouchEnd, 0.92, rise, 0.0);
  P.r('legR', 1.45 * kneel); P.r('knR', -2.2 * kneel); P.r('footR', 0.75 * kneel); // front shin vertical, foot flat
  P.r('legL', -0.35 * kneel, 0, 0.1 * kneel); P.r('knL', -1.95 * kneel); P.r('footL', 0.8 * kneel);
  P.hy -= 0.5 * s * kneel;
  P.r('chest', 0.55 * kneel); P.r('spine', 0.2 * kneel); P.r('head', -0.45 * kneel);
  P.r('armR', 0.55 * kneel, 0, -0.15 * kneel); P.r('elR', 0.2 * kneel); // knuckles to the ground
  P.r('armL', -0.5 * kneel, 0, 0.75 * kneel); P.r('elL', 0.25 * kneel);
  // airborne: one knee drawn up, the other leg reaching down, arms flared up and out, eyes on the landing spot
  const fall = K(p, 0, 1, land * 0.85, 1, land, 0);
  P.r('legR', 0.55 * fall); P.r('knR', -1.1 * fall); P.r('footR', -0.2 * fall);
  P.r('legL', 0.12 * fall, 0, 0.08 * fall); P.r('knL', -0.35 * fall); P.r('footL', -0.35 * fall);
  P.r('armL', 0.35 * fall, 0, 1.0 * fall); P.r('armR', 0.35 * fall, 0, -1.0 * fall); P.r('elL', 0.55 * fall); P.r('elR', 0.55 * fall);
  P.r('chest', -0.08 * fall); P.r('head', 0.25 * fall);
  // rise: chest up, chin up, fists clenched and held off the body, feet planted apart (never a limp rest pose)
  const proud = K(p, crouchEnd, 0, rise, 1);
  P.r('chest', -0.12 * proud); P.r('head', -0.1 * proud); P.r('spine', -0.03 * proud);
  P.r('armL', 0.12 * proud, 0, 0.3 * proud); P.r('armR', 0.12 * proud, 0, -0.3 * proud); P.r('elL', 0.55 * proud); P.r('elR', 0.55 * proud);
  P.r('legL', 0.06 * proud, 0.12 * proud, 0.09 * proud); P.r('legR', -0.04 * proud, -0.12 * proud, -0.09 * proud);
  P.r('knL', -0.12 * proud); P.r('knR', -0.12 * proud);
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

// ---------- v2 clips ----------
const heavyKind = (st) => (st.name === 'swords' ? 'blade' : st.name === 'heavy' ? 'hammer' : st.name === 'gunner' || st.name === 'mage' ? 'blast' : 'fist');

// charged heavy attack: long anticipation with a trembling hold, explosive strike, step-in, big follow-through
function heavyA(P, p, T, st, c) {
  const A = st.amp, W = 0.5, S = 0.62, H = 0.8, s = c.s, sp = spring(p, S, 0.07, 0.22);
  P.r('chest', 0.06 * A * sp, 0.16 * A * sp, 0); P.r('armR', 0.18 * A * sp); P.r('armL', 0.12 * A * sp);
  const trem = p > 0.25 && p < W ? 0.03 * A * ((p - 0.25) / (W - 0.25)) : 0;
  const t1 = shakeN(T, 52, 1) * trem, t2 = shakeN(T, 47, 3) * trem;
  crouch(P, K(p, 0, 0.02, 0.3, 0.11 * A, W, 0.13 * A, S, 0.05, H, 0.08, 1, 0.02), s);
  stance(P, st, 1.3);
  switch (heavyKind(st)) {
    case 'fist': { // haymaker
      P.r('chest', K(p, 0, 0, W, 0.05, S, 0.3 * A, H, 0.25, 1, 0.05) + t1, K(p, 0, 0, 0.3, -0.75 * A, W, -0.85 * A, S, 0.75 * A, H, 0.7 * A, 1, 0.1) + t2, 0);
      P.r('hips', 0, K(p, 0, 0, W, -0.3, S, 0.35, 1, 0), 0);
      P.r('armR', K(p, 0, 0.4, 0.3, -0.7, W, -0.8, S, 1.6, H, 1.55, 1, 0.6), 0, K(p, 0, 0, 0.3, -0.35, W, -0.4, S, 0.1, 1, 0));
      P.r('elR', K(p, 0, 1.8, 0.3, 2.2, W, 2.3, S, 0.05, H, 0.1, 1, 1.0));
      P.r('armL', K(p, 0, 0.5, 0.3, 1.3, W, 1.35, S, -0.4, H, -0.3, 1, 0.4), 0, K(p, 0, 0.1, 0.3, -0.1, S, 0.5, 1, 0.15));
      P.r('elL', K(p, 0, 1.8, 0.3, 1.2, S, 1.9, 1, 1.7));
      break;
    }
    case 'blade': { // two-handed overhead chop
      const up = K(p, 0, 0.5, 0.3, 2.7, W, 2.95, S, 0.55, H, 0.4, 1, 0.5);
      P.r('armR', up + t1, 0, K(p, 0, -0.1, W, 0.25, S, 0.1, 1, -0.05)); P.r('armL', up * 0.92 + t1, 0, K(p, 0, 0.1, W, -0.3, S, -0.2, 1, 0.15));
      P.r('elR', K(p, 0, 0.6, W, 0.9, S, 0.1, 1, 0.5)); P.r('elL', K(p, 0, 0.5, W, 1.1, S, 0.3, 1, 0.5));
      P.r('weaponR', K(p, 0, 0.3, W, -0.9, S, 0.8, H, 0.7, 1, 0.3));
      P.r('chest', K(p, 0, 0, W, -0.4 * A, S, 0.6 * A, H, 0.55, 1, 0.05) + t2, K(p, 0, 0, W, -0.2, S, 0.15, 1, 0), 0);
      P.r('spine', K(p, 0, 0, W, -0.15, S, 0.3, 1, 0));
      break;
    }
    case 'hammer': { // double-fist pound with a small hop
      P.lift += arc(p, 0.32, S) * 0.18 * s * A;
      const up = K(p, 0, 0.4, 0.3, 2.9, W, 3.05, S, 0.7, H, 0.65, 1, 0.4);
      P.r('armL', up + t1, 0, K(p, 0, 0.1, W, -0.15, S, 0.2, 1, 0.1)); P.r('armR', up + t1, 0, K(p, 0, -0.1, W, 0.15, S, -0.2, 1, -0.1));
      const el = K(p, 0, 1, W, 0.6, S, 0.1, 1, 0.6); P.r('elL', el); P.r('elR', el);
      P.r('chest', K(p, 0, 0, W, -0.5 * A, S, 0.8 * A, H, 0.75, 1, 0.1) + t2); P.r('spine', K(p, 0, 0, W, -0.2, S, 0.35, 1, 0));
      P.r('head', K(p, 0, 0, W, -0.3, S, -0.2, 1, 0));
      break;
    }
    default: { // blast: palms drawn to the hip, then pushed forward
      const arm = K(p, 0, 0.4, 0.3, -0.3, W, -0.35, S, 1.5, H, 1.5, 1, 0.6);
      P.r('armR', arm + t1, 0, K(p, 0, 0, W, -0.3, S, 0.12, 1, 0)); P.r('armL', arm + t1, 0, K(p, 0, 0, W, 0.3, S, -0.12, 1, 0));
      const el = K(p, 0, 1, 0.3, 1.9, W, 2.0, S, 0.05, H, 0.1, 1, 0.7); P.r('elR', el); P.r('elL', el);
      P.r('handR', K(p, 0, 0, S, -1.1, H, -1, 1, 0)); P.r('handL', K(p, 0, 0, S, -1.1, H, -1, 1, 0));
      P.r('chest', K(p, 0, 0, W, -0.1, S, 0.35 * A, H, 0.3, 1, 0) + t2, K(p, 0, 0, W, -0.5, S, 0.1, 1, 0), 0);
    }
  }
  P.r('legL', K(p, 0, 0, W, -0.1, S, 0.6 * A, H, 0.55, 1, 0.08)); P.r('knL', K(p, 0, 0, S, -0.7, H, -0.6, 1, -0.05));
  P.r('legR', K(p, 0, 0, W, 0.15, S, -0.45 * A, H, -0.4, 1, 0)); P.r('knR', K(p, 0, -0.1, W, -0.5, S, -0.15, 1, -0.05));
  P.r('head', 0, K(p, 0, 0, W, 0.35, S, -0.3, 1, 0), 0);
}
// air attack: legs tucked, downward swipe (gunner fires down, acrobat flip-kicks). Height comes from the mover.
function airA(P, p, T, st, c) {
  const A = st.amp, W = 0.3, S = 0.45, H = 0.7;
  const tuck = 0.75 + 0.15 * Math.sin(T * 3);
  P.r('legL', 0.9 * tuck); P.r('knL', -1.5 * tuck); P.r('legR', 0.4 * tuck); P.r('knR', -1.0 * tuck); P.r('footL', 0.3); P.r('footR', 0.3);
  if (st.name === 'gunner') {
    const rec = K(p, 0, 0, W, 0, S, 0.35 * A, H, 0.05, 1, 0);
    P.r('armR', K(p, 0, 1.0, W, 1.2, 1, 1.1) + rec, 0, 0.05); P.r('elR', 0.05 + rec * 0.5); P.r('armL', 1.0, 0, -0.3); P.r('elL', 0.8);
    P.r('chest', K(p, 0, 0.2, W, 0.45, 1, 0.3) - rec * 0.3); P.r('head', 0.3);
  } else if (st.name === 'acrobat') {
    P.r('hips', wrap(TAU * smooth((p - 0.1) / 0.6)), 0, 0);
    P.r('legR', K(p, 0, 0.5, W, -0.4, S, 1.9 * A, H, 1.6, 1, 0.5)); P.r('knR', K(p, 0, -1.4, W, -1.6, S, -0.05, H, -0.3, 1, -1));
    P.r('armL', 0.4, 0, 0.9); P.r('armR', 0.4, 0, -0.9);
  } else {
    P.r('armR', K(p, 0, 0.6, W, 2.8 * Math.min(A, 1.1), S, 0.5, H, 0.35, 1, 0.6), 0, K(p, 0, -0.2, W, -0.5, S, 0.35, 1, -0.1));
    P.r('elR', K(p, 0, 0.9, W, 0.6, S, 0.1, 1, 0.6));
    P.r('armL', K(p, 0, 0.5, W, 1.6, S, 0.2, 1, 0.4), 0, K(p, 0, 0.3, S, 0.6, 1, 0.3)); P.r('elL', K(p, 0, 1.2, W, 0.8, S, 0.6, 1, 1));
    P.r('weaponR', K(p, 0, 0, W, -0.6, S, 0.7, 1, 0.2));
    P.r('chest', K(p, 0, 0.1, W, -0.35 * A, S, 0.65 * A, H, 0.55, 1, 0.2), K(p, 0, 0, W, -0.3, S, 0.35, 1, 0), 0);
    P.r('spine', K(p, 0, 0, W, -0.1, S, 0.25, 1, 0.1)); P.r('head', K(p, 0, 0.1, S, 0.2, 1, 0.1));
  }
}
// jump rise / apex: asymmetric tuck, arms out for balance
function airIdleC(P, p, T, st, c) {
  const w = T * 4.2, sn = Math.sin(w), cs = Math.cos(w * 0.7);
  P.r('legL', 0.75 + 0.08 * sn); P.r('knL', -1.25 - 0.1 * sn); P.r('legR', 0.25 - 0.06 * sn); P.r('knR', -0.7 + 0.08 * sn);
  P.r('footL', 0.35); P.r('footR', 0.25);
  P.r('armL', 0.55 + 0.08 * cs, 0, 0.55 + 0.06 * sn); P.r('armR', 0.45 - 0.08 * cs, 0, -(0.6 + 0.06 * sn)); P.r('elL', 0.7); P.r('elR', 0.8);
  P.r('chest', 0.12 + 0.02 * sn); P.r('head', -0.08);
}
// falling: arms up and out, legs reaching for the ground, small flail
function fallC(P, p, T, st, c) {
  const w = T * 6, a = Math.sin(w), b = Math.sin(w * 1.3 + 1);
  P.r('armL', 0.9 + 0.12 * a, 0, 1.15 + 0.1 * b); P.r('armR', 0.9 - 0.12 * b, 0, -(1.15 + 0.1 * a)); P.r('elL', 0.5 + 0.15 * b); P.r('elR', 0.5 + 0.15 * a);
  P.r('legL', 0.25 + 0.1 * a); P.r('knL', -0.45 - 0.1 * a); P.r('legR', -0.1 + 0.1 * b); P.r('knR', -0.3 - 0.1 * b); P.r('footL', -0.25); P.r('footR', -0.2);
  P.r('chest', -0.15 + 0.03 * a); P.r('spine', -0.05); P.r('head', 0.3);
}
function blockC(P, p, T, st, c) { // held guard
  const s = c.s, b = Math.sin(T * 2.6);
  stance(P, st, 1.5); crouch(P, st.name === 'heavy' ? 0.12 : 0.09, s);
  P.r('chest', 0.18 + 0.015 * b); P.r('head', 0.12); P.r('spine', 0.05);
  switch (st.name) {
    case 'swords': // blade held across the body
      P.r('armR', 1.15, 0, 0.35); P.r('elR', 1.2); P.r('weaponR', -0.9); P.r('armL', 0.9, 0, -0.1); P.r('elL', 1.6); break;
    case 'mage': // palms out, barrier
      P.r('armL', 1.35, 0, -0.12); P.r('armR', 1.35, 0, 0.12); P.r('elL', 0.25); P.r('elR', 0.25); P.r('handL', -1.1); P.r('handR', -1.1); break;
    case 'gunner': // forearm guard, weapon tucked
      P.r('armL', 1.25, 0, -0.3); P.r('elL', 1.75); P.r('armR', 0.8, 0, 0.1); P.r('elR', 1.7); break;
    default: // forearms crossed in front of the face
      P.r('armL', 1.2, 0, -0.3); P.r('elL', 1.75); P.r('armR', 1.3, 0, 0.3); P.r('elR', 1.6);
  }
}
function parryC(P, p, T, st, c) { // guard sweeps the blow aside
  const A = st.amp, s = c.s;
  stance(P, st, 1.3); crouch(P, K(p, 0, 0.09, 0.25, 0.04, 1, 0.07), s);
  const sw = K(p, 0, 0, 0.12, 0.2, 0.28, 1, 0.55, 0.9, 1, 0.3);
  P.r('armR', 1.3 - 0.3 * sw, 0, 0.3 - 1.4 * sw * A); P.r('elR', 1.6 - 1.2 * sw);
  P.r('armL', 1.2 - 0.6 * sw, 0, -0.3 + 0.8 * sw); P.r('elL', 1.75 - 0.6 * sw);
  P.r('chest', 0.15 - 0.25 * sw, -0.5 * sw * A, 0); P.r('head', 0.1 - 0.15 * sw, 0.25 * sw, 0);
  P.r('legR', -0.25 * sw); P.r('knR', -0.2 * sw); P.r('weaponR', -0.5 * sw);
}
function guardHitC(P, p, T, st, c) { // blocked blow: guard + jolt back
  blockC(P, p, T, st, c);
  const j = K(p, 0, 0, 0.12, 1, 0.45, 0.4, 1, 0) * c.hitK;
  P.r('chest', -0.32 * j, 0, 0.1 * c.hitS * j); P.r('spine', -0.1 * j); P.r('head', -0.2 * j);
  P.r('armL', 0.2 * j); P.r('armR', 0.2 * j); P.r('legL', -0.2 * j); P.r('knL', -0.15 * j);
  P.hy -= 0.03 * j * c.s;
}
function tpOutC(P, p, T, st, c) { // compress, then spin up and out (rig is hidden by the battle right after)
  const s = c.s, up = K(p, 0.35, 0, 0.7, 1);
  crouch(P, K(p, 0, 0, 0.35, 0.22, 0.6, 0.0, 1, 0), s);
  P.r('hips', 0, wrap(TAU * smooth((p - 0.4) / 0.6)), 0);
  P.r('armL', K(p, 0, 0.2, 0.35, 0.9, 0.7, 2.9, 1, 2.9), 0, K(p, 0, 0.2, 0.35, -0.45, 0.7, 0.25, 1, 0.25)); P.r('elL', K(p, 0, 0.4, 0.35, 2.1, 0.7, 0.1));
  P.r('armR', K(p, 0, 0.2, 0.35, 0.9, 0.7, 2.9, 1, 2.9), 0, K(p, 0, -0.2, 0.35, 0.45, 0.7, -0.25, 1, -0.25)); P.r('elR', K(p, 0, 0.4, 0.35, 2.1, 0.7, 0.1));
  P.r('chest', K(p, 0, 0, 0.35, 0.35, 0.7, -0.25)); P.r('head', K(p, 0, 0, 0.35, 0.2, 0.7, -0.3));
  P.r('legL', -0.1 * up); P.r('legR', -0.1 * up); P.r('footL', -0.6 * up); P.r('footR', -0.6 * up);
  P.lift += up * 0.35 * s;
}
function tpInC(P, p, T, st, c) { // reappear mid-spin, drop into a low crouch, rise into guard
  const s = c.s;
  P.r('hips', 0, wrap(-0.9 * (1 - smooth(p / 0.3))), 0);
  crouch(P, K(p, 0, 0.05, 0.22, 0.3, 0.5, 0.26, 1, 0.0), s);
  P.lift += (1 - smooth(p / 0.2)) * 0.25 * s;
  P.r('armR', K(p, 0, 2.4, 0.22, 0.5, 0.5, 0.55, 1, 0.4), 0, K(p, 0, -0.2, 0.22, -0.15, 1, -0.1)); P.r('elR', K(p, 0, 0.2, 0.22, 0.3, 1, 0.6));
  P.r('armL', K(p, 0, 2.2, 0.22, -0.4, 0.5, -0.3, 1, 0.5), 0, K(p, 0, 0.3, 0.22, 0.8, 0.5, 0.7, 1, 0.15)); P.r('elL', K(p, 0, 0.2, 0.22, 0.3, 1, 1.6));
  P.r('chest', K(p, 0, -0.2, 0.22, 0.5, 0.5, 0.45, 1, 0.05)); P.r('head', K(p, 0, 0.1, 0.22, -0.35, 1, 0));
  stance(P, st, 1.2);
}
function beamHoldC(P, p, T, st, c) { // sustained beam: arms locked forward, braced, trembling
  const A = st.amp, s = c.s, tr = 0.028 * A, pul = Math.sin(T * 9) * 0.5 + 0.5;
  P.r('armL', 1.5 + shakeN(T, 57, 1) * tr, 0, -0.12); P.r('armR', 1.5 + shakeN(T, 53, 2) * tr, 0, 0.12);
  P.r('elL', 0.05); P.r('elR', 0.05); P.r('handL', -1.05); P.r('handR', -1.05);
  if (st.name === 'gunner') { P.r('armL', -0.25, 0, -0.23); P.r('elL', 0.85); P.r('handL', 1.05); P.r('handR', 1.05); } // two-hand weapon grip
  P.r('chest', 0.26 + shakeN(T, 41, 4) * tr + 0.02 * pul); P.r('head', -0.15); P.r('spine', 0.05);
  P.r('legL', 0.5, 0, 0.12); P.r('knL', -0.55); P.r('legR', -0.55, 0, -0.12); P.r('knR', -0.12); P.r('footR', 0.3);
  P.hy -= (0.1 + 0.01 * pul) * s;
}
function chargeLoopC(P, p, T, st, c) { // powering up: crouched, fists clenched, trembling, pulsing
  const A = st.amp, s = c.s, pulse = 0.5 + 0.5 * Math.sin(T * 7), tr = 0.035 * A * (0.6 + 0.4 * pulse);
  crouch(P, 0.2 * A + 0.03 * pulse, s); stance(P, st, 1.6);
  P.r('chest', 0.42 + shakeN(T, 55, 0) * tr, shakeN(T, 61, 3) * tr, shakeN(T, 49, 5) * tr); P.r('spine', 0.1);
  P.r('head', 0.28 + 0.05 * Math.sin(T * 1.7));
  if (st.name === 'mage') { P.r('armL', 0.9, 0, -0.1); P.r('armR', 0.9, 0, 0.1); P.r('elL', 1.5); P.r('elR', 1.5); P.r('handL', -0.6); P.r('handR', -0.6); }
  else { P.r('armL', 0.15, 0, 0.45 + 0.05 * pulse); P.r('armR', 0.15, 0, -(0.45 + 0.05 * pulse)); P.r('elL', 1.7); P.r('elR', 1.7); }
}
function teamPoseC(P, p, T, st, c) { // heroic line-up pose (variant per hero)
  const s = c.s, up = K(p, 0, 0, 0.3, 1);
  crouch(P, K(p, 0, 0.2, 0.28, 0.0, 1, 0), s);
  stance(P, st, 1.4);
  P.r('chest', -0.1 * up, 0.15 * up); P.r('head', -0.12 * up);
  switch (c.poseV) {
    case 0: // point at the enemy, other fist on hip
      P.r('armR', K(p, 0, 0.3, 0.32, 1.55, 1, 1.5), 0, -0.05); P.r('elR', 0.05); onHip(P, 'L', up); break;
    case 1: // arms crossed
      armsCrossed(P, up); P.r('chest', -0.06 * up); break;
    default: // fist raised high
      P.r('armR', 2.9 * up, 0, -0.15 * up); P.r('elR', 0.15 * up); P.r('armL', 0.3 * up, 0, 0.3 * up); P.r('elL', 0.6 * up);
  }
}
function tauntC(P, p, T, st, c) { // beckon / shrug / chest thump (variant per hero; heavy always thumps)
  const s = c.s, on = K(p, 0, 0, 0.18, 1, 0.82, 1, 1, 0), v = st.name === 'heavy' ? 2 : c.tauntV;
  stance(P, st, 1.1); P.r('chest', -0.12 * on, 0.2 * on); P.r('head', -0.08 * on, 0, 0.18 * on);
  if (v === 0) {
    const fl = Math.sin(T * 10);
    P.r('armR', 1.3 * on, 0, -0.25 * on); P.r('elR', (0.75 + 0.25 * fl) * on); P.r('handR', (-0.6 + 0.5 * fl) * on);
    onHip(P, 'L', on);
  } else if (v === 1) {
    P.r('armL', 0.6 * on, 0, 0.9 * on); P.r('armR', 0.6 * on, 0, -0.9 * on); P.r('elL', 0.9 * on); P.r('elR', 0.9 * on);
    P.r('handL', 0.5 * on); P.r('handR', 0.5 * on); P.r('head', 0, 0.25 * Math.sin(T * 6) * on, 0);
  } else {
    const tl = Math.max(0, Math.sin(T * 9)), tr = Math.max(0, Math.sin(T * 9 + PI));
    P.r('armL', (0.55 + 0.35 * tl) * on, 0, -0.1 * on); P.r('elL', (2.0 + 0.2 * tl) * on);
    P.r('armR', (0.55 + 0.35 * tr) * on, 0, 0.1 * on); P.r('elR', (2.0 + 0.2 * tr) * on);
    P.r('chest', -0.06 * (tl + tr) * on); P.hy -= 0.02 * s * on;
  }
}
function finisherC(P, p, T, st, c) { // gather → small leap → huge slam (or two-palm blast) → hold → rise
  const A = st.amp, s = c.s, G = 0.45, J = 0.6, S = 0.7, H = 0.86;
  const trem = p > 0.12 && p < G ? 0.04 * A * ((p - 0.12) / (G - 0.12)) : 0, t1 = shakeN(T, 51, 1) * trem, t2 = shakeN(T, 44, 2) * trem;
  crouch(P, K(p, 0, 0, 0.15, 0.25 * A, G, 0.3, J, 0.0, S, 0.0, S + 0.04, 0.42 * A, H, 0.38, 1, 0.04), s);
  P.lift += arc(p, G, S + 0.02) * 0.9 * s * A;
  if (heavyKind(st) === 'blast') {
    const arm = K(p, 0, 0.4, 0.15, -0.4, G, -0.45, J, -0.45, S, 1.55, H, 1.5, 1, 0.5);
    P.r('armL', arm + t1, 0, K(p, 0, 0, G, 0.3, S, -0.12, 1, 0)); P.r('armR', arm + t1, 0, K(p, 0, 0, G, -0.3, S, 0.12, 1, 0));
    const el = K(p, 0, 1, G, 2.0, J, 2.0, S, 0.02, H, 0.05, 1, 0.6); P.r('elL', el); P.r('elR', el);
    P.r('handL', K(p, 0, 0, J, 0, S, -1.1, H, -1, 1, 0)); P.r('handR', K(p, 0, 0, J, 0, S, -1.1, H, -1, 1, 0));
    P.r('chest', K(p, 0, 0, 0.15, 0.3, G, -0.1, S, 0.4 * A, H, 0.35, 1, 0.05) + t2, K(p, 0, 0, G, -0.55, S, 0.1, 1, 0), 0);
  } else {
    const up = K(p, 0, 0.3, 0.15, -0.2, G, 2.95, J, 3.0, S, 0.8, H, 0.7, 1, 0.4);
    P.r('armL', up + t1, 0, K(p, 0, 0.1, G, 0.2, S, 0.35, 1, 0.1)); P.r('armR', up + t1, 0, K(p, 0, -0.1, G, -0.2, S, -0.35, 1, -0.1));
    const el = K(p, 0, 1, G, 0.3, S, 0.1, 1, 0.6); P.r('elL', el); P.r('elR', el);
    P.r('weaponR', K(p, 0, 0, G, -1.0, S, 1.0, H, 0.8, 1, 0.2));
    P.r('chest', K(p, 0, 0, 0.15, 0.4, G, -0.45, J, -0.5, S, 0.95 * A, H, 0.85, 1, 0.1) + t2); P.r('spine', K(p, 0, 0, G, -0.2, S, 0.35, 1, 0));
  }
  P.r('head', K(p, 0, 0, 0.15, 0.3, G, -0.5, S, -0.35, 1, 0));
  P.r('legL', K(p, 0.4, 0, S, 0.8, H, 0.75, 1, 0.05)); P.r('knL', K(p, 0.4, 0, S, -1.3, H, -1.2, 1, 0));
  P.r('legR', K(p, 0.4, 0, S, -0.35, H, -0.3, 1, 0)); P.r('knR', K(p, 0.4, 0, S, -1.1, H, -1.0, 1, 0));
  stance(P, st, 1.4);
}
function assistInC(P, p, T, st, c) { // drops in from above, lands, sweeps the arm toward the fight
  const land = 0.3;
  P.lift += p < land ? 2.4 * c.s * (1 - (p / land) * (p / land)) : 0;
  landingPose(P, p, land, 0.5, 0.82, st, c);
  const sw = K(p, 0.5, 0, 0.72, 1, 1, 0.6);
  P.r('armR', 1.4 * sw, 0, -0.2 * sw); P.r('elR', 0.1 * sw); P.r('chest', 0, 0.25 * sw);
}
function assistOutC(P, p, T, st, c) { // crouch, salute and leap away
  const s = c.s, up = K(p, 0.35, 0, 0.65, 1);
  crouch(P, K(p, 0, 0, 0.35, 0.28, 0.6, 0.0, 1, 0), s);
  P.lift += smooth((p - 0.45) / 0.55) * 1.8 * s;
  P.r('armR', K(p, 0, 0.3, 0.35, -0.3, 0.65, 2.9, 1, 2.9), 0, -0.15); P.r('elR', K(p, 0, 0.5, 0.35, 0.6, 0.65, 0.05));
  P.r('armL', K(p, 0, 0.2, 0.35, -0.5, 0.65, 0.2), 0, K(p, 0, 0.1, 0.65, 0.4)); P.r('elL', 0.3);
  P.r('chest', K(p, 0, 0, 0.35, 0.35, 0.65, -0.2)); P.r('head', K(p, 0, 0, 0.35, -0.2, 0.65, -0.35));
  P.r('legL', 0.3 * up); P.r('knL', -0.8 * up); P.r('footL', -0.4 * up); P.r('footR', -0.5 * up);
}
function launchHitC(P, p, T, st, c) { // knocked up: back arched, limbs flung, flailing
  const a = K(p, 0, 0, 0.1, 1, 0.7, 0.85, 1, 0.6), w = T * 7, f = Math.sin(w), g = Math.sin(w * 1.2 + 2);
  P.r('hips', -0.45 * a, 0, (0.08 * f + 0.3 * c.hitS) * a);
  P.r('chest', -0.5 * a); P.r('spine', -0.15 * a); P.r('neck', -0.2 * a); P.r('head', -0.4 * a);
  P.r('armL', (1.9 + 0.2 * f) * a, 0, (0.9 + 0.15 * g) * a); P.r('armR', (1.7 + 0.2 * g) * a, 0, -(1.0 + 0.15 * f) * a);
  P.r('elL', 0.5 * a); P.r('elR', 0.6 * a);
  P.r('legL', (0.35 + 0.12 * g) * a); P.r('knL', (-0.9 - 0.15 * f) * a); P.r('legR', (0.1 + 0.1 * f) * a); P.r('knR', -0.6 * a);
  P.r('footL', -0.4 * a); P.r('footR', -0.4 * a);
}
function landHeavyC(P, p, T, st, c) { // impact crouch, knuckles to the ground, absorb, rise
  const s = c.s, k = K(p, 0, 0.6, 0.06, 1, 0.4, 0.9, 0.9, 0.15, 1, 0), im = p < 0.18 ? (0.18 - p) / 0.18 : 0;
  crouch(P, 0.42 * k, s);
  P.r('chest', 0.6 * k + shakeN(T, 70, 1) * 0.05 * im); P.r('spine', 0.2 * k); P.r('head', -0.4 * k);
  P.r('armR', 0.6 * k, 0, -0.2 * k); P.r('elR', 0.25 * k); P.r('armL', -0.35 * k, 0, 0.85 * k); P.r('elL', 0.3 * k);
  P.r('legL', 0.35 * k, 0, 0.18 * k); P.r('legR', -0.1 * k, 0, -0.2 * k);
}

// ---------- clip table ----------
// dur: seconds at style ts=1 · hitAt: default onHit fraction · loop: default loop · hold: freeze last frame
// rec: fraction where the clip starts blending back to its base state · mirror: alternate sides on repeated plays
// floatMul: how much the style's hover/float applies · loco: locomotion layer family ('ground' | 'hover')
// sustain: held state, always loops until another clip plays · resume: return to a held 'block' after the clip
// air: no foot planting (airborne / rolling / lying clips)
const CLIPS = {
  idle: { dur: 2.4, hitAt: 0.5, loop: true, loco: 'ground' },
  run: { dur: 0.62, hitAt: 0.5, loop: true, loco: 'ground' },
  fly: { dur: 1.0, hitAt: 0.5, loop: true, loco: 'ground', air: true },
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
  dead: { dur: 1.2, hitAt: 0.55, fn: deadC, hold: true, floatMul: 0, air: true },
  victory: { dur: 1.6, hitAt: 0.3, fn: victoryC, hold: true },
  intro: { dur: 1.4, hitAt: 0.28, fn: introC, rec: 0.9, floatMul: 0 },
  switch_in: { dur: 0.7, hitAt: 0.32, fn: switchC, rec: 0.86, floatMul: 0 },
  dodge: { dur: 0.45, hitAt: 0.5, fn: dodgeC, rec: 0.8, floatMul: 0.4, air: true },
  // ---- v2 ----
  attack_heavy: { dur: 0.95, hitAt: 0.58, fn: heavyA, rec: 0.8 },
  attack_air: { dur: 0.5, hitAt: 0.45, fn: airA, rec: 0.72, floatMul: 0, air: true },
  air_idle: { dur: 1.1, hitAt: 0.5, fn: airIdleC, loop: true, sustain: true, floatMul: 0, air: true },
  fall: { dur: 0.9, hitAt: 0.5, fn: fallC, loop: true, sustain: true, floatMul: 0, air: true },
  fly_idle: { dur: 2.0, hitAt: 0.5, loop: true, loco: 'hover', floatMul: 0, air: true },
  fly_move: { dur: 1.0, hitAt: 0.5, loop: true, loco: 'hover', floatMul: 0, air: true },
  block: { dur: 1.4, hitAt: 0.5, fn: blockC, loop: true, sustain: true, floatMul: 0.3 },
  parry: { dur: 0.42, hitAt: 0.25, fn: parryC, rec: 0.62, resume: true },
  guard_hit: { dur: 0.32, hitAt: 0.15, fn: guardHitC, rec: 0.6 },
  teleport_out: { dur: 0.36, hitAt: 0.75, fn: tpOutC, rec: 0.95, floatMul: 0, air: true },
  teleport_in: { dur: 0.48, hitAt: 0.2, fn: tpInC, rec: 0.72, floatMul: 0.5 },
  beam_hold: { dur: 0.8, hitAt: 0.5, fn: beamHoldC, loop: true, sustain: true },
  charge_loop: { dur: 1.0, hitAt: 0.5, fn: chargeLoopC, loop: true, sustain: true, floatMul: 0.3 },
  team_pose: { dur: 1.6, hitAt: 0.35, fn: teamPoseC, rec: 0.9 },
  taunt: { dur: 1.5, hitAt: 0.45, fn: tauntC, rec: 0.85 },
  finisher: { dur: 1.5, hitAt: 0.68, fn: finisherC, rec: 0.88, floatMul: 0.3 },
  assist_in: { dur: 0.85, hitAt: 0.36, fn: assistInC, rec: 0.86, floatMul: 0 },
  assist_out: { dur: 0.5, hitAt: 0.6, fn: assistOutC, rec: 0.95, floatMul: 0, air: true },
  launch_hit: { dur: 0.9, hitAt: 0.12, fn: launchHitC, rec: 0.86, floatMul: 0, air: true },
  land_heavy: { dur: 0.75, hitAt: 0.08, fn: landHeavyC, rec: 0.72, floatMul: 0 },
};
const CLIP_NAMES = Object.keys(CLIPS);
/** Every real clip name (v1 + v2). */
export const ANIM_CLIPS = CLIP_NAMES;
// convenient aliases (skill/hit anim names without prefix)
const ALIAS = { punch: 'attack_punch', kick: 'attack_kick', slash: 'attack_slash', thrust: 'attack_thrust', smash: 'attack_smash',
  shoot: 'attack_shoot', cast: 'attack_cast', spin: 'attack_spin', leap: 'skill_leap', dash: 'skill_dash', slam: 'skill_slam',
  charge: 'skill_charge', beam: 'skill_beam', summon: 'skill_summon', roar: 'skill_roar', death: 'dead', die: 'dead', walk: 'run',
  heavy: 'attack_heavy', air: 'attack_air', jump: 'air_idle', hover: 'fly_idle', flight: 'fly_move', guard: 'block',
  block_hit: 'guard_hit', teleport: 'teleport_out', blink: 'teleport_in', knockup: 'launch_hit', launch: 'launch_hit',
  land: 'land_heavy', knockdown: 'land_heavy', beam_loop: 'beam_hold', charge_hold: 'charge_loop', pose: 'team_pose' };
const AIR_STATES = { air_idle: 1, fall: 1 };

function resolve(name) {
  if (typeof name === 'string') {
    if (CLIPS[name]) return name;
    if (ALIAS[name]) return ALIAS[name];
    if (name.startsWith('skill_') || name.startsWith('attack_')) {
      const tail = name.slice(name.indexOf('_') + 1);
      if (CLIPS['skill_' + tail]) return 'skill_' + tail;
      if (CLIPS['attack_' + tail]) return 'attack_' + tail;
      const t2 = CLIPS[tail] ? tail : ALIAS[tail];
      if (t2 && CLIPS[t2] && !CLIPS[t2].loco) return t2; // skill_taunt → taunt, skill_teleport → teleport_out …
      return name.startsWith('skill_') ? 'skill_cast' : 'attack_punch';
    }
  }
  return name == null ? 'idle' : 'attack_punch';
}

// ---------- per-clip face / fist / look metadata ----------
// e0 → e1 expression (switch at fraction `at`), k intensity, fL/fR fist curl (1 fist, 0 relaxed, <0 open), look weight
function buildMeta(n, st, c) {
  const grip = st.name === 'swords' || st.name === 'gunner';
  const cl = CLIPS[n] || CLIPS.idle, hitAt = cl.hitAt || 0.5;
  let e0 = 'neutral', e1 = null, at = 0, k = 1, fL = 1, fR = 1, look = 0.3;
  switch (n) {
    case 'idle': e0 = c.serious ? 'focus' : 'neutral'; fL = fR = st.name === 'brawler' || st.name === 'heavy' ? 0.75 : 0.3; look = 1; break;
    case 'run': e0 = 'focus'; fL = fR = 0.6; look = 1; break;
    case 'fly': e0 = 'focus'; fL = fR = 0.8; look = 0.6; break;
    case 'fly_idle': e0 = 'neutral'; fL = fR = st.name === 'flyer' || c.cocky ? 0.9 : 0.4; look = 1; break;
    case 'fly_move': e0 = 'focus'; fL = fR = st.name === 'mage' || c.flyArms === 2 ? 0.2 : 1; look = 0.3; break;
    case 'air_idle': e0 = 'focus'; fL = fR = 0.5; look = 0.8; break;
    case 'fall': e0 = 'surprised'; fL = fR = -0.15; look = 0; break;
    case 'block': e0 = 'focus'; fL = fR = st.name === 'mage' ? -0.2 : 0.9; look = 0.8; break;
    case 'parry': e0 = 'focus'; e1 = 'smirk'; at = 0.3; fL = fR = 0.9; look = 0.5; break;
    case 'guard_hit': e0 = 'hurt'; k = 0.6; fL = fR = 0.9; look = 0; break;
    case 'hit': e0 = 'hurt'; fL = fR = 0.45; look = 0; break;
    case 'stun': e0 = 'hurt'; k = 0.7; fL = fR = 0.3; look = 0; break;
    case 'dead': e0 = 'hurt'; k = 0.6; fL = fR = 0.15; look = 0; break;
    case 'launch_hit': e0 = 'surprised'; e1 = 'hurt'; at = 0.4; fL = fR = 0.3; look = 0; break;
    case 'land_heavy': e0 = 'hurt'; e1 = 'focus'; at = 0.6; fL = fR = 0.8; look = 0; break;
    case 'victory': e0 = c.cocky ? 'smirk' : 'smile'; fL = 0.9; fR = 1; look = 0.4; break;
    case 'team_pose': e0 = 'focus'; e1 = c.cocky ? 'smirk' : 'smile'; at = 0.4; fL = 1; fR = c.poseV === 0 ? 0.15 : 1; look = 0.5; break;
    case 'taunt': {
      const v = st.name === 'heavy' ? 2 : c.tauntV;
      e0 = 'smirk'; if (v === 0) { fL = 0.9; fR = 0.1; } else if (v === 1) { fL = fR = -0.1; } look = 0.6; break;
    }
    case 'intro': case 'switch_in': e0 = 'focus'; e1 = c.cocky ? 'smirk' : 'focus'; at = 0.5; look = 0.5; break;
    case 'assist_in': e0 = 'focus'; e1 = 'smirk'; at = 0.5; look = 0.5; break;
    case 'assist_out': e0 = 'smile'; look = 0; break;
    case 'dodge': e0 = 'focus'; fL = fR = 0.6; look = 0; break;
    case 'teleport_out': case 'teleport_in': e0 = 'focus'; fL = fR = -0.2; look = 0; break;
    case 'charge_loop': e0 = 'shout'; look = 0.4; break;
    case 'beam_hold': e0 = 'shout'; fL = fR = -0.2; look = 0.25; break;
    case 'finisher': e0 = 'angry'; e1 = 'shout'; at = 0.4; look = 0.2; break;
    case 'attack_heavy': e0 = 'angry'; e1 = 'shout'; at = hitAt * 0.85; break;
    case 'attack_shoot': e0 = 'focus'; fL = 0.3; break;
    case 'attack_cast': e0 = 'focus'; e1 = 'angry'; at = hitAt * 0.8; fL = fR = -0.2; break;
    case 'skill_shoot': e0 = 'focus'; e1 = 'angry'; at = hitAt * 0.8; fL = 0.4; break;
    default:
      if (n.startsWith('attack_')) { e0 = 'focus'; e1 = 'angry'; at = hitAt * 0.8; }
      else if (n.startsWith('skill_')) {
        const tail = n.slice(6);
        e0 = 'focus'; e1 = tail === 'roar' || tail === 'charge' || tail === 'slam' || tail === 'beam' || tail === 'leap' ? 'shout' : 'angry';
        at = hitAt * 0.8;
        if (tail === 'cast' || tail === 'beam' || tail === 'summon') fL = fR = -0.25;
      }
  }
  if (grip) fR = Math.max(fR, 0.85);
  return { e0, e1: e1 || e0, at, k, fL, fR, look };
}

// finger pivots: rig.fingers {L:[], R:[]} and/or rig.bones keys naming fingers / thumbs with a side
const FINGER_RE = /finger|thumb|digit|fing|phalan/i;
function sideOf(key) {
  if (/left/i.test(key)) return 'L';
  if (/right/i.test(key)) return 'R';
  const k2 = key.replace(/[\d_\-.]+$/, '');
  const last = k2.charAt(k2.length - 1);
  if (last === 'L' || last === 'R') return last;
  if (/(^|[_\-.])l([_\-.\d]|$)/i.test(key)) return 'L';
  if (/(^|[_\-.])r([_\-.\d]|$)/i.test(key)) return 'R';
  return null;
}
function collectFingers(rig, bones) {
  const out = [], seen = new Set();
  const add = (obj, side, key) => {
    if (!obj || !obj.rotation || seen.has(obj) || (side !== 'L' && side !== 'R')) return;
    seen.add(obj);
    const ud = obj.userData || {}, nm = String(key || obj.name || '');
    const axis = ud.curlAxis === 'x' || ud.curlAxis === 'y' ? ud.curlAxis : 'z';
    out.push({ obj, side: side === 'L' ? 0 : 1, axis, rest: fin(obj.rotation[axis]),
      sign: Number.isFinite(ud.curlSign) ? ud.curlSign : side === 'L' ? -1 : 1,
      mul: Number.isFinite(ud.curlMul) ? ud.curlMul : /thumb/i.test(nm) ? 0.55 : 1 });
  };
  const f = rig && rig.fingers;
  if (f && typeof f === 'object') for (const sd of ['L', 'R']) { const a = f[sd]; if (Array.isArray(a)) for (const o of a) add(o, sd, o && o.name); }
  for (const key of Object.keys(bones)) {
    if (IDX[key] != null || !FINGER_RE.test(key)) continue;
    const v = bones[key], sd = sideOf(key);
    if (Array.isArray(v)) { for (const o of v) add(o, sd, key); } else add(v, sd, key);
  }
  return out;
}

// ---------- animator ----------
/**
 * createAnimator(rig, style, opts?) → Animator
 * opts: { tempo 0.85..1.2, amp 0.8..1.25, stance 'wide'|'narrow'|'low'|'tall', seed? } — missing keys are derived from
 * hashStr(rig.heroId) when the rig has a heroId, otherwise neutral (tempo 1, amp 1, normal stance).
 */
export function createAnimator(rig, style = 'brawler', opts) {
  const bones = (rig && rig.bones) || {};
  const base0 = STYLES[style] || STYLES.brawler;
  const heroId = rig && rig.heroId != null && rig.heroId !== '' ? rig.heroId : null;
  const der = heroId != null ? deriveAnimOpts(heroId) : null;
  const o = opts && typeof opts === 'object' ? opts : {};
  const num = (v, d, lo, hi) => (Number.isFinite(v) ? Math.min(hi, Math.max(lo, v)) : d);
  const tempo = num(o.tempo, der ? der.tempo : 1, 0.5, 2);
  const ampM = num(o.amp, der ? der.amp : 1, 0.4, 2);
  const stanceId = STANCES[o.stance] ? o.stance : der ? der.stance : 'normal';
  const seed = Number.isFinite(o.seed) ? o.seed >>> 0 : der ? der.seed : 0;
  const sv = STANCES[stanceId];

  const st = Object.assign({ name: STYLES[style] ? style : 'brawler' }, base0);
  st.ts = base0.ts * tempo;                       // locomotion cycles: full tempo
  st.ats = base0.ts * (1 + (tempo - 1) * 0.35);   // action clips: 35% of the tempo change
  st.amp = base0.amp * ampM; st.iamp = ampM; st.lamp = 1 + (ampM - 1) * 0.5;
  st.sw = sv.sw; st.sk = sv.sk; st.sd = sv.sd; st.slean = sv.lean;

  const height = rig && Number.isFinite(rig.height) && rig.height > 0 ? rig.height : 1.8;
  // Offsets are written into hips.position, which is in the rig's LOCAL (pre-scale) units, so derive the
  // scale from the rest hip height rather than the world height (avoids double scaling on big rigs).
  const _hy0 = bones.hips && bones.hips.position ? fin(bones.hips.position.y) : 0;
  const s = _hy0 > 0.3 ? _hy0 / 0.95 : height / 1.8;
  st.s = s;

  // rest pose snapshot
  const slots = []; // [{obj, i, rx, ry, rz}]
  for (let i = 0; i < NB; i++) {
    const obj = bones[BONES[i]];
    if (obj && obj.rotation) slots.push({ obj, i, rx: fin(obj.rotation.x), ry: fin(obj.rotation.y), rz: fin(obj.rotation.z) });
  }
  const hipsObj = bones.hips && bones.hips.position ? bones.hips : null;
  const hipsRestY = hipsObj ? fin(hipsObj.position.y) : 0;
  const hipH = hipsRestY > 0.2 * s ? hipsRestY : height * 0.52;
  const ctxC = { s, alt: 1, hipsDrop: Math.max(0, hipH - 0.14 * s), rollDrop: Math.max(0, hipH * 0.45),
    ph: (((seed >>> 22) & 1023) / 1023) * TAU, bank: 0, hitF: 1, hitS: 0, hitK: 1,
    flyArms: (seed >>> 3) % 3, poseV: (seed >>> 7) % 3, tauntV: (seed >>> 11) % 3, cocky: (seed >>> 15) & 1, serious: (seed >>> 17) & 1, wside: (seed >>> 19) & 1 ? 1 : -1 };

  // foot planting: on rigs with real leg lengths (knee/ankle pivot offsets) the hips are moved so the lowest foot stays
  // on the ground (fixes floating feet on lunges and sinking on deep crouches). Off for air clips, jumps (lift) and rolls.
  const Lt = bones.knL && bones.knL.position ? Math.abs(fin(bones.knL.position.y)) : 0;
  const Ls = bones.footL && bones.footL.position ? Math.abs(fin(bones.footL.position.y)) : 0;
  const rest = (n, k) => { const b = bones[n]; return b && b.rotation ? fin(b.rotation[k]) : 0; };
  const R = { hx: rest('hips', 'x'), lLx: rest('legL', 'x'), lLz: rest('legL', 'z'), lRx: rest('legR', 'x'), lRz: rest('legR', 'z'), kL: rest('knL', 'x'), kR: rest('knR', 'x') };
  const legV = (a, z, k) => (Lt * Math.cos(a) + Ls * Math.cos(a + k)) * Math.cos(z);
  const groundOn = o.ground !== false && !(rig && rig.noGroundIK) && !!hipsObj && Lt > 0.08 * s && Ls > 0.08 * s &&
    !!(bones.legL && bones.legR && bones.knL && bones.knR);
  const restVL = legV(R.hx + R.lLx, R.lLz, R.kL), restVR = legV(R.hx + R.lRx, R.lRz, R.kR);
  const I_HX = HIPS * 3, I_LL = IDX.legL * 3, I_LR = IDX.legR * 3, I_KL = IDX.knL * 3, I_KR = IDX.knR * 3;
  function plant(P) {
    const v = P.v, hx = v[I_HX];
    const wl = 1 - smooth(fin(P.lift) / (0.15 * s)), wh = 1 - smooth((Math.abs(hx) - 0.3) / 0.35), w = wl * wh;
    if (w <= 0.001) return;
    const eL = P.hy - (legV(R.hx + hx + R.lLx + v[I_LL], R.lLz + v[I_LL + 2], R.kL + v[I_KL]) - restVL);
    const eR = P.hy - (legV(R.hx + hx + R.lRx + v[I_LR], R.lRz + v[I_LR + 2], R.kR + v[I_KR]) - restVR);
    let m = eL < eR ? eL : eR;
    if (!Number.isFinite(m)) return;
    const lim = 0.35 * s; m = m > lim ? lim : m < -lim ? -lim : m;
    P.hy -= m * w;
  }

  const fingers = collectFingers(rig, bones);
  const metaCache = Object.create(null);
  const meta = (n) => metaCache[n] || (metaCache[n] = buildMeta(n, st, ctxC));

  const out = new Pose(), from = new Pose(), target = new Pose(), pa = new Pose(), pb = new Pose(), pl = new Pose();
  const look = new Float64Array(NB * 3);
  const I_HEAD = IDX.head * 3, I_NECK = IDX.neck * 3, I_CHEST = IDX.chest * 3;
  let time = 0, locoT = 0;
  let moveTarget = 0, move = 0, lastSetMove = -1, flyW = 0;
  let cur = 'idle', clip = CLIPS.idle, ct = 0, age = 0, speed = 1, loop = true, hitAt = 0.5, base = 'idle';
  let onHit = null, onEnd = null, hitFired = false, ended = false, fadeT = FADE, mirror = false;
  let lastAction = '', lastActionAt = -9, altFlip = 1, updErrWarned = false, faceErrWarned = false;
  let prevRy = null, bankT = 0, lookW = 0, lYaw = 0, lPitch = 0;
  let fistL = 0.3, fistR = 0.3, lastFistL = -9, lastFistR = -9;
  let faceObj = null, faceExpr = '', faceK = 1, faceAuto = false, lookWasSet = false;

  const dur = (name) => { const c = CLIPS[resolve(name)] || CLIPS.idle; return c.dur / (c.loco ? st.ts : st.ats); };

  function evalLoco(P, name) {
    const fam = (CLIPS[name] && CLIPS[name].loco) || 'ground';
    if (fam === 'hover') {
      pa.zero(); hoverClip(pa, 0, locoT, st, ctxC);
      if (flyW > 0.001) { pb.zero(); flightClip(pb, 0, locoT, st, ctxC); P.lerp(pa, pb, smooth(flyW)); } else P.copy(pa);
      return;
    }
    pa.zero(); idleClip(pa, 0, locoT, st, ctxC);
    if (move > 0.001) {
      pb.zero();
      if (st.name === 'flyer' || name === 'fly') flyClip(pb, 0, locoT, st, ctxC); else runClip(pb, 0, locoT, st, ctxC);
      P.lerp(pa, pb, smooth(move));
    } else P.copy(pa);
  }
  function evalBase(P) { // the pose the current action blends back into
    const c = CLIPS[base] || CLIPS.idle;
    if (c.loco || !c.fn) { evalLoco(P, c.loco ? base : 'idle'); return; }
    const d = c.dur / st.ats;
    P.zero();
    try { c.fn(P, (time % d) / d, time, st, ctxC); } catch (e) { P.zero(); }
  }

  function evalTarget() {
    if (clip.loco) { evalLoco(target, cur); }
    else {
      const p = clamp01(ct / dur(cur));
      target.zero();
      try { clip.fn(target, p, age, st, ctxC); } catch (e) { target.zero(); }
      if (mirror) target.mirror();
      if (!loop && !clip.hold) {
        const rec = clip.rec ?? 0.75;
        const env = p < rec ? 1 : 1 - smooth((p - rec) / (1 - rec));
        if (env < 1) { evalBase(pl); target.lerp(pl, target, env); }
      }
    }
    if (groundOn && !clip.air && !(clip.loco === 'ground' && (cur === 'fly' || st.name === 'flyer') && move > 0.05)) plant(target);
    const fm = clip.floatMul ?? 1;
    if (st.float > 0 && fm > 0) target.hy += (st.float * s + 0.04 * s * Math.sin(time * 2.1)) * fm;
  }

  function apply() {
    const v = out.v, lk = look;
    for (const sl of slots) {
      const i = sl.i * 3;
      let x = sl.rx + v[i] + lk[i], y = sl.ry + v[i + 1] + lk[i + 1], z = sl.rz + v[i + 2] + lk[i + 2];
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

  function parseHit(opts) {
    let F = 1, S = 0;
    const d = opts.dir, fp = opts.from;
    if (typeof d === 'string') {
      if (d === 'back') F = -1; else if (d === 'left') { F = 0; S = 1; } else if (d === 'right') { F = 0; S = -1; }
    } else {
      let dx = NaN, dz = NaN;
      const root = rig && rig.root;
      if (fp && typeof fp === 'object' && root && root.position) { dx = fin(root.position.x) - fp.x; dz = fin(root.position.z) - fp.z; }
      else if (d && typeof d === 'object') { dx = d.x; dz = d.z; }
      else if (Number.isFinite(d)) { dx = Math.sin(d); dz = Math.cos(d); }
      const L = Math.hypot(dx, dz);
      if (Number.isFinite(L) && L > 1e-6) {
        dx /= L; dz /= L;
        const f = root && root.rotation ? fin(root.rotation.y) : 0;
        const pf = dx * Math.sin(f) + dz * Math.cos(f);     // push along facing (+ → shoved forward → blow from behind)
        const pr = -dx * Math.cos(f) + dz * Math.sin(f);    // push toward the hero's right (→ blow from the left)
        F = -pf; S = pr;
      }
    }
    ctxC.hitF = F; ctxC.hitS = S;
    ctxC.hitK = Number.isFinite(opts.strength) ? Math.min(1.8, Math.max(0.4, opts.strength)) : 1;
  }

  function startClip(name, opts) {
    const c = CLIPS[name];
    if (c.loco || c.sustain) base = name;
    else {
      const pc = CLIPS[cur];
      if (pc && (pc.loco || pc.sustain)) base = cur;
      else if (pc && (pc.loop || pc.hold)) base = 'idle';
    }
    from.copy(out); fadeT = 0;
    cur = name; clip = c; ct = 0; age = 0; ended = false; hitFired = false;
    loop = c.sustain ? true : (opts.loop ?? !!c.loop);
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
    if (name === 'hit' || name === 'guard_hit' || name === 'launch_hit') {
      parseHit(opts);
      const fr = rig && rig.faceRig;
      if (fr && typeof fr.blink === 'function') { try { fr.blink(); } catch (e) { faceErr(e); } }
    }
  }
  function nextAfter() { // where a finished action goes
    const b = CLIPS[base];
    if (!b) return 'idle';
    if (b.loco === 'hover') return base;
    if (b.sustain) {
      if (base === 'block') return clip.resume ? 'block' : 'idle';
      if (AIR_STATES[base]) { const r = rig && rig.root && rig.root.position; return r && fin(r.y) > 0.3 ? base : 'idle'; }
      return 'idle';
    }
    return 'idle';
  }

  function safeCall(fn) { try { fn(); } catch (e) { console.error('[animator] callback', e); } }

  function curMeta() { // metadata of what is visible now (locomotion picks idle/run/hover/flight by blend)
    if (!clip.loco) return meta(cur);
    if (clip.loco === 'hover') return meta(flyW > 0.5 ? 'fly_move' : 'fly_idle');
    if (cur === 'fly' || (st.name === 'flyer' && move > 0.5)) return meta(move > 0.5 ? 'fly' : 'idle');
    return meta(move > 0.5 ? 'run' : 'idle');
  }

  function exprNow(m) { const p = clip.loco ? 0 : clamp01(ct / dur(cur)); return p >= m.at ? m.e1 : m.e0; }

  function updateLook(dt) {
    look.fill(0);
    const lt = A.lookTarget, root = rig && rig.root;
    let wT = 0, yaw = 0, pitch = 0;
    if (lt && root && root.position && Number.isFinite(lt.x) && Number.isFinite(lt.z)) {
      const rp = root.position, dx = lt.x - fin(rp.x), dz = lt.z - fin(rp.z), dist = Math.hypot(dx, dz);
      if (dist > 0.05) {
        const ry = root.rotation ? fin(root.rotation.y) : 0;
        yaw = wrap(Math.atan2(dx, dz) - ry);
        const hy = fin(rp.y) + (Number.isFinite(rig.headCenterY) ? rig.headCenterY : height * 0.9);
        pitch = Math.atan2(fin(lt.y) - hy, dist);
        wT = curMeta().look * (Math.abs(yaw) > 2.2 ? 0.3 : 1);
        yaw = yaw > 1.1 ? 1.1 : yaw < -1.1 ? -1.1 : yaw;
        pitch = pitch > 0.6 ? 0.6 : pitch < -0.6 ? -0.6 : pitch;
      }
    }
    const kk = Math.min(1, dt * 7);
    lookW += (wT - lookW) * Math.min(1, dt * 6);
    if (wT > 0) { lYaw += (yaw - lYaw) * kk; lPitch += (pitch - lPitch) * kk; }
    if (lookW < 1e-3) return;
    const w = lookW;
    look[I_HEAD + 1] = lYaw * 0.55 * w; look[I_HEAD] = -lPitch * 0.5 * w;
    look[I_NECK + 1] = lYaw * 0.3 * w; look[I_NECK] = -lPitch * 0.2 * w;
    look[I_CHEST + 1] = lYaw * 0.15 * w;
  }

  function updateFingers(dt) {
    const m = curMeta();
    let tL = m.fL, tR = m.fR;
    if (clip.loco === 'ground' && move > 0.001 && move < 0.999) { // blend idle ↔ run fists
      const mi = meta('idle'), mr = meta(cur === 'fly' ? 'fly' : 'run'), w = smooth(move);
      tL = mi.fL + (mr.fL - mi.fL) * w; tR = mi.fR + (mr.fR - mi.fR) * w;
    }
    const k = Math.min(1, dt * 14);
    fistL += (tL - fistL) * k; fistR += (tR - fistR) * k;
    for (let i = 0; i < fingers.length; i++) {
      const f = fingers[i], v = f.rest + f.sign * f.mul * 1.15 * (f.side ? fistR : fistL);
      f.obj.rotation[f.axis] = Number.isFinite(v) ? v : f.rest;
    }
    if (rig && typeof rig.setFist === 'function' && (Math.abs(fistL - lastFistL) > 0.01 || Math.abs(fistR - lastFistR) > 0.01)) {
      lastFistL = fistL; lastFistR = fistR;
      try { rig.setFist('L', fistL); rig.setFist('R', fistR); } catch (e) { /* optional hook */ }
    }
  }

  function faceErr(e) { if (!faceErrWarned) { faceErrWarned = true; console.warn('[animator] faceRig call failed', e); } }
  function updateFace(dt) { // per frame, allocation-free (no closures)
    const fr = rig && rig.faceRig;
    if (!fr || typeof fr !== 'object') return;
    if (fr !== faceObj) {
      faceObj = fr; faceExpr = '';
      // face.js pushes its own update into rig.updaters (which this animator runs), so only drive update() ourselves
      // when the rig has no updaters list or the faceRig opts out explicitly (autoUpdate === false)
      faceAuto = fr.autoUpdate !== false && Array.isArray(rig.updaters);
    }
    const m = curMeta();
    const e = exprNow(m);
    if (e !== faceExpr || m.k !== faceK) {
      faceExpr = e; faceK = m.k;
      if (typeof fr.setExpression === 'function') { try { fr.setExpression(e, m.k); } catch (err) { faceErr(err); } }
    }
    if (typeof fr.lookAt === 'function') {
      if (A.lookTarget) { lookWasSet = true; try { fr.lookAt(A.lookTarget); } catch (err) { faceErr(err); } }
      else if (lookWasSet) { lookWasSet = false; try { fr.lookAt(null); } catch (err) { faceErr(err); } }
    }
    if (!faceAuto && typeof fr.update === 'function') { try { fr.update(dt); } catch (err) { faceErr(err); } }
  }

  const A = {
    style: st.name,
    opts: { tempo, amp: ampM, stance: stanceId, seed },
    rootOffset: { y: 0 },
    rootMotion: false,
    timeScale: 1,          // set 0 for hit-stop freezes
    clips: CLIP_NAMES,
    lookTarget: null,      // Vector3 (world) — head + eyes turn toward it when set
    get current() { return cur; },
    get base() { return base; },
    get progress() { return clip.loco ? 0 : clamp01(ct / dur(cur)); },
    get move() { return move; },
    get expression() { return exprNow(curMeta()); },
    get fingerCount() { return fingers.length; },
    get footPlanting() { return groundOn; },
    has(name) { return typeof name === 'string' && !!(CLIPS[name] || ALIAS[name]); },
    play(name, opts = {}) {
      opts = opts || {};
      const n = resolve(name);
      const c = CLIPS[n];
      if (c.loco) {
        // a locomotion family shares one blended layer: no restart / crossfade within it, crossfade between families
        if (!clip.loco || clip.loco !== c.loco) { startClip(n, opts); }
        else { cur = n; clip = c; loop = true; base = n; speed = Number.isFinite(opts.speed) && opts.speed > 0 ? opts.speed : 1; }
        if (n === 'idle' || n === 'fly_idle') { if (lastSetMove < 0 || time - lastSetMove >= 0.3) moveTarget = 0; }
        else if (lastSetMove < 0 || time - lastSetMove >= 0.3) moveTarget = 1;
        return A;
      }
      if (n === cur && loop && !ended && (c.sustain || (opts.loop ?? c.loop))) { // already looping this clip: just update options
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
    hitTime(name) { const n = resolve(name), c = CLIPS[n]; return c.hitAt * dur(n); },
    isBusy() { return !clip.loco && !ended && !loop; },
    update(dt) {
      dt = fin(dt); if (dt < 0) dt = 0; if (dt > 0.1) dt = 0.1;
      const ts = Number.isFinite(A.timeScale) && A.timeScale >= 0 ? A.timeScale : 1;
      const sdt = dt * ts;
      time += sdt;
      move += (moveTarget - move) * Math.min(1, sdt * 9);
      if (Math.abs(move - moveTarget) < 1e-4) move = moveTarget;
      // hover ↔ flight blend (fly_move forces most of the flight pose even at low speed)
      const ln = clip.loco ? cur : base;
      const fwT = ln === 'fly_move' ? Math.max(0.6, moveTarget) : ln === 'fly_idle' ? 0.3 * moveTarget : 0;
      flyW += (fwT - flyW) * Math.min(1, sdt * 5);
      // banking from the root's yaw rate (only while moving)
      const root = rig && rig.root;
      const ry = root && root.rotation ? fin(root.rotation.y) : 0;
      if (prevRy !== null && dt > 1e-4) {
        const yr = wrap(ry - prevRy) / dt, mv = Math.max(move, flyW);
        bankT = Math.max(-0.5, Math.min(0.5, -yr * 0.12)) * mv;
      }
      prevRy = ry;
      ctxC.bank += (bankT - ctxC.bank) * Math.min(1, sdt * 4);
      if (!Number.isFinite(ctxC.bank)) ctxC.bank = 0;
      locoT += sdt * (clip.loco && cur !== 'idle' ? speed : 1) * (move > 0.05 ? 0.75 + 0.35 * move : 1);
      if (locoT > 1e5) locoT -= 1e5;
      fadeT += sdt;

      if (!clip.loco) {
        const d = dur(cur);
        ct += sdt * speed; age += sdt * speed;
        if (age > 1e5) age -= 1e5;
        let p = ct / d;
        if (!hitFired && p >= hitAt) { hitFired = true; if (onHit) safeCall(onHit); }
        if (p >= 1) {
          if (loop) {
            ct = ct % d; hitFired = false;
          } else if (!ended) {
            ended = true; ct = d;
            const cb = onEnd; onEnd = null;
            if (!clip.hold) { const nx = nextAfter(); startClip(nx, {}); }
            if (cb) safeCall(cb);
          } else ct = d;
        }
      }

      evalTarget();
      if (fadeT < FADE) out.lerp(from, target, smooth(fadeT / FADE)); else out.copy(target);
      updateLook(dt);
      apply();
      if (fingers.length || (rig && typeof rig.setFist === 'function')) updateFingers(dt);
      if (rig && rig.faceRig) updateFace(dt);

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
      out.zero(); from.zero(); target.zero(); look.fill(0); cur = 'idle'; clip = CLIPS.idle; base = 'idle'; loop = true; ended = false; fadeT = FADE;
      onHit = onEnd = null; move = moveTarget = 0; flyW = 0; lookW = 0; ctxC.bank = 0; apply();
      return A;
    },
    dispose() {
      onHit = onEnd = null;
      out.zero(); look.fill(0); apply();
      for (const f of fingers) f.obj.rotation[f.axis] = f.rest;
      A.rootOffset.y = 0; A.lookTarget = null;
    },
  };
  // show the first idle frame right away, so a rig that is on screen before its first update() (menus, line-ups,
  // battle intro waits) never flashes the stiff arms-down rest pose
  try { evalTarget(); out.copy(target); apply(); } catch (e) { out.zero(); }
  return A;
}
