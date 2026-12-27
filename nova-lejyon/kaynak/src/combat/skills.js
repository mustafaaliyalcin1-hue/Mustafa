// NOVA LEJYON — combat skills (agent: skills)
// basicHit(ctx, unit, hit, comboIdx)  — one hit of a basic combo (melee cone or projectile)
// castSkill(ctx, unit, skill) → bool  — cast any SkillType (works for hero and enemy casters)
// updateSkills(ctx, dt)               — advances ongoing effects (movement, beams, zones, summons, buffs...)
// clearSkills(ctx)                    — cancel everything (battle end)
//
// Ongoing effects live in a per-ctx list (WeakMap keyed by ctx). Every effect has:
//   { caster, t, life, channel?, keep?, tick(dt,e)?, finish(e)?, cancel(e)? }
// finish() runs when life is reached, cancel() when the caster dies/leaves or clearSkills() runs.
import * as THREE from 'three';
import { emit } from '../core/events.js';

// ---------------------------------------------------------------- state
const STATES = new WeakMap();
function stateOf(ctx) {
  let st = STATES.get(ctx);
  if (!st) { st = { effects: [], clock: 0 }; STATES.set(ctx, st); }
  return st;
}
function addEffect(ctx, e) {
  e.t = 0; e.life = e.life ?? 1;
  stateOf(ctx).effects.push(e);
  return e;
}
/** run fn after delay seconds (skipped if the caster dies first, unless keep) */
function after(ctx, caster, delay, fn, keep = false) {
  return addEffect(ctx, { caster, life: Math.max(0, delay), keep, finish: fn });
}

// ---------------------------------------------------------------- small helpers
const _v1 = new THREE.Vector3(), _v2 = new THREE.Vector3(), _v3 = new THREE.Vector3();
const TAU = Math.PI * 2;
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const smooth = (k) => k * k * (3 - 2 * k);
const easeOut = (k) => 1 - (1 - k) * (1 - k);
const rnd = (a, b) => a + Math.random() * (b - a);

const safe = (fn) => { try { return fn(); } catch (e) { console.warn('[skills]', e); return undefined; } };
function fxCall(ctx, name, ...args) { const f = ctx.fx && ctx.fx[name]; return typeof f === 'function' ? safe(() => f.apply(ctx.fx, args)) : undefined; }
function sfx(ctx, name, opts) { if (name && ctx.audio && ctx.audio.play) safe(() => ctx.audio.play(name, opts)); }
function shake(ctx, a) { if (ctx.shake) safe(() => ctx.shake(clamp(a, 0, 1))); }
function hitstop(ctx, ms) { if (ctx.hitstop) safe(() => ctx.hitstop(ms)); }
const now = (ctx) => ctx.time || 0;

const alive = (u) => !!u && u.alive !== false && u.state !== 'dead' && !(u.hp <= 0);
const present = (u) => alive(u) && !(u.rig && u.rig.root && u.rig.root.visible === false);
const posOf = (u) => u.pos || (u.rig && u.rig.root && u.rig.root.position) || _v3.set(0, 0, 0);
const facingOf = (u) => (u.facing ?? (u.rig && u.rig.root ? u.rig.root.rotation.y : 0)) || 0;
function setFacing(u, a) { if (!isFinite(a)) return; u.facing = a; if (u.rig && u.rig.root) u.rig.root.rotation.y = a; }
const fwd = (a, out = new THREE.Vector3()) => out.set(Math.sin(a), 0, Math.cos(a));
const chest = (u, out = new THREE.Vector3()) => out.copy(posOf(u)).setY((posOf(u).y || 0) + ((u.rig && u.rig.height) || 1.8) * 0.6);
const distXZ = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const rad = (u) => u.radius || (u.rig && u.rig.radius) || 0.5;

function foes(ctx, unit) {
  let list = null;
  if (ctx.enemiesOf) list = safe(() => ctx.enemiesOf(unit));
  if (!Array.isArray(list)) list = (ctx.units || []).filter((u) => u.side !== unit.side);
  return list.filter((u) => u !== unit && u.side !== unit.side && present(u));
}
function allies(ctx, unit) {
  return (ctx.units || []).filter((u) => u.side === unit.side && alive(u));
}
function foesInRadius(ctx, unit, center, r) {
  return foes(ctx, unit).filter((u) => distXZ(posOf(u), center) <= r + rad(u));
}
function foesInCone(ctx, unit, range, arcDeg) {
  const p = posOf(unit), f = fwd(facingOf(unit), _v1), half = (arcDeg || 90) * Math.PI / 360;
  return foes(ctx, unit).filter((u) => {
    const q = posOf(u), dx = q.x - p.x, dz = q.z - p.z, d = Math.hypot(dx, dz);
    if (d > range + rad(u)) return false;
    if (d < rad(u) + rad(unit) + 0.3 || half >= Math.PI - 1e-3) return true;
    const cos = (dx * f.x + dz * f.z) / (d || 1);
    return Math.acos(clamp(cos, -1, 1)) <= half + Math.atan2(rad(u), d);
  });
}
/** distance from point q to segment a-b on XZ */
function segDist(q, a, b) {
  const abx = b.x - a.x, abz = b.z - a.z, L = abx * abx + abz * abz;
  let t = L > 0 ? ((q.x - a.x) * abx + (q.z - a.z) * abz) / L : 0; t = clamp(t, 0, 1);
  return Math.hypot(q.x - (a.x + abx * t), q.z - (a.z + abz * t));
}
function foesOnSegment(ctx, unit, a, b, width) {
  return foes(ctx, unit).filter((u) => segDist(posOf(u), a, b) <= width / 2 + rad(u));
}
function clampToArena(ctx, v, margin = 0.5) {
  const R = ctx.arena && ctx.arena.bounds && ctx.arena.bounds.radius;
  if (!R) return v;
  const d = Math.hypot(v.x, v.z), max = Math.max(1, R - margin);
  if (d > max) { v.x *= max / d; v.z *= max / d; }
  return v;
}
function pickTarget(ctx, unit, maxDist) {
  if (unit.target && present(unit.target) && unit.target.side !== unit.side &&
      (!maxDist || distXZ(posOf(unit.target), posOf(unit)) <= maxDist)) return unit.target;
  let t = ctx.nearest ? safe(() => ctx.nearest(unit, maxDist)) : null;
  if (t && (!present(t) || t.side === unit.side)) t = null;
  if (!t) {
    let best = Infinity;
    for (const u of foes(ctx, unit)) { const d = distXZ(posOf(u), posOf(unit)); if (d < best && (!maxDist || d <= maxDist)) { best = d; t = u; } }
  }
  return t || null;
}
function faceToward(unit, p) {
  const q = posOf(unit), dx = p.x - q.x, dz = p.z - q.z;
  if (dx * dx + dz * dz > 1e-6) setFacing(unit, Math.atan2(dx, dz));
}
function colorOf(unit, skill) { return unit.fxColor || (skill && skill.color) || unit.color || '#66e0ff'; }

/** damage wrapper — mult is × caster atk (ctx.damage applies def/crit) */
function dmg(ctx, src, tgt, mult, opts = {}) {
  if (!present(tgt) || !(mult > 0)) return 0;
  if (ctx.damage) return safe(() => ctx.damage(src, tgt, mult, opts)) || 0;
  const v = (src.atk || 100) * mult * (100 / (100 + (tgt.def || 0)));
  tgt.hp -= v; if (tgt.hp <= 0) { tgt.hp = 0; tgt.alive = false; tgt.state = 'dead'; }
  return v;
}
function playAnim(unit, name, fallback, opts) {
  const a = unit.anim;
  if (!a || !a.play) return false;
  const has = a.duration ? a.duration(name) > 0 : true;
  safe(() => a.play(has ? name : fallback, opts));
  return true;
}
function clipDur(unit, name, def) {
  const a = unit.anim;
  const d = a && a.duration ? safe(() => a.duration(name)) : 0;
  return d > 0.05 && isFinite(d) ? d : def;
}

