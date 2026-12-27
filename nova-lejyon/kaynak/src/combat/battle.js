// NOVA LEJYON — combat core (agent: combat-core)
//
// export function startBattle(config) → Promise<Result>
// export function sim(config, seconds, opts?) → Result & { finished, errors }   (headless, Node-safe)
// export function makeSimCtx(config, opts?) → { ctx, step(dt), finish() }          (headless handle for tests)
//
// battle.js is the hub: it builds the arena, spawns units (heroes from progression stats, enemies scaled by level),
// drives player input, the third-person camera, waves, projectiles, buffs and the win/lose flow, and exposes `ctx`
// to skills.js / ai.js / hud.js / fx.js. Every collaborator module is called through a guard so a missing or
// broken piece degrades gracefully (fallback rig / animator / AI / skills / no-op fx & hud) instead of crashing.
//
// Conventions other modules can rely on (beyond CONTRACT.md):
//  - unit.vel (m/s) is integrated by battle.js every frame unless the AI moved unit.pos itself that frame. vel is
//    NOT zeroed by battle.js (AI owns it). Knockback uses a separate internal velocity.
//  - unit.cds[i] are ticked down by battle.js for every unit (seconds). Callers only set them.
//  - unit.atk/def/crit/spd are getters (base × buffs); assigning them sets the base value. unit.effSpd includes slows.
//  - addBuff {stat:'shield'} value ≤ 1.5 → fraction of maxHp, else absolute. heal amount ≤ 1 → fraction of maxHp.
//  - spawnProjectile: default damage = mult × src.atk on hit; opts.onHit(target, proj) is called in addition
//    (pass mult:0 to do your own damage). pierce: true | number of extra targets. homing: true | turn rate.
//  - Extra ctx helpers: kill(unit), removeUnit(unit), dodge(unit, dir), effSpd(unit), after(sec, fn), wait(sec),
//    alliesOf(unit), switchTo(benchIdx), team (hero units), benched (switch1/switch2 targets), boss, wave, totalWaves,
//    timeLeft, elapsed, combo (hit count, resets after 2s), teamIndex, waves (count | Infinity), switchCd/switchCdMax, controls, hud, ended.
//  - switch1/switch2 swap to the 1st/2nd OTHER team member in team order (ctx.benched[0] / ctx.benched[1]).
import * as THREE from 'three';
import * as HumM from '../models/humanoid.js';
import * as EnmM from '../models/enemies.js';
import * as AnimM from '../models/animator.js';
import * as ArenaM from '../models/arenas.js';
import * as SkM from './skills.js';
import * as AIM from './ai.js';
import * as HudM from './hud.js';
import * as FxM from '../fx/fx.js';
import * as AudM from '../audio/audio.js';
import * as ProgM from '../meta/progression.js';
import * as HeroM from '../data/heroes.js';
import { R, show, onFrame } from '../core/render.js';
import { emit } from '../core/events.js';
import { getS } from '../core/save.js';

// ------------------------------------------------------------------ helpers
const TAU = Math.PI * 2;
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const rnd = (a = 0, b = 1) => a + Math.random() * (b - a);
const fin = (v, d = 0) => (Number.isFinite(v) ? v : d);
const noop = () => {};
const ZERO_MOVE = Object.freeze({ x: 0, y: 0 });
const SKILL_KEYS = ['skill1', 'skill2', 'skill3', 'ult'];
const _v1 = new THREE.Vector3(), _v2 = new THREE.Vector3(), _v3 = new THREE.Vector3();
const _camF = new THREE.Vector3(0, 0, -1), _camR = new THREE.Vector3(1, 0, 0), _s2 = new THREE.Vector2();
const ZERO_V = new THREE.Vector3();
function ringPoints(n, r) { const out = []; for (let i = 0; i < n; i++) { const a = (i / n) * TAU; out.push(new THREE.Vector3(Math.sin(a) * r, 0, Math.cos(a) * r - 2)); } return out; }

const warned = new Set();
function warnOnce(key, e) { if (warned.has(key)) return; warned.add(key); console.warn('[battle] ' + key, e); }
function safe(key, fn, fallback) { try { return fn(); } catch (e) { warnOnce(key, e); return fallback; } }
function wrapAng(a) { a = (a + Math.PI) % TAU; if (a < 0) a += TAU; return a - Math.PI; }
function lerpAng(a, b, k) { return a + wrapAng(b - a) * k; }
const distXZ = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);

/** Proxy that forwards to obj, catches errors per call, and substitutes defaults/no-ops for missing members. */
function safeObj(obj, name, defaults = {}) {
  const cache = new Map();
  return new Proxy({}, {
    get(_, k) {
      if (k === 'then' || typeof k === 'symbol') return undefined;
      if (k === '__real') return obj;
      const real = obj ? obj[k] : undefined;
      if (typeof real === 'function') {
        let c = cache.get(k);
        if (!c || c.real !== real) {
          const d = defaults[k];
          c = { real, fn: (...a) => { try { return real.apply(obj, a); } catch (e) { warnOnce(name + '.' + String(k), e); return d ? d(...a) : undefined; } } };
          cache.set(k, c);
        }
        return c.fn;
      }
      if (real !== undefined) return real;
      return defaults[k] || noop;
    },
    set(_, k, v) { if (obj) obj[k] = v; return true; },
  });
}
const FX_DEFAULTS = { telegraph: () => ({ remove: noop }), trail: () => noop, aura: () => noop };
const CTRL_DEFAULTS = { pressed: () => false, held: () => false };

// clip durations used when the animator can't tell us
const CLIP_DUR = { idle: 1.2, run: 0.6, fly: 1, hit: 0.3, stun: 0.8, dead: 1.2, victory: 1.6, intro: 1.2, switch_in: 0.6, dodge: 0.35 };
const ATTACK_DUR = { punch: 0.38, kick: 0.45, slash: 0.42, thrust: 0.42, smash: 0.6, shoot: 0.36, cast: 0.48, spin: 0.55 };
function clipDur(n) {
  if (CLIP_DUR[n]) return CLIP_DUR[n];
  if (n.startsWith('attack_')) return ATTACK_DUR[n.slice(7)] || 0.45;
  if (n.startsWith('skill_')) return 0.8;
  return 0.5;
}
function animDur(u, name) {
  const d = safe('anim.duration', () => u.anim.duration?.(name), 0);
  return d > 0.05 && d < 6 ? d : clipDur(name);
}

// ------------------------------------------------------------------ fallback content
const GEO = {};
const geo = (k, f) => GEO[k] || (GEO[k] = f());
const FALLBACK_HERO_HIT = { dmg: 1, range: 2, arc: 110, anim: 'punch', sfx: 'punch', fx: 'physical' };
function fallbackHeroDef(id) {
  return {
    id, name: id, title: '', faction: '', role: 'savasci', attackType: 'fiziksel', anim: 'brawler',
    base: { hp: 1200, atk: 120, def: 60, crit: 10, spd: 6 },
    model: { body: 'athletic', height: 1.8, colors: { primary: '#3a6df0', secondary: '#1b2440', accent: '#ffd34a', skin: '#e0b48c', glow: '#66e0ff' }, parts: [] },
    basic: { combo: [{ ...FALLBACK_HERO_HIT }, { ...FALLBACK_HERO_HIT, anim: 'kick' }, { ...FALLBACK_HERO_HIT, dmg: 1.2 }, { ...FALLBACK_HERO_HIT, dmg: 1.8, anim: 'smash', knock: 4 }] },
    skills: [
      { id: 'fb1', name: 'Darbe Dalgası', desc: '', cd: 6, type: 'aoe', power: 2.5, anim: 'slam', fx: 'energy', color: '#66e0ff', sfx: 'explosion', params: { radius: 4 } },
      { id: 'fb2', name: 'Enerji Topu', desc: '', cd: 8, type: 'projectile', power: 3, anim: 'shoot', fx: 'energy', color: '#66e0ff', sfx: 'laser', params: { count: 3, spread: 20, speed: 20 } },
      { id: 'fb3', name: 'Hücum', desc: '', cd: 9, type: 'dash', power: 3, anim: 'dash', fx: 'physical', color: '#ffffff', sfx: 'dash', params: { dist: 6, width: 2 } },
      { id: 'fb4', name: 'Nova', desc: '', cd: 22, ult: true, type: 'aoe', power: 7, anim: 'roar', fx: 'cosmic', color: '#c080ff', sfx: 'ult', params: { radius: 7 } },
    ],
    passive: null, costumes: [{ id: 'base', name: 'Klasik', price: { crystals: 0 }, model: {} }],
  };
}
const FALLBACK_ENEMY = { id: 'm_fallback', name: 'Gölge Asker', kind: 'minion', base: { hp: 350, atk: 45, def: 30, spd: 3.5 }, scale: 1, anim: 'brawler', ai: 'melee', color: '#8844ff', attack: { dmg: 1, range: 1.8, arc: 90, anim: 'punch', sfx: 'hit' } };

/** Simple primitive humanoid / creature rig with the full bone set (used when models are missing). */
function fallbackRig(o = {}) {
  const h = o.height || 1.8, s = h / 1.8, kind = o.kind || 'humanoid';
  const root = new THREE.Group();
  const m1 = new THREE.MeshStandardMaterial({ color: o.color || '#4a5a7a', roughness: 0.6, metalness: 0.25 });
  const m2 = new THREE.MeshStandardMaterial({ color: o.color2 || '#c8d2e0', roughness: 0.5, metalness: 0.1, emissive: new THREE.Color(o.glow || '#000000'), emissiveIntensity: o.glow ? 0.8 : 0 });
  const mats = [m1, m2];
  const baseEm = mats.map(m => m.emissive.clone());
  const bone = (p, x, y, z) => { const b = new THREE.Object3D(); b.position.set(x, y, z); p.add(b); return b; };
  const mesh = (p, g, m, y = 0, sc = 1) => { const me = new THREE.Mesh(g, m); me.position.y = y; me.scale.setScalar(sc); p.add(me); return me; };
  const limbG = geo('limb', () => new THREE.CapsuleGeometry(0.075, 0.26, 3, 8));
  const torsoG = geo('torso', () => new THREE.CapsuleGeometry(0.22, 0.36, 4, 10));
  const headG = geo('head', () => new THREE.SphereGeometry(0.16, 14, 10));
  const B = {};
  B.hips = bone(root, 0, 0.95 * s, 0); B.spine = bone(B.hips, 0, 0.08 * s, 0); B.chest = bone(B.spine, 0, 0.28 * s, 0);
  B.neck = bone(B.chest, 0, 0.22 * s, 0); B.head = bone(B.neck, 0, 0.12 * s, 0);
  for (const sd of ['L', 'R']) {
    const x = sd === 'L' ? 1 : -1; // facing +Z: +X is the unit's left
    B['sh' + sd] = bone(B.chest, 0.28 * s * x, 0.12 * s, 0); B['arm' + sd] = bone(B['sh' + sd], 0, 0, 0);
    B['el' + sd] = bone(B['arm' + sd], 0, -0.3 * s, 0); B['hand' + sd] = bone(B['el' + sd], 0, -0.3 * s, 0);
    B['leg' + sd] = bone(B.hips, 0.12 * s * x, -0.04 * s, 0); B['kn' + sd] = bone(B['leg' + sd], 0, -0.44 * s, 0); B['foot' + sd] = bone(B['kn' + sd], 0, -0.44 * s, 0);
  }
  B.weaponR = bone(B.handR, 0, 0, 0); B.weaponL = bone(B.handL, 0, 0, 0);
  if (kind === 'turret') {
    mesh(root, geo('turBase', () => new THREE.CylinderGeometry(0.45, 0.6, 0.7, 12)), m1, 0.35, s);
    const barrel = mesh(B.chest, geo('barrel', () => new THREE.CylinderGeometry(0.08, 0.1, 0.9, 8)), m2, 0, s); barrel.rotation.x = Math.PI / 2; barrel.position.z = 0.35 * s;
    mesh(B.chest, geo('turHead', () => new THREE.SphereGeometry(0.3, 12, 8)), m1, 0, s);
  } else if (kind === 'drone') {
    B.hips.position.y = 1.4 * s;
    mesh(B.hips, geo('drone', () => new THREE.IcosahedronGeometry(0.35, 1)), m1, 0, s);
    mesh(B.hips, geo('droneEye', () => new THREE.SphereGeometry(0.12, 10, 8)), m2, 0, s).position.z = 0.3 * s;
  } else if (kind === 'crystal') {
    mesh(B.hips, geo('cryst', () => new THREE.OctahedronGeometry(0.6, 0)), m2, 0.2, s).scale.set(0.8 * s, 1.6 * s, 0.8 * s);
  } else if (kind === 'beast') {
    const body = mesh(B.hips, geo('beast', () => new THREE.CapsuleGeometry(0.25, 0.7, 4, 10)), m1, -0.2, s); body.rotation.x = Math.PI / 2;
    mesh(B.hips, headG, m2, 0, s * 1.2).position.set(0, 0, 0.6 * s);
    for (const k of ['legL', 'legR', 'armL', 'armR']) mesh(B[k], limbG, m1, -0.2 * s, s * 1.2);
    B.hips.position.y = 0.65 * s;
  } else {
    mesh(B.spine, torsoG, m1, 0.2 * s, s);
    mesh(B.head, headG, m2, 0.1 * s, s);
    for (const sd of ['L', 'R']) {
      mesh(B['arm' + sd], limbG, m1, -0.15 * s, s); mesh(B['el' + sd], limbG, m2, -0.15 * s, s);
      mesh(B['leg' + sd], limbG, m1, -0.22 * s, s * 1.25); mesh(B['kn' + sd], limbG, m1, -0.22 * s, s * 1.25);
    }
  }
  return {
    root, bones: B, height: h, radius: o.radius || clamp(0.42 * s, 0.35, 1.4), headY: h * 0.95, glowMats: [m2], materials: mats, updaters: [], fallback: true,
    setTint(hex) { mats.forEach((m, i) => { if (hex == null) { m.emissive.copy(baseEm[i]); m.emissiveIntensity = i === 1 && o.glow ? 0.8 : 0; } else { m.emissive.set(hex); m.emissiveIntensity = 0.9; } }); },
    dispose() { mats.forEach(m => m.dispose()); },
  };
}

