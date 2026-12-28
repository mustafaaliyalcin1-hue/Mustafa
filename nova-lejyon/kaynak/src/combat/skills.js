// NOVA LEJYON — combat skills (agent: skills v1, extended by skills-v2)
// basicHit(ctx, unit, hit, comboIdx)  — one hit of a basic combo (melee cone or projectile)
// heavyHit(ctx, unit, hit)            — v2 charged heavy attack (bigger arc, launch / knock-down, breaks destructibles)
// airHit(ctx, unit, hit)              — v2 aerial attack (juggles airborne targets; hit.down = plunge/spike to the ground)
// castSkill(ctx, unit, skill) → bool  — cast any SkillType (v1 types here, the 22 v2 types via skills2.castSkill2)
// updateSkills(ctx, dt)               — advances ongoing effects (movement, beams, zones, summons, buffs...) + skills2
// clearSkills(ctx)                    — cancel everything (battle end) + skills2
// launchUnit(ctx, u, height) / keepAirborne(ctx, u, sec) — knock-up helpers (use ctx mover when present)
//
// Ongoing effects live in a per-ctx list (WeakMap keyed by ctx). Every effect has:
//   { caster, t, life, channel?, keep?, tick(dt,e)?, finish(e)?, cancel(e, reason)? }
// finish() runs when life is reached, cancel() when the caster dies/leaves or clearSkills() runs.
//
// ---- v2 integration (what other modules can rely on) ------------------------------------------------------
//  * skill.element ('fire'…, or '{hero}' = caster's heroDef.element) → every damaging skill hit calls
//    elements.applyElement(ctx, caster, target, element, power) (throttled: same caster+target ≥0.4 s apart).
//    skill.status {id, chance, time} → elements.addStatus(ctx, target, id, {time, stacks:1, src}) (≤1 roll per target per 0.5 s).
//    Skills without .element apply nothing (v1 behaviour). Heavy hits apply hit.element || hero element || 'physical'
//    (so ice-chill + heavy can "Parçalanma"); air hits / combo finishers apply hit.element || hero element (weaker).
//  * Traits: castSkill fires fireTrait(ctx, unit, 'onSkill', skill) (ults too) and, for ultimates, 'onUlt'. Every hit
//    that goes through skills.js (skills, basic, heavy, air) fires 'onHit'(target, info) and, on crits, 'onCrit',
//    info = { dmg, amount, kind:'skill'|'ult'|'basic'|'heavy'|'air', skill?, heavy?, air?, crit, comboIdx?, finisher? }.
//    Crit is read from opts.out.crit (ctx.damage may fill the `out` object we pass) or ctx.lastHit {target, crit, time}.
//    battle.js v2 fires these itself (onSkill/onUlt in ctx._castSkill, onHit/onCrit in ctx.damage), so inside a battle
//    ctx (ctx._castSkill present) skills.js skips them — and the skill/ult hero sound + ult camera shot, which battle
//    also does. Override with ctx.skillHooksInBattle / ctx.hitTraitsInDamage (true = battle does it, false = skills.js).
//    Damage opts from skills.js never carry .element/.status (skills.js applies them itself → no double application);
//    heavy hits pass opts.heavy = true, air hits opts.air = true.
//  * Skill level multiplier: power × unit.skillMult?.[idx] (idx = index in unit.skillDefs/heroDef.skills; default 1).
//    NOTE: v1 battle.js already folds progression.skillMult into skill.power — use one of the two, not both.
//  * Per-hero sounds: ctx.audio.hero(unit, 'attack'|'heavy'|'skill'|'ult') for hero units when present, else old sfx.
//  * Ultimates of hero-side units call (ctx.director || ctx.camera).shot('ult', {target: unit, skill}) outside battle.js.
//  * Destructibles: heavy hits, air plunges, leaps and ultimate impacts call ctx.destruct.areaHit(ctx, center, radius, force).
//  * Movers: a unit's mover is unit.mover || ctx.mover(unit) (if a function) || ctx.mover.get(unit) || ctx.movers.get(unit).
//    launch → mover.launch(height); air juggle → mover.airHold(sec) (or mover.onAirHit(sec)); spike → mover.slam().
//    Without a mover a small built-in parabola (gravity 26) is used. unit.airHitAt = ctx.time after an air hit.
//
// ---- api passed to skills2.castSkill2(ctx, unit, skill, api) -------------------------------------------------
//  A fresh object per cast. Every function that takes ctx accepts it OPTIONALLY as first argument
//  (api.dealHit(ctx, unit, t, 2) and api.dealHit(unit, t, 2) are the same). Values:
//   api.S            — cast info { skill, unit, type, p (params), ult, power (× atk, already × skillMult), color, fx,
//                      element, target (unit|null aimed at cast time), dur (clip s), hitAt, vis (ult 1.4 / 1),
//                      heavy, shakeAmt }  (same fields: api.skill, api.power, api.ult, api.color, api.params, api.element,
//                      api.aimTarget, api.fxKey)
//   api.THREE, api.TAU, api.clamp, api.smooth, api.easeOut, api.rnd
//  Functions:
//   target(unit, maxDist?) → unit|null          foes(unit), allies(unit) → Unit[]
//   foesInRadius(unit, center, r), foesInCone(unit, range, arcDeg), foesOnSegment(unit, a, b, width) → Unit[]
//   dealHit(src, tgt, mult, opts?) → dmg number (applies skill element/status + onHit/onCrit traits); alias hit()
//   multiHit(ticks, interval, query(i)→Unit[], opts?{total,knock,tickKnock,stun,crit}, onTick?(i,list,last))
//   startEffect({caster, life, tick(dt,e), finish(e), cancel(e,reason), keep?, channel?}) → e   (alias effect())
//   after(caster, delay, fn, keep?)             moveTo(unit, toVec3, time, {height?, ease?, channel?, onStep, onEnd})
//   playAnim(unit, clipName, fallbackClip, {onHit, hitAt, loop, speed})   (if you play the caster's clip yourself,
//                                                 castSkill won't; otherwise it plays 'skill_'+skill.anim)
//   onImpact(fn)  — fn runs at the caster clip's hit frame (or dur*hitAt+0.05 s);  busy(sec) — extend caster busy time
//   fx(name, ...args) (ctx.fx[name] guarded) · fxColor(unit?, skill?) → '#hex' · sfx(name, opts) · shake(a) · hitstop(ms)
//   punch(k=1) — shake+hitstop scaled by skill power · shoot(unit, {pos, dir, speed, range, radius, mult, color, kind,
//   pierce, homing, fx, knock, target, onHit(t)}) · heal(u, amountAbs) · addBuff(u, {id, stat, value, time})
//   stun(u, sec) · slow(u, factor, sec) · launch(u, height) · keepAirborne(u, sec) · summon(specUnit, pos, duration) → unit
//   applyElement(t, element?, power?) · addStatus(t, id, {time, stacks}) · areaHit(center, radius, force)
//   trait(u, hook, ...args) · posOf(u) · chest(u) · fwd(angle) · faceToward(u, vec) · setFacing(u, a) · facingOf(u)
//   distXZ(a, b) · rad(u) · clampToArena(vec) · groundAt(vec) · aimPoint(maxD, defD) · present(u) · alive(u) · now()
//  castSkill2 returns true when it handled the type; false → skills.js runs a v1-based fallback for that type.
import * as THREE from 'three';
import { emit } from '../core/events.js';
import * as E from './elements.js';
import * as T from './traits.js';
import * as S2 from './skills2.js';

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
function colorOf(unit, skill) {
  let c = skill && skill.color;
  if (typeof c === 'string' && c[0] === '{') c = elementColor(resolveElement(unit, skill.element) || heroElement(unit)) || null;
  return unit.fxColor || c || (skill && elementColor(resolveElement(unit, skill.element))) || unit.color || '#66e0ff';
}