// default clip timings: [duration, hitAt fraction]
const SKILL_CLIP = {
  cast: [0.8, 0.45], leap: [1.0, 0.75], dash: [0.55, 0.25], spin: [0.8, 0.4], slam: [0.9, 0.55], charge: [1.0, 0.6],
  shoot: [0.6, 0.4], beam: [0.8, 0.3], summon: [0.9, 0.5], roar: [0.9, 0.4],
};
const ATTACK_CLIP = { punch: 0.38, kick: 0.45, slash: 0.42, thrust: 0.42, smash: 0.6, shoot: 0.36, cast: 0.48, spin: 0.55 };
const ATTACK_SFX = { punch: 'punch', kick: 'kick', slash: 'slash', thrust: 'slash', smash: 'hit_heavy', shoot: 'shoot', cast: 'magic', spin: 'whoosh' };

// ---------------------------------------------------------------- basic attack
export function basicHit(ctx, unit, hit, comboIdx = 0) {
  if (!unit || !hit || !alive(unit)) return false;
  const animName = hit.anim || 'punch';
  const clip = 'attack_' + animName;
  const ranged = !!hit.proj;
  const range = hit.range || (ranged ? 10 : 2);
  const arc = animName === 'spin' ? 360 : (hit.arc || 100);
  const comboLen = ((unit.heroDef || unit.def || {}).basic?.combo?.length) || 4;
  const finisher = comboIdx >= comboLen - 1 || (hit.dmg || 1) >= 1.6;
  const color = (hit.proj && hit.proj.color) || unit.fxColor || unit.color || '#ffffff';

  const target = pickTarget(ctx, unit, ranged ? range * 1.4 : Math.max(range + 3, 6));
  if (target) faceToward(unit, posOf(target));

  const dur = clipDur(unit, clip, ATTACK_CLIP[animName] || 0.42);
  const hitAt = 0.42;
  unit.busyUntil = now(ctx) + dur * 0.8;
  if (unit.state !== 'dead') unit.state = 'attack';

  // melee lunge: 0.3-0.6m forward, never into the target
  if (!ranged) {
    let step = 0.45;
    if (target) {
      const d = distXZ(posOf(target), posOf(unit)) - rad(target) - rad(unit) - 0.25;
      step = clamp(d, 0, d > range * 0.6 ? 0.6 : 0.3);
    }
    if (step > 0.02) moveOver(ctx, unit, fwd(facingOf(unit)).multiplyScalar(step).add(posOf(unit)), dur * hitAt, { ease: easeOut, channel: true });
  }

  let done = false;
  const impact = () => {
    if (done || !alive(unit)) return; done = true;
    sfx(ctx, hit.sfx || ATTACK_SFX[animName] || 'hit', { vol: finisher ? 1 : 0.8, pitch: 1 + comboIdx * 0.04 });
    if (ranged) {
      const p = chest(unit);
      const dir = target ? chest(target).sub(p).setY(0) : fwd(facingOf(unit));
      if (dir.lengthSq() < 1e-6) fwd(facingOf(unit), dir);
      dir.normalize();
      p.addScaledVector(dir, rad(unit) + 0.3);
      fxCall(ctx, 'burst', p.clone(), { color, count: 6, speed: 3, size: 0.15, life: 0.2, kind: 'spark' });
      shoot(ctx, unit, {
        pos: p, dir, speed: hit.proj.speed || 22, range: range * 1.3, radius: (hit.proj.size || 0.3) + 0.15,
        mult: hit.dmg || 1, color, kind: hit.proj.kind || 'bolt', fx: hit.fx, knock: hit.knock || 0, basic: true,
        target,
      });
    } else {
      const facing = facingOf(unit);
      const sp = chest(unit).addScaledVector(fwd(facing), 0.4);
      fxCall(ctx, 'slash', sp, facing, { color, radius: Math.max(1.2, range * 0.9), arc, finisher });
      const hits = foesInCone(ctx, unit, range, arc);
      for (const t of hits) {
        dmg(ctx, unit, t, hit.dmg || 1, { kind: 'basic', knock: hit.knock || (finisher ? 2 : 0.5), fx: hit.fx, noHitstop: !finisher });
        if (hit.fx) fxCall(ctx, 'byKey', hit.fx, chest(t), { color, radius: 0.6, power: 0.4 });
        else fxCall(ctx, 'burst', chest(t), { color, count: 8, speed: 4, size: 0.12, life: 0.25, kind: 'spark' });
      }
      if (hits.length) {
        sfx(ctx, finisher ? 'hit_heavy' : 'hit', { vol: 0.7 });
        if (finisher) { shake(ctx, 0.18); hitstop(ctx, 50); }
      }
    }
  };
  playAnim(unit, clip, 'attack_punch', { onHit: impact, hitAt, speed: 1 });
  after(ctx, unit, dur * hitAt + 0.04, impact);
  return true;
}

// ---------------------------------------------------------------- projectiles
function shoot(ctx, unit, o) {
  if (ctx.spawnProjectile) {
    const r = safe(() => ctx.spawnProjectile({
      src: unit, pos: o.pos, dir: o.dir, speed: o.speed, range: o.range, radius: o.radius, mult: o.mult,
      color: o.color, kind: o.kind, pierce: !!o.pierce, homing: !!o.homing, fx: o.fx, knock: o.knock,
      kindDmg: o.basic ? 'basic' : 'skill', onHit: o.onHit,
    }));
    if (r !== undefined) return r;
  }
  // fallback (no projectile system): resolve after flight time on the aimed target
  const t = o.target || pickTarget(ctx, unit, o.range);
  if (!t) return null;
  const flight = clamp(distXZ(posOf(t), o.pos) / (o.speed || 20), 0.05, 1.5);
  fxCall(ctx, 'beam', o.pos.clone(), chest(t), { color: o.color, width: o.radius * 0.6, life: 0.12 });
  after(ctx, unit, flight, () => { if (present(t)) { dmg(ctx, unit, t, o.mult, { kind: o.basic ? 'basic' : 'skill', knock: o.knock, fx: o.fx }); o.onHit && o.onHit(t); } }, true);
  return null;
}

// ---------------------------------------------------------------- movement helper
/** smoothly move unit to `to` (XZ) over `time`; optional arc height (leap) */
function moveOver(ctx, unit, to, time, o = {}) {
  const from = posOf(unit).clone();
  clampToArena(ctx, to, rad(unit));
  const baseY = from.y || 0;
  const ease = o.ease || smooth;
  return addEffect(ctx, {
    caster: unit, life: Math.max(0.01, time), channel: o.channel !== false,
    tick(dt, e) {
      const k = ease(clamp(e.t / e.life, 0, 1)), p = posOf(unit);
      p.x = from.x + (to.x - from.x) * k; p.z = from.z + (to.z - from.z) * k;
      if (o.height) p.y = baseY + Math.sin(Math.PI * clamp(e.t / e.life, 0, 1)) * o.height;
      o.onStep && o.onStep(from, p, e);
    },
    finish() {
      const p = posOf(unit); p.x = to.x; p.z = to.z; if (o.height) p.y = baseY;
      o.onEnd && o.onEnd();
    },
    cancel() { const p = posOf(unit); if (o.height) p.y = baseY; },
  });
}

// ---------------------------------------------------------------- skill casting
/**
 * Cast `skill` from `unit`. Returns false if it can't be cast now (dead/stunned/invalid).
 * Does not check cooldowns (caller's job) but sets unit.cds[idx] if it is still 0.
 */