/** Minimal time-based animator: fires onHit/onEnd and swings limbs a bit. */
function fallbackAnimator(rig) {
  let cur = 'idle', t = 0, dur = 0, opts = null, fired = false, move = 0, ph = 0, clock = 0;
  const B = rig.bones || {};
  const setX = (b, v) => { if (b) b.rotation.x = fin(v); };
  return {
    get current() { return cur; },
    play(name, o = {}) { cur = name; t = 0; dur = clipDur(name) / (o.speed || 1); opts = o; fired = false; },
    update(dt) {
      clock += dt;
      if (opts) {
        t += dt;
        if (!fired && t >= dur * (opts.hitAt ?? 0.45)) { fired = true; try { opts.onHit?.(); } catch (e) { warnOnce('fbanim.onHit', e); } }
        if (t >= dur && !opts.loop) { const end = opts.onEnd; opts = null; cur = 'idle'; try { end?.(); } catch (e) { warnOnce('fbanim.onEnd', e); } }
      }
      ph += dt * 9 * Math.max(0.15, move);
      const sw = Math.sin(ph) * 0.7 * move;
      setX(B.legL, sw); setX(B.legR, -sw); setX(B.knL, -Math.max(0, -sw)); setX(B.knR, -Math.max(0, sw));
      const k = opts && dur > 0 ? clamp(t / dur, 0, 1) : 0;
      const act = cur.startsWith('attack_') || cur.startsWith('skill_');
      setX(B.armL, act ? Math.sin(k * Math.PI) * 1.2 : -sw * 0.8);
      setX(B.armR, act ? Math.sin(k * Math.PI) * 1.6 : sw * 0.8);
      if (B.hips) B.hips.rotation.x = cur === 'dead' ? -clamp(k * 2, 0, 1) * 1.4 : 0;
      for (const f of rig.updaters || []) { try { f(dt, clock); } catch (e) { warnOnce('rig.updater', e); } }
    },
    setMove(v) { move = clamp(fin(v), 0, 1); },
    duration(n) { return clipDur(n); },
    dispose: noop,
  };
}

function fallbackArena() {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#0b1022');
  scene.fog = new THREE.Fog('#0b1022', 30, 80);
  scene.add(new THREE.HemisphereLight('#9fc4ff', '#202030', 1.1));
  const dl = new THREE.DirectionalLight('#ffffff', 1.4); dl.position.set(8, 16, 6); scene.add(dl);
  const ground = new THREE.Mesh(new THREE.CircleGeometry(30, 48), new THREE.MeshStandardMaterial({ color: '#1c2438', roughness: 0.9 }));
  ground.rotation.x = -Math.PI / 2; scene.add(ground);
  const ring = new THREE.Mesh(new THREE.RingGeometry(23.6, 24, 64), new THREE.MeshBasicMaterial({ color: '#3fd0ff', transparent: true, opacity: 0.5 }));
  ring.rotation.x = -Math.PI / 2; ring.position.y = 0.02; scene.add(ring);
  const spawnPoints = [];
  for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU; spawnPoints.push(new THREE.Vector3(Math.sin(a) * 14, 0, Math.cos(a) * 14 - 2)); }
  return {
    scene, bounds: { radius: 24 }, spawnPoints, heroSpawn: new THREE.Vector3(0, 0, 10), fallback: true,
    update: noop,
    dispose() { scene.traverse(o => { o.geometry?.dispose?.(); o.material?.dispose?.(); }); },
  };
}

/** Simple chase-and-hit AI used when ai.js is missing or broken. */
function fallbackAI(u, ctx) {
  let nextAtk = ctx.time + rnd(0.4, 1.4), skillAt = ctx.time + rnd(3, 6), dodgeAt = ctx.time + rnd(3, 6);
  return {
    fallback: true,
    update(dt) {
      const t = ctx.time;
      if (t < u.busyUntil) return;
      if (u.state === 'attack' || u.state === 'skill' || u.state === 'hit' || u.state === 'dodge') u.state = 'idle';
      const tgt = ctx.nearest(u, 60);
      if (!tgt) { u.vel.set(0, 0, 0); return; }
      const dx = tgt.pos.x - u.pos.x, dz = tgt.pos.z - u.pos.z, d = Math.hypot(dx, dz) || 1;
      u.facing = lerpAng(u.facing, Math.atan2(dx, dz), Math.min(1, dt * 8));
      const hit = u.combo[u.comboIdx % u.combo.length] || FALLBACK_HERO_HIT;
      const reach = (hit.range || 1.8) + tgt.radius * 0.5;
      const spd = u.effSpd;
      if (spd > 0 && d > reach * 0.85) {
        u.vel.set((dx / d) * spd, 0, (dz / d) * spd); u.state = 'move';
        return;
      }
      u.vel.set(0, 0, 0);
      if (u.kind === 'hero' && t >= dodgeAt && tgt.state === 'skill' && d < 6) { dodgeAt = t + rnd(3, 6); ctx.dodge(u, _v1.set(-dz / d, 0, dx / d)); return; }
      if (t >= skillAt && u.skillDefs.length) {
        skillAt = t + rnd(3, 7);
        for (let i = u.skillDefs.length - 1; i >= 0; i--) {
          if (u.cds[i] > 0) continue;
          if (ctx._castSkill(u, i)) return;
        }
      }
      if (t >= nextAtk) {
        ctx._basicHit(u, hit, u.comboIdx);
        u.comboIdx = (u.comboIdx + 1) % Math.max(1, u.combo.length);
        nextAtk = t + (u.kind === 'hero' || u.kind === 'summon' ? rnd(0.5, 0.8) : rnd(1.2, 2.0));
      }
    },
  };
}

/** Fallback basic hit (skills.js missing): melee cone or projectile at the animation's hit frame. */
function fallbackBasicHit(ctx, u, hit) {
  const name = hit.anim || 'punch';
  const color = hit.proj?.color || u.fxColor || u.color || '#ffffff';
  u.state = 'attack';
  u.busyUntil = ctx.time + animDur(u, 'attack_' + name) * 0.85;
  u.anim.play('attack_' + name, {
    hitAt: 0.45, onHit: () => {
      if (!u.alive) return;
      if (hit.proj) {
        ctx.spawnProjectile({ src: u, dir: _v2.set(Math.sin(u.facing), 0, Math.cos(u.facing)).clone(), speed: hit.proj.speed || 22, range: hit.range || 10, radius: hit.proj.size || 0.25, mult: hit.dmg || 1, color, kind: hit.proj.kind || 'bolt', fx: hit.fx });
      } else {
        for (const t of ctx.inCone(u, hit.range || 2, hit.arc || 100)) ctx.damage(u, t, hit.dmg || 1, { knock: hit.knock, fx: hit.fx, kind: 'basic' });
        ctx.fx.slash(_v1.copy(u.pos).setY(u.rig.height * 0.55).clone(), u.facing, { color, radius: hit.range || 2, arc: hit.arc || 100 });
      }
      ctx.audio.play(hit.sfx || (hit.proj ? 'shoot' : 'punch'));
    },
  });
  return true;
}

/** Fallback skill (skills.js missing): generic effect by type. */
function fallbackCastSkill(ctx, u, sk) {
  const p = sk.params || {}, color = u.fxColor || sk.color || u.color || '#66e0ff';
  u.state = 'skill';
  u.busyUntil = ctx.time + Math.min(1.2, animDur(u, 'skill_' + (sk.anim || 'cast')));
  if (sk.ult) { ctx.slowmo(0.4, 0.5); ctx.shake(0.6); ctx.fx.flash(color, 0.4); }
  u.anim.play('skill_' + (sk.anim || 'cast'), {
    hitAt: 0.5, onHit: () => {
      if (!u.alive) return;
      const power = sk.power || 2.5;
      const at = u.pos.clone();
      switch (sk.type) {
        case 'heal': for (const a of (p.team ? ctx.alliesOf(u) : [u])) ctx.heal(a, p.amount || 0.2); break;
        case 'shield': for (const a of (p.team ? ctx.alliesOf(u) : [u])) ctx.addBuff(a, { id: sk.id, stat: 'shield', value: p.amount || 0.2, time: p.duration || 6 }); break;
        case 'buff': for (const a of (p.team ? ctx.alliesOf(u) : [u])) ctx.addBuff(a, { id: sk.id, stat: p.stat || 'atk', value: p.value || 0.2, time: p.duration || 6 }); break;
        case 'summon': for (let i = 0; i < (p.count || 1); i++) ctx.spawnUnit({ ...(p.unit || {}), kind: 'summon', summonKind: p.unit?.kind || 'wolf', owner: u, lifetime: p.duration || 10 }, u.side, at.clone().add(_v1.set(rnd(-2, 2), 0, rnd(-2, 2)))); break;
        case 'projectile': case 'barrage': {
          const n = p.count || 3, spread = ((p.spread || 25) * Math.PI) / 180;
          for (let i = 0; i < n; i++) {
            const a = u.facing + (n > 1 ? (i / (n - 1) - 0.5) * spread : 0);
            ctx.spawnProjectile({ src: u, dir: new THREE.Vector3(Math.sin(a), 0, Math.cos(a)), speed: p.speed || 20, range: 16, radius: 0.3, mult: power / n, color, kind: p.kind || 'orb', pierce: p.pierce, homing: p.homing, fx: sk.fx });
          }
          break;
        }
        default: {
          const r = p.radius || p.range || p.length || p.dist || 4.5;
          if (sk.type === 'cone' || sk.type === 'beam' || sk.type === 'dash') at.add(_v1.set(Math.sin(u.facing), 0, Math.cos(u.facing)).multiplyScalar(r * 0.5));
          for (const t of ctx.inRadius(at, r, u.side === 'hero' ? 'enemy' : 'hero')) ctx.damage(u, t, power, { kind: 'skill', fx: sk.fx, knock: 3 });
          ctx.fx.explosion(at, { color, radius: r });
          ctx.shake(sk.ult ? 0.6 : 0.25);
        }
      }
      ctx.fx.byKey(sk.fx || 'energy', at, { color });
      ctx.audio.play(sk.sfx || 'magic');
    },
  });
  return true;
}

