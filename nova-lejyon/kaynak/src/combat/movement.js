// src/combat/movement.js — vertical movement for battle units (owner: movement, CONTRACT_V2 §6)
//
// createMover(unit, ctx, opts?) → Mover
//   Mover = {
//     update(dt, input?: { move:{x,y}, jump, fly, dash, up, down, dashDir?:{x,z} }),   // jump/fly/dash = pressed this frame
//     jump() → bool, airDash(dir?: {x,z}|{x,y}|radians) → bool, setFly(on, force?) → bool, toggleFly() → bool,
//     launch(height) → bool (knock-up / juggle), juggle(pop?) → bool, knockdown(lie?) → bool, airHang(sec = 0.6),
//     slam() → bool (fast-fall into a heavy landing), reset(), dispose(),
//     grounded, airborne, state:'ground'|'air'|'fly'|'down', y (height above ground), vy, altitude (fly target),
//     speedMul (xz speed multiplier battle should apply: fly ×1.25, down 0), canAct, launched, getUp (bool),
//     dashVel:{x,z} (world-space air-dash impulse in m/s; battle adds it to xz movement, decays to 0 in 0.2 s),
//     jumps, maxJumps, onLand: null|fn(info:{impact, heavy, launched}) }
// groundY(ctx, x, z) → ground height (0 unless ctx.arena.heightAt(x, z) gives a finite number)
//
// The mover only owns the Y axis: it writes unit.pos.y = groundY + y. XZ stays with battle.js (arena bounds etc.).
// No allocation per frame, no DOM, no three.js import (Node-safe).

export const GRAVITY = 26;
export const JUMP_V = 9.5;
export const DOUBLE_JUMP_V = 9.0;
export const HANG_MUL = 0.25;          // gravity multiplier while air-hanging
export const HANG_TIME = 0.6;          // seconds of air hang after an air hit
export const FLY_MIN = 2.5, FLY_MAX = 6, FLY_START = 3.5;
export const FLY_CLIMB = 3.2;          // m/s altitude change with up/down input
export const FLY_SPEED_MUL = 1.25;
export const GETUP_TIME = 0.8;         // invulnerable get-up after a knockdown
export const LIE_TIME = 0.45;          // time spent lying before the get-up starts
export const HEAVY_IMPACT = 15;        // m/s downward speed that counts as a heavy landing (~4.3 m fall)
export const AIR_CEIL = 9.5;          // hard ceiling for jumps/juggles (keeps units in camera)
export const DASH_SPEED = 17, DASH_TIME = 0.2;

const fin = (v, d = 0) => (typeof v === 'number' && Number.isFinite(v) ? v : d);
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);

export function groundY(ctx, x, z) {
  const f = ctx?.arena?.heightAt;
  if (typeof f !== 'function') return 0;
  try { return fin(f.call(ctx.arena, fin(x), fin(z)), 0); } catch (e) { return 0; }
}

function hasTrait(unit, id) {
  const h = unit?.heroDef || unit?.def;
  if (h?.trait === id) return true;
  const list = unit?.traits || h?.traits;
  if (Array.isArray(list)) for (const t of list) if (t === id || t?.id === id) return true;
  return false;
}

// play a clip only if the animator really has it (v1 animator maps unknown names to attacks), else fall back
function clipOk(anim, name) {
  if (!anim || !name) return false;
  if (typeof anim.has === 'function') { try { return !!anim.has(name); } catch (e) { return false; } }
  const c = anim.clips;
  if (Array.isArray(c)) return c.includes(name);
  if (c && typeof c === 'object') return name in c;
  return false;
}

