// src/combat/camera.js — NOVA LEJYON v2 battle camera director (agent: camera)
//
// export function createDirector(camera, ctx, opts?) → Director
//   Director = {
//     update(dt)                 // call once per frame with REAL (unscaled) dt — the camera keeps moving during hitstop/slowmo
//     follow(unit)               // gameplay focus (null → ctx.player). Also releases a held end-of-shot pose.
//     lockOn(unit|null)          // lock-on target: camera turns behind the followed unit facing the target, both stay framed
//     shot(name, {target, targets, dur, letterbox, slowmo, hold}) → Promise<boolean>   // true = played to the end, false = interrupted/unknown
//         names: 'ult' | 'boss_intro' | 'finisher' | 'team_ult' | 'victory' | 'phase'
//     shake(amount 0..1)         // trauma based (adds up, decays, smooth multi-sine noise)
//     punch(kickDeg = 5)         // FOV kick (positive widens, negative zooms in), springs back
//     lowAngle(sec = 0.6)        // low heroic angle for a moment (also automatic while the followed unit does a heavy attack)
//     skip()                     // end the running shot now (resolves true)
//     recenter()                 // yaw back to the arena default (spawn → centre)
//     setYaw(rad), setShake(enabled), pickLockTarget(prev?) → unit|null
//     mode                       // 'follow' | 'lockon' | 'shot' | 'hold'
//     shotName, target (lock-on unit), yaw, forward, right (camera-relative XZ input basis, unit Vector3s, no orbit/shake)
//     dispose()
//   }
// ctx fields used (all optional): player, units[], boss, team[], arena.bounds.radius, arena.heroSpawn, combo,
//   hud.letterbox(bool), slowmo(scale, sec). Units: pos (Vector3), facing, side, alive, hidden, benched, state, vel,
//   target, rig.height, anim.current, mover.state, moveState.
// opts: { radius, margin=2.5, shake=true, shakeScale=1, yaw, autoTurn=true (soft swing toward the hero's target) }.
// Conventions match battle.js v1: camera behind + above the player, looking from the hero spawn toward the arena centre.
// gfx v3 framing (lower + closer, look point led ahead of the hero): landscape dist 6.2 / height 2.75 / fov 48,
// portrait dist 6.8 / height 3.4 / fov 64 (blended by aspect), scaled by hero height; crowds pull back to ≤ ~13 m.
// Per-frame code allocates nothing (all temporaries are preallocated).
import * as THREE from 'three';

const TAU = Math.PI * 2;
const fin = (v, d = 0) => (typeof v === 'number' && Number.isFinite(v) ? v : d);
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const lerp = (a, b, t) => a + (b - a) * t;
const ease = (t) => { t = clamp(t, 0, 1); return t * t * t * (t * (t * 6 - 15) + 10); }; // smootherstep
const easeOut = (t) => { t = clamp(t, 0, 1); return 1 - (1 - t) * (1 - t) * (1 - t); };
const wrap = (a) => { a = (a + Math.PI) % TAU; if (a < 0) a += TAU; return a - Math.PI; };
const lerpAng = (a, b, t) => a + wrap(b - a) * t;
const expK = (rate, dt) => 1 - Math.exp(-rate * dt);

const SHOTS = {
  ult:        { dur: 1.4, letterbox: true,  slowmo: [0.35, 0.8], hold: false },
  boss_intro: { dur: 3.2, letterbox: true,  slowmo: [0.05, 3.2], hold: false },
  finisher:   { dur: 2.6, letterbox: true,  slowmo: [0.2, 2.3],  hold: false },
  team_ult:   { dur: 2.8, letterbox: true,  slowmo: [0.3, 2.0],  hold: false },
  victory:    { dur: 4.0, letterbox: true,  slowmo: null,        hold: true },
  phase:      { dur: 1.3, letterbox: false, slowmo: [0.4, 0.8],  hold: false },
};
export const SHOT_NAMES = Object.keys(SHOTS);

const HEAVY_CLIPS = { attack_heavy: 1, heavy: 1, smash: 1, land_heavy: 1, finisher: 1, launch_hit: 1 };

