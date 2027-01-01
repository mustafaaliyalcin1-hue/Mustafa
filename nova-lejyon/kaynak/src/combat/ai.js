// NOVA LEJYON — combat AI (v2).
// createAI(unit, ctx, deps?) → { update(dt), onHit(src, info), breakGuard(), hasToken, phase, mode, brain, target, slot, ... }
//
// v1 behaviours (kept):
//   melee   : approach, spread on a ring around the target (surround slots), wind-up telegraph pose then hit.
//   ranged  : keep 7-11 m from the target, strafe, aim & shoot.
//   charger : (drones) wind up, dash at the target, explode (castSkill of an aoe) and self-destruct.
//   boss    : phase machine (1 → 2 at 60 % hp → 3 at 30 % hp), telegraphs every skill via ctx.telegraph and waits
//             for it, faster each phase, unlocks skills by phase, mixes in basic attacks.
//   hero    : enemy heroes in arena fight like a player (combo, skills 0-2, ult, dodge).
//   summon  : wolves/clones melee, turrets stationary ranged, drones hovering ranged, crystals stationary taunt.
//   Attack-token system: at most N minions/elites engage one target at a time, the rest circle and wait.
//
// v2 additions:
//   * Flyers (def.fly / def.flying): hover at 2-4 m (def.flyHeight), swoop attacks (ground telegraph line → dive → hit →
//     climb), kamikaze drones dive while dashing, flying melee bosses descend for basic attacks. With a mover
//     (unit.mover / ctx.mover(unit), battle.js v2: the mover owns Y) the hover is the mover's fly state and a dive is
//     setFly(false) (gravity) → setFly(true, true) to climb back; without one the AI drives unit.vel.y (hover 2.2-3.6 m).
//   * Blockers (elites with melee AI, or def.block/def.guard): raise a guard when their target attacks them frontally
//     → unit.blocking = true (battle applies the damage reduction). Guard breaks on a heavy hit → 1 s stagger:
//     unit.ai.onHit(src, {heavy:true}), unit.guardBroken = true, or (polled) hp lost right after the attacker's heavy
//     impact (attacker._heavyAreaAt / attackKind 'heavy'). Not when standing in a hostile telegraph. Then a quick riposte.
//     Enemy heroes guard sometimes too, and use their `heavy` Hit (flag heavy:true) to break a blocking target.
//   * Squad tactics: token holders take flanking slots relative to the target's facing (1 front, 2 flanks, 3+ around),
//     ranged units keep line of sight (walls in ctx.obstacles and allies in the line of fire), def.role 'healer'|'buffer'
//     units stay behind their allies and heal / buff them (their own heal/buff skill via castSkill if it is a team
//     skill, else a targeted ctx.heal / ctx.addBuff with fx).
//   * Enemy hero teams: assists through ctx.team?.enemyAssist?.(slot, unit, target) (shared per-side cooldown), heroes
//     (both sides, i.e. also ally NPC heroes) dodge out of hostile telegraphs created by AI units.
//   * Bosses: v2 skill types (skills2.js via castSkill) with sensible reach/targeting, conditional use (reflect when
//     attacked, time_rewind after heavy losses, revive after an ally died, clone/summon when alone), auto-telegraph for
//     damaging boss skills that have none. Phase scripts from def.phases (v1 {at, phase, text} and v2
//     {at, add:[skillIdx], speed, summon:{id,count}, text}). ctx.onBossPhase?.(unit, phase, phaseDef) → true suppresses
//     the built-in banner (so bosscine can own it). unit.phase mirrors the phase.
//   * Statuses: elements.statusMods(u) (via ctx.statusMods, ctx.elements, or lazily imported ./elements.js):
//     stunned/frozen → no action, silenced → no skills/support casts, spd → movement (when battle doesn't give effSpd).
//   * Obstacles: ctx.obstacles (or ctx.arena.obstacles) = [{min:{x,z},max:{x,z}} | {x,z,w,d} | {x,z,r} | {pos,radius}]
//     — all steering goes around them (look-ahead tangent steering + push-out).
//   * Threat: taunting units win (unit.taunt === true or a time; unit.tauntRadius), and taunt victims
//     (unit.tauntedBy, unit.tauntedUntil) are forced onto the taunter.
//   * Difficulty: ctx.config.difficulty 1..5 (3 = normal = v1 numbers): reaction time, aggression, token count 3→5,
//     boss telegraph length, dodge/guard chance.
// Units only steer through unit.vel (battle.js integrates position/separation) and unit.facing.
import * as SK from './skills.js';

// Optional peer (elements.js is written in parallel and absent from the Node test copy): dynamic import inside try,
// so a missing module never breaks import; esbuild bundles it when it exists.
let EL = null;
(async () => { try { EL = await import('./elements.js'); } catch (e) { EL = null; } })();

const MAX_TOKENS = 3; // normal difficulty
const TAU = Math.PI * 2;
const TARGET_TYPES = new Set(['leap', 'storm', 'zone', 'barrage', 'vortex', 'teleport',
  'rain', 'mark', 'fly_dive', 'mine', 'blink_strike', 'portal']);
const SUPPORT_TYPES = new Set(['buff', 'heal', 'shield', 'summon', 'transform', 'clone', 'revive', 'time_rewind', 'reflect']);

// difficulty tables, index = difficulty-1 (index 2 = normal = v1 behaviour)
const DIFF = {
  react: [1.4, 1.18, 1, 0.85, 0.72],   // wind-ups, think & reaction delays
  aggr: [0.7, 0.85, 1, 1.18, 1.35],    // attack frequency (cooldowns ÷ aggr)
  tokens: [MAX_TOKENS, MAX_TOKENS, MAX_TOKENS, 4, 5],
  tele: [1.25, 1.1, 1, 0.92, 0.85],    // boss telegraph duration
  dodge: [0.45, 0.7, 1, 1.25, 1.5],    // dodge / guard chance
};
function diffIdx(ctx) {
  const d = Number(ctx?.config?.difficulty);
  return Number.isFinite(d) ? Math.max(0, Math.min(4, Math.round(d) - 1)) : 2;
}
// boss phase scaling (phase 1..5)
const PHV = { spd: [1, 1.15, 1.3, 1.42, 1.52], cd: [1, 0.8, 0.65, 0.56, 0.5], wind: [1, 0.85, 0.7, 0.62, 0.56], think: [1, 0.75, 0.55, 0.48, 0.42] };

// ---------- shared per-battle state (tokens, surround slots, danger zones, team cooldowns) ----------
const SHARED = new WeakMap();
function shared(ctx) {
  let s = SHARED.get(ctx);
  if (!s) {
    s = { frame: undefined, groups: new Map(), tokens: new Map(), slots: new Map(), dangers: [], deaths: {}, assistAt: {}, assistSlot: {} };
    SHARED.set(ctx, s);
  }
  return s;
}

// ---------- small helpers ----------
const rnd = (a = 0, b = 1) => a + Math.random() * (b - a);
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const fin = (v, d = 0) => (Number.isFinite(v) ? v : d);
const keyOf = (u) => u.uid ?? u.id;
const isAlive = (u) => !!u && u.alive !== false && u.state !== 'dead' && (u.hp == null || u.hp > 0);
const isVisible = (u) => !u.hidden && u.benched !== true && u.rig?.root?.visible !== false;
function wrapAng(a) { a = (a + Math.PI) % TAU; if (a < 0) a += TAU; return a - Math.PI; }
function dxz(a, b) { return [b.pos.x - a.pos.x, b.pos.z - a.pos.z]; }
function dist(a, b) { const [x, z] = dxz(a, b); return Math.hypot(x, z); }

function vec(ctx, x = 0, y = 0, z = 0) {
  const V = ctx.THREE?.Vector3;
  return V ? new V(x, y, z) : { x, y, z };
}

/** Effective run speed incl. slow / speed buffs (unless battle already exposes one). */
function effSpd(ctx, u, now) {
  if (typeof ctx.effSpd === 'function') { const v = ctx.effSpd(u); if (Number.isFinite(v)) return v; }
  if (Number.isFinite(u.effSpd)) return u.effSpd;
  let s = fin(u.spd, 4), m = 1;
  for (const b of u.buffs || []) {
    if (b.time != null && b.time <= 0) continue;
    if (b.stat === 'spd') m *= Math.max(0.1, 1 + fin(b.value));
    else if (b.id === 'slow' && Number.isFinite(b.factor)) m *= b.factor;
  }
  if (Number.isFinite(u.slowFactor) && (u.slowUntil == null || u.slowUntil > now)) m *= u.slowFactor;
  if (!(u.slowUntil > now)) m *= clamp(fin(u.__stSpd, 1), 0.05, 3); // element status speed (statusMods), unless already routed as a slow
  return Math.max(0, s * m);
}

/** Smoothly steer velocity toward (vx, vz). */
function steerRaw(u, vx, vz, dt, sharp = 10) {
  const k = 1 - Math.exp(-sharp * dt);
  u.vel.x = fin(u.vel.x + (vx - u.vel.x) * k);
  u.vel.z = fin(u.vel.z + (vz - u.vel.z) * k);
  if (u.vel.y != null && !Number.isFinite(u.vel.y)) u.vel.y = 0;
}
function faceTo(u, x, z, dt, rate = 12) {
  const fx = x - u.pos.x, fz = z - u.pos.z;
  if (fx * fx + fz * fz < 1e-6) return;
  const want = Math.atan2(fx, fz);
  const cur = fin(u.facing, 0);
  const d = wrapAng(want - cur);
  const step = dt <= 0 ? d : clamp(d, -rate * dt, rate * dt);
  u.facing = wrapAng(cur + step);
  if (u.rig?.root?.rotation) u.rig.root.rotation.y = u.facing;
}
function faceNow(u, x, z) { faceTo(u, x, z, 0); }

function play(u, name, opts) { try { u.anim?.play?.(name, opts); } catch (e) { /* animator missing a clip */ } }
function setMove(u, spd) { const v = Math.hypot(u.vel.x, u.vel.z); u.anim?.setMove?.(clamp(spd > 0 ? v / spd : 0, 0, 1)); }
function tint(u, c) { try { u.rig?.setTint?.(c); } catch (e) { /* ignore */ } }

// ---------- statuses (elements.js) ----------
const _mods = { stunned: false, silenced: false, spd: 1 };
function hasSt(u, id) {
  if (typeof EL?.hasStatus === 'function') { try { return !!EL.hasStatus(u, id); } catch (e) { return false; } }
  const s = u.statuses;
  if (!s) return false;
  if (Array.isArray(s)) { for (const x of s) if (x && x.id === id && !(x.time <= 0)) return true; return false; }
  if (s instanceof Map) return s.has(id);
  const v = s[id]; return !!v && !(v.time <= 0);
}
/** → shared scratch {stunned, silenced, spd}; never throws. */
function readStatus(ctx, u) {
  const st = u._st;
  if (st && typeof st === 'object' && 'stunned' in st) {
    // battle.js v2 already folds statusMods into the unit (_st) and its effSpd: only read the flags
    _mods.stunned = !!st.stunned; _mods.silenced = !!st.silenced; _mods.spd = 1;
    return _mods;
  }
  const f = typeof ctx.statusMods === 'function' ? ctx.statusMods : (ctx.elements?.statusMods || EL?.statusMods);
  let m = null;
  if (typeof f === 'function') { try { m = f(u); } catch (e) { m = null; } }
  if (m) {
    _mods.stunned = !!(m.stunned || m.frozen);
    _mods.silenced = !!m.silenced;
    _mods.spd = fin(m.spd, 1);
  } else {
    _mods.stunned = !!(u.statuses && (hasSt(u, 'stun') || hasSt(u, 'freeze') || hasSt(u, 'frozen') || hasSt(u, 'knockup')));
    _mods.silenced = !!(u.statuses && hasSt(u, 'silence'));
    _mods.spd = 1;
  }
  return _mods;
}

