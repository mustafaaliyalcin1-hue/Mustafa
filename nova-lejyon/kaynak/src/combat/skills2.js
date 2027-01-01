// NOVA LEJYON v2 — new SkillTypes (agent: skills-new). Imported by the skills.js dispatcher.
//
//   castSkill2(ctx, unit, skill, api?) → bool   cast one of SKILL_TYPES2 (heroes and enemies alike)
//   updateSkills2(ctx, dt)                      advance ongoing effects + record time_rewind history
//   clearSkills2(ctx)                           cancel everything (battle end); also runs when ctx.ended
//   SKILL_TYPES2                                the 22 type ids (CONTRACT_V2 §3)
//   useElements(mod)                            optional: inject elements.js (else api.elements / ctx.elements)
//
// Conventions (same as skills.js v1):
//  - damage is `mult × caster atk` through ctx.damage; every enemy receives at most ≈ power × atk from one cast
//    (per-target budget 1.15 × power), multi-target skills hit each target with up to that budget.
//  - timing is driven by the animator's onHit (fallback timer), unit.busyUntil marks the cast/channel time.
//  - ongoing effects live in a WeakMap per ctx: { caster, t, life, channel?, keep?, interrupt?, tick, finish, cancel }.
//    cancel() runs when the caster dies (unless keep), is stunned during an interruptible channel, or clearSkills2/ctx.ended.
//  - skill.element / skill.status are applied on hits through elements.js (api.elements | ctx.elements | useElements()).
//  - Hooks used when present (all optional, with fallbacks): ctx.cloneRig(unit) · ctx.obstacles[] · unit.mover.launch(h) /
//    ctx.movers.get(u) / ctx.mover(u) · ctx.reviveHero(u, frac) · ctx.reviveUnit(u, frac) · ctx.removeUnit · ctx.audio.hero.
//  - Flags written on units for other modules: unit.taunt (AI picks taunters), t.tauntedBy/t.tauntUntil, unit.superArmor
//    (whirl), unit.skillAir (caster's y is driven by a skill: movement should not apply gravity), unit.reflectUntil/reflectFrac,
//    unit.rewindHistory (Float32Array ring of [t,hp,x,z]), u.isClone.
import * as THREE from 'three';
import { emit } from '../core/events.js';
import * as EL0 from './elements.js';

// ---------------------------------------------------------------- state
const STATES = new WeakMap();
function stateOf(ctx) {
  let st = STATES.get(ctx);
  if (!st) { st = { effects: [], n: 0 }; STATES.set(ctx, st); }
  return st;
}
function addEffect(ctx, e) {
  e.t = 0; e.life = e.life ?? 1;
  stateOf(ctx).effects.push(e);
  return e;
}
function after(ctx, caster, delay, fn, keep = false) {
  return addEffect(ctx, { caster, life: Math.max(0, delay), keep, finish: fn });
}

let INJECTED_EL = null;
/** let the dispatcher (or battle) hand us elements.js without a static import */
export function useElements(mod) { INJECTED_EL = mod || null; }

// ---------------------------------------------------------------- helpers
const _v1 = new THREE.Vector3(), _v2 = new THREE.Vector3(), _v3 = new THREE.Vector3();
const TAU = Math.PI * 2;
const GRAV = 26;
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const smooth = (k) => k * k * (3 - 2 * k);
const easeOut = (k) => 1 - (1 - k) * (1 - k);
const easeIn = (k) => k * k;
const rnd = (a, b) => a + Math.random() * (b - a);
const num = (v, d) => (typeof v === 'number' && isFinite(v) ? v : Array.isArray(v) && v.length ? (Number(v[0]) + Number(v[v.length - 1])) / 2 : d);

const safe = (fn) => { try { return fn(); } catch (e) { console.warn('[skills2]', e); return undefined; } };
function fxCall(ctx, name, ...args) { const f = ctx.fx && ctx.fx[name]; return typeof f === 'function' ? safe(() => f.apply(ctx.fx, args)) : undefined; }
function sfx(ctx, name, opts) { if (name && ctx.audio && ctx.audio.play) safe(() => ctx.audio.play(name, opts)); }
function shake(ctx, a) { if (ctx.shake) safe(() => ctx.shake(clamp(a, 0, 1))); }
function hitstop(ctx, ms) { if (ctx.hitstop) safe(() => ctx.hitstop(ms)); }
const now = (ctx) => ctx.time || 0;

const alive = (u) => !!u && u.alive !== false && u.state !== 'dead' && !(u.hp <= 0);
const present = (u) => alive(u) && !u.benched && !(u.rig && u.rig.root && u.rig.root.visible === false);
const posOf = (u) => u.pos || (u.rig && u.rig.root && u.rig.root.position) || _v3.set(0, 0, 0);
const facingOf = (u) => (u.facing ?? (u.rig && u.rig.root ? u.rig.root.rotation.y : 0)) || 0;
function setFacing(u, a) { if (!isFinite(a)) return; u.facing = a; if (u.rig && u.rig.root) u.rig.root.rotation.y = a; }
const fwd = (a, out = new THREE.Vector3()) => out.set(Math.sin(a), 0, Math.cos(a));
const heightOf = (u) => (u.rig && u.rig.height) || 1.8;
const chest = (u, out = new THREE.Vector3()) => out.copy(posOf(u)).setY((posOf(u).y || 0) + heightOf(u) * 0.6);
const distXZ = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const rad = (u) => u.radius || (u.rig && u.rig.radius) || 0.5;
const groundAt = (v) => new THREE.Vector3(v.x, 0.05, v.z);
const angleTo = (a, b) => Math.atan2(b.x - a.x, b.z - a.z);
const wrapA = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const stunned = (ctx, u) => u.state === 'stun' || (u.stunUntil || 0) > now(ctx);
const defStat = (u) => (typeof u.defense === 'number' ? u.defense : typeof u.def === 'number' ? u.def : 50);