/** damage wrapper — mult is × caster atk (ctx.damage applies def/crit) */
function dmg(ctx, src, tgt, mult, opts = {}) {
  if (!present(tgt) || !(mult > 0)) return 0;
  const rs = src && src._randStatus;
  if (rs && rs.until > now(ctx) && Math.random() < 0.4) safe(() => E.addStatus(ctx, tgt, rs.pool[Math.floor(Math.random() * rs.pool.length)], { src, time: 2.2 }));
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

// ---------------------------------------------------------------- v2: elements / traits / sounds / movers
/** element of a skill/hit for this caster ('{hero}' → caster's hero element) */
function heroElement(u) { return (u && ((u.heroDef && u.heroDef.element) || (u.def && u.def.element) || u.element)) || null; }
function resolveElement(unit, el) {
  if (!el) return null;
  if (el === '{hero}' || el === 'hero') return heroElement(unit);
  return typeof el === 'string' ? el : null;
}
function elementColor(el) { const d = el && E.ELEMENTS && E.ELEMENTS[el]; return (d && d.color) || null; }

// throttle: WeakMap<target, Map<src, lastTime>>
const ELEM_T = new WeakMap();
function throttled(map, ctx, src, tgt, gap) {
  let m = map.get(tgt);
  if (!m) { m = new Map(); map.set(tgt, m); }
  const last = m.get(src), t = now(ctx);
  if (last !== undefined && t - last < gap && t >= last) return true;
  m.set(src, t);
  return false;
}
/** guarded elements.applyElement (throttled per caster/target) */
function applyEl(ctx, src, tgt, el, power = 1, gap = 0.4) {
  if (!el || !present(tgt) || typeof E.applyElement !== 'function') return false;
  if (gap > 0 && throttled(ELEM_T, ctx, src, tgt, gap)) return false;
  safe(() => E.applyElement(ctx, src, tgt, el, power));
  return true;
}
function addSt(ctx, src, tgt, id, o = {}) {
  if (!id || !present(tgt) || typeof E.addStatus !== 'function') return false;
  safe(() => E.addStatus(ctx, tgt, id, { time: o.time || 3, stacks: o.stacks || 1, src }));
  return true;
}
/** guarded traits.fireTrait */
function fire(ctx, unit, hook, ...args) {
  if (!unit || typeof T.fireTrait !== 'function') return undefined;
  return safe(() => T.fireTrait(ctx, unit, hook, ...args));
}
/** battle.js v2 already fires onSkill/onUlt + skill/ult hero sounds + ult camera shot in ctx._castSkill, and
 *  onHit/onCrit + heavy destructible/camera punch inside ctx.damage. Explicit flags win:
 *  ctx.skillHooksInBattle (cast-time hooks) / ctx.hitTraitsInDamage (hit hooks); default = battle ctx detected. */
const castHooksOwned = (ctx) => ctx.skillHooksInBattle ?? (typeof ctx._castSkill === 'function');
const hitHooksOwned = (ctx) => ctx.hitTraitsInDamage ?? (typeof ctx._castSkill === 'function');
let traitDepth = 0; // re-entrancy guard (a trait that re-casts a skill must not loop forever)
function hitTraits(ctx, src, tgt, amount, info, opts) {
  if (hitHooksOwned(ctx) || traitDepth > 1 || !(amount > 0)) return;
  const lh = ctx.lastHit;
  info.crit = !!((opts && opts.out && opts.out.crit) || (opts && opts.crit === true) || (lh && lh.target === tgt && lh.crit && lh.time === ctx.time));
  info.amount = amount; info.dmg = amount;
  traitDepth++;
  try {
    fire(ctx, src, 'onHit', tgt, info);
    if (info.crit) fire(ctx, src, 'onCrit', tgt, info);
  } finally { traitDepth--; }
}
/** camera director (ctx.director from camera.js, mirrored onto ctx.camera by battle.js) having method k */
function camOf(ctx, k) {
  for (const c of [ctx.director, ctx.camera]) if (c && typeof c[k] === 'function') return c;
  return null;
}
const isHeroUnit = (u) => !!u && u.kind !== 'summon' && (!!u.heroDef || u.kind === 'hero');
const heroAudio = (ctx, unit) => { const a = ctx.audio, r = a && (a.__real || a); return !!(r && typeof r.hero === 'function' && isHeroUnit(unit)); };
/** per-hero synthesized sound (audio.hero) → true if played */
function heroSfx(ctx, unit, ev, opts) {
  const a = ctx.audio;
  const real = a && (a.__real || a);   // battle.js wraps audio in a proxy that turns missing members into no-ops
  if (!a || !real || typeof real.hero !== 'function' || !isHeroUnit(unit)) return false;
  safe(() => a.hero(unit, ev, opts));
  return true;
}
/** destructibles: ctx.destruct is the populated system (areaHit(center, r, force, opts)); a module namespace
 *  (has populate) takes ctx first. force ≈ 1 basic, 2-3 heavy, skill power for skills. */
function areaHit(ctx, center, radius, force = 1, src = null) {
  const d = ctx.destruct;
  if (!d || typeof d.areaHit !== 'function' || !center || !(radius > 0)) return;
  const o = src ? { src } : undefined;
  if (typeof d.populate === 'function') safe(() => d.areaHit(ctx, center, radius, force, o));
  else safe(() => d.areaHit(center, radius, force, o));
}
function smash(S, center, radius, k = 1) { areaHit(S.ctx, center, radius, clamp(S.power * k, 1, 9), S.unit); }

/** element-aware damage for skills: S = cast state */
function sdmg(S, t, mult, opts = {}) {
  const { ctx, unit } = S;
  if (!present(t) || !(mult > 0)) return 0;
  if (!opts.out) opts.out = {};
  const v = dmg(ctx, unit, t, mult, opts);
  if (v > 0) onSkillHit(S, t, v, opts);
  return v;
}
function onSkillHit(S, t, v, opts) {
  const { ctx, unit } = S;
  if (S.element) applyEl(ctx, unit, t, S.element, S.ult ? 1.5 : 1, 0.4);
  const st = S.status;
  if (st && st.id) {
    const seen = S.statusT || (S.statusT = new Map());
    const last = seen.get(t);
    if (last === undefined || now(ctx) - last >= 0.5) {
      seen.set(t, now(ctx));
      if (Math.random() < (st.chance ?? 1)) addSt(ctx, unit, t, st.id, { time: st.time || 3 });
    }
  }
  hitTraits(ctx, unit, t, v, { kind: S.ult ? 'ult' : 'skill', skill: S.skill, ult: S.ult, mult: opts.mult, element: S.element }, opts);
}

// ---- movers / airborne
function moverOf(ctx, u) {
  if (!u) return null;
  if (u.mover) return u.mover;
  const m = ctx.mover;
  if (typeof m === 'function') return safe(() => m(u)) || null;
  if (m && typeof m.get === 'function') return safe(() => m.get(u)) || null;
  const ms = ctx.movers;
  if (ms && typeof ms.get === 'function') return safe(() => ms.get(u)) || null;
  if (typeof ctx.moverOf === 'function') return safe(() => ctx.moverOf(u)) || null;
  return null;
}
const isBoss = (u) => u.kind === 'boss' || (u.def && u.def.kind === 'boss');
const AIR = new WeakMap(); // built-in airborne state when there is no mover
const GRAV = 26;
/** knock a unit up (bosses only flinch). returns true if launched */
function launchUnit(ctx, u, height = 2.5) {
  if (!present(u) || !(height > 0)) return false;
  if (isBoss(u)) { if (ctx.stun) safe(() => ctx.stun(u, 0.25)); return false; }
  const m = moverOf(ctx, u);
  if (m && typeof m.launch === 'function') { safe(() => m.launch(height)); return true; }
  const vy = Math.sqrt(2 * GRAV * height), air = 2 * vy / GRAV;
  if (ctx.stun) safe(() => ctx.stun(u, air + 0.25));
  let st = AIR.get(u);
  if (st && !st.e.dead) { st.vy = Math.max(st.vy, vy); return true; }
  st = { vy, hold: 0, e: null };
  AIR.set(u, st);
  const p0 = posOf(u);
  const base = 0;
  st.e = addEffect(ctx, {
    caster: u, life: 8,
    tick(dt, e) {
      const p = posOf(u);
      const g = st.hold > now(ctx) ? GRAV * 0.25 : GRAV;
      st.vy -= g * dt; p.y = (p.y || 0) + st.vy * dt;
      if (p.y <= base && st.vy < 0) { p.y = base; e.life = 0; }
    },
    finish() { posOf(u).y = base; AIR.delete(u); if (st.slam) { fxCall(ctx, 'ring', groundAt(posOf(u)), { color: '#c8b89a', radius: 1.6, life: 0.35, thickness: 0.3 }); sfx(ctx, 'land', { vol: 0.6 }); } },
    cancel() { posOf(u).y = base; AIR.delete(u); },
  });
  if (p0.y < 0.01) p0.y = 0.01;
  return true;
}
/** keep an airborne unit afloat (gravity ×0.25) for sec — air combos */
function keepAirborne(ctx, u, sec = 0.6, pop = 0) {
  if (!present(u)) return false;
  u.airHitAt = now(ctx);   // battle.js built-in mover: gravity ×0.25 for 0.6 s after unit.airHitAt
  const m = moverOf(ctx, u);
  if (m) {
    // movement.js: airHang(sec) floats an airborne unit; juggle(pop) also pops a launched target a bit
    if (pop && typeof m.juggle === 'function' && safe(() => m.juggle(pop))) return true;
    for (const k of ['airHang', 'airHold', 'onAirHit']) if (typeof m[k] === 'function') { safe(() => m[k](sec)); return true; }
    return false;
  }
  const st = AIR.get(u);
  if (!st) return false;
  st.hold = now(ctx) + sec; if (st.vy < 1.5) st.vy = 1.5;
  if (ctx.stun) safe(() => ctx.stun(u, sec + 0.3));
  return true;
}
/** drive an airborne unit into the ground */
function slamDown(ctx, u) {
  const m = moverOf(ctx, u);
  if (m && typeof m.slam === 'function') { safe(() => m.slam()); return true; }
  const st = AIR.get(u);
  if (st) { st.vy = Math.min(st.vy, -22); st.hold = 0; st.slam = true; return true; }
  return false;
}
const airborne = (ctx, u) => (posOf(u).y || 0) > 0.35 || !!AIR.get(u) || (moverOf(ctx, u) && moverOf(ctx, u).grounded === false);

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
    if (hit.sfx || !heroSfx(ctx, unit, 'attack', { combo: comboIdx, finisher })) sfx(ctx, hit.sfx || ATTACK_SFX[animName] || 'hit', { vol: finisher ? 1 : 0.8, pitch: 1 + comboIdx * 0.04 });
    const el = finisher ? (resolveElement(unit, hit.element) || heroElement(unit)) : resolveElement(unit, hit.element);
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
        target, hitInfo: { kind: 'basic', comboIdx, comboLen, finisher, mult: hit.dmg || 1, element: el }, element: el, elPower: 0.6,
      });
    } else {
      const facing = facingOf(unit);
      const sp = chest(unit).addScaledVector(fwd(facing), 0.4);
      fxCall(ctx, 'slash', sp, facing, { color, radius: Math.max(1.2, range * 0.9), arc, finisher });
      const hits = foesInCone(ctx, unit, range, arc);
      for (const t of hits) {
        const o = { kind: 'basic', knock: hit.knock || (finisher ? 2 : 0.5), fx: hit.fx, noHitstop: !finisher, out: {} };
        const v = dmg(ctx, unit, t, hit.dmg || 1, o);
        if (v > 0) { if (el) applyEl(ctx, unit, t, el, 0.6, 0.6); hitTraits(ctx, unit, t, v, { kind: 'basic', comboIdx, comboLen, finisher, mult: hit.dmg || 1, element: el }, o); }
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
  // v2: element / status / traits on projectile hits (battle's projectile system does the damage itself)
  if (o.S || o.hitInfo || o.element) {
    const user = o.onHit, S = o.S, info = o.hitInfo, el = o.element, elP = o.elPower || 1;
    o.onHit = (t, pr) => {
      if (t) {
        const amount = (unit.atk || 100) * (o.mult || 0);
        if (S) onSkillHit(S, t, amount, {});
        else {
          if (el) applyEl(ctx, unit, t, el, elP, 0.6);
          if (info) hitTraits(ctx, unit, t, amount, { ...info }, {});
        }
      }
      if (user) return user(t, pr);
    };
  }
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
  after(ctx, unit, flight, () => { if (present(t)) { const v = dmg(ctx, unit, t, o.mult, { kind: o.basic ? 'basic' : 'skill', knock: o.knock, fx: o.fx }); if (v > 0 && o.onHit) o.onHit(t); } }, true);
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
  if (!unit || !skill || !alive(unit) || unit.state === 'stun' || unit.stunUntil > now(ctx)) return false;
  const v2 = V2_SET.has(skill.type);
  const type = TYPES[skill.type] ? skill.type : v2 ? skill.type : 'aoe';
  const p = skill.params || {};
  const ult = !!skill.ult;
  // params.random: hits of this cast roll a random status from the pool (chaos kits)
  if (Array.isArray(p.random) && p.random.length) unit._randStatus = { pool: p.random, until: now(ctx) + Math.max(2, (p.duration || 0) + 1.5) };
  // skill slot (cooldowns + level multiplier)
  const defs = unit.skillDefs || (unit.heroDef && unit.heroDef.skills) || (unit.def && unit.def.skills);
  let idx = Array.isArray(defs) ? defs.indexOf(skill) : -1;
  const slot = idx >= 0 ? idx : (ult ? 3 : -1);
  const lvMult = slot >= 0 && unit.skillMult ? Number(unit.skillMult[slot]) : NaN;
  const power = (skill.power || (ult ? 6 : 2.5)) * (lvMult > 0 && isFinite(lvMult) ? lvMult : 1);
  const color = colorOf(unit, skill);
  const element = resolveElement(unit, skill.element);
  let fxKey = skill.fx || 'energy';
  if (typeof fxKey === 'string' && fxKey[0] === '{') fxKey = (element && element !== 'poison' ? element : null) || (element === 'poison' ? 'nature' : 'energy');
  const anim = skill.anim || 'cast';
  const [defDur, hitAt] = SKILL_CLIP[anim] || SKILL_CLIP.cast;
  const clip = 'skill_' + anim;
  let dur = clipDur(unit, clip, defDur * (ult ? 1.15 : 1));
  const maxDist = { projectile: 25, beam: (p.length || 12) + 2, pull: (p.range || 8) + 2, leap: (p.dist || 7) + 4, dash: (p.dist || 6) + 4, ...V2_RANGE(p) }[type] || 16;
  const target = pickTarget(ctx, unit, maxDist);
  if (target) faceToward(unit, posOf(target));

  const S = {
    ctx, unit, skill, type, p, ult, power, color, target, anim, clip, dur, hitAt,
    vis: ult ? 1.4 : 1, fx: fxKey, heavy: ult || power >= 4,
    shakeAmt: clamp(power / 12, 0.08, 0.45) + (ult ? 0.25 : 0),
    onImpact: null, extraBusy: 0,
    element, status: skill.status && typeof skill.status === 'object' ? skill.status : null, slot,
    animPlayed: false, apiUsed: false,
  };

  const owned = castHooksOwned(ctx);
  const delegate = v2 && typeof S2.castSkill2 === 'function';
  if (ult) {
    if (ctx.slowmo) safe(() => ctx.slowmo(0.35, 0.5));
    fxCall(ctx, 'flash', color, 0.55);
    if (!owned && !delegate) heroSfx(ctx, unit, 'ult', { skill });   // battle / skills2 play it themselves
    if (!heroAudio(ctx, unit)) sfx(ctx, 'ult');                        // fallback: generic ult sting
    shake(ctx, 0.3);
    trackAura(ctx, unit, unit, color, 1.5);
    fxCall(ctx, 'ring', posOf(unit).clone().setY(0.05), { color, radius: 3.5, life: 0.6, thickness: 0.4 });
    const cam = !owned && camOf(ctx, 'shot');
    if (cam && unit.side === 'hero' && unit.kind !== 'summon') {
      safe(() => { const r = cam.shot('ult', { target: unit, skill }); if (r && typeof r.catch === 'function') r.catch(() => {}); });
    }
  } else if (!owned && !delegate) heroSfx(ctx, unit, 'skill', { skill });
  const castFx = () => {
    sfx(ctx, skill.sfx || 'magic');
    fxCall(ctx, 'burst', chest(unit), { color, count: ult ? 30 : 14, speed: 3, size: 0.2, life: 0.4, kind: 'star' });
  };
  if (!delegate) castFx();   // skills2 plays its own cast sound / burst / hero sound

  // traits: before the mechanics so buff-on-cast traits affect this skill
  if (!owned && traitDepth <= 1) {
    traitDepth++;
    try { fire(ctx, unit, 'onSkill', skill, S); if (ult) fire(ctx, unit, 'onUlt', skill, S); } finally { traitDepth--; }
  }

  if (v2) {
    let handled = false;
    if (delegate) {
      const api = makeApi(S);
      // notice whether castSkill2 plays the caster's clip itself (then we must not restart it)
      const an = unit.anim, play0 = an && an.play;
      const own = !!an && Object.prototype.hasOwnProperty.call(an, 'play');
      let patched = false;
      if (typeof play0 === 'function') { try { an.play = function (...a) { S.animPlayed = true; return play0.apply(this, a); }; patched = an.play !== play0; } catch (e) { patched = false; } }
      traitDepth++;
      try { handled = !!S2.castSkill2(ctx, unit, skill, api) || S.apiUsed; } catch (e) { console.warn('[skills] castSkill2', e); handled = S.apiUsed; } finally {
        traitDepth--;
        if (patched) { try { if (own) an.play = play0; else delete an.play; } catch (e) { /* frozen animator: leave it */ } }
      }
      if (!handled) { S.animPlayed = false; castFx(); if (!ult && !owned) heroSfx(ctx, unit, 'skill', { skill }); }
    }
    if (!handled) safe(() => v2Fallback(S));
  } else safe(() => TYPES[type](S));

  const busy = now(ctx) + Math.max(dur, S.extraBusy);
  unit.busyUntil = v2 ? Math.max(unit.busyUntil || 0, busy) : busy;   // skills2 may have set a longer channel
  if (alive(unit)) unit.state = 'skill';

  let fired = false;
  const impact = () => { if (fired) return; fired = true; if (alive(unit) && S.onImpact) safe(() => S.onImpact()); };
  if (!S.animPlayed) playAnim(unit, clip, 'skill_cast', { onHit: impact, hitAt, speed: 1 });
  if (S.onImpact) after(ctx, unit, dur * hitAt + 0.05, impact);

  // cooldown bookkeeping (only if caller hasn't set it)
  if (idx >= 0 && Array.isArray(unit.cds) && !(unit.cds[idx] > 0)) unit.cds[idx] = skill.cd || 8;

  if (!ctx.ownsSkillEvents && unit.side === 'hero' && (unit.kind === 'hero' || unit.heroDef)) {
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
        sdmg(S, t, per, {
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
            sdmg(S, t, pathPower, { kind: 'skill', fx: S.fx, knock: S.heavy ? 4 : 2.5, noHitstop: true });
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
            sfx(ctx, 'explosion'); smash(S, end, 4 * S.vis);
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
          smash(S, at, radius * S.vis);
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
      smash(S, c, radius * S.vis, S.ult ? 1 : 0.7);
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
              fx: S.fx, knock: S.heavy ? 3 : 1.5, target: S.target, S,
              onHit: (t) => {
                fxCall(ctx, 'byKey', S.fx, chest(t), { color, radius: 1.2 * S.vis, power: 0.6 });
                if (S.ult) { fxCall(ctx, 'explosion', chest(t), { color, radius: 2.2 }); shake(ctx, 0.25); }
              },
            });
            if (p.returns) {
              const rng = p.range || 20, spd = p.speed || 18, end = origin.clone().addScaledVector(dir, rng);
              after(ctx, unit, rng / spd, () => {
                if (!alive(unit)) return;
                const home = chest(unit), back = home.clone().sub(end); back.y = 0; const dist = back.length() || 1; back.multiplyScalar(1 / dist);
                shoot(ctx, unit, { pos: end, dir: back, speed: spd * 1.15, range: dist, radius: (p.size || 0.45) * S.vis, mult: per * 0.7, color, kind: p.kind || 'disc', pierce: true, fx: S.fx, knock: 1, S });
              });
            }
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
              sdmg(S, u, per, { kind: 'skill', fx: S.fx, knock: n === ticks ? 3 : 0.4, noHitstop: true });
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
          smash(S, at, 1.8 * S.vis, 0.3);
          sfx(ctx, lightning ? 'thunder' : 'explosion', { vol: 0.6, pitch: rnd(0.9, 1.1) });
          shake(ctx, S.shakeAmt * 0.4);
          const last = i === strikes - 1;
          for (const t of foesInRadius(ctx, unit, at, 1.6 * S.vis)) capped(t, per, (m) => sdmg(S, t, m, { kind: 'skill', fx: S.fx, knock: last ? 3 : 0.8, noHitstop: true }));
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
            for (const t of foesInRadius(ctx, unit, c, radius)) sdmg(S, t, per, { kind: 'skill', fx: S.fx, knock: 0, noHitstop: true });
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
              sdmg(S, t, per, { kind: 'skill', fx: S.fx, knock: 0, noHitstop: true });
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
        if (p.cleanse) safe(() => { const NEG = ['burn','chill','freeze','shock','poison','bleed','mark','weaken','armorbreak','slow','stun','silence']; for (const id of NEG) E.removeStatus?.(ctx, u, id); u.stunUntil = 0; u.slowUntil = 0; });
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
        sdmg(S, t, S.power * 0.3, { kind: 'skill', fx: S.fx, knock: 0, noHitstop: true });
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
              sdmg(S, t, S.power * 0.7, { kind: 'skill', fx: S.fx, knock: 3, noHitstop: true });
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
          if (i % 2 === 0) smash(S, at, 1.6 * S.vis, 0.3);
          sfx(ctx, i % 3 === 0 ? 'explosion' : (S.skill.sfx || 'shoot'), { vol: 0.5, pitch: rnd(0.9, 1.15) });
          shake(ctx, S.shakeAmt * 0.3);
          const last = i === count - 1;
          for (const t of foesInRadius(ctx, unit, at, 1.6 * S.vis)) capped(t, per, (m) => sdmg(S, t, m, { kind: 'skill', fx: S.fx, knock: last ? 3 : 0.6, noHitstop: true }));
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
      sdmg(S, t, (def.atk / (caster.atk || 100)) * 0.8, { kind: 'skill', fx: S.fx, knock: 0.5, noHitstop: true });
    },
  });
  return sp;
}