export function castSkill(ctx, unit, skill) {
  if (!unit || !skill || !alive(unit) || unit.state === 'stun') return false;
  const type = TYPES[skill.type] ? skill.type : 'aoe';
  const p = skill.params || {};
  const ult = !!skill.ult;
  const power = skill.power || (ult ? 6 : 2.5);
  const color = colorOf(unit, skill);
  const anim = skill.anim || 'cast';
  const [defDur, hitAt] = SKILL_CLIP[anim] || SKILL_CLIP.cast;
  const clip = 'skill_' + anim;
  let dur = clipDur(unit, clip, defDur * (ult ? 1.15 : 1));
  const maxDist = { projectile: 25, beam: (p.length || 12) + 2, pull: (p.range || 8) + 2, leap: (p.dist || 7) + 4, dash: (p.dist || 6) + 4 }[type] || 16;
  const target = pickTarget(ctx, unit, maxDist);
  if (target) faceToward(unit, posOf(target));

  const S = {
    ctx, unit, skill, type, p, ult, power, color, target, anim, clip, dur, hitAt,
    vis: ult ? 1.4 : 1, fx: skill.fx || 'energy', heavy: ult || power >= 4,
    shakeAmt: clamp(power / 12, 0.08, 0.45) + (ult ? 0.25 : 0),
    onImpact: null, extraBusy: 0,
  };

  if (ult) {
    if (ctx.slowmo) safe(() => ctx.slowmo(0.35, 0.5));
    fxCall(ctx, 'flash', color, 0.55);
    sfx(ctx, 'ult');
    shake(ctx, 0.3);
    trackAura(ctx, unit, unit, color, 1.5);
    fxCall(ctx, 'ring', posOf(unit).clone().setY(0.05), { color, radius: 3.5, life: 0.6, thickness: 0.4 });
  }
  sfx(ctx, skill.sfx || 'magic');
  fxCall(ctx, 'burst', chest(unit), { color, count: ult ? 30 : 14, speed: 3, size: 0.2, life: 0.4, kind: 'star' });

  safe(() => TYPES[type](S));

  unit.busyUntil = now(ctx) + Math.max(dur, S.extraBusy);
  unit.state = 'skill';

  let fired = false;
  const impact = () => { if (fired) return; fired = true; if (alive(unit) && S.onImpact) safe(() => S.onImpact()); };
  playAnim(unit, clip, 'skill_cast', { onHit: impact, hitAt, speed: 1 });
  if (S.onImpact) after(ctx, unit, dur * hitAt + 0.05, impact);

  // cooldown bookkeeping (only if caller hasn't set it)
  const defs = unit.skillDefs || (unit.heroDef && unit.heroDef.skills) || (unit.def && unit.def.skills);
  const idx = Array.isArray(defs) ? defs.indexOf(skill) : -1;
  if (idx >= 0 && Array.isArray(unit.cds) && !(unit.cds[idx] > 0)) unit.cds[idx] = skill.cd || 8;

  if (unit.side === 'hero' && (unit.kind === 'hero' || unit.heroDef)) {
    emit('heroUsedSkill', { heroId: (unit.heroDef && unit.heroDef.id) || unit.id, skillId: skill.id, ult });
  }
  return true;
}

// common impact finisher: shake + hitstop proportional to power
function punchCam(S, k = 1) {
  shake(S.ctx, S.shakeAmt * k);
  if (S.heavy && k >= 1) hitstop(S.ctx, S.ult ? 90 : 60);
}
/** apply `total` (× atk) to list of targets spread over `ticks` hits, `interval` apart, re-querying targets each tick */
function multiHit(S, ticks, interval, query, opts = {}, onTick) {
  const { ctx, unit } = S;
  ticks = Math.max(1, Math.round(ticks));
  const per = (opts.total ?? S.power) / ticks;
  for (let i = 0; i < ticks; i++) {
    const run = () => {
      const last = i === ticks - 1;
      const list = query(i);
      for (const t of list) {
        dmg(ctx, unit, t, per, {
          kind: 'skill', fx: S.fx, noHitstop: true,
          knock: last ? (opts.knock ?? (S.heavy ? 4 : 2)) : (opts.tickKnock ?? 0.3),
          stun: last ? opts.stun : undefined, crit: opts.crit,
        });
      }
      onTick && onTick(i, list, last);
    };
    if (i === 0) run(); else after(ctx, unit, i * interval, run);
  }
}
/** per-target damage budget (random-strike skills shouldn't exceed ~power on one target) */
function damageCap(max) {
  const got = new Map();
  return (t, mult, apply) => {
    const have = got.get(t) || 0, m = Math.min(mult, max - have);
    if (m <= 0.001) return; got.set(t, have + m); apply(m);
  };
}
function groundAt(v) { return new THREE.Vector3(v.x, 0.05, v.z); }
function aimPoint(S, maxD, defD) {
  const { unit, target } = S;
  if (target && distXZ(posOf(target), posOf(unit)) <= maxD) return posOf(target).clone();
  return posOf(unit).clone().addScaledVector(fwd(facingOf(unit)), defD);
}