/** Keyboard-only controls used when hud.js is missing in the browser. */
function keyboardControls() {
  const keys = new Set(), presses = new Set();
  const map = { KeyJ: 'attack', KeyK: 'skill1', KeyL: 'skill2', KeyI: 'skill3', KeyU: 'ult', Space: 'dodge', Digit1: 'switch1', Digit2: 'switch2', Escape: 'pause' };
  const kd = (e) => { keys.add(e.code); const n = map[e.code]; if (n && !e.repeat) presses.add(n); };
  const ku = (e) => keys.delete(e.code);
  window.addEventListener('keydown', kd); window.addEventListener('keyup', ku);
  const move = { x: 0, y: 0 };
  const k = (...c) => (c.some(x => keys.has(x)) ? 1 : 0);
  return {
    move,
    update() {
      move.x = k('KeyD', 'ArrowRight') - k('KeyA', 'ArrowLeft'); move.y = k('KeyW', 'ArrowUp') - k('KeyS', 'ArrowDown');
      const l = Math.hypot(move.x, move.y); if (l > 1) { move.x /= l; move.y /= l; }
    },
    pressed(n) { const h = presses.has(n); presses.delete(n); return h; },
    held(n) { for (const c in map) if (map[c] === n && keys.has(c)) return true; return false; },
    dispose() { window.removeEventListener('keydown', kd); window.removeEventListener('keyup', ku); },
  };
}

/** Autoplay bot controls for sim(): walks to the nearest enemy, attacks, uses ready skills, dodges, switches. */
function botControls() {
  const press = new Set();
  const move = { x: 0, y: 0 };
  let think = 0, holdAtk = false;
  return {
    move, bot: true,
    update(dt, ctx) {
      move.x = 0; move.y = 0; holdAtk = false;
      const p = ctx.player; if (!p || !p.alive) return;
      const tgt = ctx.nearest(p, 80);
      if (!tgt) return;
      const dx = tgt.pos.x - p.pos.x, dz = tgt.pos.z - p.pos.z, d = Math.hypot(dx, dz) || 1;
      const reach = Math.max(1.6, (p.combo[0]?.range || 2) * 0.8);
      if (d > reach) { // world dir → camera-relative input
        const wx = dx / d, wz = dz / d;
        move.x = wx * _camR.x + wz * _camR.z; move.y = wx * _camF.x + wz * _camF.z;
      } else holdAtk = true;
      press.add('attack');
      think -= dt; if (think > 0) return; think = 0.4;
      for (let i = 3; i >= 0; i--) if (p.skillDefs[i] && !(p.cds[i] > 0) && d < 9 && Math.random() < 0.6) { press.add(SKILL_KEYS[i]); break; }
      if (d < 3 && Math.random() < 0.08) press.add('dodge');
      if (p.hp / p.maxHp < 0.3 && ctx.switchCd <= 0) press.add('switch1');
    },
    pressed(n) { const h = press.has(n); press.delete(n); return h; },
    held(n) { return n === 'attack' && holdAtk; },
    dispose: noop,
  };
}

// ------------------------------------------------------------------ projectiles (shared resources)
const PROJ_MAT = new Map();
function projMats(color) {
  let m = PROJ_MAT.get(color);
  if (!m) {
    m = {
      core: new THREE.MeshBasicMaterial({ color: new THREE.Color(color).lerp(new THREE.Color('#ffffff'), 0.55), transparent: true, opacity: 0.95, depthWrite: false, blending: THREE.AdditiveBlending }),
      glow: new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.35, depthWrite: false, blending: THREE.AdditiveBlending }),
    };
    PROJ_MAT.set(color, m);
  }
  return m;
}
const PROJ_SHAPE = { bolt: [1, 1, 3.2], bullet: [0.7, 0.7, 2.6], arrow: [0.5, 0.5, 4.5], blade: [2.2, 0.35, 1.2], rope: [0.45, 0.45, 5], orb: [1, 1, 1] };

// ------------------------------------------------------------------ battle
function emptyResult(quit) { return { win: false, stars: 0, time: 0, kills: 0, damageDealt: 0, bossDamage: 0, heroHpLeft: [], quit: !!quit }; }

export function startBattle(config = {}) {
  return new Promise((resolve) => {
    let b;
    try { b = createBattle(config, { headless: false }); }
    catch (e) { console.error('[battle] start failed', e); resolve(emptyResult(true)); return; }
    b.onEnd = resolve;
    b.unsubFrame = onFrame((dt) => b.step(dt));
  });
}

/**
 * Headless battle for Node tests: no renderer/DOM, bot-controlled player.
 * Returns the Result plus { finished, errors, wave }.
 */
export function sim(config = {}, seconds = 60, opts = {}) {
  const b = createBattle(config, { headless: true, controls: opts.controls });
  const dt = opts.dt || 1 / 30;
  let res = null;
  b.onEnd = (r) => { res = r; };
  for (let t = 0; t < seconds && !res; t += dt) b.step(dt);
  const finished = !!res;
  if (!res) res = b.forceFinish();
  return Object.assign(res, { finished, errors: b.errors, wave: b.ctx.wave, unitsLeft: b.ctx.units.length });
}

/** Headless battle handle for tests/tools: { ctx, step(dt), finish() → Result }. Player is bot-driven unless opts.controls. */
export function makeSimCtx(config = {}, opts = {}) {
  const b = createBattle(config, { headless: true, controls: opts.controls });
  return { ctx: b.ctx, step: (dt = 1 / 30) => b.step(dt), finish: () => b.forceFinish(), errors: b.errors, set onEnd(fn) { b.onEnd = fn; } };
}