// ---------------------------------------------------------------- v2 skill types (dispatch + fallback)
export const V2_TYPES = ['chain', 'ricochet', 'clone', 'blink_strike', 'wall', 'mine', 'rain', 'orbit', 'charge_shot', 'air_launch',
  'ground_spike', 'mark', 'drain', 'taunt', 'reflect', 'revive', 'whirl', 'shockwave', 'portal', 'time_rewind', 'fly_dive', 'beam_sweep'];
const V2_SET = new Set(V2_TYPES);
/** targeting distance for v2 types */
function V2_RANGE(p) {
  return {
    chain: (p.range || 7) + 6, ricochet: 22, blink_strike: (p.range || 8) + 2, charge_shot: (p.length || 16) + 2,
    ground_spike: (p.length || 10) + 2, shockwave: (p.length || 12) + 2, beam_sweep: (p.length || 12) + 2, mark: 18,
    fly_dive: 14, portal: (p.dist || 8) + 4, air_launch: (p.radius || 4) + 6, whirl: 10, rain: 14, mine: 12, wall: 12,
  };
}
const num = (v, d) => (Array.isArray(v) ? (v[0] + v[1]) / 2 : (typeof v === 'number' && isFinite(v) ? v : d));
/**
 * Used only when skills2.castSkill2 is missing, throws before doing anything, or returns false:
 * each v2 type is played as the closest v1 type (with translated params) plus a small extra, so every hero still works.
 */