// ---------------------------------------------------------------- skill types
const TYPES = {
  // strike everything along a dash path
  dash(S) {
    const { ctx, unit, p, color } = S;
    const dist = p.dist || 6, width = (p.width || 1.6) * S.vis;
    const dir = fwd(facingOf(unit));
    let to = posOf(unit).clone().addScaledVector(dir, dist);
    if (S.target) {
      const d = distXZ(posOf(S.target), posOf(unit));
      if (d < dist) to = posOf(unit).clone().addScaledVector(dir, Math.min(dist, d + 2.5));
    }
    const moveT = Math.max(0.18, S.dur * 0.45);
    const startT = S.dur * 0.12;
    const hitSet = new Set();
    const pathPower = S.ult ? S.power * 0.55 : S.power;
    sfx(ctx, 'dash');
    after(ctx, unit, startT, () => {
      unit.invulnUntil = Math.max(unit.invulnUntil || 0, now(ctx) + moveT + 0.1);
      const stop = fxCall(ctx, 'trail', unit.rig && unit.rig.root, { color, life: 0.35 });
      const start = posOf(unit).clone();
      fxCall(ctx, 'burst', start.clone().setY(0.3), { color, count: 16, speed: 5, size: 0.2, life: 0.35, kind: 'smoke' });
      moveOver(ctx, unit, to, moveT, {
        ease: easeOut,
        onStep(from, cur) {
          for (const t of foesOnSegment(ctx, unit, start, cur, width)) {
            if (hitSet.has(t)) continue; hitSet.add(t);
            dmg(ctx, unit, t, pathPower, { kind: 'skill', fx: S.fx, knock: S.heavy ? 4 : 2.5, noHitstop: true });
            fxCall(ctx, 'byKey', S.fx, chest(t), { color, radius: 1, power: 0.6 });
            fxCall(ctx, 'slash', chest(t), facingOf(unit), { color, radius: 1.6 * S.vis, arc: 160 });
            sfx(ctx, 'hit_heavy', { vol: 0.7 });
          }
        },
        onEnd() {
          if (typeof stop === 'function') safe(stop);
          const end = posOf(unit).clone();
          fxCall(ctx, 'slash', chest(unit), facingOf(unit), { color, radius: 2.4 * S.vis, arc: 220 });
          fxCall(ctx, 'ring', groundAt(end), { color, radius: 2.5 * S.vis, life: 0.4, thickness: 0.3 });
          if (hitSet.size) punchCam(S); else shake(ctx, S.shakeAmt * 0.5);
          if (S.ult) {
            // ultimate: finishing blast at the end of the dash, split across ticks
            fxCall(ctx, 'explosion', end.clone().setY(0.5), { color, radius: 4 * S.vis });
            sfx(ctx, 'explosion');
            multiHit(S, 3, 0.18, () => foesInRadius(ctx, unit, end, 4), { total: S.power * 0.45, knock: 5 },
              (i) => { fxCall(ctx, 'ring', groundAt(end), { color, radius: 3 + i, life: 0.4, thickness: 0.35 }); shake(ctx, 0.35); });
          }
        },
      });
    });
  },

  // jump & slam
  leap(S) {
    const { ctx, unit, p, color } = S;
    const dist = p.dist || 7, radius = (p.radius || 3.5);
    const dest = aimPoint(S, dist, dist * 0.8);
    const from = posOf(unit);
    const d = distXZ(dest, from);
    if (d > dist) dest.sub(from).setY(0).setLength(dist).add(from);
    // stop just short of the target's center
    if (S.target && d > 1) { const back = _v2.copy(dest).sub(from).setY(0).normalize(); dest.addScaledVector(back, -Math.min(0.8, d * 0.2)); }
    const airT = Math.max(0.3, S.dur * 0.62), startT = S.dur * 0.12;
    const height = 1.6 + Math.min(dist, 10) * 0.28 + (S.ult ? 1.2 : 0);
    after(ctx, unit, startT, () => {
      sfx(ctx, 'jump');
      unit.invulnUntil = Math.max(unit.invulnUntil || 0, now(ctx) + airT + 0.05);
      fxCall(ctx, 'burst', groundAt(from), { color, count: 14, speed: 4, size: 0.25, life: 0.4, kind: 'smoke' });
      const stop = fxCall(ctx, 'trail', unit.rig && unit.rig.root, { color, life: 0.3 });
      moveOver(ctx, unit, dest, airT, {
        height, ease: smooth,
        onEnd() {
          if (typeof stop === 'function') safe(stop);
          const at = posOf(unit).clone();
          sfx(ctx, 'land'); sfx(ctx, S.ult ? 'explosion' : 'hit_heavy');
          fxCall(ctx, 'ring', groundAt(at), { color, radius: radius * S.vis, life: 0.5, thickness: 0.5 });
          fxCall(ctx, 'explosion', at.clone().setY(0.3), { color, radius: radius * 0.8 * S.vis });
          fxCall(ctx, 'byKey', S.fx, groundAt(at), { color, radius: radius * S.vis, power: 1 });
          fxCall(ctx, 'burst', groundAt(at), { color: '#8a7a66', count: 24, speed: 6, size: 0.3, life: 0.6, gravity: 9, kind: 'shard' });
          punchCam(S, 1.2);
          const ticks = S.ult ? 3 : (p.hits || 1);
          multiHit(S, ticks, 0.2, () => foesInRadius(ctx, unit, at, radius), { knock: 5, stun: S.ult ? 1 : 0.4 },
            (i) => { if (i > 0) { fxCall(ctx, 'ring', groundAt(at), { color, radius: radius * (1 + i * 0.3) * S.vis, life: 0.4, thickness: 0.4 }); shake(ctx, 0.3); } });
        },
      });
    });
  },

  // shockwave(s) around self
  aoe(S) {
    const { ctx, unit, p, color } = S;
    const radius = p.radius || 4;
    const ticks = Math.max(p.hits || 1, S.ult ? 3 : 1), interval = p.interval || (S.ult ? 0.22 : 0.25);
    S.extraBusy = S.dur + (ticks - 1) * interval * 0.5;
    S.onImpact = () => {
      const c = posOf(unit).clone();
      fxCall(ctx, 'byKey', S.fx, groundAt(c), { color, radius: radius * S.vis, power: S.ult ? 1 : 0.7 });
      if (S.ult) { fxCall(ctx, 'pillar', groundAt(c), { color, height: 12, radius: radius * 0.5, life: 0.9 }); sfx(ctx, 'explosion'); }
      punchCam(S);
      multiHit(S, ticks, interval, () => foesInRadius(ctx, unit, posOf(unit), radius), {}, (i) => {
        const cc = groundAt(posOf(unit));
        fxCall(ctx, 'ring', cc, { color, radius: radius * S.vis * (0.8 + 0.25 * i), life: 0.45, thickness: 0.35 });
        fxCall(ctx, 'burst', cc.clone().setY(0.5), { color, count: 18, speed: radius * 1.5, size: 0.22, life: 0.45, kind: 'spark' });
        if (i > 0) { sfx(ctx, S.skill.sfx || 'hit', { vol: 0.6 }); shake(ctx, S.shakeAmt * 0.5); }
      });
    };
  },

  // frontal cone
  cone(S) {
    const { ctx, unit, p, color } = S;
    const range = p.range || 6, arc = p.arc || 90;
    const ticks = Math.max(p.hits || 1, S.ult ? 3 : 1), interval = 0.18;
    S.extraBusy = S.dur + (ticks - 1) * interval * 0.5;
    S.onImpact = () => {
      punchCam(S);
      multiHit(S, ticks, interval, () => foesInCone(ctx, unit, range, arc), {}, (i) => {
        const f = facingOf(unit);
        fxCall(ctx, 'slash', chest(unit).addScaledVector(fwd(f), 0.6), f + (i % 2 ? 0.15 : -0.15), { color, radius: range * 0.9 * S.vis, arc });
        const mid = posOf(unit).clone().addScaledVector(fwd(f), range * 0.55);
        fxCall(ctx, 'byKey', S.fx, mid.setY(0.8), { color, radius: range * 0.4 * S.vis, power: 0.7 });
        fxCall(ctx, 'burst', mid, { color, count: 16, speed: 6, size: 0.2, life: 0.35, kind: 'spark' });
        if (i > 0) { sfx(ctx, S.skill.sfx || 'slash', { vol: 0.6 }); shake(ctx, S.shakeAmt * 0.5); }
      });
    };
  },

  // fan of projectiles
  projectile(S) {
    const { ctx, unit, p, color } = S;
    const count = Math.max(1, p.count || 1), spread = (p.spread ?? 20) * Math.PI / 180;
    const waves = S.ult && count < 4 ? 3 : 1;
    const per = S.power / (count * waves);
    S.onImpact = () => {
      for (let w = 0; w < waves; w++) {
        after(ctx, unit, w * 0.16, () => {
          const base = S.target && present(S.target) ? Math.atan2(posOf(S.target).x - posOf(unit).x, posOf(S.target).z - posOf(unit).z) : facingOf(unit);
          if (S.target && present(S.target)) setFacing(unit, base);
          const origin = chest(unit);
          fxCall(ctx, 'burst', origin.clone().addScaledVector(fwd(base), 0.6), { color, count: 10, speed: 4, size: 0.2, life: 0.25, kind: 'spark' });
          sfx(ctx, S.skill.sfx || 'shoot', { vol: 0.8 });
          for (let i = 0; i < count; i++) {
            const a = base + (count > 1 ? (i / (count - 1) - 0.5) * spread : 0);
            const dir = fwd(a);
            shoot(ctx, unit, {
              pos: origin.clone().addScaledVector(dir, rad(unit) + 0.3), dir, speed: p.speed || 18, range: p.range || 20,
              radius: (p.size || 0.45) * S.vis, mult: per, color, kind: p.kind || 'orb', pierce: p.pierce, homing: p.homing,
              fx: S.fx, knock: S.heavy ? 3 : 1.5, target: S.target,
              onHit: (t) => {
                fxCall(ctx, 'byKey', S.fx, chest(t), { color, radius: 1.2 * S.vis, power: 0.6 });
                if (S.ult) { fxCall(ctx, 'explosion', chest(t), { color, radius: 2.2 }); shake(ctx, 0.25); }
              },
            });
          }
        });
      }
      punchCam(S, 0.6);
    };
  },

  // channelled beam
  beam(S) {
    const { ctx, unit, p, color } = S;
    const length = (p.length || 12), width = (p.width || 1.2) * S.vis;
    const duration = p.duration || 1.5, ticks = Math.max(1, p.ticks || 6);
    const startDelay = S.dur * S.hitAt;
    S.extraBusy = startDelay + duration + 0.15;
    const per = S.power / ticks, interval = duration / ticks;
    S.onImpact = () => {
      sfx(ctx, S.skill.sfx || 'laser');
      let next = 0, n = 0;
      addEffect(ctx, {
        caster: unit, life: duration, channel: true,
        tick(dt, e) {
          // slowly track the target
          const t = S.target && present(S.target) ? S.target : pickTarget(ctx, unit, length + 2);
          if (t) {
            const want = Math.atan2(posOf(t).x - posOf(unit).x, posOf(t).z - posOf(unit).z);
            let da = want - facingOf(unit); da = Math.atan2(Math.sin(da), Math.cos(da));
            setFacing(unit, facingOf(unit) + clamp(da, -2.5 * dt, 2.5 * dt));
          }
          unit.busyUntil = Math.max(unit.busyUntil || 0, now(ctx) + 0.1);
          while (e.t >= next && n < ticks) {
            next += interval; n++;
            const a = chest(unit), dir = fwd(facingOf(unit));
            a.addScaledVector(dir, 0.5);
            const b = a.clone().addScaledVector(dir, length);
            fxCall(ctx, 'beam', a, b, { color, width, life: interval * 1.15 });
            fxCall(ctx, 'burst', b, { color, count: 6, speed: 3, size: 0.2, life: 0.25, kind: 'spark' });
            for (const u of foesOnSegment(ctx, unit, a, b, width)) {
              dmg(ctx, unit, u, per, { kind: 'skill', fx: S.fx, knock: n === ticks ? 3 : 0.4, noHitstop: true });
              fxCall(ctx, 'byKey', S.fx, chest(u), { color, radius: 0.7, power: 0.4 });
            }
            shake(ctx, S.shakeAmt * 0.35);
          }
        },
        finish() { if (S.ult) { fxCall(ctx, 'explosion', chest(unit).addScaledVector(fwd(facingOf(unit)), length * 0.7), { color, radius: 3 }); punchCam(S); } },
      });
    };
  },

  // random strikes (lightning/meteors) near enemies
  storm(S) {
    const { ctx, unit, p, color } = S;
    const radius = (p.radius || 8), strikes = Math.max(1, p.strikes || 8), interval = p.interval || 0.2;
    const per = S.power / Math.max(2, strikes * 0.4);
    const capped = damageCap(S.power * 1.15);
    const center = posOf(unit).clone();
    const lightning = ['lightning', 'energy', 'tech', 'light', 'sound'].includes(S.fx);
    S.onImpact = () => {
      fxCall(ctx, 'ring', groundAt(center), { color, radius: radius * S.vis, life: 0.6, thickness: 0.3 });
      for (let i = 0; i < strikes; i++) {
        after(ctx, unit, i * interval, () => {
          const list = foesInRadius(ctx, unit, posOf(unit), radius * 1.3);
          let at;
          if (list.length && Math.random() < 0.8) { const t = list[(Math.random() * list.length) | 0]; at = posOf(t).clone(); at.x += rnd(-0.8, 0.8); at.z += rnd(-0.8, 0.8); }
          else { const a = rnd(0, TAU), r = rnd(0.5, radius); at = posOf(unit).clone(); at.x += Math.sin(a) * r; at.z += Math.cos(a) * r; }
          const sky = at.clone(); sky.y = 14; if (!lightning) { sky.x += rnd(-4, 4); sky.z += rnd(-4, 4); }
          if (lightning) fxCall(ctx, 'lightning', sky, groundAt(at), { color, branches: 3 });
          else fxCall(ctx, 'beam', sky, groundAt(at), { color, width: 0.6 * S.vis, life: 0.18 });
          fxCall(ctx, 'explosion', at.clone().setY(0.3), { color, radius: 1.8 * S.vis });
          fxCall(ctx, 'byKey', S.fx, groundAt(at), { color, radius: 1.6, power: 0.5 });
          sfx(ctx, lightning ? 'thunder' : 'explosion', { vol: 0.6, pitch: rnd(0.9, 1.1) });
          shake(ctx, S.shakeAmt * 0.4);
          const last = i === strikes - 1;
          for (const t of foesInRadius(ctx, unit, at, 1.6 * S.vis)) capped(t, per, (m) => dmg(ctx, unit, t, m, { kind: 'skill', fx: S.fx, knock: last ? 3 : 0.8, noHitstop: true }));
        });
      }
    };
    S.extraBusy = S.dur;
  },

  // yank enemies to caster, then hit
  pull(S) {
    const { ctx, unit, p, color } = S;
    const range = p.range || 8, radius = p.radius || 3;
    S.onImpact = () => {
      const list = foesInCone(ctx, unit, range, 200);
      sfx(ctx, 'rope');
      const me = chest(unit);
      const pullT = 0.3;
      for (const t of list) {
        fxCall(ctx, 'beam', me.clone(), chest(t), { color, width: 0.18, life: pullT + 0.05 });
        if (t.kind === 'boss') continue; // bosses don't get yanked, only hit
        const dir = _v2.copy(posOf(t)).sub(posOf(unit)).setY(0);
        const d = dir.length() || 1;
        const dest = posOf(unit).clone().addScaledVector(dir.normalize(), Math.min(d, rad(unit) + rad(t) + 0.6));
        moveOver(ctx, t, dest, pullT, { ease: easeOut, channel: false });
        if (ctx.stun) safe(() => ctx.stun(t, pullT + 0.3));
      }
      after(ctx, unit, pullT, () => {
        const c = posOf(unit).clone();
        fxCall(ctx, 'ring', groundAt(c), { color, radius: radius * S.vis, life: 0.4, thickness: 0.4 });
        fxCall(ctx, 'byKey', S.fx, chest(unit), { color, radius: radius * S.vis, power: 0.8 });
        fxCall(ctx, 'slash', chest(unit), facingOf(unit), { color, radius: radius * S.vis, arc: 360 });
        sfx(ctx, 'hit_heavy'); punchCam(S);
        multiHit(S, S.ult ? 3 : (p.hits || 1), 0.18, () => foesInRadius(ctx, unit, posOf(unit), radius + 0.5), { stun: 0.5 });
      });
    };
    S.extraBusy = S.dur + 0.3;
  },

  // black-hole zone pulling enemies in
  vortex(S) {
    const { ctx, unit, p, color } = S;
    const radius = (p.radius || 5), duration = p.duration || 3, pullK = p.pull ?? 4;
    S.onImpact = () => {
      const c = aimPoint(S, 12, 5); clampToArena(ctx, c);
      const ticks = Math.max(2, Math.round(duration / 0.4)), interval = duration / ticks;
      const per = S.power / ticks;
      sfx(ctx, S.skill.sfx || 'void');
      fxCall(ctx, 'byKey', S.fx || 'void', c.clone().setY(1), { color, radius: radius * S.vis, power: 1 });
      let next = 0, n = 0, ringT = 0;
      addEffect(ctx, {
        caster: unit, life: duration,
        tick(dt, e) {
          for (const t of foes(ctx, unit)) {
            if (t.kind === 'boss') continue;
            const q = posOf(t), dx = c.x - q.x, dz = c.z - q.z, d = Math.hypot(dx, dz);
            if (d > radius * 1.5 || d < 0.3) continue;
            const s = Math.min(d - 0.3, pullK * dt * (1.2 - d / (radius * 1.5)));
            q.x += dx / d * s; q.z += dz / d * s;
          }
          ringT -= dt;
          if (ringT <= 0) {
            ringT = 0.3;
            fxCall(ctx, 'ring', groundAt(c), { color, radius: radius * S.vis, life: 0.35, thickness: 0.25 });
            fxCall(ctx, 'burst', c.clone().setY(1), { color, count: 10, speed: -3, size: 0.25, life: 0.4, kind: 'star' });
          }
          while (e.t >= next && n < ticks) {
            next += interval; n++;
            for (const t of foesInRadius(ctx, unit, c, radius)) dmg(ctx, unit, t, per, { kind: 'skill', fx: S.fx, knock: 0, noHitstop: true });
            shake(ctx, S.shakeAmt * 0.25);
          }
        },
        finish() {
          fxCall(ctx, 'explosion', c.clone().setY(1), { color, radius: radius * S.vis });
          sfx(ctx, 'explosion');
          shake(ctx, S.shakeAmt);
          for (const t of foesInRadius(ctx, unit, c, radius)) dmg(ctx, unit, t, 0.01, { kind: 'skill', knock: 4, noHitstop: true });
        },
      });
    };
  },

  // ground area (fire/ice/poison)
  zone(S) {
    const { ctx, unit, p, color } = S;
    const radius = (p.radius || 4), duration = p.duration || 4, ticks = Math.max(1, p.ticks || 8);
    S.onImpact = () => {
      const c = aimPoint(S, 10, 4); clampToArena(ctx, c);
      const per = S.power / ticks, interval = duration / ticks;
      fxCall(ctx, 'explosion', c.clone().setY(0.3), { color, radius: radius * 0.7 * S.vis });
      punchCam(S, 0.6);
      let next = 0, n = 0, vis = 0;
      addEffect(ctx, {
        caster: unit, life: duration,
        tick(dt, e) {
          vis -= dt;
          if (vis <= 0) {
            vis = 0.45;
            fxCall(ctx, 'ring', groundAt(c), { color, radius: radius * S.vis, life: 0.5, thickness: 0.2 });
            const a = rnd(0, TAU), r = rnd(0, radius * 0.8);
            fxCall(ctx, 'byKey', S.fx, new THREE.Vector3(c.x + Math.sin(a) * r, 0.1, c.z + Math.cos(a) * r), { color, radius: 1, power: 0.35 });
          }
          while (e.t >= next && n < ticks) {
            next += interval; n++;
            for (const t of foesInRadius(ctx, unit, c, radius)) {
              dmg(ctx, unit, t, per, { kind: 'skill', fx: S.fx, knock: 0, noHitstop: true });
              if (p.slow && ctx.slow) safe(() => ctx.slow(t, p.slow, interval + 0.15));
            }
          }
        },
      });
    };
  },

  // summon allied units for a time
  summon(S) {
    const { ctx, unit, p, color } = S;
    const count = Math.max(1, p.count || 2), duration = p.duration || 12;
    const spec = p.unit || {};
    S.onImpact = () => {
      sfx(ctx, S.skill.sfx || 'magic');
      const spawned = [];
      for (let i = 0; i < count; i++) {
        const a = facingOf(unit) + Math.PI + (i - (count - 1) / 2) * 0.9 + (count === 1 ? Math.PI : 0);
        const pos = posOf(unit).clone(); pos.x += Math.sin(a) * 1.8; pos.z += Math.cos(a) * 1.8; pos.y = 0;
        clampToArena(ctx, pos);
        fxCall(ctx, 'pillar', groundAt(pos), { color, height: 5, radius: 0.7, life: 0.6 });
        fxCall(ctx, 'burst', pos.clone().setY(0.8), { color, count: 16, speed: 3, size: 0.2, life: 0.5, kind: 'star' });
        const def = summonDef(unit, spec, color, duration, S);
        let u = null;
        if (ctx.spawnUnit) u = safe(() => ctx.spawnUnit(def, unit.side, pos));
        if (u) {
          u.owner = unit; u.expireAt = now(ctx) + duration; u.lifetime = duration;
          if (u.pos && u.facing !== undefined) setFacing(u, facingOf(unit));
          spawned.push(u);
        } else {
          spawned.push(spiritFallback(ctx, unit, pos, def, duration, color, S));
        }
      }
      punchCam(S, 0.5);
      addEffect(ctx, {
        caster: unit, life: duration,
        finish() { for (const u of spawned) despawn(ctx, u, color); },
        cancel(e, reason) { if (reason !== 'clear') for (const u of spawned) despawn(ctx, u, color); },
      });
    };
  },

  // stat buff (self or team)
  buff(S) {
    const { ctx, unit, p, color } = S;
    const stat = p.stat || 'atk', value = p.value ?? 0.3, duration = p.duration || 8;
    S.onImpact = () => {
      const list = p.team ? allies(ctx, unit) : [unit];
      for (const u of list) {
        addBuff(ctx, u, { id: S.skill.id || 'buff', stat, value, time: duration });
        fxCall(ctx, 'pillar', groundAt(posOf(u)), { color, height: 4, radius: 0.9, life: 0.7 });
        trackAura(ctx, unit, u, color, duration);
      }
      fxCall(ctx, 'ring', groundAt(posOf(unit)), { color, radius: (p.team ? 6 : 3) * S.vis, life: 0.6, thickness: 0.4 });
      sfx(ctx, stat === 'spd' ? 'whoosh' : 'charge');
      // battle cry shockwave (part of skill power)
      const near = foesInRadius(ctx, unit, posOf(unit), 3.5);
      if (near.length) { multiHit(S, S.ult ? 3 : 1, 0.2, () => foesInRadius(ctx, unit, posOf(unit), 3.5), { total: S.power * 0.5, knock: 3 }); punchCam(S, 0.7); }
      else shake(ctx, S.shakeAmt * 0.5);
    };
  },

  heal(S) {
    const { ctx, unit, p, color } = S;
    const amount = p.amount ?? 0.25;
    S.onImpact = () => {
      const list = p.team ? allies(ctx, unit) : [unit];
      for (const u of list) {
        const v = (u.maxHp || 1000) * amount;
        if (ctx.heal) safe(() => ctx.heal(u, v)); else { u.hp = Math.min(u.maxHp || u.hp + v, u.hp + v); }
        fxCall(ctx, 'pillar', groundAt(posOf(u)), { color, height: 5, radius: 0.8, life: 0.8 });
        fxCall(ctx, 'burst', chest(u), { color, count: 18, speed: 2, size: 0.22, life: 0.8, gravity: -2, kind: 'star' });
      }
      fxCall(ctx, 'ring', groundAt(posOf(unit)), { color, radius: (p.team ? 6 : 2.5) * S.vis, life: 0.7, thickness: 0.3 });
      sfx(ctx, 'heal');
      if (S.ult) { multiHit(S, 3, 0.2, () => foesInRadius(ctx, unit, posOf(unit), 4.5), { total: S.power * 0.6 }); }
    };
  },

  shield(S) {
    const { ctx, unit, p, color } = S;
    const amount = p.amount ?? 0.3, duration = p.duration || 6;
    S.onImpact = () => {
      const list = p.team ? allies(ctx, unit) : [unit];
      for (const u of list) {
        const v = Math.round((u.maxHp || 1000) * amount);
        if (ctx.addBuff) addBuff(ctx, u, { id: (S.skill.id || 'shield'), stat: 'shield', value: v, time: duration });
        else {
          u.shield = (u.shield || 0) + v;
          after(ctx, unit, duration, () => { u.shield = Math.max(0, (u.shield || 0) - v); }, true);
        }
        fxCall(ctx, 'ring', chest(u), { color, radius: 1.3, life: 0.6, thickness: 0.25 });
        trackAura(ctx, unit, u, color, duration);
      }
      fxCall(ctx, 'burst', chest(unit), { color, count: 20, speed: 3, size: 0.25, life: 0.5, kind: 'shard' });
      sfx(ctx, 'shield');
      const near = foesInRadius(ctx, unit, posOf(unit), 3);
      if (near.length) multiHit(S, S.ult ? 3 : 1, 0.2, () => foesInRadius(ctx, unit, posOf(unit), 3), { total: S.power * 0.5, knock: 4 });
      shake(ctx, S.shakeAmt * 0.5);
    };
  },

  // blink then optional follow-up skill type
  teleport(S) {
    const { ctx, unit, p, color } = S;
    const dist = p.dist || 6;
    S.onImpact = () => {
      const from = posOf(unit).clone();
      let dest;
      if (S.target && present(S.target) && distXZ(posOf(S.target), from) <= dist + 4) {
        // appear behind the target
        const dir = _v2.copy(posOf(S.target)).sub(from).setY(0); if (dir.lengthSq() < 1e-6) fwd(facingOf(unit), dir);
        dir.normalize();
        dest = posOf(S.target).clone().addScaledVector(dir, rad(S.target) + rad(unit) + 0.6);
      } else dest = from.clone().addScaledVector(fwd(facingOf(unit)), dist);
      clampToArena(ctx, dest, rad(unit));
      fxCall(ctx, 'burst', chest(unit), { color, count: 24, speed: 4, size: 0.25, life: 0.4, kind: 'smoke' });
      fxCall(ctx, 'byKey', S.fx, chest(unit), { color, radius: 1.2, power: 0.6 });
      sfx(ctx, 'whoosh');
      const p0 = posOf(unit); p0.x = dest.x; p0.z = dest.z;
      unit.invulnUntil = Math.max(unit.invulnUntil || 0, now(ctx) + 0.3);
      if (S.target && present(S.target)) faceToward(unit, posOf(S.target));
      fxCall(ctx, 'burst', chest(unit), { color, count: 24, speed: 4, size: 0.25, life: 0.4, kind: 'star' });
      fxCall(ctx, 'ring', groundAt(dest), { color, radius: 1.8, life: 0.35, thickness: 0.25 });
      // follow-up
      const then = p.then && typeof p.then === 'object' ? p.then : { type: 'aoe', radius: 3 };
      const subType = TYPES[then.type] && then.type !== 'teleport' ? then.type : (then.range ? 'cone' : 'aoe');
      const sub = Object.assign({}, S, { p: then, type: subType, onImpact: null, extraBusy: 0, target: pickTarget(ctx, unit, 14), dur: S.dur * 0.6 });
      after(ctx, unit, 0.12, () => {
        safe(() => TYPES[subType](sub));
        if (sub.onImpact) safe(() => sub.onImpact());
        if (sub.extraBusy) unit.busyUntil = Math.max(unit.busyUntil || 0, now(ctx) + sub.extraBusy * 0.6);
      });
    };
    S.extraBusy = S.dur + 0.2;
  },

  // freeze enemies in time, release with damage
  timestop(S) {
    const { ctx, unit, p, color } = S;
    const radius = (p.radius || 8), duration = p.duration || 3;
    S.onImpact = () => {
      const c = posOf(unit).clone();
      const list = foesInRadius(ctx, unit, c, radius);
      fxCall(ctx, 'flash', color, S.ult ? 0.6 : 0.35);
      fxCall(ctx, 'ring', groundAt(c), { color, radius: radius * S.vis, life: 0.9, thickness: 0.5 });
      fxCall(ctx, 'byKey', S.fx || 'time', chest(unit), { color, radius: radius * S.vis, power: 1 });
      sfx(ctx, S.skill.sfx || 'magic'); punchCam(S, 0.7);
      const frozen = [];
      for (const t of list) {
        const dur = t.kind === 'boss' ? duration * 0.4 : duration;
        if (ctx.stun) safe(() => ctx.stun(t, dur)); else { t.state = 'stun'; t.busyUntil = now(ctx) + dur; }
        if (t.rig && t.rig.setTint) safe(() => t.rig.setTint(color));
        if (t.anim && 'timeScale' in t.anim) t.anim.timeScale = 0;
        frozen.push(t);
        dmg(ctx, unit, t, S.power * 0.3, { kind: 'skill', fx: S.fx, knock: 0, noHitstop: true });
      }
      const unfreeze = () => { for (const t of frozen) { if (t.rig && t.rig.setTint) safe(() => t.rig.setTint(null)); if (t.anim && 'timeScale' in t.anim) t.anim.timeScale = 1; } };
      let pulse = 0;
      addEffect(ctx, {
        caster: unit, life: duration, keep: true,
        tick(dt) { pulse -= dt; if (pulse <= 0) { pulse = 0.5; fxCall(ctx, 'ring', groundAt(c), { color, radius: radius * 0.9, life: 0.5, thickness: 0.15 }); } },
        finish() {
          unfreeze();
          const hit = frozen.filter(present);
          if (hit.length) {
            fxCall(ctx, 'explosion', groundAt(c).setY(0.5), { color, radius: radius * 0.6 });
            sfx(ctx, 'explosion'); shake(ctx, S.shakeAmt);
            for (const t of hit) {
              dmg(ctx, unit, t, S.power * 0.7, { kind: 'skill', fx: S.fx, knock: 3, noHitstop: true });
              fxCall(ctx, 'burst', chest(t), { color, count: 14, speed: 5, size: 0.2, life: 0.4, kind: 'shard' });
            }
          }
        },
        cancel: unfreeze,
      });
    };
  },

  // grow + buffs for a time
  transform(S) {
    const { ctx, unit, p, color } = S;
    const duration = p.duration || 10, scale = p.scale || 1.35;
    S.onImpact = () => {
      const root = unit.rig && unit.rig.root;
      const s0 = root ? root.scale.x : 1;
      const big = s0 * scale;
      const id = S.skill.id || 'transform';
      if (p.atk) addBuff(ctx, unit, { id: id + '_atk', stat: 'atk', value: p.atk, time: duration });
      if (p.def) addBuff(ctx, unit, { id: id + '_def', stat: 'def', value: p.def, time: duration });
      if (p.spd) addBuff(ctx, unit, { id: id + '_spd', stat: 'spd', value: p.spd, time: duration });
      const r0 = unit.radius;
      if (r0) unit.radius = r0 * Math.sqrt(scale);
      fxCall(ctx, 'pillar', groundAt(posOf(unit)), { color, height: 8, radius: 1.5, life: 0.9 });
      fxCall(ctx, 'explosion', chest(unit), { color, radius: 3.5 * S.vis });
      sfx(ctx, 'roar'); punchCam(S, 1);
      let stopAura = fxCall(ctx, 'aura', unit, color);
      // transformation shockwave
      multiHit(S, S.ult ? 3 : 1, 0.2, () => foesInRadius(ctx, unit, posOf(unit), 4 * S.vis), { knock: 5 },
        (i) => fxCall(ctx, 'ring', groundAt(posOf(unit)), { color, radius: 4 * S.vis * (1 + i * 0.25), life: 0.45, thickness: 0.45 }));
      const restore = () => {
        if (root) root.scale.setScalar(s0);
        if (r0) unit.radius = r0;
        if (typeof stopAura === 'function') safe(stopAura); stopAura = null;
      };
      unit.transformed = true;
      addEffect(ctx, {
        caster: unit, life: duration + 0.35,
        tick(dt, e) {
          if (!root) return;
          const k = e.t < 0.4 ? smooth(e.t / 0.4) : e.t > duration ? 1 - smooth((e.t - duration) / 0.35) : 1;
          root.scale.setScalar(s0 + (big - s0) * k);
        },
        finish() { restore(); unit.transformed = false; fxCall(ctx, 'burst', chest(unit), { color, count: 16, speed: 3, size: 0.2, life: 0.4, kind: 'smoke' }); },
        cancel() { restore(); unit.transformed = false; },
      });
    };
  },

  // rockets/arrows raining on an area
  barrage(S) {
    const { ctx, unit, p, color } = S;
    const count = Math.max(1, p.count || 10), radius = (p.radius || 6), interval = p.interval || 0.12;
    const per = S.power / Math.max(2, count * 0.4);
    const capped = damageCap(S.power * 1.15);
    S.onImpact = () => {
      const c = aimPoint(S, 14, 6); clampToArena(ctx, c);
      fxCall(ctx, 'ring', groundAt(c), { color, radius: radius * S.vis, life: count * interval + 0.3, thickness: 0.15 });
      const origin = chest(unit).setY((posOf(unit).y || 0) + ((unit.rig && unit.rig.height) || 1.8) + 0.5);
      for (let i = 0; i < count; i++) {
        after(ctx, unit, i * interval, () => {
          const list = foesInRadius(ctx, unit, c, radius);
          let at;
          if (list.length && Math.random() < 0.6) { at = posOf(list[(Math.random() * list.length) | 0]).clone(); at.x += rnd(-0.7, 0.7); at.z += rnd(-0.7, 0.7); }
          else { const a = rnd(0, TAU), r = Math.sqrt(Math.random()) * radius; at = c.clone(); at.x += Math.sin(a) * r; at.z += Math.cos(a) * r; }
          const top = origin.clone().lerp(at, 0.5); top.y += 6;
          fxCall(ctx, 'beam', top, groundAt(at), { color, width: 0.25 * S.vis, life: 0.12 });
          fxCall(ctx, 'explosion', at.clone().setY(0.3), { color, radius: 1.5 * S.vis });
          sfx(ctx, i % 3 === 0 ? 'explosion' : (S.skill.sfx || 'shoot'), { vol: 0.5, pitch: rnd(0.9, 1.15) });
          shake(ctx, S.shakeAmt * 0.3);
          const last = i === count - 1;
          for (const t of foesInRadius(ctx, unit, at, 1.6 * S.vis)) capped(t, per, (m) => dmg(ctx, unit, t, m, { kind: 'skill', fx: S.fx, knock: last ? 3 : 0.6, noHitstop: true }));
        });
      }
    };
  },
};