// ---------- obstacles ----------
// Same shapes as battle.js v2 ctx.obstacles: {min:{x,z},max:{x,z}} AABB | {a:{x,z},b:{x,z},width} wall segment |
// {pos|x,z, length, width, angle} oriented box | {pos|x,z, radius|r} circle | {x,z,w,d} box. Optional: side (blocks only
// the other side), blocksAll, until (ctx.time expiry), dead / alive:false / active:false, height (flyers above pass).
function obstaclesOf(ctx) {
  const o = ctx.obstacles || ctx.arena?.obstacles;
  return Array.isArray(o) && o.length ? o : null;
}
function obUsable(o, ctx, u) {
  if (!o || o.dead || o.alive === false || o.active === false) return false;
  if (o.until > 0 && fin(ctx.time, 0) > o.until) return false;
  if (u) {
    if (o.side && !o.blocksAll && o.side === u.side) return false;
    if (o.height > 0 && fin(u.pos.y, 0) > o.height) return false;
  }
  return true;
}
/** Center segment (ax,az)-(bx,bz) + half width of a wall-like obstacle → _seg; false if not wall-like. */
const _seg = { ax: 0, az: 0, bx: 0, bz: 0, hw: 0 };
function obSeg(o) {
  if (o.a && o.b) {
    _seg.ax = fin(o.a.x); _seg.az = fin(o.a.z); _seg.bx = fin(o.b.x); _seg.bz = fin(o.b.z);
    _seg.hw = fin(o.width ?? o.thickness, 0.8) * 0.5; return true;
  }
  if (o.length > 0 && !(o.min && o.max)) {
    const c = o.pos || o.center || o;
    if (!Number.isFinite(c.x) || !Number.isFinite(c.z)) return false;
    const ang = fin(o.angle ?? o.rot ?? o.facing, 0), hl = o.length * 0.5, sx = Math.sin(ang) * hl, sz = Math.cos(ang) * hl;
    _seg.ax = c.x - sx; _seg.az = c.z - sz; _seg.bx = c.x + sx; _seg.bz = c.z + sz; _seg.hw = fin(o.width, 0.8) * 0.5; return true;
  }
  return false;
}
/** Axis-aligned box of an obstacle → _box; false if not a box. */
const _box = { x0: 0, x1: 0, z0: 0, z1: 0 };
function obBox(o) {
  if (o.min && o.max) { _box.x0 = fin(o.min.x); _box.x1 = fin(o.max.x); _box.z0 = fin(o.min.z); _box.z1 = fin(o.max.z); return true; }
  if (Number.isFinite(o.w) || Number.isFinite(o.d) || Number.isFinite(o.hw)) {
    const cx = fin(o.x ?? o.pos?.x), cz = fin(o.z ?? o.pos?.z);
    const hw = fin(o.hw, fin(o.w, 1) / 2), hd = fin(o.hd, fin(o.d ?? o.depth, 1) / 2);
    _box.x0 = cx - hw; _box.x1 = cx + hw; _box.z0 = cz - hd; _box.z1 = cz + hd; return true;
  }
  return false;
}
const _n = { x: 0, z: 0 };
/** Signed distance from (x,z) to obstacle surface (negative inside); writes the outward normal into _n. */
function obsDist(o, x, z) {
  if (obSeg(o)) {
    const ex = _seg.bx - _seg.ax, ez = _seg.bz - _seg.az, l2 = ex * ex + ez * ez;
    const k = l2 > 1e-9 ? clamp(((x - _seg.ax) * ex + (z - _seg.az) * ez) / l2, 0, 1) : 0;
    const dx = x - (_seg.ax + ex * k), dz = z - (_seg.az + ez * k), l = Math.hypot(dx, dz);
    if (l < 1e-6) { const el = Math.sqrt(l2) || 1; _n.x = -ez / el; _n.z = ex / el; return -_seg.hw; }
    _n.x = dx / l; _n.z = dz / l; return l - _seg.hw;
  }
  if (obBox(o)) {
    const { x0, x1, z0, z1 } = _box;
    if (!Number.isFinite(x0 + x1 + z0 + z1)) { _n.x = 1; _n.z = 0; return Infinity; }
    const cx = clamp(x, x0, x1), cz = clamp(z, z0, z1);
    const dx = x - cx, dz = z - cz, l = Math.hypot(dx, dz);
    if (l > 1e-6) { _n.x = dx / l; _n.z = dz / l; return l; }
    const pl = x - x0, pr = x1 - x, pb = z - z0, pf = z1 - z, m = Math.min(pl, pr, pb, pf);
    if (m === pl) { _n.x = -1; _n.z = 0; } else if (m === pr) { _n.x = 1; _n.z = 0; } else if (m === pb) { _n.x = 0; _n.z = -1; } else { _n.x = 0; _n.z = 1; }
    return -m;
  }
  const c = o.pos || o.center || o;
  const cx = c.x, cz = c.z, r = fin(o.radius ?? o.r, 0);
  if (!Number.isFinite(cx) || !Number.isFinite(cz) || !(r > 0)) { _n.x = 1; _n.z = 0; return Infinity; }
  const dx = x - cx, dz = z - cz, l = Math.hypot(dx, dz);
  if (l < 1e-6) { _n.x = 1; _n.z = 0; return -r; }
  _n.x = dx / l; _n.z = dz / l; return l - r;
}
/** squared distance between segments p1-q1 and p2-q2 (XZ) */
function segSegDist2(ax, az, bx, bz, cx, cz, dx, dz) {
  const ux = bx - ax, uz = bz - az, vx = dx - cx, vz = dz - cz, wx = ax - cx, wz = az - cz;
  const den = ux * vz - uz * vx;
  if (Math.abs(den) > 1e-9) {
    const s = (vx * wz - vz * wx) / den, t = (ux * wz - uz * wx) / den;
    if (s >= 0 && s <= 1 && t >= 0 && t <= 1) return 0; // they cross
  }
  const pt = (px, pz, sx, sz, ex, ez) => { const lx = ex - sx, lz = ez - sz, l2 = lx * lx + lz * lz; const k = l2 > 1e-9 ? clamp(((px - sx) * lx + (pz - sz) * lz) / l2, 0, 1) : 0; const qx = px - sx - lx * k, qz = pz - sz - lz * k; return qx * qx + qz * qz; };
  return Math.min(pt(ax, az, cx, cz, dx, dz), pt(bx, bz, cx, cz, dx, dz), pt(cx, cz, ax, az, bx, bz), pt(dx, dz, ax, az, bx, bz));
}
/** Does segment a→b (XZ) cross an obstacle (shrunk by `pad`, so grazing a corner doesn't count)? */
function segBlocked(obs, ax, az, bx, bz, pad = 0.15, ctx = null, u = null) {
  if (!obs) return false;
  const dx = bx - ax, dz = bz - az, len2 = dx * dx + dz * dz;
  for (const o of obs) {
    if (!o || (ctx && !obUsable(o, ctx, u)) || o.projectiles === false) continue;
    if (obSeg(o)) {
      const hw = _seg.hw - pad;
      if (hw > 0 && segSegDist2(ax, az, bx, bz, _seg.ax, _seg.az, _seg.bx, _seg.bz) < hw * hw) return true;
      continue;
    }
    if (obBox(o)) {
      let { x0, x1, z0, z1 } = _box;
      x0 += pad; x1 -= pad; z0 += pad; z1 -= pad;
      if (!(x1 > x0 && z1 > z0)) continue;
      // slab test
      let t0 = 0, t1 = 1;
      if (Math.abs(dx) < 1e-9) { if (ax < x0 || ax > x1) continue; }
      else { let a = (x0 - ax) / dx, b = (x1 - ax) / dx; if (a > b) { const s = a; a = b; b = s; } t0 = Math.max(t0, a); t1 = Math.min(t1, b); if (t0 > t1) continue; }
      if (Math.abs(dz) < 1e-9) { if (az < z0 || az > z1) continue; }
      else { let a = (z0 - az) / dz, b = (z1 - az) / dz; if (a > b) { const s = a; a = b; b = s; } t0 = Math.max(t0, a); t1 = Math.min(t1, b); if (t0 > t1) continue; }
      return true;
    }
    const c = o.pos || o.center || o;
    const cx = c.x, cz = c.z, r = fin(o.radius ?? o.r, 0) - pad;
    if (!Number.isFinite(cx) || !Number.isFinite(cz) || r <= 0) continue;
    const tt = len2 > 0 ? clamp(((cx - ax) * dx + (cz - az) * dz) / len2, 0, 1) : 0;
    const px = ax + dx * tt - cx, pz = az + dz * tt - cz;
    if (px * px + pz * pz < r * r) return true;
  }
  return false;
}

/** Rough max distance at which a skill is useful. */
function skillReach(sk) {
  const p = sk.params || {}, tg = sk.telegraph || {};
  switch (sk.type) {
    case 'aoe': return fin(p.radius ?? tg.radius, 4) * 0.9;
    case 'timestop': return fin(p.radius ?? tg.radius, 6) * 0.9;
    case 'cone': return fin(p.range ?? tg.length ?? tg.radius, 6) * 0.95;
    case 'beam': return fin(p.length ?? tg.length, 12) * 0.95;
    case 'dash': return fin(p.dist ?? tg.length, 8) + 1;
    case 'pull': return fin(p.range ?? tg.length, 8);
    case 'projectile': return fin(tg.length, 14);
    case 'leap': return fin(p.dist, 9) + fin(p.radius, 3);
    case 'teleport': return fin(p.dist, 8) + 2;
    case 'storm': case 'barrage': case 'zone': case 'vortex': return 15;
    // v2 skill types (skills2.js)
    case 'chain': return fin(p.range, 8);
    case 'ricochet': return 12;
    case 'blink_strike': return fin(p.range, 8);
    case 'wall': return fin(p.length, 8);
    case 'mine': return 10;
    case 'rain': case 'mark': return 14;
    case 'orbit': return fin(p.radius, 2.5) + 1.5;
    case 'charge_shot': return fin(p.length ?? tg.length, 16) * 0.95;
    case 'air_launch': return fin(p.radius ?? tg.radius, 4) * 0.9;
    case 'ground_spike': return fin(p.length ?? tg.length, 10) * 0.95;
    case 'drain': return fin(p.radius ?? tg.radius, 5) * 0.9;
    case 'taunt': return fin(p.radius, 7);
    case 'whirl': return fin(p.radius, 3.5) + (p.move ? 2 : 0);
    case 'shockwave': return fin(p.length ?? tg.length, 12) * 0.95;
    case 'portal': return fin(p.dist, 10) + 2;
    case 'fly_dive': return 14;
    case 'beam_sweep': return fin(p.length ?? tg.length ?? tg.radius, 12) * 0.95;
    case 'reflect': return 5;
    default: return SUPPORT_TYPES.has(sk.type) ? 18 : fin(tg.length ?? tg.radius ?? p.range ?? p.radius, 6);
  }
}
function hitReach(hit) { return fin(hit?.range, 1.8); }

/** Telegraph for damaging boss skills that have none (cached per skill object). */
const AUTO_TELE = new WeakMap();
function autoTele(sk) {
  if (sk.telegraph) return sk.telegraph;
  if (AUTO_TELE.has(sk)) return AUTO_TELE.get(sk);
  const p = sk.params || {};
  let t = null;
  switch (sk.type) {
    case 'aoe': case 'whirl': case 'drain': case 'air_launch': case 'orbit': case 'timestop':
      t = { shape: 'circle', radius: fin(p.radius, 4), time: 0.9, at: 'self' }; break;
    case 'rain': case 'storm': case 'barrage': case 'fly_dive': case 'leap': case 'vortex': case 'zone': case 'mine':
      t = { shape: 'circle', radius: fin(p.radius, 4), time: 1, at: 'target' }; break;
    case 'shockwave': case 'charge_shot': case 'ground_spike': case 'beam': case 'dash':
      t = { shape: 'line', length: fin(p.length ?? p.dist, 10), width: fin(p.width, 2), time: 0.9, at: 'self' }; break;
    case 'cone': case 'beam_sweep':
      t = { shape: 'cone', radius: fin(p.range ?? p.length, 8), arc: fin(p.arc, 70), time: 0.9, at: 'self' }; break;
    default: t = null;
  }
  AUTO_TELE.set(sk, t);
  return t;
}