export function createDirector(camera, ctx = {}, opts = {}) {
  ctx = ctx || {}; opts = opts || {};
  const cam = camera && camera.position ? camera : new THREE.PerspectiveCamera(55, 16 / 9, 0.1, 500);

  // ---------- persistent state (preallocated) ----------
  const look = new THREE.Vector3(0, 1.1, 0);       // smoothed gameplay look point
  const outPos = new THREE.Vector3(), outLook = new THREE.Vector3();
  const gpPos = new THREE.Vector3(), gpLook = new THREE.Vector3();
  const fromPos = new THREE.Vector3(), fromLook = new THREE.Vector3();
  const spPos = new THREE.Vector3(), spLook = new THREE.Vector3();
  const tp = new THREE.Vector3(), tmp = new THREE.Vector3(), lookAhead = new THREE.Vector3(), vel = new THREE.Vector3();
  const prev = new THREE.Vector3();
  const forward = new THREE.Vector3(0, 0, -1), right = new THREE.Vector3(1, 0, 0);

  let followU = null, lockU = null, mode = 'follow';
  let yawBase = 0, yawCur = 0, orbit = 0, orbitPhase = 0;
  let distS = -1, heightS = 0, fovS = 50, lookYS = 1.1, leadS = 0, pull = 0, lowW = 0, lowT = 0, airW = 0, flyW = 0;
  let skillW = 0, lowSide = 1, lowSideS = 1;
  let trauma = 0, noiseT = 0, kick = 0, kickV = 0, shakeOn = opts.shake !== false; const shakeScale = fin(opts.shakeScale, 1);
  let first = true, prevValid = false;
  let backT = 1, backDur = 0.6, backFov = 54;     // blend back to gameplay after a shot
  let shotS = null;                              // running shot
  let holdFov = 54, disposed = false;

  const radius = () => fin(opts.radius, fin(ctx.arena?.bounds?.radius, 24));
  const margin = fin(opts.margin, 2.5);

  function defaultYaw() {
    if (Number.isFinite(opts.yaw)) return opts.yaw;
    const hs = ctx.arena?.heroSpawn;
    const x = -fin(hs?.x, 0), z = -fin(hs?.z, 10);
    if (x * x + z * z < 1) return Math.PI; // looking toward -Z
    return Math.atan2(x, z);
  }
  yawBase = yawCur = defaultYaw();

  // ---------- helpers ----------
  const alive = (u) => !!u && u.alive !== false && !u.hidden && !u.benched;
  function posOf(t, out) {
    const p = t && (t.pos || (t.rig && t.rig.root && t.rig.root.position) || (Number.isFinite(t.x) ? t : null));
    if (p) out.set(fin(p.x), fin(p.y), fin(p.z)); else out.set(0, 0, 0);
    return out;
  }
  const heightOf = (u) => clamp(fin(u?.rig?.height, 1.85), 0.5, 12);
  function focusUnit() {
    if (followU && alive(followU)) return followU;
    const p = ctx.player;
    return p && p.pos ? p : (followU && followU.pos ? followU : null);
  }
  function enemyOf(a, b) { return b !== a && b.side !== a.side && b.alive !== false && !b.hidden && !b.benched && b.pos && b.kind !== 'summon_ally'; }
  function setLetterbox(on) { try { ctx.hud?.letterbox?.(!!on); } catch (e) { /* hud missing */ } }
  function doSlowmo(sm) { if (sm && typeof ctx.slowmo === 'function') { try { ctx.slowmo(sm[0], sm[1]); } catch (e) { /* ignore */ } } }

  // keep the camera inside the arena disc (props stand outside bounds.radius): shorten the arm along look→cam and raise it
  function collide(pos, lk) {
    const lim = radius() + margin;
    const dx = pos.x - lk.x, dz = pos.z - lk.z;
    if (pos.x * pos.x + pos.z * pos.z > lim * lim) {
      // solve |lk + t*d| = lim for t in [0,1] (XZ)
      const a = dx * dx + dz * dz, b = 2 * (lk.x * dx + lk.z * dz), c = lk.x * lk.x + lk.z * lk.z - lim * lim;
      let t = 0;
      if (a > 1e-6 && c < 0) { const disc = b * b - 4 * a * c; t = clamp((-b + Math.sqrt(Math.max(0, disc))) / (2 * a), 0, 1); }
      if (c >= 0) { // look point itself outside: clamp radially
        const l = Math.sqrt(pos.x * pos.x + pos.z * pos.z) || 1; pos.x *= lim / l; pos.z *= lim / l;
      } else {
        const lost = Math.sqrt(a) * (1 - t);
        pos.x = lk.x + dx * t; pos.z = lk.z + dz * t; pos.y += lost * 0.55;
      }
    }
    if (pos.y < 0.35) pos.y = 0.35;
    // never sit on top of the look point
    tmp.subVectors(pos, lk);
    const d2 = tmp.lengthSq();
    if (d2 < 2.25) { if (d2 < 1e-6) tmp.set(0, 1, 1); tmp.setLength(1.5); pos.copy(lk).add(tmp); }
  }

  // ---------- gameplay camera ----------
  // Framing (gfx v3): lower + closer third-person shot so the hero reads (~28-30% of screen height on a 16:9 landscape
  // screen, ~16-17% on a 9:19.5 phone held upright) with the look point led a little ahead of the hero (hero sits in the
  // lower-middle, the battlefield and the enemies fill the upper half). Aspect is blended continuously (tablets get an
  // in-between framing). Crowds / spread enemies / big lock targets still pull the camera back and up (≤ ~13 m).
  //                    dist   height  fov  lead  lateral cap (sideways enemy-centroid shift; tight on narrow screens)
  const FR_LAND = [6.2, 2.75, 48, 1.3, 2.0];
  const FR_PORT = [6.8, 3.4, 64, 2.2, 0.9];
  function frameParam(i, a) { return lerp(FR_PORT[i], FR_LAND[i], a); }

  function gameplay(dt) {
    const f = focusUnit();
    const asp = fin(cam.aspect, 1.6);
    const aW = ease((asp - 0.6) / (1.5 - 0.6)); // 0 = portrait phone … 1 = landscape
    const portrait = aW < 0.5;
    let h = 1.85;
    if (f) {
      h = heightOf(f);
      posOf(f, tp);
      // velocity (from position delta: AI may move pos directly); teleports reset it
      if (prevValid && dt > 1e-4) {
        const dx = tp.x - prev.x, dz = tp.z - prev.z;
        if (dx * dx + dz * dz > 9) vel.set(0, 0, 0); else vel.set(dx / dt, 0, dz / dt);
      } else vel.set(0, 0, 0);
      prev.copy(tp); prevValid = true;
      const sp = Math.hypot(vel.x, vel.z);
      const la = Math.min(sp * 0.28, 1.9);
      if (sp > 0.05) tmp.set(vel.x / sp * la, 0, vel.z / sp * la); else tmp.set(0, 0, 0);
      lookAhead.lerp(tmp, expK(sp > 0.05 ? 2.0 : 1.3, dt));
    } else { prevValid = false; tp.copy(look); tp.y = 0; }

    const s = clamp(h / 1.85, 1, 1.8), k = 0.55 + 0.45 * s;
    const baseDist = frameParam(0, aW) * k, baseH = frameParam(1, aW) * k;
    let fovT = frameParam(2, aW);
    let lookY = h * 0.62;
    let lead = frameParam(3, aW) * k;
    const latMax = frameParam(4, aW) * k;

    // lock-on validity
    if (lockU && !alive(lockU)) { lockU = null; yawBase = yawCur; }
    const tgt = lockU || (f && f.target && alive(f.target) ? f.target : null);

    // framing: nearby enemies + current target
    let cnt = 0, sx = 0, sz = 0, spread = 0, tgtD = 0, fitNeed = 0, nearD = 7.5, nearX = 0, nearZ = 0;
    if (f) {
      const units = ctx.units;
      if (units && units.length) {
        // horizontal half-FOV (from last frame's fov) → how far back the camera must sit so close enemies at the
        // sides stay on screen (matters on narrow portrait phones; landscape almost never needs it)
        const tanH = Math.tan(fovS * Math.PI / 360) * asp * 0.82, fxb = Math.sin(yawCur), fzb = Math.cos(yawCur);
        for (let i = 0; i < units.length; i++) {
          const u = units[i];
          if (!u || !enemyOf(f, u)) continue;
          const dx = fin(u.pos.x) - tp.x, dz = fin(u.pos.z) - tp.z, d = Math.sqrt(dx * dx + dz * dz);
          if (d > 12) continue;
          const w = u.kind === 'boss' ? 2 : 1;
          cnt += w; sx += dx * w; sz += dz * w; if (d > spread) spread = d;
          if (d < nearD) { nearD = d; nearX = dx; nearZ = dz; }
          if (d < 7.5 && tanH > 0.05) {
            const dep = dx * fxb + dz * fzb, lat = Math.abs(dx * fzb - dz * fxb);
            if (dep > -2) { const need = lat / tanH - dep; if (need > fitNeed) fitNeed = need; }
          }
        }
      }
      if (tgt) {
        const dx = fin(tgt.pos.x) - tp.x, dz = fin(tgt.pos.z) - tp.z; tgtD = Math.sqrt(dx * dx + dz * dz);
        const w = lockU ? 0.45 : 0.25;
        sx += dx * w * Math.max(1, cnt); sz += dz * w * Math.max(1, cnt); // weighted into centroid
      }
    }
    let offX = 0, offZ = 0;
    if (cnt > 0 || tgt) {
      const n = Math.max(1, cnt);
      offX = sx / n * (lockU ? 0.55 : 0.22); offZ = sz / n * (lockU ? 0.55 : 0.22);
      // split into camera depth / lateral parts: depth may lead up to om (never far backwards: enemies behind the
      // camera cannot be framed by sliding), lateral is capped so the hero never slides out of a narrow frame
      const fxb = Math.sin(yawCur), fzb = Math.cos(yawCur);
      let dep = offX * fxb + offZ * fzb, lat = offX * fzb - offZ * fxb;
      const om = lockU ? 5 : 3.2;
      dep = clamp(dep, -1.2, om); lat = clamp(lat, -latMax * (lockU ? 1.4 : 1), latMax * (lockU ? 1.4 : 1));
      offX = fxb * dep + fzb * lat; offZ = fzb * dep - fxb * lat;
    }
    // portrait screens are narrow: spread enemies start pulling the camera back earlier
    let pullT = clamp((spread - (portrait ? 4 : 5)) * 0.42, 0, 3.2) + clamp((cnt - 2) * 0.38, 0, 2.6);
    if (lockU) pullT = Math.max(pullT, clamp((tgtD - 5) * 0.4, 0, 4) + clamp((heightOf(lockU) - 2.4) * 0.8, 0, 3));
    pullT = Math.max(pullT, clamp(fitNeed - baseDist, 0, portrait ? 3 : 1.5));
    pull += (pullT - pull) * expK(pullT > pull ? 1.6 : 0.8, dt);
    const maxDist = Math.max(13, baseDist + 1.2);
    let dist = Math.min(baseDist + pull, maxDist);
    let hgt = baseH * (0.35 + 0.65 * dist / baseDist);
    lead *= 1 - 0.5 * clamp(pull / 4, 0, 1); // pulled back for a crowd → centre the action again

    // yaw: lock-on turns behind the focus facing the target; long combos orbit slightly
    if (lockU && f && tgtD > 1.2) {
      const want = Math.atan2(fin(lockU.pos.x) - tp.x, fin(lockU.pos.z) - tp.z);
      yawBase = lerpAng(yawBase, want, expK(2.6, dt));
    }
    // soft auto-turn (no lock-on): the camera slowly swings so the hero's target / the closest enemy stays inside a
    // comfortable cone in front (narrower on portrait). Slow enough that the joystick basis never jumps.
    else if (f && !lockU && !shotS && opts.autoTurn !== false) {
      let ax = 0, az = 0, ok = false;
      if (tgt && tgtD > 1.2 && tgtD < 9) { ax = fin(tgt.pos.x) - tp.x; az = fin(tgt.pos.z) - tp.z; ok = true; }
      else if (nearD < 7.5 && nearD > 1.2) { ax = nearX; az = nearZ; ok = true; }
      if (ok) {
        const off = wrap(Math.atan2(ax, az) - yawBase), ao = Math.abs(off), dz0 = portrait ? 0.24 : 0.55;
        if (ao > dz0) yawBase = wrap(yawBase + Math.sign(off) * (ao - dz0) * expK((portrait ? 1.6 : 0.8) * (ao > 2 ? 0.5 : 1), dt));
      }
    }
    const combo = fin(ctx.combo, 0);
    const st0 = f ? f.state : '';
    const busy = f && (st0 === 'attack' || st0 === 'skill' || st0 === 'heavy');
    const orbitK = clamp((combo - 5) / 8, 0, 1) * (busy || combo > 0 ? 1 : 0);
    if (orbitK > 0) orbitPhase += dt * 0.45;
    const orbitT = orbitK * 0.22 * Math.sin(orbitPhase);
    orbit += (orbitT - orbit) * expK(orbitK > 0 ? 1.5 : 0.9, dt);
    yawCur = lerpAng(yawCur, yawBase, expK(5, dt));

    // heavy hit → low heroic angle (camera drops near the floor, looks up, swings a little to the side)
    const clip = f && f.anim ? f.anim.current : null;
    const clipName = typeof clip === 'string' ? clip : (clip && typeof clip.name === 'string' ? clip.name : '');
    if (f && (st0 === 'heavy' || f._heavy || HEAVY_CLIPS[clipName])) { if (lowT <= 0) lowSide = -lowSide; lowT = Math.max(lowT, 0.25); }
    if (lowT > 0) lowT -= dt;
    lowW += ((lowT > 0 ? 1 : 0) - lowW) * expK(lowT > 0 ? 7 : 2.2, dt);
    // skill cast → gentle push-in (ultimates get their own cinematic shot)
    skillW += ((st0 === 'skill' ? 1 : 0) - skillW) * expK(st0 === 'skill' ? 4.5 : 2.2, dt);
    lowSideS += (lowSide - lowSideS) * expK(4, dt);
    const yaw = yawCur + orbit + lowW * 0.3 * lowSideS;

    // air / fly: vertical follow
    const y = f ? Math.max(0, tp.y) : 0;
    const st = f ? (f.mover?.state || f.moveState || (y > 0.3 ? 'air' : 'ground')) : 'ground';
    airW += (((st === 'air' || st === 'fly' || y > 0.6) ? 1 : 0) - airW) * expK(3, dt); // skill leaps move y without the mover
    flyW += ((st === 'fly' ? 1 : 0) - flyW) * expK(2, dt);

    const lowH = Math.max(0.55, h * 0.3);
    const skillIn = skillW * (1 - lowW) * (1 - airW); // no push-in while the hero is airborne (leaps would leave the frame)
    dist *= lerp(1, 0.84, lowW) * lerp(1, 0.88, skillIn) * (1 + 0.1 * flyW + 0.08 * airW * (1 - flyW));
    hgt = lerp(hgt * lerp(1, 0.86, skillIn), lowH, lowW);
    hgt += 0.6 * flyW;
    lookY += lowW * h * 0.2 + skillW * h * 0.04;
    lead *= 1 - 0.55 * lowW;
    fovT += -4 * lowW - 3 * skillIn + 3 * flyW;

    // smoothing of params (spherical) and of the look point
    if (first || distS < 0) { distS = dist; heightS = hgt; fovS = fovT; lookYS = lookY; leadS = lead; }
    distS += (dist - distS) * expK(3.2, dt);
    heightS += (hgt - heightS) * expK(lowW > 0.05 ? 6 : 3.2, dt);
    lookYS += (lookY - lookYS) * expK(5, dt);
    leadS += (lead - leadS) * expK(2.5, dt);
    fovS += (fovT - fovS) * expK(4, dt);

    const wantX = tp.x + lookAhead.x + offX, wantZ = tp.z + lookAhead.z + offZ;
    const wantY = y * lerp(0.8, 0.92, flyW) + lookYS;
    if (first) look.set(wantX, wantY, wantZ);
    else {
      // horizontal follow a bit softer than before (closer camera → the same lag reads larger on screen)
      // vertical: soft while hopping, but catches up quickly once the hero is far off the framing height (leaps, drops)
      const kh = expK(6.5, dt), kv = expK(lerp(6, 3.5, airW) + Math.max(0, Math.abs(wantY - look.y) - 0.8 * (h / 1.85)) * 7, dt);
      look.x += (wantX - look.x) * kh; look.z += (wantZ - look.z) * kh; look.y += (wantY - look.y) * kv;
    }
    const fx = Math.sin(yaw), fz = Math.cos(yaw);
    // camera sits behind the smoothed anchor; it looks at a point `lead` metres further ahead (hero lower-middle)
    gpLook.set(look.x + fx * leadS, look.y, look.z + fz * leadS);
    gpPos.set(look.x - fx * distS, look.y - lookYS + heightS + y * (0.08 - 0.08 * flyW), look.z - fz * distS);
    collide(gpPos, gpLook);
    // input basis (no orbit drift / shake so joystick directions stay stable)
    forward.set(Math.sin(yawCur), 0, Math.cos(yawCur)); right.set(-forward.z, 0, forward.x);
    first = false;
    return fovS;
  }

  // ---------- shots ----------
  function shotTargetPos(S, out) {
    const t = S.target;
    if (S.name === 'team_ult') {
      const list = S.targets;
      let n = 0; out.set(0, 0, 0); let sp = 0;
      if (list && list.length) for (let i = 0; i < list.length; i++) { const u = list[i]; if (!u || !u.pos) continue; out.x += fin(u.pos.x); out.y += fin(u.pos.y); out.z += fin(u.pos.z); n++; }
      if (n) { out.multiplyScalar(1 / n); for (let i = 0; i < list.length; i++) { const u = list[i]; if (!u || !u.pos) continue; const d = Math.hypot(fin(u.pos.x) - out.x, fin(u.pos.z) - out.z); if (d > sp) sp = d; } }
      else if (t) posOf(t, out); else out.copy(look).setY(0);
      S.spread = sp;
      return out;
    }
    if (t) return posOf(t, out);
    return out.copy(look).setY(0);
  }

  function poseShot(S) {
    const u = clamp(S.t / S.dur, 0, 1);
    shotTargetPos(S, tp);
    const tu = S.name === 'team_ult' ? null : S.target;
    const h = tu ? heightOf(tu) : 1.85;
    const s = clamp(h / 1.85, 0.8, 3.5), sc = clamp(s, 1, 2.5);
    const face = fin(tu && tu.facing, S.startAng + Math.PI);
    // narrow portrait screens: close-ups step back so the hero (arms, weapon, cape) still fits the frame width
    const aW = ease((fin(cam.aspect, 1.6) - 0.6) / (1.5 - 0.6)), pf = lerp(1.45, 1, aW), pfB = lerp(1.2, 1, aW);
    let ang = 0, r = 0, y = 0, ly = 0, fov = 54;
    switch (S.name) {
      case 'ult': {
        const aF = face + 0.55, aB = S.startAng;
        // push-in to a low 3/4-front hero shot (camera at chest height looking slightly up), slow arc, pull back out
        const r0 = S.startR, y0 = S.startY, rC = 3.1 * s * pf, yC = h * 0.58, lC = h * 0.7;
        if (u < 0.38) { const e = ease(u / 0.38); ang = lerpAng(aB, aF, e); r = lerp(r0, rC, e); y = lerp(y0, yC, e); ly = lerp(h * 0.62, lC, e); fov = lerp(S.fov0, 40, e); }
        else if (u < 0.78) { const e = (u - 0.38) / 0.4; ang = aF + e * 0.35; r = rC * (1 - 0.12 * e); y = yC - h * 0.06 * e; ly = lC; fov = 40 - 2 * e; }
        else { const e = ease((u - 0.78) / 0.22); ang = lerpAng(aF + 0.35, aB, e); r = lerp(rC * 0.88, r0, e); y = lerp(yC - h * 0.06, y0, e); ly = lerp(lC, h * 0.62, e); fov = lerp(38, S.fov0, e); }
        break;
      }
      case 'boss_intro': {
        // low dolly-in until the boss towers over the lens (≈60% of the frame), then rise + pull back to reveal the arena
        const aF = face + 0.28, rN = (3.2 + h * 1.25) * pfB, rF = Math.min(14 * sc, rN * 1.9);
        if (u < 0.62) { const e = easeOut(u / 0.62); ang = aF - 0.1 * e; r = lerp(rF, rN, e); y = 0.5 + 0.06 * h; ly = h * lerp(0.5, 0.62, e); fov = lerp(50, 46, e); }
        else { const e = ease((u - 0.62) / 0.38); ang = aF - 0.1 + 0.55 * e; r = lerp(rN, rN + 4 + h, e); y = lerp(0.5 + 0.06 * h, 2 + h * 0.9, e); ly = h * lerp(0.62, 0.45, e); fov = lerp(46, 56, e); }
        break;
      }
      case 'finisher': {
        // close orbit at hip height around the target (works for minions and bosses)
        const e = easeOut(u), rb = (2.4 + h * 1.15) * pf;
        ang = S.startAng + e * 3.4; r = lerp(rb * 1.15, rb * 0.9, u); y = lerp(h * 0.55, h * 0.3, u) + 0.3; ly = h * 0.5; fov = lerp(50, 44, u);
        break;
      }
      case 'team_ult': {
        const e = ease(u), spr = fin(S.spread, 2);
        ang = S.startAng - 0.95 + e * 1.9; r = (lerp(12, 8.5, e) + spr * 1.2) * pfB; y = lerp(9.5, 3.6, e); ly = 1.3; fov = lerp(62, 52, e);
        break;
      }
      case 'victory': {
        const e = u;
        ang = face - 1.2 + ease(e) * 2.4; r = 4.0 * clamp(s, 1, 2.2) * pf; y = lerp(1.0, 1.35, ease(e)) * clamp(s, 1, 2.2); ly = h * 0.6; fov = 42;
        break;
      }
      case 'phase': default: {
        const e = easeOut(Math.min(1, u / 0.4));
        ang = lerpAng(S.startAng, face + 0.2, e * 0.6); r = lerp(S.startR, (3.5 + h * 1.3) * pf, e); y = lerp(S.startY, 0.4 + h * 0.4, e); ly = h * 0.64; fov = lerp(S.fov0, 46, e);
        break;
      }
    }
    spLook.set(tp.x, Math.max(0, tp.y) + ly, tp.z);
    spPos.set(tp.x + Math.sin(ang) * r, Math.max(0, tp.y) + y, tp.z + Math.cos(ang) * r);
    collide(spPos, spLook);
    // blend in from where the camera was
    const bi = ease(S.t / S.blendIn);
    if (bi < 1) { spPos.lerpVectors(fromPos, spPos, bi); spLook.lerpVectors(fromLook, spLook, bi); fov = lerp(S.fov0, fov, bi); }
    return fov;
  }

  function endShot(done) {
    const S = shotS; if (!S) return;
    shotS = null;
    if (S.letterbox) setLetterbox(false);
    fromPos.copy(outPos); fromLook.copy(outLook); backFov = cam.fov;
    if (S.hold && done) { mode = 'hold'; holdFov = cam.fov; }
    else { mode = lockU ? 'lockon' : 'follow'; backT = 0; backDur = S.name === 'ult' ? 0.35 : 0.7; }
    try { S.resolve(done); } catch (e) { /* ignore */ }
  }

  function shot(name, o = {}) {
    o = o || {};
    if (disposed || !SHOTS[name]) return Promise.resolve(false);
    if (shotS) { const prevS = shotS; shotS = null; if (prevS.letterbox && !(o.letterbox ?? SHOTS[name].letterbox)) setLetterbox(false); try { prevS.resolve(false); } catch (e) { /* ignore */ } }
    const def = SHOTS[name];
    let target = o.target || null;
    if (!target) target = (name === 'boss_intro' || name === 'finisher' || name === 'phase') ? (ctx.boss || focusUnit()) : focusUnit();
    let targets = o.targets;
    if (name === 'team_ult' && !(targets && targets.length)) {
      const team = ctx.team;
      targets = Array.isArray(team) && team.length ? team.filter(u => u && u.pos) : (target ? [target] : []);
    }
    const S = {
      name, target, targets, t: 0, dur: clamp(fin(o.dur, def.dur), 0.2, 20), resolve: null,
      letterbox: o.letterbox ?? def.letterbox, hold: o.hold ?? def.hold, blendIn: name === 'ult' ? 0.12 : 0.3,
      startAng: 0, startR: 8, startY: 5, fov0: fin(cam.fov, 54), spread: 0,
    };
    const p = new Promise((res) => { S.resolve = res; });
    fromPos.copy(first ? cam.position : outPos); fromLook.copy(first ? look : outLook);
    shotTargetPos(S, tp);
    S.startAng = Math.atan2(fromPos.x - tp.x, fromPos.z - tp.z);
    S.startR = Math.max(2, Math.hypot(fromPos.x - tp.x, fromPos.z - tp.z));
    S.startY = Math.max(0.5, fromPos.y - Math.max(0, tp.y));
    shotS = S; mode = 'shot';
    if (S.letterbox) setLetterbox(true);
    doSlowmo(o.slowmo === false ? null : (Array.isArray(o.slowmo) ? o.slowmo : def.slowmo));
    if (name === 'phase') { shake(0.75); punch(-6); }
    if (name === 'finisher') shake(0.5);
    if (name === 'team_ult') punch(4);
    return p;
  }

  // ---------- shake / punch ----------
  function shake(a) {
    const v = clamp(fin(a, 0.3), 0, 1);
    // a big hit dealt by the followed hero gets a short low heroic angle (works even with shake disabled)
    if (v >= 0.55 && !shotS) { const f = focusUnit(); if (f && (f.state === 'attack' || f.state === 'skill' || f.state === 'heavy')) { if (lowT <= 0) lowSide = -lowSide; lowT = Math.max(lowT, 0.35); } }
    if (!shakeOn) return;
    trauma = clamp(trauma + v, 0, 1);
  }
  function punch(kd = 5) { kick = clamp(kick + fin(kd, 5) * (shakeOn ? 1 : 0.5), -18, 18); }
  const noise = (i) => Math.sin(noiseT * 17.3 + i * 12.9) * 0.5 + Math.sin(noiseT * 31.7 + i * 4.1) * 0.3 + Math.sin(noiseT * 7.1 + i * 27.3) * 0.2;

  // ---------- update ----------
  function update(dt) {
    if (disposed) return;
    dt = clamp(fin(dt, 0.016), 0, 0.1);
    const gpFov = gameplay(dt); // always run: keeps smoothing/velocity warm and gives the blend-back target
    let fov = gpFov;
    if (shotS) {
      shotS.t += dt;
      fov = poseShot(shotS);
      outPos.copy(spPos); outLook.copy(spLook);
      if (shotS.t >= shotS.dur) endShot(true);
    } else if (mode === 'hold') {
      fov = holdFov; // keep the last pose (victory) until follow()/lockOn()/shot()
    } else {
      outPos.copy(gpPos); outLook.copy(gpLook);
      if (backT < 1) {
        backT = Math.min(1, backT + dt / backDur);
        const e = ease(backT);
        outPos.lerpVectors(fromPos, gpPos, e); outLook.lerpVectors(fromLook, gpLook, e); fov = lerp(backFov, gpFov, e);
      }
    }

    // FOV kick spring (critically-damped-ish)
    kickV += (-kick * 120 - kickV * 20) * dt; kick += kickV * dt;
    if (Math.abs(kick) < 1e-3 && Math.abs(kickV) < 1e-3) { kick = 0; kickV = 0; }
    fov = clamp(fov + kick, 20, 100);

    // NaN guard
    if (!Number.isFinite(outPos.x + outPos.y + outPos.z + outLook.x + outLook.y + outLook.z)) {
      outLook.set(0, 1.1, 0); outPos.set(0, 6, 9); look.copy(outLook); first = true; prevValid = false; distS = -1;
    }
    cam.position.copy(outPos);

    // trauma shake: smooth multi-sine noise, translation in camera plane + roll
    noiseT += dt;
    let roll = 0;
    if (trauma > 0) {
      const a = trauma * trauma * shakeScale;
      tmp.subVectors(outLook, outPos); const l = Math.hypot(tmp.x, tmp.z) || 1;
      const rx = -tmp.z / l, rz = tmp.x / l;
      const tS = clamp(l / 8.5, 0.6, 1.2); // closer camera → smaller translation (same on-screen jolt)
      const ox = noise(1) * 0.38 * a * tS, oy = noise(2) * 0.28 * a * tS;
      cam.position.x += rx * ox; cam.position.z += rz * ox; cam.position.y += oy;
      roll = noise(3) * 0.045 * a;
      tmp.set(outLook.x + rx * ox * 0.5 + noise(4) * 0.15 * a, outLook.y + oy * 0.5, outLook.z + rz * ox * 0.5);
      cam.lookAt(tmp);
      trauma = Math.max(0, trauma - dt * 1.5);
    } else cam.lookAt(outLook);
    if (roll) cam.rotateZ(roll);
    if (Math.abs(cam.fov - fov) > 0.01) { cam.fov = fov; cam.updateProjectionMatrix?.(); }
  }

  function pickLockTarget(prevT) {
    const f = focusUnit(); if (!f) return null;
    posOf(f, tp);
    const units = ctx.units; if (!units || !units.length) return null;
    let best = null, bestS = Infinity, alt = null;
    for (let i = 0; i < units.length; i++) {
      const u = units[i];
      if (!u || !enemyOf(f, u)) continue;
      const dx = fin(u.pos.x) - tp.x, dz = fin(u.pos.z) - tp.z, d = Math.sqrt(dx * dx + dz * dz);
      if (d > 25) continue;
      const fa = Math.abs(wrap(Math.atan2(dx, dz) - yawCur));
      const sc = d * (1 + fa * 0.8) - (u.kind === 'boss' ? 4 : 0);
      if (u === prevT) { alt = u; continue; }
      if (sc < bestS) { bestS = sc; best = u; }
    }
    return best || alt;
  }

  const director = {
    update,
    follow(u) { followU = u || null; prevValid = false; if (mode === 'hold') { mode = lockU ? 'lockon' : 'follow'; backT = 0; backDur = 0.7; fromPos.copy(outPos); fromLook.copy(outLook); backFov = cam.fov; } },
    lockOn(u) {
      if (u && alive(u)) { lockU = u; if (mode !== 'shot') mode = 'lockon'; }
      else { lockU = null; yawBase = yawCur; if (mode !== 'shot') mode = 'follow'; }
      if (mode === 'hold') mode = lockU ? 'lockon' : 'follow';
      return lockU;
    },
    shot, shake, punch,
    lowAngle(sec = 0.6) { lowT = Math.max(lowT, clamp(fin(sec, 0.6), 0, 3)); },
    skip() { if (shotS) endShot(true); },
    recenter() { yawBase = defaultYaw(); },
    setYaw(a) { if (Number.isFinite(a)) { yawBase = a; } },
    setShake(on) { shakeOn = !!on; if (!shakeOn) trauma = 0; },
    pickLockTarget,
    snap() { first = true; distS = -1; backT = 1; },
    get mode() { if (shotS) return 'shot'; if (mode === 'hold') return 'hold'; return lockU && alive(lockU) ? 'lockon' : 'follow'; },
    get shotName() { return shotS ? shotS.name : null; },
    get target() { return lockU; },
    get trauma() { return trauma; },
    get yaw() { return yawCur; },
    /** dev/diagnostics snapshot (allocates; not for per-frame use) */
    get debug() { const f = focusUnit(); return { mode: director.mode, shot: shotS ? shotS.name : null, dist: +distS.toFixed(2), height: +heightS.toFixed(2), fov: +cam.fov.toFixed(1), aspect: +fin(cam.aspect, 0).toFixed(2), pull: +pull.toFixed(2), lead: +leadS.toFixed(2), lowW: +lowW.toFixed(2), skillW: +skillW.toFixed(2), h: f ? heightOf(f) : 0, state: f ? f.state : null, focus: f ? posOf(f, new THREE.Vector3()).toArray().map(v => +v.toFixed(2)) : null, cam: cam.position.toArray().map(v => +v.toFixed(2)) }; },
    forward, right,
    dispose() {
      if (disposed) return;
      if (shotS) { const S = shotS; shotS = null; if (S.letterbox) setLetterbox(false); try { S.resolve(false); } catch (e) { /* ignore */ } }
      disposed = true; followU = null; lockU = null;
    },
  };
  return director;
}

export default createDirector;
