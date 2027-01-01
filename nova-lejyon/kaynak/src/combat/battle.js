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
//
// v2 (CONTRACT_V2 §6) — every peer is optional; a missing/broken peer falls back to a built-in version:
//  - arena via arenaRegistry.buildAnyArena; destructibles.populate/areaHit (aoe explosions + heavy hits)/update/dispose.
//  - ctx.mover(unit) → per-unit mover (movement.js createMover, or the built-in one): jump/double jump, air state with
//    gravity 26, air-hit float (unit.airHitAt → gravity ×0.25 for 0.6 s), launch(height) juggles, fly hover 2.5-6 m.
//    battle.js owns XZ movement; the mover owns Y. Ground clamp (y=0) only while mover.grounded.
//  - ctx.director (camera.js createDirector) drives the camera when present (ctx.camera is still the THREE camera; the
//    director's shot/follow/lockOn/punch are also mirrored onto it). Built-in camera is the fallback.
//  - ctx.team (hero units array, v1) additionally carries .assist(slot) .teamUlt() .gauge .synergy() .ctl (team.js or
//    built-in). ctx.bringIn(u,pos,dur) / ctx.sendOut(u) / ctx.castSkillFree(u,idx) are helpers for assists.
//  - elements.js: updateStatuses each frame, statusMods folded into atk/def/spd/dmgTaken, silenced/stunned honoured;
//    damage opts.element / opts.status apply elements. traits.js: attachTraits on spawn + hooks onHit/onCrit/onKill/
//    onDodge/onBlock/onParry/onDamaged/onLowHp/onSwitchIn/onSkill/onUlt/tick (no re-entry from trait-made damage).
//  - controls: heavy (or hold attack ≥0.35 s), jump, block (hold; −70% frontal; perfect parry ≤0.18 s → attacker stun
//    1 s), fly (toggle, hero.move.fly), lockon, assist1/assist2, teamult. damage opts: heavy, launch, element, status,
//    reaction (skips element re-application), fromTrait.
//  - ctx.obstacles: [{a:{x,z}, b:{x,z}, width} | {min:{x,z}, max:{x,z}} | {pos|x,z, radius} | {pos, length, width,
//    angle}] + optional side (blocks only the other side), until (ctx.time expiry), dead. Blocks units and projectiles.
//  - ctx.reviveHero(u, frac), ctx.cloneRig(unit), ctx.lockTarget, ctx.destruct, ctx.hud (bigText/letterbox).
//  - per-hero sound/voice: audio.hero?.(unit, event), voice.bark?.(unit, event).
//  - config.v2: false disables all v2 systems; or an object {movement, camera, team, destruct, cine, elements, traits}.
//
// battle-glue additions (config fields other modules pass):
//  - config.startHp: [frac…] (team order) | {heroId: frac} — hp carried between multi-stage missions (≤0 → starts fallen).
//  - config.allyNpc: obj | [obj] — {heroId, level, stars, tier, costume} (AI hero via ai.js) or {id, heroId?, name, level,
//    role:'ally'|'escort'} (NPC from the sagas' NPCS → built from its model spec). role 'escort': its death loses the battle;
//    a share of the enemies hunts it. Allies: unit.isAlly, unit.allyRole; ctx.allies. Nameplate sprite (name + hp bar) above
//    each ally/escort/anchor and hud.objective() shows the escort/anchor hp.
//  - config.anchor {id, name, hp (≤5 → frac × 1.5 × team max hp, else absolute), def?, pos?:[x,z]} (also looked up from the saga stage
//    by config.missionId/stageIdx when the engine didn't pass it): static defend target (ctx.anchor, kind 'anchor', side
//    'hero'); enemies raid it (tauntedBy / taunt radius); destroyed → defeat. Usually with objective 'survive'.
//  - config.modifiers.timeFreeze {every, duration, target:'enemies'(default)|'heroes'|'all'}: periodic time stop (warning
//    ring 1.2 s before; frozen units stop acting & animating and turn blue; bosses are only slowed; their projectiles hang).
//  - config.onStart(ctx) right after setup; may return fn(dt) or {update(dt), dispose()} → ticked every battle step.
//    ctx.onTick(fn(dt, ctx)) → unsubscribe (battle-time driven: pauses with the battle).
//  - result.maxCombo, result.comboGrade ('S'|'A'|'B'|'C'|null, hud.js COMBO_GRADES), result.comboLabel.
//  - talents (player heroes): unit.traitPower / unit.elementPower (progression.heroStats) and progression.talentSpecials →
//    unit.specials (Set) with talents.js SPECIALS[id].value: extra_dash (dash charges), air_combo (float ×, air dmg ×),
//    assist_cd (ctx.assistCdMul; built-in team honours it), ult_charge (ult cd ×), lifesteal, shield_start, double_jump
//    (mover maxJumps), parry_window, status_power (status time & dot ×), summon_power (summon hp/atk ×).
//  - enemyHeroes[].costume; enemies' / bosses' / enemyHeroes' `alt` id used when the primary id is unknown.
//  - scene.userData.weather → fx.weather(); camera.far ≥ 500; audio.intensity() follows bosses / low hp / crowd;
//    animator hit gets {from, strength} (directional reactions), anim.lookTarget follows each unit's current target.
import * as THREE from 'three';
import * as HumM from '../models/humanoid.js';
import * as EnmM from '../models/enemies.js';
import * as AnimM from '../models/animator.js';
import * as ArenaM from '../models/arenas.js';
import * as ArenaReg from '../models/arenaRegistry.js';
import * as SkM from './skills.js';
import * as MovM from './movement.js';
import * as CamM from './camera.js';
import * as TeamM from './team.js';
import * as DesM from './destructibles.js';
import * as BossC from './bosscine.js';
import * as ElM from './elements.js';
import * as TrM from './traits.js';
import * as V from '../audio/voice.js';
import * as AIM from './ai.js';
import * as HudM from './hud.js';
import * as FxM from '../fx/fx.js';
import * as AudM from '../audio/audio.js';
import * as ProgM from '../meta/progression.js';
import * as HeroM from '../data/heroes.js';
import * as Saga1 from '../story/saga1.js';
import * as Saga2 from '../story/saga2.js';
import * as Saga3 from '../story/saga3.js';
import * as Saga4 from '../story/saga4.js';
import { R, show, onFrame } from '../core/render.js';
import { emit } from '../core/events.js';
import { getS } from '../core/save.js';

// talents.js SPECIALS (lazy: optional peer; the defaults below mirror its numbers)
let TalM = null;
(async () => { try { TalM = await import('../meta/talents.js'); } catch (e) { TalM = null; } })();
const SPECIAL_DEFAULTS = {
  extra_dash: { charges: 2 }, air_combo: { floatMul: 1.6, dmg: 1.15 }, assist_cd: { cdMul: 0.7 }, ult_charge: { cdMul: 0.8 },
  lifesteal: { frac: 0.06 }, shield_start: { frac: 0.15 }, double_jump: { jumps: 2 }, parry_window: { window: 0.3 },
  status_power: { mul: 1.3 }, summon_power: { mul: 1.3 },
};
function specialValue(id) {
  const v = TalM?.SPECIALS?.[id]?.value;
  return v && typeof v === 'object' ? { ...SPECIAL_DEFAULTS[id], ...v } : (SPECIAL_DEFAULTS[id] || {});
}
const COMBO_GRADES_FB = [{ min: 50, g: 'S', label: 'EFSANE' }, { min: 25, g: 'A', label: 'MUHTEŞEM' }, { min: 10, g: 'B', label: 'HARİKA' }, { min: 2, g: 'C', label: 'İYİ' }];
function comboGradeOf(n) {
  let g = null;
  try { g = typeof HudM.comboGrade === 'function' ? HudM.comboGrade(n) : undefined; } catch (e) { g = undefined; }
  if (g === undefined) g = COMBO_GRADES_FB.find(x => n >= x.min) || null;
  return g && g.g ? g : null;
}
const WEATHER_ALIAS = { dust: 'ash', sand: 'ash', smoke: 'ash', fire: 'embers', storm: 'rain', blizzard: 'snow', pollen: 'spores' };

