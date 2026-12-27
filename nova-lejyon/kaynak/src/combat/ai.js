// NOVA LEJYON — combat AI.
// createAI(unit, ctx, deps?) → { update(dt), hasToken, phase, mode }
//
// Behaviours (picked from unit.kind / unit.def.ai):
//   melee   : approach, spread on a ring around the target (surround slots), wind-up telegraph pose then hit.
//   ranged  : keep 7-11 m from the target, strafe, aim & shoot.
//   charger : (drones) wind up, dash at the target, explode (castSkill of an aoe) and self-destruct.
//   boss    : phase machine (1 → 2 at 60 % hp → 3 at 30 % hp), telegraphs every skill via ctx.telegraph and waits
//             for it, faster each phase, unlocks skills by phase, mixes in basic attacks.
//   hero    : enemy heroes in arena fight like a player (combo, skills 0-2, ult, dodge).
//   summon  : wolves/clones melee, turrets stationary ranged, drones hovering ranged, crystals stationary taunt.
// Attack-token system: at most MAX_TOKENS minions/elites engage one target at a time, the rest circle and wait.
// Units only steer through unit.vel (battle.js integrates position/separation) and unit.facing.
import * as SK from './skills.js';

const MAX_TOKENS = 3;
const TAU = Math.PI * 2;
const TARGET_TYPES = new Set(['leap', 'storm', 'zone', 'barrage', 'vortex', 'teleport']);
const SUPPORT_TYPES = new Set(['buff', 'heal', 'shield', 'summon', 'transform']);

// ---------- shared per-battle state (tokens + surround slots) ----------
const SHARED = new WeakMap();
function shared(ctx) {
  let s = SHARED.get(ctx);
  if (!s) { s = { frame: undefined, groups: new Map(), tokens: new Map(), slots: new Map() }; SHARED.set(ctx, s); }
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
  return Math.max(0, s * m);
}

/** Smoothly steer velocity toward (vx, vz). */
function steer(u, vx, vz, dt, sharp = 10) {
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
    default: return SUPPORT_TYPES.has(sk.type) ? 18 : fin(tg.length ?? tg.radius ?? p.range ?? p.radius, 6);
  }
}
function hitReach(hit) { return fin(hit?.range, 1.8); }