/** Is point (x,z) inside danger zone dz (with margin m)? */
function inZone(dz, x, z, m) {
  const rx = x - dz.x, rz = z - dz.z;
  if (dz.shape === 'line') {
    const along = rx * dz.dx + rz * dz.dz, perp = Math.abs(rx * dz.dz - rz * dz.dx);
    return along > -m && along < dz.length + m && perp < dz.width / 2 + m;
  }
  const d = Math.hypot(rx, rz);
  if (dz.shape === 'cone') {
    if (d > dz.radius + m) return false;
    if (d < 1) return true;
    const ang = Math.abs(wrapAng(Math.atan2(rx, rz) - Math.atan2(dz.dx, dz.dz)));
    return ang < (dz.arc * Math.PI / 360) + 0.15;
  }
  return d < dz.radius + m;
}

const DEFAULT_HIT = { dmg: 1, range: 1.8, arc: 90, anim: 'punch', sfx: 'hit', fx: 'physical' };
const DEFAULT_SHOT = { dmg: 0.9, range: 11, arc: 20, anim: 'shoot', sfx: 'shoot', fx: 'energy', proj: { speed: 16, color: '#ff4466', size: 0.25, kind: 'bolt' } };
const SWOOP_HIT = { dmg: 1.35, range: 2.2, arc: 140, anim: 'kick', knock: 3, sfx: 'whoosh', fx: 'physical' };