// ---------------------------------------------------------------- support helpers
function addBuff(ctx, u, b) {
  if (ctx.addBuff) { safe(() => ctx.addBuff(u, b)); return; }
  (u.buffs || (u.buffs = [])).push({ ...b, until: now(ctx) + b.time });
}
function trackAura(ctx, caster, u, color, duration) {
  const stop = fxCall(ctx, 'aura', u, color);
  if (typeof stop !== 'function') return;
  addEffect(ctx, { caster, life: duration, keep: true, finish: () => safe(stop), cancel: () => safe(stop) });
}

const SUMMON_KINDS = {
  wolf:    { name: 'Ruh Kurdu',       body: 'beast', height: 1.1, ai: 'melee',  anim: 'brawler', parts: [{ type: 'tail' }, { type: 'fox_ears' }, { type: 'eyes_glow', glow: true }, { type: 'aura', color: 'glow', glow: true }], hit: { dmg: 1, range: 1.8, arc: 90, anim: 'punch' } },
  turret:  { name: 'Savunma Tareti',  body: 'robot', height: 1.2, ai: 'turret', anim: 'gunner',  parts: [{ type: 'arm_cannon', side: 'both' }, { type: 'antenna' }, { type: 'glow_lines', glow: true }], hit: { dmg: 0.8, range: 11, arc: 30, anim: 'shoot', proj: { speed: 26, size: 0.2, kind: 'bullet' } } },
  drone:   { name: 'Savaş Dronu',     body: 'robot', height: 0.9, ai: 'ranged', anim: 'flyer',   parts: [{ type: 'jet_boots', glow: true }, { type: 'helmet_visor' }, { type: 'eyes_glow', glow: true }], hit: { dmg: 0.7, range: 9, arc: 30, anim: 'shoot', proj: { speed: 22, size: 0.2, kind: 'bolt' } } },
  clone:   { name: 'Yanılsama İkizi', body: 'athletic', height: 1.8, ai: 'melee', anim: 'acrobat', parts: [{ type: 'nebula_body', glow: true }, { type: 'eyes_glow', glow: true }], hit: { dmg: 1, range: 2, arc: 100, anim: 'slash' } },
  crystal: { name: 'Kristal Muhafız', body: 'heavy', height: 1.9, ai: 'melee',  anim: 'heavy',   parts: [{ type: 'crystal_head' }, { type: 'spine_crystals', glow: true }, { type: 'crystal_shards', glow: true }], hit: { dmg: 1.2, range: 2.2, arc: 120, anim: 'smash' } },
};
function summonDef(caster, spec, color, duration, S) {
  const kind = SUMMON_KINDS[spec.kind] ? spec.kind : 'wolf';
  const K = SUMMON_KINDS[kind];
  const hp = spec.hp > 5 ? spec.hp : (caster.maxHp || 1000) * (spec.hp || 0.3);
  const atk = spec.atk > 5 ? spec.atk : (caster.atk || 100) * (spec.atk || 0.4);
  let model;
  if (kind === 'clone' && caster.heroDef && caster.heroDef.model) {
    const m = caster.heroDef.model;
    model = { ...m, colors: { ...(m.colors || {}), glow: color }, parts: [...(m.parts || []), { type: 'nebula_body', glow: true }] };
  } else {
    model = { body: K.body, height: K.height, colors: { primary: '#2a3140', secondary: '#4a5568', accent: color, skin: '#8090a0', glow: color }, parts: K.parts };
  }
  const attack = { ...K.hit, knock: 1, fx: S.fx, proj: K.hit.proj ? { ...K.hit.proj, color } : undefined };
  return {
    id: 'summon_' + kind, name: K.name, kind: 'summon', summonKind: kind, owner: caster,
    base: { hp: Math.round(hp), atk: Math.round(atk), def: Math.round((caster.def || 50) * 0.6), crit: 5, spd: kind === 'turret' ? 0 : Math.max(5, (caster.spd || 6) * 1.1) },
    hp: Math.round(hp), atk: Math.round(atk), level: caster.level || 1,
    ai: K.ai, anim: K.anim, attack, model, color, scale: 1, lifetime: duration, stationary: kind === 'turret',
  };
}
function despawn(ctx, u, color) {
  if (!u) return;
  if (u.fallback) { u.alive = false; return; }
  if (!alive(u)) return;
  fxCall(ctx, 'burst', chest(u), { color, count: 14, speed: 3, size: 0.2, life: 0.4, kind: 'smoke' });
  if (ctx.removeUnit) { safe(() => ctx.removeUnit(u)); return; }
  if (ctx.despawn) { safe(() => ctx.despawn(u)); return; }
  u.hp = 0; u.alive = false; u.state = 'dead';
  if (u.anim && u.anim.play) safe(() => u.anim.play('dead'));
}
/** no spawnUnit available: an invisible "spirit" that strikes nearby foes periodically */
function spiritFallback(ctx, caster, pos, def, duration, color, S) {
  const sp = { fallback: true, alive: true, pos: pos.clone() };
  let cd = 0.6;
  addEffect(ctx, {
    caster, life: duration,
    tick(dt) {
      if (!sp.alive) return;
      cd -= dt; if (cd > 0) return; cd = 1;
      const t = pickTarget({ ...ctx, nearest: null }, { side: caster.side, pos: sp.pos, target: null, radius: 0.5 }, 10);
      if (!t) return;
      fxCall(ctx, 'beam', sp.pos.clone().setY(1), chest(t), { color, width: 0.2, life: 0.15 });
      dmg(ctx, caster, t, (def.atk / (caster.atk || 100)) * 0.8, { kind: 'skill', fx: S.fx, knock: 0.5, noHitstop: true });
    },
  });
  return sp;
}