const DEFAULT_HIT = { dmg: 1, range: 1.8, arc: 90, anim: 'punch', sfx: 'hit', fx: 'physical' };
const DEFAULT_SHOT = { dmg: 0.9, range: 11, arc: 20, anim: 'shoot', sfx: 'shoot', fx: 'energy', proj: { speed: 16, color: '#ff4466', size: 0.25, kind: 'bolt' } };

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
  const usesTokens = unit.side === 'enemy' && (brain === 'melee' || brain === 'ranged' || brain === 'charger');

  // summon sub-type
  const sKind = brain === 'summon' ? (def.summon || def.unitKind || def.type || (['wolf', 'turret', 'drone', 'clone', 'crystal'].includes(def.kind) ? def.kind : null) || def.ai || 'wolf') : null;
  if (sKind === 'crystal') unit.taunt = true;

  // ---- per-unit state ----
  let target = null, retargetT = 0;
  let act = null;           // current own action {kind, until, ...}
  let myBusy = -1;          // busyUntil value we set ourselves
  let atkCd = rnd(0.3, 1.2);
  let hasToken = false, tokenCd = rnd(0, 1.5), tokenHits = 0, tokenMax = 2 + (Math.random() < 0.5 ? 1 : 0);
  let strafeDir = Math.random() < 0.5 ? -1 : 1, strafeT = rnd(1.2, 2.6);
  let stunT = 0;
  // boss
  let phase = 1, thinkT = rnd(0.8, 1.4), basicsOwed = 0, auraStop = null;
  const skills = (unit.skillDefs || def.skills || unit.heroDef?.skills || []).filter(Boolean);
  const cdUntil = skills.map((s, i) => brain === 'hero' ? rnd(1, 4) + (s.ult ? 9 : 0) : rnd(1.5, 4) + i * 1.5);
  // hero
  let comboIdx = 0, comboGapT = 0, dodgeCd = rnd(2, 4), lastTgtState = null, heroThink = 0;

  const t0 = now();
  for (let i = 0; i < cdUntil.length; i++) cdUntil[i] += t0;

  function setBusy(until) { myBusy = until; unit.busyUntil = until; }
  function endAct() {
    if (act?.tint) tint(unit, null);
    act = null;
    if (unit.state === 'attack' || unit.state === 'skill' || unit.state === 'dodge') unit.state = 'idle';
  }

  // ---------- targeting ----------
  function pickTarget() {
    const foes = (ctx.enemiesOf?.(unit) || (ctx.units || []).filter((u) => u.side !== unit.side)).filter((u) => isAlive(u) && isVisible(u));
    if (!foes.length) return null;
    let best = null, bd = Infinity;
    // taunting units nearby win
    for (const f of foes) if (f.taunt) { const d = dist(unit, f); if (d < 10 && d < bd) { bd = d; best = f; } }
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
    hasToken = false; tokenHits = 0; tokenCd = rnd(1.2, 2.6); tokenMax = 2 + (Math.random() < 0.5 ? 1 : 0);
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
    if (!hasToken && tokenCd <= 0 && d < want && m.size < MAX_TOKENS) {
      m.set(me, { u: unit, t }); hasToken = true; tokenHits = 0;
    }
  }

  // ---------- surround slots ----------
  function rotateFrame(t) {
    if (sh.frame === t) return;
    sh.frame = t;
    sh.slots.clear();
    for (const [k, g] of sh.groups) {
      const members = g.next; g.next = [];
      if (!members.length) { sh.groups.delete(k); continue; }
      const tp = g.target.pos;
      // Persistent ordering: each unit keeps its ring index while it stays in the group, so slots are stable
      // (recomputing from current angles is degenerate when units arrive clumped together).
      const assign = (ring, list, drift) => {
        const keep = new Set(list);
        ring.order = ring.order.filter((u) => keep.has(u));
        for (const u of list) if (!ring.order.includes(u)) {
          if (!ring.order.length) ring.base = Math.atan2(u.pos.x - tp.x, u.pos.z - tp.z);
          ring.order.push(u);
        }
        const n = ring.order.length; if (!n) return;
        ring.base = wrapAng(ring.base + drift);
        ring.order.forEach((u, i) => sh.slots.set(keyOf(u), ring.base + i * TAU / n));
      };
      const dtF = clamp(fin(t - fin(g.lastT, t)), 0, 0.1); g.lastT = t;
      assign(g.hold, members.filter((m) => m.__aiTok), 0);
      assign(g.wait, members.filter((m) => !m.__aiTok), 0.15 * dtF);
    }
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
    act = { kind: 'windup', hit, comboI, hitAt: t + windup, until: t + windup + recover, tint: windup > 0.2 };
    unit.state = 'attack';
    setBusy(act.until);
    if (windup > 0.05) { play(unit, 'skill_charge', { speed: 1.6 }); if (act.tint) tint(unit, '#ff5a3a'); }
  }
  function doHit(hit, comboI) {
    if (target) faceNow(unit, target.pos.x, target.pos.z);
    try { basicHit(ctx, unit, hit, comboI); } catch (e) { console.warn('[ai] basicHit', e); }
  }
  /** Telegraph (awaited) then cast a skill. */
  function startSkill(i, castDelayMult = 1) {
    const sk = skills[i]; const t = now();
    const tg = sk.telegraph;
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
    const teleTime = tg ? fin(tg.time, 0.9) * castDelayMult : 0;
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
    }
    cdUntil[i] = t + fin(sk.cd, 8) * (brain === 'boss' ? PH.cd[phase - 1] : 1) + (brain === 'hero' ? rnd(0.5, 2.5) : 0);
  }
  function fireSkill() {
    const sk = skills[act.i];
    tint(unit, null); act.tint = false;
    faceNow(unit, unit.pos.x + act.dir.x, unit.pos.z + act.dir.z);
    let ok = false;
    const busyBefore = unit.busyUntil;
    try { ok = castSkill(ctx, unit, sk) !== false; } catch (e) { console.warn('[ai] castSkill', e); }
    if (!ok) cdUntil[act.i] = now() + 1.2;
    const t = now();
    if (ok && unit.busyUntil !== busyBefore && fin(unit.busyUntil, -1) > t) {
      act = null; // skills.js owns the unit (anim, movement, state) until its busyUntil passes
    } else {
      act.kind = 'recover'; act.until = t + (brain === 'boss' ? 0.9 * PH.wind[phase - 1] : 0.6);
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
        doHit(act.hit, act.comboI);
        if (hasToken) tokenHits++;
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
    } else if (act.kind === 'recover' || act.kind === 'roar') {
      stop(dt, 8);
    }
    if (act && t >= act.until) endAct();
    return !!act;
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
    const hit = def.attack || DEFAULT_HIT;
    const reach = hitReach(hit);
    const tr = fin(target.radius, 0.5) + fin(unit.radius, 0.5);
    if (hasToken) {
      const engage = Math.max(tr + 0.2, reach * 0.8);
      if (d <= reach + 0.15 && atkCd <= 0) {
        const elite = unit.kind === 'elite';
        startWindup(hit, elite ? 0.45 : 0.35, elite ? 0.55 : 0.45);
        atkCd = rnd(1.0, 1.8) * (elite ? 0.85 : 1);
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
    const [lo, hi] = hasToken || !usesTokens ? holdDist : [holdDist[1] - 0.5, holdDist[1] + 2.5];
    strafeT -= dt; if (strafeT <= 0) { strafeDir = -strafeDir; strafeT = rnd(1.3, 2.8); }
    const [x, z] = dxz(unit, target); const l = Math.hypot(x, z) || 1; const nx = x / l, nz = z / l;
    let radial = 0;
    if (d < lo) radial = -1; else if (d > hi) radial = 1; else radial = (d - (lo + hi) / 2) / (hi - lo) * 0.6;
    const tang = 0.55 * strafeDir;
    // slot spread: nudge tangentially toward own slot angle so shooters don't line up
    let slotPush = 0;
    if (usesTokens) { const cur = Math.atan2(-x, -z); slotPush = clamp(wrapAng(slotAngle() - cur), -1, 1) * 0.5; }
    let vx = nx * radial + (-nz) * (tang + slotPush), vz = nz * radial + nx * (tang + slotPush);
    const vl = Math.hypot(vx, vz); if (vl > 1) { vx /= vl; vz /= vl; }
    steer(unit, vx * spd * 0.8, vz * spd * 0.8, dt, 6);
    faceTo(unit, target.pos.x, target.pos.z, dt);
    const reach = Math.max(hitReach(hit), hi + 1);
    if ((hasToken || !usesTokens) && atkCd <= 0 && d <= reach) {
      startWindup(hit, unit.kind === 'elite' ? 0.45 : 0.35, 0.35);
      atkCd = rnd(1.6, 2.6);
    }
  }

  function chargerBrain(dt, spd, d) {
    if (hasToken && atkCd <= 0 && d < 8) {
      const t = now();
      // wind-up: hover back, glow; then dash
      act = { kind: 'windup_charge', until: t + 0.55, tint: true };
      tint(unit, '#ffb030'); play(unit, 'skill_charge', { speed: 1.5 }); unit.state = 'attack';
      setBusy(t + 2);
      return;
    }
    if (hasToken) moveRing(slotAngle(), 5, spd, dt);
    else moveRing(slotAngle(), 7.5, spd * 0.7, dt);
    faceTo(unit, target.pos.x, target.pos.z, dt);
  }

  const PH = { spd: [1, 1.15, 1.3], cd: [1, 0.8, 0.65], wind: [1, 0.85, 0.7], think: [1, 0.75, 0.55] };
  function skillPhase(i) {
    const s = skills[i];
    if (Number.isFinite(s.phase)) return s.phase;
    if (skills.length <= 2) return 1;
    return i < 2 ? 1 : i === 2 ? 2 : 3;
  }
  function checkPhase() {
    const f = unit.maxHp > 0 ? unit.hp / unit.maxHp : 1;
    const want = f <= 0.3 ? 3 : f <= 0.6 ? 2 : 1;
    if (want <= phase) return false;
    phase = want;
    const t = now();
    const name = def.name || 'Boss';
    try {
      if (ctx.hud?.bigText) ctx.hud.bigText(phase === 3 ? 'SON ÖFKE!' : 'ÖFKE MODU!', `${name} güçleniyor — Aşama ${phase}`);
      const p = unit.pos; ctx.fx?.text?.(vec(ctx, p.x, fin(unit.rig?.height, 3) + 0.6, p.z), phase === 3 ? 'SON ÖFKE!' : 'ÖFKE!', '#ff3b3b');
      ctx.audio?.play?.('roar');
      ctx.shake?.(0.5);
      ctx.addBuff?.(unit, { id: 'enrage', stat: 'atk', value: 0.12 * (phase - 1), time: 9999 });
      if (phase === 3 && !auraStop) auraStop = ctx.fx?.aura?.(unit, '#ff2a2a') || null;
    } catch (e) { console.warn('[ai] enrage', e); }
    play(unit, 'skill_roar');
    act = { kind: 'roar', until: t + 1.3 };
    unit.state = 'skill';
    setBusy(act.until);
    // newly unlocked skills come soon
    for (let i = 0; i < skills.length; i++) if (skillPhase(i) === phase) cdUntil[i] = Math.min(cdUntil[i], t + 1.6);
    thinkT = 1.4;
    return true;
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
    thinkT = rnd(0.5, 1.0) * PH.think[phase - 1];
    const t = now();
    // weighted choice
    const opts = [];
    for (let i = 0; i < skills.length; i++) {
      if (skillPhase(i) > phase || cdUntil[i] > t) continue;
      const s = skills[i];
      if (s.type === 'heal' && unit.hp / unit.maxHp > 0.7) continue;
      let w = fin(s.weight, 1) * (d <= skillReach(s) ? 2.2 : 0.2);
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
      startWindup(hit, 0.45 * PH.wind[phase - 1], 0.5 * PH.wind[phase - 1]);
      atkCd = rnd(0.9, 1.5) * PH.cd[phase - 1];
      if (basicsOwed > 0) basicsOwed--;
    } else if (d <= skillReach(skills[ch.i]) * 1.15) {
      startSkill(ch.i, PH.wind[phase - 1] * 0.35 + 0.65); // telegraphs shorten a bit in later phases
    }
  }

  function heroBrain(dt, spd, d) {
    const hd = unit.heroDef || def;
    const combo = hd.basic?.combo?.length ? hd.basic.combo : [def.attack || DEFAULT_HIT];
    const first = combo[0];
    const reach = hitReach(first);
    const ranged = !!first.proj || reach > 4;
    const t = now();
    dodgeCd -= dt; comboGapT -= dt; heroThink -= dt;
    // dodge when the opponent starts a skill nearby, or occasionally when low
    const ts = target.state;
    const lowHp = unit.maxHp > 0 && unit.hp / unit.maxHp < 0.35;
    if (dodgeCd <= 0 && ((ts === 'skill' && lastTgtState !== 'skill' && d < 7 && Math.random() < 0.55) || (lowHp && d < 4 && Math.random() < 0.01))) {
      lastTgtState = ts;
      const [x, z] = dxz(unit, target); const l = Math.hypot(x, z) || 1;
      const side = Math.random() < 0.5 ? -1 : 1;
      let dx = (-z / l) * side - (x / l) * 0.5, dz = (x / l) * side - (z / l) * 0.5; const dl = Math.hypot(dx, dz) || 1; dx /= dl; dz /= dl;
      if (typeof ctx.dodge === 'function') { ctx.dodge(unit, vec(ctx, dx, 0, dz)); }
      else {
        act = { kind: 'dodge', until: t + 0.3, dx, dz, speed: Math.max(spd, 5) * 2.6 };
        unit.state = 'dodge'; unit.invulnUntil = t + 0.35; setBusy(act.until); play(unit, 'dodge');
        ctx.audio?.play?.('dash');
      }
      dodgeCd = rnd(3, 5);
      return;
    }
    lastTgtState = ts;
    // skills (ult first), with a little hesitation so it feels human
    if (heroThink <= 0) {
      heroThink = rnd(0.2, 0.45);
      const order = [3, 0, 1, 2];
      for (const i of order) {
        const s = skills[i]; if (!s || cdUntil[i] > t) continue;
        if ((s.type === 'heal' || s.type === 'shield') && !lowHp && Math.random() < 0.7) continue;
        if (d > skillReach(s) || Math.random() > 0.55) continue;
        startSkill(i);
        if (unit.cds && Number.isFinite(unit.cds[i])) unit.cds[i] = fin(s.cd, 8);
        return;
      }
    }
    // move: rangers kite, brawlers close in
    const want = ranged ? Math.max(3, reach * 0.7) : Math.max(1, reach * 0.75);
    if (ranged && d < want - 2) { const [x, z] = dxz(unit, target); const l = Math.hypot(x, z) || 1; steer(unit, (-x / l) * spd, (-z / l) * spd, dt, 8); }
    else if (d > want) { const [x, z] = dxz(unit, target); const l = Math.hypot(x, z) || 1; steer(unit, (x / l) * spd, (z / l) * spd, dt, 8); }
    else stop(dt, 10);
    faceTo(unit, target.pos.x, target.pos.z, dt, 14);
    // basic combo
    if (d <= reach + 0.2 && comboGapT <= 0) {
      if (comboIdx >= combo.length) comboIdx = 0;
      const h = combo[comboIdx];
      startWindup(h, 0, 0.38, comboIdx);
      unit.comboIdx = comboIdx;
      comboIdx++;
      if (comboIdx >= combo.length) { comboIdx = 0; comboGapT = rnd(0.7, 1.1); }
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
    const t = now();
    if (usesTokens) rotateFrame(t);

    if (!isAlive(unit)) {
      if (act) endAct();
      releaseToken();
      if (auraStop) { try { auraStop(); } catch (e) { /* ignore */ } auraStop = null; }
      unit.vel.x = 0; unit.vel.z = 0; unit.anim?.setMove?.(0);
      return;
    }
    atkCd -= dt; tokenCd -= dt;

    // crowd control: stunned / staggered / externally busy (skills.js, knockback…)
    const st = unit.state;
    if (st === 'stun' || st === 'hit') {
      if (act) { if (act.kind === 'windup' || act.kind === 'windup_charge' || act.kind === 'tele') endAct(); else act = null; }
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

    // targeting
    retargetT -= dt;
    if (!target || !isAlive(target) || !isVisible(target) || retargetT <= 0) {
      const nt = pickTarget();
      if (nt !== target) { releaseToken(); target = nt; }
      unit.target = target; // skills.js aims basicHit/castSkill at unit.target
      retargetT = rnd(0.4, 0.7);
    }
    const spd = effSpd(ctx, unit, t) * (brain === 'boss' ? PH.spd[phase - 1] : 1);
    if (!target) {
      if (act) runAct(dt); else stop(dt);
      if (!act && (unit.state === 'move' || unit.state === 'attack')) unit.state = 'idle';
      setMove(unit, spd);
      return;
    }
    const d = dist(unit, target);
    updateToken(t, d);
    if (usesTokens) registerSlot();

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
    if (runAct(dt)) { setMove(unit, spd); return; }
    if (unit.state === 'attack' || unit.state === 'skill' || unit.state === 'dodge') unit.state = 'idle';

    switch (brain) {
      case 'melee': meleeBrain(dt, spd, d); break;
      case 'ranged': rangedBrain(dt, spd, d); break;
      case 'charger': chargerBrain(dt, spd, d); break;
      case 'boss': bossBrain(dt, spd, d); break;
      case 'hero': heroBrain(dt, spd, d); break;
      case 'summon': summonBrain(dt, spd, d); break;
      default: meleeBrain(dt, spd, d);
    }
    if (!act) {
      const moving = Math.hypot(unit.vel.x, unit.vel.z) > 0.3;
      if (unit.state === 'idle' || unit.state === 'move') unit.state = moving ? 'move' : 'idle';
    }
    setMove(unit, spd);
  }

  return {
    update,
    get hasToken() { return hasToken && !!target && !!sh.tokens.get(keyOf(target))?.has(keyOf(unit)); },
    get phase() { return phase; },
    get mode() { return act?.kind || 'free'; },
    get brain() { return brain; },
    get target() { return target; },
    get slot() { return target ? slotAngle() : null; },
  };
}