const V2_FALLBACK = {
  chain: (p) => ({ type: 'storm', p: { radius: num(p.range, 7), strikes: Math.max(3, Math.round(num(p.jumps, 4)) + 1), interval: 0.12 } }),
  ricochet: (p) => ({ type: 'projectile', p: { count: 1, speed: num(p.speed, 22), pierce: Math.max(1, Math.round(num(p.bounces, 3))), homing: true, kind: 'blade' } }),
  clone: (p) => ({ type: 'summon', p: { count: Math.max(1, Math.round(num(p.count, 2))), duration: num(p.duration, 8), unit: { kind: 'clone', hp: 0.25, atk: 0.4 } } }),
  blink_strike: (p) => ({ type: 'teleport', p: { dist: num(p.range, 8), then: { type: 'aoe', radius: 2.6, hits: Math.max(1, Math.round(num(p.hits, 3))), interval: 0.12 } } }),
  wall: (p) => ({ type: 'zone', p: { radius: Math.max(2, num(p.length, 6) / 2), duration: num(p.duration, 4), ticks: 8, slow: 0.5 } }),
  mine: (p) => ({ type: 'zone', p: { radius: num(p.radius, 2.5) + 1, duration: 5, ticks: 4 } }),
  rain: (p) => ({ type: 'barrage', p: { radius: num(p.radius, 6), count: Math.max(4, Math.round(num(p.count, 12))), interval: Math.max(0.06, num(p.duration, 2) / Math.max(4, num(p.count, 12))) } }),
  orbit: (p) => ({ type: 'aoe', p: { radius: num(p.radius, 2.5) + 0.8, hits: Math.max(2, Math.round(num(p.duration, 4) / 0.5)), interval: 0.5 } }),
  charge_shot: (p) => ({ type: 'beam', p: { length: num(p.length, 16), width: num(p.width, 1.6), duration: 0.45, ticks: 2 } }),
  air_launch: (p) => ({ type: 'aoe', p: { radius: num(p.radius, 4) }, post: 'launch', height: num(p.height, 3) }),
  ground_spike: (p) => ({ type: 'cone', p: { range: num(p.length, 10), arc: 40, hits: Math.max(1, Math.min(4, Math.round(num(p.count, 5) / 2))) }, post: 'launch', height: 1.6 }),
  mark: () => ({ type: 'projectile', p: { count: 1, speed: 26, homing: true, kind: 'arrow' } }),
  drain: (p) => ({ type: 'zone', p: { radius: num(p.radius, 4), duration: num(p.duration, 3), ticks: 6 }, post: 'drain', frac: num(p.lifesteal, 0.3) }),
  taunt: (p) => ({ type: 'aoe', p: { radius: num(p.radius, 6) }, post: 'taunt', time: num(p.duration, 3) }),
  reflect: (p) => ({ type: 'shield', p: { amount: 0.2 + num(p.frac, 0.4) * 0.3, duration: num(p.duration, 4) } }),
  revive: (p) => ({ type: 'heal', p: { amount: num(p.hp, 0.3), team: true }, post: 'revive', hp: num(p.hp, 0.3) }),
  whirl: (p) => ({ type: 'aoe', p: { radius: num(p.radius, 3.5), hits: Math.max(2, Math.round(num(p.duration, 2) / 0.25)), interval: 0.25 } }),
  shockwave: (p) => ({ type: 'cone', p: { range: num(p.length, 12), arc: 45 } }),
  portal: (p) => ({ type: 'teleport', p: { dist: num(p.dist, 8), then: { type: 'aoe', radius: 3.5 } } }),
  time_rewind: () => ({ type: 'heal', p: { amount: 0.25 } }),
  fly_dive: (p) => ({ type: 'leap', p: { dist: 9, radius: num(p.radius, 4.5) } }),
  beam_sweep: (p) => ({ type: 'beam', p: { length: num(p.length, 12), width: num(p.width, 1.4), duration: num(p.duration, 1.6), ticks: 8 } }),
};
function v2Fallback(S) {
  const make = V2_FALLBACK[S.type];
  const m = make ? make(S.p) : { type: 'aoe', p: { radius: 4 } };
  const { ctx, unit } = S;
  S.v2type = S.type; S.type = m.type; S.p = m.p;
  safe(() => TYPES[m.type](S));
  if (!m.post) return;
  const inner = S.onImpact;
  const post = () => {
    if (m.post === 'launch') {
      const r = (S.p.radius || S.p.range || 4) * S.vis;
      const list = m.type === 'cone' ? foesInCone(ctx, unit, S.p.range, S.p.arc) : foesInRadius(ctx, unit, posOf(unit), r);
      for (const t of list) launchUnit(ctx, t, m.height);
    } else if (m.post === 'drain') {
      const heal = (unit.atk || 100) * S.power * m.frac;
      if (ctx.heal) safe(() => ctx.heal(unit, heal)); else unit.hp = Math.min(unit.maxHp || unit.hp + heal, unit.hp + heal);
    } else if (m.post === 'taunt') {
      for (const t of foesInRadius(ctx, unit, posOf(unit), (S.p.radius || 6) * 1.2)) { t.target = unit; t.tauntedBy = unit; t.tauntUntil = now(ctx) + m.time; }
      addBuff(ctx, unit, { id: (S.skill.id || 'taunt') + '_def', stat: 'def', value: 0.3, time: m.time });
    } else if (m.post === 'revive' && typeof ctx.revive === 'function') {
      for (const u of (ctx.units || [])) if (u.side === unit.side && !alive(u) && u.kind === 'hero') safe(() => ctx.revive(u, m.hp));
    }
  };
  S.onImpact = inner ? () => { inner(); post(); } : post;
}