export function createMover(unit, ctx, opts = {}) {
  unit = unit || {};
  ctx = ctx || {};
  opts = opts || {};
  const move = unit.heroDef?.move || unit.def?.move || {};
  const canFly = !!(opts.fly ?? move.fly);
  const canAirDash = !!(opts.airDash ?? move.airDash);
  const maxJumps = opts.maxJumps ?? ((canAirDash || hasTrait(unit, 'cift_ziplama_sok')) ? 2 : 1);
  const shockTrait = hasTrait(unit, 'cift_ziplama_sok');

  let clock = 0;
  let state = 'ground';
  let y = 0, vy = 0;
  let jumps = 0;               // jumps used this airtime
  let coyote = 0, jumpBuf = 0;
  let hang = 0;
  let altitude = FLY_START, bobT = Math.random() * 6.28;
  let launched = false, bounced = false;
  let downT = 0, lieT = LIE_TIME, getUp = false;
  let dashT = 0, dashesLeft = 1, dashCd = 0;
  let slamming = false;
  let lastClip = '';
  let stopTrail = null, stopDashTrail = null, dashTrailT = 0;
  const dashVel = { x: 0, z: 0 };
  const _dir = { x: 0, z: 0 };

  const now = () => fin(ctx.time, clock);
  const busy = () => {
    const t = now();
    if (fin(unit.busyUntil) > t) return true;
    try { return !!unit.anim?.isBusy?.(); } catch (e) { return false; }
  };
  const stunned = () => fin(unit.stunUntil) > now() || unit.state === 'stun';

  function play(name, fallback, force) {
    const a = unit.anim;
    if (!a || typeof a.play !== 'function') return;
    if (!force && busy()) return;
    const n = clipOk(a, name) ? name : fallback;
    if (!n || (n === lastClip && !force)) return;
    lastClip = n;
    try { a.play(n); } catch (e) { /* animator missing clip */ }
  }

  function sfx(ev) { try { ctx.audio?.hero?.(unit.heroDef || unit, ev, { unit }); } catch (e) { /* audio optional */ } }

  function root() { return unit.rig?.root || (unit.pos ? unit : null); }   // fx.trail takes object3D | unit

  function startTrail() {
    if (stopTrail || !ctx.fx?.trail) return;
    const r = root(); if (!r) return;
    try { stopTrail = ctx.fx.trail(r, { color: unit.color || '#bff6ff', life: 0.35, width: 0.35 }) || null; } catch (e) { stopTrail = null; }
  }
  function endTrail() { if (stopTrail) { try { stopTrail(); } catch (e) {} stopTrail = null; } }

  function ring(radius, color, life = 0.5) {
    const p = unit.pos; if (!p || !ctx.fx?.ring) return;
    try { ctx.fx.ring(p, { color: color || unit.color || '#ffffff', radius, life, thickness: Math.max(0.12, radius * 0.08) }); } catch (e) {}
  }
  function shake(a) { try { ctx.shake?.(a); } catch (e) {} }

  function leaveGround() {
    if (state === 'ground') state = 'air';
    coyote = 0;
  }

  function doJump(v) {
    vy = v; hang = 0; slamming = false;
    jumps++;
    leaveGround();
    play('air_idle', 'idle', true);
    sfx('jump');
  }

  function jump() {
    if (state === 'down' || state === 'fly' || stunned() || unit.alive === false) return false;
    if (state === 'ground' || coyote > 0) {
      jumps = 0; doJump(JUMP_V); return true;
    }
    if (state === 'air' && !launched && jumps < maxJumps) {
      if (jumps === 0) jumps = 1;           // walked off a ledge: first air jump counts as the double
      if (jumps >= maxJumps) return false;
      doJump(DOUBLE_JUMP_V);
      if (shockTrait) { ring(2.2, unit.color, 0.4); shake(0.12); }
      else ring(0.9, '#ffffff', 0.25);
      return true;
    }
    jumpBuf = 0.12;
    return false;
  }

  function resolveDir(dir) {
    if (typeof dir === 'number' && Number.isFinite(dir)) { _dir.x = Math.sin(dir); _dir.z = Math.cos(dir); }
    else if (dir && typeof dir === 'object') {
      _dir.x = fin(dir.x); _dir.z = fin(dir.z, fin(dir.y));
    } else { _dir.x = 0; _dir.z = 0; }
    let l = Math.hypot(_dir.x, _dir.z);
    if (l < 1e-4) { const f = fin(unit.facing, fin(unit.rig?.root?.rotation?.y)); _dir.x = Math.sin(f); _dir.z = Math.cos(f); l = 1; }
    _dir.x /= l; _dir.z /= l;
    return _dir;
  }

  function airDash(dir) {
    if (state === 'ground' || state === 'down' || stunned() || unit.alive === false || launched) return false;
    if (state === 'fly') { if (dashCd > 0) return false; dashCd = 0.5; }
    else { if (!canAirDash || dashesLeft <= 0) return false; dashesLeft--; }
    const d = resolveDir(dir);
    dashVel.x = d.x * DASH_SPEED; dashVel.z = d.z * DASH_SPEED;
    dashT = DASH_TIME;
    if (state === 'air') { vy = Math.max(vy, 1.2); hang = Math.max(hang, 0.3); }
    if (!stopDashTrail && ctx.fx?.trail && root()) {
      try { stopDashTrail = ctx.fx.trail(root(), { color: unit.color || '#ffffff', life: 0.22, width: 0.5 }) || null; } catch (e) {}
      dashTrailT = DASH_TIME + 0.05;
    }
    sfx('jump');
    return true;
  }

  function setFly(on, force) {
    on = !!on;
    if (on) {
      if (!(canFly || force) || state === 'down' || unit.alive === false) return false;
      if (state === 'fly') return true;
      state = 'fly'; launched = false; slamming = false; hang = 0;
      altitude = clamp(Math.max(FLY_START, y + 0.5), FLY_MIN, FLY_MAX);
      if (vy < 0) vy *= 0.3;
      startTrail();
      play('fly_idle', 'idle', true);
      return true;
    }
    if (state !== 'fly') return true;
    state = y > 0.001 ? 'air' : 'ground';
    jumps = maxJumps;      // no free double jump right after leaving flight
    dashesLeft = canAirDash ? 1 : 0;
    endTrail();
    play(state === 'air' ? 'fall' : 'idle', 'idle', true);
    return true;
  }

  function launch(height) {
    if (unit.alive === false && state === 'ground') return false;
    if (fin(unit.invulnUntil) > now() && state === 'down') return false;  // can't relaunch while getting up
    const h = clamp(Math.min(fin(height, 2.5), AIR_CEIL - 0.5 - (state === 'air' ? y : 0)), 0.3, 9);
    if (state === 'fly') { endTrail(); }
    const v = Math.sqrt(2 * GRAVITY * h);
    vy = launched && state === 'air' ? Math.max(vy, v * 0.75) : Math.max(vy, v);
    state = 'air'; launched = true; bounced = false; slamming = false; hang = 0;
    getUp = false; downT = 0;
    play('fall', 'hit', true);
    return true;
  }

  function juggle(pop = 3) {
    if (state !== 'air') return false;
    vy = Math.max(vy, fin(pop, 3));
    hang = Math.max(hang, HANG_TIME * 0.5);
    return true;
  }

  function airHang(sec = HANG_TIME) {
    if (state !== 'air') return false;
    hang = Math.max(hang, clamp(fin(sec, HANG_TIME), 0, 3));
    if (vy < 0) vy = 0;
    return true;
  }

  function slam() {
    if (state === 'ground' || state === 'down' || launched) return false;
    if (state === 'fly') { endTrail(); state = 'air'; }
    vy = Math.min(vy, -22); hang = 0; slamming = true;
    play('fall', 'idle', true);
    return true;
  }

  function knockdown(lie = LIE_TIME) {
    if (unit.alive === false) { state = 'ground'; y = 0; vy = 0; launched = false; return false; }
    endTrail();
    state = 'down'; y = 0; vy = 0; launched = false; bounced = false; hang = 0; slamming = false;
    downT = 0; lieT = clamp(fin(lie, LIE_TIME), 0, 3); getUp = false;
    const t = now(), end = t + lieT + GETUP_TIME;
    if (fin(unit.busyUntil) < end) unit.busyUntil = end;
    if ('stunUntil' in unit && fin(unit.stunUntil) < end) unit.stunUntil = end;
    dashVel.x = 0; dashVel.z = 0;
    play('land_heavy', 'stun', true);
    return true;
  }

  function land() {
    const impact = -vy;
    const wasLaunched = launched;
    y = 0;
    if (launched) {
      if (!bounced && impact > 6 && unit.alive !== false) {
        bounced = true;
        vy = impact * 0.32;
        ring(1.2, '#d8d0c0', 0.35);
        shake(Math.min(0.25, impact / 80));
        return;
      }
      vy = 0;
      ring(1.6, '#d8d0c0', 0.45);
      knockdown();
      try { unit.onLand?.(impact, true); } catch (e) {}
      try { M.onLand?.({ impact, heavy: true, launched: true }); } catch (e) {}
      return;
    }
    vy = 0;
    state = 'ground';
    jumps = 0; dashesLeft = 1; hang = 0;
    const heavy = slamming || impact >= HEAVY_IMPACT;
    slamming = false;
    if (heavy) {
      const r = clamp(1.5 + impact * 0.12, 2, 5.5);
      ring(r, unit.color || '#ffffff', 0.55);
      ring(r * 0.55, '#ffffff', 0.35);
      shake(clamp(impact / 45, 0.15, 0.6));
      play('land_heavy', 'idle', true);
      sfx('land');
    } else {
      lastClip = '';
      play('idle', 'idle');
      if (impact > 4) sfx('land');
    }
    try { M.onLand?.({ impact, heavy, launched: wasLaunched }); } catch (e) {}
    if (jumpBuf > 0 && !heavy) { jumpBuf = 0; jump(); }
  }

  function update(dt, input) {
    dt = fin(dt);
    if (dt <= 0) { if (unit.pos) unit.pos.y = groundY(ctx, unit.pos.x, unit.pos.z) + y; return M; }
    if (dt > 0.1) dt = 0.1;
    clock += dt;
    const inp = input || null;
    const mv = inp?.move;
    const mx = fin(mv?.x), mz = fin(mv?.y);
    const moving = mx * mx + mz * mz > 0.01;

    if (coyote > 0) coyote -= dt;
    if (jumpBuf > 0) jumpBuf -= dt;
    if (dashCd > 0) dashCd -= dt;
    if (dashT > 0) {
      dashT -= dt;
      const k = dashT > 0 ? Math.exp(-dt * 6) : 0;
      dashVel.x *= k; dashVel.z *= k;
      if (dashT <= 0) { dashVel.x = 0; dashVel.z = 0; }
    }
    if (stopDashTrail) { dashTrailT -= dt; if (dashTrailT <= 0) { try { stopDashTrail(); } catch (e) {} stopDashTrail = null; } }

    // dead units: drop out of the sky and stay down
    if (unit.alive === false && state === 'fly') { endTrail(); state = 'air'; }

    if (inp && unit.alive !== false) {
      if (inp.fly && canFly && state !== 'down') setFly(state !== 'fly');
      if (inp.jump) jump();
      if (inp.dash && state !== 'ground') airDash(inp.dashDir || (moving ? { x: mx, z: mz } : null));
      if (inp.down && state === 'air' && !launched && y > 1.2 && !inp._noSlam) slam();
    }

    switch (state) {
      case 'ground': {
        y = 0; vy = 0;
        break;
      }
      case 'air': {
        const g = hang > 0 ? GRAVITY * HANG_MUL : GRAVITY;
        if (hang > 0) hang -= dt;
        vy -= g * dt;
        if (hang > 0 && vy < -3) vy = -3;
        y += vy * dt;
        if (y > AIR_CEIL) { y = AIR_CEIL; if (vy > 0) vy = 0; }
        if (y <= 0 && vy <= 0) land();
        else if (!launched && !slamming && unit.alive !== false) {
          if (vy < -1.5) play('fall', 'idle'); else play('air_idle', 'idle');
        }
        break;
      }
      case 'fly': {
        if (inp) {
          if (inp.up || inp.jump) altitude += FLY_CLIMB * dt;
          if (inp.down) altitude -= FLY_CLIMB * dt;
        }
        altitude = clamp(altitude, FLY_MIN, FLY_MAX);
        bobT += dt * 2.2;
        const target = altitude + Math.sin(bobT) * 0.12;
        // critically damped spring toward the hover height
        const k = 18, c = 2 * Math.sqrt(k);
        vy += (k * (target - y) - c * vy) * dt;
        vy = clamp(vy, -8, 8);
        y += vy * dt;
        if (y > FLY_MAX + 0.15) { y = FLY_MAX + 0.15; if (vy > 0) vy = 0; }
        if (y < 0) { y = 0; if (vy < 0) vy = 0; }
        play(moving ? 'fly_move' : 'fly_idle', moving ? (clipOk(unit.anim, 'fly') ? 'fly' : 'run') : 'idle');
        break;
      }
      case 'down': {
        y = 0; vy = 0;
        downT += dt;
        if (!getUp && downT >= lieT) {
          getUp = true;
          const t = now();
          if (fin(unit.invulnUntil) < t + GETUP_TIME) unit.invulnUntil = t + GETUP_TIME;
          play('idle', 'idle', true);
        }
        if (downT >= lieT + GETUP_TIME) {
          state = 'ground'; getUp = false; downT = 0; jumps = 0; dashesLeft = 1;
          lastClip = '';
        }
        break;
      }
    }

    if (!Number.isFinite(y)) y = 0;
    if (!Number.isFinite(vy)) vy = 0;
    const p = unit.pos;
    if (p) {
      const gy = groundY(ctx, p.x, p.z);
      p.y = gy + y;
    }
    return M;
  }

  function reset() {
    endTrail();
    if (stopDashTrail) { try { stopDashTrail(); } catch (e) {} stopDashTrail = null; }
    state = 'ground'; y = 0; vy = 0; jumps = 0; hang = 0; launched = false; bounced = false; slamming = false;
    downT = 0; getUp = false; dashT = 0; dashVel.x = 0; dashVel.z = 0; dashesLeft = 1; lastClip = '';
    if (unit.pos) unit.pos.y = groundY(ctx, unit.pos.x, unit.pos.z);
  }

  const M = {
    update, jump, airDash, setFly, launch, juggle, airHang, slam, knockdown, reset,
    toggleFly() { return setFly(state !== 'fly'); },
    dispose() { reset(); },
    dashVel,
    onLand: typeof opts.onLand === 'function' ? opts.onLand : null,
    canFly, canAirDash, maxJumps,
    get state() { return state; },
    get grounded() { return state === 'ground' || state === 'down'; },
    get airborne() { return state === 'air' || state === 'fly'; },
    get y() { return y; },
    get vy() { return vy; },
    get altitude() { return altitude; },
    get jumps() { return jumps; },
    get launched() { return launched; },
    get getUp() { return getUp; },
    get hanging() { return hang > 0; },
    get speedMul() { return state === 'fly' ? FLY_SPEED_MUL : state === 'down' ? 0 : 1; },
    get canAct() { return state !== 'down' && !launched; },
  };
  return M;
}