function foes(ctx, unit) {
  let list = null;
  if (ctx.enemiesOf) list = safe(() => ctx.enemiesOf(unit));
  if (!Array.isArray(list)) list = (ctx.units || []).filter((u) => u.side !== unit.side);
  return list.filter((u) => u !== unit && u.side !== unit.side && present(u) && !u.untargetable);
}
function allies(ctx, unit) { return (ctx.units || []).filter((u) => u.side === unit.side && present(u)); }
function foesInRadius(ctx, unit, c, r) { return foes(ctx, unit).filter((u) => distXZ(posOf(u), c) <= r + rad(u)); }
function segDist(q, a, b) {
  const abx = b.x - a.x, abz = b.z - a.z, L = abx * abx + abz * abz;
  let t = L > 0 ? ((q.x - a.x) * abx + (q.z - a.z) * abz) / L : 0; t = clamp(t, 0, 1);
  return Math.hypot(q.x - (a.x + abx * t), q.z - (a.z + abz * t));
}
function foesOnSegment(ctx, unit, a, b, width) { return foes(ctx, unit).filter((u) => segDist(posOf(u), a, b) <= width / 2 + rad(u)); }
function arenaR(ctx) { return (ctx.arena && ctx.arena.bounds && ctx.arena.bounds.radius) || 0; }
function clampToArena(ctx, v, margin = 0.5) {
  const R = arenaR(ctx);
  if (!R) return v;
  const d = Math.hypot(v.x, v.z), max = Math.max(1, R - margin);
  if (d > max) { v.x *= max / d; v.z *= max / d; }
  return v;
}
function nearestFoe(ctx, unit, from, maxDist, exclude) {
  let best = null, bd = Infinity;
  for (const u of foes(ctx, unit)) {
    if (exclude && exclude.has(u)) continue;
    const d = distXZ(posOf(u), from);
    if (d < bd && d <= maxDist) { bd = d; best = u; }
  }
  return best;
}
function pickTarget(ctx, unit, maxDist) {
  if (unit.tauntedBy && (unit.tauntUntil || 0) > now(ctx) && present(unit.tauntedBy)) return unit.tauntedBy;
  if (unit.target && present(unit.target) && unit.target.side !== unit.side &&
      (!maxDist || distXZ(posOf(unit.target), posOf(unit)) <= maxDist)) return unit.target;
  let t = ctx.nearest ? safe(() => ctx.nearest(unit, maxDist)) : null;
  if (t && (!present(t) || t.side === unit.side)) t = null;
  return t || nearestFoe(ctx, unit, posOf(unit), maxDist || Infinity);
}
function faceToward(unit, p) {
  const q = posOf(unit), dx = p.x - q.x, dz = p.z - q.z;
  if (dx * dx + dz * dz > 1e-6) setFacing(unit, Math.atan2(dx, dz));
}
function turnToward(unit, p, maxStep) {
  const want = angleTo(posOf(unit), p);
  const da = wrapA(want - facingOf(unit));
  setFacing(unit, facingOf(unit) + clamp(da, -maxStep, maxStep));
}
function isHexColor(c) { return typeof c === 'number' || (typeof c === 'string' && /^#[0-9a-f]{3,8}$/i.test(c)); }
function colorOf(unit, skill) {
  for (const c of [unit.fxColor, skill && skill.color, unit.color]) if (isHexColor(c)) return c;
  return '#66e0ff';
}
function dmgRaw(ctx, src, tgt, mult, opts = {}) {
  if (!present(tgt) || !(mult > 0)) return 0;
  if (ctx.damage) return safe(() => ctx.damage(src, tgt, mult, opts)) || 0;
  const v = (src.atk || 100) * mult * (100 / (100 + defStat(tgt)));
  tgt.hp -= v; if (tgt.hp <= 0) { tgt.hp = 0; tgt.alive = false; tgt.state = 'dead'; }
  return v;
}
function playAnim(unit, name, fallback, opts) {
  const a = unit.anim;
  if (!a || !a.play) return false;
  let use = name;
  if (a.duration) { const d = safe(() => a.duration(name)); if (!(d > 0)) use = fallback; }
  safe(() => a.play(use, opts));
  return true;
}
function clipDur(unit, name, def) {
  const a = unit.anim;
  const d = a && a.duration ? safe(() => a.duration(name)) : 0;
  return d > 0.05 && isFinite(d) ? d : def;
}
function addBuff(ctx, u, b) {
  if (ctx.addBuff) { safe(() => ctx.addBuff(u, b)); return; }
  (u.buffs || (u.buffs = [])).push({ ...b, until: now(ctx) + b.time });
}
function heal(ctx, u, amount) {
  if (!alive(u) || !(amount > 0)) return 0;
  if (ctx.heal) return safe(() => ctx.heal(u, amount)) || 0;
  const before = u.hp; u.hp = Math.min(u.maxHp || u.hp + amount, u.hp + amount); return u.hp - before;
}
function trackAura(ctx, caster, u, color, duration) {
  const stop = fxCall(ctx, 'aura', u, color);
  if (typeof stop !== 'function') return null;
  return addEffect(ctx, { caster, life: duration, keep: true, finish: () => safe(stop), cancel: () => safe(stop) });
}
function stunUnit(ctx, t, sec) {
  if (!(sec > 0) || !present(t)) return;
  if (ctx.stun) safe(() => ctx.stun(t, sec)); else { t.state = 'stun'; t.busyUntil = Math.max(t.busyUntil || 0, now(ctx) + sec); }
}

// ---------------------------------------------------------------- elements / status
function elementsMod(S) { return (S.api && S.api.elements) || S.ctx.elements || INJECTED_EL || EL0 || null; }
function elementOf(S) {
  let e = S.skill.element;
  if (e === '{hero}' || e === 'hero') e = (S.unit.heroDef && S.unit.heroDef.element) || S.unit.element || null;
  return typeof e === 'string' && e && !e.includes('{') ? e : null;
}
function applyOnHit(S, t, m) {
  if (!present(t) && !(t && t.hp > 0)) return;
  const { ctx, unit, skill } = S;
  const last = S.elemAt.get(t);
  if (last !== undefined && now(ctx) - last < 0.4) return; // throttle multi-tick skills
  S.elemAt.set(t, now(ctx));
  const EL = elementsMod(S);
  const el = S.element;
  if (el) {
    const fn = (S.api && S.api.applyElement) || (EL && EL.applyElement) || ctx.applyElement;
    if (typeof fn === 'function') safe(() => fn(ctx, unit, t, el, clamp(0.5 + m / Math.max(0.5, S.power), 0.5, 1.5)));
  }
  const st = skill.status;
  if (st && st.id && Math.random() < num(st.chance, 1)) {
    const time = num(st.time, 2);
    const add = (S.api && S.api.addStatus) || (EL && EL.addStatus) || ctx.addStatus;
    if (typeof add === 'function') safe(() => add(ctx, t, st.id, { time, src: unit }));
    else if (st.id === 'stun' || st.id === 'freeze') stunUnit(ctx, t, time);
    else if (st.id === 'slow' || st.id === 'chill') { if (ctx.slow) safe(() => ctx.slow(t, 0.6, time)); }
    else if (st.id === 'knockup') launchS(S, t, 1.6);
  }
}
/** skill hit with the per-target budget (≈ power × atk per target per cast) */
function hit(S, t, mult, o = {}) {
  if (!present(t) || !(mult > 0)) return 0;
  let m = mult;
  if (!o.uncapped) {
    const have = S.dealt.get(t) || 0;
    m = Math.min(mult, S.capMax - have);
    if (m <= 0.001) return 0;
    S.dealt.set(t, have + m);
  }
  const opts = { kind: 'skill', fx: S.fx, noHitstop: true };
  if (o.knock !== undefined) opts.knock = o.knock;
  if (o.stun) opts.stun = o.stun;
  if (o.crit !== undefined) opts.crit = o.crit;
  // dispatcher api: element/status + onHit/onCrit traits are applied there
  if (S.api && typeof S.api.dealHit === 'function') return safe(() => S.api.dealHit(S.unit, t, m, opts)) || 0;
  const v = dmgRaw(S.ctx, S.unit, t, m, opts);
  applyOnHit(S, t, m);
  return v;
}

// ---------------------------------------------------------------- knock-up
function airtime(h) { return 2 * Math.sqrt(2 * Math.max(0.2, h) / GRAV); }
function moverOf(ctx, t) {
  if (t.mover && typeof t.mover.launch === 'function') return t.mover;
  const m = ctx.movers && typeof ctx.movers.get === 'function' ? safe(() => ctx.movers.get(t)) : null;
  if (m && typeof m.launch === 'function') return m;
  if (typeof ctx.mover === 'function') { const r = safe(() => ctx.mover(t)); if (r && typeof r.launch === 'function') return r; }
  return null;
}
/** knock-up through the dispatcher api when present (shared airborne state), else launch() */
function launchS(S, t, h) {
  if (!present(t) || t.kind === 'boss') return 0;
  if (S.api && typeof S.api.launch === 'function') { safe(() => S.api.launch(t, h)); return airtime(h); }
  return launch(S.ctx, t, h, S.unit);
}
/** launch a unit h metres up (mover if available, else own ballistic arc + stun). Bosses are not launched. */
function launch(ctx, t, h, owner) {
  if (!present(t) || t.kind === 'boss') return 0;
  const T = airtime(h);
  const mv = moverOf(ctx, t);
  if (mv) { safe(() => mv.launch(h)); stunUnit(ctx, t, T * 0.9); return T; }
  if ((t._s2AirUntil || 0) > now(ctx)) return t._s2AirUntil - now(ctx);
  t._s2AirUntil = now(ctx) + T;
  stunUnit(ctx, t, T * 0.9);
  const y0 = 0, vy = GRAV * T / 2;
  addEffect(ctx, {
    caster: owner, life: T, keep: true,
    tick(dt, e) { const p = posOf(t); p.y = Math.max(y0, y0 + vy * e.t - 0.5 * GRAV * e.t * e.t); },
    finish() { posOf(t).y = y0; t._s2AirUntil = 0; if (present(t)) fxCall(ctx, 'burst', groundAt(posOf(t)), { color: '#8a7a66', count: 8, speed: 3, size: 0.25, life: 0.4, kind: 'smoke' }); },
    cancel() { posOf(t).y = y0; t._s2AirUntil = 0; },
  });
  return T;
}

// ---------------------------------------------------------------- meshes (shared geometry, per-cast material)
const GEO = {};
function geo(key) {
  if (GEO[key]) return GEO[key];
  let g;
  switch (key) {
    case 'box': g = new THREE.BoxGeometry(1, 1, 1); g.translate(0, 0.5, 0); break;
    case 'orb': g = new THREE.IcosahedronGeometry(1, 1); break;
    case 'shell': g = new THREE.IcosahedronGeometry(1, 2); break;
    case 'blade': g = new THREE.OctahedronGeometry(1, 0); g.scale(0.22, 0.06, 0.6); break;
    case 'disc': g = new THREE.CylinderGeometry(1, 1.15, 0.16, 14); g.translate(0, 0.08, 0); break;
    case 'ring': g = new THREE.TorusGeometry(1, 0.09, 8, 36); break;
    case 'spike': g = new THREE.ConeGeometry(1, 1, 6); g.translate(0, 0.5, 0); break;
    default: g = new THREE.SphereGeometry(1, 8, 6);
  }
  GEO[key] = g;
  return g;
}
function addMesh(ctx, key, color, o = {}) {
  if (!ctx.scene || typeof ctx.scene.add !== 'function') return null;
  return safe(() => {
    const mat = o.solid
      ? new THREE.MeshStandardMaterial({ color: new THREE.Color(o.base || '#1c2030'), emissive: new THREE.Color(color), emissiveIntensity: o.glow ?? 0.7, roughness: 0.45, metalness: 0.3, transparent: true, opacity: o.opacity ?? 0.92 })
      : new THREE.MeshBasicMaterial({ color: new THREE.Color(color), transparent: true, opacity: o.opacity ?? 0.85, blending: THREE.AdditiveBlending, depthWrite: false });
    const m = new THREE.Mesh(geo(key), mat);
    if (o.scale) m.scale.setScalar(o.scale);
    if (o.pos) m.position.copy(o.pos);
    ctx.scene.add(m);
    return m;
  }) || null;
}
function removeMesh(m) {
  if (!m) return;
  safe(() => { if (m.parent) m.parent.remove(m); if (m.material && m.material.dispose) m.material.dispose(); });
}

// ---------------------------------------------------------------- movement helper (smooth XZ move, optional arc)
function moveOver(ctx, unit, to, time, o = {}) {
  const from = posOf(unit).clone();
  clampToArena(ctx, to, rad(unit));
  const baseY = o.baseY ?? 0;
  const fromY = from.y || 0;
  const ease = o.ease || smooth;
  return addEffect(ctx, {
    caster: unit, life: Math.max(0.01, time), channel: o.channel !== false,
    tick(dt, e) {
      const k = ease(clamp(e.t / e.life, 0, 1)), p = posOf(unit);
      p.x = from.x + (to.x - from.x) * k; p.z = from.z + (to.z - from.z) * k;
      if (o.toY !== undefined) p.y = fromY + (o.toY - fromY) * k;
      else if (o.height) p.y = baseY + Math.sin(Math.PI * clamp(e.t / e.life, 0, 1)) * o.height;
      o.onStep && o.onStep(from, p, e);
    },
    finish() {
      const p = posOf(unit); p.x = to.x; p.z = to.z;
      if (o.toY !== undefined) p.y = o.toY; else if (o.height) p.y = baseY;
      o.onEnd && o.onEnd();
    },
    cancel() { const p = posOf(unit); if (o.height || o.toY !== undefined) p.y = baseY; unit.skillAir = false; },
  });
}
function blinkTo(ctx, unit, dest, color) {
  clampToArena(ctx, dest, rad(unit));
  const from = posOf(unit).clone();
  fxCall(ctx, 'burst', chest(unit), { color, count: 16, speed: 4, size: 0.24, life: 0.35, kind: 'smoke' });
  const p = posOf(unit); p.x = dest.x; p.z = dest.z;
  fxCall(ctx, 'beam', from.setY(from.y + heightOf(unit) * 0.55), chest(unit), { color, width: 0.12, life: 0.18 });
  fxCall(ctx, 'burst', chest(unit), { color, count: 16, speed: 4, size: 0.22, life: 0.35, kind: 'star' });
}

// ---------------------------------------------------------------- casting
const SKILL_CLIP = {
  cast: [0.8, 0.45], leap: [1.0, 0.7], dash: [0.55, 0.3], spin: [0.8, 0.35], slam: [0.9, 0.55], charge: [1.0, 0.6],
  shoot: [0.6, 0.4], beam: [0.8, 0.3], summon: [0.9, 0.5], roar: [0.9, 0.4],
};
const DEF_ANIM = {
  chain: 'cast', ricochet: 'shoot', clone: 'summon', blink_strike: 'dash', wall: 'slam', mine: 'cast', rain: 'cast', orbit: 'spin',
  charge_shot: 'charge', air_launch: 'slam', ground_spike: 'slam', mark: 'cast', drain: 'cast', taunt: 'roar', reflect: 'cast',
  revive: 'summon', whirl: 'spin', shockwave: 'slam', portal: 'cast', time_rewind: 'cast', fly_dive: 'leap', beam_sweep: 'beam',
};
const DEF_SFX = {
  chain: 'thunder', ricochet: 'shoot', clone: 'magic', blink_strike: 'whoosh', wall: 'crystal', mine: 'metal', rain: 'magic', orbit: 'whoosh',
  charge_shot: 'charge', air_launch: 'hit_heavy', ground_spike: 'crystal', mark: 'magic', drain: 'void', taunt: 'roar', reflect: 'shield',
  revive: 'heal', whirl: 'whoosh', shockwave: 'hit_heavy', portal: 'void', time_rewind: 'magic', fly_dive: 'jump', beam_sweep: 'laser',
};
const MAX_DIST = {
  chain: 14, ricochet: 18, blink_strike: 12, wall: 14, mine: 12, rain: 16, charge_shot: 18, air_launch: 8, ground_spike: 14,
  mark: 14, drain: 10, taunt: 10, whirl: 10, shockwave: 14, portal: 16, fly_dive: 14, beam_sweep: 16,
};

/**
 * Cast a v2 skill. Returns false if not castable now (dead/stunned/unknown type).
 * api (optional, from skills.js): { elements?, applyElement?, addStatus?, emitted? (dispatcher already emitted heroUsedSkill), noIntro? }
 */
export function castSkill2(ctx, unit, skill, api) {
  if (!ctx || !unit || !skill || !alive(unit) || stunned(ctx, unit)) return false;
  const type = skill.type;
  if (!TYPES[type]) return false;
  const p = skill.params || {};
  const ult = !!skill.ult;
  api = api && typeof api === 'object' ? api : null;
  const power = num(api && api.power, num(skill.power, ult ? 6 : 2.5));
  const color = api && isHexColor(api.color) ? api.color : colorOf(unit, skill);
  const anim = skill.anim || DEF_ANIM[type] || 'cast';
  const [defDur, hitAt] = SKILL_CLIP[anim] || SKILL_CLIP.cast;
  const clip = 'skill_' + anim;
  const dur = clipDur(unit, clip, defDur * (ult ? 1.15 : 1));
  const target = pickTarget(ctx, unit, (MAX_DIST[type] || 16) + (num(p.range, 0) || num(p.length, 0) || 0) * 0.3);
  if (target) faceToward(unit, posOf(target));

  const S = {
    ctx, unit, skill, type, p, ult, power, color, target, anim, clip, dur, hitAt, api: api || null,
    vis: ult ? 1.4 : 1, heavy: ult || power >= 4, shakeAmt: clamp(power / 12, 0.08, 0.45) + (ult ? 0.25 : 0),
    onImpact: null, extraBusy: 0, dealt: new Map(), elemAt: new Map(), capMax: power * 1.15,
  };
  S.element = api && api.element !== undefined ? (api.element || null) : elementOf(S);
  S.fx = api && typeof api.fxKey === 'string' && !api.fxKey.includes('{') ? api.fxKey
    : skill.fx && !String(skill.fx).includes('{') ? skill.fx : (S.element || 'energy');

  // the skills.js dispatcher already did the ult intro, cast sfx, hero voice, traits, cooldown and the event
  if (ult && !api) {
    if (ctx.slowmo) safe(() => ctx.slowmo(0.35, 0.5));
    fxCall(ctx, 'flash', color, 0.5);
    sfx(ctx, 'ult');
    shake(ctx, 0.3);
    trackAura(ctx, unit, unit, color, 1.5);
    fxCall(ctx, 'ring', groundAt(posOf(unit)), { color, radius: 3.5, life: 0.6, thickness: 0.4 });
  }
  if (!api) {
    if (ctx.audio && typeof ctx.audio.hero === 'function') safe(() => ctx.audio.hero(unit, ult ? 'ult' : 'skill'));
    fxCall(ctx, 'burst', chest(unit), { color, count: ult ? 26 : 12, speed: 3, size: 0.2, life: 0.4, kind: 'star' });
  }
  sfx(ctx, DEF_SFX[type] || 'magic', { vol: api ? 0.55 : 0.8 });

  if (type === 'time_rewind') ensureHistory(unit);
  safe(() => TYPES[type](S));

  const busy = Math.max(dur, S.extraBusy);
  unit.busyUntil = Math.max(unit.busyUntil || 0, now(ctx) + busy);
  unit.state = 'skill';
  if (api && typeof api.busy === 'function') safe(() => api.busy(busy));

  let fired = false;
  const impact = () => { if (fired) return; fired = true; if (alive(unit) && S.onImpact) safe(() => S.onImpact()); };
  const aopts = { onHit: impact, hitAt, speed: 1 };
  if (api && typeof api.playAnim === 'function') safe(() => api.playAnim(unit, clip, 'skill_cast', aopts));
  else playAnim(unit, clip, 'skill_cast', aopts);
  if (S.onImpact) after(ctx, unit, dur * hitAt + 0.05, impact);

  const defs = unit.skillDefs || (unit.heroDef && unit.heroDef.skills) || (unit.def && unit.def.skills);
  const idx = Array.isArray(defs) ? defs.indexOf(skill) : -1;
  if (idx >= 0 && Array.isArray(unit.cds) && !(unit.cds[idx] > 0)) unit.cds[idx] = skill.cd || 8;

  if (!api && unit.side === 'hero' && (unit.kind === 'hero' || unit.heroDef)) {
    emit('heroUsedSkill', { heroId: (unit.heroDef && unit.heroDef.id) || unit.id, skillId: skill.id, ult, type });
  }
  return true;
}

function punchCam(S, k = 1) { shake(S.ctx, S.shakeAmt * k); if (S.heavy && k >= 1) hitstop(S.ctx, S.ult ? 90 : 60); }
function aimPoint(S, maxD, defD) {
  const { unit, target } = S;
  if (target && present(target) && distXZ(posOf(target), posOf(unit)) <= maxD) return posOf(target).clone().setY(0);
  return posOf(unit).clone().setY(0).addScaledVector(fwd(facingOf(unit)), defD);
}
function aimDir(S) {
  const { unit, target } = S;
  if (target && present(target)) { const d = _v1.copy(posOf(target)).sub(posOf(unit)).setY(0); if (d.lengthSq() > 1e-6) return d.normalize().clone(); }
  return fwd(facingOf(unit));
}

// ---------------------------------------------------------------- the 22 types
const TYPES = {
  // lightning that jumps between enemies, each jump × decay
  chain(S) {
    const { ctx, unit, p, color } = S;
    const jumps = Math.max(1, Math.round(num(p.jumps, 4)) + (S.ult ? 2 : 0)), range = num(p.range, 6), decay = clamp(num(p.decay, 0.8), 0.3, 1);
    S.onImpact = () => {
      const first = S.target && present(S.target) ? S.target : pickTarget(ctx, unit, 14);
      const hand = chest(unit).addScaledVector(fwd(facingOf(unit)), 0.5);
      if (!first) {
        fxCall(ctx, 'lightning', hand, hand.clone().addScaledVector(fwd(facingOf(unit)), 6), { color, branches: 2 });
        return;
      }
      const hitSet = new Set();
      let prevPos = hand, cur = first;
      for (let i = 0; i <= jumps && cur; i++) {
        const t = cur, from = prevPos.clone(), k = i;
        hitSet.add(t);
        after(ctx, unit, i * 0.09, () => {
          if (!present(t)) return;
          const to = chest(t);
          fxCall(ctx, 'lightning', from, to, { color, branches: S.ult ? 3 : 2 });
          fxCall(ctx, 'burst', to, { color, count: 10, speed: 5, size: 0.14, life: 0.3, kind: 'spark' });
          fxCall(ctx, 'byKey', S.fx, to, { color, radius: 0.8, power: 0.5 });
          hit(S, t, S.power * Math.pow(decay, k), { knock: 1, stun: k === 0 ? 0.2 : 0.1 });
          sfx(ctx, k === 0 ? 'thunder' : 'energy', { vol: 0.6, pitch: 1 + k * 0.08 });
          shake(ctx, S.shakeAmt * (k === 0 ? 0.6 : 0.25));
        });
        prevPos = chest(t);
        cur = nearestFoe(ctx, unit, posOf(t), range, hitSet);
      }
      if (S.ult) punchCam(S);
    };
  },

  // homing projectile that bounces between enemies
  ricochet(S) {
    const { ctx, unit, p, color } = S;
    const bounces = Math.max(1, Math.round(num(p.bounces, 4)) + (S.ult ? 2 : 0)), speed = Math.max(6, num(p.speed, 22));
    const per = S.power * 0.6, falloff = 0.88;
    S.onImpact = () => {
      const pos = chest(unit).addScaledVector(fwd(facingOf(unit)), rad(unit) + 0.3);
      let tgt = S.target && present(S.target) ? S.target : pickTarget(ctx, unit, 18);
      const dir = tgt ? chest(tgt).sub(pos).normalize() : fwd(facingOf(unit));
      const mesh = addMesh(ctx, 'orb', color, { scale: 0.28 * S.vis, pos });
      const stopTrail = mesh ? fxCall(ctx, 'trail', mesh, { color, life: 0.25 }) : null;
      let hits = 0, last = null, travelled = 0, trailT = 0;
      const tmp = new THREE.Vector3();
      const end = () => { if (typeof stopTrail === 'function') safe(stopTrail); removeMesh(mesh); fxCall(ctx, 'burst', pos.clone(), { color, count: 10, speed: 3, size: 0.15, life: 0.3, kind: 'spark' }); };
      sfx(ctx, 'shoot');
      addEffect(ctx, {
        caster: unit, life: 6,
        tick(dt, e) {
          if (tgt && !present(tgt)) tgt = nearestFoe(ctx, unit, pos, 10, last ? new Set([last]) : null);
          if (tgt) { chest(tgt, tmp); dir.copy(tmp).sub(pos); const d = dir.length(); if (d > 1e-4) dir.multiplyScalar(1 / d); }
          const step = speed * dt;
          pos.addScaledVector(dir, step); travelled += step;
          if (mesh) { mesh.position.copy(pos); mesh.rotation.y += dt * 12; }
          else if ((trailT -= dt) <= 0) { trailT = 0.05; fxCall(ctx, 'burst', pos.clone(), { color, count: 2, speed: 0.5, size: 0.2, life: 0.18, kind: 'spark' }); }
          // collision: aimed target, or anything on the way when flying blind
          let struck = null;
          if (tgt && pos.distanceTo(chest(tgt, tmp)) <= rad(tgt) + 0.45) struck = tgt;
          else if (!tgt) { for (const f of foes(ctx, unit)) if (f !== last && distXZ(posOf(f), pos) <= rad(f) + 0.4) { struck = f; break; } }
          if (struck) {
            hit(S, struck, per * Math.pow(falloff, hits), { knock: 1.2 });
            fxCall(ctx, 'byKey', S.fx, chest(struck), { color, radius: 0.9 * S.vis, power: 0.55 });
            fxCall(ctx, 'burst', chest(struck), { color, count: 12, speed: 6, size: 0.14, life: 0.3, kind: 'spark' });
            sfx(ctx, 'metal', { vol: 0.5, pitch: 1 + hits * 0.07 });
            shake(ctx, S.shakeAmt * 0.3);
            hits++; last = struck; travelled = 0;
            if (hits > bounces) { e.life = 0; return; }
            tgt = nearestFoe(ctx, unit, posOf(struck), 9, new Set([struck]));
            if (!tgt) {
              // nobody to bounce to: ricochet off the ground/air and come back for the same target once
              if (present(struck) && hits <= bounces) { tgt = struck; dir.set(rnd(-1, 1), 0.6, rnd(-1, 1)).normalize(); pos.addScaledVector(dir, 1.2); }
              else { e.life = 0; return; }
            }
          }
          if (travelled > 22) e.life = 0;
        },
        finish: end, cancel: end,
      });
    };
  },

  // ghost clones that fight with the caster's look and combo
  clone(S) {
    const { ctx, unit, p, color } = S;
    const count = clamp(Math.round(num(p.count, 2)) + (S.ult ? 1 : 0), 1, 5), duration = num(p.duration, 8);
    S.onImpact = () => {
      const spawned = [];
      const hd = unit.heroDef || (unit.def && typeof unit.def === 'object' ? unit.def : {}) || {};
      for (let i = 0; i < count; i++) {
        const a = facingOf(unit) + Math.PI / 2 + (count === 1 ? 0 : (i / (count - 1)) * Math.PI) + Math.PI;
        const pos = posOf(unit).clone().setY(0); pos.x += Math.sin(a) * 1.6; pos.z += Math.cos(a) * 1.6;
        clampToArena(ctx, pos);
        fxCall(ctx, 'burst', pos.clone().setY(1), { color, count: 22, speed: 3.5, size: 0.24, life: 0.5, kind: 'smoke' });
        fxCall(ctx, 'ring', groundAt(pos), { color, radius: 1.3, life: 0.45, thickness: 0.2 });
        let u = null;
        if (ctx.spawnUnit) {
          const rig = typeof ctx.cloneRig === 'function' ? safe(() => ctx.cloneRig(unit)) : null;
          const combo = Array.isArray(unit.combo) && unit.combo.length ? unit.combo : (hd.basic && hd.basic.combo) || null;
          const ranged = !!(combo && combo[0] && combo[0].proj);
          const def = {
            id: 'klon_' + (hd.id || unit.id || 'x'), name: (hd.name ? hd.name + ' Yansıması' : 'Yansıma'),
            kind: 'summon', summonKind: 'clone', owner: unit, rig: rig && rig.root ? rig : undefined,
            model: rig && rig.root ? undefined : (hd.model || undefined),
            base: { hp: Math.round((unit.maxHp || 1000) * 0.25), atk: Math.round((unit.atk || 100) * 0.35), def: Math.round(defStat(unit) * 0.6), crit: unit.crit || 5, spd: Math.max(5, (unit.spd || 6) * 1.1) },
            hp: Math.round((unit.maxHp || 1000) * 0.25), atk: Math.round((unit.atk || 100) * 0.35), level: unit.level || 1,
            combo: combo ? combo.map((h) => ({ ...h, proj: h.proj ? { ...h.proj, color } : undefined })) : undefined,
            attack: combo ? undefined : { dmg: 1, range: 2, arc: 100, anim: 'slash', fx: S.fx },
            ai: ranged ? 'ranged' : 'melee', anim: hd.anim || 'brawler', color, scale: 0.96, lifetime: duration, skills: [],
          };
          u = safe(() => ctx.spawnUnit(def, unit.side, pos));
        }
        if (u) {
          u.owner = unit; u.isClone = true; u.expireAt = now(ctx) + duration; u.lifetime = duration;
          if (u.fxColor === undefined || u.fxColor === null) u.fxColor = color;
          setFacing(u, facingOf(unit));
          u._ghostMats = ghostify(u.rig, color);
          spawned.push(u);
          // entry strike
          for (const t of foesInRadius(ctx, unit, posOf(u), 2.6)) hit(S, t, S.power * 0.45, { knock: 2 });
          fxCall(ctx, 'slash', chest(u), facingOf(u), { color, radius: 2, arc: 200 });
        } else spawned.push(spiritFallback(S, pos, duration));
      }
      sfx(ctx, 'whoosh'); punchCam(S, 0.5);
      const gone = () => { for (const u of spawned) despawnClone(ctx, u, color); };
      addEffect(ctx, { caster: unit, life: duration, finish: gone, cancel: gone });
    };
  },

  // teleport from enemy to enemy, striking each
  blink_strike(S) {
    const { ctx, unit, p, color } = S;
    const hits = clamp(Math.round(num(p.hits, 4)) + (S.ult ? 2 : 0), 1, 12), range = num(p.range, 8);
    const gap = 0.15;
    S.extraBusy = S.dur * 0.4 + hits * gap + 0.25;
    S.onImpact = () => {
      unit.invulnUntil = Math.max(unit.invulnUntil || 0, now(ctx) + hits * gap + 0.3);
      const struck = new Set();
      let any = false;
      for (let i = 0; i < hits; i++) {
        after(ctx, unit, i * gap, () => {
          const last = i === hits - 1;
          let t = nearestFoe(ctx, unit, posOf(unit), range, struck);
          if (!t) { struck.clear(); t = nearestFoe(ctx, unit, posOf(unit), range); }
          if (!t) {
            if (i === 0) { // nothing in range: blink forward and cut the air
              blinkTo(ctx, unit, posOf(unit).clone().addScaledVector(fwd(facingOf(unit)), Math.min(range, 5)), color);
              fxCall(ctx, 'slash', chest(unit), facingOf(unit), { color, radius: 2.4, arc: 220 });
              for (const f of foesInRadius(ctx, unit, posOf(unit), 2.5)) hit(S, f, S.power, { knock: 2 });
            }
            return;
          }
          struck.add(t); any = true;
          const side = (i % 2 ? 1 : -1) * (0.9 + 0.3 * Math.random());
          const a = angleTo(posOf(t), posOf(unit)) + side;
          const dest = posOf(t).clone().setY(0); const off = rad(t) + rad(unit) + 0.4;
          dest.x += Math.sin(a) * off; dest.z += Math.cos(a) * off;
          blinkTo(ctx, unit, dest, color);
          faceToward(unit, posOf(t));
          fxCall(ctx, 'slash', chest(t), facingOf(unit) + (i % 2 ? 0.4 : -0.4), { color, radius: 1.8 * S.vis, arc: 170, finisher: last });
          fxCall(ctx, 'byKey', S.fx, chest(t), { color, radius: 0.8, power: 0.5 });
          hit(S, t, S.power / hits * (last ? 1.3 : 0.95), { knock: last ? 4 : 0.4, stun: last ? 0.4 : 0 });
          sfx(ctx, last ? 'hit_heavy' : 'slash', { vol: 0.7, pitch: 1 + i * 0.05 });
          if (last) punchCam(S); else shake(ctx, S.shakeAmt * 0.25);
        });
      }
      after(ctx, unit, hits * gap + 0.05, () => { if (any) fxCall(ctx, 'ring', groundAt(posOf(unit)), { color, radius: 2.4 * S.vis, life: 0.4, thickness: 0.3 }); });
    };
  },

  // a wall that rises between caster and foes, blocks foe movement, damages on rise and on contact
  wall(S) {
    const { ctx, unit, p, color } = S;
    const length = num(p.length, 8) * (S.ult ? 1.3 : 1), duration = num(p.duration, 5), width = 0.9, height = 2.6;
    S.onImpact = () => {
      const dir = aimDir(S);
      const dTarget = S.target && present(S.target) ? distXZ(posOf(S.target), posOf(unit)) : 6;
      const c = posOf(unit).clone().setY(0).addScaledVector(dir, clamp(dTarget * 0.55, 2, 6));
      clampToArena(ctx, c, 1);
      const nx = dir.z, nz = -dir.x; // along the wall
      const a = new THREE.Vector3(c.x - nx * length / 2, 0, c.z - nz * length / 2);
      const b = new THREE.Vector3(c.x + nx * length / 2, 0, c.z + nz * length / 2);
      const mesh = addMesh(ctx, 'box', color, { solid: true, opacity: 0.9, glow: 0.8 });
      if (mesh) { mesh.position.copy(c); mesh.rotation.y = Math.atan2(nx, nz); mesh.scale.set(width, 0.01, length); }
      const obs = {
        id: 'wall_' + (++stateOf(ctx).n), type: 'wall', shape: 'segment', a, b, width, height, side: unit.side, owner: unit,
        until: now(ctx) + duration, active: true,
        collide(q, r = 0.5) { return this.active && segDist(q, this.a, this.b) < this.width / 2 + r; },
      };
      if (!Array.isArray(ctx.obstacles)) ctx.obstacles = [];
      ctx.obstacles.push(obs);
      // eruption
      fxCall(ctx, 'burst', c.clone().setY(0.5), { color: '#8a7a66', count: 30, speed: 6, size: 0.3, life: 0.6, gravity: 9, kind: 'shard' });
      for (let i = 0; i <= 4; i++) fxCall(ctx, 'pillar', groundAt(a.clone().lerp(b, i / 4)), { color, height: height + 1, radius: 0.55, life: 0.5 });
      sfx(ctx, 'crystal'); sfx(ctx, 'hit_heavy', { vol: 0.7 }); punchCam(S, 0.8);
      for (const t of foesOnSegment(ctx, unit, a, b, width + 1.2)) { hit(S, t, S.power * 0.6, { knock: 3 }); launchS(S, t, 1.2); }
      const pulses = Math.max(1, Math.floor(duration));
      let pulseT = 1, glowT = 0;
      const remove = () => {
        obs.active = false;
        const i = Array.isArray(ctx.obstacles) ? ctx.obstacles.indexOf(obs) : -1; if (i >= 0) ctx.obstacles.splice(i, 1);
        removeMesh(mesh);
        fxCall(ctx, 'burst', c.clone().setY(1), { color, count: 24, speed: 4, size: 0.28, life: 0.5, gravity: 6, kind: 'shard' });
      };
      addEffect(ctx, {
        caster: unit, life: duration,
        tick(dt, e) {
          if (mesh) { const k = e.t < 0.25 ? easeOut(e.t / 0.25) : e.t > duration - 0.3 ? Math.max(0.01, (duration - e.t) / 0.3) : 1; mesh.scale.y = height * k; }
          // block: push foes out of the segment
          for (const t of foes(ctx, unit)) {
            const q = posOf(t); if ((q.y || 0) > height) continue;
            const r = rad(t);
            const abx = b.x - a.x, abz = b.z - a.z, L = abx * abx + abz * abz;
            const s = clamp(((q.x - a.x) * abx + (q.z - a.z) * abz) / L, 0, 1);
            const px = a.x + abx * s, pz = a.z + abz * s;
            let dx = q.x - px, dz = q.z - pz; const d = Math.hypot(dx, dz), need = width / 2 + r;
            if (d >= need) continue;
            if (d < 1e-4) { dx = dir.x; dz = dir.z; } else { dx /= d; dz /= d; }
            q.x = px + dx * need; q.z = pz + dz * need;
            if (t.vel) { const vn = t.vel.x * dx + t.vel.z * dz; if (vn < 0) { t.vel.x -= vn * dx; t.vel.z -= vn * dz; } }
          }
          glowT -= dt;
          if (!mesh && glowT <= 0) { glowT = 0.35; for (let i = 0; i <= 3; i++) fxCall(ctx, 'pillar', groundAt(a.clone().lerp(b, i / 3)), { color, height, radius: 0.45, life: 0.4 }); }
          pulseT -= dt;
          if (pulseT <= 0) {
            pulseT = 1;
            const near = foesOnSegment(ctx, unit, a, b, width + 1.1);
            for (const t of near) { hit(S, t, S.power * 0.4 / pulses, { knock: 1.5 }); fxCall(ctx, 'burst', chest(t), { color, count: 6, speed: 3, size: 0.14, life: 0.25, kind: 'spark' }); }
            if (near.length) sfx(ctx, 'energy', { vol: 0.4 });
          }
        },
        finish: remove, cancel: remove,
      });
    };
  },

  // mines that arm, then explode when a foe steps close (or at the end)
  mine(S) {
    const { ctx, unit, p, color } = S;
    const count = clamp(Math.round(num(p.count, 3)) + (S.ult ? 2 : 0), 1, 10), radius = num(p.radius, 2.5) * (S.ult ? 1.2 : 1), arm = Math.max(0, num(p.arm, 0.8));
    const life = 10;
    S.onImpact = () => {
      const c = aimPoint(S, 9, 4); clampToArena(ctx, c, 1);
      const mines = [];
      for (let i = 0; i < count; i++) {
        const a = TAU * i / count + rnd(-0.3, 0.3), r = count === 1 ? 0 : rnd(1.2, 2.4);
        const pos = new THREE.Vector3(c.x + Math.sin(a) * r, 0, c.z + Math.cos(a) * r); clampToArena(ctx, pos, 1);
        const mesh = addMesh(ctx, 'disc', color, { solid: true, base: '#2a2d36', glow: 0.3, scale: 0.32, pos });
        const top = chest(unit);
        fxCall(ctx, 'beam', top, groundAt(pos), { color, width: 0.1, life: 0.15 });
        fxCall(ctx, 'burst', groundAt(pos), { color, count: 6, speed: 2, size: 0.12, life: 0.25, kind: 'spark' });
        mines.push({ pos, mesh, armed: false, done: false, blink: 0 });
      }
      sfx(ctx, 'metal');
      const boom = (m) => {
        if (m.done) return; m.done = true;
        removeMesh(m.mesh);
        fxCall(ctx, 'explosion', m.pos.clone().setY(0.4), { color, radius: radius * 0.9 * S.vis });
        fxCall(ctx, 'ring', groundAt(m.pos), { color, radius: radius * S.vis, life: 0.4, thickness: 0.3 });
        fxCall(ctx, 'byKey', S.fx, groundAt(m.pos), { color, radius, power: 0.7 });
        sfx(ctx, 'explosion', { vol: 0.8, pitch: rnd(0.9, 1.1) });
        shake(ctx, S.shakeAmt * 0.7);
        for (const t of foesInRadius(ctx, unit, m.pos, radius)) { hit(S, t, S.power * 0.9, { knock: 3.5 }); launchS(S, t, 0.9); }
      };
      const fizzle = () => { for (const m of mines) if (!m.done) { m.done = true; removeMesh(m.mesh); fxCall(ctx, 'burst', groundAt(m.pos), { color, count: 6, speed: 1.5, size: 0.2, life: 0.4, kind: 'smoke' }); } };
      addEffect(ctx, {
        caster: unit, life,
        tick(dt, e) {
          let left = 0;
          for (const m of mines) {
            if (m.done) continue; left++;
            if (!m.armed && e.t >= arm) { m.armed = true; fxCall(ctx, 'ring', groundAt(m.pos), { color, radius: 0.7, life: 0.3, thickness: 0.12 }); }
            m.blink -= dt;
            if (m.blink <= 0) {
              m.blink = m.armed ? 0.45 : 0.18;
              if (m.mesh && m.mesh.material && m.mesh.material.emissiveIntensity !== undefined) m.mesh.material.emissiveIntensity = m.mesh.material.emissiveIntensity > 1 ? 0.3 : 2.2;
              else if (!m.mesh) fxCall(ctx, 'burst', groundAt(m.pos), { color, count: 2, speed: 0.5, size: 0.18, life: 0.2, kind: 'spark' });
            }
            if (m.armed) for (const t of foes(ctx, unit)) if (distXZ(posOf(t), m.pos) <= 1.1 + rad(t)) { boom(m); break; }
          }
          if (!left) e.life = 0;
        },
        finish() { for (const m of mines) boom(m); },
        cancel: fizzle,
      });
    };
  },

  // projectiles falling from the sky on an area for a duration
  rain(S) {
    const { ctx, unit, p, color } = S;
    const radius = num(p.radius, 5) * (S.ult ? 1.2 : 1), count = clamp(Math.round(num(p.count, 12)) + (S.ult ? 8 : 0), 1, 60), duration = Math.max(0.2, num(p.duration, 2));
    const per = S.power / Math.max(2, count * 0.3);
    S.onImpact = () => {
      const c = aimPoint(S, 14, 6); clampToArena(ctx, c, 1);
      fxCall(ctx, 'ring', groundAt(c), { color, radius: radius * S.vis, life: duration + 0.3, thickness: 0.15 });
      fxCall(ctx, 'pillar', groundAt(posOf(unit)), { color, height: 10, radius: 0.5, life: 0.5 });
      const lightning = ['lightning', 'energy', 'light'].includes(S.fx);
      const interval = duration / count;
      let next = 0, n = 0;
      addEffect(ctx, {
        caster: unit, life: duration + 0.05,
        tick(dt, e) {
          while (e.t >= next && n < count) {
            next += interval; n++;
            const list = foesInRadius(ctx, unit, c, radius);
            let at;
            if (list.length && Math.random() < 0.55) { at = posOf(list[(Math.random() * list.length) | 0]).clone(); at.x += rnd(-0.8, 0.8); at.z += rnd(-0.8, 0.8); }
            else { const a = rnd(0, TAU), r = Math.sqrt(Math.random()) * radius; at = c.clone(); at.x += Math.sin(a) * r; at.z += Math.cos(a) * r; }
            const sky = at.clone(); sky.y = 13; sky.x += rnd(-2, 2); sky.z += rnd(-2, 2);
            if (lightning) fxCall(ctx, 'lightning', sky, groundAt(at), { color, branches: 1 });
            else fxCall(ctx, 'beam', sky, groundAt(at), { color, width: 0.22 * S.vis, life: 0.14 });
            fxCall(ctx, 'explosion', at.clone().setY(0.3), { color, radius: 1.3 * S.vis });
            if (n % 3 === 0) sfx(ctx, lightning ? 'thunder' : 'explosion', { vol: 0.45, pitch: rnd(0.9, 1.15) });
            if (n % 2 === 0) shake(ctx, S.shakeAmt * 0.25);
            const last = n === count;
            for (const t of foesInRadius(ctx, unit, at, 1.5 * S.vis)) hit(S, t, per, { knock: last ? 3 : 0.5 });
          }
        },
      });
    };
  },

  // blades orbiting the caster
  orbit(S) {
    const { ctx, unit, p, color } = S;
    const count = clamp(Math.round(num(p.count, 3)) + (S.ult ? 2 : 0), 1, 10), radius = num(p.radius, 2.2) * (S.ult ? 1.25 : 1), duration = num(p.duration, 5);
    const omega = S.ult ? 6.5 : 5;
    const perHit = S.power * (TAU / omega) / (count * duration) * 1.15;
    S.onImpact = () => {
      const blades = [];
      for (let i = 0; i < count; i++) blades.push({ mesh: addMesh(ctx, 'blade', color, { scale: S.vis * 1.1 }), pos: new THREE.Vector3(), cd: new Map() });
      sfx(ctx, 'whoosh');
      fxCall(ctx, 'ring', groundAt(posOf(unit)), { color, radius: radius * S.vis, life: 0.45, thickness: 0.25 });
      let phase = facingOf(unit), vis = 0, sndCd = 0;
      const end = () => { for (const b of blades) { removeMesh(b.mesh); fxCall(ctx, 'burst', b.pos.clone(), { color, count: 6, speed: 2, size: 0.15, life: 0.3, kind: 'spark' }); } };
      addEffect(ctx, {
        caster: unit, life: duration,
        tick(dt, e) {
          phase += omega * dt;
          const c = posOf(unit), y = (c.y || 0) + heightOf(unit) * 0.5;
          const grow = Math.min(1, e.t / 0.3) * (e.t > duration - 0.3 ? Math.max(0.2, (duration - e.t) / 0.3) : 1);
          vis -= dt; const showFx = vis <= 0; if (showFx) vis = 0.07;
          for (let i = 0; i < blades.length; i++) {
            const b = blades[i], a = phase + TAU * i / blades.length, r = radius * grow;
            b.pos.set(c.x + Math.sin(a) * r, y + Math.sin(e.t * 4 + i) * 0.15, c.z + Math.cos(a) * r);
            if (b.mesh) { b.mesh.position.copy(b.pos); b.mesh.rotation.set(0, a + Math.PI / 2, 0.3); }
            else if (showFx) fxCall(ctx, 'burst', b.pos.clone(), { color, count: 2, speed: 0.4, size: 0.22, life: 0.15, kind: 'spark' });
            for (const t of foes(ctx, unit)) {
              if (distXZ(posOf(t), b.pos) > rad(t) + 0.55) continue;
              const ready = b.cd.get(t) || 0; if (e.t < ready) continue;
              b.cd.set(t, e.t + 0.35);
              if (hit(S, t, perHit, { knock: 0.8 }) > 0) {
                fxCall(ctx, 'burst', chest(t), { color, count: 6, speed: 4, size: 0.12, life: 0.2, kind: 'spark' });
                if (sndCd <= 0) { sndCd = 0.12; sfx(ctx, 'slash', { vol: 0.4, pitch: rnd(1, 1.3) }); }
              }
            }
          }
          sndCd -= dt;
        },
        finish: end, cancel: end,
      });
    };
  },

  // charge, then fire a wide piercing shot
  charge_shot(S) {
    const { ctx, unit, p, color } = S;
    const charge = clamp(num(p.charge, 1), 0.2, 3), width = num(p.width, 1.4) * S.vis, length = num(p.length, 14) * (S.ult ? 1.25 : 1);
    S.extraBusy = S.dur * S.hitAt + charge + 0.35;
    S.onImpact = () => {
      playAnim(unit, 'charge_loop', 'skill_charge', { loop: true });
      sfx(ctx, 'charge');
      let pulse = 0;
      addEffect(ctx, {
        caster: unit, life: charge, channel: true, interrupt: true,
        tick(dt, e) {
          const t = S.target && present(S.target) ? S.target : pickTarget(ctx, unit, length + 2);
          if (t) turnToward(unit, posOf(t), 3 * dt);
          unit.busyUntil = Math.max(unit.busyUntil || 0, now(ctx) + 0.2);
          pulse -= dt;
          if (pulse <= 0) {
            pulse = 0.12;
            const k = e.t / charge, hand = chest(unit).addScaledVector(fwd(facingOf(unit)), 0.6);
            fxCall(ctx, 'burst', hand, { color, count: 4 + Math.round(k * 8), speed: -2.5 - k * 3, size: 0.12 + k * 0.15, life: 0.25, kind: 'spark' });
            if (k > 0.5) fxCall(ctx, 'ring', hand, { color, radius: 0.9 - k * 0.5, life: 0.15, thickness: 0.06 });
            shake(ctx, 0.04 + k * 0.06);
          }
        },
        finish() {
          const a = chest(unit).addScaledVector(fwd(facingOf(unit)), 0.5);
          const b = a.clone().addScaledVector(fwd(facingOf(unit)), length);
          fxCall(ctx, 'beam', a, b, { color, width: width * 1.2, life: 0.35 });
          fxCall(ctx, 'beam', a, b, { color: '#ffffff', width: width * 0.35, life: 0.25 });
          fxCall(ctx, 'explosion', b.clone(), { color, radius: 2.2 * S.vis });
          fxCall(ctx, 'burst', a, { color, count: 26, speed: 8, size: 0.2, life: 0.35, kind: 'spark' });
          fxCall(ctx, 'flash', color, S.ult ? 0.45 : 0.2);
          sfx(ctx, 'laser'); sfx(ctx, 'explosion', { vol: 0.7 });
          punchCam(S, 1.1);
          for (const t of foesOnSegment(ctx, unit, a, b, width)) {
            hit(S, t, S.power, { knock: 5, stun: 0.3 });
            fxCall(ctx, 'byKey', S.fx, chest(t), { color, radius: 1.1, power: 0.8 });
          }
          if (unit.recoil !== false && unit.kind !== 'boss') { const q = posOf(unit); const f = fwd(facingOf(unit), _v2); q.x -= f.x * 0.5; q.z -= f.z * 0.5; clampToArena(ctx, q); }
        },
        cancel() { fxCall(ctx, 'burst', chest(unit), { color, count: 10, speed: 2, size: 0.2, life: 0.3, kind: 'smoke' }); },
      });
    };
  },

  // uppercut wave that launches foes, air follow-ups, slam on landing
  air_launch(S) {
    const { ctx, unit, p, color } = S;
    const radius = num(p.radius, 3.5) * (S.ult ? 1.2 : 1), height = clamp(num(p.height, 3), 0.8, 8);
    const T = airtime(height);
    S.extraBusy = S.dur * S.hitAt + T + 0.2;
    S.onImpact = () => {
      const c = posOf(unit).clone().setY(0);
      fxCall(ctx, 'ring', groundAt(c), { color, radius: radius * S.vis, life: 0.4, thickness: 0.4 });
      fxCall(ctx, 'burst', groundAt(c), { color: '#8a7a66', count: 24, speed: 5, size: 0.28, life: 0.5, gravity: 8, kind: 'shard', spread: 'up' });
      fxCall(ctx, 'pillar', groundAt(c), { color, height: height + 3, radius: radius * 0.45, life: 0.45 });
      sfx(ctx, 'hit_heavy'); sfx(ctx, 'whoosh', { vol: 0.6 });
      punchCam(S, 0.8);
      const lifted = foesInRadius(ctx, unit, c, radius);
      for (const t of lifted) { hit(S, t, S.power * 0.35, { knock: 0.3 }); launchS(S, t, height); }
      if (!lifted.length) return;
      // caster jumps after them
      unit.skillAir = true;
      unit.invulnUntil = Math.max(unit.invulnUntil || 0, now(ctx) + T);
      moveOver(ctx, unit, posOf(unit).clone(), T * 0.95, {
        height: height * 0.8, ease: (k) => k,
        onEnd() {
          unit.skillAir = false;
          const at = posOf(unit).clone().setY(0);
          fxCall(ctx, 'explosion', at.clone().setY(0.3), { color, radius: radius * 0.7 * S.vis });
          fxCall(ctx, 'ring', groundAt(at), { color, radius: radius * S.vis, life: 0.45, thickness: 0.4 });
          sfx(ctx, 'land'); punchCam(S, 1);
          for (const t of foesInRadius(ctx, unit, at, radius + 0.5)) hit(S, t, S.power * 0.25, { knock: 3, stun: 0.3 });
        },
      });
      for (let k = 0; k < 2; k++) {
        after(ctx, unit, T * (0.3 + k * 0.22), () => {
          for (const t of lifted) {
            if (!present(t) || distXZ(posOf(t), posOf(unit)) > radius + 2) continue;
            hit(S, t, S.power * 0.2, { knock: 0 });
            fxCall(ctx, 'slash', chest(t), facingOf(unit) + (k ? 0.5 : -0.5), { color, radius: 1.5, arc: 160 });
          }
          sfx(ctx, 'slash', { vol: 0.6, pitch: 1.1 + k * 0.1 }); shake(ctx, S.shakeAmt * 0.3);
        });
      }
    };
  },

  // spikes erupting in a line (fan of 3 lines on ult)
  ground_spike(S) {
    const { ctx, unit, p, color } = S;
    const count = clamp(Math.round(num(p.count, 6)), 2, 20), length = num(p.length, 8) * (S.ult ? 1.2 : 1);
    S.onImpact = () => {
      const base = facingOf(unit), lines = S.ult ? [-0.35, 0, 0.35] : [0];
      const o = posOf(unit).clone().setY(0);
      const spikeR = 0.5 * S.vis, hitR = 1.1 * S.vis;
      const meshes = [];
      sfx(ctx, 'crystal');
      for (const da of lines) {
        const dir = fwd(base + da);
        for (let i = 0; i < count; i++) {
          const at = o.clone().addScaledVector(dir, 1 + (length - 1) * (i / Math.max(1, count - 1)));
          after(ctx, unit, i * 0.06, () => {
            const h = 1.4 + Math.random() * 0.9 + (S.ult ? 0.6 : 0);
            const m = addMesh(ctx, 'spike', color, { solid: true, base: '#3a3442', glow: 0.9, pos: groundAt(at) });
            if (m) { m.scale.set(spikeR, 0.01, spikeR); m.rotation.set(rnd(-0.15, 0.15), rnd(0, TAU), rnd(-0.15, 0.15)); meshes.push({ m, h, t: 0 }); }
            else fxCall(ctx, 'pillar', groundAt(at), { color, height: h, radius: spikeR, life: 0.5 });
            fxCall(ctx, 'burst', groundAt(at), { color: '#8a7a66', count: 8, speed: 4, size: 0.22, life: 0.4, gravity: 9, kind: 'shard', spread: 'up' });
            if (i % 2 === 0) sfx(ctx, 'hit', { vol: 0.4, pitch: rnd(0.8, 1.1) });
            shake(ctx, S.shakeAmt * 0.2);
            for (const t of foesInRadius(ctx, unit, at, hitR)) {
              if (hit(S, t, S.power * 0.7, { knock: 1.5 }) > 0) launchS(S, t, 1.3);
            }
          });
        }
      }
      const end = () => { for (const s of meshes) removeMesh(s.m); meshes.length = 0; };
      addEffect(ctx, {
        caster: unit, life: count * 0.06 + 1.1, keep: true,
        tick(dt) {
          for (const s of meshes) {
            s.t += dt; const k = s.t < 0.12 ? easeOut(s.t / 0.12) : s.t > 0.75 ? Math.max(0.01, 1 - (s.t - 0.75) / 0.3) : 1;
            s.m.scale.y = s.h * k;
          }
        },
        finish: end, cancel: end,
      });
      punchCam(S, 0.7);
    };
  },

  // mark foes; marks detonate after duration (or when the marked foe dies)
  mark(S) {
    const { ctx, unit, p, color } = S;
    const duration = Math.max(0.3, num(p.duration, 4));
    const d = p.detonate;
    const det = typeof d === 'number' && isFinite(d) ? (d <= 1 ? clamp(d, 0.2, 1) : clamp(1 - 1 / (d + 1), 0.5, 0.9)) : 0.7;
    const maxN = S.ult ? 6 : 3;
    S.onImpact = () => {
      const first = S.target && present(S.target) ? S.target : pickTarget(ctx, unit, 14);
      if (!first) { fxCall(ctx, 'ring', groundAt(posOf(unit)), { color, radius: 2, life: 0.4, thickness: 0.2 }); return; }
      const marked = [first];
      for (const t of foes(ctx, unit).sort((x, y) => distXZ(posOf(x), posOf(first)) - distXZ(posOf(y), posOf(first)))) {
        if (marked.length >= maxN) break;
        if (t !== first && distXZ(posOf(t), posOf(first)) <= 6) marked.push(t);
      }
      const EL = elementsMod(S);
      const marks = marked.map((t) => {
        fxCall(ctx, 'beam', chest(unit), chest(t), { color, width: 0.1, life: 0.2 });
        fxCall(ctx, 'text', posOf(t).clone().setY((posOf(t).y || 0) + heightOf(t) + 0.5), 'İşaret', color);
        hit(S, t, S.power * (1 - det), { knock: 0 });
        addBuff(ctx, t, { id: (S.skill.id || 'mark') + '_mark', stat: 'dmgTaken', value: 0.15, time: duration });
        if (EL && typeof EL.addStatus === 'function') safe(() => EL.addStatus(ctx, t, 'mark', { time: duration, src: unit }));
        t.markedBy = unit; t.markUntil = now(ctx) + duration;
        return { t, done: false, at: posOf(t).clone() };
      });
      sfx(ctx, 'magic');
      const blow = (m) => {
        if (m.done) return; m.done = true;
        const c = present(m.t) ? posOf(m.t).clone() : m.at;
        if (m.t.markedBy === unit) { m.t.markedBy = null; m.t.markUntil = 0; }
        fxCall(ctx, 'explosion', c.clone().setY(0.8), { color, radius: 2.3 * S.vis });
        fxCall(ctx, 'byKey', S.fx, c.clone().setY(0.5), { color, radius: 2.3, power: 0.8 });
        sfx(ctx, 'explosion', { vol: 0.7 }); shake(ctx, S.shakeAmt * 0.6);
        if (present(m.t)) hit(S, m.t, S.power * det, { knock: 3, stun: 0.3 });
        for (const t of foesInRadius(ctx, unit, c, 2.5)) if (t !== m.t) hit(S, t, S.power * det * 0.5, { knock: 2 });
      };
      let vis = 0;
      const clear = () => { for (const m of marks) if (m.t.markedBy === unit) { m.t.markedBy = null; m.t.markUntil = 0; } };
      addEffect(ctx, {
        caster: unit, life: duration,
        tick(dt) {
          vis -= dt; const show = vis <= 0; if (show) vis = 0.4;
          for (const m of marks) {
            if (m.done) continue;
            if (!present(m.t)) { blow(m); continue; }  // died while marked → bursts on neighbours
            m.at.copy(posOf(m.t));
            if (show) fxCall(ctx, 'ring', posOf(m.t).clone().setY((posOf(m.t).y || 0) + heightOf(m.t) + 0.35), { color, radius: 0.45, life: 0.35, thickness: 0.08 });
          }
        },
        finish() { for (const m of marks) blow(m); },
        cancel: clear,
      });
    };
  },

  // life-draining zone that follows the caster
  drain(S) {
    const { ctx, unit, p, color } = S;
    const radius = num(p.radius, 4) * (S.ult ? 1.2 : 1), duration = Math.max(0.3, num(p.duration, 3)), lifesteal = clamp(num(p.lifesteal, 0.5), 0, 2);
    const interval = 0.3, ticks = Math.max(1, Math.round(duration / interval)), per = S.power / ticks;
    S.onImpact = () => {
      fxCall(ctx, 'byKey', S.fx || 'void', groundAt(posOf(unit)), { color, radius, power: 0.7 });
      const stopAura = fxCall(ctx, 'aura', unit, color);
      let next = 0, n = 0, ring = 0;
      const stop = () => { if (typeof stopAura === 'function') safe(stopAura); };
      addEffect(ctx, {
        caster: unit, life: duration,
        tick(dt, e) {
          const c = posOf(unit);
          ring -= dt;
          if (ring <= 0) { ring = 0.35; fxCall(ctx, 'ring', groundAt(c), { color, radius: radius * S.vis, life: 0.4, thickness: 0.18, reverse: true }); }
          while (e.t >= next && n < ticks) {
            next += interval; n++;
            let dealt = 0;
            for (const t of foesInRadius(ctx, unit, c, radius)) {
              dealt += hit(S, t, per, { knock: 0 }) || 0;
              fxCall(ctx, 'beam', chest(t), chest(unit), { color, width: 0.12, life: interval * 0.9 });
              fxCall(ctx, 'burst', chest(t), { color, count: 4, speed: 2, size: 0.15, life: 0.3, kind: 'ember' });
            }
            if (dealt > 0 && lifesteal > 0) {
              const h = heal(ctx, unit, dealt * lifesteal);
              if (h > 0) fxCall(ctx, 'burst', chest(unit), { color: '#5dff8a', count: 6, speed: 1.5, size: 0.16, life: 0.4, gravity: -2, kind: 'star' });
            }
            if (n % 3 === 0) sfx(ctx, 'void', { vol: 0.35 });
          }
        },
        finish: stop, cancel: stop,
      });
    };
  },

  // force foes to target the caster; caster toughens up
  taunt(S) {
    const { ctx, unit, p, color } = S;
    const radius = num(p.radius, 6) * (S.ult ? 1.3 : 1), duration = Math.max(0.5, num(p.duration, 3));
    S.onImpact = () => {
      const c = posOf(unit).clone();
      fxCall(ctx, 'ring', groundAt(c), { color, radius: radius * S.vis, life: 0.6, thickness: 0.5 });
      fxCall(ctx, 'burst', chest(unit), { color, count: 30, speed: 7, size: 0.25, life: 0.5, kind: 'spark' });
      sfx(ctx, 'roar'); punchCam(S, 0.8);
      const list = foesInRadius(ctx, unit, c, radius);
      const until = now(ctx) + duration;
      for (const t of list) {
        hit(S, t, S.power * 0.6, { knock: 1.5 });
        t.tauntedBy = unit; t.tauntUntil = now(ctx) + (t.kind === 'boss' ? duration * 0.5 : duration); t.target = unit;
        fxCall(ctx, 'text', posOf(t).clone().setY((posOf(t).y || 0) + heightOf(t) + 0.5), '!', '#ff4040');
      }
      const prevTaunt = unit.taunt;
      unit.taunt = true; unit.tauntUntil = until;
      const id = S.skill.id || 'taunt';
      addBuff(ctx, unit, { id: id + '_def', stat: 'def', value: 0.4, time: duration });
      addBuff(ctx, unit, { id: id + '_dt', stat: 'dmgTaken', value: -0.2, time: duration });
      const stopAura = fxCall(ctx, 'aura', unit, color);
      const release = () => {
        unit.taunt = prevTaunt || false;
        for (const t of list) if (t.tauntedBy === unit) { t.tauntedBy = null; t.tauntUntil = 0; }
        if (typeof stopAura === 'function') safe(stopAura);
      };
      addEffect(ctx, {
        caster: unit, life: duration,
        tick() { for (const t of list) if (t.tauntedBy === unit && present(t) && (t.tauntUntil || 0) > now(ctx)) t.target = unit; },
        finish() {
          // retaliation burst on whoever is still close
          const near = foesInRadius(ctx, unit, posOf(unit), 3.5);
          if (near.length) {
            fxCall(ctx, 'explosion', chest(unit), { color, radius: 3 * S.vis }); sfx(ctx, 'hit_heavy'); shake(ctx, S.shakeAmt * 0.6);
            for (const t of near) hit(S, t, S.power * 0.4, { knock: 3 });
          }
          release();
        },
        cancel: release,
      });
    };
  },

  // reflect a fraction of incoming damage back to the attacker; shatters for skill damage at the end
  reflect(S) {
    const { ctx, unit, p, color } = S;
    const duration = Math.max(0.5, num(p.duration, 3)), frac = clamp(num(p.frac, 0.5), 0.05, 0.8);
    S.onImpact = () => {
      const id = S.skill.id || 'reflect';
      addBuff(ctx, unit, { id: id + '_dt', stat: 'dmgTaken', value: -0.25, time: duration });
      unit.reflectUntil = now(ctx) + duration; unit.reflectFrac = frac;
      const shell = addMesh(ctx, 'shell', color, { opacity: 0.22, scale: heightOf(unit) * 0.62 });
      fxCall(ctx, 'ring', chest(unit), { color, radius: 1.4, life: 0.5, thickness: 0.25 });
      sfx(ctx, 'shield');
      let prevHp = unit.hp, prevSh = unit.shield || 0, pool = 0, flushT = 0, vis = 0;
      const tidy = () => { removeMesh(shell); if ((unit.reflectUntil || 0) <= now(ctx) + 0.05) { unit.reflectUntil = 0; unit.reflectFrac = 0; } };
      addEffect(ctx, {
        caster: unit, life: duration,
        tick(dt, e) {
          if (shell) { shell.position.copy(posOf(unit)).setY((posOf(unit).y || 0) + heightOf(unit) * 0.55); shell.rotation.y += dt; shell.material.opacity = 0.18 + 0.06 * Math.sin(e.t * 9); }
          else if ((vis -= dt) <= 0) { vis = 0.3; fxCall(ctx, 'ring', chest(unit), { color, radius: 1.1, life: 0.3, thickness: 0.1 }); }
          const sh = unit.shield || 0;
          const lost = Math.max(0, prevHp - unit.hp) + Math.max(0, prevSh - sh);
          prevHp = unit.hp; prevSh = sh;
          if (lost > 0) pool += lost;
          flushT -= dt;
          if (pool > 0 && flushT <= 0) {
            flushT = 0.15;
            let src = [unit._lastHitBy, unit.lastAttacker, unit.lastHitBy].find((x) => x && x.side !== unit.side && present(x));
            if (!src) src = nearestFoe(ctx, unit, posOf(unit), 10);
            if (src) {
              const mult = (pool * frac) / Math.max(1, unit.atk || 100);
              fxCall(ctx, 'beam', chest(unit), chest(src), { color, width: 0.14, life: 0.15 });
              fxCall(ctx, 'burst', chest(src), { color, count: 8, speed: 4, size: 0.14, life: 0.25, kind: 'shard' });
              hit(S, src, mult, { uncapped: true, knock: 0.5, crit: false });
              sfx(ctx, 'shield', { vol: 0.4, pitch: 1.3 });
            }
            pool = 0;
          }
        },
        finish() {
          fxCall(ctx, 'burst', chest(unit), { color, count: 30, speed: 7, size: 0.22, life: 0.45, kind: 'shard' });
          fxCall(ctx, 'ring', groundAt(posOf(unit)), { color, radius: 3.2 * S.vis, life: 0.45, thickness: 0.35 });
          sfx(ctx, 'crystal'); punchCam(S, 0.7);
          for (const t of foesInRadius(ctx, unit, posOf(unit), 3.2 * S.vis)) hit(S, t, S.power, { knock: 4 });
          tidy();
        },
        cancel: tidy,
      });
    };
  },

  // revive a fallen teammate (benched dead hero) at hp fraction; otherwise heals the team
  revive(S) {
    const { ctx, unit, p, color } = S;
    const frac = clamp(num(p.hp, 0.4), 0.05, 1);
    S.onImpact = () => {
      fxCall(ctx, 'pillar', groundAt(posOf(unit)), { color, height: 12, radius: 1.2, life: 1 });
      fxCall(ctx, 'ring', groundAt(posOf(unit)), { color, radius: 5 * S.vis, life: 0.8, thickness: 0.4 });
      fxCall(ctx, 'burst', chest(unit), { color: '#fff4c0', count: 30, speed: 3, size: 0.24, life: 0.9, gravity: -2, kind: 'star' });
      sfx(ctx, 'heal'); sfx(ctx, 'magic', { vol: 0.6 });
      const revived = [];
      let dead;
      if (unit.side === 'hero' && Array.isArray(ctx.team) && ctx.team.length) dead = ctx.team.filter((u) => u !== unit && !alive(u));
      else dead = (ctx.units || []).filter((u) => u !== unit && u.side === unit.side && !alive(u) && u.kind !== 'summon' && u.kind !== 'boss' && !u._removeNow && distXZ(posOf(u), posOf(unit)) <= 14);
      const max = S.ult ? 3 : 1;
      for (const u of dead) {
        if (revived.length >= max) break;
        let ok = false;
        if (typeof ctx.reviveHero === 'function') ok = !!safe(() => ctx.reviveHero(u, frac));
        if (!ok && typeof ctx.reviveUnit === 'function') ok = !!safe(() => ctx.reviveUnit(u, frac));
        if (!ok && u.side === 'hero' && u.benched) {
          // benched dead hero (not in the arena): bring back directly so it can be switched in again
          u.alive = true; u.hp = Math.max(1, Math.round((u.maxHp || 1000) * frac)); u.state = 'idle'; u._deadAt = 0; u.busyUntil = 0;
          if (u.anim && u.anim.play) safe(() => u.anim.play('idle'));
          ok = true;
        }
        if (ok) {
          revived.push(u);
          const at = present(u) ? posOf(u) : posOf(unit);
          fxCall(ctx, 'pillar', groundAt(at), { color: '#fff4c0', height: 10, radius: 0.9, life: 1 });
          fxCall(ctx, 'text', at.clone().setY((at.y || 0) + 2.4), 'Diriliş!', '#ffe680');
        }
      }
      if (revived.length) { emit('heroRevived', { by: (unit.heroDef && unit.heroDef.id) || unit.id, ids: revived.map((u) => (u.heroDef && u.heroDef.id) || u.id) }); if (ctx.hud && ctx.hud.toast) safe(() => ctx.hud.toast('Diriliş: ' + revived.map((u) => (u.def && u.def.name) || (u.heroDef && u.heroDef.name) || '').filter(Boolean).join(', '))); }
      // everyone alive on the team gets a share of the light
      const healFrac = revived.length ? frac * 0.3 : frac * 0.6;
      for (const u of allies(ctx, unit)) {
        heal(ctx, u, (u.maxHp || 1000) * healFrac);
        fxCall(ctx, 'burst', chest(u), { color: '#5dff8a', count: 12, speed: 2, size: 0.2, life: 0.7, gravity: -2, kind: 'star' });
      }
      // radiant burst
      for (const t of foesInRadius(ctx, unit, posOf(unit), 3.5 * S.vis)) hit(S, t, S.power * 0.5, { knock: 3 });
      shake(ctx, S.shakeAmt * 0.5);
    };
  },

  // moving spin attack (channelled, super armor)
  whirl(S) {
    const { ctx, unit, p, color } = S;
    const radius = num(p.radius, 2.5) * (S.ult ? 1.25 : 1), duration = Math.max(0.3, num(p.duration, 2.5));
    const mv = num(p.move, 4), speed = mv > 0 && mv <= 1.5 ? mv * (unit.spd || 6) : mv;
    const interval = 0.25, ticks = Math.max(1, Math.round(duration / interval)), per = S.power / ticks;
    S.extraBusy = S.dur * S.hitAt + duration + 0.1;
    S.onImpact = () => {
      const armor0 = unit.superArmor;
      unit.superArmor = true;
      const stopTrail = fxCall(ctx, 'trail', unit.rig && unit.rig.root, { color, life: 0.3 });
      playAnim(unit, 'skill_spin', 'skill_cast', { loop: true });
      let next = 0, n = 0, spin = facingOf(unit), dust = 0;
      const done = () => { unit.superArmor = armor0 || false; if (typeof stopTrail === 'function') safe(stopTrail); const t = pickTarget(ctx, unit, 12); if (t) faceToward(unit, posOf(t)); };
      addEffect(ctx, {
        caster: unit, life: duration, channel: true, interrupt: true,
        tick(dt, e) {
          unit.busyUntil = Math.max(unit.busyUntil || 0, now(ctx) + 0.15);
          const t = pickTarget(ctx, unit, 14);
          const q = posOf(unit);
          if (t && speed > 0) {
            const tp = posOf(t), dx = tp.x - q.x, dz = tp.z - q.z, d = Math.hypot(dx, dz), stop = rad(t) + rad(unit) * 0.5;
            if (d > stop) { const s = Math.min(d - stop, speed * dt); q.x += dx / d * s; q.z += dz / d * s; clampToArena(ctx, q, rad(unit)); }
          }
          spin += dt * 16; setFacing(unit, spin);
          dust -= dt;
          if (dust <= 0) { dust = 0.1; fxCall(ctx, 'burst', groundAt(q), { color, count: 3, speed: 2, size: 0.25, life: 0.3, kind: 'smoke' }); }
          while (e.t >= next && n < ticks) {
            next += interval; n++;
            fxCall(ctx, 'slash', chest(unit), spin, { color, radius: radius * S.vis, arc: 360 });
            if (n % 2) fxCall(ctx, 'ring', groundAt(q), { color, radius: radius * S.vis, life: 0.25, thickness: 0.2 });
            const last = n === ticks;
            for (const f of foesInRadius(ctx, unit, q, radius)) hit(S, f, per, { knock: last ? 4 : 0.5 });
            sfx(ctx, 'whoosh', { vol: 0.45, pitch: 1 + (n % 3) * 0.08 });
            if (last) punchCam(S, 0.8);
          }
        },
        finish: done, cancel: done,
      });
    };
  },

  // ground wave travelling forward (fan of 3 on ult)
  shockwave(S) {
    const { ctx, unit, p, color } = S;
    const length = num(p.length, 10) * (S.ult ? 1.2 : 1), width = num(p.width, 2) * S.vis, speed = Math.max(3, num(p.speed, 14));
    S.onImpact = () => {
      const o = posOf(unit).clone().setY(0), base = facingOf(unit);
      const dirs = (S.ult ? [-0.35, 0, 0.35] : [0]).map((d) => fwd(base + d));
      const hitSet = new Set();
      fxCall(ctx, 'ring', groundAt(o), { color, radius: 2.2 * S.vis, life: 0.35, thickness: 0.4 });
      fxCall(ctx, 'burst', groundAt(o), { color: '#8a7a66', count: 20, speed: 5, size: 0.3, life: 0.5, gravity: 8, kind: 'shard' });
      sfx(ctx, 'hit_heavy'); punchCam(S, 0.8);
      const life = length / speed;
      let prev = 0, mark = 0;
      addEffect(ctx, {
        caster: unit, life, keep: true,
        tick(dt, e) {
          const d = Math.min(length, speed * e.t);
          for (const dir of dirs) {
            for (const t of foes(ctx, unit)) {
              if (hitSet.has(t)) continue;
              const q = posOf(t), rx = q.x - o.x, rz = q.z - o.z;
              const along = rx * dir.x + rz * dir.z, lat = Math.abs(rx * dir.z - rz * dir.x);
              if (along < prev - rad(t) - 0.5 || along > d + rad(t) || lat > width / 2 + rad(t)) continue;
              hitSet.add(t);
              hit(S, t, S.power, { knock: 4, stun: 0.3 });
              launchS(S, t, 0.8);
              fxCall(ctx, 'byKey', S.fx, chest(t), { color, radius: 1, power: 0.6 });
            }
          }
          if (d - mark >= 0.9) {
            mark = d;
            for (const dir of dirs) {
              const at = o.clone().addScaledVector(dir, d);
              fxCall(ctx, 'burst', groundAt(at), { color, count: 6, speed: 3, size: 0.26, life: 0.35, gravity: 6, kind: 'shard', spread: 'up' });
              fxCall(ctx, 'slash', at.setY(0.5), Math.atan2(dir.x, dir.z), { color, radius: width * 0.6, arc: 120 });
            }
            shake(ctx, S.shakeAmt * 0.15);
          }
          prev = d;
        },
      });
    };
  },

  // portal pairs: caster jumps through and strikes; allies can travel; rifts hurt nearby foes
  portal(S) {
    const { ctx, unit, p, color } = S;
    const dist = num(p.dist, 8), count = clamp(Math.round(num(p.count, 1)), 1, 3), duration = num(p.duration, 6);
    const tickI = 0.5, ticks = Math.max(1, Math.round(duration / tickI)), riftPer = S.power * 0.5 / ticks;
    S.onImpact = () => {
      const from = posOf(unit).clone().setY(0);
      const dir = aimDir(S);
      let exit;
      if (S.target && present(S.target) && distXZ(posOf(S.target), from) <= dist + 4) {
        exit = posOf(S.target).clone().setY(0).addScaledVector(dir, rad(S.target) + rad(unit) + 0.8);
      } else exit = from.clone().addScaledVector(dir, dist);
      clampToArena(ctx, exit, 1);
      const pairs = [];
      for (let i = 0; i < count; i++) {
        const off = i === 0 ? 0 : (i % 2 ? 1 : -1) * 2.2 * Math.ceil(i / 2);
        const side = new THREE.Vector3(dir.z, 0, -dir.x);
        const A = (i === 0 ? from.clone().addScaledVector(dir, 0.9) : from.clone().addScaledVector(side, off)); clampToArena(ctx, A, 1);
        const B = (i === 0 ? exit.clone() : exit.clone().addScaledVector(side, off)); clampToArena(ctx, B, 1);
        const ma = addMesh(ctx, 'ring', color, { scale: 1.1 * S.vis, pos: A.clone().setY(1.2) });
        const mb = addMesh(ctx, 'ring', color, { scale: 1.1 * S.vis, pos: B.clone().setY(1.2) });
        const yaw = Math.atan2(dir.x, dir.z);
        if (ma) ma.rotation.y = yaw; if (mb) mb.rotation.y = yaw;
        fxCall(ctx, 'byKey', S.fx || 'void', A.clone().setY(1.2), { color, radius: 1.2, power: 0.6 });
        fxCall(ctx, 'byKey', S.fx || 'void', B.clone().setY(1.2), { color, radius: 1.2, power: 0.6 });
        pairs.push({ A, B, ma, mb });
      }
      sfx(ctx, 'void');
      // caster goes through the first pair and strikes at the exit
      after(ctx, unit, 0.12, () => {
        if (!alive(unit)) return;
        const pr = pairs[0];
        blinkTo(ctx, unit, pr.B.clone().addScaledVector(dir, 0.4), color);
        unit.invulnUntil = Math.max(unit.invulnUntil || 0, now(ctx) + 0.3);
        unit._portalCd = now(ctx) + 1.5;
        const t = pickTarget(ctx, unit, 8); if (t) faceToward(unit, posOf(t));
        fxCall(ctx, 'explosion', pr.B.clone().setY(0.8), { color, radius: 2.6 * S.vis });
        fxCall(ctx, 'slash', chest(unit), facingOf(unit), { color, radius: 2.6 * S.vis, arc: 240 });
        sfx(ctx, 'hit_heavy'); punchCam(S);
        for (const f of foesInRadius(ctx, unit, pr.B, 3 * S.vis)) hit(S, f, S.power * 0.5, { knock: 3, stun: 0.3 });
      });
      let next = tickI, n = 0;
      const close = () => { for (const pr of pairs) { removeMesh(pr.ma); removeMesh(pr.mb); fxCall(ctx, 'burst', pr.A.clone().setY(1.2), { color, count: 10, speed: -2, size: 0.2, life: 0.35, kind: 'star' }); fxCall(ctx, 'burst', pr.B.clone().setY(1.2), { color, count: 10, speed: -2, size: 0.2, life: 0.35, kind: 'star' }); } };
      let vis = 0;
      addEffect(ctx, {
        caster: unit, life: duration,
        tick(dt, e) {
          const grow = Math.min(1, e.t / 0.25) * (e.t > duration - 0.3 ? Math.max(0.05, (duration - e.t) / 0.3) : 1);
          vis -= dt; const show = vis <= 0; if (show) vis = 0.35;
          for (const pr of pairs) {
            if (pr.ma) { pr.ma.scale.setScalar(1.1 * S.vis * grow); pr.ma.rotation.z += dt * 3; }
            if (pr.mb) { pr.mb.scale.setScalar(1.1 * S.vis * grow); pr.mb.rotation.z -= dt * 3; }
            if (show && !pr.ma) { fxCall(ctx, 'ring', pr.A.clone().setY(1.2), { color, radius: 1, life: 0.35, thickness: 0.12 }); fxCall(ctx, 'ring', pr.B.clone().setY(1.2), { color, radius: 1, life: 0.35, thickness: 0.12 }); }
            // ally travel
            for (const a of allies(ctx, unit)) {
              if ((a._portalCd || 0) > now(ctx) || a.stationary || (a.def && a.def.stationary)) continue;
              const q = posOf(a);
              let to = null;
              if (distXZ(q, pr.A) < 0.9) to = pr.B; else if (distXZ(q, pr.B) < 0.9) to = pr.A;
              if (!to) continue;
              a._portalCd = now(ctx) + 1.5;
              const out = _v2.copy(to).sub(to === pr.B ? pr.A : pr.B).setY(0).normalize();
              blinkTo(ctx, a, to.clone().addScaledVector(out, 1.3), color);
              sfx(ctx, 'void', { vol: 0.4, pitch: 1.3 });
            }
          }
          while (e.t >= next && n < ticks) {
            next += tickI; n++;
            for (const pr of pairs) for (const c of [pr.A, pr.B]) for (const f of foesInRadius(ctx, unit, c, 1.8)) {
              hit(S, f, riftPer, { knock: 0.3 });
              fxCall(ctx, 'beam', c.clone().setY(1.2), chest(f), { color, width: 0.1, life: 0.2 });
            }
          }
        },
        finish: close, cancel: close,
      });
    };
  },

  // jump back to where you were `seconds` ago (pos + hp), with a time burst there
  time_rewind(S) {
    const { ctx, unit, p, color } = S;
    const seconds = clamp(num(p.seconds, 3), 0.5, HIST_SECONDS);
    S.onImpact = () => {
      const h = unit.rewindHistory;
      const past = sampleAt(unit, now(ctx) - seconds);
      const dest = past ? new THREE.Vector3(past.x, 0, past.z) : posOf(unit).clone().setY(0);
      clampToArena(ctx, dest, rad(unit));
      const pastHp = past ? past.hp : unit.hp;
      // ghost path
      if (h && h.count > 1) {
        let prev = null;
        const pts = pathPoints(unit, now(ctx) - seconds, 8);
        for (const q of pts) { const v = new THREE.Vector3(q.x, 1, q.z); if (prev) fxCall(ctx, 'beam', prev, v, { color, width: 0.08, life: 0.5 }); prev = v; }
      }
      fxCall(ctx, 'byKey', S.fx || 'time', chest(unit), { color, radius: 1.5, power: 0.7 });
      fxCall(ctx, 'ring', chest(unit), { color, radius: 1.6, life: 0.4, thickness: 0.2, reverse: true });
      sfx(ctx, 'magic', { pitch: 0.7 });
      unit.invulnUntil = Math.max(unit.invulnUntil || 0, now(ctx) + 0.5);
      const EL = elementsMod(S);
      moveOver(ctx, unit, dest, 0.32, {
        ease: easeIn,
        onEnd() {
          if (pastHp > unit.hp) {
            const gain = Math.min((unit.maxHp || pastHp) - unit.hp, pastHp - unit.hp);
            if (gain > 0) heal(ctx, unit, gain);
          }
          if (EL && typeof EL.clearStatuses === 'function') safe(() => EL.clearStatuses(unit));
          const at = posOf(unit).clone();
          fxCall(ctx, 'flash', color, 0.25);
          fxCall(ctx, 'explosion', at.clone().setY(1), { color, radius: 3 * S.vis });
          fxCall(ctx, 'ring', groundAt(at), { color, radius: 3.5 * S.vis, life: 0.5, thickness: 0.35 });
          sfx(ctx, 'explosion', { vol: 0.6, pitch: 1.3 }); punchCam(S, 0.8);
          for (const t of foesInRadius(ctx, unit, at, 3.5 * S.vis)) {
            hit(S, t, S.power, { knock: 3 });
            if (ctx.slow) safe(() => ctx.slow(t, 0.5, 2));
          }
        },
      });
    };
    S.extraBusy = S.dur + 0.35;
  },

  // rise high, dive onto the target area
  fly_dive(S) {
    const { ctx, unit, p, color } = S;
    const height = clamp(num(p.height, 6), 2, 14), radius = num(p.radius, 3.5) * (S.ult ? 1.2 : 1);
    const riseT = 0.45, hoverT = 0.25, diveT = 0.22;
    S.extraBusy = S.dur * 0.2 + riseT + hoverT + diveT + 0.35;
    S.onImpact = () => {
      unit.skillAir = true;
      unit.invulnUntil = Math.max(unit.invulnUntil || 0, now(ctx) + riseT + hoverT + diveT + 0.1);
      fxCall(ctx, 'burst', groundAt(posOf(unit)), { color, count: 18, speed: 5, size: 0.3, life: 0.45, kind: 'smoke' });
      sfx(ctx, 'jump'); sfx(ctx, 'whoosh', { vol: 0.6 });
      const stopTrail = fxCall(ctx, 'trail', unit.rig && unit.rig.root, { color, life: 0.4 });
      const endTrail = () => { if (typeof stopTrail === 'function') safe(stopTrail); unit.skillAir = false; };
      const up = posOf(unit).clone(); up.y = height;
      moveOver(ctx, unit, posOf(unit).clone().addScaledVector(fwd(facingOf(unit)), -0.8), riseT, {
        toY: height, ease: easeOut,
        onEnd() {
          playAnim(unit, 'fly_idle', 'skill_cast', { loop: true });
          addEffect(ctx, {
            caster: unit, life: hoverT, channel: true,
            tick(dt) { const t = pickTarget(ctx, unit, 18); if (t) turnToward(unit, posOf(t), 8 * dt); posOf(unit).y = height; },
            finish() {
              const dest = aimPoint(S, 14, 6);
              if (S.target && present(S.target)) { const t = posOf(S.target); dest.set(t.x, 0, t.z); const back = _v2.copy(dest).sub(posOf(unit)).setY(0); if (back.lengthSq() > 1) dest.addScaledVector(back.normalize(), -0.6); }
              const tg = fxCall(ctx, 'telegraph', { shape: 'circle', pos: groundAt(dest), radius, time: diveT, color });
              const untg = () => { if (tg && typeof tg.remove === 'function') safe(() => tg.remove()); };
              playAnim(unit, 'skill_leap', 'skill_cast', {});
              moveOver(ctx, unit, dest, diveT, {
                toY: 0, ease: easeIn,
                onEnd() {
                  endTrail(); untg();
                  const at = posOf(unit).clone().setY(0);
                  fxCall(ctx, 'explosion', at.clone().setY(0.3), { color, radius: radius * 0.9 * S.vis });
                  fxCall(ctx, 'ring', groundAt(at), { color, radius: radius * S.vis, life: 0.5, thickness: 0.5 });
                  fxCall(ctx, 'byKey', S.fx, groundAt(at), { color, radius, power: 1 });
                  fxCall(ctx, 'burst', groundAt(at), { color: '#8a7a66', count: 26, speed: 7, size: 0.3, life: 0.6, gravity: 9, kind: 'shard' });
                  sfx(ctx, 'land'); sfx(ctx, 'explosion');
                  punchCam(S, 1.3);
                  const ticks = S.ult ? 3 : 1;
                  for (let i = 0; i < ticks; i++) {
                    const run = () => { for (const t of foesInRadius(ctx, unit, at, radius)) hit(S, t, S.power / ticks, { knock: i === ticks - 1 ? 5 : 1, stun: i === ticks - 1 ? 0.5 : 0 }); if (i) fxCall(ctx, 'ring', groundAt(at), { color, radius: radius * (1 + 0.3 * i), life: 0.4, thickness: 0.3 }); };
                    if (i === 0) run(); else after(ctx, unit, i * 0.2, run);
                  }
                },
              }).cancel = () => { posOf(unit).y = 0; endTrail(); untg(); };
            },
            cancel() { posOf(unit).y = 0; endTrail(); },
          });
        },
      }).cancel = () => { posOf(unit).y = 0; endTrail(); };
    };
  },

  // beam that sweeps across an arc (back and forth on ult)
  beam_sweep(S) {
    const { ctx, unit, p, color } = S;
    const length = num(p.length, 12) * (S.ult ? 1.15 : 1), width = num(p.width, 1.2) * S.vis;
    const arc = clamp(num(p.arc, 90), 10, 360) * Math.PI / 180, duration = Math.max(0.3, num(p.duration, 1.5));
    const passes = S.ult ? 2 : 1;
    S.extraBusy = S.dur * S.hitAt + duration + 0.15;
    S.onImpact = () => {
      const center = facingOf(unit), dirSign = Math.random() < 0.5 ? 1 : -1;
      const sets = []; for (let i = 0; i < passes; i++) sets.push(new Set());
      playAnim(unit, 'beam_hold', 'skill_beam', { loop: true });
      sfx(ctx, 'laser');
      let vis = 0, scorch = 0;
      const a = new THREE.Vector3(), b = new THREE.Vector3(), d = new THREE.Vector3();
      addEffect(ctx, {
        caster: unit, life: duration, channel: true, interrupt: true,
        tick(dt, e) {
          unit.busyUntil = Math.max(unit.busyUntil || 0, now(ctx) + 0.12);
          const k = clamp(e.t / duration, 0, 1) * passes, pass = Math.min(passes - 1, Math.floor(k)), f = k - pass;
          const s = pass % 2 === 0 ? smooth(f) : 1 - smooth(f);
          const ang = center + dirSign * (s - 0.5) * arc;
          setFacing(unit, ang);
          chest(unit, a); fwd(ang, d); a.addScaledVector(d, 0.5); b.copy(a).addScaledVector(d, length);
          vis -= dt;
          if (vis <= 0) {
            vis = 0.05;
            fxCall(ctx, 'beam', a.clone(), b.clone(), { color, width, life: 0.08 });
            fxCall(ctx, 'burst', groundAt(b), { color, count: 3, speed: 2, size: 0.2, life: 0.25, kind: 'ember' });
          }
          scorch -= dt;
          if (scorch <= 0) { scorch = 0.25; fxCall(ctx, 'byKey', S.fx, groundAt(b), { color, radius: 0.8, power: 0.3 }); shake(ctx, S.shakeAmt * 0.15); }
          for (const t of foesOnSegment(ctx, unit, a, b, width)) {
            const set = sets[pass]; if (set.has(t)) continue; set.add(t);
            hit(S, t, S.power / passes, { knock: 1.5 });
            fxCall(ctx, 'burst', chest(t), { color, count: 8, speed: 4, size: 0.14, life: 0.25, kind: 'spark' });
            sfx(ctx, 'hit', { vol: 0.5 });
          }
        },
        finish() { if (S.ult) { fxCall(ctx, 'explosion', chest(unit).addScaledVector(fwd(facingOf(unit)), length * 0.6), { color, radius: 3 }); punchCam(S); } },
      });
    };
  },
};

// ---------------------------------------------------------------- clone helpers
function ghostify(rig, color) {
  const mats = [];
  if (!rig || !rig.root || typeof rig.root.traverse !== 'function') return mats;
  const c = new THREE.Color(color);
  safe(() => rig.root.traverse((o) => {
    if (!o.isMesh || !o.material) return;
    const conv = (m) => {
      if (!m || !m.clone) return m;
      const n = m.clone();
      n.transparent = true; n.opacity = Math.min(n.opacity ?? 1, 0.72);
      if (n.emissive) { n.emissive.copy(c); n.emissiveIntensity = Math.max(0.35, n.emissiveIntensity || 0); }
      else if (n.color) n.color.lerp(c, 0.45);
      mats.push(n);
      return n;
    };
    o.material = Array.isArray(o.material) ? o.material.map(conv) : conv(o.material);
  }));
  return mats;
}
function despawnClone(ctx, u, color) {
  if (!u) return;
  if (u.fallback) { u.alive = false; return; }
  const mats = u._ghostMats; u._ghostMats = null;
  if (alive(u)) {
    fxCall(ctx, 'burst', chest(u), { color, count: 16, speed: 3, size: 0.22, life: 0.45, kind: 'smoke' });
    if (ctx.removeUnit) safe(() => ctx.removeUnit(u));
    else if (ctx.despawn) safe(() => ctx.despawn(u));
    else { u.hp = 0; u.alive = false; u.state = 'dead'; }
  }
  // the rig leaves the scene with the unit; free the cloned materials a moment later
  if (mats && mats.length) after(ctx, null, 1.5, () => { for (const m of mats) safe(() => m.dispose()); }, true);
}
/** no spawnUnit: an invisible ally spirit that strikes nearby foes once a second */
function spiritFallback(S, pos, duration) {
  const { ctx, unit, color } = S;
  const sp = { fallback: true, alive: true, pos: pos.clone() };
  let cd = 0.5;
  addEffect(ctx, {
    caster: unit, life: duration,
    tick(dt) {
      if (!sp.alive) return;
      cd -= dt; if (cd > 0) return; cd = 1;
      const t = nearestFoe(ctx, unit, sp.pos, 10);
      if (!t) return;
      fxCall(ctx, 'beam', sp.pos.clone().setY(1), chest(t), { color, width: 0.2, life: 0.15 });
      dmgRaw(ctx, unit, t, 0.35 * 0.8, { kind: 'skill', fx: S.fx, knock: 0.5, noHitstop: true });
    },
  });
  return sp;
}

// ---------------------------------------------------------------- time_rewind history (ring buffer on the unit)
const HIST_SECONDS = 6, HIST_STEP = 0.1, HIST_N = Math.ceil(HIST_SECONDS / HIST_STEP) + 2;
function ensureHistory(u) {
  if (!u.rewindHistory) u.rewindHistory = { buf: new Float32Array(HIST_N * 4), head: 0, count: 0, acc: HIST_STEP };
  return u.rewindHistory;
}
function wantsHistory(u) {
  if (u._rwChecked) return !!u.rewindHistory;
  u._rwChecked = true;
  const defs = u.skillDefs || (u.heroDef && u.heroDef.skills) || (u.def && typeof u.def === 'object' && u.def.skills);
  if (Array.isArray(defs) && defs.some((s) => s && s.type === 'time_rewind')) ensureHistory(u);
  return !!u.rewindHistory;
}
function recordHistory(ctx, u, dt) {
  const h = u.rewindHistory;
  h.acc += dt;
  if (h.acc < HIST_STEP) return;
  h.acc = 0;
  const p = posOf(u), i = h.head * 4;
  h.buf[i] = now(ctx); h.buf[i + 1] = u.hp; h.buf[i + 2] = p.x; h.buf[i + 3] = p.z;
  h.head = (h.head + 1) % HIST_N; if (h.count < HIST_N) h.count++;
}
const _sample = { t: 0, hp: 0, x: 0, z: 0 };
/** oldest sample with time ≥ t (i.e. the state ~t seconds ago); null if no history */
function sampleAt(u, t) {
  const h = u.rewindHistory;
  if (!h || !h.count) return null;
  let best = -1;
  for (let k = 0; k < h.count; k++) {
    const i = ((h.head - h.count + k + HIST_N) % HIST_N) * 4;
    if (h.buf[i] >= t - 1e-4) { best = i; break; }
    best = i;
  }
  _sample.t = h.buf[best]; _sample.hp = h.buf[best + 1]; _sample.x = h.buf[best + 2]; _sample.z = h.buf[best + 3];
  return _sample;
}
function pathPoints(u, t, n) {
  const h = u.rewindHistory, out = [];
  if (!h) return out;
  const pts = [];
  for (let k = 0; k < h.count; k++) { const i = ((h.head - h.count + k + HIST_N) % HIST_N) * 4; if (h.buf[i] >= t) pts.push({ x: h.buf[i + 2], z: h.buf[i + 3] }); }
  const step = Math.max(1, Math.floor(pts.length / n));
  for (let k = 0; k < pts.length; k += step) out.push(pts[k]);
  if (pts.length) out.push(pts[pts.length - 1]);
  return out;
}

// ---------------------------------------------------------------- update / clear
export function updateSkills2(ctx, dt) {
  if (!ctx) return;
  if (ctx.ended || ctx.over || ctx.done) { clearSkills2(ctx); return; }
  if (!(dt > 0)) dt = 0;
  dt = Math.min(dt, 0.1);
  // history for time_rewind casters (cheap: ≤ ~25 units, one write per 0.1 s)
  const us = ctx.units;
  if (Array.isArray(us)) for (let i = 0; i < us.length; i++) { const u = us[i]; if (u && alive(u) && wantsHistory(u)) recordHistory(ctx, u, dt); }
  const st = STATES.get(ctx);
  if (!st) return;
  const list = st.effects, n = list.length, keep = [];
  const t = now(ctx);
  for (let i = 0; i < n; i++) {
    const e = list[i];
    if (e.dead) continue;
    const c = e.caster;
    const gone = c && (!alive(c) || (e.channel && !present(c)) || (e.interrupt && (c.state === 'stun' || (c.stunUntil || 0) > t)));
    if (gone && !e.keep) { e.dead = true; e.cancel && safe(() => e.cancel(e, 'caster')); continue; }
    e.t += dt;
    if (e.tick) safe(() => e.tick(dt, e));
    if (e.dead) continue;
    if (e.t >= e.life) { e.dead = true; e.finish && safe(() => e.finish(e)); continue; }
    keep.push(e);
  }
  for (let i = n; i < list.length; i++) if (!list[i].dead) keep.push(list[i]);
  st.effects = keep;
}

export function clearSkills2(ctx) {
  const st = ctx && STATES.get(ctx);
  if (!st) return;
  const list = st.effects;
  st.effects = [];
  for (const e of list) { if (e.dead) continue; e.dead = true; e.cancel && safe(() => e.cancel(e, 'clear')); }
  STATES.delete(ctx);
}

/** debug/test: number of live v2 effects for ctx */
export function activeSkills2(ctx) { const st = ctx && STATES.get(ctx); return st ? st.effects.length : 0; }
export const SKILL_TYPES2 = Object.keys(TYPES);