const isVec = (v) => !!v && typeof v.x === 'number' && typeof v.z === 'number' && v.side === undefined && !v.rig;
/** api object handed to skills2.castSkill2 (see the header for documentation) */
function makeApi(S) {
  const { ctx } = S;
  const C = (fn) => (...a) => (a[0] === ctx ? fn(...a) : fn(ctx, ...a));         // ctx optional
  const N = (fn) => (...a) => (a[0] === ctx ? fn(...a.slice(1)) : fn(...a));    // ctx ignored
  const used = (fn) => (...a) => { S.apiUsed = true; return fn(...a); };
  const api = {
    S, noIntro: true, emitted: true, elements: E,   // skills2: castSkill already did the ult intro + heroUsedSkill emit
    skill: S.skill, unit: S.unit, params: S.p, power: S.power, ult: S.ult, color: S.color, fxKey: S.fx, element: S.element,
    aimTarget: S.target, THREE, TAU, clamp, smooth, easeOut, rnd,
    target: C((c, unit, maxDist) => (typeof unit === 'number' ? pickTarget(c, S.unit, unit) : pickTarget(c, unit || S.unit, maxDist))),
    foes: C((c, unit) => foes(c, unit || S.unit)), allies: C((c, unit) => allies(c, unit || S.unit)),
    foesInRadius: C((c, unit, center, r) => (isVec(unit) ? foesInRadius(c, S.unit, unit, center) : foesInRadius(c, unit || S.unit, center || posOf(unit || S.unit), r))),
    foesInCone: C((c, unit, range, arc) => foesInCone(c, unit || S.unit, range, arc)),
    foesOnSegment: C((c, unit, a, b, w) => foesOnSegment(c, unit || S.unit, a, b, w)),
    dealHit: used(C((c, src, tgt, mult, opts = {}) => {
      if (typeof tgt === 'number') { opts = mult || {}; mult = tgt; tgt = src; src = S.unit; } // dealHit(target, mult, opts?)
      if (src === S.unit || !src) return sdmg(S, tgt, mult, { kind: 'skill', fx: S.fx, ...opts });
      const o = { kind: 'skill', fx: S.fx, ...opts, out: {} };   // a summon/clone hitting: no caster element
      const v = dmg(c, src, tgt, mult, o); if (v > 0) hitTraits(c, src, tgt, v, { kind: 'skill', skill: S.skill }, o); return v;
    })),
    multiHit: used(N((ticks, interval, query, opts, onTick) => multiHit(S, ticks, interval, query, opts, onTick))),
    startEffect: used(C((c, e) => addEffect(c, Object.assign(e, { caster: e.caster === undefined ? S.unit : e.caster })))),
    after: used(C((c, caster, delay, fn, keep) => (typeof caster === 'number' ? after(c, S.unit, caster, delay, fn) : after(c, caster || S.unit, delay, fn, keep)))),
    moveTo: used(C((c, unit, to, time, o) => moveOver(c, unit, to, time, o || {}))),
    playAnim: N((unit, name, fallback, opts) => { if (typeof unit === 'string') { opts = fallback && typeof fallback === 'object' ? fallback : opts; fallback = null; name = unit; unit = S.unit; } if (fallback && typeof fallback === 'object') { opts = fallback; fallback = null; } if (unit === S.unit) S.animPlayed = true; return playAnim(unit, name, fallback || 'skill_cast', opts); }),
    onImpact: used(N((fn) => { S.onImpact = fn; })),
    busy: N((sec) => { if (sec > S.extraBusy) S.extraBusy = sec; }),
    fx: N((name, ...args) => fxCall(ctx, name, ...args)),
    fxColor: N((unit, skill) => colorOf(unit || S.unit, skill || S.skill)),
    sfx: N((name, opts) => sfx(ctx, name, opts)), shake: N((a) => shake(ctx, a)), hitstop: N((ms) => hitstop(ctx, ms)),
    punch: N((k = 1) => punchCam(S, k)),
    shoot: used(C((c, unit, o) => shoot(c, unit || S.unit, Object.assign({ S: (unit || S.unit) === S.unit ? S : undefined, fx: S.fx, color: S.color }, o)))),
    heal: C((c, u, amount) => { if (c.heal) return safe(() => c.heal(u, amount)); u.hp = Math.min(u.maxHp || u.hp + amount, u.hp + amount); }),
    addBuff: C((c, u, b) => addBuff(c, u, b)),
    stun: C((c, u, sec) => { if (c.stun) safe(() => c.stun(u, sec)); else { u.state = 'stun'; u.busyUntil = now(c) + sec; } }),
    slow: C((c, u, f, sec) => { if (c.slow) safe(() => c.slow(u, f, sec)); }),
    launch: C((c, u, h) => launchUnit(c, u, h)), keepAirborne: C((c, u, sec) => keepAirborne(c, u, sec)),
    summon: used(N((spec, pos, duration) => spawnSummon(S, spec || {}, pos, duration))),
    // elements.js signatures (ctx, src, target, el, power) / (ctx, target, id, o) — or short (target, el?, power?) / (target, id, o)
    applyElement: (...a) => (a[0] === ctx ? applyEl(ctx, a[1] || S.unit, a[2], a[3] || S.element, a[4] ?? 1, 0) : applyEl(ctx, S.unit, a[0], a[1] || S.element, a[2] ?? 1, 0)),
    addStatus: (...a) => (a[0] === ctx ? addSt(ctx, (a[3] && a[3].src) || S.unit, a[1], a[2], a[3] || {}) : addSt(ctx, S.unit, a[0], a[1], a[2] || {})),
    areaHit: N((center, r, force) => areaHit(ctx, center, r, force)),
    trait: N((u, hook, ...args) => fire(ctx, u, hook, ...args)),
    posOf, chest: N((u, out) => chest(u, out)), fwd: N((a, out) => fwd(a, out)), faceToward: N(faceToward), setFacing: N(setFacing), facingOf,
    distXZ, rad, clampToArena: N((v, m) => clampToArena(ctx, v, m)), groundAt, aimPoint: N((maxD, defD) => aimPoint(S, maxD, defD)),
    present, alive, now: () => now(ctx),
  };
  api.hit = api.dealHit; api.effect = api.startEffect;
  return api;
}
/** spawn one summon for a v2 skill (clone etc.) → unit or fallback spirit */
function spawnSummon(S, spec, pos, duration) {
  const { ctx, unit, color } = S;
  duration = duration || spec.duration || 8;
  const at = (pos && pos.clone ? pos.clone() : posOf(unit).clone()); at.y = 0; clampToArena(ctx, at);
  const def = summonDef(unit, spec, color, duration, S);
  let u = ctx.spawnUnit ? safe(() => ctx.spawnUnit(def, unit.side, at)) : null;
  if (!u) return spiritFallback(ctx, unit, at, def, duration, color, S);
  u.owner = unit; u.expireAt = now(ctx) + duration; u.lifetime = duration;
  addEffect(ctx, { caster: unit, life: duration, finish() { despawn(ctx, u, color); }, cancel(e, r) { if (r !== 'clear') despawn(ctx, u, color); } });
  return u;
}