function createBattle(config, env) {
  const headless = !!env.headless;
  const S = safe('getS', () => getS(), null) || {};
  const mods = config.modifiers || {};
  const shakeOn = S.settings?.shake !== false;
  const quality = headless ? 'low' : (R.quality || 'medium');
  const HERO = HeroM.HERO || {};
  const ENEMIES = EnmM.ENEMIES || {};

  // ---------- arena ----------
  let arena = headless ? null : safe('buildArena', () => ArenaM.buildArena?.(config.arena || 'sehir', quality), null);
  if (headless && ArenaM.buildArena) arena = safe('buildArena(headless)', () => ArenaM.buildArena(config.arena || 'sehir', 'low'), null);
  if (!arena || !(arena.scene instanceof THREE.Object3D)) arena = fallbackArena();
  const scene = arena.scene;
  const boundR = fin(arena.bounds?.radius, 24);
  const spawnPts = (arena.spawnPoints && arena.spawnPoints.length) ? arena.spawnPoints : ringPoints(8, 14);
  const heroSpawn = arena.heroSpawn ? arena.heroSpawn.clone() : new THREE.Vector3(0, 0, 10);
  const camera = new THREE.PerspectiveCamera(55, 16 / 9, 0.1, 500);
  if (!headless && R.renderer) { const s = R.renderer.getSize(_s2); if (s.x && s.y) camera.aspect = s.x / s.y; }

  // camera yaw: from hero spawn toward the arena center (fixed, so joystick directions stay stable)
  const camDir = new THREE.Vector3(-heroSpawn.x, 0, -heroSpawn.z);
  if (camDir.lengthSq() < 1) camDir.set(0, 0, -1);
  camDir.normalize();

  // ---------- services ----------
  const fx = safeObj(headless ? null : safe('createFX', () => FxM.createFX?.(scene, camera), null), 'fx', FX_DEFAULTS);
  const audio = safeObj(headless ? null : AudM.audio, 'audio');
  let controlsReal = env.controls || null;
  if (!controlsReal) controlsReal = (headless || (typeof location !== 'undefined' && /[?&]bot/.test(location.search))) ? botControls() : (safe('createControls', () => HudM.createControls?.(), null) || safe('keyboardControls', () => keyboardControls(), null));
  const controls = safeObj(controlsReal, 'controls', CTRL_DEFAULTS);
  let hud = safeObj(null, 'hud'); // replaced by the real HUD once the first hero is on the field

  // ---------- state ----------
  const units = [];
  const graveyard = [];
  const projectiles = [], projPool = [];
  const timers = [];
  let uidN = 0, realTime = 0, elapsed = 0;
  let slowmoT = 0, slowmoScale = 1, hitstopT = 0, shakeAmt = 0;
  let paused = false, ending = null, disposed = false, finished = false, result = null;
  let camFocus = null;
  const errors = [];

  const ctx = {
    THREE, scene, camera, arena, time: 0, dt: 0, units, player: null, fx, audio, config,
    team: [], benched: [], enemyBench: [], boss: null, bosses: [], wave: 0, totalWaves: 0, timeLeft: null, elapsed: 0,
    combo: 0, comboAt: -9, switchCd: 0, switchCdMax: 3, kills: 0, damageDealt: 0, bossDamage: 0,
    mode: config.mode, ended: false, controls, hud: null, activeIndex: 0, teamIndex: 0, waves: 0,
  };
  ctx.camBasis = { f: _camF, r: _camR };

  // ---------- module bridges ----------
  const hasSkills = typeof SkM.basicHit === 'function' && typeof SkM.castSkill === 'function';
  ctx._basicHit = (u, hit, idx) => {
    if (hasSkills) { try { const r = SkM.basicHit(ctx, u, hit, idx); if (r !== false) return true; } catch (e) { warnOnce('skills.basicHit', e); } }
    return fallbackBasicHit(ctx, u, hit);
  };
  ctx._castSkill = (u, i) => {
    const sk = u.skillDefs[i]; if (!sk || u.cds[i] > 0 || !u.alive || u.stunUntil > ctx.time) return false;
    const before = u.busyUntil;
    let ok = false;
    if (hasSkills) { try { ok = SkM.castSkill(ctx, u, sk) !== false; } catch (e) { warnOnce('skills.castSkill', e); ok = fallbackCastSkill(ctx, u, sk); } }
    else ok = fallbackCastSkill(ctx, u, sk);
    if (!ok) return false;
    u.cds[i] = fin(sk.cd, sk.ult ? 24 : 8); u.cdMax[i] = u.cds[i];
    if (!(u.busyUntil > before) || u.busyUntil <= ctx.time) u.busyUntil = ctx.time + Math.min(1.2, animDur(u, 'skill_' + (sk.anim || 'cast')));
    u.state = 'skill';
    if (u.side === 'hero') emit('heroUsedSkill', { heroId: u.def?.id, skillId: sk.id, idx: i, ult: !!sk.ult, side: u.side, kind: u.kind });
    return true;
  };

  // ---------- unit factory ----------
  function finishRig(rig, fbOpts) {
    if (!rig || !(rig.root instanceof THREE.Object3D)) rig = fallbackRig(fbOpts);
    rig.bones = rig.bones || {};
    rig.height = fin(rig.height, fbOpts.height || 1.8);
    rig.radius = fin(rig.radius, clamp(rig.height * 0.24, 0.35, 1.4));
    if (typeof rig.setTint !== 'function') rig.setTint = noop;
    if (!rig.updaters) rig.updaters = [];
    return rig;
  }
  function makeAnimator(rig, style) {
    const a = safe('createAnimator', () => AnimM.createAnimator?.(rig, style), null);
    const real = a && typeof a.play === 'function' && typeof a.update === 'function' ? a : fallbackAnimator(rig);
    return safeObj(real, 'anim', { duration: (n) => clipDur(n) });
  }

  function makeUnit(o) {
    const rig = o.rig;
    const u = {
      id: o.id, uid: ++uidN, side: o.side, def: o.def, kind: o.kind, rig, anim: o.anim,
      vel: new THREE.Vector3(), hp: o.hp, maxHp: o.hp, base: { atk: o.atk, def: o.defn, crit: o.crit, spd: o.spd },
      shield: 0, buffs: [], cds: [0, 0, 0, 0], cdMax: [1, 1, 1, 1], comboIdx: 0, state: 'idle', busyUntil: 0, invulnUntil: 0,
      stunUntil: 0, slowUntil: 0, slowFactor: 1, radius: rig.radius, alive: true, level: o.level || 1, stars: o.stars || 1,
      ai: null, heroDef: o.heroDef || null, skillDefs: o.skills || [], combo: o.combo && o.combo.length ? o.combo : [FALLBACK_HERO_HIT],
      color: o.color || '#66e0ff', fxColor: o.fxColor || null, tint: null, headY: fin(rig.headY, rig.height * 0.95),
      benched: false, hidden: false, target: null, owner: o.owner || null, expireAt: o.expireAt || 0,
      // internals
      _bs: { atk: 0, def: 0, crit: 0, spd: 0, dmgTaken: 0 }, _knock: new THREE.Vector3(), _lunge: new THREE.Vector3(), _lungeUntil: 0,
      _tintUntil: 0, _mv: 0, _dodgeDir: new THREE.Vector3(), _dodgeUntil: 0, dodgeCd: 0, _deadAt: 0, _buffered: false, _bufAt: 0,
      _chainAt: 0, _lastAtkEnd: -9, _aiErr: 0, _prevX: 0, _prevZ: 0,
    };
    Object.defineProperties(u, {
      pos: { get() { return this.rig.root.position; }, enumerable: true },
      facing: { get() { return this.rig.root.rotation.y; }, set(v) { if (Number.isFinite(v)) this.rig.root.rotation.y = v; }, enumerable: true },
      atk: { get() { return this.base.atk * Math.max(0.1, 1 + this._bs.atk); }, set(v) { if (Number.isFinite(v)) this.base.atk = v; }, enumerable: true },
      def: { get() { return this.base.def * Math.max(0, 1 + this._bs.def); }, set(v) { if (Number.isFinite(v)) this.base.def = v; }, enumerable: true },
      crit: { get() { return this.base.crit + this._bs.crit; }, set(v) { if (Number.isFinite(v)) this.base.crit = v; }, enumerable: true },
      spd: { get() { return this.base.spd * Math.max(0.1, 1 + this._bs.spd); }, set(v) { if (Number.isFinite(v)) this.base.spd = v; }, enumerable: true },
      effSpd: { get() { return this.stunUntil > ctx.time ? 0 : this.spd * (this.slowUntil > ctx.time ? this.slowFactor : 1); }, enumerable: true },
    });
    // CONTRACT lists Unit.def as the definition object; the defense stat is exposed as `defense` (base.def × buffs).
    Object.defineProperty(u, 'defense', { get() { return this.base.def * Math.max(0, 1 + this._bs.def); }, enumerable: true });
    if (o.ult) { u.cds[3] = fin(o.skills?.[3]?.cd, 24) * 0.5; }
    for (let i = 0; i < 4; i++) u.cdMax[i] = fin(o.skills?.[i]?.cd, 8);
    u._prevX = u.pos.x; u._prevZ = u.pos.z;
    return u;
  }

  function heroUnit(heroId, side, lvlOpts) {
    const def = HERO[heroId] || fallbackHeroDef(heroId);
    const hs = side === 'hero' ? S.heroes?.[heroId] : null;
    const costumeId = hs?.costume || 'base';
    const cos = safe('costumeDef', () => HeroM.costumeDef?.(heroId, costumeId), null);
    let st = null;
    if (lvlOpts) st = safe('heroStatsAt', () => ProgM.heroStatsAt?.(heroId, lvlOpts.level || 1, lvlOpts.stars || 1, lvlOpts.tier || 1), null);
    else st = safe('heroStats', () => ProgM.heroStats?.(heroId), null);
    if (!st || !(st.hp > 0)) {
      const b = def.base || {}, L = lvlOpts?.level || hs?.level || 1, St = lvlOpts?.stars || hs?.stars || 1, T = lvlOpts?.tier || hs?.tier || 1;
      const m = (1 + 0.08 * (L - 1)) * (1 + 0.15 * (St - 1)) * (1 + 0.12 * (T - 1));
      st = { hp: (b.hp || 1200) * m, atk: (b.atk || 120) * m, def: (b.def || 60) * m, crit: b.crit || 10, spd: b.spd || 6 };
    }
    const hpM = side === 'hero' ? fin(mods.heroHp, 1) : fin(mods.enemyHp, 1);
    const atkM = side === 'hero' ? fin(mods.heroAtk, 1) : fin(mods.enemyAtk, 1);
    const fxColor = cos?.fxColor || null;
    const skills = (def.skills || []).map((s, i) => {
      let mult = 1;
      if (side === 'hero') mult = fin(safe('skillMult', () => ProgM.skillMult?.(heroId, i), 1), 1);
      else mult = 1 + 0.06 * Math.floor((lvlOpts?.level || 1) / 10);
      return { ...s, name: cos?.skillNames?.[s.id] || s.name, color: fxColor || s.color, power: fin(s.power, 2.5) * mult };
    });
    const rig = finishRig(safe('buildHero', () => HumM.buildHero?.(def, costumeId), null), { height: def.model?.height || 1.8, color: def.model?.colors?.primary, color2: def.model?.colors?.secondary, glow: def.model?.colors?.glow });
    const anim = makeAnimator(rig, cos?.anim || def.anim || 'brawler');
    const u = makeUnit({
      id: heroId, side, def, kind: 'hero', rig, anim, heroDef: def, skills, combo: def.basic?.combo,
      hp: Math.round(st.hp * hpM), atk: st.atk * atkM, defn: st.def, crit: fin(st.crit, 10), spd: fin(st.spd, 6) * (side === 'enemy' ? fin(mods.enemySpd, 1) : 1),
      level: lvlOpts?.level || hs?.level || 1, stars: lvlOpts?.stars || hs?.stars || 1, color: def.model?.colors?.glow || def.model?.colors?.primary, fxColor, ult: true,
    });
    u.power = st.power || 0;
    return u;
  }

  function enemyUnit(id, level, elite, isBoss) {
    const def = ENEMIES[id] || { ...FALLBACK_ENEMY, id, kind: isBoss ? 'boss' : 'minion', name: isBoss ? 'Karanlık Dev' : FALLBACK_ENEMY.name, base: isBoss ? { hp: 6000, atk: 90, def: 60, spd: 3 } : FALLBACK_ENEMY.base };
    const lv = Math.max(1, level || 1);
    const sc = 1 + 0.09 * (lv - 1);
    const b = def.base || FALLBACK_ENEMY.base;
    let kind = isBoss ? 'boss' : (def.kind || 'minion');
    if (elite && kind === 'minion') kind = 'elite';
    // balance (integrator): bosses felt too tanky for a starter team; scale boss hp/atk down
    const eM = elite ? { hp: 2.6, atk: 1.3 } : kind === 'boss' ? { hp: 0.6, atk: 0.75 } : { hp: 1, atk: 1 };
    const rig = finishRig(safe('buildEnemy', () => EnmM.buildEnemy?.(id), null), { height: (def.model?.height || 1.8) * (def.scale || 1), color: def.color, glow: def.color, kind: def.model?.body === 'beast' ? 'beast' : 'humanoid' });
    if (elite && def.kind === 'minion') { rig.root.scale.multiplyScalar(1.22); rig.radius *= 1.22; rig.height *= 1.22; }
    const anim = makeAnimator(rig, def.anim || 'brawler');
    const u = makeUnit({
      id, side: 'enemy', def, kind, rig, anim, skills: (def.skills || []).map(s => ({ ...s })), combo: def.attack ? [def.attack] : null,
      hp: Math.round(fin(b.hp, 350) * sc * eM.hp * fin(mods.enemyHp, 1)), atk: fin(b.atk, 45) * sc * eM.atk * fin(mods.enemyAtk, 1),
      defn: fin(b.def, 30) * sc * fin(mods.enemyDef, 1), crit: fin(b.crit, 5), spd: fin(b.spd, 3.5) * fin(mods.enemySpd, 1), level: lv, color: def.color,
    });
    u.elite = !!elite;
    return u;
  }

  function summonUnit(d, side, pos) {
    const owner = d.owner || null;
    const sk = d.summonKind || (['wolf', 'turret', 'drone', 'clone', 'crystal'].includes(d.kind) ? d.kind : 'wolf');
    const fracOr = (v, ref, dflt) => (v > 5 ? v : fin(ref, 100) * fin(v, dflt));
    const hp = d.base?.hp || fracOr(d.hp, owner?.maxHp, 0.3);
    const atk = d.base?.atk || fracOr(d.atk, owner?.atk, 0.4);
    let rig = null;
    if (d.rig && d.rig.root) rig = d.rig;
    else if (d.id && ENEMIES[d.id]) rig = safe('buildEnemy(summon)', () => EnmM.buildEnemy?.(d.id), null);
    else if (d.model) rig = safe('buildFromSpec', () => HumM.buildFromSpec?.(d.model), null);
    rig = finishRig(rig, { height: d.model?.height || (sk === 'wolf' ? 1.1 : sk === 'drone' ? 0.9 : sk === 'turret' ? 1.2 : 1.8), color: '#2a3140', color2: d.color, glow: d.color, kind: sk === 'wolf' ? 'beast' : sk === 'clone' ? 'humanoid' : sk });
    if (d.scale && d.scale !== 1) rig.root.scale.multiplyScalar(d.scale);
    const anim = makeAnimator(rig, d.anim || 'brawler');
    const u = makeUnit({
      id: d.id || 'summon_' + sk, side, def: { ...d, kind: sk, ai: d.ai }, kind: d.unitKind === 'enemy' ? 'minion' : 'summon', rig, anim,
      skills: d.skills || [], combo: d.attack ? [d.attack] : (d.combo || null), hp: Math.round(hp), atk, defn: fin(d.base?.def, fin(owner?.defense, 40) * 0.6),
      crit: fin(d.base?.crit, 5), spd: d.stationary || sk === 'turret' || sk === 'crystal' ? 0 : fin(d.base?.spd, fin(owner?.spd, 6) * 1.1),
      level: d.level || owner?.level || 1, color: d.color, owner, expireAt: d.lifetime ? ctx.time + d.lifetime : 0,
    });
    if (pos) u.pos.copy(pos); u.pos.y = 0;
    if (owner) u.facing = owner.facing;
    return u;
  }

  function attachAI(u) {
    const a = safe('createAI', () => AIM.createAI?.(u, ctx), null);
    u.ai = a && typeof a.update === 'function' ? a : fallbackAI(u, ctx);
  }
  function addUnit(u) { scene.add(u.rig.root); units.push(u); u._prevX = u.pos.x; u._prevZ = u.pos.z; return u; }

  // ---------- queries ----------
  const targetable = (u) => u.alive && !u.benched && !u.hidden && !u.untargetable;
  function enemiesOf(unit) { const out = []; for (const u of units) if (u.side !== unit.side && targetable(u)) out.push(u); return out; }
  function alliesOf(unit) { const out = []; for (const u of units) if (u.side === unit.side && targetable(u)) out.push(u); return out; }
  function nearest(unit, maxDist = Infinity) {
    let best = null, bd = maxDist;
    for (const u of units) {
      if (u.side === unit.side || !targetable(u)) continue;
      const d = distXZ(u.pos, unit.pos) - u.radius * 0.5;
      if (d < bd || (best === null && d <= bd)) { bd = d; best = u; }
    }
    return best;
  }
  function inRadius(center, r, side) {
    const out = [];
    for (const u of units) { if (!targetable(u) || (side && u.side !== side)) continue; if (distXZ(u.pos, center) <= r + u.radius) out.push(u); }
    return out;
  }
  function inCone(unit, range, arcDeg = 90, side) {
    const out = []; const half = ((arcDeg || 90) * Math.PI) / 360;
    for (const u of units) {
      if (u === unit || !targetable(u)) continue;
      if (side ? u.side !== side : u.side === unit.side) continue;
      const dx = u.pos.x - unit.pos.x, dz = u.pos.z - unit.pos.z, d = Math.hypot(dx, dz);
      if (d > range + u.radius) continue;
      if (d < unit.radius + u.radius + 0.3 || arcDeg >= 360 || Math.abs(wrapAng(Math.atan2(dx, dz) - unit.facing)) <= half + Math.atan2(u.radius, Math.max(d, 0.01))) out.push(u);
    }
    return out;
  }

  // ---------- buffs ----------
  function recomputeBuffs(u) {
    const s = u._bs; s.atk = s.def = s.crit = s.spd = s.dmgTaken = 0;
    for (const b of u.buffs) if (b.stat in s) s[b.stat] += fin(b.value);
  }
  function addBuff(unit, b = {}) {
    if (!unit || !unit.alive) return null;
    const stat = b.stat || 'atk';
    const time = fin(b.time ?? b.duration, 5);
    const id = b.id || stat;
    const old = unit.buffs.findIndex(x => x.id === id && x.stat === stat);
    if (old >= 0) { const ob = unit.buffs[old]; if (ob.stat === 'shield') unit.shield = Math.max(0, unit.shield - ob.amt); unit.buffs.splice(old, 1); }
    const nb = { id, stat, value: fin(b.value), time, until: ctx.time + time, src: b.src || null };
    if (stat === 'shield') {
      nb.amt = nb.value <= 1.5 ? nb.value * unit.maxHp : nb.value; nb.value = nb.amt;
      unit.shield += nb.amt;
      if (unit.side === 'hero') audio.play('shield', { vol: 0.5 });
    }
    unit.buffs.push(nb);
    recomputeBuffs(unit);
    return nb;
  }
  function tickBuffs(u) {
    let changed = false;
    for (let i = u.buffs.length - 1; i >= 0; i--) {
      const b = u.buffs[i];
      b.time = b.until - ctx.time;
      if (b.time > 0 && !(b.stat === 'shield' && b.amt <= 0)) continue;
      if (b.stat === 'shield') u.shield = Math.max(0, u.shield - Math.max(0, b.amt));
      u.buffs.splice(i, 1); changed = true;
    }
    if (changed) recomputeBuffs(u);
  }

  // ---------- combat ops ----------
  function flash(u, hex = 0xffffff, dur = 0.08) { safe('rig.setTint', () => u.rig.setTint(hex)); u._tintUntil = ctx.time + dur; }
  function hitReact(target, mult, opts) {
    if (!target.alive || target.stunUntil > ctx.time) return;
    if (target.kind === 'boss' || target.state === 'skill' || target.superArmor) return;
    if (target.side === 'hero' && target.kind === 'hero') {
      if (target !== ctx.player || ((target.state === 'idle') && target.busyUntil <= ctx.time)) target.anim.play('hit');
      return;
    }
    if (target.kind === 'elite' && mult < 1.5 && !opts.knock) return;
    target.anim.play('hit');
    target.state = 'hit';
    target.busyUntil = Math.max(target.busyUntil, ctx.time + (target.kind === 'elite' ? 0.2 : 0.3));
  }

  function damage(src, target, mult = 1, opts = {}) {
    if (disposed || !target || !target.alive || target.benched) return 0;
    if (ending && !opts.force) return 0;
    if (target.invulnUntil > ctx.time) {
      if (target.side === 'hero' && ctx.time - (target._missAt ?? -9) > 0.5) { target._missAt = ctx.time; fx.text(target.pos.clone().setY(target.headY + 0.3), 'Kaçtı', '#9fe8ff'); }
      return 0;
    }
    const atk = src ? src.atk : fin(opts.atk, 100);
    const defStat = Math.max(0, target.defense);
    let dmg = atk * fin(mult, 1) * (100 / (100 + defStat)) * rnd(0.9, 1.1);
    const critChance = src ? clamp(fin(src.crit, 5) / 100, 0, 0.9) : 0;
    const crit = opts.crit === true || (opts.crit !== false && Math.random() < critChance);
    if (crit) dmg *= 1.6;
    dmg *= Math.max(0.1, 1 + target._bs.dmgTaken);
    if (!Number.isFinite(dmg) || dmg <= 0) return 0;
    dmg = Math.max(1, Math.round(dmg));
    // shield absorbs first
    let absorbed = 0;
    if (target.shield > 0) {
      absorbed = Math.min(target.shield, dmg);
      target.shield -= absorbed;
      let rem = absorbed;
      for (const b of target.buffs) if (b.stat === 'shield' && rem > 0) { const t = Math.min(b.amt, rem); b.amt -= t; rem -= t; }
    }
    const hpDmg = dmg - absorbed;
    target.hp = Math.max(0, target.hp - hpDmg);
    // bookkeeping
    if (src && src.side === 'hero') {
      ctx.damageDealt += dmg;
      if (target.kind === 'boss') ctx.bossDamage += dmg;
      if (src === ctx.player || src.owner === ctx.player) { ctx.combo = ctx.time - ctx.comboAt > 2 ? 1 : ctx.combo + 1; ctx.comboAt = ctx.time; }
    }
    // feedback
    flash(target, absorbed >= dmg ? 0x66ccff : 0xffffff);
    const numPos = target.pos.clone(); numPos.y += target.headY + 0.25; numPos.x += rnd(-0.3, 0.3);
    fx.number(numPos, dmg, { crit, color: target.side === 'hero' ? '#ff5a5a' : (crit ? '#ffd23a' : '#ffffff') });
    if (opts.fx && opts.kind !== 'skill') fx.burst(numPos.setY(target.pos.y + target.rig.height * 0.55), { color: src?.fxColor || src?.color || '#ffffff', count: crit ? 10 : 5, speed: 4, size: 0.12, life: 0.3, kind: 'spark' });
    if (!opts.silent) audio.play(crit || mult >= 1.8 ? 'hit_heavy' : 'hit', { vol: target.side === 'hero' ? 0.5 : 0.7, pitch: rnd(0.9, 1.1) });
    // knockback (away from source)
    const kn = fin(opts.knock, 0);
    if (kn > 0 && target.kind !== 'boss') {
      const from = src ? src.pos : (opts.from || target.pos);
      let dx = target.pos.x - from.x, dz = target.pos.z - from.z; const l = Math.hypot(dx, dz);
      if (l < 1e-3) { dx = Math.sin(src ? src.facing : 0); dz = Math.cos(src ? src.facing : 0); } else { dx /= l; dz /= l; }
      const k = kn * (target.kind === 'elite' ? 0.45 : target.kind === 'hero' ? 0.5 : 1) * 2.2;
      target._knock.x += dx * k; target._knock.z += dz * k;
    }
    if (opts.stun) stun(target, opts.stun);
    // hit-stop on heavy player hits / player being hit hard
    if (!opts.noHitstop && (src === ctx.player || target === ctx.player) && (crit || mult >= 1.6 || kn >= 3)) hitstop(src === ctx.player ? (mult >= 2.5 ? 80 : 50) : 40);
    if (target === ctx.player && hpDmg > target.maxHp * 0.06) shake(0.2);
    if (target.hp <= 0) kill(target, src);
    else if (hpDmg > 0) hitReact(target, mult, opts);
    return dmg;
  }

  function heal(unit, amount) {
    if (!unit || !unit.alive || disposed) return 0;
    let a = fin(amount);
    if (a > 0 && a <= 1) a *= unit.maxHp;
    a = Math.min(a, unit.maxHp - unit.hp);
    if (a <= 0) return 0;
    unit.hp += a;
    if (!unit.benched) fx.number(unit.pos.clone().setY(unit.pos.y + unit.headY + 0.3), Math.round(a), { heal: true, color: '#5dff8a' });
    return a;
  }
  function stun(unit, sec) {
    if (!unit || !unit.alive || !(sec > 0)) return;
    const s = sec * (unit.kind === 'boss' ? 0.35 : unit.kind === 'elite' ? 0.6 : unit.kind === 'hero' && unit.side === 'hero' ? 0.7 : 1);
    const was = unit.stunUntil > ctx.time;
    unit.stunUntil = Math.max(unit.stunUntil, ctx.time + s);
    unit.busyUntil = Math.max(unit.busyUntil, unit.stunUntil);
    unit.state = 'stun';
    if (unit.vel) unit.vel.set(0, 0, 0);
    if (!was) { unit.anim.play('stun', { loop: true }); fx.text(unit.pos.clone().setY(unit.pos.y + unit.headY + 0.6), 'Sersem!', '#ffd23a'); }
  }
  function slow(unit, factor, sec) {
    if (!unit || !unit.alive) return;
    const f = clamp(fin(factor, 0.5), 0.05, 1);
    unit.slowFactor = unit.slowUntil > ctx.time ? Math.min(unit.slowFactor, f) : f;
    unit.slowUntil = Math.max(unit.slowUntil, ctx.time + fin(sec, 2));
  }
  function shake(a) { if (shakeOn) shakeAmt = Math.min(1, Math.max(shakeAmt, fin(a))); }
  function hitstop(ms) { hitstopT = Math.max(hitstopT, clamp(fin(ms, 50), 0, 120) / 1000); }
  function slowmo(scale, sec) { slowmoScale = clamp(fin(scale, 0.5), 0.05, 1); slowmoT = Math.max(slowmoT, fin(sec, 0.5)); }
  function after(sec, fn) { timers.push({ at: ctx.time + Math.max(0, fin(sec)), fn }); }
  function wait(sec) { return new Promise(res => after(sec, res)); }
  function telegraph(o = {}) {
    const h = fx.telegraph(o) || { remove: noop };
    return new Promise((res) => after(fin(o.time, 1), () => { safe('telegraph.remove', () => h.remove?.()); res(); }));
  }

  function kill(u, src, silent) {
    if (!u || !u.alive) return;
    u.alive = false; u.hp = 0; u.state = 'dead'; u._deadAt = ctx.time; u.shield = 0;
    u.vel.set(0, 0, 0);
    safe('rig.setTint', () => u.rig.setTint(null));
    if (silent) { u._removeNow = true; return; }
    u.anim.play('dead');
    if (u.side === 'enemy' && u.kind !== 'summon') {
      ctx.kills++;
      emit('kill', { enemyId: u.def?.id || u.id, boss: u.kind === 'boss', side: u.side, kind: u.kind, hero: u.kind === 'hero' });
      fx.burst(u.pos.clone().setY(u.rig.height * 0.5), { color: u.color || '#a060ff', count: u.kind === 'boss' ? 60 : 14, speed: 5, size: 0.18, life: 0.6, kind: 'shard' });
    }
    if (u.kind === 'boss') { slowmo(0.3, 0.9); shake(0.8); fx.explosion(u.pos.clone().setY(1.5), { color: u.color || '#ff8040', radius: 6 }); audio.play('explosion'); }
    if (u.side === 'hero' && u.kind === 'hero') {
      audio.play('hit_heavy', { vol: 0.8, pitch: 0.7 });
      if (u === ctx.player) after(0.9, () => autoSwitch());
    }
    if (u.side === 'enemy' && u.kind === 'hero') after(1.2, () => nextEnemyHero());
  }
  function removeUnit(u) { if (!u) return; if (u.alive) kill(u, null, true); else u._removeNow = true; }

  function dodge(u, dir) {
    if (!u || !u.alive || u.stunUntil > ctx.time || u.dodgeCd > 0) return false;
    const d = _v1.copy(dir && Number.isFinite(dir.x) ? dir : { x: Math.sin(u.facing), y: 0, z: Math.cos(u.facing) }); d.y = 0;
    if (d.lengthSq() < 1e-4) d.set(Math.sin(u.facing), 0, Math.cos(u.facing));
    d.normalize();
    u._dodgeDir.copy(d); u._dodgeUntil = ctx.time + 0.3; u.invulnUntil = Math.max(u.invulnUntil, ctx.time + 0.4);
    u.busyUntil = ctx.time + 0.3; u.state = 'dodge'; u.dodgeCd = 1.2; u._buffered = false;
    u.facing = Math.atan2(d.x, d.z);
    u.anim.play('dodge');
    audio.play('dash', { vol: 0.6 });
    fx.burst(u.pos.clone().setY(0.4), { color: u.fxColor || u.color || '#9fe8ff', count: 8, speed: 2, size: 0.25, life: 0.35, kind: 'smoke' });
    return true;
  }

  // ---------- projectiles ----------
  const sphereG = geo('projSphere', () => new THREE.SphereGeometry(1, 10, 8));
  function spawnProjectile(o = {}) {
    if (disposed) return null;
    const src = o.src || null;
    const side = o.side || src?.side || 'hero';
    const color = o.color || src?.fxColor || src?.color || '#66e0ff';
    let p = projPool.pop();
    if (!p) {
      const g = new THREE.Group(); const core = new THREE.Mesh(sphereG); const glow = new THREE.Mesh(sphereG);
      glow.scale.setScalar(1.9); g.add(core, glow);
      p = { obj: g, core, glow, dir: new THREE.Vector3(), hit: new Set() };
    }
    const m = projMats(color); p.core.material = m.core; p.glow.material = m.glow;
    const r = clamp(fin(o.radius, 0.25), 0.05, 2.5);
    const sh = PROJ_SHAPE[o.kind] || PROJ_SHAPE.orb;
    p.obj.scale.set(r * sh[0], r * sh[1], r * sh[2]);
    p.src = src; p.side = side; p.speed = fin(o.speed, 20); p.range = fin(o.range, 14); p.travel = 0; p.r = r;
    p.mult = fin(o.mult, 1); p.pierceLeft = o.pierce === true ? 99 : Math.max(0, fin(o.pierce, 0) | 0);
    p.homing = o.homing === true ? 4 : fin(o.homing, 0); p.onHit = o.onHit || null; p.onEnd = o.onEnd || null; p.fxKey = o.fx; p.color = color;
    p.knock = fin(o.knock, 1); p.stunT = o.stun || 0; p.crit = o.crit; p.dead = false; p.hit.clear(); p.kind = o.kind;
    const chestY = src ? src.pos.y + src.rig.height * 0.6 : 1.2;
    const start = _v1.copy(o.pos || (src ? src.pos : ZERO_V));
    if (!o.pos || !(o.pos.y > 0.05)) start.y = chestY;
    p.obj.position.copy(start);
    if (o.dir) p.dir.copy(o.dir); else p.dir.set(Math.sin(src?.facing || 0), 0, Math.cos(src?.facing || 0));
    if (p.dir.lengthSq() < 1e-6) p.dir.set(0, 0, 1);
    p.dir.normalize();
    orientProj(p);
    p.kill = () => { p.dead = true; };
    scene.add(p.obj);
    projectiles.push(p);
    return p;
  }
  function orientProj(p) { _v3.copy(p.obj.position).add(p.dir); p.obj.lookAt(_v3); }
  function updateProjectiles(dt) {
    for (let i = projectiles.length - 1; i >= 0; i--) {
      const p = projectiles[i];
      if (!p.dead) {
        if (p.homing > 0) {
          let best = null, bd = 14;
          for (const u of units) { if (u.side === p.side || !targetable(u) || p.hit.has(u)) continue; const d = distXZ(u.pos, p.obj.position); if (d < bd) { bd = d; best = u; } }
          if (best) {
            _v2.set(best.pos.x - p.obj.position.x, best.pos.y + best.rig.height * 0.55 - p.obj.position.y, best.pos.z - p.obj.position.z).normalize();
            p.dir.lerp(_v2, Math.min(1, p.homing * dt)).normalize(); orientProj(p);
          }
        }
        const step = p.speed * dt;
        p.obj.position.addScaledVector(p.dir, step); p.travel += step;
        for (const u of units) {
          if (u.side === p.side || !targetable(u) || p.hit.has(u)) continue;
          const dx = u.pos.x - p.obj.position.x, dz = u.pos.z - p.obj.position.z, rr = u.radius + p.r;
          if (dx * dx + dz * dz > rr * rr) continue;
          const py = p.obj.position.y - u.pos.y; if (py < -0.6 || py > u.rig.height + 0.8) continue;
          p.hit.add(u);
          if (p.mult > 0) damage(p.src, u, p.mult, { knock: p.knock, fx: p.fxKey, stun: p.stunT, crit: p.crit, kind: 'skill', from: p.obj.position });
          if (p.onHit) safe('proj.onHit', () => p.onHit(u, p));
          fx.burst(p.obj.position.clone(), { color: p.color, count: 7, speed: 3, size: 0.15, life: 0.3, kind: 'spark' });
          if (p.pierceLeft-- <= 0) { p.dead = true; break; }
        }
        const pr = Math.hypot(p.obj.position.x, p.obj.position.z);
        if (p.travel >= p.range || pr > boundR + 6 || p.obj.position.y < -1 || p.obj.position.y > 40) {
          if (!p.dead && p.onEnd) safe('proj.onEnd', () => p.onEnd(p.obj.position.clone(), p));
          p.dead = true;
        }
      }
      if (p.dead) { scene.remove(p.obj); projectiles.splice(i, 1); p.src = null; p.onHit = p.onEnd = null; projPool.push(p); }
    }
  }

  // ---------- summons ----------
  function spawnUnit(defLike = {}, side = 'hero', pos) {
    if (disposed) return null;
    const p = pos ? pos.clone() : (defLike.owner ? defLike.owner.pos.clone().add(_v1.set(rnd(-1.5, 1.5), 0, rnd(-1.5, 1.5))) : new THREE.Vector3());
    let u;
    if (defLike.id && ENEMIES[defLike.id] && !defLike.owner && !defLike.model) { u = enemyUnit(defLike.id, defLike.level || config.enemyLevel || 1, defLike.elite, false); u.side = side; u.pos.copy(p); }
    else u = summonUnit(defLike, side, p);
    clampBounds(u);
    addUnit(u);
    attachAI(u);
    u.anim.play('intro');
    fx.ring(u.pos.clone().setY(0.05), { color: u.color || '#66e0ff', radius: 1.2, life: 0.5, thickness: 0.2 });
    return u;
  }

  // ---------- team / switching ----------
  const teamIds = (Array.isArray(config.team) && config.team.length ? config.team : (S.team?.length ? S.team : ['vektor'])).filter(Boolean).slice(0, 3);
  for (const id of teamIds) {
    const u = heroUnit(id, 'hero', null);
    u.benched = true; u.rig.root.visible = false;
    ctx.team.push(u);
  }
  function refreshBench() {
    const p = ctx.player; ctx.benched.length = 0;
    for (const u of ctx.team) if (u !== p) ctx.benched.push(u);
    ctx.activeIndex = ctx.teamIndex = ctx.team.indexOf(p);
  }
  function activateHero(u, fromPos, facing, intro) {
    const old = ctx.player;
    if (old && old !== u) {
      old.benched = true; old.rig.root.visible = false; old.state = old.alive ? 'idle' : 'dead';
      old.vel.set(0, 0, 0); old._knock.set(0, 0, 0);
      const i = units.indexOf(old); if (i >= 0) units.splice(i, 1);
      if (!old.alive) scene.remove(old.rig.root);
    }
    u.benched = false; u.rig.root.visible = true; u.hidden = false;
    u.pos.copy(fromPos); u.pos.y = 0; u.facing = facing;
    u.state = 'idle'; u.busyUntil = ctx.time + (intro ? 0.45 : 0.2); u.invulnUntil = ctx.time + 0.6; u._buffered = false; u.comboIdx = 0;
    if (!units.includes(u)) { scene.add(u.rig.root); units.push(u); }
    u._prevX = u.pos.x; u._prevZ = u.pos.z;
    ctx.player = u;
    refreshBench();
    u.anim.play(intro ? 'switch_in' : 'intro');
    const c = u.fxColor || u.color || '#66e0ff';
    fx.burst(u.pos.clone().setY(1), { color: c, count: 24, speed: 5, size: 0.22, life: 0.5, kind: 'star' });
    fx.ring(u.pos.clone().setY(0.05), { color: c, radius: 2.4, life: 0.5, thickness: 0.3 });
    if (intro) { audio.play('switch'); hud.toast?.(u.def?.name || ''); }
  }
  function switchTo(benchIdx, force) {
    const p = ctx.player; const u = ctx.benched[benchIdx];
    if (!u || !u.alive || ending) return false;
    if (!force && (ctx.switchCd > 0 || (p && p.alive && p.stunUntil > ctx.time))) return false;
    activateHero(u, p ? p.pos : heroSpawn, p ? p.facing : 0, true);
    ctx.switchCd = ctx.switchCdMax;
    return true;
  }
  function autoSwitch() {
    if (ending || (ctx.player && ctx.player.alive)) return;
    const i = ctx.benched.findIndex(u => u.alive);
    if (i >= 0) switchTo(i, true);
  }

  // ---------- enemy heroes (arena PvP): one active, the rest tag in when it falls ----------
  const enemyHeroQueue = [];
  for (const eh of config.enemyHeroes || []) {
    if (!eh || !eh.heroId) continue;
    const u = heroUnit(eh.heroId, 'enemy', { level: eh.level || config.enemyLevel || 1, stars: eh.stars || 1, tier: eh.tier || 1 });
    ctx.enemyBench.push(u); enemyHeroQueue.push(u);
  }
  function enemyHeroSpawnPos() {
    let best = spawnPts[0], bd = -1;
    for (const sp of spawnPts) { const d = distXZ(sp, heroSpawn); if (d > bd) { bd = d; best = sp; } }
    return best.clone();
  }
  function nextEnemyHero() {
    if (ending || disposed) return;
    const u = enemyHeroQueue.shift(); if (!u) return;
    const i = ctx.enemyBench.indexOf(u); if (i >= 0) ctx.enemyBench.splice(i, 1);
    u.pos.copy(enemyHeroSpawnPos());
    u.facing = Math.atan2(heroSpawn.x - u.pos.x, heroSpawn.z - u.pos.z);
    addUnit(u); attachAI(u);
    u.anim.play('switch_in'); u.busyUntil = ctx.time + 0.6; u.invulnUntil = ctx.time + 0.6;
    const c = u.fxColor || u.color || '#ff4060';
    fx.pillar(u.pos.clone(), { color: c, height: 6, radius: 1, life: 0.6 });
    audio.play('switch');
    hud.toast?.('Rakip: ' + (u.def?.name || ''));
  }

  // ---------- waves ----------
  const objective = config.objective || (config.timeLimit && config.mode === 'survive' ? 'survive' : 'kill');
  const waves = (config.waves || []).map(w => w).filter(Boolean);
  if (!waves.length && !enemyHeroQueue.length) waves.push({ enemies: [{ id: Object.keys(ENEMIES).find(k => ENEMIES[k].kind === 'minion') || 'm_fallback', count: 4 }] });
  ctx.totalWaves = config.endless ? null : waves.length;
  ctx.waves = config.endless ? Infinity : waves.length;
  ctx.wave = waves.length ? 0 : null;
  let waveIdx = -1, waveActive = false, nextWaveAt = enemyHeroQueue.length ? -1 : 1.0, wavesDone = waves.length === 0, wavesCleared = 0;
  const spawnQueue = []; let nextSpawnAt = 0, spawnCursor = Math.floor(Math.random() * spawnPts.length);
  const MAX_ENEMIES = 22;

  function startWave(i) {
    const w = waves[i]; if (!w) return;
    waveIdx = i; waveActive = true; ctx.wave = i + 1;
    const lvDefault = config.enemyLevel || 1;
    for (const e of w.enemies || []) {
      const n = Math.max(1, fin(e.count, 1) | 0);
      for (let k = 0; k < n; k++) spawnQueue.push({ id: e.id, level: e.level || lvDefault, elite: !!e.elite });
    }
    if (w.boss && w.boss.id) spawnQueue.push({ id: w.boss.id, level: w.boss.level || lvDefault, boss: true });
    nextSpawnAt = ctx.time + 0.3;
    const total = ctx.totalWaves;
    if (w.boss) hud.bigText?.('BOSS DALGASI', total ? `Dalga ${i + 1}/${total}` : `Dalga ${i + 1}`);
    else if (i > 0 || !config.title) hud.bigText?.(`DALGA ${i + 1}`, total ? `${i + 1}/${total}` : (config.endless ? 'Sonsuz' : ''));
    emit('battleWave', { wave: i + 1, total });
  }
  function nextSpawnPoint() {
    // prefer points away from the player
    for (let tries = 0; tries < spawnPts.length; tries++) {
      const sp = spawnPts[(spawnCursor++) % spawnPts.length];
      if (!ctx.player || distXZ(sp, ctx.player.pos) > 6 || tries === spawnPts.length - 1) return sp;
    }
    return spawnPts[0];
  }
  function spawnFromQueue() {
    let alive = 0; for (const u of units) if (u.side === 'enemy' && u.alive) alive++;
    if (alive >= MAX_ENEMIES && !spawnQueue[0]?.boss) return;
    const q = spawnQueue.shift();
    const u = enemyUnit(q.id, q.level, q.elite, q.boss);
    const sp = q.boss ? bossSpawnPoint() : nextSpawnPoint();
    u.pos.set(sp.x + rnd(-1.2, 1.2), 0, sp.z + rnd(-1.2, 1.2));
    clampBounds(u);
    const tgt = ctx.player ? ctx.player.pos : heroSpawn;
    u.facing = Math.atan2(tgt.x - u.pos.x, tgt.z - u.pos.z);
    addUnit(u); attachAI(u);
    u.anim.play('intro'); u.busyUntil = ctx.time + (q.boss ? 1.6 : 0.6);
    const c = u.color || '#b04cff';
    fx.pillar(u.pos.clone(), { color: c, height: q.boss ? 10 : 4, radius: q.boss ? 2.2 : 0.8, life: q.boss ? 1 : 0.5 });
    fx.ring(u.pos.clone().setY(0.05), { color: c, radius: q.boss ? 4 : 1.4, life: 0.6, thickness: 0.3 });
    if (q.boss) bossIntro(u); else audio.play('magic', { vol: 0.25, pitch: rnd(0.8, 1.2) });
    nextSpawnAt = ctx.time + (q.boss ? 0.8 : 0.22);
  }
  function bossSpawnPoint() {
    const d = _v1.copy(camDir).multiplyScalar(Math.min(14, boundR * 0.55));
    return new THREE.Vector3(heroSpawn.x * 0.2 + d.x, 0, heroSpawn.z * 0.2 + d.z);
  }
  function bossIntro(u) {
    ctx.boss = u; ctx.bosses.push(u);
    audio.play('boss_intro'); audio.music('boss');
    hud.setBoss?.(u);
    hud.bigText?.(u.def?.name || 'BOSS', u.def?.title || 'Boss');
    camFocus = { unit: u, until: realTime + 1.7 };
    shake(0.5);
  }
  function genEndlessWave(n) {
    if (typeof config.onWave === 'function') {
      const w = safe('config.onWave', () => config.onWave(n, ctx), undefined);
      if (w && typeof w === 'object') return w;
      if (w === null || w === false) return null;
    } else if (!config.endless && objective !== 'survive') return null;
    const base = waves[waves.length - 1] || { enemies: [{ id: 'm_fallback', count: 4 }] };
    const lvAdd = 2;
    return {
      enemies: (base.enemies || []).map(e => ({ ...e, level: (e.level || config.enemyLevel || 1) + lvAdd, count: Math.min(8, (e.count || 1) + (n % 3 === 0 ? 1 : 0)) })),
      boss: n % 5 === 0 && base.boss ? { ...base.boss, level: (base.boss.level || config.enemyLevel || 1) + lvAdd } : undefined,
    };
  }
  function updateWaves() {
    if (ending) return;
    if (nextWaveAt >= 0 && ctx.time >= nextWaveAt) { nextWaveAt = -1; startWave(waveIdx + 1); }
    if (spawnQueue.length && ctx.time >= nextSpawnAt) spawnFromQueue();
    if (!waveActive || spawnQueue.length) return;
    for (const u of units) if (u.side === 'enemy' && u.alive && u.kind !== 'summon' && u.kind !== 'hero') return;
    // wave cleared
    waveActive = false; wavesCleared++;
    for (const u of units) if (u.side === 'enemy' && u.alive && u.kind === 'summon') removeUnit(u);
    if (waveIdx + 1 < waves.length) { nextWaveAt = ctx.time + 1.6; return; }
    const extra = (config.endless || objective === 'survive' || typeof config.onWave === 'function') ? genEndlessWave(waveIdx + 2) : null;
    if (extra) { waves.push(extra); ctx.totalWaves = null; ctx.waves = Infinity; nextWaveAt = ctx.time + 1.8; return; }
    wavesDone = true;
  }

  // ---------- HUD ----------
  ctx.enemiesOf = enemiesOf; ctx.alliesOf = alliesOf; ctx.nearest = nearest; ctx.inRadius = inRadius; ctx.inCone = inCone;
  ctx.damage = damage; ctx.heal = heal; ctx.addBuff = addBuff; ctx.stun = stun; ctx.slow = slow;
  ctx.spawnProjectile = spawnProjectile; ctx.spawnUnit = spawnUnit; ctx.shake = shake; ctx.hitstop = hitstop; ctx.slowmo = slowmo;
  ctx.telegraph = telegraph; ctx.kill = (u, src) => kill(u, src); ctx.removeUnit = removeUnit; ctx.despawn = removeUnit;
  ctx.dodge = dodge; ctx.effSpd = (u) => u.effSpd; ctx.after = after; ctx.wait = wait; ctx.switchTo = (i) => switchTo(i, false);
  ctx.castSkill = (u, i) => ctx._castSkill(u, i);

  // spawn the first hero before the HUD so it can read ctx.player
  const firstAlive = ctx.team[0];
  const startFacing = Math.atan2(camDir.x, camDir.z);
  if (firstAlive) activateHero(firstAlive, heroSpawn, startFacing, false);
  if (enemyHeroQueue.length) after(0.6, () => nextEnemyHero());

  hud = safeObj(headless ? null : safe('createHUD', () => HudM.createHUD?.(ctx), null), 'hud');
  ctx.hud = hud;

  // ---------- camera ----------
  const camPos = new THREE.Vector3(), camLook = new THREE.Vector3(), camWantPos = new THREE.Vector3(), camWantLook = new THREE.Vector3();
  let camFov = 55;
  function camParams() {
    const portrait = camera.aspect < 1;
    const ph = ctx.player ? clamp(ctx.player.rig.height / 1.85, 1, 1.8) : 1;
    const k = 0.55 + 0.45 * ph;
    return { dist: (portrait ? 11.5 : 8.5) * k, height: (portrait ? 7.2 : 5.5) * k, fov: portrait ? 68 : 54, lookY: ctx.player ? ctx.player.rig.height * 0.6 : 1.1 };
  }
  function updateCamera(rdt, snap) {
    if (!headless && R.renderer) { const s = R.renderer.getSize(_s2); if (s.x > 0 && s.y > 0 && Math.abs(camera.aspect - s.x / s.y) > 1e-3) { camera.aspect = s.x / s.y; camera.updateProjectionMatrix(); } }
    const cp = camParams();
    const p = ctx.player;
    const focusU = camFocus && realTime < camFocus.until && camFocus.unit.alive ? camFocus.unit : p;
    if (focusU) {
      const fp = focusU.pos;
      const isBossFocus = focusU !== p;
      const ly = isBossFocus ? focusU.rig.height * 0.55 : cp.lookY;
      camWantLook.set(fp.x, fp.y + ly, fp.z);
      // keep player and current target framed while fighting
      if (!isBossFocus && p && p.target && p.target.alive && (p.state === 'attack' || p.state === 'skill')) {
        camWantLook.x += (p.target.pos.x - fp.x) * 0.2; camWantLook.z += (p.target.pos.z - fp.z) * 0.2;
      }
      const dm = isBossFocus ? clamp(focusU.rig.height / 2.2, 1.1, 2.2) : 1;
      camWantPos.set(camWantLook.x - camDir.x * cp.dist * dm, fp.y + cp.height * (isBossFocus ? 0.9 * dm : 1), camWantLook.z - camDir.z * cp.dist * dm);
    }
    const k = snap ? 1 : 1 - Math.exp(-6 * rdt);
    camPos.lerp(camWantPos, k); camLook.lerp(camWantLook, snap ? 1 : 1 - Math.exp(-9 * rdt));
    if (Math.abs(camFov - cp.fov) > 0.05) { camFov += (cp.fov - camFov) * (snap ? 1 : Math.min(1, rdt * 4)); camera.fov = camFov; camera.updateProjectionMatrix(); }
    camera.position.copy(camPos);
    if (shakeAmt > 0.001) {
      const a = shakeAmt * shakeAmt * 0.6;
      camera.position.x += rnd(-a, a); camera.position.y += rnd(-a, a) * 0.7; camera.position.z += rnd(-a, a);
      shakeAmt = Math.max(0, shakeAmt - rdt * 2.2);
    }
    camera.lookAt(camLook);
    // camera-relative movement basis
    _camF.set(camLook.x - camPos.x, 0, camLook.z - camPos.z);
    if (_camF.lengthSq() < 1e-6) _camF.copy(camDir); _camF.normalize();
    _camR.set(-_camF.z, 0, _camF.x);
  }

  // ---------- player ----------
  function playerAttack(p) {
    const t = ctx.time;
    if (t - p._lastAtkEnd > 0.8) p.comboIdx = 0;
    const idx = p.comboIdx % p.combo.length;
    const hit = p.combo[idx];
    const tgt = nearest(p, 8);
    p.target = tgt;
    if (tgt) {
      const dx = tgt.pos.x - p.pos.x, dz = tgt.pos.z - p.pos.z, d = Math.hypot(dx, dz);
      p.facing = Math.atan2(dx, dz);
      const reach = (hit.range || 2) + tgt.radius;
      if (!hit.proj && (hit.range || 2) < 5 && d > reach * 0.85) { // close the gap with a short lunge
        const ld = Math.min(d - reach * 0.7, 3);
        if (ld > 0) { p._lunge.set(dx / d, 0, dz / d).multiplyScalar(ld / 0.14); p._lungeUntil = t + 0.14; }
      }
    }
    const before = p.busyUntil;
    p.state = 'attack';
    ctx._basicHit(p, hit, idx);
    if (!(p.busyUntil > before) || p.busyUntil <= t) p.busyUntil = t + animDur(p, 'attack_' + (hit.anim || 'punch')) * 0.85;
    p.state = 'attack';
    p._chainAt = t + (p.busyUntil - t) * 0.7;
    p._lastAtkEnd = p.busyUntil;
    p.comboIdx = (idx + 1) % p.combo.length;
    p._buffered = false;
  }
  function updatePlayer(dt) {
    const p = ctx.player;
    if (ctx.switchCd > 0) ctx.switchCd = Math.max(0, ctx.switchCd - dt);
    const sw1 = controls.pressed('switch1'), sw2 = controls.pressed('switch2');
    if (!p || ending) return;
    if (sw1) switchTo(0); else if (sw2) switchTo(1);
    const q = ctx.player;
    if (!q.alive) { q._mv = 0; return; }
    const t = ctx.time;
    const attackPressed = controls.pressed('attack');
    const skillPressed = SKILL_KEYS.map(k => controls.pressed(k));
    const dodgePressed = controls.pressed('dodge');
    if (q.stunUntil > t) { q._mv = 0; return; }
    // input → world direction
    const mv = controls.move || ZERO_MOVE;
    let mx = fin(mv.x), my = fin(mv.y);
    let mag = Math.hypot(mx, my); if (mag > 1) { mx /= mag; my /= mag; mag = 1; }
    const wx = _camR.x * mx + _camF.x * my, wz = _camR.z * mx + _camF.z * my;
    if (dodgePressed && q.dodgeCd <= 0) dodge(q, mag > 0.1 ? _v2.set(wx, 0, wz) : null);
    if (q.state === 'dodge') {
      if (t < q._dodgeUntil) { q.pos.x += q._dodgeDir.x * 13 * dt; q.pos.z += q._dodgeDir.z * 13 * dt; q._mv = 0; return; }
      q.state = 'idle';
    }
    // skills cancel basic attacks, not other skills
    for (let i = 0; i < 4; i++) {
      if (!skillPressed[i]) continue;
      if (q.state === 'skill' && t < q.busyUntil) break;
      const tg = nearest(q, 14); if (tg) { q.target = tg; q.facing = Math.atan2(tg.pos.x - q.pos.x, tg.pos.z - q.pos.z); }
      if (q.cds[i] > 0) { if (q.skillDefs[i]) audio.play('ui_error', { vol: 0.3 }); break; }
      if (ctx._castSkill(q, i)) { q.comboIdx = 0; q._buffered = false; break; }
    }
    // combo buffering
    if (attackPressed || controls.held('attack')) { q._buffered = true; q._bufAt = t; }
    if (q._buffered && t - q._bufAt > 0.6) q._buffered = false;
    const inSkill = q.state === 'skill' && t < q.busyUntil;
    const canChain = !inSkill && (t >= q.busyUntil || (q.state === 'attack' && t >= q._chainAt));
    if (q._buffered && canChain && q.state !== 'hit') { playerAttack(q); q._mv = 0; return; }
    // movement (can cancel attack recovery)
    let free = t >= q.busyUntil;
    if (!free && q.state === 'attack' && t >= q._chainAt && mag > 0.25) { q.busyUntil = t; free = true; }
    if (free) {
      if (q.state === 'attack' || q.state === 'skill' || q.state === 'hit') q.state = 'idle';
      if (mag > 0.08) {
        const sp = q.effSpd * Math.min(1, mag * 1.15);
        const l = Math.hypot(wx, wz) || 1;
        q.pos.x += (wx / l) * sp * dt; q.pos.z += (wz / l) * sp * dt;
        q.facing = lerpAng(q.facing, Math.atan2(wx, wz), Math.min(1, dt * 16));
        q.state = 'move'; q._mv = sp;
      } else { if (q.state === 'move') q.state = 'idle'; q._mv = 0; }
    } else q._mv = 0;
  }

  // ---------- unit simulation ----------
  function updateUnits(dt) {
    const t = ctx.time;
    for (let i = units.length - 1; i >= 0; i--) {
      const u = units[i];
      if (!u.alive) {
        const linger = u.kind === 'hero' && u.side === 'hero' ? Infinity : (u.kind === 'boss' ? 3 : 1.8);
        if (u._removeNow || t - u._deadAt > linger) {
          units.splice(i, 1); scene.remove(u.rig.root);
          if (!ctx.team.includes(u)) graveyard.push(u);
          continue;
        }
        if (t - u._deadAt > linger - 0.5) u.rig.root.position.y -= dt * 2; // sink away
        continue;
      }
      for (let k = 0; k < 4; k++) if (u.cds[k] > 0) u.cds[k] = Math.max(0, u.cds[k] - dt);
      if (u.dodgeCd > 0) u.dodgeCd -= dt;
      if (u.buffs.length) tickBuffs(u);
      if (u.expireAt && t >= u.expireAt) { removeUnit(u); fx.burst(u.pos.clone().setY(0.8), { color: u.color || '#66e0ff', count: 10, speed: 2, size: 0.2, life: 0.4, kind: 'smoke' }); continue; }
      const stunned = u.stunUntil > t;
      if (!stunned && u.state === 'stun') { u.state = 'idle'; u.busyUntil = Math.min(u.busyUntil, t); u.anim.play('idle'); }
      if (u._tintUntil && t >= u._tintUntil) { u._tintUntil = 0; safe('rig.setTint', () => u.rig.setTint(u.tint)); }
      const px = u.pos.x, pz = u.pos.z;
      if (u !== ctx.player) {
        if (!stunned && u.ai && !ending) {
          try { u.ai.update(dt); }
          catch (e) { warnOnce('ai.update', e); if (++u._aiErr > 5 && !u.ai.fallback) u.ai = fallbackAI(u, ctx); }
        }
        if (u.state === 'dodge' && t < u._dodgeUntil) { u.pos.x += u._dodgeDir.x * 12 * dt; u.pos.z += u._dodgeDir.z * 12 * dt; }
        else {
          if (u.state === 'dodge') u.state = 'idle';
          const moved = Math.abs(u.pos.x - px) + Math.abs(u.pos.z - pz) > 1e-6;
          if (!moved && !stunned && !ending && Number.isFinite(u.vel.x) && Number.isFinite(u.vel.z)) {
            u.pos.x += u.vel.x * dt; u.pos.z += u.vel.z * dt;
            if (Number.isFinite(u.vel.y) && u.vel.y !== 0) u.pos.y = Math.max(0, u.pos.y + u.vel.y * dt);
          }
        }
        if ((u.state === 'attack' || u.state === 'skill' || u.state === 'hit') && t >= u.busyUntil && !u.ai?.ownsState) u.state = 'idle';
        u._mv = dt > 0 ? Math.hypot(u.pos.x - px, u.pos.z - pz) / dt : 0;
      }
      // lunge + knockback
      if (u._lungeUntil > t) { u.pos.x += u._lunge.x * dt; u.pos.z += u._lunge.z * dt; }
      if (u._knock.x !== 0 || u._knock.z !== 0) {
        u.pos.x += u._knock.x * dt; u.pos.z += u._knock.z * dt;
        const d = Math.exp(-9 * dt); u._knock.x *= d; u._knock.z *= d;
        if (Math.abs(u._knock.x) + Math.abs(u._knock.z) < 0.05) u._knock.set(0, 0, 0);
      }
      if (!Number.isFinite(u.pos.x) || !Number.isFinite(u.pos.z)) { u.pos.set(px || 0, 0, pz || 0); }
      if (!Number.isFinite(u.pos.y)) u.pos.y = 0;
    }
    // inactive heroes regenerate 2%/s
    for (const h of ctx.team) if (h.benched && h.alive && h.hp < h.maxHp) h.hp = Math.min(h.maxHp, h.hp + h.maxHp * 0.02 * dt);
  }
  function clampBounds(u) {
    const max = Math.max(1, boundR - u.radius);
    const r = Math.hypot(u.pos.x, u.pos.z);
    if (r > max) { u.pos.x *= max / r; u.pos.z *= max / r; }
  }
  function separate() {
    const n = units.length;
    for (let i = 0; i < n; i++) {
      const a = units[i]; if (!a.alive) continue;
      for (let j = i + 1; j < n; j++) {
        const b = units[j]; if (!b.alive) continue;
        const dx = b.pos.x - a.pos.x, dz = b.pos.z - a.pos.z, min = (a.radius + b.radius) * 0.92;
        const d2 = dx * dx + dz * dz; if (d2 >= min * min) continue;
        const d = Math.sqrt(d2) || 1e-3, push = (min - d);
        const nx = d2 > 1e-8 ? dx / d : Math.random() - 0.5, nz = d2 > 1e-8 ? dz / d : Math.random() - 0.5;
        let ma = a.kind === 'boss' ? 10 : a.radius * a.radius, mb = b.kind === 'boss' ? 10 : b.radius * b.radius;
        if (a === ctx.player) ma *= 1.5; if (b === ctx.player) mb *= 1.5;
        if (a.base.spd === 0) ma = 100; if (b.base.spd === 0) mb = 100;
        const wa = mb / (ma + mb), wb = ma / (ma + mb);
        a.pos.x -= nx * push * wa; a.pos.z -= nz * push * wa; b.pos.x += nx * push * wb; b.pos.z += nz * push * wb;
      }
    }
    for (let i = 0; i < n; i++) clampBounds(units[i]);
  }
  function animate(dt) {
    const t = ctx.time;
    for (const u of units) {
      const busy = t < u.busyUntil || !u.alive;
      u.anim.setMove(busy ? 0 : clamp(u._mv / Math.max(1, u.base.spd || 1), 0, 1));
      u.anim.update(dt);
    }
  }

  // ---------- end flow ----------
  function teamHpFrac() {
    let hp = 0, max = 0; for (const h of ctx.team) { max += h.maxHp; hp += h.alive ? h.hp : 0; } return max > 0 ? hp / max : 0;
  }
  function buildResult(win, quit, timeout) {
    let stars = 0;
    if (win) {
      const hpF = teamHpFrac();
      const tLim = config.timeLimit ? config.timeLimit * 0.5 : 90;
      const fast = objective === 'survive' ? true : elapsed < tLim;
      stars = fast && hpF > 0.5 ? 3 : hpF > 0.2 ? 2 : 1;
    }
    return {
      win: !!win, stars, time: Math.round(elapsed * 10) / 10, kills: ctx.kills, damageDealt: Math.round(ctx.damageDealt), bossDamage: Math.round(ctx.bossDamage),
      heroHpLeft: ctx.team.map(h => (h.alive ? clamp(h.hp / h.maxHp, 0, 1) : 0)), quit: !!quit,
      timeout: !!timeout, waves: wavesCleared, mode: config.mode, team: ctx.team.map(h => h.id),
    };
  }
  function endBattle(win, opts = {}) {
    if (ending) return;
    result = buildResult(win, false, opts.timeout);
    ending = { win, at: realTime };
    ctx.ended = true;
    safe('clearSkills', () => SkM.clearSkills?.(ctx));
    slowmo(0.3, 1.1);
    audio.music(null);
    audio.play(win ? 'victory' : 'defeat');
    hud.bigText?.(win ? 'ZAFER!' : (opts.timeout ? 'SÜRE DOLDU' : 'YENİLGİ'), win ? '★'.repeat(result.stars) + '☆'.repeat(3 - result.stars) : '');
    const p = ctx.player;
    if (win && p && p.alive) { p.anim.play('victory', { loop: true }); p.busyUntil = Infinity; }
    for (const u of units) { u.vel.set(0, 0, 0); if (u.side !== (win ? 'hero' : 'enemy') && u.alive && u.kind !== 'boss') u.busyUntil = Infinity; }
    emit('battleEnding', result);
  }
  function checkEnd() {
    if (ending) return;
    if (!ctx.team.some(h => h.alive)) return endBattle(false);
    if (config.timeLimit && elapsed >= config.timeLimit) return endBattle(objective === 'survive', { timeout: true });
    if (objective === 'boss' && ctx.bosses.length && ctx.bosses.every(b => !b.alive) && !spawnQueue.some(q => q.boss)) return endBattle(true);
    if (objective === 'survive') return;
    if (wavesDone && !spawnQueue.length && !enemyHeroQueue.length && !units.some(u => u.side === 'enemy' && u.alive && u.kind !== 'summon')) return endBattle(true);
  }
  function quit() {
    if (finished) return;
    result = buildResult(false, true, false);
    finish();
  }
  function finish() {
    if (finished) return;
    finished = true;
    dispose();
    emit('battleEnd', result);
    const cb = battle.onEnd; battle.onEnd = null;
    if (cb) cb(result);
  }
  function dispose() {
    if (disposed) return;
    disposed = true; ctx.ended = true;
    safe('unsubFrame', () => battle.unsubFrame?.());
    safe('clearSkills', () => SkM.clearSkills?.(ctx));
    for (const p of projectiles) scene.remove(p.obj);
    projectiles.length = 0; projPool.length = 0;
    const all = new Set([...units, ...graveyard, ...ctx.team, ...ctx.enemyBench, ...enemyHeroQueue]);
    for (const u of all) {
      safe('ai.dispose', () => u.ai?.dispose?.());
      safe('anim.dispose', () => u.anim.dispose());
      scene.remove(u.rig.root);
      safe('rig.dispose', () => u.rig.dispose?.());
    }
    units.length = 0; graveyard.length = 0; timers.length = 0;
    safe('fx.clear', () => fx.clear()); safe('fx.dispose', () => fx.dispose());
    safe('hud.dispose', () => hud.dispose());
    safe('controls.dispose', () => controls.dispose());
    safe('arena.dispose', () => arena.dispose?.());
    if (!headless && R.scene === scene) { R.scene = null; R.camera = null; R.composer = null; }
    if (!headless) audio.music('menu');
  }
  function openPause() {
    if (paused || ending || finished) return;
    paused = true;
    const resume = () => { paused = false; };
    const hasPause = !!(hud.__real && typeof hud.__real.showPause === 'function');
    if (hasPause) hud.showPause(resume, quit);
    else if (typeof window !== 'undefined' && window.confirm) { if (window.confirm('Savaştan çıkılsın mı?')) quit(); else resume(); }
    else resume();
  }

  // ---------- main step ----------
  function step(rdt) {
    if (finished) return;
    rdt = clamp(fin(rdt, 0.016), 0, 0.1);
    realTime += rdt;
    try { controls.update?.(rdt, ctx); } catch (e) { warnOnce('controls.update', e); }
    if (!ending && controls.pressed('pause')) openPause();
    if (paused) { hud.update(rdt); return; }
    let scale = 1;
    if (slowmoT > 0) { slowmoT -= rdt; scale = slowmoScale; }
    if (hitstopT > 0) { hitstopT -= rdt; scale *= 0.05; }
    const dt = Math.min(rdt, 0.05) * scale;
    ctx.dt = dt; ctx.time += dt;
    if (!ending) elapsed += dt;
    ctx.elapsed = elapsed;
    ctx.timeLeft = config.timeLimit ? Math.max(0, config.timeLimit - elapsed) : null;
    if (ctx.combo && ctx.time - ctx.comboAt > 2) ctx.combo = 0;
    const run = (name, fn) => { try { fn(); } catch (e) { errors.push(name + ': ' + (e && e.message)); warnOnce('step.' + name, e); } };
    run('timers', () => {
      for (let i = timers.length - 1; i >= 0; i--) { const tm = timers[i]; if (ctx.time >= tm.at) { timers.splice(i, 1); try { tm.fn(); } catch (e) { warnOnce('timer', e); } } }
    });
    run('waves', updateWaves);
    run('player', () => updatePlayer(dt));
    run('units', () => updateUnits(dt));
    run('separate', separate);
    run('projectiles', () => updateProjectiles(dt));
    if (hasSkills && typeof SkM.updateSkills === 'function') run('skills', () => SkM.updateSkills(ctx, dt));
    run('animate', () => animate(dt));
    run('arena', () => arena.update?.(dt, ctx.time));
    run('fx', () => fx.update(dt));
    run('camera', () => updateCamera(rdt, false));
    run('hud', () => hud.update(rdt));
    run('end', checkEnd);
    if (ending && realTime - ending.at > 2.3) finish();
  }

  const battle = {
    ctx, step, errors, onEnd: null, unsubFrame: null,
    forceFinish() { if (!result) result = buildResult(false, true, false); finish(); return result; },
  };

  // ---------- go ----------
  updateCamera(0, true);
  if (!headless) safe('show', () => show(scene, camera, { bloom: { strength: 0.65, radius: 0.45, threshold: 0.82 } }));
  audio.music(waves.some(w => w.boss) && waves.length === 1 ? 'boss' : 'battle');
  if (config.title) hud.bigText?.(config.title, enemyHeroQueue.length ? 'Arena' : (ctx.totalWaves ? `Dalga 1/${ctx.totalWaves}` : (config.endless ? 'Sonsuz Dalga' : '')));
  emit('battleStart', { config, team: teamIds });
  return battle;
}