// saga data (pure modules): NPC specs for allyNpc and stage fields the engine may not pass through (anchor)
const SAGAS = [Saga1, Saga2, Saga3, Saga4];
function npcSpec(id) {
  if (!id) return null;
  for (const m of SAGAS) { const n = m?.NPCS?.[id]; if (n) return n; }
  return null;
}
let _stageIdx = null;
function sagaStage(missionId, stageIdx) {
  if (!missionId) return null;
  if (!_stageIdx) {
    _stageIdx = new Map();
    for (const m of SAGAS) {
      const sg = m?.SAGA || m?.default;
      for (const ch of sg?.chapters || []) for (const ms of ch?.missions || []) if (ms && ms.id && Array.isArray(ms.stages)) _stageIdx.set(ms.id, ms.stages);
    }
  }
  const st = _stageIdx.get(missionId);
  return st ? st[Math.max(0, stageIdx | 0)] || null : null;
}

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
function safeObj(obj, name, defaults = {}, overrides = null) {
  const cache = new Map();
  return new Proxy({}, {
    get(_, k) {
      if (k === 'then' || typeof k === 'symbol') return undefined;
      if (k === '__real') return obj;
      if (overrides && overrides[k]) return overrides[k];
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
  const map = { KeyJ: 'attack', KeyK: 'skill1', KeyL: 'skill2', KeyI: 'skill3', KeyU: 'ult', ShiftLeft: 'dodge', ShiftRight: 'dodge', Space: 'jump',
    KeyO: 'heavy', KeyF: 'block', KeyG: 'fly', KeyZ: 'assist1', KeyX: 'assist2', KeyT: 'teamult', Tab: 'lockon', KeyQ: 'lockon',
    Digit1: 'switch1', Digit2: 'switch2', Escape: 'pause' };
  const kd = (e) => { keys.add(e.code); const n = map[e.code]; if (n && !e.repeat) presses.add(n); if (e.code === 'Tab' || e.code === 'Space') e.preventDefault?.(); };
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

/**
 * Autoplay bot controls for sim(): walks to the nearest enemy, attacks, uses ready skills, dodges, switches.
 * v2: also heavy attacks, jumps (air attacks), blocks incoming melee swings, calls assists and the team ult.
 * opts.v2 === false → v1 behaviour only.
 */
function botControls(opts = {}) {
  const press = new Set();
  const move = { x: 0, y: 0 };
  const v2 = opts.v2 !== false;
  let think = 0, holdAtk = false, blockT = 0;
  return {
    move, bot: true,
    update(dt, ctx) {
      if (!ctx || !ctx.player) return;
      move.x = 0; move.y = 0; holdAtk = false;
      if (blockT > 0) blockT -= dt;
      const p = ctx.player; if (!p || !p.alive) return;
      const tgt = ctx.nearest(p, 80);
      if (!tgt) return;
      const dx = tgt.pos.x - p.pos.x, dz = tgt.pos.z - p.pos.z, d = Math.hypot(dx, dz) || 1;
      const reach = Math.max(1.6, (p.combo[0]?.range || 2) * 0.8);
      if (blockT > 0) return; // guarding: stand still
      if (d > reach) { // world dir → camera-relative input
        const wx = dx / d, wz = dz / d;
        move.x = wx * _camR.x + wz * _camR.z; move.y = wx * _camF.x + wz * _camF.z;
      } else holdAtk = true;
      if (d <= reach + 0.6) press.add('attack'); // swinging out of reach roots the hero and lets kiting enemies stall the bot
      think -= dt; if (think > 0) return; think = 0.4;
      for (let i = 3; i >= 0; i--) if (p.skillDefs[i] && !(p.cds[i] > 0) && d < 9 && Math.random() < 0.6) { press.add(SKILL_KEYS[i]); break; }
      if (d < 3 && Math.random() < 0.08) press.add('dodge');
      if (p.hp / p.maxHp < 0.3 && ctx.switchCd <= 0) press.add('switch1');
      if (!v2) return;
      if (d < reach + 2.5 && Math.random() < 0.18) press.add('heavy');
      if (d < 7 && Math.random() < 0.07) press.add('jump');
      if (d < 3.2 && (tgt.state === 'attack' || tgt.state === 'skill') && Math.random() < 0.3) { blockT = 0.45; press.add('block'); }
      if (ctx.team?.assist && Math.random() < 0.08) press.add(Math.random() < 0.5 ? 'assist1' : 'assist2');
      if ((ctx.team?.gauge || 0) >= 100) press.add('teamult');
    },
    pressed(n) { const h = press.has(n); press.delete(n); return h; },
    held(n) { return (n === 'attack' && holdAtk) || (n === 'block' && blockT > 0); },
    dispose: noop,
  };
}

// ------------------------------------------------------------------ built-in mover (movement.js fallback)
const GRAVITY = 26, JUMP_V = 9.5, FLY_MIN = 2.5, FLY_MAX = 6, HANG = 0.6;
/** Same surface as movement.js createMover (subset): owns unit Y only. */
function localMover(u, ctx) {
  const hd = u.heroDef || {}, mv = hd.move || u.def?.move || {};
  const trait = hd.trait || u.def?.trait;
  const canFly = !!mv.fly;
  const canDouble = !!(mv.airDash || mv.doubleJump || trait === 'cift_ziplama_sok' || u.talentJumps >= 2);
  let state = 'ground', vy = 0, jumps = 0, hang = 0, launched = false;
  let alt = clamp(fin(u.def?.flyHeight, 3.5), FLY_MIN, FLY_MAX);
  const dashVel = { x: 0, z: 0 };
  let dashT = 0, dashed = false;
  const m = {
    builtin: true, dashVel, canFly, maxJumps: canDouble ? Math.max(2, fin(u.talentJumps, 2)) : 1,
    get state() { return state; },
    get grounded() { return state === 'ground'; },
    get airborne() { return state !== 'ground'; },
    get y() { return u.pos.y; },
    get vy() { return vy; },
    get launched() { return launched; },
    get speedMul() { return state === 'fly' ? 1.25 : 1; },
    get canAct() { return !launched; },
    get altitude() { return alt; },
    update(dt, inp) {
      const p = u.pos;
      if (dashT > 0) { dashT -= dt; const k = dashT > 0 ? Math.exp(-dt * 6) : 0; dashVel.x *= k; dashVel.z *= k; }
      if (u.alive === false && state === 'fly') state = 'air';
      if (state === 'fly') {
        if (inp) { if (inp.up) alt += 3.2 * dt; if (inp.down) alt -= 3.2 * dt; }
        alt = clamp(alt, FLY_MIN, FLY_MAX);
        const want = alt + Math.sin(ctx.time * 2.2 + u.uid) * 0.12;
        p.y += (want - p.y) * Math.min(1, dt * 4); vy = 0;
        return m;
      }
      if (state === 'ground') { if (p.y > 0.05) { state = 'air'; vy = Math.min(vy, 0); } else return m; }
      const g = hang > 0 ? GRAVITY * 0.25 : GRAVITY;
      if (hang > 0) hang -= dt;
      vy -= g * dt;
      if (hang > 0 && vy < -3) vy = -3;
      p.y = Math.min(9.5, p.y + vy * dt);
      if (p.y <= 0 && vy <= 0) { p.y = 0; vy = 0; state = 'ground'; jumps = 0; dashed = false; launched = false; hang = 0; }
      return m;
    },
    jump() {
      if (state === 'fly' || launched || u.alive === false) return false;
      if (state === 'ground') jumps = 0;
      else if (jumps === 0) jumps = 1;
      if (jumps >= m.maxJumps) return false;
      vy = jumps ? 9 : JUMP_V; jumps++; state = 'air'; hang = 0;
      if (u.pos.y < 0.06) u.pos.y = 0.06;
      return true;
    },
    airDash(dir) {
      if (state === 'ground' || launched || dashed) return false;
      if (state === 'air' && !mv.airDash) return false;
      dashed = state === 'air';
      let x = fin(dir?.x), z = fin(dir?.z, fin(dir?.y)); const l = Math.hypot(x, z) || 1;
      if (l < 1e-3) { x = Math.sin(u.facing); z = Math.cos(u.facing); }
      dashVel.x = (x / l) * 17; dashVel.z = (z / l) * 17; dashT = 0.2;
      if (state === 'air') { vy = Math.max(vy, 1.2); hang = Math.max(hang, 0.3); }
      return true;
    },
    airHang(sec = HANG) { if (state !== 'air') return false; hang = Math.max(hang, clamp(fin(sec, HANG), 0, 3)); if (vy < 0) vy = 0; return true; },
    juggle(pop = 3) { if (state !== 'air') return false; vy = Math.max(vy, fin(pop, 3)); hang = Math.max(hang, HANG * 0.5); return true; },
    slam() { if (state === 'ground' || launched) return false; state = 'air'; vy = Math.min(vy, -22); hang = 0; return true; },
    setFly(on, force) {
      if (on) {
        if (!(canFly || force) || u.alive === false) return false;
        state = 'fly'; launched = false; alt = clamp(Math.max(u.pos.y + 0.5, alt), FLY_MIN, FLY_MAX); vy = 0;
        return true;
      }
      if (state === 'fly') { state = u.pos.y > 0.001 ? 'air' : 'ground'; vy = 0; jumps = m.maxJumps; }
      return true;
    },
    toggleFly() { return m.setFly(state !== 'fly'); },
    launch(h) {
      if (state === 'fly') return false;
      vy = Math.max(vy, Math.sqrt(2 * GRAVITY * clamp(fin(h, 2.5), 0.3, 8))); state = 'air'; launched = true; hang = 0;
      if (u.pos.y < 0.06) u.pos.y = 0.06;
      return true;
    },
    reset() { state = 'ground'; vy = 0; jumps = 0; hang = 0; launched = false; dashVel.x = dashVel.z = 0; u.pos.y = 0; },
    dispose() {},
  };
  m.airHold = m.airHang; m.onAirHit = m.airHang;
  return m;
}
/** wrap a movement.js mover: fixed-arity guarded methods (no per-call allocation), forwarded state getters, aliases. */
function adaptMover(real) {
  const call = (k, d) => (a, b) => {
    const f = real[k];
    if (typeof f !== 'function') return d;
    try { return f.call(real, a, b); } catch (e) { warnOnce('mover.' + k, e); return d; }
  };
  const m = {
    real, builtin: false,
    update: call('update', null), jump: call('jump', false), airDash: call('airDash', false), setFly: call('setFly', false),
    toggleFly: call('toggleFly', false), launch: call('launch', false), juggle: call('juggle', false), airHang: call('airHang', false),
    slam: call('slam', false), knockdown: call('knockdown', false), reset: call('reset', null), dispose: call('dispose', null),
    get state() { return real.state || 'ground'; },
    get grounded() { return real.grounded !== undefined ? !!real.grounded : (real.state || 'ground') === 'ground'; },
    get airborne() { return real.airborne !== undefined ? !!real.airborne : (real.state === 'air' || real.state === 'fly'); },
    get y() { return fin(real.y); }, get vy() { return fin(real.vy); }, get altitude() { return fin(real.altitude, 3.5); },
    get speedMul() { return fin(real.speedMul, 1); }, get canAct() { return real.canAct !== false; }, get launched() { return !!real.launched; },
    get jumps() { return fin(real.jumps); }, get maxJumps() { return fin(real.maxJumps, 1); }, get canFly() { return !!real.canFly; },
    get dashVel() { return real.dashVel || null; }, get hanging() { return !!real.hanging; },
    get onLand() { return real.onLand; }, set onLand(fn) { real.onLand = fn; },
  };
  m.airHold = m.airHang; m.onAirHit = m.airHang; // names skills.js also tries
  return m;
}
const ZERO_IN = Object.freeze({ move: ZERO_MOVE, jump: false, fly: false, dash: false, up: false, down: false });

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
    const dev = devHook(config);
    try { b = createBattle(config, dev ? dev.env : { headless: false }); }
    catch (e) { console.error('[battle] start failed', e); resolve(emptyResult(true)); return; }
    b.onEnd = resolve;
    b.unsubFrame = onFrame((dt) => b.step(dt));
    if (dev) dev.attach(b);
  });
}

// ---- dev harness hook (src/devshots.js, ?dev screenshots only). Inert unless globalThis.__NL_DEV_SCENE is set AND the
// config carries __dev (only __nlDev.battle() sets it), so normal play never reaches this code.
function devHook(config) {
  const d = globalThis.__NL_DEV_SCENE && config && config.__dev;
  if (!d || typeof d !== 'object') return null;
  const env = { headless: false };
  const v2 = featureFlags(config.v2).any;
  if (d.touch) env.controls = devTouchControls(v2);
  else if (d.bot) env.controls = botControls({ v2 });
  return { env, attach: (b) => { if (typeof d.attach === 'function') safe('dev.attach', () => d.attach(b)); } };
}
/** bot-driven input that still shows the real touch buttons (HUD decorates them: cooldowns, caps, team gauge). */
function devTouchControls(v2) {
  const bot = botControls({ v2 });
  const real = safe('createControls', () => HudM.createControls?.(), null);
  if (!real) return bot;
  const c = Object.create(real);
  Object.assign(c, {
    move: bot.move, bot: true,
    pressed(n) { real.pressed(n); return bot.pressed(n); }, // real.pressed marks v2 names → their buttons appear
    held(n) { real.held(n); return bot.held(n); },
    heldTime() { return 0; },
    update(dt, ctx) { bot.update(dt, ctx); real.update(dt); },
    dispose() { real.dispose(); },
  });
  return c;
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

function featureFlags(v2) {
  const all = v2 !== false;
  const o = v2 && typeof v2 === 'object' ? v2 : {};
  const f = (k) => all && o[k] !== false;
  return { any: all, movement: f('movement'), camera: f('camera'), team: f('team'), destruct: f('destruct'), cine: f('cine'), elements: f('elements'), traits: f('traits'), voice: f('voice') };
}

function createBattle(config, env) {
  const headless = !!env.headless;
  const S = safe('getS', () => getS(), null) || {};
  const mods = config.modifiers || {};
  const shakeOn = S.settings?.shake !== false;
  const quality = headless ? 'low' : (R.quality || 'medium');
  const HERO = HeroM.HERO || {};
  const ENEMIES = EnmM.ENEMIES || {};
  const F = featureFlags(config.v2);
  const hasEl = F.elements && typeof ElM.updateStatuses === 'function';
  const hasTraits = F.traits && typeof TrM.fireTrait === 'function';

  // ---------- arena ----------
  const arenaId = config.arena || 'sehir';
  const buildA = (q) => {
    if (typeof ArenaReg.buildAnyArena === 'function') { const a = safe('buildAnyArena', () => ArenaReg.buildAnyArena(arenaId, q), null); if (a && a.scene instanceof THREE.Object3D) return a; }
    return ArenaM.buildArena ? safe('buildArena', () => ArenaM.buildArena(arenaId, q), null) : null;
  };
  let arena = buildA(headless ? 'low' : quality);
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
  // fx.explosion doubles as the "aoe happened here" signal for destructibles
  const fxReal = headless ? null : safe('createFX', () => FxM.createFX?.(scene, camera), null);
  const fxOver = {
    explosion: (pos, o) => {
      if (fxReal && typeof fxReal.explosion === 'function') { try { fxReal.explosion(pos, o); } catch (e) { warnOnce('fx.explosion', e); } }
      if (pos && Number.isFinite(pos.x)) areaHit(pos, fin(o?.radius, 3), 3);
    },
  };
  const fx = safeObj(fxReal, 'fx', FX_DEFAULTS, fxOver);
  const audioReal = headless ? null : AudM.audio;
  const audio = safeObj(audioReal, 'audio');
  const sfxNames = Array.isArray(audioReal?.names) ? new Set(audioReal.names) : null;
  /** play an sfx, substituting `alt` when the audio module doesn't know `name` (v1 audio has no 'parry'). */
  const sfx = (name, alt, o) => { if (!audioReal) return; audio.play(sfxNames && !sfxNames.has(name) ? alt : name, o); };
  const voice = (!headless && F.voice) ? (V.voice || V.default || (typeof V.bark === 'function' ? V : null)) : null;
  let controlsReal = env.controls || null;
  if (!controlsReal) controlsReal = (headless || (typeof location !== 'undefined' && /[?&]bot/.test(location.search))) ? botControls({ v2: F.any }) : (safe('createControls', () => HudM.createControls?.(), null) || safe('keyboardControls', () => keyboardControls(), null));
  const controls = safeObj(controlsReal, 'controls', CTRL_DEFAULTS);
  let hud = safeObj(null, 'hud'); // replaced by the real HUD once the first hero is on the field

  // ---------- state ----------
  const units = [];
  const graveyard = [];
  const projectiles = [], projPool = [];
  const timers = [];
  const obstacles = [];
  let uidN = 0, realTime = 0, elapsed = 0;
  let slowmoT = 0, slowmoScale = 1, hitstopT = 0, shakeAmt = 0;
  let paused = false, ending = null, disposed = false, finished = false, result = null;
  let camFocus = null, director = null, directorReal = null, directorOk = false, shotUntil = 0, lockTarget = null, cineHold = 0;
  let traitDepth = 0, teamCtl = null, localTeamState = null, destructOn = false, camPunch = 0;
  const errors = [];

  const ctx = {
    THREE, scene, camera, arena, time: 0, dt: 0, units, player: null, fx, audio, config, ownsSkillEvents: true,
    team: [], benched: [], enemyBench: [], boss: null, bosses: [], wave: 0, totalWaves: 0, timeLeft: null, elapsed: 0,
    combo: 0, maxCombo: 0, comboAt: -9, switchCd: 0, switchCdMax: 3, kills: 0, damageDealt: 0, bossDamage: 0,
    mode: config.mode, ended: false, controls, hud: null, activeIndex: 0, teamIndex: 0, waves: 0,
    obstacles, director: null, lockTarget: null, features: F, arenaId, voice, headless, quality,
    skillHooksInBattle: true, hitTraitsInDamage: true,
  };
  if (hasEl && typeof ElM.statusMods === 'function') ctx.statusModsManual = true; // battle folds statusMods into unit stats
  ctx.camBasis = { f: _camF, r: _camR };

  // ---------- per-hero sound & voice ----------
  /** hero/boss sound event: audio.hero(unit, event) + throttled voice bark. */
  function heroEvent(u, ev, o, withSfx = true) {
    if (!u || headless) return;
    if (withSfx && u.kind === 'hero' && audioReal && typeof audioReal.hero === 'function') { try { audioReal.hero(u, ev, o); } catch (e) { warnOnce('audio.hero', e); } }
    if (!voice || typeof voice.bark !== 'function' || (u.kind !== 'hero' && u.kind !== 'boss')) return;
    const always = ev === 'ult' || ev === 'switch' || ev === 'victory' || ev === 'intro';
    if (!always && (realTime - (u._barkAt ?? -99) < 3.5 || Math.random() > 0.45)) return;
    if (!always && u !== ctx.player && u.kind !== 'boss') return;
    u._barkAt = realTime;
    try { voice.bark(u, ev); } catch (e) { warnOnce('voice.bark', e); }
  }
  ctx.heroEvent = heroEvent;

  // ---------- traits ----------
  function fireTrait(u, hook, a, b, c) {
    if (!hasTraits || !u || !u._traits || traitDepth > 3) return;
    traitDepth++;
    try { TrM.fireTrait(ctx, u, hook, a, b, c); } catch (e) { warnOnce('traits.' + hook, e); }
    traitDepth--;
  }
  function attachTraitsTo(u) {
    if (!hasTraits) return;
    let ids = null;
    if (typeof TrM.attachTraits === 'function') ids = safe('traits.attach', () => TrM.attachTraits(ctx, u), null);
    u._traits = Array.isArray(ids) ? ids.length > 0 : !!(u.heroDef?.trait || u.def?.trait || u.trait || u.traits?.length);
  }

  // ---------- module bridges ----------
  const hasSkills = typeof SkM.basicHit === 'function' && typeof SkM.castSkill === 'function';
  ctx._basicHit = (u, hit, idx) => {
    if (hasSkills) { try { const r = SkM.basicHit(ctx, u, hit, idx); if (r !== false) return true; } catch (e) { warnOnce('skills.basicHit', e); } }
    return fallbackBasicHit(ctx, u, hit);
  };
  function rawCast(u, sk) {
    if (hasSkills) { try { return SkM.castSkill(ctx, u, sk) !== false; } catch (e) { warnOnce('skills.castSkill', e); return fallbackCastSkill(ctx, u, sk); } }
    return fallbackCastSkill(ctx, u, sk);
  }
  ctx._castSkill = (u, i) => {
    const sk = u.skillDefs[i]; if (!sk || u.cds[i] > 0 || !u.alive || u.stunUntil > ctx.time || u._st.stunned || u._st.silenced) return false;
    const before = u.busyUntil;
    if (!rawCast(u, sk)) return false;
    u.cds[i] = fin(sk.cd, sk.ult ? 24 : 8) * ((sk.ult || i === 3) && u.ultCdMul ? u.ultCdMul : 1); u.cdMax[i] = u.cds[i];
    if (!(u.busyUntil > before) || u.busyUntil <= ctx.time) u.busyUntil = ctx.time + Math.min(1.2, animDur(u, 'skill_' + (sk.anim || 'cast')));
    u.state = 'skill';
    if (u.blocking) setBlocking(u, false);
    if (u.side === 'hero') emit('heroUsedSkill', { heroId: u.def?.id, skillId: sk.id, idx: i, ult: !!sk.ult, side: u.side, kind: u.kind });
    heroEvent(u, sk.ult ? 'ult' : 'skill');
    fireTrait(u, sk.ult ? 'onUlt' : 'onSkill', sk);
    if (sk.ult && u === ctx.player && directorOk && !shotBusy()) cameraShot('ult', { target: u, skill: sk, dur: 1.4 });
    return true;
  };
  /** cast skill i ignoring (and not touching) cooldowns — assists / team ult. */
  function castSkillFree(u, i) {
    const sk = u?.skillDefs?.[i]; if (!sk || !u.alive) return false;
    const ok = rawCast(u, sk);
    if (ok) { u.state = 'skill'; if (!(u.busyUntil > ctx.time)) u.busyUntil = ctx.time + Math.min(1.2, animDur(u, 'skill_' + (sk.anim || 'cast'))); fireTrait(u, sk.ult ? 'onUlt' : 'onSkill', sk); }
    return ok;
  }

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
      // v2
      _st: { atk: 0, def: 0, spd: 0, dmgTaken: 0, stunned: false, silenced: false }, // elements.statusMods (as additive deltas)
      mover: null, airHitAt: -9, blocking: false, _blockAt: -9, _wasBlocking: false, _juggled: false, _juggleHits: 0, _mstate: 'ground',
      _traits: false, _lowHp: false, _fbHeavyUntil: 0, _fbHeavyLaunch: 0, _heavyAreaAt: -9, _hurtAt: -9, _assistUntil: 0, element: o.element || null,
    };
    Object.defineProperties(u, {
      pos: { get() { return this.rig.root.position; }, enumerable: true },
      facing: { get() { return this.rig.root.rotation.y; }, set(v) { if (Number.isFinite(v)) this.rig.root.rotation.y = v; }, enumerable: true },
      atk: { get() { return this.base.atk * Math.max(0.1, 1 + this._bs.atk + this._st.atk); }, set(v) { if (Number.isFinite(v)) this.base.atk = v; }, enumerable: true },
      // CONTRACT names both the definition object and the defense stat `def`: u.def is a view whose prototype is the
      // definition (u.def.id / .ai / .attack / .phases … for ai.js, traits, voice) and which converts to the live defense
      // number in arithmetic (skills.js `100 / (100 + tgt.def)`). Assign a number → base defense, an object → new definition.
      def: { get() { return this._defView; }, set(v) { if (Number.isFinite(v)) this.base.def = v; else if (v && typeof v === 'object') this._defView = defView(this, v); }, enumerable: true },
      crit: { get() { return this.base.crit + this._bs.crit; }, set(v) { if (Number.isFinite(v)) this.base.crit = v; }, enumerable: true },
      spd: { get() { return this.base.spd * Math.max(0.1, 1 + this._bs.spd + this._st.spd); }, set(v) { if (Number.isFinite(v)) this.base.spd = v; }, enumerable: true },
      effSpd: { get() { return this.stunUntil > ctx.time || this._st.stunned ? 0 : this.spd * (this.slowUntil > ctx.time ? this.slowFactor : 1); }, enumerable: true },
    });
    // CONTRACT lists Unit.def as the definition object; the defense stat is exposed as `defense` (base.def × buffs).
    Object.defineProperty(u, 'defense', { get() { return this.base.def * Math.max(0, 1 + this._bs.def + this._st.def); }, enumerable: true });
    Object.defineProperty(u, '_defView', { value: defView(u, o.def), writable: true, enumerable: false });
    if (o.ult) { u.cds[3] = fin(o.skills?.[3]?.cd, 24) * 0.5; }
    for (let i = 0; i < 4; i++) u.cdMax[i] = fin(o.skills?.[i]?.cd, 8);
    u._prevX = u.pos.x; u._prevZ = u.pos.z;
    return u;
  }

  /** lvlOpts {level, stars, tier, costume} → fixed-level hero (arena rivals, allies). extra {ally, def (override)} */
  /** definition view: inherits every field of the definition, converts to the unit's live defense number */
  function defView(u, d) {
    const dv = Object.create(d && typeof d === 'object' ? d : null);
    const num = () => u.base.def * Math.max(0, 1 + u._bs.def + u._st.def);
    Object.defineProperties(dv, {
      valueOf: { value: num }, toString: { value: () => String(num()) }, toJSON: { value: () => num() },
      [Symbol.toPrimitive]: { value: (hint) => (hint === 'string' ? String(num()) : num()) },
    });
    return dv;
  }
  function heroUnit(heroId, side, lvlOpts, extra = null) {
    const def = extra?.def || HERO[heroId] || fallbackHeroDef(heroId);
    const own = side === 'hero' && !extra?.ally; // the player's own hero (save progress, talents)
    const hs = own ? S.heroes?.[heroId] : null;
    let costumeId = hs?.costume || lvlOpts?.costume || 'base';
    let cos = safe('costumeDef', () => HeroM.costumeDef?.(heroId, costumeId), null);
    if (costumeId !== 'base' && (!cos || (cos.id && cos.id !== costumeId))) { costumeId = 'base'; cos = safe('costumeDef', () => HeroM.costumeDef?.(heroId, 'base'), null); }
    let st = null;
    if (extra?.def) st = null;
    else if (lvlOpts) st = safe('heroStatsAt', () => ProgM.heroStatsAt?.(heroId, lvlOpts.level || 1, lvlOpts.stars || 1, lvlOpts.tier || 1), null);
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
      if (own) mult = fin(safe('skillMult', () => ProgM.skillMult?.(heroId, i), 1), 1);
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
    u.costumeId = costumeId;
    u.element = def.element || null;
    u.trait = def.trait || null;
    u.traitPower = Math.max(0.2, fin(st.traitPower, 1));
    u.elementPower = Math.max(0.2, fin(st.elementPower, 1));
    if (own) applyTalentSpecials(u, heroId);
    return u;
  }
  /** progression.talentSpecials(id) → unit fields (numbers from talents.js SPECIALS[id].value) */
  function applyTalentSpecials(u, heroId) {
    const list = safe('talentSpecials', () => ProgM.talentSpecials?.(heroId), null);
    const ids = list instanceof Set ? [...list] : Array.isArray(list) ? list : [];
    u.specials = new Set(ids.filter(id => SPECIAL_DEFAULTS[id]));
    for (const id of u.specials) {
      const v = specialValue(id);
      switch (id) {
        case 'extra_dash': u.dashMax = clamp(fin(v.charges, 2) | 0, 1, 5); u.dashCh = u.dashMax; u._dashRe = 0; break;
        case 'air_combo': u.airFloatMul = clamp(fin(v.floatMul, 1.6), 1, 4); u.airDmgMul = clamp(fin(v.dmg, 1.15), 1, 3); break;
        case 'assist_cd': u.assistCdMul = clamp(fin(v.cdMul, 0.7), 0.2, 1); break;
        case 'ult_charge': u.ultCdMul = clamp(fin(v.cdMul, 0.8), 0.2, 1); u.cds[3] *= u.ultCdMul; u.cdMax[3] *= u.ultCdMul; break;
        case 'lifesteal': u.lifesteal = clamp(fin(v.frac, 0.06), 0, 0.5); u._lsAcc = 0; u._lsShow = 0; u._lsShowAt = 0; break;
        case 'shield_start': u.startShield = clamp(fin(v.frac, 0.15), 0, 1); break;
        case 'double_jump': u.talentJumps = clamp(fin(v.jumps, 2) | 0, 2, 4); break;
        case 'parry_window': u.parryWindow = clamp(fin(v.window, 0.3), 0.05, 0.6); break;
        case 'status_power': u.statusPower = clamp(fin(v.mul, 1.3), 1, 3); break;
        case 'summon_power': u.summonPower = clamp(fin(v.mul, 1.3), 1, 3); break;
      }
    }
  }

  function enemyUnit(id, level, elite, isBoss, alt) {
    if (!ENEMIES[id] && alt && ENEMIES[alt]) id = alt;
    const def = ENEMIES[id] || { ...FALLBACK_ENEMY, id, kind: isBoss ? 'boss' : 'minion', name: isBoss ? 'Karanlık Dev' : FALLBACK_ENEMY.name, base: isBoss ? { hp: 6000, atk: 90, def: 60, spd: 3 } : FALLBACK_ENEMY.base };
    const lv = Math.max(1, level || 1);
    // v2 balance: heroes grow by level × stars × tier × gear × mastery × talents, so enemies past the early game get an extra curve
    const scX = 1 + Math.max(0, lv - 8) * fin(globalThis.__NL_ENEMY_CURVE, 0.025);
    const sc = (1 + 0.09 * (lv - 1)) * scX;
    const scHp = (1 + 0.09 * (lv - 1)) * (1 + Math.max(0, lv - 8) * fin(globalThis.__NL_ENEMY_CURVE_HP, 0.012));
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
      hp: Math.round(fin(b.hp, 350) * scHp * eM.hp * fin(mods.enemyHp, 1)), atk: fin(b.atk, 45) * sc * eM.atk * fin(mods.enemyAtk, 1),
      defn: fin(b.def, 30) * sc * fin(mods.enemyDef, 1), crit: fin(b.crit, 5), spd: fin(b.spd, 3.5) * fin(mods.enemySpd, 1), level: lv, color: def.color,
    });
    u.elite = !!elite;
    u.element = def.element || null;
    if (def.fly) u.flyer = true;
    return u;
  }

  function summonUnit(d, side, pos) {
    const owner = d.owner || null;
    const sk = d.summonKind || (['wolf', 'turret', 'drone', 'clone', 'crystal'].includes(d.kind) ? d.kind : 'wolf');
    const fracOr = (v, ref, dflt) => (v > 5 ? v : fin(ref, 100) * fin(v, dflt));
    const sp = owner ? clamp(fin(owner.summonPower, 1), 0.2, 3) : 1;
    const hp = (d.base?.hp || fracOr(d.hp, owner?.maxHp, 0.3)) * sp;
    const atk = (d.base?.atk || fracOr(d.atk, owner?.atk, 0.4)) * sp;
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
  function addUnit(u) {
    scene.add(u.rig.root); units.push(u); u._prevX = u.pos.x; u._prevZ = u.pos.z;
    if (!u._traitsAttached) { u._traitsAttached = true; attachTraitsTo(u); }
    if (F.movement && (u.kind === 'hero' || u.flyer)) {
      const m = getMover(u);
      if (u.flyer) { m.setFly(true, true); u.pos.y = Math.max(u.pos.y, clamp(fin(u.def?.flyHeight, 3), FLY_MIN, FLY_MAX)); }
    }
    return u;
  }

  // ---------- movers (movement.js or built-in) ----------
  function getMover(u) {
    if (!u) return null;
    if (u.mover) return u.mover;
    let m = null;
    if (F.movement && typeof MovM.createMover === 'function') m = safe('createMover', () => (u.talentJumps >= 2 ? MovM.createMover(u, ctx, { maxJumps: u.talentJumps }) : MovM.createMover(u, ctx)), null);
    if (!m || typeof m.update !== 'function') m = localMover(u, ctx);
    u.mover = m.builtin ? m : adaptMover(m);
    u._mstate = u.mover.state || 'ground';
    return u.mover;
  }
  const airborne = (u) => !!u.mover && u.mover.state !== 'ground' && u.mover.grounded !== true;
  const flying = (u) => !!u.mover && u.mover.state === 'fly';
  function launchUnit(t, h) {
    if (!t || !t.alive || !(h > 0) || t.kind === 'boss' || t.flyer || t.superArmor || flying(t)) return false;
    const hh = h * (t.kind === 'elite' ? 0.55 : t.kind === 'hero' && t.side === 'hero' ? 0.6 : 1);
    const m = getMover(t);
    if (m.launch(hh) === false && !airborne(t)) return false;
    t._juggled = true; t._juggleHits = 0; t.airHitAt = ctx.time;
    if (t.kind !== 'hero') { t.state = 'hit'; t.busyUntil = Math.max(t.busyUntil, ctx.time + 0.5); if (t.vel) t.vel.set(0, 0, 0); t.anim.play('launch_hit'); }
    return true;
  }
  function onLand(u) {
    const wasJuggled = u._juggled;
    u._juggled = false; u._juggleHits = 0;
    if (u.kind === 'hero' && u.mover?.builtin) heroEvent(u, 'land');
    fireTrait(u, 'onLand', { impact: 0, heavy: false, launched: wasJuggled });
    if (wasJuggled && u.kind !== 'hero') { u.anim.play('land_heavy'); u.busyUntil = Math.max(u.busyUntil, ctx.time + 0.35); fx.burst(_v3.copy(u.pos).setY(0.2).clone(), { color: '#c8b8a0', count: 8, speed: 2.5, size: 0.3, life: 0.4, kind: 'smoke' }); }
    else if (u === ctx.player) fx.ring(u.pos.clone().setY(0.05), { color: u.fxColor || u.color || '#9fe8ff', radius: 1.1, life: 0.3, thickness: 0.15 });
  }

  // ---------- destructibles ----------
  function areaHit(center, radius, force, src) {
    if (!destructOn || disposed || typeof DesM.areaHit !== 'function') return;
    try { DesM.areaHit(ctx, center, fin(radius, 2), fin(force, 1), src ? { src } : undefined); } catch (e) { warnOnce('destruct.areaHit', e); }
  }
  ctx.destruct = { // replaced by the populated system (destructibles.populate sets ctx.destruct)
    areaHit: (c, r, f, o) => areaHit(c, r, f, o?.src),
    update: (dt) => { if (destructOn) safe('destruct.update', () => DesM.update?.(dt)); },
    dispose: () => { if (destructOn) { destructOn = false; safe('destruct.dispose', () => DesM.dispose?.()); } },
    get active() { return destructOn; },
  };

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
  function hitReact(target, mult, opts, src) {
    if (!target.alive || target.stunUntil > ctx.time) return;
    if (target.kind === 'boss' || target.state === 'skill' || target.superArmor) return;
    // directional reaction: animator reads {from} (attacker / impact position) and strength
    const ho = { from: src && src !== target ? src.pos : (opts.from || null), strength: clamp(fin(mult, 1) / 2, 0.3, 1.5) };
    if (target.side === 'hero' && target.kind === 'hero') {
      if (target !== ctx.player || ((target.state === 'idle') && target.busyUntil <= ctx.time)) target.anim.play('hit', ho);
      return;
    }
    if (target.kind === 'elite' && mult < 1.5 && !opts.knock) return;
    target.anim.play('hit', ho);
    target.state = 'hit';
    target.busyUntil = Math.max(target.busyUntil, ctx.time + (target.kind === 'elite' ? 0.2 : 0.3));
  }

  const PARRY_WINDOW = 0.18, BLOCK_MULT = 0.3;
  /** is the attacker (or hit origin) inside the target's front ±80°? */
  function frontal(target, src, from) {
    const p = src && src !== target ? src.pos : from;
    if (!p) return true;
    const dx = p.x - target.pos.x, dz = p.z - target.pos.z, l = Math.hypot(dx, dz);
    if (l < 0.05) return true;
    return (Math.sin(target.facing) * dx + Math.cos(target.facing) * dz) / l > 0.17;
  }
  function setBlocking(u, on) {
    if (!u || !!u.blocking === !!on) return;
    u.blocking = !!on;
    if (on) { u._blockAt = ctx.time; u._wasBlocking = true; u.anim.play('block', { loop: true }); u.state = u.state === 'move' ? 'idle' : u.state; }
    else { u._wasBlocking = false; if (u.alive && u.state !== 'stun') u.anim.play('idle'); }
  }
  function parry(target, src) {
    target._blockAt = -9; // one perfect parry per guard press
    target.invulnUntil = Math.max(target.invulnUntil, ctx.time + 0.2);
    if (src && src.alive && src.side !== target.side) {
      stun(src, 1);
      const dx = src.pos.x - target.pos.x, dz = src.pos.z - target.pos.z, l = Math.hypot(dx, dz) || 1;
      if (src.kind !== 'boss') { src._knock.x += (dx / l) * 4; src._knock.z += (dz / l) * 4; }
    }
    const c = '#ffe27a';
    const at = _v3.copy(target.pos); at.y += target.rig.height * 0.6;
    fx.ring(at.clone(), { color: c, radius: 1.8, life: 0.35, thickness: 0.25 });
    fx.burst(at.clone(), { color: c, count: 18, speed: 6, size: 0.16, life: 0.35, kind: 'star' });
    fx.text(at.clone().setY(target.pos.y + target.headY + 0.6), 'SAVUŞTURMA!', c);
    sfx('parry', 'metal', { vol: 0.9 });
    heroEvent(target, 'parry');
    if (target === ctx.player || src === ctx.player) { cameraPunch(0.6); shake(0.3); hitstop(90); slowmo(0.45, 0.25); }
    target.anim.play('parry');
    after(0.32, () => { if (target.blocking && target.alive) target.anim.play('block', { loop: true }); });
    fireTrait(target, 'onParry', src);
    emit('parry', { side: target.side, heroId: target.kind === 'hero' ? target.id : null });
  }
  function teamGain(src, target, dmg) {
    if (!src || src.side !== 'hero' || !teamCtl) return;
    const real = teamCtl.__real;
    if (real && !real.builtin) { if (typeof real.onDamage === 'function') safe('team.onDamage', () => real.onDamage(src, target, dmg)); } // team.js polls ctx.damageDealt
    else if (localTeamState && !localTeamState.ulting) {
      localTeamState.gauge = Math.min(100, localTeamState.gauge + (dmg / Math.max(50, (ctx.player?.atk || 120) * 90)) * 100);
    }
  }

  function damage(src, target, mult = 1, opts = {}) {
    if (disposed || !target || !target.alive || target.benched) return 0;
    if (ending && !opts.force) return 0;
    if (target.invulnUntil > ctx.time) {
      if (target.side === 'hero' && ctx.time - (target._missAt ?? -9) > 0.5) { target._missAt = ctx.time; fx.text(target.pos.clone().setY(target.headY + 0.3), 'Kaçtı', '#9fe8ff'); }
      return 0;
    }
    // v2 guard: frontal block −70%, perfect parry negates and stuns the attacker
    let guard = 1;
    const dotKind = opts.kind === 'status' || opts.kind === 'reaction' || opts.reaction || opts.dot;
    if (target.blocking && !opts.unblockable && !dotKind && frontal(target, src, opts.from)) {
      if (ctx.time - target._blockAt <= fin(target.parryWindow, PARRY_WINDOW)) { parry(target, src); return 0; }
      guard = BLOCK_MULT;
    }
    // talents: element / status power (dots & reactions), air-combo damage
    if (src) {
      if (dotKind) {
        if (opts.kind === 'status' || opts.dot) mult *= fin(src.elementPower, 1) * fin(src.statusPower, 1);
        else if (!src._elApplying) mult *= fin(src.elementPower, 1); // reactions triggered outside battle's own applyElement
      } else if (src.airDmgMul > 1 && src._airAtkUntil > ctx.time && airborne(src)) mult *= src.airDmgMul;
    }
    const atk = src ? src.atk : fin(opts.atk, 100);
    const defStat = Math.max(0, target.defense);
    // armor constant grows with the attacker's level (balance.proposedArmorK) so defense doesn't erase damage late-game
    const armorK = 100 * (1 + 0.09 * (Math.max(1, fin(src ? src.level : opts.level, 1)) - 1));
    let dmg = atk * fin(mult, 1) * (armorK / (armorK + defStat)) * rnd(0.9, 1.1);
    const critChance = src ? clamp(fin(src.crit, 5) / 100, 0, 0.9) : 0;
    const crit = opts.crit === true || (opts.crit !== false && Math.random() < critChance);
    if (crit) dmg *= 1.6;
    dmg *= Math.max(0.1, 1 + target._bs.dmgTaken + target._st.dmgTaken) * guard;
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
    const fbHeavy = !!(src && src._fbHeavyUntil > ctx.time && opts.kind === 'basic');
    const isHeavy = !!(opts.heavy || opts.kind === 'heavy' || fbHeavy);
    // bookkeeping
    if (src && src.side === 'hero') {
      ctx.damageDealt += dmg;
      if (target.kind === 'boss') ctx.bossDamage += dmg;
      if (src === ctx.player || src.owner === ctx.player) { ctx.combo = ctx.time - ctx.comboAt > 2 ? 1 : ctx.combo + 1; ctx.comboAt = ctx.time; if (ctx.combo > ctx.maxCombo) ctx.maxCombo = ctx.combo; }
      teamGain(src, target, dmg);
    }
    // feedback
    flash(target, guard < 1 ? 0x88bbff : absorbed >= dmg ? 0x66ccff : 0xffffff);
    const numPos = target.pos.clone(); numPos.y += target.headY + 0.25; numPos.x += rnd(-0.3, 0.3);
    fx.number(numPos, dmg, { crit, color: target.side === 'hero' ? '#ff5a5a' : (crit ? '#ffd23a' : '#ffffff') });
    if (opts.fx && opts.kind !== 'skill') fx.burst(numPos.setY(target.pos.y + target.rig.height * 0.55), { color: src?.fxColor || src?.color || '#ffffff', count: crit ? 10 : 5, speed: 4, size: 0.12, life: 0.3, kind: 'spark' });
    if (!opts.silent) audio.play(crit || mult >= 1.8 ? 'hit_heavy' : 'hit', { vol: target.side === 'hero' ? 0.5 : 0.7, pitch: rnd(0.9, 1.1) });
    if (src && src.lifesteal > 0 && hpDmg > 0 && src.alive && src !== target && !dotKind && !opts.fromTrait && !opts.trait) src._lsAcc += hpDmg * src.lifesteal;
    if (guard < 1) {
      if (ctx.time - (target._guardHitAt ?? -9) > 0.25) { target._guardHitAt = ctx.time; target.anim.play('guard_hit', { from: src ? src.pos : (opts.from || null), strength: clamp(mult / 2, 0.3, 1.5) }); }
      fx.burst(numPos.clone(), { color: '#9fd8ff', count: 6, speed: 3, size: 0.12, life: 0.25, kind: 'spark' });
      if (ctx.time - (target._blockSfxAt ?? -9) > 0.15) { target._blockSfxAt = ctx.time; sfx('shield', 'shield', { vol: 0.45 }); heroEvent(target, 'block'); }
      fireTrait(target, 'onBlock', src, { dmg, blocked: true });
    }
    // knockback (away from source)
    const kn = fin(opts.knock, 0) * (guard < 1 ? 0.2 : 1);
    if (kn > 0 && target.kind !== 'boss' && !target.immovable) {
      const from = src ? src.pos : (opts.from || target.pos);
      let dx = target.pos.x - from.x, dz = target.pos.z - from.z; const l = Math.hypot(dx, dz);
      if (l < 1e-3) { dx = Math.sin(src ? src.facing : 0); dz = Math.cos(src ? src.facing : 0); } else { dx /= l; dz /= l; }
      const k = kn * (target.kind === 'elite' ? 0.45 : target.kind === 'hero' ? 0.5 : 1) * 2.2;
      target._knock.x += dx * k; target._knock.z += dz * k;
    }
    if (opts.stun && guard === 1) stun(target, opts.stun);
    // hit-stop on heavy player hits / player being hit hard
    if (!opts.noHitstop && (src === ctx.player || target === ctx.player) && (crit || mult >= 1.6 || kn >= 3)) hitstop(src === ctx.player ? (mult >= 2.5 ? 80 : 50) : 40);
    if (target === ctx.player && hpDmg > target.maxHp * 0.06) shake(0.2);
    if (target === ctx.player && hpDmg > target.maxHp * 0.05 && ctx.time - target._hurtAt > 1.2) { target._hurtAt = ctx.time; heroEvent(target, 'hurt'); }
    // heavy impact: destructibles + camera
    if (isHeavy && src && ctx.time - src._heavyAreaAt > 0.25) {
      src._heavyAreaAt = ctx.time;
      _v3.set(Math.sin(src.facing), 0, Math.cos(src.facing)).multiplyScalar(1.4).add(src.pos); _v3.y = 0;
      areaHit(_v3, 2.6, 2.6, src);
      if (src === ctx.player) { cameraPunch(0.4); shake(0.25); }
    }
    if (opts.out && typeof opts.out === 'object') { opts.out.crit = crit; opts.out.dmg = dmg; opts.out.blocked = guard < 1; }
    const byTrait = !!(opts.trait || opts.fromTrait || opts.kind === 'trait');
    const traitInfo = (hasTraits && (src?._traits || target._traits)) ? {
      dmg, amount: dmg, crit, mult, heavy: isHeavy, air: !!opts.air, blocked: guard < 1, element: opts.element || null, trait: byTrait,
      kind: isHeavy ? 'heavy' : opts.air ? 'air' : (opts.kind || 'skill'), finisher: isHeavy || mult >= 1.6,
    } : null;
    if (target.hp <= 0) kill(target, src);
    else {
      if (hpDmg > 0 && guard === 1) hitReact(target, mult, opts, src);
      // elements: explicit opts.element / opts.status; heavies apply the attacker's element
      if (hasEl && !dotKind) {
        const el = opts.element || (fbHeavy ? (src.element || 'physical') : null);
        const ep = src ? fin(src.elementPower, 1) * fin(src.statusPower, 1) : 1;
        if (el && typeof ElM.applyElement === 'function') {
          if (src) src._elApplying = true;
          safe('elements.apply', () => ElM.applyElement(ctx, src, target, el, fin(opts.elementPower, fbHeavy ? 0.6 : 1) * ep));
          if (src) src._elApplying = false;
        }
        const st = opts.status;
        if (st && st.id && target.alive && Math.random() < Math.min(1, fin(st.chance, 1) * fin(src?.elementPower, 1)) && typeof ElM.addStatus === 'function') safe('elements.status', () => ElM.addStatus(ctx, target, st.id, { time: fin(st.time, 3), src }));
      }
      // launch / juggle
      if (target.alive && guard === 1) {
        const lh = fin(opts.launch, 0) || (fbHeavy ? src._fbHeavyLaunch : 0);
        if (lh > 0) launchUnit(target, lh);
        else if (target._juggled && airborne(target) && target.kind !== 'boss') {
          target.airHitAt = ctx.time;
          if (++target._juggleHits <= 8) target.mover.juggle(3);
        }
      }
    }
    if (traitInfo) {
      if (src && src !== target && !byTrait) { fireTrait(src, 'onHit', target, traitInfo); if (crit) fireTrait(src, 'onCrit', target, traitInfo); }
      if (target.alive) fireTrait(target, 'onDamaged', src, traitInfo);
    }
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
  /** lifesteal talent: heal accumulated amount silently, show one number per 0.6 s */
  function flushLifesteal(u) {
    const a = Math.min(u._lsAcc, u.maxHp - u.hp); u._lsAcc = 0;
    if (!(a > 0) || !u.alive) return;
    u.hp += a; u._lsShow += a;
    if (ctx.time - u._lsShowAt > 0.6 && u._lsShow >= 1) {
      u._lsShowAt = ctx.time;
      if (!u.benched) fx.number(_v3.set(u.pos.x, u.pos.y + u.headY + 0.45, u.pos.z).clone(), Math.round(u._lsShow), { heal: true, color: '#7dffb0' });
      u._lsShow = 0;
    }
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
  function shake(a) {
    if (!shakeOn) return;
    if (directorOk) { safe('director.shake', () => director.shake(fin(a))); return; }
    shakeAmt = Math.min(1, Math.max(shakeAmt, fin(a)));
  }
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
    if (u.blocking) u.blocking = false;
    if (u === lockTarget) setLock(null);
    if (src && src !== u) fireTrait(src, 'onKill', u);
    if (hasEl && typeof ElM.clearStatuses === 'function') safe('elements.clear', () => ElM.clearStatuses(u));
    if (u.kind === 'boss') {
      const last = !ctx.bosses.some(b => b !== u && b.alive) && !spawnQueue.some(q => q.boss);
      if (last && F.cine && typeof BossC.finisher === 'function') {
        cineHold = realTime + 5;
        const pr = safe('bosscine.finisher', () => BossC.finisher(ctx, u), null);
        if (pr && typeof pr.then === 'function') pr.then(() => { cineHold = 0; }, () => { cineHold = 0; }); else cineHold = 0;
      } else slowmo(0.3, 0.9);
      shake(0.8); fx.explosion(u.pos.clone().setY(1.5), { color: u.color || '#ff8040', radius: 6 }); audio.play('explosion');
      heroEvent(u, 'die');
    }
    if (u.side === 'hero' && u.kind === 'hero') {
      heroEvent(u, 'die');
      audio.play('hit_heavy', { vol: 0.8, pitch: 0.7 });
      if (u === ctx.player) after(0.9, () => autoSwitch());
    }
    if (u.side === 'enemy' && u.kind === 'hero') after(1.2, () => nextEnemyHero());
  }
  function removeUnit(u) { if (!u) return; if (u.alive) kill(u, null, true); else u._removeNow = true; }

  function dodge(u, dir) {
    if (!u || !u.alive || u.stunUntil > ctx.time || u.dodgeCd > 0) return false;
    if (u.dashMax > 1 && !(u.dashCh > 0)) return false;
    const d = _v1.copy(dir && Number.isFinite(dir.x) ? dir : { x: Math.sin(u.facing), y: 0, z: Math.cos(u.facing) }); d.y = 0;
    if (d.lengthSq() < 1e-4) d.set(Math.sin(u.facing), 0, Math.cos(u.facing));
    d.normalize();
    if (u.blocking) setBlocking(u, false);
    const mvf = u.heroDef?.move || {};
    const c = u.fxColor || u.color || '#9fe8ff';
    u.facing = Math.atan2(d.x, d.z);
    u._buffered = false; u.dodgeCd = 1.2; u.state = 'dodge';
    if (u.dashMax > 1) { // extra_dash talent: charges refill one per 1.2 s, short gap between dashes
      u.dashCh--; if (!(u._dashRe > 0)) u._dashRe = 1.2;
      if (u.dashCh > 0) u.dodgeCd = 0.32;
    }
    if (F.movement && mvf.teleport) { // blink: instant hop with i-frames
      fx.burst(u.pos.clone().setY(u.pos.y + 1), { color: c, count: 14, speed: 4, size: 0.2, life: 0.35, kind: 'star' });
      u.pos.x += d.x * 5.5; u.pos.z += d.z * 5.5; clampBounds(u); resolveObstacles(u);
      u._dodgeDir.set(0, 0, 0); u._dodgeUntil = ctx.time + 0.14; u.invulnUntil = Math.max(u.invulnUntil, ctx.time + 0.3); u.busyUntil = ctx.time + 0.14;
      u.anim.play('teleport_in');
      fx.ring(u.pos.clone().setY(0.05), { color: c, radius: 1.4, life: 0.35, thickness: 0.2 });
      sfx('whoosh', 'dash', { vol: 0.6 });
    } else {
      u._dodgeDir.copy(d); u._dodgeUntil = ctx.time + 0.3; u.invulnUntil = Math.max(u.invulnUntil, ctx.time + 0.4);
      u.busyUntil = ctx.time + 0.3;
      u.anim.play('dodge');
      audio.play('dash', { vol: 0.6 });
      fx.burst(u.pos.clone().setY(u.pos.y + 0.4), { color: c, count: 8, speed: 2, size: 0.25, life: 0.35, kind: 'smoke' });
    }
    if (u.mover && mvf.airDash && airborne(u)) u.mover.airDash(d);
    fireTrait(u, 'onDodge', d);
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
      if (!p.dead && projFrozen && (projFrozen === 'all' || p.side === projFrozen)) continue; // time stop: shots hang in the air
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
        const hitOb = !p.dead && obstacles.length ? obstacleAt(p.obj.position.x, p.obj.position.z, p.r, p.side, p.obj.position.y) : null;
        if (hitOb) {
          fx.burst(p.obj.position.clone(), { color: p.color, count: 6, speed: 2.5, size: 0.14, life: 0.25, kind: 'spark' });
          if (hitOb.destructible) areaHit(p.obj.position, p.r + 0.4, Math.max(1, p.mult), p.src);
          if (p.onEnd) safe('proj.onEnd', () => p.onEnd(p.obj.position.clone(), p));
          p.dead = true;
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
    if (old && old !== u && old.blocking) setBlocking(old, false);
    if (u._assistUntil) endAssist(u, true);
    u.benched = false; u.rig.root.visible = true; u.hidden = false;
    if (u.mover) u.mover.reset();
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
    if (intro) { audio.play('switch'); hud.toast?.(u.def?.name || ''); heroEvent(u, 'switch'); fireTrait(u, 'onSwitchIn'); }
    if (directorOk) safe('director.follow', () => director.follow(u));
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

  // ---------- assists / team ult helpers (used by the built-in team and exposed for team.js) ----------
  /** bring a benched hero onto the field next to the player for `dur` seconds (invulnerable, untargetable). */
  function bringIn(u, pos, dur = 1.6) {
    if (!u || !u.alive || u === ctx.player || ending || disposed) return false;
    const p = ctx.player;
    if (pos) u.pos.copy(pos); else if (p) u.pos.set(p.pos.x + rnd(-2.2, 2.2), 0, p.pos.z + rnd(-2.2, 2.2));
    u.pos.y = 0; clampBounds(u);
    u.benched = false; u.untargetable = true; u.rig.root.visible = true; u.hidden = false; u.state = 'idle'; u.busyUntil = ctx.time;
    u.invulnUntil = ctx.time + dur + 0.2; u._assistUntil = ctx.time + dur; u.vel.set(0, 0, 0); u._knock.set(0, 0, 0);
    if (u.mover) { u.mover.reset(); u.pos.y = 0; }
    if (!units.includes(u)) { scene.add(u.rig.root); units.push(u); }
    u._prevX = u.pos.x; u._prevZ = u.pos.z;
    const tg = nearest(u, 30); if (tg) u.facing = Math.atan2(tg.pos.x - u.pos.x, tg.pos.z - u.pos.z); else if (p) u.facing = p.facing;
    u.anim.play('assist_in');
    const c = u.fxColor || u.color || '#66e0ff';
    fx.pillar(u.pos.clone(), { color: c, height: 5, radius: 0.9, life: 0.5 });
    fx.burst(u.pos.clone().setY(1), { color: c, count: 16, speed: 4, size: 0.2, life: 0.45, kind: 'star' });
    audio.play('switch', { vol: 0.6 });
    heroEvent(u, 'switch');
    return true;
  }
  function endAssist(u, keep) {
    if (!u || !u._assistUntil) return;
    u._assistUntil = 0; u.untargetable = false;
    if (keep || u === ctx.player) return;
    const c = u.fxColor || u.color || '#66e0ff';
    if (u.rig.root.visible) fx.burst(u.pos.clone().setY(1), { color: c, count: 12, speed: 3, size: 0.2, life: 0.4, kind: 'smoke' });
    u.anim.play('assist_out');
    u.benched = true; u.rig.root.visible = false; u.state = u.alive ? 'idle' : 'dead'; u.vel.set(0, 0, 0); u.blocking = false;
    const i = units.indexOf(u); if (i >= 0) units.splice(i, 1);
  }
  function sendOut(u) { endAssist(u, false); }

  /** built-in team (team.js fallback): assist (cd 14 s per slot) + team ult (gauge 0-100 from damage). */
  function localTeam() {
    const st = localTeamState = { gauge: 0, ulting: false, cds: [0, 0], cdMax: 14 };
    const pickSkill = (u) => { let bi = -1, bp = -1; for (let i = 0; i < 3; i++) { const sk = u.skillDefs[i]; if (sk && fin(sk.power, 2) > bp) { bp = fin(sk.power, 2); bi = i; } } return bi; };
    return {
      builtin: true,
      get gauge() { return st.gauge; }, set gauge(v) { st.gauge = clamp(fin(v), 0, 100); },
      get ready() { return st.gauge >= 100 && !st.ulting; }, get active() { return st.ulting; },
      addGauge(n) { if (!st.ulting) st.gauge = clamp(st.gauge + fin(n), 0, 100); return st.gauge; },
      get assistCd() { return st.cds; }, assistCdMax: 14,
      canAssist(slot = 1) { const i = clamp((slot | 0) - 1, 0, 1), u = ctx.benched[i]; return !!(u && u.alive && !(st.cds[i] > 0) && !ending && !st.ulting); },
      update(dt) { for (let i = 0; i < 2; i++) if (st.cds[i] > 0) st.cds[i] = Math.max(0, st.cds[i] - dt); },
      /** slot 1|2 → ctx.benched[0|1] (same as team.js) */
      assist(slot = 1) {
        const si = clamp((slot | 0) - 1, 0, 1);
        const u = ctx.benched[si];
        if (!u || !u.alive || st.cds[si] > 0 || ending || st.ulting || !ctx.player?.alive) return false;
        if (!bringIn(u, null, 1.7)) return false;
        st.cds[si] = st.cdMax * clamp(fin(ctx.assistCdMul, 1), 0.2, 1);
        const i = pickSkill(u);
        after(0.25, () => { if (u._assistUntil && u.alive) { const tg = nearest(u, 30); if (tg) u.facing = Math.atan2(tg.pos.x - u.pos.x, tg.pos.z - u.pos.z); if (i >= 0) castSkillFree(u, i); else ctx._basicHit(u, u.combo[u.combo.length - 1], 99); } });
        after(1.7, () => endAssist(u));
        emit('teamAssist', { heroId: u.id, slot });
        return true;
      },
      teamUlt() {
        if (st.gauge < 100 || st.ulting || ending || !ctx.player?.alive) return false;
        st.ulting = true; st.gauge = 0;
        const p = ctx.player, crew = ctx.team.filter(h => h.alive);
        slowmo(0.4, 1.0); shake(0.7); fx.flash(p.fxColor || p.color || '#ffffff', 0.45);
        hud.bigText?.('TAKIM ULTİSİ', crew.map(h => h.def?.name || h.id).join(' • '));
        sfx('team_ult', 'ult', { vol: 1 });
        if (directorOk) cameraShot('team_ult', { target: p, dur: 2.2 });
        let k = 0;
        for (const h of crew) {
          if (h !== p) { const a = (k / Math.max(1, crew.length - 1)) * Math.PI - Math.PI / 2 + p.facing; bringIn(h, _v1.set(p.pos.x + Math.sin(a) * 2.4, 0, p.pos.z + Math.cos(a) * 2.4), 2.4); }
          const delay = 0.15 + k * 0.3; k++;
          after(delay, () => { if (h.alive && (h === ctx.player || h._assistUntil)) { const tg = nearest(h, 30); if (tg) h.facing = Math.atan2(tg.pos.x - h.pos.x, tg.pos.z - h.pos.z); castSkillFree(h, h.skillDefs[3] ? 3 : 0); } });
          if (h !== p) after(2.4, () => endAssist(h));
        }
        after(2.4, () => { st.ulting = false; });
        emit('teamUlt', { heroes: crew.map(h => h.id) });
        return true;
      },
      synergy() { return []; },
      dispose: noop,
    };
  }

  /** revive a fallen team hero with frac × maxHp */
  function reviveHero(u, frac = 0.3) {
    if (!u || u.alive || ending || disposed) return false;
    u.alive = true; u.hp = Math.max(1, u.maxHp * clamp(fin(frac, 0.3), 0.05, 1)); u.state = 'idle'; u._removeNow = false;
    u.stunUntil = 0; u.slowUntil = 0; u.busyUntil = ctx.time + 0.6; u.invulnUntil = ctx.time + 1.5; u.shield = 0; u.buffs.length = 0; recomputeBuffs(u);
    u._juggled = false; u.pos.y = 0; u._lowHp = false;
    if (hasEl && typeof ElM.clearStatuses === 'function') safe('elements.clear', () => ElM.clearStatuses(u));
    if (!u.benched) {
      if (!units.includes(u)) { scene.add(u.rig.root); units.push(u); }
      u.rig.root.visible = true; u.anim.play('intro');
      const c = '#ffe9a0';
      fx.pillar(u.pos.clone(), { color: c, height: 7, radius: 1.1, life: 0.8 });
      fx.text(u.pos.clone().setY(u.headY + 0.7), 'DİRİLİŞ!', c);
    } else u.anim.play('idle');
    audio.play('heal', { vol: 0.8 });
    emit('heroRevived', { heroId: u.id, side: u.side });
    return true;
  }
  /** a fresh rig with the unit's look (clones / afterimages). Caller owns it (add to scene, dispose). */
  function cloneRig(u) {
    if (!u) return null;
    let rig = null;
    if (u.heroDef) rig = safe('buildHero(clone)', () => HumM.buildHero?.(u.heroDef, u.costumeId || 'base'), null);
    else if (u.def?.id && ENEMIES[u.def.id]) rig = safe('buildEnemy(clone)', () => EnmM.buildEnemy?.(u.def.id), null);
    rig = finishRig(rig, { height: u.rig?.height || 1.8, color: u.color, color2: u.fxColor || u.color, glow: u.fxColor || u.color, kind: u.rig?.fallback && u.def?.model?.body === 'beast' ? 'beast' : 'humanoid' });
    if (u.rig?.root && rig.root.scale) rig.root.scale.copy(u.rig.root.scale);
    return rig;
  }

  // ---------- enemy heroes (arena PvP): one active, the rest tag in when it falls ----------
  const enemyHeroQueue = [];
  for (const eh of config.enemyHeroes || []) {
    if (!eh || !eh.heroId) continue;
    const hid = !HERO[eh.heroId] && eh.alt && HERO[eh.alt] ? eh.alt : eh.heroId;
    const u = heroUnit(hid, 'enemy', { level: eh.level || config.enemyLevel || 1, stars: eh.stars || 1, tier: eh.tier || 1, costume: eh.costume || null });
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
    if (anchorU && anchorU.alive && Math.random() < 0.5) u.tauntedBy = anchorU;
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
  let waveIdx = -1, waveActive = false, nextWaveAt = waves.length ? (enemyHeroQueue.length ? 2.5 : 1.0) : -1, wavesDone = waves.length === 0, wavesCleared = 0;
  // (waves + rival heroes: both come — rivals after 0.6 s, the first wave after 2.5 s)
  const spawnQueue = []; let nextSpawnAt = 0, spawnCursor = Math.floor(Math.random() * spawnPts.length);
  const MAX_ENEMIES = 22;

  function startWave(i) {
    const w = waves[i]; if (!w) return;
    waveIdx = i; waveActive = true; ctx.wave = i + 1;
    const lvDefault = config.enemyLevel || 1;
    for (const e of w.enemies || []) {
      const n = Math.max(1, fin(e.count, 1) | 0);
      for (let k = 0; k < n; k++) spawnQueue.push({ id: e.id, alt: e.alt, level: e.level || lvDefault, elite: !!e.elite });
    }
    if (w.boss && w.boss.id) spawnQueue.push({ id: w.boss.id, alt: w.boss.alt, level: w.boss.level || lvDefault, boss: true });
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
    const u = enemyUnit(q.id, q.level, q.elite, q.boss, q.alt);
    const sp = q.boss ? bossSpawnPoint() : nextSpawnPoint();
    u.pos.set(sp.x + rnd(-1.2, 1.2), 0, sp.z + rnd(-1.2, 1.2));
    clampBounds(u);
    const tgt = ctx.player ? ctx.player.pos : heroSpawn;
    u.facing = Math.atan2(tgt.x - u.pos.x, tgt.z - u.pos.z);
    addUnit(u); attachAI(u);
    assignRaid(u, !!q.boss);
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
    u._cinePhase = 1;
    audio.music('boss');
    hud.setBoss?.(u);
    if (F.cine && typeof BossC.bossIntro === 'function') {
      const pr = safe('bosscine.bossIntro', () => BossC.bossIntro(ctx, u), null);
      if (pr && typeof pr.catch === 'function') pr.catch((e) => warnOnce('bosscine.bossIntro(async)', e));
      if (pr) { heroEvent(u, 'intro'); return; }
    }
    audio.play('boss_intro');
    hud.bigText?.(u.def?.name || 'BOSS', u.def?.title || 'Boss');
    camFocus = { unit: u, until: realTime + 1.7 };
    shake(0.5);
  }
  /** boss hp crossing 60% / 30% → phase 2 / 3 cinematic (bosscine.phaseShift, or a built-in banner) */
  function checkBossPhases() {
    for (const b of ctx.bosses) {
      if (!b.alive) continue;
      const f = b.hp / b.maxHp, want = f <= 0.3 ? 3 : f <= 0.6 ? 2 : 1;
      if (want <= (b._cinePhase || 1)) continue;
      b._cinePhase = want;
      let pr = null;
      if (F.cine && typeof BossC.phaseShift === 'function') pr = safe('bosscine.phaseShift', () => BossC.phaseShift(ctx, b, want), null);
      if (pr && typeof pr.catch === 'function') pr.catch((e) => warnOnce('bosscine.phaseShift(async)', e));
      if (!pr) fx.ring(b.pos.clone().setY(0.1), { color: b.color || '#ff4060', radius: 6, life: 0.7, thickness: 0.4 }); // ai.js shows the banner
      emit('bossPhase', { bossId: b.def?.id || b.id, phase: want });
    }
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
  // v2 ctx
  ctx.mover = (u) => getMover(u);
  ctx.launch = (u, h) => launchUnit(u, h);
  ctx.reviveHero = reviveHero; ctx.cloneRig = cloneRig; ctx.bringIn = bringIn; ctx.sendOut = sendOut; ctx.castSkillFree = castSkillFree;
  ctx.setBlocking = setBlocking; ctx.areaHit = (c, r, f) => areaHit(c, r, f); ctx.isAirborne = (u) => airborne(u);
  ctx.lockOn = (u) => setLock(u || null);

  for (const h of ctx.team) { h._traitsAttached = true; attachTraitsTo(h); if (F.movement) getMover(h); }

  // ---------- config.startHp: hp carried over from the previous stage ----------
  applyStartHp(config.startHp);
  function applyStartHp(sh) {
    if (!sh || typeof sh !== 'object') return;
    const fr = ctx.team.map((h, i) => { const v = Array.isArray(sh) ? sh[i] : sh[h.id]; return Number.isFinite(+v) && v !== null && v !== '' ? clamp(+v, 0, 1) : null; });
    if (!fr.some((v, i) => v === null || v > 0)) return; // nobody would be standing: ignore (engine ends such missions itself)
    fr.forEach((v, i) => {
      if (v === null) return;
      const h = ctx.team[i];
      if (v <= 0) { h.alive = false; h.hp = 0; h.state = 'dead'; h._deadAt = -99; }
      else h.hp = Math.max(1, Math.round(h.maxHp * v));
    });
  }
  // talents: opening shield; assist cooldown (team-wide while the hero is in the team)
  ctx.assistCdMul = 1;
  for (const h of ctx.team) {
    if (h.assistCdMul > 0) ctx.assistCdMul = Math.min(ctx.assistCdMul, h.assistCdMul);
    if (h.startShield > 0 && h.alive) addBuff(h, { id: 'talent_shield', stat: 'shield', value: h.startShield, time: 600 });
  }

  // spawn the first (living) hero before the HUD so it can read ctx.player
  const firstAlive = ctx.team.find(h => h.alive) || ctx.team[0];
  const startFacing = Math.atan2(camDir.x, camDir.z);
  if (firstAlive) activateHero(firstAlive, heroSpawn, startFacing, false);
  if (enemyHeroQueue.length) after(0.6, () => nextEnemyHero());

  // ---------- allied NPCs (config.allyNpc) & defend anchor (config.anchor) ----------
  const allies = [], escorts = [];
  ctx.allies = allies; ctx.escorts = escorts; ctx.anchor = null;
  let anchorU = null;
  const plates = [];
  const camRight = new THREE.Vector3(-camDir.z, 0, camDir.x);
  const allyCfg = config.allyNpc ? (Array.isArray(config.allyNpc) ? config.allyNpc : [config.allyNpc]) : [];
  allyCfg.forEach((a, i) => safe('allyNpc', () => spawnAlly(a, i)));
  const anchorCfg = config.anchor !== undefined ? config.anchor : sagaStage(config.missionId, config.stageIdx)?.anchor;
  if (anchorCfg && typeof anchorCfg === 'object') safe('anchor', () => spawnAnchor(anchorCfg));

  /** NPC without a hero id → a hero-like def from its saga model spec (name, look), modest stats */
  function npcHeroDef(a, spec, escort) {
    const id = a.id || spec?.id || 'npc';
    const fb = fallbackHeroDef(id);
    const col = spec?.color || '#38e1ff';
    return {
      ...fb, id, name: a.name || spec?.name || 'Müttefik', title: spec?.title || '', npc: true,
      base: escort ? { hp: 1100, atk: 55, def: 55, crit: 5, spd: 5.6 } : { hp: 1250, atk: 115, def: 60, crit: 10, spd: 6 },
      model: spec?.model || { ...fb.model, colors: { ...fb.model.colors, primary: col, glow: col } },
      skills: escort ? [] : fb.skills.map(sk => ({ ...sk, color: col })),
    };
  }
  function spawnAlly(a, i) {
    if (!a || typeof a !== 'object') return null;
    if (!a.id && a.npc) a = { ...a, id: a.npc };
    const escort = a.role === 'escort' || a.protect === true;
    const heroId = a.heroId || (a.id && HERO[a.id] ? a.id : null);
    const lv = { level: fin(a.level, config.enemyLevel || 1), stars: fin(a.stars, 3), tier: fin(a.tier, 1), costume: a.costume || null };
    let u;
    if (heroId && HERO[heroId]) u = heroUnit(heroId, 'hero', lv, { ally: true });
    else u = heroUnit(a.id || heroId || 'npc_' + i, 'hero', lv, { ally: true, def: npcHeroDef(a, npcSpec(a.id), escort) });
    u.isAlly = true; u.allyRole = escort ? 'escort' : 'ally'; u.npcName = a.name || u.def?.name || u.id;
    const side = (i % 2 ? -1 : 1) * (2.2 + Math.floor(i / 2) * 1.6);
    u.pos.set(heroSpawn.x + camRight.x * side - camDir.x * (escort ? 2.2 : 0.6), 0, heroSpawn.z + camRight.z * side - camDir.z * (escort ? 2.2 : 0.6));
    clampBounds(u);
    u.facing = startFacing;
    addUnit(u);
    if (escort && !(heroId && HERO[heroId])) u.ai = escortAI(u); else attachAI(u);
    u.anim.play('intro'); u.busyUntil = ctx.time + 0.5; u.invulnUntil = ctx.time + 1;
    allies.push(u); if (escort) escorts.push(u);
    fx.ring(u.pos.clone().setY(0.05), { color: escort ? '#ffd34a' : '#5dff8a', radius: 1.4, life: 0.6, thickness: 0.2 });
    makePlate(u, u.npcName, escort ? '#ffd34a' : '#5dff8a', escort ? 'KORU' : 'MÜTTEFİK');
    return u;
  }
  /** non-fighting escort: keeps 2.5-4 m behind the player, sidesteps away from close enemies */
  function escortAI(u) {
    let wob = rnd(0, TAU);
    return {
      escort: true, get target() { return null; },
      update(dt) {
        if (ctx.time < u.busyUntil) { u.vel.set(0, 0, 0); return; }
        if (u.state === 'hit' || u.state === 'attack' || u.state === 'skill') u.state = 'idle';
        const p = ctx.player;
        let vx = 0, vz = 0;
        if (p && p.alive) {
          wob += dt * 0.6;
          const bx = p.pos.x - Math.sin(p.facing) * 3 + Math.sin(wob) * 1.2, bz = p.pos.z - Math.cos(p.facing) * 3 + Math.cos(wob) * 1.2;
          const dx = bx - u.pos.x, dz = bz - u.pos.z, d = Math.hypot(dx, dz);
          if (d > 0.8) { const k = Math.min(1, (d - 0.8) / 2.5); vx += (dx / d) * k; vz += (dz / d) * k; }
        }
        const th = nearest(u, 5);
        if (th) { const dx = u.pos.x - th.pos.x, dz = u.pos.z - th.pos.z, d = Math.hypot(dx, dz) || 1, k = (5 - d) / 5 * 1.6; vx += (dx / d) * k; vz += (dz / d) * k; }
        const l = Math.hypot(vx, vz), sp = u.effSpd;
        if (l < 0.05 || !(sp > 0)) { u.vel.set(0, 0, 0); if (u.state === 'move') u.state = 'idle'; return; }
        const m = Math.min(1, l);
        u.vel.set((vx / l) * sp * m, 0, (vz / l) * sp * m); u.state = 'move';
        u.facing = lerpAng(u.facing, th ? Math.atan2(th.pos.x - u.pos.x, th.pos.z - u.pos.z) : Math.atan2(vx, vz), Math.min(1, dt * 8));
      },
    };
  }
  /** static defend target (time anchor, gate, generator): enemies raid it, destroyed → defeat */
  function anchorRig(color) {
    const root = new THREE.Group();
    const mBase = new THREE.MeshStandardMaterial({ color: '#2a3248', roughness: 0.5, metalness: 0.7 });
    const mCore = new THREE.MeshStandardMaterial({ color, emissive: new THREE.Color(color), emissiveIntensity: 1.2, roughness: 0.2, metalness: 0.1, transparent: true, opacity: 0.92 });
    const mRing = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.55, depthWrite: false, blending: THREE.AdditiveBlending });
    const base = new THREE.Mesh(geo('anchorBase', () => new THREE.CylinderGeometry(1.1, 1.35, 0.6, 16)), mBase); base.position.y = 0.3; root.add(base);
    const col = new THREE.Mesh(geo('anchorCol', () => new THREE.CylinderGeometry(0.28, 0.42, 1.7, 10)), mBase); col.position.y = 1.4; root.add(col);
    const core = new THREE.Mesh(geo('anchorCore', () => new THREE.OctahedronGeometry(0.55, 0)), mCore); core.position.y = 2.75; core.scale.set(1, 1.5, 1); root.add(core);
    const ring = new THREE.Mesh(geo('anchorRing', () => new THREE.TorusGeometry(0.95, 0.05, 6, 32)), mRing); ring.position.y = 2.75; ring.rotation.x = Math.PI / 2; root.add(ring);
    const ring2 = new THREE.Mesh(geo('anchorRing2', () => new THREE.RingGeometry(1.45, 1.6, 40)), mRing); ring2.position.y = 0.03; ring2.rotation.x = -Math.PI / 2; root.add(ring2);
    const mats = [mBase, mCore, mRing], baseEm = mCore.emissive.clone();
    return {
      root, bones: {}, height: 3.3, radius: 1.15, headY: 3.4, glowMats: [mCore], materials: mats, fallback: false,
      updaters: [(dt, t) => { core.rotation.y += dt * 1.2; ring.rotation.z -= dt * 0.8; core.position.y = 2.75 + Math.sin(t * 2) * 0.08; }],
      setTint(hex) { if (hex == null) { mCore.emissive.copy(baseEm); mCore.emissiveIntensity = 1.2; } else { mCore.emissive.set(hex); mCore.emissiveIntensity = 1.6; } },
      dispose() { mats.forEach(m => m.dispose()); },
    };
  }
  function staticAnimator(rig) {
    let clock = 0;
    return safeObj({
      current: 'idle', clips: [],
      play(name, o) { if (o && typeof o.onEnd === 'function') { try { o.onHit?.(); o.onEnd(); } catch (e) { warnOnce('anchor.anim', e); } } },
      update(dt) { clock += dt; for (const f of rig.updaters) { try { f(dt, clock); } catch (e) { warnOnce('anchor.updater', e); } } },
      setMove: noop, duration: () => 0.3, dispose: noop,
    }, 'anchorAnim');
  }
  function spawnAnchor(a) {
    let maxSum = 0, defSum = 0, n = 0;
    for (const h of ctx.team) { maxSum += h.maxHp; defSum += h.defense; n++; }
    const hpIn = fin(a.hp, 0.4);
    const hp = Math.max(100, Math.round(hpIn <= 5 ? hpIn * 1.5 * Math.max(1000, maxSum) : hpIn)); // fraction: × 1.5 × team max hp
    const color = a.color || '#7fd8ff';
    const rig = anchorRig(color);
    const u = makeUnit({ id: a.id || 'anchor', side: 'hero', def: { id: a.id || 'anchor', name: a.name || 'Savunma Noktası', kind: 'anchor' }, kind: 'anchor', rig, anim: staticAnimator(rig),
      hp, atk: 0, defn: fin(a.def, n ? (defSum / n) * 1.15 : 60), crit: 0, spd: 0, color });
    u.isAnchor = true; u.superArmor = true; u.immovable = true; u.statusImmune = true; u.npcName = u.def.name; u._traitsAttached = true;
    u.taunt = true; u.tauntRadius = fin(a.tauntRadius, 4.5);
    const pp = Array.isArray(a.pos) ? a.pos : null;
    if (pp) u.pos.set(fin(pp[0]), 0, fin(pp[1])); else u.pos.set(heroSpawn.x * 0.4, 0, heroSpawn.z * 0.4);
    clampBounds(u);
    u._home = u.pos.clone();
    addUnit(u);
    anchorU = u; ctx.anchor = u;
    makePlate(u, u.npcName, color, 'SAVUN');
    return u;
  }
  function assignRaid(u, boss) {
    if (boss || !u || u.side !== 'enemy') return;
    if (anchorU && anchorU.alive && Math.random() < 0.55) { u.tauntedBy = anchorU; return; }
    const esc = escorts.find(e => e.alive);
    if (esc && Math.random() < 0.3) u.tauntedBy = esc;
  }
  /** pin immovable units (anchor) after separation / pulls */
  function pinStatics() { if (anchorU && anchorU._home) { anchorU.pos.x = anchorU._home.x; anchorU.pos.z = anchorU._home.z; anchorU.pos.y = 0; anchorU._knock.set(0, 0, 0); } }

  // nameplates: canvas sprite with name + hp bar above allies / escorts / anchor (browser only)
  function makePlate(u, label, color, tag) {
    if (headless || typeof document === 'undefined' || !document.createElement) return;
    const cv = document.createElement('canvas'); cv.width = 256; cv.height = 64;
    const g = cv.getContext && cv.getContext('2d'); if (!g) return;
    const tex = new THREE.CanvasTexture(cv);
    if ('colorSpace' in tex && THREE.SRGBColorSpace) tex.colorSpace = THREE.SRGBColorSpace;
    const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false, depthWrite: false });
    const sp = new THREE.Sprite(mat); sp.renderOrder = 30; sp.scale.set(2.4, 0.6, 1);
    scene.add(sp);
    plates.push({ u, sp, tex, mat, g, label: String(label || ''), color, tag: tag || '', last: -1 });
  }
  let plateT = 0;
  function updatePlates(dt) {
    if (!plates.length) return;
    plateT -= dt;
    const redraw = plateT <= 0; if (redraw) plateT = 0.12;
    for (const pl of plates) {
      const u = pl.u;
      const show = u.alive || ctx.time - u._deadAt < 1.5;
      pl.sp.visible = show && !u.benched;
      if (!pl.sp.visible) continue;
      pl.sp.position.set(u.pos.x, u.pos.y + u.headY * (u.rig.root.scale.y || 1) + 0.55, u.pos.z);
      if (!redraw) continue;
      const fr = u.alive ? clamp((u.hp + u.shield) / u.maxHp, 0, 1) : 0, key = Math.round(fr * 100);
      if (key === pl.last) continue;
      pl.last = key;
      const g = pl.g; g.clearRect(0, 0, 256, 64);
      g.fillStyle = 'rgba(6,10,22,0.72)'; g.fillRect(8, 4, 240, 56);
      g.font = 'bold 20px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillStyle = pl.color; g.fillText((pl.tag ? pl.tag + ' · ' : '') + pl.label, 128, 20);
      g.fillStyle = 'rgba(255,255,255,0.15)'; g.fillRect(20, 38, 216, 12);
      g.fillStyle = fr < 0.3 ? '#ff4d5e' : fr < 0.6 ? '#ffc53d' : '#5dff8a'; g.fillRect(20, 38, 216 * fr, 12);
      pl.tex.needsUpdate = true;
    }
  }
  let objT = 0;
  function updateObjectiveHud(dt) {
    if (!anchorU && !escorts.length) return;
    objT -= dt; if (objT > 0) return; objT = 0.25;
    if (anchorU) { const f = anchorU.alive ? anchorU.hp / anchorU.maxHp : 0; hud.objective?.('Savun: ' + anchorU.npcName, { progress: '%' + Math.ceil(f * 100) }); return; }
    let w = null; for (const e of escorts) if (!w || (e.alive ? e.hp / e.maxHp : 0) < (w.alive ? w.hp / w.maxHp : 0)) w = e;
    if (w) hud.objective?.('Koru: ' + escorts.map(e => e.npcName).join(', '), { progress: '%' + Math.ceil((w.alive ? w.hp / w.maxHp : 0) * 100) });
  }

  // ---------- modifiers.timeFreeze: periodic time stop ----------
  const tfCfg = mods.timeFreeze && typeof mods.timeFreeze === 'object' ? mods.timeFreeze : null;
  const tf = tfCfg ? {
    every: clamp(fin(tfCfg.every, 12), 3, 120), dur: clamp(fin(tfCfg.duration, 2.5), 0.3, 10),
    target: tfCfg.target === 'heroes' || tfCfg.target === 'all' ? tfCfg.target : 'enemies', next: 0, warned: false, until: 0, count: 0,
  } : null;
  if (tf) tf.next = Math.max(4, tf.every * 0.7);
  let projFrozen = null; // side whose projectiles hang ('all' | 'hero' | 'enemy')
  ctx.timeFreeze = tf;
  const tfHits = (u) => u.alive && !u.isAnchor && !u.benched && (tf.target === 'all' || (tf.target === 'heroes' ? u.side === 'hero' : u.side === 'enemy'));
  function updateTimeFreeze() {
    if (!tf || ending) { projFrozen = null; return; }
    const t = ctx.time;
    if (tf.until && t >= tf.until) { tf.until = 0; projFrozen = null; hud.toast?.('Zaman yeniden akıyor'); }
    if (!tf.warned && t >= tf.next - 1.2) {
      tf.warned = true;
      const p = ctx.player;
      if (p) { fx.ring(p.pos.clone().setY(0.08), { color: '#9fd0ff', radius: 3.2, life: 1.1, thickness: 0.25 }); fx.text(p.pos.clone().setY(p.pos.y + p.headY + 1.1), 'Zaman dalgası!', '#9fd0ff'); }
      sfx('warning', 'magic', { vol: 0.5, pitch: 0.6 });
    }
    if (t < tf.next) return;
    tf.next = t + tf.every; tf.warned = false; tf.count++;
    tf.until = t + tf.dur; projFrozen = tf.target === 'all' ? 'all' : tf.target === 'heroes' ? 'hero' : 'enemy';
    let n = 0;
    for (const u of units) {
      if (!tfHits(u)) continue;
      n++;
      if (u.kind === 'boss' || u.superArmor && u.kind !== 'anchor') { slow(u, 0.35, tf.dur); flash(u, 0x7fc4ff, tf.dur); continue; }
      u._tfUntil = t + tf.dur;
      u.stunUntil = Math.max(u.stunUntil, u._tfUntil); u.busyUntil = Math.max(u.busyUntil, u.stunUntil);
      u.state = 'stun'; u.vel.set(0, 0, 0); u._knock.set(0, 0, 0);
      if (u.blocking) setBlocking(u, false);
      flash(u, 0x7fc4ff, tf.dur);
    }
    const p = ctx.player, c = '#9fd0ff';
    fx.flash(c, 0.3);
    if (p) { fx.ring(p.pos.clone().setY(0.06), { color: c, radius: Math.min(16, boundR * 0.7), life: 0.7, thickness: 0.5 }); fx.text(p.pos.clone().setY(p.pos.y + p.headY + 1.2), 'ZAMAN DURDU!', c); }
    sfx('time_stop', 'magic', { vol: 0.8, pitch: 0.5 });
    slowmo(0.5, 0.25); shake(0.25);
    emit('timeFreeze', { target: tf.target, duration: tf.dur, units: n });
  }

  // ---------- team (team.js or built-in): assists, team ult, gauge, synergy ----------
  if (F.team && typeof TeamM.createTeam === 'function') {
    const t = safe('createTeam', () => TeamM.createTeam(ctx, { input: false }), null);
    if (t && typeof t.assist === 'function') teamCtl = safeObj(t, 'team', { assist: () => false, teamUlt: () => false, synergy: () => [] });
  }
  if (!teamCtl && F.team) teamCtl = safeObj(localTeam(), 'team');
  if (teamCtl) {
    Object.defineProperties(ctx.team, {
      ctl: { value: teamCtl, configurable: true },
      gauge: { get: () => fin(teamCtl.gauge, 0), set: (v) => { teamCtl.gauge = v; }, configurable: true },
      assist: { value: (slot) => !!teamCtl.assist(slot), configurable: true },
      teamUlt: { value: () => !!teamCtl.teamUlt(), configurable: true },
      synergy: { value: (ids) => teamCtl.synergy(ids || ctx.team.map(h => h.id)) || [], configurable: true },
    });
  }
  ctx.teamCtl = teamCtl;

  // ---------- elements: statusMods neutral calibration (multiplier form → 1, additive form → 0) ----------
  const stNeutral = { atk: 0, def: 0, spd: 0, dmgTaken: 0 };
  if (hasEl && typeof ElM.statusMods === 'function' && ctx.player) {
    const base = safe('elements.statusMods', () => ElM.statusMods(ctx.player), null);
    if (base) for (const k in stNeutral) stNeutral[k] = base[k] === 1 ? 1 : 0;
  }
  function refreshStatusMods(u) {
    const st = u._st;
    let m = null;
    try { m = ElM.statusMods(u); } catch (e) { warnOnce('elements.statusMods', e); }
    if (!m) { st.atk = st.def = st.spd = st.dmgTaken = 0; st.stunned = st.silenced = false; return; }
    st.atk = Number.isFinite(m.atk) ? m.atk - stNeutral.atk : 0;
    st.def = Number.isFinite(m.def) ? m.def - stNeutral.def : 0;
    st.spd = Number.isFinite(m.spd) ? m.spd - stNeutral.spd : 0;
    st.dmgTaken = Number.isFinite(m.dmgTaken) ? m.dmgTaken - stNeutral.dmgTaken : 0;
    st.stunned = !!m.stunned; st.silenced = !!m.silenced;
  }

  hud = safeObj(headless ? null : safe('createHUD', () => HudM.createHUD?.(ctx), null), 'hud');
  ctx.hud = hud;

  // ---------- destructibles ----------
  if (F.destruct && typeof DesM.populate === 'function') {
    destructOn = true;
    try { DesM.populate(ctx, arenaId); } catch (e) { warnOnce('destruct.populate', e); destructOn = false; }
  }

  // ---------- director (camera.js) ----------
  if (F.camera && typeof CamM.createDirector === 'function') {
    const d = safe('createDirector', () => CamM.createDirector(camera, ctx), null);
    if (d && typeof d.update === 'function') {
      director = safeObj(d, 'director', { shot: () => Promise.resolve() });
      directorReal = d; directorOk = true; ctx.director = d;
      if (ctx.player) safe('director.follow', () => director.follow(ctx.player));
      // mirror the director API onto the THREE camera (ctx.camera stays the camera for projection)
      for (const k of ['shot', 'follow', 'lockOn', 'punch']) if (!(k in camera)) camera[k] = (...a) => director[k](...a);
      if (!('director' in camera)) camera.director = director;
    }
  }
  function shotBusy() { return realTime < shotUntil; }
  function cameraShot(name, o = {}) {
    if (!directorOk || headless) return Promise.resolve();
    shotUntil = Math.max(shotUntil, realTime + fin(o.dur, 1.2));
    const pr = safe('director.shot', () => director.shot(name, o), null);
    if (pr && typeof pr.then === 'function') { pr.then(() => { shotUntil = Math.min(shotUntil, realTime + 0.05); }, () => {}); return pr; }
    return Promise.resolve();
  }
  ctx.cameraShot = cameraShot;
  /** FOV kick, a ≈ 0..1 (director.punch takes degrees) */
  function cameraPunch(a) { if (directorOk) safe('director.punch', () => director.punch(fin(a, 0.4) * 8)); else camPunch = Math.max(camPunch, fin(a, 0.4)); }
  function setLock(u) {
    lockTarget = u && u.alive ? u : null; ctx.lockTarget = lockTarget;
    if (directorOk) safe('director.lockOn', () => director.lockOn(lockTarget));
  }

  // ---------- camera ----------
  const camPos = new THREE.Vector3(), camLook = new THREE.Vector3(), camWantPos = new THREE.Vector3(), camWantLook = new THREE.Vector3();
  let camFov = 55;
  function camParams() {
    const portrait = camera.aspect < 1;
    const ph = ctx.player ? clamp(ctx.player.rig.height / 1.85, 1, 1.8) : 1;
    const k = 0.55 + 0.45 * ph;
    return { dist: (portrait ? 11.5 : 8.5) * k, height: (portrait ? 7.2 : 5.5) * k, fov: portrait ? 68 : 54, lookY: ctx.player ? ctx.player.rig.height * 0.6 : 1.1 };
  }
  const _camLook = new THREE.Vector3();
  function updateCamera(rdt, snap) {
    if (!headless && R.renderer) { const s = R.renderer.getSize(_s2); if (s.x > 0 && s.y > 0 && Math.abs(camera.aspect - s.x / s.y) > 1e-3) { camera.aspect = s.x / s.y; camera.updateProjectionMatrix(); } }
    if (directorOk && !snap) {
      try {
        directorReal.update(rdt);
        // camera-relative movement basis from the director's camera; frozen during cinematic shots
        if (!shotBusy() && directorReal.mode !== 'shot') {
          const df = directorReal.forward;
          if (df && Number.isFinite(df.x) && Number.isFinite(df.z)) _camF.set(df.x, 0, df.z);
          else { camera.getWorldDirection(_camLook); _camF.set(_camLook.x, 0, _camLook.z); }
          if (_camF.lengthSq() < 1e-6) _camF.copy(camDir); _camF.normalize();
          _camR.set(-_camF.z, 0, _camF.x);
        }
        return;
      } catch (e) { warnOnce('director.update', e); directorOk = false; ctx.director = null; }
    }
    const cp = camParams();
    const p = ctx.player;
    const focusU = camFocus && realTime < camFocus.until && camFocus.unit.alive ? camFocus.unit : p;
    if (focusU) {
      const fp = focusU.pos;
      const isBossFocus = focusU !== p;
      const ly = isBossFocus ? focusU.rig.height * 0.55 : cp.lookY;
      camWantLook.set(fp.x, fp.y + ly, fp.z);
      // keep player and current target (or lock-on target) framed while fighting
      if (!isBossFocus && p && lockTarget && lockTarget.alive) {
        camWantLook.x += (lockTarget.pos.x - fp.x) * 0.3; camWantLook.z += (lockTarget.pos.z - fp.z) * 0.3; camWantLook.y += (lockTarget.pos.y - fp.y) * 0.3;
      } else if (!isBossFocus && p && p.target && p.target.alive && (p.state === 'attack' || p.state === 'skill')) {
        camWantLook.x += (p.target.pos.x - fp.x) * 0.2; camWantLook.z += (p.target.pos.z - fp.z) * 0.2;
      }
      const dm = isBossFocus ? clamp(focusU.rig.height / 2.2, 1.1, 2.2) : 1;
      camWantPos.set(camWantLook.x - camDir.x * cp.dist * dm, fp.y + cp.height * (isBossFocus ? 0.9 * dm : 1), camWantLook.z - camDir.z * cp.dist * dm);
    }
    const k = snap ? 1 : 1 - Math.exp(-6 * rdt);
    camPos.lerp(camWantPos, k); camLook.lerp(camWantLook, snap ? 1 : 1 - Math.exp(-9 * rdt));
    if (camPunch > 0.001) camPunch = Math.max(0, camPunch - rdt * 3); else camPunch = 0;
    const wantFov = cp.fov - camPunch * 7;
    if (Math.abs(camFov - wantFov) > 0.05) { camFov += (wantFov - camFov) * (snap ? 1 : Math.min(1, rdt * (camPunch > 0 ? 14 : 4))); camera.fov = camFov; camera.updateProjectionMatrix(); }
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
  const HOLD_HEAVY = 0.35;
  const PLAYER_IN = { move: { x: 0, y: 0 }, jump: false, fly: false, dash: false, up: false, down: false };
  const hasClip = (u, n) => { const c = u.anim.clips; return Array.isArray(c) && c.includes(n); };
  /** charged heavy Hit: hero.heavy (v2) or derived from the combo finisher */
  function heavyHitOf(u) {
    if (u._heavyHitDef) return u._heavyHitDef;
    const hd = u.heroDef || {};
    const last = u.combo[u.combo.length - 1] || FALLBACK_HERO_HIT;
    const h = hd.heavy ? { ...hd.heavy } : { ...last, dmg: Math.max(2.2, fin(last.dmg, 1.5) * 1.6), knock: Math.max(5, fin(last.knock, 0)), range: fin(last.range, 2) + (last.proj ? 2 : 0.6), arc: Math.max(fin(last.arc, 100), 140) };
    if (!hd.heavy && !h.proj) h.anim = hasClip(u, 'attack_heavy') ? 'heavy' : 'smash';
    if (!hd.heavy && h.proj) h.proj = { ...h.proj, size: fin(h.proj.size, 0.25) * 1.8, speed: fin(h.proj.speed, 22) * 1.2 };
    h.heavy = true;
    return (u._heavyHitDef = h);
  }
  /** air attack Hit: hero.air (v2) or derived from the 2nd combo hit */
  function airHitOf(u) {
    if (u._airHitDef) return u._airHitDef;
    const hd = u.heroDef || {};
    const base = u.combo[1] || u.combo[0] || FALLBACK_HERO_HIT;
    const h = hd.air ? { ...hd.air } : { ...base, dmg: fin(base.dmg, 1) * 1.15, range: fin(base.range, 2) + 0.5 };
    if (!hd.air && !h.proj && hasClip(u, 'attack_air')) h.anim = 'air';
    h.air = true;
    return (u._airHitDef = h);
  }
  /** aim: the lock-on target when in reach, else the nearest enemy */
  function aimTarget(p, range) {
    if (lockTarget && targetable(lockTarget) && distXZ(lockTarget.pos, p.pos) <= range * 1.6) return lockTarget;
    return nearest(p, range);
  }
  function faceAndLunge(p, tgt, hit) {
    const dx = tgt.pos.x - p.pos.x, dz = tgt.pos.z - p.pos.z, d = Math.hypot(dx, dz);
    p.facing = Math.atan2(dx, dz);
    const reach = (hit.range || 2) + tgt.radius;
    if (!hit.proj && (hit.range || 2) < 5 && d > reach * 0.85) { // close the gap with a short lunge
      const ld = Math.min(d - reach * 0.7, 3);
      if (ld > 0) { p._lunge.set(dx / d, 0, dz / d).multiplyScalar(ld / 0.14); p._lungeUntil = ctx.time + 0.14; }
    }
  }
  function playerAttack(p) {
    const t = ctx.time;
    if (t - p._lastAtkEnd > 0.8) p.comboIdx = 0;
    const air = F.movement && airborne(p);
    const idx = p.comboIdx % p.combo.length;
    const hit = air ? airHitOf(p) : p.combo[idx];
    const tgt = aimTarget(p, 8);
    p.target = tgt;
    if (tgt) faceAndLunge(p, tgt, hit);
    const before = p.busyUntil;
    p.state = 'attack'; p._fbHeavyUntil = 0;
    if (air) {
      const fm = fin(p.airFloatMul, 1);
      p.airHitAt = t; p._airAtkUntil = t + 0.7 * fm; if (p.mover) p.mover.airHang(0.6 * fm);
      let used = false;
      if (typeof SkM.airHit === 'function') { try { used = SkM.airHit(ctx, p, hit, idx) !== false; } catch (e) { warnOnce('skills.airHit', e); } }
      if (!used) ctx._basicHit(p, hit, idx);
    } else ctx._basicHit(p, hit, idx);
    if (!(p.busyUntil > before) || p.busyUntil <= t) p.busyUntil = t + animDur(p, 'attack_' + (hit.anim || 'punch')) * 0.85;
    p.state = 'attack';
    p._chainAt = t + (p.busyUntil - t) * 0.7;
    p._lastAtkEnd = p.busyUntil;
    p.comboIdx = (idx + 1) % p.combo.length;
    p._buffered = false;
    if (p.kind === 'hero' && !hasSkills) heroEvent(p, 'attack'); // skills.js plays audio.hero('attack') itself
  }
  function playerHeavy(p) {
    const t = ctx.time;
    const hit = heavyHitOf(p);
    const tgt = aimTarget(p, 9);
    p.target = tgt;
    if (tgt) faceAndLunge(p, tgt, hit);
    if (F.movement && airborne(p) && !flying(p) && p.mover) { p.airHitAt = -9; p.mover.slam(); } // aerial heavy = slam down
    const before = p.busyUntil;
    p.state = 'attack';
    let used = false;
    if (typeof SkM.heavyHit === 'function') { try { used = SkM.heavyHit(ctx, p, hit) !== false; } catch (e) { warnOnce('skills.heavyHit', e); } }
    if (!used) { p._fbHeavyUntil = t + 0.9; p._fbHeavyLaunch = hit.proj ? 0 : fin(hit.launch, 2.2); ctx._basicHit(p, hit, 99); }
    const minEnd = t + Math.max(0.6, animDur(p, 'attack_' + (hit.anim || 'smash')) * 0.95);
    if (!(p.busyUntil > before) || p.busyUntil < minEnd) p.busyUntil = minEnd;
    p.state = 'attack';
    p._chainAt = p.busyUntil; p._lastAtkEnd = p.busyUntil; p.comboIdx = 0; p._buffered = false; p._heavyBuf = -9;
    heroEvent(p, 'heavy', null, !used); // skills.heavyHit plays its own hero sound
    fx.ring(p.pos.clone().setY(p.pos.y + 0.06), { color: p.fxColor || p.color || '#ffd34a', radius: 1.3, life: 0.3, thickness: 0.2 });
    emit('heroHeavy', { heroId: p.id });
  }
  function cycleLock(p) {
    const list = enemiesOf(p);
    if (!list.length) { setLock(null); return; }
    list.sort((a, b) => distXZ(a.pos, p.pos) - distXZ(b.pos, p.pos));
    const i = lockTarget ? list.indexOf(lockTarget) : -1;
    const next = i < 0 ? list[0] : (i + 1 < list.length ? list[i + 1] : null);
    setLock(next);
    if (next) fx.ring(next.pos.clone().setY(0.06), { color: '#ff4d6d', radius: next.radius + 0.6, life: 0.4, thickness: 0.12 });
  }
  function updatePlayer(dt) {
    const p = ctx.player;
    if (ctx.switchCd > 0) ctx.switchCd = Math.max(0, ctx.switchCd - dt);
    const sw1 = controls.pressed('switch1'), sw2 = controls.pressed('switch2');
    // v2 presses are consumed every frame so they never queue up
    const heavyPressed = controls.pressed('heavy'), jumpPressed = controls.pressed('jump'), flyPressed = controls.pressed('fly');
    const lockPressed = controls.pressed('lockon'), blockPressed = controls.pressed('block');
    const as1 = controls.pressed('assist1'), as2 = controls.pressed('assist2'), tuPressed = controls.pressed('teamult');
    if (!p || ending) return;
    if (sw1) switchTo(0); else if (sw2) switchTo(1);
    const q = ctx.player;
    PLAYER_IN.up = PLAYER_IN.down = false;
    if (!q.alive) { q._mv = 0; if (q.blocking) setBlocking(q, false); return; }
    const t = ctx.time;
    if (teamCtl && F.any) {
      if (as1) safe('team.assist', () => teamCtl.assist(1)); else if (as2) safe('team.assist', () => teamCtl.assist(2));
      if (tuPressed) safe('team.teamUlt', () => teamCtl.teamUlt());
    }
    if (lockTarget && !targetable(lockTarget)) setLock(null);
    if (lockPressed && F.any) cycleLock(q);
    const attackPressed = controls.pressed('attack');
    const skillPressed = SKILL_KEYS.map(k => controls.pressed(k));
    const dodgePressed = controls.pressed('dodge');
    const atkHeld = controls.held('attack');
    if (q.stunUntil > t || q._st.stunned || (q.mover && q.mover.canAct === false)) { q._mv = 0; q._atkHoldT = 0; if (q.blocking) setBlocking(q, false); return; }
    // input → world direction
    const mv = controls.move || ZERO_MOVE;
    let mx = fin(mv.x), my = fin(mv.y);
    let mag = Math.hypot(mx, my); if (mag > 1) { mx /= mag; my /= mag; mag = 1; }
    const wx = _camR.x * mx + _camF.x * my, wz = _camR.z * mx + _camF.z * my;
    PLAYER_IN.move.x = wx * mag; PLAYER_IN.move.y = wz * mag;
    // v2: fly toggle / jump / mover input
    const m = F.movement ? getMover(q) : null;
    let isFly = !!m && flying(q);
    if (flyPressed && m && q.heroDef?.move?.fly) {
      m.setFly(!isFly); isFly = flying(q);
      sfx('whoosh', 'dash', { vol: 0.5 });
      fx.ring(q.pos.clone().setY(q.pos.y + 0.05), { color: q.fxColor || q.color || '#9fe8ff', radius: 1.6, life: 0.4, thickness: 0.2 });
      if (m.builtin) { heroEvent(q, 'jump'); q.anim.play(isFly ? 'fly_idle' : 'fall', { loop: isFly }); }
      emit('heroFly', { heroId: q.id, on: isFly });
    }
    if (jumpPressed && m && !isFly && !q.blocking && !(q.state === 'skill' && t < q.busyUntil)) {
      if (m.jump() !== false) {
        if (m.builtin) { heroEvent(q, 'jump'); audio.play('jump', { vol: 0.5 }); q.anim.play('air_idle'); }
        fireTrait(q, 'onJump', { double: (m.jumps || 1) > 1 });
      }
    }
    // PLAYER_IN.jump/fly/dash stay false: battle calls mover.jump()/setFly()/airDash() itself (movement.js treats them as presses)
    if (isFly) { PLAYER_IN.up = controls.held('jump'); PLAYER_IN.down = controls.held('block'); }
    const inAir = !!m && airborne(q);
    if (dodgePressed && q.dodgeCd <= 0) dodge(q, mag > 0.1 ? _v2.set(wx, 0, wz) : null);
    if (q.state === 'dodge') {
      if (t < q._dodgeUntil) { q.pos.x += q._dodgeDir.x * 13 * dt; q.pos.z += q._dodgeDir.z * 13 * dt; q._mv = 0; return; }
      q.state = 'idle';
    }
    // v2: guard (hold block; a tap guards for 0.3 s). Not in the air / while flying / mid-skill.
    if (blockPressed) q._blockTapUntil = t + 0.3;
    const blockWant = F.any && !isFly && !inAir && (controls.held('block') || (q._blockTapUntil || 0) > t) && !(q.state === 'skill' && t < q.busyUntil);
    if (blockWant !== !!q.blocking) setBlocking(q, blockWant);
    // skills cancel basic attacks (and the guard), not other skills
    for (let i = 0; i < 4; i++) {
      if (!skillPressed[i]) continue;
      if (q.state === 'skill' && t < q.busyUntil) break;
      const tg = aimTarget(q, 14); if (tg) { q.target = tg; q.facing = Math.atan2(tg.pos.x - q.pos.x, tg.pos.z - q.pos.z); }
      if (q.cds[i] > 0 || q._st.silenced) { if (q.skillDefs[i]) audio.play('ui_error', { vol: 0.3 }); break; }
      if (ctx._castSkill(q, i)) { q.comboIdx = 0; q._buffered = false; break; }
    }
    if (q.blocking) { // guarding: no attacks, slow shuffle, keep facing the nearest threat
      q._buffered = false; q._atkHoldT = 0; q._heavyBuf = -9;
      const th = aimTarget(q, 10);
      if (th) q.facing = lerpAng(q.facing, Math.atan2(th.pos.x - q.pos.x, th.pos.z - q.pos.z), Math.min(1, dt * 10));
      if (mag > 0.08 && t >= q.busyUntil) { const sp = q.effSpd * 0.35 * mag, l = Math.hypot(wx, wz) || 1; q.pos.x += (wx / l) * sp * dt; q.pos.z += (wz / l) * sp * dt; q._mv = sp; }
      else q._mv = 0;
      return;
    }
    // heavy: button, or attack held ≥ 0.35 s (once per hold)
    let heavyWant = heavyPressed && F.any;
    if (atkHeld && F.any) { q._atkHoldT = (q._atkHoldT || 0) + dt; if (q._atkHoldT >= HOLD_HEAVY && !q._holdFired) { q._holdFired = true; heavyWant = true; } }
    else { q._atkHoldT = 0; q._holdFired = false; }
    if (heavyWant) q._heavyBuf = t;
    // combo buffering
    if (attackPressed || atkHeld) { q._buffered = true; q._bufAt = t; }
    if (q._buffered && t - q._bufAt > 0.6) q._buffered = false;
    const inSkill = q.state === 'skill' && t < q.busyUntil;
    const canChain = !inSkill && (t >= q.busyUntil || (q.state === 'attack' && t >= q._chainAt));
    if (t - (q._heavyBuf ?? -9) < 0.5 && canChain && q.state !== 'hit') { playerHeavy(q); q._mv = 0; return; }
    if (q._buffered && canChain && q.state !== 'hit') { playerAttack(q); q._mv = 0; return; }
    // movement (can cancel attack recovery)
    let free = t >= q.busyUntil;
    if (!free && q.state === 'attack' && t >= q._chainAt && mag > 0.25) { q.busyUntil = t; free = true; }
    if (free) {
      if (q.state === 'attack' || q.state === 'skill' || q.state === 'hit') q.state = 'idle';
      if (mag > 0.08) {
        const sp = q.effSpd * Math.min(1, mag * 1.15) * (m ? fin(m.speedMul, 1) : 1) * (inAir && !isFly ? 0.9 : 1);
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
        const linger = u.kind === 'hero' && u.side === 'hero' && !u.isAlly ? Infinity : (u.kind === 'boss' || u.isAlly ? 3 : 1.8);
        if (u._removeNow || t - u._deadAt > linger) {
          units.splice(i, 1); scene.remove(u.rig.root);
          if (!ctx.team.includes(u)) graveyard.push(u);
          continue;
        }
        if (t - u._deadAt > linger - 0.5) u.rig.root.position.y -= dt * 2; // sink away
        else if (u.mover && u.pos.y > 0.01 && u.mover.state !== 'ground') { try { u.mover.update(dt, ZERO_IN); } catch (e) { warnOnce('mover.update', e); } } // corpses fall
        continue;
      }
      for (let k = 0; k < 4; k++) if (u.cds[k] > 0) u.cds[k] = Math.max(0, u.cds[k] - dt);
      if (u.dodgeCd > 0) u.dodgeCd -= dt;
      if (u.dashMax > 1 && u.dashCh < u.dashMax) { u._dashRe -= dt; if (u._dashRe <= 0) { u.dashCh++; u._dashRe = u.dashCh < u.dashMax ? 1.2 : 0; if (u.dodgeCd > 0.32) u.dodgeCd = 0; } }
      if (u._lsAcc > 0) flushLifesteal(u);
      if (u.buffs.length) tickBuffs(u);
      if (u.expireAt && t >= u.expireAt) { removeUnit(u); fx.burst(u.pos.clone().setY(0.8), { color: u.color || '#66e0ff', count: 10, speed: 2, size: 0.2, life: 0.4, kind: 'smoke' }); continue; }
      if (u._assistUntil && t > u._assistUntil + 1.5 && u !== ctx.player) { endAssist(u); continue; } // safety net
      // v2: element statuses, traits, low-hp, guard transitions (AI blockers)
      if (hasEl && typeof ElM.statusMods === 'function') refreshStatusMods(u);
      if (u.statuses && u.statuses.size && typeof u.statuses.forEach === 'function') u.statuses.forEach(statusPowerScan);
      if (u._traits) fireTrait(u, 'tick', dt); // traits.js detects onLowHp inside tick
      if (u.blocking && !u._wasBlocking) { u._wasBlocking = true; u._blockAt = t; } else if (!u.blocking) u._wasBlocking = false;
      const stunned = u.stunUntil > t || u._st.stunned;
      if (!stunned && u.state === 'stun') { u.state = 'idle'; u.busyUntil = Math.min(u.busyUntil, t); u.anim.play('idle'); }
      if (u._tintUntil && t >= u._tintUntil) { u._tintUntil = 0; safe('rig.setTint', () => u.rig.setTint(u.tint)); }
      const px = u.pos.x, pz = u.pos.z;
      const juggled = !!u.mover && (u.mover.canAct === false || (u._juggled && airborne(u)));
      if (u !== ctx.player) {
        if (!stunned && !juggled && u.ai && !ending) {
          try { u.ai.update(dt); }
          catch (e) { warnOnce('ai.update', e); if (++u._aiErr > 5 && !u.ai.fallback) u.ai = fallbackAI(u, ctx); }
        }
        if (u.state === 'dodge' && t < u._dodgeUntil) { u.pos.x += u._dodgeDir.x * 12 * dt; u.pos.z += u._dodgeDir.z * 12 * dt; }
        else {
          if (u.state === 'dodge') u.state = 'idle';
          const moved = Math.abs(u.pos.x - px) + Math.abs(u.pos.z - pz) > 1e-6;
          if (!moved && !stunned && !juggled && !ending && Number.isFinite(u.vel.x) && Number.isFinite(u.vel.z)) {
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
      // v2: vertical movement (mover owns Y); ground clamp only while grounded and not in a skill that animates Y
      const m = u.mover;
      if (m) {
        if (!(u.state === 'skill' && m.state === 'ground')) {
          try { m.update(dt, u === ctx.player ? PLAYER_IN : ZERO_IN); } catch (e) { warnOnce('mover.update', e); }
        }
        const ms = m.state || 'ground';
        if (u._mstate === 'air' && (ms === 'ground' || ms === 'down')) onLand(u);
        u._mstate = ms;
        const dv = m.dashVel;
        if (dv && (dv.x || dv.z)) { u.pos.x += fin(dv.x) * dt; u.pos.z += fin(dv.z) * dt; }
        // built-in mover only (movement.js writes pos.y itself, incl. terrain height)
        if (m.builtin && ms === 'ground' && u.state !== 'skill' && u.pos.y > 0) u.pos.y = u.pos.y < 0.5 ? 0 : u.pos.y - Math.min(u.pos.y, 15 * dt);
      }
      if (!Number.isFinite(u.pos.x) || !Number.isFinite(u.pos.z)) { u.pos.set(px || 0, 0, pz || 0); }
      if (!Number.isFinite(u.pos.y)) u.pos.y = 0;
    }
    // inactive heroes regenerate 2%/s
    for (const h of ctx.team) if (h.benched && h.alive && h.hp < h.maxHp) h.hp = Math.min(h.maxHp, h.hp + h.maxHp * 0.02 * dt);
  }
  /** status_power talent: statuses applied by such a unit last longer (fresh or refreshed entries get time × mul once) */
  function statusPowerScan(e) {
    if (!e || typeof e !== 'object') return;
    const sp = e.src && e.src.statusPower;
    if (!(sp > 1) || !Number.isFinite(e.time)) return;
    if (e._spSeen === undefined || e.time > e._spSeen + 1e-4) e.time *= sp;
    e._spSeen = e.time;
  }
  // ---------- obstacles (walls from skills, destructible colliders) ----------
  const _ob = { x: 0, z: 0, d: 0, inside: false };
  /** closest point of obstacle o to (x,z) → _ob (x,z = nearest point, d = distance minus o's own half thickness); false if unusable */
  function obNearest(o, x, z) {
    _ob.inside = false;
    if (o.a && o.b) { // segment with width
      const ax = fin(o.a.x), az = fin(o.a.z), bx = fin(o.b.x), bz = fin(o.b.z);
      const ex = bx - ax, ez = bz - az, l2 = ex * ex + ez * ez;
      const k = l2 > 1e-9 ? clamp(((x - ax) * ex + (z - az) * ez) / l2, 0, 1) : 0;
      _ob.x = ax + ex * k; _ob.z = az + ez * k; _ob.d = Math.hypot(x - _ob.x, z - _ob.z) - fin(o.width ?? o.thickness, 0.8) * 0.5;
      return true;
    }
    if (o.min && o.max) {
      const x0 = fin(o.min.x), x1 = fin(o.max.x), z0 = fin(o.min.z), z1 = fin(o.max.z);
      _ob.x = clamp(x, x0, x1); _ob.z = clamp(z, z0, z1); _ob.inside = false;
      _ob.d = Math.hypot(x - _ob.x, z - _ob.z);
      if (_ob.d === 0) { // inside: nearest face
        const dl = x - x0, dr = x1 - x, db = z - z0, df = z1 - z, m = Math.min(dl, dr, db, df);
        if (m === dl) _ob.x = x0; else if (m === dr) _ob.x = x1; else if (m === db) _ob.z = z0; else _ob.z = z1;
        _ob.d = -m; _ob.inside = true;
      }
      return true;
    }
    const c = o.pos || o.center || o;
    if (!Number.isFinite(c.x) || !Number.isFinite(c.z)) return false;
    if (o.length > 0) { // oriented box: length along angle (rad, like unit facing), width across
      const ang = fin(o.angle ?? o.rot ?? o.facing, 0), hl = o.length * 0.5;
      const sx = Math.sin(ang) * hl, sz = Math.cos(ang) * hl;
      const ex = 2 * sx, ez = 2 * sz, l2 = ex * ex + ez * ez, ax = c.x - sx, az = c.z - sz;
      const k = l2 > 1e-9 ? clamp(((x - ax) * ex + (z - az) * ez) / l2, 0, 1) : 0;
      _ob.x = ax + ex * k; _ob.z = az + ez * k; _ob.d = Math.hypot(x - _ob.x, z - _ob.z) - fin(o.width, 0.8) * 0.5;
      return true;
    }
    if (!(o.radius > 0)) return false;
    _ob.x = c.x; _ob.z = c.z; _ob.d = Math.hypot(x - c.x, z - c.z) - o.radius;
    return true;
  }
  const obActive = (o) => o && !o.dead && o.alive !== false && o.active !== false && !(o.until > 0 && ctx.time > o.until);
  const obBlocks = (o, side) => !o.side || o.blocksAll || o.side !== side;
  function pruneObstacles() { for (let i = obstacles.length - 1; i >= 0; i--) if (!obActive(obstacles[i])) obstacles.splice(i, 1); }
  function obstacleAt(x, z, r, side, y = 1) {
    for (const o of obstacles) {
      if (!obActive(o) || !obBlocks(o, side) || o.projectiles === false || (o.height > 0 && y > o.height)) continue;
      if (obNearest(o, x, z) && _ob.d < r) return o;
    }
    return null;
  }
  /** push a unit out of every obstacle that blocks its side */
  function resolveObstacles(u) {
    if (!obstacles.length || !u.alive) return;
    for (const o of obstacles) {
      if (!obActive(o) || !obBlocks(o, u.side) || (o.height > 0 && u.pos.y > o.height)) continue;
      if (!obNearest(o, u.pos.x, u.pos.z)) continue;
      const pen = u.radius - _ob.d;
      if (pen <= 0) continue;
      let nx = u.pos.x - _ob.x, nz = u.pos.z - _ob.z, l = Math.hypot(nx, nz);
      if (l < 1e-4) { // centre inside the wall: push back along the unit's travel
        nx = u._prevX - u.pos.x; nz = u._prevZ - u.pos.z; l = Math.hypot(nx, nz);
        if (l < 1e-4) { nx = -Math.sin(u.facing); nz = -Math.cos(u.facing); l = 1; }
      } else if (_ob.inside) { nx = -nx; nz = -nz; } // inside an AABB: push out through the nearest face
      u.pos.x += (nx / l) * pen; u.pos.z += (nz / l) * pen;
    }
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
    if (obstacles.length) { pruneObstacles(); for (let i = 0; i < n; i++) resolveObstacles(units[i]); }
    for (let i = 0; i < n; i++) clampBounds(units[i]);
    pinStatics();
  }
  function animate(dt) {
    const t = ctx.time;
    for (const u of units) {
      if (u._tfUntil > t && u.alive) continue; // time-frozen: pose holds
      const busy = t < u.busyUntil || !u.alive;
      u.anim.setMove(busy ? 0 : clamp(u._mv / Math.max(1, u.base.spd || 1), 0, 1));
      updateLook(u);
      u.anim.update(dt);
    }
  }
  /** anim.lookTarget → head/eyes of the unit's current target (player: lock-on / aim target; AI: ai.target) */
  function updateLook(u) {
    const ar = u.anim.__real || u.anim;
    if (u.kind === 'anchor' || !ar || typeof ar !== 'object' || !('lookTarget' in ar)) return;
    let tg = null;
    if (u.alive) {
      tg = u === ctx.player ? (lockTarget || u.target) : (u.ai?.target || u.target || u.tauntedBy || null);
      if (tg && (!tg.alive || tg === u || !tg.pos || tg.benched)) tg = null;
    }
    if (!tg) { if (ar.lookTarget) ar.lookTarget = null; return; }
    const v = u._lookV || (u._lookV = new THREE.Vector3());
    v.set(tg.pos.x, tg.pos.y + fin(tg.headY, 1.6) * 0.92, tg.pos.z);
    if (ar.lookTarget !== v) ar.lookTarget = v;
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
    const g = comboGradeOf(ctx.maxCombo);
    const r = {
      win: !!win, stars, time: Math.round(elapsed * 10) / 10, kills: ctx.kills, damageDealt: Math.round(ctx.damageDealt), bossDamage: Math.round(ctx.bossDamage),
      heroHpLeft: ctx.team.map(h => (h.alive ? clamp(h.hp / h.maxHp, 0, 1) : 0)), quit: !!quit,
      timeout: !!timeout, waves: wavesCleared, mode: config.mode, team: ctx.team.map(h => h.id),
      maxCombo: ctx.maxCombo | 0, comboGrade: g ? g.g : null, comboLabel: g ? g.label || '' : '',
    };
    if (allies.length) r.allies = allies.map(a => ({ id: a.id, name: a.npcName, role: a.allyRole, alive: a.alive, hp: a.alive ? clamp(a.hp / a.maxHp, 0, 1) : 0 }));
    if (anchorU) r.anchorHp = anchorU.alive ? clamp(anchorU.hp / anchorU.maxHp, 0, 1) : 0;
    if (lossReason) r.reason = lossReason;
    return r;
  }
  let lossReason = null;
  function endBattle(win, opts = {}) {
    if (ending) return;
    if (!win && opts.reason) lossReason = opts.reason;
    result = buildResult(win, false, opts.timeout);
    ending = { win, at: realTime };
    ctx.ended = true;
    safe('clearSkills', () => SkM.clearSkills?.(ctx));
    slowmo(0.3, 1.1);
    audio.music(null);
    audio.play(win ? 'victory' : 'defeat');
    hud.bigText?.(win ? 'ZAFER!' : (opts.timeout ? 'SÜRE DOLDU' : 'YENİLGİ'), win ? '★'.repeat(result.stars) + '☆'.repeat(3 - result.stars) : (opts.sub || ''));
    const p = ctx.player;
    if (win && p && p.alive) { p.anim.play('victory', { loop: true }); p.busyUntil = Infinity; heroEvent(p, 'victory'); if (p.blocking) p.blocking = false; }
    if (lockTarget) setLock(null);
    if (win && directorOk && p && p.alive && !shotBusy()) cameraShot('victory', { target: p, dur: 2.2 });
    for (const u of units) { u.vel.set(0, 0, 0); if (u.side !== (win ? 'hero' : 'enemy') && u.alive && u.kind !== 'boss') u.busyUntil = Infinity; }
    emit('battleEnding', result);
  }
  function checkEnd() {
    if (ending) return;
    if (!ctx.team.some(h => h.alive)) return endBattle(false);
    if (anchorU && !anchorU.alive) {
      fx.explosion(anchorU.pos.clone().setY(1.6), { color: anchorU.color || '#7fd8ff', radius: 5 }); shake(0.6);
      emit('anchorLost', { id: anchorU.id });
      return endBattle(false, { reason: 'anchor', sub: anchorU.npcName + ' yok edildi' });
    }
    const lostEsc = escorts.find(e => !e.alive);
    if (lostEsc) { emit('escortLost', { id: lostEsc.id }); return endBattle(false, { reason: 'escort', sub: lostEsc.npcName + ' düştü' }); }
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
      if (hasTraits && typeof TrM.detachTraits === 'function') safe('traits.detach', () => TrM.detachTraits(ctx, u));
      if (u.mover) safe('mover.dispose', () => u.mover.dispose?.());
      safe('ai.dispose', () => u.ai?.dispose?.());
      safe('anim.dispose', () => u.anim.dispose());
      scene.remove(u.rig.root);
      safe('rig.dispose', () => u.rig.dispose?.());
    }
    units.length = 0; graveyard.length = 0; timers.length = 0;
    if (destructOn) { destructOn = false; safe('destruct.dispose', () => DesM.dispose?.()); }
    if (teamCtl) safe('team.dispose', () => teamCtl.dispose?.());
    if (directorOk || director) safe('director.dispose', () => director.dispose?.());
    obstacles.length = 0;
    for (const pl of plates) { scene.remove(pl.sp); safe('plate.dispose', () => { pl.tex.dispose(); pl.mat.dispose(); }); }
    plates.length = 0;
    for (const tk of tickers) if (tk.dispose) safe('tick.dispose', () => tk.dispose());
    tickers.length = 0;
    if (weatherOn) safe('fx.weather', () => fx.weather(null));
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
    if (tickers.length) run('tickers', () => runTickers(dt));
    if (tf) run('timeFreeze', updateTimeFreeze);
    run('waves', updateWaves);
    run('player', () => updatePlayer(dt));
    if (hasEl) run('elements', () => ElM.updateStatuses(ctx, dt));
    run('units', () => updateUnits(dt));
    run('separate', separate);
    run('projectiles', () => updateProjectiles(dt));
    if (hasSkills && typeof SkM.updateSkills === 'function') run('skills', () => SkM.updateSkills(ctx, dt));
    if (teamCtl) run('team', () => teamCtl.update(dt));
    if (destructOn) run('destruct', () => DesM.update?.(dt));
    if (ctx.bosses.length) run('bossPhases', checkBossPhases);
    run('animate', () => animate(dt));
    run('arena', () => arena.update?.(dt, ctx.time));
    run('fx', () => fx.update(dt));
    run('camera', () => updateCamera(rdt, false));
    if (plates.length) run('plates', () => updatePlates(rdt));
    if (anchorU || escorts.length) run('objective', () => updateObjectiveHud(rdt));
    if (intensityOn) run('intensity', () => updateIntensity(rdt));
    run('hud', () => hud.update(rdt));
    run('end', checkEnd);
    if (ending && realTime - ending.at > 2.3 && !(cineHold > realTime && realTime - ending.at < 5)) finish();
  }

  const battle = {
    ctx, step, errors, onEnd: null, unsubFrame: null,
    forceFinish() { if (!result) result = buildResult(false, true, false); finish(); return result; },
  };

  // ---------- per-step tickers (config.onStart result, ctx.onTick) ----------
  const tickers = [];
  function addTicker(f) {
    const tk = typeof f === 'function' ? { fn: f, dead: false } : { fn: (d, c) => f.update(d, c), dispose: typeof f.dispose === 'function' ? () => f.dispose() : null, dead: false };
    tickers.push(tk);
    return () => { tk.dead = true; };
  }
  function runTickers(dt) {
    for (let i = tickers.length - 1; i >= 0; i--) {
      const tk = tickers[i];
      if (tk.dead) { tickers.splice(i, 1); continue; }
      try { if (tk.fn(dt, ctx) === false) tk.dead = true; } catch (e) { warnOnce('tick', e); tk.dead = true; }
    }
  }
  ctx.onTick = (fn) => (typeof fn === 'function' || (fn && typeof fn.update === 'function') ? addTicker(fn) : noop);

  // ---------- arena weather, camera range, dynamic music intensity ----------
  let weatherOn = false;
  {
    const wk = scene.userData?.weather;
    if (wk && fxReal && typeof fxReal.weather === 'function') {
      const k = WEATHER_ALIAS[wk] || wk;
      weatherOn = !!safe('fx.weather', () => fxReal.weather(k), null);
    }
  }
  if (!(camera.far >= 500)) { camera.far = 500; camera.updateProjectionMatrix(); }
  const intensityOn = !headless && !!audioReal && typeof audioReal.intensity === 'function';
  let intT = 0, intLast = -1;
  function updateIntensity(rdt) {
    intT -= rdt; if (intT > 0) return; intT = 0.5;
    let v = 0.4, foes = 0;
    for (const u of units) if (u.side === 'enemy' && u.alive) foes++;
    v += Math.min(0.15, foes * 0.02);
    if (ctx.bosses.some(b => b.alive)) v += 0.25;
    const p = ctx.player;
    if (p && p.alive) { const f = p.hp / p.maxHp; if (f < 0.5) v += (0.5 - f) * 0.5; }
    if (anchorU && anchorU.alive && anchorU.hp / anchorU.maxHp < 0.4) v += 0.1;
    if (ctx.timeLeft != null && ctx.timeLeft < 15) v += 0.1;
    if (ending) v = ending.win ? 0.35 : 0.2;
    v = clamp(v, 0, 1);
    if (Math.abs(v - intLast) < 0.04) return;
    intLast = v;
    try { audioReal.intensity(v); } catch (e) { warnOnce('audio.intensity', e); }
  }

  // ---------- go ----------
  updateCamera(0, true);
  if (!headless) safe('show', () => show(scene, camera, { bloom: { strength: 0.65, radius: 0.45, threshold: 0.82 } }));
  audio.music(waves.some(w => w.boss) && waves.length === 1 ? 'boss' : 'battle');
  if (config.title) hud.bigText?.(config.title, enemyHeroQueue.length ? 'Arena' : (ctx.totalWaves ? `Dalga 1/${ctx.totalWaves}` : (config.endless ? 'Sonsuz Dalga' : '')));
  emit('battleStart', { config, team: teamIds });
  if (typeof config.onStart === 'function') {
    const r = safe('config.onStart', () => config.onStart(ctx), null);
    if (typeof r === 'function' || (r && typeof r.update === 'function')) addTicker(r);
  }
  return battle;
}