// ---------------------------------------------------------------- v2 heavy & air attacks
const HEAVY_CLIP = 0.75;
/**
 * Charged heavy attack. hit = hero.heavy Hit {dmg, range, arc, anim, knock, fx, sfx?, proj?, launch?:height, element?}
 * plus optional hit.charge 0..1 (hold time fraction → up to +50% damage). Melee: wide arc, knock-down (stun) or
 * launch (hit.launch / anim 'smash'|'spin' → knock-up), breaks destructibles. Ranged (proj): big piercing shot.
 */
export function heavyHit(ctx, unit, hit) {
  if (!unit || !alive(unit) || unit.state === 'stun') return false;
  hit = hit || { dmg: 2.2, range: 2.6, arc: 150, anim: 'smash', knock: 5 };
  const ranged = !!hit.proj;
  const charge = clamp(hit.charge ?? 1, 0, 1);
  const mult = (hit.dmg || 2.2) * (1 + 0.5 * charge);
  const range = (hit.range || (ranged ? 12 : 2.4)) * (ranged ? 1 : 1.15);
  const arc = ranged ? 30 : Math.min(360, Math.max(150, (hit.arc || 110) * 1.4));
  const color = (hit.proj && hit.proj.color) || unit.fxColor || elementColor(heroElement(unit)) || unit.color || '#ffd34a';
  const el = resolveElement(unit, hit.element) || heroElement(unit) || 'physical';
  const launchH = hit.launch > 0 ? hit.launch : (hit.anim === 'smash' || hit.anim === 'spin' || hit.anim === 'kick') ? 2.6 : 0;
  const target = pickTarget(ctx, unit, ranged ? range * 1.4 : range + 4);
  if (target) faceToward(unit, posOf(target));
  const dur = clipDur(unit, 'attack_heavy', HEAVY_CLIP);
  const hitAt = 0.55;
  unit.busyUntil = now(ctx) + dur * 0.9;
  unit.state = 'attack';
  // wind-up glow
  fxCall(ctx, 'burst', chest(unit), { color, count: 14, speed: -2.5, size: 0.25, life: dur * hitAt, kind: 'ember' });
  fxCall(ctx, 'ring', groundAt(posOf(unit)), { color, radius: 1.2, life: dur * hitAt, thickness: 0.15 });
  if (!heroSfx(ctx, unit, 'heavy', { charge })) sfx(ctx, 'charge', { vol: 0.6 });
  if (!ranged && target) {
    const d = distXZ(posOf(target), posOf(unit)) - rad(target) - rad(unit) - 0.3;
    const step = clamp(d, 0, 1.4);
    if (step > 0.05) moveOver(ctx, unit, fwd(facingOf(unit)).multiplyScalar(step).add(posOf(unit)), dur * hitAt * 0.9, { ease: easeOut, channel: true });
  }
  let done = false;
  const impact = () => {
    if (done || !alive(unit)) return; done = true;
    sfx(ctx, hit.sfx || 'hit_heavy', { vol: 1, pitch: 0.85 });
    const cam = !hitHooksOwned(ctx) && camOf(ctx, 'punch'); if (cam) safe(() => cam.punch(6));
    if (ranged) {
      const p = chest(unit), dir = target ? chest(target).sub(p).setY(0) : fwd(facingOf(unit));
      if (dir.lengthSq() < 1e-6) fwd(facingOf(unit), dir);
      dir.normalize(); p.addScaledVector(dir, rad(unit) + 0.3);
      fxCall(ctx, 'burst', p.clone(), { color, count: 18, speed: 6, size: 0.25, life: 0.3, kind: 'spark' });
      shake(ctx, 0.25);
      shoot(ctx, unit, {
        pos: p, dir, speed: (hit.proj.speed || 22) * 1.2, range: range * 1.5, radius: ((hit.proj.size || 0.3) + 0.15) * 1.8,
        mult, color, kind: hit.proj.kind || 'orb', fx: hit.fx, knock: hit.knock || 5, pierce: 3, target,
        hitInfo: { kind: 'heavy', heavy: true, charge }, element: el, elPower: 1.2,
        onHit: (t) => { fxCall(ctx, 'explosion', chest(t), { color, radius: 1.6 }); if (launchH) launchUnit(ctx, t, launchH * 0.8); areaHit(ctx, posOf(t), 1.8, 2, unit); },
      });
      return;
    }
    const f = facingOf(unit), front = posOf(unit).clone().addScaledVector(fwd(f), range * 0.6);
    fxCall(ctx, 'slash', chest(unit).addScaledVector(fwd(f), 0.4), f, { color, radius: range * 1.05, arc, finisher: true });
    fxCall(ctx, 'ring', groundAt(front), { color, radius: range, life: 0.45, thickness: 0.4 });
    fxCall(ctx, 'burst', groundAt(front), { color: '#8a7a66', count: 20, speed: 6, size: 0.28, life: 0.5, gravity: 9, kind: 'shard' });
    if (hit.fx) fxCall(ctx, 'byKey', hit.fx, groundAt(front), { color, radius: range, power: 0.8 });
    const hits = foesInCone(ctx, unit, range, arc);
    // battle.js's damage() breaks props + punches the camera for opts.heavy hits; we do it for whiffs / outside battle
    if (!hits.length || !hitHooksOwned(ctx)) areaHit(ctx, front, range + 0.5, 2.5 * (0.6 + 0.4 * charge), unit);
    for (const t of hits) {
      const tm = launchH || isBoss(t) ? null : moverOf(ctx, t);
      const kd = !!(tm && typeof tm.knockdown === 'function');
      const o = { kind: 'basic', heavy: true, knock: hit.knock || 5, fx: hit.fx, stun: launchH || kd ? undefined : 0.6, noHitstop: true, out: {} };
      const v = dmg(ctx, unit, t, mult, o);
      if (v > 0) {
        applyEl(ctx, unit, t, el, 1.2, 0.2);
        hitTraits(ctx, unit, t, v, { kind: 'heavy', heavy: true, charge }, o);
        if (launchH) launchUnit(ctx, t, launchH);
        else if (kd && present(t)) safe(() => tm.knockdown(0.5));
        fxCall(ctx, 'burst', chest(t), { color, count: 14, speed: 6, size: 0.2, life: 0.35, kind: 'spark' });
      }
    }
    shake(ctx, hits.length ? 0.4 : 0.22);
    if (hits.length) hitstop(ctx, 90);
  };
  playAnim(unit, 'attack_heavy', 'attack_smash', { onHit: impact, hitAt, speed: 1 }); // without an animator the timer below fires
  after(ctx, unit, dur * hitAt + 0.04, impact);
  return true;
}