// ---------------------------------------------------------------- update / clear
export function updateSkills(ctx, dt) {
  const st = STATES.get(ctx);
  if (!st) return;
  if (ctx.ended || ctx.over || ctx.done) { clearSkills(ctx); return; }
  if (!(dt > 0)) dt = 0;
  dt = Math.min(dt, 0.1);
  st.clock += dt;
  const list = st.effects;
  const n = list.length;
  const keep = [];
  for (let i = 0; i < n; i++) {
    const e = list[i];
    if (e.dead) continue;
    const c = e.caster;
    const gone = c && (!alive(c) || (e.channel && !present(c)));
    if (gone && !e.keep) { e.dead = true; e.cancel && safe(() => e.cancel(e, 'caster')); continue; }
    e.t += dt;
    if (e.tick) safe(() => e.tick(dt, e));
    if (e.t >= e.life) { e.dead = true; e.finish && safe(() => e.finish(e)); continue; }
    keep.push(e);
  }
  // effects pushed during this update (index ≥ n) survive untouched
  for (let i = n; i < list.length; i++) if (!list[i].dead) keep.push(list[i]);
  st.effects = keep;
}

export function clearSkills(ctx) {
  const st = STATES.get(ctx);
  if (!st) return;
  const list = st.effects;
  st.effects = [];
  for (const e of list) { if (e.dead) continue; e.dead = true; e.cancel && safe(() => e.cancel(e, 'clear')); }
  STATES.delete(ctx);
}

/** debug/test helper: number of live effects for ctx */
export function activeSkillEffects(ctx) { const st = STATES.get(ctx); return st ? st.effects.length : 0; }
export const SKILL_TYPES = Object.keys(TYPES);