// ======================================================================
export function createAI(unit, ctx, deps = {}) {
  const basicHit = deps.basicHit || ((...a) => SK.basicHit?.(...a));
  const castSkill = deps.castSkill || ((...a) => SK.castSkill?.(...a));
  if (!unit.vel) unit.vel = vec(ctx);
  if (!Number.isFinite(unit.facing)) unit.facing = 0;

  const def = unit.def || {};
  let clock = 0;
  const now = () => (Number.isFinite(ctx.time) ? ctx.time : clock);
  const sh = shared(ctx);

  // which brain
  let brain;
  if (unit.kind === 'boss' || def.ai === 'boss') brain = 'boss';
  else if (unit.kind === 'hero') brain = 'hero';
  else if (unit.kind === 'summon') brain = 'summon';
  else if (def.ai === 'ranged' || def.ai === 'charger' || def.ai === 'melee') brain = def.ai;
  else brain = (def.attack?.proj || hitReach(def.attack) > 4) ? 'ranged' : 'melee';
  const role = def.role === 'healer' || def.role === 'buffer' ? def.role : null;
  if (role && (brain === 'melee' || brain === 'ranged')) brain = 'support';
  const usesTokens = unit.side === 'enemy' && (brain === 'melee' || brain === 'ranged' || brain === 'charger');

  // summon sub-type
  const sKind = brain === 'summon' ? (def.summon || def.unitKind || def.type || (['wolf', 'turret', 'drone', 'clone', 'crystal'].includes(def.kind) ? def.kind : null) || def.ai || 'wolf') : null;
  if (sKind === 'crystal') unit.taunt = true;

  // flyer
  const flyer = !!(def.fly || def.flying) && brain !== 'hero' && sKind !== 'turret' && sKind !== 'crystal';
  const hoverAlt = flyer ? clamp(fin(def.flyHeight, brain === 'boss' ? rnd(1.6, 2.4) : rnd(2.2, 3.6)), 0.8, 6) : 0;
  // guard (blocking)
  const bossMelee = brain === 'boss' && !def.attack?.proj && hitReach(def.attack) < 4;
  const guardCapable = brain === 'hero' || !!(def.block ?? def.guard ?? (unit.kind === 'elite' && brain === 'melee'));

  // ---- per-unit state ----
  let target = null, retargetT = 0;
  let act = null;           // current own action {kind, until, ...}
  let myBusy = -1;          // busyUntil value we set ourselves
  let atkCd = rnd(0.3, 1.2);
  let hasToken = false, tokenCd = rnd(0, 1.5), tokenHits = 0, tokenMax = 2 + (Math.random() < 0.5 ? 1 : 0);
  let strafeDir = Math.random() < 0.5 ? -1 : 1, strafeT = rnd(1.2, 2.6);
  let stunT = 0;
  // v2 state
  let dI = diffIdx(ctx), react = DIFF.react[dI], aggr = DIFF.aggr[dI];
  let stStunned = false, stSilenced = false;
  let swoopCd = rnd(2.5, 4.5);
  let guardCd = rnd(0.8, 2), guardReactAt = -1;
  let losT = 0, losBad = false, losBadT = 0;
  let avoidSide = 0, avoidT = 0;
  let supCd = rnd(1.5, 3);
  let dangerReactAt = -1;
  let deadNoted = false;
  let mover = null, moverTry = 0, moverLook = 0;
  let heavyCd = rnd(2, 4);
  // boss
  let phase = 1, thinkT = rnd(0.8, 1.4), basicsOwed = 0, auraStop = null, phaseSpd = 1;
  const skills = (unit.skillDefs || def.skills || unit.heroDef?.skills || []).filter(Boolean);
  const cdUntil = skills.map((s, i) => brain === 'hero' ? rnd(1, 4) + (s.ult ? 9 : 0) : rnd(1.5, 4) + i * 1.5);
  // hero
  let comboIdx = 0, comboGapT = 0, dodgeCd = rnd(2, 4), lastTgtState = null, heroThink = 0;
  // boss phase scripts: thresholds sorted high → low
  const phaseDefs = (Array.isArray(def.phases) && def.phases.some((p) => p && Number.isFinite(p.at))
    ? def.phases.filter((p) => p && Number.isFinite(p.at)).slice().sort((a, b) => b.at - a.at)
    : [{ at: 0.6 }, { at: 0.3 }]).slice(0, 4);
  const addPhase = new Map(); // skill index → phase that unlocks it
  const v2Phases = phaseDefs.some((p) => Array.isArray(p.add));
  phaseDefs.forEach((p, k) => { if (Array.isArray(p.add)) for (const i of p.add) if (Number.isInteger(i) && !addPhase.has(i)) addPhase.set(i, k + 2); });
  const hpHist = new Float32Array(8); let hpHistT = 0, hpHistI = 0; hpHist.fill(1);
  // support
  const supSkill = role ? skills.find((s) => (role === 'healer' ? (s.type === 'heal' || s.type === 'shield') : (s.type === 'buff' || s.type === 'shield'))) || null : null;
  // hero heavy attack (flagged so battle can treat it as a guard breaker)
  const heavyHit = (() => { const h = unit.heroDef?.heavy || def.heavy; return h && typeof h === 'object' ? { ...h, heavy: true } : null; })();

  const t0 = now();
  for (let i = 0; i < cdUntil.length; i++) cdUntil[i] += t0;

  const ph = (k) => PHV[k][clamp(phase - 1, 0, 4)];
  const obsList = () => obstaclesOf(ctx);

  // ---------- steering with obstacle avoidance (shadows steerRaw for every brain) ----------
  function steer(u, vx, vz, dt, sharp = 10) {
    const obs = obsList();
    if (obs && vx * vx + vz * vz > 0.04) {
      const s = Math.hypot(vx, vz), dx = vx / s, dz = vz / s;
      const r = fin(u.radius, 0.5);
      const look = clamp(s * 0.7, 1.2, 3.5);
      let bestW = 0, bnx = 0, bnz = 0, inside = false;
      for (const o of obs) {
        if (!obUsable(o, ctx, u)) continue;
        const dd = obsDist(o, u.pos.x, u.pos.z) - r;
        if (dd > look) continue;
        if (dd < 0.02) { inside = true; bnx = _n.x; bnz = _n.z; bestW = 1; break; }
        const ahead = -(dx * _n.x + dz * _n.z);
        if (ahead <= 0) continue;
        const w = (1 - dd / look) * (0.35 + 0.65 * ahead);
        if (w > bestW) { bestW = w; bnx = _n.x; bnz = _n.z; }
      }
      avoidT -= dt;
      if (bestW > 0) {
        if (inside) {
          // pushed into a wall (spawn / knockback): get out first, sliding along it
          const tx = -bnz, tz = bnx, along = dx * tx + dz * tz;
          vx = (bnx * 0.8 + tx * along * 0.6) * s; vz = (bnz * 0.8 + tz * along * 0.6) * s;
        } else {
          // tangent around the obstacle; keep the chosen side for a while to avoid dithering
          const c = dx * -bnz + dz * bnx; // dot(dir, left tangent)
          if (avoidT <= 0 || !avoidSide) avoidSide = c >= 0 ? 1 : -1;
          avoidT = 0.5;
          const tx = -bnz * avoidSide, tz = bnx * avoidSide;
          const w = clamp(bestW, 0, 1);
          let nx = dx * (1 - w) + tx * w * 1.3 + bnx * w * 0.25, nz = dz * (1 - w) + tz * w * 1.3 + bnz * w * 0.25;
          const nl = Math.hypot(nx, nz) || 1;
          vx = (nx / nl) * s; vz = (nz / nl) * s;
        }
      }
    }
    steerRaw(u, vx, vz, dt, sharp);
  }

  function setBusy(until) { myBusy = until; unit.busyUntil = until; }
  function endAct() {
    if (act?.tint) tint(unit, null);
    if (act?.kind === 'guard') { unit.blocking = false; if (isAlive(unit)) play(unit, 'idle'); } // animator 'block' is a held state
    act = null;
    if (unit.state === 'attack' || unit.state === 'skill' || unit.state === 'dodge' || unit.state === 'block') unit.state = 'idle';
  }

  // ---------- targeting ----------
  function tauntActive(f) {
    const tv = f.taunt;
    if (tv === true) return true;
    if (Number.isFinite(tv) && tv > now()) return true;
    return Number.isFinite(f.tauntUntil) && f.tauntUntil > now() && tv !== false;
  }
  function forcedTarget() {
    const by = unit.tauntedBy;
    if (!by || !isAlive(by) || !isVisible(by) || by.side === unit.side) return null;
    if (Number.isFinite(unit.tauntedUntil) && unit.tauntedUntil <= now()) { unit.tauntedBy = null; return null; }
    return by;
  }
  function pickTarget() {
    const forced = forcedTarget();
    if (forced) return forced;
    const foes = (ctx.enemiesOf?.(unit) || (ctx.units || []).filter((u) => u.side !== unit.side)).filter((u) => isAlive(u) && isVisible(u));
    if (!foes.length) return null;
    let best = null, bd = Infinity;
    // taunting units nearby win
    for (const f of foes) if (tauntActive(f)) { const d = dist(unit, f); if (d < fin(f.tauntRadius, 10) && d < bd) { bd = d; best = f; } }
    if (best) return best;
    if (unit.side === 'enemy' && brain !== 'hero' && ctx.player && foes.includes(ctx.player)) {
      // minions focus the player unless a summon is right next to them
      const dp = dist(unit, ctx.player);
      for (const f of foes) if (f !== ctx.player) { const d = dist(unit, f); if (d < 3 && dp > 8 && d < bd) { bd = d; best = f; } }
      return best || ctx.player;
    }
    for (const f of foes) { const d = dist(unit, f); if (d < bd) { bd = d; best = f; } }
    return best;
  }

  // ---------- tokens ----------
  function tokenMap(t) {
    const k = keyOf(t);
    let m = sh.tokens.get(k);
    if (!m) { m = new Map(); sh.tokens.set(k, m); }
    return m;
  }
  function pruneTokens(m, t) {
    for (const [k, e] of m) if (!isAlive(e.u) || e.t < t - 0.5 || e.u.state === 'stun') m.delete(k);
  }
  function refreshToken(t) {
    if (!hasToken || !target) return;
    const e = sh.tokens.get(keyOf(target))?.get(keyOf(unit));
    if (e) e.t = t; else hasToken = false;
  }
  function releaseToken() {
    if (!hasToken) return;
    for (const m of sh.tokens.values()) m.delete(keyOf(unit));
    hasToken = false; tokenHits = 0; tokenCd = rnd(1.2, 2.6) / aggr; tokenMax = 2 + (Math.random() < 0.5 ? 1 : 0);
  }
  function updateToken(t, d) {
    if (!usesTokens || !target) return;
    const m = tokenMap(target);
    pruneTokens(m, t);
    const me = keyOf(unit);
    if (m.has(me)) { m.get(me).t = t; hasToken = true; }
    else hasToken = false;
    if (hasToken && (d > 16 || tokenHits >= tokenMax) && !act) { releaseToken(); return; }
    const want = brain === 'ranged' ? 15 : 10;
    if (!hasToken && tokenCd <= 0 && d < want && m.size < DIFF.tokens[dI]) {
      m.set(me, { u: unit, t }); hasToken = true; tokenHits = 0;
    }
  }

  // ---------- surround / flanking slots ----------
  function rotateFrame(t) {
    if (sh.frame === t) return;
    sh.frame = t;
    sh.slots.clear();
    const flank = diffIdx(ctx) >= 1;
    for (const [k, g] of sh.groups) {
      const members = g.next; g.next = [];
      if (!members.length) { sh.groups.delete(k); continue; }
      const tp = g.target.pos;
      const dtF = clamp(fin(t - fin(g.lastT, t)), 0, 0.1); g.lastT = t;
      // Persistent ordering: each unit keeps its ring index while it stays in the group, so slots are stable
      // (recomputing from current angles is degenerate when units arrive clumped together).
      const assign = (ring, list, drift, flankBase) => {
        const keep = new Set(list);
        ring.order = ring.order.filter((u) => keep.has(u));
        for (const u of list) if (!ring.order.includes(u)) {
          if (!ring.order.length) ring.base = Math.atan2(u.pos.x - tp.x, u.pos.z - tp.z);
          ring.order.push(u);
        }
        const n = ring.order.length; if (!n) return;
        if (flankBase && Number.isFinite(g.target.facing)) {
          // attackers: one in front, two on the flanks, more spread around — relative to where the target looks.
          // The ring turns toward that layout at a limited rate so a spinning player doesn't make everyone orbit.
          const want = wrapAng(g.target.facing + (n >= 2 ? Math.PI / n : 0));
          ring.base = wrapAng(ring.base + clamp(wrapAng(want - ring.base), -0.9 * dtF, 0.9 * dtF));
        } else ring.base = wrapAng(ring.base + drift);
        ring.order.forEach((u, i) => sh.slots.set(keyOf(u), ring.base + i * TAU / n));
      };
      assign(g.hold, members.filter((m) => m.__aiTok), 0, flank);
      assign(g.wait, members.filter((m) => !m.__aiTok), 0.15 * dtF, false);
    }
    // expire danger zones
    const dz = sh.dangers;
    for (let i = dz.length - 1; i >= 0; i--) if (dz[i].until < t) dz.splice(i, 1);
  }
  function registerSlot() {
    if (!target) return;
    const k = keyOf(target);
    let g = sh.groups.get(k);
    if (!g) { g = { target, next: [], hold: { order: [], base: 0 }, wait: { order: [], base: 0 } }; sh.groups.set(k, g); }
    g.target = target;
    unit.__aiTok = hasToken;
    g.next.push(unit);
  }
  function slotAngle() {
    const a = sh.slots.get(keyOf(unit));
    return Number.isFinite(a) ? a : Math.atan2(unit.pos.x - target.pos.x, unit.pos.z - target.pos.z);
  }

  // ---------- danger zones (telegraphs made by AI units; heroes dodge hostile ones) ----------
  function addDanger(tg, pos, dir, until) {
    const r = fin(tg.radius, 3), len = fin(tg.length, fin(tg.radius, 8));
    sh.dangers.push({ side: unit.side, shape: tg.shape === 'line' ? 'line' : tg.shape === 'cone' ? 'cone' : 'circle',
      x: fin(pos.x), z: fin(pos.z), dx: fin(dir.x, 0), dz: fin(dir.z, 1), radius: r, length: len, width: fin(tg.width, 2),
      arc: fin(tg.arc, 60), until });
  }
  const _esc = { x: 0, z: 0 };
  /** First hostile danger zone containing this unit → escape direction in _esc. */
  function dangerHere(extra = 0.3, x = unit.pos.x, z = unit.pos.z) {
    const t = now(), m = fin(unit.radius, 0.5) + extra;
    for (const dz of sh.dangers) {
      if (dz.side === unit.side || dz.until < t || !inZone(dz, x, z, m)) continue;
      if (dz.shape === 'line') {
        const side = ((x - dz.x) * dz.dz - (z - dz.z) * dz.dx) >= 0 ? 1 : -1;
        _esc.x = dz.dz * side; _esc.z = -dz.dx * side;
      } else {
        let ex = x - dz.x, ez = z - dz.z; const l = Math.hypot(ex, ez);
        if (l < 0.2) { ex = Math.sin(unit.facing + Math.PI / 2); ez = Math.cos(unit.facing + Math.PI / 2); } else { ex /= l; ez /= l; }
        _esc.x = ex; _esc.z = ez;
      }
      return dz;
    }
    return null;
  }

  /** Move to a point on a ring around the target at angle `ang`, orbiting rather than cutting through. */
  function moveRing(ang, radius, spd, dt) {
    const tp = target.pos;
    const cur = Math.atan2(unit.pos.x - tp.x, unit.pos.z - tp.z);
    const da = clamp(wrapAng(ang - cur), -0.7, 0.7);
    const a = cur + da;
    const px = tp.x + Math.sin(a) * radius, pz = tp.z + Math.cos(a) * radius;
    moveTo(px, pz, spd, dt);
  }
  function moveTo(px, pz, spd, dt) {
    let x = px - unit.pos.x, z = pz - unit.pos.z;
    const l = Math.hypot(x, z);
    if (l < 0.15) { steer(unit, 0, 0, dt); return; }
    const s = spd * Math.min(1, l / 1.2);
    steer(unit, (x / l) * s, (z / l) * s, dt);
  }
  function stop(dt, sharp = 12) { steer(unit, 0, 0, dt, sharp); }

  // ---------- generic actions ----------
  /** Wind-up telegraph pose, then a basic hit. */
  function startWindup(hit, windup, recover, comboI = 0) {
    const t = now();
    if (windup > 0) windup = Math.max(windup > 0.2 ? 0.22 : 0.05, windup * react);
    act = { kind: 'windup', hit, comboI, hitAt: t + windup, until: t + windup + recover, tint: windup > 0.2 };
    unit.state = 'attack';
    setBusy(act.until);
    if (windup > 0.05) { play(unit, 'skill_charge', { speed: 1.6 }); if (act.tint) tint(unit, '#ff5a3a'); }
  }
  function doHit(hit, comboI) {
    if (target) faceNow(unit, target.pos.x, target.pos.z);
    if (hit?.heavy) unit.attackKind = 'heavy';
    try { basicHit(ctx, unit, hit, comboI); } catch (e) { console.warn('[ai] basicHit', e); }
    if (hit?.heavy) unit.attackKind = null;
  }
  /** Telegraph (awaited) then cast a skill. */
  function startSkill(i, castDelayMult = 1) {
    const sk = skills[i]; const t = now();
    const tg = brain === 'boss' ? autoTele(sk) : sk.telegraph;
    const tp = target ? target.pos : unit.pos;
    let dx = tp.x - unit.pos.x, dz = tp.z - unit.pos.z; const l = Math.hypot(dx, dz) || 1; dx /= l; dz /= l;
    if (!target) { dx = Math.sin(unit.facing); dz = Math.cos(unit.facing); }
    const atTarget = tg?.at === 'target' || (tg?.at !== 'self' && TARGET_TYPES.has(sk.type));
    let pos;
    if (atTarget) {
      let px = tp.x, pz = tp.z;
      if (sk.type === 'leap' || sk.type === 'teleport') { const max = fin(sk.params?.dist, 9); const dd = Math.min(l, max); px = unit.pos.x + dx * dd; pz = unit.pos.z + dz * dd; }
      pos = vec(ctx, px, 0, pz);
    } else pos = vec(ctx, unit.pos.x, 0, unit.pos.z);
    const dir = vec(ctx, dx, 0, dz);
    unit.aimPos = pos; unit.aimDir = dir; unit.target = target;
    faceNow(unit, unit.pos.x + dx, unit.pos.z + dz);
    const teleTime = tg ? fin(tg.time, 0.9) * castDelayMult * (brain === 'boss' ? DIFF.tele[dI] : 1) : 0;
    act = { kind: 'tele', i, fired: !tg, until: t + teleTime + 0.6, teleEnd: t + teleTime, dir, tint: !!tg };
    unit.state = 'skill';
    setBusy(t + teleTime + 3);
    if (tg) {
      play(unit, 'skill_charge', { loop: true });
      tint(unit, '#ff3030');
      let p = null;
      try { p = ctx.telegraph?.({ ...tg, pos, dir, color: tg.color || sk.color || '#ff3030', time: teleTime }); } catch (e) { p = null; }
      const me = act;
      if (p && typeof p.then === 'function') p.then(() => { me.fired = true; }, () => { me.fired = true; });
      else me.noPromise = true;
      addDanger(tg, pos, dir, t + teleTime + 0.15);
    }
    cdUntil[i] = t + fin(sk.cd, 8) * (brain === 'boss' ? ph('cd') : 1) / (brain === 'boss' ? aggr : 1) + (brain === 'hero' ? rnd(0.5, 2.5) * react : 0);
  }
  function fireSkill() {
    const sk = skills[act.i];
    tint(unit, null); act.tint = false;
    faceNow(unit, unit.pos.x + act.dir.x, unit.pos.z + act.dir.z);
    let ok = false;
    const busyBefore = unit.busyUntil;
    if (stSilenced) ok = false;
    else { try { ok = castSkill(ctx, unit, sk) !== false; } catch (e) { console.warn('[ai] castSkill', e); } }
    if (!ok) cdUntil[act.i] = now() + 1.2;
    const t = now();
    if (ok && unit.busyUntil !== busyBefore && fin(unit.busyUntil, -1) > t) {
      act = null; // skills.js owns the unit (anim, movement, state) until its busyUntil passes
    } else {
      act.kind = 'recover'; act.until = t + (brain === 'boss' ? 0.9 * ph('wind') : 0.6);
      setBusy(act.until);
      if (unit.state !== 'skill') unit.state = 'skill';
    }
    basicsOwed = brain === 'boss' ? 1 + (Math.random() < 0.5 ? 1 : 0) : 0;
  }
  /** Advance own action; returns true while an action is running. */
  function runAct(dt) {
    if (!act) return false;
    const t = now();
    if (act.kind === 'windup') {
      stop(dt, 14);
      if (target) faceTo(unit, target.pos.x, target.pos.z, dt, 6);
      if (t >= act.hitAt) {
        act.kind = 'recover'; if (act.tint) { tint(unit, null); act.tint = false; }
        // a shot whose line got blocked by a wall during the wind-up is held back
        if (act.hit?.proj && target && obsList() && losBlockedObs()) { atkCd = Math.min(atkCd, 0.4); losT = 0; }
        else { doHit(act.hit, act.comboI); if (hasToken) tokenHits++; }
      }
    } else if (act.kind === 'tele') {
      stop(dt, 14);
      const timedOut = t >= act.teleEnd + (act.noPromise ? 0 : 0.5);
      if ((act.fired && t >= act.teleEnd - 0.05) || timedOut) fireSkill();
    } else if (act.kind === 'dash') {
      const s = act.speed;
      if (target && t < act.steerUntil) { const [x, z] = dxz(unit, target); const l = Math.hypot(x, z) || 1; act.dx = x / l; act.dz = z / l; }
      steer(unit, act.dx * s, act.dz * s, dt, 20);
      faceTo(unit, unit.pos.x + act.dx, unit.pos.z + act.dz, dt, 20);
      if ((target && dist(unit, target) < 1.6 + fin(target.radius, 0.5)) || t >= act.until) explode();
      return true;
    } else if (act.kind === 'dodge') {
      steer(unit, act.dx * act.speed, act.dz * act.speed, dt, 30);
    } else if (act.kind === 'recover' || act.kind === 'roar' || act.kind === 'broken') {
      stop(dt, 8);
    } else if (act.kind === 'swoop_wind') {
      stop(dt, 10);
      if (target) faceTo(unit, target.pos.x, target.pos.z, dt, 10);
      if (t >= act.diveAt && target) {
        const [x, z] = dxz(unit, target); const l = Math.hypot(x, z) || 1;
        act = { kind: 'swoop', dx: x / l, dz: z / l, speed: Math.max(act.spd, 4) * 2.6, until: t + 1.3, steerUntil: t + 0.35, tint: true, hit: false };
        play(unit, 'skill_dash'); ctx.audio?.play?.('whoosh');
        setBusy(act.until + 0.9);
      }
    } else if (act.kind === 'swoop') {
      if (target && t < act.steerUntil) { const [x, z] = dxz(unit, target); const l = Math.hypot(x, z) || 1; act.dx = x / l; act.dz = z / l; }
      steer(unit, act.dx * act.speed, act.dz * act.speed, dt, 16);
      faceTo(unit, unit.pos.x + act.dx, unit.pos.z + act.dz, dt, 16);
      const low = fin(unit.pos.y, 0) < 1.6;
      if (target && low && dist(unit, target) < hitReach(swoopHit) + fin(target.radius, 0.5) * 0.5) {
        tint(unit, null);
        doHit(swoopHit, 0);
        if (hasToken) tokenHits++;
        act = { kind: 'climb', dx: act.dx, dz: act.dz, speed: act.speed * 0.5, until: t + 0.8 };
        setBusy(act.until);
      } else if (t >= act.until) { tint(unit, null); act = { kind: 'climb', dx: act.dx, dz: act.dz, speed: act.speed * 0.4, until: t + 0.6 }; setBusy(act.until); }
      return true;
    } else if (act.kind === 'climb') {
      steer(unit, act.dx * act.speed, act.dz * act.speed, dt, 6);
    } else if (act.kind === 'support') {
      stop(dt, 12);
      const a = act.ally;
      if (a && isAlive(a)) faceTo(unit, a.pos.x, a.pos.z, dt, 10);
      if (!act.fired && t >= act.castAt) { act.fired = true; if (act.tint) { tint(unit, null); act.tint = false; } doSupport(a); }
    }
    if (act && t >= act.until) endAct();
    return !!act;
  }

  // ---------- flying ----------
  const swoopHit = def.swoop && typeof def.swoop === 'object' ? def.swoop : (def.attack && !def.attack.proj ? { ...def.attack, range: Math.max(2, hitReach(def.attack)), knock: fin(def.attack.knock, 2.5) } : SWOOP_HIT);
  function moverOf() {
    if (mover) return mover;
    if (unit.mover && typeof unit.mover === 'object') return (mover = unit.mover);
    if (moverLook > now()) return null;
    moverLook = now() + 2;
    let m = null;
    try {
      if (typeof ctx.mover === 'function') m = ctx.mover(unit, ctx);
      else if (ctx.mover && typeof ctx.mover.get === 'function') m = ctx.mover.get(unit);
      else if (ctx.movers && typeof ctx.movers.get === 'function') m = ctx.movers.get(unit);
    } catch (e) { m = null; }
    if (m && typeof m === 'object') mover = m;
    return mover;
  }
  function wantAlt() {
    if (!isAlive(unit) || stStunned || unit.state === 'stun') return 0;
    const k = act?.kind;
    if (k === 'swoop') return 0.6;
    if (k === 'dash') return 0.9;
    if (k === 'broken') return 0.4;
    if (bossMelee && (k === 'windup' || (k === 'recover' && act.i === undefined))) return 0.6; // a flying melee boss lands its basic attacks
    return hoverAlt + Math.sin(clock * 1.6 + hashU) * 0.22;
  }
  function applyAlt() {
    const want = wantAlt();
    unit.flyAlt = want;
    const mv = moverOf();
    if (mv && typeof mv.setFly === 'function') {
      // battle.js v2: the mover owns Y (fly state hovers at its own altitude). Dive = drop out of fly mode (gravity),
      // climb = fly mode again. vel.y stays 0 so the two never fight.
      if (unit.vel.y) unit.vel.y = 0;
      const flying = mv.state === 'fly';
      const low = want < 1.2;
      if (low && flying) { try { mv.setFly(false); } catch (e) { /* ignore */ } }
      else if (!low && !flying && moverTry <= now()) {
        let ok = false;
        try { ok = mv.setFly(true, true) !== false; } catch (e) { ok = false; }
        if (!ok) moverTry = now() + 0.5; // e.g. knocked down: retry soon
      }
      unit.airborne = fin(unit.pos.y, 0) > 0.5;
      return;
    }
    unit.airborne = fin(unit.pos.y, 0) > 0.5;
    const y = fin(unit.pos.y, 0), dy = want - y;
    unit.vel.y = Math.abs(dy) < 0.02 ? 0 : clamp(dy * (dy < 0 ? 5 : 3.5), -14, 7);
  }
  function startSwoop(spd) {
    const t = now();
    const wind = Math.max(0.3, 0.6 * react);
    act = { kind: 'swoop_wind', diveAt: t + wind, until: t + wind + 2, spd, tint: true };
    unit.state = 'attack';
    setBusy(t + wind + 2.2);
    tint(unit, '#ffd040'); play(unit, 'skill_charge', { speed: 1.4 });
    swoopCd = rnd(4, 7) / aggr;
    if (target) {
      const [x, z] = dxz(unit, target); const l = Math.hypot(x, z) || 1;
      const tg = { shape: 'line', length: l + 2, width: 2.2, time: wind };
      const pos = vec(ctx, unit.pos.x, 0, unit.pos.z), dir = vec(ctx, x / l, 0, z / l);
      try { ctx.telegraph?.({ ...tg, pos, dir, color: def.color || '#ffd040' }); } catch (e) { /* visual only */ }
      addDanger(tg, pos, dir, t + wind + 0.4);
    }
  }
  function flyerBrain(dt, spd, d) {
    // hover on the surround ring above the target, dive at it now and then
    swoopCd -= dt;
    if ((hasToken || !usesTokens) && swoopCd <= 0 && d > 2.5 && d < 13 && !losBlockedObs()) { startSwoop(spd); return; }
    const r = hasToken ? 5.5 : 8 + (Math.abs(hashU) % 2) * 1.5;
    moveRing(slotAngle(), r, spd * (hasToken ? 1 : 0.7), dt);
    faceTo(unit, target.pos.x, target.pos.z, dt);
  }
  function losBlockedObs() { return segBlocked(obsList(), unit.pos.x, unit.pos.z, target.pos.x, target.pos.z, 0.15, ctx, unit); }

  // ---------- guard (blocking) ----------
  function targetAttacking(d) {
    const s = target.state;
    return s === 'attack' || (s === 'skill' && d < 4.5) || target.attackKind === 'heavy' || target.heavyCharging === true;
  }
  function frontal() {
    // target looks at me (±70°)
    const ang = Math.atan2(unit.pos.x - target.pos.x, unit.pos.z - target.pos.z);
    return Math.abs(wrapAng(ang - fin(target.facing, 0))) < 1.22;
  }
  function heavyIncoming() {
    return target.heavyCharging === true || target.attackKind === 'heavy' || target.charging === true || target.anim?.current === 'attack_heavy';
  }
  function tryGuard(d) {
    if (!guardCapable || guardCd > 0 || act || d > 4.5 || !targetAttacking(d) || !frontal()) { guardReactAt = -1; return false; }
    if (sh.dangers.length && dangerHere()) { guardReactAt = -1; return false; } // a telegraph is coming: move, don't block
    const t = now();
    if (guardReactAt < 0) { guardReactAt = t + react * rnd(0.08, 0.22); return false; }
    if (t < guardReactAt) return false;
    guardReactAt = -1;
    // smart elites on hard difficulty step back from a charged heavy instead of eating the guard break
    if (heavyIncoming() && dI >= 3 && Math.random() < 0.35) {
      const [x, z] = dxz(unit, target); const l = Math.hypot(x, z) || 1;
      startDodge(-x / l, -z / l, effSpd(ctx, unit, t));
      guardCd = rnd(1.5, 2.5); return true;
    }
    const chance = (brain === 'hero' ? 0.3 : 0.85) * DIFF.dodge[dI];
    if (Math.random() > chance) { guardCd = rnd(0.8, 1.4); return false; }
    act = { kind: 'guard', until: t + rnd(0.9, 1.6), quiet: 0, hp: fin(unit.hp, 0) + fin(unit.shield, 0) };
    unit.blocking = true; unit.state = 'block';
    setBusy(act.until);
    play(unit, 'block', { loop: true });
    guardCd = rnd(2.8, 4.2) / aggr;
    return true;
  }
  /** Returns true while guarding (caller returns). */
  function runGuard(dt) {
    const t = now();
    stop(dt, 16);
    if (target) faceTo(unit, target.pos.x, target.pos.z, dt, 10);
    if (unit.guardBroken || unit.guardBreak) { unit.guardBroken = false; unit.guardBreak = false; breakGuard(); return true; }
    // battle.js doesn't call onHit: a hit that landed this frame right after the attacker's heavy impact breaks the guard
    const hpNow = fin(unit.hp, 0) + fin(unit.shield, 0);
    const took = hpNow < act.hp - 0.5;
    act.hp = hpNow;
    if (took && target && (fin(target._heavyAreaAt, -9) >= t - 0.15 || target.attackKind === 'heavy' || target.anim?.current === 'attack_heavy')) { breakGuard(); return true; }
    unit.blocking = true; unit.state = 'block'; setBusy(Math.max(fin(unit.busyUntil, t), act.until));
    const d = target && isAlive(target) ? dist(unit, target) : 99;
    if (target && d < 6 && targetAttacking(d)) act.quiet = 0; else act.quiet += dt;
    if (t >= act.until || act.quiet > 0.45 || !target || d > 6 || (sh.dangers.length && dangerHere())) {
      // lower the guard and riposte
      act = null; unit.blocking = false; unit.state = 'idle';
      play(unit, 'idle'); // 'block' is a held animator state: release it (a riposte wind-up below replaces it anyway)
      const hit = brain === 'hero' ? (unit.heroDef?.basic?.combo?.[0] || def.attack || DEFAULT_HIT) : (def.attack || DEFAULT_HIT);
      if (target && d <= hitReach(hit) + 0.4) { startWindup(hit, 0.16, 0.45); atkCd = rnd(1, 1.6) / aggr; }
      return !!act;
    }
    return true;
  }
  function breakGuard() {
    const t = now();
    unit.blocking = false;
    if (act?.tint) tint(unit, null);
    act = { kind: 'broken', until: t + 1.1 };
    unit.state = 'stun';
    setBusy(act.until);
    guardCd = rnd(4, 6);
    play(unit, 'guard_hit');
    try {
      const p = unit.pos;
      ctx.fx?.text?.(vec(ctx, p.x, fin(p.y, 0) + fin(unit.rig?.height, 2) + 0.5, p.z), 'SAVUNMA KIRILDI!', '#ffb030');
      ctx.audio?.play?.('metal');
      if (typeof ctx.stun === 'function') ctx.stun(unit, 1.0);
    } catch (e) { /* ignore */ }
  }

  // ---------- dodge ----------
  function startDodge(dx, dz, spd) {
    const t = now();
    if (typeof ctx.dodge === 'function') { ctx.dodge(unit, vec(ctx, dx, 0, dz)); }
    else {
      act = { kind: 'dodge', until: t + 0.3, dx, dz, speed: Math.max(spd, 5) * 2.6 };
      unit.state = 'dodge'; unit.invulnUntil = t + 0.35; setBusy(act.until); play(unit, 'dodge');
      ctx.audio?.play?.('dash');
    }
  }
  /** Hero-style danger avoidance. Returns true when it took over movement this frame. */
  function avoidDanger(dt, spd) {
    // once escaping, keep going until clearly outside (hysteresis), so units don't hover on the edge
    const dz = dangerHere(dangerReactAt >= 0 ? 1.3 : 0.3);
    if (!dz) { dangerReactAt = -1; return false; }
    const t = now();
    if (dangerReactAt < 0) dangerReactAt = t + react * rnd(0.08, 0.22);
    if (t < dangerReactAt) return false;
    if (act && (act.kind === 'windup' || act.kind === 'tele' || act.kind === 'recover')) endAct();
    if (act) return false;
    if (dodgeCd <= 0 && Math.random() < 0.7 * DIFF.dodge[dI]) { startDodge(_esc.x, _esc.z, spd); dodgeCd = rnd(2.2, 3.5); return true; }
    steer(unit, _esc.x * spd, _esc.z * spd, dt, 14);
    faceTo(unit, unit.pos.x + _esc.x, unit.pos.z + _esc.z, dt, 14);
    return true;
  }

  // ---------- line of sight (ranged) ----------
  function allyInLine() {
    const ax = unit.pos.x, az = unit.pos.z, bx = target.pos.x, bz = target.pos.z;
    const dx = bx - ax, dz = bz - az, len2 = dx * dx + dz * dz;
    if (len2 < 4) return false;
    for (const u of ctx.units || []) {
      if (u === unit || u === target || u.side !== unit.side || !isAlive(u) || !isVisible(u)) continue;
      const tt = ((u.pos.x - ax) * dx + (u.pos.z - az) * dz) / len2;
      if (tt < 0.08 || tt > 0.9) continue;
      const px = ax + dx * tt - u.pos.x, pz = az + dz * tt - u.pos.z, r = fin(u.radius, 0.5) + 0.3;
      if (px * px + pz * pz < r * r) return true;
    }
    return false;
  }
  function updateLos(dt) {
    losT -= dt;
    if (losT > 0) return losBad;
    losT = 0.25;
    const wallBlocked = losBlockedObs();
    losBad = wallBlocked || (!flyer && allyInLine());
    if (wallBlocked) {
      // pick the strafe side that reaches a clear line soonest (3 m, then 6 m to each side)
      const [x, z] = dxz(unit, target); const l = Math.hypot(x, z) || 1, tx = -z / l, tz = x / l;
      const obs = obsList(), bx = target.pos.x, bz = target.pos.z;
      search: for (const k of [3, 6]) for (const sgn of [strafeDir, -strafeDir]) {
        if (!segBlocked(obs, unit.pos.x + tx * sgn * k, unit.pos.z + tz * sgn * k, bx, bz, 0.15, ctx, unit)) { strafeDir = sgn; strafeT = Math.max(strafeT, 1.5); break search; }
      }
    }
    return losBad;
  }

  // ---------- charger ----------
  function explode() {
    const sk = (def.skills || []).find((s) => s.type === 'aoe') ||
      { id: 'patlama', name: 'Patlama', type: 'aoe', power: 2.2, anim: 'slam', fx: 'fire', color: def.color || '#ff7a30', sfx: 'explosion', params: { radius: 2.6 } };
    tint(unit, null);
    try { castSkill(ctx, unit, sk); } catch (e) { console.warn('[ai] explode', e); }
    act = null;
    releaseToken();
    steer(unit, 0, 0, 1);
    if (def.selfDestruct === false) { atkCd = rnd(3, 5); unit.state = 'idle'; return; }
    if (typeof ctx.kill === 'function') ctx.kill(unit);
    else { unit.hp = 0; unit.alive = false; unit.state = 'dead'; play(unit, 'dead'); }
  }

  // ---------- brains ----------
  function meleeBrain(dt, spd, d) {
    if (tryGuard(d)) return;
    if (flyer) { flyerBrain(dt, spd, d); return; }
    const hit = def.attack || DEFAULT_HIT;
    const reach = hitReach(hit);
    const tr = fin(target.radius, 0.5) + fin(unit.radius, 0.5);
    if (hasToken) {
      const engage = Math.max(tr + 0.2, reach * 0.8);
      if (d <= reach + 0.15 && atkCd <= 0) {
        const elite = unit.kind === 'elite';
        startWindup(hit, elite ? 0.45 : 0.35, elite ? 0.55 : 0.45);
        atkCd = rnd(1.0, 1.8) * (elite ? 0.85 : 1) / aggr;
        return;
      }
      moveRing(slotAngle(), engage, spd, dt);
    } else {
      const wait = Math.max(4.5, reach + 3) + (Math.abs(hashU) % 2) * 1.2;
      moveRing(slotAngle(), wait, spd * 0.7, dt);
    }
    faceTo(unit, target.pos.x, target.pos.z, dt);
  }

  function rangedBrain(dt, spd, d, holdDist = [7, 11], shotHit = null) {
    const hit = shotHit || def.attack || DEFAULT_SHOT;
    const kd = fin(def.keepDist, 0);
    if (!shotHit && kd > 3) holdDist = [kd - 2, kd + 2];
    const [lo, hi] = hasToken || !usesTokens ? holdDist : [holdDist[1] - 0.5, holdDist[1] + 2.5];
    strafeT -= dt; if (strafeT <= 0) { strafeDir = -strafeDir; strafeT = rnd(1.3, 2.8); }
    const blocked = updateLos(dt);
    if (blocked) { losBadT += dt; if (losBadT > 3.5) { strafeDir = -strafeDir; losBadT = 0; } } else losBadT = 0;
    const [x, z] = dxz(unit, target); const l = Math.hypot(x, z) || 1; const nx = x / l, nz = z / l;
    let radial = 0;
    if (d < lo) radial = -1; else if (d > hi) radial = 1; else radial = (d - (lo + hi) / 2) / (hi - lo) * 0.6;
    if (blocked && d > lo + 1) radial = Math.max(radial, 0.35); // close in a little while looking for a clear shot
    const tang = (blocked ? 1.0 : 0.55) * strafeDir;
    // slot spread: nudge tangentially toward own slot angle so shooters don't line up
    let slotPush = 0;
    if (usesTokens && !blocked) { const cur = Math.atan2(-x, -z); slotPush = clamp(wrapAng(slotAngle() - cur), -1, 1) * 0.5; }
    let vx = nx * radial + (-nz) * (tang + slotPush), vz = nz * radial + nx * (tang + slotPush);
    const vl = Math.hypot(vx, vz); if (vl > 1) { vx /= vl; vz /= vl; }
    steer(unit, vx * spd * 0.8, vz * spd * 0.8, dt, 6);
    faceTo(unit, target.pos.x, target.pos.z, dt);
    const reach = Math.max(hitReach(hit), hi + 1);
    if ((hasToken || !usesTokens) && atkCd <= 0 && d <= reach && !blocked) {
      startWindup(hit, unit.kind === 'elite' ? 0.45 : 0.35, 0.35);
      atkCd = rnd(1.6, 2.6) / aggr;
      return;
    }
    // flying shooters dive now and then too
    if (flyer && !shotHit) { swoopCd -= dt * 0.5; if ((hasToken || !usesTokens) && swoopCd <= 0 && d < 12 && !blocked) startSwoop(spd); }
  }

  function chargerBrain(dt, spd, d) {
    if (hasToken && atkCd <= 0 && d < 8) {
      const t = now();
      // wind-up: hover back, glow; then dash
      act = { kind: 'windup_charge', until: t + Math.max(0.3, 0.55 * react), tint: true };
      tint(unit, '#ffb030'); play(unit, 'skill_charge', { speed: 1.5 }); unit.state = 'attack';
      setBusy(t + 2);
      return;
    }
    if (hasToken) moveRing(slotAngle(), 5, spd, dt);
    else moveRing(slotAngle(), 7.5, spd * 0.7, dt);
    faceTo(unit, target.pos.x, target.pos.z, dt);
  }

  // ---- support (healer / buffer) ----
  function eachAlly(fn) {
    for (const u of ctx.units || []) if (u.side === unit.side && isAlive(u) && isVisible(u)) fn(u);
  }
  function hasMyBuff(u) {
    for (const b of u.buffs || []) if (b && b.id === 'ai_destek' && !(b.time != null && b.time <= 0)) return true;
    return false;
  }
  function pickAlly() {
    let best = null, bs = Infinity;
    eachAlly((u) => {
      const d = dist(unit, u);
      if (d > 20) return;
      if (role === 'healer') {
        const f = u.maxHp > 0 ? u.hp / u.maxHp : 1;
        if (f >= 0.82) return;
        const s = f + (u === unit ? 0.15 : 0) - (u.kind === 'boss' ? 0.05 : 0);
        if (s < bs) { bs = s; best = u; }
      } else {
        if (u === unit || hasMyBuff(u)) return;
        const s = target ? dist(u, target) : d;
        if (s < bs) { bs = s; best = u; }
      }
    });
    return best;
  }
  function startSupport(ally) {
    const t = now(), wind = Math.max(0.3, 0.55 * react);
    act = { kind: 'support', ally, castAt: t + wind, until: t + wind + 0.45, tint: true, fired: false };
    unit.state = 'skill';
    setBusy(act.until);
    play(unit, 'skill_cast');
    tint(unit, role === 'healer' ? '#5dff9a' : '#ffd23a');
    supCd = (supSkill ? fin(supSkill.cd, 8) : rnd(6, 8.5)) / aggr;
  }
  function doSupport(ally) {
    if (!ally || !isAlive(ally) || stSilenced) return;
    const t = now();
    if (supSkill && (supSkill.params?.team || ally === unit)) {
      unit.target = ally; unit.aimPos = ally.pos;
      let ok = false;
      try { ok = castSkill(ctx, unit, supSkill) !== false; } catch (e) { console.warn('[ai] support castSkill', e); }
      unit.target = target;
      if (ok) return;
    }
    const color = role === 'healer' ? '#5dff9a' : '#ffd23a';
    const p = unit.pos, h = fin(unit.rig?.height, 1.8);
    const from = vec(ctx, p.x, fin(p.y, 0) + h * 0.6, p.z);
    if (role === 'healer') {
      const amt = Math.max(1, Math.min(fin(ally.maxHp, 1000) * 0.14, fin(unit.atk, 50) * 4.5));
      if (typeof ctx.heal === 'function') ctx.heal(ally, amt);
      else ally.hp = Math.min(fin(ally.maxHp, Infinity), fin(ally.hp, 0) + amt);
      try {
        const ah = fin(ally.rig?.height, 1.8);
        if (ally !== unit) ctx.fx?.beam?.(from, vec(ctx, ally.pos.x, fin(ally.pos.y, 0) + ah * 0.6, ally.pos.z), { color, width: 0.18, life: 0.35 });
        ctx.fx?.pillar?.(vec(ctx, ally.pos.x, 0, ally.pos.z), { color, height: 3.5, radius: 0.7, life: 0.6 });
        ctx.audio?.play?.('heal');
      } catch (e) { /* fx optional */ }
    } else {
      // rally the 1-3 allies around the chosen front-liner: +25 % atk for 6 s
      let n = 0;
      eachAlly((u) => {
        if (n >= 3 || dist(u, ally) > 7) return;
        n++;
        const b = { id: 'ai_destek', stat: 'atk', value: 0.25, time: 6 };
        if (typeof ctx.addBuff === 'function') ctx.addBuff(u, b);
        else if (Array.isArray(u.buffs)) u.buffs.push(b);
        try {
          const uh = fin(u.rig?.height, 1.8);
          if (u !== unit) ctx.fx?.beam?.(from, vec(ctx, u.pos.x, fin(u.pos.y, 0) + uh * 0.6, u.pos.z), { color, width: 0.14, life: 0.3 });
          ctx.fx?.pillar?.(vec(ctx, u.pos.x, 0, u.pos.z), { color, height: 3, radius: 0.6, life: 0.5 });
        } catch (e) { /* fx optional */ }
      });
      try { ctx.fx?.text?.(vec(ctx, ally.pos.x, fin(ally.pos.y, 0) + fin(ally.rig?.height, 2) + 0.5, ally.pos.z), 'GÜÇLENDİ!', color); ctx.audio?.play?.('charge'); } catch (e) { /* ignore */ }
    }
    unit.lastSupportAt = t;
  }
  function supportBrain(dt, spd, d) {
    supCd -= dt;
    if (supCd <= 0 && !stSilenced) {
      const ally = pickAlly();
      if (ally) {
        if (dist(unit, ally) <= 11) { startSupport(ally); return; }
        moveTo(ally.pos.x, ally.pos.z, spd, dt); faceTo(unit, ally.pos.x, ally.pos.z, dt); return;
      }
      supCd = 0.6;
    }
    // stay behind the front line, away from the target
    const tp = target.pos;
    let cx = 0, cz = 0, n = 0;
    eachAlly((u) => { if (u !== unit && dist(unit, u) < 22) { cx += u.pos.x; cz += u.pos.z; n++; } });
    let gx, gz;
    if (n) {
      cx /= n; cz /= n;
      let ux = cx - tp.x, uz = cz - tp.z; const ul = Math.hypot(ux, uz);
      if (ul < 0.5) { ux = unit.pos.x - tp.x; uz = unit.pos.z - tp.z; } const l2 = Math.hypot(ux, uz) || 1;
      gx = cx + (ux / l2) * 3.5; gz = cz + (uz / l2) * 3.5;
    } else { const [x, z] = dxz(target, unit); const l = Math.hypot(x, z) || 1; gx = tp.x + (x / l) * 10; gz = tp.z + (z / l) * 10; }
    let ex = gx - tp.x, ez = gz - tp.z; const el = Math.hypot(ex, ez);
    if (el < 9) { if (el > 0.01) { gx = tp.x + (ex / el) * 9; gz = tp.z + (ez / el) * 9; } else { gx = unit.pos.x; gz = unit.pos.z + 9; } }
    if (d < 5) { const [x, z] = dxz(target, unit); const l = Math.hypot(x, z) || 1; moveTo(unit.pos.x + (x / l) * 4, unit.pos.z + (z / l) * 4, spd, dt); }
    else moveTo(gx, gz, spd * 0.85, dt);
    faceTo(unit, tp.x, tp.z, dt);
    const hit = def.attack;
    if (hit?.proj && atkCd <= 0 && d <= hitReach(hit) && !updateLos(dt)) { startWindup(hit, 0.4, 0.35); atkCd = rnd(2.8, 4) / aggr; }
  }

  // ---- boss ----
  function skillPhase(i) {
    if (addPhase.has(i)) return addPhase.get(i);
    const s = skills[i];
    if (Number.isFinite(s.phase)) return s.phase;
    if (v2Phases || skills.length <= 2) return 1;
    return i < 2 ? 1 : i === 2 ? 2 : 3;
  }
  function phaseSummon(pd) {
    const s = pd?.summon;
    if (!s?.id || typeof ctx.spawnUnit !== 'function') return;
    const n = clamp(Math.round(fin(s.count, 2)), 1, 6);
    for (let i = 0; i < n; i++) {
      const a = (i / n) * TAU + rnd(-0.3, 0.3), r = fin(unit.radius, 1) + 2.5;
      const p = vec(ctx, unit.pos.x + Math.sin(a) * r, 0, unit.pos.z + Math.cos(a) * r);
      try { ctx.spawnUnit({ id: s.id, level: fin(s.level, fin(unit.level, 1)), elite: !!s.elite }, unit.side, p); } catch (e) { console.warn('[ai] phase summon', e); }
    }
  }
  function checkPhase() {
    const f = unit.maxHp > 0 ? unit.hp / unit.maxHp : 1;
    let want = 1;
    for (const p of phaseDefs) if (f <= p.at) want++;
    if (want <= phase) return false;
    const t = now();
    const name = def.name || 'Boss';
    while (phase < want) {
      phase++;
      const pd = phaseDefs[phase - 2] || {};
      unit.phase = phase;
      if (Number.isFinite(pd.speed)) phaseSpd = pd.speed;
      phaseSummon(pd);
      const last = phase === phaseDefs.length + 1;
      try {
        let handled = false;
        if (typeof ctx.onBossPhase === 'function') handled = ctx.onBossPhase(unit, phase, pd) === true;
        if (!handled && ctx.hud?.bigText) ctx.hud.bigText(last ? 'SON ÖFKE!' : 'ÖFKE MODU!', pd.text || `${name} güçleniyor — Aşama ${phase}`);
        const p = unit.pos; ctx.fx?.text?.(vec(ctx, p.x, fin(p.y, 0) + fin(unit.rig?.height, 3) + 0.6, p.z), last ? 'SON ÖFKE!' : 'ÖFKE!', '#ff3b3b');
        ctx.audio?.play?.('roar');
        ctx.shake?.(0.5);
        ctx.addBuff?.(unit, { id: 'enrage', stat: 'atk', value: 0.12 * (phase - 1), time: 9999 });
        if (last && !auraStop) auraStop = ctx.fx?.aura?.(unit, '#ff2a2a') || null;
      } catch (e) { console.warn('[ai] enrage', e); }
    }
    if (act?.tint) tint(unit, null);
    play(unit, 'skill_roar');
    act = { kind: 'roar', until: t + 1.3 };
    unit.state = 'skill';
    setBusy(act.until);
    // newly unlocked skills come soon
    for (let i = 0; i < skills.length; i++) if (skillPhase(i) === phase) cdUntil[i] = Math.min(cdUntil[i], t + 1.6);
    thinkT = 1.4;
    return true;
  }
  function alliesAlive() { let n = 0; eachAlly(() => { n++; }); return n; }
  /** Situational filter / weight for a skill (v2 types). 0 = don't use now. */
  function situational(s, d) {
    const f = unit.maxHp > 0 ? unit.hp / unit.maxHp : 1;
    switch (s.type) {
      case 'heal': return f > 0.7 ? 0 : 1.5;
      case 'reflect': return target && d < 5 && targetAttacking(d) ? 3 : 0;
      case 'time_rewind': { let mx = 0; for (let k = 0; k < hpHist.length; k++) mx = Math.max(mx, hpHist[k]); return mx - f >= 0.2 ? 3 : 0; }
      case 'revive': return fin(sh.deaths[unit.side], -99) > now() - 10 ? 2.5 : 0;
      case 'clone': case 'summon': return alliesAlive() < 4 ? 1.3 : 0.2;
      case 'shield': case 'buff': return f < 0.85 || phase > 1 ? 1.2 : 0.4;
      default: return 1;
    }
  }
  function bossBrain(dt, spd, d) {
    if (checkPhase()) return;
    const hit = def.attack || DEFAULT_HIT;
    const reach = hitReach(hit);
    const melee = !hit.proj && reach < 4;
    const prefer = melee ? Math.max(reach * 0.7, fin(unit.radius, 1) + fin(target.radius, 0.5) + 0.3) : 6;
    thinkT -= dt;
    // chase / hold distance
    if (d > prefer + 0.3) {
      const [x, z] = dxz(unit, target); const l = Math.hypot(x, z) || 1;
      steer(unit, (x / l) * spd, (z / l) * spd, dt, 6);
    } else stop(dt, 6);
    faceTo(unit, target.pos.x, target.pos.z, dt, 5);
    if (thinkT > 0) return;
    thinkT = rnd(0.5, 1.0) * ph('think') * react;
    const t = now();
    // weighted choice
    const opts = [];
    if (!stSilenced) for (let i = 0; i < skills.length; i++) {
      if (skillPhase(i) > phase || cdUntil[i] > t) continue;
      const s = skills[i];
      const sit = situational(s, d);
      if (sit <= 0) continue;
      let w = fin(s.weight, 1) * sit * (d <= skillReach(s) ? 2.2 : 0.2);
      if (skillPhase(i) === phase && phase > 1) w *= 1.5;
      if (basicsOwed > 0) w *= 0.25;
      opts.push({ w, i });
    }
    if (d <= reach + 0.4 && atkCd <= 0) opts.push({ w: basicsOwed > 0 ? 4 : 1.4, i: -1 });
    if (!opts.length) return;
    let sum = 0; for (const o of opts) sum += o.w;
    let r = Math.random() * sum, ch = opts[0];
    for (const o of opts) { r -= o.w; if (r <= 0) { ch = o; break; } }
    if (ch.i < 0) {
      startWindup(hit, 0.45 * ph('wind'), 0.5 * ph('wind'));
      atkCd = rnd(0.9, 1.5) * ph('cd') / aggr;
      if (basicsOwed > 0) basicsOwed--;
    } else if (d <= skillReach(skills[ch.i]) * 1.15) {
      startSkill(ch.i, ph('wind') * 0.35 + 0.65); // telegraphs shorten a bit in later phases
    }
  }

  // ---- hero ----
  function teamSys() {
    if (ctx.team && typeof ctx.team.enemyAssist === 'function') return ctx.team;
    if (ctx.teamSys && typeof ctx.teamSys.enemyAssist === 'function') return ctx.teamSys;
    return null;
  }
  function tryAssist(d, dt) {
    if (unit.side !== 'enemy') return false;
    const tm = teamSys();
    if (!tm || !target) return false;
    const side = unit.side, t = now();
    if (sh.assistAt[side] == null) { sh.assistAt[side] = t + rnd(5, 8) * react; return false; }
    if (sh.assistAt[side] > t) return false;
    const low = unit.maxHp > 0 && unit.hp / unit.maxHp < 0.45;
    const opening = target.state === 'stun' || target.state === 'hit';
    if (!((low && d < 7) || (opening && d < 6) || (d < 8 && Math.random() < 0.3 * aggr * dt))) return false;
    const slot = sh.assistSlot[side] = ((sh.assistSlot[side] ?? 1) + 1) % 2;
    let res;
    try { res = tm.enemyAssist(slot, unit, target); } catch (e) { console.warn('[ai] enemyAssist', e); res = false; }
    sh.assistAt[side] = t + (res === false ? 3 : 14 / aggr);
    return res !== false;
  }
  function heroBrain(dt, spd, d) {
    const hd = unit.heroDef || def;
    const combo = hd.basic?.combo?.length ? hd.basic.combo : [def.attack || DEFAULT_HIT];
    const first = combo[0];
    const reach = hitReach(first);
    const ranged = !!first.proj || reach > 4;
    const t = now();
    dodgeCd -= dt; comboGapT -= dt; heroThink -= dt; heavyCd -= dt;
    // dodge when the opponent starts a skill nearby, or occasionally when low
    const ts = target.state;
    const lowHp = unit.maxHp > 0 && unit.hp / unit.maxHp < 0.35;
    if (dodgeCd <= 0 && ((ts === 'skill' && lastTgtState !== 'skill' && d < 7 && Math.random() < Math.min(0.95, 0.55 * DIFF.dodge[dI])) || (lowHp && d < 4 && Math.random() < 0.01))) {
      lastTgtState = ts;
      const [x, z] = dxz(unit, target); const l = Math.hypot(x, z) || 1;
      const side = Math.random() < 0.5 ? -1 : 1;
      let dx = (-z / l) * side - (x / l) * 0.5, dz = (x / l) * side - (z / l) * 0.5; const dl = Math.hypot(dx, dz) || 1; dx /= dl; dz /= dl;
      startDodge(dx, dz, spd);
      dodgeCd = rnd(3, 5);
      return;
    }
    lastTgtState = ts;
    if (tryGuard(d)) return;
    // skills (ult first), with a little hesitation so it feels human
    if (heroThink <= 0) {
      heroThink = rnd(0.2, 0.45) * react;
      if (!stSilenced) {
        const order = [3, 0, 1, 2];
        for (const i of order) {
          const s = skills[i]; if (!s || cdUntil[i] > t) continue;
          if ((s.type === 'heal' || s.type === 'shield') && !lowHp && Math.random() < 0.7) continue;
          if (d > skillReach(s) || Math.random() > Math.min(0.9, 0.55 * aggr)) continue;
          startSkill(i);
          if (unit.cds && Number.isFinite(unit.cds[i])) unit.cds[i] = fin(s.cd, 8);
          return;
        }
      }
    }
    // a blocking target gets a heavy attack (guard break)
    if (heavyHit && target.blocking && heavyCd <= 0 && d <= hitReach(heavyHit) + 0.3) {
      startWindup(heavyHit, 0.38, 0.55, 0);
      heavyCd = rnd(2.5, 4) / aggr; comboIdx = 0; comboGapT = 0.5;
      return;
    }
    // move: rangers kite, brawlers close in
    const want = ranged ? Math.max(3, reach * 0.7) : Math.max(1, reach * 0.75);
    if (ranged && d < want - 2) { const [x, z] = dxz(unit, target); const l = Math.hypot(x, z) || 1; steer(unit, (-x / l) * spd, (-z / l) * spd, dt, 8); }
    else if (d > want) {
      const [x, z] = dxz(unit, target); const l = Math.hypot(x, z) || 1;
      if (sh.dangers.length && dangerHere(0.8, unit.pos.x + (x / l) * 0.8, unit.pos.z + (z / l) * 0.8)) stop(dt, 10); // wait outside a telegraph
      else steer(unit, (x / l) * spd, (z / l) * spd, dt, 8);
    }
    else stop(dt, 10);
    faceTo(unit, target.pos.x, target.pos.z, dt, 14);
    // basic combo
    if (d <= reach + 0.2 && comboGapT <= 0) {
      if (comboIdx >= combo.length) comboIdx = 0;
      const h = combo[comboIdx];
      startWindup(h, 0, 0.38, comboIdx);
      unit.comboIdx = comboIdx;
      comboIdx++;
      if (comboIdx >= combo.length) { comboIdx = 0; comboGapT = rnd(0.7, 1.1) / aggr; }
      else comboGapT = 0.4;
    } else if (comboGapT < -0.8) comboIdx = 0; // combo resets after 0.8 s idle
  }

  function summonBrain(dt, spd, d) {
    const k = sKind;
    if (k === 'crystal') { stop(dt, 20); return; }
    if (k === 'turret') {
      stop(dt, 20);
      faceTo(unit, target.pos.x, target.pos.z, dt, 8);
      if (atkCd <= 0 && d <= 13) { startWindup(def.attack || DEFAULT_SHOT, 0.15, 0.2); atkCd = rnd(0.9, 1.2); }
      return;
    }
    if (k === 'drone') { rangedBrain(dt, spd, d, [4.5, 8], def.attack || DEFAULT_SHOT); return; }
    // wolf / clone: melee rushers
    const hit = (k === 'clone' && unit.heroDef?.basic?.combo?.[0]) || def.attack || { ...DEFAULT_HIT, anim: k === 'wolf' ? 'kick' : 'punch', sfx: k === 'wolf' ? 'slash' : 'hit' };
    const reach = hitReach(hit);
    if (d <= reach + 0.1 && atkCd <= 0) { startWindup(hit, 0.1, 0.35); atkCd = rnd(0.7, 1.0); return; }
    const [x, z] = dxz(unit, target); const l = Math.hypot(x, z) || 1;
    if (d > reach * 0.8) steer(unit, (x / l) * spd, (z / l) * spd, dt, 10); else stop(dt);
    faceTo(unit, target.pos.x, target.pos.z, dt, 14);
  }

  const hashU = String(keyOf(unit) ?? Math.random()).split('').reduce((a, c) => a + c.charCodeAt(0), 0);

  // ---------- main update ----------
  function update(dt) {
    dt = clamp(fin(dt, 0), 0, 0.1);
    clock += dt;
    think(dt);
    if (flyer) applyAlt();
    if (act?.kind !== 'guard' && unit.blocking) { unit.blocking = false; if (isAlive(unit) && unit.state !== 'stun') play(unit, 'idle'); }
  }

  let lastThinkT = -1;
  function think(dt) {
    const t = now();
    if (lastThinkT >= 0 && t - lastThinkT > 0.3 && act && (act.kind === 'windup' || act.kind === 'support' || act.kind === 'swoop_wind' || act.kind === 'windup_charge')) endAct();
    lastThinkT = t;
    const nd = diffIdx(ctx);
    if (nd !== dI) { dI = nd; react = DIFF.react[dI]; aggr = DIFF.aggr[dI]; }
    if (usesTokens) rotateFrame(t);
    else if (sh.frame !== t && sh.dangers.length) { for (let i = sh.dangers.length - 1; i >= 0; i--) if (sh.dangers[i].until < t) sh.dangers.splice(i, 1); }

    if (!isAlive(unit)) {
      if (!deadNoted) { deadNoted = true; sh.deaths[unit.side] = t; }
      if (act) endAct();
      releaseToken();
      unit.blocking = false;
      if (auraStop) { try { auraStop(); } catch (e) { /* ignore */ } auraStop = null; }
      unit.vel.x = 0; unit.vel.z = 0; unit.anim?.setMove?.(0);
      return;
    }
    deadNoted = false;
    atkCd -= dt; tokenCd -= dt; guardCd -= dt;
    // hp history (boss time_rewind)
    hpHistT -= dt;
    if (hpHistT <= 0) { hpHistT = 1; hpHist[hpHistI] = unit.maxHp > 0 ? unit.hp / unit.maxHp : 1; hpHistI = (hpHistI + 1) % hpHist.length; }

    // element statuses: stunned / frozen → nothing; silenced → no skills; spd → movement
    const mods = readStatus(ctx, unit);
    stStunned = mods.stunned; stSilenced = mods.silenced; unit.__stSpd = mods.spd;
    if (stStunned) {
      if (act) endAct();
      releaseToken();
      unit.blocking = false;
      unit.vel.x = 0; unit.vel.z = 0; unit.anim?.setMove?.(0);
      return;
    }

    // guarding survives hit reactions / externally set busy time (that's the point of a guard)
    if (act?.kind === 'guard') {
      if (!target || !isAlive(target)) endAct();
      else if (runGuard(dt)) { refreshToken(t); unit.anim?.setMove?.(0); return; }
    }

    // crowd control: stunned / staggered / externally busy (skills.js, knockback…)
    const st = unit.state;
    if (st === 'stun' || st === 'hit') {
      if (act?.kind === 'broken' && st === 'stun') { stop(dt, 10); if (t >= act.until) { act = null; unit.state = 'idle'; } unit.anim?.setMove?.(0); return; }
      if (act) { if (act.kind === 'windup' || act.kind === 'windup_charge' || act.kind === 'tele' || act.kind === 'support' || act.kind === 'swoop_wind' || act.kind === 'swoop') endAct(); else act = null; }
      if (st === 'stun') { stunT += dt; unit.vel.x = 0; unit.vel.z = 0; releaseToken(); } // stunned units free their slot
      else { refreshToken(t); unit.vel.x *= Math.max(0, 1 - 6 * dt); unit.vel.z *= Math.max(0, 1 - 6 * dt); }
      unit.anim?.setMove?.(0);
      return;
    }
    stunT = 0;
    if (fin(unit.busyUntil, -1) > t && unit.busyUntil !== myBusy) {
      refreshToken(t);
      if (act && act.kind !== 'dash') { if (act.tint) tint(unit, null); act = null; }
      if (act?.kind !== 'dash') {
        // a skill in progress owns movement; otherwise bleed off velocity (knockback, hit reactions)
        if (unit.state !== 'skill') { unit.vel.x *= Math.max(0, 1 - 6 * dt); unit.vel.z *= Math.max(0, 1 - 6 * dt); }
        unit.anim?.setMove?.(0); return;
      }
    }

    // targeting (a taunt overrides immediately)
    retargetT -= dt;
    const forced = unit.tauntedBy ? forcedTarget() : null;
    if (forced && forced !== target) { releaseToken(); target = forced; unit.target = target; retargetT = rnd(0.4, 0.7); }
    else if (!target || !isAlive(target) || !isVisible(target) || retargetT <= 0) {
      const nt = pickTarget();
      if (nt !== target) { releaseToken(); target = nt; }
      unit.target = target; // skills.js aims basicHit/castSkill at unit.target
      retargetT = rnd(0.4, 0.7);
    }
    const spd = effSpd(ctx, unit, t) * (brain === 'boss' ? (phaseSpd !== 1 ? phaseSpd : ph('spd')) : 1);
    if (!target) {
      if (act) runAct(dt); else stop(dt);
      if (!act && (unit.state === 'move' || unit.state === 'attack')) unit.state = 'idle';
      setMove(unit, spd);
      return;
    }
    const d = dist(unit, target);
    updateToken(t, d);
    if (usesTokens) registerSlot();
    // enemy hero teams call in benched heroes (independent of what the active hero is doing)
    if (brain === 'hero' && unit.side === 'enemy') tryAssist(d, dt);

    // charger wind-up → dash
    if (act?.kind === 'windup_charge') {
      stop(dt, 14); faceTo(unit, target.pos.x, target.pos.z, dt, 10);
      if (t >= act.until) {
        const [x, z] = dxz(unit, target); const l = Math.hypot(x, z) || 1;
        act = { kind: 'dash', dx: x / l, dz: z / l, speed: Math.max(spd, 3) * 2.6, until: t + 0.9, steerUntil: t + 0.25, tint: true };
        play(unit, 'skill_dash'); ctx.audio?.play?.('dash');
        setBusy(t + 1.2);
      }
      setMove(unit, spd);
      return;
    }
    // a guard may cut an attack's recovery short
    if (guardCapable && act?.kind === 'recover' && act.i === undefined) { const save = act; act = null; if (!tryGuard(d)) act = save; else if (save.tint) tint(unit, null); }
    // heroes (enemy arena teams and ally NPCs) get out of hostile telegraphs first
    if (brain === 'hero' && sh.dangers.length && avoidDanger(dt, spd)) { setMove(unit, spd); return; }
    if (runAct(dt)) { setMove(unit, spd); return; }
    if (unit.state === 'attack' || unit.state === 'skill' || unit.state === 'dodge' || unit.state === 'block') unit.state = 'idle';

    switch (brain) {
      case 'melee': meleeBrain(dt, spd, d); break;
      case 'ranged': rangedBrain(dt, spd, d); break;
      case 'charger': chargerBrain(dt, spd, d); break;
      case 'boss': bossBrain(dt, spd, d); break;
      case 'hero': heroBrain(dt, spd, d); break;
      case 'summon': summonBrain(dt, spd, d); break;
      case 'support': supportBrain(dt, spd, d); break;
      default: meleeBrain(dt, spd, d);
    }
    if (!act) {
      const moving = Math.hypot(unit.vel.x, unit.vel.z) > 0.3;
      if (unit.state === 'idle' || unit.state === 'move') unit.state = moving ? 'move' : 'idle';
    }
    setMove(unit, spd);
  }

  /** Battle hook: called when this unit takes a hit. info.heavy / info.kind === 'heavy' / info.guardBreak breaks a guard. */
  function onHit(src, info) {
    if (!unit.blocking && act?.kind !== 'guard') return;
    if (info && (info.heavy || info.kind === 'heavy' || info.guardBreak)) breakGuard();
  }

  return {
    update,
    onHit,
    breakGuard() { if (act?.kind === 'guard' || unit.blocking) breakGuard(); },
    dispose() { if (auraStop) { try { auraStop(); } catch (e) { /* ignore */ } auraStop = null; } releaseToken(); unit.blocking = false; },
    get hasToken() { return hasToken && !!target && !!sh.tokens.get(keyOf(target))?.has(keyOf(unit)); },
    get phase() { return phase; },
    get mode() { return act?.kind || 'free'; },
    get brain() { return brain; },
    get role() { return role; },
    get flying() { return flyer; },
    get blocking() { return !!unit.blocking; },
    get difficulty() { return dI + 1; },
    get target() { return target; },
    get slot() { return target ? slotAngle() : null; },
  };
}