const AIR_CLIP = 0.42;
/**
 * Aerial attack while the caster is airborne/flying. hit = hero.air Hit {dmg, range, arc, anim, knock, fx, proj?, down?, element?}.
 * Normal air hits juggle (targets stay afloat, caster hovers via mover.airHold); hit.down (or anim 'smash') plunges:
 * the caster drops, targets are spiked to the ground with a shockwave + destructible areaHit.
 */
export function airHit(ctx, unit, hit) {
  if (!unit || !alive(unit) || unit.state === 'stun') return false;
  hit = hit || { dmg: 1.1, range: 2.4, arc: 140, anim: 'kick', knock: 1 };
  const ranged = !!hit.proj;
  const down = !!hit.down || hit.anim === 'smash';
  const range = hit.range || (ranged ? 10 : 2.4);
  const arc = hit.arc || 140;
  const mult = hit.dmg || 1.1;
  const color = (hit.proj && hit.proj.color) || unit.fxColor || unit.color || '#9ad8ff';
  const el = resolveElement(unit, hit.element) || null;
  const target = pickTarget(ctx, unit, ranged ? range * 1.4 : range + 3);
  if (target) faceToward(unit, posOf(target));
  const dur = clipDur(unit, 'attack_air', AIR_CLIP);
  const hitAt = down ? 0.6 : 0.4;
  unit.busyUntil = now(ctx) + dur * 0.8;
  unit.state = 'attack';
  unit.airHitAt = now(ctx);
  keepAirborne(ctx, unit, down ? 0.15 : 0.6);
  const myY = () => posOf(unit).y || 0;
  let done = false;
  const impact = () => {
    if (done || !alive(unit)) return; done = true;
    if (hit.sfx || !heroSfx(ctx, unit, 'attack', { air: true })) sfx(ctx, hit.sfx || (ranged ? 'shoot' : 'whoosh'), { vol: 0.9, pitch: 1.1 });
    if (ranged) {
      const p = chest(unit), dir = target ? chest(target).sub(p) : fwd(facingOf(unit));
      dir.setY(0); if (dir.lengthSq() < 1e-6) fwd(facingOf(unit), dir); dir.normalize();
      shoot(ctx, unit, {
        pos: p.addScaledVector(dir, rad(unit) + 0.3), dir, speed: hit.proj.speed || 24, range: range * 1.3, radius: (hit.proj.size || 0.3) + 0.15,
        mult, color, kind: hit.proj.kind || 'bolt', fx: hit.fx, knock: hit.knock || 0.5, target, basic: true,
        hitInfo: { kind: 'air', air: true }, element: el, elPower: 0.6, onHit: (t) => { if (airborne(ctx, t)) keepAirborne(ctx, t, 0.6, 2); },
      });
      return;
    }
    if (down) {
      // plunge: drop to the ground first (when no mover owns our altitude), then shockwave
      const land = () => {
        const at = posOf(unit).clone();
        fxCall(ctx, 'ring', groundAt(at), { color, radius: range + 1, life: 0.45, thickness: 0.45 });
        fxCall(ctx, 'explosion', groundAt(at).setY(0.3), { color, radius: range });
        fxCall(ctx, 'burst', groundAt(at), { color: '#8a7a66', count: 22, speed: 6, size: 0.28, life: 0.5, gravity: 9, kind: 'shard' });
        sfx(ctx, 'land'); sfx(ctx, 'hit_heavy', { vol: 0.9 });
        areaHit(ctx, at, range + 1, 2, unit);
        shake(ctx, 0.35);
        let n = 0;
        for (const t of foesInRadius(ctx, unit, at, range + 1)) {
          const o = { kind: 'basic', air: true, knock: hit.knock || 3, fx: hit.fx, stun: 0.7, noHitstop: true, out: {} };
          const v = dmg(ctx, unit, t, mult * 1.25, o);
          if (v > 0) { n++; if (el) applyEl(ctx, unit, t, el, 0.8, 0.3); hitTraits(ctx, unit, t, v, { kind: 'air', air: true, down: true }, o); slamDown(ctx, t); }
        }
        if (n) hitstop(ctx, 70);
      };
      const m = moverOf(ctx, unit);
      if (m && typeof m.slam === 'function') { safe(() => m.slam()); after(ctx, unit, 0.12, land); }
      else if (!m && myY() > 0.3) {
        const st = AIR.get(unit);
        if (st) { st.vy = -26; st.hold = 0; after(ctx, unit, Math.min(0.3, Math.sqrt(myY() / 13)), land); }
        else moveOver(ctx, unit, posOf(unit).clone(), 0.15, { channel: true, onStep(from, p, e) { p.y = (from.y || 0) * (1 - clamp(e.t / e.life, 0, 1)); }, onEnd() { posOf(unit).y = 0; land(); } });
      } else land();
      return;
    }
    // juggle hit (vertical tolerance: targets within ±2.2 m of our height)
    const f = facingOf(unit);
    fxCall(ctx, 'slash', chest(unit).addScaledVector(fwd(f), 0.4), f, { color, radius: Math.max(1.3, range * 0.95), arc });
    let n = 0;
    for (const t of foesInCone(ctx, unit, range + 0.4, arc)) {
      if (Math.abs((posOf(t).y || 0) - myY()) > 2.2 + ((t.rig && t.rig.height) || 1.8) * 0.5) continue;
      const o = { kind: 'basic', air: true, knock: hit.knock || 0.4, fx: hit.fx, noHitstop: true, out: {} };
      const v = dmg(ctx, unit, t, mult, o);
      if (v > 0) {
        n++;
        if (el) applyEl(ctx, unit, t, el, 0.5, 0.6);
        hitTraits(ctx, unit, t, v, { kind: 'air', air: true }, o);
        if (airborne(ctx, t)) keepAirborne(ctx, t, 0.6, 2.5);
        else if (hit.launch > 0) launchUnit(ctx, t, hit.launch);
        fxCall(ctx, 'burst', chest(t), { color, count: 10, speed: 4, size: 0.15, life: 0.3, kind: 'spark' });
      }
    }
    if (n) { sfx(ctx, 'hit', { vol: 0.7 }); shake(ctx, 0.12); }
  };
  playAnim(unit, 'attack_air', 'attack_' + (hit.anim || 'kick'), { onHit: impact, hitAt, speed: 1 });
  after(ctx, unit, dur * hitAt + 0.04, impact);
  return true;
}

export { launchUnit, keepAirborne };

// ---------------------------------------------------------------- update / clear
export function updateSkills(ctx, dt) {
  if (ctx.ended || ctx.over || ctx.done) { clearSkills(ctx); return; }
  if (typeof S2.updateSkills2 === 'function') safe(() => S2.updateSkills2(ctx, Math.min(dt > 0 ? dt : 0, 0.1)));
  const st = STATES.get(ctx);
  if (!st) return;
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
  if (typeof S2.clearSkills2 === 'function') safe(() => S2.clearSkills2(ctx));
  const st = STATES.get(ctx);
  if (!st) return;
  const list = st.effects;
  st.effects = [];
  for (const e of list) { if (e.dead) continue; e.dead = true; e.cancel && safe(() => e.cancel(e, 'clear')); }
  STATES.delete(ctx);
}

/** debug/test helper: number of live effects for ctx */
export function activeSkillEffects(ctx) { const st = STATES.get(ctx); return st ? st.effects.length : 0; }
export const SKILL_TYPES = [...Object.keys(TYPES), ...V2_TYPES];
